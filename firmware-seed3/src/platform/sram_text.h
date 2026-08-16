#pragma once

// The host tests are built for macOS, where a bare ELF section name is not a
// valid Mach-O section. Keep the optimization barrier in host tests while
// reserving the internal-RAM section only for the Cortex-M build.
#if defined(__arm__) || defined(__thumb__)
#define PARTCH_SRAM_TEXT __attribute__((noinline, section(".sram_text")))
#elif defined(__GNUC__) || defined(__clang__)
#define PARTCH_SRAM_TEXT __attribute__((noinline))
#else
#define PARTCH_SRAM_TEXT
#endif
