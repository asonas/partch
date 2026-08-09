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

Seed3へ`mise run seed3:flash`で書き込み後、Audio LとAudio Rをオーディオインターフェースへ接続して440Hzを10秒録音する。録音の基本周波数を測定し、440Hzの±1Hz以内であること、無音区間・周期的なドロップアウト・左右差がないことを確認する。

実機録音と周波数測定は未実施であり、測定値は未確定である。ビルド時のメモリ使用量はFLASH 76760 B / 128 KB（58.56%）である。

## Gate 1

`mise run seed3:flash`を実行し、`dfu-util`の書き込みコマンドまで到達したが、`No DFU capable USB device available`で停止した。Seed3のDFU書き込み、録音、周波数測定、左右差・ドロップアウト確認、3.5mmジャックからの連続発音確認は未実施である。Gate 1は未承認であり、物理確認が完了するまでTask 2へ進まない。
