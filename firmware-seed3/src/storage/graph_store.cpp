#include "storage/graph_store.h"

#include "graph/graph_ir.h"
#include "platform/sram_text.h"
#include "storage/crc32.h"

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>

namespace partch::storage {
namespace {

constexpr std::size_t kSlotCount = 2;
constexpr std::size_t kVerifyChunkBytes = 256;
constexpr std::array<std::uint32_t, kSlotCount> kSlotOffsets = {
    kGraphSlotAOffset, kGraphSlotBOffset};

struct GraphSlotHeader {
  std::uint32_t generation = 0;
  std::uint32_t graph_length = 0;
  std::uint32_t graph_crc32 = 0;
  std::uint32_t reserved = 0;
  GraphSlotState state = GraphSlotState::Erased;
};

enum class SlotCheck : std::uint8_t {
  Invalid,
  StorageError,
  Valid,
};

PARTCH_SRAM_TEXT std::uint16_t read_u16(const std::uint8_t* bytes) {
  return static_cast<std::uint16_t>(bytes[0]) |
         (static_cast<std::uint16_t>(bytes[1]) << 8);
}

PARTCH_SRAM_TEXT std::uint32_t read_u32(const std::uint8_t* bytes) {
  return static_cast<std::uint32_t>(bytes[0]) |
         (static_cast<std::uint32_t>(bytes[1]) << 8) |
         (static_cast<std::uint32_t>(bytes[2]) << 16) |
         (static_cast<std::uint32_t>(bytes[3]) << 24);
}

PARTCH_SRAM_TEXT void write_u16(std::uint8_t* bytes, std::uint16_t value) {
  bytes[0] = static_cast<std::uint8_t>(value);
  bytes[1] = static_cast<std::uint8_t>(value >> 8);
}

PARTCH_SRAM_TEXT void write_u32(std::uint8_t* bytes, std::uint32_t value) {
  bytes[0] = static_cast<std::uint8_t>(value);
  bytes[1] = static_cast<std::uint8_t>(value >> 8);
  bytes[2] = static_cast<std::uint8_t>(value >> 16);
  bytes[3] = static_cast<std::uint8_t>(value >> 24);
}

PARTCH_SRAM_TEXT GraphSlotHeader decode_header(
    const std::uint8_t* bytes) {
  return {read_u32(bytes + 8),
          read_u32(bytes + 12),
          read_u32(bytes + 16),
          read_u32(bytes + 20),
          static_cast<GraphSlotState>(read_u32(bytes + 24))};
}

PARTCH_SRAM_TEXT void encode_header(const GraphSlotHeader& header,
                                    std::uint8_t* bytes) {
  std::memset(bytes, 0xff, kGraphHeaderBytes);
  std::memcpy(bytes, "PGST", 4);
  write_u16(bytes + 4, kGraphFormatVersion);
  write_u16(bytes + 6, kGraphHeaderBytes);
  write_u32(bytes + 8, header.generation);
  write_u32(bytes + 12, header.graph_length);
  write_u32(bytes + 16, header.graph_crc32);
  write_u32(bytes + 20, header.reserved);
  write_u32(bytes + 24, static_cast<std::uint32_t>(header.state));
}

PARTCH_SRAM_TEXT bool valid_header(const GraphSlotHeader& header,
                                   const std::uint8_t* bytes) {
  return std::memcmp(bytes, "PGST", 4) == 0 &&
         read_u16(bytes + 4) == kGraphFormatVersion &&
         read_u16(bytes + 6) == kGraphHeaderBytes &&
         header.graph_length >= graph::kGraphHeaderBytes &&
         header.graph_length <= kMaxStoredGraphBytes &&
         header.graph_length + kGraphHeaderBytes <= kGraphSlotSize &&
         header.reserved == kGraphReservedValue &&
         header.state == GraphSlotState::Committed;
}

PARTCH_SRAM_TEXT bool newer_generation(std::uint32_t candidate,
                                       std::uint32_t current) {
  return static_cast<std::int32_t>(candidate - current) > 0;
}

PARTCH_SRAM_TEXT bool bytes_equal(const std::uint8_t* left,
                                  const std::uint8_t* right,
                                  std::size_t size) {
  for (std::size_t index = 0; index < size; ++index) {
    if (left[index] != right[index]) return false;
  }
  return true;
}

PARTCH_SRAM_TEXT SlotCheck inspect_slot(
    BytecodeDevice& device, std::size_t slot_index,
    std::array<std::uint8_t, kMaxStoredGraphBytes>& graph_buffer,
    GraphSlotMetadata* metadata) {
  std::array<std::uint8_t, kGraphHeaderBytes> raw_header{};
  if (!device.read(kSlotOffsets[slot_index], raw_header.data(),
                   raw_header.size())) {
    return SlotCheck::StorageError;
  }

  const GraphSlotHeader header = decode_header(raw_header.data());
  if (!valid_header(header, raw_header.data())) return SlotCheck::Invalid;

  const std::uint32_t payload_offset =
      kSlotOffsets[slot_index] + kGraphHeaderBytes;
  if (!device.read(payload_offset, graph_buffer.data(), header.graph_length)) {
    return SlotCheck::StorageError;
  }
  if (crc32(graph_buffer.data(), header.graph_length) != header.graph_crc32) {
    return SlotCheck::Invalid;
  }

  const graph::GraphDecodeResult decoded =
      graph::decode_graph(graph_buffer.data(), header.graph_length);
  if (decoded.status != graph::GraphDecodeStatus::Ok ||
      decoded.view.generation != header.generation ||
      graph::validate_graph(decoded.view).status !=
          graph::GraphValidationStatus::Ok) {
    return SlotCheck::Invalid;
  }

  *metadata = {slot_index, header.generation, header.graph_length,
               header.graph_crc32};
  return SlotCheck::Valid;
}

PARTCH_SRAM_TEXT bool valid_capacity(const BytecodeDevice& device) {
  return device.capacity() >=
         static_cast<std::size_t>(kGraphSlotBOffset) + kGraphSlotSize;
}

PARTCH_SRAM_TEXT GraphStoreStatus validate_graph_input(
    const std::uint8_t* graph_bytes, std::size_t size) {
  if (graph_bytes == nullptr || size < graph::kGraphHeaderBytes ||
      size > kMaxStoredGraphBytes ||
      size + kGraphHeaderBytes > kGraphSlotSize) {
    return GraphStoreStatus::InvalidGraph;
  }
  const graph::GraphDecodeResult decoded =
      graph::decode_graph(graph_bytes, size);
  return decoded.status == graph::GraphDecodeStatus::Ok &&
                 graph::validate_graph(decoded.view).status ==
                     graph::GraphValidationStatus::Ok
             ? GraphStoreStatus::Ok
             : GraphStoreStatus::InvalidGraph;
}

}  // namespace

PARTCH_SRAM_TEXT GraphStoreStatus GraphStore::inspect(
    GraphSlotMetadata* current) {
  return inspect(current, nullptr);
}

PARTCH_SRAM_TEXT GraphStoreStatus GraphStore::inspect(
    GraphSlotMetadata* current, GraphSlotMetadata* previous) {
  if (current == nullptr || !valid_capacity(device_)) {
    return GraphStoreStatus::StorageError;
  }

  *current = GraphSlotMetadata{};
  if (previous != nullptr) *previous = GraphSlotMetadata{};

  static std::array<std::uint8_t, kMaxStoredGraphBytes> graph_buffer{};
  GraphSlotMetadata candidates[kSlotCount]{};
  std::size_t candidate_count = 0;
  for (std::size_t slot_index = 0; slot_index < kSlotCount; ++slot_index) {
    GraphSlotMetadata metadata{};
    const SlotCheck check =
        inspect_slot(device_, slot_index, graph_buffer, &metadata);
    if (check == SlotCheck::StorageError) return GraphStoreStatus::StorageError;
    if (check == SlotCheck::Valid) candidates[candidate_count++] = metadata;
  }

  if (candidate_count == 0) return GraphStoreStatus::NoValidSlot;

  std::size_t newest = 0;
  for (std::size_t index = 1; index < candidate_count; ++index) {
    if (newer_generation(candidates[index].generation,
                         candidates[newest].generation)) {
      newest = index;
    }
  }
  *current = candidates[newest];

  if (previous != nullptr && candidate_count > 1) {
    std::size_t older = newest == 0 ? 1 : 0;
    for (std::size_t index = 0; index < candidate_count; ++index) {
      if (index == newest) continue;
      if (newer_generation(candidates[index].generation,
                           candidates[older].generation)) {
        older = index;
      }
    }
    *previous = candidates[older];
  }
  return GraphStoreStatus::Ok;
}

PARTCH_SRAM_TEXT GraphStoreStatus GraphStore::install(
    const std::uint8_t* graph_bytes, std::size_t size) {
  const GraphStoreStatus input_status = validate_graph_input(graph_bytes, size);
  if (input_status != GraphStoreStatus::Ok) return input_status;
  if (!valid_capacity(device_)) return GraphStoreStatus::StorageError;

  GraphSlotMetadata current{};
  const GraphStoreStatus inspect_status = inspect(&current);
  if (inspect_status != GraphStoreStatus::Ok &&
      inspect_status != GraphStoreStatus::NoValidSlot) {
    return inspect_status;
  }

  const graph::GraphDecodeResult decoded =
      graph::decode_graph(graph_bytes, size);
  if (inspect_status == GraphStoreStatus::Ok &&
      !newer_generation(decoded.view.generation, current.generation)) {
    return GraphStoreStatus::InvalidGraph;
  }

  const std::size_t target_index =
      inspect_status == GraphStoreStatus::Ok ? 1 - current.slot_index : 0;
  const std::uint32_t target_offset = kSlotOffsets[target_index];
  const GraphSlotHeader prepared_header{
      decoded.view.generation,
      static_cast<std::uint32_t>(size),
      crc32(graph_bytes, size),
      kGraphReservedValue,
      GraphSlotState::Prepared};

  if (!device_.erase(target_offset, kGraphSlotSize)) {
    return GraphStoreStatus::StorageError;
  }

  std::array<std::uint8_t, kGraphHeaderBytes> raw_header{};
  encode_header(prepared_header, raw_header.data());
  if (!device_.write(target_offset, raw_header.data(), raw_header.size()) ||
      !device_.write(target_offset + kGraphHeaderBytes, graph_bytes, size)) {
    return GraphStoreStatus::StorageError;
  }

  Crc32 readback_crc;
  std::array<std::uint8_t, kVerifyChunkBytes> readback{};
  for (std::size_t offset = 0; offset < size;) {
    const std::size_t chunk =
        std::min(readback.size(), static_cast<std::size_t>(size) - offset);
    if (!device_.read(target_offset + kGraphHeaderBytes + offset,
                      readback.data(), chunk)) {
      return GraphStoreStatus::StorageError;
    }
    if (!bytes_equal(readback.data(), graph_bytes + offset, chunk)) {
      return GraphStoreStatus::VerificationError;
    }
    readback_crc.update(readback.data(), chunk);
    offset += chunk;
  }
  if (readback_crc.finish() != prepared_header.graph_crc32) {
    return GraphStoreStatus::VerificationError;
  }

  std::array<std::uint8_t, sizeof(std::uint32_t)> committed_state{};
  write_u32(committed_state.data(),
            static_cast<std::uint32_t>(GraphSlotState::Committed));
  if (!device_.write(target_offset + 24, committed_state.data(),
                     committed_state.size())) {
    return GraphStoreStatus::StorageError;
  }

  GraphSlotMetadata installed{};
  if (inspect(&installed) != GraphStoreStatus::Ok ||
      installed.slot_index != target_index ||
      installed.generation != prepared_header.generation ||
      installed.graph_length != prepared_header.graph_length ||
      installed.graph_crc32 != prepared_header.graph_crc32) {
    return GraphStoreStatus::VerificationError;
  }
  return GraphStoreStatus::Ok;
}

PARTCH_SRAM_TEXT GraphStoreStatus GraphStore::load(
    const GraphSlotMetadata& metadata, std::uint8_t* destination,
    std::size_t capacity, std::size_t* loaded_size) {
  if (metadata.slot_index >= kSlotCount || destination == nullptr ||
      loaded_size == nullptr || metadata.graph_length < graph::kGraphHeaderBytes ||
      metadata.graph_length > kMaxStoredGraphBytes ||
      metadata.graph_length > capacity || !valid_capacity(device_)) {
    return GraphStoreStatus::VerificationError;
  }

  std::array<std::uint8_t, kGraphHeaderBytes> raw_header{};
  const std::uint32_t slot_offset = kSlotOffsets[metadata.slot_index];
  if (!device_.read(slot_offset, raw_header.data(), raw_header.size())) {
    return GraphStoreStatus::StorageError;
  }
  const GraphSlotHeader header = decode_header(raw_header.data());
  if (!valid_header(header, raw_header.data()) ||
      header.generation != metadata.generation ||
      header.graph_length != metadata.graph_length ||
      header.graph_crc32 != metadata.graph_crc32) {
    return GraphStoreStatus::VerificationError;
  }

  if (!device_.read(slot_offset + kGraphHeaderBytes, destination,
                    metadata.graph_length)) {
    return GraphStoreStatus::StorageError;
  }
  if (crc32(destination, metadata.graph_length) != metadata.graph_crc32) {
    return GraphStoreStatus::VerificationError;
  }
  const graph::GraphDecodeResult decoded =
      graph::decode_graph(destination, metadata.graph_length);
  if (decoded.status != graph::GraphDecodeStatus::Ok ||
      decoded.view.generation != metadata.generation ||
      graph::validate_graph(decoded.view).status !=
          graph::GraphValidationStatus::Ok) {
    return GraphStoreStatus::VerificationError;
  }
  *loaded_size = metadata.graph_length;
  return GraphStoreStatus::Ok;
}

}  // namespace partch::storage
