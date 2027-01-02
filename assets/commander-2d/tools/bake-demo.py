# 갤러리의 지도 시연 자료를 굽는다: python3 assets/commander-2d/tools/bake-demo.py <land-50m.json> <10편 JSON 폴더>
# 해안선: Natural Earth 1:50m(퍼블릭 도메인, npm world-atlas). 길: feat/history-10-specs 의 경로를 그대로 쓴다
import json, sys, os, math, re, subprocess
spec = sys.argv[2]; here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..', '..')
def load(f):
    topo = json.load(open(f)); sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']; arcs = []
    for a in topo['arcs']:
        x = y = 0; o = []
        for p in a: x += p[0]; y += p[1]; o.append((x * sx + tx, y * sy + ty))
        arcs.append(o)
    def ring(ix):
        o = []
        for i in ix: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a[1:] if o else a
        return o
    return [ring(r) for g in topo['objects']['land']['geometries'] for poly in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]) for r in poly]
rings = load(sys.argv[1])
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
# 세계: 모든 시대의 핀(유적 자료의 좌표)과 땅의 장수(그 사람이 나오는 첫 장면의 핀 좌표). 해안선은 1:50m 을 성기게
js = subprocess.run(['node', '-e', "const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);for(const f of ['data.js'])vm.runInContext(fs.readFileSync(process.argv[1]+'/'+f,'utf8'),c);const D=c.C2D_DATA;console.log(JSON.stringify({c:D.commanders.map(x=>[x.id,x.n[0],x.n[1],x.works]),p:D.pins.filter(x=>x.ll).map(x=>[x.id,Object.values(x.ll)[0]])}))", os.path.join(here, '..')], capture_output=True, text=True, check=True).stdout; cat = json.loads(js); who = []
OLD = {w: json.load(open(f'{root}/episodes/{w}/episode.json')) for w in os.listdir(f'{root}/episodes') if os.path.exists(f'{root}/episodes/{w}/episode.json')}
def spot(ko, en, works):
    for w in works:
        if w in OLD:
            for s in OLD[w]['scenes']:
                for q in s.get('pins') or []:
                    if ko in (q.get('people') or '') and q.get('ll'): return q['ll']
        else:
            S = json.load(open(f'{spec}/{w}.json'))
            for s in S['scenes']:
                if re.search(r'\b' + re.escape(en) + r'\b', s['title']['en'] + ' ' + s['text']['en']) and s['pins']: return S['places'][s['pins'][-1]['place']]['ll']
for i, ko, en, works in cat['c']:
    q = spot(ko, en, works)
    if q: who.append([i, 0, 0, 100, 0, [round(v, 2) for v in q] * 2, '#b59455'])
land = []
for r in rings:
    u = [r[0]]                                                            # 날짜변경선을 넘는 땅은 이어 편 뒤 양쪽에서 자른다
    for x, y in r[1:]:
        while x - u[-1][0] > 180: x -= 360
        while x - u[-1][0] < -180: x += 360
        u.append((x, y))
    if max(y for _, y in u) < -60: continue
    for sh in (-360, 0, 360):
        c = clip([(x + sh, y) for x, y in u], [-180, -60, 180, 84]); t = thin(c, .1) if len(c) > 3 else []
        if len(t) > 3 and area(c) > .25: land.append([round(v, 2) for q in t for v in q])
out.append(dict(id='world', box=[-168, -54, 178, 74], land=land, scenes=[[None, ['모든 시대', 'All eras', 'すべての時代', '所有時代', '所有时代']]], seg=who, pins=[[i, round(l[0], 3), round(l[1], 3)] for i, l in cat['p']])); print('world 해안선 점', sum(len(x) // 2 for x in land), '장수', len(who), '핀', len(cat['p']))
# 편 색도 그림과 같은 톤으로
cols = sorted({g[6] for d in out for g in d['seg']}); T = dict(l.split(' → ') for l in subprocess.run(['node', os.path.join(here, 'tone.mjs'), *cols], capture_output=True, text=True, check=True).stdout.strip().split('\n'))
for d in out[:-1]:
    for g in d['seg']: g[6] = T[g[6]]
open(os.path.join(here, '..', 'demo-map.js'), 'w').write('/* 우산노트 · commander-2d 갤러리의 지도 시연 자료. tools/bake-demo.py 가 만든다. 해안선: Natural Earth 1:50m(퍼블릭 도메인) */\nwindow.C2D_DEMO=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
