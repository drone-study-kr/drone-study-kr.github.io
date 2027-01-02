// 황금시간대 조명. 해의 고도 하나로 해·하늘·안개·채움빛·노출을 함께 정한다. 하늘, 금속에 비치는 환경, 그림자, 먼지가 모두 같은 해를 쓴다.
import * as T from 'three';
import { cl, mix } from './math.js';
const RAD = Math.PI / 180, V = (...a) => new T.Vector3(...a);
// elevation 해의 고도(도, 12~20 에서 맞췄다), azimuth 방위(도, +z 에서 +x 쪽으로)
// 낮을수록 해는 붉고 약해지고 하늘의 채움빛 몫이 커진다. 그래서 그늘의 밝기는 고도가 달라도 비슷하게 남는다.
export const GOLDEN = { min: 12, max: 20, best: 16 };
export function goldenHour({ elevation = GOLDEN.best, azimuth = -170.47 } = {}) {
  const e = elevation * RAD, a = azimuth * RAD, k = cl((elevation - GOLDEN.min) / (GOLDEN.max - GOLDEN.min)), m = (x, y) => x.map((v, i) => mix(v, y[i], k)), C = (x, y) => new T.Color(...m(x, y));
  return {
    elevation, dir: V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)),
    sun: { color: C([1, .345, .075], [1, .555, .215]), power: mix(8.2, 8.6, k) },
    bounce: { dir: V(-.44, .55, .85), color: new T.Color(0xffe3c6), power: mix(1.22, 1.06, k) },
    hemi: { sky: new T.Color(0xaccaff), ground: new T.Color(0x9a5c3c), power: mix(.74, .60, k) },
    // 해를 받은 모래땅이 되비추는 빛: 배, 다리 안쪽, 검은 옷의 그늘에 결을 남긴다(겉면 셰이더가 쓴다)
    fill: C([.58, .315, .16], [.62, .39, .235]),
    // halo: [넓은 산란, 해 둘레, 해 원반, 해 둘레의 조임]
    sky: { low: m([1.10, .44, .155], [1.04, .60, .30]), mid: m([.150, .200, .315], [.155, .245, .385]), top: m([.075, .125, .265], [.095, .17, .34]), glow: m([1, .30, .060], [1, .42, .12]), halo: [.34, 1.1, 9, 150], groundNear: m([.50, .29, .145], [.53, .355, .20]), groundDeep: [.13, .10, .09] },
    fog: { color: C([.56, .285, .130], [.58, .385, .225]), density: .0058, scatter: .55 }, env: .70, exposure: mix(.92, .84, k),
  };
}
export function skyUniforms(g) {
  const s = g.sky, v = x => ({ value: V(...x) });
  return { sun: { value: g.dir }, skyLow: v(s.low), skyMid: v(s.mid), skyTop: v(s.top), glowCol: v(s.glow), glow: { value: new T.Vector4(...s.halo) }, groundNear: v(s.groundNear), groundDeep: v(s.groundDeep) };
}
// 금속에 비칠 환경. 그림 파일 없이 하늘 식과 밝은 판 두 장으로 만든다
function environment(renderer, g, U, shade) {
  const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), shade.skyBox(U)));
  const k = new T.Mesh(new T.SphereGeometry(1.03, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(23, 12, 4.8) })); k.position.copy(g.dir).multiplyScalar(14); s.add(k);
  // 해 반대쪽의 밝은 구름 띠가 금속에 길게 비친다.
  const bank = new T.Mesh(new T.PlaneGeometry(18, 3.6), new T.MeshBasicMaterial({ color: new T.Color(2.35, 2.46, 2.65) })); bank.position.set(4, 4, 12); bank.lookAt(0, 0, 0); s.add(bank);
  const p = new shade.PMREM(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
/* 장면에 해·하늘빛·안개·환경광을 달고 톤 매핑(ACES)과 노출을 정한다.
   돌려주는 것: sun(그림자 해), rim(겉면 셰이더에 넘길 해의 방향과 색), dome(하늘), follow(카메라, 초점, 폭) */
export function lightRig({ scene, renderer, golden, shade, shadow = 2048, normalBias = .012, reach = 22 }) {
  const U = skyUniforms(golden), { sun: S, bounce: B, hemi: H, fog } = golden;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = golden.exposure;
  scene.fog = new T.FogExp2(fog.color.clone(), fog.density * (shade.fogScale || 1)); scene.environment = environment(renderer, golden, U, shade); scene.environmentIntensity = golden.env;
  const sun = new T.DirectionalLight(S.color, S.power); sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); Object.assign(sun.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 46 }); sun.shadow.bias = -.00024; sun.shadow.normalBias = normalBias;
  const bounce = new T.DirectionalLight(B.color, B.power); bounce.position.copy(B.dir);
  scene.add(bounce, new T.HemisphereLight(H.sky, H.ground, H.power), sun, sun.target);
  const rim = { direction: { value: V() }, color: { value: sun.color.clone().multiplyScalar(sun.intensity) }, fill: { value: golden.fill }, light: sun };
  if (shade.shareShadow) rim.shadow = shade.shareShadow(sun);
  const dome = new T.Mesh(new T.SphereGeometry(420, 40, 20), shade.sky(U)); dome.frustumCulled = false; scene.add(dome);
  return { sun, bounce, rim, dome, golden,
    // 그림자 상자를 초점에 맞춰 옮긴다. 그림자 지도의 눈금 단위로만 움직여 가장자리가 지글거리지 않는다
    follow(cam, F, half) {
      const c = sun.shadow.camera; if (c.right !== half) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.updateProjectionMatrix(); }
      const st = half * 2 / sun.shadow.mapSize.x * 4; F.x = Math.round(F.x / st) * st; F.z = Math.round(F.z / st) * st;
      sun.target.position.copy(F); sun.position.copy(F).addScaledVector(golden.dir, reach); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); rim.direction.value.copy(golden.dir).transformDirection(cam.matrixWorldInverse);
    } };
}
