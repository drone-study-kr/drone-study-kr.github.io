/* 먼 병사의 동작표. 차림 하나마다 자세 12종 × 16장의 뼈 행렬을 미리 풀어 텍스처 한 장에 넣는다
   그리는 쪽은 사람마다 '몇 번째 줄'만 적으므로, 먼 병사 수백 명의 자세에 드는 CPU 시간이 0 에 가깝다 */
import { build, palette, silhouette } from '../../characters-aaa/src/build.js';
import { Agent } from '../../characters-aaa/src/behavior.js';
import { solve } from '../../characters-aaa/src/pose.js';
import { BONES } from '../../characters-aaa/src/rig.js';
import { S } from './plan.js';
export const NF = 16, TEX = BONES * 3, PER = 13, STILL = { idle: 1, cover: 1, command: 1 }, LOOP = 3.6;   /* 멈춘 자세는 LOOP 초를 갔다가 되돌아온다 */
/* 사람의 지금 모습을 자세 숫자로. 시각의 함수라 되감아도 같다 */
export function poser(actor, d) { const a = new Agent(Object.assign({}, actor, { d }), {}), m = d.motion, sn = Math.sin; return { a, put(out, s, t, ph, fear) { a.t = t + m.a * 40; a.ph = ph; a.look = .55 * sn(t * .47 * m.look + m.b * 20) * sn(t * .21 + m.a * 11); a.fear = fear; a.peek = s === 'cover' ? Math.max(0, Math.min(1, (sn(t * .55 * m.look + m.b * 9) - .5 + .5 * m.courage - .4 * fear) * 4)) : 0; a.effort = s === 'sprint' || s === 'fight' ? .9 : .35; a.bt = t * (1.35 + 2.1 * a.effort) * m.breath + m.phase * 9; a.pose(out, s); } }; }
export function archetype(d) {
  const b = build(d, 'mid'), a = b.a, clip = new Float32Array(S.length * NF * TEX * 4), M = new Float32Array(BONES * 16), P = poser(b.actor, d), A = P.a.A; let o = 0;
  for (const s of S) for (let f = 0; f < NF; f++) { P.put(A, s, STILL[s] ? f / (NF - 1) * LOOP : 0, STILL[s] ? 0 : f / NF, s === 'cover' ? .7 : .45); solve(b.actor.S, b.actor.grips, A, M); for (let k = 0; k < BONES; k++) { const e = k * 16; for (let r = 0; r < 3; r++) { clip[o++] = M[e + r]; clip[o++] = M[e + 4 + r]; clip[o++] = M[e + 8 + r]; clip[o++] = M[e + 12 + r]; } } }
  return { far: [silhouette(a, .085), silhouette(a, .17)], pal: palette(a, d), clip };
}
