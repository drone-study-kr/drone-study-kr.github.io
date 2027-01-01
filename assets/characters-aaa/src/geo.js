/* 공용 인물 생성기 · 망 만들기. 모든 부품은 한 버퍼에 이어 붙어 인물 하나가 그리기 1회가 된다
   mat = [천 결 층, 거칠기, 금속, 방식]  방식 0 얼굴 아틀라스 · 1 결 uv · 2 결 삼면 · 3 피부(삼면) · 4 눈·치아(결 없음) */
import { V, M, clamp, sat, TAU, PI, rgb } from './math.js';
export const MODE = { FACE: 0, UV: 1, TRI: 2, SKIN: 3, GLOSS: 4, DECAL: 5 };
/* 낡는 방식: 안 낡음 · 천 · 금속과 칠 · 살갗 · 가죽과 나무 */
export const WEAR = { NONE: 0, CLOTH: 1, METAL: 2, SKIN: 3, LEATHER: 4 };
/* 원경에서 한 색으로 뭉뚱그리는 칸 */
export const SLOT = { SKIN: 0, HAIR: 1, MAIN: 2, SUB: 3, LEATHER: 4, METAL: 5, TRIM: 6, PROP: 7, SHIELD: 8, UNDER: 9 };
export const SLOTS = 10;
export class Buf {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.m = []; this.si = []; this.sw = []; this.wk = []; this.hem = []; this.sl = []; this.i = []; this.marks = {}; }
  get count() { return this.p.length / 3; }
  v(p, n, uv, c, m, w, wk, hem, sl) {
    this.wk.push(wk || 0); this.hem.push(hem === undefined ? 1 : hem); this.sl.push(sl || 0);
    const k = this.p.length / 3; this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); this.m.push(m[0], m[1], m[2], m[3]);
    for (let j = 0; j < 4; j++) { const q = w[j]; this.si.push(q ? q[0] : 0); this.sw.push(q ? q[1] : 0); } return k;
  }
  t(a, b, c) { this.i.push(a, b, c); }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /* 부품 더하기: part {p,n,i,uv?,c?}, o {xf 변환, s 배율, mirror, col, mat, w 뼈 몫(함수 또는 값), colf, uvf, wk 낡는 방식, hem(밑단까지 0~1), slot 원경 색 칸} */
  add(part, o) {
    if (!o.keep) part = outward(part); const base = this.count, n = part.p.length / 3, col = o.col ? rgb(o.col) : [1, 1, 1], mir = o.mirror;
    for (let k = 0; k < n; k++) {
      let p = [part.p[k * 3], part.p[k * 3 + 1], part.p[k * 3 + 2]], q = [part.n[k * 3], part.n[k * 3 + 1], part.n[k * 3 + 2]]; if (mir) { p[0] = -p[0]; q[0] = -q[0]; }
      let c = part.c ? [part.c[k * 3], part.c[k * 3 + 1], part.c[k * 3 + 2]] : [1, 1, 1]; if (o.colf) { const e = o.colf(p, q, k); c = [c[0] * e[0], c[1] * e[1], c[2] * e[2]]; }
      const uv = o.uvf ? o.uvf(p, q, k) : part.uv ? [part.uv[k * 2], part.uv[k * 2 + 1]] : [0, 0], lp = p;
      if (o.s) p = [p[0] * o.s, p[1] * o.s, p[2] * o.s]; if (o.xf) { p = M.pt(o.xf, p); q = M.dir(o.xf, q); }
      this.v(p, q, uv, [c[0] * col[0], c[1] * col[1], c[2] * col[2]], typeof o.mat === 'function' ? o.mat(lp, q, k) : part.mat ? part.mat[k] : o.mat, Array.isArray(o.w) ? o.w : o.w(p, lp, k), o.wk, o.hem ? o.hem(p, lp, k, uv) : 1, o.slot);
    }
    const fl = !!mir !== !!o.flip; for (let k = 0; k < part.i.length; k += 3) fl ? this.t(base + part.i[k], base + part.i[k + 2], base + part.i[k + 1]) : this.t(base + part.i[k], base + part.i[k + 1], base + part.i[k + 2]);
    return [base, this.count];
  }
  done(d) {
    const n = this.count, wx = new Float32Array(n * 4), hs = new Float32Array(n * 2), W = d && d.weather || { mud: 0, soot: 0, wet: 0, wear: 0 }, seed = d ? d.wseed : 0;
    for (let k = 0; k < n; k++) { const bn = this.si[k * 4], loose = bn === 19 || bn === 20 || bn === 23, y = loose ? .95 : this.p[k * 3 + 1], x = loose ? 0 : this.p[k * 3], z = this.p[k * 3 + 2], kind = this.wk[k], h = this.hem[k], o = k * 4; hs[k * 2] = h; hs[k * 2 + 1] = seed; if (!kind) continue;
      const low = sat((.72 - y) / .68), knee = Math.exp(-((y - .48) ** 2) / .008) * sat(z * 8 + .4), elbow = Math.exp(-((Math.abs(x) - .36) ** 2 + (y - 1.16) ** 2) / .012), edge = 1 - h, q = kind === 3 ? .45 : 1;
      wx[o] = W.mud * sat(low * low * 1.15 + knee * .75 + elbow * .6 + edge * .35 + .10) * q; wx[o + 1] = W.soot * sat(.30 + .6 * sat((y - 1.0) / .6) + edge * .2) * (kind === 3 ? .6 : 1); wx[o + 2] = W.wet * sat(kind === 3 ? .5 : .55 + .5 * sat((y - 1.25) / .25) + .5 * sat((.5 - y) / .5)); wx[o + 3] = W.wear * (kind === 3 ? 0 : 1) * (kind === 2 ? 2 : kind === 1 ? 1 : -1); }
    return { position: new Float32Array(this.p), normal: new Float32Array(this.n), uv: new Float32Array(this.uv), color: new Float32Array(this.c), aMat: new Float32Array(this.m), aWx: wx, aHs: hs, skinIndex: new Uint8Array(this.si), skinWeight: new Float32Array(this.sw), slot: new Uint8Array(this.sl), index: n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), marks: this.marks };
  }
}
/* 안쪽을 보는 면이면 뒤집는다(그림자 밀어내기가 법선을 쓴다) */
function outward(g) { const n = g.p.length / 3, c = [0, 0, 0]; for (let k = 0; k < g.p.length; k++) c[k % 3] += g.p[k] / n; let s = 0, l = 0; for (let k = 0; k < g.p.length; k += 3) { const x = g.p[k] - c[0], y = g.p[k + 1] - c[1], z = g.p[k + 2] - c[2]; s += g.n[k] * x + g.n[k + 1] * y + g.n[k + 2] * z; l += Math.hypot(x, y, z); } if (s > -.06 * l) return g; const i = g.i.slice(); for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } return Object.assign({}, g, { n: Array.from(g.n, v => -v), i }); }
export function normals(p, idx, n) {
  n = n || new Float32Array(p.length); n.fill(0);
  for (let k = 0; k < idx.length; k += 3) { const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
  for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; } return n;
}
export function grad(f, x, y, z, e) { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }
/* 거리장 → 망 (표면 근처 칸만 셈하는 surface nets). h 칸 크기, o.fine 법선 간격, o.ao 그늘 거리 */
export function nets(f, lo, hi, h, o) {
  o = o || {}; const B = 4, bx = Math.ceil((hi[0] - lo[0]) / h / B), by = Math.ceil((hi[1] - lo[1]) / h / B), bz = Math.ceil((hi[2] - lo[2]) / h / B), nx = bx * B + 1, ny = by * B + 1, nz = bz * B + 1;
  const D = new Float32Array(nx * ny * nz).fill(NaN), I = new Int32Array(nx * ny * nz).fill(-1), id = (x, y, z) => x + nx * (y + ny * z), act = [], R = h * B * .87 * (o.lip || 1.25);
  for (let z = 0; z < bz; z++) for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) {
    if (Math.abs(f(lo[0] + (x + .5) * B * h, lo[1] + (y + .5) * B * h, lo[2] + (z + .5) * B * h)) > R) continue; act.push([x * B, y * B, z * B]);
    for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const k = id(x * B + a, y * B + b, z * B + c); if (D[k] !== D[k]) D[k] = f(lo[0] + (x * B + a) * h, lo[1] + (y * B + b) * h, lo[2] + (z * B + c) * h); }
  }
  const P = [], N = [], idx = [], cells = [];
  for (const [X, Y, Z] of act) for (let z = Z; z < Z + B; z++) for (let y = Y; y < Y + B; y++) for (let x = X; x < X + B; x++) {
    let s = 0, cx = 0, cy = 0, cz = 0, k = 0; const d = []; for (let q = 0; q < 8; q++) { const v = D[id(x + (q & 1), y + (q >> 1 & 1), z + (q >> 2))]; d.push(v); if (v < 0) s++; } if (s === 0 || s === 8) continue;
    for (let q = 0; q < 8; q++) for (let ax = 1; ax < 8; ax <<= 1) { if (q & ax) continue; const a = d[q], b = d[q | ax]; if (a < 0 === b < 0) continue; const t = a / (a - b); cx += (q & 1) + (ax === 1 ? t : 0); cy += (q >> 1 & 1) + (ax === 2 ? t : 0); cz += (q >> 2) + (ax === 4 ? t : 0); k++; }
    let px = lo[0] + (x + cx / k) * h, py = lo[1] + (y + cy / k) * h, pz = lo[2] + (z + cz / k) * h; const e = o.fine || h * .35; let g;
    for (let r = 0; r < 2; r++) { g = grad(f, px, py, pz, e); const v = clamp(f(px, py, pz), -h * .5, h * .5) * .8; px -= g[0] * v; py -= g[1] * v; pz -= g[2] * v; }
    I[id(x, y, z)] = P.length / 3; P.push(px, py, pz); g = grad(f, px, py, pz, e); N.push(g[0], g[1], g[2]); cells.push(x, y, z);
  }
  for (let k = 0; k < cells.length; k += 3) {
    const x = cells[k], y = cells[k + 1], z = cells[k + 2], me = id(x, y, z), d0 = D[me], face = (dd, a, b, c) => { a = I[a]; b = I[b]; c = I[c]; const m = I[me]; if (a < 0 || b < 0 || c < 0) return; d0 < 0 ? idx.push(m, a, b, m, b, c) : idx.push(m, b, a, m, c, b); };
    if (y > 0 && z > 0 && d0 < 0 !== D[id(x + 1, y, z)] < 0) face(0, id(x, y - 1, z), id(x, y - 1, z - 1), id(x, y, z - 1));
    if (x > 0 && z > 0 && d0 < 0 !== D[id(x, y + 1, z)] < 0) face(1, id(x, y, z - 1), id(x - 1, y, z - 1), id(x - 1, y, z));
    if (x > 0 && y > 0 && d0 < 0 !== D[id(x, y, z + 1)] < 0) face(2, id(x - 1, y, z), id(x - 1, y - 1, z), id(x, y - 1, z));
  }
  /* 감은 방향이 법선과 다르면 뒤집는다 */
  let s = 0; for (let k = 0; k < Math.min(idx.length, 900); k += 3) { const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3, u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]; s += V.dot(V.cross(u, v), [N[a], N[a + 1], N[a + 2]]) > 0 ? 1 : -1; }
  if (s < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const part = { p: P, n: N, i: idx }; if (o.ao) { part.c = []; for (let k = 0; k < P.length; k += 3) { const a = occl(o.aof || f, P[k], P[k + 1], P[k + 2], N[k], N[k + 1], N[k + 2], o.ao); part.c.push(a, a, a); } } return part;
}
/* 거리장 그늘 */
export function occl(f, x, y, z, a, b, c, d) { let s = 0, w = 0; for (let k = 1; k <= 3; k++) { const t = d * k / 3, q = 1 / k; s += q * clamp(f(x + a * t, y + b * t, z + c * t) / t, 0, 1); w += q; } return .46 + .54 * Math.pow(s / w, .8); }
/* 격자 망: fn(i,j) → {p, n?, uv?, c?}. wrap 이면 i 가 이어진다 */
export function grid(nu, nv, fn, o) {
  o = o || {}; const p = [], uv = [], c = [], n0 = [], i = [], W = nu + 1; let has = false, hc = false;
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const q = fn(a / nu, b / nv, a, b); p.push(q.p[0], q.p[1], q.p[2]); uv.push(...(q.uv || [a / nu, b / nv])); const e = q.c; if (e !== undefined) hc = true; c.push(...(e === undefined ? [1, 1, 1] : typeof e === 'number' ? [e, e, e] : e)); if (q.n) { has = true; n0.push(q.n[0], q.n[1], q.n[2]); } else n0.push(0, 0, 0); }
  for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const k = b * W + a; o.flip ? i.push(k, k + W, k + 1, k + 1, k + W, k + W + 1) : i.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  let n = normals(p, i);
  if (has) { /* 준 법선과 감은 방향을 맞춘다 */ let q = 0; for (let k = 0; k < n.length; k++) q += n[k] * n0[k]; if (q < 0) { for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } n = normals(p, i); } }
  if (o.wrap) for (let b = 0; b <= nv; b++) { const k = b * W * 3, e = k + nu * 3; for (let d = 0; d < 3; d++) n[k + d] = n[e + d] = n[k + d] + n[e + d]; const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; for (let d = 0; d < 3; d++) n[k + d] = n[e + d] = n[k + d] / l; }
  if (o.pole0) fix(0); if (o.pole1) fix(nv); function fix(b) { let s = [0, 0, 0]; for (let a = 0; a <= nu; a++) for (let d = 0; d < 3; d++) s[d] += n[(b * W + a) * 3 + d]; s = V.norm(s); for (let a = 0; a <= nu; a++) for (let d = 0; d < 3; d++) n[(b * W + a) * 3 + d] = s[d]; }
  if (has) for (let k = 0; k < n.length; k += 3) if (n0[k] || n0[k + 1] || n0[k + 2]) { n[k] = n0[k]; n[k + 1] = n0[k + 1]; n[k + 2] = n0[k + 2]; }
  return { p, n: Array.from(n), uv, i, c: hc ? c : undefined, W };
}
/* 회전체: prof [[반지름, 높이], ...] 아래→위 */
export function lathe(prof, seg, o) { o = o || {}; const n = prof.length - 1, sx = o.sx || 1, sz = o.sz || 1; return grid(seg, n, (u, v, a, b) => { const t = u * TAU, r = prof[b]; return { p: [Math.sin(t) * r[0] * sx, r[1] + (o.wave ? o.wave(t, r[0]) : 0), Math.cos(t) * r[0] * sz], uv: [u * (o.ru || 4), v * (o.rv || 1)] }; }, { wrap: true }); }
/* 관: 길을 따라가는 원통. rad(t) → 반지름 또는 [가로, 세로], 양 끝은 막는다 */
export function tube(path, rad, seg, o) {
  o = o || {}; const n = path.length, F = []; let up = o.up || [0, 0, 1], L = [0];
  for (let k = 0; k < n; k++) { const d = V.norm(V.sub(path[Math.min(n - 1, k + 1)], path[Math.max(0, k - 1)])); let z = V.mad(up, d, -V.dot(up, d)); if (V.len(z) < 1e-3) z = V.cross(d, [1, 0, 0]); z = V.norm(z); F.push({ x: V.cross(d, z), z, d }); up = z; if (k) L.push(L[k - 1] + V.len(V.sub(path[k], path[k - 1]))); }
  const g = grid(seg, n + 1, (u, v, a, b) => { const k = clamp(b - 1, 0, n - 1), e = b === 0 || b === n + 1 ? 0.001 : 1, r = typeof rad === 'function' ? rad(k / (n - 1), u * TAU) : rad, rx = (r[0] === undefined ? r : r[0]) * e, rz = (r[0] === undefined ? r : r[1]) * e, t = u * TAU; return { p: V.add(path[k], V.add(V.mul(F[k].x, Math.cos(t) * rx), V.mul(F[k].z, Math.sin(t) * rz))), uv: [u * (o.ru || 1), L[k] * (o.rv || 20)], c: o.c ? o.c(k / (n - 1), t) : undefined }; }, { wrap: true, flip: true });
  return g;
}
export const cyl = (a, b, r0, r1, seg, o) => { /* 모서리가 선 원기둥 */
  const d = V.norm(V.sub(b, a)), f = M.aim(a, d, Math.abs(d[2]) > .9 ? [0, 1, 0] : [0, 0, 1]), L = V.len(V.sub(b, a)), e = Math.min(r0, r1, L) * .12, P = [[.0001, 0], [r0 - e, 0], [r0, e], [r1, L - e], [r1 - e, L], [.0001, L]], g = lathe(P, seg || 12, Object.assign({ ru: 1, rv: 1 }, o)); return move(g, f); };
export function move(g, xf, sc) { const p = g.p.slice(), n = g.n.slice(); for (let k = 0; k < p.length; k += 3) { const a = [p[k] * (sc ? sc[0] : 1), p[k + 1] * (sc ? sc[1] : 1), p[k + 2] * (sc ? sc[2] : 1)], q = M.pt(xf, a), b = V.norm(M.dir(xf, [n[k] / (sc ? sc[0] : 1), n[k + 1] / (sc ? sc[1] : 1), n[k + 2] / (sc ? sc[2] : 1)])); p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; n[k] = b[0]; n[k + 1] = b[1]; n[k + 2] = b[2]; } return Object.assign({}, g, { p, n }); }
export function join(list) { const o = { p: [], n: [], uv: [], i: [], c: [] }; for (const g of list) { const b = o.p.length / 3, n = g.p.length / 3; for (const v of g.p) o.p.push(v); for (const v of g.n) o.n.push(v); if (g.uv) for (const v of g.uv) o.uv.push(v); else for (let k = 0; k < n * 2; k++) o.uv.push(0); if (g.c) for (const v of g.c) o.c.push(v); else for (let k = 0; k < n * 3; k++) o.c.push(1); for (const v of g.i) o.i.push(v + b); } return o; }
/* 모서리를 둥글린 상자 */
export function box(a, b, c, r, o) { /* 반 길이 a,b,c */
  const s = (o && o.seg) || 2, L = []; r = Math.min(r, a, b, c);
  const face = (X, Y, Z, hx, hy, hz) => { const n = 2 * s + 1, ax = [], f = h => { const q = []; for (let k = 0; k <= s; k++) q.push(-h + r - r * Math.tan(PI / 4 * (1 - k / s))); for (let k = 0; k <= s; k++) q.push(h - r + r * Math.tan(PI / 4 * k / s)); return q; }, ux = f(hx), uy = f(hy); return grid(n, n, (u, v, i, j) => { const q = [ux[i], uy[j], hz], c = [clamp(q[0], -hx + r, hx - r), clamp(q[1], -hy + r, hy - r), hz - r], d = V.norm(V.sub(q, c)), P = V.mad(c, d, r), w = z => [X[0] * z[0] + Y[0] * z[1] + Z[0] * z[2], X[1] * z[0] + Y[1] * z[1] + Z[1] * z[2], X[2] * z[0] + Y[2] * z[1] + Z[2] * z[2]]; return { p: w(P), n: w(d), uv: [q[0] * 8, q[1] * 8] }; }); };
  L.push(face([1, 0, 0], [0, 1, 0], [0, 0, 1], a, b, c), face([-1, 0, 0], [0, 1, 0], [0, 0, -1], a, b, c), face([0, 0, -1], [0, 1, 0], [1, 0, 0], c, b, a), face([0, 0, 1], [0, 1, 0], [-1, 0, 0], c, b, a), face([1, 0, 0], [0, 0, -1], [0, 1, 0], a, c, b), face([1, 0, 0], [0, 0, 1], [0, -1, 0], a, c, b)); return join(L);
}
/* 얇은 판에 두께: 앞면 격자 + 뒷면 + 둘레 */
export function shell(nu, nv, fn, th, o) {
  o = o || {}; const A = grid(nu, nv, fn, o), W = nu + 1, n = A.p.length / 3, p = A.p.slice(), q = A.n.slice(), uv = A.uv.slice(), c = A.c ? A.c.slice() : undefined, i = A.i.slice();
  for (let k = 0; k < n; k++) { for (let d = 0; d < 3; d++) { p.push(A.p[k * 3 + d] - A.n[k * 3 + d] * th); } for (let d = 0; d < 3; d++) q.push(-A.n[k * 3 + d]); uv.push(A.uv[k * 2], A.uv[k * 2 + 1]); if (c) for (let d = 0; d < 3; d++) c.push(A.c[k * 3 + d] * .7); }
  for (let k = 0; k < A.i.length; k += 3) i.push(A.i[k] + n, A.i[k + 2] + n, A.i[k + 1] + n);
  /* 둘레: 법선이 바깥을 보는 점을 따로 둔다(앞뒤 법선을 이으면 가운데가 0 이 되어 반짝인다) */
  const at = k => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]], put = (k, m, d) => { const id = p.length / 3; for (let j = 0; j < 3; j++) p.push(p[m * 3 + j]); q.push(d[0], d[1], d[2]); uv.push(uv[k * 2], uv[k * 2 + 1]); if (c) for (let j = 0; j < 3; j++) c.push(c[k * 3 + j] * .9); return id; };
  const side = (ks, inner) => { let pa = -1, pb = -1; ks.forEach((k, x) => { let d = V.sub(at(k), at(inner[x])); d = V.norm(d); const A = put(k, k, d), B_ = put(k, k + n, d); if (x) { const f = V.cross(V.sub(at(A), at(pa)), V.sub(at(pb), at(pa))); V.dot(f, d) > 0 ? i.push(pa, A, pb, A, B_, pb) : i.push(pa, pb, A, A, pb, B_); } pa = A; pb = B_; }); };
  const R0 = Array.from({ length: nu + 1 }, (_, a) => a), C0 = Array.from({ length: nv + 1 }, (_, b) => b * W); side(R0, R0.map(k => k + W)); side(R0.map(k => nv * W + k), R0.map(k => (nv - 1) * W + k)); if (!o.wrap) { side(C0, C0.map(k => k + 1)); side(C0.map(k => k + nu), C0.map(k => k + nu - 1)); }
  return { p, n: q, uv, c, i };
}
