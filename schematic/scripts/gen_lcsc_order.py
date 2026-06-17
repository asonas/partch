#!/usr/bin/env python3
# JLCPCB BOM (powerbase-pd-pcb-BOM.csv) から LCSC 一括注文用 CSV を生成する。
# LCSC の "BOM Tool" / "Quick Order" は最低限 "LCSC Part Number, Quantity" があれば
# まとめてカートに入る。実装数 + 予備 (リフロー時の飛び/トゥームストーン対策) を発注数とする。
import csv, sys, os, math

bom = sys.argv[1] if len(sys.argv) > 1 else "fab/powerbase-pd/powerbase-pd-pcb-BOM.csv"
out = sys.argv[2] if len(sys.argv) > 2 else "fab/powerbase-pd/powerbase-pd-LCSC-order.csv"

rows = []
with open(bom) as f:
    r = csv.DictReader(f)
    for row in r:
        lcsc = (row.get("LCSC Part #") or "").strip()
        des = (row.get("Designator") or "").strip().strip('"')
        comment = (row.get("Comment") or "").strip()
        if not lcsc:
            continue  # THT 等で LCSC 無しはスキップ (今回は無し)
        used = len([d for d in des.split(",") if d])
        rows.append((lcsc, used, comment, des))

# 発注数 = 実装数 + 予備。
# 0603 等のチップ R/C は値が数字始まり ("100pF","10k","22uF"...) → 安い・最低ロットも
# 大きい・飛びやすいので多め。それ以外 (IC/ダイオード/コネクタ/L/電解/ヒューズ/LED) は +2。
def order_qty(used, comment):
    chip_rc = comment[:1].isdigit()
    if chip_rc:
        return max(used + 10, 10)
    return used + 2

os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["LCSC Part Number", "Quantity", "Used", "Comment", "Designator"])
    for lcsc, used, comment, des in sorted(rows, key=lambda x: x[0]):
        w.writerow([lcsc, order_qty(used, comment), used, comment, des])

total_used = sum(u for _, u, _, _ in rows)
print(f"{out}: {len(rows)} 種 / 実装 {total_used} 点")
