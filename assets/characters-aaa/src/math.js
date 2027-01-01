/* 공용 인물 생성기 · 수학과 난수. three.js 에 기대지 않는다(워커에서도 돈다). 단위 m, 앞 +z, 위 +y, 인물의 왼쪽 +x */
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const gauss = (x, s) => Math.exp(-x * x / (2 * s * s));
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], mad: (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  lerp: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
};
/* 3×4 강체 변환: {x,y,z 축(열), p} */
export const M = {
  id: () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], p: [0, 0, 0] }),
  dir: (m, v) => [m.x[0] * v[0] + m.y[0] * v[1] + m.z[0] * v[2], m.x[1] * v[0] + m.y[1] * v[1] + m.z[1] * v[2], m.x[2] * v[0] + m.y[2] * v[1] + m.z[2] * v[2]],
  pt: (m, v) => V.add(M.dir(m, v), m.p),
  mul: (a, b) => ({ x: M.dir(a, b.x), y: M.dir(a, b.y), z: M.dir(a, b.z), p: M.pt(a, b.p) }),
  inv: m => { const x = [m.x[0], m.y[0], m.z[0]], y = [m.x[1], m.y[1], m.z[1]], z = [m.x[2], m.y[2], m.z[2]], r = { x, y, z, p: [0, 0, 0] }; r.p = V.mul(M.dir(r, m.p), -1); return r; },
  at: p => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], p }),
  /* y 축을 dir 로 세우고 z 축을 되도록 fwd 쪽으로 */
  aim: (p, dir, fwd) => { const y = V.norm(dir); let z = V.mad(fwd, y, -V.dot(fwd, y)); if (V.len(z) < 1e-4) z = Math.abs(y[1]) < .9 ? V.cross(y, [0, 1, 0]) : [0, 0, 1]; z = V.norm(z); z = V.norm(V.mad(z, y, -V.dot(z, y))); return { x: V.cross(y, z), y, z, p }; },
  rot: (axis, a) => { const [x, y, z] = V.norm(axis), c = Math.cos(a), s = Math.sin(a), t = 1 - c; return { x: [t * x * x + c, t * x * y + s * z, t * x * z - s * y], y: [t * x * y - s * z, t * y * y + c, t * y * z + s * x], z: [t * x * z + s * y, t * y * z - s * x, t * z * z + c], p: [0, 0, 0] }; },
  euler: (rx, ry, rz, p) => { const m = M.mul(M.mul(M.rot([0, 1, 0], ry || 0), M.rot([1, 0, 0], rx || 0)), M.rot([0, 0, 1], rz || 0)); m.p = p || [0, 0, 0]; return m; }
};
/* 씨앗 난수: 이름표마다 따로 흐르는 줄기라서 항목을 더해도 다른 항목의 값이 바뀌지 않는다 */
export function hash(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); return (h ^ h >>> 16) >>> 0; }
export function rng(seed, tag) {
  let a = hash(seed + '|' + (tag || ''));
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.f = (a, b) => a + (b - a) * r(); r.s = k => (r() * 2 - 1) * (k === undefined ? 1 : k); r.i = n => Math.floor(r() * n); r.b = p => r() < p;
  r.g = (k, lim) => { const v = Math.sqrt(-2 * Math.log(1 - r() + 1e-12)) * Math.cos(TAU * r()); return clamp(v, -(lim || 2.2), lim || 2.2) * k; };
  r.pick = a => a[Math.floor(r() * a.length)];
  r.w = o => { const k = Object.keys(o); let t = 0; k.forEach(q => t += o[q]); let v = r() * t; for (const q of k) { v -= o[q]; if (v <= 0) return q; } return k[k.length - 1]; };
  return r;
}
/* 값 잡음(매끈) */
const PRM = new Uint8Array(512); { const r = rng('perm', 7), a = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = r.i(i + 1); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) PRM[i] = a[i & 255]; }
export function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const h = (a, b, c) => PRM[PRM[PRM[(X + a) & 255] + ((Y + b) & 255)] + ((Z + c) & 255)] / 255;
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
export const fbm = (x, y, z) => noise3(x, y, z) * .6 + noise3(x * 2.1 + 7, y * 2.1, z * 2.1) * .28 + noise3(x * 4.3, y * 4.3 + 3, z * 4.3) * .12;
/* 표 보간: [[x, v...], ...] 단조 에르미트 */
export function curve(T) {
  const n = T.length, w = T[0].length - 1, m = T.map(() => new Array(w).fill(0));
  for (let c = 1; c <= w; c++) for (let i = 1; i < n - 1; i++) { const a = (T[i][c] - T[i - 1][c]) / (T[i][0] - T[i - 1][0]), b = (T[i + 1][c] - T[i][c]) / (T[i + 1][0] - T[i][0]); m[i][c - 1] = a * b <= 0 ? 0 : 2 * a * b / (a + b); }
  return x => {
    if (x <= T[0][0]) return T[0].slice(1); if (x >= T[n - 1][0]) return T[n - 1].slice(1);
    let i = 0; while (x > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = (x - T[i][0]) / h, t2 = t * t, t3 = t2 * t, o = [];
    for (let c = 1; c <= w; c++) o.push((2 * t3 - 3 * t2 + 1) * T[i][c] + (t3 - 2 * t2 + t) * h * m[i][c - 1] + (-2 * t3 + 3 * t2) * T[i + 1][c] + (t3 - t2) * h * m[i + 1][c - 1]); return o;
  };
}
/* 거리장 조각 */
export const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - h * h / (4 * k); };
export const smax = (a, b, k) => -smin(-a, -b, k);
export function ell(x, y, z, a, b, c) { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }
/* 굵기가 변하는 마디 */
export function cone(px, py, pz, a, b, r0, r1) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], x = px - a[0], y = py - a[1], z = pz - a[2], h = sat((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (r0 + (r1 - r0) * h); }
export function rbox(x, y, z, a, b, c, r) { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; }
/* 색: '#rrggbb' → 선형 */
const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
export function rgb(h) { if (Array.isArray(h)) return h; const n = parseInt(h.slice(1), 16); return [lin((n >> 16 & 255) / 255), lin((n >> 8 & 255) / 255), lin((n & 255) / 255)]; }
export const tint = (c, k) => { c = rgb(c); return [c[0] * k, c[1] * k, c[2] * k]; };
export const mixc = (a, b, t) => V.lerp(rgb(a), rgb(b), t);
