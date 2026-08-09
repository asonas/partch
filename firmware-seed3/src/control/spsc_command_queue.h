#pragma once

#include "dsp_command.h"

#include <array>
#include <atomic>
#include <cstddef>
#include <optional>

template <std::size_t Capacity>
class SpscCommandQueue {
  static_assert(Capacity > 0, "SpscCommandQueue capacity must be positive");

 public:
  bool push(const DspCommand& command) {
    const std::size_t head = head_.load(std::memory_order_relaxed);
    const std::size_t tail = tail_.load(std::memory_order_acquire);
    if (head - tail >= Capacity) {
      return false;
    }

    commands_[head % Capacity] = command;
    head_.store(head + 1, std::memory_order_release);
    return true;
  }

  std::optional<DspCommand> pop() {
    const std::size_t tail = tail_.load(std::memory_order_relaxed);
    const std::size_t head = head_.load(std::memory_order_acquire);
    if (tail == head) {
      return std::nullopt;
    }

    const DspCommand command = commands_[tail % Capacity];
    tail_.store(tail + 1, std::memory_order_release);
    return command;
  }

  bool empty() const {
    return tail_.load(std::memory_order_relaxed) ==
           head_.load(std::memory_order_acquire);
  }

 private:
  std::array<DspCommand, Capacity> commands_{};
  std::atomic<std::size_t> head_{0};
  std::atomic<std::size_t> tail_{0};
};
