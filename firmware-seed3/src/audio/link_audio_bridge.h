#pragma once

#include "audio/dsp_engine.h"
#include "link/link_session.h"

namespace partch::audio {

class LinkAudioBridge {
 public:
  explicit LinkAudioBridge(DspEngine& engine) : engine_(engine) {}

  static bool graph_ready(void* context, const graph::GraphView& view,
                          const std::uint8_t* bytes, std::size_t size,
                          link::GraphMode mode);
  static void param(void* context, const link::ParamSetPayload& value);
  static void note(void* context, const link::NoteEventPayload& value);
  static void pot(void* context, const link::PotEventPayload& value);
  static void midi(void* context, const link::MidiEventPayload& value);

 private:
  bool enqueue_note(std::uint8_t channel, std::uint8_t note,
                    std::uint8_t velocity, bool on);
  static float note_frequency(std::uint8_t note);

  DspEngine& engine_;
};

}  // namespace partch::audio
