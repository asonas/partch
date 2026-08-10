# Seed3 Live Ruby Firmware

## 目的

Daisy Seed3向けPoCの最初の実装として、既存のRP2040 `firmware/`を変更せず、Seed3ネイティブの48kHzステレオ発音と後続Taskのビルド入口を提供する。

## 依存関係

- `lib/libDaisy`: `3bd68f206ef91c8052503f1e363b7e08438c44f5`
- `lib/DaisySP`: `599511b740f8f3a9b8db72a0642aa45b8a23c3a3`

依存は`.gitmodules`のサブモジュールとして固定する。

## ビルドと書き込み

```bash
mise run seed3:build
mise run seed3:flash
mise run seed3:bootloader
```

ビルド成果物は`firmware-seed3/build/partch-seed3.bin`とする。

## ツールチェーン

| 項目 | 内容 |
| --- | --- |
| GNU Arm Embedded Toolchain | Arm GNU Toolchain 15.2.Rel1、`arm-none-eabi-gcc` 15.2.1、`arm-none-eabi-objcopy` 2.45.1.20251203 |
| `dfu-util` | 0.11 |
| `mise` | 2026.8.2 macos-arm64 (2026-08-05) |
| GNU Make | 3.81 |
| CMake | 4.4.2（miseが解決・インストール） |

## 発音仕様

- サンプルレート: 48kHz
- ブロックサイズ: 32
- 波形: サイン波
- 周波数: 440Hz
- 出力: 左右チャンネルへ同一信号
- 振幅: 0.2

## 配線

| Seed3基板端子 | 3.5mm TRS | 接続先 |
| --- | --- | --- |
| pin 18 AUDIO OUT L | Tip | オーディオインターフェース Line Input L |
| pin 19 AUDIO OUT R | Ring | オーディオインターフェース Line Input R |
| pin 20 AGND | Sleeve | オーディオインターフェースのsignal ground/shield |

TRS Sleeveの音声信号リターンはpin 20 AGNDへ接続し、pin 40 DGNDへ直接戻さない。
ただし、デジタルとアナログの基準電位を共有するため、Seed3 pin 40 DGNDとpin 20 AGNDはSeed3近傍の外部配線で接続する。

## 録音・測定方法

Seed3へ`mise run seed3:flash`で書き込み後、Audio LとAudio Rをオーディオインターフェースへ接続して10秒録音と測定を実施した。測定結果は440Hz ±1Hz以内（具体的な小数値は未記録）で、発音中の途切れ・ドロップアウトはなく、Audio L/Rの左右差もなかった。3.5mmジャックからスピーカーへ連続出力した。ビルド時のメモリ使用量はFLASH 76760 B / 128 KB（58.56%）である。

## Gate 1

`mise run seed3:flash`は、修正後の`-d 0483:df11`で`File downloaded successfully`まで到達した。`leave`後の`get_status`は終了コード2になったが、DFUデバイスは通常起動へ移行した。

人間確認結果:

- 10秒録音を実施し、発音中に音が途切れなかった。
- 録音周波数は440Hz ±1Hz以内（具体的な小数値は未記録）。
- Audio L/Rに左右差がなかった。
- 3.5mmジャックからスピーカーへ連続出力できた。

Gate 1は承認済み。録音ファイルの保存場所は実機確認者のローカル記録を参照する。

## Gate 2

`PARTCH_SEED3_SELF_TEST`をビルド時だけ有効にしたファームウェアを書き込み、起動時から5秒後までの遷移を確認した。DFU転送は`File downloaded successfully`まで到達し、`leave`後の`get_status`は終了コード74になったが、Seed3は通常起動へ移行した。

人間確認結果:

- 起動時から440Hzサイン波が出力された。
- 5秒後に880Hzノコギリ波へ遷移した。
- 遷移時に無音、クリック、途切れがなかった。
- Audio L/Rの出力が同じだった。

Gate 2は承認済み。

## Gate 3

### QSPI XIPビルド

アプリケーションはDaisy Bootloaderの予約領域を避け、QSPIの`0x90040000..0x907DFFFF`へリンクする。
カスタムリンカースクリプトのQSPI領域は次のとおりである。

```ld
QSPIFLASH (rx) : ORIGIN = 0x90040000, LENGTH = 0x7A0000
```

`mise run seed3:build`、`sh firmware-seed3/tests/check_qspi_map.sh firmware-seed3/build/partch-seed3.map`、`make -C firmware-seed3/tests test`を実行した。
ビルドとマップ検査は成功し、ホストテスト24件もすべて成功した。
QSPIアプリケーションのサイズは77240バイトで、SHA-256は次のとおりである。

```text
12ec71866fe0aebca7b87564703d212648b714466c345d78dfc550d9672b2ee3  firmware-seed3/build/partch-seed3.bin
```

### Cortex-M7キャッシュ同期

最初のQSPIアプリケーションは無音だった。
`System::Init()`後にQSPI上の`AudioCallback`をSRAMへコピーしていたが、Cortex-M7のD-cacheとI-cacheを同期していなかったため、コピーした命令が命令フェッチ側から見えない可能性があった。
`CopySramText()`で32バイト境界へ範囲をそろえ、D-cacheのclean/invalidate、I-cacheのinvalidate、DSB/ISBを実行するよう修正した。
修正版を書き込んだ後、音声出力が復旧した。

### 実機書き込みと復旧

使用した固定Daisy Bootloaderは`lib/libDaisy/core/dsy_bootloader_v6_4-intdfu-2000ms.bin`で、SHA-256は次のとおりである。

```text
76296b6bd625e5e5dbeba2431619a0ed90ae2c0a3a99258df00a64a0b8b9ec35  lib/libDaisy/core/dsy_bootloader_v6_4-intdfu-2000ms.bin
```

STM32 ROM DFUでは、BOOTを押したままリセットして次のデバイスを確認した。

```text
[0483:df11] alt=0 @Internal Flash /0x08000000/16*128Kg
[0483:df11] alt=1 @Option Bytes /0x5200201C/01*128 e
```

`mise run seed3:bootloader`でDaisy Bootloaderを`0x08000000`へ書き込み、`File downloaded successfully`を確認した。
`leave`後の`get_status`終了コード74は、再起動によるUSB切断時に発生する既知の挙動として扱った。

Daisy BootloaderではBOOTを離してリセットし、次のQSPI DFU領域を確認した。

```text
[0483:df11] alt=0 @Flash /0x90000000/64*4Kg/0x90040000/60*64Kg/0x90400000/60*64Kg
```

次のコマンドでQSPIアプリケーションを書き込んだ。

```bash
dfu-util -d 0483:df11 -a 0 -s 0x90040000:leave \
  -D firmware-seed3/build/partch-seed3.bin
```

アプリケーションの`File downloaded successfully`を確認し、Seed3から音が出ることを確認した。

復旧試験では5バイトの一時的な無効イメージを`0x90040000`へ書き込み、アプリケーションを破損させた。
その後、同じDaisy Bootloader経路で正常版77240バイトを書き戻し、`File downloaded successfully`と音声復旧を確認した。
最後にBOOTを押したままリセットしてSTM32 ROM DFUへ入り、`mise run seed3:bootloader`を再実行してDaisy Bootloaderを書き直した。

Gate 3は承認済み。
