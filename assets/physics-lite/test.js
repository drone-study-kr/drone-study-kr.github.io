/* 우산노트 PHYSICS-LITE 수치 검사. 실행: node assets/physics-lite/test.js  (하나라도 어긋나면 종료 코드 1) */
'use strict';
const Boids = require('./boids.js'), { Wind, Cloth } = require('./cloth.js'), { Waves, Ship, Spray } = require('./buoyancy.js'), Debris = require('./debris.js');
let bad = 0; const ok = (name, pass, note) => { if (!pass) bad++; console.log((pass ? '통과 ' : '실패 ') + name + ' · ' + note); }, DT = 1 / 60, D = 180 / Math.PI;

/* 1 군중: 500기가 장애물을 돌아가 맞부딪치고, 서로 가로질러 간다 */
{
  const b = new Boids({ max: 600 }), f = (type, count, cols, x, z, h, team) => b.addFormation({ type, count, cols, x, z, heading: h, team });
  const g = [f('infantry', 190, 20, -20, -30, 0, 0), f('infantry', 190, 20, -20, 35, Math.PI, 1), f('cavalry', 45, 9, 25, -32, 0, 0), f('cavalry', 45, 9, 25, 35, Math.PI, 1), f('chariot', 30, 6, 62, 30, Math.PI, 1)];
  b.addCircle(-20, -10, 3); b.addBox(25, -10, 5, 1.5, .4); b.addCircle(62, 0, 2); let w = 0, c = 0, o = 0;
  const run = s => { for (let i = 0; i < s * 60; i++) { b.step(DT); if (i % 5 === 0) { const a = b.audit(); w = Math.max(w, a.maxOverlap); c = Math.max(c, a.overlaps); o = Math.max(o, a.obstacle); } } };
  b.march(g[0], -20, 5); b.march(g[2], 25, 8); run(20); ok('대열: 장애물을 지난 뒤 다시 모임', g[0].lag < .5, '자리와의 평균 거리 ' + g[0].lag.toFixed(2) + 'm');
  b.march(g[1], -20, -20, { run: true }); b.march(g[3], 25, -20, { run: true }); b.march(g[4], 62, -20, { run: true }); run(30); ok('밀려남: 맞닿은 부대가 뚫고 지나가지 않음', g[1].z > -14, '상대 부대 기준점 z ' + g[1].z.toFixed(1)); b.march(g[0], 40, -20); b.march(g[2], -20, -25); run(25);
  ok('군중 겹침 0', c === 0, b.n + '기 · 겹친 짝 최대 ' + c + ' · 가장 깊은 겹침 ' + (w * 100).toFixed(2) + '%'); ok('장애물 통과 0', o < .01, '파고든 깊이 ' + o.toFixed(4) + 'm');
}
/* 2 천: 붙은 물체가 기울고 달리고 순간 이동해도 고정점은 그 자리 */
{
  let e = 0, fin = true, drift = 0; for (const sp of [0, 3, 8, 15, 24]) for (const k of ['flag', 'cape', 'sail', 'tent']) { const w = new Wind({ dir: 1, speed: sp, gust: .6 }), c = Cloth.make(k), m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 5, 0, 1]); for (let i = 0; i < 900; i++) { const a = Math.sin(i * .03) * .4; m[0] = m[5] = Math.cos(a); m[1] = Math.sin(a); m[4] = -m[1]; m[12] = i * .1 + (i > 500 ? 40 : 0); c.setMatrix(m); w.step(DT); if (i % 7 === 3) c.ride(); else c.step(DT, w, i % 5 === 0); e = Math.max(e, c.anchorError()); } for (let q = 0; q < c.n * 3; q += 3) { const d = Math.hypot(c.pos[q] - m[12], c.pos[q + 1] - m[13], c.pos[q + 2]); drift = Math.max(drift, d); if (!isFinite(d)) fin = false; } }
  ok('고정점 잠금', e === 0, '4종 × 바람 0~24 m/s · 최대 오차 ' + e + 'm'); ok('천이 날아가지 않음', fin && drift < 14, '부착점에서 가장 먼 점 ' + drift.toFixed(1) + 'm');
}
/* 3 부력: 잔잔하면 멈추고, 거칠면 흔들리되 뒤집히지 않는다 */
for (const kind of ['galley', 'sailer', 'warship']) {
  let R = 0, P = 0, H = 0, calm = 0, em = 0; for (let h = 0; h < 8; h++) { const sea = new Waves({ level: h === 7 ? 0 : 1 }), sp = new Spray(800), s = new Ship({ kind, heading: h * Math.PI / 4 }); for (let i = 0; i < 6000; i++) { sea.step(DT); s.step(DT, sea, sp, null); if (i < 600) continue; if (h === 7) calm = Math.max(calm, Math.abs(s.roll), Math.abs(s.pitch)); else { R = Math.max(R, Math.abs(s.roll) * D); P = Math.max(P, Math.abs(s.pitch) * D); H = Math.max(H, Math.abs(s.y)); } } if (h < 7) em += sp.emitted; }
  ok('부력 ' + kind, calm < 1e-4 && R > 4 && R < 25 && P < 16 && em > 500, '파도 최대에서 롤 ±' + R.toFixed(1) + '° 피치 ±' + P.toFixed(1) + '° 히브 ±' + H.toFixed(1) + 'm · 잔잔하면 0');
}
/* 4 붕괴: 세워 두면 가만히 있고, 무너지면 조각 수가 줄지 않은 채 모두 바닥에 닿아 멈춘다 */
{
  const d = new Debris({ max: 1500 }); d.buildWall({ x: 0, z: 0, length: 27, height: 6.75, thick: 1.7, gate: { x: 0, w: 3.4, h: 3.75 } }); d.buildTower({ x: -16.6, z: 0, radius: 3.2, height: 11.25 }); d.buildHouse({ x: 20, z: 6, yaw: -.35 }); d.ready(); d.todo = true; const n = d.n;
  for (let i = 0; i < 300; i++) d.step(DT); ok('건물: 맞기 전에는 그대로', d.audit().standing === n && d.orphans === 0, n + '조각');
  for (const t of [[-16.6, 1.9, 3.1], [6, 2.4, .8], [-7, 3, .8], [20, 1.5, 9], [3, 1, .8], [20.5, 1.2, 9]]) { d.fire({ from: [0, 8, 45], to: t, time: 1.6, power: 1.2 }); for (let i = 0; i < 240; i++) d.step(DT); } for (let i = 0; i < 900; i++) d.step(DT);
  const a = d.audit(); ok('조각이 사라지지 않음', a.pieces >= n, n + ' → ' + a.pieces + '조각(부스러기 포함)'); ok('모두 안착', a.falling === 0 && a.settled > 100, '안착 ' + a.settled + ' · 떨어지는 중 ' + a.falling); ok('공중에 뜬 조각 0 · 땅속 0', a.floating === 0 && a.belowGround === 0, '가장 큰 틈 ' + a.maxGap.toFixed(3) + 'm'); d.reset(); ok('다시 세우기', d.audit().standing === n, n + '조각');
}
console.log(bad ? '\n실패 ' + bad + '건' : '\n모두 통과'); process.exit(bad ? 1 : 0);
