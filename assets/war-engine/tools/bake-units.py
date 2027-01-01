#!/usr/bin/env python3
"""지도 마커 아틀라스(ww2-3d-units-v2.webp, 4096×512, 16칸 × 2줄)를 War Engine 모형으로 굽는다.
   윗줄 = 실제 재질 그대로의 그림, 아랫줄 = 가림막(R 진영 색이 칠해질 판 · G 윤곽 그늘). 0~11 칸의 순서는 옛 그림과 같고 12~15 칸이 나라별 전차 · 전투기다
   python3 bake-units.py <살펴보기 주소(test 장면)> <옛 아틀라스> <나갈 파일>   ※ tools/build-markers.mjs 를 먼저 돌린다"""
import asyncio, io, json, sys, urllib.parse, numpy as np
from PIL import Image
from scipy import ndimage as ndi
from playwright.async_api import async_playwright
V, OLD, OUT = sys.argv[1:4]; C = 256; N = 1024
iso = lambda n, L, h=.9, az=.5, el=.52, **k: dict(n=n, cam=[L * az * 2.9, h + L * el * 2.5, L * 2.9], at=[0, h, 0], sh=L, **k)
U = {0: iso('m-sherman', 3.4, 1.2), 1: iso('m-carrier', 150, 14, .55, .42), 2: iso('m-destroyer', 56, 7, .5, .36), 3: iso('m-lcvp', 6.4, .7, .5, .62), 4: dict(n='m-fighter', top=6.4), 5: dict(n='m-bomber', top=18.5), 6: dict(n='m-infantry', cam=[1.7, 1.8, 3.6], at=[.1, .88, 0], sh=3, man=1), 7: iso('m-gun', 3.4, .8), 8: iso('m-transport', 70, 9, .5, .40), 12: iso('m-pz4', 3.6, 1.2), 13: iso('m-t34', 3.5, 1.1), 14: dict(n='spitfire', top=6.3), 15: dict(n='dauntless', top=7.1)}
async def main():
    old = Image.open(OLD).convert('RGBA'); A = np.zeros((C * 2, C * 16, 4), float)
    o = np.asarray(old, float) / 255
    for i in (9, 10, 11): A[:C, i * C:(i + 1) * C] = o[:C, i * C:(i + 1) * C]; A[C:, i * C:(i + 1) * C] = o[C:, i * C:(i + 1) * C]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for i, u in U.items():
            q = dict(models=[{'n': u['n']}], bake=1, fov=30, sh=u.get('sh', u.get('top')), sun=[-.45, .8, .62], look=dict(env=1.9, bloom=.0), u=dict(vig=0, exp=1.5, wet=0, mud=[.14, .12, .095, .5], skyT=[1.02, 1, .96]))
            if 'top' in u: d = u['top'] * 3.1; q.update(cam=[0, d, d * .16], at=[0, 0, 0], fov=30)
            else: q.update(cam=u['cam'], at=u['at'], fov=34)
            pg = await b.new_page(viewport=dict(width=N, height=N)); await pg.goto(f'{V}?k=test&w={N}&h={N}&o=' + urllib.parse.quote(json.dumps(q))); await pg.wait_for_function('window.DONE', timeout=300000); S = []
            for bg in (0, 1): await pg.evaluate('v=>{__BG(v);T(.5);return new Promise(r=>requestAnimationFrame(()=>{T(.5);r()}))}', bg); S.append(np.asarray(Image.open(io.BytesIO(await pg.screenshot(timeout=200000))).convert('RGB'), float) / 255)
            await pg.close(); K, W = S; a = np.clip(1 - (W - K).mean(2) / max(1e-3, (W[4, 4] - K[4, 4]).mean()), 0, 1); a[a < .04] = 0; c = K / np.maximum(a, .05)[..., None] * (a > .05)[..., None]; c = np.clip(c, 0, 1)
            key = np.clip((np.minimum(c[..., 0], c[..., 2]) - c[..., 1] * 1.25) * 4 - .35, 0, 1); g = (c[..., 0] + c[..., 2]) / 2; c = c * (1 - key[..., None]) + np.clip(g * 1.25, 0, .95)[..., None] * key[..., None]
            ys, xs = np.where(a > .08); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; top, man = 'top' in u, 'man' in u; fw, fh = (246, 246) if top else (246, 226 if man else 200); s = min(fw / (x1 - x0), fh / (y1 - y0)); w, h = int((x1 - x0) * s), int((y1 - y0) * s)
            pm = np.dstack([c * a[..., None], a, key * a])[y0:y1, x0:x1]; r = np.dstack([np.asarray(Image.fromarray(pm[..., k].astype('float32')).resize((w, h), Image.LANCZOS)) for k in range(5)]).clip(0, 1); L = np.zeros((C, C, 5)); X = (C - w) // 2; Y = (C - h) // 2 if top else 232 - h; L[Y:Y + h, X:X + w] = r
            al = L[..., 3]; sharp = L[..., :3] + .55 * (L[..., :3] - ndi.gaussian_filter(L[..., :3], (1, 1, 0))); rgb = np.clip(sharp, 0, None); rgb = np.minimum(rgb, al[..., None]); gl = np.clip(ndi.gaussian_filter(al, 3.2) * 1.5, 0, 1)
            if not top: yy, xx = np.mgrid[0:C, 0:C]; gl = np.maximum(gl, np.clip(1.25 - np.hypot((xx - 128) / (w * .54), (yy - 229) / 17.), 0, 1) ** .8)
            un = np.where(al[..., None] > .01, rgb / np.maximum(al, .01)[..., None], 0); A[:C, i * C:(i + 1) * C] = np.dstack([un, al]); A[C:, i * C:(i + 1) * C] = np.dstack([L[..., 4], np.maximum(gl, L[..., 4]), np.zeros((C, C)), np.ones((C, C))]); print(i, u['n'], w, h, flush=True)
        await b.close()
    Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype('uint8')).save(OUT, quality=90, method=6, exact=True); print(OUT)
asyncio.run(main())
