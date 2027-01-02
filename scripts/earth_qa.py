#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""S41 지구 타임머신의 경로선과 지도 톤 검사. 연표를 처음부터 끝까지 훑고, 서기 1324년 지중해를 실제 화소로 잰다.

    python3 scripts/earth_qa.py                 검사
    python3 scripts/earth_qa.py --selftest      판정 코드 자가 점검(브라우저 없이)

위반으로 보는 것
  ① 또렷한 경로(진하기 .12 초과)가 한순간이라도 4개를 넘거나, 다 켜진 경로의 진하기가 .65~.85 밖이거나, 잔상이 .12 를 넘는다
  ② 선의 굵기가 1.0~1.5px 밖이다
  ③ 이름표 글자에서 8px 안에 경로선 화소가 있다(경로를 켜고 끈 두 그림의 차이로 잰다)
  ④ 지도의 밝기가 톤을 낮추기 전의 40~55% 밖이다
usan_qa.py 가 이 파일을 불러 쓴다."""
import argparse, asyncio, os, sys
sys.dont_write_bytecode = True
PAGE = 'museum/earth-time-machine-3d.html'
LIVE, CLEAR, GHOST, WIDTH, TONE, PAD = 4, (.65, .85), .12, (1., 1.5), (.40, .55), 8
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']

SCAN = r"""async pad => { const E = GTM._w, S = GTM.view, D = GTM.duration(), out = { max: 0, at: 0, ghost: 0, o: [9, 0], w: [9, 0], near: [], lines: 0 }, wait = t => new Promise(r => setTimeout(r, t));
  GTM.pause(); GTM.dry = true; const a0 = GTM.tOf(-70000);
  for (let t = a0; t < D; t += .05) { GTM.seek(t); const r = GTM.routes(); if (r.live.length > out.max) { out.max = r.live.length; out.at = Math.round(GTM.state().year); } for (const g of r.ghost) out.ghost = Math.max(out.ghost, g); for (const l of r.live) { out.w[0] = Math.min(out.w[0], l.w); out.w[1] = Math.max(out.w[1], l.w); out.o[1] = Math.max(out.o[1], l.o); } }
  GTM.dry = false;
  const grab = () => { const c = document.createElement('canvas'), g = document.querySelector('#gl'); c.width = innerWidth; c.height = innerHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height).data; };
  const tone = E.U.uTone.value;
  for (const y of [1324, 1347, -323]) { GTM.seek(GTM.tOf(y) + .05); if (y === 1324) { const f = E.U.uFoc.value, k = 180 / Math.PI; S.la += 41 - Math.asin(f.y) * k; let d = 16 - Math.atan2(-f.z, f.x) * k; d -= 360 * Math.round(d / 360); S.lo += d; S.z = .72; S.last = performance.now(); } else { S.lo = S.la = 0; S.z = 1; }
    for (let i = 0; i < 12; i++) { USHELL.dirty(); await wait(120); } const r = GTM.routes(); for (const l of r.live) out.o[0] = Math.min(out.o[0], l.o); out.lines += r.live.length;
    const on = grab(); E.line.material.visible = false; GTM.redraw(); const off = grab(); E.line.material.visible = true; const W = innerWidth, H = innerHeight;
    for (const b of document.querySelectorAll('#labels button')) { if (b.style.visibility !== 'visible' || +b.style.opacity < .3) continue; const g = document.createRange(); g.selectNodeContents(b); const q = g.getBoundingClientRect(); let n = 0, m = (q.height - 14) / 2;
      for (let Y = Math.max(0, q.top + m - pad | 0); Y < Math.min(H, q.bottom - m + pad); Y++) for (let X = Math.max(0, q.left - pad | 0); X < Math.min(W, q.right + pad); X++) { const i = (Y * W + X) * 4; if (Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]) > 24) n++; } if (n) out.near.push(y + '년 ' + b.textContent + ' ' + n + 'px'); }
    if (y === 1324) { const mean = d => { let s = 0, n = 0; for (let Y = 60; Y < H * .6; Y += 3) for (let X = W * .3 | 0; X < W; X += 3) { const i = (Y * W + X) * 4; s += Math.max(d[i], d[i + 1], d[i + 2]); n++; } return s / n; }; const a = mean(off); E.line.material.visible = false; E.U.uTone.value = 1; GTM.redraw(); out.tone = a / mean(grab()); E.U.uTone.value = tone; E.line.material.visible = true; GTM.redraw(); } }
  return out; }"""


def judge(r):
    """잰 값 → 위반 목록"""
    bad, e = [], .011
    if r['max'] > LIVE:
        bad.append('또렷한 경로가 한꺼번에 %d개(%s년), 한도 %d개' % (r['max'], r['at'], LIVE))
    if not r['lines']:
        bad.append('검사한 세 해에 또렷한 경로가 하나도 없음')
    elif r['o'][0] < CLEAR[0] - e or r['o'][1] > CLEAR[1] + e:
        bad.append('또렷한 경로의 진하기 %.2f~%.2f, 기준 %.2f~%.2f' % (*r['o'], *CLEAR))
    if r['ghost'] > GHOST + .001:
        bad.append('잔상의 진하기 %.3f, 한도 %.2f' % (r['ghost'], GHOST))
    if r['lines'] and (r['w'][0] < WIDTH[0] - .001 or r['w'][1] > WIDTH[1] + .001):
        bad.append('선의 굵기 %.1f~%.1fpx, 기준 %.1f~%.1fpx' % (*r['w'], *WIDTH))
    bad += ['글자 둘레 %dpx 안에 경로선: %s' % (PAD, x) for x in r['near']]
    if not TONE[0] <= r['tone'] <= TONE[1]:
        bad.append('지도의 밝기가 낮추기 전의 %.0f%%, 기준 %.0f~%.0f%%' % (r['tone'] * 100, TONE[0] * 100, TONE[1] * 100))
    return bad


async def page_scan(pw, base, chrome, views=((1440, 900), (390, 844))):
    out, raw = [], []
    for w, h in views:
        b = await pw.chromium.launch(args=ARGS, executable_path=chrome or None)
        try:
            pg = await b.new_page(viewport=dict(width=w, height=h))
            await pg.add_init_script("try{localStorage.setItem('usannote_gfx_v1','std')}catch(e){}")
            await pg.goto('%s/%s?y=1324&autoplay=0&lang=ko' % (base.rstrip('/'), PAGE), wait_until='domcontentloaded', timeout=120000)
            await pg.wait_for_function('window.GTM && GTM.ready', timeout=240000)
            if not await pg.evaluate('!!GTM.routes'):
                out.append('%d×%d: GTM.routes() 가 없어 경로를 셀 수 없음' % (w, h)); continue
            await pg.wait_for_timeout(3000)
            r = await pg.evaluate(SCAN, PAD)
            raw.append(r)
            out += ['%d×%d: %s' % (w, h, x) for x in judge(r)]
        finally:
            await b.close()
    return out, raw


GOOD = dict(max=4, at=1324, ghost=.12, o=[.65, .85], w=[1.1, 1.5], near=[], lines=9, tone=.50)
BAD = dict(max=115, at=1324, ghost=.4, o=[.3, 1.], w=[1.1, 7.3], near=['1324년 베네치아 41px'], lines=115, tone=1.)


def selftest():
    b = ' / '.join(judge(BAD))
    return not judge(GOOD) and all(x in b for x in ('115개', '진하기 0.30~1.00', '잔상의 진하기 0.400', '7.3px', '베네치아', '100%')) and bool(judge(dict(GOOD, lines=0))) and bool(judge(dict(GOOD, tone=.3)))


async def main(a):
    from playwright.async_api import async_playwright
    import functools, http.server, threading
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    H = type('H', (http.server.SimpleHTTPRequestHandler,), dict(log_message=lambda *x: None))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as pw:
        bad, raw = await page_scan(pw, 'http://127.0.0.1:%d' % srv.server_port, a.chrome)
    for r in raw:
        print('  또렷함 최대 %d개 · 진하기 %.2f~%.2f · 굵기 %.1f~%.1fpx · 잔상 %.3f · 글자 둘레 %d건 · 밝기 %.0f%%' % (r['max'], *r['o'], *r['w'], r['ghost'], len(r['near']), r['tone'] * 100))
    print('\n'.join('🔴 ' + x for x in bad) or '🟢 S41 경로선과 지도 톤 통과')
    return 1 if bad else 0


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--selftest', action='store_true'); p.add_argument('--chrome', default=os.environ.get('CHROME') or '')
    a = p.parse_args()
    if a.selftest:
        ok = selftest(); print('통과' if ok else '실패'); sys.exit(0 if ok else 1)
    sys.exit(asyncio.run(main(a)))
