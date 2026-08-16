#pragma once

// Host test binaries use Mach-O, which does not accept bare ELF section names.
// Keep functions out of line there while placing callback code in SRAM on ARM.
#if defined(__arm__) || defined(__thumb__)
#define PARTCH_SRAM_TEXT __attribute__((noinline, section(".sram_text")))
#elif defined(__GNUC__) || defined(__clang__)
#define PARTCH_SRAM_TEXT __attribute__((noinline))
#else
#define PARTCH_SRAM_TEXT
#endif
