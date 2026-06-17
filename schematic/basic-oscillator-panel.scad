// Partch Basic Oscillator Module - フロントパネル 3D プリント用 (実機合わせ検証用)
//
// 用途: schematic/basic-oscillator-panel.circuit.tsx と同じ穴配置を 3D プリントし、
//       組み立て済み本体基板に合わせてジャック / USB 位置を確定するための治具兼試作パネル。
//       位置が確定したら FR4 (JLCPCB) で本発注する。
//
// 穴座標はパネル中心を原点とする (tscircuit と同じ)。FDM で前面 (+Z) を上にして印刷すると
// 刻印ラベルが正しく読める向きになる。
//
// OpenSCAD で開いて F6 (レンダリング) → File > Export > STL。

// ===== パラメータ =====
thickness      = 2.5;   // パネル厚 (FR4 は 1.6 だが 3D プリントは 2.5〜3 推奨)
hole_clearance = 0.0;   // FDM の穴が小さく出る場合に +0.2 等で全穴を広げる
engrave_labels = true;  // ラベル刻印 (重い場合は false)
label_depth    = 0.6;   // 刻印の深さ
$fn            = 48;     // 円の分割数

// ===== パネル外形 (12HP x 3U) =====
PANEL_W = 60.6;
PANEL_H = 128.5;

// ===== 穴リスト [x, y, 直径] =====
// レール固定 M3 x4
rail = [[-25.5, 61.25], [25.5, 61.25], [-25.5, -61.25], [25.5, -61.25]];
// スペーサー穴 x4 (本体基板四隅と一致)
standoff = [[-26.5, 44], [26.5, 44], [-26.5, -44], [26.5, -44]];
// ポット穴 x4 (RK09D 平軸 phi6 + カラー)
pots = [[-21.75, 6], [-7.25, 6], [7.25, 6], [21.75, 6]];
// ジャック穴 x3 (Thonkiconn PJ366ST、phi6 パネルネジ穴、ナット固定。位置確定)
jacks = [[-14, 42], [14, 42], [-14, -41]];

module drill(list, dia) {
  for (p = list)
    translate([p[0], p[1], -1])
      cylinder(h = thickness + 2, d = dia + hole_clearance);
}

module label(txt, x, y, size) {
  if (engrave_labels)
    translate([x, y, thickness - label_depth])
      linear_extrude(label_depth + 0.1)
        text(txt, size = size, halign = "center", valign = "center");
}

difference() {
  // 本体
  translate([0, 0, 0])
    linear_extrude(thickness)
      square([PANEL_W, PANEL_H], center = true);

  // --- 丸穴 ---
  drill(rail, 3.2);
  drill(standoff, 3.2);
  drill(pots, 7.0);
  drill(jacks, 6.0);
  // LED phi3.2
  drill([[27.5, 13]], 3.2);

  // --- ★ USB-C カットアウト (暫定 12x6、(16,-42) 中心) ---
  translate([16, -42, thickness / 2])
    cube([12, 6, thickness + 2], center = true);

  // --- ラベル刻印 (前面 +Z) ---
  label("PARTCH OSC", 0, 57, 4.0);
  label("12HP", 0, 52, 2.2);
  label("MIDI IN", -14, 36, 2.6);
  label("THRU", 14, 36, 2.6);
  label("1", -21.75, -2, 3.0);
  label("2", -7.25, -2, 3.0);
  label("3", 7.25, -2, 3.0);
  label("4", 21.75, -2, 3.0);
  label("OUT", -14, -36, 2.6);
  label("USB", 16, -36, 2.2);
  label("v1 verify USB opening", 0, -58, 1.8);
}
