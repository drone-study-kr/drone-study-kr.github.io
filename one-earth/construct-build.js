/* One Earth 박물관 · 짓는 모습이 있는 모형을 묶는다 (모듈). 작업자(construct-worker.js)에서 돌고, 작업자를 못 쓰면 화면 쪽에서 그대로 부른다
   모양 → 덩어리는 중앙 전시의 묶음 코드(museum-lobby/exhibit-build.js)를 그대로 쓰고, 여기서는 세 가지만 더한다
     · w  꼭짓점마다 놓이는 때 · 걷히는 때 · 내려오는 높이
     · a,s 단계마다(.2 · .5 · .85 · 1) 그때까지 지은 것만으로 셈한 그늘과 해. 지붕이 없는 동안에는 안이 환하고, 덮이면 어두워진다
     · cnt 놓이는 차례로 늘어놓은 삼각형의 누적 수. 아직 짓지 않은 것은 아예 그리지 않는다
   job({ build: 'giza', lod: 1 }) → 위의 덩어리, 그 밖(job({ id: 'pantheon', lods: [2], … }))은 exhibit-build.js 와 같다 */
import * as T from '../assets/literary-assets/vendor/three-r188/three.js';
import { job as weld, spot } from '../museum-lobby/exhibit-build.js?v=2';
import './construct-sites.js?v=2';
const A = globalThis.USAN_AAA; export const STAGE = [.2, .5, .85, 1];

/* 그때까지 선 것만 남긴 모양 */
function upto(g, t) { const o = { B: {}, min: g.min, max: g.max, lights: [] }, k = Math.round(t * 254); for (const m in g.B) { const b = g.B[m], w = g.W[m], i = new Uint32Array(b.ni); let n = 0; for (let e = 0; e < b.ni; e += 3) { const q = b.i[e] * 3; if (w && (w[q] > k || w[q + 1] !== 255)) continue; i[n++] = b.i[e]; i[n++] = b.i[e + 1]; i[n++] = b.i[e + 2]; } o.B[m] = { p: b.p, i, ni: n }; } return o; }
/* 해가 닿는 정도: 겉면 둘레 칸에서 해 쪽으로 네 갈래를 쏘아 본다(exhibit-build.js 와 같은 셈) */
function light(O, nx, ny, nz) {
  const sz = nx * ny, G = new Uint8Array(O.length).fill(255), rays = [[.03, 0], [-.03, .02], [0, -.035], [.01, .03]].map(([a, b]) => { const x = spot[0] + a, y = spot[1] + b * .6, z = spot[2] - b, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
  const near = (c, x, y, z) => { for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j, Z = z + k; if (X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz && O[c + i + j * nx + k * sz]) return true; } return false; };
  for (let z = 0, c = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, c++) { if (O[c] || !near(c, x, y, z)) continue; let s = 0; for (const r of rays) { let q = 1, a = x + .5 + r[0] * 1.2, b = y + .5 + r[1] * 1.2, d = z + .5 + r[2] * 1.2; for (let n = 0; n < 150; n++) { a += r[0]; b += r[1]; d += r[2]; if (a < 0 || b >= ny || d < 0 || a >= nx || d >= nz) break; if (O[(a | 0) + (b | 0) * nx + (d | 0) * sz]) { q = 0; break; } } s += q; } G[c] = s * 63.75; }
  const H = G.slice(); for (let c = sz, e = O.length - sz; c < e; c++) { if (!O[c]) continue; let s = 0, n = 0; for (const q of [1, -1, nx, -nx, sz, -sz]) if (!O[c + q]) { s += G[c + q]; n++; } H[c] = n ? s / n : 0; } return H;
}
/* 꼭짓점마다 그늘과 해를 읽는다(models.js 의 bake 와 같은 식) */
function shade(p, n, V) {
  const { O, L, a, b, c, min, inv, cell: cs } = V, N = n.length / 4, ao = new Uint8Array(N), su = new Uint8Array(N), at2 = (i, j, k, D, e) => i < 0 || j < 0 || k < 0 || i >= a || j >= b || k >= c ? e : D[i + a * (j + b * k)];
  const at = (x, y, z, D, e, r) => { const i = Math.round((x - min[0]) * inv[0] * a - .5), j = Math.round((y - min[1]) * inv[1] * b - .5), k = Math.round((z - min[2]) * inv[2] * c - .5); return r ? (at2(i, j, k, D, e) + at2(i + r, j, k, D, e) + at2(i - r, j, k, D, e) + at2(i, j + r, k, D, e) + at2(i, j - r, k, D, e) + at2(i, j, k + r, D, e) + at2(i, j, k - r, D, e)) / 7 : at2(i, j, k, D, e); };
  for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], nx = n[i * 4] / 32767, ny = n[i * 4 + 1] / 32767, nz = n[i * 4 + 2] / 32767, oc = at(x + nx * cs * 1.6, y + ny * cs * 1.6, z + nz * cs * 1.6, O, 0) * .26 + at(x + nx * cs * 3.4, y + ny * cs * 3.4, z + nz * cs * 3.4, O, 0, 1) * .34 + at(x + nx * cs * 7, y + (ny + .3) * cs * 7, z + nz * cs * 7, O, 0, 3) * .46; ao[i] = Math.max(0, 255 - oc * 1.05); su[i] = at(x + nx * cs * 1.9, y + ny * cs * 1.9, z + nz * cs * 1.9, L, 255, 1); }
  return [ao, su];
}
/* 작은 모형용 재료는 한 번만 짓는다 */
function grids(id, res) {
  const s = A.sites[id], g = new A.Ctx(1, 7); g.THREE = T; g.base = true; s.build(g, A.util);
  return { g, V: STAGE.map(t => { const v = A.volume(T, upto(g, t), s.res * res), I = v.vol.image; return { O: I.data, L: light(I.data, I.width, I.height, I.depth), a: I.width, b: I.height, c: I.depth, min: v.min, inv: v.inv, cell: v.cell }; }) };
}
export function job(q) {
  if (!q.build) return weld(q); const t0 = performance.now(), id = 'c-' + q.build, l = q.lod, defs = Object.assign({}, A.MATS, A.sites[id].mats); A.lastCtx = null;
  const { res, tr } = weld({ id, lods: [l], size: q.size }), g = A.lastCtx, { g: h, V } = grids(id, q.res || 1), out = res.lods[l];
  for (const kind in out) {
    const o = out[kind], nv = o.n.length / 4, W = new Uint8Array(nv * 4), names = Object.keys(g.B).filter(n => g.B[n].ni && (defs[n].leaf ? 'leaf' : defs[n].two ? 'two' : 'solid') === kind); let at = 0;
    for (const n of names) { const w = g.W[n], c = g.B[n].nv; for (let i = 0; i < c; i++) { const a = (at + i) * 4; W[a] = w ? w[i * 3] : 0; W[a + 1] = w ? w[i * 3 + 1] : 255; W[a + 2] = w ? w[i * 3 + 2] : 0; } at += c; } if (at !== nv) throw new Error(id + ' ' + kind + ': 꼭짓점 수가 다름 ' + at + '/' + nv);
    /* 삼각형을 놓이는 차례로 */ const nt = o.i.length / 3, key = new Uint8Array(nt), cnt = new Uint32Array(256); for (let t = 0; t < nt; t++) { const k = Math.min(W[o.i[t * 3] * 4], W[o.i[t * 3 + 1] * 4], W[o.i[t * 3 + 2] * 4]); key[t] = k; cnt[k]++; } let s = 0; const pos = new Uint32Array(256); for (let k = 0; k < 256; k++) { pos[k] = s; s += cnt[k]; cnt[k] = s * 3; }
    const ix = new o.i.constructor(o.i.length); for (let t = 0; t < nt; t++) { const d = pos[key[t]]++ * 3; ix[d] = o.i[t * 3]; ix[d + 1] = o.i[t * 3 + 1]; ix[d + 2] = o.i[t * 3 + 2]; }
    const ao = new Uint8Array(nv * 4), su = new Uint8Array(nv * 4); V.forEach((v, e) => { const r = shade(o.p, o.n, v); for (let i = 0; i < nv; i++) { ao[i * 4 + e] = r[0][i]; su[i * 4 + e] = r[1][i]; } });
    Object.assign(o, { i: ix, w: W, a: ao, s: su, cnt }); tr.push(ix.buffer, W.buffer, ao.buffer, su.buffer, cnt.buffer);
  }
  /* 그때까지 지은 높이: 이름표가 따라 오른다 */ res.hgt = new Float32Array(256); for (const n in h.B) { if (/leaf|timber|rope|bronze/.test(n)) continue; const b = h.B[n], w = h.W[n]; if (w) for (let i = 0; i < b.nv; i++) if (w[i * 3 + 1] === 255) res.hgt[w[i * 3]] = Math.max(res.hgt[w[i * 3]], b.p[i * 3 + 1]); } for (let k = 1; k < 256; k++) res.hgt[k] = Math.max(res.hgt[k], res.hgt[k - 1]);
  res.R = h.plateR; res.bottom = h.bottom; res.top = h.max[1]; res.drop = A.construct[q.build].drop; res.build = q.build; res.ms = Math.round(performance.now() - t0); return { res, tr };
}
