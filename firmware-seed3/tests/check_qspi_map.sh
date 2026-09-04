#!/bin/sh

set -eu

# Keep this historical filename as a compatibility entry point for the old
# handoff commands.  The check now verifies the standard BOOT_NONE/internal
# Flash map; QSPI is not an application execution region anymore.

if [ "$#" -ne 1 ]; then
  echo "usage: $0 <linker-map>" >&2
  exit 2
fi

map_path=$1
if [ ! -r "$map_path" ]; then
  echo "native map check: map is not readable: $map_path" >&2
  exit 2
fi

awk '
function hex_value(value,    i, digit, result, digits, position) {
  sub(/^0x/, "", value)
  digits = "0123456789abcdef"
  result = 0
  for (i = 1; i <= length(value); i++) {
    digit = tolower(substr(value, i, 1))
    position = index(digits, digit)
    if (position == 0) return -1
    result = result * 16 + position - 1
  }
  return result
}

function is_hex(value) {
  return value ~ /^0x[0-9a-fA-F]+$/
}

function report(message) {
  print "native map check: " message > "/dev/stderr"
  failed = 1
}

function check_flash_range(name, start, size,    finish) {
  finish = start + size
  if (start < flash_start || finish > flash_end) {
    report(name " is outside internal Flash: [0x" sprintf("%08x", start) ", 0x" sprintf("%08x", finish) ")")
  }
}

BEGIN {
  flash_start = hex_value("0x08000000")
  flash_length = hex_value("0x00020000")
  flash_end = flash_start + flash_length
  in_memory_config = 0
  in_memory_map = 0
  flash_seen = 0
  vector_seen = 0
  text_seen = 0
  data_seen = 0
  failed = 0
}

/^Memory Configuration$/ {
  in_memory_config = 1
  next
}

/^Linker script and memory map$/ {
  in_memory_config = 0
  in_memory_map = 1
  next
}

in_memory_config && $1 == "FLASH" && is_hex($2) && is_hex($3) {
  origin = hex_value($2)
  region_length = hex_value($3)
  flash_seen = 1
  if (origin != flash_start || region_length != flash_length) {
    report("FLASH is not the standard 128 KiB internal region")
  }
  next
}

in_memory_map && $1 == ".isr_vector" && is_hex($2) && is_hex($3) {
  vector_seen = 1
  start = hex_value($2)
  size = hex_value($3)
  if (start != flash_start) report(".isr_vector does not start at 0x08000000")
  check_flash_range(".isr_vector", start, size)
  next
}

in_memory_map && $1 == ".text" && is_hex($2) && is_hex($3) {
  text_seen = 1
  check_flash_range(".text", hex_value($2), hex_value($3))
  next
}

in_memory_map && $1 == ".data" && is_hex($2) && is_hex($3) {
  data_seen = 1
  for (field = 4; field <= NF - 1; field++) {
    if ($field == "load" && $(field + 1) == "address" && is_hex($(field + 2))) {
      check_flash_range(".data load image", hex_value($(field + 2)), hex_value($3))
      break
    }
  }
  next
}

in_memory_map && ($1 == ".sram_text" || $1 == ".qspiflash_text" || $1 == ".qspiflash_data") &&
  is_hex($2) && is_hex($3) && hex_value($3) > 0 {
  report($1 " must not contain code or data in the BOOT_NONE build")
}

END {
  if (!flash_seen) report("FLASH memory region was not found")
  if (!vector_seen) report(".isr_vector output section was not found")
  if (!text_seen) report(".text output section was not found")
  if (!data_seen) report(".data output section was not found")
  if (!failed) print "native map check: PASS"
  exit failed
}
' "$map_path"
