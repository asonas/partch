// basic-oscillator-v3-carrier ブレッドボード版
//
// DIP モジュール分割アーキテクチャ (docs/dip-module-architecture.md) 段階 1 の
// 配線リファレンス。Raspberry Pi Pico 2 (制御/PicoRuby) と Daisy Seed (DSP/libDaisy) を
// ブレッドボード上で結線する。電源はラックからではなく各モジュールの USB から取る。
//
// - リンク: I2C0(Pico GP4/GP5) <-> I2C1(Daisy pin13/12)、UART1(GP8/9) <-> USART1(pin15/14)
// - ポット: VR1-VR3 -> Pico ADC0-2 (ADC_VREF/AGND 基準)、VR4 -> Daisy pin22 (A0)
// - MIDI IN: H11L1 オプト -> Pico GP1 (UART0 RX)。THRU は 74HC04 2 段
// - AUDIO OUT: Daisy pin18/19 -> 10uF AC 結合 -> TRS ジャック
//
// ※ H11L1/74HC04 はブレッドボードでは DIP 品を使う (ここでは配線定義として SMD import を流用)。
//    手順の散文は docs/modules/basic-oscillator-v3-carrier.md を参照。

import { type ChipProps } from "@tscircuit/props"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_74HC04D } from "./imports/A_74HC04D"

const PN = {
  c100n: { jlcpcb: ["C14663"] },
  c10u: { jlcpcb: ["C15850"] },
  r1k: { jlcpcb: ["C21190"] },
} as const

// === Raspberry Pi Pico 2 (2x20 DIP、列間 17.78mm。pico-2-datasheet Fig.3/4) ===
const pico2PinLabels = {
  pin1: "GP0", pin2: ["GP1", "UART0_RX"], pin3: "GND1", pin4: "GP2", pin5: "GP3",
  pin6: ["GP4", "I2C0_SDA"], pin7: ["GP5", "I2C0_SCL"], pin8: "GND2", pin9: "GP6", pin10: "GP7",
  pin11: ["GP8", "UART1_TX"], pin12: ["GP9", "UART1_RX"], pin13: "GND3", pin14: "GP10", pin15: "GP11",
  pin16: "GP12", pin17: "GP13", pin18: "GND4", pin19: "GP14", pin20: "GP15",
  pin21: "GP16", pin22: "GP17", pin23: "GND5", pin24: "GP18", pin25: "GP19",
  pin26: "GP20", pin27: "GP21", pin28: "GND6", pin29: "GP22", pin30: "RUN",
  pin31: ["GP26", "ADC0"], pin32: ["GP27", "ADC1"], pin33: "AGND", pin34: ["GP28", "ADC2"],
  pin35: "ADC_VREF", pin36: "V3V3", pin37: "V3V3_EN", pin38: "GND7", pin39: "VSYS", pin40: "VBUS",
} as const

// === Daisy Seed (2x20 DIP、列間 15.24mm。Daisy_Seed_datasheet_v1.0.5 / Daisy_Seed_Pinout.csv) ===
const daisyPinLabels = {
  pin1: "D0", pin2: "D1", pin3: "D2", pin4: "D3", pin5: "D4",
  pin6: "D5", pin7: "D6", pin8: "D7", pin9: "D8", pin10: "D9",
  pin11: "D10", pin12: ["D11", "I2C1_SCL"], pin13: ["D12", "I2C1_SDA"],
  pin14: ["D13", "USART1_TX"], pin15: ["D14", "USART1_RX"],
  pin16: "AUDIO_IN_L", pin17: "AUDIO_IN_R", pin18: "AUDIO_OUT_L", pin19: "AUDIO_OUT_R",
  pin20: "AGND", pin21: "V3V3A", pin22: ["D15", "A0"], pin23: ["D16", "A1"], pin24: ["D17", "A2"],
  pin25: ["D18", "A3"], pin26: ["D19", "A4"], pin27: ["D20", "A5"], pin28: ["D21", "A6"],
  pin29: ["D22", "A7"], pin30: ["D23", "A8"], pin31: ["D24", "A9"], pin32: ["D25", "A10"],
  pin33: "D26", pin34: "D27", pin35: ["D28", "A11"], pin36: "D29", pin37: "D30",
  pin38: "V3V3D", pin39: "VIN", pin40: "GND",
} as const

// 2x20 モジュールソケット footprint (列内ピッチ 2.54mm、pin1 左上から下、pin21 右下から上)
const moduleSocketFootprint = (rowSpacing: number, silkLabel: string, bodyWidth: number) => (
  <footprint>
    {Array.from({ length: 20 }, (_, i) => (
      <platedhole key={`l${i}`} shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-rowSpacing / 2} pcbY={24.13 - i * 2.54} portHints={[`pin${i + 1}`]} />
    ))}
    {Array.from({ length: 20 }, (_, i) => (
      <platedhole key={`r${i}`} shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={rowSpacing / 2} pcbY={-24.13 + i * 2.54} portHints={[`pin${i + 21}`]} />
    ))}
    <silkscreenrect pcbX={0} pcbY={0} width={`${bodyWidth}mm`} height="51mm" />
    <silkscreentext text={silkLabel} pcbX={0} pcbY={0} fontSize={1.5} />
    <silkscreentext text="1" pcbX={-rowSpacing / 2 - 2} pcbY={24.13} fontSize={1} />
  </footprint>
)

const Pico2 = (props: ChipProps<typeof pico2PinLabels>) => (
  <chip
    {...props}
    pinLabels={pico2PinLabels}
    pinAttributes={{ VSYS: { requiresPower: true }, GND1: { requiresGround: true } }}
    footprint={moduleSocketFootprint(17.78, "PICO 2", 21)}
    schWidth={4}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: Array.from({ length: 20 }, (_, i) => `pin${i + 1}`) },
      rightSide: { direction: "top-to-bottom", pins: Array.from({ length: 20 }, (_, i) => `pin${40 - i}`) },
    }}
  />
)

const DaisySeed = (props: ChipProps<typeof daisyPinLabels>) => (
  <chip
    {...props}
    pinLabels={daisyPinLabels}
    pinAttributes={{ VIN: { requiresPower: true }, GND: { requiresGround: true } }}
    footprint={moduleSocketFootprint(15.24, "DAISY SEED", 18)}
    schWidth={4}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: Array.from({ length: 20 }, (_, i) => `pin${i + 1}`) },
      rightSide: { direction: "top-to-bottom", pins: Array.from({ length: 20 }, (_, i) => `pin${40 - i}`) },
    }}
  />
)

// === ALPS RK09D117000B (B10k、v2/v3 と同一 footprint) ===
const potPinLabels = {
  pin1: "CCW", pin2: "WIPER", pin3: "CW", pin4: "FRAME1", pin5: "FRAME2",
} as const

const PotRK09 = (props: ChipProps<typeof potPinLabels>) => (
  <chip
    {...props}
    pinLabels={potPinLabels}
    footprint={
      <footprint>
        <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.8mm" pcbX={-7.5} pcbY={-2.5} portHints={["pin1"]} />
        <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.8mm" pcbX={-7.5} pcbY={0} portHints={["pin2"]} />
        <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.8mm" pcbX={-7.5} pcbY={2.5} portHints={["pin3"]} />
        <platedhole shape="pill" holeWidth="1.8mm" holeHeight="2.1mm" outerWidth="2.6mm" outerHeight="2.9mm" pcbX={-0.5} pcbY={-4.4} portHints={["pin4"]} />
        <platedhole shape="pill" holeWidth="1.8mm" holeHeight="2.1mm" outerWidth="2.6mm" outerHeight="2.9mm" pcbX={-0.5} pcbY={4.4} portHints={["pin5"]} />
        <silkscreenrect pcbX={-2} pcbY={0} width="11mm" height="9.8mm" />
      </footprint>
    }
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["pin3", "pin2", "pin1"] },
      rightSide: { direction: "top-to-bottom", pins: ["pin4", "pin5"] },
    }}
  />
)

// === Thonkiconn PJ366ST (3.5mm TRS、v2/v3 と同一 footprint) ===
const jackPinLabels = { pin1: "T", pin2: "R", pin3: "S" } as const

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
        <silkscreenrect pcbX={0} pcbY={-0.75} width="9mm" height="10.5mm" />
        {label ? <silkscreentext text={label} pcbX={0} pcbY={-7.6} fontSize={1.2} /> : null}
      </footprint>
    }
    schPinArrangement={{ leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2", "pin3"] } }}
  />
)

// === 1N4148WS (v3 と同一のインライン定義を避け import があればそちらを使う) ===
import { A_1N4148WS } from "./imports/A_1N4148WS"

export default () => (
  <board width="120mm" height="115mm" layers={2}>
    <net name="GND" />
    <net name="V3V3" />
    <net name="PICO_AGND" />
    <net name="ADC_VREF" />
    <net name="DAISY_AGND" />
    <net name="V3V3A" />
    <net name="MIDI_RX" />
    <net name="LINK_SDA" />
    <net name="LINK_SCL" />
    <net name="LINK_TX" />
    <net name="LINK_RX" />
    <net name="POT1" />
    <net name="POT2" />
    <net name="POT3" />
    <net name="POT4" />
    <net name="AUDIO_L_RAW" />
    <net name="AUDIO_R_RAW" />
    <net name="AUDIO_L" />
    <net name="AUDIO_R" />

    {/* ===== モジュール本体 (電源は各自の USB から) ===== */}
    <Pico2 name="M1" pcbX={-40} pcbY={10} schX={-8} schY={0} />
    <DaisySeed name="M2" pcbX={-14} pcbY={10} schX={8} schY={0} />
    <trace from=".M1 > .GND1" to="net.GND" />
    <trace from=".M1 > .GND2" to="net.GND" />
    <trace from=".M1 > .GND7" to="net.GND" />
    <trace from=".M1 > .AGND" to="net.PICO_AGND" />
    <trace from=".M1 > .ADC_VREF" to="net.ADC_VREF" />
    <trace from=".M1 > .V3V3" to="net.V3V3" />
    <trace from=".M2 > .GND" to="net.GND" />
    <trace from=".M2 > .AGND" to="net.DAISY_AGND" />
    <trace from=".M2 > .V3V3A" to="net.V3V3A" />

    {/* ===== 制御リンク: I2C (2.2k プルアップ) + UART クロス ===== */}
    <trace from=".M1 > .I2C0_SDA" to="net.LINK_SDA" />
    <trace from=".M1 > .I2C0_SCL" to="net.LINK_SCL" />
    <trace from=".M2 > .I2C1_SDA" to="net.LINK_SDA" />
    <trace from=".M2 > .I2C1_SCL" to="net.LINK_SCL" />
    <resistor name="R5" resistance="2.2k" footprint="0603" pcbX={-27} pcbY={30} schX={0} schY={7} />
    <resistor name="R6" resistance="2.2k" footprint="0603" pcbX={-27} pcbY={33} schX={0} schY={9} />
    <trace from=".R5 > .pin1" to="net.LINK_SDA" />
    <trace from=".R5 > .pin2" to="net.V3V3" />
    <trace from=".R6 > .pin1" to="net.LINK_SCL" />
    <trace from=".R6 > .pin2" to="net.V3V3" />
    <trace from=".M1 > .UART1_TX" to="net.LINK_TX" />
    <trace from=".M1 > .UART1_RX" to="net.LINK_RX" />
    <trace from=".M2 > .USART1_RX" to="net.LINK_TX" />
    <trace from=".M2 > .USART1_TX" to="net.LINK_RX" />

    {/* ===== ポット VR1-VR3 -> Pico ADC (レシオメトリック) ===== */}
    <PotRK09 name="VR1" pcbX={25} pcbY={28} schX={-16} schY={8} />
    <PotRK09 name="VR2" pcbX={42} pcbY={28} schX={-16} schY={4} />
    <PotRK09 name="VR3" pcbX={25} pcbY={12} schX={-16} schY={0} />
    <trace from=".VR1 > .CW" to="net.ADC_VREF" />
    <trace from=".VR1 > .CCW" to="net.PICO_AGND" />
    <trace from=".VR1 > .WIPER" to="net.POT1" />
    <trace from=".M1 > .ADC0" to="net.POT1" />
    <trace from=".VR2 > .CW" to="net.ADC_VREF" />
    <trace from=".VR2 > .CCW" to="net.PICO_AGND" />
    <trace from=".VR2 > .WIPER" to="net.POT2" />
    <trace from=".M1 > .ADC1" to="net.POT2" />
    <trace from=".VR3 > .CW" to="net.ADC_VREF" />
    <trace from=".VR3 > .CCW" to="net.PICO_AGND" />
    <trace from=".VR3 > .WIPER" to="net.POT3" />
    <trace from=".M1 > .ADC2" to="net.POT3" />

    {/* ===== ポット VR4 -> Daisy A0 (3v3A/AGND 基準) ===== */}
    <PotRK09 name="VR4" pcbX={42} pcbY={12} schX={-16} schY={-4} />
    <trace from=".VR4 > .CW" to="net.V3V3A" />
    <trace from=".VR4 > .CCW" to="net.DAISY_AGND" />
    <trace from=".VR4 > .WIPER" to="net.POT4" />
    <trace from=".M2 > .A0" to="net.POT4" />

    {/* ===== MIDI IN: H11L1 オプト -> Pico GP1 ===== */}
    <Thonkiconn name="J2" label="MIDI IN" pcbX={-45} pcbY={-25} schX={-16} schY={-10} />
    <H11L1S_TA_ name="U2" pcbX={-30} pcbY={-25} schX={-9} schY={-9} />
    <resistor name="R1" resistance="220" footprint="0603" pcbX={-38} pcbY={-20} schX={-13} schY={-9} />
    <A_1N4148WS name="D3" pcbX={-38} pcbY={-30} schX={-13} schY={-12} />
    <trace from=".J2 > .R" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to=".U2 > .AN" />
    <trace from=".U2 > .CAT" to=".J2 > .T" />
    <trace from=".D3 > .K" to=".U2 > .AN" />
    <trace from=".D3 > .A" to=".U2 > .CAT" />
    <trace from=".U2 > .VCC" to="net.V3V3" />
    <trace from=".U2 > .GND" to="net.GND" />
    <capacitor name="C5" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-30} pcbY={-18} schX={-6} schY={-12} />
    <trace from=".C5 > .pin1" to=".U2 > .VCC" />
    <trace from=".C5 > .pin2" to="net.GND" />
    <resistor name="R3" resistance="470" footprint="0603" pcbX={-24} pcbY={-20} schX={-6} schY={-9} />
    <trace from=".U2 > .VO" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to="net.V3V3" />
    <trace from=".U2 > .VO" to="net.MIDI_RX" />
    <trace from=".M1 > .UART0_RX" to="net.MIDI_RX" />

    {/* ===== MIDI THRU: 74HC04 2 段 ===== */}
    <Thonkiconn name="J3" label="MIDI THRU" pcbX={-45} pcbY={-45} schX={-16} schY={-16} />
    <A_74HC04D name="U3" pcbX={-30} pcbY={-42} schX={-9} schY={-16} />
    <resistor name="R2" resistance="220" footprint="0603" pcbX={-20} pcbY={-38} schX={-13} schY={-15} />
    <resistor name="R4" resistance="220" footprint="0603" pcbX={-20} pcbY={-46} schX={-13} schY={-17} />
    <trace from=".U2 > .VO" to=".U3 > .1A" />
    <trace from=".U3 > .1Y" to=".U3 > .2A" />
    <trace from=".U3 > .2Y" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to=".J3 > .T" />
    <trace from="net.V3V3" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to=".J3 > .R" />
    <trace from=".J3 > .S" to="net.GND" />
    <trace from=".U3 > .VCC" to="net.V3V3" />
    <trace from=".U3 > .GND" to="net.GND" />
    <capacitor name="C6" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-30} pcbY={-36} schX={-6} schY={-19} />
    <trace from=".C6 > .pin1" to=".U3 > .VCC" />
    <trace from=".C6 > .pin2" to="net.GND" />
    <trace from=".U3 > .3A" to="net.GND" />
    <trace from=".U3 > .4A" to="net.GND" />
    <trace from=".U3 > .5A" to="net.GND" />
    <trace from=".U3 > .6A" to="net.GND" />

    {/* ===== AUDIO OUT: Daisy pin18/19 -> 10uF AC 結合 -> TRS ===== */}
    <Thonkiconn name="J4" label="AUDIO OUT" pcbX={10} pcbY={-40} schX={16} schY={-12} />
    <capacitor name="C7" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={0} pcbY={-25} schX={10} schY={-9} />
    <capacitor name="C8" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={0} pcbY={-30} schX={10} schY={-12} />
    <resistor name="R11" resistance="100k" footprint="0603" pcbX={8} pcbY={-25} schX={13} schY={-15} />
    <resistor name="R12" resistance="100k" footprint="0603" pcbX={8} pcbY={-30} schX={16} schY={-15} />
    <trace from=".M2 > .AUDIO_OUT_L" to="net.AUDIO_L_RAW" />
    <trace from=".M2 > .AUDIO_OUT_R" to="net.AUDIO_R_RAW" />
    <trace from=".C7 > .pin1" to="net.AUDIO_L_RAW" />
    <trace from=".C7 > .pin2" to="net.AUDIO_L" />
    <trace from=".C8 > .pin1" to="net.AUDIO_R_RAW" />
    <trace from=".C8 > .pin2" to="net.AUDIO_R" />
    <trace from=".R11 > .pin1" to="net.AUDIO_L" />
    <trace from=".R11 > .pin2" to="net.GND" />
    <trace from=".R12 > .pin1" to="net.AUDIO_R" />
    <trace from=".R12 > .pin2" to="net.GND" />
    <trace from=".J4 > .T" to="net.AUDIO_L" />
    <trace from=".J4 > .R" to="net.AUDIO_R" />
    <trace from=".J4 > .S" to="net.GND" />
  </board>
)
