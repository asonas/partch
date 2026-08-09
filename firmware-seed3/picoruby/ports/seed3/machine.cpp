#include "machine.h"

#include "daisy_core.h"
#include "platform/usb_console.h"
#include "sys/system.h"
#include "util/unique_id.h"

#include <cstdint>
#include <cstdio>

extern "C" {

volatile int sigint_status = MACHINE_SIG_NONE;

machine_sleep_result_t Machine_sleep_timer(bool deep, std::uint32_t ms) {
  (void)deep;
  daisy::System::Delay(ms);
  return MACHINE_SLEEP_OK;
}

machine_sleep_result_t Machine_sleep_gpio(bool deep, int pin, bool edge,
                                           bool high) {
  (void)deep;
  (void)pin;
  (void)edge;
  (void)high;
  return MACHINE_SLEEP_EUNSUPPORTED;
}

void Machine_delay_ms(std::uint32_t ms) {
  daisy::System::Delay(ms);
}

void Machine_busy_wait_ms(std::uint32_t ms) {
  daisy::System::Delay(ms);
}

void Machine_busy_wait_us(std::uint32_t us) {
  daisy::System::DelayUs(us);
}

bool Machine_get_unique_id(char* id_str) {
  if (id_str == nullptr) {
    return false;
  }

  std::uint32_t word0 = 0;
  std::uint32_t word1 = 0;
  std::uint32_t word2 = 0;
  dsy_get_unique_id(&word0, &word1, &word2);
  std::snprintf(id_str, 33, "%08lx%08lx%08lx",
                static_cast<unsigned long>(word0),
                static_cast<unsigned long>(word1),
                static_cast<unsigned long>(word2));
  return true;
}

void Machine_tud_task(void) {}

bool Machine_tud_mounted_q(void) {
  return UsbConsole::connected_active();
}

std::uint32_t Machine_stack_usage(void) {
  return 0;
}

bool Machine_set_hwclock(const struct timespec* ts) {
  (void)ts;
  return false;
}

bool Machine_get_hwclock(struct timespec* ts) {
  (void)ts;
  return false;
}

void Machine_exit(int status) {
  if (status == MACHINE_EXIT_REBOOT) {
    Machine_reboot();
  }
  while (true) {
    daisy::System::Delay(1000);
  }
}

void Machine_reboot(void) {
  daisy::System::ResetToBootloader();
}

std::uint64_t Machine_uptime_us(void) {
  return static_cast<std::uint64_t>(daisy::System::GetNow()) * 1000;
}

bool Machine_bootsel_pressed_q(void) {
  return false;
}

}
