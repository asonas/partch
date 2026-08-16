#pragma once

#include "graph_workspace.h"
#include "sram_text.h"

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
  TooManyBindings,
  UnknownNodeType,
  DuplicateNodeId,
  InvalidNodeRange,
  MissingNode,
  InvalidPort,
  DuplicateParameter,
  UnknownParameter,
  ParameterOutOfRange,
  NonFiniteParameter,
  InvalidBinding,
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

struct GraphBindingInput {
  graph::BindingSourceKind source_kind = graph::BindingSourceKind::Pot;
  std::uint8_t source_index = 0;
  float value = 0.0f;
  std::uint16_t ramp_ms = 0;
  bool gate = false;
};

#if defined(PARTCH_GRAPH_ENGINE_TEST_HOOKS)
enum class WorkspaceTransition : std::uint8_t {
  PendingDetached,
  RetiringClaimed,
  RetiringBeforeRelease,
};
#endif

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
  static constexpr std::size_t kBindingInputQueueCapacity = 32;

  using CallbackClock = std::uint32_t (*)(void*);

  explicit GraphEngine(float sample_rate = kSampleRate);

  bool prepare(const graph::GraphDefinition& definition,
               GraphWorkspace& workspace);
  PARTCH_SRAM_TEXT bool process(
      float** output, std::size_t frames,
      const GraphParameterUpdate* boundary_updates = nullptr,
      std::size_t boundary_update_count = 0,
      std::size_t* rejected_boundary_update_count = nullptr);

  PARTCH_SRAM_TEXT bool enqueue_parameter(
      const GraphParameterUpdate& update);
  bool enqueue_binding_input(const GraphBindingInput& input);
  PARTCH_SRAM_TEXT bool apply_parameter_from_callback(
      const GraphParameterUpdate& update);
  bool enqueue_parameter_update(const GraphParameterUpdate& update) {
    return enqueue_parameter(update);
  }

  GraphWorkspace* take_released_workspace();
  bool workspace_in_use(const GraphWorkspace& workspace) const;

#if defined(PARTCH_GRAPH_ENGINE_TEST_HOOKS)
  using WorkspaceTransitionHook = void (*)(void*, WorkspaceTransition,
                                            GraphWorkspace*);
  void set_workspace_transition_hook(WorkspaceTransitionHook hook,
                                     void* context) {
    workspace_transition_hook_ = hook;
    workspace_transition_context_ = context;
  }
#endif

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
  PARTCH_SRAM_TEXT void drain_parameter_updates(GraphPlan& plan);
  PARTCH_SRAM_TEXT void drain_binding_inputs(GraphPlan& plan);
  PARTCH_SRAM_TEXT float process_plan_sample(GraphPlan& plan,
                                             std::size_t frame);
  PARTCH_SRAM_TEXT bool apply_parameter_update(
      GraphPlan& plan, const GraphParameterUpdate& update);
  PARTCH_SRAM_TEXT bool apply_binding_input(GraphPlan& plan,
                                            const GraphBindingInput& input);
  PARTCH_SRAM_TEXT float parameter_value(
      const GraphPlan& plan, const GraphPlanNode& node,
      std::uint16_t parameter_id, float fallback) const;

  float sample_rate_ = kSampleRate;
  std::atomic<GraphWorkspace*> active_{nullptr};
  std::atomic<GraphWorkspace*> pending_{nullptr};
  std::atomic<GraphWorkspace*> released_{nullptr};
  GraphWorkspace* fade_from_ = nullptr;

  std::array<GraphParameterUpdate, kParameterQueueCapacity>
      parameter_queue_{};
  std::atomic<std::size_t> parameter_head_{0};
  std::atomic<std::size_t> parameter_tail_{0};

  std::array<GraphBindingInput, kBindingInputQueueCapacity>
      binding_input_queue_{};
  std::atomic<std::size_t> binding_input_head_{0};
  std::atomic<std::size_t> binding_input_tail_{0};

#if defined(PARTCH_GRAPH_ENGINE_TEST_HOOKS)
  WorkspaceTransitionHook workspace_transition_hook_ = nullptr;
  void* workspace_transition_context_ = nullptr;
#endif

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
