# Basic Oscillator v4 Panel Interface Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** THT操作基板とSMDインターフェース基板を接続する2×12ピンの電気契約を、一次資料、機械可読データ、検証スクリプト、詳細設計文書として確定する。

**Architecture:** Seed3の公式ピン配置を一次資料としてリポジトリへ保存し、基板間の24ピン割り当てをJSONで一元管理する。
Node.jsの検証スクリプトがピン数、隣接GND、必須信号、設計文書との一致を検査し、後続のtscircuit基板はこの契約を入力として実装する。

**Tech Stack:** Markdown、JSON、Node.js ES modules、npm scripts、ax CLI

## Global Constraints

- この計画の対象はTHT操作基板とSMDインターフェース基板の接続契約に限定し、電源、MIDI、USB、音声回路とPCBレイアウトは実装しない。
- コネクタは2列12ピン、2.54mmピッチ、垂直接続、極性保護付きとする。
- 奇数ピンを隣接するGND参照またはガード、偶数ピンを信号または基準電源として並べる。
- アナログ信号と`V3V3A`は`AGND`に隣接させ、MIDIとLEDは`DGND`に隣接させる。
- MIDI INのTipとRingはオプトアイソレーターへ渡し、隣接する`DGND`やジャックのSleeveへ接続しない。
- AUDIO OUT L/RはSeed3ですでにAC結合されている前提とし、基板間契約ではラインレベル信号として扱う。
- v4の外形目標は8HP、許容上限は10HP、パネル裏からの奥行きは40mm以内とする。
- URL取得には`ax`を使い、`curl`を使わない。
- コミットには`git ai-commit`を使い、`git commit`を直接実行しない。
- Markdownを新規作成または全体書き換えした後は`mdv`で表示する。

---

## File Structure

### 作成するファイル

- `docs/datasheets/Daisy_Seed3_datasheet.pdf`
  - Seed3の電源、機械寸法、電気仕様を確認する公式データシート。
- `docs/datasheets/Seed3_pinout.csv`
  - Seed3の40ピン割り当てを検査可能な形式で保存する公式CSV。
- `schematic/contracts/basic-oscillator-v4-panel-interface.json`
  - 2×12コネクタのピン番号、ネット名、信号領域、隣接ピンを定義する唯一の機械可読ソース。
- `schematic/scripts/check-v4-panel-interface-contract.mjs`
  - JSON契約の構造と詳細設計文書のピン表を検査する。
- `docs/modules/basic-oscillator-v4-panel-interface.md`
  - コネクタの選定条件、正確なピン表、信号方向、GND方針、機構条件、検証項目を記述する。

### 変更するファイル

- `schematic/package.json`
  - `check:v4-interface`スクリプトを追加する。
- `docs/modules/basic-oscillator-v4.md`
  - 2×10候補を2×12の確定契約へ更新し、詳細設計文書へリンクする。

### この計画では変更しないファイル

- `schematic/basic-oscillator-v4-control-board.circuit.tsx`
- `schematic/basic-oscillator-v4-interface-board.circuit.tsx`
- `firmware/`

基板回路とファームウェアは、この契約を承認した後の別計画で扱う。

---

### Task 1: Seed3の一次資料を保存する

**Files:**

- Create: `docs/datasheets/Daisy_Seed3_datasheet.pdf`
- Create: `docs/datasheets/Seed3_pinout.csv`

**Interfaces:**

- Consumes: Seed3公式技術資料の固定URL。
- Produces: Task 2以降が参照するSeed3のピン番号、電源、機械寸法の一次資料。

- [ ] **Step 1: 対象ファイルがまだ存在しないことを確認する**

Run:

```bash
test ! -e docs/datasheets/Daisy_Seed3_datasheet.pdf
test ! -e docs/datasheets/Seed3_pinout.csv
```

Expected: 両コマンドが終了コード0。

- [ ] **Step 2: 公式データシートとピン配置CSVを取得する**

Run:

```bash
ax https://daisy.nyc3.cdn.digitaloceanspaces.com/products/seed3/Daisy_Seed3_datasheet.pdf -o docs/datasheets/Daisy_Seed3_datasheet.pdf
ax https://daisy.nyc3.cdn.digitaloceanspaces.com/products/seed3/Seed3_pinout.csv -o docs/datasheets/Seed3_pinout.csv
```

Expected: `ax`が両方ともHTTP 200を報告し、指定した2ファイルを作成する。

- [ ] **Step 3: ファイル形式と必要なSeed3ピンを確認する**

Run:

```bash
file docs/datasheets/Daisy_Seed3_datasheet.pdf
awk -F, 'NR == 1 || ($1 >= 16 && $1 <= 25) || ($1 >= 35 && $1 <= 40)' docs/datasheets/Seed3_pinout.csv
```

Expected:

- `file`がPDF documentと判定する。
- CSVにAUDIO OUT L/R、AGND、+3V3A、A0からA3、D29、D30、+3V3D、VIN、GNDが現れる。
- pin 18がAUDIO OUT L、pin 19がAUDIO OUT R。
- pin 20がAGND、pin 21が+3V3A。
- pin 22から25がA0からA3。
- pin 36がD29、pin 37がD30、pin 39がVIN、pin 40がGND。

- [ ] **Step 4: 一次資料だけをコミットする**

Run:

```bash
git add docs/datasheets/Daisy_Seed3_datasheet.pdf docs/datasheets/Seed3_pinout.csv
git ai-commit --context "Add the official Seed3 datasheet and pinout used to design the Basic Oscillator v4 board interface."
```

Expected: 英語のコミットメッセージで、2ファイルだけを含むコミットが作成される。

---

### Task 2: 2×12ピン契約と自動検証を実装する

**Files:**

- Create: `schematic/scripts/check-v4-panel-interface-contract.mjs`
- Create: `schematic/contracts/basic-oscillator-v4-panel-interface.json`
- Modify: `schematic/package.json`

**Interfaces:**

- Consumes: Task 1の`docs/datasheets/Seed3_pinout.csv`。
- Produces: `schematic/contracts/basic-oscillator-v4-panel-interface.json`と`npm --prefix schematic run check:v4-interface`。
- Produces: 後続基板が使うネット名`AGND`、`DGND`、`POT1`から`POT4`、`V3V3A`、`MIDI_IN_TIP`、`MIDI_IN_RING`、`MIDI_THRU_TIP`、`MIDI_THRU_RING`、`AUDIO_OUT_L`、`AUDIO_OUT_R`、`STATUS_LED`。

- [ ] **Step 1: 契約ファイルを要求する検証スクリプトを書く**

Create `schematic/scripts/check-v4-panel-interface-contract.mjs`:

```javascript
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"

const seed3PinoutUrl = new URL(
  "../../docs/datasheets/Seed3_pinout.csv",
  import.meta.url,
)
const contractUrl = new URL(
  "../contracts/basic-oscillator-v4-panel-interface.json",
  import.meta.url,
)
const designUrl = new URL(
  "../../docs/modules/basic-oscillator-v4-panel-interface.md",
  import.meta.url,
)

const contract = JSON.parse(readFileSync(contractUrl, "utf8"))
const pins = contract.pins

const seed3Lines = readFileSync(seed3PinoutUrl, "utf8").split(/\r?\n/)
const expectedSeed3Pins = new Map([
  [18, "AUDIO OUT L"],
  [19, "AUDIO OUT R"],
  [20, "AGND"],
  [21, "+3V3A"],
  [22, "A0, D15"],
  [23, "A1, D16"],
  [24, "A2, D17"],
  [25, "A3, D18"],
  [36, "USB_HS_D-"],
  [37, "USB_HS_D+"],
  [39, "VIN"],
  [40, "GND"],
])

for (const [pin, token] of expectedSeed3Pins) {
  const line = seed3Lines.find((candidate) => candidate.startsWith(`${pin},`))
  assert.ok(line?.includes(token), `Seed3 pin ${pin} must contain ${token}`)
}

assert.equal(contract.connector, "2x12-2.54mm")
assert.equal(pins.length, 24)
assert.deepEqual(
  pins.map(({ pin }) => pin),
  Array.from({ length: 24 }, (_, index) => index + 1),
)

const expectedSignals = new Map([
  [2, "POT1"],
  [4, "POT2"],
  [6, "POT3"],
  [8, "POT4"],
  [10, "V3V3A"],
  [12, "MIDI_IN_TIP"],
  [14, "MIDI_IN_RING"],
  [16, "MIDI_THRU_TIP"],
  [18, "MIDI_THRU_RING"],
  [20, "AUDIO_OUT_L"],
  [22, "AUDIO_OUT_R"],
  [24, "STATUS_LED"],
])

for (const [pin, net] of expectedSignals) {
  assert.equal(pins[pin - 1].net, net, `pin ${pin}`)
}

for (let pin = 1; pin <= 24; pin += 2) {
  const groundPin = pins[pin - 1]
  const signalPin = pins[pin]

  assert.match(groundPin.role, /^ground-/, `pin ${pin}`)
  assert.equal(signalPin.pairedWith, pin, `pin ${pin + 1}`)
  assert.equal(groundPin.pairedWith, pin + 1, `pin ${pin}`)
}

for (const pin of [1, 3, 5, 7, 9, 19, 21]) {
  assert.equal(pins[pin - 1].net, "AGND", `pin ${pin}`)
}

for (const pin of [11, 13, 15, 17, 23]) {
  assert.equal(pins[pin - 1].net, "DGND", `pin ${pin}`)
}

if (existsSync(designUrl)) {
  const design = readFileSync(designUrl, "utf8")
  const block = design.match(
    /<!-- panel-interface-pinout:start -->([\s\S]*?)<!-- panel-interface-pinout:end -->/,
  )

  assert.ok(block, "design document must contain the generated pinout block")

  const documentedPins = [...block[1].matchAll(
    /^\|\s*(\d+)\s*\|\s*`([^`]+)`\s*\|/gm,
  )].map((match) => ({
    pin: Number(match[1]),
    net: match[2],
  }))

  assert.deepEqual(
    documentedPins,
    pins.map(({ pin, net }) => ({ pin, net })),
    "design document pinout must match the JSON contract",
  )
}

console.log("v4 panel interface contract: 24 pins valid")
```

- [ ] **Step 2: 検証を実行して契約不在による失敗を確認する**

Run:

```bash
node schematic/scripts/check-v4-panel-interface-contract.mjs
```

Expected: FAIL。`basic-oscillator-v4-panel-interface.json`が存在しないため`ENOENT`になる。

- [ ] **Step 3: 正確な2×12ピン契約を作成する**

Create `schematic/contracts/basic-oscillator-v4-panel-interface.json`:

```json
{
  "connector": "2x12-2.54mm",
  "orientation": "odd-return-even-signal",
  "pins": [
    { "pin": 1, "net": "AGND", "role": "ground-reference", "pairedWith": 2 },
    { "pin": 2, "net": "POT1", "role": "analog-signal", "pairedWith": 1 },
    { "pin": 3, "net": "AGND", "role": "ground-reference", "pairedWith": 4 },
    { "pin": 4, "net": "POT2", "role": "analog-signal", "pairedWith": 3 },
    { "pin": 5, "net": "AGND", "role": "ground-reference", "pairedWith": 6 },
    { "pin": 6, "net": "POT3", "role": "analog-signal", "pairedWith": 5 },
    { "pin": 7, "net": "AGND", "role": "ground-reference", "pairedWith": 8 },
    { "pin": 8, "net": "POT4", "role": "analog-signal", "pairedWith": 7 },
    { "pin": 9, "net": "AGND", "role": "ground-reference", "pairedWith": 10 },
    { "pin": 10, "net": "V3V3A", "role": "analog-power", "pairedWith": 9 },
    { "pin": 11, "net": "DGND", "role": "ground-guard", "pairedWith": 12 },
    { "pin": 12, "net": "MIDI_IN_TIP", "role": "midi-input", "pairedWith": 11 },
    { "pin": 13, "net": "DGND", "role": "ground-guard", "pairedWith": 14 },
    { "pin": 14, "net": "MIDI_IN_RING", "role": "midi-input", "pairedWith": 13 },
    { "pin": 15, "net": "DGND", "role": "ground-reference", "pairedWith": 16 },
    { "pin": 16, "net": "MIDI_THRU_TIP", "role": "midi-output", "pairedWith": 15 },
    { "pin": 17, "net": "DGND", "role": "ground-reference", "pairedWith": 18 },
    { "pin": 18, "net": "MIDI_THRU_RING", "role": "midi-output", "pairedWith": 17 },
    { "pin": 19, "net": "AGND", "role": "ground-reference", "pairedWith": 20 },
    { "pin": 20, "net": "AUDIO_OUT_L", "role": "audio-output", "pairedWith": 19 },
    { "pin": 21, "net": "AGND", "role": "ground-reference", "pairedWith": 22 },
    { "pin": 22, "net": "AUDIO_OUT_R", "role": "audio-output", "pairedWith": 21 },
    { "pin": 23, "net": "DGND", "role": "ground-reference", "pairedWith": 24 },
    { "pin": 24, "net": "STATUS_LED", "role": "digital-output", "pairedWith": 23 }
  ]
}
```

- [ ] **Step 4: 検証スクリプトが契約を受理することを確認する**

Run:

```bash
node schematic/scripts/check-v4-panel-interface-contract.mjs
```

Expected: PASS。`v4 panel interface contract: 24 pins valid`と表示する。

- [ ] **Step 5: npmスクリプトを追加する**

Modify `schematic/package.json`の`scripts`:

```json
{
  "scripts": {
    "dev": "tsci dev",
    "build": "tsci build",
    "snapshot": "tsci snapshot",
    "snapshot:update": "tsci snapshot --update",
    "start": "tsci dev",
    "typecheck": "tsc --noEmit",
    "check:v4-interface": "node scripts/check-v4-panel-interface-contract.mjs"
  }
}
```

- [ ] **Step 6: npm経由の検証を確認する**

Run:

```bash
npm --prefix schematic run check:v4-interface
```

Expected: PASS。`v4 panel interface contract: 24 pins valid`と表示する。

- [ ] **Step 7: 契約と検証をコミットする**

Run:

```bash
git add schematic/contracts/basic-oscillator-v4-panel-interface.json schematic/scripts/check-v4-panel-interface-contract.mjs schematic/package.json
git ai-commit --context "Define and validate the Basic Oscillator v4 2x12 panel-to-interface board contract."
```

Expected: 英語のコミットメッセージで、JSON、検証スクリプト、`package.json`だけを含むコミットが作成される。

---

### Task 3: ピン配置の詳細設計を文書化する

**Files:**

- Create: `docs/modules/basic-oscillator-v4-panel-interface.md`
- Modify: `docs/modules/basic-oscillator-v4.md`

**Interfaces:**

- Consumes: Task 2のJSON契約と`check:v4-interface`。
- Produces: 回路設計者がTHT基板とSMD基板を独立して実装できる接続仕様。
- Produces: 後続計画が参照する信号方向、GND領域、コネクタ機構条件、受入試験。

- [ ] **Step 1: 詳細設計文書を作成する**

Create `docs/modules/basic-oscillator-v4-panel-interface.md` with these required sections:

```markdown
# Basic Oscillator v4 基板間インターフェース

## 適用範囲

この文書は、THT操作基板とSMDインターフェース基板を接続するJ_PANELの電気契約と機構条件を定義する。
Seed3ソケット、電源回路、MIDI回路、USB回路、音声保護回路の部品選定は対象にしない。

## コネクタ条件

- 2列12ピン
- 2.54mmピッチ
- 垂直接続
- 8mmから11mmの嵌合高さ
- 誤挿入を防ぐ極性構造
- pin 1を両基板の表裏シルクへ表示
- コネクタと独立したスペーサーで基板荷重を支持
- 8HP基板では長辺方向へ配置

## ピン配置

奇数列は隣接信号のGND参照またはガード、偶数列は信号または基準電源とする。

<!-- panel-interface-pinout:start -->
| Pin | Net | 領域 | THT操作基板 | SMDインターフェース基板 |
|---:|---|---|---|---|
| 1 | `AGND` | アナログ | ポット1のCCW | Seed3 AGNDへ集約 |
| 2 | `POT1` | アナログ入力 | ポット1のワイパー | RCフィルターからSeed3 A0 |
| 3 | `AGND` | アナログ | ポット2のCCW | Seed3 AGNDへ集約 |
| 4 | `POT2` | アナログ入力 | ポット2のワイパー | RCフィルターからSeed3 A1 |
| 5 | `AGND` | アナログ | ポット3のCCW | Seed3 AGNDへ集約 |
| 6 | `POT3` | アナログ入力 | ポット3のワイパー | RCフィルターからSeed3 A2 |
| 7 | `AGND` | アナログ | ポット4のCCW | Seed3 AGNDへ集約 |
| 8 | `POT4` | アナログ入力 | ポット4のワイパー | RCフィルターからSeed3 A3 |
| 9 | `AGND` | アナログ | ポット4個の基準リターン | Seed3 AGNDへ集約 |
| 10 | `V3V3A` | アナログ電源 | ポット4個のCW | Seed3 +3V3Aから供給 |
| 11 | `DGND` | デジタル | THT基板のDGND。MIDI IN端子には接続しない | デジタルGND |
| 12 | `MIDI_IN_TIP` | MIDI入力 | MIDI IN Tip | オプトアイソレーター入力 |
| 13 | `DGND` | デジタル | THT基板のDGND。MIDI IN端子には接続しない | デジタルGND |
| 14 | `MIDI_IN_RING` | MIDI入力 | MIDI IN Ring | オプトアイソレーター入力 |
| 15 | `DGND` | デジタル | MIDI THRU近傍のシールド | デジタルGND |
| 16 | `MIDI_THRU_TIP` | MIDI出力 | MIDI THRU Tip | 電流制限後のTHRU出力 |
| 17 | `DGND` | デジタル | MIDI THRU近傍のシールド | デジタルGND |
| 18 | `MIDI_THRU_RING` | MIDI出力 | MIDI THRU Ring | 電流制限後のTHRU出力 |
| 19 | `AGND` | オーディオ | AUDIO OUT Sleeve | Seed3 AGNDへ集約 |
| 20 | `AUDIO_OUT_L` | オーディオ出力 | AUDIO OUT Tip | 保護回路後の左出力 |
| 21 | `AGND` | オーディオ | AUDIO OUT Sleeve | Seed3 AGNDへ集約 |
| 22 | `AUDIO_OUT_R` | オーディオ出力 | AUDIO OUT Ring | 保護回路後の右出力 |
| 23 | `DGND` | デジタル | LED Cathode | デジタルGND |
| 24 | `STATUS_LED` | デジタル出力 | LED Anode | 電流制限後のGPIO出力 |
<!-- panel-interface-pinout:end -->

## GNDの扱い

`AGND`と`DGND`はTHT操作基板で短絡しない。
SMDインターフェース基板は、Seed3のAGNDとGNDの接続構造を公式データシートで確認してから合流点を決める。
MIDI INのSleeveはTHT操作基板の`DGND`へ接続せず、入力のガルバニック絶縁を維持する。
MIDI THRUと音声出力のSleeveは、それぞれの詳細回路で`DGND`または`AGND`へ接続する。

## THT基板の責務

THT基板はポット、ジャック、LED、コネクタ、スペーサー穴だけを持つ。
抵抗、RCフィルター、MIDI絶縁、THRUドライバー、音声保護はSMD基板へ置く。

## SMD基板の責務

SMD基板は各信号をSeed3の電圧範囲へ調整し、電流制限、絶縁、フィルター、保護を完結させる。
USB D+/D−とVBUSはJ_PANELを通さず、SMD基板上の前面USB-CからSeed3へ接続する。

## 受入条件

- 検証スクリプトが24ピンを受理する
- 全偶数ピンが指定した信号または`V3V3A`である
- 全奇数ピンが`AGND`または`DGND`である
- THT基板とSMD基板でpin 1の位置が一致する
- 8HPの基板幅内でコネクタ、USB開口、スペーサーが干渉しない
- 嵌合後のパネル裏奥行きが40mm以内である
```

- [ ] **Step 2: v4概要文書を確定した契約へ更新する**

Modify `docs/modules/basic-oscillator-v4.md`:

- 「初期設計では、キー付き2×10ピンヘッダを候補とする」を削除する。
- コネクタを「極性保護付き2×12、2.54mmピッチ」と記述する。
- 信号群の直後に`docs/modules/basic-oscillator-v4-panel-interface.md`への参照を追加する。
- 24ピンの表を概要文書へ複製しない。

- [ ] **Step 3: JSON契約と設計文書が一致することを確認する**

Run:

```bash
npm --prefix schematic run check:v4-interface
rg -n "2×10|2x10" docs/modules/basic-oscillator-v4.md docs/modules/basic-oscillator-v4-panel-interface.md
```

Expected:

- 契約検証がPASSし、`v4 panel interface contract: 24 pins valid`と表示する。
- `rg`は一致なしで終了コード1。

- [ ] **Step 4: Markdownをプレビューする**

Run:

```bash
mdv docs/modules/basic-oscillator-v4-panel-interface.md
```

Expected: ピン表が24行で表示され、コード記法、見出し、箇条書きが崩れていない。

- [ ] **Step 5: 文書だけをコミットする**

Run:

```bash
git add docs/modules/basic-oscillator-v4-panel-interface.md docs/modules/basic-oscillator-v4.md
git ai-commit --context "Document the approved 2x12 panel-to-interface pinout and link it from the Basic Oscillator v4 architecture."
```

Expected: 英語のコミットメッセージで、2つのMarkdownファイルだけを含むコミットが作成される。

- [ ] **Step 6: 計画全体の完了条件を確認する**

Run:

```bash
npm --prefix schematic run check:v4-interface
git --no-pager diff --check HEAD~3..HEAD
git status --short
```

Expected:

- 契約検証がPASSする。
- 直近3コミットに空白エラーがない。
- worktreeがクリーンである。
