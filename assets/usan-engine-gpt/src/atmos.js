/* 시간대 · 날씨. 값은 atmos.json 한 곳에 있고, 장르 프리셋 위에 덮어쓴다. 장면은 이름만 고른다: { atmos: 'CLEAR_DAY' }
   장면마다 달라야 하는 것만 D.atmosFor = { 이름: { sun, look, sea … } } 로 준다. 모든 이름에 걸 것은 '*' 에 적는다 */
import { scatter } from './sky.js';
export const ATMOS = ['GOLDEN_DAWN', 'CLEAR_DAY', 'OVERCAST', 'GOLDEN_HOUR', 'BLUE_HOUR', 'MOONLIT_NIGHT', 'STORM', 'MISTY_MORNING', 'DUSTY_SUNSET'], SIGNATURE = 'SIGNATURE_NAVY_GOLD';
const rad = Math.PI / 180;
/* az 는 장면의 -z 에서 오른쪽(+x)으로 */
export const sunVec = s => { const a = s.az * rad, e = s.el * rad; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
export function pickAtmos(table, name, D, merge) { if (!table[name] || name[0] === '$') throw new Error('atmos ' + name); const F = D.atmosFor || {}; return Object.assign(merge(merge(table[name], F['*'] || {}), F[name] || {}), { id: name }); }
/* 지평선의 하늘빛(선형). 먼 공기의 색을 하늘과 맞추는 데 쓴다. 보는 쪽 ±50°를 평균한다 */
export function horizonColor(sun, X) { const o = [0, 0, 0], g = Math.PI * (X.light.sky || 1) * X.light.power * (X.u.skyK == null ? 1 : X.u.skyK), T = X.u.skyT || [1, 1, 1]; for (const a of [-50, -25, 0, 25, 50]) { const c = scatter(sunVec({ az: a, el: 4 }), sun, X.air.turbidity); for (let k = 0; k < 3; k++) o[k] += Math.min(6, c[k]) * g * T[k] / 5; } return o; }
/* 3단 대기 원근에 넘길 값: 장면이 정한 거리 · 높이 · 몫(base)에 그날의 공기를 입힌다. haze.color 를 적어 둔 프리셋은 그 색을 그대로 쓴다 */
export function airOf(A, base, sun, X) { const h = A.haze, t = h.tint || [1, 1, 1], H = h.color ? null : horizonColor(sun, X).map((v, i) => v * t[i]), c = h.color || [H.map(v => v * .55), H.map(v => v * .74), H.map(v => v * .90)]; return { range: base.range.map((v, i) => i ? v * h.range : v), height: base.height.map(v => v * h.height), amount: h.amount.map((v, i) => Math.min(.96, v * (base.amount ? base.amount[i] : 1))), color: c, glow: h.glow, drift: base.drift, base: base.base || 0 }; }
