# Task 4 report

## 結果

Task 4 scoped re-reviewのCritical/Importantを反映した。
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
  producer queueへ再投入せず、`apply_parameter_from_callback`でactive planへ
  直接適用し、queueのsingle-producer境界を維持する。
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
- `check_audio_callback_sram.sh`は`main.o`、`dsp_engine.o`、`graph_engine.o`の
  `.sram_text` relocationを走査し、直接callまたはdata参照がinternal RAM外へ
  出た場合に失敗する。clean ELFではrequired closureが
  `0x24000000`（clock）から`0x24000b00`（GraphEngine::process）に配置され、
  checkはPASSした。

## テスト結果

- 対象host tests: GraphEngine 14件、ParameterSmoother 3件、
  LinkAudioBridge integration 1件、DspState 9件、すべてPASS。
- clean index snapshot `make -C firmware-seed3/tests ... test`: 73件PASS。
- clean index snapshot `make -C firmware-seed3 -j4`: PASS。
- clean index snapshot QSPI map check: `map check: PASS`。
- clean index snapshot callback relocation check: `audio SRAM check: PASS`。
- clean firmware memory result: SRAM 50,904 bytes、RAM_D2_DMA 16 KiB、
  QSPIFLASH 190,920 bytes。
- shared dirty treeではTask 7側のchecksum/storage両`crc32.cpp`が同じ
  `build/crc32.o`を生成するためlink失敗した。Task 4のmain、GraphEngine、
  DspEngine、LinkAudioBridgeのARM compileは成功した。

## 未解決事項

- 実機でのUSART3 link、48 kHz/32-frame callback overrun、音声品質は未測定。
- SRAM-safe oscillator/linear ADSR/one-pole lowpassは現行host波形・graph testを
  通過したが、DaisySP実装との差を含む音響評価は未実施。
- lowpass resonanceは未実装であり、prepare時に受理せず拒否する。
- Task 5 hardware input（ADC POT、TRS MIDI RX、LED、offline routing）は未実装。

## dirty変更の除外

既存のbytecode/protocol/storage、QSPI、USB、Ruby runtime、docs、submodule、
build artifacts、source history削除、Task 7のmain/firmware Makefile/tests Makefile、
`platform/sram_text.h`を変更対象またはstage対象に含めていない。
mainと2つのMakefileはHEADからTask 4 hunkだけを再構成したblobをstageした。
