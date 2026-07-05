# tscircuit → JLCPCB 発注前検証ワークフロー

tscircuit を一次ソースとして設計し、JLCPCB へ PCB/PCBA を発注するまでの検証手順と、
2026-07-04 の powerbase-pd レビューで確立した知見をまとめる。すべて CLI（Bash）だけで
完結し、AI エージェントが単独で回せることを前提にする。

## ツールの役割分担

| ツール | 役割 |
|---|---|
| **tscircuit** | 一次ソース。回路・配置・ネットはすべて `.circuit.tsx` で管理し、変更は必ずここに反映する |
| **KiCad 9** | ヘッドレス検証エンジン（`kicad-cli pcb drc`）とガーバー生成エンジン。手編集はしない（`docs/jlcpcb-gerber-notes.md` 参照） |
| **EasyEDA Pro** | 任意。PCBA 部品の再アサインや目視確認に使う（`docs/easyeda-migration-notes.md` 参照）。通常フローでは不要 |

KiCad のパス（macOS）:

```
KCLI=/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli
KPY=/Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/3.9/bin/python3
```

`$KPY` は pcbnew モジュール入りの KiCad 同梱 Python。`create wxApp before calling this`
という assert 警告が stderr に出るが無害（stdout は正常）。

## 発注前検証パイプライン

**`schematic/scripts/verify_board.sh <module>.circuit.tsx` で以下の手順 1〜4 を一括実行できる**
（JLCPCB 実基準の DRC まで。NG なら exit 1）。tscircuit を最新版で追従する運用のため、
**発注前と tscircuit バージョン更新後に必ず全対象基板でこのスクリプトを回す**こと。
これが「更新でエクスポートが壊れていないか」の回帰ゲートを兼ねる。

autorouter は**再生成のたびに結果が変わる**。発注に使う kicad_pcb を確定したら、
必ずその同一ファイルに対して DRC → ガーバー生成まで一気通貫で行うこと。
以下は手動で行う場合の各ステップ:

```bash
cd schematic

# 1. tscircuit → KiCad ボード
npx tsci export <module>.circuit.tsx -f kicad_pcb -o board.kicad_pcb

# 2. ★ビア layers の正規化（後述のリグレッション対策。KiCad が読めるようになる）
perl -0pi -e 's/\(layers (?:F\.Cu|In1\.Cu|In2\.Cu|B\.Cu)(?: (?:F\.Cu|In1\.Cu|In2\.Cu|B\.Cu))+\)/(layers F.Cu B.Cu)/g' board.kicad_pcb

# 3. ★ゾーン再充填（正規化でビアが through 化されるため fill が古くなる）
"$KPY" - <<'EOF'
import pcbnew
b = pcbnew.LoadBoard('board.kicad_pcb')
pcbnew.ZONE_FILLER(b).Fill(b.Zones())
b.Save('board.kicad_pcb')
EOF

# 4. DRC（JSON で受けて後述の基準表でフィルタする）
"$KCLI" pcb drc --format json -o drc.json board.kicad_pcb

# 5. ガーバー生成（4 層なら In1.Cu/In2.Cu を必ず含める）
"$KCLI" pcb export gerbers --no-x2 \
  -l "F.Cu,In1.Cu,In2.Cu,B.Cu,F.Paste,B.Paste,F.SilkS,B.SilkS,F.Mask,B.Mask,Edge.Cuts" \
  -o gbr/ board.kicad_pcb
"$KCLI" pcb export drill --format excellon --excellon-units mm \
  --drill-origin absolute --excellon-separate-th -o gbr/ board.kicad_pcb

# 6. zip（内層は .g2/.g3 拡張子で出る）
(cd gbr && zip -j out.zip *.gtl *.gbl *.g2 *.g3 *.gto *.gbo *.gts *.gbs *.gtp *.gbp *.gm1 *.drl *.gbrjob)
```

最後に **https://jlcdfm.com の無料 DFM ツールに zip を通す**。工場 CAM と同一ルールで
30 以上のチェックが走り、Danger 判定は発注監査でもそのまま落ちる。

`scripts/gerbers_via_kicad.sh` は上記の手順 2・3 と内層プロットが未対応（2026-07-04 時点）。
修正するまでは 4 層基板に使ってはいけない。2 層基板でも tscircuit のバージョンによっては
手順 2 が必要になる（下記リグレッション）。

## tscircuit 側の既知の落とし穴（2026-07-04 検証）

### 1. autorouter は全トレースを 0.15mm で引く

電源ネット（数百 mA 以上）も 0.15mm（一部 0.1mm）で配線される。1oz 銅箔の 0.15mm は
許容 約0.3A なので、**電源基板では発注前にトレース幅の確認が必須**。`<trace>` には
`width` / `thickness` プロップがあるので電源ネットに明示指定する（autorouter が尊重するかは
基板ごとに要検証。効かない場合は KiCad 上での手修正に切り替える）。確認コマンド:

```bash
# kicad_pcb からネット別トレース幅の分布を出す（0.15 しか無ければ未対策）
grep -A4 '(segment' board.kicad_pcb | grep '(width' | sort | uniq -c
```

### 2. standalone `<via>` の kicad_pcb エクスポートが KiCad 9 で読めない

tscircuit 0.0.1923（cli 0.1.1533）は、standalone `<via>`（サーマルビア等）を
`(layers F.Cu In1.Cu In2.Cu B.Cu)` のように**接続層の列挙**で出力する。KiCad のビアは
開始/終了の 2 層しか受け付けないため、`kicad-cli` が「基板の読み取りに失敗しました」で
一切読めなくなる（エラー詳細は出ない）。旧バージョン（0.0.1875 / cli 0.1.1489）では発生
しなかった。パイプライン手順 2 の perl 正規化で through-via 化すれば読める。tscircuit は
物理的には全ビアを through で製造する前提なので、この正規化で電気的な意味は変わらない
（powerbase-pd で正規化後の KiCad DRC により接続保持を確認済み）。

### 3. `layers={4}` にすると autorouter は内層に配線する

「4 層だが実配線は表裏だけ」という思い込みは危険。powerbase-pd では In1/In2 に
216 セグメントが引かれていた。**ガーバーに内層が入っていないと断線基板が届く**。
gbrjob が 4 層宣言なのに銅箔ファイルが 2 枚しか無い zip は不良品。確認:

```bash
python3 -c "
import json; j = json.load(open('gbr/board-job.gbrjob'))
print(j['GeneralSpecs']['LayerNumber'], [f['Path'] for f in j['FilesAttributes'] if 'Copper' in f['FileFunction']])"
```

### 4. サーマルビアは「受け銅箔」が無いと放熱しない

裏面ベタが GND で、非 GND ネット（例: inverting コンバータの PowerPAD = 負電圧レール）の
サーマルビアを打っても、裏面ではベタからクリアランス分離され**ビア барrel 単体で浮く**
（KiCad DRC の via_dangling で検出できる）。放熱させたい層に同ネットの銅箔を用意すること。

### 5. autorouter のデフォルトビア（0.3mm 径 / 0.2mm ドリル）は 2 層基板では JLCPCB 能力未満

JLCPCB の最小ビアは **2 層: ドリル 0.3mm / 径 0.4mm**、4 層以上: 0.15mm / 0.25mm。
autorouter のデフォルト 0.3/0.2 は 4 層では通るが **2 層では監査落ち**する
（cd-player-power の fab zip で実例確認、2026-07-05）。2 層基板では `<board>` に
`minViaHoleDiameter="0.3mm" minViaPadDiameter="0.45mm"` を必ず指定する。

### 6. autorouter は NPTH（取付穴・コネクタ穴）への接近を制御できない

powerbase-pd では USB-C のシェル穴に配線とビアが 0.115〜0.17mm まで接近し、JLCPCB の
最小 0.2mm を割った。再生成のたびに発生箇所が変わるため、**エクスポートごとに DRC を回して
hole_clearance / hole_to_hole を確認する**しかない。

## KiCad DRC 違反 → JLCPCB 実基準の対応表

KiCad デフォルトルールは JLCPCB より厳しい項目が多く、DRC エラー数をそのまま信じると
過剰対応になる。JLCPCB 4 層（1oz）の実基準でフィルタする:

| KiCad DRC 違反 | KiCad 既定 | JLCPCB 4層の実基準 | 判定 |
|---|---|---|---|
| clearance | 0.20mm | **0.09mm** | 0.09 以上なら製造可。無視してよい |
| drill_out_of_range | 0.30mm | **0.15mm** | 0.2mm ドリルの autorouter ビアは問題なし |
| via_diameter | 0.50mm | **0.25mm** | 0.3mm ビアは問題なし |
| annular_width | 0.10mm | **0.05mm**（via 0.25/0.15 由来） | 0.05 なら通るが余裕ゼロ。jlcdfm で警告は出る |
| copper_edge_clearance | 0.50mm | **0.2mm**（PCBA 基板は 0.3mm 推奨） | 0.3 未満だけ対処 |
| hole_clearance / hole_to_hole | 0.25mm | **0.2mm** | **0.2 未満は実監査リスク。必ず対処** |
| via_dangling | - | -（電気的問題なし） | 設計意図の確認（サーマルビア受け銅箔） |
| isolated_copper | - | 問題なし | ゾーン refill 後に消えることが多い |
| text_height / text_thickness | 0.8mm / 0.08mm | 推奨 1mm / 0.15mm | 小さすぎると印刷が潰れるだけ。任意 |
| lib_footprint_issues | - | - | tscircuit ライブラリ不在の警告。無視 |
| unconnected_items | - | - | **0 件であること。autorouter の取りこぼし検出**|

drc.json のフィルタ例（実基準を下回るものだけ抽出）:

```bash
python3 - <<'EOF'
import json, re
j = json.load(open('drc.json'))
lim = {'hole_clearance': 0.2, 'hole_to_hole': 0.2, 'clearance': 0.09, 'copper_edge_clearance': 0.2}
for v in j['violations']:
    m = re.search(r'現状 ([\d.]+) mm', v['description'])
    if v['type'] in lim and m and float(m.group(1)) < lim[v['type']]:
        print(v['type'], m.group(1), '|', ' | '.join(i['description'][:60] for i in v['items']))
print('unconnected:', len(j['unconnected_items']))
for u in j['unconnected_items']:
    print(' ', [i.get('description') for i in u['items']])
EOF
```

## JLCPCB 能力値スナップショット（2026-07 時点、公式ページ調査）

出典は jlcpcb.com/capabilities/{pcb,pcb-assembly}-capabilities と help 記事。
発注時に最新の表を再確認すること。

### PCB（4 層 / 1oz 外層）

- 最小トレース/スペース 0.09/0.09mm、2oz は 0.15/0.15mm
- 最小ビア: ドリル 0.15mm / 径 0.25mm。ビア穴間 0.2mm、部品パッド穴間 0.45mm
- アニュラーリング: 推奨 0.20mm、絶対最小 0.15mm
- 銅箔-基板端: 0.2mm 以上（**PCBA 付きは 0.3mm 超推奨**。分割ルーティング公差 ±0.2mm のため）
- 内層ビア-銅箔クリアランス 0.2mm

### PCBA: Economic vs Standard

| 項目 | Economic | Standard |
|---|---|---|
| 実装面 | 片面のみ | 両面可 |
| セットアップ費 | $8 | $25/面（両面 $50） |
| 最小パッケージ | 0402 | 0201 |
| フィーダ費 | Basic 無料 / Extended $3/種 | 全部品 $1.5/種 |
| フィデューシャル・レール | 不要（JLC が無償付与） | 必要 |

- 部品高さの公式上限は**公表されていない**。SMT 機に入らない部品は手載せ扱い（手数料加算）
- 背の高い筒型 SMD アルミ電解は Economic 不可 → Standard 強制（powerbase-pd で経験済み）
- **基板端からのコネクタオーバーハングは可**（重心が基板上にあること）。キャリア治具費が
  かかる場合がある（数量 1-29 で治具 2 個、価格は発注時見積もり）
- THT アセンブリ可: 手はんだ $3.5/注文 + 約$0.016/ジョイント、納期 +1 日
- **DNP の THT ランドは追加費用なし**。BOM に載せない（または LCSC 無し）だけでよい

### ガーバー / BOM / CPL

- KiCad 9 公式ガイドは X2 有効を推奨するが、実績のある `--no-x2`（素の RS-274X）継続で問題ない
- CPL の回転値は **JLCPCB 部品ライブラリの 0 度基準**で解釈され、KiCad/tscircuit の 0 度と
  ずれる部品が多い（QFN、SOT-23、SOIC、極性部品）。**発注プレビューの 3D で極性・方向性の
  ある部品を全数目視**し、ずれていれば CPL の Rotation セルを直して再アップロードする
- CPL 必須列: Designator, Mid X, Mid Y, Layer, Rotation（正 = 反時計回り）
- 監査でよく落ちる KiCad 起因の問題: Edge.Cuts が閉じていない、ドリルファイル欠落/単位違い、
  内層クリアランス、エッジ 0.2mm 未満の銅箔

## 発注前チェックリスト（tscircuit 基板共通)

1. `tsci build` が通る、`unconnected_items` が 0 件
2. 電源ネットのトレース幅を確認した（0.15mm のままの電源ラインが無い）
3. 4 層なら内層ガーバー（.g2/.g3）が zip に入っている。gbrjob の層数と銅箔ファイル数が一致
4. KiCad DRC を実基準表でフィルタし、hole_clearance / hole_to_hole 0.2mm 未満が無い
5. jlcdfm.com で Danger 0 件
6. BOM/CPL 再生成が最終 tsx と同期している（`scripts/gen_bom_cpl.py`）
7. 発注プレビュー 3D で極性部品（ダイオード、LED、IC、コネクタ）の向きを全数確認
8. 片面 SMT 意図なら Assembly Side: Top のみ、Economic PCBA を選択

## 関連ドキュメント

- autorouter が解けない高密度基板の分割方針: `docs/dip-module-architecture.md`
- ガーバーを KiCad 経由で作る理由と経緯: `docs/jlcpcb-gerber-notes.md`
- EasyEDA Pro への移行手順（任意経路): `docs/easyeda-migration-notes.md`
- powerbase-pd 固有のレビュー結果: `docs/modules/powerbase-pd.md` と
  `docs/easyeda-migration-notes.md` §2
