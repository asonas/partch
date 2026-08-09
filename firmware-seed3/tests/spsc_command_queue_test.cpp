#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"
#include "test_support.h"

#include <array>
#include <cstdio>

namespace {

DspCommand frequency(float value) {
  return {DspCommandType::SetParameter, 1, DspParameter::Frequency, value};
}

DspCommand waveform(float value) {
  return {DspCommandType::SetParameter, 1, DspParameter::Waveform, value};
}

bool starts_empty_and_reports_empty_after_pop() {
  SpscCommandQueue<2> queue;

  CHECK(queue.empty());
  CHECK(!queue.pop().has_value());
  CHECK(queue.push(frequency(440.0f)));
  CHECK_EQ(queue.pop().value().value, 440.0f);
  CHECK(queue.empty());

  return true;
}

bool preserves_fifo_order_and_rejects_push_when_full() {
  SpscCommandQueue<2> queue;

  CHECK(queue.push(frequency(440.0f)));
  CHECK(queue.push(waveform(1.0f)));
  CHECK(!queue.push(frequency(880.0f)));

  const auto first = queue.pop();
  CHECK(first.has_value());
  CHECK_EQ(first->value, 440.0f);
  CHECK_EQ(first->parameter, DspParameter::Frequency);

  const auto second = queue.pop();
  CHECK(second.has_value());
  CHECK_EQ(second->parameter, DspParameter::Waveform);
  CHECK_EQ(second->value, 1.0f);

  CHECK(!queue.pop().has_value());
  return true;
}

bool wraps_indices_without_overwriting_unread_commands() {
  SpscCommandQueue<2> queue;

  CHECK(queue.push(frequency(440.0f)));
  CHECK_EQ(queue.pop().value().value, 440.0f);

  CHECK(queue.push(frequency(880.0f)));
  CHECK(queue.push(waveform(2.0f)));
  CHECK(!queue.push(frequency(1760.0f)));

  const auto first = queue.pop();
  CHECK(first.has_value());
  CHECK_EQ(first->value, 880.0f);

  const auto second = queue.pop();
  CHECK(second.has_value());
  CHECK_EQ(second->parameter, DspParameter::Waveform);
  CHECK_EQ(second->value, 2.0f);

  CHECK(queue.push(frequency(1760.0f)));
  CHECK_EQ(queue.pop().value().value, 1760.0f);
  CHECK(!queue.pop().has_value());
  return true;
}

bool publishes_batch_in_fifo_order() {
  SpscCommandQueue<4> queue;
  const std::array<DspCommand, 3> batch = {
      frequency(440.0f), waveform(1.0f), frequency(880.0f)};

  CHECK(queue.push_batch(batch));
  CHECK_EQ(queue.pop().value().value, 440.0f);
  CHECK_EQ(queue.pop().value().parameter, DspParameter::Waveform);
  CHECK_EQ(queue.pop().value().value, 880.0f);
  CHECK(!queue.pop().has_value());

  return true;
}

bool rejects_batch_without_partial_enqueue_when_full() {
  SpscCommandQueue<4> queue;
  const std::array<DspCommand, 3> batch = {
      frequency(440.0f), waveform(1.0f), frequency(880.0f)};

  CHECK(queue.push(frequency(220.0f)));
  CHECK(queue.push(frequency(330.0f)));
  CHECK(!queue.push_batch(batch));
  CHECK_EQ(queue.pop().value().value, 220.0f);
  CHECK_EQ(queue.pop().value().value, 330.0f);
  CHECK(!queue.pop().has_value());

  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"starts_empty_and_reports_empty_after_pop",
       starts_empty_and_reports_empty_after_pop},
      {"preserves_fifo_order_and_rejects_push_when_full",
       preserves_fifo_order_and_rejects_push_when_full},
      {"wraps_indices_without_overwriting_unread_commands",
       wraps_indices_without_overwriting_unread_commands},
      {"publishes_batch_in_fifo_order", publishes_batch_in_fifo_order},
      {"rejects_batch_without_partial_enqueue_when_full",
       rejects_batch_without_partial_enqueue_when_full},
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
