# Seed3 Task 7 引き継ぎ

更新日: 2026-08-14（実機DFUマップに合わせて追記）

> この引き継ぎに記載していた`0x7e0000`/`0x7f0000`の配置は、実機で確認したDaisy BootloaderのDFUマップ外だったため廃止した。現在の正しい配置はSlot A=`0x7a0000`、Slot B=`0x7b0000`である。実装・計画・設計書を優先すること。

## 再開地点

作業対象は既存のworktree `feature/seed3-firmware-design`である。

作業ディレクトリ:

```text
/Users/asonas/ghq/github.com/asonas/partch/.worktrees/feature/seed3-firmware-design
```

参照する正本は次の二つである。

- [`docs/superpowers/specs/2026-08-08-seed3-live-ruby-firmware-design.md`](../specs/2026-08-08-seed3-live-ruby-firmware-design.md)
- [`docs/superpowers/plans/2026-08-09-seed3-live-ruby-firmware.md`](../plans/2026-08-09-seed3-live-ruby-firmware.md)

現在はTask 7「二世代バイトコードストアと保守モード」の途中である。
コミットはまだ作成していない。

## 今回完了したこと

### CRC-32

- `firmware-seed3/src/storage/crc32.h`
- `firmware-seed3/src/storage/crc32.cpp`
- `firmware-seed3/tests/crc32_test.cpp`

CRC-32/ISO-HDLCの`"123456789"`に対して`0xcbf43926`になることを確認済みである。

### BytecodeStoreの初期実装

- `firmware-seed3/src/storage/bytecode_store.h`
- `firmware-seed3/src/storage/bytecode_store.cpp`
- `firmware-seed3/tests/bytecode_store_test.cpp`

現時点の実装には次がある。

- 28バイトの論理ヘッダーを各フィールド明示的にlittle-endianで直列化する。
- QSPIのSlot A/Bを`BytecodeDevice`抽象経由で扱う。
- 空のFlash、1世代保存、2世代保存を扱う。
- `inspect(current)`と`inspect(current, previous)`で世代を返す。
- `install`は対象スロットを消去し、preparedヘッダー、payload、読み戻し、committed状態の順に進める。
- `load`はpayloadを読み出してCRCを検証する。
- Slot A/Bのオフセットはそれぞれ`0x7a0000`と`0x7b0000`、サイズは各64 KiBである。

## 現在のテスト状態

最後に実行したコマンドは次である。

```bash
mise run seed3:test
```

結果は全体として失敗している。ただし、既存のファームウェアテスト、CRCテスト、BytecodeStoreの次の3テストは通過している。

```text
PASS blank_flash_has_no_current_slot
PASS installs_one_committed_generation
PASS installs_new_generation_in_other_slot_and_keeps_previous
```

失敗したテストは次である。

```text
FAIL ignores_newest_slot_when_payload_crc_is_corrupt
CHECK((current.slot_index) == (0u)) failed
```

このテストはSlot Bのpayloadを1バイト破損させ、CRCが不一致になった最新世代を無効としてSlot Aへフォールバックすることを期待している。

## 未適用の修正

失敗原因は確認済みである。
現在の`BytecodeStore::inspect`はヘッダーだけを検査し、payloadのRITEヘッダーとCRCを検証していない。
そのため、破損したSlot Bもcommittedヘッダーだけで最新世代として採用されている。

直前のセッションでは、次の方針で修正するところまで相談したが、ユーザーの再起動要請で中断した。

1. CRCをチャンク単位で継続計算できる補助APIまたは内部関数を追加する。
2. `inspect`で各committed slotのpayloadを読み、RITE形式とCRCを検証する。
3. CRC不一致のslotを無効として、もう一方の有効な世代を返す。
4. 大きなpayload全体をスタックへコピーしない。

この修正はまだファイルへ適用されていない。

## 次に行う順序

1. 上記のCRC破損テストをGreenにする。
2. 次の失敗テストを一つずつ追加する。
   - RITEバージョン不一致
   - prepared状態だけのslot
   - payload長がslot容量を超える、または読み出せないslot
   - 世代番号のwraparound
   - 各書き込み段階で電断した場合の復旧
3. `MemoryDevice`を実Flash相当の1から0だけの書き込み制約と故障注入に強化する。
4. `BytecodeStore`の保存順序と「旧committed slotを新slotのcommit完了まで保持する」性質を検証する。
5. `QspiBytecodeDevice`を追加し、次の物理範囲以外のread/write/eraseを拒否する。

```text
0x7a0000..0x7affff
0x7b0000..0x7bffff
```

6. QSPI容量が8 MiB未満の場合は書き込みを無効にする。
7. SRAM常駐のQSPI writer、保守モード、リンカーマップ検査を実装する。
8. その後に`ProtocolSession`の`Install`と起動時フォールバックへ接続する。

## 直近の確認済み状態

Task 7着手前の最後の統合確認は次のとおりである。

- `mise run seed3:host-test`: 30 runs, 86 assertions, 0 failures, 0 errors, 0 skips
- `mise run seed3:test`: Task 7着手前は全テスト通過
- `mise run seed3:build`: 成功（警告のみ）
- `sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`: PASS
- 既存の最新実機ファームウェアはQSPI `0x90040000`へ書き込み済み
- 既存ファームウェアのSHA-256は`c6a76f5376391b51b0ec386704c1cc0edbd754a796cd0b775aa16250bc5c5696`

このSHA-256のファームウェアはTask 7のストレージ実装をまだ含まない。
Task 7の変更を組み込んだビルドはまだ実機へ書き込んでいない。

人間による既存Gateの確認結果は、計画書とモジュール文書に記録済みである。
音声、USB切断・再接続、REPL、100回更新時のcallback overrun測定は未確認のままである。

## 作業ツリー上の注意

次の変更は既存の作業として保持すること。

- `lib/picoruby`の変更
- `docs/superpowers/reviews/`
- `firmware-seed3/build/`
- 現在のTask 1から6までのSeed3実装変更

再開直後にリセット、clean、checkout、コミットを行わないこと。
まずこの文書と計画書を読み、CRC破損テストの修正から再開する。
