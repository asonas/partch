#pragma once

#include <cstdint>

enum class DspCommandType : uint8_t { SetParameter };
enum class DspParameter : uint8_t { Frequency, Waveform, OutputEnabled };

struct DspCommand {
  DspCommandType type;
  uint16_t node_id;
  DspParameter parameter;
  float value;
};
