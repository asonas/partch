# XIAO RP2040–Seed3 Live Ruby Bridge 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** XIAO RP2040上のPicoRuby/R2P2 REPLでRubyから音声グラフを定義し、固定長のGraph IRへ変換してSeed3へ送信する。Seed3はRuby VMを音声コールバックへ持ち込まず、48kHz・ステレオ・32サンプルブロックのネイティブDSPとして発音する。Seed3上の4ポットとTRS Type A MIDI INはSeed3で取得し、XIAOへイベントとして渡す。明示的な`install!`だけをQSPIへ保存し、XIAOが不在でも最後に保存した有効なグラフを再生する。

**Architecture:** XIAOは制御面、Seed3はリアルタイム音声面とハードウェアI/O面に分離する。XIAOのUSB CDCはR2P2のREPLへ接続し、XIAOのD6/GP0/TXとD7/GP1/RXを専用UARTへ使う。Seed3側は未使用のD1/PC11/USART3_RXとD2/PC10/USART3_TXを使い、3.3V、115,200 baud、8N1で接続する。Seed3のA0〜A3、D14/USART1_RX、D0/STATUS_LED、AUDIO OUT L/RはSeed3側に残す。MIDI THRUは既存回路だけで完結し、Seed3のUART TXやファームウェアを経由させない。Graph IRはXIAOとSeed3の共通契約とし、グラフの構築、検証、転送、QSPI保存、ブロック境界での切り替えを段階的に検証する。

**Tech Stack:** PicoRuby 4.x / R2P2 / Pico SDK / RP2040、C++17 / libDaisy / DaisySP / STM32H750 Seed3、QSPI二世代ストレージ、Rubyユニットテスト、C++ホストテスト、tscircuit回路検証、`mise`。

**Spec:** `/Users/asonas/Obsidian/asonas/projects/partch/XIAO RP2040とSeed3の分離アーキテクチャ.md`。回路の既存契約は`docs/superpowers/specs/2026-07-27-basic-oscillator-v4-tscircuit-design.md`、過去のSeed3単体実装の検証結果は`docs/modules/seed3-live-ruby-firmware.md`を参照する。`docs/superpowers/plans/2026-08-09-seed3-live-ruby-firmware.md`はSeed3単体の履歴として扱い、この計画の実行対象にはしない。

## Global Constraints

- 現在のworktreeにある未コミット変更はユーザーの作業として保持する。`git reset --hard`、`git checkout --`、worktree全体の削除、無関係なファイルの整形を行わない。
- mainブランチへ直接実装しない。実装時はこの計画を保存した`feature/seed3-firmware-design` worktree、またはそこから作った専用worktreeで作業する。
- オーディオコールバックではRuby VM、USB、UART、QSPI、ヒープ確保、ロック、ログ出力を実行しない。コールバックが読むのは事前構築済みの固定容量ワークスペースと、ブロック境界で切り替えられたパラメーターだけにする。
- `apply!`は揮発グラフの検証・適用だけを行い、QSPIへ書かない。`install!`だけが有効グラフを検証、書き込み、読み戻し検証、アクティブ化する。
- Graph IRは最大32ノード、最大64エッジ、最大128パラメーター、最大16入力バインディング、全体32KiB以下とする。初期ノードは oscillator、mixer、adsr、lowpass、gain、stereo_outputだけに限定する。
- 初期MVPは単一ボイスとし、サンプル単位のRuby処理、オーディオレートのUART転送、ポリフォニー、delay、reverb、複雑なモジュレーションは含めない。
- MIDIはTRS Type Aの入力だけをSeed3で受ける。MIDI THRUは回路側のハードウェアTHRUであり、ファームウェアにMIDI OUTを追加しない。
- XIAO不在時はSeed3が最後に`install!`された有効グラフを再生し、Graph IRで明示された`offline_safe`なポットバインディングだけをSeed3内で直接適用する。MIDIはファームウェアで適用せず、回路側のTHRUだけを継続する。再接続後はXIAOへ現在のポット値を一度送り、新規イベントからRuby側の制御へ戻す。保存グラフが無い場合は無音で待機する。
- すべての通信メッセージ、Graph IR、QSPIスロットはCRCと長さを検証する。検証に失敗した新グラフはアクティブグラフと既存の有効スロットを変更しない。
- 実装中の各ゲートで、ホストテスト、Seed3テスト、回路テスト、実機結果を分けて記録する。未確認の実機動作を「完了」と扱わない。

## 現在の実装状態と移行境界

- `firmware/`はRP2040上でWM8960とmruby/cを動かす旧XIAO音声PoCである。新構成ではオーディオ実行面に使わず、`firmware-xiao/`を新しいR2P2制御ファームウェアの入口にする。
- `firmware-seed3/`には、単一オシレーター、USB CDCのRITE/mruby/c経路、QSPI二スロット、DFU書き込み、起動診断の未コミット実装がある。共通化できるCRC、QSPI低レベル処理、テストパターンは再利用するが、RITE bytecodeをGraph IRの保存形式として流用しない。
- `firmware-seed3/src/audio/dsp_engine.*`は単一グローバルオシレーターを持つため、Graph Runtimeへ置き換える。旧USB `ProtocolSession`は新UARTリンクが動作するまで回復・診断用として残し、最終的な製品経路からSeed3上のRuby評価を外す。
- 現行回路契約にはSeed3側のポット、MIDI、音声、LEDが既にある一方、XIAO専用UARTとSeed3 D1/D2の接続はない。回路タスクで追加し、既存のMIDI入力D14とTHRU回路を変更しない。

## Task 1: 実装契約をリポジトリ内へ固定する

**Files:**

- Create: `docs/superpowers/specs/2026-08-15-xiao-seed3-live-ruby-bridge.md`
- Modify: `docs/modules/basic-oscillator-v4.md`
- Modify: `docs/modules/basic-oscillator.md`
- Modify: `DESIGN-v3.md`
- Reference: `/Users/asonas/Obsidian/asonas/projects/partch/XIAO RP2040とSeed3の分離アーキテクチャ.md`

**Interfaces to define:**

- Hardware link: `XIAO D6/GP0/UART0_TX -> Seed3 D1/PC11/USART3_RX`、`Seed3 D2/PC10/USART3_TX -> XIAO D7/GP1/UART0_RX`、共通`DGND`。信号は3.3V CMOS、速度は115,200 baud、8 data bits、no parity、1 stop bitとする。
- Seed3 inputs: `A0..A3 -> POT1..POT4`、`D14/USART1_RX -> MIDI_RX` at 31250 baud、`D0/PB12 -> STATUS_LED`、`D29/D30 -> USB D-/D+`、`pin18/19 -> AUDIO OUT L/R`。
- Wire frame: 既存の`PTCH`、20バイトlittle-endianヘッダー、CRC-32/ISO-HDLCをUARTにも使用する。UART固有のメッセージ型と再送規則はTask 3の契約と一致させる。
- State: `BOOTING`、`RUNNING_CONNECTED`、`RUNNING_XIAO_OFFLINE`、`NO_VALID_GRAPH`、`GRAPH_ERROR`、`PROTOCOL_ERROR`、`STORAGE_ERROR`を定義する。LEDは接続中を点灯、XIAO不在を2短点滅/2秒、Graph Errorを3短点滅/2秒、No Valid Graphを5短点滅/2秒、Storage Errorを6短点滅/2秒、Bootingを1Hz点滅とする。
- Offline behavior: Seed3は保存グラフを再生し、Graph IRの`offline_safe` bitが立ったポットバインディングだけをローカルに適用する。MIDIはローカル適用せず、hardware THRUだけを維持する。XIAOのHELLO受信後に現在のポットスナップショットを一度送り、その後のイベントをXIAOへ転送する。
- Persistence: QSPI offset `0x7a0000`/`0x7b0000`、各64KiB、二世代交互書き込み。保存対象は`PGRF` Graph IRであり、`RITE0400` bytecodeではない。
- Acceptance: 48kHz stereo、32-frame block、初期グラフで30分間のcallback overrun 0、グラフ切替時の無音ブロック0、左右同一、MIDI/POTイベントの制御反映5ms以下を目標とする。測定方法と許容誤差を文書に記録する。

**Steps:**

- [ ] Obsidianの確定設計をリポジトリ内仕様へ転記し、XIAOがGraph IRを作り、Seed3がGraph IRをネイティブDSPへ変換する責務境界を明記する。
- [ ] 旧文書の「PicoRubyがSeed3上で動作する」「XIAOがオーディオを担当する」という記述を、`basic-oscillator-v4.md`では新設計へ更新する。
- [ ] `docs/modules/basic-oscillator.md`と`DESIGN-v3.md`には履歴文書であることと新仕様へのリンクだけを追加し、旧設計を現行仕様と誤読できない状態にする。
- [ ] Graph IR、フレーム、LED状態、オフライン挙動、QSPI形式、MIDI入力限定を実装仕様の受入条件として列挙する。
- [ ] `git diff --check`とリンク先の存在確認を行う。

**Verification:** `git diff --check`が成功し、旧文書を検索しても現行仕様としてSeed3上のPicoRubyを要求する記述が残っていないことを確認する。

**Review checkpoint A:** Graph IRへ進む前に、ハードウェアピン、電源、LED状態、オフライン動作、旧文書の境界を設計レビューする。ここでピンを変更する場合は、Task 2以降のすべての契約値を同じ変更に合わせる。

## Task 2: Graph IRとRuby DSLの共通契約を実装する

**Files:**

- Create: `firmware-xiao/mrbgems/partch-xiao/mrblib/partch/graph.rb`
- Create: `firmware-xiao/mrbgems/partch-xiao/mrblib/partch/graph_ir.rb`
- Create: `firmware-xiao/mrbgems/partch-xiao/test/graph_ir_test.rb`
- Create: `firmware-seed3/src/graph/graph_ir.h`
- Create: `firmware-seed3/src/graph/graph_ir.cpp`
- Create: `firmware-seed3/tests/graph_ir_test.cpp`
- Create: `test/fixtures/graph-ir/v1/basic_saw.json`
- Create: `test/fixtures/graph-ir/v1/basic_saw.bin`
- Modify: `firmware-seed3/tests/Makefile`

**Interfaces to define:**

- Ruby public API:

  ```ruby
  graph = Partch.graph do
    osc = oscillator(:saw, frequency_hz: 440.0)
    amp = gain(osc, level: 0.2)
    output(amp)
    pot(0).bind(osc, :frequency_hz, min: 40.0, max: 2000.0)
    midi.note_to(osc)
  end

  graph.apply!
  graph.install!
  ```

- Header: 32 bytes、`PGRF` magic、version `1`、header size `32`、generation `u32`、node/edge/parameter/binding count各`u16`、payload bytes`u32`、payload CRC32`u32`、flags`u32`。全フィールドlittle-endian、浮動小数点はIEEE-754 binary32 little-endianとする。
- Node record: 16 bytes。`node_id u16`、`type u8`、`flags u8`、`parameter_start u16`、`parameter_count u16`、`edge_start u16`、`edge_count u16`、reserved `u32`。
- Edge record: 8 bytes。`source_node u16`、`source_port u8`、`destination_node u16`、`destination_port u8`、reserved `u16`。
- Parameter record: 12 bytes。`node_id u16`、`parameter_id u16`、`value f32`、`smoothing_ms u16`、`flags u16`。
- Binding record: 20 bytes。`source_kind u8`、`source_index u8`、`target_node u16`、`target_parameter u16`、`min f32`、`max f32`、`curve u8`、`flags u8`、reserved 4 bytes。`flags & 0x01`を`offline_safe`とし、Seed3のXIAO offline modeで直接適用できるbindingだけに立てる。
- Node type IDs: oscillator `1`、mixer `2`、adsr `3`、lowpass `4`、gain `5`、stereo_output `6`。Waveform IDsはsine `0`、saw `1`、square `2`、triangle `3`とする。
- Parameter IDs: oscillatorはwaveform `1`/frequency_hz `2`/level `3`/gate `4`、adsrはattack `1`/decay `2`/sustain `3`/release `4`/gate `5`、lowpassはcutoff_hz `1`のみとし、resonance `2`は予約・拒否する。gainはlevel `1`とする。
- Validation: node ID重複、存在しない接続先、存在しないポート、DAGでない接続、NaN/Inf、範囲外パラメーター、上限超過、CRC不一致を拒否する。`offline_safe`はPOT sourceだけに許可し、targetはfrequency_hz、cutoff_hz、level、ADSRの連続値に限定する。node IDはRuby DSL生成時に1から連番とし、同じ定義から同じバイト列を得る。

**Steps:**

- [ ] Ruby DSLで初期6種類のノード、接続、パラメーター、4ポットバインディング、MIDI note bindingを固定容量のGraphオブジェクトへ構築する。ポットbindingには`offline: true`を指定でき、該当bitをGraph IRへ出力する。
- [ ] Ruby encoderとC++ decoderを同じフィクスチャへ合わせ、header、record順序、CRC、little-endianをクロスチェックする。
- [ ] C++側に`GraphView`、`GraphDefinition`、`GraphDecodeResult`、`GraphValidationResult`を追加し、audio callbackから呼ばない純粋なデコード・検証層にする。
- [ ] Ruby側で空グラフ、最大32ノード、最大32KiB、重複ID、循環、無効waveform、NaN/Infをテストする。
- [ ] C++側で分割入力ではなく完成payloadを対象に、正常系、短いheader、長いpayload、壊れたCRC、record境界切断、未知node typeをテストする。
- [ ] `basic_saw.bin`をRubyとC++の両方から検証する回帰テストを追加する。

**Verification:** `mise exec ruby@4.0.6 -- ruby -I firmware-xiao/mrbgems/partch-xiao/mrblib firmware-xiao/mrbgems/partch-xiao/test/graph_ir_test.rb`と`make -C firmware-seed3/tests test`で、同じGraph IRのCRCとnode構成が一致する。

## Task 3: XIAO–Seed3 UARTトランスポートとトランザクションを実装する

**Files:**

- Create: `firmware-seed3/src/link/link_protocol.h`
- Create: `firmware-seed3/src/link/link_frame.h`
- Create: `firmware-seed3/src/link/link_frame.cpp`
- Create: `firmware-seed3/src/link/link_session.h`
- Create: `firmware-seed3/src/link/link_session.cpp`
- Create: `firmware-seed3/tests/link_frame_test.cpp`
- Create: `firmware-seed3/tests/link_session_test.cpp`
- Modify: `firmware-seed3/Makefile`
- Modify: `firmware-seed3/tests/Makefile`
- Modify: `firmware-xiao/mrbgems/partch-xiao/mrblib/partch/link.rb`
- Create: `firmware-xiao/mrbgems/partch-xiao/test/link_test.rb`

**Wire protocol:**

- Message type `0x01 HELLO`、`0x02 HELLO_ACK`、`0x03 HEARTBEAT`、`0x10 GRAPH_BEGIN`、`0x11 GRAPH_DATA`、`0x12 GRAPH_COMMIT`、`0x13 GRAPH_ABORT`、`0x14 GRAPH_GET`、`0x15 GRAPH_READ_BEGIN`、`0x16 GRAPH_READ_DATA`、`0x17 GRAPH_READ_END`、`0x20 PARAM_SET`、`0x21 NOTE_EVENT`、`0x22 POT_EVENT`、`0x23 MIDI_EVENT`、`0x30 STATUS`、`0x7f ACK`、`0x80 ERROR`を予約する。
- `GRAPH_BEGIN` payloadは`generation u32`、`total_bytes u32`、`graph_crc32 u32`、`mode u8`（volatile `0`、install `1`）、reserved 3 bytes。`GRAPH_DATA`は`generation u32`、`offset u32`、最大512バイトのchunk。`GRAPH_COMMIT`は`generation u32`、`graph_crc32 u32`。
- `HELLO` payloadはendpoint version、最大Graph IR bytes、最大node count、XIAOの既知generation/CRCを含める。Seed3はactive generation、persisted generation、state、feature bitsを`HELLO_ACK`で返す。
- `HEARTBEAT`は100msごとにXIAOから送り、Seed3は最後の受信時刻を更新する。500ms受信できなければ`RUNNING_XIAO_OFFLINE`へ遷移する。3回連続でACKが返らない転送は失敗とし、現在のアクティブグラフを変更しない。
- `ACK`は対象sequence、status、detail codeを返す。同一sequenceの再送は副作用を一度だけにし、`GRAPH_DATA`の同一generation/offset/chunkは重複しても受け入れる。generationの飛び、offsetの不連続、COMMITのCRC不一致はstagingを破棄してERRORを返す。
- `PARAM_SET`はnode ID、parameter ID、target f32、ramp millisecondsを持つ。`NOTE_EVENT`はchannel、note、velocity、on/offを持つ。`POT_EVENT`はindex、normalized u16、sample counterを持つ。`MIDI_EVENT`は受信したMIDI status/data bytesとtimestampを持つ。

**Steps:**

- [ ] 既存USB `protocol/frame.*`と同じCRC・header規則を使う、UART用のtransport-neutral codecを作る。USB側の既存テストを壊さない。
- [ ] Seed3側のstaging transactionを実装し、BEGIN/DATA/COMMIT成功時だけ`GraphView`を次の層へ渡す。
- [ ] XIAO側Ruby APIに`Partch::Link.connected?`、`send_graph(graph, mode)`、`send_param`、`send_note`、`poll`、`status`を追加する。UARTのCRCと再送はRuby DSLから見えないようにする。
- [ ] HELLO、HEARTBEAT、ACK timeout、3回再送、duplicate、disconnect、再接続をホストテストする。
- [ ] UART未接続の状態でXIAOのREPLがブロックしないことをテストする。失敗は`Partch::LinkError`とし、音声側へ中途半端なグラフを送らない。
- [ ] 32KiB Graph IRを512バイトchunkで転送するテストを追加し、全chunkを受信する前のactive graphが変わらないことを確認する。

**Verification:** `make -C firmware-seed3/tests test`と`mise exec ruby@4.0.6 -- ruby -I firmware-xiao/mrbgems/partch-xiao/mrblib firmware-xiao/mrbgems/partch-xiao/test/link_test.rb`が成功し、故意のCRC破損と途中切断がactive graphへ影響しない。

**Review checkpoint B:** Graph IRのバイト列、UARTメッセージ、再送、generation、HELLO同期をレビューする。ここでwire formatを変更する場合は、Ruby fixture、C++ decoder、QSPI形式のすべてを同時に更新してから次へ進む。

## Task 4: Seed3のGraph ValidatorとネイティブDSP Runtimeを実装する

**Files:**

- Create: `firmware-seed3/src/audio/graph_engine.h`
- Create: `firmware-seed3/src/audio/graph_engine.cpp`
- Create: `firmware-seed3/src/audio/graph_workspace.h`
- Create: `firmware-seed3/src/audio/parameter_smoother.h`
- Modify: `firmware-seed3/src/audio/dsp_engine.h`
- Modify: `firmware-seed3/src/audio/dsp_engine.cpp`
- Modify: `firmware-seed3/src/main.cpp`
- Create: `firmware-seed3/tests/graph_engine_test.cpp`
- Create: `firmware-seed3/tests/parameter_smoother_test.cpp`
- Modify: `firmware-seed3/tests/dsp_state_test.cpp`
- Modify: `firmware-seed3/Makefile`

**Interfaces to define:**

- `GraphEngine::prepare(const GraphDefinition&, GraphWorkspace&)`はメインループ側でだけ呼び、検証済みの`GraphPlan`を固定容量workspaceへ構築する。成功時にgenerationとCRCを保持する。
- `GraphEngine::process(float** output, size_t frames)`は音声コールバックから呼ぶ唯一の処理入口とし、active planのノードをトポロジー順に処理する。`frames`は32を前提にし、左右の出力バッファを必ず埋める。
- planはactive/pendingの二つを持つ。pendingを構築し、オーディオブロック先頭でgenerationを確認して交換する。旧workspaceを再利用するのは、callbackが交換完了を通知した後だけにする。
- `ParameterSmoother`はtarget、current、ramp samplesを持ち、POT、MIDI、`PARAM_SET`の急変をサンプル単位に補間する。graph swapはブロック境界、parameter updateはaudio-safe command queue経由とする。
- 初期DSPはDaisySPのOscillator、ADSR、low-pass、gain、mixer、stereo outputを使う。Graph IRに存在しないnode typeやportはprepare時に拒否する。
- process中に`new/delete/malloc/free`、mutex、UART、USB、QSPI、printfを実行しない。callback duration、completed block count、overrun countは非同期メトリクスとして取得する。

**Steps:**

- [ ] 既存のグローバル`daisysp::Oscillator`と`DspState`の単一ノード前提を、Graph IRから構築する固定容量planへ置き換える。
- [ ] oscillatorの4波形、mixer、adsr、lowpass、gain、stereo outputを実装し、単一ボイスの入力と出力をテストする。
- [ ] active/pending workspaceの所有権とブロック境界交換を実装し、交換中に旧planを書き換えないことをテストする。
- [ ] frequency、waveform、gain、filter cutoff、ADSR gateをparameter smootherへ通し、サイン波から鋸波への切替でゼロ出力を挿入しないテストを追加する。
- [ ] callbackの固定容量とallocation禁止をテスト用のallocation probeで検査し、overrun counterをaudio block deadline超過時だけ増やす。
- [ ] `main.cpp`の既存audio initialization、48kHz、32-frame block、QSPI上のコードをSRAMへ移す既存機構を維持しながら、新GraphEngineをaudio callbackへ接続する。

**Verification:** `make -C firmware-seed3/tests test`でgraph、parameter、block swap、allocation禁止を通し、`mise run seed3:build`と`sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`でSeed3のQSPIリンクを確認する。

## Task 5: Seed3のポット、MIDI、状態LED、XIAO入力ルーターを実装する

**Files:**

- Create: `firmware-seed3/src/input/pot_input.h`
- Create: `firmware-seed3/src/input/pot_input.cpp`
- Create: `firmware-seed3/src/input/midi_input.h`
- Create: `firmware-seed3/src/input/midi_input.cpp`
- Create: `firmware-seed3/src/input/input_router.h`
- Create: `firmware-seed3/src/input/input_router.cpp`
- Create: `firmware-seed3/src/status/status_indicator.h`
- Create: `firmware-seed3/src/status/status_indicator.cpp`
- Modify: `firmware-seed3/src/main.cpp`
- Create: `firmware-seed3/tests/pot_input_test.cpp`
- Create: `firmware-seed3/tests/midi_input_test.cpp`
- Create: `firmware-seed3/tests/status_indicator_test.cpp`
- Modify: `firmware-seed3/tests/Makefile`

**Interfaces to define:**

- `PotInput`はSeed3 A0/A1/A2/A3を12-bit raw値からnormalized u16へ変換する。1kHz以下で走査し、2 LSB未満の変化を抑制して`POT_EVENT`をcontrol loopから送る。ADC値はaudio callbackへ直接渡さない。
- `MidiInput`はSeed3 D14/USART1_RXを31250 baud、8N1で読み、running statusを扱う。MVPではNote On/OffとControl Changeを意味付けし、未知のchannel/system messageはraw `MIDI_EVENT`としてXIAOへ渡す。
- `InputRouter`はXIAO接続時だけPOT/MIDIをUART TX queueへ入れる。未接続時は`offline_safe`なPOT bindingをSeed3のparameter queueへ入れ、それ以外のPOT bindingとMIDIイベントは送らない。再接続時にPOT1..4の現在値だけをsnapshot送信し、MIDIの過去イベントは再送しない。
- `StatusIndicator`はTask 1の状態表を実装し、Seed3 D0/PB12から既存`STATUS_LED`ネットを駆動する。LEDの点滅処理はaudio callback外で行う。
- MIDI THRUは`schematic/components/basic-oscillator-v4/midi.tsx`の回路から出る信号をそのまま通し、Seed3のD2/USART3_TXへ接続しない。

**Steps:**

- [ ] ADCの入力順序、基準電圧、raw-to-normalized変換、deadbandをfake ADCでテストする。
- [ ] MIDI running status、Note On velocity 0、Note Off、CC、realtime byte混在をテストする。
- [ ] UART送信停止、XIAO reconnect、POT snapshot、offline_safe POTのローカル適用、MIDIのファームウェア適用なしをfake linkでテストする。
- [ ] LED状態ごとの点滅周期と優先順位をfake clockでテストする。`STORAGE_ERROR`は`NO_VALID_GRAPH`より優先して表示する。
- [ ] `main.cpp`のmain loopへcontrol polling、ADC scan、MIDI parser、status updateを接続し、audio callbackと実行コンテキストを分離する。

**Verification:** Seed3テストが成功し、実機でA0〜A3の全域、MIDI INのNote On/OffとCC、THRUの独立通過、LEDの全状態を確認できる。

## Task 6: Graph IR用QSPI二スロット保存と起動復元を実装する

**Files:**

- Create: `firmware-seed3/src/storage/graph_store.h`
- Create: `firmware-seed3/src/storage/graph_store.cpp`
- Create: `firmware-seed3/src/storage/graph_boot.h`
- Create: `firmware-seed3/src/storage/graph_boot.cpp`
- Create: `firmware-seed3/tests/graph_store_test.cpp`
- Create: `firmware-seed3/tests/graph_boot_test.cpp`
- Modify: `firmware-seed3/src/platform/qspi_bytecode_device.h`
- Modify: `firmware-seed3/src/platform/qspi_bytecode_device.cpp`
- Modify: `firmware-seed3/src/main.cpp`
- Modify: `firmware-seed3/tests/Makefile`

**Storage format:**

- Slot headerは28 bytesの`PGST`形式とする。`magic`、format version、header size、generation、graph length、graph CRC、slot state（erased/prepared/committed）をlittle-endianで持つ。
- Slot Aはoffset `0x7a0000`、Slot Bは`0x7b0000`、各slotは64KiB。payloadは`PGRF` Graph IRを格納し、最大32KiBとする。QSPI capacity、DFUのアプリケーション範囲、書き込み時のSRAM relocationは既存実装の検証結果を維持する。
- install sequenceは、対象slot erase、prepared header、Graph IR payload、readback byte比較、CRC確認、committed stateの順に行う。最後のcommitted stateを書けなかった場合は新slotを無効とし、旧valid slotを維持する。
- 起動時は2slotを走査し、header、payload CRC、Graph IR validation、generationを確認して最大generationだけをロードする。valid slotが無い場合は`NO_VALID_GRAPH`、QSPI I/Oエラーは`STORAGE_ERROR`とする。

**Steps:**

- [ ] 既存`BytecodeStore`のQSPI device、SRAM relocation、readback検証を壊さない形で`GraphStore`を追加する。RITE header判定をGraph IR判定へ混ぜない。
- [ ] GraphStoreの正常install、A/B切替、世代比較、電源断相当のprepared slot、CRC破損、payload破損、両slot無効をfake QSPIでテストする。
- [ ] `GraphBoot`で保存Graph IRをロードしてGraphEngine::prepareへ渡し、prepareに失敗したslotはboot候補から除外する。
- [ ] `apply!`経路ではGraphStoreを呼ばず、`install!`経路だけがQSPIMaintenanceHooksを通ることをテストする。
- [ ] `main.cpp`のboot sequenceを、QSPILog初期化、valid graph復元、GraphEngine prepare、audio start、UART/USB control loopの順に整理する。
- [ ] QSPI保守中に音声を止める既存処理と、保守終了後のaudio再開・cache同期を維持する。

**Verification:** `make -C firmware-seed3/tests test`で全ストレージ異常系が成功し、電源断相当の中断後も旧valid graphが起動する。QSPI readbackのSHA-256とgraph generation/CRCを実機ログへ残す。

**Review checkpoint C:** GraphEngine、GraphStore、boot state、offline playbackをレビューする。保存グラフの検証失敗時に音声実行や既存slotを壊さないことを確認してからXIAOファームウェアへ進む。

## Task 7: XIAO RP2040のPicoRuby/R2P2制御ファームウェアを実装する

**Files:**

- Create: `firmware-xiao/README.md`
- Create: `firmware-xiao/ruby/boot.rb`
- Create: `firmware-xiao/mrbgems/partch-xiao/mrbgem.rake`
- Create: `firmware-xiao/mrbgems/partch-xiao/mrblib/partch.rb`
- Create: `firmware-xiao/mrbgems/partch-xiao/mrblib/partch/link.rb`
- Create: `firmware-xiao/mrbgems/partch-xiao/src/partch_xiao.c`
- Create: `firmware-xiao/mrbgems/partch-xiao/include/partch_xiao.h`
- Create: `firmware-xiao/test/partch_api_test.rb`
- Create: `lib/picoruby/build_config/r2p2-picoruby-xiao_rp2040.rb`
- Modify: `lib/picoruby/tasks/picoruby/r2p2.rake`
- Modify: `.mise.toml`

**Build and runtime interfaces:**

- R2P2 board selectorに`xiao_rp2040`を追加し、Pico SDKの`seeed_xiao_rp2040` board definition、RP2040、Cortex-M0+を使う。XIAOのD6/GP0をUART0 TX、D7/GP1をUART0 RXにする。PicoRubyのUSB CDC REPLはR2P2へ任せ、audio codec、PIO audio、WM8960をリンクしない。
- `partch-xiao` native extensionはUART初期化、nonblocking RX/TX ring buffer、CRC/frame encode/decode、100ms heartbeat、link stateを担当する。Ruby実行中でもUART queueが溢れた場合は古いPOTイベントを捨て、Graph transactionとACKを優先する。
- Ruby APIは`Partch.graph`、`Graph#apply!`、`Graph#install!`、`Partch.status`、`Partch.connected?`、`Partch.on_pot`、`Partch.on_midi`、`Partch.last_error`を提供する。通信失敗は例外またはstatus objectとしてREPLへ返し、失敗したグラフをactive graphと表示しない。
- XIAOはGraph IRのsource of truthをRubyで保持する。Seed3 HELLOでgeneration/CRCが一致すれば転送せず、XIAO側にgraphが無いかSeed3のstored generationだけが有効なら`GRAPH_GET`でSeed3からGraph IRを読み込み、input bindingを復元する。
- XIAO再接続時は、Seed3が先に現在のactive graph metadataを返す。ユーザーが新しい`apply!`または`install!`を明示していない限りSeed3の保存グラフを優先し、古いXIAO RAM状態で自動上書きしない。

**Steps:**

- [ ] `r2p2-picoruby-xiao_rp2040.rb`を既存`r2p2-picoruby-pico2.rb`と`r2p2-femtoruby-pico.rb`の構成から作り、shell、stdlib、peripherals、peripheral_utils、partch-xiaoだけを含める。
- [ ] `r2p2.rake`にXIAO boardのPico SDK定義、debug/prodのbuild path、`PICORB_BOARD=xiao_rp2040`を追加する。既存pico/pico2タスクの出力を変えない。
- [ ] C extensionでUART0とframe codecを実装し、Ruby層から音声サンプルやGPIOを操作できない設計にする。
- [ ] REPLからGraph DSLを評価し、`apply!`がSeed3のvolatile graphを更新し、`install!`が保存完了ACKまで待つことを実装する。
- [ ] HELLO/heartbeat、Seed3 status、POT_EVENT、MIDI_EVENT、GRAPH_READ_DATAをRuby schedulerへ接続する。
- [ ] XIAO単体でSeed3未接続のままR2P2 REPLが起動し、`Partch.connected?`がfalseを返すことを確認する。
- [ ] `mise` task `xiao:setup`、`xiao:build`、`xiao:flash`、`xiao:test`を追加する。Ruby実行時は`mise exec ruby@4.0.6`を使う。

**Verification:** `command -v ruby`と`ruby --version`でランタイムを確認後、`mise exec ruby@4.0.6 -- ruby --version`、`mise run xiao:test`、`mise run xiao:build`が成功する。生成物がRP2040向けで、Seed3用のDaisySP/mruby/c audio依存を含まないことを確認する。

## Task 8: XIAO–Seed3のエンドツーエンド同期とMVP操作を実装する

**Files:**

- Create: `firmware-seed3/tests/xiao_seed3_loopback_test.cpp`
- Create: `firmware-xiao/test/xiao_seed3_integration_test.rb`
- Create: `firmware-xiao/ruby/mvp_smoke_test.rb`
- Modify: `firmware-seed3/src/main.cpp`
- Modify: `firmware-xiao/mrbgems/partch-xiao/mrblib/partch.rb`
- Modify: `tools/partch-seed3/test/session_test.rb`
- Modify: `docs/modules/seed3-live-ruby-firmware.md`
- Create: `docs/modules/xiao-seed3-live-ruby-firmware.md`

**MVP scenario:**

- 起動時はSeed3が保存済みGraph IRを復元し、XIAOのHELLO前でも音声を出す。保存グラフが無ければ無音と`NO_VALID_GRAPH`を表示する。
- XIAOのR2P2 REPLでsine oscillatorを作り、`apply!`で発音する。frequencyとwaveform変更はparameter smoothingとblock swapで行う。
- `install!`後にSeed3を再起動し、QSPIから同じgeneration/CRCのグラフを復元する。XIAOを抜いても音声は継続し、LEDはoffline patternになる。
- XIAOを再接続するとHELLO/GRAPH_GETで状態を同期する。再接続後のポット変更とMIDI Note On/Offだけが新しいイベントとして適用される。
- invalid graph、CRC破損、ACK timeout、XIAO切断のどの場合も、直前のactive graphとlast valid QSPI slotを保持する。

**Steps:**

- [ ] fake UART上でXIAOとSeed3のboot、HELLO、heartbeat、graph apply、install、GRAPH_GET、reconnectを一つのテストシナリオにする。
- [ ] XIAO Ruby smoke scriptでsine、saw、square、triangleの各グラフをvolatile applyし、グラフ切替時にSeed3のactive generationが更新されることを確認する。少なくとも一つのPOT bindingを`offline: true`で定義する。
- [ ] `Partch.status`でconnected/offline、active generation、persisted generation、callback overrun、last errorを読めるようにする。
- [ ] POT1〜POT4をGraph bindingへ割り当て、全ポットの最小・中央・最大値がSeed3のparameter targetへ届くことを確認する。
- [ ] MIDI TRS入力のNote On/OffとCCをXIAO Ruby callbackへ届け、XIAOからSeed3の`NOTE_EVENT`/`PARAM_SET`へ戻す。
- [ ] 既存のSeed3 USB CLIはDFU、回復、status診断用として説明を更新し、日常のRuby操作経路をXIAO REPLへ変更する。

**Verification:** fake loopback tests、`mise run seed3:test`、`mise run seed3:host-test`、`mise run xiao:test`が成功し、MVP smoke scriptの各操作が同じGraph IR fixtureと一致する。

**Review checkpoint D:** XIAO REPLから実際に送られるgraph、Seed3のactive/persisted generation、切断・再接続時の優先順位、MIDI/POTの経路をレビューする。ここで「XIAO不在時に何をするか」が実装と文書で一致していることを確認する。

## Task 9: v4回路へXIAOリンクとSeed3状態LEDを追加する

**Files:**

- Create: `schematic/components/basic-oscillator-v4/xiao-seed3-link.tsx`
- Create: `schematic/contracts/basic-oscillator-v4-xiao-seed3-link.json`
- Create: `schematic/tests/basic-oscillator-v4/xiao-seed3-link.test.tsx`
- Modify: `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`
- Modify: `schematic/basic-oscillator-v4-panel-pcb.circuit.tsx`
- Modify: `schematic/components/basic-oscillator-v4/daisy-seed3-socket.tsx`
- Modify: `docs/superpowers/specs/2026-07-27-basic-oscillator-v4-tscircuit-design.md`

**Circuit contract:**

- XIAO接続は短い外部ハーネスまたは追加ヘッダーで行う3信号線`XIAO_TX`、`XIAO_RX`、`DGND`とし、MVPではXIAO自身をUSBから給電する。Seed3の3.3V UART信号へ5Vを接続しない。
- `XIAO_TX`はSeed3 socketのD1/USART3_RXへ、`XIAO_RX`はD2/USART3_TXへ接続する。Seed3 D2はMIDI THRU回路へ接続しない。
- `STATUS_LED`をSeed3 D0/PB12、既存の680Ω電流制限抵抗、パネルLEDへ接続する。現在の未接続netを残さない。
- POT1〜4はJ_PANELからSeed3 A0〜A3へ、MIDI RXはSeed3 D14/USART1_RXへ、AUDIO OUT L/RはSeed3 pin18/19へ接続する。既存のD29/D30 USB、VIN、AGND、DGNDを維持する。
- 回路テストはUART TX/RXの交差、共通DGND、3.3V domain、Seed3 D1/D2のMIDI THRU非接続、STATUS_LEDのSeed3 D0接続、既存J_PANEL契約を検証する。

**Steps:**

- [ ] XIAO link componentとピン名を追加し、機械的なXIAO搭載位置を固定する前に電気的な接続契約をCircuit JSONへ記録する。
- [ ] interface boardへlink header/test pointを追加し、短い配線でSeed3 D1/D2へ到達させる。
- [ ] panel/interface board間のSTATUS_LED接続をSeed3 D0へ追加する。
- [ ] tscircuitで未解決port、short、外部部品、D1/D2の誤接続、MIDI THRUのSeed3 TX接続を検出する。
- [ ] 回路図・PCB SVG snapshotを更新し、依存更新による差分と回路変更差分を分ける。

**Verification:** 次のコマンドが成功する。

```bash
mise run schematic:setup
mise exec node -- npm --prefix schematic run typecheck
mise exec node -- npm --prefix schematic run test:v4
mise exec node -- npm --prefix schematic run test:v4-circuits
```

`mise exec node`が利用できない環境では、`command -v node`と`node --version`を確認してから、リポジトリに固定された`schematic/package-lock.json`を使う`npm --prefix schematic`へ切り替える。

## Task 10: 実機フラッシュ、音声品質、障害復旧を検証する

**Files:**

- Modify: `firmware-seed3/flash-dfu.sh`
- Create: `firmware-xiao/flash.sh`
- Create: `docs/verification/xiao-seed3-mvp-checklist.md`
- Modify: `docs/modules/xiao-seed3-live-ruby-firmware.md`
- Modify: `docs/modules/seed3-live-ruby-firmware.md`

**Steps:**

- [ ] Seed3を`mise run seed3:build`でビルドし、`sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`、`make -C firmware-seed3/tests test`、`mise run seed3:host-test`を実行する。
- [ ] `firmware-seed3/flash-dfu.sh`へイメージ存在確認、DFU alt=0確認、ログ出力、SHA-256表示、`leave`後のUSB切断を維持し、新しいbin pathでも同じ検証を行う。
- [ ] XIAOをR2P2 prod buildで書き込み、USB CDC REPLに接続する。`Partch.connected?`、`Partch.status`、HELLO、heartbeatを確認する。
- [ ] ロジックアナライザーでXIAO D6/D7とSeed3 D1/D2を観測し、115,200 baud、8N1、TX/RX交差、heartbeat 100ms、500ms offline判定を確認する。
- [ ] XIAO REPLからsineを起動し、一定時間後にsawへ変更する。オーディオインターフェースへL/Rを録音し、切替時に無音ブロック、クリック、途切れが無いこと、L/Rが一致することを確認する。
- [ ] POT1〜POT4を個別に操作し、MIDI TRS Type AからNote On/OffとCCを入力する。入力イベントがRuby側へ到達し、MIDI THRUがファームウェア状態に関係なく通過することを確認する。
- [ ] `install!`後にSeed3だけを電源再投入し、保存Graph IRが発音することを確認する。QSPI slot generation、CRC、readback hashをログへ保存する。
- [ ] Seed3の電源を維持したままXIAOを抜き、発音継続、offline LED、`offline_safe` POTの直接反映、MIDI THRU継続、MIDIのファームウェア非適用を確認する。XIAOを戻してHELLO/GRAPH_GET、POT snapshot、新規MIDI/POTイベントのRuby反映を確認する。
- [ ] 故意にCRC不一致Graph IR、途中切断、prepared slot、両slot無効を作り、旧active graphまたは無音＋エラーLEDになることを確認する。
- [ ] 初期グラフで30分連続運転し、callback overrunが0、USB/UART処理による音声停止が0、RAM/CPU使用量が記録されることを確認する。

**Verification:** `docs/verification/xiao-seed3-mvp-checklist.md`の全チェックへ、日時、ファームウェアSHA-256、Graph generation/CRC、録音またはロジアナログへの参照、実機結果を記録する。音声品質の未確認項目を残した状態ではGateを通過させない。

## Task 11: 旧Seed3単体経路を整理し、設計・引き継ぎ文書を更新する

**Files:**

- Modify: `firmware-seed3/Makefile`
- Modify: `firmware-seed3/src/main.cpp`
- Modify: `.mise.toml`
- Modify: `docs/modules/seed3-live-ruby-firmware.md`
- Modify: `docs/modules/xiao-seed3-live-ruby-firmware.md`
- Modify: `docs/modules/basic-oscillator-v4.md`
- Modify: `docs/superpowers/specs/2026-08-15-xiao-seed3-live-ruby-bridge.md`
- Update: `/Users/asonas/Obsidian/asonas/projects/partch/XIAO RP2040とSeed3の分離アーキテクチャ.md`
- Create: `docs/superpowers/plans/2026-08-15-xiao-seed3-live-ruby-bridge.md`（本計画の実行チェックを更新）

**Steps:**

- [ ] Task 10の実機Gate通過後に限り、`PARTCH_SEED3_BOOT_DIAGNOSTIC`、`__wrap=__libc_init_array`、一時的なself-test、診断点滅を製品ビルドから外す。
- [ ] Seed3 USBのRITE/mruby/c経路を「DFU・復旧・診断用」と明記し、XIAO REPLが通常のRuby操作経路であることをREADMEとmodule docへ記録する。
- [ ] `mise` taskを`seed3:build/test/flash`、`xiao:build/test/flash`、`schematic:test`へ整理し、各taskが実際の生成物と一致することを確認する。
- [ ] Obsidianの設計書へ実装済みのwire format、ピン確定値、offline behavior、実機Gate結果、未実装範囲を追記する。
- [ ] 本計画の各checkbox、Gate、実行コマンド、実機結果を更新し、次回セッションが未完了タスクを一つに特定できる状態にする。
- [ ] `git diff --check`、全ホストテスト、Seed3テスト、回路テスト、ビルドを再実行する。

**Verification:** 実装済み・実機確認済み・将来拡張の3区分が各文書で一致し、旧Seed3単体設計を新構成の手順として誤って実行できない。コミットする場合はユーザーが指定したファイルだけを含め、コミットメッセージは英語かつConventional Commits形式を使わない。

## 最終受入条件

- XIAO RP2040のR2P2 USB REPLからRuby Graph DSLを評価できる。
- Ruby Graph DSLは決定的なGraph IRへ変換され、Seed3でCRC・長さ・構造検証を通過する。
- Seed3は48kHz stereo、32-frame blockでoscillator、mixer、ADSR、lowpass、gain、stereo outputをネイティブ実行する。
- Graph apply/installはactive graphを壊さず、ブロック境界切替とparameter smoothingで無音、クリック、途切れを発生させない。
- POT1〜POT4とTRS Type A MIDI INはSeed3で読み、XIAOのRuby処理へ渡せる。MIDI THRUは回路だけで通過する。
- `install!`で保存した最後のvalid Graph IRが、XIAO不在の電源投入でもSeed3から再生される。
- XIAO不在、再接続、invalid graph、CRC破損、QSPI中断、UART timeoutが状態LEDとstatusへ反映され、最後のvalid graphを保つ。
- 初期グラフ30分運転でcallback overrun 0、L/R同一、MVPチェックリストと実機ログが保存される。
- 旧Seed3単体PicoRuby実行の説明が現行手順から外れ、XIAO–Seed3分離構成がコード、回路、設計書、Obsidian記録で一致する。
