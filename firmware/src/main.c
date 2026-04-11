// Partch - Phase 1: Sine wave output via I2S to WM8960
// SparkFun Audio Codec Breakout (WM8960) - 24 MHz crystal onboard.
//
// Build with: cmake -DPARTCH_BOARD=xiao_rp2040 (default)
//         or: cmake -DPARTCH_BOARD=pico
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
#include "hardware/pio.h"
#include "hardware/dma.h"
#include "hardware/clocks.h"
#include "hardware/irq.h"

#include "i2s.pio.h"
#include "wm8960.h"
#include "oscillator.h"
#include "ruby_bridge.h"

// --- Board-specific pin definitions ---
#if defined(PARTCH_BOARD_pico)

#define PIN_I2C_SDA   4
#define PIN_I2C_SCL   5
#define I2C_INST      i2c0
#define PIN_I2S_DATA  9
#define PIN_I2S_BCLK  10
#define PIN_I2S_LRCK  11   // must be BCLK + 1

#else  // xiao_rp2040 (default)

#define PIN_I2C_SDA   6
#define PIN_I2C_SCL   7
#define I2C_INST      i2c1
#define PIN_I2S_DATA  0
#define PIN_I2S_BCLK  2
#define PIN_I2S_LRCK  3    // must be BCLK + 1

#endif

// Audio buffer: stereo interleaved as packed 32-bit words
// [left_sample << 16 | right_sample]
#define AUDIO_BUF_SAMPLES 256
static uint32_t audio_buf[2][AUDIO_BUF_SAMPLES];

oscillator_t osc;
bool audio_running = false;
static int dma_chan;
static uint8_t current_buf = 0;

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
}
