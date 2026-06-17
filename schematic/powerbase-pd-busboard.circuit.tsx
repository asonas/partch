// Partch PowerBase PD - バスボード (電源分配基板)
//
// PowerBase PD メインボードの 16ピンヘッダ (J2) から 1 本のフラットケーブルで受け、
// 複数の Eurorack モジュールへ電源を分配するパッシブなバスボード。
// (uZeus 等の "フライングバス" / バスボードと同じ役割。PowerBase PD manual の
//  「他社製バスボードと一緒に使う」構成に相当)
//
// === 構成 ===
//   - J0: 入力 16ピン (メインボード J2 からのフラットケーブル)
//   - J1..J5: 出力 16ピン x5 (各モジュールへ)
//   - 全ヘッダを 1:1 で完全バス接続 (-12V/GND/+12V/+5V + CV/Gate バスも共有)
//   - 各電源レールにバルク電解 (100uF) を1本ずつ配置しケーブル長による電圧降下を緩和
//
// === Eurorack 16ピン ピンアサイン (Doepfer A-100、PowerBase PD と一致) ===
//   pin1,2=-12V(赤線) / 3-8=GND / 9,10=+12V / 11,12=+5V / 13,14=CV bus / 15,16=Gate bus
//
// === 注意 (PowerBase PD manual) ===
//   電源生成回路を持つ「アクティブ型」バスボードとは併用しない (電源同士の衝突で破損の恐れ)。
//   本基板は完全パッシブ。総消費は +12V/-12V 各 1A・合計 ~24W 以内で使用する。
//
// 部品: ボックスヘッダ BH254V-16P (C492443) x6、電解 100uF/35V (RVT C72478) x4。

import { BH254V_16P } from "./imports/BH254V_16P"
import { RVT1V101M0607 } from "./imports/RVT1V101M0607"

// 16ピンを 1:1 でバスするネット名 (各ピン位置)
const PIN_NET: Record<number, string> = {
  1: "V12N", 2: "V12N",
  3: "GND", 4: "GND", 5: "GND", 6: "GND", 7: "GND", 8: "GND",
  9: "V12P", 10: "V12P",
  11: "V5P", 12: "V5P",
  13: "CVBUS", 14: "CVBUS", 15: "GATEBUS", 16: "GATEBUS",
}

const HEADERS = [
  { name: "J0", x: -75, label: "IN" }, // 入力 (メインボードから)
  { name: "J1", x: -45 },
  { name: "J2", x: -15 },
  { name: "J3", x: 15 },
  { name: "J4", x: 45 },
  { name: "J5", x: 75 },
]

export default () => (
  <board width="172mm" height="28mm" layers={2} autorouter="auto">
    <net name="V12N" />
    <net name="V12P" />
    <net name="V5P" />
    <net name="GND" />
    <net name="CVBUS" />
    <net name="GATEBUS" />

    {HEADERS.map((h, hi) => (
      <group key={h.name}>
        <BH254V_16P name={h.name} pcbX={h.x} pcbY={0} schX={hi * 24 - 60} schY={0} />
        {Array.from({ length: 16 }, (_, i) => (
          <trace key={`${h.name}-${i + 1}`} from={`.${h.name} > .pin${i + 1}`} to={`net.${PIN_NET[i + 1]}`} />
        ))}
      </group>
    ))}

    {/* レールごとのバルク電解 (ケーブル降下緩和) */}
    <RVT1V101M0607 name="CE1" pcbX={-55} pcbY={9} schX={-60} schY={10} />
    <trace from=".CE1 > .pin1" to="net.V12P" />
    <trace from=".CE1 > .pin2" to="net.GND" />
    <RVT1V101M0607 name="CE2" pcbX={-20} pcbY={9} schX={-30} schY={10} />
    <trace from=".CE2 > .pin1" to="net.V5P" />
    <trace from=".CE2 > .pin2" to="net.GND" />
    {/* -12V: pin1(+)=GND, pin2(-)=V12N */}
    <RVT1V101M0607 name="CE3" pcbX={20} pcbY={9} schX={0} schY={10} />
    <trace from=".CE3 > .pin1" to="net.GND" />
    <trace from=".CE3 > .pin2" to="net.V12N" />
    <RVT1V101M0607 name="CE4" pcbX={55} pcbY={9} schX={30} schY={10} />
    <trace from=".CE4 > .pin1" to="net.V12P" />
    <trace from=".CE4 > .pin2" to="net.GND" />

    {/* 取り付け穴 (M3) */}
    <hole diameter="3.2mm" pcbX={-83} pcbY={-11} />
    <hole diameter="3.2mm" pcbX={83} pcbY={-11} />
    <hole diameter="3.2mm" pcbX={-83} pcbY={11} />
    <hole diameter="3.2mm" pcbX={83} pcbY={11} />

    <silkscreentext text="PARTCH PowerBase PD - BUS BOARD" pcbX={0} pcbY={-11} fontSize={1.4} layer="top" />
    <silkscreentext text="IN" pcbX={-75} pcbY={6} fontSize={1.2} layer="top" />
    <silkscreentext text="pin1 = -12V (red stripe)" pcbX={70} pcbY={-6} fontSize={1.0} layer="top" />
  </board>
)
