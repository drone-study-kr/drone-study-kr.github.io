#!/usr/bin/env python3
"""노르망디 '상륙정 하차' 장면판 굽기. 가지 feat/normandy-aaa 의 War Engine 원본으로 포스터 세 규격을 직접 그린다.
  python3 bake/bake_normandy.py <작업 폴더> [--only thumb,cover,a3] [--chrome /usr/bin/google-chrome] [--raw]

엔진 파일은 고치지 않는다. 커밋 SRC 의 원본을 작업 폴더에 풀고, 포스터에만 필요한 아래 다섯 가지를 덧댄 뒤 묶는다(three · three-mesh-bvh · esbuild 를 npm 에서 받는다).
  ① 카메라: 같은 컷(장면 시각 4.4초)을 제목 자리가 비도록 왼쪽으로 돌려 잡는다
  ② 해: 병사 뒤로 옮기고 낮춰 역광 실루엣을 만든다
  ③ 젖은 모래의 거울상: 잔물결로 어긋나게 하고 군데군데 끊는다(BREAK. 0 이면 원본 그대로)
  ④ 제목 뒤로 지나가는 병사 4명을 뺀다
  ⑤ 카메라 7m 안쪽의 접지 음영을 끈다(낮은 해에서 모래에 가로 줄무늬가 생긴다)
결과: objects/normandy-<규격>.webp(장면) · normandy-<규격>-mask.png(R 병사와 상륙정과 그 거울상, G 폭발과 해, A 둘의 합). A3 는 300dpi 화소를 늘리지 않고 그대로 그린다."""
import argparse, base64, functools, http.server, io, os, subprocess, threading, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from scipy import ndimage
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); OUT = os.path.join(HERE, '..', 'objects')
SRC, T, BREAK, SH = '1ceb8ae', 4.4, .22, -96                          # SH: 물가의 z. 아래 카메라의 z 는 물가에서 잰 값
HIDE = ['man6', 'man8', 'man9', 'man11']; SUN = .6                     # 해의 세기
SHOTS = {  # 그리는 크기, 내보내는 크기, 카메라 자리, 보는 곳, 화각(세로), 해의 방향(물에 비친 해가 서명 뒤에 오지 않게 규격마다 정한다)
    'thumb': ((2560, 1440), (1280, 720), [-3.2, .66, -4.0], [7.2, 1.5, 4.3], 42, [.42, .17, .76]),
    'cover': ((2160, 3840), (1080, 1920), [-3.0, .80, -4.4], [3.6, 1.75, 4.3], 60, [.55, .17, .69]),
    'a3': ((4961, 3508), (4961, 3508), [-3.3, .70, -4.5], [7.65, 1.45, 4.3], 46, [.53, .17, .70])}
PATCH = [
    ('engine.js', 'const v = act.camera(t, u);', 'const v = opt.view(act.camera(t, u));'),
    ('engine.js', 'act.update(t, u, cam.position.toArray());', 'act.update(t, u, cam.position.toArray()); opt.after(C, bl);'),
    ('aaa.js', 'A.aoFar || 60, z))); });', 'A.aoFar || 60, z))); o.assign(mix(float(1), o, smoothstep(4, 7, z))); });'),
    ('scenes/normandy.js', 'const SQ = await squad(C, [', 'const SQ = await squad(C, [].concat(['),
    ('scenes/normandy.js', "'kneel', { n: 12 }) ]);", "'kneel', { n: 12 }) ]).filter((_, i) => !C.off.includes('man' + i)));"),
    ('scenes/normandy.js', 'C.men = SQ;', 'C.men = SQ; C.boat = L5;'),
    ('ground.js', '.add(vec2(a2, a1).mul(.006))', '.add(vec2(a2, a1).mul(.006)).add(BRK.q)'),
    ('ground.js', 'mk = clamp(mr.a, 0, 1).mul(U.mirror)', 'mk = clamp(mr.a, 0, 1).mul(BRK.k).mul(U.mirror)'),
    ('ground.js', '/* 거울상 */ const c4', """const BRK = (() => { const K = window.__BREAK || 0; if (!K) return { q: vec2(0, 0), k: float(1) };
      const g1 = texture(T.ripple, p.xz.mul(vec2(.55, 1.15)).add(vec2(.31, t.mul(.05)))).xy.sub(.5), g2 = texture(T.ripple, p.xz.mul(vec2(1.7, 3.1)).add(vec2(t.mul(.03), .77))).xy.sub(.5), nr = smoothstep(26, 3, length(p.sub(cameraPosition))).mul(.75).add(.25);
      return { q: vec2(g1.x.mul(.075).add(g2.x.mul(.030)), g1.y.mul(.13).add(g2.y.mul(.05))).mul(K).mul(nr), k: mix(float(1), smoothstep(-.20, .10, g1.x.add(g2.y.mul(.6))).mul(.55).add(.45), K) }; })(), c4""")]


def build(W):
    E = os.path.join(W, 'eng'); S = os.path.join(E, 'assets/war-engine/src'); os.makedirs(E, exist_ok=True)
    tar = subprocess.run(['git', '-C', ROOT, 'archive', SRC, 'assets/war-engine', 'assets/usan-world/packs/ocean'], check=True, capture_output=True).stdout; subprocess.run(['tar', '-x', '-C', E], input=tar, check=True)
    for f, a, b in PATCH:
        p = os.path.join(S, f); s = open(p, encoding='utf-8').read(); assert s.count(a) == 1, (f, a); open(p, 'w', encoding='utf-8').write(s.replace(a, b))
    if not os.path.exists(os.path.join(W, 'node_modules', 'three')): subprocess.run(['npm', 'i', '--no-save', '--prefix', W, 'three@0.188.0', 'three-mesh-bvh@0.10.1', 'esbuild@0.28.2'], check=True)
    subprocess.run([os.path.join(W, 'node_modules/.bin/esbuild'), os.path.join(S, 'engine.js'), '--bundle', '--minify', '--format=iife', '--log-level=error', '--outfile=' + os.path.join(E, 'assets/war-engine/bake.js')], check=True)
    open(os.path.join(E, 'bake.html'), 'w').write('<!doctype html><body><script src="assets/war-engine/bake.js"></script>'); return E


JS = '''async j => { const c = document.createElement('canvas'), S = j.sun; window.__BREAK = j.brk; window.NOFIG = false;
  window.E = await USN_WAR.create(c, { webgl: true, w: j.w, h: j.h, off: j.off, view: () => ({ p: j.p, at: j.at, fov: j.fov, roll: 0 }),
    after: (C, bl) => { bl.setResolutionScale(Math.min(.5, 540 / Math.min(j.w, j.h))); C.setSun(S.d, [1, .76, .58], S.i, [1, 1, -96], 1, .42); if (window.NOFIG) { C.men.hide(); C.boat.visible = false; } } });
  await E.prepare('normandy'); }'''
DRAW = '''async ([t, no]) => { window.NOFIG = no; E.render('normandy', t, .5); E.render('normandy', t, .5); const b = await new Promise(f => E.canvas.toBlob(f, 'image/png')); const r = new FileReader(); return await new Promise(f => { r.onload = () => f(r.result.split(',')[1]); r.readAsDataURL(b); }); }'''


def blobs(m, v, area, peak=None):
    lab, n = ndimage.label(m); i = np.arange(1, n + 1); ok = ndimage.sum(m, lab, i) >= area
    if peak: ok &= ndimage.maximum(v, lab, i) >= peak
    return np.r_[False, ok][lab]


def main():
    a = argparse.ArgumentParser(); a.add_argument('work'); a.add_argument('--only', default='thumb,cover,a3'); a.add_argument('--chrome'); a.add_argument('--raw', action='store_true', help='거울상을 깨지 않은 그림을 작업 폴더에 하나 더 남긴다(비교용)'); a = a.parse_args(); W = os.path.abspath(a.work); E = build(W)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(s, *x): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=E)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        def shot(size, k, hide=False, brk=BREAK):
            _, _, p, at, fov, sun = SHOTS[k]; t0 = time.time(); kw = dict(executable_path=a.chrome) if a.chrome else {}
            b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] + (['--no-sandbox'] if os.geteuid() == 0 else []), **kw); pg = b.new_page(); pg.set_default_timeout(0); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
            pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/bake.html'); z = lambda v: [v[0], v[1], SH + v[2]]
            pg.evaluate(JS, dict(w=size[0], h=size[1], off=HIDE, brk=brk, p=z(p), at=z(at), fov=fov, sun=dict(d=sun, i=SUN))); im = [Image.open(io.BytesIO(base64.b64decode(pg.evaluate(DRAW, [T, h])))).convert('RGB') for h in ([False, True] if hide else [False])]; b.close(); assert not err, err
            assert im[0].size == tuple(size), im[0].size; print(f'{k} {size[0]}×{size[1]} {time.time() - t0:.0f}초', flush=True); return im
        for k in a.only.split(','):
            big, out = SHOTS[k][:2]; im = shot(big, k)[0]; im = im if big == out else im.resize(out, Image.LANCZOS)
            im.save(os.path.join(OUT, f'normandy-{k}.webp'), quality=93, method=6); z = 1280 / max(out); sm = (round(out[0] * z), round(out[1] * z))
            f, n = (np.asarray(v, float) for v in shot(sm, k, True)); fig = np.abs(f - n).max(2) > 18; Y = ndimage.gaussian_filter(f @ [.30, .59, .11], 1.5); fig, hot = blobs(ndimage.binary_opening(fig), fig, 120), blobs(Y > 205, Y, 30, 240); q = ndimage.gaussian_filter(f, (1, 1, 0)); hot |= blobs((q[..., 0] > 165) & (q[..., 0] - q[..., 2] > 85), fig, 12)      # 물결의 잔점과 그저 밝은 모래는 세지 않고, 어두운 주황 불꽃은 센다
            m = np.zeros(fig.shape + (4,), 'u1'); m[..., 0] = fig * 255; m[..., 1] = hot * 255; m[..., 3] = (fig | hot) * 255; Image.fromarray(m).save(os.path.join(OUT, f'normandy-{k}-mask.png'), optimize=True)
            if a.raw: shot(sm, k, brk=0)[0].save(os.path.join(W, f'raw-{k}.png')); Image.fromarray(f.astype('u1')).save(os.path.join(W, f'broken-{k}.png'))


if __name__ == '__main__': main()
