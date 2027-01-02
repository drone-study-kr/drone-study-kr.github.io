// 대기와 시그니처 동작. 각도는 도(°), 거리는 m, 묶은 자세에서 더하는 값이다.
const S = Math.sin, ease = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// 구간 함수: a→b 에서 0→1, c→d 에서 1→0
const win = (k, a, b, c, d) => k <= a || k >= d ? 0 : k < b ? ease((k - a) / (b - a)) : k <= c ? 1 : 1 - ease((k - c) / (d - c));
const key = (k, ks) => { if (k <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (k < ks[i][0]) { const u = ease((k - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])), p = ks[i - 1][1], q = ks[i][1]; return Array.isArray(p) ? p.map((v, j) => v + (q[j] - v) * u) : p + (q - p) * u; } return ks[ks.length - 1][1]; };
// 숨, 무게 이동, 시선. 사람마다 빠르기(hz), 깊이(br), 흔들림(sw), 두리번거림(lk)이 다르다
const idle = (t, { hz = 1.35, br = 1, sw = 1, lk = 1, nod = 1 } = {}) => { const q = S(t * hz) * br, s = S(t * hz * .35) * sw; return { hip: [s * .007, q * .0022 - .002, 0], hips: [0, s * .4, s * .25], spine: [q * .45, s * .6, -s * .35], chest: [-q * 1.0, s * .7, s * .4], neck: [q * .3, -s * .4, 0], head: [S(t * .61) * .9 * nod - q * .2, S(t * .33) * 2.6 * lk + S(t * .173 + 1) * 1.6 * lk, S(t * .41) * .7], gaze: [S(t * .47) * .25 * lk, S(t * .31) * .12] }; };
const add = (o, k, r, w = 1) => { const b = o[k] || (o[k] = [0, 0, 0]); for (let i = 0; i < 3; i++) b[i] += r[i] * w; return o; };
// 작품이 registerMoves({ 인물: { dur, pose(t, k, hero) } }) 로 채운다
export const MOVES = {
  default: { dur: 4, pose: t => idle(t) },
};
export { S, ease, cl, win, key, idle, add };
export const registerMoves = o => Object.assign(MOVES, o);
