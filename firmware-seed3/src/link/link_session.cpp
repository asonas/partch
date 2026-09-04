#include "link/link_session.h"

#include "checksum/crc32.h"

#include <cstring>

namespace partch::link {
namespace {

constexpr std::uint32_t kFeatureGraphTransactions = 1u << 0;
constexpr std::uint32_t kFeatureControlEvents = 1u << 1;

bool elapsed(std::uint32_t now, std::uint32_t then, std::uint32_t interval) {
  return static_cast<std::uint32_t>(now - then) >= interval;
}

}  // namespace

LinkSession::LinkSession(WriteCallback write, void* write_context,
                         GraphReadyCallback graph_ready,
                         void* graph_ready_context)
    : write_(write),
      write_context_(write_context),
      graph_ready_(graph_ready),
      graph_ready_context_(graph_ready_context) {}

void LinkSession::set_event_callbacks(
    ParamCallback param, void* param_context, NoteCallback note,
    void* note_context, PotCallback pot, void* pot_context,
    MidiCallback midi, void* midi_context) {
  param_callback_ = param;
  param_context_ = param_context;
  note_callback_ = note;
  note_context_ = note_context;
  pot_callback_ = pot;
  pot_context_ = pot_context;
  midi_callback_ = midi;
  midi_context_ = midi_context;
}

void LinkSession::set_graph_persist_callback(GraphPersistCallback callback,
                                              void* context) {
  graph_persist_callback_ = callback;
  graph_persist_context_ = context;
}

void LinkSession::set_transfer_callback(TransferCallback callback,
                                        void* context) {
  transfer_callback_ = callback;
  transfer_context_ = context;
}

void LinkSession::set_graph_metadata(std::uint32_t active_generation,
                                     std::uint32_t active_crc32,
                                     std::uint32_t persisted_generation,
                                     std::uint32_t persisted_crc32) {
  active_generation_ = active_generation;
  active_crc32_ = active_crc32;
  persisted_generation_ = persisted_generation;
  persisted_crc32_ = persisted_crc32;
}

bool LinkSession::send_raw_frame(MessageType type, std::uint32_t sequence,
                                 const std::uint8_t* payload,
                                 std::size_t payload_size) {
  const std::size_t frame_size = encode_frame(
      type, sequence, payload, payload_size, reply_frame_.data(),
      reply_frame_.size());
  return frame_size != 0 && write_ != nullptr &&
         write_(write_context_, reply_frame_.data(), frame_size) ==
             static_cast<int>(frame_size);
}

bool LinkSession::send_reply(MessageType type, std::uint32_t sequence,
                             const std::uint8_t* payload,
                             std::size_t payload_size) {
  return send_raw_frame(type, sequence, payload, payload_size);
}

bool LinkSession::send_ack(std::uint32_t sequence, AckStatus status,
                           std::uint8_t detail) {
  std::array<std::uint8_t, kAckPayloadBytes> payload{};
  if (!encode_ack({sequence, status, detail}, payload.data(), payload.size())) {
    return false;
  }
  return send_reply(MessageType::Ack, sequence, payload.data(), payload.size());
}

bool LinkSession::send_error(std::uint32_t sequence, ErrorCode code,
                             std::uint8_t detail) {
  std::array<std::uint8_t, kErrorPayloadBytes> payload{};
  if (!encode_error({code, detail}, payload.data(), payload.size())) return false;
  return send_reply(MessageType::Error, sequence, payload.data(), payload.size());
}

bool LinkSession::send_hello_ack(std::uint32_t sequence) {
  std::array<std::uint8_t, kHelloAckPayloadBytes> payload{};
  const HelloAckPayload hello_ack{active_generation_, persisted_generation_,
                                  state_, kFeatureGraphTransactions |
                                      kFeatureControlEvents};
  if (!encode_hello_ack(hello_ack, payload.data(), payload.size())) return false;
  return send_reply(MessageType::HelloAck, sequence, payload.data(),
                    payload.size());
}

bool LinkSession::is_duplicate(const Frame& frame,
                               RecentRequest* recent) const {
  for (const RecentRequest& entry : recent_) {
    if (entry.valid && entry.sequence == frame.sequence &&
        entry.type == frame.type) {
      if (recent != nullptr) *recent = entry;
      return true;
    }
  }
  return false;
}

void LinkSession::remember(const Frame& frame, AckStatus status,
                           std::uint8_t detail) {
  recent_[recent_cursor_] = {true, frame.sequence, frame.type, status, detail};
  recent_cursor_ = (recent_cursor_ + 1) % recent_.size();
}

bool LinkSession::reject(std::uint32_t sequence, ErrorCode code,
                         LinkState state, std::uint8_t detail) {
  clear_staging();
  state_ = state;
  return send_error(sequence, code, detail) && false;
}

void LinkSession::clear_staging() {
  staging_generation_ = 0;
  staging_total_bytes_ = 0;
  staging_crc32_ = 0;
  staging_mode_ = GraphMode::Volatile;
  staged_bytes_ = 0;
  staging_active_ = false;
}

bool LinkSession::handle_hello(const Frame& frame, std::uint32_t now_ms) {
  HelloPayload hello{};
  if (!decode_hello(frame.payload, frame.payload_size, &hello) ||
      hello.endpoint_version != kProtocolVersion ||
      hello.max_graph_bytes < kMaxGraphBytes) {
    return reject(frame.sequence, ErrorCode::InvalidPayload,
                  LinkState::ProtocolError);
  }
  state_ = LinkState::RunningConnected;
  heartbeat_seen_ = true;
  last_heartbeat_ms_ = now_ms;
  if (!send_hello_ack(frame.sequence)) {
    state_ = LinkState::RunningXiaoOffline;
    heartbeat_seen_ = false;
    return false;
  }
  remember(frame, AckStatus::Ok, 0);
  return true;
}

bool LinkSession::handle_heartbeat(const Frame& frame, std::uint32_t now_ms) {
  if (frame.payload_size != 0) {
    return reject(frame.sequence, ErrorCode::InvalidPayload,
                  LinkState::ProtocolError);
  }
  heartbeat_seen_ = true;
  last_heartbeat_ms_ = now_ms;
  state_ = LinkState::RunningConnected;
  remember(frame, AckStatus::Ok, 0);
  return send_ack(frame.sequence, AckStatus::Ok, 0);
}

bool LinkSession::handle_graph_begin(const Frame& frame) {
  GraphBeginPayload begin{};
  if (!decode_graph_begin(frame.payload, frame.payload_size, &begin)) {
    return reject(frame.sequence, ErrorCode::InvalidPayload,
                  LinkState::ProtocolError);
  }
  if (begin.total_bytes == 0 || begin.total_bytes > kMaxGraphBytes) {
    return reject(frame.sequence, ErrorCode::GraphTooLarge,
                  LinkState::GraphError);
  }
  clear_staging();
  staging_generation_ = begin.generation;
  staging_total_bytes_ = begin.total_bytes;
  staging_crc32_ = begin.graph_crc32;
  staging_mode_ = begin.mode;
  staging_active_ = true;
  remember(frame, AckStatus::Ok, 0);
  return send_ack(frame.sequence, AckStatus::Ok, 0);
}

bool LinkSession::handle_graph_data(const Frame& frame) {
  GraphDataPayload data{};
  if (!decode_graph_data(frame.payload, frame.payload_size, &data) ||
      data.size == 0) {
    return reject(frame.sequence, ErrorCode::InvalidPayload,
                  LinkState::ProtocolError);
  }
  if (!staging_active_ || data.generation != staging_generation_) {
    return reject(frame.sequence, ErrorCode::GenerationMismatch,
                  LinkState::GraphError);
  }

  if (data.offset < staged_bytes_) {
    const bool duplicate = data.offset + data.size <= staged_bytes_ &&
                           std::memcmp(staging_.data() + data.offset, data.data,
                                       data.size) == 0;
    if (!duplicate) {
      return reject(frame.sequence, ErrorCode::OffsetMismatch,
                    LinkState::GraphError);
    }
    remember(frame, AckStatus::Duplicate, 0);
    return send_ack(frame.sequence, AckStatus::Duplicate, 0);
  }

  if (data.offset != staged_bytes_ ||
      data.size > staging_total_bytes_ - staged_bytes_) {
    return reject(frame.sequence, ErrorCode::OffsetMismatch,
                  LinkState::GraphError);
  }
  std::memcpy(staging_.data() + staged_bytes_, data.data, data.size);
  staged_bytes_ += data.size;
  remember(frame, AckStatus::Ok, 0);
  return send_ack(frame.sequence, AckStatus::Ok, 0);
}

bool LinkSession::handle_graph_commit(const Frame& frame) {
  GraphCommitPayload commit{};
  if (!decode_graph_commit(frame.payload, frame.payload_size, &commit)) {
    return reject(frame.sequence, ErrorCode::InvalidPayload,
                  LinkState::ProtocolError);
  }
  if (!staging_active_ || commit.generation != staging_generation_) {
    return reject(frame.sequence, ErrorCode::GenerationMismatch,
                  LinkState::GraphError);
  }
  if (staged_bytes_ != staging_total_bytes_ ||
      commit.graph_crc32 != staging_crc32_ ||
      checksum::crc32_iso_hdlc(staging_.data(), staged_bytes_) !=
          staging_crc32_) {
    return reject(frame.sequence, ErrorCode::GraphCrcMismatch,
                  LinkState::GraphError);
  }

  const graph::GraphDecodeResult decoded =
      graph::decode_graph(staging_.data(), staged_bytes_);
  if (decoded.status != graph::GraphDecodeStatus::Ok ||
      decoded.view.generation != staging_generation_) {
    return reject(frame.sequence, ErrorCode::GraphInvalid,
                  LinkState::GraphError);
  }
  const graph::GraphValidationResult validated = graph::validate_graph(decoded.view);
  if (validated.status != graph::GraphValidationStatus::Ok) {
    return reject(frame.sequence, ErrorCode::GraphInvalid,
                  LinkState::GraphError);
  }

  if (staging_mode_ == GraphMode::Install) {
    const GraphPersistResult persist_result =
        graph_persist_callback_ == nullptr
            ? GraphPersistResult::StorageError
            : graph_persist_callback_(graph_persist_context_, staging_.data(),
                                      staged_bytes_, staging_generation_);
    if (persist_result != GraphPersistResult::Ok) {
      return reject(frame.sequence, ErrorCode::GraphRejected,
                    LinkState::StorageError,
                    static_cast<std::uint8_t>(persist_result));
    }
  }
  if (staging_mode_ == GraphMode::Install) {
    persisted_generation_ = staging_generation_;
    persisted_crc32_ = staging_crc32_;
  }

  if (graph_ready_ != nullptr &&
      !graph_ready_(graph_ready_context_, decoded.view, staging_.data(),
                    staged_bytes_, staging_mode_)) {
    return reject(frame.sequence, ErrorCode::GraphRejected,
                  LinkState::GraphError);
  }

  active_generation_ = staging_generation_;
  active_crc32_ = staging_crc32_;
  clear_staging();
  state_ = LinkState::RunningConnected;
  remember(frame, AckStatus::Ok, 0);
  return send_ack(frame.sequence, AckStatus::Ok, 0);
}

bool LinkSession::handle_graph_abort(const Frame& frame) {
  std::uint32_t generation = 0;
  if (!decode_graph_abort(frame.payload, frame.payload_size, &generation)) {
    return reject(frame.sequence, ErrorCode::InvalidPayload,
                  LinkState::ProtocolError);
  }
  if (staging_active_ && generation != staging_generation_) {
    return reject(frame.sequence, ErrorCode::GenerationMismatch,
                  LinkState::GraphError);
  }
  clear_staging();
  remember(frame, AckStatus::Ok, 0);
  return send_ack(frame.sequence, AckStatus::Ok, 0);
}

bool LinkSession::handle_event(const Frame& frame) {
  switch (frame.type) {
    case MessageType::ParamSet: {
      ParamSetPayload value{};
      if (!decode_param_set(frame.payload, frame.payload_size, &value)) {
        return reject(frame.sequence, ErrorCode::InvalidPayload,
                      LinkState::ProtocolError);
      }
      if (param_callback_ != nullptr) param_callback_(param_context_, value);
      break;
    }
    case MessageType::NoteEvent: {
      NoteEventPayload value{};
      if (!decode_note_event(frame.payload, frame.payload_size, &value)) {
        return reject(frame.sequence, ErrorCode::InvalidPayload,
                      LinkState::ProtocolError);
      }
      if (note_callback_ != nullptr) note_callback_(note_context_, value);
      break;
    }
    case MessageType::PotEvent: {
      PotEventPayload value{};
      if (!decode_pot_event(frame.payload, frame.payload_size, &value)) {
        return reject(frame.sequence, ErrorCode::InvalidPayload,
                      LinkState::ProtocolError);
      }
      if (pot_callback_ != nullptr) pot_callback_(pot_context_, value);
      break;
    }
    case MessageType::MidiEvent: {
      MidiEventPayload value{};
      if (!decode_midi_event(frame.payload, frame.payload_size, &value)) {
        return reject(frame.sequence, ErrorCode::InvalidPayload,
                      LinkState::ProtocolError);
      }
      if (midi_callback_ != nullptr) midi_callback_(midi_context_, value);
      break;
    }
    default:
      return reject(frame.sequence, ErrorCode::UnsupportedMessage,
                    LinkState::ProtocolError);
  }
  remember(frame, AckStatus::Ok, 0);
  return send_ack(frame.sequence, AckStatus::Ok, 0);
}

bool LinkSession::handle_ack(const Frame& frame) {
  AckPayload ack{};
  if (!decode_ack(frame.payload, frame.payload_size, &ack) ||
      !transfer_pending_ || ack.target_sequence != pending_sequence_) {
    return false;
  }
  transfer_pending_ = false;
  transfer_failed_ = ack.status != AckStatus::Ok &&
                     ack.status != AckStatus::Duplicate;
  if (transfer_callback_ != nullptr) {
    transfer_callback_(transfer_context_, pending_sequence_, !transfer_failed_);
  }
  return !transfer_failed_;
}

bool LinkSession::handle(const Frame& frame, std::uint32_t now_ms) {
  if (frame.type == MessageType::Ack) return handle_ack(frame);

  RecentRequest recent{};
  if (is_duplicate(frame, &recent)) {
    if (recent.type == MessageType::Hello) return send_hello_ack(frame.sequence);
    return send_ack(frame.sequence, recent.status, recent.detail);
  }

  switch (frame.type) {
    case MessageType::Hello:
      return handle_hello(frame, now_ms);
    case MessageType::Heartbeat:
      return handle_heartbeat(frame, now_ms);
    case MessageType::GraphBegin:
      return handle_graph_begin(frame);
    case MessageType::GraphData:
      return handle_graph_data(frame);
    case MessageType::GraphCommit:
      return handle_graph_commit(frame);
    case MessageType::GraphAbort:
      return handle_graph_abort(frame);
    case MessageType::ParamSet:
    case MessageType::NoteEvent:
    case MessageType::PotEvent:
    case MessageType::MidiEvent:
      return handle_event(frame);
    case MessageType::HelloAck:
    case MessageType::GraphGet:
    case MessageType::GraphReadBegin:
    case MessageType::GraphReadData:
    case MessageType::GraphReadEnd:
    case MessageType::Status:
    case MessageType::Error:
    case MessageType::Ack:
      return reject(frame.sequence, ErrorCode::UnsupportedMessage,
                    LinkState::ProtocolError);
  }
  return reject(frame.sequence, ErrorCode::UnsupportedMessage,
                LinkState::ProtocolError);
}

bool LinkSession::handle_decode_error(FrameDecodeStatus status) {
  switch (status) {
    case FrameDecodeStatus::NeedMore:
    case FrameDecodeStatus::FrameReady:
      return false;
    case FrameDecodeStatus::CrcMismatch:
      return send_error(0, ErrorCode::GraphCrcMismatch);
    case FrameDecodeStatus::InvalidMagic:
    case FrameDecodeStatus::InvalidVersion:
    case FrameDecodeStatus::InvalidHeader:
    case FrameDecodeStatus::PayloadTooLarge:
      state_ = LinkState::ProtocolError;
      return send_error(0, ErrorCode::InvalidPayload);
  }
  return false;
}

bool LinkSession::send(MessageType type, const std::uint8_t* payload,
                        std::size_t payload_size, std::uint32_t now_ms) {
  if (transfer_pending_) return false;
  const std::uint32_t sequence = tx_sequence_++;
  const std::size_t frame_size = encode_frame(
      type, sequence, payload, payload_size, tx_frame_.data(), tx_frame_.size());
  if (frame_size == 0 || write_ == nullptr ||
      write_(write_context_, tx_frame_.data(), frame_size) !=
          static_cast<int>(frame_size)) {
    return false;
  }
  tx_frame_size_ = frame_size;
  pending_sequence_ = sequence;
  pending_last_sent_ms_ = now_ms;
  pending_attempts_ = 1;
  transfer_pending_ = true;
  transfer_failed_ = false;
  return true;
}

bool LinkSession::retry_pending(std::uint32_t now_ms) {
  if (!transfer_pending_ ||
      !elapsed(now_ms, pending_last_sent_ms_, kAckTimeoutMs)) {
    return true;
  }
  if (pending_attempts_ >= kMaxTransferAttempts) {
    transfer_pending_ = false;
    transfer_failed_ = true;
    if (transfer_callback_ != nullptr) {
      transfer_callback_(transfer_context_, pending_sequence_, false);
    }
    return false;
  }
  if (write_ == nullptr ||
      write_(write_context_, tx_frame_.data(), tx_frame_size_) !=
          static_cast<int>(tx_frame_size_)) {
    transfer_pending_ = false;
    transfer_failed_ = true;
    return false;
  }
  pending_last_sent_ms_ = now_ms;
  ++pending_attempts_;
  return true;
}

void LinkSession::poll(std::uint32_t now_ms) {
  if (heartbeat_seen_ &&
      elapsed(now_ms, last_heartbeat_ms_, kHeartbeatTimeoutMs)) {
    state_ = LinkState::RunningXiaoOffline;
  }
  retry_pending(now_ms);
}

void LinkSession::on_disconnect() {
  clear_staging();
  heartbeat_seen_ = false;
  transfer_pending_ = false;
  transfer_failed_ = true;
  state_ = LinkState::RunningXiaoOffline;
  for (RecentRequest& entry : recent_) entry.valid = false;
}

}  // namespace partch::link
