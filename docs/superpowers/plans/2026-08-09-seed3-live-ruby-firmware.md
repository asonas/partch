# Daisy Seed3 Host-Compiled Live Ruby Firmware Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ホスト上のRuby正本ソースをmruby/cバイトコードへコンパイルしてSeed3へライブ転送し、確定版だけを保守モードでQSPIへ二世代保存できるファームウェアPoCを作る。

**Architecture:** 内蔵FlashのDaisy BootloaderがQSPI XIPアプリケーションを起動する。
ホストクライアントは固定版`mrbc`で`RITE 0400`バイトコードを生成し、USB CDCフレームでSeed3へ送る。
Seed3はSDRAM上でバイトコードをmruby/c VMへロードし、検証済みDSPコマンドだけを固定長SPSCキューへ投入する。
永続化はオーディオ停止後の保守モードに限定し、QSPI末尾の二スロットへ保存する。

**Tech Stack:** C++17、C11、GNU Arm Embedded Toolchain、GNU Make、libDaisy、DaisySP、PicoRuby femtoruby、mruby/c、Ruby 4.0.6、USB CDC、Daisy Bootloader、QSPI XIP、Minitest、ホストC++テスト

## Global Constraints

- 実装開始前に`/tdd-conventions`、`/coding`、変更対象に応じた言語スキルを読む。
- 現在の`feature/seed3-firmware-design` worktreeで続行し、新しいworktreeを重ねて作らない。
- 既存の`firmware/`、`lib/pico-sdk`、`lib/mrubyc`によるRP2040ファームウェアを変更しない。
- 完了済みの`DspCommand`、`SpscCommandQueue`、`DspState`、`DspEngine`、`ControlTransaction`を保持する。
- Seed3ファームウェアは48kHz、単一オシレーター、左右同一出力に限定する。
- オーディオコールバックではVM実行、動的メモリ確保、QSPIアクセス、USB入出力、ログ出力を行わない。
- Rubyソースはホストのファイルだけを正本とし、Seed3へ保存しない。
- ライブ転送ではQSPIへユーザーデータを書き込まない。
- QSPI書き込みはオーディオ停止後の保守モードだけで行う。
- バイトコード形式は`RITE 0400`、最大payloadは32 KiBとする。
- QSPI Bytecode Slot Aはoffset `0x7A0000`、Slot Bはoffset `0x7B0000`、各64 KiBとする。
- QSPI XIPアプリケーションは`0x90040000`から`0x9079FFFF`までに収める。
- ファイルシステム、ネットワーク、汎用GPIO API、デバイス内Rubyコンパイラをmruby/cビルドへ含めない。
- libDaisyは`3bd68f206ef91c8052503f1e363b7e08438c44f5`、DaisySPは`599511b740f8f3a9b8db72a0642aa45b8a23c3a3`、PicoRubyは`19f3b75ca34a2b0eed440e9085d3f21d3b0a316b`へ固定する。
- コミットは対象ファイルを明示してステージし、`git ai-commit`を使う。
- 各実機Gateでは、人間確認が完了するまで後続Taskへ進まない。

---

## Current Baseline

次の成果は実装済みであり、この計画では作り直さない。

- Gate 1：48kHz、左右同一の440Hzサイン波を実機確認済み。
- 固定長SPSCコマンドキューとバッチ投入を実装済み。
- DSP状態検証とブロック境界のコマンド反映を実装済み。
- 制御トランザクションとソース履歴のホストテストを実装済み。
- Gate 2：440Hzサイン波から880Hzノコギリ波への遷移を実機確認済み。
- PicoRuby mruby VM、実行時コンパイラ、USB行REPLのSeed3ポートを試作済み。
- 試作構成は574,936 bytesとなり、内蔵Flash 128 KiBを443,864 bytes超過することを確認済み。

`SourceHistory`とPicoRuby mruby VMポートは方針変更で不要になる。
削除は代替経路のテストが通るTask内で行い、先に消さない。

---

## File Map

### ビルドとメモリ配置

- `firmware-seed3/Makefile`：Daisy Bootloader向けQSPI XIP、mruby/cライブラリ、RAM配置オブジェクトを統合する。
- `firmware-seed3/LinkerScripts/STM32H750IB_qspi_partch.lds`：XIPアプリケーション領域を`0x90040000..0x9079FFFF`へ制限する。
- `firmware-seed3/picoruby/femtoruby-seed3.rb`：mruby/c向けの最小PicoRubyビルドを定義する。
- `.mise.toml`：Daisy Bootloader、mruby/c、ホストクライアント、ファームウェアのビルドとテスト入口を定義する。

### デバイス側ランタイム

- `firmware-seed3/src/runtime/mrubyc_runtime.h`と`.cpp`：`RITE 0400`検証、mruby/c VMタスク、シャドー評価を所有する。
- `firmware-seed3/src/runtime/picoruby_runtime.h`と`.cpp`：代替ランタイムが動作したTaskで削除する。
- `firmware-seed3/src/runtime/source_history.h`と`.cpp`：ホスト正本へ移行したTaskで削除する。
- `firmware-seed3/picoruby/ports/seed3/*`：mruby VM専用ポートを代替後に削除する。
- `firmware-seed3/picoruby/mrbgems/partch-seed3/`：`Osc`と`Partch.output`のmruby/cバインディングを提供する。

### USBプロトコル

- `firmware-seed3/src/protocol/frame.h`と`.cpp`：20-byteヘッダー、CRC、メッセージ種別、応答を実装する。
- `firmware-seed3/src/protocol/session.h`と`.cpp`：USB受信、payload組み立て、要求ディスパッチを担当する。
- `firmware-seed3/src/platform/usb_console.h`と`.cpp`：行REPLからバイナリbyte streamへ責務を変更する。

### QSPI永続化

- `firmware-seed3/src/storage/crc32.h`と`.cpp`：CRC-32/ISO-HDLCを計算する。
- `firmware-seed3/src/storage/bytecode_store.h`と`.cpp`：二スロットの検証、世代選択、二相保存を実装する。
- `firmware-seed3/src/platform/qspi_bytecode_device.h`と`.cpp`：QSPIの許可領域だけを公開する。
- `firmware-seed3/src/platform/qspi_writer_ram.h`と`.cpp`：SRAM上で消去、書き込み、読み戻し、再起動を行う。

### ホストクライアント

- `tools/partch-seed3/bin/partch-seed3`：CLI入口。
- `tools/partch-seed3/lib/partch_seed3/compiler.rb`：固定版`mrbc`の実行と`.mrb`検証。
- `tools/partch-seed3/lib/partch_seed3/frame.rb`：USBフレームのエンコードと応答デコード。
- `tools/partch-seed3/lib/partch_seed3/transport.rb`：serial deviceとの読み書き、timeout、再接続。
- `tools/partch-seed3/lib/partch_seed3/session.rb`：`run`、`watch`、`repl`、`install`の状態遷移。
- `tools/partch-seed3/lib/partch_seed3/cli.rb`：コマンド引数、終了コード、表示。
- `tools/partch-seed3/test/*_test.rb`：Minitestによるホストテスト。

### テストと文書

- `firmware-seed3/tests/*_test.cpp`：プロトコル、mruby/c方針、ストア、電源断を検証する。
- `docs/modules/seed3-live-ruby-firmware.md`：実機Gate、操作、メモリマップ、復旧結果を記録する。
- `CLAUDE.md`：Seed3ホストクライアントへの入口だけを追加する。

---

### Task 1: QSPI XIPブートと予約領域を確定する

**Files:**
- Create: `firmware-seed3/LinkerScripts/STM32H750IB_qspi_partch.lds`
- Modify: `firmware-seed3/Makefile`
- Modify: `.mise.toml`
- Modify: `docs/modules/seed3-live-ruby-firmware.md`

**Interfaces:**
- Consumes: Daisy Bootloader、8 MiB QSPI Flash、現在のネイティブDSPアプリケーション。
- Produces: `APP_TYPE=BOOT_QSPI`アプリケーション、`0x90040000..0x9079FFFF`のリンク領域、ROM DFUまで含む復旧記録。

- [x] **Step 1: リンカーマップ検査を失敗させる**

Add `firmware-seed3/tests/check_qspi_map.sh` that accepts one `.map` path and fails unless all of the following hold:

```text
.text starts at or after 0x90040000
no allocated section reaches 0x907a0000
no allocated section overlaps 0x907a0000..0x907bffff
audio callback symbol is in internal executable RAM
any QSPI writer symbols present at this stage are in internal executable RAM
```

Task 1のネイティブDSPビルドにはQSPI writerがまだ存在しないため、writerの存在自体はこの検査では要求しない。
writerのエントリーポイントと推移的な呼び出し先を必須検査にする作業はTask 7で行う。

Run: `sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`

Expected: FAIL because the current build uses `APP_TYPE=BOOT_NONE` and has no reserved-slot linker script.

- [x] **Step 2: カスタムリンカースクリプトを追加する**

Copy the pinned libDaisy `BOOT_QSPI` linker script into `firmware-seed3/LinkerScripts/STM32H750IB_qspi_partch.lds` and change the QSPI application memory declaration to:

```ld
QSPIFLASH (rx) : ORIGIN = 0x90040000, LENGTH = 0x760000
```

Keep the pinned script's SRAM, DTCMRAM, ITCMRAM, RAM_D2, RAM_D3, and SDRAM declarations unchanged.
Add the minimal `.sram_text` load section needed to execute the audio callback from internal SRAM while the application remains XIP.

- [x] **Step 3: QSPI XIPビルドへ切り替える**

Set these Makefile values:

```make
APP_TYPE = BOOT_QSPI
LDSCRIPT = LinkerScripts/STM32H750IB_qspi_partch.lds
```

Add a `seed3:bootloader` mise task that builds or selects the pinned Daisy Bootloader distribution binary without modifying it.

- [x] **Step 4: ビルドとマップ検査を通す**

Run:

```bash
mise run seed3:build
sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map
```

Expected: build PASS and map check PASS.

- [x] **Step 5: 実機Gate 3のブートと復旧を確認する**

Perform these checks in order:

1. STM32 ROM DFUからDaisy Bootloaderを内蔵Flashへ書く。
2. Daisy BootloaderからQSPI XIPアプリケーションを書く。
3. 440Hzサイン波が起動することを確認する。
4. 意図的に無効なQSPIアプリケーションを書き、Daisy Bootloaderから正常版へ戻す。
5. Daisy Bootloaderを書き直すROM DFU手順をもう一度実行する。

Expected: QSPIアプリケーション破損とDaisy Bootloader破損の両方から復旧できる。

- [x] **Step 6: Gate結果を記録してコミットする**

Gate結果の記録とTask 1対象ファイルのコミットが完了している。

Record exact binaries, SHA-256, button sequence, USB device IDs, commands, and observed result in the module document.

```bash
git add firmware-seed3/LinkerScripts firmware-seed3/Makefile firmware-seed3/tests/check_qspi_map.sh .mise.toml docs/modules/seed3-live-ruby-firmware.md
git ai-commit --context "Boot the Seed3 application from a bounded QSPI XIP region while preserving tested Daisy and ROM recovery paths."
```

---

### Task 2: mruby/cバイトコード契約をホストテストで固定する

**Files:**
- Create: `firmware-seed3/picoruby/femtoruby-seed3.rb`
- Create: `tools/partch-seed3/lib/partch_seed3/compiler.rb`
- Create: `tools/partch-seed3/test/compiler_test.rb`
- Create: `tools/partch-seed3/test/test_helper.rb`
- Modify: `.mise.toml`

**Interfaces:**
- Consumes: pinned PicoRuby tree and its mruby/c-compatible compiler.
- Produces: `PartchSeed3::Compiler#compile(path) -> BytecodeArtifact` and a verified `RITE 0400` payload no larger than 32 KiB.

Define the host result type:

```ruby
BytecodeArtifact = Data.define(:bytes, :crc32, :source_path)
```

- [x] **Step 1: コンパイラ方針の失敗テストを書く**

Test these cases with temporary files and a fake executable:

```ruby
def test_accepts_rite_0400
  artifact = compiler.compile(source_path)
  assert_equal "RITE0400", artifact.bytes.byteslice(0, 8)
end

def test_rejects_wrong_version
  error = assert_raises(PartchSeed3::BytecodeVersionError) { compiler.compile(source_path) }
  assert_match "0400", error.message
end

def test_rejects_payload_larger_than_32_kib
  assert_raises(PartchSeed3::PayloadTooLarge) { compiler.compile(source_path) }
end
```

- [x] **Step 2: Redを確認する**

Run: `mise run seed3:host-test`

Expected: FAIL because `PartchSeed3::Compiler` does not exist.

- [x] **Step 3: 固定版コンパイラを実装する**

`Compiler` must:

1. resolve the compiler below the pinned PicoRuby build directory;
2. refuse `PATH` fallback;
3. invoke it with an argument array, not a shell string;
4. capture stdout and stderr separately;
5. read the generated binary;
6. validate `RITE`, version `0400`, and the 32 KiB limit;
7. calculate CRC-32/ISO-HDLC;
8. remove its temporary output in `ensure`.

- [x] **Step 4: 実コンパイラ互換性テストを追加する**

Compile this fixture:

```ruby
osc = Osc.new(:sine, freq: 440)
Partch.output(osc)
```

Assert the generated file starts with `RITE0400` and record its byte size.

固定版コンパイラで生成したフィクスチャは`RITE0400`、156バイトだった。

- [x] **Step 5: テストを通してコミットする**

Step 1〜4の実装、レビュー、検証、およびTask 2対象ファイルのコミットが完了している。

Run: `mise run seed3:host-test`

```bash
git add firmware-seed3/picoruby/femtoruby-seed3.rb tools/partch-seed3 .mise.toml
git ai-commit --context "Pin the host mruby/c compiler and reject incompatible or oversized bytecode before it reaches Seed3."
```

---

### Task 3: デバイスランタイムをmruby/cへ置き換える

**Files:**
- Create: `firmware-seed3/src/runtime/mrubyc_runtime.h`
- Create: `firmware-seed3/src/runtime/mrubyc_runtime.cpp`
- Create: `firmware-seed3/tests/mrubyc_runtime_policy_test.cpp`
- Create: `firmware-seed3/picoruby/mrbgems/partch-seed3/mrbgem.rake`
- Create: `firmware-seed3/picoruby/mrbgems/partch-seed3/src/mrubyc/partch_bindings.c`
- Modify: `firmware-seed3/Makefile`
- Modify: `firmware-seed3/src/main.cpp`
- Delete after Green: `firmware-seed3/src/runtime/picoruby_runtime.h`
- Delete after Green: `firmware-seed3/src/runtime/picoruby_runtime.cpp`
- Delete after Green: `firmware-seed3/picoruby/ports/seed3/hal.cpp`
- Delete after Green: `firmware-seed3/picoruby/ports/seed3/io_console.cpp`
- Delete after Green: `firmware-seed3/picoruby/ports/seed3/machine.cpp`
- Delete after Green: `firmware-seed3/picoruby/seed3.rb`
- Delete after Green: `firmware-seed3/ruby/boot.rb`

**Interfaces:**
- Consumes: `const uint8_t*` RITE 0400 payload, payload length, `ControlTransaction`.
- Produces: `MrubycRuntime::evaluate(BytecodeView, EvaluationMode) -> BytecodeEvalResult`.

Use these exact device types:

```cpp
struct BytecodeView {
  const uint8_t* data;
  std::size_t size;
};

enum class BytecodeEvalStatus : uint8_t {
  Ok,
  InvalidHeader,
  VersionMismatch,
  LoadError,
  RuntimeError,
  TooManyCommands,
  Busy,
};

struct BytecodeEvalResult {
  BytecodeEvalStatus status;
  const char* error_class;
  const char* error_message;
};
```

- [x] **Step 1: バイトコード事前検証の失敗テストを書く**

Test short input, wrong magic, wrong version, oversized input, valid header, and command-limit rejection without linking the VM.

- [x] **Step 2: Redを確認する**

Run: `mise run seed3:test`

Expected: FAIL because `MrubycRuntime` does not exist.

- [x] **Step 3: mruby/c最小ランタイムを実装する**

Initialize one statically owned mruby/c memory pool in SDRAM.
For each evaluation:

1. validate the bytecode header and size;
2. create a new VM task with `mrbc_create_task`;
3. bind the active `ControlTransaction` to the Partch C binding;
4. run the task to completion or exception;
5. leave DSP commands staged until the caller commits;
6. release the failed task and its VM-owned objects.

- [x] **Step 4: Partchのmruby/cバインディングを実装する**

Register `Osc` and `Partch` with these rules:

```text
one Osc instance only
frequency: finite 20.0..20000.0
waveform: sine, saw, square, triangle
Partch.output accepts the registered Osc only
all accepted calls stage DspCommand values
no call touches DaisySP directly
```

- [x] **Step 5: 旧ランタイムを外してQSPIビルドを通す**

Remove the mruby VM runtime and Seed3 PicoRuby port from the Makefile only after the mruby/c fixture runs.

Run:

```bash
mise run seed3:test
mise run seed3:build
```

Expected: host C++ tests PASS, QSPI XIP binary links, and the map file contains no old `PicoRubyRuntime` symbols.

- [x] **Step 6: コミットする**

```bash
git add firmware-seed3/src/runtime firmware-seed3/picoruby firmware-seed3/Makefile firmware-seed3/src/main.cpp firmware-seed3/tests/mrubyc_runtime_policy_test.cpp
git ai-commit --context "Replace the oversized on-device compiler with a bounded mruby/c bytecode runtime and transactional Partch bindings."
```

---

### Task 4: USBバイナリプロトコルを実装する

**Files:**
- Create: `firmware-seed3/src/protocol/frame.h`
- Create: `firmware-seed3/src/protocol/frame.cpp`
- Create: `firmware-seed3/src/protocol/session.h`
- Create: `firmware-seed3/src/protocol/session.cpp`
- Create: `firmware-seed3/tests/frame_test.cpp`
- Create: `firmware-seed3/tests/protocol_session_test.cpp`
- Modify: `firmware-seed3/src/platform/usb_console.h`
- Modify: `firmware-seed3/src/platform/usb_console.cpp`
- Modify: `firmware-seed3/src/main.cpp`

**Interfaces:**
- Consumes: raw USB CDC bytes and `MrubycRuntime`.
- Produces: `FrameDecoder::push(bytes)`, `ProtocolSession::handle(frame)`, `ProtocolSession::poll()`, and encoded `Response` frames.

Define protocol constants:

```cpp
constexpr std::size_t kFrameHeaderBytes = 20;
constexpr std::size_t kMaxPayloadBytes = 32 * 1024;
constexpr uint8_t kProtocolVersion = 1;

enum class MessageType : uint8_t {
  LoadVolatile = 1,
  Install = 2,
  Status = 3,
  Ping = 4,
  Reboot = 5,
  Response = 128,
};
```

- [x] **Step 1: 分割受信と不正フレームの失敗テストを書く**

Test header byte-by-byte input, payload split at every offset, two frames in one read, wrong magic, unknown version, payload overflow, CRC mismatch, disconnect mid-frame, and recovery on the next valid frame. Add a `Reboot` request test that requires an empty payload.

- [x] **Step 2: Redを確認する**

Run: `mise run seed3:test`

Expected: FAIL because frame types do not exist.

- [x] **Step 3: 固定容量FrameDecoderを実装する**

Use a fixed header buffer and an SDRAM payload buffer.
Decode little-endian fields explicitly instead of casting wire bytes to a C++ struct.
Reject invalid headers before accepting payload bytes.

- [x] **Step 4: ProtocolSessionを実装する**

`LoadVolatile` must evaluate in shadow mode and call `ControlTransaction::commit_to` only after VM success.
`Ping` and `Status` must not invoke the VM.
`Install` returns `RecoveryRequired` until Task 7 supplies storage.
`Reboot` returns a successful response first, then invokes the injected Daisy Bootloader reset callback only after the complete response has been accepted by USB. If the response cannot be written because USB is disconnected, do not reset.

- [x] **Step 5: USB切断ポリシーを実装する**

On disconnect, clear only the decoder and pending response.
Do not reset DSP state or stop audio.
On reconnect, accept a new frame from its first magic byte.

- [x] **Step 6: テストとビルドを通してコミットする**

```bash
mise run seed3:test
mise run seed3:build
git add firmware-seed3/src/protocol firmware-seed3/src/platform/usb_console.* firmware-seed3/src/main.cpp firmware-seed3/tests
git ai-commit --context "Carry checksummed bytecode frames over reconnectable USB CDC without exposing partial requests to the VM."
```

---

### Task 5: ホストクライアントのrunとwatchを実装する

**Files:**
- Create: `tools/partch-seed3/bin/partch-seed3`
- Create: `tools/partch-seed3/lib/partch_seed3/frame.rb`
- Create: `tools/partch-seed3/lib/partch_seed3/transport.rb`
- Create: `tools/partch-seed3/lib/partch_seed3/session.rb`
- Create: `tools/partch-seed3/lib/partch_seed3/cli.rb`
- Create: `tools/partch-seed3/test/frame_test.rb`
- Create: `tools/partch-seed3/test/transport_test.rb`
- Create: `tools/partch-seed3/test/session_test.rb`
- Modify: `.mise.toml`

**Interfaces:**
- Consumes: `BytecodeArtifact` and a serial byte stream.
- Produces: `run`, `watch`, `status`, request IDs, timeout handling, process exit codes.

- [x] **Step 1: フレーム互換性の失敗テストを書く**

Use the same byte fixtures as device `frame_test.cpp`.
Assert exact 20-byte header output and CRC values so the Ruby encoder and C++ decoder cannot drift.

- [x] **Step 2: Transportの失敗テストを書く**

Use an in-memory duplex transport to test partial writes, partial reads, request ID mismatch, timeout, disconnect, and reconnect.

- [x] **Step 3: Redを確認する**

Run: `mise run seed3:host-test`

Expected: FAIL because the host frame and transport classes do not exist.

- [x] **Step 4: runとstatusを実装する**

`run PATCH.rb` must compile, connect, send `Ping`, send `LoadVolatile`, wait for the matching response, and exit nonzero on every failure.

`status` must print protocol version, active bytecode CRC, installed generation, callback overrun count, last error, and free VM memory.
`reboot` sends `Reboot`, waits for its successful response, and then treats the expected USB disconnect as the handoff to Daisy Bootloader.

Statusの固定18バイトpayload、ホストデコード、実機取得まで完了した。
installed generationとcallback overrun countは、それぞれTask 7のストレージ実装と後続の音声期限計測まで`0`を返す。

- [x] **Step 5: watchを実装する**

Poll the source file metadata at 200 ms intervals.
After a change, wait until size and mtime are stable for two polls, then compile and send once.
Do not send on compiler failure.

- [ ] **Step 6: テストを通してコミットする**

```bash
mise run seed3:host-test
git add tools/partch-seed3 .mise.toml
git ai-commit --context "Compile canonical Ruby files on the host and deliver versioned bytecode through tested run and watch workflows."
```

---

### Task 6: ホストREPLを正本ファイルへ接続する

**Files:**
- Modify: `tools/partch-seed3/lib/partch_seed3/session.rb`
- Modify: `tools/partch-seed3/lib/partch_seed3/cli.rb`
- Create: `tools/partch-seed3/lib/partch_seed3/source_file.rb`
- Create: `tools/partch-seed3/test/repl_test.rb`
- Create: `tools/partch-seed3/test/source_file_test.rb`
- Delete after Green: `firmware-seed3/src/runtime/source_history.h`
- Delete after Green: `firmware-seed3/src/runtime/source_history.cpp`
- Delete after Green: `firmware-seed3/tests/source_history_test.cpp`

**Interfaces:**
- Consumes: existing canonical source file and `Session#load_volatile`.
- Produces: `repl PATCH.rb` and atomic canonical-file replacement.

- [x] **Step 1: 正本更新ポリシーの失敗テストを書く**

Test all of the following:

```text
successful compile and device evaluation appends the input once
compile error leaves the file byte-for-byte unchanged
device runtime error leaves the file unchanged
transport timeout leaves the file unchanged
blank input does not change the file
multiline input compiles only after the user closes the block
replacement uses a temporary file in the same directory and rename
```

- [x] **Step 2: Redを確認する**

Run: `mise run seed3:host-test`

Expected: FAIL because `SourceFile` and `repl` do not exist.

- [x] **Step 3: SourceFileを実装する**

Build each candidate as `existing_source + input + "\n"`.
Write a successful candidate to a same-directory temporary path, flush and fsync it, then rename it over the canonical file.
Do not mutate the canonical file before the device response is `Ok`.

- [x] **Step 4: REPL入力を実装する**

Display `partch> ` for a new input and `... ` for continuation.
Use host compilation to decide whether source is incomplete.
Print compile errors locally and device evaluation errors with their device error class.

- [x] **Step 5: 旧SourceHistoryを削除する**

Run repository search before deletion:

```bash
rg -n "SourceHistory|source_history" firmware-seed3
```

Delete the device source history only after all remaining references have moved to the host.

- [ ] **Step 6: Gate 4とGate 5を実機確認する**

Verify:

1. `run` loads a 440Hz sine patch.
2. `watch` changes it to 880Hz saw without reboot.
3. compiler error leaves 880Hz saw playing.
4. runtime validation error leaves 880Hz saw playing.
5. USB disconnect for ten seconds leaves audio running.
6. reconnect and `run` succeeds.
7. `repl` writes only successful input to the canonical file.
8. 100 alternating updates produce zero callback overruns and no gap longer than one audio block.

自動確認済み: 最終ビルドでの`run`、`watch`の重複送信防止、10回連続評価後のVMメモリ維持、実行時検証エラー後のactive CRC維持。
未確認: 最新ビルドでの音声測定、切断・再接続、REPL、100回更新時の音声期限測定。

---

## 2026-08-11 作業引き継ぎ

このセッションではTask 6の自動・通信確認まで完了し、Task 7の実装にはまだ着手していない。
最終ファームウェアは`firmware-seed3/build/partch-seed3.bin`へ生成し、Seed3のQSPIアドレス`0x90040000`へ書き込み済みである。

```text
size: 186136 bytes
sha256: c6a76f5376391b51b0ec386704c1cc0edbd754a796cd0b775aa16250bc5c5696
```

確認済み:

- `mise run seed3:host-test`: 30 runs, 86 assertions, 0 failures, 0 errors, 0 skips
- `mise run seed3:test`: firmware tests all passed
- `mise run seed3:build`: success
- `sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`: PASS
- Ruby syntax、`git diff --check`、`SourceHistory|source_history`の残存検索: 問題なし
- 有効なOsc評価10回後も`free_vm_memory=258624`
- 無効な`Partch.output(nil)`後も`active_bytecode_crc=5ceb1286`
- `watch`の初回送信、変更後1回送信、重複送信抑制

未確認のGate項目:

- 最新ビルドでの音声聴取・録音
- コンパイルエラーと実行時検証エラー後の発音維持
- USBを10秒切断した状態での発音維持と再接続後の`run`
- REPLの実機反映と正本更新
- 100回更新時のcallback overrunと無音区間

次回は、上記の人間Gateを確認した後、Task 7 Step 1のCRC・二相保存の失敗テストを追加する。
Task 7のテスト対象は空のQSPI、世代1/2、CRC破損、RITE不一致、preparedのみ、短いpayload、世代ラップ、各書き込み段階の電断である。
まだ`firmware-seed3/src/storage`へファイルを作成していないため、次回はRedから始める。

今回の作業ではコミットを作成していない。
既存の`lib/picoruby`の変更、`docs/superpowers/reviews/`、`firmware-seed3/build/`などの作業ツリー状態は次回も保持する。

## 2026-08-12 最新引き継ぎ

Task 7 Step 1のCRCテストとBytecodeStoreの初期実装に着手した。
空のFlash、1世代保存、2世代保存のテストは通過しているが、最新世代のpayload CRC破損時に直前世代へフォールバックするテストが失敗している。
現在の`inspect`はヘッダーだけを検証しており、payloadのRITEとCRC検証が未実装である。
この修正はまだ適用されていない。

詳細な再開手順、テスト結果、作業ツリー上の注意は[2026-08-12 Seed3 Task 7引き継ぎ](../handoffs/2026-08-12-seed3-task7-bytecode-store.md)を参照する。

- [ ] **Step 7: テストとビルドを通してコミットする**

```bash
mise run seed3:host-test
mise run seed3:test
mise run seed3:build
git add tools/partch-seed3 firmware-seed3/src/runtime firmware-seed3/tests docs/modules/seed3-live-ruby-firmware.md
git ai-commit --context "Keep Ruby source canonical on the host while accepting only device-validated REPL updates without interrupting audio."
```

---

### Task 7: 二世代バイトコードストアと保守モードを実装する

**Files:**
- Create: `firmware-seed3/src/storage/crc32.h`
- Create: `firmware-seed3/src/storage/crc32.cpp`
- Create: `firmware-seed3/src/storage/bytecode_store.h`
- Create: `firmware-seed3/src/storage/bytecode_store.cpp`
- Create: `firmware-seed3/src/platform/qspi_bytecode_device.h`
- Create: `firmware-seed3/src/platform/qspi_bytecode_device.cpp`
- Create: `firmware-seed3/src/platform/qspi_writer_ram.h`
- Create: `firmware-seed3/src/platform/qspi_writer_ram.cpp`
- Create: `firmware-seed3/tests/crc32_test.cpp`
- Create: `firmware-seed3/tests/bytecode_store_test.cpp`
- Modify: `firmware-seed3/src/protocol/session.cpp`
- Modify: `firmware-seed3/src/main.cpp`
- Modify: `firmware-seed3/Makefile`

**Interfaces:**
- Consumes: last successful `LoadVolatile` payload and CRC.
- Produces: `BytecodeStore::install`, `load_current`, `load_previous`, and SRAM-resident QSPI write flow.

Use this exact logical header serialization in little-endian order:

```cpp
struct BytecodeSlotHeader {
  uint32_t magic;             // 0x50544348, PTCH
  uint16_t format_version;    // 1
  uint16_t header_size;       // serialized byte count
  uint32_t generation;
  uint32_t bytecode_length;
  uint32_t bytecode_crc32;
  uint32_t rite_version;      // 0x30303430, "0400" bytes
  uint32_t state;             // erased, prepared, committed
};
```

Do not write the C++ struct representation directly to flash.
Serialize each field explicitly to avoid padding and ABI differences.

- [x] **Step 1: CRCと二相保存の失敗テストを書く**

Assert `crc32("123456789") == 0xcbf43926`.
Use an in-memory device to test blank flash, one generation, two generations, CRC corruption, wrong RITE version, prepared-only slot, truncated payload, generation wrap, and power loss after every write step.

- [x] **Step 2: Redを確認する**

Run: `mise run seed3:test`

Expected: FAIL because storage types do not exist.

- [x] **Step 3: BytecodeStoreを実装する**

`install` must:

1. select the inactive or older slot;
2. erase exactly one 64 KiB slot;
3. write a prepared header;
4. write payload;
5. read back and validate length, RITE version, and CRC;
6. program only state from prepared to committed;
7. re-read the committed header;
8. preserve the previous committed slot until step 7 succeeds.

- [x] **Step 4: QSPI領域制限を実装する**

`QspiBytecodeDevice` must reject every erase, write, or read outside these physical ranges:

```text
0x7a0000..0x7affff
0x7b0000..0x7bffff
```

It must verify the detected QSPI capacity is at least 8 MiB before enabling writes.

- [x] **Step 5: SRAM保守モードを実装する**

Place the writer entry point and every transitive function it calls in an internal RAM section.
Before calling it:

1. disable output at an audio block boundary;
2. stop audio DMA;
3. disable QSPI-dependent interrupts;
4. relocate the vector table to an internal-RAM table;
5. disable and clean relevant caches;
6. enter indirect QSPI mode.

After committed verification, request a system reset.
On failure, keep the last committed slot and reset into recovery.

- [x] **Step 6: マップ検査へRAM配置を追加する**

Extend `check_qspi_map.sh` to fail if the writer entry point, erase/write helpers, wait-ready loop, or active exception handlers resolve into QSPI.

- [ ] **Step 7: テストとビルドを通してコミットする**

```bash
mise run seed3:test
mise run seed3:build
sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map
git add firmware-seed3/src/storage firmware-seed3/src/platform firmware-seed3/src/protocol/session.cpp firmware-seed3/src/main.cpp firmware-seed3/Makefile firmware-seed3/tests
git ai-commit --context "Install verified bytecode through an SRAM-only maintenance path while preserving one committed QSPI generation."
```

---

### Task 8: ホストinstallと起動フォールバックを統合する

**Files:**
- Modify: `tools/partch-seed3/lib/partch_seed3/session.rb`
- Modify: `tools/partch-seed3/lib/partch_seed3/cli.rb`
- Create: `tools/partch-seed3/test/install_test.rb`
- Modify: `firmware-seed3/src/main.cpp`
- Modify: `firmware-seed3/src/protocol/session.cpp`
- Modify: `docs/modules/seed3-live-ruby-firmware.md`

**Interfaces:**
- Consumes: successful volatile payload CRC and `BytecodeStore`.
- Produces: `partch-seed3 install PATCH.rb`, boot current/previous selection, silent host-wait fallback.

- [x] **Step 1: installホスト方針の失敗テストを書く**

Test that install:

```text
compiles source
sends LoadVolatile first
does not send Install when live evaluation fails
prints that audio will stop before Install
sends Install with the exact successful payload CRC
waits for disconnect and reconnect
checks the installed generation after reboot
returns nonzero if the generation or CRC differs
```

- [x] **Step 2: 起動選択の失敗テストを書く**

Use a fake `BytecodeStore` and fake runtime to test newest valid, newest CRC failure, newest evaluation failure, previous valid, both invalid, and no slots.

- [x] **Step 3: Redを確認する**

Run:

```bash
mise run seed3:host-test
mise run seed3:test
```

Expected: FAIL because install and boot selection are incomplete.

- [x] **Step 4: installを実装する**

The host command must require an explicit interactive confirmation unless `--yes` is supplied.
The confirmation text must state that audio stops and the device reboots.

- [x] **Step 5: 起動フォールバックを実装する**

At device boot:

1. validate newest committed slot;
2. shadow-evaluate it;
3. commit commands only on success;
4. otherwise try previous committed slot;
5. otherwise keep output disabled and USB protocol available;
6. expose selected generation and failure reason through `Status`.

- [ ] **Step 6: 実機Gate 6を実施する**

Verify in order:

1. install 440Hz sine and reboot into it without USB;
2. live-load 880Hz saw without install and reboot back to 440 Hz sine;
3. install 880 Hz saw and reboot into it;
4. reset after each storage write step and retain one valid generation;
5. corrupt newest slot and recover previous generation;
6. corrupt both slots and boot silently with USB status available;
7. install a valid patch from the silent state;
8. confirm the recorded audio stops only during install and boot.

- [ ] **Step 7: テスト、文書、コミットを完成させる**

```bash
mise run seed3:host-test
mise run seed3:test
mise run seed3:build
git add tools/partch-seed3 firmware-seed3/src docs/modules/seed3-live-ruby-firmware.md
git ai-commit --context "Install canonical host patches as recoverable QSPI generations and restore the newest evaluable bytecode at boot."
```

---

## 2026-08-12 再開時点の実装状態

Task 7の二世代バイトコードストア、QSPI領域制限、SRAM保守モードと、Task 8のホスト`install`および起動時フォールバックまで実装済みである。
コミットはまだ作成していない。

自動検証の最新結果は次のとおりである。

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

最新バイナリは`firmware-seed3/build/partch-seed3.bin`である。
サイズは193896 bytes、SHA-256は`97bee9937ce4d5010fccce0dfe503291e10950c3afd5fb51f110ac5db95d3dec`、QSPIロードアドレスは`0x90040000`である。

Slot Aは`0x7a0000`、Slot Bは`0x7b0000`、各スロットは64 KiBである。
8 MiB未満のQSPIは保存処理を無効にする。
起動時は最新世代をシャドー評価し、失敗時は前世代へ戻り、両方が無効なら出力を有効化せずUSB待機へ移行する。
`Status`には保存不在、保存エラー、評価エラーを返す。

実機Gate 6では旧配置のバイナリをSeed3のDaisy Bootloader経由で`0x90040000`へ書き込み、`File downloaded successfully`と`Transitioning to dfuMANIFEST state`を確認した。
書き込み後は通常起動後のUSB CDCを検出できず、ユーザー確認でも音声が出なかった。
Statusも取得できていないため、Gate 6は未承認である。
ROM DFUから固定Daisy Bootloaderを内蔵Flashへ再書き込みし、`File downloaded successfully`まで確認した。
その後、Daisy BootloaderのQSPI DFUが再列挙されることを確認した。
実機のDFUマップ外を参照している可能性を切り分けるため、Slotを`0x7a0000`/`0x7b0000`へ移し、アプリ領域を`0x760000`へ縮小した修正版をビルドした。
修正版をBootloaderへ書き込み、`File downloaded successfully`と`Transitioning to dfuMANIFEST state`を確認した。DFUからは離脱したが、こちらの環境では通常起動後のUSB CDCをまだ検出できていない。
有効な保存Slotがない起動は仕様上無音・USB待機となるため、次はUSB CDCの列挙と`Status`取得で起動完了を確認したうえで、`LoadVolatile`、`install --yes`、Slot切り替え、書き込み途中のリセット、Slot破損時の復旧、両Slot無効時のUSB復帰を確認する。
実機確認では、通常のライブ更新とUSB切断では音声が継続し、`install`中だけ音声が停止することも確認する。

### Task 9: PoCをクリーン環境で再現する

**Files:**
- Modify: `docs/modules/seed3-live-ruby-firmware.md`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: Task 1から8のファームウェア、ホストクライアント、実機Gate記録。
- Produces: クリーン環境から再現できるビルド、ライブ操作、インストール、二段階復旧手順。

- [ ] **Step 1: クリーンビルドする**

Run:

```bash
git submodule update --init --recursive
make -C lib/libDaisy clean
make -C lib/DaisySP clean
make -C firmware-seed3 clean
mise run seed3:host-test
mise run seed3:test
mise run seed3:build
sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map
```

Expected: all tests and map checks PASS from a clean state.

- [ ] **Step 2: 最終ライブ操作を実行する**

Create a canonical file:

```ruby
osc = Osc.new(:sine, freq: 440)
Partch.output(osc)
```

Run `run`, `watch`, and `repl` once each.
Expected: each valid update changes audio at a block boundary and leaves the canonical file consistent.

- [ ] **Step 3: 長時間音声を測定する**

Record 10 minutes.
Change frequency and waveform once per second for the first minute, disconnect USB for one minute, reconnect, and leave the oscillator running for the remaining time.

Expected: no zero-valued gap longer than one audio block outside the explicit install window, and zero callback deadline overruns.

- [ ] **Step 4: 二段階復旧を再実行する**

Repeat one QSPI application recovery and one Daisy Bootloader recovery using only the documented artifacts and steps.

Expected: a developer without the implementation session can recover the board.

- [ ] **Step 5: 文書を完成させる**

Document:

- exact tool versions and dependency SHAs;
- compiler path and RITE version;
- USB protocol version and serial discovery;
- QSPI memory map and linker limit;
- `run`、`watch`、`repl`、`install` examples;
- the explicit audio-stop behavior during install;
- Gate recordings and measurements;
- Daisy Bootloader and STM32 ROM DFU recovery;
- known PoC limits and the later polyphony boundary.

Add a concise Seed3 section to `CLAUDE.md` that links to the module document.

- [ ] **Step 6: 全差分を確認してコミットする**

```bash
git status --short
git --no-pager diff --check
mise run seed3:host-test
mise run seed3:test
mise run seed3:build
git add docs/modules/seed3-live-ruby-firmware.md CLAUDE.md
git ai-commit --context "Document the reproducible host-compiled Seed3 workflow, bounded QSPI install, audio measurements, and recovery paths."
```

---

## Implementation Handoff

実装時は次の二ファイルを同時に渡す。

- `docs/superpowers/specs/2026-08-08-seed3-live-ruby-firmware-design.md`
- `docs/superpowers/plans/2026-08-09-seed3-live-ruby-firmware.md`

実装者への指示は次のとおりとする。

```text
この計画をTask 1から順にTDDで実行してください。
現在のworktreeにある完了済みDSP基盤を保持し、旧PicoRuby mruby VM経路は代替経路がGreenになったTask内でだけ削除してください。
各Taskの完了後にテスト結果とgit diffを提示し、次のTaskへ進む前にレビューを待ってください。
実機Gateではコマンドを実行した時点で停止し、人間による録音、USB再接続、ブート、復旧結果を待ってください。
QSPI書き込み中にQSPI上のコードまたは割り込みを実行しないことを、リンカーマップと実機の両方で確認してください。
仕様と固定依存が矛盾した場合は推測で変更せず、一次資料、コンパイルエラー、リンカーマップを提示して判断を求めてください。
firmware/のRP2040実装は変更しないでください。
```
