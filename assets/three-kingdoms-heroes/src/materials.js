// 사람의 살갗과 눈동자(WebGL2). 옷·갑주·무기·말의 겉면은 ../../usan-world/cavalry/shade-gl.js 의 surface 를 쓴다.
import * as T from 'three';
// fill: 땅의 되비침. 쇼케이스에서는 0 이라 그림이 달라지지 않는다
export const keyLight = { fill: { value: new T.Color(0, 0, 0) }, key: { value: new T.Vector3(0, 0, 1) }, keyCol: { value: new T.Color(1, 1, 1) } };
export function setKeyLight(light, camera) { keyLight.key.value.copy(light.position).sub(light.target.position).transformDirection(camera.matrixWorldInverse); keyLight.keyCol.value.copy(light.color).multiplyScalar(light.intensity); }
export function skin(map, bump, { roughness = .52 } = {}) {
  const m = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.6, roughness, metalness: 0, vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uKey: keyLight.key, uKeyC: keyLight.keyCol, uFill: keyLight.fill });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uKey, uKeyC, uFill;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; { float l = dot(diffuseColor.rgb, vec3(.3,.6,.1)); roughnessFactor = mix(.72, roughness, smoothstep(.01, .10, l)); }')
      .replace('#include <opaque_fragment>', `{ float nl = dot(normal, uKey); float wrap = clamp((nl + .42) / 1.42, 0., 1.) - clamp(nl, 0., 1.); outgoingLight += diffuseColor.rgb * uKeyC * wrap * vec3(.34, .10, .055) * vColor.g + diffuseColor.rgb * uFill * .55; }
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tkh-skin'; return m;
}
const eyes = new Map();
export function eye(iris) {     // 시선은 질감 자리를 밀어 움직인다(사람마다 재질 하나)
  const gaze = { value: new T.Vector2() }; const m = new T.MeshStandardMaterial({ map: eyeMap(iris), roughness: .06, metalness: 0, envMapIntensity: 1.1 }); m.userData.gaze = gaze.value;
  m.onBeforeCompile = s => { s.uniforms.uGaze = gaze; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uGaze;').replace('#include <map_fragment>', 'vec2 gz = vMapUv - uGaze; diffuseColor *= texture2D(map, gz);').replace('#include <opaque_fragment>', 'float lid = smoothstep(.98, .62, length(vMapUv - .5) * 2.); outgoingLight *= mix(.35, 1., lid) * mix(1., .58, smoothstep(.52, .78, vMapUv.y));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'tkh-eye'; return m;
}
export function eyeMap(iris) {
  if (eyes.has(iris)) return eyes.get(iris);
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = S / 2, rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77);
  let q = g.createRadialGradient(R, R, R * .2, R, R, R); q.addColorStop(0, '#f3ece2'); q.addColorStop(.55, '#e9ddd0'); q.addColorStop(1, '#c79a86'); g.fillStyle = q; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(165,52,40,.20)'; for (let i = 0; i < 46; i++) { const a = rnd() * 6.283; g.lineWidth = .5 + rnd(); g.beginPath(); let r = R; g.moveTo(R + Math.cos(a) * r, R + Math.sin(a) * r); for (let k = 0; k < 5; k++) { r -= R * .09; const b = a + (rnd() - .5) * .25; g.lineTo(R + Math.cos(b) * r, R + Math.sin(b) * r); } g.stroke(); }
  const ir = R * .345, C = new T.Color(iris), col = (k, a = 1) => `rgba(${[C.r, C.g, C.b].map(v => Math.round(Math.min(1, Math.pow(v, 1 / 2.2) * k) * 255)).join()},${a})`;
  q = g.createRadialGradient(R, R, ir * .3, R, R, ir * 1.06); q.addColorStop(0, col(1.1)); q.addColorStop(.7, col(.95)); q.addColorStop(.9, col(.35)); q.addColorStop(1, 'rgba(10,6,5,0)'); g.fillStyle = q; g.beginPath(); g.arc(R, R, ir * 1.06, 0, 7); g.fill();
  for (let i = 0; i < 150; i++) { const a = rnd() * 6.283, l = ir * (.55 + rnd() * .38); g.strokeStyle = rnd() > .5 ? col(1.75, .42) : col(.5, .4); g.lineWidth = .9; g.beginPath(); g.moveTo(R + Math.cos(a) * ir * .36, R + Math.sin(a) * ir * .36); g.lineTo(R + Math.cos(a + .05) * l, R + Math.sin(a + .05) * l); g.stroke(); }
  g.fillStyle = '#050303'; g.beginPath(); g.arc(R, R, ir * .42, 0, 7); g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; eyes.set(iris, t); return t;
}
