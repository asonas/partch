# frozen_string_literal: true

require_relative "frame"
require_relative "transport"

module PartchSeed3
  Response = Data.define(:request_id, :status, :payload)
  StatusResponse = Data.define(
    :request_id,
    :status,
    :active_bytecode_crc,
    :installed_generation,
    :callback_overrun_count,
    :free_vm_memory,
    :last_error
  )

  class ResponseError < StandardError; end
  class ResponseMismatch < ResponseError; end

  class Session
    def initialize(transport, timeout: 2.0)
      @transport = transport
      @timeout = timeout
      @next_request_id = 1
    end

    def ping
      request(MessageType::PING)
    end

    def load_volatile(bytecode)
      request(MessageType::LOAD_VOLATILE, bytecode)
    end

    def install(bytecode_crc32)
      request(MessageType::INSTALL, [bytecode_crc32].pack("V"))
    end

    def status
      response = request(MessageType::STATUS)
      return response unless response.status == ResponseStatus::OK

      expected_payload_bytes = FrameCodec::STATUS_PAYLOAD_BYTES - 1
      unless response.payload.bytesize == expected_payload_bytes
        raise ResponseError,
              "status payload must be #{expected_payload_bytes} bytes"
      end

      active_bytecode_crc, installed_generation, callback_overrun_count,
        free_vm_memory, last_error = response.payload.unpack("VVVVC")
      StatusResponse.new(
        response.request_id,
        response.status,
        active_bytecode_crc,
        installed_generation,
        callback_overrun_count,
        free_vm_memory,
        last_error
      )
    end

    def reboot
      request(MessageType::REBOOT)
    end

    def reconnect!(transport)
      @transport = transport
      @next_request_id = 1
    end

    def close
      @transport.close if @transport.respond_to?(:close)
    end

    private

    def request(type, payload = "".b)
      request_id = next_request_id
      wire = FrameCodec.encode(type: type, request_id: request_id, payload: payload)
      @transport.write_all(wire)
      response = read_response
      unless response.request_id == request_id
        raise ResponseMismatch,
              "expected response for request #{request_id}, got #{response.request_id}"
      end
      response
    end

    def read_response
      header_wire = @transport.read_exact(FrameCodec::HEADER_BYTES, timeout: @timeout)
      header = FrameCodec.decode_header(header_wire)
      payload = @transport.read_exact(header.payload_length, timeout: @timeout)
      frame = FrameCodec.decode(header_wire + payload)
      unless frame.type == MessageType::RESPONSE
        raise ResponseError, "expected response frame, got type #{frame.type}"
      end
      raise ResponseError, "response payload is empty" if frame.payload.empty?

      Response.new(frame.request_id, frame.payload.getbyte(0), frame.payload.byteslice(1..).to_s.b)
    end

    def next_request_id
      request_id = @next_request_id
      @next_request_id = (@next_request_id + 1) & 0xffff_ffff
      @next_request_id = 1 if @next_request_id.zero?
      request_id
    end
  end
end
