#pragma once

#include <cstddef>
#include <cstdint>

namespace partch::link {

constexpr std::uint8_t kProtocolVersion = 1;
constexpr std::size_t kFrameHeaderBytes = 20;
constexpr std::size_t kMaxGraphBytes = 32 * 1024;
constexpr std::size_t kGraphDataPrefixBytes = 8;
constexpr std::size_t kMaxGraphDataBytes = 512;
constexpr std::size_t kMaxFramePayloadBytes =
    kMaxGraphDataBytes + kGraphDataPrefixBytes;
constexpr std::size_t kMaxFrameBytes = kFrameHeaderBytes + kMaxFramePayloadBytes;
constexpr std::uint32_t kHeartbeatIntervalMs = 100;
constexpr std::uint32_t kHeartbeatTimeoutMs = 500;
constexpr std::uint32_t kAckTimeoutMs = 100;
constexpr std::uint8_t kMaxTransferAttempts = 3;

constexpr std::size_t kHelloPayloadBytes = 20;
constexpr std::size_t kHelloAckPayloadBytes = 16;
constexpr std::size_t kGraphBeginPayloadBytes = 16;
constexpr std::size_t kGraphCommitPayloadBytes = 8;
constexpr std::size_t kGraphAbortPayloadBytes = 4;
constexpr std::size_t kParamSetPayloadBytes = 12;
constexpr std::size_t kNoteEventPayloadBytes = 4;
constexpr std::size_t kPotEventPayloadBytes = 8;
constexpr std::size_t kMidiEventPayloadBytes = 8;
constexpr std::size_t kAckPayloadBytes = 8;
constexpr std::size_t kErrorPayloadBytes = 4;

enum class MessageType : std::uint8_t {
  Hello = 0x01,
  HelloAck = 0x02,
  Heartbeat = 0x03,
  GraphBegin = 0x10,
  GraphData = 0x11,
  GraphCommit = 0x12,
  GraphAbort = 0x13,
  GraphGet = 0x14,
  GraphReadBegin = 0x15,
  GraphReadData = 0x16,
  GraphReadEnd = 0x17,
  ParamSet = 0x20,
  NoteEvent = 0x21,
  PotEvent = 0x22,
  MidiEvent = 0x23,
  Status = 0x30,
  Ack = 0x7f,
  Error = 0x80,
};

enum class GraphMode : std::uint8_t {
  Volatile = 0,
  Install = 1,
};

enum class GraphPersistResult : std::uint8_t {
  Ok = 0,
  NoValidSlot = 1,
  StorageError = 2,
  InvalidGraph = 3,
  VerificationError = 4,
};

enum class LinkState : std::uint8_t {
  Booting = 0,
  RunningConnected = 1,
  RunningXiaoOffline = 2,
  NoValidGraph = 3,
  GraphError = 4,
  ProtocolError = 5,
  StorageError = 6,
};

enum class AckStatus : std::uint8_t {
  Ok = 0,
  Error = 1,
  Duplicate = 2,
};

enum class ErrorCode : std::uint8_t {
  InvalidPayload = 1,
  UnsupportedMessage = 2,
  GenerationMismatch = 3,
  OffsetMismatch = 4,
  GraphTooLarge = 5,
  GraphCrcMismatch = 6,
  GraphInvalid = 7,
  GraphRejected = 8,
  NotConnected = 9,
};

struct HelloPayload {
  std::uint16_t endpoint_version = 0;
  std::uint32_t max_graph_bytes = 0;
  std::uint16_t max_node_count = 0;
  std::uint32_t known_generation = 0;
  std::uint32_t known_crc32 = 0;
};

struct HelloAckPayload {
  std::uint32_t active_generation = 0;
  std::uint32_t persisted_generation = 0;
  LinkState state = LinkState::Booting;
  std::uint32_t feature_bits = 0;
};

struct GraphBeginPayload {
  std::uint32_t generation = 0;
  std::uint32_t total_bytes = 0;
  std::uint32_t graph_crc32 = 0;
  GraphMode mode = GraphMode::Volatile;
};

struct GraphDataPayload {
  std::uint32_t generation = 0;
  std::uint32_t offset = 0;
  const std::uint8_t* data = nullptr;
  std::size_t size = 0;
};

struct GraphCommitPayload {
  std::uint32_t generation = 0;
  std::uint32_t graph_crc32 = 0;
};

struct ParamSetPayload {
  std::uint16_t node_id = 0;
  std::uint16_t parameter_id = 0;
  float target = 0.0f;
  std::uint16_t ramp_ms = 0;
};

struct NoteEventPayload {
  std::uint8_t channel = 0;
  std::uint8_t note = 0;
  std::uint8_t velocity = 0;
  bool on = false;
};

struct PotEventPayload {
  std::uint8_t index = 0;
  std::uint16_t normalized = 0;
  std::uint32_t sample_counter = 0;
};

struct MidiEventPayload {
  std::uint8_t status = 0;
  std::uint8_t data1 = 0;
  std::uint8_t data2 = 0;
  std::uint8_t byte_count = 0;
  std::uint32_t timestamp_ms = 0;
};

struct AckPayload {
  std::uint32_t target_sequence = 0;
  AckStatus status = AckStatus::Ok;
  std::uint8_t detail = 0;
};

struct ErrorPayload {
  ErrorCode code = ErrorCode::InvalidPayload;
  std::uint8_t detail = 0;
};

bool encode_hello(const HelloPayload& value, std::uint8_t* output,
                 std::size_t capacity);
bool decode_hello(const std::uint8_t* input, std::size_t size,
                  HelloPayload* value);

bool encode_hello_ack(const HelloAckPayload& value, std::uint8_t* output,
                      std::size_t capacity);
bool decode_hello_ack(const std::uint8_t* input, std::size_t size,
                      HelloAckPayload* value);

bool encode_graph_begin(const GraphBeginPayload& value, std::uint8_t* output,
                        std::size_t capacity);
bool decode_graph_begin(const std::uint8_t* input, std::size_t size,
                        GraphBeginPayload* value);

bool encode_graph_data(const GraphDataPayload& value, std::uint8_t* output,
                       std::size_t capacity);
bool decode_graph_data(const std::uint8_t* input, std::size_t size,
                       GraphDataPayload* value);

bool encode_graph_commit(const GraphCommitPayload& value, std::uint8_t* output,
                         std::size_t capacity);
bool decode_graph_commit(const std::uint8_t* input, std::size_t size,
                         GraphCommitPayload* value);

bool encode_graph_abort(std::uint32_t generation, std::uint8_t* output,
                        std::size_t capacity);
bool decode_graph_abort(const std::uint8_t* input, std::size_t size,
                        std::uint32_t* generation);

bool encode_param_set(const ParamSetPayload& value, std::uint8_t* output,
                      std::size_t capacity);
bool decode_param_set(const std::uint8_t* input, std::size_t size,
                      ParamSetPayload* value);

bool encode_note_event(const NoteEventPayload& value, std::uint8_t* output,
                       std::size_t capacity);
bool decode_note_event(const std::uint8_t* input, std::size_t size,
                       NoteEventPayload* value);

bool encode_pot_event(const PotEventPayload& value, std::uint8_t* output,
                     std::size_t capacity);
bool decode_pot_event(const std::uint8_t* input, std::size_t size,
                      PotEventPayload* value);

bool encode_midi_event(const MidiEventPayload& value, std::uint8_t* output,
                      std::size_t capacity);
bool decode_midi_event(const std::uint8_t* input, std::size_t size,
                       MidiEventPayload* value);

bool encode_ack(const AckPayload& value, std::uint8_t* output,
                std::size_t capacity);
bool decode_ack(const std::uint8_t* input, std::size_t size,
                AckPayload* value);

bool encode_error(const ErrorPayload& value, std::uint8_t* output,
                  std::size_t capacity);
bool decode_error(const std::uint8_t* input, std::size_t size,
                  ErrorPayload* value);

}  // namespace partch::link
