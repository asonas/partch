// Gamepad Chord Synth PoC: Seed3をUSB MIDIデバイスとして動かす6ボイスのポリシンセ。
// 和音の組み立ては送信側（MacのRuby、将来はRP2350）が行い、ここは受け取ったノートを鳴らすだけにする。

#include "daisy_seed.h"
#include "daisysp.h"

#include "note_queue.h"
#include "voice_allocator.h"

using daisy::DaisySeed;
using daisy::MidiEvent;
using daisy::MidiMessageType;
using daisy::MidiUsbHandler;

namespace {

constexpr std::size_t kVoiceCount = 6;
constexpr float kDetuneRatio = 1.004f;
constexpr float kOutputGain = 0.22f;

struct Voice {
  daisysp::Oscillator osc_a;
  daisysp::Oscillator osc_b;
  daisysp::Svf filter;
  daisysp::Adsr envelope;
  bool gate = false;
  float velocity = 0.0f;

  void Init(float sample_rate) {
    for (daisysp::Oscillator* osc : {&osc_a, &osc_b}) {
      osc->Init(sample_rate);
      osc->SetWaveform(daisysp::Oscillator::WAVE_POLYBLEP_SAW);
      osc->SetAmp(0.5f);
    }
    filter.Init(sample_rate);
    filter.SetFreq(2400.0f);
    filter.SetRes(0.15f);
    envelope.Init(sample_rate);
    envelope.SetAttackTime(0.008f);
    envelope.SetDecayTime(0.25f);
    envelope.SetSustainLevel(0.7f);
    envelope.SetReleaseTime(0.35f);
  }

  void Start(std::uint8_t note, std::uint8_t note_velocity) {
    const float freq = daisysp::mtof(note);
    osc_a.SetFreq(freq);
    osc_b.SetFreq(freq * kDetuneRatio);
    velocity = static_cast<float>(note_velocity) / 127.0f;
    gate = true;
  }

  float Process() {
    const float env = envelope.Process(gate);
    filter.Process(osc_a.Process() + osc_b.Process());
    return filter.Low() * env * velocity;
  }
};

DaisySeed hardware;
MidiUsbHandler midi;
Voice voices[kVoiceCount];
partch::chord::VoiceAllocator<kVoiceCount> allocator;
partch::chord::NoteQueue<64> note_queue;

void ApplyCommand(const partch::chord::NoteCommand& command) {
  if (command.on) {
    const int index = allocator.note_on(command.note);
    voices[index].Start(command.note, command.velocity);
  } else {
    const int index = allocator.note_off(command.note);
    if (index != partch::chord::VoiceAllocator<kVoiceCount>::kNoVoice) {
      voices[index].gate = false;
    }
  }
}

void AllNotesOff() {
  for (std::size_t i = 0; i < kVoiceCount; ++i) {
    if (allocator.active(i)) allocator.note_off(allocator.note(i));
    voices[i].gate = false;
  }
}

void AudioCallback(daisy::AudioHandle::InputBuffer,
                   daisy::AudioHandle::OutputBuffer out, size_t size) {
  partch::chord::NoteCommand command;
  while (note_queue.pop(command)) {
    if (command.note == 0xFF) {
      AllNotesOff();
    } else {
      ApplyCommand(command);
    }
  }

  for (size_t i = 0; i < size; ++i) {
    float mix = 0.0f;
    for (Voice& voice : voices) mix += voice.Process();
    const float sample = daisysp::SoftClip(mix * kOutputGain);
    out[0][i] = sample;
    out[1][i] = sample;
  }
}

void HandleMidi(MidiEvent event) {
  switch (event.type) {
    case MidiMessageType::NoteOn: {
      const auto note = event.AsNoteOn();
      // ベロシティ0のNoteOnはNoteOffとして扱うのがMIDIの慣習。
      note_queue.push({note.velocity > 0, note.note, note.velocity});
      break;
    }
    case MidiMessageType::NoteOff: {
      const auto note = event.AsNoteOff();
      note_queue.push({false, note.note, 0});
      break;
    }
    case MidiMessageType::ControlChange: {
      const auto cc = event.AsControlChange();
      // CC123 All Notes Off: 送信側が落ちたときの鳴りっぱなしを止める。
      if (cc.control_number == 123) note_queue.push({false, 0xFF, 0});
      break;
    }
    default:
      break;
  }
}

}  // namespace

int main() {
  hardware.Configure();
  hardware.Init();
  hardware.SetAudioSampleRate(daisy::SaiHandle::Config::SampleRate::SAI_48KHZ);
  hardware.SetAudioBlockSize(32);

  const float sample_rate = hardware.AudioSampleRate();
  for (Voice& voice : voices) voice.Init(sample_rate);

  MidiUsbHandler::Config midi_config;
  midi_config.transport_config.periph = daisy::MidiUsbTransport::Config::INTERNAL;
  midi.Init(midi_config);
  midi.StartReceive();

  hardware.StartAudio(AudioCallback);

  std::uint32_t led_off_at = 0;
  while (true) {
    midi.Listen();
    while (midi.HasEvents()) {
      HandleMidi(midi.PopEvent());
      hardware.SetLed(true);
      led_off_at = daisy::System::GetNow() + 30;
    }
    if (led_off_at != 0 && daisy::System::GetNow() >= led_off_at) {
      hardware.SetLed(false);
      led_off_at = 0;
    }
  }
}
