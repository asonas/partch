#include "daisy_seed.h"
#include "audio/dsp_engine.h"
#include "audio/link_audio_bridge.h"
#include "audio/sram_text.h"
#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"
#include "link/link_frame.h"
#include "link/link_protocol.h"
#include "link/link_session.h"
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
constexpr std::uint32_t kXiaoLinkBaud = 1000000u;

DaisySeed hardware;
SpscCommandQueue<DspEngine::kCommandQueueCapacity> command_queue;
DspEngine dsp_engine(command_queue, 48000.0f);
partch::audio::LinkAudioBridge link_audio_bridge(dsp_engine);
alignas(4) std::uint8_t xiao_link_payload[partch::link::kMaxFramePayloadBytes];
ControlTransaction ruby_transaction;
MrubycRuntime ruby_runtime(ruby_transaction);

int write_xiao_link(void* context, const void* data, std::size_t size) {
  auto& uart = *static_cast<daisy::UartHandler*>(context);
  auto* bytes = const_cast<std::uint8_t*>(
      static_cast<const std::uint8_t*>(data));
  return uart.BlockingTransmit(bytes, size, 10) ==
                 daisy::UartHandler::Result::OK
             ? static_cast<int>(size)
             : 0;
}

PARTCH_SRAM_TEXT std::uint32_t audio_callback_clock(void*) {
  return DWT->CYCCNT;
}

void initialize_audio_callback_clock() {
  CoreDebug->DEMCR |= CoreDebug_DEMCR_TRCENA_Msk;
  DWT->CYCCNT = 0;
  DWT->CTRL |= DWT_CTRL_CYCCNTENA_Msk;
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
  initialize_audio_callback_clock();
  const std::uint32_t audio_block_deadline_cycles =
      (SystemCoreClock / 48000u) *
      static_cast<std::uint32_t>(partch::audio::GraphEngine::kBlockSize);
  dsp_engine.set_callback_clock(audio_callback_clock, nullptr,
                                audio_block_deadline_cycles);

  daisy::UartHandler xiao_uart;
  daisy::UartHandler::Config xiao_uart_config;
  xiao_uart_config.periph =
      daisy::UartHandler::Config::Peripheral::USART_3;
  xiao_uart_config.mode = daisy::UartHandler::Config::Mode::TX_RX;
  xiao_uart_config.pin_config.tx = daisy::seed::D2;
  xiao_uart_config.pin_config.rx = daisy::seed::D1;
  xiao_uart_config.baudrate = kXiaoLinkBaud;
  const bool xiao_uart_ready =
      xiao_uart.Init(xiao_uart_config) == daisy::UartHandler::Result::OK;
  partch::link::FrameDecoder xiao_frame_decoder(
      xiao_link_payload, sizeof(xiao_link_payload));
  partch::link::LinkSession xiao_link(
      write_xiao_link, &xiao_uart, partch::audio::LinkAudioBridge::graph_ready,
      &link_audio_bridge);
  xiao_link.set_event_callbacks(
      partch::audio::LinkAudioBridge::param, &link_audio_bridge,
      partch::audio::LinkAudioBridge::note, &link_audio_bridge,
      partch::audio::LinkAudioBridge::pot, &link_audio_bridge,
      partch::audio::LinkAudioBridge::midi, &link_audio_bridge);
  const auto graph_metrics = dsp_engine.graph_metrics();
  xiao_link.set_graph_metadata(graph_metrics.active_generation,
                               graph_metrics.active_crc32, 0, 0);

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
    if (xiao_uart_ready) {
      std::uint8_t byte = 0;
      while (xiao_uart.BlockingReceive(&byte, 1, 0) ==
             daisy::UartHandler::Result::OK) {
        const partch::link::PushResult result =
            xiao_frame_decoder.push(&byte, 1);
        if (result.status == partch::link::FrameDecodeStatus::FrameReady) {
          xiao_link.handle(result.frame, daisy::System::GetNow());
        } else if (result.status != partch::link::FrameDecodeStatus::NeedMore) {
          xiao_link.handle_decode_error(result.status);
        }
      }
      xiao_link.poll(daisy::System::GetNow());
    }
#if defined(PARTCH_SEED3_SELF_TEST)
    if (!self_test_enqueued &&
        daisy::System::GetNow() - self_test_start >= 5000) {
      self_test_enqueued = command_queue.push_batch(self_test_commands);
    }
#endif
  }
}
