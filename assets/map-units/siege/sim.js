/* 카르타고 공성전 · 계산. 성벽 붕괴(physics-lite/debris.js)와 군중(physics-lite/boids.js)을 1/60초씩 굴려 시각표로 적는다
   화면은 이 표만 읽으므로 앞뒤로 마음껏 되감아도 같은 그림이고, 재생하는 동안 물리에 드는 시간이 없다
   three.js 를 모른다. 일꾼과 node(tools/check-siege.mjs) 가 같은 코드를 쓴다 */
import './env.js';
import '../surface.js';
import '../../physics-lite/boids.js';
import '../../physics-lite/debris.js';
import { K, OX, OZ, DUR, HZ, DHZ, mx, mz, ux, uz, LINE, WALL, GROUPS, S, SI, SHOTS, target } from './plan.js';
const { Boids, Debris } = globalThis.UsanPhysics, { sin, cos, hypot, min, max, abs, PI, exp } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, DT = 1 / 60;
const rnd = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export { F } from "./layout.js"; import { F } from "./layout.js";   /* 한 사람 한 칸의 값: x z y 방향 속도 걸음몫 상태 앞상태 바뀐시각 기욺x 기욺z */

/* o: { sf: Surface, people: [{speed, courage, stride, height, leader, load, a, b}] 병사 차례대로, shots: [{t, hit, from:[m], to:[m]}], houses: [{x,z,r}] 칸, boxes: [{x,z,hx,hz,yaw}] m, tracks: [{r, p: Float32Array(x,z 를 HZ 마다), on?}] m } */
export class SiegeSim {
  constructor(o) {
    this.o = o; const sf = this.sf = o.sf, self = this; this.t = 0; this.step_ = 0; this.r = rnd(77); this.gy = (X, Z) => sf.height(ux(X), uz(Z)) * K;
    /* ── 성벽 ── */
    const d = this.d = new Debris({ max: 1500, groundY: this.gy, dust: 8, seed: 5 }), W = WALL, seg = (k, P, Q, g) => { const ex = (Q[0] - P[0]) * K, ez = (Q[1] - P[1]) * K, L = hypot(ex, ez), cut = W.towerR * .93, b = d.buildWall({ x: mx((P[0] + Q[0]) / 2), z: mz((P[1] + Q[1]) / 2), yaw: Math.atan2(-ez, ex), length: L - cut * 2, height: W.height, thick: W.thick, block: W.block, course: W.course, gate: g }); d.buildings[b].name = k; };
    seg('AB', LINE.B, LINE.A, { x: -.3, w: 3.6, h: 3.5 }); seg('BC', LINE.C, LINE.B); seg('CD', LINE.D, LINE.C);
    for (const k of 'ABCD') { const b = d.buildTower({ x: mx(LINE[k][0]), z: mz(LINE[k][1]), radius: W.towerR, height: W.towerH, course: W.course, around: W.around, pole: false }); d.buildings[b].name = k; }
    this.gone = []; d.take = i => { this.gone.push(d.p[i * 3], d.p[i * 3 + 1], d.p[i * 3 + 2]); Debris.prototype.take.call(d, i); }; d.ready(); this.gone.length = 0; this.tries = new Uint8Array(1500); d.settle = i => { for (let k = 0; k < 5; k++) { const g = d.gap(i); if (g > .001) d.p[i * 3 + 1] -= min(g, .3); else if (g < -.06) d.p[i * 3 + 1] += min(-g - .04, .12); else break; } const u = this.tip(i); if (u && this.tries[i]++ < 9) { const a = i * 3, k = .55 + .10 * (this.tries[i] % 16); d.v[a] = u[0] * k; d.v[a + 1] = .35; d.v[a + 2] = u[1] * k; d.w[a] = u[1] * 1.9; d.w[a + 2] = -u[0] * 1.9; d.quiet[i] = 0; d.age[i] = .4; return; } Debris.prototype.settle.call(d, i); }; this.built = d.n; d.onLand = (x, z, r) => { self.lands.push([self.t, x, self.gy(x, z), z, r]); if (r > .75) self.near(x, z, 3.2, .5); };
    this.hits = []; this.lands = []; this.keys = Array.from({ length: 1500 }, () => []); this.born = new Float32Array(1500).fill(-1); this.shots = o.shots.slice().sort((a, b) => a.hit - b.hit); this.si = 0; this.stat = { floating: 0, lost: 0, under: 0, maxFalling: 0, maxGap: 0, unsupported: 0 }; this.seen = this.built;
    for (let i = 0; i < d.n; i++) this.key(i);
    /* ── 군중 ── */
    /* 세 갈래 빠르기(걷기·달리기·천천히). 몸 크기는 모두 보병이다 */
    const T = { r: .46, m: 1, walk: 1.7, run: 3.4, acc: 9, turn: 6, side: 0, gap: .42, stride: 1.5, bob: 0 }, b = this.b = new Boids({ max: 620, seed: 11, types: { infantry: T, cavalry: Object.assign({}, T, { walk: 2.55, run: 4.6 }), chariot: Object.assign({}, T, { walk: 1.0 }) } }); this.G = {}; let n = 0; for (const g of GROUPS) { const q = this.G[g.id] = b.addFormation({ type: 'infantry', count: g.n, cols: g.cols, x: mx(g.at[0]), z: mz(g.at[1]), heading: g.h, team: g.team }); q.def = g; q.mode = 'march'; q.from = n; n += g.n; } this.n = b.n;
    this.rise = []; this.blocks(); for (const h of o.houses) b.addCircle(mx(h.x), mz(h.z), h.r * K); for (const q of o.boxes) b.addBox(q.x, q.z, q.hx, q.hz, q.yaw); this.tr = o.tracks.map(t => ({ t, c: b.addCircle(t.p[0], t.p[1], t.r) }));
    const A = n => new Float32Array(this.n).fill(n || 0); this.y = A(); this.yaw = A(); this.ph = A(); this.st = new Uint8Array(this.n); this.ps = new Uint8Array(this.n); this.ts = A(-9); this.lock = A(-1); this.duck = A(-1); this.run = A(-1); this.ox = A(); this.oz = A(); this.ex = A(); this.ez = A(); this.back = A(-1); this.hs = A(); this.hz = A(); this.cr = A(-1); this.pick = A(-1); this.calm = A(); this.off = A(); this.vy = A(); /* 실제로 옮겨 간 빠르기: 떠밀린 것까지 센다. 걸음과 자세는 이 값을 따른다 */ this.ax = A(); this.az = A(); this.qx = Float32Array.from(b.x); this.qz = Float32Array.from(b.z); this.way = new Array(this.n).fill(null);
    this.rr = Array.from({ length: this.n }, (_, i) => rnd(1000 + i * 17)); for (let i = 0; i < this.n; i++) { this.jit(i, b.sx[i], b.sz[i]); this.ph[i] = this.rr[i](); this.yaw[i] = b.h[i]; this.y[i] = this.gy(b.x[i], b.z[i]); this.st[i] = this.ps[i] = b.group[i] === 7 ? SI.idle : SI.march; }
    this.frames = new Float32Array(this.n * F * (DUR * HZ + 1)); this.fn = 0; this.ev = 0; this.cont = 0; this.orders(); this.write();
  }
  /* 제자리에서 사람마다 조금씩 어긋난다: 자로 그은 줄이 아니다 */
  jit(i, x, z) { const r = this.rr[i], b = this.b, w = .05 + .17 * (1 - this.o.people[i].courage) + .05 * r(); this.hs[i] = b.sx[i] = x + (r() - .5) * 2 * w; this.hz[i] = b.sz[i] = z + (r() - .5) * 2.4 * w + Math.sin(x * .9 + b.group[i] * 2) * .16; }
  /* 서 있는 성벽은 길을 막고, 밑동이 무너지면 길이 열린다 */
  blocks() {
    const d = this.d, b = this.b; this.gates = []; for (const q of d.buildings) { const ids = []; for (let i = q.from; i < q.to; i++) ids.push(i); if (q.kind === 'tower') { this.gates.push({ o: b.addCircle(q.x, q.z, WALL.towerR), ids: ids.filter(i => d.p0[i * 3 + 1] < this.gy(q.x, q.z) + 2.2) }); continue; }
      const low = ids.filter(i => d.p0[i * 3 + 1] < this.gy(q.x, q.z) + 2.2), c = d.R[q.from * 9], s = -d.R[q.from * 9 + 2], m = new Map(); for (const i of low) { const lx = (d.p0[i * 3] - q.x) * c - (d.p0[i * 3 + 2] - q.z) * s, k = Math.floor(lx / 2.2); if (!m.has(k)) m.set(k, { ids: [], a: 9e9, b: -9e9 }); const e = m.get(k); e.ids.push(i); e.a = min(e.a, lx - d.e[i * 3]); e.b = max(e.b, lx + d.e[i * 3]); }
      for (const e of m.values()) { const l = (e.a + e.b) / 2; this.gates.push({ o: b.addBox(q.x + l * c, q.z - l * s, (e.b - e.a) / 2, WALL.thick / 2, Math.atan2(s, c)), ids: e.ids }); } }
  }
  openGaps() { for (const g of this.gates) if (g.o.on) { let c = 0; for (const i of g.ids) if (this.d.state[i] === 0) c++; if (c < g.ids.length * .30) { g.o.on = false; g.t = this.t; } } }
  /* ── 명령표 ── 시각이 되면 부대에 명령을 낸다 */
  orders() {
    const g = this.G, go = (q, x, z, o) => { q.mode = o && o.mode || 'march'; q.type = 0; this.b.march(q, mx(x), mz(z), { run: o && o.run, face: o && o.face }); if (o && o.v) q.speed = o.v; }, E = PI / 2, W = -PI / 2;
    /* 줄을 지킨 채 미끄러지듯 옮기기: 앞을 본 채로 물러서거나 조금씩 다가간다 */
    const slide = (q, x, z, v, mode) => { q.going = false; q.v = 0; q.slide = [mx(x), mz(z), v]; q.mode = mode; };
    /* 한 사람씩 길목을 지나 새 대형의 제자리로 달려간다(성문, 무너진 틈) */
    const rush = (q, x, z, h, cols, pts, wide, mode) => { this.reslot(q, cols); const b = this.b; q.going = false; q.v = 0; q.slide = null; q.th = null; q.type = 1; q.mode = mode; q.x = mx(x); q.z = mz(z); q.h = h; const P = pts.map(p => [mx(p[0]), mz(p[1])]); for (let i = q.from; i < q.from + q.count; i++) { const r = this.rr[i], lane = clamp(this.hs[i] / max(1, q.half), -1, 1) * wide * (.75 + .25 * r()) * (h > 0 ? 1 : 1); this.way[i] = { P, k: 0, lane, go: this.t + r() * .5 + (1 - this.o.people[i].courage) * .7 }; } };
    this.L = [[0, () => { go(g.c1, -15.55, -4.0, { face: E }); go(g.c2, -15.9, .75, { face: E }); go(g.c3, -15.4, -8.7, { face: E }); go(g.bow, -18.1, -1.9, { face: E }); go(g.sup, -20.6, 1.9, { face: E, mode: 'carry', v: 1.15 }); go(g.d1, -13.25, -3.7, { face: W }); g.d2.mode = 'hold'; g.d3.mode = 'hold'; }],
      [10.6, () => { g.c2.mode = g.c3.mode = 'hold'; g.bow.mode = 'shoot'; }],
      [11.2, () => { go(g.c1, -14.55, -3.9, { run: true, mode: 'charge', face: E }); go(g.d1, -13.55, -3.8, { run: true, mode: 'charge', face: W }); }],
      [13.2, () => { g.c1.mode = g.d1.mode = 'fight'; }], [16.5, () => { go(g.sup, -22.0, 3.3, { mode: 'carry', v: 1.1 }); }],
      [20, () => { slide(g.c1, -14.15, -3.85, .25, 'fight'); slide(g.d1, -13.05, -3.75, .3, 'fight'); }],
      [25.8, () => { rush(g.d1, -9.75, -1.55, W, 8, [[-11.35, -3.55], [-10.62, -2.70], [-9.9, -2.05]], .95, 'fallback'); }], [26.6, () => { slide(g.c1, -15.0, -3.9, .75, 'hold'); go(g.sup, -20.4, 2.4, { mode: 'carry', v: 1.1, face: E }); }],
      [30, () => { slide(g.c2, -14.15, .5, .5, 'creep'); slide(g.c3, -14.9, -7.9, .4, 'creep'); }],
      [36.5, () => { g.c2.mode = g.c3.mode = 'hold'; g.d1.mode = 'hold'; }],
      [45.0, () => { rush(g.c2, -10.55, .1, E, 9, [[-12.6, .1]], 4.0, 'charge'); }], [45.6, () => { this.reslot(g.d2, 10); g.d2.type = 0; slide(g.d2, -8.35, .15, .5, 'fight'); }],
      [47.0, () => { rush(g.c1, -13.5, -.2, E, 10, [[-14.6, -1.6]], 4.5, 'charge'); g.bow.mode = 'hold'; }], [48.6, () => { rush(g.c3, -14.6, -4.6, E, 12, [], 5, 'charge'); }],
      [50.0, () => { g.c2.mode = 'fight'; slide(g.c2, -10.0, .1, .5, 'fight'); }],
      [54.0, () => { slide(g.d2, -7.4, .3, .7, 'fallback'); }], [55.2, () => { slide(g.c2, -9.4, .12, .45, 'fight'); }], [56.5, () => { g.c1.mode = 'hold'; g.c3.mode = 'hold'; slide(g.c1, -12.9, -.1, .6, 'hold'); }], [59, () => { g.c2.mode = 'hold'; }]].sort((a, b) => a[0] - b[0]);
  }
  /* 줄 다시 세우기: 지금 서 있는 차례를 지켜 가까운 자리로 옮긴다 */
  reslot(g, cols) { const b = this.b, c = cos(g.h), s = sin(g.h), q = []; for (let i = g.from; i < g.from + g.count; i++) { const dx = b.x[i] - g.x, dz = b.z[i] - g.z; q.push([i, dx * c - dz * s, dx * s + dz * c]); } const rows = Math.ceil(g.count / cols), sp = 1.34; q.sort((a, e) => e[2] - a[2]); for (let r = 0; r < rows; r++) { const l = q.slice(r * cols, (r + 1) * cols).sort((a, e) => a[1] - e[1]); l.forEach((e, k) => { const i = e[0]; this.jit(i, (k - (l.length - 1) / 2) * sp, ((rows - 1) / 2 - r) * sp); }); } g.half = cols * sp / 2; g.depth = rows * sp / 2; }
  /* ── 놀람: 돌이 꽂히거나 벽이 무너진 자리 둘레 ── 가까우면 물러서거나 달아나고, 멀면 몸을 낮춘다. 담력이 모자랄수록 크게 */
  shock(x, z, R, pow) {
    const b = this.b; for (let i = 0; i < this.n; i++) { const dx = b.x[i] - x, dz = b.z[i] - z, D = hypot(dx, dz); if (D > R * 2.4) continue; const p = this.o.people[i], r = this.rr[i], late = .08 + r() * .45 + D * .012, fear = pow * (1.25 - p.courage) * (1 - D / (R * 2.4));
      if (D < R && this.run[i] < this.t) { const k = (R - D) * (.55 + .5 * r()) + .8, a = (r() - .5) * 1.1, c = cos(a), s = sin(a), l = D || 1; this.ex[i] = (dx * c - dz * s) / l * k; this.ez[i] = (dx * s + dz * c) / l * k; this.run[i] = this.t + late + 1.5 + r() * 1.3; this.back[i] = this.t + late; }
      else if (fear > .16 + r() * .35) { this.duck[i] = max(this.duck[i], this.t + late + 1.1 + fear * 3 + r()); this.calm[i] = this.t + late; } }
    b.push(x, z, R * .7, 1.6 * pow);
  }
  near(x, z, R, pow) { const b = this.b; for (let i = 0; i < this.n; i++) { const dx = b.x[i] - x, dz = b.z[i] - z, D = hypot(dx, dz); if (D > R) continue; const l = D || 1; if (this.run[i] < this.t) { this.ex[i] = dx / l * (R - D + 1.2); this.ez[i] = dz / l * (R - D + 1.2); this.run[i] = this.t + 1.2; this.back[i] = this.t; } b.hitLean(i, dx / l, dz / l, .45 * pow); } }
  /* 닿은 점들이 무게중심을 둘러싸는가. 아니면 넘어갈 쪽(단위 벡터)을 돌려준다 */
  tip(i) { const d = this.d, a = i * 3, r = i * 9, R = d.R, e = d.e, C = []; for (let c = 0; c < 147; c++) { const sx = (c % 7 - 3) / 3 * e[a], sy = ((c / 7 | 0) % 3 - 1) * e[a + 1], sz = ((c / 21 | 0) - 3) / 3 * e[a + 2], x = R[r] * sx + R[r + 3] * sy + R[r + 6] * sz, y = d.p[a + 1] + R[r + 1] * sx + R[r + 4] * sy + R[r + 7] * sz, z = R[r + 2] * sx + R[r + 5] * sy + R[r + 8] * sz; if (y - d.top(d.p[a] + x, y + .34, d.p[a + 2] + z, i) < .09) C.push([x, z]); } if (!C.length) return null; let w = null, b = -.05 - .05 * max(e[a], e[a + 2]); for (let k = 0; k < 12; k++) { const g = k * PI / 6, ux_ = cos(g), uz_ = sin(g); let m = -9; for (const q of C) m = max(m, q[0] * ux_ + q[1] * uz_); if (m < b) { b = m; w = [ux_, uz_]; } } return w; }
  /* (x, z) 에 발 높이 y 로 선 몸(무릎 · 허리 · 가슴)이 무너진 돌 속에 들어가는가 */
  inStone(x, y, z) { const d = this.d, c0 = Math.floor(x / .5), c1 = Math.floor(z / .5); for (let cx = c0 - 1; cx <= c0 + 1; cx++) for (let cz = c1 - 1; cz <= c1 + 1; cz++) for (let t = d.head[d.cellKey(cx, cz)]; t >= 0; t = d.nNext[t]) { const j = d.nOwn[t]; if (d.nCx[t] !== cx || d.nCz[t] !== cz || d.state[j] === 1 || d.nTop[t] < y + .3 || d.nBot[t] > y + 1.5) continue; for (const k of [.45, .95, 1.4]) if (d.inside(j, x, y + k, z, .02)) return j + 1; } return 0; }
  key(i) { const d = this.d, a = i * 3, q = i * 4; this.keys[i].push(this.t, d.p[a], d.p[a + 1], d.p[a + 2], d.q[q], d.q[q + 1], d.q[q + 2], d.q[q + 3]); }
  /* ── 한 걸음 1/60초 ── */
  step() {
    const t = this.t, b = this.b, d = this.d; while (this.ev < this.L.length && this.L[this.ev][0] <= t) this.L[this.ev++][1]();
    const was = d.state.slice(0, d.n);   /* 맞기 전의 상태. 맞은 돌은 그 자리에 있던 마지막 시각을 꼭 적는다 */
    /* 투석 명중 */
    while (this.si < this.shots.length && this.shots[this.si].hit <= t) { const s = this.shots[this.si++], dx = s.to[0] - s.from[0], dy = s.to[1] - s.from[1], dz = s.to[2] - s.from[2], l = hypot(dx, dz) || 1, n0 = d.n, n = d.hit(s.to[0], s.to[1], s.to[2], s.r, s.pow, [dx / l * .93, -.36, dz / l * .93]); for (let i = n0; i < d.n; i++) this.born[i] = t; this.hits.push([t, s.to[0], s.to[1], s.to[2], s.pow, n]); this.shock(s.to[0], s.to[2], s.pow > 1.2 ? 12.5 : 6.5, s.pow); }
    d.step(DT);
    /* 방금 빠진 돌 둘레에서 받침이나 균형을 잃은 조각을 찾아 다시 깨운다. 허공에 남는 돌이 없게 하는 마지막 그물이다 */
    if (this.gone.length) { const g = this.gone; for (let i = 0; i < d.n; i++) { if (d.state[i] !== 2 || d.look[i]) continue; const a = i * 3, x = d.p[a], y = d.p[a + 1], z = d.p[a + 2]; for (let k = 0; k < g.length; k += 3) if (abs(g[k] - x) < 1.9 && abs(g[k + 2] - z) < 1.9 && g[k + 1] < y + .6) { if (d.gap(i) > .04 || this.tries[i] < 9 && this.tip(i)) { d.look[i] = 1; d.todo = true; } break; } } g.length = 0; }
    this.seen = max(this.seen, d.n);
    /* 움직이는 조각만 적는다. 떨어지기 시작할 때와 멈춘 순간은 반드시 적는다 */
    const tick = this.step_ % (60 / DHZ) === 0; for (let i = 0; i < d.n; i++) { const a = was[i], c = d.state[i]; if (c === 1 && (tick || a !== 1) || a === 1 && c !== 1) { if (a !== 1 && this.keys[i].length) { const k = this.keys[i], L = k.length; if (k[L - 8] < t - .05) k.push(t, k[L - 7], k[L - 6], k[L - 5], k[L - 4], k[L - 3], k[L - 2], k[L - 1]); } const s = this.t; this.t = t + DT; this.key(i); this.t = s; } }
    let act = 0; for (let i = 0; i < d.n; i++) if (d.state[i] === 1) act++; d.active = act; this.stat.maxFalling = max(this.stat.maxFalling, act);
    if (this.step_ % 15 === 0) this.openGaps(); if (this.step_ % 24 === 0 && this.si) for (let i = 0; i < d.n; i++) if (d.state[i] === 2 && !d.look[i] && this.tries[i] < 9 && this.tip(i)) { this.tries[i]++; d.look[i] = 1; d.todo = true; }
    /* 움직이는 병기 */
    for (const q of this.tr) { const p = q.t.p, k = min(p.length / 2 - 1.001, t * HZ), i = Math.floor(k), u = k - i; q.c.x = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * u; q.c.z = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * u; q.c.on = !q.t.on || t >= q.t.on[0] && t < q.t.on[1]; }
    /* 대열 안의 자리 = 제자리 + 놀라 비켜난 만큼 + 기어간 만큼 */
    for (const id in this.G) { const g = this.G[id]; if (g.slide) { const dx = g.slide[0] - g.x, dz = g.slide[1] - g.z, D = hypot(dx, dz), m = min(D, g.slide[2] * DT); if (D < .02) g.slide = null; else { g.x += dx / D * m; g.z += dz / D * m; } } const c = cos(g.h), s = sin(g.h); for (let i = g.from; i < g.from + g.count; i++) { const on = this.run[i] > t && this.back[i] <= t, k = on ? 1 : 0; this.ox[i] += (this.ex[i] * k - this.ox[i]) * min(1, DT * (on ? 5 : .75)); this.oz[i] += (this.ez[i] * k - this.oz[i]) * min(1, DT * (on ? 5 : .75)); const cw = this.st[i] === SI.crawl ? DT * .42 : 0; this.cr[i] = max(0, this.cr[i]) + cw; b.sx[i] = this.hs[i] + this.ox[i] * c - this.oz[i] * s; b.sz[i] = this.hz[i] + this.ox[i] * s + this.oz[i] * c + (g.going ? (this.cr[i] *= .995) : this.cr[i]);
      const w = this.way[i]; if (w && !on) { if (t < w.go) { const dx = b.x[i] - g.x, dz = b.z[i] - g.z; b.sx[i] = dx * c - dz * s; b.sz[i] = dx * s + dz * c; } else { const p = w.P[w.k]; if (!p) this.way[i] = null; else { const q = w.P[w.k + 1] || [g.x, g.z], pr = w.k ? w.P[w.k - 1] : [b.x[i], b.z[i]], hx = q[0] - pr[0], hz = q[1] - pr[1], l = hypot(hx, hz) || 1, tx = p[0] - hz / l * w.lane * -1, tz = p[1] + hx / l * w.lane * -1, dx = tx - g.x, dz = tz - g.z; b.sx[i] = dx * c - dz * s; b.sz[i] = dx * s + dz * c; if (hypot(b.x[i] - tx, b.z[i] - tz) < 1.1 || (b.x[i] - tx) * hx + (b.z[i] - tz) * hz > 0 && hypot(b.x[i] - tx, b.z[i] - tz) < 3) w.k++; } } } } }
    if (this.hits.length) for (let i = 0; i < this.n; i++) { const j = this.inStone(b.x[i], this.y[i], b.z[i]) - 1; if (j < 0) continue; const dx = b.x[i] - d.p[j * 3], dz = b.z[i] - d.p[j * 3 + 2], l = hypot(dx, dz) || 1; b.vx[i] += dx / l * 26 * DT; b.vz[i] += dz / l * 26 * DT; }
    b.step(DT); this.contact();
    /* 땅: 바다로 나가지 않는다. 돌무더기는 밟고 오른다 */
    const sf = this.sf, P = [0, 0]; for (let i = 0; i < this.n; i++) { P[0] = ux(b.x[i]); P[1] = uz(b.z[i]); if (sf.sd(P[0], P[1]) < .30) { sf.snap(P, 'land', .32); b.x[i] = mx(P[0]); b.z[i] = mz(P[1]); } const g = this.gy(b.x[i], b.z[i]), y0 = this.y[i]; const up = min(max(y0, g) + .8, g + 2.3); let h = max(g, d.top(b.x[i], up, b.z[i], -1)); /* 그 높이에 서면 몸이 돌에 묻힐 때: 그 돌 위로 올라선다 */ if (this.hits.length) for (let k = 0; k < 12 && this.inStone(b.x[i], h, b.z[i]); k++) { const q = d.top(b.x[i], h + .8, b.z[i], -1); h = q > h + .05 ? q : h + .2; } /* 내려서는 길을 돌이 막으면 그 돌에 기대어 머문다 */ if (this.hits.length && h < y0 - .02 && this.inStone(b.x[i], y0 - .12, b.z[i]) && !this.inStone(b.x[i], y0, b.z[i])) h = y0; if (h > g + .03) { let m = 0; for (const [e, f] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) m += max(g, d.top(b.x[i] + e, up, b.z[i] + f, -1)); h = max(h, m / 4); } this.y[i] = max(g, h > y0 ? min(h, max(y0 + (h - y0) * (1 - exp(-DT * 14)), this.hits.length && this.inStone(b.x[i], y0, b.z[i]) ? y0 + 7 * DT : 0)) : max(h, y0 - (this.vy[i] += 9.8 * DT) * DT)); if (h >= y0 - .002) this.vy[i] = 0; if (h <= g + .03 && abs(this.y[i] - g) < .12) this.y[i] = g; if ((this.step_ + 1) % (60 / HZ) === 0 && this.hits.length) for (let k = 0; k < 40 && this.inStone(b.x[i], this.y[i], b.z[i]); k++) { this.y[i] += .08; this.vy[i] = 0; }
      const ex = b.x[i] - this.qx[i], ez = b.z[i] - this.qz[i], w = DT * 7; this.qx[i] = b.x[i]; this.qz[i] = b.z[i]; this.ax[i] += (ex / DT - this.ax[i]) * w; this.az[i] += (ez / DT - this.az[i]) * w; /* 달릴 때 몸은 실제로 나아가는 쪽을 따라 튼다 */ let tw = 0; if ((this.st[i] === SI.sprint || this.st[i] === SI.march) && hypot(this.ax[i], this.az[i]) > .8) { tw = Math.atan2(this.ax[i], this.az[i]) - b.h[i]; tw = clamp(Math.atan2(sin(tw), cos(tw)), -1.3, 1.3); } this.off[i] += (tw - this.off[i]) * min(1, DT * 9); let a = b.h[i] + this.off[i] - this.yaw[i]; a = Math.atan2(sin(a), cos(a)); this.yaw[i] += a; const v = hypot(this.ax[i], this.az[i]), p = this.o.people[i], st = STR[this.st[i]]; if (st) this.ph[i] += v * DT / (st * p.stride * p.height); else if (this.st[i] === SI.fight) this.ph[i] += DT * (.55 + .35 * p.a); }
    this.step_++; this.t = this.step_ * DT; if (this.step_ % (60 / HZ) === 0) { this.decide(); this.write(); if (this.step_ % 30 === 0) this.check(); }
  }
  /* 적과 맞닿은 병사 */
  contact() { if (this.step_ % 6) return; const b = this.b; this.foe = this.foe || new Float32Array(this.n); this.foe.fill(99); for (let p = 0; p < b.pn; p++) { const i = b.pa[p], j = b.pb[p]; if (b.team[i] === b.team[j]) continue; const D = hypot(b.x[i] - b.x[j], b.z[i] - b.z[j]); if (D < this.foe[i]) this.foe[i] = D; if (D < this.foe[j]) this.foe[j] = D; } }
  set(i, s) { if (this.st[i] === s) return; this.ps[i] = this.st[i]; this.st[i] = s; this.ts[i] = this.t; this.lock[i] = this.t + .38; }
  /* ── 저마다의 행동 ── 부대의 명령, 적과의 거리, 놀람, 담력, 계급이 함께 정한다. 발이 미끄러지지 않게 실제로 움직이는 빠르기에 맞는 자세만 고른다 */
  decide() {
    const b = this.b, t = this.t; for (const id in this.G) { const g = this.G[id], front = g.depth - .7; for (let i = g.from; i < g.from + g.count; i++) { const p = this.o.people[i], r = this.rr[i], v = hypot(this.ax[i], this.az[i]), fw = (this.ax[i] * sin(b.h[i]) + this.az[i] * cos(b.h[i])), run = this.run[i] > t && this.back[i] <= t, duck = this.duck[i] > t && this.calm[i] <= t; let s;
      if (this.lock[i] > t && !run) continue;
      const slow = v < (this.st[i] <= SI.crawl && this.st[i] >= 1 || this.st[i] === SI.retreat ? .22 : .42);
      if (!slow) { s = p.load && v < 2 && !run ? SI.carry : fw < -.25 * v ? SI.retreat : fw < .76 * v ? SI.patrol : v > (this.st[i] === SI.sprint ? 1.9 : 2.35) ? SI.sprint : this.st[i] === SI.crawl && v < .8 && !run ? SI.crawl : g.mode === 'march' && !duck ? SI.march : SI.patrol; if (g.mode === 'fight' && this.foe[i] < 1.9 && v < .9) s = SI.fight; }
      else if (run || duck) s = SI.cover;
      else if (g.mode === 'fight' || g.mode === 'charge') { const row = (front - b.sz[i]) / 1.26; s = this.foe[i] < 2.3 || row < 1.6 && this.foe[i] < 3.6 ? SI.fight : p.leader ? SI.command : p.load ? SI.carry : g.mode === 'charge' ? SI.patrol : this.st[i] === SI.idle || this.st[i] === SI.cover ? this.st[i] : p.a < .5 ? SI.idle : SI.cover; if (s === SI.patrol && v < .15) s = SI.idle; }
      else if (g.mode === 'shoot' && !p.leader) s = SI.shoot; else if (p.leader) s = SI.command; else if (p.load) s = SI.carry;
      else if (g.mode === 'hold' || g.mode === 'creep' || g.mode === 'fallback') { /* 화살 아래의 대기: 대부분 몸을 낮추고, 몇은 서서 살피고, 앞줄의 몇은 기어 나간다 */
        if (this.pick[i] > t) s = this.st[i] === SI.cover || this.st[i] === SI.idle || this.st[i] === SI.crawl ? this.st[i] : SI.cover; else { const hot = id[0] === 'c' ? .68 : .30, q = r(); this.pick[i] = t + 2.4 + r() * 5; s = id[0] === 'c' && g.mode === 'hold' && t < 36 && b.sz[i] > front - .2 && this.cr[i] < 1.5 && q < .30 ? SI.crawl : q < hot + .25 * (1 - p.courage) ? SI.cover : SI.idle; if (s === SI.crawl) this.pick[i] = t + 5 + r() * 2; } }
      else s = SI.idle;
      this.set(i, s); } }
  }
  write() { const b = this.b, A = this.frames; let o = this.fn++ * this.n * F; for (let i = 0; i < this.n; i++, o += F) { const l = b.stagger[i]; A[o] = b.x[i]; A[o + 1] = b.z[i]; A[o + 2] = this.y[i]; A[o + 3] = this.yaw[i]; A[o + 4] = hypot(this.ax[i], this.az[i]); A[o + 5] = this.ph[i]; A[o + 6] = this.st[i]; A[o + 7] = this.ps[i]; A[o + 8] = this.ts[i]; A[o + 9] = b.lx[i] * l; A[o + 10] = b.lz[i] * l; } }
  /* 0.5초마다 스스로 검사: 안착한 조각이 뜨지 않았는가, 줄어든 조각이 없는가, 받침 없이 서 있는 돌이 없는가 */
  check() { const d = this.d, a = d.audit(), q = this.stat; /* look = 받침을 잃어 다음 걸음(1/60초)에 떨어질 조각. 이것을 빼고도 뜬 조각이 있으면 안 된다 */ a.floating = 0; a.maxGap = 0; for (let i = 0; i < d.n; i++) if (d.state[i] === 2 && !d.look[i]) { const e = d.gap(i); if (e > .08) a.floating++; a.maxGap = max(a.maxGap, e); } let pc = 0; for (let i = 0; i < d.n; i++) if (d.state[i] === 2 && !d.look[i] && this.tip(i)) pc++; q.perched = max(q.perched || 0, pc); q.perchedEnd = pc; q.floating = max(q.floating, a.floating); q.maxGap = max(q.maxGap, a.maxGap); q.under = max(q.under, a.belowGround); q.lost = max(q.lost, this.seen - a.pieces); let u = 0; if (!d.todo) for (let i = 0; i < this.built; i++) if (d.state[i] === 0 && !d.grounded[i] && !(d.wait[i] > 0)) { let ok = false; for (const j of d.below[i]) if (d.state[j] === 0) ok = true; if (!ok) { let l = 0, r = 0; for (const j of d.side[i]) if (d.state[j] === 0) { if ((d.p[j * 3] - d.p[i * 3]) * d.R[i * 9] + (d.p[j * 3 + 2] - d.p[i * 3 + 2]) * d.R[i * 9 + 2] > 0) l = 1; else r = 1; } if (!(l && r)) u++; } } q.unsupported = max(q.unsupported, u); const o = this.b.audit(); q.overlap = max(q.overlap || 0, o.maxOverlap); q.obstacle = max(q.obstacle || 0, o.obstacle); q.end = a; }
  runTo(t) { while (this.t < t - 1e-6) this.step(); return this.t; }
  /* 화면으로 넘길 꾸러미 */
  result() { const d = this.d, n = d.n, off = new Uint32Array(n + 1); let c = 0; for (let i = 0; i < n; i++) { off[i] = c; c += this.keys[i].length / 8; } off[n] = c; const keys = new Float32Array(c * 8); for (let i = 0; i < n; i++) keys.set(this.keys[i], off[i] * 8); return { n: this.n, frames: this.frames, pieces: n, built: this.built, off, keys, half: d.e.slice(0, n * 3), tint: d.tint.slice(0, n), mat: d.mat.slice(0, n), born: this.born.slice(0, n), hits: new Float32Array(this.hits.flat()), lands: new Float32Array(this.lands.flat()), stat: this.stat }; }
}
const STR = S.map(s => ({ march: 1.52, sprint: 2.7, patrol: 1.16, crawl: .72, retreat: .84, carry: 1.02 })[s] || 0);
