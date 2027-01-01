/* 초원 땅. 높이 식 하나를 계산(JS)과 셰이더(GLSL)가 함께 쓴다 → 발굽, 풀, 그림자, 먼지가 모두 같은 땅에 닿는다
   z 로 720m 마다 되풀이된다(사인 물결의 주기가 모두 720 의 약수) → 돌격은 끝없이 이어지고 이음매가 없다 */
export const LOOP = 720, KNOLL = { x: -52, z: 380, h: 4.6, r0: 11, r1: 34 };
const W = [[1.5, .0060, 2, .4], [.85, -.0150, 5, 1.9], [.30, .0500, 13, 4.1], [.085, .2500, 45, .7], [.022, 1.1000, 170, 2.6], [.0055, -2.3000, 330, 5.2]].map(w => [w[0], w[1], w[2] * Math.PI * 2 / LOOP, w[3]]);
const ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const wrapZ = z => z - Math.floor(z / LOOP) * LOOP;
export function height(x, z) { let h = 0; for (let i = 0; i < 6; i++) { const w = W[i]; h += w[0] * Math.sin(w[1] * x + w[2] * z + w[3]); } const a = Math.abs(x), dz = wrapZ(z - KNOLL.z + LOOP / 2) - LOOP / 2, d = Math.hypot(x - KNOLL.x, dz), k = ss(KNOLL.r1, KNOLL.r0, d); h += 30 * ss(95, 460, a) + 2.2 * ss(60, 120, a); return h * (1 - k) + (KNOLL.h + 1) * k; }
export const KNOLL_Y = KNOLL.h + 1;
const f = v => { const s = (+v).toPrecision(9); return /[.e]/.test(s) ? s : s + '.'; };
/* smoothstep 은 두 끝이 뒤집히면 기기마다 답이 다르다(규격에 정해져 있지 않다). 늘 같은 답을 내는 함수를 쓴다 */
export const STP = `
#ifndef STP_
#define STP_
float stp(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
#endif
`;
export const GLSL = STP + `
float steppeS(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
float steppeH(vec2 p) { float h = ${W.map(w => `${f(w[0])} * sin(${f(w[1])} * p.x + ${f(w[2])} * p.y + ${f(w[3])})`).join(' + ')};
  float a = abs(p.x), dz = mod(p.y - ${f(KNOLL.z)} + ${f(LOOP / 2)}, ${f(LOOP)}) - ${f(LOOP / 2)}, k = steppeS(${f(KNOLL.r1)}, ${f(KNOLL.r0)}, length(vec2(p.x - ${f(KNOLL.x)}, dz)));
  h += 30. * steppeS(95., 460., a) + 2.2 * steppeS(60., 120., a); return mix(h, ${f(KNOLL_Y)}, k); }
vec3 steppeN(vec2 p, float e) { return normalize(vec3(steppeH(p - vec2(e, 0.)) - steppeH(p + vec2(e, 0.)), 2. * e, steppeH(p - vec2(0., e)) - steppeH(p + vec2(0., e)))); }`;
/* 카메라를 따라다니는 격자: 가까이는 CELL 간격, 멀리는 점점 넓게. 격자는 가장 작은 칸의 배수로만 옮긴다 */
export const CELL = .36;
export function axis(inner, outer, grow) { const a = [0]; let s = CELL, x = 0; while (x < outer) { if (x >= inner) s *= grow; x += s; a.push(x); } return a.slice(1).reverse().map(v => -v).concat(a); }
export function groundGeometry(T, lo) { const A = lo ? axis(13, 900, 1.16) : axis(22, 1500, 1.09), n = A.length, P = new Float32Array(n * n * 3), I = new Uint32Array((n - 1) * (n - 1) * 6); let k = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { P[k++] = A[i]; P[k++] = 0; P[k++] = A[j]; } k = 0; for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i; I[k++] = a; I[k++] = a + n; I[k++] = a + 1; I[k++] = a + 1; I[k++] = a + n; I[k++] = a + n + 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); return g; }
/* 그려지는 삼각형 위의 높이와 식의 차이(검사용): 격자 칸 안 어디서나의 오차 */
export function meshHeight(x, z) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), u = x / CELL - i, v = z / CELL - j, H = (a, b) => height((i + a) * CELL, (j + b) * CELL); return u + v <= 1 ? H(0, 0) + (H(1, 0) - H(0, 0)) * u + (H(0, 1) - H(0, 0)) * v : H(1, 1) + (H(0, 1) - H(1, 1)) * (1 - u) + (H(1, 0) - H(1, 1)) * (1 - v); }
