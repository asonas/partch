#pragma once

#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"

#include <array>
#include <cstddef>

constexpr std::size_t kMaxCommandsPerInput = 16;

class ControlTransaction {
 public:
  static constexpr std::size_t kMaxCommandsPerInput =
      ::kMaxCommandsPerInput;

  bool stage(const DspCommand& command);
  bool commit_to(SpscCommandQueue<64>& queue);
  void discard();

 private:
  std::array<DspCommand, kMaxCommandsPerInput> staged_{};
  std::size_t staged_count_ = 0;
};
