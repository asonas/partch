#include "audio/graph_engine.h"
#include "audio/graph_workspace.h"
#include "graph/graph_ir.h"
#include "test_support.h"

#include <array>
#include <atomic>
#include <cmath>
#include <cstddef>
#include <cstdlib>
#include <cstdio>
#include <new>

namespace {

std::atomic<bool> allocation_probe_enabled{false};
std::atomic<std::size_t> allocation_count{0};

void* allocate_for_test(std::size_t size) {
  if (allocation_probe_enabled.load(std::memory_order_relaxed)) {
    allocation_count.fetch_add(1, std::memory_order_relaxed);
  }
  if (void* result = std::malloc(size)) return result;
  throw std::bad_alloc();
}

}  // namespace

void* operator new(std::size_t size) { return allocate_for_test(size); }
void* operator new[](std::size_t size) { return allocate_for_test(size); }
void operator delete(void* pointer) noexcept { std::free(pointer); }
void operator delete[](void* pointer) noexcept { std::free(pointer); }
void operator delete(void* pointer, std::size_t) noexcept {
  std::free(pointer);
}
void operator delete[](void* pointer, std::size_t) noexcept {
  std::free(pointer);
}

namespace {

using partch::audio::GraphEngine;
using partch::audio::GraphMetricsSnapshot;
using partch::audio::GraphPrepareStatus;
using partch::audio::GraphWorkspace;
using partch::graph::GraphDefinition;
using partch::graph::NodeType;

GraphDefinition oscillator_graph(std::uint32_t generation,
                                 std::uint8_t waveform,
                                 float gain = 0.2f) {
  GraphDefinition graph;
  graph.generation = generation;
  graph.payload_crc32 = generation * 0x10001u;
  graph.node_count = 3;
  graph.edge_count = 2;
  graph.parameter_count = 4;
  graph.nodes[0] = {1, NodeType::Oscillator, 0, 0, 3, 0, 1};
  graph.nodes[1] = {2, NodeType::Gain, 0, 3, 1, 1, 1};
  graph.nodes[2] = {3, NodeType::StereoOutput, 0, 0, 0, 2, 0};
  graph.edges[0] = {1, 0, 2, 0};
  graph.edges[1] = {2, 0, 3, 0};
  graph.parameters[0] = {1, 1, static_cast<float>(waveform), 0, 0};
  graph.parameters[1] = {1, 2, 440.0f, 0, 0};
  graph.parameters[2] = {1, 3, 1.0f, 0, 0};
  graph.parameters[3] = {2, 1, gain, 0, 0};
  return graph;
}

GraphDefinition graph_with_unknown_node() {
  GraphDefinition graph = oscillator_graph(1, 0);
  graph.nodes[1].type = static_cast<NodeType>(99);
  return graph;
}

GraphDefinition graph_with_unknown_port() {
  GraphDefinition graph = oscillator_graph(1, 0);
  graph.edges[0].destination_port = 1;
  return graph;
}

GraphDefinition single_voice_filter_graph() {
  GraphDefinition graph;
  graph.generation = 7;
  graph.payload_crc32 = 0x70707070u;
  graph.node_count = 6;
  graph.edge_count = 5;
  graph.parameter_count = 11;
  graph.nodes[0] = {1, NodeType::Oscillator, 0, 0, 3, 0, 1};
  graph.nodes[1] = {2, NodeType::Adsr, 0, 3, 5, 1, 1};
  graph.nodes[2] = {3, NodeType::Mixer, 0, 8, 0, 2, 1};
  graph.nodes[3] = {4, NodeType::Lowpass, 0, 8, 2, 3, 1};
  graph.nodes[4] = {5, NodeType::Gain, 0, 10, 1, 4, 1};
  graph.nodes[5] = {6, NodeType::StereoOutput, 0, 0, 0, 5, 0};
  graph.edges[0] = {1, 0, 2, 0};
  graph.edges[1] = {2, 0, 3, 0};
  graph.edges[2] = {3, 0, 4, 0};
  graph.edges[3] = {4, 0, 5, 0};
  graph.edges[4] = {5, 0, 6, 0};
  graph.parameters[0] = {1, 1, 0.0f, 0, 0};
  graph.parameters[1] = {1, 2, 220.0f, 0, 0};
  graph.parameters[2] = {1, 3, 1.0f, 0, 0};
  graph.parameters[3] = {2, 1, 0.0f, 0, 0};
  graph.parameters[4] = {2, 2, 0.0f, 0, 0};
  graph.parameters[5] = {2, 3, 1.0f, 0, 0};
  graph.parameters[6] = {2, 4, 0.0f, 0, 0};
  graph.parameters[7] = {2, 5, 1.0f, 0, 0};
  graph.parameters[8] = {4, 1, 18000.0f, 0, 0};
  graph.parameters[9] = {4, 2, 0.0f, 0, 0};
  graph.parameters[10] = {5, 1, 0.2f, 0, 0};
  return graph;
}

bool produces_stereo_audio_for_all_waveforms() {
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};

  for (std::uint8_t waveform = 0; waveform < 4; ++waveform) {
    GraphEngine engine(48000.0f);
    GraphWorkspace workspace;
    CHECK(engine.prepare(oscillator_graph(waveform + 1, waveform), workspace));
    engine.process(output, GraphEngine::kBlockSize);

    bool has_signal = false;
    for (std::size_t index = 0; index < GraphEngine::kBlockSize; ++index) {
      CHECK(std::isfinite(left[index]));
      CHECK_EQ(left[index], right[index]);
      has_signal = has_signal || std::fabs(left[index]) > 0.00001f;
    }
    CHECK(has_signal);
    CHECK(engine.take_released_workspace() == nullptr ||
          engine.take_released_workspace() == &workspace);
  }
  return true;
}

bool maps_graph_waveform_ids_to_expected_shapes() {
  constexpr float kTolerance = 0.0001f;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};

  GraphEngine saw_engine(48000.0f);
  GraphWorkspace saw_workspace;
  CHECK(saw_engine.prepare(oscillator_graph(1, 1), saw_workspace));
  CHECK(saw_engine.process(output, GraphEngine::kBlockSize));
  CHECK(std::fabs(left[0] - 0.1f) < kTolerance);
  CHECK(std::fabs(left[1] - 0.0981667f) < kTolerance);

  GraphEngine square_engine(48000.0f);
  GraphWorkspace square_workspace;
  CHECK(square_engine.prepare(oscillator_graph(1, 2), square_workspace));
  CHECK(square_engine.process(output, GraphEngine::kBlockSize));
  CHECK(std::fabs(left[0] - 0.1f) < kTolerance);
  CHECK(std::fabs(left[GraphEngine::kBlockSize - 1] - 0.1f) < kTolerance);

  GraphEngine triangle_engine(48000.0f);
  GraphWorkspace triangle_workspace;
  CHECK(triangle_engine.prepare(oscillator_graph(1, 3), triangle_workspace));
  CHECK(triangle_engine.process(output, GraphEngine::kBlockSize));
  CHECK(std::fabs(left[0] - 0.1f) < kTolerance);
  CHECK(std::fabs(left[1] - 0.0963333f) < kTolerance);
  return true;
}

bool swaps_at_a_block_boundary_and_releases_old_workspace_afterwards() {
  GraphEngine engine(48000.0f);
  GraphWorkspace active;
  GraphWorkspace pending;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};

  CHECK(engine.prepare(oscillator_graph(1, 0), active));
  engine.process(output, GraphEngine::kBlockSize);
  CHECK_EQ(engine.active_generation(), 1u);
  CHECK(engine.prepare(oscillator_graph(2, 1), pending));
  CHECK_EQ(engine.active_generation(), 1u);
  CHECK(engine.process(output, GraphEngine::kBlockSize));
  CHECK_EQ(engine.active_generation(), 2u);
  CHECK_EQ(engine.take_released_workspace(), &active);
  CHECK(engine.prepare(oscillator_graph(3, 2), active));
  return true;
}

bool keeps_the_swap_block_non_silent_and_bounded() {
  GraphEngine engine(48000.0f);
  GraphWorkspace active;
  GraphWorkspace pending;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};

  CHECK(engine.prepare(oscillator_graph(1, 1, 0.8f), active));
  engine.process(output, GraphEngine::kBlockSize);
  CHECK(engine.prepare(oscillator_graph(2, 3, 0.8f), pending));
  CHECK(engine.process(output, GraphEngine::kBlockSize));

  bool has_signal = false;
  for (std::size_t index = 0; index < GraphEngine::kBlockSize; ++index) {
    CHECK(std::isfinite(left[index]));
    CHECK(std::fabs(left[index]) < 1.0f);
    has_signal = has_signal || std::fabs(left[index]) > 0.00001f;
  }
  CHECK(has_signal);
  return true;
}

bool rejects_unknown_nodes_and_ports_before_publishing_a_plan() {
  GraphEngine engine(48000.0f);
  GraphWorkspace workspace;
  CHECK(!engine.prepare(graph_with_unknown_node(), workspace));
  CHECK_EQ(engine.last_prepare_status(), GraphPrepareStatus::UnknownNodeType);
  CHECK(!engine.prepare(graph_with_unknown_port(), workspace));
  CHECK_EQ(engine.last_prepare_status(), GraphPrepareStatus::InvalidPort);
  CHECK_EQ(engine.active_generation(), 0u);
  return true;
}

bool applies_audio_safe_parameter_updates() {
  GraphEngine engine(48000.0f);
  GraphWorkspace workspace;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};
  CHECK(engine.prepare(oscillator_graph(1, 0), workspace));
  CHECK(engine.enqueue_parameter({1, 2, 880.0f, 1}));
  CHECK(engine.process(output, GraphEngine::kBlockSize));
  CHECK_EQ(engine.rejected_parameter_update_count(), 0u);
  return true;
}

bool processes_single_voice_through_adsr_mixer_lowpass_and_gain() {
  GraphEngine engine(48000.0f);
  GraphWorkspace workspace;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};
  CHECK(engine.prepare(single_voice_filter_graph(), workspace));
  CHECK(engine.process(output, GraphEngine::kBlockSize));

  bool has_signal = false;
  for (std::size_t index = 0; index < GraphEngine::kBlockSize; ++index) {
    CHECK(std::isfinite(left[index]));
    CHECK_EQ(left[index], right[index]);
    has_signal = has_signal || std::fabs(left[index]) > 0.00001f;
  }
  CHECK(has_signal);
  return true;
}

std::uint32_t fake_clock(void* context) {
  auto* calls = static_cast<std::uint32_t*>(context);
  ++*calls;
  return *calls == 1 ? 10u : 30u;
}

bool reports_fixed_capacity_metrics() {
  GraphEngine engine(48000.0f);
  GraphWorkspace workspace;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};
  std::uint32_t clock_calls = 0;
  engine.set_callback_clock(fake_clock, &clock_calls, 16);
  CHECK(engine.prepare(oscillator_graph(1, 0), workspace));
  CHECK(engine.process(output, GraphEngine::kBlockSize));
  const GraphMetricsSnapshot metrics = engine.metrics();
  CHECK_EQ(metrics.completed_blocks, 1u);
  CHECK_EQ(metrics.callback_duration_ticks, 20u);
  CHECK_EQ(metrics.overrun_count, 1u);
  return true;
}

bool does_not_allocate_inside_process() {
  GraphEngine engine(48000.0f);
  GraphWorkspace workspace;
  float left[GraphEngine::kBlockSize]{};
  float right[GraphEngine::kBlockSize]{};
  float* output[] = {left, right};
  CHECK(engine.prepare(oscillator_graph(1, 0), workspace));
  allocation_count.store(0, std::memory_order_relaxed);
  allocation_probe_enabled.store(true, std::memory_order_release);
  CHECK(engine.process(output, GraphEngine::kBlockSize));
  allocation_probe_enabled.store(false, std::memory_order_release);
  CHECK_EQ(allocation_count.load(std::memory_order_relaxed), 0u);
  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"produces_stereo_audio_for_all_waveforms",
       produces_stereo_audio_for_all_waveforms},
      {"maps_graph_waveform_ids_to_expected_shapes",
       maps_graph_waveform_ids_to_expected_shapes},
      {"swaps_at_a_block_boundary_and_releases_old_workspace_afterwards",
       swaps_at_a_block_boundary_and_releases_old_workspace_afterwards},
      {"keeps_the_swap_block_non_silent_and_bounded",
       keeps_the_swap_block_non_silent_and_bounded},
      {"rejects_unknown_nodes_and_ports_before_publishing_a_plan",
       rejects_unknown_nodes_and_ports_before_publishing_a_plan},
      {"applies_audio_safe_parameter_updates", applies_audio_safe_parameter_updates},
      {"processes_single_voice_through_adsr_mixer_lowpass_and_gain",
       processes_single_voice_through_adsr_mixer_lowpass_and_gain},
      {"reports_fixed_capacity_metrics", reports_fixed_capacity_metrics},
      {"does_not_allocate_inside_process", does_not_allocate_inside_process},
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
