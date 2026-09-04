#include "test_support.h"

#include <cstddef>
#include <cstdint>
#include <cstdio>

namespace partch::storage {
std::uint32_t crc32(const std::uint8_t* data, std::size_t size);
}

namespace {

bool calculates_iso_hdlc_crc32() {
  constexpr std::uint8_t input[] = {
      '1', '2', '3', '4', '5', '6', '7', '8', '9',
  };

  CHECK_EQ(partch::storage::crc32(input, sizeof(input)), 0xcbf43926u);
  return true;
}

}  // namespace

int main() {
  const bool passed = calculates_iso_hdlc_crc32();
  std::printf("%s %s\n", passed ? "PASS" : "FAIL",
              "calculates_iso_hdlc_crc32");
  return passed ? 0 : 1;
}
