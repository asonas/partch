#!/usr/bin/env bash
#
# 発注前検証パイプライン (docs/tscircuit-jlcpcb-workflow.md の自動化)。
#
#   tscircuit export -> ビア layers 正規化 -> JLCPCB 設計ルール適用 + ゾーン refill
#   -> ネット別トレース幅レポート -> KiCad DRC (JLCPCB 実基準) -> 要約 (NG なら exit 1)
#
# tscircuit を最新版で追従する方針のため、このスクリプトが「バージョン更新で
# エクスポートが壊れていないか」の回帰ゲートを兼ねる。発注前と tscircuit 更新後に
# 必ず全対象基板で実行する。
#
# Usage:
#   scripts/verify_board.sh <module>.circuit.tsx [--no-export] [--widen NET1,NET2,...]
#     --no-export : 既存の .verify/<base>.kicad_pcb を再利用 (DRC 設定だけ再確認したい時)
#     --widen     : 指定した電源ネットの細線を 0.5mm へ一括増幅する (greedy widen)。
#                   広げすぎた区間は auto-fix が違反検出で 0.15mm に戻す
#
# Run from the schematic/ directory. 中間生成物は schematic/.verify/ (gitignore 対象)。
set -euo pipefail

KCLI="/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli"
KPY="$(ls /Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/*/bin/python3 2>/dev/null | head -1)"
[ -x "$KCLI" ] || { echo "error: kicad-cli not found at $KCLI" >&2; exit 1; }
[ -n "$KPY" ] || { echo "error: KiCad bundled python not found" >&2; exit 1; }

SRC="${1:?usage: verify_board.sh <module>.circuit.tsx [--no-export] [--widen NETS]}"
[ -f "$SRC" ] || { echo "error: $SRC not found" >&2; exit 1; }
base="$(basename "$SRC" .circuit.tsx)"
mkdir -p .verify
board=".verify/${base}.kicad_pcb"

NO_EXPORT=""
WIDEN_NETS=""
shift
while [ $# -gt 0 ]; do
  case "$1" in
    --no-export) NO_EXPORT=1; shift ;;
    --widen) WIDEN_NETS="${2:?--widen requires NET1,NET2,...}"; shift 2 ;;
    *) echo "error: unknown option $1" >&2; exit 1 ;;
  esac
done

echo "== verify: $base (tsci $(npx tsci --version 2>/dev/null || echo '?'))"

if [ -z "$NO_EXPORT" ]; then
  echo "[1/4] tscircuit -> kicad_pcb (autoroute 込み。高密度基板は時間がかかる)"
  # tsci export -o は先頭スラッシュを落とすため相対パスで出力してから移動する
  npx tsci export "$SRC" -f kicad_pcb -o "${base}.verify.kicad_pcb" >/dev/null
  mv "${base}.verify.kicad_pcb" "$board"
else
  echo "[1/4] export skipped (--no-export)"
  [ -f "$board" ] || { echo "error: $board not found" >&2; exit 1; }
fi

echo "[2/4] normalize vias + JLCPCB design rules + zone refill + width report"
"$KPY" scripts/kicad_jlc_check.py prepare "$board" 2> >(grep -v -e 'wxApp' -e 'assert' >&2)

if [ -n "$WIDEN_NETS" ]; then
  echo "[2.5/4] widen power nets: $WIDEN_NETS"
  "$KPY" scripts/kicad_jlc_check.py widen "$board" "$WIDEN_NETS" 2> >(grep -v -e 'wxApp' -e 'assert' >&2)
fi

echo "[3/4] KiCad DRC + auto-fix (収束までループ、最大6回)"
for pass in 1 2 3 4 5 6; do
  "$KCLI" pcb drc --format json -o ".verify/${base}-drc.json" "$board" >/dev/null
  if python3 -c "
import json, sys
j = json.load(open('.verify/${base}-drc.json'))
errs = sum(1 for v in j['violations'] if v.get('severity','error') == 'error')
sys.exit(0 if errs == 0 and not j['unconnected_items'] else 1)
"; then
    echo "  pass $pass: clean"
    break
  fi
  echo "  pass $pass: auto-fix"
  fixout=$("$KPY" scripts/kicad_jlc_check.py fix "$board" ".verify/${base}-drc.json" 2>/dev/null)
  echo "  $fixout"
  case "$fixout" in
    *"shrunk: 0, traces necked: 0, via dodges: 0, nc-pads shrunk: 0"*)
      echo "  no further auto-fix possible"; break ;;
  esac
done
"$KCLI" pcb drc --format json -o ".verify/${base}-drc.json" "$board" >/dev/null

echo "[4/4] summary"
python3 scripts/kicad_jlc_check.py report ".verify/${base}-drc.json"
