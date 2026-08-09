#include "control/dsp_command.h"
#include "control/spsc_command_queue.h"
#include "runtime/control_transaction.h"
#include "test_support.h"

#include <cstddef>
#include <cstdio>

namespace {

DspCommand frequency(float value) {
  return {DspCommandType::SetParameter, 1, DspParameter::Frequency, value};
}

DspCommand waveform(float value) {
  return {DspCommandType::SetParameter, 1, DspParameter::Waveform, value};
}

bool hides_staged_commands_until_commit_and_preserves_order() {
  ControlTransaction transaction;
  SpscCommandQueue<64> queue;

  CHECK(transaction.stage(frequency(440.0f)));
  CHECK(transaction.stage(waveform(1.0f)));
  CHECK(queue.empty());
  CHECK_EQ(queue.available(), 64u);

  CHECK(transaction.commit_to(queue));
  CHECK_EQ(queue.available(), 62u);

  const auto first = queue.pop();
  CHECK(first.has_value());
  CHECK_EQ(first->parameter, DspParameter::Frequency);
  CHECK_EQ(first->value, 440.0f);

  const auto second = queue.pop();
  CHECK(second.has_value());
  CHECK_EQ(second->parameter, DspParameter::Waveform);
  CHECK_EQ(second->value, 1.0f);
  CHECK(!queue.pop().has_value());

  return true;
}

bool discard_removes_staged_commands_without_touching_the_queue() {
  ControlTransaction transaction;
  SpscCommandQueue<64> queue;

  CHECK(transaction.stage(frequency(440.0f)));
  CHECK(transaction.stage(waveform(1.0f)));
  transaction.discard();

  CHECK(transaction.commit_to(queue));
  CHECK(queue.empty());
  CHECK_EQ(queue.available(), 64u);

  return true;
}

bool rejects_a_commit_without_pushing_a_prefix_when_capacity_is_insufficient() {
  ControlTransaction transaction;
  SpscCommandQueue<64> queue;

  for (std::size_t i = 0; i < 60; ++i) {
    CHECK(queue.push(frequency(static_cast<float>(100 + i))));
  }

  for (std::size_t i = 0; i < 5; ++i) {
    CHECK(transaction.stage(frequency(static_cast<float>(1000 + i))));
  }

  CHECK_EQ(queue.available(), 4u);
  CHECK(!transaction.commit_to(queue));
  CHECK_EQ(queue.available(), 4u);

  for (std::size_t i = 0; i < 60; ++i) {
    const auto command = queue.pop();
    CHECK(command.has_value());
    CHECK_EQ(command->value, static_cast<float>(100 + i));
  }
  CHECK(!queue.pop().has_value());

  return true;
}

bool rejects_commands_after_the_per_input_limit() {
  ControlTransaction transaction;

  for (std::size_t i = 0; i < kMaxCommandsPerInput; ++i) {
    CHECK(transaction.stage(frequency(static_cast<float>(i))));
  }
  CHECK(!transaction.stage(frequency(99.0f)));

  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"hides_staged_commands_until_commit_and_preserves_order",
       hides_staged_commands_until_commit_and_preserves_order},
      {"discard_removes_staged_commands_without_touching_the_queue",
       discard_removes_staged_commands_without_touching_the_queue},
      {"rejects_a_commit_without_pushing_a_prefix_when_capacity_is_insufficient",
       rejects_a_commit_without_pushing_a_prefix_when_capacity_is_insufficient},
      {"rejects_commands_after_the_per_input_limit",
       rejects_commands_after_the_per_input_limit},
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
