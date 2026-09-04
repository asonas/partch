#include "link/link_frame.h"

#include "checksum/crc32.h"

#include <cstring>

namespace partch::link {
namespace {

void write_u16(std::uint8_t* output, std::uint16_t value) {
  output[0] = static_cast<std::uint8_t>(value);
  output[1] = static_cast<std::uint8_t>(value >> 8);
}

void write_u32(std::uint8_t* output, std::uint32_t value) {
  output[0] = static_cast<std::uint8_t>(value);
  output[1] = static_cast<std::uint8_t>(value >> 8);
  output[2] = static_cast<std::uint8_t>(value >> 16);
  output[3] = static_cast<std::uint8_t>(value >> 24);
}

std::uint16_t read_u16(const std::uint8_t* input) {
  return static_cast<std::uint16_t>(input[0]) |
         (static_cast<std::uint16_t>(input[1]) << 8);
}

std::uint32_t read_u32(const std::uint8_t* input) {
  return static_cast<std::uint32_t>(input[0]) |
         (static_cast<std::uint32_t>(input[1]) << 8) |
         (static_cast<std::uint32_t>(input[2]) << 16) |
         (static_cast<std::uint32_t>(input[3]) << 24);
}

bool has_output(std::uint8_t* output, std::size_t capacity,
                std::size_t required) {
  return output != nullptr && capacity >= required;
}

bool has_input(const std::uint8_t* input, std::size_t size,
               std::size_t required) {
  return input != nullptr && size == required;
}

std::uint32_t float_bits(float value) {
  std::uint32_t bits = 0;
  static_assert(sizeof(bits) == sizeof(value));
  std::memcpy(&bits, &value, sizeof(bits));
  return bits;
}

float bits_float(std::uint32_t bits) {
  float value = 0.0f;
  static_assert(sizeof(bits) == sizeof(value));
  std::memcpy(&value, &bits, sizeof(value));
  return value;
}

}  // namespace

bool encode_hello(const HelloPayload& value, std::uint8_t* output,
                  std::size_t capacity) {
  if (!has_output(output, capacity, kHelloPayloadBytes)) return false;
  write_u16(output, value.endpoint_version);
  write_u16(output + 2, 0);
  write_u32(output + 4, value.max_graph_bytes);
  write_u16(output + 8, value.max_node_count);
  write_u16(output + 10, 0);
  write_u32(output + 12, value.known_generation);
  write_u32(output + 16, value.known_crc32);
  return true;
}

bool decode_hello(const std::uint8_t* input, std::size_t size,
                  HelloPayload* value) {
  if (!has_input(input, size, kHelloPayloadBytes) || value == nullptr) {
    return false;
  }
  value->endpoint_version = read_u16(input);
  value->max_graph_bytes = read_u32(input + 4);
  value->max_node_count = read_u16(input + 8);
  value->known_generation = read_u32(input + 12);
  value->known_crc32 = read_u32(input + 16);
  return true;
}

bool encode_hello_ack(const HelloAckPayload& value, std::uint8_t* output,
                      std::size_t capacity) {
  if (!has_output(output, capacity, kHelloAckPayloadBytes)) return false;
  write_u32(output, value.active_generation);
  write_u32(output + 4, value.persisted_generation);
  output[8] = static_cast<std::uint8_t>(value.state);
  output[9] = 0;
  output[10] = 0;
  output[11] = 0;
  write_u32(output + 12, value.feature_bits);
  return true;
}

bool decode_hello_ack(const std::uint8_t* input, std::size_t size,
                      HelloAckPayload* value) {
  if (!has_input(input, size, kHelloAckPayloadBytes) || value == nullptr) {
    return false;
  }
  value->active_generation = read_u32(input);
  value->persisted_generation = read_u32(input + 4);
  value->state = static_cast<LinkState>(input[8]);
  value->feature_bits = read_u32(input + 12);
  return true;
}

bool encode_graph_begin(const GraphBeginPayload& value, std::uint8_t* output,
                        std::size_t capacity) {
  if (!has_output(output, capacity, kGraphBeginPayloadBytes) ||
      (value.mode != GraphMode::Volatile && value.mode != GraphMode::Install)) {
    return false;
  }
  write_u32(output, value.generation);
  write_u32(output + 4, value.total_bytes);
  write_u32(output + 8, value.graph_crc32);
  output[12] = static_cast<std::uint8_t>(value.mode);
  output[13] = 0;
  output[14] = 0;
  output[15] = 0;
  return true;
}

bool decode_graph_begin(const std::uint8_t* input, std::size_t size,
                        GraphBeginPayload* value) {
  if (!has_input(input, size, kGraphBeginPayloadBytes) || value == nullptr) {
    return false;
  }
  value->generation = read_u32(input);
  value->total_bytes = read_u32(input + 4);
  value->graph_crc32 = read_u32(input + 8);
  if (input[12] > static_cast<std::uint8_t>(GraphMode::Install)) return false;
  value->mode = static_cast<GraphMode>(input[12]);
  return true;
}

bool encode_graph_data(const GraphDataPayload& value, std::uint8_t* output,
                       std::size_t capacity) {
  if (value.size > kMaxGraphDataBytes ||
      (value.size != 0 && value.data == nullptr) ||
      !has_output(output, capacity, kGraphDataPrefixBytes + value.size)) {
    return false;
  }
  write_u32(output, value.generation);
  write_u32(output + 4, value.offset);
  if (value.size != 0) {
    std::memcpy(output + kGraphDataPrefixBytes, value.data, value.size);
  }
  return true;
}

bool decode_graph_data(const std::uint8_t* input, std::size_t size,
                       GraphDataPayload* value) {
  if (input == nullptr || value == nullptr || size < kGraphDataPrefixBytes ||
      size > kGraphDataPrefixBytes + kMaxGraphDataBytes) {
    return false;
  }
  value->generation = read_u32(input);
  value->offset = read_u32(input + 4);
  value->data = input + kGraphDataPrefixBytes;
  value->size = size - kGraphDataPrefixBytes;
  return true;
}

bool encode_graph_commit(const GraphCommitPayload& value, std::uint8_t* output,
                         std::size_t capacity) {
  if (!has_output(output, capacity, kGraphCommitPayloadBytes)) return false;
  write_u32(output, value.generation);
  write_u32(output + 4, value.graph_crc32);
  return true;
}

bool decode_graph_commit(const std::uint8_t* input, std::size_t size,
                         GraphCommitPayload* value) {
  if (!has_input(input, size, kGraphCommitPayloadBytes) || value == nullptr) {
    return false;
  }
  value->generation = read_u32(input);
  value->graph_crc32 = read_u32(input + 4);
  return true;
}

bool encode_graph_abort(std::uint32_t generation, std::uint8_t* output,
                        std::size_t capacity) {
  if (!has_output(output, capacity, kGraphAbortPayloadBytes)) return false;
  write_u32(output, generation);
  return true;
}

bool decode_graph_abort(const std::uint8_t* input, std::size_t size,
                        std::uint32_t* generation) {
  if (!has_input(input, size, kGraphAbortPayloadBytes) || generation == nullptr) {
    return false;
  }
  *generation = read_u32(input);
  return true;
}

bool encode_param_set(const ParamSetPayload& value, std::uint8_t* output,
                      std::size_t capacity) {
  if (!has_output(output, capacity, kParamSetPayloadBytes)) return false;
  write_u16(output, value.node_id);
  write_u16(output + 2, value.parameter_id);
  write_u32(output + 4, float_bits(value.target));
  write_u16(output + 8, value.ramp_ms);
  write_u16(output + 10, 0);
  return true;
}

bool decode_param_set(const std::uint8_t* input, std::size_t size,
                      ParamSetPayload* value) {
  if (!has_input(input, size, kParamSetPayloadBytes) || value == nullptr) {
    return false;
  }
  value->node_id = read_u16(input);
  value->parameter_id = read_u16(input + 2);
  value->target = bits_float(read_u32(input + 4));
  value->ramp_ms = read_u16(input + 8);
  return true;
}

bool encode_note_event(const NoteEventPayload& value, std::uint8_t* output,
                       std::size_t capacity) {
  if (!has_output(output, capacity, kNoteEventPayloadBytes)) return false;
  output[0] = value.channel;
  output[1] = value.note;
  output[2] = value.velocity;
  output[3] = value.on ? 1 : 0;
  return true;
}

bool decode_note_event(const std::uint8_t* input, std::size_t size,
                       NoteEventPayload* value) {
  if (!has_input(input, size, kNoteEventPayloadBytes) || value == nullptr ||
      input[3] > 1) {
    return false;
  }
  value->channel = input[0];
  value->note = input[1];
  value->velocity = input[2];
  value->on = input[3] != 0;
  return true;
}

bool encode_pot_event(const PotEventPayload& value, std::uint8_t* output,
                     std::size_t capacity) {
  if (!has_output(output, capacity, kPotEventPayloadBytes)) return false;
  output[0] = value.index;
  output[1] = 0;
  write_u16(output + 2, value.normalized);
  write_u32(output + 4, value.sample_counter);
  return true;
}

bool decode_pot_event(const std::uint8_t* input, std::size_t size,
                      PotEventPayload* value) {
  if (!has_input(input, size, kPotEventPayloadBytes) || value == nullptr) {
    return false;
  }
  value->index = input[0];
  value->normalized = read_u16(input + 2);
  value->sample_counter = read_u32(input + 4);
  return true;
}

bool encode_midi_event(const MidiEventPayload& value, std::uint8_t* output,
                      std::size_t capacity) {
  if (!has_output(output, capacity, kMidiEventPayloadBytes) ||
      value.byte_count == 0 || value.byte_count > 3) {
    return false;
  }
  output[0] = value.status;
  output[1] = value.data1;
  output[2] = value.data2;
  output[3] = value.byte_count;
  write_u32(output + 4, value.timestamp_ms);
  return true;
}

bool decode_midi_event(const std::uint8_t* input, std::size_t size,
                       MidiEventPayload* value) {
  if (!has_input(input, size, kMidiEventPayloadBytes) || value == nullptr ||
      input[3] == 0 || input[3] > 3) {
    return false;
  }
  value->status = input[0];
  value->data1 = input[1];
  value->data2 = input[2];
  value->byte_count = input[3];
  value->timestamp_ms = read_u32(input + 4);
  return true;
}

bool encode_ack(const AckPayload& value, std::uint8_t* output,
                std::size_t capacity) {
  if (!has_output(output, capacity, kAckPayloadBytes)) return false;
  write_u32(output, value.target_sequence);
  output[4] = static_cast<std::uint8_t>(value.status);
  output[5] = value.detail;
  output[6] = 0;
  output[7] = 0;
  return true;
}

bool decode_ack(const std::uint8_t* input, std::size_t size,
                AckPayload* value) {
  if (!has_input(input, size, kAckPayloadBytes) || value == nullptr ||
      input[4] > static_cast<std::uint8_t>(AckStatus::Duplicate)) {
    return false;
  }
  value->target_sequence = read_u32(input);
  value->status = static_cast<AckStatus>(input[4]);
  value->detail = input[5];
  return true;
}

bool encode_error(const ErrorPayload& value, std::uint8_t* output,
                  std::size_t capacity) {
  if (!has_output(output, capacity, kErrorPayloadBytes)) return false;
  output[0] = static_cast<std::uint8_t>(value.code);
  output[1] = value.detail;
  output[2] = 0;
  output[3] = 0;
  return true;
}

bool decode_error(const std::uint8_t* input, std::size_t size,
                  ErrorPayload* value) {
  if (!has_input(input, size, kErrorPayloadBytes) || value == nullptr) {
    return false;
  }
  value->code = static_cast<ErrorCode>(input[0]);
  value->detail = input[1];
  return true;
}

std::uint32_t payload_crc32(const std::uint8_t* data, std::size_t bytes) {
  return checksum::crc32_iso_hdlc(data, bytes);
}

std::size_t encode_frame(MessageType type, std::uint32_t sequence,
                         const std::uint8_t* payload, std::size_t payload_size,
                         std::uint8_t* output, std::size_t output_capacity) {
  if (payload_size > kMaxFramePayloadBytes ||
      (payload_size != 0 && payload == nullptr) || output == nullptr ||
      output_capacity < kFrameHeaderBytes + payload_size) {
    return 0;
  }
  std::memcpy(output, "PTCH", 4);
  output[4] = kProtocolVersion;
  output[5] = static_cast<std::uint8_t>(type);
  write_u16(output + 6, static_cast<std::uint16_t>(kFrameHeaderBytes));
  write_u32(output + 8, sequence);
  write_u32(output + 12, static_cast<std::uint32_t>(payload_size));
  write_u32(output + 16, payload_crc32(payload, payload_size));
  if (payload_size != 0) {
    std::memcpy(output + kFrameHeaderBytes, payload, payload_size);
  }
  return kFrameHeaderBytes + payload_size;
}

FrameDecoder::FrameDecoder(std::uint8_t* payload_buffer,
                           std::size_t payload_capacity)
    : payload_buffer_(payload_buffer), payload_capacity_(payload_capacity) {}

std::uint16_t FrameDecoder::read_u16(const std::uint8_t* bytes) {
  return ::partch::link::read_u16(bytes);
}

std::uint32_t FrameDecoder::read_u32(const std::uint8_t* bytes) {
  return ::partch::link::read_u32(bytes);
}

PushResult FrameDecoder::invalid(FrameDecodeStatus status,
                                 std::size_t consumed) {
  reset();
  return {status, consumed, {}};
}

PushResult FrameDecoder::push(const std::uint8_t* bytes, std::size_t count) {
  if (bytes == nullptr || count == 0) {
    return {FrameDecodeStatus::NeedMore, 0, {}};
  }

  for (std::size_t index = 0; index < count; ++index) {
    const std::uint8_t byte = bytes[index];
    if (header_bytes_ < 4) {
      constexpr std::uint8_t magic[] = {'P', 'T', 'C', 'H'};
      if (byte == magic[header_bytes_]) {
        header_[header_bytes_++] = byte;
      } else {
        header_bytes_ = byte == magic[0] ? 1 : 0;
        if (header_bytes_ == 1) header_[0] = byte;
      }
      continue;
    }

    if (header_bytes_ < kFrameHeaderBytes) {
      header_[header_bytes_++] = byte;
      if (header_bytes_ > 4 &&
          std::memcmp(header_ + header_bytes_ - 4, "PTCH", 4) == 0) {
        std::memcpy(header_, "PTCH", 4);
        header_bytes_ = 4;
        continue;
      }
      if (header_bytes_ != kFrameHeaderBytes) continue;
      if (header_[4] != kProtocolVersion) {
        return invalid(FrameDecodeStatus::InvalidVersion, index + 1);
      }
      if (read_u16(header_ + 6) != kFrameHeaderBytes) {
        return invalid(FrameDecodeStatus::InvalidHeader, index + 1);
      }

      expected_payload_bytes_ = read_u32(header_ + 12);
      if (expected_payload_bytes_ > kMaxFramePayloadBytes ||
          expected_payload_bytes_ > payload_capacity_ ||
          (expected_payload_bytes_ != 0 && payload_buffer_ == nullptr)) {
        return invalid(FrameDecodeStatus::PayloadTooLarge, index + 1);
      }
      message_type_ = static_cast<MessageType>(header_[5]);
      sequence_ = read_u32(header_ + 8);
      expected_crc_ = read_u32(header_ + 16);
      payload_bytes_ = 0;

      if (expected_payload_bytes_ == 0) {
        if (payload_crc32(nullptr, 0) != expected_crc_) {
          return invalid(FrameDecodeStatus::CrcMismatch, index + 1);
        }
        const Frame frame{message_type_, sequence_, payload_buffer_, 0};
        reset();
        return {FrameDecodeStatus::FrameReady, index + 1, frame};
      }
      continue;
    }

    payload_buffer_[payload_bytes_++] = byte;
    if (payload_bytes_ != expected_payload_bytes_) continue;

    if (payload_crc32(payload_buffer_, payload_bytes_) != expected_crc_) {
      return invalid(FrameDecodeStatus::CrcMismatch, index + 1);
    }
    const Frame frame{message_type_, sequence_, payload_buffer_, payload_bytes_};
    reset();
    return {FrameDecodeStatus::FrameReady, index + 1, frame};
  }
  return {FrameDecodeStatus::NeedMore, count, {}};
}

void FrameDecoder::reset() {
  header_bytes_ = 0;
  expected_payload_bytes_ = 0;
  payload_bytes_ = 0;
  expected_crc_ = 0;
  message_type_ = MessageType::Error;
  sequence_ = 0;
}

}  // namespace partch::link
