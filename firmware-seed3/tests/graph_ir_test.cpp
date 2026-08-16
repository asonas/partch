#include "checksum/crc32.h"
#include "graph/graph_ir.h"
#include "test_support.h"

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <string>
#include <vector>

namespace {

using partch::graph::BindingSourceKind;
using partch::graph::GraphDecodeStatus;
using partch::graph::GraphValidationStatus;
using partch::graph::NodeType;

constexpr std::size_t kHeaderBytes = 32;
constexpr std::size_t kNodeBytes = 16;
constexpr std::size_t kEdgeBytes = 8;
constexpr std::size_t kParameterBytes = 12;
constexpr std::size_t kBindingBytes = 20;

std::vector<std::uint8_t> load_fixture() {
  std::ifstream input("../../test/fixtures/graph-ir/v1/basic_saw.bin",
                      std::ios::binary);
  return {std::istreambuf_iterator<char>(input),
          std::istreambuf_iterator<char>()};
}

void write_u16(std::vector<std::uint8_t>& bytes,
               std::size_t offset,
               std::uint16_t value) {
  bytes[offset] = static_cast<std::uint8_t>(value);
  bytes[offset + 1] = static_cast<std::uint8_t>(value >> 8);
}

void write_u32(std::vector<std::uint8_t>& bytes,
               std::size_t offset,
               std::uint32_t value) {
  bytes[offset] = static_cast<std::uint8_t>(value);
  bytes[offset + 1] = static_cast<std::uint8_t>(value >> 8);
  bytes[offset + 2] = static_cast<std::uint8_t>(value >> 16);
  bytes[offset + 3] = static_cast<std::uint8_t>(value >> 24);
}

void refresh_crc(std::vector<std::uint8_t>& bytes) {
  const std::uint32_t crc = partch::checksum::crc32_iso_hdlc(
      bytes.data() + kHeaderBytes, bytes.size() - kHeaderBytes);
  write_u32(bytes, 24, crc);
}

bool validates_the_basic_saw_fixture() {
  const std::vector<std::uint8_t> bytes = load_fixture();
  CHECK_EQ(bytes.size(), 196u);

  const auto decoded =
      partch::graph::decode_graph(bytes.data(), bytes.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::Ok);
  CHECK_EQ(decoded.view.generation, 1u);
  CHECK_EQ(decoded.view.node_count, 3u);
  CHECK_EQ(decoded.view.edge_count, 2u);
  CHECK_EQ(decoded.view.parameter_count, 5u);
  CHECK_EQ(decoded.view.binding_count, 2u);
  CHECK_EQ(decoded.view.payload_size, 164u);

  const auto validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::Ok);
  CHECK_EQ(validated.definition.nodes[0].node_id, 1u);
  CHECK_EQ(validated.definition.nodes[0].type, NodeType::Oscillator);
  CHECK_EQ(validated.definition.nodes[1].type, NodeType::Gain);
  CHECK_EQ(validated.definition.nodes[2].type, NodeType::StereoOutput);
  CHECK_EQ(validated.definition.bindings[0].source_kind,
           BindingSourceKind::Pot);
  CHECK_EQ(validated.definition.bindings[0].flags, 1u);
  CHECK_EQ(validated.definition.bindings[1].source_kind,
           BindingSourceKind::MidiNote);
  CHECK_EQ(validated.definition.bindings[1].flags, 0u);

  constexpr std::size_t binding_start = kHeaderBytes + 3 * kNodeBytes +
                                        2 * kEdgeBytes +
                                        5 * kParameterBytes;
  for (std::size_t binding = 0; binding < 2; ++binding) {
    for (std::size_t reserved = 16; reserved < kBindingBytes; ++reserved) {
      CHECK_EQ(bytes[binding_start + binding * kBindingBytes + reserved], 0u);
    }
  }
  return true;
}

bool rejects_short_headers_and_oversized_payloads() {
  const std::vector<std::uint8_t> bytes = load_fixture();
  auto decoded = partch::graph::decode_graph(bytes.data(), kHeaderBytes - 1);
  CHECK_EQ(decoded.status, GraphDecodeStatus::HeaderTooShort);

  std::vector<std::uint8_t> oversized = bytes;
  write_u32(oversized, 20, partch::graph::kMaxGraphBytes);
  decoded = partch::graph::decode_graph(oversized.data(), oversized.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::PayloadTooLarge);
  return true;
}

bool rejects_payload_size_mismatches() {
  const std::vector<std::uint8_t> bytes = load_fixture();

  std::vector<std::uint8_t> longer = bytes;
  longer.push_back(0);
  auto decoded = partch::graph::decode_graph(longer.data(), longer.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::SizeMismatch);

  std::vector<std::uint8_t> shorter = bytes;
  shorter.pop_back();
  decoded = partch::graph::decode_graph(shorter.data(), shorter.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::SizeMismatch);
  return true;
}

bool rejects_crc_mismatches_and_record_boundary_cuts() {
  std::vector<std::uint8_t> corrupt = load_fixture();
  corrupt.back() ^= 0xff;
  auto decoded = partch::graph::decode_graph(corrupt.data(), corrupt.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::CrcMismatch);

  std::vector<std::uint8_t> cut = load_fixture();
  write_u16(cut, 12, 4);
  decoded = partch::graph::decode_graph(cut.data(), cut.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::RecordBoundaryMismatch);
  return true;
}

bool rejects_unknown_node_types_and_duplicate_ids() {
  std::vector<std::uint8_t> unknown = load_fixture();
  unknown[kHeaderBytes + 2] = 99;
  refresh_crc(unknown);
  auto decoded = partch::graph::decode_graph(unknown.data(), unknown.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::Ok);
  auto validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::UnknownNodeType);

  std::vector<std::uint8_t> duplicate = load_fixture();
  write_u16(duplicate, kHeaderBytes + kNodeBytes, 1);
  refresh_crc(duplicate);
  decoded = partch::graph::decode_graph(duplicate.data(), duplicate.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::Ok);
  validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::DuplicateNodeId);
  return true;
}

bool rejects_missing_nodes_invalid_ports_and_cycles() {
  constexpr std::size_t edge_start = kHeaderBytes + 3 * kNodeBytes;

  std::vector<std::uint8_t> missing = load_fixture();
  write_u16(missing, edge_start + 3, 99);
  refresh_crc(missing);
  auto decoded = partch::graph::decode_graph(missing.data(), missing.size());
  auto validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::MissingNode);

  std::vector<std::uint8_t> invalid_port = load_fixture();
  invalid_port[edge_start + 2] = 1;
  refresh_crc(invalid_port);
  decoded =
      partch::graph::decode_graph(invalid_port.data(), invalid_port.size());
  validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::InvalidPort);

  std::vector<std::uint8_t> cycle = load_fixture();
  cycle[kHeaderBytes + 2] = static_cast<std::uint8_t>(NodeType::Gain);
  write_u16(cycle, edge_start + kEdgeBytes + 3, 1);
  refresh_crc(cycle);
  decoded = partch::graph::decode_graph(cycle.data(), cycle.size());
  validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::Cycle);
  return true;
}

bool rejects_non_finite_and_out_of_range_parameters() {
  constexpr std::size_t parameter_start =
      kHeaderBytes + 3 * kNodeBytes + 2 * kEdgeBytes;
  constexpr std::size_t frequency_value = parameter_start + kParameterBytes + 4;

  std::vector<std::uint8_t> infinite = load_fixture();
  write_u32(infinite, frequency_value, 0x7f800000u);
  refresh_crc(infinite);
  auto decoded =
      partch::graph::decode_graph(infinite.data(), infinite.size());
  auto validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::NonFiniteValue);

  std::vector<std::uint8_t> out_of_range = load_fixture();
  write_u32(out_of_range, frequency_value, 0x46ea6000u);  // 30000.0f
  refresh_crc(out_of_range);
  decoded = partch::graph::decode_graph(out_of_range.data(),
                                        out_of_range.size());
  validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::ParameterOutOfRange);
  return true;
}

bool rejects_lowpass_resonance_consistently_with_runtime() {
  std::vector<std::uint8_t> nodes(2 * kNodeBytes);
  std::vector<std::uint8_t> edges(kEdgeBytes);
  std::vector<std::uint8_t> parameters(2 * kParameterBytes);

  write_u16(nodes, 0, 1);
  nodes[2] = static_cast<std::uint8_t>(NodeType::Lowpass);
  write_u16(nodes, 4, 0);
  write_u16(nodes, 6, 2);
  write_u16(nodes, 8, 0);
  write_u16(nodes, 10, 1);

  write_u16(nodes, kNodeBytes, 2);
  nodes[kNodeBytes + 2] =
      static_cast<std::uint8_t>(NodeType::StereoOutput);
  write_u16(nodes, kNodeBytes + 4, 2);
  write_u16(nodes, kNodeBytes + 8, 1);

  write_u16(edges, 0, 1);
  edges[2] = 0;
  write_u16(edges, 3, 2);
  edges[5] = 0;

  write_u16(parameters, 0, 1);
  write_u16(parameters, 2, 1);
  write_u32(parameters, 4, 0x447a0000u);  // 1000.0f
  write_u16(parameters, kParameterBytes, 1);
  write_u16(parameters, kParameterBytes + 2, 2);
  write_u32(parameters, kParameterBytes + 4, 0x3f000000u);  // 0.5f

  partch::graph::GraphView view;
  view.node_count = 2;
  view.edge_count = 1;
  view.parameter_count = 2;
  view.node_records = nodes.data();
  view.edge_records = edges.data();
  view.parameter_records = parameters.data();

  const auto validated = partch::graph::validate_graph(view);
  CHECK_EQ(validated.status, GraphValidationStatus::UnknownParameter);
  return true;
}

bool rejects_count_limits_and_invalid_offline_bindings() {
  std::vector<std::uint8_t> too_many_nodes = load_fixture();
  write_u16(too_many_nodes, 12, partch::graph::kMaxNodes + 1);
  auto decoded = partch::graph::decode_graph(too_many_nodes.data(),
                                             too_many_nodes.size());
  CHECK_EQ(decoded.status, GraphDecodeStatus::RecordLimitExceeded);

  constexpr std::size_t binding_start = kHeaderBytes + 3 * kNodeBytes +
                                        2 * kEdgeBytes +
                                        5 * kParameterBytes;
  std::vector<std::uint8_t> gate_target = load_fixture();
  write_u16(gate_target, binding_start + 4, 4);
  refresh_crc(gate_target);
  decoded =
      partch::graph::decode_graph(gate_target.data(), gate_target.size());
  auto validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::InvalidOfflineBinding);

  std::vector<std::uint8_t> midi_offline = load_fixture();
  midi_offline[binding_start + kBindingBytes + 15] = 1;
  refresh_crc(midi_offline);
  decoded =
      partch::graph::decode_graph(midi_offline.data(), midi_offline.size());
  validated = partch::graph::validate_graph(decoded.view);
  CHECK_EQ(validated.status, GraphValidationStatus::InvalidOfflineBinding);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"validates_the_basic_saw_fixture", validates_the_basic_saw_fixture},
      {"rejects_short_headers_and_oversized_payloads",
       rejects_short_headers_and_oversized_payloads},
      {"rejects_payload_size_mismatches", rejects_payload_size_mismatches},
      {"rejects_crc_mismatches_and_record_boundary_cuts",
       rejects_crc_mismatches_and_record_boundary_cuts},
      {"rejects_unknown_node_types_and_duplicate_ids",
       rejects_unknown_node_types_and_duplicate_ids},
      {"rejects_missing_nodes_invalid_ports_and_cycles",
       rejects_missing_nodes_invalid_ports_and_cycles},
      {"rejects_non_finite_and_out_of_range_parameters",
       rejects_non_finite_and_out_of_range_parameters},
      {"rejects_lowpass_resonance_consistently_with_runtime",
       rejects_lowpass_resonance_consistently_with_runtime},
      {"rejects_count_limits_and_invalid_offline_bindings",
       rejects_count_limits_and_invalid_offline_bindings},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
