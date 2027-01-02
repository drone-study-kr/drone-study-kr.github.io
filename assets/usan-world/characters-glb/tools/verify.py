"""동작을 숫자로 잰다. 브라우저 안에서 셈만 하므로 화면 속도는 재지 않는다.
쓰기(저장소 루트에서): python3 -m http.server 8123 &  python3 assets/usan-world/characters-glb/tools/verify.py [주소] [--base]   (pip: playwright, 크롬)
  --base 는 앞의 기본 검사만 한다. 전체는 약 3분
기본: 미끄러짐은 이동 빠르기의 12% 이하, 무게 합 오차 0.001 이하, 전환 중 손발의 최고 빠르기는 (동작 자체 최고 + 8 m/초) 이하 — 팔 길이 1.2 m 를 가장 짧은 전환 0.15초에 옮기는 빠르기이고, 자세가 튀면 20 m/초를 넘는다, 인계 5 mm 이하
장면(scene-qa.js): 경사에서 디딘 발과 땅 10 mm 이하 · 상륙정에서 내릴 때 좌표 인계 1 mm 이하, 한 장 사이 빠르기 변화 20 mm 이하 · 안장 간격 5 mm 이하 · 같은 위상 25% 이하 · T-pose 0장 · 저장소 G01~G15 에 차단과 경고 0
검사마다 일부러 망가뜨린 예를 하나씩 넣어 검출기가 살아 있는지도 본다"""
import json, os, sys
from playwright.sync_api import sync_playwright
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]; BASE = ARGS[0] if ARGS else 'http://127.0.0.1:8123'; FULL = '--base' not in sys.argv
JS = r"""async () => {
const THREE = await import('/assets/usan-world/vendor/three-r188/three.js'), { createCharacters } = await import('/assets/usan-world/characters-glb/index.js'), R = new THREE.WebGLRenderer(), ch = createCharacters(THREE, R, { tier: 'desktop' }), V = THREE.Vector3, out = {}, dt = 1 / 60, q = (a, p) => a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;
for (const id of Object.keys((await ch.manifest()).characters)) {
  const A = await ch.load(id), o = out[id] = { source: A.status.source, clips: Object.fromEntries(Object.entries(A.clips).map(([k, c]) => [k, c.source])), slip: {} }, a = await ch.actor(id, { shadow: false }), M = []; a.body.traverse((n) => { if (n.isSkinnedMesh) M.push(n); }); const src = A.meshes.filter((m) => m.isSkinnedMesh), S = A.soles.map((s) => [M[src.indexOf(s.mesh)], s.i]), v = new V(), pts = () => { a.root.updateMatrixWorld(true); return S.map(([m, i]) => { m.getVertexPosition(i, v); return v.applyMatrix4(m.matrixWorld).toArray(); }); };
  for (const sp of [.8, 1.3, 2, 3.5, 4.5]) { a.play('idle', { now: true }); a.setSpeed(sp); a.root.position.set(0, 0, 0); for (let i = 0; i < 90; i++) a.root.position.z += a.update(dt); let p = pts(); const L = [], z0 = a.root.position.z; for (let i = 0; i < 300; i++) { a.root.position.z += a.update(dt); const n = pts(); let b = 1e9; n.forEach((e, j) => { if (e[1] < .012 && p[j][1] < .012) b = Math.min(b, Math.hypot(e[0] - p[j][0], e[2] - p[j][2]) / dt); }); if (b < 1e9) L.push(b); p = n; } o.slip[sp] = { slot: a.slot, real: +((a.root.position.z - z0) / 5).toFixed(2), slip: +(q(L, .5) / sp).toFixed(3) }; }
  const J = ['hips', 'head', 'handL', 'handR', 'footL', 'footR'].map((k) => a.body.getObjectByName(A.map[k].name)), jp = () => { a.root.updateMatrixWorld(true); return J.map((b) => new V().setFromMatrixPosition(b.matrixWorld)); }, run = (n, f) => { let m = 0, p = jp(); for (let i = 0; i < n; i++) { f && f(i); a.update(dt); const r = jp(); r.forEach((x, k) => { m = Math.max(m, x.distanceTo(p[k])); }); p = r; } return m / dt; };
  a.root.position.set(0, 0, 0); const foot = ch.slots.filter((s) => s !== 'cavalry_gallop_slash'); let top = 0; for (const s of foot) { a.auto = false; a.setSpeed(A.clips[s].speed || 0); a.play(s, { now: true }); a.update(0); top = Math.max(top, run(Math.max(6, Math.floor(A.clips[s].clip.duration * 42)))); }
  let seed = 5, next = 0, err = 0; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647; a.auto = true; a.setSpeed(0); a.play('idle', { now: true }); a.update(0); o.top = +top.toFixed(1); o.blend = +(run(3600, (i) => { if (i >= next) { next = i + 2 + Math.floor(rnd() * 30); const s = foot[Math.floor(rnd() * foot.length)]; a.setSpeed(s === 'walk' ? 1.3 : s === 'run' ? 4 : 0); a.play(s, { fade: .15 + rnd() * .15 }); } err = Math.max(err, Math.abs(1 - a.live.reduce((x, e) => x + (e.fresh ? 0 : e.a.getEffectiveWeight()), 0))); })).toFixed(1); o.weight = +err.toFixed(5);
  const b = await ch.actor(id, { shadow: false }); a.setSpeed(1.2); a.play('walk', { now: true }); for (let i = 0; i < 20; i++) a.update(dt); a.setSpeed(4); a.play('run', { fade: .3 }); for (let i = 0; i < 7; i++) a.update(dt); b.restore(a.snapshot(), 4); a.update(0); b.root.updateMatrixWorld(true); o.handoff = +Math.max(...jp().map((x, i) => x.distanceTo(new V().setFromMatrixPosition(b.body.getObjectByName(J[i].name).matrixWorld)))).toFixed(4);
}
for (const [tier, hill] of [['mobile'], ['desktop'], ['mobile', 1]]) { const k = createCharacters(THREE, R, { tier }), c = await k.crowd('sample-person', 500, { slot: 'walk', speed: 1.2, govern: false, ground: hill ? (x, z) => 1.5 * Math.sin(x * .157) * Math.cos(z * .157) : null }), cam = new THREE.PerspectiveCamera(30, 1.6, .1, 300); cam.position.set(0, 5, 42); cam.lookAt(0, 1, 0); for (let i = 0; i < 30; i++) c.update(dt, cam, 900); const t = performance.now(); for (let i = 0; i < 200; i++) c.update(dt, cam, 900); out['500명 ' + tier + (hill ? ' 언덕' : '')] = { ms: +((performance.now() - t) / 200).toFixed(2), near: c.stat.near, far: c.stat.far, tris_far: c.far.get(c.sets[0][0]).tris }; }
return out; }"""
with sync_playwright() as p:
    exe = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(c)), None)
    b = p.chromium.launch(executable_path=exe, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    pg = b.new_page(); bad = []; pg.on('pageerror', lambda e: bad.append(str(e)))
    pg.goto(BASE + '/assets/usan-world/characters-glb/README_GLB.md'); r = pg.evaluate(JS)
    Q = {}
    if FULL:
        for k, call in {'slope': "slope(['ancient-infantry', 'sample-person'], R)", 'landing': "landing(['modern-infantry', 'sample-person'], R)", 'saddle': "saddle(['steppe-cavalry', 'sample-person'], R)", 'phases': "phases('sample-person', R, 300)", 'tpose': 'tpose(R)', 'hooks': 'hooks(R)'}.items():
            Q[k] = pg.evaluate("async () => { const Q = await import('/assets/usan-world/characters-glb/tools/scene-qa.js'), T = await import('/assets/usan-world/vendor/three-r188/three.js'), R = new T.WebGLRenderer(), r = await Q." + call + '; R.dispose(); R.forceContextLoss(); return r; }')
    b.close()
for k, o in r.items():
    if 'ms' in o: print(f"{k}: 계산 {o['ms']} ms/장 · 전체 모션 {o['near']} · 원경 {o['far']} · 원경 한 명 삼각형 {o['tris_far']}"); continue
    s = max(v['slip'] for v in o['slip'].values()); d = max(abs(v['real'] / float(q) - 1) for q, v in o['slip'].items())
    print(f"{k} [{o['source']}] 미끄러짐 최대 {s*100:.1f}% · 빠르기 오차 {d*100:.1f}% · 무게 합 오차 {o['weight']} · 손발 최고 빠르기 동작 {o['top']} → 전환 {o['blend']} m/초 · 인계 {o['handoff']*1000:.1f} mm")
    if s > .12 or d > .05 or o['weight'] > .001 or o['blend'] > o['top'] + 8 or o['handoff'] > .005: bad.append(k + ' 기준 초과 ' + json.dumps(o['slip']))
def line(ok, text):
    print(('🟢 ' if ok else '🔴 ') + text)
    if not ok: bad.append(text)
if FULL:
    print('\n[1] 경사 Foot IK — 디딘 발과 땅의 간격(mm)')
    for who, o in Q['slope'].items():
        for g, v in o['ik'].items(): line(v['contactMax'] <= 10 and v['slip'] <= 12, f"{who} · {g}: 최대 {v['contactMax']} (끄면 {o['off'][g]['contactMax']}) · 미끄러짐 {v['slip']}%")
    print('[2] 상륙정 로컬 → 월드')
    for k, v in Q['landing'].items(): line(v['left'] == v['of'] and not v['stuck'] and v['handoff'] <= 1 and v['jump'] <= 20 and v['turn'] <= 1, f"{k}: {v['left']}/{v['of']}명 내림 · 인계 오차 {v['handoff']} mm · 한 장 사이 빠르기 변화 {v['jump']} mm(평소 {v['usual']}) · 방향 {v['turn']}°")
    print('[3] 안장과 골반의 간격(mm)')
    for k, v in Q['saddle'].items():
        if v.get('broken'): line(v['gap'] > 50, f"{k}: 검출 {v['gap']}")
        else: line(v['gap'] <= 5 and v['tpose'] == 0, f"{k}: 최대 {v['gap']} · {v['frames']}장 · 동작 조합 {v['combos']} · 단계 바뀜 {v['swaps']}")
    print('[4] 군중 위상 (같은 위상 %, 0~1 동기화)')
    for k, v in Q['phases'].items():
        if k.startswith('일부러'): line(v['sync'] > .9, f"{k}: 검출 {v['sync']}")
        else: line(v['same'] <= 25, f"{k}: 같은 위상 최대 {v['same']}% · 동기화 {v['sync']} · 옆 사람과 어긋남 {v['apart']}%")
    print('[5] T-pose 노출(장)')
    for k, v in Q['tpose'].items(): line(v['exposed'] == (1 if v.get('broken') else 0), f"{k}: {v['exposed']}/{v['frames']}")
    print('[6] 저장소 공통 물리 검사 G01~G15')
    sys.dont_write_bytecode = True; root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..')); sys.path.insert(0, os.path.join(root, 'scripts')); import usan_engine_qa as G
    for h in Q['hooks']:
        F = G.validate_hooks(h); E = G.schema_errors(h, G.G_HOOK_SCHEMA); hit = [f for f in F if f['verdict'] in (G.BLOCK, G.WARN)]; line(not hit and not E, f"{h['work']}: 통과 {', '.join(f['check'] for f in F if f['verdict'] == G.PASS)} · 미검사 {sum(f['verdict'] == G.SKIP for f in F)}" + ''.join(' · ' + f['check'] + ' ' + f['title'] for f in hit))
print('통과' if not bad else '불합격: ' + ' / '.join(bad)); sys.exit(1 if bad else 0)
