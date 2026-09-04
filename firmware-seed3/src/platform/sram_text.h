#pragma once

// The name is retained for the existing storage annotations, but BOOT_NONE
// runs application code from the standard internal-flash linker.  No custom
// SRAM section is required when QSPI is data storage rather than XIP code.
#if defined(__GNUC__) || defined(__clang__)
#define PARTCH_SRAM_TEXT __attribute__((noinline))
#else
#define PARTCH_SRAM_TEXT
#endif
