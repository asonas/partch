#include "hal.h"

#include "io-console.h"
#include "machine.h"
#include "platform/usb_console.h"

#include <cstdint>
#include <cstring>

#include <mruby.h>
extern "C" {
#include <task_hal.h>
}

#include "daisy_core.h"
#include "sys/system.h"

extern "C" {

void mrb_hal_task_init(mrb_state* mrb) {
  (void)mrb;
}

void mrb_hal_task_final(mrb_state* mrb) {
  (void)mrb;
}

void mrb_task_enable_irq(void) {}

void mrb_task_disable_irq(void) {}

void mrb_hal_task_idle_cpu(mrb_state* mrb) {
  (void)mrb;
  daisy::System::Delay(MRB_TICK_UNIT);
}

void mrb_hal_task_sleep_us(mrb_state* mrb, mrb_int usec) {
  (void)mrb;
  if (usec > 0) {
    daisy::System::DelayUs(static_cast<std::uint32_t>(usec));
  }
}

int picorb_hal_write(int fd, const void* buf, int nbytes) {
  (void)fd;
  if (nbytes <= 0) {
    return 0;
  }
  return UsbConsole::write_active(buf, static_cast<std::size_t>(nbytes));
}

bool picorb_hal_cdc_connected(std::uint8_t itf) {
  (void)itf;
  return UsbConsole::connected_active();
}

int picorb_hal_cdc_write(std::uint8_t itf, const void* buf, int nbytes,
                         std::uint32_t timeout_ms) {
  (void)itf;
  (void)timeout_ms;
  return picorb_hal_write(FD_STDOUT, buf, nbytes);
}

void picorb_hal_abort(const char* message) {
  if (message != nullptr) {
    picorb_hal_write(FD_STDERR, message,
                     static_cast<int>(std::strlen(message)));
  }
  while (true) {
    daisy::System::Delay(1000);
  }
}

int picorb_hal_flush(int fd) {
  (void)fd;
  return 0;
}

int picorb_hal_read_available(void) {
  return UsbConsole::read_available_active();
}

int picorb_hal_getchar(void) {
  return UsbConsole::getchar_active();
}

bool picorb_hal_stdin_push(std::uint8_t ch) {
  if (!io_raw_q()) {
    if (ch == 3) {
      sigint_status = MACHINE_SIGINT_RECEIVED;
      return true;
    }
    if (ch == 26) {
      sigint_status = MACHINE_SIGTSTP_RECEIVED;
      return true;
    }
  }
  return UsbConsole::push_byte_active(ch);
}

}
