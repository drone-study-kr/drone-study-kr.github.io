#!/usr/bin/env python3
"""오디세이아 항로 지도의 검사기. webgl_maps_qa.py 의 WALK · LANGS 를 그대로 돌리고, 이 편에서만 볼 것을 더한다.

  python3 scripts/odyssey_map_qa.py             모든 장면을 초당 30장으로 걸어 본다(PC · 휴대폰)
  python3 scripts/odyssey_map_qa.py --screens   세 화면 × 5개국어: 잘림 · 겹침 · 가로 넘침, 핀 창 열 개, 뒤로 가기, ?clean=1, 재생과 멈춤
  python3 scripts/odyssey_map_qa.py --capture   docs/odyssey/ 에 휴대폰 · PC 그림

합격선  떨림 0.5px 이하 · 이름표 한 장 이동 25px 이하 · 휴대폰의 그래픽 메모리 35MB 이하 · 삼각형 150만 이하(F07) · 땅 위의 배 0 · 겹침 0 · 오류 0
땅 침범은 scripts/odyssey_sea_check.py 가 Natural Earth 1:10m 원본으로 따로 잰다. 속도와 발열은 그래픽카드 없는 서버에서 잴 수 없다. 실기기 확인 필요"""
import argparse, asyncio, io, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import webgl_maps_qa as W

ROOT = W.ROOT; LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; SIZES = ((390, 844, True), (844, 390, True), (1440, 900, False))
NOTMINE = ('GPU stall',)
SCREEN = r"""() => { const out = [], m = __map, R = e => e.getBoundingClientRect(), W = innerWidth, H = innerHeight, hit = (a, b, k) => a.left < b.right - k && a.right > b.left + k && a.top < b.bottom - k && a.bottom > b.top + k; if (document.documentElement.scrollWidth > W) out.push('가로 넘침');
 for (let s = 0; s < m.scenes; s++) { __go(s); for (const x of [...m.episode.reveal.scenes[s].steps.map(x => x[0]), ...m.pack.scenes[s].pins.map(p => p[1] + 3), 99]) { const T = Math.min(100, x + .01); for (let i = 0; i < 40; i++) m.update(T, { dt: .05, playing: true, dry: true, force: true }); __seek(T);
  const B = ['work', 'year', 'ttl', 'note', 'cap', 'bar', 'wm', 'more'].map(i => [i, document.getElementById(i)]).filter(([, e]) => e.textContent.trim() || e.children.length).map(([i, e]) => [i, R(e)]); for (const [i, r] of B) if (r.width && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push((s + 1) + ' 화면 밖 ' + i);
  const ctl = ['#play', '#prev', '#next', '#line'].map(i => [i, R(document.querySelector(i))]), cap = B.find(b => b[0] === 'cap'), top = B.filter(b => ['work', 'year', 'ttl', 'note'].includes(b[0])), fixed = [...top, ...ctl, ...B.filter(b => b[0] === 'wm' || b[0] === 'more')]; if (cap) for (const [i, r] of fixed) if (hit(cap[1], r, 1)) out.push((s + 1) + ' 자막과 겹침 ' + i); for (const [i, r] of top) if (hit(r, R(document.getElementById('more')), 0)) out.push((s + 1) + ' ⋯과 겹침 ' + i);
  /* 아이콘: 화면 안, 글과 단추와 서로 겹치지 않음 */ const dots = [...document.querySelectorAll('.wm-dot')].filter(b => b.style.opacity === '1'), meds = dots.map(b => [b.getAttribute('aria-label'), b.querySelector('.med')]), P = meds.map(([n, e]) => [n, R(e)]), L = m.labels.items.filter(i => i.on && i.ok).map(i => [i.el.textContent, { left: i.x, top: i.y, right: i.x + i.w, bottom: i.y + i.h }]), G = dots.filter(b => b.querySelector('.tag') && b.querySelector('.tag').getClientRects().length).map(b => [b.getAttribute('aria-label') + ' 이름', R(b.querySelector('.tag'))]);
  if (meds.some(([, e]) => !e)) out.push((s + 1) + ' 아이콘 없음'); for (const [n, r] of [...P, ...G]) { if (r.left < 0 || r.right > W || r.top < 0 || r.bottom > H) out.push((s + 1) + ' 화면 밖 아이콘 ' + n); for (const [i, b] of [...fixed, ...(cap ? [cap] : [])]) if (hit(r, b, 2)) out.push((s + 1) + ' 아이콘과 겹침 ' + n + ' × ' + i); for (const [i, b] of L) if (hit(r, b, 3)) out.push((s + 1) + ' 아이콘과 글 ' + n + ' × ' + i + ' @' + T.toFixed(0)); } const A = [...P, ...G]; for (let i = 0; i < A.length; i++) for (let j = 0; j < i; j++) if (hit(A[i][1], A[j][1], 3)) out.push((s + 1) + ' 아이콘끼리 ' + A[i][0] + ' × ' + A[j][0]);
  /* 방금 나타난 핀(한눈에 화면은 모든 핀)은 반드시 보인다 */ const all = [...document.querySelectorAll('.wm-dot')], due = m.pack.scenes[s].pins.map((p, i) => [p[1], i]).filter(p => T >= p[0]); /* 방금 나타난 핀의 이름과 [추정] 이 읽히는지: 코어의 이름표나 그림 곁의 이름 */ if (s < 8 && due.length && T - due[due.length - 1][0] > 2 && T - due[due.length - 1][0] < 12) { const i = due[due.length - 1][1], nm = m.text.pin(s, m.pack.scenes[s].pins[i][0]).name, tg = all[i].querySelector('.tag'); if (!(tg && tg.getClientRects().length && tg.textContent === nm) && !m.labels.items.some(x => x.on && x.el.textContent === nm)) out.push((s + 1) + ' 이름이 안 보임 ' + nm); if (m.episode.scenes[s].pins[m.pack.scenes[s].pins[i][0]].certainty === 'inferred' && !/\[.+\]$/.test(nm)) out.push('[추정] 없음 ' + nm); } if (s === 8 && !document.querySelector('#note .est').getClientRects().length) out.push('9 [추정] 안내 없음'); for (const [, i] of s === 8 ? due : due.slice(-1)) if (T - due[due.length - 1][0] < 12 && all[i].style.opacity !== '1') out.push((s + 1) + ' 안 보이는 핀 ' + all[i].getAttribute('aria-label') + ' @' + T.toFixed(0)); } } return [...new Set(out)]; }"""
EMPTY = """() => { const o = [], w = (x, p) => { if (Array.isArray(x)) x.forEach((v, i) => w(v, p + '/' + i)); else if (x && typeof x === 'object') for (const k in x) w(x[k], p + '/' + k); else if (x === '' || x == null) o.push(p); }; w(__map.episode.i18n, ''); w(__map.episode.reveal.scenes.map(s => s.steps.map(t => t[2])), 'steps'); for (const l of ['en', 'ja', 'zh-TW', 'zh-CN']) if (/[가-힣]/.test(JSON.stringify(Object.assign({}, __map.episode.i18n[l], { arrowLabels: Object.values(__map.episode.i18n[l].arrowLabels) })))) o.push('한글 섞임 ' + l); return o; }"""
SETTLED = "__map.labels.items.every(i => +getComputedStyle(i.el).opacity === (i.on ? 1 : 0)) && [...document.querySelectorAll('.wm-dot')].every(b => getComputedStyle(b).opacity === b.style.opacity) && [...document.images].every(i => i.complete)"


async def main(o):
    from playwright.async_api import async_playwright
    base = W.serve().replace('/webgl-maps/', '/odyssey/'); bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=W.ARGS, **({'executable_path': o.chrome} if o.chrome else {}))
        async def page(w, h, d, m, q):
            c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d, is_mobile=m, has_touch=m); g = await c.new_page(); err, sz = [], []
            g.on('pageerror', lambda e: err.append('오류 ' + str(e)[:200])); g.on('console', lambda e: err.append(e.type + ' ' + e.text[:200]) if e.type == 'error' else None); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else sz.append(int(r.headers.get('content-length') or 0)))
            await g.goto(base + q); await g.wait_for_function('window.__READY', timeout=180000); return c, g, err, sz
        if o.capture:
            from PIL import Image
            (ROOT / 'docs/odyssey').mkdir(parents=True, exist_ok=True)
            for view, (w, h, d, m) in W.VIEW.items():
                c, g, err, _ = await page(w, h, d, m, f't=0&lang={o.lang}&dpr={1.5 if m else 1}'); ims = []
                for s, t in ((1, 15), (2, 79), (3, 70), (4, 70), (5, 50), (6, 71), (7, 40), (8, 90), (9, 99)):
                    await g.evaluate(f'__go({s - 1}); for (let i = 0; i < 40; i++) __map.update({t}, {{ dt: .05, playing: true, dry: true, force: true }}); __seek({t})'); await g.wait_for_timeout(400); await g.wait_for_function(SETTLED, timeout=60000); ims.append(Image.open(io.BytesIO(await g.screenshot())).convert('RGB'))
                ims[-1].save(ROOT / f'docs/odyssey/overview-{view}.webp', 'WEBP', quality=82, method=6); k = .5 if view == 'pc' else .42; W2, H2 = int(ims[0].width * k), int(ims[0].height * k); cols = 2 if view == 'pc' else 4; im = Image.new('RGB', (W2 * cols, H2 * -(-8 // cols)))
                for i, x in enumerate(ims[:8]): im.paste(x.resize((W2, H2), Image.LANCZOS), (i % cols * W2, i // cols * H2))
                im.save(ROOT / f'docs/odyssey/scenes-{view}.webp', 'WEBP', quality=82, method=6); print('캡처', view, im.size, err); bad += bool(err); await c.close()
        elif o.screens:
            for w, h, m in [z for z in SIZES if not o.size or f'{z[0]}x{z[1]}' == o.size]:
                for l in LANG:
                    c, g, err, _ = await page(w, h, 1, m, f'lang={l}&dpr=.5&mobile=1&t=0'); out = await g.evaluate(SCREEN); u = g.url
                    if (w, h) == (390, 844) and l == 'ko': out += await g.evaluate(EMPTY)
                    await g.evaluate('__go(8); __seek(99)')
                    for k in range(10):                     # 핀 열 개의 창: 화면 안, 가로 넘침 0, 빈 글 0, 뒤로 가기는 창만 닫기
                        await g.evaluate(f"document.querySelectorAll('.wm-dot')[{k}].click()"); await g.wait_for_timeout(60); d = await g.evaluate("(() => { const d = document.getElementById('pin'), r = d.getBoundingClientRect(); return [d.open, r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, d.scrollWidth <= d.clientWidth + 1, [...d.querySelectorAll('small,h2,.sure,.tell,h3,.why,.alt')].every(e => e.textContent.trim()), d.querySelectorAll('.ref a').length > 0]; })()")
                        if k == 0: await g.go_back()
                        else: await g.evaluate("document.querySelector('#pin .x').click()")
                        await g.wait_for_timeout(150); z = await g.evaluate("[!document.getElementById('pin').open, location.href]")
                        if not all(d) or not z[0] or z[1] != u: out.append(f'핀 창 {k + 1} {d} {z}')
                    for i in ('more', 'credits'):
                        await g.evaluate(f"document.getElementById('{i}').click()"); await g.wait_for_timeout(200); d = await g.evaluate("(() => { const d = document.querySelector('dialog[open]'); if (!d) return [false]; const r = d.getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight && r.left >= 0, d.scrollWidth <= d.clientWidth + 1]; })()")
                        if not all(d): out.append(f'{i} 창 {d}')
                    await g.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close())"); out += err; print('🔴' if out else '🟢', f'{w}×{h}', l, out[:10]); bad += bool(out); await c.close()
                c, g, err, _ = await page(w, h, 1, m, 'scene=2&dpr=.5&mobile=1'); r = await g.evaluate("""async () => { const w = ms => new Promise(r => setTimeout(r, ms)), P = document.getElementById('play'), o = []; let a = __pct(); for (let i = 0; i < 2; i++) { P.click(); await w(1000); if (__pct() <= a) o.push('재생해도 그대로'); P.click(); const b = __pct(); await w(500); if (Math.abs(__pct() - b) > .01) o.push('멈추지 않음'); if (b < a) o.push('뒤로 감'); a = b; } return o; }"""); print('🔴' if r or err else '🟢', f'{w}×{h}', '재생 · 멈춤', r + err); bad += bool(r or err); await c.close()
                c, g, err, _ = await page(w, h, 1, m, 'scene=4&t=70&clean=1&dpr=.5&mobile=1'); r = await g.evaluate("['right', 'bar', 'note'].filter(i => document.getElementById(i).getClientRects().length)"); print('🔴' if r or err else '🟢', f'{w}×{h}', '?clean=1', r + err); bad += bool(r or err); await c.close()
        else:
            for view, (w, h, d, m) in W.VIEW.items():
                c, g, err, sz = await page(w, h, d, m, 'dpr=1&t=0'); r = await g.evaluate(W.WALK); r['lang'] = await g.evaluate(W.LANGS) if view == 'pc' else []; j = max(r['jitter'], r['flip']); mb = sum(sz) / 1048576
                v = [n for n, x in {'오류': err, '길 4개 초과': r['active'] > 4, '이름표 급점프': r['step'] > 25.01, '떨림': j > .5, '땅 위의 배': r['badShip'], '삼각형': r['tris'] > 1.5e6, 'GL 오류': r['gl'], '겹침': r['hits'], '번역': r['lang'], '그 밖': r['notes'], '그래픽 메모리': view == 'mobile' and r['mb'] > 35}.items() if x]
                print('🔴' if v else '🟢', view, f"떨림 {j:.2f}px · 글 이동 최대 {r['step']:.1f}px · 그래픽 메모리 {r['mb']}MB · 내려받기 {mb:.1f}MB · 삼각형 {r['tris']:,} · 호출 {r['calls']} · 땅 위의 배 {r['badShip']}", ' '.join(v), err[:3], r['hits'][:5], r['lang'][:6]); bad += bool(v)
                loop = "(() => { const m = __map, L = () => { for (let s = 0; s < m.scenes; s++) { __go(s); for (const p of [10, 50, 90]) m.update(p, { force: true }); } const s = m.stats(); return [s.geometries, s.textures, s.programs]; }; L(); const a = L(); L(); const b = L(); return [a, b]; })()"
                a, z = await g.evaluate(loop); print('🟢' if a == z else '🔴', view, '한 바퀴마다 그래픽 자원', a, z); bad += a != z
                x = await g.evaluate("""async () => { const w = ms => new Promise(r => setTimeout(r, ms)), m = __map, e = m.canvas().getContext('webgl2').getExtension('WEBGL_lose_context'); e.loseContext(); await w(300); const a = m.stats().lost; e.restoreContext(); await w(900); m.update(40, { force: true }); return [a, !m.stats().lost, m.stats().calls > 3]; }"""); err = [e for e in err if 'CONTEXT_LOST' not in e]; print('🟢' if all(x) and not err else '🔴', view, 'WebGL 끊김에서 되살아남', x, err[:3]); bad += not all(x) or bool(err); await c.close()
        await b.close()
    print('🔴 위반', bad) if bad else print('🟢 모두 통과'); return 1 if bad else 0


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--screens', action='store_true'); a.add_argument('--capture', action='store_true'); a.add_argument('--size', default='', help='예: 844x390. 비우면 셋 다'); a.add_argument('--lang', default='ko'); a.add_argument('--chrome', default=''); sys.exit(asyncio.run(main(a.parse_args())))
