#include "platform/qspi_graph_storage_device.h"
#include "storage/graph_storage_device.h"
#include "test_support.h"

#include <cstddef>
#include <cstdint>
#include <cstdio>

namespace {

struct FakeBackend {
  std::size_t calls = 0;
};

bool read(void* context, std::uint32_t, std::uint8_t*, std::size_t) {
  ++static_cast<FakeBackend*>(context)->calls;
  return true;
}

bool write(void* context, std::uint32_t, const std::uint8_t*, std::size_t) {
  ++static_cast<FakeBackend*>(context)->calls;
  return true;
}

bool erase(void* context, std::uint32_t, std::size_t) {
  ++static_cast<FakeBackend*>(context)->calls;
  return true;
}

bool accepts_only_complete_graph_slots() {
  FakeBackend backend_state;
  const partch::platform::QspiBackend backend{
      &backend_state,
      partch::platform::kQspiCapacityBytes,
      read,
      write,
      erase,
  };
  partch::platform::QspiGraphStorageDevice device(backend);
  std::uint8_t byte = 0;

  CHECK(device.read(partch::storage::kGraphSlotAOffset + 0x100, &byte, 1));
  CHECK(device.write(partch::storage::kGraphSlotBOffset +
                        partch::storage::kGraphSlotSize - 1,
                    &byte, 1));
  CHECK(device.erase(partch::storage::kGraphSlotAOffset,
                     partch::storage::kGraphSlotSize));
  CHECK(!device.read(partch::storage::kGraphSlotAOffset +
                         partch::storage::kGraphSlotSize - 1,
                     &byte, 2));
  CHECK(!device.write(partch::storage::kGraphSlotAOffset - 1, &byte, 1));
  CHECK(!device.erase(0, partch::storage::kGraphSlotAOffset));
  CHECK_EQ(backend_state.calls, 3u);
  return true;
}

bool disables_storage_when_qspi_is_smaller_than_eight_mebibytes() {
  FakeBackend backend_state;
  const partch::platform::QspiBackend backend{
      &backend_state,
      partch::platform::kQspiCapacityBytes - 1,
      read,
      write,
      erase,
  };
  partch::platform::QspiGraphStorageDevice device(backend);
  std::uint8_t byte = 0;

  CHECK(!device.enabled());
  CHECK(!device.write(partch::storage::kGraphSlotAOffset, &byte, 1));
  CHECK(!device.erase(partch::storage::kGraphSlotAOffset, 1));
  CHECK(!device.read(partch::storage::kGraphSlotAOffset, &byte, 1));
  CHECK_EQ(backend_state.calls, 0u);
  return true;
}

bool keeps_slots_inside_daisy_bootloader_qspi_map() {
  // The Daisy Bootloader DFU map observed on Seed3 ends at 0x907c0000.
  // The offsets here are relative to the QSPI base 0x90000000.
  constexpr std::uint32_t kDaisyBootloaderQspiEndOffset = 0x7c0000;
  CHECK_EQ(partch::storage::kGraphSlotAOffset, 0x7a0000u);
  CHECK_EQ(partch::storage::kGraphSlotBOffset, 0x7b0000u);
  CHECK(partch::storage::kGraphSlotBOffset +
            partch::storage::kGraphSlotSize <=
        kDaisyBootloaderQspiEndOffset);
  return true;
}

}  // namespace

int main() {
  const bool passed = accepts_only_complete_graph_slots();
  std::printf("%s %s\n", passed ? "PASS" : "FAIL",
              "accepts_only_complete_graph_slots");
  const bool capacity_passed =
      disables_storage_when_qspi_is_smaller_than_eight_mebibytes();
  std::printf(
      "%s %s\n", capacity_passed ? "PASS" : "FAIL",
      "disables_storage_when_qspi_is_smaller_than_eight_mebibytes");
  const bool map_passed = keeps_slots_inside_daisy_bootloader_qspi_map();
  std::printf("%s %s\n", map_passed ? "PASS" : "FAIL",
              "keeps_slots_inside_daisy_bootloader_qspi_map");
  return passed && capacity_passed && map_passed ? 0 : 1;
}
