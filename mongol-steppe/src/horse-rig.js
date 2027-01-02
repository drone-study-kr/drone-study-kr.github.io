/* 몽골 말 · 뼈대 22개와 질주 걸음. three.js 를 모른다(굽기 도구, 검사, 화면이 같은 식을 쓴다). 단위 m, 앞 +z, 왼쪽 +x, 위 +y
   걸음  위상 ph 0~1 = 한 보폭. 발굽 넷이 차례로 닿는다(뒤-뒤-앞-앞, 이어서 네 발이 모두 뜨는 순간). 디딘 발굽은 나아간 거리만큼 뒤로 가므로 땅에서 미끄러지지 않는다
   발굽  닿는 자리는 바깥에서 정한다(feet). 기울인 발굽은 앞 끝이나 뒤 끝 한 점을 축으로 돌아, 가장 낮은 점이 늘 땅 높이에 있다 */
import { V, M, clamp, sat, mix, ss, TAU } from '../../assets/characters-aaa/src/math.js';
export const HB = { body: 0, rump: 1, neck: 2, neck2: 3, head: 4, tail0: 5, tail1: 6, tail2: 7, FL0: 8, FL1: 9, FL2: 10, FR0: 11, FR1: 12, FR2: 13, HL0: 14, HL1: 15, HL2: 16, HL3: 17, HR0: 18, HR1: 19, HR2: 20, HR3: 21 };
export const HBONES = 22;
/* 관절 자리(왼쪽 기준) */
export const J = { body: [0, 1.08, -.02], rump: [0, 1.14, -.24], neck: [0, 1.17, .36], neck2: [0, 1.37, .58], head: [0, 1.57, .78], tail0: [0, 1.25, -.66], tail1: [0, 1.10, -.80], tail2: [0, .82, -.86],
  F: [[.105, 1.15, .27], [.125, .475, .375], [.125, .150, .365], [.125, 0, .415]], H: [[.105, 1.10, -.41], [.150, .855, -.30], [.130, .515, -.580], [.130, .150, -.550], [.130, 0, -.500]] };
export const TOE = .062, HEEL = .052;                        /* 발굽 가운데에서 앞 끝, 뒤 끝까지 */
export const LEGS = ['HL', 'HR', 'FL', 'FR'];
export const GAIT = { stride: 3.85, duty: .190, ph: [0, .115, .420, .545] };   /* 보폭(m), 디디는 비율, 네 발이 닿는 때 */
const mir = (p, s) => [p[0] * s, p[1], p[2]], len = (a, b) => V.len(V.sub(a, b));
const LF = [len(J.F[0], J.F[1]), len(J.F[1], J.F[2])], LH = [len(J.H[0], J.H[1]), len(J.H[1], J.H[2]), len(J.H[2], J.H[3])];
/* 선 자세의 뼈 좌표계 */
const fwd = [0, 0, 1], seg = (a, b) => M.aim(a, V.sub(b, a), fwd);
export const REST = []; for (const k of ['body', 'rump', 'neck', 'neck2', 'head', 'tail0', 'tail1', 'tail2']) REST[HB[k]] = M.at(J[k]);
for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const F = J.F.map(p => mir(p, s)), H = J.H.map(p => mir(p, s)); REST[HB['F' + k + 0]] = seg(F[0], F[1]); REST[HB['F' + k + 1]] = seg(F[1], F[2]); REST[HB['F' + k + 2]] = M.at(F[2]); REST[HB['H' + k + 0]] = seg(H[0], H[1]); REST[HB['H' + k + 1]] = seg(H[1], H[2]); REST[HB['H' + k + 2]] = seg(H[2], H[3]); REST[HB['H' + k + 3]] = M.at(H[3]); }
const INV = REST.map(M.inv);
/* 발 하나의 한 바퀴. q 0~1(0 = 닿는 순간), travel = 디딘 동안 뒤로 가는 거리. → {z 앞뒤, y 들린 높이, a 기울기(+ 면 앞 끝이 아래), down 디뎠는가} */
export function footCycle(front, q, travel, o) {
  const D = o.duty, h = travel / 2; if (q < D) { const u = q / D; return { z: h - travel * u, y: 0, a: -.10 * (1 - ss(0, .16, u)) + .62 * ss(.66, 1, u), down: true, u }; }
  const u = (q - D) / (1 - D), lift = (front ? .40 : .31) * o.lift, e = u * u * (3 - 2 * u), over = h + .10 * Math.sin(Math.PI * ss(.45, 1, u)); /* 앞으로 뻗었다가 조금 당겨 닿는다 */
  const y = lift * Math.pow(Math.sin(Math.PI * Math.pow(u, front ? .72 : .80)), 1.25), a = mix(.62, -.10, ss(.45, 1, u)) + (front ? 1.15 : .80) * Math.sin(Math.PI * Math.min(1, u * 1.35)) * (1 - ss(.55, .9, u)) + .0; return { z: mix(-h, over, e), y, a, down: false, u };
}
/* 발굽 좌표계: 바닥 가운데가 평평할 때 (x, y, z) 에 놓이는 발굽을 a 만큼 기울인다. slope 는 땅의 앞뒤 기울기, roll 은 옆 기울기 */
export function hoofFrame(x, y, z, a, slope, roll) { const R = M.euler(a + (slope || 0), 0, roll || 0), g = M.euler(slope || 0, 0, roll || 0), pv = [0, 0, a > 0 ? TOE : -HEEL]; R.p = V.add([x, y, z], V.sub(M.dir(g, pv), M.dir(R, pv))); return R; }
/* 두 마디 풀기 */
function ik(a, c, l1, l2, pole) { let d = V.sub(c, a), D = V.len(d) || 1e-5; const e = V.mul(d, 1 / D), mx = (l1 + l2) * .9992, mn = Math.abs(l1 - l2) + .01, T = clamp(D, mn, mx), x = (l1 * l1 - l2 * l2 + T * T) / (2 * T), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = V.norm(V.mad(pole, e, -V.dot(pole, e))); return { mid: V.add(V.mad(a, e, x), V.mul(p, h)), end: V.mad(a, e, T), miss: Math.max(0, D - mx), pole: p }; }
const write = (o, k, m) => { const q = M.mul(m, INV[k]), e = k * 16; o[e] = q.x[0]; o[e + 1] = q.x[1]; o[e + 2] = q.x[2]; o[e + 3] = 0; o[e + 4] = q.y[0]; o[e + 5] = q.y[1]; o[e + 6] = q.y[2]; o[e + 7] = 0; o[e + 8] = q.z[0]; o[e + 9] = q.z[1]; o[e + 10] = q.z[2]; o[e + 11] = 0; o[e + 12] = q.p[0]; o[e + 13] = q.p[1]; o[e + 14] = q.p[2]; o[e + 15] = 1; };
export const habit = r => ({ lead: r.b(.5) ? 1 : -1, bob: r.f(.8, 1.2), neck: r.s(.10), lift: r.f(.88, 1.14), duty: GAIT.duty * r.f(.95, 1.05), toss: r.f(.6, 1.5), phase: r() });
export const PLAIN = { lead: 1, bob: 1, neck: 0, lift: 1, duty: GAIT.duty, toss: 1, phase: 0 };
/* 네 발의 위상: lead 가 -1 이면 좌우를 바꾼다 */
export const legPhase = (i, h) => GAIT.ph[h.lead > 0 ? i : i ^ 1];
/* 몸통 사슬. go 0(서 있음)~1(질주) · tilt 땅의 앞뒤 기울기 · bank 옆 기울기 · sink 몸을 더 낮춤 · rear 고삐를 당겨 윗몸을 드는 정도 */
export function trunk(ph, h, o) {
  const g = o.go === undefined ? 1 : o.go, c = p => Math.cos(TAU * (ph - p)), b = h.bob * g, pit = .088 * b * c(.60) - .10 * (o.rear || 0), rol = .030 * b * h.lead * c(.30), K = [];
  const body = M.euler(pit + (o.tilt || 0), 0, (o.bank || 0) + rol); /* 네 발이 뜬 순간(.87)에 가장 높고, 앞발이 몸무게를 받을 때(.45) 깊이 가라앉는다 */ body.p = [0, J.body[1] - .066 * g + .060 * b * c(.87) + .016 * b * Math.cos(TAU * 2 * (ph - .90)) - (o.sink || 0), J.body[2]]; K[HB.body] = body;
  const nx = (par, pk, k, x, y) => { const m = M.mul(par, M.euler(x, y || 0, 0)); m.p = M.pt(par, V.sub(J[k], J[pk])); return m; }, turn = o.turn || 0;
  const rump = K[HB.rump] = nx(body, 'body', 'rump', -.02 * g - .150 * b * c(.97), -turn * .3), nod = .150 * b * h.toss * c(.66);
  const neck = K[HB.neck] = nx(body, 'body', 'neck', (.30 + h.neck) * g + nod - .28 * (o.rear || 0), turn * .5), n2 = K[HB.neck2] = nx(neck, 'neck', 'neck2', .08 * g + nod * .5 + .12 * (o.rear || 0), turn * .4); K[HB.head] = nx(n2, 'neck2', 'head', -.26 * g - nod * 1.1 + .30 * (o.rear || 0), turn * .3);
  const sw = (o.sway || 0), t0 = K[HB.tail0] = nx(rump, 'rump', 'tail0', .95 * g - .22 * b * c(.10), sw * .25 + .07 * b * Math.sin(TAU * ph)), t1 = K[HB.tail1] = nx(t0, 'tail0', 'tail1', .22 * g - .30 * b * c(.24), sw * .35 + .10 * b * Math.sin(TAU * (ph - .15))); K[HB.tail2] = nx(t1, 'tail1', 'tail2', -.18 * g - .38 * b * c(.38), sw * .45 + .14 * b * Math.sin(TAU * (ph - .30))); return K;
}
/* 몸통 K 와 발굽 넷의 좌표계 F[HL,HR,FL,FR] → 뼈 행렬(뿌리 기준). info.miss = 다리가 닿지 못한 거리 */
export function solveHorse(K, F, out, info) {
  for (let k = 0; k < 8; k++) write(out, k, K[k]); if (info) info.miss = 0;
  LEGS.forEach((n, i) => { const s = n[1] === 'L' ? 1 : -1, f = F[i], front = n[0] === 'F', R = (front ? J.F : J.H).map(p => mir(p, s)), par = K[front ? HB.body : HB.rump], pj = J[front ? 'body' : 'rump'], e = R.length - 1, ft = M.pt(f, V.sub(R[e - 1], R[e])); let root = M.pt(par, V.sub(R[0], pj)), m = 0;
    if (front) { root = V.add(root, [0, 0, clamp((ft[2] - root[2] - .09) * .24, -.085, .085)]); /* 어깨뼈가 앞뒤로 미끄러진다 */ const q = ik(root, ft, LF[0], LF[1], [0, .05, 1]); m = q.miss; write(out, HB[n + 0], M.aim(root, V.sub(q.mid, root), fwd)); write(out, HB[n + 1], M.aim(q.mid, V.sub(q.end, q.mid), fwd)); }
    else { /* 뒷다리: 정강이(뒤꿈치~발목)의 기울기를 먼저 고르고, 닿지 않으면 엉덩이 쪽으로 세운다 */ const dz = ft[2] - root[2] + .14, lift = Math.max(0, ft[1] - .15), a0 = -.10 - .62 * dz - 1.5 * lift, up = V.norm(V.sub(root, ft)), lim = (LH[0] + LH[1]) * .997; let d = V.norm([0, Math.cos(a0), Math.sin(a0)]), hk = V.mad(ft, d, LH[2]); d = V.norm([up[0] * .5, d[1], d[2]]); hk = V.mad(ft, d, LH[2]); if (len(root, hk) > lim) { let lo = 0, hi = 1; for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; hk = V.mad(ft, V.norm(V.lerp(d, up, t)), LH[2]); len(root, hk) > lim ? lo = t : hi = t; } hk = V.mad(ft, V.norm(V.lerp(d, up, hi)), LH[2]); }
      const q = ik(root, hk, LH[0], LH[1], [s * .18, 0, 1]); m = q.miss; write(out, HB[n + 0], M.aim(root, V.sub(q.mid, root), fwd)); write(out, HB[n + 1], M.aim(q.mid, V.sub(q.end, q.mid), fwd)); write(out, HB[n + 2], M.aim(q.end, V.sub(ft, q.end), fwd)); }
    const g = { x: f.x, y: f.y, z: f.z, p: ft }; write(out, HB[n + e - 1 | 0] === undefined ? HB[n + (front ? 2 : 3)] : HB[n + (front ? 2 : 3)], g); if (info && m > info.miss) { info.miss = m; info.leg = n; } });
  return out;
}
/* 평평한 땅에서의 질주 한 장면(원경 굽기와 검사용) */
export function gallop(ph, h, o, out, info) { o = o || {}; const g = o.go === undefined ? 1 : o.go, K = trunk(ph, h, o), T = GAIT.stride * h.duty * g, F = LEGS.map((n, i) => { const s = n[1] === 'L' ? 1 : -1, fr = n[0] === 'F', r = (fr ? J.F[3] : J.H[4]); let q = ph - legPhase(i, h); q -= Math.floor(q); const c = footCycle(fr, q, T, h); return hoofFrame(r[0] * s * (1 - .22 * g), c.y * g, r[2] + c.z + (fr ? .03 : .05) * g, c.a * g); }); solveHorse(K, F, out, info); return K; }
/* 안장: 기수가 앉는 자리(몸통 뼈 기준) */
export const SEAT = [0, 1.385, -.03], STIRRUP = [.345, .79, .13];
