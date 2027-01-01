/* 병력 500기의 움직임. 회피와 대열은 physics-lite 의 Boids, 행동은 ride.js, 걸음은 horse-rig.js. three.js 를 모른다(검사 도구가 같은 코드를 돌린다)
   속도 차이  사람마다 ① 지금 행동의 빠르기(PACE) ② 저마다 다른 박자로 앞서고 뒤처지는 물결 을 대열 자리에 더한다. 실제 속도는 Boids 가 회피와 함께 푼다
   접지  앞줄 기병의 발굽은 닿은 순간의 땅 자리를 기억해 떼는 순간까지 그 자리에 둔다(미끄러짐 0). 높이는 언제나 terrain.height() */
import { V, M, rng, clamp, sat, mix, ss } from '../../assets/characters-aaa/src/math.js';
import { BONES } from '../../assets/characters-aaa/src/rig.js';
import { actor } from '../../assets/characters-aaa/src/build.js';
import { HBONES, HB, J, LEGS, GAIT, TOE, HEEL, habit, legPhase, footCycle, hoofFrame, trunk, solveHorse } from './horse-rig.js';
import { Rider, RIDE_STATES, PACE } from './ride.js';
import { seatFrame } from './far.js';
import { horseDNA } from './horse-mesh.js';
import { roster, ARMY, HEROES } from './roster.js';
import { LOOP, height } from './terrain.js';
export const SPEED = 10.4, TYPES = { cavalry: { r: 1.2, m: 7, walk: 4, run: SPEED, acc: 7.5, turn: 2.4, side: 5, gap: .5, stride: GAIT.stride, bob: 0 } };
/* 돌격로의 바위: x, z, 반지름 */
export const ROCKS = [[7, 118, 2.3], [-24, 212, 3.0], [30, 262, 2.6], [-5, 335, 1.9], [19, 448, 3.2], [-31, 508, 2.2], [3, 590, 2.7], [41, 640, 2.4], [-46, 86, 2.6]];
/* 무리: 열, 줄, 가운데의 좌우 자리, 앞줄 무리에서 뒤로 떨어진 거리, 빠르기 */
const BANDS = [[8, 5, -27, 9, .99], [8, 5, 28, 7, 1.0], [10, 5, -3, 19, 1.01], [8, 6, -52, 19, .985], [8, 6, 53, 22, .99], [9, 6, -25, 30, 1.0], [9, 6, 25, 32, .995], [9, 5, -1, 40, 1.005], [7, 6, -74, 33, .99], [7, 6, 75, 37, 1.0], [10, 6, -48, 45, .98]];
export class Troop {
  constructor(Boids, o) {
    o = o || {}; this.n = o.n || ARMY; this.heroN = Math.min(HEROES, o.heroes === undefined ? HEROES : o.heroes); this.time = 0; this.wraps = 0; const all = roster(this.n), D = all.slice(0, this.n), B = this.b = new Boids({ max: this.n, types: TYPES, seed: 5 }); this.groups = []; this.watch = all.slice(this.n); this.active = this.heroN; const z0 = 40;
    const put = (c, n, x, back, sp, gap) => { const g = B.addFormation({ type: 'cavalry', count: n, cols: c, x, z: z0 - back, heading: 0, gap }); g.v = SPEED; g.speed = SPEED * sp; g.sp = sp; g.x0 = x; g.back = back; this.groups.push(g); return g; }; put(10, HEROES, 0, 0, 1, .95); let left = this.n - HEROES; for (const [c, r, x, b, s] of BANDS) { const k = Math.min(left, c * r); if (k > 0) put(c, k, x, b, s); left -= k; } if (left > 0) put(10, left, 0, 84, 1);
    for (const [x, z, r] of ROCKS) for (const k of [-1, 0, 1]) B.addCircle(x, z + k * LOOP, r + .35);
    this.P = D.map((d, k) => { const r = rng(d.seed, '말타기'), h = horseDNA(d.seed, d.rank === 'tumen' ? { coat: 6, cloth: '#5b1c1f' } : undefined), p = { k, d, h, size: h.size, habit: habit(rng(d.seed, '걸음')), hero: k < this.heroN, beat: r.i(4), amp: r.f(1.1, 2.9), om: r.f(.28, .66), ph0: r() * 9, amp2: r.f(.4, 1.1), om2: r.f(.9, 1.6), slip: 0, sx: B.sx[k] + r.s(k < HEROES ? .5 : 1.2), sz: B.sz[k] + r.s(k < HEROES ? .9 : 2.0), x: 0, z: 0, yaw: 0, v: SPEED, bank: 0, lod: 0, rider: null, dist: 0, dust: r() }; p.ph = p.habit.phase; if (k < HEROES) { const col = k % 10, row = (k / 10) | 0; p.sz += row === 0 ? 4.2 - Math.abs(col - 4.5) * 1.15 : 0; p.amp *= .62; if (k === 4) { p.sz += 2.2; p.amp *= .5; } } B.sx[k] = p.sx; B.sz[k] = p.sz; B.x[k] += r.s(.3); B.vz[k] = SPEED; return p; });
    this.ready = false;
  }
  /* acts: 원경 차림마다의 본보기 몸(far.js). 앞줄은 저마다 자기 몸을 쓴다 */
  seat(acts, kindOf) { for (const p of this.P) { const own = p.hero, a = own ? actor(p.d) : null, c = own ? Object.assign(a, { d: p.d }) : Object.assign({}, acts[kindOf(p.d)], { d: p.d }); p.act = c; const lock = p.d.flag ? 'carry' : null; p.rider = new Rider(c, { lock }); const r = p.rider; r.si = r.pi = RIDE_STATES.indexOf(r.state); if (own) { p.hb = new Float32Array(HBONES * 16); p.rb = new Float32Array(BONES * 16); p.plant = LEGS.map(() => ({ down: false, x: 0, z: 0, rx: 0, rz: 0, t: 0 })); p.scale = p.d.height / p.size; p.contact = LEGS.map(() => ({ x: 0, y: 0, z: 0, hit: 0, off: 0 })); } } this.ready = true; }
  get lead() { return this.groups[0]; }
  step(dt) {
    const B = this.b, P = this.P, G = this.groups, L = G[0]; this.time += dt; const t = this.time; this.wrapped = 0;
    if (L.z > LOOP) { for (const g of G) { g.z -= LOOP; g.tz -= LOOP; } for (let k = 0; k < B.n; k++) { B.z[k] -= LOOP; } B.bn = -1; this.wraps++; this.wrapped = LOOP; for (const p of P) if (p.hero && p.plant) for (const q of p.plant) q.z -= LOOP; }
    for (const g of G) { const zz = g.z + 60, cx = 5.5 * Math.sin((g.z + this.wraps * 0) * Math.PI * 2 / LOOP * 2); g.tx = g.x0 + cx; g.tz = zz + 140; g.going = true; const behind = L.z - g.back - g.z; g.speed = SPEED * (g === L ? 1 : clamp(1 + behind * .03, .90, 1.12)); }
    for (const p of P) { const k = p.k, r = p.rider, pace = r ? PACE[r.state] - 1 : 0; p.slip += (pace * SPEED * .62 - p.slip * .40) * dt; B.sz[k] = p.sz + p.slip + p.amp * Math.sin(t * p.om + p.ph0) + p.amp2 * Math.sin(t * p.om2 + p.ph0 * 2.1); B.sx[k] = p.sx + .55 * Math.sin(t * p.om * .8 + p.ph0 * 3); }
    B.step(dt);
    for (const p of P) { const k = p.k, yaw = B.h[k], v = Math.hypot(B.vx[k], B.vz[k]), dy = yaw - p.yaw; p.v += (v - p.v) * Math.min(1, dt * 10); const dx = B.x[k] - p.x, dz = B.z[k] - (p.z - this.wrapped), d = p.dist ? clamp(dx * Math.sin(yaw) + dz * Math.cos(yaw), 0, .8) : v * dt; p.x = B.x[k]; p.z = B.z[k]; p.turn = (p.turn || 0) + ((Math.abs(dy) < 1 ? dy / dt : 0) - (p.turn || 0)) * Math.min(1, dt * 4); p.yaw = yaw; p.bank += (clamp(-p.turn * .22, -.16, .16) - p.bank) * Math.min(1, dt * 3); p.dist += d; p.ph += d / (GAIT.stride * p.size); if (p.ph >= 1) { p.ph -= 1; p.beat = (p.beat + 1) & 3; }
      const r = p.rider; if (r) { r.danger = sat(.75 - (L.z + 4 - p.z) / 90); const s = r.state; r.tick(dt); if (r.state !== s) { r.pi = r.si; r.si = RIDE_STATES.indexOf(r.state); } } }
    if (this.ready) for (const p of P) if (p.hero && p.k < this.active) this.hero(p, dt);
  }
  /* 앞줄 한 기: 발굽 자리 → 말 뼈 → 안장 → 기수 뼈. 뿌리 좌표 = 땅에 선 말의 발밑(크기 p.size) */
  hero(p, dt) {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), S = p.size, at = (x, z) => [p.x + (c * x + s * z) * S, p.z + (-s * x + c * z) * S], hf = height(...at(0, .45)), hb = height(...at(0, -.5)), hl = height(...at(.3, 0)), hr = height(...at(-.3, 0)), hy = (hf + hb) / 2; p.y = hy; const tilt = -Math.atan2(hf - hb, .95 * S), bank = Math.atan2(hl - hr, .6 * S) * .6 + p.bank; p.tilt = tilt;
    const h = p.habit, T = GAIT.stride * h.duty, F = []; p.stance = 0;
    LEGS.forEach((n, i) => { const sd = n[1] === 'L' ? 1 : -1, fr = n[0] === 'F', r = fr ? J.F[3] : J.H[4], bx = r[0] * sd * .78, bz = r[2] + (fr ? .03 : .05); let q = p.ph - legPhase(i, h); q -= Math.floor(q); const cy = footCycle(fr, q, T, h), pl = p.plant[i], ct = p.contact[i]; ct.hit = ct.off = 0; let x = bx, z = bz + cy.z, y = 0;
      if (cy.down) { if (!pl.down) { const w = at(bx, z); pl.down = true; pl.x = w[0]; pl.z = w[1]; ct.hit = 1; } const dx = (pl.x - p.x) / S, dz = (pl.z - p.z) / S; x = c * dx - s * dz; z = s * dx + c * dz; const e = Math.hypot(x - bx, z - bz - cy.z); if (e > .22) { /* 떠밀려 너무 벌어지면 다시 딛는다 */ const w = at(bx, bz + cy.z); pl.x = w[0]; pl.z = w[1]; x = bx; z = bz + cy.z; } p.stance++; }
      else { if (pl.down) { const dx = (pl.x - p.x) / S, dz = (pl.z - p.z) / S; pl.rx = c * dx - s * dz - x; pl.rz = s * dx + c * dz - z; pl.down = false; ct.off = 1; if (Math.hypot(pl.rx, pl.rz) > .5) pl.rx = pl.rz = 0; } const e = 1 - ss(0, .55, cy.u); x += pl.rx * e; z += pl.rz * e; }
      const w = cy.down ? [pl.x, pl.z] : at(x, z), g = height(w[0], w[1]); y = (g - hy) / S + cy.y; const gs = .12, sl = -Math.atan((height(w[0] + s * gs, w[1] + c * gs) - height(w[0] - s * gs, w[1] - c * gs)) / (2 * gs)); ct.x = w[0]; ct.z = w[1]; ct.y = g; ct.lift = cy.y * S; F.push(hoofFrame(x, y, z, cy.a, sl, 0)); });
    /* 비탈에서 다리가 모자라면 몸을 조금 낮춘다 */
    const o = { tilt, bank, turn: clamp(p.turn * .25, -.3, .3), sway: clamp(-p.turn * .5, -.5, .5), rear: p.rider.state === 'retreat' ? p.rider.blend * .55 : p.rider.prev === 'retreat' ? (1 - p.rider.blend) * .55 : 0, sink: p.sink || 0 }; let K = trunk(p.ph, h, o), info = p.info = p.info || {}; solveHorse(K, F, p.hb, info); if (info.miss > .0005) { for (let k = 0; k < 3 && info.miss > .0005; k++) { o.sink += info.miss * 1.8 + .003; K = trunk(p.ph, h, o); solveHorse(K, F, p.hb, info); } } p.sink = o.sink * Math.exp(-dt * 5); p.F = F; p.K = K;
    const b = K[HB.body], q = seatFrame(b, p.scale), pit = Math.atan2(-b.z[1], b.z[2]) - tilt * .35; p.seat = q; p.ri = p.ri || {}; p.rider.pose(p.ph, b.p[1] - J.body[1] + .062, pit, p.rb, p.ri);
  }
}
