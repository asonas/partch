# Partch 部品リスト

## 現在使用中

| 部品 | 数量 | 用途 | 備考 |
|------|------|------|------|
| Xiao RP2040 | 1 | メインマイコン | Seeed Studio |
| SparkFun WM8960 Audio Codec Breakout | 1 | I2S DAC + ヘッドフォンアンプ | 24MHz水晶搭載 |
| ステレオミニジャック | 1 | ヘッドフォン出力 | |
| ブレッドボード | 1 | プロトタイピング | |
| ジャンパワイヤ | 数本 | 配線 | |

## ADSR ポテンショメータ（次のステップ）

| 部品 | 数量 | 仕様 | 用途 |
|------|------|------|------|
| ポテンショメータ | 4 | 10kΩ, B カーブ (リニア), 16mm | Attack, Decay, Sustain, Release |
| ノブ | 4 | 6mm シャフト対応 | ポテンショメータ用つまみ |

配線: 各ポテンショメータの 3 端子を 3.3V / ADC ピン / GND に接続。

| パラメータ | Xiao シルク | GPIO |
|-----------|------------|------|
| Attack | 0 | GP26 (ADC0) |
| Decay | 1 | GP27 (ADC1) |
| Sustain | 2 | GP28 (ADC2) |
| Release | 3 | GP29 (ADC3) |

## MIDI 入力回路（TRS MIDI Type A 受信用）

各 Xiao に 1 セット必要。OXI Split で分岐した MIDI を受信する。

| 部品 | 数量/台 | 型番例 | 用途 |
|------|---------|--------|------|
| オプトカプラ | 1 | H11L1 または 6N138 | MIDI 信号の電気的絶縁 |
| 抵抗 220Ω | 1 | | MIDI 入力電流制限 |
| 抵抗 470Ω | 1 | | オプトカプラ出力プルアップ (3.3V へ) |
| ダイオード | 1 | 1N4148 または 1N914 | 逆電圧保護 |
| 3.5mm TRS ジャック | 1 | | TRS MIDI Type A 入力 |

### MIDI 入力回路図

```
TRS Jack (Type A)
  Tip  (Signal) ──── 220Ω ──┬── オプトカプラ LED アノード (+)
  Ring (Source)  ────────────┘
  Sleeve (GND)  ── ダイオード(カソード) ── オプトカプラ LED カソード (-)
                   (アノードはRingへ)

オプトカプラ出力側:
  VCC (3.3V) ── 470Ω ──┬── Xiao D7 (GP1 / UART0 RX)
                        │
              オプトカプラ コレクタ
                        │
                       GND
```

UART 設定: 31,250 baud, 8N1

## 分散構成（将来）

| 部品 | 数量 | 用途 |
|------|------|------|
| Xiao RP2040 | 追加 2〜3 台 | Bass Synth, Drum Synth 等 |
| SparkFun WM8960 | 追加 2〜3 台 | 各音源の DAC |
| MIDI 入力回路 | 各 Xiao に 1 セット | OXI Split からの MIDI 受信 |
| オーディオミキサー | 1 | 各音源の出力をミックス（外部ミキサーまたは自作） |

### 接続構成

```
[OXI One] → TRS MIDI → [OXI Split]
                          ├── TRS 1 → MIDI回路 → [Lead Xiao + WM8960]  ch.1
                          ├── TRS 2 → MIDI回路 → [Bass Xiao + WM8960]  ch.2
                          └── DIN   → MIDI回路 → [Drum Xiao + WM8960]  ch.10
                                                      │
                                                 各音声出力をミキサーへ
```

## 購入先

- 秋月電子通商: ポテンショメータ、オプトカプラ、抵抗、ダイオード
- Switch Science: Xiao RP2040
- SparkFun / Switch Science: WM8960 Audio Codec Breakout
