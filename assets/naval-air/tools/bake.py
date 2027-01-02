"""naval-air 그림 굽기. 저장소 맨 위에서:
  python3 assets/naval-air/tools/bake.py [종류,종류…]
· 재질 그림(metal · wood · cloth)은 가지 feat/usan-pbr-materials 의 커밋 472e9a9 에서 읽는다(없으면 git fetch origin feat/usan-pbr-materials)
· 배: 32방향 256px → art/hi, 96px 로 줄여 art/lo · 비행기: 32방향 × 기울기 5단 128px → art/hi, 3단 72px → art/lo
· 모형: ships.js · planes.js, 손: kit.js, 빛과 재질: bake.html. 결과의 치수는 art/meta.json"""
import sys, os, io, json, base64, subprocess, threading, functools, http.server, tempfile, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip(); HERE = ROOT + '/assets/naval-air'; PIN = '472e9a9'
SHIPS = ['carrier', 'carrier-jp', 'battleship', 'destroyer', 'dreadnought', 'dreadnought-de', 'uboat', 'uboat-vii', 'liner', 'steamer']
PLANES = ['zero', 'bf109', 'spitfire', 'sbd', 'p51', 'e3', 'nieuport', 'camel', 'dr1']; ROLL = [-.8, -.4, 0, .4, .8]
tex = tempfile.mkdtemp()
for m in ('metal', 'wood', 'cloth'):
    for c in ('c', 'n', 'orm'):
        open(f'{tex}/{m}-{c}.webp', 'wb').write(subprocess.check_output(['git', 'show', f'{PIN}:assets/usan-materials/tex/1024/{m}-{c}.webp'], cwd=ROOT))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, p):
        q = p.split('?')[0]
        return tex + '/' + q[4:] if q.startswith('/_t/') else super().translate_path(p)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
def pre(im):  # 투명도를 곱해 두고 줄여야 가장자리에 검은 테가 없다
    a = np.asarray(im).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; return a
def post(a):
    b = a.copy(); k = b[..., 3:]; b[..., :3] = np.where(k > 0, b[..., :3] / np.maximum(k, 1e-4), 0); return Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype(np.uint8))
def shrink(im, s0, s1):
    a = pre(im); h, w = a.shape[0] // s0, a.shape[1] // s0; o = np.zeros((h * s1, w * s1, 4), np.float32)
    for y in range(h):
        for x in range(w):
            c = a[y * s0:(y + 1) * s0, x * s0:(x + 1) * s0]
            o[y * s1:(y + 1) * s1, x * s1:(x + 1) * s1] = np.stack([np.asarray(Image.fromarray(c[..., i]).resize((s1, s1), Image.LANCZOS if s0 % s1 else Image.BOX)) for i in range(4)], -1)
    return post(o)
want = sys.argv[1].split(',') if len(sys.argv) > 1 else SHIPS + PLANES
for d in ('hi', 'lo'): os.makedirs(f'{HERE}/art/{d}', exist_ok=True)
mp = HERE + '/art/meta.json'; meta = json.load(open(mp)) if os.path.exists(mp) else {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']); 
    for k in want:
        t = time.time(); p = b.new_page(); p.goto(f'http://127.0.0.1:{srv.server_port}/assets/naval-air/tools/bake.html?tex=/_t/'); p.wait_for_function('window.OK', timeout=90000); pl = k in PLANES; S = 128 if pl else 256
        r = p.evaluate('q=>sheet(q[0],q[1],q[2])', [k, S, ROLL if pl else [0]]); im = Image.open(io.BytesIO(base64.b64decode(r['url'].split(',')[1]))).convert('RGBA')
        im.save(f'{HERE}/art/hi/{k}.webp', quality=82, alpha_quality=88, method=6); lo = im.crop((0, S * 4, S * 8, S * 16)) if pl else im; shrink(lo, S, 72 if pl else 96).save(f'{HERE}/art/lo/{k}.webp', quality=80, alpha_quality=80, method=6)
        meta = json.load(open(mp)) if os.path.exists(mp) else {}; meta[k] = {'tri': r['tri'], 'prop': [round(x, 4) for x in r['prop']] if r['prop'] else None}; json.dump(meta, open(mp, 'w'), indent=0); print(k, r['tri'], round(time.time() - t), 's', os.path.getsize(f'{HERE}/art/hi/{k}.webp') // 1024, os.path.getsize(f'{HERE}/art/lo/{k}.webp') // 1024, 'KB', flush=True); p.close()
