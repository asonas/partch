#!/usr/bin/env bash

set -euo pipefail

readonly device="0483:df11"
readonly alt="0"
readonly read_length="32"
readonly log_file="${SEED3_DFU_PROBE_LOG:-/tmp/seed3-dfu-probe.log}"
readonly script_dir="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly image="${1:-${script_dir}/build/partch-seed3.bin}"
readonly window_address="0x90000000"
readonly window_length="262176"
readonly app_offset="262144"
readonly window_output="/tmp/seed3-qspi-window.bin"
readonly app_prefix_output="/tmp/seed3-qspi-app-prefix.bin"
readonly addresses=(
  "0x90000000"
  "0x90040000"
  "0x90041000"
)

exec 3>&1
trap 'status=$?; cat "${log_file}" >&3; exit "${status}"' EXIT
exec >"${log_file}" 2>&1

echo "ログ: ${log_file}"
echo "開始: $(date '+%Y-%m-%d %H:%M:%S %z')"

if ! command -v dfu-util >/dev/null 2>&1; then
  echo "dfu-util が見つかりません。" >&2
  exit 1
fi

dfu_devices="$(dfu-util -l 2>&1 || true)"
printf '%s\n' "${dfu_devices}"

if ! grep -Fq "Found DFU: [${device}]" <<<"${dfu_devices}" || \
   ! grep -Fq 'alt=0, name="@Flash /0x90000000/' <<<"${dfu_devices}"; then
  echo "Seed3のQSPI DFUデバイスが見つかりません。" >&2
  echo 'alt=0, name="@Flash /0x90000000/...' >&2
  echo "が表示される状態にしてから再実行してください。" >&2
  exit 1
fi

overall_status=0

for address in "${addresses[@]}"; do
  output="/tmp/seed3-read-${address}.bin"
  echo "読み出し元: ${address}"
  echo "読み出し先: ${output}"
  command rm -f "${output}"

  set +e
  dfu-util -v \
    -d "${device}" \
    -a "${alt}" \
    -s "${address}:${read_length}" \
    -U "${output}"
  read_status=$?
  set -e

  if (( read_status != 0 )); then
    echo "読み出し失敗: ${address} (status=${read_status})" >&2
    overall_status=1
    continue
  fi

  printf 'サイズ: '
  wc -c < "${output}"
  printf '先頭16バイト:'
  od -An -tx1 -N16 "${output}"
done

echo "連続読み出し元: ${window_address}"
echo "連続読み出し長: ${window_length} bytes"
echo "アプリ先頭の抽出位置: ${app_offset} bytes"
command rm -f "${window_output}" "${app_prefix_output}"

set +e
dfu-util -v \
  -d "${device}" \
  -a "${alt}" \
  -s "${window_address}:${window_length}" \
  -U "${window_output}"
window_status=$?
set -e

if (( window_status != 0 )); then
  echo "連続読み出し失敗: ${window_address} (status=${window_status})" >&2
  overall_status=1
else
  dd if="${window_output}" \
    of="${app_prefix_output}" \
    bs=1 skip="${app_offset}" count="${read_length}"
  printf 'アプリ先頭16バイト:'
  od -An -tx1 -N16 "${app_prefix_output}"

  if [[ -f "${image}" ]]; then
    expected_prefix="/tmp/seed3-expected-prefix.bin"
    dd if="${image}" of="${expected_prefix}" bs=1 count="${read_length}"
    if cmp -s "${expected_prefix}" "${app_prefix_output}"; then
      echo "アプリ先頭の比較: 一致"
    else
      echo "アプリ先頭の比較: 不一致" >&2
      overall_status=1
    fi
  fi
fi

exit "${overall_status}"
