# frozen_string_literal: true

require "digest"
require "json"
require "minitest/autorun"
require "partch/graph"

class GraphIrTest < Minitest::Test
  FIXTURE_DIR = File.expand_path(
    "../../../../test/fixtures/graph-ir/v1",
    __dir__
  )

  def test_basic_saw_matches_the_cross_language_fixture
    encoded = basic_saw_graph.to_graph_ir
    fixture = File.binread(File.join(FIXTURE_DIR, "basic_saw.bin"))
    metadata = JSON.parse(File.read(File.join(FIXTURE_DIR, "basic_saw.json")))

    assert_equal fixture, encoded
    assert_equal "PGRF", encoded.byteslice(0, 4)

    fields = encoded.byteslice(4, 28).unpack("v2Vv4V3")
    assert_equal [1, 32, 1, 3, 2, 5, 2, 164,
                  metadata.fetch("payload_crc32").to_i(16), 0], fields
    assert_equal metadata.fetch("sha256"), Digest::SHA256.hexdigest(encoded)
  end

  def test_same_definition_always_encodes_to_the_same_bytes
    assert_equal basic_saw_graph.to_graph_ir, basic_saw_graph.to_graph_ir
  end

  def test_builds_all_initial_nodes_and_four_pot_bindings
    graph = Partch.graph do
      osc = oscillator(:triangle, frequency_hz: 220.0)
      mix = mixer(osc)
      envelope = adsr(mix, attack: 0.01, decay: 0.1, sustain: 0.7,
                      release: 0.3)
      filter = lowpass(envelope, cutoff_hz: 2_000.0)
      amp = gain(filter, level: 0.4)
      output(amp)

      pot(0).bind(osc, :frequency_hz, min: 40.0, max: 2_000.0,
                  offline: true)
      pot(1).bind(filter, :cutoff_hz, min: 80.0, max: 12_000.0,
                  offline: true)
      pot(2).bind(amp, :level, min: 0.0, max: 1.0, offline: true)
      pot(3).bind(envelope, :attack, min: 0.001, max: 2.0,
                  offline: true)
      midi.note_to(osc)
    end

    assert_equal [1, 2, 3, 4, 5, 6], graph.nodes.map(&:type_id)
    assert_equal [1, 2, 3, 4, 5, 6], graph.nodes.map(&:id)
    assert_equal 5, graph.edges.length
    assert_equal 5, graph.bindings.length
    assert_equal [1, 1, 1, 1, 0], graph.bindings.map(&:flags)
  end

  def test_rejects_an_empty_graph
    error = assert_raises(Partch::GraphValidationError) do
      Partch.graph {}.to_graph_ir
    end

    assert_match(/empty/, error.message)
  end

  def test_accepts_32_nodes_and_rejects_the_33rd
    graph = Partch.graph do
      32.times { oscillator(:sine, frequency_hz: 440.0) }
    end
    assert_equal 32, graph.nodes.length
    assert_operator graph.to_graph_ir.bytesize, :<=, Partch::GraphIR::MAX_BYTES

    assert_raises(Partch::GraphLimitError) do
      Partch.graph do
        33.times { oscillator(:sine, frequency_hz: 440.0) }
      end
    end
  end

  def test_rejects_graph_ir_larger_than_32_kib
    Partch::GraphIR.validate_size!("\0" * Partch::GraphIR::MAX_BYTES)

    assert_raises(Partch::GraphLimitError) do
      Partch::GraphIR.validate_size!("\0" * (Partch::GraphIR::MAX_BYTES + 1))
    end
  end

  def test_rejects_duplicate_node_ids
    graph = Partch.graph do
      oscillator(:sine, frequency_hz: 440.0)
    end
    graph.nodes << graph.nodes.first

    error = assert_raises(Partch::GraphValidationError) do
      graph.to_graph_ir
    end
    assert_match(/duplicate node id/, error.message)
  end

  def test_rejects_cycles
    graph = Partch.graph do
      osc = oscillator(:sine, frequency_hz: 440.0)
      first = gain(osc, level: 0.5)
      second = gain(first, level: 0.5)
      connect(second, first)
    end

    error = assert_raises(Partch::GraphValidationError) do
      graph.to_graph_ir
    end
    assert_match(/cycle/, error.message)
  end

  def test_rejects_invalid_waveforms
    error = assert_raises(Partch::GraphValidationError) do
      Partch.graph { oscillator(:noise, frequency_hz: 440.0) }
    end

    assert_match(/waveform/, error.message)
  end

  def test_rejects_nan_and_infinite_parameters
    [Float::NAN, Float::INFINITY, -Float::INFINITY].each do |value|
      graph = Partch.graph do
        oscillator(:sine, frequency_hz: value)
      end

      error = assert_raises(Partch::GraphValidationError) do
        graph.to_graph_ir
      end
      assert_match(/finite/, error.message)
    end
  end

  def test_rejects_lowpass_resonance_before_encoding
    graph = Partch.graph do
      osc = oscillator(:sine, frequency_hz: 440.0)
      filter = lowpass(osc, cutoff_hz: 2_000.0, resonance: 0.2)
      output(filter)
    end

    error = assert_raises(Partch::GraphValidationError) do
      graph.to_graph_ir
    end
    assert_match(/lowpass resonance is not supported/, error.message)
  end

  def test_rejects_offline_safe_for_non_continuous_or_midi_sources
    gate_graph = Partch.graph do
      osc = oscillator(:sine, frequency_hz: 440.0)
      pot(0).bind(osc, :gate, min: 0.0, max: 1.0, offline: true)
    end
    midi_graph = Partch.graph do
      osc = oscillator(:sine, frequency_hz: 440.0)
      midi.note_to(osc, offline: true)
    end

    assert_raises(Partch::GraphValidationError) { gate_graph.to_graph_ir }
    assert_raises(Partch::GraphValidationError) { midi_graph.to_graph_ir }
  end

  def test_crc32_uses_iso_hdlc
    assert_equal 0xcbf43926, Partch::GraphIR.crc32("123456789")
  end

  private

  def basic_saw_graph
    Partch.graph do
      osc = oscillator(:saw, frequency_hz: 440.0)
      amp = gain(osc, level: 0.2)
      output(amp)
      pot(0).bind(osc, :frequency_hz, min: 40.0, max: 2_000.0,
                  offline: true)
      midi.note_to(osc)
    end
  end
end
