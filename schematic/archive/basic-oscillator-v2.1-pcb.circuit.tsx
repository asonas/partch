// Partch Basic Oscillator Module v2.1 - 製造版 (SMT / JLCPCB PCBA 両面、6HP 縦型 3U)
//
// 【位置づけ】v3 (RP2350 + STM32H7 Daisy クローン) とは別系統。
// v2 (10HP) の自己完結構成 (RP2040/Xiao が I2S で PCM5102A を鳴らす) を
// そのまま 6HP に小型化した派生版。WIP / フォールバック用として温存。
//
// v2 (basic-oscillator-v2-pcb.circuit.tsx) を縦長 6HP に再レイアウトした派生版 (v2.1)。
//   - 目標サイズ: 6HP (パネル 30.48mm) / 基板 30.48mm 幅 x 110mm 高 (3U)
//   - 回路 (ネット・配線) は v2 と完全に同一。PCB 上の物理配置のみ変更
//   - ポット 4 個を中央縦 1 列に配置し、横幅を v2 の 48mm から 30.48mm へ圧縮
//
// 縦配置の要点 (Xiao と電源 IDC がどちらも横幅の大きい部品):
//   - Xiao(U1) は基板下部・前面に配置 (USB を下端へ向け、書き込みアクセスを確保)
//   - PCM5102A(U4) とそのデカップリングは Xiao の真裏 (BOTTOM) に集約。
//     Xiao のスルーホールは x=±7.62mm のみなので中央 (|x|<6.7mm) が空く。
//     AVDD デカップリング(C8)は U4 に近接 (v2 で routing 詰まりを起こした教訓)
//   - 電源 IDC(J5) は基板上端・裏面。MIDI ジャック(J1/J2)を x=±9 へ逃がし、
//     IDC のピン (x=±5 以内) と同居させる
//   - SMD はポット列の左右サイドバンド (x=±11..14、ポットは x<=0 しか占有しない) に分散
//
// 実装面の方針 (両面、v2 と同一):
//   - TOP (パネル側): Xiao(U1) / ジャック(J1-3) / ポット(VR1-4) / I2C ヘッダ(J4) / LED(LED1/2)
//   - BOTTOM (バスボード側): すべての SMD IC・受動部品 + Eurorack 電源 IDC(J5)
//
// 部品 (SMD, LCSC):
//   - PCM5102APWR  TSSOP-20  C107671   (DAC)
//   - 74HC04D      SOIC-14   C86613    (MIDI THRU 非反転バッファ)
//   - H11L1S       SOP-6     C78589    (MIDI 入力オプトカプラ)
//   - AMS1117-5.0  SOT-223   C347223   (+12V -> +5V レギュレータ)
//   - 1N4148WS     SOD-323   C2128     (逆電圧/逆挿し保護)
//   - 抵抗 0603: 220=C23345 / 470=C23162 / 330=C23138 / 1k=C21190
//   - コンデンサ: 0.1uF 0603=C14663 / 2.2uF 0603=C23630 / 10uF 0805=C15850 / 2.2nF 0603=C21122
//   - LED 0805: 緑=C84257 (MIDI) / 赤=C84256 (電源)
//
// 部品 (THT, 手ハンダ・機械部品):
//   - Xiao RP2040 (1x7 ソケット x2、列間 15.24mm)
//   - Thonkiconn PJ366ST x3 (3.5mm TRS、パネルネジ付き)
//   - RK09D117000B x4 (9mm 垂直ポット)
//   - 10ピン IDC Eurorack 電源ヘッダ (裏面実装)
//   - I2C 拡張 1x4 ヘッダ
//
// 電源: USB-C (Xiao) または Eurorack +12V -> 1N4148 -> AMS1117-5.0 -> +5V -> Xiao V5。
//        3.3V は Xiao の 3V3 ピンから全回路へ供給。

import type { ChipProps } from "tscircuit"
import { PCM5102APWR } from "../imports/PCM5102APWR"
import { A_74HC04D } from "../imports/A_74HC04D"
import { H11L1S_TA_ } from "../imports/H11L1S_TA_"
import { A_1N4148WS } from "../imports/A_1N4148WS"
import { AMS1117_5_0 } from "../imports/AMS1117_5_0"

// 共通 LCSC 部品番号 (受動部品)
const PN = {
  r220: { jlcpcb: ["C23345"] },
  r470: { jlcpcb: ["C23162"] },
  r330: { jlcpcb: ["C23138"] },
  r1k: { jlcpcb: ["C21190"] },
  c100n: { jlcpcb: ["C14663"] },
  c2u2: { jlcpcb: ["C23630"] },
  c10u: { jlcpcb: ["C15850"] },
  c2n2: { jlcpcb: ["C21122"] },
  ledGreen: { jlcpcb: ["C84257"] },
  ledRed: { jlcpcb: ["C84256"] },
} as const

// === Xiao RP2040 ソケット (v2 と同一) ===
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

// === Thonkiconn PJ366ST (3.5mm ステレオ TRS、縦型・パネルネジ付き。v2 と同一) ===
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
        <silkscreencircle pcbX={0} pcbY={0} radius="1.8mm" />
        {label ? (
          <silkscreentext text={label} pcbX={0} pcbY={-7.6} fontSize={1.2} />
        ) : null}
      </footprint>
    }
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2", "pin3"] },
    }}
  />
)

// === ALPS RK09D117000B (垂直取付ポット。v2 と同一) ===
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

// === Eurorack 電源ヘッダ (10ピン IDC、v2 と同一。裏面実装) ===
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
    pinAttributes={{ P12V_A: { providesPower: true } }}
    footprint={
      <footprint>
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-5.08 + i * 2.54} pcbY={-1.27} portHints={[`pin${i * 2 + 1}`]} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-5.08 + i * 2.54} pcbY={1.27} portHints={[`pin${i * 2 + 2}`]} />
        ))}
        <silkscreenrect pcbX={0} pcbY={0} width="13.5mm" height="6.5mm" />
        <silkscreentext text="1" pcbX={-6.5} pcbY={-1.27} fontSize={1} />
        <silkscreentext text="-12V" pcbX={-5.08} pcbY={-4.5} fontSize={1} />
        <silkscreentext text="+12V" pcbX={5.08} pcbY={-4.5} fontSize={1} />
      </footprint>
    }
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["pin9", "pin10", "pin1", "pin2"] },
      rightSide: { direction: "top-to-bottom", pins: ["pin3", "pin4", "pin5", "pin6", "pin7", "pin8"] },
    }}
  />
)

export default () => (
  <board width="30.48mm" height="110mm" autorouterEffortLevel="1x" minTraceWidth="0.15mm" minViaHoleDiameter="0.3mm" minViaPadDiameter="0.6mm">
    <net name="VCC_3V3" />
    <net name="GND" />
    <net name="MIDI_RX" />
    <net name="I2S_BCK" />
    <net name="I2S_DIN" />
    <net name="I2S_LRCK" />
    <net name="VCC_5V" />
    <net name="VCC_12V" />
    <net name="REG_VIN" />

    {/* ===== 実装面の凡例シルク ===== */}
    <silkscreentext text="PARTCH OSC v2.1  6HP" pcbX={0} pcbY={54} fontSize={1.2} layer="top" />
    <silkscreentext text="SMD + J5 PWR = BOTTOM" pcbX={0} pcbY={-54} fontSize={1} layer="top" />

    {/* ===== M3 マウント穴 (四隅) ===== */}
    <hole diameter="3.2mm" pcbX={-12} pcbY={52} />
    <hole diameter="3.2mm" pcbX={12} pcbY={52} />
    <hole diameter="3.2mm" pcbX={-12} pcbY={-52} />
    <hole diameter="3.2mm" pcbX={12} pcbY={-52} />

    {/* ================= TOP: 機械部品 + LED ================= */}

    {/* MIDI ジャック (上端、左右に振り分けて中央に IDC を通す) */}
    <Thonkiconn name="J1" label="MIDI IN" layer="top" schX={-26} schY={10} pcbX={-8} pcbY={40} pcbRotation={0} />
    <Thonkiconn name="J2" label="MIDI THRU" layer="top" schX={-26} schY={18} pcbX={8} pcbY={40} pcbRotation={0} />

    {/* ポット x4 (中央縦 1 列、ピッチ 16mm) */}
    <PotRK09 name="VR1" layer="top" schX={-26} schY={-6} pcbX={0} pcbY={28} pcbRotation={90} />
    <PotRK09 name="VR2" layer="top" schX={-26} schY={-12} pcbX={0} pcbY={12} pcbRotation={90} />
    <PotRK09 name="VR3" layer="top" schX={-26} schY={-18} pcbX={0} pcbY={-4} pcbRotation={90} />
    <PotRK09 name="VR4" layer="top" schX={-26} schY={-24} pcbX={0} pcbY={-20} pcbRotation={90} />

    {/* インジケータ LED (SMD, パネル側に光を出す。上端の左右、IDC の脇) */}
    <led name="LED1" color="green" footprint="0805" supplierPartNumbers={PN.ledGreen} layer="top" schX={6} schY={9} schRotation={90} pcbX={-12} pcbY={50} pcbRotation={90} />
    <led name="LED2" color="red" footprint="0805" supplierPartNumbers={PN.ledRed} layer="top" schX={28} schY={26} schRotation={90} pcbX={12} pcbY={50} pcbRotation={90} />

    {/* AUDIO OUT ジャック (VR4 と Xiao の間、左寄せ) */}
    <Thonkiconn name="J3" label="AUDIO OUT" layer="top" schX={30} schY={-6} pcbX={-10} pcbY={-36} pcbRotation={0} />

    {/* Xiao RP2040 (基板下部・前面、USB を下端 -Y へ) */}
    <XiaoRP2040 name="U1" layer="top" schX={0} schY={0} pcbX={0} pcbY={-44} pcbRotation={180} />

    {/* I2C 拡張ヘッダ (右側、VR4 と Xiao の間) */}
    <chip
      name="J4"
      layer="top"
      footprint="pinrow4"
      pinLabels={{ pin1: "V3_3", pin2: "SDA", pin3: "SCL", pin4: "GND" }}
      schX={12} schY={13}
      pcbX={10} pcbY={-36} pcbRotation={90}
      schPinArrangement={{ leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2", "pin3", "pin4"] } }}
    />

    {/* ================= BOTTOM: SMD ================= */}

    {/* --- MIDI 入力回路 (J1 直下の帯、左上 bottom) --- */}
    <resistor name="R1" resistance="220" footprint="0603" supplierPartNumbers={PN.r220} layer="bottom" schX={-22} schY={9} pcbX={-12} pcbY={43} pcbRotation={90} />
    <A_1N4148WS name="D1" layer="bottom" schX={-19} schY={12} schRotation={90} pcbX={-12} pcbY={39} pcbRotation={90} />
    <H11L1S_TA_ name="U2" layer="bottom" schX={-15} schY={10} pcbX={-7} pcbY={42} />
    <capacitor name="C1" capacitance="100nF" footprint="0603" supplierPartNumbers={PN.c100n} layer="bottom" schX={-15} schY={14} pcbX={-3} pcbY={44} pcbRotation={0} />
    <resistor name="R2" resistance="470" footprint="0603" supplierPartNumbers={PN.r470} layer="bottom" schX={-11} schY={13} schRotation={90} pcbX={-3} pcbY={40} pcbRotation={90} />

    {/* --- MIDI THRU 回路 (J2 直下の帯、右上 bottom) --- */}
    <A_74HC04D name="U3" layer="bottom" schX={-15} schY={18} pcbX={7} pcbY={42} pcbRotation={0} />
    <capacitor name="C2" capacitance="100nF" footprint="0603" supplierPartNumbers={PN.c100n} layer="bottom" schX={-15} schY={22} pcbX={7} pcbY={38} pcbRotation={0} />
    <resistor name="R3" resistance="220" footprint="0603" supplierPartNumbers={PN.r220} layer="bottom" schX={-22} schY={17} pcbX={13} pcbY={44} pcbRotation={90} />
    <resistor name="R4" resistance="220" footprint="0603" supplierPartNumbers={PN.r220} layer="bottom" schX={-22} schY={20} pcbX={13} pcbY={40} pcbRotation={90} />

    {/* --- インジケータ LED 直列抵抗 (LED の脇、bottom) --- */}
    <resistor name="R5" resistance="330" footprint="0603" supplierPartNumbers={PN.r330} layer="bottom" schX={2} schY={9} pcbX={-11} pcbY={21} pcbRotation={90} />
    <resistor name="R9" resistance="1k" footprint="0603" supplierPartNumbers={PN.r1k} layer="bottom" schX={24} schY={26} pcbX={11} pcbY={21} pcbRotation={90} />

    {/* --- PCM5102A DAC とその周辺 (Xiao の真裏、bottom) ---
        Xiao のスルーホール列は x=±7.62mm のみ。中央 |x|<6.7mm は空くので U4 を配置。
        AVDD デカップリング(C8)は U4 に近接させる (v2 の routing 教訓)。
        10uF バルクと XSMT プルアップは Xiao 左右の帯 (x=±12) へ逃がす。 */}
    <PCM5102APWR name="U4" layer="bottom" schX={16} schY={-2} pcbX={0} pcbY={-40} pcbRotation={0} />
    <capacitor name="C6" capacitance="100nF" footprint="0603" supplierPartNumbers={PN.c100n} layer="bottom" schX={6} schY={3} pcbX={-3} pcbY={-36} pcbRotation={0} />
    <capacitor name="C10" capacitance="100nF" footprint="0603" supplierPartNumbers={PN.c100n} layer="bottom" schX={18} schY={3} pcbX={3} pcbY={-36} pcbRotation={0} />
    <capacitor name="C5" capacitance="100nF" footprint="0603" supplierPartNumbers={PN.c100n} layer="bottom" schX={22} schY={-8} pcbX={-3} pcbY={-44} pcbRotation={0} />
    <capacitor name="C8" capacitance="100nF" footprint="0603" supplierPartNumbers={PN.c100n} layer="bottom" schX={12} schY={3} pcbX={3} pcbY={-44} pcbRotation={0} />
    <capacitor name="C3" capacitance="2.2uF" footprint="0603" supplierPartNumbers={PN.c2u2} layer="bottom" schX={9} schY={-7} pcbX={-5} pcbY={-40} pcbRotation={90} />
    <capacitor name="C4" capacitance="2.2uF" footprint="0603" supplierPartNumbers={PN.c2u2} layer="bottom" schX={12} schY={-7} pcbX={5} pcbY={-40} pcbRotation={90} />
    <capacitor name="C7" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" schX={9} schY={3} pcbX={12} pcbY={-38} pcbRotation={90} />
    <capacitor name="C9" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" schX={15} schY={3} pcbX={12} pcbY={-43} pcbRotation={90} />
    {/* DVDD バルク + XSMT プルアップ (Xiao 左の帯) */}
    <capacitor name="C11" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" schX={21} schY={3} pcbX={-12} pcbY={-38} pcbRotation={90} />
    <resistor name="R6" resistance="470" footprint="0603" supplierPartNumbers={PN.r470} layer="bottom" schX={18} schY={-8} schRotation={90} pcbX={-12} pcbY={-43} pcbRotation={90} />

    {/* --- ライン出力 RC フィルタ (J3 の脇、左下 bottom) --- */}
    <resistor name="R7" resistance="470" footprint="0603" supplierPartNumbers={PN.r470} layer="bottom" schX={23} schY={-3} pcbX={-13} pcbY={-28} pcbRotation={90} />
    <resistor name="R8" resistance="470" footprint="0603" supplierPartNumbers={PN.r470} layer="bottom" schX={23} schY={-5} pcbX={-13} pcbY={-31} pcbRotation={90} />
    <capacitor name="C12" capacitance="2.2nF" footprint="0603" supplierPartNumbers={PN.c2n2} layer="bottom" schX={26} schY={-8} schRotation={90} pcbX={-5} pcbY={-26} pcbRotation={90} />
    <capacitor name="C13" capacitance="2.2nF" footprint="0603" supplierPartNumbers={PN.c2n2} layer="bottom" schX={28} schY={-8} schRotation={90} pcbX={-5} pcbY={-29} pcbRotation={90} />

    {/* --- Eurorack 電源 IDC (上端中央・裏面) + レギュレータ (左サイドバンド) --- */}
    <EurorackPowerHeader name="J5" layer="bottom" schX={-26} schY={28} pcbX={0} pcbY={48} />
    <A_1N4148WS name="D2" layer="bottom" schX={-18} schY={27} pcbX={-12} pcbY={8} pcbRotation={90} />
    <capacitor name="C14" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" schX={-18} schY={30} pcbX={-12} pcbY={4} pcbRotation={90} />
    <AMS1117_5_0 name="U5" layer="bottom" schX={-12} schY={28} pcbX={-12} pcbY={0} pcbRotation={90} />
    <capacitor name="C15" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" schX={-6} schY={30} pcbX={-12} pcbY={-4} pcbRotation={90} />

    {/* ===================== 配線 (v2 と完全に同一) ===================== */}

    {/* --- 電源 --- */}
    <trace from=".U1 > .V3_3" to="net.VCC_3V3" />
    <trace from=".U1 > .GND" to="net.GND" />

    {/* --- MIDI IN: Ring(source) -> 220 -> H11L1 アノード --- */}
    <trace from=".J1 > .R" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to=".U2 > .AN" />
    <trace from=".U2 > .CAT" to=".J1 > .T" />
    <trace from=".D1 > .K" to=".R1 > .pin2" />
    <trace from=".D1 > .A" to=".U2 > .CAT" />
    {/* MIDI IN の Sleeve は非接続 (グラウンドループ防止、MIDI 規格) */}

    {/* --- H11L1 出力側 --- */}
    <trace from=".U2 > .VCC" to="net.VCC_3V3" />
    <trace from=".U2 > .GND" to="net.GND" />
    <trace from=".C1 > .pin1" to=".U2 > .VCC" />
    <trace from=".C1 > .pin2" to="net.GND" />
    <trace from=".U2 > .VO" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.VCC_3V3" />
    <trace from=".U2 > .VO" to="net.MIDI_RX" />
    <trace from="net.MIDI_RX" to=".U1 > .D7_UART_RX" />

    {/* --- MIDI THRU: VO -> ゲート x2 (非反転) -> 220 -> Tip --- */}
    <trace from=".U2 > .VO" to=".U3 > .1A" />
    <trace from=".U3 > .1Y" to=".U3 > .2A" />
    <trace from=".U3 > .2Y" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to=".J2 > .T" />
    <trace from="net.VCC_3V3" to=".R3 > .pin1" />
    <trace from=".R3 > .pin2" to=".J2 > .R" />
    <trace from=".J2 > .S" to="net.GND" />
    <trace from=".U3 > .VCC" to="net.VCC_3V3" />
    <trace from=".U3 > .GND" to="net.GND" />
    <trace from=".C2 > .pin1" to=".U3 > .VCC" />
    <trace from=".C2 > .pin2" to="net.GND" />
    {/* 未使用ゲート入力を GND へ */}
    <trace from=".U3 > .3A" to="net.GND" />
    <trace from=".U3 > .4A" to="net.GND" />
    <trace from=".U3 > .5A" to="net.GND" />
    <trace from=".U3 > .6A" to="net.GND" />

    {/* --- MIDI インジケータ LED: D9 -> 330 -> LED -> GND --- */}
    <trace from=".U1 > .D9_LED" to=".R5 > .pin1" />
    <trace from=".R5 > .pin2" to=".LED1 > .anode" />
    <trace from=".LED1 > .cathode" to="net.GND" />

    {/* --- 電源インジケータ LED: 3.3V -> 1k -> LED -> GND --- */}
    <trace from="net.VCC_3V3" to=".R9 > .pin1" />
    <trace from=".R9 > .pin2" to=".LED2 > .anode" />
    <trace from=".LED2 > .cathode" to="net.GND" />

    {/* --- ポテンショメータ --- */}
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
    <trace from=".C7 > .pin1" to="net.VCC_3V3" />
    <trace from=".C7 > .pin2" to="net.GND" />
    <trace from=".C8 > .pin1" to=".U4 > .AVDD" />
    <trace from=".C8 > .pin2" to="net.GND" />
    <trace from=".C9 > .pin1" to="net.VCC_3V3" />
    <trace from=".C9 > .pin2" to="net.GND" />
    <trace from=".C10 > .pin1" to=".U4 > .DVDD" />
    <trace from=".C10 > .pin2" to="net.GND" />
    <trace from=".C11 > .pin1" to="net.VCC_3V3" />
    <trace from=".C11 > .pin2" to="net.GND" />

    {/* --- PCM5102A 制御ピン (ハードウェア制御モード) --- */}
    <trace from=".U4 > .SCK" to="net.GND" />
    <trace from=".U4 > .FMT" to="net.GND" />
    <trace from=".U4 > .FLT" to="net.GND" />
    <trace from=".U4 > .DEMP" to="net.GND" />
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
    <trace from=".D2 > .A" to="net.VCC_12V" />
    <trace from=".D2 > .K" to="net.REG_VIN" />
    <trace from=".C14 > .pin1" to="net.REG_VIN" />
    <trace from=".C14 > .pin2" to="net.GND" />
    <trace from=".U5 > .VIN" to="net.REG_VIN" />
    <trace from=".U5 > .pin1" to="net.GND" />
    <trace from=".U5 > .pin2" to="net.VCC_5V" />
    <trace from=".U5 > .TAB" to="net.VCC_5V" />
    <trace from=".C15 > .pin1" to="net.VCC_5V" />
    <trace from=".C15 > .pin2" to="net.GND" />
    <trace from=".U1 > .V5" to="net.VCC_5V" />

    {/* ===== 電源プレーン: 下面=GND ベタ / 上面=3.3V ベタ (2層の定石) ===== */}
    <copperpour connectsTo="net.GND" layer="bottom" clearance="0.3mm" />
    <copperpour connectsTo="net.VCC_3V3" layer="top" clearance="0.3mm" />
  </board>
)
