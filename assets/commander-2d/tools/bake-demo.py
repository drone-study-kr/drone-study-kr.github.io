# 갤러리의 지도 시연 자료를 굽는다: python3 assets/commander-2d/tools/bake-demo.py <land-50m.json> <10편 JSON 폴더>
# 해안선: Natural Earth 1:50m(퍼블릭 도메인, npm world-atlas). 길: feat/history-10-specs 의 경로를 그대로 쓴다
import json, sys, os, math
topo, spec = json.load(open(sys.argv[1])), sys.argv[2]; here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..', '..')
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']; arcs = []
for a in topo['arcs']:
    x = y = 0; o = []
    for p in a: x += p[0]; y += p[1]; o.append((x * sx + tx, y * sy + ty))
    arcs.append(o)
def ring(ix):
    o = []
    for i in ix: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a[1:] if o else a
    return o
rings = []
for g in topo['objects']['land']['geometries']:
    for poly in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]): rings += [ring(r) for r in poly]
def clip(P, b):
    for ax, lim, sgn in ((0, b[0], 1), (0, b[2], -1), (1, b[1], 1), (1, b[3], -1)):
        o = []
        for i in range(len(P)):
            p, q = P[i - 1], P[i]; ip, iq = (p[ax] - lim) * sgn >= 0, (q[ax] - lim) * sgn >= 0
            if ip != iq: t = (lim - p[ax]) / (q[ax] - p[ax]); o.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
            if iq: o.append(q)
        P = o
        if not P: break
    return P
def thin(P, e):
    if len(P) < 5: return P
    keep = {0, len(P) - 1}; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop(); (x0, y0), (x1, y1) = P[a], P[b]; L = math.hypot(x1 - x0, y1 - y0); m = 0; k = -1
        for i in range(a + 1, b):
            x, y = P[i]; d = abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / L if L else math.hypot(x - x0, y - y0)
            if d > m: m, k = d, i
        if m > e: keep.add(k); st += [(a, k), (k, b)]
    return [P[i] for i in sorted(keep)]
def area(P): return abs(sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(len(P)))) / 2
mon = {i['m']: i['ll'] for w in ('roman-empire', 'history', 'ww2') for i in json.load(open(f'{root}/assets/monuments/data/{w}-map.json'))['items']}
DEMO = [dict(id='hannibal', box=[-7, 33.5, 20, 47.5], pad=24, eps=.05, last=8, who={'ham': 'hannibal', 'has': 'hasdrubal', 'sci': 'scipio', 'con': 'flaminius'}, only={'con': [4]}, stand=[], pins=[('war-elephant', 'rhone'), ('carthage-cothon', [10.326, 36.843]), ('jupiter-temple', mon['jupiter-temple'])]),
        dict(id='imjin', box=[123.6, 32.9, 131.6, 43.2], pad=13, eps=.018, last=8, who={'yi': 'yisunsin', 'konishi': 'konishi', 'kato': 'kato', 'won': 'wongyun', 'allied': 'chenlin'}, only={}, stand=[('sinrip', 'tangeumdae', 2), ('gwonyul', 'haengju', 4)], pins=[('sungnyemun', mon['sungnyemun']), ('cheomseongdae', [129.219, 35.835]), ('turtle-ship', 'yeosu'), ('wajo', 'ulsan'), ('dabotap', [129.332, 35.790]), ('seokgatap', [129.332, 35.790])]),
        dict(id='napoleon', box=[-11, 29.5, 40, 58.5], pad=34, eps=.09, last=9, who={'nap': 'napoleon', 'nel': 'nelson', 'well': 'wellington', 'pru': 'blucher'}, only={}, stand=[], pins=[('vendome-column', [2.329, 48.868]), ('brandenburg', mon['brandenburg']), ('spasskaya', mon['spasskaya']), ('rosetta-stone', [30.42, 31.40]), ('hms-victory', 'trafalgar')])]
out = []
for D in DEMO:
    S = json.load(open(f"{spec}/{D['id']}.json")); b = D['box']; q = D['pad']; pad = [b[0] - q, max(-70, b[1] - q), b[2] + q, min(80, b[3] + q * .8)]; land = []
    for r in rings:
        c = clip(r, pad); e = D['eps'] if len(clip(r, [b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1])) > 3 else D['eps'] * 2.5   # 시연 범위 밖은 성기게
        if len(c) < 4 or area(c) < (e * 2.2) ** 2: continue
        t = thin(c, e)
        if len(t) > 3: land.append([round(v, 2) for p in t for v in p])
    sc = [s for s in S['scenes'] if s['no'] <= D['last']]; ll = lambda q: S['places'][q]['ll'] if isinstance(q, str) else q; seg = []
    for s in sc:
        for r in s['routes']:
            u = D['who'].get(r['unit'])
            if u and (r['unit'] not in D['only'] or s['no'] in D['only'][r['unit']]): seg.append([u, s['no'] - 1, r['t'][0], r['t'][1], 1 if r['mode'] in ('sea', 'strait') else 0, [round(v, 3) for p in r['path'] for v in p], S['factions'][S['units'][r['unit']]['faction']]['color']])
    col = {}
    for u, k, n in D['stand']: seg.append([u, n - 1, 0, 100, 0, [*ll(k), *ll(k)], S['factions']['jos']['color']])
    out.append(dict(id=D['id'], box=b, land=land, scenes=[[s['years'][0], [s['title'][l] for l in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN')]] for s in sc], seg=seg, pins=[[i, *[round(v, 3) for v in ll(q)]] for i, q in D['pins']]))
    print(D['id'], '해안선 점', sum(len(x) // 2 for x in land), '길', len(seg))
open(os.path.join(here, '..', 'demo-map.js'), 'w').write('/* 우산노트 · commander-2d 갤러리의 지도 시연 자료. tools/bake-demo.py 가 만든다. 해안선: Natural Earth 1:50m(퍼블릭 도메인) */\nwindow.C2D_DEMO=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
