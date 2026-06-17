// Partch Basic Oscillator Module - フロントパネル (12HP x 3U, FR4)
//
// `basic-oscillator-pcb.circuit.tsx` の本体基板とペアになる Eurorack フロントパネル。
// JLCPCB で本体基板と同じ注文に相乗りして発注する想定 (送料節約)。
//
// === 座標系の対応 ===
// パネルは本体基板と「同心 (中心一致)」で配置する。基板は 59.5x95mm、パネルは
// 60.6x128.5mm。基板中心 = パネル中心とすると、基板の部品座標 (pcbX, pcbY) が
// そのままパネルの穴座標になる (鏡像反転なし)。
//   理由: パネルを正面から見る向き = 基板の top 面を上から見る向き と一致する。
//   (基板の部品面 top はパネル側 = +Z を向くため。裏面実装の J5 だけは例外で
//    パネルには出てこない)。
//
// === 確実な穴 (本体基板の座標から確定) ===
//   - ポット VR1-4:  (±21.75, 6) / (±7.25, 6)   RK09D 平軸 φ6、シャフト中心=フットプリント中心
//   - LED1:          (27.5, 13)
//   - スペーサー穴:   (±26.5, ±44)  本体基板の四隅 M3 穴と一致
//   - ジャック J1-3: (-14,42)/(14,42)/(-14,-41)  Thonkiconn PJ366ST のプラグ軸 = ジャック原点。
//                    φ6 のパネルネジ穴でナット固定（ジャックがパネル固定も担う）。
//
// === 要実測の穴 (★ 暫定。3D プリントで実機合わせしてから FR4 確定) ===
//   - USB-C:         Xiao USB は「基板下端向き」かつアクセス方式が未確定
//                    (docs: Partch hardware design / USB-C パネル前面アクセス A/B/C)。
//                    (16, -42) 付近に暫定カットアウト。要確定。
//
// 寸法根拠:
//   - 12HP パネル幅 60.6mm、3U 高さ 128.5mm、レール穴 縦 122.5mm 間隔 (docs/modules/eurorack-format.md)
//   - RK09D 平軸 φ6 / 操作部 30mm / 本体 9.8mm角 (docs/datasheets/RK09K-RK09D-ALPS-datasheet.pdf 図番4)
//   - Thonkiconn PJ366ST: docs/datasheets/Jack_3.5mm_QingPu_WQP-PJ366ST_Vertical.kicad_mod (パネル穴 φ6)

// パネル外形
const PANEL_W = 60.6
const PANEL_H = 128.5

// レール固定 M3 (3U: 上下端から 3mm、縦 122.5mm 間隔)
const RAIL_Y = 122.5 / 2 // = 61.25
const RAIL_X = 25.5

export default () => (
  <board width={`${PANEL_W}mm`} height={`${PANEL_H}mm`} routingDisabled>
    {/* ===== レール固定穴 (パネル四隅、M3) ===== */}
    <hole diameter="3.2mm" pcbX={-RAIL_X} pcbY={RAIL_Y} />
    <hole diameter="3.2mm" pcbX={RAIL_X} pcbY={RAIL_Y} />
    <hole diameter="3.2mm" pcbX={-RAIL_X} pcbY={-RAIL_Y} />
    <hole diameter="3.2mm" pcbX={RAIL_X} pcbY={-RAIL_Y} />

    {/* ===== スペーサー穴 (本体基板四隅 M3 と一致、基板をパネル裏に固定) ===== */}
    <hole diameter="3.2mm" pcbX={-26.5} pcbY={44} />
    <hole diameter="3.2mm" pcbX={26.5} pcbY={44} />
    <hole diameter="3.2mm" pcbX={-26.5} pcbY={-44} />
    <hole diameter="3.2mm" pcbX={26.5} pcbY={-44} />

    {/* ===== ポット穴 (φ7 クリアランス。RK09D は平軸 φ6 + カラー、ナット固定なし) ===== */}
    <hole diameter="7mm" pcbX={-21.75} pcbY={6} />
    <hole diameter="7mm" pcbX={-7.25} pcbY={6} />
    <hole diameter="7mm" pcbX={7.25} pcbY={6} />
    <hole diameter="7mm" pcbX={21.75} pcbY={6} />

    {/* ===== LED 穴 (3mm LED 用 φ3.2。ベゼル使用なら φ6〜8 に変更) ===== */}
    <hole diameter="3.2mm" pcbX={27.5} pcbY={13} />

    {/* ===== ジャック穴 (Thonkiconn PJ366ST、φ6 パネルネジ穴、ナット固定) ===== */}
    {/* 穴座標 = ジャックのプラグ軸 = 本体基板上のジャック原点。位置確定。 */}
    <hole diameter="6mm" pcbX={-14} pcbY={42} />
    <hole diameter="6mm" pcbX={14} pcbY={42} />
    <hole diameter="6mm" pcbX={-14} pcbY={-41} />

    {/* ===== ★ USB-C 開口 (暫定カットアウト 12x6、要確定) ===== */}
    <cutout shape="rect" width="12mm" height="6mm" pcbX={16} pcbY={-42} />

    {/* ===================== シルク (パネル表面 = 操作者側) ===================== */}
    {/* タイトル */}
    <silkscreentext text="PARTCH OSC" pcbX={0} pcbY={57} fontSize={2.2} layer="top" />
    <silkscreentext text="12HP" pcbX={0} pcbY={53} fontSize={1.2} layer="top" />

    {/* MIDI ジャックラベル */}
    <silkscreentext text="MIDI IN" pcbX={-14} pcbY={36} fontSize={1.4} layer="top" />
    <silkscreentext text="THRU" pcbX={14} pcbY={36} fontSize={1.4} layer="top" />

    {/* ポットラベル (アサインはプログラムで自由。ここでは番号) */}
    <silkscreentext text="1" pcbX={-21.75} pcbY={-2} fontSize={1.6} layer="top" />
    <silkscreentext text="2" pcbX={-7.25} pcbY={-2} fontSize={1.6} layer="top" />
    <silkscreentext text="3" pcbX={7.25} pcbY={-2} fontSize={1.6} layer="top" />
    <silkscreentext text="4" pcbX={21.75} pcbY={-2} fontSize={1.6} layer="top" />

    {/* 出力 / USB ラベル */}
    <silkscreentext text="OUT" pcbX={-14} pcbY={-36} fontSize={1.4} layer="top" />
    <silkscreentext text="USB" pcbX={16} pcbY={-36} fontSize={1.2} layer="top" />

    {/* 暫定であることの注意書き (USB 開口のみ要確定) */}
    <silkscreentext text="v1: verify USB opening" pcbX={0} pcbY={-58} fontSize={1} layer="top" />
  </board>
)
