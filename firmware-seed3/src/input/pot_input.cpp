#include "input/pot_input.h"

#include <cstdlib>

namespace partch::input {

std::uint16_t PotInput::normalize(std::uint16_t raw) {
  if (raw > kRawMaximum) raw = kRawMaximum;
  const std::uint32_t scaled =
      static_cast<std::uint32_t>(raw) * 65535u + kRawMaximum / 2u;
  return static_cast<std::uint16_t>(scaled / kRawMaximum);
}

std::size_t PotInput::emit(std::size_t index,
                           std::uint32_t sample_counter) {
  if (callback_ == nullptr) return 0;
  callback_(context_, {static_cast<std::uint8_t>(index), normalized_[index],
                       sample_counter});
  return 1;
}

std::size_t PotInput::sample(std::size_t index, std::uint16_t raw_value,
                             std::uint32_t sample_counter) {
  if (index >= kChannelCount) return 0;
  if (raw_value > kRawMaximum) raw_value = kRawMaximum;

  const bool first_sample = !initialized_[index];
  const std::uint16_t previous = reported_raw_[index];
  raw_[index] = raw_value;
  normalized_[index] = normalize(raw_value);
  initialized_[index] = true;
  sample_counter_ = sample_counter;

  const std::uint16_t difference = static_cast<std::uint16_t>(
      std::abs(static_cast<int>(raw_value) - static_cast<int>(previous)));
  if (!first_sample && difference < kDeadbandLsb) return 0;
  reported_raw_[index] = raw_value;
  return emit(index, sample_counter);
}

std::size_t PotInput::scan(const std::uint16_t* raw_values,
                           std::uint32_t now_ms) {
  if (raw_values == nullptr) return 0;
  if (has_scanned_ &&
      static_cast<std::uint32_t>(now_ms - last_scan_ms_) <
          kMinimumScanIntervalMs) {
    return 0;
  }
  has_scanned_ = true;
  last_scan_ms_ = now_ms;
  const std::uint32_t counter = ++sample_counter_;
  std::size_t emitted = 0;
  for (std::size_t index = 0; index < kChannelCount; ++index) {
    emitted += sample(index, raw_values[index], counter);
  }
  return emitted;
}

std::size_t PotInput::snapshot() {
  std::size_t emitted = 0;
  for (std::size_t index = 0; index < kChannelCount; ++index) {
    emitted += emit(index, sample_counter_);
  }
  return emitted;
}

}  // namespace partch::input
