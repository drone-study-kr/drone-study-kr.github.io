#!/usr/bin/env python3
"""다른 편의 자료를 베껴 적지 않고 읽어 온다. 저장소 맨 위에서 python3 economic-history/tools/build_links.py [--check]
money.json ← episodes/money-power/episode.json : 이어 볼 장면의 제목(5개국어), 핀 좌표, 4장의 동인도회사 항로
oil.json   ← oil-chokepoints/data/*.json : 길목 셋, 항로 넷, 출처. 이 가지에 그 폴더가 있으면 그것을, 없으면 커밋 OIL 에서 읽는다"""
import hashlib, json, os, subprocess, sys
H = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); R = os.path.dirname(H); LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN')
OIL = '723031a'; REF = 'origin/feat/oil-price-chokepoints'
def J(p): return json.load(open(p, encoding='utf-8'))
def money():
    raw = open(os.path.join(R, 'episodes/money-power/episode.json'), 'rb').read(); e = json.loads(raw); S = J(os.path.join(H, 'data/story.json'))
    steps = [s for x in S['eras'] for s in x['steps']]; no = sorted({s['money'] for s in steps if s.get('money')}); pins = {p['id']: p for s in e['scenes'] for p in s['pins']}
    want = sorted({p['from'] for p in S['places'].values() if p.get('from')}); T = lambda l, n: (e['scenes'] if l == 'ko' else e['i18n'][l]['scenes'])[n - 1]['title']
    return {'_': '만든 자료. tools/build_links.py 가 episodes/money-power/episode.json 에서 읽는다. 손으로 고치지 않는다', 'page': 'money-power-map.html', 'title': [e['title'][l] for l in LANGS],
            'scenes': {str(n): [T(l, n) for l in LANGS] for n in no}, 'pins': {k: pins[k]['ll'] for k in want},
            'lanes': {'voc': {'scene': 4, 'k': 'goods', 'mode': 'sea', 'from': 'amsterdam', 'to': 'java', 'p': e['scenes'][3]['arrows'][0]['ll']}}}
def oil():
    d = os.path.join(R, 'oil-chokepoints/data')
    def rd(f):
        if os.path.isdir(d): return J(os.path.join(d, f))
        return json.loads(subprocess.run(['git', '-C', R, 'show', f'{OIL}:oil-chokepoints/data/{f}'], capture_output=True, check=True).stdout)
    p, s = rd('points.json'), rd('sources.json'); S = J(os.path.join(H, 'data/story.json')); P = J(os.path.join(H, 'data/points.json')); keep = [q['id'] for q in P['points'] if q.get('from') == 'oil']
    pts = [{k: q[k] for k in ('id', 'lat', 'lon', 'certainty', 'd', 'name', 'short', 'flow', 'shut', 'text')} for q in p['points'] if q['id'] in keep]
    used = {x for e in S['eras'] for st in e['steps'] for t in st['text'] for x in t['s']} | {x for q in pts for t in q['text'] for x in t['s']} | {x for q in pts for c in q['shut'] for x in c['s']} | {x for q in P['points'] for t in q.get('text', []) for x in t['s']} | {'choke', 'steo2611'}
    # 유가 편의 동쪽 항로는 나라 그림에서 아남바스 제도의 땅 칸(105.65E 3.15N)에 걸린다(해안선까지 9.2km). 원본은 고치지 않고 여기서 서쪽으로 비키는 점 하나만 더한다
    for l in p['lanes']:
        if l['id'] == 'east' and [105.1, 3.3] not in l['p']: l['p'].insert(l['p'].index([104.9, 1.8]) + 1, [105.1, 3.3])
    return {'_': '만든 자료. tools/build_links.py 가 유가 편(가지 feat/oil-price-chokepoints, 커밋 ' + OIL + ')에서 읽는다. 손으로 고치지 않는다', 'commit': OIL, 'read': s['read'], 'periods': p['periods'], 'points': pts, 'lanes': p['lanes'], 'sources': [x for x in s['list'] if x['id'] in used]}
if __name__ == '__main__':
    bad = 0
    for f, v in (('money.json', money()), ('oil.json', oil())):
        t = json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('{"id":', '\n{"id":') + '\n'; p = os.path.join(H, 'data', f)
        if '--check' in sys.argv:
            same = os.path.exists(p) and open(p, encoding='utf-8').read() == t; bad |= not same; print(('  ✓ ' if same else '  ✗ ') + f + (' = 원본' if same else ' 이 원본과 다르다. 다시 만든다'))
        else: open(p, 'w', encoding='utf-8').write(t); print(f, len(t))
    sys.exit(1 if bad else 0)
