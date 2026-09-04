# frozen_string_literal: true

require "zlib"

module PartchSeed3
  module MessageType
    LOAD_VOLATILE = 1
    INSTALL = 2
    STATUS = 3
    PING = 4
    REBOOT = 5
    RESPONSE = 128
  end

  module ResponseStatus
    OK = 0
    PROTOCOL_ERROR = 1
    PAYLOAD_TOO_LARGE = 2
    CHECKSUM_ERROR = 3
    BYTECODE_VERSION_ERROR = 4
    EVALUATION_ERROR = 5
    VALIDATION_ERROR = 6
    BUSY = 7
    STORAGE_ERROR = 8
    RECOVERY_REQUIRED = 9
  end

  WireFrame = Data.define(:type, :request_id, :payload)
  FrameHeader = Data.define(:type, :request_id, :payload_length, :crc32)

  class FrameError < StandardError; end

  module FrameCodec
    MAGIC = "PTCH".b
    PROTOCOL_VERSION = 1
    HEADER_BYTES = 20
    MAX_PAYLOAD_BYTES = 32 * 1024
    STATUS_PAYLOAD_BYTES = 18

    module_function

    def crc32(payload)
      Zlib.crc32(payload.to_s.b)
    end

    def encode(type:, request_id:, payload: "".b)
      payload = payload.to_s.b
      validate_payload_length!(payload.bytesize)
      unless request_id.is_a?(Integer) && request_id.between?(0, 0xffff_ffff)
        raise FrameError, "request id is outside the uint32 range"
      end

      header = [MAGIC, PROTOCOL_VERSION, type, HEADER_BYTES, request_id,
                payload.bytesize, crc32(payload)].pack("a4CCvVVV")
      header + payload
    end

    def decode_header(header)
      unless header.is_a?(String) && header.bytesize == HEADER_BYTES
        raise FrameError, "incomplete frame header"
      end

      magic, version, type, header_size, request_id, payload_length, checksum =
        header.unpack("a4CCvVVV")
      raise FrameError, "invalid frame magic" unless magic == MAGIC
      raise FrameError, "unsupported protocol version: #{version}" unless version == PROTOCOL_VERSION
      raise FrameError, "invalid frame header size" unless header_size == HEADER_BYTES

      validate_payload_length!(payload_length)
      FrameHeader.new(type, request_id, payload_length, checksum)
    end

    def decode(wire)
      wire = wire.to_s.b
      header = decode_header(wire.byteslice(0, HEADER_BYTES))
      expected_size = HEADER_BYTES + header.payload_length
      raise FrameError, "incomplete frame payload" unless wire.bytesize == expected_size

      payload = wire.byteslice(HEADER_BYTES, header.payload_length).to_s.b
      unless crc32(payload) == header.crc32
        raise FrameError, "frame checksum mismatch"
      end

      WireFrame.new(header.type, header.request_id, payload)
    end

    def validate_payload_length!(length)
      return if length.between?(0, MAX_PAYLOAD_BYTES)

      raise FrameError,
            "payload is #{length} bytes; maximum is #{MAX_PAYLOAD_BYTES}"
    end
    private_class_method :validate_payload_length!
  end
end
