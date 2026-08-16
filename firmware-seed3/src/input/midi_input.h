#pragma once

#include "link/link_protocol.h"

#include <cstddef>
#include <cstdint>

namespace partch::input {

enum class MidiEventKind : std::uint8_t {
  NoteOn,
  NoteOff,
  ControlChange,
  Raw,
};

struct MidiEvent {
  MidiEventKind kind = MidiEventKind::Raw;
  link::MidiEventPayload raw{};
  link::NoteEventPayload note{};
};

class MidiInput {
 public:
  using EventCallback = void (*)(void*, const MidiEvent&);

  explicit MidiInput(EventCallback callback = nullptr, void* context = nullptr)
      : callback_(callback), context_(context) {}

  void set_callback(EventCallback callback, void* context) {
    callback_ = callback;
    context_ = context;
  }

  std::size_t feed(const std::uint8_t* bytes, std::size_t size,
                   std::uint32_t timestamp_ms);
  bool feed_byte(std::uint8_t byte, std::uint32_t timestamp_ms);
  void reset();

 private:
  static std::uint8_t message_length(std::uint8_t status);
  bool emit(const MidiEvent& event);
  bool emit_raw(std::uint8_t status, const std::uint8_t* data,
                std::uint8_t byte_count, std::uint32_t timestamp_ms);
  void begin_message(std::uint8_t status);
  bool finish_message(std::uint32_t timestamp_ms);

  EventCallback callback_ = nullptr;
  void* context_ = nullptr;
  std::uint8_t running_status_ = 0;
  std::uint8_t pending_status_ = 0;
  std::uint8_t pending_length_ = 0;
  std::uint8_t pending_bytes_[2]{};
  std::uint8_t pending_count_ = 0;
  bool in_sysex_ = false;
};

}  // namespace partch::input
