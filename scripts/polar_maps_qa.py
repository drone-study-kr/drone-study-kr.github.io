#!/usr/bin/env python3
"""극지방 탐험 7편의 검사기. 11편의 검사(webgl_maps_qa.py 의 WALK · LANGS)를 그대로 돌리고, 극지방에서만 볼 것을 더한다.

  python3 scripts/polar_maps_qa.py [<편> …]                 모든 장면을 초당 30장으로 걸어 본다(PC · 휴대폰)
  python3 scripts/polar_maps_qa.py --screens [<편> …]       세 화면 × 5개국어: 글자 잘림 · 겹침 · 가로 넘침, 핀 창, 뒤로 가기
  python3 scripts/polar_maps_qa.py --sheet <폴더> [<편> …]  장면마다 네 순간을 찍어 한 장으로 모은다(눈으로 볼 것)
  python3 scripts/polar_maps_qa.py --capture [<편> …]       docs/polar/<편>-mobile.webp · -pc.webp

합격선  떨림 0.5px 이하 · 이름표 한 장 이동 25px 이하 · 휴대폰의 그래픽 메모리와 내려받는 양이 각각 35MB 이하 · 삼각형 150만 이하(F07) · 땅 위의 배 0 · 이름표 겹침 0 · 오류 0
더 보는 것  카메라가 극점을 지날 때 한 장에 화면이 돌아가는 각(2도 이하) · 핀이 뜬 순간 화면 안에 있는지 · NaN 좌표 0
속도(FPS)와 발열은 그래픽카드 없는 서버에서 잴 수 없다. 실기기 확인 필요"""
import argparse, asyncio, io, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import webgl_maps_qa as W
from build_polar_maps import KEYS, LANG, ROOT

SPIN = """async () => { const m = __map, o = { spin: 0, at: '', off: [], nan: 0 }, V = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; for (let s = 0; s < m.scenes; s++) { __go(s); const D = m.pack.scenes[s].dur, n = Math.round(D * 30), done = new Set(); let pu = null;
 for (let f = 0; f <= n; f++) { const t = f / n * 100; m.update(t, { dt: 1/30, playing: true, dry: true, force: true }); const c = m._camera(), u = c.up, k = c.look; if (!c.p.every(Number.isFinite) || m.anchorRegistry.list().some(a => !Number.isFinite(a.x + a.y))) o.nan++;
  if (pu) { const d = V(pu.u, k), q = pu.u.map((v, i) => v - d * k[i]), l = Math.hypot(...q), a = Math.acos(Math.min(1, V(q, u) / l)) * 57.2958; if (a > o.spin) { o.spin = a; o.at = (s + 1) + ' ' + t.toFixed(1); } } pu = { u };
  for (const [j, at] of m.pack.scenes[s].pins) if (t >= at + 9 / D * 100 && !done.has(j)) { done.add(j); const p = m.episode.scenes[s].pins[j], a = m.anchorRegistry.get('pin:' + p.id), b = [...document.querySelectorAll('.wm-dot')][m.pack.scenes[s].pins.findIndex(x => x[0] === j)]; if (!a.visible || a.x < 8 || a.y < 8 || a.x > innerWidth - 8 || a.y > innerHeight - 8 || b.style.opacity === '0') o.off.push((s + 1) + ':' + p.name + ' ' + Math.round(a.x) + ',' + Math.round(a.y)); } } } return o; }"""
SCREEN = """async () => { const out = [], m = __map, R = e => e.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (document.documentElement.scrollWidth > W) out.push('가로 넘침');
 for (let s = 0; s < m.scenes; s++) { __go(s); for (const x of m.episode.reveal.scenes[s].steps) { __seek(Math.min(100, x[0] + .01)); const B = ['work', 'year', 'ttl', 'note', 'cap', 'bar', 'wm', 'more'].map(i => [i, document.getElementById(i)]).filter(([, e]) => e.textContent.trim() || e.children.length).map(([i, e]) => [i, R(e)]);
  for (const [i, r] of B) if (r.width && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push((s + 1) + ' 화면 밖 ' + i); const ctl = ['#play', '#prev', '#next', '#line'].map(i => [i, R(document.querySelector(i))]);
  const cap = B.find(b => b[0] === 'cap'), top = B.filter(b => ['work', 'year', 'ttl', 'note'].includes(b[0])); if (cap) for (const [i, r] of [...top, ...ctl, ...B.filter(b => b[0] === 'wm' || b[0] === 'more')]) { const c = cap[1]; if (c.left < r.right - 1 && c.right > r.left + 1 && c.top < r.bottom - 1 && c.bottom > r.top + 1) out.push((s + 1) + ' 자막과 겹침 ' + i); } for (const [i, r] of top) { const c = R(document.getElementById('more')); if (c.left < r.right - 1 && c.top < r.bottom - 1 && c.bottom > r.top + 1) out.push((s + 1) + ' ⋯과 겹침 ' + i); } } }
 return [...new Set(out)]; }"""


async def main(o):
    from playwright.async_api import async_playwright
    base = W.serve().replace('/webgl-maps/', '/polar/'); works = o.works or KEYS; bad = 0; res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=W.ARGS, executable_path=o.chrome or None)
        async def page(size, q):
            w, h, d, m = size; c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d, is_mobile=m, has_touch=m); g = await c.new_page(); err, sz = [], []
            g.on('pageerror', lambda e: err.append('오류 ' + str(e)[:200])); g.on('console', lambda e: err.append(e.type + ' ' + e.text[:200]) if e.type == 'error' else None); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else sz.append(int(r.headers.get('content-length') or 0)))
            await g.goto(base + q); await g.wait_for_function('window.__READY', timeout=180000); return c, g, err, sz
        for key in works:
            if o.screens:
                out = []
                for size in ((390, 844, 1, True), (844, 390, 1, True), (1440, 900, 1, False)):
                    for l in LANG:
                        c, g, err, _ = await page(size, f'map={key}&lang={l}&dpr=.5&mobile=1'); r = await g.evaluate(SCREEN); out += [f'{size[0]}×{size[1]} {l} {x}' for x in r + err]
                        if l in ('ko', 'en'):
                            u = g.url; await g.evaluate("__go(0); __seek(100)"); await g.evaluate("[...document.querySelectorAll('.wm-dot')].find(b => b.style.opacity === '1').click()"); await g.wait_for_timeout(250); d = await g.evaluate("(() => { const d = document.getElementById('pin'), r = d.getBoundingClientRect(); return [d.open, r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, d.scrollWidth <= d.clientWidth + 1, d.querySelectorAll('.ref a').length > 0]; })()"); await g.go_back(); await g.wait_for_timeout(400); z = await g.evaluate("[!document.getElementById('pin').open, location.href]")
                            if not all(d) or not z[0] or z[1] != u: out.append(f'{size[0]} {l} 핀 창 {d} {z}')
                        await c.close()
                print('🔴' if out else '🟢', key, '세 화면 × 5개국어', out[:8]); bad += bool(out); continue
            if o.sheet or o.capture:
                from PIL import Image
                N = len(json.loads((ROOT / f'assets/usan-world/polar/{key}.json').read_text('utf-8'))['scenes'])
                for view in ('pc', 'mobile'):
                    size = W.VIEW[view]; S = [(s, t) for s in range(1, N + 1) for t in (20, 50, 78, 99)] if o.sheet else [STILL[key]]; ims = []
                    c, g, err, _ = await page((size[0], size[1], 1 if o.sheet else size[2], size[3]), f'map={key}&t=0&dpr={1 if o.sheet or view == "pc" else 1.5}&lang={o.lang}')
                    for s, t in S: await g.evaluate(f'__go({s - 1}); for (let i = 0; i < 30; i++) __map.update({t}, {{ dt: .05, playing: true, dry: true, force: true }}); __seek({t})'); await g.wait_for_timeout(500); await g.wait_for_function("__map.labels.items.every(i => +getComputedStyle(i.el).opacity === (i.on ? 1 : 0)) && [...document.querySelectorAll('.wm-dot')].every(b => getComputedStyle(b).opacity === b.style.opacity)", timeout=60000); ims.append(Image.open(io.BytesIO(await g.screenshot())).convert('RGB'))
                    await c.close(); bad += bool(err)
                    if o.capture: ims[0].save(ROOT / f'docs/polar/{key}-{view}.webp', 'WEBP', quality=80, method=6); print('캡처', key, view, err); continue
                    k = .5 if view == 'pc' else .55; w, h = int(size[0] * k), int(size[1] * k); im = Image.new('RGB', (w * 4, h * N))
                    for i, x in enumerate(ims): im.paste(x.resize((w, h)), (i % 4 * w, i // 4 * h))
                    Path(o.sheet).mkdir(parents=True, exist_ok=True); im.save(f'{o.sheet}/{key}-{view}.jpg', quality=84); print('모음', key, view, err)
                continue
            for view in ('pc', 'mobile'):
                c, g, err, sz = await page(W.VIEW[view], f'map={key}&dpr=1&t=0'); r = await g.evaluate(W.WALK); z = await g.evaluate(SPIN); r['lang'] = await g.evaluate(W.LANGS) if view == 'pc' else []; mb = sum(sz) / 1048576; j = max(r['jitter'], r['flip'])
                v = [n for n, x in {'오류': err, '길 4개 초과': r['active'] > 4, '이름표 급점프': r['step'] > 25.01, '떨림': j > .5, '땅 위의 배': r['badShip'], '바다 위의 병사': r['badMan'], '삼각형': r['tris'] > 1.5e6, 'GL 오류': r['gl'], '겹침': r['hits'], '번역': r['lang'], '그 밖': r['notes'], '화면 돌기': z['spin'] > 2, '핀이 화면 밖': z['off'], 'NaN': z['nan'], '그래픽 메모리': view == 'mobile' and r['mb'] > 35, '내려받기': mb > 35}.items() if x]
                print('🔴' if v else '🟢', key, view, f"떨림 {j:.2f}px · 글 이동 최대 {r['step']:.1f}px · 그래픽 메모리 {r['mb']}MB · 내려받기 {mb:.1f}MB · 삼각형 {r['tris']:,} · 호출 {r['calls']} · 또렷한 길 {r['active']} · 화면 돌기 {z['spin']:.2f}도", ' '.join(v), err[:3], r['hits'][:5], r['lang'][:6], z['off'][:8]); bad += bool(v); res[f'{key}/{view}'] = {**r, **z, 'down': round(mb, 2), 'err': err}; await c.close()
        await b.close()
    if o.json: Path(o.json).write_text(json.dumps(res, ensure_ascii=False, indent=1), 'utf-8')
    return 1 if bad else 0


STILL = {'gjoa': (3, 74), 'franklin': (3, 66), 'fram': (3, 46), 'peary': (2, 92), 'race': (4, 62), 'endurance': (4, 32), 'korea': (2, 55)}
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('works', nargs='*'); a.add_argument('--screens', action='store_true'); a.add_argument('--sheet'); a.add_argument('--capture', action='store_true'); a.add_argument('--lang', default='ko'); a.add_argument('--json'); a.add_argument('--chrome', default=''); sys.exit(asyncio.run(main(a.parse_args())))
