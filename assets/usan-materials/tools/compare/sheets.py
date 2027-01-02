#!/usr/bin/env python3
"""견본 사진과 전후 비교 JPG 를 만든다.
쓰는 법: python3 assets/usan-materials/tools/compare/sheets.py --shots <shoot.py 가 낸 폴더>   → compare/*.jpg"""
import argparse, functools, http.server, io, pathlib, threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parents[2]; ROOT = HERE.parents[1]; OUT = HERE / 'compare'; OUT.mkdir(exist_ok=True)
ap = argparse.ArgumentParser(); ap.add_argument('--shots', required=True); ap.add_argument('--only', default=''); a = ap.parse_args(); SH = pathlib.Path(a.shots)
FT = next(pathlib.Path(p) for p in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf') if pathlib.Path(p).exists()); font = lambda s: ImageFont.truetype(str(FT), s, index=1 if FT.suffix == '.ttc' else 0)


def sheet(name, title, heads, rows, w=960, note=''):
    """rows = [[그림, 그림…], …]. 글은 그림 위가 아니라 따로 낸 칸에 적는다"""
    h = round(w * rows[0][0].height / rows[0][0].width); g, top = 8, 104; W = w * len(heads) + g * (len(heads) + 1); im = Image.new('RGB', (W, top + (h + g) * len(rows) + (44 if note else 0)), (16, 18, 24)); d = ImageDraw.Draw(im); d.text((g + 6, 12), title, font=font(30), fill=(236, 231, 219))
    for i, t in enumerate(heads): d.text((g + i * (w + g) + 6, 60), t, font=font(24), fill=(163, 163, 150) if i == 0 and len(heads) > 1 else (217, 180, 106))
    for j, r in enumerate(rows):
        for i, x in enumerate(r): im.paste(x.convert('RGB').resize((w, h), Image.LANCZOS), (g + i * (w + g), top + j * (h + g)))
    if note: d.text((g + 6, im.height - 38), note, font=font(20), fill=(163, 163, 150))
    im.save(OUT / (name + '.jpg'), quality=86, optimize=True, progressive=True); print(name, im.size, round((OUT / (name + '.jpg')).stat().st_size / 1024), 'KB')


S = {'normandy': '노르망디 1944 · 해변', 'sail': '대항해시대 · 범선', 'rome': '로마 · 콜로세움', 'egypt': '이집트 · 기자', 'hulao': '호로관 · 관문'}
P = lambda n: Image.open(SH / (n + '.png')); HD = ['전 · 지금 쓰는 재질', '후 · 공용 PBR 재질 (HIGH)']
if a.only in ('', 'scenes'):
    for k, (n, t) in enumerate(S.items(), 1): sheet(f'{k:02d}-{n}', t, HD, [[P(n + '-before'), P(n + '-after')], [P(n + '-zoom-before'), P(n + '-zoom-after')]], note='같은 모형 · 카메라 · 해 · 효과에서 재질만 바꿈. 아래 줄은 같은 화면의 한 부분을 다시 그린 것')
    sheet('00-all', '다섯 장면 재질 전후', HD, [[P(n + '-before'), P(n + '-after')] for n in S], 800)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}/assets/usan-materials/lab.html?clean=1&lang=ko'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'])

    def run(q, acts, size=(1600, 900)):
        pg = b.new_page(viewport=dict(width=size[0], height=size[1])); pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: print('ERR', m.text[:300]) if m.type == 'error' else None); pg.goto(U + q); pg.wait_for_function('window.LAB', timeout=240000); out = []
        for js in acts: pg.evaluate(js); pg.wait_for_timeout(200); out.append(Image.open(io.BytesIO(pg.screenshot(timeout=240000)))); out[-1].load()
        pg.close(); return out
    CAM = {'normandy': [-4.9, 2.0, 6.4, -1.9, 2.5, 0], 'sail': [-5.0, 2.0, 7.0, -1.7, 3.0, 0], 'roman': [-5.2, 2.0, 7.2, -1.6, 3.0, 0], 'egypt': [-5.4, 2.0, 9.0, -.6, 3.3, 0], 'hulao': [-5.6, 2.0, 9.2, -.8, 3.4, 0]}; L = {'normandy': '노르망디 농가', 'sail': '항구 상관', 'roman': '로마 벽돌집', 'egypt': '이집트 탑문', 'hulao': '관문 성벽'}
    if a.only in ('', 'kinds'): k = run('&tier=cinematic', ["LAB.show('kinds')", "LAB.show('land')"]); sheet('06-materials', '재질 8종: 돌 · 흙 · 모래 · 목재 / 금속 · 천 · 피부 · 물,  지형 섞기: 모래 · 흙 · 바위 · 물', ['CINEMATIC', 'CINEMATIC'], [k])
    if a.only in ('', 'buildings'):
        r = [run('&tier=high', [f"LAB.show('{n}',{{cam:{c},bevel:.0005,reveal:.03,wear:'none'}})", f"LAB.show('{n}',{{cam:{c}}})"]) for n, c in CAM.items()]; sheet('07-buildings', '건축물 프리셋: ' + ' · '.join(L.values()), ['베벨 · 창 깊이 · 마모 없음 (재질은 같음)', '프리셋 적용'], r, 800)
    if a.only in ('', 'tiling'):
        js = "(()=>{const s=LAB.stage,u=LAB.um;s.show('bench');s.scene.children.at(-1).clear();const T=u.THREE,g=new T.Mesh(new T.PlaneGeometry(160,160).rotateX(-Math.PI/2),u.material('%s',{macro:%s}));g.receiveShadow=true;s.scene.children.at(-1).add(g);s.cam.position.set(0,13,16);s.cam.lookAt(0,0,-3);s.cam.updateProjectionMatrix();LAB.draw()})()"
        rows = []
        for k in ('soil', 'stone', 'sand'): x = run('&tier=high&set={"taps":1,"proj":3}', [js % (k, 0)])[0]; y = run('&tier=high', [js % (k, 1)])[0]; rows.append([x, y])
        sheet('08-tiling', '타일 반복 제거: 흙 · 돌 · 모래를 30m 넘게 깔았을 때', ['끔 · 같은 그림이 되풀이됨', '켬 · 조각 섞기 + 큰 얼룩'], rows, 800)
    if a.only in ('', 'tiers'): r = [run(f'&tier={t}', ["LAB.show('roman',{cam:[-2.2,1.6,3.4,.1,1.9,0]})"])[0] for t in ('low', 'medium', 'high', 'cinematic')]; sheet('09-tiers', '화질 4등급, 같은 자리', ['LOW', 'MEDIUM'], [r[:2]], 960); sheet('10-tiers', '화질 4등급, 같은 자리', ['HIGH', 'CINEMATIC'], [r[2:]], 960)
    b.close()
