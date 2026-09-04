# frozen_string_literal: true

require_relative "test_helper"
require "partch_seed3/transport"
require "tempfile"

class TransportTest < Minitest::Test
  class ScriptedIO
    attr_reader :written

    def initialize(input: "".b, write_limit: nil, read_limit: nil,
                   disconnected: false)
      @input = input.b
      @write_limit = write_limit
      @read_limit = read_limit
      @disconnected = disconnected
      @written = "".b
    end

    def write(bytes)
      count = @write_limit ? [@write_limit, bytes.bytesize].min : bytes.bytesize
      @written << bytes.byteslice(0, count)
      count
    end

    def read(count)
      raise EOFError if @disconnected
      return nil if @input.empty?

      count = [count, @read_limit].compact.min
      chunk = @input.byteslice(0, count)
      @input = @input.byteslice(count..).to_s.b
      chunk
    end
  end

  def test_write_all_handles_partial_writes
    io = ScriptedIO.new(write_limit: 2)
    transport = PartchSeed3::Transport.new(io)

    transport.write_all("abcdef".b)

    assert_equal "abcdef".b, io.written
  end

  def test_read_exact_handles_partial_reads
    io = ScriptedIO.new(input: "abcdef".b, read_limit: 2)
    transport = PartchSeed3::Transport.new(io)

    assert_equal "abcdef".b, transport.read_exact(6, timeout: 0.1)
  end

  def test_timeout_is_reported_when_no_bytes_arrive
    now = 0.0
    io = ScriptedIO.new
    transport = PartchSeed3::Transport.new(
      io,
      clock: -> { now += 0.01 },
      sleeper: ->(_seconds) {}
    )

    assert_raises(PartchSeed3::TransportTimeout) do
      transport.read_exact(1, timeout: 0.02)
    end
  end

  def test_disconnect_is_reported
    io = ScriptedIO.new(disconnected: true)
    transport = PartchSeed3::Transport.new(io)

    assert_raises(PartchSeed3::TransportDisconnected) do
      transport.read_exact(1, timeout: 0.1)
    end
  end

  def test_serial_transport_opens_device_path
    Tempfile.create("partch-seed3") do |file|
      transport = PartchSeed3::SerialTransport.open(file.path)

      assert_instance_of PartchSeed3::SerialTransport, transport
    ensure
      transport&.close
    end
  end
end
