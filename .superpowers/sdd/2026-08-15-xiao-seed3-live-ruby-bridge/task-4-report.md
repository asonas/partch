# Task 4 report

## 結果

現行の Task 4 部分実装は、host 上の直接テストと既存 host suite を通過する
状態で収束した。Seed3 firmware の完全 link は、Task 3/周辺の既存 dirty
Makefile source が作る object 名衝突のため未完了である。

## 変更

- 固定容量の`GraphWorkspace`/`GraphPlan`を追加し、oscillator、ADSR、mixer、lowpass、gain、stereo outputをトポロジー順に実行する`GraphEngine`を実装した。
- `prepare`はGraphDefinitionのnode、port、parameter、DAG、stereo outputを検証し、active/pending workspaceをブロック境界で交換する。旧workspaceはcallback完了後にだけ`take_released_workspace`で再利用できる。
- `process`を48kHz/32-frame前提のaudio入口として固定容量処理にし、左右出力、swap時のブロック内クロスフェード、callback metrics、parameter update queueを追加した。
- `ParameterSmoother`でfrequency、waveform、level、filter cutoff、ADSR gateをサンプル単位に更新できるようにした。
- 既存の`DspState`/command queue APIを維持したまま、`DspEngine`の処理をGraphEngineへ委譲した。Task 3 `LinkSession::GraphReadyCallback`向けのmain-context境界を追加した。
- GraphEngine、ParameterSmoother、DspStateのhost testsと、Seed3/test MakefileのTask 4必要hunkを追加した。

## テスト結果

- `make -C firmware-seed3/tests graph_engine_test parameter_smoother_test`:
  成功。GraphEngine 9件、ParameterSmoother 3件。
- `make -C firmware-seed3/tests test`: 成功。全 target が exit 0。
- `git diff --check`: 成功。
- `mise run seed3:build`: 失敗。Task 4 の新規 source の compile は通過したが、
  `src/checksum/crc32.cpp` と `src/storage/crc32.cpp` が同じ
  `build/crc32.o` を生成し、次の link error になった。
  - `multiple definition of partch::checksum::crc32_iso_hdlc(...)`
  - `undefined reference to partch::storage::Crc32::Crc32()`
  - `undefined reference to partch::storage::Crc32::update(...)`
  - `undefined reference to partch::storage::Crc32::finish() const`
  - `undefined reference to partch::storage::crc32(...)`
- `sh firmware-seed3/tests/check_qspi_map.sh
  firmware-seed3/build/partch-seed3.map`: 未実行。上記 link failure により
  完成した map が得られないため。

## 未解決事項

- dirty baseline にある checksum source/object 名衝突は Task 4 の範囲外の
  ため変更していない。Seed3 firmware の完全 link と QSPI map check は
  この衝突の解消後に再実行が必要。
- 実機での48kHz/32-frame deadline、callback overrun 0、音声品質は未測定。

## dirty変更の扱い

Task 4に必要なファイルの必要hunkだけをstageする。既存のQSPI/mruby/USB、storage/protocol、docs、submodule、build artifacts、source history削除など、Task 4外のdirty/untracked変更はstageしない。
