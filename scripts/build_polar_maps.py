#!/usr/bin/env python3
"""극지방 탐험 시리즈 7편의 자료를 만든다. 손으로 고치는 원고는 assets/usan-world/polar/source/<편>.json 과 refs.json 뿐이다.

  python3 scripts/build_polar_maps.py            모두 다시 만든다
  python3 scripts/build_polar_maps.py --check    만들어 둔 것이 원고와 같은지 본다(다르면 1로 끝난다)

원고의 칸  pins [{id, at 나타나는 시각(장면의 %), d 날짜, ll [경도, 위도], c 확실한 정도, ref 출처, name·place·note 5개국어, oe 0 이면 One Earth 에 싣지 않음}]
           routes [{c main·other·est 추정·disp 논쟁, t [시작, 끝], u 이동체(null 은 촉만), ll 지나는 점, label 5개국어, arc 위도를 따라 도는 고리}]   ice [경도, 위도, 반지름] 바다 얼음(모식)   whole 0 이면 끝에 전체를 다시 보이지 않음   view all 이면 처음부터 전체를 한 구도로
확실한 정도  exact 기록·측량으로 확인된 자리 · approx 대표 자리나 반올림한 값 · inferred [추정] · disputed [논쟁]
나오는 것  polar/<편>.json(시각표) · <편>.episode.json(글, usannote-episode/3 과 같은 칸) · series.json · one-earth/data/polar.json(핀) · docs/polar/FACTS.md(좌표와 출처 표)
길은 극점을 가운데에 둔 평면에서 부드럽게 잇는다. 경도·위도 값 그대로 이으면 극점 가까이에서 휘기 때문이다"""
import hashlib, json, math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_webgl_maps import Land, WORLD_RELIEF, interp   # 11편의 변환기를 그대로 쓴다

ROOT = Path(__file__).resolve().parent.parent; DIR = ROOT / 'assets/usan-world/polar'; SRC = DIR / 'source'
LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; KEYS = ['gjoa', 'franklin', 'fram', 'peary', 'race', 'endurance', 'korea']
RAD = math.pi / 180; COLOR = '#46858C'
BADGE = {'inferred': ['추정', 'est.', '推定', '推定', '推定'], 'disputed': ['논쟁', 'disputed', '論争', '爭議', '争议']}
SURE = {'exact': ['확인된 자리', 'Confirmed position', '確認された位置', '已確認的位置', '已确认的位置'], 'approx': ['대표 자리 · 반올림한 값', 'Representative or rounded position', '代表位置・丸めた値', '代表位置或約略值', '代表位置或约略值'],
        'inferred': ['추정한 자리', 'Estimated position', '推定した位置', '推定位置', '推定位置'], 'disputed': ['논쟁 중인 기록', 'Disputed record', '論争のある記録', '有爭議的紀錄', '有争议的记录']}
LINE = {'main': ('#d6b674', ['기록으로 확인된 길', 'Route on record', '記録で確かめた道', '有紀錄的路線', '有记录的路线']), 'other': ('#7fcfc0', ['스콧의 길', 'Scott’s route', 'スコットの道', '史考特的路線', '斯科特的路线']),
        'est': ('#8fb3e0', ['추정한 길', 'Estimated route', '推定した道', '推定路線', '推定路线']), 'disp': ('#e58d8d', ['논쟁 중인 길', 'Disputed route', '論争のある道', '有爭議的路線', '有争议的路线'])}
WHAT = {'sloop': 'sea', 'bark': 'sea', 'bark2': 'sea', 'held': 'sea', 'held2': 'sea', 'boats': 'sea', 'boat': 'sea', 'tug': 'sea', 'breaker': 'sea', 'dogs': 'ice', 'haul': 'ice', 'ponies': 'ice', 'trek': 'ice', 'trek2': 'ice', 'trek3': 'ice', None: None}
# One Earth 의 나라 칸. 해안에서 45km 안은 가까운 나라, 그 밖의 바다는 XZ(one-earth/SCHEMA.md). 남극 대륙과 빙붕은 AQ
XZ = set('frozen dec93 feb94 leave farthest framnorth bartlett jesup lastseen beset-e south-e august abandon wreck-e patience launch freed hansson'.split())
CC = {'vardo': 'NO', 'skjervoy': 'NO', 'godhavn': 'GL', 'dalrymple': 'GL', 'whalefish': 'GL', 'etah': 'GL', 'eagle': 'US', 'nome': 'US', 'chelyuskin': 'RU', 'hut': 'RU', 'flora': 'RU', 'grytviken': 'GS', 'haakon': 'GS', 'stromness-e': 'GS'}
NOOE = set('death-f back bartlett2 ring colreturn start-am return-am sejong2 jangbogo2 southpole rescue sink-e'.split())
MON = 'January February March April May June July August September October November December'.split()


# ───────── 날짜와 수 ─────────
def one(d, n):
    p = [int(x) for x in d.split('-')]
    if n == 1: return [str(p[0]), f'{MON[p[1] - 1] if len(p) > 1 else ""} {p[0]}', f'{p[-1]} {MON[p[1] - 1] if len(p) > 1 else ""} {p[0]}'][len(p) - 1]
    return f'{p[0]}年' + (f'{p[1]}月' if len(p) > 1 else '') + (f'{p[2]}日' if len(p) > 2 else '') if n else ' '.join(f'{v}{u}' for v, u in zip(p, '년월일'))


def when(d, n):
    a = d.split('/')
    if len(a) == 1: return one(d, n)
    if a[0][:4] == a[1][:4]: m = [int(x.split('-')[1]) for x in a]; return [f'{a[0][:4]}년 {m[0]}~{m[1]}월', f'{MON[m[0] - 1]}–{MON[m[1] - 1]} {a[0][:4]}', *[f'{a[0][:4]}年{m[0]}{z}{m[1]}月' for z in ('～', '至', '至')]][n]
    return one(a[0], n) + ['~', '–', '～', '至', '至'][n] + one(a[1], n)


def far(a, b): p, q = vec(a), vec(b); return 2 * math.asin(min(1, math.dist(p, q) / 2)) / RAD
def vec(p): c = math.cos(p[1] * RAD); return (c * math.sin(p[0] * RAD), math.sin(p[1] * RAD), c * math.cos(p[0] * RAD))


# ───────── 길 ─────────
def flat(p, s): r = 90 - s * p[1]; return (r * math.sin(p[0] * RAD), r * math.cos(p[0] * RAD))
def back(q, s): return (math.atan2(q[0], q[1]) / RAD, s * (90 - math.hypot(*q)))


def curve(P, s):
    """주어진 점을 모두 지나는 부드러운 길(구심 캣멀롬), 극점을 가운데에 둔 평면에서"""
    F = [flat(p, s) for p in P]
    if len(F) < 3: return [[F[0][j] + (F[-1][j] - F[0][j]) * i / 40 for j in (0, 1)] for i in range(41)]
    Q = [[2 * F[0][j] - F[1][j] for j in (0, 1)]] + F + [[2 * F[-1][j] - F[-2][j] for j in (0, 1)]]; o = []
    for i in range(1, len(Q) - 2):
        p = Q[i - 1:i + 3]; t = [0]
        for a, b in zip(p, p[1:]): t.append(t[-1] + max(1e-4, math.sqrt(math.dist(a, b))))
        for k in range(24):
            x = t[1] + (t[2] - t[1]) * k / 24; L = lambda a, b, ta, tb: [(a[j] * (tb - x) + b[j] * (x - ta)) / (tb - ta) for j in (0, 1)]
            a1, a2, a3 = L(p[0], p[1], t[0], t[1]), L(p[1], p[2], t[1], t[2]), L(p[2], p[3], t[2], t[3]); o.append(L(L(a1, a2, t[0], t[2]), L(a2, a3, t[1], t[3]), t[1], t[2]))
    return o + [F[-1]]


def path(r, s):
    P = r['ll']
    if r.get('arc'): a, b = P[0][0], P[-1][0]; return [[round(a + (b - a) * i / 96, 3), r['arc']] for i in range(97)]
    F = curve(P, s); c = [0]
    for a, b in zip(F, F[1:]): c.append(c[-1] + math.dist(a, b))
    n, o, k = max(18, min(120, int(c[-1] / .2) + 14)), [], 1
    for i in range(n):
        x = c[-1] * i / (n - 1)
        while k < len(c) - 1 and c[k] < x: k += 1
        f = (x - c[k - 1]) / ((c[k] - c[k - 1]) or 1); q = [F[k - 1][j] + (F[k][j] - F[k - 1][j]) * max(0, min(1, f)) for j in (0, 1)]; o.append(list(back(q, s)))
    o[0], o[-1] = list(P[0]), list(P[-1])
    for i in (range(1, n)): o[i][0] += 360 * round((o[i - 1][0] - o[i][0]) / 360)     # 날짜변경선을 넘어도 이어지게
    for i, j in ((0, 1), (-1, -2)):
        if abs(o[i][1]) > 89.9: o[i][0] = o[j][0]
    return [[round(x, 3), round(y, 4)] for x, y in o]


# ───────── 카메라 ─────────
def window(pts, up, least, pad):
    """점들을 담는 창 [경도, 위도, 가로 반폭, 세로 반폭](지표의 도). 위쪽은 up 경도의 반대쪽(webgl-map-core.js 의 frameAt 과 같다)"""
    V = [vec(p) for p in pts]; C = [sum(v[j] for v in V) for j in range(3)]; m = up * RAD; F = (-math.sin(m), 0, -math.cos(m)); dot = lambda a, b: sum(x * y for x, y in zip(a, b)); unit = lambda a: [x / (math.hypot(*a) or 1) for x in a]
    for _ in range(3):
        U = unit(C); N = unit([F[j] - dot(F, U) * U[j] for j in range(3)]); E = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]]
        A = [(math.atan2(dot(v, E), dot(v, U)) / RAD, math.atan2(dot(v, N), dot(v, U)) / RAD) for v in V]; x0, x1, y0, y1 = min(a[0] for a in A), max(a[0] for a in A), min(a[1] for a in A), max(a[1] for a in A)
        C = [U[j] + math.tan((x0 + x1) / 2 * RAD) * E[j] + math.tan((y0 + y1) / 2 * RAD) * N[j] for j in range(3)]
    U = unit(C); return [round(math.atan2(U[0], U[2]) / RAD, 3), round(math.asin(max(-1, min(1, U[1]))) / RAD, 3), round(max((x1 - x0) / 2 * pad, least), 2), round(max((y1 - y0) / 2 * pad, least * .8), 2)]


def camera(s, R, up, least):
    whole = [p['ll'] for p in s['pins']] + [q for L in R for q in L[::6]]
    if s.get('view') == 'all': return [[0] + window(whole, up, least, 1.3)]
    beats = []
    for t in sorted([p['at'] for p in s['pins']] + [r['t'][0] for r in s['routes']]):
        if not beats or t - beats[-1] >= 11.2: beats.append(t)
    beats[0] = 0; keys = []
    for j, t in enumerate(beats):
        end = beats[j + 1] if j + 1 < len(beats) else 100; P = [p['ll'] for p in s['pins'] if t - .01 <= p['at'] < end]
        for r, L in zip(s['routes'], R):
            a, b = r['t']
            if a < end and b > t: f0, f1 = (max(0, min(1, (x - a) / (b - a))) for x in (t, end)); P += [L[round((f0 + (f1 - f0) * z / 8) * (len(L) - 1))] for z in range(9)]
        if P: keys.append([round(t, 1)] + window(P, up, least, 1.34))
    if keys[-1][0] < 80 and s.get('whole', 1): keys.append([90.0] + window(whole, up, least, 1.16))
    return keys


# ───────── 한 편 ─────────
def tag(t, c, n): return t[n] + (f' [{BADGE[c][n]}]' if c in BADGE else '')


def build(key, refs):
    raw = (SRC / f'{key}.json').read_bytes(); D = json.loads(raw); s_ = D['pole']; land = Land({'geo': json.loads((DIR / f'geo-{"arctic" if s_ > 0 else "antarctic"}.json').read_text('utf-8'))}); warn, scenes, eps, rev = [], [], [], []; pins = {p['id']: p for s in D['scenes'] for p in s['pins']}
    tr = {l: {'labels': {k: v[0][n] for k, v in D['places'].items()}, 'sealabs': [v[0][n] for v in D['seas']], 'fa': {k: v[1][n] for k, v in LINE.items()}, 'arrowLabels': {}, 'scenes': []} for n, l in enumerate(LANG)}
    dist = f'{round(far(pins["sejong"]["ll"], pins["jangbogo"]["ll"]) * 111.195 / 100) * 100:,}' if key == 'korea' else ''
    for s in D['scenes']:                                   # 마지막 글을 읽을 시간을 남긴다: 원고의 0~100 을 장면의 0~86% 에 놓는다
        for p in s['pins']: p['at'] = round(p['at'] * .86, 1)
        for q in s['routes']: q['t'] = [round(t * .86, 1) for t in q['t']]
        for q in s.get('steps', []): q[0] = round(q[0] * .86, 1)
    for si, s in enumerate(D['scenes']):
        up = s.get('up', D['up']); R = [path(r, s_) for r in s['routes']]; routes, arrows = [], []
        for i, (r, L) in enumerate(zip(s['routes'], R)):
            at = WHAT[r['u']]; on = [land.at(*p) for p in L]; c = {'est': 'inferred', 'disp': 'disputed'}.get(r['c'])
            if at == 'sea' and any(on): warn.append(f'{si + 1}장면 길 {i}: 배가 땅에 닿는 점 {[tuple(p) for p, q in zip(L, on) if q][:6]} ({sum(on)}/{len(on)})')
            lab = [tag(r['label'], c, n) for n in range(5)] if r.get('label') else None; arrows.append({'color': r['c'], 'label': lab[0] if lab else '', 'sea': at == 'sea'})
            if lab:
                for n, l in enumerate(LANG): tr[l]['arrowLabels'][lab[0]] = lab[n]
            routes.append({'i': i, 'c': r['c'], 'll': L, 'k': [[r['t'][0], 0], [r['t'][1], 1]], 'u': [None, r['u']] if at == 'sea' else [r['u'], None], 'sea': round(1 - sum(on) / len(on), 2)})
        P = sorted([[j, p['at']] for j, p in enumerate(s['pins'])], key=lambda p: p[1]); note = lambda p, n: p['note'][n].replace('@DIST@', dist)
        pin = lambda p, n: {'name': tag(p['name'], p['c'], n), 'short': tag(p['name'], p['c'], n), 'yearTxt': when(p['d'], n), 'place': p['place'][n], 'exam': note(p, n)}
        y = lambda n: when(str(s['year']), n)
        eps.append({'no': si + 1, 'year': str(s['year'])[-4:], 'tagYear': y(0), 'title': s['title'][0], 'labels': s['lab'], 'pins': [{'id': p['id'], 'n': j + 1, 'color': 'disp' if p['c'] == 'disputed' else 'est' if p['c'] == 'inferred' else 'main', 'certainty': p['c'], 'll': p['ll'], 'year': p['d'][:4], 'ref': p['ref'], **pin(p, 0)} for j, p in enumerate(s['pins'])], 'arrows': arrows})
        for n, l in enumerate(LANG): tr[l]['scenes'].append({'title': s['title'][n], 'tagYear': y(n), 'pins': [pin(p, n) for p in s['pins']]})
        st = [[p['at'], [when(p['d'], n) for n in range(5)], [note(p, n) for n in range(5)]] for p in s['pins']] + [[t, None, x] for t, _, x in s.get('steps', [])]; st.sort(key=lambda x: x[0])
        if st[0][0] > 3 and R: st[0][0] = 3 if st[0][0] < 9 else st[0][0]
        rev.append({'dur': s.get('dur', 18 + 13 * len(st)), 'steps': st})
        sc = {'dur': rev[-1]['dur'], 'pins': P, 'routes': routes, 'terr': {'base': {}, 'ev': []}, 'cam': camera(s, R, up, s.get('least', D.get('least', 1.7))), 'lab': [['L', k, *D['places'][k][1:]] for k in s['lab']], 'up': up}
        if 'ice' in s: sc['ice'] = s['ice']
        scenes.append(sc)
    used = sorted({r for p in pins.values() for r in p['ref']})
    ep = {'_': 'scripts/build_polar_maps.py 가 만든 파일. 고칠 곳은 source/ 하나뿐이다', 'schema': 'usannote-episode/3', 'slug': f'polar-{key}', 'key': key, 'title': dict(zip(LANG, D['title'])), 'docTitle': dict(zip(LANG, D['title'])), 'years': D['years'], 'factions': {k: {'name': v[1][0], 'color': v[0]} for k, v in LINE.items()},
          'audio': {'narration': {}}, 'labels': {k: [v[0][0], *v[1:]] for k, v in D['places'].items()}, 'seas': [{'name': v[0][0], 'll': v[1:3], 'size': v[3]} for v in D['seas']], 'scenes': eps, 'reveal': {'type': 'steps', 'scenes': rev}, 'i18n': {l: tr[l] for l in LANG}, 'refs': {r: refs[r] for r in used}, 'certainty': {k: dict(zip(LANG, v)) for k, v in SURE.items()}}
    pk = {'_': ep['_'], 'v': 1, 'key': key, 'slug': ep['slug'], 'episode': f'{key}.episode.json', 'geo': f'geo-{"arctic" if s_ > 0 else "antarctic"}.json', 'height': 'height.webp', 'src': hashlib.md5(raw).hexdigest()[:12], 'color': COLOR, 'box': D['box'], 'relief': ['flat.webp', [0, 0, .01, .01]], 'world': WORLD_RELIEF, 'polar': {'pole': s_, 'up': D['up'], 'lh': D['lh']}, 'audio': {}, 'scenes': scenes}
    return D, pk, ep, warn


# ───────── One Earth 핀과 고증 표 ─────────
def earth(all_, refs):
    out = []
    for D, _, ep, _ in all_:
        for si, s in enumerate(D['scenes']):
            for p in s['pins']:
                lo, la = p['ll']
                if p['id'] in NOOE or not (la >= 60 or la <= -54): continue
                cc = 'XZ' if p['id'] in XZ else CC.get(p['id'], 'AQ' if la < -60 else 'CA'); dis = p['c'] == 'disputed'
                out.append({'id': f'polar-{p["id"]}', 'lat': round(la, 4), 'lon': round((lo + 180) % 360 - 180, 4), 'country': cc, 'category': 'science' if D['key'] == 'korea' and p['id'] != 'inexpressible' else 'exploration', 'year': int(p['d'][:4]), 'source': refs[p['ref'][0]][1], 'certainty': 'inferred' if dis else p['c'],
                            't': [p['name'][n] + (f' [{BADGE["disputed"][n]}]' if dis else '') for n in range(5)], 'y': [when(p['d'], n) for n in range(5)], 'p': p['place'], 'd': p['note'], 'h': f'assets/usan-world/polar/index.html?map={D["key"]}&scene={si + 1}', 'new': 1})
    out.sort(key=lambda i: (i['lat'] < 0, i['year'], i['id'])); return {'_': 'scripts/build_polar_maps.py 가 assets/usan-world/polar/source/ 에서 만든다. 손으로 고치지 않는다. 합치는 법은 docs/polar/SPEC.md', 'schema': 'usannote.place/1', 'items': out}


def facts(all_, refs):
    o = ['# 좌표와 출처', '', '`scripts/build_polar_maps.py`가 원고에서 만든 표다. 손으로 고치지 않는다.', '', '**확인**은 기록이나 측량으로 확인된 자리, **대표**는 반올림했거나 넓은 곳을 대신하는 자리, **[추정]**은 계산하거나 짐작한 자리, **[논쟁]**은 사실 여부를 두고 의견이 갈리는 기록이다.', '']; K = {'exact': '확인', 'approx': '대표', 'inferred': '**[추정]**', 'disputed': '**[논쟁]**'}; used = []
    for D, _, _, _ in all_:
        o += [f'## {D["no"]}. {D["title"][0]} ({D["years"].replace("–", "~")})', '', '| 장면 | 핀 | 때 | 위도 | 경도 | 구분 | 출처 |', '|---|---|---|---|---|---|---|']
        for si, s in enumerate(D['scenes']):
            for p in s['pins']:
                used += p['ref']; lo, la = p['ll']; o.append(f'| {si + 1} | {p["name"][0]} | {when(p["d"], 0)} | {abs(la):.3f}°{"N" if la > 0 else "S"} | {abs(lo):.3f}°{"E" if lo > 0 else "W"} | {K[p["c"]]} | {", ".join(f"[{r}]" for r in p["ref"])} |')
        est = [f'{si + 1}장면 {r["label"][0] if r.get("label") else "이름 없는 길"}' for si, s in enumerate(D['scenes']) for r in s['routes'] if r['c'] in ('est', 'disp')]
        o += ['', '추정하거나 논쟁 중인 길: ' + ', '.join(est) + '.', ''] if est else ['']
    o += ['## 출처', ''] + [f'[{r}]: {refs[r][1]}\n- `{r}` [{refs[r][0]}]({refs[r][1]})' for r in dict.fromkeys(used)]; return '\n'.join(o) + '\n'


def main(check):
    refs = {k: v for k, v in json.loads((SRC / 'refs.json').read_text('utf-8')).items() if k != '_'}; J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n'; files, all_ = {}, []
    for k in KEYS:
        b = build(k, refs); all_.append(b); files[DIR / f'{k}.json'] = J(b[1]); files[DIR / f'{k}.episode.json'] = J(b[2])
        if not check: print(k, f'장면 {len(b[1]["scenes"])} · 핀 {sum(len(s["pins"]) for s in b[1]["scenes"])} · 길 {sum(len(s["routes"]) for s in b[1]["scenes"])}'); [print('  🟡', w) for w in b[3]]
    files[DIR / 'series.json'] = J({'title': ['극지방 탐험: 북극과 남극의 경주', 'Polar Exploration: Races to the Arctic and Antarctic', '極地探検：北極と南極への競争', '極地探險：北極與南極的競賽', '极地探险：北极与南极的竞赛'], 'works': [{'key': b[0]['key'], 'no': b[0]['no'], 'pole': b[0]['pole'], 'title': b[0]['title'], 'years': b[0]['years']} for b in all_]})
    E = earth(all_, refs); files[ROOT / 'one-earth/data/polar.json'] = json.dumps(E, ensure_ascii=False, indent=1) + '\n'; files[ROOT / 'docs/polar/FACTS.md'] = facts(all_, refs); bad = 0
    for f, t in files.items():
        if check:
            if not f.is_file() or f.read_text('utf-8') != t: bad += 1; print('🔴 다름: 다시 만드세요', f.relative_to(ROOT))
        else: f.parent.mkdir(parents=True, exist_ok=True); f.write_text(t, 'utf-8')
    if not check: print('One Earth 핀', len(E['items']), '북극', sum(i['lat'] > 0 for i in E['items']), '남극', sum(i['lat'] < 0 for i in E['items']))
    elif not bad: print('🟢 원고와 같음', len(files))
    return 1 if bad else 0


if __name__ == '__main__': sys.exit(main('--check' in sys.argv))
