/* 장면들이 함께 쓰는 손: 배 띄우기, 병사 세우기, 불빛 */
import { Matrix4, Vector3, Quaternion, Euler } from 'three/webgpu';
import { attitude } from '../rigs.js';
import { lerp, ss, clamp } from '../util.js';
const Q = new Quaternion(), P = new Vector3(), S = new Vector3(), E = new Euler();
export const mx = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(s));
/* 물 위의 배: 파도를 타고, 뱃전 거품과 항적을 남긴다 */
export function float_(C, g, i, x, z, yaw, t, o = {}) { const m = g.userData.model.meta, L = (o.L || m.L) * (o.s || 1), B = (o.B || m.B) * (o.s || 1), p = C.sea.pose(x, z, yaw, L * .9, B, t + 40); g.position.set(x, p.y * (o.h == null ? .9 : o.h) + (o.y || 0), z); attitude(g, yaw, p.pitch * (o.pt || 1) + (o.trim || 0), p.roll * (o.rl == null ? 1 : o.rl) + (o.list || 0) + Math.sin(t * .8 + i) * (o.sway || .012)); if (i >= 0) C.sea.hull(i, x, z, yaw, L, B, o.speed || 0, o.decay || .22); return p; }
export function glow(C, p, I, col) { C.U.fire.value.set(...p, I); C.fire.position.set(...p); C.fire.intensity = I * (C.D.look.fireL || 900); if (col) { C.U.fireC.value.set(...col); C.fire.color.setRGB(...col); } }
export function flash(C, p, I, cam) { if (I <= C.U.fl.value) return; C.U.fl.value = I; C.U.fd.value.set(p[0] - cam[0], Math.max(8, p[1] - cam[1]), p[2] - cam[2]); C.fl.position.set(...p); C.fl.intensity = I * (C.D.look.flashL || 1400); }
/* 카메라 장면 나누기: [[시작, 끝, [위치, 보는 곳, fov, 기울기], [위치, 보는 곳, fov, 기울기]]] */
export function shots(L, shake) { return t => { let s = L[L.length - 1]; for (const q of L) if (t < q[1]) { s = q; break; } const k = clamp((t - s[0]) / (s[1] - s[0])), u = .6 * k + .4 * k * k * (3 - 2 * k), a = s[2], b = s[3], m = (x, y) => x.map((v, i) => lerp(v, y[i], u)), w = shake ? shake(t) : 0, h = [Math.sin(t * 1.1) * .03 + Math.sin(t * 31) * .05 * w, Math.sin(t * .83 + 1) * .03 + Math.sin(t * 37 + 2) * .06 * w, Math.sin(t * 29) * .03 * w], p = m(a[0], b[0]); return { p: [p[0] + h[0], p[1] + h[1], p[2] + h[2]], at: m(a[1], b[1]).map((v, i) => v + h[i] * 1.5), fov: lerp(a[2], b[2], u), roll: lerp(a[3] || 0, b[3] || 0, u) + Math.sin(t * .7) * .003 }; }; }
