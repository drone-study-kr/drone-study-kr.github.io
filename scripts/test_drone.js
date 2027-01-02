// USAN_DRONE 비행 셈 점검(몇 초, 브라우저 없이): node scripts/test_drone.js
const F = require('../assets/usan-world/drone/flight.js'), R = Math.PI / 180;
let bad = 0; const ok = (n, v, m) => { if (!v) bad++; console.log((v ? '  통과  ' : '🔴 실패  ') + n + (m != null ? '  ' + m : '')); };
/* 시험용 땅: 60~80도 벼랑, 바늘 봉우리, 잔물결이 섞인 산 */
const hill = (x, z) => 3000 + 900 * Math.sin(x / 700) * Math.cos(z / 900) + 260 * Math.tanh((x - 400) / 60) + 400 * Math.exp(-((x + 900) ** 2 + (z - 300) ** 2) / 3000) + 3 * Math.sin(x / 2.3) * Math.sin(z / 1.9);
const world = h => ({ min: 2, ground: p => h(p.x, p.z), move: (p, e, n) => ({ x: p.x + e, z: p.z - n, alt: p.alt, turn: 0 }), offset: (p, t) => ({ e: t.x - p.x, n: p.z - t.z, u: t.alt - p.alt }) });
const W = world(hill), flat = world(() => 0), Z = { fwd: 0, side: 0, up: 0, turn: 0, tilt: 0 };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;

/* 1. AGL 2m: 세 속도 × 마구 모는 조작 × 장 간격 8~250ms */
for (const t of ['cine', 'std', 'sport']) { let low = 1e9, jump = 0; for (let run = 0; run < 12; run++) { const d = F.make(W, { x: rnd() * 2000, z: rnd() * 2000, alt: 0 }, { tier: t }); let I = Z;
    for (let k = 0, T = 0; T < 60; k++) { const dt = [1 / 120, 1 / 60, 1 / 30, .1, .25][run % 5]; if (k % Math.round(1.5 / dt) === 0) I = { fwd: rnd() > -.5 ? 1 : rnd(), side: rnd(), up: -Math.abs(rnd()), turn: rnd(), tilt: rnd(), dragYaw: rnd() * .02, dragTilt: rnd() * .02 }; const y0 = d.s.pos.alt; d.step(dt, I); T += dt; low = Math.min(low, d.agl()); jump = Math.max(jump, (d.s.pos.alt - y0) / dt); } }
  ok('지형 관통 0 · ' + t, low >= 2 - 1e-6, '가장 낮은 AGL ' + low.toFixed(3) + 'm, 가장 빠른 솟구침 ' + jump.toFixed(0) + 'm/초'); }
{ const d = F.make(flat, { x: 0, z: 0, alt: 300 }, { tier: 'sport' }); for (let i = 0; i < 60 * 30; i++) d.step(1 / 60, { ...Z, up: -1 }); ok('끝까지 내려도 2m 에서 멎음', Math.abs(d.s.pos.alt - 2) < .2, d.s.pos.alt.toFixed(3) + 'm'); }
ok('세계가 min 을 0 으로 줘도 2m', F.floorAt({ ...flat, min: 0 }, { x: 0, z: 0, alt: 9 }) === 2);

/* 2. Smooth Damping: 넘치지 않고 멎으며, 장 수가 달라도 같은 길 */
{ const d = F.make(flat, { x: 0, z: 0, alt: 200 }, { tier: 'std' }); let top = 0; for (let i = 0; i < 240; i++) { d.step(1 / 60, { ...Z, fwd: 1 }); top = Math.max(top, d.speed()); } let back = false; for (let i = 0; i < 300; i++) { d.step(1 / 60, Z); if (d.s.n < -1e-6) back = true; } ok('가속이 넘치지 않음', top <= 42.001, top.toFixed(2)); ok('놓으면 되밀림 없이 호버링', !back && d.speed() < .01, d.speed().toFixed(5)); }
{ const go = f => { const d = F.make(flat, { x: 0, z: 0, alt: 200 }, { tier: 'std' }); for (let i = 0; i < f * 6; i++) d.step(1 / f, { ...Z, fwd: 1, turn: i < f * 2 ? 1 : 0 }); return d.s.pos; }, a = go(60), b = go(24), c = go(120), e = Math.max(Math.hypot(a.x - b.x, a.z - b.z), Math.hypot(a.x - c.x, a.z - c.z)); ok('24 · 60 · 120장에서 6초 뒤 자리 차이', e < 3, e.toFixed(2) + 'm'); }
{ const v = ['cine', 'std', 'sport'].map(t => { const d = F.make(flat, { x: 0, z: 0, alt: 200 }, { tier: t }); for (let i = 0; i < 600; i++) d.step(1 / 60, { ...Z, fwd: 1, side: 1 }); return d.speed(); }); ok('속도 3단이 차례로 빠르고, 비스듬히 밀어도 같은 빠르기', v[0] < v[1] && v[1] < v[2] && Math.abs(v[1] - 42) < .1, v.map(x => x.toFixed(1)).join(' < ')); }
{ const d = F.make(flat, { x: 0, z: 0, alt: 200 }); for (let i = 0; i < 60; i++) d.step(1 / 60, { ...Z, fwd: 1 }); ok('앞으로 = 북', d.s.pos.z < -5 && Math.abs(d.s.pos.x) < .01); for (let i = 0; i < 900; i++) d.step(1 / 60, { ...Z, tilt: -1 }); ok('짐벌 각 한도', d.s.tilt >= -89.01 * R, (d.s.tilt / R).toFixed(1)); }

/* 3. POI 궤도 회전: 한 바퀴 도는 동안 거리와 시선이 흐트러지지 않고, 직접 몰면 풀린다 */
for (const t of ['cine', 'std', 'sport']) { const P = { x: 0, z: 0, alt: 500, near: 300 }, d = F.make(flat, { x: 800, z: 300, alt: 700 }, { tier: t, yaw: 2 }); d.orbit(P); let dr = 0, dy = 0, a0 = 0, sum = 0, prev = null; const N = 60 * (360 / F.tiers[t].ring + 12);
  for (let i = 0; i < N; i++) { d.step(1 / 60, Z); const o = W.offset(d.s.pos, P), b = Math.atan2(o.e, o.n); if (prev != null) { let q = b - prev; q -= Math.round(q / 2 / Math.PI) * 2 * Math.PI; sum += q; } prev = b; if (i > 480) { dr = Math.max(dr, Math.abs(Math.hypot(o.e, o.n) / Math.hypot(800, 300) - 1)); let q = b - d.s.yaw; q -= Math.round(q / 2 / Math.PI) * 2 * Math.PI; dy = Math.max(dy, Math.abs(q) / R); } }
  ok('궤도 한 바퀴 · ' + t, sum / R > 360 && dr < .03 && dy < 1, (sum / R).toFixed(0) + '도, 거리 오차 ' + (dr * 100).toFixed(1) + '%, 시선 오차 ' + dy.toFixed(2) + '도'); d.step(1 / 60, { ...Z, fwd: 1 }); ok('직접 몰면 궤도 해제 · ' + t, !d.orbiting()); }
{ const P = { x: -900, z: 300, alt: hill(-900, 300), near: 500 }, d = F.make(W, { x: -400, z: 900, alt: 0 }, { tier: 'sport' }); let low = 1e9; d.orbit(P); for (let i = 0; i < 3600; i++) { d.step(1 / 60, Z); low = Math.min(low, d.agl()); } ok('산을 도는 동안에도 AGL 2m', low >= 2 - 1e-6, low.toFixed(1) + 'm'); }

/* 4. 게임패드와 드론 조종기 (assets/usan-world/drone/pad.js) */
const P = require('../assets/usan-world/drone/pad.js'), btn = n => Array.from({ length: n }, () => ({ pressed: false, value: 0 })), near = (a, b, e) => Math.abs(a - b) < (e || 1e-6);
const rig = (pad, keep) => { const o = { pad, keep: keep || null }; o.M = P.make({ get: () => [null, o.pad], now: () => o.ms = (o.ms || 0) + 16, load: () => o.keep, save: v => { o.keep = v; } }); return o; };
const xbox = () => ({ id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', index: 1, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: btn(17) });
ok('데드존 안은 0, 바로 밖은 0 부터, 끝은 1', P.dead(.08, .08) === 0 && P.dead(.0801, .08) < .001 && P.dead(1, .08) === 1 && P.dead(-1, .3) === -1);
ok('Expo 는 가운데를 무디게, 끝은 그대로', P.expo(.5, .35) < .5 && P.expo(1, .8) === 1 && P.expo(-.5, .35) === -P.expo(.5, .35) && P.expo(.5, 0) === .5);
{ const r = rig(xbox()); ok('연결을 알림', r.M.poll().change === 'on'); r.pad.axes = [0, -1, 1, 0]; let q = r.M.poll(); ok('Mode 2: 왼쪽 위 = 오름, 오른쪽 옆 = 좌우', near(q.input.up, 1) && near(q.input.side, 1) && !q.input.fwd && !q.input.turn); r.pad.axes = [1, 0, 0, -1]; q = r.M.poll(); ok('Mode 2: 왼쪽 옆 = 선회, 오른쪽 위 = 앞으로', near(q.input.turn, 1) && near(q.input.fwd, 1) && !q.input.up);
  r.M.set({ mode: 1 }); r.pad.axes = [0, -1, 0, 0]; q = r.M.poll(); const f = q.input.fwd; r.pad.axes = [0, 0, 0, -1]; q = r.M.poll(); ok('Mode 1: 왼쪽 위 = 앞으로, 오른쪽 위 = 오름', near(f, 1) && near(q.input.up, 1) && !q.input.fwd); ok('설정을 기억함', rig(xbox(), r.keep).M.config().mode === 1);
  r.pad.axes = [0, 0, 0, 0]; r.pad.buttons[0] = { pressed: true, value: 1 }; r.pad.buttons[7] = { pressed: true, value: .6 }; q = r.M.poll(); const q2 = r.M.poll(); ok('단추는 누르는 순간 한 번만', q.press.join() === 'orbit' && !q2.press.length); ok('RT 로 틸트 위', q.input.tilt > .1); r.pad = null; q = r.M.poll(); ok('끊김을 알리고 입력이 없어짐', q.change === 'off' && !q.input && !q.on); }
/* 표준이 아닌 드론 조종기: 축 차례가 뒤섞이고, 범위가 ±0.7, 가운데가 틀어지고, 방향이 뒤집힌 것 */
const rc = () => ({ id: 'RadioMaster TX16S Joystick (Vendor: 1209 Product: 4f54)', index: 1, connected: true, mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0], buttons: btn(24) });
{ const r = rig(rc()); r.pad.axes[2] = -1; let q = r.M.poll(); ok('스로틀이 바닥인 채 꽂아도 내려가지 않음', q.input.up === 0 && q.held); r.pad.axes[2] = 0; r.M.poll(); r.pad.axes[2] = -1; q = r.M.poll(); ok('가운데를 지난 뒤부터 들음', near(q.input.up, -1)); }
{ const r = rig(rc()), C0 = [.05, -.1, .02, 0, 0, .1, 0, 0], W = { ly: [5, -1], lx: [0, 1], ry: [2, -1], rx: [1, 1], tilt: [7, 1] }, put = (o) => { r.pad.axes = C0.slice(); for (const k in o) { const [a, s] = W[k]; r.pad.axes[a] = C0[a] + o[k] * s * .7; } }, run = n => { let q; for (let i = 0; i < n; i++) q = r.M.poll(); return q; };
  put({}); run(2); r.M.calibrate(); run(2); r.M.next(); for (const k of ['ly', 'lx', 'ry', 'rx', 'tilt']) { const q = run(2); if (q.wiz.step !== k) ok('보정 차례 ' + k, false, q.wiz.step); put({ [k]: 1 }); run(12); put({}); run(2); }
  let q = run(1); ok('축 다섯을 스스로 찾음', q.wiz.step === 'range'); for (const k in W) { put({ [k]: 1 }); run(1); put({ [k]: -1 }); run(1); } put({}); run(1); r.M.next(); r.M.next(); run(1);
  const want = { ly: 'up', lx: 'turn', ry: 'fwd', rx: 'side', tilt: 'tilt' }; let good = true; for (const k in W) for (const s of [1, -1]) { put({ [k]: s }); const v = run(1).input; if (!near(v[want[k]], s, .01) || Object.keys(v).some(n => n !== want[k] && Math.abs(v[n]) > .01)) { good = false; console.log('   ', k, s, v); } } ok('보정 뒤 뒤집힌 축 · 좁은 범위 · 틀어진 가운데가 ±1 로 펴짐', good);
  put({}); const keep = JSON.parse(JSON.stringify(r.keep)), r2 = rig(rc(), keep); r2.pad.axes = C0.slice(); r2.M.poll(); ok('다시 꽂아도 보정을 기억함', r2.M.poll().info.cal); r.M.reset(); ok('처음값으로', !r.M.poll().info.cal && r.M.config().mode === 2); }
ok('망가진 저장값은 버림', (() => { const m = rig(xbox(), { mode: 7, dead: 9, expo: 'x', cal: { a: { lx: 1 } } }).M.config(); return m.mode === 2 && m.dead === .08 && m.expo === .35; })());
ok('API 가 없거나 막혀도 조용함', !P.make({ get: () => { throw new Error('SecurityError'); } }).poll().on);
console.log(bad ? '\n실패 ' + bad + '건' : '\n모두 통과'); process.exit(bad ? 1 : 0);
