#include "dsp_engine.h"

#include "Synthesis/oscillator.h"

namespace {

daisysp::Oscillator oscillator;

uint8_t daisy_waveform(Waveform waveform) {
  switch (waveform) {
    case Waveform::Sine:
      return daisysp::Oscillator::WAVE_SIN;
    case Waveform::Saw:
      return daisysp::Oscillator::WAVE_SAW;
    case Waveform::Square:
      return daisysp::Oscillator::WAVE_SQUARE;
    case Waveform::Triangle:
      return daisysp::Oscillator::WAVE_TRI;
  }

  return daisysp::Oscillator::WAVE_SIN;
}

}  // namespace

DspEngine::DspEngine(
    SpscCommandQueue<kCommandQueueCapacity>& command_queue, float sample_rate)
    : command_queue_(command_queue), sample_rate_(sample_rate) {
  oscillator.Init(sample_rate_);
  oscillator.SetAmp(1.0f);
  oscillator.SetFreq(state_.frequency_hz);
  oscillator.SetWaveform(daisy_waveform(state_.waveform));
}

void DspEngine::drain_commands() {
  while (const auto command = command_queue_.pop()) {
    if (!state_.apply(*command)) {
      ++rejected_command_count_;
    }
  }

  oscillator.SetFreq(state_.frequency_hz);
  oscillator.SetWaveform(daisy_waveform(state_.waveform));
}

void DspEngine::process(float** output, std::size_t frames) {
  drain_commands();

  for (std::size_t i = 0; i < frames; ++i) {
    const float sample = state_.output_enabled ? oscillator.Process() * 0.2f
                                               : 0.0f;
    output[0][i] = sample;
    output[1][i] = sample;
  }
}
