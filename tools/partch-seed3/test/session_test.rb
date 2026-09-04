# frozen_string_literal: true

require_relative "test_helper"
require "partch_seed3/frame"
require "partch_seed3/session"
require "partch_seed3/transport"

class SessionTest < Minitest::Test
  class DeviceIO
    attr_reader :written

    def initialize
      @input = "".b
      @written = "".b
      @write_limit = 3
      @read_limit = 4
    end

    def write(bytes)
      count = [@write_limit, bytes.bytesize].min
      @written << bytes.byteslice(0, count)
      count
    end

    def read(count)
      return nil if @input.empty?

      count = [count, @read_limit].min
      chunk = @input.byteslice(0, count)
      @input = @input.byteslice(count..).to_s.b
      chunk
    end

    def queue_response(request_id, status: PartchSeed3::ResponseStatus::OK)
      queue_response_payload(request_id, [status].pack("C"))
    end

    def queue_response_payload(request_id, payload)
      @input << PartchSeed3::FrameCodec.encode(
        type: PartchSeed3::MessageType::RESPONSE,
        request_id: request_id,
        payload: payload
      )
    end

    def queue_mismatched_response
      queue_response(99)
    end
  end

  def build_session(io)
    PartchSeed3::Session.new(
      PartchSeed3::Transport.new(io),
      timeout: 0.1
    )
  end

  def test_ping_waits_for_the_matching_response
    io = DeviceIO.new
    session = build_session(io)
    io.queue_response(1)

    response = session.ping

    assert_equal PartchSeed3::ResponseStatus::OK, response.status
    request = PartchSeed3::FrameCodec.decode(io.written)
    assert_equal PartchSeed3::MessageType::PING, request.type
    assert_equal 1, request.request_id
  end

  def test_reboot_sends_the_reboot_message
    io = DeviceIO.new
    session = build_session(io)
    io.queue_response(1)

    session.reboot

    request = PartchSeed3::FrameCodec.decode(io.written)
    assert_equal PartchSeed3::MessageType::REBOOT, request.type
    assert_empty request.payload
  end

  def test_rejects_a_mismatched_response_id
    io = DeviceIO.new
    session = build_session(io)
    io.queue_mismatched_response

    assert_raises(PartchSeed3::ResponseMismatch) { session.ping }
  end

  def test_reconnect_can_start_a_new_request_id
    first_io = DeviceIO.new
    first_session = build_session(first_io)
    first_io.queue_response(1)
    first_session.ping

    second_io = DeviceIO.new
    second_session = build_session(second_io)
    second_io.queue_response(1)
    second_session.ping

    assert_equal 1, PartchSeed3::FrameCodec.decode(second_io.written).request_id
  end

  def test_status_decodes_telemetry_payload
    io = DeviceIO.new
    session = build_session(io)
    io.queue_response_payload(
      1,
      [PartchSeed3::ResponseStatus::OK, 0x1234_5678, 7, 2, 12_345,
       PartchSeed3::ResponseStatus::EVALUATION_ERROR].pack("CVVVVC")
    )

    response = session.status

    assert_equal 0x1234_5678, response.active_bytecode_crc
    assert_equal 7, response.installed_generation
    assert_equal 2, response.callback_overrun_count
    assert_equal 12_345, response.free_vm_memory
    assert_equal PartchSeed3::ResponseStatus::EVALUATION_ERROR,
                 response.last_error
  end
end
