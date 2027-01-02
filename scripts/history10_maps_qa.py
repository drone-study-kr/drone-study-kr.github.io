#!/usr/bin/env python3
"""다음 지도 묶음 1(한니발 · 나폴레옹 · 바이킹 · 오스만 · 페르시아 전쟁)의 검사기. webgl_maps_qa.py 의 검사를 모두 하고, 아래를 더 본다.

  python3 scripts/history10_maps_qa.py [<편> …] [--json 파일]      모든 장면을 초당 30장으로 처음부터 끝까지 걸어 본다
  python3 scripts/history10_maps_qa.py --capture [<편> …]          docs/history10-maps/ 에 대표 장면을 찍는다
  python3 scripts/history10_maps_qa.py --engine [<편> …]           WebGL 끊김 복구 · 누수 · 훅(유적과 거름을 꽂은 채로)
  python3 scripts/history10_maps_qa.py --troops [<편> …]           병사 대열(M07)만. 두 화면에서 길마다 행군 가운데 · 닿기 직전 · 닿은 뒤를 3초씩
  python3 scripts/history10_maps_qa.py --selftest                  일부러 어긴 예가 걸리는지 본다

  자리   그려진 이동체의 행렬을 읽어 경도·위도로 바꾸고, 지도가 쓰는 칸이 아니라 Natural Earth 1:10m 해안선에 직접 대어 본다:
         땅 위의 배 0 · 바다 위의 병사 0. 강을 다니는 배는 지도에 그린 강줄기 위(1km 안)에만(M01 의 예외, 따로 센다)
  고증   파르테논은 기원전 447년 앞의 장면에 0 · 이각모는 1808년부터의 장면에 0(그려진 이동체로 센다) · 시대 키트의 years 를 벗어난 유적 0
  떨림   이름표에 더해 이동체의 선두 · 핀 · 유적이 앞뒤로 흔들리는 폭 0.5px 이하
  메모리 WebGL 호출을 가로채 텍스처 · 버퍼의 바이트를 직접 센 값이 모바일 35MB 이하(코어가 셈한 값도 함께 적는다). 내려받은 크기도 35MB 이하
소프트웨어 렌더러로 재므로 속도(FPS)와 발열은 재지 않는다. 그것은 실제 휴대폰에서 본다.
"""
import argparse, asyncio, functools, io, json, math, sys
from pathlib import Path
import webgl_maps_qa as Q
import check_maps_next_10 as C
import build_history10_maps as H
import troop_qa as TROOP

ROOT, LIMIT_MB = Q.ROOT, 35
SHIPS = {'galley_1', 'ship1', 'longship', 'sail', 'trireme', 'trireme_b', 'ship3', 'galley'}; RIVER = {'longship_r'}
STILLS = {'hannibal': (3, 52), 'napoleon': (1, 80), 'vikings': (3, 90), 'ottoman': (4, 30), 'persian-wars': (6, 68)}
# 텍스처와 버퍼의 바이트를 센다(그림판의 색·깊이 버퍼는 브라우저 몫이라 따로 어림한다)
COUNT = """(() => { const P = WebGL2RenderingContext.prototype, T = new WeakMap(), B = new WeakMap(), S = window.__gpu = { tex: 0, buf: 0, peak: 0 }, bound = { t: {}, b: {} }, top = () => { S.peak = Math.max(S.peak, S.tex + S.buf); };
 const size = (f, t) => ({ 33321: 1, 33330: 1, 32856: 4, 35907: 4, 34836: 16, 34842: 8, 6403: 1, 6408: t === 5126 ? 16 : 4, 36244: 1, 33190: 4, 35056: 4, 33189: 2 })[f] || 4; let unit = 0;
 const w = (n, f) => { const o = P[n]; P[n] = function (...a) { f.call(this, a); return o.apply(this, a); }; };
 w('activeTexture', a => { unit = a[0]; }); w('bindTexture', a => { bound.t[unit + ':' + a[0]] = a[1]; }); w('bindBuffer', a => { bound.b[a[0]] = a[1]; }); const cur = t => bound.t[unit + ':' + (t >= 34069 && t <= 34074 ? 34067 : t)], add = (x, v) => { if (!x) return; const q = T.get(x) || { n: 0, mip: 0 }; S.tex += v; q.n += v; T.set(x, q); top(); };
 w('texStorage2D', a => { let n = 0, W = a[3], H = a[4]; for (let i = 0; i < a[1]; i++) { n += W * H * size(a[2]); W = Math.max(1, W >> 1); H = Math.max(1, H >> 1); } add(cur(a[0]), n); }); w('texImage2D', a => { if (a.length >= 9) add(cur(a[0]), a[3] * a[4] * size(a[2], a[7])); }); w('texStorage3D', a => add(cur(a[0]), a[3] * a[4] * a[5] * size(a[2]) * (a[1] > 1 ? 4 / 3 : 1)));
 w('generateMipmap', () => 0); w('deleteTexture', a => { const q = a[0] && T.get(a[0]); if (q) { S.tex -= q.n; T.delete(a[0]); } });
 w('bufferData', a => { const x = bound.b[a[0]], v = typeof a[1] === 'number' ? a[1] : a[1] ? (a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : a[1].byteLength) : 0; if (!x) return; S.buf += v - (B.get(x) || 0); B.set(x, v); top(); }); w('deleteBuffer', a => { if (a[0] && B.has(a[0])) { S.buf -= B.get(a[0]); B.delete(a[0]); } }); })()"""
PROBE = """async () => { const m = __map; let ctx; const end = m.plug({ id: 'qa-probe', attach(c) { ctx = c; } }), out = { units: {}, sites: [], wobble: 0, at: '', ground: 0, build: 0 }, RAD = Math.PI / 180, seen = new Map();
 for (let s = 0; s < m.scenes; s++) { __go(s); const D = m.pack.scenes[s].dur, n = Math.round(D * 30), trail = new Map(), up = new Map(), flip = new Map();
  for (let f = 0; f <= n; f++) { const t = f / n * 100; m.update(t, { dt: 1 / 30, playing: true, dry: true, force: true });
   for (const a of [...m.anchorRegistry.list('unit'), ...m.anchorRegistry.list('pin')]) { if (!a.visible) { trail.delete(a.id); continue; } const h = trail.get(a.id) || []; h.push([a.x, a.y]); if (h.length > 3) h.shift(); trail.set(a.id, h); if (h.length === 3) { const p = [h[1][0] - h[0][0], h[1][1] - h[0][1]], q = [h[2][0] - h[1][0], h[2][1] - h[1][1]]; if (p[0] * q[0] + p[1] * q[1] < 0) { const v0 = Math.min(Math.hypot(...p), Math.hypot(...q)), z = flip.get(a.id); flip.set(a.id, [f, v0]); /* 한 번 꺾이는 것은 길의 모퉁이다. 0.4초 안에 되돌아 꺾이면 떨림이다 */ const v = z && f - z[0] <= 12 ? Math.min(z[1], v0) : 0; out.turn = Math.max(out.turn || 0, v0); if (v > out.wobble) { out.wobble = v; out.at = (s + 1) + ' ' + a.id + ' ' + t.toFixed(1); } } } }
   ctx.scene.traverse(o => { if (o.name && o.name.startsWith('site:')) { if (o.visible) { const k = s + o.name; if (!up.has(k)) up.set(k, f); if (o.material.uniforms.uTop.value > 9 && !seen.has(k)) { seen.set(k, 1); out.build = Math.max(out.build, (f - up.get(k)) / 30); out.sites.push([s, o.name.slice(5)]); } } return; }
    if (f % 5) return; const g = o.geometry, kind = g && g.attributes.position && g.attributes.position.name; if (!kind || !g.attributes.instanceMatrix || !o.visible) return; const M = g.attributes.instanceMatrix.array, L = out.units[s + '|' + kind] = out.units[s + '|' + kind] || []; for (let i = 0; i < g.instanceCount; i++) { const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14], r = Math.hypot(x, y, z); if (!Number.isFinite(r)) out.ground++; if (!r) continue; /* 마지막 거름이 지운 것 */ L.push(+(Math.atan2(x, z) / RAD).toFixed(4), +(Math.asin(y / r) / RAD).toFixed(4)); } }); }
  m.update(50, { force: true }); m.update(97, { force: true }); await new Promise(r => setTimeout(r, 0)); }
 end(); const st = m.stats(); out.core = st.mb; out.gpu = { tex: __gpu.tex / 1048576, buf: __gpu.buf / 1048576, peak: __gpu.peak / 1048576 }; out.kinds = m.pack.scenes.map(s => [...new Set(s.routes.flatMap(r => r.u))]); return out; }"""

# webgl_maps_qa.py 의 ENGINE 을 훅 · 끊김 · 누수 세 토막으로 나눠 저마다 새 쪽에서 본다. 컨텍스트를 두 번 잃은 쪽에서 이어서 그리면
# 소프트웨어 렌더러가 멎는 일이 있다(고치기 전 가지의 --engine 도 이 서버에서는 똑같이 멎음)
_e = Q.ENGINE; _a, _b, _c, _d = (_e.index(x) for x in ('/* 훅 */', '/* 끊김', '/* 한 바퀴마다', '/* 열고 닫기 */'))
ENGINE = [_e[:_a] + _e[i:j] + 'return o; }' for i, j in ((_a, _b), (_b, _c), (_c, _d))]
REOPEN = """async k => { const { createMap } = await import('/assets/usan-world/webgl-map-core.js?v=5'), E = await import('/assets/usan-world/webgl-maps/h10/era-units.js?v=5'), M = await E.prepareEra(), box = document.createElement('div'), wait = ms => new Promise(r => setTimeout(r, ms)), H = []; box.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:240px'; document.body.append(box);
 for (let i = 0; i < 5; i++) { const q = await createMap(box, { key: k, mobile: true }); q.plug(E.ranks(q)); q.plug(E.landmarks(q, await E.loadSites(q.pack, M))); for (let s = 0; s < q.scenes; s++) { q.show(s); q.update(50, { force: true }); } q.dispose(); await wait(80); gc(); await wait(150); gc(); H.push(+(performance.memory.usedJSHeapSize / 1048576).toFixed(1)); } box.remove(); return { heap: H, heapFlat: H[4] - H[1] < Math.max(4, H[1] * .05), left: document.querySelectorAll('.wm-root').length }; }"""

# M07: 지도가 USAN_TROOPS.log 로 적는 병사의 자리를 1초에 30장씩 읽어 troop_qa.py 의 판정식(끼임 · 떨림 · 튐)에 그대로 넣는다
TROOPS = """([s, a, n]) => { const m = __map, D = m.pack.scenes[s].dur, R = []; if (m.scene !== s) __go(s); for (let i = 0; i < n; i++) { window.__TROOPS = []; m.update(a + i / 30 * 100 / D, { dt: 1 / 30, playing: true, dry: true, force: true }); R.push(window.__TROOPS.map(q => q.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v))); } window.__TROOPS = null; return R; }"""


async def troops(g, key):
    spec, bad, n, men = json.loads((H.OUT / f'{key}.json').read_text('utf-8'))['scenes'], [], 0, 0
    for i, s in enumerate(spec):
        for t in sorted({round(max(0, min(91, x)), 1) for r in s['routes'] for a, b in [(r['k'][0][0], r['k'][-1][0])] for x in (a + (b - a) * .5, b - 4, b + 2)}):
            r = TROOP.judge(await g.evaluate(TROOPS, [i, t, 90])); n += 1; men += r['men']; f = TROOP.faults(r)
            if f: bad.append((i + 1, t, f))
    return n, men, bad


@functools.lru_cache(None)
def near(lo, la):
    from shapely.geometry import Point
    polys, tree = C.coast(); p = Point(lo, la)
    return any(polys[i].covers(p) for i in tree.query(p, predicate='intersects'))


def place(units, river):
    """{장면|이동체: [경도, 위도, …]} → (땅 위의 배, 바다 위의 병사, 강 위의 배, 강줄기에서 벗어난 배, 본 개수, 예)"""
    from shapely.geometry import LineString, Point
    lines = [LineString(r) for r in river]; ship = man = riv = stray = n = 0; ex = []
    for k, L in units.items():
        s, kind = k.split('|')
        for lo, la in zip(L[::2], L[1::2]):
            n += 1; land = near(lo, la)
            if kind in RIVER:
                riv += 1; d = min([l.distance(Point(lo, la)) for l in lines] or [9]) * 111
                if d > 1: stray += 1; ex.append((int(s) + 1, kind, lo, la))
            elif kind in SHIPS:
                if land: ship += 1; ex.append((int(s) + 1, kind, lo, la))
            elif not land: man += 1; ex.append((int(s) + 1, kind, lo, la))
    return ship, man, riv, stray, n, ex


def era(units, sites, years):
    bad = []
    for k in units:
        s, kind = k.split('|'); y = years[int(s)]
        if kind.endswith('_b') and kind.startswith('musk') and y[1] >= 1808: bad.append(f'{int(s) + 1}장면 이각모 {y}')
        if kind.startswith('musk') and kind.endswith('_s') and y[1] < 1801: bad.append(f'{int(s) + 1}장면 샤코 {y}')
    for s, i in sites:
        for span in (H.ERA.get(i), (H.KIT.get(i) or {}).get('years')):
            if span and not (span[0] <= years[s][0] and years[s][1] <= span[1]): bad.append(f'{s + 1}장면 {i} {years[s]}')
    return bad


async def run(o):
    from playwright.async_api import async_playwright
    base, out, bad = Q.serve(), {}, 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=Q.ARGS, **({'executable_path': o.chrome} if o.chrome else {}))
        async def page(view, q):
            w, h, d, m = Q.VIEW[view]; c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d, is_mobile=m, has_touch=m); g = await c.new_page(); err, net = [], []; await g.add_init_script(COUNT)
            g.on('pageerror', lambda e: err.append('오류 ' + str(e)[:200])); g.on('console', lambda e: err.append(e.type + ' ' + e.text[:200]) if e.type == 'error' or 'h10' in e.text else None)
            def got(r):
                if r.status >= 400: err.append(f'{r.status} {r.url}')
                u = r.url.split('?')[0]; f = ROOT / u.split('/', 3)[3] if u.startswith(base.split('/assets')[0]) else None; net.append((u.rsplit('/', 1)[-1], f.stat().st_size if f and f.is_file() else 0))
            g.on('response', got); await g.goto(base + q); await g.wait_for_function('window.__READY', timeout=120000); return c, g, err, net
        for key in o.works or list(H.M):
            if o.capture:
                from PIL import Image
                D = ROOT / 'docs/history10-maps'; D.mkdir(parents=True, exist_ok=True); s, t = STILLS[key]
                for view in Q.SHOT:
                    c, g, err, _ = await page(view, f'map={key}&scene={s}&t={t}&dpr={1.5 if view == "mobile" else 1}'); await g.wait_for_timeout(1500); im = Image.open(io.BytesIO(await g.screenshot())).convert('RGB'); im.save(D / f'{key}-{view}.webp', 'WEBP', quality=80, method=6); print('캡처', key, view, im.size, err); bad += bool(err); await c.close()
                continue
            if o.engine:                                          # 토막마다 브라우저를 새로 띄운다
                r, err = {}, []
                for part, arg, keep in [(x, None, '&keep=1') for x in ENGINE] + [(REOPEN, f'h10/{key}', '')]:
                    e = await p.chromium.launch(args=Q.ARGS, **({'executable_path': o.chrome} if o.chrome else {})); g = await e.new_page(viewport={'width': 1440, 'height': 900}); g.on('pageerror', lambda x: err.append(str(x)[:200])); g.on('response', lambda x: err.append(f'{x.status} {x.url}') if x.status >= 400 else None)
                    await g.goto(base + f'map={key}&scene=1&t=40&dpr=1{keep}'); await g.wait_for_function('window.__READY', timeout=60000); r.update(await asyncio.wait_for(g.evaluate(part, arg), 90)); await e.close()
                ok = not err and all(x is True for x in r.values() if isinstance(x, bool)) and r['redrawDiff'] < 1 and r['rebuiltDiff'] < 1 and r['left'] == 1
                print('🟢' if ok else '🔴', 'engine', key, json.dumps(r, ensure_ascii=False), err, flush=True); bad += not ok; continue
            if o.troops:
                for view in Q.VIEW:
                    c, g, err, _ = await page(view, f'map={key}&dpr=1&t=0'); n, men, t = await troops(g, key); print('🔴' if t or err or not men else '🟢', 'M07', key, view, f'{n}곳 · 병사 {men:,}명 · 위반 {len(t)}곳', t[:10], err[:2], flush=True); bad += bool(t or err or not men); await c.close()
                continue
            spec = json.loads((H.SRC / f'{key}.json').read_text('utf-8')); years = [s['years'] for s in spec['scenes']]; river = list(json.loads((H.OUT / f'{key}.episode.json').read_text('utf-8'))['geo']['riverLines'].values())
            for view in Q.VIEW:
                c, g, err, net = await page(view, f'map={key}&dpr={1.5 if view == "mobile" else 1}&t=0'); r = await g.evaluate(Q.WALK); r['lang'] = await g.evaluate(Q.LANGS) if view == 'pc' else []
                u = await g.evaluate(PROBE); ship, man, riv, stray, n, ex = place(u['units'], river); old = era(u['units'], u['sites'], years); kb = sum(z for _, z in net); mb = max(u['gpu']['tex'] + u['gpu']['buf'], u['core']); names = {k.split('|')[1] for k in u['units']}
                lost = [f'{i + 1}:{k}' for i, K in enumerate(u['kinds']) for k in K if f'{i}|{k}' not in u['units']]
                v = [a for a, x in {'오류': err, '길 4개 초과': r['active'] > 4, '이름표 급점프': r['step'] > 25.01, '떨림': max(r['jitter'], r['flip'], u['wobble']) > .5, '땅 위의 배': ship + r['badShip'], '바다 위의 병사': man + r['badMan'], '강을 벗어난 배': stray, '고증': old, '파르테논 파일': [x for x, _ in net if x.startswith('parthenon')], '삼각형': r['tris'] > 1.5e6, 'GL 오류': r['gl'], '겹침': r['hits'], '번역': r['lang'], '유적 2초 초과': u['build'] > 2, 'NaN': u['ground'], '모바일 35MB 초과': view == 'mobile' and (mb > LIMIT_MB or kb > LIMIT_MB * 1048576), '그 밖': r['notes']}.items() if x]
                print('🔴' if v else '🟢', key, view, f"삼각형 {r['tris']:,} · 호출 {r['calls']} · 그래픽 메모리 {mb:.1f}MB(텍스처 {u['gpu']['tex']:.1f} + 버퍼 {u['gpu']['buf']:.1f}, 코어 셈 {u['core']}) · 내려받기 {kb / 1048576:.1f}MB · 또렷한 길 {r['active']} · 글 이동 {r['step']:.1f}px · 떨림 글 {max(r['jitter'], r['flip']):.2f} 이동체·핀 {u['wobble']:.2f}px({u['at']}) · 자리 {n:,}곳: 땅 위의 배 {ship} · 바다 위의 병사 {man} · 강 위의 배 {riv} · 유적 {[(s + 1, i) for s, i in u['sites']]} {u['build']:.1f}초", ' '.join(v), err[:3], old[:4], ex[:5], r['hits'][:6], r['lang'][:6], ('안 보인 이동체 ' + ' '.join(lost)) if lost else '', flush=True)
                bad += bool(v); out[f'{key}/{view}'] = {**r, 'probe': {k: x for k, x in u.items() if k != 'units'}, 'kinds': sorted(names), 'ship': ship, 'man': man, 'river': riv, 'stray': stray, 'n': n, 'mb': mb, 'net': kb, 'era': old, 'lost': lost, 'err': err}; await c.close()
        await b.close()
    if o.json: Path(o.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    return 1 if bad else 0


def selftest():
    R = [[[2, 48.9], [1.1, 49.4]]]; T = [
        ('땅 위의 배를 잡는다', place({'0|ship3': [2.35, 48.85]}, [])[0] == 1), ('바다 위의 배는 지나친다', place({'0|ship3': [5.0, 40.0]}, [])[0] == 0), ('바다 위의 병사를 잡는다', place({'0|inf': [5.0, 40.0]}, [])[1] == 1),
        ('강 위의 배는 따로 센다', place({'0|longship_r': [2, 48.9]}, R)[2:4] == (1, 0)), ('강을 벗어난 배를 잡는다', place({'0|longship_r': [3, 48]}, R)[3] == 1),
        ('1812년의 이각모를 잡는다', bool(era({'0|musk_w_b': []}, [], [[1812, 1812]]))), ('1805년의 이각모는 지나친다', not era({'0|musk_w_b': []}, [], [[1805, 1805]])), ('기원전 480년의 파르테논을 잡는다', bool(era({}, [[0, 'parthenon']], [[-480, -480]])))]
    try: H.allowed('parthenon', [-480, -480]); T.append(('만들 때 파르테논을 막는다', False))
    except SystemExit: T.append(('만들 때 파르테논을 막는다', True))
    try: H.allowed('bicorne', [1808, 1813]); T.append(('만들 때 1808년의 이각모를 막는다', False))
    except SystemExit: T.append(('만들 때 1808년의 이각모를 막는다', True))
    for n, ok in T: print('🟢' if ok else '🔴', n)
    return 0 if all(ok for _, ok in T) else 1


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('works', nargs='*'); a.add_argument('--capture', action='store_true'); a.add_argument('--engine', action='store_true'); a.add_argument('--troops', action='store_true'); a.add_argument('--selftest', action='store_true'); a.add_argument('--json'); a.add_argument('--chrome', default=''); o = a.parse_args(); sys.exit(selftest() if o.selftest else asyncio.run(run(o)))
