#!/usr/bin/env python3
"""시범편을 파일 하나로 묶는다(휴대폰 미리보기용, 저장소에는 넣지 않는다): python3 moby-dick-playable/tools/build_single.py 나갈파일.html
모형·소리·글·글꼴을 모두 안에 담고 바깥으로 아무것도 부르지 않는다. 통계 코드는 뺀다. 모듈을 잇는 데 esbuild 를 쓴다(ESBUILD=경로, 없으면 npx)"""
import base64, io, json, os, re, subprocess, sys
from fontTools import subset
from fontTools.ttLib import TTFont
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); D = os.path.join(R, 'moby-dick-playable'); out = sys.argv[1]
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read(); esc = lambda t: t.replace('</script', '<\\/script')
es = [os.environ['ESBUILD']] if os.environ.get('ESBUILD') else ['npx', '--yes', 'esbuild']
app = subprocess.run(es + [os.path.join(D, 'app.js'), '--bundle', '--format=iife', '--charset=utf8', '--legal-comments=inline', '--log-level=error'], capture_output=True, text=True, check=True).stdout
TEXT = ''.join(sorted(set(rd('moby-dick-playable/words.js') + rd('assets/shell/usn-note.js') + rd('assets/shell/usn-caption.js') + ''.join(map(chr, range(32, 127))) + '『』《》·–—−…%')))
def font(p):
    f = TTFont(p); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; s = subset.Subsetter(o); s.populate(text=TEXT); s.subset(f); b = io.BytesIO(); f.flavor = 'woff2'; f.save(b); return 'data:font/woff2;base64,' + base64.b64encode(b.getvalue()).decode()
theme, hud = json.loads(rd('assets/theme-map.json')), json.loads(rd('assets/hud-config.json')); J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
# 공용 파일이 스스로 읽는 자료는 안에 있는 것으로 답한다
data = 'window.MOBY_INLINE={theme:%s,hud:%s};(function(){var f=window.fetch;window.fetch=function(u){var s=String(u&&u.url||u);if(/theme-map\\.json/.test(s))return Promise.resolve(new Response(JSON.stringify(MOBY_INLINE.theme)));if(/hud-config\\.json/.test(s))return Promise.resolve(new Response(JSON.stringify(MOBY_INLINE.hud)));return f.apply(this,arguments)}})();' % (J(theme), J(hud))
def strip(t): return re.sub(r"g\.src='https://www\.googletagmanager[^']*'; d\.head\.appendChild\(g\);|if\(!window\.clarity\)\{[^\n]*", '', re.sub(r"try \{ var x = new XMLHttpRequest\(\);[^\n]*", 'learn(MOBY_INLINE.theme);', t))
h = rd('moby-dick-playable/index.html'); tail = []
def script(m):
    t = '<script>' + esc(strip(rd(os.path.normpath(os.path.join('moby-dick-playable', m[1]))))) + '</script>'
    if 'defer' in m[0]: tail.append(t); return ''
    return t
h = re.sub(r'<script type="module"[^>]*></script>\n?', '', h); h = re.sub(r'<script src="([^"?]+)[^"]*"( defer)?></script>\n?', script, h)
css = lambda t: re.sub(r'url\((\.\./assets/3d-lite/fonts/[^)]+)\)', lambda m: 'url(' + font(os.path.join(D, m[1])) + ')', t)
h = re.sub(r'<link rel="stylesheet" href="([^"?]+)[^"]*">', lambda m: '<style>' + css(rd(os.path.normpath(os.path.join('moby-dick-playable', m[1])))) + '</style>', h)
h = re.sub(r'<link rel="icon"[^>]*>\n?', '', h); h = re.sub(r'<!-- 시범편:.*?-->\n?', '', h, flags=re.S); h = h.replace('<title>모비 딕 — 우산노트</title>\n', '', 1)
h = h.replace('id="home" href="../"', 'id="home" href="https://usannote.com/" target="_blank" rel="noopener noreferrer"')
head = '<!DOCTYPE html>\n<html lang="ko" class="usn"><head><meta charset="utf-8">'
assert h.startswith(head)
h = head + '<title>모비 딕 인터랙티브 시범편</title><meta name="claude:search" content="허먼 멜빌의 소설 『모비 딕』을 3D 바다와 안개 지도로 따라가는 인터랙티브 시범편. 슬라이더를 밀면 포경선 피쿼드호의 항해 구간이 하나씩 열리고, 지점마다 실제 지리·추정·상상 배지가 붙는다. 파도와 바람 소리, 어두운 화면과 느린 카메라의 밤의 서재, 5개국어 자막을 지원한다. Moby-Dick interactive voyage map, 3D ocean scene."><link rel="manifest" href="data:application/manifest+json,%7B%7D"><script>' + data + '</script>' + h[len(head):]
tail.append('<script>window.MOBY_CAPTION=function(){' + esc(strip(rd('assets/shell/usn-caption.js'))) + '\n};</script>'); tail.append('<script>' + esc(app) + '</script>')
h = h.replace('</body></html>', '\n'.join(tail) + '\n</body></html>'); open(out, 'w', encoding='utf-8').write(h)
left = re.findall(r'(?:src|href)="(?!data:|#|https://usannote\.com)([^"]+)"', re.sub(r'<script>.*?</script>', '', h, flags=re.S)); print(out, round(len(h.encode()) / 1e6, 2), 'MB', '바깥 주소:', left, '통계 코드:', len(re.findall(r'googletagmanager\.com/gtag|clarity\.ms/tag', h)))
