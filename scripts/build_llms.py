#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AI 가 읽는 안내 llms.txt(짧은 것)와 llms-full.txt(전편 목록)를 만든다. 표준 라이브러리만 쓴다

  python3 scripts/build_llms.py           두 파일을 새로 쓴다
  python3 scripts/build_llms.py --check   쓰지 않고, 저장된 파일이 지금 작품과 다르면 종료 코드 1

두 파일은 손으로 고치지 않는다. 고정된 글은 scripts/llms/llms.md 와 llms-full.md, 영어 소개는 scripts/llms/works.json 에서 고친다.
작품   : *-map.html · *-3d.html 전부와, assets/theme-map.json 의 works 에 적힌 museum/ · specials/ 작품. 작품 번호(ID)는 파일 이름이다
이름   : works/<작품>/meta.json(scripts/register_work.py) → assets/search/ 의 검색 자료 → 쪽의 <title>
언어   : 쪽이나 그 쪽의 언어 스크립트가 주소의 ?lang= 을 읽는지로 가른다(남다른 쪽은 works.json 의 lang). 낭독은 0바이트가 아닌 녹음 파일이 있는 언어만
공개   : noindex 가 붙은 쪽은 unlisted
출처   : meta.json 의 sources → 쪽의 '자료 출처' 창(#uwd) → episode.json 의 credit → 지형 자료 파일 첫머리. 없으면 없다고 적는다. 여기서 지어내지 않는다
저절로 : register_work.py(작품 등록), build_sitemap.py, build_search.py 가 끝날 때 함께 새로 쓴다
"""
import glob, html, json, os, re, sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://usannote.com/'
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
NAMES = {'ko': 'Korean', 'en': 'English', 'ja': 'Japanese', 'zh-TW': 'Traditional Chinese', 'zh-CN': 'Simplified Chinese'}
TYPES = {'map': 'interactive map', 'film': '3D history film', 'museum': '3D museum piece', 'special': '3D special', 'heritage': '3D heritage page', 'space': 'museum space', 'tool': 'study tool'}
FILES = {'llms.txt': 'scripts/llms/llms.md', 'llms-full.txt': 'scripts/llms/llms-full.md'}
# 화면 언어를 정하는 스크립트. 로딩 화면이나 단어장처럼 언어를 따라 읽기만 하는 공용 파일은 세지 않는다
LANG_JS = r'(?:^|/)(?:usannote-deeplink\.js|usannote-3d/lang\.js|museum-lobby/lobby\.js|(?:stardust|mountaineering|storm-sea)/[\w-]+\.js)$'
READS = r"""\.get\(\s*['"]lang['"]\s*\)"""
MYTL, EARTH, VIEW = 'assets/my-timeline/events.json', 'assets/my-timeline/one-earth.json', 'assets/my-timeline/view.html'
DATE = r'_Last updated: [\d-]+_'


def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def load(p):
    return json.loads(read(p))


def has(p):
    return os.path.isfile(os.path.join(ROOT, p))


def sound(p):
    """자리만 잡아 둔 0바이트 파일은 녹음이 아니다"""
    return has(p) and os.path.getsize(os.path.join(ROOT, p)) > 1000


def text(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s or ''))).strip()


def url(p):
    return SITE + re.sub(r'(^|/)index\.html$', r'\1', p)


def meta_of(slug):
    p = 'works/%s/meta.json' % slug
    return load(p) if has(p) else {}


def head_meta(src, name):
    m = re.search(r'<meta name="%s" content="([^"]*)"' % name, src[:20000])
    return html.unescape(m[1]) if m else ''


# ────────────────────────────── 작품에서 읽기 ──────────────────────────────
def pages():
    """[(ID, 종류, 파일)]. 지도 → 3D 영상 → 명작관 → 스페셜 → 문화재 → 그 밖"""
    out = []
    root = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, '*-map.html')) + glob.glob(os.path.join(ROOT, '*-3d.html')))
    out += [(p[:-5], 'map', p) for p in root if p.endswith('-map.html')]
    films = [p for p in root if p.endswith('-3d.html') and 'usannote-3d/lang.js' in read(p)]
    out += [(p[:-5], 'film', p) for p in films]
    for w in sorted(w for c in load('assets/theme-map.json')['categories'].values() for w in c['works']):
        for d, t in (('museum', 'museum'), ('specials', 'special')):
            if has('%s/%s.html' % (d, w)):
                out.append((w, t, '%s/%s.html' % (d, w)))
    out += [(p[:-5], 'heritage', p) for p in root if p.endswith('-3d.html') and p not in films]
    out += [(k, v['type'], v['page']) for k, v in load('scripts/llms/works.json')['pages'].items() if has(v['page'])]
    out.sort(key=lambda o: list(TYPES).index(o[1]))
    ids = [o[0] for o in out]
    if len(set(ids)) != len(ids):
        sys.exit('작품 번호가 겹침: %s' % sorted(i for i in set(ids) if ids.count(i) > 1))
    return out


def scripts(page, src):
    """쪽이 부르는 저장소 안의 스크립트"""
    for s in re.findall(r'<script\b[^>]*\bsrc="([^"?#]+)', src):
        p = s[1:] if s.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(page), s)).replace(os.sep, '/')
        if '://' not in s and has(p):
            yield p


def voices(slug, kind, page, src):
    """녹음 파일이 실제로 있는 언어"""
    if kind == 'map':
        ep = load('episodes/%s/episode.json' % slug[:-4])
        where = 'roman' if slug == 'roman-empire-map' else slug[:-4]                  # assets/map-lang-audio.js 의 SLUG 와 같다
        n = (ep.get('audio') or {}).get('narration') or {}
        ko = (n.get('*') or n.get('ko') or '').replace('{nn}', '01').replace('../../', '')
        return [l for l in LANGS if (ko and sound(ko) if l == 'ko' else sound('audio/%s/%s/scene-01.mp3' % (where, l.lower())))]
    if kind == 'film':
        at = {'ko': re.search(r'"audio":"([^"]+)"', src), 'en': re.search(r'"audioEn":"([^"]+)"', src)}
        return [l for l in ('ko', 'en') if sound(at[l][1] if at[l] else 'audio/narration/%s-%s.mp3' % (slug, l))]
    if kind == 'special':
        for d in {os.path.dirname(p) for p in scripts(page, src)} | {'specials/' + slug[:-3]}:
            v = [l for l in LANGS if sound('%s/audio/%s/narration.mp3' % (d, l.lower()))]
            if v:
                return v
    return []


def sources(slug, kind, page, src):
    """(출처 목록, 어디에 적혀 있는지)"""
    m = meta_of(slug)
    if m.get('status') == 'public' and m.get('sources'):
        one = lambda s: ', '.join(str(x) for x in (s.get('author'), s.get('title'), s.get('year')) if x) + (' — ' + s['url'] if s.get('url') else '')
        return [one(s) for s in m['sources']], 'work record'
    d = re.search(r'<dialog id="uwd".*?<ul>(.*?)</ul>', src, re.S)
    if d:
        return [text(x) for x in re.findall(r'<li>(.*?)</li>', d[1], re.S)], 'on the page'
    if kind == 'map':
        c = load('episodes/%s/episode.json' % slug[:-4]).get('credit') or {}
        if c.get('foot'):
            return ['%s (%s)' % (c['foot'], c['license']) if c.get('license') else c['foot']], 'on the page'
    for g in re.findall(r'src="([\w-]+-geo\.js)', src):
        first = has(g) and re.match(r'\s*/\*(.*?)\*/', read(g)[:3000], re.S)
        if first and 'Natural Earth' in first[1]:
            return ['Natural Earth (public domain) — coastline and terrain only'], 'data file /' + g
    return [], ''


def search_rows():
    """{쪽: {'w': 이름 5개국어, 's': [(번호, 연도 글, 영어 이름, 한국어 이름)]}}"""
    ix, en = load('assets/search/search-index.json'), load('assets/search/search-en.json')['rows']
    out = {}
    for r, e in zip(ix['rows'], en):
        o = out.setdefault(ix['works'][r[1]][0], {'w': None, 's': []})
        v = r[4] * 5 if len(r[4]) == 1 else r[4]
        if r[0] == 'w':
            o['w'] = v
        elif r[0] == 's':
            o['s'].append((r[2], e[0], v[1], v[0]))
    return out


def collect():
    own, found = load('scripts/llms/works.json'), search_rows()
    period = {w['id']: w['y'][1] for w in load('assets/home-timeline.json')['works']}
    out = []
    for slug, kind, page in pages():
        src, note = read(page), own['works'].get(slug) or own['pages'].get(slug) or {}
        near = ''.join(read(p) for p in scripts(page, src) if re.search(LANG_JS, p))
        link = note['lang'] == 'all' if 'lang' in note else bool(re.search(READS, src) or re.search(READS, near))
        f, m = found.get(page, {'w': None, 's': []}), meta_of(slug)
        name = [m['title'][l] for l in LANGS] if m.get('status') == 'public' and m.get('title') else f['w']
        if not name:
            t = re.search(r'<title>([^<]*)', src)
            ko = note.get('ko') or re.split(r'\s+[—·|]\s+', text(t[1]))[0] if t else slug
            name = [ko, note.get('en') or ko, '', '', '']
        src_list, where = sources(slug, kind, page, src)
        out.append(dict(id=slug, kind=kind, page=page, url=url(page), name=name, en=note.get('en') or name[1], about=note.get('about') or head_meta(src, 'description'),
                        link=link, langs=LANGS if link or 'lang' not in note and 'usan_lang' in src else [(re.search(r'<html[^>]*\blang="([^"]+)', src) or [0, 'ko'])[1]],
                        voice=voices(slug, kind, page, src), public='noindex' not in head_meta(src, 'robots'), period=period.get(slug, ''), src=src_list, where=where, scenes=f['s']))
    return out


def blog():
    """[(파일, 제목 5개국어, 영어 소개)]. 차례는 블로그 목록 그대로"""
    rows = {}
    for l in LANGS:
        rows[l] = {h: (text(t), text(s)) for h, t, s in re.findall(r'<li><a href="([\w-]+\.html)">.*?<strong>(.*?)</strong><span>(.*?)</span>', read('blog/%s/index.html' % l.lower()), re.S)}
    lost = sorted({h for r in rows.values() for h in r} - set.intersection(*(set(r) for r in rows.values())))
    if lost:
        sys.exit('블로그 목록이 언어마다 다름: %s' % ', '.join(lost))
    return [(h, [rows[l][h][0] for l in LANGS], rows['en'][h][1]) for h in rows['ko']]


# ────────────────────────────── 글 만들기 ──────────────────────────────
def timeline(full):
    """나만의 연표, My Earth, One Earth. One Earth 와 My Earth 쪽은 파일이 공개되면 저절로 주소가 붙는다"""
    ev = load(MYTL)
    n, maps = len(ev['ev']), sum(1 for w in ev['works'] if str(w.get('slug', '')).endswith('-map'))
    live = has(VIEW) and 'noindex' not in head_meta(read(VIEW), 'robots')
    o = ['- **My Timeline (내 연표)** — public. Pick from %d events taken from %d of the maps and the Korean history hub, and keep them as your own timeline. Open it from the timeline panel on https://usannote.com/. It is stored only in the visitor\'s browser.' % (n, maps)]
    if full:
        o += ['  - Event IDs are permanent, such as `rs1b`. Event data: https://usannote.com/assets/my-timeline/events.json; titles and dates: `https://usannote.com/assets/my-timeline/text-<ko|en|ja|zh-TW|zh-CN>.json`.',
              '  - A shared timeline is a link of the form `https://usannote.com/#mytl=<ID>.<ID>&t=<title>`. Everything after `#` stays in the browser and is not sent to a server.']
    o.append('- **My Earth** — My Timeline played back on the 3D globe. Public today as "Play on globe" (지구본 재생), which runs inside Earth Time Machine (`earth-time-machine-3d`) at https://usannote.com/museum/earth-time-machine-3d.html.' +
             (' Its own page: %s.' % url(VIEW) if live else ' A separate My Earth page is not public yet.'))
    if live and has(EARTH):
        o.append('- **One Earth** — public. %d events from the site\'s histories on one globe: %s.' % (len(load(EARTH)['events']), url(VIEW)))
    else:
        o.append('- **One Earth** — a single-globe view of the site\'s histories. Not public yet: there is no page to link to or cite.')
    return '\n'.join(o)


def line(w):
    tag = [] if w['public'] else ['unlisted']
    if w['langs'] != LANGS:
        tag.append('/'.join(NAMES.get(l, l) for l in w['langs']) + ' only')
    return '- [%s (%s)](%s): %s%s' % (w['name'][0], w['en'], w['url'], w['about'], ' (%s)' % ', '.join(tag) if tag else '')


def registry(works):
    o = ['| ID | Type | Status | Screen | ?lang= | Voice | Credits |', '|---|---|---|---|---|---|---|']
    for w in works:
        o.append('| `%s` | %s | %s | %s | %s | %s | %d |' % (w['id'], TYPES[w['kind']], 'public' if w['public'] else 'unlisted', '5' if w['langs'] == LANGS else ', '.join(w['langs']),
                                                            'yes' if w['link'] else 'no', ', '.join(w['voice']) or '–', len(w['src'])))
    return '\n'.join(o)


def entry(w):
    o = ['### %s' % w['en'], '', '- ID: `%s`' % w['id'], '- URL: %s' % w['url'], '- Type: %s' % TYPES[w['kind']], '- Status: %s' % ('public' if w['public'] else 'unlisted (noindex)')]
    o.append('- Titles: ' + ' · '.join('%s %s' % (l, n) for l, n in zip(LANGS, w['name']) if n))
    o.append('- About: ' + w['about'])
    if w['period']:
        o.append('- Period: ' + w['period'])
    o.append('- Screen languages: ' + ', '.join(NAMES.get(l, l) for l in w['langs']))
    o.append('- Language link: ' + ('%s?lang=en (also ko, ja, zh-tw, zh-cn)' % w['url'] if w['link'] else 'not supported'))
    o.append('- Voice: ' + (', '.join(NAMES[l] for l in w['voice']) or 'no separate narration file'))
    if w['src']:
        o.append('- Sources and credits (%s):' % w['where'])
        o += ['  - ' + s for s in w['src']]
    else:
        o.append('- Sources and credits: no list published')
    if w['scenes']:
        o.append('- Scenes (%d):' % len(w['scenes']))
        for i, (ref, when, en, ko) in enumerate(w['scenes'], 1):
            o.append('  %d. %s%s / %s' % (ref if isinstance(ref, int) and ref else i, when + ' — ' if when else '', en, ko))
    return '\n'.join(o)


def same_but_date(a, b):
    return re.sub(DATE, '', a) == re.sub(DATE, '', b)


def build():
    """{파일: 글}. 날짜 말고 달라진 것이 없으면 지금 파일 그대로 돌려준다"""
    works, posts = collect(), blog()
    v = {'date': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d'), 'registry': registry(works), 'timeline': timeline(False), 'timeline_full': timeline(True), 'n_blog': len(posts), 'n_blog5': len(posts) * 5}
    for k in TYPES:
        mine = [w for w in works if w['kind'] == k]
        hid = sum(not w['public'] for w in mine)
        v[k], v[k + '_full'] = '\n'.join(map(line, mine)), '\n\n'.join(map(entry, mine))
        v['n_' + k] = '%d%s' % (len(mine) - hid, ' + %d unlisted' % hid if hid else '')
    v['blog'] = '\n'.join('- [%s](%sblog/ko/%s): %s' % (t[0], SITE, h, t[1]) for h, t, _ in posts)
    v['blog_full'] = '\n\n'.join('### %s\n\n- URL: %sblog/en/%s\n- Titles: %s\n- Summary: %s' % (t[1], SITE, h, ' · '.join('%s %s' % x for x in zip(LANGS, t)), s) for h, t, s in posts)
    out = {}
    for name, tpl in FILES.items():
        s = re.sub(r'\{\{(\w+)\}\}', lambda m: str(v[m[1]]), read(tpl))
        old = read(name) if has(name) else ''
        out[name] = old if same_but_date(old, s) else s
    return out


def sync():
    """다른 생성기가 끝날 때 부른다 → 새로 쓴 파일 이름"""
    done = []
    for name, s in build().items():
        if not has(name) or read(name) != s:
            with open(os.path.join(ROOT, name), 'w', encoding='utf-8', newline='\n') as f:
                f.write(s)
            done.append(name)
    return done


if __name__ == '__main__':
    if '--check' in sys.argv:
        bad = [n for n, s in build().items() if not has(n) or read(n) != s]
        print('지금 작품과 다름: %s → python3 scripts/build_llms.py' % ', '.join(bad) if bad else 'llms.txt · llms-full.txt = 지금 작품')
        sys.exit(1 if bad else 0)
    done = sync()
    print('새로 씀: ' + ', '.join(done) if done else '그대로 · 작품 %d편' % len(pages()))
