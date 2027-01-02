#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""흩어져 있던 자료를 단일 허브 assets/hub/hub.json 으로 옮긴다. 저장소 맨 위에서

  python3 scripts/hub_import.py            허브에 아직 없는 것만 더한다(있는 기록은 건드리지 않는다)
  python3 scripts/hub_import.py --dry      무엇이 더해지는지만 본다

처음 옮길 때와, 다른 가지에서 새 유적 · 박물관 · 초상화가 원본 파일에 직접 들어왔을 때 쓴다. 옮긴 뒤의 원본은 허브다: 고치는 것은 hub.json, 내보내는 것은 scripts/hub.py sync.
새 사실을 적지 않는다. 글 · 연도 · 좌표는 모두 아래 파일에 이미 있는 것이고, 이 파일에는 '무엇이 무엇과 같은 것인가'와 분류만 적는다.
  유적 · 문화재   assets/monuments/data/*.json · assets/heritage/heritage.json · one-earth/data/items.json(유적/건축)
  박물관          가지 feat/world-museums-pack 의 one-earth/data/museums.json · 그 밖에 items.json 에만 있는 박물관
  명화            one-earth/data/art.json
  초상화          episodes/<편>/episode.json 의 figures · assets/portraits/512/sources.json
  항구            글에 '항구'라고 적힌 지도 핀(episodes)과 지도 단어집(assets/wordbook/maps.json)
"""
import argparse, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hub as H

L5 = H.LANG
rd = H.load

# 지도에 선 유적의 이름(assets/monuments) → One Earth 항목 번호. 여기에 없으면 her-<이름>
SAME = {'parthenon': 'parthenon', 'colosseum': 'colosseum', 'giza-pyramids': 'giza', 'machu-picchu': 'machu', 'pantheon': 'arch-pantheon', 'petra': 'petra', 'taj-mahal': 'arch-taj', 'angkor-wat': 'angkor',
        'forbidden-city': 'taihe', 'geunjeongjeon': 'geunjeong', 'notre-dame': 'notredame', 'gwanggaeto-stele': 'ev-he2c'}
# 움직일 수 있는 것(유물 · 배 · 무기 · 책)은 문화재, 나머지 건물과 터는 유적
RELIC = set('trebuchet caravel nao-santa-maria nao-victoria east-indiaman quanzhou-ship ark lydian-coin jiaozi florin terracotta-army hammurabi-stele shang-ding mark1-tank u-boat carrier balhae-lantern cuneiform oracle-bone papyrus bipa-dagger gwanggaeto-stele jikji turtle-ship'.split())
UNTIL = {'herod-temple': 70}   # 설명 글에 무너진 해가 적혀 있는 것(heritage.json: '70년에 무너졌다')
# One Earth 에만 있는 유적의 허브 번호
OEID = {'lost-s1': 'catalhoyuk', 'lost-s2': 'mohenjo-daro', 'lost-s3': 'babylon', 'lost-s4': 'thonis-heracleion', 'lost-s6': 'pompeii', 'lost-s7': 'teotihuacan', 'lost-s8': 'tikal', 'lost-s9': 'great-zimbabwe', 'greatwall': 'great-wall', 'arch-sagrada': 'sagrada-familia',
        'ev-k01': 'jeongok-ri', 'ev-k02': 'seokjang-ri', 'ev-k03': 'amsa-dong', 'ev-k04': 'gosan-ri', 'ev-k05': 'dongsam-dong', 'ev-k06': 'songguk-ri', 'ev-k07': 'gochang-dolmen', 'ev-k30': 'chungju-goguryeo-stele', 'ev-k36': 'hwangchoryeong-stele', 'ev-k47': 'bulguksa-seokguram', 'ev-k69': 'tripitaka-koreana', 'ev-k96': 'hwaseong', 'ev-vs4b': 'thebes', 'ev-vs6a': 'yinxu'}
LOSTKEY = {'petra': 'lost-cities-10-3d#s5'}
# 항구: 번호 → (편, 장면, 핀, 지금 나라, 해, 설명으로 쓸 칸). 칸이 'wb:<표제>' 이면 지도 단어집의 이름과 설명
PORT = {
    'tyre': ('alexander', 4, 's4a', 'LB', -332, 'exam'), 'sidon': ('alexander', 4, 's4b', 'LB', -332, 'exam'), 'alexandria': ('alexander', 5, 's5b', 'EG', -331, 'exam'),
    'ephesus': ('bible', 8, None, 'TR', 53, 'wb:에베소'), 'caesarea': ('bible', 8, 'b8b', 'IL', 57, 'exam'), 'fair-havens': ('bible', 8, 'b8c', 'GR', 59, 'lede'),
    'lothal': ('world-civ', 5, 's5c', 'IN', -2400, 'exam'), 'byblos': ('world-civ', 7, 's7b', 'LB', -1050, 'lede'), 'caffa': ('mongol-empire', 8, 'g8e', 'UA', 1346, 'exam'),
    'acre': ('crusades', 4, 's4b', 'IL', 1191, 'wb:아크레'), 'damietta': ('crusades', 6, 's6a', 'EG', 1219, 'wb:다미에타'),
    'calicut': ('exploration', 5, 's5d', 'IN', 1498, 'wb:칼리컷'), 'malindi': ('exploration', 5, 's5c', 'KE', 1498, 'wb:말린디'), 'seville': ('exploration', 7, 's7e', 'ES', 1503, 'wb:세비야'), 'acapulco': ('exploration', 7, 's7c', 'MX', 1571, 'wb:아카풀코'),
    'cherbourg': ('ww2', 8, 's8d', 'FR', 1944, 'exam'),
}
WORKS = {   # 편: (지도, 3D 영상)
    'alexander': ('alexander-map', None), 'bible': ('bible-map', 'bible-3d'), 'crusades': ('crusades-map', 'crusades-3d'), 'exploration': ('exploration-map', 'discovery-3d'), 'history': ('history-map', 'korea-3d'), 'money-power': ('money-power-map', 'moneypower-3d'),
    'mongol-empire': ('mongol-empire-map', None), 'roman-empire': ('roman-empire-map', 'roman-empire-3d'), 'world-civ': ('world-civ-map', 'worldciv-3d'), 'ww1': ('ww1-map', 'ww1-3d'), 'ww2': ('ww2-map', 'ww2-3d')}


def strip(s): return re.sub(r'<[^>]+>', '', s or '').strip()


def pin5(E, no, pid, key):
    """장면 no 의 핀 pid 에서 key 칸을 5개국어로"""
    i = next(i for i, s in enumerate(E['scenes']) if s['no'] == no); j = next(j for j, p in enumerate(E['scenes'][i]['pins']) if p['id'] == pid)
    return [strip(E['scenes'][i]['pins'][j].get(key))] + [strip(E['i18n'][l]['scenes'][i]['pins'][j].get(key)) for l in L5[1:]]


def span(s):
    """소장품의 때(한국어) → [첫 해, 끝 해]. 글에 적힌 만큼만 읽는다"""
    def one(t, bc):
        m = re.search(r'(\d+)세기', t)
        if m:
            c = int(m[1]); a, b = (-c * 100, -(c - 1) * 100 - 1) if bc else ((c - 1) * 100 + 1, c * 100)
            if '말' in t or '후반' in t: a = b - (b - a) // (3 if '말' in t else 2)
            elif re.search('초|전반', t): b = a + (b - a) // (3 if '초' in t else 2)
            return a, b
        y = int(re.search(r'\d+', t)[0]) * (-1 if bc else 1); return y, y
    P = re.split(r'[~–·]', s); bc = [('기원전' in p) for p in P]; r = [one(p, b) for p, b in zip(P, bc)]; return [min(a for a, _ in r), max(b for _, b in r)]


def over(base, v, keys):
    """기본값과 다른 칸만 남긴다. 5개국어 가운데 몇 언어만 다르면 같은 언어는 null 로 비워 허브의 값을 따르게 한다"""
    def one(k):
        a, b = v[k], base.get(k)
        return [None if x == y else x for x, y in zip(a, b)] if isinstance(b, list) and len(b) == 5 and len(a) == 5 and any(x == y and x for x, y in zip(a, b)) else a
    return {k: one(k) for k in keys if v.get(k) != base.get(k)}


def build(old):
    have = {i['id'] for i in old['items']}; out = []
    add = lambda r: out.append(r)
    # ───── 유적 · 문화재 ─────
    HER, OI = rd('assets/heritage/heritage.json')['items'], {i['id']: i for i in rd('one-earth/data/items.json')['items']}; OT = [rd('one-earth/data/text-%s.json' % l) for l in L5]; PLC = rd('one-earth/data/places.json')['items']
    mon = {}
    for f in sorted(glob.glob(os.path.join(H.ROOT, 'assets/monuments/data/*.json'))):
        for n, x in enumerate(rd(os.path.relpath(f, H.ROOT))['items']): mon.setdefault(x['m'], []).append((os.path.basename(f)[:-5], n, x))
    def oe(i):
        x, t = OI[i], [T[i] for T in OT]
        return {'n': [a[0] for a in t], 'when': [a[1] for a in t], 'place': [a[2] for a in t], 'd': [a[3] for a in t], 'll': [x['lon'], x['lat']], 'year': x['year']}
    def link(r, i):
        """One Earth 쪽 글이 기본값과 다르면 다른 칸만 적는다"""
        v, x = oe(i), OI[i]; b = {'place': [''] * 5, 'when': [''] * 5, **r}; r['country'], r['sure'], r['src'] = x['country'], x['certainty'], x['source']; r['out']['oe'] = {'id': i, **over(b, v, ('n', 'when', 'place', 'd', 'll', 'year'))}
    for k, e in HER.items():
        kind = 'relic' if k in RELIC else 'site'; P = mon.get(k, []); r = {'id': '%s:%s' % (kind, k), 'kind': kind, 'n': e['n'], 'when': e.get('y', [''] * 5), 'd': e['t'], 'img': 'assets/heritage/img/%s.webp' % e['img'], 'out': {}}
        if P: x = P[0][2]; r['ll'], r['year'] = x['ll'], x['y']
        if k in UNTIL: r['until'] = UNTIL[k]
        for page, n, x in P:
            o = {'s': x['s']} if 's' in x else {}; o.update({a: x[a] for a in ('at', 'c') if a in x}); o.update(over({'n': r['n'], 'd': r['d'], 'll': r['ll'], 'year': r['year']}, {'n': x['n'], 'd': x['t'], 'll': x['ll'], 'year': x['y']}, ('n', 'd', 'll', 'year')))
            w = x.get('d') or H.year5(x['y'])
            o.update(over({'when': r['when']}, {'when': w}, ('when',)))
            r['out'].setdefault('mon', {})[page] = o
        if not P: r['out']['her'] = {'key': k, **({'nowhen': 1} if 'y' not in e else {})}
        i = SAME.get(k, 'her-' + k)
        if i in OI:
            if 'll' not in r: r['ll'], r['year'] = [OI[i]['lon'], OI[i]['lat']], OI[i]['year']
            link(r, i)
        else: r['src'] = 'usn:assets/heritage#' + k
        add(r)
    used = {r['out']['oe']['id'] for r in out if 'oe' in r['out']}
    for i, x in OI.items():
        if x['category'] != 'heritage' or i in used: continue
        v = oe(i); p = PLC.get('lost-cities-10-3d#' + i[5:]) if i.startswith('lost-') else None
        r = {'id': 'site:' + OEID[i], 'kind': 'site', **v, 'out': {}}
        if p: r['n'] = p
        link(r, i); add(r)
    # ───── 박물관 · 명화 ─────
    HOLD = {'louvre': ['art:monalisa', 'relic:hammurabi-stele'], 'vatican': ['art:sistine'], 'met': ['art:wave'], 'korea': ['art:inwang'], 'prado': ['art:meninas'], 'palace': ['art:qingming'], 'rijks': ['art:nightwatch'], 'mauritshuis': ['art:pearl'], 'sofia': ['art:guernica'], 'oslo': ['art:scream'], 'moma': ['art:starry']}   # 이 지구본에 실은 소장품
    for m in H.ref('one-earth/data/museums.json', 'feat/world-museums-pack')['items']:
        add({'id': 'museum:' + m['id'], 'kind': 'museum', 'n': m['t'], 'when': m['y'], 'place': m['p'], 'd': m['d'], 'll': [m['lon'], m['lat']], 'year': m['year'], 'country': m['country'], 'sure': 'exact', 'src': m['source'], 'review': 'wait',
             'objects': [{'n': a, 'when': b, 'years': span(b[0])} for a, b in m['hl']], 'out': {'oe': {'id': 'mus-' + m['id'], 'holds': HOLD.get(m['id'], [])}}})
    for i, x in OI.items():
        k = i[4:]
        if x['category'] == 'museum' and not any(r['id'] == 'museum:' + k for r in out): v = oe(i); add({'id': 'museum:' + k, 'kind': 'museum', 'n': v['n'], 'place': v['place'], 'll': v['ll'], 'country': x['country'], 'sure': x['certainty'], 'src': x['source'], 'out': {'oe': {'id': i, 'holds': HOLD.get(k, [])}}})
    for a in rd('one-earth/data/art.json')['items']:
        add({'id': 'art:' + a['id'], 'kind': 'art', 'n': a['t'], 'when': a['y'], 'place': a['p'], 'd': a['d'], 'll': [a['lon'], a['lat']], 'year': a['year'], 'country': a['country'], 'sure': a['certainty'], 'src': a['source'], 'out': {'art': {}, 'oe': {'id': 'art-' + a['id']}}})
    # ───── 초상화 ─────
    EP = {w: rd('episodes/%s/episode.json' % w) for w in WORKS}; KIND = rd('assets/portraits/512/sources.json')['portraits']; PP = H.people_alias()
    for w, E in EP.items():
        for k, f in E.get('figures', {}).items():
            r = next((r for r in out if r['id'] == 'person:' + k), None)
            if not r:
                r = {'id': 'person:' + k, 'kind': 'person', 'n': f['n'], 'role': f['r'], 'img': 'assets/portraits/512/%s.webp' % k, 'look': f.get('b') or KIND[k]['kind'], 'src': 'usn:%s#%s' % (WORKS[w][0], k), 'out': {'fig': {}}, 'at': []}
                if k in PP: r['alias'] = PP[k]
                add(r)
            r['out']['fig'][w] = over({'n': r['n'], 'role': r['role']}, {'n': f['n'], 'role': f['r']}, ('n', 'role'))
    for r in out:
        if r['kind'] != 'person': continue
        k = r['id'][7:]; names = [x for x in [r['n'][0]] + (r.get('alias') or [[]])[0] if len(x) > 1]; short = r['n'][0].split('(')[0].strip(); names += [short] + [re.sub(r'\s*\d+세$', '', short)] + ([short.split()[-1]] if ' ' in short and len(short.split()[-1]) > 2 else [])
        for w, E in EP.items():
            for s in E['scenes']:
                if k not in s.get('figures', []) and (s.get('quote') or {}).get('who') != r['n'][0]: continue      # 장면의 위인이거나, 그 장면의 명언을 한 사람
                best = None                                   # 그 사람의 이름이 글에 나오는 핀. 이름 → 인물 → 설명 차례로 본다
                for F in (('name', 'short'), ('people',), ('exam', 'lede'), ('points',)):
                    best = best or next((p['id'] for p in s['pins'] if any(n in strip(' '.join(p[x]) if isinstance(p.get(x), list) else p.get(x)) for x in F for n in names)), None)
                r['at'].append([w, s['no']] + ([best] if best else []))
    # ───── 항구 ─────
    WB = rd('assets/wordbook/maps.json')['items']
    for k, (w, no, pid, land, year, field) in PORT.items():
        E = EP[w]; page = WORKS[w][0]; wb = next(x for x in WB if x['m'] == w and x['t'][0] == field[3:]) if field.startswith('wb:') else None
        i = next(i for i, s in enumerate(E['scenes']) if s['no'] == no); cut = lambda a: [re.sub(r'\s*[(（].*$', '', x) for x in a]
        if pid: when, place, ll = cut(pin5(E, no, pid, 'yearTxt')), pin5(E, no, pid, 'place'), next(p['ll'] for p in E['scenes'][i]['pins'] if p['id'] == pid)
        else:   # 핀이 없는 에베소: 때는 그 장면의 때, 자리는 같은 편에 선 아르테미스 신전('바울이 머문 에베소의 신전')
            when, place, ll = [x.split(' · ')[0] for x in [E['scenes'][i]['tagYear']] + [E['i18n'][l]['scenes'][i]['tagYear'] for l in L5[1:]]], [''] * 5, next(r for r in out if r['id'] == 'site:artemis-temple')['ll']
        if not wb: nm = [re.split(r'\s*(?:—|──|--)\s*', x) for x in pin5(E, no, pid, 'name')]
        name = wb['t'] if wb else [re.sub(r'\s*(함락|陥落|陷落)$|^Fall of |^攻占', '', c[0]) for c in nm]; d = wb['d'] if wb else [c[-1] for c in nm] if field == 'name' else pin5(E, no, pid, field)
        add({'id': 'port:' + k, 'kind': 'port', 'n': name, 'when': when, 'place': place, 'd': d, 'll': [round(v, 4) for v in ll], 'year': year, 'country': land, 'sure': 'approx', 'src': 'usn:%s#%s' % (page, pid or no), 'from': 'wordbook/maps:%s:%s' % (w, field[3:]) if wb else 'episodes/%s:%d:%s:%s' % (w, no, pid, field), 'review': 'wait', 'out': {'oe': {'id': 'port-' + k, 'h': '%s.html?scene=%d' % (page, no)}}})
    for r in old['items']:                                    # 이미 있는 사람이 다른 편의 위인 카드에 새로 나오면 이어 주기만 한다. 이름과 직함은 건드리지 않는다
        n = next((x for x in out if x['id'] == r['id']), None) if r['kind'] == 'person' else None
        for w in n['out']['fig'] if n else []:
            if w not in r['out']['fig']: r['out']['fig'][w] = {}; r['at'] += [a for a in n['at'] if a[0] == w and a not in r['at']]; print('  이음', r['id'], w)
    return [r for r in out if r['id'] not in have]


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--dry', action='store_true'); a = ap.parse_args()
    d = H.read() if os.path.exists(H.HUB) else {'_': '', 'schema': 'usannote.hub/1', 'works': {}, 'items': []}
    new = build(d); import collections
    print('더할 기록 %d건' % len(new), dict(collections.Counter(r['kind'] for r in new)))
    for r in new[:40] if d['items'] else []: print('  +', r['id'], r['n'][0])
    if not a.dry:
        if not d['works']: d['works'] = {w: {'page': p, **({'film': f} if f else {}), 'connect': False} for w, (p, f) in WORKS.items()}
        d['items'] += new; d['items'].sort(key=lambda r: (H.KINDS.index(r['kind']), r.get('year') or 0, r['id']) if r['kind'] != 'person' else (H.KINDS.index('person'), 0, '')); H.write(d)
