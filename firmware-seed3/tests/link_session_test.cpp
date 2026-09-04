#include "checksum/crc32.h"
#include "graph/graph_ir.h"
#include "link/link_frame.h"
#include "link/link_protocol.h"
#include "link/link_session.h"
#include "test_support.h"

#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <iterator>
#include <string>
#include <vector>

namespace {

using partch::link::Frame;
using partch::link::GraphMode;
using partch::link::LinkSession;
using partch::link::MessageType;

struct Transport {
  std::array<std::uint8_t, partch::link::kMaxFrameBytes> bytes{};
  std::size_t size = 0;
  int writes = 0;
  int fail_writes = 0;
};

struct GraphSink {
  int calls = 0;
  std::uint32_t generation = 0;
  std::uint32_t crc32 = 0;
  GraphMode mode = GraphMode::Volatile;
  std::vector<std::uint8_t> bytes;
  bool accept = true;
};

struct PersistSink {
  int calls = 0;
  std::uint32_t generation = 0;
  std::vector<std::uint8_t> bytes;
  partch::link::GraphPersistResult result =
      partch::link::GraphPersistResult::Ok;
};

int write_frame(void* context, const void* data, std::size_t bytes) {
  auto& transport = *static_cast<Transport*>(context);
  if (bytes > transport.bytes.size()) return 0;
  ++transport.writes;
  if (transport.fail_writes > 0) {
    --transport.fail_writes;
    return 0;
  }
  std::memcpy(transport.bytes.data(), data, bytes);
  transport.size = bytes;
  return static_cast<int>(bytes);
}

struct EventSink {
  int param_calls = 0;
  partch::link::ParamSetPayload last_param{};
};

void on_param(void* context, const partch::link::ParamSetPayload& value) {
  auto& sink = *static_cast<EventSink*>(context);
  ++sink.param_calls;
  sink.last_param = value;
}

bool graph_ready(void* context, const partch::graph::GraphView& view,
                 const std::uint8_t* bytes, std::size_t size, GraphMode mode) {
  auto& sink = *static_cast<GraphSink*>(context);
  ++sink.calls;
  sink.generation = view.generation;
  sink.crc32 = partch::checksum::crc32_iso_hdlc(bytes, size);
  sink.mode = mode;
  sink.bytes.assign(bytes, bytes + size);
  return sink.accept;
}

partch::link::GraphPersistResult persist_graph(
    void* context, const std::uint8_t* bytes, std::size_t size,
    std::uint32_t generation) {
  auto& sink = *static_cast<PersistSink*>(context);
  ++sink.calls;
  sink.generation = generation;
  sink.bytes.assign(bytes, bytes + size);
  return sink.result;
}

std::vector<std::uint8_t> load_fixture() {
  std::ifstream input("../../test/fixtures/graph-ir/v1/basic_saw.bin",
                      std::ios::binary);
  return {std::istreambuf_iterator<char>(input),
          std::istreambuf_iterator<char>()};
}

LinkSession make_session(Transport& transport, GraphSink& sink) {
  LinkSession session(write_frame, &transport, graph_ready, &sink);
  session.set_graph_metadata(1, 0x11111111, 1, 0x11111111);
  return session;
}

bool begin_graph(LinkSession& session, std::uint32_t sequence,
                 std::uint32_t generation, std::size_t total_bytes,
                 std::uint32_t crc32, GraphMode mode = GraphMode::Volatile) {
  std::array<std::uint8_t, partch::link::kGraphBeginPayloadBytes> payload{};
  const partch::link::GraphBeginPayload begin{generation,
                                              static_cast<std::uint32_t>(total_bytes),
                                              crc32, mode};
  CHECK(partch::link::encode_graph_begin(begin, payload.data(), payload.size()));
  return session.handle(
      {MessageType::GraphBegin, sequence, payload.data(), payload.size()}, 0);
}

bool send_graph_data(LinkSession& session, std::uint32_t sequence,
                     std::uint32_t generation, std::uint32_t offset,
                     const std::uint8_t* data, std::size_t size) {
  std::array<std::uint8_t, partch::link::kMaxFramePayloadBytes> payload{};
  const partch::link::GraphDataPayload chunk{generation, offset, data, size};
  CHECK(partch::link::encode_graph_data(chunk, payload.data(), payload.size()));
  return session.handle({MessageType::GraphData, sequence, payload.data(),
                         partch::link::kGraphDataPrefixBytes + size},
                        0);
}

bool commit_graph(LinkSession& session, std::uint32_t sequence,
                  std::uint32_t generation, std::uint32_t crc32) {
  std::array<std::uint8_t, partch::link::kGraphCommitPayloadBytes> payload{};
  const partch::link::GraphCommitPayload commit{generation, crc32};
  CHECK(partch::link::encode_graph_commit(commit, payload.data(), payload.size()));
  return session.handle(
      {MessageType::GraphCommit, sequence, payload.data(), payload.size()}, 0);
}

bool accepts_hello_and_marks_the_link_offline_after_heartbeat_timeout() {
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);
  std::array<std::uint8_t, partch::link::kHelloPayloadBytes> payload{};
  const partch::link::HelloPayload hello{1, 32 * 1024, 32, 1,
                                         0x11111111};
  CHECK(partch::link::encode_hello(hello, payload.data(), payload.size()));

  CHECK(session.handle({MessageType::Hello, 10, payload.data(), payload.size()},
                       100));
  CHECK_EQ(session.state(), partch::link::LinkState::RunningConnected);
  CHECK_EQ(transport.bytes[5],
           static_cast<std::uint8_t>(MessageType::HelloAck));
  CHECK_EQ(session.active_generation(), 1u);

  CHECK(session.handle({MessageType::Heartbeat, 11, nullptr, 0}, 400));
  session.poll(899);
  CHECK_EQ(session.state(), partch::link::LinkState::RunningConnected);
  session.poll(900);
  CHECK_EQ(session.state(), partch::link::LinkState::RunningXiaoOffline);
  return true;
}

bool keeps_the_link_offline_when_hello_ack_write_fails() {
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);
  std::array<std::uint8_t, partch::link::kHelloPayloadBytes> payload{};
  const partch::link::HelloPayload hello{1, 32 * 1024, 32, 1,
                                         0x11111111};
  CHECK(partch::link::encode_hello(hello, payload.data(), payload.size()));

  transport.fail_writes = 1;
  CHECK(!session.handle({MessageType::Hello, 10, payload.data(), payload.size()},
                        100));
  CHECK_EQ(session.state(), partch::link::LinkState::RunningXiaoOffline);
  CHECK_EQ(transport.writes, 1);
  return true;
}

bool keeps_the_active_graph_unchanged_until_a_valid_commit() {
  std::vector<std::uint8_t> graph = load_fixture();
  graph[8] = 2;
  graph[9] = 0;
  graph[10] = 0;
  graph[11] = 0;
  const std::uint32_t graph_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  Transport transport;
  GraphSink sink;
  PersistSink persist_sink;
  LinkSession session = make_session(transport, sink);
  session.set_graph_persist_callback(persist_graph, &persist_sink);

  CHECK(begin_graph(session, 20, 2, graph.size(), graph_crc,
                    GraphMode::Install));
  CHECK(send_graph_data(session, 21, 2, 0, graph.data(), graph.size()));
  CHECK_EQ(session.staged_bytes(), graph.size());
  CHECK_EQ(session.active_generation(), 1u);
  CHECK_EQ(sink.calls, 0);

  CHECK(commit_graph(session, 22, 2, graph_crc));
  CHECK_EQ(sink.calls, 1);
  CHECK_EQ(sink.generation, 2u);
  CHECK_EQ(sink.mode, GraphMode::Install);
  CHECK_EQ(session.active_generation(), 2u);
  CHECK_EQ(session.active_crc32(), graph_crc);
  CHECK_EQ(session.persisted_generation(), 2u);
  CHECK_EQ(session.persisted_crc32(), graph_crc);
  CHECK_EQ(session.staged_bytes(), 0u);
  return true;
}

bool rejects_install_when_graph_persistence_fails() {
  std::vector<std::uint8_t> graph = load_fixture();
  graph[8] = 2;
  graph[9] = 0;
  graph[10] = 0;
  graph[11] = 0;
  const std::uint32_t graph_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  Transport transport;
  GraphSink graph_sink;
  PersistSink persist_sink;
  persist_sink.result = partch::link::GraphPersistResult::StorageError;
  LinkSession session = make_session(transport, graph_sink);
  session.set_graph_persist_callback(persist_graph, &persist_sink);

  CHECK(begin_graph(session, 23, 2, graph.size(), graph_crc,
                    GraphMode::Install));
  CHECK(send_graph_data(session, 24, 2, 0, graph.data(), graph.size()));
  CHECK(!commit_graph(session, 25, 2, graph_crc));
  CHECK_EQ(persist_sink.calls, 1);
  CHECK_EQ(persist_sink.generation, 2u);
  CHECK_EQ(graph_sink.calls, 0);
  CHECK_EQ(session.active_generation(), 1u);
  CHECK_EQ(session.staged_bytes(), 0u);
  partch::link::ErrorPayload error{};
  CHECK(partch::link::decode_error(
      transport.bytes.data() + partch::link::kFrameHeaderBytes,
      partch::link::kErrorPayloadBytes, &error));
  CHECK_EQ(error.code, partch::link::ErrorCode::GraphRejected);
  CHECK_EQ(error.detail, static_cast<std::uint8_t>(
                             partch::link::GraphPersistResult::StorageError));
  return true;
}

bool accepts_duplicate_chunks_once_and_rejects_discontinuous_offsets() {
  const std::vector<std::uint8_t> graph = load_fixture();
  const std::uint32_t graph_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(begin_graph(session, 30, 3, graph.size(), graph_crc));
  CHECK(send_graph_data(session, 31, 3, 0, graph.data(), 64));
  CHECK(send_graph_data(session, 32, 3, 0, graph.data(), 64));
  CHECK_EQ(session.staged_bytes(), 64u);

  CHECK(!send_graph_data(session, 33, 3, 65, graph.data() + 64, 64));
  CHECK_EQ(session.staged_bytes(), 0u);
  CHECK_EQ(session.active_generation(), 1u);
  CHECK_EQ(sink.calls, 0);
  return true;
}

bool rejects_crc_corruption_and_disconnect_without_touching_active_graph() {
  std::vector<std::uint8_t> graph = load_fixture();
  const std::uint32_t expected_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  graph[graph.size() - 1] ^= 0xff;
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(begin_graph(session, 40, 4, graph.size(), expected_crc));
  CHECK(send_graph_data(session, 41, 4, 0, graph.data(), graph.size()));
  CHECK(!commit_graph(session, 42, 4, expected_crc));
  CHECK_EQ(session.active_generation(), 1u);
  CHECK_EQ(sink.calls, 0);

  CHECK(begin_graph(session, 43, 5, load_fixture().size(), expected_crc));
  session.on_disconnect();
  CHECK_EQ(session.state(), partch::link::LinkState::RunningXiaoOffline);
  CHECK_EQ(session.staged_bytes(), 0u);
  CHECK_EQ(session.active_generation(), 1u);
  return true;
}

bool aborts_staging_without_changing_the_active_graph() {
  const std::vector<std::uint8_t> graph = load_fixture();
  const std::uint32_t graph_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(begin_graph(session, 45, 5, graph.size(), graph_crc));
  CHECK(send_graph_data(session, 46, 5, 0, graph.data(), graph.size()));
  CHECK_EQ(session.staged_bytes(), graph.size());

  std::array<std::uint8_t, partch::link::kGraphAbortPayloadBytes> payload{};
  CHECK(partch::link::encode_graph_abort(5, payload.data(), payload.size()));
  CHECK(session.handle(
      {MessageType::GraphAbort, 47, payload.data(), payload.size()}, 0));
  CHECK_EQ(session.staged_bytes(), 0u);
  CHECK_EQ(session.active_generation(), 1u);
  CHECK_EQ(sink.calls, 0);
  return true;
}

bool stages_a_32_kib_transfer_in_512_byte_chunks_without_activating_it() {
  const std::size_t total_bytes = partch::graph::kMaxGraphBytes;
  std::vector<std::uint8_t> graph(total_bytes, 0xa5);
  const std::uint32_t graph_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(begin_graph(session, 50, 6, graph.size(), graph_crc));
  std::uint32_t sequence = 51;
  for (std::size_t offset = 0; offset < total_bytes; offset += 512) {
    CHECK(send_graph_data(session, sequence++, 6, offset, graph.data() + offset,
                          512));
    CHECK_EQ(session.active_generation(), 1u);
  }
  CHECK_EQ(session.staged_bytes(), total_bytes);
  CHECK_EQ(sink.calls, 0);
  return true;
}

bool retries_an_unacknowledged_transfer_three_times_and_stops() {
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(session.send(MessageType::Heartbeat, nullptr, 0, 0));
  CHECK_EQ(transport.writes, 1);
  session.poll(partch::link::kAckTimeoutMs);
  CHECK_EQ(transport.writes, 2);
  session.poll(partch::link::kAckTimeoutMs * 2);
  CHECK_EQ(transport.writes, 3);
  session.poll(partch::link::kAckTimeoutMs * 3);
  CHECK(!session.transfer_pending());
  CHECK(session.transfer_failed());
  CHECK_EQ(transport.writes, 3);
  return true;
}

bool treats_duplicate_ack_as_a_successful_transfer() {
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(session.send(MessageType::Heartbeat, nullptr, 0, 0));
  std::array<std::uint8_t, partch::link::kAckPayloadBytes> payload{};
  CHECK(partch::link::encode_ack(
      {1, partch::link::AckStatus::Duplicate, 0}, payload.data(),
      payload.size()));
  CHECK(session.handle({MessageType::Ack, 1, payload.data(), payload.size()},
                       1));
  CHECK(!session.transfer_pending());
  CHECK(!session.transfer_failed());
  CHECK_EQ(transport.writes, 1);
  return true;
}

bool applies_a_same_sequence_event_once_when_the_ack_is_lost() {
  Transport transport;
  GraphSink graph_sink;
  EventSink event_sink;
  LinkSession session = make_session(transport, graph_sink);
  session.set_event_callbacks(on_param, &event_sink, nullptr, nullptr, nullptr,
                              nullptr, nullptr, nullptr);

  std::array<std::uint8_t, partch::link::kParamSetPayloadBytes> payload{};
  CHECK(partch::link::encode_param_set({3, 2, 440.0f, 25}, payload.data(),
                                       payload.size()));
  const Frame frame{MessageType::ParamSet, 70, payload.data(), payload.size()};
  transport.fail_writes = 1;
  CHECK(!session.handle(frame, 0));
  CHECK_EQ(event_sink.param_calls, 1);

  CHECK(session.handle(frame, 1));
  CHECK_EQ(event_sink.param_calls, 1);
  CHECK_EQ(event_sink.last_param.node_id, 3u);
  return true;
}

bool commits_a_same_sequence_graph_once_when_the_ack_is_lost() {
  std::vector<std::uint8_t> graph = load_fixture();
  graph[8] = 2;
  graph[9] = 0;
  graph[10] = 0;
  graph[11] = 0;
  const std::uint32_t graph_crc = partch::checksum::crc32_iso_hdlc(
      graph.data(), graph.size());
  Transport transport;
  GraphSink sink;
  LinkSession session = make_session(transport, sink);

  CHECK(begin_graph(session, 80, 2, graph.size(), graph_crc));
  CHECK(send_graph_data(session, 81, 2, 0, graph.data(), graph.size()));
  std::array<std::uint8_t, partch::link::kGraphCommitPayloadBytes> payload{};
  CHECK(partch::link::encode_graph_commit({2, graph_crc}, payload.data(),
                                           payload.size()));
  const Frame frame{MessageType::GraphCommit, 82, payload.data(),
                    payload.size()};
  transport.fail_writes = 1;
  CHECK(!session.handle(frame, 0));
  CHECK_EQ(sink.calls, 1);
  CHECK_EQ(session.active_generation(), 2u);

  CHECK(session.handle(frame, 1));
  CHECK_EQ(sink.calls, 1);
  CHECK_EQ(session.active_generation(), 2u);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"accepts_hello_and_marks_the_link_offline_after_heartbeat_timeout",
       accepts_hello_and_marks_the_link_offline_after_heartbeat_timeout},
      {"keeps_the_link_offline_when_hello_ack_write_fails",
       keeps_the_link_offline_when_hello_ack_write_fails},
      {"keeps_the_active_graph_unchanged_until_a_valid_commit",
       keeps_the_active_graph_unchanged_until_a_valid_commit},
      {"rejects_install_when_graph_persistence_fails",
       rejects_install_when_graph_persistence_fails},
      {"accepts_duplicate_chunks_once_and_rejects_discontinuous_offsets",
       accepts_duplicate_chunks_once_and_rejects_discontinuous_offsets},
      {"rejects_crc_corruption_and_disconnect_without_touching_active_graph",
       rejects_crc_corruption_and_disconnect_without_touching_active_graph},
      {"aborts_staging_without_changing_the_active_graph",
       aborts_staging_without_changing_the_active_graph},
      {"stages_a_32_kib_transfer_in_512_byte_chunks_without_activating_it",
       stages_a_32_kib_transfer_in_512_byte_chunks_without_activating_it},
      {"retries_an_unacknowledged_transfer_three_times_and_stops",
       retries_an_unacknowledged_transfer_three_times_and_stops},
      {"treats_duplicate_ack_as_a_successful_transfer",
       treats_duplicate_ack_as_a_successful_transfer},
      {"applies_a_same_sequence_event_once_when_the_ack_is_lost",
       applies_a_same_sequence_event_once_when_the_ack_is_lost},
      {"commits_a_same_sequence_graph_once_when_the_ack_is_lost",
       commits_a_same_sequence_graph_once_when_the_ack_is_lost},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
