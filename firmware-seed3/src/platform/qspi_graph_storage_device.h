#pragma once

#include "storage/graph_storage_device.h"

#include <cstddef>
#include <cstdint>

namespace partch::platform {

constexpr std::size_t kQspiCapacityBytes = 8 * 1024 * 1024;

using QspiReadCallback = bool (*)(void*, std::uint32_t, std::uint8_t*,
                                  std::size_t);
using QspiWriteCallback = bool (*)(void*, std::uint32_t,
                                   const std::uint8_t*, std::size_t);
using QspiEraseCallback = bool (*)(void*, std::uint32_t, std::size_t);

struct QspiBackend {
  void* context = nullptr;
  std::size_t capacity = 0;
  QspiReadCallback read = nullptr;
  QspiWriteCallback write = nullptr;
  QspiEraseCallback erase = nullptr;
};

class QspiGraphStorageDevice final : public storage::GraphStorageDevice {
 public:
  explicit QspiGraphStorageDevice(QspiBackend backend) : backend_(backend) {}
  ~QspiGraphStorageDevice() override;

  bool enabled() const;
  std::size_t capacity() const override;
  bool read(std::uint32_t offset, std::uint8_t* destination,
            std::size_t size) override;
  bool write(std::uint32_t offset, const std::uint8_t* source,
             std::size_t size) override;
  bool erase(std::uint32_t offset, std::size_t size) override;

 private:
  bool contains_reserved_range(std::uint32_t offset, std::size_t size) const;

  QspiBackend backend_;
};

}  // namespace partch::platform
