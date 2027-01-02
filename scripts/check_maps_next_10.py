#!/usr/bin/env python3
"""다음 지도 10편의 데이터 스펙(assets/data/maps-next-10/*.json) 검사와 팩트 리포트 생성.

보는 것
  N01  형식: 필수 값, 5개국어 빈칸, 번체·간체 섞임, K/M 축약, 한국어 조사, 상투어
  N02  좌표: [경도, 위도] 차례, 소수 3자리 이상(파일에 적힌 글자로 센다), 길의 끝점 = 핀 또는 그 핀의 정박·상륙점
  N03  해안선: 육군의 길이 바다를, 함대의 길이 육지를 지나지 않는다(Natural Earth 1:10m, 허용 0건)
       강을 다니는 배(river), 배를 육지로 옮긴 일(portage), 호수의 배(lake), 배다리(bridge), 운하(canal), 해안선 자료에서 막혀 보이는 좁은 해협(strait)은 따로 표시하고 건수를 센다
  N04  경로 과밀: 한 장면에서 동시에 켜지는 길 4개 이하, 나란히 겹치는 길 0(S41)
  N05  근거: certainty 가 estimated 인 값에는 출처가 있고, 출처 번호는 모두 sources 에 있다
  N06  연도: 시작 <= 종료, 핀의 해가 장면의 해 안에 있다

  pip install shapely
  python3 scripts/check_maps_next_10.py                 # 10편 모두
  python3 scripts/check_maps_next_10.py --only hannibal
  python3 scripts/check_maps_next_10.py --report        # docs/HISTORY_10_FACT_CHECK.md 를 다시 만든다
  python3 scripts/check_maps_next_10.py --selftest
해안선 자료는 저장소에 넣지 않는다. 처음 한 번 npm 의 world-atlas@2.0.2(퍼블릭 도메인인 Natural Earth)를 받아 임시 폴더에 둔다.
"""
import argparse, functools, glob, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'assets', 'data', 'maps-next-10')
DOC = os.path.join(ROOT, 'docs', 'HISTORY_10_FACT_CHECK.md')
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
MAX_ACTIVE = 4            # S41
PORT_KM = 30              # 항구 핀과 배가 서는 물 위의 점 사이
LAND_MODES, SEA_MODES, FREE_MODES = {'land'}, {'sea'}, {'river', 'portage', 'lake', 'bridge', 'canal', 'strait'}
UNITS = {                 # 수 뒤에 붙는 말
    'people': ['명', '', '人', '人', '人'], 'ships': ['척', ' ships', '隻', '艘', '艘'], 'months': ['개월', ' months', 'か月', '個月', '个月'],
    'days': ['일', ' days', '日', '天', '天'], 'elephants': ['마리', ' elephants', '頭', '頭', '头'], 'horses': ['마리', ' horses', '頭', '匹', '匹'],
    'graves': ['기', '', '基', '座', '座'], 'years': ['년', ' years', '年', '年', '年'], 'guns': ['문', ' guns', '門', '門', '门'],
    'km': ['km', ' km', 'km', '公里', '公里'], 'percent': ['%', '%', '%', '%', '%'], 'pounds': ['파운드', ' pounds', 'ポンド', '磅', '磅'], 'voyages': ['회', ' voyages', '回', '次', '次']}
CLICHE = r'전환점|역사를 바꾼|새로운 시대를 열|turning point|changed history|new era|転換点|歴史を変え|轉捩點|转折点|改變歷史|改变历史'


# ── 해안선 ──
def coast_file():
    for p in (os.environ.get('USAN_LAND10', ''), os.path.join(tempfile.gettempdir(), 'usan-land-10m.json')):
        if p and os.path.exists(p):
            return p
    d = tempfile.mkdtemp()
    subprocess.run(['npm', 'pack', 'world-atlas@2.0.2', '--silent'], cwd=d, check=True, stdout=subprocess.DEVNULL)
    subprocess.run(['tar', 'xzf', glob.glob(d + '/*.tgz')[0], 'package/land-10m.json'], cwd=d, check=True)
    out = os.path.join(tempfile.gettempdir(), 'usan-land-10m.json')
    os.replace(d + '/package/land-10m.json', out)
    return out


@functools.lru_cache(None)
def coast():
    """[(도형, 준비된 도형)] 과 STRtree"""
    from shapely import STRtree
    from shapely.affinity import translate
    from shapely.geometry import Polygon
    t = json.load(open(coast_file()))
    (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']
    arcs = []
    for a in t['arcs']:
        x = y = 0; r = []
        for dx, dy in a:
            x += dx; y += dy; r.append((x * sx + tx, y * sy + ty))
        arcs.append(r)

    def ring(ids):
        r = []
        for i in ids:
            a = arcs[i] if i >= 0 else arcs[~i][::-1]
            r += a[1:] if r else a
        # 날짜변경선을 넘는 땅(러시아 동쪽 끝, 피지)은 이어 편다. 그대로 두면 지구를 가로지르는 가짜 육지 띠가 생긴다
        o, k = [r[0]], 0
        for (x0, _), (x, y) in zip(r, r[1:]):
            k += 360 if x - x0 < -180 else -360 if x - x0 > 180 else 0
            o.append((x + k, y))
        return o if k == 0 else r
    polys = []
    for g in t['objects']['land']['geometries']:
        for p in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]):
            rs = [ring(x) for x in p]
            q = Polygon(rs[0], [h for h in rs[1:] if len(h) > 3])
            q = q if q.is_valid else q.buffer(0)
            for x in getattr(q, 'geoms', None) or [q]:
                if not x.is_empty:
                    polys += [x] + [translate(x, d) for d in (-360, 360) if x.bounds[0] + d < 180 and x.bounds[2] + d > -180 and (x.bounds[0] < -180.01 or x.bounds[2] > 180.01)]
    return polys, STRtree(polys)


def km(a, b):
    from math import radians as r, sin, cos, asin, sqrt
    h = sin(r(b[1] - a[1]) / 2) ** 2 + cos(r(a[1])) * cos(r(b[1])) * sin(r(b[0] - a[0]) / 2) ** 2
    return 12742 * asin(sqrt(h))


def off_coast(path, mode):
    """길이 있으면 안 되는 쪽(배는 육지, 병사는 바다)을 지난 거리 km"""
    from shapely.geometry import LineString
    from shapely.ops import unary_union
    polys, tree = coast()
    L = LineString(path)
    near = [polys[i] for i in tree.query(L, predicate='intersects')]
    on = L.intersection(unary_union(near)) if near else None
    bad = on if mode in SEA_MODES else (L.difference(unary_union(near)) if near else L)
    if bad is None or bad.is_empty:
        return 0.0
    return sum(km(p, q) for g in (getattr(bad, 'geoms', None) or [bad]) if g.geom_type == 'LineString' for p, q in zip(g.coords, g.coords[1:]))


# ── 검사 ──
def texts(o, at=''):
    """5개국어 묶음을 모두 찾는다"""
    if isinstance(o, dict):
        if 'ko' in o and 'en' in o:
            yield at, o
        else:
            for k, v in o.items():
                yield from texts(v, at + '/' + k)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from texts(v, '%s[%d]' % (at, i))


def zh_sets():
    z = json.load(open(os.path.join(ROOT, 'scripts', 'usan_qa_zh.json'), encoding='utf-8'))
    return set(z['simplified_only']), set(z['traditional_only'])


def active_max(routes):
    ts = {r['t'][0] for r in routes}
    return max([sum(r['t'][0] <= t < r['t'][1] for r in routes) for t in ts] or [0])


def overlaps(routes):
    """동시에 켜져 있으면서 나란히 겹치는 길의 짝(S41: 하나만 그린다). 짧은 길의 절반, 100 km 넘게 10 km 안에서 겹치면 걸린다"""
    from shapely.geometry import LineString
    length = lambda g: sum(km(p, q) for x in (getattr(g, 'geoms', None) or [g]) if x.geom_type == 'LineString' for p, q in zip(x.coords, x.coords[1:]))
    out = []
    for i, a in enumerate(routes):
        for b in routes[i + 1:]:
            if a['t'][0] < b['t'][1] and b['t'][0] < a['t'][1]:
                A, B = sorted((LineString(a['path']), LineString(b['path'])), key=length)
                n = length(A.intersection(B.buffer(.1)))
                if n > 100 and n > length(A) / 2:
                    out.append((a['id'], b['id'], n))
    return out


def estimated(o):
    if isinstance(o, dict):
        return (o.get('certainty') == 'estimated') + sum(estimated(v) for v in o.values())
    return sum(estimated(v) for v in o) if isinstance(o, list) else 0


def check(raw):
    d, bad = json.loads(raw), []
    say = lambda code, m: bad.append('%s %s' % (code, m))
    simp, trad = zh_sets()
    for at, t in texts(d):
        for l in LANGS:
            s = t.get(l)
            if not (isinstance(s, str) and s.strip()):
                say('N01', '%s: %s 빈칸' % (at, l)); continue
            if re.search(r'(?<![\w.,])\d[\d,.]*\s?(?:K|k|M|B|bn|mn)\b', s):
                say('N01', '%s: %s 숫자 축약 "%s"' % (at, l, s[:40]))
            if re.search(CLICHE, s):
                say('N01', '%s: %s 상투어 "%s"' % (at, l, re.search(CLICHE, s).group(0)))
        mix = [c for c in t.get('zh-TW', '') if c in simp], [c for c in t.get('zh-CN', '') if c in trad]
        if mix[0] or mix[1]:
            say('N01', '%s: 번체에 간체 %s · 간체에 번체 %s' % (at, mix[0], mix[1]))
        if re.search('[가-힣]', t.get('en', '') + t.get('ja', '') + t.get('zh-TW', '') + t.get('zh-CN', '')):
            say('N01', '%s: 외국어 글에 한글' % at)
    # 소수 자리는 읽어 들인 값이 아니라 파일에 적힌 글자로 센다
    for m in re.finditer(r'\[(-?\d+(?:\.\d+)?),\s?(-?\d+(?:\.\d+)?)\]', re.sub(r'"(?:t|years|bbox|lineWidth|ghostAlpha)":\s?\[[^\]]*\]', '', raw)):
        if any(len(v.partition('.')[2]) < 3 for v in m.groups()):
            say('N02', '소수 3자리 미만 %s' % m.group(0))
    P, S = d['places'], {s['id'] for s in d['sources']}
    for k, p in P.items():
        for f in ('ll', 'anchor', 'shore'):
            if f in p and not (-180 <= p[f][0] <= 180 and -90 <= p[f][1] <= 90):
                say('N02', '%s.%s 범위 밖' % (k, f))
        for f in ('anchor', 'shore'):
            if f in p and km(p['ll'], p[f]) > PORT_KM:
                say('N02', '%s: 핀과 %s 사이 %.0f km' % (k, f, km(p['ll'], p[f])))

    def sourced(o, at):
        if isinstance(o, dict):
            src = o.get('source', [])
            for s in src if isinstance(src, list) else [src]:
                if s not in S:
                    say('N05', '%s: 없는 출처 %s' % (at, s))
            if o.get('certainty') not in (None, 'confirmed', 'estimated'):
                say('N05', '%s: certainty %s' % (at, o['certainty']))
            if o.get('certainty') == 'estimated' and not src:
                say('N05', '%s: 추정인데 출처 없음' % at)
            for k, v in o.items():
                sourced(v, at + '/' + k)
        elif isinstance(o, list):
            for i, v in enumerate(o):
                sourced(v, '%s[%d]' % (at, i))
    sourced({k: v for k, v in d.items() if k != 'sources'}, '')
    last = {}
    for s in d['scenes']:
        n = '장면 %d' % s['no']
        a, b = s['years']
        if a > b or a < d['years'][0] or b > d['years'][1]:
            say('N06', '%s: 연도 %s' % (n, s['years']))
        for p in s['pins']:
            if p['place'] not in P:
                say('N02', '%s: 없는 핀 %s' % (n, p['place']))
            if not a <= p['date']['y'] <= b:
                say('N06', '%s: 핀 %s 의 해 %d 가 장면 밖' % (n, p['place'], p['date']['y']))
        if active_max(s['routes']) > MAX_ACTIVE:
            say('N04', '%s: 동시 경로 %d개' % (n, active_max(s['routes'])))
        for a_, b_, n_ in overlaps(s['routes']):
            say('N04', '%s: 동시에 겹치는 길 %s · %s (%.0f km)' % (n, a_, b_, n_))
        for r in s['routes']:
            at = '%s 경로 %s' % (n, r['id'])
            if r['mode'] not in LAND_MODES | SEA_MODES | FREE_MODES:
                say('N01', '%s: mode %s' % (at, r['mode'])); continue
            if r['unit'] not in d['units'] or not 0 <= r['t'][0] < r['t'][1] <= 100:
                say('N01', '%s: unit 또는 t' % at)
            for w, pt in (('from', r['path'][0]), ('to', r['path'][-1])):
                if pt not in [P[r[w]].get(f) for f in ('ll', 'anchor', 'shore')]:
                    say('N02', '%s: %s 끝점이 %s 와 다름' % (at, w, r[w]))
            if last.get(r['unit'], r['from']) != r['from'] and not r.get('jump'):
                say('N02', '%s: 앞 길의 끝(%s)과 이어지지 않음' % (at, last[r['unit']]))
            last[r['unit']] = r['to']
            if r['mode'] not in FREE_MODES and off_coast(r['path'], r['mode']) > 0.05:
                say('N03', '%s: %s %.1f km' % (at, '육지 위 함대' if r['mode'] in SEA_MODES else '바다 위 육군', off_coast(r['path'], r['mode'])))
    return bad


def stats(d):
    R = [r for s in d['scenes'] for r in s['routes']]
    return dict(scenes=len(d['scenes']), routes=len(R), active=max(active_max(s['routes']) for s in d['scenes']), estimated=estimated(d),
                fixes=len(d['facts']), places=len(d['places']), free=sum(r['mode'] in FREE_MODES for r in R))


# ── 리포트 ──
LN = {'ko': '한국어', 'en': 'English', 'ja': '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文'}
WR = ['통설', 'Common claim', '通説', '常見說法', '常见说法']
OK_ = ['채택', 'Adopted', '採用', '採用', '采用']


def num(f, l):
    i, b = LANGS.index(l), '{:,}'.format(f['n'])
    if 'max' in f:
        b += ('~' if l in ('ko', 'zh-TW', 'zh-CN') else '〜' if l == 'ja' else '–') + '{:,}'.format(f['max'])
    return b + UNITS[f['unit']][i]


def report(ds):
    o = ['# 다음 지도 10편 팩트 검증 리포트 · Fact-check report (5 languages)', '',
         '`assets/data/maps-next-10/*.json`에서 만든 문서입니다. 손으로 고치지 말고 JSON을 고친 뒤 `python3 scripts/check_maps_next_10.py --report`를 돌립니다.', '',
         '- **수정**: 널리 퍼진 통설과 다르게 적은 것. 다섯 언어의 통설과 채택한 문장을 나란히 둡니다.',
         '- **[추정]**: 연대·병력·위치·경로가 확정되지 않아 JSON에 `certainty: "estimated"`와 출처를 함께 적은 것.',
         '- 출처 끝의 `웹 확인`은 이번 작업에서 검색 결과로 내용을 본 것, `문헌`은 원문을 이번에 다시 펴 보지 않고 서지만 적은 것입니다. **`문헌`은 공개 전에 사람의 대조가 필요합니다.**',
         '- 길은 지도에 보이기 위해 단순하게 그린 것입니다. 해안선 검사는 현재 해안선(Natural Earth 1:10m)이 기준이며, 고대의 해안선은 다를 수 있습니다.',
         '- 강(`river`), 배를 육지로 옮긴 길(`portage`), 호수(`lake`, 지금은 사라진 텍스코코호 포함), 배다리(`bridge`), 운하(`canal`), 자료에서 막혀 보이는 좁은 해협(`strait`)은 해안선 검사에서 빼고 편마다 건수를 셉니다.', '',
         '| 편 | 장면 | 경로 | 동시 경로(최대) | [추정] | 수정 |', '|---|---:|---:|---:|---:|---:|']
    for d in ds:
        s = stats(d); o.append('| %d. %s | %d | %d | %d | %d | %d |' % (d['no'], d['title']['ko'], s['scenes'], s['routes'], s['active'], s['estimated'], s['fixes']))
    for d in ds:
        src = {s['id']: i + 1 for i, s in enumerate(d['sources'])}
        ref = lambda x: ' '.join('[%d]' % src[i] for i in x.get('source', []))
        o += ['', '## %d. %s' % (d['no'], ' · '.join(d['title'][l] for l in LANGS)), '', '### 수정 · Corrections', '']
        for i, f in enumerate(d['facts'], 1):
            o += ['**%d-%d** %s%s' % (d['no'], i, '[추정] ' if f['certainty'] == 'estimated' else '', ref(f)), '', '| | %s | %s |' % (WR[0], OK_[0]), '|---|---|---|']
            o += ['| %s | %s | %s |' % (LN[l], f['claim'][l], f['adopted'][l]) for l in LANGS] + ['']
        est = []
        nm = lambda t: ' / '.join(t[l] for l in LANGS)
        for k, p in d['places'].items():
            if p.get('certainty') == 'estimated':
                est.append(('위치', nm(p['name']), '%s, %s' % tuple(p['ll']), ref(p)))
        for s in d['scenes']:
            for p in s['pins']:
                if p.get('certainty') == 'estimated':
                    est.append(('연대', nm(d['places'][p['place']]['name']), '%s%d%s' % ('BC ' if p['date']['y'] < 0 else 'AD ', abs(p['date']['y']), '.' + str(p['date']['m']) if 'm' in p['date'] else ''), ref(p)))
            for f in s['figures']:
                if f['certainty'] == 'estimated':
                    est.append(('수치', nm(f['label']), num(f, 'ko'), ref(f)))
            for r in s['routes']:
                if r.get('certainty') == 'estimated':
                    est.append(('경로', nm(d['units'][r['unit']]['name']), '%s → %s' % (d['places'][r['from']]['name']['ko'], d['places'][r['to']]['name']['ko']), ref(r)))
        o += ['### [추정] · Estimated', '', '| 종류 | 항목 (ko / en / ja / zh-TW / zh-CN) | 값 | 출처 |', '|---|---|---|---|'] + ['| %s | %s | %s | %s |' % e for e in est]
        o += ['', '### 출처 · Sources', '']
        o += ['%d. %s%s — %s' % (src[s['id']], s['cite'], ' <%s>' % s['url'] if s.get('url') else '', {'web': '웹 확인', 'reference': '문헌', 'repo': '기존 편과 같은 값'}[s['checked']]) for s in d['sources']]
    return '\n'.join(o) + '\n'


def selftest():
    """일부러 어긴 예가 걸리는지 본다"""
    L = lambda s: dict(zip(LANGS, [s, 'a', 'あ', '中', '中']))
    mk = lambda mode, a, b: dict(years=[1, 2], title=L('가'), sources=[dict(id='x')], units={'u': {}}, facts=[], places={'a': dict(ll=a, name=L('가')), 'b': dict(ll=b, name=L('나'))},
                                 scenes=[dict(no=1, years=[1, 2], pins=[], figures=[], routes=[{'id': 'r', 'unit': 'u', 'mode': mode, 'from': 'a', 'to': 'b', 't': [0, 9], 'path': [a, b]}])])
    rome, tunis, paris, sea, sea2 = [12.4841, 41.8921], [9.8121, 36.6121], [2.3521, 48.8561], [5.1231, 40.1231], [6.1231, 40.1231]
    has = lambda d, c, raw=None: any(b.startswith(c) for b in check(raw or json.dumps(d)))
    five = mk('land', rome, [12.5841, 41.9921]); five['scenes'][0]['routes'] *= 5
    twin = mk('sea', sea, [8.0123, 40.1231]); twin['scenes'][0]['routes'] *= 2
    est = mk('sea', sea, sea2); est['places']['a']['certainty'] = 'estimated'
    blank = mk('sea', sea, sea2); blank['title']['ja'] = ''
    num_ = mk('sea', sea, sea2); num_['title']['en'] = '20K men'
    T = [('정상 뱃길', not check(json.dumps(mk('sea', sea, sea2)))), ('정상 행군', not check(json.dumps(mk('land', paris, [3.1231, 47.1231])))), ('바다 위 육군', has(mk('land', rome, tunis), 'N03')),
         ('육지 위 함대', has(mk('sea', paris, [3.1231, 47.1231]), 'N03')), ('경로 5개', has(five, 'N04')), ('겹친 길', has(twin, 'N04')), ('날짜변경선 가짜 육지', off_coast([[-20.0, -16.5], [-10.0, -16.5]], 'sea') == 0), ('출처 없는 추정', has(est, 'N05')), ('빈칸', has(blank, 'N01')), ('축약', has(num_, 'N01')),
         ('소수 2자리', has(None, 'N02', json.dumps(mk('sea', sea, sea2)).replace('5.1231', '5.12')))]
    for n, ok in T:
        print('🟢' if ok else '🔴', n)
    return all(ok for _, ok in T)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default=''); a.add_argument('--report', action='store_true'); a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        sys.exit(not selftest())
    ds, red = [], 0
    for f in sorted(glob.glob(os.path.join(DIR, '*.json')), key=lambda f: json.load(open(f, encoding='utf-8'))['no']):
        raw = open(f, encoding='utf-8').read(); d = json.loads(raw); ds.append(d)
        if a.only and a.only not in d['id']:
            continue
        bad, s = check(raw), stats(d); red += len(bad)
        print('%s %2d %-18s 장면 %d · 경로 %d(강·운반·호수·배다리·운하·좁은 해협 %d) · 동시 최대 %d · 추정 %d · 수정 %d · 지점 %d · %.1f KB' % ('🔴' if bad else '🟢', d['no'], d['id'], s['scenes'], s['routes'], s['free'], s['active'], s['estimated'], s['fixes'], s['places'], len(raw.encode()) / 1024))
        for b in bad:
            print('   ', b)
    if a.report:
        os.makedirs(os.path.dirname(DOC), exist_ok=True)
        open(DOC, 'w', encoding='utf-8').write(report(ds)); print('리포트', os.path.relpath(DOC, ROOT))
    sys.exit(bool(red))


if __name__ == '__main__':
    main()
