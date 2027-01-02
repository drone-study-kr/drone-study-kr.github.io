#!/usr/bin/env python3
"""WebGL 지도(assets/usan-world/webgl-maps/)의 검사기.

  python3 scripts/webgl_maps_qa.py <편> [<편> …]            모든 장면을 처음부터 끝까지 초당 30장으로 걸어 보고, 장면마다 세 번 실제로 그린다
  python3 scripts/webgl_maps_qa.py --engine                복구(WebGL 끊김), 누수, 훅을 본다(알렉산드로스 편)
  python3 scripts/webgl_maps_qa.py --capture <편>          docs/webgl-maps/<편>-mobile.webp · -pc.webp 를 찍는다
  python3 scripts/webgl_maps_qa.py --json 파일 …           잰 값을 적어 둔다

보는 것: 오류 0 · 4xx 0 · 동시에 또렷한 길 4개 이하 · 이름표 한 장에 25px 이하 · 멈춘 카메라에서 떨림 0.5px 이하 · 땅 위의 배 0 · 바다 위의 병사 0 · 삼각형 300만 이하 · 이름표 겹침 0
소프트웨어 렌더러로 재므로 속도(FPS)와 발열은 재지 않는다. 그것은 실제 휴대폰에서 본다.
"""
import argparse, asyncio, io, json, sys, threading, functools, http.server, socketserver
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VIEW = {'pc': (1440, 900, 1, False), 'mobile': (390, 844, 2, True)}
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--js-flags=--expose-gc', '--enable-precise-memory-info', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run']
# 캡처할 [장면, 길]. 그 길의 60%를 간 순간을 찍는다
STILLS = {'alexander': (6, 1), 'roman-empire': (2, 0), 'mongol-empire': (5, 2), 'crusades': (4, 1), 'exploration': (3, 0), 'history': (9, 1), 'ww1': (5, 0), 'ww2': (5, 0), 'world-civ': (7, 2), 'bible': (8, 1), 'money-power': (4, 0)}

WALK = """async () => { const m = __map, log = { hits: [], step: 0, jitter: 0, flip: 0, cam: 0, active: 0, missing: 0, tris: 0, calls: 0, hidden: 0, notes: [] };
 for (let s = 0; s < m.scenes; s++) { __go(s); const D = m.pack.scenes[s].dur, n = Math.round(D * 30), hist = new Map(); let prevA = null;
  for (let f = 0; f <= n; f++) { m.update(f / n * 100, { dt: 1 / 30, playing: true, dry: true, force: true }); const st = m.stats(); log.active = Math.max(log.active, st.active || 0);
   const a = m.anchorRegistry.list('pin').concat(m.anchorRegistry.list('label')).filter(a => a.visible), c = new Map(a.map(a => [a.id, [a.x, a.y]])); let mv = 0; if (prevA) for (const [k, p] of c) { const q = prevA.get(k); if (q) mv = Math.max(mv, Math.hypot(p[0] - q[0], p[1] - q[1])); } prevA = c; log.cam = Math.max(log.cam, mv);
   for (const it of m.labels.items) { if (!it.on) { hist.delete(it); continue; } const h = hist.get(it) || []; h.push([it.x, it.y, mv, it.dir, it.ax, it.ay]); if (h.length > 14) h.shift(); hist.set(it, h); const k = h.length; if (k > 1) { const d = Math.hypot(h[k-1][0] - h[k-2][0], h[k-1][1] - h[k-2][1]); log.step = Math.max(log.step, d); if (k > 13 && h.every(q => q[2] < .02 && q[3] === it.dir)) log.jitter = Math.max(log.jitter, d); }
     if (k > 2) { const a = [h[k-1][0]-h[k-2][0], h[k-1][1]-h[k-2][1]], b = [h[k-2][0]-h[k-3][0], h[k-2][1]-h[k-3][1]]; const c = [h[k-1][4]-h[k-2][4], h[k-1][5]-h[k-2][5]], e = [h[k-2][4]-h[k-3][4], h[k-2][5]-h[k-3][5]]; /* 자리(핀)는 한쪽으로 가는데 글만 되돌아오면 떨림이다 */ if (a[0]*b[0] + a[1]*b[1] < 0 && c[0]*e[0] + c[1]*e[1] >= 0 && h[k-1][3] === h[k-3][3]) log.flip = Math.max(log.flip, Math.min(Math.hypot(...a), Math.hypot(...b))); } }
   if (f % 10 === 0) { const R = m.labels.items.filter(i => i.on && i.ok && i.was === 1).map(i => [i.x, i.y, i.x + i.w, i.y + i.h, i.el.textContent]); for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) { const a = R[i], b = R[j], ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (ox > 3 && oy > 3) { const id = (s + 1) + ':' + a[4] + '×' + b[4]; const q = log.hits.find(h => h.id === id); if (q) q.n++; else log.hits.push({ id, n: 1, t: +(f / n * 100).toFixed(1) }); } } } }
  for (const p of [12, 50, 88]) { m.update(p, { force: true }); const st = m.stats(); log.tris = Math.max(log.tris, st.tris); log.calls = Math.max(log.calls, st.calls); }
  if (!document.getElementById('ttl').textContent) log.notes.push('제목 없음 ' + (s + 1)); await new Promise(r => setTimeout(r, 0)); }
 const st = m.stats(); log.badShip = st.badShip; log.badMan = st.badMan; log.mb = st.mb; log.turns = st.label.turns; log.geometries = st.geometries; log.textures = st.textures; log.programs = st.programs; log.hits = log.hits.filter(h => h.n > 3); const gl = m.canvas().getContext('webgl2'); log.gl = gl ? gl.getError() : -1; return log; }"""

LANGS = """async () => { const m = __map, out = []; for (const l of ['en', 'ja', 'zh-TW', 'zh-CN']) { m.setLang(l); for (let s = 0; s < m.scenes; s++) { const t = m.text.scene(s); if (!t.title || /[가-힣]/.test(t.title)) out.push(l + ' 제목 ' + (s + 1)); (m.episode.scenes[s].pins || []).forEach((p, j) => { const q = m.text.pin(s, j); if (!q.short && !q.name || /[가-힣]/.test(q.short || q.name)) out.push(l + ' 핀 ' + (s + 1) + '-' + (j + 1)); }); m.pack.scenes[s].lab.forEach(x => { if (/[가-힣]/.test(m.text.label(x) || '가')) out.push(l + ' 지명 ' + x[1]); }); (m.episode.scenes[s].arrows || []).forEach(a => { if (a.label && (!m.text.road(a.label) || /[가-힣]/.test(m.text.road(a.label)))) out.push(l + ' 길 ' + a.label); }); } } m.setLang('ko'); return [...new Set(out)]; }"""

ENGINE = """async () => { const o = {}, m = __map, wait = ms => new Promise(r => setTimeout(r, ms)), shot = () => { m.update(40, { force: true }); const c = document.createElement('canvas'); c.width = 96; c.height = 60; const x = c.getContext('2d'); x.drawImage(m.canvas(), 0, 0, 96, 60); return [...x.getImageData(0, 0, 96, 60).data]; }, diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
 /* 훅 */ const got = [], off = m.on('onSceneChange', e => got.push(['scene', e.scene, e.no, e.year, e.title, e.from])), all = []; m.on('*', e => all.push(e.type)); m.on('onSceneChange', () => { throw new Error('일부러 던진 오류'); }); __go(1); off(); __go(2); o.sceneHook = got.length === 1 && got[0][1] === 1 && got[0][3] != null && !!got[0][4]; o.star = all.length === 2;
 let pin = null; m.on('onPinClick', e => pin = e); __seek(60); document.querySelector('.wm-dot').click(); o.pinHook = !!pin && !!pin.id && pin.pin.ll.length === 2 && Number.isFinite(pin.pan) && Number.isFinite(pin.distance); document.getElementById('pin').close();
 const A = m.anchorRegistry; let ticks = 0; const a = A.register({ id: 'test', ll: [30, 38], h: .2, kind: 'custom', update: () => ticks++ }); m.update(60, { force: true }); o.anchor = A.get('test') === a && Number.isFinite(a.x) && ticks > 0 && Math.abs(a.world.length() - 100) < 3 && A.list('pin').length > 0; const M = A.matrixAt([30, 38], 90, 1).elements, up = [M[4], M[5], M[6]], p = a.world.clone().normalize(); o.upright = Math.abs(up[0] * p.x + up[1] * p.y + up[2] * p.z - 1) < 1e-4; __go(0); o.anchorKept = A.get('test') === a; a.remove(); o.anchorGone = A.get('test') === null;
 let n = 0, gone = false; const g0 = m.stats().geometries, un = m.plug({ id: 'probe', attach(c) { const q = new c.THREE.Mesh(new c.THREE.BoxGeometry(2, 2, 2), new c.THREE.MeshBasicMaterial()); q.applyMatrix4(c.map.anchorRegistry.matrixAt([28, 39], 0, 1)); c.scene.add(q); return { update(f) { n++; o.frame = ['t', 'dt', 'u', 'year', 'calm', 'quality'].every(k => k in f); }, dispose() { c.scene.remove(q); q.geometry.dispose(); q.material.dispose(); gone = true; } }; } }); m.update(50, { force: true }); un(); o.plug = n > 0 && gone && m.stats().geometries === g0;
 /* 끊김: 멈춘 채로 되살아나 다시 그리는가 */ __go(1); await wait(600); const before = shot(), x = m.canvas().getContext('webgl2').getExtension('WEBGL_lose_context'); x.loseContext(); await wait(300); o.lost = m.stats().lost; x.restoreContext(); await wait(900); o.restored = !m.stats().lost && m.stats().recovered === 1; o.redrawDiff = +diff(before, shot()).toFixed(3); o.notBlack = diff(before, before.map(() => 0)) > 70;
 /* 돌아오지 않으면 그림판을 새로 */ m.canvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); await wait(5200); o.rebuilt = m.stats().rebuilt === 1 && !m.stats().lost; o.rebuiltDiff = +diff(before, shot()).toFixed(3);
 /* 한 바퀴마다 그래픽 자원 */ const loop = () => { for (let s = 0; s < m.scenes; s++) { __go(s); for (const p of [10, 50, 90]) m.update(p, { force: true }); } const s = m.stats(); return [s.geometries, s.textures, s.programs]; }; loop(); const r1 = loop(); for (let i = 0; i < 4; i++) loop(); const r2 = loop(); o.loops = [r1, r2]; o.noLeak = r1.join() === r2.join();
 /* 열고 닫기 */ const { createMap } = await import('/assets/usan-world/webgl-map-core.js?v=3'), heap = async () => { gc(); await wait(150); gc(); return performance.memory.usedJSHeapSize / 1048576; }, box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:240px'; document.body.append(box); const H = []; for (let i = 0; i < 5; i++) { const q = await createMap(box, { key: 'alexander', mobile: true }); q.update(50, { force: true }); q.dispose(); await wait(60); H.push(+(await heap()).toFixed(1)); } box.remove(); o.heap = H; o.heapFlat = H[4] - H[1] < Math.max(4, H[1] * .05); o.left = document.querySelectorAll('.wm-root').length; return o; }"""


def moment(k, f=.6):
    for a, b in zip(k, k[1:]):
        if b[1] >= f and b[1] > a[1]: return round(a[0] + (b[0] - a[0]) * (f - a[1]) / (b[1] - a[1]), 1)
    return k[-1][0]


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_address[1]}/assets/usan-world/webgl-maps/index.html?'


async def run(o):
    from playwright.async_api import async_playwright
    base, out, bad = serve(), {}, 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS, **({'executable_path': o.chrome} if o.chrome else {}))
        async def page(view, q):
            w, h, d, m = VIEW[view]; c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d, is_mobile=m, has_touch=m); g = await c.new_page(); err = []
            g.on('pageerror', lambda e: err.append('오류 ' + str(e)[:200])); g.on('console', lambda e: err.append(e.type + ' ' + e.text[:200]) if e.type == 'error' else None); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            await g.goto(base + q); await g.wait_for_function('window.__READY', timeout=120000); return c, g, err
        if o.engine:
            c, g, err = await page('pc', 'map=alexander&scene=1&t=40&dpr=1&keep=1'); r = await g.evaluate(ENGINE); err = [e for e in err if 'CONTEXT_LOST' not in e]; ok = not err and all(v is True for k, v in r.items() if isinstance(v, bool)) and r['redrawDiff'] < 1 and r['rebuiltDiff'] < 1 and r['left'] == 1
            print('🟢' if ok else '🔴', 'engine', json.dumps(r, ensure_ascii=False), err); bad += not ok; out['engine'] = r; await c.close()
        for key in o.works:
            if o.capture:
                from PIL import Image
                s, n = STILLS[key]; r = next(r for r in json.loads((ROOT / f'assets/usan-world/webgl-maps/{key}.json').read_text('utf-8'))['scenes'][s - 1]['routes'] if r['i'] == n); t = moment(r['k']); (ROOT / 'docs/webgl-maps').mkdir(parents=True, exist_ok=True)
                for view in VIEW:
                    c, g, err = await page(view, f'map={key}&scene={s}&t={t}&dpr={1.5 if view == "mobile" else 1}'); await g.wait_for_timeout(1500); await g.wait_for_function("__map.labels.items.every(i => +getComputedStyle(i.el).opacity === (i.on ? 1 : 0)) && [...document.querySelectorAll('.wm-dot')].every(b => getComputedStyle(b).opacity === b.style.opacity)", timeout=60000); im = Image.open(io.BytesIO(await g.screenshot())).convert('RGB'); im.save(ROOT / f'docs/webgl-maps/{key}-{view}.webp', 'WEBP', quality=80, method=6); print('캡처', key, view, im.size, err); bad += bool(err); await c.close()
                continue
            for view in VIEW:
                c, g, err = await page(view, f'map={key}&dpr=1&t=0'); r = await g.evaluate(WALK); r['lang'] = await g.evaluate(LANGS) if view == 'pc' else []
                v = [n for n, x in {'오류': err, '길 4개 초과': r['active'] > 4, '이름표 급점프': r['step'] > 25.01, '떨림': max(r['jitter'], r['flip']) > .5, '땅 위의 배': r['badShip'], '바다 위의 병사': r['badMan'], '삼각형': r['tris'] > 3e6, 'GL 오류': r['gl'], '겹침': r['hits'], '번역': r['lang'], '그 밖': r['notes']}.items() if x]
                print('🔴' if v else '🟢', key, view, f"삼각형 {r['tris']:,} · 호출 {r['calls']} · 그래픽 메모리 {r['mb']}MB · 또렷한 길 최대 {r['active']} · 글 한 장 이동 최대 {r['step']:.1f}px · 떨림 {max(r['jitter'], r['flip']):.2f}px · 방향 바꿈 {r['turns']}", ' '.join(v), err[:3], r['hits'][:6], r['lang'][:8], r['notes'][:4]); bad += bool(v); out[f'{key}/{view}'] = {**r, 'err': err}; await c.close()
        await b.close()
    if o.json: Path(o.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    return 1 if bad else 0


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('works', nargs='*'); a.add_argument('--engine', action='store_true'); a.add_argument('--capture', action='store_true'); a.add_argument('--json'); a.add_argument('--chrome', default=''); sys.exit(asyncio.run(run(a.parse_args())))
