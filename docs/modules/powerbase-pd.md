# Partch PowerBase PD モジュール

USB-C Power Delivery (65W) を入力に、Eurorack の +12V / -12V / +5V を生成する 4HP 電源モジュール。
dotRed Audio Designs [POWERBASE-PD](https://www.dotred-audio-designs.com/products-top-j/powerbase-pd) 相当のスペックを、オープン部品 (LCSC/JLCPCB) で再現する。JLCPCB で SMT アセンブリ込みの発注が可能。

## コンセプト

- PD 対応の USB-C 電源 (65W) と USB-C ケーブルだけで Eurorack を駆動できる電源
- 専用の AC アダプタやトランスが不要。卓上・モバイル運用に向く
- ファームウェア不要のオールハードウェア設計
- メインボードをフロントパネルに対して**垂直**にマウントし、4HP 幅ではなく Eurorack の奥行きを基板面に使う (オリジナル PowerBase PD と同構造)

## スペック (オリジナル相当)

| 項目 | 値 |
|------|-----|
| 入力 | USB-C PD、DC 9〜20V。20V/65W アダプタ推奨 (30W/45W でも電流制限付きで動作) |
| 出力 +12V | 1A |
| 出力 -12V | 〜0.9A (1A ピーク。連続 1A は -12V インダクタを 8x8 に換装) |
| 出力 +5V | 1A |
| 最大出力 | 〜24W (typ)。65W アダプタで余裕 |
| 変換方式 | スイッチング (TPS5430 ×3)。効率 〜90% |
| サイズ | パネル 4HP (20.0mm) × 3U (128.5mm)。メインボードは奥行き 44mm × 高さ 100mm (縦長・浅奥行き) |
| インジケータ | PD 成立 (20V ネゴ完了) を示すサイドビュー LED 1 個 |
| 出力コネクタ | 16ピン Eurorack パワーヘッダ ×1 (分配はバスボードで行う) |

> 注: オリジナルは電源スイッチ + 4連ステータス LED (電流容量表示) を備えるが、本設計は
> CH224K の PG (Power Good) による PD 成立 LED 1 個に簡略化している。電源スイッチは未実装
> (USB ケーブル抜き差しで ON/OFF)。将来的にロードスイッチ + ソフトボタンを追加可能。

## アーキテクチャ

```
USB-C ── F1 (PTC) ──┬── CC1/CC2 ── CH224K (PD sink) ── 20V を要求
                     └── VBUS ──┬── TVS + 100uF ──── 20V バス
                                ├── TPS5430 buck      ── +12V / 1A
                                ├── TPS5430 buck      ── +5V  / 1A
                                └── TPS5430 inverting ── -12V / ~0.9A
                                       │
   各レール: 22uF×3 セラミック + フェライトビーズ + 10uF (+ 任意THT電解) → 16ピンヘッダ
```

### PD ネゴシエーション (CH224K)

- 単抵抗モードで 20V 固定要求。**CFG1 = NC (抵抗なし)、CFG2/CFG3 開放** で 20V (データシート §5.2.1 / §6.3, `docs/datasheets/CH224K-datasheet.pdf`)
- `VBUS --1kΩ--> VDD --1µF--> GND` (内部 3.3V LDO 用)、`VBUS --10kΩ--> VBUS 検出ピン`
- `PG` (オープンドレイン, active-low) で `VBUS --4.7kΩ--> LED --> PG`。20V 成立で LED 点灯

### DC-DC (TPS5430 ×3)

TI TPS5430 (SLVS632, 500kHz, 5.5–36V in, 3A, SO-8 PowerPAD)。Vref=1.221V。
`Vout = 1.221 × (1 + Rtop/Rbot)`

| レール | トポロジ | Rtop | Rbot | Vout | インダクタ |
|--------|----------|------|------|------|------------|
| +12V | buck | 88.7k | 10k | 12.05V | 22µH |
| +5V | buck | 30.9k | 10k | 4.99V | 22µH |
| -12V | inverting buck-boost | 88.7k | 10k | -12.05V | 22µH |

- 全レールに **フィードフォワード容量 Cff (100pF, Rtop 並列)** を入れ、オールセラミック構成での位相余裕を確保
- -12V インバーティング (TI SLVA257): IC の GND を -12V 出力に接続、`PH --L--> 系GND`、catch diode は `cathode→PH / anode→-12V`、FB は系GND(0V) と -12V 間で分圧。`|Vin|+|Vout| = 32V < 36V` 絶対最大 (PD 20V+5% でも 33V で許容内)

### コンデンサ方針 (オールセラミック + 任意 THT 電解)

TPS5430 は Cff 補償によりオールセラミックでも安定動作する。当初は各レールに 100µF SMD アルミ電解を
入れていたが、**背の高い筒型 SMD アルミ電解は JLCPCB Economic PCBA が扱えず Standard PCBA
(セットアップ $25/面) を強制する**ことが判明したため、**オールセラミック構成に変更**した:

- 各出力レール: 22µF×2 (ループ) + 追加バルク 22µF (Cbk) = **22µF×3** + ポストフィルタ 10µF。
- 入力: 10µF×2 (C2/C3, 50V) + 各コンバータ局所 10µF (Cin)。
- これで全部品が Economic PCBA 対応となり、$25/面とレール費を回避できる。

さらに、より大きなバルクが欲しい人向けに **任意 THT 電解ランド (`A_CEH`/`B_CEH`/`C_CEH`/`CE0H`、
2.5mm ピッチ)** を各レールと入力に用意した。**DNP (PCBA 非実装)** で BOM/CPL からは自動除外され、
**秋月電子等で買えるリード電解 (100µF/35V 以上) を手付けで増設**できる。極性シルクは円形マーク。
**全部品 top 実装**。裏面 (bottom) は GND ベタ + パネル連結インサート用に部品を置かない (片面 SMT)。

### 堅牢性 (電源回路としての保護・放熱)

電源回路なので、密度よりも保護・放熱を優先して以下を入れている。

- **入力 PTC ヒューズ F1** (BSMD1812-200-30V, 2A hold / 30V, C960026): USB の VBUS 直後に直列。
  定格負荷 (各レール 1A ≒ 入力 1.65A) は通し、出力/基板ショート時にトリップ (≒ 4A) して
  AC アダプタ・USB と基板を保護する。`USB VBUS → VIN_RAW → F1 → 系 VBUS`。
- **裏面 GND ベタ (copperpour)**: 片面 SMT で裏面は無部品なので、連続した GND リターン
  プレーン兼サーマルマスにできる。インサート穴はポアが自動でクリアランスを取る。
- **サーマルビア**: 各 TPS5430 の PowerPAD 直下に φ0.3 ビア ×4。buck (A/B) は GND ベタ面へ放熱、
  inverting (C) は PowerPAD が -12V (= C_RAW) なので C_RAW ノードへ落とす (GND 面はビア周囲を
  クリアランス分離)。最も発熱する -12V 系の放熱に効く。

> オリジナル PowerBase PD は「浅い奥行き + 高密度」だが、本設計は密度を上げる代わりに 3U の
> 高さ方向を使って奥行きを 44mm に抑え、片面 SMT・裏面インサート要件を維持している。

## 機械設計 (パネル垂直マウント)

- メインボード `schematic/powerbase-pd-pcb.circuit.tsx`: 奥行き 44mm (X) × 高さ 100mm (Y) の縦長カードを
  フロントパネルに対して垂直に立てる。前縁 (X=-22) にパネルが接合し、ここに USB-C / LED / PD シンク /
  入力保護の縦コントロール列を置く。コンバータ ×3 は横ブロックを Y 方向に 3 段積み、16ピンヘッダは最下部。
- **USB-C**: 開口を -X (パネル) 向きに配置。基板前縁から約 0.6mm はみ出し、ケーブルがパネル面から前方へ
  出る。SMT パッドは基板端から 2mm 以上内側に確保。
- **PD LED**: サイドビュー (横発光) LED `XL-1606SYGC` を使用。発光面を USB-C 開口と同じ -X (パネル) 向きに
  配置し、パネルの覗き穴へ。
- **パネル** `schematic/powerbase-pd-panel.circuit.tsx`: 4HP × 3U の FR4。USB-C 開口・LED 穴・レール固定 M3 穴。
- **接合方法 (要・実機合わせ)**: メインボード前縁をパネル裏に直角固定する。L 字ブラケット ×2 + M3、または
  パネル裏に直角ピンヘッダ + M3 スタンドオフ。最終嵌合は 3D プリント試作パネルで確認してから FR4 発注する
  (basic-oscillator と同じワークフロー)。
- 取り付け穴: メインボード四隅 M3 (基板端から穴エッジまで約 1.4mm 確保、JLCPCB ルール内)。

## 出力ピンアサイン (Eurorack 16ピン / Doepfer A-100 標準)

| ピン | 信号 | ピン | 信号 |
|------|------|------|------|
| 1 | **-12V** (赤線側) | 2 | -12V |
| 3 | GND | 4 | GND |
| 5 | GND | 6 | GND |
| 7 | GND | 8 | GND |
| 9 | +12V | 10 | +12V |
| 11 | +5V | 12 | +5V |
| 13 | CV バス | 14 | CV バス |
| 15 | Gate バス | 16 | Gate バス |

PSU は -12V/GND/+12V/+5V のみ駆動。CV/Gate バス (13-16) は非接続 (モジュール間共有バス)。
オリジナル PowerBase PD と同じく **1ピン = -12V**。

## バスボード (電源分配)

`schematic/powerbase-pd-busboard.circuit.tsx`: メインボードの 16ピンヘッダから 1 本のフラットケーブルで
受け、複数モジュールへ分配するパッシブ基板 (172 × 28mm)。

- 入力 16ピン ×1 + 出力 16ピン ×5、全ピン 1:1 バス接続 (CV/Gate バスも共有)
- 各レールにバルク電解 100µF でケーブル降下を緩和
- **電源生成回路を持つアクティブ型バスボードとは併用しない** (電源衝突で破損の恐れ)。本基板は完全パッシブ

## BOM (メインボード)

`fab/powerbase-pd/powerbase-pd-pcb-BOM.csv` を参照 (JLCPCB アップロード用)。主要部品:

| 種別 | 値/型番 | LCSC | 数量 | Basic | 備考 |
|------|---------|------|------|-------|------|
| PD sink IC | CH224K (ESSOP-10) | C970725 | 1 | 拡張 | 20V 要求 |
| DC-DC | TPS5430DDAR (SO-8 EP) | C9864 | 3 | **Basic** | buck×2 + inverting×1 |
| Schottky | SS34 (SMA) | C8678 | 3 | **Basic** | catch diode |
| TVS | SMAJ24A (SMA) | C113962 | 1 | 拡張 | 入力サージ保護 |
| PTC ヒューズ | BSMD1812-200-30V (2A/30V) | C960026 | 1 | 拡張 | 入力過電流保護 |
| インダクタ | SWPA6045S220MT 22µH 6x6 | C83454 | 3 | 拡張 | Isat~2.3A |
| フェライト | GZ2012D101 0805 | C1015 | 3 | **Basic** | ポストフィルタ |
| USB-C | TYPE-C 16P SMD | C165948 | 1 | 拡張 | PD 入力 |
| ヘッダ | BH254V-16P ボックス | C492443 | 1 | 拡張 | 出力 (THT) |
| LED | XL-1606SYGC サイドビュー | C965864 | 1 | 拡張 | PD 成立表示 |
| C | 22µF/25V 1210 | C52306 | 9 | 拡張 | 出力セラミック (Co×2 + バルク Cbk) |
| C | 10µF/50V 1210 | C77102 | 8 | 拡張 | 入力/フィルタ (C2/C3 + 各Cin) |
| C | 1µF/25V 0603 | C29936 | 1 | 拡張 | VDD |
| C | 100pF 0603 | C14858 | 3 | **Basic** | Cff |
| C | 10nF 0603 | C57112 | 3 | **Basic** | BOOT |
| R | 88.7k 0603 1% | C23258 | 2 | 拡張 | FB top (±12V) |
| R | 30.9k 0603 1% | C2930090 | 1 | 拡張 | FB top (+5V) |
| R | 10k 0603 1% | C25804 | 4 | **Basic** | FB bot / VBUS 検出 |
| R | 1k 0603 1% | C21190 | 1 | **Basic** | VDD |
| R | 4.7k 0603 1% | C23162 | 1 | **Basic** | LED |

合計 51 部品 / 20 種 (オールセラミック)。SMD 部品はすべて JLCPCB **Economic PCBA 対応**
(背の高い SMD アルミ電解を廃止したため。Standard 強制部品なし)。
THT の BH254V-16P (出力ヘッダ) と、任意 THT 電解ランド (`A_CEH`/`B_CEH`/`C_CEH`/`CE0H`, DNP) は
PCBA 非実装で BOM/CPL から除外 (秋月等のリード電解 100µF を手付けで増設できる)。各 TPS5430 PowerPAD
下のサーマルビア (12 個) と裏面 GND ベタも実装部品ではないため BOM/CPL には含まれない。

## JLCPCB 発注手順

### メインボード (PCBA)

1. **Gerber**: `fab/powerbase-pd/powerbase-pd-pcb-gerbers.zip` をアップロード
2. **基板設定**: 4 layer / 寸法 44×100mm / 厚さ 1.6mm
3. **PCB Assembly** を有効化、**Assembly Side: Top のみ** (片面)。オールセラミック化済みなので
   **Economic PCBA でOK** (Standard 強制部品なし → $25/面のセットアップ回避)
4. **BOM**: `powerbase-pd-pcb-BOM.csv`、**CPL/実装座標**: `powerbase-pd-pcb-CPL.csv` をアップロード
5. THT の BH254V-16P (J2) は SMT 非対応のため、PCBA からは除外し手はんだ (または THT アセンブリを別途指定)
6. 拡張部品 (Extended) は部品ごとにフィーダ費が発生する点に留意

### パネル / バスボード

- パネル: `powerbase-pd-panel.circuit.tsx` を FR4 で製造 (アセンブリ不要、穴と開口のみ)。色はマットブラック等
- バスボード: `powerbase-pd-busboard.circuit.tsx`。ヘッダ (THT) は手はんだ想定。電解は SMT 可

### 別途用意するもの

- PD 対応 AC 電源アダプタ (65W、20V/3.25A 以上)
- USB-C ケーブル (5A/100W 対応 E-Marker 付き推奨)

## 発注前 TODO（2026-07-04 レビュー結果）

KiCad DRC + JLCPCB 能力照合による発注前レビューで見つかった要対応項目。
検証手順は `docs/tscircuit-jlcpcb-workflow.md` を参照。

### ブロッカー（未対応のまま発注してはいけない）

- [ ] **電源トレース幅**: autorouter が全配線を 0.15mm で引いており、VBUS（約1.65A）・
      各出力レール（1A）・PH スイッチングループが許容 約0.3A の細さ。`gen_powerbase.py` で
      電源ネット（VBUS / *_RAW / V12P / V12N / V5P / GND）の trace に `width`（0.8mm 以上目安）を
      指定して再生成。autorouter が width を尊重しない場合は KiCad 手修正に切り替え
- [ ] **fab の gerbers.zip 再生成**: 現行 zip（2026-06-17）は内層 In1/In2 の配線
      216 セグメントが欠落（gbrjob 4 層宣言なのに銅箔 L1/L4 のみ）。このまま発注すると断線基板
- [ ] **`gerbers_via_kicad.sh` 修正**: (1) ビア layers 正規化ステップ追加（tscircuit
      0.0.1923 の standalone via エクスポートは KiCad 9 が読めない）、(2) ゾーン refill、
      (3) `-l` に In1.Cu/In2.Cu 追加 + zip glob に .g2/.g3 追加
- [ ] **C1015 フェライト置換**: A_FB/B_FB/C_FB の GZ2012D101TF は定格 800mA でレール 1A に
      対して不足（2026-06-27 レビュー指摘、未反映）。1.5〜2A 定格・低 DCR の電力用
      フェライト（1206/1210）へ変更
- [ ] **J1 NPTH 近傍のクリアランス**: USB-C シェル穴に VIN_RAW のビア・配線、In2 の GND 配線が
      0.115〜0.17mm まで接近（JLCPCB 最小 0.2mm）。autoroute は再生成ごとに変わるため、
      最終エクスポートに対して DRC で hole_clearance / hole_to_hole < 0.2mm が無いことを確認

### 推奨（発注は可能だが直したい）

- [ ] USB_DP が J1 pad8-pad10 間で未配線（autorouter 取りこぼし）。PD 動作には影響しないが
      QC/BC1.2 フォールバックがケーブル向き依存になる
- [ ] TVS を SMAJ24A（クランプ 38.9V > TPS5430 絶対最大 36V）から SMAJ22A（約35.5V）へ
- [ ] C_U（-12V）のサーマルビア 4 個が dangling — 裏面は GND ベタから分離され C_RAW の
      受け銅箔が無く放熱効果ほぼゼロ。裏面に C_RAW アイランドを設けるか、割り切りを明文化
- [ ] F1（PTC）パッドが基板端から 0.30mm（PCBA 推奨 >0.3mm ぎりぎり）。0.5mm 内側へ
- [ ] CE0H の 6.3mm 径電解本体が J2 ボックスヘッダ本体とほぼ接触（計算上 0.05mm 干渉）。
      1mm 上へ移動
- [ ] D1 サイドビュー LED の発光面が基板端から 1.6mm 奥。パネル覗き穴への光量を考えると端へ
- [ ] シルク文字高 0.67mm（JLCPCB 推奨 1mm）。印刷潰れの可能性

## 検証状況

- [x] tscircuit `tsci check placement` パス (エラー 0) — メイン / バスボード
- [x] `tsci build` パス (autorouter 配線完了) — メイン / パネル / バスボード
- [x] CH224K 20V 設定・TPS5430 帰還定数・Eurorack ピンアサインをデータシートで確認
- [ ] **実機未検証**。以下は試作で要確認:
  - パネル垂直接合の機械寸法 (ブラケット / USB-C 開口位置 / LED 覗き穴)
  - サイドビュー LED の発光方向 (逆なら `pcbRotation` を 90 に反転)
  - -12V インバーティングの実効効率・リップル・1A 連続時の温度 (PowerPAD サーマルビア + 裏面 GND ベタの放熱効果を実測。不足なら -12V インダクタを 8x8 へ換装)
  - 入力 PTC ヒューズ (2A hold) が定格負荷でトリップしないこと (実負荷の入力電流を実測)
  - JLCPCB CPL の回転値 (部品により JLCPCB 規定と差異がある場合は要調整)

## 参考

- dotRed Audio Designs POWERBASE-PD マニュアル: `docs/datasheets/POWERBASE-PD-manual.pdf`
- CH224K データシート: `docs/datasheets/CH224K-datasheet.pdf`
- TI TPS5430 (SLVS632) / インバーティング応用 SLVA257
- 同種オープン設計: [Powerline-USB-C](https://github.com/Andreas-Dorfner/Powerline-USB-C) (CH224K + リニア構成)
