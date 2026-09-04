#pragma once

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>

template <std::size_t Capacity>
class SpscByteQueue {
  static_assert(Capacity > 0, "SpscByteQueue capacity must be positive");

 public:
  std::size_t push(const std::uint8_t* bytes, std::size_t count) {
    if (bytes == nullptr || count == 0) return 0;

    const std::size_t head = head_.load(std::memory_order_relaxed);
    const std::size_t tail = tail_.load(std::memory_order_acquire);
    const std::size_t available = Capacity - (head - tail);
    const std::size_t accepted = count < available ? count : available;
    for (std::size_t index = 0; index < accepted; ++index) {
      bytes_[(head + index) % Capacity] = bytes[index];
    }
    head_.store(head + accepted, std::memory_order_release);
    dropped_bytes_.fetch_add(count - accepted, std::memory_order_relaxed);
    return accepted;
  }

  bool pop(std::uint8_t* byte) {
    if (byte == nullptr) return false;

    const std::size_t tail = tail_.load(std::memory_order_relaxed);
    const std::size_t head = head_.load(std::memory_order_acquire);
    if (tail == head) return false;

    *byte = bytes_[tail % Capacity];
    tail_.store(tail + 1, std::memory_order_release);
    return true;
  }

  std::size_t size() const {
    const std::size_t head = head_.load(std::memory_order_acquire);
    const std::size_t tail = tail_.load(std::memory_order_acquire);
    return head - tail;
  }

  std::size_t dropped_bytes() const {
    return dropped_bytes_.load(std::memory_order_relaxed);
  }

 private:
  std::array<std::uint8_t, Capacity> bytes_{};
  std::atomic<std::size_t> head_{0};
  std::atomic<std::size_t> tail_{0};
  std::atomic<std::size_t> dropped_bytes_{0};
};
