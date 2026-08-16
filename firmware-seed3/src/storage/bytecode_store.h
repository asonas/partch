#pragma once

#include <cstddef>
#include <cstdint>

namespace partch::storage {

// Daisy Bootloader exposes the QSPI application map through 0x907c0000.
// Keep both 64 KiB slots inside that range; the top 256 KiB is not exposed
// by the observed DFU sector map.
constexpr std::uint32_t kBytecodeSlotAOffset = 0x7a0000;
constexpr std::uint32_t kBytecodeSlotBOffset = 0x7b0000;
constexpr std::size_t kBytecodeSlotSize = 0x10000;
constexpr std::size_t kInvalidBytecodeSlot = 2;
constexpr std::size_t kBytecodeHeaderBytes = 28;
constexpr std::size_t kBytecodeRiteHeaderBytes = 8;
constexpr std::size_t kMaxStoredBytecodeBytes = 32 * 1024;
constexpr std::uint32_t kBytecodeMagic = 0x50544348;
constexpr std::uint16_t kBytecodeFormatVersion = 1;
constexpr std::uint32_t kBytecodeRiteVersion = 0x30303430;

enum class SlotState : std::uint32_t {
  Erased = 0xffffffffu,
  Prepared = 0xfffffffeu,
  Committed = 0xfffffffcu,
};

enum class StoreStatus : std::uint8_t {
  Ok,
  NoValidSlot,
  StorageError,
  InvalidBytecode,
  VerificationError,
};

struct SlotMetadata {
  std::size_t slot_index = kInvalidBytecodeSlot;
  std::uint32_t generation = 0;
  std::uint32_t bytecode_length = 0;
  std::uint32_t bytecode_crc32 = 0;
};

class BytecodeDevice {
 public:
  virtual ~BytecodeDevice() = default;

  virtual std::size_t capacity() const = 0;
  virtual bool read(std::uint32_t offset, std::uint8_t* destination,
                    std::size_t size) = 0;
  virtual bool write(std::uint32_t offset, const std::uint8_t* source,
                     std::size_t size) = 0;
  virtual bool erase(std::uint32_t offset, std::size_t size) = 0;
};

class BytecodeStore {
 public:
  explicit BytecodeStore(BytecodeDevice& device) : device_(device) {}

  StoreStatus inspect(SlotMetadata* current);
  StoreStatus inspect(SlotMetadata* current, SlotMetadata* previous);
  StoreStatus install(const std::uint8_t* bytecode, std::size_t size);
  StoreStatus load(const SlotMetadata& metadata, std::uint8_t* destination,
                   std::size_t capacity, std::size_t* loaded_size);

 private:
  BytecodeDevice& device_;
};

}  // namespace partch::storage
