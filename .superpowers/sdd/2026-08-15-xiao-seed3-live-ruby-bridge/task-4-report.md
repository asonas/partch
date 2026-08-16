# Task 4 report

## 結果

Task 4のレビュー指摘を反映し、Task 2→4だけのclean index snapshotで
host tests、Seed3 firmware build、QSPI map checkまで成功した。

## clean dependency

- Task 4所有の`audio/sram_text.h`を追加し、GraphEngine、DspEngine、mainが
  後続Taskの`platform/sram_text.h`なしでビルドできるようにした。
- mainへ`link/link_protocol.h`を明示includeし、`GraphMode`の推移的include依存を
  解消した。
- firmware MakefileへDaisySP Utility include pathを追加し、clean treeで
  `oscillator.cpp`が`dsp.h`を解決できるようにした。
- tests MakefileへGraphEngineとParameterSmootherのTask 4 hunkだけを追加し、
  clean `make test`から両testをコンパイル・実行するようにした。

## ownershipとruntime境界

- `GraphWorkspace`にatomic ownership stateを持たせ、`Available`、`Preparing`、
  `Pending`、`Active`、`Retiring`、`Released`をcallbackとの間で遷移させる。
- pending切り離し、retiring中、release直前、released回収前にmain側の
  `prepare`が同じworkspaceへ書き込めない回帰テストを追加した。
- 未回収のreleased workspaceがある間は次のswapを保留し、release slotを
  上書きしない。
- `GraphPlan`へbindingとparameter既定`smoothing_ms`を保持し、固定容量の
  binding input queueからaudio側parameterへ反映する境界を追加した。
  Task 5のhardware input処理は追加していない。
- lowpass resonanceは実装済みと扱わず、prepare時に明示的に拒否する。
- node edge rangeの重複と未所属edgeを拒否する。

## callback

- firmware初期化時に48 kHz、32 frameから算出したdeadlineとmicrosecond clockを
  DspEngineへ設定する。
- AudioCallback、DspState/DspEngine処理、GraphEngineのparameter/binding drain、
  node処理、workspace swap、callback clockを`.sram_text`へ明示配置した。
- ARM objectのsymbol tableで上記Task 4 callback経路が`.sram_text`に入ることを
  確認した。

## テスト結果

- clean index snapshot対象test: GraphEngine 14件、ParameterSmoother 3件PASS。
- clean index snapshot `make -C firmware-seed3/tests test`: 72件PASS。
- clean index snapshot `make -C firmware-seed3`: 成功。
- clean index snapshot QSPI map check: `map check: PASS`。
- shared dirty treeのSeed3 buildは、Task 7側のchecksum/storage両`crc32.cpp`が
  同じ`build/crc32.o`を生成するobject名衝突でlink失敗した。Task 4のmain、
  DspEngine、GraphEngineのARM compileは成功した。
- shared dirty treeのfull host testは、Task 7側tests MakefileがLink testの
  compile行を削除しているため最後に停止した。Task 4だけのclean snapshotでは
  Link testを含めて新規BUILD_DIRから全件成功した。

## 未解決事項

- 実機での48 kHz/32-frame deadline、callback overrun 0、音声品質は未測定。
- lowpass resonanceは未実装であり、受理せず拒否する。
- POT/MIDI hardware input routingはTask 5の範囲として未実装。

## dirty変更の除外

既存のQSPI、USB、Ruby runtime、storage/protocol、docs、submodule、build artifacts、
source history削除、Task 7のmain/Makefile/tests Makefile hunk、
`platform/sram_text.h`はstageしていない。Task 4に必要なmainとMakefileのhunkだけを
分離してstageした。
