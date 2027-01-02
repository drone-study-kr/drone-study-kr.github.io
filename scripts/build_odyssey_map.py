#!/usr/bin/env python3
"""오디세이아 항로 지도의 자료를 만든다. 손으로 고치는 원고는 assets/usan-world/odyssey/source/odyssey.json 과 refs.json 뿐이다.

  python3 scripts/build_odyssey_map.py            다시 만든다
  python3 scripts/build_odyssey_map.py --check    만들어 둔 것이 원고와 같은지 본다(다르면 1로 끝난다)

나오는 것  assets/usan-world/odyssey/odyssey.json(시각표) · odyssey.episode.json(글) · docs/odyssey/FACTS.md(좌표 · 학설 · 출처 표)
장면은 여덟이고, 아홉째는 여덟 장면의 길을 한 줄로 이은 '한눈에' 화면이다. 길은 주어진 점을 모두 지나는 부드러운 선(구심 캣멀롬)이다
배가 땅을 지나는지는 scripts/odyssey_sea_check.py 가 Natural Earth 1:10m 원본으로 잰다"""
import hashlib, json, math, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; DIR = ROOT / 'assets/usan-world/odyssey'; SRC = DIR / 'source'
LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; COLOR = '#46858C'     # 과학·기술·해양. 정식 색은 공개를 승인할 때 theme-map.json 에서 정한다
BADGE = ['추정', 'est.', '推定', '推定', '推定']
SURE = {'exact': ['확인된 자리', 'Confirmed site', '確認された場所', '已確認的地點', '已确认的地点'], 'approx': ['널리 받아들여지는 자리', 'Widely accepted site', '広く受け入れられている場所', '普遍接受的地點', '普遍接受的地点'],
        'inferred': ['추정한 자리', 'Conjectural site', '推定した場所', '推定地點', '推定地点']}
LINE = {'main': ('#d6b674', ['실제 지명을 잇는 길', 'Route between real places', '実在の地名を結ぶ道のり', '連接真實地名的路線', '连接真实地名的路线']), 'est': ('#8fb3e0', ['추정한 길', 'Conjectural route', '推定した道のり', '推定路線', '推定路线'])}
WORLD = ['../../discovery-3d-embed/relief-4k.webp', [-180, -60, 180, 84]]; LOCAL = ['../../3d-lite/relief/bible-local.41b98ead.webp', [-12, 10, 66, 52]]


def gap(a, b): return math.hypot((b[0] - a[0]) * math.cos(math.radians((a[1] + b[1]) / 2)), b[1] - a[1])


def curve(P):
    if len(P) < 3: Q = [P[0], *([[P[0][j] + (P[-1][j] - P[0][j]) * i / 24 for j in (0, 1)] for i in range(1, 24)]), P[-1]]
    else:
        E = [[2 * P[0][j] - P[1][j] for j in (0, 1)]] + P + [[2 * P[-1][j] - P[-2][j] for j in (0, 1)]]; Q = []
        for i in range(1, len(E) - 2):
            p = E[i - 1:i + 3]; t = [0]
            for a, b in zip(p, p[1:]): t.append(t[-1] + max(1e-4, math.sqrt(gap(a, b))))
            for s in range(24):
                x = t[1] + (t[2] - t[1]) * s / 24; L = lambda a, b, ta, tb: [(a[j] * (tb - x) + b[j] * (x - ta)) / (tb - ta) for j in (0, 1)]
                a1, a2, a3 = L(p[0], p[1], t[0], t[1]), L(p[1], p[2], t[1], t[2]), L(p[2], p[3], t[2], t[3]); Q.append(L(L(a1, a2, t[0], t[2]), L(a2, a3, t[1], t[3]), t[1], t[2]))
        Q.append(list(P[-1]))
    return Q


def even(Q, step):
    c = [0]
    for a, b in zip(Q, Q[1:]): c.append(c[-1] + gap(a, b))
    n, o, k = max(24, min(900, int(c[-1] / step) + 2)), [], 1
    for i in range(n):
        x = c[-1] * i / (n - 1)
        while k < len(c) - 1 and c[k] < x: k += 1
        f = (x - c[k - 1]) / ((c[k] - c[k - 1]) or 1); o.append([round(Q[k - 1][j] + (Q[k][j] - Q[k - 1][j]) * max(0, min(1, f)), 4) for j in (0, 1)])
    o[0], o[-1] = ([round(v, 4) for v in Q[i]] for i in (0, -1)); return o


def length(L): return sum(gap(a, b) for a, b in zip(L, L[1:]))


def window(P, pad, least):
    x0, x1, y0, y1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P); return [round((x0 + x1) / 2, 3), round((y0 + y1) / 2, 3), round(max((x1 - x0) / 2 * pad, least), 2), round(max((y1 - y0) / 2 * pad, least * .62), 2)]


def camera(pins, routes, dur):
    """대목마다의 창. 핀이 나타나기 6초 앞서 움직이기 시작해, 핀이 뜰 때는 이미 그 자리에 와 있다"""
    beats = []
    for t in sorted([at for _, at in pins] + [r['k'][0][0] for r in routes]):
        if not beats or t - beats[-1] >= 11: beats.append(t)
    beats[0] = 0; keys = []
    for j, t in enumerate(beats):
        end = beats[j + 1] if j + 1 < len(beats) else 100; P = [ll for ll, at in pins if t - .01 <= at < end]
        for r in routes:
            a, b = r['k'][0][0], r['k'][1][0]
            if a < end and b > t: f0, f1 = (max(0, min(1, (x - a) / (b - a))) for x in (t, end)); P += [r['ll'][round((f0 + (f1 - f0) * z / 8) * (len(r['ll']) - 1))] for z in range(9)]
        if P: keys.append([round(max(t - 600 / dur, keys[-1][0] + 4), 1) if keys else 0] + window(P, 1.3, .9))
    return keys


def build():
    raw = (SRC / 'odyssey.json').read_bytes(); D = json.loads(raw); refs = json.loads((SRC / 'refs.json').read_text('utf-8')); scenes, eps, rev = [], [], []; order = []
    tr = {l: {'labels': {k: v[0][n] for k, v in D['places'].items()}, 'sealabs': [v[0][n] for v in D['seas']], 'fa': {k: v[1][n] for k, v in LINE.items()}, 'arrowLabels': {}, 'scenes': []} for n, l in enumerate(LANG)}
    def name(p, n): return p['name'][n] + (f' [{BADGE[n]}]' if p['c'] == 'inferred' else '')
    def text(k, n): p = D['pins'][k]; return {'name': name(p, n), 'short': name(p, n), 'yearTxt': p['src'], 'place': p['place'][n], 'exam': p['tell'][n], 'why': p['why'][n], 'alt': p['alt'][n]}
    def scene(no, title, clock, lab, pins, routes, steps, dur, extra, cam=None):
        eps.append({'no': no, 'year': clock[0], 'tagYear': clock[0], 'title': title[0], 'labels': lab, 'arrows': [{'color': r['c'], 'label': r.pop('lab0', ''), 'sea': True} for r in routes],
                    'pins': [{'id': f'{k}' if no < 9 else f'all-{k}', 'key': k, 'n': D['pins'][k]['no'] or '·', 'icon': D['pins'][k]['icon'], 'color': 'est' if D['pins'][k]['c'] == 'inferred' else 'main', 'certainty': D['pins'][k]['c'], 'll': D['pins'][k]['ll'], 'src': D['pins'][k]['src'], 'ref': D['pins'][k]['ref'], **text(k, 0)} for k, _ in pins]})
        for n, l in enumerate(LANG): tr[l]['scenes'].append({'title': title[n], 'tagYear': clock[n], 'pins': [text(k, n) for k, _ in pins]})
        rev.append({'dur': dur, 'steps': [[t, None, x] for t, x in steps]})
        scenes.append({'dur': dur, 'pins': [[j, at] for j, (_, at) in enumerate(pins)], 'routes': routes, 'terr': {'base': {}, 'ev': []}, 'cam': cam or camera([(D['pins'][k]['ll'], at) for k, at in pins], routes, dur), 'lab': [['L', k, *D['places'][k][1:]] for k in lab], **extra})
    for si, s in enumerate(D['scenes']):
        routes = []
        for i, r in enumerate(s['routes']):
            L = even(curve(r['ll']), .05); order.append([r['c'], L, si]); q = {'i': i, 'c': r['c'], 'll': L, 'k': [[r['t'][0], 0], [r['t'][1], 1]], 'u': [None, r.get('u')], 'sea': 1}
            if r.get('prop'): q['prop'] = r['prop']
            if r.get('label'):
                lab = [x + (f' [{BADGE[n]}]' if r['c'] == 'est' else '') for n, x in enumerate(r['label'])]; q['lab0'] = lab[0]
                for n, l in enumerate(LANG): tr[l]['arrowLabels'][lab[0]] = lab[n]
            routes.append(q)
        scene(si + 1, s['title'], D['clock'][s['clock']], s['lab'], s['pins'], routes, s['steps'], 16 + 9 * len(s['steps']), {k: s[k] for k in ('fleet', 'strike') if k in s})
    # 한눈에: 여덟 장면의 길을 차례로 잇는다. 핀은 길이 그 근처에 닿는 때에 나타난다
    O = D['overview']; T = sum(length(L) for _, L, _ in order); at, pins, routes = 4, [], []; seen = {}
    for c in ('main', 'est'):
        L = []
        for cc, l, si in order:
            if cc == c: L += l if not L else l[1:]
        L = even(L, .06); a, b = at, at + 62 * length(L) / T; routes.append({'i': len(routes), 'c': c, 'll': L, 'k': [[round(a, 2), 0], [round(b, 2), 1]], 'u': [None, None], 'sea': 1}); at = b - .1     # 살짝 겹쳐야 앞 길이 끝까지 남는다(코어의 plan)
    for cc, l, si in order:                                  # 장면의 핀은 그 장면의 길에서 가장 가까운 점을 지날 때
        for k, _ in D['scenes'][si]['pins']:
            d, j = min((gap(p, D['pins'][k]['ll']), j) for j, p in enumerate(l)); done = sum(length(x) for _, x, _ in order[:next(i for i, o in enumerate(order) if o[1] is l)])
            t = 4 + 62 * (done + length(l[:j + 1])) / T
            if k not in seen or d < seen[k][0]: seen[k] = (d, t)
    pins = sorted([[k, round(max(4, t), 1)] for k, (d, t) in seen.items()], key=lambda p: p[1]); whole = [D['pins'][k]['ll'] for k, _ in pins] + [p for r in routes for p in r['ll'][::10]]
    scene(9, O['title'], D['clock']['all'], O['lab'], pins, routes, O['steps'], 46, {'over': 1, 'fleet': 1}, [[0] + window(whole, 1.14, 1)])
    used = sorted({r for p in D['pins'].values() for r in p['ref']}); note = 'scripts/build_odyssey_map.py 가 만든 파일. 고칠 곳은 source/ 하나뿐이다'
    ep = {'_': note, 'schema': 'usannote-episode/3', 'slug': 'myth-odyssey', 'key': 'odyssey', 'title': dict(zip(LANG, D['title'])), 'docTitle': dict(zip(LANG, D['title'])), 'factions': {k: {'name': v[1][0], 'color': v[0]} for k, v in LINE.items()}, 'audio': {'narration': {}},
          'labels': {k: [v[0][0], *v[1:]] for k, v in D['places'].items()}, 'seas': [{'name': v[0][0], 'll': v[1:3], 'size': v[3]} for v in D['seas']], 'scenes': eps, 'reveal': {'type': 'steps', 'scenes': rev}, 'i18n': tr, 'refs': {r: refs[r] for r in used}, 'certainty': {k: dict(zip(LANG, v)) for k, v in SURE.items()}}
    pk = {'_': note, 'v': 1, 'key': 'odyssey', 'slug': ep['slug'], 'episode': 'odyssey.episode.json', 'geo': 'geo.json', 'src': hashlib.md5(raw).hexdigest()[:12], 'color': COLOR, 'box': D['box'], 'relief': LOCAL, 'world': WORLD, 'audio': {}, 'scenes': scenes}
    return D, pk, ep, refs


def facts(D, refs):
    K = {'exact': '확인', 'approx': '널리 받아들여짐', 'inferred': '**[추정]**'}; o = ['# 좌표, 학설, 출처', '', '`scripts/build_odyssey_map.py`가 원고에서 만든 표다. 손으로 고치지 않는다.', '', '| 장면 | 이름 | 지도의 자리 | 위도 | 경도 | 구분 | 오디세이아(권.행) |', '|---|---|---|---|---|---|---|']
    for p in D['pins'].values(): o.append(f"| {p['no'] or '경유'} | {p['name'][0]} | {p['place'][0]} | {p['ll'][1]:.2f}°N | {p['ll'][0]:.2f}°E | {K[p['c']]} | {p['src']} |")
    for p in D['pins'].values(): o += ['', f"## {p['name'][0]}", '', f"- **이 자리를 고른 까닭**: {p['why'][0]}", f"- **다른 의견**: {p['alt'][0]}", '- **출처**: ' + ' · '.join(f'[{refs[r][0]}]({refs[r][1]})' for r in p['ref'])]
    return '\n'.join(o) + '\n'


def main(check):
    D, pk, ep, refs = build(); J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n'; files = {DIR / 'odyssey.json': J(pk), DIR / 'odyssey.episode.json': J(ep), ROOT / 'docs/odyssey/FACTS.md': facts(D, refs)}; bad = 0
    for f, t in files.items():
        if check:
            if not f.is_file() or f.read_text('utf-8') != t: bad += 1; print('🔴 다름: 다시 만드세요', f.relative_to(ROOT))
        else: f.parent.mkdir(parents=True, exist_ok=True); f.write_text(t, 'utf-8')
    if not bad: print('🟢', '원고와 같음' if check else '만듦', len(files), '· 장면', len(pk['scenes']), '· 길', sum(len(s['routes']) for s in pk['scenes']))
    return 1 if bad else 0


if __name__ == '__main__': sys.exit(main('--check' in sys.argv))
