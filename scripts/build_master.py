#!/usr/bin/env python3
"""공용 런타임·데이터 허브(assets/usan-master/)를 만든다.

  python3 scripts/build_master.py            works.json 을 다시 만들고 hub.json 의 v(파일 내용 지문)를 채운다
  python3 scripts/build_master.py --check    만든 것과 원본이 같은지만 본다(다르면 1)
  python3 scripts/build_master.py --status   어느 작품이 이어졌는지 표로 본다
  python3 scripts/build_master.py --connect roman-empire-map one-earth     그 편에 입구 태그 한 줄을 넣는다
  python3 scripts/build_master.py --disconnect roman-empire-map            그 한 줄을 뺀다

여기에 작품의 사실을 적지 않는다. 제목과 연도는 home-timeline.json 과 episode.json, 색은 theme-map.json, 위인은 people.json,
장수가 설 핀은 episode.json 의 핀 글(people)과 commander-2d/data.js 의 이름이 같을 때만 잇는다."""
import argparse, glob, hashlib, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import align_coast as COAST                                       # 해안선 자료(geo.land)를 푸는 법은 그 파일에만 있다

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HUB, WORKS = 'assets/usan-master/hub.json', 'assets/usan-master/works.json'
TAG = re.compile(r'\n?<script src="[^"]*assets/usan-master/usan-master\.js[^>]*></script>')
CODE = ('.js', '.mjs', '.json')
SKIP = ('/test/', '/tools/', '/demo/', '/compare/', '/perf/', '/docs/')
# 눈으로 확인한 예외: 자료에 없는 영상 쪽. 값은 제목을 빌려 올 지도
FILM = {'bible-3d': 'bible-map', 'crusades-3d': 'crusades-map', 'discovery-3d': 'exploration-map', 'korea-3d': 'history-map', 'moneypower-3d': 'money-power-map', 'roman-empire-3d': 'roman-empire-map', 'worldciv-3d': 'world-civ-map', 'ww1-3d': 'ww1-map', 'ww2-3d': 'ww2-map'}
RELIC = ('cheomseongdae-3d', 'dabotap-3d', 'seokgatap-3d')


def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def load(p):
    return json.loads(read(p))


def digest(mod):
    """모듈 폴더의 코드와 그 모듈이 읽는 자료. 그림과 소리는 저마다의 ?v= 가 있어 넣지 않는다"""
    here = os.path.join(ROOT, 'assets/usan-master'); files = set()
    for s in mod['src'] + mod.get('data', []):
        p = os.path.normpath(os.path.join(here, s)); files.add(p)
        d = os.path.dirname(p)
        if d != here and not p.startswith(here):
            for q in glob.glob(d + '/**/*', recursive=True):
                r = q[len(d):].replace(os.sep, '/')
                if q.endswith(CODE) and not any(x in r for x in SKIP) and os.path.isfile(q):
                    files.add(q)
    h = hashlib.sha256()
    for p in sorted(files):
        with open(p, 'rb') as f:
            h.update(os.path.relpath(p, ROOT).replace(os.sep, '/').encode() + b'\0' + f.read() + b'\0')
    return h.hexdigest()[:8]


def make_hub():
    s = read(HUB); j = json.loads(s)
    for k, m in j['modules'].items():
        v = digest(m)
        s, n = re.subn(r'("%s":\s*\{[^\n]*"v":\s*")[^"]*(")' % re.escape(k), lambda x: x.group(1) + v + x.group(2), s, count=1)
        assert n == 1, k
    here = os.path.join(ROOT, 'assets/usan-master'); ad = {}
    for k, f in j['families'].items():
        if f.get('adapter'):
            with open(os.path.join(here, f['adapter']), 'rb') as q:
                ad[k] = hashlib.sha256(q.read()).hexdigest()[:8]
    line = '  "adapters": ' + json.dumps(ad) + ',\n'
    s = re.sub(r'  "adapters": \{[^\n]*\},\n', '', s).replace('  "families": {', line + '  "families": {', 1)
    json.loads(s)
    return s


GRID, STEP = 10, .45                                              # 핀 둘레 ±4.5도를 0.45도 칸으로


def dry_grid(rings, ll):
    """핀 둘레의 땅(1)·바다(0)를 북서쪽부터 한 줄씩 16진수로. 장수를 땅에만 세우는 데 쓴다(M02)"""
    bits = ''
    near = [r for r in rings if min(p[0] for p in r) < ll[0] + 6 and max(p[0] for p in r) > ll[0] - 6 and min(p[1] for p in r) < ll[1] + 6 and max(p[1] for p in r) > ll[1] - 6]
    for a in range(GRID, -GRID - 1, -1):
        y = ll[1] + a * STEP + 1e-5
        cut = []
        for r in near:
            for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]):
                if (y0 > y) != (y1 > y):
                    cut.append(x0 + (y - y0) * (x1 - x0) / (y1 - y0))
        for b in range(-GRID, GRID + 1):
            x = ll[0] + b * STEP
            bits += str(sum(c > x for c in cut) % 2)
    bits += '0' * (-len(bits) % 4)
    return '%0*x' % (len(bits) // 4, int(bits, 2))


def commanders(ep, skip=()):
    """핀 글에 이름이 적힌 장수. 그 장면의 인물(figures)이면서 글에 온 이름이나 세 글자가 넘는 이름 마디가 그대로 나올 때만.
    같은 핀에 여럿이면 글에서 먼저 나오는 한 명만 세운다"""
    raw, slug = read('assets/commander-2d/data.js'), re.sub(r'-map$', '', ep['slug'])
    men = [(m.group(1), json.loads('[' + m.group(2) + ']')[0]) for m in re.finditer(r'"id":"([a-z0-9]+)","n":\[((?:"(?:[^"\\]|\\.)*",?)+)\],"works":\[([^\]]*)\]', raw) if '"%s"' % slug in m.group(3)]
    out = []; k = ep['geo'].get('scale') or .01; rings = [[(x * k, y * k) for x, y in r] for poly in COAST.decode(ep['geo']['land']) for r in poly] if men else []
    for i, s in enumerate(ep['scenes']):
        here = [(k, n) for k, n in men if k in (s.get('figures') or [])]
        for p in s.get('pins') or []:
            t = p.get('people'); hit = []
            if not isinstance(t, str) or p['id'] in skip:
                continue
            for k, n in here:
                for q in [n] + [x for x in n.split(' ') if len(x) > 2]:
                    if q in t:
                        hit.append((t.find(q), -len(q), k)); break
            if hit:
                out.append(dict(s=i + 1, pin=p['id'], who=min(hit)[2], dry=dry_grid(rings, p['ll'])))
    return out


def page_of(path):
    return path.split('?')[0]


def make_works():
    TH, TL, PP = load('assets/theme-map.json'), load('assets/home-timeline.json')['works'], load('assets/people/people.json')['works']
    cat = {w: c for c, v in TH['categories'].items() for w in v['works']}
    by = {w['id']: w for w in TL}; out = []; done = set()
    who = {v['p']: k for k, v in PP.items()}

    def add(i, fam, page, series, **q):
        done.add(i)
        if i == 'one-earth':
            q.setdefault('t', ['One Earth'] * 5)
        w = by.get(i) or {}
        o = dict(id=i, family=fam, series=series, page=page, t=q.get('t') or w.get('t'), y=w.get('y'), cat=cat.get(i) or cat.get(FILM.get(i, '')) or q.get('cat'))
        if fam == 'map':
            ep = re.search(r'data-episode="([^"?]+)', read(page)); o['data'] = ep.group(1)
            e = load(ep.group(1)); o['commanders'] = commanders(e, load(HUB)['works'].get(i, {}).get('skipPins', ())); o['people'] = who.get(i)
            if not o['t']:
                o['t'] = e['title'] if isinstance(e['title'], list) else None
        if fam == 'film':
            o['map'] = FILM.get(i); o['people'] = who.get(FILM.get(i)); m = by.get(FILM.get(i)) or {}
            o['t'] = o['t'] or m.get('t'); o['y'] = o['y'] or m.get('y')
        o['state'] = 'on' if TAG.search(read(page)) else 'ready'
        out.append({k: v for k, v in o.items() if v not in (None, [])})

    add('one-earth', 'one-earth', 'one-earth/index.html', 'one-earth', cat='museum')
    for f in sorted(glob.glob(ROOT + '/*-map.html')):
        add(os.path.basename(f)[:-5], 'map', os.path.basename(f), 'maps')
    for i in FILM:
        add(i, 'film', i + '.html', 'films')
    for i in RELIC:
        add(i, 'museum', i + '.html', 'relics', cat='museum', t=[re.sub(r'\s*[|—·-]\s*(우산노트|usannote).*$', '', re.search(r'<title>([^<]*)', read(i + '.html')).group(1))])
    for d, fam, series in (('museum', 'museum', 'museum'), ('specials', 'special', 'specials')):
        for f in sorted(glob.glob('%s/%s/*-3d.html' % (ROOT, d)) + ([ROOT + '/museum/cosmic-zoom.html'] if d == 'museum' else [])):
            p = os.path.relpath(f, ROOT).replace(os.sep, '/'); i = os.path.basename(f)[:-5]
            q = {} if by.get(i) else dict(t=[re.sub(r'\s*[|—·-]\s*(우산노트|usannote).*$', '', re.search(r'<title>([^<]*)', read(p)).group(1))])
            add(i, fam, p, series, **q)
    for x in load('scripts/master_sources.json')['works']:
        here = os.path.exists(os.path.join(ROOT, page_of(x['page'])))
        k = re.search(r'\?map=([\w-]+)', x['page'])              # 한 쪽이 여러 편을 여는 화면은 그 편의 자료까지 있어야 있는 것이다
        here = here and (not k or bool(glob.glob(os.path.join(ROOT, os.path.dirname(page_of(x['page'])), '**', k.group(1) + '.episode.json'), recursive=True)))
        o = dict(id=x['id'], family=x['family'], series=x['series'], page=x['page'], t=x['t'])
        if here:
            o['state'] = 'on' if TAG.search(read(page_of(x['page']))) else 'ready'
        else:
            o.update(state='branch', branch=x['branch'])
        out.append(o)
    missing = [w['id'] for w in TL if w['id'] not in done]
    head = 'scripts/build_master.py 가 만든다. 손으로 고치지 않는다. state: on 이어짐 · ready 파일이 있어 --connect 한 번이면 이어짐 · branch 아직 main 에 없음. commanders: s 장면 · pin 핀 · who 장수 · dry 핀 둘레 21×21칸(0.45도)의 땅과 바다'
    return '{"_": %s,\n "works": [\n%s\n ]}\n' % (json.dumps(head, ensure_ascii=False), ',\n'.join('  ' + json.dumps(o, ensure_ascii=False) for o in out)), missing


def write(p, s):
    with open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)


def connect(ids, on):
    L = {w['id']: w for w in json.loads(make_works()[0])['works']}
    for i in ids:
        w = L.get(i)
        if not w or w['state'] == 'branch':
            sys.exit('이을 수 없는 편: ' + i)
        p = page_of(w['page']); s = TAG.sub('', read(p))
        if on:
            up = '../' * p.count('/')
            tag = '\n<script src="%sassets/usan-master/usan-master.js?v=1" data-work="%s" data-family="%s" defer></script>' % (up, i, w['family'])
            k = s.rfind('</body>'); k = s.rfind('</script>', 0, k) + 9
            s = s[:k] + tag + s[k:]
        write(p, s); print(('이음 ' if on else '뺌 ') + p)


def main():
    a = argparse.ArgumentParser(); a.add_argument('--check', action='store_true'); a.add_argument('--status', action='store_true'); a.add_argument('--connect', nargs='+'); a.add_argument('--disconnect', nargs='+'); o = a.parse_args()
    if o.connect or o.disconnect:
        connect(o.connect or o.disconnect, bool(o.connect))
    h = make_hub(); w, miss = make_works()
    if miss:
        print('홈 연표에는 있는데 목록에 없는 편:', ', '.join(miss)); sys.exit(1)
    if o.check:
        bad = [p for p, s in ((HUB, h), (WORKS, w)) if not os.path.exists(os.path.join(ROOT, p)) or read(p) != s]
        print('허브 = 원본' if not bad else '다시 만들어야 함: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
    if not o.status:
        write(HUB, h); write(WORKS, w)
    L = json.loads(w)['works']; n = {}
    for x in L:
        n.setdefault(x['series'], {}).setdefault(x['state'], []).append(x['id'])
    for s, q in n.items():
        print('%-10s' % s, ' · '.join('%s %d' % (k, len(v)) for k, v in q.items()))
    print('모두 %d편' % len(L))


if __name__ == '__main__':
    main()
