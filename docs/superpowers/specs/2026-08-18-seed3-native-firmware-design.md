# Seed3ネイティブファームウェアへの移行設計

## 文書の位置づけ

この文書は、Seed3側からRuby実行系を取り除き、Daisyの標準的なファームウェア開発フローへ戻すための設計契約である。

XIAO RP2040はPicoRubyとR2P2を実行し、Rubyの定義をGraph IRへ変換してSeed3へ送信する。
Seed3はGraph IRを検証してネイティブDSPの実行計画へ変換し、音声、ポット、TRS MIDI入力、状態表示、Graph IRの永続化を担当する。

既存の`partch-seed3-xiao#9`には、旧Seed3 Ruby構成、QSPI XIP、XIAOの起動障害、DFU Uploadの調査が混在している。
この文書と対応Issueでは、現行設計に必要なSeed3のネイティブ化と通常のDaisyビルド経路だけを扱う。

## 変更理由

現行のSeed3 Makefileは`APP_TYPE=BOOT_QSPI`を指定し、Seed3へmruby/cをリンクしている。
実際のソースにも`MrubycRuntime`、RITE bytecode用の`BytecodeStore`、bytecode boot処理、QSPI XIP用のリンカースクリプトが残っている。

現行仕様ではRuby VMはXIAO側にだけ必要であり、Seed3がRubyソースやRITE bytecodeを解釈する必要はない。
この旧経路を残すと、Seed3のバイナリサイズ、QSPI XIP中の書き込み制約、Ruby実行時のメモリ管理が音声処理の実装へ持ち込まれる。

Seed3側のファームウェアは、Graph IRを受信してネイティブDSPを駆動する小さな実行ファームウェアへ戻す。

## 責務境界

### XIAO RP2040に残すもの

- PicoRubyとR2P2のUSB CDC REPL
- Ruby DSLによる音声グラフとエフェクターの定義
- Ruby DSLからGraph IRへの変換
- Graph IRのUART転送
- Seed3から受信したポットとMIDIイベントのRuby側への通知

### Seed3に残すもの

- Graph IRのフレーム受信、CRC検証、形式検証
- Graph IRから固定容量のネイティブDSP実行計画への変換
- 48 kHz、ステレオ、32-frame blockの音声処理
- POT1からPOT4のADC読み取り
- TRS Type A MIDI INの受信
- XIAOとのHELLO、Heartbeat、Graph同期
- 状態表示用LED
- active graphのQSPI永続化とboot時の復元

### Seed3から削除するもの

- Seed3上のmruby/c VM
- Seed3デバイス用のPicoRuby/mruby/c設定とmrbgem
- `RITE0400` bytecodeの検証、評価、保存、boot復元
- `MrubycRuntime`とbytecode評価用の制御トランザクション
- bytecode評価だけに使う`ControlTransaction`
- QSPI XIPアプリケーションの実行を前提にしたリンカー設定
- bytecode専用のQSPI writerと保守モード

XIAO側の`firmware-xiao/`、ホスト側の`tools/partch-seed3/`、共通のGraph IR実装は削除対象にしない。
ホスト側のRubyはGraph IRを生成するために必要であり、Seed3上のRuby VMとは別の責務である。
`firmware-seed3/picoruby/femtoruby-seed3.rb`も、ホスト側コンパイラの設定としてだけ使用するため残す。
この設定はSeed3のネイティブファームウェアにはリンクされない。

## Graph IRとQSPI永続化

Graph IRはXIAOとSeed3が共有する`PGRF`形式を使用する。
Seed3はGraph IRの検証に成功したときだけ、次の音声ブロック境界でactive graphを切り替える。
検証に失敗したGraph IRは現在のactive graphを変更しない。

QSPIはファームウェアの実行領域としては使用しない。
QSPIは、明示的な`install!`で確定したGraph IRを電源断後も復元するための保存領域として使用する。

保存領域は次の二世代構成を維持する。

| 項目 | 値 |
| --- | --- |
| Slot A | QSPI offset `0x7a0000` |
| Slot B | QSPI offset `0x7b0000` |
| Slot size | 64 KiB |
| Payload | `PGRF` Graph IR |
| 最大payload | 32 KiB |

保存処理は、非アクティブslotの消去、prepared headerの書き込み、Graph IRの書き込み、読み戻し検証、CRC検証、committed stateへの更新の順に行う。
保存に失敗した場合は直前の有効slotを維持する。

Seed3のアプリケーションコードと静的データは内蔵Flashまたは内蔵RAMから実行する。
そのため、QSPIへのGraph保存はメインループ側の`install!`から行い、旧QSPI XIP経路のような音声停止、割り込みベクタ移動、SRAM常駐writerを必要としない。
音声コールバックはQSPIへアクセスせず、Graph保存処理も音声コールバックから直接呼び出さない。

Graph保存の抽象化はbytecodeという名前に依存させない。
既存の`GraphStore`を中心に、デバイス抽象を`GraphStorageDevice`へ改名し、実機実装を`QspiGraphStorageDevice`として整理する。

### QSPIと音声アセットの境界

QSPI外部フラッシュは、将来サンプリング音声、ウェーブテーブル、インパルス応答などの大きな読み出し専用アセットを置く候補になり得る。
ただし、QSPIはアセット専用のファイルシステムではなく、libDaisyが提供する低レベルの外部フラッシュドライバである。
公式の`QSPIHandle`はメモリマップ読み出しと間接モードの消去・書き込みを提供し、公式の`WavPlayer`はディスク上のWAVをストリーミングするAPIとして説明されている。
したがって、将来QSPI上のサンプルを再生する場合は、サンプルの配置、フォーマット、読み出しバッファ、ストリーミング処理を別のアセット機能として設計する。

現行のSeed3実装では、サンプルアセットを導入しない。
QSPIは最後に`install!`が成功したGraph IRを電源投入後に復元するためだけに使用し、Graph保存領域と将来の音声アセット領域を混在させない。
Graph IR保存は`GraphStore`の二世代スロットに限定し、ポテンショメータの変化や音声コールバックからQSPIへ書き込まない。

参照する公式資料:

- [libDaisy QSPIHandle](https://electro-smith.github.io/libDaisy/classdaisy_1_1_q_s_p_i_handle.html)
- [libDaisy QSPIHandle::Config](https://electro-smith.github.io/libDaisy/structdaisy_1_1_q_s_p_i_handle_1_1_config.html)
- [libDaisy PersistentStorage](https://electro-smith.github.io/libDaisy/_persistent_storage_8h_source.html)
- [libDaisy WavPlayer](https://electro-smith.github.io/libDaisy/classdaisy_1_1_wav_player.html)

## Seed3のビルド方式

第一候補は`APP_TYPE=BOOT_NONE`とし、標準の`STM32H750IB_flash.lds`を使用する。
この構成ではアプリケーションをSTM32内蔵Flashの`0x08000000`へ配置し、通常のSTM32 DFU経路で書き込む。

内蔵Flashの容量は128 KiBであるため、Ruby実行系を削除した後のリンクサイズをゲートとして測定する。
アプリケーション、`.data`、例外ベクタを含むリンク結果が128 KiB以内に収まる場合だけ、`BOOT_NONE`を実機用の標準構成として採用する。

128 KiBを超えた場合は、同じIssue内で無理にQSPI XIPへ戻さない。
`BOOT_SRAM`を含むDaisy標準の代替配置を別の設計判断として評価し、内蔵Flash化の受入条件を未達のまま完了扱いにしない。

Seed3の通常ビルドから、Seed3用mruby/cライブラリ、`RITE`文字列、`BOOT_QSPI`、QSPIアプリケーション領域へのコード配置が消えていることをマップ検査で確認する。

## 実装境界

### 維持するソース

- `src/audio/`
- `src/graph/`
- `src/input/`
- `src/link/`
- `src/status/`
- Graph IRを扱う`src/storage/graph_store.*`
- Graph IRのboot復元を扱う`src/storage/graph_boot.*`
- QSPIの物理読み書きをGraph保存へ提供する最小デバイス層

### 置き換えるソース

- `src/runtime/mrubyc_runtime.*`を削除し、Graph検証とDSP準備の既存経路へ接続する
- `src/storage/bytecode_store.*`を削除し、`graph_store.*`の保存契約へ統一する
- `src/storage/bytecode_boot.*`を削除し、`graph_boot.*`の復元契約へ統一する
- `src/storage/crc32.*`を削除し、Graph保存で使用する`src/checksum/crc32.*`へ統一する
- `src/platform/qspi_bytecode_device.*`を`qspi_graph_storage_device.*`へ改名する
- `src/platform/qspi_writer_ram.*`と、QSPI XIP中の実行コードをSRAMへ移す保守層を削除する
- `src/main.cpp`のbytecode評価、bytecode boot、Ruby runtime初期化を除去する
- `firmware-seed3/Makefile`と`.mise.toml`からSeed3 mruby/cビルド依存を除去する

### 削除しないテスト

- Graph IRのencode、decode、validation
- GraphStoreの二世代保存、CRC、電源断相当、旧世代保持
- GraphBootの復元と無効slotの扱い
- GraphEngineの音声処理
- UART frame、HELLO、Heartbeat、再接続
- POT、MIDI、状態LED

### 削除または置き換えるテスト

- `mrubyc_runtime_policy_test`
- `control_transaction_test`
- `bytecode_store_test`
- `bytecode_boot_test`
- `qspi_writer_ram_test`
- `qspi_bytecode_device_test`
- RITE bytecodeを前提とするSeed3側のテスト

XIAOとホストのRubyテストは、Seed3のRuby削除とは独立して維持する。

## 段階的な実装

1. Seed3 Makefile、main、ストレージ層、テスト層のRuby依存を一覧化する。
2. GraphStoreとGraphBootをbytecode依存なしでビルドできる状態にする。
3. Seed3のmruby/c、RITE bytecode、旧bytecode保存経路を削除する。
4. `BOOT_NONE`と内蔵Flashリンカーへ切り替え、リンクサイズを測定する。
5. ホストテスト、Seed3ホストテスト、Seed3ビルド、マップ検査を実行する。
6. Seed3単体の起動とLEDを確認する。
7. XIAO接続、Graph apply、Graph install、電源再投入後のQSPI復元、音声出力を順に確認する。

## 受入条件

- Seed3のビルド依存にmruby/c、PicoRuby、RITE bytecodeが存在しない。
- Seed3の実行経路にRuby VM、Rubyヒープ、bytecode評価が存在しない。
- Graph IRの受信、検証、active graph切替が継続して動作する。
- Graph IRのinstallとboot復元がQSPIの二世代構成で動作する。
- `BOOT_NONE`のリンク結果が内蔵Flash 128 KiB以内である。
- `dfu-util`の内蔵Flash DFUから書き込み、Seed3が起動する。
- Seed3単体で状態LEDが動作する。
- XIAO接続時にGraphを適用して音声が出る。
- XIAOを外した再起動時に最後の有効GraphをQSPIから復元する。
- 既存のXIAO PicoRuby/R2P2とホストRubyコンパイラのテストが壊れていない。

## 参照

- `partch-seed3-xiao#9`：旧構成の実機調査とDFU調査の履歴
- [XIAO RP2040とSeed3のLive Ruby Bridge実装契約](2026-08-15-xiao-seed3-live-ruby-bridge.md)
- [旧Seed3 Live Ruby Firmware設計](2026-08-08-seed3-live-ruby-firmware-design.md)
- [libDaisy Daisy Bootloaderガイド](https://github.com/electro-smith/libDaisy/blob/master/doc/md/_a7_Getting-Started-Daisy-Bootloader.md)
