#ifndef BOARD_CONTROLS_H
#define BOARD_CONTROLS_H

#include <stdint.h>

void partch_setup_pots(void);
uint16_t partch_read_pot(uint8_t input);

#endif
