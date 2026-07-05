# Partch USB-C オーディオ / MIDI インターフェース

iPad など **USB-C 1 ポートのみ**のマシンに接続するクラスコンプライアントなオーディオ /
MIDI インターフェース。ライン入力 4ch を DAW へ送り、XMOS DSP 内でミックスした
ニアゼロレイテンシのモニタリングと、USB MIDI in/out を備える。バスパワー駆動。

中核は XMOS xcore.ai (XU316-1024-QF60B)。公式リファレンス `lib_xua` / `sw_usb_audio`
が **USB Audio Class 2.0 + USB MIDI のコンポジットデバイス**を提供し、iPad は
class-compliant な UAC2 を Core Audio、USB MIDI を Core MIDI で**ネイティブ認識**する
(ドライバ・MFi 不要)。

## コンセプト

- 1 つの箱に多 ch を入れる。iPad には macOS のような Aggregate (集約) デバイスがないため、
  複数機を束ねる手は使えない。4ch を「1 台のデバイス内の 4 チャンネル」として列挙し、
  DAW で Input 1/2・3/4 を個別割当できる構成が正解
- ハイスピード USB (480Mbps) + async 転送でジッタに強い
- モニタリングは XMOS DSP 内で加算し、ホスト往復を経由しない (ニアゼロレイテンシ)
- バスパワー前提。使用中の iPad 充電はしない (≤500mA を目標)

## スペック

| 項目 | 値 |
|------|-----|
| 接続先 | iPad など USB-C 1 ポートのマシン |
| オーディオ入力 | 4ch (ステレオ 2 端子・**ラインレベル専用**、-10dBV 系) |
| オーディオ出力 | ステレオ (モニタ / 再生) |
| モニタリング | 4ch ミックスをトグルボタンで ON/OFF (ニアゼロレイテンシ)、LED 表示 |
| 音量調節 | 初版なし。将来ロータリーエンコーダでモニタ加算分のみ可変 (GPIO・フットプリント予約) |
| MIDI | in / out (3.5mm TRS Type-A) |
| 電源 | USB バスパワー。目標 VBUS ≤500mA |
| 想定機材 | Dirtywave M8 Tracker、Korg Volca Drum 等のライン出力 |
| 優先事項 | 低遅延・高音質 |
| サンプルレート | 全 ch 共通 1 クロックドメイン。44.1k / 48k 系、最大 192kHz |

> 注: チャンネルは全 ch 共通の 1 クロックドメイン (個別サンプルレート不可)。
> 「別デバイス」にはならず、DAW では 1 デバイスの 4 入力として見える。

## 主要部品

| 役割 | 型番 | パッケージ | 入手 |
|------|------|-----------|------|
| USB オーディオ MCU | XU316-1024-QF60B | QFN-60 (~7×7mm) | [LCSC C6617472](https://www.lcsc.com/product-detail/C6617472.html) / [JLCPCB C6617472](https://jlcpcb.com/partdetail/XMOS-XU316_1024_QF60BC24/C6617472) |
| 4ch ADC | AK5554VN | QFN-48 EP | [JLCPCB C2651627](https://jlcpcb.com/partdetail/Asahi_KaseiMicrodevices-AK5554VN/C2651627) (~$14, extended) |
| ステレオ DAC | ES9038Q2M | 30-QFN (3×5mm) | [LCSC C2682306](https://www.lcsc.com/product-detail/digital-to-analog-converters-dac_ess-tech-es9038q2m_C2682306.html) (~$1.66)。typ 40mW と低消費 |
| マスタクロック XO | 22.5792MHz / 24.576MHz | 低ジッタ XO ×2 | Crystek / NDK / Accusilicon 級 |
| ロードスイッチ | TPS22918 | ソフトスタート/突入対策 | TI |
| Buck (コア 0.9V) | TPS62823 | 小型・高効率 | TI |
| Buck (1.8V / 3.3V) | TPS62913 ×2 | 低ノイズ低リップル | TI |
| 超低ノイズ LDO | LT3045 ×2 | DAC 3.3V / クロック 3.3V 個別 (ADC は 5V_FILT 直結) | [LCSC C666584](https://www.lcsc.com/product-detail/C666584.html) |
| ± チャージポンプ LDO | LM27762 | オペアンプ ±4.5V | TI |
| MIDI 入力絶縁 | H11L1S | フォトカプラ SMD | 既存 import |
| MIDI 出力バッファ | 74HC04 | 六回路インバータ | 既存 import |
| クロック mux | SN74LVC1G157 | 2:1 セレクタ SC70-6 | [LCSC C22469913](https://www.lcsc.com/product-detail/C22469913.html) |
| 入出力オペアンプ ×3 | OPA1612AIDR | SOIC-8、±4.5V 駆動、入力 SE→差動 / 出力 LPF | [LCSC C94590](https://www.lcsc.com/product-detail/C94590.html) |
| USB-C コネクタ | TYPE_C_31_M_12 (メス・横置きエッジ実装) | 16P SMD | 既存 import |
| 3.5mm ジャック ×5 | マル信 MJ-352W-O (ステレオ・3端子・スイッチなし・L型) | スルーホール手はんだ、本体 17.6×11.5×6mm | [秋月 108958](https://akizukidenshi.com/catalog/g/g108958/) |

### コネクタ配置 (ユーザー指定 2026-06-22)

- ジャック類はすべて同一面 (PCB top) に配置する。
- **左辺 (入力側)** に集約: ライン入力 IN 1/2・IN 3/4、MIDI IN、MIDI OUT、USB-C。
- **右辺 (入力と反対辺)**: イヤホンで聞くライン出力 OUT L/R のみ。
- USB-C は基板に対して垂直 (立て付け) ではなく**横置き (エッジ実装)** の TYPE_C_31_M_12
  (メス) を使用する。
- ジャックはマル信 MJ-352W-O (3 端子 Tip/Ring/Sleeve、スルーホール手はんだ)。フットプリント
  座標は図面の概略値で、発注前に図面と現物で要確認 (申し送り TODO: JACK_FP)。
- 上記に伴い基板サイズは 120×120mm に拡張 (左辺に 4 ジャック + USB-C を収めるため)。

## アーキテクチャ

```
iPad ──USB-C(HS 480Mbps)── XU316-1024-QF60B (xcore.ai)
                            │  UAC2 4in/2out + USB-MIDI コンポジット
                            │  モニタ加算は XMOS DSP 内 (ニアゼロレイテンシ)
   ┌────────────────────────┼─────────────────────────────┐
 I2S/TDM                   I2S                            UART
   │                        │                              │
 AK5554 (4ch ADC)        ES9038Q2M (stereo DAC)       MIDI in(opto)/out
   │ 差動入力                 │ 差動出力                       │
 SE→差動 opamp ×2         opamp LPF (diff→SE)           3.5mm TRS-A ×2
   │                        │
 3.5mm TRS ×2 (line in)   3.5mm TRS (stereo out)

 共通 MCLK: デュアル XO (22.5792M / 24.576M) → mux(GPIO選択) → XMOS + 両コーデック
 制御: I2C (ADC/DAC 設定) + GPIO (MCLK sel, monitor toggle, LED, 将来エンコーダ)
```

### XMOS コア + USB + 電源シーケンス

XU316-1024-QF60B の電源レール
([QF60B データシート](https://www.xmos.com/documentation/XM-014429-PC/html/rst/XU316-1024-QF60B.html)):

- **0.9V** コア (VDD)
- **1.8V** (VDDIOB18 を含む。link7 が VDDIOB18)
- **3.3V** (VDDIOR = link0-3, VDDIOL = link4-6)
- バルク **各レール ≥10µF** + データシート Integration 章指定のデカップリング多数

**電源シーケンス (重要)**: 3.3V と 1.8V を 0.9V より**先に**立ち上げる。VDDIOB18 を最後に
上げてはならない (on-chip power-on-reset 要件)。TPS22918 ロードスイッチ + EN スーパーバイザ /
RC 遅延で順序を作る。

USB は内蔵 HS PHY (480Mbps)。CC1/CC2 に 5.1kΩ Rd プルダウン。必要ならホストの Type-C
電流アドバタイズ (最大 1.5A/3A) を読んで余裕を取れるが、初版は ≤500mA で設計する。

### クロック

xcore.ai Multichannel Audio リファレンス
([sw_usb_audio app_316_mc](https://www.xmos.com/documentation/XM-008854-UG/html/doc/rst/app_316_mc.html))
に倣う。リファレンスは MCLK 生成に 3 案 (内蔵セカンダリ PLL / CS2100 / Si5351A) を持つが、
本設計は**最高音質を優先してデュアル XO** を採用する (内蔵 PLL は最安・最小・低消費だが
ジッタが専用 XO に劣る)。

- **22.5792MHz (44.1k 系) / 24.576MHz (48k 系)** の低ジッタ XO ×2 を 1 本の GPIO で
  mux 選択し、XMOS MCLK 入力と AK5554 / ES9038 へ分配 (512×Fs)
- 専用 LT3045 + LC プリフィルタで独立給電 (ジッタ = 音質に直結するため最優先で分離)

### ライン入力フロントエンド (AK5554, 4ch)

AK5554 は差動入力前提。

- 3.5mm TRS ステレオジャック ×2 (= 4ch)、入力インピーダンス高め (10〜47kΩ)
- AC カップリング + 入力 RFI フィルタ
- **シングルエンド → 差動変換** (オペアンプ 1 段、±4.5V 駆動)
- ADC フルスケールに合わせた**レベルスケーリング (トリマで微調整)**。機材ごとの出力レベル差
  (M8 はホット) を吸収
- マイクプリ・大ゲインは不要 (ラインレベル専用)

### DAC 出力 (ES9038Q2M) + モニタリング

モニタ加算は **XMOS DSP 内で完結**するため、アナログ出力は単一ステレオパス。

- ステレオサム: **monitor L = (in1 + in3)、monitor R = (in2 + in4)**
- クリップ対策: サム時に固定 **-6dB (×0.5)** を入れる (素で足すと 0dBFS に刺さる)
- トグルボタンで加算 ON/OFF (DAC 出力 = ホスト再生音 ± モニタ加算分)、状態は LED 表示
- 出力経路: ES9038Q2M 差動出力 → オペアンプ LPF (diff→SE, ±4.5V) → AC カップル →
  3.5mm TRS ステレオ out
- 将来の音量調節: ロータリーエンコーダ (デジタル) を GPIO で読み、**モニタ加算分のゲインだけ**
  を DSP で掛ける (ホスト再生音は絞らない・ノイズ源にならない)。初版は GPIO とフットプリントを予約

### MIDI (3.5mm TRS Type-A, in/out)

USB MIDI クラスは XMOS ファームに含まれる。ハード側:

- **入力**: 6N137 / H11L1 フォトカプラ絶縁 → XMOS UART RX
- **出力**: XMOS UART TX → 電流ループバッファ
- 端子: 3.5mm TRS Type-A ×2 (MMA 標準ピン配)。入力の 3.5mm オーディオとの誤挿しを
  シルク色分けで防ぐ

## 電源ツリー

**方針: 重デジタル = スイッチング (効率) / 軽アナログ・クロック = リニア (低ノイズ)。**

```
USB VBUS 5V
 ├─[ESD/TVS]→[ロードスイッチ+ソフトスタート TPS22918]→[フェライト+バルク] = 5V_FILT
 │
 ├─ デジタル (スイッチング)
 │   ├─ Buck TPS62823          → 0.9V  XMOS コア
 │   ├─ Buck TPS62913 (低ノイズ) → 1.8V  XMOS (VDDIOB18 含む)
 │   └─ Buck TPS62913          → 3.3V  XMOS I/O・ロジック
 │
 ├─ アナログ
 │   ├─ 5V_FILT (TPS22918 出力) →[フェライト+LC]→ 5.0V AVDD/VREFH (ADC AK5554)
 │   │      ※ AK5554 の AVDD は 4.5-5.5V 仕様。5V バスから LDO で 5V は作れないため
 │   │        フィルタした VBUS を直接供給する (2026-06-22 修正、変更ログ参照)
 │   ├─ LT3045 → 3.3V AVDD/VCCA (DAC ES9038Q2M、5V_FILT 入力)
 │   └─ LM27762 → ±4.5V  オペアンプ (差動入力段・出力バッファ、5V_FILT 入力)
 │
 └─ クロック (最優先で独立)
     └─[LC プリフィルタ]→ LT3045 → 3.3V → デュアル XO (LT3045 は計 2 個: DAC / クロック)

 シーケンス: 3.3V + 1.8V → 0.9V の順 (XMOS 要件)。VDDIOB18 を最後にしない。
```

### 電流バジェット (VBUS=5V 換算・初期見積もり)

| ドメイン | 概算 VBUS 電流 |
|---|---|
| XMOS コア 0.9V (Buck 経由) | ~75mA |
| XMOS I/O・デジタル | ~90mA |
| ADC + DAC アナログ/デジタル | ~90mA |
| オペアンプ ± (LM27762) | ~70mA |
| クロック | ~40mA |
| **合計** | **~365mA** |

> **補足 (2026-06-22)**: ES9038Q2M は typ 40mW と低消費のため DAC 側の電流懸念は小さい
> (ドラフトの「DAC が想定より食う」懸念は撤回)。ただし AK5554 の AVDD/VREFH が 5V 系で
> ~22mA、TVDD ~9-21mA、加えて OPA1612 ×3 (各 ±、無信号 ~3.6mA/amp) が増える。実 BOM
> 確定後に再計算し、VBUS ≤500mA に収まることを確認する。

### 必ず入れる 3 点

1. **ソフトスタート / 突入対策** (TPS22918)。1 ポート USB-C の生命線 (iPad 側の過電流保護対策)
2. **電源シーケンス**。XMOS のコア→I/O 投入順・同時性要件を EN スーパーバイザ / RC 遅延で管理
3. **DAC の AVDD は 3.3V で設計**。5V バスからクリーンな 5V は作れない。ES9038Q2M は
   3.3V 動作可なのでここに寄せる

### レイアウト方針

- デジタル GND / アナログ GND を分離し一点接地 (スター)
- クロック電源は必ず単独分離 (ジッタ = 音質に直結)
- スイッチングノードとアナログ系を物理的に離す

## 設計・製造方針

- ツール: **tscircuit** で回路図キャプチャ + 部品 / フットプリント / ネット定義。autorouter は
  高密度・混在信号では DRC クリーンにできない実績 (v3 ボイス基板) があるため、最終レイアウトは
  必要に応じ KiCad へ export して手配線する
- ガーバーは **KiCad 経由**で生成する (`.claude/rules/schematic.md` 参照。tscircuit の
  gerber export は JLCPCB CAM が取り込めない)
- **ブレッドボード版は作成しない**。XMOS が QFN でブレッドボード非現実的なため、最初から
  PCBA 前提の製造版 1 種に集約する (各モジュール 2 種作成ルールからの逸脱はこの理由で許容)
- XMOS コア・クロック・電源シーケンス部は xcore.ai Multichannel Audio リファレンス
  (`sw_usb_audio` / `lib_board_support`) を下敷きにする

## ブリングアップ計画 (段階的)

1. **電源単体**: 負荷ダミーで各レール電圧・シーケンス・突入を確認
2. **USB 列挙**: XMOS が iPad に UAC2 + MIDI コンポジットとして列挙されることを確認
3. **I2S / コーデック疎通**: ループバックやサイン波で ADC / DAC の I2S 結線を確認
4. **アナログ前段**: 入力 SE→差動 / 出力 LPF のレベル・歪み・ノイズを確認
5. **MIDI**: in (opto) / out のループ確認

## 未確定事項 (今後詰める)

- [ ] XMOS QF60B の正確なデカップリング個数・配置・各レール実電流 (データシート Integration 章を精読)
- [ ] I2S が TDM4ch (AK5554) と通常 I2S (ES9038) 混在 → XMOS のポート割当・クロックブロック割当の具体化
- [ ] ES9038Q2M 込みの実電流バジェット再計算と発熱検討 (VBUS ≤500mA)
- [ ] LM27762 の定数 (出力電圧 ±4.5V・容量)
- [ ] 各 LT3045 の実負荷見積もりと発熱・容量
- [ ] Buck のインダクタ / コンデンサ定数とレイアウト (スイッチングノードとアナログの離隔)
- [ ] 入力 SE→差動 / 出力 LPF オペアンプの具体型番と定数
- [ ] デュアル XO の具体型番 (低ジッタ品) と mux 部品
- [ ] 筐体 (スタンドアロン小型) の寸法・コネクタ配置・PCB 外形

## ソフトウェア / 開発メモ

- XMOS ツールチェーン: XTC tools。ファームは XC / C。リファレンスは `lib_xua` / `sw_usb_audio`
- iPad 側 DAW: Logic Pro for iPad / AUM / Cubasis は多 ch 入力選択に対応。GarageBand は
  入力制限が強い傾向
- Partch 本体 (Ruby/mruby on RP2040) とは別系統のガジェット。Eurorack ではなく
  スタンドアロン小型筐体

## 発注前 TODO（2026-07-04 レビュー結果）

tscircuit エクスポート → KiCad DRC + JLCPCB 能力照合によるレビュー
（手順は `docs/tscircuit-jlcpcb-workflow.md`）。配置は健全（部品間パッドギャップ 0.5mm 未満なし、
基板端違反なし）だが、**回路と配線の両方に発注ブロッカーが残っており、現状の autoroute 出力
では発注できない**。`docs/modules/usb-audio-interface-handoff.md` の TODO 1-11 も全て未解決。

### ブロッカー（回路）

- [ ] **負電源レール VOP_NEG が生成されていない**（handoff TODO(LM27762)）。LM27762 の負側
      （OUT_NEG / フライングキャップ / EN_NEG）が未結線のまま、オペアンプ U12/U13/U15 の
      V_NEG が VOP_NEG に繋がっている。今回の DRC でも VOP_NEG はコンシューマ間を結ぶ
      29 セグメントのみで電源源なし。**このままでは全アナログ段が動作しない**
- [ ] **AK5554 の AVDD フィルタ未実装**: 仕様書は「5V_FILT をフェライト/LC でフィルタして供給」
      とするが、tsx では V5F（USB バス 5V のロードスイッチ出力）直結でフェライトが存在しない
- [ ] **BOM 未確定部品が多数**: supplierPartNumbers 無し = PCBA 不可。対象: L4/L5/L6
      （buck インダクタ、代表値のみ）、Css、C4o/C5o/C6o、C9p、R4t/R5t/R6t、R7set/R7ilim/
      R8set/R8ilim、R9fb1、Rpll、Rmo1/Rmo2 等。**SW1 は 0402 チップの
      プレースホルダで実部品ですらない**（実タクトスイッチへ置換要）
- [ ] handoff の TODO(PORTMAP)（XMOS ポート割当の sw_usb_audio 整合）、TODO(AFE)（反転側
      AINxN 未結線）、TODO(OUT)（LPF 定数）、TODO(DAC WS)、TODO(PW)、TODO(SEQ)、
      TODO(buck passives)、TODO(XO)、TODO(JACK_FP) を解決する

### ブロッカー（配線・製造）

- [ ] **マウントホールが 1 個もない**: tsx に `<hole>` が存在せず、ジャック MJ-352W-O は
      L 型 PCB マウント（パネルナット用ブッシングなし）のため、**基板を筐体に固定する手段が
      皆無**。四隅 M3 穴の追加（+ 筐体設計との整合）が必要
- [ ] **GND/電源プレーンが皆無**: copperpour 未定義で、GND は 0.15mm 幅 540 セグメントの
      数珠つなぎ。オーディオ基板として成立しない。`<copperpour layer="inner1">`（GND）+
      必要なら inner2（電源）を追加する（v3 の知見: autorouter はプレーンへ自動でビアを
      落とさないが、最終フィルとしては機能する）
- [ ] **In2 の GND 配線が基板端に 0.0mm**（18.8mm / 23.4mm の 2 区間が Edge.Cuts に接触)。
      JLCPCB 銅-基板端 0.2mm 未満で監査落ち
- [ ] KiCad DRC で JLC 実基準未満の hole_clearance が **117 件**（ビア-配線 0.15〜0.2mm、
      全層に分布）、未配線 2 件（U11 pad42 の V3V3 到達漏れ含む）
- [ ] 電源系トレースがほぼ 0.15mm（V5F の大半、VDAC3V3/VCLK/VOP_POS/VOP_NEG 全区間)。
      バスパワー約 0.5A 級なので最低でも V5F 幹線は太くする
- [ ] 上記より、**この密度では tscircuit autorouter 出力は使わず、KiCad 手配線を前提にする**
      （handoff の見込みどおり）。または下記のモジュール分割を検討

### アーキテクチャ検討（モジュール分割案、2026-07-04 ユーザー提案）

複雑な一枚基板をやめ、機能ブロックを 2.54mm ピッチ DIP の小型モジュールに分割して
キャリア基板に実装する案。各モジュールは単純になり tscircuit autorouter だけで完結できる。
**設計方針の詳細と分割構成は `docs/dip-module-architecture.md` を参照。**

- 分割候補: (1) XU316 コアモジュール（XMOS + 0.9V buck + QSPI + USB-C を同居させ、
  **USB 480Mbps HS 差動ペアをモジュール外に出さない**）、(2) ADC フロントエンド
  （AK5554 + opamp）、(3) DAC 出力（ES9038 + opamp）、(4) 電源（buck×3 + LDO×2 + ±電源）
- JLCPCB 制約: 郵票孔（castellated）は Standard PCBA 限定（Economic 不可）。
  **2.54mm ピンヘッダ DIP なら Economic PCBA + ヘッダ手はんだで安価**
- 懸念: I2S/MCLK がヘッダ経由になる（数十 MHz なので短ければ可）。クロックは
  シリーズ抵抗をモジュール側に置く。GND ピンを信号に隣接させてリターンを確保する
- 現状でも MCLK は U10 出力 1 本で XU316/AK5554/ES9038 の 3 負荷に直結（シリーズ抵抗・
  バッファなし）なので、分割の有無に関わらずクロック分配の設計は必要

## 参考

- XU316-1024-QF60B データシート: https://www.xmos.com/documentation/XM-014429-PC/html/rst/XU316-1024-QF60B.html
- xcore.ai Multichannel Audio (sw_usb_audio app_316_mc): https://www.xmos.com/documentation/XM-008854-UG/html/doc/rst/app_316_mc.html
- xcore.ai Multichannel Audio Board Hardware Manual: https://www.xmos.com/documentation/XM-014727-PC/html/doc/rst/index.html
