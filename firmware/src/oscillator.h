#ifndef OSCILLATOR_H
#define OSCILLATOR_H

#include <stdint.h>

#define WAVETABLE_SIZE 256
#define SAMPLE_RATE    44100

typedef struct {
    uint32_t phase;       // Fixed-point phase accumulator (16.16)
    uint32_t phase_inc;   // Phase increment per sample
} oscillator_t;

void oscillator_init(oscillator_t *osc, float freq);
void oscillator_set_freq(oscillator_t *osc, float freq);
int16_t oscillator_next(oscillator_t *osc);

#endif
