// Partch RP2040 sine-wave output over I2S.
//
// Build with: cmake -DPARTCH_BOARD=xiao_rp2040 (WM8960, default)
//         or: cmake -DPARTCH_BOARD=pico (WM8960)
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11 (PCM5102A)
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11_ruby (PCM5102A + mruby/c)
//
// Xiao RP2040 connections:
//   GP6 (D4/SDA) -> SDA      GP0 (D6) -> DDAT
//   GP7 (D5/SCL) -> SCL      GP2 (D8) -> BCLK
//   3V3 -> 3V3               GP3 (D10) -> DLRC
//   5V  -> VIN               GND -> GND
//
// Pico connections:
//   GP4 (pin6)  -> SDA       GP9  (pin12) -> DDAT
//   GP5 (pin7)  -> SCL       GP10 (pin14) -> BCLK
//   3V3 (pin36) -> 3V3       GP11 (pin15) -> DLRC
//   VBUS (pin40) -> VIN      GND  (pin38) -> GND

#include <stdio.h>
#include <string.h>
#include "pico/stdlib.h"
#include "hardware/i2c.h"
#include "hardware/adc.h"
#include "hardware/pio.h"
#include "hardware/dma.h"
#include "hardware/clocks.h"
#include "hardware/irq.h"

#include "i2s.pio.h"
#include "wm8960.h"
#include "oscillator.h"
#include "ruby_bridge.h"
#include "board_controls.h"

// --- Board-specific pin definitions ---
#if defined(PARTCH_BOARD_pico)

#define PIN_I2C_SDA   4
#define PIN_I2C_SCL   5
#define I2C_INST      i2c0
#define PIN_I2S_DATA  9
#define PIN_I2S_BCLK  10
#define PIN_I2S_LRCK  11   // must be BCLK + 1

#else

#define PIN_I2C_SDA   6
#define PIN_I2C_SCL   7
#define I2C_INST      i2c1
#define PIN_I2S_DATA  0
#define PIN_I2S_BCLK  2
#define PIN_I2S_LRCK  3    // must be BCLK + 1

#endif

#if defined(PARTCH_V11)
#define PIN_POT_1 26
#define PIN_POT_2 27
#define PIN_POT_3 28
#define PIN_POT_4 29
#endif

// Audio buffer: stereo interleaved as packed 32-bit words
// [left_sample << 16 | right_sample]
#define AUDIO_BUF_SAMPLES 256
static uint32_t audio_buf[2][AUDIO_BUF_SAMPLES];

oscillator_t osc;
bool audio_running = false;
static int dma_chan;
static uint8_t current_buf = 0;

static void setup_i2s(void);

static void fill_audio_buffer(uint32_t *buf, uint32_t len) {
    for (uint32_t i = 0; i < len; i++) {
        int16_t sample = oscillator_next(&osc);
        // Pack: left in upper 16 bits, right in lower 16 bits
        buf[i] = ((uint32_t)(uint16_t)sample << 16) | (uint16_t)sample;
    }
}

static volatile uint32_t dma_irq_count = 0;

static void dma_irq_handler(void) {
    dma_hw->ints0 = 1u << dma_chan;  // Clear interrupt
    dma_irq_count++;

    // Switch buffer and start next transfer
    current_buf ^= 1;
    dma_channel_set_read_addr(dma_chan, audio_buf[current_buf], true);

    // Fill the buffer we just finished playing
    fill_audio_buffer(audio_buf[current_buf ^ 1], AUDIO_BUF_SAMPLES);
}

static void setup_i2c(void) {
    i2c_init(I2C_INST, 100 * 1000);  // 100 kHz
    gpio_set_function(PIN_I2C_SDA, GPIO_FUNC_I2C);
    gpio_set_function(PIN_I2C_SCL, GPIO_FUNC_I2C);
    gpio_pull_up(PIN_I2C_SDA);
    gpio_pull_up(PIN_I2C_SCL);
}

#if defined(PARTCH_V11)
void partch_setup_pots(void) {
    adc_init();
    adc_gpio_init(PIN_POT_1);
    adc_gpio_init(PIN_POT_2);
    adc_gpio_init(PIN_POT_3);
    adc_gpio_init(PIN_POT_4);
}

uint16_t partch_read_pot(uint8_t input) {
    adc_select_input(input);
    return adc_read();
}

#if !defined(PARTCH_RUBY)

static float pitch_from_pot(uint16_t value) {
    return 220.0f + (440.0f * value / 4095.0f);
}

static uint8_t harmonic_ratio_from_pot(uint16_t value) {
    return (uint8_t)(2 + ((uint32_t)value * 7 / 4095));
}

static float harmonic_mix_from_pot(uint16_t value) {
    // Keep the fundamental present while making the overtone audible.
    return 0.40f * value / 4095.0f;
}

static float output_level_from_pot(uint16_t value) {
    // PCM5102A is a line-level output; keep headphone tests below full scale.
    return 0.05f + (0.30f * value / 4095.0f);
}

static void run_v11_bringup(void) {
    uint16_t pots[4] = {0};
    uint16_t previous_pots[4] = {UINT16_MAX, UINT16_MAX, UINT16_MAX, UINT16_MAX};
    uint32_t report_countdown = 0;

    oscillator_init(&osc, 440.0f);
    oscillator_set_controls(&osc, 440.0f, 2, 0.0f, 0.20f);
    audio_running = true;
    setup_i2s();
    partch_setup_pots();
    printf("PCM5102A: I2S ready\n");

    while (1) {
        for (uint8_t input = 0; input < 4; input++) {
            pots[input] = partch_read_pot(input);
        }

        bool controls_changed = false;
        for (uint8_t input = 0; input < 4; input++) {
            int32_t change = (int32_t)pots[input] - (int32_t)previous_pots[input];
            if (previous_pots[input] == UINT16_MAX || change > 4 || change < -4) {
                controls_changed = true;
            }
        }
        if (controls_changed) {
            oscillator_set_controls(&osc,
                                    pitch_from_pot(pots[0]),
                                    harmonic_ratio_from_pot(pots[1]),
                                    harmonic_mix_from_pot(pots[2]),
                                    output_level_from_pot(pots[3]));
            memcpy(previous_pots, pots, sizeof(previous_pots));
        }

        if (report_countdown == 0) {
            printf("POTS: VR1=%u VR2=%u VR3=%u VR4=%u FREQ=%.1f Hz HARMONIC=%ux MIX=%u%% LEVEL=%u%%\n",
                   pots[0], pots[1], pots[2], pots[3],
                   pitch_from_pot(pots[0]),
                   harmonic_ratio_from_pot(pots[1]),
                   (uint32_t)(harmonic_mix_from_pot(pots[2]) * 100.0f),
                   (uint32_t)(output_level_from_pot(pots[3]) * 100.0f));
            report_countdown = 10;
        }
        report_countdown--;
        sleep_ms(50);
    }
}
#endif
#endif

static void setup_i2s(void) {
    PIO pio = pio0;
    uint sm = 0;
    uint offset = pio_add_program(pio, &i2s_out_program);

    i2s_out_program_init(pio, sm, offset, PIN_I2S_DATA, PIN_I2S_BCLK);

    // Set PIO clock for target sample rate
    // 16 BCLK per channel, 32 per frame
    // PIO clock = 2 * 32 * SAMPLE_RATE
    float div = (float)clock_get_hz(clk_sys) / (2 * 32 * SAMPLE_RATE);
    pio_sm_set_clkdiv(pio, sm, div);

    // Set up DMA to feed PIO TX FIFO
    dma_chan = dma_claim_unused_channel(true);
    dma_channel_config c = dma_channel_get_default_config(dma_chan);
    channel_config_set_transfer_data_size(&c, DMA_SIZE_32);
    channel_config_set_read_increment(&c, true);
    channel_config_set_write_increment(&c, false);
    channel_config_set_dreq(&c, pio_get_dreq(pio, sm, true));

    dma_channel_configure(
        dma_chan, &c,
        &pio->txf[sm],           // Write to PIO TX FIFO
        audio_buf[0],            // Read from audio buffer
        AUDIO_BUF_SAMPLES,       // Transfer count
        false                    // Don't start yet
    );

    // Enable DMA interrupt
    dma_channel_set_irq0_enabled(dma_chan, true);
    irq_set_exclusive_handler(DMA_IRQ_0, dma_irq_handler);
    irq_set_enabled(DMA_IRQ_0, true);

    // Fill both buffers before starting
    fill_audio_buffer(audio_buf[0], AUDIO_BUF_SAMPLES);
    fill_audio_buffer(audio_buf[1], AUDIO_BUF_SAMPLES);

    // Start DMA and PIO
    dma_channel_set_read_addr(dma_chan, audio_buf[0], true);
    pio_sm_set_enabled(pio, sm, true);
}

int main(void) {
    stdio_init_all();
    sleep_ms(2000);  // Wait for USB serial connection
    printf("Partch: starting\n");

#if defined(PARTCH_BOARD_basic_oscillator_v11)
    run_v11_bringup();
#elif defined(PARTCH_BOARD_basic_oscillator_v11_ruby)
    oscillator_init(&osc, 440.0f);
    oscillator_set_controls(&osc, 440.0f, 2, 0.0f, 0.20f);
    audio_running = true;
    partch_setup_pots();
    setup_i2s();
    printf("PCM5102A: I2S ready (Ruby)\n");

    ruby_bridge_init();
    ruby_bridge_run();

    while (1) {
        tight_loop_contents();
    }
#else
    setup_i2c();
    printf("I2C: initialized\n");

    if (!wm8960_init(I2C_INST)) {
        printf("WM8960: init failed!\n");
        while (1) {
            printf(".");
            sleep_ms(1000);
        }
    }

    oscillator_init(&osc, 0.0f);  // Silent until Ruby sets freq
    setup_i2s();
    printf("I2S: ready\n");

    // Initialize and run Ruby VM
    ruby_bridge_init();
    ruby_bridge_run();

    // Ruby script finished, keep running
    while (1) {
        tight_loop_contents();
    }
#endif
}
