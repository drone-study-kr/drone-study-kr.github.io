#!/usr/bin/env python3
"""먼바다 지도 sea-mask.png 를 만든다: 1440×720(0.25도) 흑백. 흰색 = 어느 섬에서도 떨어진 바다.

  python3 assets/usan-whale/tools/make_sea_mask.py

해안선은 저장소의 두 자료를 겹쳐 쓴다: 대항해시대 3D(discovery-geo.js, Natural Earth 1:50m)와 대항해시대 지도(episode.json 의 geo.land).
둘레를 0.35도 넓혀 작은 섬도 빠지지 않는다. 바깥 자료는 받지 않는다."""
import functools, http.server, json, pathlib, threading
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[3]; K = 8; W, H = 360 * K, 180 * K
A64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'; D64 = {c: i for i, c in enumerate(A64)}

def map_rings():   # assets/discovery-3d-embed/globe.js 의 decodeGeom 과 같다
    s = json.loads((ROOT / 'episodes/exploration/episode.json').read_text())['geo']['land']; out = []
    for ring in s.replace('|', ';').split(';'):
        v = sh = 0; n = []
        for ch in ring:
            d = D64.get(ch)
            if d is None: continue
            v |= (d & 31) << sh; sh += 5
            if not d & 32: n.append((v >> 1) ^ -(v & 1)); v = sh = 0
        x = y = 0; r = []
        for i in range(0, len(n) - 1, 2): x += n[i]; y += n[i + 1]; r.append((x * .01, y * .01))
        if len(r) > 2: out.append(r)
    return out

def film_rings():  # 영상이 실제로 그리는 해안선(landPolys)을 쪽에서 그대로 읽는다
    from playwright.sync_api import sync_playwright
    q = type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *_: None}); s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(q, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start(); own = f'http://127.0.0.1:{s.server_port}'
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']); p = b.new_page(); p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((own, 'data:', 'blob:')) else r.abort())
        p.goto(own + '/discovery-3d.html'); p.wait_for_function('window.__READY===true', timeout=180000); o = p.evaluate('__WHALE.host.land.map(q=>Array.from(q.r))'); b.close()
    return [list(zip(r[::2], r[1::2])) for r in o]

if __name__ == '__main__':
    im = Image.new('L', (W, H), 0); g = ImageDraw.Draw(im); A, B = map_rings(), film_rings()
    for r in A + B:
        for o in (-360, 0, 360):
            p = [((x + o + 180) * K, (90 - y) * K) for x, y in r]
            if max(q[0] for q in p) < 0 or min(q[0] for q in p) > W: continue
            g.polygon(p, fill=255); g.line(p + p[:1], fill=255, width=2)
    wide = Image.new('L', (W + 64, H)); wide.paste(im, (32, 0)); wide.paste(im.crop((W - 32, 0, W, H)), (0, 0)); wide.paste(im.crop((0, 0, 32, H)), (W + 32, 0))
    wide = wide.filter(ImageFilter.MaxFilter(7)).crop((32, 0, W + 32, H)); small = wide.resize((W // 2, H // 2), Image.BOX).point(lambda v: 0 if v else 255).convert('1')
    out = ROOT / 'assets/usan-whale/sea-mask.png'; small.save(out, optimize=True); sea = sum(1 for v in small.getdata() if v) / (small.width * small.height)
    print(f'해안선 {len(A)} + {len(B)}개 · {small.width}×{small.height} · {out.stat().st_size / 1024:.1f} KB · 먼바다 {sea:.0%}')
