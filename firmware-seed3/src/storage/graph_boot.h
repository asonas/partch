#pragma once

#include "graph/graph_ir.h"
#include "storage/graph_store.h"

#include <cstddef>
#include <cstdint>

namespace partch::storage {

enum class GraphBootStatus : std::uint8_t {
  Loaded,
  NoValidSlot,
  StorageError,
  EvaluationError,
};

struct GraphBootMetadata {
  std::size_t slot_index = kInvalidGraphSlot;
  std::uint32_t generation = 0;
  std::uint32_t graph_length = 0;
  std::uint32_t graph_crc32 = 0;
};

class GraphBoot {
 public:
  using PrepareCallback = bool (*)(void*, const graph::GraphDefinition&);

  GraphBoot(GraphStore& store, PrepareCallback prepare, void* context)
      : store_(store), prepare_(prepare), context_(context) {}

  GraphBootStatus load(std::uint8_t* current_destination,
                       std::size_t current_capacity,
                       std::uint8_t* previous_destination,
                       std::size_t previous_capacity,
                       GraphBootMetadata* loaded);

 private:
  GraphStore& store_;
  PrepareCallback prepare_ = nullptr;
  void* context_ = nullptr;
};

}  // namespace partch::storage
