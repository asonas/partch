#include "daisy_seed.h"
#include "audio/dsp_engine.h"
#include "audio/sram_text.h"
#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"
#include "link/link_protocol.h"
#include "runtime/control_transaction.h"
#include "runtime/mrubyc_runtime.h"

#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>

using daisy::AudioHandle;
using daisy::DaisySeed;

extern "C" {
extern std::uint8_t _sisram_text[];
extern std::uint8_t _ssram_text[];
extern std::uint8_t _esram_text[];
}

namespace {
constexpr std::uint32_t kAudioBlockDeadlineUs =
    static_cast<std::uint32_t>(
        (partch::audio::GraphEngine::kBlockSize * 1000000u + 48000u - 1u) /
        48000u);

DaisySeed hardware;
SpscCommandQueue<DspEngine::kCommandQueueCapacity> command_queue;
DspEngine dsp_engine(command_queue, 48000.0f);
ControlTransaction ruby_transaction;
MrubycRuntime ruby_runtime(ruby_transaction);

// LinkSession invokes this boundary from the control/main context after its
// complete Graph IR has passed frame, CRC, and graph validation. It never runs
// from AudioCallback, so preparing a workspace cannot race the active plan.
[[maybe_unused]] bool graph_ready_for_audio(
    void* context, const partch::graph::GraphView& view, const std::uint8_t*,
    std::size_t, partch::link::GraphMode) {
  return static_cast<DspEngine*>(context)->prepare_graph(view);
}

PARTCH_SRAM_TEXT std::uint32_t audio_callback_clock(void*) {
  return daisy::System::GetUs();
}

PARTCH_SRAM_TEXT void AudioCallback(
    AudioHandle::InputBuffer,
    AudioHandle::OutputBuffer output,
    size_t size) {
  dsp_engine.process(output, size);
}

void CopySramText() {
  const std::size_t bytes = static_cast<std::size_t>(_esram_text - _ssram_text);
  std::memcpy(_ssram_text, _sisram_text, bytes);

  // System::Init enables both caches before the code is copied. Make the
  // copied instructions visible to the instruction fetch unit on Cortex-M7.
  constexpr std::uintptr_t kCacheLineSize = 32U;
  const std::uintptr_t start =
      reinterpret_cast<std::uintptr_t>(_ssram_text) & ~(kCacheLineSize - 1U);
  const std::uintptr_t end =
      (reinterpret_cast<std::uintptr_t>(_esram_text) + kCacheLineSize - 1U) &
      ~(kCacheLineSize - 1U);
  const auto cache_size = static_cast<int32_t>(end - start);
  SCB_CleanInvalidateDCache_by_Addr(
      reinterpret_cast<volatile void*>(start), cache_size);
  SCB_InvalidateICache_by_Addr(reinterpret_cast<volatile void*>(start),
                                cache_size);
  __DSB();
  __ISB();
}
}

int main() {
  hardware.Configure();
  hardware.Init();
  ruby_runtime.initialize();
  ruby_runtime.discard();
  hardware.SetAudioSampleRate(daisy::SaiHandle::Config::SampleRate::SAI_48KHZ);
  hardware.SetAudioBlockSize(32);
  dsp_engine.set_callback_clock(audio_callback_clock, nullptr,
                                kAudioBlockDeadlineUs);

  command_queue.push({DspCommandType::SetParameter,
                      DspState::kOscillatorNodeId,
                      DspParameter::OutputEnabled,
                      1.0f});

  CopySramText();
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
