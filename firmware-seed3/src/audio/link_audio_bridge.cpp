#include "audio/link_audio_bridge.h"

#include <cmath>

namespace partch::audio {

bool LinkAudioBridge::graph_ready(void* context, const graph::GraphView& view,
                                  const std::uint8_t*, std::size_t,
                                  link::GraphMode) {
  return static_cast<LinkAudioBridge*>(context)->engine_.prepare_graph(view);
}

void LinkAudioBridge::param(void* context, const link::ParamSetPayload& value) {
  auto& bridge = *static_cast<LinkAudioBridge*>(context);
  bridge.engine_.enqueue_parameter(
      {value.node_id, value.parameter_id, value.target, value.ramp_ms});
}

void LinkAudioBridge::note(void* context, const link::NoteEventPayload& value) {
  static_cast<LinkAudioBridge*>(context)->enqueue_note(
      value.channel, value.note, value.velocity, value.on);
}

void LinkAudioBridge::pot(void* context, const link::PotEventPayload& value) {
  auto& bridge = *static_cast<LinkAudioBridge*>(context);
  constexpr float kNormalizedScale = 1.0f / 65535.0f;
  bridge.engine_.enqueue_binding_input(
      {graph::BindingSourceKind::Pot, value.index,
       static_cast<float>(value.normalized) * kNormalizedScale, 0, false});
}

void LinkAudioBridge::midi(void* context, const link::MidiEventPayload& value) {
  if (value.byte_count < 3) return;
  const std::uint8_t message = value.status & 0xf0u;
  if (message != 0x80u && message != 0x90u) return;
  const bool on = message == 0x90u && value.data2 != 0;
  static_cast<LinkAudioBridge*>(context)->enqueue_note(
      value.status & 0x0fu, value.data1, value.data2, on);
}

bool LinkAudioBridge::enqueue_note(std::uint8_t channel, std::uint8_t note,
                                   std::uint8_t velocity, bool on) {
  const bool gate = on && velocity != 0;
  return engine_.enqueue_binding_input(
      {graph::BindingSourceKind::MidiNote, channel, note_frequency(note), 0,
       gate});
}

float LinkAudioBridge::note_frequency(std::uint8_t note) {
  return 440.0f * std::exp2((static_cast<float>(note) - 69.0f) / 12.0f);
}

}  // namespace partch::audio
