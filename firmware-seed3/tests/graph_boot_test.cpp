#include "storage/graph_boot.h"
#include "storage/graph_store.h"
#include "storage/graph_storage_device.h"
#include "checksum/crc32.h"
#include "test_support.h"

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <vector>

namespace {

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

std::vector<std::uint8_t> make_graph(std::uint32_t generation,
                                     bool valid = true) {
  constexpr std::size_t header_bytes = 32;
  constexpr std::size_t payload_size = 3 * 16 + 2 * 8 + 4 * 12;
  std::vector<std::uint8_t> graph(header_bytes + payload_size, 0);
  std::memcpy(graph.data(), valid ? "PGRF" : "XXXX", 4);
  put_u16(graph.data() + 4, 1);
  put_u16(graph.data() + 6, header_bytes);
  put_u32(graph.data() + 8, generation);
  put_u16(graph.data() + 12, 3);
  put_u16(graph.data() + 14, 2);
  put_u16(graph.data() + 16, 4);
  put_u16(graph.data() + 18, 0);
  put_u32(graph.data() + 20, payload_size);

  std::size_t offset = header_bytes;
  const std::array<std::array<std::uint16_t, 6>, 3> nodes = {{
      {{1, 1, 0, 3, 0, 1}}, {{2, 5, 3, 1, 1, 1}}, {{3, 6, 0, 0, 2, 0}}}};
  for (const auto& node : nodes) {
    put_u16(graph.data() + offset, node[0]);
    graph[offset + 2] = static_cast<std::uint8_t>(node[1]);
    put_u16(graph.data() + offset + 4, node[2]);
    put_u16(graph.data() + offset + 6, node[3]);
    put_u16(graph.data() + offset + 8, node[4]);
    put_u16(graph.data() + offset + 10, node[5]);
    offset += 16;
  }
  const std::array<std::array<std::uint16_t, 2>, 2> edges = {{
      {{1, 2}}, {{2, 3}}}};
  for (const auto& edge : edges) {
    put_u16(graph.data() + offset, edge[0]);
    put_u16(graph.data() + offset + 3, edge[1]);
    offset += 8;
  }
  const std::array<std::pair<std::uint16_t, float>, 4> parameters = {{
      {1, 0.0f}, {2, 440.0f}, {3, 1.0f}, {1, 0.0f}}};
  const std::array<std::uint16_t, 4> parameter_nodes = {{1, 1, 1, 2}};
  for (std::size_t index = 0; index < parameters.size(); ++index) {
    put_u16(graph.data() + offset, parameter_nodes[index]);
    put_u16(graph.data() + offset + 2, parameters[index].first);
    put_f32(graph.data() + offset + 4, parameters[index].second);
    offset += 12;
  }
  put_u32(graph.data() + 24,
          partch::checksum::crc32_iso_hdlc(graph.data() + header_bytes,
                                            payload_size));
  return graph;
}

class FakeDevice final : public partch::storage::GraphStorageDevice {
 public:
  FakeDevice() : bytes(partch::storage::kGraphSlotBOffset +
                           partch::storage::kGraphSlotSize,
                       0xff) {}

  std::size_t capacity() const override { return 8 * 1024 * 1024; }
  bool read(std::uint32_t offset, std::uint8_t* destination,
            std::size_t size) override {
    if (fail_read || destination == nullptr ||
        static_cast<std::size_t>(offset) + size > bytes.size()) return false;
    std::memcpy(destination, bytes.data() + offset, size);
    return true;
  }
  bool write(std::uint32_t offset, const std::uint8_t* source,
             std::size_t size) override {
    if (source == nullptr || static_cast<std::size_t>(offset) + size > bytes.size()) {
      return false;
    }
    for (std::size_t index = 0; index < size; ++index) {
      bytes[offset + index] &= source[index];
    }
    return true;
  }
  bool erase(std::uint32_t offset, std::size_t size) override {
    if (static_cast<std::size_t>(offset) + size > bytes.size()) return false;
    std::fill(bytes.begin() + offset, bytes.begin() + offset + size, 0xff);
    return true;
  }

  std::vector<std::uint8_t> bytes;
  bool fail_read = false;
};

struct PrepareContext {
  std::array<std::uint32_t, 2> generations{};
  std::size_t calls = 0;
  std::size_t failures = 0;
};

bool prepare_graph(void* opaque, const partch::graph::GraphDefinition& graph) {
  auto& context = *static_cast<PrepareContext*>(opaque);
  if (context.calls < context.generations.size()) {
    context.generations[context.calls] = graph.generation;
  }
  ++context.calls;
  if (context.failures > 0) {
    --context.failures;
    return false;
  }
  return true;
}

bool boot_loads_current_graph() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto graph = make_graph(1);
  CHECK_EQ(store.install(graph.data(), graph.size()),
           partch::storage::GraphStoreStatus::Ok);
  PrepareContext context;
  partch::storage::GraphBoot boot(store, prepare_graph, &context);
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> current{};
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> previous{};
  partch::storage::GraphBootMetadata loaded{};
  CHECK_EQ(boot.load(current.data(), current.size(), previous.data(),
                     previous.size(), &loaded),
           partch::storage::GraphBootStatus::Loaded);
  CHECK_EQ(context.calls, 1u);
  CHECK_EQ(context.generations[0], 1u);
  CHECK_EQ(loaded.generation, 1u);
  return true;
}

bool falls_back_to_previous_when_current_prepare_fails() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto first = make_graph(1);
  const auto second = make_graph(2);
  CHECK_EQ(store.install(first.data(), first.size()),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(store.install(second.data(), second.size()),
           partch::storage::GraphStoreStatus::Ok);
  PrepareContext context;
  context.failures = 1;
  partch::storage::GraphBoot boot(store, prepare_graph, &context);
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> current{};
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> previous{};
  partch::storage::GraphBootMetadata loaded{};
  CHECK_EQ(boot.load(current.data(), current.size(), previous.data(),
                     previous.size(), &loaded),
           partch::storage::GraphBootStatus::Loaded);
  CHECK_EQ(context.calls, 2u);
  CHECK_EQ(context.generations[0], 2u);
  CHECK_EQ(context.generations[1], 1u);
  CHECK_EQ(loaded.generation, 1u);
  return true;
}

bool reports_evaluation_error_when_both_prepares_fail() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto first = make_graph(1);
  const auto second = make_graph(2);
  CHECK_EQ(store.install(first.data(), first.size()),
           partch::storage::GraphStoreStatus::Ok);
  CHECK_EQ(store.install(second.data(), second.size()),
           partch::storage::GraphStoreStatus::Ok);
  PrepareContext context;
  context.failures = 2;
  partch::storage::GraphBoot boot(store, prepare_graph, &context);
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> current{};
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> previous{};
  CHECK_EQ(boot.load(current.data(), current.size(), previous.data(),
                     previous.size(), nullptr),
           partch::storage::GraphBootStatus::EvaluationError);
  CHECK_EQ(context.calls, 2u);
  return true;
}

bool reports_no_valid_slot_without_calling_prepare() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  PrepareContext context;
  partch::storage::GraphBoot boot(store, prepare_graph, &context);
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> current{};
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> previous{};
  CHECK_EQ(boot.load(current.data(), current.size(), previous.data(),
                     previous.size(), nullptr),
           partch::storage::GraphBootStatus::NoValidSlot);
  CHECK_EQ(context.calls, 0u);
  return true;
}

bool reports_storage_error_without_calling_prepare() {
  FakeDevice device;
  device.fail_read = true;
  partch::storage::GraphStore store(device);
  PrepareContext context;
  partch::storage::GraphBoot boot(store, prepare_graph, &context);
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> current{};
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> previous{};
  CHECK_EQ(boot.load(current.data(), current.size(), previous.data(),
                     previous.size(), nullptr),
           partch::storage::GraphBootStatus::StorageError);
  CHECK_EQ(context.calls, 0u);
  return true;
}

bool rejects_graph_ir_decode_failure() {
  FakeDevice device;
  partch::storage::GraphStore store(device);
  const auto invalid = make_graph(1, false);
  const std::uint32_t offset = partch::storage::kGraphSlotAOffset;
  CHECK(device.erase(offset, partch::storage::kGraphSlotSize));
  std::array<std::uint8_t, partch::storage::kGraphHeaderBytes> header{};
  std::fill(header.begin(), header.end(), 0xff);
  std::memcpy(header.data(), "PGST", 4);
  put_u16(header.data() + 4, partch::storage::kGraphFormatVersion);
  put_u16(header.data() + 6, partch::storage::kGraphHeaderBytes);
  put_u32(header.data() + 8, 1);
  put_u32(header.data() + 12, invalid.size());
  put_u32(header.data() + 16,
          partch::checksum::crc32_iso_hdlc(invalid.data(), invalid.size()));
  put_u32(header.data() + 20, partch::storage::kGraphReservedValue);
  put_u32(header.data() + 24,
          static_cast<std::uint32_t>(partch::storage::GraphSlotState::Committed));
  std::copy(header.begin(), header.end(), device.bytes.begin() + offset);
  std::copy(invalid.begin(), invalid.end(), device.bytes.begin() + offset +
                                               partch::storage::kGraphHeaderBytes);
  PrepareContext context;
  partch::storage::GraphBoot boot(store, prepare_graph, &context);
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> current{};
  std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes> previous{};
  CHECK_EQ(boot.load(current.data(), current.size(), previous.data(),
                     previous.size(), nullptr),
           partch::storage::GraphBootStatus::NoValidSlot);
  CHECK_EQ(context.calls, 0u);
  return true;
}

}  // namespace

int main() {
  const std::array<std::pair<const char*, bool (*)()>, 6> tests = {{
      {"boot_loads_current_graph", boot_loads_current_graph},
      {"falls_back_to_previous_when_current_prepare_fails", falls_back_to_previous_when_current_prepare_fails},
      {"reports_evaluation_error_when_both_prepares_fail", reports_evaluation_error_when_both_prepares_fail},
      {"reports_no_valid_slot_without_calling_prepare", reports_no_valid_slot_without_calling_prepare},
      {"reports_storage_error_without_calling_prepare", reports_storage_error_without_calling_prepare},
      {"rejects_graph_ir_decode_failure", rejects_graph_ir_decode_failure},
  }};
  bool passed = true;
  for (const auto& test : tests) {
    const bool result = test.second();
    std::printf("%s %s\n", result ? "PASS" : "FAIL", test.first);
    passed = passed && result;
  }
  return passed ? 0 : 1;
}
