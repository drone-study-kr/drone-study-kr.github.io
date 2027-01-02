/* 공용 인물 생성기 · 뼈대. 선 자세(팔은 몸에서 38도)의 관절 자리와 자동 뼈 몫. 모든 거리 단계가 같은 뼈대를 쓴다 */
import { V, M, clamp, sat, mix, ss, curve } from './math.js';
export const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, uarmL: 5, farmL: 6, handL: 7, handL2: 8, uarmR: 9, farmR: 10, handR: 11, handR2: 12, thighL: 13, shinL: 14, footL: 15, thighR: 16, shinR: 17, footR: 18, prop: 19, load: 20, capeA: 21, capeB: 22, shield: 23, wristL: 24, wristR: 25 };
export const BONES = 26, ARM = .6157;   /* 선 자세의 팔 기울기(sin) */
/* 몸통 단면: y → 반폭, 반깊이, 앞뒤 중심 */
const TR_M = curve([[.80, .135, .098, -.004], [.86, .158, .112, -.006], [.93, .170, .116, -.008], [1.01, .156, .106, -.002], [1.09, .145, .100, .004], [1.18, .155, .107, .004], [1.27, .170, .117, .002], [1.35, .168, .108, -.006], [1.41, .134, .086, -.014], [1.45, .094, .070, -.018], [1.50, .060, .060, -.018], [1.56, .056, .058, -.010]]);
const TR_F = curve([[.80, .145, .100, -.006], [.86, .172, .116, -.010], [.93, .178, .120, -.012], [1.01, .150, .100, -.002], [1.09, .130, .090, .004], [1.18, .140, .098, .006], [1.27, .152, .116, .012], [1.35, .152, .098, -.002], [1.41, .124, .080, -.012], [1.45, .080, .062, -.016], [1.50, .052, .053, -.016], [1.56, .048, .050, -.008]]);
export function makeRig(d) {
  const f = d.sex === 'f', sh = d.shoulder, bd = d.build, old = d.old, T = f ? TR_F : TR_M, hipX = .092 * (f ? 1.04 : 1), S = {};
  const shX = (f ? .152 : .170) * sh, la = .285 * (1 + d.limb * .5), lf = .255 * (1 + d.limb * .5), c = Math.sqrt(1 - ARM * ARM);
  S.sh = [shX, 1.368, -.014]; S.el = [shX + ARM * la, 1.368 - c * la, -.014]; S.wr = [shX + ARM * (la + lf), 1.368 - c * (la + lf), -.014]; S.la = la; S.lf = lf;
  S.hip = [hipX, .905, -.004]; S.kn = [hipX + .004, .490, .010]; S.an = [hipX + .006, .088, -.016]; S.lt = V.len(V.sub(S.kn, S.hip)); S.ls = V.len(V.sub(S.an, S.kn));
  const m = (p, s) => [p[0] * s, p[1], p[2]], rest = new Array(BONES), dn = s => V.norm([ARM * s, -c, 0]);
  rest[B.hips] = M.at([0, .935, -.006]); rest[B.spine] = M.at([0, 1.05, 0]); rest[B.chest] = M.at([0, 1.20, 0]); rest[B.neck] = M.at([0, 1.445, -.018]); rest[B.head] = M.at([0, 1.535, -.006]);
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) { rest[B['uarm' + k]] = M.aim(m(S.sh, s), dn(s), [0, 0, 1]); rest[B['farm' + k]] = M.aim(m(S.el, s), dn(s), [0, 0, 1]); rest[B['hand' + k]] = rest[B['hand' + k + '2']] = rest[B['wrist' + k]] = handRest(m(S.wr, s), dn(s), s); rest[B['thigh' + k]] = M.aim(m(S.hip, s), V.sub(m(S.kn, s), m(S.hip, s)), [0, 0, 1]); rest[B['shin' + k]] = M.aim(m(S.kn, s), V.sub(m(S.an, s), m(S.kn, s)), [0, 0, 1]); rest[B['foot' + k]] = M.at(m(S.an, s)); }
  rest[B.prop] = M.id(); rest[B.load] = M.id(); rest[B.shield] = M.id(); rest[B.capeA] = M.at([0, 1.40, -.11]); rest[B.capeB] = M.at([0, .95, -.16]);
  /* 몸통 단면(옷 두께 th) */
  const belly = (bd > 0 ? bd * .022 : bd * .006) + old * .012, wide = 1 + bd * .05;
  S.trunk = y => { const q = T(y), sx = mix(1, sh, ss(1.1, 1.3, y) * (1 - ss(1.42, 1.5, y))), g = Math.exp(-((y - 1.06) ** 2) / .012); return [q[0] * sx * wide + g * belly * .7, q[1] * wide + g * belly, q[2] + g * belly * .6]; };
  S.headScale = clamp(Math.pow(d.height, -.55), .93, 1.06) * .0103; S.headPos = [0, 1.605, .012]; S.rest = rest; S.inv = rest.map(M.inv); S.d = d; return S;
}
/* 손 좌표: +y 손가락, +z 손바닥, +x 엄지(오른손 기준, 왼손은 x 거울). 선 자세에서 손바닥은 몸 쪽, 엄지는 앞 */
function handRest(p, dir, s) { const y = dir, palm0 = [-s, 0, 0], z = V.norm(V.mad(palm0, y, -V.dot(palm0, y))), x = V.cross(y, z); return { x, y, z, p }; }
/* 손목 둘레의 몫: s 손목에서 손가락 쪽으로 잰 cm. 맨팔과 손이 같은 값을 써서 이음매가 없다 */
export const wristW = s => ss(-9, 1, s);
/* 자동 몫: 놓인 자리만 보고 뼈 몫을 정한다. o.only 'arm'|'leg'|'trunk' */
export function weights(S, p, kind) {
  const s = p[0] >= 0 ? 1 : -1, x = Math.abs(p[0]), y = p[1], k = s > 0 ? 'L' : 'R', out = [], put = (b, w) => { if (w > .004) out.push([b, w]); };
  let arm = 0, t = 0; if (kind !== 'leg' && kind !== 'trunk' && kind !== 'low') { const c = Math.sqrt(1 - ARM * ARM), dx = x - S.sh[0], dy = y - S.sh[1]; t = dx * ARM - dy * c; const off = dx * c + dy * ARM; /* 겨드랑이 */ arm = kind === 'arm' ? ss(-.05, .06, t) : ss(-.045, .065, t + clamp(off, -.05, .05) * .55) * ss(1.02, 1.10, y + t * 1.2) * (x > S.sh[0] - .05 ? 1 : ss(S.sh[0] - .11, S.sh[0] - .05, x)) * ss(-.135, -.085, off); }
  const trunk = (y, w) => { const a = ss(.97, 1.07, y), b = ss(1.10, 1.22, y), n = ss(1.42, 1.49, y), h = ss(1.49, 1.57, y); put(B.hips, w * (1 - a)); put(B.spine, w * a * (1 - b)); put(B.chest, w * b * (1 - n)); put(B.neck, w * n * (1 - h)); put(B.head, w * n * h); };
  if (arm > 0) { const e = ss(S.la - .045, S.la + .045, t); put(B['uarm' + k], arm * (1 - e)); const h = kind === 'skin' ? wristW((t - S.la - S.lf) * 100) : 0; put(B['farm' + k], arm * e * (1 - h)); put(B['wrist' + k], arm * e * h); }
  if (arm < 1) { const w = 1 - arm, leg = kind === 'trunk' ? 0 : ss(.97, .83, y + (kind === 'leg' ? 0 : ss(.03, 0, x) * .02)); if (leg > 0) { const side = kind === 'leg' ? 1 : ss(-.04, .04, x * 1), kn = ss(S.kn[1] + .055, S.kn[1] - .055, y), an = ss(S.an[1] + .05, S.an[1] - .015, y), L = w * leg; const q = mix(.5, 1, ss(0, .05, x)); put(B['thigh' + k], L * (1 - kn) * q); if (q < 1) put(B['thigh' + (k === 'L' ? 'R' : 'L')], L * (1 - kn) * (1 - q)); put(B['shin' + k], L * kn * (1 - an)); put(B['foot' + k], L * kn * an); if (leg < 1) trunk(y, w * (1 - leg)); } else trunk(y, w); }
  out.sort((a, b) => b[1] - a[1]); if (out.length > 4) out.length = 4; let q = 0; out.forEach(e => q += e[1]); out.forEach(e => e[1] /= q); return out;
}
export const W = b => [[b, 1]];
