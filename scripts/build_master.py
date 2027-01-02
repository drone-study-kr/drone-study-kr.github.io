#!/usr/bin/env python3
"""허브(assets/usan-master/)의 목록과, One Earth 에서 고친 값을 작품마다 얹을 자료를 만든다. 설명은 docs/USAN_MASTER_SYNC.md

  python3 scripts/build_master.py              one-earth 자료 → data/<편>.json → manifest.json · lock.json 차례로 다시 만든다
  python3 scripts/build_master.py --check      만들지 않고 어긋난 것만 본다(충돌 점검표). 🔴 가 있으면 종료 코드 1
  python3 scripts/build_master.py --check --remote   위에 더해, 가지들이 잠근 커밋보다 앞서갔는지도 본다(git fetch 를 먼저)
  python3 scripts/build_master.py --new ev-rs2c      edits.json 에 고칠 틀을 만든다(지금 값이 was 와 set 에 들어간다)

사람이 고치는 것은 assets/usan-master/master.src.json 과 one-earth/data/edits.json 둘뿐이다."""
import base64, hashlib, json, math, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); HUB = 'assets/usan-master'; LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
LOADER = 'assets/usannote-loader.js'
at = lambda p: os.path.join(ROOT, p)
rb = lambda p: open(at(p), 'rb').read()
rj = lambda p: json.loads(rb(p).decode('utf-8'))
sha = lambda b: hashlib.sha256(b).hexdigest()
dump = lambda o, n=None: (json.dumps(o, ensure_ascii=False, indent=n, separators=(',', ':') if n is None else None) + '\n').encode('utf-8')
RED, YEL = [], []
red, yel = RED.append, YEL.append
def git(*a):
    r = subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True); return r.stdout.strip() if r.returncode == 0 else None
def files(paths):
    out = []
    for p in paths:
        if os.path.isdir(at(p)): out += [os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/') for d, ds, fs in os.walk(at(p)) if '__pycache__' not in d for f in fs]
        elif os.path.exists(at(p)): out.append(p)
        else: red('없는 파일: ' + p)
    return sorted(out)
def km(a, b): return math.hypot((a[0] - b[0]) * math.cos(math.radians((a[1] + b[1]) / 2)), a[1] - b[1]) * 111.2

SRC, EDIT = rj(HUB + '/master.src.json'), rj('one-earth/data/edits.json')

def earth(check):
    r = subprocess.run([sys.executable, at('one-earth/tools/build_items.py')] + (['--check'] if check else []), capture_output=True, text=True, cwd=ROOT)
    if r.returncode: red('one-earth/tools/build_items.py: ' + (r.stderr.strip() or r.stdout.strip()).replace('\n', ' / '))
    return not r.returncode

# ───── 고친 것 살피기 ─────
def edits(items):
    """틀린 것은 여기서 멈춘다. 허브는 승인을 대신하지 않는다"""
    good = {}
    for i, e in EDIT['edits'].items():
        n0, it = len(RED), items.get(i)
        if not it: red('edits %s: 없는 항목' % i); continue
        if not re.fullmatch(r'20\d\d-\d\d-\d\d', str(e.get('ok') or '')): red('edits %s: 사람이 승인한 날(ok)이 없다' % i)
        if not str(e.get('why') or '').strip(): red('edits %s: 근거(why)가 없다' % i)
        if set(e['set']) != set(e['was']) or not set(e['set']) <= {'lat', 'lon', 't', 'y', 'd'}: red('edits %s: was 와 set 의 칸은 서로 같아야 하고 lat lon t y d 만 쓴다' % i); continue
        for k, v in e['set'].items():
            if k in ('lat', 'lon'):
                if not isinstance(v, (int, float)) or abs(v) > (90 if k == 'lat' else 180): red('edits %s: %s 범위' % (i, k))
            elif not (isinstance(v, list) and len(v) == 5 and all(isinstance(x, str) for x in v)) or [not x.strip() for x in v] != [not x.strip() for x in e['was'][k]]: red('edits %s: %s 는 다섯 언어를 모두 적는다' % (i, k))
        if {'lat', 'lon'} & set(e['set']) and len(RED) == n0:
            if not {'lat', 'lon'} <= set(e['set']): red('edits %s: lat 과 lon 은 함께 적는다' % i)
            else:
                d = km((e['was']['lon'], e['was']['lat']), (e['set']['lon'], e['set']['lat']))
                if d > SRC['limits']['moveKm']: red('edits %s: %.0fkm 를 옮긴다(한도 %dkm). 카메라와 부대는 따라가지 않으므로 작품 원본에서 고친다' % (i, d, SRC['limits']['moveKm']))
                for j, o in items.items():
                    if j != i and j not in EDIT['edits'] and km((o['lon'], o['lat']), (e['was']['lon'], e['was']['lat'])) < 1 and o['year'] == it['year']: yel('edits %s: 같은 해 같은 자리의 %s 는 그대로다(T09)' % (i, j))
        if len(RED) == n0: good[i] = e
    return good

# ───── 영상의 사건 ↔ One Earth ─────
def film(w):
    if w['timeline'] == '@inline':
        s = rb(w['page']).decode('utf-8'); m = 'window.__SCENE_TIMELINE=window.__SCENE_TIMELINE||'; return [json.JSONDecoder().raw_decode(s[s.index(m) + len(m):])[0]]
    return [rj(w['timeline'].replace('.json', x + '.json')) for x in w['langs']]
def links(w, items):
    """같은 해이고 핀이 0.12도 안에 있는 사건만 잇는다. 이름이 달라 사람이 이은 것이 아니므로 자리에만 쓴다"""
    out = {}
    for a, S in enumerate(film(w)[0]['scenes']):
        for b, q in enumerate(S['beats']):
            c = sorted((abs(o['lon'] - q['pin'][0]) + abs(o['lat'] - q['pin'][1]), i) for i, o in items.items() if i.startswith('ev-') and o['source'].startswith('usn:%s#' % w['source']) and o['year'] == q['year']) if q.get('pin') else []
            if c and c[0][0] <= .12: out['%d.%d' % (a, b)] = c[0][1]
    return out

def delta(slug, w, E, was, link):
    """그 편의 원본 파일마다 무엇을 얹을지. was 는 고치기 전의 One Earth 값(= 원본의 값)"""
    parts = {}
    def put(f, kind, it): parts.setdefault(f, {'f': f, 'kind': kind, 'items': []})['items'].append(it)
    for i, e in E.items():
        src = was[i]['source']; own = w.get('source') and src.startswith('usn:%s#' % w['source']); key = src.split('#')[-1]
        x = {'id': i, 'key': {k: was[i][k] for k in 'td'}}; T = {k: [e['was'][k], e['set'][k]] for k in 'tyd' if k in e['set']}
        if T: x['text'] = T
        if 'lat' in e['set']: x['ll'] = [[e['was']['lon'], e['was']['lat']], [e['set']['lon'], e['set']['lat']]]
        if i.startswith('her-') and w['kind'] != 'earth':
            if T: put('assets/heritage/heritage.json', 'rows', {**{k: v for k, v in x.items() if k != 'll'}, 'row': key})
            if own and w['kind'] == 'map': put('assets/monuments/data/%s.json' % slug, 'rows', {**x, 'row': key, 'text': {k: v for k, v in T.items() if k != 'y'}})
        elif own and w['kind'] == 'map' and i.startswith('ev-'):
            put(w['episode'], 'map', {**x, 'pin': key[1:]}); ep = rj(w['episode']); n = next((n for n, S in enumerate(ep['scenes']) if any(p['id'] == key[1:] for p in S['pins'])), None); cue = ((ep.get('audio') or {}).get('cues') or {}).get('ko') or []
            if T and n is not None and n < len(cue) and cue[n]: yel('%s %s: 이 장면에는 녹음된 해설이 있다. 해설 자막(audio.cues)과 목소리는 그대로이므로 사실이 달라지면 녹음도 고친다(A03)' % (slug, i))
        elif own and w['kind'] == 'film' and 'll' in x:
            B = film(w)[0]['scenes']; d = [x['ll'][1][n] - x['ll'][0][n] for n in (0, 1)]
            for p, j in link.items():
                if j != i: continue
                a, b = map(int, p.split('.')); v = B[a]['beats'][b]['pin']; near = [x['ll'][1][n] if abs(v[n] - x['ll'][0][n]) < 1e-4 else round(v[n] + d[n], 4) for n in (0, 1)]
                for f in ['@inline'] if w['timeline'] == '@inline' else [w['timeline'].replace('.json', z + '.json') for z in w['langs']]: put(f, 'film', {'id': i, 'at': [a, b], 'll': [v, near]})
        elif w['kind'] == 'book' and own:
            f = 'assets/wordbook/%s.json' % w['source']; m = [q['id'] for q in rj(f)['items'] if q['l'][0]['t'] == was[i]['t'][0]]
            if T and m: put(f, 'book', {**x, 'book': m[0]})
    return [parts[k] for k in sorted(parts)]

def dry(works):
    """실제로 얹는 코드(usan-master.js)를 node 에서 그대로 불러 원본에 얹어 본다. 맞지 않는 칸은 화면에서도 얹히지 않는다"""
    job = {s: {'parts': p, 'inline': film(SRC['works'][s])[0] if any(x['f'] == '@inline' for x in p) else None} for s, p in works.items() if p}
    if not job: return {}
    js = "const H=require(process.argv[1]),fs=require('fs'),J=JSON.parse(fs.readFileSync(0,'utf8')),o={};for(const s in J){const g=o[s]={applied:[],conflicts:[]};for(const p of J[s].parts){const j=p.f==='@inline'?J[s].inline:JSON.parse(fs.readFileSync(p.f,'utf8')),l={applied:[],conflicts:[]};H.PATCH[p.kind](j,p,l);g.applied.push(...l.applied);g.conflicts.push(...l.conflicts.map(c=>p.f+' '+c))}}console.log(JSON.stringify(o))"
    r = subprocess.run(['node', '-e', js, at(HUB + '/usan-master.js')], input=json.dumps(job), capture_output=True, text=True, cwd=ROOT)
    if r.returncode: red('얹어 보기 실패: ' + r.stderr.strip()[:300]); return {}
    return json.loads(r.stdout)

def build(check):
    load = lambda: {i['id']: i for i in rj('one-earth/data/items.json')['items']}
    E = edits(load())      # 승인·근거·거리부터 본다. 하나라도 걸리면 One Earth 파일도 쓰지 않는다
    if RED or not earth(check): return {}
    items = load(); text = [rj('one-earth/data/text-%s.json' % l) for l in LANG]; was = {}
    for i in E:
        was[i] = {'source': items[i]['source'], **{k: [t[i][n] for t in text] for k, n in (('t', 0), ('y', 1), ('d', 3))}}; was[i].update({k: v for k, v in E[i]['was'].items() if k in 'tyd'})
    out, works, D, L = {}, {}, {}, {}
    for s, w in SRC['works'].items():
        if w['kind'] == 'film':
            L[s] = links(w, {**items, **{i: {**items[i], **{k: E[i]['was'][k] for k in ('lat', 'lon') if k in E[i]['was']}} for i in E}})
            T = film(w)
            if any([[q.get('pin') for q in S['beats']] for S in t['scenes']] != [[q.get('pin') for q in S['beats']] for S in T[0]['scenes']] for t in T): red('%s: 언어마다 핀의 자리가 다르다' % s)
        D[s] = delta(s, w, E, was, L.get(s, {})); x = works[s] = {'state': w['state'], 'kind': w['kind']}
        if w.get('attach'): x['attach'] = w['attach']
        if D[s]:
            f = '%s/data/%s.json' % (HUB, s); out[f] = b = dump({'_': 'scripts/build_master.py 가 만든다', 'work': s, 'parts': D[s]}); x['delta'] = {'p': f, 'v': sha(b)[:8], 'sha': sha(b)}
    got = dry(D); reach = {}
    for s, g in got.items():
        for c in g['conflicts']: yel('%s: 얹히지 않는 칸 %s' % (s, c))
        for a in g['applied']: reach.setdefault(a.split(':')[0], {}).setdefault(s, []).append(a.split(':', 1)[1])
    for i in E:
        if not reach.get(i): yel('edits %s: One Earth 에만 반영된다(허브에 이은 작품 가운데 이 항목을 쓰는 곳이 없다)' % i)
    mods, lock = {}, {'_': 'scripts/build_master.py 가 만든다. 어느 가지의 어느 커밋에서 온 어떤 파일인지 잠근 기록. 화면은 읽지 않는다', 'modules': {}, 'links': L, 'reach': reach}
    for k, m in SRC['modules'].items():
        F = []
        for f in m['files']:
            b = rb(f); F.append({'p': f, 'v': sha(b)[:8], 'sri': 'sha384-' + base64.b64encode(hashlib.sha384(b).digest()).decode()})
        mods[k] = {n: m[n] for n in ('version', 'type', 'probe', 'needs', 'hold') if n in m}; mods[k]['files'] = F; T = files(m['tree'])
        lock['modules'][k] = {'title': m['title'], 'version': m['version'], 'branch': m['branch'], 'commit': m['commit'], 'how': m['merged'], 'files': len(T), 'bytes': sum(os.path.getsize(at(f)) for f in T), 'tree': sha(''.join('%s %s\n' % (f, sha(rb(f))) for f in T).encode())}
    data = {f: sha(rb(f))[:8] for f in SRC['data']}
    man = {'_': 'scripts/build_master.py 가 만든다. 손으로 고치지 않는다', 'schema': 'usannote.master/1', 'version': SRC['version'], 'data': data, 'modules': mods, 'works': works}; man['rev'] = sha(dump(man))[:10]; lock['rev'] = man['rev']
    out[HUB + '/manifest.json'] = dump(man); out[HUB + '/lock.json'] = dump(lock, 1); return out

# ───── 충돌 점검 ─────
def audit(remote):
    hub = rb(HUB + '/usan-master.js').decode('utf-8'); V = re.search(r"VERSION = '([\d.]+)'", hub)[1]
    if V != SRC['version']: red('usan-master.js 의 VERSION %s ≠ master.src.json 의 version %s' % (V, SRC['version']))
    # 1 로딩 화면은 허브에 넣지 않는다(H08 잠금)
    if LOADER in json.dumps(SRC): red('로딩 화면은 허브에 올릴 수 없다(H08)')
    # 2 전역 이름
    seen = {}
    for k, m in SRC['modules'].items():
        for g in m['global']:
            if g in seen: red('전역 이름 %s 를 %s 와 %s 가 함께 쓴다' % (g, seen[g], k))
            seen[g] = k
    # 3 모듈 파일이 잠근 커밋과 같은가 · 4 가지가 앞서갔는가 · 5 두 가지가 같은 파일을 고쳤는가
    touched = {}
    for k, m in SRC['modules'].items():
        if git('cat-file', '-e', m['commit']) is None: yel('%s: 커밋 %s 가 이 저장소 사본에 없어 견주지 못함(git fetch origin %s)' % (k, m['commit'], m['branch'])); continue
        for f in (git('diff', '--name-only', m['commit'], '--', *m['paths']) or '').split('\n'):
            if f and f not in m.get('fork', {}) and any(f == t or f.startswith(t + '/') for t in m['tree']): red('%s: %s 가 잠근 커밋 %s 와 다르다. 가지에서 고치고 commit 을 올리거나 fork 에 까닭을 적는다' % (k, f, m['commit']))
        if remote:
            n = git('log', '--oneline', '%s..origin/%s' % (m['commit'], m['branch']), '--', *m['paths'])
            if n: yel('%s: %s 에 아직 받지 않은 커밋 %d개 (%s)' % (k, m['branch'], len(n.split('\n')), n.split('\n')[0]))
            base = git('merge-base', 'origin/main', m['commit']) if m['branch'] != 'main' else None
            for f in (git('diff', '--name-only', base, m['commit']) or '').split('\n') if base else []:
                if f and f != 'STATUS.md': touched.setdefault(f, set()).add(m['branch'])
    for f, b in sorted(touched.items()):
        if len(b) > 1: (yel if any(f in m.get('fork', {}) for m in SRC['modules'].values()) else red)('두 가지가 같은 파일을 고쳤다: %s (%s)' % (f, ', '.join(sorted(b))))
    # 6 작품 쪽: 허브를 한 번만, 엔진보다 먼저 부르는가. 로딩 화면 줄은 그대로인가
    for s, w in SRC['works'].items():
        h = rb(w['page']).decode('utf-8'); t = [(m.start(), m[0]) for m in re.finditer(r'<script[^>]*usan-master\.js[^>]*>', h)]
        if len(t) != 1: red('%s: 허브 줄이 %d개' % (w['page'], len(t))); continue
        if 'data-work="%s"' % s not in t[0][1] or 'v=' + V not in t[0][1]: red('%s: data-work 나 ?v= 가 다르다' % w['page'])
        eng = {'map': 'core-v3.js?', 'film': '<script>', 'earth': '"app.js?', 'book': 'usannote-wordbook.js?'}[w['kind']]; e = h.find(eng, h.find('usannote-3d/lang.js') if w['kind'] == 'film' else 0)
        if e < t[0][0]: red('%s: 허브가 엔진보다 늦다' % w['page'])
    # 7 쪽마다 같은 공용 파일을 다른 ?v= 로 부르는가
    use = {}
    for f in git('ls-files', '*.html').split('\n'):
        if f.startswith(('_backup/', 'docs/')): continue
        for m in re.finditer(r'(?:src|href)="(?:\.\./|/)*(assets/[\w./-]+\.(?:js|css))\?v=([\w.-]+)"', rb(f).decode('utf-8', 'replace')): use.setdefault(m[1], {}).setdefault(m[2], []).append(f)
    for f, v in sorted(use.items()):
        if len(v) > 1: yel('?v= 가 갈린다: %s → %s' % (f, ' · '.join('%s(%d쪽)' % (a, len(b)) for a, b in sorted(v.items()))))

def new(i):
    it = next((x for x in rj('one-earth/data/items.json')['items'] if x['id'] == i), None)
    if not it or i in EDIT['edits']: sys.exit('없는 항목이거나 이미 적혀 있습니다: ' + i)
    t = [rj('one-earth/data/text-%s.json' % l)[i] for l in LANG]; v = {'lat': it['lat'], 'lon': it['lon'], 't': [x[0] for x in t], 'y': [x[1] for x in t], 'd': [x[3] for x in t]}
    EDIT['edits'][i] = {'ok': '', 'why': '', 'was': v, 'set': v}; open(at('one-earth/data/edits.json'), 'wb').write(dump(EDIT, 2)); print('one-earth/data/edits.json 에 %s 를 만들었습니다. set 을 고치고, 고치지 않는 칸은 was 와 set 에서 함께 지우고, ok(승인한 날)와 why(근거)를 적어 주세요' % i)

def main():
    a = sys.argv[1:]
    if '--new' in a: return new(a[a.index('--new') + 1])
    check = '--check' in a; out = build(check)
    if out and not RED:
        old = {os.path.join(HUB, 'data', f).replace(os.sep, '/') for f in (os.listdir(at(HUB + '/data')) if os.path.isdir(at(HUB + '/data')) else []) if f.endswith('.json')} - set(out)
        for f, b in out.items():
            if os.path.exists(at(f)) and rb(f) == b: continue
            if check: red('다시 만들어야 한다: ' + f)
            else: os.makedirs(os.path.dirname(at(f)), exist_ok=True); open(at(f), 'wb').write(b); print('씀  ' + f)
        for f in old:
            if check: red('쓰지 않는 자료가 남아 있다: ' + f)
            else: os.remove(at(f)); print('지움 ' + f)
    audit('--remote' in a)
    for x in RED: print('🔴 ' + x)
    for x in YEL: print('🟡 ' + x)
    print('허브 %s · 모듈 %d · 작품 %d · 고친 것 %d · 🔴 %d · 🟡 %d' % (rj(HUB + '/manifest.json')['rev'] if os.path.exists(at(HUB + '/manifest.json')) else '없음', len(SRC['modules']), len(SRC['works']), len(EDIT['edits']), len(RED), len(YEL))); return 1 if RED else 0
if __name__ == '__main__': sys.exit(main())
