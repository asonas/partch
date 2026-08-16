#include "input/midi_input.h"

namespace partch::input {

std::uint8_t MidiInput::message_length(std::uint8_t status) {
  if (status >= 0x80u && status <= 0xefu) {
    const std::uint8_t type = status & 0xf0u;
    return type == 0xc0u || type == 0xd0u ? 2 : 3;
  }
  switch (status) {
    case 0xf1u:
    case 0xf3u:
      return 2;
    case 0xf2u:
      return 3;
    case 0xf6u:
    case 0xf7u:
      return 1;
    default:
      return 0;
  }
}

bool MidiInput::emit(const MidiEvent& event) {
  if (callback_ == nullptr) return false;
  callback_(context_, event);
  return true;
}

bool MidiInput::emit_raw(std::uint8_t status, const std::uint8_t* data,
                         std::uint8_t byte_count,
                         std::uint32_t timestamp_ms) {
  link::MidiEventPayload raw{};
  raw.status = status;
  raw.byte_count = byte_count > 3 ? 3 : byte_count;
  raw.timestamp_ms = timestamp_ms;
  if (data != nullptr && raw.byte_count > 1) raw.data1 = data[0];
  if (data != nullptr && raw.byte_count > 2) raw.data2 = data[1];
  return emit({MidiEventKind::Raw, raw, {}});
}

void MidiInput::begin_message(std::uint8_t status) {
  pending_status_ = status;
  pending_length_ = message_length(status);
  pending_count_ = 0;
}

bool MidiInput::finish_message(std::uint32_t timestamp_ms) {
  const std::uint8_t status = pending_status_;
  const std::uint8_t data1 = pending_bytes_[0];
  const std::uint8_t data2 = pending_length_ > 2 ? pending_bytes_[1] : 0;
  const std::uint8_t type = status & 0xf0u;
  const std::uint8_t byte_count = pending_length_;
  bool emitted = false;

  link::MidiEventPayload raw{status, data1, data2, byte_count, timestamp_ms};
  if (type == 0x90u || type == 0x80u) {
    const bool on = type == 0x90u && data2 != 0;
    link::NoteEventPayload note{static_cast<std::uint8_t>(status & 0x0fu),
                                data1, data2, on};
    emitted = emit({on ? MidiEventKind::NoteOn : MidiEventKind::NoteOff, raw,
                    note});
  } else if (type == 0xb0u) {
    emitted = emit({MidiEventKind::ControlChange, raw, {}});
  } else {
    emitted = emit({MidiEventKind::Raw, raw, {}});
  }

  pending_status_ = 0;
  pending_length_ = 0;
  pending_count_ = 0;
  return emitted;
}

bool MidiInput::feed_byte(std::uint8_t byte, std::uint32_t timestamp_ms) {
  if (byte >= 0xf8u) {
    return emit_raw(byte, nullptr, 1, timestamp_ms);
  }

  if ((byte & 0x80u) != 0) {
    if (byte >= 0xf0u) {
      running_status_ = 0;
      in_sysex_ = byte == 0xf0u;
      if (byte == 0xf0u || byte == 0xf4u || byte == 0xf5u ||
          byte == 0xf7u) {
        return emit_raw(byte, nullptr, 1, timestamp_ms);
      }
      begin_message(byte);
      if (pending_length_ == 1) return finish_message(timestamp_ms);
      return false;
    }

    running_status_ = byte;
    in_sysex_ = false;
    begin_message(byte);
    return false;
  }

  if (in_sysex_) {
    return emit_raw(0xf0u, &byte, 2, timestamp_ms);
  }
  if (pending_status_ == 0) {
    if (running_status_ == 0) return false;
    begin_message(running_status_);
  }
  if (pending_count_ >= sizeof(pending_bytes_)) {
    pending_status_ = 0;
    pending_count_ = 0;
    return false;
  }
  pending_bytes_[pending_count_++] = byte & 0x7fu;
  if (pending_count_ < pending_length_ - 1) return false;
  return finish_message(timestamp_ms);
}

std::size_t MidiInput::feed(const std::uint8_t* bytes, std::size_t size,
                            std::uint32_t timestamp_ms) {
  if (bytes == nullptr) return 0;
  std::size_t emitted = 0;
  for (std::size_t index = 0; index < size; ++index) {
    emitted += feed_byte(bytes[index], timestamp_ms) ? 1u : 0u;
  }
  return emitted;
}

void MidiInput::reset() {
  running_status_ = 0;
  pending_status_ = 0;
  pending_length_ = 0;
  pending_count_ = 0;
  in_sysex_ = false;
}

}  // namespace partch::input
