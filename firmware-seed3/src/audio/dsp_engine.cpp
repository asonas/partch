#include "dsp_engine.h"

#include "platform/sram_text.h"

namespace {

partch::graph::GraphDefinition legacy_graph_definition() {
  using partch::graph::GraphDefinition;
  using partch::graph::NodeType;

  GraphDefinition graph;
  graph.generation = 1;
  graph.payload_crc32 = 0;
  graph.node_count = 3;
  graph.edge_count = 2;
  graph.parameter_count = 4;
  graph.nodes[0] = {1, NodeType::Oscillator, 0, 0, 3, 0, 1};
  graph.nodes[1] = {2, NodeType::Gain, 0, 3, 1, 1, 1};
  graph.nodes[2] = {3, NodeType::StereoOutput, 0, 0, 0, 2, 0};
  graph.edges[0] = {1, 0, 2, 0};
  graph.edges[1] = {2, 0, 3, 0};
  graph.parameters[0] = {1, 1, 0.0f, 0, 0};
  graph.parameters[1] = {1, 2, 440.0f, 0, 0};
  graph.parameters[2] = {1, 3, 1.0f, 0, 0};
  graph.parameters[3] = {2, 1, 0.0f, 0, 0};
  return graph;
}

}  // namespace

DspEngine::DspEngine(
    SpscCommandQueue<kCommandQueueCapacity>& command_queue, float sample_rate)
    : command_queue_(command_queue),
      sample_rate_(sample_rate),
      graph_engine_(sample_rate_) {
  graph_engine_.prepare(legacy_graph_definition(), graph_workspace_a_);
}

PARTCH_SRAM_TEXT void DspEngine::drain_commands() {
  while (const auto command = command_queue_.pop()) {
    if (!state_.apply(*command)) {
      ++rejected_command_count_;
      continue;
    }

    partch::audio::GraphParameterUpdate update{};
    switch (command->parameter) {
      case DspParameter::Frequency:
        update = {1, 2, state_.frequency_hz, 0};
        break;
      case DspParameter::Waveform:
        update = {1, 1, static_cast<float>(state_.waveform), 0};
        break;
      case DspParameter::OutputEnabled:
        update = {2, 1, state_.output_enabled ? 0.2f : 0.0f, 0};
        break;
    }
    if (!graph_engine_.enqueue_parameter(update)) {
      ++rejected_command_count_;
    }
  }
}

PARTCH_SRAM_TEXT void DspEngine::process(float** output, std::size_t frames) {
  drain_commands();
  graph_engine_.process(output, frames);
  completed_block_count_.fetch_add(1, std::memory_order_release);
}

bool DspEngine::prepare_graph(const partch::graph::GraphDefinition& definition) {
  partch::audio::GraphWorkspace* workspace =
      graph_engine_.take_released_workspace();
  if (workspace == nullptr) {
    if (!graph_engine_.workspace_in_use(graph_workspace_a_)) {
      workspace = &graph_workspace_a_;
    } else if (!graph_engine_.workspace_in_use(graph_workspace_b_)) {
      workspace = &graph_workspace_b_;
    }
  }
  return workspace != nullptr && graph_engine_.prepare(definition, *workspace);
}

bool DspEngine::prepare_graph(const partch::graph::GraphView& view) {
  const auto validated = partch::graph::validate_graph(view);
  if (validated.status != partch::graph::GraphValidationStatus::Ok) {
    return false;
  }
  return prepare_graph(validated.definition);
}
