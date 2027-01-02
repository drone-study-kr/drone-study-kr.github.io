#!/usr/bin/env python3
"""통합 검색(🔍 바로열기)의 자료를 만든다. 표준 라이브러리만 쓴다

  python3 scripts/build_search.py           assets/search/ 의 자료를 새로 쓴다
  python3 scripts/build_search.py --check   원본과 어긋나면 실패한다(usan_qa.py 의 P04 가 부른다)

원본은 하나씩이고 여기에 글을 옮겨 적지 않는다.
  작품        index.html(홈 카드와 그 번역) · specials/index.html
  사건 · 장면  episodes/<편>/episode.json 의 장면과 핀 · assets/wordbook/<편>.json
  명언        assets/quotes.json
  단어        assets/wordbook/maps.json, 거기에 없는 지도는 episode.json 의 gloss

나오는 파일
  search-index.json   모든 언어의 이름과 연도(어느 언어로 쳐도 찾는다). 줄 = [종류, 작품 번호, 장면 번호 또는 항목 이름, [시작 해, 끝 해] 또는 0, [이름 5개국어]]
  search-<언어>.json  그 언어의 [연도 글, 한 줄 설명, 찾기에만 쓰는 낱말]. 줄 차례는 위와 같다
  두 파일의 rev 가 같아야 짝이 맞는다
"""
import glob
import hashlib
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = 'assets/search'
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
SUM = {'ko': 90, 'en': 170, 'ja': 90, 'zh-TW': 80, 'zh-CN': 80}      # 한 줄 설명의 길이(글자)
# 지도와 짝이 되는 3D 영상 지도. 이름은 지도 이름 + 3D
FILM = {'exploration': 'discovery', 'history': 'korea', 'money-power': 'moneypower', 'world-civ': 'worldciv'}
# 홈 카드가 없는 문화재 도감. 이름은 각 쪽의 제목과 같다
RELIC = {
    'cheomseongdae-3d': ['경주 첨성대 3D', 'Cheomseongdae Observatory, Gyeongju 3D', '慶州 瞻星台 3D', '慶州瞻星臺 3D', '庆州瞻星台 3D'],
    'dabotap-3d': ['불국사 다보탑 3D', 'Dabotap Pagoda, Bulguksa 3D', '仏国寺 多宝塔 3D', '佛國寺多寶塔 3D', '佛国寺多宝塔 3D'],
    'seokgatap-3d': ['불국사 석가탑 3D', 'Seokgatap Pagoda, Bulguksa 3D', '仏国寺 釈迦塔 3D', '佛國寺釋迦塔 3D', '佛国寺释迦塔 3D'],
}


def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def load(p):
    return json.loads(read(p))


def flat(v):
    """설명 덩어리(글 · 목록)를 한 줄로"""
    return ' '.join(flat(x) for x in v) if isinstance(v, (list, tuple)) else str(v or '')


def tidy(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', str(s or '')))).strip()


def cut(s, n):
    """문장이나 낱말 사이에서 자른다"""
    s = tidy(s)
    if len(s) <= n:
        return s
    t = s[:n]
    m = max(t.rfind(x) for x in ('. ', '。', '! ', '? '))
    if m >= n * .5:
        return t[:m + 1].strip()
    k = t.rfind(' ')
    return (t[:k] if k >= n * .6 else t).rstrip(' ,·、，—-') + '…'


# ── 해 읽기 ── assets/usannote-deeplink.js 의 years() 와 같은 규칙. 기원전은 음수다
def years(t):
    s = str(t or '')
    s = re.sub(r'[$₩€£¥]\s*[\d,.]+', ' ', s)
    s = re.sub(r'(\d{4})\s*\.\s*\d{1,2}(?:\s*[~–-]\s*\d{1,2}(?!\d))?', r'\1 ', s)
    s = re.sub(r'\d{1,2}(?:\s*[~–·-]\s*\d{1,2})?\s*[월月]', ' ', s)
    out, era = [], 1
    for m in re.finditer(r'(BC|기원전)?\s*(AD|서기)?\s*(\d{1,5})(?!\d)\s*(세기|C\b)?', s, re.I):
        n = int(m.group(3))
        if m.group(1):
            era = -1
        elif m.group(2) or era < 0 and out and n > out[-1]['n']:
            era = 1
        out.append(dict(n=n, cen=bool(m.group(4)), era=era, at=m.end(), frm=m.start()))
    for i in range(len(out) - 2, -1, -1):
        if out[i + 1]['cen'] and not out[i]['cen'] and out[i]['n'] <= 21 and re.match(r'^\s*[~–-]\s*$', s[out[i]['at']:out[i + 1]['frm']]):
            out[i]['cen'] = True
    r = []
    for k, o in enumerate(out):
        if o['cen']:
            r.append([(o['n'] - 1) * 100 + 1, o['n'] * 100] if o['era'] > 0 else [-o['n'] * 100, -(o['n'] - 1) * 100 - 1])
            continue
        n, p = o['n'], out[k - 1] if k else None
        if p and not p['cen'] and p['era'] == o['era'] and n < 100 and p['n'] >= 1000:
            n += p['n'] // 100 * 100
        r.append([o['era'] * n, o['era'] * n])
    return r


def span(t):
    """달력의 해만. '몇 년 전'과 항해 거리 같은 숫자는 해가 아니다"""
    s = str(t or '')
    if re.search(r'년\s*전|나노미터|킬로미터|광년|미터', s):
        return 0
    # 명작관 · 스페셜의 글: '1867년 11월 8일 정오' 의 날짜는 뺀다
    s = re.sub(r'\d{1,2}\s*일', ' ', s)
    y = [x for x in years(s) if x[0] and abs(x[0]) <= 9999]
    return [min(x[0] for x in y), max(x[1] for x in y)] if y else 0


def dated(t):
    """명작관 · 스페셜처럼 해가 아닌 숫자가 섞이는 글: '년'이나 '세기'가 붙었거나 네 자리일 때만"""
    return span(t) if re.search(r'\d\s*(년|세기)|기원전|서기|(?<![\d,])\d{4}(?![\d,])', str(t or '')) else 0


class Index:
    def __init__(self):
        self.works, self.at, self.rows, self.text = [], {}, [], {l: [] for l in LANGS}
        self.cat = {}
        self.color = {}                                          # 색의 원본은 theme-map.json 하나다. 바꾸면 --check 가 잡는다
        for k, c in load('assets/theme-map.json')['categories'].items():
            self.color[k] = c['color']
            for w in c['works']:
                self.cat[w] = k

    def work(self, slug, path, names, years_, sums, cat=None):
        self.at[slug] = len(self.works)
        k = cat or self.cat.get(slug, 'museum')
        self.works.append([path, k, self.color[k]])
        self.add('w', slug, 0, years_[0] and span(years_[0]), names, years_, sums)

    def add(self, kind, slug, ref, yr, names, years_, sums, words=None):
        names = [tidy(n) for n in names]
        if len(names) != 5 or not all(names):
            raise SystemExit('5개국어 이름이 비었음: %s %s %s' % (slug, ref, names))
        self.rows.append([kind, self.at[slug], ref, yr or 0, names if len(set(names)) > 1 else names[:1]])
        for i, l in enumerate(LANGS):
            row = [tidy(years_[i]), cut(sums[i], SUM[l])]
            if words and tidy(words[i]):
                row.append(tidy(words[i]))
            self.text[l].append(row)


def spans5(s):
    """<span data-l="ko">…</span> 다섯"""
    d = dict(re.findall(r'<span data-l="([\w-]+)">(.*?)</span>', s, re.S))
    return [tidy(d.get(l)) for l in LANGS] if all(l in d for l in LANGS) else None


def home(ix):
    src = read('index.html')
    t = json.JSONDecoder().raw_decode(src, src.index('{', src.index('var I18N = ')))[0]
    tr = lambda s: [s] + [t.get(l, {}).get(s) or s for l in LANGS[1:]]
    seen = set()
    for m in re.finditer(r'<article class="card acc c34"[^>]*data-href="\./([\w-]+-map)\.html"[^>]*>(.*?)</article>', src, re.S):
        slug, body = m.groups()
        if slug in seen:
            continue
        seen.add(slug)
        h, y, p = (re.search(x, body, re.S).group(1) for x in (r'<h3[^>]*>(.*?)</h3>', r'<span class="meta"[^>]*>(.*?)</span>', r'<p class="sig"[^>]*>(.*?)</p>'))
        ix.work(slug, slug + '.html', tr(tidy(h)), tr(tidy(y)), tr(tidy(p)))
    maps = sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(ROOT, '*-map.html')))
    if sorted(seen) != maps:
        raise SystemExit('홈 카드와 지도 파일이 다름: %s' % sorted(set(maps) ^ seen))
    for m in re.finditer(r'<li data-topic="[\w-]+" data-bm="([\w-]+)"><a href="\./((?:museum|specials)/[\w-]+\.html)">(.*?)</li>', src, re.S):
        slug, path, body = m.groups()
        if slug in seen:
            continue
        seen.add(slug)
        ix.work(slug, path, spans5(re.search(r'<h3>(.*?)</h3>', body, re.S).group(1)), [''] * 5, spans5(re.search(r'<p>(.*?)</p>', body, re.S).group(1)))
    # 스페셜 목록에만 있는 네 편
    sp = read('specials/index.html')
    tx = json.JSONDecoder().raw_decode(sp, sp.index('{', sp.index('var T={')))[0]
    links = list(dict.fromkeys(re.findall(r'href="(?:\./)?([\w-]+-3d)\.html"', sp)))
    for k, slug in enumerate(x for x in links if x not in seen):
        if k >= len(tx['ko']['i']):
            break
        ix.work(slug, 'specials/%s.html' % slug, [tx[l]['i'][k][0] for l in LANGS], [''] * 5, [tx[l]['i'][k][2] for l in LANGS])
        seen.add(slug)
    # 3D 영상 지도와 문화재 도감
    for slug in maps:
        f = FILM.get(slug[:-4], slug[:-4]) + '-3d'
        if os.path.exists(os.path.join(ROOT, f + '.html')):
            r = next(k for k, x in enumerate(ix.rows) if x[0] == 'w' and x[1] == ix.at[slug])
            n = ix.rows[r][4]
            ix.work(f, f + '.html', [x + ' 3D' for x in (n if len(n) == 5 else n * 5)], [ix.text[l][r][0] for l in LANGS], [ix.text[l][r][1] for l in LANGS], ix.works[ix.at[slug]][1])
    for slug, n in RELIC.items():
        ix.work(slug, slug + '.html', n, [''] * 5, [''] * 5, 'world_history')


def maps(ix):
    gl = load('assets/wordbook/maps.json')
    have = {g['m'] for g in gl['items']}
    for p in sorted(glob.glob(os.path.join(ROOT, 'episodes/*/episode.json'))):
        ep = os.path.basename(os.path.dirname(p))
        slug = ep + '-map'
        j = load(os.path.relpath(p, ROOT))
        tr = [j] + [j['i18n'][l] for l in LANGS[1:]]
        pick = lambda o, k, d='': o.get(k) or d
        for i, s in enumerate(j['scenes']):
            S = [t['scenes'][i] for t in tr]
            yr = span(s.get('year')) or span(s.get('tagYear'))
            if yr and isinstance(s.get('endYear'), (int, float)):
                yr = [yr[0], int(max(yr[1], s['endYear']))]
            # 장면: 제목과 첫 설명. 요점 · 사실에 나오는 이름은 찾기에만 쓴다
            ix.add('s', slug, i + 1, yr, [pick(x, 'title') for x in S], [pick(x, 'year') or pick(x, 'tagYear') for x in S], [pick(x, 'lede') or pick(x, 'headline') for x in S],
                   [' · '.join([pick(x, 'headline')] + [flat(f[0]) for f in x.get('facts') or [] if f]) for x in S])
            seen = {tidy(s.get('title'))}
            for k, pin in enumerate(s.get('pins') or []):
                P = [x['pins'][k] if k < len(x.get('pins') or []) else {} for x in S]
                n = [pick(x, 'name') or pick(x, 'short') for x in P]
                if not all(n) or tidy(n[0]) in seen:
                    continue
                seen.add(tidy(n[0]))
                ix.add('e', slug, i + 1, span(pin.get('year')) or span(pin.get('yearTxt')), n, [pick(x, 'yearTxt') or pick(x, 'year') for x in P], [pick(x, 'exam') for x in P],
                       [' · '.join(y for y in (pick(x, 'place'), pick(x, 'people'), pick(x, 'short')) if y and tidy(y) not in tidy(pick(x, 'name'))) for x in P])
        if ep not in have:
            for no, L in j['gloss'].items():
                for k, g in enumerate(L):
                    G = [g] + [t['gloss'][no][k] for t in tr[1:]]
                    ix.add('d', slug, int(no), 0, [x[0] for x in G], [''] * 5, [x[1] for x in G])
    for g in gl['items']:
        ix.add('d', g['m'] + '-map', g['n'], 0, g['t'], [''] * 5, g['d'])


def books(ix):
    """명작관 · 스페셜: 단어장과 같은 자료. 장면 번호는 단어장의 '바로 가기'와 같고, 지구 타임머신의 사건은 항목 이름(item)으로 연다"""
    for p in sorted(glob.glob(os.path.join(ROOT, 'assets/wordbook/*-3d*.json')) + glob.glob(os.path.join(ROOT, 'assets/wordbook/cosmic-zoom.json'))):
        name = os.path.basename(p)[:-5]
        j = load(os.path.relpath(p, ROOT))
        if j['slug'] not in ix.at:
            raise SystemExit('홈에 없는 작품: ' + j['slug'])
        for i, x in enumerate(j['items']):
            l = x['l']
            sub = [flat(y['d'][0]) if y.get('d') and isinstance(y['d'][0], list) and len(y['d'][0]) == 1 else '' for y in l]
            ix.add('s' if name == j['slug'] else 'e', j['slug'], i + 1 if name == j['slug'] else x['id'], dated(l[0].get('y')), [y['t'] for y in l], [y.get('y', '') for y in l], [y.get('s') or flat(y.get('d')) for y in l], sub)


def quotes(ix):
    for q in load('assets/quotes.json')['quotes']:
        slug = q['work'] if q['work'] in ix.at else q['work'] + '-map'
        ref = q.get('scene')
        if ref is None:
            ids = [x['id'] for x in load('assets/wordbook/%s.json' % q['work'])['items']]
            ref = ids.index(q['item']) + 1
        y = q.get('year_5lang') or {l: q['year'] for l in LANGS}
        ix.add('q', slug, ref, span(q['year']), [q['person'][l] for l in LANGS], [y[l] for l in LANGS], [''] * 5)
        for l in LANGS:                                          # 명언은 줄이지 않는다. 출처는 찾기에만 쓴다
            ix.text[l][-1] = [tidy(y[l]), tidy(' '.join(q['quote_5lang'][l])), tidy(q['source'][l])]


# ── 오늘의 한 장면(홈) ── 지도 11편의 장면을 그대로 뽑는다. 제목 · 해 · 설명은 모두 episode.json 의 글이고 여기서 새로 쓰지 않는다
DAILY = {'ko': 64, 'en': 120, 'ja': 62, 'zh-TW': 50, 'zh-CN': 50}


def daily():
    """차례: 편마다 첫 장면에서 끝 장면까지를 고르게 편 뒤 섞는다. 같은 편이 이틀 이어지지 않게 한다. 해가 없는 장면(비교 · 정리)은 뺀다"""
    pool = []
    for p in sorted(glob.glob(os.path.join(ROOT, 'episodes/*/episode.json'))):
        slug = os.path.basename(os.path.dirname(p)) + '-map'
        j = load(os.path.relpath(p, ROOT))
        tr = [j['scenes']] + [j['i18n'][l]['scenes'] for l in LANGS[1:]]
        n = len(j['scenes'])
        for i, s in enumerate(j['scenes']):
            if span(s.get('year')) or span(s.get('tagYear')):
                pool.append(((i + .5) / n, slug, i, [t[i] for t in tr]))
    pool.sort(key=lambda x: x[:2])
    order, left = [], []
    for x in pool:
        (left if order and order[-1][1] == x[1] else order).append(x)
    for x in left:                                               # 이웃과 겹친 것은 양옆이 다른 편인 가장 가까운 자리로 옮긴다
        ok = [k for k in range(1, len(order)) if x[1] not in (order[k - 1][1], order[k][1])]
        order.insert(min(ok, key=lambda k: abs(order[k][0] - x[0])), x)
    if order[0][1] == order[-1][1]:                              # 한 바퀴를 돌아 처음으로 이어질 때도
        order[-1], order[-2] = order[-2], order[-1]
    out = {}
    for a, l in enumerate(LANGS):
        rows = []
        for _, slug, i, S in order:
            x = S[a]
            row = [slug, i + 1, tidy(span(S[0].get('year')) and x.get('year') or x.get('tagYear') or x.get('year')), tidy(x.get('title')), cut(x.get('lede') or x.get('headline'), DAILY[l])]
            if not all(row):
                raise SystemExit('오늘의 한 장면에 빈칸: %s %s %s' % (slug, i + 1, l))
            rows.append(row)
        out['daily-%s.json' % l.lower()] = rows
    return out


def build():
    ix = Index()
    home(ix)
    maps(ix)
    books(ix)
    quotes(ix)
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    lines = lambda a: '[\n' + ',\n'.join(dump(x) for x in a) + '\n]'
    body = {'search-index.json': '"langs":%s,"works":%s,"rows":%s}\n' % (dump(LANGS), lines(ix.works), lines(ix.rows))}
    for l in LANGS:
        body['search-%s.json' % l.lower()] = '"rows":%s}\n' % lines(ix.text[l])
    rev = hashlib.sha256(''.join(body[k] for k in sorted(body)).encode()).hexdigest()[:10]
    files = {k: '{"rev":"%s",%s' % (rev, v) for k, v in body.items()}
    files.update({k: '{"rows":%s}\n' % lines(v) for k, v in daily().items()})
    return files, ix, rev


JS = OUT + '/search-engine.js'


def stamp(rev):
    src = read(JS)
    return src, re.sub(r"(var REV = ')[^']*(')", r'\g<1>%s\2' % rev, src)


def problems(root=None):
    """원본과 어긋난 파일 이름. usan_qa.py 의 P04 도 이것을 부른다"""
    global ROOT
    ROOT = os.path.abspath(root or ROOT)
    try:
        files, _, rev = build()
        src, want = stamp(rev)
    except (Exception, SystemExit) as e:
        return ['원본을 읽어 자료를 만들 수 없음: %s %s' % (type(e).__name__, str(e)[:200])]
    return [OUT + '/' + k for k, v in files.items() if not os.path.exists(os.path.join(ROOT, OUT, k)) or read('%s/%s' % (OUT, k)) != v] + ([JS + ' 의 REV'] if want != src else [])


def main():
    if '--check' in sys.argv:
        bad = problems()
        if bad:
            print('검색 자료가 원본과 다름: %s\n  python3 scripts/build_search.py 를 돌리고 함께 커밋하세요.' % ', '.join(bad))
            return 1
        print('검색 자료 = 원본')
        return 0
    files, ix, rev = build()
    src, stamped = stamp(rev)
    os.makedirs(os.path.join(ROOT, OUT), exist_ok=True)
    for k, v in files.items():
        with open(os.path.join(ROOT, OUT, k), 'w', encoding='utf-8') as f:
            f.write(v)
    if stamped != src:
        with open(os.path.join(ROOT, JS), 'w', encoding='utf-8') as f:
            f.write(stamped)
    n = {}
    for r in ix.rows:
        n[r[0]] = n.get(r[0], 0) + 1
    print('작품 %d · 장면 %d · 사건 %d · 명언 %d · 단어 %d = %d줄' % (n['w'], n['s'], n['e'], n['q'], n['d'], len(ix.rows)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
