#!/usr/bin/env python3
"""One Earth 박물관의 전시 자료를 만든다. 저장소 맨 위에서: python3 one-earth/tools/build_items.py [--check]

새 사실을 여기서 적지 않는다. 글과 연도는 이미 공개된 원본에서 읽고, 이 파일에는 '무엇을 어느 칸에 넣는가'와 좌표만 적는다.
  유적/건축  assets/monuments/data/*.json(글은 assets/heritage/heritage.json) · 세계 10대 건축물 · 사라진 고대 도시 · 내 연표의 유적
  그림/미술  one-earth/data/art.json(사람이 2027-01-02에 확인) · 100대 발명의 동굴 벽화
  박물관     위 그림들이 지금 걸려 있는 곳. 이름과 도시는 art.json 의 '곳'에서, 설명은 걸려 있는 작품의 제목에서 만든다(새로 적는 사실 없음)
  문학       one-earth/data/literary.json(tools/pull_literary.py 가 가지 feat/literary-atlas 에서 옮긴 장소)
  전투       내 연표에서 갈래가 전쟁인 사건 · 세계 12대 해전
  과학       100대 발명 · 전기의 밤 · 훈민정음
  탐험       내 연표의 항해 · 인류 최초의 대양 횡단 · 인류 대이동 · 등반의 역사
여행 모드의 랜드마크(lm)는 아래 LM 목록이다. 건설 과정이 있는 여섯 점의 연도와 글은 one-earth/data/build.json 에 따로 있다
  고친 것    one-earth/data/edits.json(허브 assets/usan-master 가 지도와 영상에도 같은 값을 얹는다)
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
for a in rd('one-earth/data/art.json')['items']: add('art-' + a['id'], 'art', a['lon'], a['lat'], a['year'], a['source'], a['certainty'], a['t'], a['y'], a['p'], a['d'], country=a['country'])
# 화면의 배지 '문학적 가상': 이야기가 지어낸 곳이거나, 이야기 속 사건의 자리를 바다나 들에 어림해 놓은 곳. 저마다 설명 글(d)에 그렇게 적혀 있는 것만 고른다.
# 소설에 나와도 실제로 있는 곳(런던, 샤토 디프)은 '실재', 실제 사건의 자리를 두고 의견이 갈리는 곳(적벽, 장판파)은 '추정'으로 둔다
FICTION = {'moby-dick', 'nautilus'} | {'lit-' + i for i in ('odyssey-aeaea odyssey-cyclops odyssey-lotus odyssey-ogygia odyssey-scheria odyssey-scylla odyssey-sirens odyssey-thrin monte-cristo-auteuil monte-cristo-cave monte-cristo-helder moby-dick-japan moby-dick-midatl moby-dick-offing moby-dick-verde twenty-thousand-leagues-coral eighty-days-medicine treasure-island-atlantic treasure-island-hall treasure-island-home treasure-island-inn').split()}
assert not FICTION - {b['id'] for b in rd('one-earth/data/literary.json')['items'] if b['certainty'] == 'inferred'}
for b in rd('one-earth/data/literary.json')['items']: add(b['id'], 'literature', b['lon'], b['lat'], b['year'], b['source'], b['certainty'], b['t'], b['y'], b['p'], b['d'], h=b.get('h'), m=b.get('m'), fiction=int(b['id'] in FICTION), country=b.get('country'))

# ───── 박물관 ───── 그림이 걸려 있는 곳. 교회와 궁전의 벽화, 석굴, 도서관은 박물관으로 적지 않는다
MUS = {'inwang': 'korea', 'qingming': 'palace', 'nightwatch': 'rijks', 'pearl': 'mauritshuis', 'meninas': 'prado', 'guernica': 'sofia', 'scream': 'oslo', 'monalisa': 'louvre', 'starry': 'moma'}; HAVE = ['이 지구본에 실은 소장품: %s', 'On this globe: %s', 'この地球儀で見られる所蔵品：%s', '本地球儀收錄的館藏：%s', '本地球仪收录的馆藏：%s']
def split(l, s):   # '프랑스 파리, 루브르 박물관' → (이름, 도시). 영어는 이름이 앞에 온다
    a, b = re.split(r', |、|，', s, maxsplit=1); a, b = (a, b) if l == 1 else (b, a); return re.sub(r'^Collection of the | 소장$|(?<=館)[蔵藏]$|(?<=馆)藏$', '', a), b   # '… 소장'은 그림의 곳에만 쓰는 말이다
for a in rd('one-earth/data/art.json')['items']:
    if a['id'] in MUS: q = [split(n, x) for n, x in enumerate(a['p'])]; add('mus-' + MUS[a['id']], 'museum', a['lon'], a['lat'], 2026, a['source'], a['certainty'], [x[0] for x in q], NO, [x[1] for x in q], [HAVE[n] % a['t'][n] for n in range(5)], country=a['country'], noyear=1)

# ───── 여행 모드의 랜드마크 ───── 지금도 서 있고 멀리서 알아보는 건축물. 나머지 유적은 '문화재'로 켜고 끈다
LM = set('giza parthenon colosseum arch-pantheon petra angkor machu notredame taihe greatwall geunjeong arch-taj arch-sagrada her-eiffel-tower her-pisa-tower her-big-ben her-statue-of-liberty her-hagia-sophia her-dome-of-rock her-arc-de-triomphe her-brandenburg her-spasskaya her-florence-duomo her-belem-tower her-sungnyemun her-versailles her-winter-palace her-independence-gate'.split()); M3 = {'arch-pantheon': 'pantheon', 'her-eiffel-tower': 'eiffel'}; assert LM <= SEEN.keys() and not LM - {q[0]['id'] for q in ITEMS if q[0]['category'] == 'heritage'}, LM - SEEN.keys()
for q in ITEMS:
    if q[0]['id'] in LM: q[0]['lm'] = 1
    if q[0]['id'] in M3: q[0]['m'] = M3[q[0]['id']]

# ───── 고친 것 ───── one-earth/data/edits.json(사람이 승인한 것만). 고치기 전 값이 원본과 다르면 멈춘다. 검사와 작품으로 퍼뜨리는 일은 scripts/build_master.py
for i, e in rd('one-earth/data/edits.json')['edits'].items():
    n = next((n for n, q in enumerate(ITEMS) if q[0]['id'] == i), None)
    if n is None: sys.exit('edits.json: 없는 항목 ' + i)
    q = list(ITEMS[n]); it = q[0] = dict(q[0]); c0 = country(it['lon'], it['lat'])
    for k, v in e['set'].items():
        now = it[k] if k in ('lat', 'lon') else q[{'t': 1, 'y': 2, 'd': 4}[k]]
        if (list(now) if isinstance(now, (list, tuple)) else now) != e['was'][k]: sys.exit('edits.json: %s 의 %s 원본이 그사이 바뀌었습니다: %s' % (i, k, now))
        if k in ('lat', 'lon'): it[k] = v
        else: q[{'t': 1, 'y': 2, 'd': 4}[k]] = v
    if country(it['lon'], it['lat']) != c0: sys.exit('edits.json: %s 를 옮긴 자리의 나라가 달라집니다. 원본(build_items.py)에서 고쳐 주세요' % i)
    ITEMS[n] = tuple(q)
ITEMS.sort(key=lambda q: (q[0]['year'], q[0]['id'])); out = {}
out['items.json'] = '{"_":"one-earth/tools/build_items.py 가 만든다. 손으로 고치지 않는다","schema":"usannote.place/1","items":[\n' + ',\n'.join(json.dumps(q[0], ensure_ascii=False, separators=(',', ':')) for q in ITEMS) + '\n]}\n'
for n, l in enumerate(LANG): out['text-%s.json' % l] = '{\n' + ',\n'.join(json.dumps(q[0]['id']) + ':' + json.dumps([q[1][n], q[2][n], q[3][n], q[4][n]], ensure_ascii=False, separators=(',', ':')) for q in ITEMS) + '\n}\n'
bad = 0
for f, s in out.items():
    p = os.path.join(HERE, f)
    if '--check' in sys.argv:
        if not os.path.exists(p) or open(p, encoding='utf-8').read() != s: bad += 1; print('원본과 다름: one-earth/data/' + f)
    else: open(p, 'w', encoding='utf-8').write(s)
import collections; print(len(ITEMS), '점', dict(collections.Counter(q[0]['category'] for q in ITEMS)), len({q[0]['country'] for q in ITEMS}), '곳', dict(collections.Counter(q[0]['certainty'] for q in ITEMS))); sys.exit(1 if bad else 0)
