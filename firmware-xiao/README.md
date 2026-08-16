# XIAO RP2040 control firmware

`firmware-xiao/` は XIAO RP2040 上の PicoRuby/R2P2 制御面です。
USB CDC の REPL は R2P2 が提供し、`partch-xiao` は XIAO D6/GP0 を TX、D7/GP1 を RX として Seed3 と 1,000,000 baud・8N1 で通信します。
音声処理、オーディオ codec、ポット、MIDI TRS Type A の入力処理は Seed3 側の責務です。

## Ruby API

```ruby
graph = Partch.graph do
  osc = oscillator(:saw, frequency_hz: 440.0)
  output(gain(osc, level: 0.2))
end

graph.apply!   # 揮発グラフ
graph.install! # Seed3 の保存完了 ACK を待つ
```

`Partch.connected?`、`Partch.status`、`Partch.last_error` でリンク状態を確認できます。
`Partch.on_pot` と `Partch.on_midi` は Seed3 からのイベントを受け取ります。
Seed3 が接続されていなくても REPL は起動し、`Partch.connected?` は `false` のままです。

`ruby/boot.rb` を起動時スクリプトとして読み込むと、非ブロッキングのリンクポーリング用 Task を作成します。
XIAO用R2P2ビルドでは、`PartchXiao` native moduleの存在を条件に同じ`Partch.boot!`を標準起動処理から自動実行します。

native transportはUARTの4096バイトringを完全frame化してからRubyへ返します。
固定キューはcontrol 2 frame、Graph/high 2 frame、normal 2 frame、POT 4 frame（最大payload 520 bytes、1 frame 540 bytes）で、ACK・ERROR・HELLO_ACK・Graph frameをPOTより先に返します。
POTはsource indexごとに最新値へcoalesceし、満杯時は最古のPOTを破棄します。
CRC不一致・header/length不正・不完全frameはRubyへ渡しません。
このキューの固定領域は約6 KiBで、POT drop・CRC reject・coalesce counterを`PartchXiao.frame_dropped`、`PartchXiao.frame_crc_rejected`、`PartchXiao.frame_coalesced`から確認できます。

## ビルドと書き込み

```sh
mise run xiao:setup
mise run xiao:build
mise run xiao:test
mise run xiao:flash
```

書き込み前に XIAO を BOOTSEL モードへ入れてください。
実機の USB CDC REPL と Seed3 UART の接続確認は Task 8 のエンドツーエンド検証に含めます。

## Task 7 の境界

この段階では XIAO の Ruby API、UART transport、HELLO/heartbeat、Graph IR の volatile/install 転送、POT/MIDI イベントの Ruby callback までを提供します。
Seed3 からの保存グラフ復元 (`GRAPH_GET`)、再接続時の世代同期、Seed3 側 maintenance loop、QSPI の install 統合は Task 8 で接続します。
