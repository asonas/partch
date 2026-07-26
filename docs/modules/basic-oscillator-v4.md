# Basic Oscillator v4 設計

## 文書の目的

Basic Oscillator v4は、表面実装が必要な回路と手はんだする部品を別の基板へ分け、ピンヘッダで組み立てられる構成を採用する。

この文書は、v4の基板構成、Seed3の役割、RubyとDSPの境界、機構制約、検証順序を定義する。
回路定数とPCBレイアウトは、この設計に続く詳細設計で確定する。

## v4の目標

v4は、次の条件を満たすBasic Oscillatorを目指す。

- Ruby DSLでオシレーター、フィルター、エンベロープ、接続、パラメーターを記述できる
- サンプル生成はDaisySPなどのネイティブDSPが担当する
- PicoRubyをSeed3上で動かす
- ポットやジャックなどの機械部品をスルーホールで手はんだできる
- 電源、MIDI絶縁、信号調整などの表面実装回路を別基板へ分離する
- Seed3と各基板をソケットとピンヘッダで交換可能に接続する
- 一般的なEurorackケースへ収まる奥行きを保ちながら、横幅をv3より狭める

## 維持する操作機能

v4は、従来のBasic Oscillatorが持つ次の操作機能を維持する。

| 要素 | 数量 | 用途 |
|---|---:|---|
| ポテンショメーター | 4 | Rubyパッチから任意のパラメーターへ割り当てる |
| MIDI IN | 1 | TRS Type A入力 |
| MIDI THRU | 1 | ハードウェアによるTHRU出力 |
| AUDIO OUT | 1 | TRSステレオ出力 |
| USB-C | 1 | ファームウェア更新、Rubyコード転送、デバッグ |
| LED | 1 | MIDI受信とエラー状態の表示 |
| Eurorack電源 | 1 | 10ピンIDCから給電する |

## v3から変更する理由

v3キャリアは、Pico 2とDaisy Seedを同じ基板に載せ、電源、MIDI、ポット、音声出力の表面実装部品も同じ基板へ配置している。
この構成は動作単位として理解しやすい一方で、利用者が手はんだする機械部品とPCBAへ委ねたい部品が混在する。

一枚基板へ集約すると、表面実装を変更するたびに操作部の基板も再製造する必要がある。
ファインピッチ部品や電源回路の製造条件も、ジャックやポットの配置条件と同時に解かなければならない。

v4は、製造方法と責務の両方が揃う単位で基板を分割する。
操作部、信号調整部、実行環境を独立させることで、各基板を単体で製造、検証、交換できるようにする。

## 三層サンドイッチ構成

v4は、パネル側からケース奥へ向かって三層を平行に積み重ねる。

```text
[フロントパネル]
       │
[THT操作基板]
  ポット、ジャック、LED
       │ 極性保護付き2×12、2.54mmピッチのピンヘッダ
[SMDインターフェース基板]
  電源、MIDI、フィルター、保護、前面USB-C
       │ Seed互換1×20ソケット2列
[Seed3]
  PicoRuby、Partch DSL、DaisySP、オーディオコーデック
```

この構成は、Eurorack-blocksのTHTフロント基板、SMDバック基板、Daisy Patch Submoduleという分割や、Befaco製品のCONTROL基板とMAIN基板の分割と同じ考え方を採る。

### THT操作基板

THT操作基板は、パネルへ固定する部品と利用者が手はんだする部品を保持する。

- ポテンショメーター4個
- MIDI INジャック
- MIDI THRUジャック
- AUDIO OUTジャック
- MIDI兼ステータスLED
- SMD基板へ接続する極性保護付き2×12、2.54mmピッチのピンソケット
- 基板を固定するスペーサー穴
- 垂直実装USB-Cを通す開口

THT操作基板には、電源変換、MIDI絶縁、アクティブな信号調整を載せない。
ポットとジャックから出る未調整の信号を、短い基板間接続でSMD基板へ渡す。

### SMDインターフェース基板

SMDインターフェース基板は、電気的な保護と信号調整を完結させる。

- Eurorack 10ピンIDC
- 逆接保護
- 12Vから5Vを作るbuckコンバーター
- MIDI入力のオプトアイソレーター
- MIDI THRUドライバー
- ポット入力のRCフィルター
- 音声出力のレベル調整と保護回路
- 垂直実装USB-C、CC抵抗、ESD保護、VBUS電源切り替え
- THT操作基板用の極性保護付き2×12、2.54mmピッチのピンヘッダ
- Seed互換1×20ピンソケット2列
- 電源と主要信号のテストポイント

SMDインターフェース基板はPCBAを前提とする。
USB差動信号、電源スイッチング経路、デカップリングをこの基板内へ閉じ込める。
Seed3の音声入出力は基板上ですでにAC結合されているため、SMD基板へ同じ結合段を重ねない。
追加のレベル調整と保護は、Seed3のデータシートとEurorack出力レベルを照合して決める。

### Seed3

Seed3は、Ruby実行環境とリアルタイムDSPを一つのマイコンへ集約する。

- PicoRubyの最小Daisy向けポート
- Partch Ruby DSL
- DaisySPによるDSPグラフ
- ポットを読むADC
- MIDIを受けるUART
- ステータスLEDを制御するGPIO
- 内蔵オーディオコーデック
- SDRAMとQSPIフラッシュ

Seed3は従来のDaisy Seedとピン配置および基板外形に互換性がある。
v4はSeed3を基準機とするが、基板間の電気接続はSeed互換の1×20ソケット2列を維持する。

2026年7月26日時点で、PoC用のSeed3を一枚購入済みである。

## 基板間インターフェース

### THT操作基板とSMD基板

THT操作基板とSMDインターフェース基板は、極性保護付き2×12、2.54mmピッチのJ_PANELで接続する。

コネクタは、次の信号群を運ぶ。

- ポット入力4系統
- ADC基準電源
- アナログGND
- MIDI INのTipとRing
- MIDI THRUのTipとRing
- 音声出力LとR
- LED駆動信号
- デジタルGND

確定した24ピンのネット名、信号方向、GND領域、機構条件、受入条件は、[基板間インターフェース詳細設計](basic-oscillator-v4-panel-interface.md)で定義する。

アナログ信号、高速化しうる信号、電源の隣にはGNDピンを配置する。
コネクタの逆挿しは、キー、非対称な配置、pin 1のシルク表示を組み合わせて防ぐ。

### SMD基板とSeed3

Seed3との接続には、標準の1×20ソケットを2列使う。
v4が使用する信号は次のとおりである。

- A0からA3：ポット4系統
- UART RX：MIDI入力
- GPIO：ステータスLED
- AUDIO OUT LとR：ステレオ音声出力
- D29とD30：外部USB D−とD+
- VIN：5V入力
- 3V3A：ポット用アナログ基準電源
- GNDとAGND：デジタルおよびアナログのリターン

未使用ピンは独自用途へ固定せず、Seed互換ソケット上で保持する。

## 前面USB

Seed3をパネルと平行に積層すると、Seed3上のUSB-Cへ正面からアクセスできない。
そこで、SMDインターフェース基板へ垂直実装USB-Cを載せ、THT操作基板とフロントパネルの開口を通して前面へ出す。

USB D−とD+は、SMD基板内でSeed3のD29とD30へ配線する。
差動ペアは短く保ち、リターン経路を連続させる。
CC抵抗、ESD保護、VBUSと5Vレールの電源切り替えもSMD基板へ置き、USB信号をTHT基板のコネクタへ通さない。

Seed3上のUSB-Cは、単体PoC、復旧、基板から取り外した状態での書き込みに利用できる。

## 機構設計

v4の外形目標は次のとおりである。

| 項目 | 目標 |
|---|---|
| パネル幅 | 8HP |
| 許容上限 | 10HP |
| パネル高 | 3U、128.5mm |
| パネル裏からの奥行き | 40mm以内 |
| 基板配置 | パネルと平行な三層構成 |

6HP化はv4初版の対象にしない。
4個のポットと3個のジャックを6HPへ収めると、操作間隔、基板端クリアランス、USB開口の余裕が不足するためである。
v4初版の組み立て後に、操作性と実寸を基に再評価する。

ピンヘッダだけで基板の荷重を受けない。
THT操作基板とSMD基板は複数のスペーサーで固定し、ジャックの抜き差しや電源ケーブルの挿抜による曲げを抑える。

## RubyとDSPの境界

Rubyは、音声サンプルを一つずつ計算しない。
Partch DSLでDSPグラフとパラメーターを記述し、DaisySPのネイティブオブジェクトを構築する。

次のコードは、DSLで表現したい内容を示す概念例である。
構文は確定仕様ではない。

```ruby
osc = Osc.new(:saw, freq: 440)
filter = Filter.new(:lowpass, cutoff: 2_000)
env = ADSR.new(attack: 0.01, decay: 0.1, sustain: 0.7, release: 0.3)

osc.connect(filter)
filter.connect(env)
Output.stereo(env, env)
```

DSLの具体的な構文は別の設計で確定する。
v4のハードウェア設計は、グラフ構築、パラメーター変更、MIDIイベント、ポット入力を扱える実行境界を提供する。

### 実行モデル

Ruby VMは、DSL評価、MIDIイベント処理、ポット値のマッピング、DSPグラフの変更要求を担当する。
オーディオコールバックは、DaisySPオブジェクトによるサンプル生成だけを担当する。

Ruby VMとオーディオコールバックの間には、固定長のコマンドキューとパラメーターストアを置く。
グラフ変更はRuby側で検証し、オーディオブロック境界で反映する。

オーディオコールバック内では、次の処理を行わない。

- Rubyコードの評価
- Ruby GC
- 動的メモリ確保
- ファイル入出力
- USBログ出力
- DSPグラフの破壊的な組み替え

最初のPoCは48kHzで実行する。
Seed3の192kHz対応は、PicoRubyポートと48kHzのDSP処理が安定した後に評価する。

## PicoRubyの移植方針

PicoRubyは2026年7月時点でRP2040、RP2350、ESP32を公式にサポートしているが、STM32は公式サポート対象ではない。
v4は、最初から汎用STM32ポートを完成させる計画を採らない。

最初の到達点は、Seed3に限定した最小ポートである。

1. Seed3上でPicoRuby VMを起動する
2. USBコンソールへRubyの評価結果を出力する
3. RubyからC APIを呼び出す
4. RubyからDaisySPのサイン波を設定する
5. オーディオコールバックを止めずにパラメーターを変更する

Seed3で動作を確認した後、Daisy固有部分とSTM32共通部分を分ける。
その時点で、PicoRuby本体へ還元できる単位を判断する。

## エラー処理

### Rubyパッチ

起動時のRubyパッチが構文エラー、未対応ノード、循環接続、リソース超過を含む場合は発音を開始しない。
エラー内容はUSBコンソールへ出力する。

動作中に受け取った変更が不正な場合は、その変更を破棄し、直前の正常なDSPグラフを維持する。
パラメーター更新がキュー容量を超える場合は、同じパラメーターへの古い更新を新しい値で置き換え、キューを無制限に増やさない。

### リアルタイム処理

各オーディオブロックの処理時間を計測する。
処理時間がブロック期限を超えた場合は、カウンターを増やし、USBログとLEDで確認できる状態にする。

ログ出力自体はオーディオコールバックで行わない。
コールバックは状態だけを記録し、Ruby VM側または低優先度処理がログを出力する。

### ハードウェア

電源入力は、逆接保護とbuckコンバーターの電流制限を備える。
ラック電源とUSBを同時に接続した状態で、Seed3とホストPCへ逆流しないことを回路図と実機で確認する。

各基板には、少なくともGND、5V、3.3V、MIDI RX、Audio L、Audio Rのテストポイントを設ける。

## 検証計画

検証は、最大の不確実性であるPicoRubyのSeed3移植から始める。
基板発注を先に進めると、Ruby実行環境が成立しない場合にハードウェアの前提も変わるためである。

### Gate 1：Seed3単体

- 既存のlibDaisyサンプルでサイン波を出す
- Seed3上でPicoRuby VMを起動する
- USBコンソールでRubyコードを評価する
- RubyからDaisySPのサイン波を設定する
- Ruby GC発生中もオーディオ期限を満たすか計測する

### Gate 2：SMDインターフェース基板

- 12V入力、逆接保護、5V出力を無負荷と負荷状態で測定する
- USB-CからSeed3の外部USBへ接続できることを確認する
- MIDI INの絶縁とUART波形を確認する
- MIDI THRUの極性と電流を確認する
- 電源投入済みでSeed3を未起動またはfirmwareを停止し、規定MIDI入力に対するhardware THRU出力を確認する
- 音声出力のDCオフセットとレベルを確認する

### Gate 3：THT操作基板

- 全ピンの導通と短絡を確認する
- ポットとジャックをパネルへ仮固定し、穴位置と操作間隔を確認する
- USB-C開口とSMD基板の位置を確認する
- 基板間コネクタとスペーサーを複数回着脱する

### Gate 4：三層統合

- 4個のポットをRuby DSLのパラメーターへ割り当てる
- MIDI IN、MIDI THRU、LEDを同時に動かす
- 前面USBからコード転送とログ取得を行う
- ステレオ音声を出力する
- 最大DSP負荷、Ruby GC、USB通信を同時に発生させる
- パネル裏からの奥行きが40mm以内であることを実測する

## 次の設計作業

この文書の承認後は、次の順序で詳細設計を進める。

1. THT操作基板とSMD基板のコネクタピン配置
2. 電源容量とbuckコンバーター回路
3. MIDI、ポット、音声出力、USBの回路
4. 三層スタックの機構寸法
5. PicoRuby Seed3ポートとDaisySPブリッジのソフトウェア設計

## v4初版に含めない事項

- 汎用STM32向けPicoRubyポートの完成
- 192kHzでの常用
- 6HP版
- 自作STM32、SDRAM、オーディオコーデック基板
- Audio IN
- CV INとCV OUT
- ポリフォニー数の保証

## 参照資料

- [Seed3製品ページ](https://daisy.audio/products/seed3)
- [Seed3技術資料](https://docs.daisy.audio/hardware/Seed3)
- [PicoRubyの対応プラットフォーム](https://picoruby.org/contribution.html)
- [libDaisy USB API](https://electro-smith.github.io/libDaisy/class_usb_handle.html)
- [Daisy Bootloader](https://electro-smith.github.io/libDaisy/md_doc_2md_2__a7___getting-_started-_daisy-_bootloader.html)
- [Eurorack-blocksの三基板構成](https://eurorack-blocks.readthedocs.io/en/latest/diy/intro.html)
- [Befaco OUT 1U組立資料](https://befaco.org/docs/Out/1U_Out_Assembly_Manual.pdf)
- [Doepfer A-100ケース寸法](https://doepfer.de/a100_cases_e.htm)
- `DESIGN-v3.md`
- `docs/dip-module-architecture.md`
- `docs/modules/basic-oscillator-v3-carrier.md`
