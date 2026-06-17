#!/usr/bin/env python3
# circuit.json から JLCPCB 用 BOM と CPL (実装座標) を生成する。
import json, sys, csv, os

circuit = sys.argv[1] if len(sys.argv) > 1 else "dist/powerbase-pd-pcb/circuit.json"
outdir = sys.argv[2] if len(sys.argv) > 2 else "fab/powerbase-pd"
# 出力ファイル名は circuit.json のあるディレクトリ名 (= モジュール名) から導出する。
# 例: dist/cd-player-power-pcb/circuit.json -> cd-player-power-pcb-BOM.csv
base = os.path.basename(os.path.dirname(os.path.abspath(circuit))) or "powerbase-pd-pcb"
os.makedirs(outdir, exist_ok=True)
d = json.load(open(circuit))

src = {}   # source_component_id -> element
for e in d:
    if e.get("type") == "source_component":
        src[e["source_component_id"]] = e

# pcb_component: center, rotation, layer, source_component_id
pcb = [e for e in d if e.get("type") == "pcb_component"]

# SMT パッド数を pcb_component ごとに数える。SMT パッドが 0 = 純 THT 部品
# (USB-A レセプタクル・ピンヘッダ等) は JLCPCB Economic PCBA (SMT 専用) で実装できず
# 手付けになるため PCBA BOM/CPL から除外する。USB-C 等の SMT+取付穴ハイブリッドは残す。
smt_count = {}
for e in d:
    if e.get("type") == "pcb_smtpad":
        cid = e.get("pcb_component_id")
        smt_count[cid] = smt_count.get(cid, 0) + 1

def lcsc(s):
    sp = s.get("supplier_part_numbers") or {}
    j = sp.get("jlcpcb") or []
    return j[0] if j else ""

def value(s):
    r = s.get("resistance"); c = s.get("capacitance"); l = s.get("inductance")
    if r not in (None, ""):
        r = float(r)
        return f"{r/1e6:g}M" if r >= 1e6 else (f"{r/1e3:g}k" if r >= 1e3 else f"{r:g}R")
    if c not in (None, ""):
        c = float(c)
        return f"{c*1e12:g}pF" if c < 1e-9 else (f"{c*1e9:g}nF" if c < 1e-6 else f"{c*1e6:g}uF")
    if l not in (None, ""):
        return f"{float(l)*1e6:g}uH"
    return s.get("manufacturer_part_number") or s.get("display_value") or s.get("ftype","")

# footprint 名は pcb_component には無いことがあるので source の ftype/型から推定はせず空でも可
rows_bom = {}   # (value, lcsc, fp) -> [designators]
rows_cpl = []
for p in pcb:
    scid = p.get("source_component_id")
    if scid not in src:
        continue  # ビア等の source_component を持たない要素は実装部品でないので除外
    s = src[scid]
    name = s.get("name","?")
    part = lcsc(s)
    if not part:
        continue  # LCSC 無し (任意 THT 電解ランド等 DNP) は PCBA BOM/CPL から除外
    if smt_count.get(p.get("pcb_component_id"), 0) == 0:
        continue  # 純 THT 部品 (USB-A/ピンヘッダ等) は Economic PCBA 非対応、手付けのため除外
    val = value(s)
    c = p.get("center", {})
    rot = p.get("rotation", 0) or 0
    layer = p.get("layer","top")
    rows_cpl.append([name, f'{c.get("x",0):.3f}', f'{c.get("y",0):.3f}', "Top" if layer=="top" else "Bottom", f'{rot:.0f}'])
    key = (val, part)
    rows_bom.setdefault(key, []).append(name)

# BOM CSV (JLCPCB: Comment, Designator, Footprint, LCSC)
bom_path = os.path.join(outdir, f"{base}-BOM.csv")
with open(bom_path, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["Comment","Designator","Footprint","LCSC Part #"])
    for (val, part), des in sorted(rows_bom.items(), key=lambda x: x[0][1]):
        w.writerow([val, ",".join(sorted(des)), "", part])

# CPL CSV (JLCPCB: Designator, Mid X, Mid Y, Layer, Rotation)
cpl_path = os.path.join(outdir, f"{base}-CPL.csv")
with open(cpl_path, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["Designator","Mid X","Mid Y","Layer","Rotation"])
    for r in sorted(rows_cpl):
        w.writerow([r[0], r[1]+"mm", r[2]+"mm", r[3], r[4]])

print(f"BOM: {bom_path} ({len(rows_bom)} lines)")
print(f"CPL: {cpl_path} ({len(rows_cpl)} parts)")
