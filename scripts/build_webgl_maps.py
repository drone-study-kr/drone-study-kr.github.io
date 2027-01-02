#!/usr/bin/env python3
"""WebGL 지도 11편의 장면 자료를 만든다. 원본은 episodes/<편>/episode.json 하나이고, 글·사실·좌표를 여기에 적지 않는다.

  python3 scripts/build_webgl_maps.py <편> [<편> …]   그 편의 assets/usan-world/webgl-maps/<편>.json (필요하면 기복 그림도)
  python3 scripts/build_webgl_maps.py --world         11편이 함께 쓰는 높이·수심 그림 두 장
  python3 scripts/build_webgl_maps.py --check         만들어 둔 자료가 원본과 같은지 본다(다르면 1로 끝난다)

여섯 가지로 나뉜 재생 시각표(stage · lanes · region · show · steps)를 한 모양으로 고른다. 시각은 모두 장면의 0~100%다.
  routes  [{i 원본 화살표 번호, c 색 이름, ll 고르게 다시 놓은 길, k [[시각, 길의 몫]…], u [땅에서의 이동체, 바다에서의 이동체], sea 바다의 몫, hide}]
  pins    [[원본 핀 번호, 나타나는 시각]…]
  terr    {base: {영토: 색 이름}, ev: [[영토, 바뀌기 전, 바뀐 뒤, 시작, 끝, 번져 나가는 곳]…]}
  cam     [[시각, 경도, 위도, 가로 반폭(도), 세로 반폭(도)]…]
"""
import base64, hashlib, io, json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/usan-world/webgl-maps'
REL = '../../'                       # 자료 안의 주소는 assets/usan-world/webgl-maps/ 에서 본 길
A = '../../../'

# 편마다 정하는 것(both 는 걷기와 배를 번갈아 탄 여행): 자세히 보는 범위 [서, 남, 동, 북], 기복 그림(이미 있는 것을 부른다), 이동체.
# unit 은 [땅, 바다]. by 의 열쇠는 '장면번호.화살표번호' 또는 색 이름. None 은 군대나 배가 아닌 흐름(질병, 돈, 영향력)이라 촉만 그린다.
WORLD_RELIEF = [A + 'assets/discovery-3d-embed/relief-4k.webp', [-180, -60, 180, 84]]
WORKS = {
    'alexander': dict(box=[17, 18, 81, 48], bake=('assets/alexander-fx/relief.93e694e8.webp', [17, 18, 81, 48]), unit=['inf', 'galley'],
                      by={'ach': ['cav', 'galley'], '1.2': ['cav', None], '6.2': ['inf', None], '7.1': ['cav', None], '7.2': ['cav', None]}),
    'roman-empire': dict(box=[-15, 22, 60, 62], relief=('assets/3d-lite/relief/roman.82f7e1bb.webp', [-27, 16, 66, 68]), unit=['inf', 'galley'],
                         by={'9.0': ['cav', None], '9.4': ['cav', None]}),
    'mongol-empire': dict(box=[9, 14, 146, 64], bake=('assets/3d-lite/relief/mongol.b383d681.webp', [9, 14, 146, 64]), unit=['cav', 'junk'],
                          by={'gold': ['camel', None], 'ming': ['inf', 'junk'], 'goryeo': ['inf', 'junk'], 'song': ['walk', 'junk'], 'yuan': ['cav', 'junk']}),
    'crusades': dict(box=[-14, 22, 62, 62], relief=('assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), unit=['inf', 'galley'],
                     by={'islam': ['cav', 'galley'], 'gold': ['camel', 'cog'], '1.2': [None, None], '8.2': ['wagon', None]}),
    'exploration': dict(box=[-20, 8, 62, 60], relief=('assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), unit=['inf', 'carrack'],
                        by={'ott': ['inf', 'galley'], 'silver': ['wagon', 'carrack'], 'crop': ['wagon', 'carrack'], '7.4': [None, None], '8.3': [None, None], '8.4': ['wagon', 'carrack'], '8.5': [None, 'carrack']}),
    'history': dict(box=[114, 30, 136, 47], relief=('assets/3d-lite/relief/korea.aadd4894.webp', [108, 24, 150, 54]), unit=['inf', 'junk'],
                    by={'1.0': [None, None], '2.1': ['walk', None], '5.0': ['walk', None], '5.2': ['walk', None], '12.0': ['walk', None], '14.0': ['cav', None], '14.1': ['walk', None], '15.0': ['cav', None],
                        '16.0': ['cav', None], '17.0': ['cav', None], '20.0': ['cav', None], '20.1': ['cav', None], 'west': ['inf', 'steam'], 'army': ['gun', None], 'dprk': ['tank', None], 'rok': ['gun', 'war']}),
    'ww1': dict(box=[-20, 26, 62, 68], relief=('assets/3d-lite/relief/roman.82f7e1bb.webp', [-27, 16, 66, 68]), unit=['gun', 'war'],
                by={'1.0': [None, None], '1.1': [None, None], '1.2': [None, None], '1.3': [None, None], '5.1': [None, 'war'], '5.2': [None, 'sub'], '5.3': [None, 'sub']}),
    'ww2': dict(box=[-20, 28, 62, 68], relief=('assets/3d-lite/relief/roman.82f7e1bb.webp', [-27, 16, 66, 68]), unit=['tank', 'war'],
                by={'3.0': [None, None], '3.1': ['plane', 'plane'], '4.3': ['gun', None]}),
    'world-civ': dict(box=[15, 10, 130, 55], bake=('assets/3d-lite/relief/world.37baa358.webp', [-180, -60, 180, 84]), unit=['camel', 'sail'],
                      by={'7.0': ['wagon', None], '7.1': [None, 'sail']}),
    'bible': dict(box=[8, 22, 56, 47], relief=('assets/3d-lite/relief/bible-local.41b98ead.webp', [-12, 10, 66, 52]), unit=['walk', None], both=True,
                  by={'r1': ['walk', 'sail'], 'r2': ['walk', 'sail'], 'r3': ['walk', 'sail'], 'r4': ['walk', 'sail'], 'assyria': ['inf', None], 'babylon': ['inf', None]}),
    'money-power': dict(box=[-20, 26, 62, 62], relief=('assets/3d-lite/relief/crusades.e8b11a04.webp', [-14, 8, 70, 62]), unit=[None, None],
                        by={'2.0': ['wagon', None], 'sky': ['wagon', None], 'paper': [None, 'carrack']}),
}
MINSPAN = {'history': 1.9, 'bible': 2.3, 'exploration': 6.5, 'money-power': 5}
W_RELIEF_MAX = 4096

# ───────── 좌표 풀기(assets/core-v3.js 의 decodeGeom 과 같다) ─────────
A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
D64 = {c: i for i, c in enumerate(A64)}


def decode(s, sc):
    polys, rings, ring, v, sh, i, lo, la = [], [], [], 0, 0, 0, 0, 0
    for ch in s + '|':
        if ch in ';|':
            if len(ring) >= 3: rings.append(ring)
            ring, v, sh, i = [], 0, 0, 0
            if ch == '|' and rings: polys.append(rings); rings = []
            continue
        d = D64.get(ch)
        if d is None: continue
        v |= (d & 31) << sh; sh += 5
        if not d & 32:
            z = (v >> 1) ^ -(v & 1); v = sh = 0
            if i == 0: lo = z
            elif i == 1: la = z; ring.append((lo * sc, la * sc))
            elif i % 2 == 0: lo += z
            else: la += z; ring.append((lo * sc, la * sc))
            i += 1
    return polys


class Land:
    """점 하나가 땅인지 본다(짝홀 규칙). 위도 1도 띠로 나눠 빠르게 찾는다."""
    def __init__(self, ep):
        self.band = [[] for _ in range(181)]
        for poly in decode(ep['geo']['land'], ep['geo'].get('scale', .01)):
            for r in poly:
                for a, b in zip(r, r[1:] + r[:1]):
                    if a[1] == b[1]: continue
                    lo, hi = sorted((a[1], b[1]))
                    for k in range(int(math.floor(lo)) + 90, min(180, int(math.floor(hi)) + 90) + 1): self.band[k].append((a, b))

    def at(self, lo, la):
        lo = (lo + 180) % 360 - 180; n = 0
        for a, b in self.band[max(0, min(180, int(math.floor(la)) + 90))]:
            if (a[1] > la) != (b[1] > la) and lo < a[0] + (la - a[1]) * (b[0] - a[0]) / (b[1] - a[1]): n += 1
        return n % 2 == 1


# ───────── 길 ─────────
def gap(a, b): return math.hypot((b[0] - a[0]) * math.cos(math.radians((a[1] + b[1]) / 2)), b[1] - a[1])


def even(P, n):
    c = [0]
    for a, b in zip(P, P[1:]): c.append(c[-1] + gap(a, b))
    T, o, k = c[-1] or 1e-9, [], 1
    for i in range(n):
        x = T * i / (n - 1)
        while k < len(c) - 1 and c[k] < x: k += 1
        f = max(0, min(1, (x - c[k - 1]) / ((c[k] - c[k - 1]) or 1)))
        o.append([P[k - 1][j] + (P[k][j] - P[k - 1][j]) * f for j in (0, 1)])
    return o, T


def smooth(P):
    """주어진 점을 모두 지나는 부드러운 길(구심 캣멀롬)"""
    if len(P) < 3: return [list(p) for p in P]
    Q = [[2 * P[0][j] - P[1][j] for j in (0, 1)]] + P + [[2 * P[-1][j] - P[-2][j] for j in (0, 1)]]; o = []
    for i in range(1, len(Q) - 2):
        p = Q[i - 1:i + 3]; t = [0]
        for a, b in zip(p, p[1:]): t.append(t[-1] + max(1e-4, math.sqrt(gap(a, b))))
        for s in range(12):
            x = t[1] + (t[2] - t[1]) * s / 12
            L = lambda a, b, ta, tb: [(a[j] * (tb - x) + b[j] * (x - ta)) / (tb - ta) for j in (0, 1)]
            a1, a2, a3 = L(p[0], p[1], t[0], t[1]), L(p[1], p[2], t[1], t[2]), L(p[2], p[3], t[2], t[3])
            o.append(L(L(a1, a2, t[0], t[2]), L(a2, a3, t[1], t[3]), t[1], t[2]))
    return o + [list(P[-1])]


def frac_at(ll, q):
    """길에서 q 에 가장 가까운 꼭짓점까지의 몫"""
    c = [0]
    for a, b in zip(ll, ll[1:]): c.append(c[-1] + gap(a, b))
    d = [min(gap(p, [q[0] + w, q[1]]) for w in (-360, 0, 360)) for p in ll]; i = d.index(min(d))
    return c[i] / (c[-1] or 1), min(d)


# ───────── 시각표 한 모양으로 ─────────
def timing(ep, si):
    """(핀 시각, {화살표: [kf, hide]}, 영토 base, 영토 ev, 손으로 잡아 둔 카메라)"""
    s, rv = ep['scenes'][si], ep.get('reveal') or {}
    ty, sc = rv.get('type'), rv.get('scenes')
    r = (sc.get(str(si)) if isinstance(sc, dict) else sc[si] if si < len(sc) else None) or {}
    pins, arr, reg = s['pins'], s.get('arrows') or [], dict(s.get('regions') or {})
    at, rt, ev, cam, base = {}, {}, [], None, None
    if ty == 'stage':
        at = {i: r['pins'].get(p['id'], 0) for i, p in enumerate(pins)}
        for i, a in enumerate(r.get('arr') or []):
            if i < len(arr): rt[i] = [[list(k) for k in a[2]] if len(a) > 2 and isinstance(a[2], list) else [[a[0], 0], [a[1], 1]], None]
        cam = r.get('cam')
    elif ty == 'lanes' and r:
        ids = {p[0]: p[2] for p in r.get('pins') or []}
        at = {i: ids.get(p['id'], 0) for i, p in enumerate(pins)}
        for i, k in enumerate(r.get('kf') or []): rt[i] = [[list(x) for x in k], None]
        for i, a in enumerate(r.get('arw') or []):
            if i < len(arr): rt[i] = [[[a[0], 0], [a[1], 1]], None]
        for q in r.get('routes') or []:
            best = None
            for i, a in enumerate(arr):
                (f0, d0), (f1, d1) = frac_at(a['ll'], q['from']), frac_at(a['ll'], q['to'])
                if f1 > f0 and (best is None or d0 + d1 < best[0]): best = (d0 + d1, i, f0, f1)
            if best is None: continue
            _, i, f0, f1 = best
            k = [[t, f0 + (f1 - f0) * v] for t, v in q.get('kf') or [[q['s'], 0], [q['e'], 1]]]
            rt.setdefault(i, [[], None]); rt[i][0] += k
        for v in rt.values(): v[0].sort(key=lambda x: (x[0], x[1]))
        if r.get('base'): base = {k: v for k, v in r['base'].items() if v}
    elif ty == 'region':
        at = {i: (r['pin'][i][0] if i < len(r.get('pin') or []) else 0) for i in range(len(pins))}
        for a in r.get('arr') or []:
            if a[0] < len(arr): rt[a[0]] = [[[a[1], 0], [a[2], 1]], None]
        for key, w in (r.get('ter') or {}).items():
            if len(w) >= 2 and w[1] > w[0]:
                for n in reg:
                    if re.sub(r'_\d+$', '', n) == key: ev.append([n, None, reg[n], w[0], w[1], None])
        b = r['b']; cam = [['box', t, lo, la, (b[2] - b[0]) / 2 / z, (b[3] - b[1]) / 2 / z] for t, lo, la, z, *_ in r['cam']]
    elif ty == 'show':
        ids = {p['id']: p['told'] for p in r.get('pins') or []}
        at = {i: ids.get(p['id'], 0) for i, p in enumerate(pins)}
        for i, a in enumerate(r.get('lanes') or []):
            if i < len(arr): rt[i] = [[[a['s'], 0], [a['e'], 1]], None]
        base = {}
        for L in r.get('lands') or []:
            for n in L['keys']:
                if L['s'] < 0: base[n] = L['key']
                else: ev.append([n, None, L['key'], L['s'], L['e'], L.get('origin')])
        for n in reg: base.setdefault(n, reg[n]) if n not in base and not any(e[0] == n for e in ev) else None
    elif ty == 'steps':
        got = {x['p']: x['at'] for x in r.get('st') or [] if 'p' in x}
        at = {i: got.get(i, 0) for i in range(len(pins))}
        for i, a in enumerate(r.get('lanes') or []):
            if i < len(arr): rt[i] = [[[a[0], 0], [a[1], 1]], None]
    for t in r.get('terr') or []:
        if t[0] in reg or (base and t[0] in base): ev.append([t[0], t[1], t[2], t[3], t[4], t[5] if len(t) > 5 and isinstance(t[5], list) else None])
    # 시각표가 없는 장면(대항해시대 1장면)은 핀을 고르게 놓고, 길은 제 핀(st)의 차례에 맞춘다
    if not at: at = {i: round(3 + i * 84 / max(1, len(pins)), 1) for i in range(len(pins))}
    for i, a in enumerate(arr):
        if not rt.get(i) or not rt[i][0]:
            st = min(len(pins) - 1, a.get('st') or 0); t0 = at.get(st, 0) + 2; rt[i] = [[[t0, 0], [min(96, t0 + 15), 1]], None]
    if base is None:
        base = dict(reg)
        for e in ev: base.pop(e[0], None)
        for e in sorted(ev, key=lambda e: -e[3]):
            if e[1]: base[e[0]] = e[1]
    # 이어지는 영토 변화의 앞 색을 채운다
    now = dict(base)
    for e in sorted(ev, key=lambda e: e[3]): e[1] = now.get(e[0]); now[e[0]] = e[2]
    ev = [e for e in ev if e[1] != e[2]]
    return at, rt, base, ev, cam


STOP = set('전투 원정 조약 왕국 제국 시대 전쟁 공방 함락 상륙 회담 선언 건국 성립 침공 공습 작전 해전 혁명 출항 귀환 도착 출발 시작 이후 이전 무렵 세기 최초 처음 마지막 현재 오늘날 지금의 북부 남부 동부 서부 중부 부근 지역 일대 북서부 남동부 북동부 남서부 정부 세계 유럽 아시아'.split())


def words(p):
    t = ' '.join([p.get('short') or '', p.get('name') or '', re.split(r'[(·→]', p.get('place') or '')[0]])
    return [w for w in dict.fromkeys(re.findall(r'[가-힣]{2,}', t)) if w not in STOP]


def warp(ep, si, at):
    """녹음이 그 핀의 장소를 말하는 시각에 그림이 오게 하는 [[원래 시각 %, 녹음 시각 %]…]. 녹음 시각표가 없으면 그대로 둔다.
    시각표에 적힌 핀 번호를 먼저 쓰고, 없으면 문장에 나오는 지명으로 찾는다. 차례가 어긋나는 것은 버리고, 평소의 2.4배보다 빨라지지 않게 뒤로 민다"""
    C = (ep['audio'].get('cues') or {}).get('ko'); C = C[si] if C and si < len(C) else None
    if not C: return None, None
    D, pins, cand = C[-1][1], ep['scenes'][si]['pins'], []
    for i, p in enumerate(pins):
        t = float(at.get(i, 0)); W = words(p)
        for c in C:
            tag = len(c) > 7 and c[7] == (p.get('n') or i + 1); hit = sum(w in c[2] for w in W)
            if (tag or hit) and (c[0] > 2.5 or t < 12): cand.append((c[0], t, 2.2 if tag else 1 + .15 * min(3, hit), i))
    cand.sort(key=lambda c: (c[0], c[1])); best = []
    for j, c in enumerate(cand):
        b = (c[2], [c])
        for k in range(j):
            q = cand[k]
            if q[0] < c[0] - .8 and q[1] < c[1] - 1 and best[k][0] + c[2] > b[0]: b = (best[k][0] + c[2], best[k][1] + [c])
        best.append(b)
    chain = max(best, key=lambda b: b[0])[1] if best else []
    P = [[0., 0.]] + [[c[1], c[0] / D * 100] for c in chain if 1 < c[1] < 97] + [[100., 100.]]; lim = 2.4
    for a, b in zip(P, P[1:-1]): b[1] = max(b[1], a[1] + (b[0] - a[0]) / lim)
    for a, b in zip(P[-2:0:-1], P[:1:-1]): a[1] = min(a[1], b[1] - (b[0] - a[0]) / lim)
    return [[round(x, 2), round(y, 2)] for x, y in P], D


def frame(pts, lo_min, pad=1.28):
    """점들을 담는 창 [경도, 위도, 가로 반폭, 세로 반폭](도). 날짜변경선을 넘는 점은 첫 점 쪽으로 잇는다"""
    ref = pts[0][0]; P = [(x + 360 * round((ref - x) / 360), y) for x, y in pts]
    x0, x1, y0, y1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P)
    w, h = (x1 - x0) / 2 * pad, (y1 - y0) / 2 * pad; c = math.cos(math.radians((y0 + y1) / 2))
    return [round((x0 + x1) / 2, 3), round((y0 + y1) / 2, 3), round(max(w, lo_min / max(.35, c)), 2), round(max(h, lo_min * .72), 2)]


def build(key):
    ep, W = json.loads((ROOT / f'episodes/{key}/episode.json').read_text('utf-8')), WORKS[key]
    theme = json.loads((ROOT / 'assets/theme-map.json').read_text('utf-8')); land = Land(ep); mn = MINSPAN.get(key, 3.4)
    color = next((c['color'] for c in theme['categories'].values() if ep['slug'] in c['works']), theme['fallback'])
    scenes, warn = [], []
    # 공개 지도가 같은 기복 그림을 쓰면 놓는 자리([서, 남, 폭, 높이])도 같아야 한다. 원본만 고치고 여기를 잊으면 만들지 않고 멈춘다
    g = (ep.get('globe') or {}).get('relief'); mine = W.get('bake') or W.get('relief')
    if g and mine[0].endswith(g['url']):
        b = g['box']; want = [b[0], b[1], b[0] + b[2], b[1] + b[3]]
        if any(abs(x - y) > .001 for x, y in zip(want, mine[1])): raise SystemExit(f'🔴 {key}: 기복 그림의 자리가 원본과 다릅니다. 원본 {want}, 여기 {mine[1]}')
    dur = ep['reveal'].get('durations') or []
    for si, s in enumerate(ep['scenes']):
        at, rt, base, ev, cam = timing(ep, si); wp, spoken = warp(ep, si, at)
        if wp:
            w = lambda t: round(interp(wp, max(0, min(100, t))), 2)
            at = {k: w(v) for k, v in at.items()}; rt = {k: [[[w(t), f] for t, f in v[0]], v[1]] for k, v in rt.items()}; ev = [e[:3] + [w(e[3]), w(e[4]), e[5]] for e in ev]
            cam = cam and [[c[0], w(c[1])] + c[2:] if c[0] == 'box' else [w(c[0])] + c[1:] for c in cam]
        r = ep['reveal']['scenes']; r = (r.get(str(si)) or {}) if isinstance(r, dict) else r[si]
        routes = []
        for i, a in enumerate(s.get('arrows') or []):
            raw = [list(map(float, p)) for p in a['ll']]; ln = sum(gap(p, q) for p, q in zip(raw, raw[1:])); n = max(16, min(120, int(ln / (.12 if key == 'history' else .5)) + 12))
            c0 = [0]
            for p, q in zip(raw, raw[1:]): c0.append(c0[-1] + gap(p, q))
            bad = lambda L: sum(land.at(*p) for p in L)
            fine, _ = even(raw, 160); P, _ = even(smooth(raw), 160); sea_raw = 1 - bad(fine) / 160; sea = bool(a.get('sea')) or sea_raw > .6
            if sea and bad(P) > bad(fine): P = fine             # 둥글리다가 땅을 더 밟으면 원래 길을 쓴다
            if sea and bad(P) > 160 * .12 and not a.get('road'): warn.append(f'{si + 1}장면 길 {i}: 바닷길의 {bad(P) * 100 // 160}%가 땅 위(배는 그 구간에서 그리지 않음)')
            Q, _ = even(P, n); Q[0], Q[-1] = raw[0], raw[-1]
            k = []
            for t, f in rt[i][0]:
                f = max(0, min(1, f)); f = max(f, k[-1][1]) if k else f
                if k and t <= k[-1][0]: t = k[-1][0] + .1
                k.append([round(t, 2), round(f, 4)])
            u = list(W['by'].get(f'{si + 1}.{i}', W['by'].get(a['color'], W['unit'])))
            # 걸어간 길이 바닷가를 스친다고 배를 띄우지 않고, 뱃길의 항구에 병사를 세우지 않는다. 짐을 옮겨 싣는 길(road)과 both 로 적은 편만 둘 다 쓴다
            if not W.get('both') and not a.get('road') and u[1] != 'plane' and None not in u: u[0 if sea else 1] = None
            routes.append({'i': i, 'c': a['color'], 'll': [[round(x, 3), round(y, 3)] for x, y in Q], 'k': k, 'u': u, 'sea': round(1 - bad(P) / 160, 2)})
        pins = sorted([[i, round(float(at.get(i, 0)), 1)] for i in range(len(s['pins']))], key=lambda p: p[1])
        # 카메라: 손으로 잡아 둔 것이 있으면 그것을, 없으면 그 대목에 나오는 핀과 길을 담는다
        keys = []
        if cam and cam[0][0] == 'box':
            keys = [[round(c[1], 1), c[2], c[3], round(c[4], 2), round(c[5], 2)] for c in cam]
        elif cam:
            keys = [[round(t, 1)] + frame(P, mn, 1.5) for t, P in cam]
        else:
            beats = []
            for t in sorted([p[1] for p in pins] + [q['k'][0][0] for q in routes]):
                if not beats or t - beats[-1] >= 12: beats.append(t)
            beats = beats or [0]; beats[0] = 0
            for j, t in enumerate(beats):
                end = beats[j + 1] if j + 1 < len(beats) else 100; P = [s['pins'][i]['ll'] for i, x in pins if t - .01 <= x < end]
                for q in routes:
                    if q['k'][0][0] < end and q['k'][-1][0] > t:
                        L, f = q['ll'], lambda x: interp(q['k'], x); a0, a1 = f(max(t, q['k'][0][0])), f(min(end, q['k'][-1][0])); P += [L[int(round((a0 + (a1 - a0) * z / 6) * (len(L) - 1)))] for z in range(7)]
                if P: keys.append([round(t, 1)] + frame(P, mn, 1.35))
            whole = [s['pins'][i]['ll'] for i, _ in pins] + [p for q in routes for p in q['ll'][::6]]
            if keys and keys[-1][0] < 84 and whole: keys.append([90.0] + frame(whole, mn, 1.2))
            if not keys: keys = [[0, *frame(whole or [[20, 35]], 12)]]
        names = [n for n in (s.get('labels') or []) if isinstance(ep.get('labels'), dict) and n in ep['labels']]; lab = []
        for n in names:
            L = ep['labels'][n]; p = (s.get('labpos') or {}).get(n); lab.append(['L', n, *(p[:2] if isinstance(p, list) else L[1:3]), L[3], *(L[4:5])])
        if not ep.get('labels'):                                # 한국사: 나라 이름을 영토의 가운데에
            for n, f in (s.get('regions') or {}).items():
                R = max((r for p in decode(ep['geo']['regions'][n], ep['geo'].get('scale', .01)) for r in p[:1]), key=lambda r: abs(area(r)))
                lab.append(['F', f, *[round(v, 2) for v in inside(R)], 14, n])
        rd = round(spoken, 2) if spoken else dur[si] if si < len(dur) and dur[si] else r.get('dur') or ep['reveal'].get('DUR') or 36
        scenes.append({'dur': rd, 'pins': pins, 'routes': routes, 'terr': {'base': base, 'ev': ev}, 'cam': keys, 'lab': lab})
    nar = {k: v for k, v in (ep['audio'].get('narration') or {}).items() if all((ROOT / 'episodes' / key / v.replace('{nn}', f'{i + 1:02d}')).resolve().is_file() and (ROOT / 'episodes' / key / v.replace('{nn}', f'{i + 1:02d}')).resolve().stat().st_size for i in range(len(ep['scenes'])))}   # 0바이트 자리표시는 부르지 않는다
    src = hashlib.md5((ROOT / f'episodes/{key}/episode.json').read_bytes()).hexdigest()[:12]   # 핀과 글은 원본에서 바로 읽으므로, 원본이 바뀌면 주소도 바뀌어야 옛 좌표가 남지 않는다
    out = {'_': 'scripts/build_webgl_maps.py 가 만든 파일. 손으로 고치지 않는다. 글과 사실의 원본은 episode 하나뿐이다.', 'v': 1, 'key': key, 'slug': ep['slug'],
           'episode': f'{A}episodes/{key}/episode.json?v={src}', 'src': src, 'color': color, 'box': W['box'],
           'relief': ([REL_BAKE(key), W['box']] if 'bake' in W else [A + W['relief'][0], W['relief'][1]]), 'world': WORLD_RELIEF,
           'audio': {k: f'{A}episodes/{key}/{v}' for k, v in nar.items()}, 'scenes': scenes}
    return out, warn


def REL_BAKE(key): return f'{key}.relief.webp'


def interp(k, t):
    if t <= k[0][0]: return k[0][1]
    for a, b in zip(k, k[1:]):
        if t <= b[0]: return a[1] + (b[1] - a[1]) * (t - a[0]) / ((b[0] - a[0]) or 1)
    return k[-1][1]


def area(r): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) / 2


def inside(r):
    """영토 안에서 가장자리와 먼 자리(거친 격자)"""
    xs, ys = [p[0] for p in r], [p[1] for p in r]; best = (-1, r[0]); e = list(zip(r, r[1:] + r[:1]))[::max(1, len(r) // 120)]
    for i in range(1, 16):
        for j in range(1, 16):
            x, y = min(xs) + (max(xs) - min(xs)) * i / 16, min(ys) + (max(ys) - min(ys)) * j / 16; n = 0
            for a, b in zip(r, r[1:] + r[:1]):
                if (a[1] > y) != (b[1] > y) and x < a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]): n += 1
            if n % 2:
                d = min(gap((x, y), a) for a, _ in e)
                if d > best[0]: best = (d, (x, y))
    return best[1]


def text(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n'


def bake_relief(key):
    from PIL import Image
    src, b = WORKS[key]['bake']; box = WORKS[key]['box']; im = Image.open(ROOT / src).convert('L'); w, h = im.size
    c = [(box[0] - b[0]) / (b[2] - b[0]) * w, (b[3] - box[3]) / (b[3] - b[1]) * h, (box[2] - b[0]) / (b[2] - b[0]) * w, (b[3] - box[1]) / (b[3] - b[1]) * h]
    im = im.crop([round(v) for v in c]); k = min(1, W_RELIEF_MAX / im.size[0]); im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
    im.save(OUT / REL_BAKE(key), 'WEBP', quality=66, method=6); return im.size


def bake_world():
    """높이(sqrt 부호, 4096×2048)와 수심(2048×1024). 2k 높이에 4k 법선의 잔기울기를 더해 산줄기를 또렷하게 한다. 원본: 저장소의 usannote-earth-*.js (NOAA ETOPO1, Natural Earth, 퍼블릭 도메인)"""
    import numpy as np
    from PIL import Image
    def grab(k):
        s = (ROOT / f'assets/discovery-3d-embed/usannote-earth-{k}.js').read_text('utf-8')
        return {m.group(1): np.asarray(Image.open(io.BytesIO(base64.b64decode(m.group(2)))).convert('L')).astype(np.float32) for m in re.finditer(r'(\w+):"data:image/webp;base64,([A-Za-z0-9+/=]+)"', s)}
    a, b = grab('2k'), grab('4k'); H, WW = 2048, 4096
    h = np.clip((a['elev'] / 255) ** 2 * 7000 - 75, 0, None); h = np.asarray(Image.fromarray(h).resize((WW, H), Image.BICUBIC)).clip(0)
    nx, ny = -(b['nx'] - 128) / 127, (b['ny'] - 128) / 127
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; m = slice(400, 1300)
    kx, ky = (float((g[m] * n[m]).sum() / (n[m] ** 2).sum()) for g, n in ((gx, nx), (gy, ny)))
    fx, fy = np.meshgrid(np.fft.fftfreq(WW) * 2 * np.pi, np.fft.fftfreq(H) * 2 * np.pi); ix, iy = 1j * np.sin(fx), 1j * np.sin(fy); den = np.abs(ix) ** 2 + np.abs(iy) ** 2; den[0, 0] = 1
    F = (np.conj(ix) * np.fft.fft2(nx * kx) + np.conj(iy) * np.fft.fft2(ny * ky)) / np.maximum(den, 1e-3)
    q = np.hypot(fx, fy); hi = 1 - np.exp(-(q / .55) ** 2); hi *= np.exp(-(q / 2.3) ** 4)          # 큰 모양은 2k 높이에서, 잔결만 4k 법선에서
    d = np.real(np.fft.ifft2(F * hi)) * np.clip(h / 250, 0, 1); out = np.clip(h + np.clip(d, -900, 900), 0, 7000)
    print('기울기 배율 %.0f %.0f · 더한 잔결 평균 %.0f m' % (kx, ky, float(np.abs(d)[h > 800].mean())))
    Image.fromarray((np.sqrt(out / 7000) * 255 + .5).astype(np.uint8)).save(OUT / 'world.height.webp', 'WEBP', quality=86, method=6)
    Image.fromarray(a['depth'].astype(np.uint8)).save(OUT / 'world.depth.webp', 'WEBP', quality=70, method=6)


def main(v):
    OUT.mkdir(parents=True, exist_ok=True)
    if '--world' in v: bake_world(); return 0
    if '--check' in v:
        bad = 0
        for f in sorted(OUT.glob('*.json')):
            same = f.stem in WORKS and f.read_text('utf-8') == text(build(f.stem)[0]); bad += not same; print('같음' if same else '🔴 다름: 다시 만드세요', f.stem)
        return 1 if bad else 0
    for key in v:
        o, warn = build(key); (OUT / f'{key}.json').write_text(text(o), 'utf-8')
        size = bake_relief(key) if 'bake' in WORKS[key] else None; n = sum(len(s['routes']) for s in o['scenes'])
        print(key, f'장면 {len(o["scenes"])} · 길 {n} · 이동체가 있는 길 {sum(any(r["u"]) for s in o["scenes"] for r in s["routes"])} · {(OUT / f"{key}.json").stat().st_size // 1024} KB', size or '')
        for w in warn: print('  🟡', w)
    return 0


if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
