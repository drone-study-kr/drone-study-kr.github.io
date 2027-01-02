#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""작품 한 편의 원본 works/<slug>/meta.json 하나로 네 곳을 맞춘다

  python scripts/register_work.py --slug <slug> --dry-run   쓰지 않고, 무엇이 바뀌는지만 보여 준다
  python scripts/register_work.py --slug <slug>             네 곳에 쓴다
  python scripts/register_work.py --slug <slug> --check     쓰지 않고, 네 곳이 원본과 다르면 종료 코드 1
  python scripts/register_work.py --slug <slug> --init      원본을 만든다. 이미 공개된 작품이면 지금 자료에서 옮겨 온다
  --slug 대신 --all 을 쓰면 works/ 의 모든 작품을 본다

네 곳
  1 One Earth   assets/my-timeline/one-earth.json 의 사건 · 작품 이름 · 대분류
  2 통합 연표   assets/home-timeline.json 과 그것을 부르는 index.html 의 ?v= (scripts/build_home_timeline.py 가 meta.json 을 읽는다)
  3 작품 색     assets/theme-map.json 의 works. 바뀌면 여기서 나오는 추천작 목록(build_next.py)과 검색 자료(build_search.py)도 함께 만든다
  4 ID · 5개국어  사건 번호 겹침, 출처·팩트 참조, 빠진 언어. 하나라도 어긋나면 아무것도 쓰지 않는다

네 곳을 맞춘 뒤 AI 안내 llms.txt · llms-full.txt(scripts/build_llms.py)도 함께 다시 만든다.
엔진(JS · HTML 본문)은 고치지 않는다. 사람이 이어서 할 일은 '남은 일'로 알려 준다.
종료 코드: 0 정상 · 1 네 곳이 원본과 다름(--check) · 2 원본이 잘못됐거나 쓸 수 없음
칸 설명과 보기는 docs/REGISTER_WORK.md
"""
import argparse, bisect, glob, importlib.util, itertools, json, os, re, sys, tempfile

sys.dont_write_bytecode = True                                        # scripts/__pycache__ 도 저장소에 있다. --dry-run 은 그것도 바꾸지 않는다

LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
SCHEMA = 'usannote.work/1'
EARTH, THEME, HOMELINE, HOME = 'assets/my-timeline/one-earth.json', 'assets/theme-map.json', 'assets/home-timeline.json', 'index.html'
MYTL = 'assets/my-timeline/events.json'
SLUG, EVENT_ID = r'[a-z0-9][a-z0-9-]*', r'[a-z][a-z0-9_-]{0,63}'      # 사건 번호는 내 연표의 공유 링크가 받는 꼴(my-timeline.js 의 validRef)
CERTAINTY = ('real', 'estimated', 'imagined')                         # 실제 / 추정 / 상상
# 지금 화면은 uncertainty 칸을 그리지 않으므로, 실제가 아닌 자리는 지명 뒤에도 적는다
MARK = {'estimated': [' (추정)', ' (estimated)', '（推定）', '（推定）', '（推定）'],
        'imagined': [' (상상)', ' (imagined)', '（架空）', '（虛構）', '（虚构）']}
SOURCE_TYPES = ('text', 'primary', 'scholarship', 'reference', 'dataset')
FACT_STATUS = ('confirmed', 'disputed', 'unverified')
KEYS = {
    'meta': 'schema slug status category title short timeline noTimeline oneEarth literature sources facts events retired',
    'timeline': 'start end endLabel tradition',
    'oneEarth': 'layer group name',
    'literature': 'text unit count',
    'source': 'id type title author year at url checked',
    'fact': 'id claim sources status note',
    'event': 'id year endYear ll pin certainty place title text facts fog legacy oe',
    'fog': 'at teaser',
}


class Stop(Exception):
    """쓸 수 없는 까닭. 사람이 읽을 글 목록"""
    def __init__(self, *why):
        super().__init__('\n'.join(why))
        self.why = list(why)


# ────────────────────────────── 파일 ──────────────────────────────
class Repo:
    """읽은 것과 쓸 것을 기억 속에만 둔다. write() 를 부르기 전에는 디스크가 바뀌지 않는다"""
    def __init__(self, root):
        self.root, self.old, self.new, self.mask = os.path.abspath(root), {}, {}, {}

    def path(self, p):
        return os.path.join(self.root, *p.split('/'))

    def has(self, p):
        return os.path.isfile(self.path(p))

    def disk(self, p):
        if p not in self.old:
            with open(self.path(p), 'rb') as f:
                self.old[p] = f.read()
        return self.old[p]

    def read(self, p):
        p = p.replace(os.sep, '/')
        return self.mask.get(p) or self.new.get(p) or self.disk(p).decode('utf-8').replace('\r\n', '\n')

    def json(self, p):
        try:
            return json.loads(self.read(p))
        except ValueError as e:
            raise Stop('%s: JSON 을 읽지 못함 %s' % (p, e))

    def put(self, p, text):
        self.new[p] = text

    def changed(self):
        return [p for p, t in self.new.items() if not self.has(p) or self.disk(p).decode('utf-8').replace('\r\n', '\n') != t]

    def write(self):
        """모두 쓰거나 하나도 쓰지 않는다. 읽은 뒤 다른 작업이 고친 파일이 있으면 멈춘다"""
        todo, done = self.changed(), []
        for p in todo:
            if self.has(p):
                with open(self.path(p), 'rb') as f:
                    if f.read() != self.disk(p):
                        raise Stop('%s: 읽은 뒤에 다른 작업이 고쳤습니다. 다시 실행하세요' % p)
        try:
            for p in todo:
                crlf = p in self.old and b'\r\n' in self.old[p]
                done.append(p)
                put_bytes(self.path(p), (self.new[p].replace('\n', '\r\n') if crlf else self.new[p]).encode('utf-8'))
        except OSError as e:
            for p in done:
                if p in self.old:
                    put_bytes(self.path(p), self.old[p])
                elif self.has(p):
                    os.remove(self.path(p))
            raise Stop('쓰다가 멈춰 모두 되돌렸습니다: %s' % e)
        return todo

    def tool(self, name):
        """scripts/<name>.py 를 불러와 이 저장소와 아직 쓰지 않은 내용을 보게 한다"""
        p = self.path('scripts/%s.py' % name)
        if not os.path.isfile(p):
            raise Stop('scripts/%s.py 가 없습니다' % name)
        folder = os.path.dirname(p)
        if folder not in sys.path:
            sys.path.insert(0, folder)
        spec = importlib.util.spec_from_file_location('_rw_' + name, p)
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        m.ROOT = self.root
        if hasattr(m, 'read'):
            m.read = self.read
        if hasattr(m, 'load'):
            m.load = self.json
        return m


def put_bytes(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix='.rw-')
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
        os.chmod(tmp, os.stat(path).st_mode & 0o777 if os.path.exists(path) else 0o644)
        os.replace(tmp, path)
    except BaseException:
        os.path.exists(tmp) and os.remove(tmp)
        raise


def meta_path(slug):
    return 'works/%s/meta.json' % slug


def page_of(repo, slug):
    return next((p for p in (d + slug + '.html' for d in ('', 'museum/', 'specials/')) if repo.has(p)), None)


def hidden_page(repo, p):
    """검색에 내놓지 않은 쪽 = 아직 공개하지 않은 작품"""
    return bool(re.search(r'<meta name="robots" content="[^"]*noindex', repo.read(p)[:20000]))


def pretty(o, pad=''):
    """5개국어 묶음처럼 짧은 것은 한 줄로: 고친 칸만 diff 에 보인다"""
    s = json.dumps(o, ensure_ascii=False)
    if not isinstance(o, (dict, list)) or not o or len(s) + len(pad) <= 110 or isinstance(o, dict) and set(o) == set(LANGS):
        return s
    inner = pad + '  '
    rows = [json.dumps(k, ensure_ascii=False) + ': ' + pretty(v, inner) for k, v in o.items()] if isinstance(o, dict) else [pretty(v, inner) for v in o]
    a, b = '{}' if isinstance(o, dict) else '[]'
    return a + '\n' + ',\n'.join(inner + r for r in rows) + '\n' + pad + b


# ────────────────────────────── 원본 검사 ──────────────────────────────
class Checker:
    def __init__(self, repo):
        self.repo, self.err, self.warn = repo, [], []
        p = 'scripts/usan_qa_zh.json'
        z = repo.json(p) if repo.has(p) else {}
        self.zh = {'zh-TW': set(z.get('simplified_only', '')), 'zh-CN': set(z.get('traditional_only', ''))}

    def keys(self, o, kind, where):
        if not isinstance(o, dict):
            self.err.append('%s: { } 로 적습니다' % where)
            return False
        for k in o:
            if k not in KEYS[kind].split() and not k.startswith('_'):
                self.err.append('%s: 모르는 칸 "%s"' % (where, k))
        return True

    def five(self, v, where, soft=False):
        """5개국어가 모두 있고 섞이지 않았는지"""
        if not isinstance(v, dict) or set(v) != set(LANGS):
            have = set(v) if isinstance(v, dict) else set()
            self.err.append('%s: 5개국어가 아님(빠짐 %s%s)' % (where, ', '.join(l for l in LANGS if l not in have) or '없음', ' · 모르는 언어 ' + ', '.join(sorted(have - set(LANGS))) if have - set(LANGS) else ''))
            return False
        for l in LANGS:
            s = v[l]
            if not isinstance(s, str) or not s.strip():
                self.err.append('%s %s: 비었음' % (where, l))
                return False
            bad = []
            if l != 'ko' and re.search('[가-힣]', s):
                bad.append('한글이 섞임')
            if l.startswith('zh') and re.search('[ぁ-ゖァ-ヺ]', s):
                bad.append('가나가 섞임')
            mix = ''.join(sorted(self.zh.get(l, set()) & set(s)))
            if mix:
                bad.append('번체와 간체가 섞임 "%s"' % mix)
            if re.search(r'\d\s?(?:[MKB]|Gyr|Myr)\b', s):
                bad.append('영문 숫자 축약')
            (self.warn if soft else self.err).extend('%s %s: %s' % (where, l, b) for b in bad)
        return True

    def year(self, v, where):
        ok = type(v) is int and v != 0
        if not ok:
            self.err.append('%s: 해는 0 이 아닌 정수(기원전은 음수)여야 함: %r' % (where, v))
        return ok

    def ids(self, rows, kind, rx, where):
        """번호가 있는 목록 → {번호: 줄}"""
        out = {}
        if not isinstance(rows, list):
            self.err.append('%s: [ ] 로 적습니다' % where)
            return out
        for n, r in enumerate(rows, 1):
            if not self.keys(r, kind, '%s %d번째' % (where, n)):
                continue
            i = r.get('id')
            if not isinstance(i, str) or not re.fullmatch(rx, i):
                self.err.append('%s %d번째: 번호 꼴이 맞지 않음 %r' % (where, n, i))
            elif i in out:
                self.err.append('%s: 번호가 겹침 %s' % (where, i))
            else:
                out[i] = r
        return out

    def meta(self, m, slug, cats):
        """한 편. 이 파일 안에서 알 수 있는 것을 모두 본다"""
        E, W = self.err, self.warn
        if not self.keys(m, 'meta', 'meta.json'):
            return
        if m.get('schema') != SCHEMA:
            E.append('schema: "%s" 이어야 함' % SCHEMA)
        if m.get('slug') != slug:
            E.append('slug: 폴더 이름 %s 와 다름 %r' % (slug, m.get('slug')))
        if m.get('status') not in ('draft', 'public'):
            E.append('status: draft 또는 public')
        self.five(m.get('title'), 'title')
        if m.get('short') is not None:
            self.five(m['short'], 'short')
        cat = m.get('category', '')
        if cat is not None and cat not in cats:
            E.append('category: theme-map.json 에 없는 분류 %r (%s, 따로 연 쪽이 없는 작품은 null)' % (cat, ' · '.join(cats)))

        # 통합 연표
        t = m.get('timeline')
        if t is None:
            if cat is not None and not m.get('noTimeline'):
                E.append('timeline: null 이면 noTimeline 에 까닭을 적음')
        elif self.keys(t, 'timeline', 'timeline'):
            val = []
            for k in ('start', 'end'):
                v = t.get(k)
                if isinstance(v, dict):
                    if set(v) == {'ago'} and type(v['ago']) is int and v['ago'] > 0:
                        val.append(-v['ago'])
                    else:
                        E.append('timeline.%s: {"ago": 몇 년 전} 꼴이어야 함' % k)
                elif self.year(v, 'timeline.' + k):
                    val.append(v)
            if len(val) == 2 and val[0] > val[1]:
                E.append('timeline: 시작이 끝보다 늦음')

        # 출처 → 팩트 → 사건
        S = self.ids(m.get('sources', []), 'source', r'S\d+', 'sources')
        for i, s in S.items():
            if s.get('type') not in SOURCE_TYPES:
                E.append('sources %s: type 은 %s' % (i, ' · '.join(SOURCE_TYPES)))
            if not s.get('title'):
                E.append('sources %s: title 이 비었음' % i)
            if s.get('url'):
                if not re.match(r'https?://[^\s]+$', str(s['url'])):
                    E.append('sources %s: url 은 http(s) 주소' % i)
                if not re.fullmatch(r'\d{4}-\d\d-\d\d', str(s.get('checked', ''))):
                    E.append('sources %s: url 을 확인한 날 checked(YYYY-MM-DD)' % i)
            elif not (s.get('author') and s.get('year')):
                E.append('sources %s: url 이 없으면 author 와 year' % i)
        F = self.ids(m.get('facts', []), 'fact', r'F\d+', 'facts')
        used = {(m.get('literature') or {}).get('text')}
        for i, f in F.items():
            if not f.get('claim'):
                E.append('facts %s: claim 이 비었음' % i)
            if f.get('status') not in FACT_STATUS:
                E.append('facts %s: status 는 %s' % (i, ' · '.join(FACT_STATUS)))
            refs = f.get('sources')
            if not isinstance(refs, list) or not refs:
                E.append('facts %s: 출처가 없음' % i)
                continue
            for r in refs:
                ref = r.get('ref') if isinstance(r, dict) else r
                used.add(ref)
                if ref not in S:
                    E.append('facts %s: 없는 출처 %r' % (i, ref))
        W += ['sources %s: 아무 팩트도 쓰지 않음' % i for i in S if i not in used]

        # 문학 지도
        lit = m.get('literature')
        if lit is not None and self.keys(lit, 'literature', 'literature'):
            if lit.get('text') not in S:
                E.append('literature.text: 읽는 판본을 sources 의 번호로')
            self.five(lit.get('unit'), 'literature.unit')
            if type(lit.get('count')) is not int or lit['count'] < 1:
                E.append('literature.count: 읽는 단위(장·권)의 수')
                lit = dict(lit, count=10 ** 9)

        ev = self.ids(m.get('events', []), 'event', EVENT_ID, 'events')
        cited = set()
        for i, e in ev.items():
            self.event(i, e, F, lit, cited, m.get('status') == 'public')
        W += ['facts %s: 아무 사건도 쓰지 않음' % i for i in F if i not in cited]
        old = [i for i, e in ev.items() if e.get('legacy')]
        if old:
            W.append('옮겨 온 사건 %d건은 실제/추정/상상과 출처를 아직 적지 않음(legacy)' % len(old))
        gone = m.get('retired', [])
        if not isinstance(gone, list) or not all(isinstance(i, str) for i in gone):
            E.append('retired: 내린 사건 번호의 목록')
        else:
            E += ['retired: 내린 번호를 다시 씀 %s' % i for i in gone if i in ev]

        o = m.get('oneEarth')
        if o is None:
            if ev:
                E.append('oneEarth: 사건이 있으면 layer · group · name 이 필요함')
        elif self.keys(o, 'oneEarth', 'oneEarth'):
            if not re.fullmatch(r'[a-z][a-z0-9]*', str(o.get('layer', ''))):
                E.append('oneEarth.layer: 영문 소문자와 숫자')
            self.five(o.get('name'), 'oneEarth.name')
            if not ev:
                E.append('events: oneEarth 에 올릴 사건이 없음')

    def event(self, i, e, F, lit, cited, public):
        E, w, soft = self.err, 'events ' + i, e.get('legacy') is True
        if self.year(e.get('year'), w + ' year') and e.get('endYear') is not None and self.year(e['endYear'], w + ' endYear') and e['endYear'] < e['year']:
            E.append(w + ': endYear 가 year 보다 이름')
        ll = e.get('ll')
        if not (isinstance(ll, list) and len(ll) == 2 and all(type(v) in (int, float) for v in ll) and abs(ll[0]) <= 180 and abs(ll[1]) <= 90):
            E.append('%s: ll 은 [경도, 위도] %r' % (w, ll))
        self.five(e.get('title'), w + ' title', soft)
        self.five(e.get('text'), w + ' text', soft)
        if e.get('place') is not None or not soft:
            self.five(e.get('place'), w + ' place', soft)
        c = e.get('certainty')
        if c not in CERTAINTY and not (soft and c is None and not lit):
            E.append('%s: certainty 는 real(실제) · estimated(추정) · imagined(상상)' % w)
        facts = e.get('facts') or []
        if not facts and not soft:
            E.append(w + ': facts 가 없음(팩트 1개 이상)')
        for f in facts:
            cited.add(f)
            if f not in F:
                E.append('%s: 없는 팩트 %r' % (w, f))
            elif F[f].get('status') == 'unverified':
                (E if public else self.warn).append('%s: 확인하지 않은 팩트 %s 를 씀' % (w, f))
            elif F[f].get('status') == 'disputed' and c == 'real':
                self.warn.append('%s: 논쟁 중인 팩트 %s 인데 real 로 적음' % (w, f))
        fog = e.get('fog')
        if not lit:
            if fog is not None:
                E.append(w + ': fog 는 literature 가 있는 작품에서만')
            return
        if not isinstance(fog, dict) or type(fog.get('at')) is not int or not 0 <= fog['at'] <= lit['count']:
            E.append('%s: fog.at 은 0(처음부터) ~ %s' % (w, lit['count']))
            return
        self.keys(fog, 'fog', w + ' fog')
        if fog['at']:
            T = fog.get('teaser') if isinstance(fog.get('teaser'), dict) else {}
            if not (self.five(T.get('title'), w + ' fog.teaser.title') and self.five(T.get('text'), w + ' fog.teaser.text')):
                return
            for l in LANGS:                                      # 가린 글에 답이 새면 안개가 소용없다
                for k in ('title', 'text', 'place'):
                    s = (e.get(k) or {}).get(l) if isinstance(e.get(k), dict) else None
                    if s and s.strip().lower() in (T['title'][l] + '\n' + T['text'][l]).lower():
                        (self.warn if k == 'place' else E).append('%s %s: 안개 글에 가려야 할 %s 가 그대로 있음 "%s"' % (w, l, k, s[:40]))


def across(repo, metas, err):
    """다른 작품 · 내 연표와 번호가 겹치지 않는지. 하나만 고쳐도 works/ 전체를 본다"""
    seen, layers = {}, {}
    for s, m in metas.items():
        if not isinstance(m, dict):
            continue
        o = m.get('oneEarth')
        if isinstance(o, dict):
            if o.get('layer') in layers:
                err.append('oneEarth.layer %s: %s 와 %s 가 함께 씀' % (o['layer'], layers[o['layer']], s))
            layers[o.get('layer')] = s
        for i in [e.get('id') for e in m.get('events') or [] if isinstance(e, dict)] + list(m.get('retired') or []):
            if seen.setdefault(i, s) != s:
                err.append('사건 번호 %s: %s 와 %s 가 함께 씀' % (i, seen[i], s))
    if repo.has(MYTL):
        err += ['사건 번호 %s: 내 연표(events.json)에 이미 있음' % i for i in sorted(set(seen) & set(repo.json(MYTL)['ev']))]


# ────────────────────────────── 네 곳 만들기 ──────────────────────────────
def zh_num(n):
    d = '零一二三四五六七八九'
    a, b = divmod(n, 10)
    return ((d[a] if a > 1 else '') + '十' if a else '') + (d[b] if b or not a else '')


def earth_event(m, e):
    """meta 의 사건 → one-earth.json 의 사건. 안개가 있으면 가린 글만 내보내고 핀을 세우지 않는다"""
    c, fog, oe = e.get('certainty'), e.get('fog') or {}, e.get('oe') or {}
    hidden = bool(fog.get('at'))
    src = fog['teaser'] if hidden else e
    out = dict(id=e['id'], l=m['oneEarth']['layer'], hist_year=e['year'], x=e['ll'][0], y=e['ll'][1], o=oe.get('o', 'S'))
    out.update((k, oe[k]) for k in ('q', 'mo') if k in oe)
    if e.get('place') and not hidden:
        out['m'] = {l.lower(): e['place'][l] + (MARK[c][i] if c in MARK else '') for i, l in enumerate(LANGS)}
    out['t'] = {l.lower(): [src['title'][l], src['text'][l]] for l in LANGS}
    if hidden or c == 'imagined' or e.get('pin') is False:       # 상상의 자리를 실제 지구본에 핀으로 세우지 않는다
        out['np'] = 1
    if e.get('endYear') is not None:
        out['endYear'] = e['endYear']
    if c in MARK:
        out['uncertainty'] = c
    if m.get('literature'):
        out['experienceMode'] = 'reading'
        out['fog'] = {'at': fog['at'], 'of': m['literature']['count']}
    return out


def same(a, b):
    """1 과 1.0 은 같고 1 과 true 는 다르다"""
    if isinstance(a, dict) and isinstance(b, dict):
        return set(a) == set(b) and all(same(a[k], b[k]) for k in a)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(map(same, a, b))
    return isinstance(a, bool) == isinstance(b, bool) and a == b


def put_earth(repo, m, log):
    o = m.get('oneEarth')
    if not o:
        return log.append(('One Earth', '올리지 않는 작품'))
    d, lay = repo.json(EARTH), o['layer']
    base = len(log)
    groups = {c[0]: c for c in d['cat']}
    if o.get('group') not in groups:
        raise Stop('oneEarth.group: %s 가운데 하나' % ' · '.join(groups))
    lists = [set(u) for u in d['ui'].values()]
    if set(d['ui']) != {l.lower() for l in LANGS} or any(x != lists[0] for x in lists):
        raise Stop('%s: 언어마다 화면 글의 키가 다름' % EARTH)
    was = next((c for c in d['cat'] if lay in c[2]), None)
    if not was:
        words = set(d['ui']['ko'])
        if repo.has('assets/my-timeline/strings.js'):
            words |= set(re.findall(r"^(\w+):'", repo.read('assets/my-timeline/strings.js'), re.M))
        if lay in words:
            raise Stop('oneEarth.layer %s: 화면 글의 키와 겹침. 다른 이름을 쓰세요' % lay)
    if was is not groups[o['group']]:
        if was:
            was[2].remove(lay)
        groups[o['group']][2].append(lay)
        log.append(('One Earth', '작품 %s: %s → %s' % (lay, was[0] if was else '새로', o['group'])))
    if not was:                                                  # 화면 글에 적힌 편수
        n = sum(len(c[2]) for c in d['cat'])
        for l, u in d['ui'].items():
            for k in ('doc', 'title', 'count'):
                if k in u:
                    u[k] = re.sub(r'(?<!\d)%d(?!\d)' % (n - 1), str(n), u[k]).replace(zh_num(n - 1), zh_num(n))
    for l in LANGS:
        u = d['ui'][l.lower()]
        if u.get(lay) != o['name'][l]:
            log.append(('One Earth', '이름 %s: %s → %s' % (l, u.get(lay, '없음'), o['name'][l])))
            u[lay] = o['name'][l]
    live = {e['id']: e for e in d['events']}
    want = {e['id']: earth_event(m, e) for e in m['events']}
    taken = [i for i in want if i in live and live[i]['l'] != lay]
    if taken:
        raise Stop(*['사건 번호 %s: One Earth 의 다른 작품 %s 가 쓰고 있음' % (i, live[i]['l']) for i in taken])
    gone = [i for i, e in live.items() if e['l'] == lay and i not in want]
    lost = [i for i in gone if i not in m.get('retired', [])]
    if lost:
        raise Stop('One Earth 에 공개된 사건 %d건이 원본에 없음: %s' % (len(lost), ', '.join(lost[:12]) + (' …' if len(lost) > 12 else '')),
                   '공유 링크에 쓰인 번호일 수 있습니다. 내릴 것이면 retired 에 적고, 아니면 --init 으로 옮겨 오세요')
    ev = [e for e in d['events'] if e['id'] not in gone]
    at = {e['id']: k for k, e in enumerate(ev)}
    moved = []
    for i, w in want.items():
        e = live.get(i)
        if e is None:
            moved.append(w)
            log.append(('One Earth', '＋ %s %s' % (i, w['t']['ko'][0])))
        elif not same(e, w):
            log.append(('One Earth', '～ %s: %s' % (i, ', '.join(k for k in dict.fromkeys([*e, *w]) if k not in e or k not in w or not same(e[k], w[k])))))
            if e['hist_year'] != w['hist_year']:
                ev[at[i]] = None
                moved.append(w)
            else:
                ev[at[i]] = w
    ev = [e for e in ev if e]
    for w in moved:                                              # 같은 해의 맨 뒤
        ev.insert(bisect.bisect_right([e['hist_year'] for e in ev], w['hist_year']), w)
    log += [('One Earth', '－ %s' % i) for i in gone]
    d['events'] = ev
    repo.put(EARTH, json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    if len(log) == base:
        log.append(('One Earth', '같음 · 사건 %d건' % len(want)))


def put_theme(repo, m, log):
    """theme-map.json 은 works 줄만 고친다. 색과 설명 글은 건드리지 않는다"""
    slug, cat = m['slug'], m['category']
    if cat is None:
        return log.append(('theme-map', '따로 연 쪽이 없는 작품'))
    src = repo.read(THEME)
    want = json.loads(src)
    was = [k for k, c in want['categories'].items() if slug in c['works']]
    if was == [cat]:
        return log.append(('theme-map', '같음 · ' + cat))
    for k in was:
        want['categories'][k]['works'].remove(slug)
    want['categories'][cat]['works'].append(slug)
    out = src
    for k in {*was, cat}:
        out, n = re.subn(r'("%s": \{[^\n]*"works": )\[[^\]]*\]' % re.escape(k), lambda g: g[1] + json.dumps(want['categories'][k]['works'], ensure_ascii=False), out)
        if n != 1:
            raise Stop('%s: %s 의 works 줄을 찾지 못함' % (THEME, k))
    if json.loads(out) != want:
        raise Stop('%s: 고친 결과가 예상과 다름' % THEME)
    repo.put(THEME, out)
    log.append(('theme-map', '%s → %s' % (', '.join(was) or '새로', cat)))


def put_derived(repo, log, slugs):
    """네 곳을 다 고친 뒤 한 번: 통합 연표, 그리고 theme-map 이 바뀌었으면 거기서 나오는 자료"""
    H = repo.tool('build_home_timeline')
    if not hasattr(H, 'meta_of'):
        raise Stop('scripts/build_home_timeline.py 가 works/ 의 meta.json 을 읽지 못하는 옛 판입니다')
    old = {w['id']: w for w in repo.json(HOMELINE)['works']}
    s, works = H.build()
    new = {w['id']: w for w in works}
    other = [k for k in {*old, *new} if old.get(k) != new.get(k) and k not in slugs]
    if other:
        raise Stop('통합 연표가 이 작품과 상관없이 이미 어긋나 있음: %s' % ', '.join(sorted(other)), '먼저 python scripts/build_home_timeline.py 로 맞추세요')
    for k in slugs:
        a, b = old.get(k), new.get(k)
        name = {'a': '시작', 'b': '끝', 'n': '짧은 이름', 't': '제목', 'y': '연도 글', 'cat': '분류', 'href': '주소'}
        log.append(('통합 연표', '%s: %s' % (k, '막대 없음' if not a and not b else '같음 · ' + b['y'][0] if a == b else '새 막대 · ' + b['y'][0] if not a else '막대를 뺌' if not b else
                                         ', '.join('%s %s → %s' % (name[x], a[x][0] if isinstance(a[x], list) else a[x], b[x][0] if isinstance(b[x], list) else b[x]) if x not in 'nty' or a[x][0] != b[x][0] else name[x] + '(외국어)' for x in name if a[x] != b[x]))))
    repo.put(HOMELINE, s)
    repo.put(HOME, re.sub(H.REF, lambda g: g[1] + H.stamp(s), repo.read(HOME)))
    if THEME in repo.changed():
        repo.put('assets/shell/next-works.json', repo.tool('build_next').build())
        B = repo.tool('build_search')
        files, _, rev = B.build()
        for k, v in files.items():
            repo.put('%s/%s' % (B.OUT, k), v)
        repo.put(B.JS, B.stamp(rev)[1])
    for p, v in repo.tool('build_llms').build().items():         # AI 안내 llms.txt · llms-full.txt. 검색 자료를 읽으므로 맨 뒤
        if not repo.has(p) or v != repo.read(p):
            log.append(('llms', p + ' 갱신'))
        repo.put(p, v)


def qa_rules(repo, metas, err, warn):
    """연표 규칙(T08 · T09)은 usan_qa.py 의 것을 그대로 쓴다"""
    mine = {'%s:%s' % (m['oneEarth']['layer'], e['id']) for m in metas.values() if m.get('oneEarth') for e in m['events']}
    if not mine:
        return
    try:
        Q = repo.tool('usan_qa')
        rules, _ = Q.tl_load(repo.path('scripts/qa_rules'))
        fd, p = tempfile.mkstemp(suffix='.json')
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as f:
                f.write(repo.read(EARTH))
            found = Q.event_rules(Q.timeline_file(p), rules)
        finally:
            os.remove(p)
    except (Exception, SystemExit) as e:
        warn.append('usan_qa.py 의 연표 규칙(T08 · T09)을 돌리지 못함: %s %s' % (type(e).__name__, str(e)[:120]))
        return
    for no, rows in found.items():
        for sev, msg in rows:
            if mine & set(re.findall(r'[a-z][a-z0-9]*:[a-z][a-z0-9_-]*', msg)):
                (err if sev == Q.RED else warn).append('%s %s' % (no, msg))


def leftovers(repo, metas):
    """네 곳 밖에서 사람이 할 일"""
    out, home = [], repo.read(HOME)
    cats = repo.json(THEME)['categories']
    qa = repo.read('scripts/usan_qa.py') if repo.has('scripts/usan_qa.py') else ''
    clip = dict(re.findall(r"^    '(\w+)': \('#\w{6}', '#\w{6}', \[([^\]]*)\]\)", qa, re.M))
    for s, m in metas.items():
        if m['category'] is None:
            continue
        c = cats[m['category']]
        if clip and "'%s'" % s not in clip.get(c['clip'], ''):
            out.append("%s: scripts/usan_qa.py 의 CLIP['%s'] 에 작품을 적음(C01)" % (s, c['clip']))
        card = re.search(r'<(?:article|li)\b(?=[^>]*\bdata-bm="%s")[^>]*>.*?</(?:article|li)>' % re.escape(s), home, re.S)
        if not card:
            if '%s.html' % s in (repo.read('specials/index.html') if repo.has('specials/index.html') else ''):
                continue                                         # 스페셜 목록에만 있는 작품
            out.append('%s: 홈 카드가 없음(index.html)' % s)
            continue
        topic = re.search(r'data-topic="([^"]*)"', card[0])
        if topic and next((v['clip'] for k, v in cats.items() if topic[1] in (k, v['topic'])), None) != c['clip']:
            out.append('%s: 홈 카드의 data-topic 이 %s 인데 분류는 %s' % (s, topic[1], m['category']))
        h = re.search(r'<h3[^>]*>(.*?)</h3>', card[0], re.S)
        if h and m['title']['ko'] not in re.sub(r'<[^>]+>', '\n', h[1]).replace('&amp;', '&'):
            out.append('%s: 홈 카드의 제목이 원본과 다름' % s)
    if THEME in repo.changed():
        call = {}
        for g in ('*.html', 'assets/*.js', 'assets/*/*.js', 'museum/silkroad/*.js'):
            for p in glob.glob(os.path.join(repo.root, g)):
                with open(p, encoding='utf-8', errors='replace') as f:
                    for v in set(re.findall(r'theme-map\.json\?v=([\w.]+)', f.read())):
                        call.setdefault(v, []).append(os.path.relpath(p, repo.root).replace(os.sep, '/'))
        out += ['theme-map.json?v=%s 를 부르는 %d개 파일의 ?v= 를 함께 올림: %s' % (v, len(f), ', '.join(sorted(f))) for v, f in call.items()]
    lay = [m['oneEarth']['layer'] for m in metas.values() if m.get('oneEarth') and m['category']]
    if lay and repo.has('assets/my-timeline/view.js') and EARTH in repo.changed():
        links = re.search(r'const workLinks=\{(.*?)\}', repo.read('assets/my-timeline/view.js'), re.S)
        out += ["%s: assets/my-timeline/view.js 의 workLinks 에 작품 주소를 적음" % x for x in lay if links and not re.search(r'\b%s:' % x, links[1])]
    if EARTH in repo.changed() and repo.has('scripts/test_my_earth.py'):
        n, m = len(json.loads(repo.disk(EARTH))['events']), len(repo.json(EARTH)['events'])
        if n != m:
            out.append('scripts/test_my_earth.py 에 적힌 사건 수를 %d → %d 로(합계 1507 도 같은 만큼)' % (n, m))
    return out


def plan(repo, slugs, no_earth):
    """slugs 를 네 곳에 반영한 결과를 repo 에 담는다 → (기록, 경고, 남은 일)"""
    err, warn, log, metas = [], [], [], {}
    for p in sorted(glob.glob(os.path.join(repo.root, 'works', '*', 'meta.json'))):
        s = os.path.basename(os.path.dirname(p))
        try:
            metas[s] = repo.json(meta_path(s))
        except Stop as e:
            (err if s in slugs else warn).extend(e.why)
    err += ['%s 이 없습니다. --init 으로 만드세요' % meta_path(s) for s in slugs if s not in metas and not err]
    if err:
        raise Stop(*err)
    cats = repo.json(THEME)['categories']
    for s in slugs:
        c = Checker(repo)
        c.meta(metas[s], s, cats)
        if not c.err and metas[s]['category'] and metas[s]['status'] == 'public':
            p = page_of(repo, s)
            if not p:
                c.err.append('status 가 public 인데 %s.html 이 없음' % s)
            elif hidden_page(repo, p):
                c.err.append('status 가 public 인데 %s 가 noindex' % p)
        err += ['%s · %s' % (s, x) for x in c.err]
        warn += ['%s · %s' % (s, x) for x in c.warn]
    across(repo, metas, err)
    if err:
        raise Stop(*err)
    mine = {s: metas[s] for s in slugs}
    earth = repo.has(EARTH)
    if not earth and any(m.get('oneEarth') for m in mine.values()):
        if not no_earth:
            raise Stop('%s 이 없습니다(One Earth 가 아직 이 브랜치에 합쳐지지 않음)' % EARTH, '나머지 세 곳만 하려면 --without-one-earth 를 붙이세요')
        warn.append('One Earth 를 건너뜀: %s 이 없음. 합쳐진 뒤 다시 실행해야 합니다' % EARTH)
    for s, m in mine.items():
        at = len(log)
        if earth:
            put_earth(repo, m, log)
        put_theme(repo, m, log)
        log[at:] = [(k, '%s · %s' % (s, v)) for k, v in log[at:]]
        if m['status'] == 'draft':                               # 공개하면 어떻게 될지 미리 셈한다
            repo.mask[meta_path(s)] = json.dumps(dict(m, status='public'), ensure_ascii=False)
    draft = [s for s in slugs if mine[s]['status'] == 'draft' and mine[s]['category'] and not page_of(repo, s)]
    if draft:
        log.append(('통합 연표', '%s: 작품 파일이 아직 없어 셈하지 않음' % ', '.join(draft)))
    elif any(m['category'] for m in mine.values()):
        try:
            put_derived(repo, log, [s for s in slugs if mine[s]['category']])
        except (SystemExit, AssertionError, StopIteration, KeyError) as e:
            raise Stop('이어서 만드는 자료에서 멈춤(홈 카드와 대표 그림이 있는지 보세요): %s %s' % (type(e).__name__, e))
    if earth:
        qa_rules(repo, mine, err, warn)
    if err:
        raise Stop(*err)
    return log, warn, leftovers(repo, mine)


# ────────────────────────────── 원본 만들기 ──────────────────────────────
def five_of(v):
    return dict(zip(LANGS, v))


def guess_timeline(H, row):
    """연표의 막대 한 줄 → meta 의 timeline. 연도 글이 똑같이 나오는 꼴만 받아들인다"""
    def forms(v):
        return [v] + ([{'ago': H.NOW - v}] if v < H.NOW else [])
    tail = re.split(r'[– ]', row['y'][1])[-1]
    for a, b, trad, end in itertools.product(forms(row['a']), forms(row['b']), (False, True), (None, tail)):
        if H.label(H.point(a), H.point(b), trad, end) == row['y']:
            return {k: v for k, v in dict(start=a, end=b, endLabel=end, tradition=trad).items() if v or k in ('start', 'end')}
    raise Stop('통합 연표의 연도 글을 옮기지 못함: %s' % row['y'][0])


def init(repo, slug, layer):
    """지금 공개된 자료에서 원본을 만든다. 아무 데도 없는 작품이면 빈 틀"""
    if repo.has(meta_path(slug)):
        raise Stop('%s 이 이미 있습니다. 지우지 않았습니다' % meta_path(slug))
    cats, page = repo.json(THEME)['categories'], page_of(repo, slug)
    cat = next((k for k, c in cats.items() if slug in c['works']), None)
    d = repo.json(EARTH) if repo.has(EARTH) else None
    if not layer and repo.has('assets/my-timeline/view.js'):
        g = re.search(r"(\w+):'(?:\w+/)?%s'" % re.escape(slug), repo.read('assets/my-timeline/view.js'))
        layer = g and g[1]
    if layer and not d:
        raise Stop('%s 이 없어 사건을 옮길 수 없습니다' % EARTH)
    group = next((c[0] for c in d['cat'] if layer in c[2]), None) if layer else None
    if layer and not group:
        raise Stop('One Earth 에 %s 라는 작품이 없습니다: %s' % (layer, ' '.join(x for c in d['cat'] for x in c[2])))
    blank = five_of([''] * 5)
    m = dict(schema=SCHEMA, slug=slug, status='public' if (page and not hidden_page(repo, page) if cat else group) else 'draft', category=cat, title=blank)
    H = repo.tool('build_home_timeline')
    row = next((w for w in repo.json(HOMELINE)['works'] if w['id'] == slug), None)
    name = five_of([d['ui'][l.lower()][layer] for l in LANGS]) if layer else None
    if row:
        m['title'] = five_of(row['t'])
        if row['n'] != row['t']:
            m['short'] = five_of(row['n'])
        m['timeline'] = guess_timeline(H, row)
    else:
        t = H.titles(repo.read(HOME)).get(slug)
        wb = 'assets/wordbook/%s.json' % slug
        if t or repo.has(wb):
            m['title'] = five_of(t or repo.json(wb)['title'])
        elif name:
            m['title'] = name
        m.update(timeline=None, noTimeline=H.OUT.get(slug, '역사 연대가 없으면 까닭을 적는다' if page or not layer else 'One Earth 에만 있는 작품'))
    if layer:
        m['oneEarth'] = dict(layer=layer, group=group, name=name)
    elif not cat:
        m['oneEarth'] = dict(layer='', group='', name=blank)
    m.update(sources=[], facts=[], events=[])
    for e in d['events'] if layer else []:
        if e['l'] != layer:
            continue
        x = dict(id=e['id'], year=e['hist_year'], ll=[e['x'], e['y']])
        if e.get('np'):
            x['pin'] = False
        if 'm' in e:
            x['place'] = {l: e['m'][l.lower()] for l in LANGS}
        x['title'], x['text'] = ({l: e['t'][l.lower()][k] for l in LANGS} for k in (0, 1))
        m['events'].append(dict(x, legacy=True, oe={k: e[k] for k in ('o', 'q', 'mo') if k in e}))
    return m


# ────────────────────────────── 실행 ──────────────────────────────
def show(title, rows, limit=40):
    if rows:
        print('\n%s %d건' % (title, len(rows)))
        for r in rows[:limit]:
            print('  · ' + r)
        if len(rows) > limit:
            print('  … 나머지 %d건' % (len(rows) - limit))


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, 'reconfigure'):
            s.reconfigure(errors='replace')                      # 윈도 콘솔(cp949)에 없는 글자에서 멈추지 않게
    ap = argparse.ArgumentParser(description='작품 원본(works/<slug>/meta.json) 하나로 One Earth · 통합 연표 · theme-map 을 맞춘다')
    who = ap.add_mutually_exclusive_group(required=True)
    who.add_argument('--slug', help='작품 파일 이름에서 .html 을 뺀 것')
    who.add_argument('--all', action='store_true', help='works/ 의 모든 작품')
    how = ap.add_mutually_exclusive_group()
    how.add_argument('--check', action='store_true', help='쓰지 않고 다르면 종료 코드 1')
    how.add_argument('--init', action='store_true', help='원본을 새로 만든다')
    ap.add_argument('--dry-run', action='store_true', help='쓰지 않고 바뀔 것만 보여 준다')
    ap.add_argument('--layer', help='--init 에서 옮겨 올 One Earth 작품 이름')
    ap.add_argument('--without-one-earth', action='store_true', help='one-earth.json 이 없는 브랜치에서 나머지만')
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))), help='다른 저장소 폴더(검사용)')
    a = ap.parse_args(argv)
    if a.slug and not re.fullmatch(SLUG, a.slug):
        ap.error('--slug 는 영문 소문자, 숫자, - 만')
    if a.init and a.all:
        ap.error('--init 은 --slug 와 함께')
    repo, wrote = Repo(a.root), False
    try:
        if a.init:
            m = init(repo, a.slug, a.layer)
            s = pretty(m) + '\n'
            if a.dry_run:
                print(s, end='')
            else:
                repo.put(meta_path(a.slug), s)
                repo.write()
                print('만듦: %s · 사건 %d건' % (meta_path(a.slug), len(m['events'])))
            todo = ['title 5개국어를 적음'] * (not all(m['title'].values())) + ['One Earth 에서 옮겨 온 사건이 없음. 있는 작품이면 지우고 --layer <이름> 으로 다시'] * (not m['events'] and repo.has(EARTH))
            a.dry_run or show('남은 일', todo)
            return 0
        slugs = [a.slug] if a.slug else sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob(os.path.join(repo.root, 'works', '*', 'meta.json')))
        if not slugs:
            print('works/ 에 원본이 없습니다')
            return 0
        if a.check and a.all:                                    # 아직 공개하지 않은 작품은 네 곳에 없는 것이 맞다
            drafts = [s for s in slugs if repo.json(meta_path(s)).get('status') == 'draft']
            for s in drafts:
                plan(Repo(a.root), [s], a.without_one_earth)
            slugs = [s for s in slugs if s not in drafts]
            if not slugs:
                print('공개한 원본이 없습니다 · draft %d편은 형식 정상' % len(drafts))
                return 0
        log, warn, left = plan(repo, slugs, a.without_one_earth)
        todo = repo.changed()
        for k, v in log:
            print('%-9s %s' % (k, v))
        show('경고', warn)
        if a.check:
            draft = a.slug and repo.json(meta_path(a.slug))['status'] == 'draft'
            show('남은 일', left)
            print('\n' + ('draft: 형식 정상. 아직 네 곳에 쓰지 않는 작품' if draft else '다름: %s\n  python scripts/register_work.py %s' % (', '.join(todo), '--all' if a.all else '--slug ' + a.slug) if todo else '원본 = 네 곳'))
            return 1 if todo and not draft else 0
        if a.dry_run:
            show('바뀔 파일', todo)
            show('남은 일', left)
            print('\n--dry-run: 아무것도 쓰지 않았습니다' + ('' if todo else ' · 원본 = 네 곳'))
            return 0
        repo.mask.clear()
        draft = [s for s in slugs if repo.json(meta_path(s))['status'] == 'draft']
        if draft:
            raise Stop('%s: status 가 draft 입니다. 첫 공개를 사람이 승인하면 public 으로 바꾸고 다시 실행하세요' % ', '.join(draft))
        done = repo.write()
        wrote = bool(done)
        show('쓴 파일', done)
        again = Repo(a.root)
        plan(again, slugs, a.without_one_earth)
        if again.changed():
            raise Stop('쓴 뒤 다시 보니 다름: %s' % ', '.join(again.changed()))
        show('남은 일', left)
        print('\n원본 = 네 곳')
        return 0
    except Stop as e:
        print('주의: 파일은 썼습니다' if wrote else '멈춤: 아무것도 쓰지 않았습니다', file=sys.stderr)
        for w in e.why:
            print('  · ' + w, file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
