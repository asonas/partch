#!/usr/bin/env python3
"""Floor tiny silkscreen refdes text in a tscircuit-exported .kicad_pcb.

Why: tscircuit's standard footprints (resistor/capacitor/diode/dip/pinrow)
auto-generate fp_text reference labels at 0.30-0.47mm — far below JLCPCB's
legible minimum (~1.0mm height / 0.15mm stroke). These printed illegibly on
the Partch basic-oscillator v1 board. There is no tscircuit API to change
them, so we fix the intermediate KiCad board before plotting gerbers.

Scope: only `fp_text reference` on F.SilkS / B.SilkS is floored.
`fp_text user` is left alone on purpose: the tiny user texts are pin-name
labels on a 2.54mm-pitch header (V3_3/SDA/SCL/GND on J4) which would collide
with their neighbours if enlarged; boards add their own readable label for
those instead.

Usage: fix_kicad_silk_min_text.py <board.kicad_pcb> [min_size_mm]
Edits the file in place. Default minimum 1.0mm, stroke 0.15mm.
"""

import re
import sys

MIN_SIZE = 1.0
THICKNESS = 0.15

BLOCK_RE = re.compile(
    r'(\(fp_text\s+reference\s+"[^"]*"\s+\(at\s+[^)]*\)\s+'
    r'\(layer\s+"?[FB]\.SilkS"?\)\s+\(effects\s+\(font\s+)'
    r"\(size\s+([\d.]+)\s+([\d.]+)\)"
    r"(\s*(?:\(thickness\s+[\d.]+\))?)",
    re.S,
)


def floor_block(m: re.Match, min_size: float) -> str:
    head, sx, sy, thick = m.group(1), float(m.group(2)), float(m.group(3)), m.group(4)
    if sx >= min_size and sy >= min_size:
        return m.group(0)
    sx, sy = max(sx, min_size), max(sy, min_size)
    return f"{head}(size {sx:g} {sy:g})\n          (thickness {THICKNESS})"


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    path = sys.argv[1]
    min_size = float(sys.argv[2]) if len(sys.argv) > 2 else MIN_SIZE

    src = open(path).read()
    n = 0

    def repl(m: re.Match) -> str:
        nonlocal n
        out = floor_block(m, min_size)
        if out != m.group(0):
            n += 1
        return out

    open(path, "w").write(BLOCK_RE.sub(repl, src))
    print(f"fix_kicad_silk_min_text: floored {n} refdes to {min_size}mm in {path}")


if __name__ == "__main__":
    main()
