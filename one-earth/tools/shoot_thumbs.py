#!/usr/bin/env python3
"""근현대 랜드마크 12점의 카드 그림(one-earth/img/ex-<모형>.webp, 760×428)을 다시 찍는다. 저장소 맨 위에서: python3 one-earth/tools/shoot_thumbs.py [모형,모형…] [--sheet 파일.jpg]
유적 갤러리(assets/monuments/gallery.html)를 그대로 쓰고, 검사할 때만 근현대 파일 한 줄을 끼워 읽는다. 갤러리 파일은 고치지 않는다"""
import functools, http.server, io, json, os, re, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); OUT = os.path.join(ROOT, 'one-earth/img')
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
T = dict(d=3.75, ty=.5, el=.2, az=.42)   # 높은 건물
CAM = {'suez': dict(d=1.75, ty=.0, el=.42, az=.5), 'panama': dict(d=1.75, ty=.0, el=.46, az=.52), 'goldengate': dict(d=1.9, ty=.36, el=.24, az=.42), 'redeemer': dict(d=2.35, ty=.6, el=.12, az=.3), 'marina': dict(d=2.3, ty=.5, el=.2, az=.4), 'ksc39a': dict(d=2.75, ty=.49, el=.18, az=-.5), 'empire': {**T, 'd': 3.4}}
args = [a for a in sys.argv[1:] if not a.startswith('--')]; sheet = sys.argv[sys.argv.index('--sheet') + 1] if '--sheet' in sys.argv else None; args = [a for a in args if a != sheet]
html = open(os.path.join(ROOT, 'assets/monuments/gallery.html'), encoding='utf-8').read(); html, n = re.subn(r'(<script[^>]*usn-aaa-sites-world\.js[^>]*></script>)', r'\1<script src="aaa/usn-aaa-sites-modern.js"></script>', html); assert n == 1
k = 'ORDER=Object.keys(M)'; assert k in html; html = html.replace(k, 'ORDER=(A.modern.forEach(function(q){M[q]=M[q]||Object.values(M)[0]}),Object.keys(M))')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 1140, 'height': 642}); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300])); c.route('**/gallery.html*', lambda r: r.fulfill(status=200, content_type='text/html', body=html)); ims, stat = [], {}
    base = f'http://127.0.0.1:{srv.server_port}/assets/monuments/gallery.html?still=1&clean=1&lang=ko&dpr=1.5&light=golden&view=front&lod=0&m='
    pg.goto(base + 'suez'); pg.wait_for_function('window.GALLERY&&GALLERY.ready', timeout=240000); ids = args or pg.evaluate('USAN_AAA.modern')
    for m in ids:
        pg.goto(base + m + ''.join(f'&{q}={v}' for q, v in CAM.get(m, T).items())); pg.wait_for_function('window.GALLERY&&GALLERY.ready', timeout=240000); pg.add_style_tag(content='#sign{display:none!important}'); pg.wait_for_timeout(1500)
        im = Image.open(io.BytesIO(pg.screenshot(timeout=240000))).convert('RGB').resize((760, 428), Image.LANCZOS); os.makedirs(OUT, exist_ok=True); im.save(os.path.join(OUT, f'ex-{m}.webp'), quality=84, method=6); ims.append(im); stat[m] = [q['tris'] for q in pg.evaluate('GALLERY.cur.info')]; print(m, stat[m], flush=True)
    b.close()
if sheet: s = Image.new('RGB', (760 * 3, 428 * ((len(ims) + 2) // 3))); [s.paste(i, (n % 3 * 760, n // 3 * 428)) for n, i in enumerate(ims)]; s.save(sheet, quality=88)
print('원경 삼각형 합', sum(v[2] for v in stat.values()), '· 오류', len(err), err[:3]); sys.exit(1 if err else 0)
