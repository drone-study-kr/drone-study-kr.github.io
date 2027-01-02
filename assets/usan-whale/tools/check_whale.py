#!/usr/bin/env python3
"""고래가 육지와 항로에 닿지 않는지 잰다. whale-plan.json, 해안선, 항로, 대본을 고치면 돌린다.

  python3 assets/usan-whale/tools/check_whale.py            영상 5개국어 + 지도
  python3 assets/usan-whale/tools/check_whale.py --film     영상만(1~2분)
  python3 assets/usan-whale/tools/check_whale.py --map      지도만

화면에 실제로 그려지는 자리로 잰다: 몸, 물줄기, 든 꼬리, 뒤로 37m 까지의 물결을 점으로 찍어
  · 육지  점마다 지구본 위의 경위도로 되돌려 sea-mask.png(해안에서 0.35도 넓힌 육지)와 비교한다. 지구 밖(우주)으로 나간 점도 위반이다
  · 항로  그때 보이는 항로의 선, 배 한 척 한 척(그림 크기만큼)과의 거리
  · 글자  그때 떠 있는 이름표와 자막(영상)
위반이 1건이라도 있으면 1 로 끝난다."""
import argparse, asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[3]
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
FILM = r'''async () => {
  const M = await new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); ok({ w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }); }; i.src = 'assets/usan-whale/sea-mask.png'; });
  const K = USAN_WHALE, A = __WHALE, H = A.host, R = Math.PI / 180, TY = Math.tan(16 * R), TX = TY * 16 / 9, out = [];
  const sea = (lo, la) => M.d[(Math.min(M.h - 1, Math.floor((90 - la) / 180 * M.h)) * M.w + ((Math.floor((lo + 180) / 360 * M.w) % M.w) + M.w) % M.w) * 4] > 127;
  const ray = (v, x, y) => { const a = (x / H.w * 2 - 1) * TX, b = (1 - y / H.h * 2) * TY, d = [0, 1, 2].map(i => v.F[i] + v.R[i] * a + v.U[i] * b), l = Math.hypot(...d), u = d.map(q => q / l), p = v.E[0] * u[0] + v.E[1] * u[1] + v.E[2] * u[2], c = v.E[0] ** 2 + v.E[1] ** 2 + v.E[2] ** 2 - 1, D = p * p - c; if (D < 0) return null; const t = -p - Math.sqrt(D), P = [0, 1, 2].map(i => v.E[i] + u[i] * t); return [Math.atan2(P[0], P[2]) / R, Math.asin(P[1]) / R]; };
  const px = (v, P) => H.project(v, Math.atan2(P[0], P[2]) / R, Math.asin(Math.max(-1, Math.min(1, P[1]))) / R);
  for (const x of A.list) { const r = { id: x.q.id, t: +x.a.toFixed(1), rate: +x.rate.toFixed(2), n: 0, land: 0, space: 0, off: 0, lane: 1e9, ship: 1e9, text: 0, where: '' };
    for (let s = .2; s < K.DUR - .2; s += .2) { const t = x.a + s / x.rate, v = H.view(t), c = K.seat(x.q, x.size, s), e = K.seat(x.q, x.size, s + .35), a = H.project(v, c[0], c[1]), b = H.project(v, e[0], e[1]), h = K.hull(b[0] - a[0], b[1] - a[1], H.scale(x.size, a[3])).map(d => [a[0] + d[0], a[1] + d[1]]);
      const L = []; for (const row of H.lanes(t)) row.forEach((P, i) => { if (i % 2) return; const q = px(v, P); if (q[2] > .01) L.push(q); });
      const S = H.ships(t).map(o => { const q = px(v, o.p); return [q[0], q[1], H.scale(o.r, q[3]), q[2]]; }).filter(q => q[3] > .01), T = H.texts(t);
      for (const p of h) { r.n++; const g = ray(v, p[0], p[1]); if (!g) { r.space++; r.where ||= s.toFixed(1) + '초 지구 밖'; } else if (!sea(g[0], g[1])) { r.land++; r.where ||= s.toFixed(1) + '초 ' + g.map(q => q.toFixed(1)); } if (p[0] < 0 || p[1] < 0 || p[0] > H.w || p[1] > H.h) r.off++;
        for (const q of L) r.lane = Math.min(r.lane, Math.hypot(q[0] - p[0], q[1] - p[1])); for (const q of S) r.ship = Math.min(r.ship, Math.hypot(q[0] - p[0], q[1] - q[2] * .4 - p[1]) - q[2] * .8);
        for (const q of T) if (p[0] > q[0] && p[0] < q[2] && p[1] > q[1] && p[1] < q[3]) { r.text++; r.where ||= s.toFixed(1) + '초 글자'; } } }
    r.lane = r.lane > 1e8 ? null : Math.round(r.lane); r.ship = r.ship > 1e8 ? null : Math.round(r.ship); out.push(r); }
  return out; }'''
# 지도는 지나가는 내내 0.2초마다: 길 전체가 먼바다인지, 항로 선과 배에서 떨어져 있는지, 지명·자막과 겹치지 않는지
MAP = r'''async ([scene, pcts]) => { const wait = ms => new Promise(r => setTimeout(r, ms)), W = USAN_WHALE, K = W.map, G = EXPLORATION_GLOBE, out = [], R = Math.PI / 180; for (let i = 0; i < 60 && !K.qa().ready; i++) { K.now(); await wait(200); }
  const M = await new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); ok({ w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }); }; i.src = 'assets/usan-whale/sea-mask.png'; });
  const sea = (lo, la) => M.d[(Math.min(M.h - 1, Math.floor((90 - la) / 180 * M.h)) * M.w + ((Math.floor((lo + 180) / 360 * M.w) % M.w) + M.w) % M.w) * 4] > 127, lanes = G.lanes()[scene - 1];
  for (const p of pcts) { for (let i = 0; i < 80 && K.qa().on; i++) await wait(150); USAN_DGATE.seek(p); await wait(2600); const ok = K.qa().on || K.now(), q = K.qa(), r = { pct: p, ok, why: q.why, at: ok ? q.log[q.log.length - 1] : null, land: 0, lane: 1e9, label: 0, n: 0 }; out.push(r); if (!ok) continue;
    while (K.qa().on) { const t = K.qa().t, L = r.at.len * R, c = W.along(r.at.ll, r.at.hd, (t - W.DUR / 2) * W.SPEED / W.BODY * L), box = document.getElementById('mapbox').getBoundingClientRect();
      if (t > .3 && t < W.DUR - .4) { r.n++; const o = G.sg.proj(c[0], c[1]), e = W.along(c, r.at.hd, L / 2), f = W.along(c, r.at.hd + 180, L / 2), E = G.sg.proj(...e), F = G.sg.proj(...f), e2 = W.along(c, r.at.hd + 90, L / 2), f2 = W.along(c, r.at.hd - 90, L / 2), E2 = G.sg.proj(...e2), F2 = G.sg.proj(...f2), px = Math.max(Math.hypot(E.x - F.x, E.y - F.y), Math.hypot(E2.x - F2.x, E2.y - F2.y));
        /* 물결은 몸 뒤로 37m, 좌우로 점점 넓어진다: 구면 위에서 그대로 잰다 */
        for (let x = -37; x <= 11; x += 4) for (const s of [-1, 0, 1]) { const a = W.along(c, r.at.hd, x / W.BODY * L), b = W.along(a, r.at.hd + 90, s * (2.1 + (9.5 - Math.min(9.5, x)) * .29) / W.BODY * L); if (!sea(b[0], b[1])) r.land++; }
        const h = W.hull(E.x - F.x, E.y - F.y, px).map(d => [o.x + d[0], o.y + d[1]]);
        for (const l of lanes) for (let k = 0; k < l.line.length; k += 8) { const u = l.line[k], P = G.sg.proj(Math.atan2(u[0], u[2]) / R, Math.asin(u[1]) / R); if (P.f) for (const z of h) r.lane = Math.min(r.lane, Math.hypot(P.x - z[0], P.y - z[1])); }
        const op = +getComputedStyle(document.querySelector('canvas.usn-whale')).opacity; document.querySelectorAll('#globeOverlay > *').forEach(x => { const s = getComputedStyle(x), b = x.getBoundingClientRect(); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05 || b.width < 3) return; if (h.some(z => z[0] + box.left > b.left && z[0] + box.left < b.right && z[1] + box.top > b.top && z[1] + box.top < b.bottom)) r.label++; }); }
      await wait(200); } r.lane = r.lane > 1e8 ? null : Math.round(r.lane); r.ms = K.qa().ms; r.end = K.qa().why; }
  return out; }'''

async def main(a):
    q = type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *_: None}); s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(q, directory=str(ROOT))); s.handle_error = lambda *_: None
    threading.Thread(target=s.serve_forever, daemon=True).start(); own = f'http://127.0.0.1:{s.server_port}'; bad = seen = 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=ARGS)
        async def page(w, h):
            c = await b.new_context(viewport={'width': w, 'height': h}); await c.route('**/*', lambda r: r.continue_() if r.request.url.startswith((own, 'data:', 'blob:')) else r.abort()); await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}")
            p = await c.new_page(); p.err = []; p.on('pageerror', lambda e: p.err.append(str(e))); p.set_default_timeout(240000); return p
        if not a.map:
            for l in ('ko', 'en', 'ja', 'zh-tw', 'zh-cn'):
                p = await page(1280, 720); await p.goto(f'{own}/discovery-3d.html?lang={l}'); await p.wait_for_function('window.__READY===true'); await p.evaluate('__WHALE.done')
                for r in await p.evaluate(FILM):
                    no = r['land'] + r['space'] + r['off'] + r['text'] + (r['lane'] is not None and r['lane'] < 12) + (r['ship'] is not None and r['ship'] < 12); bad += bool(no)
                    print(f"{'🔴' if no else '🟢'} 영상 {l:5} {r['id']:14} {r['t']:6}초 · 점 {r['n']} · 육지 {r['land']} · 지구 밖 {r['space']} · 화면 밖 {r['off']} · 글자 {r['text']} · 항로까지 {r['lane']}px · 배까지 {r['ship']}px {r['where']}")
                bad += len(p.err); [print('🔴 오류', e) for e in p.err]; await p.context.close()
        if not a.film:
            for w, h in ((390, 844), (844, 390), (1440, 900)):
                for scene, pcts in ((3, [50, 72, 92]), (6, [12, 30, 48, 80, 96])):
                    p = await page(w, h); await p.goto(f'{own}/exploration-map.html?scene={scene}'); await p.wait_for_function('window.USAN_DGATE&&window.EXPLORATION_GLOBE&&window.USAN_WHALE&&USAN_WHALE.map'); await p.wait_for_timeout(6000)
                    for r in await p.evaluate(MAP, [scene, pcts]):
                        no = r['land'] + (r['lane'] is not None and r['lane'] < 12) + (r['label'] > 3); bad += bool(no); seen += r['ok']
                        print(f"{'🔴' if no else '🟢' if r['ok'] else '⚪'} 지도 {w}×{h} {scene}장면 {r['pct']}% · " + (f"{r['at']['ll']} 몸길이 {r['at']['len']}도 · 잰 횟수 {r['n']} · 육지 {r['land']} · 항로까지 {r['lane']}px · 지명 {r['label']} · 끝 {r['end']} · 한 장 {r['ms']}ms" if r['ok'] else '이번에는 쉼(' + ' '.join(sorted(set(r['why'].split()))) + ')'))
                    bad += len(p.err); [print('🔴 오류', e) for e in p.err]; await p.context.close()
        await b.close()
    print(f'위반 {bad}건' + ('' if a.film else f' · 지도에서 지나간 횟수 {seen}')); return 1 if bad else 0

if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('--film', action='store_true'); q.add_argument('--map', action='store_true'); sys.exit(asyncio.run(main(q.parse_args())))
