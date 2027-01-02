/* 대표 3편 샘플이 함께 쓰는 색과 연결부. 세 가지를 한 번에 얹는다
     우주 다크        색은 assets/core-v3.js 의 DARK ATLAS(먹빛 땅 · 남색 바다)와 같은 선형값에서 출발한다
     PBR v2           assets/usan-materials/tsl.js (createGPU)
     3단 대기 원근    assets/usan-world/living/index.js (createLiving → air · backdrop · terrain · motes)
   그림을 그리는 엔진은 assets/usan-engine-gpt/ 이고, 이 파일은 그 엔진의 장면 파일(scenes/*.js)만 부른다
   전(before)은 같은 모형 · 같은 움직임 · 같은 카메라를 엔진의 비교용 기본 그림(off: ['base'])으로 그린 것이다 */
import { createGPU } from '../../usan-materials/tsl.js';
import { createLiving } from '../living/index.js';
import { noiseTexture } from '../living/noise.js';

export const before = url => /[?&]mode=before/.test(url);
export const SPACE = { shore: [.0085, .0198, .0335], shelf: [.0070, .0163, .0292], deep: [.0051, .0108, .0202], trench: [.0042, .0081, .0153], land: [.0186, .0175, .0153], peak: [.0330, .0310, .0262] };
/* 엔진의 단계 → 재질 등급 · 공기 단계 */
const UM = { low: 'LOW', medium: 'LOW', high: 'HIGH', cinematic: 'CINEMATIC' }, LIV = { low: 'lite', medium: 'mobile', high: 'high', cinematic: 'high' };
export const pick = (E, v) => v[E.tierName] ?? v.high;

/* 시간대와 날씨는 엔진의 공용 프리셋(assets/usan-engine-gpt/atmos.json)에서 고른다. 주소의 ?sky=이름 이 먼저이고, 없으면 장면이 정한 기본값이다
   네이비 · 골드 밤하늘은 SIGNATURE_NAVY_GOLD 로 남겨 두었다 */
export async function dress(E, { kinds, climate, air, wind }) {
  const T = E.T3, um = await createGPU(T, { tier: UM[E.tierName], climate: climate && climate[0] }).load(kinds); if (climate) um.climate(...climate);
  const k = E.U.key.value, L = await createLiving({ T, renderer: E.renderer, scene: E.scene, camera: E.cam, sun: [k.x, k.y, k.z], tier: LIV[E.tierName], wind, calm: E.calm });
  L.air(E.airOf(air)); E.trash.push({ dispose() { L.dispose(); um.dispose(); } });
  /* 낮에는 땅과 숲이 제 색으로 보인다: 지형 색을 밝기에 맞춰 키운다 */ const day = E.atmos && E.atmos.ground || 1; return { um, L, day, tone: c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.map(x => Math.min(.6, x * day))])), tick(t) { um.update(t); L.tick(t, 0); } };
}
/* 꼭짓점 색 · 접지 그늘(aTint)을 재질에 곱하는 마디 */
export const tintOf = (E, name = 'aTint', k = 1) => E.tsl.attribute(name, 'vec4').rgb.mul(k);

/* 숲이 덮인 섬: 나무갓이 뭉친 얼룩과 굴곡을 텍스처 한 장으로 낸다. 물가와 가파른 곳은 바위가 드러난다. 삼각형을 늘리지 않는다
   o: {wood [어두운 잎, 밝은 잎], rock, size 나무갓 한 뭉치 m, cover 숲이 덮인 몫 0~1, shore 바위 띠의 높이 m} */
export function woods(E, o) {
  const T = E.T3, t = E.tsl, N = noiseTexture(T, 256); E.trash.push(N); const P = t.positionWorld, n0 = t.normalWorldGeometry, q = P.xz.add(n0.xz.mul(P.y).mul(1.2)), s = 1 / ((o.size || 9) * 9), tx = k => t.texture(N, q.mul(s * k)), V = c => t.vec3(...c);
  const big = tx(.23).r, a = tx(1).g, b = tx(2.7).b, e = s * 1.1, h = k => t.texture(N, q.add(k).mul(s)).g.add(t.texture(N, q.add(k).mul(s * 2.7)).b.mul(.55)), w = 1.6 / (s * 60), far = t.smoothstep(2600, 300, t.length(P.sub(t.cameraPosition)));
  const keep = t.smoothstep(.0, .18, big.mul(.55).add(a.mul(.25)).sub(1 - (o.cover == null ? .8 : o.cover)).add(.12)).mul(t.smoothstep((o.shore || 6) * .55, o.shore || 6, P.y.add(a.sub(.5).mul(o.shore || 6)))).mul(t.smoothstep(.42, .70, n0.y)).toVar();
  const gx = h(t.vec2(w, 0)).sub(h(t.vec2(-w, 0))), gz = h(t.vec2(0, w)).sub(h(t.vec2(0, -w))), m = new T.MeshStandardNodeMaterial({ roughness: .95, metalness: 0 });
  m.normalNode = t.normalize(n0.sub(t.vec3(gx, 0, gz).mul(t.mix(.55, 1.5, keep)).mul(far))).transformDirection(t.cameraViewMatrix);
  m.colorNode = t.mix(V(o.rock).mul(b.mul(.9).add(.55)), t.mix(V(o.wood[0]), V(o.wood[1]), t.smoothstep(.25, .75, a.mul(.6).add(big.mul(.5)))).mul(b.mul(1.1).add(.42)), keep); return m;
}
