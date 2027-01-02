#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""사이트맵 자동 생성기

  python3 scripts/build_sitemap.py           사이트맵 6개를 새로 쓴다(페이지를 더하거나 지웠을 때 한 줄이면 끝)
  python3 scripts/build_sitemap.py --check   쓰지 않고, 빠지거나 남는 주소가 있으면 종료 코드 1
새로 쓸 때는 llms.txt 와 llms-full.txt(scripts/build_llms.py)도 함께 맞춘다

넣는 페이지: 저장소의 HTML 가운데 자기 주소를 canonical 로 적어 둔 공개 페이지. noindex 와 canonical 이 없는 페이지는 넣지 않고 이름만 알려 준다.
lastmod  : 그 파일을 마지막으로 고친 커밋의 날짜(한국 시각). 아직 커밋하지 않은 파일은 오늘
hreflang : 언어마다 주소가 따로 있는 페이지(블로그)만. ?lang= 으로 언어를 바꾸는 페이지는 주소가 하나이고 canonical 도 하나라
           언어별 주소를 적으면 검색 엔진이 무시한다
나누는 법: sitemap.xml = 전체, sitemap-index.xml = 아래 네 파일과 우산스펙 저장소의 사이트맵을 묶은 목록(robots.txt 가 가리킨다)
"""
import os, re, subprocess, sys
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from xml.sax.saxutils import escape

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SITE = 'https://usannote.com/'
SKIP = ('_backup/', 'assets/cine/', '.github/')
PDF = ['auto-engine-v2.pdf', 'drone-study-guide-12p.pdf', 'mock-exam-200.pdf', 'mech-core-7p.pdf', 'pdf/kr-history-timeline-a3.pdf'] + ['pdf/a3/usannote-a3-%s-%s.pdf' % (w, l) for w in ('silk-road', 'mongol-empire', 'korean-history', 'age-of-exploration', 'roman-empire') for l in ('ko', 'en')]   # 공개한 PDF
CODE = {'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-CN'}
ORDER = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN', 'x-default']
KST = timezone(timedelta(hours=9))


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canon, self.robots, self.alt = '', '', {}

    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k, v in attrs}
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canon = a.get('href', '')
        elif tag == 'link' and a.get('rel') == 'alternate' and a.get('hreflang'):
            self.alt[CODE.get(a['hreflang'], a['hreflang'])] = a.get('href', '')
        elif tag == 'meta' and a.get('name', '').lower() == 'robots':
            self.robots = a.get('content', '').lower()


def url_of(f):
    return SITE + (f[:-len('index.html')] if f == 'index.html' or f.endswith('/index.html') else f)


def git(*a):
    return subprocess.run(['git', '-c', 'core.quotepath=false', *a], cwd=ROOT, capture_output=True, text=True).stdout


def last_dates():
    """파일 → 마지막으로 고친 날. 커밋을 최신부터 한 번만 훑는다"""
    out, day = {}, ''
    for ln in subprocess.run(['git', '-c', 'core.quotepath=false', 'log', '--format=@%cd', '--date=format-local:%Y-%m-%d', '--name-only'], cwd=ROOT,
                             capture_output=True, text=True, env={**os.environ, 'TZ': 'Asia/Seoul'}).stdout.split('\n'):
        if ln.startswith('@'):
            day = ln[1:]
        elif ln and ln not in out:
            out[ln] = day
    today = datetime.now(KST).strftime('%Y-%m-%d')
    for ln in git('status', '--porcelain', '-uall').split('\n'):
        if ln:
            out[ln[3:].split(' -> ')[-1].strip('"')] = today
    return out


def group(f):
    if f.startswith('blog/'):
        return 'blog'
    if f.startswith(('museum/', 'specials/', 'assets/')):
        return 'specials'
    return 'maps' if re.search(r'-(map|3d)\.html$', f) else 'pages'


def priority(f):
    if f == 'index.html':
        return '1.0'
    if f in ('privacy.html', 'terms.html', 'contact.html'):
        return '0.3'
    if f.startswith('blog/'):
        return '0.7' if f.endswith('/index.html') else '0.6'
    if f.endswith('.pdf'):
        return '0.5'
    if f.startswith('museum/') or re.search(r'-map\.html$', f) or f.startswith('specials/'):
        return '0.9'
    return '0.7'


def scan(root=ROOT):
    """[(파일, 주소, 언어별 주소)], [뺀 파일과 이유]"""
    rows, left = [], []
    r = subprocess.run(['git', '-c', 'core.quotepath=false', 'ls-files', '-co', '--exclude-standard', '*.html'], cwd=root, capture_output=True, text=True)
    fs = r.stdout.split('\n') if r.returncode == 0 else [os.path.relpath(os.path.join(d, f), root) for d, _, ff in os.walk(root) for f in ff if f.endswith('.html')]
    for f in fs:
        if not f or f.startswith(SKIP) or not os.path.exists(os.path.join(root, f)):
            continue
        h = Head()
        h.feed(open(os.path.join(root, f), encoding='utf-8').read().split('</head>', 1)[0])
        if 'noindex' in h.robots:
            continue
        if h.canon != url_of(f):
            left.append('%s: %s' % (f, 'canonical 이 다른 주소 ' + h.canon if h.canon else 'canonical 없음'))
            continue
        rows.append((f, h.canon, h.alt))
    rows += [(f, SITE + f, {}) for f in PDF if os.path.exists(os.path.join(root, f))]
    g = ['pages', 'maps', 'specials', 'blog']
    rows.sort(key=lambda r: (g.index(group(r[0])), r[0] != 'index.html', -float(priority(r[0])), r[0]))
    return rows, left


def xml(rows, days):
    ns = ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' if any(r[2] for r in rows) else ''
    o = ['<?xml version="1.0" encoding="UTF-8"?>', '<!-- scripts/build_sitemap.py 가 만든 파일입니다. 손으로 고치지 않습니다 -->',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"%s>' % ns]
    for f, u, alt in rows:
        o += ['  <url>', '    <loc>%s</loc>' % escape(u), '    <lastmod>%s</lastmod>' % days.get(f, datetime.now(KST).strftime('%Y-%m-%d')), '    <priority>%s</priority>' % priority(f)]
        o += ['    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (k, escape(alt[k])) for k in ORDER if k in alt]
        o.append('  </url>')
    return '\n'.join(o + ['</urlset>', ''])


FILES = {'sitemap.xml': None, 'sitemap-pages.xml': 'pages', 'sitemap-maps.xml': 'maps', 'sitemap-specials.xml': 'specials', 'blog/blog_sitemap.xml': 'blog'}


def drift(rows, root=ROOT):
    """지금 파일과 저장소의 차이. usan_qa.py 도 이 함수를 쓴다"""
    bad = []
    for name, g in FILES.items():
        try:
            have = re.findall(r'<loc>\s*([^<\s]+)', open(os.path.join(root, name), encoding='utf-8').read())
        except OSError:
            bad.append('%s: 파일 없음' % name)
            continue
        want = {u for f, u, _ in rows if g in (None, group(f))}
        bad += ['%s: 빠짐 %s' % (name, u) for u in sorted(want - set(have))] + ['%s: 남음 %s' % (name, u) for u in sorted(set(have) - want)]
        if len(have) != len(set(have)):
            bad.append('%s: 같은 주소가 두 번' % name)
    return bad


def main():
    rows, left = scan()
    if '--check' in sys.argv:
        bad = drift(rows)
        print('\n'.join(bad) if bad else '사이트맵 %d개 주소 = 공개 페이지' % len(rows))
        sys.exit(1 if bad else 0)
    days = last_dates()
    for name, g in FILES.items():
        open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(xml([r for r in rows if g in (None, group(r[0]))], days))
    p = os.path.join(ROOT, 'sitemap-index.xml')
    idx = open(p, encoding='utf-8').read()
    for name, g in FILES.items():
        if g:
            top = max(days.get(r[0], '') for r in rows if group(r[0]) == g)
            idx = re.sub(r'(<loc>%s</loc>\s*<lastmod>)[^<]*' % re.escape(SITE + name), lambda m: m.group(1) + top, idx)
    open(p, 'w', encoding='utf-8').write(idx)
    print('사이트맵에 넣은 주소 %d개(언어별 주소가 있는 페이지 %d개)' % (len(rows), sum(1 for r in rows if r[2])))
    import build_llms                                            # 작품을 더하거나 지웠으면 llms.txt · llms-full.txt 도 함께
    build_llms.ROOT = ROOT
    print('llms: ' + (', '.join(build_llms.sync()) or '그대로'))
    if left:
        print('넣지 않은 페이지:\n  ' + '\n  '.join(left))


if __name__ == '__main__':
    main()
