#!/usr/bin/env python3
"""문학 지도(가지 feat/literary-atlas 의 literary/data/)의 장소를 one-earth/data/literary.json 으로 옮긴다. 그 가지가 main 에 합쳐지면 REF 를 비워 파일에서 바로 읽는다.
  python3 one-earth/tools/pull_literary.py
라벨 real · inferred 는 certainty 의 approx · inferred 가 된다. imagined(좌표가 없는 곳)는 지구본에 세우지 않는다"""
import json, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); REF = os.environ.get('REF', 'origin/feat/literary-atlas'); L = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
get = lambda f: json.loads(subprocess.check_output(['git', '-C', ROOT, 'show', '%s:literary/data/%s.json' % (REF, f)]))
# 첫 발표 연도는 assets/literary-assets/lib/i18n.js 와 같다. 삼국지연의만 그 파일에 없어 쓰인 때를 세기로 적는다
Y = {'odyssey': (-750, ['기원전 8세기 무렵', 'c. 8th century BC', '紀元前8世紀頃', '約西元前8世紀', '约公元前8世纪']), 'eighty-days': (1872, None), 'sanguo': (1350, ['14세기', '14th century', '14世紀', '14世紀', '14世纪']), 'moby-dick': (1851, None), 'treasure-island': (1883, None), 'twenty-thousand-leagues': (1869, None), 'monte-cristo': (1844, None)}
H = {'twenty-thousand-leagues': 'specials/20000-leagues-3d.html', 'sanguo': 'specials/chibi-battle-3d.html'}
SKIP = {'moby-dick': {'day2', 'day3', 'last'}}   # 첫째 날의 바다와 거의 같은 자리이고 이야기의 끝을 미리 알린다
# 모형이 서는 자리. 백경은 추격이 시작되는 바다, 노틸러스호는 아로낙스 일행이 처음 만난 바다
M = {('moby-dick', 'day1'): 'moby-dick', ('twenty-thousand-leagues', 'glow'): 'nautilus'}
out, drop = [], 0
for b in get('index')['books']:
    d = get(b); year, y = Y[b]; y = y or ['%d년' % year, str(year)] + ['%d年' % year] * 3
    for k, p in d['places'].items():
        if p['tier'] == 'imagined': drop += 1; continue
        if k in SKIP.get(b, ()): continue
        o = {'id': 'lit-%s-%s' % (b, k), 'lat': p['lat'], 'lon': p['lon'], 'year': year, 'source': 'usn:literary-atlas#%s/%s' % (b, k), 'certainty': {'real': 'approx', 'inferred': 'inferred'}[p['tier']], 't': [d['title'][l] + ' — ' + p['name'][l] for l in L], 'y': y, 'p': [d['author'][l] for l in L], 'd': [p['basis'][l] for l in L]}
        if p.get('on') == 'sea' : o['country'] = 'XZ'
        if b in H: o['h'] = H[b]
        if (b, k) in M: o['m'] = M[b, k]; o['id'] = M[b, k]
        out.append(o)
json.dump({'_': 'one-earth/tools/pull_literary.py 가 %s 에서 옮긴다. 손으로 고치지 않는다' % REF, 'items': out}, open(os.path.join(ROOT, 'one-earth/data/literary.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(len(out), '곳, 좌표가 없어 뺀 곳', drop)
