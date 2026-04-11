#ifndef WM8960_H
#define WM8960_H

#include "hardware/i2c.h"
#include <stdbool.h>

#define WM8960_I2C_ADDR 0x1A

// Register addresses
#define WM8960_REG_LOUT1_VOL    0x02
#define WM8960_REG_ROUT1_VOL    0x03
#define WM8960_REG_CLOCKING1    0x04
#define WM8960_REG_DACCTL1      0x05
#define WM8960_REG_AUDIO_IF     0x07
#define WM8960_REG_RESET        0x0F
#define WM8960_REG_PWR1         0x19
#define WM8960_REG_PWR2         0x1A
#define WM8960_REG_LOUTMIX      0x22
#define WM8960_REG_ROUTMIX      0x25
#define WM8960_REG_PWR3         0x2F
#define WM8960_REG_PLL_N        0x34
#define WM8960_REG_PLL_K1       0x35
#define WM8960_REG_PLL_K2       0x36
#define WM8960_REG_PLL_K3       0x37

bool wm8960_init(i2c_inst_t *i2c);

#endif
