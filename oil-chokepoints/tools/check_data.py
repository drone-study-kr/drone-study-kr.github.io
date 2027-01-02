#!/usr/bin/env python3
"""자료 검사. 저장소 맨 위에서: python3 oil-chokepoints/tools/check_data.py [--selftest]   하나라도 어긋나면 1 로 끝난다
① 모든 글이 5개국어이고 빈칸이 없다, 번체와 간체가 섞이지 않는다 ② 글마다 출처가 있고 그 출처가 sources.json 에 있다
③ 가격은 토큰으로만 적는다(출처의 옛 공시 가격 2.90 · 11.65 만 예외), 토큰이 가리키는 값이 자료에 있다 ④ 추정임을 밝힌 출처의 통행량은 모두 est 이다
⑤ 원인을 잘라 말하는 낱말, 상투어, 영문 축약(K · M · B)이 없다 ⑥ 기간과 차례, 좌표 ⑦ 항로가 땅을 지나지 않는다(수에즈 운하, 싱가포르 해협, 지브롤터 해협만 예외) ⑧ prices.json = 원본"""
import copy, json, math, os, re, subprocess, sys
from PIL import Image
H = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); R = os.path.dirname(H); L = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN')
def J(f): return json.load(open(os.path.join(H, 'data', f), encoding='utf-8'))
# 번체에만, 간체에만 있는 글자(이 편의 글에 나올 만한 것)
TW = set('這個們國產貿灣灘擊並運號響風險庫儲價萬億歲關開對於無與為從來說點應當總體點線圖選擇狀態變轉輸業煉購時後減長漲過達蘇麥葉紅歐亞羅斯俄烏衝擊單據據統計經濟實際擔憂'.replace('亞', '').replace('斯', '').replace('俄', '')) - set('后来说点')
CN = set('这个们国产贸湾击并运号响风险库储价万亿岁关开对于无与为从来说点应当总体线图选择状态变转输业炼购时后减长涨过达苏麦叶红欧罗乌冲单据统计经济实际担忧') - TW
SHARED = set('并后来说于个点当体斯亚台里只干面制表准占游岳松谷系范云'); TW -= SHARED; CN -= SHARED
BAD = [r'역사를 바꾼', r'전환점', r'새로운 시대', r'때문에 (?:올랐|폭등|내렸)', r'전적으로', r'반드시', r'틀림없', r'turning point', r'changed history', r'new era', r'solely', r'definitely', r'転換点', r'歴史を変え', r'轉捩點', r'转折点', r'改變歷史', r'改变历史', r'\b\d[\d.,]*\s?(?:K|M|B|mb/d|mbpd)\b', r'@\w']
def texts(st, pt):
    for q in st['intro']['text']: yield 'intro', q
    for e in st['events']:
        for q in e['text']: yield e['id'], q
        if e['rel']: yield e['id'] + '.rel', {'k': 'est' if e['rel'].get('est') else 'fact', 's': e['rel']['s'], 't': e['rel']['t']}
    for p in pt['points']:
        for q in p['text']: yield p['id'], q
def sets(st, pt, sr):
    yield 'intro.title', st['intro']['title']
    for e in st['events']:
        yield e['id'] + '.title', e['title']; yield e['id'] + '.short', e['short']
        if e['place']: yield e['id'] + '.place', e['place']['name']
    for p in pt['points']: yield p['id'] + '.name', p['name']; yield p['id'] + '.short', p['short']
    for s in sr['list']: yield 's.' + s['id'], s['use']
    for w, q in texts(st, pt): yield w, q['t']
def num(s): a = s.split('-'); return int(a[0]) * 12 + int(a[1]) - 1
def check(st, pt, sr, pr):
    bad = []; ids = [s['id'] for s in sr['list']]; used = set()
    for w, t in sets(st, pt, sr):
        if len(t) != 5 or not all(isinstance(x, str) and x.strip() for x in t): bad.append(f'{w}: 5개국어 빈칸'); continue
        if set(t[4]) & TW: bad.append(f'{w}: 간체에 번체 {"".join(set(t[4]) & TW)}')
        if set(t[3]) & CN: bad.append(f'{w}: 번체에 간체 {"".join(set(t[3]) & CN)}')
        if re.search('[가-힣]', ''.join(t[1:])) or re.search('[ぁ-んァ-ヶ]', t[0] + t[1] + t[3] + t[4]): bad.append(f'{w}: 언어 섞임')
        for x in t:
            for b in BAD:
                if re.search(b, x): bad.append(f'{w}: 쓰지 않는 말 {b} · {x[:40]}')
    for w, q in texts(st, pt):
        used |= set(q['s']); tk = [sorted(re.findall(r'\{[mrdwv]:[^}]+\}', x)) for x in q['t']]
        if any(k != tk[0] for k in tk): bad.append(f'{w}: 언어마다 값이 다르다 {tk[0]}')
        if not q['s'] and w not in ('intro', 'scenario'): bad.append(f'{w}: 출처 없음 {q["t"][0][:30]}')
        for s in q['s']:
            if s not in ids: bad.append(f'{w}: 모르는 출처 {s}')
        if q['k'] not in ('fact', 'est'): bad.append(f'{w}: k')
        if q['k'] == 'fact' and set(q['s']) & {'choke', 'steo2611', 'iea2612'} and re.search(r'\{v:|%', q['t'][0]): bad.append(f'{w}: 추정 통행량인데 [추정]이 없다 {q["t"][0][:30]}')
        for x in q['t']:
            for m in re.findall(r'\$(\d[\d.]*)|(\d[\d.]*) ?(?:달러|ドル|美元)', re.sub(r'\{[^}]+\}', '', x)):
                if (m[0] or m[1]) not in ('2.90', '11.65'): bad.append(f'{w}: 가격을 직접 적었다 {m}')
        for k, a in re.findall(r'\{([mrdwv]):([^}]+)\}', q['t'][0]):
            try:
                if k == 'm': n = num(a) - num(pr['brent']['start']); assert 0 <= n < len(pr['brent']['v'])
                elif k == 'r': n = num(a) - num(pr['rac']['start']); assert 0 <= n < len(pr['rac']['v'])
                elif k == 'd': pr['daily'][a]
                elif k == 'w': pr['wti'][a]
                else: float(a)
            except Exception: bad.append(f'{w}: 없는 값 {k}:{a}')
    flow = {s: {f'{v:.1f}' for p in pt['points'] if p['id'] == s for v in p['flow']} for s in ('hormuz', 'suez', 'malacca', 'bab')}   # 글의 통행량은 표의 값이어야 한다
    for p in pt['points']:
        if len(p['flow']) != len(pt['periods']): bad.append(p['id'] + ': flow 칸 수')
        for q in p['text']:
            for v in re.findall(r'\{v:([^}]+)\}', q['t'][0]):
                if v not in flow[p['id']] and not (p['id'] == 'hormuz' and float(v) == pt['bypass']['hormuz']): bad.append(f'{p["id"]}: 표에 없는 통행량 {v}')
        for c in p['shut']:
            if num(c['from']) > num(c['to']) or not set(c['s']) <= set(ids): bad.append(p['id'] + ': shut')
            used |= set(c['s'])
    last = ''
    for e in st['events']:
        if e['span']:
            if e['span'][0] < last: bad.append(e['id'] + ': 차례')
            last = e['span'][0]
            if not (e['view'][0] <= e['span'][0] <= e['span'][1] <= e['view'][1]): bad.append(e['id'] + ': 기간')
            if not e['span'][0] <= e['at'] <= e['span'][1]: bad.append(e['id'] + ': 커서가 기간 밖')
        for o in [e['place']] if e['place'] else []:
            if not (-90 <= o['lat'] <= 90 and -180 <= o['lon'] <= 180) or o['certainty'] not in ('exact', 'approx', 'inferred'): bad.append(e['id'] + ': 좌표')
    if not any(e.get('est') for e in st['events']) or any(q['k'] != 'est' for e in st['events'] if e.get('est') for q in e['text']): bad.append('시나리오의 모든 문장은 est 이다')
    for s in ids:
        if s not in used: bad.append('쓰지 않은 출처 ' + s)
    hi = pr['why']['all-time-high']
    if pr['daily'][hi] < max(pr['brent']['v']): bad.append('최고가가 월평균보다 낮다')
    return bad
def lanes(pt):
    im = Image.open(os.path.join(R, 'one-earth/tex/country-id.png')).convert('RGB').split()[0]; W, H0 = im.size; px = im.load(); bad = []
    for l in pt['lanes']:
        hit = []
        for a, b in zip(l['p'], l['p'][1:]):
            n = max(2, int(math.hypot(a[0] - b[0], a[1] - b[1]) * 12))
            for i in range(n + 1):
                x, y = (a[k] + (b[k] - a[k]) * i / n for k in (0, 1))
                if 32.2 < x < 32.75 and 29.7 < y < 31.35: continue   # 수에즈 운하
                if 103.3 < x < 104.4 and 1.1 < y < 1.32 or -5.75 < x < -5.3 and 35.9 < y < 36.02: continue   # 싱가포르 해협, 지브롤터 해협. 폭이 그림의 한 칸(약 10km)과 비슷해 뭍과 나뉘지 않는다
                if px[int((x + 180) / 360 * W) % W, int((90 - y) / 180 * H0)]: hit.append((round(x, 2), round(y, 2)))
        if hit: bad.append(f'항로 {l["id"]}가 땅을 지난다 {len(hit)}점 {hit[:3]} … {hit[-1]}')
    ends = {l['id']: (l['p'][0], l['p'][-1]) for l in pt['lanes']}
    if not ends['gulf'][1] == ends['east'][0] == ends['west'][0] == ends['cape'][0]: bad.append('항로가 한 점에서 만나지 않는다')
    for p in pt['points']:
        if not any([p['lon'], p['lat']] == q or math.hypot(p['lon'] - q[0], p['lat'] - q[1]) < .08 for l in pt['lanes'] for q in l['p']): bad.append(p['id'] + ': 항로가 핀을 지나지 않는다')
    return bad
if __name__ == '__main__':
    D = [J(f) for f in ('story.json', 'points.json', 'sources.json', 'prices.json')]; bad = check(*D) + lanes(D[1])
    if subprocess.run([sys.executable, os.path.join(H, 'tools/build_prices.py'), '--check'], capture_output=True).returncode: bad.append('prices.json 이 원본과 다르다')
    if '--selftest' in sys.argv:   # 일부러 어긴 예가 모두 걸려야 한다
        def hurt(f): d = copy.deepcopy(D); f(d); return bool(set(check(*d) + lanes(d[1])) - set(bad))
        T = {'빈칸': lambda d: d[0]['events'][0]['title'].__setitem__(2, ''), '섞임': lambda d: d[0]['events'][0]['title'].__setitem__(4, '石油危機與價格'), '출처 없음': lambda d: d[0]['events'][1]['text'][0].update(s=[]), '직접 적은 가격': lambda d: d[0]['events'][2]['text'][1]['t'].__setitem__(0, '36달러였다'), '없는 달': lambda d: d[0]['events'][2]['text'][1].update(t=[x.replace('1990-07', '2031-07') for x in d[0]['events'][2]['text'][1]['t']]), '[추정] 빠짐': lambda d: d[1]['points'][0]['text'][0].update(k='fact'), '단정': lambda d: d[0]['events'][3]['text'][0]['t'].__setitem__(0, '전적으로 투기 탓이다'), '표와 다른 값': lambda d: d[1]['points'][2]['flow'].__setitem__(5, 1.0), '땅 위의 항로': lambda d: d[1]['lanes'][1]['p'].__setitem__(3, [78.0, 20.0])}
        for k, f in T.items():
            v = hurt(f); print(('  ✓ ' if v else '  ✗ ') + '자가 점검: ' + k); bad += [] if v else ['자가 점검 ' + k]
    print('\n'.join('  ✗ ' + b for b in bad) or '자료 검사 통과: 사건 %d · 길목 %d · 출처 %d · 문장 %d × 5개국어' % (len(D[0]['events']), len(D[1]['points']), len(D[2]['list']), len(list(texts(D[0], D[1]))))); sys.exit(1 if bad else 0)
