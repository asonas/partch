#include "audio/parameter_smoother.h"
#include "test_support.h"

#include <cmath>
#include <cstdio>

namespace {

bool ramps_sample_by_sample() {
  ParameterSmoother smoother;
  smoother.reset(0.0f);
  smoother.set_target(1.0f, 4);

  CHECK(std::fabs(smoother.next() - 0.25f) < 0.0001f);
  CHECK(std::fabs(smoother.next() - 0.50f) < 0.0001f);
  CHECK(std::fabs(smoother.next() - 0.75f) < 0.0001f);
  CHECK(std::fabs(smoother.next() - 1.00f) < 0.0001f);
  CHECK(std::fabs(smoother.next() - 1.00f) < 0.0001f);
  CHECK_EQ(smoother.remaining_samples(), 0u);
  return true;
}

bool replaces_a_ramp_without_a_discontinuity() {
  ParameterSmoother smoother;
  smoother.reset(0.0f);
  smoother.set_target(1.0f, 8);
  CHECK(std::fabs(smoother.next() - 0.125f) < 0.0001f);

  smoother.set_target(0.5f, 2);
  CHECK(std::fabs(smoother.next() - 0.3125f) < 0.0001f);
  CHECK(std::fabs(smoother.next() - 0.5f) < 0.0001f);
  return true;
}

bool applies_immediate_targets() {
  ParameterSmoother smoother;
  smoother.reset(0.25f);
  smoother.set_target(0.75f, 0);
  CHECK(std::fabs(smoother.current() - 0.75f) < 0.0001f);
  CHECK(std::fabs(smoother.next() - 0.75f) < 0.0001f);
  return true;
}

struct TestCase {
  const char* name;
  bool (*run)();
};

}  // namespace

int main() {
  const TestCase tests[] = {
      {"ramps_sample_by_sample", ramps_sample_by_sample},
      {"replaces_a_ramp_without_a_discontinuity",
       replaces_a_ramp_without_a_discontinuity},
      {"applies_immediate_targets", applies_immediate_targets},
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
