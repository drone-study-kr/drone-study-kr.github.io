/* 지오메트리 키트: 재질별로 모든 부품을 한 덩어리로 합친다(드로우콜 = 재질 수). 단위는 미터, +x 가 앞(뱃머리), +y 가 위, +z 가 우현.
   q(0~1)로 세그먼트 수를 줄여 LOD 를 만들고, finish() 에서 복셀 차폐(AO)를 정점 색에 굽는다. */
import * as T from '../vendor/three-r188/three.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 키프레임 곡선: [[x,y],...] 단조 3차 보간 */
export function curve(keys) {
  const n = keys.length, m = new Array(n).fill(0), d = [];
  for (let i = 0; i < n - 1; i++) d[i] = (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    if (x <= keys[0][0]) return keys[0][1]; if (x >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (x > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], t = (x - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * keys[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
/* 3D 값 노이즈(바위 모양용) */
function h3(x, y, z) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  const L = (a, b) => mix(h3(i, j + a, k + b), h3(i + 1, j + a, k + b), u);
  return mix(mix(L(0, 0), L(1, 0), v), mix(L(0, 1), L(1, 1), v), w) * 2 - 1;
}
export function fbm3(x, y, z, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= .5; } return s; }
export const M4 = (p = [0, 0, 0], r = [0, 0, 0], s = 1, order = 'XYZ') => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2], order)), Array.isArray(s) ? V(...s) : V(s, s, s));
const arr = p => p.isVector3 ? [p.x, p.y, p.z] : p;

export class Kit {
  constructor(q = 1, mats) { this.q = q; this.mats = mats; this.b = new Map(); this.stack = []; this.m = new T.Matrix4(); this.nm = new T.Matrix3(); this.det = 1; this.col = null; this.tint = [1, 1, 1]; }
  get hi() { return this.q > .8; } get mid() { return this.q > .4; }
  seg(n, min = 3) { return Math.max(min, Math.round(n * (this.q > .8 ? 1 : this.q > .4 ? .58 : .34))); }
  push(m) { this.stack.push(this.m); this.m = this.m.clone().multiply(m); this._u(); return this; }
  pop() { this.m = this.stack.pop(); this._u(); return this; }
  _u() { this.nm.getNormalMatrix(this.m); this.det = this.m.determinant(); }
  at(p, r, s, fn) { this.push(M4(p, r, s)); fn(this); this.pop(); return this; }
  /* 좌우 대칭: fn(쪽) 을 +z, -z 두 번 */
  both(fn) { fn(1); this.push(new T.Matrix4().makeScale(1, 1, -1)); fn(-1); this.pop(); return this; }
  tinted(c, fn) { const o = this.tint; this.tint = c; fn(); this.tint = o; return this; }
  buf(mat) { let b = this.b.get(mat); if (!b) this.b.set(mat, b = { p: [], n: [], t: [], c: [], i: [] }); return b; }
  tile(mat) { return this.mats[mat]?.userData.tile || 1; }
  _v(b, x, y, z, nx, ny, nz, s, t, tint) {
    const e = this.m.elements, k = this.nm.elements;
    const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
    let a = k[0] * nx + k[3] * ny + k[6] * nz, c = k[1] * nx + k[4] * ny + k[7] * nz, d = k[2] * nx + k[5] * ny + k[8] * nz; const l = Math.hypot(a, c, d) || 1;
    b.p.push(X, Y, Z); b.n.push(a / l, c / l, d / l); b.t.push(s, t);
    const q = tint || this.tint; if (this.col) { const w = this.col(x, y, z); b.c.push(q[0] * w[0], q[1] * w[1], q[2] * w[2]); } else b.c.push(q[0], q[1], q[2]);
    return b.p.length / 3 - 1;
  }
  _t(b, a, c, d) { if (this.det < 0) b.i.push(a, d, c); else b.i.push(a, c, d); }
  /* 격자 곡면. f(u,v)->[x,y,z]. 기본 UV 는 가운데 줄의 길이(미터)/타일 */
  grid(mat, nu, nv, f, o = {}) {
    const b = this.buf(mat), W = nu + 1, H = nv + 1, P = new Float64Array(W * H * 3), N = new Float64Array(W * H * 3), tl = (o.tile || this.tile(mat));
    const U = i => o.us ? o.us[i] : i / nu, Vv = j => o.vs ? o.vs[j] : j / nv;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = f(U(i), Vv(j)), k = (j * W + i) * 3; P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; }
    const fl = o.flip ? -1 : 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = (j * W + i) * 3, q = a + 3, c = a + W * 3 + 3, d = a + W * 3;
      const x1 = P[c] - P[a], y1 = P[c + 1] - P[a + 1], z1 = P[c + 2] - P[a + 2], x2 = P[d] - P[q], y2 = P[d + 1] - P[q + 1], z2 = P[d + 2] - P[q + 2];
      const nx = (y1 * z2 - z1 * y2) * fl, ny = (z1 * x2 - x1 * z2) * fl, nz = (x1 * y2 - y1 * x2) * fl;
      for (const k of [a, q, c, d]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
    }
    const weld = (k, l) => { for (let e = 0; e < 3; e++) { const s = N[k + e] + N[l + e]; N[k + e] = N[l + e] = s; } };
    if (o.wrapU) for (let j = 0; j < H; j++) weld(j * W * 3, (j * W + nu) * 3);
    if (o.wrapV) for (let i = 0; i < W; i++) weld(i * 3, (nv * W + i) * 3);
    const su = [0], sv = [0], mj = o.mj ?? (nv >> 1), mi = o.mi ?? (nu >> 1);
    if (!o.uv) {
      for (let i = 1; i < W; i++) { const k = (mj * W + i) * 3; su[i] = su[i - 1] + Math.hypot(P[k] - P[k - 3], P[k + 1] - P[k - 2], P[k + 2] - P[k - 1]); }
      for (let j = 1; j < H; j++) { const k = (j * W + mi) * 3, l = k - W * 3; sv[j] = sv[j - 1] + Math.hypot(P[k] - P[l], P[k + 1] - P[l + 1], P[k + 2] - P[l + 2]); }
      if (o.wrapU) { const r = Math.max(1, Math.round(su[nu] / tl)) * tl / (su[nu] || 1); for (let i = 0; i < W; i++) su[i] *= r; }
    }
    const ou = o.ou || 0, ov = o.ov || 0, base = b.p.length / 3;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 3; let s, t;
      if (o.uv) { const r = o.uv(U(i), Vv(j), P[k], P[k + 1], P[k + 2]); s = r[0]; t = r[1]; } else { s = su[i] / tl + ou; t = sv[j] / tl + ov; if (o.swap) { const r = s; s = t; t = r; } }
      this._v(b, P[k], P[k + 1], P[k + 2], N[k], N[k + 1], N[k + 2] || 1e-9, s, t, o.col ? o.col(U(i), Vv(j), P[k], P[k + 1], P[k + 2]) : null);
    }
    const skip = o.skip;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (skip && skip((U(i) + U(i + 1)) / 2, (Vv(j) + Vv(j + 1)) / 2)) continue;
      const a = base + j * W + i, q = a + 1, c = a + W + 1, d = a + W;
      const same = (k, l) => { k = (k - base) * 3; l = (l - base) * 3; return Math.abs(P[k] - P[l]) + Math.abs(P[k + 1] - P[l + 1]) + Math.abs(P[k + 2] - P[l + 2]) < 1e-7; };
      if (fl > 0) { if (!same(a, q) && !same(q, c)) this._t(b, a, q, c); if (!same(c, d) && !same(a, d)) this._t(b, a, c, d); }
      else { if (!same(a, q) && !same(q, c)) this._t(b, a, c, q); if (!same(c, d) && !same(a, d)) this._t(b, a, d, c); }
    }
    return this;
  }
  /* 회전체(축 y). prof: [[r,y],...] 아래에서 위로. 꺾이는 곳은 자동으로 모서리를 세운다 */
  lathe(mat, prof, seg = 16, o = {}) {
    const n = this.seg(seg, o.min || 5), runs = [[prof[0]]], lim = Math.cos((o.crease ?? 32) * Math.PI / 180);
    for (let i = 1; i < prof.length; i++) {
      const r = runs[runs.length - 1]; r.push(prof[i]);
      if (i < prof.length - 1) { const a = prof[i - 1], b = prof[i], c = prof[i + 1], x = b[0] - a[0], y = b[1] - a[1], u = c[0] - b[0], v = c[1] - b[1], d = (x * u + y * v) / ((Math.hypot(x, y) * Math.hypot(u, v)) || 1); if (d < lim) runs.push([b]); }
    }
    const a0 = o.a0 || 0, a1 = o.a1 ?? TAU, full = Math.abs(a1 - a0 - TAU) < 1e-6;
    for (const r of runs) { if (r.length < 2) continue; const mr = Math.max(...r.map(p => p[0])); let mj = r.findIndex(p => p[0] === mr);
      this.grid(mat, n, r.length - 1, (u, v) => { const p = r[Math.round(v * (r.length - 1))], a = a0 + (a1 - a0) * u; return [p[0] * Math.sin(a), p[1], p[0] * Math.cos(a)]; }, { wrapU: full, mj, tile: o.tile, swap: o.swap, col: o.col }); }
    return this;
  }
  cyl(mat, r0, r1, h, seg = 12, o = {}) { const p = []; if (!o.open) p.push([0, 0]); p.push([r0, 0], [r1, h]); if (!o.open) p.push([0, h]); return this.lathe(mat, p, seg, { crease: 20, ...o }); }
  sphere(mat, r, seg = 12, o = {}) { const n = Math.max(3, this.seg(seg, 5) >> 1), p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; p.push([Math.max(0, r * Math.cos(a)), r * Math.sin(a)]); } return this.lathe(mat, p, seg, { crease: 180, ...o }); }
  torus(mat, R, r, seg = 24, side = 8, o = {}) { const a0 = o.a0 || 0, a1 = o.a1 ?? TAU; return this.grid(mat, this.seg(seg, 6), this.seg(side, 4), (u, v) => { const a = a0 + (a1 - a0) * u, b = -v * TAU, q = R + r * Math.cos(b); return [q * Math.cos(a), q * Math.sin(a), r * Math.sin(b)]; }, { wrapU: a1 - a0 > 6.28, wrapV: true, tile: o.tile, flip: true }); }
  /* 두 점 사이 기둥. y축을 a->b 로 세운다 */
  span(a, b) { a = arr(a); b = arr(b); const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); return [new T.Matrix4().compose(V(...a), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l || 1)), V(1, 1, 1)), l]; }
  bar(mat, a, b, r0, r1 = r0, seg = 8, o = {}) { const [m, l] = this.span(a, b); this.push(m); this.cyl(mat, r0, r1, l, seg, { swap: true, ...o }); return this.pop(); }
  /* 활대처럼 가운데가 굵은 원재 */
  spar(mat, a, b, r, seg = 8, k = .5) { const [m, l] = this.span(a, b); this.push(m); this.lathe(mat, [[0, 0], [r * k, 0], [r * .85, l * .22], [r, l * .5], [r * .85, l * .78], [r * k, l], [0, l]], seg, { swap: true }); return this.pop(); }
  /* 점을 잇는 관(밧줄, 난간, 배관) */
  tube(mat, pts, r, side = 6, o = {}) {
    pts = pts.map(arr); const n = pts.length - 1, S = o.thin ? Math.max(3, side) : this.seg(side, 3), fr = []; let N0 = null;
    for (let i = 0; i <= n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!N0) { N0 = Math.abs(t.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); } N0 = N0.clone().addScaledVector(t, -N0.dot(t)).normalize(); fr.push([N0, V().crossVectors(t, N0)]);
    }
    const R = typeof r === 'function' ? r : () => r;
    this.grid(mat, S, n, (u, v) => { const i = Math.round(v * n), p = pts[i], a = u * TAU, k = R(i / n), c = Math.cos(a) * k, s = Math.sin(a) * k, [x, y] = fr[i]; return [p[0] + x.x * c + y.x * s, p[1] + x.y * c + y.y * s, p[2] + x.z * c + y.z * s]; }, { wrapU: true, tile: o.tile, swap: true, col: o.col });
    return this;
  }
  rope(a, b, r = .03, sag = 0, n = 1, mat = 'rope', side = 4) { a = arr(a); b = arr(b); const k = sag ? Math.max(3, this.seg(8)) : n, p = []; for (let i = 0; i <= k; i++) { const t = i / k; p.push([mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t)]); } return this.tube(mat, p, r, this.hi ? side : 3, { thin: true }); }
  /* 단면을 길 따라 밀기(난간, 외판띠, 레일). prof: [[옆, 위],...] 반시계 */
  sweep(mat, pts, prof, o = {}) {
    pts = pts.map(arr); const n = pts.length - 1, P = pts.map((p, i) => { const a = pts[o.loop && i === 0 ? n - 1 : Math.max(0, i - 1)], b = pts[o.loop && i === n ? 1 : Math.min(n, i + 1)], t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), up = V(...(o.up || [0, 1, 0])), s = V().crossVectors(t, up).normalize(), w = V().crossVectors(s, t); return [V(...p), s, w]; });
    const m = prof.length;
    for (let e = 0; e < m; e++) { const a = prof[e], b = prof[(e + 1) % m];
      this.grid(mat, n, 1, (u, v) => { const [p, s, w] = P[Math.round(u * n)], c = v < .5 ? a : b; return [p.x + s.x * c[0] + w.x * c[1], p.y + s.y * c[0] + w.y * c[1], p.z + s.z * c[0] + w.z * c[1]]; }, { ou: o.ou, ov: e * .17, tile: o.tile, mj: 0 }); }
    if (!o.loop) for (const [i, f] of [[0, 1], [n, -1]]) { const [p, s, w] = P[i], b = this.buf(mat), tl = this.tile(mat), nn = V().crossVectors(w, s).multiplyScalar(-f), id = prof.map(c => this._v(b, p.x + s.x * c[0] + w.x * c[1], p.y + s.y * c[0] + w.y * c[1], p.z + s.z * c[0] + w.z * c[1], nn.x, nn.y, nn.z, c[0] / tl, c[1] / tl)); for (let k = 1; k < m - 1; k++) f > 0 ? this._t(b, id[0], id[k], id[k + 1]) : this._t(b, id[0], id[k + 1], id[k]); }
    return this;
  }
  /* 모서리를 깎은 상자. 중심 기준 */
  box(mat, w, h, d, bev = .02, o = {}) {
    const b = this.buf(mat), tl = o.tile || this.tile(mat), x = w / 2, y = h / 2, z = d / 2, e = this.mid ? Math.min(bev, x * .5, y * .5, z * .5) : 0, id = {}, ou = o.ou ?? (w * 1.7 + h), ov = o.ov ?? d * 2.3;
    const S = [-1, 1];
    for (const sx of S) for (const sy of S) for (const sz of S) {
      const k = sx + ',' + sy + ',' + sz, lx = w >= d || o.along === 'x';
      id['x' + k] = this._v(b, sx * x, sy * (y - e), sz * (z - e), sx, 0, 0, (o.up ? sy * y : sz * z) / tl + ou, (o.up ? sz * z : sy * y) / tl + ov);
      id['y' + k] = this._v(b, sx * (x - e), sy * y, sz * (z - e), 0, sy, 0, (lx ? sx * x : sz * z) / tl + ou, (lx ? sz * z : sx * x) / tl + ov);
      id['z' + k] = this._v(b, sx * (x - e), sy * (y - e), sz * z, 0, 0, sz, (o.up ? sy * y : sx * x) / tl + ou, (o.up ? sx * x : sy * y) / tl + ov);
    }
    const g = (a, sx, sy, sz) => id[a + sx + ',' + sy + ',' + sz], Q = (p, q, r, s, f) => { if (f > 0) { this._t(b, p, q, r); this._t(b, p, r, s); } else { this._t(b, p, r, q); this._t(b, p, s, r); } };
    for (const s of S) {
      Q(g('x', s, -1, -1), g('x', s, 1, -1), g('x', s, 1, 1), g('x', s, -1, 1), s);
      Q(g('y', -1, s, -1), g('y', -1, s, 1), g('y', 1, s, 1), g('y', 1, s, -1), s);
      Q(g('z', -1, -1, s), g('z', 1, -1, s), g('z', 1, 1, s), g('z', -1, 1, s), s);
    }
    if (e) {
      for (const s of S) for (const t of S) {
        Q(g('x', s, t, -1), g('y', s, t, -1), g('y', s, t, 1), g('x', s, t, 1), s * t);
        Q(g('x', s, -1, t), g('x', s, 1, t), g('z', s, 1, t), g('z', s, -1, t), s * t);
        Q(g('y', -1, s, t), g('z', -1, s, t), g('z', 1, s, t), g('y', 1, s, t), s * t);
        for (const r of S) { const f = s * t * r; if (f > 0) this._t(b, g('x', s, t, r), g('y', s, t, r), g('z', s, t, r)); else this._t(b, g('x', s, t, r), g('z', s, t, r), g('y', s, t, r)); }
      }
    }
    return this;
  }
  boxAt(mat, p, s, r = [0, 0, 0], bev = .02, o) { return this.at(p, r, 1, () => this.box(mat, s[0], s[1], s[2], bev, o)); }
  /* 리벳 하나: 여섯 면 돔 */
  rivet(mat, p, n, r) {
    const b = this.buf(mat); n = V(...arr(n)).normalize(); p = arr(p); const t = Math.abs(n.y) < .9 ? V(0, 1, 0).cross(n).normalize() : V(1, 0, 0).cross(n).normalize(), s = V().crossVectors(n, t), N = this.hi ? 6 : 4, c = this._v(b, p[0] + n.x * r * .62, p[1] + n.y * r * .62, p[2] + n.z * r * .62, n.x, n.y, n.z, p[0], p[1]), id = [];
    for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.cos(a), y = Math.sin(a), q = V().addScaledVector(t, x).addScaledVector(s, y); id.push(this._v(b, p[0] + q.x * r, p[1] + q.y * r, p[2] + q.z * r, q.x * .9 + n.x * .3, q.y * .9 + n.y * .3, q.z * .9 + n.z * .3, p[0] + x * .01, p[1] + y * .01)); }
    for (let i = 0; i < N; i++) this._t(b, c, id[i], id[(i + 1) % N]);
  }
  /* 볼록 다각형 판(z 두께 포함) pts: [[x,y],...] 반시계 */
  plate(mat, pts, th, o = {}) {
    const b = this.buf(mat), tl = o.tile || this.tile(mat);
    for (const s of [1, -1]) { const id = pts.map(p => this._v(b, p[0], p[1], s * th / 2, 0, 0, s, p[0] / tl, p[1] / tl)); const tri = o.tri || T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []); for (const [x, y, z] of tri) s > 0 ? this._t(b, id[x], id[y], id[z]) : this._t(b, id[x], id[z], id[y]); }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length], nx = c[1] - a[1], ny = a[0] - c[0], l = Math.hypot(nx, ny) || 1; const q = [[a, 1], [a, -1], [c, -1], [c, 1]].map(([p, s], k) => this._v(b, p[0], p[1], s * th / 2, nx / l, ny / l, 0, (k > 1 ? l : 0) / tl, s * th / 2 / tl)); this._t(b, q[0], q[1], q[2]); this._t(b, q[0], q[2], q[3]); }
    return this;
  }
  /* 복셀 차폐: 오목한 곳과 맞닿은 곳을 어둡게 */
  bakeAO(strength = .8) {
    const B = new T.Box3(), v = V(); const list = [...this.b].filter(([k]) => !this.mats[k]?.userData.noAO);
    for (const [, b] of list) for (let i = 0; i < b.p.length; i += 3) B.expandByPoint(v.set(b.p[i], b.p[i + 1], b.p[i + 2]));
    if (B.isEmpty()) return; const S = B.getSize(V()), R = this.hi ? 132 : this.mid ? 84 : 52, c = Math.max(S.x, S.y, S.z) / R, nx = Math.ceil(S.x / c) + 3, ny = Math.ceil(S.y / c) + 3, nz = Math.ceil(S.z / c) + 3, g = new Uint8Array(nx * ny * nz), ox = B.min.x - c, oy = B.min.y - c, oz = B.min.z - c, K = 1 / c;
    for (const [k, b] of list) { if (this.mats[k]?.userData.noOcc) continue; const p = b.p;
      for (let i = 0; i < b.i.length; i += 3) { const a = b.i[i] * 3, d = b.i[i + 1] * 3, e = b.i[i + 2] * 3; const l = Math.max(Math.hypot(p[a] - p[d], p[a + 1] - p[d + 1], p[a + 2] - p[d + 2]), Math.hypot(p[a] - p[e], p[a + 1] - p[e + 1], p[a + 2] - p[e + 2]), Math.hypot(p[e] - p[d], p[e + 1] - p[d + 1], p[e + 2] - p[d + 2])), n = Math.min(60, Math.ceil(l * K));
        for (let s = 0; s <= n; s++) for (let t = 0; t <= n - s; t++) { const u = n ? s / n : 0, w = n ? t / n : 0, q = 1 - u - w; g[((((p[a + 2] * q + p[d + 2] * u + p[e + 2] * w - oz) * K) | 0) * ny + (((p[a + 1] * q + p[d + 1] * u + p[e + 1] * w - oy) * K) | 0)) * nx + (((p[a] * q + p[d] * u + p[e] * w - ox) * K) | 0)] = 1; } } }
    const D = []; for (let i = 0; i < 20; i++) { const y = 1 - 2 * (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const ST = [1.9, 2.9, 4.1, 5.6, 7.6, 10];
    for (const [, b] of list) { const p = b.p, n = b.n;
      for (let i = 0; i < p.length; i += 3) { let o = 0, w = 0; const X = (p[i] - ox) * K, Y = (p[i + 1] - oy) * K, Z = (p[i + 2] - oz) * K;
        for (const d of D) { const k = d[0] * n[i] + d[1] * n[i + 1] + d[2] * n[i + 2]; if (k < .15) continue; w += k; for (let s = 0; s < 6; s++) { const x = X + d[0] * ST[s] | 0, y = Y + d[1] * ST[s] | 0, z = Z + d[2] * ST[s] | 0; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) break; if (g[(z * ny + y) * nx + x]) { o += k * (1 - s * .15); break; } } }
        const a = 1 - strength * Math.pow(o / (w || 1), 1.15); b.c[i] *= a; b.c[i + 1] *= a; b.c[i + 2] *= a; } }
  }
  /* 따로 움직이는 부품(바퀴, 프로펠러, 노). 원점 p 를 축으로 삼는다 */
  part(name, p, fn, o = {}) { const k = new Kit(this.q, this.mats); fn(k); const g = k.finish(o); g.position.set(...p); g.userData.count = o.count || 1; (this.parts || (this.parts = {}))[name] = g; return g; }
  get tris() { let n = 0; for (const b of this.b.values()) n += b.i.length / 3; return n; }
  finish(o = {}) {
    if (o.ao !== 0) this.bakeAO(o.ao);
    const G = new T.Group(); G.userData.tris = this.tris; if (this.parts) { G.userData.parts = this.parts; for (const n in this.parts) { G.add(this.parts[n]); G.userData.tris += this.parts[n].userData.tris * (this.parts[n].userData.count || 1); } } G.userData.out = this.out || {};
    for (const [k, b] of this.b) {
      if (!b.i.length) continue; const g = new T.BufferGeometry(), nv = b.p.length / 3, n = new Int8Array(nv * 4), c = new Uint8Array(nv * 4);
      for (let i = 0; i < nv; i++) { for (let e = 0; e < 3; e++) { n[i * 4 + e] = Math.round(b.n[i * 3 + e] * 127); c[i * 4 + e] = Math.round(clamp(b.c[i * 3 + e]) * 255); } c[i * 4 + 3] = 255; }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new T.BufferAttribute(n, 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.t), 2)); g.setAttribute('color', new T.BufferAttribute(c, 4, true));
      g.setIndex(new T.BufferAttribute(nv > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1));
      const mt = this.mats[k]; if (!mt) throw new Error('재질 없음: ' + k);
      const m = new T.Mesh(g, mt); m.name = k; m.castShadow = !mt.userData.noCast; m.receiveShadow = !mt.userData.noRecv; if (mt.userData.depth) m.customDepthMaterial = mt.userData.depth; G.add(m);
    }
    this.b.clear(); return G;
  }
}
