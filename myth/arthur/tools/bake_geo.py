#!/usr/bin/env python3
"""아서왕 지도의 바탕을 굽는다.  python3 myth/arthur/tools/bake_geo.py <Natural Earth 폴더>   (shapely, numpy, pillow 필요)

폴더에 둘 것(모두 공개 자료, github.com/nvkelso/natural-earth-vector · natural-earth-raster):
  ne_10m_land.geojson · ne_10m_minor_islands.geojson · ne_10m_rivers_europe.geojson · ne_10m_rivers_lake_centerlines.geojson · SR_HR.tif(음영 1:10m)
만드는 것
  data/geo.json     해안선, 바다 쪽 물결선 3줄, 강. 좌표는 지도 평면(웹 메르카토르를 도 단위로 잰 x, y)에 1000 을 곱한 정수의 차분
  data/relief.webp  땅의 음영. 같은 평면으로 옮겨 놓았다(x 는 경도, y 는 메르카토르)
"""
import json, math, os, sys
import numpy as np
from PIL import Image
from shapely.geometry import shape, box, MultiPolygon, Polygon
from shapely.ops import unary_union, transform

W, S, E, N = -16, 45, 10, 59.5   # 화면에 나오는 범위. 바깥은 카메라가 나가지 못한다
K = 1000
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
merc = lambda la: math.degrees(math.log(math.tan(math.pi / 4 + math.radians(la) / 2)))
inv = lambda y: math.degrees(2 * math.atan(math.exp(math.radians(y))) - math.pi / 2)


def load(f):
    return [x for x in json.load(open(os.path.join(SRC, f), encoding='utf-8'))['features'] if x['geometry']]


def flat(g):
    return transform(lambda x, y, z=None: (x, [merc(v) for v in y] if hasattr(y, '__iter__') else merc(y)), g)


def enc(pts):
    """정수 차분 [x0, y0, dx, dy, …]"""
    o, px, py = [], 0, 0
    for x, y in pts:
        a, b = round(x * K), round(y * K)
        if o and a == px and b == py:
            continue
        o += [a - px, b - py]; px, py = a, b
    return o


frame = box(W - 1, S - 1, E + 1, N + 1)
land = unary_union([shape(x['geometry']).buffer(0).intersection(frame) for f in ('ne_10m_land.geojson', 'ne_10m_minor_islands.geojson') for x in load(f)])
polys = lambda g: list(g.geoms) if hasattr(g, 'geoms') else [g]
L = flat(MultiPolygon([p for p in polys(land) if isinstance(p, Polygon)])).buffer(0)
view = box(W, merc(S), E, merc(N))
coast = []
for p in polys(L.simplify(.0035)):
    if p.area < .0012 or not p.intersects(view):
        continue
    coast.append([enc(p.exterior.coords)] + [enc(r.coords) for r in p.interiors if Polygon(r).area > .002])
waves = []
for d, tol in ((.045, .008), (.105, .012), (.185, .018)):
    g = L.buffer(d, 6).simplify(tol)
    waves.append([enc(r.coords) for p in polys(g) for r in [p.exterior, *p.interiors] if Polygon(r).area > .02])
seen, rivers = set(), []
for f in ('ne_10m_rivers_lake_centerlines.geojson', 'ne_10m_rivers_europe.geojson'):
    for x in load(f):
        g = shape(x['geometry']).intersection(box(W, S, E, N))
        if g.is_empty:
            continue
        g = flat(g).intersection(L).simplify(.004)
        for l in polys(g):
            if l.geom_type == 'LineString' and l.length > .12 and l.wkt not in seen:
                seen.add(l.wkt); rivers.append(enc(l.coords))
json.dump({'note': 'Natural Earth 1:10m, public domain', 'k': K, 'box': [W, round(merc(S), 4), E, round(merc(N), 4)], 'coast': coast, 'waves': waves, 'rivers': rivers},
          open(os.path.join(OUT, 'geo.json'), 'w'), separators=(',', ':'))

Image.MAX_IMAGE_PIXELS = None
im = np.asarray(Image.open(os.path.join(SRC, 'SR_HR.tif')).convert('L')).astype(np.float32)
ppd = im.shape[1] / 360
w = 1820
h = round(w * (merc(N) - merc(S)) / (E - W))
xs = (W + (np.arange(w) + .5) / w * (E - W) + 180) * ppd - .5
ys = np.array([(90 - inv(merc(N) - (j + .5) / h * (merc(N) - merc(S)))) * ppd - .5 for j in range(h)])
x0, y0 = np.floor(xs).astype(int), np.floor(ys).astype(int)
fx, fy = (xs - x0)[None], (ys - y0)[:, None]
g = lambda a, b: im[np.ix_(y0 + a, x0 + b)]
r = (g(0, 0) * (1 - fx) + g(0, 1) * fx) * (1 - fy) + (g(1, 0) * (1 - fx) + g(1, 1) * fx) * fy
base = float(np.median(r))
r = np.clip(128 + (r - base) * 1.7, 0, 255).astype(np.uint8)   # 평지 = 128. 화면에서는 hard-light 로 얹는다
Image.fromarray(r).convert('RGB').save(os.path.join(OUT, 'relief.webp'), quality=72, method=6)
print('해안', len(coast), '물결', [len(x) for x in waves], '강', len(rivers), '평지값', base, (w, h), {f: os.path.getsize(os.path.join(OUT, f)) for f in ('geo.json', 'relief.webp')})
