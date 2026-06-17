// Partch PowerBase PD - フロントパネル (4HP x 3U, FR4)
//
// powerbase-pd-pcb.circuit.tsx (メインボード) とペアになる Eurorack フロントパネル。
// メインボードはこのパネルに対して「垂直」に取り付く (PowerBase PD と同構造)。
//
// === 座標系 ===
//   パネルは正面 (操作者側) から見た図。原点 = パネル中心。
//   縦 (Y) はメインボードの前縁 (基板の Y 軸) に対応する。メインボードは 72mm 高さで
//   パネル中央に来るため、メインボード上の前縁部品 (board-Y) ≒ パネル Y にマッピングされる:
//     - USB-C J1     : board-Y = +4   → パネル Y = +4   (中央やや上)
//     - PD LED D1    : board-Y = +26  → パネル Y = +26  (上部)
//   (メインボードは縦長 100mm 化。前縁 = board X=-22 がこのパネル裏に直角接合する)
//
// === パネル開口/穴 ===
//   - USB-C 開口: ケーブルプラグを通す角穴 (J1 の開口は -X = パネル向き、約3mm 奥まる)
//   - LED 穴: D1 はサイドビュー LED (XL-1606SYGC) で発光面が -X = パネル向き。
//             メインボード前縁の D1 開口に合わせて φ3.2 の覗き穴 (or 導光) を開ける。
//   - レール固定 M3 x2 (上下、3U 標準: 上下端から 3mm)
//
// === メインボードとの接合 (要・実機合わせ) ===
//   メインボード前縁をパネル裏に直角固定する。方法はいずれか:
//     (a) L 字ブラケット x2 + M3、(b) パネル裏に直角ピンヘッダ、(c) 3D プリント治具で
//         位置出ししてから FR4 確定。basic-oscillator と同じく試作パネルで嵌合確認する。
//
// 寸法根拠: docs/modules/eurorack-format.md (4HP = 20.0mm, 3U = 128.5mm, レール穴 縦 122.5mm)

const PANEL_W = 20.0
const PANEL_H = 128.5
const RAIL_Y = 122.5 / 2 // = 61.25

export default () => (
  <board width={`${PANEL_W}mm`} height={`${PANEL_H}mm`} routingDisabled>
    {/* ===== レール固定穴 (上下、M3) ===== */}
    <hole diameter="3.2mm" pcbX={0} pcbY={RAIL_Y} />
    <hole diameter="3.2mm" pcbX={0} pcbY={-RAIL_Y} />

    {/* ===== USB-C 開口 (ケーブルプラグ用、J1 board-Y=+4 に対応) ===== */}
    <cutout shape="rect" width="10mm" height="4mm" pcbX={0} pcbY={4} />

    {/* ===== PD インジケータ LED 穴 (D1 board-Y=+26、ライトパイプ想定 φ3.2) ===== */}
    <hole diameter="3.2mm" pcbX={0} pcbY={26} />

    {/* ===================== シルク (パネル表面 = 操作者側) ===================== */}
    <silkscreentext text="POWER" pcbX={0} pcbY={52} fontSize={2.2} layer="top" />
    <silkscreentext text="BASE PD" pcbX={0} pcbY={48} fontSize={2.2} layer="top" />
    <silkscreentext text="4HP" pcbX={0} pcbY={43} fontSize={1.2} layer="top" />

    {/* LED ラベル */}
    <silkscreentext text="PD OK" pcbX={0} pcbY={31} fontSize={1.2} layer="top" />

    {/* USB ラベル */}
    <silkscreentext text="USB-C PD" pcbX={0} pcbY={8} fontSize={1.2} layer="top" />
    <silkscreentext text="20V / 65W" pcbX={0} pcbY={-5} fontSize={1.1} layer="top" />

    {/* 出力レール表記 */}
    <silkscreentext text="+12V" pcbX={0} pcbY={-20} fontSize={1.4} layer="top" />
    <silkscreentext text="-12V" pcbX={0} pcbY={-26} fontSize={1.4} layer="top" />
    <silkscreentext text="+5V" pcbX={0} pcbY={-32} fontSize={1.4} layer="top" />
    <silkscreentext text="1A each" pcbX={0} pcbY={-38} fontSize={1.0} layer="top" />

    <silkscreentext text="PARTCH" pcbX={0} pcbY={-54} fontSize={1.6} layer="top" />
  </board>
)
