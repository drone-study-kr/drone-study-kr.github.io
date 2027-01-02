#!/usr/bin/env python3
"""다음 지도의 데이터 스펙(assets/data/maps-next-10/<편>.json)을 공용 코어(webgl-map-core.js)가 읽는 자료로 바꾼다.

  pip install shapely pillow
  python3 scripts/build_webgl_maps_next.py <편> [<편> …]    assets/usan-world/webgl-maps/next/ 의 <편>.json · <편>.episode.json · <편>.relief.webp
  python3 scripts/build_webgl_maps_next.py --check           만들어 둔 자료가 스펙과 같은지 본다(다르면 1로 끝난다)

글 · 사실 · 좌표의 원본은 스펙 하나다. 이 파일에는 그림에 필요한 것(범위, 이동체의 종류, 유적의 자리)만 적는다.
  <편>.episode.json   코어가 읽는 모양(장면 · 핀 · 길 이름 · 5개국어 · 해안선). 공개 작품의 episodes/ 와 섞이지 않게 따로 둔다
  <편>.json           시각표(핀이 나타나는 때, 길, 카메라, 유적). scripts/build_webgl_maps.py 와 같은 모양
해안선은 스펙을 검사한 것과 같은 Natural Earth 1:10m 이다. 큰 호수와 강은 1:50m(모두 퍼블릭 도메인)이고, 처음 한 번 내려받아 임시 폴더에 둔다.
"""
import functools, hashlib, json, math, os, subprocess, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_webgl_maps as base
import check_maps_next_10 as spec

ROOT = base.ROOT
OUT = ROOT / 'assets/usan-world/webgl-maps/next'
# 자료 안의 주소는 모두 assets/usan-world/webgl-maps/ 에서 본 길이다. 코어가 부르는 이 자료의 이름은 next/<편> 이다
LANGS = spec.LANGS
THEME = {'navy': 'world_history', 'burgundy': 'war', 'green': 'nature_earth'}   # 스펙의 색 이름 → assets/theme-map.json 의 분류(C01)
WORLD = ['../../../assets/discovery-3d-embed/relief-4k.webp', [-180, -60, 180, 84]]

# ── 편마다 정하는 그림 ──
#  box 자세히 보는 범위 · relief 이미 있는 기복 그림, 없으면 세계 기복(8192px)에서 잘라 굽는다 · span 카메라 세로 반폭의 아랫값(도), '장면'으로 따로
#  unit 부대마다 [땅, 바다]. 한 칸에 여러 종류를 적으면 차례로 뒤따른다(lag 는 선두에서 물러난 px). None 은 화살촉만(역병처럼 무리가 움직이지 않는 길, 강과 호수)
#  fall 핀의 날짜가 어느 길이 닿은 때인지 정한다(한양과 평양은 선조가 떠나거나 지날 때가 아니라 고니시가 들어간 5월 3일과 6월 15일). 유적은 먼저 닿거나 떠나는 길에 맞춰 그대로 선다
#  stay 끝에 전체를 보러 물러나지 않는 장면(좁은 바다의 싸움)
#  room 해안에 붙은 모식 항로를 바다 쪽으로 물릴 거리(도). 스펙의 길은 고치지 않고 그림에서만 물린다
#  by 길 하나만 바꿀 때 · sites 유적 [종류, 장소, 장면…]. 길 번호를 더 적으면 그 길이 끝난 뒤에 세운다
COL = lambda front, mid, back: [{'k': front, 'rows': 2, 'cols': 2}, {'k': mid, 'rows': 4, 'cols': 3, 'lag': 62}, {'k': back, 'rows': 1, 'lag': 142}]
SEAS = {  # 한국어 이름과 번역은 기존 편(몽골 · 한국사)에 있는 것을 그대로 쓰고, 없는 것만 더했다
    'black': (['흑해', 'Black Sea', '黒海', '黑海', '黑海'], [34.6, 43.2], 12), 'med': (['지중해', 'Mediterranean', '地中海', '地中海', '地中海'], [18.6, 34.6], 14), 'caspian': (['카스피해', 'Caspian Sea', 'カスピ海', '裏海', '里海'], [50.8, 41.6], 11),
    'arab': (['아라비아해', 'Arabian Sea', 'アラビア海', '阿拉伯海', '阿拉伯海'], [64.5, 15.5], 15), 'bengal': (['벵골만', 'Bay of Bengal', 'ベンガル湾', '孟加拉灣', '孟加拉湾'], [88.0, 13.0], 14), 'scs': (['남중국해', 'South China Sea', '南シナ海', '南海', '南海'], [114.4, 13.0], 13),
    'east': (['동해', 'East Sea', '東海', '東海', '东海'], [130.4, 38.6], 13), 'yellow': (['황해', 'Yellow Sea', '黄海', '黃海', '黄海'], [123.9, 36.2], 12), 'atl': (['대서양', 'Atlantic Ocean', '大西洋', '大西洋', '大西洋'], [-5.2, 46.6], 14), 'north': (['북해', 'North Sea', '北海', '北海', '北海'], [3.2, 56.4], 12),
    'baltic': (['발트해', 'Baltic Sea', 'バルト海', '波羅的海', '波罗的海'], [18.9, 56.0], 10), 'indian': (['인도양', 'Indian Ocean', 'インド洋', '印度洋', '印度洋'], [74.0, -3.0], 16), 'red': (['홍해', 'Red Sea', '紅海', '紅海', '红海'], [38.3, 20.2], 10),
    'mex': (['멕시코만', 'Gulf of Mexico', 'メキシコ湾', '墨西哥灣', '墨西哥湾'], [-90.0, 25.6], 14), 'carib': (['카리브해', 'Caribbean Sea', 'カリブ海', '加勒比海', '加勒比海'], [-77.0, 15.2], 13), 'pac': (['태평양', 'Pacific Ocean', '太平洋', '太平洋', '太平洋'], [-84.0, -3.0], 15)}
at = lambda k, ll=None, size=None: (SEAS[k][0], ll or SEAS[k][1], size or SEAS[k][2])
WORKS = {
    'black-death': dict(box=[-11, 20, 80, 63], room=.8, relief=('../../../assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), span={'': 1.7, '1': 1.5, '8': .7},
                        unit={'steppe': [None, None], 'galley': [None, {'k': 'galley', 'cols': 1, 'rows': 2, 'px': 42, 'gap': 1.2}], 'levant': [None, {'k': 'cog', 'cols': 1, 'rows': 2, 'px': 34}], 'west': [None, {'k': 'cog', 'cols': 1, 'rows': 2, 'px': 34}], 'north': [None, {'k': 'cog', 'cols': 1, 'rows': 2, 'px': 30}], 'ship': [None, {'k': 'cog', 'cols': 1, 'rows': 2, 'px': 34}]},
                        by={'r3-2': [None, {'k': 'galley', 'cols': 1, 'rows': 2, 'px': 32, 'gap': 1.2}], 'r3-3': [None, {'k': 'cog', 'cols': 1, 'rows': 2, 'px': 26}], 'r7-2': [None, {'k': 'cog', 'cols': 1, 'rows': 2, 'px': 22}], 'r8-2': [None, None]},   # r8-2 는 몇 km 라 배를 그릴 바다가 없다
                        seas=[at('black'), at('med'), at('caspian'), at('atl'), at('north'), at('baltic'), at('red')],
                        sites=[['graves', 'karadjigach', 1], ['trebuchet', 'caffa', 2], ['hagia', 'constantinople', 3], ['citadel', 'cairo', 4], ['notredame', 'paris', 5]]),
    'imjin': dict(box=[122, 32.6, 131.6, 43.4], stay=[3, 7, 8], fall={'2.hanseong': 'r2-1', '2.pyongyang': 'r2-3'}, relief=('../../../assets/3d-lite/relief/korea.aadd4894.webp', [108, 24, 150, 54]), span={'': .62, '3': .20, '7': .11, '8': .26, '6': .30, '1': .40},
                  unit={'konishi': [{'k': 'ashi', 'rows': 5}, [{'k': 'atake'}, {'k': 'seki', 'cols': 2, 'rows': 2, 'lag': 52}]], 'kato': [[{'k': 'ashi', 'rows': 4}, {'k': 'cav', 'rows': 2, 'lag': 74}], None], 'jarmy': [{'k': 'ashi', 'rows': 5}, None], 'jnavy': [None, [{'k': 'atake'}, {'k': 'seki', 'cols': 2, 'rows': 2, 'lag': 48}]],
                        'king': [{'k': 'walk', 'cols': 2, 'rows': 3}, None], 'yi': [None, {'k': 'panok', 'cols': 2, 'rows': 2}], 'won': [None, {'k': 'panok', 'cols': 2, 'rows': 2, 'px': 34}], 'ming': [[{'k': 'cav', 'rows': 2}, {'k': 'inf', 'rows': 4, 'lag': 60}], None], 'allied': [None, {'k': 'panok', 'cols': 2, 'rows': 2, 'px': 32}]},
                  by={'r3-3': [None, [{'k': 'turtle', 'px': 38}, {'k': 'panok', 'cols': 3, 'rows': 2, 'px': 34, 'lag': 40, 'lat': .7}]], 'r3-4': [None, {'k': 'seki', 'cols': 2, 'rows': 2, 'px': 26}], 'r3-2': [None, [{'k': 'atake', 'px': 40}, {'k': 'seki', 'cols': 2, 'rows': 2, 'px': 32, 'lag': 44}]],
                      'r7-1': [None, {'k': 'panok', 'cols': 1, 'rows': 3, 'px': 22}], 'r7-2': [None, {'k': 'seki', 'cols': 2, 'rows': 3, 'px': 26}], 'r7-3': [None, {'k': 'panok', 'cols': 1, 'rows': 2, 'px': 22}], 'r8-2': [None, {'k': 'seki', 'cols': 2, 'rows': 2, 'px': 22}]},
                  seas=[at('east'), at('yellow')], sites=[['sungnyemun', 'hanseong', 2]]),
    'us-civil-war': dict(box=[-98.5, 24.5, -72, 42.6], span={'': .95, '3': .55, '4': .55, '5': .36},
                         unit={'relief': [None, {'k': 'steam', 'rows': 2, 'px': 50}], 'potomac': [COL('ucav', 'uinf', 'uart'), {'k': 'steam', 'rows': 2, 'px': 42}], 'grant': [COL('ucav', 'uinf', 'uart'), None], 'sherman': [COL('ucav', 'uinf', 'uart'), None], 'farragut': [None, {'k': 'steam', 'rows': 3, 'px': 48}],
                               'johnston': [COL('ucav', 'uinf', 'uart'), None], 'lee': [COL('ucav', 'uinf', 'uart'), None], 'granger': [None, {'k': 'steam', 'rows': 2, 'px': 36}]},
                         seas=[at('atl', [-75.2, 32.2]), at('mex')], sites=[['fort', 'sumter', 1]]),
    'polo-zhenghe': dict(box=[7, -9, 125, 50], room=1.9, span={'': 3.2, '4': 1.5, '6': 4.5},
                         unit={'caravan': [{'k': 'camel', 'rows': 4}, {'k': 'galley', 'cols': 1, 'rows': 2, 'px': 32, 'gap': 1.2}], 'bride': [None, {'k': 'qship', 'rows': 2, 'px': 44}], 'fleet': [None, [{'k': 'baochuan', 'rows': 1, 'px': 56}, {'k': 'junk', 'cols': 2, 'rows': 2, 'px': 30, 'lag': 54}]], 'squad': [None, {'k': 'junk', 'cols': 1, 'rows': 2, 'px': 42}]},
                         by={'r3-4': [None, {'k': 'galley', 'cols': 1, 'rows': 1, 'px': 24}], 'r5-5': [None, [{'k': 'baochuan', 'rows': 1, 'px': 46}, {'k': 'junk', 'cols': 1, 'rows': 2, 'px': 26, 'lag': 44}]], 'r9-1': [None, {'k': 'qship', 'rows': 1, 'px': 32}], 'r9-2': [None, {'k': 'baochuan', 'rows': 1, 'px': 40}], 'r2-2': [{'k': 'cav', 'cols': 1, 'rows': 3}, None], 'r2-3': [{'k': 'cav', 'cols': 1, 'rows': 3}, None], 'r2-4': [{'k': 'walk', 'cols': 2, 'rows': 3}, None]},
                         seas=[at('med', [20.5, 35.0], 11), at('black', [36.0, 43.4], 10), at('caspian'), at('arab'), at('bengal'), at('scs'), at('indian'), at('red')], sites=[['stupa', 'dadu', 2, 'r2-3']]),
    'aztec-inca': dict(box=[-101, -16, -70, 25], room=.6, span={'': .8, '2': .55, '3': .7, '4': .34, '1': 1.5},
                       unit={'cortes': [[{'k': 'cav', 'cols': 1, 'rows': 2}, {'k': 'inf', 'rows': 4, 'lag': 58}], {'k': 'carrack', 'rows': 3, 'px': 50}], 'allied': [[{'k': 'inf', 'rows': 2}, {'k': 'club', 'rows': 5, 'lag': 38}], None], 'narvaez': [None, {'k': 'carrack', 'rows': 2, 'px': 36}], 'brig': [None, None],
                             'pizarro': [[{'k': 'cav', 'cols': 1, 'rows': 3}, {'k': 'inf', 'rows': 3, 'lag': 88}], {'k': 'carrack', 'rows': 2, 'px': 48}], 'atahualpa': [{'k': 'club', 'rows': 6}, None], 'manco': [{'k': 'club', 'rows': 5}, None], 'toledo': [[{'k': 'cav', 'cols': 1, 'rows': 2}, {'k': 'inf', 'rows': 4, 'lag': 58}], None]},
                       seas=[at('mex', [-93.0, 22.6]), at('carib', [-81.0, 16.2]), at('pac')], sites=[['templo', 'tenochtitlan', 2, 3, 4]]),
}


# ── 해안선 ──
def ne50(name):
    p = Path(tempfile.gettempdir()) / f'usan-ne50-{name}.json'
    if not p.exists(): subprocess.run(['curl', '-fsSL', '-m', '120', '-o', str(p), f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_{name}.geojson'], check=True)
    return json.loads(p.read_text('utf-8'))['features']


def coast(box):
    """[고리(x,y 목록)…]. 자세히 보는 범위 안은 촘촘히, 밖은 성기게 줄인다. 큰 호수는 물로 뺀다(댐으로 생긴 저수지는 빼지 않는다)"""
    from shapely.geometry import box as rect, shape
    from shapely.ops import unary_union
    polys, _ = spec.coast(); near = rect(*[box[0] - .6, box[1] - .6, box[2] + .6, box[3] + .6]); fine = 1 if box[2] - box[0] < 12 else 3 if box[2] - box[0] < 40 else 8; tol = {1: .0015, 3: .006, 8: .016}[fine]
    lakes = unary_union([shape(f['geometry']).buffer(0) for f in ne50('lakes') if f['properties'].get('featurecla') in ('Lake', 'Alkaline Lake') and shape(f['geometry']).area > .12]); rings = []
    for q in polys:
        if q.bounds[0] < -180.01 or q.bounds[2] > 180.01:
            q = q.intersection(rect(-180, -90, 180, 90))
            if q.is_empty: continue
        inside = q.intersects(near)
        if not inside and q.area < .25 or inside and q.area < (tol * 1.1) ** 2: continue
        if q.intersects(lakes): q = q.difference(lakes)
        for g in getattr(q, 'geoms', [q]):
            if g.geom_type != 'Polygon': continue
            for r in [g.exterior, *g.interiors]:
                P = list(r.coords)[:-1]
                if inside: P = vary(P, near, tol)
                else: P = dp(P + P[:1], .09)[:-1]
                if len(P) > 2: rings.append(P)
    return rings, fine


def dp(P, tol):
    """더글러스 포이커(겹쳐 부르지 않는 꼴)"""
    if len(P) < 3: return list(P)
    keep = [False] * len(P); keep[0] = keep[-1] = True; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        (x0, y0), (x1, y1) = P[a], P[b]; dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy; m, k = tol * tol, -1
        for i in range(a + 1, b):
            x, y = P[i]; u = 0 if not L else max(0, min(1, ((x - x0) * dx + (y - y0) * dy) / L)); d = (x - x0 - u * dx) ** 2 + (y - y0 - u * dy) ** 2
            if d > m: m, k = d, i
        if k > 0: keep[k] = True; st += [(a, k), (k, b)]
    return [p for p, q in zip(P, keep) if q]


def vary(P, near, tol):
    b = near.bounds; ins = [b[0] <= x <= b[2] and b[1] <= y <= b[3] for x, y in P]
    if all(ins): return dp(P + P[:1], tol)[:-1]
    k = next((i for i in range(len(P)) if ins[i] != ins[i - 1]), 0); P, ins = P[k:] + P[:k], ins[k:] + ins[:k]; o, i = [], 0
    while i < len(P):
        j = i
        while j + 1 < len(P) and ins[j + 1] == ins[i]: j += 1
        o += dp(P[i:j + 1], tol if ins[i] else .12); i = j + 1
    return o


def encode(rings, sc):
    """base.decode 의 반대"""
    C = base.A64; out = []
    def put(v):
        z = (v << 1) ^ (v >> 63) if v < 0 else v << 1; s = ''
        while True:
            d = z & 31; z >>= 5; s += C[d | (32 if z else 0)]
            if not z: return s
    for r in rings:
        s, q = '', None
        for x, y in r:
            p = (round(x / sc), round(y / sc))
            if q is None: s += put(p[0]) + put(p[1])
            elif p == q: continue
            else: s += put(p[0] - q[0]) + put(p[1] - q[1])
            q = p
        out.append(s)
    return ';'.join(out)                  # 한 묶음. 코어는 짝홀 규칙으로 칠한다


def rivers(box):
    from shapely.geometry import box as rect, shape
    R = rect(*box); o = {}
    for f in ne50('rivers_lake_centerlines'):
        if f['properties'].get('featurecla') != 'River' or (f['properties'].get('scalerank') or 9) > (4 if box[2] - box[0] > 60 else 6): continue
        g = shape(f['geometry']).intersection(R)
        for i, l in enumerate(x for x in getattr(g, 'geoms', [g]) if x.geom_type == 'LineString' and x.length > .8): o[f'{len(o)}'] = [[round(x, 3), round(y, 3)] for x, y in dp(list(l.coords), .012)]
    return o


# ── 길 ──
SEA_GRID = {}


def sea_grid(box, cell):
    """칸마다 가장 가까운 땅까지의 거리(도)"""
    import numpy as np
    from scipy.ndimage import distance_transform_edt
    from shapely import contains_xy
    key = (tuple(box), cell)
    if key not in SEA_GRID:
        x = np.arange(box[0] - 3, box[2] + 3, cell); y = np.arange(box[1] - 3, box[3] + 3, cell); X, Y = np.meshgrid(x, y); land = np.zeros(X.shape, bool); polys, _ = spec.coast()
        for q in polys:
            b = q.bounds
            if b[2] < x[0] or b[0] > x[-1] or b[3] < y[0] or b[1] > y[-1]: continue
            i0, i1 = max(0, int((b[0] - x[0]) / cell)), int((b[2] - x[0]) / cell) + 2; j0, j1 = max(0, int((b[1] - y[0]) / cell)), int((b[3] - y[0]) / cell) + 2
            land[j0:j1, i0:i1] |= contains_xy(q.buffer(cell * .5), X[j0:j1, i0:i1], Y[j0:j1, i0:i1])
        SEA_GRID[key] = (x, y, land, distance_transform_edt(~land) * cell)
    return SEA_GRID[key]


def offshore(raw, box, room):
    """해안에 바짝 붙은 모식 항로를 바다 쪽으로 물린다. 양 끝은 그대로 두고, 원래 길에서 room 도보다 멀어지지 않는다. 물릴 바다가 없는 해협에서는 제자리에 남는다"""
    import numpy as np
    from scipy.ndimage import distance_transform_edt
    from skimage.graph import route_through_array
    cell = max(.03, room / 24); x, y, land, far = sea_grid(box, cell); near = np.ones(land.shape, bool); ij = lambda p: (min(len(y) - 1, max(0, int(round((p[1] - y[0]) / cell)))), min(len(x) - 1, max(0, int(round((p[0] - x[0]) / cell)))))
    for p, q in zip(raw, raw[1:]):
        n = max(2, int(base.gap(p, q) / cell * 1.5))
        for k in range(n + 1): near[ij([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n])] = False
    cost = 1 + 14 * np.clip(1 - far / room, 0, 1) ** 2; cost[land] = 400; cost[distance_transform_edt(near) * cell > room] = 1e6
    for j, i in (ij(raw[0]), ij(raw[-1])): cost[max(0, j - 2):j + 3, max(0, i - 2):i + 3] = np.minimum(cost[max(0, j - 2):j + 3, max(0, i - 2):i + 3], 20)
    path, _ = route_through_array(cost, ij(raw[0]), ij(raw[-1]), fully_connected=True, geometric=True); P = np.array([[x[i], y[j]] for j, i in path], float)
    if len(P) < 5: return raw
    P[0], P[-1] = raw[0], raw[-1]; lev = []
    for w in (9, 6, 3, 1):                    # 계단을 고르게 편 것, 덜 편 것, … 마지막은 원래 길 위의 점
        m = min(w * 2 + 1, len(P) // 2 * 2 - 1); Q = P.copy()
        for _ in range(3): Z = np.pad(Q, ((m // 2, m // 2), (0, 0)), 'reflect', reflect_type='odd'); Q = np.stack([np.convolve(Z[:, a], np.ones(m) / m, 'valid') for a in (0, 1)], 1); Q[0], Q[-1] = raw[0], raw[-1]
        lev.append(Q)
    D = np.array(dense(raw, cell)); lev += [P, D[[int(np.argmin(((D - q) ** 2).sum(1))) for q in P]]]; use = np.zeros(len(P), int)
    for _ in range(80):                       # 땅에 닿는 대목만 한 단계씩 덜 편다
        L = np.array([lev[u][i] for i, u in enumerate(use)]); hit = touch(L)
        if not hit: return [list(map(float, p)) for p in L]
        for i in hit: use[max(0, i - 4):i + 6] = np.maximum(use[max(0, i - 4):i + 6], min(len(lev) - 1, use[i:i + 2].max() + 1))
    return None


def dense(P, step):
    o = []
    for p, q in zip(P, P[1:]): n = max(1, int(base.gap(p, q) / step)); o += [[p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n] for k in range(n)]
    return o + [list(P[-1])]


@functools.lru_cache(None)
def shore_bits():
    """해안선을 짧은 토막으로 나눈 나무. 바다에서 떠난 길이 땅에 닿으려면 반드시 해안선을 건넌다"""
    from shapely import STRtree, linestrings
    o = []
    for q in spec.coast()[0]:
        for r in [q.exterior, *q.interiors]: c = list(r.coords); o += [linestrings(c[i:i + 13]) for i in range(0, len(c) - 1, 12)]
    return STRtree(o)


def touch(L):
    """해안선을 건너는 마디의 번호"""
    from shapely import linestrings
    tree = shore_bits(); g = linestrings([[L[i], L[i + 1]] for i in range(len(L) - 1)]); return sorted(set(tree.query(g, predicate='intersects')[0].tolist()))


def wobble(P):
    """꺾인 정도: 마디마다 돌아선 각(도)이 35를 넘은 만큼의 합"""
    a = [math.degrees(math.atan2(q[1] - p[1], (q[0] - p[0]) * math.cos(math.radians(p[1])))) for p, q in zip(P, P[1:])]; return round(sum(max(0, abs((y - x + 180) % 360 - 180) - 35) for x, y in zip(a, a[1:])))


def thin_line(L, t, most):
    """점을 줄이되, 줄인 마디가 땅에 닿으면 그 사이의 점을 되살린다"""
    at = {tuple(p): i for i, p in reversed(list(enumerate(L)))}; keep = sorted(at[tuple(p)] for p in dp([tuple(p) for p in L], t))
    while len(keep) <= most:
        hit = [i for i in touch([L[k] for k in keep]) if keep[i + 1] - keep[i] > 1]
        if not hit: return [tuple(L[k]) for k in keep]
        keep = sorted(set(keep) | {(keep[i] + keep[i + 1]) // 2 for i in hit})
    return None


def route(r, box=None, room=0):
    """원래 점을 모두 지나게 둥글리되, 배가 땅을 밟거나 병사가 바다로 나가면 원래 길을 그대로 쓴다"""
    raw = [list(map(float, p)) for p in r['path']]; L = sum(base.gap(p, q) for p, q in zip(raw, raw[1:])); mode = 'sea' if r['mode'] in spec.SEA_MODES | {'strait'} else 'land'
    free = r['mode'] in spec.FREE_MODES; limit = 0 if free else spec.off_coast(raw, mode); best = None
    if room and r['mode'] == 'sea' and L > room * 2:
        raw = offshore(raw, box, room) or raw
        P = min(((wobble(Q), i, Q) for i, t in enumerate((L / 1500, L / 900, L / 500, L / 300, L / 180)) for Q in [thin_line(raw, t, 104)] if Q and spec.off_coast(Q, 'sea') <= .05), default=None)
        if P:
            best = P[2]
            for _ in range(3):                # 남은 모퉁이를 바다 안에서만 한 번씩 더 깎는다
                Q = [best[0]]
                for a, b, c in zip(best, best[1:], best[2:]):
                    cut = [(b[0] + (a[0] - b[0]) * .25, b[1] + (a[1] - b[1]) * .25), (b[0] + (c[0] - b[0]) * .25, b[1] + (c[1] - b[1]) * .25)]
                    Q += cut if abs((math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi) % (2 * math.pi) - math.pi) > .35 and not touch([a, *cut, c]) else [b]
                Q.append(best[-1])
                if len(Q) > 112 or spec.off_coast(Q, 'sea') > .05: break
                best = Q
    for f in () if best else (0, .14, .06, .025):            # 모두 지나는 곡선, 안 되면 모퉁이만 조금씩 덜 깎는다
        S = base.smooth(raw) if not f else [[raw[0][0], raw[0][1]]] + [[p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] for p, q in zip(raw, raw[1:]) for k in (f, .5, 1 - f)] + [raw[-1]]
        for t in (L / 900, L / 500, L / 300):
            P = dp([tuple(p) for p in S], t)
            if len(P) <= 116 and (free or spec.off_coast(P, mode) <= max(.02, limit)): best = P; break
        if best: break
    P = [list(p) for p in best or raw]
    # 긴 곧은 구간은 나눈다(지구 위에서 휘어 보이게)
    while len(P) < 24 or max(base.gap(p, q) for p, q in zip(P, P[1:])) > max(2.5, L / 40):
        i = max(range(len(P) - 1), key=lambda i: base.gap(P[i], P[i + 1]))
        if len(P) >= 118: break
        P.insert(i + 1, [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2])
    return [[round(x, 4), round(y, 4)] for x, y in P], not best


# ── 글 ──
def span_text(a, b): return [f'{a}년', f'{a}', f'{a}年', f'{a}年', f'{a}年'] if a == b else [f'{a}~{b}년', f'{a}–{b}', f'{a}〜{b}年', f'{a}～{b}年', f'{a}～{b}年']


def date_text(d, est):
    y, m, k, lun = d['y'], d.get('m'), d.get('d'), d.get('cal') == 'lunar'; M = 'January February March April May June July August September October November December'.split(); o = lambda n: f"{n}{'th' if 10 < n % 100 < 14 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"
    if not m: t = span_text(y, y)
    else:
        en = (f'{o(k)} day of the ' if k else '') + f'{o(m)} lunar month, {y}' if lun else (f'{k} ' if k else '') + f'{M[m - 1]} {y}'; z = f'{m}月' + (f'{k}日' if k else '')
        t = [f"{y}년 {'음력 ' if lun else ''}{m}월" + (f' {k}일' if k else ''), en, f"{y}年{'旧暦' if lun else ''}{z}", f"{y}年{'農曆' if lun else ''}{z}", f"{y}年{'农历' if lun else ''}{z}"]
    return [a + b for a, b in zip(t, [' (추정)', ' (estimated)', '(推定)', '（推定）', '（推定）'])] if est else t


def sentences(s, l):
    import re
    return [x.strip() for x in re.split(r'(?<=[。！？])' if l in ('ja', 'zh-TW', 'zh-CN') else r'(?<=[.!?])\s+', s) if x.strip()]


def text_end(s, dur):
    """글과 움직임이 끝나는 때(%). 그 뒤에는 수치를 하나씩 보여 준다"""
    n = len(s['figures'][:3]); return 97 if not n else max(56, 100 - n * 360 / dur)


def captions(s, dur):
    """[[%, 0, [5개국어]]…]. 글은 문장마다, 수치는 뒤쪽에 하나씩. 문장 수가 언어마다 달라도 차례대로 나누어 띄운다"""
    T = [sentences(s['text'][l], l) for l in LANGS]; F = s['figures'][:3]; end = text_end(s, dur); cut = sorted({round(i / len(t), 4) for t in T for i in range(len(t))})
    o = [[round(1 + u * (end - 1), 1), 0, [t[min(len(t) - 1, int(u * len(t) + 1e-6))] for t in T]] for u in cut]
    for j, f in enumerate(F):
        est = f['certainty'] == 'estimated'; e = [' (추정)', ' (estimated)', '(推定)', '（推定）', '（推定）'] if est else [''] * 5
        o.append([round(end + j * (100 - end) / len(F), 1), 0, [f"{f['label'][l]}{': ' if i < 2 else '：'}{spec.num(f, l)}{e[i]}" for i, l in enumerate(LANGS)]])
    return o


# ── 만들기 ──
def near_on(ll, c, p):
    """길에서 점 p 에 가장 가까운 자리의 몫과 떨어진 거리(도)"""
    best = (1e9, 0)
    for i in range(len(ll) - 1):
        a, b = ll[i], ll[i + 1]; k = math.cos(math.radians(p[1])); dx, dy = (b[0] - a[0]) * k, b[1] - a[1]; L = dx * dx + dy * dy; u = 0 if not L else max(0, min(1, (((p[0] - a[0]) * k) * dx + (p[1] - a[1]) * dy) / L)); d = math.hypot((p[0] - a[0]) * k - u * dx, p[1] - a[1] - u * dy)
        if d < best[0]: best = (d, c[i] + (c[i + 1] - c[i]) * u)
    return best


def build(key):
    raw = (ROOT / f'assets/data/maps-next-10/{key}.json').read_text('utf-8'); d, W = json.loads(raw), WORKS[key]; theme = json.loads((ROOT / 'assets/theme-map.json').read_text('utf-8')); P = d['places']; box = W['box']; warn = []
    rings, fine = coast(box); sc = {1: .001, 3: .002, 8: .005}[fine]; scenes, eps, tr = [], [], {l: [] for l in LANGS[1:]}
    for s in d['scenes']:
        n = str(s['no']); routes, arrows = [], []
        chars = len(s['text']['ko']); dur = round(min(42, max(18, 5.2 * len(s['routes']) + 7 + 3.6 * len(s['figures'][:3]), chars / 6.4 + 3.8 * len(s['figures'][:3]) + 2)), 1)
        for i, r in enumerate(s['routes']):
            ll, kept = route(r, box, W.get('room', 0)); f = d['units'][r['unit']]['faction']; u = json.loads(json.dumps(W.get('by', {}).get(r['id'], W['unit'][r['unit']]))); sea = r['mode'] in ('sea', 'strait')
            one = u[1 if sea else 0] if r['mode'] in ('sea', 'strait', 'land') else None; one = [o and dict(o, keel=1) for o in (one if isinstance(one, list) else [one])]
            span = text_end(s, dur) / 100 - .02; t0, t1 = (2 + v * span for v in r['t'])
            routes.append({'i': i, 'n': r['unit'], 'c': f, 'll': ll, 'k': [[round(t0, 2), 0], [round(t1, 2), 1]], 'u': one, 'sea': int(sea), 'mode': r['mode'], **({'est': 1} if r.get('certainty') == 'estimated' else {})})
            arrows.append({'color': f, 'll': [r['path'][0], r['path'][-1]], 'label': d['units'][r['unit']]['name']['ko'], **({'sea': True} if sea else {})})
            if kept and r['mode'] != 'land' and len(ll) > 3: warn.append(f"{r['id']}: 둥글리면 해안을 밟아 원래 길 그대로")
        # 핀: 길이 그곳에 닿는 때. 닿는 길이 없으면 스펙의 차례에 맞춰 앞뒤 사이에
        t, first = [], {}
        for p in s['pins']:
            best = None; direct = any(p['place'] in (r['to'], r['from']) for r in s['routes'])
            for r, q in zip(s['routes'], routes):
                a, b = q['k'][0][0], q['k'][1][0]
                if r['to'] == p['place']: c = b - 3
                elif r['from'] == p['place']: c = a
                elif direct: continue                # 지나가기만 하는 길로 미리 띄우지 않는다
                else:
                    cu = [0]
                    for x, y in zip(q['ll'], q['ll'][1:]): cu.append(cu[-1] + base.gap(x, y))
                    dist, f = near_on(q['ll'], cu, P[p['place']]['ll'])
                    if dist > max(.06, .012 * cu[-1], 1.15 * W.get('room', 0) if r['mode'] == 'sea' else 0): continue
                    c = a + (b - a) * f / cu[-1] - 1
                best = c if best is None else min(best, c)
            first[p['place']] = best if f"{n}.{p['place']}" in W.get('fall', {}) else None
            arrive = W.get('fall', {}).get(f"{n}.{p['place']}"); t.append(next(q['k'][1][0] for r, q in zip(s['routes'], routes) if r['id'] == arrive) - .5 if arrive else best)
        for i, v in enumerate(t):
            if v is None and all(x is None for x in t[i:]): t[i] = (t[i - 1] if i else 0) + (text_end(s, dur) - (t[i - 1] if i else 0)) / (len(t) - i + (i > 0)) if i else 4
            elif v is None:
                lo = next((t[j] for j in range(i - 1, -1, -1) if t[j] is not None), 0); hi = next((x for x in t[i + 1:] if x is not None), None); k = next((j for j, x in enumerate(t[i + 1:], 1) if x is not None), len(t) - i); t[i] = lo + ((hi if hi is not None else 88 * text_end(s, dur) / 97) - lo) / (k + (i > 0)) if i or hi is None else min(hi, 2)
        # 스펙의 차례는 날짜의 차례다. 길이 지나가기만 하는 곳은 앞뒤 핀 사이에 두어 먼저 뜨거나 늦게 뜨지 않게 한다
        firm = [any(p['place'] in (r['to'], r['from']) for r in s['routes']) for p in s['pins']]
        for i in range(len(t)):
            if not firm[i]: lo = max(t[:i], default=1) + (1.5 if i else 0); hi = min((t[j] for j in range(i + 1, len(t)) if firm[j]), default=96) - 1.5; t[i] = max(lo, min(t[i], hi)) if lo <= hi else max(1, hi if hi > 1 else lo)
        t = [round(max(1, min(95, v)), 1) for v in t]; order = sorted(range(len(t)), key=lambda i: (t[i], i)); num = {j: k + 1 for k, j in enumerate(order)}; pins = [[i, t[i]] for i in order]
        # 카메라: 그 대목에 나오는 핀과 길을 담는다. 스펙의 span 은 아랫값을 잡는 데 참고했다
        mn = W['span'].get(n, W['span']['']); beats, keys = [], []
        for x in sorted([p[1] for p in pins] + [q['k'][0][0] for q in routes]):
            if not beats or x - beats[-1] >= 100 * 4.6 / dur: beats.append(x)
        beats[0] = 0
        for j, x in enumerate(beats):
            end = beats[j + 1] if j + 1 < len(beats) else 100; Q = [P[s['pins'][i]['place']]['ll'] for i, y in pins if x - .01 <= y < end]
            for q in routes:
                a, b = q['k'][0][0], q['k'][1][0]
                if a < end and b > x:
                    L = q['ll']; c = [0]
                    for u, v in zip(L, L[1:]): c.append(c[-1] + base.gap(u, v))
                    for z in range(7):
                        f = max(0, min(1, (max(a, x) + (min(b, end) - max(a, x)) * z / 6 - a) / (b - a))) * c[-1]; k = next(i for i, v in enumerate(c) if v >= f - 1e-9); Q.append(L[k])
            if Q: keys.append([round(x, 1)] + base.frame(Q, mn, 1.34))
        whole = [P[p['place']]['ll'] for p in s['pins']] + [p for q in routes for p in q['ll'][::5]]
        if len(s['routes']) > 1 and s['no'] not in W.get('stay', []) and keys[-1][0] < 88 * (te := text_end(s, dur)) / 100: keys.append([round(te - 3, 1)] + base.frame(whole, mn, 1.2))
        sites = []
        for k, pl, *no in W.get('sites', []):
            if s['no'] in no: sites.append({'k': k, 'll': P[pl]['ll'], 'at': next((q['k'][1][0] for r, q in zip(s['routes'], routes) if r['id'] in no), next((round(first[pl], 1) if first[pl] is not None else t[i] for i, p in enumerate(s['pins']) if p['place'] == pl), 2)), 'place': pl})
        scenes.append({'dur': dur, 'pins': pins, 'routes': routes, 'terr': {'base': {}, 'ev': []}, 'cam': keys, 'lab': [], **({'sites': sites} if sites else {})})
        when = [date_text(p['date'], p.get('certainty') == 'estimated') for p in s['pins']]; yr = span_text(*s['years'])
        eps.append({'no': s['no'], 'year': str(s['years'][0]), 'endYear': str(s['years'][1]), 'tagYear': yr[0], 'title': s['title']['ko'], 'arrows': arrows,
                    'pins': [{'id': f"{key}-{n}-{p['place']}", 'n': num[i], 'name': P[p['place']]['name']['ko'], 'short': P[p['place']]['name']['ko'], 'year': str(p['date']['y']), 'yearTxt': when[i][0], 'll': P[p['place']]['ll']} for i, p in enumerate(s['pins'])]})
        for j, l in enumerate(LANGS[1:], 1): tr[l].append({'tagYear': yr[j], 'title': s['title'][l], 'pins': [{'name': P[p['place']]['name'][l], 'short': P[p['place']]['name'][l], 'yearTxt': when[i][j]} for i, p in enumerate(s['pins'])]})
    md5 = hashlib.md5(raw.encode()).hexdigest()[:12]; names = {d['units'][r['unit']]['name']['ko']: d['units'][r['unit']]['name'] for s in d['scenes'] for r in s['routes']}
    ep = {'_': 'scripts/build_webgl_maps_next.py 가 만든 파일. 손으로 고치지 않는다. 글과 사실의 원본은 스펙 하나뿐이다.', 'schema': 'usannote-map-next/1', 'key': key, 'src': md5, 'title': d['title'], 'factions': {k: {'name': f['name']['ko'], 'color': f['color']} for k, f in d['factions'].items()}, 'audio': {'narration': {}},
          'seas': [{'name': n[0], 'll': p, 'size': z} for n, p, z in W['seas']], 'labels': {}, 'scenes': eps, 'reveal': {'type': 'next', 'scenes': [{'steps': captions(s, q['dur'])} for s, q in zip(d['scenes'], scenes)]},
          'i18n': {l: {'sealabs': [n[j] for n, _, _ in W['seas']], 'arrowLabels': {k: v[l] for k, v in names.items()}, 'fa': {k: f['name'][l] for k, f in d['factions'].items()}, 'scenes': tr[l]} for j, l in enumerate(LANGS[1:], 1)},
          'geo': {'scale': sc, 'land': encode(rings, sc), 'regions': {}, 'riverLines': rivers(box)}}
    pack = {'_': ep['_'], 'v': 1, 'solo': 1, 'key': key, 'slug': key, 'episode': f'next/{key}.episode.json', 'src': md5, 'color': theme['categories'][THEME[d['theme']]]['color'], 'box': box,
            'relief': list(W['relief']) if 'relief' in W else [f'next/{key}.relief.webp', box], 'world': WORLD, 'audio': {}, 'scenes': scenes}
    return pack, ep, warn


def relief(key):
    from PIL import Image
    b = WORKS[key]['box']; im = Image.open(ROOT / 'assets/3d-lite/relief/world.37baa358.webp').convert('L'); w, h = im.size
    im = im.crop([round((b[0] + 180) / 360 * w), round((84 - b[3]) / 144 * h), round((b[2] + 180) / 360 * w), round((84 - b[1]) / 144 * h)]); im.save(OUT / f'{key}.relief.webp', 'WEBP', quality=72, method=6); return im.size


def main(v):
    OUT.mkdir(parents=True, exist_ok=True)
    if '--check' in v:
        bad = 0
        for k in WORKS:
            p, e, _ = build(k); same = all((OUT / f).exists() and (OUT / f).read_text('utf-8') == base.text(o) for f, o in ((f'{k}.json', p), (f'{k}.episode.json', e))); bad += not same; print('같음' if same else '🔴 다름: 다시 만드세요', k)
        return bool(bad)
    for k in v or list(WORKS):
        p, e, warn = build(k); (OUT / f'{k}.json').write_text(base.text(p), 'utf-8'); (OUT / f'{k}.episode.json').write_text(base.text(e), 'utf-8'); z = None if 'relief' in WORKS[k] else relief(k); R = [r for s in p['scenes'] for r in s['routes']]
        print(k, f"장면 {len(p['scenes'])} · 길 {len(R)} · 이동체가 있는 길 {sum(any(r['u']) for r in R)} · 해안선 {len(e['geo']['land']) // 1024}KB · 강 {len(e['geo']['riverLines'])} · 자료 {((OUT / f'{k}.json').stat().st_size + (OUT / f'{k}.episode.json').stat().st_size) // 1024}KB", z or '')
        for w in warn: print('  🟡', w)
    return 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
