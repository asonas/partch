#include "storage/graph_store.h"
#include "storage/graph_storage_device.h"
#include "checksum/crc32.h"
#include "graph/graph_ir.h"
#include "test_support.h"

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <vector>

namespace {

constexpr std::size_t kGraphHeaderBytes = 32;

void put_u16(std::uint8_t* bytes, std::uint16_t value) {
  bytes[0] = static_cast<std::uint8_t>(value);
  bytes[1] = static_cast<std::uint8_t>(value >> 8);
}

void put_u32(std::uint8_t* bytes, std::uint32_t value) {
  bytes[0] = static_cast<std::uint8_t>(value);
  bytes[1] = static_cast<std::uint8_t>(value >> 8);
  bytes[2] = static_cast<std::uint8_t>(value >> 16);
  bytes[3] = static_cast<std::uint8_t>(value >> 24);
}

void put_f32(std::uint8_t* bytes, float value) {
  std::uint32_t bits = 0;
  std::memcpy(&bits, &value, sizeof(bits));
  put_u32(bytes, bits);
}

std::vector<std::uint8_t> make_graph(std::uint32_t generation) {
  constexpr std::size_t node_count = 3;
  constexpr std::size_t edge_count = 2;
  constexpr std::size_t parameter_count = 4;
  constexpr std::size_t payload_size = node_count * 16 + edge_count * 8 +
                                        parameter_count * 12;
  std::vector<std::uint8_t> graph(kGraphHeaderBytes + payload_size, 0);
  std::memcpy(graph.data(), "PGRF", 4);
  put_u16(graph.data() + 4, 1);
  put_u16(graph.data() + 6, kGraphHeaderBytes);
  put_u32(graph.data() + 8, generation);
  put_u16(graph.data() + 12, node_count);
  put_u16(graph.data() + 14, edge_count);
  put_u16(graph.data() + 16, parameter_count);
  put_u16(graph.data() + 18, 0);
  put_u32(graph.data() + 20, payload_size);

  std::size_t offset = kGraphHeaderBytes;
  put_u16(graph.data() + offset, 1);
  graph[offset + 2] = 1;
  put_u16(graph.data() + offset + 6, 3);
  put_u16(graph.data() + offset + 10, 1);
  offset += 16;
  put_u16(graph.data() + offset, 2);
  graph[offset + 2] = 5;
  put_u16(graph.data() + offset + 4, 3);
  put_u16(graph.data() + offset + 6, 1);
  put_u16(graph.data() + offset + 8, 1);
  put_u16(graph.data() + offset + 10, 1);
  offset += 16;
  put_u16(graph.data() + offset, 3);
  graph[offset + 2] = 6;
  put_u16(graph.data() + offset + 8, 2);
  offset += 16;

  put_u16(graph.data() + offset, 1);
  put_u16(graph.data() + offset + 3, 2);
  offset += 8;
  put_u16(graph.data() + offset, 2);
  put_u16(graph.data() + offset + 3, 3);
  offset += 8;

  put_u16(graph.data() + offset, 1);
  put_u16(graph.data() + offset + 2, 1);
  put_f32(graph.data() + offset + 4, 0.0f);
  offset += 12;
  put_u16(graph.data() + offset, 1);
  put_u16(graph.data() + offset + 2, 2);
  put_f32(graph.data() + offset + 4, 440.0f);
  offset += 12;
  put_u16(graph.data() + offset, 1);
  put_u16(graph.data() + offset + 2, 3);
  put_f32(graph.data() + offset + 4, 1.0f);
  offset += 12;
  put_u16(graph.data() + offset, 2);
  put_u16(graph.data() + offset + 2, 1);
  put_f32(graph.data() + offset + 4, 0.0f);

  put_u32(graph.data() + 24,
          partch::checksum::crc32_iso_hdlc(
              graph.data() + kGraphHeaderBytes, payload_size));
  return graph;
}

void refresh_graph_payload_crc(std::vector<std::uint8_t>& graph) {
  put_u32(graph.data() + 24,
          partch::checksum::crc32_iso_hdlc(
              graph.data() + kGraphHeaderBytes,
              graph.size() - kGraphHeaderBytes));
}

std::vector<std::uint8_t> make_invalid_binding_graph(
    std::uint32_t generation) {
  std::vector<std::uint8_t> graph = make_graph(generation);
  const std::size_t binding_offset = graph.size();
  graph.resize(graph.size() + 20, 0);
  put_u16(graph.data() + 18, 1);
  put_u32(graph.data() + 20,
          static_cast<std::uint32_t>(graph.size() - kGraphHeaderBytes));
  graph[binding_offset] = 1;
  put_u16(graph.data() + binding_offset + 2, 1);
  put_u16(graph.data() + binding_offset + 4, 99);
  put_f32(graph.data() + binding_offset + 6, 0.0f);
  put_f32(graph.data() + binding_offset + 10, 1.0f);
  refresh_graph_payload_crc(graph);
  return graph;
}

std::vector<std::uint8_t> make_cycle_graph(std::uint32_t generation) {
  std::vector<std::uint8_t> graph = make_graph(generation);
  graph.resize(kGraphHeaderBytes + 3 * 16 + 2 * 8 + 2 * 12);
  put_u16(graph.data() + 16, 2);
  put_u32(graph.data() + 20,
          static_cast<std::uint32_t>(graph.size() - kGraphHeaderBytes));

  const std::size_t first_node = kGraphHeaderBytes;
  graph[first_node + 2] =
      static_cast<std::uint8_t>(partch::graph::NodeType::Gain);
  put_u16(graph.data() + first_node + 6, 1);

  const std::size_t second_node = first_node + 16;
  put_u16(graph.data() + second_node + 4, 1);

  const std::size_t second_parameter =
      kGraphHeaderBytes + 3 * 16 + 2 * 8 + 12;
  put_u16(graph.data() + second_parameter, 2);
  put_u16(graph.data() + second_parameter + 2, 1);
  put_f32(graph.data() + second_parameter + 4, 0.0f);

  const std::size_t second_edge = kGraphHeaderBytes + 3 * 16 + 8;
  put_u16(graph.data() + second_edge + 3, 1);
  refresh_graph_payload_crc(graph);
  return graph;
}

class FakeDevice final : public partch::storage::GraphStorageDevice {
 public:
  FakeDevice()
      : bytes(partch::storage::kGraphSlotBOffset +
                  partch::storage::kGraphSlotSize,
              0xff) {}

  std::size_t capacity() const override { return bytes.size(); }

  bool read(std::uint32_t offset, std::uint8_t* destination,
            std::size_t size) override {
    if (fail_read || destination == nullptr ||
        static_cast<std::size_t>(offset) + size > bytes.size()) return false;
    std::memcpy(destination, bytes.data() + offset, size);
    if (corrupt_readback && has_written && size > 0 &&
        offset >= partch::storage::kGraphSlotBOffset +
                      partch::storage::kGraphHeaderBytes) {
      destination[0] ^= 0x01;
      corrupt_readback = false;
    }
    return true;
  }

  bool write(std::uint32_t offset, const std::uint8_t* source,
             std::size_t size) override {
    if (source == nullptr || static_cast<std::size_t>(offset) + size > bytes.size() ||
        (fail_commit && size == sizeof(std::uint32_t) &&
         (offset == partch::storage::kGraphSlotAOffset + 24 ||
          offset == partch::storage::kGraphSlotBOffset + 24))) return false;
    for (std::size_t index = 0; index < size; ++index) {
      bytes[offset + index] &= source[index];
    }
    has_written = true;
    return true;
  }

  bool erase(std::uint32_t offset, std::size_t size) override {
    if (fail_erase || static_cast<std::size_t>(offset) + size > bytes.size()) {
      return false;
    }
    std::fill(bytes.begin() + offset, bytes.begin() + offset + size, 0xff);
    return true;
  }

  void patch_u32(std::uint32_t offset, std::uint32_t value) {
    put_u32(bytes.data() + offset, value);
  }

  std::vector<std::uint8_t> bytes;
  bool fail_read = false;
  bool fail_erase = false;
  bool fail_commit = false;
  bool corrupt_readback = false;
  bool has_written = false;
};

bool write_slot(FakeDevice& device, std::size_t slot_index,
                const std::vector<std::uint8_t>& graph,
                std::uint32_t generation,
                partch::storage::GraphSlotState state) {
  const std::uint32_t offset = slot_index == 0
                                   ? partch::storage::kGraphSlotAOffset
                                   : partch::storage::kGraphSlotBOffset;
  CHECK(device.erase(offset, partch::storage::kGraphSlotSize));
  std::array<std::uint8_t, partch::storage::kGraphHeaderBytes> header{};
  std::fill(header.begin(), header.end(), 0xff);
  std::memcpy(header.data(), "PGST", 4);
  put_u16(header.data() + 4, partch::storage::kGraphFormatVersion);
  put_u16(header.data() + 6, partch::storage::kGraphHeaderBytes);
  put_u32(header.data() + 8, generation);
  put_u32(header.data() + 12, graph.size());
  put_u32(header.data() + 16,
          partch::checksum::crc32_iso_hdlc(graph.data(), graph.size()));
  put_u32(header.data() + 20, partch::storage::kGraphReservedValue);
  put_u32(header.data() + 24, static_cast<std::uint32_t>(state));
  std::copy(header.begin(), header.end(), device.bytes.begin() + offset);
  std::copy(graph.begin(), graph.end(), device.bytes.begin() + offset +
                                             partch::storage::kGraphHeaderBytes);
  return true;
}

bool installs_graph_and_switches_slots() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto first = make_graph(1);
  const auto second = make_graph(2);
  CHECK_EQ(store.install(first.data(), first.size()),
           partch::storage::GraphStoreStatus::Ok);
  partch::storage::GraphSlotMetadata current{};
  partch::storage::GraphSlotMetadata previous{};
  CHECK_EQ(store.inspect(&current, &previous),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(current.slot_index, 0u);
  CHECK_EQ(current.generation, 1u);
  CHECK_EQ(store.install(second.data(), second.size()),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(store.inspect(&current, &previous),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(current.slot_index, 1u);
  CHECK_EQ(current.generation, 2u);
  CHECK_EQ(previous.slot_index, 0u);
  return true;
}

bool rejects_same_and_old_generations_without_erasing_current() {
  const std::array<std::pair<std::uint32_t, std::uint32_t>, 3> cases = {{
      {10, 10},
      {10, 9},
      {0, 0xffffffffu},
  }};
  for (const auto& generation_case : cases) {
    FakeDevice device;
    partch::storage::GraphStore store(device);
    const auto current_graph = make_graph(generation_case.first);
    const auto candidate_graph = make_graph(generation_case.second);
    CHECK_EQ(store.install(current_graph.data(), current_graph.size()),
             partch::storage::GraphStoreStatus::Ok);
    CHECK_EQ(store.install(candidate_graph.data(), candidate_graph.size()),
             partch::storage::GraphStoreStatus::InvalidGraph);

    partch::storage::GraphSlotMetadata current{};
    CHECK_EQ(store.inspect(&current), partch::storage::GraphStoreStatus::Ok);
    CHECK_EQ(current.slot_index, 0u);
    CHECK_EQ(current.generation, generation_case.first);
  }
  return true;
}

bool accepts_any_generation_without_a_valid_slot() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto graph = make_graph(0);
  CHECK_EQ(store.install(graph.data(), graph.size()),
           partch::storage::GraphStoreStatus::Ok);

  partch::storage::GraphSlotMetadata current{};
  CHECK_EQ(store.inspect(&current), partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(current.generation, 0u);
  return true;
}

bool compares_generations_with_wraparound() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto graph = make_graph(0xffffffffu);
  CHECK(write_slot(device, 0, graph, 0xffffffffu,
                   partch::storage::GraphSlotState::Committed));
  const auto next = make_graph(0);
  CHECK_EQ(store.install(next.data(), next.size()),
           partch::storage::GraphStoreStatus::Ok);
  partch::storage::GraphSlotMetadata current{};
  CHECK_EQ(store.inspect(&current), partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(current.slot_index, 1u);
  CHECK_EQ(current.generation, 0u);
  return true;
}

bool ignores_prepared_and_invalid_candidates() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto graph = make_graph(7);
  CHECK(write_slot(device, 0, graph, 7,
                   partch::storage::GraphSlotState::Prepared));
  partch::storage::GraphSlotMetadata current{};
  CHECK_EQ(store.inspect(&current),
           partch::storage::GraphStoreStatus::NoValidSlot);
  CHECK(write_slot(device, 0, graph, 7,
                   partch::storage::GraphSlotState::Committed));
  device.patch_u32(partch::storage::kGraphSlotAOffset + 20, 1);
  CHECK_EQ(store.inspect(&current),
           partch::storage::GraphStoreStatus::NoValidSlot);
  return true;
}

bool rejects_decodable_but_invalid_graph_candidates() {
  std::vector<std::uint8_t> unknown_node = make_graph(1);
  unknown_node[kGraphHeaderBytes + 2] = 99;
  refresh_graph_payload_crc(unknown_node);

  const std::vector<std::uint8_t> cycle = make_cycle_graph(1);

  const std::array<std::pair<std::vector<std::uint8_t>,
                             partch::graph::GraphValidationStatus>, 3>
      candidates = {{
          {unknown_node, partch::graph::GraphValidationStatus::UnknownNodeType},
          {cycle, partch::graph::GraphValidationStatus::Cycle},
          {make_invalid_binding_graph(1),
           partch::graph::GraphValidationStatus::InvalidBinding},
      }};
  for (const auto& candidate : candidates) {
    const auto decoded =
        partch::graph::decode_graph(candidate.first.data(), candidate.first.size());
    CHECK_EQ(decoded.status, partch::graph::GraphDecodeStatus::Ok);
    const auto validation = partch::graph::validate_graph(decoded.view);
    CHECK_EQ(validation.status, candidate.second);

    FakeDevice device;
    partch::storage::GraphStore store(device);
    CHECK(write_slot(device, 0, candidate.first, 1,
                     partch::storage::GraphSlotState::Committed));
    partch::storage::GraphSlotMetadata current{};
    CHECK_EQ(store.inspect(&current),
             partch::storage::GraphStoreStatus::NoValidSlot);
  }
  return true;
}

bool preserves_previous_when_commit_fails() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto first = make_graph(1);
  const auto second = make_graph(2);
  CHECK_EQ(store.install(first.data(), first.size()),
           partch::storage::GraphStoreStatus::Ok);
  device.fail_commit = true;
  CHECK_EQ(store.install(second.data(), second.size()),
           partch::storage::GraphStoreStatus::StorageError);
  device.fail_commit = false;
  partch::storage::GraphSlotMetadata current{};
  CHECK_EQ(store.inspect(&current),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(current.slot_index, 0u);
  CHECK_EQ(current.generation, 1u);
  return true;
}

bool preserves_previous_when_readback_differs() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto first = make_graph(1);
  const auto second = make_graph(2);
  CHECK_EQ(store.install(first.data(), first.size()),
           partch::storage::GraphStoreStatus::Ok);
  device.corrupt_readback = true;
  CHECK_EQ(store.install(second.data(), second.size()),
           partch::storage::GraphStoreStatus::VerificationError);
  partch::storage::GraphSlotMetadata current{};
  CHECK_EQ(store.inspect(&current),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(current.slot_index, 0u);
  return true;
}

bool rejects_crc_and_payload_corruption() {
  const auto graph = make_graph(1);
  {
    FakeDevice device;
    partch::storage::GraphStore store(device);
    CHECK_EQ(store.install(graph.data(), graph.size()),
             partch::storage::GraphStoreStatus::Ok);
    device.patch_u32(partch::storage::kGraphSlotAOffset + 16, 0);
    partch::storage::GraphSlotMetadata current{};
    CHECK_EQ(store.inspect(&current),
             partch::storage::GraphStoreStatus::NoValidSlot);
  }
  {
    FakeDevice device;
    partch::storage::GraphStore store(device);
    CHECK_EQ(store.install(graph.data(), graph.size()),
             partch::storage::GraphStoreStatus::Ok);
    device.bytes[partch::storage::kGraphSlotAOffset +
                 partch::storage::kGraphHeaderBytes + 1] ^= 0x80;
    partch::storage::GraphSlotMetadata current{};
    CHECK_EQ(store.inspect(&current),
             partch::storage::GraphStoreStatus::NoValidSlot);
  }
  return true;
}

bool reports_no_valid_slot_when_both_are_invalid() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto graph = make_graph(1);
  CHECK(write_slot(device, 0, graph, 1,
                   partch::storage::GraphSlotState::Prepared));
  CHECK(write_slot(device, 1, graph, 2,
                   partch::storage::GraphSlotState::Prepared));
  partch::storage::GraphSlotMetadata current{};
  partch::storage::GraphSlotMetadata previous{};
  CHECK_EQ(store.inspect(&current, &previous),
           partch::storage::GraphStoreStatus::NoValidSlot);
  return true;
}

}  // namespace

int main() {
  const std::array<std::pair<const char*, bool (*)()>, 10> tests = {{
      {"installs_graph_and_switches_slots", installs_graph_and_switches_slots},
      {"rejects_same_and_old_generations_without_erasing_current",
       rejects_same_and_old_generations_without_erasing_current},
      {"accepts_any_generation_without_a_valid_slot",
       accepts_any_generation_without_a_valid_slot},
      {"compares_generations_with_wraparound", compares_generations_with_wraparound},
      {"ignores_prepared_and_invalid_candidates", ignores_prepared_and_invalid_candidates},
      {"rejects_decodable_but_invalid_graph_candidates",
       rejects_decodable_but_invalid_graph_candidates},
      {"preserves_previous_when_commit_fails", preserves_previous_when_commit_fails},
      {"preserves_previous_when_readback_differs", preserves_previous_when_readback_differs},
      {"rejects_crc_and_payload_corruption", rejects_crc_and_payload_corruption},
      {"reports_no_valid_slot_when_both_are_invalid", reports_no_valid_slot_when_both_are_invalid},
  }};
  bool passed = true;
  for (const auto& test : tests) {
    const bool result = test.second();
    std::printf("%s %s\n", result ? "PASS" : "FAIL", test.first);
    passed = passed && result;
  }
  return passed ? 0 : 1;
}
