# Basic Oscillator v4 設計

## 現行実装仕様

Basic Oscillator v4の現行実装は、XIAO RP2040を制御プレーン、Seed3を音声処理プレーンおよびハードウェア入出力プレーンとする。
XIAOはPicoRubyとR2P2のREPLでRubyを実行してGraph IRを生成し、Seed3はGraph IRをネイティブDSPへ変換する。
ピン、フレーム、状態、オフライン動作、QSPI形式、受入条件は[XIAO RP2040とSeed3のLive Ruby Bridge実装契約](../superpowers/specs/2026-08-15-xiao-seed3-live-ruby-bridge.md)で定義する。
runtimeのactive graphはSeed3が現在実行しているグラフであり、QSPI committed/installed graphは明示的な`install!`で保存したグラフである。
実行中のXIAO disconnectではactive graphをrebootまで維持し、offline bootでは最新の有効なQSPI committed/installed graphだけをactive graphへ復元する。

## 文書の目的

Basic Oscillator v4は、表面実装が必要な回路と手はんだする部品を別の基板へ分け、ピンヘッダで組み立てられる構成を採用する。

この文書は、v4の基板構成、Seed3の役割、RubyとDSPの境界、機構制約、検証順序を定義する。
回路定数とPCBレイアウトは、この設計に続く詳細設計で確定する。

## v4の目標

v4は、次の条件を満たすBasic Oscillatorを目指す。

- Ruby DSLでオシレーター、フィルター、エンベロープ、接続、パラメーターを記述できる
- サンプル生成はDaisySPなどのネイティブDSPが担当する
- XIAO RP2040上のPicoRubyとR2P2でRubyを実行し、Graph IRをSeed3へ送信する
- Seed3上でGraph IRを検証し、ネイティブDSPとして音声を生成する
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
| AUDIO L / AUDIO R | 2 | モノラルジャック2個によるL/R出力（T=信号、S=GND、R開放） |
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
  Graph IR検証、ネイティブDSP、ADC、MIDI、QSPI
       │ 専用UART
[XIAO RP2040]
  PicoRuby、R2P2、Ruby Graph IR生成
```

この構成は、Eurorack-blocksのTHTフロント基板、SMDバック基板、Daisy Patch Submoduleという分割や、Befaco製品のCONTROL基板とMAIN基板の分割と同じ考え方を採る。

### THT操作基板

THT操作基板は、パネルへ固定する部品と利用者が手はんだする部品を保持する。

- ポテンショメーター4個
- MIDI INジャック
- MIDI THRUジャック
- AUDIO L / AUDIO Rジャック（各チャンネル独立のモノラル出力。TRS 1個構成だとTSパッチケーブル挿入時にRチャンネルがプラグ胴体でGNDへ短絡するため分離した）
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
- MIDIカード（絶縁入力 + ハードTHRU）を背面から差し込む1×8ソケット。
  MIDI回路本体は別基板（`basic-oscillator-v4-midi-card-pcb`）に分離した。
  詳細は `basic-oscillator-v4-midi-card.md` を参照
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
この出力段はまだ未実装であり、-12Vの唯一の消費先になる予定である。
そのため-12Vの保護ダイオードとバルクコンデンサは、消費先が無い現状でも残す。

#### 電源をカード分離しない理由（2026-07-28 判断）

MIDIと同じようにbuckコンバーターをドーターカードへ出す案を検討したが、見送った。

- 4層のinner1に敷いたDGNDベタが、TPS5430のPowerPADの放熱とリターンプレーンを兼ねている。2層カードへ移すとこれを手放す
- J_POWERは機構上インターフェース基板に残るため、電力が「入力→カード→戻り」とコネクタを2往復する
- 上記の音声出力段を載せると-12Vの消費先がインターフェース基板側にできるので、±12Vはどのみちこの基板まで来る必要がある
- MIDI分割の時点でルーティングは十分軽くなっており（配線93本、DRCとshortsはクリーン）、これ以上分割する動機が弱い

将来Partchの全モジュールで共通の12V→5Vカードを使い回したくなった場合は再検討する。
その場合はEurorackの10ピンIDCごとカードへ載せ、GNDピンを複数本取ること。

### Seed3

Seed3は、リアルタイムDSPとハードウェア入出力を担当する。

- Graph IRの検証とネイティブDSP実行計画の構築
- DaisySPなどのネイティブDSP
- ポットを読むADC
- MIDIを受けるUART
- ステータスLEDを制御するGPIO
- 内蔵オーディオコーデック
- QSPIフラッシュへのGraph IR保存

XIAO RP2040はPicoRubyとR2P2による制御プレーンである。
XIAOはRubyの音楽的な定義、Graph IRの生成、MIDIとポットイベントへの高度な反応を担当する。
Seed3はRubyを解釈せず、受信したGraph IRだけを音声処理へ使用する。
runtimeのactive graphとQSPI committed/installed graphは別に管理する。
Graph IRの転送と検証がactive graphを更新しても、`install!`を実行するまでQSPI committed/installed graphは更新しない。
XIAO disconnect中はactive graphをrebootまで維持し、offline boot時だけ最新の有効なQSPI committed/installed graphを復元する。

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
- D14/USART1_RX：MIDI入力
- D0/PB12：ステータスLED
- pin18/pin19：AUDIO OUT L/R
- D29とD30：外部USB D−とD+
- VIN：5V入力
- 3V3A：ポット用アナログ基準電源
- GNDとAGND：デジタルおよびアナログのリターン

未使用ピンは独自用途へ固定せず、Seed互換ソケット上で保持する。

XIAOとSeed3の専用UARTは、XIAO D6/GP0/UART0_TXからSeed3 D1/PC11/USART3_RXへ、Seed3 D2/PC10/USART3_TXからXIAO D7/GP1/UART0_RXへ接続する。
XIAOとSeed3は共通DGNDを持ち、信号は3.3V CMOS、1,000,000 baud、8 data bits、no parity、1 stop bitとする。

## 前面USB

Seed3をパネルと平行に積層すると、Seed3上のUSB-Cへ正面からアクセスできない。
そこで、SMDインターフェース基板へ垂直実装USB-Cを載せ、THT操作基板とフロントパネルの開口を通して前面へ出す。

USB D−とD+は、SMD基板内でSeed3のD29とD30へ配線する。
差動ペアは短く保ち、リターン経路を連続させる。
CC抵抗、ESD保護、VBUSと5Vレールの電源切り替えもSMD基板へ置き、USB信号をTHT基板のコネクタへ通さない。

Seed3のD29/D30はUSB D−/D+へ接続する。
RubyのREPLはXIAOのUSB CDCを使用し、Seed3の音声コールバックへUSB処理を持ち込まない。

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

## XIAOのRubyとSeed3のDSPの境界

Rubyは音声サンプルを一つずつ計算しない。
XIAO上のPartch DSLはDSPグラフとパラメーターを記述し、Graph IRへ変換する。
Seed3はGraph IRを検証して、DaisySPなどのネイティブDSPによる実行計画を構築する。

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

DSLの具体的な構文とGraph IRのバイナリレコードは、[Live Ruby Bridge実装契約](../superpowers/specs/2026-08-15-xiao-seed3-live-ruby-bridge.md)と後続Taskで確定する。
v4のハードウェア設計は、グラフ構築、パラメーター変更、MIDIイベント、ポット入力をXIAOとSeed3の間で扱える実行境界を提供する。

### 実行モデル

XIAOのRuby VMは、DSL評価、MIDIイベント処理、ポット値のマッピング、DSPグラフの変更要求を担当する。
Seed3のオーディオコールバックは、事前に構築したDaisySPなどのネイティブDSP実行計画によるサンプル生成だけを担当する。

XIAOとSeed3の間には、固定形式のGraph IRとパラメーターイベントの通信境界を置く。
Seed3はGraph IRを検証し、グラフ変更をオーディオブロック境界で反映する。
この反映はruntimeのactive graphを更新するが、QSPI committed/installed graphへの保存は行わない。

オーディオコールバック内では、次の処理を行わない。

- Ruby VMの実行
- 動的メモリ確保
- ファイル入出力
- USB、UART、QSPIアクセス
- USBログ出力
- DSPグラフの破壊的な組み替え

最初のPoCは48kHz stereo、32-frame blockで実行する。
Graph IRの切替は、active graphの切替時に無音ブロックが0になることを確認する。
runtime disconnectでactive graphが維持されること、offline bootで最新の有効なQSPI committed/installed graphだけが復元されることを別々に確認する。

## PicoRubyの配置方針

PicoRubyとR2P2はXIAO RP2040へ配置する。
Seed3へPicoRubyまたはRuby VMを移植せず、Seed3側はGraph IRとネイティブDSPだけを実装する。
XIAOからSeed3へ送るのはGraph IRと制御イベントであり、Rubyソース、Ruby VM状態、音声サンプルではない。

## エラー処理

### Rubyパッチ

起動時のRubyパッチが構文エラー、未対応ノード、循環接続、リソース超過を含む場合は発音を開始しない。
エラー内容はUSBコンソールへ出力する。

動作中に受け取った変更が不正な場合は、その変更を破棄し、直前の正常なactive graphを維持する。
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

検証は、XIAOのRuby制御とSeed3のネイティブDSPをつなぐGraph IRとUART境界から始める。
Seed3上のPicoRuby移植を前提にしないため、Ruby VMの容量をSeed3の音声処理と競合させない。

### Gate 1：XIAOとSeed3の契約

- XIAOのUSB CDC REPLでRubyを評価する
- XIAOがGraph IRを生成し、Seed3が検証する
- XIAOとSeed3を1,000,000 baudのUARTで接続する
- Seed3が48kHz stereo、32-frame blockでネイティブDSPを実行する
- Graph IR切替時の無音ブロックとcallback overrunを測定する
- `RUNNING_CONNECTED`状態のPOT、MIDI、parameter controlがSeed3の音声動作へ5ms以下で反映されることを測定する
- Graph IR全転送と`install!`、XIAOオフライン時のMIDI非適用を5ms目標とは別に確認する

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

- 4個のポットをSeed3で読み、XIAOのRuby DSLのパラメーターへ割り当てる
- MIDI IN、MIDI THRU、LEDを同時に動かす
- XIAOの前面USBからREPLへ接続する
- ステレオ音声を出力する
- 最大DSP負荷、XIAOのUSB通信、UART通信を同時に発生させる
- パネル裏からの奥行きが40mm以内であることを実測する

## 次の設計作業

この文書の承認後は、次の順序で詳細設計を進める。

1. THT操作基板とSMD基板のコネクタピン配置
2. 電源容量とbuckコンバーター回路
3. MIDI、ポット、音声出力、USBの回路
4. 三層スタックの機構寸法
5. XIAOのPicoRuby/R2P2とSeed3のGraph IRおよびUARTブリッジのソフトウェア設計

## v4初版に含めない事項

- Seed3上のPicoRubyポート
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
- [XIAO RP2040とSeed3のLive Ruby Bridge実装契約](../superpowers/specs/2026-08-15-xiao-seed3-live-ruby-bridge.md)
- `docs/dip-module-architecture.md`
- `docs/modules/basic-oscillator-v3-carrier.md`
