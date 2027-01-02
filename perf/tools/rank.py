#!/usr/bin/env python3
"""병목 순위: 31쪽이 실제로 받은 자원과 명작관 HTML 안에 박힌 그림·글꼴을 '크기 × 쓰는 쪽 수'로 줄 세운다.
python3 rank.py <final 폴더> <사이트 사본> <출력 json>"""
import json, sys, re, base64, hashlib, glob, os, collections
F, R, OUT = sys.argv[1] + '/', sys.argv[2] + '/', sys.argv[3]
S = {}
for f in ('base1.json', 'base2.json', 'gl.json'):
    for r in json.load(open(F + f)):
        if re.match(r'\w+-3d\.html$', r['page']): continue
        for q in r['req']:
            u = q['u'].split('?')[0]
            if f == 'gl.json' and u.endswith('.mp3'): continue          # ▶ 를 누른 뒤 받은 소리는 초기 전송이 아니다
            S.setdefault(u, {}); S[u][r['page']] = max(S[u].get(r['page'], 0), q['n'])
inl, fonts = collections.defaultdict(dict), {}
for p in sorted(glob.glob(R + 'museum/*.html')):
    s = open(p, encoding='utf8').read(); n = 'museum/' + os.path.basename(p); ft = 0
    for m in re.finditer(r'(?:data:([a-z]+/[a-z0-9.+-]+)(?:;[a-z0-9=-]+)*;base64,|<script type="text/plain" id="[\w-]+">)([A-Za-z0-9+/=]{1500,})', s):
        b = base64.b64decode(m[2] + '=' * (-len(m[2]) % 4))
        if 'font' in (m[1] or ''): ft += len(b)
        else: inl[hashlib.md5(b).hexdigest()[:8]][n] = len(b)
    fonts[n] = ft
used = {r['page']: sum(q['n'] for q in r['req'] if q['u'].endswith('.woff2')) for r in json.load(open(F + 'ov1.json')) if r['page'].startswith('museum/')}
L = [(u, len(p), max(p.values()) / 1024, sum(p.values()) / 1024) for u, p in S.items() if not u.endswith('.html')]
L += [('inline:' + h, len(p), max(p.values()) / 1024, sum(p.values()) / 1024) for h, p in inl.items()]
ex = {p: fonts[p] - used[p] for p in fonts}
L.append(('fonts:쓰지 않는 글꼴', len(ex), max(ex.values()) / 1024, sum(ex.values()) / 1024))
L.sort(key=lambda x: -x[3]); json.dump({'rank': L[:60], 'fonts': {p: [fonts[p] // 1024, used[p] // 1024] for p in fonts}}, open(OUT, 'w'), ensure_ascii=False)
for x in L[:34]: print('%-62s %2d쪽  %6.0f KB  합 %7.0f KB' % x)
print({p: [fonts[p] // 1024, used[p] // 1024] for p in fonts}, sum(x[3] for x in L))
