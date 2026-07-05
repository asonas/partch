// CD プレーヤー 電源基板 (USB-PD 9V → 5V/3A + ドライブ給電兼データ中継 USB-A ハブ)
//
// ラックマウント自作 CD プレーヤー用の電源基板。partch PowerBase PD の +5V 系を単レール化し、
// 入力を 9V (PD モバイルバッテリ互換性最優先) に変更、さらに光学ドライブ用の
// 「電源注入 + データスルー」USB-A ハブを統合する。
//
// === アーキテクチャ ===
//   USB-C(PD) ── F1(PTC) ── CH224K (PD sink, 9V 要求) ── 9V バス(VBUS)
//        VBUS ── TPS5430 buck ── 5V / 3A (V5)
//        V5  ──┬─→ J4 (Pi Zero 2 W へ GPIO 5V 給電)
//              └─→ J3(USB-A).VCC (光学ドライブへ 5V 給電)
//   光学ドライブ ──USB-Aオス──→ J3(USB-A) ── D+/D- は基板上を通って J5 ──→ Pi の USB データ(ホスト)
//   ※ ドライブの電源は Pi を経由せず自前 5V レールから供給。データだけ Pi へ抜く。
//      スピンアップ電流と Pi 給電力不足を回避する設計。
//
// === 電源バジェット (5V レール) ===
//   Pi Zero 2 W ~0.6A + ドライブ スピンアップ ~1.5A + DAC/OLED ~0.05A ≒ ピーク 2.2A < 3A
//   入力 9V@~1.4A。9V は PD バッテリほぼ全機種が対応 (12V 非対応機が多い)。
//
// === 設計根拠 (datasheet) ===
//   - CH224K: docs/datasheets/CH224K-datasheet.pdf §5.2.1/§6.1 単抵抗モード
//       9V = CFG1 に 6.8kΩ を GND へ (R_CFG)。CFG2/CFG3 は NC。
//       VDD: VBUS--1k(R1)-->VDD--1uF(C1)-->GND。VBUS 検出: VBUS--10k(R2)-->pin8。PG=active-low
//   - TPS5430 (SLVS632): Vref=1.221V, 500kHz, 5.5-36V in, 3A。Vout=1.221*(1+Rtop/Rbot)
//       5V: Rt/Rb=30k/10k → 4.88V (5V±5%内、Basic抵抗化)。Cff(100pF) で位相余裕確保。
//   - インダクタ: SWPA8040S330MT (33uH, 8x8mm, 高 Isat)。3A 級レール用 (PowerBase の
//       22uH/Isat~2.3A では 3A に不足のため 33uH に変更)。
//   - キャッチダイオード: SS34 (3A 40V ショットキー)。
//
// === 堅牢性 ===
//   - 入力 PTC ヒューズ F1 (BSMD1812-200-30V, 2A hold)。USB VBUS 直後に直列。
//   - 入力バルク: セラミック C2/C3 + 任意 THT 電解ランド CE0H (DNP)。ドライブ スピンアップの
//     インラッシュ吸収 / PD バッテリの過電流保護トリップ防止。
//   - 出力バルク: セラミック Co/Cbk + 任意 THT 電解ランド CEHV (DNP)。
//   - 裏面 GND copperpour (ベタ GND 面 / リターンプレーン兼サーマルマス)。
//   - TPS5430 PowerPAD 直下にサーマルビア x4 (GND 面へ放熱)。
//
// NOTE: 基板外形 (70x50mm) は仮。光学ドライブ (HLDS GUD1N) 実寸計測後に筐体に合わせて改訂する。

import { TYPE_C_31_M_12 } from "./imports/TYPE_C_31_M_12"
import { CH224K } from "./imports/CH224K"
import { TPS5430DDAR } from "./imports/TPS5430DDAR"
import { SWPA8040S330MT } from "./imports/SWPA8040S330MT"
import { AF_90__WJDG } from "./imports/AF_90__WJDG"
import { USBLC6_2SC6 } from "./imports/USBLC6_2SC6"

// 任意 THT 電解ランド (秋月等のリード電解を手付けで増設できる。DNP=PCBA 非実装)。
// LCSC 番号を付けないので BOM/CPL 生成からは自動除外される。2.5mm ピッチ・φ0.9 穴。
const ElecPad = ({ name, cap, vmax, x, y, sx, sy }: any) => (
  <capacitor
    name={name}
    capacitance={cap}
    maxVoltageRating={vmax}
    polarized
    footprint={
      <footprint>
        <platedhole portHints={["pin1"]} pcbX="1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" />
        <platedhole portHints={["pin2"]} pcbX="-1.25mm" pcbY="0mm" shape="circle" holeDiameter="0.9mm" outerDiameter="1.8mm" />
        <silkscreencircle pcbX="0mm" pcbY="0mm" radius="3.2mm" />
      </footprint>
    }
    pcbX={x}
    pcbY={y}
    schX={sx}
    schY={sy}
  />
)

export default () => (
  /* JLCPCB 2層基準 (trace/space 0.10 / via hole-to-track 0.2mm) を満たすための router 設定:
     - minTraceWidth 0.15mm: 最小トレース幅 0.10mm に対しマージン確保
     - minTraceToPadEdgeClearance / minViaEdgeToPadEdgeClearance 0.16mm:
       router デフォルト 0.1mm だと via (パッド0.3/ドリル0.2) の穴縁-配線距離が
       0.15〜0.19mm となり JLCPCB の 0.2mm を割る。0.16mm なら 0.16+0.05=0.21mm。
     - ビア寸法は router デフォルト (0.3/0.2) のまま。minViaPadDiameter を 0.45mm 以上に
       すると router は 0.3mm 前提で障害物計算するため既存パッドと近接ショートする (実測)。
       残った hole-to-track 割れは verify_board.sh の後処理 (ドリル 0.15mm 縮小) で救う。
     詳細: docs/tscircuit-jlcpcb-workflow.md */
  <board width="70mm" height="50mm" layers={2} autorouter="auto" minTraceWidth="0.15mm" minTraceToPadEdgeClearance="0.16mm" minViaEdgeToPadEdgeClearance="0.16mm">
    <net name="VIN_RAW" />
    <net name="VBUS" />
    <net name="GND" />
    <net name="V5" />
    <net name="V5_RAW" />
    <net name="V5_DRV" />
    <net name="VDD3" />
    <net name="USB_CC1" />
    <net name="USB_CC2" />
    <net name="USB_DP" />
    <net name="USB_DM" />
    <net name="DRV_DP" />
    <net name="DRV_DM" />
    <net name="SBU1" />
    <net name="SBU2" />

    {/* ===== 入力: USB-C (PD ソース / モバイルバッテリ接続) ===== */}
    <TYPE_C_31_M_12 name="J1" pcbX={-31} pcbY={12} pcbRotation={-90} schX={-52} schY={0} />
    {/* J1 シェル穴 (NPTH φ0.75) の周囲に配線が入り込まないようキープアウト。
        JLCPCB の NPTH-to-track 0.2mm を autorouter が守れないため (検証で 0.11-0.16mm を再現) */}
    <keepout shape="circle" radius="0.8mm" pcbX={-30.09} pcbY={14.9} />
    <keepout shape="circle" radius="0.8mm" pcbX={-30.09} pcbY={9.1} />
    <trace from=".J1 > .pin15" to="net.VIN_RAW" thickness="0.8mm" />
    <trace from=".J1 > .pin16" to="net.VIN_RAW" thickness="0.8mm" />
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
    {/* SBU パッド (pin5/pin11) は未使用だがダミーネットに繋いで router の障害物にする。
        netless パッドは router が障害物として扱わず、配線が直上を通ってショートする (実測) */}
    <trace from=".J1 > .pin5" to="net.SBU1" />
    <trace from=".J1 > .pin11" to="net.SBU2" />
    <trace from=".J1 > .pin9" to="net.USB_DM" />
    <trace from=".J1 > .pin7" to="net.USB_DM" />

    {/* 入力 PTC ヒューズ: VIN_RAW → VBUS */}
    {/* F1 は J1 の VBUS パッド (x=-28.83, y=9.6/14.4) 直近に配置し、入力高電流経路 VIN_RAW を
        最短化する (遠回りすると autorouter が最小幅に絞り込むため)。 */}
    <fuse name="F1" footprint="1812" currentRating="2A" voltageRating="30V" supplierPartNumbers={{ jlcpcb: ["C960026"] }} pcbX={-24} pcbY={12} schX={-46} schY={4} />
    <trace from=".F1 > .pin1" to="net.VIN_RAW" thickness="1.2mm" />
    <trace from=".F1 > .pin2" to="net.VBUS" thickness="1.2mm" />

    {/* 入力保護 TVS (SMAJ12A): 9V バス向け。クランプ ~19.9V で TPS5430 の VIN 絶対最大 36V を
        十分下回る (SMAJ24A=クランプ38.9V は 36V 超で不適のため変更)。JLCPCB preferred 品。 */}
    <diode name="D2" footprint="sma" pcbRotation={90} supplierPartNumbers={{ jlcpcb: ["C19077531"] }} pcbX={-31} pcbY={1} schX={-46} schY={-6} />
    <trace from=".D2 > .cathode" to="net.VBUS" thickness="0.8mm" />
    <trace from=".D2 > .anode" to="net.GND" />
    <capacitor name="C2" capacitance="10uF" footprint="0805" supplierPartNumbers={{ jlcpcb: ["C15850"] }} pcbX={-25.4} pcbY={1} schX={-42} schY={-6} />
    <trace from=".C2 > .pin1" to="net.VBUS" />
    <trace from=".C2 > .pin2" to="net.GND" />
    <capacitor name="C3" capacitance="22uF" footprint="1206" supplierPartNumbers={{ jlcpcb: ["C12891"] }} pcbX={-26} pcbY={-4} schX={-42} schY={-10} />
    <trace from=".C3 > .pin1" to="net.VBUS" />
    <trace from=".C3 > .pin2" to="net.GND" />
    {/* 任意 THT 入力電解ランド (DNP)。pin1=+→VBUS */}
    <ElecPad name="CE0H" cap="100uF" vmax="25V" x={-31} y={-13} sx={-46} sy={-14} />
    <trace from=".CE0H > .pin1" to="net.VBUS" />
    <trace from=".CE0H > .pin2" to="net.GND" />

    {/* ===== CH224K PD シンク (9V 要求) ===== */}
    <CH224K name="U1" pcbX={-18} pcbY={10} schX={-30} schY={0} />
    <trace from=".U1 > .CC1" to="net.USB_CC1" />
    <trace from=".U1 > .CC2" to="net.USB_CC2" />
    <trace from=".U1 > .DP" to="net.USB_DP" />
    <trace from=".U1 > .DM" to="net.USB_DM" />
    <trace from=".U1 > .GND" to="net.GND" />
    <trace from=".U1 > .PG" to=".D1 > .cathode" />
    <resistor name="R1" resistance="1k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C21190"] }} pcbX={-23} pcbY={4} schX={-34} schY={8} />
    <trace from=".R1 > .pin1" to="net.VBUS" />
    <trace from=".R1 > .pin2" to="net.VDD3" />
    <trace from=".U1 > .VDD" to="net.VDD3" />
    <capacitor name="C1" capacitance="1uF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C15849"] }} pcbX={-18} pcbY={4} schX={-30} schY={11} />
    <trace from=".C1 > .pin1" to="net.VDD3" />
    <trace from=".C1 > .pin2" to="net.GND" />
    <resistor name="R2" resistance="10k" footprint="0805" supplierPartNumbers={{ jlcpcb: ["C17414"] }} pcbX={-13} pcbY={4} schX={-34} schY={-6} />
    <trace from=".R2 > .pin1" to="net.VBUS" />
    <trace from=".R2 > .pin2" to=".U1 > .VBUS" />
    {/* 9V 選択: CFG1 → 6.8k → GND */}
    <resistor name="R_CFG" resistance="6.8k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23212"] }} pcbX={-18} pcbY={17} schX={-30} schY={-6} />
    <trace from=".U1 > .CFG1" to=".R_CFG > .pin1" />
    <trace from=".R_CFG > .pin2" to="net.GND" />

    {/* PD 成立インジケータ LED: VBUS--4.7k(R3)-->D1.anode、D1.cathode-->U1.PG */}
    <led name="D1" footprint="0805" color="green" supplierPartNumbers={{ jlcpcb: ["C2297"] }} pcbX={-31} pcbY={-8} pcbRotation={-90} schX={-46} schY={12} />
    <resistor name="R3" resistance="4.7k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23162"] }} pcbX={-26} pcbY={-8} schX={-42} schY={12} />
    <trace from=".R3 > .pin1" to="net.VBUS" />
    <trace from=".R3 > .pin2" to=".D1 > .anode" />
    {/* 5V レール OK インジケータ: V5--4.7k(R4)-->D4.anode、D4.cathode-->GND。
        バックが 5V を出力していれば点灯 (レギュレータ動作確認)。 */}
    <led name="D4" footprint="0805" color="green" supplierPartNumbers={{ jlcpcb: ["C2297"] }} pcbX={28} pcbY={-15} pcbRotation={-90} schX={28} schY={12} />
    <resistor name="R4" resistance="4.7k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23162"] }} pcbX={24} pcbY={-15} schX={24} schY={12} />
    <trace from=".R4 > .pin1" to="net.V5" />
    <trace from=".R4 > .pin2" to=".D4 > .anode" />
    <trace from=".D4 > .cathode" to="net.GND" />
    {/* ドライブ給電 OK インジケータ: V5_DRV--4.7k(R5)-->D5.anode、D5.cathode-->GND。
        F2 通過後の給電が生きていれば点灯 (F2 トリップで消灯 = ヒューズ状態が見える)。 */}
    <led name="D5" footprint="0805" color="green" supplierPartNumbers={{ jlcpcb: ["C2297"] }} pcbX={21} pcbY={-9} pcbRotation={-90} schX={32} schY={12} />
    <resistor name="R5" resistance="4.7k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C23162"] }} pcbX={21} pcbY={-6} schX={28} schY={8} />
    <trace from=".R5 > .pin1" to="net.V5_DRV" />
    <trace from=".R5 > .pin2" to=".D5 > .anode" />
    <trace from=".D5 > .cathode" to="net.GND" />

    {/* ===== TPS5430 降圧 5V/3A ===== */}
    <TPS5430DDAR name="U2" pcbX={-1} pcbY={9} schX={0} schY={0} />
    <trace from=".U2 > .VIN" to="net.VBUS" thickness="1.2mm" />
    <trace from=".U2 > .GND" to="net.GND" />
    <trace from=".U2 > .PowerPAD" to="net.GND" />
    {/* PowerPAD 直下サーマルビア x4 */}
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-1.6} pcbY={8.4} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-0.4} pcbY={8.4} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-1.6} pcbY={9.6} connectsTo="net.GND" />
    <via fromLayer="top" toLayer="bottom" holeDiameter="0.3mm" outerDiameter="0.6mm" pcbX={-0.4} pcbY={9.6} connectsTo="net.GND" />
    <capacitor name="Cin" capacitance="10uF" footprint="0805" supplierPartNumbers={{ jlcpcb: ["C15850"] }} pcbX={-7} pcbY={17} schX={-8} schY={4} />
    <trace from=".Cin > .pin1" to="net.VBUS" thickness="1.2mm" />
    <trace from=".Cin > .pin2" to="net.GND" />
    <capacitor name="Cb" capacitance="10nF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C57112"] }} pcbX={-7} pcbY={2} schX={-8} schY={-4} />
    <trace from=".Cb > .pin1" to=".U2 > .BOOT" />
    <trace from=".Cb > .pin2" to=".U2 > .PH" />
    <SWPA8040S330MT name="L1" pcbX={10} pcbY={17} schX={6} schY={0} />
    <trace from=".U2 > .PH" to=".L1 > .pin1" thickness="1.2mm" />
    <trace from=".L1 > .pin2" to="net.V5_RAW" thickness="1.2mm" />
    <diode name="D3" footprint="sma" supplierPartNumbers={{ jlcpcb: ["C8678"] }} pcbX={7} pcbY={1} schX={0} schY={-7} />
    <trace from=".D3 > .cathode" to=".U2 > .PH" thickness="1.2mm" />
    <trace from=".D3 > .anode" to="net.GND" />
    {/* Rt=30k(Basic) / Rb=10k → Vout=1.221*(1+30/10)=4.88V。30.9k(Extended)を Basic 化して
        ローディング手数料を削減。4.88V は 5V±5% 内で Pi/ドライブ/DAC すべて許容。 */}
    <resistor name="Rt" resistance="30k" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C22984"] }} pcbX={16} pcbY={9} schX={11} schY={2} />
    <trace from=".Rt > .pin1" to="net.V5_RAW" />
    <trace from=".Rt > .pin2" to=".U2 > .VSENSE" />
    <resistor name="Rb" resistance="10k" footprint="0805" supplierPartNumbers={{ jlcpcb: ["C17414"] }} pcbX={16} pcbY={4} schX={11} schY={-3} />
    <trace from=".Rb > .pin1" to=".U2 > .VSENSE" />
    <trace from=".Rb > .pin2" to="net.GND" />
    <capacitor name="Cff" capacitance="100pF" footprint="0603" supplierPartNumbers={{ jlcpcb: ["C14858"] }} pcbX={20} pcbY={11} schX={11} schY={6} />
    <trace from=".Cff > .pin1" to="net.V5_RAW" />
    <trace from=".Cff > .pin2" to=".U2 > .VSENSE" />
    <capacitor name="Co1" capacitance="22uF" footprint="1206" supplierPartNumbers={{ jlcpcb: ["C12891"] }} pcbX={18} pcbY={21} schX={15} schY={2} />
    <trace from=".Co1 > .pin1" to="net.V5_RAW" thickness="0.8mm" />
    <trace from=".Co1 > .pin2" to="net.GND" />
    <capacitor name="Co2" capacitance="22uF" footprint="1206" supplierPartNumbers={{ jlcpcb: ["C12891"] }} pcbX={23} pcbY={21} schX={15} schY={-3} />
    <trace from=".Co2 > .pin1" to="net.V5_RAW" thickness="0.8mm" />
    <trace from=".Co2 > .pin2" to="net.GND" />
    {/* フェライトビーズ: V5_RAW → V5 (ポストフィルタ)。V5 レール全負荷 (Pi 0.6A + ドライブ
        読取 ~1A / スピンアップ 1.5A ≒ ピーク 2.2A) が直列に通るため電力用ビーズを使う。
        BLM31PG121SN1L (1206): 120Ω@100MHz, 定格 3.5A@85°C, DCR 20mΩ max。
        旧 C1015 (GZ2012D101TF 0805, 800mA/150mΩ) は定格不足 = 飽和 + ~0.3V 降下のため置換 (2026-07-05)。 */}
    <chip name="FB1" footprint="1206" pinLabels={{ pin1: "a", pin2: "b" }} supplierPartNumbers={{ jlcpcb: ["C85841"] }} pcbX={25} pcbY={9} schX={19} schY={0} />
    <trace from=".FB1 > .a" to="net.V5_RAW" thickness="1.2mm" />
    <trace from=".FB1 > .b" to="net.V5" thickness="1.2mm" />
    <capacitor name="Cf" capacitance="10uF" footprint="0805" supplierPartNumbers={{ jlcpcb: ["C15850"] }} pcbX={30} pcbY={12} schX={23} schY={0} />
    <trace from=".Cf > .pin1" to="net.V5" />
    <trace from=".Cf > .pin2" to="net.GND" />
    <capacitor name="Cbk" capacitance="22uF" footprint="1206" supplierPartNumbers={{ jlcpcb: ["C12891"] }} pcbX={30} pcbY={5} schX={23} schY={-4} />
    <trace from=".Cbk > .pin1" to="net.V5" />
    <trace from=".Cbk > .pin2" to="net.GND" />
    {/* 任意 THT 出力電解ランド (DNP)。pin1=+→V5 */}
    <ElecPad name="CEHV" cap="100uF" vmax="25V" x={29} y={-3} sx={27} sy={-7} />
    <trace from=".CEHV > .pin1" to="net.V5" />
    <trace from=".CEHV > .pin2" to="net.GND" />

    {/* ===== USB-A ハブ (ドライブ給電 + データ中継) ===== */}
    {/* ドライブ給電は V5 → F2(ポリヒューズ) → V5_DRV → J3.VCC。ドライブ短絡時に F2 が
        トリップし、Pi(J4) を巻き込まずにドライブ系だけ切り離す (USB ポートの定石)。
        F2 は F1 と同型 (C960026, 1812, 2A hold) で部品種を増やさない。 */}
    <fuse name="F2" footprint="1812" currentRating="2A" voltageRating="30V" supplierPartNumbers={{ jlcpcb: ["C960026"] }} pcbX={16} pcbY={-6} schX={36} schY={4} />
    <trace from=".F2 > .pin1" to="net.V5" thickness="1.2mm" />
    <trace from=".F2 > .pin2" to="net.V5_DRV" thickness="1.2mm" />
    <AF_90__WJDG name="J3" pcbX={6} pcbY={-13} schX={44} schY={4} />
    <trace from=".J3 > .VCC" to="net.V5_DRV" thickness="1.2mm" />
    <trace from=".J3 > .D_POS" to="net.DRV_DP" />
    <trace from=".J3 > .D_NEG" to="net.DRV_DM" />
    <trace from=".J3 > .GND" to="net.GND" />
    <trace from=".J3 > .SHLD1" to="net.GND" />
    {/* ドライブ USB データ線の ESD 保護 (USBLC6-2SC6)。外部に出るケーブル経由の ESD から
        Pi の USB を守る。pin1/6=I/O1=D+, pin3/4=I/O2=D-, pin2=GND, pin5=VBUS(クランプ=V5)。 */}
    <USBLC6_2SC6 name="U3" pcbX={-9} pcbY={-13} schX={32} schY={-4} />
    <trace from=".U3 > .pin1" to="net.DRV_DP" />
    <trace from=".U3 > .pin6" to="net.DRV_DP" />
    <trace from=".U3 > .pin3" to="net.DRV_DM" />
    <trace from=".U3 > .pin4" to="net.DRV_DM" />
    <trace from=".U3 > .GND" to="net.GND" />
    <trace from=".U3 > .VBUS" to="net.V5" />

    {/* ===== Pi Zero 2 W 接続ヘッダ ===== */}
    {/* J4: Pi GPIO 5V 給電 (5V / GND) */}
    <pinheader name="J4" pinCount={2} pitch="2.54mm" footprint="pinrow2" pcbX={-24} pcbY={-22} schX={44} schY={-8} />
    <trace from=".J4 > .pin1" to="net.V5" thickness="1.2mm" />
    <trace from=".J4 > .pin2" to="net.GND" />
    {/* J5: Pi USB データ (D+ / D- / GND)。Pi の micro-USB(ホスト) へ。VBUS は通さない */}
    <pinheader name="J5" pinCount={3} pitch="2.54mm" footprint="pinrow3" pcbX={-15} pcbY={-22} schX={44} schY={-14} />
    <trace from=".J5 > .pin1" to="net.DRV_DP" />
    <trace from=".J5 > .pin2" to="net.DRV_DM" />
    <trace from=".J5 > .pin3" to="net.GND" />

    {/* ===== 取り付け穴 (M3, 四隅。縁から約4mm内側に余白を確保) ===== */}
    <hole diameter="3.2mm" pcbX={-31} pcbY={21} />
    <hole diameter="3.2mm" pcbX={31} pcbY={21} />
    <hole diameter="3.2mm" pcbX={-31} pcbY={-21} />
    <hole diameter="3.2mm" pcbX={31} pcbY={-21} />

    {/* ===== 裏面 GND ベタ ===== */}
    <copperpour connectsTo="net.GND" layer="bottom" clearance="0.3mm" />

    {/* ===== シルク (部品の上を避け、上部の空きバンド y=24-27 と各コネクタ脇に配置) ===== */}
    <silkscreentext text="PARTCH CD-Player PSU 9V->5V/3A" pcbX={0} pcbY={23.5} fontSize={1.2} layer="top" />
    <silkscreentext text="CE0H/CEHV = optional THT elec (DNP)" pcbX={0} pcbY={21.8} fontSize={0.8} layer="top" />
    {/* LED インジケータのラベル (D1=PD成立, D4=5V出力OK, D5=ドライブ給電OK) */}
    <silkscreentext text="PD" pcbX={-31} pcbY={-4} fontSize={0.9} layer="top" />
    <silkscreentext text="DRV" pcbX={25} pcbY={-9} fontSize={0.9} layer="top" />
    <silkscreentext text="5V" pcbX={28} pcbY={-12} fontSize={0.9} layer="top" />
    {/* J3(USB-A) の脇に「DRIVE」(本体が下端まで伸びるので右脇に置く) */}
    <silkscreentext text="DRIVE" pcbX={20} pcbY={-13} fontSize={1.0} layer="top" />
    {/* J4/J5(Pi 接続) のピン配列を明示 (下は基板端で狭いため上に置く) */}
    <silkscreentext text="J4: 1=5V 2=G" pcbX={-24} pcbY={-18} fontSize={0.8} layer="top" />
    <silkscreentext text="J5: 1=D+ 2=D- 3=G" pcbX={-12} pcbY={-18} fontSize={0.8} layer="top" />
  </board>
)
