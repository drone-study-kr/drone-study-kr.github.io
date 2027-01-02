/* 공용 셈 */
export const TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const hash = (a, b = 0) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
export function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
export function fbm(x, y, n = 5) { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * vnoise(x, y); x = x * 2.03 + 7.7; y = y * 2.03 + 3.1; a *= .5; } return s; }
/* 시각표의 앞뒤로는 끝 구간의 빠르기 그대로 이어 간다. 제자리에 멈추면 진행 방향을 셈할 수 없어 기수가 홱 돈다 */
const ext = (a, b, t) => a.slice(1).map((v, c) => v + (b[c + 1] - v) / (b[0] - a[0]) * (t - a[0]));
/* 시각표 길: [[t, 값...]] 을 부드럽게(단조 3차에 가까운 에르미트) */
export function track(K, t) { const n = K.length; if (t <= K[0][0]) return ext(K[0], K[1], t); if (t >= K[n - 1][0]) return ext(K[n - 1], K[n - 2], t); let i = 1; while (t > K[i][0]) i++; const a = K[i - 1], b = K[i], p = K[i - 2] || a, q = K[i + 1] || b, h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, o = []; for (let c = 1; c < a.length; c++) { const m0 = p === a ? (b[c] - a[c]) / h : (b[c] - p[c]) / (b[0] - p[0]), m1 = q === b ? (b[c] - a[c]) / h : (q[c] - a[c]) / (q[0] - a[0]); o.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * m1); } return o; }
/* 충격 한 번: 부드럽게 솟았다 가라앉는다(되풀이하는 떨림이 아니다) */
export const nudge = (t, q, w = .2) => { const e = (t - q) / w; return e <= 0 ? 0 : e * e * Math.exp(2 - 2 * e); };
/* 불빛의 숨: 0.4Hz 안팎의 느린 일렁임 */
export const breath = (t, k = 0) => .06 * Math.sin(t * 2.1 + k) + .04 * Math.sin(t * 3.3 + k * 2 + 1);
