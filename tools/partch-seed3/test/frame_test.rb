# frozen_string_literal: true

require_relative "test_helper"
require "partch_seed3/frame"

class FrameTest < Minitest::Test
  def test_encodes_the_same_little_endian_header_as_the_device
    payload = "ok".b
    crc = Zlib.crc32(payload)
    expected_header = ["PTCH", 1, PartchSeed3::MessageType::PING, 20,
                       0x12345678, payload.bytesize, crc].pack("a4CCvVVV")

    frame = PartchSeed3::FrameCodec.encode(
      type: PartchSeed3::MessageType::PING,
      request_id: 0x12345678,
      payload: payload
    )

    assert_equal expected_header + payload, frame
  end

  def test_decodes_a_frame_and_checks_crc
    wire = PartchSeed3::FrameCodec.encode(
      type: PartchSeed3::MessageType::LOAD_VOLATILE,
      request_id: 42,
      payload: "RITE0400fixture".b
    )

    decoded = PartchSeed3::FrameCodec.decode(wire)

    assert_equal PartchSeed3::MessageType::LOAD_VOLATILE, decoded.type
    assert_equal 42, decoded.request_id
    assert_equal "RITE0400fixture".b, decoded.payload
  end

  def test_uses_iso_hdlc_crc32_fixture
    assert_equal 0xcbf4_3926, PartchSeed3::FrameCodec.crc32("123456789".b)
  end

  def test_rejects_crc_mismatch
    wire = PartchSeed3::FrameCodec.encode(
      type: PartchSeed3::MessageType::PING,
      request_id: 1,
      payload: "x".b
    )
    wire.setbyte(-1, "y".ord)

    assert_raises(PartchSeed3::FrameError) do
      PartchSeed3::FrameCodec.decode(wire)
    end
  end
end
