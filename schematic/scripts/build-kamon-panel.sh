#!/usr/bin/env bash
# 家紋版フロントパネル (丸に下がり藤) の JLCPCB 入稿用 Gerber を生成する。
#
# パイプライン:
#   1. tscircuit のパネル (.tsx) から Gerber を出力
#   2. 家紋SVGを top silk に「塗りつぶし」で焼き込む (kamon_to_silk.py)
#
# tscircuit のシルクは任意形状の塗りを表現できないため、この後段処理で家紋を入れる。
#
# 必要な外部ツール (brew install resvg imagemagick potrace):
#   - resvg     : SVG を nonzero 塗りでラスタライズ
#   - magick    : 1bit 化
#   - potrace   : ラスタを穴付きポリゴンにベクタ化
# Python 依存は repo 直下の .venv-kamon に自動導入する (gerbonara, shapely)。
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"   # schematic/scripts
SCHEM="$(dirname "$HERE")"              # schematic
ROOT="$(dirname "$SCHEM")"              # repo root
VENV="$ROOT/.venv-kamon"
OUT="$SCHEM/fab/kamon"
PANEL="basic-oscillator-panel-kamon.circuit.tsx"
SVG="$SCHEM/assets/maru-ni-sagari-fuji.svg"

mkdir -p "$OUT"

echo "==> 外部ツール確認"
for t in resvg magick potrace; do
  command -v "$t" >/dev/null 2>&1 || { echo "missing: $t  -> brew install resvg imagemagick potrace"; exit 1; }
done

echo "==> Python venv 準備"
if [ ! -x "$VENV/bin/python3" ]; then
  python3 -m venv "$VENV"
fi
PY="$VENV/bin/python3"
"$PY" -m pip install --quiet --disable-pip-version-check -r "$HERE/requirements-kamon.txt"

echo "==> tscircuit パネル Gerber 出力"
# tsci の -o は cwd 相対で扱う (絶対パスを渡すと先頭スラッシュが落ちる不具合あり)
( cd "$SCHEM" && npx --yes tsci export -f gerbers "$PANEL" -o "fab/kamon/panel-base-gerbers.zip" )

echo "==> 家紋を top silk に焼き込み"
"$PY" "$HERE/kamon_to_silk.py" \
  "$OUT/panel-base-gerbers.zip" "$SVG" "$OUT/panel-kamon-gerbers.zip" \
  --cx 0 --cy -53 --diameter 14

echo ""
echo "完了: $OUT/panel-kamon-gerbers.zip  (JLCPCB 入稿用)"
echo "目視確認するには次でシルクを画像化できる:"
echo "  $PY - <<'PY'"
echo "  from gerbonara.layers import LayerStack"
echo "  st=LayerStack.open('$OUT/panel-kamon-gerbers.zip')"
echo "  open('$OUT/_render_silk.svg','w').write(str(st[('top','silk')].to_svg(margin=2)))"
echo "  PY"
echo "  resvg --zoom 5 $OUT/_render_silk.svg $OUT/_render_silk.png"
