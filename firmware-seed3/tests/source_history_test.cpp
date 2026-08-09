#include "runtime/source_history.h"
#include "test_support.h"

#include <array>
#include <cstddef>
#include <cstdio>
#include <cstring>

namespace {

bool appends_only_successful_inputs_with_one_trailing_newline() {
  SourceHistory history;
  constexpr char first[] = "osc.freq = 440\n";
  constexpr char second[] = "osc.waveform = :saw\n\n";
  constexpr char expected[] = "osc.freq = 440\nosc.waveform = :saw\n";

  CHECK(history.append_success(first, sizeof(first) - 1));
  CHECK(history.append_success(second, sizeof(second) - 1));
  CHECK(std::strcmp(history.source(), expected) == 0);
  CHECK_EQ(history.size(), sizeof(expected) - 1);

  return true;
}

bool treats_empty_and_newline_only_inputs_as_one_newline() {
  SourceHistory history;
  constexpr char empty[] = "";
  constexpr char newlines[] = "\n\n";

  CHECK(history.append_success(empty, 0));
  CHECK(std::strcmp(history.source(), "\n") == 0);
  CHECK(history.append_success(newlines, sizeof(newlines) - 1));
  CHECK(std::strcmp(history.source(), "\n\n") == 0);

  return true;
}

bool accepts_a_1024_byte_newline_terminated_c_string() {
  SourceHistory history;
  std::array<char, kMaxInputBytes + 1> input{};

  input.fill('x');
  input[kMaxInputBytes - 1] = '\n';
  input[kMaxInputBytes] = '\0';
  CHECK(history.append_success(input.data()));
  CHECK_EQ(history.size(), kMaxInputBytes);
  CHECK(history.source()[kMaxInputBytes - 1] == '\n');

  return true;
}

bool rejects_a_c_string_longer_than_the_input_scan_limit() {
  SourceHistory history;
  std::array<char, kMaxInputBytes + 2> input{};

  input.fill('x');
  input[kMaxInputBytes - 1] = '\n';
  input[kMaxInputBytes] = '\n';
  input[kMaxInputBytes + 1] = '\0';
  CHECK(!history.append_success(input.data()));
  CHECK_EQ(history.size(), 0u);

  return true;
}

bool rejects_an_input_over_the_input_size_limit_without_appending_it() {
  SourceHistory history;
  std::array<char, kMaxInputBytes + 1> input{};

  input.fill('x');
  CHECK(!history.append_success(input.data(), input.size()));
  CHECK_EQ(history.size(), 0u);
  CHECK(std::strcmp(history.source(), "") == 0);

  return true;
}

bool rejects_an_input_that_would_exceed_the_total_source_limit() {
  SourceHistory history;
  std::array<char, kMaxInputBytes - 1> input{};

  input.fill('x');
  for (std::size_t i = 0; i < kMaxSourceBytes / kMaxInputBytes; ++i) {
    CHECK(history.append_success(input.data(), input.size()));
  }
  CHECK_EQ(history.size(), kMaxSourceBytes);

  CHECK(!history.append_success("y", 1));
  CHECK_EQ(history.size(), kMaxSourceBytes);
  CHECK(history.source()[kMaxSourceBytes - 1] == '\n');

  return true;
}

bool accepts_a_1024_byte_newline_terminated_input_at_the_normalized_limit() {
  SourceHistory history;
  std::array<char, kMaxInputBytes - 1> prefix{};
  std::array<char, kMaxInputBytes> input{};

  prefix.fill('p');
  for (std::size_t i = 0; i < 31; ++i) {
    CHECK(history.append_success(prefix.data(), prefix.size()));
  }

  input.fill('x');
  input[kMaxInputBytes - 1] = '\n';
  CHECK(history.append_success(input.data(), input.size()));
  CHECK_EQ(history.size(), kMaxSourceBytes);
  CHECK(history.source()[kMaxSourceBytes - 1] == '\n');
  CHECK(!history.append_success("y", 1));
  CHECK_EQ(history.size(), kMaxSourceBytes);

  return true;
}

bool clear_removes_all_history_and_allows_reuse() {
  SourceHistory history;
  constexpr char input[] = "osc.freq = 880";

  CHECK(history.append_success(input, sizeof(input) - 1));
  history.clear();

  CHECK_EQ(history.size(), 0u);
  CHECK(std::strcmp(history.source(), "") == 0);
  CHECK(history.append_success(input, sizeof(input) - 1));
  CHECK(std::strcmp(history.source(), "osc.freq = 880\n") == 0);

  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"appends_only_successful_inputs_with_one_trailing_newline",
       appends_only_successful_inputs_with_one_trailing_newline},
      {"treats_empty_and_newline_only_inputs_as_one_newline",
       treats_empty_and_newline_only_inputs_as_one_newline},
      {"accepts_a_1024_byte_newline_terminated_c_string",
       accepts_a_1024_byte_newline_terminated_c_string},
      {"rejects_a_c_string_longer_than_the_input_scan_limit",
       rejects_a_c_string_longer_than_the_input_scan_limit},
      {"rejects_an_input_over_the_input_size_limit_without_appending_it",
       rejects_an_input_over_the_input_size_limit_without_appending_it},
      {"rejects_an_input_that_would_exceed_the_total_source_limit",
       rejects_an_input_that_would_exceed_the_total_source_limit},
      {"accepts_a_1024_byte_newline_terminated_input_at_the_normalized_limit",
       accepts_a_1024_byte_newline_terminated_input_at_the_normalized_limit},
      {"clear_removes_all_history_and_allows_reuse",
       clear_removes_all_history_and_allows_reuse},
  };

  int failures = 0;
  for (const auto& test : tests) {
    if (test.run()) {
      std::printf("PASS %s\n", test.name);
    } else {
      ++failures;
      std::printf("FAIL %s\n", test.name);
    }
  }

  return failures == 0 ? 0 : 1;
}
