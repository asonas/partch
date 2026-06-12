// Partch Basic Oscillator Module - 製造版 (THT)
//
// 購入済みパーツを実装するスルーホール基板。SMD 部品なし。
// すべての素子は足を通す穴 + ハンダパッド (plated through hole) で実装する。
//
// 構成:
//   - Xiao RP2040 (ピンソケット 1x7 x2、列間 15.24mm)
//   - PCM5102A DIP化キット 秋月 AE-PCM5102A (2x10、列間 15.24mm) + 周辺回路
//   - MIDI IN (H11L1M DIP-6 + 1N4148 + 220Ω + 470Ω)
//   - MIDI THRU (TC74HC04AP DIP-14 の 2 ゲートでバッファ + 220Ω x2)
//   - 3.5mm ジャック DIP化キット 秋月 AE-PHONE-JACK-DIP x3 (垂直立て実装)
//   - RK09D117000B ポテンショメータ x4 (ADC0-3)
//   - MIDI インジケータ LED (3mm + 330Ω)
//   - I2C 拡張ヘッダ (D4/D5 は PCM5102A では未使用のため)
//
// 電源: Xiao の USB-C から。3.3V は Xiao の 3V3 ピンから全回路へ供給。
//
// ピン配置の根拠:
//   - Xiao: 2.54mm ピッチ、列間 15.24mm (Seeed フォーラム確認済み)
//   - AE-PCM5102A: docs/datasheets/AE-HSOP-HTSSOP20-dimensions.pdf (1:1 結線)
//   - ジャックキット: docs/datasheets/AE-PHONE-JACK-DIP-dimensions.pdf (R/G/G/L)
//   - RK09D: docs/datasheets/RK09K-RK09D-ALPS-datasheet.pdf (端子 2.5mm ピッチ)
//   - H11L1M: docs/datasheets/H11L1-datasheet.pdf (1=AN, 2=CAT, 3=NC, 4=VO, 5=GND, 6=VCC)
//   - PCM5102A 周辺回路: docs/datasheets/PCM5102A-datasheet.pdf Figure 33

import type { ChipProps } from "tscircuit"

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
        <silkscreentext text="USB" pcbX={0} pcbY={8.5} fontSize={1.2} />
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
        <silkscreentext text="PCM5102A pin1" pcbX={-4} pcbY={12.8} fontSize={1} />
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

// === 秋月 3.5mm ステレオミニジャック DIP化キット (1x4、垂直立て実装) ===
// キットのシルク順: R(Ring) / G(GND) / G(GND) / L(Tip)
// 1x4 ピンヘッダで本基板に垂直に立てると、ジャック開口部が基板面の真上を向く
const jackKitPinLabels = {
  pin1: "R",
  pin2: "G1",
  pin3: "G2",
  pin4: "L",
} as const

const JackKit35 = ({
  label,
  ...props
}: ChipProps<typeof jackKitPinLabels> & { label?: string }) => (
  <chip
    {...props}
    pinLabels={jackKitPinLabels}
    footprint={
      <footprint>
        {Array.from({ length: 4 }, (_, i) => (
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.8mm"
            pcbX={-3.81 + i * 2.54}
            pcbY={0}
            portHints={[`pin${i + 1}`]}
          />
        ))}
        {/* 垂直に立てたキット基板 (18mm 幅) の占有ライン */}
        <silkscreenrect pcbX={0} pcbY={0} width="18mm" height="2.5mm" />
        <silkscreentext text="R G G L" pcbX={0} pcbY={2.2} fontSize={1} />
        {/* ジャックの用途ラベル */}
        {label ? (
          <silkscreentext text={label} pcbX={0} pcbY={-2.4} fontSize={1.4} />
        ) : null}
      </footprint>
    }
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["pin1", "pin2", "pin3", "pin4"],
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

export default () => (
  <board width="59.5mm" height="95mm">
    <net name="VCC_3V3" />
    <net name="GND" />
    <net name="MIDI_RX" />
    <net name="I2S_BCK" />
    <net name="I2S_DIN" />
    <net name="I2S_LRCK" />

    {/* ===== 部品名シルク (ソケット実装する IC / ヘッダの識別用) ===== */}
    <silkscreentext text="H11L1M" pcbX={-10} pcbY={26.3} fontSize={1.4} layer="top" />
    <silkscreentext text="74HC04" pcbX={10} pcbY={17.8} fontSize={1.4} layer="top" />
    <silkscreentext text="I2C EXT" pcbX={16} pcbY={-11.6} fontSize={1.2} layer="top" />
    <silkscreentext text="3V3 SDA SCL GND" pcbX={16} pcbY={-16.2} fontSize={0.9} layer="top" />

    {/* ===== M3 マウント穴 (Eurorack 12HP 想定、四隅) ===== */}
    <hole diameter="3.2mm" pcbX={-26.5} pcbY={44} />
    <hole diameter="3.2mm" pcbX={26.5} pcbY={44} />
    <hole diameter="3.2mm" pcbX={-26.5} pcbY={-44} />
    <hole diameter="3.2mm" pcbX={26.5} pcbY={-44} />

    {/* ===== マイコン ===== */}
    <XiaoRP2040 name="U1" schX={0} schY={0} pcbX={16} pcbY={-30} pcbRotation={180} />

    {/* ===== MIDI IN ジャック (Type A: Tip=sink, Ring=source) ===== */}
    <JackKit35 name="J1" label="MIDI IN" schX={-22} schY={7} pcbX={-14} pcbY={41} />

    {/* ===== MIDI THRU ジャック ===== */}
    <JackKit35 name="J2" label="MIDI THRU" schX={-22} schY={15} pcbX={14} pcbY={41} />

    {/* ===== AUDIO OUT ジャック ===== */}
    <JackKit35 name="J3" label="AUDIO OUT" schX={26} schY={-4} pcbX={-14} pcbY={-42} />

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

    {/* ===== ADSR ポテンショメータ x4 (RK09D117000B) ===== */}
    <PotRK09 name="VR1" schX={-22} schY={-6} pcbX={-21.75} pcbY={6} pcbRotation={90} />
    <PotRK09 name="VR2" schX={-22} schY={-12} pcbX={-7.25} pcbY={6} pcbRotation={90} />
    <PotRK09 name="VR3" schX={-22} schY={-18} pcbX={7.25} pcbY={6} pcbRotation={90} />
    <PotRK09 name="VR4" schX={-22} schY={-24} pcbX={21.75} pcbY={6} pcbRotation={90} />

    {/* ===== PCM5102A DAC とその周辺回路 ===== */}
    <Pcm5102aKit name="U4" schX={13} schY={-2} pcbX={-15.5} pcbY={-14} pcbRotation={90} />

    {/* チャージポンプ用フライングキャパシタ 2.2uF (CAPP-CAPM 間) */}
    <capacitor
      name="C3"
      capacitance="2.2uF"
      footprint="radial_d5mm_p2.54mm"
      schX={7}
      schY={-7}
      pcbX={0.5}
      pcbY={-8}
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
    {/* CPVDD: 0.1uF + 10uF */}
    <capacitor
      name="C6"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={4}
      schY={3}
      pcbX={-25.5}
      pcbY={-26}
      pcbRotation={90}
    />
    <capacitor
      name="C7"
      capacitance="10uF"
      polarized
      footprint="electrolytic_d5mm_p2mm"
      schX={7}
      schY={3}
      pcbX={-25.5}
      pcbY={-32}
      pcbRotation={90}
    />
    {/* AVDD: 0.1uF + 10uF */}
    <capacitor
      name="C8"
      capacitance="100nF"
      footprint="radial_d5mm_p2.54mm"
      schX={10}
      schY={3}
      pcbX={-19.5}
      pcbY={-26}
      pcbRotation={90}
    />
    <capacitor
      name="C9"
      capacitance="10uF"
      polarized
      footprint="electrolytic_d5mm_p2mm"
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
      pcbX={-13.5}
      pcbY={-26}
      pcbRotation={90}
    />
    <capacitor
      name="C11"
      capacitance="10uF"
      polarized
      footprint="electrolytic_d5mm_p2mm"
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
    <trace from=".U2 > .CAT" to=".J1 > .L" />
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
    <trace from=".R4 > .pin2" to=".J2 > .L" />
    {/* 電流源: 3.3V -> 220Ω -> Ring */}
    <trace from="net.VCC_3V3" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to=".J2 > .R" />
    {/* THRU の Sleeve は送信側なので GND に接続 (MIDI 規格) */}
    <trace from=".J2 > .G1" to="net.GND" />
    <trace from=".J2 > .G2" to="net.GND" />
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
    <trace from=".R7 > .pin2" to=".J3 > .L" />
    <trace from=".R7 > .pin2" to=".C12 > .pin1" />
    <trace from=".C12 > .pin2" to="net.GND" />
    <trace from=".U4 > .OUTR" to=".R8 > .pin1" />
    <trace from=".R8 > .pin2" to=".J3 > .R" />
    <trace from=".R8 > .pin2" to=".C13 > .pin1" />
    <trace from=".C13 > .pin2" to="net.GND" />
    <trace from=".J3 > .G1" to="net.GND" />
    <trace from=".J3 > .G2" to="net.GND" />

    {/* --- I2C 拡張ヘッダ --- */}
    <trace from=".J4 > .V3_3" to="net.VCC_3V3" />
    <trace from=".J4 > .SDA" to=".U1 > .D4_SDA" />
    <trace from=".J4 > .SCL" to=".U1 > .D5_SCL" />
    <trace from=".J4 > .GND" to="net.GND" />
  </board>
)
