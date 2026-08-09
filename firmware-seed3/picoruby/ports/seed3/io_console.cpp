#include "io-console.h"

namespace {
bool raw_mode = false;
bool echo_mode = true;
bool saved_raw_mode = false;
bool saved_echo_mode = true;
}

extern "C" {

bool io_raw_q(void) {
  return raw_mode;
}

void io_raw_bang(bool nonblock) {
  (void)nonblock;
  saved_raw_mode = raw_mode;
  saved_echo_mode = echo_mode;
  raw_mode = true;
}

void io_cooked_bang(void) {
  raw_mode = false;
}

void io_echo_eq(bool flag) {
  echo_mode = flag;
}

bool io_echo_q(void) {
  return echo_mode;
}

void io__restore_termios(void) {
  raw_mode = saved_raw_mode;
  echo_mode = saved_echo_mode;
}

}
