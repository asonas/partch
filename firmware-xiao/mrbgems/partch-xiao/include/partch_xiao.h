#ifndef PARTCH_XIAO_H
#define PARTCH_XIAO_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#include "partch_frame_queue.h"

#ifndef PARTCH_XIAO_UART_BAUDRATE
#define PARTCH_XIAO_UART_BAUDRATE 115200u
#endif
#define PARTCH_XIAO_UART_TX_PIN 0u
#define PARTCH_XIAO_UART_RX_PIN 1u
#define PARTCH_XIAO_RX_BUFFER_BYTES 4096u
#define PARTCH_XIAO_TX_BUFFER_BYTES 4096u

#ifdef __cplusplus
extern "C" {
#endif

/* The RP2040 picoruby-uart port exports this primitive, but its shared
 * header currently omits the declaration. Keep the dependency explicit at
 * the native transport boundary rather than relying on implicit C symbols. */
bool UART_is_writable(int unit_num);

bool partch_xiao_uart_init(uint32_t baudrate);
size_t partch_xiao_uart_read(uint8_t* output, size_t capacity);
size_t partch_xiao_uart_write(const uint8_t* input, size_t size);
void partch_xiao_uart_poll(void);
bool partch_xiao_uart_initialized(void);
uint32_t partch_xiao_uart_rx_dropped(void);
uint32_t partch_xiao_uart_tx_dropped(void);
uint32_t partch_xiao_uart_tx_bytes(void);
uint32_t partch_xiao_uart_rx_bytes(void);
uint32_t partch_xiao_uart_frame_dropped(void);
uint32_t partch_xiao_uart_frame_crc_rejected(void);
uint32_t partch_xiao_uart_frame_malformed_rejected(void);
uint32_t partch_xiao_uart_frame_magic_seen(void);
size_t partch_xiao_uart_rx_probe_size(void);
uint8_t partch_xiao_uart_rx_probe_byte(size_t index);
uint32_t partch_xiao_uart_frame_coalesced(void);

#ifdef __cplusplus
}
#endif

#endif
