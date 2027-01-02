#!/usr/bin/env python3
"""P1. 명작관 HTML 안에 박힌 글꼴(data:font/woff2)을 museum/px/<해시>.woff2 로 뺀다. 글꼴 바이트는 그대로다.
  python3 perf/patches/split_fonts.py          # 실행(다시 돌려도 바뀌는 것이 없다)
브라우저는 지금 언어에 쓰는 글꼴만 받는다. 파일 이름이 내용의 해시라 ?v= 를 붙이지 않는다."""
import base64, glob, hashlib, os, re
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
PAT = re.compile(r'''(["']?)data:(?:font/woff2|application/font-woff2|application/x-font-woff2)(?:;[a-z0-9=-]+)*;base64,([A-Za-z0-9+/=]+)\1''')
os.makedirs(R + '/museum/px', exist_ok=True); total = 0
for p in sorted(glob.glob(R + '/museum/*.html')):
    s = open(p, encoding='utf8', newline='').read(); got = []
    def out(m):
        raw = base64.b64decode(m[2], validate=True); assert raw[:4] == b'wOF2', p
        f = 'px/%s.woff2' % hashlib.md5(raw).hexdigest()[:12]; open(R + '/museum/' + f, 'wb').write(raw); got.append(len(m[0])); return f
    t = PAT.sub(out, s)
    if got: open(p, 'w', encoding='utf8', newline='').write(t); total += sum(got); print('%-34s 글꼴 %2d개 · HTML %5.2f → %5.2f MB' % (os.path.basename(p), len(got), len(s) / 1e6, len(t) / 1e6))
print('뺀 글꼴 %.1f MB · 파일 %d개' % (total / 1e6, len(glob.glob(R + '/museum/px/*.woff2'))))
