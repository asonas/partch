# PicoRuby (R2P2) 移行計画

## 背景

現在の Partch ファームウェアは mruby/c を使用している。Ruby スクリプト (`patch.rb`) を `mrbc` でバイトコードにコンパイルし、ファームウェアに埋め込んでビルドする方式。

この方式の問題:

- コードを1行変えるだけでもファームウェア全体を再ビルド + 再書き込みが必要（数十秒かかる）
- 対話的な実験ができない（音を聴きながらパラメータを調整するワークフローに不向き）
- Web Serial API でブラウザからコードを送る構想と相性が悪い

## 目標

PicoRuby の R2P2 (Ruby REPL on Pico) に移行し、以下を実現する:

1. Xiao RP2040 が起動すると picoirb（対話シェル）が立ち上がる
2. USB シリアルで接続して Ruby コードを直接入力・実行できる
3. ファームウェアの再書き込みなしにパッチを変更できる
4. 将来的に Web Serial API でブラウザから Ruby コードを送信・実行できる

## 現在のアーキテクチャ (mruby/c)

```
[ホスト PC]
    │ mrbc でコンパイル
    ▼
patch.rb → patch_bytecode.c (バイトコード)
    │
    ▼ ファームウェアに埋め込み
[Xiao RP2040]
    main.c
    ├── I2C → WM8960 初期化
    ├── PIO I2S + DMA ダブルバッファ → オーディオ出力
    ├── mruby/c VM 初期化
    │   ├── Osc クラス定義 (C 拡張)
    │   └── patch_bytecode 実行
    └── 無限ループ (DMA 割り込みでオーディオ継続)
```

### C 拡張で定義している Ruby クラス

```ruby
# 現在の Osc クラス API
osc = Osc.new
osc.freq = 440    # 周波数設定 (Hz)
osc.freq          # 周波数取得
osc.play          # オーディオ出力開始
osc.stop          # オーディオ出力停止
```

対応する C 実装: `firmware/src/ruby_bridge.c`

- `c_osc_new` - インスタンス生成
- `c_osc_set_freq` - ウェーブテーブルの phase_inc を設定
- `c_osc_get_freq` - 現在の周波数を返す
- `c_osc_play` - `audio_running = true`
- `c_osc_stop` - `audio_running = false`

## 重要な制約: RP2040 では femtoruby (mruby/c VM) のみ

R2P2 は2つの VM をサポートしている:

| VM | ベース | RP2040 | RP2350 (Pico 2) |
|----|--------|--------|-----------------|
| **femtoruby** | mruby/c | 対応 | 対応 |
| **picoruby** | mruby | 未対応 | 対応 |

RP2040 の 264KB SRAM では picoruby (mruby VM) は動作しない。femtoruby (mruby/c VM) を使う。現在の Partch も mruby/c を使っているため、Ruby 側の API は互換性がある。

### Xiao RP2040 の対応状況

R2P2 は Pico / Pico W のみ公式サポート。Xiao RP2040 は明示サポートされていないが、RP2040 チップ搭載のため `PICO_BOARD=seeed_xiao_rp2040` で原理的に動作する。ただし R2P2 の GPIO 初期化 (`gpio_init_safe`) が Pico 標準の 30 ピン構成を前提としているため、調整が必要。

## 目標アーキテクチャ (R2P2 femtoruby)

```
[ホスト PC / ブラウザ]
    │ USB シリアル (TinyUSB Dual CDC)
    │   CDC 0: picoirb シェル
    │   CDC 1: デバッグ出力 (デバッグビルドのみ)
    ▼
[Xiao RP2040 - R2P2 femtoruby]
    Core 0: picoirb (対話シェル) + mruby/c VM
    ├── Ruby コードを直接入力・実行
    ├── Osc クラス (mrbgem として実装)
    │
    Core 1: オーディオエンジン (C)
    ├── PIO I2S + DMA ダブルバッファ → オーディオ出力
    ├── リングバッファで Core 0 からコマンド受信
    └── スピンロックで Core 間排他制御
    
    起動時初期化 (C):
    ├── I2C → WM8960 初期化
    └── PIO + DMA セットアップ
```

### PSG gem をリファレンスにした Core 分離

R2P2 の `picoruby-psg` gem が Core 分離のリファレンス実装:
- Core 0 で Ruby VM (シェル/IRB) を実行
- Core 1 でオーディオ処理 (バッファレンダリング + 出力)
- リングバッファで Core 間の非同期コマンド伝達
- `spin_lock_claim_unused` で排他制御

## ハードウェア構成 (変更なし)

移行はソフトウェアのみ。ハードウェア接続は現在と同一。

### Xiao RP2040 → SparkFun WM8960

| Xiao シルク | GPIO | WM8960 ピン | 信号 |
|------------|------|------------|------|
| 4 | GP6 | SDA | I2C データ (I2C1) |
| 5 | GP7 | SCL | I2C クロック (I2C1) |
| 6 | GP0 | DDAT | I2S オーディオデータ |
| 8 | GP2 | BCLK | I2S ビットクロック |
| 10 | GP3 | DLRC | I2S L/R クロック |
| 5V | - | VIN | 電源 |
| 3V3 | - | 3V3 | デジタル電源 |
| GND | - | GND | グラウンド |

ヘッドフォン出力: WM8960 の HPL/HPR/GND をジャックに接続。

### I2S 設定

- PIO プログラム: `i2s.pio` (16 BCLK/ch, stereo)
- DMA: ダブルバッファリング (256 サンプル x 2)
- サンプルレート: 44,100 Hz
- ビット深度: 16 bit
- WM8960 PLL: 24MHz 水晶 → 11.2896MHz MCLK → 44.1kHz

### WM8960 I2C 設定

- アドレス: 0x1A
- フォーマット: I2S (FORMAT=10)
- PLL 有効 (24MHz 入力)
- ヘッドフォンアンプ出力

## mrbgem の構成

PicoRuby では C 拡張を mrbgem 形式で追加する。Partch 用の gem 構成:

```
mrbgems/picoruby-partch-osc/
  mrbgem.rake              # gem 定義
  include/partch_osc.h     # C ヘッダ
  mrblib/osc.rb            # Ruby 側のクラス定義
  src/osc.c                # VM 振り分け (#include で mrubyc 版を選択)
  src/mrubyc/osc.c         # mruby/c VM 用の C ブリッジ (既存の ruby_bridge.c を流用)
  ports/rp2040/
    osc_port.c             # I2S PIO + DMA セットアップ
    wm8960.c               # WM8960 I2C ドライバ
    i2s.pio                # PIO プログラム
```

R2P2 の CMakeLists.txt が `mrbgems/*/ports/rp2040/*.c` を GLOB で自動収集するため、`ports/rp2040/` にファイルを置くだけでビルドに含まれる。

ビルド設定 (`build_config/r2p2-femtoruby-pico.rb`) に追加:
```ruby
conf.gem core: 'picoruby-partch-osc'
```

## 移行ステップ

### Phase 1: R2P2 ビルド環境構築

1. picoruby リポジトリをクローン (`mrbgems/picoruby-r2p2` に R2P2 が含まれる)
2. まず `PICO_BOARD=pico` で標準ビルドを確認: `rake r2p2:femtoruby:pico:debug`
3. `PICO_BOARD=seeed_xiao_rp2040` に変更してビルドを確認
4. GPIO 初期化 (`gpio_init_safe`) の Xiao 対応調整
5. picoirb が USB シリアル (TinyUSB CDC 0) で動作することを確認

### Phase 2: picoruby-partch-osc gem 作成

1. `mrbgems/picoruby-partch-osc/` ディレクトリ構成を作成
2. 既存の `wm8960.c/h` を `ports/rp2040/` に配置
3. 既存の `oscillator.c/h` を `ports/rp2040/` に配置
4. 既存の `i2s.pio` を `ports/rp2040/` に配置
5. `src/mrubyc/osc.c` で Osc クラスの C ブリッジを実装 (既存の `ruby_bridge.c` を流用)
6. Core 1 でオーディオエンジンを動作させる実装 (PSG gem を参考)
7. `build_config/r2p2-femtoruby-pico.rb` に gem を追加

### Phase 3: picoirb で音を出す

1. R2P2 起動時に WM8960 + I2S を Core 1 で自動初期化
2. picoirb で `osc = Osc.new; osc.freq = 440; osc.play` を入力して音が出ることを確認
3. リアルタイムに周波数を変更できることを確認

### Phase 4: Web Serial 対応

1. ブラウザから Web Serial API で TinyUSB CDC 0 (picoirb) に接続
2. Monaco Editor で Ruby コードを記述・送信
3. パッチの保存・読み込み機能

## メモリレイアウト (R2P2 femtoruby on RP2040)

R2P2 の RP2040 版メモリ割り当て:

| 領域 | サイズ | 用途 |
|------|--------|------|
| C スタック (SCRATCH_Y) | 4 KB | メインスタック |
| Core 1 スタック (SCRATCH_X) | 2 KB | オーディオエンジン用 |
| Pico ヒープ | 1 KB | pico-sdk 内部 |
| **R2P2 ヒープ** | **約 184 KB** | mruby/c VM + picoirb + ファイルシステム |
| **合計** | **264 KB** | RP2040 SRAM 全量 |

184KB ヒープの中にオーディオバッファ (約 2KB) も確保する必要がある。将来的にフィルター (Biquad)、ADSR、複数オシレータを追加すると増加するが、現時点では余裕がある。

### Flash レイアウト

R2P2 は Flash の一部をファイルシステム (FAT) として使用:
- `FLASH_TARGET_OFFSET = 0x00140000` (1.25MB) 以降がファイルシステム
- Xiao RP2040 は 2MB Flash → 約 750KB がファイルシステムに利用可能
- Ruby スクリプトを Flash に保存して起動時に自動実行することも可能

### Pico 2 (RP2350) への将来的な移行

RP2350 なら SRAM 520KB で余裕が大幅に増える。さらに picoruby (mruby VM) も使用可能になり、より高機能な Ruby コードが実行できる。Pico 2 はピン互換なので既存回路がそのまま使える。

## 技術的な注意点

### Core 分離によるオーディオ安定性

R2P2 では PSG gem と同じパターンで Core を分離する:
- **Core 0**: picoirb (mruby/c VM) — Ruby コードのパース・実行
- **Core 1**: オーディオエンジン — PIO I2S + DMA ダブルバッファ

この分離により、Ruby の GC やコンパイル処理がオーディオ出力に影響しない。Core 間通信はリングバッファとスピンロックで実装する。

### USB の扱い

R2P2 は pico-sdk の `pico_enable_stdio_usb` を **無効化** し、代わりに TinyUSB の Dual CDC を直接制御する:
- **CDC 0** (`/dev/ttyACM0`): picoirb シェル
- **CDC 1** (`/dev/ttyACM1`): デバッグ出力

現在の Partch は `pico_enable_stdio_usb(partch 1)` を使っているが、R2P2 移行後は TinyUSB に切り替わる。`printf` デバッグ出力は CDC 1 に出る。

### Xiao RP2040 固有の調整

1. **GPIO 初期化**: R2P2 の `gpio_init_safe` は Pico の 30 ピンを前提。Xiao の 11 ピンに合わせて調整が必要
2. **BOOTSEL**: Xiao RP2040 では「B ボタン」を押しながら USB 接続でブートローダモードに入る
3. **I2C ポート**: Xiao は GP6/GP7 で I2C1 を使用（Pico のデフォルトは I2C0）

### mrbc が不要になる

R2P2 では picoirb がオンボードで Ruby コードをパース・実行するため、ホスト側の `mrbc` コンパイラは不要になる。CMakeLists.txt の `add_custom_command(... COMMAND ${MRBC} ...)` も不要。

## 進捗 (2026-04-14)

### 完了

- picoruby リポジトリのクローンとビルド環境構築
- R2P2 femtoruby for Pico のビルド成功を確認
- `picoruby-partch-osc` mrbgem の作成:
  - `mrbgem.rake` - gem 定義
  - `include/partch_osc.h` - ヘッダ (ピン定義、コマンドリングバッファ、オシレータ構造体)
  - `src/partch_osc.c` - VM 振り分け
  - `src/mrubyc/partch_osc.c` - mruby/c VM ブリッジ (Osc クラス、Partch モジュール)
  - `mrblib/osc.rb` - Ruby 側クラス定義 (note メソッド追加)
  - `ports/rp2040/partch_port.c` - Core 1 オーディオエンジン (PIO I2S + DMA + リングバッファ)
  - `ports/rp2040/partch_wm8960.c` - WM8960 I2C ドライバ
  - `ports/rp2040/i2s.pio` - PIO I2S プログラム
- R2P2 CMakeLists.txt に I2S PIO ヘッダ生成と include パスを追加
- build_config に gem を追加
- Partch gem 含む R2P2 のビルド成功 (UF2: 2.26MB)
- picogem_init.c に `mrbc_partch_osc_init` が正しく登録されることを確認

### 次のステップ

- Xiao RP2040 で実機テスト (BOOTSEL で書き込み → USB シリアルで picoirb 起動確認)
- picoirb で `Partch.init; osc = Osc.new; osc.freq = 440; osc.play` を実行して音が出ることを確認
- GPIO 初期化の Xiao 対応調整が必要な場合は対応

### ファイルの場所

- gem: `/Users/asonas/ghq/github.com/picoruby/picoruby/mrbgems/picoruby-partch-osc/`
- UF2: `/Users/asonas/ghq/github.com/picoruby/picoruby/build/r2p2/femtoruby/pico/debug/`

## 参考資料

- [picoruby/R2P2](https://github.com/picoruby/R2P2) - Ruby REPL on Pico
- [picoruby/picoruby](https://github.com/picoruby/picoruby) - PicoRuby 本体
- [picoruby/mrubyc-pico](https://github.com/picoruby/mrubyc-pico) - mruby/c の RP2040 サンプル
- RubyKaigi 2025: MicroRuby 発表 (hasumi)
- `docs/mrubyc-rp2040-notes.md` - 現在の mruby/c 調査メモ
