#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""자산·링크 무결성 스캐너. 브라우저나 서버 없이 저장소 파일만 읽는다(몇 초). 아무것도 지우거나 고치지 않는다

  python3 scripts/check_assets.py              요약을 화면에, 전부를 asset_report.md 에(저장소에는 올리지 않는다)
  python3 scripts/check_assets.py --strict     '깨짐'이 1건이라도 있으면 종료 코드 1
  python3 scripts/check_assets.py --unused     어디에서도 이름이 나오지 않는 파일까지 보고
  python3 scripts/check_assets.py --selftest   일부러 넣은 오류를 모두 잡는지 확인

깨짐  : HTML 태그·CSS·JSON-LD·매니페스트·사이트맵이 가리키는데 없는 파일, 페이지 안에 없는 #이름, 문법이 틀린 JSON
확인  : 같은 쪽 안의 없는 #이름, 스크립트·JSON 의 글자 속 주소인데 어느 기준으로도 찾을 수 없는 것(옛 코드이거나, 파일이 없으면 스스로 숨기는 자리일 수 있다)
0바이트: 자리만 잡아 둔 빈 파일
주소를 읽는 규칙은 usan_qa.py 의 것을 그대로 쓴다. 라이브 응답(배포 누락)은 usan_qa.py 의 링크 검사가 본다.
"""
import argparse, json, os, re, subprocess, sys, tempfile
from collections import Counter, defaultdict
from urllib.parse import unquote, urljoin, urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import usan_qa as Q

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HOSTS = {'usannote.com', 'www.usannote.com', ''}
OTHER = ('usanspec/',)                                          # 같은 도메인의 다른 저장소
SKIP = ('_backup/', 'assets/vendor/', 'scripts/', '.git')
PLACEHOLDER_OK = {'.nojekyll'}                                   # 비어 있는 것이 정상인 파일


def files_of(root):
    r = subprocess.run(['git', '-c', 'core.quotepath=false', 'ls-files', '-co', '--exclude-standard', '-z'], cwd=root, capture_output=True, text=True)
    fs = [f for f in r.stdout.split('\0') if f] if r.returncode == 0 else []
    if not fs:
        fs = [os.path.relpath(os.path.join(d, f), root) for d, _, ff in os.walk(root) for f in ff]
    return [f for f in fs if os.path.isfile(os.path.join(root, f))]


def resolve(url, page):
    """저장소 기준 경로. 밖으로 나가는 주소면 None"""
    u = url.strip()
    if not u or u.startswith(('data:', 'javascript:', 'mailto:', 'tel:', 'blob:', 'about:', 'intent:')) or '${' in u or '{{' in u:
        return None
    p = urlparse(urljoin('https://usannote.com/' + page, u))
    if p.scheme not in ('http', 'https') or p.netloc not in HOSTS:
        return None
    v = unquote(p.path).lstrip('/')
    if v.startswith(OTHER) or v == 'usanspec':
        return None
    return v, unquote(p.fragment)


def scan(root=ROOT, unused=False):
    fs = files_of(root)
    have = set(fs)
    dirs = {os.path.dirname(f) + '/' for f in fs if os.path.dirname(f)}
    ok = lambda v: v in have or v == '' or (v.endswith('/') and v + 'index.html' in have) or (v + '/' in dirs and v + '/index.html' in have)
    bad, soft, ids, names, n = defaultdict(set), defaultdict(set), {}, set(), 0
    text = {}
    for f in fs:
        if f.startswith(SKIP) or not f.endswith(('.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.xml')):
            continue
        try:
            text[f] = open(os.path.join(root, f), encoding='utf-8').read()
        except UnicodeDecodeError:
            bad['%s: UTF-8 이 아님' % f].add(f)

    def hard(url, page, why=''):
        nonlocal n
        r = resolve(url, page)
        if r is None:
            return
        n += 1
        v, frag = r
        if not ok(v):
            bad['없는 파일 %s%s' % (v or '/', why)].add(page)
        elif frag and re.fullmatch(r'[\w\-.가-힣]+', frag):
            t = v if v.endswith('.html') else (v + 'index.html' if v == '' or v.endswith('/') else '')
            if t in text:
                if t not in ids:
                    ids[t] = set(re.findall(r'''\b(?:id|name)\s*=\s*["']?([\w\-.가-힣]+)''', text[t]))
                if frag not in ids[t] and "'" + frag + "'" not in text[t] and '"' + frag + '"' not in text[t] and '#' + frag not in re.sub(r'href="[^"]*"', '', text[t]):
                    (soft if t == page else bad)['없는 자리 %s#%s%s' % (t, frag, ' (같은 쪽 안의 단추를 스크립트가 받는 것일 수 있음)' if t == page else '')].add(page)

    for f, s in text.items():
        code = ''
        if f.endswith('.html'):
            for u in Q.refs_in_html(s):
                hard(u, f)
            for m in re.finditer(r'<script\b([^>]*)>(.*?)</script>', s, re.S | re.I):
                if 'ld+json' in m.group(1):
                    try:
                        json.loads(m.group(2))
                    except ValueError as e:
                        bad['구조화 데이터 문법 오류: %s' % e].add(f)
                    for u in re.findall(r'"(https://usannote\.com/[^"#]*?\.\w{2,5}(?:\?[^"]*)?)"', m.group(2)):
                        hard(u, f, ' (구조화 데이터)')
                elif 'src=' not in m.group(1):
                    code += m.group(2) + '\n'
        elif f.endswith('.css'):
            for u in Q.css_urls(s):
                hard(u, f)
        elif f.endswith('.xml'):
            for u in re.findall(r'<loc>\s*([^<\s]+)', s):
                hard(u, '', ' (사이트맵 %s)' % f)
        elif f.endswith('.webmanifest') or f == 'manifest.json':
            try:
                for ic in json.loads(s).get('icons', []):
                    hard(ic['src'], f, ' (매니페스트)')
            except ValueError as e:
                bad['JSON 문법 오류: %s' % e].add(f)
        else:
            code = s
            if f.endswith('.json'):
                try:
                    json.loads(s)
                except ValueError as e:
                    bad['JSON 문법 오류: %s' % e].add(f)
        for u in Q.refs_in_code(code):
            if re.match(r'/?(?:xl|word|docProps|worksheets)/', u):       # 내려받기용 워드·엑셀 파일 안쪽 이름
                continue
            n += 1
            cand = [resolve(u, b) for b in (f, '', 'museum/x', 'specials/x', 'assets/x', os.path.dirname(f) + '/../x')]
            cand = [c[0] for c in cand if c]
            if cand and not any(ok(c) for c in cand):
                soft[u].add(f)
    zero = [f for f in fs if not f.startswith('.git') and os.path.basename(f) not in PLACEHOLDER_OK and os.path.getsize(os.path.join(root, f)) == 0]
    idle = []
    if unused:
        blob = '\n'.join(text.values())
        stems = set(re.findall(r'[\w\-.]+', blob))
        for f in fs:
            b = os.path.basename(f)
            if f.startswith(SKIP) or f.startswith('.') or f.endswith(('.html', '.md', '.txt', '.xml')) or f in ('CNAME', 'sw.js', 'favicon.ico'):
                continue
            st = b.rsplit('.', 1)[0]
            if b not in stems and st not in stems and not re.search(r'\d', st) and not any(st == l.lower() or st == l for l in Q.LANGS):
                idle.append((os.path.getsize(os.path.join(root, f)), f))
    return dict(files=len(fs), refs=n, bad=bad, soft=soft, zero=zero, idle=sorted(idle, reverse=True))


def report(r, path):
    L = ['# 자산·링크 점검', '', '파일 %d개 · 주소 %d개 · 깨짐 %d · 확인 %d · 0바이트 %d' % (r['files'], r['refs'], len(r['bad']), len(r['soft']), len(r['zero'])), '']
    for t, d in (('깨짐', r['bad']), ('확인', r['soft'])):
        L += ['## ' + t, ''] + (['- %s  ← %s' % (k, ', '.join(sorted(v)[:4]) + (' 외 %d' % (len(v) - 4) if len(v) > 4 else '')) for k, v in sorted(d.items())] or ['없음']) + ['']
    L += ['## 0바이트 자리표시 파일', ''] + (['- ' + f for f in r['zero']] or ['없음']) + ['']
    if r['idle']:
        L += ['## 이름이 어디에도 나오지 않는 파일(추정)', '', '코드가 이름을 이어 붙여 부르는 파일일 수 있어 지우기 전에 반드시 확인한다.', ''] + ['- %s (%s KB)' % (f, format(z // 1024, ',')) for z, f in r['idle']] + ['']
    open(path, 'w', encoding='utf-8').write('\n'.join(L))


def selftest():
    with tempfile.TemporaryDirectory() as d:
        w = lambda p, s: (os.makedirs(os.path.dirname(os.path.join(d, p)), exist_ok=True), open(os.path.join(d, p), 'w', encoding='utf-8').write(s))
        w('index.html', '<a href="a/">가</a><a href="gone.html">나</a><a href="#here">다</a><a href="#nope">라</a><i id="here"></i><img src="img/x.webp"><script type="application/ld+json">{"a":1,}</script><script>var a="assets/no.mp3",b="a/ok.json"</script><a href="https://example.com/z.html">밖</a><a href="/usanspec/">다른 저장소</a>')
        w('a/index.html', '<link rel="stylesheet" href="s.css"><a href="../index.html#there">바</a>'); w('a/s.css', 'b{background:url(none.png)}'); w('a/ok.json', '{}'); w('a/bad.json', '{'); w('a/empty.mp3', '')
        r = scan(d)
        bad = ' '.join(r['bad'])
        want = {'깨진 링크': 'gone.html' in bad, '깨진 그림': 'img/x.webp' in bad, '없는 자리': '#nope' in ' '.join(r['soft']) and '#there' in bad and '#here' not in bad + ' '.join(r['soft']), 'CSS 그림': 'a/none.png' in bad, 'JSON-LD 문법': '구조화' in bad, 'JSON 문법': 'JSON 문법' in bad,
                '스크립트 주소': [x for x in r['soft'] if '#' not in x] == ['assets/no.mp3'], '0바이트': r['zero'] == [os.path.join('a', 'empty.mp3')], '바깥 주소 제외': 'example' not in bad and 'usanspec' not in bad}
        miss = [k for k, v in want.items() if not v]
    print('자가 점검 ' + ('실패: %s\n%s' % (', '.join(miss), bad) if miss else '통과: 심어 둔 오류 %d종 모두 검출, 오탐 0' % len(want)))
    sys.exit(1 if miss else 0)


def main():
    a = argparse.ArgumentParser(description='자산·링크 무결성 스캐너')
    a.add_argument('--out', default='asset_report.md')
    a.add_argument('--strict', action='store_true')
    a.add_argument('--unused', action='store_true')
    a.add_argument('--selftest', action='store_true')
    g = a.parse_args()
    if g.selftest:
        selftest()
    r = scan(unused=g.unused)
    report(r, g.out)
    print('파일 %d개 · 주소 %d개 · 깨짐 %d · 확인 %d · 0바이트 %d → %s' % (r['files'], r['refs'], len(r['bad']), len(r['soft']), len(r['zero']), g.out))
    for t, d in (('깨짐', r['bad']), ('확인', r['soft'])):
        for k, v in sorted(d.items()):
            print('  %s | %s  ← %s' % (t, k, ', '.join(sorted(v)[:3])))
    for d, k in sorted(Counter(re.sub(r'/(?:ko|en|ja|zh-tw|zh-cn|zh-TW|zh-CN)(?:/.*|\.mp3)$', '', f) for f in r['zero']).items()):
        print('  0바이트 | %s %d개' % (d, k))
    if g.unused:
        print('  이름이 나오지 않는 파일 %d개, %s KB (추정)' % (len(r['idle']), format(sum(z for z, _ in r['idle']) // 1024, ',')))
    sys.exit(1 if g.strict and r['bad'] else 0)


if __name__ == '__main__':
    main()
