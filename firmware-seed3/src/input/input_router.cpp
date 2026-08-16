#include "input/input_router.h"

#include <algorithm>

namespace partch::input {

InputRouter::InputRouter(PotInput& pots, MidiInput& midi)
    : InputRouter(pots, midi, Sinks{}, nullptr) {}

InputRouter::InputRouter(PotInput& pots, MidiInput& midi, Sinks sinks,
                         void* context)
    : pots_(pots), midi_(midi), sinks_(sinks), context_(context) {
  pots_.set_callback(pot_callback, this);
  midi_.set_callback(midi_callback, this);
}

void InputRouter::set_connected(bool connected) {
  if (connected_ == connected) return;
  connected_ = connected;
  if (!connected_) {
    pending_read_ = 0;
    pending_count_ = 0;
    return;
  }
  pots_.snapshot();
}

void InputRouter::set_bindings(const graph::BindingDefinition* bindings,
                               std::size_t count) {
  binding_count_ = 0;
  if (bindings == nullptr) return;
  binding_count_ = std::min(count, bindings_.size());
  for (std::size_t index = 0; index < binding_count_; ++index) {
    bindings_[index] = bindings[index];
  }
}

bool InputRouter::enqueue_pot(const link::PotEventPayload& event) {
  if (pending_count_ >= pending_.size()) return false;
  const std::size_t slot =
      (pending_read_ + pending_count_) % pending_.size();
  pending_[slot] = {PendingKind::Pot, event, {}, {}};
  ++pending_count_;
  return true;
}

bool InputRouter::enqueue_note(const link::NoteEventPayload& event) {
  if (pending_count_ >= pending_.size()) return false;
  const std::size_t slot =
      (pending_read_ + pending_count_) % pending_.size();
  pending_[slot] = {PendingKind::Note, {}, event, {}};
  ++pending_count_;
  return true;
}

bool InputRouter::enqueue_midi(const link::MidiEventPayload& event) {
  if (pending_count_ >= pending_.size()) return false;
  const std::size_t slot =
      (pending_read_ + pending_count_) % pending_.size();
  pending_[slot] = {PendingKind::Midi, {}, {}, event};
  ++pending_count_;
  return true;
}

std::size_t InputRouter::drain() {
  std::size_t sent = 0;
  while (pending_count_ != 0) {
    const PendingEvent event = pending_[pending_read_];
    bool accepted = false;
    switch (event.kind) {
      case PendingKind::Pot:
        accepted = sinks_.send_pot != nullptr &&
                   sinks_.send_pot(context_, event.pot);
        break;
      case PendingKind::Note:
        accepted = sinks_.send_note != nullptr &&
                   sinks_.send_note(context_, event.note);
        break;
      case PendingKind::Midi:
        accepted = sinks_.send_midi != nullptr &&
                   sinks_.send_midi(context_, event.midi);
        break;
    }
    if (!accepted) break;
    pending_read_ = (pending_read_ + 1) % pending_.size();
    --pending_count_;
    ++sent;
  }
  return sent;
}

void InputRouter::pot_callback(void* context,
                               const link::PotEventPayload& event) {
  static_cast<InputRouter*>(context)->handle_pot(event);
}

void InputRouter::midi_callback(void* context, const MidiEvent& event) {
  static_cast<InputRouter*>(context)->handle_midi(event);
}

bool InputRouter::apply_offline_pot(const link::PotEventPayload& event) {
  bool applied = false;
  constexpr float kNormalizedScale = 1.0f / 65535.0f;
  const float normalized = static_cast<float>(event.normalized) *
                           kNormalizedScale;
  for (std::size_t index = 0; index < binding_count_; ++index) {
    const auto& binding = bindings_[index];
    if (binding.source_kind != graph::BindingSourceKind::Pot ||
        binding.source_index != event.index ||
        (binding.flags & 0x01u) == 0 || sinks_.apply_parameter == nullptr) {
      continue;
    }
    const float target = binding.min + (binding.max - binding.min) * normalized;
    applied = sinks_.apply_parameter(
                  context_,
                  {binding.target_node, binding.target_parameter, target, 0}) ||
              applied;
  }
  return applied;
}

bool InputRouter::handle_pot(const link::PotEventPayload& event) {
  if (!connected_) return apply_offline_pot(event);
  return enqueue_pot(event);
}

bool InputRouter::handle_midi(const MidiEvent& event) {
  if (!connected_) return false;
  if (event.kind == MidiEventKind::NoteOn ||
      event.kind == MidiEventKind::NoteOff) {
    return enqueue_note(event.note);
  }
  return enqueue_midi(event.raw);
}

}  // namespace partch::input
