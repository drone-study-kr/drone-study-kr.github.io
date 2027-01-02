#!/usr/bin/env python3
"""오디세이아 항로가 땅을 지나는지 Natural Earth 1:10m 원본으로 잰다(M01).

  python3 scripts/odyssey_sea_check.py <Natural Earth geojson 폴더> [--json 파일]

지도에 그리는 길(odyssey.json 의 모든 점을 이은 선) 하나하나를, 줄이지 않은 ne_10m_land 와 ne_10m_minor_islands 의 모든 다각형과 겹쳐 본다.
점만 보지 않고 점 사이의 선분까지 본다. 땅과 겹친 길이가 0km 여야 합격이다. 가장 가까운 땅까지의 거리도 적는다.
덤으로 이어지는 길의 끝과 처음이 같은 점인지(M05), 이 검사기가 일부러 땅을 지나게 한 길을 잡아내는지도 본다."""
import json, math, sys
from pathlib import Path
from shapely.geometry import shape, LineString, box
from shapely.strtree import STRtree
from shapely.validation import make_valid

ROOT = Path(__file__).resolve().parent.parent


def load(d):
    B, o = box(5, 27, 34, 46), []
    for f in ('ne_10m_land.geojson', 'ne_10m_minor_islands.geojson'):
        for x in json.loads((Path(d) / f).read_text('utf-8'))['features']:
            g = make_valid(shape(x['geometry']))
            if g.intersects(B): o += [p for p in getattr(g.intersection(B), 'geoms', [g.intersection(B)]) if p.area > 0]
    return o, STRtree(o)


def km(g): return sum(math.hypot((b[0] - a[0]) * math.cos(math.radians((a[1] + b[1]) / 2)), b[1] - a[1]) * 111.195 for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' for a, b in zip(l.coords, list(l.coords)[1:]))


def near(ll, G, T):
    best, at = 1e9, None
    for (x, y) in ll:
        k = math.cos(math.radians(y)); i = T.nearest(LineString([(x, y), (x + 1e-9, y)])); q = G[i].boundary; c = q.interpolate(q.project(shape({'type': 'Point', 'coordinates': (x, y)}))); d = math.hypot((c.x - x) * k, c.y - y) * 111.195
        if d < best: best, at = d, (x, y)
    return best, at


def hit(ll, G, T):
    L = LineString(ll); return [(i, L.intersection(G[i])) for i in T.query(L, predicate='intersects')]


def main(a):
    G, T = load(a[0]); D = json.loads((ROOT / 'assets/usan-world/odyssey/odyssey.json').read_text('utf-8')); bad, n, out = 0, 0, []
    for s, S in enumerate(D['scenes'], 1):
        for r in S['routes']:
            H = hit(r['ll'], G, T); inside = sum(km(g) for _, g in H); d, at = near(r['ll'], G, T); n += 1; bad += bool(H); out.append({'scene': s, 'route': r['i'] + 1, 'points': len(r['ll']), 'land_km': round(inside, 3), 'nearest_km': round(d, 2), 'at': at}); print('🔴' if H else '🟢', f"{s}장면 길 {r['i'] + 1} · 점 {len(r['ll'])} · 땅 위 {inside:.3f}km · 가장 가까운 땅 {d:.2f}km {at}", [tuple(round(v, 3) for v in g.representative_point().coords[0]) for _, g in H][:6] if H else '')
    E = [r['ll'] for S in D['scenes'][:8] for r in S['routes']]; cut = [i for i, (p, q) in enumerate(zip(E, E[1:]), 1) if p[-1] != q[0]]; print('🔴' if cut else '🟢', '이어지는 길의 끝과 처음이 다른 곳', len(cut)); bad += bool(cut)
    trap = hit([(15.6, 38.04), (14.4, 37.5)], G, T); print('🟢' if trap else '🔴', '일부러 시칠리아를 가로지른 길을 잡아냄'); bad += not trap
    over = sum(1 for o in out if o['land_km'] > 0); print(('🔴 땅 침범 ' if over else '🟢 땅 침범 ') + str(over) + f'건 / 길 {n}개 · 대조한 다각형 {len(G)}개(Natural Earth 1:10m land + minor_islands)')
    if '--json' in a: Path(a[a.index('--json') + 1]).write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    return 1 if bad else 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
