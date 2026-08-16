#pragma once

#include "storage/bytecode_store.h"

#include <cstddef>
#include <cstdint>

namespace partch::storage {

constexpr std::uint32_t kGraphSlotAOffset = 0x7a0000;
constexpr std::uint32_t kGraphSlotBOffset = 0x7b0000;
constexpr std::size_t kGraphSlotSize = 0x10000;
constexpr std::size_t kInvalidGraphSlot = 2;
constexpr std::size_t kGraphHeaderBytes = 28;
constexpr std::size_t kMaxStoredGraphBytes = 32 * 1024;
constexpr std::uint16_t kGraphFormatVersion = 1;
constexpr std::uint32_t kGraphReservedValue = 0;

enum class GraphSlotState : std::uint32_t {
  Erased = 0xffffffffu,
  Prepared = 0xfffffffeu,
  Committed = 0xfffffffcu,
};

enum class GraphStoreStatus : std::uint8_t {
  Ok,
  NoValidSlot,
  StorageError,
  InvalidGraph,
  VerificationError,
};

struct GraphSlotMetadata {
  std::size_t slot_index = kInvalidGraphSlot;
  std::uint32_t generation = 0;
  std::uint32_t graph_length = 0;
  std::uint32_t graph_crc32 = 0;
};

class GraphStore {
 public:
  explicit GraphStore(BytecodeDevice& device) : device_(device) {}

  GraphStoreStatus inspect(GraphSlotMetadata* current);
  GraphStoreStatus inspect(GraphSlotMetadata* current,
                           GraphSlotMetadata* previous);
  GraphStoreStatus install(const std::uint8_t* graph, std::size_t size);
  GraphStoreStatus load(const GraphSlotMetadata& metadata,
                        std::uint8_t* destination, std::size_t capacity,
                        std::size_t* loaded_size);

 private:
  BytecodeDevice& device_;
};

}  // namespace partch::storage
