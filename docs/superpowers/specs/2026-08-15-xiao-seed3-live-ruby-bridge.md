# XIAO RP2040とSeed3のLive Ruby Bridge実装契約

## 文書の位置づけ

この文書は、XIAO RP2040とSeed3を分離したPartchの現行実装契約である。
確認済み設計の出典は、Obsidian vaultのarchitecture note「XIAO RP2040とSeed3の分離アーキテクチャ」である。
リポジトリ内では[Basic Oscillator v4設計](../../modules/basic-oscillator-v4.md)を参照し、この文書へ実装境界と受入条件を転記する。

旧設計にある「Seed3上でPicoRubyを動かす」構成と「XIAOが音声を担当する」構成は、現行仕様では採用しない。
XIAOは制御プレーン、Seed3は音声処理プレーンとハードウェア入出力を担当する。

## 責務境界

### XIAO RP2040

XIAOはPicoRubyとR2P2のUSB CDC REPLを実行する。
Rubyはオシレーター、エフェクター、接続、パラメーター、MIDIへの反応を定義し、XIAOはその定義を固定形式のGraph IRへ変換してSeed3へ送信する。
XIAOは音声サンプルを生成せず、Seed3の音声コールバックへRuby VMを持ち込まない。

### Seed3

Seed3は受信したGraph IRの形式と内容を検証し、ネイティブDSPの実行計画へ変換する。
音声コールバックは事前に構築した実行計画だけを使い、Ruby VM、動的メモリ確保、USB、UART、QSPIアクセスを行わない。

Seed3はPOT1からPOT4のADC読み取り、TRS MIDI INの受信、QSPI保存、UART通信状態の監視、48 kHzステレオ音声の生成と出力を担当する。
MIDI THRUはSeed3のファームウェアを経由せず、既存回路で入力を中継する。

初期グラフは単一ボイスとし、最大32ノード、Graph IRは最大32 KiBに制限する。
初期ノード候補は`oscillator`、`mixer`、`adsr`、`lowpass`、`gain`、`stereo_output`とする。
グラフはSeed3でノード数、接続、循環参照、パラメーター範囲、必要メモリ、対応ノード種別を検証し、検証に失敗した場合は現在のグラフを維持する。

## グラフの状態

**active graph**は、Seed3が現在の音声コールバックで実行しているグラフである。
Graph IRの転送と検証に成功しても、QSPIへ書き込まない限りactive graphだけが更新され、保存世代は変わらない。

**QSPI committed/installed graph**は、明示的な`install!`または保存操作によってQSPIへ書き込み、読み戻し、長さ、CRC、commit状態の検証まで成功したGraph IRである。
active graphとQSPI committed/installed graphは別の状態であり、active graphの更新だけではQSPI committed/installed graphを更新しない。

Seed3の実行中にXIAOとの通信が切断されても、Seed3は現在のactive graphをrebootまで維持し、QSPI committed/installed graphを読み直さない。
XIAOが接続されていない状態でbootした場合だけ、Seed3はQSPIから最新の有効なcommitted/installed graphを復元してactive graphにする。
boot時に復元できるcommitted/installed graphがない場合、active graphは存在せず、Seed3は無音で待機する。

## ハードウェアリンク

XIAOとSeed3は専用UARTで接続する。

| 接続元 | 接続先 |
| --- | --- |
| `XIAO D6/GP0/UART0_TX` | `Seed3 D1/PC11/USART3_RX` |
| `Seed3 D2/PC10/USART3_TX` | `XIAO D7/GP1/UART0_RX` |
| 共通`DGND` | 共通`DGND` |

信号は3.3V CMOS、速度は1,000,000 baud、8 data bits、no parity、1 stop bitとする。
UARTの電源方式はこの文書では固定せず、最終回路でノイズと電圧を確認したうえで決定する。

接続の表記は、`XIAO D6/GP0/UART0_TX -> Seed3 D1/PC11/USART3_RX`、`Seed3 D2/PC10/USART3_TX -> XIAO D7/GP1/UART0_RX`、共通`DGND`とする。

Seed3側の入出力は次のとおり固定する。

| Seed3端子 | 接続先・用途 |
| --- | --- |
| `A0..A3` | `POT1..POT4` |
| `D14/USART1_RX` | `MIDI_RX`、31250 baud |
| `D0/PB12` | `STATUS_LED` |
| `D29/D30` | `USB D-/D+` |
| `pin18/19` | `AUDIO OUT L/R` |

Seed3 inputsは、`A0..A3 -> POT1..POT4`、`D14/USART1_RX -> MIDI_RX` at 31250 baud、`D0/PB12 -> STATUS_LED`、`D29/D30 -> USB D-/D+`、`pin18/19 -> AUDIO OUT L/R`とする。
MIDIはTRS Type Aの入力だけをSeed3へ接続する。
初期構成ではSeed3やPicoRubyが新しいMIDI OUTイベントを生成せず、MIDI THRUはhardware THRUだけを維持する。

## Graph IR

Graph IRはXIAOとSeed3が共有するグラフ表現であり、Rubyソースや音声サンプルを転送する形式ではない。
Graph IRの保存形式の識別子は`PGRF`とする。
`RITE0400` bytecodeはGraph IRの保存形式として使用しない。

XIAOはRubyの定義からGraph IRを生成し、Seed3はGraph IRを検証して固定ノードテーブルとトポロジカルな実行順序へ変換する。
グラフ更新は一つのトランザクションとして扱い、受信途中のデータや検証に失敗したデータを現在の実行計画へ反映しない。
検証に成功した実行計画は、次の音声ブロック境界で切り替える。
この切替はactive graphを更新するが、QSPI committed/installed graphを自動更新しない。

ポット入力をGraph IRへ割り当てるbindingには`offline_safe` bitを持たせる。
`offline_safe` bitが立ったポットバインディングだけがXIAO不在時にSeed3内で直接適用できる。
MIDI bindingはXIAO不在時のSeed3内直接適用を許可しない。

Binding recordは20 bytesとし、`curve u8`と`flags u8`に続くbytes 16〜19の4 bytesをreservedとする。

現行実装が受理するparameter IDは次の範囲に限定する。

| Node | 実装済みparameter |
| --- | --- |
| `oscillator` | `waveform=1`、`frequency_hz=2`、`level=3`、`gate=4` |
| `adsr` | `attack=1`、`decay=2`、`sustain=3`、`release=4`、`gate=5` |
| `lowpass` | `cutoff_hz=1` |
| `gain` | `level=1` |
| `mixer`、`stereo_output` | なし |

`lowpass`のresonanceは現行のSRAM-safe runtimeでは未実装である。
parameter ID `2`を予約済みparameterとして受理せず、Ruby DSLのvalidation、Seed3のGraph IR validator、GraphEngineはいずれも拒否する。
Ruby DSLでresonanceを指定した場合はGraph IRをencodeせず、`GraphValidationError`を返す。
この拒否契約はGraph IRのheader、record layout、既存parameter IDを変更しない。

Graph IRの詳細なバイナリレコード、ノードとポートの列挙、パラメーターの符号化は、後続Taskでこの責務境界と上限値に従って固定する。

## UARTフレーム

UARTにも既存の`PTCH`フレームを使用する。
ヘッダーは20バイトlittle-endianとし、payloadの整合性検証にはCRC-32/ISO-HDLCを使用する。

| Offset | Size | Field |
| ---: | ---: | --- |
| 0 | 4 | Magic `PTCH` |
| 4 | 1 | Protocol version `1` |
| 5 | 1 | Message type |
| 6 | 2 | Header size `20` |
| 8 | 4 | Request ID |
| 12 | 4 | Payload length |
| 16 | 4 | Payload CRC-32/ISO-HDLC |

UART固有のメッセージ型と再送規則はTask 3の契約と一致させる。
Task 1ではメッセージ型の数値割り当てや再送回数を追加で定義しない。

XIAOは起動後に`HELLO`を送信する。
Seed3は`HELLO`を受信した後、対応するプロトコルバージョン、Graph IR形式、対応ノード、現在のグラフCRC、保存世代を同期する。
接続後は100 ms間隔でHeartbeatを交換し、500 ms受信できなければ通信断と判定する。

## Seed3の状態とLED

Seed3は次の状態を内部で区別する。

- `BOOTING`
- `RUNNING_CONNECTED`
- `RUNNING_XIAO_OFFLINE`
- `NO_VALID_GRAPH`
- `GRAPH_ERROR`
- `PROTOCOL_ERROR`
- `STORAGE_ERROR`

LED表示は次のとおりとする。

| 状態・条件 | LED表示 |
| --- | --- |
| `BOOTING` | 1Hz点滅 |
| `RUNNING_CONNECTED` | 接続中を点灯 |
| `RUNNING_XIAO_OFFLINE` | 2短点滅/2秒 |
| `GRAPH_ERROR` | 3短点滅/2秒 |
| `NO_VALID_GRAPH` | 5短点滅/2秒 |
| `STORAGE_ERROR` | 6短点滅/2秒 |

`PROTOCOL_ERROR`は通信エラーを状態とStatus応答へ記録する。
`PROTOCOL_ERROR`固有の点滅パターンはこの契約では追加しない。

## XIAOオフライン時の動作

実行中にXIAOとの通信が切れた場合、Seed3は現在のactive graphをrebootまで再生する。
このruntime disconnectではQSPI committed/installed graphを読み直さず、active graphを切り替えない。

XIAOが不在のままbootした場合、Seed3はQSPIから最新の有効なcommitted/installed graphだけを復元してactive graphにする。
復元対象が存在しない、またはcommitted/installed graphの検証に失敗した場合はactive graphを作らず、無音で待機して`NO_VALID_GRAPH`を示す。

XIAO不在時は、Graph IRの`offline_safe` bitが立ったポットバインディングだけをSeed3内でローカルに適用する。
MIDIはローカル適用せず、hardware THRUだけを維持する。

XIAOから`HELLO`を受信した後、Seed3は現在のポットスナップショットを一度XIAOへ送る。
その後のポットイベントとMIDIイベントはXIAOへ転送し、Ruby側の制御へ戻す。
通信断中に発生したMIDIイベントを再送して状態を再構成する処理は行わない。

## QSPI永続化

Graph IRの保存領域はQSPIのoffset `0x7a0000`/`0x7b0000`に置く。
各領域は64KiBとし、二世代交互書き込みで保存する。
保存対象は`PGRF` Graph IRであり、`RITE0400` bytecodeではない。

active graphの評価成功だけではQSPIへ保存しない。
明示的な`install!`または保存操作が要求されたときだけ、評価済みのactive graphを非アクティブ世代へ書き込み、QSPI committed/installed graphにする。
書き込み、読み戻し、長さ、CRCのいずれかに失敗した場合は、直前の有効世代を維持する。

offline boot時は二世代を検証し、より新しい有効なQSPI committed/installed graphだけをactive graphへ復元する。
有効なcommitted/installed graphがない場合は`NO_VALID_GRAPH`、QSPIの入出力または保存処理に失敗した場合は`STORAGE_ERROR`とする。

## 受入条件と測定方法

### 音声処理

音声処理は48kHz stereo、32-frame blockを基準とする。
初期グラフをSeed3へ適用し、30分間連続運転してcallback overrun counterの増分を測定する。
callback overrunの許容値は0とする。

グラフ切替を既知の非ゼロ出力グラフ間で実施し、切替前後の音声をブロック単位で記録する。
32-frame全体が無音となるブロックを数え、グラフ切替時の無音ブロックの許容値は0とする。

左右チャンネルを同じデジタル出力バッファから記録し、対応するサンプルを比較する。
左右同一の許容誤差は0サンプル差とする。

### 接続時の制御反映

5ms以下の目標は、`RUNNING_CONNECTED`状態におけるPOT、MIDI、parameter controlの伝播だけに適用する。
POTイベントは、Seed3が物理POTの変化を検出した時刻から、結果の制御が反映された最初の音声ブロックまでを測定する。
POTイベントの測定には、Seed3からXIAOへ送り、XIAOからSeed3へ戻す伝播を含める。
MIDIイベントは、Seed3が完全なMIDIメッセージを検出した時刻から、そのMIDIイベントの影響が反映された最初の音声ブロックまでを測定する。
MIDIイベントの測定にも、Seed3からXIAOへ送り、XIAOからSeed3へ戻す伝播を含める。
直接の`PARAM_SET`は、Seed3がそのフレームを受信した時刻から、影響が反映された最初の音声ブロックまでを測定する。
POT、MIDI、parameter controlそれぞれの制御反映は5ms以下を目標とし、測定結果は最大値とイベント種別ごとの件数を記録する。
5msを超えたイベントは目標未達として扱い、平均値で相殺しない。

Graph IRの全転送、検証、active graphへの切替、`install!`によるQSPI committed/installed graphの作成は、5msの制御反映目標とは別の受入確認とする。
XIAOオフライン時にMIDIをSeed3がローカル適用しないことも別の受入確認とし、5msのconnected-state目標へ含めない。

### 契約確認

- 指定したXIAOとSeed3のUART配線、3.3V CMOS、1,000,000 baud、8 data bits、no parity、1 stop bitを確認する。
- Seed3のA0..A3、D14/USART1_RX、D0/PB12、D29/D30、pin18/19の接続先を回路図と実機で確認する。
- `PTCH`、20バイトlittle-endianヘッダー、CRC-32/ISO-HDLCをUART実装が使用することをホストテストで確認する。
- Graph IRの`PGRF`識別子、最大32ノード、最大32 KiB、`offline_safe` binding、Seed3側の検証とブロック境界切替を確認する。
- 7状態とLED表示、XIAOオフライン時の保存グラフ再生、ポットの限定的なローカル適用、MIDIのhardware THRU維持を確認する。
- QSPIの二世代交互書き込み、`0x7a0000`/`0x7b0000`、各64KiB、`PGRF`保存を確認する。

## 参照資料

- Obsidian vaultのarchitecture note「XIAO RP2040とSeed3の分離アーキテクチャ」（確認済み設計の出典）
- [Basic Oscillator v4設計](../../modules/basic-oscillator-v4.md)
- [Seed3 Live Ruby Firmwareの履歴](../../modules/seed3-live-ruby-firmware.md)
- [旧Seed3 Live Ruby Firmware設計](2026-08-08-seed3-live-ruby-firmware-design.md)
