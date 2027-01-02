#!/usr/bin/env python3
"""고래가 한 장에 더하는 시간을 잰다: 같은 장면을 고래 있음·없음으로 번갈아 그리고 그래픽이 끝날 때까지(readPixels) 기다린다.

  python3 assets/usan-whale/tools/bench_whale.py            이 컴퓨터의 소프트웨어 렌더러(가장 느린 경우)
  python3 assets/usan-whale/tools/bench_whale.py --hw-gpu   실제 그래픽카드
CPU 는 자바스크립트가 붙들린 시간, 합계는 CPU + 그래픽이다."""
import argparse, asyncio, functools, http.server, pathlib, threading
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[3]
JS = r'''async n => {
  const A = __WHALE, gl = document.getElementById('c').getContext('webgl2'), px = new Uint8Array(4), K = USAN_WHALE, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], p95 = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length * .95)], out = [], d = gl.getExtension('WEBGL_debug_renderer_info');
  const end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), draw = A.draw;
  for (const x of A.list) { const on = [], off = [], cpu = []; __seek(x.a + 1); end();
    for (let i = 0; i < n; i++) { const t = x.a + .5 + (K.DUR - 1) * i / n; for (const w of i % 2 ? [1, 0] : [0, 1]) { A.draw = w ? draw : () => {}; const m = A.ms, s = performance.now(); __seek(t); end(); (w ? on : off).push(performance.now() - s); if (w) cpu.push(A.ms - m); } } A.draw = draw;
    const only = []; for (let i = 0; i < n; i++) { const t = x.a + .5 + (K.DUR - 1) * i / n; end(); const v = A.host.view(t), s = performance.now(); A.draw(t, v); end(); only.push(performance.now() - s); }
    out.push([x.q.id, med(off), med(on), med(on.map((v, i) => v - off[i])), med(cpu), p95(cpu), med(only), p95(only)]); }
  return { gpu: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '', size: [gl.canvas.width, gl.canvas.height], out }; }'''
async def main(a):
    q = type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *_: None}); s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(q, directory=str(ROOT))); s.handle_error = lambda *_: None; threading.Thread(target=s.serve_forever, daemon=True).start(); own = f'http://127.0.0.1:{s.server_port}'
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=not a.hw_gpu, args=['--mute-audio'] + ([] if a.hw_gpu else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']))
        for h in (720, 1080):
            p = await b.new_page(viewport={'width': 1440, 'height': 810}); p.set_default_timeout(600000); await p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((own, 'data:', 'blob:')) else r.abort()); await p.goto(f'{own}/discovery-3d.html?h={h}'); await p.wait_for_function('window.__READY===true'); await p.evaluate('__WHALE.done'); r = await p.evaluate(JS, a.n); print(r['gpu'], '×'.join(map(str, r['size'])))
            for i in r['out']: print('  %-14s 한 장 %.1f → %.1f ms · 더한 시간(가운데값) %+.2f ms · CPU %.2f(95%% %.2f) ms · 고래만 그리기 %.2f(95%% %.2f) ms' % tuple(i))
            await p.close()
        await b.close()
if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('--hw-gpu', action='store_true'); q.add_argument('--n', type=int, default=80); asyncio.run(main(q.parse_args()))
