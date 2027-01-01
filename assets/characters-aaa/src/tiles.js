/* 공용 인물 생성기 · 결 아틀라스(층 17장). R·G 기울기, B 밝기, A 거칠기 보정. 모든 인물과 소품이 이 한 장을 함께 쓴다 */
import { clamp, TAU, rng, noise3, ss, gauss } from './math.js';
export const TILE = { plain: 0, linen: 1, wool: 2, twill: 3, leather: 4, metal: 5, lamellar: 6, mail: 7, hair: 8, wood: 9, fur: 10, nylon: 11, paper: 12, bamboo: 13, skin: 14, rope: 15, grime: 16 };
const pn = (u, v, f, s) => { /* 이어지는 잡음 */ const w = (a, b) => noise3(a * f + s * 17, b * f + s * 5, s * 3.7), x = ss(0, 1, u), y = ss(0, 1, v); return (w(u, v) * (1 - x) + w(u - 1, v) * x) * (1 - y) + (w(u, v - 1) * (1 - x) + w(u - 1, v - 1) * x) * y; };
const fb = (u, v, f, s) => pn(u, v, f, s) * .55 + pn(u, v, f * 2, s + 1) * .3 + pn(u, v, f * 4, s + 2) * .15;
const sn = v => Math.sin(v * TAU);
const H = [
  (u, v) => [.5 + .2 * (fb(u, v, 8, 1) - .5), 1, 0],
  (u, v) => { const n = 32, a = Math.sin(u * n * TAU / 2), b = Math.sin(v * n * TAU / 2), c = (Math.floor(u * n) + Math.floor(v * n)) & 1, h = c ? Math.abs(a) * (.7 + .3 * Math.abs(b)) : Math.abs(b) * (.7 + .3 * Math.abs(a)), s = pn(u * 1, v, 6, 9); return [h * .8 + s * .2, .80 + .2 * h + .12 * (pn(u, v, 24, 3) - .5), .05]; },
  (u, v) => { const h = fb(u, v, 26, 4); return [h * 1.1, .78 + .36 * h, .12]; },
  (u, v) => { const t = (u * 24 + v * 24) % 1, h = Math.pow(Math.abs(Math.sin(t * Math.PI)), .7) * (.75 + .25 * Math.abs(sn(v * 24))); return [h * .8 + .2 * pn(u, v, 10, 5), .82 + .18 * h + .1 * (pn(u, v, 7, 6) - .5), 0]; },
  (u, v) => { const a = pn(u, v, 22, 7), b = pn(u, v, 44, 8), c = Math.pow(1 - Math.abs(a * 2 - 1), 6), h = .6 + .3 * b - .5 * c; return [h, .88 + .2 * (fb(u, v, 5, 9) - .5) - .22 * c, c * .2 - .05]; },
  (u, v) => { const s = pn(u * 1, v, 3, 2), a = fb(u, v, 9, 11), sc = Math.pow(1 - Math.abs(pn(u, v, 12, 12) * 2 - 1), 26); return [.5 + .12 * a - .25 * sc, .86 + .22 * (a - .5) + .12 * sc, .22 * (fb(u, v, 6, 13) - .5) + .1 * s]; },
  (u, v) => { const R = 6, C = 10, y = v * R, row = Math.floor(y), fy = y - row, x = (u * C + (row & 1) * .5) % 1, e = Math.min(x, 1 - x) * 2, top = ss(0, .12, fy) * ss(0, .16, e) * (fy > .8 ? 1 - (fy - .8) * 1.5 : 1), hole = Math.max(gauss(x - .5, .045) * gauss(fy - .25, .05), gauss(x - .5, .045) * gauss(fy - .62, .05)), lace = gauss(x - .5, .07) * ss(.22, .28, fy) * ss(.65, .6, fy), h = top * (.55 + .45 * Math.sin(x * Math.PI)) * (.6 + .4 * fy) + lace * .25 - hole * .3; return [h * 2.4, .32 + .72 * top - .3 * hole - .15 * lace, .1 * lace]; },
  (u, v) => { const n = 20, y = v * n, r = Math.floor(y), x = u * n + (r & 1) * .5, fx = x - Math.floor(x) - .5, fy = y - r - .5, q = Math.hypot(fx, fy), h = gauss(q - .36, .1); return [h * 1.6, .22 + .85 * h, 0]; },
  (u, v) => { const a = pn(u * 1, v, 1, 21), s = pn((u + .02 * sn(v)) % 1, v * .06, 40, 22), b = pn(u, v * .1, 90, 23), h = s * .65 + b * .35; return [h * 1.7, .45 + .85 * h, .1 * (h - .5)]; },
  (u, v) => { const w = .05 * sn(v) + .03 * sn(v * 2 + .3), g = pn((u + w + 1) % 1, v * .12, 26, 31), r = Math.pow(1 - Math.abs(pn((u + w + 1) % 1, v * .2, 12, 32) * 2 - 1), 4); return [g * .8 - r * .4, .74 + .36 * g - .26 * r, 0]; },
  (u, v) => { const s = pn((u + .05 * sn(v * 3)) % 1, v * .35, 34, 41), c = pn(u, v, 7, 42), h = s * .7 + c * .6; return [h * 2, .42 + .6 * h, .15]; },
  (u, v) => { const g = Math.max(gauss((u * 10) % 1 - .5, .05), gauss((v * 10) % 1 - .5, .05)), w = .5 + .5 * sn(u * 64) * sn(v * 64); return [.3 * g + .1 * w, .94 + .08 * g, -.08]; },
  (u, v) => { const a = pn(u, v * .15, 40, 51), b = pn(u * .15, v, 40, 52), c = fb(u, v, 4, 53); return [(a + b) * .35, .82 + .14 * (a + b - 1) + .22 * (c - .5), .1]; },
  (u, v) => { const n = 16, a = u * n + v * n, b = u * n - v * n, p = Math.abs(Math.sin(a * Math.PI)), q = Math.abs(Math.sin(b * Math.PI)), o = Math.sin(a * Math.PI) * Math.sin(b * Math.PI) > 0, h = o ? p : q; return [h * 1.3, .55 + .5 * h, 0]; },
  (u, v) => { const a = pn(u, v, 46, 61), b = pn(u, v, 23, 62), c = Math.pow(1 - Math.abs(b * 2 - 1), 4), h = a * .5 - c * .5; return [h * .55, .95 + .09 * (fb(u, v, 6, 63) - .5) * 2 - .05 * c, .12 * (a - .5)]; },
  (u, v) => { const t = (u * 8 + v * 8) % 1, h = Math.sqrt(Math.max(0, 1 - Math.pow(t * 2 - 1, 2))), s = pn(u, v, 50, 71); return [h * 1.6 + s * .3, .45 + .55 * h + .2 * (s - .5), 0]; }
];
/* 때·흠집 층: R 얼룩 · G 튄 자국 · B 긁힌 선 · A 구멍과 벗겨짐 */
function grime(N, D, o) {
  const r = rng('grime', 3), S = new Float32Array(N * N), C = new Float32Array(N * N);
  for (let k = 0; k < 420; k++) { const x = r() * N, y = r() * N, R = Math.pow(r(), 3) * N * .030 + N * .004; for (let b = -Math.ceil(R); b <= R; b++) for (let a = -Math.ceil(R); a <= R; a++) { const q = ((Math.floor(y + b) % N + N) % N) * N + (Math.floor(x + a) % N + N) % N, v = 1 - Math.hypot(a, b * .7) / R; if (v > 0) S[q] = Math.max(S[q], Math.min(1, v * 2.2)); } }
  for (let k = 0; k < 130; k++) { let x = r() * N, y = r() * N, a = r() * TAU, w = r.f(.35, 1); const L = r.f(.05, .35) * N; for (let t = 0; t < L; t++) { x += Math.cos(a); y += Math.sin(a); a += r.s(.03); const q = ((Math.floor(y) % N + N) % N) * N + (Math.floor(x) % N + N) % N; C[q] = Math.max(C[q], w * Math.sin(t / L * Math.PI)); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u0 = x / N, v0 = y / N, w1 = pn(u0, v0, 6, 81) - .5, w2 = pn(u0, v0, 6, 82) - .5, u = (u0 + w1 * .16 + 1) % 1, v = (v0 + w2 * .16 + 1) % 1, k = y * N + x, e = o + k * 4, c = fb(u, v, 9, 92), h = pn(u, v, 13, 95) * .7 + pn(u, v, 34, 96) * .3; D[e] = clamp(fb(u, v, 5, 91) * 1.5 * 255 - 64, 0, 255); D[e + 1] = clamp((S[k] * .8 + c * .35) * 255, 0, 255); D[e + 2] = C[k] * 255; D[e + 3] = clamp((h - .2) * 1.7 * 255, 0, 255); }
}
export function makeTiles(N) {
  const L = H.length + 1, D = new Uint8Array(N * N * 4 * L), h = new Float32Array(N * N);
  grime(N, D, H.length * N * N * 4); for (let l = 0; l < H.length; l++) { const B = new Float32Array(N * N * 2), o = l * N * N * 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = H[l](x / N, y / N), k = y * N + x; h[k] = q[0]; B[k * 2] = q[1]; B[k * 2 + 1] = q[2]; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, gx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * N / 128, gy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * N / 128, e = o + k * 4; D[e] = clamp(128 + gx * 110, 0, 255); D[e + 1] = clamp(128 + gy * 110, 0, 255); D[e + 2] = clamp(B[k * 2] * 200, 0, 255); D[e + 3] = clamp(128 + B[k * 2 + 1] * 255, 0, 255); } }
  return { data: D, size: N, layers: L };
}
