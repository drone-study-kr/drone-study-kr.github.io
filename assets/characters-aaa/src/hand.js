/* 공용 인물 생성기 · 손. 엄지(3마디)와 네 손가락(각 3마디)을 굽혀 놓고 거리장으로 살을 입힌다.
   좌표 cm, 손목 원점, +y 손가락, +z 손바닥, +x 엄지(오른손). 쥐는 손은 자루의 굵기에 맞춰 마디마다 닿을 때까지 굽힌다 → 관통과 뜸이 생기지 않는다 */
import { V, M, PI, TAU, clamp, sat, mix, ss, gauss, smin, smax, ell, cone } from './math.js';
import { nets, grid, grad, occl, join } from './geo.js';
const DEG = PI / 180;
/* 손가락: 뿌리, 마디 길이, 마디 굵기(뿌리→끝), 벌어짐(도) */
const F0 = [
  { r: [2.95, 9.15, .05], l: [4.3, 2.55, 2.15], w: [1.02, .88, .80, .64], a: 4 }, { r: [.98, 9.5, .18], l: [4.75, 2.95, 2.25], w: [1.03, .90, .81, .65], a: 1 },
  { r: [-.98, 9.1, .10], l: [4.35, 2.75, 2.25], w: [.98, .85, .77, .62], a: -2.5 }, { r: [-2.78, 8.25, -.10], l: [3.4, 2.0, 1.95], w: [.87, .75, .68, .55], a: -7 }];
const TH = { r: [2.15, 2.1, .75], l: [4.5, 3.3, 2.7], w: [1.5, 1.14, .98, .70] };
/* 굽힘 표: 손가락마다 [뿌리, 가운데, 끝] 도 + 엄지 [벌림, 마주봄, 뿌리 굽힘, 끝 굽힘] */
export const POSES = {
  relax: { f: [[22, 30, 16], [28, 36, 20], [33, 42, 23], [36, 46, 26]], t: [34, 42, 16, 20], sp: .6 },
  open:  { f: [[-3, 5, 3], [-4, 4, 3], [-3, 6, 3], [0, 8, 4]], t: [56, 16, 4, 4], sp: 2.1 },                       /* 편 손 */
  flat:  { f: [[6, 8, 4], [6, 8, 4], [7, 9, 4], [8, 10, 5]], t: [30, 34, 10, 10], sp: .3 },                          /* 짚기·받치기 */
  fist:  { f: [[84, 106, 74], [88, 108, 74], [90, 108, 72], [92, 104, 70]], t: [24, 80, 42, 46], sp: -.4 },            /* 주먹 */
  point: { f: [[2, 6, 4], [78, 96, 60], [84, 98, 60], [88, 96, 58]], t: [24, 72, 38, 40], sp: 0 },
  hook:  { f: [[34, 72, 40], [36, 74, 42], [38, 74, 42], [40, 72, 42]], t: [36, 40, 18, 22], sp: 0 }
};
function dims(h) { const s = h.size, w = s * (1 + h.fat * .07), v = [[1, 1, 1, 1], [1.03, 1.0, .97, .95], [.97, 1.02, 1.03, 1.02]][h.variant || 0]; return { s, w, F: F0.map((f, i) => ({ r: V.mul(f.r, s), l: f.l.map(x => x * s * v[i]), w: f.w.map(x => x * w), a: f.a })), T: { r: V.mul(TH.r, s), l: TH.l.map(x => x * s), w: TH.w.map(x => x * w) } }; }
function finger(f, c, sp) { /* → 관절 4점 */ const a = -(f.a * (sp === undefined ? 1 : sp)) * DEG, P = [f.r]; let g = 0; for (let k = 0; k < 3; k++) { g += c[k] * DEG; const sc = k ? 1 : 1, cy = Math.cos(g), d = [-Math.sin(a) * Math.max(0, cy) * sc, cy * Math.cos(a), Math.sin(g)]; P.push(V.mad(P[k], V.norm(d), f.l[k])); } return P; }
function thumb(t, c) { /* 벌림(바깥) · 마주봄(손바닥 쪽) */ const ab = c[0] * DEG, op = c[1] * DEG, d0 = V.norm([Math.sin(ab) * Math.cos(op * .8), Math.cos(ab), Math.sin(ab) * Math.sin(op * .8) + .18 * Math.sin(op)]), ax = V.norm(V.cross(d0, V.norm([-Math.cos(op) * .55 - .25, .1, -.0 + Math.sin(op) * .15 + .55]))), P = [t.r], R1 = M.rot(ax, c[2] * DEG), R2 = M.rot(ax, (c[2] + c[3]) * DEG); P.push(V.mad(t.r, d0, t.l[0])); P.push(V.mad(P[1], M.dir(R1, d0), t.l[1])); P.push(V.mad(P[2], M.dir(R2, d0), t.l[2])); P.ax = ax; return P; }
const segAxis = (a, b, c, u, r0, r1, H) => { /* 마디와 자루(축 c+u·s, |s|<H) 사이의 틈: 마디 살 표면까지 */ let m = 99; for (let k = 0; k <= 10; k++) { const t = k / 10, p = V.lerp(a, b, t), q = V.sub(p, c), s = clamp(V.dot(q, u), -H, H), e = V.len(V.sub(q, V.mul(u, s))) - mix(r0, r1, t); if (e < m) m = e; } return m; };
const segSeg = (a, b, r0, r1, c, d, s0, s1) => { let m = 99; for (let i = 0; i <= 6; i++) { const p = V.lerp(a, b, i / 6), rp = mix(r0, r1, i / 6); m = Math.min(m, cone(p[0], p[1], p[2], c, d, s0, s1) - rp); } return m; };
/* 자루를 쥔다. R 자루 반지름(cm), tilt 자루가 손바닥을 가로지르는 기울기(도) */
export function solveGrip(h, R, o) {
  o = o || {}; const D = dims(h), s = D.s, tilt = (o.tilt === undefined ? 14 : o.tilt) * DEG, u = [Math.cos(tilt), Math.sin(tilt), 0], palm = 1.52 * D.w, H = o.half || 30, touch = .05;
  const c = [0, (R < .8 ? 8.35 : 7.9 - Math.min(1.6, R * .55)) * s, palm + R + touch]; const F = [], G = [];
  { /* 기울여 쥐면 자루가 손바닥 두덩에 닿는다: 살에 닿기만 하도록 밀어낸다 */ const f = handSDF(h, POSES.flat, 1); for (let t = 0; t < 6; t++) { let m = 99; for (let i = -24; i <= 24; i++) for (let j = 0; j < 5; j++) { const a = (j / 4 - .5) * 2.4, p = V.add(c, V.mul(u, i * .2)), n = V.cross(u, [0, 0, 1]); m = Math.min(m, f(p[0] + n[0] * Math.sin(a) * R, p[1] + n[1] * Math.sin(a) * R, p[2] - Math.cos(a) * R)); } const e = m - touch; if (Math.abs(e) < .01) break; if (e > 0 && t === 0) { c[2] -= Math.min(e, .25); continue; } c[2] -= e; } }
  for (let i = 0; i < 4; i++) {
    const f = D.F[i], cur = [0, 0, 0], lim = [[-5, 92], [0, 112], [0, 72]];
    for (let k = 0; k < 3; k++) { /* 펴진 쪽에서 굽혀 가다 처음 닿기 직전 */
      const test = a => { const q = cur.slice(); q[k] = a; const P = finger(f, q, .25); return segAxis(P[k], P[k + 1], c, u, f.w[k], f.w[k + 1], H) - R - touch; };
      let lo = lim[k][0], best = null; if (k) for (let b = 0; b < 30 && test(lo) < 0; b++) cur[k - 1] -= 1.5; /* 다음 마디가 이미 닿으면 앞 마디를 조금 편다 */ if (test(lo) < 0) best = lo; else { let hit = null; for (let a = lo; a <= lim[k][1]; a += 2) if (test(a) < 0) { hit = a; break; } if (hit === null) best = k === 0 ? 62 : lim[k][1] * .8; else { let a = hit - 2, b = hit; for (let t = 0; t < 14; t++) { const m = (a + b) / 2; test(m) < 0 ? b = m : a = m; } best = a; } } cur[k] = best;
    }
    F.push(cur); const P = finger(f, cur, .25); G.push(Math.min(...[0, 1, 2].map(k => segAxis(P[k], P[k + 1], c, u, f.w[k], f.w[k + 1], H) - R)));
  }
  /* 엄지: 자루를 감싸 검지 쪽에서 맞닿는다(결정적 탐색) */
  const FP = F.map((q, i) => finger(D.F[i], q, .25)), along = o.along || 0, cost = t => {
    const P = thumb(D.T, t), w = D.T.w; let e = 0; for (let k = 0; k < 3; k++) { const g = segAxis(P[k], P[k + 1], c, u, w[k], w[k + 1], H) - R - touch; if (g < 0) e += g * g * 60; if (k === 2) e += Math.max(0, g) * 2.4; if (k === 1) e += Math.max(0, g - .3) * .5; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = segSeg(P[k], P[k + 1], w[k], w[k + 1], FP[i][j], FP[i][j + 1], D.F[i].w[j], D.F[i].w[j + 1]); if (q < -.05 && !(k === 0)) e += q * q * 30; } }
    if (along) { const q = V.sub(P[3], c); e += Math.abs(V.dot(q, u) - 6.5) * .35; } else { /* 엄지 끝마디가 자루 앞쪽, 검지 끝 곁에 눕는다 */ const m = V.lerp(P[2], P[3], .6), n = V.norm(V.cross(u, [0, 0, 1])), dn = V.dot(n, [0, 1, 0]) > 0 ? -1 : 1, g = V.add(V.add(c, V.mul(u, 2.9)), V.add(V.mul(n, dn * .42 * (R + w[2])), [0, 0, .90 * (R + w[2])])), q = V.sub(m, g); e += V.dot(q, q) * .16; }
    e += ((t[2] - 22) ** 2 + (t[3] - 26) ** 2) * .00022 + ((t[0] - 44) ** 2) * .0003; return e; };
  const lo = [12, 0, -8, -6], hi = [78, 135, 70, 82]; let t = null, e = 1e9; for (const s0 of along ? [[30, 30, 6, 8]] : [[46, 96, 30, 40], [60, 112, 46, 40], [34, 84, 20, 30], [70, 92, 56, 50], [50, 70, 24, 26]]) { let a = s0.slice(), v0 = cost(a), st = 14; for (let it = 0; it < 70; it++) { let ok = false; for (let k = 0; k < 4; k++) for (const s_ of [1, -1]) { const q = a.slice(); q[k] = clamp(q[k] + s_ * st, lo[k], hi[k]); const v = cost(q); if (v < v0 - 1e-7) { v0 = v; a = q; ok = true; } } if (!ok) { st *= .55; if (st < .2) break; } } if (v0 < e) { e = v0; t = a; } }
  const TP = thumb(D.T, t), tg = Math.min(...[1, 2].map(k => segAxis(TP[k], TP[k + 1], c, u, D.T.w[k], D.T.w[k + 1], H) - R));
  return { f: F, t, sp: .25, axis: u, centre: c, R, gap: G.concat(tg) };
}
/* 굽힘 → 거리장 */
export function handSDF(h, pose, palmOnly) {
  const D = dims(h), s = D.s, w = D.w, FP = D.F.map((f, i) => finger(f, pose.f[i], pose.sp)), TP = thumb(D.T, pose.t), fat = h.fat, curl = sat(pose.f[1][0] / 80);
  const box = FP.concat([TP]).map((P, i) => { const r = i < 4 ? 1.15 : 1.7, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; P.forEach(p => p.forEach((v, k) => { lo[k] = Math.min(lo[k], v - r * w); hi[k] = Math.max(hi[k], v + r * w); })); return [lo, hi]; }), bd = (b, x, y, z) => Math.hypot(Math.max(b[0][0] - x, 0, x - b[1][0]), Math.max(b[0][1] - y, 0, y - b[1][1]), Math.max(b[0][2] - z, 0, z - b[1][2]));
  const mc = D.F.map((f, i) => [[mix(1.55, -1.5, i / 3) * w, 1.4 * s, -.15], f.r, [1.12, 1.1, 1.04, .98][i] * w, [1.08, 1.1, 1.03, .93][i] * w]);
  const one = (P, W, x, y, z, th) => { let d = cone(x, y, z, P[0], P[1], W[0], W[1] * 1.03); d = smin(d, cone(x, y, z, P[1], P[2], W[1] * 1.04, W[2] * 1.02), .22); d = smin(d, cone(x, y, z, P[2], P[3], W[2] * 1.03, W[3]), .2);
    return d; };
  const f = (x, y, z) => {
    /* 손바닥과 손목 */
    let d = 99; for (let i = 0; i < 4; i++) { const m = mc[i]; d = smin(d, cone(x, y, z, m[0], m[1], m[2], m[3]), .95); }
    d = smin(d, ell(x - .1 * s, y - 5.2 * s, z - .2, 3.5 * w, 4.7 * s, 1.2 * w), 1.1);
    d = smin(d, ell(x + 2.2 * w, y - 3.9 * s, z - .72, 1.35 * w, 3.1 * s, 1.1 * w), .7);                             /* 새끼손가락 쪽 두덩 */
    { const e = Math.hypot(x / (2.95 * w), (z + .05) / (2.1 * w)); let q = (e - 1) * 2.1 * w * .9; q = smax(Math.max(q, -y - 4.6), y - 3.2 * s, 2.4); d = smin(d, q, 1.7); }     /* 손목 */
    if (palmOnly) return d;
    /* 엄지 */
    { const b = bd(box[4], x, y, z); if (b < d + .9) { let t = cone(x, y, z, TP[0], TP[1], D.T.w[0], D.T.w[1] * 1.08); d = smin(d, t, 1.35); let q = smin(cone(x, y, z, TP[1], TP[2], D.T.w[1] * 1.03, D.T.w[2]), cone(x, y, z, TP[2], TP[3], D.T.w[2] * 1.04, D.T.w[3]), .25); d = smin(d, q, .32); } }
    /* 네 손가락: 손바닥과는 부드럽게, 서로는 또렷하게 나뉜다 */
    let fd = 99; for (let i = 0; i < 4; i++) { if (bd(box[i], x, y, z) > Math.min(fd, d) + .5) continue; const q = one(FP[i], D.F[i].w, x, y, z); fd = smin(fd, q, .07); }
    { const root = ss(10.5 * s, 8.2 * s, y) * ss(2.2, .9, z); d = smin(d, fd, .12 + .55 * root); }
    /* 손등 힘줄, 뿌리 관절 */
    if (z < .6) { for (let i = 0; i < 4; i++) { const r = D.F[i].r; d = smin(d, Math.hypot(x - r[0], y - r[1], z - r[2] + (.34 + .12 * curl) * w) - (.70 - fat * .05) * w, .9); const t = sat((y - 3 * s) / (6.2 * s)); d -= (.055 - fat * .03) * gauss(x - mix(mix(1.1, -1.1, i / 3) * w, r[0], t), .24) * (t > 0 && t < 1 ? Math.sin(t * PI) : 0); } }
    return d;
  };
  f.FP = FP; f.TP = TP; f.D = D; return f;
}
const cache = new Map();
/* 손 망: {p(cm), n, i, c} + 손톱. q.hand 칸 크기(m) */
export function buildHand(h, pose, q, key) {
  const k = key && [key, h.size.toFixed(2), h.fat.toFixed(1), h.variant, q.hand].join('|'); if (k && cache.has(k)) return cache.get(k);
  const H = { size: +h.size.toFixed(2), fat: +h.fat.toFixed(1), variant: h.variant }, f = handSDF(H, pose), cs = q.hand * 100, lo = [99, -3.6, 99], hi = [-99, 1, -99]; f.FP.concat([f.TP]).forEach(P => P.forEach(p => { for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a] - 1.9); hi[a] = Math.max(hi[a], p[a] + 1.9); } })); lo[0] = Math.min(lo[0], -5.2); hi[0] = Math.max(hi[0], 4.6); lo[2] = Math.min(lo[2], -2.9); hi[2] = Math.max(hi[2], 2.8);
  const g = nets(f, lo, hi, cs, { ao: 1.1, fine: .055 }); g.c = []; const D = f.D;
  for (let a = 0; a < g.p.length; a += 3) { /* 마디·손끝은 붉게, 주름은 어둡게 */
    const x = g.p[a], y = g.p[a + 1], z = g.p[a + 2], ao = occl(f, x, y, z, g.n[a], g.n[a + 1], g.n[a + 2], 1.0); let red = 0, crease = 0; f.FP.forEach((P, i) => { for (let j = 0; j < 4; j++) { const e = Math.hypot(x - P[j][0], y - P[j][1], z - P[j][2]), r = D.F[i].w[Math.min(j, 3)]; if (j < 3) red = Math.max(red, .6 * gauss(e - r, .55) * (g.n[a + 2] < .2 ? 1 : .35)); else red = Math.max(red, .8 * ss(1.5, .4, e)); } }); for (let j = 1; j < 4; j++) red = Math.max(red, .6 * ss(1.9, .7, Math.hypot(x - f.TP[j][0], y - f.TP[j][1], z - f.TP[j][2])));
    const palm = ss(.2, .9, g.n[a + 2]) * ss(1.2, 3, y); red = Math.max(red, palm * .45); crease = palm * (gauss(y - 6.9 + x * .22, .13) + gauss(y - 5.9 - x * .30, .13)) * .28; const k2 = ao * (1 - crease); g.c.push(k2 * (1 + .05 * red), k2 * (1 - .13 * red), k2 * (1 - .15 * red)); }
  /* 손톱 */
  const nails = []; const nail = (A, Bp, r, back) => { const d = V.norm(V.sub(Bp, A)), b = V.norm(V.mad(back, d, -V.dot(back, d))), x = V.cross(d, b), C = V.mad(Bp, d, -r * .30); nails.push(grid(8, 6, (u, v) => { const t = (u - .5) * 2, ph = t * 62 * DEG, yy = mix(-.98, .98, v), nar = 1 - .25 * Math.pow(Math.max(0, yy), 4) - .12 * Math.pow(Math.max(0, -yy), 3), rr = r * (1.03 - .05 * (yy + 1)) + .035 - Math.pow(Math.abs(t), 6) * .07 - (v === 0 ? .08 : 0), p = V.add(V.add(C, V.mul(d, yy * r * .84)), V.add(V.mul(x, Math.sin(ph) * rr * nar), V.mul(b, Math.cos(ph) * rr))); return { p, c: v > .86 ? [1.28, 1.24, 1.16] : [1.12, .98, .95] }; }, {})); };
  if (q.hi) { f.FP.forEach((P, i) => { const d = V.norm(V.sub(P[3], P[2])), a = -(D.F[i].a * pose.sp) * DEG; nail(P[2], P[3], D.F[i].w[3] * 1.02, [0, d[2], -d[1]]); }); const d = V.norm(V.sub(f.TP[3], f.TP[2])), back = V.mul(V.cross(f.TP.ax, d), -1); nail(f.TP[2], f.TP[3], D.T.w[3] * 1.03, back); }
  const out = { skin: g, nails: nails.length ? join(nails) : null, sdf: f, pose }; if (k) cache.set(k, out); return out;
}
/* 자세 이름 또는 {grip: 반지름 m} → 굽힘 */
const gc = new Map();
export function handPose(h, spec) { if (typeof spec === 'string') return POSES[spec]; const H = { size: +h.size.toFixed(2), fat: +h.fat.toFixed(1), variant: h.variant }, k = [H.size, H.fat, H.variant, spec.grip, spec.tilt, spec.along].join('|'); if (!gc.has(k)) gc.set(k, solveGrip(H, spec.grip * 100, spec)); return gc.get(k); }
/* 손 좌표에서 자루의 자리(m): y 축이 자루 */
export function gripFrame(g, left) { const c = V.mul(g.centre, .01), u = g.axis, f = { x: V.cross(u, [0, 0, 1]), y: u, z: [0, 0, 1], p: c }; if (!left) return f; /* 왼손은 x 거울. 자루 축은 손마다 엄지 쪽이 + */ const m = v => [-v[0], v[1], v[2]], y = m(u), z = [0, 0, 1]; return { x: V.cross(y, z), y, z, p: m(c) }; }
