#!/usr/bin/env python3
"""시연 영상을 찍는다. 저장소 맨 위에서: python3 one-earth/tools/demo.py [너비 높이 이름]
시계를 한 장에 1/24초씩 손으로 돌려, 그리기가 느린 컴퓨터에서도 실제 빠르기의 영상이 나온다. ffmpeg 가 있어야 한다"""
import functools, http.server, os, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); W, H, NAME = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (1280, 720, 'demo'); TOUCH = W < 700; FPS = 24
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
CLOCK = "(()=>{const r=requestAnimationFrame.bind(window),n=performance.now.bind(performance);let on=false,t=0,q=[];window.__hold=()=>{t=n();on=true};performance.now=()=>on?t:n();window.requestAnimationFrame=f=>on?(q.push(f),q.length):r(f);window.__tick=d=>{t+=d;const a=q;q=[];a.forEach(f=>f(t))}})()"
# (초, 그때 하는 일). 사람이 누르는 것과 같은 함수를 부른다
STEPS = [(0, "OE.G.fly({lon:20,lat:30,d:OE.G.home()},3600)"), (4.2, "OE.open('colosseum')"), (6.9, "window.__orbit=1"), (9.6, "window.__orbit=0;OE.land('IT','')"), (12.2, "OE.cat('battle')"), (14.6, "OE.land('KR','battle')"), (16.9, "OE.cat('');OE.open('geunjeong')"), (19.6, "window.__orbit=1"), (22.4, "window.__orbit=0;OE.open('moby-dick')"), (25.6, "OE.close();OE.G.fly({lon:60,lat:26,d:OE.G.home()},2200)"), (28.2, "document.querySelector('.usn-gear-b').click()"), (29.2, "document.querySelector('.sk-atlas').click()"), (30.8, "document.querySelector('.sk-color').click()"), (32.4, "document.querySelector('.sk-dark').click()"), (34, None)]
tmp = tempfile.mkdtemp()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': W, 'height': H}, has_touch=TOUCH, is_mobile=TOUCH, device_scale_factor=1); pg = c.new_page(); pg.add_init_script(CLOCK); c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/one-earth/?lang=ko'); pg.wait_for_function('window.OE&&!document.getElementById("usLoader")&&OE.M.ready===12', timeout=200000); pg.wait_for_function('document.getElementById("hint").hidden', timeout=60000); pg.evaluate("OE.G.fly({lon:118,lat:24,d:OE.G.home()},0)"); pg.wait_for_timeout(1500)
    # 세 모형의 가까운 모습을 미리 지어 두지 않는다. 지어지는 동안의 모습도 그대로 담는다
    pg.evaluate('__hold()'); k = 0
    for f in range(int(STEPS[-1][0] * FPS)):
        while k < len(STEPS) - 1 and f / FPS >= STEPS[k][0]: pg.evaluate(STEPS[k][1]); k += 1
        pg.evaluate("d=>{if(window.__orbit){OE.G.pose.head+=1.15;OE.G.touch()}__tick(d)}", 1000 / FPS); pg.screenshot(path=f'{tmp}/{f:04d}.jpg', type='jpeg', quality=92)
    b.close()
out = os.path.join(ROOT, 'one-earth/captures', NAME + '.mp4'); subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', tmp + '/%04d.jpg', '-c:v', 'libx264', '-crf', '29', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]); shutil.rmtree(tmp); print(out, os.path.getsize(out) // 1024, 'KB')
