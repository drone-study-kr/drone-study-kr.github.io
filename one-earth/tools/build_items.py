#!/usr/bin/env python3
"""One Earth 박물관의 전시 자료를 만든다. 저장소 맨 위에서: python3 one-earth/tools/build_items.py [--check]

새 사실을 여기서 적지 않는다. 글과 연도는 이미 공개된 원본에서 읽고, 이 파일에는 '무엇을 어느 칸에 넣는가'와 좌표만 적는다.
  유적/건축  assets/monuments/data/*.json(글은 assets/heritage/heritage.json) · 세계 10대 건축물 · 사라진 고대 도시 · 내 연표의 유적
  그림/미술  one-earth/data/art.json(사람의 확인이 필요한 새 글) · 100대 발명의 동굴 벽화
  문학       one-earth/data/literary.json(tools/pull_literary.py 가 가지 feat/literary-atlas 에서 옮긴 장소)
  전투       내 연표에서 갈래가 전쟁인 사건 · 세계 12대 해전 · one-earth/data/air.json(공중전 3점, 사람의 확인이 필요한 새 글)
             갈래(subCategory 육상전·해전·공중전), 3D 장면(d3), 대표 전투(star)는 이 파일의 '전투의 갈래'에 적는다
  과학       100대 발명 · 전기의 밤 · 훈민정음
  탐험       내 연표의 항해 · 인류 최초의 대양 횡단 · 인류 대이동 · 등반의 역사
나오는 파일: one-earth/data/items.json(좌표 메타) · text-<언어>.json(제목, 때, 곳, 설명). 칸의 뜻은 one-earth/SCHEMA.md
--check 는 만들지 않고 지금 파일이 원본과 같은지만 본다"""
import json, math, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); HERE = os.path.join(ROOT, 'one-earth/data'); LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
rd = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))

# ───── 나라 찾기 ─────
WORLD = rd('one-earth/data/world.json'); COUNTRY = rd('one-earth/data/countries.json'); S, T0 = WORLD['transform']['scale'], WORLD['transform']['translate']; ARC = []
for a in WORLD['arcs']:
    x = y = 0; o = []
    for p in a: x += p[0]; y += p[1]; o.append((x * S[0] + T0[0], y * S[1] + T0[1]))
    ARC.append(o)
def ring(R):
    o = []
    for i in R: L = ARC[i] if i >= 0 else ARC[~i][::-1]; o += L[1:] if o else L
    return o
POLY = [(c, [ring(r) for r in p]) for c, ps in WORLD['c'] for p in ps]; BOX = [(min(x for x, _ in p[0]), min(y for _, y in p[0]), max(x for x, _ in p[0]), max(y for _, y in p[0])) for _, p in POLY]
def inside(x, y, R):
    c = False
    for (ax, ay), (bx, by) in zip(R, R[1:] + R[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: c = not c
    return c
def near(x, y, R):
    k = math.cos(math.radians(y)); b = 1e9
    for (ax, ay), (bx, by) in zip(R, R[1:] + R[:1]):
        dx, dy = (bx - ax) * k, by - ay; px, py = (x - ax) * k, y - ay; L = dx * dx + dy * dy; t = max(0, min(1, (px * dx + py * dy) / L)) if L else 0; b = min(b, math.hypot(px - t * dx, py - t * dy))
    return b * 111.2
SEA = 'XZ'   # 공해와 바다. UN/LOCODE 의 국제 수역 코드
JER = 'XJ'   # 예루살렘. 지위가 정해지지 않아 어느 나라로 적지 않고, 이스라엘과 팔레스타인 두 목록에 함께 보인다(also)
def country(lon, lat, km=45):
    if abs(lon - 35.235) < .05 and abs(lat - 31.778) < .05: return JER
    hit = [c for (c, p), b in zip(POLY, BOX) if b[0] <= lon <= b[2] and b[1] <= lat <= b[3] and inside(lon, lat, p[0]) and not any(inside(lon, lat, h) for h in p[1:])]
    if hit: return hit[-1]
    d = sorted((near(lon, lat, p[0]), c) for (c, p), b in zip(POLY, BOX) if b[0] - 2 <= lon <= b[2] + 2 and b[1] - 2 <= lat <= b[3] + 2)
    return d[0][1] if d and d[0][0] <= km else SEA

ITEMS, SEEN = [], {}
def add(id, cat, lon, lat, year, src, cert, t, y, p, d, **k):
    lon = (lon + 180) % 360 - 180; assert id not in SEEN, id; SEEN[id] = 1; assert len(t) == len(y) == len(d) == 5 and len(p) == 5, id
    it = {'id': id, 'lat': round(lat, 4), 'lon': round(lon, 4), 'country': k.pop('country', None) or country(lon, lat), 'category': cat, 'year': int(math.floor(year)), 'source': src, 'certainty': cert}
    if it['country'] == JER: it['also'] = ['IL', 'PS']
    it.update({a: b for a, b in k.items() if b}); ITEMS.append((it, t, y, p, d))
NO = [''] * 5; PLC = rd('one-earth/data/places.json')['items']; KTX = rd('one-earth/data/korea-text.json')['items']
def cut(s):   # 이어지는 이야기에서 앞의 두 문장만
    q = re.split(r'(?<=[。])|(?<=[a-z가-힣\)"”’]\.)\s', s); return ('' if '。' in s else ' ').join([x for x in q if x][:2])
def book(slug):
    w = rd('assets/wordbook/%s.json' % slug); return {i['id']: ([l['t'] for l in i['l']], [l['y'] for l in i['l']], [l['s'] for l in i['l']]) for i in w['items']}
def place(slug, id):  # 설명 첫 줄의 [곳]
    w = next(i for i in rd('assets/wordbook/%s.json' % slug)['items'] if i['id'] == id); return [l['d'][0][0] if isinstance(l['d'][0], list) and len(l['d'][0]) == 1 else '' for l in w['l']]

# ───── 모형 12점 ───── 지구본 위에 서는 것. 이름과 설명은 중앙 전시(museum-lobby/exhibits.js)와 같은 원본을 읽는다
ARCH, LOST, NAV = 'world-architecture-3d', 'lost-cities-10-3d', 'naval-battles-12-3d'; AR, LO = book(ARCH), book(LOST); XS = open(os.path.join(ROOT, 'museum-lobby/exhibits.js'), encoding='utf-8').read()
def xname(id, key):
    m = re.search(r"\{ id: '%s'.*?\b%s: (\[[^\]]*\])" % (id, key), XS); return json.loads(re.sub(r"(?<![\w’])'|'(?![\w])", '"', m.group(1)))
def arch(id, n, lon, lat, **k): t, y, d = AR[id]; add('arch-' + id if 'm' not in k else k['m'], 'heritage', lon, lat, k.pop('year'), 'usn:%s#%d' % (ARCH, n), 'exact', k.pop('t', t), y, place(ARCH, id), d, h='museum/%s.html?scene=%d' % (ARCH, n), **k)
arch('colosseum', 2, 12.4922, 41.8902, year=80, m='colosseum'); arch('giza', 1, 31.1342, 29.9792, year=-2560, m='giza', t=xname('giza', 'n')); arch('parthenon', 4, 23.7267, 37.9715, year=-438, m='parthenon')
arch('angkor', 6, 103.867, 13.4125, year=1150, m='angkor'); arch('forbidden', 7, 116.3908, 39.9158, year=1420, m='taihe'); arch('geunjeong', 8, 126.977, 37.5786, year=1867, m='geunjeong'); arch('notredame', 9, 2.3499, 48.853, year=1345, m='notredame')
arch('pantheon', 3, 12.4769, 41.8986, year=125); arch('taj', 5, 78.0421, 27.1751, year=1648); arch('sagrada', 10, 2.1744, 41.4036, year=2026)
def lost(s, n, lon, lat, year, **k): t, y, d = LO[s]; add(k.get('m') or 'lost-' + s, 'heritage', lon, lat, year, 'usn:%s#%d' % (LOST, n), 'exact', k.pop('t', t), y, k.pop('p', None) or PLC['%s#%s' % (LOST, s)], d, h='museum/%s.html?scene=%d' % (LOST, n), **k)
lost('s5', 6, 35.4517, 30.3222, -50, m='petra', t=xname('petra', 'n'), p=xname('petra', 'pl')); lost('s10', 11, -72.545, -13.1631, 1450, m='machu', t=xname('machu', 'n'), p=xname('machu', 'pl'))
add('greatwall', 'heritage', 116.0169, 40.3543, 1505, 'usn:museum-lobby#greatwall', 'approx', xname('greatwall', 'n'), NO, xname('greatwall', 'pl'), xname('greatwall', 'd'), m='greatwall', noyear=1)

# 사라진 고대 도시의 제목은 도시 이름이 아니라 장면 제목이다. 본문의 첫 문장에 도시가 나온다
for s, n, lon, lat, y in (('s1', 2, 32.828, 37.667, -7100), ('s2', 3, 68.138, 27.329, -2500), ('s3', 4, 44.4215, 32.5435, -575), ('s4', 5, 30.13, 31.31, -600), ('s6', 7, 14.4875, 40.7497, 79), ('s7', 8, -98.8438, 19.6925, 400), ('s8', 9, -89.6237, 17.222, 730), ('s9', 10, 30.9335, -20.2674, 1300)): lost(s, n, lon, lat, y)

# ───── 유적 · 유물 모형 자료 ─────
HER = rd('assets/heritage/heritage.json')['items']
MOVE = {'caravel': 'exploration', 'nao-santa-maria': 'exploration', 'nao-victoria': 'exploration', 'quanzhou-ship': 'exploration', 'east-indiaman': 'exploration', 'trebuchet': 'battle', 'mark1-tank': 'battle', 'u-boat': 'battle', 'carrier': 'battle', 'longues-battery': 'battle'}
DUP = {'parthenon', 'colosseum', 'giza-pyramids', 'machu-picchu', 'pantheon'}   # 위에서 이미 넣은 것
GUESS = {'ark', 'tabernacle', 'solomon-temple', 'alx-library', 'jeongnimsa-pagoda-x'}; ROUGH = {'alx-alexandria', 'lydian-coin', 'jiaozi', 'florin', 'east-indiaman', 'caravel', 'nao-santa-maria', 'nao-victoria', 'quanzhou-ship', 'trebuchet', 'mark1-tank', 'u-boat', 'carrier', 'karakorum', 'balhae-lantern'}
for f in sorted(os.listdir(os.path.join(ROOT, 'assets/monuments/data'))):
    slug = f[:-5]
    for m in rd('assets/monuments/data/' + f)['items']:
        i = m['m']
        if i in DUP or 'her-' + i in SEEN: continue
        H = HER[i]; add('her-' + i, MOVE.get(i, 'heritage'), m['ll'][0], m['ll'][1], m['y'], 'usn:%s#%s' % (slug, i), 'inferred' if i in GUESS else 'approx' if i in ROUGH else 'exact', H['n'], H['y'], NO, H['t'], h='%s.html?scene=%d' % (slug, m['s'] + 1) if not slug.startswith('silkroad') else 'museum/%s.html' % slug)

# ───── 내 연표 ─────
EV = rd('assets/my-timeline/events.json'); TX = [rd('assets/my-timeline/text-%s.json' % l) for l in LANG]; WORK = {w['k']: w['slug'] for w in EV['works']}
def ev(i, cat, cert='approx', **k):
    e = EV['ev'][i]; t = [x[i] for x in TX]; n = e[3]; slug = next((WORK[k] for k in (i[0],) if k in WORK), 'history-map'); add('ev-' + i, cat, e[4], e[5], e[0], 'usn:%s#%s' % (slug, i), cert, [a[0] for a in t], [a[1] for a in t], NO, [a[2] or KTX[i][n2 - 1] for n2, a in enumerate(t)], h='%s.html' % slug + ('?scene=%d' % n if n else ''), **k)
# 전투가 아닌 것(선전포고, 조약, 집결, 출발)과 다른 자료에 이미 있는 같은 사건은 넣지 않는다
SKIP = set('os1b os1c os1e os3b os4d os5c os7a ts1d ts2e ts3e ts5b ts5e ts9b ts9d ts10a ts10e as1e as2a k60 k70 as4b as6a as7c as8c cs2a cs4a cs4d cs7c cs7d cs7e cs7f xs1e rs4b rs5b rs10c rs1e hj3a hn4c rs10e cs8g rs4a hc2b hc2d os5a ts6c ts6d'.split())
UNSURE = {'he4a', 'he5a', 'he8a', 'k40', 'as7c', 'rs1c', 'rs4d', 'as8a'}   # 정확한 자리에 여러 의견이 있는 싸움터
BORDER = {'xs2a': {'country': 'ES'}, 'xs2b': {'country': 'EH'}}   # 세우타는 지금 스페인 땅, 보자도르곶은 서사하라
for i, e in EV['ev'].items():
    if e[1] == 'w' and i not in SKIP: ev(i, 'battle', 'inferred' if i in UNSURE else 'approx', **BORDER.get(i, {}))
    elif e[1] == 't' and i[:2] == 'xs': ev(i, 'exploration', **BORDER.get(i, {}))
for i in ('k01', 'k02', 'k03', 'k04', 'k05', 'k06', 'k07', 'he2c', 'k30', 'k36', 'k47', 'k69', 'k96', 'vs6a', 'vs4b'): ev(i, 'heritage')
ev('k83', 'science')

# 공중전: 내 연표에 없는 것 셋. 글은 one-earth/data/air.json(사람의 확인이 필요한 새 글)
for a in rd('one-earth/data/air.json')['items']: add('air-' + a['id'], 'battle', a['lon'], a['lat'], a['year'], a['source'], a['certainty'], a['t'], a['y'], a['p'], a['d'], country=a['country'], new=1)

# ───── 해전, 발명, 전기, 대양 횡단, 인류 대이동, 등반 ─────
NB = book(NAV); NL = [('salamis', 23.56, 37.95, -480), ('actium', 20.7, 38.93, -31), ('chibi', 113.6, 29.9, 208), ('lepanto', 21.1, 38.25, 1571), ('armada', 1.95, 51.05, 1588), ('hansando', 128.47, 34.79, 1592), ('myeongnyang', 126.31, 34.57, 1597), ('trafalgar', -6.2, 36.25, 1805), ('tsushima', 129.9, 34.35, 1905), ('jutland', 5.9, 56.9, 1916), ('midway', -178.5, 30.5, 1942), ('leyte', 125.3, 10.9, 1944)]
for n, (i, lon, lat, y) in enumerate(NL, 1): t, yy, d = NB[i]; w = next(q for q in rd('assets/wordbook/%s.json' % NAV)['items'] if q['id'] == i); add('naval-' + i, 'battle', lon, lat, y, 'usn:%s#%d' % (NAV, n), 'inferred' if i == 'chibi' else 'approx', t, yy, place(NAV, i), [cut(next(x[1] for x in l['d'] if isinstance(x, list) and re.match(r'1\. ', x[0]))) for l in w['l']], h='museum/%s.html?scene=%d' % (NAV, n))
INV = 'museum/100-inventions-3d.html'; src = open(os.path.join(ROOT, INV), encoding='utf-8').read(); IB = book('100-inventions-3d'); n = 0
for m in re.finditer(r'\{k:"([a-z0-9]+)",c:\d+,t:"[^"]*",v:[^,]+,v2:[^,]+,y:([-\de.]+),lat:([-\d.]+),lng:([-\d.]+),p:\[[\d,]*\],n:\[[^\]]*\],w:(\[[^\]]*\])', src):
    k = m.group(1); n += 1; t, yy, d = IB[k]; add('inv-' + k, 'art' if k == 'cave' else 'science', float(m.group(4)), float(m.group(3)), float(m.group(2)), 'usn:100-inventions-3d#%s' % k, 'approx', t, yy, json.loads(m.group(5)), d, h=INV + '?scene=%d' % n)
assert n == 100, n
def film(slug, rows, cat, pre, cert):
    b = book(slug)
    for s, lon, lat, y in rows: t, yy, d = b[s]; add(pre + s, cat, lon, lat, y, 'usn:%s#%s' % (slug, s), cert.get(s, cert['']), t, yy, PLC.get('%s#%s' % (slug, s), NO), d, h='museum/%s.html?scene=%d' % (slug, int(s[1:]) + 1))
film('earth-at-night-3d', [('s1', -74.006, 40.708, 1882), ('s2', 21.23, 45.75, 1884), ('s3', 126.977, 37.58, 1887), ('s5', -74.0, 40.72, 1965), ('s7', 77.23, 28.67, 2012)], 'science', 'night-', {'': 'approx'})
film('first-ocean-crossings-3d', [('s0', 129.3, -12.6, -58000), ('s1', 178.0, -17.8, -1000), ('s2', 46.8, -18.8, 700), ('s3', -55.55, 51.585, 1021), ('s4', -156.4, 20.4, 1250), ('s5', -138.8, -9.4, 1200), ('s7', 144.8, 13.5, 1521), ('s8', -6.4, 36.8, 1522), ('s9', -99.9, 16.9, 1565), ('s10', -149.5, -17.6, 1976)], 'exploration', 'ocean-', {'': 'approx', 's0': 'inferred', 's2': 'inferred', 's5': 'inferred', 's3': 'exact'})
MI = book('human-migration-3d'); film('human-migration-3d', [(s, *v) for s, v in {'s0': (36, 4, -68000), 's1': (43.3, 12.6, -61000), 's2': (132.9, -12.5, -58000), 's3': (25.4, 42.9, -43000), 's4': (138.5, 36.6, -36000), 's5': (135.4, 70.7, -30000), 's6': (-170, 65, -19000), 's7': (-106.3, 32.9, -20000), 's8': (-68.5, -54, -8500), 's9': (178.5, -18, -1000), 's10': (174, -41, 1300)}.items() if s in MI], 'exploration', 'migr-', {'': 'inferred'})
MO = book('mountaineering-3d')
for n, s, lon, lat, y in ((1, 'montblanc', 6.8652, 45.8326, 1786), (2, 'northeast', 86.925, 28.02, 1924), (3, 'everest', 86.925, 27.9881, 1953)): t, yy, d = MO[s]; add('climb-' + s, 'exploration', lon, lat, y, 'usn:mountaineering-3d#%s' % s, 'exact' if s != 'northeast' else 'approx', t, yy, NO, d, **{'montblanc': {'country': 'FR', 'also': ['IT']}, 'everest': {'country': 'NP', 'also': ['CN']}}.get(s, {}), h='specials/mountaineering-3d.html?scene=%d' % n)

# ───── 그림 · 문학 ─────
for a in rd('one-earth/data/art.json')['items']: add('art-' + a['id'], 'art', a['lon'], a['lat'], a['year'], a['source'], a['certainty'], a['t'], a['y'], a['p'], a['d'], country=a['country'], new=1)
# 화면의 배지 '문학적 가상': 이야기가 지어낸 곳이거나, 이야기 속 사건의 자리를 바다나 들에 어림해 놓은 곳. 저마다 설명 글(d)에 그렇게 적혀 있는 것만 고른다.
# 소설에 나와도 실제로 있는 곳(런던, 샤토 디프)은 '실재', 실제 사건의 자리를 두고 의견이 갈리는 곳(적벽, 장판파)은 '추정'으로 둔다
FICTION = {'moby-dick', 'nautilus'} | {'lit-' + i for i in ('odyssey-aeaea odyssey-cyclops odyssey-lotus odyssey-ogygia odyssey-scheria odyssey-scylla odyssey-sirens odyssey-thrin monte-cristo-auteuil monte-cristo-cave monte-cristo-helder moby-dick-japan moby-dick-midatl moby-dick-offing moby-dick-verde twenty-thousand-leagues-coral eighty-days-medicine treasure-island-atlantic treasure-island-hall treasure-island-home treasure-island-inn').split()}
assert not FICTION - {b['id'] for b in rd('one-earth/data/literary.json')['items'] if b['certainty'] == 'inferred'}
for b in rd('one-earth/data/literary.json')['items']: add(b['id'], 'literature', b['lon'], b['lat'], b['year'], b['source'], b['certainty'], b['t'], b['y'], b['p'], b['d'], h=b.get('h'), m=b.get('m'), fiction=int(b['id'] in FICTION), country=b.get('country'))

# ───── 전투의 갈래 ───── subCategory: land 육상전 · sea 해전 · air 공중전. 모든 전투가 셋 가운데 꼭 하나다
# 기준은 그 글이 다루는 싸움이 벌어진 곳이다. 배로 건너가 뭍에서 싸운 상륙전과 섬·항구의 공성전은 육상전, 물 위의 싸움과 해상 봉쇄·군함은 해전, 하늘에서 벌인 싸움과 폭격은 공중전
SEAS = {'naval-' + q[0] for q in NL} | {'ev-k40', 'ev-he8b', 'ev-k76', 'ev-hc2e', 'ev-os3d', 'ev-os5b', 'ev-ts5d', 'ev-ts6b', 'her-u-boat', 'her-carrier'}   # 백강 · 기벌포(676) · 진포 · 노량 · 다르다넬스 봉쇄 · 북해 봉쇄 · 쿠안탄 · 산호해 · U보트 · 항공모함
AIRS = {'ev-ts3a', 'ev-ts3b', 'ev-ts3c', 'ev-ts3d', 'ev-ts5a', 'ev-ts6a', 'ev-ts10b', 'air-red-baron', 'air-mig-alley', 'air-six-day-war'}   # 영국 본토 항공전 넷 · 진주만 · 둘리틀 공습 · 원자폭탄 투하 · 붉은 남작 · 미그 회랑 · 6일 전쟁
# 전투가 나오는 3D 장면(d3). 영상은 '몇 장면의 몇째 사건'으로 적고 시작하는 초는 영상의 시각표에서 셈한다(다섯 언어가 같다). 시각표를 고치면 이 파일을 다시 돌린다
# 영상의 사건과 연도(4년 안. 항공모함은 취역한 해로 적혀 있다)와 자리(150km 안, 넷째 값이 있으면 그 안)가 맞지 않으면 멈춘다
def film3(f):
    if f != 'roman-empire-3d': return rd(f[:-3] + '-timeline.json')
    s = open(os.path.join(ROOT, f + '.html'), encoding='utf-8').read(); k = 'window.__SCENE_TIMELINE||'; return json.JSONDecoder().raw_decode(s, s.index(k) + len(k))[0]
def beats(f):
    tl = film3(f); t, o = (tl.get('hook') or {}).get('dur', 0), {}
    for n, c in enumerate(tl['scenes'], 1):
        B, a = c['beats'], c.get('intro'); a = 3.2 if a is None else a; x, W = t + a, sum(b.get('w') or 1 for b in B)
        for m, b in enumerate(B, 1): x = t + b['at'] if b.get('at') is not None else x; o[n, m] = (x, b); x += (c['dur'] - a) * (b.get('w') or 1) / W
        t += c['dur']
    return o
D3 = {
 'ww2-3d': {'ts1c': (1, 5), 'ts1e': (1, 4), 'ts2a': (2, 2), 'ts2c': (2, 3), 'ts2d': (2, 4), 'ts3a': (2, 5), 'ts3b': (2, 5), 'ts3c': (2, 5), 'ts3d': (2, 5), 'ts4a': (4, 1), 'ts4b': (4, 2), 'ts4c': (4, 3), 'ts4d': (4, 4), 'ts5a': (5, 2), 'ts5c': (5, 3), 'ts6a': (6, 1), 'ts6b': (6, 2), 'her-carrier': (6, 4, 320), 'ts7a': (7, 2), 'ts7b': (7, 2), 'ts7c': (7, 4), 'ts7e': (7, 5), 'ts8a': (9, 1), 'ts8b': (9, 1), 'ts8c': (9, 1), 'her-longues-battery': (9, 1), 'ts8e': (9, 4), 'ts9c': (10, 4), 'ts10b': (10, 6)},
 'ww1-3d': {'os1a': (1, 2), 'os2a': (3, 1), 'os2b': (3, 3), 'os2c': (3, 2), 'os2d': (3, 5, 300), 'os3a': (5, 3), 'os3c': (6, 3), 'os4a': (7, 1), 'os4b': (7, 3), 'her-mark1-tank': (7, 4), 'os4c': (6, 4, 160), 'her-u-boat': (8, 2, 1700), 'os7b': (10, 1), 'os7c': (10, 2)},   # U보트는 같은 일(1917년 무제한 잠수함전)을 대서양에서 보여 준다
 'korea-3d': {'k19': (2, 1), 'he1a': (2, 2), 'k25': (2, 3), 'he2b': (2, 4), 'he3b': (2, 6), 'he4a': (3, 1), 'he5a': (3, 2), 'he6a': (3, 3), 'he6b': (3, 3), 'he6c': (3, 3), 'he7a': (3, 4), 'he8b': (3, 5), 'k46': (4, 2), 'hn2c': (4, 6), 'hn4a': (5, 2), 'hn6d': (5, 4), 'k72': (5, 5), 'k73': (6, 1), 'k76': (6, 2), 'hc2a': (7, 1), 'k89': (7, 3), 'hc2c': (7, 4), 'hc2e': (7, 6), 'hc3b': (8, 1), 'k105': (8, 4), 'hc5d': (9, 5), 'hc7a': (10, 3), 'hc7b': (10, 4), 'hc7c': (10, 5), 'hc7d': (10, 6, 210), 'hc7e': (10, 7), 'hc8a': (10, 8)},
 'crusades-3d': {'cs1e': (1, 6), 'cs2b': (2, 2), 'cs2c': (2, 3), 'cs2d': (2, 4), 'cs2e': (2, 5), 'cs2f': (3, 2), 'cs2g': (3, 3), 'cs3b': (4, 1), 'cs3c': (4, 4), 'cs3e': (5, 4), 'cs4b': (6, 1), 'her-trebuchet': (6, 3), 'cs4c': (6, 5), 'cs5b': (7, 2), 'cs5c': (7, 3), 'cs6a': (8, 1), 'cs6c': (9, 2), 'cs6d': (9, 6), 'cs6e': (9, 7), 'cs7a': (10, 3)},
 'roman-empire-3d': {'rs1b': (1, 2), 'rs1c': (1, 3), 'rs1d': (1, 4), 'rs2a': (1, 6), 'rs2b': (2, 2), 'rs2c': (2, 3), 'rs2d': (2, 4), 'rs2e': (2, 5), 'rs3a': (3, 1), 'rs3b': (3, 2), 'rs3c': (3, 3), 'rs3d': (3, 4), 'rs4d': (4, 4), 'rs5d': (5, 4), 'rs6b': (6, 2), 'rs6c': (6, 3), 'rs6d': (6, 4), 'rs7a': (7, 1), 'rs8b': (8, 2), 'rs9a': (9, 1), 'rs9b': (9, 2), 'rs9c': (9, 3), 'rs9d': (9, 4), 'rs9e': (9, 5)}}
PIN3 = {'ev-rs1b'}   # 자리를 3D 영상의 핀에서 읽는 것. 베이는 내 연표(로마 제국 지도의 핀)에 42.9, 10.7 로 적혀 실제 자리 42.02, 12.40 과 170km 달라 사람의 승인으로 바로잡았다(2027-01-02)
WAR = {(2, 3), (6, 4), (7, 2), (9, 1)}   # 2차 세계대전 3D 에서 War Engine 무대가 서는 사건(덩케르크 · 미드웨이 · 스탈린그라드 · 노르망디). 울트라에서만 나오므로 그렇게 연다
SAME = {'naval-' + q[0] for q in NL} | {'ev-as4a', 'ev-as6b', 'ev-as7a', 'ev-xs1a'}   # 여는 작품(h)의 그 장면이 곧 3D 무대인 것: 12대 해전, 티레 · 가우가멜라 · 페르세폴리스, 1453년 공성전
# 대표 전투(star). 이 차례로 늘어선다. 모두 3D 장면이 있어야 한다
STAR = ['ev-ts8b', 'ev-rs2e', 'ev-as6b', 'ev-as4a', 'ev-rs2c', 'ev-cs2f', 'ev-xs1a', 'ev-he4a', 'ev-hn4a', 'ev-hc2c', 'ev-ts2c', 'ev-ts7b', 'ev-hc7c'] + ['naval-' + q[0] for q in NL] + ['ev-ts3d', 'ev-ts5a', 'ev-ts6a']
BAT = {q[0]['id']: q[0] for q in ITEMS if q[0]['category'] == 'battle'}; assert not SEAS & AIRS and not (SEAS | AIRS | SAME | set(STAR)) - BAT.keys(), (SEAS | AIRS | SAME | set(STAR)) - BAT.keys()
for i, it in BAT.items(): it['subCategory'] = 'sea' if i in SEAS else 'air' if i in AIRS else 'land'
for i in SAME: BAT[i]['d3'] = BAT[i]['h']
for f, M in D3.items():
    bt = beats(f)
    for i, v in M.items():
        it = BAT[i if i[:4] == 'her-' else 'ev-' + i]; s, b = bt[v[:2]]; (lon, lat) = b['pin']
        if it['id'] in PIN3: it.update(lat=round(lat, 4), lon=round(lon, 4), country=country(lon, lat))
        y = math.radians(it['lat']); km = 111.2 * math.hypot((lon - it['lon']) * math.cos(y), lat - it['lat'])
        assert 'd3' not in it and abs(b['year'] - it['year']) <= 4 and km <= (v[2] if len(v) > 2 else 150), (f, i, v, b['year'], it['year'], round(km)); it['d3'] = '%s.html?t=%.1f' % (f, math.ceil(s * 10 + .5) / 10) + ('&gfx=ultra' if f == 'ww2-3d' and v[:2] in WAR else '')
for n, i in enumerate(STAR, 1): assert BAT[i].get('d3'), i; BAT[i]['star'] = n

ITEMS.sort(key=lambda q: (q[0]['year'], q[0]['id'])); out = {}
out['items.json'] = '{"_":"one-earth/tools/build_items.py 가 만든다. 손으로 고치지 않는다","schema":"usannote.place/1","items":[\n' + ',\n'.join(json.dumps(q[0], ensure_ascii=False, separators=(',', ':')) for q in ITEMS) + '\n]}\n'
for n, l in enumerate(LANG): out['text-%s.json' % l] = '{\n' + ',\n'.join(json.dumps(q[0]['id']) + ':' + json.dumps([q[1][n], q[2][n], q[3][n], q[4][n]], ensure_ascii=False, separators=(',', ':')) for q in ITEMS) + '\n}\n'
bad = 0
for f, s in out.items():
    p = os.path.join(HERE, f)
    if '--check' in sys.argv:
        if not os.path.exists(p) or open(p, encoding='utf-8').read() != s: bad += 1; print('원본과 다름: one-earth/data/' + f)
    else: open(p, 'w', encoding='utf-8').write(s)
import collections; print(len(ITEMS), '점', dict(collections.Counter(q[0]['category'] for q in ITEMS)), len({q[0]['country'] for q in ITEMS}), '곳', dict(collections.Counter(q[0]['certainty'] for q in ITEMS)), '전투', dict(collections.Counter(i['subCategory'] for i in BAT.values())), '3D 장면', sum('d3' in i for i in BAT.values()), '대표', len(STAR)); sys.exit(1 if bad else 0)
