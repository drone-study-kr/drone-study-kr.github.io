#!/usr/bin/env python3
"""촬영: python3 mongol-steppe/tools/capture.py [이름…] → mongol-steppe/captures/*.jpg (1920×1080, ?clean=1)
시간을 도구가 직접 굴리므로(?still=1) 느린 소프트웨어 렌더러에서도 같은 그림이 나온다."""
import functools, http.server, io, os, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); OUT = os.path.join(ROOT, 'mongol-steppe/captures'); os.makedirs(OUT, exist_ok=True)
# 이름, 구도(1~6), 그 구도에서 흐른 초, 앞서 더 달린 초(장면마다 다른 대열을 만나게)
SHOTS = [('1-charge-front', 1, 9, 0), ('2-charge-above', 6, 7, 3), ('3-riders-near', 2, 8.2, 0), ('4-hooves', 3, 7.5, 0), ('5-flags', 4, 7, 6), ('6-dust-side', 5, 6.5, 2)]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']); g = b.new_page(viewport={'width': 1920, 'height': 1080}); g.on('pageerror', lambda e: print('pageerror', e))
    g.goto(f'http://127.0.0.1:{srv.server_port}/mongol-steppe/?still=1&clean=1&gfx=ultra'); g.wait_for_function('window.STEPPE&&STEPPE.up', timeout=300000); idle = lambda: g.wait_for_function('(STEPPE.S.kit.mainStep(),!STEPPE.S.kit.busy&&!STEPPE.S.kit.queue.length&&STEPPE.S.ready>=STEPPE.S.troop.active)', timeout=300000); idle()
    for name, k, t, pre in SHOTS:
        g.evaluate(f'(STEPPE.run({pre or .1},1/30),STEPPE.S.cutTo({k - 1}),STEPPE.S.cut=0,STEPPE.run({t},1/30))')
        if sys.argv[1:] and name not in sys.argv[1:]: continue
        idle(); g.evaluate('STEPPE.run(.1,1/30)'); idle(); g.evaluate('STEPPE.run(.034,1/30)'); Image.open(io.BytesIO(g.screenshot(timeout=200000))).convert('RGB').save(os.path.join(OUT, name + '.jpg'), quality=90, optimize=True, subsampling=0); print(name, g.evaluate('STEPPE.S.stats.heroes'), flush=True)
    b.close()
