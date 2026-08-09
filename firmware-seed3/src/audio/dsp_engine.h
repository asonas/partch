#pragma once

#include "../control/dsp_command.h"
#include "../control/spsc_command_queue.h"

#include <cmath>
#include <cstddef>
#include <cstdint>

enum class Waveform : uint8_t { Sine = 0, Saw = 1, Square = 2, Triangle = 3 };

struct DspState {
  static constexpr uint16_t kOscillatorNodeId = 1;

  float frequency_hz = 440.0f;
  Waveform waveform = Waveform::Sine;
  bool output_enabled = false;

  bool apply(const DspCommand& command) {
    if (command.type != DspCommandType::SetParameter ||
        command.node_id != kOscillatorNodeId) {
      return false;
    }

    switch (command.parameter) {
      case DspParameter::Frequency:
        if (!std::isfinite(command.value) || command.value <= 0.0f) {
          return false;
        }
        frequency_hz = command.value;
        return true;

      case DspParameter::Waveform:
        if (!std::isfinite(command.value) || command.value < 0.0f ||
            command.value > 3.0f || std::floor(command.value) != command.value) {
          return false;
        }
        waveform =
            static_cast<Waveform>(static_cast<uint8_t>(command.value));
        return true;

      case DspParameter::OutputEnabled:
        if (command.value != 0.0f && command.value != 1.0f) {
          return false;
        }
        output_enabled = command.value == 1.0f;
        return true;
    }

    return false;
  }
};

class DspEngine {
 public:
  static constexpr std::size_t kCommandQueueCapacity = 64;

  DspEngine(SpscCommandQueue<kCommandQueueCapacity>& command_queue,
            float sample_rate);

  void drain_commands();
  void process(float** output, std::size_t frames);

  const DspState& state() const { return state_; }
  uint32_t rejected_command_count() const { return rejected_command_count_; }

 private:
  SpscCommandQueue<kCommandQueueCapacity>& command_queue_;
  DspState state_;
  float sample_rate_;
  uint32_t rejected_command_count_ = 0;
};
