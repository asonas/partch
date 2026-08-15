#pragma once

#include "link/link_protocol.h"

#include <cstddef>
#include <cstdint>

namespace partch::link {

enum class FrameDecodeStatus : std::uint8_t {
  NeedMore,
  FrameReady,
  InvalidMagic,
  InvalidVersion,
  InvalidHeader,
  PayloadTooLarge,
  CrcMismatch,
};

struct Frame {
  MessageType type = MessageType::Error;
  std::uint32_t sequence = 0;
  const std::uint8_t* payload = nullptr;
  std::size_t payload_size = 0;
};

struct PushResult {
  FrameDecodeStatus status = FrameDecodeStatus::NeedMore;
  std::size_t consumed = 0;
  Frame frame{};
};

std::uint32_t payload_crc32(const std::uint8_t* data, std::size_t bytes);

std::size_t encode_frame(MessageType type, std::uint32_t sequence,
                         const std::uint8_t* payload, std::size_t payload_size,
                         std::uint8_t* output, std::size_t output_capacity);

class FrameDecoder {
 public:
  FrameDecoder(std::uint8_t* payload_buffer, std::size_t payload_capacity);

  PushResult push(const std::uint8_t* bytes, std::size_t count);
  void reset();

 private:
  static std::uint16_t read_u16(const std::uint8_t* bytes);
  static std::uint32_t read_u32(const std::uint8_t* bytes);
  PushResult invalid(FrameDecodeStatus status, std::size_t consumed);

  std::uint8_t header_[kFrameHeaderBytes]{};
  std::size_t header_bytes_ = 0;
  std::uint8_t* payload_buffer_ = nullptr;
  std::size_t payload_capacity_ = 0;
  std::size_t expected_payload_bytes_ = 0;
  std::size_t payload_bytes_ = 0;
  std::uint32_t expected_crc_ = 0;
  MessageType message_type_ = MessageType::Error;
  std::uint32_t sequence_ = 0;
};

}  // namespace partch::link
