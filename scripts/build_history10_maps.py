#!/usr/bin/env python3
"""다음 지도 10편 가운데 묶음 1(한니발 · 나폴레옹 · 바이킹 · 오스만 · 페르시아 전쟁)의 WebGL 지도 자료를 만든다.

  pip install shapely pillow
  python3 scripts/build_history10_maps.py [<편> …]      assets/usan-world/webgl-maps/h10/ 에 세 파일씩(장면 시각표 · 글과 해안선 · 기복 그림)
  python3 scripts/build_history10_maps.py --check       만들어 둔 자료가 원본과 같은지 본다(다르면 1로 끝난다)

원본은 assets/data/maps-next-10/<편>.json 하나다. 사실 · 좌표 · 글은 여기에 적지 않는다. 여기서 정하는 것은 보이는 방법뿐이다:
자세히 보는 범위, 기복 그림, 길마다 세울 이동체, 유적을 세울 장면. 공용 코어(webgl-map-core.js)가 읽는 꼴은 build_webgl_maps.py 가 만드는 것과 같다.

고증 잠금(ERA): 세울 수 있는 해를 벗어나면 만들다가 멈춘다.
  파르테논은 기원전 447년(착공) 앞의 장면에 세우지 않는다 · 이각모는 1808년부터의 장면에 쓰지 않는다 · 미나렛 넷은 1574년 앞에 쓰지 않는다
"""
import hashlib, json, math, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import build_webgl_maps as B            # 길 다듬기 · 카메라 창 · 좌표 풀기를 그대로 쓴다
import check_maps_next_10 as C          # 해안선(Natural Earth 1:10m)과 수치 표기를 그대로 쓴다

SRC, OUT, A = ROOT / 'assets/data/maps-next-10', B.OUT / 'h10', B.A
LANGS, SC = C.LANGS, .001
KIT = {i['id']: i for i in json.loads((ROOT / 'assets/era-kit/kit.json').read_text('utf-8'))['items']}

# ───────── 고증 잠금 ───────── 모형(부품)마다 쓸 수 있는 해. 키트의 years 와 둘 다 지켜야 한다
ERA = {'parthenon': (-447, 9999), 'bicorne': (1792, 1807), 'shako': (1801, 1815), 'minarets': (1574, 9999), 'bombard': (1453, 1480),
       'jupiter-temple': (-509, -84), 'brandenburg': (1791, 9999), 'giza-pyramids': (-2500, 9999), 'baghdad-zumurrud': (1202, 9999)}


def allowed(what, years):
    for span in (ERA.get(what), (KIT.get(what) or {}).get('years')):
        if span and not (span[0] <= years[0] and years[1] <= span[1]):
            raise SystemExit(f'고증 잠금: {what} 은(는) {years[0]}~{years[1]}년 장면에 쓸 수 없습니다(가능 {span[0]}~{span[1]})')
    return what


# ───────── 편마다 정하는 것 ─────────
# box 자세히 보는 범위 · bake 기복 그림의 원본과 그 범위 · mn 가장 가까이 볼 때의 반폭(도) · seas [영어 이름, 한국어 이름, 경도, 위도, 크기]
# look {장면: [(시각 %, 반폭)]} 저절로 잡는 대목에 더하는 카메라
# unit(장면, 길) → 이동체. 이름은 webgl-maps/units.js 와 h10/era-units.js 에 있다. 가운데 줄과 양옆 줄(끝이 _w)을 함께 적으면 포개지지 않는다
def u_hannibal(s, r):
    if r['mode'] == 'sea': return ['galley_1']
    # 코끼리: 론강(37마리) · 알프스 · 트레비아 · 자마(80마리). 트레비아 뒤에는 한 마리만 남았으므로 그 뒤의 길에는 그리지 않는다(facts 1-1)
    return [allowed('elephant', s['years']), 'inf_w'] if r['id'] in ('r2-1', 'r3-1', 'r4-1', 'r8-3') else ['foot']


def u_napoleon(s, r):
    if r['mode'] == 'sea': return ['ship1' if r['unit'] == 'exile' and r['id'] != 'r9-1' else 'ship3']      # 호송선 한 척. 엘바를 빠져나올 때만 작은 선단
    hat = allowed('bicorne', s['years']) if r['unit'] == 'nap' and s['years'][1] < 1808 else allowed('shako', [max(1801, s['years'][0]), s['years'][1]])
    k = '_b' if hat == 'bicorne' else '_s'
    return [allowed('cannon12', s['years']), 'musk_w' + k] if r['unit'] == 'nap' else ['musk' + k]


def u_vikings(s, r):
    if r['mode'] == 'land': return ['foot']
    if r['mode'] == 'portage': return ['walk']                                # 배를 끄는 사람들. 땅 위에 배를 그리지 않는다
    ship = ['sail'] if r['unit'] == 'settle' else [allowed('longship', s['years'])]   # 이주민은 롱십이 아니라 짐배로 건넜다
    return ship + (['longship_r'] if r['mode'] == 'river' else [])


def u_ottoman(s, r):
    if r['mode'] == 'sea': return ['galley_1']
    if r['unit'] in ('timur', 'relief'): return ['horse']
    if r['unit'] == 'crus': return ['foot']
    if r['mode'] == 'portage': return [allowed('janissary', s['years']) + '_s']  # 배를 끄는 사람들
    if s['years'][1] < 1389: return ['horse']                                     # 예니체리 앞의 변경 기병
    jan = allowed('janissary', s['years']) + ('_s' if s['years'][1] < 1500 else '_m')
    return [allowed('bombard', s['years']), jan + 'w'] if r['id'] == 'r4-1' else [jan]


def u_persian(s, r):
    if r['unit'] == 'runner': return ['runner']
    if r['mode'] in ('sea', 'canal'): return [allowed('trireme', s['years']) + ('_b' if s['no'] in (2, 5, 6) else '')]   # 싸우는 장면은 돛을 내리고 노로만
    return ['foot']


M = {
    'hannibal': dict(box=[-6, 33, 20, 48], bake=('assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), mn=1.5, unit=u_hannibal, rivers=[],
                     seas=[['Western Mediterranean', '서지중해', 5.2, 39.6, 14], ['Tyrrhenian Sea', '티레니아해', 11.6, 39.9, 12], ['Adriatic Sea', '아드리아해', 15.4, 43.0, 11], ['Ionian Sea', '이오니아해', 18.4, 37.6, 11]],
                     sites=[(5, 'jupiter-temple', 'rome', 0), (6, 'jupiter-temple', 'rome', 30)]),
    'napoleon': dict(box=[-12, 28, 40, 60], bake=('assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), mn=1.6, unit=u_napoleon, rivers=['nile'],
                     seas=[['Atlantic Ocean', '대서양', -9.6, 45.6, 14], ['North Sea', '북해', 3.4, 55.6, 12], ['Baltic Sea', '발트해', 18.6, 56.2, 11], ['Mediterranean Sea', '지중해', 19.0, 34.6, 14], ['Atlantic Ocean', '대서양', -24.0, 14.0, 14]],
                     look={3: [(26, .8), (62, 2.4)], 10: [(82, 6)]}, dur={3: 62}, cue={3: [0, 50], 6: [0, 86]},      # 트라팔가르: 다른 길이 멎은 사이에 바다로 다가간다
                     sites=[(2, 'giza-pyramids', [31.134, 29.979], 40), (4, 'brandenburg', 'berlin', 0)]),
    'vikings': dict(box=[-12, 40, 40, 66], bake=('assets/3d-lite/relief/roman.82f7e1bb.webp', [-27, 16, 66, 68]), mn=1.7, unit=u_vikings, rivers=[],
                    seas=[['Atlantic Ocean', '대서양', -14.5, 51.0, 14], ['North Sea', '북해', 3.2, 56.4, 13], ['Norwegian Sea', '노르웨이해', 0.5, 64.6, 13], ['Baltic Sea', '발트해', 19.3, 56.9, 12], ['Black Sea', '흑해', 34.4, 43.4, 13], ['Atlantic Ocean', '대서양', -38.0, 55.6, 14]],
                    cue={2: [0, 38], 6: [0, 54]},
                    sites=[(3, 'hagia', 'constantinople', 84)]),
    'ottoman': dict(box=[13, 28.5, 50, 52], bake=('assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), mn=.62, unit=u_ottoman, rivers=['nile', 'euphrates', 'tigris'],
                    seas=[['Black Sea', '흑해', 34.4, 43.4, 14], ['Mediterranean Sea', '지중해', 28.4, 33.9, 14], ['Aegean Sea', '에게해', 25.2, 38.8, 11], ['Ionian Sea', '이오니아해', 18.9, 37.4, 11], ['Adriatic Sea', '아드리아해', 16.0, 42.7, 11]],
                    look={9: [(64, .95)]}, cue={4: [0, 46]},
                    sites=[(4, 'theodosian', 'constantinople', 0), (7, 'baghdad-zumurrud', 'baghdad', 52)]),
    'persian-wars': dict(box=[20, 32, 38, 43], bake=('assets/alexander-fx/relief.93e694e8.webp', [17, 18, 81, 48]), mn=.62, unit=u_persian, rivers=[],
                         seas=[['Aegean Sea', '에게해', 25.1, 39.0, 13], ['Mediterranean Sea', '지중해', 29.0, 34.6, 14], ['Ionian Sea', '이오니아해', 20.9, 37.3, 11]],
                         sites=[]),      # 파르테논은 이 편에 없다(착공 기원전 447년, 마지막 장면 기원전 478년)
}


# ───────── 해안선 ───────── 자세히 보는 범위는 1:10m 그대로(0.0012° 안), 그 밖은 성기게
def encode(polys, sc):
    def num(z):
        v = z * 2 if z >= 0 else -z * 2 - 1; o = ''
        while True:
            d = v & 31; v >>= 5; o += B.A64[d | 32] if v else B.A64[d]
            if not v: return o
    out = []
    for rings in polys:
        q = []
        for r in rings:
            P = [(round(x / sc), round(y / sc)) for x, y in r]; P = [p for i, p in enumerate(P) if i == 0 or p != P[i - 1]]
            if len(P) > 1 and P[0] == P[-1]: P.pop()
            if len(P) < 3: continue
            s = num(P[0][0]) + num(P[0][1])
            for a, b in zip(P, P[1:]): s += num(b[0] - a[0]) + num(b[1] - a[1])
            q.append(s)
        if q: out.append(';'.join(q))
    return '|'.join(out)


def thin(r, box, near=.0012, far=.045):
    """고리 하나를 성기게 한다. 범위 안과 밖의 이음매는 꼭짓점을 그대로 둔다"""
    from shapely.geometry import LineString
    R = list(r)[:-1]; n = len(R); ins = [box[0] - 1 < x < box[2] + 1 and box[1] - 1 < y < box[3] + 1 for x, y in R]
    st = next((i for i in range(n) if ins[i] != ins[i - 1]), 0); R = R[st:] + R[:st]; ins = ins[st:] + ins[:st]; o, i = [], 0
    while i < n:
        j = i
        while j < n and ins[j] == ins[i]: j += 1
        run = R[i:j] + [R[j % n]]
        if len(run) > 2: run = list(LineString(run).simplify(near if ins[i] else far, preserve_topology=False).coords)
        o += run[:-1]; i = j
    return o


def coast(box):
    polys, _ = C.coast(); out = []; seen = set()
    for p in polys:
        x0, y0, x1, y1 = p.bounds
        if x0 < -180.01 or x1 > 180.01:
            from shapely.geometry import box as bx
            p = p.intersection(bx(-180, -90, 180, 90))
        for g in getattr(p, 'geoms', None) or [p]:
            if g.is_empty or g.geom_type != 'Polygon': continue
            x0, y0, x1, y1 = g.bounds; near = x1 > box[0] - 1 and x0 < box[2] + 1 and y1 > box[1] - 1 and y0 < box[3] + 1
            if g.area < (0 if near else .02) and not (-5.9 < (x0 + x1) / 2 < -5.5 and -16.2 < (y0 + y1) / 2 < -15.8): continue   # 세인트헬레나는 작아도 남긴다
            k = (round(x0, 2), round(y0, 2), round(x1, 2), round(y1, 2))
            if k in seen: continue
            seen.add(k); rs = [thin(g.exterior.coords, box)] + [thin(h.coords, box) for h in g.interiors if near]; out.append([r for r in rs if len(r) > 2])
    return [p for p in out if p]


# ───────── 글 ─────────
def span(a, b, l):
    i = LANGS.index(l); q = ['~', '–', '〜', '~', '~'][i]; bc = b < 0; n = str(abs(a)) + (q + str(abs(b)) if a != b else '')
    if l == 'en': return f'{n} BC' if bc else ('AD ' if a < 1000 else '') + n
    pre = ['기원전 ', '', '紀元前', '西元前', '公元前'][i] if bc else ['서기 ', '', '', '西元', '公元'][i] if a < 1000 else ''
    return pre + n + ['년', '', '年', '年', '年'][i]


MON = 'January February March April May June July August September October November December'.split()
EST = [' · 추정', ' · estimated', ' · 推定', ' · 推定', ' · 推定']


def date(d, l, est):
    y, m, k = d['y'], d.get('m'), d.get('d'); t = span(y, y, l)
    if l == 'en': t = (f'{k} ' if k else '') + (MON[m - 1] + ' ' if m else '') + t
    elif l == 'ko': t += (f' {m}월' if m else '') + (f' {k}일' if k else '')
    else: t += (f'{m}月' if m else '') + (f'{k}日' if k else '')
    return t + (EST[LANGS.index(l)] if est else '')


def sentences(t):
    """장면 글을 문장으로 나눈다. 다섯 언어의 문장 수가 다르면 가장 적은 쪽에 맞춰 뒤를 붙인다"""
    import re
    P = {l: [s.strip() for s in re.findall(r'.+?[.!?](?=\s|$)|.+$' if l in ('ko', 'en') else r'[^。！？]+[。！？]?', t[l])] for l in LANGS}; n = min(len(v) for v in P.values()); j = lambda l: ' ' if l in ('ko', 'en') else ''
    return [[P[l][i] if i < n - 1 else j(l).join(P[l][i:]) for l in LANGS] for i in range(n)]


def sea_words(names):
    """바다 이름의 다섯 언어 표기는 이미 공개한 편에서 가져온다"""
    got = {}
    for k in ('roman-empire', 'crusades', 'exploration', 'ww2', 'alexander'):
        I = json.loads((ROOT / f'episodes/{k}/episode.json').read_text('utf-8'))['i18n']
        for i, e in enumerate(I['en'].get('sealabs') or []): got.setdefault(e, [e] + [I[l]['sealabs'][i] for l in LANGS[2:]])
    miss = [n for n in names if n not in got]
    if miss: raise SystemExit(f'공개한 편에 없는 바다 이름: {miss}')
    return [got[n] for n in names]


# ───────── 길 ─────────
def route(r, wide):
    """주어진 점을 지나는 부드러운 길. 둥글리다가 바다(병사)나 땅(배)을 더 밟으면 원래 길을 쓴다. 원본의 점은 모두 남긴다"""
    raw = [list(map(float, p)) for p in r['path']]; mode = 'sea' if r['mode'] == 'sea' else 'land'
    def fill(P):
        o = []
        for a, b in zip(P, P[1:]):
            n = max(1, math.ceil(B.gap(a, b) / .30)); o += [[a[j] + (b[j] - a[j]) * i / n for j in (0, 1)] for i in range(n)]
        return o + [P[-1]]
    def rounded(P, cut):                                  # 모서리만 조금 깎는다(두 번)
        for _ in range(2):
            o = [P[0]]
            for a, b in zip(P, P[1:]): o += [[a[j] + (b[j] - a[j]) * cut for j in (0, 1)], [a[j] + (b[j] - a[j]) * (1 - cut) for j in (0, 1)]]
            P = o + [P[-1]]
        return P
    S = B.smooth(raw); S[0], S[-1] = raw[0], raw[-1]
    if r['mode'] in ('sea', 'land') and C.off_coast(S, mode) > .001:
        S = next((Q for Q in (rounded(raw, .25), rounded(raw, .12), rounded(raw, .05)) if C.off_coast(Q, mode) <= .001), raw)
    if r['mode'] != 'land': return [[round(x, 4), round(y, 4)] for x, y in fill(S)]
    # 행군로: 고른 간격으로 촘촘히 다시 깔고 모퉁이를 대열의 폭에 맞춰 둥글린다. 꺾인 마디에서 옆줄 병사가 홱 돌지 않게 한다(M07). 양 끝은 핀 그대로
    L = sum(B.gap(a, b) for a, b in zip(S, S[1:])); n = max(24, min(420, math.ceil(L / .05))); E, _ = B.even(S, n)
    def blur(P, w):
        h = max(1, round(w / (L / (n - 1))))
        for _ in range(3): P = [[sum(q[j] for q in P[i - m:i + m + 1]) / (2 * m + 1) for j in (0, 1)] for i in range(n) for m in [min(h, i, n - 1 - i)]]
        return P
    from shapely.geometry import Point
    polys, tree = C.coast(); ok = lambda p: any(polys[i].covers(Point(p)) for i in tree.query(Point(p), predicate='intersects'))
    for w in (wide, wide * .6, wide * .35, wide * .2, wide * .1, 0):
        Q = blur(E, w) if w else E; h = max(1, round(w / (L / (n - 1)))); near = [i for i, p in enumerate(Q) if not ok(p)]
        if near:                                          # 바다로 나간 모퉁이만 원래 길 쪽으로 부드럽게 되돌린다
            a = [max(0, 1 - min(abs(i - j) for j in near) / (2 * h)) for i in range(n)]; a = [x * x * (3 - 2 * x) for x in a]; Q = [[q[j] * (1 - k) + e[j] * k for j in (0, 1)] for q, e, k in zip(Q, E, a)]
        if C.off_coast(Q, mode) <= .05: break
    else: Q = S
    Q = [list(p) for p in Q]; Q[0], Q[-1] = raw[0], raw[-1]; return [[round(x, 5), round(y, 5)] for x, y in Q]


def ease(a, b):
    """떠날 때와 닿을 때 천천히. 시작과 끝의 시각은 원본 그대로다"""
    r = .22; v = lambda x: min(1, x / r, (1 - x) / r); g = lambda u: u * u * (3 - 2 * u); n = 400; s = [0.]      # 빠르기가 끊기지 않는 곡선. 한결같이 가는 가운데는 한 토막, 양 끝은 잘게
    for i in range(n): s.append(s[-1] + g(v((i + .5) / n)))
    m = int(r * n); return [[round(a + (b - a) * i / n, 4), round(s[i] / s[-1], 6)] for i in [*range(0, m + 1, 3), *range(n - m, n + 1, 3)] + ([n] if m % 3 else [])]


def spot(L, f):
    """길의 몫(거리로 잰 0~1)에 있는 자리"""
    c = [0]
    for a, b in zip(L, L[1:]): c.append(c[-1] + B.gap(a, b))
    x = f * c[-1]; i = next((i for i in range(1, len(c)) if c[i] >= x), len(c) - 1); k = (x - c[i - 1]) / ((c[i] - c[i - 1]) or 1)
    return [L[i - 1][j] + (L[i][j] - L[i - 1][j]) * k for j in (0, 1)]


def build(key):
    d = json.loads((SRC / f'{key}.json').read_text('utf-8')); W = M[key]; P, U = d['places'], d['units']; fac = d['factions']; warn = []
    theme = json.loads((ROOT / 'assets/theme-map.json').read_text('utf-8')); color = next(c['color'] for c in theme['categories'].values() if c['clip'] == d['theme'])
    est = lambda o: o.get('certainty') == 'estimated'
    scenes, ep_s, tr, steps, rivers = [], [], {l: [] for l in LANGS[1:]}, [], {}
    roads = {}; span_ = {r['id']: sum(B.gap(a, b) for a, b in zip(r['path'], r['path'][1:])) for s in d['scenes'] for r in s['routes']}
    for s in d['scenes']:
        routes, arrows = [], []
        for i, r in enumerate(s['routes']):
            L = route(r, min(W['mn'] * .22, span_[r['id']] * .12)); f = U[r['unit']]['faction']; u = W['unit'](s, r)
            if r['mode'] == 'river': rivers[r['id']] = L
            if r['mode'] in ('sea', 'land'):
                k = C.off_coast(L, r['mode'])
                if k > .05: warn.append(f'{r["id"]}: 해안선을 넘는 거리 {k:.1f} km')
            routes.append({'i': i, 'c': f, 'll': L, 'k': ease(*r['t']), 'u': u, 'mode': r['mode'], 'id': r['id']})
            nm = U[r['unit']]['name']; roads[nm['ko']] = nm; arrows.append({'color': f, 'll': [L[0], L[-1]], 'label': nm['ko'], 'est': est(r)})
        # 같은 핀에서 맞붙는 두 군대: 화면에서 핀을 전선으로 삼아 마주 세운다(M07)
        for q, r in zip(routes, s['routes']):
            if r['mode'] == 'land' and any(o['mode'] == 'land' and o['to'] == r['to'] and U[o['unit']]['faction'] != q['c'] and abs(o['t'][1] - r['t'][1]) <= 25 for o in s['routes']): q['foe'] = 1
        # 핀: 길이 떠나거나 닿는 때. 길 위에 있으면 지나는 때. 어느 쪽도 아니면 날짜 차례의 앞뒤 사이
        # 날짜가 뒤인 핀은 앞 핀보다 먼저 뜨지 않는다(같은 곳을 두 번 지나면 뒤의 것을 쓴다)
        at, day = [], lambda p: (p['date']['y'], p['date'].get('m', 0), p['date'].get('d', 0))
        for n, p in enumerate(s['pins']):
            T = [r['t'][0] if r['from'] == p['place'] else r['t'][1] for r in s['routes'] if p['place'] in (r['from'], r['to'])]
            by = [(*B.frac_at(q['ll'], P[p['place']]['ll']), q) for r, q in zip(s['routes'], routes) if p['place'] not in (r['from'], r['to'])]
            for fr, dd, q in by:                                  # 지나가는 길: 길이 닿는 곳이면 아주 가까울 때만, 아니면 가장 가까운 길
                if dd < (.30 if not T else .12) and dd < min(x[1] for x in by) + .03: T.append(next(a[0] + (b[0] - a[0]) * (fr - a[1]) / ((b[1] - a[1]) or 1) for a, b in zip(q['k'], q['k'][1:]) if fr <= b[1]))
            prev = at[-1] if n and at[-1] is not None and day(p) > day(s['pins'][n - 1]) else -1
            at.append(min([t for t in T if t >= prev] or T) if T else None)
        for i, v in enumerate(at):
            if v is None:
                a = max([x for x in at[:i] if x is not None] or [0]); b = next((x for x in at[i + 1:] if x is not None and x > a), min(96, a + 24)); at[i] = (a + b) / 2 if i else min(3, b)
        pins = sorted([[i, round(max(1.5, v), 1)] for i, v in enumerate(at)], key=lambda p: (p[1], p[0]))
        col = {}
        for r in s['routes']:
            for w in ('from', 'to'): col.setdefault(r[w], U[r['unit']]['faction'])
        est_pin = lambda p: est(p) or est(P[p['place']])
        pin = lambda p, n, l: {'name': P[p['place']]['name'][l], 'short': P[p['place']]['name'][l], 'yearTxt': date(p['date'], l, est_pin(p)), 'exam': s['text'][l]}
        ep_s.append({'no': s['no'], 'year': span(*s['years'], 'ko'), 'endYear': s['years'][1], 'title': s['title']['ko'], 'text': s['text']['ko'], 'arrows': arrows,
                     'figures': [[f['label']['ko'], C.num(f, 'ko'), est(f)] for f in s['figures']],
                     'pins': [{'id': f'{key}-{s["no"]}-{p["place"]}', 'n': n + 1, 'color': col.get(p['place'], ''), 'll': P[p['place']]['ll'], **pin(p, n, 'ko')} for n, p in enumerate(s['pins'])]})
        for l in tr: tr[l].append({'year': span(*s['years'], l), 'title': s['title'][l], 'text': s['text'][l], 'figures': [[f['label'][l], C.num(f, l), est(f)] for f in s['figures']], 'pins': [pin(p, n, l) for n, p in enumerate(s['pins'])]})
                # 카메라: 대목마다 그때 나오는 핀과 길을 담는다(build_webgl_maps.py 와 같은 방법)
        beats = []
        for t in sorted([p[1] for p in pins] + [q['k'][0][0] for q in routes]):
            if not beats or t - beats[-1] >= 14: beats.append(t)
        more = dict((W.get('look') or {}).get(s['no'], [])); beats = sorted(set([b for b in beats if not any(m - 2 < b < m + 14 for m in more)] + list(more))) or [0]; beats[0] = 0; keys = []
        for j, t in enumerate(beats):
            end = beats[j + 1] if j + 1 < len(beats) else 100; Q = [P[s['pins'][i]['place']]['ll'] for i, x in pins if t - .01 <= x < end]
            if t in more: Q = [p for q in routes if t < q['k'][0][0] < end for p in q['ll']]   # 더한 카메라는 그때 떠나는 길만 본다
            for q in routes:
                if t not in more and q['k'][0][0] < end and q['k'][-1][0] > t:
                    f = lambda x: B.interp(q['k'], x); a0, a1 = f(max(t, q['k'][0][0])), f(min(end, q['k'][-1][0])); Q += [spot(q['ll'], a0 + (a1 - a0) * z / 6) for z in range(7)]
            near = [sum(B.gap(a, b) for a, b in zip(q['ll'], q['ll'][1:])) for q in routes if q['k'][0][0] < end and q['k'][-1][0] > t]
            if Q: fr = B.frame(Q, more.get(t) or max(.30, min([W['mn']] + [max(near) * .62] if near else [W['mn']])), 1.5 if near and max(near) < 1.6 else 1.35)   # 길이 짧은 전장은 더 가까이. 세로 화면에서 코어의 '선두 따라가기'가 끼어들지 않게 여백을 더 둔다
            if Q:                                                 # 부대가 떠나기 전에 카메라가 먼저 닿게 한다. 단, 아직 오고 있는 부대가 새 구도 안에 들어온 뒤에
                here = lambda x: all(abs(p[0] - fr[0]) < fr[2] * .9 and abs(p[1] - fr[1]) < fr[3] * 1.5 for q in routes if q['k'][0][0] < x < q['k'][-1][0] for p in [spot(q['ll'], B.interp(q['k'], x))])
                early = 0 if t in more or j == 0 or beats[j - 1] in more else next((e for e in (6, 5, 4, 3, 2, 1) if here(t - e)), 0); keys.append([round(max(0, t - early), 1)] + fr)
        whole = [P[p['place']]['ll'] for p in s['pins']] + [p for q in routes for p in q['ll'][::4]]
        end = B.frame(whole, W['mn'], 1.2)
        if keys[-1][0] < 84 and end[2] < keys[-1][3] * 3: keys.append([91.0] + end)      # 작은 전장을 보다가 끝에서 갑자기 멀어지지 않게
        dur = (W.get('dur') or {}).get(s['no']) or round(min(46, max(26, 9 + len(s['text']['ko']) / 5.2, 7.5 * len(routes) + 8)), 1)
        # 자막: 문장에 나오는 곳에 부대가 다가갈 때 그 문장을 띄운다(앞질러 결과를 말하지 않게). 읽을 시간은 늘 남긴다
        q = sentences(s['text']); need = [max(3.2, len(x[0]) / 7.5) / dur * 100 for x in q]; scale = min(1, 97 / sum(need)); need = [n * scale for n in need]; c, said = [0.0], set()
        for i, x in enumerate(q):
            hit = [(v, j) for j, v in pins if j not in said and P[s['pins'][j]['place']]['name']['ko'].split('(')[0].split(' ')[0] in x[0]]; said |= {j for _, j in hit}
            if i: c.append(min(max(c[-1] + need[i - 1], min(hit)[0] - 7 if hit and min(hit)[0] - 7 > c[-1] + need[i - 1] else sum(need[:i]) / sum(need) * 92), 99 - sum(need[i:])))
        c = (W.get('cue') or {}).get(s['no']) or c; steps.append({'steps': [[round(t, 1), None, x] for t, x in zip(c, q)]})
        sites = []
        for no, sid, where, t in W['sites']:
            if no != s['no']: continue
            allowed(sid, s['years']); sites.append({'id': sid, 'll': P[where]['ll'] if isinstance(where, str) else where, 't': t, 'years': s['years']})
        scenes.append({'dur': dur, 'pins': pins, 'routes': routes, 'terr': {'base': {}, 'ev': []}, 'cam': keys, 'lab': [], 'sites': sites})
    sea = sea_words([x[0] for x in W['seas']]); alx = json.loads((ROOT / 'episodes/alexander/episode.json').read_text('utf-8'))['geo']['riverLines']
    line = {k: alx[k] for k in W['rivers']}; line.update(rivers)
    est_r = lambda l: [f"{U[r['unit']]['name'][l]}: {P[r['from']]['name'][l]} → {P[r['to']]['name'][l]}" for s in d['scenes'] for r in s['routes'] if est(r)]
    ep = {'_': 'scripts/build_history10_maps.py 가 만든 파일. 손으로 고치지 않는다. 글과 사실의 원본은 assets/data/maps-next-10/ 하나뿐이다.', 'key': key, 'slug': key, 'title': d['title'], 'h10': 1,
          'factions': {k: {'name': v['name']['ko'], 'color': v['color']} for k, v in fac.items()}, 'audio': {}, 'labels': {}, 'scenes': ep_s, 'reveal': {'scenes': steps},
          'seas': [{'name': k, 'll': [x, y], 'size': z} for _, k, x, y, z in W['seas']], 'facts': {l: [[f['claim'][l], f['adopted'][l], est(f)] for f in d['facts']] for l in LANGS},
          'i18n': {l: {'scenes': tr[l], 'arrowLabels': {k: v[l] for k, v in roads.items()}, 'sealabs': [x[i] for x in sea]} for i, l in enumerate(LANGS[1:])},
          'geo': {'scale': SC, 'land': encode(coast(W['box']), SC), 'regions': {}, 'riverLines': line}}
    pack = {'_': ep['_'], 'v': 1, 'key': key, 'slug': key, 'episode': f'h10/{key}.episode.json', 'src': hashlib.md5((SRC / f'{key}.json').read_bytes()).hexdigest()[:12], 'color': color, 'box': W['box'],
            'relief': [f'h10/{key}.relief.webp', W['box']], 'world': B.WORLD_RELIEF, 'audio': {}, 'scenes': scenes}
    return pack, ep, warn


def relief(key):
    from PIL import Image
    src, b = M[key]['bake']; box = M[key]['box']; im = Image.open(ROOT / src).convert('L'); w, h = im.size
    c = [(box[0] - b[0]) / (b[2] - b[0]) * w, (b[3] - box[3]) / (b[3] - b[1]) * h, (box[2] - b[0]) / (b[2] - b[0]) * w, (b[3] - box[1]) / (b[3] - b[1]) * h]
    im = im.crop([round(v) for v in c]); im.save(OUT / f'{key}.relief.webp', 'WEBP', quality=66, method=6); return im.size


def main(v):
    OUT.mkdir(parents=True, exist_ok=True); bad = 0
    for key in [k for k in v if k[0] != '-'] or list(M):
        pack, ep, warn = build(key); files = {OUT / f'{key}.json': B.text(pack), OUT / f'{key}.episode.json': B.text(ep)}
        if '--check' in v:
            same = all(f.is_file() and f.read_text('utf-8') == t for f, t in files.items()); bad += not same; print('같음' if same else '🔴 다름: 다시 만드세요', key); continue
        for f, t in files.items(): f.write_text(t, 'utf-8')
        size = relief(key); pts = sum(len(r) for p in B.decode(ep['geo']['land'], SC) for r in p)
        print(key, f'장면 {len(pack["scenes"])} · 길 {sum(len(s["routes"]) for s in pack["scenes"])} · 유적 {sum(len(s["sites"]) for s in pack["scenes"])} · 해안선 꼭짓점 {pts:,} · {sum(f.stat().st_size for f in files) // 1024} KB · 기복 {size}')
        for w in warn: print('  🟡', w)
    return 1 if bad else 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
