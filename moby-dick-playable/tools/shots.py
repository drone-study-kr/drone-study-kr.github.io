#!/usr/bin/env python3
"""보고용 화면 6장을 captures/ 에 남긴다: python3 moby-dick-playable/tools/shots.py"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); CAP = os.path.join(ROOT, 'moby-dick-playable/captures'); os.makedirs(CAP, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
HOLD = "const s=MOBY.B.step;MOBY.B.step=()=>{}"   # 그 순간에 세워 두고 찍는다
L = [('1-start-390x844', 390, 844, '?lang=ko&gfx=high', '', 1500),
     ('2-fogmap-390x844', 390, 844, '?lang=ko&scene=4&gfx=high', 'MOBY.setPlay(false)', 1500),
     ('3-breach-390x844', 390, 844, '?lang=ko&scene=8&hold=1&gfx=high', 'MOBY.shot(2.5);MOBY.rest(true);' + HOLD, 1800),
     ('4-breach-1440x900', 1440, 900, '?lang=ko&scene=8&hold=1&gfx=high', 'MOBY.shot(1.9);MOBY.rest(true);' + HOLD, 2500),
     ('5-night-390x844', 390, 844, '?lang=ko&night=1&gfx=high', "MOBY.S.bright=40;const e=document.getElementById('br');e.value=40;e.dispatchEvent(new Event('input'))", 2600),
     ('6-perf-en-844x390', 844, 390, '?lang=en&scene=7&perf=1&gfx=std', 'MOBY.setPlay(false)', 1500)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or '/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-component-update'])
    for name, w, h, q, js, wait in L:
        if sys.argv[1:] and sys.argv[1] not in name: continue   # 이름 일부를 주면 그 장만 찍는다
        k = 2 if w == 390 else 1.5; c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 900, is_mobile=w < 900, device_scale_factor=k); pg = c.new_page(); c.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/moby-dick-playable/' + q); pg.wait_for_function("window.MOBY&&document.documentElement.classList.contains('ready')&&!document.getElementById('usLoader')", timeout=180000)
        if js: pg.evaluate('()=>{' + js + '}')
        if 'perf' in q: pg.wait_for_function("/fps\\s+\\d/.test(document.getElementById('perf').textContent)", timeout=120000)
        pg.wait_for_timeout(wait)
        if 'night' in q: pg.evaluate('MOBY.wake()'); pg.wait_for_timeout(900)
        pg.screenshot(path=os.path.join(CAP, name + '.jpg'), type='jpeg', quality=86, timeout=120000); print(name, flush=True); c.close()
    b.close()
