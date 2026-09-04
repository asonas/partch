// Partch RP2040 sine-wave output over I2S.
//
// Build with: cmake -DPARTCH_BOARD=xiao_rp2040 (WM8960, default)
//         or: cmake -DPARTCH_BOARD=pico (WM8960)
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11 (PCM5102A)
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11_ruby (PCM5102A + mruby/c)
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11_midi_monitor
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11_kick_test
//         or: cmake -DPARTCH_BOARD=basic_oscillator_v11_midi_kick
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
#include "hardware/uart.h"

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
#define PIN_MIDI_RX 1
#define PIN_MIDI_LED 4
#endif

#if defined(PARTCH_MIDI_MONITOR)
static void run_midi_monitor(void) {
    uart_init(uart0, 31250);
    gpio_set_function(PIN_MIDI_RX, GPIO_FUNC_UART);
    uart_set_format(uart0, 8, 1, UART_PARITY_NONE);
    uart_set_fifo_enabled(uart0, true);

    gpio_init(PIN_MIDI_LED);
    gpio_set_dir(PIN_MIDI_LED, GPIO_OUT);
    gpio_put(PIN_MIDI_LED, false);

    for (int i = 0; i < 3; i++) {
        gpio_put(PIN_MIDI_LED, true);
        sleep_ms(150);
        gpio_put(PIN_MIDI_LED, false);
        sleep_ms(150);
    }

    printf("MIDI monitor: UART0 RX on GP1 at 31250 baud\n");

    uint64_t led_off_at = 0;
    uint64_t heartbeat_at = time_us_64() + 1000000;
    while (1) {
        uint64_t now = time_us_64();
        if (led_off_at != 0 && now >= led_off_at) {
            gpio_put(PIN_MIDI_LED, false);
            led_off_at = 0;
        }

        while (uart_is_readable(uart0)) {
            uint8_t byte = uart_getc(uart0);
            gpio_put(PIN_MIDI_LED, true);
            led_off_at = now + 20000;
            printf("MIDI RX: %02X\n", byte);
        }

        if (now >= heartbeat_at) {
            printf("MIDI monitor alive: GP1=%d\n", gpio_get(PIN_MIDI_RX));
            heartbeat_at = now + 1000000;
        }

        tight_loop_contents();
    }
}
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

static uint8_t harmonic_ratio_from_pot(uint16_t value) {
    return (uint8_t)(2 + ((uint32_t)value * 7 / 4095));
}

static float harmonic_mix_from_pot(uint16_t value) {
    // Keep the fundamental present while making the overtone audible.
    return 0.40f * value / 4095.0f;
}

static float harmonic_detune_from_pot(uint16_t value) {
    return -50.0f + (100.0f * value / 4095.0f);
}

static uint32_t release_ms_from_pot(uint16_t value) {
    return 5 + ((uint32_t)value * 1995 / 4095);
}

typedef struct {
    uint8_t running_status;
    uint8_t data[2];
    uint8_t data_count;
    uint8_t channel;
    uint8_t active_note;
    uint8_t velocity;
    bool gate;
} midi_state_t;

static float frequency_from_midi_note(uint8_t note) {
    static const float octave_zero[12] = {
        8.175799f, 8.661957f, 9.177024f, 9.722718f,
        10.300861f, 10.913382f, 11.562326f, 12.249857f,
        12.978272f, 13.750000f, 14.567618f, 15.433853f,
    };
    return octave_zero[note % 12] * (float)(1u << (note / 12));
}

static uint8_t midi_message_data_length(uint8_t status) {
    uint8_t type = status & 0xf0;
    return (type == 0xc0 || type == 0xd0) ? 1 : 2;
}

static bool midi_process_byte(midi_state_t *midi, uint8_t byte) {
    if (byte >= 0xf8) {
        return false;
    }
    if (byte & 0x80) {
        if (byte >= 0xf0) {
            midi->running_status = 0;
        } else {
            midi->running_status = byte;
        }
        midi->data_count = 0;
        return false;
    }
    if (midi->running_status == 0) {
        return false;
    }

    midi->data[midi->data_count++] = byte;
    if (midi->data_count < midi_message_data_length(midi->running_status)) {
        return false;
    }
    midi->data_count = 0;

    uint8_t type = midi->running_status & 0xf0;
    if ((midi->running_status & 0x0f) != midi->channel) {
        return false;
    }
    if (type == 0x90 && midi->data[1] != 0) {
        midi->active_note = midi->data[0];
        midi->velocity = midi->data[1];
        midi->gate = true;
        return true;
    }
    if ((type == 0x80 || (type == 0x90 && midi->data[1] == 0)) &&
        midi->gate && midi->data[0] == midi->active_note) {
        midi->gate = false;
        return true;
    }
    return false;
}

static void setup_midi(void) {
    uart_init(uart0, 31250);
    gpio_set_function(PIN_MIDI_RX, GPIO_FUNC_UART);
    uart_set_format(uart0, 8, 1, UART_PARITY_NONE);
    uart_set_fifo_enabled(uart0, true);

    gpio_init(PIN_MIDI_LED);
    gpio_set_dir(PIN_MIDI_LED, GPIO_OUT);
    gpio_put(PIN_MIDI_LED, false);
}

static void run_v11_bringup(void) {
    uint16_t pots[4] = {0};
    uint16_t previous_pots[4] = {UINT16_MAX, UINT16_MAX, UINT16_MAX, UINT16_MAX};
    uint32_t report_countdown = 0;
    uint64_t led_off_at = 0;
    uint64_t next_release_step_at = 0;
    float output_level = 0.0f;
    float release_step = 0.0f;
    midi_state_t midi = {.channel = 3};

    oscillator_init(&osc, 440.0f);
    oscillator_set_controls(&osc, 440.0f, 2, 0.0f, 0.0f);
    audio_running = true;
    setup_i2s();
    partch_setup_pots();
    setup_midi();
    printf("PCM5102A: I2S ready; MIDI: UART0 RX on GP1 at 31250 baud\n");

    while (1) {
        uint64_t now = time_us_64();
        if (led_off_at != 0 && now >= led_off_at) {
            gpio_put(PIN_MIDI_LED, false);
            led_off_at = 0;
        }

        while (uart_is_readable(uart0)) {
            uint8_t byte = uart_getc(uart0);
            gpio_put(PIN_MIDI_LED, true);
            led_off_at = now + 20000;
            if (midi_process_byte(&midi, byte)) {
                oscillator_set_freq(&osc, frequency_from_midi_note(midi.active_note));
                if (midi.gate) {
                    output_level = 0.30f * midi.velocity / 127.0f;
                    release_step = 0.0f;
                } else {
                    uint32_t release_ms = release_ms_from_pot(pots[3]);
                    release_step = output_level / release_ms;
                    next_release_step_at = now + 1000;
                }
                oscillator_set_output_level(&osc, output_level);
            }
        }

        if (!midi.gate && output_level > 0.0f && now >= next_release_step_at) {
            output_level -= release_step;
            if (output_level < 0.0f) {
                output_level = 0.0f;
            }
            oscillator_set_output_level(&osc, output_level);
            next_release_step_at = now + 1000;
        }

        if (report_countdown == 0) {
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
                oscillator_set_harmonic_detune(&osc, harmonic_detune_from_pot(pots[0]));
                oscillator_set_harmonic_ratio(&osc, harmonic_ratio_from_pot(pots[1]));
                oscillator_set_harmonic_mix(&osc, harmonic_mix_from_pot(pots[2]));
                memcpy(previous_pots, pots, sizeof(previous_pots));
            }

            printf("POTS: VR1=%u VR2=%u VR3=%u VR4=%u MIDI_NOTE=%u GATE=%u DETUNE=%dct HARMONIC=%ux MIX=%u%% RELEASE=%ums\n",
                   pots[0], pots[1], pots[2], pots[3], midi.active_note, midi.gate,
                   (int)harmonic_detune_from_pot(pots[0]),
                   harmonic_ratio_from_pot(pots[1]),
                   (uint32_t)(harmonic_mix_from_pot(pots[2]) * 100.0f),
                   release_ms_from_pot(pots[3]));
            report_countdown = 50;
        }
        report_countdown--;
        sleep_ms(1);
    }
}

#if defined(PARTCH_MIDI_KICK)
static void run_v11_midi_kick(void) {
    midi_state_t midi = {.channel = 7};
    uint8_t kick_step = 20;
    uint8_t kick_velocity = 0;
    uint64_t next_kick_step_at = 0;
    uint64_t led_off_at = 0;

    oscillator_init(&osc, 100.0f);
    oscillator_set_controls(&osc, 100.0f, 2, 0.0f, 0.0f);
    audio_running = true;
    setup_i2s();
    setup_midi();
    printf("PCM5102A: MIDI kick ready on UART0 RX GP1\n");

    while (1) {
        uint64_t now = time_us_64();
        if (led_off_at != 0 && now >= led_off_at) {
            gpio_put(PIN_MIDI_LED, false);
            led_off_at = 0;
        }

        while (uart_is_readable(uart0)) {
            if (midi_process_byte(&midi, uart_getc(uart0)) && midi.gate) {
                kick_step = 0;
                kick_velocity = midi.velocity;
                next_kick_step_at = now;
                gpio_put(PIN_MIDI_LED, true);
                led_off_at = now + 30000;
            }
        }

        if (kick_step < 20 && now >= next_kick_step_at) {
            float level = 0.30f * kick_velocity / 127.0f;
            for (uint8_t i = 0; i < kick_step; i++) {
                level *= 0.78f;
            }
            oscillator_set_freq(&osc, 45.0f + 55.0f * (19 - kick_step) / 19.0f);
            oscillator_set_output_level(&osc, level);
            kick_step++;
            next_kick_step_at = now + 10000;
            if (kick_step == 20) {
                oscillator_set_output_level(&osc, 0.0f);
            }
        }

        tight_loop_contents();
    }
}
#endif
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

#if defined(PARTCH_KICK_TEST)
static void run_v11_kick_test(void) {
    oscillator_init(&osc, 100.0f);
    oscillator_set_controls(&osc, 100.0f, 2, 0.0f, 0.0f);
    audio_running = true;
    setup_i2s();
    printf("PCM5102A: periodic kick test ready\n");

    while (1) {
        float level = 0.30f;
        for (uint8_t step = 0; step < 20; step++) {
            oscillator_set_freq(&osc, 45.0f + 55.0f * (19 - step) / 19.0f);
            oscillator_set_output_level(&osc, level);
            level *= 0.78f;
            sleep_ms(10);
        }
        oscillator_set_output_level(&osc, 0.0f);
        sleep_ms(300);
    }
}
#endif

int main(void) {
    stdio_init_all();
    sleep_ms(2000);  // Wait for USB serial connection
    printf("Partch: starting\n");

#if defined(PARTCH_MIDI_MONITOR)
    run_midi_monitor();
#elif defined(PARTCH_KICK_TEST)
    run_v11_kick_test();
#elif defined(PARTCH_MIDI_KICK)
    run_v11_midi_kick();
#elif defined(PARTCH_BOARD_basic_oscillator_v11)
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
