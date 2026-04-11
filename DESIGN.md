# Partch - プロジェクト設計ドキュメント

> Rubyで書いて、マイコンで鳴らす。分散モジュラーシンセサイザー。

---

## プロジェクト概要

**Partch**は、複数のXiao RP2040マイコンを分散配置し、それぞれにRuby DSLで書いたパッチを書き込んで動かすモジュラーシンセサイザーシステム。

名前の由来：
- Harry Partch（微分音・自作楽器の先駆者）へのオマージュ
- モジュラーシンセの「パッチング」とかけている
- "patch"という言葉がコードとハードウェア両方の文脈で機能する

---

## コアコンセプト

### 設計思想

- **各マイコンが1つの役割を担う**（リードシンセ、ドラムシンセ、ミキサー等）
- **マイコン間の通信はアナログ信号（CV/オーディオ）またはMIDI**
- **Rubyで音楽的なロジックを記述する**（ハードウェアの詳細はC/Rustが担う）
- **コードとシンセの境界を溶かす体験**がメインの価値

### 既存モジュラーシンセとの差異

| 比較軸 | Eurorack | Partch |
|---|---|---|
| 波形定義 | 回路固定 | Rubyコードで自由に定義 |
| 拡張方法 | モジュールを買い足す | コードを書く／マイコンを追加 |
| MIDI連携 | 専用変換モジュールが必要 | USB MIDIをネイティブで扱える |
| コスト | 1モジュール1〜数万円 | 1マイコン約1,000〜1,500円＋周辺回路 |
| 参入障壁 | ハードウェア知識 | Rubyが書ければ始められる |

**注意**: 安さは本質的なメリットではない。時間コストや周辺回路のコストを含めると既製品と大差ない場合もある。本質的な差別化は**プログラマブルであること**。

---

## システムアーキテクチャ

### 全体構成

```
[MIDIコントローラー]
        │ MIDI (USB or TRS)
        ▼
[MIDI Router Xiao]
   ├──→ [Lead Synth Xiao]  ← lead.rb   (ch.1)
   ├──→ [Drum Synth Xiao]  ← drum.rb   (ch.10)
   └──→ [Bass Synth Xiao]  ← bass.rb   (ch.2)
              ↓ アナログ音声 (CV/Audio)
         [Mixer Xiao]      ← mixer.rb
              ↓
           [Amp/Speaker]
```

### 各マイコンの役割

- **MIDI Router**: MIDIを受け取りチャンネルで各マイコンに振り分け
- **Lead/Bass/Drum Synth**: 専用音源。MIDIを受け取り音声をアナログ出力
- **Mixer**: 複数の音声入力をミックスして出力

### マイコン間通信

- **音声**: アナログCV信号（3.3V基準またはEurorack互換±5V）
- **制御**: UART/I2Cでデジタルパラメータ転送
- **同期**: マスタークロック信号を1本配線（サンプルレートずれ防止）

---

## Ruby DSL 設計

### 基本的なパッチ記述

```ruby
# sine.rb - サイン波オシレーター
osc = Osc.new(:sine, freq: 440)
Pin[:OUT0].write(osc)

# mixer.rb - 2ch ミキサー
mixer = Mixer.new
mixer.add(Pin[:IN_A], gain: 0.5)
mixer.add(Pin[:IN_B], gain: 0.5)
Pin[:OUT0].write(mixer)

# lead.rb - リードシンセ
osc    = Osc.new(:sawtooth, freq: 440)
filter = Filter.new(type: :lowpass, cutoff: Pin[:ADC0])
adsr   = ADSR.new(a: 10, d: 100, s: 0.7, r: 200)
vca    = VCA.new(input: filter, env: adsr)

MIDI.listen(channel: 1) do |msg|
  vca.note_on(msg.note, msg.velocity) if msg.note_on?
  vca.note_off(msg.note)              if msg.note_off?
end

Pin[:OUT0].write(vca)

# drum.rb - ドラムシンセ
kick  = DrumVoice.new(:kick)
snare = DrumVoice.new(:snare)
hihat = DrumVoice.new(:hihat)

MIDI.listen(channel: 10) do |msg|
  case msg.note
  when 36 then kick.trigger(msg.velocity)
  when 38 then snare.trigger(msg.velocity)
  when 42 then hihat.trigger(msg.velocity)
  end
end

Pin[:OUT0].write(kick)
Pin[:OUT1].write(snare)
Pin[:OUT2].write(hihat)
```

### DSL設計方針

- RubyはDSL・設定層として機能し、C/Rust側のステートを操作する
- ピン定義 → モジュール定義 → 接続 の順で記述
- ADCピンの値（0.0〜1.0）をパラメータに直接マッピングできる

---

## 技術スタック検討

### マイコン比較

| | Xiao RP2040 | Teensy 4.1 |
|---|---|---|
| CPU | Cortex-M0+ 133MHz dual-core | Cortex-M7 600MHz |
| RAM | 264KB | 1MB（+外付け最大16MB） |
| 価格 | 約1,000〜1,500円 | 約3,000〜4,000円 |
| Audio Library | なし（自前実装） | Teensy Audio Library（強力） |
| Ruby実行 | PicoRuby/mruby対応 | 非対応（Arduinoベース） |
| ポリフォニー | 数声程度 | 12音（TSynth実績あり） |

**選択指針:**
- Ruby DSL・プログラマブルな設計を優先 → **RP2040 + PicoRuby**
- 音質・開発速度・既存エコシステムを優先 → **Teensy 4.1**

### 言語・ランタイム

#### アーキテクチャ（推奨）

```
┌─────────────────────────────────┐
│  Ruby DSL (PicoRuby)            │  ← 設定・パッチ記述
│  patch.rb                       │
└──────────────┬──────────────────┘
               │ C拡張API呼び出し
┌──────────────▼──────────────────┐
│  Synth Engine (C or Rust)       │  ← VCO/VCF/VCA/ADSR
│  - Biquad filter                │
│  - ADSR state machine           │
│  - Wavetable/オシレーター        │
└──────────────┬──────────────────┘
               │ RP2040 HAL
┌──────────────▼──────────────────┐
│  RP2040 Hardware                │
│  - ADC (ポテンショメーター)      │
│  - PWM/I2S (オーディオ出力)      │
│  - GPIO (ゲート/トリガー)        │
└─────────────────────────────────┘
```

#### C vs Rust

- **C**: PicoRubyとの親和性が高い。FFIが素直
- **Rust**: rp-halエコシステムが成熟。borrow checkerがDMAバッファの安全性を保証。dual-coreの安全な活用が可能

**Rustを選ぶ場合の推奨構成:**
- シンセエンジン本体はピュアRustで完結
- mrubyはDSL評価専用（FFIでC APIを呼ぶ）
- Core 0: Rustオーディオエンジン（DMA + 割り込み）
- Core 1: mruby評価（patch.rb読み込み・パラメータ更新）
- AtomicなパラメータストアでCore間通信

#### FPGAの位置づけ

- 現時点では採用しない
- RP2040のdual-coreで収まりきらない問題（ポリフォニー数・レイテンシ）が出たときに検討
- 採用するならRP2040（コントロールプレーン）+ FPGA（データプレーン）のハイブリッド構成

---

## Webエディタ（ブラウザからパッチを書く）

### 構成

```
[ブラウザ（Chrome）]
  Monaco Editor でRubyを記述
        │
        │ Web Serial API（サーバーレス）
        │
[Xiao RP2040]
  PicoRubyがevalして実行
```

### 必要なコンポーネント

1. **Monaco Editor**（VSCodeのエディタ部分）: Rubyシンタックスハイライト対応
2. **Web Serial API**（Chrome/Edge限定）: ブリッジサーバー不要でシリアルポートに直接接続
3. **マイコン側のeval受信機構**: シリアルからRubyコードを受け取って実行

```javascript
// Web Serial APIの最小構成
const port = await navigator.serial.requestPort();
await port.open({ baudRate: 115200 });
const writer = port.writable.getWriter();
await writer.write(new TextEncoder().encode(rubyCode));
```

### 発展的な機能

- リアルタイムプレビュー: Web Audio APIでブラウザ側でもシミュレート
- パッチの保存/共有: LocalStorageまたはサーバーにRubyコードをJSON保存
- 複数マイコン管理UI: どのマイコンにどのパッチを送るか選択

---

## 実装ロードマップ

### Phase 1: 最小構成で音を出す
1. PicoRubyをRP2040でビルドできる環境を作る
2. ADC読み取りのC拡張を1つ書いて `Pin.read` を動かす
3. PWMオーディオ出力でサイン波を鳴らす
4. フィルター・ADSRを追加する

### Phase 2: Webエディタ
1. Monaco EditorのHTMLを1ファイル作る
2. Web Serial APIでRP2040のシリアルに接続
3. 「実行」ボタンでコードを送信 → マイコンでeval

### Phase 3: 分散構成
1. 2台目のマイコンを追加してアナログ信号でつなぐ
2. MIDIルーターを実装
3. ミキサーマイコンを追加

### Phase 4: Partch DSLの整備
1. Osc / Filter / ADSR / VCA / Mixer APIを固める
2. ドキュメント化
3. パッチの保存・共有機能

---

## 参考・類似プロジェクト

- **TSynth**: Teensy 4.1ベースのDIYポリシンセ。12音ポリ、部品コスト約$99
- **HAGIWO**: Xiao RA4M1でEurorack VCOを$9で実現したDIY事例
- **VCV Rack**: ソフトウェアモジュラーシンセ。信号グラフの参考実装として
- **PicoRuby**: RP2040向けmruby実装
- **rp-hal**: Rust on RP2040のHALクレート

---

## 未解決の設計課題

- [ ] マイコン間の電圧レベル統一（3.3V基準 vs Eurorack互換±5V）
- [ ] サンプルレート同期の具体的な実装
- [ ] mruby GCがオーディオループを止めないための設計
- [ ] MIDIの受け取り方（USB MIDI vs TRS MIDI）
- [ ] Rubyランタイムをどのマイコンまでのせるかのトレードオフ
- [ ] アナログ→ADC→処理→PWM→アナログ の1段あたりのレイテンシ測定
