/* 대표 3편 샘플이 함께 쓰는 색과 연결부. 세 가지를 한 번에 얹는다
     우주 다크        색은 assets/core-v3.js 의 DARK ATLAS(먹빛 땅 · 남색 바다)와 같은 선형값에서 출발한다
     PBR v2           assets/usan-materials/tsl.js (createGPU)
     3단 대기 원근    assets/usan-world/living/index.js (createLiving → air · backdrop · terrain · motes)
   그림을 그리는 엔진은 assets/usan-engine-gpt/ 이고, 이 파일은 그 엔진의 장면 파일(scenes/*.js)만 부른다
   전(before)은 같은 모형 · 같은 움직임 · 같은 카메라를 엔진의 비교용 기본 그림(off: ['base'])으로 그린 것이다 */
import { createGPU } from '../../usan-materials/tsl.js';
import { createLiving } from '../living/index.js';

export const before = url => /[?&]mode=before/.test(url);
export const SPACE = { shore: [.0085, .0198, .0335], shelf: [.0070, .0163, .0292], deep: [.0051, .0108, .0202], trench: [.0042, .0081, .0153], land: [.0186, .0175, .0153], peak: [.0330, .0310, .0262] };
/* 엔진의 단계 → 재질 등급 · 공기 단계 */
const UM = { low: 'LOW', medium: 'LOW', high: 'HIGH', cinematic: 'CINEMATIC' }, LIV = { low: 'lite', medium: 'mobile', high: 'high', cinematic: 'high' };
export const pick = (E, v) => v[E.tierName] ?? v.high;

/* 밤하늘 톤. o 로 장면마다 조금씩 바꾼다 */
export const space = (o = {}) => ({
  light: { power: o.power ?? .9, sky: 1, tint: o.tint || [1, .80, .58], rim: o.rim ?? .55, ground: SPACE.land, bounce: 1, fill: o.fill ?? .16, fillSky: [.42, .60, 1], env: o.env ?? 1.15, shafts: o.shafts ?? .010 },
  air: { turbidity: o.turbidity ?? 1.6, fog: 0, smoke: 0, mist: 0 },
  clouds: { cover: o.cover ?? 0, base: 1500, top: 3100, density: .38, shadow: 0, seed: o.seed ?? .3 },
  exposure: { auto: false, fixed: o.exposure ?? 2.2 },
  grade: { tone: 'agx', sat: o.sat ?? 1.04, contrast: o.contrast ?? 1.16, warm: [1, 1, 1], shadow: [.80, .94, 1.22], light: [1.05, 1, .95], vignette: .42, bloom: .30 },
  u: { skyK: o.skyK ?? .30, skyT: o.skyT || [.62, .80, 1.10], sunG: .05, fdC: [.10, .055, .025] },
});
/* 낮은 해. az 는 카메라가 보는 -z 에서 오른쪽으로 돈 각(도), el 은 높이(도) */
export const sunAt = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return { dir: [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)] }; };

export async function dress(E, { kinds, climate, air, wind }) {
  const T = E.T3, um = await createGPU(T, { tier: UM[E.tierName], climate: climate && climate[0] }).load(kinds); if (climate) um.climate(...climate);
  const k = E.U.key.value, L = await createLiving({ T, renderer: E.renderer, scene: E.scene, camera: E.cam, sun: [k.x, k.y, k.z], tier: LIV[E.tierName], wind, calm: E.calm });
  L.air(air); E.trash.push({ dispose() { L.dispose(); um.dispose(); } });
  let last = null; return { um, L, tick(t) { E.U.star.value = 1.6; um.update(t); L.tick(t, 0); last = t; } };
}
/* 꼭짓점 색 · 접지 그늘(aTint)을 재질에 곱하는 마디 */
export const tintOf = (E, name = 'aTint', k = 1) => E.tsl.attribute(name, 'vec4').rgb.mul(k);
