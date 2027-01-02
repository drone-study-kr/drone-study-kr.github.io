#!/usr/bin/env python3
"""WebGL 지도(assets/usan-world/webgl-maps/)의 검사기.

  python3 scripts/webgl_maps_qa.py <편> [<편> …]            모든 장면을 처음부터 끝까지 초당 30장으로 걸어 보고, 장면마다 세 번 실제로 그린다
  python3 scripts/webgl_maps_qa.py --engine [<편> …]       복구(WebGL 끊김), 누수, 훅을 본다(편을 적지 않으면 알렉산드로스)
  python3 scripts/webgl_maps_qa.py --coast <편> …          해안선 한 줄(M06): 화면에 실제로 긋는 국경이 바다로 나가거나 해안과 나란히 달리지 않는가. 바닷길이 땅을 밟는 몫도 적는다
  python3 scripts/webgl_maps_qa.py --layout <편> …         세 화면 × 5개국어 × 모든 장면의 제목과 모든 자막, 핀 창, 메뉴: 가로 넘침 0 · 잘림 0 · 글자와 단추 겹침 0. 휴대폰 화면에서는 창의 뒤로 가기(S23)도
  python3 scripts/webgl_maps_qa.py --capture <편>          docs/webgl-maps/<편>-mobile.webp · -pc.webp 를 찍는다
  python3 scripts/webgl_maps_qa.py --json 파일 …           잰 값을 적어 둔다

보는 것: 오류 0 · 4xx 0 · 동시에 또렷한 길 4개 이하 · 이름표 한 장에 25px 이하 · 멈춘 카메라에서 떨림 0.5px 이하 · 땅 위의 배 0 · 바다 위의 병사 0 · 삼각형 150만 · 호출 1,500 · 텍스처 140 이하(F07) · 세 바퀴를 돌아도 그래픽 자원이 늘지 않음(F09) · 이름표 겹침 0
소프트웨어 렌더러로 재므로 속도(FPS)와 발열은 재지 않는다. 그것은 실제 휴대폰에서 본다.
"""
import argparse, asyncio, io, json, math, sys, threading, functools, http.server, socketserver
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VIEW = {'pc': (1440, 900, 1, False), 'mobile': (390, 844, 2, True), 'wide': (844, 390, 2, True)}
SHOT = ('pc', 'mobile')
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--js-flags=--expose-gc', '--enable-precise-memory-info', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run']
# 캡처할 [장면, 길]. 그 길의 60%를 간 순간을 찍는다
STILLS = {'alexander': (6, 1), 'roman-empire': (2, 0), 'mongol-empire': (5, 2), 'crusades': (4, 1), 'exploration': (3, 0), 'history': (9, 1), 'ww1': (5, 0), 'ww2': (5, 0), 'world-civ': (7, 2), 'bible': (8, 1), 'money-power': (4, 0)}

WALK = """async () => { const m = __map, log = { cpu: 0, n: 0, hits: [], step: 0, jitter: 0, flip: 0, cam: 0, active: 0, missing: 0, tris: 0, calls: 0, hidden: 0, notes: [] };
 for (let s = 0; s < m.scenes; s++) { __go(s); const D = m.pack.scenes[s].dur, n = Math.round(D * 30), hist = new Map(); let prevA = null;
  for (let f = 0; f <= n; f++) { const c0 = performance.now(); m.update(f / n * 100, { dt: 1 / 30, playing: true, dry: true, force: true }); log.cpu += performance.now() - c0; log.n++; const st = m.stats(); log.active = Math.max(log.active, st.active || 0);
   const a = m.anchorRegistry.list('pin').concat(m.anchorRegistry.list('label')).filter(a => a.visible), c = new Map(a.map(a => [a.id, [a.x, a.y]])); let mv = 0; if (prevA) for (const [k, p] of c) { const q = prevA.get(k); if (q) mv = Math.max(mv, Math.hypot(p[0] - q[0], p[1] - q[1])); } prevA = c; log.cam = Math.max(log.cam, mv);
   for (const it of m.labels.items) { if (!it.on) { hist.delete(it); continue; } const h = hist.get(it) || []; h.push([it.x, it.y, mv, it.dir, it.ax, it.ay]); if (h.length > 14) h.shift(); hist.set(it, h); const k = h.length; if (k > 1) { const d = Math.hypot(h[k-1][0] - h[k-2][0], h[k-1][1] - h[k-2][1]); log.step = Math.max(log.step, d); if (k > 13 && h.every(q => q[2] < .02 && q[3] === it.dir)) log.jitter = Math.max(log.jitter, d); }
     if (k > 2) { const a = [h[k-1][0]-h[k-2][0], h[k-1][1]-h[k-2][1]], b = [h[k-2][0]-h[k-3][0], h[k-2][1]-h[k-3][1]]; const c = [h[k-1][4]-h[k-2][4], h[k-1][5]-h[k-2][5]], e = [h[k-2][4]-h[k-3][4], h[k-2][5]-h[k-3][5]]; /* 자리(핀)는 한쪽으로 가는데 글만 되돌아오면 떨림이다 */ if (a[0]*b[0] + a[1]*b[1] < 0 && c[0]*e[0] + c[1]*e[1] >= 0 && h[k-1][3] === h[k-3][3]) log.flip = Math.max(log.flip, Math.min(Math.hypot(...a), Math.hypot(...b))); } }
   if (f % 10 === 0) { const R = m.labels.items.filter(i => i.on && i.ok && i.was === 1).map(i => [i.x, i.y, i.x + i.w, i.y + i.h, i.el.textContent]); for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) { const a = R[i], b = R[j], ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (ox > 3 && oy > 3) { const id = (s + 1) + ':' + a[4] + '×' + b[4]; const q = log.hits.find(h => h.id === id); if (q) q.n++; else log.hits.push({ id, n: 1, t: +(f / n * 100).toFixed(1) }); } } } }
  for (const p of [12, 50, 88]) { m.update(p, { force: true }); const st = m.stats(); log.tris = Math.max(log.tris, st.tris); log.calls = Math.max(log.calls, st.calls); }
  if (!document.getElementById('ttl').textContent) log.notes.push('제목 없음 ' + (s + 1)); await new Promise(r => setTimeout(r, 0)); }
 const lap = () => { for (let s = 0; s < m.scenes; s++) { __go(s); m.update(50, { force: true }); } const q = m.stats(); return [q.geometries, q.textures, q.programs].join(); }; const one = lap(); lap(); log.loops = [one, lap()];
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
 /* 열고 닫기 */ const { createMap } = await import('/assets/usan-world/webgl-map-core.js?v=4'), heap = async () => { gc(); await wait(150); gc(); return performance.memory.usedJSHeapSize / 1048576; }, box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:240px'; document.body.append(box); const H = []; for (let i = 0; i < 5; i++) { const q = await createMap(box, { key: 'alexander', mobile: true }); q.update(50, { force: true }); q.dispose(); await wait(60); H.push(+(await heap()).toFixed(1)); } box.remove(); o.heap = H; o.heapFlat = H[4] - H[1] < Math.max(4, H[1] * .05); o.left = document.querySelectorAll('.wm-root').length; return o; }"""


# 화면에 실제로 긋는 국경 조각 [경도, 위도, 경도, 위도, 옆에 다른 영토가 있는가]. 셰이더가 버리는 조각(번호 0 = 바다 쪽, 이어지지 않는 곳)은 뺀다
BORDER = """async () => { const m = __map, out = []; let mesh = null; const un = m.plug({ id: 'coast-probe', attach(c) { c.scene.traverse(o => { if (o.material && o.material.defines && o.material.defines.BORDER) mesh = o; }); return {}; } }); un(); const seen = new Set();
 for (let s = 0; s < m.scenes; s++) { __go(s); const g = mesh.geometry, A = g.attributes.p0.data.array; for (let i = 0; i < g.instanceCount; i++) { const a = (i + 1) * 4, b = a + 4; if (A[a + 3] !== A[b + 3] || A[a + 3] <= 0 || !A[a + 2]) continue; const k = [A[a], A[a + 1], A[b], A[b + 1]].map(v => +v.toFixed(3)), id = k.join(); if (!seen.has(id)) { seen.add(id); out.push(k.concat(A[a + 2] % 256 > 0 ? 1 : 0)); } } } return out; }"""

LAYOUT = """async () => { const m = __map, out = [], W = innerWidth, H = innerHeight, LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], $ = i => document.getElementById(i); let n = 0; __play(false); const say = (k, t) => { const q = out.find(o => o.k === k); if (q) q.n++; else out.push({ k, n: 1, t }); };
 const box = () => { const o = []; for (const e of [...[...$('top').children].map(e => e.id === 'note' ? e.firstElementChild || e : e), ...$('right').children, $('cap'), ...$('ctl').children, $('line'), $('wm')]) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && (e.id !== 'cap' || e.textContent)) o.push([e.id || e.tagName, r]); } return o; };
 const look = t => { n++; const d = document.documentElement; if (Math.max(d.scrollWidth, document.body.scrollWidth) > W) say('가로 넘침', t); const B = box(); for (const [id, r] of B) { if (r.left < -.5 || r.right > W + .5) say('가로 잘림 ' + id, t); if (r.top < -.5 || r.bottom > H + .5) say('세로 잘림 ' + id, t); } for (const id of ['year', 'ttl', 'cap', 'note', 'work']) { const e = id === 'note' ? $(id).firstElementChild || $(id) : $(id); if (e.textContent && e.scrollWidth > e.clientWidth + 1) say('글 넘침 ' + id, t); } for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i][1], b = B[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) say('겹침 ' + B[j][0] + '×' + B[i][0], t); } };
 const win = (d, t) => { n++; const r = d.getBoundingClientRect(); if (r.left < -.5 || r.right > W + .5 || r.top < -.5 || r.bottom > H + .5) say('창이 화면 밖 ' + d.id, t); if (d.scrollWidth > d.clientWidth + 1) say('창 가로 넘침 ' + d.id, t); for (const e of d.querySelectorAll('h2,p,small,button')) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) say('창 글 잘림 ' + d.id, t); };
 const cues = (m.episode.audio.cues || {}).ko;
 for (let l = 0; l < 5; l++) { document.querySelectorAll('#langs button')[l].click(); for (let s = 0; s < m.scenes; s++) { __go(s); const at = LG[l] + ' ' + (s + 1); const T = cues && cues[s] ? cues[s].map(c => c[2 + l] || c[2]) : ((m.episode.reveal.scenes[s] || {}).steps || []).map(x => x[2][l]); for (const x of [''].concat(T)) { $('cap').textContent = x; look(at + ' ' + String(x).slice(0, 24)); }
   (m.episode.scenes[s].pins || []).forEach((p, j) => { const q = m.text.pin(s, j), d = $('pin'); d.querySelector('small').textContent = [q.yearTxt || q.year, q.place].filter(Boolean).join(' · '); d.querySelector('h2').textContent = q.name; d.querySelector('p').textContent = q.exam || q.lede || ''; d.showModal(); win(d, at + ' 핀 ' + (j + 1)); d.close(); }); }
  $('menu').showModal(); win($('menu'), LG[l] + ' 메뉴'); $('menu').close(); } document.querySelectorAll('#langs button')[0].click(); return { n, out }; }"""


def coast(key, seg):
    """(바다로 나간 국경 km, 해안 1.5~5km 안쪽을 나란히 달리는 국경 km, 그은 국경 km, [[장면, 길, 땅을 밟는 몫 %, 배를 그리는가]…])"""
    import build_webgl_maps as B
    ep = json.loads((ROOT / f'episodes/{key}/episode.json').read_text('utf-8')); land = B.Land(ep); K = 111.2; cell = {}
    for poly in B.decode(ep['geo']['land'], ep['geo'].get('scale', .01)):
        for ring in poly:
            for a, b in zip(ring, ring[1:] + ring[:1]):
                if abs(a[0]) > 179.9 and abs(b[0]) > 179.9: continue
                for x in range(math.floor(min(a[0], b[0]) * 2) - 0, math.floor(max(a[0], b[0]) * 2) + 1):
                    for y in range(math.floor(min(a[1], b[1]) * 2), math.floor(max(a[1], b[1]) * 2) + 1): cell.setdefault((x, y), []).append((a, b))
    def near(p, d):                                         # p 에서 가장 가까운 해안까지의 거리 km 와, 그 해안이 d(방향)와 20° 안으로 나란한가
        c = math.cos(math.radians(p[1])); best, par = 99, False; X, Y = math.floor(p[0] * 2), math.floor(p[1] * 2)
        for x in range(X - 1, X + 2):
            for y in range(Y - 1, Y + 2):
                for a, b in cell.get((x, y), ()):
                    ux, uy = (b[0] - a[0]) * c, b[1] - a[1]; l = math.hypot(ux, uy) or 1e-9; wx, wy = (p[0] - a[0]) * c, p[1] - a[1]; f = max(0, min(1, (wx * ux + wy * uy) / l / l)); q = math.hypot(wx - ux * f, wy - uy * f) * K
                    if q < best: best, par = q, abs(ux * d[0] + uy * d[1]) / l > .94
        return best, par
    sea = par = tot = 0.
    for x0, y0, x1, y1, two in seg:
        if abs(x1 - x0) > 180: continue
        c = math.cos(math.radians((y0 + y1) / 2)); dx, dy = (x1 - x0) * c, y1 - y0; l = math.hypot(dx, dy); n = max(1, int(l * K / 4))
        if l < 1e-6: continue
        for i in range(n):
            f = (i + .5) / n; p = (x0 + (x1 - x0) * f, y0 + (y1 - y0) * f); km = l * K / n; tot += km
            if two: continue                                # 두 영토가 함께 쓰는 진짜 국경. 한도와 셈은 usan_qa.py 의 M06 과 같다
            q, same = near(p, (dx / l, dy / l)); inside = land.at(*p)
            if not inside and q > 1.5: sea += km
            elif inside and same and 1.5 < q < 5: par += km
    road = []
    for i, s in enumerate(json.loads((ROOT / f'assets/usan-world/webgl-maps/{key}.json').read_text('utf-8'))['scenes'], 1):
        for r in s['routes']:
            if r['sea'] > .6 or r['u'][1] and not r['u'][0]:
                L, _ = B.even(r['ll'], 400); bad = sum(land.at(*p) for p in L) / 4; road.append([i, r['i'], round(bad, 1), bool(r['u'][1])])
    return sea, par, tot, road


async def back(g, key):
    """S23. 메뉴와 핀 창을 손가락으로 열고 뒤로 가기 · × 로 닫는다. 다른 지도를 고른 뒤에는 뒤로 가기 한 번에 앞 페이지로 간다"""
    bad = []; url = g.url; on = lambda i: g.evaluate(f"document.getElementById('{i}').open"); deep = lambda: g.evaluate('(history.state && history.state.usnDepth) || 0')
    for name, opener, shut in (('menu', '#more', None), ('pin', '.wm-dot', '#pin .x')):
        if name == 'pin':                                   # 맨 위에 있어 손가락이 닿는 핀이 나오는 첫 장면
            for n in range(await g.evaluate('__map.scenes')):
                await g.evaluate(f'__go({n}); __seek(95)'); await g.wait_for_timeout(700)
                opener = (await g.evaluate_handle("[...document.querySelectorAll('.wm-dot')].find(b => { const r = b.getBoundingClientRect(); return b.style.opacity === '1' && b.contains(document.elementFromPoint(r.left + 22, r.top + 22)); })")).as_element()
                if opener: break
        if not opener: bad.append({'k': 'S23 누를 핀이 없음', 'n': 1, 't': name}); continue
        tap = (lambda: g.tap(opener)) if isinstance(opener, str) else opener.tap
        await tap(); await g.wait_for_timeout(500)
        if not await on(name) or await deep() != 1: bad.append({'k': 'S23 창을 열어도 방문 기록이 쌓이지 않음', 'n': 1, 't': name})
        await g.go_back(); await g.wait_for_timeout(1000)
        if await on(name) or g.url != url: bad.append({'k': 'S23 뒤로 가기로 그 창만 닫히지 않음', 'n': 1, 't': name})
        await tap(); await g.wait_for_timeout(500); await (g.tap(shut) if shut else g.keyboard.press('Escape')); await g.wait_for_timeout(1000)
        if await on(name) or await deep(): bad.append({'k': 'S23 닫은 뒤 쌓인 칸이 남음', 'n': 1, 't': name})
    await g.tap('#more'); await g.wait_for_timeout(500); await g.evaluate("document.querySelector('#works button[aria-current=false]').click()"); await g.wait_for_url(lambda u: 'map=' + key not in u, timeout=20000); await g.wait_for_function('window.__READY', timeout=120000); await g.go_back(); await g.wait_for_timeout(500)
    if 'map=' in g.url: bad.append({'k': 'S23 다른 지도로 옮긴 뒤 뒤로 가기에 지난 지도가 남음', 'n': 1, 't': g.url[-40:]})
    return bad


async def safe_back(g, key):
    try: return await back(g, key)
    except Exception as e: return [{'k': 'S23 시험이 도중에 멈춤(뒤로 가기로 쪽을 떠났거나 누를 수 없음)', 'n': 1, 't': str(e).split('\n')[0][:120]}]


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
        for key in (o.works or ['alexander']) if o.engine else []:
            c, g, err = await page('pc', f'map={key}&scene=1&t=40&dpr=1&keep=1'); r = await g.evaluate(ENGINE); err = [e for e in err if 'CONTEXT_LOST' not in e]; ok = not err and all(v is True for k, v in r.items() if isinstance(v, bool)) and r['redrawDiff'] < 1 and r['rebuiltDiff'] < 1 and r['left'] == 1
            print('🟢' if ok else '🔴', 'engine', key, json.dumps(r, ensure_ascii=False), err); bad += not ok; out[f'{key}/engine'] = r; await c.close()
        for key in [] if o.engine else o.works:
            if o.coast:
                c, g, err = await page('pc', f'map={key}&dpr=1&t=0'); sea, par, tot, road = coast(key, await g.evaluate(BORDER)); await c.close(); v = bool(err) or sea > 20; worst = [x for x in road if x[2] > 0]
                print('🔴' if v else '🟡' if par > 300 else '🟢', key, f'해안선: 그은 국경 {tot:,.0f}km · 바다로 나감 {sea:.1f}km(한도 20) · 해안과 나란히 {par:.0f}km(300부터 🟡) · 바닷길 {len(road)}개 가운데 땅을 밟는 것 {len(worst)}개', ' '.join(f'{a}장면 {b}번 {x}%' + ('' if d else '(배 없음)') for a, b, x, d in worst), err[:3], flush=True); bad += v; out[f'{key}/coast'] = dict(sea=sea, parallel=par, total=tot, road=road, err=err); continue
            if o.layout:
                for view in VIEW:
                    c, g, err = await page(view, f'map={key}&dpr=1&t=0'); r = await g.evaluate(LAYOUT); r['out'] += await safe_back(g, key) if view == 'mobile' else []; await c.close(); v = bool(r['out'] or err); print('🔴' if v else '🟢', key, view, f"화면 상태 {r['n']:,}개", r['out'][:8], err[:3], flush=True); bad += v; out[f'{key}/{view}/layout'] = {**r, 'err': err}
                continue
            if o.capture:
                from PIL import Image
                s, n = STILLS[key]; r = next(r for r in json.loads((ROOT / f'assets/usan-world/webgl-maps/{key}.json').read_text('utf-8'))['scenes'][s - 1]['routes'] if r['i'] == n); t = moment(r['k']); (ROOT / 'docs/webgl-maps').mkdir(parents=True, exist_ok=True)
                for view in SHOT:
                    c, g, err = await page(view, f'map={key}&scene={s}&t={t}&dpr={1.5 if view == "mobile" else 1}'); await g.wait_for_timeout(1500); await g.wait_for_function("__map.labels.items.every(i => +getComputedStyle(i.el).opacity === (i.on ? 1 : 0)) && [...document.querySelectorAll('.wm-dot')].every(b => getComputedStyle(b).opacity === b.style.opacity)", timeout=60000); im = Image.open(io.BytesIO(await g.screenshot())).convert('RGB'); im.save(ROOT / f'docs/webgl-maps/{key}-{view}.webp', 'WEBP', quality=80, method=6); print('캡처', key, view, im.size, err); bad += bool(err); await c.close()
                continue
            for view in VIEW:
                c, g, err = await page(view, f'map={key}&dpr=1&t=0'); r = await g.evaluate(WALK); r['lang'] = await g.evaluate(LANGS) if view == 'pc' else []
                v = [n for n, x in {'오류': err, '길 4개 초과': r['active'] > 4, '이름표 급점프': r['step'] > 25.01, '떨림': max(r['jitter'], r['flip']) > .5, '땅 위의 배': r['badShip'], '바다 위의 병사': r['badMan'], '그래픽 부하': r['tris'] > 1.5e6 or r['calls'] > 1500 or r['textures'] > 140, 'GL 오류': r['gl'], '자원 누수': r['loops'][0] != r['loops'][1], '겹침': r['hits'], '번역': r['lang'], '그 밖': r['notes']}.items() if x]
                print('🔴' if v else '🟢', key, view, f"삼각형 {r['tris']:,} · 호출 {r['calls']} · 그래픽 메모리 {r['mb']}MB · 또렷한 길 최대 {r['active']} · 글 한 장 이동 최대 {r['step']:.1f}px · 떨림 {max(r['jitter'], r['flip']):.2f}px · 방향 바꿈 {r['turns']} · 셈 {r['cpu'] / r['n']:.2f}ms/장", ' '.join(v), err[:3], r['hits'][:6], r['lang'][:8], r['notes'][:4]); bad += bool(v); out[f'{key}/{view}'] = {**r, 'err': err}; await c.close()
        await b.close()
    if o.json: Path(o.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    return 1 if bad else 0


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('works', nargs='*'); a.add_argument('--engine', action='store_true'); a.add_argument('--capture', action='store_true'); a.add_argument('--coast', action='store_true'); a.add_argument('--layout', action='store_true'); a.add_argument('--json'); a.add_argument('--chrome', default=''); sys.exit(asyncio.run(run(a.parse_args())))
