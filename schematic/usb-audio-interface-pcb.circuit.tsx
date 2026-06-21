/**
 * Partch USB-C オーディオ / MIDI インターフェース (製造版 / PCBA)
 *
 * XMOS XU316-1024-QF60B (UAC2 4in/2out + USB-MIDI) + AK5554 4ch ADC + ES9038Q2M DAC。
 * バスパワー駆動。詳細仕様は docs/modules/usb-audio-interface.md を参照。
 *
 * 重要な前提 / 申し送り (docs/modules/usb-audio-interface-handoff.md に詳述):
 *  - XMOS のポート (X0Dxx / X1Dxx) は「ソフトウェア定義」。本ファイルの機能割当は
 *    plausible な仮割当であり、sw_usb_audio のポートマップと xcore.ai ポート表で
 *    検証・整合させる必要がある (TODO: PORTMAP)。
 *  - autorouter は本密度では DRC クリーンにできない見込み (v3 基板の知見)。最終配線・
 *    ベタ・DRC は KiCad export 後に手作業で行う前提。ガーバーは KiCad 経由 (既存ルール)。
 *  - buck (TPS62823/TPS62913) のインダクタ/補償定数は TODO。代表値で配置のみ済ませる。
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
import { TYPE_C_16PLC_H10_0 } from "./imports/TYPE_C_16PLC_H10_0"
import { USBLC6_2SC6 } from "./imports/USBLC6_2SC6"
import { H11L1S_TA_ } from "./imports/H11L1S_TA_"
import { A_74HC04D } from "./imports/A_74HC04D"

// JLCPCB Basic 部品番号 (既存基板で実績のある型番)
const PN = {
  c100n: { jlcpcb: ["C14663"] },   // 100nF 0402
  c1u: { jlcpcb: ["C15849"] },     // 1uF 0402
  c10u: { jlcpcb: ["C15850"] },    // 10uF 0805
  r100: { jlcpcb: ["C25076"] },    // 100R 0402
  r220: { jlcpcb: ["C25091"] },    // 220R 0402
  r1k: { jlcpcb: ["C21190"] },     // 1k 0402
  r2k2: { jlcpcb: ["C4190"] },     // 2.2k 0402
  r4k7: { jlcpcb: ["C25900"] },    // 4.7k 0402
  r5k1: { jlcpcb: ["C25905"] },    // 5.1k 0402
  r10k: { jlcpcb: ["C25804"] },    // 10k 0402
  r47k: { jlcpcb: ["C25819"] },    // 47k 0402
  ledGreen: { jlcpcb: ["C72043"] },
} as const

// 3.5mm TRS ジャック (Thonkiconn 互換フットプリント、Tip/Ring/Sleeve 名前付き)
const trsPins = { pin1: ["TIP"], pin2: ["RING"], pin3: ["SLEEVE"] } as const
const TRSJack = ({ label, ...props }: any) => (
  <chip
    {...props}
    pinLabels={trsPins}
    footprint={
      <footprint>
        <platedhole shape="circle" holeDiameter="1.6mm" outerDiameter="2.6mm" pcbX={0} pcbY={-4.92} portHints={["pin1"]} />
        <platedhole shape="circle" holeDiameter="1.6mm" outerDiameter="2.6mm" pcbX={0} pcbY={3.38} portHints={["pin2"]} />
        <platedhole shape="circle" holeDiameter="1.6mm" outerDiameter="3.1mm" pcbX={0} pcbY={6.48} portHints={["pin3"]} />
        <silkscreenrect pcbX={0} pcbY={-0.75} width="9mm" height="10.5mm" />
        {label && <silkscreentext text={label} pcbX={0} pcbY={-7.6} fontSize={1.0} />}
      </footprint>
    }
  />
)

export default () => (
  <board width="120mm" height="85mm" layers={4}>
    {/* ============================================================
        電源入力 / USB-C / ESD / ロードスイッチ
        ============================================================ */}
    <TYPE_C_16PLC_H10_0 name="J1" pcbX={-42} pcbY={0} schX={-60} schY={0} />
    {/* USB-C: VBUS=A4/A9/B4/B9, GND=A1/A12/B1/B12, CC1=A5, CC2=B5, D+=A6/B6, D-=A7/B7 */}
    <trace from=".J1 > .A4" to="net.VBUS" thickness="0.8mm" />
    <trace from=".J1 > .A9" to="net.VBUS" thickness="0.8mm" />
    <trace from=".J1 > .B4" to="net.VBUS" thickness="0.8mm" />
    <trace from=".J1 > .B9" to="net.VBUS" thickness="0.8mm" />
    <trace from=".J1 > .A1" to="net.GND" />
    <trace from=".J1 > .A12" to="net.GND" />
    <trace from=".J1 > .B1" to="net.GND" />
    <trace from=".J1 > .B12" to="net.GND" />
    <trace from=".J1 > .A6" to="net.USB_DP" />
    <trace from=".J1 > .B6" to="net.USB_DP" />
    <trace from=".J1 > .A7" to="net.USB_DM" />
    <trace from=".J1 > .B7" to="net.USB_DM" />
    {/* CC 5.1k プルダウン (UFP / sink) */}
    <resistor name="Rcc1" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} pcbX={-37} pcbY={-6} schX={-56} schY={-6} />
    <resistor name="Rcc2" resistance="5.1k" footprint="0402" supplierPartNumbers={PN.r5k1} pcbX={-37} pcbY={-9} schX={-56} schY={-9} />
    <trace from=".J1 > .A5" to=".Rcc1 > .pin1" />
    <trace from=".Rcc1 > .pin2" to="net.GND" />
    <trace from=".J1 > .B5" to=".Rcc2 > .pin1" />
    <trace from=".Rcc2 > .pin2" to="net.GND" />

    {/* USB データ線 ESD 保護 (USBLC6: pin1/6=IO1=D+, pin3/4=IO2=D-, pin2=GND, pin5=VBUS) */}
    <USBLC6_2SC6 name="U2" pcbX={-34} pcbY={-15} schX={-50} schY={4} />
    <trace from=".U2 > .pin1" to="net.USB_DP" />
    <trace from=".U2 > .pin6" to="net.USB_DP" />
    <trace from=".U2 > .pin3" to="net.USB_DM" />
    <trace from=".U2 > .pin4" to="net.USB_DM" />
    <trace from=".U2 > .GND" to="net.GND" />
    <trace from=".U2 > .VBUS" to="net.VBUS" />

    {/* ロードスイッチ + ソフトスタート (突入電流対策、USB-C 1ポートの生命線) */}
    <TPS22918DBVR name="U3" pcbX={-30} pcbY={-4} schX={-46} schY={0} />
    <trace from=".U3 > .VIN" to="net.VBUS" thickness="0.6mm" />
    <trace from=".U3 > .VOUT" to="net.V5F" thickness="0.6mm" />
    <trace from=".U3 > .GND" to="net.GND" />
    <trace from=".U3 > .ON" to="net.VBUS" />{/* 常時 ON (VBUS でイネーブル)。突入は CT で制御 */}
    <capacitor name="Css" capacitance="10nF" footprint="0402" pcbX={-27} pcbY={-7} schX={-43} schY={-4} />
    <trace from=".U3 > .CT" to=".Css > .pin1" />
    <trace from=".Css > .pin2" to="net.GND" />
    <capacitor name="Cin5" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-30} pcbY={-9} schX={-46} schY={-8} />
    <trace from=".Cin5 > .pin1" to="net.VBUS" />
    <trace from=".Cin5 > .pin2" to="net.GND" />
    {/* 5V_FILT バルク + フェライト分岐 (ADC アナログ用に低ノイズ 5V を作る) */}
    <capacitor name="Cf5a" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-26} pcbY={-9} schX={-42} schY={-8} />
    <trace from=".Cf5a > .pin1" to="net.V5F" />
    <trace from=".Cf5a > .pin2" to="net.GND" />

    {/* ============================================================
        電源ツリー (デジタル=スイッチング / アナログ・クロック=リニア)
        シーケンス要件: 3.3V + 1.8V を 0.9V より先に投入 (XMOS)。VDDIOB18 を最後にしない。
        TODO(SEQ): EN スーパーバイザ / RC 遅延でシーケンスを実装する。
        ============================================================ */}
    {/* --- Buck 3.3V (TPS62913) --- VIN=V5F, VO=V3V3 */}
    <TPS62913RPUR name="U4" pcbX={-18} pcbY={-22} schX={-30} schY={-20} />
    <trace from=".U4 > .VIN" to="net.V5F" thickness="0.5mm" />
    <trace from=".U4 > .VO" to="net.V3V3" thickness="0.5mm" />
    <trace from=".U4 > .PGND" to="net.GND" />
    <trace from=".U4 > .PSNS" to="net.V3V3" />
    <inductor name="L4" inductance="2.2uH" footprint="0806" pcbX={-15} pcbY={-22} schX={-27} schY={-20} />
    <trace from=".U4 > .SW" to=".L4 > .pin1" thickness="0.5mm" />
    <trace from=".L4 > .pin2" to="net.V3V3" thickness="0.5mm" />
    {/* FB 分圧 (Vout=0.8*(1+Rt/Rb))。3.3V: Rt=31.6k,Rb=10k 近傍。TODO: 正確な定数 */}
    <resistor name="R4t" resistance="31.6k" footprint="0402" pcbX={-12} pcbY={-20} schX={-24} schY={-18} />
    <resistor name="R4b" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={-12} pcbY={-23} schX={-24} schY={-22} />
    <trace from=".R4t > .pin1" to="net.V3V3" />
    <trace from=".R4t > .pin2" to=".U4 > .FB" />
    <trace from=".R4b > .pin1" to=".U4 > .FB" />
    <trace from=".R4b > .pin2" to="net.GND" />
    <capacitor name="C4i" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-18} pcbY={-26} schX={-30} schY={-24} />
    <trace from=".C4i > .pin1" to="net.V5F" />
    <trace from=".C4i > .pin2" to="net.GND" />
    <capacitor name="C4o" capacitance="22uF" footprint="0805" pcbX={-12} pcbY={-26} schX={-24} schY={-24} />
    <trace from=".C4o > .pin1" to="net.V3V3" />
    <trace from=".C4o > .pin2" to="net.GND" />

    {/* --- Buck 1.8V (TPS62913) --- VIN=V5F, VO=V1V8 */}
    <TPS62913RPUR name="U5" pcbX={-4} pcbY={-22} schX={-14} schY={-20} />
    <trace from=".U5 > .VIN" to="net.V5F" thickness="0.5mm" />
    <trace from=".U5 > .VO" to="net.V1V8" thickness="0.5mm" />
    <trace from=".U5 > .PGND" to="net.GND" />
    <trace from=".U5 > .PSNS" to="net.V1V8" />
    <inductor name="L5" inductance="2.2uH" footprint="0806" pcbX={-1} pcbY={-22} schX={-11} schY={-20} />
    <trace from=".U5 > .SW" to=".L5 > .pin1" thickness="0.5mm" />
    <trace from=".L5 > .pin2" to="net.V1V8" thickness="0.5mm" />
    <resistor name="R5t" resistance="12.4k" footprint="0402" pcbX={2} pcbY={-20} schX={-8} schY={-18} />
    <resistor name="R5b" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={2} pcbY={-23} schX={-8} schY={-22} />
    <trace from=".R5t > .pin1" to="net.V1V8" />
    <trace from=".R5t > .pin2" to=".U5 > .FB" />
    <trace from=".R5b > .pin1" to=".U5 > .FB" />
    <trace from=".R5b > .pin2" to="net.GND" />
    <capacitor name="C5i" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-4} pcbY={-26} schX={-14} schY={-24} />
    <trace from=".C5i > .pin1" to="net.V5F" />
    <trace from=".C5i > .pin2" to="net.GND" />
    <capacitor name="C5o" capacitance="22uF" footprint="0805" pcbX={2} pcbY={-26} schX={-8} schY={-24} />
    <trace from=".C5o > .pin1" to="net.V1V8" />
    <trace from=".C5o > .pin2" to="net.GND" />

    {/* --- Buck 0.9V コア (TPS62823) --- VIN=V5F, VO=V0V9 */}
    <TPS62823DLCR name="U6" pcbX={10} pcbY={-22} schX={2} schY={-20} />
    <trace from=".U6 > .VIN" to="net.V5F" thickness="0.5mm" />
    <trace from=".U6 > .EN" to="net.V3V3" />{/* 3.3V 確立後にコア投入 (シーケンス簡易版) */}
    <trace from=".U6 > .PGND" to="net.GND" />
    <trace from=".U6 > .AGND" to="net.GND" />
    <inductor name="L6" inductance="1uH" footprint="0806" pcbX={13} pcbY={-22} schX={5} schY={-20} />
    <trace from=".U6 > .SW" to=".L6 > .pin1" thickness="0.5mm" />
    <trace from=".L6 > .pin2" to="net.V0V9" thickness="0.5mm" />
    {/* FB (Vref=0.6V)。0.9V: Rt=5k,Rb=10k 近傍。TODO: 正確な定数 */}
    <resistor name="R6t" resistance="5k" footprint="0402" pcbX={16} pcbY={-20} schX={8} schY={-18} />
    <resistor name="R6b" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={16} pcbY={-23} schX={8} schY={-22} />
    <trace from=".R6t > .pin1" to="net.V0V9" />
    <trace from=".R6t > .pin2" to=".U6 > .FB" />
    <trace from=".R6b > .pin1" to=".U6 > .FB" />
    <trace from=".R6b > .pin2" to="net.GND" />
    <capacitor name="C6i" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={10} pcbY={-26} schX={2} schY={-24} />
    <trace from=".C6i > .pin1" to="net.V5F" />
    <trace from=".C6i > .pin2" to="net.GND" />
    <capacitor name="C6o" capacitance="22uF" footprint="0805" pcbX={16} pcbY={-26} schX={8} schY={-24} />
    <trace from=".C6o > .pin1" to="net.V0V9" />
    <trace from=".C6o > .pin2" to="net.GND" />

    {/* --- LDO: DAC アナログ 3.3V (LT3045) VIN=V5F --- */}
    <LT3045IDD_TRPBF name="U7" pcbX={28} pcbY={-22} schX={22} schY={-20} />
    <trace from=".U7 > .IN1" to="net.V5F" />
    <trace from=".U7 > .IN2" to="net.V5F" />
    <trace from=".U7 > .OUT" to="net.VDAC3V3" />
    <trace from=".U7 > .OUTS" to="net.VDAC3V3" />
    <trace from=".U7 > .GND" to="net.GND" />
    {/* SET 抵抗 (Vout = 100uA * Rset; 3.3V→33.0k)。ILIM 抵抗。PGFB は使わない */}
    <resistor name="R7set" resistance="33k" footprint="0402" pcbX={31} pcbY={-20} schX={25} schY={-18} />
    <trace from=".U7 > .SET" to=".R7set > .pin1" />
    <trace from=".R7set > .pin2" to="net.GND" />
    <resistor name="R7ilim" resistance="20k" footprint="0402" pcbX={31} pcbY={-24} schX={25} schY={-22} />
    <trace from=".U7 > .ILIM" to=".R7ilim > .pin1" />
    <trace from=".R7ilim > .pin2" to="net.GND" />
    <capacitor name="C7o" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={34} pcbY={-22} schX={28} schY={-22} />
    <trace from=".C7o > .pin1" to="net.VDAC3V3" />
    <trace from=".C7o > .pin2" to="net.GND" />

    {/* --- LDO: クロック専用 3.3V (LT3045) VIN=V5F、LC プリフィルタ --- */}
    <LT3045IDD_TRPBF name="U8" pcbX={28} pcbY={20} schX={22} schY={20} />
    <trace from=".U8 > .IN1" to="net.V5F" />
    <trace from=".U8 > .IN2" to="net.V5F" />
    <trace from=".U8 > .OUT" to="net.VCLK" />
    <trace from=".U8 > .OUTS" to="net.VCLK" />
    <trace from=".U8 > .GND" to="net.GND" />
    <resistor name="R8set" resistance="33k" footprint="0402" pcbX={31} pcbY={22} schX={25} schY={22} />
    <trace from=".U8 > .SET" to=".R8set > .pin1" />
    <trace from=".R8set > .pin2" to="net.GND" />
    <resistor name="R8ilim" resistance="20k" footprint="0402" pcbX={31} pcbY={18} schX={25} schY={18} />
    <trace from=".U8 > .ILIM" to=".R8ilim > .pin1" />
    <trace from=".R8ilim > .pin2" to="net.GND" />
    <capacitor name="C8o" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={34} pcbY={20} schX={28} schY={20} />
    <trace from=".C8o > .pin1" to="net.VCLK" />
    <trace from=".C8o > .pin2" to="net.GND" />

    {/* --- ± チャージポンプ LDO (LM27762) → opamp ±4.5V --- VIN=V5F */}
    <LM27762DSSR name="U9" pcbX={28} pcbY={0} schX={22} schY={0} />
    <trace from=".U9 > .VIN" to="net.V5F" />
    <trace from=".U9 > .GND" to="net.GND" />
    <trace from=".U9 > .EN_POS" to="net.V5F" />
    <trace from=".U9 > .OUT_POS" to="net.VOP_POS" />
    {/* FB_POS で +Vout 設定。負側出力 (OUT_NEG) は未命名ピンに含まれるため TODO で確定。
        TODO(LM27762): 負出力ピン (pin6-9 のいずれか) と EN_NEG/FB_NEG をデータシートで確定し
        VOP_NEG・フライングキャップ C1/C2 を結線する。現状 +側のみ結線。 */}
    <resistor name="R9fb1" resistance="100k" footprint="0402" pcbX={31} pcbY={3} schX={25} schY={3} />
    <trace from=".U9 > .FB_POS" to=".R9fb1 > .pin1" />
    <trace from=".R9fb1 > .pin2" to="net.GND" />
    <capacitor name="C9p" capacitance="2.2uF" footprint="0603" pcbX={34} pcbY={2} schX={28} schY={2} />
    <trace from=".C9p > .pin1" to="net.VOP_POS" />
    <trace from=".C9p > .pin2" to="net.GND" />

    {/* ============================================================
        クロック: デュアル XO → 2:1 mux → MCLK (XMOS XIN + ADC + DAC)
        XO は pin1=OUT, pin2=GND, pin4=VDD (pin3=NC) と仮定。TODO(XO): データシートで OE/OUT 確認
        ============================================================ */}
    <SX3M22_5792M20F30TNN name="X1" pcbX={18} pcbY={26} schX={40} schY={10} />
    <trace from=".X1 > .VDD" to="net.VCLK" />
    <trace from=".X1 > .GND" to="net.GND" />
    <trace from=".X1 > .pin1" to="net.MCLK_4410" />{/* 22.5792MHz 出力 */}
    <capacitor name="Cx1" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={18} pcbY={29} schX={40} schY={13} />
    <trace from=".Cx1 > .pin1" to="net.VCLK" />
    <trace from=".Cx1 > .pin2" to="net.GND" />

    <SX3M24_576M20F30TNN name="X2" pcbX={18} pcbY={14} schX={40} schY={4} />
    <trace from=".X2 > .VDD" to="net.VCLK" />
    <trace from=".X2 > .GND" to="net.GND" />
    <trace from=".X2 > .pin1" to="net.MCLK_4800" />{/* 24.576MHz 出力 */}
    <capacitor name="Cx2" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={18} pcbY={11} schX={40} schY={1} />
    <trace from=".Cx2 > .pin1" to="net.VCLK" />
    <trace from=".Cx2 > .pin2" to="net.GND" />

    {/* 2:1 mux: I0=24.576, I1=22.5792, S=MCLK_SEL, Y=MCLK */}
    <SN74LVC1G157DC_LX_ name="U10" pcbX={12} pcbY={20} schX={46} schY={7} />
    <trace from=".U10 > .I0" to="net.MCLK_4800" />
    <trace from=".U10 > .I1" to="net.MCLK_4410" />
    <trace from=".U10 > .S" to="net.MCLK_SEL" />
    <trace from=".U10 > .Y" to="net.MCLK" />
    <trace from=".U10 > .VCC" to="net.VCLK" />
    <trace from=".U10 > .GND" to="net.GND" />
    <capacitor name="Cu10" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={12} pcbY={23} schX={46} schY={10} />
    <trace from=".Cu10 > .pin1" to="net.VCLK" />
    <trace from=".Cu10 > .pin2" to="net.GND" />
    {/* mux select デフォルト: プルダウンで I0(24.576) を選択 (起動時の既定) */}
    <resistor name="Rsel" resistance="100k" footprint="0402" supplierPartNumbers={PN.r47k} pcbX={9} pcbY={23} schX={49} schY={10} />
    <trace from=".Rsel > .pin1" to="net.MCLK_SEL" />
    <trace from=".Rsel > .pin2" to="net.GND" />

    {/* ============================================================
        XMOS XU316-1024-QF60B (中央)
        電源: VDD1-12=0.9V(コア), VDDIOL/R/T=3.3V, VDDIOB18x=1.8V, USB_VDD33=3.3V,
              USB_VDD18=1.8V, PLL_AVDD=0.9V(フィルタ), VSS/EP=GND
        ポート割当は仮 (TODO: PORTMAP で firmware と整合)
        ============================================================ */}
    <XU316_1024_QF60B_C24 name="U1" pcbX={-8} pcbY={4} schX={0} schY={0} />
    {/* --- コア 0.9V --- */}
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
    {/* --- I/O 3.3V --- */}
    <trace from=".U1 > .VDDIOL" to="net.V3V3" />
    <trace from=".U1 > .VDDIOR" to="net.V3V3" />
    <trace from=".U1 > .VDDIOT" to="net.V3V3" />
    {/* --- 1.8V (VDDIOB18) --- */}
    <trace from=".U1 > .VDDIOB181" to="net.V1V8" />
    <trace from=".U1 > .VDDIOB182" to="net.V1V8" />
    {/* --- USB --- */}
    <trace from=".U1 > .USB_VDD33" to="net.V3V3" />
    <trace from=".U1 > .USB_VDD18" to="net.V1V8" />
    <trace from=".U1 > .USB_DP" to="net.USB_DP" />
    <trace from=".U1 > .USB_DM" to="net.USB_DM" />
    {/* --- PLL_AVDD: 0.9V をフェライト/RC でフィルタ --- */}
    <resistor name="Rpll" resistance="4.7" footprint="0402" pcbX={-8} pcbY={11} schX={-6} schY={9} />
    <trace from=".Rpll > .pin1" to="net.V0V9" />
    <trace from=".Rpll > .pin2" to=".U1 > .PLL_AVDD" />
    <capacitor name="Cpll" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-6} pcbY={11} schX={-4} schY={9} />
    <trace from=".Cpll > .pin1" to=".U1 > .PLL_AVDD" />
    <trace from=".Cpll > .pin2" to="net.GND" />
    {/* --- GND / EP --- */}
    <trace from=".U1 > .VSS" to="net.GND" />
    {/* --- リセット (RST_N): プルアップ + コンデンサ --- */}
    <resistor name="Rrst" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={-14} pcbY={11} schX={-12} schY={9} />
    <trace from=".Rrst > .pin1" to="net.V3V3" />
    <trace from=".Rrst > .pin2" to=".U1 > .RST_N" />
    {/* --- システムクロック: 外部 CMOS クロック (mux 出力) を XIN へ。XOUT は NC --- */}
    <trace from=".U1 > .XIN" to="net.MCLK" />
    {/* --- 音声/制御ポート (仮割当 / TODO: PORTMAP) --- */}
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
    {/* XMOS デカップリング (代表。実装では各 VDD ピン直近に 100nF を配置すること) */}
    <capacitor name="Cu1a" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-12} pcbY={-2} schX={-8} schY={-6} />
    <trace from=".Cu1a > .pin1" to="net.V0V9" />
    <trace from=".Cu1a > .pin2" to="net.GND" />
    <capacitor name="Cu1b" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-9} pcbY={-2} schX={-5} schY={-6} />
    <trace from=".Cu1b > .pin1" to="net.V3V3" />
    <trace from=".Cu1b > .pin2" to="net.GND" />
    <capacitor name="Cu1c" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-6} pcbY={-2} schX={-2} schY={-6} />
    <trace from=".Cu1c > .pin1" to="net.V1V8" />
    <trace from=".Cu1c > .pin2" to="net.GND" />
    <capacitor name="Cu1bulk" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-3} pcbY={-2} schX={1} schY={-6} />
    <trace from=".Cu1bulk > .pin1" to="net.V0V9" />
    <trace from=".Cu1bulk > .pin2" to="net.GND" />

    {/* I2C プルアップ (3.3V) */}
    <resistor name="Ri2c1" resistance="2.2k" footprint="0402" supplierPartNumbers={PN.r2k2} pcbX={0} pcbY={-2} schX={6} schY={-6} />
    <resistor name="Ri2c2" resistance="2.2k" footprint="0402" supplierPartNumbers={PN.r2k2} pcbX={3} pcbY={-2} schX={9} schY={-6} />
    <trace from=".Ri2c1 > .pin1" to="net.I2C_SCL" />
    <trace from=".Ri2c1 > .pin2" to="net.V3V3" />
    <trace from=".Ri2c2 > .pin1" to="net.I2C_SDA" />
    <trace from=".Ri2c2 > .pin2" to="net.V3V3" />

    {/* ============================================================
        AK5554 4ch ADC (PCM I2S スレーブ + I2C 制御)。AVDD=5V(V5F), TVDD=3.3V(LDOE=H)
        ============================================================ */}
    <AK5554VN name="U11" pcbX={-28} pcbY={20} schX={-30} schY={20} />
    {/* 電源: AVDD=5V, VREFH=AVDD, VREFL=GND, AVSS/DVSS=GND, TVDD=3.3V, VDD18=内部LDO(cap) */}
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
    {/* VDD18: LDOE=H なので内部 LDO 出力。安定化キャップのみ */}
    <capacitor name="C11ldo" capacitance="1uF" footprint="0402" supplierPartNumbers={PN.c1u} pcbX={-21} pcbY={14} schX={-26} schY={26} />
    <trace from=".U11 > .VDD18" to=".C11ldo > .pin1" />
    <trace from=".C11ldo > .pin2" to="net.GND" />
    {/* VREFH デカップリング (大容量) */}
    <capacitor name="C11ref1" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={-35} pcbY={26} schX={-34} schY={26} />
    <trace from=".C11ref1 > .pin1" to="net.V5F" />
    <trace from=".C11ref1 > .pin2" to="net.GND" />
    <capacitor name="C11av" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-35} pcbY={22} schX={-37} schY={23} />
    <trace from=".C11av > .pin1" to="net.V5F" />
    <trace from=".C11av > .pin2" to="net.GND" />
    <capacitor name="C11tv" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={-21} pcbY={22} schX={-23} schY={23} />
    <trace from=".C11tv > .pin1" to="net.V3V3" />
    <trace from=".C11tv > .pin2" to="net.GND" />
    {/* クロック / リセット / モード */}
    <trace from=".U11 > .MCLK" to="net.MCLK" />
    <trace from=".U11 > .PDN" to="net.ADC_PDN" />
    {/* I2S スレーブ: BICK(25)=BCLK, LRCK(26)=LRCK, SDTO1(28), SDTO2(29) */}
    <trace from=".U11 > .pin25" to="net.I2S_BCLK" />
    <trace from=".U11 > .pin26" to="net.I2S_LRCK" />
    <trace from=".U11 > .pin28" to="net.I2S_ADC1" />
    <trace from=".U11 > .pin29" to="net.I2S_ADC2" />
    {/* TDMIN(27) 未使用 → DVSS */}
    <trace from=".U11 > .pin27" to="net.GND" />
    {/* I2C 制御: I2C(42)=H, PSN(41)=L, SDA(31), SCL(33), CAD0(32)=GND, CAD1(34)=GND */}
    <trace from=".U11 > .I2C" to="net.V3V3" />
    <trace from=".U11 > .pin41" to="net.GND" />
    <trace from=".U11 > .pin31" to="net.I2C_SDA" />
    <trace from=".U11 > .pin33" to="net.I2C_SCL" />
    <trace from=".U11 > .pin32" to="net.GND" />
    <trace from=".U11 > .pin34" to="net.GND" />
    {/* フォーマット: DIF0(37)=H(I2S), DIF1(38)=L(24bit), SLOW(35)=L, SD(36)=L, ODP(46)=L */}
    <trace from=".U11 > .pin37" to="net.V3V3" />
    <trace from=".U11 > .pin38" to="net.GND" />
    <trace from=".U11 > .pin35" to="net.GND" />
    <trace from=".U11 > .pin36" to="net.GND" />
    <trace from=".U11 > .ODP" to="net.GND" />
    {/* DSD/TDM 無効: DP(43)=L, TDM0(39)=L, TDM1(40)=L */}
    <trace from=".U11 > .DP" to="net.GND" />
    <trace from=".U11 > .TDM0" to="net.GND" />
    <trace from=".U11 > .TDM1" to="net.GND" />
    {/* HPF: pin44(HPFE)=H 有効、LDOE(45)=H、TEST(15)=DVSS、MSN(24)=L(slave) */}
    <trace from=".U11 > .pin44" to="net.V3V3" />
    <trace from=".U11 > .LDOE" to="net.V3V3" />
    <trace from=".U11 > .TEST" to="net.GND" />
    <trace from=".U11 > .MSN" to="net.GND" />
    {/* PW0-2 (summation select): 4ch 独立。TODO(PW): summation table を確認。暫定 GND */}
    <trace from=".U11 > .PW0" to="net.GND" />
    <trace from=".U11 > .PW1" to="net.GND" />
    <trace from=".U11 > .PW2" to="net.GND" />
    {/* OVF(30) は open。EP(49)=AVSS */}
    <trace from=".U11 > .EP" to="net.GND" />

    {/* ============================================================
        ライン入力フロントエンド: 2x 3.5mm TRS → SE→差動 opamp → AK5554 AINxP/N
        4ch: AIN1=L(jack1 Tip), AIN2=R(jack1 Ring), AIN3=L(jack2 Tip), AIN4=R(jack2 Ring)
        各 ch: AC カップル + 非反転 → AINxP、反転(ユニティ) → AINxN
        TODO(AFE): 差動変換の正確なゲイン/バイアス (Vcom=AVDD/2) 設定。ここでは結線骨子のみ。
        ============================================================ */}
    <TRSJack name="J2" label="IN 1/2" pcbX={-56} pcbY={28} schX={-58} schY={24} />
    <TRSJack name="J3" label="IN 3/4" pcbX={-56} pcbY={8} schX={-58} schY={16} />
    <trace from=".J2 > .SLEEVE" to="net.GND" />
    <trace from=".J3 > .SLEEVE" to="net.GND" />
    {/* 入力 AC カップリング */}
    <capacitor name="Cin1" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-49} pcbY={31} schX={-54} schY={26} />
    <capacitor name="Cin2" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-49} pcbY={25} schX={-54} schY={22} />
    <capacitor name="Cin3" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-49} pcbY={11} schX={-54} schY={18} />
    <capacitor name="Cin4" capacitance="1uF" footprint="0603" supplierPartNumbers={PN.c1u} pcbX={-49} pcbY={5} schX={-54} schY={14} />
    <trace from=".J2 > .TIP" to=".Cin1 > .pin1" />
    <trace from=".J2 > .RING" to=".Cin2 > .pin1" />
    <trace from=".J3 > .TIP" to=".Cin3 > .pin1" />
    <trace from=".J3 > .RING" to=".Cin4 > .pin1" />
    <trace from=".Cin1 > .pin2" to="net.AIN1_SE" />
    <trace from=".Cin2 > .pin2" to="net.AIN2_SE" />
    <trace from=".Cin3 > .pin2" to="net.AIN3_SE" />
    <trace from=".Cin4 > .pin2" to="net.AIN4_SE" />
    {/* 入力オペアンプ U12 (2ch), U13 (2ch) : 各 ch を AINxP へ、反転を AINxN へ */}
    <OPA1612AIDR name="U12" pcbX={-42} pcbY={26} schX={-46} schY={22} />
    <trace from=".U12 > .V_POS" to="net.VOP_POS" />
    <trace from=".U12 > .V_NEG" to="net.VOP_NEG" />
    {/* ch1: 非反転バッファ → AIN1P, ch2: 非反転 → AIN2P (差動の正側) */}
    <trace from=".U12 > .+INA" to="net.AIN1_SE" />
    <trace from=".U12 > .OUTA" to=".U12 > .-INA" />
    <trace from=".U12 > .OUTA" to="net.AIN1P" />
    <trace from=".U12 > .+INB" to="net.AIN2_SE" />
    <trace from=".U12 > .OUTB" to=".U12 > .-INB" />
    <trace from=".U12 > .OUTB" to="net.AIN2P" />
    <OPA1612AIDR name="U13" pcbX={-32} pcbY={8} schX={-46} schY={16} />
    <trace from=".U13 > .V_POS" to="net.VOP_POS" />
    <trace from=".U13 > .V_NEG" to="net.VOP_NEG" />
    <trace from=".U13 > .+INA" to="net.AIN3_SE" />
    <trace from=".U13 > .OUTA" to=".U13 > .-INA" />
    <trace from=".U13 > .OUTA" to="net.AIN3P" />
    <trace from=".U13 > .+INB" to="net.AIN4_SE" />
    <trace from=".U13 > .OUTB" to=".U13 > .-INB" />
    <trace from=".U13 > .OUTB" to="net.AIN4P" />
    {/* ADC 差動入力へ (正側のみ結線。負側 AINxN は差動変換段の確定後に結線: TODO(AFE)) */}
    <trace from=".U11 > .AIN1P" to="net.AIN1P" />
    <trace from=".U11 > .AIN2P" to="net.AIN2P" />
    <trace from=".U11 > .AIN3P" to="net.AIN3P" />
    <trace from=".U11 > .AIN4P" to="net.AIN4P" />

    {/* ============================================================
        ES9038Q2M DAC + 出力段
        電源: AVCC_L/R=3.3V(VDAC3V3), VCCA1/2=3.3V, DVCC=3.3V, DVDD=1.8V, AGND/DGND=GND
        I2S: XI(29)=MCLK, DATA_CLK(20)=BCLK, DATA1(19)=data, FSYNC(6)=LRCK(I2S WS)
        制御: SCL/SDA/ADDR, RESETB
        ============================================================ */}
    <ES9038Q2M name="U14" pcbX={36} pcbY={10} schX={20} schY={4} />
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
    <trace from=".U14 > .FSYNC" to="net.I2S_LRCK" />{/* TODO(DAC): I2S WS のピンを ES9038 データシートで確認 */}
    <trace from=".U14 > .SCL" to="net.I2C_SCL" />
    <trace from=".U14 > .SDA" to="net.I2C_SDA" />
    <trace from=".U14 > .ADDR" to="net.GND" />
    <trace from=".U14 > .RESETB" to="net.DAC_RST" />
    {/* DAC デカップリング */}
    <capacitor name="C14a" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={40} pcbY={13} schX={24} schY={7} />
    <trace from=".C14a > .pin1" to="net.VDAC3V3" />
    <trace from=".C14a > .pin2" to="net.GND" />
    <capacitor name="C14b" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={42} pcbY={3} schX={24} schY={1} />
    <trace from=".C14b > .pin1" to="net.VDAC3V3" />
    <trace from=".C14b > .pin2" to="net.GND" />
    <capacitor name="C14d" capacitance="100nF" footprint="0402" supplierPartNumbers={PN.c100n} pcbX={32} pcbY={13} schX={16} schY={7} />
    <trace from=".C14d > .pin1" to="net.V1V8" />
    <trace from=".C14d > .pin2" to="net.GND" />

    {/* 出力段: 差動 (DACL/DACLB, DACR/DACRB) → opamp 差動→SE LPF → AC カップル → TRS out
       TODO(OUT): LPF 抵抗/容量、差動合成の正確な定数。ここでは結線骨子のみ。 */}
    <OPA1612AIDR name="U15" pcbX={44} pcbY={-4} schX={34} schY={-6} />
    <trace from=".U15 > .V_POS" to="net.VOP_POS" />
    <trace from=".U15 > .V_NEG" to="net.VOP_NEG" />
    <trace from=".U14 > .DACL" to=".U15 > .+INA" />
    <trace from=".U14 > .DACLB" to=".U15 > .-INA" />
    <trace from=".U15 > .OUTA" to="net.AOUT_L" />
    <trace from=".U14 > .DACR" to=".U15 > .+INB" />
    <trace from=".U14 > .DACRB" to=".U15 > .-INB" />
    <trace from=".U15 > .OUTB" to="net.AOUT_R" />
    <TRSJack name="J4" label="OUT L/R" pcbX={44} pcbY={20} schX={50} schY={-6} />
    <capacitor name="Cout1" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={40} pcbY={20} schX={46} schY={-4} />
    <capacitor name="Cout2" capacitance="10uF" footprint="0805" supplierPartNumbers={PN.c10u} pcbX={40} pcbY={16} schX={46} schY={-8} />
    <trace from=".U15 > .OUTA" to=".Cout1 > .pin1" />
    <trace from=".Cout1 > .pin2" to=".J4 > .TIP" />
    <trace from=".U15 > .OUTB" to=".Cout2 > .pin1" />
    <trace from=".Cout2 > .pin2" to=".J4 > .RING" />
    <trace from=".J4 > .SLEEVE" to="net.GND" />

    {/* ============================================================
        MIDI in (フォトカプラ絶縁) / out (74HC04 バッファ)、3.5mm TRS Type-A
        TRS-A: Tip=current sink(MIDI 5本のpin5), Ring=current source(pin4), Sleeve=shield(pin2)
        ============================================================ */}
    {/* MIDI IN: H11L1 */}
    <TRSJack name="J5" label="MIDI IN" pcbX={54} pcbY={-20} schX={56} schY={6} />
    <H11L1S_TA_ name="U16" pcbX={40} pcbY={-30} schX={50} schY={6} />
    <resistor name="Rmidi1" resistance="220" footprint="0402" supplierPartNumbers={PN.r220} pcbX={46} pcbY={-25} schX={53} schY={9} />
    {/* TRS-A: Ring=source(+), Tip=sink. opto AN←220Ω←Ring, CAT←Tip */}
    <trace from=".J5 > .RING" to=".Rmidi1 > .pin1" />
    <trace from=".Rmidi1 > .pin2" to=".U16 > .AN" />
    <trace from=".J5 > .TIP" to=".U16 > .CAT" />
    <trace from=".U16 > .VCC" to="net.V3V3" />
    <trace from=".U16 > .GND" to="net.GND" />
    <trace from=".U16 > .VO" to="net.MIDI_RX" />
    <resistor name="Rmidi2" resistance="1k" footprint="0402" supplierPartNumbers={PN.r1k} pcbX={34} pcbY={-33} schX={47} schY={9} />
    <trace from=".Rmidi2 > .pin1" to="net.V3V3" />
    <trace from=".Rmidi2 > .pin2" to="net.MIDI_RX" />{/* VO プルアップ (オープンコレクタ) */}

    {/* MIDI OUT: 74HC04 バッファ (2段でバッファ) */}
    <A_74HC04D name="U17" pcbX={24} pcbY={-32} schX={50} schY={0} />
    <trace from=".U17 > .VCC" to="net.V3V3" />
    <trace from=".U17 > .GND" to="net.GND" />
    <trace from=".U17 > .1A" to="net.MIDI_TX" />
    <trace from=".U17 > .1Y" to="net.MIDI_TX_B" />{/* 反転1段 */}
    <trace from=".U17 > .2A" to="net.MIDI_TX_B" />
    {/* 2Y = 再反転 = 元極性のバッファ出力 → 電流制限抵抗経由で TRS */}
    <TRSJack name="J6" label="MIDI OUT" pcbX={54} pcbY={-36} schX={56} schY={-2} />
    <resistor name="Rmo1" resistance="33" footprint="0402" pcbX={48} pcbY={-31} schX={53} schY={-2} />
    <resistor name="Rmo2" resistance="10" footprint="0402" pcbX={48} pcbY={-35} schX={53} schY={-4} />
    <trace from=".U17 > .2Y" to=".Rmo1 > .pin1" />
    <trace from=".Rmo1 > .pin2" to=".J6 > .RING" />{/* source */}
    <trace from=".Rmo2 > .pin1" to="net.V3V3" />
    <trace from=".Rmo2 > .pin2" to=".J6 > .TIP" />{/* sink 側基準 3.3V */}
    <trace from=".J6 > .SLEEVE" to="net.GND" />

    {/* ============================================================
        UI: モニタ ON/OFF トグルボタン + LED
        ============================================================ */}
    <led name="D1" footprint="0805" color="green" supplierPartNumbers={PN.ledGreen} pcbX={-2} pcbY={20} schX={10} schY={14} />
    <resistor name="Rled" resistance="1k" footprint="0402" supplierPartNumbers={PN.r1k} pcbX={-5} pcbY={20} schX={7} schY={14} />
    <trace from=".U1 > .X0D04" to=".Rled > .pin1" />
    <trace from=".Rled > .pin2" to=".D1 > .pin1" />
    <trace from=".D1 > .pin2" to="net.GND" />
    {/* トグルボタン (タクト 2端子相当を chip で表現) */}
    <chip name="SW1" footprint="0402" pinLabels={{ pin1: ["A"], pin2: ["B"] }} pcbX={-8} pcbY={20} schX={4} schY={14} />
    <trace from=".SW1 > .A" to="net.MON_BTN" />
    <trace from=".SW1 > .B" to="net.GND" />
    <resistor name="Rbtn" resistance="10k" footprint="0402" supplierPartNumbers={PN.r10k} pcbX={-11} pcbY={20} schX={1} schY={14} />
    <trace from=".Rbtn > .pin1" to="net.MON_BTN" />
    <trace from=".Rbtn > .pin2" to="net.V3V3" />
  </board>
)
