#!/bin/sh

set -eu

if [ "$#" -ne 1 ]; then
  echo "usage: $0 <linker-map>" >&2
  exit 2
fi

map_path=$1
if [ ! -r "$map_path" ]; then
  echo "map file is not readable: $map_path" >&2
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
    if (position == 0) {
      return -1
    }
    result = result * 16 + position - 1
  }
  return result
}

function is_hex(value) {
  return value ~ /^0x[0-9a-fA-F]+$/
}

function is_internal_executable_ram(address) {
  return (address >= hex_value("0x00000000") && address < hex_value("0x00010000")) ||
         (address >= hex_value("0x20000000") && address < hex_value("0x20020000")) ||
         (address >= hex_value("0x24000000") && address < hex_value("0x24080000")) ||
         (address >= hex_value("0x30000000") && address < hex_value("0x30048000")) ||
         (address >= hex_value("0x38000000") && address < hex_value("0x38010000"))
}

function is_maintenance_writer(symbol_line) {
  return symbol_line ~ /QspiWriterRam|qspi_writer|BytecodeStore|qspi_bytecode/
}

# Task 1 links only the native audio application, so no writer symbol exists
# yet. Keep validating any matching symbol that appears; Task 7 will make the
# writer entry point and its transitive call graph mandatory.

function report_section(message, name, start, end) {
  printf "map check: %s: %s [0x%08x, 0x%08x)\n", message, name, start, end > "/dev/stderr"
}

BEGIN {
  qspi_origin = hex_value("0x90040000")
  reserved_start = hex_value("0x907e0000")
  reserved_end = hex_value("0x90800000")
  in_memory_map = 0
  text_seen = 0
  section_violation = 0
  callback_seen = 0
  callback_violation = 0
  writer_seen = 0
  writer_violation = 0
}

/^Linker script and memory map$/ {
  in_memory_map = 1
  next
}

in_memory_map && $1 == ".text" && is_hex($2) && is_hex($3) && !text_seen && hex_value($3) > 0 {
  text_seen = 1
  text_start = hex_value($2)
}

in_memory_map && $1 ~ /^\./ && is_hex($2) && is_hex($3) {
  section_start = hex_value($2)
  section_size = hex_value($3)
  section_end = section_start + section_size
  if (section_size > 0 && section_start >= qspi_origin &&
      section_start < reserved_end &&
      section_end > reserved_start) {
    section_violation = 1
    report_section("allocated section reaches the bytecode-slot boundary", $1, section_start, section_end)
  }
  if (section_size > 0 && section_start < reserved_end && section_end > reserved_start) {
    section_violation = 1
    report_section("allocated section overlaps the reserved bytecode slots", $1, section_start, section_end)
  }
}

in_memory_map && $1 ~ /^\.text/ && $0 ~ /AudioCallback|audio_callback/ {
  pending_callback = 1
  next
}

in_memory_map && $1 ~ /^\.text/ &&
  is_maintenance_writer($0) && $0 ~ /[Ww]rite|[Ee]rase/ {
  pending_writer = 1
  next
}

in_memory_map && $1 == ".sram_text" && is_hex($2) && is_hex($3) && $3 != "0x0" {
  callback_seen = 1
  callback_address = hex_value($2)
  if (!is_internal_executable_ram(callback_address)) {
    callback_violation = 1
    printf "map check: audio callback is not in internal executable RAM: 0x%08x\n", callback_address > "/dev/stderr"
  }
}

in_memory_map && pending_callback && $1 ~ /^0x[0-9a-fA-F]+$/ {
  callback_seen = 1
  callback_address = hex_value($1)
  if (!is_internal_executable_ram(callback_address)) {
    callback_violation = 1
    printf "map check: audio callback is not in internal executable RAM: 0x%08x\n", callback_address > "/dev/stderr"
  }
  pending_callback = 0
}

in_memory_map && pending_writer && $1 ~ /^0x[0-9a-fA-F]+$/ {
  writer_seen = 1
  writer_address = hex_value($1)
  if (!is_internal_executable_ram(writer_address)) {
    writer_violation = 1
    printf "map check: QSPI writer symbol is not in internal executable RAM: 0x%08x\n", writer_address > "/dev/stderr"
  }
  pending_writer = 0
}

in_memory_map && $1 ~ /^0x[0-9a-fA-F]+$/ {
  symbol_address = hex_value($1)
  symbol_line = $0
  if (symbol_line ~ /AudioCallback|audio_callback/) {
    callback_seen = 1
    if (!is_internal_executable_ram(symbol_address)) {
      callback_violation = 1
      printf "map check: audio callback is not in internal executable RAM: 0x%08x\n", symbol_address > "/dev/stderr"
    }
  }
  if (is_maintenance_writer(symbol_line) &&
      (symbol_line ~ /[Ww]rite|[Ee]rase/)) {
    writer_seen = 1
    if (!is_internal_executable_ram(symbol_address)) {
      writer_violation = 1
      printf "map check: QSPI writer symbol is not in internal executable RAM: 0x%08x %s\n", symbol_address, symbol_line > "/dev/stderr"
    }
  }
}

END {
  failed = 0
  if (!text_seen) {
    print "map check: .text output section was not found" > "/dev/stderr"
    failed = 1
  } else if (text_start < qspi_origin) {
    printf "map check: .text starts below QSPI application origin: 0x%08x\n", text_start > "/dev/stderr"
    failed = 1
  }
  if (section_violation) {
    failed = 1
  }
  if (!callback_seen) {
    print "map check: audio callback symbol was not found" > "/dev/stderr"
    failed = 1
  }
  if (callback_violation) {
    failed = 1
  }
  if (writer_violation) {
    failed = 1
  }
  if (!failed) {
    print "map check: PASS"
  }
  exit failed
}
' "$map_path"
