#include "partch_frame_queue.h"

#include <assert.h>
#include <stdio.h>
#include <string.h>

static uint32_t
crc32(const uint8_t *bytes, size_t size)
{
  uint32_t value = 0xffffffffu;
  size_t index = 0;
  while (index < size) {
    uint8_t bit;
    value ^= bytes[index++];
    bit = 0;
    while (bit < 8u) {
      value = (value >> 1) ^ ((value & 1u) ? 0xedb88320u : 0u);
      bit++;
    }
  }
  return ~value;
}

static size_t
frame(uint8_t *output, uint8_t type, uint32_t sequence,
      const uint8_t *payload, size_t payload_size)
{
  uint32_t crc;
  memset(output, 0, PARTCH_FRAME_HEADER_BYTES + payload_size);
  memcpy(output, "PTCH", 4);
  output[4] = 1;
  output[5] = type;
  output[6] = PARTCH_FRAME_HEADER_BYTES;
  output[8] = (uint8_t)sequence;
  output[9] = (uint8_t)(sequence >> 8);
  output[10] = (uint8_t)(sequence >> 16);
  output[11] = (uint8_t)(sequence >> 24);
  output[12] = (uint8_t)payload_size;
  output[13] = (uint8_t)(payload_size >> 8);
  output[14] = (uint8_t)(payload_size >> 16);
  output[15] = (uint8_t)(payload_size >> 24);
  memcpy(output + PARTCH_FRAME_HEADER_BYTES, payload, payload_size);
  crc = crc32(payload, payload_size);
  output[16] = (uint8_t)crc;
  output[17] = (uint8_t)(crc >> 8);
  output[18] = (uint8_t)(crc >> 16);
  output[19] = (uint8_t)(crc >> 24);
  return PARTCH_FRAME_HEADER_BYTES + payload_size;
}

static uint8_t
frame_type(const uint8_t *bytes)
{
  return bytes[5];
}

static uint32_t
frame_sequence(const uint8_t *bytes)
{
  return (uint32_t)bytes[8] |
         ((uint32_t)bytes[9] << 8) |
         ((uint32_t)bytes[10] << 16) |
         ((uint32_t)bytes[11] << 24);
}

static void
test_ack_precedes_pot_pressure(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {0};
  size_t size;
  uint8_t index = 0;

  partch_frame_queue_init(&queue);
  while (index < PARTCH_FRAME_QUEUE_POT_CAPACITY) {
    payload[0] = index++;
    size = frame(wire, 0x22, index, payload, sizeof(payload));
    partch_frame_queue_feed(&queue, wire, size);
  }
  payload[0] = 0;
  size = frame(wire, 0x22, 100, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  size = frame(wire, 0x7f, 200, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);

  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(size == PARTCH_FRAME_HEADER_BYTES + sizeof(payload));
  assert(frame_type(output) == 0x7f);
  assert(frame_sequence(output) == 200);
}

static void
test_same_pot_keeps_latest(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {2, 0, 0, 0, 10, 0, 0, 0};
  size_t size;

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x22, 1, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  payload[4] = 20;
  size = frame(wire, 0x22, 2, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);

  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(size > PARTCH_FRAME_HEADER_BYTES + 4u);
  assert(frame_sequence(output) == 2);
  assert(output[PARTCH_FRAME_HEADER_BYTES + 4u] == 20);
  assert(queue.pot_coalesced == 1);
}

static void
test_graph_is_not_evicted_by_pot(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {0};
  size_t size;
  uint8_t index = 0;

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x16, 42, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  while (index < PARTCH_FRAME_QUEUE_POT_CAPACITY) {
    payload[0] = index++;
    size = frame(wire, 0x22, index, payload, sizeof(payload));
    partch_frame_queue_feed(&queue, wire, size);
  }

  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(size == PARTCH_FRAME_HEADER_BYTES + sizeof(payload));
  assert(frame_type(output) == 0x16);
  assert(frame_sequence(output) == 42);
}

static void
test_graph_burst_does_not_drop_ack(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {0};
  size_t size;
  uint8_t index = 0;

  partch_frame_queue_init(&queue);
  while (index < PARTCH_FRAME_QUEUE_HIGH_CAPACITY) {
    size = frame(wire, 0x16, 100u + index++, payload, sizeof(payload));
    partch_frame_queue_feed(&queue, wire, size);
  }
  size = frame(wire, 0x7f, 200, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);

  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(size == PARTCH_FRAME_HEADER_BYTES + sizeof(payload));
  assert(frame_type(output) == 0x7f);
  assert(frame_sequence(output) == 200);
}

static void
test_control_overflow_keeps_latest_frame(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {0};
  size_t size;

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x7f, 1, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  size = frame(wire, 0x80, 2, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  size = frame(wire, 0x7f, 3, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);

  assert(queue.dropped_high == 1);
  assert(partch_frame_queue_dropped(&queue) == 1);
  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(size == PARTCH_FRAME_HEADER_BYTES + sizeof(payload));
  assert(frame_sequence(output) == 2);
  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(size == PARTCH_FRAME_HEADER_BYTES + sizeof(payload));
  assert(frame_sequence(output) == 3);
}

static void
test_pop_order_is_control_graph_normal_pot(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {0};
  size_t size;

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x16, 1, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  size = frame(wire, 0x30, 2, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  size = frame(wire, 0x22, 3, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);
  size = frame(wire, 0x7f, 4, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, size);

  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(frame_sequence(output) == 4);
  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(frame_sequence(output) == 1);
  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(frame_sequence(output) == 2);
  size = partch_frame_queue_pop(&queue, output, sizeof(output));
  assert(frame_sequence(output) == 3);
}

static void
test_incomplete_and_bad_crc_frames_are_not_queued(void)
{
  PartchFrameQueue queue;
  uint8_t wire[PARTCH_FRAME_MAX_BYTES];
  uint8_t output[PARTCH_FRAME_MAX_BYTES];
  uint8_t payload[8] = {0};
  size_t size;

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x7f, 1, payload, sizeof(payload));
  partch_frame_queue_feed(&queue, wire, 10);
  assert(partch_frame_queue_magic_seen(&queue) == 1);
  assert(partch_frame_queue_pop(&queue, output, sizeof(output)) == 0);
  partch_frame_queue_feed(&queue, wire + 10, size - 10);
  assert(partch_frame_queue_pop(&queue, output, sizeof(output)) == size);

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x7f, 2, payload, sizeof(payload));
  wire[size - 1] ^= 1;
  partch_frame_queue_feed(&queue, wire, size);
  assert(partch_frame_queue_pop(&queue, output, sizeof(output)) == 0);
  assert(queue.crc_rejected == 1);

  partch_frame_queue_init(&queue);
  size = frame(wire, 0x7f, 3, payload, sizeof(payload));
  wire[12] = 0xff;
  wire[13] = 0xff;
  wire[14] = 0xff;
  wire[15] = 0xff;
  partch_frame_queue_feed(&queue, wire, size);
  assert(partch_frame_queue_pop(&queue, output, sizeof(output)) == 0);
  assert(partch_frame_queue_malformed_rejected(&queue) == 1);
}

static void
test_probe_captures_raw_input_bytes(void)
{
  PartchFrameQueue queue;
  const uint8_t input[] = {0x00, 0x50, 0x54, 0x43, 0x48, 0xff};

  partch_frame_queue_init(&queue);
  partch_frame_queue_feed(&queue, input, sizeof(input));

  assert(partch_frame_queue_probe_size(&queue) == sizeof(input));
  assert(partch_frame_queue_probe_byte(&queue, 0) == 0x00);
  assert(partch_frame_queue_probe_byte(&queue, 1) == 0x50);
  assert(partch_frame_queue_probe_byte(&queue, 5) == 0xff);
}

int
main(void)
{
  test_ack_precedes_pot_pressure();
  test_same_pot_keeps_latest();
  test_graph_is_not_evicted_by_pot();
  test_graph_burst_does_not_drop_ack();
  test_control_overflow_keeps_latest_frame();
  test_pop_order_is_control_graph_normal_pot();
  test_incomplete_and_bad_crc_frames_are_not_queued();
  test_probe_captures_raw_input_bytes();
  puts("partch frame queue tests: ok");
  return 0;
}
