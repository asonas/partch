#pragma once

#include "graph_workspace.h"

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>

namespace partch::audio {

enum class GraphPrepareStatus : std::uint8_t {
  Ok,
  EmptyGraph,
  TooManyNodes,
  TooManyEdges,
  TooManyParameters,
  UnknownNodeType,
  DuplicateNodeId,
  InvalidNodeRange,
  MissingNode,
  InvalidPort,
  DuplicateParameter,
  UnknownParameter,
  ParameterOutOfRange,
  NonFiniteParameter,
  Cycle,
  MissingOutput,
  MultipleOutputs,
  WorkspaceBusy,
};

struct GraphParameterUpdate {
  std::uint16_t node_id = 0;
  std::uint16_t parameter_id = 0;
  float target = 0.0f;
  std::uint16_t ramp_ms = 0;
};

using ParameterUpdate = GraphParameterUpdate;

struct GraphMetricsSnapshot {
  std::uint32_t completed_blocks = 0;
  std::uint32_t callback_duration_ticks = 0;
  std::uint32_t overrun_count = 0;
  std::uint32_t rejected_parameter_updates = 0;
  std::uint32_t active_generation = 0;
  std::uint32_t active_crc32 = 0;
};

class GraphEngine {
 public:
  static constexpr float kSampleRate = 48000.0f;
  static constexpr std::size_t kBlockSize = kGraphBlockSize;
  static constexpr std::size_t kParameterQueueCapacity = 64;

  using CallbackClock = std::uint32_t (*)(void*);

  explicit GraphEngine(float sample_rate = kSampleRate);

  bool prepare(const graph::GraphDefinition& definition,
               GraphWorkspace& workspace);
  bool process(float** output, std::size_t frames);

  bool enqueue_parameter(const GraphParameterUpdate& update);
  bool enqueue_parameter_update(const GraphParameterUpdate& update) {
    return enqueue_parameter(update);
  }

  GraphWorkspace* take_released_workspace();
  bool workspace_in_use(const GraphWorkspace& workspace) const;

  void set_callback_clock(CallbackClock clock, void* context,
                          std::uint32_t deadline_ticks);
  GraphMetricsSnapshot metrics() const;

  GraphPrepareStatus last_prepare_status() const {
    return last_prepare_status_.load(std::memory_order_acquire);
  }
  std::uint32_t active_generation() const {
    return active_generation_.load(std::memory_order_acquire);
  }
  std::uint32_t active_crc32() const {
    return active_crc32_.load(std::memory_order_acquire);
  }
  std::uint32_t completed_block_count() const {
    return completed_blocks_.load(std::memory_order_acquire);
  }
  std::uint32_t overrun_count() const {
    return overrun_count_.load(std::memory_order_acquire);
  }
  std::uint32_t rejected_parameter_update_count() const {
    return rejected_parameter_updates_.load(std::memory_order_acquire);
  }

 private:
  static constexpr std::size_t kMaxNodeInputs = kGraphMaxInputs;

  bool validate_definition(const graph::GraphDefinition& definition,
                           GraphPrepareStatus* status,
                           std::array<std::size_t, graph::kMaxNodes>* topo,
                           std::size_t* topo_count) const;
  void drain_parameter_updates(GraphPlan& plan);
  float process_plan_sample(GraphPlan& plan, std::size_t frame);
  bool apply_parameter_update(GraphPlan& plan,
                              const GraphParameterUpdate& update);
  float parameter_value(const GraphPlan& plan, const GraphPlanNode& node,
                        std::uint16_t parameter_id,
                        float fallback) const;

  float sample_rate_ = kSampleRate;
  std::atomic<GraphWorkspace*> active_{nullptr};
  std::atomic<GraphWorkspace*> pending_{nullptr};
  std::atomic<GraphWorkspace*> retiring_{nullptr};
  std::atomic<GraphWorkspace*> released_{nullptr};
  GraphWorkspace* fade_from_ = nullptr;

  std::array<GraphParameterUpdate, kParameterQueueCapacity>
      parameter_queue_{};
  std::atomic<std::size_t> parameter_head_{0};
  std::atomic<std::size_t> parameter_tail_{0};

  CallbackClock callback_clock_ = nullptr;
  void* callback_clock_context_ = nullptr;
  std::uint32_t callback_deadline_ticks_ = 0;

  std::atomic<GraphPrepareStatus> last_prepare_status_{
      GraphPrepareStatus::EmptyGraph};
  std::atomic<std::uint32_t> completed_blocks_{0};
  std::atomic<std::uint32_t> callback_duration_ticks_{0};
  std::atomic<std::uint32_t> overrun_count_{0};
  std::atomic<std::uint32_t> rejected_parameter_updates_{0};
  std::atomic<std::uint32_t> active_generation_{0};
  std::atomic<std::uint32_t> active_crc32_{0};
};

}  // namespace partch::audio
