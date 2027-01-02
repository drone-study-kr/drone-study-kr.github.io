#!/usr/bin/env python3
"""아서왕 지도 자료 검사와 팩트 리포트.

  python3 myth/arthur/tools/check_spec.py             검사
  python3 myth/arthur/tools/check_spec.py --report    docs/MYTH_ARTHUR_FACT_CHECK.md 를 다시 만든다
  python3 myth/arthur/tools/check_spec.py --selftest  일부러 어긴 자료가 걸리는지

A01 장면 6~8개, 아이콘은 키트에 있는 이름, 쓰지 않는 장소와 출처 0
A02 5개국어 빈칸 0, 번체·간체 섞임 0, K·M 축약 0, 상투어 0
A03 [추정]: 추정지(estimated)마다 까닭과 출처. 장면의 글에 쓴 [추정] 의 수는 5개국어가 같다. 추정지뿐인 장면은 역사 글에 [추정] 이 있다
A04 숫자: 같은 글의 두 자리 이상 수는 5개국어가 같다
A05 출처: 전설·역사·장소마다 하나 이상, 옛 문헌은 확인한 길(web · via · human)을 적는다. 주소는 https
A06 좌표: 땅 위, 지도 범위 안, 영국은 국가 격자(OS grid)와 0.3km 안. 격자가 없으면 check: human
A07 아서가 실제로 있었다고 적은 글 0
"""
import copy, json, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
load = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
ZH = load('scripts/usan_qa_zh.json')
TAG = {'ko': '[추정]', 'en': '[est.]', 'ja': '[推定]', 'zh-TW': '[推定]', 'zh-CN': '[推定]'}
BAN = re.compile(r'전환점|역사를 바꾼|새로운 시대를|turning point|changed history|new era|転換点|歴史を変えた|轉捩點|转折点|改變歷史|改变历史')
REAL = re.compile(r'실존 인물이다|실존했다|was a real king|実在した王|真實存在的國王|真实存在的国王')


def osgb(ref):
    """OS 격자 → WGS84 위도·경도(수 m 오차)"""
    from math import sin, cos, tan, atan2, hypot, radians, degrees, sqrt
    L = 'ABCDEFGHJKLMNOPQRSTUVWXYZ'; ref = ref.replace(' ', ''); a, b = L.index(ref[0]), L.index(ref[1]); d = ref[2:]; n = len(d) // 2; h = 10 ** (5 - n)
    E = (((a - 2) % 5) * 5 + b % 5) * 1e5 + int(d[:n]) * h + h / 2; N = (19 - a // 5 * 5 - b // 5) * 1e5 + int(d[n:]) * h + h / 2
    A, B, F, la0, lo0 = 6377563.396, 6356256.909, .9996012717, radians(49), radians(-2); e2 = 1 - B * B / A / A; m = (A - B) / (A + B); la, M = la0, 0
    while N + 100000 - M >= 1e-5:
        la += (N + 100000 - M) / (A * F)
        M = B * F * ((1 + m + 1.25 * m**2 + 1.25 * m**3) * (la - la0) - (3 * m + 3 * m**2 + 21 / 8 * m**3) * sin(la - la0) * cos(la + la0) + 15 / 8 * (m**2 + m**3) * sin(2 * (la - la0)) * cos(2 * (la + la0)) - 35 / 24 * m**3 * sin(3 * (la - la0)) * cos(3 * (la + la0)))
    v = A * F / sqrt(1 - e2 * sin(la)**2); r = A * F * (1 - e2) / (1 - e2 * sin(la)**2)**1.5; t = tan(la); s = 1 / cos(la); D = E - 400000
    p = la - t / (2 * r * v) * D**2 + t / (24 * r * v**3) * (5 + 3 * t * t + (v / r - 1) * (1 - 9 * t * t)) * D**4
    q = lo0 + s / v * D - s / (6 * v**3) * (v / r + 2 * t * t) * D**3 + s / (120 * v**5) * (5 + 28 * t * t + 24 * t**4) * D**5
    v = A / sqrt(1 - e2 * sin(p)**2); x, y, z = v * cos(p) * cos(q), v * cos(p) * sin(q), v * (1 - e2) * sin(p)
    S, rx, ry, rz = 1 - 20.4894e-6, *[radians(i / 3600) for i in (.1502, .247, .8421)]
    X, Y, Z = 446.448 + x * S - rz * y + ry * z, -125.157 + rz * x + y * S - rx * z, 542.06 - ry * x + rx * y + z * S
    a, e2, h = 6378137, 1 - (6356752.3142 / 6378137)**2, hypot(X, Y); p = atan2(Z, h * (1 - e2))
    for _ in range(9): p = atan2(Z + e2 * a / sqrt(1 - e2 * sin(p)**2) * sin(p), h)
    return degrees(p), degrees(atan2(Y, X))


def rings(g):
    out = []
    for poly in g['coast']:
        rs = []
        for r in poly:
            x = y = 0; pts = []
            for i in range(0, len(r), 2): x += r[i]; y += r[i + 1]; pts.append((x / g['k'], y / g['k']))
            rs.append(pts)
        out.append(rs)
    return out


def inside(x, y, r):
    c = False
    for i in range(len(r)):
        (a, b), (e, f) = r[i], r[i - 1]
        if (b > y) != (f > y) and x < (e - a) * (y - b) / (f - b) + a: c = not c
    return c


def texts(o, path=''):
    """5개국어 묶음을 모두 찾는다"""
    if isinstance(o, dict):
        if 'ko' in o: yield path, o
        else:
            for k, v in o.items(): yield from texts(v, path + '/' + k)
    elif isinstance(o, list):
        for i, v in enumerate(o): yield from texts(v, '%s/%d' % (path, i + 1))


def check(A, U, G, icons):
    bad = []; ng = lambda *a: bad.append(' '.join(map(str, a))); S = A['scenes']; P = A['places']; R = A['sources']
    if not 6 <= len(S) <= 8: ng('A01 장면 수', len(S))
    if [s['no'] for s in S] != list(range(1, len(S) + 1)): ng('A01 장면 번호')
    used, src = set(), set()
    for s in S:
        if s['icon'] not in icons: ng('A01 없는 아이콘', s['icon'])
        for k in ('legend', 'history'):
            if not s['src'].get(k): ng('A05 출처 없음', s['id'], k)
            src |= set(s['src'].get(k, []))
        for p in s['places']:
            used.add(p['id']); src |= set(p['src'])
            if p['id'] not in P: ng('A01 없는 장소', p['id'])
            if p['tie'] not in ('named', 'estimated'): ng('A03 모르는 값', p['tie'])
            if not p['src'] or not p.get('basis'): ng('A03 까닭이나 출처가 없음', s['id'], p['id'])
        if all(p['tie'] == 'estimated' for p in s['places']) and TAG['ko'] not in s['history']['ko']: ng('A03 추정지뿐인데 [추정] 표기가 없음', s['id'])
    for i in src - set(R): ng('A05 없는 출처', i)
    for i, q in R.items():
        if q.get('via'): src.add(q['via'])
        if q['checked'] not in ('web', 'via', 'human') or q['checked'] == 'via' and q.get('via') not in R or q['checked'] == 'web' and not q.get('url'): ng('A05 확인한 길이 없음', i)
        if q.get('url') and not q['url'].startswith('https://'): ng('A05 주소', i)
    for i in set(R) - src: ng('A01 쓰지 않는 출처', i)
    for i in set(P) - used: ng('A01 쓰지 않는 장소', i)
    for where, o in [*texts(A), *texts(U, 'ui')]:
        for l in LANGS:
            t = o.get(l, '')
            if not t.strip(): ng('A02 빈칸', where, l); continue
            if re.search(r'\d(?:K|M|B)\b', t): ng('A02 축약', where, l)
            if BAN.search(t): ng('A02 상투어', where, l)
            if REAL.search(t): ng('A07 실존 단정', where, l)
            if l == 'zh-TW' and set(t) & set(ZH['simplified_only']): ng('A02 번체에 간체', where, set(t) & set(ZH['simplified_only']))
            if l == 'zh-CN' and set(t) & set(ZH['traditional_only']): ng('A02 간체에 번체', where, set(t) & set(ZH['traditional_only']))
        if len({o.get(l, '').count(TAG[l]) for l in LANGS}) > 1: ng('A03 [추정] 수가 언어마다 다름', where)
        n = {l: sorted(set(re.findall(r'\d+(?:\.\d+)?', o.get(l, '')))) for l in LANGS}
        big = {l: [x for x in v if len(x) > 1] for l, v in n.items()}
        if len({tuple(v) for v in big.values()}) > 1: ng('A04 숫자가 다름', where, big)
    land = rings(G); merc = lambda la: math.degrees(math.log(math.tan(math.pi / 4 + math.radians(la) / 2))); W, B, E, T = G['box']
    for i, p in P.items():
        x, y = p['ll'][0], merc(p['ll'][1])
        if not (W < x < E and B < y < T): ng('A06 지도 밖', i); continue
        if not any(inside(x, y, r[0]) and not any(inside(x, y, h) for h in r[1:]) for r in land):
            near = min(math.hypot((x - a) * math.cos(math.radians(p['ll'][1])), (y - b) * math.cos(math.radians(p['ll'][1]))) for r in land for a, b in r[0]) * 111.2
            if near > 1.5: ng('A06 바다 위', i, round(near, 1), 'km')
        if p.get('grid'):
            la, lo = osgb(p['grid']); d = math.hypot((la - p['ll'][1]) * 111.2, (lo - p['ll'][0]) * 111.2 * math.cos(math.radians(la)))
            if d > .3: ng('A06 격자와 다름', i, round(d, 2), 'km')
        elif p.get('check') != 'human': ng('A06 좌표 확인 표시 없음', i)
    return bad


def report(A):
    N = {'ko': '한국어', 'en': 'English', 'ja': '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文'}; R = A['sources']; CH = {'web': '웹 확인', 'via': '간접 확인', 'human': '사람 대조 필요'}
    order = []
    def ref(ids):
        for i in ids:
            if i not in order: order.append(i)
        return ' '.join('[%d]' % (order.index(i) + 1) for i in ids)
    est = sum(p['tie'] == 'estimated' for s in A['scenes'] for p in s['places']); named = sum(len(s['places']) for s in A['scenes']) - est
    o = ['# 아서왕 전설과 영국 유적: 팩트 검증 리포트 (5개국어)', '', '`myth/arthur/data/arthur.json`에서 만든 문서입니다. 손으로 고치지 말고 JSON을 고친 뒤 `python3 myth/arthur/tools/check_spec.py --report`를 돌립니다.', '',
         '- **전설**은 옛 문헌의 줄거리, **역사**는 연대기·발굴·유물로 확인되는 것과 확인되지 않는 것입니다.',
         '- **[추정]**은 그곳이 이야기의 장소인지, 또는 그 연대가 맞는지 확정되지 않았다는 뜻입니다. 유적 자체는 모두 실제로 있습니다.',
         '- 출처의 `웹 확인`은 이번 작업에서 검색 결과나 본문을 본 것, `간접 확인`은 원문이 아니라 함께 적은 해설로 본 것, `사람 대조 필요`는 이번에 펴 보지 못한 것입니다. **공개 전에 사람이 대조해야 합니다.**', '',
         '장면 %d개 · 장소 %d곳 · 장면과 장소의 연결 %d건(문헌에 이름 %d, 추정 %d) · 출처 %d건' % (len(A['scenes']), len(A['places']), est + named, named, est, len(R)), '']
    for s in A['scenes']:
        o += ['## %d. %s' % (s['no'], ' · '.join(s['title'][l] for l in LANGS)), '', '| | 전설 | 역사 |', '|---|---|---|']
        o += ['| %s | %s | %s |' % (N[l], s['legend'][l], s['history'][l]) for l in LANGS]
        o += ['| 출처 | %s | %s |' % (ref(s['src']['legend']), ref(s['src']['history'])), '', '이야기의 때: %s · 글로 적힌 때: %s · 유적·기록의 때: %s' % tuple(s['when'][k]['label']['ko'] + (' [추정]' if s['when'][k].get('est') else '') for k in ('story', 'text', 'site')), '']
        o += ['| 장소 | 연결 | 까닭 (한국어 / English) | 좌표 | 출처 |', '|---|---|---|---|---|']
        for p in s['places']:
            q = A['places'][p['id']]; o.append('| %s · %s | %s | %s / %s | %.4f, %.4f%s | %s |' % (q['name']['ko'], q['name']['en'], '[추정]' if p['tie'] == 'estimated' else '문헌에 이름', p['basis']['ko'], p['basis']['en'], q['ll'][1], q['ll'][0], ' (OS %s)' % q['grid'] if q.get('grid') else ' (**사람 대조 필요**)', ref(p['src'])))
        o.append('')
    for i in [q.get('via') for q in R.values() if q.get('via')]: ref([i])
    o += ['## 출처', '', '| 번호 | 출처 | 연대 | 확인 |', '|---:|---|---|---|']
    for n, i in enumerate(order, 1):
        q = R[i]; t = '[%s](%s)' % (q['title'], q['url']) if q.get('url') else q['title']; o.append('| %d | %s | %s | %s%s |' % (n, t, q.get('date', ''), CH[q['checked']], ' [%d]' % (order.index(q['via']) + 1) if q.get('via') else ''))
    o += ['', '지도 바탕: Natural Earth 1:10m 해안선·강·음영(공개 자료).', '']
    open(os.path.join(ROOT, 'docs/MYTH_ARTHUR_FACT_CHECK.md'), 'w', encoding='utf-8').write('\n'.join(o))


if __name__ == '__main__':
    A, U, G = (load('myth/arthur/data/%s.json' % n) for n in ('arthur', 'ui', 'geo'))
    sys.path.insert(0, os.path.join(ROOT, 'assets/myth-icons')); import build; icons = set(build.ICONS)
    if '--selftest' in sys.argv:
        T = [('A01', lambda a: a['scenes'][0].update(icon='dragon')), ('A02 빈칸', lambda a: a['scenes'][1]['legend'].update(ja='')), ('A02 번체에 간체', lambda a: a['scenes'][1]['title'].update({'zh-TW': '剑'})), ('A03 까닭', lambda a: a['scenes'][2]['places'][0].update(src=[])),
             ('A03 [추정]', lambda a: a['scenes'][2]['history'].update(en=a['scenes'][2]['history']['en'].replace(' [est.]', ''))), ('A04', lambda a: a['scenes'][4]['history'].update(ja=a['scenes'][4]['history']['ja'].replace('1290', '1920'))), ('A05', lambda a: a['scenes'][3]['src'].update(legend=['nobody'])), ('A06 바다', lambda a: a['places']['paimpont'].update(ll=[-4, 49.5])), ('A06 격자', lambda a: a['places']['cadbury'].update(ll=[-2.53, 51.1])), ('A07', lambda a: a['scenes'][0]['history'].update(ko='아서는 실존 인물이다.'))]
        miss = 0
        for k, f in T:
            a = copy.deepcopy(A); f(a); hit = any(x.startswith(k) for x in check(a, U, G, icons)); miss += not hit; print('🟢' if hit else '🔴 놓침', k)
        sys.exit(miss > 0)
    bad = check(A, U, G, icons)
    for b in bad: print('🔴', b)
    if '--report' in sys.argv: report(A); print('docs/MYTH_ARTHUR_FACT_CHECK.md 를 만듦')
    print('장면 %d · 장소 %d · 출처 %d · 🔴 %d' % (len(A['scenes']), len(A['places']), len(A['sources']), len(bad)))
    sys.exit(bool(bad))
