#include "daisy_seed.h"
#include "audio/dsp_engine.h"
#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"

#include <array>

using daisy::AudioHandle;
using daisy::DaisySeed;

namespace {
DaisySeed hardware;
SpscCommandQueue<DspEngine::kCommandQueueCapacity> command_queue;
DspEngine dsp_engine(command_queue, 48000.0f);

void AudioCallback(AudioHandle::InputBuffer,
                   AudioHandle::OutputBuffer output,
                   size_t size) {
  dsp_engine.process(output, size);
}
}

int main() {
  hardware.Configure();
  hardware.Init();
  hardware.SetAudioSampleRate(daisy::SaiHandle::Config::SampleRate::SAI_48KHZ);
  hardware.SetAudioBlockSize(32);

  command_queue.push({DspCommandType::SetParameter,
                      DspState::kOscillatorNodeId,
                      DspParameter::OutputEnabled,
                      1.0f});

  hardware.StartAudio(AudioCallback);

#if defined(PARTCH_SEED3_SELF_TEST)
  const std::array<DspCommand, 3> self_test_commands = {
      DspCommand{DspCommandType::SetParameter, DspState::kOscillatorNodeId,
                 DspParameter::OutputEnabled, 1.0f},
      DspCommand{DspCommandType::SetParameter, DspState::kOscillatorNodeId,
                 DspParameter::Frequency, 880.0f},
      DspCommand{DspCommandType::SetParameter, DspState::kOscillatorNodeId,
                 DspParameter::Waveform, static_cast<float>(Waveform::Saw)},
  };
  const uint32_t self_test_start = daisy::System::GetNow();
  bool self_test_enqueued = false;
#endif

  while (true) {
#if defined(PARTCH_SEED3_SELF_TEST)
    if (!self_test_enqueued &&
        daisy::System::GetNow() - self_test_start >= 5000) {
      self_test_enqueued = command_queue.push_batch(self_test_commands);
    }
#endif
  }
}
