// Partch v3 Voice ボード - 製造版 (SMT / JLCPCB PCBA、RP2350 制御 + STM32H750 DSP)
//
// DESIGN-v3.md の役割分担構成を一枚に統合した自己完結ボイス。
//   - 制御プレーン: RP2350A (PicoRuby/R2P2)。ポット ADC・MIDI・パッチ評価、USB-C 正面。
//   - DSP プレーン: STM32H750VBT6 (LQFP-100、SDRAM なし・内蔵RAMのみ)。DaisySP 流用、
//                   ボード HAL は自前変種。QSPI(IS25LP064)ブート、I2S2 で WM8731 駆動。
//   - 連結: RP2350 <-> STM32H7 を I2C で疎結合 (制御パラメータのみ)。音声は WM8731 から出力。
//   - 電源: Eurorack +12V -> 5V -> 3.3V、RP2350 USB VBUS と Schottky OR (USB 単体でも起動可)。
//          ※STM32 は USB なし (SWD 書き込み)。USB-C は RP2350 用の前面1個のみ。
//   - 物理: 8HP (40.64mm) x 110mm、4層、両面実装。
//
// === PCB 配置方針 (8HP・ポット縦1列・両面実装) ===
//   [前面 top 層・中央縦1列] USB-C(上端) -> ポット4縦列 -> ジャック3横列(下端) / LED
//   [背面 bottom 中央バンド] Y-12..-40 に STM32 LQFP と RP2350 を縦配置 (貫通部品の無い唯一の広いバンド)
//   [前面 top 中央バンド] 両 MCU の真上に小型 0402 デカップリングをグリッド配置 (最短経路)
//   [左右ストリップ X±6..15]
//       上面: 水晶・大型0805バルク・インダクタ・ボタン (左=RP系/電源, 右=STM系/コーデック制御)
//       下面: 電源(左上)・MIDI(左下)・コーデック(右上)・フラッシュ/SWD(中)
//   [マウントホール] 上端2個 (M3)。下端はジャック3個が幅を占有するためポット/ジャックのナットで固定
//
// === 実装の段階 ===
//   [完了] 全ブロック netlist 検証 (0 エラー / 0 警告、約 79 部品)
//   [完了] 8HP 両面 PCB 配置。placement check 0 エラー / 0 警告
//          - 前面=貫通部品(USB/ポット4縦列/ジャック3)、背面=MCU/コーデック/電源
//          - 両 MCU のデカップリングは真上(前面)、MIDI は LQFP 真上(前面)へ退避
//          - ボタンは小型SMDタクト(TS-1187): BOOTSEL/RUN/BOOT0 の3個
//          - RP2350=前面垂直USB-C / STM32=背面エッジ横型USB-C(J3, TYPE-C-31-M-12)
//          - RP SWD ヘッダ削除。STM32 SWD も廃止し USB DFU 書き込みに統一
//          - マウントホール M3 x3 (上端2 + 下端右1。下端左は STM USB-C のため省略)
//   [TODO] 配線・ベタ・DRC・最終確認
//
// 部品 (主要):
//   - RP2350A QFN-60 / STM32H750VBT6 LQFP-100 / WM8731SEDS SSOP-28
//   - W25Q128JVSIQ + IS25LP064D (QSPI フラッシュ) / X322512MSB4SI 12MHz x2
//   - TYPE-C 16PLC-H10.0 垂直 (USB-C, 正面 RP2350 用 x1)

import type { ChipProps } from "tscircuit"
import { RP2350A } from "./imports/RP2350A"
import { W25Q128JVSIQ } from "./imports/W25Q128JVSIQ"
import { X322512MSB4SI } from "./imports/X322512MSB4SI"
import { TYPE_C_16PLC_H10_0 } from "./imports/TYPE_C_16PLC_H10_0"
import { WM8731SEDS_RV } from "./imports/WM8731SEDS_RV"
import { STM32H750VBT6 } from "./imports/STM32H750VBT6"
import { IS25LP064D_JKLA3_TR } from "./imports/IS25LP064D_JKLA3_TR"
import { A_1N4148WS } from "./imports/A_1N4148WS"
import { AMS1117_5_0 } from "./imports/AMS1117_5_0"
import { AMS1117_3_3 } from "./imports/AMS1117_3_3"
import { B5819W } from "./imports/B5819W"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_74HC04D } from "./imports/A_74HC04D"
import { TS_1187A_B_A_B } from "./imports/TS_1187A_B_A_B"
import { TYPE_C_31_M_12 } from "./imports/TYPE_C_31_M_12"

// 受動部品 LCSC (一部は暫定。fab 前に確定する)
const PN = {
  c100n: { jlcpcb: ["C14663"] },
  c1u: { jlcpcb: ["C15849"] },
  c2u2: { jlcpcb: ["C23630"] },
  c4u7: { jlcpcb: ["C19666"] },
  c10u: { jlcpcb: ["C15850"] },
  c15p: { jlcpcb: ["C1548"] },
  r1k: { jlcpcb: ["C21190"] },
  r5k1: { jlcpcb: ["C23186"] },
  r10k: { jlcpcb: ["C25804"] },
  r27: { jlcpcb: ["C25104"] },
  ledGreen: { jlcpcb: ["C84257"] },
} as const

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

// === Thonkiconn PJ366ST (3.5mm TRS、縦型・パネルネジ付き。v2 と同一) ===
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

// === Eurorack 電源ヘッダ (10ピン IDC、v2 と同一) ===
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
          <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-5.08 + i * 2.54} pcbY={-1.27} portHints={[`pin${i * 2 + 1}`]} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <platedhole shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" pcbX={-5.08 + i * 2.54} pcbY={1.27} portHints={[`pin${i * 2 + 2}`]} />
        ))}
        <silkscreenrect pcbX={0} pcbY={0} width="13.5mm" height="6.5mm" />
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
  <board width="40.64mm" height="110mm" layers={4} autorouterEffortLevel="5x" minTraceWidth="0.15mm" minViaHoleDiameter="0.3mm" minViaPadDiameter="0.6mm">
    {/* ===== 内層プレーン (4層スタックアップ: top 信号 / inner1 GND / inner2 V3V3 / bottom 信号) =====
         GND と V3V3 を内層ベタにすることで、両ネットは各ピン直下のビアでプレーンに落とすだけになり、
         外層の信号配線の混雑とクリアランス違反が大幅に減る。デカップリングコンデンサの向きが
         配線しやすさにほぼ影響しなくなるのもこのため (各 GND/電源パッドが最短ビアでプレーン接続)。 */}
    <copperpour connectsTo="net.GND" layer="inner1" clearance="0.2mm" />
    <copperpour connectsTo="net.V3V3" layer="inner2" clearance="0.2mm" />

    {/* ===== ネット ===== */}
    <net name="GND" />
    <net name="V3V3" />
    <net name="RP_CORE" />
    <net name="VBUS_RP" />
    <net name="USB_RP_DP" />
    <net name="USB_RP_DM" />
    <net name="MIDI_RX" />
    <net name="LINK_SDA" />
    <net name="LINK_SCL" />
    <net name="POT1" />
    <net name="POT2" />
    <net name="POT3" />
    <net name="POT4" />
    <net name="CODEC_MCLK" />
    <net name="CODEC_BCLK" />
    <net name="CODEC_LRC" />
    <net name="CODEC_DAC" />
    <net name="CODEC_ADC" />
    <net name="CODEC_SDA" />
    <net name="CODEC_SCL" />
    <net name="AUDIO_OUT_L" />
    <net name="AUDIO_OUT_R" />
    <net name="VDDA" />
    <net name="VBUS_STM" />    {/* STM32 用 USB-C (横型・背面エッジ) からの 5V */}
    <net name="USB_STM_DP" />
    <net name="USB_STM_DM" />
    <net name="VCC_12V" />
    <net name="REG5_VIN" />
    <net name="VCC_5V_RACK" />
    <net name="VCC_5V" />

    {/* ===== マウントホール (M3、上端2個) ===== */}
    <hole name="H1" diameter="3.2mm" pcbX={-18} pcbY={53} />
    <hole name="H2" diameter="3.2mm" pcbX={18} pcbY={53} />
    <hole name="H4" diameter="3.2mm" pcbX={18} pcbY={-52} />

    {/* =================================================================
        制御ブロック: RP2350A  (背面・中央バンド上側)
        ================================================================= */}
    <RP2350A name="U1" layer="bottom" pcbX={0} pcbY={-17} schX={0} schY={0} />
    <trace from=".U1 > .IOVDD1" to="net.V3V3" />
    <trace from=".U1 > .IOVDD2" to="net.V3V3" />
    <trace from=".U1 > .IOVDD3" to="net.V3V3" />
    <trace from=".U1 > .IOVDD4" to="net.V3V3" />
    <trace from=".U1 > .IOVDD5" to="net.V3V3" />
    <trace from=".U1 > .IOVDD6" to="net.V3V3" />
    <trace from=".U1 > .QSPI_IOVDD" to="net.V3V3" />
    <trace from=".U1 > .GND" to="net.GND" />

    {/* IOVDD デカップリング (小型0402): U1 真上・前面 top にグリッド */}
    <capacitor name="C1" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-4.5} pcbY={-12.5} schX={-6} schY={6} />
    <capacitor name="C2" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={8} pcbY={-15} schX={-6} schY={5} />
    <capacitor name="C3" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={8} pcbY={-18} schX={-6} schY={4} />
    <capacitor name="C4" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={4.5} pcbY={-12.5} schX={-6} schY={3} />
    <capacitor name="C5" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-5.5} pcbY={-14} schX={-6} schY={2} />
    <capacitor name="C6" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-2} pcbY={-14} schX={-6} schY={1} />
    <capacitor name="C7" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={2} pcbY={-14} schX={-6} schY={0} />
    {[".C1", ".C2", ".C3", ".C4", ".C5", ".C6", ".C7"].map((c) => (
      <>
        <trace from={`${c} > .pin1`} to="net.V3V3" />
        <trace from={`${c} > .pin2`} to="net.GND" />
      </>
    ))}
    {/* V3V3 バルク 10uF (左ストリップ上面) */}
    <capacitor name="C8" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="top" pcbX={-13} pcbY={-11} schX={-6} schY={-1} />
    <trace from=".C8 > .pin1" to="net.V3V3" />
    <trace from=".C8 > .pin2" to="net.GND" />

    {/* --- コア電源 DVDD1-3 + 内蔵 SMPS --- */}
    <trace from=".U1 > .DVDD1" to="net.RP_CORE" />
    <trace from=".U1 > .DVDD2" to="net.RP_CORE" />
    <trace from=".U1 > .DVDD3" to="net.RP_CORE" />
    <trace from=".U1 > .VREG_VIN" to="net.V3V3" />
    <trace from=".U1 > .VREG_AVDD" to="net.V3V3" />
    <trace from=".U1 > .VREG_PGND" to="net.GND" />
    {/* SMPS: VREG_LX -> インダクタ 3.3uH -> RP_CORE (左ストリップ上面) */}
    <inductor name="L1" inductance="3.3uH" footprint="1210" layer="top" pcbX={-17} pcbY={-11} schX={3} schY={3} />
    <trace from=".U1 > .VREG_LX" to=".L1 > .pin1" />
    <trace from=".L1 > .pin2" to="net.RP_CORE" />
    <trace from=".U1 > .VREG_FB" to="net.RP_CORE" />
    {/* DVDD デカップリング + コアバルク */}
    <capacitor name="C9" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={5.5} pcbY={-14} schX={3} schY={2} />
    <capacitor name="C10" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-5.5} pcbY={-17} schX={3} schY={1} />
    <capacitor name="C11" capacitance="4.7uF" footprint="0805" supplierPartNumbers={PN.c4u7} layer="top" pcbX={-9} pcbY={-11} schX={3} schY={0} />
    {[".C9", ".C10", ".C11"].map((c) => (
      <>
        <trace from={`${c} > .pin1`} to="net.RP_CORE" />
        <trace from={`${c} > .pin2`} to="net.GND" />
      </>
    ))}

    {/* --- ADC_AVDD: 3.3V を抵抗で分離 + 100nF --- */}
    <resistor name="R1" resistance="10" footprint="0402" layer="top" pcbX={-2} pcbY={-17} schX={5} schY={4} />
    <trace from=".R1 > .pin1" to="net.V3V3" />
    <trace from=".R1 > .pin2" to=".U1 > .ADC_AVDD" />
    <capacitor name="C12" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={2} pcbY={-17} schX={5} schY={3} />
    <trace from=".C12 > .pin1" to=".U1 > .ADC_AVDD" />
    <trace from=".C12 > .pin2" to="net.GND" />

    {/* --- USB_OTP_VDD デカップリング (1uF) --- */}
    <capacitor name="C13" capacitance="1uF" footprint="0402" supplierPartNumbers={PN.c1u} layer="top" pcbX={5.5} pcbY={-17} schX={5} schY={2} />
    <trace from=".C13 > .pin1" to=".U1 > .USB_OTP_VDD" />
    <trace from=".C13 > .pin2" to="net.GND" />

    {/* --- 12MHz 水晶 (左ストリップ上面 U1 横) --- */}
    <X322512MSB4SI name="Y1" layer="top" pcbX={-13} pcbY={-15} schX={-3} schY={-4} />
    <trace from=".U1 > .XIN" to=".Y1 > .OSC1" />
    <trace from=".U1 > .XOUT" to=".Y1 > .OSC2" />
    <trace from=".Y1 > .GND1" to="net.GND" />
    <trace from=".Y1 > .GND2" to="net.GND" />
    <capacitor name="C14" capacitance="15pF" footprint="0402" supplierPartNumbers={PN.c15p} layer="top" pcbX={-17} pcbY={-15} schX={-3} schY={-5} />
    <capacitor name="C15" capacitance="15pF" footprint="0402" supplierPartNumbers={PN.c15p} layer="top" pcbX={-9} pcbY={-15} schX={-3} schY={-6} />
    <trace from=".C14 > .pin1" to=".Y1 > .OSC1" />
    <trace from=".C14 > .pin2" to="net.GND" />
    <trace from=".C15 > .pin1" to=".Y1 > .OSC2" />
    <trace from=".C15 > .pin2" to="net.GND" />

    {/* --- QSPI フラッシュ W25Q128 (背面・左ストリップ U1 横) --- */}
    <W25Q128JVSIQ name="U2" layer="bottom" pcbX={-11} pcbY={-15} schX={6} schY={-2} />
    <trace from=".U1 > .QSPI_SS" to=".U2 > .CS" />
    <trace from=".U1 > .QSPI_SCLK" to=".U2 > .CLK" />
    <trace from=".U1 > .QSPI_SD0" to=".U2 > .DI" />
    <trace from=".U1 > .QSPI_SD1" to=".U2 > .DO" />
    <trace from=".U1 > .QSPI_SD2" to=".U2 > .IO2" />
    <trace from=".U1 > .QSPI_SD3" to=".U2 > .IO3" />
    <trace from=".U2 > .VCC" to="net.V3V3" />
    <trace from=".U2 > .GND" to="net.GND" />
    <capacitor name="C16" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-2} pcbY={-20} schX={6} schY={-3} />
    <trace from=".C16 > .pin1" to="net.V3V3" />
    <trace from=".C16 > .pin2" to="net.GND" />

    {/* --- BOOTSEL ボタン (前面 top・右ストリップ上端) --- */}
    <resistor name="R2" resistance="1k" footprint="0402" supplierPartNumbers={PN.r1k} layer="top" pcbX={-5.5} pcbY={-20} schX={8} schY={-2} />
    <TS_1187A_B_A_B name="SW1" layer="top" pcbX={11} pcbY={45} schX={9} schY={-2} />
    <trace from=".U2 > .CS" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to=".SW1 > .pin1" />
    <trace from=".SW1 > .pin3" to=".R2 > .pin2" />
    <trace from=".SW1 > .pin2" to="net.GND" />
    <trace from=".SW1 > .pin4" to="net.GND" />

    {/* --- RUN (リセット): 10k プルアップ + ボタン + 100nF --- */}
    <resistor name="R3" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} layer="top" pcbX={2} pcbY={-20} schX={8} schY={0} />
    <trace from=".R3 > .pin1" to="net.V3V3" />
    <trace from=".R3 > .pin2" to=".U1 > .RUN" />
    <capacitor name="C17" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={5.5} pcbY={-20} schX={8} schY={1} />
    <trace from=".C17 > .pin1" to=".U1 > .RUN" />
    <trace from=".C17 > .pin2" to="net.GND" />
    <TS_1187A_B_A_B name="SW2" layer="top" pcbX={11} pcbY={38} schX={9} schY={0} />
    <trace from=".SW2 > .pin1" to=".U1 > .RUN" />
    <trace from=".SW2 > .pin3" to=".U1 > .RUN" />
    <trace from=".SW2 > .pin2" to="net.GND" />
    <trace from=".SW2 > .pin4" to="net.GND" />

    {/* --- RP2350 SWD ヘッダは削除 (RP は USB/UF2 で書き込むため不要)。
           SWCLK/SWDIO は未接続。必要なら将来テストパッドを追加する。 --- */}

    {/* --- USB-C (正面・垂直、前面 top 層 上端中央。唯一の USB) --- */}
    <TYPE_C_16PLC_H10_0 name="J2" layer="top" pcbX={0} pcbY={50} schX={-9} schY={0} />
    <trace from=".J2 > .A4" to="net.VBUS_RP" />
    <trace from=".J2 > .A9" to="net.VBUS_RP" />
    <trace from=".J2 > .B4" to="net.VBUS_RP" />
    <trace from=".J2 > .B9" to="net.VBUS_RP" />
    <trace from=".J2 > .A1" to="net.GND" />
    <trace from=".J2 > .A12" to="net.GND" />
    <trace from=".J2 > .B1" to="net.GND" />
    <trace from=".J2 > .B12" to="net.GND" />
    <resistor name="R4" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} layer="bottom" pcbX={-2} pcbY={44} schX={-11} schY={1} />
    <resistor name="R5" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} layer="bottom" pcbX={2} pcbY={44} schX={-11} schY={0} />
    <trace from=".J2 > .A5" to=".R4 > .pin1" />
    <trace from=".R4 > .pin2" to="net.GND" />
    <trace from=".J2 > .B5" to=".R5 > .pin1" />
    <trace from=".R5 > .pin2" to="net.GND" />
    <trace from=".J2 > .A6" to="net.USB_RP_DP" />
    <trace from=".J2 > .B6" to="net.USB_RP_DP" />
    <trace from=".J2 > .A7" to="net.USB_RP_DM" />
    <trace from=".J2 > .B7" to="net.USB_RP_DM" />
    <trace from="net.USB_RP_DP" to=".U1 > .USB_DP" />
    <trace from="net.USB_RP_DM" to=".U1 > .USB_DM" />

    {/* --- ポット x4 -> RP2350 ADC、前面 top 層 中央縦1列 (センタークリック上向き) --- */}
    <PotRK09 name="VR1" layer="top" pcbX={0} pcbY={39} pcbRotation={90} schX={-13} schY={6} />
    <PotRK09 name="VR2" layer="top" pcbX={0} pcbY={25} pcbRotation={90} schX={-13} schY={4} />
    <PotRK09 name="VR3" layer="top" pcbX={0} pcbY={11} pcbRotation={90} schX={-13} schY={2} />
    <PotRK09 name="VR4" layer="top" pcbX={0} pcbY={-3} pcbRotation={90} schX={-13} schY={0} />
    {[
      ["VR1", "POT1", "GPIO26_ADC0"],
      ["VR2", "POT2", "GPIO27_ADC1"],
      ["VR3", "POT3", "GPIO28_ADC2"],
      ["VR4", "POT4", "GPIO29_ADC3"],
    ].map(([vr, pot, gpio]) => (
      <>
        <trace from={`.${vr} > .CW`} to="net.V3V3" />
        <trace from={`.${vr} > .CCW`} to="net.GND" />
        <trace from={`.${vr} > .WIPER`} to={`net.${pot}`} />
        <trace from={`net.${pot}`} to={`.U1 > .${gpio}`} />
        <trace from={`.${vr} > .FRAME1`} to="net.GND" />
        <trace from={`.${vr} > .FRAME2`} to="net.GND" />
      </>
    ))}

    {/* --- 制御リンク (I2C0) / MIDI RX (GPIO1) --- */}
    <trace from=".U1 > .GPIO4" to="net.LINK_SDA" />
    <trace from=".U1 > .GPIO5" to="net.LINK_SCL" />
    <trace from=".U1 > .GPIO1" to="net.MIDI_RX" />

    {/* --- インジケータ LED (GPIO25)、前面 top 層 上端 (USB 右) --- */}
    <led name="LED1" color="green" footprint="0603" supplierPartNumbers={PN.ledGreen} layer="top" pcbX={8} pcbY={50} schX={11} schY={-3} />
    <resistor name="R6" resistance="1k" footprint="0402" supplierPartNumbers={PN.r1k} layer="bottom" pcbX={8} pcbY={45} schX={10} schY={-3} />
    <trace from=".U1 > .GPIO25" to=".R6 > .pin1" />
    <trace from=".R6 > .pin2" to=".LED1 > .anode" />
    <trace from=".LED1 > .cathode" to="net.GND" />

    {/* =================================================================
        コーデックブロック: WM8731 (背面・右ストリップ)
        ================================================================= */}
    <WM8731SEDS_RV name="U3" layer="bottom" pcbX={10} pcbY={28} pcbRotation={90} schX={20} schY={0} />
    <trace from=".U3 > .DBVDD" to="net.V3V3" />
    <trace from=".U3 > .DCVDD" to="net.V3V3" />
    <trace from=".U3 > .HPVDD" to="net.V3V3" />
    <trace from=".U3 > .DGND" to="net.GND" />
    <trace from=".U3 > .HPGND" to="net.GND" />
    <trace from=".U3 > .AGND" to="net.GND" />
    {/* AVDD 分離 + 10uF/100nF */}
    <resistor name="R7" resistance="10" footprint="0402" layer="bottom" pcbX={7} pcbY={37} schX={18} schY={4} />
    <capacitor name="C18" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={11} pcbY={37} schX={18} schY={3} />
    <trace from=".R7 > .pin1" to="net.V3V3" />
    <trace from=".R7 > .pin2" to=".U3 > .AVDD" />
    <trace from=".C18 > .pin1" to=".U3 > .AVDD" />
    <trace from=".C18 > .pin2" to="net.GND" />
    {/* デカップリング 100nF x4 */}
    <capacitor name="C19" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={7} pcbY={34} schX={22} schY={5} />
    <capacitor name="C20" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={13} pcbY={34} schX={22} schY={4} />
    <capacitor name="C21" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={7} pcbY={22} schX={22} schY={3} />
    <capacitor name="C22" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={13} pcbY={22} schX={22} schY={2} />
    <trace from=".C19 > .pin1" to=".U3 > .DBVDD" />
    <trace from=".C19 > .pin2" to="net.GND" />
    <trace from=".C20 > .pin1" to=".U3 > .DCVDD" />
    <trace from=".C20 > .pin2" to="net.GND" />
    <trace from=".C21 > .pin1" to=".U3 > .HPVDD" />
    <trace from=".C21 > .pin2" to="net.GND" />
    <trace from=".C22 > .pin1" to=".U3 > .AVDD" />
    <trace from=".C22 > .pin2" to="net.GND" />
    {/* VMID: 4.7uF + 100nF */}
    <capacitor name="C23" capacitance="4.7uF" footprint="0805" supplierPartNumbers={PN.c4u7} layer="bottom" pcbX={7} pcbY={19} schX={20} schY={-3} />
    <capacitor name="C24" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="bottom" pcbX={13} pcbY={19} schX={21} schY={-3} />
    <trace from=".C23 > .pin1" to=".U3 > .VMID" />
    <trace from=".C23 > .pin2" to="net.GND" />
    <trace from=".C24 > .pin1" to=".U3 > .VMID" />
    <trace from=".C24 > .pin2" to="net.GND" />
    {/* 制御モード + I2C + I2S */}
    <trace from=".U3 > .MODE" to="net.GND" />
    <trace from=".U3 > .CSB" to="net.GND" />
    <trace from=".U3 > .SDIN" to="net.CODEC_SDA" />
    <trace from=".U3 > .SCLK" to="net.CODEC_SCL" />
    <trace from=".U3 > .pin25" to="net.CODEC_MCLK" />
    <trace from=".U3 > .BCLK" to="net.CODEC_BCLK" />
    <trace from=".U3 > .DACLRC" to="net.CODEC_LRC" />
    <trace from=".U3 > .ADCLRC" to="net.CODEC_LRC" />
    <trace from=".U3 > .DACDAT" to="net.CODEC_DAC" />
    <trace from=".U3 > .ADCDAT" to="net.CODEC_ADC" />
    {/* ライン出力 -> AC 結合 10uF -> AUDIO_OUT */}
    <capacitor name="C25" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={7} pcbY={16} schX={24} schY={1} />
    <capacitor name="C26" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={11} pcbY={16} schX={24} schY={-1} />
    <trace from=".U3 > .LOUT" to=".C25 > .pin1" />
    <trace from=".C25 > .pin2" to="net.AUDIO_OUT_L" />
    <trace from=".U3 > .ROUT" to=".C26 > .pin1" />
    <trace from=".C26 > .pin2" to="net.AUDIO_OUT_R" />
    {/* TODO: LLINEIN/RLINEIN/MICIN/CLKOUT/XTO は NC */}

    {/* =================================================================
        DSP ブロック: STM32H750VBT6 (背面・中央バンド下側)
          QSPI: CLK=PB2 NCS=PB6 IO0=PD11 IO1=PD12 IO2=PE2 IO3=PD13
          I2S2: MCK=PC6 CK=PB13 WS=PB12 SD=PB15 SDI=PB14
          I2C1(codec): SCL=PB8 SDA=PB9 / I2C2(link): SCL=PB10 SDA=PB11
          USB: PA11/PA12 (未接続) / SWD: PA13/PA14 / HSE: PH0/PH1
        ================================================================= */}
    <STM32H750VBT6 name="U4" layer="bottom" pcbX={0} pcbY={-31} schX={40} schY={0} />
    <trace from=".U4 > .VDD1" to="net.V3V3" />
    <trace from=".U4 > .VDD2" to="net.V3V3" />
    <trace from=".U4 > .VDD3" to="net.V3V3" />
    <trace from=".U4 > .VDD4" to="net.V3V3" />
    <trace from=".U4 > .VDD5" to="net.V3V3" />
    <trace from=".U4 > .VSS1" to="net.GND" />
    <trace from=".U4 > .VSS2" to="net.GND" />
    <trace from=".U4 > .VSS3" to="net.GND" />
    <trace from=".U4 > .VSS4" to="net.GND" />
    <trace from=".U4 > .VSS5" to="net.GND" />
    <trace from=".U4 > .VBAT" to="net.V3V3" />
    {/* VDD デカップリング (小型0402): U4 真上・前面 top にグリッド */}
    <capacitor name="C27" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-4} pcbY={-24} schX={36} schY={6} />
    <capacitor name="C28" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-1} pcbY={-24} schX={36} schY={5} />
    <capacitor name="C29" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={2} pcbY={-24} schX={36} schY={4} />
    <capacitor name="C30" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={5.5} pcbY={-24} schX={36} schY={3} />
    <capacitor name="C31" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-4} pcbY={-27} schX={36} schY={2} />
    <capacitor name="C37" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-1} pcbY={-27} schX={44} schY={1} />
    <capacitor name="C40" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={2} pcbY={-27} schX={36} schY={-1} />
    <capacitor name="C44" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={5.5} pcbY={-27} schX={48} schY={2} />
    {[".C27", ".C28", ".C29", ".C30", ".C31"].map((c) => (
      <>
        <trace from={`${c} > .pin1`} to="net.V3V3" />
        <trace from={`${c} > .pin2`} to="net.GND" />
      </>
    ))}
    <trace from=".C37 > .pin1" to="net.V3V3" />
    <trace from=".C37 > .pin2" to="net.GND" />
    <trace from=".C40 > .pin1" to=".U4 > .VBAT" />
    <trace from=".C40 > .pin2" to="net.GND" />
    <trace from=".C44 > .pin1" to=".U4 > .NRST" />
    <trace from=".C44 > .pin2" to="net.GND" />

    {/* VDD バルク 10uF (右ストリップ上面) */}
    <capacitor name="C32" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="top" pcbX={9} pcbY={-22} schX={36} schY={1} />
    <capacitor name="C33" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="top" pcbX={13} pcbY={-22} schX={36} schY={0} />
    <trace from=".C32 > .pin1" to="net.V3V3" />
    <trace from=".C32 > .pin2" to="net.GND" />
    <trace from=".C33 > .pin1" to="net.V3V3" />
    <trace from=".C33 > .pin2" to="net.GND" />

    {/* --- コア LDO: VCAP1/VCAP2 = 2.2uF (右ストリップ上面) --- */}
    <capacitor name="C34" capacitance="2.2uF" footprint="0805" supplierPartNumbers={PN.c2u2} layer="top" pcbX={9} pcbY={-25} schX={44} schY={5} />
    <capacitor name="C35" capacitance="2.2uF" footprint="0805" supplierPartNumbers={PN.c2u2} layer="top" pcbX={13} pcbY={-25} schX={44} schY={4} />
    <trace from=".U4 > .VCAP1" to=".C34 > .pin1" />
    <trace from=".C34 > .pin2" to="net.GND" />
    <trace from=".U4 > .VCAP2" to=".C35 > .pin1" />
    <trace from=".C35 > .pin2" to="net.GND" />

    {/* --- アナログ電源: VDDA フェライト分離 --- */}
    <inductor name="FB1" inductance="600nH" footprint="0603" layer="top" pcbX={12} pcbY={-28} schX={44} schY={3} />
    <trace from=".FB1 > .pin1" to="net.V3V3" />
    <trace from=".FB1 > .pin2" to="net.VDDA" />
    <trace from=".U4 > .VDDA" to="net.VDDA" />
    <trace from=".U4 > .VSSA" to="net.GND" />
    <trace from=".U4 > .VREF_POS" to="net.VDDA" />
    <capacitor name="C36" capacitance="1uF" footprint="0402" supplierPartNumbers={PN.c1u} layer="top" pcbX={9} pcbY={-28} schX={44} schY={2} />
    <capacitor name="C38" capacitance="1uF" footprint="0402" supplierPartNumbers={PN.c1u} layer="top" pcbX={9} pcbY={-31} schX={44} schY={0} />
    <capacitor name="C39" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={12} pcbY={-31} schX={44} schY={1} />
    {[".C36", ".C38", ".C39"].map((c) => (
      <>
        <trace from={`${c} > .pin1`} to="net.VDDA" />
        <trace from={`${c} > .pin2`} to="net.GND" />
      </>
    ))}

    {/* --- HSE 12MHz 水晶 (右ストリップ上面 U4 横) --- */}
    <X322512MSB4SI name="Y2" layer="top" pcbX={10} pcbY={-35} schX={48} schY={-3} />
    <trace from=".U4 > .pin12" to=".Y2 > .OSC1" />
    <trace from=".U4 > .pin13" to=".Y2 > .OSC2" />
    <trace from=".Y2 > .GND1" to="net.GND" />
    <trace from=".Y2 > .GND2" to="net.GND" />
    <capacitor name="C42" capacitance="15pF" footprint="0402" supplierPartNumbers={PN.c15p} layer="top" pcbX={14} pcbY={-35} schX={48} schY={-4} />
    <capacitor name="C43" capacitance="15pF" footprint="0402" supplierPartNumbers={PN.c15p} layer="top" pcbX={10} pcbY={-38} schX={48} schY={-5} />
    <trace from=".C42 > .pin1" to=".Y2 > .OSC1" />
    <trace from=".C42 > .pin2" to="net.GND" />
    <trace from=".C43 > .pin1" to=".Y2 > .OSC2" />
    <trace from=".C43 > .pin2" to="net.GND" />

    {/* --- BOOT0: 10k プルダウン + 小型SMDタクト (USB DFU 起動用)。
           ボタン押下で BOOT0=High -> reset で ST/Daisy bootloader へ。 --- */}
    <resistor name="R8" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} layer="top" pcbX={-3} pcbY={-33} schX={48} schY={4} />
    <trace from=".R8 > .pin1" to=".U4 > .BOOT0" />
    <trace from=".R8 > .pin2" to="net.GND" />
    <TS_1187A_B_A_B name="SW3" layer="top" pcbX={11} pcbY={31} schX={49} schY={6} />
    <trace from=".SW3 > .pin1" to=".U4 > .BOOT0" />
    <trace from=".SW3 > .pin3" to=".U4 > .BOOT0" />
    <trace from=".SW3 > .pin2" to="net.V3V3" />
    <trace from=".SW3 > .pin4" to="net.V3V3" />

    {/* --- QSPI フラッシュ IS25LP064 (背面・右ストリップ U4 横) --- */}
    <IS25LP064D_JKLA3_TR name="U5" layer="bottom" pcbX={12} pcbY={-32} schX={52} schY={-2} />
    <trace from=".U4 > .PB2" to=".U5 > .SCK" />
    <trace from=".U4 > .PB6" to=".U5 > .CE" />
    <trace from=".U4 > .PD11" to=".U5 > .pin5" />
    <trace from=".U4 > .PD12" to=".U5 > .pin2" />
    <trace from=".U4 > .PE2" to=".U5 > .pin3" />
    <trace from=".U4 > .PD13" to=".U5 > .pin7" />
    <trace from=".U5 > .Vcc" to="net.V3V3" />
    <trace from=".U5 > .GND" to="net.GND" />
    <trace from=".U5 > .EP" to="net.GND" />
    <capacitor name="C41" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-2} pcbY={-30} schX={52} schY={-4} />
    <trace from=".C41 > .pin1" to="net.V3V3" />
    <trace from=".C41 > .pin2" to="net.GND" />

    {/* --- I2S2 / I2C --- */}
    <trace from=".U4 > .PC6" to="net.CODEC_MCLK" />
    <trace from=".U4 > .PB13" to="net.CODEC_BCLK" />
    <trace from=".U4 > .PB12" to="net.CODEC_LRC" />
    <trace from=".U4 > .PB15" to="net.CODEC_DAC" />
    <trace from=".U4 > .PB14" to="net.CODEC_ADC" />
    <trace from=".U4 > .PB8" to="net.CODEC_SCL" />
    <trace from=".U4 > .PB9" to="net.CODEC_SDA" />
    <trace from=".U4 > .PB10" to="net.LINK_SCL" />
    <trace from=".U4 > .PB11" to="net.LINK_SDA" />
    {/* I2C プルアップ (前面 top) */}
    <resistor name="R13" resistance="2.2k" footprint="0402" layer="top" pcbX={2} pcbY={-30} schX={42} schY={-6} />
    <resistor name="R14" resistance="2.2k" footprint="0402" layer="top" pcbX={5.5} pcbY={-30} schX={43} schY={-6} />
    <trace from=".R13 > .pin1" to="net.CODEC_SDA" />
    <trace from=".R13 > .pin2" to="net.V3V3" />
    <trace from=".R14 > .pin1" to="net.CODEC_SCL" />
    <trace from=".R14 > .pin2" to="net.V3V3" />

    {/* --- STM32 USB-C (横型・基板平行、背面・下端左コーナーにエッジ実装) ---
           STM32 は書き換え頻度が低いため前面垂直ではなく背面エッジに横型で配置。
           USB DFU で書き込む (BOOT0 ボタンで bootloader 起動)。SWD は廃止し
           PA13/PA14 は未接続 (必要なら将来テストパッドを追加)。
           ピン: VBUS=15,16 / GND=13,14,シェル1-4 / CC1=6 CC2=12 /
                 DP=8,10 / DM=7,9 / SBU=5,11(NC) */}
    <TYPE_C_31_M_12 name="J3" layer="bottom" pcbX={-15.3} pcbY={-51} schX={50} schY={4} />
    <trace from=".J3 > .pin15" to="net.VBUS_STM" />
    <trace from=".J3 > .pin16" to="net.VBUS_STM" />
    <trace from=".J3 > .pin13" to="net.GND" />
    <trace from=".J3 > .pin14" to="net.GND" />
    <trace from=".J3 > .pin1" to="net.GND" />
    <trace from=".J3 > .pin2" to="net.GND" />
    <trace from=".J3 > .pin3" to="net.GND" />
    <trace from=".J3 > .pin4" to="net.GND" />
    {/* CC1/CC2: 5.1k プルダウン (デバイス)。J3 上の余白に縦配置 */}
    <resistor name="R9" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} layer="bottom" pcbX={-17} pcbY={-42} schX={32} schY={-2} />
    <resistor name="R10" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} layer="bottom" pcbX={-17} pcbY={-44} schX={32} schY={-3} />
    <trace from=".J3 > .pin6" to=".R9 > .pin1" />
    <trace from=".R9 > .pin2" to="net.GND" />
    <trace from=".J3 > .pin12" to=".R10 > .pin1" />
    <trace from=".R10 > .pin2" to="net.GND" />
    {/* D+/D- (CC 反転対応で両側結線) -> STM32 PA12/PA11 */}
    <trace from=".J3 > .pin8" to="net.USB_STM_DP" />
    <trace from=".J3 > .pin10" to="net.USB_STM_DP" />
    <trace from=".J3 > .pin9" to="net.USB_STM_DM" />
    <trace from=".J3 > .pin7" to="net.USB_STM_DM" />
    <trace from="net.USB_STM_DP" to=".U4 > .PA12" />
    <trace from="net.USB_STM_DM" to=".U4 > .PA11" />
    {/* VBUS_STM を Schottky OR で VCC_5V へ (STM USB 単体でも基板給電) */}
    <B5819W name="D4" layer="bottom" pcbX={-17} pcbY={-46} schX={-9} schY={-12} />
    <trace from=".D4 > .pin1" to="net.VBUS_STM" />
    <trace from=".D4 > .pin2" to="net.VCC_5V" />

    {/* =================================================================
        電源ブロック: Eurorack +12V -> 5V -> 3.3V (背面・左ストリップ上側縦列)
        ================================================================= */}
    <EurorackPowerHeader name="J5" layer="bottom" pcbX={-10} pcbY={41} pcbRotation={90} schX={-9} schY={-6} />
    <trace from=".J5 > .P12V_A" to="net.VCC_12V" />
    <trace from=".J5 > .P12V_B" to="net.VCC_12V" />
    <trace from=".J5 > .GND_A" to="net.GND" />
    <trace from=".J5 > .GND_B" to="net.GND" />
    <trace from=".J5 > .GND_C" to="net.GND" />
    <trace from=".J5 > .GND_D" to="net.GND" />
    <trace from=".J5 > .GND_E" to="net.GND" />
    <trace from=".J5 > .GND_F" to="net.GND" />
    <A_1N4148WS name="D1" layer="bottom" pcbX={-12} pcbY={32} schX={-12} schY={-6} />
    <trace from=".D1 > .A" to="net.VCC_12V" />
    <trace from=".D1 > .K" to="net.REG5_VIN" />
    <capacitor name="C46" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={-8} pcbY={32} schX={-14} schY={-6} />
    <trace from=".C46 > .pin1" to="net.REG5_VIN" />
    <trace from=".C46 > .pin2" to="net.GND" />
    <AMS1117_5_0 name="U6" layer="bottom" pcbX={-10} pcbY={27} schX={-12} schY={-8} />
    <trace from=".U6 > .VIN" to="net.REG5_VIN" />
    <trace from=".U6 > .pin1" to="net.GND" />
    <trace from=".U6 > .pin2" to="net.VCC_5V_RACK" />
    <trace from=".U6 > .TAB" to="net.VCC_5V_RACK" />
    <capacitor name="C47" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={-10} pcbY={22} schX={-14} schY={-8} />
    <trace from=".C47 > .pin1" to="net.VCC_5V_RACK" />
    <trace from=".C47 > .pin2" to="net.GND" />
    <B5819W name="D2" layer="bottom" pcbX={-11} pcbY={19} schX={-9} schY={-9} />
    <B5819W name="D3" layer="bottom" pcbX={-11} pcbY={16} schX={-9} schY={-10} />
    <trace from=".D2 > .pin1" to="net.VCC_5V_RACK" />
    <trace from=".D2 > .pin2" to="net.VCC_5V" />
    <trace from=".D3 > .pin1" to="net.VBUS_RP" />
    <trace from=".D3 > .pin2" to="net.VCC_5V" />
    <capacitor name="C48" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={-16} pcbY={16} schX={-7} schY={-10} />
    <trace from=".C48 > .pin1" to="net.VCC_5V" />
    <trace from=".C48 > .pin2" to="net.GND" />
    <AMS1117_3_3 name="U7" layer="bottom" pcbX={-10} pcbY={9} schX={-12} schY={-11} />
    <trace from=".U7 > .VIN" to="net.VCC_5V" />
    <trace from=".U7 > .GND" to="net.GND" />
    <trace from=".U7 > .VOUT1" to="net.V3V3" />
    <trace from=".U7 > .VOUT2" to="net.V3V3" />
    <capacitor name="C49" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} layer="bottom" pcbX={-10} pcbY={4} schX={-14} schY={-11} />
    <trace from=".C49 > .pin1" to="net.V3V3" />
    <trace from=".C49 > .pin2" to="net.GND" />

    {/* =================================================================
        I/O ブロック: MIDI 入力(オプト) / MIDI THRU / AUDIO OUT
        ジャック x3 は前面 top 層 下端横列。支援部品は背面・左ストリップ下側。
        ================================================================= */}
    <Thonkiconn name="J6" label="MIDI IN" layer="top" pcbX={-10} pcbY={-48} schX={-20} schY={8} />
    <H11L1S_TA_ name="U8" layer="top" pcbX={-15} pcbY={-24} schX={-15} schY={9} />
    <resistor name="R15" resistance="220" footprint="0402" supplierPartNumbers={PN.r1k} layer="top" pcbX={-9} pcbY={-19} schX={-18} schY={9} />
    <A_1N4148WS name="D5" layer="top" pcbX={-9} pcbY={-28} schX={-18} schY={11} />
    <trace from=".J6 > .R" to=".R15 > .pin1" />
    <trace from=".R15 > .pin2" to=".U8 > .AN" />
    <trace from=".U8 > .CAT" to=".J6 > .T" />
    <trace from=".D5 > .K" to=".U8 > .AN" />
    <trace from=".D5 > .A" to=".U8 > .CAT" />
    <trace from=".U8 > .VCC" to="net.V3V3" />
    <trace from=".U8 > .GND" to="net.GND" />
    <capacitor name="C50" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-9} pcbY={-22} schX={-13} schY={11} />
    <trace from=".C50 > .pin1" to=".U8 > .VCC" />
    <trace from=".C50 > .pin2" to="net.GND" />
    <resistor name="R16" resistance="470" footprint="0402" layer="top" pcbX={-9} pcbY={-25} schX={-13} schY={9} />
    <trace from=".U8 > .VO" to=".R16 > .pin1" />
    <trace from=".R16 > .pin2" to="net.V3V3" />
    <trace from=".U8 > .VO" to="net.MIDI_RX" />

    {/* MIDI THRU: VO -> 74HC04 2段 -> 220 -> Tip */}
    <Thonkiconn name="J7" label="MIDI THRU" layer="top" pcbX={0} pcbY={-48} schX={-20} schY={14} />
    <A_74HC04D name="U9" layer="top" pcbX={-15} pcbY={-35} pcbRotation={90} schX={-15} schY={14} />
    <resistor name="R17" resistance="220" footprint="0402" supplierPartNumbers={PN.r1k} layer="top" pcbX={-9} pcbY={-31} schX={-18} schY={15} />
    <resistor name="R18" resistance="220" footprint="0402" supplierPartNumbers={PN.r1k} layer="top" pcbX={-9} pcbY={-34} schX={-18} schY={13} />
    <trace from=".U8 > .VO" to=".U9 > .1A" />
    <trace from=".U9 > .1Y" to=".U9 > .2A" />
    <trace from=".U9 > .2Y" to=".R18 > .pin1" />
    <trace from=".R18 > .pin2" to=".J7 > .T" />
    <trace from="net.V3V3" to=".R17 > .pin1" />
    <trace from=".R17 > .pin2" to=".J7 > .R" />
    <trace from=".J7 > .S" to="net.GND" />
    <trace from=".U9 > .VCC" to="net.V3V3" />
    <trace from=".U9 > .GND" to="net.GND" />
    <capacitor name="C51" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} layer="top" pcbX={-9} pcbY={-37} schX={-13} schY={16} />
    <trace from=".C51 > .pin1" to=".U9 > .VCC" />
    <trace from=".C51 > .pin2" to="net.GND" />
    <trace from=".U9 > .3A" to="net.GND" />
    <trace from=".U9 > .4A" to="net.GND" />
    <trace from=".U9 > .5A" to="net.GND" />
    <trace from=".U9 > .6A" to="net.GND" />

    {/* AUDIO OUT ジャック (WM8731 ライン出力 L/R)、前面 top 層 下端右 */}
    <Thonkiconn name="J8" label="AUDIO OUT" layer="top" pcbX={10} pcbY={-48} schX={28} schY={-6} />
    <trace from="net.AUDIO_OUT_L" to=".J8 > .T" />
    <trace from="net.AUDIO_OUT_R" to=".J8 > .R" />
    <trace from=".J8 > .S" to="net.GND" />

    {/* =================================================================
        6HP 両面配置 v2。残: 配線・ベタ・DRC
        ================================================================= */}
  </board>
)
