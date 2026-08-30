// Partch Basic Oscillator Module - 製造版 (THT) v1.1
//
// 購入済みパーツを実装するスルーホール基板。SMD 部品なし。
// すべての素子は足を通す穴 + ハンダパッド (plated through hole) で実装する。
//
// === v1.1 変更点 (v1 実機の組み立て調査を反映。回路・配線は v1 と同一) ===
//   - シルク文字を全体的に拡大 (最低 1.2mm、主要ラベル 1.5mm)。
//     v1 実機で 0.9mm 前後の文字が潰れて読めなかったため。
//   - 電解コン C7/C9/C11/C14/C15 に refdes と「+」極性シルクを追加。
//     v1 ではカスタムフットプリントが refdes/+ を出さず、実機で位置・極性が不明だった。
//     5 個とも 10uF・有極性で互換。「+」は全部 -Y(基板下=USB/AUDIO OUT 側) 向き。
//   - 電解コンは高さがパネルと干渉するため裏面(bottom)実装想定 → 裏面にも「+」を出す。
//
// 構成:
//   - Xiao RP2040 (ピンソケット 1x7 x2、列間 15.24mm)
//   - PCM5102A DIP化キット 秋月 AE-PCM5102A (2x10、列間 15.24mm) + 周辺回路
//   - MIDI IN (H11L1M DIP-6 + 1N4148 + 220Ω + 470Ω)
//   - MIDI THRU (TC74HC04AP DIP-14 の 2 ゲートでバッファ + 220Ω x2)
//   - 3.5mm ステレオ TRS ジャック Thonkiconn PJ366ST x3 (縦型・パネルネジ付き)
//   - RK09D117000B ポテンショメータ x4 (ADC0-3)
//   - MIDI インジケータ LED (3mm + 330Ω)
//   - I2C 拡張ヘッダ (D4/D5 は PCM5102A では未使用のため)
//
// 電源: Xiao の USB-C から。3.3V は Xiao の 3V3 ピンから全回路へ供給。
//
// ピン配置の根拠:
//   - Xiao: 2.54mm ピッチ、列間 15.24mm (Seeed フォーラム確認済み)
//   - AE-PCM5102A: docs/datasheets/AE-HSOP-HTSSOP20-dimensions.pdf (1:1 結線)
//   - ジャック: docs/datasheets/Jack_3.5mm_QingPu_WQP-PJ366ST_Vertical.kicad_mod (T/R/S)
//   - RK09D: docs/datasheets/RK09K-RK09D-ALPS-datasheet.pdf (端子 2.5mm ピッチ)
//   - H11L1M: docs/datasheets/H11L1-datasheet.pdf (1=AN, 2=CAT, 3=NC, 4=VO, 5=GND, 6=VCC)
//   - PCM5102A 周辺回路: docs/datasheets/PCM5102A-datasheet.pdf Figure 33
//
// Eurorack 電源 (docs/modules/eurorack-format.md):
//   10ピン IDC (+12V) -> 1N4148 逆挿し保護 -> AMS1117-5.0 -> +5V -> Xiao V5 ピン
//   Xiao は VBUS と 5V ピンの間にダイオードがあるため USB と同時接続しても安全
//   (外部 5.0V > VBUS-Vf となり AMS1117 側が優先供給される)。-12V は未使用。

import type { ChipProps } from "tscircuit"
import { AMS1117_5_0 } from "./imports/AMS1117_5_0"

// === Xiao RP2040 ソケット (USB を上に見て pin1=D0 が左上、反時計回り) ===
const xiaoPinLabels = {
  pin1: "D0_A0",
  pin2: "D1_A1",
  pin3: "D2_A2",
  pin4: "D3_A3",
  pin5: "D4_SDA",
  pin6: "D5_SCL",
  pin7: "D6_I2S_DIN",
  pin8: "D7_UART_RX",
  pin9: "D8_I2S_BCK",
  pin10: "D9_LED",
  pin11: "D10_I2S_LRCK",
  pin12: "V3_3",
  pin13: "GND",
  pin14: "V5",
} as const

const XiaoRP2040 = (props: ChipProps<typeof xiaoPinLabels>) => (
  <chip
    {...props}
    pinLabels={xiaoPinLabels}
    footprint={
      <footprint>
        {/* 左列 D0-D6 (上から下)、右列 D7-5V (下から上)。USB は +Y 側 */}
        {Array.from({ length: 7 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={-7.62}
            pcbY={7.62 - i * 2.54}
            portHints={[`pin${i + 1}`]}
          />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={7.62}
            pcbY={-7.62 + i * 2.54}
            portHints={[`pin${i + 8}`]}
          />
        ))}
        {/* 外形 17.8 x 21mm、USB コネクタ側を示すシルク */}
        <silkscreenrect pcbX={0} pcbY={0} width="17.8mm" height="21mm" />
        <silkscreentext text="USB" pcbX={0} pcbY={8.5} fontSize={2.1} />
      </footprint>
    }
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["pin1", "pin2", "pin3", "pin4", "pin5", "pin6", "pin7"],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: ["pin14", "pin13", "pin12", "pin11", "pin10", "pin9", "pin8"],
      },
    }}
  />
)

// === AE-PCM5102A (PCM5102A TSSOP-20 を AE-HTSSOP20 変換基板に実装、1:1 結線) ===
const pcm5102aPinLabels = {
  pin1: "CPVDD",
  pin2: "CAPP",
  pin3: "CPGND",
  pin4: "CAPM",
  pin5: "VNEG",
  pin6: "OUTL",
  pin7: "OUTR",
  pin8: "AVDD",
  pin9: "AGND",
  pin10: "DEMP",
  pin11: "FLT",
  pin12: "SCK",
  pin13: "BCK",
  pin14: "DIN",
  pin15: "LRCK",
  pin16: "FMT",
  pin17: "XSMT",
  pin18: "LDOO",
  pin19: "DGND",
  pin20: "DVDD",
} as const

const Pcm5102aKit = (props: ChipProps<typeof pcm5102aPinLabels>) => (
  <chip
    {...props}
    pinLabels={pcm5102aPinLabels}
    footprint={
      <footprint>
        {/* 2列 x 10 ピン、ピッチ 2.54mm、列間 15.24mm。pin1 が左上、反時計回り */}
        {Array.from({ length: 10 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={-7.62}
            pcbY={11.43 - i * 2.54}
            portHints={[`pin${i + 1}`]}
          />
        ))}
        {Array.from({ length: 10 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={7.62}
            pcbY={-11.43 + i * 2.54}
            portHints={[`pin${i + 11}`]}
          />
        ))}
        {/* キット基板外形 17.5 x 25.5mm */}
        <silkscreenrect pcbX={0} pcbY={0} width="17.5mm" height="25.5mm" />
        {/* pin1 マーカー: pin1 穴の真横に「1」テキスト。pin1 はローカル (-7.62, 11.43) = 左上。
            ドット (silkscreencircle) は使わない: オフセット付き circle は KiCad
            エクスポータが footprint 回転を二重適用して約 20mm ずれる (text は正常)。
            部品名ラベルは「1」と重ならないよう短縮 */}
        <silkscreentext text="1" pcbX={-7.62} pcbY={13.2} fontSize={1.5} />
        <silkscreentext text="PCM5102A" pcbX={-2.5} pcbY={11.5} fontSize={1.5} />
      </footprint>
    }
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: [
          "pin1", "pin2", "pin3", "pin4", "pin5",
          "pin13", "pin14", "pin15",
        ],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: [
          "pin20", "pin19", "pin18", "pin17", "pin16",
          "pin12", "pin11", "pin10", "pin9", "pin8", "pin7", "pin6",
        ],
      },
    }}
  />
)

// === Thonkiconn PJ366ST (3.5mm ステレオ TRS、縦型・パネルネジ付き) ===
// Eurorack 標準ジャック。本体が基板に寝て載り、ネジ付きブッシングがパネルを貫通
// してナットで固定する（横方向の抜き挿し力をパネルが受ける）。
// フットプリントは clacktronics AudioJacks (KiCad) の WQP-PJ366ST_Vertical より。
//   パッドは全て中心線 x=0 上: T(Tip) y=-4.92 / R(Ring) y=+3.38 / S(Sleeve) y=+6.48
//   原点(0,0) = プラグ挿入軸 = パネル穴位置 (φ6)。スロット穴 1.6x0.6。
//   参照: docs/datasheets/Jack_3.5mm_QingPu_WQP-PJ366ST_Vertical.kicad_mod
const jackPinLabels = {
  pin1: "T",
  pin2: "R",
  pin3: "S",
} as const

const Thonkiconn = ({
  label,
  ...props
}: ChipProps<typeof jackPinLabels> & { label?: string }) => (
  <chip
    {...props}
    pinLabels={jackPinLabels}
    footprint={
      <footprint>
        <platedhole shape="pill" holeWidth="1.6mm" holeHeight="0.7mm" outerWidth="2.6mm" outerHeight="2.6mm" pcbX={0} pcbY={-4.92} portHints={["pin1"]} />
        <platedhole shape="pill" holeWidth="1.6mm" holeHeight="0.7mm" outerWidth="2.6mm" outerHeight="2.6mm" pcbX={0} pcbY={3.38} portHints={["pin2"]} />
        <platedhole shape="pill" holeWidth="1.6mm" holeHeight="0.7mm" outerWidth="3.1mm" outerHeight="2.1mm" pcbX={0} pcbY={6.48} portHints={["pin3"]} />
        {/* 本体外形 9 x 10.5mm (body y -6..4.5) とプラグ径マーカー */}
        <silkscreenrect pcbX={0} pcbY={-0.75} width="9mm" height="10.5mm" />
        <silkscreencircle pcbX={0} pcbY={0} radius="1.8mm" />
        {label ? (
          <silkscreentext text={label} pcbX={0} pcbY={-8.2} fontSize={1.8} />
        ) : null}
      </footprint>
    }
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["pin1", "pin2", "pin3"],
      },
    }}
  />
)

// === ALPS RK09D117000B (垂直取付、端子 2.5mm ピッチ一直線、スナップイン足) ===
// シャフト中心を原点に配置。pin1/pin3 が抵抗体両端、pin2 がワイパー。
// pin4/pin5 は取付金具 (フレーム) で GND に落とす。
const potPinLabels = {
  pin1: "CCW",
  pin2: "WIPER",
  pin3: "CW",
  pin4: "FRAME1",
  pin5: "FRAME2",
} as const

const PotRK09 = (props: ChipProps<typeof potPinLabels>) => (
  <chip
    {...props}
    pinLabels={potPinLabels}
    footprint={
      <footprint>
        <platedhole
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.8mm"
          pcbX={-7.5}
          pcbY={-2.5}
          portHints={["pin1"]}
        />
        <platedhole
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.8mm"
          pcbX={-7.5}
          pcbY={0}
          portHints={["pin2"]}
        />
        <platedhole
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.8mm"
          pcbX={-7.5}
          pcbY={2.5}
          portHints={["pin3"]}
        />
        {/* スナップイン足: 長穴 2.1 x 1.8mm、端子列から 7.0mm、足間 8.8mm */}
        <platedhole
          shape="pill"
          holeWidth="1.8mm"
          holeHeight="2.1mm"
          outerWidth="2.6mm"
          outerHeight="2.9mm"
          pcbX={-0.5}
          pcbY={-4.4}
          portHints={["pin4"]}
        />
        <platedhole
          shape="pill"
          holeWidth="1.8mm"
          holeHeight="2.1mm"
          outerWidth="2.6mm"
          outerHeight="2.9mm"
          pcbX={-0.5}
          pcbY={4.4}
          portHints={["pin5"]}
        />
        {/* 本体外形 11 x 9.8mm (シャフト中心基準) */}
        <silkscreenrect pcbX={-2} pcbY={0} width="11mm" height="9.8mm" />
      </footprint>
    }
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["pin3", "pin2", "pin1"],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: ["pin4", "pin5"],
      },
    }}
  />
)

// === 10uF 電解コンデンサ (ルビコン PX、径 5mm、リードピッチ 2mm) のフットプリント ===
// 標準の electrolytic_d5mm_p2mm はパッド外径 2mm でパッド同士が接触するため、
// 穴 0.8mm / パッド 1.5mm (ギャップ 0.5mm) のカスタム定義を使う。pin1 = +
//
// v1.1: refdes と「+」を表裏両面に大きく描く。
//   - v1 ではカスタムフットプリントが refdes/+ を出さず、実機で位置・極性が不明だった。
//   - 電解コンは高さがパネルと干渉するため裏面(bottom)実装想定 → 裏面からも極性が見える。
//   - pin1(+) はローカル -X。配置 pcbRotation=90 で基板 -Y (下=USB/AUDIO OUT 側) に来る。
//     「+」を pin1 側に置くと、実機でも「+ は下の穴」で統一される。
//   - 表面の refdes は末尾に空白を付けて部品名と不一致にする。tscircuit の KiCad
//     エクスポータは部品名と完全一致するテキストを fp_text reference で出力し、
//     KiCad は footprint あたり reference を 1 つしか保持しないため、一致させると
//     表裏どちらかが脱落する (v1.1 初版で表面が消えた)。裏面は一致のままにして
//     reference 枠を使う。
//   - fontSize は KiCad 変換で 2/3 になる。1.5 -> 実寸 1.0mm、2.1 -> 実寸 1.4mm。
const ecapFootprint = (refLabel: string) => (
  <footprint>
    <platedhole
      shape="circle"
      holeDiameter="0.8mm"
      outerDiameter="1.5mm"
      pcbX={-1}
      pcbY={0}
      portHints={["pin1"]}
    />
    <platedhole
      shape="circle"
      holeDiameter="0.8mm"
      outerDiameter="1.5mm"
      pcbX={1}
      pcbY={0}
      portHints={["pin2"]}
    />
    {/* 本体外形 (両面) */}
    <silkscreencircle pcbX={0} pcbY={0} radius="2.5mm" layer="top" />
    <silkscreencircle pcbX={0} pcbY={0} radius="2.5mm" layer="bottom" />
    {/* 「+」= pin1 側 (ローカル -X)。大きく、両面に */}
    <silkscreentext text="+" pcbX={-3.6} pcbY={0} fontSize={2.1} layer="top" />
    <silkscreentext text="+" pcbX={-3.6} pcbY={0} fontSize={2.1} layer="bottom" />
    {/* refdes = 反対側 (pin2/- 側)。両面に。表面のみ末尾空白 (理由は上のコメント) */}
    <silkscreentext text={`${refLabel} `} pcbX={4.2} pcbY={0} fontSize={1.5} layer="top" />
    <silkscreentext text={refLabel} pcbX={4.2} pcbY={0} fontSize={1.5} layer="bottom" />
  </footprint>
)

// === Eurorack 電源ヘッダ (10ピン IDC、2x5、2.54mm ピッチ) ===
// pin1/2 = -12V (赤ストライプ側、未使用)、pin3-8 = GND、pin9/10 = +12V
// 奇数ピンが下段 (pin1 左下)、偶数ピンが上段
const idcPinLabels = {
  pin1: "M12V_A",
  pin2: "M12V_B",
  pin3: "GND_A",
  pin4: "GND_B",
  pin5: "GND_C",
  pin6: "GND_D",
  pin7: "GND_E",
  pin8: "GND_F",
  pin9: "P12V_A",
  pin10: "P12V_B",
} as const

const EurorackPowerHeader = (props: ChipProps<typeof idcPinLabels>) => (
  <chip
    {...props}
    pinLabels={idcPinLabels}
    pinAttributes={{
      P12V_A: { providesPower: true },
    }}
    footprint={
      <footprint>
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={-5.08 + i * 2.54}
            pcbY={-1.27}
            portHints={[`pin${i * 2 + 1}`]}
          />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={-5.08 + i * 2.54}
            pcbY={1.27}
            portHints={[`pin${i * 2 + 2}`]}
          />
        ))}
        {/* シュラウド付きボックスヘッダの外形 20.3 x 8.9mm */}
        <silkscreenrect pcbX={0} pcbY={0} width="20.3mm" height="8.9mm" />
        {/* pin1 マーカーと極性表示 (赤ストライプ = -12V 側) */}
        <silkscreentext text="1" pcbX={-6.8} pcbY={-1.27} fontSize={1.6} />
        <silkscreentext text="-12V" pcbX={-5.08} pcbY={-6.4} fontSize={1.8} />
        <silkscreentext text="+12V" pcbX={5.08} pcbY={-6.4} fontSize={1.8} />
      </footprint>
    }
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["pin9", "pin10", "pin1", "pin2"],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: ["pin3", "pin4", "pin5", "pin6", "pin7", "pin8"],
      },
    }}
  />
)

// 標準フットプリントが自動生成する refdes は既定値だと読めないため、
// KiCad 変換後に約 1.2mm となる 1.8mm を基板全体の下限にする。
export default () => (
  <board
    width="59.5mm"
    height="95mm"
    autorouterEffortLevel="5x"
    minViaHoleDiameter="0.2mm"
    minViaPadDiameter="0.45mm"
    pcbSx={{ "& silkscreentext": { fontSize: 1.8 } }}
  >
    <net name="VCC_3V3" />
    <net name="GND" />
    <net name="MIDI_RX" />
    <net name="I2S_BCK" />
    <net name="I2S_DIN" />
    <net name="I2S_LRCK" />
    <net name="VCC_5V" />
    <net name="VCC_12V" />
    <net name="REG_VIN" />

    {/* ===== 部品名シルク (ソケット実装する IC / ヘッダの識別用) =====
        fontSize は KiCad 変換で 2/3 に縮む。実寸目標: 部品名 1.3mm、ピン名 1.0mm */}
    <silkscreentext text="H11L1M" pcbX={-10} pcbY={26.3} fontSize={2.0} layer="top" />
    {/* U5 の自動 refdes (床上げ後 1.0mm) と重ならないよう右に寄せる */}
    <silkscreentext text="74HC04" pcbX={11.5} pcbY={17.8} fontSize={2.0} layer="top" />
    {/* J4 の自動 refdes (床上げ後 1.0mm) が y=-11.46 に来るため、重ならない位置に置く */}
    <silkscreentext text="I2C EXT" pcbX={16} pcbY={-9.6} fontSize={1.8} layer="top" />
    <silkscreentext text="3V3 SDA SCL GND" pcbX={16} pcbY={-16.2} fontSize={1.5} layer="top" />

    {/* ===== 実装面の指示シルク (表面=パネル側、裏面=バスボード側) =====
        操作系・全回路は表面に実装。電源 IDC (J5) のみ裏面 (バスボード側) に実装する。
        詳細は docs/modules/basic-oscillator.md「部品の実装面（表面 / 裏面）」を参照。 */}
    {/* グローバルな凡例は MIDI ジャック間の上端 (空きスペース) に置く。
        下端右は Xiao の USB シルクと干渉するため避ける。
        J1 の縦書き MIDI IN ラベルが x=-5.8 に来るため、中心を x=+4.5 に寄せて回避 */}
    <silkscreentext text="OSC v1.1" pcbX={4.5} pcbY={46} fontSize={2.1} layer="top" />
    <silkscreentext text="PARTS=TOP" pcbX={4.5} pcbY={43.6} fontSize={1.8} layer="top" />
    <silkscreentext text="J5,CAP=BOTTOM" pcbX={4.5} pcbY={41.3} fontSize={1.8} layer="top" />
    {/* J5 のすぐ近くにも裏面実装の注意を出す */}
    <silkscreentext text="-> MOUNT ON BOTTOM" pcbX={-17.5} pcbY={24.5} fontSize={1.6} layer="top" />

    {/* ===== M3 マウント穴 (Eurorack 12HP 想定、四隅) ===== */}
    <hole diameter="3.2mm" pcbX={-26.5} pcbY={44} />
    <hole diameter="3.2mm" pcbX={26.5} pcbY={44} />
    <hole diameter="3.2mm" pcbX={-26.5} pcbY={-44} />
    <hole diameter="3.2mm" pcbX={26.5} pcbY={-44} />

    {/* ===== マイコン ===== */}
    <XiaoRP2040 name="U1" schX={0} schY={0} pcbX={16} pcbY={-30} pcbRotation={180} />

    {/* ===== MIDI IN ジャック (Type A: Tip=sink, Ring=source) ===== */}
    <Thonkiconn name="J1" label="MIDI IN" schX={-22} schY={7} pcbX={-14} pcbY={42} pcbRotation={90} />

    {/* ===== MIDI THRU ジャック ===== */}
    <Thonkiconn name="J2" label="MIDI THRU" schX={-22} schY={15} pcbX={14} pcbY={42} pcbRotation={90} />

    {/* ===== AUDIO OUT ジャック ===== */}
    <Thonkiconn name="J3" label="AUDIO OUT" schX={26} schY={-4} pcbX={-14} pcbY={-41} pcbRotation={90} />

    {/* ===== MIDI 入力回路 ===== */}
    {/* R1: MIDI 電流制限 220Ω */}
    <resistor
      name="R1"
      resistance="220"
      footprint="axial_p10.16mm"
      schX={-16}
      schY={6}
      pcbX={-25}
      pcbY={33}
      pcbRotation={90}
    />
    {/* D1: 1N4148 逆電圧保護 (H11L1 LED に逆並列) */}
    <diode
      name="D1"
      footprint="axial_p7.62mm"
      schX={-13}
      schY={9}
      schRotation={90}
      pcbX={-19}
      pcbY={33}
      pcbRotation={90}
    />
    {/* K = 1N4148 の帯があるカソード側。回転後は基板上側の穴になる。 */}
    <silkscreentext text="K" pcbX={-21} pcbY={37} fontSize={1.8} layer="top" />
    {/* U2: H11L1M オプトカプラ (DIP-6) */}
    <chip
      name="U2"
      footprint="dip6"
      pinLabels={{
        pin1: "AN",
        pin2: "CAT",
        pin3: "NC",
        pin4: "VO",
        pin5: "GND",
        pin6: "VCC",
      }}
      pinAttributes={{
        VCC: { requiresPower: true },
        GND: { requiresGround: true },
      }}
      schX={-9}
      schY={7}
      pcbX={-10}
      pcbY={31}
      schPinArrangement={{
        leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2", "pin3"] },
        rightSide: { direction: "top-to-bottom", pins: ["pin6", "pin4", "pin5"] },
      }}
    />
    {/* C1: H11L1M パスコン 0.1uF */}
    <capacitor
      name="C1"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={-9}
      schY={11}
      pcbX={-1}
      pcbY={31}
      pcbRotation={90}
    />
    {/* R2: H11L1M 出力プルアップ 470Ω */}
    <resistor
      name="R2"
      resistance="470"
      footprint="axial_p10.16mm"
      schX={-5}
      schY={10}
      schRotation={90}
      pcbX={3.5}
      pcbY={31}
      pcbRotation={90}
    />

    {/* ===== MIDI THRU 回路 (74HC04 の 2 ゲート直列 = 非反転バッファ) ===== */}
    <chip
      name="U3"
      footprint="dip14"
      pinLabels={{
        pin1: "A1",
        pin2: "Y1",
        pin3: "A2",
        pin4: "Y2",
        pin5: "A3",
        pin6: "Y3",
        pin7: "GND",
        pin8: "Y4",
        pin9: "A4",
        pin10: "Y5",
        pin11: "A5",
        pin12: "Y6",
        pin13: "A6",
        pin14: "VCC",
      }}
      pinAttributes={{
        VCC: { requiresPower: true },
        GND: { requiresGround: true },
      }}
      schX={-9}
      schY={16}
      pcbX={10}
      pcbY={28}
      schPinArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: ["pin1", "pin3", "pin5", "pin9", "pin11", "pin13"],
        },
        rightSide: {
          direction: "top-to-bottom",
          pins: ["pin14", "pin2", "pin4", "pin6", "pin8", "pin10", "pin12", "pin7"],
        },
      }}
    />
    {/* C2: 74HC04 パスコン 0.1uF */}
    <capacitor
      name="C2"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={-9}
      schY={21}
      pcbX={18.5}
      pcbY={28}
      pcbRotation={90}
    />
    {/* R3: THRU 電流源 220Ω (3.3V -> Ring) */}
    <resistor
      name="R3"
      resistance="220"
      footprint="axial_p10.16mm"
      schX={-16}
      schY={14}
      pcbX={24}
      pcbY={33}
      pcbRotation={90}
    />
    {/* R4: THRU ドライブ 220Ω (ゲート出力 -> Tip) */}
    <resistor
      name="R4"
      resistance="220"
      footprint="axial_p10.16mm"
      schX={-16}
      schY={17}
      pcbX={27.5}
      pcbY={33}
      pcbRotation={90}
    />

    {/* ===== MIDI インジケータ LED ===== */}
    <resistor
      name="R5"
      resistance="330"
      footprint="axial_p10.16mm"
      schX={8}
      schY={8}
      pcbX={22}
      pcbY={17}
    />
    <led
      name="LED1"
      color="green"
      footprint="radial_d3mm_p2.54mm"
      schX={12}
      schY={8}
      schRotation={90}
      pcbX={27.5}
      pcbY={13}
      pcbRotation={90}
    />

    {/* ===== Eurorack 電源回路 (MIDI IN とポットの間の余白) ===== */}
    {/* J5: 10ピン IDC ヘッダ。-12V 側 (pin1/2) が基板左端向き */}
    <EurorackPowerHeader name="J5" schX={-22} schY={26} pcbX={-17.5} pcbY={18.5} />
    {/* D2: 1N4148 逆挿し保護 (+12V ライン直列。電圧降下 ~0.7V、消費 100mA 以下なので許容) */}
    <diode
      name="D2"
      footprint="axial_p7.62mm"
      schX={-15}
      schY={25}
      pcbX={-6}
      pcbY={18.5}
      pcbRotation={90}
    />
    {/* K = 1N4148 の帯があるカソード側。回転後は基板上側の穴になる。 */}
    <silkscreentext text="K" pcbX={-8} pcbY={22.5} fontSize={1.8} layer="top" />
    {/* U5: AMS1117-5.0 (SOT-223)。pin1=GND, pin2=VOUT, pin3=VIN, TAB=VOUT */}
    <AMS1117_5_0 name="U5" schX={-10} schY={26} pcbX={5} pcbY={14.5} />
    {/* C14: 12V 入力側 10uF */}
    <capacitor
      name="C14"
      capacitance="10uF"
      polarized
      footprint={ecapFootprint("C14")}
      schX={-15}
      schY={28}
      pcbX={-1.5}
      pcbY={24}
      pcbRotation={90}
    />
    {/* C15: 5V 出力側 10uF (Xiao V5 ピン近く) */}
    <capacitor
      name="C15"
      capacitance="10uF"
      polarized
      footprint={ecapFootprint("C15")}
      schX={-6}
      schY={28}
      pcbX={7.5}
      pcbY={-16}
      pcbRotation={90}
    />

    {/* ===== ADSR ポテンショメータ x4 (RK09D117000B) ===== */}
    <PotRK09 name="VR1" schX={-22} schY={-6} pcbX={-21.75} pcbY={6} pcbRotation={90} />
    <PotRK09 name="VR2" schX={-22} schY={-12} pcbX={-7.25} pcbY={6} pcbRotation={90} />
    <PotRK09 name="VR3" schX={-22} schY={-18} pcbX={7.25} pcbY={6} pcbRotation={90} />
    <PotRK09 name="VR4" schX={-22} schY={-24} pcbX={21.75} pcbY={6} pcbRotation={90} />

    {/* ===== PCM5102A DAC とその周辺回路 ===== */}
    <Pcm5102aKit name="U4" schX={13} schY={-2} pcbX={-15.5} pcbY={-14} pcbRotation={-90} />

    {/* チャージポンプ用フライングキャパシタ 2.2uF (CAPP-CAPM 間)。
        CPVDD 隣接スペースを C6 に空けるため右へ退避 (旧 0.5,-8 → 3.5,-9) */}
    <capacitor
      name="C3"
      capacitance="2.2uF"
      footprint="radial_d5mm_p2.54mm"
      schX={7}
      schY={-7}
      pcbX={3.5}
      pcbY={-9}
      pcbRotation={90}
    />
    {/* VNEG デカップリング 2.2uF */}
    <capacitor
      name="C4"
      capacitance="2.2uF"
      footprint="radial_d5mm_p2.54mm"
      schX={10}
      schY={-7}
      pcbX={0.5}
      pcbY={-14}
      pcbRotation={90}
    />
    {/* LDOO デカップリング 0.1uF */}
    <capacitor
      name="C5"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={19}
      schY={-8}
      pcbX={0.5}
      pcbY={-20}
      pcbRotation={90}
    />
    {/* CPVDD: 0.1uF + 10uF。0.1uF (C6) は CPVDD ピン (-4.07,-6.38) 直近の右上空きへ配置し、
        autorouter が短いトレースでピンに届くようにする (旧位置 -25.5,-26 では届かず未配線になった) */}
    <capacitor
      name="C6"
      capacitance="100nF"
      footprint="radial_d4mm_p2.54mm"
      schX={4}
      schY={3}
      pcbX={-0.4}
      pcbY={-4}
      pcbRotation={0}
    />
    <capacitor
      name="C7"
      capacitance="10uF"
      polarized
      footprint={ecapFootprint("C7")}
      schX={7}
      schY={3}
      pcbX={-25.5}
      pcbY={-32}
      pcbRotation={90}
    />
    {/* AVDD: 0.1uF + 10uF。0.1uF (C8) は AVDD ピン (-21.85,-6.38) 直上の空きへ配置し、
        autorouter が短いトレースでピンに届くようにする (旧位置 -19.5,-26 では届かず未配線になった) */}
    <capacitor
      name="C8"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={10}
      schY={3}
      pcbX={-21.85}
      pcbY={-4}
      pcbRotation={0}
    />
    <capacitor
      name="C9"
      capacitance="10uF"
      polarized
      footprint={ecapFootprint("C9")}
      schX={13}
      schY={3}
      pcbX={-19.5}
      pcbY={-32}
      pcbRotation={90}
    />
    {/* DVDD: 0.1uF + 10uF */}
    <capacitor
      name="C10"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={16}
      schY={3}
      pcbX={-6}
      pcbY={-26}
      pcbRotation={90}
    />
    <capacitor
      name="C11"
      capacitance="10uF"
      polarized
      footprint={ecapFootprint("C11")}
      schX={19}
      schY={3}
      pcbX={-13.5}
      pcbY={-32}
      pcbRotation={90}
    />
    {/* XSMT プルアップ 470Ω (3.3V でミュート解除) */}
    <resistor
      name="R6"
      resistance="470"
      footprint="axial_p10.16mm"
      schX={16}
      schY={-8}
      schRotation={90}
      pcbX={4.5}
      pcbY={-26}
      pcbRotation={90}
    />

    {/* ===== ライン出力 RC フィルタ (470Ω 直列 + 2.2nF、C は後付け可) ===== */}
    <resistor
      name="R7"
      resistance="470"
      footprint="axial_p10.16mm"
      schX={20}
      schY={-3}
      pcbX={-23}
      pcbY={-36.3}
    />
    <resistor
      name="R8"
      resistance="470"
      footprint="axial_p10.16mm"
      schX={20}
      schY={-5}
      pcbX={-23}
      pcbY={-38.7}
    />
    <capacitor
      name="C12"
      capacitance="2.2nF"
      footprint="radial_d5mm_p2.54mm"
      schX={23}
      schY={-8}
      schRotation={90}
      pcbX={-5}
      pcbY={-36}
      pcbRotation={90}
    />
    <capacitor
      name="C13"
      capacitance="2.2nF"
      footprint="radial_d5mm_p2.54mm"
      schX={25}
      schY={-8}
      schRotation={90}
      pcbX={1}
      pcbY={-36}
      pcbRotation={90}
    />

    {/* ===== I2C 拡張ヘッダ (PCM5102A では D4/D5 未使用のため将来用) ===== */}
    <chip
      name="J4"
      footprint="pinrow4"
      pinLabels={{
        pin1: "V3_3",
        pin2: "SDA",
        pin3: "SCL",
        pin4: "GND",
      }}
      schX={8}
      schY={13}
      pcbX={16}
      pcbY={-14}
      schPinArrangement={{
        leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2", "pin3", "pin4"] },
      }}
    />

    {/* ===================== 配線 ===================== */}

    {/* --- 電源 --- */}
    <trace from=".U1 > .V3_3" to="net.VCC_3V3" />
    <trace from=".U1 > .GND" to="net.GND" />

    {/* --- MIDI IN: Ring(source) -> 220Ω -> H11L1 アノード --- */}
    <trace from=".J1 > .R" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to=".U2 > .AN" />
    {/* H11L1 カソード -> Tip(sink) */}
    <trace from=".U2 > .CAT" to=".J1 > .T" />
    {/* D1 は LED と逆並列: カソードをアノード側ノードへ */}
    <trace from=".D1 > .cathode" to=".R1 > .pin2" />
    <trace from=".D1 > .anode" to=".U2 > .CAT" />
    {/* MIDI IN の Sleeve はグラウンドループ防止のため非接続 (MIDI 規格) */}

    {/* --- H11L1 出力側 --- */}
    <trace from=".U2 > .VCC" to="net.VCC_3V3" />
    <trace from=".U2 > .GND" to="net.GND" />
    <trace from=".C1 > .pin1" to=".U2 > .VCC" />
    <trace from=".C1 > .pin2" to="net.GND" />
    <trace from=".U2 > .VO" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.VCC_3V3" />
    <trace from=".U2 > .VO" to="net.MIDI_RX" />
    <trace from="net.MIDI_RX" to=".U1 > .D7_UART_RX" />

    {/* --- MIDI THRU: VO -> ゲート x2 (非反転) -> 220Ω -> Tip --- */}
    <trace from=".U2 > .VO" to=".U3 > .A1" />
    <trace from=".U3 > .Y1" to=".U3 > .A2" />
    <trace from=".U3 > .Y2" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to=".J2 > .T" />
    {/* 電流源: 3.3V -> 220Ω -> Ring */}
    <trace from="net.VCC_3V3" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to=".J2 > .R" />
    {/* THRU の Sleeve は送信側なので GND に接続 (MIDI 規格) */}
    <trace from=".J2 > .S" to="net.GND" />
    {/* 74HC04 電源と未使用入力の処理 */}
    <trace from=".U3 > .VCC" to="net.VCC_3V3" />
    <trace from=".U3 > .GND" to="net.GND" />
    <trace from=".C2 > .pin1" to=".U3 > .VCC" />
    <trace from=".C2 > .pin2" to="net.GND" />
    <trace from=".U3 > .A3" to="net.GND" />
    <trace from=".U3 > .A4" to="net.GND" />
    <trace from=".U3 > .A5" to="net.GND" />
    <trace from=".U3 > .A6" to="net.GND" />

    {/* --- MIDI インジケータ LED: D9 -> 330Ω -> LED -> GND --- */}
    <trace from=".U1 > .D9_LED" to=".R5 > .pin1" />
    <trace from=".R5 > .pin2" to=".LED1 > .anode" />
    <trace from=".LED1 > .cathode" to="net.GND" />

    {/* --- ポテンショメータ: 3.3V / ADC / GND --- */}
    <trace from=".VR1 > .CW" to="net.VCC_3V3" />
    <trace from=".VR1 > .CCW" to="net.GND" />
    <trace from=".VR1 > .WIPER" to=".U1 > .D0_A0" />
    <trace from=".VR1 > .FRAME1" to="net.GND" />
    <trace from=".VR1 > .FRAME2" to="net.GND" />
    <trace from=".VR2 > .CW" to="net.VCC_3V3" />
    <trace from=".VR2 > .CCW" to="net.GND" />
    <trace from=".VR2 > .WIPER" to=".U1 > .D1_A1" />
    <trace from=".VR2 > .FRAME1" to="net.GND" />
    <trace from=".VR2 > .FRAME2" to="net.GND" />
    <trace from=".VR3 > .CW" to="net.VCC_3V3" />
    <trace from=".VR3 > .CCW" to="net.GND" />
    <trace from=".VR3 > .WIPER" to=".U1 > .D2_A2" />
    <trace from=".VR3 > .FRAME1" to="net.GND" />
    <trace from=".VR3 > .FRAME2" to="net.GND" />
    <trace from=".VR4 > .CW" to="net.VCC_3V3" />
    <trace from=".VR4 > .CCW" to="net.GND" />
    <trace from=".VR4 > .WIPER" to=".U1 > .D3_A3" />
    <trace from=".VR4 > .FRAME1" to="net.GND" />
    <trace from=".VR4 > .FRAME2" to="net.GND" />

    {/* --- I2S バス --- */}
    <trace from=".U1 > .D6_I2S_DIN" to="net.I2S_DIN" />
    <trace from="net.I2S_DIN" to=".U4 > .DIN" />
    <trace from=".U1 > .D8_I2S_BCK" to="net.I2S_BCK" />
    <trace from="net.I2S_BCK" to=".U4 > .BCK" />
    <trace from=".U1 > .D10_I2S_LRCK" to="net.I2S_LRCK" />
    <trace from="net.I2S_LRCK" to=".U4 > .LRCK" />

    {/* --- PCM5102A 電源・チャージポンプ --- */}
    <trace from=".U4 > .CPVDD" to="net.VCC_3V3" />
    <trace from=".U4 > .AVDD" to="net.VCC_3V3" />
    <trace from=".U4 > .DVDD" to="net.VCC_3V3" />
    <trace from=".U4 > .CPGND" to="net.GND" />
    <trace from=".U4 > .AGND" to="net.GND" />
    <trace from=".U4 > .DGND" to="net.GND" />
    <trace from=".C3 > .pin1" to=".U4 > .CAPP" />
    <trace from=".C3 > .pin2" to=".U4 > .CAPM" />
    <trace from=".C4 > .pin1" to=".U4 > .VNEG" />
    <trace from=".C4 > .pin2" to="net.GND" />
    <trace from=".C5 > .pin1" to=".U4 > .LDOO" />
    <trace from=".C5 > .pin2" to="net.GND" />
    <trace from=".C6 > .pin1" to=".U4 > .CPVDD" />
    <trace from=".C6 > .pin2" to="net.GND" />
    <trace from=".C7 > .pos" to="net.VCC_3V3" />
    <trace from=".C7 > .neg" to="net.GND" />
    <trace from=".C8 > .pin1" to=".U4 > .AVDD" />
    <trace from=".C8 > .pin2" to="net.GND" />
    <trace from=".C9 > .pos" to="net.VCC_3V3" />
    <trace from=".C9 > .neg" to="net.GND" />
    <trace from=".C10 > .pin1" to=".U4 > .DVDD" />
    <trace from=".C10 > .pin2" to="net.GND" />
    <trace from=".C11 > .pos" to="net.VCC_3V3" />
    <trace from=".C11 > .neg" to="net.GND" />

    {/* --- PCM5102A 制御ピン (ハードウェア制御モード) --- */}
    {/* SCK=GND で BCK PLL モード、FMT=L で I2S、FLT=L 標準フィルタ、DEMP=L */}
    <trace from=".U4 > .SCK" to="net.GND" />
    <trace from=".U4 > .FMT" to="net.GND" />
    <trace from=".U4 > .FLT" to="net.GND" />
    <trace from=".U4 > .DEMP" to="net.GND" />
    {/* XSMT: 470Ω プルアップでミュート解除 */}
    <trace from=".U4 > .XSMT" to=".R6 > .pin1" />
    <trace from=".R6 > .pin2" to="net.VCC_3V3" />

    {/* --- ライン出力 -> AUDIO OUT ジャック --- */}
    <trace from=".U4 > .OUTL" to=".R7 > .pin1" />
    <trace from=".R7 > .pin2" to=".J3 > .T" />
    <trace from=".R7 > .pin2" to=".C12 > .pin1" />
    <trace from=".C12 > .pin2" to="net.GND" />
    <trace from=".U4 > .OUTR" to=".R8 > .pin1" />
    <trace from=".R8 > .pin2" to=".J3 > .R" />
    <trace from=".R8 > .pin2" to=".C13 > .pin1" />
    <trace from=".C13 > .pin2" to="net.GND" />
    <trace from=".J3 > .S" to="net.GND" />

    {/* --- I2C 拡張ヘッダ --- */}
    <trace from=".J4 > .V3_3" to="net.VCC_3V3" />
    <trace from=".J4 > .SDA" to=".U1 > .D4_SDA" />
    <trace from=".J4 > .SCL" to=".U1 > .D5_SCL" />
    <trace from=".J4 > .GND" to="net.GND" />

    {/* --- Eurorack 電源: +12V -> D2 -> AMS1117-5.0 -> +5V -> Xiao V5 --- */}
    <trace from=".J5 > .P12V_A" to="net.VCC_12V" />
    <trace from=".J5 > .P12V_B" to="net.VCC_12V" />
    <trace from=".J5 > .GND_A" to="net.GND" />
    <trace from=".J5 > .GND_B" to="net.GND" />
    <trace from=".J5 > .GND_C" to="net.GND" />
    <trace from=".J5 > .GND_D" to="net.GND" />
    <trace from=".J5 > .GND_E" to="net.GND" />
    <trace from=".J5 > .GND_F" to="net.GND" />
    {/* -12V (pin1/2) は未使用のため非接続 */}
    <trace from=".D2 > .anode" to="net.VCC_12V" />
    <trace from=".D2 > .cathode" to="net.REG_VIN" />
    <trace from=".C14 > .pos" to="net.REG_VIN" />
    <trace from=".C14 > .neg" to="net.GND" />
    <trace from=".U5 > .VIN" to="net.REG_VIN" />
    <trace from=".U5 > .pin1" to="net.GND" />
    <trace from=".U5 > .pin2" to="net.VCC_5V" />
    <trace from=".U5 > .TAB" to="net.VCC_5V" />
    <trace from=".C15 > .pos" to="net.VCC_5V" />
    <trace from=".C15 > .neg" to="net.GND" />
    <trace from=".U1 > .V5" to="net.VCC_5V" />
  </board>
)
