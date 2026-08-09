#include "daisy_seed.h"
#include "daisysp.h"

using daisy::AudioHandle;
using daisy::DaisySeed;
using daisysp::Oscillator;

namespace {
DaisySeed hardware;
Oscillator oscillator;

void AudioCallback(AudioHandle::InputBuffer,
                   AudioHandle::OutputBuffer output,
                   size_t size) {
  for (size_t i = 0; i < size; ++i) {
    const float sample = oscillator.Process() * 0.2f;
    output[0][i] = sample;
    output[1][i] = sample;
  }
}
}

int main() {
  hardware.Configure();
  hardware.Init();
  hardware.SetAudioSampleRate(daisy::SaiHandle::Config::SampleRate::SAI_48KHZ);
  hardware.SetAudioBlockSize(32);
  oscillator.Init(hardware.AudioSampleRate());
  oscillator.SetWaveform(Oscillator::WAVE_SIN);
  oscillator.SetAmp(1.0f);
  oscillator.SetFreq(440.0f);
  hardware.StartAudio(AudioCallback);
  while (true) {}
}
