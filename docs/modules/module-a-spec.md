# Module A 物理仕様書

「基本モジュール」と呼んでいる Partch の最初の Eurorack モジュールについて、機械的な寸法・部品の取り付け方向・パネル開口部・基板レイアウトを定義する。回路図 (`schematic/module-a-pcb.circuit.tsx`) と PCB レイアウトはこの仕様書の制約を満たす形で書く。

## 1. 目的とスコープ

Module A は Partch 分散シンセサイザの中で「フル機能の基本モジュール」を担う。具体的には次を満たす:

- ADSR 用 4 ノブ (Attack, Decay, Sustain, Release)
- オーディオ I/O 2 系統 (Audio IN, Audio OUT)
- MIDI I/O 2 系統 (MIDI IN, ハード MIDI THRU)
- USB-C アクセス (ケース収納時にもファーム書き換え可能)
- WM8960 オーディオコーデック搭載 (双方向 I2S)

この仕様書は **物理寸法と部品マウント方式** に責任を持つ。電気的な接続 (ネットリスト) は `schematic/module-a-pcb.circuit.tsx` を参照。

## 2. 規格

Eurorack 3U + 14HP に準拠する。

| 項目 | 値 | 備考 |
|---|---|---|
| パネル幅 | 14HP = 71.12mm | 1HP = 5.08mm |
| パネル高さ | 128.5mm | Eurorack 3U |
| パネル厚 | 1.6mm | 初回は FR4 PCB、最終はアルミ 1.5〜2mm |
| パネル取付穴 | M3 × 4 | 上下端から 3mm、左右中心から ±27.94mm (HP 規格) |
| 電源 | USB 5V (Xiao 経由) | Eurorack の ±12V 系統は使わない |
| 共通 GND | 1 点接地 | パネル, デジタル GND, アナログ GND を一点に |

パネル取付穴の正確な位置 (パネル中心を原点とする):

| 穴 | x | y |
|---|---|---|
| 左上 | -27.94mm | +61.25mm |
| 右上 | +27.94mm | +61.25mm |
| 左下 | -27.94mm | -61.25mm |
| 右下 | +27.94mm | -61.25mm |

## 3. 基板構成方式 (採用: 1 枚 PCB + パネル)

選択肢を比較し、初回プロト (Phase 1〜2) は **「1 枚のメイン PCB をパネル裏に平行に取り付ける」方式** を採用する。

| 方式 | 概要 | 採用 | 理由 |
|---|---|---|---|
| V: PCB をパネルに垂直に立てる | Eurorack 伝統。サイドエントリーのジャックを使う | × | ノブ・USB-C をパネル前面に出すには別配線が必要で構造が複雑 |
| **P: 1 枚 PCB をパネル裏に平行** | パネルから 6mm 奥にメイン PCB。トップエントリーのジャック・ノブを直接マウント | **○ 採用** | 部品配置がシンプル。USB-C は Xiao 直露出が成立する |
| S: パネル PCB + メイン PCB のサンドイッチ | パネル前面 PCB と回路 PCB を分離してピンヘッダで接続 | △ | 配線が綺麗だが PCB 2 枚で部品コストが上がる。Phase 2 以降で再検討 |

採用する方式 P の構造:

```
パネル (FR4 1.6mm)
   ┃
   ┃ ← ノブシャフト (φ6mm) がパネル開口部から外へ
   ┃ ← TRS ジャック (φ6.5mm) がパネル開口部から外へ
   ┃ ← Xiao USB-C コネクタがパネル開口部 (10×4.5mm) から外へ
   ┃
   ▼
   1.6mm 厚 + ナット部 約 4mm
   ▼
[メイン PCB 表面 (Top, パネル側)]
   ・ノブ × 4 (RK09, スルーホール)
   ・TRS ジャック × 4 (PJ-327C-4A, トップエントリー SMD)
   ・Xiao RP2040 (ピンソケット, USB-C コネクタが PCB 縁を越えてパネル開口部の真後ろへ)
   ▼ PCB 1.6mm
[メイン PCB 裏面 (Bottom, 奥側)]
   ・WM8960 ブレイクアウト (ピンソケット)
   ・H11L1S (SOP-6, SMD)
   ・74HC04 (SOP-14, SMD)
   ・抵抗 0603 × 5, 1N4148WS × 1 (SMD)
```

パネル ↔ メイン PCB 間の距離:

| 部品 | パネル裏から PCB 表面までの距離 |
|---|---|
| RK09 ナット下端 | 約 11mm (本体 7mm + ブッシング 4mm) |
| PJ-327C-4A 本体 | 6mm (PCB 上面からジャック筐体上端まで)、挿入口中心は PCB 上面から 4.8mm |
| Xiao USB-C 中心 | パネル中心と一致するように Xiao を配置 |

統一値: **パネル ↔ メイン PCB 表面 = 11.0mm** (M3 スペーサで固定)。

> 当初 6mm を採用していたが、RK09 ボリュームのブッシングが PCB 上面から約 11mm 突出するため、ブッシングがパネル裏面に届かない。Blender ベリフィケーションで判明し、11mm に増量 (2026-05-01)。

各部品の高さは個別に確認する必要がある。

## 4. 部品マウント仕様

### 4.1 各部品の取り付け方向

「Top」= メイン PCB のパネル側面、「Bottom」= 奥側面。

| 部品 | 実装面 | マウントタイプ | 軸/開口の向き |
|---|---|---|---|
| RK09K1130AAU (ALPS, 10kΩ B) | Top | THT 縦置き | シャフト軸 = パネル方向 (Z+) |
| PJ-327C-4A (3.5mm TRS) | Top | SMD トップエントリー | 開口軸 = パネル方向 (Z+) |
| Xiao RP2040 | Top | ピンソケット 7×2 | USB-C 開口 = パネル方向 (Y+ as Xiao long-axis) |
| WM8960 SparkFun ブレイクアウト | Bottom | ピンソケット | 部品面は奥側を向く |
| H11L1S | Bottom | SMD SOP-6 | - |
| 74HC04D | Bottom | SMD SOP-14 | - |
| 抵抗 0603 × 5, 1N4148WS | Bottom | SMD | - |

### 4.2 部品高さ

| 部品 | 高さ (mm) | 備考 |
|---|---|---|
| RK09 本体 | 11.4 | PCB 表面から飛び出す |
| RK09 シャフト長 | 15.0 | PCB 表面から先端まで |
| PJ-327C-4A 本体 | 約 6.5 | PCB 表面から先端まで |
| Xiao 本体 | 3.5 | PCB 表面から飛び出す部分 |
| Xiao USB-C 高さ | 3.2 | コネクタ厚 |
| WM8960 ブレイクアウト + ヘッダ | 約 13 | 裏側に逃がす |
| H11L1S, 74HC04, 抵抗 | < 1.5 | 裏側 |

ノブシャフトはパネル前面 + (15 - 6 - 1.6) = 7.4mm 突出する。市販のノブキャップ (高さ約 14mm, 内径 6mm) を被せる。

### 4.3 Xiao の向きと USB-C 露出

Xiao RP2040 の USB-C コネクタは長辺の短い方の端 (silk のピン D9〜D10 側) に水平 (Edge mount) で実装されている。

Xiao を以下のように配置する:

- Xiao の長辺方向 = パネルに垂直 (Y 軸)
- USB-C コネクタが PCB の下端 (パネル下端側) を向く
- USB-C コネクタの開口がパネルの USB-C 開口部 (10×4.5mm) と一直線に並ぶ
- Xiao 本体は PCB 縁から内側に 17.8mm × 21mm (Xiao 寸法) の領域を占める
- USB-C コネクタは PCB 縁を 1mm ほど越えてパネル開口部の手前に位置する

90 度変換アダプタ等は不要。Xiao 直露出方式 (memory 方式 A) を採用。

## 5. パネル開口部仕様

パネル中心を原点 (x, y) = (0, 0) とする。+y はパネル上方向、+x はパネル右方向。

### 5.1 開口部レイアウト

```
パネル前面 (140.5mm × 71.12mm)
                    +y
                    │
        ┌───────────┼───────────┐
   +61  │  ●         ●          │ ← M3 取付穴
        │                       │
        │   ┌── PARTCH ──┐      │
        │                       │
        │   ◯  Knob A           │ ← ADSR ノブ (上から A→D→S→R)
        │                       │
        │   ◯  Knob D           │
        │                       │
        │   ◯  Knob S           │
        │                       │
        │   ◯  Knob R           │
        │                       │
        │   ◯ AUDIO IN          │ ← Audio I/O
        │   ◯ AUDIO OUT         │
        │                       │
        │   ◯ MIDI IN           │ ← MIDI I/O
        │   ◯ MIDI THRU         │
        │                       │
        │   ▭ USB-C             │ ← USB-C アクセス
        │                       │
   -61  │  ●         ●          │ ← M3 取付穴
        └───────────┼───────────┘
                    │
                    -y
```

### 5.2 開口部の正確な位置と寸法

以下は推奨配置。ユーザーレビュー後に確定する。

| ID | 種類 | 形状 | 寸法 | x (mm) | y (mm) | 用途 |
|---|---|---|---|---|---|---|
| HOLE_KNOB_A | 円 | φ7.0mm | 0 | +50 | Attack ノブシャフト |
| HOLE_KNOB_D | 円 | φ7.0mm | 0 | +33 | Decay |
| HOLE_KNOB_S | 円 | φ7.0mm | 0 | +16 | Sustain |
| HOLE_KNOB_R | 円 | φ7.0mm | 0 | -1 | Release |
| HOLE_AUDIO_IN | 円 | φ6.5mm | 0 | -18 | 3.5mm TRS ジャック |
| HOLE_AUDIO_OUT | 円 | φ6.5mm | 0 | -30 | 同上 |
| HOLE_MIDI_IN | 円 | φ6.5mm | 0 | -42 | 同上 |
| HOLE_MIDI_THRU | 円 | φ6.5mm | 0 | -54 | 同上 |
| CUTOUT_USBC | 矩形 | 10.0 × 4.5mm | 0 | -62 | Xiao USB-C 直露出 |
| MOUNT_TL | 円 | φ3.2mm | -27.94 | +61.25 | M3 取付穴 |
| MOUNT_TR | 円 | φ3.2mm | +27.94 | +61.25 | M3 取付穴 |
| MOUNT_BL | 円 | φ3.2mm | -27.94 | -61.25 | M3 取付穴 |
| MOUNT_BR | 円 | φ3.2mm | +27.94 | -61.25 | M3 取付穴 |

ノブピッチ 17mm, ジャックピッチ 12mm。実装は順次調整。

### 5.3 シルク (パネル前面)

| 領域 | 文字列 | 位置 | フォント |
|---|---|---|---|
| 上端中央 | `PARTCH` | (0, +56) | 3mm bold |
| 上端中央下 | `MODULE A` | (0, +52) | 1.5mm |
| ノブ右 | `A` `D` `S` `R` | 各ノブの右 6mm | 2mm |
| ジャック右 | `AUDIO IN` `AUDIO OUT` `MIDI IN` `MIDI THRU` | 各ジャック右 5mm | 1.5mm |
| USB-C 上 | `USB` | (-62, +6) | 1.5mm |

色: パネル PCB は 黒レジスト + 白シルク を想定 (FR4 PCB)。

## 6. メイン PCB 仕様

### 6.1 PCB 外寸

| 項目 | 値 |
|---|---|
| 外形 | 65mm (W) × 110mm (H) | パネル内側に収まる寸法 |
| 厚み | 1.6mm | FR4 標準 |
| レイヤー | 2 層 (Top, Bottom) | 信号は Top, GND ベタは Bottom |
| 取付穴 | M3 × 4 | パネルと同じ位置 |

PCB 中心はパネル中心と一致させる。PCB 中心を原点 (x, y) = (0, 0)。

### 6.2 PCB 表面 (Top, パネル側) 配置

- パネル開口部と PCB 上の部品の x, y 座標は完全に一致させる
- 各部品の `pcbX`, `pcbY` を `module-a-pcb.circuit.tsx` で指定
- `<cutout shape="circle" radius="3.5" pcbX="..." pcbY="..." />` で USB-C 用の切り欠きを表現

| 部品 | x (mm) | y (mm) | layer | rotation |
|---|---|---|---|---|
| POT_A (RK09) | 0 | +50 | top | 0° |
| POT_D | 0 | +33 | top | 0° |
| POT_S | 0 | +16 | top | 0° |
| POT_R | 0 | -1 | top | 0° |
| J_AUDIO_IN | 0 | -18 | top | 0° |
| J_AUDIO_OUT | 0 | -30 | top | 0° |
| J_MIDI_IN | 0 | -42 | top | 0° |
| J_MIDI_THRU | 0 | -54 | top | 0° |
| XIAO ピンソケット | 0 | -65 | top | 90° (USB-C を -y へ) |

### 6.3 PCB 裏面 (Bottom, 奥側) 配置

| 部品 | x (mm) | y (mm) | layer | 備考 |
|---|---|---|---|---|
| WM8960 ピンソケット | -19 | +30 | bottom | 中央のノブ列 (X=0) と PTH が干渉しないよう左に寄せた |
| U_OPTO (H11L1S) | +20 | -45 | bottom | MIDI IN 経路 |
| D_MIDI_PROT | +18 | -42 | bottom | 1N4148WS |
| R_MIDI_IN (220Ω) | +25 | -42 | bottom | |
| R_MIDI_PULLUP (470Ω) | +18 | -48 | bottom | |
| U_THRU (74HC04) | +5 | -50 | bottom | MIDI THRU 経路 |
| R_THRU_TIP (220Ω) | -10 | -50 | bottom | |
| R_THRU_RING (220Ω) | -15 | -52 | bottom | |

座標は仮配置。配線後に DRC エラーが出たら修正する。

## 7. 電源・信号

### 7.1 ピン割り当て (Xiao RP2040)

memory `Module A (WM8960) のピン配置` に準拠:

| Xiao ピン | GPIO | 用途 |
|---|---|---|
| D0 | GP26 (ADC0) | ADSR Attack ワイパー |
| D1 | GP27 (ADC1) | ADSR Decay |
| D2 | GP28 (ADC2) | ADSR Sustain |
| D3 | GP29 (ADC3) | ADSR Release |
| D4 | GP6 | I2C SDA (WM8960 制御) |
| D5 | GP7 | I2C SCL |
| D6 | GP0 | I2S DACDAT (Xiao → WM8960) |
| D7 | GP1 | UART0 RX (MIDI IN, 31250 baud) |
| D8 | GP2 | I2S BCLK |
| D9 | GP4 | I2S ADCDAT (WM8960 → Xiao, line-in 用) |
| D10 | GP3 | I2S LRCLK |
| 5V | - | WM8960 VIN へ |
| 3V3 | - | 全 IC の VCC へ |
| GND | - | 全 GND へ |

### 7.2 WM8960 SparkFun ブレイクアウトのピンアウト (2026-05-01 確定)

公式 Hookup Guide の dimensions image (`https://cdn.sparkfun.com/assets/d/d/b/9/4/SparkFun_Audio_Codec_Breakout_WM8960_Board_Dimensions.png`) より確定。

ブレイクアウト寸法: 25.4mm (W) × 40.64mm (H) × 1.6mm (T)。ヘッダピッチ 2.54mm、左右ヘッダ中心間 20.32mm (内側 X = ±10.16mm, 端マージン 1.27mm)。

#### 左ヘッダ L1〜L16 (上から下)

| ピン | ラベル | 役割 (Module A) | Y (mm, ボード中心) |
|---|---|---|---|
| L1 | GND | GND | +19.05 |
| L2 | BCLK | I2S BCLK ← Xiao D8 | +16.51 |
| L3 | DLRC | I2S LRCK ← Xiao D10 | +13.97 |
| L4 | DDAT | I2S DAC データ ← Xiao D6 | +11.43 |
| L5 | ALRC | DLRC とブリッジ (LRCK 共有) | +8.89 |
| L6 | ADAT | I2S ADC データ → Xiao D9 | +6.35 |
| L7 | SCL | I2C SCL ← Xiao D5 | +3.81 |
| L8 | SDA | I2C SDA ← Xiao D4 | +1.27 |
| L9 | 3V3 | 3.3V 入力 | -1.27 |
| L10 | GND | GND | -3.81 |
| L11 | GND | GND | -6.35 |
| L12 | SPKVDD | スピーカ電源 (未使用) | -8.89 |
| L13 | VIN | 5V 入力 ← Xiao 5V | -11.43 |
| L14 | EN | レギュレータ EN (デフォルト pull-up) | -13.97 |
| L15 | GND | GND | -16.51 |
| L16 | GND | GND | -19.05 |

#### 右ヘッダ R1〜R16 (上から下)

| ピン | ラベル | 役割 (Module A) | Y (mm, ボード中心) |
|---|---|---|---|
| R1 | GND | GND | +19.05 |
| R2 | RIN3 | (未使用) | +16.51 |
| R3 | RIN2 | (未使用) | +13.97 |
| R4 | RIN1 | Audio IN R ← J_AUDIO_IN Ring | +11.43 |
| R5 | LIN1 | Audio IN L ← J_AUDIO_IN Tip | +8.89 |
| R6 | LIN2 | (未使用) | +6.35 |
| R7 | LIN3 | (未使用) | +3.81 |
| R8 | MICB | MICBIAS (未使用) | +1.27 |
| R9 | HPL | Audio OUT L → J_AUDIO_OUT Tip | -1.27 |
| R10 | OUT3 | (未使用) | -3.81 |
| R11 | HPR | Audio OUT R → J_AUDIO_OUT Ring | -6.35 |
| R12 | AVDD | 内蔵レギュレータ出力 (未接続でも可) | -8.89 |
| R13 | SL+ | SPK_LP (未使用) | -11.43 |
| R14 | SL- | SPK_LN (未使用) | -13.97 |
| R15 | SR+ | SPK_RP (未使用) | -16.51 |
| R16 | SR- | SPK_RN (未使用) | -19.05 |

#### Module A で実際に配線するピン

L1, L2, L3, L4, L5 (← L3 とブリッジ), L6, L7, L8, L9, L13, R4, R5, R9, R11, R1 (GND 系のいずれか)

その他のピン (SPKVDD, EN, MICB, OUT3, AVDD, SL±, SR±, RIN2/3, LIN2/3) は配線せず空きパッド扱い。

### 7.3 信号フロー

```
[ADSR ノブ × 4] ─ ADC0..3 ──┐
[Audio IN]    ─ LINPUT/RINPUT ─→ [WM8960] ─ I2S ADCDAT ─→ [Xiao]
                                    ↑
                                   I2C
                                    ↓
[Xiao] ─ I2S DACDAT ──→ [WM8960] ─ HPL/HPR ─→ [Audio OUT]

[MIDI IN] ─ 220Ω ─→ [H11L1S] ─ 470Ω pull-up ─→ [Xiao UART RX]
                                  └────→ [74HC04 inv] ─ 220Ω ─→ [MIDI THRU]
```

## 8. 製造仕様

### 8.1 メイン PCB

- 基材: FR4 1.6mm
- 銅厚: 1oz
- 表面処理: HASL (鉛フリー)
- レジスト色: 緑 (デフォルト) または 黒 (パネルと統一)
- シルク色: 白
- 最小トレース幅: 0.15mm
- 最小ビア径: 0.3mm
- JLCPCB 想定

### 8.2 パネル PCB (FR4 板を「装飾付きパネル」として発注)

- 基材: FR4 1.6mm
- レジスト色: マットブラック
- シルク色: 白
- 仕上げ: ENIG (パッドなし、強度のみ)
- 取付穴: NPTH (Non-Plated Through Hole) M3 × 4
- 開口部: ノブ・ジャック・USB-C 用の Routing (mill cut)

### 8.3 BOM (現時点)

| 部品 | 数量 | 型番 | JLCPCB | 備考 |
|---|---|---|---|---|
| Xiao RP2040 | 1 | Seeed | - | Switch Science 等で別途調達 |
| WM8960 ブレイクアウト | 1 | SparkFun | - | 手持ち品 |
| RK09K1130AAU | 4 | ALPS | C202373 | tsci import 済み |
| PJ-327C-4A | 4 | XKB | C145813 | tsci import 済み |
| H11L1S(TA) | 1 | Onsemi | C78589 | tsci import 済み |
| 74HC04D | 1 | NXP/TI | C86613 | tsci import 済み |
| 抵抗 220Ω 0603 | 3 | - | C23345 | MIDI IN + THRU Tip + THRU Ring |
| 抵抗 470Ω 0603 | 1 | - | C23162 | MIDI pull-up |
| 1N4148WS SOD-323 | 1 | - | C2128 | 逆電圧保護 |
| ピンヘッダ 1×7 | 4 | - | - | Xiao + WM8960 用 (各 2 列) |
| M3×8mm スペーサ | 4 | - | - | パネル ↔ PCB 固定 |
| M3 ナット | 4 | - | - | |
| ノブキャップ φ14 | 4 | - | - | 6mm シャフト用 |

## 9. ロードマップ

| Phase | 内容 | 状況 |
|---|---|---|
| 1.0 | 物理仕様確定 (この文書) | ✏️ 作成中 |
| 1.1 | 回路図 v1 (仕様準拠) と netlist 検証 | ⏳ |
| 1.2 | PCB レイアウト v1 と DRC pass | ⏳ |
| 1.3 | パネル PCB v1 (穴あけのみ) | ⏳ |
| 1.4 | JLCPCB 発注 (メイン PCB + パネル PCB) | ⏳ |
| 1.5 | 組み立て + 配線確認 | ⏳ |
| 1.6 | ファームウェア統合 (mruby/c) と動作確認 | ⏳ |
| 2.x | デザイン版 v2 (PCB サンドイッチ化, 部品配置最適化) | 未着手 |
| 3.x | RP2040 直載せ (Xiao 卒業) | 未着手 |

## 10. 未確定事項とリスク

下記は確定が必要な点。実物確認・データシート再確認・ユーザーレビューで詰める。

1. **PJ-327C-4A の実際のマウントタイプ** ✓ 確定 (2026-05-01): データシートより**トップエントリー (Vertical mount)**。TRS プラグ軸は PCB に対して垂直 (Z+)。本体寸法は 11.6 × 6.0 × 9.0mm、挿入口中心高さは PCB 面から 4.8mm、挿入口径 φ3.6mm。これにより仕様書の方式 P が成立。
2. **WM8960 SparkFun ブレイクアウトのピンアウト** ✓ 確定 (2026-05-01): セクション 7.2 参照。寸法 25.4 × 40.64mm、左右ヘッダ各 16 ピン。
3. **Xiao USB-C 開口部とパネル開口部のクリアランス**: 実機で確認していない。Xiao の short edge と PCB 縁の距離を 0〜1mm 以内にする必要がある。
4. **ノブキャップの直径**: φ14 を仮定。市販品で実物確認後、`HOLE_KNOB_*` の φ7 開口部とのクリアランス再評価。
5. **AGND 経路**: 現状の回路は AGND を GND に直結している。WM8960 の星型グラウンディング推奨に反する可能性。フェライトビーズ等で分離するか検討。
6. **パネル素材**: 初回 FR4 パネルでもサイズ精度が出るか。アルミパネル必要なら Front Panel Express 等で別途発注。
