#pragma once

#include <cstdint>

namespace partch::audio {

class SramOscillator {
 public:
  enum Waveform : std::uint8_t { Sine, Saw, Square, Triangle };

  void initialize(float sample_rate) {
    sample_rate_reciprocal_ = sample_rate > 0.0f ? 1.0f / sample_rate : 0.0f;
    phase_ = 0.0f;
    set_frequency(100.0f);
    waveform_ = Sine;
  }

  void set_frequency(float frequency) {
    phase_increment_ = frequency * sample_rate_reciprocal_;
  }

  void set_waveform(std::uint8_t waveform) {
    waveform_ = waveform <= Triangle ? waveform : Sine;
  }

  float process() {
    float output = 0.0f;
    switch (waveform_) {
      case Sine: {
        const float x = phase_ < 0.5f ? phase_ * 4.0f
                                      : phase_ * 4.0f - 4.0f;
        const float absolute = x < 0.0f ? -x : x;
        output = x * (2.0f - absolute);
        break;
      }
      case Saw:
        output = 1.0f - 2.0f * phase_;
        break;
      case Square:
        output = phase_ < 0.5f ? 1.0f : -1.0f;
        break;
      case Triangle: {
        const float x = -1.0f + 2.0f * phase_;
        const float absolute = x < 0.0f ? -x : x;
        output = 2.0f * (absolute - 0.5f);
        break;
      }
    }
    phase_ += phase_increment_;
    if (phase_ >= 1.0f) phase_ -= 1.0f;
    return output * 0.5f;
  }

 private:
  float sample_rate_reciprocal_ = 0.0f;
  float phase_ = 0.0f;
  float phase_increment_ = 0.0f;
  std::uint8_t waveform_ = Sine;
};

class SramAdsr {
 public:
  void initialize(float sample_rate) {
    sample_rate_ = sample_rate > 0.0f ? sample_rate : 48000.0f;
    level_ = 0.0f;
    release_decrement_ = 0.0f;
    gate_ = false;
    stage_ = Stage::Idle;
  }

  float process(bool gate, float attack_seconds, float decay_seconds,
                float sustain, float release_seconds) {
    if (gate && !gate_) stage_ = Stage::Attack;
    if (!gate && gate_) {
      stage_ = Stage::Release;
      release_decrement_ = release_seconds > 0.0f
                               ? level_ / (release_seconds * sample_rate_)
                               : level_;
    }
    gate_ = gate;

    switch (stage_) {
      case Stage::Idle:
        level_ = 0.0f;
        break;
      case Stage::Attack:
        if (attack_seconds <= 0.0f) {
          level_ = 1.0f;
          stage_ = Stage::Decay;
        } else {
          level_ += 1.0f / (attack_seconds * sample_rate_);
          if (level_ >= 1.0f) {
            level_ = 1.0f;
            stage_ = Stage::Decay;
          }
        }
        break;
      case Stage::Decay:
        if (decay_seconds <= 0.0f) {
          level_ = sustain;
          stage_ = Stage::Sustain;
        } else {
          level_ -= (1.0f - sustain) / (decay_seconds * sample_rate_);
          if (level_ <= sustain) {
            level_ = sustain;
            stage_ = Stage::Sustain;
          }
        }
        break;
      case Stage::Sustain:
        level_ = sustain;
        break;
      case Stage::Release:
        level_ -= release_decrement_;
        if (release_seconds <= 0.0f || level_ <= 0.0f) {
          level_ = 0.0f;
          stage_ = Stage::Idle;
        }
        break;
    }
    return level_;
  }

 private:
  enum class Stage : std::uint8_t { Idle, Attack, Decay, Sustain, Release };

  float sample_rate_ = 48000.0f;
  float level_ = 0.0f;
  float release_decrement_ = 0.0f;
  bool gate_ = false;
  Stage stage_ = Stage::Idle;
};

class SramOnePole {
 public:
  void initialize() {
    coefficient_ = 0.0f;
    state_ = 0.0f;
  }

  void set_frequency(float normalized_frequency) {
    const float limited = normalized_frequency < 0.497f
                              ? normalized_frequency
                              : 0.497f;
    const float x = 6.28318530718f * limited;
    coefficient_ = x / (1.0f + x);
  }

  float process(float input) {
    state_ += coefficient_ * (input - state_);
    return state_;
  }

 private:
  float coefficient_ = 0.0f;
  float state_ = 0.0f;
};

}  // namespace partch::audio
