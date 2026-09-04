#!/usr/bin/env bash

set -u -o pipefail

readonly device="0483:df11"
readonly alt="0"
readonly read_length="32"
readonly script_dir="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly output_dir="${script_dir}/build/early-led-skip-data"
readonly expected_image="${output_dir}/partch-seed3.bin"
readonly log_file="${output_dir}/address-probe.log"
readonly addresses=(
  "0x90000000"
  "0x90040000"
  "0x90041000"
)

mkdir -p "${output_dir}"
exec > >(tee "${log_file}") 2>&1

if ! command -v dfu-util >/dev/null 2>&1; then
  echo "dfu-util が見つかりません。" >&2
  exit 1
fi

if [[ ! -f "${expected_image}" ]]; then
  echo "比較対象のイメージが見つかりません: ${expected_image}" >&2
  exit 1
fi

dfu_devices="$(dfu-util -l 2>&1 || true)"
printf '%s\n' "${dfu_devices}"

if ! grep -Fq "Found DFU: [${device}]" <<<"${dfu_devices}" || \
   ! grep -Fq 'alt=0, name="@Flash /0x90000000/' <<<"${dfu_devices}"; then
  echo "Seed3のQSPI用DFUが見つかりません。" >&2
  echo 'dfu-util -l に @Flash /0x90000000/... が表示される状態にしてください。' >&2
  exit 1
fi

overall_status=0
matched_address=""

for address in "${addresses[@]}"; do
  output="${output_dir}/readback-${address}.bin"
  command rm -f "${output}"

  echo "読み出し元: ${address}"
  echo "読み出し先: ${output}"

  if ! dfu-util \
    -v \
    -v \
    -d "${device}" \
    -a "${alt}" \
    -s "${address}:${read_length}" \
    -U "${output}"; then
    echo "読み出し失敗: ${address}" >&2
    overall_status=1
    continue
  fi

  printf '先頭32 bytes:'
  od -An -tx1 -N "${read_length}" "${output}"

  if cmp -s <(head -c "${read_length}" "${expected_image}") "${output}"; then
    echo "生成物との比較: 一致"
    matched_address="${address}"
  else
    echo "生成物との比較: 不一致"
  fi
done

if [[ -n "${matched_address}" ]]; then
  echo "一致したアドレス: ${matched_address}"
else
  echo "一致したアドレス: なし"
fi

echo "ログ: ${log_file}"
exit "${overall_status}"
