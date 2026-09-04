#ifndef OSCILLATOR_H
#define OSCILLATOR_H

#include <stdint.h>

#define WAVETABLE_SIZE 256
#define SAMPLE_RATE    44100

typedef struct {
    uint32_t phase;       // Fixed-point phase accumulator (16.16)
    uint32_t phase_inc;   // Phase increment per sample
    uint32_t harmonic_phase;
    uint32_t harmonic_phase_inc;
    uint16_t harmonic_mix; // Q15: 0 = fundamental only, 32767 = harmonic only
    uint16_t output_level; // Q15: 32767 = full scale
    uint8_t harmonic_ratio;
    float harmonic_detune;
} oscillator_t;

void oscillator_init(oscillator_t *osc, float freq);
void oscillator_set_freq(oscillator_t *osc, float freq);
void oscillator_set_harmonic_ratio(oscillator_t *osc, uint8_t harmonic_ratio);
void oscillator_set_harmonic_detune(oscillator_t *osc, float cents);
void oscillator_set_harmonic_mix(oscillator_t *osc, float harmonic_mix);
void oscillator_set_output_level(oscillator_t *osc, float output_level);
void oscillator_set_controls(oscillator_t *osc, float freq, uint8_t harmonic_ratio,
                             float harmonic_mix, float output_level);
int16_t oscillator_next(oscillator_t *osc);

#endif
