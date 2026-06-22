/**
 * Partch USB-C オーディオ / MIDI インターフェース (製造版 / PCBA)
 *
 * XMOS XU316-1024-QF60B (UAC2 4in/2out + USB-MIDI) + AK5554 4ch ADC + ES9038Q2M DAC。
 * バスパワー駆動。詳細仕様は docs/modules/usb-audio-interface.md を参照。
 *
 * 配置方針 (ユーザー指定 2026-06-22):
 *  - ジャック類はすべて同一面 (layer="top")。
 *  - 「左辺 (入力側)」に集約: ライン入力 IN 1/2, IN 3/4, MIDI IN, MIDI OUT, USB-C。
 *  - 「右辺」にはイヤホンで聞く出力 OUT L/R のみ (入力と反対側)。
 *  - USB-C は横置き (エッジ実装) の TYPE_C_31_M_12 (メス)。
 *  - ライン/MIDI ジャックはマル信 MJ-352W-O (3.5mm ステレオ・3 端子・スイッチなし・L 型・
 *    スルーホール、秋月 g108958)。Tip/Ring/Sleeve の 3 端子。手はんだ実装。
 *  - 余白を抑えるため基板は 100×82mm にコンパクト化。電源ツリー (U4〜U7) を最下段から
 *    U3 周辺・中央下の空き帯へ一列に引き上げ、U17↔U3 の隙間を埋めて高さを詰めた。
 *  - 全体を <group pcbY> で上方シフトして基板中央に再センタリング (schematic 座標は不変)。
 *
 * 重要な前提 / 申し送り (docs/modules/usb-audio-interface-handoff.md に詳述):
 *  - XMOS のポート (X0Dxx / X1Dxx) は「ソフトウェア定義」。本ファイルの機能割当は仮割当で、
 *    sw_usb_audio のポートマップと xcore.ai ポート表で検証・整合させる (TODO: PORTMAP)。
 *  - MJ-352W-O のフットプリント座標は図面の概略値。発注前に図面で要確認 (TODO: JACK_FP)。
 *  - autorouter は本密度では DRC クリーンにできない見込み。最終配線・ベタ・DRC は KiCad
 *    export 後に手作業。ガーバーは KiCad 経由 (既存ルール)。
 *  - buck のインダクタ/補償定数は TODO。代表値で配置のみ。
 */
import { XU316_1024_QF60B_C24 } from "./imports/XU316_1024_QF60B_C24"
import { AK5554VN } from "./imports/AK5554VN"
import { ES9038Q2M } from "./imports/ES9038Q2M"
import { TPS22918DBVR } from "./imports/TPS22918DBVR"
import { TPS62823DLCR } from "./imports/TPS62823DLCR"
import { TPS62913RPUR } from "./imports/TPS62913RPUR"
import { LT3045IDD_TRPBF } from "./imports/LT3045IDD_TRPBF"
import { LM27762DSSR } from "./imports/LM27762DSSR"
import { SX3M22_5792M20F30TNN } from "./imports/SX3M22_5792M20F30TNN"
import { SX3M24_576M20F30TNN } from "./imports/SX3M24_576M20F30TNN"
import { SN74LVC1G157DC_LX_ } from "./imports/SN74LVC1G157DC_LX_"
import { OPA1612AIDR } from "./imports/OPA1612AIDR"
import { TYPE_C_31_M_12 } from "./imports/TYPE_C_31_M_12"
import { USBLC6_2SC6 } from "./imports/USBLC6_2SC6"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_74HC04D } from "./imports/A_74HC04D"

const PN = {
  c100n: { jlcpcb: ["C14663"] },
  c1u: { jlcpcb: ["C15849"] },
  c10u: { jlcpcb: ["C15850"] },
  r100: { jlcpcb: ["C25076"] },
  r220: { jlcpcb: ["C25091"] },
  r1k: { jlcpcb: ["C21190"] },
  r2k2: { jlcpcb: ["C4190"] },
  r4k7: { jlcpcb: ["C25900"] },
  r5k1: { jlcpcb: ["C25905"] },
  r10k: { jlcpcb: ["C25804"] },
  r47k: { jlcpcb: ["C25819"] },
  ledGreen: { jlcpcb: ["C72043"] },
} as const

/**
 * マル信 MJ-352W-O 3.5mm ステレオミニジャック (3 端子・スイッチなし・L 型・スルーホール)。
 * 端子 1=Tip(L), 2=Ring(R), 3=Sleeve(GND)。本体 17.6(L)×11.5(W)×6(H) mm。3-φ0.8 ホール。
 * 手はんだ実装。座標は図面の概略値 (TODO: JACK_FP、発注前に要確認)。
 */
const jackPins = { pin1: ["TIP", "L"], pin2: ["RING", "R"], pin3: ["SLEEVE", "G"] } as const
const TRSJack = ({ label, ...props }: any) => (
  <chip
    {...props}
    pinLabels={jackPins}
    footprint={
      <footprint>
        <platedhole portHints={["pin1"]} shape="circle" holeDiameter="0.9mm" outerDiameter="1.6mm" pcbX={0} pcbY={1.05} />
        <platedhole portHints={["pin2"]} shape="circle" holeDiameter="0.9mm" outerDiameter="1.6mm" pcbX={4.8} pcbY={-1.05} />
        <platedhole portHints={["pin3"]} shape="circle" holeDiameter="0.9mm" outerDiameter="1.6mm" pcbX={-4.8} pcbY={-1.05} />
        <silkscreenrect pcbX={0} pcbY={0} width="17.6mm" height="11.5mm" />
        {label && <silkscreentext text={label} pcbX={0} pcbY={7} fontSize={1.0} />}
      </footprint>
    }
  />
)

export default () => (
  <board width="100mm" height="82mm" layers={4}>
   <group pcbY={-11}>
    {/* ============================================================
        USB-C (メス・横置き TYPE_C_31_M_12) ― 左辺 下
        VBUS=B4A9/A4B9, GND=A1B12/B1A12/EH, CC1=A5, CC2=B5, D+=A6/B6, D-=A7/B7
        ============================================================ */}
    {/* 開口部を左辺 (-x) 向きに = オーディオジャックと同じ向き。デフォルトは -y(下)向きなので 270° 回転 */}
    <TYPE_C_31_M_12 name="J1" layer="top" pcbRotation={270} pcbX={-45} pcbY={-20} schX={-60} schY={0} />
    <trace from=".J1 > .B4A9" to="net.VBUS" thickness="0.8mm" />
    <trace from=".J1 > .A4B9" to="net.VBUS" thickness="0.8mm" />
    <trace from=".J1 > .A1B12" to="net.GND" />
    <trace from=".J1 > .B1A12" to="net.GND" />
    <trace from=".J1 > .EH1" to="net.GND" />
    <trace from=".J1 > .EH2" to="net.GND" />
    <trace from=".J1 > .EH3" to="net.GND" />
    <trace from=".J1 > .EH4" to="net.GND" />
    <trace from=".J1 > .A6" to="net.USB_DP" />
    <trace from=".J1 > .B6" to="net.USB_DP" />
    <trace from=".J1 > .A7" to="net.USB_DM" />
    <trace from=".J1 > .B7" to="net.USB_DM" />
    <resistor name="Rcc1" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} pcbX={-32} pcbY={-14} schX={-56} schY={-6} />
    <resistor name="Rcc2" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} pcbX={-32} pcbY={-18} schX={-56} schY={-9} />
    <trace from=".J1 > .A5" to=".Rcc1 > .pin1" />
    <trace from=".Rcc1 > .pin2" to="net.GND" />
    <trace from=".J1 > .B5" to=".Rcc2 > .pin1" />
    <trace from=".Rcc2 > .pin2" to="net.GND" />

    {/* USB データ線 ESD 保護 */}
    <USBLC6_2SC6 name="U2" pcbX={-30} pcbY={-24} schX={-50} schY={4} />
    <trace from=".U2 > .pin1" to="net.USB_DP" />
    <trace from=".U2 > .pin6" to="net.USB_DP" />
    <trace from=".U2 > .pin3" to="net.USB_DM" />
    <trace from=".U2 > .pin4" to="net.USB_DM" />
    <trace from=".U2 > .GND" to="net.GND" />
    <trace from=".U2 > .VBUS" to="net.VBUS" />

    {/* ロードスイッチ + ソフトスタート */}
    <TPS22918DBVR name="U3" pcbX={-20} pcbY={-20} schX={-46} schY={0} />
    <trace from=".U3 > .VIN" to="net.VBUS" thickness="0.6mm" />
    <trace from=".U3 > .VOUT" to="net.V5F" thickness="0.6mm" />
    <trace from=".U3 > .GND" to="net.GND" />
    <trace from=".U3 > .ON" to="net.VBUS" />
    <capacitor name="Css" capacitance="10nF" footprint="0402" pcbX={-15} pcbY={-16} schX={-43} schY={-4} />
    <trace from=".U3 > .CT" to=".Css > .pin1" />
    <trace from=".Css > .pin2" to="net.GND" />
    <capacitor name="Cin5" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-26} pcbY={-20} schX={-46} schY={-8} />
    <trace from=".Cin5 > .pin1" to="net.VBUS" />
    <trace from=".Cin5 > .pin2" to="net.GND" />
    <capacitor name="Cf5a" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-26} pcbY={-24} schX={-42} schY={-8} />
    <trace from=".Cf5a > .pin1" to="net.V5F" />
    <trace from=".Cf5a > .pin2" to="net.GND" />

    {/* ============================================================
        電源ツリー ― U3 右隣・中央下の帯 (y≈-16) に一列。U17↔U3 の空きを埋める
        シーケンス: 3.3V + 1.8V を 0.9V より先に。VDDIOB18 を最後にしない。TODO(SEQ)
        ============================================================ */}
    {/* Buck 3.3V */}
    <TPS62913RPUR name="U4" pcbX={-3} pcbY={-16} schX={-30} schY={-20} />
    <trace from=".U4 > .VIN" to="net.V5F" thickness="0.5mm" />
    <trace from=".U4 > .VO" to="net.V3V3" thickness="0.5mm" />
    <trace from=".U4 > .PGND" to="net.GND" />
    <trace from=".U4 > .PSNS" to="net.V3V3" />
    <inductor name="L4" inductance="2.2uH" footprint="0806" pcbX={1} pcbY={-16} schX={-27} schY={-20} />
    <trace from=".U4 > .SW" to=".L4 > .pin1" thickness="0.5mm" />
    <trace from=".L4 > .pin2" to="net.V3V3" thickness="0.5mm" />
    <resistor name="R4t" resistance="31.6k" footprint="0402" pcbX={-3} pcbY={-12} schX={-24} schY={-18} />
    <resistor name="R4b" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={-3} pcbY={-20} schX={-24} schY={-22} />
    <trace from=".R4t > .pin1" to="net.V3V3" />
    <trace from=".R4t > .pin2" to=".U4 > .FB" />
    <trace from=".R4b > .pin1" to=".U4 > .FB" />
    <trace from=".R4b > .pin2" to="net.GND" />
    <capacitor name="C4i" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-7} pcbY={-16} schX={-30} schY={-24} />
    <trace from=".C4i > .pin1" to="net.V5F" />
    <trace from=".C4i > .pin2" to="net.GND" />
    <capacitor name="C4o" capacitance="22uF" footprint="0805" pcbX={1} pcbY={-20} schX={-24} schY={-24} />
    <trace from=".C4o > .pin1" to="net.V3V3" />
    <trace from=".C4o > .pin2" to="net.GND" />

    {/* Buck 1.8V */}
    <TPS62913RPUR name="U5" pcbX={11} pcbY={-16} schX={-14} schY={-20} />
    <trace from=".U5 > .VIN" to="net.V5F" thickness="0.5mm" />
    <trace from=".U5 > .VO" to="net.V1V8" thickness="0.5mm" />
    <trace from=".U5 > .PGND" to="net.GND" />
    <trace from=".U5 > .PSNS" to="net.V1V8" />
    <inductor name="L5" inductance="2.2uH" footprint="0806" pcbX={15} pcbY={-16} schX={-11} schY={-20} />
    <trace from=".U5 > .SW" to=".L5 > .pin1" thickness="0.5mm" />
    <trace from=".L5 > .pin2" to="net.V1V8" thickness="0.5mm" />
    <resistor name="R5t" resistance="12.4k" footprint="0402" pcbX={11} pcbY={-12} schX={-8} schY={-18} />
    <resistor name="R5b" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={11} pcbY={-20} schX={-8} schY={-22} />
    <trace from=".R5t > .pin1" to="net.V1V8" />
    <trace from=".R5t > .pin2" to=".U5 > .FB" />
    <trace from=".R5b > .pin1" to=".U5 > .FB" />
    <trace from=".R5b > .pin2" to="net.GND" />
    <capacitor name="C5i" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={7} pcbY={-16} schX={-14} schY={-24} />
    <trace from=".C5i > .pin1" to="net.V5F" />
    <trace from=".C5i > .pin2" to="net.GND" />
    <capacitor name="C5o" capacitance="22uF" footprint="0805" pcbX={15} pcbY={-20} schX={-8} schY={-24} />
    <trace from=".C5o > .pin1" to="net.V1V8" />
    <trace from=".C5o > .pin2" to="net.GND" />

    {/* Buck 0.9V コア */}
    <TPS62823DLCR name="U6" pcbX={25} pcbY={-16} schX={2} schY={-20} />
    <trace from=".U6 > .VIN" to="net.V5F" thickness="0.5mm" />
    <trace from=".U6 > .EN" to="net.V3V3" />
    <trace from=".U6 > .PGND" to="net.GND" />
    <trace from=".U6 > .AGND" to="net.GND" />
    <inductor name="L6" inductance="1uH" footprint="0806" pcbX={29} pcbY={-16} schX={5} schY={-20} />
    <trace from=".U6 > .SW" to=".L6 > .pin1" thickness="0.5mm" />
    <trace from=".L6 > .pin2" to="net.V0V9" thickness="0.5mm" />
    <resistor name="R6t" resistance="5k" footprint="0402" pcbX={25} pcbY={-12} schX={8} schY={-18} />
    <resistor name="R6b" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={25} pcbY={-20} schX={8} schY={-22} />
    <trace from=".R6t > .pin1" to="net.V0V9" />
    <trace from=".R6t > .pin2" to=".U6 > .FB" />
    <trace from=".R6b > .pin1" to=".U6 > .FB" />
    <trace from=".R6b > .pin2" to="net.GND" />
    <capacitor name="C6i" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={21} pcbY={-16} schX={2} schY={-24} />
    <trace from=".C6i > .pin1" to="net.V5F" />
    <trace from=".C6i > .pin2" to="net.GND" />
    <capacitor name="C6o" capacitance="22uF" footprint="0805" pcbX={29} pcbY={-20} schX={8} schY={-24} />
    <trace from=".C6o > .pin1" to="net.V0V9" />
    <trace from=".C6o > .pin2" to="net.GND" />

    {/* LDO: DAC アナログ 3.3V */}
    <LT3045IDD_TRPBF name="U7" pcbX={39} pcbY={-16} schX={22} schY={-20} />
    <trace from=".U7 > .IN1" to="net.V5F" />
    <trace from=".U7 > .IN2" to="net.V5F" />
    <trace from=".U7 > .OUT" to="net.VDAC3V3" />
    <trace from=".U7 > .OUTS" to="net.VDAC3V3" />
    <trace from=".U7 > .GND" to="net.GND" />
    <resistor name="R7set" resistance="33k" footprint="0402" pcbX={43} pcbY={-13} schX={25} schY={-18} />
    <trace from=".U7 > .SET" to=".R7set > .pin1" />
    <trace from=".R7set > .pin2" to="net.GND" />
    <resistor name="R7ilim" resistance="20k" footprint="0402" pcbX={43} pcbY={-19} schX={25} schY={-22} />
    <trace from=".U7 > .ILIM" to=".R7ilim > .pin1" />
    <trace from=".R7ilim > .pin2" to="net.GND" />
    <capacitor name="C7o" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={35} pcbY={-16} schX={28} schY={-22} />
    <trace from=".C7o > .pin1" to="net.VDAC3V3" />
    <trace from=".C7o > .pin2" to="net.GND" />

    {/* LDO: クロック専用 3.3V ― 上部中央 */}
    <LT3045IDD_TRPBF name="U8" pcbX={15} pcbY={40} schX={22} schY={20} />
    <trace from=".U8 > .IN1" to="net.V5F" />
    <trace from=".U8 > .IN2" to="net.V5F" />
    <trace from=".U8 > .OUT" to="net.VCLK" />
    <trace from=".U8 > .OUTS" to="net.VCLK" />
    <trace from=".U8 > .GND" to="net.GND" />
    <resistor name="R8set" resistance="33k" footprint="0402" pcbX={18} pcbY={42} schX={25} schY={22} />
    <trace from=".U8 > .SET" to=".R8set > .pin1" />
    <trace from=".R8set > .pin2" to="net.GND" />
    <resistor name="R8ilim" resistance="20k" footprint="0402" pcbX={18} pcbY={38} schX={25} schY={18} />
    <trace from=".U8 > .ILIM" to=".R8ilim > .pin1" />
    <trace from=".R8ilim > .pin2" to="net.GND" />
    <capacitor name="C8o" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={11} pcbY={40} schX={28} schY={20} />
    <trace from=".C8o > .pin1" to="net.VCLK" />
    <trace from=".C8o > .pin2" to="net.GND" />

    {/* ± チャージポンプ LDO (LM27762) ― 右中央。TODO(LM27762): 負側未結線 */}
    <LM27762DSSR name="U9" pcbX={24} pcbY={2} schX={22} schY={0} />
    <trace from=".U9 > .VIN" to="net.V5F" />
    <trace from=".U9 > .GND" to="net.GND" />
    <trace from=".U9 > .EN_POS" to="net.V5F" />
    <trace from=".U9 > .OUT_POS" to="net.VOP_POS" />
    <resistor name="R9fb1" resistance="100k" footprint="0402" pcbX={28} pcbY={0} schX={25} schY={3} />
    <trace from=".U9 > .FB_POS" to=".R9fb1 > .pin1" />
    <trace from=".R9fb1 > .pin2" to="net.GND" />
    <capacitor name="C9p" capacitance="2.2uF" footprint="0603" pcbX={19} pcbY={2} schX={28} schY={2} />
    <trace from=".C9p > .pin1" to="net.VOP_POS" />
    <trace from=".C9p > .pin2" to="net.GND" />

    {/* ============================================================
        クロック: デュアル XO → 2:1 mux → MCLK ― 上部中央
        ============================================================ */}
    <SX3M22_5792M20F30TNN name="X1" pcbX={6} pcbY={46} schX={40} schY={10} />
    <trace from=".X1 > .VDD" to="net.VCLK" />
    <trace from=".X1 > .GND" to="net.GND" />
    <trace from=".X1 > .pin1" to="net.MCLK_4410" />
    <capacitor name="Cx1" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={10} pcbY={48} schX={40} schY={13} />
    <trace from=".Cx1 > .pin1" to="net.VCLK" />
    <trace from=".Cx1 > .pin2" to="net.GND" />
    <SX3M24_576M20F30TNN name="X2" pcbX={6} pcbY={36} schX={40} schY={4} />
    <trace from=".X2 > .VDD" to="net.VCLK" />
    <trace from=".X2 > .GND" to="net.GND" />
    <trace from=".X2 > .pin1" to="net.MCLK_4800" />
    <capacitor name="Cx2" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={10} pcbY={33} schX={40} schY={1} />
    <trace from=".Cx2 > .pin1" to="net.VCLK" />
    <trace from=".Cx2 > .pin2" to="net.GND" />
    <SN74LVC1G157DC_LX_ name="U10" pcbX={0} pcbY={41} schX={46} schY={7} />
    <trace from=".U10 > .I0" to="net.MCLK_4800" />
    <trace from=".U10 > .I1" to="net.MCLK_4410" />
    <trace from=".U10 > .S" to="net.MCLK_SEL" />
    <trace from=".U10 > .Y" to="net.MCLK" />
    <trace from=".U10 > .VCC" to="net.VCLK" />
    <trace from=".U10 > .GND" to="net.GND" />
    <capacitor name="Cu10" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={0} pcbY={45} schX={46} schY={10} />
    <trace from=".Cu10 > .pin1" to="net.VCLK" />
    <trace from=".Cu10 > .pin2" to="net.GND" />
    <resistor name="Rsel" resistance="100k" footprint="0402" supplierPartNumbers={PN.r47k} pcbX={-4} pcbY={43} schX={49} schY={10} />
    <trace from=".Rsel > .pin1" to="net.MCLK_SEL" />
    <trace from=".Rsel > .pin2" to="net.GND" />

    {/* ============================================================
        XMOS XU316-1024-QF60B (中央)。ポート割当は仮 (TODO: PORTMAP)
        ============================================================ */}
    <XU316_1024_QF60B_C24 name="U1" pcbX={-4} pcbY={14} schX={0} schY={0} />
    <trace from=".U1 > .VDD1" to="net.V0V9" />
    <trace from=".U1 > .VDD2" to="net.V0V9" />
    <trace from=".U1 > .VDD3" to="net.V0V9" />
    <trace from=".U1 > .VDD4" to="net.V0V9" />
    <trace from=".U1 > .VDD5" to="net.V0V9" />
    <trace from=".U1 > .VDD6" to="net.V0V9" />
    <trace from=".U1 > .VDD7" to="net.V0V9" />
    <trace from=".U1 > .VDD8" to="net.V0V9" />
    <trace from=".U1 > .VDD9" to="net.V0V9" />
    <trace from=".U1 > .VDD10" to="net.V0V9" />
    <trace from=".U1 > .VDD11" to="net.V0V9" />
    <trace from=".U1 > .VDD12" to="net.V0V9" />
    <trace from=".U1 > .VDDIOL" to="net.V3V3" />
    <trace from=".U1 > .VDDIOR" to="net.V3V3" />
    <trace from=".U1 > .VDDIOT" to="net.V3V3" />
    <trace from=".U1 > .VDDIOB181" to="net.V1V8" />
    <trace from=".U1 > .VDDIOB182" to="net.V1V8" />
    <trace from=".U1 > .USB_VDD33" to="net.V3V3" />
    <trace from=".U1 > .USB_VDD18" to="net.V1V8" />
    <trace from=".U1 > .USB_DP" to="net.USB_DP" />
    <trace from=".U1 > .USB_DM" to="net.USB_DM" />
    <resistor name="Rpll" resistance="4.7" footprint="0402" pcbX={-4} pcbY={23} schX={-6} schY={9} />
    <trace from=".Rpll > .pin1" to="net.V0V9" />
    <trace from=".Rpll > .pin2" to=".U1 > .PLL_AVDD" />
    <capacitor name="Cpll" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-1} pcbY={23} schX={-4} schY={9} />
    <trace from=".Cpll > .pin1" to=".U1 > .PLL_AVDD" />
    <trace from=".Cpll > .pin2" to="net.GND" />
    <trace from=".U1 > .VSS" to="net.GND" />
    <resistor name="Rrst" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={-9} pcbY={23} schX={-12} schY={9} />
    <trace from=".Rrst > .pin1" to="net.V3V3" />
    <trace from=".Rrst > .pin2" to=".U1 > .RST_N" />
    <trace from=".U1 > .XIN" to="net.MCLK" />
    <trace from=".U1 > .X0D00" to="net.I2S_BCLK" />
    <trace from=".U1 > .X0D01" to="net.I2S_LRCK" />
    <trace from=".U1 > .X0D11" to="net.I2S_DAC" />
    <trace from=".U1 > .X1D00" to="net.I2S_ADC1" />
    <trace from=".U1 > .X1D01" to="net.I2S_ADC2" />
    <trace from=".U1 > .X0D10" to="net.I2C_SCL" />
    <trace from=".U1 > .X0D05" to="net.I2C_SDA" />
    <trace from=".U1 > .X0D07" to="net.MCLK_SEL" />
    <trace from=".U1 > .X1D09" to="net.MIDI_RX" />
    <trace from=".U1 > .X1D10" to="net.MIDI_TX" />
    <trace from=".U1 > .X1D11" to="net.MON_BTN" />
    <trace from=".U1 > .X0D04" to="net.MON_LED" />
    <trace from=".U1 > .X0D06" to="net.ADC_PDN" />
    <trace from=".U1 > .X0D29" to="net.DAC_RST" />
    <capacitor name="Cu1a" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-11} pcbY={8} schX={-8} schY={-6} />
    <trace from=".Cu1a > .pin1" to="net.V0V9" />
    <trace from=".Cu1a > .pin2" to="net.GND" />
    <capacitor name="Cu1b" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-8} pcbY={8} schX={-5} schY={-6} />
    <trace from=".Cu1b > .pin1" to="net.V3V3" />
    <trace from=".Cu1b > .pin2" to="net.GND" />
    <capacitor name="Cu1c" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-5} pcbY={8} schX={-2} schY={-6} />
    <trace from=".Cu1c > .pin1" to="net.V1V8" />
    <trace from=".Cu1c > .pin2" to="net.GND" />
    <capacitor name="Cu1bulk" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-1} pcbY={8} schX={1} schY={-6} />
    <trace from=".Cu1bulk > .pin1" to="net.V0V9" />
    <trace from=".Cu1bulk > .pin2" to="net.GND" />
    <resistor name="Ri2c1" resistance="2.2k" footprint="0402" supplierPartNumbers={PN.r2k2} pcbX={3} pcbY={8} schX={6} schY={-6} />
    <resistor name="Ri2c2" resistance="2.2k" footprint="0402" supplierPartNumbers={PN.r2k2} pcbX={6} pcbY={8} schX={9} schY={-6} />
    <trace from=".Ri2c1 > .pin1" to="net.I2C_SCL" />
    <trace from=".Ri2c1 > .pin2" to="net.V3V3" />
    <trace from=".Ri2c2 > .pin1" to="net.I2C_SDA" />
    <trace from=".Ri2c2 > .pin2" to="net.V3V3" />

    {/* ============================================================
        AK5554 4ch ADC ― 左上。AVDD=5V(V5F), TVDD=3.3V(LDOE=H)
        ============================================================ */}
    <AK5554VN name="U11" pcbX={-17} pcbY={36} schX={-30} schY={20} />
    <trace from=".U11 > .AVDD" to="net.V5F" />
    <trace from=".U11 > .AVSS" to="net.GND" />
    <trace from=".U11 > .VREFH1" to="net.V5F" />
    <trace from=".U11 > .VREFH2" to="net.V5F" />
    <trace from=".U11 > .VREFL1" to="net.GND" />
    <trace from=".U11 > .VREFL2" to="net.GND" />
    <trace from=".U11 > .NC1" to="net.GND" />
    <trace from=".U11 > .NC2" to="net.GND" />
    <trace from=".U11 > .TVDD" to="net.V3V3" />
    <trace from=".U11 > .DVSS" to="net.GND" />
    <capacitor name="C11ldo" capacitance="1uF" footprint="0402" supplierPartNumbers={PN.c1u} pcbX={-10} pcbY={30} schX={-26} schY={26} />
    <trace from=".U11 > .VDD18" to=".C11ldo > .pin1" />
    <trace from=".C11ldo > .pin2" to="net.GND" />
    <capacitor name="C11ref1" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-24} pcbY={37} schX={-34} schY={26} />
    <trace from=".C11ref1 > .pin1" to="net.V5F" />
    <trace from=".C11ref1 > .pin2" to="net.GND" />
    <capacitor name="C11av" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-13} pcbY={43} schX={-37} schY={23} />
    <trace from=".C11av > .pin1" to="net.V5F" />
    <trace from=".C11av > .pin2" to="net.GND" />
    <capacitor name="C11tv" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-27} pcbY={33} schX={-23} schY={23} />
    <trace from=".C11tv > .pin1" to="net.V3V3" />
    <trace from=".C11tv > .pin2" to="net.GND" />
    <trace from=".U11 > .MCLK" to="net.MCLK" />
    <trace from=".U11 > .PDN" to="net.ADC_PDN" />
    <trace from=".U11 > .pin25" to="net.I2S_BCLK" />
    <trace from=".U11 > .pin26" to="net.I2S_LRCK" />
    <trace from=".U11 > .pin28" to="net.I2S_ADC1" />
    <trace from=".U11 > .pin29" to="net.I2S_ADC2" />
    <trace from=".U11 > .pin27" to="net.GND" />
    <trace from=".U11 > .I2C" to="net.V3V3" />
    <trace from=".U11 > .pin41" to="net.GND" />
    <trace from=".U11 > .pin31" to="net.I2C_SDA" />
    <trace from=".U11 > .pin33" to="net.I2C_SCL" />
    <trace from=".U11 > .pin32" to="net.GND" />
    <trace from=".U11 > .pin34" to="net.GND" />
    <trace from=".U11 > .pin37" to="net.V3V3" />
    <trace from=".U11 > .pin38" to="net.GND" />
    <trace from=".U11 > .pin35" to="net.GND" />
    <trace from=".U11 > .pin36" to="net.GND" />
    <trace from=".U11 > .ODP" to="net.GND" />
    <trace from=".U11 > .DP" to="net.GND" />
    <trace from=".U11 > .TDM0" to="net.GND" />
    <trace from=".U11 > .TDM1" to="net.GND" />
    <trace from=".U11 > .pin44" to="net.V3V3" />
    <trace from=".U11 > .LDOE" to="net.V3V3" />
    <trace from=".U11 > .TEST" to="net.GND" />
    <trace from=".U11 > .MSN" to="net.GND" />
    <trace from=".U11 > .PW0" to="net.GND" />
    <trace from=".U11 > .PW1" to="net.GND" />
    <trace from=".U11 > .PW2" to="net.GND" />
    <trace from=".U11 > .EP" to="net.GND" />

    {/* ============================================================
        ライン入力フロントエンド: IN 1/2, IN 3/4 (左辺) → opamp → AK5554
        TODO(AFE): 反転側 (AINxN) 未結線。
        ============================================================ */}
    <TRSJack name="J2" label="IN 1/2" layer="top" pcbX={-41} pcbY={41} schX={-58} schY={24} />
    <TRSJack name="J3" label="IN 3/4" layer="top" pcbX={-41} pcbY={27} schX={-58} schY={16} />
    <trace from=".J2 > .SLEEVE" to="net.GND" />
    <trace from=".J3 > .SLEEVE" to="net.GND" />
    <capacitor name="Cin1" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-31} pcbY={45} schX={-54} schY={26} />
    <capacitor name="Cin2" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-31} pcbY={40} schX={-54} schY={22} />
    <capacitor name="Cin3" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-31} pcbY={26} schX={-54} schY={18} />
    <capacitor name="Cin4" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-31} pcbY={21} schX={-54} schY={14} />
    <trace from=".J2 > .TIP" to=".Cin1 > .pin1" />
    <trace from=".J2 > .RING" to=".Cin2 > .pin1" />
    <trace from=".J3 > .TIP" to=".Cin3 > .pin1" />
    <trace from=".J3 > .RING" to=".Cin4 > .pin1" />
    <trace from=".Cin1 > .pin2" to="net.AIN1_SE" />
    <trace from=".Cin2 > .pin2" to="net.AIN2_SE" />
    <trace from=".Cin3 > .pin2" to="net.AIN3_SE" />
    <trace from=".Cin4 > .pin2" to="net.AIN4_SE" />
    <OPA1612AIDR name="U12" pcbX={-25} pcbY={45} schX={-46} schY={22} />
    <trace from=".U12 > .V_POS" to="net.VOP_POS" />
    <trace from=".U12 > .V_NEG" to="net.VOP_NEG" />
    <trace from=".U12 > .+INA" to="net.AIN1_SE" />
    <trace from=".U12 > .OUTA" to=".U12 > .-INA" />
    <trace from=".U12 > .OUTA" to="net.AIN1P" />
    <trace from=".U12 > .+INB" to="net.AIN2_SE" />
    <trace from=".U12 > .OUTB" to=".U12 > .-INB" />
    <trace from=".U12 > .OUTB" to="net.AIN2P" />
    <OPA1612AIDR name="U13" pcbX={-26} pcbY={23} schX={-46} schY={16} />
    <trace from=".U13 > .V_POS" to="net.VOP_POS" />
    <trace from=".U13 > .V_NEG" to="net.VOP_NEG" />
    <trace from=".U13 > .+INA" to="net.AIN3_SE" />
    <trace from=".U13 > .OUTA" to=".U13 > .-INA" />
    <trace from=".U13 > .OUTA" to="net.AIN3P" />
    <trace from=".U13 > .+INB" to="net.AIN4_SE" />
    <trace from=".U13 > .OUTB" to=".U13 > .-INB" />
    <trace from=".U13 > .OUTB" to="net.AIN4P" />
    <trace from=".U11 > .AIN1P" to="net.AIN1P" />
    <trace from=".U11 > .AIN2P" to="net.AIN2P" />
    <trace from=".U11 > .AIN3P" to="net.AIN3P" />
    <trace from=".U11 > .AIN4P" to="net.AIN4P" />

    {/* ============================================================
        MIDI in (フォトカプラ絶縁) / out (74HC04 バッファ) ― 左辺 (入力側)
        ============================================================ */}
    <TRSJack name="J5" label="MIDI IN" layer="top" pcbX={-41} pcbY={13} schX={56} schY={6} />
    <H11L1S_TA_ name="U16" pcbX={-24} pcbY={12} schX={50} schY={6} />
    <resistor name="Rmidi1" resistance="220" footprint="0402" supplierPartNumbers={PN.r220} pcbX={-30} pcbY={15} schX={53} schY={9} />
    <trace from=".J5 > .RING" to=".Rmidi1 > .pin1" />
    <trace from=".Rmidi1 > .pin2" to=".U16 > .AN" />
    <trace from=".J5 > .TIP" to=".U16 > .CAT" />
    <trace from=".U16 > .VCC" to="net.V3V3" />
    <trace from=".U16 > .GND" to="net.GND" />
    <trace from=".U16 > .VO" to="net.MIDI_RX" />
    <resistor name="Rmidi2" resistance="1k" footprint="0402" supplierPartNumbers={PN.r1k} pcbX={-30} pcbY={9} schX={47} schY={9} />
    <trace from=".Rmidi2 > .pin1" to="net.V3V3" />
    <trace from=".Rmidi2 > .pin2" to="net.MIDI_RX" />

    <TRSJack name="J6" label="MIDI OUT" layer="top" pcbX={-41} pcbY={-1} schX={56} schY={-2} />
    <A_74HC04D name="U17" pcbX={-23} pcbY={-4} schX={50} schY={0} />
    <trace from=".U17 > .VCC" to="net.V3V3" />
    <trace from=".U17 > .GND" to="net.GND" />
    <trace from=".U17 > .1A" to="net.MIDI_TX" />
    <trace from=".U17 > .1Y" to="net.MIDI_TX_B" />
    <trace from=".U17 > .2A" to="net.MIDI_TX_B" />
    <resistor name="Rmo1" resistance="33" footprint="0402" pcbX={-30} pcbY={-2} schX={53} schY={-2} />
    <resistor name="Rmo2" resistance="10" footprint="0402" pcbX={-30} pcbY={-7} schX={53} schY={-4} />
    <trace from=".U17 > .2Y" to=".Rmo1 > .pin1" />
    <trace from=".Rmo1 > .pin2" to=".J6 > .RING" />
    <trace from=".Rmo2 > .pin1" to="net.V3V3" />
    <trace from=".Rmo2 > .pin2" to=".J6 > .TIP" />
    <trace from=".J5 > .SLEEVE" to="net.GND" />
    <trace from=".J6 > .SLEEVE" to="net.GND" />

    {/* ============================================================
        ES9038Q2M DAC + 出力段 ― 右中央。I2S: XI=MCLK, DATA_CLK=BCLK, DATA1=data, FSYNC=LRCK
        ============================================================ */}
    <ES9038Q2M name="U14" pcbX={24} pcbY={30} schX={20} schY={4} />
    <trace from=".U14 > .AVCC_L" to="net.VDAC3V3" />
    <trace from=".U14 > .AVCC_R" to="net.VDAC3V3" />
    <trace from=".U14 > .VCCA1" to="net.VDAC3V3" />
    <trace from=".U14 > .VCCA2" to="net.VDAC3V3" />
    <trace from=".U14 > .DVCC" to="net.V3V3" />
    <trace from=".U14 > .DVDD" to="net.V1V8" />
    <trace from=".U14 > .AGND_L" to="net.GND" />
    <trace from=".U14 > .AGND_R" to="net.GND" />
    <trace from=".U14 > .DGND" to="net.GND" />
    <trace from=".U14 > .EP" to="net.GND" />
    <trace from=".U14 > .XI" to="net.MCLK" />
    <trace from=".U14 > .DATA_CLK" to="net.I2S_BCLK" />
    <trace from=".U14 > .DATA1" to="net.I2S_DAC" />
    <trace from=".U14 > .FSYNC" to="net.I2S_LRCK" />{/* TODO(DAC): I2S WS のピンを確認 */}
    <trace from=".U14 > .SCL" to="net.I2C_SCL" />
    <trace from=".U14 > .SDA" to="net.I2C_SDA" />
    <trace from=".U14 > .ADDR" to="net.GND" />
    <trace from=".U14 > .RESETB" to="net.DAC_RST" />
    <capacitor name="C14a" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={30} pcbY={33} schX={24} schY={7} />
    <trace from=".C14a > .pin1" to="net.VDAC3V3" />
    <trace from=".C14a > .pin2" to="net.GND" />
    <capacitor name="C14b" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={18} pcbY={34} schX={24} schY={1} />
    <trace from=".C14b > .pin1" to="net.VDAC3V3" />
    <trace from=".C14b > .pin2" to="net.GND" />
    <capacitor name="C14d" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={30} pcbY={27} schX={16} schY={7} />
    <trace from=".C14d > .pin1" to="net.V1V8" />
    <trace from=".C14d > .pin2" to="net.GND" />
    {/* 出力段: 差動 → opamp 差動→SE LPF → AC カップル → TRS out。TODO(OUT): LPF 定数 */}
    <OPA1612AIDR name="U15" pcbX={26} pcbY={16} schX={34} schY={-6} />
    <trace from=".U15 > .V_POS" to="net.VOP_POS" />
    <trace from=".U15 > .V_NEG" to="net.VOP_NEG" />
    <trace from=".U14 > .DACL" to=".U15 > .+INA" />
    <trace from=".U14 > .DACLB" to=".U15 > .-INA" />
    <trace from=".U15 > .OUTA" to="net.AOUT_L" />
    <trace from=".U14 > .DACR" to=".U15 > .+INB" />
    <trace from=".U14 > .DACRB" to=".U15 > .-INB" />
    <trace from=".U15 > .OUTB" to="net.AOUT_R" />
    {/* 出力ジャック (右辺、イヤホン用) */}
    <TRSJack name="J4" label="OUT L/R" layer="top" pcbX={41} pcbY={30} schX={50} schY={-6} />
    <capacitor name="Cout1" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={33} pcbY={18} schX={46} schY={-4} />
    <capacitor name="Cout2" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={33} pcbY={14} schX={46} schY={-8} />
    <trace from=".U15 > .OUTA" to=".Cout1 > .pin1" />
    <trace from=".Cout1 > .pin2" to=".J4 > .TIP" />
    <trace from=".U15 > .OUTB" to=".Cout2 > .pin1" />
    <trace from=".Cout2 > .pin2" to=".J4 > .RING" />
    <trace from=".J4 > .SLEEVE" to="net.GND" />

    {/* ============================================================
        UI: モニタ ON/OFF トグルボタン + LED ― 中央
        ============================================================ */}
    <led name="D1" footprint="0805" color="green" supplierPartNumbers={PN.ledGreen} pcbX={2} pcbY={-2} schX={10} schY={14} />
    <resistor name="Rled" resistance="1k" footprint="0402" supplierPartNumbers={PN.r1k} pcbX={-1} pcbY={-2} schX={7} schY={14} />
    <trace from=".U1 > .X0D04" to=".Rled > .pin1" />
    <trace from=".Rled > .pin2" to=".D1 > .pin1" />
    <trace from=".D1 > .pin2" to="net.GND" />
    <chip name="SW1" footprint="0402" pinLabels={{ pin1: ["A"], pin2: ["B"] }} pcbX={-4} pcbY={-2} schX={4} schY={14} />
    <trace from=".SW1 > .A" to="net.MON_BTN" />
    <trace from=".SW1 > .B" to="net.GND" />
    <resistor name="Rbtn" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={-7} pcbY={-2} schX={1} schY={14} />
    <trace from=".Rbtn > .pin1" to="net.MON_BTN" />
    <trace from=".Rbtn > .pin2" to="net.V3V3" />
   </group>
  </board>
)
