// Partch PowerBase PD - メインボード (JLCPCB SMT アセンブリ対応 / パネル垂直マウント)
//
// USB-C Power Delivery (65W, 20V) を入力に Eurorack の +12V / -12V / +5V を生成する
// 4HP 電源モジュール。dotRed Audio Designs PowerBase PD 相当のスペックを
// オープン部品 (LCSC/JLCPCB) で再現する。
//
// === 機械構造: パネル垂直マウント (縦長・浅奥行き) ===
//   メインボードはフロントパネルに対して垂直に立てる。4HP(20mm) の幅ではなく Eurorack の
//   奥行きを基板面に使う。基板: 奥行き 44mm (X) x 高さ 100mm (Y)。
//   PowerBase PD 同様「浅い奥行き」を狙い、密度を上げる代わりに 3U の高さ方向を活用する
//   (旧 58x78mm から奥行きを ~24% 短縮)。片面 SMT は維持し裏面はインサート用に空ける。
//     - 前縁 (X=-22 側、パネル接合辺) に縦のコントロール列: USB-C / LED / PD シンク / 入力保護。
//       USB-C 開口は -X = パネル向き、前縁から約0.6mm はみ出し (パッドは端から2mm以上内側)。
//     - コンバータ x3 は横ブロックを Y 方向に 3 バンド積む。16ピンヘッダ J2 は最下部。
//     - 接合: パネル裏に L 字ブラケット / 直角ヘッダ + M3 スタンドオフ。最終嵌合は
//       3D プリント治具で要確認 (basic-oscillator と同じワークフロー)。
//
// === アーキテクチャ ===
//   USB-C ── F1(PTC) ── CH224K (PD sink, 20V 要求) ── 20V バス
//              20V ── TPS5430 buck      ── +12V / 1A
//              20V ── TPS5430 buck      ── +5V  / 1A
//              20V ── TPS5430 inverting ── -12V / ~0.9A
//   各レール: 22uF x3 セラミック (ループ + 追加バルク Cbk) + フェライト + 10uF (ポストフィルタ)。
//            TPS5430 はフィードフォワード容量 Cff (Rtop 並列) で位相余裕を確保。
//   ※ SMD アルミ電解は JLCPCB Economic PCBA 非対応 (背の高い筒型) のため廃止し、オール
//     セラミック構成にした (Economic PCBA で発注可)。各レール/入力に任意 THT 電解ランド
//     (_CEH / CE0H, DNP) を用意し、秋月等のリード電解 100uF を手付けで増設できる。
//   出力: 16ピン Eurorack パワーヘッダ x1 (分配は別途バスボードで行う = uZeus 等と同方式)
//
// === 堅牢性 (2026-06-14 追加) ===
//   - 入力 PTC ヒューズ F1 (BSMD1812-200-30V, 2A hold / 30V)。USB の VBUS 直後に直列。
//     定格負荷 (各レール 1A ≒ 入力 1.65A) は通し、出力/基板ショート時にトリップして
//     供給元 (AC アダプタ/USB) と基板を保護する。トリップ電流は概ね 2x hold ≒ 4A。
//   - 裏面 GND copperpour (ベタ GND 面)。片面 SMT なので裏は無部品 = 連続したリターン
//     プレーン兼サーマルマスにできる。インサート穴はポアが自動クリアランス。
//   - 各 TPS5430 の PowerPAD 直下にサーマルビア x4。buck (A/B) は GND 面へ放熱。
//     inverting (C) は PowerPAD が -12V (= C_RAW) なので C_RAW ノードへ落とす
//     (GND 面はビア周囲をクリアランスで分離)。最も発熱する -12V 系の放熱に効く。
//
// === コンデンサ方針 ===
//   ループ補償と高周波バイパスはセラミック (低ESR/長寿命/経年劣化なし) が主。入力(CE0)と
//   各出力レール(A_CE/B_CE/C_CE)に 100uF アルミ電解を1本ずつ追加しバルク/過渡/ダンピングを確保。
//   (セラミックのみでも TPS5430 は Cff 補償で動作可能。電解併用で高品質化)
//
// === 設計根拠 (datasheet) ===
//   - CH224K: docs/datasheets/CH224K-datasheet.pdf  20V=CFG1 NC (単抵抗モード §5.2.1/§6.3)
//       VDD: VBUS--1k-->VDD--1uF-->GND、VBUS 検出: VBUS--10k-->pin8、PG=active-low
//   - TPS5430 (SLVS632): Vref=1.221V, 500kHz, 5.5-36V in, 3A。Vout=1.221*(1+Rtop/Rbot)
//       +12V:88.7k/10k=12.05V  +5V:30.9k/10k=4.99V
//       インバーティング (SLVA257): IC GND=-12V, PH--L-->系GND, D cathode->PH/anode->-12V,
//       FB は系GND(0V)-(-12V)間で分圧。|Vin|+|Vout|=32V<36V abs。
//   - Eurorack 16ピン: 1,2=-12V(赤線),3-8=GND,9,10=+12V,11,12=+5V,13-16=CV/Gate(非接続)
//   - インダクタ: SWPA6045S220MT (22uH,6x6mm,Isat~2.3A) を3レール共通。
//
// NOTE: このファイルは gen_powerbase.py で生成。座標変更は同スクリプトを編集して再生成する。

import { TYPE_C_31_M_12 } from "./imports/TYPE_C_31_M_12"
import { CH224K } from "./imports/CH224K"
import { TPS5430DDAR } from "./imports/TPS5430DDAR"
import { SWPA6045S220MT } from "./imports/SWPA6045S220MT"
import { BH254V_16P } from "./imports/BH254V_16P"
import { XL_1606SYGC } from "./imports/XL_1606SYGC"

export default () => (
  <board width="44mm" height="100mm" layers={4} autorouter="auto">
    <net name="VIN_RAW" />
    <net name="VBUS" />
    <net name="GND" />
    <net name="V12P" />
    <net name="V12N" />
    <net name="V5P" />
    <net name="VDD3" />
    <net name="USB_CC1" />
    <net name="USB_CC2" />
    <net name="USB_DP" />
    <net name="USB_DM" />
    <net name="A_RAW" />
    <net name="B_RAW" />
    <net name="C_RAW" />

    {/* ===== 前縁 (パネル側) 縦コントロール列: X=-22..-16 ===== */}
    {/* USB-C: 開口 -X (パネル) 向き。中心 X=-17 → 開口は端 -22 から ~0.65mm はみ出し、
        パッドは端から 2mm 以上内側。Y=+4 (パネル中央やや上)。 */}
    <TYPE_C_31_M_12 name="J1" pcbX={-17} pcbY={4} pcbRotation={-90} schX={-52} schY={0} />
    <trace from=".J1 > .pin15" to="net.VIN_RAW" />
    <trace from=".J1 > .pin16" to="net.VIN_RAW" />
    <trace from=".J1 > .pin13" to="net.GND" />
    <trace from=".J1 > .pin14" to="net.GND" />
    <trace from=".J1 > .pin1" to="net.GND" />
    <trace from=".J1 > .pin2" to="net.GND" />
    <trace from=".J1 > .pin3" to="net.GND" />
    <trace from=".J1 > .pin4" to="net.GND" />
    <trace from=".J1 > .pin6" to="net.USB_CC1" />
    <trace from=".J1 > .pin12" to="net.USB_CC2" />
    <trace from=".J1 > .pin8" to="net.USB_DP" />
    <trace from=".J1 > .pin10" to="net.USB_DP" />
    <trace from=".J1 > .pin9" to="net.USB_DM" />
    <trace from=".J1 > .pin7" to="net.USB_DM" />

    {/* 入力 PTC ヒューズ: USB VBUS (VIN_RAW) → 系 VBUS。過電流/ショート保護 */}
    <fuse name="F1" footprint="1812" currentRating="2A" voltageRating="30V" supplierPartNumbers={{ jlcpcb: ["C960026"] }} pcbX={-19} pcbY={14} schX={-46} schY={4} />
    <trace from=".F1 > .pin1" to="net.VIN_RAW" />
    <trace from=".F1 > .pin2" to="net.VBUS" />

    {/* PD 成立インジケータ LED: サイドビュー (横発光) XL-1606SYGC。
        発光面を USB-C 開口と同じ -X (パネル) 向きに。前縁上部に配置しパネル LED 穴へ。
        ※ 発光方向が逆なら pcbRotation を 90 に反転 (実機確認項目)。VBUS--4.7k-->LED-->PG */}
    <XL_1606SYGC name="D1" pcbX={-20} pcbY={26} pcbRotation={-90} schX={-46} schY={12} />
    <resistor name="R3" resistance="4.7k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23162"] }} pcbX={-16} pcbY={30} schX={-42} schY={12} />
    <trace from=".R3 > .pin1" to="net.VBUS" />
    <trace from=".R3 > .pin2" to=".D1 > .anode" />

    {/* 入力保護: TVS + バルク (電解 CE0 + セラミック C2) */}
    <diode name="D2" footprint="sma" pcbRotation={90} supplierPartNumbers={{ jlcpcb: ["C113962"] }} pcbX={-19.5} pcbY={20} schX={-46} schY={8} />
    <trace from=".D2 > .cathode" to="net.VBUS" />
    <trace from=".D2 > .anode" to="net.GND" />
    <capacitor name="C2" capacitance="10uF" footprint="1210" pcbRotation={90} supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={-20} pcbY={-5} schX={-42} schY={8} />
    <trace from=".C2 > .pin1" to="net.VBUS" />
    <trace from=".C2 > .pin2" to="net.GND" />
    {/* 入力バルク追加セラミック (電解廃止の補償、50V) */}
    <capacitor name="C3" capacitance="10uF" footprint="1210" pcbRotation={90} supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={-19} pcbY={-14} schX={-42} schY={16} />
    <trace from=".C3 > .pin1" to="net.VBUS" />
    <trace from=".C3 > .pin2" to="net.GND" />
    {/* 任意 THT 入力電解ランド (DNP / PCBA 非実装)。秋月等のリード電解 100uF/35V 以上を
        手付けで増設できる。2.5mm ピッチ。LCSC 無し = BOM/CPL から自動除外。pin1=+→VBUS */}
    <capacitor name="CE0H" capacitance="100uF" maxVoltageRating="35V" polarized
      footprint={<footprint>
        <platedhole portHints={["pin1"]} pcbX="1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" />
        <platedhole portHints={["pin2"]} pcbX="-1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" />
        <silkscreencircle pcbX="0mm" pcbY="0mm" radius="3.2mm" />
      </footprint>}
      pcbX={-12} pcbY={-36} schX={-46} schY={20} />
    <trace from=".CE0H > .pin1" to="net.VBUS" />
    <trace from=".CE0H > .pin2" to="net.GND" />

    {/* CH224K PD シンクコントローラ (20V 要求) */}
    <CH224K name="U1" pcbX={-16} pcbY={-23} schX={-30} schY={0} />
    <trace from=".U1 > .CC1" to="net.USB_CC1" />
    <trace from=".U1 > .CC2" to="net.USB_CC2" />
    <trace from=".U1 > .DP" to="net.USB_DP" />
    <trace from=".U1 > .DM" to="net.USB_DM" />
    <trace from=".U1 > .GND" to="net.GND" />
    <trace from=".U1 > .PG" to=".D1 > .cathode" />
    <resistor name="R1" resistance="1k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C21190"] }} pcbX={-20} pcbY={-29} schX={-34} schY={8} />
    <trace from=".R1 > .pin1" to="net.VBUS" />
    <trace from=".R1 > .pin2" to="net.VDD3" />
    <trace from=".U1 > .VDD" to="net.VDD3" />
    <capacitor name="C1" capacitance="1uF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C29936"] }} pcbX={-17} pcbY={-34} schX={-30} schY={11} />
    <trace from=".C1 > .pin1" to="net.VDD3" />
    <trace from=".C1 > .pin2" to="net.GND" />
    <resistor name="R2" resistance="10k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C25804"] }} pcbX={-16} pcbY={-29} schX={-34} schY={-6} />
    <trace from=".R2 > .pin1" to="net.VBUS" />
    <trace from=".R2 > .pin2" to=".U1 > .VBUS" />

    {/* ---- コンバータ A: V12P (buck) ---- */}
    <TPS5430DDAR name="A_U" pcbX={-9} pcbY={30} schX={0} schY={30} />
    <trace from=".A_U > .VIN" to="net.VBUS" />
    <trace from=".A_U > .GND" to="net.GND" />
    <trace from=".A_U > .PowerPAD" to="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-9.6} pcbY={29.4} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-9.6} pcbY={30.6} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-8.4} pcbY={29.4} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-8.4} pcbY={30.6} connectsTo="net.GND" />
    <capacitor name="A_Cin" capacitance="10uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={-9} pcbY={36} schX={-8} schY={34} />
    <trace from=".A_Cin > .pin1" to="net.VBUS" />
    <trace from=".A_Cin > .pin2" to="net.GND" />
    <capacitor name="A_Cb" capacitance="10nF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C57112"] }} pcbX={-9} pcbY={24} schX={-8} schY={26} />
    <trace from=".A_Cb > .pin1" to=".A_U > .BOOT" />
    <trace from=".A_Cb > .pin2" to=".A_U > .PH" />
    <SWPA6045S220MT name="A_L" pcbX={-1} pcbY={33} schX={6} schY={30} />
    <trace from=".A_U > .PH" to=".A_L > .pin1" />
    <trace from=".A_L > .pin2" to="net.A_RAW" />
    <diode name="A_D" footprint="sma" supplierPartNumbers={{ jlcpcb: ["C8678"] }} pcbX={0} pcbY={26} schX={0} schY={23} />
    <trace from=".A_D > .cathode" to=".A_U > .PH" />
    <trace from=".A_D > .anode" to="net.GND" />
    <resistor name="A_Rt" resistance="88.7k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23258"] }} pcbX={5} pcbY={35} schX={11} schY={32} />
    <trace from=".A_Rt > .pin1" to="net.A_RAW" />
    <trace from=".A_Rt > .pin2" to=".A_U > .VSENSE" />
    <resistor name="A_Rb" resistance="10k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C25804"] }} pcbX={5} pcbY={32} schX={11} schY={27} />
    <trace from=".A_Rb > .pin1" to=".A_U > .VSENSE" />
    <trace from=".A_Rb > .pin2" to="net.GND" />
    <capacitor name="A_Cff" capacitance="100pF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C14858"] }} pcbX={5} pcbY={28} schX={11} schY={36} />
    <trace from=".A_Cff > .pin1" to="net.A_RAW" />
    <trace from=".A_Cff > .pin2" to=".A_U > .VSENSE" />
    <capacitor name="A_Co1" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={34} schX={15} schY={32} />
    <trace from=".A_Co1 > .pin1" to="net.A_RAW" />
    <trace from=".A_Co1 > .pin2" to="net.GND" />
    <capacitor name="A_Co2" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={28} schX={15} schY={27} />
    <trace from=".A_Co2 > .pin1" to="net.A_RAW" />
    <trace from=".A_Co2 > .pin2" to="net.GND" />
    <chip name="A_FB" footprint="0805" pinLabels={{ pin1: "a", pin2: "b" }} supplierPartNumbers={{ jlcpcb: ["C1015"] }} pcbX={13} pcbY={33} schX={19} schY={30} />
    <trace from=".A_FB > .a" to="net.A_RAW" />
    <trace from=".A_FB > .b" to="net.V12P" />
    <capacitor name="A_Cf" capacitance="10uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={17} pcbY={32} schX={23} schY={30} />
    <trace from=".A_Cf > .pin1" to="net.V12P" />
    <trace from=".A_Cf > .pin2" to="net.GND" />
    <capacitor name="A_Cbk" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={22} schX={19} schY={26} />
    <trace from=".A_Cbk > .pin1" to="net.V12P" />
    <trace from=".A_Cbk > .pin2" to="net.GND" />
    <capacitor name="A_CEH" capacitance="100uF" maxVoltageRating="35V" polarized footprint={<footprint><platedhole portHints={["pin1"]} pcbX="1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" /><platedhole portHints={["pin2"]} pcbX="-1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" /><silkscreencircle pcbX="0mm" pcbY="0mm" radius="3.2mm" /></footprint>} pcbX={16} pcbY={22} schX={23} schY={23} />
    <trace from=".A_CEH > .pin1" to="net.V12P" />
    <trace from=".A_CEH > .pin2" to="net.GND" />
    {/* ---- コンバータ B: V5P (buck) ---- */}
    <TPS5430DDAR name="B_U" pcbX={-9} pcbY={4} schX={0} schY={4} />
    <trace from=".B_U > .VIN" to="net.VBUS" />
    <trace from=".B_U > .GND" to="net.GND" />
    <trace from=".B_U > .PowerPAD" to="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-9.6} pcbY={3.4} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-9.6} pcbY={4.6} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-8.4} pcbY={3.4} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-8.4} pcbY={4.6} connectsTo="net.GND" />
    <capacitor name="B_Cin" capacitance="10uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={-9} pcbY={10} schX={-8} schY={8} />
    <trace from=".B_Cin > .pin1" to="net.VBUS" />
    <trace from=".B_Cin > .pin2" to="net.GND" />
    <capacitor name="B_Cb" capacitance="10nF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C57112"] }} pcbX={-9} pcbY={-2} schX={-8} schY={0} />
    <trace from=".B_Cb > .pin1" to=".B_U > .BOOT" />
    <trace from=".B_Cb > .pin2" to=".B_U > .PH" />
    <SWPA6045S220MT name="B_L" pcbX={-1} pcbY={7} schX={6} schY={4} />
    <trace from=".B_U > .PH" to=".B_L > .pin1" />
    <trace from=".B_L > .pin2" to="net.B_RAW" />
    <diode name="B_D" footprint="sma" supplierPartNumbers={{ jlcpcb: ["C8678"] }} pcbX={0} pcbY={0} schX={0} schY={-3} />
    <trace from=".B_D > .cathode" to=".B_U > .PH" />
    <trace from=".B_D > .anode" to="net.GND" />
    <resistor name="B_Rt" resistance="30.9k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C2930090"] }} pcbX={5} pcbY={9} schX={11} schY={6} />
    <trace from=".B_Rt > .pin1" to="net.B_RAW" />
    <trace from=".B_Rt > .pin2" to=".B_U > .VSENSE" />
    <resistor name="B_Rb" resistance="10k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C25804"] }} pcbX={5} pcbY={6} schX={11} schY={1} />
    <trace from=".B_Rb > .pin1" to=".B_U > .VSENSE" />
    <trace from=".B_Rb > .pin2" to="net.GND" />
    <capacitor name="B_Cff" capacitance="100pF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C14858"] }} pcbX={5} pcbY={2} schX={11} schY={10} />
    <trace from=".B_Cff > .pin1" to="net.B_RAW" />
    <trace from=".B_Cff > .pin2" to=".B_U > .VSENSE" />
    <capacitor name="B_Co1" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={8} schX={15} schY={6} />
    <trace from=".B_Co1 > .pin1" to="net.B_RAW" />
    <trace from=".B_Co1 > .pin2" to="net.GND" />
    <capacitor name="B_Co2" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={2} schX={15} schY={1} />
    <trace from=".B_Co2 > .pin1" to="net.B_RAW" />
    <trace from=".B_Co2 > .pin2" to="net.GND" />
    <chip name="B_FB" footprint="0805" pinLabels={{ pin1: "a", pin2: "b" }} supplierPartNumbers={{ jlcpcb: ["C1015"] }} pcbX={13} pcbY={7} schX={19} schY={4} />
    <trace from=".B_FB > .a" to="net.B_RAW" />
    <trace from=".B_FB > .b" to="net.V5P" />
    <capacitor name="B_Cf" capacitance="10uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={17} pcbY={6} schX={23} schY={4} />
    <trace from=".B_Cf > .pin1" to="net.V5P" />
    <trace from=".B_Cf > .pin2" to="net.GND" />
    <capacitor name="B_Cbk" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={-4} schX={19} schY={0} />
    <trace from=".B_Cbk > .pin1" to="net.V5P" />
    <trace from=".B_Cbk > .pin2" to="net.GND" />
    <capacitor name="B_CEH" capacitance="100uF" maxVoltageRating="25V" polarized footprint={<footprint><platedhole portHints={["pin1"]} pcbX="1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" /><platedhole portHints={["pin2"]} pcbX="-1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" /><silkscreencircle pcbX="0mm" pcbY="0mm" radius="3.2mm" /></footprint>} pcbX={16} pcbY={-4} schX={23} schY={-3} />
    <trace from=".B_CEH > .pin1" to="net.V5P" />
    <trace from=".B_CEH > .pin2" to="net.GND" />
    {/* ---- コンバータ C: V12N (inverting) ---- */}
    <TPS5430DDAR name="C_U" pcbX={-9} pcbY={-22} schX={0} schY={-22} />
    <trace from=".C_U > .VIN" to="net.VBUS" />
    <trace from=".C_U > .GND" to="net.C_RAW" />
    <trace from=".C_U > .PowerPAD" to="net.C_RAW" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-9.6} pcbY={-22.6} connectsTo="net.C_RAW" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-9.6} pcbY={-21.4} connectsTo="net.C_RAW" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-8.4} pcbY={-22.6} connectsTo="net.C_RAW" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-8.4} pcbY={-21.4} connectsTo="net.C_RAW" />
    <capacitor name="C_Cin" capacitance="10uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={-9} pcbY={-16} schX={-8} schY={-18} />
    <trace from=".C_Cin > .pin1" to="net.VBUS" />
    <trace from=".C_Cin > .pin2" to="net.C_RAW" />
    <capacitor name="C_Cb" capacitance="10nF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C57112"] }} pcbX={-9} pcbY={-28} schX={-8} schY={-26} />
    <trace from=".C_Cb > .pin1" to=".C_U > .BOOT" />
    <trace from=".C_Cb > .pin2" to=".C_U > .PH" />
    <SWPA6045S220MT name="C_L" pcbX={-1} pcbY={-19} schX={6} schY={-22} />
    <trace from=".C_U > .PH" to=".C_L > .pin1" />
    <trace from=".C_L > .pin2" to="net.GND" />
    <diode name="C_D" footprint="sma" supplierPartNumbers={{ jlcpcb: ["C8678"] }} pcbX={0} pcbY={-26} schX={0} schY={-29} />
    <trace from=".C_D > .cathode" to=".C_U > .PH" />
    <trace from=".C_D > .anode" to="net.C_RAW" />
    <resistor name="C_Rt" resistance="88.7k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23258"] }} pcbX={5} pcbY={-17} schX={11} schY={-20} />
    <trace from=".C_Rt > .pin1" to="net.GND" />
    <trace from=".C_Rt > .pin2" to=".C_U > .VSENSE" />
    <resistor name="C_Rb" resistance="10k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C25804"] }} pcbX={5} pcbY={-20} schX={11} schY={-25} />
    <trace from=".C_Rb > .pin1" to=".C_U > .VSENSE" />
    <trace from=".C_Rb > .pin2" to="net.C_RAW" />
    <capacitor name="C_Cff" capacitance="100pF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C14858"] }} pcbX={5} pcbY={-24} schX={11} schY={-16} />
    <trace from=".C_Cff > .pin1" to="net.GND" />
    <trace from=".C_Cff > .pin2" to=".C_U > .VSENSE" />
    <capacitor name="C_Co1" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={-18} schX={15} schY={-20} />
    <trace from=".C_Co1 > .pin1" to="net.GND" />
    <trace from=".C_Co1 > .pin2" to="net.C_RAW" />
    <capacitor name="C_Co2" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={-24} schX={15} schY={-25} />
    <trace from=".C_Co2 > .pin1" to="net.GND" />
    <trace from=".C_Co2 > .pin2" to="net.C_RAW" />
    <chip name="C_FB" footprint="0805" pinLabels={{ pin1: "a", pin2: "b" }} supplierPartNumbers={{ jlcpcb: ["C1015"] }} pcbX={13} pcbY={-19} schX={19} schY={-22} />
    <trace from=".C_FB > .a" to="net.C_RAW" />
    <trace from=".C_FB > .b" to="net.V12N" />
    <capacitor name="C_Cf" capacitance="10uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C77102"] }} pcbX={17} pcbY={-20} schX={23} schY={-22} />
    <trace from=".C_Cf > .pin1" to="net.V12N" />
    <trace from=".C_Cf > .pin2" to="net.GND" />
    <capacitor name="C_Cbk" capacitance="22uF" footprint="1210" supplierPartNumbers={{ jlcpcb: ["C52306"] }} pcbX={9} pcbY={-30} schX={19} schY={-26} />
    <trace from=".C_Cbk > .pin1" to="net.GND" />
    <trace from=".C_Cbk > .pin2" to="net.V12N" />
    <capacitor name="C_CEH" capacitance="100uF" maxVoltageRating="35V" polarized footprint={<footprint><platedhole portHints={["pin1"]} pcbX="1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" /><platedhole portHints={["pin2"]} pcbX="-1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" /><silkscreencircle pcbX="0mm" pcbY="0mm" radius="3.2mm" /></footprint>} pcbX={16} pcbY={-30} schX={23} schY={-29} />
    <trace from=".C_CEH > .pin1" to="net.GND" />
    <trace from=".C_CEH > .pin2" to="net.V12N" />


    {/* 出力レール バルク電解は各コンバータ内 (A_CE/B_CE/C_CE) に表面実装。
        裏面はパネル連結インサート用に部品を置かない (片面 SMT)。 */}

    {/* ===== 16ピン Eurorack パワーヘッダ x1 (最下部)。分配はバスボード ===== */}
    <BH254V_16P name="J2" pcbX={0} pcbY={-43} pcbRotation={0} schX={44} schY={0} />
    <trace from=".J2 > .pin1" to="net.V12N" />
    <trace from=".J2 > .pin2" to="net.V12N" />
    <trace from=".J2 > .pin3" to="net.GND" />
    <trace from=".J2 > .pin4" to="net.GND" />
    <trace from=".J2 > .pin5" to="net.GND" />
    <trace from=".J2 > .pin6" to="net.GND" />
    <trace from=".J2 > .pin7" to="net.GND" />
    <trace from=".J2 > .pin8" to="net.GND" />
    <trace from=".J2 > .pin9" to="net.V12P" />
    <trace from=".J2 > .pin10" to="net.V12P" />
    <trace from=".J2 > .pin11" to="net.V5P" />
    <trace from=".J2 > .pin12" to="net.V5P" />
    {/* pin13-16 = CV/Gate バス: PSU は非接続 */}

    {/* ===== 取り付け穴 (M3、四隅) ===== */}
    <hole diameter="3.2mm" pcbX={-18} pcbY={46} />
    <hole diameter="3.2mm" pcbX={18} pcbY={46} />
    <hole diameter="3.2mm" pcbX={-18} pcbY={-46} />
    <hole diameter="3.2mm" pcbX={18} pcbY={-46} />

    {/* ===== 裏面 GND ベタ (ベタアース面 / サーマルマス、片面 SMT で無部品の裏を活用) ===== */}
    <copperpour connectsTo="net.GND" layer="bottom" clearance="0.3mm" />

    {/* ===== シルク ===== */}
    <silkscreentext text="PARTCH PowerBase PD" pcbX={4} pcbY={48} fontSize={1.2} layer="top" />
    <silkscreentext text="single-side SMT" pcbX={4} pcbY={-48} fontSize={1.0} layer="top" />
    <silkscreentext text="CEH/CE0H = optional THT elec (DNP)" pcbX={4} pcbY={-46} fontSize={0.9} layer="top" />
    {/* パネルに垂直接合する辺 (前縁 x=-22)。この辺をパネル裏に直角で固定する */}
    <silkscreentext text="<<< PANEL EDGE (USB-C / LED)" pcbX={-8} pcbY={40} fontSize={1} layer="top" schRotation={90} />
    <silkscreenpath layer="top" route={[{ x: -21.5, y: -48 }, { x: -21.5, y: 48 }]} />
  </board>
)
