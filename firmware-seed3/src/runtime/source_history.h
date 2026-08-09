#pragma once

#include <array>
#include <cstddef>

constexpr std::size_t kMaxSourceBytes = 32 * 1024;
constexpr std::size_t kMaxInputBytes = 1024;

class SourceHistory {
 public:
  static constexpr std::size_t kMaxSourceBytes = ::kMaxSourceBytes;
  static constexpr std::size_t kMaxInputBytes = ::kMaxInputBytes;

  bool append_success(const char* input, std::size_t input_bytes);
  bool append_success(const char* input);
  const char* source() const;
  std::size_t size() const;
  void clear();

 private:
  std::array<char, kMaxSourceBytes + 1> source_{};
  std::size_t source_bytes_ = 0;
};
