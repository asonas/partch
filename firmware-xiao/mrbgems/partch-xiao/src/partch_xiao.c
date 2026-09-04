#include "partch_xiao.h"

#include <mruby.h>
#include <mruby/presym.h>
#include <mruby/string.h>

#include "uart.h"

#define PARTCH_XIAO_TX_RING_MASK (PARTCH_XIAO_TX_BUFFER_BYTES - 1u)

static uint8_t tx_buffer[PARTCH_XIAO_TX_BUFFER_BYTES];
static volatile uint16_t tx_head;
static volatile uint16_t tx_tail;
static volatile uint32_t tx_bytes;
static volatile uint32_t rx_bytes;
static volatile uint32_t tx_dropped;
static PartchFrameQueue rx_frames;
static bool uart_initialized;

static uint16_t
ring_count(uint16_t head, uint16_t tail, uint16_t mask)
{
  return (uint16_t)((head - tail) & mask);
}

static void
drain_tx(void)
{
  while (tx_tail != tx_head && UART_is_writable(0)) {
    uint8_t byte = tx_buffer[tx_tail];
    UART_write_blocking(0, &byte, 1);
    tx_bytes++;
    tx_tail = (uint16_t)((tx_tail + 1u) & PARTCH_XIAO_TX_RING_MASK);
  }
}

bool
partch_xiao_uart_init(uint32_t baudrate)
{
  if (uart_initialized) return true;

  if (UART_unit_open(0, PARTCH_XIAO_RX_BUFFER_BYTES) != UART_ERROR_NONE) {
    return false;
  }
  UART_open(0, PARTCH_XIAO_UART_TX_PIN, PARTCH_XIAO_UART_RX_PIN);
  UART_set_baudrate(0, baudrate);
  UART_set_format(0, 8, 1, PARITY_NONE);
  UART_set_flow_control(0, false, false);
  partch_frame_queue_init(&rx_frames);
  uart_initialized = true;
  return true;
}

static void
drain_rx_frames(void)
{
  uint8_t byte;

  if (!uart_initialized) return;
  while (!partch_frame_queue_has_pending(&rx_frames) &&
         UART_bytes_available(0) > 0) {
    if (UART_read(0, &byte, 1u) != 1u) break;
    rx_bytes++;
    partch_frame_queue_feed(&rx_frames, &byte, 1u);
  }
}

size_t
partch_xiao_uart_read(uint8_t* output, size_t capacity)
{
  if (!uart_initialized || output == NULL || capacity == 0) return 0;

  drain_rx_frames();
  return partch_frame_queue_pop(&rx_frames, output, capacity);
}

size_t
partch_xiao_uart_write(const uint8_t* input, size_t size)
{
  if (!uart_initialized || input == NULL || size == 0) return 0;

  uint16_t used = ring_count(tx_head, tx_tail, PARTCH_XIAO_TX_RING_MASK);
  uint16_t available = (uint16_t)(PARTCH_XIAO_TX_BUFFER_BYTES - 1u - used);
  if (size > available) {
    tx_dropped++;
    return 0;
  }

  size_t index = 0;
  while (index < size) {
    tx_buffer[tx_head] = input[index++];
    tx_head = (uint16_t)((tx_head + 1u) & PARTCH_XIAO_TX_RING_MASK);
  }
  drain_tx();
  return size;
}

void
partch_xiao_uart_poll(void)
{
  if (uart_initialized) {
    drain_rx_frames();
    drain_tx();
  }
}

bool
partch_xiao_uart_initialized(void)
{
  return uart_initialized;
}

uint32_t
partch_xiao_uart_rx_dropped(void)
{
  return UART_rxOverflowCount(0);
}

uint32_t
partch_xiao_uart_tx_dropped(void)
{
  return tx_dropped;
}

uint32_t
partch_xiao_uart_tx_bytes(void)
{
  return tx_bytes;
}

uint32_t
partch_xiao_uart_rx_bytes(void)
{
  return rx_bytes;
}

uint32_t
partch_xiao_uart_frame_dropped(void)
{
  return partch_frame_queue_dropped(&rx_frames);
}

uint32_t
partch_xiao_uart_frame_crc_rejected(void)
{
  return rx_frames.crc_rejected;
}

uint32_t
partch_xiao_uart_frame_malformed_rejected(void)
{
  return partch_frame_queue_malformed_rejected(&rx_frames);
}

uint32_t
partch_xiao_uart_frame_magic_seen(void)
{
  return partch_frame_queue_magic_seen(&rx_frames);
}

size_t
partch_xiao_uart_rx_probe_size(void)
{
  return partch_frame_queue_probe_size(&rx_frames);
}

uint8_t
partch_xiao_uart_rx_probe_byte(size_t index)
{
  return partch_frame_queue_probe_byte(&rx_frames, index);
}

uint32_t
partch_xiao_uart_frame_coalesced(void)
{
  return rx_frames.pot_coalesced;
}

static mrb_value
mrb_partch_xiao_open(mrb_state* mrb, mrb_value self)
{
  mrb_int baudrate = PARTCH_XIAO_UART_BAUDRATE;
  mrb_get_args(mrb, "|i", &baudrate);
  if (baudrate <= 0 || !partch_xiao_uart_init((uint32_t)baudrate)) {
    mrb_raise(mrb, E_RUNTIME_ERROR, "XIAO UART initialization failed");
  }
  return mrb_true_value();
}

static mrb_value
mrb_partch_xiao_read_nonblock(mrb_state* mrb, mrb_value self)
{
  mrb_int requested = 1024;
  uint8_t buffer[PARTCH_FRAME_MAX_BYTES];
  mrb_get_args(mrb, "|i", &requested);
  if (requested <= 0) return mrb_nil_value();
  if (requested > (mrb_int)sizeof(buffer)) requested = sizeof(buffer);

  size_t count = partch_xiao_uart_read(buffer, (size_t)requested);
  if (count == 0) return mrb_nil_value();
  return mrb_str_new(mrb, (const char*)buffer, (mrb_int)count);
}

static mrb_value
mrb_partch_xiao_write_nonblock(mrb_state* mrb, mrb_value self)
{
  mrb_value value;
  mrb_get_args(mrb, "S", &value);
  return mrb_fixnum_value(partch_xiao_uart_write(
      (const uint8_t*)RSTRING_PTR(value), (size_t)RSTRING_LEN(value)));
}

static mrb_value
mrb_partch_xiao_initialized(mrb_state* mrb, mrb_value self)
{
  return mrb_bool_value(partch_xiao_uart_initialized());
}

static mrb_value
mrb_partch_xiao_poll(mrb_state* mrb, mrb_value self)
{
  partch_xiao_uart_poll();
  return mrb_nil_value();
}

static mrb_value
mrb_partch_xiao_rx_dropped(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_rx_dropped());
}

static mrb_value
mrb_partch_xiao_tx_dropped(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_tx_dropped());
}

static mrb_value
mrb_partch_xiao_tx_bytes(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_tx_bytes());
}

static mrb_value
mrb_partch_xiao_rx_bytes(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_rx_bytes());
}

static mrb_value
mrb_partch_xiao_frame_dropped(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_frame_dropped());
}

static mrb_value
mrb_partch_xiao_frame_crc_rejected(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_frame_crc_rejected());
}

static mrb_value
mrb_partch_xiao_frame_malformed_rejected(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value(
      (mrb_int)partch_xiao_uart_frame_malformed_rejected());
}

static mrb_value
mrb_partch_xiao_frame_magic_seen(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_frame_magic_seen());
}

static mrb_value
mrb_partch_xiao_rx_probe_size(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_rx_probe_size());
}

static mrb_value
mrb_partch_xiao_rx_probe_byte(mrb_state* mrb, mrb_value self)
{
  mrb_int index;
  mrb_get_args(mrb, "i", &index);
  if (index < 0) return mrb_fixnum_value(0);
  return mrb_fixnum_value(
      (mrb_int)partch_xiao_uart_rx_probe_byte((size_t)index));
}

static mrb_value
mrb_partch_xiao_frame_coalesced(mrb_state* mrb, mrb_value self)
{
  return mrb_fixnum_value((mrb_int)partch_xiao_uart_frame_coalesced());
}

void
mrb_partch_xiao_gem_init(mrb_state* mrb)
{
  struct RClass* module = mrb_define_module_id(mrb, MRB_SYM(PartchXiao));
  mrb_define_module_function_id(mrb, module, MRB_SYM(open),
                                mrb_partch_xiao_open, MRB_ARGS_OPT(1));
  mrb_define_module_function_id(mrb, module, MRB_SYM(read_nonblock),
                                mrb_partch_xiao_read_nonblock, MRB_ARGS_OPT(1));
  mrb_define_module_function_id(mrb, module, MRB_SYM(write_nonblock),
                                mrb_partch_xiao_write_nonblock, MRB_ARGS_REQ(1));
  mrb_define_module_function_id(mrb, module, MRB_SYM(initialized),
                                mrb_partch_xiao_initialized, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(poll),
                                mrb_partch_xiao_poll, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(rx_dropped),
                                mrb_partch_xiao_rx_dropped, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(tx_dropped),
                                mrb_partch_xiao_tx_dropped, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(tx_bytes),
                                mrb_partch_xiao_tx_bytes, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(rx_bytes),
                                mrb_partch_xiao_rx_bytes, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(frame_dropped),
                                mrb_partch_xiao_frame_dropped, MRB_ARGS_NONE());
  mrb_define_module_function_id(mrb, module, MRB_SYM(frame_crc_rejected),
                                mrb_partch_xiao_frame_crc_rejected, MRB_ARGS_NONE());
  mrb_define_module_function_id(
      mrb, module, MRB_SYM(frame_malformed_rejected),
      mrb_partch_xiao_frame_malformed_rejected, MRB_ARGS_NONE());
  mrb_define_module_function_id(
      mrb, module, MRB_SYM(frame_magic_seen),
      mrb_partch_xiao_frame_magic_seen, MRB_ARGS_NONE());
  mrb_define_module_function_id(
      mrb, module, MRB_SYM(rx_probe_size),
      mrb_partch_xiao_rx_probe_size, MRB_ARGS_NONE());
  mrb_define_module_function_id(
      mrb, module, MRB_SYM(rx_probe_byte),
      mrb_partch_xiao_rx_probe_byte, MRB_ARGS_REQ(1));
  mrb_define_module_function_id(mrb, module, MRB_SYM(frame_coalesced),
                                mrb_partch_xiao_frame_coalesced, MRB_ARGS_NONE());
}

void
mrb_partch_xiao_gem_final(mrb_state* mrb)
{
}
