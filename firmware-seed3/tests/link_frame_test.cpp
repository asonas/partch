#include "link/link_frame.h"
#include "link/link_protocol.h"
#include "test_support.h"

#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>

namespace {

using partch::link::Frame;
using partch::link::FrameDecodeStatus;
using partch::link::FrameDecoder;
using partch::link::MessageType;

bool encodes_the_ptch_header_with_little_endian_fields() {
  constexpr std::uint8_t payload[] = {'o', 'k'};
  std::array<std::uint8_t, 64> bytes{};
  const std::size_t size = partch::link::encode_frame(
      MessageType::Heartbeat, 0x12345678, payload, sizeof(payload),
      bytes.data(), bytes.size());

  CHECK_EQ(size, partch::link::kFrameHeaderBytes + sizeof(payload));
  CHECK(std::memcmp(bytes.data(), "PTCH", 4) == 0);
  CHECK_EQ(bytes[4], 1u);
  CHECK_EQ(bytes[5], static_cast<std::uint8_t>(MessageType::Heartbeat));
  CHECK_EQ(bytes[6], 20u);
  CHECK_EQ(bytes[7], 0u);
  CHECK_EQ(bytes[8], 0x78u);
  CHECK_EQ(bytes[9], 0x56u);
  CHECK_EQ(bytes[10], 0x34u);
  CHECK_EQ(bytes[11], 0x12u);
  CHECK_EQ(bytes[12], 2u);
  CHECK_EQ(bytes[13], 0u);
  CHECK_EQ(bytes[14], 0u);
  CHECK_EQ(bytes[15], 0u);
  const std::uint32_t crc = partch::link::payload_crc32(payload, sizeof(payload));
  CHECK_EQ(bytes[16], static_cast<std::uint8_t>(crc));
  CHECK_EQ(bytes[17], static_cast<std::uint8_t>(crc >> 8));
  CHECK_EQ(bytes[18], static_cast<std::uint8_t>(crc >> 16));
  CHECK_EQ(bytes[19], static_cast<std::uint8_t>(crc >> 24));
  return true;
}

bool decodes_a_frame_when_every_read_splits_the_wire_bytes() {
  constexpr std::uint8_t payload[] = {1, 2, 3, 4, 5};
  std::array<std::uint8_t, 64> wire{};
  const std::size_t wire_size = partch::link::encode_frame(
      MessageType::GraphData, 9, payload, sizeof(payload), wire.data(),
      wire.size());
  std::array<std::uint8_t, 64> payload_buffer{};
  FrameDecoder decoder(payload_buffer.data(), payload_buffer.size());

  partch::link::PushResult result{};
  for (std::size_t offset = 0; offset < wire_size; ++offset) {
    result = decoder.push(wire.data() + offset, 1);
    if (offset + 1 != wire_size) {
      CHECK_EQ(result.status, FrameDecodeStatus::NeedMore);
    }
  }

  CHECK_EQ(result.status, FrameDecodeStatus::FrameReady);
  CHECK_EQ(result.consumed, 1u);
  CHECK_EQ(result.frame.type, MessageType::GraphData);
  CHECK_EQ(result.frame.sequence, 9u);
  CHECK_EQ(result.frame.payload_size, sizeof(payload));
  CHECK(std::memcmp(result.frame.payload, payload, sizeof(payload)) == 0);
  return true;
}

bool rejects_corruption_and_recovers_after_reset() {
  constexpr std::uint8_t payload[] = {0xa, 0xb, 0xc};
  std::array<std::uint8_t, 64> wire{};
  const std::size_t wire_size = partch::link::encode_frame(
      MessageType::ParamSet, 12, payload, sizeof(payload), wire.data(),
      wire.size());
  std::array<std::uint8_t, 64> payload_buffer{};
  FrameDecoder decoder(payload_buffer.data(), payload_buffer.size());

  wire[partch::link::kFrameHeaderBytes] ^= 0xff;
  auto result = decoder.push(wire.data(), wire_size);
  CHECK_EQ(result.status, FrameDecodeStatus::CrcMismatch);

  wire[partch::link::kFrameHeaderBytes] ^= 0xff;
  result = decoder.push(wire.data(), wire_size);
  CHECK_EQ(result.status, FrameDecodeStatus::FrameReady);
  CHECK_EQ(result.frame.sequence, 12u);
  return true;
}

bool resynchronizes_with_a_frame_after_stream_noise() {
  constexpr std::uint8_t payload[] = {0x42};
  std::array<std::uint8_t, 64> wire{};
  const std::size_t wire_size = partch::link::encode_frame(
      MessageType::Hello, 27, payload, sizeof(payload), wire.data(),
      wire.size());
  std::array<std::uint8_t, 64> payload_buffer{};
  FrameDecoder decoder(payload_buffer.data(), payload_buffer.size());

  constexpr std::uint8_t noise = 0xfc;
  auto result = decoder.push(&noise, 1);
  CHECK_EQ(result.status, FrameDecodeStatus::NeedMore);

  for (std::size_t offset = 0; offset < wire_size; ++offset) {
    result = decoder.push(wire.data() + offset, 1);
  }

  CHECK_EQ(result.status, FrameDecodeStatus::FrameReady);
  CHECK_EQ(result.frame.type, MessageType::Hello);
  CHECK_EQ(result.frame.sequence, 27u);
  CHECK_EQ(result.frame.payload_size, sizeof(payload));
  CHECK_EQ(result.frame.payload[0], payload[0]);
  return true;
}

bool resynchronizes_when_a_partial_header_precedes_a_frame() {
  constexpr std::uint8_t payload[] = {0x24};
  std::array<std::uint8_t, 64> wire{};
  const std::size_t wire_size = partch::link::encode_frame(
      MessageType::Hello, 31, payload, sizeof(payload), wire.data(),
      wire.size());
  std::array<std::uint8_t, 64> payload_buffer{};
  FrameDecoder decoder(payload_buffer.data(), payload_buffer.size());

  constexpr std::size_t partial_header_bytes = 7;
  auto result = decoder.push(wire.data(), partial_header_bytes);
  CHECK_EQ(result.status, FrameDecodeStatus::NeedMore);

  for (std::size_t offset = 0; offset < wire_size; ++offset) {
    result = decoder.push(wire.data() + offset, 1);
  }

  CHECK_EQ(result.status, FrameDecodeStatus::FrameReady);
  CHECK_EQ(result.frame.sequence, 31u);
  return true;
}

bool rejects_invalid_headers_and_payload_capacity() {
  constexpr std::uint8_t payload[] = {1};
  std::array<std::uint8_t, 64> wire{};
  const std::size_t wire_size = partch::link::encode_frame(
      MessageType::Heartbeat, 1, payload, sizeof(payload), wire.data(),
      wire.size());
  std::array<std::uint8_t, 64> payload_buffer{};
  FrameDecoder decoder(payload_buffer.data(), payload_buffer.size());

  wire[4] = 2;
  auto result = decoder.push(wire.data(), wire_size);
  CHECK_EQ(result.status, FrameDecodeStatus::InvalidVersion);

  wire[4] = 1;
  wire[6] = 19;
  result = decoder.push(wire.data(), wire_size);
  CHECK_EQ(result.status, FrameDecodeStatus::InvalidHeader);

  std::array<std::uint8_t, 0> small_payload{};
  FrameDecoder small_decoder(small_payload.data(), small_payload.size());
  wire[6] = 20;
  result = small_decoder.push(wire.data(), wire_size);
  CHECK_EQ(result.status, FrameDecodeStatus::PayloadTooLarge);
  return true;
}

bool encodes_and_decodes_all_reserved_payload_contracts() {
  std::array<std::uint8_t, 32> bytes{};

  const partch::link::HelloPayload hello{1, 32 * 1024, 32, 7, 0xabcdef01};
  CHECK(partch::link::encode_hello(hello, bytes.data(), bytes.size()));
  partch::link::HelloPayload decoded_hello{};
  CHECK(partch::link::decode_hello(bytes.data(),
                                   partch::link::kHelloPayloadBytes,
                                   &decoded_hello));
  CHECK_EQ(decoded_hello.endpoint_version, 1u);
  CHECK_EQ(decoded_hello.max_graph_bytes, 32u * 1024u);
  CHECK_EQ(decoded_hello.known_generation, 7u);
  CHECK_EQ(decoded_hello.known_crc32, 0xabcdef01u);

  const partch::link::GraphBeginPayload begin{8, 196, 0x10203040,
                                               partch::link::GraphMode::Install};
  CHECK(partch::link::encode_graph_begin(begin, bytes.data(), bytes.size()));
  partch::link::GraphBeginPayload decoded_begin{};
  CHECK(partch::link::decode_graph_begin(
      bytes.data(), partch::link::kGraphBeginPayloadBytes, &decoded_begin));
  CHECK_EQ(decoded_begin.generation, 8u);
  CHECK_EQ(decoded_begin.total_bytes, 196u);
  CHECK_EQ(decoded_begin.graph_crc32, 0x10203040u);
  CHECK_EQ(decoded_begin.mode, partch::link::GraphMode::Install);

  const std::uint8_t graph_chunk[] = {9, 8, 7};
  const partch::link::GraphDataPayload data{8, 512, graph_chunk,
                                            sizeof(graph_chunk)};
  CHECK(partch::link::encode_graph_data(data, bytes.data(), bytes.size()));
  partch::link::GraphDataPayload decoded_data{};
  CHECK(partch::link::decode_graph_data(
      bytes.data(), partch::link::kGraphDataPrefixBytes + sizeof(graph_chunk),
      &decoded_data));
  CHECK_EQ(decoded_data.generation, 8u);
  CHECK_EQ(decoded_data.offset, 512u);
  CHECK_EQ(decoded_data.size, sizeof(graph_chunk));
  CHECK(std::memcmp(decoded_data.data, graph_chunk, sizeof(graph_chunk)) == 0);

  const partch::link::ParamSetPayload param{3, 2, 440.0f, 25};
  CHECK(partch::link::encode_param_set(param, bytes.data(), bytes.size()));
  partch::link::ParamSetPayload decoded_param{};
  CHECK(partch::link::decode_param_set(
      bytes.data(), partch::link::kParamSetPayloadBytes, &decoded_param));
  CHECK_EQ(decoded_param.node_id, 3u);
  CHECK_EQ(decoded_param.parameter_id, 2u);
  CHECK_EQ(decoded_param.ramp_ms, 25u);
  CHECK(decoded_param.target > 439.9f && decoded_param.target < 440.1f);

  const partch::link::NoteEventPayload note{2, 60, 100, true};
  CHECK(partch::link::encode_note_event(note, bytes.data(), bytes.size()));
  partch::link::NoteEventPayload decoded_note{};
  CHECK(partch::link::decode_note_event(
      bytes.data(), partch::link::kNoteEventPayloadBytes, &decoded_note));
  CHECK_EQ(decoded_note.channel, 2u);
  CHECK_EQ(decoded_note.note, 60u);
  CHECK(decoded_note.on);

  const partch::link::PotEventPayload pot{3, 0x1234, 0x56789abc};
  CHECK(partch::link::encode_pot_event(pot, bytes.data(), bytes.size()));
  partch::link::PotEventPayload decoded_pot{};
  CHECK(partch::link::decode_pot_event(
      bytes.data(), partch::link::kPotEventPayloadBytes, &decoded_pot));
  CHECK_EQ(decoded_pot.index, 3u);
  CHECK_EQ(decoded_pot.normalized, 0x1234u);
  CHECK_EQ(decoded_pot.sample_counter, 0x56789abcu);

  const partch::link::MidiEventPayload midi{0x90, 60, 100, 3, 99};
  CHECK(partch::link::encode_midi_event(midi, bytes.data(), bytes.size()));
  partch::link::MidiEventPayload decoded_midi{};
  CHECK(partch::link::decode_midi_event(
      bytes.data(), partch::link::kMidiEventPayloadBytes, &decoded_midi));
  CHECK_EQ(decoded_midi.status, 0x90u);
  CHECK_EQ(decoded_midi.data1, 60u);
  CHECK_EQ(decoded_midi.data2, 100u);
  CHECK_EQ(decoded_midi.byte_count, 3u);
  CHECK_EQ(decoded_midi.timestamp_ms, 99u);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"encodes_the_ptch_header_with_little_endian_fields",
       encodes_the_ptch_header_with_little_endian_fields},
      {"decodes_a_frame_when_every_read_splits_the_wire_bytes",
       decodes_a_frame_when_every_read_splits_the_wire_bytes},
      {"rejects_corruption_and_recovers_after_reset",
       rejects_corruption_and_recovers_after_reset},
      {"resynchronizes_with_a_frame_after_stream_noise",
       resynchronizes_with_a_frame_after_stream_noise},
      {"resynchronizes_when_a_partial_header_precedes_a_frame",
       resynchronizes_when_a_partial_header_precedes_a_frame},
      {"rejects_invalid_headers_and_payload_capacity",
       rejects_invalid_headers_and_payload_capacity},
      {"encodes_and_decodes_all_reserved_payload_contracts",
       encodes_and_decodes_all_reserved_payload_contracts},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
