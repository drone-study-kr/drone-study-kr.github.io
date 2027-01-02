#!/usr/bin/env python3
"""세계 종교사 지도(world-religions/)의 그림 자료를 원본 world-religions/data.json 에서 만든다.

  pip install shapely numpy scipy scikit-image pillow
  python3 scripts/build_world_religions.py            world-religions/geo.json(해안선 · 길)과 relief.webp(땅과 바다의 기복)
  python3 scripts/build_world_religions.py --check    만들어 둔 geo.json 이 원본과 맞는지 본다(다르면 1로 끝난다)

글 · 연도 · 좌표 · 출처의 원본은 data.json 하나다. 여기서는 두 곳을 잇는 길만 셈한다.
  sea    Natural Earth 1:10m 해안선의 바다 쪽으로만 길을 찾는다. 해안에서 떨어질수록 싸다
  land   땅 위로만 찾는다. 높고 가파를수록 비싸서 고개와 골짜기를 따른다. via 는 꼭 지나는 곳
  river  강 하구와 강가 도시를 잇는 짧은 직선(200km 이하). 해로 · 육로 검사에서 빼고 따로 센다
항구 도시의 핀은 실제 자리에 둔다. 핀에서 배가 서는 물 위의 첫 점까지(45km 이하)는 '접안'으로 따로 센다.
"""
import hashlib, json, math, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / 'scripts'))
import check_maps_next_10 as C          # 해안선(1:10m)과 거리 셈을 그대로 쓴다
import build_webgl_maps as B            # 좌표 압축의 글자표
W = ROOT / 'world-religions'; RES, DOCK, SC = .05, 45, .004
CACHE = Path(tempfile.gettempdir()) / 'usan-religions-routes'               # 셈한 길을 임시로 둔다(처음 셈은 8분쯤). find · tidy 를 고치면 아래 'v1' 을 올린다
KEEP = {'macau', 'incheon', 'yeonggwang', 'hakata', 'geum', 'portlouis', 'fiji', 'honolulu', 'trinidad', 'ternate', 'cebu'}      # 작아도 남길 섬이 있는 곳


def grids():
    import numpy as np
    from PIL import Image, ImageDraw
    from scipy import ndimage as nd
    f = 2; n = round(360 / RES); m = round(180 / RES); im = Image.new('L', (n * f, m * f), 0); d = ImageDraw.Draw(im); polys, _ = C.coast()
    px = lambda r: [((x + 180) / RES * f, (90 - y) / RES * f) for x, y in r]
    for p in polys:
        d.polygon(px(p.exterior.coords), fill=1)
        for h in p.interiors: d.polygon(px(h.coords), fill=0)
    a = np.asarray(im).reshape(m, f, n, f); any_, all_ = a.max((1, 3)) > 0, a.min((1, 3)) > 0
    h = np.asarray(Image.open(ROOT / 'assets/usan-world/webgl-maps/world.height.webp').convert('L').resize((n, m), Image.BOX), float) / 255; h = h * h * 7000
    far = nd.distance_transform_edt(~any_) * RES
    sea = np.where(any_, -1, 1 + 5 * np.exp(-far / .45)); sea[:round(8 / RES)] = -1; sea[round(155 / RES):] = -1
    rough = nd.generic_gradient_magnitude(h, nd.sobel) / 8; land = np.where(all_, 1 + .5 * h / 2500 + 3 * np.clip(rough / 220, 0, 1.6), -1); land[round(150 / RES):] = -1; HEIGHT[0] = 1 + .5 * h / 2500 + 3 * np.clip(rough / 220, 0, 1.6)
    return sea, land


def local(x0, y0, x1, y1, r, mode):
    """촘촘한 칸. 바다는 좁은 해협(간몬 · 도버)이 보이게, 땅은 만과 하구를 돌아가게. 해안이 걸친 칸은 아주 비싸게 친다(넘었는지는 tidy 가 해안선에 직접 대어 본다)"""
    import numpy as np
    from PIL import Image, ImageDraw
    from scipy import ndimage as nd
    from shapely.geometry import box
    k = round((x0 + x1) / 720) * 360; x0, x1 = x0 - k, x1 - k; f = 2; n, m = round((x1 - x0) / r), round((y1 - y0) / r); im = Image.new('L', (n * f, m * f), 0); d = ImageDraw.Draw(im); polys, tree = C.coast(); px = lambda q: [((x - x0) / r * f, (y1 - y) / r * f) for x, y in q]
    for i in tree.query(box(x0, y0, x1, y1)):
        d.polygon(px(polys[i].exterior.coords), fill=1)
        for h in polys[i].interiors: d.polygon(px(h.coords), fill=0)
    q = np.asarray(im).reshape(m, f, n, f); some, full = q.max((1, 3)) > 0, q.min((1, 3)) > 0; edge = lambda k: nd.distance_transform_edt(k) * r
    if mode == 'sea': return np.where(full, -1, np.where(some, 20, 1 + 1.2 * np.exp(-edge(~some) / .03)))
    H = HEIGHT[0]; yy, xx = np.meshgrid((90 - (y1 - (np.arange(m) + .5) * r)) / RES - .5, ((x0 + (np.arange(n) + .5) * r + 180) % 360) / RES - .5, indexing='ij'); return np.where(~some, -1, np.where(~full, 30, nd.map_coordinates(H, [yy, xx], order=1, mode='grid-wrap') + 1.5 * np.exp(-edge(full) / .04)))


HEIGHT = [None]


def km(P): return sum(C.km(a, b) for a, b in zip(P, P[1:]))


def find(G, a, b, mode):
    """칸 위의 가장 싼 길. 날짜변경선은 세계를 두 번 이어 붙여 넘는다"""
    import numpy as np
    from scipy import ndimage as nd
    from skimage.graph import MCP_Geometric
    n = G.shape[1]; bx = b[0]; RES = globals()['RES']; L = C.km(a, b); fine = mode == 'land' or L < 1600
    if bx - a[0] > 180: bx -= 360
    if bx - a[0] < -180: bx += 360
    pad = 75 if mode == 'sea' and C.km(a, b) > 3000 else 22; x0, x1 = min(a[0], bx) - pad, max(a[0], bx) + pad; y0, y1 = max(-64, min(a[1], b[1]) - pad), min(82, max(a[1], b[1]) + pad)
    ix = np.arange(round((x0 + 180) / RES), round((x1 + 180) / RES)) % n; iy = slice(round((90 - y1) / RES), round((90 - y0) / RES)); S = None if fine else G[iy][:, ix]
    if fine: RES = .004 if L < 1000 else .008 if L < 1600 else .014; g = 5.5 if mode == 'sea' else 2.5 + L / 400; x0, x1, y0, y1 = min(a[0], bx) - g, max(a[0], bx) + g, min(a[1], b[1]) - g, max(a[1], b[1]) + g; S = local(x0, y0, x1, y1, RES, mode)
    lab, _ = nd.label(S > 0, np.ones((3, 3)))
    at = lambda x, y: (int((y1 - y) / RES), int((x - x0) / RES)); ll = lambda r, c: (x0 + (c + .5) * RES, y1 - (r + .5) * RES)
    def near(p, reach):
        r, c = at(*p); w = int(reach / 111 / RES / max(.3, math.cos(math.radians(p[1])))) + 2; o = []
        for i in range(max(0, r - w), min(S.shape[0], r + w + 1)):
            for j in range(max(0, c - w), min(S.shape[1], c + w + 1)):
                if S[i, j] > 0:
                    q = C.km(p, ll(i, j))
                    if q <= reach: o.append((q, i, j))
        return sorted(o)
    reach = DOCK if mode == 'sea' else 25; A, Z = near(a, reach), near((bx, b[1]), reach)
    for q, i, j in A:
        k = lab[i, j]; z = next((x for x in Z if lab[x[1], x[2]] == k), None)
        if z and (lab == k).sum() > 1500: break
    else: raise SystemExit(f'🔴 이어지지 않음 {mode} {a} → {b} ({len(A)}, {len(Z)})')
    M = MCP_Geometric(S, fully_connected=True); M.find_costs([(i, j)], [(z[1], z[2])]); return [ll(r, c) for r, c in pull(M.traceback((z[1], z[2])), S)], (bx, b[1])


def pull(T, S):
    """여덟 방향으로만 꺾이는 길을 곧게 당긴다. 곧은 선의 값이 원래 길보다 비싸지 않을 때만"""
    import numpy as np
    T = np.array(T, float); v = S[T[:, 0].astype(int), T[:, 1].astype(int)]; step = np.hypot(*np.diff(T, axis=0).T); acc = np.concatenate([[0], np.cumsum(step * (v[1:] + v[:-1]) / 2)]); n = len(T)
    def ok(i, j):
        k = max(2, int(np.hypot(*(T[j] - T[i])) * 1.5)); q = T[i] + (T[j] - T[i]) * np.linspace(0, 1, k)[:, None]; w = S[np.rint(q[:, 0]).astype(int), np.rint(q[:, 1]).astype(int)]
        return w.min() > 0 and (w.max() <= 15 or w.max() <= v[i:j + 1].max()) and w.mean() * np.hypot(*(T[j] - T[i])) <= (acc[j] - acc[i]) * 1.01 + .5
    o, i = [0], 0
    while i < n - 1:
        best, h = i + 1, 2
        while i + h < n + h // 2:
            j = min(n - 1, i + h)
            if ok(i, j): best = j
            if j == n - 1: break
            h = math.ceil(h * 1.25)
        o.append(best); i = best
    return [tuple(T[i]) for i in o]


def wrapped(P):
    """검사용: 경도를 ±180 안으로 접은 토막들"""
    o = [[]]
    for p in P:
        x = (p[0] + 180) % 360 - 180
        if o[-1] and abs(x - o[-1][-1][0]) > 180: o.append([])
        o[-1].append((x, p[1]))
    return [q for q in o if len(q) > 1]


def off(P, mode): return sum(C.off_coast(q, mode) for q in wrapped(P))


def tidy(P, mode):
    """곧게 펴고 모서리를 둥글린다. 그러다 해안선을 넘으면 덜 편다"""
    from shapely.geometry import LineString
    best = None
    for tol in ((1.2, .7, .4, .22, .12, .05, 0) if mode == 'sea' else (.45, .3, .18, .1, .05, 0)):
        Q = list(LineString(P).simplify(tol).coords) if tol else P
        for cut in (.25, .12, 0):
            R = Q
            if cut:
                for _ in range(3):
                    o = [R[0]]
                    for a, b in zip(R, R[1:]): o += [tuple(a[j] + (b[j] - a[j]) * cut for j in (0, 1)), tuple(a[j] + (b[j] - a[j]) * (1 - cut) for j in (0, 1))]
                    R = o + [R[-1]]
            R = [(round(x, 3), round(y, 3)) for x, y in LineString(R).simplify(.012).coords]; v = off(R, mode)
            if v <= .01: return R
            if best is None or v < best[0]: best = (v, R)
    return best[1]


def mend(P, mode):
    """날짜변경선을 넘는 길은 토막마다 고쳐 다시 잇는다"""
    o, at = [], lambda p: math.floor((p[0] + 180) / 360) * 360
    while P:
        k = at(P[0]); j = next((i for i, p in enumerate(P) if at(p) != k), len(P)); o += [(round(x + k, 4), y) for x, y in mend_one([(p[0] - k, p[1]) for p in P[:j]], mode)]; P = P[j:]
    return o


def mend_one(P, mode, n=90):
    """좁은 해협과 작은 섬에서 남은 몇 km 를 고친다: 넘은 토막의 가운데를 가장 가까운 물가(육로는 땅) 안쪽으로 밀어 점을 하나 더한다"""
    from shapely.geometry import LineString, Point
    from shapely.ops import nearest_points, unary_union
    polys, tree = C.coast(); wrong = lambda x, y: any(polys[i].intersects(Point(x, y)) for i in tree.query(Point(x, y), predicate='intersects')) == (mode == 'sea'); P = [tuple(p) for p in P]
    if len(P) < 2: return P
    for i in (0, -1):                                    # 물가에 걸친 첫 점과 끝 점을 제 쪽으로 옮긴다
        if wrong(*P[i]):
            m = Point(P[i]); q = min((nearest_points(polys[j].boundary, m)[0] for j in tree.query(m.buffer(.1))), key=m.distance); k = m.distance(q) or 1
            P[i] = next((v for h in (.004, .002, .001, .0005) for z in (1, -1) for v in [(round(q.x + z * (q.x - m.x) / k * h, 4), round(q.y + z * (q.y - m.y) / k * h, 4))] if not wrong(*v)), P[i])
    for _ in range(n):
        L = LineString(P); land = unary_union([polys[i] for i in tree.query(L.buffer(.02), predicate='intersects')]); g = L.intersection(land) if mode == 'sea' else L.difference(land)
        bad = [x for x in getattr(g, 'geoms', [g]) if x.geom_type == 'LineString' and x.length > 2e-5]
        if not bad: break
        c = max(bad, key=lambda x: x.length); m = c.interpolate(.5, normalized=True); q = nearest_points(land.boundary, m)[0]; dx, dy = q.x - m.x, q.y - m.y; k = math.hypot(dx, dy)
        if k < 1e-7: (x0, y0), (x1, y1) = c.coords[0], c.coords[-1]; dx, dy, k = y0 - y1, x1 - x0, math.hypot(x1 - x0, y1 - y0) or 1
        new = next((v for h in (.006, .003, .0015, .0008, .0004, .0002) for z in (1, -1) for v in [(round(q.x + z * dx / k * h, 4), round(q.y + z * dy / k * h, 4))] if not wrong(*v)), None)
        if not new: break
        # 벗어난 토막의 앞뒤 꼭짓점 사이에서 잘못 놓인 점은 버리고 새 점으로 잇는다
        a, b = sorted((L.project(Point(c.coords[0])), L.project(Point(c.coords[-1])))); run = [0]
        for u, v in zip(P, P[1:]): run.append(run[-1] + math.hypot(v[0] - u[0], v[1] - u[1]))
        P = [p for p, r in zip(P, run) if r <= a] + [new] + [p for p, r in zip(P, run) if r >= b]
    return [(round(x, 4), round(y, 4)) for x, y in P]


def routes(d):
    sea, land = grids(); P = {k: v['ll'] for k, v in d['places'].items()}; out, memo = {}, {}
    for e in d['events']:
        legs = []; shift = 0
        for g in e.get('legs', []):
            a, b = P[g['from']], P[g['to']]; key = (g['mode'], g['from'], g['to'], json.dumps(g.get('via')))
            if key not in memo and (g['mode'], g['to'], g['from'], 'null') in memo and not g.get('via'): memo[key] = None
            if memo.get(key) is None:
                box = CACHE / (hashlib.md5((json.dumps([a, b, g.get('via')]) + key[0] + 'v1').encode()).hexdigest() + '.json')
                if g['mode'] == 'river': L = [tuple(a), tuple(b)]
                elif box.is_file(): L = [tuple(p) for p in json.loads(box.read_text())]
                else:
                    stops = [a, *g.get('via', []), b]; L = []; x = 0
                    for p, q in zip(stops, stops[1:]):
                        p = (p[0] + x, p[1]); S, end = find(sea if g['mode'] == 'sea' else land, p, q, g['mode']); S = tidy(S, g['mode']); L += S; x += end[0] - q[0] if abs(end[0] - q[0]) > 1 else 0
                    box.parent.mkdir(exist_ok=True); box.write_text(json.dumps(L))
                memo[key] = L if g['mode'] == 'river' else mend(L, g['mode'])
            L = memo[key]; x = round((shift + a[0] - L[0][0]) / 360) * 360 if legs else 0; L = [(p[0] + x, p[1]) for p in L]
            head, tail = (a[0] + round((L[0][0] - a[0]) / 360) * 360, a[1]), (b[0] + round((L[-1][0] - b[0]) / 360) * 360, b[1]); shift = tail[0] - b[0] + (b[0] - b[0])
            full = L if g['mode'] == 'river' else [head, *L, tail] if g['mode'] == 'sea' else mend([head, *L, tail], 'land')
            legs.append({'mode': g['mode'], 'll': [[round(x, 4), round(y, 4)] for x, y in full]}); shift = tail[0]
        if legs: out[e['id']] = legs; print(e['id'], ' · '.join(f"{l['mode']} {km(l['ll']):,.0f}km" for l in legs), flush=True)
    return out


def coast_lines(d):
    """보이는 해안선. 길을 검사한 것과 같은 자료를 0.02° 안에서 성기게 한 것"""
    pts = [d['places'][k]['ll'] for k in KEEP if k in d['places']]; polys, _ = C.coast(); out, seen = [], set()
    for p in polys:
        x0, y0, x1, y1 = p.bounds; k = (round(x0, 2), round(y0, 2), round(x1, 2))
        if y1 < -60 or x0 < -181 and x1 < -170 or k in seen: continue
        seen.add(k); close = any(x0 - .6 < x < x1 + .6 and y0 - .6 < y < y1 + .6 for x, y in pts)
        if p.area < (.0006 if close else .02): continue
        q = p.simplify(.003 if x0 < 130.95 < x1 and y0 < 33.96 < y1 and p.area < 60 else .008 if close else .02)          # 간몬 해협의 두 물가는 더 잘게
        for g in getattr(q, 'geoms', None) or [q]:
            if g.is_empty or g.geom_type != 'Polygon': continue
            out.append([list(g.exterior.coords)] + [list(h.coords) for h in g.interiors if len(h.coords) > 8])
    return out


def encode(polys):
    def num(z):
        v = z * 2 if z >= 0 else -z * 2 - 1; o = ''
        while True:
            q = v & 31; v >>= 5; o += B.A64[q | 32] if v else B.A64[q]
            if not v: return o
    out = []
    for rings in polys:
        q = []
        for r in rings:
            P = [(round(x / SC), round(y / SC)) for x, y in r]; P = [p for i, p in enumerate(P) if i == 0 or p != P[i - 1]]
            if P[0] == P[-1]: P.pop()
            if len(P) < 3: continue
            s = num(P[0][0]) + num(P[0][1])
            for a, b in zip(P, P[1:]): s += num(b[0] - a[0]) + num(b[1] - a[1])
            q.append(s)
        if q: out.append(';'.join(q))
    return '|'.join(out)


TOP, LOW = 80, -60
def mill(y): return 1.25 * math.log(math.tan(math.pi / 4 + .4 * math.radians(y)))


def relief():
    """땅의 음영과 바다의 깊이를 밀러 도법으로 미리 구운 그림 한 장(위 절반 땅, 아래 절반 바다)"""
    import numpy as np
    from PIL import Image
    from scipy import ndimage as nd
    w = 2560; h = round(w * (mill(TOP) - mill(LOW)) / (2 * math.pi)); y = np.array([mill(TOP) - (mill(TOP) - mill(LOW)) * (i + .5) / h for i in range(h)]); lat = np.degrees((np.arctan(np.exp(y / 1.25)) - math.pi / 4) / .4); lon = (np.arange(w) + .5) / w * 360 - 180
    def pick(name):
        im = np.asarray(Image.open(ROOT / 'assets/usan-world/webgl-maps' / name).convert('L'), float) / 255; H, V = im.shape[1], im.shape[0]; yy, xx = np.meshgrid((90 - lat) / 180 * V - .5, (lon + 180) / 360 * H - .5, indexing='ij'); return nd.map_coordinates(im, [yy, xx], order=1, mode='grid-wrap')
    e = pick('world.height.webp'); m = nd.gaussian_filter(e * e * 7000, .7); gy, gx = np.gradient(m); k = 1 / 620; n = np.sqrt(1 + (gx * k) ** 2 + (gy * k) ** 2); shade = (gx * k * .62 + gy * k * .62 + .48) / n / .48; hi = np.clip(m / 4200, 0, 1) ** .8
    lo, up = np.array([44, 47, 47.]), np.array([92, 86, 74.]); L = (lo + (up - lo) * hi[..., None]) * np.clip(shade, .45, 1.75)[..., None]
    q = pick('world.depth.webp'); s = np.clip((q - .1) / .6, 0, 1)[..., None]; S = np.array([9, 20, 34.]) + (np.array([20, 40, 58.]) - np.array([9, 20, 34.])) * s
    im = Image.fromarray(np.clip(np.vstack([L, S]), 0, 255).astype('uint8')); im.save(W / 'relief.webp', 'WEBP', quality=72, method=6); return im.size


def stamp(d): return hashlib.md5(json.dumps([d['places'], [[e['id'], e.get('at'), e.get('legs')] for e in d['events']]], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]


def main(v):
    d = json.loads((W / 'data.json').read_text('utf-8'))
    if '--check' in v:
        ok = json.loads((W / 'geo.json').read_text('utf-8'))['src'] == stamp(d); print('같음' if ok else '🔴 다름: 다시 만드세요'); return 0 if ok else 1
    land = coast_lines(d); o = {'_': 'scripts/build_world_religions.py 가 만든 파일. 손으로 고치지 않는다', 'src': stamp(d), 'scale': SC, 'top': TOP, 'low': LOW, 'land': encode(land), 'routes': routes(d)}
    (W / 'geo.json').write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')), 'utf-8'); print('해안선 꼭짓점', sum(len(r) for p in land for r in p), '·', (W / 'geo.json').stat().st_size // 1024, 'KB · 기복', relief(), (W / 'relief.webp').stat().st_size // 1024, 'KB')


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
