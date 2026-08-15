#pragma once

#include <cstddef>
#include <cstdint>

namespace partch::checksum {

std::uint32_t crc32_iso_hdlc(const std::uint8_t* data, std::size_t size);

}  // namespace partch::checksum
