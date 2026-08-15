#pragma once

#include <array>
#include <cstddef>
#include <cstdint>

namespace partch::graph {

constexpr std::size_t kGraphHeaderBytes = 32;
constexpr std::size_t kNodeRecordBytes = 16;
constexpr std::size_t kEdgeRecordBytes = 8;
constexpr std::size_t kParameterRecordBytes = 12;
// Binding bytes 16 through 19 are reserved so the record is exactly 20 bytes.
constexpr std::size_t kBindingRecordBytes = 20;
constexpr std::size_t kMaxGraphBytes = 32 * 1024;
constexpr std::size_t kMaxNodes = 32;
constexpr std::size_t kMaxEdges = 64;
constexpr std::size_t kMaxParameters = 128;
constexpr std::size_t kMaxBindings = 16;

enum class NodeType : std::uint8_t {
  Oscillator = 1,
  Mixer = 2,
  Adsr = 3,
  Lowpass = 4,
  Gain = 5,
  StereoOutput = 6,
};

enum class BindingSourceKind : std::uint8_t {
  Pot = 1,
  MidiNote = 2,
};

enum class GraphDecodeStatus : std::uint8_t {
  Ok,
  HeaderTooShort,
  InvalidMagic,
  UnsupportedVersion,
  InvalidHeaderSize,
  PayloadTooLarge,
  SizeMismatch,
  RecordLimitExceeded,
  RecordBoundaryMismatch,
  CrcMismatch,
};

enum class GraphValidationStatus : std::uint8_t {
  Ok,
  EmptyGraph,
  UnknownNodeType,
  DuplicateNodeId,
  InvalidRecordRange,
  MissingNode,
  InvalidPort,
  Cycle,
  UnknownParameter,
  NonFiniteValue,
  ParameterOutOfRange,
  UnknownBindingSource,
  InvalidBinding,
  InvalidOfflineBinding,
};

struct NodeDefinition {
  std::uint16_t node_id = 0;
  NodeType type = NodeType::Oscillator;
  std::uint8_t flags = 0;
  std::uint16_t parameter_start = 0;
  std::uint16_t parameter_count = 0;
  std::uint16_t edge_start = 0;
  std::uint16_t edge_count = 0;
};

struct EdgeDefinition {
  std::uint16_t source_node = 0;
  std::uint8_t source_port = 0;
  std::uint16_t destination_node = 0;
  std::uint8_t destination_port = 0;
};

struct ParameterDefinition {
  std::uint16_t node_id = 0;
  std::uint16_t parameter_id = 0;
  float value = 0.0f;
  std::uint16_t smoothing_ms = 0;
  std::uint16_t flags = 0;
};

struct BindingDefinition {
  BindingSourceKind source_kind = BindingSourceKind::Pot;
  std::uint8_t source_index = 0;
  std::uint16_t target_node = 0;
  std::uint16_t target_parameter = 0;
  float min = 0.0f;
  float max = 0.0f;
  std::uint8_t curve = 0;
  std::uint8_t flags = 0;
};

struct GraphView {
  std::uint32_t generation = 0;
  std::uint16_t node_count = 0;
  std::uint16_t edge_count = 0;
  std::uint16_t parameter_count = 0;
  std::uint16_t binding_count = 0;
  std::uint32_t payload_size = 0;
  std::uint32_t payload_crc32 = 0;
  std::uint32_t flags = 0;
  const std::uint8_t* node_records = nullptr;
  const std::uint8_t* edge_records = nullptr;
  const std::uint8_t* parameter_records = nullptr;
  const std::uint8_t* binding_records = nullptr;
};

struct GraphDefinition {
  std::uint32_t generation = 0;
  std::uint32_t payload_crc32 = 0;
  std::uint16_t node_count = 0;
  std::uint16_t edge_count = 0;
  std::uint16_t parameter_count = 0;
  std::uint16_t binding_count = 0;
  std::array<NodeDefinition, kMaxNodes> nodes{};
  std::array<EdgeDefinition, kMaxEdges> edges{};
  std::array<ParameterDefinition, kMaxParameters> parameters{};
  std::array<BindingDefinition, kMaxBindings> bindings{};
};

struct GraphDecodeResult {
  GraphDecodeStatus status = GraphDecodeStatus::HeaderTooShort;
  GraphView view{};
};

struct GraphValidationResult {
  GraphValidationStatus status = GraphValidationStatus::EmptyGraph;
  GraphDefinition definition{};
};

GraphDecodeResult decode_graph(const std::uint8_t* bytes, std::size_t size);
GraphValidationResult validate_graph(const GraphView& view);

}  // namespace partch::graph
