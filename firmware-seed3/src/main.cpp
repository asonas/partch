#include "daisy_seed.h"
#include "audio/dsp_engine.h"
#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"
#include "platform/usb_console.h"
#include "runtime/picoruby_runtime.h"

#include <array>
#include <cstring>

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

  UsbConsole console;
  console.init(hardware.usb_handle);
  PicoRubyRuntime runtime;
  if (!runtime.init()) {
    const EvalResult startup_error = runtime.eval("nil", 3);
    if (startup_error.error_class != nullptr) {
      console.write(startup_error.error_class,
                    std::strlen(startup_error.error_class));
      console.write(": ", 2);
      console.write(startup_error.error_message,
                    std::strlen(startup_error.error_message));
      console.write("\r\n", 2);
    }
  }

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
    const char* line = nullptr;
    std::size_t bytes = 0;
    const bool has_line = console.poll_line(&line, &bytes);
    if (has_line) {
      const EvalResult result = runtime.eval(line, bytes);
      if (result.success) {
        console.write("=> ", 3);
        console.write(result.value_text, std::strlen(result.value_text));
        console.write("\r\n", 2);
      } else {
        if (result.incomplete) {
          console.write("... ", 4);
        }
        console.write(result.error_class, std::strlen(result.error_class));
        console.write(": ", 2);
        console.write(result.error_message,
                      std::strlen(result.error_message));
        console.write("\r\n", 2);
      }
    }
#if defined(PARTCH_SEED3_SELF_TEST)
    if (!self_test_enqueued &&
        daisy::System::GetNow() - self_test_start >= 5000) {
        self_test_enqueued = command_queue.push_batch(self_test_commands);
    }
#endif
    if (!has_line) {
      daisy::System::DelayUs(1000);
    }
  }
}
