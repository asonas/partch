#!/usr/bin/env python3
"""家紋SVGを既存Gerberスタックのシルク層に「塗りつぶし」リージョンとして合成する。

tscircuit のシルクは任意形状の塗りを表現できないため、tscircuit が出力した
Gerber に対し後段で家紋を焼き込む。

塗りルールの扱い:
  家紋SVG は nonzero 塗りで、密に重なる花房を持つ。shapely だけで nonzero を
  正しく合成するのは難しいので、いったん resvg で高解像度ラスタライズ
  (nonzero 準拠) し、potrace でクリーンにベクタ化する。potrace は塗り領域を
  穴付きポリゴンとして出力するため、そのまま shapely に読み込める。

外部依存 (いずれも brew):
  resvg, imagemagick (magick), potrace
Python 依存 (venv):
  gerbonara, shapely

使い方:
  python kamon_to_silk.py IN_GERBERS KAMON_SVG OUT_GERBERS \
      [--cx 0] [--cy -53] [--diameter 14] [--side top] [--use silk] \
      [--raster-width 2000] [--simplify-px 1.5] [--no-flip-y]
"""
import argparse
import json
import subprocess
import tempfile
import warnings
from pathlib import Path

from shapely.geometry import shape, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.affinity import affine_transform

from gerbonara.layers import LayerStack
from gerbonara.graphic_objects import Region
from gerbonara.utils import MM

warnings.filterwarnings("ignore")


def raster_and_trace(svg_path, width, tmpdir):
    """SVG を resvg でラスタライズ → potrace でベクタ化し、shapely 形状 (px座標) を返す。"""
    png = tmpdir / "kamon.png"
    pbm = tmpdir / "kamon.pbm"
    geojson = tmpdir / "kamon.geojson"

    subprocess.run(["resvg", "--width", str(width), str(svg_path), str(png)], check=True)
    # 透過を白で塗り、しきい値処理で 1bit 化 (家紋=黒, 背景=白)
    subprocess.run(["magick", str(png), "-alpha", "remove", "-alpha", "off",
                    "-background", "white", "-flatten", "-threshold", "50%", str(pbm)], check=True)
    # potrace は黒画素を前景としてトレースし、塗り領域を穴付きポリゴンで出力する
    subprocess.run(["potrace", "-b", "geojson", "--flat", "-o", str(geojson), str(pbm)], check=True)

    gj = json.load(open(geojson))
    geoms = []

    def collect(o):
        t = o.get("type")
        if t == "FeatureCollection":
            for f in o["features"]:
                collect(f)
        elif t == "Feature":
            geoms.append(shape(o["geometry"]))
        else:
            geoms.append(shape(o))

    collect(gj)
    geom = unary_union(geoms)
    return geom


def iter_polygons(geom):
    if isinstance(geom, Polygon):
        yield geom
    elif isinstance(geom, MultiPolygon):
        yield from geom.geoms
    else:
        for g in getattr(geom, "geoms", []):
            if isinstance(g, Polygon):
                yield g


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("in_gerbers")
    ap.add_argument("kamon_svg")
    ap.add_argument("out_gerbers")
    ap.add_argument("--cx", type=float, default=0.0, help="紋中心 X (gerber mm)")
    ap.add_argument("--cy", type=float, default=-53.0, help="紋中心 Y (gerber mm, +Y上)")
    ap.add_argument("--diameter", type=float, default=14.0, help="紋の外径 (mm)")
    ap.add_argument("--side", default="top")
    ap.add_argument("--use", default="silk")
    ap.add_argument("--raster-width", type=int, default=2000)
    ap.add_argument("--simplify-px", type=float, default=1.5, help="px 単位の輪郭簡約量")
    ap.add_argument("--no-flip-y", action="store_true",
                    help="potrace の y 反転を無効化 (既定は反転: 画像上向き=紋の上)")
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as td:
        tmpdir = Path(td)
        geom = raster_and_trace(args.kamon_svg, args.raster_width, tmpdir)

    if args.simplify_px > 0:
        geom = geom.simplify(args.simplify_px, preserve_topology=True)

    minx, miny, maxx, maxy = geom.bounds
    w_px = maxx - minx
    cx_px = (minx + maxx) / 2.0
    cy_px = (miny + maxy) / 2.0
    s = args.diameter / w_px  # 紋の実描画幅を直径に合わせる
    print(f"trace bounds px=({minx:.0f},{miny:.0f},{maxx:.0f},{maxy:.0f}) w_px={w_px:.0f} scale={s:.6f}")

    # px 座標 -> gerber mm:
    #   gx = (px - cx_px)*s + cx
    #   gy = ±(py - cy_px)*s + cy     (potrace は y 上向き。--no-flip-y で切替)
    sy = s if args.no_flip_y else -s
    a, b, d, e = s, 0.0, 0.0, sy
    xoff = args.cx - s * cx_px
    yoff = args.cy - sy * cy_px
    geom = affine_transform(geom, [a, b, d, e, xoff, yoff])

    stack = LayerStack.open(args.in_gerbers)
    silk = stack[(args.side, args.use)]
    n_before = len(silk.objects)

    # 面積降順に、各ポリゴンごとに「外周(dark)→自分の穴(clear)」を逐次追加する。
    # こうすると大きなリングの穴あけが先に済み、その内側に描く花房(dark)が
    # 後段で上描きされて消えない。
    objs = []
    npoly = ndark = nclear = 0
    for poly in sorted(iter_polygons(geom), key=lambda p: p.area, reverse=True):
        npoly += 1
        ext = list(poly.exterior.coords)[:-1]
        objs.append(Region(outline=[(x, y) for x, y in ext], unit=MM, polarity_dark=True))
        ndark += 1
        for ring in poly.interiors:
            coords = list(ring.coords)[:-1]
            objs.append(Region(outline=[(x, y) for x, y in coords], unit=MM, polarity_dark=False))
            nclear += 1

    silk.objects.extend(objs)
    print(f"polygons={npoly} dark={ndark} clear={nclear} "
          f"silk_objects {n_before}->{len(silk.objects)}")

    stack.save_to_zipfile(Path(args.out_gerbers), overwrite_existing=True)
    print(f"saved: {args.out_gerbers}")


if __name__ == "__main__":
    main()
