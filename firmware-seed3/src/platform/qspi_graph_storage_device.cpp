#include "platform/qspi_graph_storage_device.h"

#include "platform/sram_text.h"

#include <cstdint>

namespace partch::platform {
namespace {

constexpr std::uint64_t kQspiAddressLimit =
    static_cast<std::uint64_t>(kQspiCapacityBytes);

PARTCH_SRAM_TEXT bool contains(std::uint32_t offset, std::size_t size,
                                std::uint32_t start, std::uint32_t end) {
  if (size == 0) return false;
  const std::uint64_t request_start = offset;
  const std::uint64_t request_end = request_start + size;
  return request_end <= kQspiAddressLimit && request_start >= start &&
         request_end <= end;
}

}  // namespace

PARTCH_SRAM_TEXT QspiGraphStorageDevice::~QspiGraphStorageDevice() = default;

PARTCH_SRAM_TEXT bool QspiGraphStorageDevice::enabled() const {
  return backend_.capacity >= kQspiCapacityBytes && backend_.read != nullptr &&
         backend_.write != nullptr && backend_.erase != nullptr;
}

PARTCH_SRAM_TEXT std::size_t QspiGraphStorageDevice::capacity() const {
  return backend_.capacity;
}

PARTCH_SRAM_TEXT bool QspiGraphStorageDevice::contains_reserved_range(
    std::uint32_t offset, std::size_t size) const {
  return contains(offset, size, storage::kGraphSlotAOffset,
                  storage::kGraphSlotAOffset + storage::kGraphSlotSize) ||
         contains(offset, size, storage::kGraphSlotBOffset,
                  storage::kGraphSlotBOffset + storage::kGraphSlotSize);
}

PARTCH_SRAM_TEXT bool QspiGraphStorageDevice::read(
    std::uint32_t offset, std::uint8_t* destination, std::size_t size) {
  return enabled() && destination != nullptr &&
         contains_reserved_range(offset, size) &&
         backend_.read(backend_.context, offset, destination, size);
}

PARTCH_SRAM_TEXT bool QspiGraphStorageDevice::write(
    std::uint32_t offset, const std::uint8_t* source, std::size_t size) {
  return enabled() && source != nullptr && contains_reserved_range(offset, size) &&
         backend_.write(backend_.context, offset, source, size);
}

PARTCH_SRAM_TEXT bool QspiGraphStorageDevice::erase(std::uint32_t offset,
                                                    std::size_t size) {
  return enabled() && contains_reserved_range(offset, size) &&
         backend_.erase(backend_.context, offset, size);
}

}  // namespace partch::platform
