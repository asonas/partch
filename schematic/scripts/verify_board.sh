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
#   scripts/verify_board.sh <module>.circuit.tsx [--no-export]
#     --no-export : 既存の .verify/<base>.kicad_pcb を再利用 (DRC 設定だけ再確認したい時)
#
# Run from the schematic/ directory. 中間生成物は schematic/.verify/ (gitignore 対象)。
set -euo pipefail

KCLI="/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli"
KPY="$(ls /Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/*/bin/python3 2>/dev/null | head -1)"
[ -x "$KCLI" ] || { echo "error: kicad-cli not found at $KCLI" >&2; exit 1; }
[ -n "$KPY" ] || { echo "error: KiCad bundled python not found" >&2; exit 1; }

SRC="${1:?usage: verify_board.sh <module>.circuit.tsx [--no-export]}"
[ -f "$SRC" ] || { echo "error: $SRC not found" >&2; exit 1; }
base="$(basename "$SRC" .circuit.tsx)"
mkdir -p .verify
board=".verify/${base}.kicad_pcb"

echo "== verify: $base (tsci $(npx tsci --version 2>/dev/null || echo '?'))"

if [ "${2:-}" != "--no-export" ]; then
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

echo "[3/4] KiCad DRC"
"$KCLI" pcb drc --format json -o ".verify/${base}-drc.json" "$board" >/dev/null

echo "[4/4] summary"
python3 scripts/kicad_jlc_check.py report ".verify/${base}-drc.json"
