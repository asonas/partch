#include "audio/dsp_engine.h"
#include "control/dsp_command.h"
#include "test_support.h"

#include <array>
#include <cmath>
#include <cstdio>
#include <cstring>

namespace {

DspCommand set_parameter(DspParameter parameter, float value) {
  return {DspCommandType::SetParameter, DspState::kOscillatorNodeId,
          parameter, value};
}

partch::graph::GraphDefinition replacement_graph() {
  using partch::graph::GraphDefinition;
  using partch::graph::NodeType;

  GraphDefinition graph;
  graph.generation = 2;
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

std::uint32_t advance_fake_clock(void* context) {
  auto& next_tick = *static_cast<std::uint32_t*>(context);
  const std::uint32_t current_tick = next_tick;
  next_tick += 10;
  return current_tick;
}

bool applies_frequency() {
  DspState state;

  CHECK(state.apply(set_parameter(DspParameter::Frequency, 880.0f)));
  CHECK_EQ(state.frequency_hz, 880.0f);

  return true;
}

bool applies_waveform() {
  DspState state;

  CHECK(state.apply(set_parameter(DspParameter::Waveform,
                                  static_cast<float>(Waveform::Saw))));
  CHECK_EQ(state.waveform, Waveform::Saw);

  return true;
}

bool applies_output_enabled() {
  DspState state;

  CHECK(state.apply(set_parameter(DspParameter::OutputEnabled, 1.0f)));
  CHECK(state.output_enabled);

  return true;
}

bool rejects_unknown_node_without_mutating_state() {
  DspState state;
  state.frequency_hz = 880.0f;
  state.waveform = Waveform::Saw;
  state.output_enabled = true;
  const DspState before = state;
  const DspCommand command = {DspCommandType::SetParameter, 2,
                              DspParameter::Frequency, 1760.0f};

  CHECK(!state.apply(command));
  CHECK(std::memcmp(&state, &before, sizeof state) == 0);

  return true;
}

bool rejects_unsupported_parameter_without_mutating_state() {
  DspState state;
  state.frequency_hz = 880.0f;
  state.waveform = Waveform::Saw;
  state.output_enabled = true;
  const DspState before = state;
  const DspCommand command = {
      DspCommandType::SetParameter, DspState::kOscillatorNodeId,
      static_cast<DspParameter>(255), 1760.0f};

  CHECK(!state.apply(command));
  CHECK(std::memcmp(&state, &before, sizeof state) == 0);

  return true;
}

bool rejects_unknown_command_type_without_mutating_state() {
  DspState state;
  state.frequency_hz = 880.0f;
  state.waveform = Waveform::Saw;
  state.output_enabled = true;
  const DspState before = state;
  const DspCommand command = {
      static_cast<DspCommandType>(255), DspState::kOscillatorNodeId,
      DspParameter::Frequency, 1760.0f};

  CHECK(!state.apply(command));
  CHECK(std::memcmp(&state, &before, sizeof state) == 0);

  return true;
}

bool rejects_invalid_values_without_mutating_state() {
  DspState state;

  const DspState before_frequency = state;
  CHECK(!state.apply(set_parameter(DspParameter::Frequency, 0.0f)));
  CHECK(std::memcmp(&state, &before_frequency, sizeof state) == 0);
  CHECK(!state.apply(set_parameter(DspParameter::Frequency, 19.0f)));
  CHECK(std::memcmp(&state, &before_frequency, sizeof state) == 0);
  CHECK(!state.apply(set_parameter(DspParameter::Frequency, 20001.0f)));
  CHECK(std::memcmp(&state, &before_frequency, sizeof state) == 0);

  const DspState before_waveform = state;
  CHECK(!state.apply(set_parameter(DspParameter::Waveform, 4.0f)));
  CHECK(std::memcmp(&state, &before_waveform, sizeof state) == 0);

  const DspState before_output = state;
  CHECK(!state.apply(set_parameter(DspParameter::OutputEnabled, 2.0f)));
  CHECK(std::memcmp(&state, &before_output, sizeof state) == 0);

  const DspState before_nan = state;
  CHECK(!state.apply(
      set_parameter(DspParameter::Frequency, std::nanf(""))));
  CHECK(std::memcmp(&state, &before_nan, sizeof state) == 0);

  return true;
}

bool applies_batch_at_one_audio_block_boundary() {
  SpscCommandQueue<DspEngine::kCommandQueueCapacity> queue;
  DspEngine engine(queue, 48000.0f);
  const std::array<DspCommand, 3> batch = {
      set_parameter(DspParameter::OutputEnabled, 1.0f),
      set_parameter(DspParameter::Frequency, 880.0f),
      set_parameter(DspParameter::Waveform, static_cast<float>(Waveform::Saw)),
  };
  float left[1] = {0.0f};
  float right[1] = {0.0f};
  float* output[] = {left, right};

  CHECK(queue.push_batch(batch));
  CHECK_EQ(engine.completed_block_count(), 0u);
  engine.process(output, 1);

  CHECK_EQ(engine.state().frequency_hz, 880.0f);
  CHECK_EQ(engine.state().waveform, Waveform::Saw);
  CHECK(engine.state().output_enabled);
  CHECK_EQ(engine.rejected_command_count(), 0u);
  CHECK_EQ(engine.completed_block_count(), 1u);
  CHECK_EQ(engine.graph_metrics().completed_blocks, 1u);
  CHECK_EQ(engine.graph_metrics().active_generation, 1u);
  CHECK_EQ(left[0], right[0]);
  CHECK(left[0] != 0.0f);

  return true;
}

bool applies_command_to_graph_swapped_at_same_boundary() {
  SpscCommandQueue<DspEngine::kCommandQueueCapacity> queue;
  DspEngine engine(queue, 48000.0f);
  float left[partch::audio::GraphEngine::kBlockSize]{};
  float right[partch::audio::GraphEngine::kBlockSize]{};
  float* output[] = {left, right};

  CHECK(engine.prepare_graph(replacement_graph()));
  CHECK(queue.push(set_parameter(DspParameter::OutputEnabled, 1.0f)));
  engine.process(output, partch::audio::GraphEngine::kBlockSize);
  engine.process(output, partch::audio::GraphEngine::kBlockSize);

  bool has_signal = false;
  for (const float sample : left) {
    has_signal = has_signal || std::fabs(sample) > 0.00001f;
  }
  CHECK(has_signal);
  CHECK_EQ(engine.graph_metrics().active_generation, 2u);
  CHECK_EQ(engine.rejected_command_count(), 0u);
  return true;
}

bool exposes_audio_callback_timing_metrics() {
  SpscCommandQueue<DspEngine::kCommandQueueCapacity> queue;
  DspEngine engine(queue, 48000.0f);
  float left[partch::audio::GraphEngine::kBlockSize]{};
  float right[partch::audio::GraphEngine::kBlockSize]{};
  float* output[] = {left, right};
  std::uint32_t next_tick = 100;

  engine.set_callback_clock(advance_fake_clock, &next_tick, 9);
  engine.process(output, partch::audio::GraphEngine::kBlockSize);

  const auto metrics = engine.graph_metrics();
  CHECK_EQ(metrics.callback_duration_ticks, 10u);
  CHECK_EQ(metrics.overrun_count, 1u);
  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"applies_frequency", applies_frequency},
      {"applies_waveform", applies_waveform},
      {"applies_output_enabled", applies_output_enabled},
      {"rejects_unknown_node_without_mutating_state",
       rejects_unknown_node_without_mutating_state},
      {"rejects_unsupported_parameter_without_mutating_state",
       rejects_unsupported_parameter_without_mutating_state},
      {"rejects_unknown_command_type_without_mutating_state",
       rejects_unknown_command_type_without_mutating_state},
      {"rejects_invalid_values_without_mutating_state",
       rejects_invalid_values_without_mutating_state},
      {"applies_batch_at_one_audio_block_boundary",
       applies_batch_at_one_audio_block_boundary},
      {"applies_command_to_graph_swapped_at_same_boundary",
       applies_command_to_graph_swapped_at_same_boundary},
      {"exposes_audio_callback_timing_metrics",
       exposes_audio_callback_timing_metrics},
  };

  int failures = 0;
  for (const auto& test : tests) {
    if (test.run()) {
      std::printf("PASS %s\n", test.name);
    } else {
      ++failures;
      std::printf("FAIL %s\n", test.name);
    }
  }

  return failures == 0 ? 0 : 1;
}
