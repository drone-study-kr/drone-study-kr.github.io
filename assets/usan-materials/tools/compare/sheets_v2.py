#!/usr/bin/env python3
"""v2 전후 비교 JPG → compare/v2/
  git worktree add --detach /tmp/v1 6b19f056                     # v1.0.0
  (cd /tmp/v1 && python3 assets/usan-materials/tools/compare/shoot.py … --out /tmp/shots-v1)     python3 …/shoot.py … --out /tmp/shots-v2
  python3 assets/usan-materials/tools/compare/sheets_v2.py --v1 /tmp/v1 --s1 /tmp/shots-v1 --s2 /tmp/shots-v2 [--only weather]"""
import argparse, functools, http.server, io, json, pathlib, threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[2]; ROOT = HERE.parents[1]; OUT = HERE / 'compare' / 'v2'; OUT.mkdir(parents=True, exist_ok=True)
ap = argparse.ArgumentParser(); [ap.add_argument('--' + k, default=d) for k, d in (('v1', '/tmp/v1'), ('s1', '/tmp/shots-v1'), ('s2', '/tmp/shots-v2'), ('only', ''))]; a = ap.parse_args(); only = [x for x in a.only.split(',') if x]; want = lambda k: not only or k in only
FT = next(pathlib.Path(p) for p in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf') if pathlib.Path(p).exists()); font = lambda s: ImageFont.truetype(str(FT), s, index=1 if FT.suffix == '.ttc' else 0)


def sheet(name, title, heads, rows, w=900, note='', names=None):
    """rows = [[그림…]…], names = 줄마다 왼쪽 위에 붙일 이름(그림 밖 띠에 적는다)"""
    h = round(w * rows[0][0].height / rows[0][0].width); g, top, bar = 8, 104, 34 if names else 0; W = w * len(heads) + g * (len(heads) + 1); im = Image.new('RGB', (W, top + (h + g + bar) * len(rows) + (44 if note else 0)), (16, 18, 24)); d = ImageDraw.Draw(im); d.text((g + 6, 12), title, font=font(30), fill=(236, 231, 219))
    for i, t in enumerate(heads): d.text((g + i * (w + g) + 6, 60), t, font=font(24), fill=(217, 180, 106) if i == len(heads) - 1 else (163, 163, 150))
    for j, r in enumerate(rows):
        y = top + j * (h + g + bar)
        if names: d.text((g + 6, y + 2), names[j], font=font(20), fill=(200, 196, 182))
        for i, x in enumerate(r): im.paste(x.convert('RGB').resize((w, h), Image.LANCZOS), (g + i * (w + g), y + bar))
    if note: d.text((g + 6, im.height - 38), note, font=font(20), fill=(163, 163, 150))
    im.save(OUT / (name + '.jpg'), quality=85, optimize=True, progressive=True); print(name, im.size, round((OUT / (name + '.jpg')).stat().st_size / 1024), 'KB', flush=True)


P = lambda d, n: Image.open(pathlib.Path(d) / (n + '.png')); H2 = ['전 · v1', '후 · v2']; H3 = ['작품이 지금 쓰는 재질', 'v1', 'v2']; tri = lambda n: [[P(a.s1, n + s + '-before'), P(a.s1, n + s + '-after'), P(a.s2, n + s + '-after')] for s in ('', '-zoom')]
if want('scenes'):
    N = {'hulao': '호로관 · 관문', 'rome': '로마 · 콜로세움', 'egypt': '이집트 · 기자', 'sail': '대항해시대 · 범선', 'normandy': '노르망디 1944 · 해변'}
    sheet('00-all', '다섯 장면: v1 → v2', H2, [[P(a.s1, n + '-after'), P(a.s2, n + '-after')] for n in N], 860, names=list(N.values()))
    sheet('01-hulao-gate', '호로관: 성문을 따로 달고 성벽 · 문짝 · 쇠 · 지붕의 재질을 나눔', H3, tri('hulao'), 800, note='v2 는 벽 속에 묻혀 있던 문짝 부품을 빼고 같은 크기의 성문을 새로 끼웠다. 카메라 · 해 · 효과는 같음')
    sheet('02-colosseum-arch', '콜로세움: 홍예석이 아치를 따라 놓이도록 UV 보정', H3, tri('rome'), 800, note='모형의 꼭짓점 자리는 그대로이고, 아치 면의 그림 자리와 안벽 법선만 고침')
    sheet('03-hulao-slots', '호로관 재질 자리: 회색 성벽 · 빨강 문짝 · 노랑 쇠 · 주황 홍예 · 파랑 지붕', ['v2 의 자리(확인용 색)', 'v2 결과'], [[P(a.s2, 'hulao-slots'), P(a.s2, 'hulao-after')]], 900)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass


def serve(root): s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_port}/assets/usan-materials/lab.html?clean=1&lang=ko'


U2, U1 = serve(ROOT), serve(a.v1); R = lambda v, cam='', x='': "LAB.show('%s',{%s%s})" % (v, f'cam:{cam},' if cam else '', x)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'])

    def run(u, q, acts, size=(1600, 900)):
        g = b.new_page(viewport=dict(width=size[0], height=size[1])); g.on('pageerror', lambda e: print('ERR', e)); g.on('console', lambda m: print('ERR', m.text[:300]) if m.type == 'error' else None); g.goto(u + q); g.wait_for_function('window.LAB', timeout=240000); out = []
        for js in acts: g.evaluate('()=>{%s}' % js); g.wait_for_timeout(200); out.append(Image.open(io.BytesIO(g.screenshot(timeout=240000)))); out[-1].load()
        g.close(); return out
    if want('weather'):
        L = [('온대 · 벽돌집: 이끼, 창턱 아래 빗물 자국, 벽 아래 습기', 'roman', '[-5.2,2,7.2,-1.6,3,0]', "'temperate'"), ('장마 · 관문: 벽을 타고 오른 습기와 짙은 이끼', 'hulao', '[-5.6,2,9.2,-.8,3.4,0]', "'monsoon'"), ('사막 · 탑문: 벽 아래에 쌓인 모래', 'egypt', '[-4.2,1.5,6.4,-1.0,1.7,0]', "'desert',{wind:[.3,-.95]}"), ('바닷가 · 나루터: 물때, 소금, 바랜 나무', 'pier', '', "'coast',{water:.15,splash:1.5}"), ('장마 · 땅: 낮은 곳에 고인 물', 'land', '', "'monsoon',{water:-1.55}")]
        off = run(U2, '&tier=high&climate=none', [R(v, c) for _, v, c, _ in L]); on = run(U2, '&tier=high&climate=temperate', [R(v, c, f'climate:[{k}]') for _, v, c, k in L]); sheet('04-weather', '환경 반응형 풍화: 같은 모형과 재질에서 기후만 켬', ['기후 끔', '기후 켬'], [list(x) for x in zip(off, on)], 860, names=[x[0] for x in L])
    if want('tiling'):
        js = "const s=LAB.stage,u=LAB.um;if(u.climate)u.climate('none');s.show('bench');s.scene.children.at(-1).clear();const T=u.THREE,g=new T.Mesh(new T.PlaneGeometry(260,260).rotateX(-Math.PI/2),u.material('%s',{macro:1}));s.scene.children.at(-1).add(g);s.cam.position.set(0,22,26);s.cam.lookAt(0,0,-6);s.cam.updateProjectionMatrix();LAB.draw()"; K = ('soil', 'stone', 'wood')
        sheet('05-tiling-phone', '휴대폰 등급(LOW)의 반복 제거: 50m 넘게 깔았을 때', H2, [list(x) for x in zip(run(U1, '&tier=low', [js % k for k in K]), run(U2, '&tier=low&climate=none', [js % k for k in K]))], 860, names=['흙', '돌', '나무'])
    if want('meter'):
        js = "const s=LAB.stage,u=LAB.um,T=u.THREE;s.show('bench');const r=s.scene.children.at(-1);r.clear();const g=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),u.terrain([{kind:'soil',color:[.27,.19,.115]},{kind:'sand',noise:.5}]));g.receiveShadow=true;r.add(g);[[1,1,1,-4.1],[2.2,2.2,1,-1.9],[4.6,3.4,1,2.2]].forEach(([x,y,z,p])=>{const m=new T.Mesh(new T.BoxGeometry(1,1,1),u.material('stone',{color:[.40,.17,.095],pattern:{from:'brick',h:.11,w:.34,gap:.014},%s wear:'used'}));m.scale.set(x,y,z);m.position.set(p,y/2,0);m.castShadow=m.receiveShadow=true;r.add(m);});s.cam.position.set(-2.4,2.0,9.6);s.cam.lookAt(-.1,1.5,0);s.cam.updateProjectionMatrix();LAB.draw()"
        x = run(U2, '&tier=high&climate=none', [js % "coords:'uv',uvScale:1,", js % '']); sheet('06-world-uv', '월드 단위 UV: 같은 상자를 1 · 2.2 · 4.6m 로 늘였을 때', ['모형의 UV 그대로: 늘인 만큼 벽돌도 늘어남', '월드 단위(m): 벽돌 크기가 모두 같음'], [x], 900)
    if want('windows'):
        L = [('노르망디 농가', 'normandy', '[-3.3,2.1,3.0,-2.3,2.0,0]'), ('항구 상관', 'sail', '[-4.6,2.3,3.6,-2.9,2.1,0]'), ('로마 벽돌집', 'roman', '[-4.6,2.0,3.6,-3.3,2.0,0]'), ('이집트 탑문', 'egypt', '[-1.0,1.7,5.6,.2,1.9,0]')]
        sheet('07-windows', '창틀과 내부 깊이: 겉틀 · 안틀 · 둥근 틀, 창 안쪽의 방과 햇빛 자리', H2, [list(x) for x in zip(run(U1, '&tier=high', [R(v, c) for _, v, c in L]), run(U2, '&tier=high&climate=none', [R(v, c) for _, v, c in L]))], 860, names=[x[0] for x in L])
    if want('arch'): x = run(U2, '&tier=high&climate=none', [R('arcade', '', 'arch:false'), R('arcade')]); sheet('08-arch-uv', '아치 곡률 UV: 홍예석과 안벽', ['평면 UV 그대로', 'archUV 적용'], [x], 900)
    if want('tiers'): r = [run(U2, f'&tier={t}&climate=temperate', [R('roman', '[-4.6,2.0,3.8,-2.9,2.1,0]')])[0] for t in ('low', 'medium', 'high', 'cinematic')]; sheet('09-tiers', '화질 4등급, 같은 자리: LOW · MEDIUM / HIGH · CINEMATIC', ['LOW / HIGH', 'MEDIUM / CINEMATIC'], [r[:2], r[2:]], 900)
    b.close()
