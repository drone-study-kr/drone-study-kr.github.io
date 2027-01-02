#!/usr/bin/env python3
"""극지방 지도의 해안선 두 벌(북극 arctic · 남극 antarctic)을 굽는다. 자료를 바꿀 때만 한 번 돌린다.

  python3 scripts/build_polar_geo.py <Natural Earth geojson 폴더>
  python3 scripts/build_polar_geo.py --height        높이 그림 height.webp 만 다시 굽는다

원본  Natural Earth 1:10m land · antarctic_ice_shelves_polys (퍼블릭 도메인, https://github.com/nvkelso/natural-earth-vector)
나옴  assets/usan-world/polar/geo-arctic.json · geo-antarctic.json  { scale, land, regions, src }   land 는 assets/core-v3.js 의 decodeGeom 과 같은 부호
까닭  11편이 쓰는 1:50m 해안선에는 심프슨 해협의 섬과 남극 빙붕(로스 · 론)이 없어, 이외아호의 뱃길과 프람헤임 · 스콧의 마지막 야영지가 제자리에 서지 못한다
빙붕  땅에 붙은 얼음이라 땅과 합쳐 한 덩어리로 칠한다. 빙붕 끝은 2000년대 위성 사진의 것이며 1911년과 다르다(docs/polar/SPEC.md)"""
import json, math, sys
from pathlib import Path
from shapely.geometry import shape, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid

OUT = Path(__file__).resolve().parent.parent / 'assets/usan-world/polar'; SC = .01
A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
polys = lambda g: [p for q in getattr(g, 'geoms', [g]) for p in (polys(q) if isinstance(q, MultiPolygon) else [q] if isinstance(q, Polygon) else [])]


def num(v):
    v = v << 1 if v >= 0 else (-v << 1) - 1; o = ''
    while True:
        d = v & 31; v >>= 5; o += A64[d | (32 if v else 0)]
        if not v: return o


def thin(R, tol):
    """가늘게(더글러스-포이커). tol(위도) 은 그 점에서 버려도 되는 거리(도). 경도는 그 위도의 cos 로 줄여 잰다. ±180° 위의 점은 남긴다"""
    keep = [False] * len(R); cut = [0] + [i for i, p in enumerate(R) if abs(p[0]) > 179.99] + [len(R) // 2, len(R) - 1]; cut = sorted(set(cut))
    for i in cut: keep[i] = True
    st = list(zip(cut, cut[1:]))
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        (ax, ay), (bx, by) = R[a], R[b]; best, at = 0, -1
        for i in range(a + 1, b):
            x, y = R[i]; k = max(.02, math.cos(math.radians(y))); dx, dy, px, py = (bx - ax) * k, by - ay, (x - ax) * k, y - ay; L = dx * dx + dy * dy
            t = max(0, min(1, (px * dx + py * dy) / L)) if L else 0; d = math.hypot(px - t * dx, py - t * dy) / tol(x, y)
            if d > best: best, at = d, i
        if best > 1: keep[at] = True; st += [(a, at), (at, b)]
    return [p for p, k in zip(R, keep) if k]


def pack(G, tol, least):
    out, n = [], 0
    for p in G:
        rings = []
        for j, r in enumerate([p.exterior, *p.interiors]):
            R = list(r.coords)[:-1]; c = R[0]
            if Polygon(R).area * max(.02, math.cos(math.radians(c[1]))) < least(*c): continue
            Q = [(round(x / SC), round(y / SC)) for x, y in thin(R + [R[0]], tol)[:-1]]; Q = [q for q, z in zip(Q, Q[-1:] + Q[:-1]) if q != z]
            if len(Q) < 3: continue
            s, lo, la = '', 0, 0
            for x, y in Q: s += num(x - lo) + num(y - la); lo, la = x, y
            rings.append(s); n += len(Q)
            if j == 0: continue
        if rings: out.append(';'.join(rings))
    return '|'.join(out), n


def height():
    """11편의 world.height.webp 에서 극점 둘레의 줄무늬와 경도 180도의 이음매를 없앤다. 위도가 높을수록 한 줄의 점이 촘촘해 잔결이 방사형 줄무늬로 보이므로, 땅 위의 거리로 같은 넓이(약 8km)만큼 고른다. 위도 58도 안쪽은 그대로다"""
    import numpy as np
    from PIL import Image
    A = np.asarray(Image.open(OUT.parent / 'webgl-maps/world.height.webp').convert('L')).astype(np.float64); H, W = A.shape; h = (A / 255) ** 2 * 7000; lat = 90 - (np.arange(H) + .5) * 180 / H
    for k in range(8): w = (k + 1) / 9; a, b = h[:, 8].copy(), h[:, -9].copy(); h[:, -8 + k], h[:, 7 - k] = b + (( a + b) / 2 - b) * w, a + ((a + b) / 2 - a) * w
    f = np.fft.rfftfreq(W) * 2 * np.pi; sg = 8 / (111.2 * np.maximum(1e-3, np.cos(np.radians(lat))) * 360 / W); g = np.fft.irfft(np.fft.rfft(h, axis=1) * np.exp(-.5 * (np.minimum(sg, W)[:, None] * f[None]) ** 2), n=W, axis=1)
    p = np.exp(-.5 * (np.arange(-4, 5) / .9) ** 2); p /= p.sum(); q = np.pad(g, ((4, 4), (0, 0)), mode='edge'); g = sum(c * q[i:i + H] for i, c in enumerate(p))
    m = np.clip((np.abs(lat) - 58) / 5, 0, 1)[:, None]; o = np.clip(h * (1 - m) + g * m, 0, 7000)
    Image.fromarray((np.sqrt(o / 7000) * 255 + .5).astype(np.uint8)).save(OUT / 'height.webp', 'WEBP', quality=88, method=6); print('height.webp', (OUT / 'height.webp').stat().st_size // 1024, 'KB')


def main(d):
    height()
    if d == '--height': return
    rd = lambda n: [make_valid(shape(f['geometry'])) for f in json.loads((Path(d) / f'{n}.geojson').read_text('utf-8'))['features']]
    land, ice = rd('ne_10m_land'), rd('ne_10m_antarctic_ice_shelves_polys'); base = [p for g in land for p in polys(g)]
    south = polys(unary_union([p for p in base if p.bounds[3] < -60] + [p.buffer(.004) for g in ice for p in polys(g)])); rest = [p for p in base if p.bounds[3] >= -60]
    # 이야기가 벌어지는 곳은 자세히, 지구 반대쪽은 아주 성기게
    fine_n = lambda x, y: .010 if 66 < y < 75 and -142 < x < -88 else .020 if y > 64 else .05 if y > 55 else .25 if y > 20 else .8
    fine_s = lambda x, y: .006 if y < -53 and y > -65 and -70 < x < -30 else .020 if y < -60 else .05 if y < -45 else .25 if y < -20 else .8
    for key, G, f in (('arctic', south + rest, fine_n), ('antarctic', south + rest, fine_s)):
        s, n = pack(G, f, lambda x, y: (f(x, y) * 2.2) ** 2); q = OUT / f'geo-{key}.json'
        q.write_text(json.dumps({'_': 'scripts/build_polar_geo.py 가 만든 파일. 손으로 고치지 않는다', 'src': 'Natural Earth 1:10m land + Antarctic ice shelves (public domain)', 'scale': SC, 'land': s, 'regions': {}}, ensure_ascii=False, separators=(',', ':')) + '\n', 'utf-8')
        print(key, f'꼭짓점 {n:,} · {q.stat().st_size // 1024} KB')


if __name__ == '__main__': main(sys.argv[1])
