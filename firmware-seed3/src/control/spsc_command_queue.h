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
    return push_batch(&command, 1);
  }

  template <std::size_t BatchSize>
  bool push_batch(const std::array<DspCommand, BatchSize>& commands) {
    static_assert(BatchSize <= Capacity,
                  "SpscCommandQueue batch must fit in the queue");
    return push_batch(commands.data(), BatchSize);
  }

  bool push_batch(const DspCommand* commands, std::size_t count) {
    if (count == 0) {
      return true;
    }
    if (commands == nullptr || count > Capacity) {
      return false;
    }

    const std::size_t head = head_.load(std::memory_order_relaxed);
    const std::size_t tail = tail_.load(std::memory_order_acquire);
    if (head - tail > Capacity - count) {
      return false;
    }

    for (std::size_t i = 0; i < count; ++i) {
      commands_[(head + i) % Capacity] = commands[i];
    }
    head_.store(head + count, std::memory_order_release);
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

  std::size_t available() const {
    const std::size_t head = head_.load(std::memory_order_acquire);
    const std::size_t tail = tail_.load(std::memory_order_acquire);
    return Capacity - (head - tail);
  }

 private:
  std::array<DspCommand, Capacity> commands_{};
  std::atomic<std::size_t> head_{0};
  std::atomic<std::size_t> tail_{0};
};
