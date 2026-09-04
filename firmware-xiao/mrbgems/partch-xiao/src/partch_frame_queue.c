#include "partch_frame_queue.h"

#include <stdbool.h>
#include <string.h>

#define PARTCH_PROTOCOL_VERSION 1u
#define PARTCH_GRAPH_BEGIN 0x10u
#define PARTCH_GRAPH_DATA 0x11u
#define PARTCH_GRAPH_COMMIT 0x12u
#define PARTCH_GRAPH_ABORT 0x13u
#define PARTCH_GRAPH_GET 0x14u
#define PARTCH_GRAPH_READ_BEGIN 0x15u
#define PARTCH_GRAPH_READ_DATA 0x16u
#define PARTCH_GRAPH_READ_END 0x17u
#define PARTCH_HELLO_ACK 0x02u
#define PARTCH_POT_EVENT 0x22u
#define PARTCH_ACK 0x7fu
#define PARTCH_ERROR 0x80u

static uint16_t
read_u16(const uint8_t *bytes)
{
  return (uint16_t)bytes[0] | ((uint16_t)bytes[1] << 8);
}

static uint32_t
read_u32(const uint8_t *bytes)
{
  return (uint32_t)bytes[0] |
         ((uint32_t)bytes[1] << 8) |
         ((uint32_t)bytes[2] << 16) |
         ((uint32_t)bytes[3] << 24);
}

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

static bool
has_magic_at(const uint8_t *bytes, size_t size, size_t offset)
{
  return offset + 4u <= size &&
         bytes[offset] == 'P' &&
         bytes[offset + 1u] == 'T' &&
         bytes[offset + 2u] == 'C' &&
         bytes[offset + 3u] == 'H';
}

static size_t
find_magic(const uint8_t *bytes, size_t size)
{
  size_t offset = 0;
  while (offset + 4u <= size) {
    if (has_magic_at(bytes, size, offset)) return offset;
    offset++;
  }
  return size;
}

static void
discard_parser_prefix(PartchFrameQueue *queue, size_t size)
{
  if (size >= queue->parser_size) {
    queue->parser_size = 0;
    return;
  }
  memmove(queue->parser, queue->parser + size, queue->parser_size - size);
  queue->parser_size = (uint16_t)(queue->parser_size - size);
}

static bool
is_control(uint8_t type)
{
  switch (type) {
    case PARTCH_HELLO_ACK:
    case PARTCH_ACK:
    case PARTCH_ERROR:
      return true;
    default:
      return false;
  }
}

static bool
is_graph(uint8_t type)
{
  switch (type) {
    case PARTCH_GRAPH_BEGIN:
    case PARTCH_GRAPH_DATA:
    case PARTCH_GRAPH_COMMIT:
    case PARTCH_GRAPH_ABORT:
    case PARTCH_GRAPH_GET:
    case PARTCH_GRAPH_READ_BEGIN:
    case PARTCH_GRAPH_READ_DATA:
    case PARTCH_GRAPH_READ_END:
      return true;
    default:
      return false;
  }
}

static bool
is_valid_frame_header(const uint8_t *frame)
{
  uint32_t payload_size = read_u32(frame + 12u);
  return has_magic_at(frame, PARTCH_FRAME_HEADER_BYTES, 0) &&
         frame[4] == PARTCH_PROTOCOL_VERSION &&
         read_u16(frame + 6u) == PARTCH_FRAME_HEADER_BYTES &&
         payload_size <= PARTCH_FRAME_MAX_PAYLOAD_BYTES;
}

static void
copy_slot(PartchFrameSlot *slot, const uint8_t *frame, size_t size)
{
  memcpy(slot->bytes, frame, size);
  slot->size = (uint16_t)size;
}

static void
enqueue_high(PartchFrameQueue *queue, const uint8_t *frame, size_t size)
{
  uint8_t tail;
  if (queue->high_count == PARTCH_FRAME_QUEUE_HIGH_CAPACITY) {
    queue->dropped_high++;
    return;
  }
  tail = (uint8_t)((queue->high_head + queue->high_count) %
                   PARTCH_FRAME_QUEUE_HIGH_CAPACITY);
  copy_slot(&queue->high[tail], frame, size);
  queue->high_count++;
}

static void
enqueue_control(PartchFrameQueue *queue, const uint8_t *frame, size_t size)
{
  uint8_t tail;
  if (queue->control_count == PARTCH_FRAME_QUEUE_CONTROL_CAPACITY) {
    queue->control_head = (uint8_t)((queue->control_head + 1u) %
                                    PARTCH_FRAME_QUEUE_CONTROL_CAPACITY);
    queue->control_count--;
    queue->dropped_high++;
  }
  tail = (uint8_t)((queue->control_head + queue->control_count) %
                   PARTCH_FRAME_QUEUE_CONTROL_CAPACITY);
  copy_slot(&queue->control[tail], frame, size);
  queue->control_count++;
}

static void
enqueue_normal(PartchFrameQueue *queue, const uint8_t *frame, size_t size)
{
  uint8_t tail;
  if (queue->normal_count == PARTCH_FRAME_QUEUE_NORMAL_CAPACITY) {
    queue->normal_head = (uint8_t)((queue->normal_head + 1u) %
                                   PARTCH_FRAME_QUEUE_NORMAL_CAPACITY);
    queue->normal_count--;
    queue->dropped_normal++;
  }
  tail = (uint8_t)((queue->normal_head + queue->normal_count) %
                   PARTCH_FRAME_QUEUE_NORMAL_CAPACITY);
  copy_slot(&queue->normal[tail], frame, size);
  queue->normal_count++;
}

static uint8_t
pot_source_index(const uint8_t *frame, size_t size)
{
  return size > PARTCH_FRAME_HEADER_BYTES ? frame[PARTCH_FRAME_HEADER_BYTES]
                                           : 0xffu;
}

static void
enqueue_pot(PartchFrameQueue *queue, const uint8_t *frame, size_t size)
{
  uint8_t source = pot_source_index(frame, size);
  uint8_t offset = 0;
  uint8_t index;
  uint8_t tail;

  while (offset < queue->pot_count) {
    index = (uint8_t)((queue->pot_head + offset) %
                      PARTCH_FRAME_QUEUE_POT_CAPACITY);
    if (pot_source_index(queue->pot[index].bytes, queue->pot[index].size) ==
        source) {
      copy_slot(&queue->pot[index], frame, size);
      queue->pot_coalesced++;
      return;
    }
    offset++;
  }

  if (queue->pot_count == PARTCH_FRAME_QUEUE_POT_CAPACITY) {
    queue->pot_head = (uint8_t)((queue->pot_head + 1u) %
                                PARTCH_FRAME_QUEUE_POT_CAPACITY);
    queue->pot_count--;
    queue->dropped_pot++;
  }
  tail = (uint8_t)((queue->pot_head + queue->pot_count) %
                   PARTCH_FRAME_QUEUE_POT_CAPACITY);
  copy_slot(&queue->pot[tail], frame, size);
  queue->pot_count++;
}

static void
enqueue_frame(PartchFrameQueue *queue, const uint8_t *frame, size_t size)
{
  uint8_t type = frame[5];
  if (is_control(type)) {
    enqueue_control(queue, frame, size);
  } else if (is_graph(type)) {
    enqueue_high(queue, frame, size);
  } else if (type == PARTCH_POT_EVENT) {
    enqueue_pot(queue, frame, size);
  } else {
    enqueue_normal(queue, frame, size);
  }
}

static size_t
parse_frames(PartchFrameQueue *queue)
{
  size_t accepted = 0;

  while (queue->parser_size >= 4u) {
    size_t magic_offset = find_magic(queue->parser, queue->parser_size);
    size_t payload_size;
    size_t frame_size;

    if (magic_offset == queue->parser_size) {
      if (queue->parser_size > 3u) {
        memmove(queue->parser,
                queue->parser + queue->parser_size - 3u,
                3u);
        queue->parser_size = 3u;
      }
      return accepted;
    }
    if (magic_offset > 0) {
      discard_parser_prefix(queue, magic_offset);
      continue;
    }
    if (queue->parser_size == 4u) {
      queue->magic_seen++;
    }
    if (queue->parser_size < PARTCH_FRAME_HEADER_BYTES) return accepted;
    if (!is_valid_frame_header(queue->parser)) {
      queue->malformed_rejected++;
      discard_parser_prefix(queue, 1u);
      continue;
    }

    payload_size = read_u32(queue->parser + 12u);
    frame_size = PARTCH_FRAME_HEADER_BYTES + payload_size;
    if (queue->parser_size < frame_size) return accepted;
    if (read_u32(queue->parser + 16u) !=
        crc32(queue->parser + PARTCH_FRAME_HEADER_BYTES, payload_size)) {
      queue->crc_rejected++;
      discard_parser_prefix(queue, 1u);
      continue;
    }
    enqueue_frame(queue, queue->parser, frame_size);
    discard_parser_prefix(queue, frame_size);
    accepted++;
  }
  return accepted;
}

void
partch_frame_queue_init(PartchFrameQueue *queue)
{
  memset(queue, 0, sizeof(*queue));
}

size_t
partch_frame_queue_feed(PartchFrameQueue *queue,
                        const uint8_t *bytes,
                        size_t size)
{
  size_t accepted = 0;
  size_t index = 0;
  size_t probe_index = 0;

  if (queue == NULL || bytes == NULL) return 0;
  while (probe_index < size &&
         queue->probe_size < PARTCH_FRAME_QUEUE_PROBE_BYTES) {
    queue->probe[queue->probe_size++] = bytes[probe_index++];
  }
  while (index < size) {
    if (queue->parser_size == PARTCH_FRAME_MAX_BYTES) {
      accepted += parse_frames(queue);
      if (queue->parser_size == PARTCH_FRAME_MAX_BYTES) {
        queue->malformed_rejected++;
        discard_parser_prefix(queue, 1u);
      }
    }
    queue->parser[queue->parser_size++] = bytes[index++];
    accepted += parse_frames(queue);
  }
  return accepted;
}

bool
partch_frame_queue_has_pending(const PartchFrameQueue *queue)
{
  return queue != NULL &&
         (queue->control_count > 0 ||
          queue->high_count > 0 ||
          queue->normal_count > 0 ||
          queue->pot_count > 0);
}

static size_t
pop_slot(PartchFrameSlot *slots,
         uint8_t *head,
         uint8_t *count,
         uint8_t capacity,
         uint8_t *output,
         size_t output_capacity)
{
  PartchFrameSlot *slot;
  size_t size;
  if (*count == 0) return 0;
  slot = &slots[*head];
  size = slot->size;
  if (output_capacity < size) return 0;
  memcpy(output, slot->bytes, size);
  *head = (uint8_t)((*head + 1u) % capacity);
  (*count)--;
  return size;
}

size_t
partch_frame_queue_pop(PartchFrameQueue *queue,
                       uint8_t *output,
                       size_t capacity)
{
  size_t size;
  if (queue == NULL || output == NULL) return 0;
  size = pop_slot(queue->control, &queue->control_head,
                  &queue->control_count,
                  PARTCH_FRAME_QUEUE_CONTROL_CAPACITY, output, capacity);
  if (size > 0) return size;
  size = pop_slot(queue->high, &queue->high_head, &queue->high_count,
                  PARTCH_FRAME_QUEUE_HIGH_CAPACITY, output, capacity);
  if (size > 0) return size;
  size = pop_slot(queue->normal, &queue->normal_head, &queue->normal_count,
                  PARTCH_FRAME_QUEUE_NORMAL_CAPACITY, output, capacity);
  if (size > 0) return size;
  return pop_slot(queue->pot, &queue->pot_head, &queue->pot_count,
                  PARTCH_FRAME_QUEUE_POT_CAPACITY, output, capacity);
}

uint32_t
partch_frame_queue_dropped(const PartchFrameQueue *queue)
{
  if (queue == NULL) return 0;
  return queue->dropped_high + queue->dropped_normal + queue->dropped_pot;
}

uint32_t
partch_frame_queue_malformed_rejected(const PartchFrameQueue *queue)
{
  if (queue == NULL) return 0;
  return queue->malformed_rejected;
}

uint32_t
partch_frame_queue_magic_seen(const PartchFrameQueue *queue)
{
  if (queue == NULL) return 0;
  return queue->magic_seen;
}

size_t
partch_frame_queue_probe_size(const PartchFrameQueue *queue)
{
  if (queue == NULL) return 0;
  return queue->probe_size;
}

uint8_t
partch_frame_queue_probe_byte(const PartchFrameQueue *queue, size_t index)
{
  if (queue == NULL || index >= queue->probe_size) return 0;
  return queue->probe[index];
}
