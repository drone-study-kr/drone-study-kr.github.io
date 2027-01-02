#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""홈 '통합 연표' 막대 자료 만들기 (규격 H09)

  python3 scripts/build_home_timeline.py           assets/home-timeline.json 과 그것을 부르는 index.html 의 ?v= 를 새로 쓴다
  python3 scripts/build_home_timeline.py --check   쓰지 않고, 저장된 파일이 지금 작품과 다르면 종료 코드 1

작품   : 저장소에 공개된 *-map.html · museum/*.html · specials/*-3d.html 전부. 새 작품을 합치면 다음 실행에서 저절로 들어온다
연도   : 지도는 홈 카드의 연도 칸(.meta), 3D 작품은 그 쪽의 소개 글(meta description)에 적힌 기간, 없으면 assets/wordbook/<작품>.json 의 장면 연도.
         여기에 연도를 손으로 적지 않는다. 틀리면 작품 쪽을 고친다
분류·색: assets/theme-map.json 의 works. 색 값은 이 자료에 넣지 않고 홈이 theme-map.json 에서 바로 읽는다
원본   : works/<작품>/meta.json 이 있고 status 가 public 이면 이름과 연도는 그 파일 것을 쓴다(scripts/register_work.py). 없는 작품은 아래 방법 그대로다
이름   : 홈 카드의 제목(5개국어). 왼쪽 칸에 길게 남는 것만 아래 SHORT 에 짧은 표기를 둔다. 말줄임표로 자르지 않는다

막대가 없는 작품은 OUT 에 까닭과 함께 적는다. 연도를 찾지 못했는데 OUT 에도 없으면 멈춘다
"""
import glob, hashlib, html, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
NOW = 2026                                               # 연표의 오른쪽 끝. '오늘'로 끝나는 작품이 여기까지 온다
FILE = 'assets/home-timeline.json'

# 막대를 그리지 않는 작품: 역사 연대가 없다
OUT = {
    'cosmic-zoom': '시간이 아니라 크기를 따라가는 작품',
    'storm-sea-showcase-3d': '시대를 정하지 않은 바다 장면',
    '20000-leagues-3d': '소설 속 이야기',
    'divine-comedy-3d': '소설(서사시) 속 이야기',
    'journey-to-the-west-3d': '소설 속 이야기',
}
# 왼쪽 칸의 짧은 표기(5개국어). 없으면 홈 카드의 제목 그대로
SHORT = {
    'alexander-map': ['알렉산드로스 대왕', 'Alexander’s Campaigns', 'アレクサンドロス大王', '亞歷山大大帝', '亚历山大大帝'],
    'money-power-map': ['돈의 권력', 'Money & Power', 'お金の権力', '金錢與權力', '金钱与权力'],
    '100-inventions-3d': ['인류 100대 발명품', '100 Inventions', '人類の100大発明', '人類百大發明', '人类百大发明'],
    'world-architecture-3d': ['세계 10대 건축물', 'Ten Great Buildings', '世界の名建築10', '世界十大建築', '世界十大建筑'],
    'silkroad-trade-3d': ['실크로드 교역', 'Silk Road Trade', 'シルクロード交易', '絲路貿易', '丝路贸易'],
    'human-migration-3d': ['인류 대이동', 'Human Migration', '人類の大移動', '人類大遷徙', '人类大迁徙'],
    'first-ocean-crossings-3d': ['최초의 대양 횡단', 'First Ocean Crossings', '人類初の大洋横断', '最初的跨洋航行', '最初的跨洋航行'],
    'earth-at-night-3d': ['전기가 바꾼 밤', 'Earth at Night', '電気が変えた夜', '電力改變的夜晚', '电力改变的夜晚'],
    'mass-extinctions-3d': ['5대 대멸종', 'Five Mass Extinctions', '五大絶滅', '五次大滅絕', '五次大灭绝'],
    'lost-cities-10-3d': ['사라진 고대 도시', 'Ten Lost Cities', '消えた古代都市', '消失的古城', '消失的古城'],
    'impact-to-humans-3d': ['충돌에서 인류까지', 'Impact to Humankind', '衝突から人類へ', '從撞擊到人類', '从撞击到人类'],
    'naval-battles-12-3d': ['세계 12대 해전', 'Twelve Sea Battles', '世界12大海戦', '世界十二大海戰', '世界十二大海战'],
    'world-civ-map': ['세계 4대 문명', 'Four Civilizations', '世界四大文明', '世界四大文明', '世界四大文明'],
    'mountaineering-3d': ['등반의 역사', 'History of Climbing', '登攀の歴史', '登山史', '登山史'],
    'chibi-battle-3d': ['적벽대전', 'Battle of Red Cliffs', '赤壁の戦い', '赤壁之戰', '赤壁之战'],
}
# 연도 앞에 붙는 말: 홈 카드에 '전승'이 적힌 작품
TRAD = ['전승 ', 'Trad. ', '伝承 ', '傳說 ', '传说 ']
AGO = ['%s년 전', '%s years ago', '%s年前', '%s年前', '%s年前']

NUM = r'(\d[\d,]*)'
DASH = r'\s*[~–—-]\s*'
BEFORE = r'년 전(?=$|[^가-힣]|부터|까지|의|에)'              # '1879년 전구' 는 몇 년 전이 아니다


def read(p):
    return open(os.path.join(ROOT, p), encoding='utf-8').read()


def n(s):
    return int(s.replace(',', ''))


def years(t):
    """한국어 글에서 연도를 모두 찾는다 → [(값, 몇 년 전으로 적었으면 그 수 · 아니면 None)]"""
    out, t = [], t.replace('年', '년')
    def take(rx, f):
        nonlocal t
        def g(m):
            out.extend(f(m)); return ' ' * len(m.group(0))
        t = re.sub(rx, g, t)
    ago = lambda v: (NOW - v, v)
    take(NUM + r'년?' + DASH + NUM + BEFORE, lambda m: [ago(n(m[1])), ago(n(m[2]))])
    take(NUM + BEFORE, lambda m: [ago(n(m[1]))])
    take(NUM + r'년 (?:뒤|동안|을|를)', lambda m: [])                       # 길이나 먼 뒷날은 연대가 아니다
    take(r'기원전 ' + NUM + r'세기', lambda m: [(-n(m[1]) * 100, None)])
    take(r'기원전 ' + NUM + r'년?' + DASH + r'(?!기원전|서기)' + NUM + r'년', lambda m: [(-n(m[1]), None), (-n(m[2]) if n(m[2]) < n(m[1]) else n(m[2]), None)])
    take(r'기원전 ' + NUM, lambda m: [(-n(m[1]), None)])
    take(r'(?<![\d,])(\d{2,4})' + DASH + r'(\d{2,4})년', lambda m: [(n(m[1]), None), (n(m[2]), None)])
    take(r'(?<![\d,])(\d{2,4})년', lambda m: [(n(m[1]), None)])
    if re.search('오늘|현재|공사 중', t):
        out.append((NOW, None))
    return out


def span(ys):
    return min(ys, key=lambda y: y[0]), max(ys, key=lambda y: y[0])


def meta_span(t):
    """홈 카드의 연도 칸: 'BC 509 ~ AD 476' · '전승 BC 2333 ~ AD 1953' · 'AD 1453 ~ AD 17C' → (시작, 끝, 끝 글)"""
    v = re.findall(r'(BC|AD) (\d+)(C?)', t)
    if re.fullmatch(r'\d+ ~ \d+', t):                         # 둘 다 서기인 '622 ~ 1258'
        v = [('AD', x, '') for x in t.split(' ~ ')]
    if len(v) != 2:
        sys.exit('홈 카드의 연도 칸을 읽지 못함: %r (BC 1 ~ AD 2 꼴로 적는다)' % t)
    val = [(-1 if e == 'BC' else 1) * int(x) * (100 if c else 1) for e, x, c in v]
    return val[0], val[1], v[1][1] + v[1][2]


def label(a, b, trad=False, end=None):
    """연도 글 5개국어. 서력은 언제나 BC · AD 를 앞에 붙이고, 둘이 같으면 한 번만 적는다"""
    (ya, ga), (yb, gb) = a, b
    era = lambda y: 'BC' if y < 0 else 'AD'
    tail = end or str(abs(yb))
    out = []
    for i in range(5):
        if ga and gb:
            s = AGO[i] % ('{:,}–{:,}'.format(ga, gb))
        elif ga:
            s = AGO[i] % '{:,}'.format(ga) + ' – AD ' + tail
        elif ya == yb:
            s = '%s %d' % (era(ya), abs(ya))
        else:
            s = '%s %d–%s%s' % (era(ya), abs(ya), '' if era(ya) == era(yb) else era(yb) + ' ', tail)
        out.append((TRAD[i] if trad else '') + s)
    return out


def titles(home):
    """홈 카드의 제목 5개국어"""
    T = {}
    for bm, body in re.findall(r'<li data-topic="\w+" data-bm="([^"]+)">(.*?)</h3>', home, flags=re.S):
        v = dict(re.findall(r'data-l="([^"]+)">([^<]*)<', body.split('<h3>')[-1]))
        if all(v.get(l) for l in LANGS):
            T[bm] = [html.unescape(v[l]) for l in LANGS]
    for art in re.findall(r'<article class="card acc c34".*?</article>', home, flags=re.S):
        bm, ko = re.search(r'data-bm="([^"]+)"', art)[1], html.unescape(re.search(r'<h3>([^<]*)', art)[1])
        v = [json.loads(x) for x in re.findall(r'"%s": ?("(?:[^"\\]|\\.)*")' % re.escape(ko), home)]
        if len(v) >= 4:
            T[bm] = [ko] + v[:4]                             # 홈의 번역표는 en · ja · zh-TW · zh-CN 차례다
    return T


def meta_of(k):
    """works/<작품>/meta.json. 없거나 아직 draft 면 None"""
    p = 'works/%s/meta.json' % k
    m = json.loads(read(p)) if os.path.exists(os.path.join(ROOT, p)) else None
    return m if m and m.get('status') == 'public' else None


def point(v):
    """meta.json 의 해: -753 또는 {"ago": 66000000} → (값, 몇 년 전)"""
    return (NOW - v['ago'], v['ago']) if isinstance(v, dict) else (v, None)


def build():
    home, theme = read('index.html'), json.loads(read('assets/theme-map.json'))['categories']
    cat = {w: k for k, c in theme.items() for w in c['works']}
    T, works, err = titles(home), [], []
    meta = {}
    for art in re.findall(r'<article class="card acc c34".*?</article>', home, flags=re.S):
        m = re.search(r'<span class="meta">([^<]*)', art)
        if m:
            meta.setdefault(re.search(r'data-bm="([^"]+)"', art)[1], m[1].strip())
    for p in sorted(x for g in ('*-map.html', 'museum/*.html', 'specials/*-3d.html') for x in glob.glob(os.path.join(ROOT, g))):
        p = os.path.relpath(p, ROOT).replace(os.sep, '/')
        k = os.path.basename(p)[:-5]
        m = meta_of(k)
        if not (m['timeline'] if m else k not in OUT):
            continue
        head = read(p)[:20000]
        if re.search(r'<meta name="robots" content="[^"]*noindex', head):
            continue                                         # 공개하지 않은 쪽
        if k not in cat:
            err.append('%s: assets/theme-map.json 의 works 에 없음' % k); continue
        if m:
            d, a, b = m['timeline'], point(m['timeline']['start']), point(m['timeline']['end'])
            full = [m['title'][l] for l in LANGS]
            works.append(dict(id=k, href='./' + p, cat=cat[k], a=a[0], b=b[0], n=[m['short'][l] for l in LANGS] if m.get('short') else full, t=full, y=label(a, b, d.get('tradition', False), d.get('endLabel')))); continue
        if k in meta:
            a, b, end = meta_span(meta[k])
            a, b, trad = (a, None), (b, None), meta[k].startswith('전승')
        else:
            d = re.search(r'<meta name="description" content="([^"]*)', head)
            d, end, trad = d[1] if d else '', None, False
            ys = years(d)
            big = re.search(r'빅뱅에서.*?' + NUM + r'년', d)
            if big:                                          # '빅뱅에서 당신의 손끝까지, 13,800,000,000년'
                ys = [(NOW - n(big[1]), n(big[1])), (NOW, None)]
            if len(ys) < 2:
                wb = 'assets/wordbook/%s.json' % k
                ys = [y for it in (json.loads(read(wb))['items'] if os.path.exists(os.path.join(ROOT, wb)) else []) for y in years(it['l'][0].get('y') or '')]
            if not ys:
                err.append('%s: 기간을 찾지 못함. 소개 글에 연도를 적거나, 역사 연대가 없는 작품이면 OUT 에 까닭을 적는다' % k); continue
            a, b = span(ys)
        full = T.get(k) or (json.loads(read('assets/wordbook/%s.json' % k))['title'] if os.path.exists(os.path.join(ROOT, 'assets/wordbook/%s.json' % k)) else None)
        if not (full or k in SHORT):
            err.append('%s: 제목 5개국어를 찾지 못함' % k); continue
        works.append(dict(id=k, href='./' + p, cat=cat[k], a=a[0], b=b[0], n=SHORT.get(k) or full, t=T.get(k) or SHORT.get(k) or full, y=label(a, b, trad, end)))
    if err:
        sys.exit('\n'.join(err))
    works.sort(key=lambda w: (w['a'], -w['b'], w['id']))
    return ('{"_":"scripts/build_home_timeline.py 가 만든다. 손으로 고치지 않는다. a·b = 시작·끝 해, n = 왼쪽 칸 이름, t = 제목, y = 연도 글(ko·en·ja·zh-TW·zh-CN)","works":[\n'
            + ',\n'.join(json.dumps(w, ensure_ascii=False, separators=(',', ':')) for w in works) + '\n]}\n'), works


def stamp(s):
    return hashlib.md5(s.encode('utf-8')).hexdigest()[:8]


REF = r'(assets/home-timeline\.json\?v=)([\w.-]+)'


def diff():
    """저장된 자료와 지금 작품이 다르면 그 작품 이름들"""
    s, works = build()
    try:
        old = {w['id']: w for w in json.loads(read(FILE))['works']}
    except (OSError, ValueError, KeyError):
        return ['%s 를 읽지 못함' % FILE]
    new = {w['id']: w for w in works}
    bad = ['%s: %s' % (k, '연표에 없음' if k not in old else '없어진 작품이 남아 있음' if k not in new else '이름·연도·분류가 작품과 다름') for k in sorted(set(old) | set(new)) if old.get(k) != new.get(k)]
    if not bad and list(old) != list(new):
        bad = ['막대 차례가 다름']
    return bad or ['index.html 의 home-timeline.json?v=%s 가 자료와 다름' % v for _, v in re.findall(REF, read('index.html')) if v != stamp(s)]


if __name__ == '__main__':
    if '--check' in sys.argv:
        bad = diff()
        print('\n'.join(bad) or '통합 연표 = 공개 작품')
        sys.exit(1 if bad else 0)
    s, works = build()
    with open(os.path.join(ROOT, FILE), 'w', encoding='utf-8') as f:
        f.write(s)
    home = read('index.html')
    new = re.sub(REF, lambda m: m[1] + stamp(s), home)       # 자료가 바뀌면 부르는 주소도 함께 바뀐다
    if new != home:
        with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(new)
    for w in works:
        print('%-26s %-14s %s · %s' % (w['id'], w['cat'], w['n'][0], w['y'][0]))
    print('막대 %d개 · 뺀 작품 %d편(%s)' % (len(works), len(OUT), ', '.join(OUT)))
