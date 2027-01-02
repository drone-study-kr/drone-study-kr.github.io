#!/usr/bin/env python3
"""루브르 모형의 카드 그림 one-earth/img/ex-louvre.webp 를 찍는다(760×428). 저장소 맨 위에서: python3 one-earth/tools/thumb.py
지구본 없이 모형만, museum-lobby/img/ex-*.webp 와 같은 모래빛 바탕에 그린다. 모형(louvre.js)을 고치면 다시 돌리고 app.js 의 pic() 에 적힌 ?v= 를 올린다"""
import base64, functools, http.server, io, os, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Hd, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 1520, 'height': 856}, reduced_motion='reduce'); pg = c.new_page(); c.route(lambda u: '127.0.0.1' not in u and not u.startswith('blob:'), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/one-earth/?lang=ko&clean=1&gfx=ultra'); pg.wait_for_function('window.OE&&!document.getElementById("usLoader")&&OE.M.ready===OE.M.items.length', timeout=200000); pg.evaluate("OE.open('museum-louvre')"); pg.wait_for_function('OE.idle()&&OE.M.near', timeout=120000); pg.evaluate('OE.G.pose.d=.105;OE.G.touch()'); pg.wait_for_function('OE.M.near&&OE.M.near.lod===0', timeout=120000); pg.wait_for_timeout(1500)
    u = pg.evaluate("""()=>{const G=OE.G,C=G.pose,T=THREE;C.head=-36;C.pitch=77;C.d=.066;G.shift(0,-150,true);G.frame(0,c=>OE.M.place(c),true);const k=document.createElement('canvas');k.width=4;k.height=256;const x=k.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#b79a76');g.addColorStop(.55,'#c4a782');g.addColorStop(1,'#2a1f16');x.fillStyle=g;x.fillRect(0,0,4,256);
      const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;G.models.background=t;G.models.children.forEach(o=>{o.visible=o===OE.M.near.obj});const tm=G.renderer.toneMapping;G.renderer.clear();G.renderer.render(G.models,G.cam);return G.renderer.domElement.toDataURL('image/png')}""")
    im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((760, 428), Image.LANCZOS); out = os.path.join(ROOT, 'one-earth/img/ex-louvre.webp'); im.save(out, quality=86, method=6); print(out, os.path.getsize(out) // 1024, 'KB'); b.close()
