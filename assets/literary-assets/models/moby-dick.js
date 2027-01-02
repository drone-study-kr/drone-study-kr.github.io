/* 허먼 멜빌 『모비 딕』(1851): 흰 향유고래 · 포경선 피쿼드호 · 포경 보트
   원작 묘사를 따랐다: 주름진 흰 이마, 피라미드처럼 솟은 흰 혹, 낫처럼 굽은 아래턱, 몸에 박혀 뒤틀린 작살들, 오른쪽 꼬리에 뚫린 구멍 셋,
   고래 이빨을 줄지어 박은 피쿼드호의 뱃전, 주돛대에 못 박은 금화 */
import * as T from '../vendor/three-r188/three.js';
import { V, M4, mix, sm, clamp, curve, rng, TAU, fbm3 } from '../lib/geo.js';
import { bake, fields } from '../lib/textures.js';
import { enhance, U, wave, float } from '../lib/world.js';
import { hull, mast, square, furled, tri, shrouds, man } from '../lib/ship.js?v=2';
import { particles, Flag, Inst } from '../lib/fx.js';

/* ───────── 고래 ───────── 몸 길이 24 m. 등뼈를 따라 휘는 변형은 셰이더와 CPU 가 같은 식을 쓴다 */
const top = curve([[0, 1.7], [.03, 2.1], [.12, 2.36], [.3, 2.42], [.37, 2.3], [.46, 2.36], [.58, 2.08], [.68, 1.66], [.8, 1.0], [.92, .52], [1, .34]]);
const bot = curve([[0, -.75], [.03, -1.05], [.12, -1.22], [.23, -1.34], [.285, -1.75], [.36, -2.2], [.46, -2.3], [.58, -1.95], [.7, -1.3], [.84, -.72], [1, -.34]]);
const wid = curve([[0, 1.05], [.03, 1.42], [.12, 1.66], [.27, 1.74], [.35, 1.98], [.45, 2.12], [.58, 1.72], [.72, .98], [.86, .44], [1, .2]]);
const X0 = 11, LEN = 24, sx = s => X0 - LEN * s;
function surf(s, a, off = 0) { /* a: 0 배 → .5 등 → 1 배 */
  const th = a * TAU, c = -Math.cos(th), sn = Math.sin(th), t = top(s), b = bot(s), cy = (t + b) / 2, hh = (t - b) / 2, hd = sm(.34, .16, s), n = mix(2.1, 3.0, hd), r = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(sn), n), -1 / n);
  const cap = s < .04 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - s / .04, 2))) : 1, low = clamp(-c * r), w = wid(s) * (1 - hd * .42 * low);
  let y = cy + c * r * hh * cap, z = -sn * r * w * cap; const up = Math.pow(clamp(c * r), 5) * clamp(1 - Math.abs(z) / 1.15);
  y += up * (1.15 * Math.exp(-Math.pow((s - .625) / .034, 2)) + .5 * Math.exp(-Math.pow((s - .66) / .03, 2)) + .34 * Math.exp(-Math.pow((s - .715) / .014, 2)) + .28 * Math.exp(-Math.pow((s - .757) / .012, 2)) + .22 * Math.exp(-Math.pow((s - .795) / .011, 2)) + .17 * Math.exp(-Math.pow((s - .83) / .01, 2)));
  const body = sm(.3, .42, s) * sm(1, .86, s), nz = fbm3(s * 15, y * 2.1, z * 2.1 + 9, 3) * .17 * body + fbm3(s * 7, y * .8, z * .8, 2) * .12; const cr = Math.exp(-Math.pow((s - .315 - .03 * low) / .012, 2)) * .1;
  const l = Math.hypot(c, sn), k = off + nz * cap - cr; return [sx(s) + (s < .04 ? 0 : 0), y + c / l * k, z - sn / l * k];
}
const GL = `float bY(float x){ float b=min(x+2.5,0.); float h=max(x-1.,0.); return .034*h*h+.040*b*b+sin(uT*1.05+x*.20)*1.55*pow(smoothstep(3.,-13.,x),1.6)+sin(uT*.55)*.25; } float bZ(float x){ return sin(uT*.52+x*.16)*.7*smoothstep(4.,-13.,x); }`;
const bY = (x, t) => { const b = Math.min(x + 2.5, 0), h = Math.max(x - 1, 0); return .034 * h * h + .040 * b * b + Math.sin(t * 1.05 + x * .2) * 1.55 * Math.pow(sm(3, -13, x), 1.6) + Math.sin(t * .55) * .25; };
/* 셰이더와 같은 변형 */
const bend = (x, y, z, t) => { const a = Math.atan((bY(x + .1, t) - bY(x - .1, t)) * 5); return V(x - y * Math.sin(a), bY(x, t) + y * Math.cos(a), z + Math.sin(t * .52 + x * .16) * .7 * sm(4, -13, x)); };
const DEF = { decl: GL, normal: `float wX=position.x; float wA=atan((bY(wX+.1)-bY(wX-.1))*5.), wB=(bZ(wX+.1)-bZ(wX-.1))*5.; objectNormal=vec3(objectNormal.x*cos(wA)-objectNormal.y*sin(wA),objectNormal.x*sin(wA)+objectNormal.y*cos(wA),objectNormal.z); objectNormal.x-=wB*objectNormal.z;`, pos: `{ float x=position.x; float a=atan((bY(x+.1)-bY(x-.1))*5.); transformed=vec3(x-position.y*sin(a),bY(x)+position.y*cos(a),position.z+bZ(x)); }` };

function skin(ctx) {
  const S = ctx.tier === 0 ? 1024 : 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(1851), k = S / 1024; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  /* 빨강 = 아문 흉터(밝고 도드라짐), 초록 = 벌어진 상처(어둡고 패임), 파랑 = 오징어 빨판 자국 */
  for (let i = 0; i < 34; i++) { const x = r() * S * .9, y = (.24 + r() * .52) * S, a = (r() - .5) * 1.3 + (r() > .5 ? Math.PI : 0), l = (40 + r() * 150) * k, n = r() > .6 ? 3 : 1; for (let j = 0; j < n; j++) { g.strokeStyle = `rgba(255,0,0,${.35 + r() * .6})`; g.lineWidth = (1.1 + r() * 2.6) * k; g.beginPath(); g.moveTo(x, y + j * 9 * k); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + (r() - .5) * 20 * k, y + j * 9 * k + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + j * 9 * k + Math.sin(a) * l); g.stroke(); } }
  for (let i = 0; i < 13; i++) { const x = (.1 + r() * .7) * S, y = (.3 + r() * .4) * S, a = r() * 6, l = (12 + r() * 34) * k; g.strokeStyle = `rgba(0,255,0,${.6 + r() * .4})`; g.lineWidth = (2.5 + r() * 4) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (const q of PINS) { const x = q[0] * S, y = q[1] * S; const d = g.createRadialGradient(x, y, 1, x, y, 15 * k); d.addColorStop(0, 'rgba(0,255,0,1)'); d.addColorStop(.35, 'rgba(0,255,0,.7)'); d.addColorStop(1, 'rgba(0,255,0,0)'); g.fillStyle = d; g.fillRect(x - 20 * k, y - 20 * k, 40 * k, 40 * k); }
  g.strokeStyle = 'rgba(0,0,255,.5)'; for (let i = 0; i < 60; i++) { const a = i % 6, b = i / 6 | 0, x = (.03 + r() * .22) * S, y = (r() > .5 ? .17 + r() * .2 : .63 + r() * .2) * S, q = (2 + r() * 2.5) * k; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); }
  const d = g.getImageData(0, 0, S, S).data, F = fields(S);
  const t = bake(S, 8, (x, y, i, o) => {
    const a = d[i * 4] / 255, b = d[i * 4 + 1] / 255, su = d[i * 4 + 2] / 255, l = F.low[i], l2 = F.low2[i], m = F.mid[i], f = F.fine[i], gr = F.grain[i], body = sm(.3, .42, x), head = 1 - body, belly = sm(.28, .1, Math.min(y, 1 - y));
    const j = (((i / S | 0) * 3) % S) * S + ((i % S) * 2) % S, wr = body * (F.grain[j] * .6 + gr * .4), cre = clamp((.5 - wr) * 3) * body, wv = head * (Math.sin((y * 60 + l * 7) * 6.283 * .5) * .5 + .5) * sm(.02, .2, x);
    const k2 = .9 + (l - .5) * .2 + (f - .5) * .05 - cre * .22 - belly * .05 - wv * .05; o.r = 240 * k2; o.g = 239 * k2; o.b = 232 * k2;
    const stain = clamp((l2 * .6 + m * .4 - .56) * 3.5) * .5; o.r = mix(o.r, 148, stain); o.g = mix(o.g, 150, stain); o.b = mix(o.b, 142, stain);
    o.r = mix(o.r, 246, a * .7); o.g = mix(o.g, 232, a * .7); o.b = mix(o.b, 222, a * .7); o.r = mix(o.r, 112, b * .85); o.g = mix(o.g, 44, b * .85); o.b = mix(o.b, 38, b * .85); o.r = mix(o.r, 165, su * .6); o.g = mix(o.g, 158, su * .6); o.b = mix(o.b, 150, su * .6);
    o.h = .55 + (wr - .5 * body) * .62 + (m - .5) * .12 + (f - .5) * .07 + a * .2 - b * .42 - su * .2 + wv * .12; o.ro = .34 + (m - .5) * .22 + stain * .3 + a * .12 + b * .1;
  });
  const m = new T.MeshStandardMaterial({ map: t.map, bumpMap: t.brm, bumpScale: S > 600 ? 3.6 : 2.2, roughnessMap: t.brm, roughness: 1, metalness: 0 }); enhance(m, DEF); ctx.mats.add('whale', m, { depth: depth() }); return m;
}
const depth = () => { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;' + GL).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + DEF.pos); }; return d; };
/* 작살이 박힌 자리 [s, a, 기울기x, 기울기z] a>.5 는 우현 */
const PINS = [[.40, .56, -.5, .3], [.47, .44, -.7, -.35], [.52, .60, -.3, .55], [.545, .47, -.9, -.1], [.585, .565, -.5, .5], [.36, .41, -.6, -.5], [.69, .55, -.8, .3], [.43, .635, -.2, .9], [.24, .60, -.9, .5]];

function whale(k) {
  const A = k.seg(132, 30), B = k.seg(72, 18);
  k.grid('whale', A, B, (u, v) => surf(u < .12 ? u * u / .24 * 1 + u * .5 : mix(.12, 1, (u - .12) / .88), v), { wrapV: true, flip: false, uv: (u, v, x, y, z) => { const s = (X0 - x) / LEN; return s < .04 ? [s + .09 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - s / .04, 2)))) , .5 + (v - .5) * (.35 + .65 * Math.sqrt(s / .04))] : [s, v]; }, col: (u, v, x, y, z) => { const s = (X0 - x) / LEN, m = sm(.27, .22, s) * sm(-.95, -1.18, y); return [1, mix(1, .68, m), mix(1, .64, m)]; } });
  /* 낫처럼 굽은 아래턱과 이빨 */
  const jw = (t, a) => { const x = mix(4.4, 10.15, t), dy = -1.42 - Math.pow(t, 1.2) * 1.35 + .5 * Math.pow(t, 4), dz = .5 * Math.pow(t, 2.2), w = mix(.95, .2, Math.pow(t, .55)) * Math.sqrt(1 - Math.pow(t, 9)), h = mix(.5, .22, t) * Math.sqrt(1 - Math.pow(t, 9)), c = Math.cos(a), s = Math.sin(a); return [x, dy + s * h * (s > 0 ? .55 : 1), dz + c * w]; };
  k.grid('whale', k.seg(34, 10), k.seg(18, 8), (u, v) => jw(u, v * TAU), { wrapV: true, flip: false, uv: (u, v) => [.02 + u * .2, .1 + v * .2], col: (u, v) => { const m = Math.pow(clamp(Math.sin(v * TAU)), .7) * .9; return [1, mix(1, .66, m), mix(1, .63, m)]; } });
  if (k.mid) for (let i = 0; i < 17; i++) for (const z of [-1, 1]) { const t = .32 + i * .0385, p = jw(t, Math.PI / 2), w = jw(t, 0)[2] - p[2]; k.at([p[0], p[1] - .03, p[2] + z * w * .68], [z * .22, 0, -.28], 1, () => k.lathe('wIvory', [[.075, 0], [.07, .12], [.035, .27], [0, .32]], 7, { crease: 70 })); }
  /* 눈과 눈두덩 */
  for (const z of [1, -1]) { const p = surf(.292, z > 0 ? .5 + .29 : .5 - .29); const q = surf(.292, z > 0 ? .79 : .21, -.06); k.at(q, [0, 0, 0], [1.25, .85, .6], () => k.sphere('wEye', .17, 14)); k.at([p[0], p[1], p[2]], [0, 0, 0], [1.3, .95, .55], () => k.torus('whale', .22, .075, 18, 8)); }
  /* 숨구멍: 앞머리 왼쪽의 S 자 틈 */
  const bh = []; for (let i = 0; i <= 10; i++) { const t = i / 10; const s = .035 + t * .035; bh.push(surf(s, .5 - .055 - Math.sin(t * Math.PI) * .018, .03)); } k.tinted([.16, .1, .1], () => k.tube('whale', bh, t => .075 * Math.sin(Math.PI * clamp(t, .08, .92)), 7)); const b2 = bh.map(p => [p[0], p[1], p[2] - .13]); k.tube('whale', b2, t => .11 * Math.sin(Math.PI * clamp(t, .06, .94)), 7); const b3 = bh.map(p => [p[0], p[1] + .01, p[2] + .13]); k.tube('whale', b3, t => .11 * Math.sin(Math.PI * clamp(t, .06, .94)), 7);
  /* 가슴지느러미 */
  k.both(z => k.grid('whale', k.seg(16, 6), k.seg(18, 8), (u, v) => { const a = v * TAU, ch = mix(.62, .78, Math.sin(u * 2)) * Math.sqrt(1 - Math.pow(u, 5) * .98), x = 2.1 - u * 1.25, L = u * 2.7; return [x + Math.cos(a) * ch, -1.15 - L * .62 + Math.sin(a) * .16 * (1 - u * .6), 1.55 + L * .8]; }, { wrapV: true, flip: true, uv: (u, v) => [.45 + u * .12, v * .3 + .3] }));
  /* 꼬리. 우현(+z) 쪽에 구멍 셋 */
  const fl = (u, v) => { const t = u * 2 - 1, q = Math.abs(t), sp = t * 3.7, le = -12.4 - 2.15 * Math.pow(q, 1.35), te = -14.1 - 1.25 * q * (1 - q * .1) + .62 * Math.exp(-q * q * 130) + .3 * Math.sin(q * 3.1), ch = Math.max(.04, le - te) * (q > .93 ? Math.sqrt(Math.max(0, 1 - Math.pow((q - .93) / .07, 2))) : 1), a = v * TAU, cx = Math.cos(a), th = mix(.30, .05, Math.pow(q, .7)); return [(le + te) / 2 - (q > .93 ? .0 : 0) + cx * ch / 2, Math.sin(a) * th * (.6 + .4 * cx) + q * q * .35 - q * .12 + .02 * Math.sin(q * 30), sp]; };
  k.grid('whale', k.seg(56, 18), k.seg(20, 8), fl, { wrapV: true, flip: true, uv: (u, v, x, y, z) => [.07 + u * .2, .3 + (x + 16) * .05 + (y > 0 ? .12 : 0)] });
  for (const [cx, z, r] of [[.1, 1.25, .15], [-.15, 1.85, .125], [-.25, 2.4, .11]]) { const u = (z / 3.7 + 1) / 2, a = Math.acos(cx) / TAU; for (const q of [a, 1 - a]) { const p = fl(u, q), e = fl(u, q + .01), f = fl(u + .01, q), n = V(e[0] - p[0], e[1] - p[1], e[2] - p[2]).cross(V(f[0] - p[0], f[1] - p[1], f[2] - p[2])).normalize(); if ((q === a) !== n.y > 0) n.negate(); k.push(k.span(p, [p[0] + n.x, p[1] + n.y, p[2] + n.z])[0]); k.at([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => k.torus('whale', r, .026, 16, 6)); k.tinted([.05, .035, .035], () => k.lathe('whale', [[r, .004], [0, .012]], 14)); k.pop(); } }
  /* 뒤틀린 작살과 끌려 가는 줄 */
  const r = rng(9); PINS.forEach((q, i) => { const p = surf(q[0], q[1]), L = 1.5 + r() * 1.2, pts = [], d = V(q[2], .95, q[3]).normalize(), bend = (r() - .5) * .9, n = 14, cork = i % 3 === 0; for (let j = 0; j <= n; j++) { const t = j / n; pts.push([p[0] + d.x * L * t + bend * t * t * .7 + (cork ? Math.cos(t * 16) * .09 * t : 0), p[1] - .12 + d.y * L * t - Math.abs(bend) * t * t * .35, p[2] + d.z * L * t + (cork ? Math.sin(t * 16) * .09 * t : 0) + bend * t * t * .3]); } k.tube('wIron', pts, .034, 6); const e = pts[n]; if (i % 2) k.tube('wWood', [e, [e[0] + d.x * .9 + bend * .6, e[1] + d.y * .55, e[2] + d.z * .9]], .055, 6); k.at(pts[n], [0, 0, 0], 1, () => k.sphere('wIron', .07, 7));
    if (k.mid && i % 2 === 0) { const a = pts[6], rp = []; for (let j = 0; j <= 26; j++) { const t = j / 26, s = clamp(q[0] + t * .3 + .0), w = surf(Math.min(.95, s), q[1] + Math.sin(t * 7 + i) * .05 + (q[1] > .5 ? .04 : -.04) * t, .05); rp.push([mix(a[0], w[0], sm(0, .12, t)), mix(a[1], w[1], sm(0, .12, t)), mix(a[2], w[2], sm(0, .12, t))]); } k.tube('wRope', rp, .022, 5); } });
  if (k.mid) for (const [s0, tw] of [[.49, .05], [.56, -.06], [.61, .04]]) { const p = []; for (let j = 0; j <= 54; j++) { const a = j / 54; p.push(surf(s0 + tw * Math.sin(a * TAU) + .008 * Math.sin(a * 40), a, .04)); } k.tube('wRope', p, .024, 5); }
  /* 따개비 */
  if (k.hi) for (let i = 0; i < 60; i++) { const c = i % 5, s = [.05, .3, .33, .86, .64][c] + (r() - .5) * .05, a = [.66, .72, .3, .5, .5][c] + (r() - .5) * .1, p = surf(s, a), q = surf(s, a, .2); k.push(k.span(p, q)[0]); k.lathe('wIvory', [[.05, -.02], [.034, .03], [.016, .034], [.014, .015], [0, .015]], 6); k.pop(); }
}

/* ───────── 피쿼드호 ───────── 세 돛대 포경선. 길이 33 m */
function pequod(k) {
  const o = { L: 33, B: 8.6, keel: () => -3.6, sheer: curve([[0, 3.35], [.2, 2.72], [.5, 2.35], [.8, 2.75], [1, 3.6]]), plan: u => u > .55 ? Math.pow(Math.max(0, 1 - Math.pow((u - .55) / .45, 2.6)), .72) : .66 + .34 * (1 - Math.pow((.55 - u) / .55, 2.3)), full: u => sm(0, .28, u) * sm(1.02, .72, u) * .96, tumble: .07, rakeB: 1.7, rakeS: 1.1 }, h = hull(k, o), dk = u => o.sheer(u) - 1.12;
  h.skin('copper', 0, .5); h.skin('hullDark', .5, 1, { n: 64 }); h.transom('copper', 0, .5); h.transom('hullDark', .5, 1); h.keel('woodDark', .34, .5); h.rudder('woodDark', 'ironRust', .8);
  h.wale('hullBlack', .66, .3, .12); h.wale('hullBlack', .795, .2, .09); h.wale('hullWhite', .88, .34, .03); h.deck('deck', dk); h.bulwark('hullPine', 'woodDark', dk);
  /* 고래 이빨을 박은 뱃전: 원작에서 줄을 거는 말뚝으로 쓴다 */
  k.both(() => { const n = k.hi ? 62 : k.mid ? 30 : 0; for (let i = 0; i < n; i++) { const u = .05 + .88 * i / n, p = h.P(u, 1); k.at([p[0], p[1] + .08, p[2] - .08], [0, 0, 0], 1, () => k.lathe('ivory', [[.055, 0], [.05, .14], [.0, .32]], 6, { crease: 80 })); } });
  for (const u of [.18, .34, .5, .66, .82]) k.both(() => { const p = h.P(u, .9); if (k.mid) { k.boxAt('hullBlack', [p[0], p[1] - .25, p[2] + .04], [.9, .5, .1]); k.boxAt('hullDark', [p[0], p[1] - .25, p[2] + .07], [.76, .38, .1]); } });
  /* 기름 짜는 벽돌 화덕과 솥 */
  const ty = dk(.63); k.at([3.6, ty, 0], [0, 0, 0], 1, () => { k.boxAt('brick', [0, .7, 0], [2.5, 1.4, 3.0], [0, 0, 0], .05); for (const z of [-.72, .72]) { k.at([0, 1.28, z], [0, 0, 0], 1, () => k.lathe('ironRust', [[.55, .0], [.66, .3], [.7, .34], [.62, .34], [.5, .05], [0, .0]], 20)); k.boxAt('emberD', [1.26, .42, z], [.06, .46, .62]); k.boxAt('ironRust', [1.28, .7, z], [.1, .1, .8]); k.boxAt('ironRust', [1.28, .15, z], [.1, .1, .8]); } for (const z of [-.35, .35]) k.boxAt('brick', [-.9, 1.75, z], [.5, .8, .5]); k.boxAt('woodDark', [0, 2.9, 0], [3.0, .08, 3.3], [0, 0, .02]); for (const x of [-1.3, 1.3]) for (const z of [-1.45, 1.45]) k.bar('woodDark', [x, 1.3, z], [x, 2.9, z], .06); });
  /* 갑판 살림: 해치, 승강구, 채광창, 윈들러스, 통 */
  for (const x of [-1.8, 9.4]) { const y = dk((x + 16.5) / 33); k.boxAt('woodDark', [x, y + .28, 0], [2.0, .46, 2.0], [0, 0, 0], .05); if (k.hi) for (let i = -4; i <= 4; i++) { k.boxAt('wood', [x + i * .2, y + .54, 0], [.06, .06, 1.8]); k.boxAt('wood', [x, y + .55, i * .2], [1.8, .05, .06]); } }
  const qy = dk(.13); k.boxAt('hullWhite', [-9.2, dk(.22) + .75, 0], [2.6, 1.5, 2.6], [0, 0, 0], .06); k.boxAt('woodDark', [-9.2, dk(.22) + 1.56, 0], [3, .12, 3]); for (const z of [-1.31, 1.31]) for (const x of [-9.9, -8.5]) { k.boxAt('winA', [x, dk(.22) + .9, z], [.55, .5, .04]); k.boxAt('woodDark', [x, dk(.22) + .9, z * 1.005], [.05, .56, .06]); k.boxAt('woodDark', [x, dk(.22) + 1.2, z], [.7, .07, .1]); k.boxAt('woodDark', [x, dk(.22) + .6, z], [.7, .07, .1]); }
  /* 고래 턱뼈 키 */
  k.tube('ivory', [[-15.0, qy + 1.0, 0], [-14, qy + 1.12, .05], [-12.9, qy + 1.05, .1], [-12.1, qy + 1.0, .1]], t => .12 - t * .055, 8); k.boxAt('woodDark', [-15.1, qy + .6, 0], [.5, 1.2, .5]); k.boxAt('woodDark', [-11.2, qy + .5, .0], [.5, 1, .6]); k.at([-11.2, qy + 1.02, 0], [0, 0, 0], 1, () => { k.sphere('brass', .17, 12); });
  k.at([13.2, dk(.9) + .6, 0], [Math.PI / 2, 0, 0], 1, () => k.at([0, -1.4, 0], [0, 0, 0], 1, () => k.lathe('wood', [[.22, 0], [.34, .3], [.3, 1.4], [.34, 2.5], [.22, 2.8]], 10))); for (const z of [-1.5, 1.5]) k.boxAt('woodDark', [13.2, dk(.9) + .5, z], [.45, 1.2, .25]);
  const r = rng(4); if (k.mid) for (let i = 0; i < 11; i++) { const x = [-5.4, -4.6, 6.3, 7.1][i % 4] + r() * .2, z = (i % 2 ? 1 : -1) * (1.6 + r() * 1.2), y = dk((x + 16.5) / 33); k.at([x, y, z], [0, r() * 6, 0], 1, () => barrel(k, .38, .95)); }
  /* 돛대 · 돛. 옆바람을 받아 조금 튼다 */
  const MS = [[10.2, .36, [9.6, 7.2, 5.2], .07], [-1.2, .38, [10.2, 7.6, 5.6], .03], [-11.0, .30, [8.2, 6.0, 4.2], .07]], yw = .22;
  MS.forEach(([x, rr, seg, rk], i) => { const y0 = dk((x + 16.5) / 33) - .1, t = mast(k, x, y0, { r: rr, segs: seg, mat: 'wood', rake: rk, top: 1 }), wd = i === 2 ? .8 : 1, xm = y => x + .15 - (y - y0) * rk, yA = y0 + seg[0] * .98, yB = yA + seg[1] * .86, yC = yB + seg[2] * .84, yD = yC;
    const b = i === 2 ? null : square(k, { x: xm(yA) + .35, yT: yA - .6, yB: y0 + 3.0, wT: 13.2 * wd, wB: 12.2 * wd, yaw: yw, belly: 1.9 }); if (i === 2) furled(k, { x: xm(yA) + .3, y: yA - .6, w: 9.6, yaw: yw });
    square(k, { x: xm(yB) + .4, yT: yB - .5, yB: yA - .1, wT: 10.0 * wd, wB: 12.4 * wd, yaw: yw, belly: 2.0 }); square(k, { x: xm(yD) + .4, yT: yD - .7, yB: yB + .0, wT: 7.0 * wd, wB: 9.4 * wd, yaw: yw, belly: 1.4 });
    k.both(() => { const bs = []; for (let j = 0; j < 6; j++) { const u = (x - .3 - j * .62 + 16.5) / 33, p = h.P(u, .97); bs.push([p[0], p[1], p[2] + .18]); } const ch = h.P((x - 1.8 + 16.5) / 33, .95); k.boxAt('woodDark', [ch[0], ch[1], ch[2] + .1], [3.8, .09, .42]); shrouds(k, bs, [t[0][0] - .0, t[0][1] - 1.0, .16]); const up = [-.5, 0, .5].map(d => [t[0][0] + d, t[0][1] - .8, 1.2]); shrouds(k, up, [t[1][0], t[1][1] - .7, .08], { dead: 0, r: .028, step: .5 }); k.rope(h.P(Math.max(.02, (x - 4.6 + 16.5) / 33), 1), [t[1][0], t[1][1] - .4, 0], .028, 0, 1, 'ropeTar'); });
    if (i < 2) { const nx = i ? MS[0] : null, a = [t[0][0], t[0][1] - .5, 0]; if (i) { k.rope(a, [nx[0] + .1, dk(.8) + 1.2, 0], .05, 0, 1, 'ropeTar'); k.rope([t[1][0], t[1][1] - .5, 0], [nx[0] - .2, dk(.8) + 9.2, 0], .035, 0, 1, 'ropeTar'); } } else k.rope([t[0][0], t[0][1] - .5, 0], [-1.0, dk(.46) + 1.5, 0], .04, 0, 1, 'ropeTar');
    (k.out ||= {})['m' + i] = t[2]; if (i === 1) k.at([x + rr + .02, y0 + 1.75, 0], [0, 0, -Math.PI / 2], 1, () => k.cyl('gold', .12, .12, .03, 18)); });
  /* 이물 비낀돛대와 세모돛 */
  const bs = [14.9, dk(.95) + 1.0, 0], be = [25.2, dk(.95) + 4.6, 0], bm = [20.2, dk(.95) + 2.85, 0], F_ = k.out.m0; k.bar('wood', bs, bm, .32, .26, 10); k.bar('wood', [19.2, bm[1] - .0, 0], be, .2, .1, 9); k.boxAt('ironRust', [19.8, bm[1] - .02, 0], [.5, .62, .5]);
  const fx = MS[0][0], fy = dk(.81) - .1, s1 = [fx - .3, fy + 9.0, 0], s2 = [fx - .6, fy + 15, 0]; for (const [a, b] of [[s1, bm], [s2, be], [[fx - .5, fy + 14.4, 0], [22.6, bm[1] + .9, 0]]]) k.rope(a, b, .04, 0, 1, 'ropeTar'); k.rope(be, [20.5, 1, 0], .03, 0, 1, 'ropeTar'); k.rope(bm, [16.4, .6, 0], .04, 0, 1, 'ropeTar'); k.rope([20.5, 1, 0], [19.9, bm[1], 0], .06, 0, 1, 'woodDark');
  const L_ = (a, b, t) => [0, 1, 2].map(i => mix(a[i], b[i], t)); tri(k, L_(s2, be, .08), L_(s2, be, .95), [14.6, dk(.9) + 3.4, 1.1], { belly: [.5, 0, 1.2] }); tri(k, L_(s1, bm, .1), L_(s1, bm, .93), [12.4, dk(.9) + 3.2, .9], { belly: [.4, 0, 1] });
  /* 고물 세로돛(스팽커) */
  { const t0 = [-11.5, dk(.15) + 7.1, 0], g1 = [-16.4, dk(.15) + 9.4, -1.2], b0 = [-11.3, dk(.15) + 2.2, 0], b1 = [-18.4, dk(.15) + 2.6, -2.0]; k.bar('wood', t0, g1, .11, .07); k.bar('wood', b0, b1, .14, .08); k.grid('sail', k.seg(10, 4), k.seg(10, 4), (u, v) => { const a = L_(t0, g1, u), b = L_(b0, b1, u * .96); const p = L_(a, b, v), q = Math.sin(Math.PI * u) * Math.sin(Math.PI * v); return [p[0], p[1] - .1, p[2] - q * .8]; }, { uv: (u, v) => [u * 1.5, v * 1.7] }); k.rope(g1, [t0[0], t0[1] + 3, 0], .025); }
  /* 덩이판과 매단 포경 보트 */
  for (const [x, z] of [[-6.5, 1], [3.5, 1], [-6.5, -1], [3.5, -1]]) { const p = h.P((x + 16.5) / 33, 1); for (const d of [-3.1, 3.1]) k.tube('woodDark', [[x + d, p[1] - .6, z * (p[2] - .05)], [x + d, p[1] + 1.9, z * (p[2] + .1)], [x + d, p[1] + 2.7, z * (p[2] + .6)], [x + d, p[1] + 2.9, z * (p[2] + 1.5)]], .09, 7); k.push(M4([x, p[1] + .85, z * (p[2] + 1.25)], [0, 0, 0], .84)); boat(k, { bare: 1, lo: 1 }); k.pop(); for (const d of [-3.1, 3.1]) for (const q of [-.08, .08]) k.rope([x + d + q, p[1] + 2.85, z * (p[2] + 1.45)], [x + d + q, p[1] + 1.5, z * (p[2] + 1.25)], .02); }
  for (const z of [-1, 1]) { const p = h.P(.9, .93); k.at([p[0], p[1] - .6, z * (p[2] + .2)], [0, z * .5, .1], 1, () => anchor(k, 1.0)); }
  /* 사람들 */
  const C = [[.6, .7, 1], [1, .6, .5], [.5, .6, .5], [.9, .85, .7]]; man(k, [-10.4, qy + .05, .9], .1, { coat: 'coat', c: [.55, .6, .8], peg: 1, hat: 'wide' }); for (let i = 0; i < 8; i++) man(k, [[-12.3, .2], [-3.6, -2.2], [1.1, 2.3], [5.6, -1.5], [8.1, 1.7], [11.6, -.7], [-7.2, 2.4], [14.0, .6]][i][0] ? [[-12.3, 0, .55], [-3.6, 0, -2.2], [1.1, 0, 2.3], [5.9, 0, -1.9], [8.1, 0, 1.7], [11.6, 0, -.9], [-7.2, 0, 2.2], [14, 0, .6]][i].map((v, j) => j === 1 ? dk(([-12.3, -3.6, 1.1, 5.9, 8.1, 11.6, -7.2, 14][i] + 16.5) / 33) + .06 : v) : [0, 0, 0], i * 1.3, { c: C[i % 4], pose: i ? 'stand' : 'steer' });
  for (const u of [.02]) k.both(() => { const p = h.P(u, 1); k.at([p[0] - .2, p[1] + .1, p[2] - .3], [0, 0, 0], 1, () => lantern(k)); });
}
export function barrel(k, r, h) { k.lathe('wood', [[0, .02], [r * .8, .02], [r * .8, 0], [r * .86, 0], [r, h * .5], [r * .86, h], [r * .8, h], [r * .8, h - .03], [0, h - .03]], 14, { crease: 40, swap: true }); if (k.mid) for (const t of [.12, .3, .7, .88]) { const q = r * (1 - .14 * Math.pow(Math.abs(t * 2 - 1), 2)) + .012; k.at([0, h * t - .03, 0], [0, 0, 0], 1, () => k.cyl('ironRust', q, q, .06, 14, { open: true })); } }
export function anchor(k, s) { k.push(M4([0, 0, 0], [0, 0, 0], s)); k.bar('ironRust', [0, 0, 0], [0, 2.3, 0], .1, .07, 8); const a = []; for (let i = 0; i <= 12; i++) { const t = (i / 12 - .5) * 2.3; a.push([Math.sin(t) * 1.05, 1.05 - Math.cos(t) * 1.05, 0]); } k.tube('ironRust', a, t => .1 * (1 - Math.abs(t - .5) * .5), 7); for (const q of [0, 12]) k.boxAt('ironRust', a[q], [.34, .07, .3], [0, 0, q ? -.5 : .5]); k.bar('woodDark', [0, 2.05, -.95], [0, 2.05, .95], .1, .1, 7); k.at([0, 2.45, 0], [0, 0, 0], 1, () => k.torus('ironRust', .17, .035, 14, 6)); k.pop(); }
export function lantern(k, s = 1, mat = 'winA') { k.push(M4([0, 0, 0], [0, 0, 0], s)); k.bar('ironRust', [0, 0, 0], [0, .3, 0], .03); k.at([0, .3, 0], [0, 0, 0], 1, () => { k.lathe('brass', [[0, 0], [.2, 0], [.22, .05], [.17, .08], [0, .08]], 8, { crease: 20 }); k.lathe(mat, [[.14, .08], [.18, .28], [.14, .48]], 8, { crease: 20 }); k.lathe('brass', [[.2, .48], [.21, .52], [.1, .64], [.05, .72], [0, .73]], 8, { crease: 20 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.tube('brass', [[Math.sin(a) * .15, .08, Math.cos(a) * .15], [Math.sin(a) * .19, .28, Math.cos(a) * .19], [Math.sin(a) * .15, .48, Math.cos(a) * .15]], .012, 4); } }); k.pop(); }

/* ───────── 포경 보트 ───────── 길이 8.8 m, 양끝이 뾰족한 겹판 배 */
export function boat(k, opt = {}) {
  const o = { L: 8.8, B: 1.95, keel: curve([[0, -.18], [.15, -.36], [.5, -.42], [.85, -.36], [1, -.18]]), sheer: curve([[0, .98], [.25, .55], [.5, .44], [.75, .55], [1, 1.02]]), plan: u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 2.4)), .8), full: u => sm(0, .35, u) * sm(1, .65, u) * .55, rakeB: .5, rakeS: -.0, ease: 0 }, h = hull(k, o), n = opt.lo ? 4 : 8, N = opt.lo ? 22 : 44;
  for (let i = 0; i < n; i++) h.skin(i === n - 1 ? 'paintRed' : 'hullWhite', i / n, (i + 1.12) / n > 1 ? 1 : (i + 1.12) / n, { n: N, m: 1, off: (n - i) * .002 + (i % 2) * .012 }); k.both(() => k.grid('hullPine', k.seg(N, 8), k.seg(10, 3), (u, v) => { const p = h.P(u, v); return [p[0], p[1] + .02, Math.max(0, p[2] - .035)]; }, { flip: true })); h.wale('woodDark', .985, .07, .05); h.keel('woodDark', .07, .1);
  if (!opt.lo && k.mid) { for (let i = 1; i < 22; i++) { const u = .06 + .88 * i / 22; k.both(() => { const p = []; for (let j = 0; j <= 7; j++) { const q = h.P(u, j / 7 * .98); p.push([q[0], q[1] + .03, Math.max(0, q[2] - .05)]); } k.tube('woodPale', p, .018, 4, { thin: true }); }); } }
  const th = [-2.9, -1.75, -.55, .7, 1.9]; for (const x of th) { const p = h.P(x / 8.8 + .5, .8); k.boxAt('woodPale', [x, p[1], 0], [.24, .045, p[2] * 2 - .05]); }
  k.boxAt('woodPale', [3.45, .52, 0], [.95, .05, .8]); k.boxAt('woodPale', [-3.6, .56, 0], [.8, .05, .7]); k.boxAt('woodDark', [2.55, .47, 0], [.3, .08, 1.35]);
  k.at([-3.55, .58, .12], [0, 0, 0], 1, () => k.lathe('woodDark', [[.09, 0], [.075, .2], [.11, .25], [0, .27]], 10));
  /* 줄통과 작살 */
  const tub = (x, z) => k.at([x, -.02, z], [0, 0, 0], .84, () => { k.lathe('wood', [[.36, 0], [.44, .46], [.41, .46], [.36, .38], [0, .38]], 16); if (k.mid && !opt.lo) for (let j = 0; j < 5; j++) k.at([0, .41 + (j % 2) * .02, 0], [Math.PI / 2, 0, 0], 1, () => k.torus('rope', .08 + j * .065, .03, 20, 5)); }); tub(-1.15, .1); if (!opt.lo) tub(.1, -.1);
  const hp = (a, d, L, s) => { const e = [a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L], m = [a[0] + d[0] * L * .62, a[1] + d[1] * L * .62, a[2] + d[2] * L * .62]; k.bar('wood', a, m, .025, .022, 6); k.bar('steel', m, e, .012, .01, 5); k.push(k.span(m, e)[0]); k.plate('steel', [[0, L * .38 + .1], [-.07, L * .38 - .06], [0, L * .38 - .02], [.05, L * .38 - .08]], .012); k.pop(); return [m, e]; };
  if (!opt.lo) { for (const z of [-.3, .35]) hp([.6, .62, z], [.975, .1, 0], 3.2); k.boxAt('woodDark', [3.15, .62, .35], [.07, .3, .07]); k.boxAt('woodDark', [3.15, .62, -.3], [.07, .3, .07]); }
  if (!opt.bare) {
    /* 사공 다섯, 작살잡이, 키잡이 */
    const C = [[1, .72, .55], [.62, .72, .95], [.9, .88, .8], [.55, .62, .5], [.8, .5, .42]]; th.forEach((x, i) => { const y = h.P(x / 8.8 + .5, .8)[1]; man(k, [x - .02, y - .46, (i % 2 ? .18 : -.18)], Math.PI, { pose: 'row', c: C[i], lean: -.2 + .0 * i, hc: C[(i + 2) % 5] }); });
    man(k, [3.2, .26, .02], 0, { pose: 'throw', c: [.7, .42, .3], hc: [.3, .2, .16], stride: .24 }); man(k, [-3.5, .56, -.1], .05, { pose: 'steer', c: [.5, .58, .78], hat: 'wide', stride: .14 });
    const q = hp([2.35, 1.84, .33], [.96, .18, .02], 3.3); const rp = []; for (let i = 0; i <= 18; i++) { const t = i / 18; rp.push([mix(q[0][0], -1.1, t), mix(q[0][1], .3, t) - Math.sin(Math.PI * t) * .55, mix(.33, .1, t) + Math.sin(t * 9) * .06]); } k.tube('rope', rp, .016, 4, { thin: true });
    k.bar('wood', [-2.9, .95, -.0], [-7.4, -.25, .5], .045, .04, 7); k.boxAt('wood', [-7.6, -.3, .52], [1.5, .05, .24], [0, .1, .26]);
  }
  k.out = { ...(k.out || {}), th: th.map((x, i) => [x + .35, h.P((x + .35) / 8.8 + .5, 1)[1] + .05, (i % 2 ? -1 : 1) * h.P((x + .35) / 8.8 + .5, 1)[2]]) };
}

const E = new T.Euler(), QT = new T.Quaternion(), MX = new T.Matrix4(), ONE = V(1, 1, 1);
export default {
  id: 'moby-dick', presets: ['golden', 'night'], def: 'golden', world: { az: 158, R: 46, amp: .85, wet: 1.1, op: .9, focus: [-4, 2, -8], night: { az: 150 } },
  cams: { front: { p: [25, 3.6, 17], t: [-3.5, 5.0, -8] }, close: { p: [18.2, 2.2, 8.6], t: [7.6, 1.5, .2] } },
  focus: { whale: { p: [20, 6.5, 19], t: [-1, 1.5, 0] }, pequod: { p: [8, 9, 6], t: [-17, 9.5, -46], d: 48 }, boat: { p: [12, 3.0, 16.5], t: [5.5, 1.0, 9.5] } },
  build(ctx) {
    const M = ctx.mats; skin(ctx); for (const [a, b] of [['wIron', 'ironRust'], ['wWood', 'woodDark'], ['wRope', 'ropeTar'], ['wIvory', 'ivory']]) M.variant(a, b, { ...DEF, wet: 0 }, { depth: depth() }); const ey = new T.MeshStandardMaterial({ color: 0x120c08, roughness: .06, metalness: 0 }); enhance(ey, DEF); M.add('wEye', ey); M.light('winA', [1, .62, .26], 1.5); M.light('emberD', [1, .26, .05], 1.6);
    const W = ctx.asset('whale', { R: 11, build: whale, after: g => g.children.forEach(c => { c.frustumCulled = false; }) }), P = ctx.asset('pequod', { p: [-17, 0, -46], yaw: -.5, R: 19, build: pequod }), B = ctx.asset('boat', { p: [6.5, 0, 9.8], yaw: 2.75, R: 4.6, build: k => { boat(k); k.part('oars', [0, 0, 0], q => { q.bar('wood', [0, .0, -1.1], [0, 0, 3.2], .035, .03, 6); q.boxAt('wood', [0, 0, 3.6], [.17, .03, 1.0]); }, { count: 5 }); }, after: g => { g.userData.oar = new Inst(g.userData.parts.oars, 5); } });
    W.userData.home = V(0, .55, 0);
    const sp = new T.Group(); ctx.root.add(sp); const sp1 = particles({ n: ctx.n(900), kind: 'smoke', vel: [2.6, 7.4, -1.6], vspread: [2.2, 3.4, 2.2], grav: [-.9, -4.2, 0], life: 2.3, s0: .25, s1: 2.5, a: .34, c0: [1.05, 1.08, 1.1], c1: [.95, 1, 1.05], turb: .5, pulse: [7, 2.6, 0], seed: 3 }), sp2 = particles({ n: ctx.n(1100), kind: 'drop', vel: [2.5, 8.4, -1.5], vspread: [3, 4.6, 3], grav: [-.5, -8.6, 0], life: 2.1, s0: .05, s1: .11, a: .8, c0: [1.1, 1.15, 1.2], turb: .2, pulse: [7, 2.6, 0], seed: 8 }); sp.add(sp1, sp2);
    const tl = particles({ n: ctx.n(420), kind: 'drop', spread: [1.5, .3, 6.5], vel: [-.4, .3, 0], vspread: [1.2, 1.4, 1.2], grav: [0, -7, 0], life: 1.1, s0: .06, s1: .1, a: .75, c0: [1.1, 1.15, 1.2] }); ctx.root.add(tl); const bow = particles({ n: ctx.n(300), kind: 'smoke', org: [9.5, .4, 0], spread: [2, .4, 4.6], vel: [-.8, 1.8, 0], vspread: [2, 2.2, 4], grav: [0, -4.5, 0], life: 1.3, s0: .25, s1: 1.1, a: .26, c0: [1.1, 1.15, 1.2] }); ctx.root.add(bow);
    const sm1 = particles({ n: ctx.n(90), kind: 'smoke', org: [3.2, 4.8, 0], spread: [.5, .2, .8], vel: [2.4, 1.6, .2], vspread: [.5, .5, .5], life: 9, s0: .7, s1: 6.5, a: .32, c0: [.16, .14, .13], c1: [.34, .33, .33], turb: 1.4 }); P.add(sm1); ctx.glows([[4.9, 2.1, -.7, 1.8, 1, .35, .08, .3], [4.9, 2.1, .7, 1.8, 1, .35, .08, .3], [-16.6, 4.2, 2.4, 2.6], [-16.6, 4.2, -2.4, 2.6], [-9.2, 2.9, 1.5, 1.5], [-9.2, 2.9, -1.5, 1.5]], 1, P);
    const fl = new Flag(M.paintRed && M.black, 2.4, 1.2, { amp: .09 }); P.add(fl.mesh); fl.mesh.position.set(-2.1, 23.6, 0); ctx.extraTris = 168;
    const lp = new T.PointLight(0xff8a3a, 0, 16, 1.8); lp.position.set(5.6, 3, 0); P.add(lp);
    return { preset: (n, p) => { lp.intensity = p.night > .5 ? 60 : 8; if (p.night > .5) { ctx.world.lamp(0, V(-19, 4, -41), 1.3); ctx.world.lamp(1, V(-31, 4.6, -54), .8); } },
      update(t) { const h = float(W, t, 20, 0, .25); W.rotation.z += .05; sp.position.set(0, 0, 0); sp.position.copy(W.localToWorld(bend(9.75, 2.3, -.5, t))); tl.position.copy(W.localToWorld(bend(-14, 0, 0, t)));
        float(P, t, 33, 0, .5); float(B, t, 8.8, .12, .7); const g = B.cur, a = t * 2.1; if (g?.userData.oar) { B.out.th.forEach((p, i) => { const s = p[2] > 0 ? 1 : -1, c = Math.sin(a), l = Math.cos(a); E.set(s > 0 ? .17 - l * .13 : Math.PI - .17 + l * .13, s * c * .42, 0, 'YXZ'); g.userData.oar.set(i, MX.compose(V(...p), QT.setFromEuler(E), ONE)); }); g.userData.oar.done(); }
        fl.update(t); const w = ctx.world; w.hull(0, W.position.x - .6, 0, 0, 8.2, 1.75, .42); w.hull(1, P.position.x, P.position.z, P.userData.yaw, 16.4, 4.2, .55); w.hull(2, B.position.x, B.position.z, B.userData.yaw, 4.2, .85, .1); w.hull(3, -13.2, 0, 0, 1.2, 3, .0); } };
  },
};
