#include "input/input_router.h"
#include "input/pot_input.h"
#include "test_support.h"

#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>

namespace {

struct PotEvents {
  std::array<partch::link::PotEventPayload, 16> values{};
  std::size_t count = 0;
};

void collect_pot(void* context,
                const partch::link::PotEventPayload& value) {
  auto& events = *static_cast<PotEvents*>(context);
  if (events.count < events.values.size()) events.values[events.count++] = value;
}

bool converts_all_adc_channels_and_suppresses_small_changes() {
  PotEvents events;
  partch::input::PotInput input(collect_pot, &events);
  const std::array<std::uint16_t, partch::input::PotInput::kChannelCount> raw =
      {0, 1, 2048, 4095};

  CHECK_EQ(input.scan(raw.data(), 0), 4u);
  CHECK_EQ(events.values[0].index, 0u);
  CHECK_EQ(events.values[0].normalized, 0u);
  CHECK_EQ(events.values[1].normalized, 16u);
  CHECK_EQ(events.values[2].normalized, 32776u);
  CHECK_EQ(events.values[3].normalized, 65535u);

  events.count = 0;
  const std::array<std::uint16_t, partch::input::PotInput::kChannelCount>
      within_deadband = {1, 2, 2049, 4095};
  CHECK_EQ(input.scan(within_deadband.data(), 1), 0u);
  CHECK_EQ(events.count, 0u);

  const std::array<std::uint16_t, partch::input::PotInput::kChannelCount>
      outside_deadband = {2, 3, 2050, 4095};
  CHECK_EQ(input.scan(outside_deadband.data(), 2), 3u);
  CHECK_EQ(events.values[0].index, 0u);
  CHECK_EQ(events.values[0].normalized, 32u);
  CHECK_EQ(events.values[0].sample_counter, 3u);
  return true;
}

bool limits_scan_rate_to_one_kilohertz_and_keeps_snapshot_values() {
  PotEvents events;
  partch::input::PotInput input(collect_pot, &events);
  const std::array<std::uint16_t, partch::input::PotInput::kChannelCount> raw =
      {100, 200, 300, 400};

  CHECK_EQ(input.scan(raw.data(), 100), 4u);
  CHECK_EQ(input.scan(raw.data(), 100), 0u);
  CHECK_EQ(input.scan(raw.data(), 1000), 0u);
  CHECK_EQ(input.scan(raw.data(), 101), 0u);
  CHECK_EQ(input.scan(raw.data(), 102), 0u);
  CHECK_EQ(input.scan(raw.data(), 1100), 0u);

  events.count = 0;
  CHECK_EQ(input.snapshot(), 4u);
  CHECK_EQ(events.count, 4u);
  CHECK_EQ(events.values[0].normalized, input.normalized(0));
  CHECK_EQ(events.values[3].normalized, input.normalized(3));
  return true;
}

struct RouterSink {
  bool allow_send = true;
  std::size_t pot_count = 0;
  std::size_t note_count = 0;
  std::size_t midi_count = 0;
  std::size_t local_count = 0;
  partch::link::PotEventPayload last_pot{};
  partch::link::NoteEventPayload last_note{};
  partch::link::MidiEventPayload last_midi{};
  partch::audio::GraphParameterUpdate last_local{};
};

bool send_pot(void* context, const partch::link::PotEventPayload& value) {
  auto& sink = *static_cast<RouterSink*>(context);
  if (!sink.allow_send) return false;
  ++sink.pot_count;
  sink.last_pot = value;
  return true;
}

bool send_note(void* context, const partch::link::NoteEventPayload& value) {
  auto& sink = *static_cast<RouterSink*>(context);
  if (!sink.allow_send) return false;
  ++sink.note_count;
  sink.last_note = value;
  return true;
}

bool send_midi(void* context, const partch::link::MidiEventPayload& value) {
  auto& sink = *static_cast<RouterSink*>(context);
  if (!sink.allow_send) return false;
  ++sink.midi_count;
  sink.last_midi = value;
  return true;
}

bool apply_local(void* context,
                 const partch::audio::GraphParameterUpdate& value) {
  auto& sink = *static_cast<RouterSink*>(context);
  ++sink.local_count;
  sink.last_local = value;
  return true;
}

bool routes_connected_inputs_and_only_offline_safe_pots_locally() {
  PotEvents pot_events;
  partch::input::PotInput pots(collect_pot, &pot_events);
  partch::input::MidiInput midi;
  RouterSink sink;
  const partch::input::InputRouter::Sinks sinks{
      send_pot, send_note, send_midi, apply_local};
  partch::input::InputRouter router(pots, midi, sinks, &sink);
  const std::array<partch::graph::BindingDefinition, 2> bindings = {{
      {partch::graph::BindingSourceKind::Pot, 0, 1, 2, 20.0f, 20000.0f, 0,
       0x01},
      {partch::graph::BindingSourceKind::Pot, 1, 1, 2, 20.0f, 20000.0f, 0,
       0x00},
  }};
  router.set_bindings(bindings.data(), bindings.size());

  router.set_connected(false);
  router.handle_pot({0, 32767, 1});
  router.handle_pot({1, 32767, 1});
  CHECK_EQ(sink.pot_count, 0u);
  CHECK_EQ(sink.local_count, 1u);
  CHECK_EQ(sink.last_local.node_id, 1u);
  CHECK_EQ(sink.last_local.parameter_id, 2u);
  CHECK(std::fabs(sink.last_local.target - 10010.0f) < 1.0f);

  router.handle_midi({partch::input::MidiEventKind::NoteOn,
                      {0x90, 60, 100, 3, 2},
                      {0, 60, 100, true}});
  CHECK_EQ(sink.note_count, 0u);
  CHECK_EQ(sink.midi_count, 0u);

  router.set_connected(true);
  CHECK_EQ(sink.pot_count, 0u);
  CHECK_EQ(sink.local_count, 1u);
  CHECK_EQ(router.drain(), 4u);
  CHECK_EQ(sink.pot_count, 4u);
  router.handle_pot({0, 40000, 3});
  router.handle_midi({partch::input::MidiEventKind::NoteOff,
                      {0x80, 60, 0, 3, 4},
                      {0, 60, 0, false}});
  CHECK_EQ(sink.note_count, 0u);
  router.handle_midi({partch::input::MidiEventKind::ControlChange,
                      {0xb0, 7, 99, 3, 5},
                      {}});
  CHECK_EQ(sink.pot_count, 4u);
  CHECK_EQ(sink.note_count, 0u);
  CHECK_EQ(sink.midi_count, 0u);
  CHECK_EQ(router.drain(), 3u);
  CHECK_EQ(sink.pot_count, 5u);
  CHECK_EQ(sink.note_count, 1u);
  CHECK_EQ(sink.midi_count, 1u);

  sink.allow_send = false;
  router.handle_pot({0, 45000, 6});
  CHECK_EQ(router.drain(), 0u);
  CHECK_EQ(sink.pot_count, 5u);
  sink.allow_send = true;
  CHECK_EQ(router.drain(), 1u);
  CHECK_EQ(sink.pot_count, 6u);

  router.handle_pot({0, 47000, 7});
  router.handle_midi({partch::input::MidiEventKind::NoteOn,
                      {0x90, 64, 100, 3, 8},
                      {0, 64, 100, true}});
  router.set_connected(false);
  router.set_connected(true);
  CHECK_EQ(router.drain(), 4u);
  CHECK_EQ(sink.pot_count, 10u);
  CHECK_EQ(sink.note_count, 1u);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"converts_all_adc_channels_and_suppresses_small_changes",
       converts_all_adc_channels_and_suppresses_small_changes},
      {"limits_scan_rate_to_one_kilohertz_and_keeps_snapshot_values",
       limits_scan_rate_to_one_kilohertz_and_keeps_snapshot_values},
      {"routes_connected_inputs_and_only_offline_safe_pots_locally",
       routes_connected_inputs_and_only_offline_safe_pots_locally},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
