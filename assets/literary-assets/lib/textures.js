/* 절차적 PBR 텍스처. 한 벌 = 알베도(sRGB) 1장 + BRM 1장(R 범프 · G 거칠기 · B 금속성).
   모든 무늬는 이어 붙여도 이음매가 없도록 주기 노이즈로 만든다. 외부 그림 파일은 쓰지 않는다. */
import * as T from '../vendor/three-r188/three.js';
import { clamp, mix, sm, rng } from './geo.js';

let S = 1024, F = null;
/* 공용 노이즈 장(0~1) */
function fields(size) {
  if (F && F.S === size) return F; S = size;
  const perm = new Uint8Array(512), r = rng(77); for (let i = 0; i < 256; i++) perm[i] = i; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0, t = perm[i]; perm[i] = perm[j]; perm[j] = t; } for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const val = (fx, fy, oct, off) => { const o = new Float32Array(S * S); let amp = .5, tot = 0;
    for (let k = 0; k < oct; k++) { const ix = new Int32Array(S), jx = new Int32Array(S), wx = new Float32Array(S); for (let x = 0; x < S; x++) { const u = x / S * fx, i = u | 0, f = u - i; ix[x] = (i % fx) & 255; jx[x] = ((i + 1) % fx) & 255; wx[x] = f * f * (3 - 2 * f); }
      for (let y = 0; y < S; y++) { const v = y / S * fy, j = v | 0, f = v - j, w = f * f * (3 - 2 * f), a = perm[((j % fy) + off + k * 31) & 255], b = perm[(((j + 1) % fy) + off + k * 31) & 255];
        for (let x = 0; x < S; x++) { const p = perm[a + ix[x]], q = perm[a + jx[x]], s = perm[b + ix[x]], t = perm[b + jx[x]], m = p + (q - p) * wx[x], n = s + (t - s) * wx[x]; o[y * S + x] += amp * (m + (n - m) * w) / 255; } }
      tot += amp; amp *= .55; fx *= 2; fy *= 2; }
    for (let i = 0; i < o.length; i++) o[i] = clamp((o[i] / tot - .5) * 1.7 + .5); return o; };
  F = { S, low: val(3, 3, 5, 1), low2: val(4, 4, 5, 90), mid: val(14, 14, 4, 40), fine: val(70, 70, 3, 7), grain: val(4, 110, 3, 19), streak: val(60, 3, 4, 55) };
  return F;
}
export function freeFields() { F = null; }
function tex(data, srgb, aniso) { const t = new T.DataTexture(data, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
/* fn(x,y,i,o): o = {r,g,b(0~255), h(높이), ro, me} 를 채운다 */
export function bake(size, aniso, fn) {
  fields(size); const A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 4), o = { r: 0, g: 0, b: 0, h: 0, ro: 1, me: 0 };
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { o.me = 0; fn(x / S, y / S, i, o); const k = i * 4; A[k] = clamp(o.r, 0, 255); A[k + 1] = clamp(o.g, 0, 255); A[k + 2] = clamp(o.b, 0, 255); A[k + 3] = 255; B[k] = clamp(o.h) * 255; B[k + 1] = clamp(o.ro) * 255; B[k + 2] = clamp(o.me) * 255; B[k + 3] = 255; }
  return { map: tex(A, true, aniso), brm: tex(B, false, aniso) };
}
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const set = (o, c, k) => { o.r = c[0] * k; o.g = c[1] * k; o.b = c[2] * k; };
const lay = (o, c, a) => { o.r = mix(o.r, c[0], a); o.g = mix(o.g, c[1], a); o.b = mix(o.b, c[2], a); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ─── 나무 ─── rows: 타일 안의 널 줄 수, caulk: 널 사이 골 */
export const planks = (p) => (x, y, i, o) => {
  const c = p.c, rows = p.rows || 8, v = y * rows, r = v | 0, f = v - r, off = hash(r, 3.3), bx = (x + off) % 1, butt = Math.min(bx, 1 - bx), id = hash(r, 9.1), edge = Math.min(f, 1 - f);
  const gr = F.grain[i], lo = F.low[i], fi = F.fine[i], seam = sm(p.seam || .07, .0, edge), bt = sm(.0035, .001, butt);
  let k = .70 + id * .30 + (gr - .5) * .36 + (lo - .5) * .35; set(o, c, k);
  lay(o, hex(p.worn ?? 0x8a7f70), clamp((F.low2[i] - .52) * 3) * (p.wear ?? .4) * (.5 + gr * .8));
  lay(o, hex(p.stain ?? 0x1a120c), clamp((F.streak[i] - .56) * 2.6) * (p.dirt ?? .5));
  const nx = Math.min(Math.abs(bx - .012), Math.abs(1 - bx - .012)) * S, ny = Math.min(Math.abs(f - .25), Math.abs(f - .75)) * S / rows, nail = p.nail !== 0 ? sm(3.6 * S / 1024, 1.8 * S / 1024, Math.hypot(nx, ny)) : 0;
  lay(o, [14, 10, 8], Math.max(seam, bt) * .85); lay(o, [20, 14, 11], nail * .8);
  o.h = .62 + (gr - .5) * .26 + (fi - .5) * .08 + id * .07 - Math.max(seam * .5, bt * .5) - nail * .2 - clamp((.32 - gr) * 3) * .12;
  o.ro = .14 + (p.ro ?? .62) + (gr - .5) * .22 + (lo - .5) * .3 + seam * .2;
};
export const grain = p => (x, y, i, o) => {
  const g = F.grain[i], l = F.low[i], k = .74 + (g - .5) * .46 + (l - .5) * .4; set(o, p.c, k); lay(o, [20, 13, 9], clamp((.3 - g) * 4) * .5); lay(o, hex(p.worn ?? 0x9a8c78), clamp((F.low2[i] - .58) * 3) * (p.wear ?? .3));
  o.h = .5 + (g - .5) * .5 + (F.fine[i] - .5) * .1; o.ro = .06 + (p.ro ?? .58) + (l - .5) * .3 + (g - .5) * .2;
};
/* ─── 철판 ─── nx×ny 장. 겹친 이음매, 리벳 줄, 녹 흐름 */
export const iron = p => (x, y, i, o) => {
  const ny = p.ny || 3, nx = p.nx || 2, v = y * ny, r = v | 0, fy = v - r, u = x * nx + (r % 2) * .5, c = Math.floor(u), fx = u - c, id = hash((c % nx + nx) % nx, r), lo = F.low[i], mi = F.mid[i], fi = F.fine[i];
  const px = S / nx, py = S / ny, ex = Math.min(fx, 1 - fx) * px, ey = Math.min(fy, 1 - fy) * py, s1 = S / 1024, seam = Math.max(sm(2.6 * s1, 1 * s1, ex), sm(2.6 * s1, 1 * s1, ey));
  const sp = (p.sp || 26) * s1, m = (p.m || 13) * s1, rr = (p.r || 5.2) * s1;
  const near = (a, b) => { const q = ((a / sp) % 1 + 1) % 1 - .5; return Math.hypot(q * sp, b - m); };
  const d = p.r === 0 ? 99 : Math.min(near(fx * px, ey), near(fy * py, ex)), dome = d < rr ? Math.sqrt(1 - d * d / rr / rr) : 0, ring = sm(rr * 1.9, rr, d) * (1 - sm(0, .2, dome));
  set(o, p.c, .78 + id * .16 + (lo - .5) * (p.va ?? .4) + (mi - .5) * .2);
  const wet = clamp((F.streak[i] - .5) * 2.4) * (1 - fy) * (p.streak ?? 1), rust = clamp((lo * .55 + mi * .45 - (p.rt ?? .56)) * 4.2 + ring * .5 * (p.rust ?? .5) + seam * .6 + wet * .7) * (p.rust ?? .5);
  const rc = mi > .5 ? [134, 66, 30] : [92, 42, 24]; lay(o, rc, rust * (.65 + fi * .5)); lay(o, [22, 17, 15], seam * .8 + ring * .35);
  if (p.edge) lay(o, hex(p.edge), dome * .35 * (1 - rust));
  o.h = .44 + (fi - .5) * .06 + (mi - .5) * .07 + dome * .42 - seam * .32 + id * .05 - rust * .08 + rust * (fi - .5) * .22;
  o.ro = mix((p.ro ?? .42) + (mi - .5) * .22, .88, rust); o.me = mix(p.me ?? .75, .12, clamp(rust * 1.2));
};
/* ─── 황동·청동·금 ─── */
export const metal = p => (x, y, i, o) => {
  const l = F.low[i], m = F.mid[i], g = F.grain[i], f = F.fine[i], pat = clamp((l * .6 + m * .4 - (p.pt ?? .56)) * 4.5) * (p.patina ?? .5); set(o, p.c, .84 + (l - .5) * .3 + (g - .5) * .14); lay(o, hex(p.pc ?? 0x3d5a4a), pat); lay(o, [40, 26, 14], clamp((m - .62) * 4) * .5 * (p.patina ?? .5));
  const ham = p.hammer ? (F.mid[i] - .5) * p.hammer : 0; o.h = .5 + (g - .5) * .1 + (f - .5) * .08 - pat * .1 + ham; o.ro = mix((p.ro ?? .24) + (g - .5) * .16 + (l - .5) * .18, .75, pat); o.me = mix(1, .35, pat);
};
/* ─── 돛천 ─── 세로 폭 이음, 씨실 날실, 얼룩 */
export const cloth = p => (x, y, i, o) => {
  const n = p.n || 4, u = x * n, f = u % 1, e = Math.min(f, 1 - f) * S / n, s = S / 1024, seam = sm(5 * s, 3 * s, Math.abs(e - 5 * s)), st = seam * (Math.sin(y * 190 * 6.283) > 0 ? 1 : .2), band = Math.min(y, 1 - y) * S < 3 * s ? 1 : 0;
  const w = Math.sin(x * S * 1.3) * Math.sin(y * S * 1.3), l = F.low[i], m = F.mid[i], t = F.streak[i];
  set(o, p.c, .86 + (l - .5) * .26 + (t - .5) * .18 + w * .02); lay(o, hex(p.stain ?? 0x6b5335), clamp((F.low2[i] * .7 + t * .3 - .5) * 2.4) * (p.dirt ?? .5)); lay(o, [62, 47, 33], st * .42); lay(o, [88, 74, 56], band * .5);
  if (p.stripe) { const q = p.stripe; if (((x * q.n) % 1) < q.w) lay(o, hex(q.c), .82 - clamp((m - .5) * 2) * .3); }
  o.h = .5 + w * .05 + st * .25 + (m - .5) * .22 + (F.low2[i] - .5) * .3; o.ro = .88 + (l - .5) * .1;
};
/* ─── 돌 쌓기 ─── */
export const masonry = p => (x, y, i, o) => {
  const ny = p.ny || 8, v = y * ny + (F.mid[i] - .5) * .1, r = Math.floor(v), fy = v - r, rr = (r + ny) % ny, nx = (p.nx || 4) + (hash(rr, 5) > .5 ? 1 : 0), u = x * nx + hash(rr, 2) + (F.mid[(i + 5000) % F.mid.length] - .5) * .08, c = Math.floor(u), fx = u - c, id = hash((c % nx + nx) % nx, rr + 20);
  const ex = Math.min(fx, 1 - fx) / nx * ny * 1, ey = Math.min(fy, 1 - fy), e = Math.min(ex * 1, ey), mort = sm(.09, .03, e), l = F.low[i], m = F.mid[i], f = F.fine[i];
  set(o, p.c, .66 + id * .42 + (l - .5) * .45 + (f - .5) * .3); lay(o, hex(p.c2 ?? 0x8d6f4c), clamp((id - .6) * 2) * .4); lay(o, hex(p.mortar ?? 0x6a5f50), mort * .7);
  lay(o, hex(p.moss ?? 0x3d452b), clamp((F.low2[i] + m * .4 - .78) * 3.2) * (p.mossy ?? .5)); lay(o, [28, 24, 21], clamp((F.streak[i] - .58) * 3) * (p.dirt ?? .5));
  o.h = .36 + sm(0, .2, e) * .36 + id * .1 + (m - .5) * .22 + (f - .5) * .16 - mort * .1; o.ro = .88 + (f - .5) * .2;
};
/* ─── 바위·절벽 ─── */
export const rock = p => (x, y, i, o) => {
  const l = F.low[i], l2 = F.low2[i], m = F.mid[i], f = F.fine[i], rd = 1 - Math.abs(l2 * 2 - 1), rd2 = 1 - Math.abs(m * 2 - 1), crack = sm(.9, .985, rd) * .9 + sm(.9, .98, rd2) * .55, str = Math.sin((y * 9 + l * 1.6) * 6.283) * .5 + .5;
  set(o, p.c, .6 + l * .5 + (f - .5) * .4 + str * .12); lay(o, hex(p.c2 ?? 0x8f7f66), clamp((m - .45) * 2) * .4); lay(o, [22, 19, 17], crack * .75); lay(o, hex(p.moss ?? 0x4b5230), clamp((l + f * .25 - .74) * 4) * (p.mossy ?? .4));
  o.h = .25 + l * .28 + rd * .0 + m * .28 + f * .16 + str * .1 - crack * .35; o.ro = (p.ro ?? .86) + (f - .5) * .2 - crack * .05;
};
export const sand = p => (x, y, i, o) => { const r = Math.sin((y * 14 + F.low[i] * 2.4) * 6.283) * .5 + .5, f = F.fine[i], g = hash(i % 991, i % 787); set(o, p.c, .74 + r * .1 + (f - .5) * .3 + (g - .5) * .24); o.h = .4 + r * .2 + f * .14 + g * .1; o.ro = .92; };
/* ─── 밧줄 ─── */
export const ropeT = p => (x, y, i, o) => { const s = ((x * 2 + y * 3) % 1), h = Math.sin(s * Math.PI), f = F.fine[i]; set(o, p.c, .45 + h * .6 + (f - .5) * .3); o.h = h * .8 + f * .15; o.ro = .9; };
/* ─── 벽돌·지붕·가죽·뼈 ─── */
export const bone = p => (x, y, i, o) => { const l = F.low[i], m = F.mid[i], f = F.fine[i], rd = 1 - Math.abs(F.low2[i] * 2 - 1), cr = sm(.965, .998, rd); set(o, p.c, .8 + (l - .5) * .4 + (f - .5) * .12); lay(o, hex(p.dirtc ?? 0x5d4226), clamp((m * .5 + l * .5 - .5) * 3.4) * (p.dirt ?? .55)); lay(o, [30, 20, 12], cr * .8); o.h = .5 + (m - .5) * .34 + (f - .5) * .22 - cr * .4; o.ro = (p.ro ?? .55) + (m - .5) * .3; };
export const plain = p => (x, y, i, o) => { const l = F.low[i], m = F.mid[i], f = F.fine[i]; set(o, p.c, .84 + (l - .5) * (p.va ?? .4) + (f - .5) * (p.vf ?? .16)); lay(o, hex(p.dirtc ?? 0x1c1410), clamp((m * .5 + F.streak[i] * .5 - .55) * 3) * (p.dirt ?? .4)); o.h = .5 + (m - .5) * (p.bm ?? .24) + (f - .5) * (p.bf ?? .2); o.ro = (p.ro ?? .6) + (m - .5) * .3; o.me = p.me ?? 0; };

/* ─── 캔버스에 직접 그리는 한 장짜리(고래 피부, 기구 비단, 나침반 면, 유리창) ─── */
export function paint(w, h, draw, aniso = 4, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
export const F_ = () => F; export { hex, fields, lay, set };
