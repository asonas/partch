#pragma once

#include "link/link_protocol.h"

#include <array>
#include <cstddef>
#include <cstdint>

namespace partch::input {

class PotInput {
 public:
  static constexpr std::size_t kChannelCount = 4;
  static constexpr std::uint16_t kRawMaximum = 4095;
  static constexpr std::uint16_t kDeadbandLsb = 2;
  static constexpr std::uint32_t kMinimumScanIntervalMs = 1;

  using EventCallback = void (*)(void*, const link::PotEventPayload&);

  explicit PotInput(EventCallback callback = nullptr, void* context = nullptr)
      : callback_(callback), context_(context) {}

  void set_callback(EventCallback callback, void* context) {
    callback_ = callback;
    context_ = context;
  }

  // Returns the number of events emitted. The caller supplies values from the
  // ADC control loop; audio processing never reads the ADC directly.
  std::size_t scan(const std::uint16_t* raw_values,
                   std::uint32_t now_ms);
  std::size_t sample(std::size_t index, std::uint16_t raw,
                     std::uint32_t sample_counter);
  std::size_t snapshot();

  std::uint16_t normalized(std::size_t index) const {
    return index < kChannelCount ? normalized_[index] : 0;
  }
  std::uint16_t raw(std::size_t index) const {
    return index < kChannelCount ? raw_[index] : 0;
  }
  bool has_sample(std::size_t index) const {
    return index < kChannelCount && initialized_[index];
  }
  std::uint32_t sample_counter() const { return sample_counter_; }

 private:
  static std::uint16_t normalize(std::uint16_t raw);
  std::size_t emit(std::size_t index, std::uint32_t sample_counter);

  EventCallback callback_ = nullptr;
  void* context_ = nullptr;
  std::array<std::uint16_t, kChannelCount> raw_{};
  std::array<std::uint16_t, kChannelCount> reported_raw_{};
  std::array<std::uint16_t, kChannelCount> normalized_{};
  std::array<bool, kChannelCount> initialized_{};
  bool has_scanned_ = false;
  std::uint32_t last_scan_ms_ = 0;
  std::uint32_t sample_counter_ = 0;
};

}  // namespace partch::input
