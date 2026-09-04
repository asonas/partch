# Seed3 firmware history and current DSP firmware

## 目的

Daisy Seed3向けPoCの最初の実装として、既存のRP2040 `firmware/`を変更せず、Seed3ネイティブの48kHzステレオ発音と後続Taskのビルド入口を提供する。

## Basic Oscillator v5.1 firmwareの現行方針

この文書のTask 1からTask 9に記録されたQSPI XIP、Seed3上のmruby/c、USB CDC bytecode制御は、旧Live Ruby PoCの調査記録として保持する。
現行実装は[Seed3ネイティブファームウェアへの移行設計](../superpowers/specs/2026-08-18-seed3-native-firmware-design.md)と[ネイティブ移行計画](../superpowers/plans/2026-08-18-seed3-native-firmware.md)に従う。

Seed3ではRuby VMを実行せず、XIAO RP2350上のPicoRuby/R2P2が生成したGraph IRをUARTで受信してネイティブDSPへ適用する。
ファームウェアは`BOOT_NONE`と内蔵Flashを第一候補とし、QSPIをファームウェア実行領域には使用しない。

QSPIは、明示的な`install!`が成功した最後のGraph IRを電源投入後に復元するための二世代保存領域に限定する。
サンプリング音声、ウェーブテーブル、インパルス応答などの大きな読み出し専用アセットを将来QSPIへ置くことは可能だが、QSPIは低レベルの外部フラッシュであり、今回の実装にサンプル再生機能やアセット管理機能は含めない。
Graph保存領域と将来の音声アセット領域は分離する。

公式資料:

- [libDaisy Daisy Bootloaderガイド](https://github.com/electro-smith/libDaisy/blob/master/doc/md/_a7_Getting-Started-Daisy-Bootloader.md)
- [libDaisy QSPIHandle](https://electro-smith.github.io/libDaisy/classdaisy_1_1_q_s_p_i_handle.html)
- [libDaisy PersistentStorage](https://electro-smith.github.io/libDaisy/_persistent_storage_8h_source.html)
- [libDaisy WavPlayer](https://electro-smith.github.io/libDaisy/classdaisy_1_1_wav_player.html)

## 依存関係

- `lib/libDaisy`: `3bd68f206ef91c8052503f1e363b7e08438c44f5`
- `lib/DaisySP`: `599511b740f8f3a9b8db72a0642aa45b8a23c3a3`

依存は`.gitmodules`のサブモジュールとして固定する。

## ビルドと書き込み

```bash
mise run seed3:build
sh firmware-seed3/tests/check_native_firmware.sh
sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map
mise run seed3:flash
```

ビルド成果物は`firmware-seed3/build/partch-seed3.bin`とする。
`seed3:flash`は`BOOT_NONE`の通常DaisyアプリをSTM32内蔵Flashへ書き込む。
`seed3:bootloader`はブートローダー復旧時だけ使用し、通常のアプリ更新では実行しない。

## 現行Seed3ネイティブ経路

Seed3はRuby VMやUSB CDC行REPLを実行しない。
XIAO RP2350のPicoRuby/R2P2が生成したGraph IRをUSART3経由で受信し、Seed3のネイティブDSPへ適用する。
Graphの`Volatile`適用はQSPIへ書き込まず、明示的な`Install`だけがQSPIの二世代Graph保存を更新する。

ファームウェアは標準の`APP_TYPE=BOOT_NONE`と`STM32H750IB_flash.lds`を使い、実行コードをSTM32内蔵Flashへ配置する。
QSPIはファームウェア実行領域ではなく、現時点ではGraph IRの永続化領域である。
将来のサンプリング音声、ウェーブテーブル、インパルス応答は別アセット機能として設計し、今回の実装には含めない。

Seed3の内蔵Flash使用量は、現在のビルドで`107576 B / 128 KiB (82.07%)`である。
`.sram_text`やQSPI上のコード配置は使用せず、マップ検査で非ゼロの旧実行領域がないことを確認する。

### 現行構成の実機Gate

現行ファームウェアの接続契約は次のとおりである。

| Seed3 | XIAO / 回路 | 役割 |
| --- | --- | --- |
| D2 / USART3 TX | D7 / GP1 RX | Graph・制御リンク |
| D1 / USART3 RX | D6 / GP0 TX | Graph・制御リンク |
| D0 / PB12 | STATUS_LED | 状態LED（電流制限抵抗を介して駆動） |
| A0..A3 | POT1..POT4 | 4系統のポテンショメータ入力 |
| D14 / USART1 RX | MIDI IN回路 | TRS Type A MIDI入力、31250 baud |
| pin 18 / pin 19 | AUDIO OUT L / R | ステレオ音声出力 |

実機確認は次の順序で行う。

1. Seed3をSTM32 ROM DFUへ入れ、`dfu-util -l`に`[0483:df11] alt=0 @Internal Flash /0x08000000/16*128Kg`が出ることを確認する。`@Flash /0x90000000...`だけが出る状態は旧Daisy BootloaderのQSPIアプリ経路なので、現行の通常書き込み状態ではない。
2. `mise run seed3:flash`を実行する。現行の`BOOT_NONE`では`0x08000000`へ内蔵Flashを書き込むため、QSPIアドレスを指定した`dfu-util`コマンドは使用しない。
3. XIAOを未接続のままSeed3を起動し、D0の状態LEDを確認する。Bootingは1Hz点滅、Graphが保存済みでXIAOが不在なら2短点滅/2秒、保存Graphがなければ5短点滅/2秒、QSPIエラーなら6短点滅/2秒である。
4. D1/D2を交差接続し、XIAOとSeed3のDGNDを共有して両方をリセットする。HELLO/Heartbeatが成立すると状態LEDは点灯したままになる。XIAOからGraphをVolatile適用し、音声が切れずに切り替わることを確認する。
5. Graphを`Install`してからSeed3を再起動する。XIAOを一時的に外した状態でも、QSPIから最後に成功したGraphが復元され、音声が継続することを確認する。再接続後は状態LEDが点灯へ戻る。
6. pin 18/19をAudio Out L/R、pin 20をAGNDへ接続し、MIDI TRSは入力回路へ接続する。MIDI THRUは回路側の経路を使い、Seed3のTXやファームウェアを経由させない。

## 旧構成の記録: USB CDCライブプロトコル

以下はTask 1からTask 9で調査した旧Live Ruby PoCの記録であり、現行のSeed3実行経路では使用しない。
旧構成ではSeed3の通常起動中にUSB CDCで20バイトヘッダーのバイナリフレームを受信していた。
payloadはlittle-endianのCRC-32/ISO-HDLCで検証し、最大32 KiBとする。
`LoadVolatile`はmruby/cでシャドー評価してからDSPコマンドを一括commitし、`Ping`、`Status`、`Install`、`Reboot`を個別に処理する。

`Reboot`は成功応答をUSBへ渡した後、送信状態がidleになったメインループで`System::ResetToBootloader(System::DAISY)`を実行する。
応答の書き込みに失敗した場合やUSB切断を検出した場合は、リセットを取り消して音声処理を継続する。

ホストからは次のように要求できる。

```bash
tools/partch-seed3/bin/partch-seed3 run PATCH.rb --device /dev/cu.usbmodem...
tools/partch-seed3/bin/partch-seed3 status --device /dev/cu.usbmodem...
tools/partch-seed3/bin/partch-seed3 reboot --device /dev/cu.usbmodem...
```

## ツールチェーン

| 項目 | 内容 |
| --- | --- |
| GNU Arm Embedded Toolchain | Arm GNU Toolchain 15.2.Rel1、`arm-none-eabi-gcc` 15.2.1、`arm-none-eabi-objcopy` 2.45.1.20251203 |
| `dfu-util` | 0.11 |
| `mise` | 2026.8.2 macos-arm64 (2026-08-05) |
| GNU Make | 3.81 |
| CMake | 4.4.2（miseが解決・インストール） |

## 発音仕様

- サンプルレート: 48kHz
- ブロックサイズ: 32
- 波形: サイン波
- 周波数: 440Hz
- 出力: 左右チャンネルへ同一信号
- 振幅: 0.2

## 配線

| Seed3基板端子 | 3.5mm TRS | 接続先 |
| --- | --- | --- |
| pin 18 AUDIO OUT L | Tip | オーディオインターフェース Line Input L |
| pin 19 AUDIO OUT R | Ring | オーディオインターフェース Line Input R |
| pin 20 AGND | Sleeve | オーディオインターフェースのsignal ground/shield |

TRS Sleeveの音声信号リターンはpin 20 AGNDへ接続し、pin 40 DGNDへ直接戻さない。
ただし、デジタルとアナログの基準電位を共有するため、Seed3 pin 40 DGNDとpin 20 AGNDはSeed3近傍の外部配線で接続する。

## 録音・測定方法

Seed3へ`mise run seed3:flash`で書き込み後、Audio LとAudio Rをオーディオインターフェースへ接続して10秒録音と測定を実施した。測定結果は440Hz ±1Hz以内（具体的な小数値は未記録）で、発音中の途切れ・ドロップアウトはなく、Audio L/Rの左右差もなかった。3.5mmジャックからスピーカーへ連続出力した。ビルド時のメモリ使用量はFLASH 76760 B / 128 KB（58.56%）である。

## Gate 1

`mise run seed3:flash`は、修正後の`-d 0483:df11`で`File downloaded successfully`まで到達した。`leave`後の`get_status`は終了コード2になったが、DFUデバイスは通常起動へ移行した。

人間確認結果:

- 10秒録音を実施し、発音中に音が途切れなかった。
- 録音周波数は440Hz ±1Hz以内（具体的な小数値は未記録）。
- Audio L/Rに左右差がなかった。
- 3.5mmジャックからスピーカーへ連続出力できた。

Gate 1は承認済み。録音ファイルの保存場所は実機確認者のローカル記録を参照する。

## Gate 2

`PARTCH_SEED3_SELF_TEST`をビルド時だけ有効にしたファームウェアを書き込み、起動時から5秒後までの遷移を確認した。DFU転送は`File downloaded successfully`まで到達し、`leave`後の`get_status`は終了コード74になったが、Seed3は通常起動へ移行した。

人間確認結果:

- 起動時から440Hzサイン波が出力された。
- 5秒後に880Hzノコギリ波へ遷移した。
- 遷移時に無音、クリック、途切れがなかった。
- Audio L/Rの出力が同じだった。

Gate 2は承認済み。

## Gate 3

### QSPI XIPビルド

アプリケーションはDaisy Bootloaderの予約領域を避け、QSPIの`0x90040000..0x9079FFFF`へリンクする。
カスタムリンカースクリプトのQSPI領域は次のとおりである。

```ld
QSPIFLASH (rx) : ORIGIN = 0x90040000, LENGTH = 0x760000
```

`mise run seed3:build`、`sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`、`make -C firmware-seed3/tests test`を実行した。
ビルドとマップ検査は成功し、ファームウェアテストとホストテストもすべて成功した。
今回のQSPIアプリケーションのサイズは186136バイトで、SHA-256は次のとおりである。

```text
c6a76f5376391b51b0ec386704c1cc0edbd754a796cd0b775aa16250bc5c5696  firmware-seed3/build/partch-seed3.bin
```

### Cortex-M7キャッシュ同期

最初のQSPIアプリケーションは無音だった。
`System::Init()`後にQSPI上の`AudioCallback`をSRAMへコピーしていたが、Cortex-M7のD-cacheとI-cacheを同期していなかったため、コピーした命令が命令フェッチ側から見えない可能性があった。
`CopySramText()`で32バイト境界へ範囲をそろえ、D-cacheのclean/invalidate、I-cacheのinvalidate、DSB/ISBを実行するよう修正した。
修正版を書き込んだ後、音声出力が復旧した。

### 実機書き込みと復旧

使用した固定Daisy Bootloaderは`lib/libDaisy/core/dsy_bootloader_v6_4-intdfu-2000ms.bin`で、SHA-256は次のとおりである。

```text
76296b6bd625e5e5dbeba2431619a0ed90ae2c0a3a99258df00a64a0b8b9ec35  lib/libDaisy/core/dsy_bootloader_v6_4-intdfu-2000ms.bin
```

STM32 ROM DFUでは、BOOTを押したままリセットして次のデバイスを確認した。

```text
[0483:df11] alt=0 @Internal Flash /0x08000000/16*128Kg
[0483:df11] alt=1 @Option Bytes /0x5200201C/01*128 e
```

`mise run seed3:bootloader`でDaisy Bootloaderを`0x08000000`へ書き込み、`File downloaded successfully`を確認した。
`leave`後の`get_status`終了コード74は、再起動によるUSB切断時に発生する既知の挙動として扱った。

Daisy BootloaderではBOOTを離してリセットし、次のQSPI DFU領域を確認した。

```text
[0483:df11] alt=0 @Flash /0x90000000/64*4Kg/0x90040000/60*64Kg/0x90400000/60*64Kg
```

次のコマンドでQSPIアプリケーションを書き込んだ。

```bash
dfu-util -d 0483:df11 -a 0 -s 0x90040000:leave \
  -D firmware-seed3/build/partch-seed3.bin
```

アプリケーションの`File downloaded successfully`を確認し、Seed3から音が出ることを確認した。

復旧試験では5バイトの一時的な無効イメージを`0x90040000`へ書き込み、アプリケーションを破損させた。
その後、同じDaisy Bootloader経路で正常版77240バイトを書き戻し、`File downloaded successfully`と音声復旧を確認した。
最後にBOOTを押したままリセットしてSTM32 ROM DFUへ入り、`mise run seed3:bootloader`を再実行してDaisy Bootloaderを書き直した。

Gate 3は承認済み。

## USBプロトコル実装状況

USB CDCのFrameDecoderとProtocolSessionを追加した。
ホスト側はC++デバイス実装と同じ20バイトヘッダー、little-endianフィールド、CRC-32/ISO-HDLCを使用する。

次の異常系をホストテストで確認している。

- ヘッダー・payloadの分割受信、複数フレーム、CRC不一致、バージョン不一致、payload上限超過、切断復帰
- `LoadVolatile`のシャドー評価成功後だけのcommit
- `Reboot`のACK送信後リセット、ACK送信失敗時の無リセット、USB切断時の保留解除
- Ruby側の部分read/write、request ID不一致、timeout、disconnect、Rebootフレーム

ホストCLIには`run`、`watch`、`status`、`reboot`を追加した。
`reboot`は成功応答を受けてからUSBを閉じ、Daisy Bootloaderへの実機遷移を確認済みである。
Ruby 4での実機実行時に`File.open("r+b", binmode: true)`が`binmode specified twice`で失敗したため、`binmode`の二重指定を除去し、回帰テストを追加した。

実機では、最新バイナリ186136 bytesをQSPIの`0x90040000`へ書き込んだ後、
`partch-seed3 reboot --device /dev/cu.usbmodem376C338034331`を実行した。
`reboot acknowledged; waiting for Daisy Bootloader`を受信し、DFU監視で
`@Flash /0x90000000...`のQSPI DFUを検出した。

Statusの実機取得結果は次のとおりである。

```text
protocol_version=1 active_bytecode_crc=00000000 installed_generation=0 callback_overrun_count=0 last_error=0 free_vm_memory=258624
```

`installed_generation`はTask 7の二世代ストア実装まで、`callback_overrun_count`は音声期限計測の追加まで`0`を返す。
`LoadVolatile`が失敗した場合は、結果コードの後に`error_class: error_message`形式のUTF-8 detailを付加する。
detailを含むResponse payloadは256バイト以内に切り詰める。

## ホストREPLと正本ソース

`partch-seed3 repl PATCH.rb --device /dev/cu.usbmodem...`を追加した。
REPLは新しい入力に`partch> `、mruby/cコンパイラが未完了と判定した入力に`... `を表示する。

入力は既存の正本ソースへ一度だけ追加した候補としてコンパイルする。
コンパイル、`LoadVolatile`、デバイス評価のすべてが成功した場合だけ、正本と同じディレクトリに作った一時ファイルを`rename`して置き換える。
コンパイルエラー、デバイス評価エラー、転送タイムアウト、空入力では正本を変更しない。
デバイスエラーは`evaluation_error`などのResponse status名を含めて表示する。

次のホストテストを実行済みである。

```text
30 runs, 86 assertions, 0 failures, 0 errors, 0 skips
```

`SourceHistory`と関連するデバイス側テストは、正本をホストへ移行したため削除した。
`watch`はファイル変更を2回連続で観測したときだけ1回送信し、送信後に基準署名を更新する。
変更がない間に同じバイトコードを繰り返し送信しない。

最終ビルドを実機へ書き込み、次の自動・通信確認を実施した。

- 有効なOscプログラムを10回連続評価しても`free_vm_memory=258624`を維持した。
- `Partch.output(nil)`は`ArgumentError: Partch.output accepts an Osc instance`を返し、直前の`active_bytecode_crc=5ceb1286`を維持した。
- `watch`は起動時に`5ceb1286`を1回、440Hzサイン波から880Hz鋸波へ変更した時に`af2bcddc`を1回だけ送信し、その後5秒間の再送はなかった。

mruby/c実機評価では、リンク済みCライブラリとC++ヘッダーの`mrbc_tcb`レイアウトを`NDEBUG`で一致させた。
また、`Osc#initialize`が`Object#new`のreceiverを保持するように修正した。
評価後はTCB本体も解放し、連続評価でVMメモリが減少しないことを確認した。

Gate 4/5のうち、最新ビルドでの音声測定、コンパイルエラー時の発音維持、USBを10秒切断した状態の発音維持、再接続、REPLの実機確認、100回更新時のオーバーランと無音区間は未実施である。

## 2026-08-11 作業引き継ぎ

### 現在地

- Worktreeは`feature/seed3-firmware-design`である。
- Task 6のホスト`run`、`watch`、`repl`とUSB CDCライブ評価まで実装済みである。
- `install`、二世代QSPIストア、起動時フォールバックは未実装で、次回はTask 7の失敗テストから再開する。
- 今回の作業ではコミットを作成していない。

### 最終ビルド

```text
firmware-seed3/build/partch-seed3.bin
size: 186136 bytes
sha256: c6a76f5376391b51b0ec386704c1cc0edbd754a796cd0b775aa16250bc5c5696
QSPI load address: 0x90040000
```

最終ビルドはSeed3へ書き込み済みである。
`status`の初期値は`active_bytecode_crc=00000000`、`installed_generation=0`、
`callback_overrun_count=0`、`free_vm_memory=258624`だった。

### 今回の修正と確認

- mruby/cが`NDEBUG`でビルドされることに合わせ、ファームウェア側C++の`mrbc_tcb`レイアウトを一致させた。
- `mrbc_vm_run`を完了ステータスまで呼び出し、例外のクラスとメッセージをResponse detailへ返すようにした。
- `Osc#initialize`で`Object#new`のreceiverを保持するようにし、`Partch.output`の型検証を修正した。
- 評価終了後にTCB本体を解放し、有効な評価を10回繰り返しても`free_vm_memory=258624`が維持されることを確認した。
- 無効な`Partch.output(nil)`は`ArgumentError: Partch.output accepts an Osc instance`となり、既存のactive CRCを変更しなかった。
- `watch`は起動時に1回、ファイル変更後に1回だけ送信し、変更後5秒間の重複送信がないことを実機で確認した。

### 次回の順序

1. 最新ビルドで440Hzサイン波、880Hz鋸波、エラー後の発音維持、USB切断・再接続、REPL、100回更新の人間Gateを確認する。
2. `firmware-seed3/src/storage`のCRC・二相保存テストを先に追加する。
3. インメモリデバイスでRedを確認してから`BytecodeStore`を実装する。
4. QSPI実機書き込み経路とSRAM保守モードを実装し、リンカーマップ検査を追加する。

Task 7の実装では、QSPI上で実行中のコードや割り込みから消去・書き込みを行わないことを最優先にする。

## 2026-08-12 Task 7とTask 8の実装状態

Task 7の二世代バイトコード保存とTask 8のホスト`install`、起動時フォールバックを実装した。
この時点ではコミットを作成していない。

### 自動検証

次のコマンドが成功している。

```text
mise run seed3:host-test
34 runs, 108 assertions, 0 failures, 0 errors, 0 skips

mise run seed3:test
ファームウェア側テスト全件 PASS

mise run seed3:build
成功

sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map
map check: PASS
```

最新ビルドは次のとおりである。

```text
firmware-seed3/build/partch-seed3.bin
size: 193896 bytes
sha256: 97bee9937ce4d5010fccce0dfe503291e10950c3afd5fb51f110ac5db95d3dec
QSPI load address: 0x90040000
```

ビルド時のQSPI使用量は193896 bytes / 7552 KiBである。
実機で確認したDaisy BootloaderのDFUマップは`0x907C0000`を終端とするため、QSPIアプリケーション領域の終端は`0x907A0000`未満に収めている。

### QSPI保存

`BytecodeStore`は、Slot A（`0x7A0000`）とSlot B（`0x7B0000`）を使用する。
各スロットは64 KiBで、preparedヘッダー、payload、読み戻し検証、committed状態の順に書き込む。
保存中に消去、ヘッダー、payload、commit状態のいずれかが中断しても、旧committed世代を保持する。
CRC不一致、RITE 0400以外、読み出し失敗の世代は起動候補から除外する。

`QspiBytecodeDevice`は、二つの予約スロット内の完全な範囲だけをread、write、eraseへ渡す。
QSPI容量が8 MiB未満の場合は保存処理を無効にする。
確認したDFUセクターマップでは`0x907C0000`以降を読み書きできないため、8 MiBの末尾256 KiBは使用しない。
Seed3の`IS25LP064A`設定では8 MiB、`IS25LP080D`設定では1 MiBとして扱う。

### SRAM保守モード

保守処理は、オーディオブロック境界で出力を無効化し、DMAとSAIを停止してから開始する。
QSPI依存割り込みを無効化し、割り込みベクタをSRAMへ移し、キャッシュを停止した後にQSPIを間接モードへ切り替える。
QSPIHandle、HAL_QSPI、GPIO、NVIC、SysTick、MDMAの保守経路と`QspiBytecodeDevice`の仮想テーブルを`.sram_text`へ配置している。
ビルド後のシンボル検査では、これらの依存関数が内部実行RAM（`0x24000000`台）に配置されていることを確認する。

書き込み完了後はQSPIをメモリマップモードへ戻し、ベクタ、キャッシュ、割り込み、オーディオを復元する。
メモリマップモードまたはオーディオの復元に失敗した場合は、復旧処理を試みたうえでStorageErrorとして扱う。
`Install`の成功応答を送信した後、Seed3はDaisy Bootloaderへリセットする。

### 起動時フォールバック

起動時は世代の新しい順にpayloadを読み出し、mruby/cでシャドー評価する。
評価とDSPコマンドのcommitが成功した世代だけを採用する。
最新世代の評価に失敗した場合は直前世代を試す。
両世代を採用できない場合は出力を有効化せず、USBプロトコルを待機する。
`Status`の`last_error`には、保存領域不在、保存エラー、評価エラーのいずれかを返す。

### ホストinstall

`install`は、正本ソースをコンパイルして`LoadVolatile`を成功させた後、現在の世代を取得する。
利用者が確認するか`--yes`を指定した場合だけ、音声停止と再起動を伴う`Install`を送信する。
Install要求には、直前に成功したpayloadのCRC-32を4バイトlittle-endianで含める。
応答後にUSB CDCを閉じ、同じデバイスパスの再接続を待って`Status`を取得する。
再接続後のactive CRCが一致し、installed generationが更新されなければ成功としない。

使用例:

```bash
tools/partch-seed3/bin/partch-seed3 install PATCH.rb \
  --device /dev/cu.usbmodem... --yes
```

### 実機Gate 6の現在地

2026-08-14に、旧配置のバイナリをDaisy BootloaderのQSPI DFUへ書き込んだ。
`File downloaded successfully`と`Transitioning to dfuMANIFEST state`まで確認している。

```text
address: 0x90040000
size: 193896 bytes
sha256: 9769fa2caa9b2b7ffc63921d9da356325e45402834225c2662622426181c2858
```

書き込み後はDFUデバイスから離脱したが、エージェント側では`/dev/cu.usbmodem*`のUSB CDCデバイスを検出できていない。
ユーザー確認でも音声は出力されず、通常起動とStatus取得は確認できていない。
書き込み後の`dfu-util -l`でもデバイスは検出されなかった。

その後、STM32 ROM DFUから固定Daisy Bootloaderを内蔵Flashへ再書き込みした。
`File downloaded successfully`まで確認し、`get_status`の終了コード74は再起動によるUSB切断時に発生した。
復旧後はBootloaderの待機中にQSPI DFU一覧を再取得できている。

実機で確認したDFUマップでは`0x907e0000`以降が読み出せなかったため、旧配置が起動時にQSPI外を参照した可能性を調査した。
新しい配置でビルドしたバイナリはサイズ193896 bytes、SHA-256は`97bee9937ce4d5010fccce0dfe503291e10950c3afd5fb51f110ac5db95d3dec`である。
この修正版は自動検証済みで、同日QSPI DFUへ書き込んだ。
修正版でも`File downloaded successfully`と`Transitioning to dfuMANIFEST state`まで到達し、DFUからは離脱した。
こちらの環境では通常起動後のUSB CDCをまだ検出できていない。
有効な保存Slotがない起動は仕様上無音・USB待機となるため、次はUSB CDCの列挙と`Status`取得で起動完了を確認する。

次回は次の順序で確認する。

1. Bootloaderの待機中にBOOTを押して保持し、QSPI DFUが列挙されることを確認する。
2. Seed3が通常起動し、USB CDCが列挙されることを確認する。
3. 保存済みSlotがない場合の無音と`Status`の`last_error`を確認する。
4. `LoadVolatile`で440 Hzサイン波を評価する。
5. `install --yes`で保存して再起動し、Statusの世代とCRCを確認する。
6. 2回目のinstallでSlotを切り替え、前世代が保持されることを確認する。
7. 書き込み途中のリセット、最新Slot破損、両Slot無効化からの復旧を確認する。
8. install中だけ音声が停止し、通常のライブ更新とUSB切断では音声が停止しないことを確認する。
