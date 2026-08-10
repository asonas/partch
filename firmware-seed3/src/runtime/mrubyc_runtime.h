#pragma once

#include "control_transaction.h"

#include <cstddef>
#include <cstdint>
#include <cstring>

struct BytecodeView {
  const std::uint8_t* data;
  std::size_t size;
};

enum class EvaluationMode : std::uint8_t { Shadow };

enum class BytecodeEvalStatus : std::uint8_t {
  Ok,
  InvalidHeader,
  VersionMismatch,
  LoadError,
  RuntimeError,
  TooManyCommands,
  Busy,
};

struct BytecodeEvalResult {
  BytecodeEvalStatus status;
  const char* error_class;
  const char* error_message;
};

class MrubycRuntime {
 public:
  static constexpr std::size_t kRiteHeaderBytes = 8;
  static constexpr std::size_t kMaxBytecodeBytes = 32 * 1024;
  static constexpr std::size_t kMaxCommands =
      ControlTransaction::kMaxCommandsPerInput;

  static BytecodeEvalResult validate_bytecode(BytecodeView bytecode) {
    if (bytecode.data == nullptr || bytecode.size < kRiteHeaderBytes ||
        bytecode.size > kMaxBytecodeBytes) {
      return {BytecodeEvalStatus::InvalidHeader, "BytecodeError",
              "invalid RITE header or bytecode size"};
    }

    static constexpr char kRiteMagic[] = "RITE";
    if (std::memcmp(bytecode.data, kRiteMagic, 4) != 0) {
      return {BytecodeEvalStatus::InvalidHeader, "BytecodeError",
              "bytecode does not start with RITE"};
    }
    if (std::memcmp(bytecode.data + 4, "0400", 4) != 0) {
      return {BytecodeEvalStatus::VersionMismatch, "BytecodeVersionError",
              "expected RITE 0400 bytecode"};
    }
    return {BytecodeEvalStatus::Ok, nullptr, nullptr};
  }

  static BytecodeEvalResult validate_command_count(BytecodeView bytecode,
                                                   std::size_t command_count) {
    const BytecodeEvalResult bytecode_result = validate_bytecode(bytecode);
    if (bytecode_result.status != BytecodeEvalStatus::Ok) {
      return bytecode_result;
    }
    if (command_count > kMaxCommands) {
      return {BytecodeEvalStatus::TooManyCommands, "CommandLimitError",
              "bytecode produced too many DSP commands"};
    }
    return {BytecodeEvalStatus::Ok, nullptr, nullptr};
  }

  explicit MrubycRuntime(ControlTransaction& transaction)
      : transaction_(transaction) {}

  void initialize();

  BytecodeEvalResult evaluate(BytecodeView bytecode, EvaluationMode mode);

  void discard() { transaction_.discard(); }

 private:
  ControlTransaction& transaction_;
  bool initialized_ = false;
  bool evaluating_ = false;
  char error_class_[64]{};
  char error_message_[128]{};
};
