#pragma once

#include <cstdint>

class ParameterSmoother {
 public:
  void reset(float value) {
    current_ = value;
    target_ = value;
    increment_ = 0.0f;
    remaining_samples_ = 0;
  }

  void set_target(float target, std::uint32_t ramp_samples) {
    target_ = target;
    if (ramp_samples == 0) {
      current_ = target;
      increment_ = 0.0f;
      remaining_samples_ = 0;
      return;
    }

    increment_ = (target_ - current_) / static_cast<float>(ramp_samples);
    remaining_samples_ = ramp_samples;
  }

  float next() {
    if (remaining_samples_ == 0) return current_;
    current_ += increment_;
    --remaining_samples_;
    if (remaining_samples_ == 0) current_ = target_;
    return current_;
  }

  float current() const { return current_; }
  float target() const { return target_; }
  std::uint32_t remaining_samples() const { return remaining_samples_; }

 private:
  float current_ = 0.0f;
  float target_ = 0.0f;
  float increment_ = 0.0f;
  std::uint32_t remaining_samples_ = 0;
};
