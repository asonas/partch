#include "storage/graph_boot.h"

#include "platform/sram_text.h"

#include <array>

namespace partch::storage {

PARTCH_SRAM_TEXT GraphBootStatus GraphBoot::load(
    std::uint8_t* current_destination, std::size_t current_capacity,
    std::uint8_t* previous_destination, std::size_t previous_capacity,
    GraphBootMetadata* loaded) {
  if (prepare_ == nullptr || current_destination == nullptr ||
      current_capacity == 0) {
    return GraphBootStatus::StorageError;
  }

  GraphSlotMetadata current{};
  GraphSlotMetadata previous{};
  const GraphStoreStatus inspect_status = store_.inspect(&current, &previous);
  if (inspect_status == GraphStoreStatus::NoValidSlot) {
    return GraphBootStatus::NoValidSlot;
  }
  if (inspect_status != GraphStoreStatus::Ok) {
    return GraphBootStatus::StorageError;
  }

  const std::array<GraphSlotMetadata, 2> candidates = {current, previous};
  std::uint8_t* destinations[] = {current_destination, previous_destination};
  const std::size_t capacities[] = {current_capacity, previous_capacity};
  bool saw_storage_error = false;
  bool saw_evaluation_error = false;

  for (std::size_t index = 0; index < candidates.size(); ++index) {
    const GraphSlotMetadata& candidate = candidates[index];
    if (candidate.slot_index == kInvalidGraphSlot) continue;
    if (destinations[index] == nullptr || capacities[index] == 0) {
      saw_storage_error = true;
      continue;
    }

    std::size_t loaded_size = 0;
    const GraphStoreStatus load_status =
        store_.load(candidate, destinations[index], capacities[index],
                    &loaded_size);
    if (load_status != GraphStoreStatus::Ok) {
      if (load_status == GraphStoreStatus::StorageError) {
        saw_storage_error = true;
      }
      continue;
    }

    const graph::GraphDecodeResult decoded =
        graph::decode_graph(destinations[index], loaded_size);
    if (decoded.status != graph::GraphDecodeStatus::Ok) {
      saw_evaluation_error = true;
      continue;
    }
    const graph::GraphValidationResult validated =
        graph::validate_graph(decoded.view);
    if (validated.status != graph::GraphValidationStatus::Ok) {
      saw_evaluation_error = true;
      continue;
    }
    if (!prepare_(context_, validated.definition)) {
      saw_evaluation_error = true;
      continue;
    }

    if (loaded != nullptr) {
      *loaded = {candidate.slot_index, candidate.generation,
                 candidate.graph_length, candidate.graph_crc32};
    }
    return GraphBootStatus::Loaded;
  }

  if (saw_evaluation_error) return GraphBootStatus::EvaluationError;
  if (saw_storage_error) return GraphBootStatus::StorageError;
  return GraphBootStatus::EvaluationError;
}

}  // namespace partch::storage
