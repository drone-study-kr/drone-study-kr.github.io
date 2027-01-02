#!/usr/bin/env python3
"""자료와 경로 검사. 저장소 맨 위에서: python3 economic-history/tools/check_data.py [--selftest]   하나라도 어긋나면 1 로 끝난다
글    ① 5개국어 빈칸 0, 언어 섞임 0 ② 문장마다 출처가 있고 목록에 있다 ③ 출처가 추정이라고 밝힌 값과 이 지도에서 잰 값은 est ④ 영문 축약(K · M · B), 상투어, 계정 0 ⑤ 언어마다 연도와 큰 수가 같다 ⑥ 장면의 해보다 뒤의 해를 적지 않는다(예외는 LATER)
경로  ⑦ 바닷길이 땅을 지나지 않는다(화면과 같은 대권으로 2km 마다) ⑧ 육로가 바다로 나가지 않는다 ⑨ 길의 끝이 항구의 핀과 이어진다 ⑩ 이어지는 길은 같은 자리에서 만난다 ⑪ 운하는 열린 날부터, 닫혀 있던 때를 빼고 지난다. 운하를 지나는 길은 그렇게 적는다 ⑫ 초크포인트를 지난다고 적은 길은 그 핀을 지난다 ⑬ 같은 곳은 돈의 권력 지도와 좌표가 같다
차례  ⑭ 시대 안에서 연도가 뒤로 가지 않고, 쓰지 않는 선 · 자리 · 출처가 없다 ⑮ money.json · oil.json 이 원본과 같다"""
import copy, json, math, os, re, subprocess, sys
H = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); R = os.path.dirname(H); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import load_land, gc, km, land_at, inside, CANAL, W, HH
LAND = load_land(R); L5 = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN')
def J(f): return json.load(open(os.path.join(H, 'data', f), encoding='utf-8'))
T2S = dict(zip('這個們國產貿灣灘擊並運號響風險庫儲價萬億歲關開對無與為從來說點應當總體點線圖選擇狀態變轉輸業煉購時後減長漲過達蘇麥葉紅歐亞羅烏衝單據統計經濟實際擔憂銀貨幣鐵車頭條遠載舊萊馬門鬥聯議會權獨認遞兌換釘盎黃窗壓塞導縮約報貼現擴協奧維納倫賣買絲綢龐礦興續東島嶼麼僅傳臘蘭愛爾輪擱淺貴劃數鬆緊礎設貫繞區間級雙', '这个们国产贸湾滩击并运号响风险库储价万亿岁关开对无与为从来说点应当总体点线图选择状态变转输业炼购时后减长涨过达苏麦叶红欧亚罗乌冲单据统计经济实际担忧银货币铁车头条远载旧莱马门斗联议会权独认递兑换钉盎黄窗压塞导缩约报贴现扩协奥维纳伦卖买丝绸庞矿兴续东岛屿么仅传腊兰爱尔轮搁浅贵划数松紧础设贯绕区间级双'))
SHARED = set('并后来说于个点当体斯亚台里只干面制表准占游岳松谷系范云盎窗塞斗划'); TW = {a for a, b in T2S.items() if a != b} - SHARED; CN = {b for a, b in T2S.items() if a != b} - SHARED - TW
BAD = [r'역사를 바꾼', r'전환점', r'새로운 시대', r'전적으로', r'틀림없', r'turning point', r'changed history', r'new era', r'solely', r'転換点', r'歴史を変え', r'新時代', r'轉捩點', r'转折点', r'改變歷史', r'改变历史', r'\b\d[\d.,]*\s?(?:K|M|B|bn|mn|mb/d|mbpd)\b', r'@\w', r'우산노트']
EST = {'self', 'steo2611'}      # 이 출처의 값은 늘 추정이다. choke(EIA 통행량)는 {v:} 토큰이 있을 때
LATER = {'hormuz': '자료를 읽은 날의 상황을 밝히는 문장', 'atlantic': "'1600년대' 안의 1650년"}
def texts(st, pt, ol):
    for q in st['intro']['text']: yield 'intro', None, q
    for e in st['eras']:
        for s in e['steps']:
            for q in s['text']: yield s['id'], s, q
    for p in pt['points'] + ol['points']:
        for q in p.get('text', []): yield 'cp.' + p['id'], None, q
def sets(st, pt, sr, mn, ol):
    yield 'title', st['title']
    for k, p in st['places'].items(): yield 'place.' + k, p['n']
    for e in st['eras']:
        yield 'era.' + e['id'], e['name']
        for s in e['steps']:
            yield s['id'] + '.title', s['title']
            if 'dl' in s: yield s['id'] + '.dl', s['dl']
    for p in pt['points'] + ol['points']:
        if 'name' in p: yield p['id'] + '.name', p['name']; yield p['id'] + '.short', p['short']
    for s in sr['list'] + ol['sources']: yield 's.' + s['id'], s['use']
    for k, v in mn['scenes'].items(): yield 'money.' + k, v
    for w, s, q in texts(st, pt, ol): yield w, q['t']
def nums(x):
    x = re.sub(r'\{[^}]*\}|[\d.]+ million', '', x).replace(',', ''); return sorted(re.findall(r'(?<![\d.])(?:1[4-9]\d\d|20\d\d)(?!\d|\.\d)|\d+(?:\.\d+)?(?= ?%)|\d+\.\d+', x))
def check(D):
    st, rt, pt, sr, mn, ol = D; bad = []; add = bad.append; ids = [s['id'] for s in sr['list'] + ol['sources']] + ['self']; used = {'choke', 'steo2611'} | {x for p in ol['points'] for c in p['shut'] for x in c['s']}
    if len(ids) != len(set(ids)): add('출처 id 가 겹친다')
    for w, t in sets(st, pt, sr, mn, ol):
        if len(t) != 5 or not all(isinstance(x, str) and x.strip() for x in t): add(f'{w}: 5개국어 빈칸'); continue
        if set(t[4]) & TW: add(f'{w}: 간체에 번체 {"".join(set(t[4]) & TW)}')
        if set(t[3]) & CN: add(f'{w}: 번체에 간체 {"".join(set(t[3]) & CN)}')
        if re.search('[가-힣]', ''.join(t[1:])) or re.search('[ぁ-んァ-ヶ]', t[0] + t[1] + t[3] + t[4]): add(f'{w}: 언어 섞임')
        for x in t:
            for b in BAD:
                if re.search(b, x): add(f'{w}: 쓰지 않는 말 {b} · {x[:40]}')
    cps = {p['id']: p for p in ol['points']}; cps.update({p['id']: p for p in pt['points'] if 'flow' in p}); per = lambda p: p.get('periods', ol['periods'])
    lanes = {l['id']: l for l in rt['lanes']}; lanes.update({'oil:' + l['id']: {**l, 'mode': 'sea', 'k': 'oil', 'canal': [c for c in l['via'] if c in CANAL]} for l in ol['lanes']}); lanes.update({'money:' + k: l for k, l in mn['lanes'].items()})
    for w, s, q in texts(st, pt, ol):
        used |= set(q['s']); ko = q['t'][0]
        if q['k'] not in ('fact', 'est'): add(f'{w}: k')
        if not q['s'] and w != 'intro': add(f'{w}: 출처 없음 {ko[:30]}')
        for x in q['s']:
            if x not in ids: add(f'{w}: 모르는 출처 {x}')
        if q['k'] == 'fact' and (set(q['s']) & EST or '{v:' in ko or '{km:' in ko): add(f'{w}: 추정값인데 [추정]이 없다 {ko[:30]}')
        if q['k'] == 'fact' and re.search(r'것으로 본다|꼽힌다|평가된다|로 본다|thought to|regarded', ko + q['t'][1]): add(f'{w}: 해석인데 [추정]이 없다 {ko[:30]}')
        tk = [sorted(re.findall(r'\{[^}]+\}', x)) for x in q['t']]; nn = [nums(x) for x in q['t']]
        if any(k != tk[0] for k in tk): add(f'{w}: 언어마다 값이 다르다 {tk}')
        if any(k != nn[0] for k in nn): add(f'{w}: 언어마다 수가 다르다 {nn}')
        for k, a in re.findall(r'\{(\w+):([^}]+)\}', ko):
            if k == 'km' and a not in lanes: add(f'{w}: 없는 선 {a}')
            if k == 'v' and ':' in a and not (a.split(':')[0] in cps and a.split(':')[1] in per(cps[a.split(':')[0]])): add(f'{w}: 없는 통행량 {a}')
        if s and s['id'] not in LATER and any(float(y) > int(s['d'][:4]) for y in re.findall(r'(1[4-9]\d\d|20\d\d)년', ko)): add(f'{w}: 장면보다 뒤의 해 {ko[:40]}')
    for p in cps.values():
        if len(p['flow']) != len(per(p)): add(p['id'] + ': flow 칸 수')
    # ───── 경로 ─────
    P = {k: (mn['pins'][v['from']] if v.get('from') else v['ll']) for k, v in st['places'].items()}
    for k, v in st['places'].items():
        if not (-180 <= P[k][0] <= 180 and -90 <= P[k][1] <= 90): add(f'{k}: 좌표')
        near = [n for n, q in mn['pins'].items() if km(q, P[k]) < 30]
        if near and not v.get('from') and k not in ('newark', 'shimbashi', 'yokohama', 'chiba'): add(f'{k}: 돈의 권력 지도의 {near[0]} 를 읽지 않고 따로 적었다')
        if k != 'gulf' and not any(land_at(LAND, (P[k][0] + i * .1, P[k][1] + j * .1)) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)): add(f'{k}: 핀이 바다에 있다')
    seen = set()
    for id, l in lanes.items():
        m, p, canal = l['mode'], l['p'], l.get('canal', [])
        if 'from' in l and not {l['from'], l['to']} <= set(P): add(f'{id}: 모르는 자리'); continue
        if m == 'arc':
            if p or km(P[l['from']], P[l['to']]) < 300: add(f'{id}: 관계선')
            continue
        pts = [q for a, b in zip(p, p[1:]) for q in gc(a, b, 2)]
        if m == 'sea':
            hit = [q for q in pts if land_at(LAND, q, canal)]
            if hit: add(f'{id}: 땅을 지난다 {len(hit)}점, 처음 {hit[0][0]:.2f},{hit[0][1]:.2f}')
        else:
            far = [q for q in pts if not any(land_at(LAND, (q[0] + i * .09, q[1] + j * .09)) for i in (-1, 0, 1) for j in (-1, 0, 1))]
            if far: add(f'{id}: 육로가 바다로 나간다 {len(far)}점')
        for c, b in CANAL.items():
            if m == 'sea' and any(inside(q, b) for q in pts) != (c in canal): add(f'{id}: 운하 {c} 표기와 길이 다르다')
        for c in l.get('via', []):
            if c in cps and min(km(q, (cps[c]['lon'], cps[c]['lat'])) for q in pts) > 40: add(f'{id}: {c} 를 지나지 않는다')
        if 'from' in l:
            for k, q in ((l['from'], p[0]), (l['to'], p[-1])):
                if km(P[k], q) > (160 if m == 'sea' else 12): add(f'{id}: {k} 핀과 {km(P[k], q):.0f}km 떨어졌다')
    flat = [s for e in st['eras'] for s in e['steps']]; OPEN = {'suez': '1869-11-17', 'panama': '1914-08-15'}
    if len({s['id'] for s in flat}) != len(flat): add('장면 id 가 겹친다')
    for e in st['eras']:
        d = [s['d'] for s in e['steps']]
        if d != sorted(d): add(f'{e["id"]}: 차례 {d}')
    old = set()
    for s in flat:
        for id in s['lanes']:
            if id not in lanes: add(f'{s["id"]}: 없는 선 {id}'); continue
            old = old | seen; seen.add(id); l = lanes[id]
            for c in l.get('canal', []):
                if s['d'] < OPEN[c][:len(s['d'])]: add(f'{s["id"]}: {c} 운하가 열리기 전이다')
                if c == 'suez' and '1967-06' <= s['d'] < '1975-06-05': add(f'{s["id"]}: 수에즈 운하가 닫혀 있던 때다')
            ends = {lanes[q].get(k) for q in s['lanes'] if q != id for k in ('from', 'to')}
            if 'from' in l and id not in old and not {l['from'], l['to']} & (set(s['at']) | ends): add(f'{s["id"]}: {id} 의 끝 이름이 보이지 않는다')
        if s.get('cp') and s['cp'] not in cps or any(a not in P for a in s['at']) or s.get('money') and str(s['money']) not in mn['scenes']: add(f'{s["id"]}: 가리키는 것이 없다')
    def joined(*a):
        for x, y in zip(a, a[1:]):
            if lanes[x]['to'] != lanes[y]['from']: add(f'{x} → {y}: 이어지지 않는다')
    joined('andes', 'peru', 'isthmus', 'treasure'); joined('vb', 'bl', 'ln')
    if lanes['up']['to'] != lanes['cp']['to']: add('대륙 횡단 철도가 만나지 않는다')
    g = lanes['oil:gulf']['p'][-1]
    if any(lanes['oil:' + k]['p'][0] != g for k in ('east', 'west', 'cape')): add('석유 항로가 한 점에서 만나지 않는다')
    for x in lanes.keys() - seen: add('쓰지 않은 선 ' + x)
    for x in set(ids) - used: add('쓰지 않은 출처 ' + x)
    need = {a for s in flat for a in s['at']} | {l[k] for l in lanes.values() for k in ('from', 'to') if k in l}
    for x in set(P) - need: add('쓰지 않은 자리 ' + x)
    return bad
if __name__ == '__main__':
    D = [J(f + '.json') for f in ('story', 'routes', 'points', 'sources', 'money', 'oil')]; bad = check(D)
    if subprocess.run([sys.executable, os.path.join(H, 'tools/build_links.py'), '--check'], capture_output=True).returncode: bad.append('money.json 또는 oil.json 이 원본과 다르다')
    if '--selftest' in sys.argv:   # 일부러 어긴 예가 모두 걸려야 한다
        def step(d, i): return next(s for e in d[0]['eras'] for s in e['steps'] if s['id'] == i)
        def lane(d, i): return next(l for l in d[1]['lanes'] if l['id'] == i)
        C = {'빈칸': lambda d: step(d, 'gama')['title'].__setitem__(2, ''), '번체 섞임': lambda d: step(d, 'gama')['title'].__setitem__(4, '達伽馬抵達'), '출처 없음': lambda d: step(d, 'voc')['text'][0].update(s=[]), '[추정] 빠짐': lambda d: step(d, 'four')['text'][0].update(k='fact'), '영문 축약': lambda d: step(d, 'voc')['text'][1]['t'].__setitem__(1, 'It raised 6.4M guilders'), '다른 수': lambda d: step(d, 'fed')['text'][0]['t'].__setitem__(2, '1.5%から4.5%に上げた'), '뒤의 해': lambda d: step(d, 'sdr')['text'][0]['t'].__setitem__(0, '1830년에는 더 길어졌다'),
             '땅 위의 항로': lambda d: lane(d, 'gama')['p'].insert(5, [10, 10]), '핀에서 끊긴 항로': lambda d: lane(d, 'cotton').update(p=lane(d, 'cotton')['p'][:-4]), '열리기 전의 운하': lambda d: step(d, 'suez').update(d='1868'), '닫힌 운하': lambda d: step(d, 'oil73')['lanes'].append('oil:west'), '운하 표기 빠짐': lambda d: lane(d, 'panama').update(canal=[]), '길목을 비켜 감': lambda d: lane(d, 'malacca').update(via=['hormuz']), '바다 위의 철도': lambda d: lane(d, 'lmr')['p'].insert(1, [-5, 53.9]), '끊긴 이음': lambda d: lane(d, 'bl').update({'from': 'vienna'}), '거꾸로 된 차례': lambda d: step(d, 'lmr').update(d='1824')}
        for k, f in C.items():
            d = copy.deepcopy(D); f(d); v = bool(set(check(d)) - set(bad)); print(('  ✓ ' if v else '  ✗ ') + '자가 점검: ' + k); bad += [] if v else ['자가 점검 ' + k]
    n = [s for e in D[0]['eras'] for s in e['steps']]; q = [x for s in n for x in s['text']]
    print('\n'.join('  ✗ ' + b for b in bad) or f"자료 · 경로 검사 통과: 시대 {len(D[0]['eras'])} · 장면 {len(n)} · 문장 {len(q)}(사실 {sum(x['k'] == 'fact' for x in q)}, [추정] {sum(x['k'] == 'est' for x in q)}) × 5개국어 · 선 {len(D[1]['lanes']) + len(D[5]['lanes']) + 1} · 출처 {len(D[3]['list']) + len(D[5]['sources'])}"); sys.exit(1 if bad else 0)
