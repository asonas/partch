#pragma once

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>

namespace partch::chord {

struct NoteCommand {
  bool on = false;
  std::uint8_t note = 0;
  std::uint8_t velocity = 0;
};

// メインループ（書き込み側1つ）からオーディオコールバック（読み出し側1つ）へノート操作を渡す。
template <std::size_t Capacity>
class NoteQueue {
  static_assert((Capacity & (Capacity - 1)) == 0, "Capacity must be a power of two");

 public:
  bool push(const NoteCommand& command) {
    const std::size_t head = head_.load(std::memory_order_relaxed);
    const std::size_t tail = tail_.load(std::memory_order_acquire);
    if (head - tail >= Capacity) return false;
    buffer_[head & (Capacity - 1)] = command;
    head_.store(head + 1, std::memory_order_release);
    return true;
  }

  bool pop(NoteCommand& command) {
    const std::size_t tail = tail_.load(std::memory_order_relaxed);
    const std::size_t head = head_.load(std::memory_order_acquire);
    if (tail == head) return false;
    command = buffer_[tail & (Capacity - 1)];
    tail_.store(tail + 1, std::memory_order_release);
    return true;
  }

 private:
  std::array<NoteCommand, Capacity> buffer_{};
  std::atomic<std::size_t> head_{0};
  std::atomic<std::size_t> tail_{0};
};

}  // namespace partch::chord
