#include "status/status_indicator.h"

namespace partch::status {

void StatusIndicator::write_if_changed(bool value) {
  if (output_initialized_ && output_ == value) return;
  output_ = value;
  output_initialized_ = true;
  if (write_ != nullptr) write_(context_, value);
}

void StatusIndicator::set_state(StatusState state, std::uint32_t now_ms) {
  state_ = state;
  epoch_ms_ = now_ms;
  update(now_ms);
}

void StatusIndicator::set_graph_result(bool has_valid_graph, bool storage_error,
                                        std::uint32_t now_ms) {
  if (storage_error) {
    set_state(StatusState::StorageError, now_ms);
  } else if (!has_valid_graph) {
    set_state(StatusState::NoValidGraph, now_ms);
  } else {
    set_state(StatusState::RunningXiaoOffline, now_ms);
  }
}

bool StatusIndicator::desired_output(std::uint32_t now_ms) const {
  switch (state_) {
    case StatusState::RunningConnected:
      return true;
    case StatusState::Booting: {
      const std::uint32_t phase = (now_ms - epoch_ms_) % 1000u;
      return phase < 500u;
    }
    case StatusState::RunningXiaoOffline:
    case StatusState::GraphError:
    case StatusState::NoValidGraph:
    case StatusState::StorageError: {
      std::uint32_t pulses = 0;
      switch (state_) {
        case StatusState::RunningXiaoOffline:
          pulses = 2;
          break;
        case StatusState::GraphError:
          pulses = 3;
          break;
        case StatusState::NoValidGraph:
          pulses = 5;
          break;
        case StatusState::StorageError:
          pulses = 6;
          break;
        default:
          break;
      }
      const std::uint32_t phase = (now_ms - epoch_ms_) % kPatternPeriodMs;
      for (std::uint32_t pulse = 0; pulse < pulses; ++pulse) {
        const std::uint32_t start = pulse * (kShortOnMs + kShortGapMs);
        if (phase >= start && phase < start + kShortOnMs) return true;
      }
      return false;
    }
    case StatusState::ProtocolError:
      return false;
  }
  return false;
}

void StatusIndicator::update(std::uint32_t now_ms) {
  write_if_changed(desired_output(now_ms));
}

}  // namespace partch::status
