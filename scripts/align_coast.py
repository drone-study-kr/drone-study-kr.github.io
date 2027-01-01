#!/usr/bin/env python3
"""영토 도형(geo.regions)을 그 편의 해안선(geo.land) 한 벌에 꼭짓점까지 맞춘다.

왜: 영토 도형이 해안선과 다른 자료에서 오면 영토 테두리와 해안선이 나란히 두 줄로 보인다(이중 해안선, 규격 M06).
하는 일
  1. 육지와 모든 영토의 선을 한 평면에 놓고 교차점마다 꼭짓점을 만든다(편의 좌표 격자 위).
  2. 바다로 나간 영토 조각은 버린다.
  3. 해안을 따라 비어 있는 좁은 틈은 가장 길게 맞닿은 영토에 붙인다. 떨어진 섬은 건드리지 않는다.
  4. 육지와 영토를 같은 조각에서 다시 모은다. 그래서 해안 쪽 변은 두 자료가 꼭짓점까지 같다.
내륙 국경의 꼭짓점은 옮기지 않는다.

  pip install shapely
  python3 scripts/align_coast.py ww1                 # 고쳐 쓴다
  python3 scripts/align_coast.py ww1 --dry           # 얼마나 바뀌는지만 본다
고친 뒤에는 그 편 *-map.html 의 episode.json?v= 를 올린다.
"""
import argparse, json, math, os
from collections import Counter, defaultdict

A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
D64 = {c: i for i, c in enumerate(A64)}


# 편마다 다른 값
#   thin   이 폭(도)보다 좁은 해안 틈을 메운다
#   wide   거칠게 그린 영토만 따로: 해안까지의 닫힌 틈을 이 폭까지 메운다
#   move   네모로 자르다 이웃 섬의 해안 조각까지 가져간 영토: (가진 쪽, 돌려받을 쪽, [서, 남, 동, 북])
#   lakes  호수가 구멍이 아니라 또 하나의 육지로 들어 있는 자료: 육지 안의 육지를 호수로, 그 안의 것은 섬으로 되돌린다
RECIPE = {
    'alexander': dict(lakes=True),
    'crusades': dict(lakes=True),
    'ww1': dict(thin=.06, wide={'norway': .4, 'sweden': .4, 'finland': .4}),
    'ww2': dict(move=[('java', 'sumatra', [105.5, -5.84, 106.2, -3.9])]),
    'exploration': dict(wide={'brazil_east': 1.5}),
}


def decode(s):
    """assets/core-v3.js 의 decodeGeom 과 같다. 격자 정수 좌표로 돌려준다: [[[(x, y), …], 구멍 …], …]"""
    out = []
    for poly in s.split('|'):
        rings = []
        for part in poly.split(';'):
            v = sh = 0; n = []
            for ch in part:
                d = D64.get(ch)
                if d is None:
                    continue
                v |= (d & 31) << sh; sh += 5
                if not d & 32:
                    n.append((v >> 1) ^ -(v & 1)); v = sh = 0
            x = y = 0; r = []
            for i in range(0, len(n) - 1, 2):
                x += n[i]; y += n[i + 1]; r.append((x, y))
            if len(r) >= 3:
                rings.append(r)
        if rings:
            out.append(rings)
    return out


def encode(polys):
    def num(v):
        z = (v << 1) if v >= 0 else ((-v) << 1) - 1
        o = ''
        while True:
            d = z & 31; z >>= 5
            o += A64[d | (32 if z else 0)]
            if not z:
                return o
    out = []
    for rings in polys:
        rs = []
        for r in rings:
            px = py = 0; o = ''
            for x, y in r:
                o += num(x - px) + num(y - py); px, py = x, y
            rs.append(o)
        out.append(';'.join(rs))
    return '|'.join(out)


def align(ep, thin=.05, wide=None, move=(), lakes=False):
    import numpy as np, shapely
    from shapely.geometry import Polygon
    g = ep['geo']; scale = g.get('scale') or .01; wide = wide or {}

    def shape(s):
        ps = [shapely.make_valid(Polygon(p[0], p[1:])) for p in decode(s)]
        ps = [q for p in ps for q in shapely.get_parts(p) if q.geom_type in ('Polygon', 'MultiPolygon')]
        return shapely.union_all(ps)
    land = shape(g['land'])
    if lakes:
        ps = [shapely.make_valid(Polygon(p[0], p[1:])) for p in decode(g['land'])]
        t = shapely.STRtree(ps); c = [shapely.point_on_surface(p) for p in ps]
        deep = [sum(1 for j in t.query(c[i], predicate='within') if j != i and ps[j].area > ps[i].area) for i in range(len(ps))]
        land = shapely.union_all([p for p, d in zip(ps, deep) if d == 0])
        for n in range(1, max(deep) + 1):
            lay = shapely.union_all([p for p, d in zip(ps, deep) if d == n])
            land = land.difference(lay) if n % 2 else land.union(lay)
    regs = {k: shape(v) for k, v in g['regions'].items() if isinstance(v, str)}
    for a, b, box in move:
        cut = shapely.intersection(regs[a], shapely.box(*[round(v / scale) for v in box]))
        regs[a], regs[b] = regs[a].difference(cut), shapely.union_all([regs[b], cut])
    rings = [r for s in [land, *regs.values()] for r in shapely.get_rings(shapely.get_parts(s))]
    net = shapely.union_all(rings, grid_size=1)
    faces = shapely.get_parts(shapely.polygonize(shapely.get_parts(net)))
    pts = shapely.point_on_surface(faces)
    for s in [land, *regs.values()]:
        shapely.prepare(s)
    wet = ~shapely.contains_properly(land, pts)
    own = {k: shapely.contains_properly(s, pts) & ~wet for k, s in regs.items()}
    # 해안의 좁은 틈: 장면마다 아무 영토도 덮지 않은 땅 가운데 얇고, 영토와 맞닿은 조각
    add = defaultdict(set); seen = set()
    at = defaultdict(list)                                     # 변 → 그 변을 가진 조각(양옆에 많아야 둘)
    for i, f in enumerate(faces):
        for r in [f.exterior, *f.interiors]:
            c = [(int(round(x)), int(round(y))) for x, y in r.coords]
            for p, q in zip(c, c[1:]):
                at[(p, q) if p < q else (q, p)].append(i)
    near = defaultdict(Counter); shore = set()                 # 조각끼리 맞닿은 길이 · 바다와 닿은 조각
    for (p, q), fs in at.items():
        if len(fs) == 2:
            l = math.dist(p, q); near[fs[0]][fs[1]] += l; near[fs[1]][fs[0]] += l
        for i in fs:
            if len(fs) == 1 or any(wet[j] for j in fs if j != i):
                shore.add(i)
    def slim(deg):
        return shapely.is_empty(shapely.buffer(faces, -deg / scale / 2)) & ~wet
    small = slim(thin); big = {k: slim(d) for k, d in wide.items()}
    for S in ep['scenes']:
        keys = tuple(sorted(k for k in (S.get('regions') or {}) if k in own))
        if not keys or keys in seen:
            continue
        seen.add(keys)
        free = ~np.any([own[k] for k in keys], axis=0)
        for i in np.flatnonzero(free & np.any([small, *big.values()], axis=0)):
            if int(i) not in shore:
                continue
            touch = Counter()
            for j, l in near[int(i)].items():
                for k in keys:
                    if own[k][j]:
                        touch[k] += l
            k = touch.most_common(1)[0][0] if touch else None
            if k and (small[i] or k in big and big[k][i]):
                add[k].add(int(i))

    def gather(mask):
        idx = np.flatnonzero(mask)
        if not len(idx):
            return ''
        u = shapely.coverage_union_all(faces[idx]); out = []
        for p in shapely.get_parts(u):
            out.append([[(int(round(x)), int(round(y))) for x, y in r.coords[:-1]] for r in [p.exterior, *p.interiors]])
        return encode(out)
    new = dict(land=gather(~wet), regions={})
    for k, v in g['regions'].items():
        if k not in own:
            new['regions'][k] = v; continue
        m = own[k].copy(); m[list(add.get(k, ()))] = True
        new['regions'][k] = gather(m) or v
    info = dict(by={k: round(float(shapely.area(faces[list(v)]).sum()) * scale ** 2, 3) for k, v in add.items()}, at={k: [tuple(round(float(c) * scale, 1) for c in shapely.get_coordinates(pts[i])[0]) for i in sorted(v, key=lambda i: -faces[i].area)[:3]] for k, v in add.items()}, sea=sum(float(shapely.area(s.difference(land))) for s in regs.values()) * scale ** 2,
                filled=sum(float(shapely.area(faces[list(v)]).sum()) for v in add.values()) * scale ** 2)
    return new, info


def edges(polys):
    return {(a, b) if a < b else (b, a) for p in polys for r in p for a, b in zip(r, r[1:] + r[:1]) if a != b}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('slug', nargs='+'); ap.add_argument('--dry', action='store_true')
    a = ap.parse_args(); root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for slug in a.slug:
        f = os.path.join(root, 'episodes', slug, 'episode.json'); raw = open(f, encoding='utf-8').read(); ep = json.loads(raw)
        old = ep['geo']; new, info = align(ep, **RECIPE.get(slug, {}))
        before = (len(old['land']), sum(len(v) for v in old['regions'].values() if isinstance(v, str)))
        after = (len(new['land']), sum(len(v) for v in new['regions'].values() if isinstance(v, str)))
        print('%s: 바다로 나가 있던 면적 %.2f, 메운 해안 틈 %.3f (제곱도, 영토별 합) · 자료 육지 %d → %d자, 영토 %d → %d자' % (slug, info['sea'], info['filled'], before[0], after[0], before[1], after[1]))
        if a.dry:
            continue
        # 글자 그대로 바꿔 넣어 나머지 자료의 모양(띄어쓰기, 차례)을 건드리지 않는다
        for o, n in [(old['land'], new['land'])] + [(old['regions'][k], new['regions'][k]) for k in old['regions'] if isinstance(old['regions'][k], str)]:
            if o != n:
                assert raw.count('"%s"' % o) >= 1, slug
                raw = raw.replace('"%s"' % o, '"%s"' % n)
        chk = json.loads(raw); assert chk['geo']['land'] == new['land'] and chk['geo']['regions'] == {**old['regions'], **new['regions']}
        open(f, 'w', encoding='utf-8', newline='').write(raw)


if __name__ == '__main__':
    main()
