# Seed3 Native Firmware Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seed3からRuby実行系とQSPI XIPファームウェア経路を削除し、XIAOから受信したGraph IRをネイティブDaisyファームウェアで実行する。

**Architecture:** XIAO RP2040がPicoRuby/R2P2上でRuby DSLを実行し、Graph IRをSeed3へUART転送する。Seed3はGraph IRを検証してネイティブDSPへ適用し、音声、POT、TRS MIDI、状態LEDを担当する。Seed3のファームウェアは内蔵Flashを第一候補とし、QSPIは`install!`で確定したGraph IRの二世代永続化だけに使用する。

**Tech Stack:** C++17、C11、GNU Arm Embedded Toolchain、GNU Make、libDaisy、DaisySP、STM32内蔵Flash DFU、QSPIHandle、ホストC++テスト、XIAO側PicoRuby/R2P2。

**Spec:** `docs/superpowers/specs/2026-08-18-seed3-native-firmware-design.md`

## Global Constraints

- 現在の`feature/seed3-firmware-design` worktreeで作業し、新しいworktreeを重ねない。
- `firmware/`、`firmware-xiao/`、`lib/pico-sdk`、XIAO側PicoRuby/R2P2をSeed3のRuby削除のために変更しない。
- `DspCommand`、`SpscCommandQueue`、`DspState`、`DspEngine`、Graph IR、UART link、POT、TRS MIDI、状態LEDを維持する。
- Seed3のビルド依存と実行経路からmruby/c、PicoRuby、RITE bytecode、Rubyヒープ、`ControlTransaction`を除去する。
- Seed3のファームウェア本体は`BOOT_NONE`、`STM32H750IB_flash.lds`、内蔵Flash`0x08000000`を第一候補とする。
- QSPIのGraph保存領域はSlot A=`0x7a0000`、Slot B=`0x7b0000`、各64 KiB、Graph IR最大32 KiBを維持する。
- QSPIは音声コールバック、POT変化、MIDI受信、ライブGraph適用では書き込まない。
- QSPIへの保存は明示的な`install!`の成功時だけ行い、保存失敗時は直前の有効Graphを維持する。
- 将来のサンプル音声・ウェーブテーブル領域はGraph保存領域と分離し、今回の実装には含めない。
- 音声コールバックでは動的メモリ確保、QSPIアクセス、UART入出力、ログ出力を行わない。
- 各Taskはテストと差分を確認してから次へ進み、コミットは対象ファイルを明示して行う。

## File Map

### Graph保存

- `firmware-seed3/src/storage/graph_storage_device.h`：Graph保存用の物理デバイス抽象とスロット定数。
- `firmware-seed3/src/storage/graph_store.*`：Graph IR二世代保存、CRC、世代選択、読み戻し検証。
- `firmware-seed3/src/storage/graph_boot.*`：起動時の最新Graph検証と前世代フォールバック。
- `firmware-seed3/src/platform/qspi_graph_storage_device.*`：QSPIのGraph保存領域制限。

### Seed3実行経路

- `firmware-seed3/src/link/*`：XIAOとのHELLO、Heartbeat、Graph転送、イベント転送。
- `firmware-seed3/src/audio/*`：GraphからネイティブDSPへの適用と音声コールバック。
- `firmware-seed3/src/input/*`：POT、MIDI、XIAOへのイベント通知。
- `firmware-seed3/src/status/*`：XIAO接続状態とGraph状態のLED表示。
- `firmware-seed3/src/main.cpp`：ネイティブアプリケーションの初期化とメインループ。
- `firmware-seed3/Makefile`、`.mise.toml`：内蔵Flash向けの標準Daisyビルド入口。

### 削除する経路

- `firmware-seed3/src/runtime/mrubyc_runtime.*`
- `firmware-seed3/src/runtime/control_transaction.*`
- `firmware-seed3/src/storage/bytecode_store.*`
- `firmware-seed3/src/storage/bytecode_boot.*`
- `firmware-seed3/src/storage/crc32.*`
- `firmware-seed3/src/platform/qspi_bytecode_device.*`
- `firmware-seed3/src/platform/qspi_writer_ram.*`
- `firmware-seed3/src/protocol/*`、Seed3側USB行REPL/bytecode制御経路
- `firmware-seed3/picoruby/mrbgems/partch-seed3/*`、Seed3デバイス用mruby/c設定
  - ホストコンパイラ設定`firmware-seed3/picoruby/femtoruby-seed3.rb`は維持する。

## Tasks

### Task 1: Graph保存抽象化からbytecode命名を除去する

**Files:**

- Create: `firmware-seed3/src/storage/graph_storage_device.h`
- Modify: `firmware-seed3/src/storage/graph_store.h`, `firmware-seed3/src/storage/graph_store.cpp`
- Modify: `firmware-seed3/src/storage/graph_boot.h`, `firmware-seed3/src/storage/graph_boot.cpp`
- Create: `firmware-seed3/src/platform/qspi_graph_storage_device.h`, `firmware-seed3/src/platform/qspi_graph_storage_device.cpp`
- Modify: `firmware-seed3/tests/graph_store_test.cpp`, `firmware-seed3/tests/graph_boot_test.cpp`, `firmware-seed3/tests/qspi_bytecode_device_test.cpp`
- Delete in Task 3: `firmware-seed3/src/storage/bytecode_store.h`, `firmware-seed3/src/storage/bytecode_store.cpp`, `firmware-seed3/src/platform/qspi_bytecode_device.h`, `firmware-seed3/src/platform/qspi_bytecode_device.cpp`

**Interfaces:**

- `GraphStorageDevice::capacity()`, `read(offset, destination, size)`, `write(offset, source, size)`, `erase(offset, size)`。
- `GraphStore`は`GraphStorageDevice&`を受け取り、`GraphSlotMetadata`と`GraphStoreStatus`を返す。
- `QspiGraphStorageDevice`は`0x7a0000..0x7affff`と`0x7b0000..0x7bffff`以外の操作を拒否する。

- [x] **Step 1: 新しいGraphストレージ名を参照する失敗テストへ変更する**

テストのFakeDeviceを`GraphStorageDevice`から継承させ、`kGraphSlot*`定数だけを使用する。既存の二世代、CRC、電源断相当、無効Graphの受入条件は変更しない。

- [x] **Step 2: 失敗を確認する**

Run: `make -C firmware-seed3/tests graph_store_test graph_boot_test`

Expected: `GraphStorageDevice`が存在しないためコンパイルに失敗する。

- [x] **Step 3: GraphStorageDeviceを実装する**

bytecode由来の定数、型、includeを新しいGraphストレージヘッダーへ移し、`GraphStore`とQSPIデバイスを新しい名前へ接続する。保存フォーマットの`PGST`、Graph IRの`PGRF`、二世代保存の動作は変更しない。

- [x] **Step 4: テストを通す**

Run: `make -C firmware-seed3/tests graph_store_test graph_boot_test`

Expected: PASS。

### Task 2: LinkSessionへGraph永続化の境界を追加する

**Files:**

- Modify: `firmware-seed3/src/link/link_session.h`, `firmware-seed3/src/link/link_session.cpp`
- Modify: `firmware-seed3/tests/link_session_test.cpp`
- Modify: `firmware-seed3/src/storage/graph_store.*`

**Interfaces:**

- `using GraphPersistCallback = bool (*)(void*, const uint8_t*, size_t, uint32_t)`。
- `set_graph_persist_callback(callback, context)`を追加する。
- `GraphMode::Install`の`GraphCommit`では、永続化成功後にGraph適用を行い、永続化失敗時はactive graphを変更しない。
- `GraphMode::Volatile`ではQSPI保存を行わず、既存どおりブロック境界でGraphを適用する。

- [x] **Step 1: 永続化失敗時にGraphを適用しないテストを書く**

`GraphCommit`を`Install`で送信し、永続化コールバックが`false`を返すケースを追加する。期待値は`GraphRejected`、active generation非変更、GraphReady callback未呼び出しとする。

- [x] **Step 2: Redを確認する**

Run: `make -C firmware-seed3/tests link_session_test`

Expected: 永続化コールバックAPIがないためコンパイルに失敗する。

- [x] **Step 3: コールバック境界を実装する**

`Install`だけを保存対象とし、`GraphCommit`内でCRCとGraph validationを通過した後、persist callback、GraphReady callback、metadata更新の順に実行する。保存結果が失敗した場合はGraphReadyを呼ばない。

- [x] **Step 4: テストを通す**

Run: `make -C firmware-seed3/tests link_session_test`

Expected: PASS。

### Task 3: Seed3からRubyと旧USB bytecode経路を削除する

**Files:**

- Modify: `firmware-seed3/src/main.cpp`
- Modify: `firmware-seed3/src/link/link_session.*`
- Modify: `firmware-seed3/src/status/status_indicator.*`
- Modify: `firmware-seed3/tests/Makefile`
- Delete after Green: `firmware-seed3/src/runtime/mrubyc_runtime.*`, `firmware-seed3/src/runtime/control_transaction.*`
- Delete after Green: `firmware-seed3/src/protocol/*`, `firmware-seed3/src/platform/usb_console.*`
- Delete after Green: `firmware-seed3/src/storage/bytecode_boot.*`, `firmware-seed3/src/platform/qspi_writer_ram.*`
- Delete after Green: `firmware-seed3/tests/mrubyc_runtime_policy_test.cpp`, `firmware-seed3/tests/control_transaction_test.cpp`, `firmware-seed3/tests/bytecode_boot_test.cpp`, `firmware-seed3/tests/qspi_writer_ram_test.cpp`

**Interfaces:**

- `main.cpp`はXIAO UARTの`LinkSession`を唯一のGraph制御面として使用する。
- 起動時のGraph復元は`GraphBoot`が担い、`GraphDefinition`をnative graph engineへ渡す。
- Seed3にはRuby VM、Rubyヒープ、RITE payload、USB行REPLを残さない。

- [x] **Step 1: Seed3の禁止依存を検出する失敗テストを書く**

`firmware-seed3/tests/check_native_firmware.sh`を追加し、Makefile、`src/`、リンカースクリプトにSeed3デバイス用の`mruby`、`mrubyc`、`RITE`、`bytecode`、`BOOT_QSPI`、`qspi_writer`が存在した場合に失敗するようにする。ホスト専用の`femtoruby-seed3.rb`は検査対象から除外する。Makefileには`APP_TYPE=BOOT_NONE`と`STM32H750IB_flash.lds`が必要であることも検査する。

- [x] **Step 2: Redを確認する**

Run: `sh firmware-seed3/tests/check_native_firmware.sh`

Expected: 現行のmruby/c、RITE、bytecode、BOOT_QSPI参照を検出してFAILする。

- [x] **Step 3: native mainへ置き換える**

USB ProtocolSession、MrubycRuntime、ControlTransaction、BytecodeBootをmainから除去する。GraphStoreとGraphBootをQspiGraphStorageDeviceへ接続し、Persisted Graphの保存をTask 2のcallbackから呼び出す。アプリケーションコードは内蔵Flashから実行するため、QSPI書き込み前後の音声停止、QSPI XIP用のReset_Handler準備、Qspi writer専用SRAM配置、QSPI上のコード実行を残さない。QSPI保存はメインループから行い、音声コールバックからは呼び出さない。

- [x] **Step 4: 旧Seed3 Rubyソースとテストを削除する**

Makefile、`.mise.toml`、Seed3デバイス用mruby/c gem、旧bytecodeテストを削除対象とし、XIAO側とホスト側のRubyコードは変更しない。ホストコンパイラに必要な`femtoruby-seed3.rb`だけは残す。

- [x] **Step 5: native依存ガードを通す**

Run: `sh firmware-seed3/tests/check_native_firmware.sh`

Expected: PASS。

### Task 4: 標準Daisy内蔵Flashビルドへ切り替える

**Files:**

- Modify: `firmware-seed3/Makefile`, `.mise.toml`
- Modify: `firmware-seed3/tests/check_qspi_map.sh`（旧ファイル名を維持した内蔵Flash用マップ検査）
- Delete after Green: `firmware-seed3/LinkerScripts/STM32H750IB_qspi_partch.lds`

**Interfaces:**

- `mise run seed3:build`はSeed3 mruby/c taskへ依存せず、libDaisy/DaisySPとnative Seed3だけをビルドする。
- `make -C firmware-seed3 program-dfu`は内蔵Flashの通常Daisyアプリを対象にする。
- `arm-none-eabi-size`の`FLASH`使用量が128 KiB以内であることをビルドゲートにする。

- [x] **Step 1: 内蔵Flash構成を要求するテストを追加する**

`check_native_firmware.sh`へ`APP_TYPE=BOOT_NONE`、`LDSCRIPT = $(SYSTEM_FILES_DIR)/STM32H750IB_flash.lds`相当の検査を追加し、QSPI linker scriptの参照を禁止する。`check_qspi_map.sh`は旧QSPI XIP検査を廃止し、内蔵Flashの`.isr_vector`、`.text`、`.data`ロードイメージと、非ゼロの`.sram_text`/`.qspiflash_*`出力を検査する。

- [x] **Step 2: Makefileとmise taskを変更する**

`APP_TYPE=BOOT_NONE`、`LDSCRIPT=STM32H750IB_flash.lds`へ切り替え、`MRUBYC_*`、`LIBS += -lmruby`、`seed3:mrubyc`依存を除去する。QSPI GraphストレージのためのlibDaisy QSPI初期化はアプリケーションデータとして維持する。

- [x] **Step 3: クリーンビルドする**

Run: `mise run seed3:build`、`sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`

Expected: Seed3 native binaryが生成され、mruby/cライブラリをリンクしない。

- [x] **Step 4: サイズゲートを通す**

Run: `arm-none-eabi-size firmware-seed3/build/partch-seed3.elf`

Expected: `FLASH`使用量が128 KiB以下。超過した場合は実装をQSPI XIPへ戻さず、`BOOT_SRAM`評価を別判断として停止する。

### Task 5: 回帰検証と実機Gate文書を更新する

**Files:**

- Modify: `firmware-seed3/tests/Makefile`
- Modify: `docs/modules/seed3-live-ruby-firmware.md`
- Modify: `CLAUDE.md`
- Modify: `docs/superpowers/specs/2026-08-18-seed3-native-firmware-design.md`

- [x] **Step 1: Ruby削除後のファームウェアテストを実行する**

Run: `mise run seed3:test`

Expected: Graph IR、GraphStore、GraphBoot、GraphEngine、LinkSession、POT、MIDI、状態LEDのテストがPASSし、削除済みRuby/bytecodeテストは実行されない。

実績: `mise run seed3:test` と `make -C firmware-seed3/tests test` がPASS。

- [x] **Step 2: XIAO側回帰テストを実行する**

Run: `mise run xiao:test`

Expected: PicoRuby/R2P2、Graph、Link、Partch public APIのテストがPASSする。

実績: `mise run xiao:test` が36 runs / 124 assertions、失敗なしでPASS。

- [x] **Step 3: 実機Gate手順を更新する**

内蔵Flash DFUで書き込むコマンド、`BOOT_NONE`の起動確認、XIAO接続前後のLED、Graph apply/install、電源再投入後のGraph復元を記録する。QSPIへのファームウェア書き込み手順は通常手順から削除し、将来の音声サンプル資産は未実装と明記する。

- [x] **Step 4: 最終検証を実行する**

Run: `git --no-pager diff --check`、`sh firmware-seed3/tests/check_native_firmware.sh`、`mise run seed3:test`、`mise run seed3:build`、`mise run xiao:test`

Expected: 全コマンドが成功し、Seed3のnative依存ガードと内蔵FlashサイズゲートがPASSする。

実績: `check_native_firmware.sh`、`check_qspi_map.sh`、`git diff --check`、Seed3/XIAO/ホストテストがPASS。内蔵Flash使用量は107576 B / 128 KiB (82.07%)。

## Review Checkpoints

- Task 1完了時：Graph保存フォーマットとスロット配置が変わっていないことを確認する。
- Task 2完了時：Volatile applyがQSPIへ書き込まず、Installだけが保存することを確認する。
- Task 3完了時：Seed3側にRuby、RITE、bytecode、旧USB制御経路が残っていないことを確認する。
- Task 4完了時：内蔵Flashサイズを実測し、128 KiB超過時は`BOOT_SRAM`評価へ進むか判断する。
- Task 5完了時：実機書き込みと音声・Graph復元の結果を人間確認してから完了扱いにする。
