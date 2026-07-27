# Basic Oscillator v4 tscircuit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Daisy Seed3を中心とするBasic Oscillator v4について、THT操作基板と片面SMDインターフェース基板の回路図、PCB配置、Circuit JSON検証、SVGスナップショットを実装する。

**Architecture:** `schematic/components/basic-oscillator-v4/`に物理部品、基板間契約、Seed3ソケット、機能別回路ブロックを分離する。二つのtop-level回路は共有コンポーネントを合成するだけにし、24pinの`J_PANEL`を唯一の基板間電気接続とする。各回路ブロックはCircuit JSONの不変条件を先にテストし、失敗を確認してから最小実装する。

**Tech Stack:** TypeScript 5.9、React TSX、tscircuit 0.0.2155、`@tscircuit/cli` 0.1.1750、Bun test、Node test、Circuit JSON、SVG snapshot

## Global Constraints

- 作業ディレクトリは既存worktree `feature/basic-oscillator-v4-tscircuit`を使う。
- 実装・修正はRed、Green、Refactorの順に一つの失敗テストずつ進める。
- コミットは`git ai-commit`だけを使い、`git commit`を直接実行しない。
- tscircuitのpropsやCLIオプションを推測しない。不明な場合はローカル型定義または`npx --yes tsci <command> --help`で確認する。
- THT基板は2層、39mm×110mmとし、抵抗、コンデンサー、ダイオード、IC、SMD padを載せない。
- インターフェース基板は4層、39mm×110mmとし、PCBA対象のSMD部品を`layer="top"`へ集約する。
- Seed3ソケット、J_PANEL、Eurorack IDCはTHTかつ手はんだ対象とする。
- `J_PANEL`のpin番号、net、向きは`schematic/contracts/basic-oscillator-v4-panel-interface.json`を唯一の契約ソースとする。
- AGNDとDGNDはインターフェース基板上の0Ω抵抗一箇所だけで接続する。
- USB VBUSとラック由来5Vは、ロードスイッチとSchottky ORingを介して`SEED_VIN`へ入れる。
- MIDI INの絶縁前netはAGND/DGNDへ接続しない。MIDI THRUはUART TXやfirmwareを経由させない。
- Seed3内蔵AC結合と重複する10µF直列コンデンサーを音声出力へ追加しない。
- Gerber、BOM、CPL生成は本計画の範囲外とする。
- 各タスクの完了時に、変更対象だけを`git ai-commit`でコミットする。

---

## Task 1: Circuit JSONテスト基盤と共有契約を作る

**Files:**

- Modify: `schematic/package.json`
- Create: `schematic/tests/basic-oscillator-v4/render-circuit.tsx`
- Create: `schematic/tests/basic-oscillator-v4/circuit-json-helpers.ts`
- Create: `schematic/tests/basic-oscillator-v4/panel-interface-contract.test.ts`
- Create: `schematic/components/basic-oscillator-v4/panel-interface.tsx`

**Consumes:**

- `schematic/contracts/basic-oscillator-v4-panel-interface.json`
- `Circuit`, `AnyCircuitElement` exported by `tscircuit`

**Produces:**

```ts
export async function renderCircuit(
  element: React.ReactElement,
): Promise<AnyCircuitElement[]>

export function sourceComponents(
  circuitJson: AnyCircuitElement[],
): AnyCircuitElement[]

export function sourceTraces(
  circuitJson: AnyCircuitElement[],
): AnyCircuitElement[]

export const PANEL_INTERFACE_PINS: readonly PanelInterfacePin[]

export function PanelInterfaceConnector(
  props: PanelInterfaceConnectorProps,
): React.ReactElement
```

- [ ] **Step 1: 依存関係をworktreeへ復元する**

Run:

```bash
npm install
```

Expected: `schematic/node_modules/tscircuit`が作られ、lockfileに差分が出ない。

- [ ] **Step 2: 共有契約の失敗テストを一つ追加する**

`panel-interface-contract.test.ts`へ、JSON契約の24本を`PANEL_INTERFACE_PINS`が同じ順序、pin番号、netで公開するテストだけを書く。

```ts
import { describe, expect, test } from "bun:test"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"
import { PANEL_INTERFACE_PINS } from "../../components/basic-oscillator-v4/panel-interface"

describe("J_PANEL contract", () => {
  test("exports all 24 logical pins without renumbering", () => {
    expect(PANEL_INTERFACE_PINS).toEqual(
      contract.pins.map(({ pin, net }) => ({ pin, net })),
    )
  })
})
```

- [ ] **Step 3: Redを確認する**

Run:

```bash
bun test tests/basic-oscillator-v4/panel-interface-contract.test.ts
```

Expected: `panel-interface.tsx`が存在しないため失敗する。

- [ ] **Step 4: 契約配列と2x12 footprintを最小実装する**

`panel-interface.tsx`はJSONをimportしてpin labelsを生成し、共通front-viewでpin 2がpin 1の右、pin 3がpin 1の下になるfootprintを返す。

```tsx
import type { ChipProps } from "tscircuit"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"

export const PANEL_INTERFACE_PINS = contract.pins.map(({ pin, net }) => ({
  pin,
  net,
}))

const pinLabels = Object.fromEntries(
  PANEL_INTERFACE_PINS.map(({ pin, net }) => [`pin${pin}`, net]),
)

const footprint = (
  <footprint>
    {PANEL_INTERFACE_PINS.map(({ pin }) => {
      const row = Math.floor((pin - 1) / 2)
      const column = (pin - 1) % 2
      return (
        <platedhole
          key={pin}
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.7mm"
          pcbX={(column - 0.5) * 2.54}
          pcbY={13.97 - row * 2.54}
          portHints={[`pin${pin}`]}
        />
      )
    })}
  </footprint>
)
```

コンポーネントpropsには`name`、`layer`、`pcbX`、`pcbY`、`pcbRotation`、`schX`、`schY`、`gender: "male" | "female"`を持たせる。genderはシルク表記と部品名に反映し、電気pin番号は変えない。

- [ ] **Step 5: Greenを確認する**

Run:

```bash
bun test tests/basic-oscillator-v4/panel-interface-contract.test.ts
npm run typecheck
```

Expected: 1 test pass、型エラー0件。

- [ ] **Step 6: レンダリングhelperを追加する**

```tsx
import type { ReactElement } from "react"
import { Circuit, type AnyCircuitElement } from "tscircuit"

export async function renderCircuit(
  element: ReactElement,
): Promise<AnyCircuitElement[]> {
  const circuit = new Circuit()
  circuit.add(element)
  await circuit.renderUntilSettled()
  return circuit.getCircuitJson()
}
```

`circuit-json-helpers.ts`には`type`で要素を絞る副作用のない関数だけを置く。privateなtscircuit内部APIには依存しない。

- [ ] **Step 7: npm scriptを追加し、全基準テストを実行する**

`package.json`:

```json
"test:v4-circuits": "bun test tests/basic-oscillator-v4",
"test:v4": "npm run test:v4-interface && npm run test:v4-circuits"
```

Run:

```bash
npm run test:v4
npm run typecheck
```

Expected: 既存契約テストと新規テストがすべてpassする。

- [ ] **Step 8: コミットする**

```bash
git ai-commit
```

Commit message: `Add Basic Oscillator v4 circuit test foundation`

---

## Task 2: THT操作基板を実装する

**Files:**

- Create: `schematic/components/basic-oscillator-v4/panel-parts.tsx`
- Create: `schematic/basic-oscillator-v4-panel-pcb.circuit.tsx`
- Create: `schematic/tests/basic-oscillator-v4/panel-board.test.tsx`

**Consumes:**

- `PanelInterfaceConnector`
- v3の`PotRK09`と`Thonkiconn` footprint
- 承認座標と39mm×110mm外形

**Produces:**

```ts
export function PotRK09(props: PotRK09Props): React.ReactElement
export function Thonkiconn(props: ThonkiconnProps): React.ReactElement
export function StatusLed3mm(props: StatusLed3mmProps): React.ReactElement
export default function BasicOscillatorV4PanelBoard(): React.ReactElement
```

- [ ] **Step 1: 外形と部品数量の失敗テストを追加する**

トップレベルをレンダリングし、次だけを検査する。

```ts
expect(board.width).toBe(39)
expect(board.height).toBe(110)
expect(board.layers).toBe(2)
expect(componentNames(json, /^VR[1-4]$/)).toHaveLength(4)
expect(componentNames(json, /^J_(MIDI_IN|MIDI_THRU|AUDIO_OUT)$/)).toHaveLength(3)
expect(componentNames(json, /^LED_STATUS$/)).toHaveLength(1)
expect(componentNames(json, /^J_PANEL$/)).toHaveLength(1)
```

- [ ] **Step 2: Redを確認する**

Run:

```bash
bun test tests/basic-oscillator-v4/panel-board.test.tsx
```

Expected: top-level回路が存在しないため失敗する。

- [ ] **Step 3: パネル物理部品をv3から抽出して実装する**

- `PotRK09`: ALPS RK09D系、B10k、5pin THT footprint。
- `Thonkiconn`: PJ366ST、Tip/Ring/Sleeveの3pin THT footprint。
- `StatusLed3mm`: anode/cathodeの2pin、2.54mm pitch、3mm外形シルク。
- 全部品へ意味のあるpin labelを付ける。
- フレーム端子は仕様どおり接続先を決め、未接続のまま残す場合は`mustBeConnected`を付けない。

- [ ] **Step 4: top-level基板を最小実装する**

```tsx
export default () => (
  <board width="39mm" height="110mm" layers={2}>
    <PotRK09 name="VR1" pcbX={-9} pcbY={35} />
    <PotRK09 name="VR2" pcbX={9} pcbY={35} />
    <PotRK09 name="VR3" pcbX={-9} pcbY={15} />
    <PotRK09 name="VR4" pcbX={9} pcbY={15} />
    <Thonkiconn name="J_MIDI_IN" pcbX={-9} pcbY={-12} />
    <Thonkiconn name="J_MIDI_THRU" pcbX={9} pcbY={-12} />
    <Thonkiconn name="J_AUDIO_OUT" pcbX={0} pcbY={-34} />
    <cutout name="USB_OPENING" shape="rect" width="11mm" height="5mm" pcbX={-8} pcbY={-48} />
    <StatusLed3mm name="LED_STATUS" pcbX={10} pcbY={-48} />
    <PanelInterfaceConnector
      name="J_PANEL"
      gender="female"
      layer="bottom"
      pcbX={15}
      pcbY={0}
    />
  </board>
)
```

USB開口寸法は`TYPE_C_16PLC_H10_0`のcourtyardと挿抜余裕を根拠にし、値をテストへ固定する前にsnapshotで確認する。

- [ ] **Step 5: Greenを確認する**

Run:

```bash
bun test tests/basic-oscillator-v4/panel-board.test.tsx
```

Expected: 外形と部品数量テストがpassする。

- [ ] **Step 6: THT/SMD責務分離の失敗テストを追加する**

Circuit JSONの`pcb_smtpad`が0件であり、source componentの種類がポット、ジャック、LED、J_PANELだけであることを検査する。`cutout`と`hole`は許可する。

- [ ] **Step 7: J_PANELの全netとパネル部品を配線する**

| J_PANEL net | THT側接続 |
|---|---|
| POT1..POT4 | VR1..VR4 WIPER |
| V3V3A | 全VR CW |
| AGND pin 1/3/5/7/9 | 全VR CCW |
| MIDI_IN_TIP/RING | J_MIDI_IN T/R |
| MIDI_THRU_TIP/RING | J_MIDI_THRU T/R |
| AUDIO_OUT_L/R | J_AUDIO_OUT T/R |
| STATUS_LED | LED_STATUS anode |
| DGND pin 11/13/15/17/23 | MIDI THRU sleeveとLED cathode |
| AGND pin 19/21 | AUDIO OUT sleeve |

MIDI IN sleeveは絶縁入力のためDGND/AGNDへ接続しない。必要な場合はシールド用の独立netとして明示する。

- [ ] **Step 8: 取付穴、シルク、機能別配置テストを追加する**

- M3相当のスペーサー穴を、部品courtyardと干渉しない位置へ置く。
- POT、MIDI、AUDIO、USB/LEDのY座標バンド順をテストする。
- `J_PANEL` pin 1マーク、USB開口、各操作部のラベルをシルクへ追加する。
- `pcb_component_outside_board_error`と`pcb_component_overlap_error`が0件になるまで座標を調整する。

- [ ] **Step 9: 検証してコミットする**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci build basic-oscillator-v4-panel-pcb.circuit.tsx
```

Expected: テスト、型検査、netlist、placement、buildが成功する。

```bash
git ai-commit
```

Commit message: `Implement Basic Oscillator v4 THT panel board`

---

## Task 3: Seed3ソケットとインターフェース基板の骨格を作る

**Files:**

- Create: `schematic/components/basic-oscillator-v4/daisy-seed3-socket.tsx`
- Create: `schematic/components/basic-oscillator-v4/eurorack-power-header.tsx`
- Create: `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`
- Create: `schematic/tests/basic-oscillator-v4/interface-board.test.tsx`

**Consumes:**

- `docs/datasheets/Seed3_pinout.csv`
- `docs/datasheets/Daisy_Seed3_datasheet.pdf`
- `PanelInterfaceConnector`

**Produces:**

```ts
export const DAISY_SEED3_PIN_LABELS: Readonly<Record<string, string | readonly string[]>>
export function DaisySeed3Socket(props: DaisySeed3SocketProps): React.ReactElement
export function EurorackPowerHeader(props: EurorackPowerHeaderProps): React.ReactElement
export default function BasicOscillatorV4InterfaceBoard(): React.ReactElement
```

- [ ] **Step 1: Seed3重要pinの失敗テストを追加する**

CSVのpin番号を一次ソースとして、少なくとも次をテストする。

```ts
expect(DAISY_SEED3_PIN_LABELS.pin20).toContain("AGND")
expect(DAISY_SEED3_PIN_LABELS.pin21).toContain("V3V3A")
expect(DAISY_SEED3_PIN_LABELS.pin22).toContain("A0")
expect(DAISY_SEED3_PIN_LABELS.pin25).toContain("A3")
expect(DAISY_SEED3_PIN_LABELS.pin36).toContain("D29")
expect(DAISY_SEED3_PIN_LABELS.pin37).toContain("D30")
expect(DAISY_SEED3_PIN_LABELS.pin39).toContain("VIN")
expect(DAISY_SEED3_PIN_LABELS.pin40).toContain("DGND")
```

Audio L/RとUART RXもCSVに従って同様に固定する。

- [ ] **Step 2: Redを確認してSeed3ソケットを実装する**

Run:

```bash
bun test tests/basic-oscillator-v4/interface-board.test.tsx
```

Expected: Seed3定義が存在しないため失敗する。

実装は40pin、2列、列間15.24mm、pitch 2.54mmとする。USB端とpin 1をシルクで明示し、VINに`requiresPower`、AGND/DGNDに`requiresGround`を付ける。

- [ ] **Step 3: 4層基板骨格の失敗テストを追加する**

- 39mm×110mm、4層。
- `J_SEED3`、`J_PANEL`、`J_POWER`が各1個。
- `J_PANEL`の24pin netがJSON契約と一致。
- 三つの手はんだ部品がSMD部品として数えられない。

- [ ] **Step 4: top-level骨格と基準配置を実装する**

```tsx
export default () => (
  <board
    width="39mm"
    height="110mm"
    layers={4}
    minTraceWidth="0.15mm"
    minViaHoleDiameter="0.3mm"
    minViaPadDiameter="0.6mm"
  >
    <DaisySeed3Socket name="J_SEED3" layer="bottom" pcbX={0} pcbY={8} />
    <PanelInterfaceConnector
      name="J_PANEL"
      gender="male"
      layer="top"
      pcbX={15}
      pcbY={0}
    />
    <EurorackPowerHeader name="J_POWER" layer="bottom" pcbX={0} pcbY={48} />
  </board>
)
```

Seed3をケース側へ向け、J_PANELをTHT基板側へ向ける。J_PANELの座標はパネル基板とのfront-view契約を維持し、鏡像化しない。

- [ ] **Step 5: 基本netとtest point helperを追加する**

top-levelへAGND、DGND、V3V3A、POT1..4、MIDI、AUDIO、STATUS、USB、電源netを宣言する。test pointは次の小さなhelperで統一する。

```tsx
const TestPoint = ({ name, net, pcbX, pcbY }: TestPointProps) => (
  <>
    <testpoint
      name={name}
      footprintVariant="pad"
      padShape="circle"
      padDiameter="1mm"
      pcbX={pcbX}
      pcbY={pcbY}
      layer="top"
    />
    <trace from={`.${name} > .pin1`} to={`net.${net}`} />
  </>
)
```

- [ ] **Step 6: 検証してコミットする**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: 骨格のテスト、型検査、netlist、placementが成功する。

```bash
git ai-commit
```

Commit message: `Add Seed3 interface board foundation`

---

## Task 4: ラック電源、USB、給電ORingを実装する

**Files:**

- Create: `schematic/components/basic-oscillator-v4/power-input.tsx`
- Create: `schematic/components/basic-oscillator-v4/usb-device-port.tsx`
- Create: `schematic/tests/basic-oscillator-v4/power-usb.test.tsx`
- Modify: `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`

**Consumes:**

- `TPS5430DDAR`, `SWPA6045S220MT`, `B5819W`, `TPS22918DBVR`
- `TYPE_C_16PLC_H10_0`, `USBLC6_2SC6`
- Seed3 `VIN`, `D29`, `D30`

**Produces:**

```ts
export function RackPowerBlock(props: RackPowerBlockProps): React.ReactElement
export function UsbDevicePort(props: UsbDevicePortProps): React.ReactElement
export function SeedVinOring(props: SeedVinOringProps): React.ReactElement
```

- [ ] **Step 1: ラック5V回路の失敗テストを一つ追加する**

次のsource componentと値を検査する。

| 部品 | 数量/値 |
|---|---|
| TPS5430 | 1 |
| 22µH | 1 |
| BOOT capacitor | 10nF |
| FB upper/lower | 30.9kΩ / 10kΩ |
| feedforward | 100pF |
| input capacitor | 10µF |
| output capacitor | 22µF × 2 |
| SMA Schottky | 1 |

- [ ] **Step 2: Redを確認し、v3の実績回路を抽出する**

Run:

```bash
bun test tests/basic-oscillator-v4/power-usb.test.tsx
```

Expected: `RackPowerBlock`が存在しないため失敗する。

v3のTPS5430ブロックから定数と接続を再利用する。`+12V_PROTECTED`から`RACK_5V`を作り、`-12V_PROTECTED`も音声用に用意する。保護前後netを同名にしない。

- [ ] **Step 3: USB信号回路の失敗テストを追加する**

- CC1/CC2が各5.1kΩでDGNDへ接続。
- USBLC6-2SC6がD+/D−とDGNDへ接続。
- D+/D−に0Ωの0603直列抵抗が各1個。
- D−がSeed3 D29、D+がD30へ接続。
- shieldは1nF、1kV以上のコンデンサー経由でDGNDへ接続。
- 並列0Ωshield linkはDNPとして存在。
- USB信号がJ_PANELへ接続されない。

- [ ] **Step 4: USB回路を実装する**

USB-Cの重複pinは同一netへまとめる。

```text
A6/B6 -> USB_D_P_CONN -> ESD -> R_USB_DP(0Ω) -> USB_D_P -> Seed3 D30
A7/B7 -> USB_D_N_CONN -> ESD -> R_USB_DN(0Ω) -> USB_D_N -> Seed3 D29
A5 -> CC1 -> 5.1k -> DGND
B5 -> CC2 -> 5.1k -> DGND
shield pins -> USB_SHIELD -> 1nF/1kV -> DGND
```

差動pairの直下にL2 DGND planeを連続させ、二本の部品配置と配線長を対称にする。

- [ ] **Step 5: USBロードスイッチとORingの失敗テストを追加する**

グラフ探索helperを使い、次を検査する。

- VBUSからUSB_5Vまでの経路にTPS22918が存在。
- TPS22918 ONはVBUS、CTは10nF、入力/出力は各10µF。
- RACK_5VとUSB_5Vは別々のB5819Wを経由してSEED_VINへ到達。
- VBUSとRACK_5Vの間にダイオードを含まない導通経路がない。

- [ ] **Step 6: ロードスイッチとORingを実装する**

```text
USB_VBUS -> 10µF -> TPS22918 VIN
USB_VBUS -> TPS22918 ON
TPS22918 CT -> 10nF -> DGND
TPS22918 VOUT -> USB_5V -> 10µF -> DGND
RACK_5V -> B5819W -> SEED_VIN
USB_5V  -> B5819W -> SEED_VIN
SEED_VIN -> Seed3 VIN
```

QODはデータシート推奨に従い、未使用扱いにする場合もfloating DRCの意図をコメントで残す。

- [ ] **Step 7: test pointと片面SMD配置を追加する**

DGND、RACK_5V、USB_5V、SEED_VIN、USB_D_P、USB_D_Nのtest pointを追加する。全SMD source componentの`layer`がtopであることをテストする。

- [ ] **Step 8: 検証してコミットする**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci build basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: 電源とUSB不変条件がpassし、未解決portと短絡が0件。

```bash
git ai-commit
```

Commit message: `Implement protected rack and USB power paths`

---

## Task 5: 絶縁MIDI INとhardware THRUを実装する

**Files:**

- Create: `schematic/components/basic-oscillator-v4/midi.tsx`
- Create: `schematic/tests/basic-oscillator-v4/midi.test.tsx`
- Modify: `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`

**Consumes:**

- `H11L1S_TA_`, `A_1N4148WS`, `A_74HC04D`
- J_PANEL `MIDI_IN_TIP/RING`, `MIDI_THRU_TIP/RING`
- Seed3 UART RX

**Produces:**

```ts
export function MidiInAndHardwareThru(
  props: MidiInAndHardwareThruProps,
): React.ReactElement
```

- [ ] **Step 1: MIDI IN絶縁の失敗テストを追加する**

- H11L1S入力側に220Ωと逆電圧保護ダイオードがある。
- `MIDI_IN_TIP`と`MIDI_IN_RING`からAGND/DGNDへの導通経路がない。
- H11L1S logic側に470Ω pull-upと100nF decouplingがある。
- opto出力net `MIDI_RX`がSeed3 UART RXへ入る。

- [ ] **Step 2: Redを確認し、MIDI INを実装する**

Run:

```bash
bun test tests/basic-oscillator-v4/midi.test.tsx
```

Expected: MIDI回路が存在しないため失敗する。

TRS Type AのTip/Ring極性は既存v3とMIDI仕様を照合して固定する。絶縁前netへground guardを誤接続しない。

- [ ] **Step 3: hardware THRUの失敗テストを追加する**

- MIDI_RXから74HC04を2段通り、極性を維持する。
- THRU Tip/Ringに220Ωが各1個。
- Seed3 UART TXからTHRUへの経路がない。
- 未使用4ゲートの入力がDGNDへ接続。
- 74HC04に100nF decouplingがある。

- [ ] **Step 4: hardware THRUを実装する**

```text
MIDI_RX -> U_MIDI_THRU.1A
1Y -> 2A
2Y -> R_THRU_TIP/R_THRU_RING -> J_PANEL
3A, 4A, 5A, 6A -> DGND
U_MIDI_THRU VCC -> V3V3D
U_MIDI_THRU GND -> DGND
```

Tip/Ringの駆動極性はMIDI current-loopの接続を満たすように実装し、単一出力を無条件に二分するのではなくType A出力回路として検証する。

- [ ] **Step 5: test pointと配置を追加する**

MIDI_RX test pointを追加し、H11L1SをUSB差動線とbuck switch nodeから離す。絶縁境界をシルクで示す。

- [ ] **Step 6: 検証してコミットする**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: MIDI絶縁、fan-out、hardware THRUのテストがpassする。

```bash
git ai-commit
```

Commit message: `Add isolated MIDI input and hardware thru`

---

## Task 6: ポットRC入力とステータスLEDを実装する

**Files:**

- Create: `schematic/components/basic-oscillator-v4/controls.tsx`
- Create: `schematic/tests/basic-oscillator-v4/controls.test.tsx`
- Modify: `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`

**Consumes:**

- J_PANEL `POT1..POT4`, `V3V3A`, `AGND`, `STATUS_LED`, `DGND`
- Seed3 A0..A3と選定したstatus GPIO

**Produces:**

```ts
export function PotInputFilters(props: PotInputFiltersProps): React.ReactElement
export function StatusLedDriver(props: StatusLedDriverProps): React.ReactElement
```

- [ ] **Step 1: POT1一系統だけの失敗テストを追加する**

`POT1 -> 100Ω -> Seed3 A0`かつA0側に`100nF -> AGND`が存在することを検査する。

- [ ] **Step 2: Redを確認し、配列駆動で一系統を実装する**

Run:

```bash
bun test tests/basic-oscillator-v4/controls.test.tsx
```

Expected: RC filterが存在しないため失敗する。

```tsx
const channels = [
  { index: 1, inputNet: "POT1", seedPin: "A0" },
  { index: 2, inputNet: "POT2", seedPin: "A1" },
  { index: 3, inputNet: "POT3", seedPin: "A2" },
  { index: 4, inputNet: "POT4", seedPin: "A3" },
] as const
```

まずPOT1だけを通してGreenを確認する。

- [ ] **Step 3: POT2..4のテストと実装を一系統ずつ追加する**

各channelで100Ω、100nF、AGND、A0..A3の対応を固定する。全系統を同時に書いてからテストを追加しない。

- [ ] **Step 4: V3V3A配電とtest pointを追加する**

Seed3 V3V3AからJ_PANEL V3V3Aへ接続し、V3V3A test pointを追加する。DGNDとはcontrolsブロック内で接続しない。

- [ ] **Step 5: LED driverの失敗テストを追加する**

- status GPIOから680Ωを介してJ_PANEL STATUS_LEDへ接続。
- GPIOに100kΩ pulldown。
- LED電流抵抗とpulldownはtop側SMD。
- J_PANEL側のLEDだけがTHT。

- [ ] **Step 6: LED driverを実装する**

status GPIOはSeed3でPicoRuby/libDaisyから安定してGPIO出力にでき、USB/UART/ADC/Audioと競合しないpinをCSVから選ぶ。そのpin番号を`controls.test.tsx`へ明示し、選定理由をコードコメントへ残す。

- [ ] **Step 7: 検証してコミットする**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: 4本のADC経路とLED駆動テストがpassする。

```bash
git ai-commit
```

Commit message: `Implement control inputs and status LED driver`

---

## Task 7: ステレオEurorack音声出力と単一点GND接続を実装する

**Files:**

- Create: `schematic/components/basic-oscillator-v4/audio-output.tsx`
- Create: `schematic/components/basic-oscillator-v4/ground-tie.tsx`
- Create: `schematic/tests/basic-oscillator-v4/audio-ground.test.tsx`
- Modify: `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`

**Consumes:**

- Seed3 Audio Out L/R、AGND、DGND
- 保護済み`+12V_PROTECTED`、`-12V_PROTECTED`
- J_PANEL `AUDIO_OUT_L/R`

**Produces:**

```ts
export function StereoEurorackOutput(
  props: StereoEurorackOutputProps,
): React.ReactElement

export function AnalogDigitalGroundTie(
  props: AnalogDigitalGroundTieProps,
): React.ReactElement
```

- [ ] **Step 1: 左音声channelの失敗テストを追加する**

- Seed3 AUDIO_OUT_Lから10kΩ入力抵抗。
- TL072系op ampの帰還に100kΩと並列33pF。
- op amp出力から100Ωを介してAUDIO_OUT_L。
- AUDIO_OUT_LからAGNDへ100kΩ bleed。
- 10µF直列AC couplingが存在しない。

- [ ] **Step 2: Redを確認し、左channelを実装する**

Run:

```bash
bun test tests/basic-oscillator-v4/audio-ground.test.tsx
```

Expected: audio blockが存在しないため失敗する。

TL072系の具体部品は、±12V動作、出力振幅、入手性、SMD片面実装を満たすものを既存importまたは`tsci search`で選ぶ。新規importが必要ならこのタスクの変更へ含める。

- [ ] **Step 3: 右channelの失敗テストと実装を追加する**

右channelも同じ値とtopologyで実装し、Seed3 L/RとJ_PANEL L/Rを交差させない。

- [ ] **Step 4: op amp電源の失敗テストと実装を追加する**

- 正電源は`+12V_PROTECTED`、負電源は`-12V_PROTECTED`。
- 各railに100nF decoupling。
- bulk capacitorはpower block側の保護後railに存在。
- AUDIO_L、AUDIO_R、AGND test pointが存在。

- [ ] **Step 5: AGND/DGND単一点接続の失敗テストを追加する**

Circuit JSONの接続グラフでAGNDとDGNDを跨ぐ部品が`R_GND_TIE`の0Ω抵抗一個だけであることを検査する。

- [ ] **Step 6: Seed3 pin 20/40近傍へ0Ω tieを実装する**

```tsx
<resistor
  name="R_GND_TIE"
  resistance="0"
  footprint="0603"
  layer="top"
  pcbX={seedGroundTieX}
  pcbY={seedGroundTieY}
/>
<trace from=".R_GND_TIE > .pin1" to="net.AGND" />
<trace from=".R_GND_TIE > .pin2" to="net.DGND" />
```

AGND pourとDGND planeが別netのまま維持され、USB差動pair直下はDGND連続面になる配置にする。

- [ ] **Step 7: 検証してコミットする**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci build basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: stereo audio、単一点GND、型検査、netlist、placement、buildが成功する。

```bash
git ai-commit
```

Commit message: `Add stereo Eurorack output and ground tie`

---

## Task 8: 統合DRC相当テスト、snapshot、設計文書を仕上げる

**Files:**

- Create: `schematic/tests/basic-oscillator-v4/integration.test.tsx`
- Modify: `docs/modules/basic-oscillator-v4.md`
- Modify: `docs/modules/basic-oscillator-v4-panel-interface.md`
- Create: `schematic/__snapshots__/basic-oscillator-v4-panel-pcb.circuit-pcb.snap.svg`
- Create: `schematic/__snapshots__/basic-oscillator-v4-panel-pcb.circuit-schematic.snap.svg`
- Create: `schematic/__snapshots__/basic-oscillator-v4-interface-pcb.circuit-pcb.snap.svg`
- Create: `schematic/__snapshots__/basic-oscillator-v4-interface-pcb.circuit-schematic.snap.svg`

**Consumes:**

- 両top-level回路
- 全Circuit JSON helper
- 承認済み設計仕様

**Produces:**

- 二基板を横断する回帰テスト
- 回路図とPCBのSVG snapshot
- Gerber前に残る実測項目を明記した実装記録

- [ ] **Step 1: 統合エラーの失敗テストを一種類ずつ追加する**

各top-levelについて、次のerror要素が0件であることを一つずつRed/Greenで進める。

```ts
const forbiddenErrorTypes = [
  "source_trace_not_connected_error",
  "source_port_not_connected_error",
  "pcb_trace_error",
  "pcb_component_outside_board_error",
  "pcb_component_overlap_error",
] as const
```

実際の現行Circuit JSONで使われるerror type名はレンダリング結果と型定義で確認し、存在しない名称をテストへ固定しない。

- [ ] **Step 2: 横断不変条件を追加する**

- 両J_PANELの論理pin番号とnetが完全一致。
- THT側にSMD padが0件。
- インターフェース側のSMD部品はtopのみ。
- USB VBUS/RACK_5Vの逆流防止。
- MIDI絶縁とUART TX非依存。
- AGND/DGND単一点接続。
- Seed3 A0..A3、D29、D30、Audio L/R、VIN、AGND、DGNDの対応。
- 指定された11個のtest pointが存在。

- [ ] **Step 3: 全自動検証を通す**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci check netlist basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci build basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci check netlist basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check placement basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check trace-length net.USB_D_P basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check trace-length net.USB_D_N basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci check routing-difficulty basic-oscillator-v4-interface-pcb.circuit.tsx
npx --yes tsci build basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: test、typecheck、netlist、placement、buildが成功する。trace-lengthとrouting-difficultyに警告がある場合は、USB、buck、audioの順に配置を修正して再実行する。

- [ ] **Step 4: SVG snapshotを生成する**

Run:

```bash
npx --yes tsci snapshot --update basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci snapshot --update basic-oscillator-v4-interface-pcb.circuit.tsx
```

Expected: 二つのtop-levelに対してPCBとschematicの4ファイルが生成される。既存回路のsnapshotが依存更新だけで変わる場合は、v4回路変更と同じコミットへ混ぜず、理由を確認して別コミットにする。

- [ ] **Step 5: snapshotを目視確認する**

- POT 2×2、MIDI IN/THRU、Audio Out、USB/LEDのバンド順。
- J_PANEL pin 1と嵌合向き。
- USB connectorとTHT開口の中心。
- Seed3、IDC、スペーサーへのアクセス。
- USB差動pair直下の連続DGND。
- buck switch nodeとaudio/MIDIの距離。
- 基板外部品とcourtyard重複がないこと。

- [ ] **Step 6: 実装結果とGerber前の未確定事項を文書化する**

`docs/modules/basic-oscillator-v4.md`へ、実装ファイル、検証コマンド、選定したstatus GPIO、op amp型番、残る実測項目を追記する。

`docs/modules/basic-oscillator-v4-panel-interface.md`へ、両J_PANELの実装部品、pin 1シルク、front-view、USB開口の実装寸法を追記する。

未確定事項は「Gerber前検証」として明記し、確定値のように書かない。

- [ ] **Step 7: Markdownをプレビューする**

Run:

```bash
mdv docs/modules/basic-oscillator-v4.md
```

Expected: 更新文書が表示される。環境の`mdv.app`が利用できない場合はエラー内容を記録し、Markdownの内容確認は`sed`で代替する。

- [ ] **Step 8: 最終検証を新しい実行結果で取り直す**

Run:

```bash
npm run test:v4
npm run typecheck
npx --yes tsci snapshot --test basic-oscillator-v4-panel-pcb.circuit.tsx
npx --yes tsci snapshot --test basic-oscillator-v4-interface-pcb.circuit.tsx
git status --short
git --no-pager diff --check
```

Expected: 全テストpass、型エラー0件、snapshot差分なし、whitespace errorなし。`git status`には本タスクで意図したファイルだけが表示される。

- [ ] **Step 9: コミットする**

```bash
git ai-commit
```

Commit message: `Complete Basic Oscillator v4 circuit validation`

---

## Final Review Checklist

- [ ] 二つの基板がそれぞれ独立してレンダリングできる。
- [ ] THT基板にPCBA対象部品が存在しない。
- [ ] インターフェース基板のSMD部品がtop面へ集約されている。
- [ ] J_PANEL契約がJSONと両基板で一致する。
- [ ] Seed3の公式pinoutに対する重要pinのテストがある。
- [ ] ラック電源とUSB電源の同時接続で逆流経路がない。
- [ ] MIDI IN絶縁とfirmware非依存THRUがCircuit JSONで検証される。
- [ ] 4本のpot ADCとLED GPIOがPicoRubyから利用できる配線になっている。
- [ ] Stereo Eurorack出力に重複AC couplingがない。
- [ ] AGND/DGND接続がSeed3近傍の0Ω一箇所だけである。
- [ ] 指定test pointがすべてある。
- [ ] netlist、placement、build、typecheck、tests、snapshotsが成功する。
- [ ] Gerber/BOM/CPLを生成していない。
