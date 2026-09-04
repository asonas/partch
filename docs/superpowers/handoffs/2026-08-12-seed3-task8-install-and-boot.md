# Seed3 Task 8 引き継ぎ

更新日: 2026-08-18

## 再開地点

作業対象は既存のworktree `feature/seed3-firmware-design`である。

作業ディレクトリ:

```text
/Users/asonas/ghq/github.com/asonas/partch/.worktrees/feature/seed3-firmware-design
```

参照する正本は次の二つである。

- [`docs/superpowers/specs/2026-08-08-seed3-live-ruby-firmware-design.md`](../specs/2026-08-08-seed3-live-ruby-firmware-design.md)
- [`docs/superpowers/plans/2026-08-09-seed3-live-ruby-firmware.md`](../plans/2026-08-09-seed3-live-ruby-firmware.md)

Task 7の実装とTask 8のホスト`install`、起動時フォールバックまで完了している。
コミットはまだ作成していない。
既存の作業ツリー変更、`lib/picoruby`、`firmware-seed3/build/`、`docs/superpowers/reviews/`を保持すること。

## 実装済みの範囲

### 二世代QSPIストア

- `BytecodeStore`はSlot Aの`0x7a0000`とSlot Bの`0x7b0000`を使用する。
- 各Slotは64 KiBで、preparedヘッダー、payload、readback検証、committed状態の順に保存する。
- CRC-32/ISO-HDLC、RITE 0400、世代番号を検証し、最新Slotが無効なら前世代へ戻す。
- CRC破損、RITE不一致、preparedのみ、短いpayload、世代wraparound、保存途中の失敗をホストテストで検証する。
- `QspiBytecodeDevice`は予約Slot内の完全な範囲だけを許可し、QSPI容量が8 MiB未満の場合は保存を無効にする。

### SRAM保守モード

- 音声ブロック境界で出力を無効化してからDMA、SAI、QSPI依存割り込みを停止する。
- 割り込みベクタを内部RAMへ移し、キャッシュを同期・停止してQSPIを間接モードへ切り替える。
- QSPIHandle、HAL_QSPI、GPIO、NVIC、SysTick、MDMA、仮想テーブルを`.sram_text`へ配置する。
- 書き込み後はQSPIをメモリマップモードへ戻し、ベクタ、キャッシュ、割り込み、音声を復元する。
- メモリマップモードまたは音声の復元に失敗した場合は復旧処理を試み、`StorageError`として返す。

### 起動フォールバック

- 起動時に世代の新しい順でpayloadを読み、mruby/cのシャドー評価とDSPコマンドcommitが成功した世代だけを採用する。
- 最新世代の評価に失敗した場合は前世代を試す。
- 両世代を採用できない場合は出力を有効化せず、USBプロトコルを待機する。
- `Status`の`last_error`に保存不在、保存エラー、評価エラーを反映する。

### ホストinstall

`partch-seed3 install PATCH.rb --device /dev/cu.usbmodem... --yes`は次の順で動作する。

1. 正本ソースをコンパイルする。
2. `LoadVolatile`を送り、デバイス評価が成功したことを確認する。
3. 現在のStatusを取得する。
4. 確認または`--yes`の後に、成功したpayloadのCRCを付けて`Install`を送る。
5. USB CDCを閉じ、同じデバイスパスの再接続を待つ。
6. 再接続後のCRCとinstalled generationを検証する。

Install中は音声停止と再起動が発生することをCLIに表示する。
ライブ評価に失敗した場合はInstallを送らない。

## 自動検証

最終回帰確認で次のコマンドを実行する。

```bash
mise run seed3:host-test
mise run seed3:test
mise run seed3:build
sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map
```

期待する結果は次のとおりである。

```text
34 runs, 108 assertions, 0 failures, 0 errors, 0 skips
ファームウェア側テスト全件 PASS
map check: PASS
```

最新バイナリ:

```text
firmware-seed3/build/partch-seed3.bin
size: 193896 bytes
sha256: 97bee9937ce4d5010fccce0dfe503291e10950c3afd5fb51f110ac5db95d3dec
QSPI load address: 0x90040000
```

マップ検査で確認する主要なSRAM配置は次のとおりである。

```text
QspiWriterRam::install       0x24000868
BytecodeStore::install       0x24000c48
load_persisted_bytecode      0x24000e50
HAL_QSPI_Init                0x240025b0
SysTick_Handler              0x240037d8
vtable for QspiBytecodeDevice 0x240038c0
```

## 実機Gate 6の現在地

実機のDaisy Bootloaderが列挙したQSPI DFUマップは次のとおりである。

```text
0x90000000..0x9003ffff  Bootloader予約領域
0x90040000..0x907bffff  DFUからアクセス可能なアプリケーション領域
```

## DFUモードの使い分け

Seed3では、STM32内蔵DFUとDaisy BootloaderのQSPI用DFUを区別する必要がある。
両者は同じUSB VID/PID（`0483:df11`）を使用するが、書き込み対象と操作手順が異なる。

### STM32内蔵DFU

BOOTを保持したままRESETを押し、RESETを離してからBOOTを離す。
ElectroSmith公式のDaisy Programmerが案内する手順であり、内蔵Flash上のブートローダーを書き込むときに使用する。

このモードでは、`dfu-util -l`に次のような対象が表示される。

```text
@Option Bytes   /0x5200201C/...
@Internal Flash /0x08000000/...
```

このモードの`@Internal Flash`は、QSPI上のアプリケーション領域ではない。
`0x90040000`へ配置するSeed3のQSPIアプリを書き込むときには使用しない。

### Daisy BootloaderのQSPI用DFU

RESETだけを押して再起動する。
Daisy Bootloaderの待機中は約2.5秒のLEDパルスが表示され、その間にDFUを受け付ける。
待機時間を延長する場合は、RESETを押し続けず、Bootloaderの待機中にBOOTを押す。

このモードでは、`dfu-util -l`に次のような対象が表示される。

```text
@Flash /0x90000000/64*4Kg/0x90040000/60*64Kg/0x90400000/60*64Kg
```

今回のアプリケーション書き込みと読み出しは、この`@Flash`を使用し、アドレスは`0x90040000`とする。

```bash
dfu-util -d 0483:df11 -a 0 \
  -s 0x90040000:leave \
  -D firmware-seed3/build/partch-seed3.bin
```

```bash
dfu-util -d 0483:df11 -a 0 \
  -s 0x90040000:32 \
  -U firmware-seed3/build/readback-32.bin
```

参照先は[ElectroSmith Daisy Programmer](https://flash.daisy.audio/)と[Daisy Bootloader公式ドキュメント](https://daisy.audio/tutorials/_a7_Getting-Started-Daisy-Bootloader)である。

## 2026-08-18のQSPI先頭読み出し

QSPI用DFUが`@Flash`として列挙された状態で、`0x90040000`から32 bytesを読み出した。
Upload自体は`Upload done`まで成功したが、実機の内容は生成物と一致しなかった。

実機から読み出した先頭16 bytesは次のとおりである。

```text
90 66 ab a0 a0 6f bf 16 37 f2 ee 60 82 bc e4 23
```

実験版バイナリの先頭16 bytesは次のとおりである。

```text
00 00 02 20 89 10 04 90 7d 10 04 90 7d 10 04 90
```

実験版は`0x90040000`にベクタテーブルを配置しているため、先頭一致が得られない現状では、Seed3が最新実験版を実行しているとは判断できない。
`Download done`はDFU転送が受理されたことを示すが、今回の読み出し結果からはQSPI内容の一致まで保証しない。

次は、書き込み先と読み出し先のアドレス解釈を、`0x90000000`、`0x90040000`、`0x90041000`の3地点で比較する。

`0x907e0000`以降を読み出そうとすると`Page at 0x907e0000 is not readable`となったため、旧Slot配置は実機マップ外と判断した。アプリケーション領域を`0x90040000..0x9079ffff`へ縮小し、Slot A/Bを`0x907a0000`/`0x907b0000`へ移す修正を適用済みである。

旧配置のバイナリはSeed3のDaisy Bootloader経由で`0x90040000`へ書き込み済みである。
`File downloaded successfully`と`Transitioning to dfuMANIFEST state`を確認した。
新規書き込み直後に保存済みSlotがない場合、起動時の音声出力は無音でUSB待機になる。

ただし、書き込み後にエージェント側では`/dev/cu.usbmodem*`と通常起動後のUSB CDCを検出できていない。
ユーザー確認でも音声は出力されず、Status取得も未確認である。
書き込み後の`dfu-util -l`でもデバイスは検出されなかった。

STM32 ROM DFUから固定Daisy Bootloaderを内蔵Flashへ再書き込みした。
`File downloaded successfully`まで確認し、`get_status`の終了コード74は再起動によるUSB切断時に発生した。
復旧後はQSPI DFU一覧を再取得でき、修正版バイナリを書き込んだ。
`File downloaded successfully`と`Transitioning to dfuMANIFEST state`を確認し、DFUからの離脱まで完了している。
こちらの環境では通常起動後のUSB CDCをまだ検出できていない。

修正版バイナリはサイズ193896 bytes、SHA-256は`97bee9937ce4d5010fccce0dfe503291e10950c3afd5fb51f110ac5db95d3dec`である。
旧配置のバイナリは実機DFUマップ外の`0x907e0000`以降を起動時に参照した可能性があるため、修正版を書き込むまで再利用しない。

次の順で実機確認を行う。現在は修正版書き込み後の通常起動とUSB CDC列挙の確認待ちである。

1. Bootloaderの待機中にBOOTを押して保持し、QSPI DFUが列挙されることを確認する。
2. Seed3が通常起動し、USB CDCが列挙されることを確認する。
3. USB CDC再接続後に`status`を取得し、保存不在時の`last_error`と無音を確認する。
4. 440 Hzサイン波を`LoadVolatile`で評価する。
5. `install --yes`で保存し、再起動後に同じCRCと世代で起動することを確認する。
6. 2回目のInstallでSlotが切り替わり、前世代が保持されることを確認する。
7. 書き込み途中のリセット、最新Slot破損、両Slot無効化で、それぞれ前世代復旧、無音USB待機、USBからの再インストールを確認する。
8. 通常のライブ更新とUSB切断では音声が継続し、Install中だけ音声が停止することを確認する。

実機確認では、録音、USB再接続、ブート結果、Slot破損方法、StatusのCRC・世代・エラー値をモジュール文書へ追記する。

## 関連文書

- [`docs/modules/seed3-live-ruby-firmware.md`](../../modules/seed3-live-ruby-firmware.md)
- [`docs/superpowers/handoffs/2026-08-12-seed3-task7-bytecode-store.md`](2026-08-12-seed3-task7-bytecode-store.md)
