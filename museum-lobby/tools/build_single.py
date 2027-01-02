#!/usr/bin/env python3
"""로비를 파일 하나로 묶는다(미리보기용, 저장소에는 넣지 않는다): python3 museum-lobby/tools/build_single.py 나갈파일.html
작품 그림·글꼴·자료·three.js 를 모두 안에 담고, 작품 링크는 https://usannote.com/ 으로 연다."""
import base64, io, json, os, re, sys
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read(); out = sys.argv[1]
b64 = lambda b, m: 'data:%s;base64,%s' % (m, base64.b64encode(b).decode())
theme = json.loads(rd('assets/theme-map.json')); nx = {w['w']: w for w in json.loads(rd('assets/shell/next-works.json'))['works']}; ids = [i for c in theme['categories'].values() for i in c['works'] if i in nx]; paths = {w['p'] for w in nx.values()}
# 검색 자료는 로비가 쓰는 작품 줄만 남긴다
ix = json.loads(rd('assets/search/search-index.json')); keep = [i for i, r in enumerate(ix['rows']) if r[0] == 'w' and ix['works'][r[1]][0] in paths]
J = {'theme-map.json?v=9': theme, 'shell/next-works.json': {'works': list(nx.values())}, 'search/search-index.json': {'works': ix['works'], 'rows': [ix['rows'][i] for i in keep]}, 'home-timeline.json': {'works': [{'id': w['id'], 'y': w['y']} for w in json.loads(rd('assets/home-timeline.json'))['works']]}}
for l in ('ko', 'en', 'ja', 'zh-tw', 'zh-cn'): s = json.loads(rd(f'assets/search/search-{l}.json')); J[f'search/search-{l}.json'] = {'rows': [s['rows'][i] for i in keep]}
img = {}
for i in ids:
    src = nx[i]['i']; im = Image.open(os.path.join(R, src)).convert('RGB'); im.thumbnail((800, 800), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=80, method=6); img[i] = b64(b.getvalue(), 'image/webp')
data = 'window.LOBBY_INLINE=' + json.dumps({'base': 'https://usannote.com/', 'json': J, 'img': img}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n'
# 공용 파일이 스스로 읽는 자료도 안에 있는 것으로 답한다
data += "(function(){var f=window.fetch,C=%s;window.fetch=function(u){var s=String(u&&u.url||u);if(/theme-map\\.json/.test(s))return Promise.resolve(new Response(JSON.stringify(LOBBY_INLINE.json['theme-map.json?v=9'])));if(/hud-config\\.json/.test(s))return Promise.resolve(new Response(JSON.stringify(C)));return f.apply(this,arguments);};})();" % json.dumps(json.loads(rd('assets/hud-config.json')), ensure_ascii=False)
def css(t, d): return re.sub(r'url\((\.\./assets/3d-lite/fonts/[^)]+)\)', lambda m: 'url(' + b64(open(os.path.join(R, 'museum-lobby', m[1]), 'rb').read(), 'font/woff2') + ')', t)
h = rd('museum-lobby/index.html'); tail = []
# 사이트 통계 코드는 미리보기에서 뺀다
def script(m):
    if 'exhibits.js' in m[1] or 'usn-aaa-core' in m[1]: return ''  # 중앙 전시는 작업자와 모듈을 쓰므로 한 파일 판에는 넣지 않는다
    p = os.path.normpath(os.path.join('museum-lobby', m[1])); t = '<script>' + re.sub(r"g\.src='https://www\.googletagmanager[^']*'; d\.head\.appendChild\(g\);|if\(!window\.clarity\)\{[^\n]*", '', re.sub(r"try \{ var x = new XMLHttpRequest\(\);[^\n]*", "learn(LOBBY_INLINE.json['theme-map.json?v=9']);", rd(p))).replace('</script', '<\\/script') + '</script>'
    if 'defer' in m[0]: tail.append(t); return ''
    return t
h = re.sub(r'<script src="([^"?]+)[^"]*"( defer)?></script>\n?', script, h)
h = re.sub(r'<link rel="stylesheet" href="([^"?]+)[^"]*">', lambda m: '<style>' + css(rd(os.path.normpath(os.path.join('museum-lobby', m[1]))), 0) + '</style>', h)
h = re.sub(r'<link rel="icon"[^>]*>\n?', '', h); h = re.sub(r'<!-- 시제품:.*?-->\n?', '', h, flags=re.S)
h = h.replace('<html lang="ko" class="usn"><head><meta charset="utf-8">', '<html lang="ko" class="usn"><head><meta charset="utf-8"><title>디지털 박물관 로비 — 우산노트</title><meta name="claude:search" content="딥 네이비 박물관 홀을 직접 걸어 다니며 우산노트 작품 29편을 둘러보는 3D 로비. 가운데에 회전하는 홀로그램 황금 지구본이 있고, 여섯 벽의 포스터와 미니 모형을 누르면 작품 카드가 열린다. WASD 와 드래그, 휴대폰 조이스틱, 밤의 서재 조명, 5개국어를 지원한다. 3D virtual museum, walkable gallery."><link rel="manifest" href="data:application/manifest+json,%7B%7D"><script>' + data + '</script>', 1)
i = h.index('<title>디지털 박물관 로비 — 우산노트</title>', h.index('<title>') + 10); h = h[:i] + h[i:].replace('<title>디지털 박물관 로비 — 우산노트</title>\n', '', 1)
h = h.replace('</body></html>', '\n'.join(tail) + '\n</body></html>'); open(out, 'w', encoding='utf-8').write(h); print(out, round(len(h.encode()) / 1e6, 2), 'MB')
