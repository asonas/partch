#!/bin/sh

set -eu

firmware_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
status=0

if ! rg -n '^APP_TYPE[[:space:]]*=[[:space:]]*BOOT_NONE[[:space:]]*$' \
  "$firmware_root/Makefile" >/dev/null; then
  echo "native firmware check: Makefile must select APP_TYPE=BOOT_NONE" >&2
  status=1
fi

if ! rg -n '^LDSCRIPT[[:space:]]*=[[:space:]]*\$\(SYSTEM_FILES_DIR\)/STM32H750IB_flash\.lds[[:space:]]*$' \
  "$firmware_root/Makefile" >/dev/null; then
  echo "native firmware check: Makefile must select the standard internal-flash linker" >&2
  status=1
fi

if rg -ni 'BOOT_QSPI|STM32H750IB_qspi|\bmrubyc?\b|\bRITE[0-9]*\b|\bbytecode\b|qspi[-_]writer|qspi[-_]bytecode' \
  "$firmware_root/Makefile" "$firmware_root/src" "$firmware_root/LinkerScripts"; then
  echo "native firmware check: forbidden Seed3 Ruby or QSPI XIP dependency found" >&2
  status=1
fi

if [ "$status" -ne 0 ]; then
  exit 1
fi

echo "native firmware check: PASS"
