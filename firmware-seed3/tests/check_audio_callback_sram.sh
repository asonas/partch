#!/bin/sh

set -eu

if [ "$#" -lt 2 ]; then
  echo "usage: $0 <firmware-elf> <callback-object>..." >&2
  exit 2
fi

elf_path=$1
shift

if [ ! -r "$elf_path" ]; then
  echo "audio SRAM check: ELF is not readable: $elf_path" >&2
  exit 2
fi

for tool in arm-none-eabi-nm arm-none-eabi-objdump; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "audio SRAM check: missing tool: $tool" >&2
    exit 2
  fi
done

symbol_file=$(mktemp)
demangled_file=$(mktemp)
trap 'command rm -f "$symbol_file" "$demangled_file"' EXIT
arm-none-eabi-nm -n "$elf_path" >"$symbol_file"
arm-none-eabi-nm -n -C "$elf_path" >"$demangled_file"

is_internal_ram_address() {
  case "$1" in
    0000????|2000????|2001????|240[0-7]????|300[0-4]????|3800????) return 0 ;;
    *) return 1 ;;
  esac
}

failed=0
for object_path in "$@"; do
  if [ ! -r "$object_path" ]; then
    echo "audio SRAM check: object is not readable: $object_path" >&2
    failed=1
    continue
  fi

  arm-none-eabi-objdump -r -j .sram_text "$object_path" |
    awk '$2 == "R_ARM_THM_CALL" || $2 == "R_ARM_THM_JUMP24" { print $3 }' |
    sort -u |
    while IFS= read -r target; do
      [ -n "$target" ] || continue
      [ "$target" = ".sram_text" ] && continue
      address=$(awk -v target="$target" '$3 == target { print $1; exit }' \
        "$symbol_file")
      if [ -z "$address" ]; then
        echo "audio SRAM check: unresolved direct call from $object_path: $target" >&2
        exit 1
      fi
      if ! is_internal_ram_address "$address"; then
        echo "audio SRAM check: direct call leaves SRAM: $object_path -> $target@$address" >&2
        exit 1
      fi
    done || failed=1

  arm-none-eabi-objdump -r -j .sram_text "$object_path" |
    awk '$2 == "R_ARM_ABS32" { print $3 }' |
    sort -u |
    while IFS= read -r target; do
      [ -n "$target" ] || continue
      case "$target" in
        .sram_text|.bss|.bss.*|.data|.data.*|.sram1_bss|.sram1_bss.*) continue ;;
        .rodata|.rodata.*|.LC*)
          echo "audio SRAM check: callback reads QSPI rodata: $object_path -> $target" >&2
          exit 1
          ;;
      esac
      address=$(awk -v target="$target" '$3 == target { print $1; exit }' \
        "$symbol_file")
      if [ -z "$address" ]; then
        echo "audio SRAM check: unresolved callback data reference from $object_path: $target" >&2
        exit 1
      fi
      if ! is_internal_ram_address "$address"; then
        echo "audio SRAM check: callback data reference leaves SRAM: $object_path -> $target@$address" >&2
        exit 1
      fi
    done || failed=1
done

required_symbols='AudioCallback
audio_callback_clock
DspEngine::drain_commands
DspEngine::process
GraphEngine::enqueue_parameter
GraphEngine::apply_parameter_from_callback
GraphEngine::drain_parameter_updates
GraphEngine::drain_binding_inputs
GraphEngine::apply_parameter_update
GraphEngine::apply_binding_input
GraphEngine::process_plan_sample
GraphEngine::process'

while IFS= read -r pattern; do
  [ -n "$pattern" ] || continue
  address=$(awk -v pattern="$pattern" 'index($0, pattern) { print $1; exit }' \
    "$demangled_file")
  if [ -z "$address" ]; then
    echo "audio SRAM check: required callback symbol was not found: $pattern" >&2
    failed=1
  elif ! is_internal_ram_address "$address"; then
    echo "audio SRAM check: required callback symbol is outside SRAM: $pattern@$address" >&2
    failed=1
  fi
done <<EOF
$required_symbols
EOF

if [ "$failed" -ne 0 ]; then
  exit 1
fi

echo "audio SRAM check: PASS"
