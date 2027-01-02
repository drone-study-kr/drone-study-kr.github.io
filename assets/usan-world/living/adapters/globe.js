/* 살아 있는 세계 → 지구본 지도 연결부 v1.0 [신규 2027-01-02]
   living/ 은 평평한 땅(미터)에 얹는 모듈이라 지구본(반지름 100)에는 그대로 붙지 않는다. 여기서 같은 바람 식(wind.js)과 무늬(noise.js),
   같은 기기 단계(lod.js)를 읽어 지구본의 단위로 옮긴다. 부르는 곳은 ../../webgl-map-core.js 하나다. 작품마다 따로 부르지 않는다
   · 근경 · 중경 · 원경 3단 공기: 거리는 카메라에서 보는 점까지를 1 로 잰 몫, 높이는 해발 m
   · 바람에 흘러가는 구름 그림자와 골안개: 흐른 거리는 wind.run() 으로 바로 구하므로 되감아도 같은 그림이다 */
import { Wind } from '../wind.js';
import { noiseTexture } from '../noise.js';
import { TIERS, pickTier, readDevice } from '../lod.js';

/* range 근·중·원경이 시작하고 끝나는 몫 · amount 층마다 덮는 몫의 윗값 · height 공기가 1/e 로 옅어지는 해발(m) */
export const GLOBE_AIR = { range: [.90, 1.06, 1.32, 2.30], amount: [.05, .17, .40], height: [500, 900, 5200], cloud: .15 };

export function createGlobeAir(T, { mobile } = {}) {
  const dev = readDevice(window); if (mobile != null) dev.mobile = mobile; const tier = TIERS[pickTier(dev)], wind = new Wind({ dir: [1, .32], speed: 3.2, gust: .5 }), A = GLOBE_AIR, tex = noiseTexture(T, tier.noise);
  const U = { livNoise: { value: tex }, livFlow: { value: new T.Vector2() }, livFar: { value: 1 }, livHaze: { value: new T.Vector3(.3, .35, .42) }, livOn: { value: new T.Vector4(1, 1, 1, 1) } };
  return {
    uniforms: U, tier, bytes: tier.noise * tier.noise * 4 * 4 / 3,
    /* t 지도의 시계(초), far 카메라에서 보는 점까지의 거리, haze 공기의 빛깔, k [공기 세기, 구름 그림자 세기] */
    tick(t, far, haze, k) { const s = wind.run(0, 0, 0, t) * .0022; U.livFlow.value.set(wind.x * s, wind.z * s); U.livFar.value = far; U.livHaze.value.set(haze[0], haze[1], haze[2]); U.livOn.value.set(k[0], k[1], 1, 1); },
    dispose() { tex.dispose(); }
  };
}
const f = v => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.'; };
/* livShade: 구름 그림자(1 이 맑음) · livAir: 3단 공기. L 경위도(도), h 해발(m), far 카메라까지의 거리 */
export const GLOBE_GLSL = `uniform sampler2D livNoise;uniform vec2 livFlow;uniform float livFar;uniform vec3 livHaze;uniform vec4 livOn;
float livShade(vec2 L,float wide){vec2 q=L*vec2(cos(L.y*.01745),1.)/max(wide,2.)*.55-livFlow;float n=texture(livNoise,q).r*.65+texture(livNoise,q*2.3+.37).g*.35;return 1.-${f(GLOBE_AIR.cloud)}*livOn.y*smoothstep(.50,.78,n);}
vec3 livAir(vec3 c,vec2 L,float h,float dist,float wide){float d=dist/max(livFar,1e-3);vec2 q=L*vec2(cos(L.y*.01745),1.)/max(wide,2.)*1.1-livFlow*1.6;float bank=smoothstep(.25,.80,texture(livNoise,q).g);
 float a0=${f(GLOBE_AIR.amount[0])}*smoothstep(${f(GLOBE_AIR.range[0])},${f(GLOBE_AIR.range[1])},d)*exp(-h/${f(GLOBE_AIR.height[0])}),a1=${f(GLOBE_AIR.amount[1])}*smoothstep(${f(GLOBE_AIR.range[1])},${f(GLOBE_AIR.range[2])},d)*exp(-h/${f(GLOBE_AIR.height[1])})*(.35+bank),a2=${f(GLOBE_AIR.amount[2])}*smoothstep(${f(GLOBE_AIR.range[2])},${f(GLOBE_AIR.range[3])},d)*exp(-h/${f(GLOBE_AIR.height[2])});
 return mix(c,livHaze,clamp(1.-(1.-a0*livOn.x)*(1.-a1*livOn.x)*(1.-a2*livOn.x),0.,.6));}
`;
