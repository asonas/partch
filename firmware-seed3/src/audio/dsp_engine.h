#pragma once

#include "../control/dsp_command.h"
#include "../control/spsc_command_queue.h"
#include "graph_engine.h"
#include "sram_text.h"

#include <array>
#include <atomic>
#include <cmath>
#include <cstddef>
#include <cstdint>

enum class Waveform : uint8_t { Sine = 0, Saw = 1, Square = 2, Triangle = 3 };

struct DspState {
  static constexpr uint16_t kOscillatorNodeId = 1;

  float frequency_hz = 440.0f;
  Waveform waveform = Waveform::Sine;
  bool output_enabled = false;

  PARTCH_SRAM_TEXT bool apply(const DspCommand& command);
};

class DspEngine {
 public:
  static constexpr std::size_t kCommandQueueCapacity = 64;

  DspEngine(SpscCommandQueue<kCommandQueueCapacity>& command_queue,
            float sample_rate);

  PARTCH_SRAM_TEXT std::size_t drain_commands();
  PARTCH_SRAM_TEXT void process(float** output, std::size_t frames);

  bool prepare_graph(const partch::graph::GraphDefinition& definition);
  bool prepare_graph(const partch::graph::GraphView& view);
  bool enqueue_parameter(const partch::audio::GraphParameterUpdate& update) {
    return graph_engine_.enqueue_parameter(update);
  }
  bool enqueue_binding_input(const partch::audio::GraphBindingInput& input) {
    return graph_engine_.enqueue_binding_input(input);
  }
  void set_callback_clock(partch::audio::GraphEngine::CallbackClock clock,
                          void* context, std::uint32_t deadline_ticks) {
    graph_engine_.set_callback_clock(clock, context, deadline_ticks);
  }
  partch::audio::GraphMetricsSnapshot graph_metrics() const {
    return graph_engine_.metrics();
  }
  partch::audio::GraphWorkspace* take_released_graph_workspace() {
    return graph_engine_.take_released_workspace();
  }

  const DspState& state() const { return state_; }
  uint32_t rejected_command_count() const { return rejected_command_count_; }
  uint32_t completed_block_count() const {
    return completed_block_count_.load(std::memory_order_acquire);
  }

 private:
  SpscCommandQueue<kCommandQueueCapacity>& command_queue_;
  DspState state_;
  float sample_rate_;
  partch::audio::GraphWorkspace graph_workspace_a_;
  partch::audio::GraphWorkspace graph_workspace_b_;
  partch::audio::GraphEngine graph_engine_;
  std::array<partch::audio::GraphParameterUpdate, kCommandQueueCapacity>
      boundary_updates_{};
  uint32_t rejected_command_count_ = 0;
  std::atomic<uint32_t> completed_block_count_{0};
};
