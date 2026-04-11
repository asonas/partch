#include "wm8960.h"
#include "pico/stdlib.h"
#include <stdio.h>

// WM8960 uses 7-bit register address + 9-bit data, packed into 2 bytes:
//   byte 0: [reg_addr(6:0) | data(8)]
//   byte 1: [data(7:0)]
static bool wm8960_write_reg(i2c_inst_t *i2c, uint8_t reg, uint16_t val) {
    uint8_t buf[2];
    buf[0] = (reg << 1) | ((val >> 8) & 0x01);
    buf[1] = val & 0xFF;

    int ret = i2c_write_blocking(i2c, WM8960_I2C_ADDR, buf, 2, false);
    if (ret < 0) {
        printf("WM8960: failed to write reg 0x%02X = 0x%03X\n", reg, val);
        return false;
    }
    return true;
}

bool wm8960_init(i2c_inst_t *i2c) {
    printf("WM8960: reset\n");
    if (!wm8960_write_reg(i2c, WM8960_REG_RESET, 0x000)) return false;
    sleep_ms(100);

    // --- Step 1: Power on analog references ---
    printf("WM8960: power on\n");
    // PWR1: VREF only first
    if (!wm8960_write_reg(i2c, WM8960_REG_PWR1, 0x040)) return false;
    sleep_ms(100);
    // PWR1: add VMIDSEL=50k
    if (!wm8960_write_reg(i2c, WM8960_REG_PWR1, 0x0C0)) return false;
    sleep_ms(200);

    // --- Step 2: Configure PLL ---
    // SparkFun board: MCLK = 24 MHz
    // Target SYSCLK = 11.2896 MHz -> 44.1 kHz
    // Datasheet Table 45: PLLPRESCALE=2, N=7, K=0x86C226, SDM=1
    printf("WM8960: PLL config\n");
    if (!wm8960_write_reg(i2c, WM8960_REG_PLL_N, 0x037)) return false;
    if (!wm8960_write_reg(i2c, WM8960_REG_PLL_K1, 0x086)) return false;
    if (!wm8960_write_reg(i2c, WM8960_REG_PLL_K2, 0x0C2)) return false;
    if (!wm8960_write_reg(i2c, WM8960_REG_PLL_K3, 0x026)) return false;

    // PWR2: DACL, DACR, LOUT1, ROUT1, PLL enable
    if (!wm8960_write_reg(i2c, WM8960_REG_PWR2, 0x1E1)) return false;
    sleep_ms(10);  // PLL lock

    // Clocking: CLKSEL=1 (PLL), SYSCLKDIV=10 (÷2)
    if (!wm8960_write_reg(i2c, WM8960_REG_CLOCKING1, 0x005)) return false;

    // --- Step 3: Audio interface ---
    printf("WM8960: audio interface\n");
    // I2S format, 16-bit, slave mode
    if (!wm8960_write_reg(i2c, WM8960_REG_AUDIO_IF, 0x002)) return false;

    // --- Step 4: Output path ---
    printf("WM8960: output path\n");
    // PWR3: output mixer enable
    if (!wm8960_write_reg(i2c, WM8960_REG_PWR3, 0x00C)) return false;

    // DAC unmute
    if (!wm8960_write_reg(i2c, WM8960_REG_DACCTL1, 0x000)) return false;

    // Route DAC to output mixer
    if (!wm8960_write_reg(i2c, WM8960_REG_LOUTMIX, 0x100)) return false;
    if (!wm8960_write_reg(i2c, WM8960_REG_ROUTMIX, 0x100)) return false;

    // --- Step 5: Headphone volume ---
    if (!wm8960_write_reg(i2c, WM8960_REG_LOUT1_VOL, 0x179)) return false;
    if (!wm8960_write_reg(i2c, WM8960_REG_ROUT1_VOL, 0x179)) return false;

    printf("WM8960: ready (PLL, I2S, 44.1kHz)\n");
    return true;
}
