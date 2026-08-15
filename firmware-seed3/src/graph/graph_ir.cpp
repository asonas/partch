#include "graph/graph_ir.h"

#include "checksum/crc32.h"

#include <cmath>
#include <cstring>

namespace partch::graph {
namespace {

constexpr std::uint16_t kGraphVersion = 1;
constexpr std::uint8_t kOfflineSafe = 0x01;

std::uint16_t read_u16(const std::uint8_t* bytes) {
  return static_cast<std::uint16_t>(bytes[0]) |
         static_cast<std::uint16_t>(bytes[1] << 8);
}

std::uint32_t read_u32(const std::uint8_t* bytes) {
  return static_cast<std::uint32_t>(bytes[0]) |
         (static_cast<std::uint32_t>(bytes[1]) << 8) |
         (static_cast<std::uint32_t>(bytes[2]) << 16) |
         (static_cast<std::uint32_t>(bytes[3]) << 24);
}

float read_f32(const std::uint8_t* bytes) {
  static_assert(sizeof(float) == sizeof(std::uint32_t));
  const std::uint32_t bits = read_u32(bytes);
  float value = 0.0f;
  std::memcpy(&value, &bits, sizeof(value));
  return value;
}

NodeDefinition read_node(const GraphView& view, std::size_t index) {
  const std::uint8_t* bytes = view.node_records + index * kNodeRecordBytes;
  NodeDefinition node;
  node.node_id = read_u16(bytes);
  node.type = static_cast<NodeType>(bytes[2]);
  node.flags = bytes[3];
  node.parameter_start = read_u16(bytes + 4);
  node.parameter_count = read_u16(bytes + 6);
  node.edge_start = read_u16(bytes + 8);
  node.edge_count = read_u16(bytes + 10);
  return node;
}

EdgeDefinition read_edge(const GraphView& view, std::size_t index) {
  const std::uint8_t* bytes = view.edge_records + index * kEdgeRecordBytes;
  EdgeDefinition edge;
  edge.source_node = read_u16(bytes);
  edge.source_port = bytes[2];
  edge.destination_node = read_u16(bytes + 3);
  edge.destination_port = bytes[5];
  return edge;
}

ParameterDefinition read_parameter(const GraphView& view, std::size_t index) {
  const std::uint8_t* bytes =
      view.parameter_records + index * kParameterRecordBytes;
  ParameterDefinition parameter;
  parameter.node_id = read_u16(bytes);
  parameter.parameter_id = read_u16(bytes + 2);
  parameter.value = read_f32(bytes + 4);
  parameter.smoothing_ms = read_u16(bytes + 8);
  parameter.flags = read_u16(bytes + 10);
  return parameter;
}

BindingDefinition read_binding(const GraphView& view, std::size_t index) {
  const std::uint8_t* bytes =
      view.binding_records + index * kBindingRecordBytes;
  BindingDefinition binding;
  binding.source_kind = static_cast<BindingSourceKind>(bytes[0]);
  binding.source_index = bytes[1];
  binding.target_node = read_u16(bytes + 2);
  binding.target_parameter = read_u16(bytes + 4);
  binding.min = read_f32(bytes + 6);
  binding.max = read_f32(bytes + 10);
  binding.curve = bytes[14];
  binding.flags = bytes[15];
  return binding;
}

bool known_node_type(NodeType type) {
  switch (type) {
    case NodeType::Oscillator:
    case NodeType::Mixer:
    case NodeType::Adsr:
    case NodeType::Lowpass:
    case NodeType::Gain:
    case NodeType::StereoOutput:
      return true;
  }
  return false;
}

int find_node(const GraphDefinition& definition, std::uint16_t node_id) {
  for (std::size_t index = 0; index < definition.node_count; ++index) {
    if (definition.nodes[index].node_id == node_id) {
      return static_cast<int>(index);
    }
  }
  return -1;
}

bool valid_source_port(NodeType type, std::uint8_t port) {
  return type != NodeType::StereoOutput && port == 0;
}

bool valid_destination_port(NodeType type, std::uint8_t port) {
  if (type == NodeType::Mixer) {
    return port <= 3;
  }
  return type != NodeType::Oscillator && port == 0;
}

GraphValidationStatus validate_parameter(NodeType type,
                                         std::uint16_t parameter_id,
                                         float value) {
  if (!std::isfinite(value)) {
    return GraphValidationStatus::NonFiniteValue;
  }

  bool known = false;
  bool in_range = false;
  switch (type) {
    case NodeType::Oscillator:
      if (parameter_id == 1) {
        known = true;
        in_range = value == 0.0f || value == 1.0f || value == 2.0f ||
                   value == 3.0f;
      } else if (parameter_id == 2) {
        known = true;
        in_range = value >= 20.0f && value <= 20000.0f;
      } else if (parameter_id == 3 || parameter_id == 4) {
        known = true;
        in_range = value >= 0.0f && value <= 1.0f;
      }
      break;
    case NodeType::Adsr:
      if (parameter_id == 1 || parameter_id == 2 || parameter_id == 4) {
        known = true;
        in_range = value >= 0.0f && value <= 60.0f;
      } else if (parameter_id == 3 || parameter_id == 5) {
        known = true;
        in_range = value >= 0.0f && value <= 1.0f;
      }
      break;
    case NodeType::Lowpass:
      if (parameter_id == 1) {
        known = true;
        in_range = value >= 20.0f && value <= 20000.0f;
      } else if (parameter_id == 2) {
        known = true;
        in_range = value >= 0.0f && value <= 1.0f;
      }
      break;
    case NodeType::Gain:
      if (parameter_id == 1) {
        known = true;
        in_range = value >= 0.0f && value <= 1.0f;
      }
      break;
    case NodeType::Mixer:
    case NodeType::StereoOutput:
      break;
  }

  if (!known) {
    return GraphValidationStatus::UnknownParameter;
  }
  return in_range ? GraphValidationStatus::Ok
                  : GraphValidationStatus::ParameterOutOfRange;
}

bool is_offline_safe_target(NodeType type, std::uint16_t parameter_id) {
  switch (type) {
    case NodeType::Oscillator:
      return parameter_id == 2 || parameter_id == 3;
    case NodeType::Adsr:
      return parameter_id >= 1 && parameter_id <= 4;
    case NodeType::Lowpass:
    case NodeType::Gain:
      return parameter_id == 1;
    case NodeType::Mixer:
    case NodeType::StereoOutput:
      return false;
  }
  return false;
}

bool has_parameter(const GraphDefinition& definition,
                   std::uint16_t node_id,
                   std::uint16_t parameter_id) {
  for (std::size_t index = 0; index < definition.parameter_count; ++index) {
    const ParameterDefinition& parameter = definition.parameters[index];
    if (parameter.node_id == node_id &&
        parameter.parameter_id == parameter_id) {
      return true;
    }
  }
  return false;
}

GraphValidationResult validation_failure(GraphValidationStatus status,
                                         GraphDefinition definition) {
  GraphValidationResult result;
  result.status = status;
  result.definition = definition;
  return result;
}

}  // namespace

GraphDecodeResult decode_graph(const std::uint8_t* bytes, std::size_t size) {
  GraphDecodeResult result;
  if (bytes == nullptr || size < kGraphHeaderBytes) {
    result.status = GraphDecodeStatus::HeaderTooShort;
    return result;
  }
  if (std::memcmp(bytes, "PGRF", 4) != 0) {
    result.status = GraphDecodeStatus::InvalidMagic;
    return result;
  }
  if (read_u16(bytes + 4) != kGraphVersion) {
    result.status = GraphDecodeStatus::UnsupportedVersion;
    return result;
  }
  if (read_u16(bytes + 6) != kGraphHeaderBytes) {
    result.status = GraphDecodeStatus::InvalidHeaderSize;
    return result;
  }

  GraphView& view = result.view;
  view.generation = read_u32(bytes + 8);
  view.node_count = read_u16(bytes + 12);
  view.edge_count = read_u16(bytes + 14);
  view.parameter_count = read_u16(bytes + 16);
  view.binding_count = read_u16(bytes + 18);
  view.payload_size = read_u32(bytes + 20);
  view.payload_crc32 = read_u32(bytes + 24);
  view.flags = read_u32(bytes + 28);

  if (view.payload_size > kMaxGraphBytes - kGraphHeaderBytes) {
    result.status = GraphDecodeStatus::PayloadTooLarge;
    return result;
  }
  if (view.node_count > kMaxNodes || view.edge_count > kMaxEdges ||
      view.parameter_count > kMaxParameters ||
      view.binding_count > kMaxBindings) {
    result.status = GraphDecodeStatus::RecordLimitExceeded;
    return result;
  }
  if (size != kGraphHeaderBytes + view.payload_size) {
    result.status = GraphDecodeStatus::SizeMismatch;
    return result;
  }

  const std::size_t expected_payload =
      static_cast<std::size_t>(view.node_count) * kNodeRecordBytes +
      static_cast<std::size_t>(view.edge_count) * kEdgeRecordBytes +
      static_cast<std::size_t>(view.parameter_count) * kParameterRecordBytes +
      static_cast<std::size_t>(view.binding_count) * kBindingRecordBytes;
  if (expected_payload != view.payload_size) {
    result.status = GraphDecodeStatus::RecordBoundaryMismatch;
    return result;
  }

  const std::uint8_t* payload = bytes + kGraphHeaderBytes;
  if (checksum::crc32_iso_hdlc(payload, view.payload_size) !=
      view.payload_crc32) {
    result.status = GraphDecodeStatus::CrcMismatch;
    return result;
  }

  view.node_records = payload;
  view.edge_records = view.node_records + view.node_count * kNodeRecordBytes;
  view.parameter_records =
      view.edge_records + view.edge_count * kEdgeRecordBytes;
  view.binding_records =
      view.parameter_records + view.parameter_count * kParameterRecordBytes;
  result.status = GraphDecodeStatus::Ok;
  return result;
}

GraphValidationResult validate_graph(const GraphView& view) {
  GraphDefinition definition;
  definition.generation = view.generation;
  definition.payload_crc32 = view.payload_crc32;
  definition.node_count = view.node_count;
  definition.edge_count = view.edge_count;
  definition.parameter_count = view.parameter_count;
  definition.binding_count = view.binding_count;

  if (view.node_count == 0) {
    return validation_failure(GraphValidationStatus::EmptyGraph, definition);
  }

  for (std::size_t index = 0; index < view.node_count; ++index) {
    definition.nodes[index] = read_node(view, index);
    const NodeDefinition& node = definition.nodes[index];
    if (!known_node_type(node.type)) {
      return validation_failure(GraphValidationStatus::UnknownNodeType,
                                definition);
    }
    for (std::size_t previous = 0; previous < index; ++previous) {
      if (definition.nodes[previous].node_id == node.node_id) {
        return validation_failure(GraphValidationStatus::DuplicateNodeId,
                                  definition);
      }
    }
  }

  std::array<bool, kMaxParameters> claimed_parameters{};
  std::array<bool, kMaxEdges> claimed_edges{};
  for (std::size_t node_index = 0; node_index < view.node_count; ++node_index) {
    const NodeDefinition& node = definition.nodes[node_index];
    const std::size_t parameter_end = node.parameter_start + node.parameter_count;
    const std::size_t edge_end = node.edge_start + node.edge_count;
    if (parameter_end > view.parameter_count || edge_end > view.edge_count) {
      return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                definition);
    }
    for (std::size_t index = node.parameter_start; index < parameter_end;
         ++index) {
      if (claimed_parameters[index]) {
        return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                  definition);
      }
      claimed_parameters[index] = true;
    }
    for (std::size_t index = node.edge_start; index < edge_end; ++index) {
      if (claimed_edges[index]) {
        return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                  definition);
      }
      claimed_edges[index] = true;
    }
  }
  for (std::size_t index = 0; index < view.parameter_count; ++index) {
    if (!claimed_parameters[index]) {
      return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                definition);
    }
  }
  for (std::size_t index = 0; index < view.edge_count; ++index) {
    if (!claimed_edges[index]) {
      return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                definition);
    }
  }

  for (std::size_t index = 0; index < view.edge_count; ++index) {
    definition.edges[index] = read_edge(view, index);
    const EdgeDefinition& edge = definition.edges[index];
    const int source_index = find_node(definition, edge.source_node);
    const int destination_index = find_node(definition, edge.destination_node);
    if (source_index < 0 || destination_index < 0) {
      return validation_failure(GraphValidationStatus::MissingNode, definition);
    }
    if (!valid_source_port(definition.nodes[source_index].type,
                           edge.source_port) ||
        !valid_destination_port(definition.nodes[destination_index].type,
                                edge.destination_port)) {
      return validation_failure(GraphValidationStatus::InvalidPort, definition);
    }
  }

  for (std::size_t node_index = 0; node_index < view.node_count; ++node_index) {
    const NodeDefinition& node = definition.nodes[node_index];
    for (std::size_t index = node.edge_start;
         index < node.edge_start + node.edge_count; ++index) {
      if (definition.edges[index].source_node != node.node_id) {
        return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                  definition);
      }
    }
  }

  std::array<std::uint16_t, kMaxNodes> indegree{};
  for (std::size_t index = 0; index < view.edge_count; ++index) {
    const int destination_index =
        find_node(definition, definition.edges[index].destination_node);
    ++indegree[destination_index];
  }
  std::array<std::size_t, kMaxNodes> queue{};
  std::size_t queue_head = 0;
  std::size_t queue_tail = 0;
  for (std::size_t index = 0; index < view.node_count; ++index) {
    if (indegree[index] == 0) {
      queue[queue_tail++] = index;
    }
  }
  std::size_t visited = 0;
  while (queue_head < queue_tail) {
    const std::size_t node_index = queue[queue_head++];
    ++visited;
    const std::uint16_t node_id = definition.nodes[node_index].node_id;
    for (std::size_t edge_index = 0; edge_index < view.edge_count;
         ++edge_index) {
      const EdgeDefinition& edge = definition.edges[edge_index];
      if (edge.source_node != node_id) {
        continue;
      }
      const int destination_index = find_node(definition, edge.destination_node);
      if (--indegree[destination_index] == 0) {
        queue[queue_tail++] = static_cast<std::size_t>(destination_index);
      }
    }
  }
  if (visited != view.node_count) {
    return validation_failure(GraphValidationStatus::Cycle, definition);
  }

  for (std::size_t index = 0; index < view.parameter_count; ++index) {
    definition.parameters[index] = read_parameter(view, index);
    const ParameterDefinition& parameter = definition.parameters[index];
    const int node_index = find_node(definition, parameter.node_id);
    if (node_index < 0) {
      return validation_failure(GraphValidationStatus::MissingNode, definition);
    }
    const GraphValidationStatus status = validate_parameter(
        definition.nodes[node_index].type, parameter.parameter_id,
        parameter.value);
    if (status != GraphValidationStatus::Ok) {
      return validation_failure(status, definition);
    }
  }

  for (std::size_t node_index = 0; node_index < view.node_count; ++node_index) {
    const NodeDefinition& node = definition.nodes[node_index];
    for (std::size_t index = node.parameter_start;
         index < node.parameter_start + node.parameter_count; ++index) {
      if (definition.parameters[index].node_id != node.node_id) {
        return validation_failure(GraphValidationStatus::InvalidRecordRange,
                                  definition);
      }
    }
  }

  for (std::size_t index = 0; index < view.binding_count; ++index) {
    definition.bindings[index] = read_binding(view, index);
    const BindingDefinition& binding = definition.bindings[index];
    const int node_index = find_node(definition, binding.target_node);
    if (node_index < 0) {
      return validation_failure(GraphValidationStatus::MissingNode, definition);
    }
    if (!std::isfinite(binding.min) || !std::isfinite(binding.max) ||
        binding.min > binding.max || binding.curve != 0 ||
        (binding.flags & ~kOfflineSafe) != 0) {
      return validation_failure(GraphValidationStatus::InvalidBinding,
                                definition);
    }

    const NodeType target_type = definition.nodes[node_index].type;
    if (binding.source_kind == BindingSourceKind::Pot) {
      if ((binding.flags & kOfflineSafe) != 0 &&
          !is_offline_safe_target(target_type, binding.target_parameter)) {
        return validation_failure(
            GraphValidationStatus::InvalidOfflineBinding, definition);
      }
      if (binding.source_index > 3 ||
          !has_parameter(definition, binding.target_node,
                         binding.target_parameter)) {
        return validation_failure(GraphValidationStatus::InvalidBinding,
                                  definition);
      }
      GraphValidationStatus min_status = validate_parameter(
          target_type, binding.target_parameter, binding.min);
      GraphValidationStatus max_status = validate_parameter(
          target_type, binding.target_parameter, binding.max);
      if (min_status != GraphValidationStatus::Ok ||
          max_status != GraphValidationStatus::Ok) {
        return validation_failure(GraphValidationStatus::InvalidBinding,
                                  definition);
      }
    } else if (binding.source_kind == BindingSourceKind::MidiNote) {
      if ((binding.flags & kOfflineSafe) != 0) {
        return validation_failure(
            GraphValidationStatus::InvalidOfflineBinding, definition);
      }
      if (target_type != NodeType::Oscillator ||
          binding.target_parameter != 0) {
        return validation_failure(GraphValidationStatus::InvalidBinding,
                                  definition);
      }
    } else {
      return validation_failure(GraphValidationStatus::UnknownBindingSource,
                                definition);
    }
  }

  GraphValidationResult result;
  result.status = GraphValidationStatus::Ok;
  result.definition = definition;
  return result;
}

}  // namespace partch::graph
