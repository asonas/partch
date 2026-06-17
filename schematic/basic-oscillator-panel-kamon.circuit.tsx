// Partch Basic Oscillator Module - フロントパネル 家紋版 (12HP x 3U, FR4)
//
// `basic-oscillator-panel.circuit.tsx` の意匠違い。パネル下部中央に家紋
// 「丸に下がり藤 (Maru ni Sagari Fuji)」を top シルクに入れる。
//
// === 家紋シルクについて (重要) ===
// 家紋は「塗りつぶしのシルエット」で表現したいが、tscircuit のシルクは
// 任意形状の塗りつぶしを表現できない (塗れるのは円/矩形のみ、path は輪郭線だけ)。
// そのため家紋はこの .tsx には含めず、Gerber 出力後に gerbolyze で top シルクへ
// 焼き込む。再現手順は schematic/scripts/build-kamon-panel.sh を参照。
//   - 素材: schematic/assets/maru-ni-sagari-fuji.svg
//   - 出典: Wikimedia Commons "Maru ni Sagari Fuji (No background and black
//           color drawing).svg" (CC BY-SA 4.0)
//   - 配置: パネル下部中央 (0, -53)、直径約 14mm
// この .tsx 自体は素の panel から「暫定ノート」を除いただけ (家紋と重なるため)。
//
// 座標系・寸法根拠は basic-oscillator-panel.circuit.tsx と同一。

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

    {/* パネル下部中央 (0, -53) に家紋「丸に下がり藤」を gerbolyze で焼き込む。
        ここには何も置かない (焼き込み領域を空けておく)。 */}
  </board>
)
