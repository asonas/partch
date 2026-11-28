# Gamepad Chord Synth PoC

8BitDo Pro 3のボタンでキー内のダイアトニックコードを選び、左スティックでコードの質感を変えて、Seed3から和音を鳴らす試作である。
HiChordの演奏インターフェースを、ゲームパッドと自作の音源で組み直すことを目指す。

このPoCでは、ゲームパッドをMacで読む。
RP2350でのUSBホストは、演奏感とコードエンジンを確かめた後に差し替える。
最終的な構成は[Gamepad Chord Synth 設計メモ](./gamepad-chord-synth.md)で検討している。

## 構成

```
8BitDo Pro 3 --USB--> Mac（Ruby: tools/gamepad-chord） --USB MIDI--> Seed3（firmware-seed3-chord） --> Audio Out
```

| 構成要素 | 実装 | 責務 |
| --- | --- | --- |
| Seed3 | `firmware-seed3-chord/` | USB MIDIデバイスとして受けたノートを、6ボイスのポリシンセで鳴らす |
| コードエンジン | `tools/gamepad-chord/lib/gamepad_chord/chord_engine.rb` | 度数と修飾から構成音を決め、自動ボイスリーディングで配置する |
| スティック量子化 | `tools/gamepad-chord/lib/gamepad_chord/stick_quantizer.rb` | 左スティックを9ポジションに量子化する（半径と角度のヒステリシス付き） |
| 発音 | `tools/gamepad-chord/lib/gamepad_chord/performer.rb` | 入力の変化をNoteOn/NoteOffの差分にする。共通音は鳴らし続ける |
| HID読み取り | `tools/gamepad-chord/lib/gamepad_chord/hid.rb`、`bin/hid-dump` | hidapiで生のHIDレポートを読む |
| MIDI送信 | `tools/gamepad-chord/lib/gamepad_chord/core_midi.rb` | CoreMIDIでSeed3へ送る |

和音の組み立ては送信側で行い、Seed3は汎用のポリシンセに留める。
コードエンジン、スティック量子化、発音の3つは、gemにも入出力にも依存しない。
後でRP2350のPicoRubyへ移すためである。

ゲームパッドは、SDLなどで正規化された値ではなく、生のHIDレポートで読む。
RP2350のTinyUSBホストが受け取るのも同じレポートなので、Macで作った対応表を後で使い回せる。

## コードの割り当て

7つの度数ボタンは、キーのダイアトニックコード（I〜vii）を鳴らす。
どの物理ボタンをどの度数にするかは、対応表（`mappings/*.rb`）で決める。

| スティック | 修飾 |
| --- | --- |
| 中央 | ダイアトニックの三和音 |
| ↓ | 長三度と短三度を入れ替える（メジャーとマイナーの反転） |
| ↑ | sus4 |
| → | ダイアトニックの7th |
| ← | 転回（最低音を1オクターブ上げる） |
| ↗ | 9th |
| ↖ | add9 |
| ↘ | dim |
| ↙ | aug |

割り当ては`ChordEngine::MODIFIERS`の表にあり、演奏しながら入れ替える前提である。
発音はベース1音と上声部（最大5音）の合計6音以内に収まり、Seed3の6ボイスと一致する。

## 必要なもの

| 品目 | 用途 |
| --- | --- |
| Daisy Seed3 | 音源 |
| ブレッドボード | Seed3の設置 |
| 電解コンデンサ 10uF ×2 | 音声出力のAC結合 |
| 3.5mm TRSジャック（ブレイクアウト）またはミニプラグのケーブル | 音声出力 |
| アクティブスピーカー、オーディオインターフェースのライン入力等 | 試聴。Seed3の出力はラインレベルである |
| USBケーブル ×2 | Mac–Seed3、Mac–8BitDo Pro 3 |

Macとhidapi（`brew install hidapi`）、Rubyの`ffi` gemを使う。

## ブレッドボードの配線

Seed3はDaisy Seedとピン配置に互換性がある（[Basic Oscillator v4](./basic-oscillator-v4.md)）。

1. Seed3をブレッドボードの中央の溝をまたぐように挿す。
2. pin 18（Audio Out L）を10uFの+側へ、−側をジャックのTipへ接続する。
3. pin 19（Audio Out R）を10uFの+側へ、−側をジャックのRingへ接続する。
4. pin 20（AGND）をジャックのSleeveへ接続する。
5. Seed3のUSBをMacへ接続する。電源もこのUSBから取る。

ファームウェアは左右に同じ信号を出すので、モノラルで聞くときはLだけ配線すればよい。

## ビルドと書き込み

```sh
mise run chord:test    # ボイス割り当てとRubyの単体テスト
mise run chord:build   # Seed3用ファームウェアのビルド
mise run chord:flash   # Seed3をSTM32 ROM DFUに入れてから書き込む
```

DFUには、BOOTを押したままRESETして入れる。
`dfu-util -l`に`@Internal Flash /0x08000000`が出ることを確かめてから書き込む（[Seed3 Live Ruby Firmware](./seed3-live-ruby-firmware.md)）。

書き込み後にSeed3を再起動すると、MacからUSB MIDIデバイスとして見える。
`tools/gamepad-chord/bin/play --list-midi`で、送信先に`Daisy`を含む名前が出ることを確かめる。

v5.1のファームウェア（`firmware-seed3/`）とは別物なので、v5基板で使うときは`mise run seed3:flash`で書き戻す。

## 実機での確認手順

段階ごとに確かめる。前の段階が通らなければ、次へ進まない。

1. **Seed3の発音**: `tools/gamepad-chord/bin/play --demo`を実行し、I–vi–IV–V7…の進行が鳴ることを確かめる。MIDIを受けるたびにSeed3のLEDが点滅する。
2. **HIDレポートの採取**: Pro 3をMacへ有線でつなぎ、接続モードごとに次を行う。
   - `bin/hid-dump`で一覧を出し、`*`の付いたデバイスを探す。出ないモードは、そのモードがmacOSでHIDとして見えないことを意味するので、記録して次のモードへ進む。
   - `bin/hid-dump <番号> --log <モード名>.log`で開き、ボタンを1つずつ押す。スティックは上下左右に倒す。変化したバイトは`[..]`で表示される。
   - `*`付きで一覧に出るのに、ボタンを押しても何も表示されないモードがある。Switchモードのように、ホストからのハンドシェイクを受けるまで通常の入力レポートを送らない方式と考えられる。このスクリプトの不具合ではないので、記録して次のモードへ進む。
3. **対応表の作成**: 採取した結果から`mappings/example.rb`をコピーして`mappings/pro3-<モード>.rb`を作り、vendor_id、product_id、ボタンのビット、スティックのバイトを書く。
4. **演奏**: `bin/play --mapping mappings/pro3-<モード>.rb --key C`で演奏する。

Macのターミナルにゲームパッドの読み取りを許可するダイアログが出たら、許可する（システム設定の「入力監視」）。

## 未確認の点

- 8BitDo Pro 3のどの接続モードが、macOSで汎用のHIDとして読めるか。X-inputモードはHIDクラスではないため、hidapiでは読めない見込みである。
- Seed3の`MidiUsbHandler`（内蔵USB）とDFU書き込みが、同じUSBポートで問題なく切り替わるか。
- ボイスリーディングの重み（移動量と中央への引力の比）と、スティックのしきい値が、演奏して自然に感じられるか。

## 次の段階

- 入力側をRP2350へ移す。Pico 2でpico-pio-usbを使い、USB-Aメスのブレイクアウトにゲームパッドを挿す構成を第一候補とする。ネイティブUSBはログ用に残す。
- Mac経由のUSB MIDIに代えて、RP2350からSeed3のUSART3へMIDIバイト列を送る。Seed3側の変更は、受信の経路をUSB MIDIからUARTに替えるだけで済む。
- ストラムとアルペジオ、トリガーによる速さの制御を足す。
