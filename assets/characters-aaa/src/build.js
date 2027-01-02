/* 공용 인물 생성기 · 한 사람 조립. 얼굴 + 머리 + 손 + 몸 + 옷 + 소품 → 정점 배열 한 벌 */
import { V, M, rng, rgb, ss, clamp, mix } from './math.js';
import { Buf, MODE, WEAR, SLOT, SLOTS } from './geo.js';
import { TONES } from './dna.js';
import { buildHead } from './head.js';
import { buildHair } from './hair.js';
import { makeRig, weights, wristW, B, W, BONES } from './rig.js';
import { Body, SKIN } from './body.js';
import { dress, shieldParts } from './outfit.js';
import { PROPS, loadParts } from './props.js';
import { buildHand, handPose } from './hand.js';
import { makeGrips } from './pose.js';
export const QUALITY = { /* ultra 는 얼굴·손 클로즈업과 데스크톱, near 는 휴대폰 근경 */
  ultra: { id: 'ultra', nu: 104, nv: 96, lid: 32, eye: 28, ear: 28, ao: 1, hi: 1, hnu: 76, hnv: 26, locks: 1, body: .0125, hand: .0034, alt: .0050 },
  near:  { id: 'near',  nu: 72,  nv: 66, lid: 26, eye: 20, ear: 20, ao: 1, hi: 1, hnu: 56, hnv: 18, locks: .42, body: .0215, hand: .0054, alt: .0085 },
  mid:   { id: 'mid',   nu: 34,  nv: 32, lid: 12, eye: 10, ear: 10, ao: 1, hi: 0, hnu: 26, hnv: 8, locks: .10, body: .043, hand: .0115, alt: .0160 }
};
export function addHead(buf, S, q, lim, H) {
  const d = S.d; H = H || buildHead(d, q); const xf = M.at(S.headPos), s = S.headScale, w = p => { const a = ss(1.47, 1.535, p[1] + (p[2] - .0) * .25), b = ss(1.425, 1.475, p[1]); return [[B.head, a], [B.neck, (1 - a) * b], [B.chest, (1 - a) * (1 - b)]]; };
  const n0 = buf.count; for (const e of H.parts) buf.add(e.g, { xf, s, mat: e.mat, col: e.col || [1, 1, 1], w: e.k === 'skin' ? w : W(B.head), wk: e.k === 'skin' ? WEAR.SKIN : 0, slot: SLOT.SKIN, keep: 1 });
  for (const e of buildHair(d, H, q, lim)) buf.add(e.g, { xf, s, mat: e.mat, col: e.col, w: W(B.head), wk: 0, slot: SLOT.HAIR }); buf.marks.head = [n0, buf.count];
  return H;
}

/* 이 사람이 드는 것과 손 모양 */
export function kitOf(d) {
  const r = rng(d.seed, 'kit'), c = { accent: d.accent, rank: d.rank, emblem: d.emblem, era: /modern|explorer/.test(d.role) ? 'modern' : /joseon/.test(d.role) ? 'joseon' : '' }, prop = d.prop && d.prop !== 'none' ? PROPS[d.prop](c) : null, h = { prop };
  const shield = d.role === 'rome-soldier' && /spear|sword/.test(d.prop) && d.rank !== 'centurion' ? 'scutum' : d.role === 'mongol-cavalry' && d.prop === 'lance' && d.rank === 'trooper' && d.cloth.d < .5 ? 'round' : null; if (shield) h.shield = shieldParts(shield, c);
  if (prop) h.gripMain = handPose(d.hand, { grip: prop.R, tilt: prop.tilt }); if (prop && prop.g2) h.grip2 = handPose(d.hand, { grip: prop.g2.R }); if (h.shield) h.gripShield = handPose(d.hand, { grip: h.shield.R });
  h.R = prop && !prop.left ? { grip: prop.R, tilt: prop.tilt } : 'relax'; h.L = prop && prop.left ? { grip: prop.R } : h.shield ? { grip: h.shield.R } : prop && prop.g2 ? { grip: prop.g2.R } : 'relax'; h.L2 = d.handL || (d.leader ? 'point' : 'open'); h.R2 = d.handR || 'flat'; h.load = /soldier|worker|merchant|sailor/.test(d.role) && !d.leader ? { sack: /worker|merchant/.test(d.role) ? r() < .7 : r() < .35 } : null; return h;
}
export function actor(d) { const S = makeRig(d), k = kitOf(d); return { d, S, kit: k, grips: makeGrips(S, k), load: k.load }; }
function hands(buf, b, k, q) {
  const S = b.S, d = b.d, put = (spec, side, bone, alt) => { const H = buildHand(d.hand, handPose(d.hand, spec), alt ? { hand: q.alt, hi: q.hi } : q, JSON.stringify(spec)), L = side > 0, fb = L ? B.farmL : B.farmR, o = { s: .01, mirror: L, xf: S.rest[bone], col: b.skin, mat: SKIN, wk: WEAR.SKIN, slot: SLOT.SKIN, w: (p, lp) => { const t = wristW(lp[1]); return t > .995 ? [[bone, 1]] : [[bone, t], [fb, 1 - t]]; } }; buf.add(H.skin, o); if (H.nails) buf.add(H.nails, Object.assign({}, o, { mat: [14, .32, 0, MODE.GLOSS], wk: 0 })); };
  const a = buf.count; put(k.R, -1, B.handR); put(k.L, 1, B.handL); buf.marks.hands = [a, buf.count]; put(k.R2, -1, B.handR2, 1); put(k.L2, 1, B.handL2, 1);
}
/* 정점 배열 한 벌을 만든다. part 'head' 면 얼굴만 */
/* 표정 넷: 평온한 얼굴에서 얼마나 움직이는지(정점마다의 차이). 머리 정점만 다르므로 머리만 다시 빚는다 */
export const FACES = ['shout', 'focus', 'weary', 'blink'], MIX = { shout: { sh: 1 }, focus: { fo: 1 }, weary: { we: 1 }, blink: { bl: 1 } };
function faceMorphs(d, S, q, lim, A, mark) { const [n0, n1] = mark, N = A.position.length, out = { names: FACES, position: [], normal: q.id === 'mid' ? null : [] }; for (const k of FACES) { const b = new Buf(), e = Object.assign({}, d, { mix: MIX[k] }); addHead(b, S, q, lim, buildHead(e, q)); if (b.count !== n1 - n0) throw new Error('표정 격자가 다르다: ' + d.seed + ' ' + k); const P = new Float32Array(N), M_ = out.normal && new Float32Array(N); for (let i = 0; i < b.p.length; i++) { P[n0 * 3 + i] = b.p[i] - A.position[n0 * 3 + i]; if (M_) M_[n0 * 3 + i] = b.n[i] - A.normal[n0 * 3 + i]; } out.position.push(P); if (M_) out.normal.push(M_); } return out; }
/* o.faces 면 평온한 얼굴로 빚고 표정 넷의 차이를 a.morph 에 담는다 */
export function build(d, quality, o) {
  o = o || {}; if (o.faces) d = Object.assign({}, d, { expr: 'calm', mix: {}, mouth: 1 }); const q = typeof quality === 'string' ? QUALITY[quality] : quality, a = o.actor || actor(d), S = a.S, buf = new Buf(), b = new Body(buf, S, q, rng(d.seed, 'dress')); const H = buildHead(d, q); b.H = H;
  const F = dress(b, H); buf.marks.dress = [0, buf.count]; addHead(buf, S, q, F.lim, H); hands(buf, b, a.kit, q);
  const prop = (parts, bone) => { for (const e of parts) buf.add(e[0], { col: e[5] ? rgb(e[1]).map(v => v * e[5]) : rgb(e[1]), mat: e[2], w: W(bone), wk: e[3] || 0, slot: [SLOT.MAIN, SLOT.TRIM, SLOT.SHIELD, SLOT.LEATHER].includes(e[4]) ? e[4] : SLOT.PROP }); };
  const n0 = buf.count; if (a.kit.prop) prop(a.kit.prop.parts, B.prop); buf.marks.prop = [n0, buf.count]; if (a.kit.shield) prop(a.kit.shield.parts, B.shield); if (a.kit.load) prop(loadParts(a.kit.load), B.load);
  const A = buf.done(d); if (o.faces) A.morph = faceMorphs(d, S, q, F.lim, A, buf.marks.head); return { a: A, H, actor: a };
}
/* 칸별 평균색: 원경이 쓴다 */
const EMB = ['#8c2018', '#1f3f5c', '#7c1f22', '#3d3a24'].map(rgb);
export function palette(a, d) { const s = new Float32Array(SLOTS * 4); for (let k = 0; k < a.slot.length; k++) { const md = a.aMat[k * 4 + 3]; if (a.slot[k] === SLOT.SKIN && md !== MODE.SKIN) continue; const o = a.slot[k] * 4, e = md === MODE.DECAL && a.slot[k] === SLOT.SHIELD ? EMB[d.emblem] : null; for (let j = 0; j < 3; j++) s[o + j] += e ? e[j] : Math.min(1.5, a.color[k * 3 + j]); s[o + 3]++; } const n = []; for (let k = 0; k < SLOTS; k++) { const q = s[k * 4 + 3]; n.push(q); for (let j = 0; j < 3; j++) s[k * 4 + j] = q ? s[k * 4 + j] / q : s[SLOT.MAIN * 4 + j] * (k > SLOT.MAIN ? 1 : 1); s[k * 4 + 3] = q ? 1 : 0; } return s; }
/* 원경 윤곽: 가까운 정점을 한 점으로 모은다(뼈·색 칸이 같은 것끼리). 모든 부품이 그대로 줄어들어 투구·방패·창의 실루엣이 남는다 */
export function silhouette(a, cell) {
  const map = new Map(), N = a.position.length / 3, id = new Int32Array(N), acc = []; for (let k = 0; k < N; k++) { const sl = a.slot[k], b = a.skinIndex[k * 4]; if (b === B.handL2 || b === B.handR2 || b === B.load) { id[k] = -1; continue; } const h = b === B.prop ? cell * .42 : b === B.head ? cell * .8 : b === B.handL || b === B.handR ? cell * .7 : cell, K = b + '|' + (b === B.prop ? 0 : sl) + '|' + Math.round(a.position[k * 3] / h) + '|' + Math.round(a.position[k * 3 + 1] / (b === B.prop ? h * 5 : h)) + '|' + Math.round(a.position[k * 3 + 2] / h); let e = map.get(K); if (e === undefined) { e = acc.length; map.set(K, e); acc.push([0, 0, 0, 0, 0, 0, 0, b, sl, a.skinIndex[k * 4 + 1], 0]); } id[k] = e; const v = acc[e]; for (let j = 0; j < 3; j++) { v[j] += a.position[k * 3 + j]; v[3 + j] += a.normal[k * 3 + j]; } v[6]++; v[10] += a.skinWeight[k * 4]; if (a.skinWeight[k * 4 + 1] > .2) v[9] = a.skinIndex[k * 4 + 1]; }
  const idx = [], seen = new Set(); for (let k = 0; k < a.index.length; k += 3) { const x = id[a.index[k]], y = id[a.index[k + 1]], z = id[a.index[k + 2]]; if (x < 0 || y < 0 || z < 0 || x === y || y === z || x === z) continue; const t = [x, y, z].sort((p, q) => p - q).join(); if (seen.has(t)) continue; seen.add(t); idx.push(x, y, z); }
  const n = acc.length, P = new Float32Array(n * 3), M_ = new Float32Array(n * 3), Q = new Float32Array(n * 4); acc.forEach((v, k) => { if (Math.hypot(v[3], v[4], v[5]) < v[6] * .35) { /* 얇은 판의 앞뒤가 모이면 법선이 지워진다: 뼈에서 바깥으로 */ const leg = v[7] >= B.thighL && v[7] <= B.footR, x = v[0] / v[6], z = v[2] / v[6]; v[3] = x - (leg ? Math.sign(x) * .098 : 0); v[4] = .02; v[5] = z + (v[7] === B.capeA || v[7] === B.capeB ? .05 : 0); } const l = Math.hypot(v[3], v[4], v[5]) || 1; for (let j = 0; j < 3; j++) { P[k * 3 + j] = v[j] / v[6]; M_[k * 3 + j] = v[3 + j] / l; } Q[k * 4] = v[7]; Q[k * 4 + 1] = v[9]; Q[k * 4 + 2] = v[10] / v[6]; Q[k * 4 + 3] = v[8]; }); return { position: P, normal: M_, aBone: Q, index: n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
}
