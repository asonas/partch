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

## 機構条件

基板幅は8HPを目標とし、前面部品と基板の干渉で成立しない場合だけ最大10HPまで拡張する。
フロントパネルには4個のポット、MIDI INジャック、MIDI THRUジャック、AUDIO OUTのL/R端子、ステータスLED、USB-C開口を配置する。
基板外形は、パネルナットとジャック胴体、ポット筐体、USB-Cプラグの挿抜空間、スペーサー、J_PANELの相互に必要なクリアランスを確保する。
THT操作基板、SMDインターフェース基板、Seed3を積層した状態で、各基板の部品高とコネクタ嵌合高さを加えたパネル裏奥行きを実測し、40mm以下であることを受入判定とする。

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
MIDI INのTipとRingはオプトアイソレーターのLED入力だけへ接続し、`DGND`またはSleeveへ接続しない。
MIDI THRUはMIDI INから分岐させず、SMD基板上のTHRUドライバーを起点とする別系統である。
MIDI THRUと音声出力のSleeveは、それぞれの詳細回路で`DGND`または`AGND`へ接続する。

## THT基板の責務

THT基板はポット、ジャック、LED、コネクタ、スペーサー穴だけを持つ。
抵抗、RCフィルター、MIDI絶縁、THRUドライバー、音声保護はSMD基板へ置く。

## SMD基板の責務

SMD基板は各信号をSeed3の電圧範囲へ調整し、電流制限、絶縁、フィルター、保護を完結させる。

## 前面USB-Cの接続

前面USB-C receptacleのUSB 2.0 D−は、SMDインターフェース基板内で短く配線してSeed3のD29（PB14、USB_HS_D−）へ接続する。
前面USB-C receptacleのUSB 2.0 D+は、同じ基板内で短く配線してSeed3のD30（PB15、USB_HS_D+）へ接続する。
USB D−、D+、VBUSはJ_PANELを通さない。
SMDインターフェース基板は、CC抵抗、ESD保護、必要なら挿入できるUSB 2.0のseries抵抗用フットプリントと非実装選択を受け持つ。
USB-C receptacleのシールドは、デジタルGNDへ直結するか、RCまたは容量結合を介して接続するかを、EMIとESDの測定結果に基づいて回路図で決める。
THT操作基板はUSB-C開口だけを受け持ち、USB信号、VBUS、CC、シールドを配線しない。

## 受入条件

- 検証スクリプトが24ピンを受理する
- 全偶数ピンが指定した信号または`V3V3A`である
- 全奇数ピンが`AGND`または`DGND`である
- THT基板とSMD基板でpin 1の位置が一致する
- 8HPの基板幅内でコネクタ、USB開口、スペーサーが干渉しない
- 前面部品のパネルナット、ジャック胴体、ポット筐体、USB-Cプラグ挿抜空間が相互に干渉しない
- 嵌合後のパネル裏奥行きが40mm以内である
