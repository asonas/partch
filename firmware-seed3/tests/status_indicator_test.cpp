#include "status/status_indicator.h"
#include "test_support.h"

#include <array>
#include <cstddef>
#include <cstdint>

namespace {

struct Writes {
  std::array<bool, 32> values{};
  std::size_t count = 0;
};

void collect(void* context, bool value) {
  auto& writes = *static_cast<Writes*>(context);
  if (writes.count < writes.values.size()) writes.values[writes.count++] = value;
}

bool displays_connected_as_solid_on() {
  Writes writes;
  partch::status::StatusIndicator indicator(collect, &writes);
  indicator.set_state(partch::status::StatusState::RunningConnected, 100);
  CHECK(writes.count > 0);
  CHECK(writes.values[writes.count - 1]);
  indicator.update(2000);
  CHECK(writes.values[writes.count - 1]);
  return true;
}

bool displays_offline_as_two_short_pulses_per_two_seconds() {
  Writes writes;
  partch::status::StatusIndicator indicator(collect, &writes);
  indicator.set_state(partch::status::StatusState::RunningXiaoOffline, 0);
  CHECK(writes.values[writes.count - 1]);
  indicator.update(99);
  CHECK(writes.values[writes.count - 1]);
  indicator.update(100);
  CHECK(!writes.values[writes.count - 1]);
  indicator.update(200);
  CHECK(writes.values[writes.count - 1]);
  indicator.update(300);
  CHECK(!writes.values[writes.count - 1]);
  indicator.update(1999);
  CHECK(!writes.values[writes.count - 1]);
  indicator.update(2000);
  CHECK(writes.values[writes.count - 1]);
  return true;
}

bool gives_storage_error_priority_over_missing_graph() {
  Writes writes;
  partch::status::StatusIndicator indicator(collect, &writes);
  indicator.set_graph_result(false, true, 50);
  CHECK_EQ(indicator.state(), partch::status::StatusState::StorageError);
  indicator.update(50);
  CHECK(writes.values[writes.count - 1]);
  indicator.set_graph_result(false, false, 60);
  CHECK_EQ(indicator.state(), partch::status::StatusState::NoValidGraph);
  return true;
}

bool keeps_booting_at_one_hertz_and_protocol_error_unlit() {
  Writes writes;
  partch::status::StatusIndicator indicator(collect, &writes);
  indicator.set_state(partch::status::StatusState::Booting, 0);
  CHECK(writes.values[writes.count - 1]);
  indicator.update(499);
  CHECK(writes.values[writes.count - 1]);
  indicator.update(500);
  CHECK(!writes.values[writes.count - 1]);
  indicator.set_state(partch::status::StatusState::ProtocolError, 600);
  CHECK(!writes.values[writes.count - 1]);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"displays_connected_as_solid_on", displays_connected_as_solid_on},
      {"displays_offline_as_two_short_pulses_per_two_seconds",
       displays_offline_as_two_short_pulses_per_two_seconds},
      {"gives_storage_error_priority_over_missing_graph",
       gives_storage_error_priority_over_missing_graph},
      {"keeps_booting_at_one_hertz_and_protocol_error_unlit",
       keeps_booting_at_one_hertz_and_protocol_error_unlit},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
