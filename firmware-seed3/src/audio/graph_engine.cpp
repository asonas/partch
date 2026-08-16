#include "audio/graph_engine.h"

#include "audio/sram_text.h"

#include <algorithm>
#include <array>
#include <cmath>

namespace partch::audio {
namespace {

using graph::GraphDefinition;
using graph::NodeDefinition;
using graph::NodeType;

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

PARTCH_SRAM_TEXT bool parameter_range(NodeType type,
                                      std::uint16_t parameter_id,
                                      float value) {
  switch (type) {
    case NodeType::Oscillator:
      if (parameter_id == 1) {
        return value >= 0.0f && value <= 3.0f &&
               std::floor(value) == value;
      }
      if (parameter_id == 2) return value >= 20.0f && value <= 20000.0f;
      if (parameter_id == 3 || parameter_id == 4) {
        return value >= 0.0f && value <= 1.0f;
      }
      return false;
    case NodeType::Adsr:
      if (parameter_id == 1 || parameter_id == 2 || parameter_id == 4) {
        return value >= 0.0f && value <= 60.0f;
      }
      if (parameter_id == 3 || parameter_id == 5) {
        return value >= 0.0f && value <= 1.0f;
      }
      return false;
    case NodeType::Lowpass:
      if (parameter_id == 1) return value >= 20.0f && value <= 20000.0f;
      return false;
    case NodeType::Gain:
      return parameter_id == 1 && value >= 0.0f && value <= 1.0f;
    case NodeType::Mixer:
    case NodeType::StereoOutput:
      return false;
  }
  return false;
}

bool valid_destination_port(NodeType type, std::uint8_t port) {
  if (type == NodeType::Mixer) return port < kGraphMaxInputs;
  return type != NodeType::Oscillator && port == 0;
}

bool valid_source_port(NodeType type, std::uint8_t port) {
  return type != NodeType::StereoOutput && port == 0;
}

PARTCH_SRAM_TEXT std::uint8_t oscillator_waveform(float value) {
  const int waveform = static_cast<int>(value + 0.5f);
  switch (std::clamp(waveform, 0, 3)) {
    case 1:
      return SramOscillator::Saw;
    case 2:
      return SramOscillator::Square;
    case 3:
      return SramOscillator::Triangle;
    default:
      return SramOscillator::Sine;
  }
}

}  // namespace

GraphEngine::GraphEngine(float sample_rate)
    : sample_rate_(sample_rate > 0.0f ? sample_rate : kSampleRate) {}

bool GraphEngine::validate_definition(
    const GraphDefinition& definition, GraphPrepareStatus* status,
    std::array<std::size_t, graph::kMaxNodes>* topo,
    std::size_t* topo_count) const {
  if (definition.node_count == 0) {
    *status = GraphPrepareStatus::EmptyGraph;
    return false;
  }
  if (definition.node_count > graph::kMaxNodes) {
    *status = GraphPrepareStatus::TooManyNodes;
    return false;
  }
  if (definition.edge_count > graph::kMaxEdges) {
    *status = GraphPrepareStatus::TooManyEdges;
    return false;
  }
  if (definition.parameter_count > graph::kMaxParameters) {
    *status = GraphPrepareStatus::TooManyParameters;
    return false;
  }
  if (definition.binding_count > graph::kMaxBindings) {
    *status = GraphPrepareStatus::TooManyBindings;
    return false;
  }
  std::size_t output_count = 0;
  for (std::size_t index = 0; index < definition.node_count; ++index) {
    const NodeDefinition& node = definition.nodes[index];
    if (node.node_id == 0 || !known_node_type(node.type)) {
      *status = node.node_id == 0 ? GraphPrepareStatus::MissingNode
                                  : GraphPrepareStatus::UnknownNodeType;
      return false;
    }
    if (node.type == NodeType::StereoOutput) ++output_count;
    for (std::size_t previous = 0; previous < index; ++previous) {
      if (definition.nodes[previous].node_id == node.node_id) {
        *status = GraphPrepareStatus::DuplicateNodeId;
        return false;
      }
    }
    if (node.parameter_count > kGraphMaxNodeParameters ||
        static_cast<std::size_t>(node.parameter_start) + node.parameter_count >
            definition.parameter_count ||
        static_cast<std::size_t>(node.edge_start) + node.edge_count >
            definition.edge_count) {
      *status = GraphPrepareStatus::InvalidNodeRange;
      return false;
    }
  }
  if (output_count == 0) {
    *status = GraphPrepareStatus::MissingOutput;
    return false;
  }
  if (output_count > 1) {
    *status = GraphPrepareStatus::MultipleOutputs;
    return false;
  }

  std::array<bool, graph::kMaxParameters> claimed_parameters{};
  for (std::size_t index = 0; index < definition.node_count; ++index) {
    const NodeDefinition& node = definition.nodes[index];
    for (std::size_t parameter_index = node.parameter_start;
         parameter_index < node.parameter_start + node.parameter_count;
         ++parameter_index) {
      if (claimed_parameters[parameter_index]) {
        *status = GraphPrepareStatus::DuplicateParameter;
        return false;
      }
      claimed_parameters[parameter_index] = true;
      const auto& parameter = definition.parameters[parameter_index];
      if (parameter.node_id != node.node_id) {
        *status = GraphPrepareStatus::InvalidNodeRange;
        return false;
      }
      if (!std::isfinite(parameter.value)) {
        *status = GraphPrepareStatus::NonFiniteParameter;
        return false;
      }
      if (!parameter_range(node.type, parameter.parameter_id,
                           parameter.value)) {
        const bool known = parameter_range(node.type, parameter.parameter_id,
                                           parameter.value) ||
                           (node.type == NodeType::Oscillator &&
                            parameter.parameter_id >= 1 &&
                            parameter.parameter_id <= 4) ||
                           (node.type == NodeType::Adsr &&
                            parameter.parameter_id >= 1 &&
                            parameter.parameter_id <= 5) ||
                           (node.type == NodeType::Lowpass &&
                            parameter.parameter_id == 1) ||
                           (node.type == NodeType::Gain &&
                            parameter.parameter_id == 1);
        *status = known ? GraphPrepareStatus::ParameterOutOfRange
                        : GraphPrepareStatus::UnknownParameter;
        return false;
      }
      for (std::size_t previous = node.parameter_start;
           previous < parameter_index; ++previous) {
        if (definition.parameters[previous].parameter_id ==
            parameter.parameter_id) {
          *status = GraphPrepareStatus::DuplicateParameter;
          return false;
        }
      }
    }
  }
  for (std::size_t index = 0; index < definition.parameter_count; ++index) {
    if (!claimed_parameters[index]) {
      *status = GraphPrepareStatus::InvalidNodeRange;
      return false;
    }
  }

  std::array<std::uint16_t, graph::kMaxNodes> indegree{};
  std::array<std::array<bool, kGraphMaxInputs>, graph::kMaxNodes>
      destination_ports{};
  std::array<bool, graph::kMaxEdges> claimed_edges{};
  for (std::size_t index = 0; index < definition.edge_count; ++index) {
    const auto& edge = definition.edges[index];
    const int source_index = find_node(definition, edge.source_node);
    const int destination_index = find_node(definition, edge.destination_node);
    if (source_index < 0 || destination_index < 0) {
      *status = GraphPrepareStatus::MissingNode;
      return false;
    }
    if (!valid_source_port(definition.nodes[source_index].type,
                           edge.source_port) ||
        !valid_destination_port(definition.nodes[destination_index].type,
                                edge.destination_port) ||
        destination_ports[static_cast<std::size_t>(destination_index)]
                         [edge.destination_port]) {
      *status = GraphPrepareStatus::InvalidPort;
      return false;
    }
    destination_ports[static_cast<std::size_t>(destination_index)]
                     [edge.destination_port] = true;
    ++indegree[static_cast<std::size_t>(destination_index)];
  }
  for (std::size_t node_index = 0; node_index < definition.node_count;
       ++node_index) {
    const auto& node = definition.nodes[node_index];
    for (std::size_t edge_index = node.edge_start;
         edge_index < node.edge_start + node.edge_count; ++edge_index) {
      if (claimed_edges[edge_index] ||
          definition.edges[edge_index].source_node != node.node_id) {
        *status = GraphPrepareStatus::InvalidNodeRange;
        return false;
      }
      claimed_edges[edge_index] = true;
    }
  }
  for (std::size_t index = 0; index < definition.edge_count; ++index) {
    if (!claimed_edges[index]) {
      *status = GraphPrepareStatus::InvalidNodeRange;
      return false;
    }
  }

  for (std::size_t index = 0; index < definition.binding_count; ++index) {
    const auto& binding = definition.bindings[index];
    const int target_index = find_node(definition, binding.target_node);
    if (target_index < 0 || !std::isfinite(binding.min) ||
        !std::isfinite(binding.max) || binding.min > binding.max ||
        binding.curve != 0 || (binding.flags & ~std::uint8_t{1}) != 0) {
      *status = GraphPrepareStatus::InvalidBinding;
      return false;
    }

    const NodeDefinition& target =
        definition.nodes[static_cast<std::size_t>(target_index)];
    if (binding.source_kind == graph::BindingSourceKind::MidiNote) {
      if (binding.flags != 0 || target.type != NodeType::Oscillator ||
          binding.target_parameter != 0) {
        *status = GraphPrepareStatus::InvalidBinding;
        return false;
      }
      continue;
    }
    if (binding.source_kind != graph::BindingSourceKind::Pot ||
        binding.source_index > 3) {
      *status = GraphPrepareStatus::InvalidBinding;
      return false;
    }

    bool found_parameter = false;
    for (std::size_t parameter_index = target.parameter_start;
         parameter_index < target.parameter_start + target.parameter_count;
         ++parameter_index) {
      const auto& parameter = definition.parameters[parameter_index];
      if (parameter.parameter_id != binding.target_parameter) continue;
      found_parameter = parameter_range(target.type, parameter.parameter_id,
                                        binding.min) &&
                        parameter_range(target.type, parameter.parameter_id,
                                        binding.max);
      break;
    }
    if (!found_parameter) {
      *status = GraphPrepareStatus::InvalidBinding;
      return false;
    }
  }

  std::array<std::size_t, graph::kMaxNodes> queue{};
  std::size_t queue_head = 0;
  std::size_t queue_tail = 0;
  for (std::size_t index = 0; index < definition.node_count; ++index) {
    if (indegree[index] == 0) queue[queue_tail++] = index;
  }
  *topo_count = 0;
  while (queue_head < queue_tail) {
    const std::size_t node_index = queue[queue_head++];
    (*topo)[(*topo_count)++] = node_index;
    const std::uint16_t node_id = definition.nodes[node_index].node_id;
    for (std::size_t edge_index = 0; edge_index < definition.edge_count;
         ++edge_index) {
      const auto& edge = definition.edges[edge_index];
      if (edge.source_node != node_id) continue;
      const int destination = find_node(definition, edge.destination_node);
      if (--indegree[static_cast<std::size_t>(destination)] == 0) {
        queue[queue_tail++] = static_cast<std::size_t>(destination);
      }
    }
  }
  if (*topo_count != definition.node_count) {
    *status = GraphPrepareStatus::Cycle;
    return false;
  }
  *status = GraphPrepareStatus::Ok;
  return true;
}

bool GraphEngine::prepare(const graph::GraphDefinition& definition,
                          GraphWorkspace& workspace) {
  GraphPrepareStatus status = GraphPrepareStatus::Ok;
  std::array<std::size_t, graph::kMaxNodes> topo{};
  std::size_t topo_count = 0;
  if (!validate_definition(definition, &status, &topo, &topo_count)) {
    last_prepare_status_.store(status, std::memory_order_release);
    return false;
  }

  GraphWorkspaceOwner expected_owner = GraphWorkspaceOwner::Available;
  if (!workspace.owner_.compare_exchange_strong(
          expected_owner, GraphWorkspaceOwner::Preparing,
          std::memory_order_acq_rel, std::memory_order_acquire)) {
    last_prepare_status_.store(GraphPrepareStatus::WorkspaceBusy,
                               std::memory_order_release);
    return false;
  }

  GraphPlan& plan = workspace.plan;
  plan.valid = false;
  plan.generation = definition.generation;
  plan.payload_crc32 = definition.payload_crc32;
  plan.node_count = definition.node_count;
  plan.parameter_count = definition.parameter_count;
  plan.binding_count = definition.binding_count;
  plan.output_node = 0;

  std::array<std::size_t, graph::kMaxNodes> plan_index{};
  for (std::size_t index = 0; index < topo_count; ++index) {
    plan_index[topo[index]] = index;
  }
  for (std::size_t index = 0; index < definition.parameter_count; ++index) {
    const auto& source = definition.parameters[index];
    auto& destination = plan.parameters[index];
    destination.node_id = source.node_id;
    destination.parameter_id = source.parameter_id;
    destination.smoothing_ms = source.smoothing_ms;
    destination.smoother.reset(source.value);
  }
  for (std::size_t index = 0; index < definition.binding_count; ++index) {
    plan.bindings[index] = definition.bindings[index];
  }
  for (std::size_t index = 0; index < topo_count; ++index) {
    const auto& source = definition.nodes[topo[index]];
    auto& destination = plan.nodes[index];
    destination = GraphPlanNode{};
    destination.node_id = source.node_id;
    destination.type = source.type;
    destination.parameter_start = source.parameter_start;
    destination.parameter_count = source.parameter_count;
    destination.input_sources.fill(-1);
    destination.buffer.fill(0.0f);
    destination.oscillator.initialize(sample_rate_);
    destination.adsr.initialize(sample_rate_);
    destination.lowpass.initialize();
    const float cutoff = parameter_value(
        plan, destination, 1, 1000.0f);
    destination.lowpass.set_frequency(cutoff / sample_rate_);
    if (source.type == NodeType::StereoOutput) plan.output_node = index;
  }
  for (std::size_t index = 0; index < definition.edge_count; ++index) {
    const auto& edge = definition.edges[index];
    const int source = find_node(definition, edge.source_node);
    const int destination = find_node(definition, edge.destination_node);
    plan.nodes[plan_index[static_cast<std::size_t>(destination)]]
        .input_sources[edge.destination_port] =
        static_cast<std::int16_t>(plan_index[static_cast<std::size_t>(source)]);
  }
  plan.valid = true;

  GraphWorkspace* workspace_pointer = &workspace;
  GraphWorkspace* expected_active = nullptr;
  if (active_.compare_exchange_strong(expected_active, workspace_pointer,
                                      std::memory_order_release,
                                      std::memory_order_acquire)) {
    workspace.owner_.store(GraphWorkspaceOwner::Active,
                           std::memory_order_release);
    active_generation_.store(plan.generation, std::memory_order_release);
    active_crc32_.store(plan.payload_crc32, std::memory_order_release);
  } else {
    workspace.owner_.store(GraphWorkspaceOwner::Pending,
                           std::memory_order_release);
    GraphWorkspace* expected_pending = nullptr;
    if (!pending_.compare_exchange_strong(
            expected_pending, workspace_pointer, std::memory_order_release,
            std::memory_order_acquire)) {
      workspace.owner_.store(GraphWorkspaceOwner::Available,
                             std::memory_order_release);
      last_prepare_status_.store(GraphPrepareStatus::WorkspaceBusy,
                                 std::memory_order_release);
      return false;
    }
  }
  last_prepare_status_.store(GraphPrepareStatus::Ok,
                             std::memory_order_release);
  return true;
}

PARTCH_SRAM_TEXT bool GraphEngine::enqueue_parameter(
    const GraphParameterUpdate& update) {
  if (!std::isfinite(update.target)) {
    rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
    return false;
  }
  const std::size_t head = parameter_head_.load(std::memory_order_relaxed);
  const std::size_t tail = parameter_tail_.load(std::memory_order_acquire);
  if (head - tail >= kParameterQueueCapacity) {
    rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
    return false;
  }
  parameter_queue_[head % kParameterQueueCapacity] = update;
  parameter_head_.store(head + 1, std::memory_order_release);
  return true;
}

bool GraphEngine::enqueue_binding_input(const GraphBindingInput& input) {
  if (!std::isfinite(input.value)) {
    rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
    return false;
  }
  const std::size_t head =
      binding_input_head_.load(std::memory_order_relaxed);
  const std::size_t tail =
      binding_input_tail_.load(std::memory_order_acquire);
  if (head - tail >= kBindingInputQueueCapacity) {
    rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
    return false;
  }
  binding_input_queue_[head % kBindingInputQueueCapacity] = input;
  binding_input_head_.store(head + 1, std::memory_order_release);
  return true;
}

PARTCH_SRAM_TEXT bool GraphEngine::apply_parameter_from_callback(
    const GraphParameterUpdate& update) {
  GraphWorkspace* active = active_.load(std::memory_order_acquire);
  return active != nullptr && active->plan.valid &&
         apply_parameter_update(active->plan, update);
}

GraphWorkspace* GraphEngine::take_released_workspace() {
  GraphWorkspace* workspace =
      released_.exchange(nullptr, std::memory_order_acq_rel);
  if (workspace != nullptr) {
    workspace->owner_.store(GraphWorkspaceOwner::Available,
                            std::memory_order_release);
  }
  return workspace;
}

bool GraphEngine::workspace_in_use(const GraphWorkspace& workspace) const {
  const GraphWorkspaceOwner owner =
      workspace.owner_.load(std::memory_order_acquire);
  return owner != GraphWorkspaceOwner::Available &&
         owner != GraphWorkspaceOwner::Released;
}

void GraphEngine::set_callback_clock(CallbackClock clock, void* context,
                                     std::uint32_t deadline_ticks) {
  callback_clock_ = clock;
  callback_clock_context_ = context;
  callback_deadline_ticks_ = deadline_ticks;
}

GraphMetricsSnapshot GraphEngine::metrics() const {
  return {
      completed_blocks_.load(std::memory_order_acquire),
      callback_duration_ticks_.load(std::memory_order_acquire),
      overrun_count_.load(std::memory_order_acquire),
      rejected_parameter_updates_.load(std::memory_order_acquire),
      active_generation_.load(std::memory_order_acquire),
      active_crc32_.load(std::memory_order_acquire),
  };
}

PARTCH_SRAM_TEXT void GraphEngine::drain_parameter_updates(GraphPlan& plan) {
  const std::size_t tail = parameter_tail_.load(std::memory_order_relaxed);
  const std::size_t head = parameter_head_.load(std::memory_order_acquire);
  std::size_t cursor = tail;
  while (cursor != head) {
    const GraphParameterUpdate update =
        parameter_queue_[cursor % kParameterQueueCapacity];
    if (!apply_parameter_update(plan, update)) {
      rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
    }
    ++cursor;
  }
  parameter_tail_.store(cursor, std::memory_order_release);
}

PARTCH_SRAM_TEXT void GraphEngine::drain_binding_inputs(GraphPlan& plan) {
  const std::size_t tail =
      binding_input_tail_.load(std::memory_order_relaxed);
  const std::size_t head =
      binding_input_head_.load(std::memory_order_acquire);
  std::size_t cursor = tail;
  while (cursor != head) {
    const GraphBindingInput input =
        binding_input_queue_[cursor % kBindingInputQueueCapacity];
    if (!apply_binding_input(plan, input)) {
      rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
    }
    ++cursor;
  }
  binding_input_tail_.store(cursor, std::memory_order_release);
}

PARTCH_SRAM_TEXT bool GraphEngine::apply_parameter_update(
    GraphPlan& plan, const GraphParameterUpdate& update) {
  for (std::size_t node_index = 0; node_index < plan.node_count;
       ++node_index) {
    GraphPlanNode& node = plan.nodes[node_index];
    if (node.node_id != update.node_id) continue;
    for (std::size_t index = node.parameter_start;
         index < node.parameter_start + node.parameter_count; ++index) {
      auto& parameter = plan.parameters[index];
      if (parameter.parameter_id != update.parameter_id) continue;
      if (!parameter_range(node.type, update.parameter_id, update.target)) {
        return false;
      }
      const std::uint16_t ramp_ms =
          update.ramp_ms == 0 ? parameter.smoothing_ms : update.ramp_ms;
      const std::uint32_t ramp_samples =
          static_cast<std::uint32_t>(ramp_ms) *
          static_cast<std::uint32_t>(sample_rate_ / 1000.0f);
      parameter.smoother.set_target(update.target, ramp_samples);
      return true;
    }
    return false;
  }
  return false;
}

PARTCH_SRAM_TEXT bool GraphEngine::apply_binding_input(
    GraphPlan& plan, const GraphBindingInput& input) {
  bool applied = false;
  for (std::size_t index = 0; index < plan.binding_count; ++index) {
    const auto& binding = plan.bindings[index];
    if (binding.source_kind != input.source_kind ||
        binding.source_index != input.source_index) {
      continue;
    }
    if (input.source_kind == graph::BindingSourceKind::MidiNote) {
      if (binding.target_parameter != 0) continue;
      if (input.gate &&
          !apply_parameter_update(
              plan, {binding.target_node, 2, input.value, input.ramp_ms})) {
        return false;
      }
      if (!apply_parameter_update(
              plan, {binding.target_node, 4, input.gate ? 1.0f : 0.0f, 0})) {
        return false;
      }
      applied = true;
      continue;
    }
    if (binding.target_parameter == 0) continue;
    const float normalized = std::clamp(input.value, 0.0f, 1.0f);
    const float target = binding.min + (binding.max - binding.min) * normalized;
    if (!apply_parameter_update(
            plan, {binding.target_node, binding.target_parameter, target,
                   input.ramp_ms})) {
      return false;
    }
    applied = true;
  }
  return applied;
}

PARTCH_SRAM_TEXT float GraphEngine::parameter_value(
    const GraphPlan& plan, const GraphPlanNode& node,
    std::uint16_t parameter_id, float fallback) const {
  for (std::size_t index = node.parameter_start;
       index < node.parameter_start + node.parameter_count; ++index) {
    const auto& parameter = plan.parameters[index];
    if (parameter.parameter_id == parameter_id) {
      return parameter.smoother.current();
    }
  }
  return fallback;
}

PARTCH_SRAM_TEXT float GraphEngine::process_plan_sample(GraphPlan& plan,
                                                        std::size_t frame) {
  for (std::size_t index = 0; index < plan.parameter_count; ++index) {
    plan.parameters[index].smoother.next();
  }
  for (std::size_t node_index = 0; node_index < plan.node_count;
       ++node_index) {
    GraphPlanNode& node = plan.nodes[node_index];
    float input = 0.0f;
    for (std::size_t port = 0; port < kMaxNodeInputs; ++port) {
      const std::int16_t source = node.input_sources[port];
      if (source < 0) continue;
      if (node.type == NodeType::Mixer) {
        input += plan.nodes[static_cast<std::size_t>(source)].buffer[frame];
      } else {
        input = plan.nodes[static_cast<std::size_t>(source)].buffer[frame];
        break;
      }
    }

    switch (node.type) {
      case NodeType::Oscillator: {
        node.oscillator.set_frequency(parameter_value(plan, node, 2, 440.0f));
        node.oscillator.set_waveform(
            oscillator_waveform(parameter_value(plan, node, 1, 0.0f)));
        const float level = parameter_value(plan, node, 3, 1.0f);
        const float gate = parameter_value(plan, node, 4, 1.0f);
        node.buffer[frame] = node.oscillator.process() * level * gate;
        break;
      }
      case NodeType::Adsr: {
        const float attack = parameter_value(plan, node, 1, 0.01f);
        const float decay = parameter_value(plan, node, 2, 0.1f);
        const float sustain = parameter_value(plan, node, 3, 0.7f);
        const float release = parameter_value(plan, node, 4, 0.1f);
        const bool gate = parameter_value(plan, node, 5, 0.0f) >= 0.5f;
        const float envelope =
            node.adsr.process(gate, attack, decay, sustain, release);
        node.buffer[frame] = node.input_sources[0] < 0 ? envelope
                                                        : input * envelope;
        break;
      }
      case NodeType::Lowpass: {
        const float cutoff = parameter_value(plan, node, 1, 1000.0f);
        node.lowpass.set_frequency(cutoff / sample_rate_);
        node.buffer[frame] = node.lowpass.process(input);
        break;
      }
      case NodeType::Gain:
        node.buffer[frame] = input * parameter_value(plan, node, 1, 1.0f);
        break;
      case NodeType::Mixer:
        node.buffer[frame] = input;
        break;
      case NodeType::StereoOutput:
        node.buffer[frame] = input;
        break;
    }
  }
  return plan.nodes[plan.output_node].buffer[frame];
}

PARTCH_SRAM_TEXT bool GraphEngine::process(
    float** output, std::size_t frames,
    const GraphParameterUpdate* boundary_updates,
    std::size_t boundary_update_count,
    std::size_t* rejected_boundary_update_count) {
  const std::uint32_t started =
      callback_clock_ == nullptr ? 0 : callback_clock_(callback_clock_context_);
  if (output == nullptr || output[0] == nullptr || output[1] == nullptr) {
    return false;
  }
  if (boundary_update_count > 0 && boundary_updates == nullptr) {
    rejected_parameter_updates_.fetch_add(
        static_cast<std::uint32_t>(boundary_update_count),
        std::memory_order_relaxed);
    if (rejected_boundary_update_count != nullptr) {
      *rejected_boundary_update_count = boundary_update_count;
    }
    return false;
  }

  GraphWorkspace* next = nullptr;
  if (released_.load(std::memory_order_acquire) == nullptr) {
    next = pending_.exchange(nullptr, std::memory_order_acq_rel);
  }
  GraphWorkspace* old = active_.load(std::memory_order_acquire);
  if (next != nullptr) {
#if defined(PARTCH_GRAPH_ENGINE_TEST_HOOKS)
    if (workspace_transition_hook_ != nullptr) {
      workspace_transition_hook_(workspace_transition_context_,
                                 WorkspaceTransition::PendingDetached, next);
    }
#endif
    if (old != nullptr) {
      old->owner_.store(GraphWorkspaceOwner::Retiring,
                        std::memory_order_release);
#if defined(PARTCH_GRAPH_ENGINE_TEST_HOOKS)
      if (workspace_transition_hook_ != nullptr) {
        workspace_transition_hook_(workspace_transition_context_,
                                   WorkspaceTransition::RetiringClaimed, old);
      }
#endif
    }
    active_.store(next, std::memory_order_release);
    next->owner_.store(GraphWorkspaceOwner::Active,
                       std::memory_order_release);
    active_generation_.store(next->plan.generation, std::memory_order_release);
    active_crc32_.store(next->plan.payload_crc32, std::memory_order_release);
    fade_from_ = old;
  } else {
    fade_from_ = nullptr;
  }

  GraphWorkspace* active = active_.load(std::memory_order_acquire);
  std::size_t rejected_boundary_updates = 0;
  if (active != nullptr && active->plan.valid) {
    for (std::size_t index = 0; index < boundary_update_count; ++index) {
      if (!apply_parameter_update(active->plan, boundary_updates[index])) {
        ++rejected_boundary_updates;
        rejected_parameter_updates_.fetch_add(1, std::memory_order_relaxed);
      }
    }
    drain_binding_inputs(active->plan);
    drain_parameter_updates(active->plan);
  } else if (boundary_update_count != 0) {
    rejected_boundary_updates = boundary_update_count;
    rejected_parameter_updates_.fetch_add(
        static_cast<std::uint32_t>(boundary_update_count),
        std::memory_order_relaxed);
  }
  if (rejected_boundary_update_count != nullptr) {
    *rejected_boundary_update_count = rejected_boundary_updates;
  }
  const std::size_t process_frames = std::min(frames, kGraphBlockSize);
  for (std::size_t frame = 0; frame < process_frames; ++frame) {
    const float next_sample =
        active == nullptr || !active->plan.valid
            ? 0.0f
            : process_plan_sample(active->plan, frame);
    float sample = next_sample;
    if (fade_from_ != nullptr && fade_from_->plan.valid) {
      const float old_sample = process_plan_sample(fade_from_->plan, frame);
      const float mix = static_cast<float>(frame + 1) /
                        static_cast<float>(process_frames == 0 ? 1 : process_frames);
      sample = old_sample + (next_sample - old_sample) * mix;
    }
    output[0][frame] = sample;
    output[1][frame] = sample;
  }
  volatile float* left = output[0];
  volatile float* right = output[1];
  for (std::size_t frame = process_frames; frame < frames; ++frame) {
    left[frame] = 0.0f;
    right[frame] = 0.0f;
  }

  if (fade_from_ != nullptr) {
    GraphWorkspace* retired = fade_from_;
    fade_from_ = nullptr;
#if defined(PARTCH_GRAPH_ENGINE_TEST_HOOKS)
    if (workspace_transition_hook_ != nullptr) {
      workspace_transition_hook_(workspace_transition_context_,
                                 WorkspaceTransition::RetiringBeforeRelease,
                                 retired);
    }
#endif
    retired->owner_.store(GraphWorkspaceOwner::Released,
                          std::memory_order_release);
    GraphWorkspace* expected_released = nullptr;
    if (!released_.compare_exchange_strong(
            expected_released, retired, std::memory_order_release,
            std::memory_order_acquire)) {
      retired->owner_.store(GraphWorkspaceOwner::Retiring,
                            std::memory_order_release);
    }
  }
  completed_blocks_.fetch_add(1, std::memory_order_release);
  const std::uint32_t finished =
      callback_clock_ == nullptr ? 0 : callback_clock_(callback_clock_context_);
  if (callback_clock_ != nullptr) {
    const std::uint32_t duration = finished - started;
    callback_duration_ticks_.store(duration, std::memory_order_release);
    if (callback_deadline_ticks_ != 0 && duration > callback_deadline_ticks_) {
      overrun_count_.fetch_add(1, std::memory_order_release);
    }
  }
  return true;
}

}  // namespace partch::audio
