/* 장면들이 함께 쓰는 손: 배 띄우기, 병사 세우기, 불빛 */
import { Matrix4, Vector3, Quaternion, Euler } from 'three/webgpu';
import { attitude } from '../rigs.js';
import { lerp, clamp, hash, nudge } from '../util.js';
import { CALM } from '../sea.js';
const Q = new Quaternion(), P = new Vector3(), S = new Vector3(), E = new Euler();
export const mx = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(s));
/* 물 위의 배. 높이는 긴 너울의 평균을 따르고, 앞뒤 · 좌우 기울기는 배마다 다른 0.11~0.23Hz 의 느린 흔들림 둘을 더한 것뿐이다(짧은 파도에 맞춰 떨지 않는다).
   배 둘레의 물은 sea.js 가 같은 비율(CALM)로 잔잔하게 눌러 뱃전이 물에 잠기거나 뜨지 않는다 */
const DEG = Math.PI / 180; let SD = 0;
export function float_(C, g, i, x, z, yaw, t, o = {}) { const m = g.userData.model.meta, L = (o.L || m.L) * (o.s || 1), B = (o.B || m.B) * (o.s || 1), s = g.userData.sd || (g.userData.sd = ++SD), W = 2 * Math.PI, h = k => hash(s * 1.37, k), two = k => .68 * Math.sin(W * (.11 + .04 * h(k)) * t + W * h(k + 1)) + .32 * Math.sin(W * (.18 + .05 * h(k + 2)) * t + W * h(k + 3)), y = C.sea.swell(x, z, yaw, L, B, t + 40) * (i >= 0 ? CALM : .8) * (o.h == null ? 1 : o.h), k = o.still == null ? 1 : o.still; g.position.set(x, y * k + (o.y || 0), z);
  attitude(g, yaw, two(1) * 1.9 / (1 + L / 22) * DEG * (o.pt || 1) * k + (o.trim || 0), two(5) * 2.6 / (1 + L / 30) * DEG * (o.rl == null ? 1 : o.rl) * k + (o.list || 0)); if (i >= 0) C.sea.hull(i, x, z, yaw, L, B, o.speed || 0, o.decay || .22); }
/* 전차가 달리는 곧은 길. 궤도 두 줄이 닿는 땅을 평균하고 다시 1m 안팎으로 고르게 해 잔돌에 덜컹거리지 않는다 */
export function ride(H, x0, z0, yaw, a, b, hl = 2.5, hb = 1.2) { const D = .1, n = Math.ceil((b - a) / D) + 1, c = Math.cos(yaw), s = Math.sin(yaw), P3 = Array.from({ length: n }, (_, i) => { const q = a + i * D; let y = 0, p = 0, r = 0; for (let u = -4; u <= 4; u++) for (const v of [-1.15, -.85, .85, 1.15]) { const X = u / 4 * hl, Z = v * hb, h = H(x0 + c * (q + X) + s * Z, z0 - s * (q + X) + c * Z); y += h / 36; p += h * X; r += h * Z; } return [y, p / (36 * hl * hl * .4167), r / (36 * hb * hb * 1.0225)]; }), G = [0, 1, 2].map(k => P3.map((_, i) => { let v = 0, w = 0; for (let j = -24; j <= 24; j++) { const g = Math.exp(-j * j / 200); v += P3[Math.max(0, Math.min(n - 1, i + j))][k] * g; w += g; } return v / w; }));
  return q => { const u = Math.max(0, Math.min(n - 1.001, (q - a) / D)), i = Math.floor(u), h = u - i, e = k => G[k][i] * (1 - h) + G[k][i + 1] * h; return { x: x0 + c * q, y: e(0) + .03, z: z0 - s * q, yaw, pitch: Math.atan(e(1)) * .8, roll: -Math.atan(e(2)) * .7 }; }; }
export function glow(C, p, I, col) { C.U.fire.value.set(...p, I); C.fire.position.set(...p); C.fire.intensity = I * (C.D.look.fireL || 900); if (col) { C.U.fireC.value.set(...col); C.fire.color.setRGB(...col); } }
/* 섬광. 화면 전체가 번쩍이며 배와 전차의 그늘이 흔들려 보이지 않도록 세기를 낮춘다 */
export function flash(C, p, I, cam) { I *= .6; if (I <= C.U.fl.value) return; C.U.fl.value = I; C.U.fd.value.set(p[0] - cam[0], Math.max(8, p[1] - cam[1]), p[2] - cam[2]); C.fl.position.set(...p); C.fl.intensity = I * (C.D.look.flashL || 1400); }
/* 카메라 장면 나누기: [[시작, 끝, [위치, 보는 곳, fov, 기울기], [위치, 보는 곳, fov, 기울기]]]. kicks: [[시각, 세기]] 포격의 충격은 한 번 밀렸다 돌아오는 것으로만 보인다. 빠르게 되풀이하는 흔들림은 두지 않는다 */
export function shots(L, kicks = []) { return t => { let s = L[L.length - 1]; for (const q of L) if (t < q[1]) { s = q; break; } const k = clamp((t - s[0]) / (s[1] - s[0])), u = .6 * k + .4 * k * k * (3 - 2 * k), a = s[2], b = s[3], m = (x, y) => x.map((v, i) => lerp(v, y[i], u)), w = kicks.reduce((v, q) => v + q[1] * nudge(t, q[0]), 0), h = [Math.sin(t * 1.1) * .03, Math.sin(t * .83 + 1) * .03 + .03 * w, 0], p = m(a[0], b[0]); return { p: [p[0] + h[0], p[1] + h[1], p[2]], at: m(a[1], b[1]).map((v, i) => v + h[i] * 1.2), fov: lerp(a[2], b[2], u), roll: lerp(a[3] || 0, b[3] || 0, u) + Math.sin(t * .7) * .003 }; }; }
