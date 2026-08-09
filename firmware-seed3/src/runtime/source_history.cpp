#include "runtime/source_history.h"

bool SourceHistory::append_success(const char* input,
                                   std::size_t input_bytes) {
  if (input == nullptr) {
    return false;
  }

  while (input_bytes > 0 && input[input_bytes - 1] == '\n') {
    --input_bytes;
  }

  if (input_bytes >= kMaxInputBytes) {
    return false;
  }

  const std::size_t normalized_bytes = input_bytes + 1;
  if (normalized_bytes > kMaxSourceBytes - source_bytes_) {
    return false;
  }

  for (std::size_t i = 0; i < input_bytes; ++i) {
    source_[source_bytes_ + i] = input[i];
  }
  source_bytes_ += input_bytes;
  source_[source_bytes_] = '\n';
  ++source_bytes_;
  source_[source_bytes_] = '\0';
  return true;
}

bool SourceHistory::append_success(const char* input) {
  if (input == nullptr) {
    return false;
  }

  std::size_t input_bytes = 0;
  while (input_bytes < kMaxInputBytes && input[input_bytes] != '\0') {
    ++input_bytes;
  }
  if (input[input_bytes] != '\0') {
    return false;
  }

  return append_success(input, input_bytes);
}

const char* SourceHistory::source() const {
  return source_.data();
}

std::size_t SourceHistory::size() const {
  return source_bytes_;
}

void SourceHistory::clear() {
  source_bytes_ = 0;
  source_[0] = '\0';
}
