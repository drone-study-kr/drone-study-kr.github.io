#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""우산노트 단일 자료 허브. 박물관 · 유적 · 문화재 · 항구 · 명화 · 초상화의 이름, 때, 자리, 설명은 assets/hub/hub.json 한 곳에서만 고친다

  python3 scripts/hub.py sync              hub.json → 지도 · One Earth · 유물 팝업 · 위인 카드의 자료를 모두 다시 만든다. 고친 뒤 이 한 줄이면 된다
  python3 scripts/hub.py check             스키마, 번호, 5개국어, 서로 가리키는 곳, 모든 출력이 허브와 같은지 본다(어긋나면 1)
  python3 scripts/hub.py show <번호|이름>   그 기록과, 그것이 어느 화면에 나가는지 보여 준다
  python3 scripts/hub.py drift             항구처럼 작품의 글에서 옮겨 온 기록이 그 글과 달라졌는지 본다(알림만)
  python3 scripts/hub.py selftest          일부러 어긴 예를 찾아내는지 본다

내보내는 곳(모두 여기서 만든다. 직접 고치지 않는다)
  assets/monuments/data/<쪽>.json          지도와 실크로드 3D 에 서는 유적 모형      → scripts/build_heritage.py → assets/heritage/heritage.json(유물 팝업)
  one-earth/data/museums.json · art.json   박물관 · 명화                              → one-earth/tools/build_items.py → items.json · text-*.json
  episodes/<편>/episode.json 의 figures    위인 카드(이름 · 직함)                     → scripts/build_search.py
  one-earth/data/hub-people.json           One Earth 카드의 초상화
  assets/hub/slice/<쪽>.json               연결한 지도의 레이어(그 시대 · 그 지역만)
칸의 뜻과 고르는 규칙은 docs/UNIFIED_HUB.md, 기계가 읽는 정의는 assets/hub/schema.json"""
import collections, copy, hashlib, json, os, re, subprocess, sys

ROOT = os.environ.get('HUB_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HUB = os.path.join(ROOT, 'assets/hub/hub.json'); LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; KINDS = ['museum', 'site', 'relic', 'port', 'art', 'person']
P = lambda p: os.path.join(ROOT, p)


def load(p):
    with open(P(p), encoding='utf-8') as f: return json.load(f)
def text(p):
    with open(P(p), encoding='utf-8') as f: return f.read()
def J(v): return json.dumps(v, ensure_ascii=False, separators=(', ', ': '))
def read(): return load('assets/hub/hub.json')


ORDER = ['id', 'kind', 'n', 'alias', 'role', 'when', 'place', 'd', 'll', 'year', 'until', 'country', 'sure', 'src', 'from', 'review', 'img', 'look', 'objects', 'at', 'out']
def dump(d):
    """사람이 고치기 쉽게: 기록마다 칸 하나에 한 줄"""
    o = ['{', ' "_": ' + J(d['_']) + ',', ' "schema": ' + J(d['schema']) + ',', ' "lang": ' + J(LANG) + ',', ' "works": {', ',\n'.join('  %s: %s' % (J(k), J(v)) for k, v in d['works'].items()), ' },', ' "items": [']
    R = []
    for r in d['items']:
        K = [k for k in ORDER if k in r] + [k for k in r if k not in ORDER]; R.append('  {' + J(K[0]) + ': ' + J(r[K[0]]) + ', ' + J(K[1]) + ': ' + J(r[K[1]]) + ''.join(',\n   %s: %s' % (J(k), J(r[k])) for k in K[2:]) + '}')
    return '\n'.join(o) + '\n' + ',\n'.join(R) + '\n ]\n}\n'
def write(d):
    os.makedirs(os.path.dirname(HUB), exist_ok=True); open(HUB, 'w', encoding='utf-8').write(dump(d))


def year5(y):
    """유적 모형 자료에 때가 따로 없을 때의 표기(scripts/build_heritage.py 와 같은 식)"""
    return ['기원전 %d년' % -y, '%d BC' % -y, '紀元前%d年' % -y, '西元前%d年' % -y, '公元前%d年' % -y] if y < 0 else ['%d년' % y, ('AD %d' if y < 1000 else '%d') % y, '%d年' % y, '%d年' % y, '%d年' % y]


def people_alias():
    """본문에 나오는 다른 표기. feat/wire-all-portraits 의 people.json 에서 읽는다(합친 뒤에는 저장소의 파일)"""
    p = 'assets/people/people.json'
    if os.path.exists(P(p)): d = load(p)
    else:
        q = subprocess.run(['git', '-C', ROOT, 'show', 'origin/feat/wire-all-portraits:' + p], capture_output=True); d = json.loads(q.stdout) if q.returncode == 0 else {'people': {}}
    return {k: v['a'] for k, v in d['people'].items() if any(v.get('a') or [])}


def key(r): return r['id'].split(':', 1)[1]
def merged(r, o):
    """기본값 위에 그 출력만의 값을 얹는다. 5개국어 칸의 null 은 기본값을 그대로 쓴다는 뜻이다"""
    K = ('n', 'when', 'place', 'd', 'role', 'll', 'year'); v = {k: r[k] for k in K if k in r}
    for k in K:
        if k in o: v[k] = [a if a is not None else b for a, b in zip(o[k], r[k])] if isinstance(o[k], list) and None in o[k] else o[k]
    return v


# ───── 허브 → 출력 ─────
def style(raw):
    """파일마다 다른 줄바꿈 모양을 그대로 지킨다"""
    d = json.loads(raw)
    for f in (lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')), lambda x: json.dumps(x, ensure_ascii=False, indent=0, separators=(',', ':')), lambda x: json.dumps(x, ensure_ascii=False, indent=0), lambda x: json.dumps(x, ensure_ascii=False, indent=1)):
        for end in ('', '\n'):
            if f(d) + end == raw: return lambda x: f(x) + end
    return lambda x: json.dumps(x, ensure_ascii=False, indent=0, separators=(',', ':')) + '\n'


def monuments(d):
    pages = collections.defaultdict(dict)
    for r in d['items']:
        for page, o in r['out'].get('mon', {}).items(): pages[page][key(r)] = (r, o)
    out = {}
    for page, M in pages.items():
        p = 'assets/monuments/data/%s.json' % page; raw = text(p) if os.path.exists(P(p)) else json.dumps({'schema': 'usannote.monuments/1', 'lang': LANG, 'items': []}, ensure_ascii=False, indent=0, separators=(',', ':')); D = json.loads(raw); f = style(raw); was = {x['m']: x for x in D['items']}
        L = [m for m in was if m in M] + [m for m in M if m not in was]; D['items'] = []
        for m in L:
            r, o = M[m]; v = merged(r, o); x = {k: was[m][k] for k in was[m]} if m in was else {'m': m, 'll': 0, 'y': 0}
            x.update(ll=v['ll'], y=v['year']); [x.pop(k, None) for k in ('s', 'at', 'c') if k not in o]; x.update({k: o[k] for k in ('s', 'at', 'c') if k in o}); x['n'], x['t'] = v['n'], v['d']
            if v['when'] != year5(v['year']): x['d'] = v['when']
            else: x.pop('d', None)
            D['items'].append(x)
        out[p] = f(D)
    return out


def museums(d):
    o = []; head = J(load('one-earth/data/museums.json')['_']) if os.path.exists(P('one-earth/data/museums.json')) else J('scripts/hub.py 가 만든다')
    legacy = {r['id']: r['out']['oe']['id'] for r in d['items'] if 'oe' in r['out']}
    for r in d['items']:
        if 'mus' not in r['out']: continue
        m, v = r['out']['mus'], r; a = [('id', key(r)), ('lat', r['ll'][1]), ('lon', r['ll'][0]), ('country', r['country']), ('year', r['year'])] + [(k, m[k]) for k in ('m',) if k in m] + [('source', r['src'])] + [(k, m[k]) for k in ('alias', 'host') if k in m] + ([('keep', [legacy[k] for k in m['keep']])] if 'keep' in m else [])
        o.append('  {' + ', '.join('%s: %s' % (J(k), J(x)) for k, x in a) + ',\n' + ''.join('   "%s": %s,\n' % (k, J(v[q])) for k, q in (('t', 'n'), ('p', 'place'), ('y', 'when'), ('d', 'd'))) + '   "hl": [' + ','.join('\n    [%s, %s]' % (J(h['n']), J(h['when'])) for h in r['objects']) + ']}')
    return {'one-earth/data/museums.json': '{\n "_": %s,\n "items": [\n%s\n ]\n}\n' % (head, ',\n'.join(keep_order('one-earth/data/museums.json', o)))}


def art(d):
    o = []; head = J(load('one-earth/data/art.json')['_'])
    for r in d['items']:
        if 'art' not in r['out']: continue
        a = [('id', key(r)), ('lat', r['ll'][1]), ('lon', r['ll'][0]), ('country', r['country']), ('year', r['year']), ('certainty', r['sure']), ('source', r['src'])]
        o.append('  {' + ', '.join('%s: %s' % (J(k), J(x)) for k, x in a) + ',\n' + ',\n'.join('   "%s": %s' % (k, J(r[q])) for k, q in (('t', 'n'), ('p', 'place'), ('y', 'when'), ('d', 'd'))) + '}')
    return {'one-earth/data/art.json': '{\n "_": %s,\n "items": [\n%s\n ]\n}\n' % (head, ',\n'.join(keep_order('one-earth/data/art.json', o)))}


def keep_order(p, L):
    """있던 차례를 지키고 새것은 뒤에 붙인다"""
    was = [x['id'] for x in load(p)['items']] if os.path.exists(P(p)) else []; k = lambda s: re.search(r'"id": "([^"]+)"', s)[1]; return sorted(L, key=lambda s: was.index(k(s)) if k(s) in was else len(was))


def figures(d):
    """위인 카드의 이름과 직함. episode.json 은 그 줄만 고친다"""
    W = collections.defaultdict(dict); out = {}
    for r in d['items']:
        for w, o in r['out'].get('fig', {}).items(): W[w][key(r)] = merged(r, o)
    for w, F in W.items():
        p = 'episodes/%s/episode.json' % w; s = text(p); a = s.index('\n "figures": {'); b = s.index('\n }', a); part = s[a:b]
        def one(m):
            v = F.get(m[2])
            if not v: return m[0]
            x = json.loads(m[3]); x['n'], x['r'] = v['n'], v['role']; return m[1] + J(x)
        out[p] = s[:a] + re.sub(r'(?m)^(  "([a-z0-9]+)": )(\{.*?\})(?=,?$)', one, part) + s[b:]
    return out


def one_earth(d=None):
    """build_items.py 가 부른다: One Earth 항목 번호 → 허브의 값(n · when · place · d · ll · year), 그리고 항구처럼 허브에서만 나오는 항목"""
    d = d or read(); V, NEW = {}, []
    for r in d['items']:
        o = r['out'].get('oe')
        if not o: continue
        V[o['id']] = {'when': [''] * 5, 'place': [''] * 5, **merged(r, o), 'src': r['src'], 'sure': r['sure']}
        if r['kind'] == 'port': NEW.append((o['id'], r, o))
    return V, NEW


def heritage(d=None):
    """build_heritage.py 가 부른다: 지도에 모형이 없는 유물 팝업의 이름 · 때 · 설명"""
    return {r['out']['her']['key']: (r['n'], None if r['out']['her'].get('nowhen') else r['when'], r['d']) for r in (d or read())['items'] if 'her' in r['out']}


def years(s, e=None):
    """장면의 때(한국어 표기) → [첫 해, 끝 해]. 읽을 수 없으면 None"""
    s = re.sub(r'\(.*?\)', '', s).strip(); c = re.match(r'(\d+)~(\d+)세기$', s)
    if c: return [(int(c[1]) - 1) * 100 + 1, int(c[2]) * 100]
    Q = [q for q in re.split(r'\s*[~–·]\s*', s) if q]; o = []; bc = False
    for i, q in enumerate(Q):
        m = re.search(r'\d+', q)
        if not m: return None
        if 'BC' in q: bc = True
        elif 'AD' in q: bc = False
        y = int(m[0])
        if re.search('세기|C$', q): o.append([-y * 100, -(y - 1) * 100 - 1] if bc else [(y - 1) * 100 + 1, y * 100]); continue
        if i and not bc and y < 100 <= o[0][0] and '.' not in q: y = o[0][0] if '.' in Q[0] else o[0][0] // 100 * 100 + y
        o.append([-y, -y] if bc else [y, y])
    if s.endswith('~') and e: o.append([e, e])
    return [min(a for a, _ in o), max(b for _, b in o)] if o else None


def scenes(w):
    E = load('episodes/%s/episode.json' % w); S = E['scenes']; o = []
    for i, s in enumerate(S):
        nx = years(S[i + 1]['year']) if i + 1 < len(S) else None; o.append([s['no']] + (years(s['year'], nx and nx[0]) or [None, None]))
    return E, o


def slice_(d, w):
    """한 작품의 지도에 보일 것만: 그 지역(box) 안에 있고, 그 장면의 때까지 생긴 것. 장면마다 보일 번호(sc)를 미리 셈해 둔다"""
    c = d['works'][w]; E, SC = scenes(w); x0, y0, x1, y1 = c['box']; out = []; page = c['page']; PIN = {p['id']: p['ll'] for s in E['scenes'] for p in s['pins']}
    for r in d['items']:
        k = r['kind']
        if k not in c['layers'] or page in r['out'].get('mon', {}): continue
        e = {'id': r['id'], 'k': k, 'n': r['n']}
        if k == 'person':
            at = {str(no): [q[0], PIN[q[0]]] for a, no, *q in r['at'] if a == w and q}
            if not at: continue
            out.append({**e, 'w': r['role'], 'img': os.path.basename(E['figures'][key(r)]['img']), 'look': r['look'], 'at': at, 'sc': sorted(int(n) for n in at)}); continue
        if 'll' not in r or not (x0 <= r['ll'][0] <= x1 and y0 <= r['ll'][1] <= y1): continue
        if k == 'museum':
            H = [(h, [n for n, a, b in SC if a is not None and h['years'][0] <= b and h['years'][1] >= a]) for h in r['objects']]; H = [(h, s) for h, s in H if s]
            if not H: continue
            e.update(hl=[{'n': h['n'], 'w': h['when'], 'sc': s} for h, s in H]); sc = sorted({n for _, s in H for n in s})
        else: sc = [n for n, a, b in SC if a is not None and c['from'] <= r['year'] <= b and r.get('until', 9999) >= a]
        if not sc: continue
        e.update({'w': r.get('when') or [''] * 5, 'd': r['d'], 'll': r['ll'], 'y': r['year'], 'sc': sc}); her = r['out'].get('her', {}).get('key') or (key(r) if 'mon' in r['out'] else None)
        if any(r.get('place') or []): e['p'] = r['place']
        if her: e['her'] = her
        out.append(e)
    return {'_': 'scripts/hub.py 가 assets/hub/hub.json 에서 만든다. 손으로 고치지 않는다. k 갈래 · n 이름 · w 때나 직함 · p 곳 · d 설명 · ll 자리 · y 해 · sc 보일 장면 · at 장면마다의 핀과 자리 · hl 이 시대의 소장품 · her 유물 팝업 번호 · span 장면의 첫 해와 끝 해', 'schema': 'usannote.hub-slice/1', 'page': page, 'layers': c['layers'], 'span': {str(n): [a, b] for n, a, b in SC if a is not None}, 'items': out}


def slices(d): return {'assets/hub/slice/%s.json' % c['page']: '{"_":%s,"schema":"usannote.hub-slice/1","page":"%s","layers":%s,"span":%s,"items":[\n%s\n]}\n' % (json.dumps(s['_'], ensure_ascii=False), c['page'], json.dumps(s['layers']), json.dumps(s['span'], separators=(',', ':')), ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in s['items'])) for w, c in d['works'].items() if c.get('connect') for s in [slice_(d, w)]}


def oe_people(d):
    """One Earth 카드에 붙는 초상화: 그 항목이 여는 지도 장면의 위인. 장면으로 이어지지 않는 사람은 같은 편에서 가장 가까운 장면의 항목에 붙인다"""
    items = load('one-earth/data/items.json')['items']; page = {c['page']: w for w, c in d['works'].items()}; by = collections.defaultdict(list); EP = {}; fig = lambda w: EP.setdefault(w, load('episodes/%s/episode.json' % w))['figures']
    for x in items:
        m = re.match(r'([\w-]+)\.html\?scene=(\d+)$', x.get('h', ''))
        if m and m[1] in page: by[page[m[1]], int(m[2])].append(x['id'])
    L = collections.defaultdict(list); PP = {}; left = []
    for r in d['items']:
        if r['kind'] != 'person': continue
        hit = [(w, no) for w, no, *_ in r['at'] if (w, no) in by]
        if not hit:
            near = sorted((abs(n - no), w, n) for w, no, *_ in r['at'] for a, n in by if a == w and abs(n - no) <= 1); hit = [near[0][1:]] if near else []
        if not hit: left.append(key(r)); continue
        PP[key(r)] = [r['n'], r['role'], r['look'], os.path.basename(fig(next(iter(r['out']['fig'])))[key(r)]['img'])]
        for h in hit:
            for i in by[h]:
                if key(r) not in L[i]: L[i].append(key(r))
    s = '{"_":"scripts/hub.py 가 assets/hub/hub.json 에서 만든다. 손으로 고치지 않는다. people: 번호 → 이름 · 직함 · 그림의 종류 · 파일, links: 항목 → 그 지도 장면의 위인","people":{\n' + ',\n'.join('%s:%s' % (json.dumps(k), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in PP.items()) + '\n},"links":{\n' + ',\n'.join('%s:%s' % (json.dumps(k), json.dumps(v, separators=(',', ':'))) for k, v in sorted(L.items())) + '\n}}\n'
    return {'one-earth/data/hub-people.json': s}, left


def first(d): return {**monuments(d), **museums(d), **art(d), **figures(d)}
def last(d): return {**slices(d), **oe_people(d)[0]}
CHAIN = [['scripts/build_heritage.py'], ['one-earth/tools/build_items.py']]   # 허브 다음에 도는 원래 도구. 순서가 뜻이 있다(items 는 heritage.json 을 읽는다)


def put(out):
    n = []
    for p, s in out.items():
        if os.path.exists(P(p)) and text(p) == s: continue
        os.makedirs(os.path.dirname(P(p)), exist_ok=True); open(P(p), 'w', encoding='utf-8').write(s); n.append(p)
    return n


def up(v):
    q = v.split('.'); q[-1] = str(int(q[-1]) + 1) if len(q) > 2 else q[-1]; return '.'.join(q) if len(q) > 2 else v + '.1'


def bump(js, files):
    """자료 주소의 ?v= 를 코드 안의 V 로 적는 공용 파일(js): V 를 올리고, 그 파일을 부르는 모든 주소도 따라 올린다. 부르는 쪽이 또 js 이면 그것을 부르는 주소까지 올린다"""
    n = []; todo = [js]; seen = set()
    while todo:
        f = todo.pop()
        if f in seen: continue
        seen.add(f); name = os.path.basename(f); R = re.compile(r'(?<![\w-])(' + re.escape(name) + r'\?v=)([0-9.]*[0-9])')
        if f == js: s = text(f); t = re.sub(r"(\bV ?= ?')([0-9.]+)(')", lambda m: m[1] + up(m[2]) + m[3], s, count=1); assert s != t, f; open(P(f), 'w', encoding='utf-8').write(t); n.append(f)
        for g in files:
            s = text(g); t = R.sub(lambda m: m[1] + up(m[2]), s)
            if s != t:
                open(P(g), 'w', encoding='utf-8').write(t); n.append(g)
                if g.endswith('.js'): todo.append(g)
    return n


def stamp(changed, d):
    """자료가 바뀌면 그것을 부르는 주소의 ?v= 도 올린다(브라우저에 남은 예전 자료를 쓰지 않게)"""
    n = []; J_ = []
    if any(p.startswith('assets/monuments/data/') for p in changed): J_.append('assets/monuments/monuments.js')
    if 'assets/heritage/heritage.json' in changed: J_.append('assets/heritage/usn-heritage.js')
    if J_:
        files = [os.path.relpath(os.path.join(a, f), ROOT) for a, D, F in os.walk(ROOT) if not [D.remove(x) for x in list(D) if x in ('.git', '_backup', 'node_modules', 'qa_out')] or True for f in F if f.endswith(('.html', '.js')) and os.path.getsize(os.path.join(a, f)) < 12e6]
        files = [f for f in files if '?v=' in open(P(f), encoding='utf-8', errors='ignore').read()]
        for j in J_: n += bump(j, files)
    for w, c in d['works'].items():
        p = 'episodes/%s/episode.json' % w
        if p in changed:
            v = hashlib.md5(open(P(p), 'rb').read()).hexdigest()[:8]; h = c['page'] + '.html'; s = text(h); t = re.sub(re.escape(p) + r'\?v=[0-9a-f]+', p + '?v=' + v, s)
            if s != t: open(P(h), 'w', encoding='utf-8').write(t); n.append(h)
        q = 'assets/hub/slice/%s.json' % c['page']
        if c.get('connect') and os.path.exists(P(q)):
            v = hashlib.md5(open(P(q), 'rb').read()).hexdigest()[:8]; h = c['page'] + '.html'; s = text(h); t = re.sub(r'(data-slice=")[0-9a-f]*(")', r'\g<1>' + v + r'\2', s)
            if s != t: open(P(h), 'w', encoding='utf-8').write(t); n.append(h)
    oe = [p for p in ('items.json', 'text-ko.json', 'text-en.json', 'text-ja.json', 'text-zh-TW.json', 'text-zh-CN.json', 'hub-people.json') if os.path.exists(P('one-earth/data/' + p))]
    v = hashlib.md5(b''.join(open(P('one-earth/data/' + p), 'rb').read() for p in oe)).hexdigest()[:8]; s = text('one-earth/index.html'); t = re.sub(r'(data-hub=")[0-9a-f]*(")', r'\g<1>' + v + r'\2', s)
    if s != t: open(P('one-earth/index.html'), 'w', encoding='utf-8').write(t); n.append('one-earth/index.html')
    return n


def sync(quiet=False):
    d = read(); bad = validate(d)
    if bad: print('\n'.join('🔴 ' + b for b in bad[:30])); print('허브에 어긋난 곳이 있어 내보내지 않았다: %d건' % len(bad)); return 1
    if text('assets/hub/hub.json') != dump(d): write(d)
    h0 = text('assets/heritage/heritage.json'); done = put(first(d))
    for c in CHAIN:
        q = subprocess.run([sys.executable] + c, cwd=ROOT, capture_output=True, text=True)
        if q.returncode: print(q.stdout, q.stderr); return 1
    if text('assets/heritage/heritage.json') != h0: done.append('assets/heritage/heritage.json')
    done += put(last(d)); done += stamp(done, d); done = list(dict.fromkeys(done))
    if any(p.startswith('episodes/') for p in done): subprocess.run([sys.executable, 'scripts/build_search.py'], cwd=ROOT, check=True, capture_output=True)
    if not quiet: print('허브 %d건 → ' % len(d['items']) + ('바뀐 파일 %d개\n  ' % len(done) + '\n  '.join(done) if done else '모든 출력이 이미 허브와 같다'))
    return 0


# ───── 검사 ─────
def validate(d, files=True):
    bad = []; S = load('assets/hub/schema.json'); F = S['$defs']['item']['properties']; T = {'string': str, 'integer': int, 'number': (int, float), 'array': list, 'object': dict}; seen = {}
    for r in d['items']:
        i = r.get('id', '?'); B = lambda m: bad.append('%s: %s' % (i, m))
        if i in seen: B('겹친 번호')
        seen[i] = r
        for k in S['$defs']['item']['required']:
            if k not in r: B('필수 칸 없음: ' + k)
        for k, v in r.items():
            f = F.get(k)
            if f is None: B('모르는 칸: ' + k); continue
            f = S['$defs'][f['$ref'].split('/')[-1]] if '$ref' in f else f
            if not isinstance(v, T[f['type']]) or isinstance(v, bool): B(k + ' 형식'); continue
            if 'enum' in f and v not in f['enum']: B('%s 값: %s' % (k, v))
            if 'pattern' in f and not re.search(f['pattern'], v): B('%s 값: %s' % (k, v))
            if f['type'] == 'array' and ('minItems' in f and len(v) < f['minItems'] or 'maxItems' in f and len(v) > f['maxItems']): B('%s 칸 수: %d' % (k, len(v)))
        k = r.get('kind')
        if not str(i).startswith(str(k) + ':'): B('번호 앞머리와 갈래가 다름')
        for q in S['$defs']['need'].get(k, []):
            if q not in r: B('%s 에 꼭 있어야 하는 칸 없음: %s' % (k, q))
        if r.get('year') == 0: B('0년은 없다')
        if 'll' in r and len(r['ll']) == 2 and not (abs(r['ll'][0]) <= 270 and abs(r['ll'][1]) <= 90): B('좌표는 [경도, 위도]: %s' % r['ll'])
        def words(o, where=''):
            for q in ('n', 'role', 'when', 'place', 'd'):
                v = o.get(q)
                if v is None: continue
                if where and isinstance(v, list) and None in v and len(v) == 5 and len(r.get(q, [])) == 5: v = [a if a is not None else b for a, b in zip(v, r[q])]
                if len(v) != 5 or any(not isinstance(x, str) for x in v): B(where + q + ' 는 5개국어'); continue
                if any(v) and not all(v) or q in ('n', 'd', 'role') and not all(v): B(where + q + ' 빈칸')
                for l, s in zip(LANG, v):
                    if l != 'ko' and re.search('[가-힣]', s) or l == 'en' and re.search('[\u3040-\u30ff\u4e00-\u9fff]', s) or l[:2] == 'zh' and re.search('[\u3041-\u3096\u30a1-\u30fa]', s): B('%s%s %s: 다른 언어가 섞임: %s' % (where, q, l, s[:40]))
                    if l == 'zh-TW' and re.search('[这为们对时东车长门马鸟龙]', s) or l == 'zh-CN' and re.search('[這為國們對時東車長門馬鳥龍]', s): B('%s%s %s: 번체·간체 섞임: %s' % (where, q, l, s[:40]))
        words(r)
        for h in r.get('objects', []):
            words(h, '소장품 ')
            if h['years'][0] > h['years'][1]: B('소장품의 해가 뒤바뀜')
        for c, o in r.get('out', {}).items():
            if c not in S['$defs']['channels']: B('모르는 출력: ' + c)
            for q in o.values() if c in ('mon', 'fig') else [o]: words(q, c + ' ')
        if files and r.get('img') and not os.path.exists(P(r['img'])): B('없는 그림: ' + r['img'])
    use = collections.Counter(r['out']['oe']['id'] for r in d['items'] if 'oe' in r.get('out', {}))
    bad += ['One Earth 번호가 겹침: ' + k for k, n in use.items() if n > 1]
    for r in d['items']:
        for k in r.get('out', {}).get('mus', {}).get('keep', []):
            if k not in seen: bad.append('%s: 없는 기록을 가리킴 %s' % (r['id'], k))
        for a in r.get('at', []):
            if a[0] not in d['works']: bad.append('%s: 모르는 작품 %s' % (r['id'], a[0]))
    return bad


def check():
    d = read(); bad = validate(d)
    if not bad:
        if text('assets/hub/hub.json') != dump(d): bad.append('hub.json 의 줄 모양이 다름: scripts/hub.py sync')
        bad += ['출력이 허브와 다름: %s (허브를 고쳤으면 sync, 이 파일을 직접 고쳤으면 그 값을 hub.json 으로 옮긴다)' % p for p, s in {**first(d), **last(d)}.items() if not os.path.exists(P(p)) or text(p) != s]
        for c in CHAIN:
            q = subprocess.run([sys.executable] + c + ['--check'], cwd=ROOT, capture_output=True, text=True)
            if q.returncode: bad.append('%s --check: %s' % (c[0], (q.stdout + q.stderr).strip()[-300:]))
        pic = {f[:-5] for f in os.listdir(P('assets/portraits/512')) if f.endswith('.webp')}; per = {key(r) for r in d['items'] if r['kind'] == 'person'}; her = {f[:-5] for f in os.listdir(P('assets/heritage/img')) if f.endswith('.webp')}; hh = {os.path.basename(r['img'])[:-5] for r in d['items'] if r['kind'] in ('site', 'relic') and 'img' in r}
        bad += ['허브에 없는 초상화: ' + k for k in sorted(pic - per)] + ['허브에 없는 문화재 도해: ' + k for k in sorted(her - hh)]; left = oe_people(d)[1]
        if left: print('🟡 One Earth 에 그 장면의 항목이 없어 카드에 붙지 않은 초상화: ' + ', '.join(left))
    n = collections.Counter(r['kind'] for r in d['items']); print('\n'.join('🔴 ' + b for b in bad[:40])); print('허브 %d건 %s · 확인을 기다리는 글 %d건 · 어긋남 %d건' % (len(d['items']), dict(n), sum(r.get('review') == 'wait' for r in d['items']), len(bad))); return 1 if bad else 0


def drift():
    d = read(); n = 0; WB = load('assets/wordbook/maps.json')['items']; strip = lambda s: re.sub(r'<[^>]+>', '', s or '').strip()
    for r in d['items']:
        f = r.get('from')
        if not f: continue
        a = f.split(':')
        if a[0] == 'wordbook/maps': now = next((x['d'] for x in WB if x['m'] == a[1] and x['t'][0] == a[2]), None)
        else:
            E = load('episodes/%s/episode.json' % a[0].split('/')[1] if '/' in a[0] else a[0]); S = next(s for s in E['scenes'] if s['no'] == int(a[1])); p = next((p for p in S['pins'] if p['id'] == a[2]), None); now = p and [strip(p.get(a[3]))]
            if now and a[3] == 'name': now = [re.split(r'\s*—\s*', now[0])[-1]]
        if not now or now[0] != r['d'][0]: n += 1; print('🟡 %s: 원래 글(%s)과 다름\n   허브  %s\n   작품  %s' % (r['id'], f, r['d'][0], now and now[0]))
    print('작품의 글에서 옮겨 온 기록 %d건 가운데 달라진 것 %d건' % (sum('from' in r for r in d['items']), n)); return 0


def show(q):
    d = read(); L = [r for r in d['items'] if r['id'] == q or key(r) == q] or [r for r in d['items'] if q in ' '.join(r['n'])]
    for r in L[:12]:
        o = r['out']; w = ['지도 모형: ' + ', '.join(o['mon'])] if 'mon' in o else []; w += ['유물 팝업: ' + (o.get('her', {}).get('key') or key(r))] if 'her' in o or 'mon' in o else []; w += ['One Earth: ?item=' + o['oe']['id']] if 'oe' in o else []; w += ['위인 카드: ' + ', '.join(o['fig'])] if 'fig' in o else []
        w += ['지도 레이어: %s 장면 %s' % (c['page'], x['sc']) for a, c in d['works'].items() if c.get('connect') for x in slice_(d, a)['items'] if x['id'] == r['id']]
        print(r['id'], '·', ' / '.join(r['n'])); [print('   →', x) for x in w]
    return 0 if L else 1


def selftest():
    d = read(); g = next(r for r in d['items'] if r['id'] == 'site:colosseum'); n = 0; V = [lambda r: r.pop('n'), lambda r: r.update(id='site:Colosseum'), lambda r: r.update(kind='relic'), lambda r: r.update(n=r['n'][:4]), lambda r: r['n'].__setitem__(1, '콜로세움'), lambda r: r['n'].__setitem__(3, '罗马竞技场门'), lambda r: r.update(year=0), lambda r: r.update(ll=[41.9, 112.5]), lambda r: r.update(memo='x'), lambda r: r.update(img='assets/none.webp'), lambda r: r['out'].update(tv={}), lambda r: r['d'].__setitem__(2, '')]
    for f in V:
        r = copy.deepcopy(g); f(r); hit = bool(validate({'works': d['works'], 'items': [r]})); n += hit
        if not hit: print('못 찾음:', V.index(f))
    ok = n == len(V) and not validate({'works': d['works'], 'items': [g]}) and bool(validate({'works': d['works'], 'items': [g, g]}))
    Y = {'BC 509~264': [-509, -264], 'BC 27~AD 14': [-27, 14], 'AD 98~117': [98, 117], 'AD 395': [395, 395], '11~14세기': [1001, 1400], '1545~17C': [1545, 1700], '1232–70': [1232, 1270], 'BC 13세기': [-1300, -1201], '1914.06~08': [1914, 1914], '427–475': [427, 475], '1627·1636': [1627, 1636], '비교': None}
    for k, v in Y.items():
        if years(k) != v: ok = False; print('해를 잘못 읽음:', k, years(k))
    print('자가 점검 %s: 일부러 어긴 %d가지 가운데 %d가지를 찾음, 해 읽기 %d가지' % ('통과' if ok else '실패', len(V), n, len(Y))); return 0 if ok else 1


if __name__ == '__main__':
    a = sys.argv[1:] or ['check']
    sys.exit({'sync': sync, 'check': check, 'drift': drift, 'selftest': selftest}[a[0]]() if a[0] != 'show' else show(' '.join(a[1:])))
