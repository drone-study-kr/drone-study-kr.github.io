#!/usr/bin/env python3
"""비공개 미리보기 묶음: python3 mongol-steppe/tools/build_preview.py 나갈폴더
이 쪽이 쓰는 파일만 같은 폴더 모양으로 옮긴다. 주소에 ?perf=1 을 붙일 수 없는 곳에서도 보이도록 속도 표시를 켜 두고, 사이트 통계 코드는 뺀다. 저장소에는 넣지 않는다."""
import os, re, shutil, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); O = os.path.abspath(sys.argv[1]); shutil.rmtree(O, ignore_errors=True)
F = ['assets/shell/' + f for f in ('usn-back.js', 'usn-head.js', 'usn-shell.css', 'usn-shell.js', 'usn-note.js')] + ['assets/hud-config.json', 'assets/theme-map.json', 'assets/usannote-loader.js', 'assets/usannote-logo-live.js', 'assets/physics-lite/boids.js', 'assets/physics-lite/cloth.js', 'assets/3d-lite/fonts/pretendard-500-full.c90c17c7.woff2', 'assets/3d-lite/fonts/pretendard-600-full.a6646062.woff2', 'assets/usan-world/vendor/three-r188/three.js', 'assets/usan-world/vendor/three-r188/three-core.js', 'assets/characters-aaa/characters.js', 'mongol-steppe/steppe.css', 'icons/favicon-bv6.svg']
for d in ('assets/characters-aaa/src', 'mongol-steppe/src', 'mongol-steppe/models'): F += [d + '/' + f for f in sorted(os.listdir(os.path.join(R, d)))]
for f in F:
    d = os.path.join(O, f); os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copyfile(os.path.join(R, f), d)
    if f.endswith('.js') and f.startswith('assets/shell'): t = open(d, encoding='utf-8').read(); t = re.sub(r"g\.src='https://www\.googletagmanager[^']*'; d\.head\.appendChild\(g\);|if\(!window\.clarity\)\{[^\n]*", '', t); open(d, 'w', encoding='utf-8').write(t)
h = open(os.path.join(R, 'mongol-steppe/index.html'), encoding='utf-8').read(); h = h.replace('"../', '"').replace('href="steppe.css', 'href="mongol-steppe/steppe.css').replace('src="src/', 'src="mongol-steppe/src/'); h = re.sub(r'<!-- 시제품:.*?-->\n?', '', h, flags=re.S)
h = h.replace('<html lang="ko" class="usn"><head><meta charset="utf-8">', '<html lang="ko" class="usn"><head><meta charset="utf-8"><title>몽골 초원 기병 돌격 — 우산노트</title><meta name="claude:search" content="해 질 녘 역광의 초원을 기병 500기가 달리는 실시간 3D 장면. 흙먼지, 바람에 펄럭이는 깃발과 망토, 여섯 가지 카메라 구도, 5개국어 자막, 프레임 시간 측정 표시가 있다. Real-time 3D Mongol cavalry charge at golden hour."><script>window.STEPPE_PREVIEW=1;window.STEPPE_PERF=1</script>', 1).replace('<title>몽골 초원 기병 돌격 — 우산노트</title>\n', '', 1)
open(os.path.join(O, 'index.html'), 'w', encoding='utf-8').write(h); n = sum(len(f) for _, _, f in os.walk(O)); print(O, n, '개', round(sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(O) for f in fs) / 1e6, 2), 'MB')
