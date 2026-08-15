#pragma once

#include "parameter_smoother.h"
#include "graph/graph_ir.h"

#include "Synthesis/oscillator.h"
#include "Control/adsr.h"
#include "Filters/onepole.h"

#include <array>
#include <cstddef>
#include <cstdint>

namespace partch::audio {

constexpr std::size_t kGraphBlockSize = 32;
constexpr std::size_t kGraphMaxInputs = 4;
constexpr std::size_t kGraphMaxNodeParameters = 8;

struct GraphRuntimeParameter {
  std::uint16_t node_id = 0;
  std::uint16_t parameter_id = 0;
  ParameterSmoother smoother;
};

struct GraphPlanNode {
  std::uint16_t node_id = 0;
  graph::NodeType type = graph::NodeType::Oscillator;
  std::uint16_t parameter_start = 0;
  std::uint16_t parameter_count = 0;
  std::array<std::int16_t, kGraphMaxInputs> input_sources{};
  daisysp::Oscillator oscillator;
  daisysp::Adsr adsr;
  daisysp::OnePole lowpass;
  std::array<float, kGraphBlockSize> buffer{};
};

struct GraphPlan {
  bool valid = false;
  std::uint32_t generation = 0;
  std::uint32_t payload_crc32 = 0;
  std::uint16_t node_count = 0;
  std::uint16_t parameter_count = 0;
  std::uint16_t output_node = 0;
  std::array<GraphPlanNode, graph::kMaxNodes> nodes{};
  std::array<GraphRuntimeParameter, graph::kMaxParameters> parameters{};
};

struct GraphWorkspace {
  GraphPlan plan;
};

}  // namespace partch::audio
