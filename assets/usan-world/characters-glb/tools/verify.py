"""동작을 숫자로 잰다: 디딘 발의 미끄러짐, 전환 중 무게의 합과 손발이 튀는 빠르기, 근경 · 원경 인계 오차, 500명 계산 시간.
쓰기(저장소 루트에서): python3 -m http.server 8123 &  python3 assets/usan-world/characters-glb/tools/verify.py   (pip: playwright, 크롬)
기준: 미끄러짐은 이동 빠르기의 12% 이하, 무게 합 오차 0.001 이하, 전환 중 손발의 최고 빠르기는 (동작 자체 최고 + 8 m/초) 이하 — 팔 길이 1.2 m 를 가장 짧은 전환 0.15초에 옮기는 빠르기이고, 자세가 튀면 20 m/초를 넘는다, 인계 5 mm 이하"""
import json, os, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123'
JS = r"""async () => {
const THREE = await import('/assets/usan-world/vendor/three-r188/three.js'), { createCharacters } = await import('/assets/usan-world/characters-glb/index.js?v=1'), R = new THREE.WebGLRenderer(), ch = createCharacters(THREE, R, { tier: 'desktop' }), V = THREE.Vector3, out = {}, dt = 1 / 60, q = (a, p) => a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;
for (const id of Object.keys((await ch.manifest()).characters)) {
  const A = await ch.load(id), o = out[id] = { source: A.status.source, clips: Object.fromEntries(Object.entries(A.clips).map(([k, c]) => [k, c.source])), slip: {} }, a = await ch.actor(id, { shadow: false }), M = []; a.body.traverse((n) => { if (n.isSkinnedMesh) M.push(n); }); const src = A.meshes.filter((m) => m.isSkinnedMesh), S = A.soles.map((s) => [M[src.indexOf(s.mesh)], s.i]), v = new V(), pts = () => { a.root.updateMatrixWorld(true); return S.map(([m, i]) => { m.getVertexPosition(i, v); return v.applyMatrix4(m.matrixWorld).toArray(); }); };
  for (const sp of [.8, 1.3, 2, 3.5, 4.5]) { a.play('idle', { now: true }); a.setSpeed(sp); a.root.position.set(0, 0, 0); for (let i = 0; i < 90; i++) a.root.position.z += a.update(dt); let p = pts(); const L = [], z0 = a.root.position.z; for (let i = 0; i < 300; i++) { a.root.position.z += a.update(dt); const n = pts(); let b = 1e9; n.forEach((e, j) => { if (e[1] < .012 && p[j][1] < .012) b = Math.min(b, Math.hypot(e[0] - p[j][0], e[2] - p[j][2]) / dt); }); if (b < 1e9) L.push(b); p = n; } o.slip[sp] = { slot: a.slot, real: +((a.root.position.z - z0) / 5).toFixed(2), slip: +(q(L, .5) / sp).toFixed(3) }; }
  const J = ['hips', 'head', 'handL', 'handR', 'footL', 'footR'].map((k) => a.body.getObjectByName(A.map[k].name)), jp = () => { a.root.updateMatrixWorld(true); return J.map((b) => new V().setFromMatrixPosition(b.matrixWorld)); }, run = (n, f) => { let m = 0, p = jp(); for (let i = 0; i < n; i++) { f && f(i); a.update(dt); const r = jp(); r.forEach((x, k) => { m = Math.max(m, x.distanceTo(p[k])); }); p = r; } return m / dt; };
  a.root.position.set(0, 0, 0); const foot = ch.slots.filter((s) => s !== 'cavalry_gallop_slash'); let top = 0; for (const s of foot) { a.auto = false; a.setSpeed(A.clips[s].speed || 0); a.play(s, { now: true }); a.update(0); top = Math.max(top, run(Math.max(6, Math.floor(A.clips[s].clip.duration * 42)))); }
  let seed = 5, next = 0, err = 0; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647; a.auto = true; a.setSpeed(0); a.play('idle', { now: true }); a.update(0); o.top = +top.toFixed(1); o.blend = +(run(3600, (i) => { if (i >= next) { next = i + 2 + Math.floor(rnd() * 30); const s = foot[Math.floor(rnd() * foot.length)]; a.setSpeed(s === 'walk' ? 1.3 : s === 'run' ? 4 : 0); a.play(s, { fade: .15 + rnd() * .15 }); } err = Math.max(err, Math.abs(1 - a.live.reduce((x, e) => x + (e.fresh ? 0 : e.a.getEffectiveWeight()), 0))); })).toFixed(1); o.weight = +err.toFixed(5);
  const b = await ch.actor(id, { shadow: false }); a.setSpeed(1.2); a.play('walk', { now: true }); for (let i = 0; i < 20; i++) a.update(dt); a.setSpeed(4); a.play('run', { fade: .3 }); for (let i = 0; i < 7; i++) a.update(dt); b.restore(a.snapshot(), 4); a.update(0); b.root.updateMatrixWorld(true); o.handoff = +Math.max(...jp().map((x, i) => x.distanceTo(new V().setFromMatrixPosition(b.body.getObjectByName(J[i].name).matrixWorld)))).toFixed(4);
}
for (const tier of ['mobile', 'desktop']) { const k = createCharacters(THREE, R, { tier }), c = await k.crowd('sample-person', 500, { slot: 'walk', speed: 1.2, govern: false }), cam = new THREE.PerspectiveCamera(30, 1.6, .1, 300); cam.position.set(0, 5, 42); cam.lookAt(0, 1, 0); for (let i = 0; i < 30; i++) c.update(dt, cam, 900); const t = performance.now(); for (let i = 0; i < 200; i++) c.update(dt, cam, 900); out['500명 ' + tier] = { ms: +((performance.now() - t) / 200).toFixed(2), near: c.stat.near, far: c.stat.far, tris_far: c.far.get(c.sets[0][0]).tris }; }
return out; }"""
with sync_playwright() as p:
    exe = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(c)), None)
    b = p.chromium.launch(executable_path=exe, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    pg = b.new_page(); bad = []; pg.on('pageerror', lambda e: bad.append(str(e)))
    pg.goto(BASE + '/assets/usan-world/characters-glb/README_GLB.md'); r = pg.evaluate(JS); b.close()
for k, o in r.items():
    if 'ms' in o: print(f"{k}: 계산 {o['ms']} ms/장 · 전체 모션 {o['near']} · 원경 {o['far']} · 원경 한 명 삼각형 {o['tris_far']}"); continue
    s = max(v['slip'] for v in o['slip'].values()); d = max(abs(v['real'] / float(q) - 1) for q, v in o['slip'].items())
    print(f"{k} [{o['source']}] 미끄러짐 최대 {s*100:.1f}% · 빠르기 오차 {d*100:.1f}% · 무게 합 오차 {o['weight']} · 손발 최고 빠르기 동작 {o['top']} → 전환 {o['blend']} m/초 · 인계 {o['handoff']*1000:.1f} mm")
    if s > .12 or d > .05 or o['weight'] > .001 or o['blend'] > o['top'] + 8 or o['handoff'] > .005: bad.append(k + ' 기준 초과 ' + json.dumps(o['slip']))
print('통과' if not bad else '불합격: ' + ' / '.join(bad)); sys.exit(1 if bad else 0)
