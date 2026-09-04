#include "oscillator.h"

#include <math.h>

// 256-entry sine wavetable, 16-bit signed
static const int16_t sine_table[WAVETABLE_SIZE] = {
        0,    804,   1607,   2410,   3211,   4011,   4807,   5601,
     6392,   7179,   7961,   8739,   9511,  10278,  11038,  11792,
    12539,  13278,  14009,  14732,  15446,  16150,  16845,  17530,
    18204,  18867,  19519,  20159,  20787,  21402,  22004,  22594,
    23169,  23731,  24278,  24811,  25329,  25831,  26318,  26789,
    27244,  27683,  28105,  28510,  28897,  29268,  29621,  29955,
    30272,  30571,  30851,  31113,  31356,  31580,  31785,  31970,
    32137,  32284,  32412,  32520,  32609,  32678,  32727,  32757,
    32767,  32757,  32727,  32678,  32609,  32520,  32412,  32284,
    32137,  31970,  31785,  31580,  31356,  31113,  30851,  30571,
    30272,  29955,  29621,  29268,  28897,  28510,  28105,  27683,
    27244,  26789,  26318,  25831,  25329,  24811,  24278,  23731,
    23169,  22594,  22004,  21402,  20787,  20159,  19519,  18867,
    18204,  17530,  16845,  16150,  15446,  14732,  14009,  13278,
    12539,  11792,  11038,  10278,   9511,   8739,   7961,   7179,
     6392,   5601,   4807,   4011,   3211,   2410,   1607,    804,
        0,   -804,  -1607,  -2410,  -3211,  -4011,  -4807,  -5601,
    -6392,  -7179,  -7961,  -8739,  -9511, -10278, -11038, -11792,
   -12539, -13278, -14009, -14732, -15446, -16150, -16845, -17530,
   -18204, -18867, -19519, -20159, -20787, -21402, -22004, -22594,
   -23169, -23731, -24278, -24811, -25329, -25831, -26318, -26789,
   -27244, -27683, -28105, -28510, -28897, -29268, -29621, -29955,
   -30272, -30571, -30851, -31113, -31356, -31580, -31785, -31970,
   -32137, -32284, -32412, -32520, -32609, -32678, -32727, -32757,
   -32767, -32757, -32727, -32678, -32609, -32520, -32412, -32284,
   -32137, -31970, -31785, -31580, -31356, -31113, -30851, -30571,
   -30272, -29955, -29621, -29268, -28897, -28510, -28105, -27683,
   -27244, -26789, -26318, -25831, -25329, -24811, -24278, -23731,
   -23169, -22594, -22004, -21402, -20787, -20159, -19519, -18867,
   -18204, -17530, -16845, -16150, -15446, -14732, -14009, -13278,
   -12539, -11792, -11038, -10278,  -9511,  -8739,  -7961,  -7179,
    -6392,  -5601,  -4807,  -4011,  -3211,  -2410,  -1607,   -804,
};

void oscillator_init(oscillator_t *osc, float freq) {
    osc->phase = 0;
    osc->harmonic_phase = 0;
    osc->harmonic_mix = 0;
    osc->output_level = 32767;
    osc->harmonic_ratio = 2;
    osc->harmonic_detune = 0.0f;
    oscillator_set_freq(osc, freq);
}

static void update_harmonic_phase_inc(oscillator_t *osc) {
    float detune_ratio = powf(2.0f, osc->harmonic_detune / 1200.0f);
    osc->harmonic_phase_inc =
        (uint32_t)(osc->phase_inc * osc->harmonic_ratio * detune_ratio);
}

void oscillator_set_freq(oscillator_t *osc, float freq) {
    // phase_inc = (WAVETABLE_SIZE * freq / SAMPLE_RATE) in 16.16 fixed-point
    osc->phase_inc = (uint32_t)((freq * WAVETABLE_SIZE * 65536.0f) / SAMPLE_RATE);
    update_harmonic_phase_inc(osc);
}

static uint16_t unit_to_q15(float value) {
    if (value <= 0.0f) {
        return 0;
    }
    if (value >= 1.0f) {
        return 32767;
    }
    return (uint16_t)(value * 32767.0f);
}

void oscillator_set_harmonic_ratio(oscillator_t *osc, uint8_t harmonic_ratio) {
    if (harmonic_ratio < 2) {
        harmonic_ratio = 2;
    } else if (harmonic_ratio > 8) {
        harmonic_ratio = 8;
    }

    osc->harmonic_ratio = harmonic_ratio;
    update_harmonic_phase_inc(osc);
}

void oscillator_set_harmonic_detune(oscillator_t *osc, float cents) {
    osc->harmonic_detune = cents;
    update_harmonic_phase_inc(osc);
}

void oscillator_set_harmonic_mix(oscillator_t *osc, float harmonic_mix) {
    osc->harmonic_mix = unit_to_q15(harmonic_mix);
}

void oscillator_set_output_level(oscillator_t *osc, float output_level) {
    osc->output_level = unit_to_q15(output_level);
}

void oscillator_set_controls(oscillator_t *osc, float freq, uint8_t harmonic_ratio,
                             float harmonic_mix, float output_level) {
    oscillator_set_harmonic_ratio(osc, harmonic_ratio);
    oscillator_set_harmonic_mix(osc, harmonic_mix);
    oscillator_set_output_level(osc, output_level);
    oscillator_set_freq(osc, freq);
}

int16_t oscillator_next(oscillator_t *osc) {
    // Upper 8 bits of the 16.16 phase = wavetable index
    uint8_t idx = (osc->phase >> 16) & 0xFF;
    uint8_t harmonic_idx = (osc->harmonic_phase >> 16) & 0xFF;
    osc->phase += osc->phase_inc;
    osc->harmonic_phase += osc->harmonic_phase_inc;

    int32_t fundamental = sine_table[idx];
    int32_t harmonic = sine_table[harmonic_idx];
    int32_t mixed = (fundamental * (32767 - osc->harmonic_mix) +
                     harmonic * osc->harmonic_mix) / 32767;
    return (int16_t)((mixed * osc->output_level) / 32767);
}
