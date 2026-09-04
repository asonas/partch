#include "control/spsc_byte_queue.h"
#include "test_support.h"

#include <array>
#include <cstdint>

namespace {

bool starts_empty_and_rejects_null_output() {
  SpscByteQueue<4> queue;
  std::uint8_t byte = 0;

  CHECK_EQ(queue.size(), 0u);
  CHECK(!queue.pop(nullptr));
  CHECK(!queue.pop(&byte));
  CHECK_EQ(queue.dropped_bytes(), 0u);
  return true;
}

bool preserves_fifo_order_across_wrapping() {
  SpscByteQueue<4> queue;
  const std::array<std::uint8_t, 3> first = {'A', 'B', 'C'};
  const std::array<std::uint8_t, 3> second = {'D', 'E', 'F'};

  CHECK_EQ(queue.push(first.data(), first.size()), first.size());
  std::uint8_t byte = 0;
  CHECK(queue.pop(&byte));
  CHECK_EQ(byte, static_cast<std::uint8_t>('A'));
  CHECK(queue.pop(&byte));
  CHECK_EQ(byte, static_cast<std::uint8_t>('B'));
  CHECK_EQ(queue.push(second.data(), second.size()), second.size());

  const std::array<std::uint8_t, 4> expected = {'C', 'D', 'E', 'F'};
  for (const std::uint8_t value : expected) {
    CHECK(queue.pop(&byte));
    CHECK_EQ(byte, value);
  }
  CHECK(!queue.pop(&byte));
  return true;
}

bool drops_only_the_overflow_and_reports_it() {
  SpscByteQueue<4> queue;
  const std::array<std::uint8_t, 6> bytes = {'A', 'B', 'C', 'D', 'E', 'F'};

  CHECK_EQ(queue.push(bytes.data(), bytes.size()), 4u);
  CHECK_EQ(queue.size(), 4u);
  CHECK_EQ(queue.dropped_bytes(), 2u);

  std::uint8_t byte = 0;
  for (const std::uint8_t value : {'A', 'B', 'C', 'D'}) {
    CHECK(queue.pop(&byte));
    CHECK_EQ(byte, value);
  }
  CHECK(!queue.pop(&byte));
  return true;
}

bool ignores_empty_input_without_counting_a_drop() {
  SpscByteQueue<4> queue;

  CHECK_EQ(queue.push(nullptr, 0), 0u);
  CHECK_EQ(queue.dropped_bytes(), 0u);
  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"starts_empty_and_rejects_null_output",
       starts_empty_and_rejects_null_output},
      {"preserves_fifo_order_across_wrapping",
       preserves_fifo_order_across_wrapping},
      {"drops_only_the_overflow_and_reports_it",
       drops_only_the_overflow_and_reports_it},
      {"ignores_empty_input_without_counting_a_drop",
       ignores_empty_input_without_counting_a_drop},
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
