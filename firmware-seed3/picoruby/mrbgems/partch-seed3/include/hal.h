#pragma once

#include <stdint.h>

#ifndef MRBC_SCHEDULER_EXIT
#define MRBC_SCHEDULER_EXIT 1
#endif
#ifndef MRBC_NO_TIMER
#define MRBC_NO_TIMER
#endif
#ifndef MRBC_TICK_UNIT
#define MRBC_TICK_UNIT 1
#endif
#ifndef MRBC_TIMESLICE_TICK_COUNT
#define MRBC_TIMESLICE_TICK_COUNT 3
#endif

#ifdef __cplusplus
extern "C" {
#endif

void mrbc_tick(void);
void mrbc_hal_init(void);
void mrbc_hal_enable_irq(void);
void mrbc_hal_disable_irq(void);
void mrbc_hal_idle_cpu(void);
int mrbc_hal_write(int fd, const void* buf, int nbytes);
int mrbc_hal_flush(int fd);
void mrbc_hal_abort(const char* message);

#define hal_init() mrbc_hal_init()
#define hal_enable_irq() mrbc_hal_enable_irq()
#define hal_disable_irq() mrbc_hal_disable_irq()
#define hal_idle_cpu() mrbc_hal_idle_cpu()
#define hal_write(fd, buf, nbytes) mrbc_hal_write(fd, buf, nbytes)
#define hal_flush(fd) mrbc_hal_flush(fd)
#define hal_abort(message) mrbc_hal_abort(message)

#ifdef __cplusplus
}
#endif
