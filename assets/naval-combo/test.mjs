/* 해전 물리 수치 검사(그림 없이). 실행: node assets/naval-combo/test.mjs   하나라도 어긋나면 종료 코드 1 */
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url); for (const f of ['cloth', 'buoyancy', 'debris']) need('../physics-lite/' + f + '.js');
const { NavalShip, Armor, Chips, Shots, Fleet, ROLL_LIMIT } = await import('./naval-physics.js'); const U = globalThis.UsanPhysics, DT = 1 / 60, D = 180 / Math.PI;
let bad = 0; const ok = (n, pass, note) => { if (!pass) bad++; console.log((pass ? '통과 ' : '실패 ') + n + ' · ' + note); };

/* 1 롤: 최대 파고 × 여덟 침로 × 바람 0 · 12 · 24 m/s × 10분, 6초마다 일제사격 반동 */
for (const id of ['pequod', 'galleon', 'trireme']) {
  let R = 0, P = 0, H = 0, stop = 0, rms = 0, n = 0, lo = 99; for (let h = 0; h < 8; h++) for (const w of [0, 12, 24]) {
    const sea = new U.Waves({ level: 1, dir: .25 }), wind = new U.Wind({ dir: 0, speed: w, gust: .5 }), spray = new U.Spray(600, 200), s = new NavalShip(id, { heading: h * Math.PI / 4 }); let r0 = 0;
    for (let i = 0; i < 36000; i++) { sea.step(DT); wind.step(DT); if (i % 360 === 0) s.kick(i % 720 ? 1 : -1, id === 'galleon' ? .05 : .03); s.step(DT, sea, spray, wind); if (i < 300) continue; const a = Math.abs(s.roll) * D; r0 = Math.max(r0, a); rms += a * a; n++; P = Math.max(P, Math.abs(s.pitch) * D); H = Math.max(H, Math.abs(s.y)); if (!isFinite(s.roll + s.y + s.pitch)) R = 999; }
    R = Math.max(R, r0); lo = Math.min(lo, r0); stop += s.stop;
  }
  ok('롤 ' + id, R <= ROLL_LIMIT && lo > 2, `최대 ${R.toFixed(1)}°(상한 ${ROLL_LIMIT}°) · 평균 제곱근 ${Math.sqrt(rms / n).toFixed(1)}° · 피치 ±${P.toFixed(1)}° · 히브 ±${H.toFixed(1)}m · 안전 멈춤 ${stop}회 / ${n}걸음`);
}
/* 2 함대: 30분 동안 풍향을 계속 바꿔도 부딪치지 않고 자리를 지킨다 */
{
  const sea = new U.Waves({ level: 1 }), wind = new U.Wind({ speed: 12 }), sp = new U.Spray(600, 200), ships = ['pequod', 'galleon', 'trireme'].map((id, i) => new NavalShip(id, { x: (1 - i) * 60 })), f = new Fleet(ships, { stations: [[32, -56], [0, 0], [-32, 52]] }); let near = 1e9, far = 0, roll = 0, rel = 0;
  for (let i = 0; i < 108000; i++) { if (i % 7200 === 0) wind.dir += 1.3; sea.dir = wind.dir; sea.step(DT); wind.step(DT); f.step(DT, wind, sea, sp); if (i < 1800) continue; for (let a = 0; a < 3; a++) { roll = Math.max(roll, Math.abs(ships[a].roll) * D); for (let b = a + 1; b < 3; b++) { const d = Math.hypot(ships[a].x - ships[b].x, ships[a].z - ships[b].z); near = Math.min(near, d); far = Math.max(far, d); } } }
  ok('함대 30분', near > 24 && far < 170 && roll <= ROLL_LIMIT, `가장 가까운 거리 ${near.toFixed(0)}m · 가장 먼 거리 ${far.toFixed(0)}m · 롤 최대 ${roll.toFixed(1)}°`);
}
/* 3 뱃전: 세워 두면 그대로, 맞으면 부서지고, 밖으로 나간 널은 물에 닿고, 수리하면 모두 돌아온다 */
{
  const L = 33, g = { L, u0: .1, u1: .9, x: u => -L / 2 + L * u, half: u => 4.3 * (1 - Math.pow(Math.abs(u * 2 - 1), 4) * .7), sheer: () => 2.6, deck: () => 1.5 }, a = new Armor(g), n = a.d.built; a.d.todo = true; let out = 0; for (let i = 0; i < 300; i++) a.step(DT, () => out++);
  ok('난간널: 맞기 전에는 그대로', a.standing === 1 && a.d.orphans === 0 && out === 0, n + '조각'); const sea = new U.Waves({ level: 1 }), w = new U.Wind({}), ch = new Chips(300); let wet = 0; ch.onSplash = () => wet++; let k = 0;
  for (let t = 0; t < 36000; t++) { if (t % 200 === 0) { const u = .15 + (k++ * .137 % .7); a.hit(g.x(u), 2.9, (k & 1 ? 1 : -1) * g.half(u), 1.3, 1.2, [0, -.1, k & 1 ? -1 : 1]); } sea.step(DT); a.step(DT, (d, i) => { out++; const q = i * 3; ch.add(d.p[q], d.p[q + 1] + 3, d.p[q + 2], d.v[q], d.v[q + 1], d.v[q + 2], .7, .14, .035, 4); }); ch.step(DT, sea, w, null); }
  ok('난간널 10분 포격', out > 200 && wet > 200 && a.repairs > 2 && a.d.n <= a.d.max, `배를 떠난 널 ${out} · 물에 떨어짐 ${wet} · 응급 수리 ${a.repairs}회 · 조각 수 ${a.d.n}/${a.d.max}`); ok('나뭇조각 수 제한', ch.alive <= ch.cap, ch.alive + '/' + ch.cap);
}
console.log(bad ? '\n실패 ' + bad + '건' : '\n모두 통과'); process.exit(bad ? 1 : 0);
