# Partch

Rubyで書いて、マイコンで鳴らす分散モジュラーシンセサイザー。

## Basic Oscillator v5.1 firmware

- 対象ハードウェア: Basic Oscillator v5基板。v5.1はファームウェアのリリース名であり、基板リビジョンではない。
- XIAO RP2350: PicoRuby/R2P2でRuby DSLを実行し、Graph IRを生成してSeed3へ送る制御プレーン。
- Daisy Seed3: C++17とlibDaisy/DaisySPでGraph IRを実行するネイティブ音声プレーン。Seed3上ではRuby VMを実行しない。
- XIAOとSeed3の接続: Seed3 USART3（D1=RX、D2=TX）とXIAO UART0（D7=RX、D6=TX）を接続する。
- Seed3の書き込み: `BOOT_NONE`と標準`STM32H750IB_flash.lds`を使い、通常の内蔵Flash DFUで書き込む。
- Seed3のQSPI: ファームウェア実行領域ではなく、明示的なGraph `install!`の二世代永続化に限定する。将来のサンプル音声等は別アセット機能として設計する。

構成、ビルド、実機Gateは`docs/modules/basic-oscillator-v5-1-firmware.md`を参照する。

ルートの`firmware/`と以下のRP2040単体向け説明は、初期PoCおよび互換構成の記録として残している。

## プロジェクト概要

- ターゲットボード: Xiao RP2040（デフォルト）、Raspberry Pi Pico
- 言語: XIAO側PicoRuby/mruby/c（DSL層）+ Seed3側C++17（オーディオエンジン）
- オーディオコーデック: SparkFun WM8960 Audio Codec Breakout（24MHz水晶搭載）
- SDK: pico-sdk

## ディレクトリ構成

```
partch/
├── CLAUDE.md               - このファイル
├── DESIGN.md               - 設計ドキュメント（コンセプト、アーキテクチャ、ロードマップ）
├── .mise.toml              - mise設定（PICO_SDK_PATH、ビルド/フラッシュタスク）
├── .gitignore
├── lib/                    - 外部依存 (git submodule)
│   ├── pico-sdk/           - Raspberry Pi Pico SDK
│   └── mrubyc/             - mruby/c VM
├── firmware/               - Xiao RP2040 に書き込むファームウェア
│   ├── CMakeLists.txt      - CMakeビルド設定
│   ├── pico_sdk_import.cmake
│   ├── i2s.pio             - PIO I2Sドライバ（16-bit stereo）
│   ├── src/
│   │   ├── main.c          - エントリポイント、DMA、I2Sセットアップ
│   │   ├── oscillator.c/h  - ウェーブテーブルサイン波オシレータ
│   │   ├── wm8960.c/h      - WM8960 I2Cドライバ（PLL設定含む）
│   │   └── ruby_bridge.c/h - mruby/c VM統合
│   ├── ruby/
│   │   └── patch.rb        - Rubyパッチスクリプト（mrbcでバイトコードにコンパイル）
│   └── build/              - ビルド出力（.gitignore対象）
├── schematic/
│   ├── index.circuit.tsx   - 回路図（tscircuit、Xiao RP2040 + WM8960 + ヘッドフォンジャック）
│   ├── package.json
│   ├── tsconfig.json
│   ├── tscircuit.config.json
│   └── node_modules/       - (.gitignore対象)
└── docs/
    ├── parts-list.md        - 部品リスト（ADSR用ポテンショメータ、MIDI入力回路等）
    ├── datasheets/          - データシート・回路図PDF
    │   ├── WM8960_datasheet_v4.2.pdf
    │   ├── SparkFun_WM8960_Schematic.pdf
    │   ├── raspberry-pi-pico-datasheet.pdf
    │   ├── Seeed-Studio-XIAO-RP2040-v1.3-schematic.pdf
    │   └── XIAO-RP2040-pinout_sheet.xlsx
    └── mrubyc-rp2040-notes.md  - mruby/c統合の調査メモ
```

## ビルドとフラッシュ

```bash
# mise タスクを使用（推奨）
mise run build    # ビルドのみ
mise run flash    # ビルド + picotool で書き込み

# 手動ビルド
cmake -B firmware/build -S firmware
cmake --build firmware/build -j$(sysctl -n hw.ncpu)
```

ボード切り替え:
```bash
cmake -B firmware/build -S firmware -DPARTCH_BOARD=pico        # Raspberry Pi Pico
cmake -B firmware/build -S firmware -DPARTCH_BOARD=xiao_rp2040 # Xiao RP2040（デフォルト）
```

環境変数 `PICO_SDK_PATH` は mise が `.mise.toml` から自動設定する。

## 書き込み

picotool で BOOTSEL モード経由で書き込む（macOS のデバイスアクセス制限を回避）:
```bash
mise run flash
# または手動で: picotool load firmware/build/partch.uf2 -f && picotool reboot
```

## ハードウェア接続（Xiao RP2040 → SparkFun WM8960）

Xiao のシルク番号で指定。USB-C を上にして左列が 0-6、右列が 5V,GND,3V3,10,9,8,7:

| Xiao シルク | GPIO  | WM8960 ピン | 信号 |
|------------|-------|------------|------|
| 4          | GP6   | SDA        | I2C データ (I2C1) |
| 5          | GP7   | SCL        | I2C クロック (I2C1) |
| 6          | GP0   | DDAT       | I2S オーディオデータ |
| 8          | GP2   | BCLK       | I2S ビットクロック |
| 10         | GP3   | DLRC       | I2S L/Rクロック |
| 5V         | -     | VIN        | 電源 |
| 3V3        | -     | 3V3        | デジタル電源 |
| GND        | -     | GND        | グラウンド |

ヘッドフォン出力: WM8960 の HPL→ジャックL、HPR→ジャックR、GND→ジャックG

## 動作確認済みの構成

- I2S: PIO 16 BCLK/ch、LRCK LOW=Left
- WM8960: I2S フォーマット (FORMAT=10)、PLL有効（24MHz→11.2896MHz→44.1kHz）
- サイン波 440Hz 出力: 動作確認済み (2026-04-11)

## mruby/c 統合（動作確認済み）

### 初回セットアップ
```bash
# mruby/c の自動生成ファイルを作成（初回のみ）
cd firmware/lib/mrubyc && make autogen

# mruby 4.0 (HEAD) が必要（RITE 0400 バイトコード形式）
brew install mruby --HEAD
```

### Ruby パッチの書き方
`firmware/ruby/patch.rb` を編集:
```ruby
osc = Osc.new
osc.freq = 440
osc.play
sleep 2
osc.freq = 880
```

CMake が自動で `mrbc` を呼んでバイトコードにコンパイルし、ファームウェアに埋め込む。

### 重要な設定
- `MRBC_REQUIRE_32BIT_ALIGNMENT` 必須（Cortex-M0+ の非アラインメントアクセス防止）
- `MRBC_NO_TIMER=1`（DMA/PIO のクロックゲーティング競合を回避）
- mruby 3.x の mrbc は使えない（RITE 0300 形式で mruby/c が要求する 0400 と不一致）
- 詳細は `docs/mrubyc-rp2040-notes.md` を参照

## 回路図・基板設計（tscircuit）

`schematic/` ディレクトリで tscircuit を使って回路図・基板を管理する。最終的に JLCPCB 等で基板発注するため、製造可能な品質が必要。

```bash
# セットアップ（初回のみ）
mise run schematic:setup

# 開発サーバー起動（http://localhost:3020 で回路図をプレビュー）
mise run schematic:dev

# ビルド（エラーチェック）
cd schematic && npx tsci build
```

### ルール
- 素子は `tsci search` で探し、`tsci import` で JLCPCB 部品をインポートする
- 見つからない/ピン配置が不明な場合は独自定義せずユーザーに相談する
- 参照したデータシートは `docs/datasheets/` に保存する
- 各モジュールについてブレッドボード版と製造版の 2 種類の回路図を作成する
- 各モジュールの仕様を `docs/modules/<module-name>.md` に記述する
- 詳細は `.claude/rules/schematic.md` を参照
- tscircuit の構文・ワークフローは `schematic/.claude/skills/tscircuit/` にある
