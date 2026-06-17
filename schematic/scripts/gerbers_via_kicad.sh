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

SRC="${1:?usage: gerbers_via_kicad.sh <circuit.tsx> <output.zip>}"
OUT="${2:?usage: gerbers_via_kicad.sh <circuit.tsx> <output.zip>}"
[ -f "$SRC" ] || { echo "error: $SRC not found" >&2; exit 1; }

base="$(basename "$SRC" .circuit.tsx)"
out_abs="$(python3 -c 'import os,sys;print(os.path.abspath(sys.argv[1]))' "$OUT")"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/gbr"

# 1. tscircuit circuit -> KiCad board.
#    `tsci export -o` strips a leading "/", so emit to a relative path in cwd
#    then move it into the work dir.
echo "[1/3] tscircuit -> kicad_pcb"
npx tsci export "$SRC" -f kicad_pcb -o "${base}.kicad_pcb" >/dev/null 2>&1
mv "${base}.kicad_pcb" "$work/board.kicad_pcb"

# 2. KiCad board -> Gerbers (plain RS-274X, --no-x2) + Excellon drill.
echo "[2/3] kicad_pcb -> gerbers + drill"
"$KCLI" pcb export gerbers --no-x2 \
  -l "F.Cu,B.Cu,F.Paste,B.Paste,F.SilkS,B.SilkS,F.Mask,B.Mask,Edge.Cuts" \
  -o "$work/gbr" "$work/board.kicad_pcb" >/dev/null
"$KCLI" pcb export drill --format excellon --excellon-units mm \
  --drill-origin absolute --excellon-separate-th \
  -o "$work/gbr/" "$work/board.kicad_pcb" >/dev/null

# 3. Zip the Gerber + drill set (flat, no directory entries).
echo "[3/3] zip -> $out_abs"
rm -f "$out_abs"
( cd "$work/gbr" && zip -q -j "$out_abs" *.gtl *.gbl *.gto *.gbo *.gts *.gbs \
    *.gtp *.gbp *.gm1 *.drl *.gbrjob )

echo "done:"
unzip -l "$out_abs" | tail -n +2
