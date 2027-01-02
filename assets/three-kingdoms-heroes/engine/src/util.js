// 어디서나 쓰는 작은 셈
import * as T from 'three';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
export const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// 방위 b(0=앞, +는 왼쪽)와 높이 e(도)로 적은 방향
export const ax = (b, e) => V(Math.sin(b * D) * Math.cos(e * D), Math.sin(e * D), Math.cos(b * D) * Math.cos(e * D));
// 단조 3차 보간: [[시각, 값, 값...], ...]. 되돌아가거나 출렁이지 않는다
export const spline = keys => { const n = keys.length, m = keys[0].length - 1, tan = []; for (let c = 1; c <= m; c++) { const d = [], g = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0])); g.push(d[0]); for (let i = 1; i < n - 1; i++) { const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0]; g.push(d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i])); } g.push(d[n - 2]); tan.push(g); } return t => { t = cl(t, keys[0][0], keys[n - 1][0]); let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, o = []; for (let c = 1; c <= m; c++) { const a = keys[i][c], b = keys[i + 1][c], p = tan[c - 1][i] * h, q = tan[c - 1][i + 1] * h; o.push((2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * p + (-2 * u ** 3 + 3 * u * u) * b + (u ** 3 - u * u) * q); } return o; }; };
