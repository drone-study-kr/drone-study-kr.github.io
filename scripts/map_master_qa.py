#!/usr/bin/env python3
"""지도 마스터 엔진(assets/usan-world/webgl-map-core.js v2)의 검사기. 편마다 따로 고치지 않고 엔진 한 곳에서 정한 것이 모든 편에 그대로 걸리는지 본다.

  python3 scripts/map_master_qa.py [<편> …]      기본은 한니발 · 나폴레옹 · 바이킹 · 오스만 · 페르시아 전쟁. 기존 11편의 이름도 쓸 수 있다
  python3 scripts/map_master_qa.py --selftest    일부러 어긴 예가 걸리는지 본다
  python3 scripts/map_master_qa.py --light       시간대 프리셋 9종과 보조광 · 환경광 · 그림자의 실제 밝기만 잰다
  --json 파일    잰 값을 적어 둔다

  이름표 안전 여백  모든 장면을 초당 10장으로 걸어, 켜진 이름표와 병사 · 배 · 유적의 상자가 2px 넘게 0.34초(사라지는 시간) 넘게 겹친 것 0건
  대열을 꿰뚫는 선  길을 켠 그림과 끈 그림을 견주어, 이동체가 선 자리 안에 그려진 길의 화소 0
  위아래 잘림      네 화면 × 5개국어 × 모든 장면의 모든 자막: 화면 밖 0 · 글끼리와 단추 겹침 0 · 글 뒤를 지나는 해안선과 길은 본디 진하기의 20% 아래
                   지금 이야기하는 핀은 제목과 자막 사이에 있다
  빛              주인공 +25~35% · 환경광 +10~15% · 그림자 +15~20%(선형 밝기, 켠 그림 ÷ 끈 그림) · 땅의 밝기와 빛깔이 v1(어두운 단색)보다 넓다
  한 곳           편의 자료에 빛 · 이름표 · 길의 값을 따로 적은 것 0건, 로딩 화면은 main 과 같다
소프트웨어 렌더러로 재므로 속도와 발열은 재지 않는다. 실제 휴대폰에서 본다.
"""
import argparse, asyncio, json, re, subprocess, sys
from pathlib import Path
import webgl_maps_qa as Q

ROOT, H10 = Q.ROOT, ['hannibal', 'napoleon', 'vikings', 'ottoman', 'persian-wars']
VIEW = {'mobile': (390, 844, True), 'land': (844, 390, True), 'small': (740, 360, True), 'pc': (1440, 900, False)}
W = ROOT / 'assets/usan-world'

# 이름표와 이동체: 겹친 채 0.34초를 넘긴 것. 지금 핀의 이름이 보인 시간의 몫도 센다
LABEL = """async () => { const m = __map, bad = [], FPS = 10; let seen = 0, on = 0, out = 0, body = 0; for (let s = 0; s < m.scenes; s++) { __go(s); const D = m.pack.scenes[s].dur, n = Math.round(D * FPS), run = new Map(), P = m.pack.scenes[s].pins;
 for (let f = 0; f <= n; f++) { const t = f / n * 100; m.update(t, { dt: 1 / FPS, playing: true, dry: true, force: true }); const B = m.bodies(), [T, Z] = m.insets, H = m.root.clientHeight, Wd = m.root.clientWidth; body = Math.max(body, B.length);
  for (const it of m.labels.items) { if (!it.on) { run.delete(it); continue; } const x0 = it.x, y0 = it.y, x1 = it.x + it.w, y1 = it.y + it.h; let o = 0; for (const b of B) { const a = Math.min(x1, b[2]) - Math.max(x0, b[0]), c = Math.min(y1, b[3]) - Math.max(y0, b[1]); if (a > 2 && c > 2) o = Math.max(o, Math.min(a, c)); } const r = o ? (run.get(it) || 0) + 1 : 0; run.set(it, r); if (r / FPS > .34) { const k = (s + 1) + ' ' + it.el.textContent; const q = bad.find(q => q[0] === k); if (q) { q[1] = Math.max(q[1], r / FPS); q[2] = Math.max(q[2], o); } else bad.push([k, r / FPS, o, +t.toFixed(1)]); }
   if (it.was === 1 && (x0 < 0 || y0 < 0 || x1 > Wd || y1 > H)) out++; }
  const now = m.labels.items.filter(i => i.dot); let last = -1; P.forEach((p, k) => { if (t >= p[1] + 1.2) last = k; }); if (last >= 0 && now[last]) { const a = m.anchorRegistry.list('pin')[last]; if (a && a.visible && a.x > 20 && a.x < Wd - 20 && a.y > T && a.y < H - Z) { seen++; if (now[last].on) on++; } } }
 await new Promise(r => setTimeout(r, 0)); } return { bad, out, shown: seen ? on / seen : 1, seen, body, turns: m.stats().label.turns }; }"""

# 길을 켠 그림과 끈 그림의 차이를 이동체의 상자 안에서 센다. 이동체는 잠시 숨긴다(뒤에 가린 선도 찾으려고)
LINE = """async () => { const m = __map, out = { pierce: 0, at: [], lines: 0, groups: 0 }; let ctx; const end = m.plug({ id: 'qa-line', attach(c) { ctx = c; } }); end(); const route = [], unit = []; ctx.scene.traverse(o => { const d = o.material && o.material.defines; if (d && d.ROUTE) route.push(o); });
 const gl = m.canvas().getContext('webgl2'), shot = () => { ctx.renderer.render(ctx.scene, ctx.camera); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return [a, w, h]; };
 for (let s = 0; s < m.scenes; s++) { __go(s); const R = m.pack.scenes[s].routes, T = [...new Set(R.flatMap(r => { const a = r.k[0][0], b = r.k[r.k.length - 1][0]; return [a + (b - a) * .55, a + (b - a) * .9]; }).map(t => Math.round(Math.min(99, t))))].slice(0, 5);
  for (const t of T) { for (let i = 0; i < 6; i++) m.update(t, { dt: .1, dry: true, force: true }); m._u.uVeil.value = 1; m.update(t, { dt: .05, force: true }); m._u.uVeil.value = 1; const hid = []; ctx.scene.traverse(o => { const g = o.geometry; if (o.visible && g && g.attributes.iAn) { o.visible = false; hid.push(o); } }); route.forEach(o => o.visible = true); const [a, w, h] = shot(); route.forEach(o => o.visible = false); const [b] = shot(); route.forEach(o => o.visible = true); hid.forEach(o => o.visible = true);
   const k = w / m.root.clientWidth; let all = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) all++; out.lines += all;
   for (const q of m.bodies()) { const L = q[2] - q[0], U = q[3] - q[1]; if (q.site || L > 90) continue; out.groups++; let c = 0; for (let y = Math.ceil(q[1] + U * .15); y < q[3] - U * .1; y++) for (let x = Math.ceil(q[0] + L * .15); x < q[2] - L * .15; x++) { const i = ((h - 1 - Math.round(y * k)) * w + Math.round(x * k)) * 4; if (i >= 0 && i < a.length && x >= 0 && x * k < w && Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) c++; } if (c) { out.pierce += c; if (out.at.length < 6) out.at.push([s + 1, t, c, q.map(Math.round)]); } } } await new Promise(r => setTimeout(r, 0)); } return out; }"""

# 제목 · 자막 · 막대: 화면 밖과 겹침. 자막은 그 편의 모든 글을 하나씩 넣어 본다
TEXT = """async langs => { const m = __map, bad = [], $ = i => document.getElementById(i), W = innerWidth, H = innerHeight, box = e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, cross = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1, all = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; let n = 0, lines = 0;
 const btn = [...document.querySelectorAll('#langs button')]; for (const l of langs) { document.querySelectorAll('#langs button')[all.indexOf(l)].click(); for (let s = 0; s < m.scenes; s++) { __go(s); const St = m.episode.reveal.scenes[s].steps, top = ['work', 'year', 'ttl', 'note'].map(i => [i, box($(i))]).filter(q => q[1][3] > q[1][1]), right = (r => [r.left, r.top, r.right, r.bottom])($('more').getBoundingClientRect()), wm = (r => [r.left, r.top, r.right, r.bottom])($('wm').getBoundingClientRect()), line = $('line').getBoundingClientRect(), [T, Z] = m.insets;
  for (const [i, b] of top) { n++; if (b[0] < 0 || b[1] < 0 || b[2] > W || b[3] > H) bad.push([l, s + 1, i, '화면 밖']); if (cross(b, right)) bad.push([l, s + 1, i, '단추와 겹침']); if (b[3] > T + 1) bad.push([l, s + 1, i, '안전 높이를 넘음']); } for (let i = 0; i < top.length; i++) for (let j = 0; j < i; j++) { const a = top[i][1], b = top[j][1]; /* 줄 사이의 겹친 여백은 빼고 글자의 몸통만 */ if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 5) bad.push([l, s + 1, top[i][0] + '×' + top[j][0], '겹침']); }
  for (const x of St) { const e = $('cap'), was = e.textContent; e.textContent = x[2][all.indexOf(l)]; const b = box(e); n++; lines = Math.max(lines, Math.round((b[3] - b[1]) / parseFloat(getComputedStyle(e).lineHeight))); if (b[0] < 3 || b[2] > W - 3 || b[1] < 0) bad.push([l, s + 1, '자막', '잘림']); if (b[3] > line.top + 10) bad.push([l, s + 1, '자막', '막대와 겹침']); if (cross(b, wm)) bad.push([l, s + 1, '자막', '서명과 겹침']); if (top.some(q => cross(q[1], b))) bad.push([l, s + 1, '자막', '제목과 겹침']); if (b[1] < H - Z - 1) bad.push([l, s + 1, '자막', '안전 높이를 넘음']); e.textContent = was; } } } document.querySelectorAll('#langs button')[0].click(); return { n, lines, bad }; }"""

# 글 뒤의 선: 제목 · 자막의 글자 상자 안에서 선을 켠 그림과 끈 그림의 차이. 어두운 막 너머에서 글자를 가로지르지 않는가 · 핀이 제목과 자막 사이에 있는가
BEHIND = """async () => { const m = __map, o = { worst: 0, at: '', pin: 0, pinOut: [], under: [] }; let ctx; m.plug({ id: 'qa-b', attach(c) { ctx = c; } })(); const lines = []; ctx.scene.traverse(q => { if (q.material && q.material.uniforms && q.material.uniforms.uW) lines.push(q); }); const gl = m.canvas().getContext('webgl2'), shot = () => { ctx.renderer.render(ctx.scene, ctx.camera); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return [a, w, h]; };
 for (let s = 0; s < m.scenes; s++) for (const t of [35, 88]) { __go(s); __seek(t); for (let i = 0; i < 12; i++) m.update(t, { dt: .05, dry: i < 11, force: true }); m._u.uVeil.value = 1; const [a, w, h] = shot(); lines.forEach(q => q.visible = false); const [b] = shot(); lines.forEach(q => q.visible = true); const k = w / innerWidth;
  for (const id of ['year', 'ttl', 'cap']) { const e = document.getElementById(id); if (!e.textContent) continue; const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); let mx = 0; for (let y = q.top | 0; y < q.bottom; y++) for (let x = q.left | 0; x < q.right; x++) { const i = ((h - 1 - Math.round(y * k)) * w + Math.round(x * k)) * 4; if (i >= 0 && i < a.length) mx = Math.max(mx, Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); } if (mx > o.worst) { o.worst = mx; o.at = (s + 1) + '장면 ' + id; } }
  } for (let s = 0; s < m.scenes; s++) { __go(s); /* 핀이 나타나고 1.5초 뒤, 그 핀을 이야기하는 때에 제목과 자막 사이에 있는가 */ const [T, Z] = m.insets, D = m.pack.scenes[s].dur; m.pack.scenes[s].pins.forEach((p, i) => { const t = Math.min(99, p[1] + 150 / D); m.update(t, { dt: .1, dry: true, force: true }); const q = m.anchorRegistry.list('pin')[i]; o.pin++; if (q.visible && (q.y < T - 2 || q.y > innerHeight - Z + 2)) o.pinOut.push([s + 1, +t.toFixed(0), Math.round(q.x), Math.round(q.y), T, innerHeight - Z]); }); } return o; }"""

# 빛: 같은 그림을 보조광을 켜고 끄며 그려 선형 밝기의 몫을 잰다
LIGHT = """async () => { const m = __map, out = {}; let ctx; m.plug({ id: 'qa-l', attach(c) { ctx = c; } })(); const u = m._u, gl = m.canvas().getContext('webgl2'), lin = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
 const shot = () => { ctx.renderer.render(ctx.scene, ctx.camera); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }, Y = (a, i) => .2126 * lin[a[i]] + .7152 * lin[a[i + 1]] + .0722 * lin[a[i + 2]];
 const all = []; ctx.scene.traverse(o => { if (o.isMesh || o.isPoints) all.push(o); }); const land = all.find(o => o.geometry.attributes.aLL), dec = all.find(o => o.geometry.attributes.iAn && o.material.uniforms && !o.geometry.attributes.aCol), men = all.filter(o => o.geometry.attributes.aCol && o.geometry.attributes.iAn);
 const only = (f, g) => { const was = all.map(o => o.visible); all.forEach(o => { if (!f(o)) o.visible = false; }); const r = g(); all.forEach((o, i) => o.visible = was[i]); return r; }, full = u.uAst.value.clone(), set = (a, b, c, d) => u.uAst.value.set(a, b, c, d);
 const s = Math.min(3, m.scenes - 1); __go(s); let t = 50; for (let q = 20; q < 95; q += 5) { m.update(q, { dt: .03, dry: true, force: true }); if (m.stats().units >= 4) { t = q; break; } } for (let i = 0; i < 5; i++) m.update(t, { dt: .03, dry: true, force: true }); m.update(t, { force: true }); u.uVeil.value = 1; u.livOn.value.x = 0;
 const pair = (f, a, b, mask) => only(f, () => { set(...a); const A = shot(); set(...b); const B = shot(); let x = 0, y = 0, n = 0; for (let i = 0; i < A.length; i += 4) if (!mask || mask(i, A, B)) { x += Y(A, i); y += Y(B, i); n++; } return { k: y / x, n }; });
 const on = [full.x, full.y, full.z, full.w], off = [1, 1, 1, 0];
 /* 주인공: 병사와 배만 그려 바탕(검정)을 뺀 화소 */ out.hero = pair(o => men.includes(o), off, [full.x, 1, 1, full.w], (i, A, B) => Y(B, i) > .004);
 /* 환경광: 햇빛을 끄고 땅만 */ const key = u.uKey.value.clone(); u.uKey.value.set(0, 0, 0); out.amb = pair(o => o === land, off, [1, full.y, 1, 0], (i, A) => Y(A, i) > .004); u.uKey.value.copy(key);
 /* 그림자: 비탈의 그늘. 해를 낮춰 그늘진 화소만(빛을 끈 그림과 견주어 햇빛 몫이 45% 아래) */ const amb0 = only(o => o === land, () => { set(...off); u.uKey.value.set(0, 0, 0); const a = shot(); u.uKey.value.copy(key); return a; }); out.shadow = pair(o => o === land, off, [1, full.y, full.z, 0], (i, A) => { const y = Y(A, i), q = Y(amb0, i); return y > .004 && q / y > .55; });
 set(...on); u.livOn.value.x = 1;
 /* 시간대 아홉 가지: 땅과 바다의 평균 빛깔 */ out.time = {}; for (const k of m.lights) { m.light(k); m.update(t, { force: true }); u.uVeil.value = 1; const a = shot(); let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < a.length; i += 4) { r += a[i]; g += a[i + 1]; b += a[i + 2]; n++; } out.time[k] = [r / n, g / n, b / n].map(v => +v.toFixed(1)); } m.light(null);
 /* 땅의 빛깔 폭: 가운데 60% 화면의 밝기(0~255)와 채도 */ m.update(t, { force: true }); u.uVeil.value = 1; const a = only(o => o === land, shot), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; let L = [], C = []; for (let y = h * .25 | 0; y < h * .8; y += 3) for (let x = 0; x < w; x += 3) { const i = (y * w + x) * 4, r = a[i], g = a[i + 1], b = a[i + 2]; if (b > r && b > g) continue; L.push((r + g + b) / 3); C.push(Math.max(r, g, b) - Math.min(r, g, b)); } L.sort((a, b) => a - b); const mean = q => q.reduce((a, b) => a + b, 0) / (q.length || 1); out.land = { mean: +mean(L).toFixed(1), p5: L[L.length * .05 | 0], p95: L[L.length * .95 | 0], chroma: +mean(C).toFixed(1) }; out.auto = [...Array(m.scenes)].map((_, i) => { m.show(i); return m.light(); }); return out; }"""


def static():
    """편마다 따로 적은 값과 로딩 화면. 엔진 한 곳에서만 정한다"""
    bad = []
    for p in sorted((W / 'webgl-maps').rglob('*.json')):
        if p.name.endswith('.episode.json'): continue
        for s in json.loads(p.read_text('utf-8')).get('scenes', []):
            if 'light' in s: bad.append(f'{p.name}: 장면에 빛을 따로 적음')
    for p in (W / 'webgl-maps').rglob('*.js'):
        if re.search(r'uSunW\s*:\s*\{|reflect\(|uniform vec3 uKey|class Labels', p.read_text('utf-8')): bad.append(f'{p.name}: 빛이나 이름표를 따로 셈함')
    core = (W / 'webgl-map-core.js').read_text('utf-8')
    if len(re.findall(r'^  \w+:\s+\{ sun:', core, re.M)) != 9: bad.append('시간대 프리셋이 아홉 가지가 아님')
    d = subprocess.run(['git', 'diff', '--name-only', 'origin/main', '--', 'assets/usannote-loader.js', 'index.html', '_backup/loader-v36-approved', 'scripts/usan_qa.py'], cwd=ROOT, capture_output=True, text=True).stdout.split()
    if d: bad.append('로딩 화면 쪽이 main 과 다름: ' + ' '.join(d))
    return bad


def judge(r):
    L = r.get('light'); v = []
    if r.get('label') and r['label']['bad']: v.append(f"이름표가 병사·배를 가림 {len(r['label']['bad'])}")
    if r.get('label') and r['label']['out']: v.append('이름표가 화면 밖')
    if r.get('line') and r['line']['pierce']: v.append(f"대열을 꿰뚫는 선 {r['line']['pierce']}px")
    if r.get('text') and r['text']['bad']: v.append(f"글 잘림·겹침 {len(r['text']['bad'])}")
    if r.get('behind') and r['behind']['worst'] > 26: v.append(f"글 뒤의 선 {r['behind']['worst']}")
    if r.get('behind') and r['behind']['pinOut']: v.append(f"핀이 제목·자막 밑 {len(r['behind']['pinOut'])}")
    if L:
        for k, a, b, n in (('hero', 1.25, 1.35, '주인공'), ('amb', 1.10, 1.15, '환경광'), ('shadow', 1.15, 1.20, '그림자')):
            if not L[k]['n'] or not a <= L[k]['k'] <= b: v.append(f"{n} {L[k]['k']:.3f}배({L[k]['n']}화소)")
        if L['land']['mean'] < 55 or L['land']['chroma'] < 12: v.append(f"땅이 어둡거나 단색 {L['land']}")
        T = list(L['time'].values())
        if len(T) != 9 or any(sum(abs(x - y) for x, y in zip(T[i], T[j])) < 2.5 for i in range(len(T)) for j in range(i)): v.append('시간대끼리 구별되지 않음')
    if r.get('err'): v.append('오류')
    return v


async def run(o):
    from playwright.async_api import async_playwright
    base, out, bad = Q.serve(), {}, 0
    s = static(); print('🔴' if s else '🟢', '한 곳에서만 정함 · 로딩 화면 그대로', s, flush=True); bad += bool(s)
    async with async_playwright() as p:
        for key in o.works or H10:
            for view, (w, h, m) in VIEW.items():
                if (o.light and view != 'pc') or (key not in H10 and view not in ('mobile', 'pc')) or (o.view and view not in o.view.split(',')): continue
                b = await p.chromium.launch(args=Q.ARGS); c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=m, has_touch=m); g = await c.new_page(); err = []
                g.on('pageerror', lambda e: err.append(str(e)[:300])); g.on('console', lambda e: err.append(e.text[:300]) if e.type == 'error' else None); g.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else None)
                await g.goto(base + f'map={key}&dpr=1&t=0&keep=1'); await g.wait_for_function('window.__READY', timeout=120000); r = {'err': err}
                if view == 'pc': r['light'] = await g.evaluate(LIGHT)
                if not o.light:
                    if view != 'small': r['label'] = await g.evaluate(LABEL)
                    if view in ('mobile', 'pc'): r['line'] = await g.evaluate(LINE)
                    if key in H10: r['text'] = await g.evaluate(TEXT, ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']); r['behind'] = await g.evaluate(BEHIND)
                v = judge(r); bad += bool(v); out[f'{key}/{view}'] = r; T = []
                if 'label' in r: T.append(f"이름표 가림 {len(r['label']['bad'])} · 지금 핀 이름이 보인 시간 {r['label']['shown'] * 100:.0f}%")
                if 'line' in r: T.append(f"꿰뚫는 선 {r['line']['pierce']}px(이동체 {r['line']['groups']}곳, 길 {r['line']['lines']:,}px)")
                if 'text' in r: T.append(f"글 {r['text']['n']}곳 잘림·겹침 {len(r['text']['bad'])} · 글 뒤의 선 최대 {r['behind']['worst']}/255 · 핀 {r['behind']['pin']}곳 중 밑에 깔림 {len(r['behind']['pinOut'])}")
                if 'light' in r: L = r['light']; T.append(f"주인공 {L['hero']['k']:.3f} · 환경광 {L['amb']['k']:.3f} · 그림자 {L['shadow']['k']:.3f} · 땅 {L['land']}")
                print('🔴' if v else '🟢', key, view, ' · '.join(T), ' | '.join(v), err[:2], r.get('label', {}).get('bad', [])[:5], r.get('line', {}).get('at', [])[:3], r.get('text', {}).get('bad', [])[:5], r.get('behind', {}).get('pinOut', [])[:5], (r.get('behind', {}).get('at') if r.get('behind', {}).get('worst', 0) > 26 else ''), flush=True); await b.close()
    if o.json: Path(o.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    return 1 if bad else 0


async def selftest():
    """엔진의 기능을 하나씩 꺼서 검사가 잡는지 본다"""
    from playwright.async_api import async_playwright
    base, T = Q.serve(), []
    BREAK = {'이름표 회피를 끄면 잡는다': ('label', LABEL, None, "const q = __map.labels, f = q.layout.bind(q); q.layout = (L, k, W, H, d) => f(L, k, W, H, d, []);"),
             '대열 비우기를 끄면 잡는다': ('line', LINE, None, "Object.defineProperty(__map._u.uGn, 'value', { get: () => 0, set() {} });"),
             '긴 자막을 잡는다': ('text', TEXT, ['ko'], "__map.episode.reveal.scenes[0].steps[0][2][0] = '가나다라 마바사 '.repeat(600);"),
             '글 뒤의 선 옅게 하기를 끄면 잡는다': ('behind', BEHIND, None, "Object.defineProperty(__map._u.uZn, 'value', { get: () => 0, set() {} });"),
             '보조광을 끄면 잡는다': ('light', LIGHT, None, "__map._u.uAst.value.set(1, 1, 1, 0);")}
    async with async_playwright() as p:
        for n, (k, js, arg, br) in BREAK.items():
            b = await p.chromium.launch(args=Q.ARGS); g = await b.new_page(viewport={'width': 1440, 'height': 900}); await g.goto(base + 'map=hannibal&dpr=1&t=0&keep=1'); await g.wait_for_function('window.__READY', timeout=120000); await g.evaluate('() => {' + br + '}')
            v = judge({k: await g.evaluate(js, arg)}); ok = bool(v); T.append(ok); print('🟢' if ok else '🔴', n, v[:3], flush=True); await b.close()
    return 0 if all(T) else 1


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('works', nargs='*'); a.add_argument('--light', action='store_true'); a.add_argument('--selftest', action='store_true'); a.add_argument('--view'); a.add_argument('--json'); o = a.parse_args(); sys.exit(asyncio.run(selftest() if o.selftest else run(o)))
