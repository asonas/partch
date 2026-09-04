#ifndef PARTCH_FRAME_QUEUE_H
#define PARTCH_FRAME_QUEUE_H

#include <stddef.h>
#include <stdbool.h>
#include <stdint.h>

#define PARTCH_FRAME_HEADER_BYTES 20u
#define PARTCH_FRAME_MAX_PAYLOAD_BYTES 520u
#define PARTCH_FRAME_MAX_BYTES \
  (PARTCH_FRAME_HEADER_BYTES + PARTCH_FRAME_MAX_PAYLOAD_BYTES)

#define PARTCH_FRAME_QUEUE_HIGH_CAPACITY 2u
#define PARTCH_FRAME_QUEUE_CONTROL_CAPACITY 2u
#define PARTCH_FRAME_QUEUE_NORMAL_CAPACITY 2u
#define PARTCH_FRAME_QUEUE_POT_CAPACITY 4u
#define PARTCH_FRAME_QUEUE_PROBE_BYTES 16u

typedef struct {
  uint16_t size;
  uint8_t bytes[PARTCH_FRAME_MAX_BYTES];
} PartchFrameSlot;

typedef struct {
  PartchFrameSlot control[PARTCH_FRAME_QUEUE_CONTROL_CAPACITY];
  PartchFrameSlot high[PARTCH_FRAME_QUEUE_HIGH_CAPACITY];
  PartchFrameSlot normal[PARTCH_FRAME_QUEUE_NORMAL_CAPACITY];
  PartchFrameSlot pot[PARTCH_FRAME_QUEUE_POT_CAPACITY];
  uint8_t control_head;
  uint8_t control_count;
  uint8_t high_head;
  uint8_t high_count;
  uint8_t normal_head;
  uint8_t normal_count;
  uint8_t pot_head;
  uint8_t pot_count;
  uint16_t parser_size;
  uint8_t parser[PARTCH_FRAME_MAX_BYTES];
  uint32_t dropped_high;
  uint32_t dropped_normal;
  uint32_t dropped_pot;
  uint32_t crc_rejected;
  uint32_t malformed_rejected;
  uint32_t magic_seen;
  uint8_t probe_size;
  uint8_t probe[PARTCH_FRAME_QUEUE_PROBE_BYTES];
  uint32_t pot_coalesced;
} PartchFrameQueue;

#ifdef __cplusplus
extern "C" {
#endif

void partch_frame_queue_init(PartchFrameQueue *queue);
size_t partch_frame_queue_feed(PartchFrameQueue *queue,
                               const uint8_t *bytes,
                               size_t size);
bool partch_frame_queue_has_pending(const PartchFrameQueue *queue);
size_t partch_frame_queue_pop(PartchFrameQueue *queue,
                              uint8_t *output,
                              size_t capacity);
uint32_t partch_frame_queue_dropped(const PartchFrameQueue *queue);
uint32_t partch_frame_queue_malformed_rejected(const PartchFrameQueue *queue);
uint32_t partch_frame_queue_magic_seen(const PartchFrameQueue *queue);
size_t partch_frame_queue_probe_size(const PartchFrameQueue *queue);
uint8_t partch_frame_queue_probe_byte(const PartchFrameQueue *queue,
                                      size_t index);

#ifdef __cplusplus
}
#endif

#endif
