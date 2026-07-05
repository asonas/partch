# basic-oscillator-v3-carrier — 10HP ボイスキャリア基板

DIP モジュール分割アーキテクチャ（`docs/dip-module-architecture.md`）の段階 1 を実装する
キャリア基板。自作モジュール 0 枚の構成で、市販の **Raspberry Pi Pico 2**（制御プレーン、
PicoRuby/R2P2）と **Daisy Seed**（DSP プレーン、libDaisy/DaisySP）を 2.54mm ピンソケットに
挿して 1 ボイスを構成する。v3 一枚基板（`basic-oscillator-v3-pcb.circuit.tsx`）で発生していた
QFN-60 / SSOP-28 のエスケープ配線問題を、市販モジュール側に閉じ込めることで回避する。

## 構成

```
Eurorack +12V ──B5819W──▶ TPS5430 buck ──▶ +5V ──┬──────────────▶ Daisy Seed VIN (pin39)
                                                  └──B5819W──▶ Pico 2 VSYS (pin39)

MIDI IN ──▶ H11L1 オプト ──▶ Pico 2 GP1 (UART0 RX)
              └──▶ 74HC04 x2段 ──▶ MIDI THRU

ポット VR1-VR3 ──▶ Pico 2 ADC0-2 (GP26/27/28)   ※ ADC_VREF/AGND 基準のレシオメトリック
ポット VR4     ──▶ Daisy Seed pin22 (ADC_INP10/A0) ※ 3v3A/AGND 基準

Pico 2 GP4/GP5 (I2C0) ──2.2kプルアップ──▶ Daisy Seed pin13/pin12 (I2C1 SDA/SCL)
Pico 2 GP8/GP9 (UART1) ──クロス──▶ Daisy Seed pin15/pin14 (USART1 RX/TX)

Daisy Seed pin18/19 (AUDIO OUT L/R) ──10uF AC結合──▶ AUDIO OUT ジャック (TRS)
```

## 設計判断

- **10HP**（パネル 50.5mm / 基板 49mm）。設計ドキュメント初案は 8HP だったが、
  Pico 2（51×21mm）と Daisy Seed（51×18mm）の横並びに 39mm 必要で、8HP の基板幅上限
  （約 39.3mm）に収まらないため 10HP に変更（2026-07-05 決定）
- **ポットは 4 個**。Pico 2 は ADC を 3ch（GP26/27/28）しか外に出していないため
  （RP2350A の ADC3=GPIO29 は基板内で VSYS 監視に使用）、VR1〜VR3 を Pico、
  **VR4 を Daisy Seed の ADC**（pin22, A0）で読む。VR4 は音量など DSP ローカルな
  パラメータ用とする（2026-07-05 決定）
- **12V→5V は TPS5430 buck**（PowerBase で実績のある回路をそのまま流用）。
  v3 一枚基板の AMS1117-5.0 は熱的に不成立（DESIGN-v3.md ブロッカー）のため使わない。
  5V から先は各モジュールの内蔵レギュレータに任せ、キャリアは 3.3V レールを生成しない
- **キャリアの 3.3V は Pico 2 の 3V3 出力**（pin36、最大約 300mA）から取る。
  負荷は H11L1、74HC04、I2C プルアップのみで数 mA
- **I2C プルアップはキャリア側に 1 バス 1 組**（2.2kΩ×2、モジュール共通ピン配置規約に従う）
- Daisy Seed の VIN 許容は +4〜+17V（datasheet v1.0.5）なので 12V 直結も可能だが、
  レール本数を減らすため 5V に統一。**VIN と USB の同時給電は安全**と datasheet に明記が
  あり、開発時に USB を挿したままラック電源を入れてもよい。Pico 2 側は VSYS への
  B5819W で USB 給電と OR される

## パーツ・素子一覧

| Ref | 部品 | 型番 / 値 | フットプリント | JLCPCB |
|---|---|---|---|---|
| J1 | Eurorack 電源ヘッダ | 10pin IDC (2x5) 2.54mm | THT | 手実装 |
| J2, J3, J4 | 3.5mm ジャック | Thonkiconn PJ366ST | THT | 手実装 |
| J-PICO | ピンソケット 2.54mm | 1x20 ×2列（列間 17.78mm） | THT | 手実装 |
| J-DAISY | ピンソケット 2.54mm | 1x20 ×2列（列間 15.24mm） | THT | 手実装 |
| VR1-VR4 | ポテンショメータ | ALPS RK09D117000B (B10k) | THT | 手実装 |
| U1 | 降圧コンバータ | TPS5430DDAR | SO PowerPAD-8 | C9864 |
| U2 | オプトカプラ | H11L1S (SMD) | SMD-6 | C78589 |
| U3 | ヘクスインバータ | 74HC04 | SOIC-14 | C86613 |
| D1, D2 | ショットキー | B5819W | SOD-123 | C64885 |
| D3 | スイッチングダイオード | 1N4148WS | SOD-323 | C2128 |
| D4 | キャッチダイオード | SS34 相当 | SMA | C8678 |
| L1 | パワーインダクタ | SWPA6045S220MT 22uH | 6x6mm | C83454 |
| R1, R2 | MIDI 電流制限 | 220Ω | 0402 | — |
| R3 | オプト出力プルアップ | 470Ω | 0402 | — |
| R4 | MIDI THRU プルアップ側 | 220Ω | 0402 | — |
| R5, R6 | I2C プルアップ | 2.2kΩ | 0402 | — |
| R7-R10 | ポット RC フィルタ | 100Ω | 0402 | — |
| R11, R12 | オーディオ DC ブリード | 100kΩ | 0402 | — |
| R13 | 電源 LED 電流制限 | 1kΩ | 0402 | C21190 |
| R14, R15 | buck 分圧 | 30.9k / 10k | 0603 | C2930090 / C25804 |
| C1-C4 | ポット RC フィルタ | 100nF | 0402 | C14663 |
| C5, C6 | オプト/74HC04 デカップリング | 100nF | 0402 | C14663 |
| C7, C8 | オーディオ AC 結合 | 10uF | 0805 | C15850 |
| C9-C13 | buck 入出力（Cin/Co1/Co2/Cbk/Cf） | 10uF/22uF 1210 | 1210 | C77102 / C52306 |
| C14 | buck ブートストラップ | 10nF | 0603 | C57112 |
| C15 | buck フィードフォワード | 100pF | 0603 | C14858 |
| FB1 | フェライトビーズ | 0805 | 0805 | C1015 |
| LED1 | 電源インジケータ | 緑 0603 | 0603 | C84257 |
| — | Raspberry Pi Pico 2 | SC1631 | ソケット実装 | 別途調達 |
| — | Daisy Seed | ES_Daisy_Seed (Rev5+) | ソケット実装 | 別途調達 |

SMD はすべて背面（bottom）に集め、JLCPCB Economic PCBA（片面）で実装できる構成にする。
THT（ソケット、ポット、ジャック、IDC）は手はんだ。

## ピン割り当て

### Pico 2（制御プレーン）

| Pico 2 ピン | 信号 | 接続先 |
|---|---|---|
| 2 (GP1) | UART0 RX | H11L1 VO（MIDI_RX） |
| 6 (GP4) | I2C0 SDA | Daisy pin13（LINK_SDA、2.2k プルアップ） |
| 7 (GP5) | I2C0 SCL | Daisy pin12（LINK_SCL、2.2k プルアップ） |
| 11 (GP8) | UART1 TX | Daisy pin15 USART1_RX（LINK_TX） |
| 12 (GP9) | UART1 RX | Daisy pin14 USART1_TX（LINK_RX） |
| 31/32/34 (GP26/27/28) | ADC0-2 | VR1-VR3 ワイパー（100Ω + 100nF RC 経由） |
| 33 (AGND) | ADC 基準 GND | VR1-VR3 の CCW 端・フィルタ C の GND |
| 35 (ADC_VREF) | ADC 基準電源 | VR1-VR3 の CW 端（レシオメトリック） |
| 36 (3V3) | 3.3V 出力 | H11L1・74HC04・I2C プルアップの電源 |
| 39 (VSYS) | 電源入力 | +5V から B5819W 経由 |
| 3,8,13,18,23,28,38 | GND | GND |

### Daisy Seed（DSP プレーン）

| Daisy ピン | 信号 | 接続先 |
|---|---|---|
| 12 (PB8, I2C1 SCL) | LINK_SCL | Pico GP5 |
| 13 (PB9, I2C1 SDA) | LINK_SDA | Pico GP4 |
| 14 (PB6, USART1 TX) | LINK_RX | Pico GP9 |
| 15 (PB7, USART1 RX) | LINK_TX | Pico GP8 |
| 18 (AUDIO OUT L) | 音声出力 L | 10uF AC 結合 → J4 Tip |
| 19 (AUDIO OUT R) | 音声出力 R | 10uF AC 結合 → J4 Ring |
| 20 (AGND) | アナログ GND | VR4 の CCW 端・フィルタ C の GND |
| 21 (3v3A) | アナログ 3.3V 出力 | VR4 の CW 端 |
| 22 (PC0, ADC_INP10/A0) | VR4 読み取り | VR4 ワイパー（100Ω + 100nF RC 経由） |
| 39 (VIN) | 電源入力 | +5V 直結（許容 +4〜+17V） |
| 40 (GND) | GND | GND |

## ブレッドボードでの再現手順

製造版と同じ結線をブレッドボード上で組む場合の手順。電源はラックから取らず、
**Pico 2 と Daisy Seed それぞれの USB から給電する**（両ボードとも USB と外部給電の
同時接続が許容されているため、動作確認後にキャリアへ移しても手順は変わらない）。

1. Pico 2 と Daisy Seed をブレッドボードに挿す。GND ピン同士（Pico pin3 と Daisy pin40）を
   ジャンパで接続し、共通 GND を作る
2. I2C リンク: Pico pin6 (GP4/SDA) → Daisy pin13、Pico pin7 (GP5/SCL) → Daisy pin12。
   SDA/SCL それぞれを 2.2kΩ で Pico pin36 (3V3) にプルアップする
3. UART リンク（プロトコル実験用、任意）: Pico pin11 (GP8/TX) → Daisy pin15 (RX)、
   Pico pin12 (GP9/RX) → Daisy pin14 (TX)
4. ポット VR1〜VR3: 各ポットの時計回り端を Pico pin35 (ADC_VREF)、反時計回り端を
   Pico pin33 (AGND) へ。ワイパーを Pico pin31/32/34 (GP26/27/28) へ接続する
   （ブレッドボードでは RC フィルタは省略してよい）
5. ポット VR4: 時計回り端を Daisy pin21 (3v3A)、反時計回り端を Daisy pin20 (AGND)、
   ワイパーを Daisy pin22 (A0) へ
6. MIDI 入力: DIP 版 H11L1 を使う。MIDI ジャックの Ring → 220Ω → H11L1 AN(pin1)、
   Tip → H11L1 CAT(pin2)、AN-CAT 間に 1N4148 を逆並列（K を AN 側）。VCC(pin6) を
   Pico 3V3、GND(pin4) を GND、VO(pin5) → 470Ω プルアップ（3V3）→ Pico pin2 (GP1)
7. MIDI THRU（任意）: 74HC04 (DIP-14) の 1A に H11L1 VO を入れ、1Y→2A、2Y → 220Ω →
   THRU ジャック Tip。THRU ジャック Ring は 220Ω 経由で 3V3、Sleeve は GND
8. 音声出力: Daisy pin18/19 をそれぞれ 10uF（フィルムまたは電解、+側を Daisy 側）経由で
   ジャックの Tip/Ring へ。Sleeve は GND

## 製造版との差異

| 項目 | ブレッドボード版 | 製造版 (PCB) |
|---|---|---|
| 電源 | 各モジュールの USB | Eurorack +12V → TPS5430 buck → +5V |
| 逆接保護 | なし | B5819W（+12V 入口） |
| ポット RC フィルタ | 省略可 | 100Ω + 100nF 実装 |
| H11L1 / 74HC04 | DIP 品 | SMD 品（背面、PCBA 実装） |
| オーディオ AC 結合 | 10uF リード品 | 10uF 0805 + 100k ブリード |
| 電源 LED | なし | +5V に緑 LED |

## 機構メモ

- モジュールは背面（bottom）にソケット実装。ソケット + ピンヘッダで基板から約 11mm 浮く
- Pico 2 の micro-USB とDaisy Seed の micro-USB は基板上端方向を向く。ラックに実装したまま
  正面からは挿せない（開発時はモジュールを引き出して書き込む）。恒久的な正面 USB が
  必要になった時点で M-CTL 自作モジュール化（設計ドキュメント段階 2）を検討する
- パネル開口: ポット 4（2×2 グリッド）、ジャック 3（下端横一列）、M3 ネジ穴上下
- ソケットの列間: Pico 2 = 17.78mm（datasheet Fig.3）、Daisy Seed = 15.24mm
  （datasheet v1.0.5 Landing Pattern）。どちらも列内ピッチ 2.54mm、1 列 20 ピン

## 参照データシート

- `docs/datasheets/pico-2-datasheet.pdf`（機械寸法 Fig.3、ピン配置 §3.1）
- `docs/datasheets/Daisy_Seed_datasheet_v1.0.5.pdf`（VIN レンジ、Landing Pattern）
- `docs/datasheets/Daisy_Seed_Pinout.csv`（ピン ↔ MCU ピン対応）
