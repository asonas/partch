#pragma once

#include "status/status_indicator.h"

#include <cstddef>

namespace partch::status {

inline bool uart_diagnostic_has_magic(const std::uint8_t* bytes,
                                      std::size_t size) {
  constexpr std::uint8_t kMagic[] = {'P', 'T', 'C', 'H'};
  if (bytes == nullptr || size < sizeof(kMagic)) return false;
  for (std::size_t offset = 0; offset + sizeof(kMagic) <= size; ++offset) {
    bool matches = true;
    for (std::size_t index = 0; index < sizeof(kMagic); ++index) {
      if (bytes[offset + index] != kMagic[index]) {
        matches = false;
        break;
      }
    }
    if (matches) return true;
  }
  return false;
}

// Keep the temporary hardware diagnosis observable without changing the
// normal status contract: the pattern identifies the first failed UART stage.
inline StatusState uart_diagnostic_state(bool uart_initialized,
                                         std::size_t received_bytes,
                                         std::size_t complete_frames,
                                         std::size_t decode_errors,
                                         bool magic_seen = false) {
  if (!uart_initialized || decode_errors != 0) {
    return StatusState::ProtocolError;
  }
  // In this diagnostic build, steady-on also means that the PTCH prefix was
  // received. The regular runtime path still requires a complete frame.
  if (complete_frames != 0 || magic_seen) {
    return StatusState::RunningConnected;
  }
  if (received_bytes != 0) return StatusState::GraphError;
  return StatusState::RunningXiaoOffline;
}

inline StatusState uart_loopback_diagnostic_state(
    bool uart_initialized, std::size_t received_bytes,
    std::size_t matched_bytes) {
  if (!uart_initialized) return StatusState::ProtocolError;
  if (matched_bytes >= 4) return StatusState::RunningConnected;
  if (received_bytes != 0) return StatusState::GraphError;
  return StatusState::RunningXiaoOffline;
}

}  // namespace partch::status
