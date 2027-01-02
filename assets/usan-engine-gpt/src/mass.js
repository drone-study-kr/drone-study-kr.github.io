/* 질량감: 크기와 무게로 가속 · 회전 · 흔들림의 빠르기를 정한다. 손으로 고른 숫자가 아니라 프루드 상사(시간 ∝ √길이)에서 나온다 */
import { clamp, hash } from './util.js';
const G = 9.81, TAU = Math.PI * 2;
/* 길이 L(m) 인 몸이 속도를 바꾸는 데 걸리는 시간(초), 1초에 도는 각의 한도(도), 낼 수 있는 가속(m/s²) */
export function inertia(L) { const s = Math.sqrt(Math.max(.05, L)); return { tau: .32 * s, turn: 150 / s ** 1.5, acc: 6.5 / Math.sqrt(s) }; }
/* 길을 무게에 맞게 늦춘다. 지난 tau 초의 길을 가중 평균하므로 시각만으로 정해지고, 꺾인 곳에서 순간 이동하듯 돌지 않는다 */
export function heavy(f, L, n = 9) { const k = inertia(L).tau, W = Array.from({ length: n }, (_, i) => { const u = (i + .5) / n * 3; return [u * k, u * Math.exp(-u * 1.6)]; }), S = W.reduce((a, b) => a + b[1], 0); return t => { const o = f(t).map(() => 0); for (const [d, w] of W) f(t - d).forEach((v, i) => { o[i] += v * w / S; }); return o; }; }
/* 배: 폭 B 로 좌우 흔들림의 고유 주기, 길이 L 로 앞뒤 흔들림의 주기. 큰 배일수록 느리다 */
export function ship(L, B) { const gm = .07 * B, roll = TAU * .38 * B / Math.sqrt(G * gm), pitch = .52 * Math.sqrt(L); return { roll, pitch, rollMax: clamp(9 / Math.sqrt(B), 1, 5), pitchMax: clamp(7 / Math.sqrt(L), .5, 2.6), mass: .55 * L * B * B * .38 * 1025 }; }
/* 평소의 흔들림(도). 배마다 위상과 주기가 조금씩 다르다 */
export function sway(S, t, id, sea = 1) { const h = k => hash(id * 1.37 + .5, k), two = (T, k) => .68 * Math.sin(TAU * t / (T * (1 + .12 * (h(k) - .5))) + TAU * h(k + 1)) + .32 * Math.sin(TAU * t / (T * .63 * (1 + .15 * (h(k + 2) - .5))) + TAU * h(k + 3)); return [two(S.pitch, 1) * S.pitchMax * .5 * sea, two(S.roll, 5) * S.rollMax * .6 * sea]; }
/* 한 번 얻어맞은 몸의 흔들림: 제 주기로 흔들리다 잦아든다. a 맞은 뒤 지난 초 */
export const ring = (a, T, damp = .09) => a <= 0 ? 0 : Math.exp(-damp * TAU * a / T) * Math.sin(TAU * a / T);
/* 포물선: 물 위로 솟은 몸 */
export const ballistic = (v, a) => v * a - G / 2 * a * a;
