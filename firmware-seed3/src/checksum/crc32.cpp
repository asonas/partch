#include "checksum/crc32.h"

namespace partch::checksum {

std::uint32_t crc32_iso_hdlc(const std::uint8_t* data, std::size_t size) {
  constexpr std::uint32_t kPolynomial = 0xedb88320u;
  std::uint32_t value = 0xffffffffu;

  for (std::size_t index = 0; index < size; ++index) {
    value ^= data[index];
    for (int bit = 0; bit < 8; ++bit) {
      const std::uint32_t mask = -(value & 1u);
      value = (value >> 1) ^ (kPolynomial & mask);
    }
  }
  return ~value;
}

}  // namespace partch::checksum
