#include "audio/dsp_engine.h"
#include "control/dsp_command.h"
#include "test_support.h"

#include <cmath>
#include <cstdio>
#include <cstring>

namespace {

DspCommand set_parameter(DspParameter parameter, float value) {
  return {DspCommandType::SetParameter, DspState::kOscillatorNodeId,
          parameter, value};
}

bool applies_frequency() {
  DspState state;

  CHECK(state.apply(set_parameter(DspParameter::Frequency, 880.0f)));
  CHECK_EQ(state.frequency_hz, 880.0f);

  return true;
}

bool applies_waveform() {
  DspState state;

  CHECK(state.apply(set_parameter(DspParameter::Waveform,
                                  static_cast<float>(Waveform::Saw))));
  CHECK_EQ(state.waveform, Waveform::Saw);

  return true;
}

bool applies_output_enabled() {
  DspState state;

  CHECK(state.apply(set_parameter(DspParameter::OutputEnabled, 1.0f)));
  CHECK(state.output_enabled);

  return true;
}

bool rejects_unknown_node_without_mutating_state() {
  DspState state;
  state.frequency_hz = 880.0f;
  state.waveform = Waveform::Saw;
  state.output_enabled = true;
  const DspState before = state;
  const DspCommand command = {DspCommandType::SetParameter, 2,
                              DspParameter::Frequency, 1760.0f};

  CHECK(!state.apply(command));
  CHECK(std::memcmp(&state, &before, sizeof state) == 0);

  return true;
}

bool rejects_unsupported_parameter_without_mutating_state() {
  DspState state;
  state.frequency_hz = 880.0f;
  state.waveform = Waveform::Saw;
  state.output_enabled = true;
  const DspState before = state;
  const DspCommand command = {
      DspCommandType::SetParameter, DspState::kOscillatorNodeId,
      static_cast<DspParameter>(255), 1760.0f};

  CHECK(!state.apply(command));
  CHECK(std::memcmp(&state, &before, sizeof state) == 0);

  return true;
}

bool rejects_invalid_values_without_mutating_state() {
  DspState state;

  const DspState before_frequency = state;
  CHECK(!state.apply(set_parameter(DspParameter::Frequency, 0.0f)));
  CHECK(std::memcmp(&state, &before_frequency, sizeof state) == 0);

  const DspState before_waveform = state;
  CHECK(!state.apply(set_parameter(DspParameter::Waveform, 4.0f)));
  CHECK(std::memcmp(&state, &before_waveform, sizeof state) == 0);

  const DspState before_output = state;
  CHECK(!state.apply(set_parameter(DspParameter::OutputEnabled, 2.0f)));
  CHECK(std::memcmp(&state, &before_output, sizeof state) == 0);

  const DspState before_nan = state;
  CHECK(!state.apply(
      set_parameter(DspParameter::Frequency, std::nanf(""))));
  CHECK(std::memcmp(&state, &before_nan, sizeof state) == 0);

  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"applies_frequency", applies_frequency},
      {"applies_waveform", applies_waveform},
      {"applies_output_enabled", applies_output_enabled},
      {"rejects_unknown_node_without_mutating_state",
       rejects_unknown_node_without_mutating_state},
      {"rejects_unsupported_parameter_without_mutating_state",
       rejects_unsupported_parameter_without_mutating_state},
      {"rejects_invalid_values_without_mutating_state",
       rejects_invalid_values_without_mutating_state},
  };

  int failures = 0;
  for (const auto& test : tests) {
    if (test.run()) {
      std::printf("PASS %s\n", test.name);
    } else {
      ++failures;
      std::printf("FAIL %s\n", test.name);
    }
  }

  return failures == 0 ? 0 : 1;
}
