#!/usr/bin/env bash
#
# Generate JLCPCB-ready Gerbers via KiCad instead of tscircuit's built-in
# Gerber exporter.
#
# Why: tscircuit's `tsci export -f gerbers` (circuit-json-to-gerber 0.0.50)
# produces Gerber that JLCPCB's CAM repeatedly rejects ("cannot be imported /
# opened, generate RS-274-X"). The output has non-standard constructs:
#   - custom HORZPILL/VERTPILL aperture macros (with a malformed comment line)
#   - aperture definitions placed mid-stream, after "aperture END LIST"
#   - duplicated mounting holes (emitted as BOTH plated PTH and NPTH)
# tscircuit CAN export a KiCad board (`-f kicad_pcb`), and KiCad's own Gerber
# plotter produces the reference output JLCPCB accepts. The tscircuit->KiCad
# conversion was verified to preserve all traces/pads/holes (top-copper render
# is pixel-identical) and it even drops the duplicate plated mounting holes.
#
# Requires KiCad 9 installed at the standard macOS location.
#
# Usage:
#   scripts/gerbers_via_kicad.sh <circuit.tsx> <output.zip>
# Run from the schematic/ directory (tsci writes the intermediate file there).
#
set -euo pipefail

KCLI="/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli"
[ -x "$KCLI" ] || { echo "error: kicad-cli not found at $KCLI" >&2; exit 1; }

SRC="${1:?usage: gerbers_via_kicad.sh <circuit.tsx|board.kicad_pcb> <output.zip>}"
OUT="${2:?usage: gerbers_via_kicad.sh <circuit.tsx|board.kicad_pcb> <output.zip>}"
[ -f "$SRC" ] || { echo "error: $SRC not found" >&2; exit 1; }

out_abs="$(python3 -c 'import os,sys;print(os.path.abspath(sys.argv[1]))' "$OUT")"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/gbr"

# 1. KiCad ボードを用意する。
#    - .kicad_pcb を渡された場合: そのまま使う。★推奨★ verify_board.sh を通した
#      .verify/<base>.kicad_pcb を渡すこと (auto-fix 適用済み・DRC 検証済みの同一物から
#      ガーバーを作る)。tsx から再エクスポートすると別のルートになり検証が無効になる。
#    - .circuit.tsx を渡された場合: tsci export する (未検証ルート。verify_board.sh を
#      先に通していない場合のみ)。
if [[ "$SRC" == *.kicad_pcb ]]; then
  echo "[1/3] use existing kicad_pcb (verified board)"
  cp "$SRC" "$work/board.kicad_pcb"
else
  # `tsci export -o` は先頭スラッシュを落とすため相対パスで出力してから移動する
  echo "[1/3] tscircuit -> kicad_pcb (未検証エクスポート。verify_board.sh 済みの"
  echo "      .verify/*.kicad_pcb を渡す方が安全)"
  base="$(basename "$SRC" .circuit.tsx)"
  npx tsci export "$SRC" -f kicad_pcb -o "${base}.tmp.kicad_pcb" >/dev/null 2>&1
  mv "${base}.tmp.kicad_pcb" "$work/board.kicad_pcb"
fi

# 1b. Floor tscircuit's auto-generated refdes silk text (0.30-0.47mm) to a
#     legible 1.0mm. These printed illegibly on the v1 board; tscircuit has
#     no API to size them. See fix_kicad_silk_min_text.py for scope/rationale.
python3 "$(cd "$(dirname "$0")" && pwd)/fix_kicad_silk_min_text.py" "$work/board.kicad_pcb"

# 2. KiCad board -> Gerbers (plain RS-274X, --no-x2) + Excellon drill.
#    内層 (In1.Cu/In2.Cu) はボードに存在する場合のみプロット対象に加える。
#    4層基板で内層を落とすと配線欠落した基板になる (2026-07-04 の powerbase-pd で実例)。
layers="F.Cu,B.Cu,F.Paste,B.Paste,F.SilkS,B.SilkS,F.Mask,B.Mask,Edge.Cuts"
inner=""
grep -q '"In1.Cu"' "$work/board.kicad_pcb" && { layers="F.Cu,In1.Cu,In2.Cu,B.Cu,${layers#F.Cu,B.Cu,}"; inner=1; }
echo "[2/3] kicad_pcb -> gerbers + drill (layers: $layers)"
"$KCLI" pcb export gerbers --no-x2 \
  -l "$layers" \
  -o "$work/gbr" "$work/board.kicad_pcb" >/dev/null
"$KCLI" pcb export drill --format excellon --excellon-units mm \
  --drill-origin absolute --excellon-separate-th \
  -o "$work/gbr/" "$work/board.kicad_pcb" >/dev/null

# 3. Zip the Gerber + drill set (flat, no directory entries).
echo "[3/3] zip -> $out_abs"
rm -f "$out_abs"
if [ -n "$inner" ]; then
  ( cd "$work/gbr" && zip -q -j "$out_abs" *.gtl *.gbl *.g2 *.g3 *.gto *.gbo \
      *.gts *.gbs *.gtp *.gbp *.gm1 *.drl *.gbrjob )
else
  ( cd "$work/gbr" && zip -q -j "$out_abs" *.gtl *.gbl *.gto *.gbo *.gts *.gbs \
      *.gtp *.gbp *.gm1 *.drl *.gbrjob )
fi

echo "done:"
unzip -l "$out_abs" | tail -n +2
