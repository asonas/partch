# 回路図・基板設計ルール

## 品質基準

- 回路図レベルで「問題がない」だけでは不十分。最終的に JLCPCB 等で基板発注するため、製造可能な品質を目指す
- 素子のフットプリント、ピン属性、電源/GND 指定は省略しない
- 不明な素子は `tsci search` で探す。見つからない場合は独自定義せずユーザーに相談する

## 回路図の種類

各モジュールについて以下の 2 種類を作成する:

1. **ブレッドボード版** (`*-breadboard.circuit.tsx`)
   - Xiao、MIDI シーケンサー等の外部機器との接続方法を含む
   - ピンヘッダやジャンパワイヤでの接続を前提とした構成
   - 仕様ファイルに自然言語でブレッドボードの配線手順を記述

2. **製造版** (`*-pcb.circuit.tsx`)
   - JLCPCB 等で発注可能な基板設計
   - 適切なフットプリント、シルクスクリーン、DRC パスを含む

## 仕様ファイル

各モジュールに `docs/modules/<module-name>.md` を作成する:

- 回路の説明と動作原理
- 必要なパーツ・素子の一覧（型番、値、フットプリント）
- ブレッドボードでの再現手順（どのピンにどの出力を接続するか）
- 製造版との差異

## データシート管理

- 回路設計で参照したデータシートは `docs/datasheets/` に保存する
- ファイル名: `<部品型番>-datasheet.pdf` または `<部品型番>-<説明>.pdf`
- JLCPCB/LCSC からダウンロードしたデータシートも保存対象
- ピン配置が不明な部品はデータシートで確認してから回路図に使う

## tscircuit の記述

- `tsci search` で素子を探してから使う
- `tsci import` で JLCPCB 部品をインポートして正確なフットプリントを使う
- `pinAttributes` で電源・GND ピンを明示する
- フットプリントは必ず指定する
- `tsci build` でエラーが出ないことを確認してからコミットする

## ガーバー生成（JLCPCB 発注用）★重要

**`tsci export -f gerbers` を JLCPCB 発注に使ってはいけない。** tscircuit の
ガーバー出力ライブラリ（`circuit-json-to-gerber 0.0.50`）は非標準な構造を出力し、
JLCPCB の CAM が取り込めず監査に失敗する（2026-06 に v1 基板で3回連続失敗）。

必ず **KiCad 経由**で生成する。さらに、ガーバーは **verify_board.sh で検証した同一の
kicad_pcb から作る**（tsx を渡し直すと別ルートで再エクスポートされ検証が無効になる）:

```bash
cd schematic
bash scripts/verify_board.sh <module>.circuit.tsx        # 検証 + 自動修正 (DRC クリーンまで)
bash scripts/gerbers_via_kicad.sh .verify/<module>.kicad_pcb fab/<...>/<module>-gerbers.zip
```

gerbers_via_kicad.sh は `kicad-cli pcb export gerbers --no-x2`（素の RS-274X）+ drill で、
JLCPCB が確実に受け付ける標準ガーバーを出す。内層は存在する場合のみ自動で含める。要 KiCad 9。

詳細な原因分析と検証結果は `docs/jlcpcb-gerber-notes.md` を参照。

## 発注前検証ワークフロー ★重要

**発注前に必ず `docs/tscircuit-jlcpcb-workflow.md` の検証パイプラインを通すこと。**
tscircuit エクスポート → ビア layers 正規化 → ゾーン refill → KiCad DRC →
JLCPCB 実基準フィルタ → 内層込みガーバー → jlcdfm.com の順。同ドキュメントに
tscircuit の既知の落とし穴（電源トレース 0.15mm 問題、standalone via の KiCad
読み込み不能リグレッション、4層時の内層配線）と JLCPCB 能力値スナップショットがある。
