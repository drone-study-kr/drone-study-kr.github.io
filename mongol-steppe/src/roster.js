/* 병력 명부: 기병 500기 한 사람 한 사람의 씨앗. 같은 명부는 언제나 같은 얼굴이다
   얼굴  squad() 에 앞선 사람 전원과 견주게 하여(near = 전체) 이목구비가 닮은 사람을 다시 뽑는다 → 중복 얼굴 0. tools/verify.mjs 가 모든 쌍을 다시 센다 */
import { squad, makeDNA, distance } from '../../assets/characters-aaa/src/dna.js';
import { rng } from '../../assets/characters-aaa/src/math.js';
export const ARMY = 500, HEROES = 30, WATCH = 14, MIN_DIFF = 2.6;
/* 앞줄 무리 30기: 10열 × 3줄. 0~9 가 맨 앞줄. [계급, 무기, 깃발, 망토]  깃발 1 큰 기 · 2 말총 기(툭) */
const FRONT = { 4: ['tumen', 'sabre', 0, 1], 5: ['mingghan', 'bow', 0, 1], 3: ['trooper', 'lance', 1, 0], 6: ['trooper', 'lance', 2, 0], 1: ['mingghan', 'sabre', 0, 1], 8: ['mingghan', 'sabre', 0, 1], 0: ['trooper', 'bow'], 2: ['trooper', 'sabre', 0, 1], 7: ['trooper', 'sabre'], 9: ['trooper', 'lance'], 11: ['trooper', 'lance', 1, 0], 18: ['trooper', 'lance', 1, 0], 14: ['mingghan', 'bow', 0, 1], 13: ['trooper', 'sabre', 0, 1], 16: ['trooper', 'bow', 0, 1], 22: ['trooper', 'sabre', 0, 1], 27: ['trooper', 'bow', 0, 1], 24: ['trooper', 'lance', 1, 0] };
const W = ['bow', 'sabre', 'lance', 'bow', 'sabre', 'bow', 'lance'];
export function plan(k) {
  if (k < HEROES) { const f = FRONT[k] || ['trooper', W[(k * 5 + 2) % 7]]; return { rank: f[0], prop: f[1], flag: f[2] || 0, cape: !!f[3], expr: ['shout', 'focus', 'shout', 'focus', 'calm', 'shout', 'weary'][(k * 3) % 7] }; }
  const r = rng('명부', k), q = (k - HEROES) % 47; return { rank: q === 23 ? 'mingghan' : k === 262 ? 'tumen' : 'trooper', prop: q === 20 ? 'lance' : q === 23 ? r.pick(['sabre', 'bow']) : k === 262 ? 'sabre' : r.pick(W), flag: q === 20 ? 1 : 0, cape: false };
}
export function roster(n) { n = n || ARMY; const P = Array.from({ length: n }, (_, k) => plan(k)), D = squad(n + WATCH, 'steppe', k => k < n ? { role: 'mongol-cavalry', rank: P[k].rank, prop: P[k].prop, expr: P[k].expr, mount: 1 } : { role: 'mongol-cavalry', rank: k === n ? 'tumen' : k < n + 3 ? 'mingghan' : 'trooper', prop: k === n ? 'sabre' : W[k % 7] }, n + WATCH, MIN_DIFF); D.forEach((d, k) => { if (k < n) { d.flag = P[k].flag; d.cape = P[k].cape; } }); return D; }
/* roster() 의 마지막 WATCH 명은 언덕에서 걸어서 지켜보는 병사들이다. 인물 생성기의 상태 7종(걷기·포복·엄폐…)을 그대로 쓴다 */
/* 원경 차림 열 가지. 사람마다 자기 씨앗에 맞는 차림을 고른다 */
export const KINDS = [['trooper', 'bow', 'fur'], ['trooper', 'bow', 'helm'], ['trooper', 'sabre', 'helm'], ['trooper', 'sabre', 'fur'], ['trooper', 'lance', 'helm', 1], ['trooper', 'lance', 'fur'], ['trooper', 'lance', 'helm'], ['mingghan', 'sabre', 'helm'], ['mingghan', 'bow', 'helm'], ['tumen', 'sabre', 'helm']];
const hat = d => d.rank === 'trooper' && d.cloth.c < .45 ? 'fur' : 'helm', shl = d => d.prop === 'lance' && d.rank === 'trooper' && d.cloth.d < .5 ? 1 : 0;
export function kindOf(d) { const h = hat(d), s = shl(d); let b = 0, v = -1; KINDS.forEach((k, i) => { const q = (k[0] === d.rank ? 8 : 0) + (k[1] === d.prop ? 4 : 0) + (k[2] === h ? 2 : 0) + ((k[3] || 0) === s ? 1 : 0); if (q > v) { v = q; b = i; } }); return b; }
/* 차림의 본보기: 조건에 맞는 첫 씨앗 */
export function sample(i) { const k = KINDS[i]; for (let t = 0; ; t++) { const d = makeDNA('본보기' + i + '.' + t, { role: 'mongol-cavalry', rank: k[0], prop: k[1], mount: 1, height: 1, shoulder: 1 }); if (hat(d) === k[2] && shl(d) === (k[3] || 0) && (k[0] !== 'trooper' || (d.cloth.b < .72) === (k[2] === 'helm')) && Math.abs(d.build) < .3) return d; } }
export { distance };
