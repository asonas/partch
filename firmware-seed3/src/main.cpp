#include "daisy_seed.h"
#include "audio/dsp_engine.h"
#include "audio/link_audio_bridge.h"
#include "audio/sram_text.h"
#include "control/dsp_command.h"
#include "control/spsc_byte_queue.h"
#include "control/spsc_command_queue.h"
#include "graph/graph_ir.h"
#include "input/input_router.h"
#include "input/midi_input.h"
#include "input/pot_input.h"
#include "link/link_frame.h"
#include "link/link_protocol.h"
#include "link/link_session.h"
#include "platform/qspi_graph_storage_device.h"
#include "storage/graph_boot.h"
#include "storage/graph_store.h"
#include "status/status_indicator.h"
#include "status/uart_diagnostic.h"
#include "sys/dma.h"

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>

// These control-plane modules are kept in the application translation unit so
// the libDaisy source list remains small and the host tests can compile them
// independently.
#include "input/pot_input.cpp"
#include "input/midi_input.cpp"
#include "input/input_router.cpp"
#include "status/status_indicator.cpp"

using daisy::AudioHandle;
using daisy::DaisySeed;

namespace {

constexpr std::uint32_t kQspiMemoryMappedBase = 0x90000000u;
#ifndef PARTCH_SEED3_XIAO_LINK_BAUD
#define PARTCH_SEED3_XIAO_LINK_BAUD 115200u
#endif
constexpr std::uint32_t kXiaoLinkBaud =
    static_cast<std::uint32_t>(PARTCH_SEED3_XIAO_LINK_BAUD);
constexpr std::size_t kXiaoRxDmaBufferBytes = 256;
constexpr std::size_t kXiaoRxQueueBytes = 2048;

std::size_t qspi_capacity_for_device(
    daisy::QSPIHandle::Config::Device device) {
  switch (device) {
    case daisy::QSPIHandle::Config::Device::IS25LP064A:
      return partch::platform::kQspiCapacityBytes;
    case daisy::QSPIHandle::Config::Device::IS25LP080D:
      return 0x100000;
    case daisy::QSPIHandle::Config::Device::DEVICE_LAST:
      return 0;
  }
  return 0;
}

DaisySeed hardware;
SpscCommandQueue<DspEngine::kCommandQueueCapacity> command_queue;
DspEngine dsp_engine(command_queue, 48000.0f);
partch::audio::LinkAudioBridge link_audio_bridge(dsp_engine);
alignas(4) std::uint8_t xiao_link_payload[partch::link::kMaxFramePayloadBytes];
alignas(4) std::uint8_t persisted_graph_current[
    partch::storage::kMaxStoredGraphBytes];
alignas(4) std::uint8_t persisted_graph_previous[
    partch::storage::kMaxStoredGraphBytes];
alignas(32) std::uint8_t DMA_BUFFER_MEM_SECTION
    xiao_rx_dma_buffer[kXiaoRxDmaBufferBytes];

using XiaoRxQueue = SpscByteQueue<kXiaoRxQueueBytes>;
XiaoRxQueue xiao_rx_queue;
std::atomic<bool> xiao_rx_dma_error{false};

struct XiaoRxContext {
  XiaoRxQueue* queue = nullptr;
  std::atomic<bool>* dma_error = nullptr;
};

void xiao_uart_rx_callback(std::uint8_t* data, std::size_t size,
                           void* context,
                           daisy::UartHandler::Result result) {
  auto* rx_context = static_cast<XiaoRxContext*>(context);
  if (rx_context == nullptr) return;
  if (result != daisy::UartHandler::Result::OK) {
    if (rx_context->dma_error != nullptr) {
      rx_context->dma_error->store(true, std::memory_order_relaxed);
    }
    return;
  }
  if (rx_context->queue != nullptr) {
    rx_context->queue->push(data, size);
  }
}

XiaoRxContext xiao_rx_context{&xiao_rx_queue, &xiao_rx_dma_error};

struct QspiBackendContext {
  DaisySeed* hardware = nullptr;
};

struct InputLinkContext {
  partch::link::LinkSession* link = nullptr;
  DspEngine* dsp = nullptr;
  std::uint32_t now_ms = 0;
};

struct InputGraphContext {
  partch::audio::LinkAudioBridge* audio = nullptr;
  partch::input::InputRouter* router = nullptr;
  DspEngine* dsp = nullptr;
};

struct GraphPersistenceContext {
  partch::storage::GraphStore* store = nullptr;
};

int write_xiao_link(void* context, const void* data, std::size_t size) {
  auto& uart = *static_cast<daisy::UartHandler*>(context);
  auto* bytes = const_cast<std::uint8_t*>(
      static_cast<const std::uint8_t*>(data));
  return uart.BlockingTransmit(bytes, size, 10) ==
                 daisy::UartHandler::Result::OK
             ? static_cast<int>(size)
             : 0;
}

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

bool prepare_persisted_graph(
    void* context, const partch::graph::GraphDefinition& definition) {
  auto& graph_context = *static_cast<InputGraphContext*>(context);
  if (graph_context.dsp == nullptr || graph_context.router == nullptr ||
      !graph_context.dsp->prepare_graph(definition)) {
    return false;
  }
  graph_context.router->set_bindings(definition.bindings.data(),
                                     definition.binding_count);
  return true;
}

partch::link::GraphPersistResult persist_graph(
    void* context, const std::uint8_t* bytes, std::size_t size,
    std::uint32_t) {
  auto& persistence = *static_cast<GraphPersistenceContext*>(context);
  if (persistence.store == nullptr) {
    return partch::link::GraphPersistResult::StorageError;
  }
  switch (persistence.store->install(bytes, size)) {
    case partch::storage::GraphStoreStatus::Ok:
      return partch::link::GraphPersistResult::Ok;
    case partch::storage::GraphStoreStatus::NoValidSlot:
      return partch::link::GraphPersistResult::NoValidSlot;
    case partch::storage::GraphStoreStatus::StorageError:
      return partch::link::GraphPersistResult::StorageError;
    case partch::storage::GraphStoreStatus::InvalidGraph:
      return partch::link::GraphPersistResult::InvalidGraph;
    case partch::storage::GraphStoreStatus::VerificationError:
      return partch::link::GraphPersistResult::VerificationError;
  }
  return partch::link::GraphPersistResult::StorageError;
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
    std::size_t size) {
  dsp_engine.process(output, size);
}

bool qspi_read(void* context, std::uint32_t offset,
               std::uint8_t* destination, std::size_t size) {
  auto& backend = *static_cast<QspiBackendContext*>(context);
  if (backend.hardware == nullptr || destination == nullptr || size == 0) {
    return false;
  }

  auto* mapped_source = reinterpret_cast<std::uint8_t*>(
      kQspiMemoryMappedBase + offset);
  dsy_dma_invalidate_cache_for_buffer(mapped_source, size);
  const volatile std::uint8_t* source = reinterpret_cast<
      const volatile std::uint8_t*>(mapped_source);
  for (std::size_t index = 0; index < size; ++index) {
    destination[index] = source[index];
  }
  return true;
}

bool qspi_write(void* context, std::uint32_t offset,
                const std::uint8_t* source, std::size_t size) {
  auto& backend = *static_cast<QspiBackendContext*>(context);
  if (backend.hardware == nullptr || source == nullptr || size == 0 ||
      size > UINT32_MAX) {
    return false;
  }
  return backend.hardware->qspi.Write(
             offset, static_cast<std::uint32_t>(size),
             const_cast<std::uint8_t*>(source)) == daisy::QSPIHandle::OK;
}

bool qspi_erase(void* context, std::uint32_t offset, std::size_t size) {
  auto& backend = *static_cast<QspiBackendContext*>(context);
  if (backend.hardware == nullptr || size == 0 || size > UINT32_MAX ||
      static_cast<std::uint64_t>(offset) + size > UINT32_MAX) {
    return false;
  }
  return backend.hardware->qspi.Erase(
             offset, offset + static_cast<std::uint32_t>(size)) ==
         daisy::QSPIHandle::OK;
}

}  // namespace

int main() {
  hardware.Configure();
  hardware.Init();

  daisy::GPIO status_led;
  status_led.Init(daisy::seed::D0, daisy::GPIO::Mode::OUTPUT);
  status_led.Write(false);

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

  partch::status::StatusIndicator status_indicator(write_status_led,
                                                   &status_led);
  status_indicator.set_state(partch::status::StatusState::Booting,
                             daisy::System::GetNow());

  InputLinkContext input_link_context{nullptr, &dsp_engine, 0};
  partch::input::PotInput pot_input;
  partch::input::MidiInput midi_input;
  const partch::input::InputRouter::Sinks input_sinks{
      send_pot_to_xiao, send_note_to_xiao, send_midi_to_xiao,
      apply_offline_parameter};
  partch::input::InputRouter input_router(pot_input, midi_input, input_sinks,
                                          &input_link_context);
  InputGraphContext input_graph_context{&link_audio_bridge, &input_router,
                                        &dsp_engine};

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
#if !defined(PARTCH_SEED3_UART_BYTE_LOOPBACK_DIAGNOSTIC)
  if (xiao_uart_ready) {
    dsy_dma_clear_cache_for_buffer(xiao_rx_dma_buffer,
                                   sizeof(xiao_rx_dma_buffer));
    if (xiao_uart.DmaListenStart(xiao_rx_dma_buffer,
                                 sizeof(xiao_rx_dma_buffer),
                                 xiao_uart_rx_callback,
                                 &xiao_rx_context) !=
        daisy::UartHandler::Result::OK) {
      xiao_rx_dma_error.store(true, std::memory_order_relaxed);
    }
  }
#endif

#if defined(PARTCH_SEED3_UART_DIAGNOSTIC)
  std::size_t xiao_received_bytes = 0;
  std::size_t xiao_complete_frames = 0;
  std::size_t xiao_decode_errors = 0;
  std::array<std::uint8_t, 64> diagnostic_received_bytes{};
  std::size_t diagnostic_received_size = 0;
  std::array<std::uint8_t, partch::link::kHelloAckPayloadBytes>
      diagnostic_hello_ack_payload{};
  const bool diagnostic_hello_ack_encoded = partch::link::encode_hello_ack(
      {0, 0, partch::link::LinkState::RunningXiaoOffline, 0},
      diagnostic_hello_ack_payload.data(), diagnostic_hello_ack_payload.size());
  std::array<std::uint8_t,
             partch::link::kFrameHeaderBytes +
                 partch::link::kHelloAckPayloadBytes>
      diagnostic_hello_ack_frame{};
  const std::size_t diagnostic_hello_ack_size =
      diagnostic_hello_ack_encoded
          ? partch::link::encode_frame(
                partch::link::MessageType::HelloAck, 0,
                diagnostic_hello_ack_payload.data(),
                diagnostic_hello_ack_payload.size(),
                diagnostic_hello_ack_frame.data(),
                diagnostic_hello_ack_frame.size())
          : 0;
  std::uint32_t diagnostic_last_hello_ack_ms = 0;
  bool diagnostic_hello_ack_sent = false;
#endif
#if defined(PARTCH_SEED3_UART_BYTE_LOOPBACK_DIAGNOSTIC)
  constexpr std::array<std::uint8_t, 4> kLoopbackPattern = {'P', 'T', 'C',
                                                              'H'};
  std::size_t loopback_pattern_index = 0;
  std::size_t loopback_received_bytes = 0;
  std::size_t loopback_matched_bytes = 0;
#endif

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

  QspiBackendContext qspi_backend_context{&hardware};
  const partch::platform::QspiBackend qspi_backend{
      &qspi_backend_context,
      qspi_capacity_for_device(hardware.qspi_config.device),
      qspi_read,
      qspi_write,
      qspi_erase,
  };
  partch::platform::QspiGraphStorageDevice qspi_device(qspi_backend);
  partch::storage::GraphStore graph_store(qspi_device);
  GraphPersistenceContext persistence_context{&graph_store};
  xiao_link.set_graph_persist_callback(persist_graph, &persistence_context);

  partch::storage::GraphBoot graph_boot(
      graph_store, prepare_persisted_graph, &input_graph_context);
  partch::storage::GraphBootMetadata loaded_graph{};
  const partch::storage::GraphBootStatus graph_boot_status = graph_boot.load(
      persisted_graph_current, sizeof(persisted_graph_current),
      persisted_graph_previous, sizeof(persisted_graph_previous),
      &loaded_graph);
  const bool persisted_loaded =
      graph_boot_status == partch::storage::GraphBootStatus::Loaded;
  const bool persisted_storage_error =
      graph_boot_status == partch::storage::GraphBootStatus::StorageError;
  xiao_link.set_graph_metadata(
      persisted_loaded ? loaded_graph.generation : 0,
      persisted_loaded ? loaded_graph.graph_crc32 : 0,
      persisted_loaded ? loaded_graph.generation : 0,
      persisted_loaded ? loaded_graph.graph_crc32 : 0);

  hardware.StartAudio(AudioCallback);
  status_indicator.set_graph_result(
      persisted_loaded, persisted_storage_error, daisy::System::GetNow());
  partch::status::StatusState displayed_status = status_indicator.state();

#if defined(PARTCH_SEED3_SELF_TEST)
  const std::array<DspCommand, 3> self_test_commands = {
      DspCommand{DspCommandType::SetParameter, DspState::kOscillatorNodeId,
                 DspParameter::OutputEnabled, 1.0f},
      DspCommand{DspCommandType::SetParameter, DspState::kOscillatorNodeId,
                 DspParameter::Frequency, 880.0f},
      DspCommand{DspCommandType::SetParameter, DspState::kOscillatorNodeId,
                 DspParameter::Waveform, static_cast<float>(Waveform::Saw)},
  };
  const std::uint32_t self_test_start = daisy::System::GetNow();
  bool self_test_enqueued = false;
#endif

  while (true) {
    const std::uint32_t now_ms = daisy::System::GetNow();
    input_link_context.now_ms = now_ms;
#if defined(PARTCH_SEED3_UART_BYTE_LOOPBACK_DIAGNOSTIC)
    if (xiao_uart_ready) {
      std::uint8_t expected = kLoopbackPattern[loopback_pattern_index];
      if (xiao_uart.BlockingTransmit(&expected, 1, 10) ==
          daisy::UartHandler::Result::OK) {
        std::uint8_t received = 0;
        if (xiao_uart.BlockingReceive(&received, 1, 10) ==
            daisy::UartHandler::Result::OK) {
          ++loopback_received_bytes;
          if (received == expected) ++loopback_matched_bytes;
        }
      }
      loopback_pattern_index =
          (loopback_pattern_index + 1) % kLoopbackPattern.size();
    }
#else
#if !defined(PARTCH_SEED3_UART_BYTE_LOOPBACK_DIAGNOSTIC)
    if (xiao_uart_ready && !xiao_uart.IsListening()) {
      dsy_dma_clear_cache_for_buffer(xiao_rx_dma_buffer,
                                     sizeof(xiao_rx_dma_buffer));
      if (xiao_uart.DmaListenStart(xiao_rx_dma_buffer,
                                   sizeof(xiao_rx_dma_buffer),
                                   xiao_uart_rx_callback,
                                   &xiao_rx_context) !=
          daisy::UartHandler::Result::OK) {
        xiao_rx_dma_error.store(true, std::memory_order_relaxed);
      }
    }
#endif
#if defined(PARTCH_SEED3_UART_DIAGNOSTIC)
    if (xiao_uart_ready && diagnostic_hello_ack_size != 0 &&
        (!diagnostic_hello_ack_sent ||
         now_ms - diagnostic_last_hello_ack_ms >= 100u)) {
      xiao_uart.BlockingTransmit(diagnostic_hello_ack_frame.data(),
                                 diagnostic_hello_ack_size, 10);
      diagnostic_last_hello_ack_ms = now_ms;
      diagnostic_hello_ack_sent = true;
    }
#endif
    if (xiao_uart_ready) {
      std::uint8_t byte = 0;
      while (xiao_rx_queue.pop(&byte)) {
#if defined(PARTCH_SEED3_UART_DIAGNOSTIC)
        ++xiao_received_bytes;
        if (diagnostic_received_size < diagnostic_received_bytes.size()) {
          diagnostic_received_bytes[diagnostic_received_size++] = byte;
        }
#endif
        const partch::link::PushResult result =
            xiao_frame_decoder.push(&byte, 1);
        if (result.status == partch::link::FrameDecodeStatus::FrameReady) {
#if defined(PARTCH_SEED3_UART_DIAGNOSTIC)
          ++xiao_complete_frames;
#endif
          xiao_link.handle(result.frame, now_ms);
        } else if (result.status != partch::link::FrameDecodeStatus::NeedMore) {
#if defined(PARTCH_SEED3_UART_DIAGNOSTIC)
          ++xiao_decode_errors;
#endif
          xiao_link.handle_decode_error(result.status);
        }
      }
      xiao_link.poll(now_ms);
    }
#endif

    std::array<std::uint16_t, partch::input::PotInput::kChannelCount>
        pot_values{};
    for (std::size_t index = 0; index < pot_values.size(); ++index) {
      // libDaisy configures the STM32H7 ADC at 16 bits. The input contract is
      // deliberately 12-bit, so reduce it before applying the deadband.
      const std::uint32_t adc_value =
          hardware.adc.Get(static_cast<std::uint8_t>(index));
      pot_values[index] = static_cast<std::uint16_t>((adc_value + 8u) / 16u);
    }
    const bool xiao_connected =
        xiao_link.state() == partch::link::LinkState::RunningConnected;
    if (xiao_connected && !input_router.connected()) {
      input_router.poll_pots(pot_values.data(), now_ms);
      input_router.set_connected(true);
    } else {
      input_router.set_connected(xiao_connected);
      input_router.poll_pots(pot_values.data(), now_ms);
    }

    if (midi_uart_ready) {
      std::uint8_t byte = 0;
      while (midi_uart.BlockingReceive(&byte, 1, 0) ==
             daisy::UartHandler::Result::OK) {
        input_router.feed_midi(&byte, 1, now_ms);
      }
    }
    input_router.drain();

#if defined(PARTCH_SEED3_UART_BYTE_LOOPBACK_DIAGNOSTIC)
    const partch::status::StatusState next_status =
        partch::status::uart_loopback_diagnostic_state(
            xiao_uart_ready, loopback_received_bytes, loopback_matched_bytes);
#elif defined(PARTCH_SEED3_UART_DIAGNOSTIC)
    const bool diagnostic_magic_seen = partch::status::uart_diagnostic_has_magic(
        diagnostic_received_bytes.data(), diagnostic_received_size);
    const partch::status::StatusState next_status =
        partch::status::uart_diagnostic_state(
            xiao_uart_ready, xiao_received_bytes, xiao_complete_frames,
            xiao_decode_errors, diagnostic_magic_seen);
#else
    partch::status::StatusState next_status = xiao_link.state();
    const bool has_active_graph = xiao_link.active_generation() != 0;
    if (xiao_rx_dma_error.load(std::memory_order_relaxed) ||
        xiao_rx_queue.dropped_bytes() != 0) {
      next_status = partch::status::StatusState::ProtocolError;
    } else if (next_status == partch::status::StatusState::RunningXiaoOffline) {
      if (persisted_storage_error) {
        next_status = partch::status::StatusState::StorageError;
      } else if (!has_active_graph) {
        next_status = partch::status::StatusState::NoValidGraph;
      }
    }
#endif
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
