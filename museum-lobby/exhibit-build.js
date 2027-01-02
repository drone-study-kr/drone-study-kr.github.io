/* 디지털 박물관 로비 · 중앙 전시 모형 짓기 (모듈). 화면이 멈추지 않게 작업자(exhibit-worker.js)에서 돌고, 작업자를 못 쓰면 화면 쪽에서 그대로 부른다
   유적은 assets/monuments/aaa, 백경·노틸러스호는 assets/literary-assets 의 모형을 그대로 짓고, 여기서는 그리기 좋게 묶기만 한다:
     · 재질이 몇 개든 한 덩어리: 재질 번호를 법선의 네 번째 값에 적고, 무늬는 그림 배열(2D array)의 층으로 보낸다 → 모형 하나 = 그리기 1~2번
     · 격자(3D 텍스처) R = 꽉 찬 정도(접지 AO), G = 스포트라이트가 닿는 정도(부드러운 그림자)
   job({ id, lods: [2, 1], vol: true, res: .8 }) → { id, lods, mats, tex, vol, lights, R, bottom, height } */
import * as T from '../assets/literary-assets/vendor/three-r188/three.js';
import '../assets/monuments/aaa/usn-aaa-core.js?v=2';
import '../assets/monuments/aaa/usn-aaa-parts.js?v=2';
import '../assets/monuments/aaa/usn-aaa-sites-west.js?v=2';
import '../assets/monuments/aaa/usn-aaa-sites-east.js?v=2';
import '../assets/monuments/aaa/usn-aaa-sites-world.js?v=2';
import { Kit, V, sm, mix, rng, fbm3, clamp, TAU } from '../assets/literary-assets/lib/geo.js';
import { materials } from '../assets/literary-assets/lib/materials.js';
import moby from '../assets/literary-assets/models/moby-dick.js?v=2';
import nautilus from '../assets/literary-assets/models/nautilus.js?v=2';

let S = 256; /* 그림 한 층의 크기. 무늬는 늘 256² 로 그린 뒤 줄인다(유적 무늬의 잔 잡음은 128² 에서 셈이 깨진다) */
const BAKE = 256;
const A = globalThis.USAN_AAA, SPOT = [.46, .68, .57], sl = Math.hypot(...SPOT), D = SPOT.map(v => v / sl);
export const spot = D;
if (typeof document === 'undefined') globalThis.document = { createElement: () => new OffscreenCanvas(1, 1) };

/* ───── 그림 → 256² 한 층(아래 줄부터) ───── */
function layer(src, w, h, flip) {
  const o = new Uint8Array(S * S * 4), kx = w / S, ky = h / S, nx = Math.max(1, Math.round(kx)), ny = Math.max(1, Math.round(ky));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const a = [0, 0, 0, 0], q = ((flip ? S - 1 - y : y) * S + x) * 4; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (Math.min(h - 1, (y * ky + j) | 0) * w + Math.min(w - 1, (x * kx + i) | 0)) * 4; for (let c = 0; c < 4; c++) a[c] += src[k + c]; }
    for (let c = 0; c < 4; c++) o[q + c] = a[c] / (nx * ny);
  } return o;
}
function pixels(t) { const m = t.image; if (m.data) return [m.data, m.width, m.height, false]; return [m.getContext('2d').getImageData(0, 0, m.width, m.height).data, m.width, m.height, true]; }
/* 높이·거칠기·금속(BRM) → 법선 xy · 거칠기 · 금속 */
function brm(b, str) { const o = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4, h = (i, j) => b[(((j + S) % S) * S + (i + S) % S) * 4] / 255, nx = (h(x - 1, y) - h(x + 1, y)) * str, ny = (h(x, y - 1) - h(x, y + 1)) * str, l = 1 / Math.hypot(nx, ny, 1); o[k] = (nx * l * .5 + .5) * 255; o[k + 1] = (ny * l * .5 + .5) * 255; o[k + 2] = b[k + 1]; o[k + 3] = b[k + 2]; } return o; }
function flat(r, g, b, q, m) { const o = new Uint8Array(S * S * 4); for (let i = 0; i < o.length; i += 4) { o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = m; } return o; }

let tx = null; const sent = new Set();
/* 재질 정의 → 셰이더 값 28개. 차례는 exhibits.js 의 P0~P6 */
const white = [1, 1, 1];
function params(d) { const c = d.color || white, st = d.stain || [.55, .5, .46], mc = d.mossC || [.2, .23, .07], dc = d.dustC || [.62, .47, .29], e = (v, k) => v === undefined ? k : v, tile = d.tile || 1; return [...c, e(d.metal, 0), tile / (d.mac || Math.max(tile * 6, 9)), e(d.v, .16), e(d.streak, .5), e(d.dirt, .8), ...st, e(d.moss, 0), ...mc, e(d.dust, 0), ...dc, e(d.glow, 0), e(d.n, 1), e(d.ao, 1), e(d.env, 1), 0, e(d.foam, 0), e(d.trans, 0), e(d.day, .04), e(d.rough, 1)]; }

/* ───── 유적 한 점 ───── */
const sites = {};
function site(id) { return sites[id] || (sites[id] = { defs: Object.assign({}, A.MATS, A.sites[id].mats), res: A.sites[id].res || 150, make(l) { const g = new A.Ctx(l, 7); g.THREE = T; g.base = true; A.sites[id].build(g, A.util); return g; } }); }
function monTex(n, d) { /* [이름, 색, 법선] */
  tx = tx || new A.Tex(T, BAKE, 1); if (d.leaf) return null; const key = d.text ? 'plaque:' + d.text : d.tex; if (sent.has(S + key)) return [key]; sent.add(S + key); const t = d.text ? tx.plaque(d.text, d.bg, d.fg, d.vert) : tx.get(d.tex), a = layer(...pixels(t.map)); let b = layer(...pixels(t.nr)); delete tx.c[d.tex]; return [key, a, b];
}

/* ───── 명작 모형 두 점 ───── */
const Q = [1, .5, .25]; let LM = null;
function lit() { if (LM) return LM; LM = {}; for (const mod of [moby, nautilus]) {
  const mats = materials({ size: BAKE, aniso: 1 }), as = {}, stub = () => { const o = new T.Object3D(); o.userData = { glow: { value: 0 } }; return o; };
  const ctx = { mats, root: new T.Group(), tier: 1, world: {}, T, V, glowList: [], n: () => 1, glows: stub, asset(k, o) { as[k] = o; const a = new T.Object3D(); a.userData = {}; return a; } }; mod.build(ctx); LM[mod.id] = { mats, as };
} return LM; }
const LDEF = { sail: { trans: .5, two: 1 }, sailOld: { trans: .5, two: 1 }, black: { trans: .2, two: 1 }, leaf: { two: 1 }, kelp: { two: 1 }, squid: { two: 1 }, glassN: { glow: 1.6, day: .9 }, glassW: { glow: 1.1, day: .7 }, lensN: { glow: 1.5, day: .8 }, winA: { glow: 2.2, day: .35 }, emberD: { glow: 2.6, day: .5 }, whale: { n: .75, color: [.86, .86, .86] } };
/* 부품 묶음(Kit) → 공용 덩어리. f: 점과 법선을 제자리로 옮긴다 */
/* 명작 재질은 'k:' 를 붙여 유적 쪽 같은 이름(brass …)과 섞이지 않게 한다. '#' 뒤는 같은 재질의 다른 덩어리 */
function pour(g, k, f) {
  const put = (mat, p, n, t, c, idx, nv) => { mat = 'k:' + mat; const b = g.B[mat] || (g.B[mat] = { p: [], n: [], u: [], c: [], i: [], nv: 0, ni: 0 }), at = b.nv; for (let i = 0; i < nv; i++) { const r = f([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]); b.p.push(...r[0]); b.n.push(r[1][0] * 32767, r[1][1] * 32767, r[1][2] * 32767, 0); b.u.push(t[i * 2], t[i * 2 + 1]); b.c.push(clamp(c[i * 3] / 2) * 255, clamp(c[i * 3 + 1] / 2) * 255, clamp(c[i * 3 + 2] / 2) * 255, 255); for (let e = 0; e < 3; e++) { g.min[e] = Math.min(g.min[e], r[0][e]); g.max[e] = Math.max(g.max[e], r[0][e]); } } for (const q of idx) b.i.push(at + q); b.nv += nv; b.ni = b.i.length; };
  for (const [m, b] of k.b) put(m, b.p, b.n, b.t, b.c, b.i, b.p.length / 3);
}
const place = (m) => { const N = new T.Matrix3().getNormalMatrix(m), p = V(0, 0, 0), q = V(0, 0, 0); return (a, n) => { p.set(...a).applyMatrix4(m); q.set(...n).applyMatrix3(N).normalize(); return [[p.x, p.y, p.z], [q.x, q.y, q.z]]; }; };
const M4 = (p, r = [0, 0, 0], s = 1) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')), V(s, s, s));
/* Kit.part(바퀴·프로펠러)는 완성된 메시로 나온다. 제자리에 부어 넣는다 */
function parts(k, name, ms) { const grp = k.parts && k.parts[name]; if (!grp) return; for (const m of ms) for (const c of grp.children) { const g = c.geometry, P = g.attributes.position, N = g.attributes.normal, f = new Kit(1, k.mats), b = f.buf(c.name), U = g.attributes.uv, C = g.attributes.color; for (let i = 0; i < P.count; i++) { b.p.push(P.getX(i), P.getY(i), P.getZ(i)); b.n.push(N.getX(i), N.getY(i), N.getZ(i)); b.t.push(U.getX(i), U.getY(i)); b.c.push(C.getX(i), C.getY(i), C.getZ(i)); } for (const q of g.index.array) b.i.push(q); pour(k.g, f, place(m)); } }
const SEA = { sea: { tex: 'water', tile: 22, color: [1.05, 1.5, 2.3], v: .2, streak: 0, dirt: 0, foam: 1, env: 1.5, n: .9, ao: .45, rough: 2.2 }, cutSea: { tex: 'water', tile: 30, color: [.55, 1.05, 1.9], v: .1, streak: 0, dirt: 0, env: 1.6, n: .25 } };

/* 백경: 흰 고래 앞, 피쿼드호 뒤, 포경 보트 오른쪽. 원본 장면보다 배를 가까이 당겨 한 판에 담는다 */
function whaleScene(l) {
  const { mats, as } = lit()['moby-dick'], g = new A.Ctx(l, 7), t0 = 3.9, W = 25, H = 21; g.THREE = T; const pq = M4([-5.5, -.1, -11.5], [0, -.34, 0]), bo = M4([8.5, .25, 12.2], [0, 2.75, 0]);
  const sea = (x, z) => .30 * Math.sin(x * .34 + z * .16) + .22 * Math.sin(z * .52 - x * .21 + 1.3) + .10 * Math.sin(x * .93 + z * .71) + .55 * Math.exp(-((x - 9) ** 2 / 14 + z * z / 9));
  /* 거품: 고래 둘레, 꼬리 물살, 뱃전 */
  const ell = (x, z, cx, cz, yaw, a, b) => { const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - cx, dz = z - cz, u = dx * c - dz * s, v = dx * s + dz * c; return (Math.hypot(u / a, v / b) - 1) * Math.min(a, b); };
  const foam = (x, z) => { const a = ell(x, z, -.5, 0, 0, 10.8, 2.1), b = ell(x, z, -13.2, 0, 0, 1.9, 3.9), c = ell(x, z, -5.5, -11.5, -.34, 16.6, 4.2), d = ell(x, z, 8.5, 12.2, 2.75, 4.5, 1.0); return clamp(Math.max(1.05 * Math.exp(-Math.max(a, 0) * .62), .9 * Math.exp(-Math.max(b, 0) * .8), .85 * Math.exp(-Math.max(c, 0) * .9), .8 * Math.exp(-Math.max(d, 0) * 1.3)) + .18 * (sea(x, z) > .45 ? 1 : 0)); };
  g.plate(W, H, sea, { mat: 'sea', n: 150, low: -3.4, tint: p => [1, 1, 1, 1 - foam(p[0], p[2])] }); g.B.cutSea = g.B.cut; delete g.B.cut;
  const mk = key => { const k = new Kit(Q[l], mats); k.g = g; as[key].build(k); return k; }, bY = x => { const b = Math.min(x + 2.5, 0), h = Math.max(x - 1, 0); return .034 * h * h + .04 * b * b + Math.sin(t0 * 1.05 + x * .2) * 1.55 * Math.pow(sm(3, -13, x), 1.6) + Math.sin(t0 * .55) * .25; }, bZ = x => Math.sin(t0 * .52 + x * .16) * .7 * sm(4, -13, x), up = place(M4([0, .45, 0], [0, 0, .06]));
  pour(g, mk('whale'), (p, n) => { const x = p[0], a = Math.atan((bY(x + .1) - bY(x - .1)) * 5), w = (bZ(x + .1) - bZ(x - .1)) * 5, c = Math.cos(a), s = Math.sin(a), m = [n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2]]; m[0] -= w * m[2]; const q = Math.hypot(...m) || 1; return up([x - p[1] * s, bY(x) + p[1] * c, p[2] + bZ(x)], m.map(v => v / q)); });
  pour(g, mk('pequod'), place(pq)); const b = mk('boat'); pour(g, b, place(bo)); const E = new T.Euler(), qt = new T.Quaternion();
  if (b.out && b.out.th) parts(b, 'oars', b.out.th.map(p => { const s = p[2] > 0 ? 1 : -1; E.set(s > 0 ? .1 : Math.PI - .1, s * .22, 0, 'YXZ'); return bo.clone().multiply(new T.Matrix4().compose(V(...p), qt.setFromEuler(E), V(1, 1, 1))); }));
  const at = (x, y, z) => V(x, y, z).applyMatrix4(pq).toArray(); g.lights = [{ p: at(-16.9, 4.4, 2.4), r: 9, i: 1.3, f: .55 }, { p: at(-16.9, 4.4, -2.4), r: 9, i: 1.3, f: .55 }, { p: at(5.4, 2.4, 0), r: 13, i: 1.7, f: 1.1 }, { p: at(-9.2, 2.9, 1.7), r: 6, i: .8, f: 0 }, { p: at(12.5, 4.6, 0), r: 9, i: .9, f: .4 }];
  return g;
}
/* 노틸러스호: 황동 받침대 둘로 해저 지형 위에 띄우고, 뒤에 대왕오징어 */
function subScene(l) {
  const { mats, as } = lit().nautilus, g = new A.Ctx(l, 7); g.THREE = T; const W = 47, H = 22, Y = 11.5, bed = (x, z) => -1 + fbm3(x * .05 + 3, 3, z * .05, 4) * 6.5 + 4.2 * sm(10, 21, -z) + 1.6 * sm(14, 22, z);
  g.plate(W, H, bed, { mat: 'k:seabed#g', n: 96, low: -6, uv: p => [p[0] / 12, p[2] / 12] });
  const k = new Kit(Q[l], mats); k.g = g; as.nautilus.build(k); pour(g, k, place(M4([-3.5, Y, 1.5]))); parts(k, 'prop', [M4([-3.5 - 35.9, Y, 1.5], [0, 0, 0])]);
  const s = new Kit(Q[l], mats); s.g = g; as.squid.build(s); pour(g, s, place(M4([-13, 22.5, -11], [.1, .12, -.1], .95)));
  const e = new Kit(Q[l], mats), r = rng(31);
  for (const x of [-20, 13]) { const y0 = bed(x, 1.5); e.at([x, y0 - .3, 1.5], [0, 0, 0], 1, () => e.lathe('brass', [[2.2, 0], [2.2, .5], [1.3, .9], [.5, 1.4], [.42, Y - y0 - 5.2], [.9, Y - y0 - 4.6], [0, Y - y0 - 4.4]], 20)); e.at([x, Y, 1.5], [0, Math.PI / 2, 0], 1, () => e.torus('brass', 4.06, .24, 30, 7, { a0: Math.PI * 1.18, a1: Math.PI * 1.82 })); for (const a of [1.18, 1.82]) e.at([x, Y + Math.sin(Math.PI * a) * 4.06, 1.5 - Math.cos(Math.PI * a) * 4.06], [0, 0, 0], 1, () => e.sphere('brass', .25, 8)); }
  { const y0 = bed(-16, -11); e.at([-16, y0 - .3, -11], [0, 0, 0], 1, () => e.lathe('brass', [[1.4, 0], [1.4, .4], [.34, .9], [.26, 21.5 - y0], [0, 21.6 - y0]], 14)); }
  for (let i = 0; i < [16, 10, 6][l]; i++) { const x = (r() * 2 - 1) * 42, z = i % 3 ? -9 - r() * 10 : 9 + r() * 9, s0 = 1 + r() * 2.2, h = s0 * (.8 + r() * 1.5), sd = r() * 99; e.grid('seabed', e.seg(20, 7), e.seg(14, 5), (u, v) => { const t = u * TAU, p = v * Math.PI * .56, c = [Math.sin(t) * Math.sin(p + .02), Math.cos(p), Math.cos(t) * Math.sin(p + .02)], f = 1 + fbm3(c[0] * 1.8 + sd, c[1] * 1.8, c[2] * 1.8, 4) * 1.1; return [x + c[0] * s0 * f, bed(x, z) - s0 * .4 + c[1] * h * f, z + c[2] * s0 * f]; }, { wrapU: true, flip: true }); }
  for (let i = 0; i < [44, 26, 12][l]; i++) { const x = (r() * 2 - 1) * 43, z = (r() * 2 - 1) * 19, y = bed(x, z) - .2, c = [[1.5, .5, .42], [1.7, 1, .5], [1.1, .6, 1.2], [.7, 1.3, .95]][i % 4]; e.tinted(c, () => { if (i % 3) { const br = (p, d, L, w, n) => { const q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L]; e.bar('coral', p, q, w, w * .65, 5, { open: true }); if (n) for (let m = 0; m < 2 + (r() > .5); m++) { const a = r() * TAU; br(q, [d[0] * .6 + Math.cos(a) * .55, d[1] * .75 + .2, d[2] * .6 + Math.sin(a) * .55], L * .74, w * .65, n - 1); } else e.at(q, [0, 0, 0], 1, () => e.sphere('coral', w * .9, 5)); }; br([x, y, z], [0, 1, 0], .9 + r() * .8, .2 + r() * .1, [3, 2, 1][l]); } else { const h = 3 + r() * 3.5, p = j => [x + Math.sin(j * 4 + i) * .5 * j, y + h * j, z + Math.cos(j * 3 + i) * .4 * j]; e.grid('kelp', 1, [10, 6, 3][l], (u, v) => { const q = p(v), w = .3 * Math.sin(Math.PI * clamp(v * .9 + .08)); return [q[0] + (u - .5) * 2 * w * Math.cos(i + v * 2), q[1], q[2] + (u - .5) * 2 * w * Math.sin(i + v * 2)]; }); } }); }
  pour(g, e, (p, n) => [p, n]); const o = [-3.5, Y, 1.5], L = (x, y, z, R, i) => ({ p: [x + o[0], y + o[1], z + o[2]], r: R, i, f: 0 });
  g.lights = [L(-.5, .5, 5.6, 9, 1.5), L(6.1, .5, 5.6, 9, 1.5), L(-.5, .5, -5.6, 9, 1.2), L(6.1, .5, -5.6, 9, 1.2), L(-12.2, 7.4, 0, 11, 1.3), L(13.4, 5.4, 0, 9, 1.3), L(3, -7, 6, 8, .7)]; return g;
}
const scenes = { 'moby-dick': whaleScene, nautilus: subScene };
function litDefs(id) { const { mats } = lit()[id], c = {}; return new Proxy({}, { get(_, n) { if (SEA[n]) return SEA[n]; if (!/^k:/.test(n)) return A.MATS[n]; if (c[n]) return c[n]; const m = n.slice(2).split('#')[0], g = { ...LDEF[m] }; if (!mats[m].map && !mats[m].emissiveMap) { const q = mats[m][g.glow ? 'emissive' : 'color']; g.color = [q.r, q.g, q.b]; g.metal = 0; g.rough = g.glow ? 1 : .1; } else if (mats[m].emissiveMap) g.metal = 0; return c[n] = { lit: m, m: mats[m], tile: 1, mac: 11, v: .1, streak: 0, dirt: .5, metal: 1, ao: .9, ...g }; } }); }
function litTex(id, n, d) { const m = d.m, base = m.map; if (!base) { const e = m.emissiveMap; if (e) { const key = 'lit:' + id + ':' + n; if (sent.has(S + key)) return [key]; sent.add(S + key); const px = layer(...pixels(e)); return [key, px, flat(128, 128, 50, 0, 0)]; } const key = 'flat'; if (sent.has(S + key)) return [key]; sent.add(S + key); return [key, flat(255, 255, 255, 0, 255), flat(128, 128, 50, 0, 0)]; } const key = 'lit:' + base.uuid; if (sent.has(S + key)) return [key]; sent.add(S + key); return [key, layer(...pixels(base)), brm(layer(...pixels(m.bumpMap)), 2 + (m.bumpScale || 1) * 2.4)]; }

/* ───── 스포트라이트가 닿는 정도 ───── 겉면 둘레 칸에서 등 쪽으로 네 갈래를 쏘아 본다 */
function lightGrid(v) {
  const I = v.vol.image, O = I.data, nx = I.width, ny = I.height, nz = I.depth, sz = nx * ny, G = new Uint8Array(O.length).fill(255), near = (c, x, y, z) => { for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j, Z = z + k; if (X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz && O[c + i + j * nx + k * sz]) return true; } return false; };
  const rays = [[.03, 0], [-.03, .02], [0, -.035], [.01, .03]].map(([a, b]) => { const x = D[0] + a, y = D[1] + b * .6, z = D[2] - b, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
  for (let z = 0, c = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, c++) { if (O[c] || !near(c, x, y, z)) continue; let s = 0; for (const r of rays) { let q = 1, a = x + .5 + r[0] * 1.2, b = y + .5 + r[1] * 1.2, d = z + .5 + r[2] * 1.2; for (let n = 0; n < 150; n++) { a += r[0]; b += r[1]; d += r[2]; if (a < 0 || b >= ny || d < 0 || a >= nx || d >= nz) break; if (O[(a | 0) + (b | 0) * nx + (d | 0) * sz]) { q = 0; break; } } s += q; } G[c] = s * 63.75; }
  const H = G.slice(); for (let c = sz, e = O.length - sz; c < e; c++) { if (!O[c]) continue; let s = 0, n = 0; for (const q of [1, -1, nx, -nx, sz, -sz]) if (!O[c + q]) { s += G[c + q]; n++; } H[c] = n ? s / n : 0; }
  const R = new Uint8Array(O.length * 2); for (let c = 0; c < O.length; c++) { R[c * 2] = O[c]; R[c * 2 + 1] = H[c]; } return { data: R, w: nx, h: ny, d: nz };
}

/* ───── 한 단계를 한 덩어리로 ───── 나뭇잎만 따로(오려 내는 재질) */
function weld(g, defs, rows) {
  const out = {}; for (const kind of ['solid', 'two', 'leaf']) {
    const names = Object.keys(g.B).filter(n => g.B[n].ni && (defs[n].leaf ? 'leaf' : defs[n].two ? 'two' : 'solid') === kind); if (!names.length) continue;
    let nv = 0, ni = 0; for (const n of names) { nv += g.B[n].nv; ni += g.B[n].ni; } const p = new Float32Array(nv * 3), n4 = new Int16Array(nv * 4), u = new Float32Array(nv * 2), c = new Uint8Array(nv * 4), ix = new Uint32Array(ni); let a = 0, e = 0;
    for (const n of names) { const b = g.B[n], d = defs[n], k = d.leaf || d.lit ? 1 : 1 / (d.tile || 1), row = d.leaf ? 0 : rows(n); for (let i = 0; i < b.nv; i++) { for (let q = 0; q < 3; q++) { p[(a + i) * 3 + q] = b.p[i * 3 + q]; n4[(a + i) * 4 + q] = b.n[i * 4 + q]; } n4[(a + i) * 4 + 3] = row; u[(a + i) * 2] = b.u[i * 2] * k; u[(a + i) * 2 + 1] = b.u[i * 2 + 1] * k; for (let q = 0; q < 4; q++) c[(a + i) * 4 + q] = b.c[i * 4 + q]; } for (let i = 0; i < b.ni; i++) ix[e + i] = a + b.i[i]; a += b.nv; e += b.ni; }
    out[kind] = { p, n: n4, u, c, i: nv < 65536 ? new Uint16Array(ix) : ix };
  } return out;
}

const table = {}; /* 모형마다 재질 차례를 기억해 단계가 달라도 같은 번호를 쓴다 */
export function job(q) {
  S = q.size || 256;
  const t0 = performance.now(), isLit = !!scenes[q.id], src = isLit ? null : site(q.id), defs = isLit ? litDefs(q.id) : src.defs, names = table[q.id] || (table[q.id] = []), res = { id: q.id, lods: {}, mats: {}, tex: [] }, tr = [];
  const rows = n => { let i = names.indexOf(n); if (i < 0) { i = names.length; names.push(n); } if (!res.mats[i]) { const d = defs[n], t = d.lit ? litTex(q.id, n, d) : monTex(n, d); res.mats[i] = { p: params(d), t: t[0] }; if (t[1]) { res.tex.push({ n: t[0], a: t[1], b: t[2] }); tr.push(t[1].buffer, t[2].buffer); } } return i; };
  const need = new Set(q.lods); if (q.vol) need.add(1); const g = {}; for (const l of need) g[l] = isLit ? scenes[q.id](l) : src.make(l);
  for (const l of q.lods) { const w = res.lods[l] = weld(g[l], defs, rows); for (const k in w) for (const a in w[k]) tr.push(w[k][a].buffer); }
  if (q.vol) { const c = g[1], v = A.volume(T, c, (isLit ? 165 : src.res) * (q.res || 1)), L = lightGrid(v), I = v.tor.image; res.vol = { spot: L, tor: { data: I.data, w: I.width, h: I.height, d: I.depth }, min: v.min, inv: v.inv, tinv: v.tinv, cell: v.cell }; tr.push(L.data.buffer, I.data.buffer); res.lights = c.lights; res.R = c.plateR || Math.hypot(c.max[0] - c.min[0], c.max[2] - c.min[2]) / 2; res.bottom = g[q.lods[0]].bottom; if (res.bottom === undefined) res.bottom = c.bottom; res.top = c.max[1]; }
  if (tx) Object.keys(tx.c).forEach(k => { if (/^L\d/.test(k)) delete tx.c[k]; }); if (q.macro) { tx = tx || new A.Tex(T, BAKE, 1); const m = layer(...pixels(tx.macro())); res.macro = m; tr.push(m.buffer); }
  if (q.leaf) { tx = tx || new A.Tex(T, BAKE, 1); const c = tx.leaf().image, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; res.leaf = { data: new Uint8Array(d.buffer), w: c.width, h: c.height }; tr.push(d.buffer); }
  res.ms = Math.round(performance.now() - t0); return { res, tr };
}
