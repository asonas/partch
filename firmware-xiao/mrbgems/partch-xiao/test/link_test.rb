# frozen_string_literal: true

require "minitest/autorun"
require "partch/graph"
require "partch/link"

class LinkTest < Minitest::Test
  class FakeTransport
    attr_reader :writes

    attr_accessor :ack, :heartbeat_ack, :ack_status

    def initialize(ack: true, heartbeat_ack: ack, ack_status: 0)
      @ack = ack
      @heartbeat_ack = heartbeat_ack
      @ack_status = ack_status
      @writes = []
      @reads = []
    end

    def write(bytes)
      @writes << bytes
      return bytes.bytesize unless @ack

      type = bytes.getbyte(5)
      sequence = bytes.byteslice(8, 4).unpack1("V")
      if type == Partch::Link::HELLO
        payload = [1, 0, 1, 0, 0, 0, 3].pack("V2C4V")
        @reads << frame(Partch::Link::HELLO_ACK, sequence, payload)
      elsif type == Partch::Link::HEARTBEAT && @heartbeat_ack
        payload = [sequence, @ack_status, 0].pack("VCCx2")
        @reads << frame(Partch::Link::ACK, sequence, payload)
      elsif type != Partch::Link::HELLO_ACK &&
            type != Partch::Link::HEARTBEAT && @ack
        payload = [sequence, @ack_status, 0].pack("VCCx2")
        @reads << frame(Partch::Link::ACK, sequence, payload)
      end
      bytes.bytesize
    end

    def read_nonblock(_bytes)
      return nil if @reads.empty?

      @reads.shift
    end

    private

    def frame(type, sequence, payload)
      Partch::Link::Frame.encode(type, sequence, payload)
    end
  end

  class EofTransport
    attr_reader :writes

    def initialize
      @writes = []
    end

    def write(bytes)
      @writes << bytes
      bytes.bytesize
    end

    def read_nonblock(_bytes)
      raise EOFError
    end
  end

  def setup
    Partch::Link.configure(nil)
  end

  def test_poll_handshakes_without_blocking_when_uart_is_absent
    started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    assert_equal false, Partch::Link.connected?
    assert_equal false, Partch::Link.poll
    assert_operator Process.clock_gettime(Process::CLOCK_MONOTONIC) - started, :<, 0.1
    assert_equal false, Partch::Link.status.fetch(:connected)
  end

  def test_connects_after_hello_ack_and_reports_seed3_status
    transport = FakeTransport.new
    Partch::Link.configure(transport)

    assert_equal true, Partch::Link.poll
    assert_equal true, Partch::Link.connected?
    assert_equal :running_connected, Partch::Link.status.fetch(:state)
    assert_equal 1, Partch::Link.status.fetch(:active_generation)
    assert_equal 1, transport.writes.length
    assert_equal Partch::Link::HELLO, transport.writes.first.getbyte(5)

    sleep 0.101
    assert_equal true, Partch::Link.poll
    assert_equal Partch::Link::HEARTBEAT, transport.writes[1].getbyte(5)

    sleep 0.11
    assert_equal true, Partch::Link.poll
    assert_equal 2, transport.writes.length
  end

  def test_sends_graph_in_512_byte_chunks_and_waits_for_each_ack
    transport = FakeTransport.new
    Partch::Link.configure(transport)
    Partch::Link.poll

    bytes = "g".b * 1_025
    graph = Struct.new(:bytes) { def to_graph_ir = bytes }.new(bytes)
    assert_equal true, Partch::Link.send_graph(graph, :install)

    types = transport.writes.map { |wire| wire.getbyte(5) }
    assert_equal [Partch::Link::HELLO, Partch::Link::GRAPH_BEGIN,
                  Partch::Link::GRAPH_DATA, Partch::Link::GRAPH_DATA,
                  Partch::Link::GRAPH_DATA, Partch::Link::GRAPH_COMMIT], types
    data_writes = transport.writes.select do |wire|
      wire.getbyte(5) == Partch::Link::GRAPH_DATA
    end
    assert_equal [540, 540, 29], data_writes.map(&:bytesize)
  end

  def test_sends_parameter_and_note_events
    transport = FakeTransport.new
    Partch::Link.configure(transport)
    Partch::Link.poll

    assert Partch::Link.send_param(3, 2, 440.0, ramp_ms: 25)
    assert Partch::Link.send_note(1, 60, 100, on: true)

    param = transport.writes[-2]
    note = transport.writes[-1]
    assert_equal Partch::Link::PARAM_SET, param.getbyte(5)
    assert_equal [3, 2, 440.0, 25, 0], param.byteslice(20, 12).unpack("vvevv")
    assert_equal Partch::Link::NOTE_EVENT, note.getbyte(5)
    assert_equal [1, 60, 100, 1], note.byteslice(20, 4).bytes
  end

  def test_raises_link_error_immediately_when_sending_while_disconnected
    graph = Struct.new(:bytes) { def to_graph_ir = bytes }.new("graph".b)

    assert_raises(Partch::LinkError) { Partch::Link.send_graph(graph, :volatile) }
    assert_raises(Partch::LinkError) { Partch::Link.send_param(1, 2, 3.0) }
    assert_raises(Partch::LinkError) { Partch::Link.send_note(0, 60, 100) }
  end

  def test_raises_link_error_after_three_unacknowledged_attempts
    transport = FakeTransport.new(ack: false)
    Partch::Link.configure(transport)
    Partch::Link.instance_variable_set(:@connected, true)

    assert_raises(Partch::LinkError) { Partch::Link.send_param(1, 2, 3.0) }
    assert_equal 3, transport.writes.length
  end

  def test_duplicate_ack_is_successful
    transport = FakeTransport.new(ack_status: 2)
    Partch::Link.configure(transport)
    Partch::Link.poll

    assert Partch::Link.send_param(1, 2, 3.0)
    assert_equal true, Partch::Link.connected?
  end

  def test_timeout_marks_link_disconnected_and_hello_ack_reconnects
    transport = FakeTransport.new(ack: false)
    Partch::Link.configure(transport)
    Partch::Link.instance_variable_set(:@connected, true)

    assert_raises(Partch::LinkError) { Partch::Link.send_param(1, 2, 3.0) }
    assert_equal false, Partch::Link.connected?
    assert_equal :running_xiao_offline, Partch::Link.status.fetch(:state)

    transport.ack = true
    assert_equal true, Partch::Link.poll
    assert_equal true, Partch::Link.connected?
    assert_equal :running_connected, Partch::Link.status.fetch(:state)
  end

  def test_heartbeat_timeout_marks_link_disconnected_and_reconnects
    transport = FakeTransport.new(heartbeat_ack: false)
    Partch::Link.configure(transport)
    assert_equal true, Partch::Link.poll

    4.times do
      sleep 0.11
      Partch::Link.poll
    end
    assert_equal false, Partch::Link.connected?

    transport.heartbeat_ack = true
    assert_equal true, Partch::Link.poll
    assert_equal true, Partch::Link.connected?
  end

  def test_failed_graph_transfer_sends_graph_abort
    transport = FakeTransport.new(ack: false)
    Partch::Link.configure(transport)
    Partch::Link.instance_variable_set(:@connected, true)
    bytes = "g".b * 1_025
    bytes.setbyte(8, 2)
    graph = Struct.new(:bytes) { def to_graph_ir = bytes }.new(bytes)

    assert_raises(Partch::LinkError) { Partch::Link.send_graph(graph, :volatile) }
    assert_equal Partch::Link::GRAPH_BEGIN, transport.writes[0].getbyte(5)
    assert_equal Partch::Link::GRAPH_ABORT, transport.writes.last.getbyte(5)
  end

  def test_eof_during_parameter_request_raises_link_error
    transport = EofTransport.new
    Partch::Link.configure(transport)
    Partch::Link.instance_variable_set(:@connected, true)

    assert_raises(Partch::LinkError) { Partch::Link.send_param(1, 2, 3.0) }
    assert_equal false, Partch::Link.connected?
    assert_equal :running_xiao_offline, Partch::Link.status.fetch(:state)
  end

  def test_eof_during_graph_transfer_raises_and_sends_graph_abort
    transport = EofTransport.new
    Partch::Link.configure(transport)
    Partch::Link.instance_variable_set(:@connected, true)
    bytes = "g".b * 1_025
    bytes.setbyte(8, 2)
    graph = Struct.new(:bytes) { def to_graph_ir = bytes }.new(bytes)

    assert_raises(Partch::LinkError) { Partch::Link.send_graph(graph, :volatile) }
    assert_equal Partch::Link::GRAPH_BEGIN, transport.writes[0].getbyte(5)
    assert_equal Partch::Link::GRAPH_ABORT, transport.writes.last.getbyte(5)
  end
end
