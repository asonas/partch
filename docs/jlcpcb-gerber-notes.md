# JLCPCB ガーバー生成の知見（tscircuit → KiCad 経由）

## 結論（先に要点）

**JLCPCB に発注するガーバーは `tsci export -f gerbers` で作らない。KiCad 経由で作る。**

```bash
cd schematic
bash scripts/gerbers_via_kicad.sh <module>.circuit.tsx fab/<dir>/<module>-gerbers.zip
```

`tsci export -f gerbers`（内部ライブラリ `circuit-json-to-gerber 0.0.50`）が出力する
ガーバーは複数の非標準構造を含み、JLCPCB の CAM が取り込めない。KiCad が出力する
素の RS-274X ガーバーは世界中で JLCPCB に受け付けられている標準そのものなので、
tscircuit をいったん KiCad ボード形式に変換してから KiCad 自身でプロットする。

## 背景：監査が3回連続で失敗した

basic-oscillator v1 基板（注文 12862979A）で JLCPCB のガーバー監査が3回失敗した。

1. **Y6**: 「top/bottom copper をインポートできない、bottom silkscreen 層が無い」
2. **(中間)**: 「ファイルを CAM ソフトに取り込めない、RS-274-X 形式で生成し直して」
3. **Y8**: 「ファイルを開けない、RS-274-X 版で生成し直して」

当初は症状ごとに後処理パッチ（`fix_gerber_macros.py`）で対処したが、直すたびに別の
問題が露出して通らなかった。これは「tscircuit の癖のある出力を、JLCPCB の不透明な
CAM を相手にブラインドで継ぎ接ぎする」アプローチ自体が誤りだった。

## tscircuit ガーバー出力の非標準構造（root cause）

`circuit-json-to-gerber 0.0.50` の出力を解析して判明した問題点:

- **独自アパーチャマクロ `HORZPILL` / `VERTPILL`**（ピル/スタジアム形パッド用）。
  さらにマクロ内コメント行 `0 $4 = Circle center offset` に RS-274X 必須の `*`
  終端子が欠落していた。ピル形状は標準オブラウンド `O,XxY` と数学的に同一なので
  本来カスタムマクロは不要。
- **`G04 aperture END LIST`（アパーチャ定義終了宣言）の後に、描画データの途中で
  アパーチャを定義**している（`%ADD40` 等）。RS-274X 上は合法だが、KiCad は絶対に
  やらず、多くの CAM パーサが「定義は全てヘッダ」を前提にするため弾かれる。
- **取り付け穴（3.2mm の `<hole>`）を PTH と NPTH の両方に二重出力**するバグ。
  物理的には4個の穴が、PTH ドリルにも4個・NPTH ドリルにも4個＝計8回ドリルされる。
- Gerber X2 属性（`%TF` 等）。ただし X2 自体は KiCad もデフォルトで出力し JLCPCB が
  受けるので、これ単独は主因ではない。

## 正しい解決：KiCad 経由

`scripts/gerbers_via_kicad.sh` の処理:

1. `tsci export <tsx> -f kicad_pcb` で tscircuit 回路を KiCad ボードに変換
   （`tsci export -o` は先頭スラッシュを落とすので相対パスで出力してから移動する）
2. KiCad 9（`/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli`）で
   - `pcb export gerbers --no-x2`（素の RS-274X、Protel 拡張子）
   - `pcb export drill --format excellon --excellon-units mm --excellon-separate-th`
3. `.gtl/.gbl/.gto/.gbo/.gts/.gbs/.gtp/.gbp/.gm1` + `PTH/NPTH.drl` + `.gbrjob` を zip 化

## 変換の正しさを検証した結果

tscircuit → KiCad 変換でデータが欠落・歪曲していないことを確認済み:

- **トップ銅層をレンダリングして tscircuit 版と画素単位で一致**（配線・パッド・接続が同一）。
- ドリルの整合: KiCad 版はむしろ tscircuit の二重取り付け穴バグを自動修正していた
  （PTH 242→正しい 238、NPTH に 3.2mm×4 を正しく分類）。
- 銅ベタ（v2 は zone 25 個 / filled_polygon 7365 個）も filled のまま保持され、
  ガーバーでは `G36/G37` 領域として正しくプロットされる。
- 全ガーバーが素の RS-274X（`%TF/%TA/%TD` の実コマンド数 0。X2 属性は `--no-x2`
  により `G04 #@!` コメントに降格され、旧 CAM でも無害）。

3基板すべてを KiCad 経由で再生成済み:

| 基板 | 出力 |
|---|---|
| v1 | `fab/basic-oscillator/basic-oscillator-pcb-gerbers.zip` |
| v2 | `fab/basic-oscillator/basic-oscillator-v2-pcb.circuit-gerbers.zip` |
| powerbase-pd | `fab/powerbase-pd/powerbase-pd-pcb-gerbers.zip` |

> **2026-07-04 追記:** その後の調査で `gerbers_via_kicad.sh` に 2 つの問題が見つかった。
> (1) 4 層基板の内層 In1.Cu/In2.Cu をプロットしていない（autorouter は内層に配線する）、
> (2) tscircuit 0.0.1923 以降は standalone `<via>` のエクスポートが KiCad 9 で読めず
> 前段の正規化が必要。発注前検証の全手順は `docs/tscircuit-jlcpcb-workflow.md` を参照。
> 上表の powerbase-pd の zip は内層欠落のため使用禁止（要再生成）。

## 教訓

- ベンダーの不透明なツール（JLCPCB CAM）相手に、自前生成物の非標準出力をブラインドで
  パッチし続けない。**業界標準の生成経路（KiCad）に乗せ替える**のが根本解。
- 推測で直す前に実データを計測する。ドリル本数・アパーチャ定義位置・レンダリング比較で
  事実を押さえてから手を動かす。
- `fix_gerber_macros.py` は経緯記録として残すが、今後は使わない。
