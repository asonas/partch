# frozen_string_literal: true

require "minitest/autorun"
require "partch"

class PartchApiTest < Minitest::Test
  class FakeTransport
    attr_reader :writes
    attr_accessor :ack

    def initialize(ack: true)
      @ack = ack
      @writes = []
      @reads = []
    end

    def write(bytes)
      @writes << bytes
      type = bytes.getbyte(5)
      sequence = bytes.byteslice(8, 4).unpack1("V")
      if type == Partch::Link::HELLO
        @reads << frame(Partch::Link::HELLO_ACK, sequence,
                        [1, 1, 1, 0, 0, 0, 3].pack("V2C4V"))
      elsif @ack && type != Partch::Link::ACK
        @reads << frame(Partch::Link::ACK, sequence,
                        [sequence, 0, 0].pack("VCCx2"))
      end
      bytes.bytesize
    end

    def read_nonblock(_max_bytes)
      return nil if @reads.empty?

      @reads.shift
    end

    def queue_event(type, payload, sequence: 99)
      @reads << frame(type, sequence, payload)
    end

    private

    def frame(type, sequence, payload)
      Partch::Link::Frame.encode(type, sequence, payload)
    end
  end

  def setup
    @transport = FakeTransport.new
    Partch.configure(@transport)
    Partch.poll
  end

  def teardown
    Partch.configure(nil)
  end

  def test_graph_apply_and_install_select_the_requested_transaction_mode
    graph = basic_graph

    assert_same graph, graph.apply!
    assert_equal 0, graph_begin_mode

    assert_same graph, graph.install!
    assert_equal 1, graph_begin_mode
    assert_same graph, Partch.active_graph
  end

  def test_status_and_connected_state_are_available_without_seed3
    assert_equal true, Partch.connected?
    assert_equal :running_connected, Partch.status.fetch(:state)

    Partch.configure(nil)

    assert_equal false, Partch.connected?
    assert_equal false, Partch.status.fetch(:connected)
  end

  def test_link_diagnostics_report_hello_exchange
    diagnostics = Partch.link_diagnostics

    assert_equal 1, diagnostics.fetch(:hello_sent)
    assert_equal 1, diagnostics.fetch(:hello_ack_received)
  end

  def test_diag_polls_and_reports_the_link_snapshot
    diagnostics = Partch.diag

    assert_equal true, diagnostics.fetch(:poll)
    assert_equal true, diagnostics.fetch(:connected)
    assert_equal :running_connected,
                 diagnostics.fetch(:status).fetch(:state)
    assert_equal 1, diagnostics.fetch(:link).fetch(:hello_sent)
    assert_nil diagnostics.fetch(:protocol_error)
    assert_nil diagnostics.fetch(:last_error)
  end

  def test_xiao_boot_wrapper_is_connected_to_the_r2p2_startup_hook
    wrapper = File.read(File.expand_path("../ruby/boot.rb", __dir__))
    startup = File.read(File.expand_path(
      "../../lib/picoruby/mrbgems/picoruby-r2p2/mrblib/main_task.rb", __dir__
    ))

    assert_match(/require ["']partch["']\s+Partch\.boot!/, wrapper)
    assert_match(/defined\?\(PartchXiao\).*require ["']partch["'].*Partch\.boot!/m,
                 startup)
  end

  def test_callbacks_receive_seed3_pot_and_midi_events
    pot_event = nil
    midi_event = nil
    Partch.on_pot { |event| pot_event = event }
    Partch.on_midi { |event| midi_event = event }

    @transport.queue_event(Partch::Link::POT_EVENT,
                           [2, 0, 32_768, 123].pack("CCvV"))
    @transport.queue_event(Partch::Link::MIDI_EVENT,
                           [0x90, 60, 100, 3, 456].pack("C4V"))
    Partch.poll

    assert_equal({index: 2, normalized: 32_768, sample_counter: 123}, pot_event)
    assert_equal({status: 0x90, data1: 60, data2: 100, byte_count: 3,
                   timestamp_ms: 456}, midi_event)
  end

  def test_failed_graph_is_reported_and_does_not_become_active
    @transport.ack = false
    graph = basic_graph

    assert_raises(Partch::LinkError) { graph.apply! }
    assert_nil Partch.active_graph
    assert_match(/ACK timeout/, Partch.last_error.to_s)
  end

  private

  def basic_graph
    Partch.graph(generation: 7) do
      osc = oscillator(:sine, frequency_hz: 440.0)
      output(osc)
    end
  end

  def graph_begin_mode
    begin_frame = @transport.writes.reverse.find do |wire|
      wire.getbyte(5) == Partch::Link::GRAPH_BEGIN
    end
    begin_frame.byteslice(20 + 12, 1).unpack1("C")
  end
end
