// 전장의 재질(WebGL2): 땅, 먼 산, 군중, 깃발. 같은 이름의 WebGPU 판은 battlefield-gpu.js
import * as T from 'three';
export { surface, litSurface } from '../../usan-world/cavalry/shade-gl.js';
import { skin as skinBase } from './materials.js';
export { eye } from './materials.js';
// 들판의 햇빛에서는 땀에 젖은 듯 번들거리지 않게 살갗을 거칠게 둔다
export const skin = (map, bump) => skinBase(map, bump, { roughness: .70 });
export function ground(map) {
  const m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3.1, vertexColors: true, roughness: .96, metalness: 0, envMapIntensity: .46 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 g1 = texture2D(map, vMapUv), g2 = texture2D(map, vMapUv * .137 + .31); diffuseColor.rgb *= g1.rgb * mix(.72, 1.34, g2.r * 1.1);'); };
  return m;
}
// 부피 안개의 태양 방향 산란을 먼 산 표면에 근사한다. 추가 화면 버퍼는 없다.
export function ridge(color, SUN, scatter) {
  const m = new T.MeshBasicMaterial({ color, fog: false });
  m.onBeforeCompile = s => {
    s.uniforms.sun = { value: SUN }; s.uniforms.scatter = { value: scatter };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 ridgeRay;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nridgeRay = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 ridgeRay; uniform vec3 sun; uniform float scatter;')
      .replace('#include <opaque_fragment>', `
        float s = max(dot(normalize(ridgeRay), sun),0.);
        outgoingLight += vec3(1.,.425,.135) * (.16 * pow(s, 12.) + scatter * pow(s, 128.));
        #include <opaque_fragment>`);
  };
  return m;
}
// 숨쉬기와 창의 흔들림은 정점 셰이더가 맡는다. iP = (위상, 빠르기)
export function crowd(mat, time) {
  const m = mat.clone(); m.onBeforeCompile = s => { mat.onBeforeCompile(s); s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 iP;').replace('vMat = _mat;', 'vMat = _mat; { float w = smoothstep(.7, 1.5, transformed.y), a = uT * (1.1 + iP.y * .5) + iP.x; transformed.x += sin(a) * .022 * w; transformed.y += sin(a * 1.7) * .010 * w; float sp = smoothstep(1.55, 2.6, transformed.y); transformed.x += sin(a * 1.3 + 1.) * .10 * sp; transformed.z += cos(a * 1.1) * .07 * sp; }'); }; m.customProgramCacheKey = () => 'tkh-crowd';
  return m;
}
// 펄럭이는 깃발. 질감 한 장에 글자 n 개가 나란히 있다
export function banner(tex, n, time) {
  const m = new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: .85, envMapIntensity: .6 }); m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 iP;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + iP.x) / ${n}.;`).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = position.x / 1.25, a = k * 5.5 - uT * 5.2 + iP.y; transformed.z += sin(a) * .17 * k + sin(a * 2.3 + position.y * 1.5) * .05 * k; transformed.y -= k * k * .22; }'); };
  return m;
}
