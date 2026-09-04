#pragma once

#include <cstddef>
#include <cstdint>

namespace partch::storage {

constexpr std::uint32_t kGraphSlotAOffset = 0x7a0000;
constexpr std::uint32_t kGraphSlotBOffset = 0x7b0000;
constexpr std::size_t kGraphSlotSize = 0x10000;

class GraphStorageDevice {
 public:
  virtual ~GraphStorageDevice() = default;

  virtual std::size_t capacity() const = 0;
  virtual bool read(std::uint32_t offset, std::uint8_t* destination,
                    std::size_t size) = 0;
  virtual bool write(std::uint32_t offset, const std::uint8_t* source,
                     std::size_t size) = 0;
  virtual bool erase(std::uint32_t offset, std::size_t size) = 0;
};

}  // namespace partch::storage
