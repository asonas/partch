#pragma once

#include <cstdio>

namespace test_support {

inline bool check(bool condition,
                  const char* expression,
                  const char* file,
                  int line) {
  if (!condition) {
    std::fprintf(stderr, "%s:%d: CHECK(%s) failed\n", file, line, expression);
  }
  return condition;
}

}  // namespace test_support

#define CHECK(condition) \
  if (!test_support::check((condition), #condition, __FILE__, __LINE__)) return false

#define CHECK_EQ(lhs, rhs) CHECK((lhs) == (rhs))
