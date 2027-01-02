/* characters-glb · 절차적 동작 8종. GLB 가 없거나 GLB 에 그 동작이 없을 때 쓴다
   발은 디딘 동안 일정한 빠르기로 뒤로 간다 → 그 빠르기로 나아가면 땅에서 미끄러지지 않는다
   각(라디안): [앞으로 숙임, 왼쪽으로 돎, 오른쪽으로 기욺]. 자리 m. b = 손에 쥔 것이 가리키는 쪽 */
import { REST, PARENT, JOINTS, basisQuat } from './rig.js';

export const SLOTS = ['idle', 'walk', 'run', 'disembark', 'spear_thrust', 'sword_slash', 'hit_recoil', 'cavalry_gallop_slash'];
export const LOOPS = { idle: true, walk: true, run: true, cavalry_gallop_slash: true };
/* 쥔 것은 엄지 쪽(+Z)에서 손가락 쪽으로 이만큼 눕는다 */
export const GRIP = .5;
export const SEAT = .62;              /* 말 탄 자세에서 골반과 등자 사이(m, 기준 사람) */
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, mix = (a, b, k) => a + (b - a) * k, sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = sat((v - a) / (b - a)); return v * v * (3 - 2 * v); };

const stand = () => ({
  hp: [0, .935, 0], hr: [0, 0, 0], sp: [.02, 0, 0], ch: [.03, 0, 0], nk: [.02, 0, 0], hd: [-.04, 0, 0],
  fL: [.115, .085, .05], fLr: [0, .16, 0], kL: [.15, 0, 1], fR: [-.115, .085, -.05], fRr: [0, -.18, 0], kR: [-.15, 0, 1],
  hL: [.285, .935, .05], eL: [.35, .1, -1], bL: [0, 0, 0], hR: [-.30, 1.03, .17], eR: [-.45, -.1, -1], bR: [-.04, 1, .06]
});
const lerpPose = (a, b, k) => { const o = {}; for (const n in a) o[n] = a[n].map((v, i) => mix(v, b[n][i], k)); return o; };
/* 몇 개의 자세를 시각마다 적고 사이를 넘치지 않는 3차 곡선으로 잇는다 */
function keys(list) {
  const P = []; let was = stand(); for (const [t, d] of list) { was = Object.assign({}, was, d); P.push([t, was]); }
  const slope = (i, n, c) => { if (!i || i === P.length - 1) return 0; const d0 = (P[i][1][n][c] - P[i - 1][1][n][c]) / (P[i][0] - P[i - 1][0]), d1 = (P[i + 1][1][n][c] - P[i][1][n][c]) / (P[i + 1][0] - P[i][0]); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); };
  return (u) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < u) i++; const A = P[i], B = P[i + 1], h = B[0] - A[0], k = sat((u - A[0]) / h), k2 = k * k, k3 = k2 * k, o = {};
    for (const n in A[1]) o[n] = A[1][n].map((a, c) => (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * slope(i, n, c) + (3 * k2 - 2 * k3) * B[1][n][c] + (k3 - k2) * h * slope(i + 1, n, c)); return o; };
}

/* 걸음. S 한 바퀴에 나아가는 거리, duty 디딘 몫, front 앞으로 내딛는 몫 */
function foot(u, g) {
  const L = g.S * g.duty, z0 = L * g.front, z1 = z0 - L, heel = -.045, ball = .125, ank = .085; let pitch, px, y = 0, pz;
  if (u < g.duty) { const v = u / g.duty, z = mix(z0, z1, v); pitch = -g.strike * (1 - ss(0, .16, v)) + g.push * ss(.55, 1, v); pz = pitch < 0 ? heel : ball; px = z; }
  else { const v = (u - g.duty) / (1 - g.duty), L1 = g.S * (1 - g.duty), m = -L1, e = v * v * (3 - 2 * v), h = v * (1 - v) * (1 - v), h1 = v * v * (v - 1); px = z1 + (z0 - z1) * e + m * h + m * h1; y = g.lift * Math.pow(sin(Math.PI * Math.pow(v, .8)), 1.2); pitch = mix(g.push + g.curl * sin(Math.PI * sat(v * 1.4)), -g.strike, ss(.2, .92, v)); pz = mix(ball, heel, ss(.1, .7, v)); }
  /* 앞꿈치나 뒤꿈치 한 점이 땅에 붙은 채로 발목이 돈다 */
  return { z: px + pz * (1 - cos(pitch)) + ank * sin(pitch), y: y + ank * cos(pitch) + pz * sin(pitch), pitch };
}
function gait(u, g) {
  const p = stand(), a = foot(u % 1, g), b = foot((u + .5) % 1, g), c = cos(TAU * (u - .02)), m = cos(TAU * (u - g.duty / 2)), b2 = cos(2 * TAU * (u - g.duty / 2));
  p.fL = [g.width, a.y, a.z]; p.fLr = [a.pitch, .08, 0]; p.fR = [-g.width, b.y, b.z]; p.fRr = [b.pitch, -.08, 0];
  p.hp = [g.sway * m, .95 - g.sink + g.bob * (g.run ? -b2 : b2), 0]; p.hr = [g.lean * .3, -g.twist * c, -g.roll * m]; p.sp = [g.lean * .4, g.twist * c, g.roll * m]; p.ch = [g.lean * .3, g.twist * 1.1 * c, 0]; p.nk = [-g.lean * .3, -g.twist * .5 * c, 0]; p.hd = [-g.lean * .6, -g.twist * .6 * c, 0];
  p.hL = [.275 - .02 * g.run, mix(.945, 1.10, g.run) - g.arm * .12 * c * g.run, .05 + .10 * g.run - g.arm * c]; p.eL = [.35, -.1, -1];
  p.hR = g.run ? [-.30, 1.05, .10 + .09 * c] : [-.305, 1.06, .19 + .03 * c]; p.bR = g.run ? [.06, .28, .96] : [-.03, .96, .26]; return p;
}
const WALK = { S: 1.25, duty: .6, front: .41, strike: .24, push: .62, curl: .12, lift: .068, width: .085, sway: .022, sink: .052, bob: .014, lean: .07, twist: .09, roll: .045, arm: .20, run: 0 };
const RUN = { S: 2.5, duty: .33, front: .40, strike: .10, push: .85, curl: .75, lift: .19, width: .07, sway: .012, sink: .085, bob: .034, lean: .30, twist: .17, roll: .05, arm: .24, run: 1 };

/* 말 탄 사람. 발은 등자에, 왼손은 고삐에 */
const ride = () => Object.assign(stand(), { hp: [0, .935, 0], hr: [.06, 0, 0], fL: [.335, .935 - SEAT, .12], fLr: [-.12, .25, 0], kL: [.85, 0, 1], fR: [-.335, .935 - SEAT, .12], fRr: [-.12, -.25, 0], kR: [-.85, 0, 1], hL: [.07, 1.14, .36], eL: [.9, -.35, -.4], bL: [-.5, .3, .8] });
const SABRE = keys([
  [0, { ...ride(), sp: [.10, 0, 0], ch: [.10, .05, 0], hR: [-.34, 1.56, .22], eR: [-1, -.35, -.3], bR: [-.12, .93, .34] }],
  [.34, { ch: [.06, .0, 0], hR: [-.33, 1.60, .20], bR: [-.10, .93, .34] }],
  [.50, { sp: [-.02, -.16, 0], ch: [-.04, -.34, -.04], hd: [-.02, .30, 0], hR: [-.30, 1.84, -.10], eR: [-1, .2, -.1], bR: [-.10, .42, -.90] }],
  [.60, { sp: [.18, .02, .08], ch: [.16, .10, .12], hd: [-.08, 0, 0], hR: [-.46, 1.44, .40], eR: [-1, -.2, -.5], bR: [-.30, .18, .94] }],
  [.70, { sp: [.20, .10, .12], ch: [.16, .22, .14], hR: [-.52, 1.06, .06], eR: [-1, .1, -.5], bR: [-.42, -.62, -.66] }],
  [.80, { sp: [.14, .0, .06], ch: [.12, .06, .06], hR: [-.50, 1.20, -.02], bR: [-.60, .30, -.74] }],
  [1, { sp: [.10, 0, 0], ch: [.10, .05, 0], hd: [-.04, 0, 0], hR: [-.34, 1.56, .22], eR: [-1, -.35, -.3], bR: [-.12, .93, .34] }]]);

const GUARD = { hp: [0, .865, -.02], hr: [.05, -.55, 0], sp: [.06, .06, 0], ch: [.05, .10, 0], hd: [-.02, .38, 0], fL: [.10, .085, .26], fLr: [0, .05, 0], kL: [.1, 0, 1], fR: [-.15, .085, -.30], fRr: [0, -.75, 0], kR: [-.7, 0, 1] };
const SPEAR = keys([
  [0, { ...GUARD, wR: [-.20, 1.10, -.10], wL: [.07, 1.17, .38], eR: [-.9, .1, -1], eL: [.5, -1, 0], bR: [.04, .06, 1] }],
  [.24, { hp: [0, .845, -.10], ch: [.03, -.06, 0], wR: [-.22, 1.13, -.24], wL: [.06, 1.18, .25] }],
  [.42, { hp: [0, .79, .23], hr: [.16, -.26, 0], sp: [.14, .10, 0], ch: [.10, .22, 0], hd: [-.14, .08, 0], fL: [.10, .085, .62], fR: [-.15, .135, -.32], fRr: [.45, -.5, 0], wR: [-.10, 1.20, .50], wL: [.02, 1.24, .74], bR: [.02, .03, 1] }],
  [.56, { wR: [-.10, 1.20, .48], wL: [.02, 1.24, .72] }],
  [1, { ...GUARD, wR: [-.20, 1.10, -.10], wL: [.07, 1.17, .38], bR: [.04, .06, 1] }]]);
const SLASH = keys([
  [0, { hp: [0, .88, 0], hr: [.04, -.25, 0], ch: [.05, -.05, 0], hd: [-.03, .22, 0], fL: [.11, .085, .20], fR: [-.14, .085, -.24], fRr: [0, -.55, 0], kR: [-.5, 0, 1], hR: [-.27, 1.20, .30], eR: [-.8, -.6, -.5], bR: [.06, .84, .54], hL: [.24, 1.14, .26], eL: [.8, -.6, -.5] }],
  [.28, { hp: [-.02, .87, -.07], hr: [.0, -.50, 0], sp: [-.03, -.16, 0], ch: [-.05, -.32, -.05], hd: [-.02, .62, 0], hR: [-.30, 1.80, -.02], eR: [-1, .15, -.2], bR: [-.05, .45, -.90], hL: [.20, 1.30, .36] }],
  [.46, { hp: [.02, .81, .18], hr: [.14, .06, 0], sp: [.16, .12, 0], ch: [.14, .30, 0], hd: [-.10, -.10, 0], fL: [.11, .085, .46], fR: [-.14, .115, -.26], fRr: [.3, -.4, 0], hR: [-.05, 1.38, .52], eR: [-1, -.5, .1], bR: [.18, .25, .95], hL: [.33, 1.12, .0] }],
  [.60, { hp: [.03, .80, .20], hr: [.14, .20, 0], sp: [.18, .20, 0], ch: [.16, .42, 0], hd: [-.10, -.30, 0], hR: [.20, 1.05, .36], eR: [-.9, .2, .5], bR: [.84, -.42, .34], hL: [.36, 1.05, -.10] }],
  [.74, { hR: [.18, 1.06, .34], bR: [.86, -.36, .30] }],
  [1, { hp: [0, .88, 0], hr: [.04, -.25, 0], sp: [.02, 0, 0], ch: [.05, -.05, 0], hd: [-.03, .22, 0], fL: [.11, .085, .20], fR: [-.14, .085, -.24], fRr: [0, -.55, 0], hR: [-.27, 1.20, .30], eR: [-.8, -.6, -.5], bR: [.06, .84, .54], hL: [.24, 1.14, .26] }]]);
const HIT = keys([
  [0, {}],
  [.13, { hp: [.02, .90, -.10], hr: [-.16, .22, .05], sp: [-.16, .12, .04], ch: [-.24, .22, .08], nk: [.16, 0, 0], hd: [.26, -.1, 0], hL: [.50, 1.28, .22], eL: [.6, -.6, -.6], hR: [-.52, 1.26, .24], eR: [-.8, -.5, -.5], bR: [-.45, .82, .34] }],
  [.32, { hp: [.0, .84, -.24], hr: [-.05, .24, .03], sp: [.08, .08, 0], ch: [.12, .14, .04], nk: [.12, 0, 0], hd: [.20, 0, 0], fR: [-.17, .085, -.52], fRr: [.10, -.5, 0], kR: [-.5, 0, 1], fL: [.13, .085, .05], hL: [.34, 1.10, .28], hR: [-.38, 1.08, .26], bR: [-.20, .92, .34] }],
  [.55, { hp: [0, .845, -.20], hr: [.08, .10, 0], sp: [.16, .04, 0], ch: [.16, .06, 0], hd: [.02, 0, 0] }],
  [1, stand()]]);
const LAND = keys([
  [0, { hp: [0, .92, 0], sp: [.05, 0, 0] }],
  [.16, { hp: [0, .74, .02], hr: [.25, 0, 0], sp: [.20, 0, 0], ch: [.14, 0, 0], hd: [-.28, 0, 0], hL: [.36, 1.02, -.20], hR: [-.36, 1.05, -.04], bR: [-.08, .80, .60] }],
  [.27, { hp: [0, .99, .08], hr: [.20, 0, 0], fL: [.12, .20, .10], fLr: [.55, .1, 0], fR: [-.12, .17, -.08], fRr: [.75, -.1, 0] }],
  [.37, { hp: [0, 1.14, .06], hr: [.10, 0, 0], sp: [.10, 0, 0], fL: [.13, .46, .26], fLr: [.1, .1, 0], fR: [-.13, .36, .08], fRr: [.35, -.1, 0], hL: [.52, 1.34, .16], eL: [.5, -.8, -.5], hR: [-.46, 1.28, .22], bR: [-.10, .86, .50] }],
  [.49, { hp: [0, .93, -.02], fL: [.15, .09, .24], fLr: [-.05, .15, 0], fR: [-.15, .09, -.04], fRr: [.10, -.2, 0] }],
  [.58, { hp: [0, .60, -.02], hr: [.50, 0, 0], sp: [.28, 0, 0], ch: [.18, 0, 0], nk: [-.15, 0, 0], hd: [-.45, 0, 0], fL: [.15, .085, .24], fLr: [0, .15, 0], kL: [.5, 0, 1], fR: [-.15, .125, -.06], fRr: [.42, -.2, 0], kR: [-.5, 0, 1], hL: [.38, 1.06, .30], hR: [-.36, 1.02, .26], bR: [-.02, .72, .70] }],
  [.66, { hp: [0, .61, .0] }],
  [.84, { hp: [0, .86, .03], hr: [.22, 0, 0], sp: [.14, 0, 0], ch: [.10, 0, 0], hd: [-.22, 0, 0], hL: [.30, 1.0, .12], eL: [.35, 0, -1], hR: [-.31, 1.06, .20], bR: [-.03, .94, .34] }],
  [1, { ...stand(), fL: [.15, .085, .24], fR: [-.15, .085, -.06], hp: [0, .925, .06] }]]);

/* 안장에 앉아 기다리는 상체. 8칸에는 들지 않고, 기마 중 동작 사이를 잇는다 */
const SIT = { dur: 4, mounted: true, at(u) { const p = ride(), a = sin(TAU * u), b = sin(2 * TAU * u); p.sp = [.05 + .012 * b, .03 * a, 0]; p.ch = [.05 - .014 * b, .03 * a, 0]; p.hd = [-.06, .16 * sin(TAU * u + 1), 0]; p.hR = [-.33, 1.16 + .006 * b, .24]; p.eR = [-.7, -.5, -.6]; p.bR = [-.08, .90, .42]; return p; } };
const MOVES = {
  idle: { dur: 4, at(u) { const p = stand(), a = sin(TAU * u), b = sin(2 * TAU * u + .6); p.hp = [.018 * a, .932 - .005 * Math.abs(a), 0]; p.hr = [0, .04 * a, .03 * a]; p.sp = [.03, 0, -.03 * a]; p.ch = [.03 - .018 * b, 0, -.01 * a]; p.hd = [-.04 + .01 * b, .14 * sin(TAU * u + 1), 0]; p.hL = [.285, .935 + .006 * b, .05]; return p; } },
  walk: { dur: 1.0, speed: 1.25, at: (u) => gait(u, WALK) },
  run: { dur: .66, speed: RUN.S / .66, at: (u) => gait(u, RUN) },
  disembark: { dur: 1.9, travel: 1.3, air: [.27, .49], at: LAND },
  spear_thrust: { dur: 1.25, at: SPEAR },
  sword_slash: { dur: 1.05, at: SLASH },
  hit_recoil: { dur: 1.0, at: HIT },
  cavalry_gallop_slash: { dur: 2.0, speed: 9, mounted: true, at: SABRE }
};

/* 자세 → 관절마다 세계 회전. 팔다리는 두 마디 IK */
export function makeMotions(T) {
  const V = (a) => new T.Vector3(a[0], a[1], a[2]), R = {}, X = V([1, 0, 0]), Y = V([0, 1, 0]), Z = V([0, 0, 1]), nY = V([0, -1, 0]), nZ = V([0, 0, -1]); JOINTS.forEach((k) => R[k] = V(REST[k]));
  const E = (a) => new T.Quaternion().setFromEuler(new T.Euler(a[0], a[1], a[2], 'YXZ')), len = (a, b) => R[a].distanceTo(R[b]);
  function limb(a, l1, l2, to, pole) { const d = to.clone().sub(a); let D = d.length(); const max = (l1 + l2) * .9985, over = D > max; if (over) D = max; d.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); const mid = a.clone().addScaledVector(d, x).addScaledVector(n, h); return { mid, end: a.clone().addScaledVector(d, D), n }; }
  function solve(p) {
    const q = {}, pos = {}; q.hips = E(p.hr); pos.hips = V(p.hp);
    const chain = (k, e) => { const up = PARENT[k]; q[k] = q[up].clone().multiply(E(e)); pos[k] = R[k].clone().sub(R[up]).applyQuaternion(q[up]).add(pos[up]); };
    chain('spine', p.sp); chain('chest', p.ch); chain('neck', p.nk); chain('head', p.hd);
    const inChest = (a) => V(a).sub(R.chest).applyQuaternion(q.chest).add(pos.chest);
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1, side = V([s, 0, 0]), u = 'uarm' + S, f = 'farm' + S, h = 'hand' + S, w = p['w' + S];
      pos[u] = R[u].clone().sub(R.chest).applyQuaternion(q.chest).add(pos.chest);
      const pole = V(p['e' + S]), k = limb(pos[u], len(u, f), len(f, h), w ? V(w) : inChest(p['h' + S]), w ? pole : pole.applyQuaternion(q.chest));
      q[u] = basisQuat(T, side, nZ, k.mid.clone().sub(pos[u]), k.n); const fd = k.end.clone().sub(k.mid).normalize(); q[f] = basisQuat(T, side, nZ, fd, k.n); pos[f] = k.mid; pos[h] = k.end;
      const b = V(p['b' + S]); if (b.lengthSq() > .01) { if (!w) b.applyQuaternion(q.chest); const g = Z.clone().multiplyScalar(cos(GRIP)).addScaledVector(side, sin(GRIP)), g1 = side.clone().addScaledVector(g, -side.dot(g)); q[h] = basisQuat(T, g, g1, b, fd); } else q[h] = q[f].clone();
      const t = 'thigh' + S, n = 'shin' + S, o = 'foot' + S; pos[t] = R[t].clone().sub(R.hips).applyQuaternion(q.hips).add(pos.hips);
      const g = limb(pos[t], len(t, n), len(n, o), V(p['f' + S]), V(p['k' + S])); q[t] = basisQuat(T, nY, Z, g.mid.clone().sub(pos[t]), g.n); q[n] = basisQuat(T, nY, Z, g.end.clone().sub(g.mid), g.n); q[o] = E(p['f' + S + 'r']); pos[n] = g.mid; pos[o] = g.end;
    }
    return { q, hips: pos.hips, pos };
  }
  const out = {}; for (const k of SLOTS) { const m = MOVES[k]; out[k] = { ...m, at: (u) => solve(m.at(u)) }; } out.ride = { ...SIT, at: (u) => solve(SIT.at(u)) }; return out;
}
