#!/usr/bin/env python3
"""견본 쪽 점검: 세 화면 × 5개국어의 오류·넘침·잘림·겹침, 등급과 장면을 오갈 때의 자원 누수, WebGL 이 끊긴 뒤 되살아나기.
쓰는 법: python3 assets/usan-materials/test/browser.py"""
import functools, http.server, io, pathlib, sys, threading
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[3]; bad = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}/assets/usan-materials/lab.html'
LAY = """() => { const R = e => e.getBoundingClientRect(), b = [...document.querySelectorAll('#pan button')], s = R(document.getElementById('sign')), o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('가로 넘침');
  for (const e of b) { const r = R(e); if (e.scrollWidth > e.clientWidth + 1) o.push('잘림 ' + e.textContent); if (r.height < 43) o.push('낮은 단추 ' + e.textContent); if (r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top && r.left < innerWidth) o.push('서명과 겹침 ' + e.textContent); } return o; }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'])

    def page(w, h, q=''):
        c = b.new_context(viewport=dict(width=w, height=h)); g = c.new_page(); g.on('pageerror', lambda e: bad.append('pageerror ' + str(e)[:200])); g.on('console', lambda m: bad.append('콘솔 ' + m.text[:200]) if m.type == 'error' else None); g.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        g.goto(U + '?tier=low&lang=ko' + q); g.wait_for_function('window.LAB', timeout=240000); return g
    for w, h in ((390, 844), (844, 390), (1440, 900)):
        g = page(w, h)
        for i, l in enumerate(('한', 'EN', '日', '繁', '简')):
            g.evaluate("t => [...document.querySelectorAll('#fo button')].find(b => b.textContent === t).click()", l); g.wait_for_timeout(120); bad += [f'{w}x{h} {l}: {x}' for x in g.evaluate(LAY)]
        s = ImageStat.Stat(Image.open(io.BytesIO(g.screenshot(timeout=240000))).convert('L')); print(w, h, '밝기', round(s.mean[0]), '퍼짐', round(s.stddev[0]))
        if s.stddev[0] < 12: bad.append(f'{w}x{h} 빈 화면')
        g.context.close()
    g = page(640, 400, '&clean=1'); cnt = '() => { const i = LAB.renderer.info; return [i.memory.geometries, i.memory.textures, i.programs.length]; }'; seen = []
    if g.evaluate("getComputedStyle(document.getElementById('pan')).display") != 'none': bad.append('clean=1 에 조작이 보임')
    for k in range(4):
        for v in ('roman', 'gate', 'arcade', 'pier', 'land', 'kinds'): g.evaluate('v => LAB.show(v)', v)
        seen.append(g.evaluate(cnt))
    print('장면 여섯 곳을 네 바퀴(모형, 그림, 프로그램):', seen)
    if any(x > y for x, y in zip(seen[-1], seen[1])): bad.append(f'자원이 늘어남 {seen}')
    for c in ('monsoon', 'coast', 'desert', 'none', 'temperate'): g.evaluate("c => LAB.show('roman', { climate: [c] })", c)
    mid = g.evaluate(cnt); print('기후를 다섯 번 바꾼 뒤:', mid)
    if mid[2] > seen[-1][2] + 1 or mid[1] > seen[-1][1]: bad.append(f'기후를 바꿀 때 자원이 쌓임 {mid}')
    mem = g.evaluate('LAB.um.stats().textureMB'); print('LOW 그림 메모리(8종 + 얼룩):', mem, 'MB')
    if mem > 25: bad.append(f'LOW 가 25MB 를 넘음 {mem}')
    for t in ('MEDIUM', 'LOW', 'MEDIUM', 'LOW'): g.evaluate('t => LAB.open(t)', t)
    end = g.evaluate(cnt); print('등급을 네 번 바꾼 뒤:', end)
    if end[1] > seen[-1][1] + 2: bad.append(f'등급을 바꿀 때 그림이 쌓임 {end}')
    g.evaluate("() => { window.OLD = 1; const x = LAB.renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 300); }"); g.wait_for_function('!window.OLD && window.LAB', timeout=240000); print('끊긴 뒤 다시 그림')
    b.close()
print('\n'.join('✗ ' + x for x in dict.fromkeys(bad)) or '통과'); sys.exit(bool(bad))
