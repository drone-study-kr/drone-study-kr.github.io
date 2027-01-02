#!/usr/bin/env python3
"""유적별 캡처(위: 정면, 아래: 근접)와 삼각형 수 표를 만든다.
쓰는 법: 저장소 맨 위에서  python3 assets/monuments/aaa/tools/capture.py   (playwright, Pillow 필요)
결과: assets/monuments/aaa/captures/<번호>-<유적>.webp, 삼각형 수는 captures/stats.json"""
import functools, http.server, io, json, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[1]; ROOT = HERE.parents[2]; OUT = HERE / 'captures'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/assets/monuments/gallery.html?still=1&clean=1&lang=ko&dpr=1.5'
W, H = 1200, 800; stats, night = {}, []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); err = []
    pg.on('pageerror', lambda e: err.append(str(e)))
    def shot(q, name=None):
        pg.goto(f'{URL}&{q}'); pg.wait_for_function('window.GALLERY&&GALLERY.ready', timeout=240000); pg.wait_for_timeout(3600)
        return Image.open(io.BytesIO(pg.screenshot(timeout=240000))).convert('RGB')
    shot('m=colosseum'); order = pg.evaluate('GALLERY.order')
    for n, m in enumerate(order, 1):
        im = Image.new('RGB', (W, H * 2 + 6), (11, 13, 18))
        im.paste(shot(f'm={m}&view=front'), (0, 0))
        stats[m] = pg.evaluate("({info:GALLERY.cur.info,lights:GALLERY.cur.lights,ms:GALLERY.cur.ms})")
        im.paste(shot(f'm={m}&view=close'), (0, H + 6)); im.save(OUT / f'{n:02d}-{m}.webp', quality=88, method=6)
        night.append(shot(f'm={m}&view=front&light=night').resize((600, 400), Image.LANCZOS)); print(m, stats[m]['info'])
    b.close()
sh = Image.new('RGB', (1200, 400 * ((len(night) + 1) // 2)))
for i, im in enumerate(night): sh.paste(im, (i % 2 * 600, i // 2 * 400))
sh.save(OUT / 'night-all.webp', quality=86, method=6)
(OUT / 'stats.json').write_text(json.dumps(stats, ensure_ascii=False, indent=1), encoding='utf-8')
print('pageerror', len(err), err[:3])
