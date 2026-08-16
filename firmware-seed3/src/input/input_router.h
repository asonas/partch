#pragma once

#include "audio/graph_engine.h"
#include "graph/graph_ir.h"
#include "input/midi_input.h"
#include "input/pot_input.h"

#include <array>
#include <cstddef>

namespace partch::input {

class InputRouter {
 public:
  using SendPotCallback = bool (*)(void*, const link::PotEventPayload&);
  using SendNoteCallback = bool (*)(void*, const link::NoteEventPayload&);
  using SendMidiCallback = bool (*)(void*, const link::MidiEventPayload&);
  using ApplyParameterCallback = bool (
      *)(void*, const audio::GraphParameterUpdate&);

  struct Sinks {
    SendPotCallback send_pot = nullptr;
    SendNoteCallback send_note = nullptr;
    SendMidiCallback send_midi = nullptr;
    ApplyParameterCallback apply_parameter = nullptr;
  };

  static constexpr std::size_t kMaxBindings = graph::kMaxBindings;

  InputRouter(PotInput& pots, MidiInput& midi);
  InputRouter(PotInput& pots, MidiInput& midi, Sinks sinks,
              void* context = nullptr);

  void set_connected(bool connected);
  bool connected() const { return connected_; }
  std::size_t poll_pots(const std::uint16_t* raw_values,
                        std::uint32_t now_ms) {
    return pots_.scan(raw_values, now_ms);
  }
  std::size_t feed_midi(const std::uint8_t* bytes, std::size_t size,
                        std::uint32_t timestamp_ms) {
    return midi_.feed(bytes, size, timestamp_ms);
  }

  void set_bindings(const graph::BindingDefinition* bindings,
                    std::size_t count);
  bool handle_pot(const link::PotEventPayload& event);
  bool handle_midi(const MidiEvent& event);

 private:
  static void pot_callback(void* context, const link::PotEventPayload& event);
  static void midi_callback(void* context, const MidiEvent& event);
  bool apply_offline_pot(const link::PotEventPayload& event);

  PotInput& pots_;
  MidiInput& midi_;
  Sinks sinks_;
  void* context_ = nullptr;
  bool connected_ = false;
  std::array<graph::BindingDefinition, kMaxBindings> bindings_{};
  std::size_t binding_count_ = 0;
};

}  // namespace partch::input
