# Basic Oscillator v5.1 firmware

Basic Oscillator v5.1 firmwareは、Basic Oscillator v5基板で動作するRP2350とSeed3の対になるファームウェアである。
基板のリビジョンはv5のまま、ファームウェアのリリースをv5.1として扱う。

## 構成

| 構成要素 | 実装 | 責務 |
| --- | --- | --- |
| XIAO RP2350 control firmware | `firmware-xiao/`、`lib/picoruby/` | PicoRuby/R2P2、USB CDC REPL、Ruby DSL、Graph IR生成、Seed3とのUART通信 |
| Seed3 DSP firmware | `firmware-seed3/` | Graph IR受信、ネイティブDSP、ポット／MIDI入力、音声出力、Graph IR永続化 |

RP2350とSeed3は1,000,000 baud・8N1のUARTで通信する。
RubyコードそのものやRuby VMの状態は送らず、音声グラフをノード、パラメータ、接続へ変換したGraph IRを送る。
`apply!`は揮発適用、`install!`はSeed3のQSPIへGraph IRを二世代で保存する操作である。

## ビルドとテスト

v5.1全体を検証する。

```sh
mise run v5-1:test
```

両方のファームウェアをビルドする。

```sh
mise run v5-1:build
```

個別に扱う場合は次のタスクを使う。

```sh
mise run xiao-rp2350:build
mise run xiao-rp2350:flash
mise run seed3:build
mise run seed3:flash
```

XIAO RP2350のUF2は`lib/picoruby/build/r2p2/picoruby/xiao_rp2350/prod/`、Seed3のバイナリは`firmware-seed3/build/partch-seed3.bin`へ生成される。

## 実機確認

ビルド成功と実機確認は別のGateとして扱う。

1. RP2350とSeed3をそれぞれ書き込み、両方を再起動する。
2. USB CDC REPLで`Partch.connected?`が`true`になることを確認する。
3. RubyからGraphを`apply!`し、Seed3のステレオ出力から発音することを確認する。
4. Graphを`install!`してSeed3を再起動し、保存したGraphが復元されることを確認する。
5. ポットとMIDI入力を操作し、Seed3からRP2350へイベントが届くことを確認する。

詳細な通信仕様とSeed3の状態表示は[Seed3 Live Ruby Firmware](./seed3-live-ruby-firmware.md)を参照する。
