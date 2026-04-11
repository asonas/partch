# tscircuit ルール（Partch プロジェクト固有）

## 基本

- 回路図は `schematic/` ディレクトリで管理する
- エントリポイントは `schematic/index.circuit.tsx`（default export で `<board>` を返す）
- 詳細なスキル定義は `schematic/.claude/skills/tscircuit/` にある（SYNTAX.md, WORKFLOW.md, CHECKLIST.md 等）

## コンポーネント記述

- ICやモジュールは `<chip>` で表現し、`pinLabels` でピン名を定義する
- 受動部品は専用要素を使う: `<resistor>`, `<capacitor>`, `<diode>`, `<led>`, `<potentiometer>`
- USB コネクタは `<connector>` を使う（`<chip>` ではなく）
- `pinLabels` は物理ピン番号 → 意味のある名前のマッピング。複数エイリアスは配列で指定可能
- `pinAttributes` で `requiresPower`, `mustBeConnected` 等のメタデータを付与する

## 接続

- ピン間の接続は `<trace>` で記述する
- ポートセレクタ形式: `from="U1.SDA"` または `from=".U1 > .pin5"`
- 電源/GND はネット接続を使う: `to="net.GND"`, `to="net.VCC"`, `to="net.V3_3"`
- ネット名はアルファベットまたはアンダースコアで始める（数字始まり不可）

## レイアウト

- PCB配置: `pcbX`, `pcbY`, `pcbRotation`, `layer`
- 回路図配置: `schX`, `schY`, `schRotation`
- 数値の単位はデフォルト mm。文字列で `"0.1in"` 等も可
- `<group>` でコンポーネントをまとめて配置・移動できる

## 開発ワークフロー

```bash
mise run schematic:dev          # 開発サーバー起動 (localhost:3020)
cd schematic && tsci build      # ビルド・検証
cd schematic && tsci check netlist    # 接続チェック
cd schematic && tsci check placement  # 配置チェック
cd schematic && tsci snapshot         # スナップショット生成
```

- `tsci check netlist` → `tsci check placement` → `tsci build` の順で検証する
- DRC エラーは開発中は無視して接続とコンポーネント配置を先に固める
- 部品検索: `tsci search --jlcpcb "WM8960"` 等

## Partch 固有

- Xiao RP2040 のピン番号はシルク番号（0-10, 5V, GND, 3V3）と GPIO 番号の両方を pinLabels に記載する
- WM8960 のピン定義はデータシートと SparkFun ブレイクアウト基板の回路図を参照する
- ハードウェア接続の正解は CLAUDE.md の「ハードウェア接続」テーブルにある
