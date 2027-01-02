/* 배가 물을 가르는 것: 선수의 흰 물보라와 떨어지는 물방울. 양과 높이는 빠르기의 제곱을 따른다(동압). 뱃머리가 물에 내려앉을 때 더 높다
   포말 · V자 항적 · 접촉 그늘은 water.js 가 그린다. 여기서는 물 위로 튀는 것만 맡는다 */
import { hash, clamp, ss } from './util.js';
import { WATER } from './particles.js';
const G = 9.81;
/* s: {id, x, z, yaw, L, B, v 빠르기 m/s, pitch 라디안(뱃머리가 들리면 +), y 수면} */
export function bow(C, P, D, t, s, W) {
  const k = clamp(s.v * s.v / 13, 0, 1.6); if (k < .02) return; const q = C.tier.fx, c = Math.cos(s.yaw), n = Math.sin(s.yaw), dip = clamp(1 - s.pitch * 9, .45, 1.7), hx = .47 * s.L, N = Math.round((7 + 12 * k) * q), big = clamp(s.L / 30, .6, 1.3);
  const at = (f, l) => [s.x + f * c + l * n, s.z - f * n + l * c];
  /* ① 뱃머리 양옆으로 벌어지는 물막 */
  for (const side of [-1, 1]) for (let i = 0; i < N; i++) { const T = .75 + .45 * hash(i, s.id + side), u0 = t / T + hash(i, 7 + s.id), cy = Math.floor(u0), u = u0 - cy, a = u * T, h = hash(i + cy * 31.7, s.id * 3 + side), h2 = hash(i * 5.1 + cy * 13.3, s.id + 2), out = (.55 + .9 * h) * s.v * .42, up = (1.5 + 2.3 * h2) * Math.sqrt(k) * dip * 1.35, y = s.y + .15 + up * a - G / 2 * a * a * .55, f = hx - s.v * a * .85 - h * 1.6, l = side * (s.B * .10 + out * a + h * .5), [x, z] = at(f, l); if (y < s.y - .2) continue;
    P.put(x + W[0] * a * .2, y, z + W[1] * a * .2, (.30 + .55 * h2) * big * (.7 + u * 1.3), ss(0, .12, u) * Math.pow(1 - u, .9) * .80 * Math.min(1, .5 + k), h * 9 + h2, WATER, 0, 1.05, 1.08, 1.10, 1.3); }
  /* ② 물방울 */
  const M = Math.round(44 * k * q); for (let i = 0; i < M; i++) { const T = .9, u0 = t / T + hash(i, 17 + s.id), cy = Math.floor(u0), a = (u0 - cy) * T, h = hash(i + cy * 7.7, s.id + 5), h2 = hash(i * 3.3 + cy * 19.1, s.id + 6), side = h2 > .5 ? 1 : -1, up = (1.6 + 3 * h) * Math.sqrt(k) * dip, y = s.y + .2 + up * a - G / 2 * a * a; if (y < s.y) continue; const o = (.5 + h2) * s.v * .5, [x, z] = at(hx - s.v * a * .6, side * (s.B * .12 + o * a)); D.water(x, y, z, .016 + .030 * h * big, side * n * o, up - G * a, side * c * o, .9); }
}
