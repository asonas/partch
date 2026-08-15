# Partch v3 - アーキテクチャ設計ドキュメント

> **履歴文書**：この文書はRP2350またはXIAO RP2040とDSPマイコンを分離する旧設計の経緯を記録する。現行のピン、Graph IR、UART、状態、オフライン動作、QSPI形式は、[XIAO RP2040とSeed3のLive Ruby Bridge実装契約](docs/superpowers/specs/2026-08-15-xiao-seed3-live-ruby-bridge.md)を参照する。

> Rubyで書いて、マイコンで鳴らす。制御とDSPを分離した分散モジュラーシンセサイザー。

---

## このドキュメントの位置づけ

`DESIGN.md` は Xiao RP2040 を単一チップで使い、Ruby DSL とオーディオエンジンを同じマイコンに同居させる初期構想（v1/v2 のハードウェア世代に対応）を記述している。v3 はその構想を発展させ、**「制御を担う Ruby マイコン」と「DSP を担う高性能マイコン」を物理的に分離する**方向への転換を扱う。本ドキュメントは v3 の設計判断とその根拠、移行の現実性を一次情報調査の結果とともにまとめたものである。

---

## v3 への転換理由

RP2040 を音源に使ううえでの本質的な制約は、Cortex-M0+ に浮動小数点演算器（FPU）が無いことにある。サイン波を一つ鳴らす程度なら問題にならないが、フィルタや複数オシレータ、エンベロープ、エフェクトを積み上げると、`float` 演算がソフトウェアエミュレーションになり処理が急速に重くなる。固定小数点で書き直すことで回避はできるものの、DSP の表現力と開発のしやすさを犠牲にすることになる。

一方で Partch の本質的な価値は「Rubyで音楽的なロジックを記述できること」にある。この価値はサンプル生成の内側のループではなく、周波数設定やパッチの結線、シーケンス、MIDI ハンドリングといった制御層でこそ発揮される。サンプルを生成する DSP のホットパスに動的言語のインタプリタを置く必然性は薄く、むしろ GC や VM のオーバーヘッドがリアルタイム性のリスクになる。

この二つの観察から導かれるのが、**制御層と DSP 層を別のマイコンに分離する**という v3 の中心的な設計判断である。Ruby が活きる制御層は引き続き RP2350 上の PicoRuby に任せ、重い DSP は FPU を備えた STM32H7 に任せる。これは「各マイコンが一つの役割を担う」という Partch のコアコンセプトそのものの延長であり、分散モジュラーという思想とも自然に噛み合う。

---

## システムアーキテクチャ

### 役割分担構成

```
[MIDIコントローラー]
        │ MIDI (USB or TRS)
        ▼
[RP2350 + PicoRuby/R2P2]   ← 楽器の「頭脳」: 制御・パッチ記述・MIDI・シーケンス
        │ I2C / SPI / UART でパラメータ転送（疎結合）
        ▼
[STM32H7 (Daisy Seed) + libDaisy/DaisySP]  ← 「声帯」: C++のリアルタイムDSP専用
        │ アナログ音声 (CV/Audio)
        ▼
   [Mixer / Amp / Speaker]
```

### 各チップの責務

- **RP2350（制御プレーン）**: PicoRuby/R2P2 を動かし、`patch.rb` を評価する。MIDI 受信、ノートのトリガー、ADC（ポテンショメータ）読み取り、シーケンス進行などを担い、確定したパラメータを DSP チップへ転送する。RP2350 は PicoRuby の公式サポート対象であり、現在進行中の R2P2 移行作業がそのまま活きる。
- **STM32H7 / Daisy Seed（データプレーン）**: libDaisy / DaisySP を用いた C++ のオーディオコールバックでサンプルを生成する。RP2350 から受け取ったパラメータをローカルな状態として保持し、48kHz（最大96kHz）でリアルタイムに音を出す。Cortex-M7 @ 480MHz、倍精度 FPU、512KB SRAM + 64MB SDRAM + 8MB QSPI フラッシュを備える。

### 二チップ間通信

RP2350 と STM32H7 は I2C / SPI / UART のいずれかで疎結合する。やり取りするのは「周波数」「カットオフ」「ゲート」といった制御パラメータであり、音声サンプルそのものは流さない。音声はあくまで STM32H7 のアナログ出力からモジュール間へ渡す。この分担により、制御の更新レートとオーディオのサンプルレートを独立に扱える。

---

## レイテンシと同期の考え方

Partch はモジュール間をアナログ音声（CV/Audio）でつなぐ設計を踏襲する。この前提のもとでは、モジュール間の伝送遅延は実質ゼロであり、ラグは知覚されるレベルにならない。レイテンシの発生源と概算は次のとおりである。

- **モジュール間伝送**: アナログ電圧で渡すため伝送遅延は無視できる。全デジタル（I2S/ネットワーク）伝送と異なりバッファ遅延が乗らない。
- **モジュール内のブロック処理**: 48kHz でブロックサイズ 32 サンプルなら 0.67ms、64 サンプルなら 1.33ms。オシレータからエフェクターへ二段重ねても合計 1〜3ms 程度で、人間の知覚閾値（おおむね 10ms 以下なら気にならない）に対して十分小さい。STM32H7 は処理に余裕があるためブロックを小さく取れ、レイテンシをさらに詰められる。
- **ADC/DAC 変換**: 各モジュールの入口・出口の変換に数サンプル。誤差レベル。

本当に注意すべきはレイテンシよりも**クロック同期**である。複数のオシレータを別チップで動かすと、それぞれのクロックがわずかにずれ、ユニゾン時に位相がドリフトしてうねりが出る。対策は v1 設計から引き継ぐ「マスタークロックを一本全モジュールに配線する」方式で、全チップが同じクロックでサンプルを刻めば位相がロックされる。STM32H7 は SAI のマスタークロック同期が RP2040 より素直に扱えるため、この点でも有利である。

---

## Daisy エコシステムの活用

STM32H7 の土台として Electrosmith 社の Daisy Seed とそのオープンソース資産を用いる。Daisy 系の資産はライセンスがクリーンで、Partch の「C/C++ オーディオエンジン + Ruby 制御層」という構成と相性が良い。

### 利用できる資産

- **libDaisy（HAL層、MIT）**: `DaisySeed::Init()` 一発で SDRAM・QSPI フラッシュ・コーデック（AK4556）経由の 24bit/48kHz オーディオ・USB を初期化し、`StartAudio()` で DMA ダブルバッファのオーディオコールバックに到達する。RP2040 で自作した I2S/PIO・WM8960 ドライバ相当が丸ごと不要になる。
- **DaisySP（DSPライブラリ、MIT、ハードウェア非依存）**: オシレータ、フィルタ（SVF 等）、ADSR、ドラム合成、物理モデリング（Karplus-Strong 等）、グラニュラーまで一通り揃う。STM32 非依存なので単体流用も可能。リバーブ等は別パッケージ `DaisySP-LGPL` 側にあり、ライセンスが分離している点に注意する。
- **ハードウェア**: 回路図 PDF（Rev5）は公開されているが、完全な PCB 設計ファイルは非公開である。したがって Seed を独自パネル/CV基板に「一つのモジュールとして載せる」構成が無難で、tscircuit 上では Seed を一コンポーネントとして配置することになる。

### STM32H7 オーディオの難所を肩代わりできる

STM32H7 でオーディオを自前実装する際の最難関は、Cortex-M7 の D-cache と DMA のコヒーレンシ問題である（DMA は発火するのにバッファがゼロになる、という事例が ST 公式フォーラムに多数報告されている。データ幅ミスマッチと MPU 設定が原因）。libDaisy はこの領域を検証済みで肩代わりしてくれる。素の CubeMX/HAL から書き起こすと、クロックツリー・SAI・FMC タイミング・キャッシュコヒーレンシの調整だけで数週間規模の沼にはまりやすい。

### 動的言語を載せた先例

Daisy 上で動的言語を動かした前例が既に存在し、Ruby ランタイム配置の手本になる。

- **CircuitPython** が Daisy Seed を公式サポートしている（2025年3月にマージ済み）。QSPI フラッシュから実行し、SDRAM を VM ヒープに使う方式で、これは Ruby VM の配置戦略の直接の参考になる。
- **ueForth（Forth）** はオンデバイス・ライブコーディングの実例で、動作中の Daisy に USB ターミナルから接続してパラメータを変更している。ただしスクリプトはネイティブ C++ の約4倍遅いという実測報告があり、リアルタイム DSP のホットパスにインタプリタを置くべきでないという v3 の判断を裏づけている。
- mruby/c・PicoRuby・Lua の Daisy 移植は前例がない。Partch が取り組めば新規性のある試みになる。

---

## Ruby を STM32H7 に載せる選択肢の評価

将来「制御も DSP も単一の STM32H7 に統合したい」と考えたときのために、Ruby ランタイムの STM32H7 移植の現実性を調査した。結論として、mruby/c 単体の移植は軽く、PicoRuby/R2P2 まるごとの移植は重い。

### mruby/c 単体 — 軽い（数日規模）

mruby/c 本家リポジトリの `hal/` には既に `stm32` ディレクトリが存在し、STM32 は公式サポート対象である（プロジェクトが Cypress PSoC + 九州工業大学発祥で ARM Cortex-M 系の HAL が手厚い）。`hal/stm32/hal.c` は標準の STM32Cube HAL API（`HAL_UART_Transmit` 等）しか使っておらず、ファミリ固有レジスタに触れていないため H7 でもそのまま動く。

ポートが実装すべき HAL 関数は `mrbc_hal_write` / `flush` / `abort` / `enable_irq` / `disable_irq` / `idle_cpu` と少数で、API 境界が薄い。移植に必要なのは UART ハンドルの差し替え、tick 供給を一行足す（stm32 HAL には SysTick から `mrbc_tick()` を呼ぶ実装が無いため）、`MRBC_REQUIRE_32BIT_ALIGNMENT` の有効化程度で、数日規模で済む。Partch は既に RP2040 で DMA/PIO IRQ 競合のため `MRBC_NO_TIMER=1` を採用しており、H7 でも同じ方針が自然である。フットプリント（RAM < 40KB、実用ヒープ 40〜100KB）は STM32H750 の潤沢なメモリに対して一切ボトルネックにならない。

### PicoRuby/R2P2 まるごと — 重い（数週間〜数ヶ月）

PicoRuby は mruby VM の上に picogems を積む構造で、ハードウェア依存は各 gem の `ports/<mcu>/` に隔離されている（現状 `rp2040 / esp32 / posix` の三つ）。STM32H7 移植は各 gem に `ports/stm32h7/` を足して STM32 HAL/libDaisy で同じ抽象関数を実装する作業になる。

公式サポートボードは pico/pico2 系（RP2040/RP2350）のみで、公式自身が contribution ページで「nRF52 や STM32 のような他の MCU への移植は significant undertaking である」と明言している。特に、RP2040 が内蔵フラッシュ上の FAT/littlefs を使うのに対し Daisy は外付 QSPI なので、ストレージのブロックデバイス層を差し替える必要があり、ここは前例がなく自前実装になる。`picoruby-machine` の `machine.c` には VM ランタイムの HAL そのものが同居しており、これが動いて初めて irb/shell が起動する。R2P2 の pico-sdk/CMake 前提を libDaisy（C++/Make）のビルドへ統合する作業も非自明である。ESP32 ポート（picoruby-esp32 / R2P2-ESP32）が非 RP2 チップ移植の唯一の先例だが、ESP32 は成熟した ESP-IDF に乗れた点で Daisy より条件が良かった。

---

## C++ ライブラリと Ruby の橋渡し

libDaisy / DaisySP は C++ であり、mruby/c や PicoRuby の C ブリッジから直接は呼べない。`extern "C"` でラップした薄い C-API レイヤを自前で用意するのが定石で、これは現行 Partch の `ruby_bridge.c` と同じ発想を C++ 版に適用するものである。

役割分担は「オーディオコールバック = C++ のネイティブ DSP、Ruby = 制御層」とする。Ruby 側は周波数設定・フィルタのカットオフ操作・パッチ結線といったパラメータ制御に留め、サンプル生成は DaisySP のブロックに任せる。Ruby から触る各 DSP ブロックを `osc_new` / `osc_set_freq` / `osc_process` のような `extern "C"` ハンドルとして公開する。

メモリ戦略としては、VM 本体とユーザ Ruby コードを QSPI フラッシュから実行し、VM ヒープを SDRAM に確保する（CircuitPython の Daisy 実装と同じパターン）。Cortex-M0+ で必須だった `MRBC_REQUIRE_32BIT_ALIGNMENT` は、M7 ではアラインメント制約が緩いため再検討の余地がある。

---

## 推奨アプローチ

1. **第一推奨は役割分担構成である。** STM32H7（Daisy）は libDaisy/DaisySP の C++ DSP 専用に徹し、Ruby は載せない。制御・パッチ記述は RP2350 + PicoRuby/R2P2 に任せる。これにより STM32 への Ruby 移植の重作業を完全に回避でき、各チップを得意分野に使える。進行中の R2P2 移行作業もそのまま活きる。
2. **単一 STM32H7 チップに Ruby を載せたくなった場合は、PicoRuby フル移植ではなく mruby/c 単体を `hal/stm32` で組み込む。** ほぼ完成しているため数日で済むが、PicoRuby の周辺 gem（gpio/i2c 等の Ruby API）は得られず、ペリフェラル制御は自前の C 拡張になる。
3. **PicoRuby/R2P2 を STM32H7 にフル移植するのは現時点で非推奨である。** 公式が significant undertaking と認め、Daisy/Cortex-M7 の前例がゼロで、ストレージ層は自前実装、ビルド統合も非自明であり、投資対効果が役割分担構成に大きく劣る。

---

## v3 第一実体としての basic oscillator v3 ボード（ハードウェア実装決定）

ここまでの設計議論で抽象的だった v3 アーキテクチャを、最初の物理ボードである **basic oscillator v3** に具体化した。本節はその構成決定と根拠、そして部品調達の現実をまとめる。

### 構成判断の経緯

basic oscillator は v1/v2 では「RP2040 が I2S で PCM5102A を鳴らす自己完結モジュール」だった。v3 では小型化（当初 6HP）と、開発時に頻繁な書き込みを楽にするための正面 USB アクセスを起点に検討を進め、次の順で方針が定まった。

1. 6HP 縦型レイアウトを試作。横幅は Xiao(17.8mm) が律速で、現実的下限は 5HP と判明。
2. USB を正面から挿したい要求から、Xiao のヘッダ実装は Thonkiconn が決める狭ギャップに収まらないことを確認。USB を基板辺から出す/サンドイッチ/垂直マウント等を比較。
3. 最終的に **Xiao をやめ、生 MCU + 基板実装の垂直 Type-C** とする判断。基板に本物のコネクタを載せ、パネル穴から正面に出すのが最もきれい。
4. DESIGN-v3 の役割分担思想（制御=RP2350 / DSP=STM32H7）に合わせ、basic oscillator v3 を**制御 RP2350 と DSP STM32H7 を一枚に統合した自己完結ボイス**として設計することにした。
5. DSP は Daisy Seed を一部品として載せず、**生 STM32H7 を直付け**する。Daisy Seed は比較的大きく、可能な限り小型に作りたいという意向による。本ドキュメント「推奨アプローチ」#1（Seed をモジュールとして載せるのが無難）に対する意図的な逸脱であり、設計リスクの上昇を承知のうえで採る。

### ボード構成

```
[MIDI/USB] ─▶ [RP2350A]  ──I2C/SPI/UART──▶ [STM32H750]  ──I2S──▶ [WM8731] ─▶ Audio Out
              制御/PicoRuby                  DSP/libDaisy           コーデック
              ポット×4 ADC                   SDRAM + QSPI
              USB-C(正面)                     USB-C(正面/書込)
```

- **制御プレーン**: RP2350A を生実装し、PicoRuby/R2P2 を動かす。ポット 4 個の ADC 読み取り、MIDI 受信、パッチ評価を担い、確定パラメータを STM32H7 へ転送する。USB-C を正面に出す。
- **DSP プレーン**: STM32H750IBK6 を **Daisy Seed Rev5 とピン互換になるようクローン**する。これにより libDaisy/DaisySP が無改造で動作し、SDRAM・QSPI・コーデック初期化・キャッシュ/DMA コヒーレンシといった難所を libDaisy に肩代わりさせる。64MB(相当) SDRAM、8MB QSPI フラッシュ、コーデックを伴う。
- **音声出力**: コーデック経由。v1/v2 の PCM5102A は使わず、Daisy 互換のため WM8731 を用いる。
- **二チップ連結**: RP2350 ⇔ STM32H7 を I2C/SPI/UART のいずれかで疎結合（音声サンプルは流さず制御パラメータのみ）。
- **物理**: 6HP は不可能。**10〜12HP / 4層 / インピーダンス制御**を前提とする。

### libDaisy 互換のための部品選定と調達の制約

Daisy とピン互換にする狙いの一方で、主要部品の調達に無視できない制約が判明した。JLCPCB 在庫を一次確認した結果は次のとおり。

| 役割 | 採用部品 | JLCPCB | パッケージ | 備考 |
|---|---|---|---|---|
| 制御 MCU | RP2350A | C42411118 | QFN-60 | PicoRuby/R2P2。在庫 7,892 |
| 制御フラッシュ | W25Q128JVSIQ | C97521 | SOIC-8 | RP2350 用 QSPI |
| DSP MCU | STM32H750IBK6 | C730200 | BGA-176 | Daisy 互換。在庫 1,875 |
| DSP SDRAM | IS42S32800J-7BLI | C2065206 | TFBGA-90 | **32MB/32-bit**。Daisy の AS4C16M32(64MB) は在庫 2 個で実質枯渇のため代替 |
| DSP フラッシュ | IS25LP064 | C27531352 | SOIC-8/WSON | 8MB QSPI |
| コーデック | WM8731 | C41511 | SSOP-28 | **AK4556 は EOL で JLCPCB 在庫なし**。Daisy Seed 1.1 が採用、libDaisy にドライバあり。Partch は WM8960 で近縁の知見あり |
| 水晶(DSP) | 16MHz | 未定 | 3225 | Daisy HSE = 16MHz |
| 水晶(制御) | 12MHz | C9002 | 3225 | RP2350 |
| USB-C(垂直) | TYPE-C 16PLC-H10.0 | C3151747 | 直立・H10.0 | 正面 USB |

重要な調達上の発見:

- **AK4556 コーデックは生産終了**で JLCPCB に在庫がない。これは Daisy 自身がコーデックを切り替えた理由でもある。よって Daisy Seed 1.1 と同じ WM8731 を採用し、libDaisy 側も WM8731 ドライバを使う。
- **Daisy 純正 SDRAM(AS4C16M32, 64MB) は JLCPCB 在庫が実質ゼロ**。同一バス幅(32-bit)の IS42S32800J(32MB) で代替する。容量は半減するが、libDaisy の SDRAM サイズは設定可能であり、長いディレイ/リバーブ用途を一段控えめにすれば許容できる。これが BOM 上の最大リスク。
- STM32H750 は **BGA-176** が必須。LQFP-100 版(VBT6)はフル 32-bit SDRAM FMC に必要なピン数が足りない。Daisy が BGA を選ぶ理由と同じ。

### 技術的リスクと留意点

- **SDRAM/FMC 高速バスのインピーダンス制御・長さ整合が最大の技術リスク**。tscircuit のオートルーターはこの領域に不向きで、6HP 試作ですら配線収束に苦労した実績がある。SDRAM バスは手配線、もしくは KiCad 併用を検討する必要がある。tscircuit 単独でフル Daisy クローンを完走できるかは未検証。
- **BGA-176 の JLCPCB PCBA 実装**（X線検査・歩留まり・コスト増）。Partch の従来基板（QFN/SMD 止まり）より一段難しい。
- **4 層スタックアップ**と、2 チップ分の複数電源レール（3.3V、STM32 コア VCAP、VDDA、RP2350 コア等）。
- 開発規模はフラッグシップ級で、数週間〜の見積り。

### 実装着手で判明した tscircuit 上の制約（2026-06-15 調査）

実際に v3 設計へ着手し、制御ブロック(RP2350)とコーデックブロック(WM8731)を tscircuit で完成・netlist 検証(0エラー)した。一方、STM32H750 + SDRAM の DSP ブロックに進む段階で、tscircuit でフル Daisy クローンを成立させるのが難しいことを示す具体的な壁が複数判明した。

- **BGA フットプリントが信頼できない**: `tsci import` で得た STM32H750IBK6 のフットプリントは **201 パッド**で、UFBGA176 の 176 ボールと一致しない。ボール名も A1〜R15 が並びグリッドが不整合。正しい BGA フットプリントは自前定義が必要。
- **機能名が無い**: 同フットプリントはボール座標(R15 等)しか持たず、PA0/FMC_xx 等の機能名が無い。データシートの TFBGA176 ボール表から 176 ボール分を手で対応づける必要があり、転記ミスのリスクが高い。
- **権威ネットリストへのアクセスが制限**: Daisy Seed Rev5 回路図 PDF は ST フォーラムのログイン必須。libDaisy の FMC/コーデックのピン定義ソースは GitHub API レート制限と未知のパス構成で即取得できず。SDRAM の FMC↔ボール対応を確定する一次情報が手元に揃わない。
- **SDRAM/FMC のルーティングが tscircuit の守備範囲外**: 32-bit パラレルバスのインピーダンス制御・長さ整合は、tscircuit のオートルーター(6HP 試作でも収束に苦労)では製造品質に届かない。これは独立した決定的ボトルネック。

結論として、**制御プレーン(RP2350)とコーデック(WM8731)・I/O は tscircuit で問題なく作れる**が、**STM32H750 + SDRAM の DSP コアは現状の tscircuit ワークフローでは製造可能品質に達しない**。DSP コアの実現方法を選び直す必要がある。現実的な選択肢は次の三つ。

1. **Daisy Seed をモジュールとして載せる**（DESIGN-v3 当初の推奨 #1）。2×20 ヘッダのフットプリントだけで済み、libDaisy 動作も保証。大型化するが BGA/SDRAM/配線の壁を全て回避。
2. **DSP コアだけ KiCad で設計**し、tscircuit 側は制御/コーデック/I/O のキャリアに徹する二ツール構成。bare STM32H750+SDRAM を貫けるが、二基板・二ツールの統合コスト。
3. **SDRAM を載せない LQFP STM32H750** に縮小（STM32H750VBT6, LQFP-100, 内蔵RAM のみ）。BGA も SDRAM バスも無いため tscircuit で実装可能。長いディレイ/リバーブは諦め、libDaisy はボード HAL を自前変種にする（DaisySP は流用可）。

**→ 採用: 選択肢 3（LQFP STM32H750・SDRAM なし）**（2026-06-15 決定）。`tsci import` で得た LQFP-100 フットプリントは機能名（PA0/VCAP/VDDA 等）が正しく付与され、tscircuit で配線可能なことを確認済み。以下の三ブロックを実装・netlist 検証(0エラー)完了:
- 制御: RP2350A + QSPIフラッシュ + 12MHz水晶 + USB-C + リセット/BOOTSEL + ポット4 ADC
- コーデック: WM8731（I2S スレーブ + I2C 制御 + ライン出力 AC 結合）
- DSP: STM32H750VBT6（LQFP-100）。QSPI(IS25LP064)ブート、I2S2 で WM8731 駆動、I2C で RP2350 と疎結合、USB-C(DFU) で書込み。HSE は 12MHz を流用し PLL は自前設定。
残作業: 電源レール（+12V→5V→3.3V＋USB OR）、I/O（MIDIオプト/AUDIOジャック/電源IDC）、PCB 配置・配線。

---

## 移行ロードマップ

### Phase 0: PoC（リスク検証）
1. Daisy Seed 単体で libDaisy/DaisySP のオーディオコールバックを動かし、サイン波を出す。
2. `extern "C"` ラッパ越しに DaisySP のオシレータを叩く最小のブリッジを書く。
3. RP2350 ⇔ STM32H7 間で UART/I2C による単一パラメータ（周波数）の転送を確認する。

### Phase 1: 役割分担の最小構成
1. RP2350 + PicoRuby で `patch.rb` を評価し、周波数・ゲートを STM32H7 へ転送する。
2. STM32H7 側で受け取ったパラメータを DSP に反映し、アナログ出力する。
3. レイテンシ（制御更新からオーディオ反映まで）を実測する。

### Phase 2: DSL の DSP マッピング
1. DaisySP のブロック（Osc/Filter/ADSR/VCA）を Ruby DSL の API に対応づける。
2. 制御パラメータのプロトコル（粒度・更新レート・パッキング）を確定する。

### Phase 3: 分散構成への統合
1. マスタークロック配線による位相同期を実装する。
2. 複数の役割分担ペアをアナログ音声でつなぎ、ミキサーへ集約する。
3. 既存の PowerBase PD 電源・パネル設計と統合する。

---

## 発注前 TODO — basic-oscillator-v3-pcb（2026-07-04 レビュー結果）

tscircuit ソースレベルのレビューと過去の配線検証に基づく要対応項目。
検証手順は `docs/tscircuit-jlcpcb-workflow.md`、分割案は `docs/dip-module-architecture.md` を参照。

### ブロッカー（このままでは発注・動作不可）

- [ ] **配線が成立していない（既知）**: autorouterEffortLevel 5x + 内層プレーンでも約 278 件の
      配線エラー（未接続 46 + ショート相当 45 ほか、QFN-60/SSOP-28 のエスケープに集中、
      2026-06-15 検証）。tscircuit 0.0.1923 でも 5x エクスポートは数十分級で完走せず
      （2026-07-04、途中キャンセル）。**一枚基板のまま進めるなら KiCad 手配線、
      そうでなければ DIP モジュール分割（`docs/dip-module-architecture.md`）へ移行**
- [ ] **AMS1117-5.0（U6）の熱設計が不成立**: 12V→5V のドロップ 7V に対し、3.3V レール負荷
      （STM32H750 ~0.25-0.3A + RP2350 + WM8731 ≒ 0.3〜0.5A）が全て通るため 2〜3.5W を
      SOT-223 で消費することになる（θJA ~80°C/W で温度上昇 160°C 超 = サーマルシャットダウン)。
      12V→5V は buck（TPS5430 等、PowerBase で実績あり）に置換するか、分割案なら
      キャリア電源として再設計する
- [ ] **RP2350⇔STM32 リンク I2C（LINK_SDA/LINK_SCL）にプルアップ抵抗がない**。
      CODEC I2C には R13/R14（2.2k）があるがリンク側は 0 本。2.2k〜4.7k を追加する

### 要確認・推奨

- [ ] USB 単独給電時のヘッドルーム: VBUS 5V − B5819W（~0.4V）→ AMS1117-3.3 の
      ドロップアウト（~1.1V）で 3.3V 生成余裕が約 0.2V しかない。高負荷時に 3.3V が
      垂れないか実測、または 3.3V も LDO 以外を検討
- [ ] WM8731 の MCLK 配線は `pin25` 番号直結（import にラベルなし）。SDIN(23)/SCLK(24)/
      XTO(26) の並びから XTI/MCLK で正しいが、import の pinLabels に MCLK を追記して
      事故を防ぐ
- [ ] マウントホール H4（右下、x=18）は M3 ネジ頭（φ5.5〜6mm）が基板右端（x=20.32）から
      約 0.7mm はみ出す。ワッシャ/頭径と 8HP 隣接モジュールとの干渉を確認
- [ ] ポットのワイパー→RP2350 ADC 直結（RC フィルタなし)。ノイズが気になる場合は
      100Ω + 100nF を追加（キャリア分割時に入れやすい）
- [ ] tscircuit 0.0.1923 の standalone via リグレッション（KiCad 読み込み不能）は本基板には
      該当なし（standalone `<via>` 不使用）だが、エクスポート検証時はパイプラインを通すこと

## 未解決の設計課題

- [ ] RP2350 ⇔ STM32H7 間の制御プロトコル設計（パラメータの粒度・更新レート・パッキング形式）
- [ ] 制御更新からオーディオ反映までのレイテンシ実測（許容範囲の決定）
- [ ] DaisySP のブロックを Ruby DSL からどう抽象化して叩くか（ハンドル設計）
- [ ] STM32H7 の D-cache/DMA コヒーレンシを libDaisy にどこまで委ねられるか
- [ ] Daisy Seed を独自パネル/CV基板に載せる際のフットプリント定義（tscircuit）
- [ ] マスタークロックを RP2350 と STM32H7 のどちらが供給するか
- [ ] BOM コスト・基板面積の増加（二チップ化のトレードオフ）
- [ ] 単一チップ統合（mruby/c on STM32H7）に切り替える判断基準
- [ ] SDRAM 代替（IS42S32800J, 32MB）で libDaisy の SDRAM 設定をどう合わせるか
- [ ] SDRAM/FMC バスを tscircuit で引けるか（手配線 or KiCad 併用の要否）
- [ ] BGA-176（STM32H750）の JLCPCB PCBA 実装可否・コスト・歩留まり
- [ ] WM8731 採用時の libDaisy コーデック設定（Daisy Seed 1.1 相当のピン割り当て確認）
- [ ] basic oscillator v3 の最終 HP（10 か 12 か）と 4 層スタックアップ

---

## 参考・一次ソース

- libDaisy（HAL、MIT）: https://github.com/electro-smith/libDaisy
- DaisySP（DSP、MIT）: https://github.com/electro-smith/DaisySP
- CircuitPython on Daisy Seed（先例）: https://github.com/adafruit/circuitpython/pull/9974 / https://circuitpython.org/board/daisy_seed_with_sdram/
- ueForth on Daisy（ライブコーディング先例）: https://forum.electro-smith.com/t/interactive-control-and-scripting-language-ueforth/4910
- mruby/c HAL 一覧（stm32 同梱）: https://github.com/mrubyc/mrubyc/tree/master/hal
- mruby/c `hal/stm32/hal.c`: https://github.com/mrubyc/mrubyc/blob/master/hal/stm32/hal.c
- PicoRuby ports 構造: https://github.com/picoruby/picoruby/tree/master/mrbgems/picoruby-gpio/ports
- R2P2-ESP32（非RP2移植の先例）: https://github.com/picoruby/R2P2-ESP32
- PicoRuby「STM32 移植は significant undertaking」: https://picoruby.org/contribution.html
- STM32H7 DMA/cache コヒーレンシの罠: https://community.st.com/t5/stm32-mcus-products/data-coherency-with-dma-and-i2s-audio-on-stm32h7/td-p/136739
- Daisy Seed Rev5 回路図 PDF（クローンの一次参照）: https://community.st.com/ysqtg83639/attachments/ysqtg83639/mcu-embedded-software-forum/49538/1/Daisy_Seed_Rev5_sch.pdf
- libDaisy（コーデック/SDRAM 初期化の実装）: https://github.com/electro-smith/libDaisy
- RP2350 データシート（制御 MCU 最小設計）: https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf
