#include "status/uart_diagnostic.h"
#include "test_support.h"

#include <cstdint>
#include <cstddef>

namespace {

bool reports_uart_initialization_failure_as_protocol_error() {
  CHECK_EQ(partch::status::uart_diagnostic_state(false, 0, 0, 0),
           partch::status::StatusState::ProtocolError);
  return true;
}

bool reports_no_received_bytes_as_offline() {
  CHECK_EQ(partch::status::uart_diagnostic_state(true, 0, 0, 0),
           partch::status::StatusState::RunningXiaoOffline);
  return true;
}

bool reports_partial_input_as_graph_error() {
  CHECK_EQ(partch::status::uart_diagnostic_state(true, 13, 0, 0),
           partch::status::StatusState::GraphError);
  return true;
}

bool reports_decode_error_as_protocol_error() {
  CHECK_EQ(partch::status::uart_diagnostic_state(true, 20, 0, 1),
           partch::status::StatusState::ProtocolError);
  return true;
}

bool reports_a_complete_frame_as_connected() {
  CHECK_EQ(partch::status::uart_diagnostic_state(true, 36, 1, 0),
           partch::status::StatusState::RunningConnected);
  return true;
}

bool reports_a_ptch_prefix_as_connected() {
  const std::uint8_t bytes[] = {'x', 'P', 'T', 'C', 'H', 'y'};
  CHECK(partch::status::uart_diagnostic_has_magic(bytes, sizeof(bytes)));
  CHECK_EQ(partch::status::uart_diagnostic_state(true, sizeof(bytes), 0, 0,
                                                 true),
           partch::status::StatusState::RunningConnected);
  return true;
}

bool rejects_an_incomplete_ptch_prefix() {
  const std::uint8_t bytes[] = {'P', 'T', 'C'};
  CHECK(!partch::status::uart_diagnostic_has_magic(bytes, sizeof(bytes)));
  return true;
}

bool reports_a_four_byte_loopback_as_connected() {
  CHECK_EQ(partch::status::uart_loopback_diagnostic_state(true, 4, 4),
           partch::status::StatusState::RunningConnected);
  return true;
}

bool reports_a_loopback_mismatch_as_graph_error() {
  CHECK_EQ(partch::status::uart_loopback_diagnostic_state(true, 4, 3),
           partch::status::StatusState::GraphError);
  return true;
}

bool reports_a_loopback_timeout_as_offline() {
  CHECK_EQ(partch::status::uart_loopback_diagnostic_state(true, 0, 0),
           partch::status::StatusState::RunningXiaoOffline);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };
  const TestCase tests[] = {
      {"reports_uart_initialization_failure_as_protocol_error",
       reports_uart_initialization_failure_as_protocol_error},
      {"reports_no_received_bytes_as_offline",
       reports_no_received_bytes_as_offline},
      {"reports_partial_input_as_graph_error",
       reports_partial_input_as_graph_error},
      {"reports_decode_error_as_protocol_error",
       reports_decode_error_as_protocol_error},
      {"reports_a_complete_frame_as_connected",
       reports_a_complete_frame_as_connected},
      {"reports_a_ptch_prefix_as_connected",
       reports_a_ptch_prefix_as_connected},
      {"rejects_an_incomplete_ptch_prefix", rejects_an_incomplete_ptch_prefix},
      {"reports_a_four_byte_loopback_as_connected",
       reports_a_four_byte_loopback_as_connected},
      {"reports_a_loopback_mismatch_as_graph_error",
       reports_a_loopback_mismatch_as_graph_error},
      {"reports_a_loopback_timeout_as_offline",
       reports_a_loopback_timeout_as_offline},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
