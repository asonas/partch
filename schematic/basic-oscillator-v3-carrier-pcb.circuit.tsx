// basic-oscillator-v3-carrier 製造版 (10HP)
//
// DIP モジュール分割アーキテクチャ (docs/dip-module-architecture.md) 段階 1:
// Raspberry Pi Pico 2 (制御/PicoRuby) + Daisy Seed (DSP/libDaisy) を 2.54mm
// ピンソケットに挿す Eurorack キャリア基板。自作 fine-pitch IC はゼロ。
//
// - 10HP: パネル 50.5mm / 基板 49 x 105mm、2 層 (キャリアは THT + 粗 SMD のみ)
// - 前面 (top): ポット x4 (2x2)、ジャック x3 (下端横列)
// - 背面 (bottom): モジュールソケット x2、IDC 電源、TPS5430 buck、SMD 一式
//   (SMD を背面片側に集約し JLCPCB Economic PCBA で実装可能な構成)
// - 電源: +12V → B5819W 逆接保護 → TPS5430 buck (PowerBase 実績回路) → +5V
//   +5V → Daisy VIN 直結 / → B5819W → Pico VSYS (USB と OR)。3.3V は Pico の 3V3 出力
// - 仕様と根拠: docs/modules/basic-oscillator-v3-carrier.md
//
// 寸法の一次ソース:
//   Pico 2:     docs/datasheets/pico-2-datasheet.pdf Fig.3 (列間 17.78mm / 51x21mm)
//   Daisy Seed: docs/datasheets/Daisy_Seed_datasheet_v1.0.5.pdf Landing Pattern
//               (列間 15.24mm / 51x18mm)、Daisy_Seed_Pinout.csv

import { type ChipProps } from "@tscircuit/props"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_74HC04D } from "./imports/A_74HC04D"
import { A_1N4148WS } from "./imports/A_1N4148WS"
import { B5819W } from "./imports/B5819W"
import { TPS5430DDAR } from "./imports/TPS5430DDAR"
import { SWPA6045S220MT } from "./imports/SWPA6045S220MT"

const PN = {
  c100n: { jlcpcb: ["C14663"] },
  c10n: { jlcpcb: ["C57112"] },
  c100p: { jlcpcb: ["C14858"] },
  c10u0805: { jlcpcb: ["C15850"] },
  c10u1210: { jlcpcb: ["C77102"] },
  c22u1210: { jlcpcb: ["C52306"] },
  r30k9: { jlcpcb: ["C2930090"] },
  r10k: { jlcpcb: ["C25804"] },
  ledGreen: { jlcpcb: ["C84257"] },
} as const

// === Raspberry Pi Pico 2 ソケット (2x20、列間 17.78mm) ===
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

// === Daisy Seed ソケット (2x20、列間 15.24mm) ===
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

// 2x20 モジュールソケット footprint (pin1 左上から下へ、pin21 右下から上へ。USB は上端側)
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
    <silkscreentext text="USB" pcbX={0} pcbY={24} fontSize={1} />
  </footprint>
)

const Pico2Socket = (props: ChipProps<typeof pico2PinLabels>) => (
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

const DaisySeedSocket = (props: ChipProps<typeof daisyPinLabels>) => (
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

// === Eurorack 電源ヘッダ (10ピン IDC、v2/v3 と同一) ===
const idcPinLabels = {
  pin1: "M12V_A", pin2: "M12V_B", pin3: "GND_A", pin4: "GND_B", pin5: "GND_C",
  pin6: "GND_D", pin7: "GND_E", pin8: "GND_F", pin9: "P12V_A", pin10: "P12V_B",
} as const

const EurorackPowerHeader = (props: ChipProps<typeof idcPinLabels>) => (
  <chip
    {...props}
    pinLabels={idcPinLabels}
    pinAttributes={{ P12V_A: { providesPower: true } }}
    footprint={
      <footprint>
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole key={`a${i}`} shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-5.08 + i * 2.54} pcbY={-1.27} portHints={[`pin${i * 2 + 1}`]} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole key={`b${i}`} shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-5.08 + i * 2.54} pcbY={1.27} portHints={[`pin${i * 2 + 2}`]} />
        ))}
        <silkscreenrect pcbX={0} pcbY={0} width="13.5mm" height="6.5mm" />
        <silkscreentext text="-12V" pcbX={-5.08} pcbY={-4.5} fontSize={1} />
      </footprint>
    }
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["pin9", "pin10", "pin1", "pin2"] },
      rightSide: { direction: "top-to-bottom", pins: ["pin3", "pin4", "pin5", "pin6", "pin7", "pin8"] },
    }}
  />
)

export default () => (
  <board width="49mm" height="105mm" layers={2} minTraceWidth="0.3mm" minViaHoleDiameter="0.3mm" minViaPadDiameter="0.6mm">
    {/* 背面 GND ベタ (2 層: top 信号 / bottom 信号 + GND ベタ) */}
    <copperpour connectsTo="net.GND" layer="bottom" clearance="0.3mm" />

    {/* ===== ネット ===== */}
    <net name="GND" />
    <net name="VCC_12V" />
    <net name="BUCK_VIN" />
    <net name="RAW5V" />
    <net name="V5V" />
    <net name="VSYS_PICO" />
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

    {/* ===== マウントホール (M3、四隅) ===== */}
    <hole name="H1" diameter="3.2mm" pcbX={-21} pcbY={50} />
    <hole name="H2" diameter="3.2mm" pcbX={21} pcbY={50} />
    <hole name="H3" diameter="3.2mm" pcbX={-21} pcbY={-50} />
    <hole name="H4" diameter="3.2mm" pcbX={21} pcbY={-50} />

    {/* =================================================================
        モジュールソケット (背面)。USB は基板上端向き
        ================================================================= */}
    <Pico2Socket name="M1" layer="bottom" pcbX={-12.5} pcbY={10} schX={-10} schY={4} />
    <DaisySeedSocket name="M2" layer="bottom" pcbX={12} pcbY={10} schX={10} schY={4} />
    <trace from=".M1 > .GND1" to="net.GND" />
    <trace from=".M1 > .GND2" to="net.GND" />
    <trace from=".M1 > .GND3" to="net.GND" />
    <trace from=".M1 > .GND4" to="net.GND" />
    <trace from=".M1 > .GND5" to="net.GND" />
    <trace from=".M1 > .GND6" to="net.GND" />
    <trace from=".M1 > .GND7" to="net.GND" />
    <trace from=".M1 > .AGND" to="net.PICO_AGND" />
    <trace from=".M1 > .ADC_VREF" to="net.ADC_VREF" />
    <trace from=".M1 > .V3V3" to="net.V3V3" />
    <trace from=".M1 > .VSYS" to="net.VSYS_PICO" />
    <trace from=".M2 > .GND" to="net.GND" />
    <trace from=".M2 > .AGND" to="net.DAISY_AGND" />
    <trace from=".M2 > .V3V3A" to="net.V3V3A" />
    <trace from=".M2 > .VIN" to="net.V5V" />

    {/* ===== 制御リンク: I2C0 <-> I2C1 (キャリア側 2.2k プルアップ)、UART1 <-> USART1 ===== */}
    <trace from=".M1 > .I2C0_SDA" to="net.LINK_SDA" />
    <trace from=".M1 > .I2C0_SCL" to="net.LINK_SCL" />
    <trace from=".M2 > .I2C1_SDA" to="net.LINK_SDA" />
    <trace from=".M2 > .I2C1_SCL" to="net.LINK_SCL" />
    <resistor name="R5" resistance="2.2k" footprint="0603" layer="bottom" pcbX={0} pcbY={8} schX={0} schY={12} />
    <resistor name="R6" resistance="2.2k" footprint="0603" layer="bottom" pcbX={0} pcbY={12} schX={0} schY={14} />
    <trace from=".R5 > .pin1" to="net.LINK_SDA" />
    <trace from=".R5 > .pin2" to="net.V3V3" />
    <trace from=".R6 > .pin1" to="net.LINK_SCL" />
    <trace from=".R6 > .pin2" to="net.V3V3" />
    <trace from=".M1 > .UART1_TX" to="net.LINK_TX" />
    <trace from=".M1 > .UART1_RX" to="net.LINK_RX" />
    <trace from=".M2 > .USART1_RX" to="net.LINK_TX" />
    <trace from=".M2 > .USART1_TX" to="net.LINK_RX" />

    {/* =================================================================
        電源: +12V -> D1 (逆接保護) -> TPS5430 buck -> +5V (PowerBase 実績回路)
        Vout = 1.221 * (1 + 30.9k/10k) = 4.99V。背面上端ストリップに配置
        ================================================================= */}
    <EurorackPowerHeader name="J1" layer="bottom" pcbX={13} pcbY={46} schX={-20} schY={-12} />
    <trace from=".J1 > .P12V_A" to="net.VCC_12V" />
    <trace from=".J1 > .P12V_B" to="net.VCC_12V" />
    <trace from=".J1 > .GND_A" to="net.GND" />
    <trace from=".J1 > .GND_B" to="net.GND" />
    <trace from=".J1 > .GND_C" to="net.GND" />
    <trace from=".J1 > .GND_D" to="net.GND" />
    <trace from=".J1 > .GND_E" to="net.GND" />
    <trace from=".J1 > .GND_F" to="net.GND" />

    <B5819W name="D1" layer="bottom" pcbX={-22} pcbY={41.5} schX={-15} schY={-11} />
    <trace from=".D1 > .pin1" to="net.VCC_12V" />
    <trace from=".D1 > .pin2" to="net.BUCK_VIN" />
    <capacitor name="C9" capacitance="10uF" footprint="1210" supplierPartNumbers={PN.c10u1210} layer="bottom" pcbX={-21} pcbY={46} schX={-12} schY={-13} />
    <trace from=".C9 > .pin1" to="net.BUCK_VIN" />
    <trace from=".C9 > .pin2" to="net.GND" />

    <TPS5430DDAR name="U1" layer="bottom" pcbX={-15} pcbY={44} schX={-8} schY={-12} />
    <trace from=".U1 > .VIN" to="net.BUCK_VIN" />
    <trace from=".U1 > .GND" to="net.GND" />
    <trace from=".U1 > .PowerPAD" to="net.GND" />
    <capacitor name="C14" capacitance="10nF" footprint="0603" supplierPartNumbers={PN.c10n} layer="bottom" pcbX={-15} pcbY={48.5} schX={-11} schY={-9} />
    <trace from=".C14 > .pin1" to=".U1 > .BOOT" />
    <trace from=".C14 > .pin2" to=".U1 > .PH" />
    <SWPA6045S220MT name="L1" layer="bottom" pcbX={-7} pcbY={44} schX={-3} schY={-12} />
    <trace from=".U1 > .PH" to=".L1 > .pin1" />
    <trace from=".L1 > .pin2" to="net.RAW5V" />
    <diode name="D4" footprint="sma" supplierPartNumbers={{ jlcpcb: ["C8678"] }} layer="bottom" pcbX={-15.5} pcbY={37.5} schX={-5} schY={-15} />
    <trace from=".D4 > .cathode" to=".U1 > .PH" />
    <trace from=".D4 > .anode" to="net.GND" />
    <resistor name="R14" resistance="30.9k" footprint="0603" supplierPartNumbers={PN.r30k9} layer="bottom" pcbX={0.5} pcbY={48.5} schX={0} schY={-9} />
    <trace from=".R14 > .pin1" to="net.RAW5V" />
    <trace from=".R14 > .pin2" to=".U1 > .VSENSE" />
    <resistor name="R15" resistance="10k" footprint="0603" supplierPartNumbers={PN.r10k} layer="bottom" pcbX={0.5} pcbY={45.5} schX={0} schY={-11} />
    <trace from=".R15 > .pin1" to=".U1 > .VSENSE" />
    <trace from=".R15 > .pin2" to="net.GND" />
    <capacitor name="C15" capacitance="100pF" footprint="0603" supplierPartNumbers={PN.c100p} layer="bottom" pcbX={0.5} pcbY={42.5} schX={0} schY={-13} />
    <trace from=".C15 > .pin1" to="net.RAW5V" />
    <trace from=".C15 > .pin2" to=".U1 > .VSENSE" />
    <capacitor name="C10" capacitance="22uF" footprint="1210" supplierPartNumbers={PN.c22u1210} layer="bottom" pcbX={-4} pcbY={38.5} schX={4} schY={-12} />
    <trace from=".C10 > .pin1" to="net.RAW5V" />
    <trace from=".C10 > .pin2" to="net.GND" />
    <capacitor name="C11" capacitance="22uF" footprint="1210" supplierPartNumbers={PN.c22u1210} layer="bottom" pcbX={-9} pcbY={38.5} schX={4} schY={-14} />
    <trace from=".C11 > .pin1" to="net.RAW5V" />
    <trace from=".C11 > .pin2" to="net.GND" />
    <chip name="FB1" footprint="0805" pinLabels={{ pin1: "a", pin2: "b" }} supplierPartNumbers={{ jlcpcb: ["C1015"] }} layer="bottom" pcbX={4.5} pcbY={48.5} schX={8} schY={-12} />
    <trace from=".FB1 > .a" to="net.RAW5V" />
    <trace from=".FB1 > .b" to="net.V5V" />
    <capacitor name="C12" capacitance="22uF" footprint="1210" supplierPartNumbers={PN.c22u1210} layer="bottom" pcbX={4.5} pcbY={42.5} schX={12} schY={-14} />
    <trace from=".C12 > .pin1" to="net.V5V" />
    <trace from=".C12 > .pin2" to="net.GND" />
    <capacitor name="C13" capacitance="10uF" footprint="1210" supplierPartNumbers={PN.c10u1210} layer="bottom" pcbX={1.5} pcbY={39} schX={12} schY={-12} />
    <trace from=".C13 > .pin1" to="net.V5V" />
    <trace from=".C13 > .pin2" to="net.GND" />

    {/* +5V -> Pico VSYS (USB との OR 用ショットキー)。Daisy VIN は +5V 直結 (許容 +4-17V) */}
    <B5819W name="D2" layer="bottom" pcbX={10.5} pcbY={39} schX={8} schY={-9} />
    <trace from=".D2 > .pin1" to="net.V5V" />
    <trace from=".D2 > .pin2" to="net.VSYS_PICO" />

    {/* 電源インジケータ */}
    <led name="LED1" color="green" footprint="0603" supplierPartNumbers={PN.ledGreen} layer="bottom" pcbX={20} pcbY={41} schX={16} schY={-12} />
    <resistor name="R13" resistance="1k" footprint="0603" layer="bottom" pcbX={20} pcbY={38} schX={16} schY={-14} />
    <trace from="net.V5V" to=".R13 > .pin1" />
    <trace from=".R13 > .pin2" to=".LED1 > .anode" />
    <trace from=".LED1 > .cathode" to="net.GND" />

    {/* =================================================================
        ポット (前面 2x2)。VR1-VR3 -> Pico ADC (ADC_VREF/AGND レシオメトリック)
        VR4 -> Daisy A0 (3v3A/AGND)。各ワイパーに 100Ω + 100nF の RC
        ================================================================= */}
    <PotRK09 name="VR1" layer="top" pcbX={-11} pcbY={-21.5} schX={-19} schY={12} />
    <PotRK09 name="VR2" layer="top" pcbX={11} pcbY={-21.5} schX={-19} schY={8} />
    <PotRK09 name="VR3" layer="top" pcbX={-11} pcbY={-36} schX={-19} schY={4} />
    <PotRK09 name="VR4" layer="top" pcbX={11} pcbY={-36} schX={-19} schY={0} />

    <resistor name="R7" resistance="100" footprint="0603" layer="bottom" pcbX={-16} pcbY={-18.5} schX={-14} schY={12} />
    <capacitor name="C1" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={-16} pcbY={-25} schX={-11} schY={11} />
    <trace from=".VR1 > .CW" to="net.ADC_VREF" />
    <trace from=".VR1 > .CCW" to="net.PICO_AGND" />
    <trace from=".VR1 > .WIPER" to=".R7 > .pin1" />
    <trace from=".R7 > .pin2" to="net.POT1" />
    <trace from=".C1 > .pin1" to="net.POT1" />
    <trace from=".C1 > .pin2" to="net.PICO_AGND" />
    <trace from=".M1 > .ADC0" to="net.POT1" />

    <resistor name="R8" resistance="100" footprint="0603" layer="bottom" pcbX={7} pcbY={-19} schX={-14} schY={8} />
    <capacitor name="C2" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={7} pcbY={-22} schX={-11} schY={7} />
    <trace from=".VR2 > .CW" to="net.ADC_VREF" />
    <trace from=".VR2 > .CCW" to="net.PICO_AGND" />
    <trace from=".VR2 > .WIPER" to=".R8 > .pin1" />
    <trace from=".R8 > .pin2" to="net.POT2" />
    <trace from=".C2 > .pin1" to="net.POT2" />
    <trace from=".C2 > .pin2" to="net.PICO_AGND" />
    <trace from=".M1 > .ADC1" to="net.POT2" />

    <resistor name="R9" resistance="100" footprint="0603" layer="bottom" pcbX={-16} pcbY={-33.5} schX={-14} schY={4} />
    <capacitor name="C3" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={-15} pcbY={-30} schX={-11} schY={3} />
    <trace from=".VR3 > .CW" to="net.ADC_VREF" />
    <trace from=".VR3 > .CCW" to="net.PICO_AGND" />
    <trace from=".VR3 > .WIPER" to=".R9 > .pin1" />
    <trace from=".R9 > .pin2" to="net.POT3" />
    <trace from=".C3 > .pin1" to="net.POT3" />
    <trace from=".C3 > .pin2" to="net.PICO_AGND" />
    <trace from=".M1 > .ADC2" to="net.POT3" />

    <resistor name="R10" resistance="100" footprint="0603" layer="bottom" pcbX={7} pcbY={-34} schX={-14} schY={0} />
    <capacitor name="C4" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={7} pcbY={-37} schX={-11} schY={-1} />
    <trace from=".VR4 > .CW" to="net.V3V3A" />
    <trace from=".VR4 > .CCW" to="net.DAISY_AGND" />
    <trace from=".VR4 > .WIPER" to=".R10 > .pin1" />
    <trace from=".R10 > .pin2" to="net.POT4" />
    <trace from=".C4 > .pin1" to="net.POT4" />
    <trace from=".C4 > .pin2" to="net.DAISY_AGND" />
    <trace from=".M2 > .A0" to="net.POT4" />

    {/* =================================================================
        MIDI IN (H11L1 オプト) / MIDI THRU (74HC04 2 段)。v3 一枚基板と同回路
        ================================================================= */}
    <Thonkiconn name="J2" label="MIDI IN" layer="top" pcbX={-16} pcbY={-45.8} schX={-19} schY={-6} />
    <H11L1S_TA_ name="U2" layer="bottom" pcbX={-4} pcbY={-21.5} schX={-13} schY={-5} />
    <resistor name="R1" resistance="220" footprint="0603" layer="bottom" pcbX={-7.5} pcbY={-42} schX={-16} schY={-5} />
    <A_1N4148WS name="D3" layer="bottom" pcbX={-7.5} pcbY={-44.5} schX={-16} schY={-8} />
    <trace from=".J2 > .R" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to=".U2 > .AN" />
    <trace from=".U2 > .CAT" to=".J2 > .T" />
    <trace from=".D3 > .K" to=".U2 > .AN" />
    <trace from=".D3 > .A" to=".U2 > .CAT" />
    <trace from=".U2 > .VCC" to="net.V3V3" />
    <trace from=".U2 > .GND" to="net.GND" />
    <capacitor name="C5" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={0} pcbY={-28} schX={-10} schY={-8} />
    <trace from=".C5 > .pin1" to=".U2 > .VCC" />
    <trace from=".C5 > .pin2" to="net.GND" />
    <resistor name="R3" resistance="470" footprint="0603" layer="bottom" pcbX={7} pcbY={-25} schX={-10} schY={-5} />
    <trace from=".U2 > .VO" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to="net.V3V3" />
    <trace from=".U2 > .VO" to="net.MIDI_RX" />
    <trace from=".M1 > .UART0_RX" to="net.MIDI_RX" />

    <Thonkiconn name="J3" label="MIDI THRU" layer="top" pcbX={0} pcbY={-45.8} schX={-19} schY={-13} />
    <A_74HC04D name="U3" layer="bottom" pcbX={-4} pcbY={-34.5} pcbRotation={90} schX={-13} schY={-13} />
    <resistor name="R2" resistance="220" footprint="0603" layer="bottom" pcbX={4} pcbY={-44} schX={-16} schY={-12} />
    <resistor name="R4" resistance="220" footprint="0603" layer="bottom" pcbX={4} pcbY={-41.5} schX={-16} schY={-14} />
    <trace from=".U2 > .VO" to=".U3 > .1A" />
    <trace from=".U3 > .1Y" to=".U3 > .2A" />
    <trace from=".U3 > .2Y" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to=".J3 > .T" />
    <trace from="net.V3V3" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to=".J3 > .R" />
    <trace from=".J3 > .S" to="net.GND" />
    <trace from=".U3 > .VCC" to="net.V3V3" />
    <trace from=".U3 > .GND" to="net.GND" />
    <capacitor name="C6" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={-9} pcbY={-34.5} schX={-10} schY={-16} />
    <trace from=".C6 > .pin1" to=".U3 > .VCC" />
    <trace from=".C6 > .pin2" to="net.GND" />
    <trace from=".U3 > .3A" to="net.GND" />
    <trace from=".U3 > .4A" to="net.GND" />
    <trace from=".U3 > .5A" to="net.GND" />
    <trace from=".U3 > .6A" to="net.GND" />

    {/* =================================================================
        AUDIO OUT: Daisy pin18/19 -> 10uF AC 結合 + 100k ブリード -> TRS
        ================================================================= */}
    <Thonkiconn name="J4" label="AUDIO OUT" layer="top" pcbX={16} pcbY={-45.8} schX={19} schY={-6} />
    <capacitor name="C7" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u0805} layer="bottom" pcbX={16} pcbY={-16} schX={12} schY={-4} />
    <capacitor name="C8" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u0805} layer="bottom" pcbX={16} pcbY={-19} schX={12} schY={-7} />
    <resistor name="R11" resistance="100k" footprint="0603" layer="bottom" pcbX={21} pcbY={-16} schX={15} schY={-9} />
    <resistor name="R12" resistance="100k" footprint="0603" layer="bottom" pcbX={21} pcbY={-19} schX={17} schY={-9} />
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
