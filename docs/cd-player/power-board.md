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
| FB1 | フェライトビーズ BLM31PG121SN1L (120Ω@100MHz, 3.5A, DCR 20mΩ) | C85841 | 1206 | 出力ポストフィルタ。拡張。旧 C1015 (800mA) は定格不足で置換 (2026-07-05) |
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
  これに 1µF/10µF/10k/SS34/小抵抗・TPS5430 等を加え大半が Basic。
- **回避不能な Extended（6種）**: USB-C(C165948)・インダクタ(C83467)・CH224K(C970725)・
  PTC ヒューズ F1/F2(C960026、同型で1種)・USBLC6 U3(C2687116)・**FB1 電力フェライト
  (C85841、2026-07-05 追加。Basic の C1015 は 800mA で定格不足のため正しさ優先で +$3)**。
- D2(TVS SMAJ12A)は preferred のため手数料免除。
- **Extended を 8 種 → 6 種に削減**（ローディング手数料 約$6 削減）。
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

### 2026-07-05 再検証（fix/cd-player-power-fab ブランチ）

- tscircuit 0.0.1923 + `scripts/verify_board.sh` による JLCPCB 実基準検証で
  **DRC エラー 0 / 未結線 0**（自動修正 2 パスで収束、決定的に再現）
- tsx 変更: FB1 → C85841 (1206)、SBU パッドのダミーネット接続、J1 シェル穴キープアウト、
  `minTraceWidth="0.15mm"` + `minTraceToPadEdgeClearance/minViaEdgeToPadEdgeClearance="0.16mm"`、
  J1 VBUS エスケープ 1.2→0.8mm（隣接 SBU パッドと幾何的に共存できないため）
- fab 一式は検証済みボード（`.verify/cd-player-power-pcb.kicad_pcb`）から再生成。
  ガーバー 2 層・ドリル 0.15-0.3mm・gbrjob 整合を確認、KiCad 3D レンダで目視確認済み
- 既知の妥協点は §7 の「残る既知の妥協点」を参照（VBUS 主経路 0.15mm 等）

## 7. 未確定・TODO

- **基板外形（70×50mm）は仮**。光学ドライブ HLDS GUD1N の実寸計測後、筐体に合わせて改訂する場合がある
  （電気的には独立基板なので、bring-up 用にはこのまま発注可）。
- J4/J5（Pi 接続ヘッダ）の実装方法（直角ヘッダ / ケーブル / Pi の micro-USB or テストパッド PP22/PP23）。
- Pi のデータ用 USB はホストモード。基板から Pi への接続経路を実機で確定する。
- LED D1 の視認性。0805 チップ LED に変更済みのため基板面発光（本項の旧 side-view 記述は 08aab87 で置換済み）。

### 発注前 TODO（2026-07-04 レビュー → 2026-07-05 改修完了）

KiCad DRC + JLCPCB 能力照合によるレビューと、その改修記録。手順は
`docs/tscircuit-jlcpcb-workflow.md` を参照。

- [x] **FB1（ポストフィルタ フェライト）の電流定格不足** → **BLM31PG121SN1L（C85841、1206、
      120Ω@100MHz、定格 3.5A@85°C、DCR 20mΩ max）へ置換済み**。旧 C1015（GZ2012D101TF、
      800mA/150mΩ）は V5 全負荷（連続 ~1.5A・ピーク 2.2A）に対し定格不足で、飽和 + ~0.23V
      降下 + 発熱していた。トレードオフ: C85841 は Extended のため部品種数 +1（+約$3）
- [x] ~~ビアドリル 0.2mm が JLCPCB 2 層の最小 0.3mm を下回る~~ → **誤指摘だった。**
      公式 capabilities（2026-07-05 確認）では**ビア最小はドリル 0.15mm / 径 0.25mm で
      層数によらず共通**（推奨ドリル 0.2mm）。0.2mm ドリルは問題ない。ビア寸法の board プロップ
      指定も試したが、autorouter がパッド径 0.3mm 前提で障害物計算するため 0.45mm 以上を
      指定すると近接ショートを生むことが判明し、**デフォルト（0.3/0.2）+ verify_board.sh の
      自動修正**に落ち着いた
- [x] USB_DP 未結線（J1 pad8-pad10）→ **解消**。原因は「ネット未接続のパッド（SBU）を
      autorouter が障害物扱いしない」バグで、SBU をダミーネット（SBU1/SBU2）に接続することで
      ルーティングが完走するようになった
- [x] J1 NPTH 穴への配線接近 → **`<keepout>` 円 2 個で解消**（シェル穴 φ0.75 に半径 0.8mm）
- [x] DRC クリーン化: `scripts/verify_board.sh` の自動修正（違反ビアのドリル 0.15mm 縮小 /
      ビア迂回 / 未使用パッド縮小、いずれも衝突チェック付き）で **JLCPCB 実基準の
      エラー 0 / 未結線 0 に収束**（2 パス、決定的）
- [x] fab 一式再生成（2026-07-05）: ガーバーは検証済み `.verify/*.kicad_pcb` から
      `gerbers_via_kicad.sh` で生成（tsx から再エクスポートすると別ルートになるため禁止）。
      BOM/CPL も再生成し FB1 = C85841 を反映

**残る既知の妥協点（発注は可能、実測で確認する）:**

- [ ] **VBUS（9V 入力バス）の主経路が大半 0.15mm 幅**。連続 ~1A で電圧降下 ~70mV・
      温度上昇 ~25-30°C と見積もり（1oz、経路 ~20mm）。プロトタイプ 5 枚では許容と判断。
      対策候補: `--widen` オプション（実験的、現状は違反が収束しない）の成熟、または
      KiCad 手動太線化。実機で TPS5430 入力電圧と基板温度を確認する
- [ ] J1 (USB-C) のシェル穴パッドが基板端から 0.33mm。JLC 最小 0.2mm 内だが PCBA 推奨
      （>0.3mm）ぎりぎり。外形改訂時に 0.5mm 以上へ広げると安全
- [ ] verify_board.sh の自動修正で一部ビアがドリル 0.15mm（JLC 最小値ちょうど）になる。
      発注時に追加費用や警告が出ないか確認する
