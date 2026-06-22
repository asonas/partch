# USB-C オーディオ / MIDI インターフェース 申し送り (2026-06-22)

`usb-audio-interface-pcb.circuit.tsx` を新規作成し、全部品の配置と高信頼な結線まで実施した
時点での申し送り。仕様書本体は `docs/modules/usb-audio-interface.md`。

## このセッションで完了したこと

- 既存 tscircuit / JLCPCB ノウハウの抽出 (autorouter 限界・KiCad ガーバー運用・部品定義パターン)
- データシート取得 (`docs/datasheets/`): XU316-1024-QF60B / AK5554VN / ES9038Q2M /
  TPS22918 / TPS62823 / TPS62913 / LM27762。H11L1 は既存。**LT3045 は未取得 (下記)**
- JLCPCB 部品の確定と `tsci import` による正確なフットプリント生成 (下記 BOM)
- `usb-audio-interface-pcb.circuit.tsx` の作成: 全 IC・コネクタ・受動部品の配置 +
  電源ツリー・USB・クロック連鎖・AK5554 全結線・ES9038・I2C・MIDI・オーディオ I/O の結線
- 仕様書の矛盾修正と変更ログ反映

## 仕様変更ログ (矛盾の修正)

データシートと照合した結果、仕様書ドラフトに以下の誤りがあり修正した。

1. **AK5554 の AVDD は 3.3V ではなく 5.0V (4.5-5.5V) 系**
   (AK5554VN データシート §7 Recommended Operating Conditions)。
   - 影響: 5V バスから LDO で 5V は作れない (ドロップアウト不足) ため、ADC アナログ電源は
     **TPS22918 出力の 5V_FILT をフェライト/LC でフィルタして直接供給**する方式に変更。
   - 当初案の「LT3045 → 3.3V AVDD(ADC)」を撤回。LT3045 は DAC とクロックの 2 個に減った。
   - TVDD は LDOE=H で 3.3V 供給、VDD18 (デジタルコア 1.8V) は内蔵 LDO 生成 (外部供給不要、
     安定化キャップのみ)。VREFH1/2 = AVDD(5V)、VREFL1/2 = AVSS。
   - 入力フルスケール Vin = 0.56 × VREFH = 2.8Vpp (~1Vrms)。ラインレベルに整合。

2. **ES9038Q2M のパッケージは QFN-40 ではなく 30-QFN (3×5mm)**
   (ES9038Q2M データシート v1.4 p.1)。フットプリントは import 済みで正しい。

3. **ES9038Q2M は typ 40mW と低消費**。ドラフトの「DAC が想定より食う」懸念は撤回。
   電源レールは VCCA1/2・AVCC_L/R = 3.3V (アナログ)、DVCC = 3.3V、DVDD = 1.8V (コア)。

4. XMOS の電源レール構成を QF60B データシートで確認:
   コア 0.9V (VDD1-12)、I/O 3.3V (VDDIOL/R/T)、1.8V (VDDIOB181/182, USB_VDD18)、
   USB_VDD33 = 3.3V、PLL_AVDD = 0.9V フィルタ。シーケンスは 3.3V+1.8V → 0.9V、
   VDDIOB18 を最後にしない。

## 検証できたこと / できないこと

### 検証できたこと
- 全部品が JLCPCB 実在部品で、`tsci import` により正確なフットプリント (パッド寸法・ピン数)
  を取得済み。配置 (pcbX/pcbY) と回路図座標 (schX/schY) を機能ブロック単位で付与。
- 電源ツリー・クロック連鎖・USB・I2C・AK5554 のモード/制御ピン (PCM I2S スレーブ + I2C) は
  データシートに基づき確定的に結線。
- **`tsci check netlist`: Errors 0 / Warnings 0** — 回路 JSON が正しく生成され、全 import が
  解決し、ネット接続に不整合なし (ツールが検出できる範囲)。
- **`tsci check placement`: Errors 0 / Warnings 0** — 全部品が基板内に収まり、パッド重なり・
  コートヤード衝突・コネクタ本体干渉なし。120×85mm 4 層基板。
- これらが「パーツを並べて配置を済ませる」の達成内容。電気的・実機的な動作保証ではない。

### 検証できないこと (ハードウェア実機・電気的検証は不可)
- **実機テスト不可**: 基板未発注のため、電源電圧・USB 列挙・I2S 疎通・音質は未検証。
- **完全な autorouting / DRC 未完**: v3 ボイス基板同様、この密度では autorouter 単独で
  DRC クリーンにできない見込み。最終配線・内層プレーン・DRC は KiCad export 後に手作業。
- tscircuit はアナログ回路の動作シミュレーションを行わないため、差動変換・LPF・MIDI 電流
  ループの「電気的な正しさ」はレビューと実機でのみ確認可能。
- **スナップショット SVG は未コミット**: `tsci snapshot` の PCB レンダリングが本基板の密度
  (120×120mm・約80部品) では非常に低速で実用的に完了しなかったため、旧レイアウトの SVG は
  削除した。必要時に `cd schematic && npx tsci snapshot usb-audio-interface-pcb.circuit.tsx -u`
  で再生成すること (時間がかかる)。netlist/placement チェックは上記の通りクリーン。

## 必ず解決すべき TODO (発注前)

優先度順:

1. **TODO(PORTMAP)**: XMOS の X0Dxx/X1Dxx への機能割当 (I2S BCLK/LRCK/DAC/ADC1/ADC2、
   I2C、MCLK_SEL、MIDI RX/TX、ボタン/LED、リセット) は **仮割当**。xcore.ai のポート表
   (1bit/4bit/8bit ポートの物理ピン群) と `sw_usb_audio` のポート定義に合わせて再割当し、
   I2S が単一クロックブロック + 適切なポートに載るか検証する。これはファームと回路の協調設計。
2. **TODO(LM27762)**: import の負側出力ピン (pin6-9) が未命名。データシートで OUT_NEG /
   EN_NEG / FB_NEG / フライングキャップ C1-/C2± を確定し、VOP_NEG (-4.5V) を結線する。
   現状は +側 (VOP_POS) のみ結線。オペアンプの負レールが未接続なので**必須**。
3. **TODO(AFE)**: 入力 SE→差動変換は現状「正側 (AINxP) のみ」結線。反転側 (AINxN) を作る
   2 段目 (反転ユニティ or 差動アンプ) と、コモンモード電圧 (AVDD/2 ≈ 2.5V) のバイアスを
   追加する。差動を作らないと ADC のダイナミックレンジ/CMRR が活きない。
4. **TODO(OUT)**: ES9038 差動出力 → opamp の I/V・LPF の抵抗/容量を確定 (現状は結線骨子のみ)。
5. **TODO(DAC WS)**: ES9038Q2M の I2S ワードクロック (LRCK/WS) を FSYNC ピンに暫定結線。
   ES9038Q2M データシートのシリアルポート設定で正しいピン/モードを確認する。
6. **TODO(PW)**: AK5554 の PW0-2 (チャンネル合算選択) を暫定 GND。4ch 独立動作になる正しい
   設定をデータシートの summation table で確認する。
7. **TODO(SEQ)**: 電源シーケンス (3.3V+1.8V → 0.9V) は現状コア buck の EN を V3V3 に繋いだ
   簡易版。確実な順序保証のため EN スーパーバイザ / 適切な RC 遅延を設計する。
8. **TODO(buck passives)**: TPS62823/TPS62913 のインダクタ (代表値 1uH/2.2uH) と FB 分圧・
   補償を各データシートで確定。インダクタの JLCPCB 部品番号も未確定。
9. **TODO(XO)**: SX3M 系 XO のピン (OUT/OE/NC) をデータシートで確認。OE があれば mux を
   使わず OE 選択も可。低ジッタ重視なら NDK/Crystek 級への差し替えも検討 (3225 互換)。
11. **TODO(JACK_FP)**: ジャックはマル信 **MJ-352W-O** (3.5mm ステレオ・3 端子・スイッチなし・
    L 型・スルーホール、秋月 g108958)。端子 1=Tip, 2=Ring, 3=Sleeve(GND)。手はんだ実装
    (JLCPCB SMT 対象外)。フットプリントのホール座標 (横ピッチ約 5.05/4.55、中央端子の縦
    オフセット約 2.1mm、3-φ0.8) は図面の概略値で実装したため、発注前に
    `docs/datasheets/MJ-352W-O-datasheet.pdf` の寸法で正確な座標を確定すること。
10. **LT3045 データシート**: analog.com が自動ダウンロードを拒否 (HTTP/2 / タイムアウト)。
    手動で取得して `docs/datasheets/LT3045-datasheet.pdf` に保存すること。

## BOM (確定済み・JLCPCB)

| 部品 | 型番 | LCSC | パッケージ |
|---|---|---|---|
| USB オーディオ MCU | XU316-1024-QF60B | C6617472 | QFN-60 |
| 4ch ADC | AK5554VN | C2651627 | QFN-48 EP |
| ステレオ DAC | ES9038Q2M | C2682306 | 30-QFN |
| ロードスイッチ | TPS22918DBVR | C131941 | SOT-23-6 |
| Buck 0.9V | TPS62823DLCR | C2693497 | QFN |
| Buck 1.8V/3.3V | TPS62913RPUR ×2 | C5189914 | QFN |
| LDO (DAC/CLK) | LT3045IDD ×2 | C666584 | DFN-12 |
| ± LDO | LM27762DSSR | C473398 | WSON-12 |
| XO 22.5792MHz | SX3M22.5792M20F30TNN | C2901572 | 3225 |
| XO 24.576MHz | SX3M24.576M20F30TNN | C2901574 | 3225 |
| クロック mux | SN74LVC1G157DC | C22469913 | SC70-6 |
| オーディオ opamp ×3 | OPA1612AIDR | C94590 | SOIC-8 |
| USB-C | (既存 import) | TYPE_C_16PLC_H10_0 | - |
| USB ESD | USBLC6-2SC6 | (既存) | SOT-23-6 |
| MIDI 絶縁 | H11L1S | (既存) | DIP/SMD |
| MIDI out バッファ | 74HC04 | (既存) | SOIC-14 |

## ガーバー生成 (発注時)

`.claude/rules/schematic.md` の通り **KiCad 経由**で生成すること。

```bash
cd schematic
bash scripts/gerbers_via_kicad.sh usb-audio-interface-pcb.circuit.tsx \
  fab/usb-audio-interface/usb-audio-interface-gerbers.zip
```

`tsci export -f gerbers` は JLCPCB CAM が取り込めないため使用しない。
