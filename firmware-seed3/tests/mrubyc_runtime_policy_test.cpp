#include "runtime/mrubyc_runtime.h"

#include "runtime/control_transaction.h"

#include "test_support.h"

#include <array>
#include <cstddef>
#include <cstdint>

namespace {

template <std::size_t N>
BytecodeView view_with_header(std::array<std::uint8_t, N>& bytes,
                              const char* header) {
  for (std::size_t i = 0; i < 8; ++i) {
    bytes[i] = static_cast<std::uint8_t>(header[i]);
  }
  return {bytes.data(), bytes.size()};
}

bool test_rejects_short_input() {
  const std::uint8_t bytes[] = {'R', 'I', 'T', 'E', '0', '4', '0'};
  const BytecodeEvalResult result = MrubycRuntime::validate_bytecode(
      {bytes, sizeof(bytes)});
  CHECK_EQ(result.status, BytecodeEvalStatus::InvalidHeader);
  return true;
}

bool test_rejects_wrong_magic() {
  std::array<std::uint8_t, 8> bytes{};
  const BytecodeView view = view_with_header(bytes, "NOPE0400");
  const BytecodeEvalResult result = MrubycRuntime::validate_bytecode(view);
  CHECK_EQ(result.status, BytecodeEvalStatus::InvalidHeader);
  return true;
}

bool test_rejects_wrong_version() {
  std::array<std::uint8_t, 8> bytes{};
  const BytecodeView view = view_with_header(bytes, "RITE0300");
  const BytecodeEvalResult result = MrubycRuntime::validate_bytecode(view);
  CHECK_EQ(result.status, BytecodeEvalStatus::VersionMismatch);
  return true;
}

bool test_rejects_oversized_input() {
  std::array<std::uint8_t, MrubycRuntime::kMaxBytecodeBytes + 1> bytes{};
  const BytecodeView view = view_with_header(bytes, "RITE0400");
  const BytecodeEvalResult result = MrubycRuntime::validate_bytecode(view);
  CHECK_EQ(result.status, BytecodeEvalStatus::InvalidHeader);
  return true;
}

bool test_accepts_valid_header() {
  std::array<std::uint8_t, 8> bytes{};
  const BytecodeView view = view_with_header(bytes, "RITE0400");
  const BytecodeEvalResult result = MrubycRuntime::validate_bytecode(view);
  CHECK_EQ(result.status, BytecodeEvalStatus::Ok);
  return true;
}

bool test_rejects_command_count_over_transaction_limit() {
  std::array<std::uint8_t, 8> bytes{};
  const BytecodeView view = view_with_header(bytes, "RITE0400");
  const BytecodeEvalResult result = MrubycRuntime::validate_command_count(
      view, ControlTransaction::kMaxCommandsPerInput + 1);
  CHECK_EQ(result.status, BytecodeEvalStatus::TooManyCommands);
  return true;
}

}  // namespace

int main() {
  struct TestCase {
    const char* name;
    bool (*run)();
  };

  const TestCase tests[] = {
      {"rejects_short_input", test_rejects_short_input},
      {"rejects_wrong_magic", test_rejects_wrong_magic},
      {"rejects_wrong_version", test_rejects_wrong_version},
      {"rejects_oversized_input", test_rejects_oversized_input},
      {"accepts_valid_header", test_accepts_valid_header},
      {"rejects_command_count_over_transaction_limit",
       test_rejects_command_count_over_transaction_limit},
  };

  bool all_passed = true;
  for (const TestCase& test : tests) {
    const bool passed = test.run();
    std::printf("%s %s\n", passed ? "PASS" : "FAIL", test.name);
    all_passed = all_passed && passed;
  }
  return all_passed ? 0 : 1;
}
