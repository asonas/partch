#include "audio/dsp_engine.h"
#include "audio/link_audio_bridge.h"
#include "checksum/crc32.h"
#include "graph/graph_ir.h"
#include "link/link_frame.h"
#include "link/link_session.h"
#include "test_support.h"

#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <iterator>
#include <vector>

namespace {

constexpr std::size_t kGraphHeaderBytes = 32;

using partch::audio::LinkAudioBridge;
using partch::graph::BindingSourceKind;
using partch::graph::GraphDefinition;
using partch::graph::NodeType;
using partch::link::Frame;
using partch::link::GraphMode;
using partch::link::LinkSession;
using partch::link::MessageType;

struct Transport {
  std::array<std::uint8_t, partch::link::kMaxFrameBytes> bytes{};
  std::size_t size = 0;
};

int write_frame(void* context, const void* data, std::size_t size) {
  auto& transport = *static_cast<Transport*>(context);
  if (size > transport.bytes.size()) return 0;
  std::memcpy(transport.bytes.data(), data, size);
  transport.size = size;
  return static_cast<int>(size);
}

std::vector<std::uint8_t> load_fixture() {
  std::ifstream input("../../test/fixtures/graph-ir/v1/basic_saw.bin",
                      std::ios::binary);
  return {std::istreambuf_iterator<char>(input),
          std::istreambuf_iterator<char>()};
}

bool send_graph(LinkSession& session, const std::vector<std::uint8_t>& graph,
                std::uint32_t generation) {
  const std::uint32_t crc =
      partch::checksum::crc32_iso_hdlc(graph.data(), graph.size());
  std::array<std::uint8_t, partch::link::kGraphBeginPayloadBytes> begin{};
  CHECK(partch::link::encode_graph_begin(
      {generation, static_cast<std::uint32_t>(graph.size()), crc,
       GraphMode::Volatile},
      begin.data(), begin.size()));
  CHECK(session.handle(
      {MessageType::GraphBegin, 1, begin.data(), begin.size()}, 0));

  std::array<std::uint8_t, partch::link::kMaxFramePayloadBytes> data{};
  CHECK(partch::link::encode_graph_data(
      {generation, 0, graph.data(), graph.size()}, data.data(), data.size()));
  CHECK(session.handle(
      {MessageType::GraphData, 2, data.data(),
       partch::link::kGraphDataPrefixBytes + graph.size()},
      0));

  std::array<std::uint8_t, partch::link::kGraphCommitPayloadBytes> commit{};
  CHECK(partch::link::encode_graph_commit(
      {generation, crc}, commit.data(), commit.size()));
  return session.handle(
      {MessageType::GraphCommit, 3, commit.data(), commit.size()}, 0);
}

GraphDefinition bound_graph() {
  GraphDefinition graph;
  graph.generation = 40;
  graph.payload_crc32 = 0x40404040u;
  graph.node_count = 3;
  graph.edge_count = 2;
  graph.parameter_count = 5;
  graph.binding_count = 2;
  graph.nodes[0] = {1, NodeType::Oscillator, 0, 0, 4, 0, 1};
  graph.nodes[1] = {2, NodeType::Gain, 0, 4, 1, 1, 1};
  graph.nodes[2] = {3, NodeType::StereoOutput, 0, 0, 0, 2, 0};
  graph.edges[0] = {1, 0, 2, 0};
  graph.edges[1] = {2, 0, 3, 0};
  graph.parameters[0] = {1, 1, 1.0f, 0, 0};
  graph.parameters[1] = {1, 2, 220.0f, 0, 0};
  graph.parameters[2] = {1, 3, 1.0f, 0, 0};
  graph.parameters[3] = {1, 4, 0.0f, 0, 0};
  graph.parameters[4] = {2, 1, 0.0f, 0, 0};
  graph.bindings[0] =
      {BindingSourceKind::Pot, 0, 2, 1, 0.0f, 1.0f, 0, 0};
  graph.bindings[1] =
      {BindingSourceKind::MidiNote, 0, 1, 0, 0.0f, 127.0f, 0, 0};
  return graph;
}

template <typename Payload>
bool send_event(LinkSession& session, MessageType type, const Payload& value,
                bool (*encode)(const Payload&, std::uint8_t*, std::size_t),
                std::size_t payload_size, std::uint32_t sequence) {
  std::array<std::uint8_t, partch::link::kParamSetPayloadBytes> payload{};
  CHECK(encode(value, payload.data(), payload.size()));
  return session.handle(
      {type, sequence, payload.data(), payload_size}, 0);
}

bool production_callbacks_reach_the_audio_runtime_queues() {
  SpscCommandQueue<DspEngine::kCommandQueueCapacity> commands;
  DspEngine dsp(commands, 48000.0f);
  LinkAudioBridge bridge(dsp);
  Transport transport;
  LinkSession session(write_frame, &transport, LinkAudioBridge::graph_ready,
                      &bridge);
  session.set_event_callbacks(
      LinkAudioBridge::param, &bridge, LinkAudioBridge::note, &bridge,
      LinkAudioBridge::pot, &bridge, LinkAudioBridge::midi, &bridge);

  std::vector<std::uint8_t> fixture = load_fixture();
  fixture[8] = 9;
  fixture[9] = 0;
  fixture[10] = 0;
  fixture[11] = 0;
  const std::uint32_t payload_crc = partch::checksum::crc32_iso_hdlc(
      fixture.data() + kGraphHeaderBytes,
      fixture.size() - kGraphHeaderBytes);
  fixture[28] = static_cast<std::uint8_t>(payload_crc);
  fixture[29] = static_cast<std::uint8_t>(payload_crc >> 8);
  fixture[30] = static_cast<std::uint8_t>(payload_crc >> 16);
  fixture[31] = static_cast<std::uint8_t>(payload_crc >> 24);
  CHECK(send_graph(session, fixture, 9));

  float left[partch::audio::GraphEngine::kBlockSize]{};
  float right[partch::audio::GraphEngine::kBlockSize]{};
  float* output[] = {left, right};
  dsp.process(output, partch::audio::GraphEngine::kBlockSize);
  CHECK_EQ(dsp.graph_metrics().active_generation, 9u);

  CHECK(dsp.prepare_graph(bound_graph()));
  dsp.process(output, partch::audio::GraphEngine::kBlockSize);
  CHECK_EQ(dsp.graph_metrics().active_generation, 40u);

  CHECK(send_event(session, MessageType::ParamSet,
                   partch::link::ParamSetPayload{2, 1, 0.5f, 0},
                   partch::link::encode_param_set,
                   partch::link::kParamSetPayloadBytes, 10));
  CHECK(send_event(session, MessageType::NoteEvent,
                   partch::link::NoteEventPayload{0, 69, 127, true},
                   partch::link::encode_note_event,
                   partch::link::kNoteEventPayloadBytes, 11));
  dsp.process(output, partch::audio::GraphEngine::kBlockSize);
  bool note_has_signal = false;
  for (float sample : left) {
    note_has_signal = note_has_signal || std::fabs(sample) > 0.00001f;
  }
  CHECK(note_has_signal);

  CHECK(send_event(session, MessageType::NoteEvent,
                   partch::link::NoteEventPayload{0, 69, 0, false},
                   partch::link::encode_note_event,
                   partch::link::kNoteEventPayloadBytes, 12));
  CHECK(send_event(session, MessageType::ParamSet,
                   partch::link::ParamSetPayload{2, 1, 0.0f, 0},
                   partch::link::encode_param_set,
                   partch::link::kParamSetPayloadBytes, 13));
  dsp.process(output, partch::audio::GraphEngine::kBlockSize);
  for (float sample : left) CHECK(std::fabs(sample) < 0.00001f);

  CHECK(send_event(session, MessageType::PotEvent,
                   partch::link::PotEventPayload{0, 65535, 1},
                   partch::link::encode_pot_event,
                   partch::link::kPotEventPayloadBytes, 14));
  CHECK(send_event(session, MessageType::MidiEvent,
                   partch::link::MidiEventPayload{0x90, 69, 127, 3, 2},
                   partch::link::encode_midi_event,
                   partch::link::kMidiEventPayloadBytes, 15));
  dsp.process(output, partch::audio::GraphEngine::kBlockSize);
  bool midi_has_signal = false;
  for (float sample : left) {
    midi_has_signal = midi_has_signal || std::fabs(sample) > 0.00001f;
  }
  CHECK(midi_has_signal);

  CHECK(send_event(session, MessageType::MidiEvent,
                   partch::link::MidiEventPayload{0x80, 69, 0, 3, 2},
                   partch::link::encode_midi_event,
                   partch::link::kMidiEventPayloadBytes, 16));
  dsp.process(output, partch::audio::GraphEngine::kBlockSize);
  for (float sample : left) CHECK(std::fabs(sample) < 0.00001f);
  return true;
}

bool records_parameter_and_binding_queue_overflow() {
  SpscCommandQueue<DspEngine::kCommandQueueCapacity> commands;
  DspEngine dsp(commands, 48000.0f);
  LinkAudioBridge bridge(dsp);

  const partch::link::ParamSetPayload parameter{1, 2, 440.0f, 0};
  for (std::size_t index = 0;
       index < partch::audio::GraphEngine::kParameterQueueCapacity + 1;
       ++index) {
    LinkAudioBridge::param(&bridge, parameter);
  }

  const partch::link::PotEventPayload pot{0, 32768, 0};
  for (std::size_t index = 0;
       index < partch::audio::GraphEngine::kBindingInputQueueCapacity + 1;
       ++index) {
    LinkAudioBridge::pot(&bridge, pot);
  }

  CHECK_EQ(dsp.graph_metrics().rejected_parameter_updates, 2u);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"production callbacks reach audio runtime queues",
       production_callbacks_reach_the_audio_runtime_queues},
      {"records parameter and binding queue overflow",
       records_parameter_and_binding_queue_overflow},
  };

  int failures = 0;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    if (!passed) ++failures;
  }
  return failures == 0 ? 0 : 1;
}
