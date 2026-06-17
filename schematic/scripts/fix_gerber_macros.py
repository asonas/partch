#!/usr/bin/env python3
"""Make tscircuit-generated Gerber zips importable by JLCPCB's CAM.

tscircuit's gerber exporter (circuit-json-to-gerber 0.0.50) emits stadium /
pill shaped pads using two *custom* aperture macros, HORZPILL and VERTPILL:

    %AMHORZPILL*
    ...
    21,1,$1,$2,0.0,0.0,0.0*
    1,1,$3,0.0-$4,0.0*
    1,1,$3,$4,0.0*%
    %ADD19HORZPILL,2.6X2.6X2.6X1.3*%

These macros are non-standard (they also originally shipped with a comment
line missing its '*' terminator) and JLCPCB's CAM cannot import them. The
symptoms reported by JLCPCB's audit were:

    - "top and bottom copper layer cannot be imported"
    - "dont have bottom silkscreen layer"
    - "file can not be imported into the CAM software, please generate it
       into Gerber format RS-274-X"

A pill / stadium shape is mathematically identical to the standard RS-274X
obround aperture ("O"), one of the four built-in apertures (C, R, O, P) that
every CAM tool supports. This script:

    1. Rewrites every `%ADDnnHORZPILL,wXhXcXo*%` / `...VERTPILL,...` aperture
       definition into the equivalent standard `%ADDnnO,XXY*%` obround.
    2. Deletes the now-unused `%AMHORZPILL...*%` / `%AMVERTPILL...*%` macro
       definition blocks (which also removes the malformed comment line).

The KiCad-standard `%AMRoundRect%` macro and all built-in apertures are left
untouched -- JLCPCB imports those fine. Drill files, BOM and pick-and-place
are copied through unchanged.

Geometry mapping (two end circles of diameter c at +/- o along the long axis):
    long edge  = 2*o + c
    short edge = c  (== the rectangle cross dimension)
    HORZPILL  -> O, (2*o+c) X (short)      # wide obround, caps left/right
    VERTPILL  -> O, (short) X (2*o+c)      # tall obround, caps top/bottom

Usage:
    python3 fix_gerber_macros.py <input.zip> [output.zip]

If output.zip is omitted, writes alongside input as <name>-fixed.zip.
"""
import re
import sys
import zipfile
from pathlib import Path

# %ADD<num><MACRO>,p1Xp2Xp3Xp4*%
PILL_ADD_RE = re.compile(
    r"%ADD(\d+)(HORZPILL|VERTPILL),"
    r"([\d.]+)X([\d.]+)X([\d.]+)X([\d.]+)\*%"
)


def pill_to_obround(m: "re.Match[str]") -> str:
    num = m.group(1)
    kind = m.group(2)
    p1, p2, p3, p4 = (float(m.group(i)) for i in range(3, 7))
    # p3 = end-circle diameter, p4 = circle center offset from origin.
    long_edge = 2.0 * p4 + p3
    short_edge = max(p3, p2 if kind == "HORZPILL" else p1)
    if kind == "HORZPILL":
        x, y = long_edge, short_edge
    else:  # VERTPILL
        x, y = short_edge, long_edge
    return f"%ADD{num}O,{x:.6f}X{y:.6f}*%"


def fix_gerber_text(text: str) -> tuple[str, int, int]:
    """Return (fixed_text, num_apertures_converted, num_macros_removed)."""
    # 1. Convert pill aperture definitions to standard obround.
    text, n_ad = PILL_ADD_RE.subn(pill_to_obround, text)

    # 2. Remove the HORZPILL / VERTPILL macro definition blocks. Each macro is
    #    a single extended command spanning multiple lines: it opens with
    #    `%AM<NAME>*` and closes on the line ending in `*%`.
    #    The opening line `%AMHORZPILL*` never ends in `*%`; the block always
    #    spans multiple lines and closes on the line ending in `*%`.
    out_lines = []
    skipping = False
    n_macro = 0
    for line in text.split("\n"):
        stripped = line.rstrip("\r")
        if not skipping and re.match(r"%AM(HORZPILL|VERTPILL)\*$", stripped):
            skipping = True
            n_macro += 1
            continue
        if skipping:
            if stripped.endswith("*%"):
                skipping = False
            continue
        out_lines.append(line)
    return "\n".join(out_lines), n_ad, n_macro


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2

    src = Path(sys.argv[1])
    if not src.exists():
        print(f"error: {src} not found", file=sys.stderr)
        return 1

    dst = Path(sys.argv[2]) if len(sys.argv) >= 3 else src.with_name(
        src.stem + "-fixed.zip"
    )

    total_ad = 0
    total_macro = 0
    with zipfile.ZipFile(src) as zin:
        names = zin.namelist()
        with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
            for name in names:
                data = zin.read(name)
                if name.lower().endswith(".gbr"):
                    text = data.decode("utf-8")
                    text, n_ad, n_macro = fix_gerber_text(text)
                    data = text.encode("utf-8")
                    if n_ad or n_macro:
                        print(
                            f"  {name}: {n_ad} pill aperture(s) -> obround, "
                            f"{n_macro} pill macro(s) removed"
                        )
                    total_ad += n_ad
                    total_macro += n_macro
                zout.writestr(name, data)

    print(
        f"wrote {dst} "
        f"({total_ad} apertures converted, {total_macro} macros removed)"
    )
    if total_ad == 0 and total_macro == 0:
        print("warning: nothing changed -- no pill apertures found", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
