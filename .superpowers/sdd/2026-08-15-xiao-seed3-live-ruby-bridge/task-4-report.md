# Task 4 report

## 結果

Task 4 final reviewまでのCritical/Importantを反映した。
Task 2→4だけのclean index snapshotでhost tests、Seed3 firmware build、
QSPI map check、audio callback call graph checkまで成功した。

## clean dependency

- Task 4所有の`audio/sram_text.h`だけをSRAM配置macroとして使用し、後続Taskの
  `platform/sram_text.h`へ依存しない。
- callback経路からDaisySPとlibmへのcallを除くため、Task 4所有の
  `audio/sram_dsp.h`へ固定状態のoscillator、linear ADSR、one-pole lowpassを
  実装した。firmware/tests MakefileからDaisySP sourceとinclude依存を削除した。
- mainはTask 3の`link_frame.h`、`link_protocol.h`、`link_session.h`を明示includeし、
  clean Task 2→4 treeだけでUSART3 linkを構築する。

## ownershipとaudio-safe queue

- `GraphWorkspace`の`Available`、`Preparing`、`Pending`、`Active`、`Retiring`、
  `Released` atomic ownershipを維持し、callback参照中workspaceをmainが再利用
  できない。
- LinkSessionのcontrol/main contextはparameter/binding SPSC queueのproducer、
  audio callbackはconsumerである。legacy `DspCommand`はcallback内から同じ
  producer queueへ再投入せず、固定長boundary update配列へ変換する。
  GraphEngineはblock-boundary swapの直後、通常queue drainの前にこの配列を
  新active planへ適用するため、同時swapでlegacy更新が旧graphに残らない。
- parameter/binding queueの非finite入力またはcapacity超過は
  `rejected_parameter_updates` metricへ記録する。LinkAudioBridge callbackがvoidで
  LinkSessionから受理済みになっても、音声更新の消失はmetricで観測できる。
- GraphReady、Param、Note、Pot、MIDI callbackを`LinkAudioBridge`へ登録した。
  GraphReadyは検証済み`GraphView`をworkspaceへprepareし、Paramはparameter
  queue、Potはbinding queue、Noteとraw MIDI Note On/OffはMIDI note bindingの
  oscillator frequency/gateへ変換してbinding queueへ入る。
- integration testでGraph IR transfer→prepare→次blockのactive generation更新、
  PARAM、POT、NOTE、raw MIDIの各経路を確認した。

## production main境界

- Seed3 USART3をD1/PC11 RX、D2/PC10 TX、1,000,000 baud、8N1で初期化した。
- main loopのpolling receiveからTask 3 `FrameDecoder`と`LinkSession`を通し、
  GraphReady/Param/Note/Pot/MIDI callbackをaudio runtime boundaryへ接続した。
- UART decode、graph prepare、queue enqueueはaudio callback外で実行する。
- Task 5のADC POT scan、TRS MIDI RX parser、status LED、offline input routerは
  実装していない。

## callback SRAM safety

- callback clockは`System::GetUs()`を呼ばず、firmware initで有効化したDWT
  cycle counterをSRAM配置関数から直接読む。deadlineもSystemCoreClockから
  cycle単位で設定する。
- AudioCallback、DspState/DspEngine、GraphEngineのqueue drain、parameter適用、
  node処理、workspace swapを`.sram_text`へ配置した。
- callback内のDaisySP `Oscillator::Process`、`Adsr::*`、`tanf`、`memset`への
  到達を除去した。block末尾のzero fillはvolatile store loopで保持する。
- `make verify-task4`をfirmware Makefileへ追加し、clean firmware linkの成功後に
  QSPI map checkとaudio callback SRAM relocation checkを必ず連続実行する。
- `check_audio_callback_sram.sh`は`main.o`、`dsp_engine.o`、`graph_engine.o`の
  `.sram_text` relocationを走査し、直接callまたはdata参照がinternal RAM外へ
  出た場合に失敗する。clean ELFではrequired closureが
  `0x24000000`（clock）から`0x24000b48`（GraphEngine::process）に配置され、
  checkはPASSした。

## Graph IR契約

- SRAM-safe one-pole lowpassにresonance処理はないため、実装を拡張せず拒否契約を
  選択した。Task 2 `validate_graph`からlowpass parameter 2の受理を除き、Task 4
  `GraphEngine::prepare`とともに`UnknownParameter`で拒否する。
- XIAO Ruby DSLの実装済み`PARAMETER_IDS[:lowpass]`も`cutoff_hz=1`だけに限定した。
  `lowpass(..., resonance: value)`はGraph IRをencodeせず、`validate!`から
  `GraphValidationError`を返す。resonanceを省略したcutoff-only lowpassは維持する。
- Graph IR wire format、parameter record layout、`basic_saw` fixtureは変更して
  いない。専用GraphView回帰テストでvalidator側の拒否を確認した。
- 追跡済みspecとplanへ、全ノードの実装済みparameter IDとresonance拒否契約を
  明記した。

## テスト結果

- 対象host tests: GraphEngine 14件、ParameterSmoother 3件、
  LinkAudioBridge 2件、DspState 10件、Graph IR 9件、すべてPASS。
- 同時swap回帰は修正前に新active graphが無音となるRED、overflow回帰はmetricが
  0のRED、resonance契約回帰はvalidatorが`Ok`を返すREDをそれぞれ確認した。
- clean index snapshot `make -C firmware-seed3/tests ... test`: 76件PASS。
- clean index snapshot `make -C firmware-seed3 -j4 verify-task4`: PASS。
  同target内のQSPI map checkは`map check: PASS`、callback relocation checkは
  `audio SRAM check: PASS`。
- clean firmware memory result: SRAM 51,888 bytes、RAM_D2_DMA 16 KiB、
  QSPIFLASH 191,160 bytes。
- Ruby Graph IR resonance回帰は修正前に例外なしのREDを確認し、対象testは
  13 runs、42 assertions、Ruby全testは25 runs、92 assertionsでPASSした。
- Ruby契約修正後のC++対象testはGraphEngine 14件、Graph IR 9件PASS、
  clean firmware host full testは76件PASSした。
- shared dirty treeではTask 7側のchecksum/storage両`crc32.cpp`が同じ
  `build/crc32.o`を生成するためlink失敗した。Task 4のmain、GraphEngine、
  DspEngine、LinkAudioBridgeのARM compileは成功した。

## 未解決事項

- 実機でのUSART3 link、48 kHz/32-frame callback overrun、音声品質は未測定。
- SRAM-safe oscillator/linear ADSR/one-pole lowpassは現行host波形・graph testを
  通過したが、DaisySP実装との差を含む音響評価は未実施。
- lowpass resonanceは未実装であり、Graph IR validationとruntime prepareの
  両方で受理せず拒否する。
- Task 5 hardware input（ADC POT、TRS MIDI RX、LED、offline routing）は未実装。

## dirty変更の除外

既存のbytecode/protocol/storage、QSPI、USB、Ruby runtime、無関係docs、submodule、
build artifacts、source history削除、Task 7のmain/firmware Makefile/tests Makefile、
`platform/sram_text.h`を変更対象またはstage対象に含めていない。
今回の2つのMakefileはHEADからTask 4 hunkだけを再構成したblobをstageし、
作業treeの既存Task 7 hunkは変更していない。
既存untrackedの2026-08-15 planはGraph IR契約の該当行だけを変更した。
新規untracked fileはhunk単位で安全にstageできず、不完全なplanをcommitしないため、
plan全体をstageせず、変更は作業treeに残した。

## 最終追補

- Graph IR parameter一覧のlowpass契約を`cutoff_hz=1`のみに修正し、
  `resonance=2`は予約・拒否とTask 2 C++/Ruby/Task 4 runtimeの契約へ合わせた。
- `GraphEngine::process`で`boundary_update_count > 0`かつ
  `boundary_updates == nullptr`をcallback内で安全に拒否し、戻り値を`false`、
  rejected countと`rejected_parameter_updates` metricを件数分にした。
- `make -C firmware-seed3/tests graph_engine_test`で15件すべてPASSした。
- `mise exec ruby@4.0.6 -- ruby -I firmware-xiao/mrbgems/partch-xiao/mrblib
  firmware-xiao/mrbgems/partch-xiao/test/graph_ir_test.rb`で13 runs、42 assertions、
  failures 0、errors 0を確認した。
