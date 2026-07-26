# Final Fix Report

## Status

最終ブランチレビューのCritical、Important、Minor findingと、今回スコープ内のRecommendationを修正した。

## 実装

- JSON契約へ共通front-view座標系、pin 1 datum、pin 2とpin 3の方向、行列方向、connector gender、mounting side、全24pinのrowとcolumn、THT padとSMD padの嵌合対応を追加した。
- 全signalへ`direction`、`source`、`sink`、`domain`を追加し、検証器で期待値との完全一致を検査するようにした。
- RFC 4180で必要となる引用符、引用符内comma、escaped quote、CRLFを扱う依存なしCSV parserを実装した。
- Seed3の指定13行について、Daisy pin name、STM32 pin name、primary functionを列単位で完全一致検査するようにした。
- D29、PB14、USB_HS_D-とD30、PB15、USB_HS_D+の組を厳密に検査するようにした。
- 詳細設計文書を必須成果物とし、欠落時は検証を失敗させるようにした。
- 詳細設計文書へ共通front-view番号図、KiCad実装面、鏡像の扱い、genderと嵌合規則を追加した。
- MIDI INのlogic-side出力からSeed3 UART RXとhardware THRU driverへfan-outし、UART TXとfirmwareを経由しない契約を追加した。
- Gate 2と受入条件へ、電源投入済みかつSeed3未起動またはfirmware停止中のhardware THRU試験を追加した。

## TDD RED

先に永続テストを追加し、次を実行した。

```text
npm --prefix schematic run test:v4-interface
```

実装前の結果は終了コード1だった。
検証モジュールが`parseCsv`をexportしておらず、テストファイルの読み込み時に`SyntaxError`となった。
このREDは、引用符付きCSV、USB極性交換、物理mapping欠落と反転、詳細文書欠落を検査できる公開境界が未実装であることを示した。

## TDD GREEN

```text
npm --prefix schematic run test:v4-interface
```

終了コード0。
次の5テストが成功した。

```text
parseCsv preserves quoted commas
rejects swapped USB polarity even when both function names remain present
rejects a missing physical mapping
rejects a mirrored SMD mating coordinate
rejects a missing design document
```

```text
npm --prefix schematic run check:v4-interface
```

終了コード0。
出力は`v4 panel interface contract: 24 logical and physical pins valid`だった。

```text
git --no-pager diff --check
```

終了コード0。

## 環境上の未完了検証

```text
npm --prefix schematic run typecheck
```

終了コード2。
既存環境に`tscircuit`型定義がなく、`TS2688: Cannot find type definition file for 'tscircuit'`で停止した。
今回変更したJavaScriptテストと検証器の実行は成功している。

```text
mdv docs/modules/basic-oscillator-v4-panel-interface.md
```

終了コード1。
`/Applications/mdv.app`の実行ファイル欠落により`kLSNoExecutableErr`となり、プレビューを開けなかった。

## 変更ファイル

- `schematic/contracts/basic-oscillator-v4-panel-interface.json`
- `schematic/scripts/check-v4-panel-interface-contract.mjs`
- `schematic/scripts/check-v4-panel-interface-contract.test.mjs`
- `schematic/package.json`
- `docs/modules/basic-oscillator-v4-panel-interface.md`
- `docs/modules/basic-oscillator-v4.md`
- `.superpowers/sdd/2026-07-26-basic-oscillator-v4-panel-interface/final-fix-report.md`

## セルフレビュー

- CSVはsubstring検索を廃止し、header名から列位置を決定して完全一致を検査している。
- 物理mappingは両基板で24座標が一意であり、各pad番号とlogical pin番号が一致する。
- 共通front-viewと行列方向をJSONと文書で同じ用語に揃えた。
- MIDI THRUは絶縁前入力から分岐せず、logic-side出力だけをfan-outする。
- 電源断THRUは要求せず、電源投入済みでfirmware非稼働を受入基準としている。

## 懸念

コネクタシリーズと具体的なフットプリントはBOMとPCB設計で確定する必要がある。
その際もJSON契約のgender、mounting side、共通front-view、pad identityを変更せず、KiCad 3D viewerまたは嵌合面印刷で照合する。
