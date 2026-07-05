#!/usr/bin/env python3
"""JLCPCB 実基準での基板検証ヘルパー。verify_board.sh から呼ばれる。

サブコマンド:
  prepare <board.kicad_pcb>   KiCad 同梱 Python (pcbnew) で実行する。
                              1. tscircuit エクスポートのビア layers を through-via に正規化
                                 (tscircuit >=0.0.1923 は接続層列挙で出力し KiCad が読めない)
                              2. 基板の設計ルールを JLCPCB 能力値に設定
                              3. ゾーン再充填して上書き保存
                              4. ネット別トレース幅レポートを出力
  fix <board.kicad_pcb> <drc.json>
                              KiCad 同梱 Python で実行する。hole_clearance 違反に関与する
                              ビアのドリルを 0.15mm (JLCPCB 最小) まで縮小する。銅形状は
                              不変でアニュラーが増えるだけなので安全側の修正。tscircuit
                              autorouter のビア穴-銅箔マージン (~0.19mm) が JLCPCB の
                              0.2mm にわずかに届かない問題への決定的な後処理。
  widen <board.kicad_pcb> <net1,net2,...>
                              KiCad 同梱 Python で実行する。指定ネットの細いトレース
                              (< 0.5mm) を一括で 0.5mm に広げる (greedy widen)。広げすぎて
                              violation が出た区間は fix が 0.15mm へ自動で戻す
                              (violation-driven neck)。電源ネットの電流容量確保用。
  report <drc.json>           システム python3 で実行可。DRC JSON を要約し、
                              エラーまたは未結線があれば exit 1。

JLCPCB 能力値は 2026-07 時点の公開値 (docs/tscircuit-jlcpcb-workflow.md 参照)。
発注時に capabilities ページで最新値を再確認すること。
"""
import json
import re
import sys

# JLCPCB 能力値 [mm]。(2層, 4層以上) のタプル。
# 出典: jlcpcb.com/capabilities/pcb-capabilities (2026-07-05 確認)
#   trace/space: 1-2層 0.10/0.10、多層 0.09/0.09 (1oz)
#   via: 全層 ドリル 0.15 / 径 0.25 (推奨ドリル 0.2)
#   via hole-to-track 0.2 / NPTH-to-track 0.2 / PTH-to-track 0.28 (推奨 0.35)
#   ※ KiCad の hole_clearance は穴種を区別しないため 0.2 で設定する。
#     PTH 近傍 0.2-0.28 の指摘は出ないので、PTH 密集部は目視確認する
JLC = {
    "clearance":        (0.10, 0.09),    # 最小トレース間隔 (1oz)
    "track_width":      (0.10, 0.09),    # 最小トレース幅 (電流容量は別途レポートで判断)
    "via_diameter":     (0.25, 0.25),
    "via_drill":        (0.15, 0.15),
    "hole_clearance":   (0.20, 0.20),    # via/NPTH-銅箔
    "hole_to_hole":     (0.20, 0.20),
    "edge_clearance":   (0.30, 0.30),    # PCBA 前提の推奨値 (素の PCB は 0.2)
    "annular":          (0.05, 0.05),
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


def _net_from_desc(desc):
    m = re.search(r"\[([^\]]+)\]", desc)
    return m.group(1) if m else None


def _find_segment(board, pos_mm, layer_hint=None, net_hint=None):
    """DRC item の座標に載っているトレースセグメントを探す。"""
    import pcbnew

    best, best_score = None, 10.03
    px, py = pos_mm
    for tr in board.GetTracks():
        if tr.GetClass() != "PCB_TRACK":
            continue
        if layer_hint and tr.GetLayerName() != layer_hint:
            continue
        if net_hint and tr.GetNetname() != net_hint:
            continue
        s, e = tr.GetStart(), tr.GetEnd()
        sx, sy = pcbnew.ToMM(s.x), pcbnew.ToMM(s.y)
        ex, ey = pcbnew.ToMM(e.x), pcbnew.ToMM(e.y)
        dx, dy = ex - sx, ey - sy
        ll = dx * dx + dy * dy
        if ll == 0:
            continue
        t = max(0.0, min(1.0, ((px - sx) * dx + (py - sy) * dy) / ll))
        qx, qy = sx + t * dx, sy + t * dy
        d = ((px - qx) ** 2 + (py - qy) ** 2) ** 0.5
        # DRC の座標は銅のエッジを指すことがある。銅の内側 (d <= w/2) なら中心線距離 d で
        # 比較する (太い線が過剰に優先されないように)。外側なら縁からの距離で比較する
        w2 = pcbnew.ToMM(tr.GetWidth()) / 2
        score = d if d <= w2 + 0.03 else 10 + (d - w2)
        if score < best_score:
            best, best_score = tr, score
    return best


def _layer_from_desc(desc):
    m = re.search(r"(F\.Cu|B\.Cu|In\d\.Cu)", desc)
    return m.group(1) if m else None


# widen で広げたトレースの識別子 (この幅のトレースは fix が違反時に 0.15mm へ戻してよい)
WIDEN_W = 0.5


def widen(board_path: str, nets_csv: str) -> None:
    import pcbnew

    nets = set(nets_csv.split(","))
    board = pcbnew.LoadBoard(board_path)
    mm = pcbnew.FromMM
    n = 0
    for tr in board.GetTracks():
        if tr.GetClass() != "PCB_TRACK":
            continue
        # 極短のコーナー継ぎセグメントは広げるとブロブ化して隣とショートするため除外
        if tr.GetLength() < mm(0.4):
            continue
        if tr.GetNetname() in nets and tr.GetWidth() < mm(WIDEN_W):
            tr.SetWidth(mm(WIDEN_W))
            n += 1
    zones = board.Zones()
    if len(zones):
        pcbnew.ZONE_FILLER(board).Fill(zones)
    pcbnew.SaveBoard(board_path, board)
    print(f"[widen] {nets_csv}: {n} segments -> {WIDEN_W}mm")


def fix(board_path: str, drc_path: str) -> None:
    """DRC JSON を読み、決定的な後処理で違反を修正する。銅の接続トポロジは変えない。

    1. hole_clearance に関与するビア -> ドリルを 0.15mm に縮小 (アニュラー増、安全側)
    2. 幅広トレース (>=0.3mm) とパッドの clearance 違反 -> 該当セグメントを局所ネックダウン
    3. トレースとビアの近接 (clearance / 残存 hole_clearance) -> セグメントを分割して
       ビアの反対側へ微小迂回 (via dodge)
    4. 単一パッドネット (未使用ピンのダミーネット) の SMD パッドとの clearance 違反 ->
       パッド自体を必要ぶん縮小 (未使用なので電気的影響なし)
    """
    import pcbnew

    data = json.load(open(drc_path))
    board = pcbnew.LoadBoard(board_path)
    mm = pcbnew.FromMM
    shrunk = necked = dodged = pads_shrunk = 0

    # ネットごとのパッド数 (単一パッドネット = 未使用ピンのダミーネット判定用)
    pads_per_net = {}
    all_pads = []
    for fp in board.GetFootprints():
        for pad in fp.Pads():
            all_pads.append(pad)
            code = pad.GetNetCode()
            if code > 0:
                pads_per_net[code] = pads_per_net.get(code, 0) + 1

    def _find_pad(pos_mm):
        px, py = pos_mm
        for pad in all_pads:
            p = pad.GetPosition()
            if abs(pcbnew.ToMM(p.x) - px) < 0.05 and abs(pcbnew.ToMM(p.y) - py) < 0.05:
                return pad
        return None

    def _point_clear(x, y, layernames, netcode, radius):
        """(x,y) を中心に radius [mm] 内へ他ネットの銅 (トレース/ビア/パッド) が
        ないか確認する。移動系の修正が新たなショートを作らないためのガード。"""
        for tr2 in board.GetTracks():
            if tr2.GetNetCode() == netcode:
                continue
            if tr2.GetClass() == "PCB_TRACK":
                if tr2.GetLayerName() not in layernames:
                    continue
                s2, e2 = tr2.GetStart(), tr2.GetEnd()
                sx2, sy2 = pcbnew.ToMM(s2.x), pcbnew.ToMM(s2.y)
                ex2, ey2 = pcbnew.ToMM(e2.x), pcbnew.ToMM(e2.y)
                dx2, dy2 = ex2 - sx2, ey2 - sy2
                ll2 = dx2 * dx2 + dy2 * dy2
                if ll2 == 0:
                    continue
                t2 = max(0.0, min(1.0, ((x - sx2) * dx2 + (y - sy2) * dy2) / ll2))
                d2 = ((x - (sx2 + t2 * dx2)) ** 2 + (y - (sy2 + t2 * dy2)) ** 2) ** 0.5
                if d2 < radius + pcbnew.ToMM(tr2.GetWidth()) / 2:
                    return False
            elif tr2.GetClass() == "PCB_VIA":
                p2 = tr2.GetPosition()
                d2 = ((x - pcbnew.ToMM(p2.x)) ** 2 + (y - pcbnew.ToMM(p2.y)) ** 2) ** 0.5
                if d2 < radius + pcbnew.ToMM(tr2.GetWidth()) / 2:
                    return False
        for pad in all_pads:
            if pad.GetNetCode() == netcode and netcode > 0:
                continue
            p2 = pad.GetPosition()
            sz = pad.GetSize()
            pr = max(pcbnew.ToMM(sz.x), pcbnew.ToMM(sz.y)) / 2
            d2 = ((x - pcbnew.ToMM(p2.x)) ** 2 + (y - pcbnew.ToMM(p2.y)) ** 2) ** 0.5
            if d2 < radius + pr:
                return False
        return True

    def actual_mm(v):
        m = re.search(r"現状 ([\d.]+) mm|actual ([\d.]+) mm", v["description"])
        return float(m.group(1) or m.group(2)) if m else None

    # --- 1. ビアのドリル縮小 ---
    via_targets = []
    for v in data["violations"]:
        if v["type"] in ("hole_clearance", "hole_to_hole"):
            for item in v.get("items", []):
                if item.get("description", "").startswith(("ビア", "Via", "via")):
                    via_targets.append((item["pos"]["x"], item["pos"]["y"]))
    all_vias = [tr for tr in board.GetTracks() if tr.GetClass() == "PCB_VIA"]

    def _find_via(x, y, tol=0.05):
        for via_ in all_vias:
            p = via_.GetPosition()
            if abs(pcbnew.ToMM(p.x) - x) < tol and abs(pcbnew.ToMM(p.y) - y) < tol:
                return via_
        return None

    for tx, ty in via_targets:
        via = _find_via(tx, ty)
        if via and via.GetDrill() > mm(0.15):
            via.SetDrill(mm(0.15))
            shrunk += 1

    # --- 2/3. トレース側の修正 ---
    for v in data["violations"]:
        if v["type"] not in ("clearance", "hole_clearance", "shorting_items",
                             "solder_mask_bridge"):
            continue
        gap = actual_mm(v) or 0.0
        items = v.get("items", [])
        trace_item = next((i for i in items if i["description"].startswith(("配線", "Track"))), None)

        # 0. widen で広げたトレースが違反に関与している場合は元の 0.15mm へ戻す
        reverted = False
        for ti in items:
            if not ti["description"].startswith(("配線", "Track")):
                continue
            wseg = _find_segment(board, (ti["pos"]["x"], ti["pos"]["y"]),
                                 _layer_from_desc(ti["description"]),
                                 _net_from_desc(ti["description"]))
            if wseg is not None and abs(pcbnew.ToMM(wseg.GetWidth()) - WIDEN_W) < 1e-6:
                wseg.SetWidth(mm(0.15))
                necked += 1
                reverted = True
        if reverted:
            continue
        if v["type"] in ("shorting_items", "solder_mask_bridge"):
            continue  # widen 由来以外のショートは自動修正しない (要手動確認)
        if gap == 0.0:
            continue
        via_item = next((i for i in items if i["description"].startswith(("ビア", "Via"))), None)
        pad_item = next((i for i in items if "パッド" in i["description"] or "Pad" in i["description"]), None)
        if not trace_item:
            continue
        seg = _find_segment(board, (trace_item["pos"]["x"], trace_item["pos"]["y"]),
                            _layer_from_desc(trace_item["description"]))
        if seg is None:
            continue

        if via_item and v["type"] == "clearance" or (via_item and v["type"] == "hole_clearance" and gap >= 0.15):
            # 3. via dodge: セグメントをビアの反対側へ迂回させる
            vx, vy = via_item["pos"]["x"], via_item["pos"]["y"]
            # DRC 座標がコーナー継ぎの短セグメントを指すことがある。ビアへの垂線の足が
            # セグメント区間内に入る同ネット・同レイヤのセグメントを優先して選び直す
            best2, best_d2 = None, 0.6
            for tr3 in board.GetTracks():
                if tr3.GetClass() != "PCB_TRACK":
                    continue
                if tr3.GetNetCode() != seg.GetNetCode() or tr3.GetLayer() != seg.GetLayer():
                    continue
                s3, e3 = tr3.GetStart(), tr3.GetEnd()
                sx3, sy3 = pcbnew.ToMM(s3.x), pcbnew.ToMM(s3.y)
                ex3, ey3 = pcbnew.ToMM(e3.x), pcbnew.ToMM(e3.y)
                dx3, dy3 = ex3 - sx3, ey3 - sy3
                ll3 = (dx3 * dx3 + dy3 * dy3) ** 0.5
                if ll3 < 0.6:
                    continue
                t3 = ((vx - sx3) * dx3 + (vy - sy3) * dy3) / (ll3 * ll3)
                if not (0.0 < t3 < 1.0):
                    continue
                d3 = abs((vx - sx3) * (-dy3 / ll3) + (vy - sy3) * (dx3 / ll3))
                if d3 < best_d2:
                    best2, best_d2 = tr3, d3
            if best2 is not None:
                seg = best2
            s, e = seg.GetStart(), seg.GetEnd()
            sx, sy = pcbnew.ToMM(s.x), pcbnew.ToMM(s.y)
            ex, ey = pcbnew.ToMM(e.x), pcbnew.ToMM(e.y)
            dx, dy = ex - sx, ey - sy
            ll = (dx * dx + dy * dy) ** 0.5
            ux, uy = dx / ll, dy / ll
            t = ((vx - sx) * ux + (vy - sy) * uy)
            fx, fy = sx + t * ux, sy + t * uy  # ビアからの垂線の足
            nx, ny = fx - vx, fy - vy
            nl = (nx * nx + ny * ny) ** 0.5
            if nl < 1e-3:
                continue
            nx, ny = nx / nl, ny / nl  # ビアから離れる向き
            target = 0.2 if v["type"] == "hole_clearance" else 0.12
            shift = (target - gap) + 0.05
            if ll < 1.2:
                # 5. セグメントが短く迂回できない -> ビア側を接続セグメントごと移動
                via = _find_via(vx, vy)
                if via is None:
                    continue
                new_x, new_y = vx - nx * shift, vy - ny * shift
                via_r = pcbnew.ToMM(via.GetWidth()) / 2
                if not _point_clear(new_x, new_y, ("F.Cu", "B.Cu"),
                                    via.GetNetCode(), via_r + 0.13):
                    continue  # 移動先に他ネットの銅がある
                old = pcbnew.VECTOR2I(via.GetPosition().x, via.GetPosition().y)
                new = pcbnew.VECTOR2I(old.x - mm(nx * shift), old.y - mm(ny * shift))
                via.SetPosition(new)
                for t2_ in board.GetTracks():
                    if t2_.GetClass() != "PCB_TRACK":
                        continue
                    if t2_.GetStart() == old:
                        t2_.SetStart(new)
                    if t2_.GetEnd() == old:
                        t2_.SetEnd(new)
                dodged += 1
                continue
            segw = pcbnew.ToMM(seg.GetWidth())
            # 迂回先が塞がっている場合、シフト量と迂回区間長を段階的に縮めて再試行する
            min_shift = max(0.02, 0.11 - gap)  # 最低でも間隔 0.11mm は確保
            ok = False
            for half in (0.55, 0.4, 0.3):  # 迂回区間の半長
                t1, t2 = max(0.05, t - half), min(ll - 0.05, t + half)
                for factor in (1.0, 0.75, 0.5):
                    cand = shift * factor
                    if cand < min_shift:
                        break
                    if all(
                        _point_clear(sx + tt * ux + nx * cand, sy + tt * uy + ny * cand,
                                     (seg.GetLayerName(),), seg.GetNetCode(), segw / 2 + 0.13)
                        for tt in (t1, (t1 + t2) / 2, t2)
                    ):
                        shift, ok = cand, True
                        break
                if ok:
                    break
            if not ok:
                continue  # 迂回先に他ネットの銅がある
            p1 = pcbnew.VECTOR2I(mm(sx + t1 * ux), mm(sy + t1 * uy))
            p2 = pcbnew.VECTOR2I(mm(sx + t2 * ux), mm(sy + t2 * uy))
            m1 = pcbnew.VECTOR2I(mm(sx + t1 * ux + nx * shift), mm(sy + t1 * uy + ny * shift))
            m2 = pcbnew.VECTOR2I(mm(sx + t2 * ux + nx * shift), mm(sy + t2 * uy + ny * shift))
            pts = [pcbnew.VECTOR2I(mm(sx), mm(sy)), p1, m1, m2, p2,
                   pcbnew.VECTOR2I(mm(ex), mm(ey))]
            layer, width, net = seg.GetLayer(), seg.GetWidth(), seg.GetNetCode()
            board.Remove(seg)
            for a, b in zip(pts, pts[1:]):
                nt = pcbnew.PCB_TRACK(board)
                nt.SetStart(a)
                nt.SetEnd(b)
                nt.SetLayer(layer)
                nt.SetWidth(width)
                nt.SetNetCode(net)
                board.Add(nt)
            dodged += 1
        elif pad_item and v["type"] == "clearance" and seg.GetWidth() >= mm(0.3):
            # 2. ネックダウン: 幅を必要ぶんだけ絞る (最小 0.15mm)
            need = (0.12 - gap) * 2
            new_w = max(mm(0.15), seg.GetWidth() - mm(need))
            if new_w < seg.GetWidth():
                seg.SetWidth(int(new_w))
                necked += 1
        elif pad_item and v["type"] == "clearance" and gap < 0.12:
            # 4. 単一パッドネットのパッド縮小
            pad = _find_pad((pad_item["pos"]["x"], pad_item["pos"]["y"]))
            if pad and pads_per_net.get(pad.GetNetCode(), 99) == 1:
                delta = mm(2 * (0.12 - gap))
                size = pad.GetSize()
                new_x = max(mm(0.15), size.x - delta)
                new_y = max(mm(0.15), size.y - delta)
                if new_x < size.x or new_y < size.y:
                    pad.SetSize(pcbnew.VECTOR2I(int(new_x), int(new_y)))
                    pads_shrunk += 1

    # ビア移動や迂回で古いゾーン充填との見かけの違反が出るため再充填してから保存
    zones = board.Zones()
    if len(zones):
        pcbnew.ZONE_FILLER(board).Fill(zones)
    pcbnew.SaveBoard(board_path, board)
    print(f"[fix] via drills shrunk: {shrunk}, traces necked: {necked}, "
          f"via dodges: {dodged}, nc-pads shrunk: {pads_shrunk}")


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
    if sys.argv[1:2] == ["prepare"] and len(sys.argv) == 3:
        prepare(sys.argv[2])
    elif sys.argv[1:2] == ["widen"] and len(sys.argv) == 4:
        widen(sys.argv[2], sys.argv[3])
    elif sys.argv[1:2] == ["fix"] and len(sys.argv) == 4:
        fix(sys.argv[2], sys.argv[3])
    elif sys.argv[1:2] == ["report"] and len(sys.argv) == 3:
        report(sys.argv[2])
    else:
        print(__doc__)
        sys.exit(2)


if __name__ == "__main__":
    main()
