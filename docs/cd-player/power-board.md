# CD プレーヤー 電源基板 仕様

ファイル: `schematic/cd-player-power-pcb.circuit.tsx`

ラックマウント自作 CD プレーヤー用の電源基板。USB-PD から 9V を取り出し 5V/3A を生成、
さらに光学ドライブ用の「電源注入 + データ中継」USB-A ハブを統合する。partch PowerBase PD
の +5V 系を単レール化して流用した。

## 1. 動作原理

```
USB-C(PD) ── F1(PTC) ── CH224K (PD sink, 9V 要求) ── 9V バス(VBUS)
     VBUS ── TPS5430 buck ── 5V / 3A (V5)
     V5  ──┬─→ J4 (Pi Zero 2 W へ GPIO 5V 給電)
           └─→ J3(USB-A).VCC (光学ドライブへ 5V 給電)
光学ドライブ ──USB-Aオス──→ J3(USB-A) ── D+/D- は基板上を通って J5 ──→ Pi の USB データ(ホスト)
```

- **9V を選ぶ理由**: PD モバイルバッテリはほぼ全機種が 9V PDO に対応する一方、12V は非対応機が
  多い。据置（PD 充電器）とポータブル（PD バッテリ）の両対応のため 9V 固定とした。
- **USB-A ハブの肝**: ドライブの USB アダプタは USB-A 1 本にデータと電源が同居する。これを電源専用
  ポートに挿すと給電できてもデータが Pi に届かない。そこで J3 は **VBUS=自前 5V レール、
  D+/D-/GND は基板を通して J5 経由で Pi へ中継**する「電源注入＋データスルー」ポートにする。
  ドライブは Pi を経由せず自前レールから給電され、スピンアップ電流と Pi の給電力不足を回避できる。

## 2. 電源バジェット（5V レール）

| 負荷 | ピーク |
|---|---|
| Pi Zero 2 W | ~0.6A |
| 光学ドライブ スピンアップ | ~1.5A |
| PCM5102A DAC / OLED | ~0.05A |
| 合計 | ~2.2A < 3A (TPS5430 定格) |

入力 9V@~1.4A。9V/2A 対応の PD バッテリで余裕。

## 3. 主要部品（型番・値）

| 部品 | 値/型番 | LCSC | フットプリント | 備考 |
|---|---|---|---|---|
| J1 | USB-C TYPE-C-31-M-12 | C165948 | (import) | PD 入力。拡張 |
| F1 | PTC 2A/30V | C960026 | 1812 | 入力過電流保護。拡張 |
| D2 | TVS SMAJ12A | C19077531 | sma | 入力サージ保護。9V 向け(クランプ~19.9V<36V)。preferred(手数料免除) |
| U1 | CH224K | C970725 | (import) | PD シンク。9V=CFG1→6.8k→GND。拡張 |
| R_CFG | 6.8kΩ | C23212 | 0603 | 9V 選択抵抗。Basic |
| R1 | 1kΩ | C21190 | 0603 | VDD 直列。Basic |
| C1 | 1µF | C15849 | 0603 | VDD デカップリング。Basic |
| R2 | 10kΩ | C17414 | 0805 | VBUS 検出。Basic(0603 版は在庫不安定のため 0805 化) |
| U2 | TPS5430DDAR | C9864 | (import) | 降圧 5V/3A。Basic |
| L1 | 33µH SWPA8040S330MT | C83467 | 8x8mm | 高 Isat。3A 級用。拡張 |
| D3 | SS34 | C8678 | sma | キャッチダイオード 3A。Basic |
| Rt | 30kΩ | C22984 | 0603 | FB 上側。30k/10k→Vout 4.88V(5V±5%内)。Basic化 |
| Rb | 10kΩ | C17414 | 0805 | FB 下側。Basic |
| Cff | 100pF | C14858 | 0603 | フィードフォワード補償。Basic |
| Cin/Cf/C2 | 10µF/25V | C15850 | 0805 | 入出力セラミック。Basic |
| C3/Co1/Co2/Cbk | 22µF/25V | C12891 | 1206 | 入出力バルク。1206 25V で Basic 化(1210 比でわずかに DC バイアス増だが許容) |
| FB1 | フェライトビーズ | C1015 | 0805 | 出力ポストフィルタ。Basic |
| D1/D4/D5 | LED 緑 0805 | C2297 | 0805 | ステータス LED ×3(同型流用)。D1=PD成立 D4=5V出力OK D5=ドライブ給電OK。Basic化(基板内蔵で発光方向自由) |
| R3/R4/R5 | 4.7kΩ | C23162 | 0603 | LED 電流制限 ×3(各~0.6mA, 省電力)。Basic |
| **F2** | PTC 2A/30V | C960026 | 1812 | **ドライブ給電ポリヒューズ(F1 と同型)。ドライブ短絡を Pi から隔離** |
| **U3** | USBLC6-2SC6 | C2687116 | SOT-23-6 | **ドライブ USB データ ESD 保護。拡張** |
| J3 | USB-A メス AF 90° | C456018 | (import) | ドライブハブ。右アングル THT(手付け) |
| J4 | 2P ヘッダ 2.54mm | - | pinrow2 | Pi 5V 給電。THT(手付け) |
| J5 | 3P ヘッダ 2.54mm | - | pinrow3 | Pi USB データ。THT(手付け) |
| CE0H/CEHV | 100µF 任意 THT 電解 | (なし/DNP) | φ0.9 2.5mm | 秋月リード電解を手付け増設用 |

### 保護機能まとめ

- **入力**: F1(PTC 2A) + D2(TVS SMAJ12A, 9V 向けでクランプ < TPS5430 の VIN 絶対最大 36V) + 入力バルク。
- **レギュレータ**: TPS5430 内蔵の過電流リミット・熱シャットダウン・ソフトスタート。
- **ドライブ給電**: F2(ポリヒューズ)で V5 → V5_DRV → J3.VCC。ドライブ短絡時に F2 がトリップし Pi(J4) を巻き込まない。
- **ドライブ USB データ**: U3(USBLC6-2SC6)で D+/D- を ESD から保護(外部ケーブル経由の ESD で Pi の USB を壊さない)。
- **PD 入力極性**: USB-C 規格で保証(逆接続保護不要)。
- **ステータス LED ×3**: D1=PD成立(CH224K PG) / D4=5V出力OK(V5) / D5=ドライブ給電OK(V5_DRV, F2 トリップで消灯)。
  3 個とも同型 LED 流用で部品種を増やさず、各 ~0.6mA で省電力。J4 ピン配列もシルク表記(1=5V 2=GND)。

### Basic / Extended（コスト最適化）

受動部品は可能な限り JLCPCB Basic 部品を採用。少量(5枚)発注では Extended 部品の
ローディング手数料(約$3/種)が固定費として支配的になるため、Extended を削減した。

- **Basic 化した部品**: 22µF(C12891 1206)・30k(C22984、旧 30.9k)・LED(C2297 0805、旧 side-view 1606)。
  これに 1µF/10µF/10k/SS34/フェライト/小抵抗・TPS5430 等を加え大半が Basic。
- **回避不能な Extended（5種）**: USB-C(C165948)・インダクタ(C83467)・CH224K(C970725)・
  PTC ヒューズ F1/F2(C960026、同型で1種)・USBLC6 U3(C2687116)。いずれも Basic/preferred 代替なし。
- D2(TVS SMAJ12A)は preferred のため手数料免除。
- **Extended を 8 種 → 5 種に削減**（ローディング手数料 約$9 削減）。
- **インダクタ C83467 は在庫が少ない(数百個オーダー)**。発注時に在庫を確認し、欠品時は同 33µH/
  高 Isat(≥3A) の代替(例 FXL0630-330-M C177245 等、フットプリント要再調整)に差し替える。

## 4. プロトタイプ（ブレッドボード相当）

製造版の前に、既製モジュールで動作確認できる:

1. **CH224K PD トリガ基板**（9V 設定 / 既製品）で USB-C から 9V を取り出す
2. **5V/5A 同期整流バックモジュール**（既製品）で 9V→5V
3. ブレッドボードで Pi・ドライブ・DAC へ給電し、USB-A ハブ部はジャンパで再現

製造版との差異: 製造版は CH224K + TPS5430 + 保護 + USB-A ハブを 1 枚に統合し、JLCPCB Economic
PCBA（オールセラミック）で発注可能にしている。

## 5. 製造（JLCPCB）

- 2 層基板（70×50mm）。裏面 GND ベタ。
- **ガーバーは KiCad 経由で生成**（`tsci export -f gerbers` は JLCPCB CAM が弾くため使わない。
  `.claude/rules/schematic.md` / `docs/jlcpcb-gerber-notes.md` 参照）:
  ```bash
  cd schematic
  bash scripts/gerbers_via_kicad.sh cd-player-power-pcb.circuit.tsx fab/cd-player-power/cd-player-power-pcb-gerbers.zip
  python3 scripts/gen_bom_cpl.py dist/cd-player-power-pcb/circuit.json fab/cd-player-power
  ```
- fab 一式: `schematic/fab/cd-player-power/`
  - `cd-player-power-pcb-gerbers.zip`（KiCad 製、標準 RS-274X + Excellon、12 ファイル）
  - `cd-player-power-pcb-BOM.csv`（SMT 20 種）
  - `cd-player-power-pcb-CPL.csv`（実装 31 点）
- **オールセラミック構成なので Economic PCBA（Top 面のみ SMT）で発注可**。
- **手付けする THT 部品（PCBA BOM/CPL から自動除外済み）**: 各自 LCSC 等で購入し、基板受領後に手付け。
  - J3 USB-A メス `AF 90° WJDG`（C456018）
  - J4 2P ヘッダ / J5 3P ヘッダ（2.54mm）
  - CE0H / CEHV 任意 100µF リード電解（DNP、秋月等。不要なら未実装）
  - USB-C J1 は SMT+取付穴ハイブリッドなので PCBA 実装対象（手付け不要）

## 6. 検証状況

- ネットリスト: 検証済み（USB-A ハブの給電・データ中継含む）
- 配置 DRC: 0 エラー / 0 警告（D2↔C2 の 0.18mm コートヤード干渉は C2 を右へ 0.6mm 移動して解消）
- `tsci build` 内蔵 DRC: ショート/クリアランス違反 0。配線完了。残る警告は J4/J5 のフットプリント
  IoU 不一致（手付け部品で BOM 非掲載のため無視可）と pin 属性メタデータのみで製造に影響なし
- **電流容量・配線幅検証**（JLCPCB 標準 1oz/35µm・IPC-2221 外層基準。0.15mm≒0.6A / 0.675mm≒1.8A /
  0.8mm≒2.0A / 1.2mm≒2.7A @ΔT10°C）。circuit.json から実配線幅をネット別に集計して確認:
  - 高電流経路はすべて 0.67〜1.2mm を確保: 入力バス VBUS（~1.4A→主経路1.2mm）、スイッチノード
    PH/インダクタ V5_RAW（~2.2A→1.2mm）、ドライブ給電 V5_DRV（~1.5A→0.675mm=1.8A 容量）。
    入力部は F1 を J1 の VBUS パッド直近に再配置して経路を最短化。
  - 残る細線（許容と判断）: (1) **VIN_RAW = USB-C VBUS パッド引き出し**。コネクタの SMT パッドが
    各約0.6mm幅で 0.5mm ピッチのため autorouter が最小幅(0.15mm)で escape する（コネクタ固有の
    制約）。pin15/16 の 2 パッド並列＋ pin15 側は約3.5mmと短く、定常入力 ~0.6A・spinup 1.4A は
    数秒の過渡なので許容。(2) **J4=Pi 給電(V5)** は基板対角を渡る長経路で 0.15mm だが ~0.6A で
    電圧降下 ~0.1V・発熱小のため許容。(3) 容量/LED/ESD スタブは電流ほぼゼロ。
  - 改善余地: 実寸確定後の改訂版では入力 escape とPi給電をハンドルート or 銅ベタで太線化予定。
- 電源スパインは trace thickness で 1.2mm/0.8mm 指定（autorouter が密集部以外で反映）
- ガーバー: KiCad 9.0.5 で生成・zip 化済み
- 基板外形 70×50mm。四隅 M3 穴は縁から約4mm内側（穴縁〜板縁 ~2.4mm の余白）
- シルクは部品の上を避けて配置（USB-A の下に文字が回らないよう「DRIVE」は J3 右脇、
  タイトル/注記は上部空きバンド、Pi ラベルは J4/J5 上）。PCB PNG で目視確認済み

## 7. 未確定・TODO

- **基板外形（70×50mm）は仮**。光学ドライブ HLDS GUD1N の実寸計測後、筐体に合わせて改訂する場合がある
  （電気的には独立基板なので、bring-up 用にはこのまま発注可）。
- J4/J5（Pi 接続ヘッダ）の実装方法（直角ヘッダ / ケーブル / Pi の micro-USB or テストパッド PP22/PP23）。
- Pi のデータ用 USB はホストモード。基板から Pi への接続経路を実機で確定する。
- LED D1 の視認性。0805 チップ LED に変更済みのため基板面発光（本項の旧 side-view 記述は 08aab87 で置換済み）。

### 発注前 TODO（2026-07-04 レビュー結果）

KiCad DRC + JLCPCB 能力照合によるレビュー。検証手順は `docs/tscircuit-jlcpcb-workflow.md` を参照。

- [ ] **FB1（ポストフィルタ フェライト）の電流定格不足 — 既存 fab zip にも該当する回路欠陥**。
      FB1 = C1015（GZ2012D101TF、0805、定格 800mA、DCR 150mΩ）に V5 レール全負荷が直列に
      流れる（Pi 0.6A + ドライブ読取 ~1A / スピンアップ 1.5A ≒ 連続 1.5A・ピーク 2.2A）。
      定格の 2 倍超で飽和してフィルタ効果を失い、DCR で ~0.23V 降下（4.88V 出力が Pi/ドライブ
      端で 4.65V 以下に）+ 0.3W 超の発熱。**3〜4A 級の電力用フェライト（1206/1210）へ変更**
      するか、FB1 を 0Ω 化してセラミック＋電解のみでフィルタする。powerbase-pd で指摘済みの
      C1015 問題（`docs/easyeda-migration-notes.md` §2）と同根で、こちらは電流が大きいぶん深刻

- [ ] **ビアドリル 0.2mm が JLCPCB 2 層の最小 0.3mm を下回る — 既存 fab zip にも該当**。
      board-PTH.drl に T1C0.200（ビアドリル 0.2mm）が含まれる。JLCPCB の 2 層能力は
      ビアドリル 0.3mm / ビア径 0.4mm 以上（0.15/0.25 は 4 層以上のみ）。監査落ちまたは
      強制修正の対象。tsx の `<board>` に `minViaHoleDiameter="0.3mm"
      minViaPadDiameter="0.45mm"` を指定して再エクスポートする（v3 と同じ指定方法）

**結論: 既存 zip はそのまま発注せず、FB1 修正 + ビア寸法指定を入れて再生成する。**
再生成時は `scripts/verify_board.sh cd-player-power-pcb.circuit.tsx` を必ず通すこと。
以下は再エクスポート時に必須となる項目:

- [ ] tscircuit 0.0.1923 以降ではサーマルビア 4 個の standalone `<via>` により KiCad 9 が
      エクスポートを読めない。ビア layers 正規化ステップを必ず通す
- [ ] **autoroute は再生成ごとに劣化しうる**。2026-07-04 の再エクスポート検証では 6/18 検証時に
      無かった問題を確認: (1) U1 (CH224K) パッドと USB_DM ビアのクリアランス 0.059mm
      （ほぼショート、JLC 最小 0.09mm 未満）、(2) VBUS に 0.15mm 幅区間 54 セグメント（6/18 時は
      主経路 1.2mm 確保）、(3) USB_DP が J1 pad8-pad10 間で未配線、(4) J1 NPTH 穴に GND 配線が
      0.14mm 接近。**再エクスポート後は KiCad DRC + ネット別幅集計を必ず再実行**し、
      悪化していれば配置調整か再ルートで解消する
- [ ] J1 (USB-C) のシェル穴パッドが基板端から 0.33mm。JLC 最小 0.2mm 内だが PCBA 推奨
      （>0.3mm）ぎりぎり。外形改訂時に 0.5mm 以上へ広げると安全
