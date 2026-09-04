#pragma once

#include "graph/graph_ir.h"
#include "link/link_frame.h"

#include <array>
#include <cstddef>
#include <cstdint>

namespace partch::link {

class LinkSession {
 public:
  using WriteCallback = int (*)(void*, const void*, std::size_t);
  using GraphReadyCallback = bool (*)(void*, const graph::GraphView&,
                                      const std::uint8_t*, std::size_t,
                                      GraphMode);
  using ParamCallback = void (*)(void*, const ParamSetPayload&);
  using NoteCallback = void (*)(void*, const NoteEventPayload&);
  using PotCallback = void (*)(void*, const PotEventPayload&);
  using MidiCallback = void (*)(void*, const MidiEventPayload&);
  using GraphPersistCallback = GraphPersistResult (*)(
      void*, const std::uint8_t*, std::size_t, std::uint32_t);
  using TransferCallback = void (*)(void*, std::uint32_t, bool);

  LinkSession(WriteCallback write = nullptr, void* write_context = nullptr,
              GraphReadyCallback graph_ready = nullptr,
              void* graph_ready_context = nullptr);

  bool handle(const Frame& frame, std::uint32_t now_ms);
  bool handle_decode_error(FrameDecodeStatus status);
  void poll(std::uint32_t now_ms);
  void on_disconnect();

  bool send(MessageType type, const std::uint8_t* payload,
            std::size_t payload_size, std::uint32_t now_ms);

  void set_event_callbacks(ParamCallback param, void* param_context,
                           NoteCallback note, void* note_context,
                           PotCallback pot, void* pot_context,
                           MidiCallback midi, void* midi_context);
  void set_graph_persist_callback(GraphPersistCallback callback,
                                  void* context);
  void set_transfer_callback(TransferCallback callback, void* context);
  void set_graph_metadata(std::uint32_t active_generation,
                          std::uint32_t active_crc32,
                          std::uint32_t persisted_generation,
                          std::uint32_t persisted_crc32);

  LinkState state() const { return state_; }
  std::uint32_t active_generation() const { return active_generation_; }
  std::uint32_t active_crc32() const { return active_crc32_; }
  std::uint32_t persisted_generation() const { return persisted_generation_; }
  std::uint32_t persisted_crc32() const { return persisted_crc32_; }
  std::size_t staged_bytes() const { return staged_bytes_; }
  bool transfer_pending() const { return transfer_pending_; }
  bool transfer_failed() const { return transfer_failed_; }

 private:
  struct RecentRequest {
    bool valid = false;
    std::uint32_t sequence = 0;
    MessageType type = MessageType::Error;
    AckStatus status = AckStatus::Error;
    std::uint8_t detail = 0;
  };

  bool handle_ack(const Frame& frame);
  bool handle_hello(const Frame& frame, std::uint32_t now_ms);
  bool handle_heartbeat(const Frame& frame, std::uint32_t now_ms);
  bool handle_graph_begin(const Frame& frame);
  bool handle_graph_data(const Frame& frame);
  bool handle_graph_commit(const Frame& frame);
  bool handle_graph_abort(const Frame& frame);
  bool handle_event(const Frame& frame);
  bool send_reply(MessageType type, std::uint32_t sequence,
                  const std::uint8_t* payload, std::size_t payload_size);
  bool send_ack(std::uint32_t sequence, AckStatus status, std::uint8_t detail);
  bool send_error(std::uint32_t sequence, ErrorCode code,
                  std::uint8_t detail = 0);
  bool send_hello_ack(std::uint32_t sequence);
  bool send_raw_frame(MessageType type, std::uint32_t sequence,
                      const std::uint8_t* payload, std::size_t payload_size);
  bool reject(std::uint32_t sequence, ErrorCode code, LinkState state,
              std::uint8_t detail = 0);
  bool is_duplicate(const Frame& frame, RecentRequest* recent) const;
  void remember(const Frame& frame, AckStatus status, std::uint8_t detail);
  void clear_staging();
  bool retry_pending(std::uint32_t now_ms);

  WriteCallback write_ = nullptr;
  void* write_context_ = nullptr;
  GraphReadyCallback graph_ready_ = nullptr;
  void* graph_ready_context_ = nullptr;
  ParamCallback param_callback_ = nullptr;
  void* param_context_ = nullptr;
  NoteCallback note_callback_ = nullptr;
  void* note_context_ = nullptr;
  PotCallback pot_callback_ = nullptr;
  void* pot_context_ = nullptr;
  MidiCallback midi_callback_ = nullptr;
  void* midi_context_ = nullptr;
  GraphPersistCallback graph_persist_callback_ = nullptr;
  void* graph_persist_context_ = nullptr;
  TransferCallback transfer_callback_ = nullptr;
  void* transfer_context_ = nullptr;

  LinkState state_ = LinkState::RunningXiaoOffline;
  std::uint32_t active_generation_ = 0;
  std::uint32_t active_crc32_ = 0;
  std::uint32_t persisted_generation_ = 0;
  std::uint32_t persisted_crc32_ = 0;
  bool heartbeat_seen_ = false;
  std::uint32_t last_heartbeat_ms_ = 0;

  std::array<std::uint8_t, kMaxGraphBytes> staging_{};
  std::uint32_t staging_generation_ = 0;
  std::uint32_t staging_total_bytes_ = 0;
  std::uint32_t staging_crc32_ = 0;
  GraphMode staging_mode_ = GraphMode::Volatile;
  std::size_t staged_bytes_ = 0;
  bool staging_active_ = false;

  std::array<RecentRequest, 16> recent_{};
  std::size_t recent_cursor_ = 0;

  std::array<std::uint8_t, kMaxFrameBytes> tx_frame_{};
  std::array<std::uint8_t, kMaxFrameBytes> reply_frame_{};
  std::size_t tx_frame_size_ = 0;
  std::uint32_t tx_sequence_ = 1;
  std::uint32_t pending_sequence_ = 0;
  std::uint32_t pending_last_sent_ms_ = 0;
  std::uint8_t pending_attempts_ = 0;
  bool transfer_pending_ = false;
  bool transfer_failed_ = false;
};

}  // namespace partch::link
