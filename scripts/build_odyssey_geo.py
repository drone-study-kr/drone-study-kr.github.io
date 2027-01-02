#!/usr/bin/env python3
"""오디세이아 항로 지도의 해안선을 굽는다. 자료를 바꿀 때만 한 번 돌린다.

  python3 scripts/build_odyssey_geo.py <Natural Earth geojson 폴더>

원본  Natural Earth 1:10m land + minor_islands(지중해 안), 1:10m land 를 성기게 한 것(그 밖의 지구). 퍼블릭 도메인
      https://github.com/nvkelso/natural-earth-vector (geojson/)
나옴  assets/usan-world/odyssey/geo.json  { scale, land, regions, src }   land 는 webgl-map-core.js 의 decode 와 같은 부호
지중해(BOX) 안은 점을 하나도 버리지 않고 0.001도(약 100m)로 적는다. 배가 땅을 지나는지는 이 파일이 아니라 Natural Earth 원본으로 잰다(scripts/odyssey_sea_check.py)"""
import hashlib, json, sys
from pathlib import Path
from shapely.geometry import shape, box, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid

OUT = Path(__file__).resolve().parent.parent / 'assets/usan-world/odyssey/geo.json'; SC = .001
BOX = (7, 29, 32, 44)          # 지도에서 가까이 보는 범위보다 조금 넓게
A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'


def polys(g): return [p for q in getattr(g, 'geoms', [g]) for p in (polys(q) if hasattr(q, 'geoms') else [q] if isinstance(q, Polygon) else [])]
def load(f): return [make_valid(shape(x['geometry'])) for x in json.loads(f.read_text('utf-8'))['features'] if x['geometry']]


def num(v):
    v = v << 1 if v >= 0 else (-v << 1) - 1; o = ''
    while True:
        d = v & 31; v >>= 5; o += A64[d | (32 if v else 0)]
        if not v: return o


def pack(G):
    out, n = [], 0
    for p in G:
        rings = []
        for r in [p.exterior, *p.interiors]:
            Q = [(round(x / SC), round(y / SC)) for x, y in list(r.coords)[:-1]]; Q = [q for q, z in zip(Q, Q[-1:] + Q[:-1]) if q != z]
            if len(Q) < 3: continue
            s, lo, la = '', 0, 0
            for x, y in Q: s += num(x - lo) + num(y - la); lo, la = x, y
            rings.append(s); n += len(Q)
        if rings: out.append(';'.join(rings))
    return '|'.join(out), n


def main(src):
    src = Path(src); files = [src / 'ne_10m_land.geojson', src / 'ne_10m_minor_islands.geojson']; land, isles = (load(f) for f in files); B = box(*BOX)
    near = unary_union([g.intersection(B) for g in land + isles if g.intersects(B)])
    far = [p for g in land for p in polys(g.simplify(.12).buffer(0).difference(B)) if p.area > .15]
    # 두 자료를 경계에서 0.02도 겹쳐 한 덩어리로 합친다. 그냥 붙이면 경계가 해안선처럼 직선으로 그려진다. 겹침은 범위 바깥쪽에만 둔다
    rim = [g.intersection(box(BOX[0] - .02, BOX[1] - .02, BOX[2] + .02, BOX[3] + .02)) for g in land]
    G = polys(unary_union(polys(near) + [q for g in rim for q in polys(g)] + far)); G = [p if p.exterior is None else Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 1e-5]) for p in G]
    a, n = pack([p for p in G if p.intersects(B)]); b, m = pack([p for p in G if not p.intersects(B)])
    OUT.write_text(json.dumps({'_': 'scripts/build_odyssey_geo.py 가 만든 파일. 손으로 고치지 않는다', 'scale': SC, 'src': {'name': 'Natural Earth 1:10m land + minor_islands', 'license': 'Public domain', 'url': 'https://www.naturalearthdata.com/', 'md5': {f.name: hashlib.md5(f.read_bytes()).hexdigest() for f in files}}, 'regions': {}, 'land': a + '|' + b}, ensure_ascii=False, separators=(',', ':')) + '\n', 'utf-8')
    print('지중해에 닿는 땅', n, '점 · 나머지', m, '점 ·', OUT.stat().st_size // 1024, 'KB')


if __name__ == '__main__': main(sys.argv[1])
