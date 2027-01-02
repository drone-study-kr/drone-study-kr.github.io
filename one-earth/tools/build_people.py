#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One Earth 카드에 위인 초상화를 잇는 자료 data/people.json 을 만든다. 저장소 맨 위에서

  python3 one-earth/tools/build_people.py            만든다
  python3 one-earth/tools/build_people.py --check    원본과 같은지, 초상화 전수가 이어졌는지 본다(어긋나면 1)

잇는 법은 셋이고 화면의 제목이 서로 다르다. 새 사실은 적지 않는다.
  n  항목의 글에 그 사람의 이름이 나온다                          → '글에 나오는 사람'
  s  항목이 여는 지도 장면의 위인이다(episodes/<편> 의 figures)     → '지도 장면의 위인 · <그 장면의 때>'
  PINS  두 길로도 이어지지 않는 사람은 그 사람이 나오는 지도 장면의 핀을 항목으로 세운다. 좌표와 글은 그 핀의 것(5개국어) 그대로다
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'one-earth/data')
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import build_people as B                                                       # 이름을 찾는 규칙과 사람 자료는 한 곳

LANG, OUT = B.LANGS, os.path.join(D, 'people.json')
rd = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
# 핀 번호: (편, 장면, 분류, 나라, 해, 좌표의 확실함, 글로 쓸 칸)
PINS = {
    'b7a': ('bible', 7, 'exploration', 'TR', 47, 'approx', 'lede'), 'j1b': ('history', 1, 'heritage', 'KP', -400, 'inferred', 'exam'), 'j2a': ('history', 2, 'heritage', 'KP', -194, 'inferred', 'exam'),
    'j3a': ('history', 3, 'battle', 'KP', -108, 'inferred', 'exam'), 'c6c': ('history', 23, 'heritage', 'KR', 1948, 'approx', 'exam'), 's10a': ('roman-empire', 10, 'battle', 'IT', 476, 'approx', 'exam'),
}
SCENE = {'her-nyse': ('money-power', 8), 'her-hagia-sophia': ('roman-empire', 10)}   # 항목이 여는 장면 말고 한 장면을 더 잇는 곳: 뉴욕(2008), 콘스탄티노폴리스(476~)


def build():
    d = B.build(); P, W = d['people'], d['works']; items = rd('items.json')['items']; T = [rd('text-%s.json' % l) for l in LANG]
    page = {w['p']: k for k, w in W.items()}; L, add, text = {}, [], {l: {} for l in LANG}
    scene = lambda w, n: next((s for s in W[w]['s'] if s['s'] == n), None)
    for x in items:
        m = re.match(r'usn:([\w-]+)', x['source']); w = page.get(m[1]) if m else None; e = {}
        if w:                                                                  # 지도에서 온 항목만 이름을 찾는다(솔로몬 제도 같은 다른 뜻을 피한다)
            t = ' '.join(map(str, T[0][x['id']]))
            n = [k for k, p in P.items() if (w in p['w'] or k in W[w].get('x', [])) and any(B.hits(B.mask(t, p['b'][0]) if 'b' in p else t, q, 0, (B.NUM.search(p['n'][0]) or [0, ''])[1]) for q in [p['n'][0]] + (p['a'][0] if 'a' in p else []))]
            if x['id'] == 'ev-cs5c': n = [k for k in n if k != 'baldwin1']      # 1204년의 보두앵은 플랑드르 백작이다
            if n: e['n'] = n
        S = []
        m = re.match(r'([\w-]+)\.html\?scene=(\d+)$', x.get('h', ''))
        if m and m[1] in page: S.append((page[m[1]], int(m[2])))
        if x['id'] in SCENE: S.append(SCENE[x['id']])
        S = [[w, n] for w, n in S if scene(w, n) and set(scene(w, n)['f']) - set(e.get('n', []))]
        if S: e['s'] = S
        if e: L[x['id']] = e
    for pid, (w, n, cat, land, year, sure, field) in PINS.items():
        E = B.load('episodes/%s/episode.json' % w); i = next(i for i, s in enumerate(E['scenes']) if s['no'] == n); S = E['scenes'][i]
        j = next(j for j, p in enumerate(S['pins']) if p['id'] == pid); p = S['pins'][j]; k = 'pp-' + pid
        add.append(dict(id=k, lat=round(p['ll'][1], 4), lon=round(p['ll'][0], 4), country=land, category=cat, year=year, source='usn:%s#%s' % (W[w]['p'], pid), certainty=sure, h='%s.html?scene=%d' % (W[w]['p'], n)))
        for l in LANG:
            q = p if l == 'ko' else {**p, **E['i18n'][l]['scenes'][i]['pins'][j]}
            text[l][k] = [q['short'] if pid in ('j1b', 'j2a', 'j3a') else q['name'], q['yearTxt'], q['place'], re.sub(r'<[^>]+>', '', q[field])]
        L[k] = {'s': [[w, n]]}
    return dict(_='one-earth/tools/build_people.py 가 만든다. 손으로 고치지 않는다. links: 항목 → n 글에 나오는 사람 · s 지도 장면 [편, 번호]. items · text 는 위인 때문에 더 세우는 핀', links=L, items=add, text=text), P, W


def linked(d, W): return {k for e in d['links'].values() for k in e.get('n', [])} | {k for e in d['links'].values() for w, n in e.get('s', []) for s in W[w]['s'] if s['s'] == n for k in s['f']}


if __name__ == '__main__':
    d, P, W = build(); s = json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n'; left = sorted(set(P) - linked(d, W)); bad = ['이어지지 않은 사람: ' + ', '.join(left)] * bool(left)
    sys.path.insert(0, os.path.join(ROOT, 'one-earth/tools')); import check_items as C
    bad += ['%s: %s' % (i['id'], x) for i in d['items'] for x in C.one(i)] + ['%s %s: 빈칸' % (k, l) for l in LANG for k, t in d['text'][l].items() if not all(t)]
    bad += ['%s %s: 한국어가 남음' % (k, l) for l in LANG[1:] for k, t in d['text'][l].items() if re.search('[가-힣]', ' '.join(t))]
    if '--check' in sys.argv: bad += ['people.json 이 원본과 다름'] * (not os.path.exists(OUT) or open(OUT, encoding='utf-8').read() != s)
    else: open(OUT, 'w', encoding='utf-8').write(s)
    print('초상화 %d/%d명 · 항목 %d점에 이음 · 더한 핀 %d · 어긋남 %d건' % (len(P) - len(left), len(P), len(d['links']), len(d['items']), len(bad)), *bad, sep='\n  ' if bad else ' '); sys.exit(bool(bad))
