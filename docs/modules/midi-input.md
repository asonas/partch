# MIDI 入力モジュール

TRS MIDI (Type A) 信号を受信し、3.3V UART レベルに変換して Xiao RP2040 に入力するモジュール。

## 動作原理

MIDI は 31,250 baud のカレントループ方式のシリアル通信。送信側が約 5mA の電流を流し、受信側のオプトカプラがその電流を光で検出する。オプトカプラにより送信側と受信側が電気的に絶縁され、グラウンドループによるノイズを防止する。

### 信号の流れ

```
[OXI One / OXI Split]
    │ TRS MIDI Type A
    │ (Tip=sink, Ring=source)
    ▼
[TRS ジャック]
    │
    │ Ring(source, +5V) ─── 220Ω ─── H11L1 LED アノード(+)
    │ Tip(sink)         ←── 1N4148 ── H11L1 LED カソード(-)
    │
    ▼ オプトカプラ内部で光変換
    │
[H11L1 出力側]
    │ VCC(3.3V) ── 470Ω ──┬── 出力 ──→ Xiao D7 (GP1 / UART0 RX)
    │                      │
    │                     GND
    ▼
[Xiao RP2040]
    UART0 RX @ 31,250 baud, 8N1
```

### H11L1 について

H11L1 はシュミットトリガ出力付きのオプトカプラ IC。通常のフォトトランジスタ出力型（6N138 等）と異なり、出力がデジタル的にクリーンになるため MIDI の高速シリアル通信に適している。

- 入力側: LED（アノード/カソード）
- 出力側: シュミットトリガ付きオープンコレクタ出力
- 出力はアクティブ LOW（LED 点灯時に出力が LOW）
- 3.3V 動作に対応

## パーツリスト


| 部品         | 値/型番       | JLCPCB 部品番号 | フットプリント | 数量  | 備考                        |
| ---------- | ---------- | ----------- | ------- | --- | ------------------------- |
| オプトカプラ     | H11L1S(TA) | C78589      | SOP-6   | 1   | シュミットトリガ出力、tsci import 済み |
| 抵抗 (電流制限)  | 220Ω       | C23345      | 0603    | 1   | MIDI 入力電流制限               |
| 抵抗 (プルアップ) | 470Ω       | C23162      | 0603    | 1   | 出力を 3.3V にプルアップ           |
| ダイオード (保護) | 1N4148WS   | C2128       | SOD-323 | 1   | 逆電圧保護、tsci import 済み      |
| TRS ジャック   | PJ-327C-4A | C145813     | SMD     | 1   | 3.5mm TRRS、tsci import 済み |


データシート: `docs/datasheets/PJ-327C-4A-datasheet.pdf`

### PJ-327C-4A ピン割り当て（データシートより）


| インポート pin | データシート pin | 接点         | MIDI での用途      |
| --------- | ---------- | ---------- | -------------- |
| pin1      | 5          | Tip        | Current sink   |
| pin2      | 6          | Tip Switch | 未使用            |
| pin3      | 3          | Ring       | Current source |
| pin4      | 4          | Sleeve     | Shield (未使用)   |


## ブレッドボード版の配線手順

### 必要な追加部品（ブレッドボード用）

- H11L1 DIP パッケージ (秋月電子で購入可能)
- 220Ω 抵抗 (1/4W カーボン、スルーホール)
- 470Ω 抵抗 (1/4W カーボン、スルーホール)
- 1N4148 ダイオード (スルーホール)
- 3.5mm TRS ジャック (パネルマウントまたはブレッドボード用)
- ジャンパワイヤ

### H11L1 DIP6 ピン配置

出典: `docs/datasheets/H11L1-datasheet.pdf` (Fairchild H11L1/H11L2/H11L3、Equivalent Circuit)

```
       ┌───U───┐
  1 ──│● ANODE   VCC 6│── 3.3V (Xiao 3V3)
  2 ──│ CATHODE  GND 5│── GND (Xiao GND)
  3 ──│ NC       VO  4│── → Xiao D7 (GP1) + 470Ω → 3.3V
       └───────┘
```

**注意**: 出力 (VO) は pin4、GND は pin5。過去の本ドキュメントには pin4=GND / pin5=OUTPUT という誤記があった。SOP-6 の H11L1S も同じ配置 (pin4=VO, pin5=GND, pin6=VCC)。

### ブレッドボード配線

Xiao RP2040 との接続を含む全体の配線:

```
ブレッドボード:

行1: 3.3V レール ← Xiao 3V3 ピン
行2: GND レール ← Xiao GND ピン

TRS ジャック (ワニ口クリップまたはブレークアウト使用):
  Ring  → ブレッドボード行A → 220Ω → H11L1 pin1 (ANODE)
  Tip   → ブレッドボード行B → 1N4148 アノード
                               1N4148 カソード → H11L1 pin2 (CATHODE)

H11L1:
  pin1 (ANODE)   ← 220Ω ← TRS Ring
  pin2 (CATHODE) ← 1N4148 カソード
  pin3 (NC)      - 未接続
  pin4 (VO)      → Xiao D7 (GP1)
                   → 470Ω → 3.3V レール
  pin5 (GND)     → GND レール
  pin6 (VCC)     → 3.3V レール
```

### Xiao 側の接続まとめ


| Xiao ピン  | 接続先                           |
| -------- | ----------------------------- |
| D7 (GP1) | H11L1 pin4 (VO)               |
| 3V3      | H11L1 pin6 (VCC) + 470Ω プルアップ |
| GND      | H11L1 pin5 (GND)              |


既存の WM8960 接続 (D4, D5, D6, D8, D10, 5V, 3V3, GND) はそのまま維持。

### 1N4148 ダイオードの向き

1N4148 のカソード（帯のある側）を H11L1 の pin2 (CATHODE) 側に、アノード（帯のない側）を TRS ジャックの Tip 側に接続する。このダイオードは逆電圧からオプトカプラの LED を保護する。

## 製造版との差異


| 項目       | ブレッドボード版      | 製造版 (PCB)                     |
| -------- | ------------- | ----------------------------- |
| H11L1    | DIP6 (スルーホール) | SOP-6 (SMD, C78589)           |
| 抵抗       | スルーホール 1/4W   | 0603 SMD                      |
| ダイオード    | スルーホール 1N4148 | SOD-323 1N4148WS (C2128)      |
| TRS ジャック | パネルマウント + ワイヤ | PCB マウント PJ-327C-4A (C145813) |
| 接続       | ジャンパワイヤ       | PCB トレース                      |


## ファームウェア設定

```c
// UART0 RX on GP1 (Xiao D7)
uart_init(uart0, 31250);  // MIDI baud rate
gpio_set_function(1, GPIO_FUNC_UART);  // GP1 = UART0 RX
```

## TRS MIDI Type A の規格


| TRS 端子 | MIDI DIN 5 ピン | 信号                   |
| ------ | ------------- | -------------------- |
| Tip    | Pin 5         | Current sink         |
| Ring   | Pin 4         | Current source (+5V) |
| Sleeve | Pin 2         | Shield/GND           |


OXI One、Korg、Make Noise 等が Type A を採用（MIDI 協会公式標準）。
Arturia、Novation は Type B（Tip と Ring が逆）なので注意。