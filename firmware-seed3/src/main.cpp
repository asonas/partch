#include "daisy_seed.h"
#include "audio/dsp_engine.h"
#include "audio/link_audio_bridge.h"
#include "audio/sram_text.h"
#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"
#include "link/link_frame.h"
#include "link/link_protocol.h"
#include "link/link_session.h"
#include "graph/graph_ir.h"
#include "input/input_router.h"
#include "input/midi_input.h"
#include "input/pot_input.h"
#include "platform/qspi_bytecode_device.h"
#include "storage/graph_boot.h"
#include "storage/graph_store.h"
#include "runtime/control_transaction.h"
#include "runtime/mrubyc_runtime.h"
#include "status/status_indicator.h"

#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>

#include "platform/qspi_bytecode_device.cpp"
#include "input/pot_input.cpp"
#include "input/midi_input.cpp"
#include "input/input_router.cpp"
#include "status/status_indicator.cpp"
#include "storage/graph_boot.cpp"
#include "storage/graph_store.cpp"

using daisy::AudioHandle;
using daisy::DaisySeed;

extern "C" {
extern std::uint8_t _sisram_text[];
extern std::uint8_t _ssram_text[];
extern std::uint8_t _esram_text[];
}

namespace {
constexpr std::uint32_t kXiaoLinkBaud = 1000000u;
constexpr std::uint32_t kQspiMemoryMappedBase = 0x90000000u;
constexpr std::size_t kQspiCapacityBytes =
    partch::platform::kQspiCapacityBytes;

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

struct InputLinkContext {
  partch::link::LinkSession* link = nullptr;
  DspEngine* dsp = nullptr;
  std::uint32_t now_ms = 0;
};

bool send_pot_to_xiao(void* context,
                      const partch::link::PotEventPayload& value) {
  auto& link_context = *static_cast<InputLinkContext*>(context);
  if (link_context.link == nullptr) return false;
  std::array<std::uint8_t, partch::link::kPotEventPayloadBytes> payload{};
  if (!partch::link::encode_pot_event(value, payload.data(), payload.size())) {
    return false;
  }
  return link_context.link->send(partch::link::MessageType::PotEvent,
                                 payload.data(), payload.size(),
                                 link_context.now_ms);
}

bool send_note_to_xiao(void* context,
                       const partch::link::NoteEventPayload& value) {
  auto& link_context = *static_cast<InputLinkContext*>(context);
  if (link_context.link == nullptr) return false;
  std::array<std::uint8_t, partch::link::kNoteEventPayloadBytes> payload{};
  if (!partch::link::encode_note_event(value, payload.data(), payload.size())) {
    return false;
  }
  return link_context.link->send(partch::link::MessageType::NoteEvent,
                                 payload.data(), payload.size(),
                                 link_context.now_ms);
}

bool send_midi_to_xiao(void* context,
                       const partch::link::MidiEventPayload& value) {
  auto& link_context = *static_cast<InputLinkContext*>(context);
  if (link_context.link == nullptr) return false;
  std::array<std::uint8_t, partch::link::kMidiEventPayloadBytes> payload{};
  if (!partch::link::encode_midi_event(value, payload.data(), payload.size())) {
    return false;
  }
  return link_context.link->send(partch::link::MessageType::MidiEvent,
                                 payload.data(), payload.size(),
                                 link_context.now_ms);
}

bool apply_offline_parameter(
    void* context, const partch::audio::GraphParameterUpdate& value) {
  auto& link_context = *static_cast<InputLinkContext*>(context);
  return link_context.dsp != nullptr &&
         link_context.dsp->enqueue_parameter(value);
}

void write_status_led(void* context, bool value) {
  static_cast<daisy::GPIO*>(context)->Write(value);
}

struct QspiBackendContext {
  DaisySeed* hardware = nullptr;
};

struct GraphBootContext {
  DspEngine* dsp = nullptr;
  partch::input::InputRouter* router = nullptr;
};

PARTCH_SRAM_TEXT bool read_mapped_qspi(void* context, std::uint32_t offset,
                                       std::uint8_t* destination,
                                       std::size_t size) {
  auto& backend = *static_cast<QspiBackendContext*>(context);
  if (backend.hardware == nullptr || destination == nullptr || size == 0 ||
      offset >= kQspiCapacityBytes || size > kQspiCapacityBytes - offset) {
    return false;
  }

  const volatile std::uint8_t* source = reinterpret_cast<
      const volatile std::uint8_t*>(kQspiMemoryMappedBase + offset);
  for (std::size_t index = 0; index < size; ++index) {
    destination[index] = source[index];
  }
  return true;
}

PARTCH_SRAM_TEXT bool write_mapped_qspi(void* context, std::uint32_t offset,
                                       const std::uint8_t* source,
                                       std::size_t size) {
  auto& backend = *static_cast<QspiBackendContext*>(context);
  if (backend.hardware == nullptr || source == nullptr || size == 0 ||
      size > UINT32_MAX) {
    return false;
  }
  return backend.hardware->qspi.Write(
             offset, static_cast<std::uint32_t>(size),
             const_cast<std::uint8_t*>(source)) == daisy::QSPIHandle::OK;
}

PARTCH_SRAM_TEXT bool erase_mapped_qspi(void* context, std::uint32_t offset,
                                       std::size_t size) {
  auto& backend = *static_cast<QspiBackendContext*>(context);
  if (backend.hardware == nullptr || size == 0 || size > UINT32_MAX ||
      static_cast<std::uint64_t>(offset) + size > UINT32_MAX) {
    return false;
  }
  return backend.hardware->qspi.Erase(
             offset, offset + static_cast<std::uint32_t>(size)) ==
         daisy::QSPIHandle::OK;
}

bool prepare_boot_graph(void* context,
                        const partch::graph::GraphDefinition& definition) {
  auto& boot_context = *static_cast<GraphBootContext*>(context);
  if (boot_context.dsp == nullptr ||
      !boot_context.dsp->prepare_graph(definition)) {
    return false;
  }
  if (boot_context.router != nullptr) {
    boot_context.router->set_bindings(definition.bindings.data(),
                                      definition.binding_count);
  }
  return true;
}

partch::status::StatusState status_for_graph_boot(
    partch::storage::GraphBootStatus status) {
  switch (status) {
    case partch::storage::GraphBootStatus::Loaded:
      return partch::status::StatusState::RunningXiaoOffline;
    case partch::storage::GraphBootStatus::NoValidSlot:
      return partch::status::StatusState::NoValidGraph;
    case partch::storage::GraphBootStatus::StorageError:
      return partch::status::StatusState::StorageError;
    case partch::storage::GraphBootStatus::EvaluationError:
      return partch::status::StatusState::GraphError;
  }
  return partch::status::StatusState::GraphError;
}

struct InputGraphContext {
  partch::audio::LinkAudioBridge* audio = nullptr;
  partch::input::InputRouter* router = nullptr;
};

bool graph_ready_with_input_bindings(
    void* context, const partch::graph::GraphView& view,
    const std::uint8_t* bytes, std::size_t size, partch::link::GraphMode mode) {
  auto& graph_context = *static_cast<InputGraphContext*>(context);
  const auto validated = partch::graph::validate_graph(view);
  if (validated.status != partch::graph::GraphValidationStatus::Ok ||
      graph_context.audio == nullptr || graph_context.router == nullptr ||
      !partch::audio::LinkAudioBridge::graph_ready(
          graph_context.audio, view, bytes, size, mode)) {
    return false;
  }
  graph_context.router->set_bindings(validated.definition.bindings.data(),
                                     validated.definition.binding_count);
  return true;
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
  daisy::GPIO status_led;
  status_led.Init(daisy::seed::D0, daisy::GPIO::Mode::OUTPUT);
  status_led.Write(false);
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

  std::array<daisy::AdcChannelConfig,
             partch::input::PotInput::kChannelCount>
      pot_adc_config{};
  pot_adc_config[0].InitSingle(daisy::seed::A0);
  pot_adc_config[1].InitSingle(daisy::seed::A1);
  pot_adc_config[2].InitSingle(daisy::seed::A2);
  pot_adc_config[3].InitSingle(daisy::seed::A3);
  hardware.adc.Init(pot_adc_config.data(), pot_adc_config.size(),
                    daisy::AdcHandle::OVS_32);
  hardware.adc.Start();

  daisy::UartHandler midi_uart;
  daisy::UartHandler::Config midi_uart_config;
  midi_uart_config.periph =
      daisy::UartHandler::Config::Peripheral::USART_1;
  midi_uart_config.mode = daisy::UartHandler::Config::Mode::RX;
  midi_uart_config.pin_config.rx = daisy::seed::D14;
  midi_uart_config.baudrate = 31250;
  const bool midi_uart_ready =
      midi_uart.Init(midi_uart_config) == daisy::UartHandler::Result::OK;

  partch::status::StatusIndicator status_indicator(write_status_led, &status_led);
  status_indicator.set_state(partch::status::StatusState::Booting,
                             daisy::System::GetNow());
  partch::status::StatusState displayed_status = status_indicator.state();

  InputLinkContext input_link_context{nullptr, &dsp_engine, 0};
  partch::input::PotInput pot_input;
  partch::input::MidiInput midi_input;
  const partch::input::InputRouter::Sinks input_sinks{
      send_pot_to_xiao, send_note_to_xiao, send_midi_to_xiao,
      apply_offline_parameter};
  partch::input::InputRouter input_router(pot_input, midi_input, input_sinks,
                                          &input_link_context);
  InputGraphContext input_graph_context{&link_audio_bridge, &input_router};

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
      write_xiao_link, &xiao_uart, graph_ready_with_input_bindings,
      &input_graph_context);
  input_link_context.link = &xiao_link;
  xiao_link.set_event_callbacks(
      partch::audio::LinkAudioBridge::param, &link_audio_bridge,
      partch::audio::LinkAudioBridge::note, &link_audio_bridge,
      partch::audio::LinkAudioBridge::pot, &link_audio_bridge,
      partch::audio::LinkAudioBridge::midi, &link_audio_bridge);
  // BOOT_QSPI leaves the application executing from the Daisy bootloader's
  // memory-mapped window. Keep boot read-only; indirect QSPI writes belong to
  // the later install/maintenance lifecycle and are intentionally not wired
  // into this task.
  QspiBackendContext qspi_backend_context{&hardware};
  const partch::platform::QspiBackend qspi_backend{
      &qspi_backend_context, kQspiCapacityBytes, read_mapped_qspi,
      write_mapped_qspi, erase_mapped_qspi};
  partch::platform::QspiBytecodeDevice qspi_device(qspi_backend);
  partch::storage::GraphStore graph_store(qspi_device);
  GraphBootContext graph_boot_context{&dsp_engine, &input_router};
  partch::storage::GraphBoot graph_boot(graph_store, prepare_boot_graph,
                                        &graph_boot_context);
  static std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes>
      current_graph{};
  static std::array<std::uint8_t, partch::storage::kMaxStoredGraphBytes>
      previous_graph{};
  partch::storage::GraphBootMetadata graph_boot_metadata{};
  const partch::storage::GraphBootStatus graph_boot_status =
      graph_boot.load(current_graph.data(), current_graph.size(),
                      previous_graph.data(), previous_graph.size(),
                      &graph_boot_metadata);
  const bool graph_boot_has_valid_graph =
      graph_boot_status == partch::storage::GraphBootStatus::Loaded;
  const partch::status::StatusState graph_boot_state =
      status_for_graph_boot(graph_boot_status);
  const std::uint32_t graph_generation =
      graph_boot_has_valid_graph ? graph_boot_metadata.generation : 0;
  const std::uint32_t graph_crc32 =
      graph_boot_has_valid_graph ? graph_boot_metadata.graph_crc32 : 0;
  xiao_link.set_graph_metadata(graph_generation, graph_crc32,
                               graph_generation, graph_crc32);
  status_indicator.set_state(graph_boot_state, daisy::System::GetNow());
  displayed_status = status_indicator.state();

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
    const std::uint32_t now_ms = daisy::System::GetNow();
    input_link_context.now_ms = now_ms;
    if (midi_uart_ready) {
      std::uint8_t byte = 0;
      while (midi_uart.BlockingReceive(&byte, 1, 0) ==
             daisy::UartHandler::Result::OK) {
        input_router.feed_midi(&byte, 1, now_ms);
      }
    }
    std::array<std::uint16_t, partch::input::PotInput::kChannelCount>
        pot_values{};
    for (std::size_t index = 0; index < pot_values.size(); ++index) {
      const std::uint32_t adc_value =
          hardware.adc.Get(static_cast<std::uint8_t>(index));
      pot_values[index] = static_cast<std::uint16_t>((adc_value + 8u) / 16u);
    }
    input_router.set_connected(
        xiao_link.state() == partch::link::LinkState::RunningConnected);
    input_router.poll_pots(pot_values.data(), now_ms);
    input_router.drain();
    partch::status::StatusState next_status = xiao_link.state();
    const auto graph_metrics = dsp_engine.graph_metrics();
    const bool current_graph_active =
        xiao_link.active_generation() != 0 &&
        graph_metrics.active_generation != 0 &&
        graph_metrics.active_generation == xiao_link.active_generation();
    if (next_status == partch::status::StatusState::RunningXiaoOffline &&
        !graph_boot_has_valid_graph && !current_graph_active) {
      next_status = graph_boot_state;
    }
    if (next_status != displayed_status) {
      status_indicator.set_state(next_status, now_ms);
      displayed_status = next_status;
    }
    status_indicator.update(now_ms);
#if defined(PARTCH_SEED3_SELF_TEST)
    if (!self_test_enqueued &&
        daisy::System::GetNow() - self_test_start >= 5000) {
      self_test_enqueued = command_queue.push_batch(self_test_commands);
    }
#endif
  }
}
