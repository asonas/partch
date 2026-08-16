#include "input/midi_input.h"
#include "test_support.h"

#include <array>
#include <cstddef>
#include <cstdint>

namespace {

struct Events {
  std::array<partch::input::MidiEvent, 16> values{};
  std::size_t count = 0;
};

void collect(void* context, const partch::input::MidiEvent& value) {
  auto& events = *static_cast<Events*>(context);
  if (events.count < events.values.size()) events.values[events.count++] = value;
}

bool parses_notes_cc_and_running_status() {
  Events events;
  partch::input::MidiInput input(collect, &events);
  const std::uint8_t bytes[] = {0x90, 60, 100, 62, 0, 0x80, 60, 64,
                                0xb2, 7, 99};
  CHECK_EQ(input.feed(bytes, sizeof(bytes), 10), 4u);
  CHECK_EQ(events.count, 4u);
  CHECK_EQ(events.values[0].kind, partch::input::MidiEventKind::NoteOn);
  CHECK_EQ(events.values[0].note.note, 60u);
  CHECK(events.values[0].note.on);
  CHECK_EQ(events.values[1].kind, partch::input::MidiEventKind::NoteOff);
  CHECK_EQ(events.values[1].note.channel, 0u);
  CHECK_EQ(events.values[1].note.note, 62u);
  CHECK(!events.values[1].note.on);
  CHECK_EQ(events.values[2].kind, partch::input::MidiEventKind::NoteOff);
  CHECK_EQ(events.values[2].note.velocity, 64u);
  CHECK_EQ(events.values[3].kind, partch::input::MidiEventKind::ControlChange);
  CHECK_EQ(events.values[3].raw.status, 0xb2u);
  CHECK_EQ(events.values[3].raw.data1, 7u);
  CHECK_EQ(events.values[3].raw.data2, 99u);
  CHECK_EQ(events.values[3].raw.timestamp_ms, 10u);
  return true;
}

bool passes_realtime_bytes_without_breaking_pending_message() {
  Events events;
  partch::input::MidiInput input(collect, &events);
  const std::uint8_t bytes[] = {0x90, 64, 0xf8, 110, 0xf9, 65, 0};
  CHECK_EQ(input.feed(bytes, sizeof(bytes), 22), 4u);
  CHECK_EQ(events.count, 4u);
  CHECK_EQ(events.values[0].kind, partch::input::MidiEventKind::Raw);
  CHECK_EQ(events.values[0].raw.status, 0xf8u);
  CHECK_EQ(events.values[1].kind, partch::input::MidiEventKind::NoteOn);
  CHECK_EQ(events.values[1].note.note, 64u);
  CHECK_EQ(events.values[2].kind, partch::input::MidiEventKind::Raw);
  CHECK_EQ(events.values[2].raw.status, 0xf9u);
  CHECK_EQ(events.values[3].kind, partch::input::MidiEventKind::NoteOff);
  CHECK_EQ(events.values[3].note.note, 65u);
  return true;
}

bool forwards_unknown_system_messages_as_raw_events() {
  Events events;
  partch::input::MidiInput input(collect, &events);
  const std::uint8_t bytes[] = {0xf1, 0x01, 0xf2, 0x12, 0x34, 0xf6, 0xf7};
  CHECK_EQ(input.feed(bytes, sizeof(bytes), 31), 4u);
  CHECK_EQ(events.count, 4u);
  CHECK_EQ(events.values[0].raw.status, 0xf1u);
  CHECK_EQ(events.values[0].raw.byte_count, 2u);
  CHECK_EQ(events.values[0].raw.data1, 1u);
  CHECK_EQ(events.values[1].raw.status, 0xf2u);
  CHECK_EQ(events.values[1].raw.byte_count, 3u);
  CHECK_EQ(events.values[2].raw.status, 0xf6u);
  CHECK_EQ(events.values[2].raw.byte_count, 1u);
  CHECK_EQ(events.values[3].raw.status, 0xf7u);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"parses_notes_cc_and_running_status",
       parses_notes_cc_and_running_status},
      {"passes_realtime_bytes_without_breaking_pending_message",
       passes_realtime_bytes_without_breaking_pending_message},
      {"forwards_unknown_system_messages_as_raw_events",
       forwards_unknown_system_messages_as_raw_events},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
