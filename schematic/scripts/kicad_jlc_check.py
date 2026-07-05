#!/usr/bin/env python3
"""JLCPCB 実基準での基板検証ヘルパー。verify_board.sh から呼ばれる。

サブコマンド:
  prepare <board.kicad_pcb>   KiCad 同梱 Python (pcbnew) で実行する。
                              1. tscircuit エクスポートのビア layers を through-via に正規化
                                 (tscircuit >=0.0.1923 は接続層列挙で出力し KiCad が読めない)
                              2. 基板の設計ルールを JLCPCB 能力値に設定
                              3. ゾーン再充填して上書き保存
                              4. ネット別トレース幅レポートを出力
  report <drc.json>           システム python3 で実行可。DRC JSON を要約し、
                              エラーまたは未結線があれば exit 1。

JLCPCB 能力値は 2026-07 時点の公開値 (docs/tscircuit-jlcpcb-workflow.md 参照)。
発注時に capabilities ページで最新値を再確認すること。
"""
import json
import re
import sys

# JLCPCB 能力値 [mm]。(2層, 4層以上) のタプル
JLC = {
    "clearance":        (0.127, 0.09),   # 最小トレース間隔 (1oz)
    "track_width":      (0.127, 0.09),   # 最小トレース幅 (電流容量は別途レポートで判断)
    "via_diameter":     (0.40,  0.25),
    "via_drill":        (0.30,  0.15),
    "hole_clearance":   (0.20,  0.20),   # 穴-銅箔
    "hole_to_hole":     (0.20,  0.20),
    "edge_clearance":   (0.30,  0.30),   # PCBA 前提の推奨値 (素の PCB は 0.2)
    "annular":          (0.05,  0.05),
}

VIA_LAYER_RE = re.compile(
    r"\(layers (?:F\.Cu|In\d\.Cu|B\.Cu)(?: (?:F\.Cu|In\d\.Cu|B\.Cu))+\)"
)


def normalize_via_layers(path: str) -> int:
    text = open(path).read()
    text2, n = VIA_LAYER_RE.subn("(layers F.Cu B.Cu)", text)
    if n:
        open(path, "w").write(text2)
    return n


def prepare(path: str) -> None:
    n = normalize_via_layers(path)
    print(f"[prepare] via layers normalized: {n}")

    import pcbnew  # KiCad 同梱 Python でのみ import 可能

    board = pcbnew.LoadBoard(path)
    layers = board.GetCopperLayerCount()
    idx = 0 if layers <= 2 else 1
    print(f"[prepare] copper layers: {layers} -> JLCPCB {'2L' if idx == 0 else '4L+'} limits")

    mm = pcbnew.FromMM
    ds = board.GetDesignSettings()
    ds.m_MinClearance = mm(JLC["clearance"][idx])
    ds.m_TrackMinWidth = mm(JLC["track_width"][idx])
    ds.m_ViasMinSize = mm(JLC["via_diameter"][idx])
    ds.m_MinThroughDrill = mm(JLC["via_drill"][idx])
    ds.m_HoleClearance = mm(JLC["hole_clearance"][idx])
    ds.m_HoleToHoleMin = mm(JLC["hole_to_hole"][idx])
    ds.m_CopperEdgeClearance = mm(JLC["edge_clearance"][idx])
    ds.m_ViasMinAnnularWidth = mm(JLC["annular"][idx])

    # DRC はネットクラスとボード設定の厳しい方を採用するため、tscircuit が出力する
    # Default ネットクラス (clearance 0.2mm) も JLCPCB 値まで下げる
    try:
        ds.m_NetSettings.GetDefaultNetclass().SetClearance(mm(JLC["clearance"][idx]))
    except AttributeError:
        try:
            ds.m_NetSettings.m_DefaultNetClass.SetClearance(mm(JLC["clearance"][idx]))
        except AttributeError:
            print("[prepare] WARN: could not set default netclass clearance "
                  "(KiCad API differs) — clearance errors may be stricter than JLCPCB")

    filler = pcbnew.ZONE_FILLER(board)
    zones = board.Zones()
    if len(zones):
        filler.Fill(zones)
    print(f"[prepare] zones refilled: {len(zones)}")
    pcbnew.SaveBoard(path, board)

    # ネット別トレース幅レポート (自動生成の point-to-point ネットは signal に集約)
    stats = {}
    for tr in board.GetTracks():
        if tr.GetClass() != "PCB_TRACK":
            continue
        name = tr.GetNetname()
        if " to " in name or name.startswith("."):
            name = "(signal)"
        w = pcbnew.ToMM(tr.GetWidth())
        st = stats.setdefault(name, {"min": w, "max": w, "n": 0, "thin": 0})
        st["min"] = min(st["min"], w)
        st["max"] = max(st["max"], w)
        st["n"] += 1
        if w <= 0.16:
            st["thin"] += 1
    print("\n[width] net (min-max mm, segments, <=0.15mm 本数)  ※電源ネットの細線を確認する")
    for name, st in sorted(stats.items(), key=lambda kv: kv[1]["min"]):
        flag = "  <-- CHECK" if st["thin"] and name != "(signal)" else ""
        print(f"  {name:16s} {st['min']:.3f}-{st['max']:.3f}  n={st['n']:<4d} thin={st['thin']}{flag}")


def report(path: str) -> None:
    data = json.load(open(path))
    by_type = {}
    n_err = 0
    for v in data["violations"]:
        t = v["type"]
        sev = v.get("severity", "error")
        by_type.setdefault((t, sev), []).append(v)
        if sev == "error":
            n_err += 1
    unconnected = data.get("unconnected_items", [])

    print(f"[drc] errors={n_err} unconnected={len(unconnected)}")
    for (t, sev), vs in sorted(by_type.items(), key=lambda kv: (kv[0][1], -len(kv[1]))):
        if t == "lib_footprint_issues":
            continue  # tscircuit ライブラリ不在の警告。常に無害
        print(f"  {sev:7s} {t:24s} x{len(vs)}")
        for v in vs[:3]:
            items = " | ".join(i.get("description", "")[:48] for i in v.get("items", [])[:2])
            print(f"          {v['description'][:72]}  {items}")
    for u in unconnected[:10]:
        print("  UNCONNECTED:", [i.get("description", "")[:50] for i in u.get("items", [])])

    if n_err or unconnected:
        print("[drc] NG: JLCPCB 基準のエラーまたは未結線が残っている")
        sys.exit(1)
    print("[drc] OK: JLCPCB 基準のエラー 0 / 未結線 0")


def main() -> None:
    if len(sys.argv) != 3 or sys.argv[1] not in ("prepare", "report"):
        print(__doc__)
        sys.exit(2)
    {"prepare": prepare, "report": report}[sys.argv[1]](sys.argv[2])


if __name__ == "__main__":
    main()
