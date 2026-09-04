#!/usr/bin/env bash

set -euo pipefail

readonly device="0483:df11"
readonly alt="0"
readonly script_dir="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly address="0x08000000"
readonly image="${1:-${script_dir}/build/partch-seed3.bin}"
readonly log_file="${SEED3_DFU_LOG:-${script_dir}/build/seed3-dfu.log}"

mkdir -p "$(dirname -- "${log_file}")"

exec 3>&1
trap 'status=$?; cat "${log_file}" >&3; exit "${status}"' EXIT
exec >"${log_file}" 2>&1

echo "ログ: ${log_file}"
echo "開始: $(date '+%Y-%m-%d %H:%M:%S %z')"

if ! command -v dfu-util >/dev/null 2>&1; then
  echo "dfu-util が見つかりません。" >&2
  exit 1
fi

if [[ ! -f "${image}" ]]; then
  echo "書き込みイメージが見つかりません: ${image}" >&2
  exit 1
fi

dfu_devices="$(dfu-util -l 2>&1 || true)"
printf '%s\n' "${dfu_devices}"

if ! grep -Fq "Found DFU: [${device}]" <<<"${dfu_devices}" || \
   ! grep -Fq 'alt=0, name="@Internal Flash' <<<"${dfu_devices}" || \
   ! grep -Fq '/0x08000000/' <<<"${dfu_devices}"; then
  echo "Seed3の内蔵Flash DFUデバイスが見つかりません。" >&2
  echo 'alt=0, name="@Internal Flash   /0x08000000/..."' >&2
  echo "が表示される状態にしてから再実行してください。" >&2
  exit 1
fi

echo "書き込み対象: ${image}"
echo "書き込み先: ${address}"
wc -c < "${image}" | awk '{print "サイズ: " $1 " bytes"}'

if command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "${image}"
elif command -v sha256sum >/dev/null 2>&1; then
  sha256sum "${image}"
fi

dfu-util -v \
  -d "${device}" \
  -a "${alt}" \
  -s "${address}:leave" \
  -D "${image}"
