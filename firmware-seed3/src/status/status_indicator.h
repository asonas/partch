#pragma once

#include "link/link_protocol.h"

#include <cstdint>

namespace partch::status {

using StatusState = link::LinkState;

class StatusIndicator {
 public:
  using WriteCallback = void (*)(void*, bool);

  static constexpr std::uint32_t kPatternPeriodMs = 2000;
  static constexpr std::uint32_t kShortOnMs = 100;
  static constexpr std::uint32_t kShortGapMs = 100;

  explicit StatusIndicator(WriteCallback write = nullptr, void* context = nullptr)
      : write_(write), context_(context) {}

  void set_state(StatusState state, std::uint32_t now_ms);
  void set_graph_result(bool has_valid_graph, bool storage_error,
                        std::uint32_t now_ms);
  void update(std::uint32_t now_ms);
  StatusState state() const { return state_; }

 private:
  bool desired_output(std::uint32_t now_ms) const;
  void write_if_changed(bool value);

  WriteCallback write_ = nullptr;
  void* context_ = nullptr;
  StatusState state_ = StatusState::Booting;
  std::uint32_t epoch_ms_ = 0;
  bool output_ = false;
  bool output_initialized_ = false;
};

}  // namespace partch::status
