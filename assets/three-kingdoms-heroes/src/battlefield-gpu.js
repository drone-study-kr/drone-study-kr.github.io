// 전장의 재질(WebGPU): 땅, 먼 산, 군중, 깃발, 살갗, 눈동자. battlefield-gl.js 와 materials.js 의 값을 그대로 옮겼다. 한쪽을 고치면 다른 쪽도 고친다
import * as W from 'three/webgpu';
import { surface, litSurface, crowdSurface, live, capped } from '../../usan-world/cavalry/shade-gpu.js';
import { keyLight, eyeMap } from './materials.js';
export { surface, litSurface };
const { attribute, cameraPosition, clamp, cos, dot, float, length, mix, normalLocal, normalView, normalize, positionGeometry, positionLocal, positionWorld, pow, max, sin, smoothstep, texture, uniform, uv, vec2, vec3, vec4, vertexColor } = W.TSL;
export function ground(map) {
  const m = new W.MeshStandardNodeMaterial({ bumpMap: map, bumpScale: 3.1, roughness: .96, metalness: 0, envMapIntensity: .46 }), q = uv(); m.colorNode = vertexColor().rgb.mul(texture(map, q).rgb).mul(mix(.72, 1.34, texture(map, q.mul(.137).add(.31)).r.mul(1.1))); return m;
}
export function ridge(color, sun, scatter) {
  const m = new W.MeshBasicNodeMaterial({ fog: false }), s = max(dot(normalize(positionWorld.sub(cameraPosition)), uniform(sun)), 0); m.colorNode = uniform(color).add(vec3(1, .425, .135).mul(pow(s, 12).mul(.16).add(pow(s, 128).mul(scatter)))); return m;
}
// 인스턴스를 세운 뒤에 흔들므로 흔들림의 크기에 모형의 배율(scale)을 곱한다
export function crowd(mat, time, scale = 1) {
  const m = crowdSurface(mat.userData.detail), iP = attribute('iP', 'vec2'), y = positionGeometry.y, w = smoothstep(.7, 1.5, y), a = live(time).mul(iP.y.mul(.5).add(1.1)).add(iP.x), sp = smoothstep(1.55, 2.6, y);
  m.positionNode = positionLocal.add(vec3(sin(a).mul(.022).mul(w).add(sin(a.mul(1.3).add(1)).mul(.10).mul(sp)), sin(a.mul(1.7)).mul(.010).mul(w), cos(a.mul(1.1)).mul(.07).mul(sp)).mul(scale)); return m;
}
export function banner(tex, n, time) {
  const m = new W.MeshStandardNodeMaterial({ side: W.DoubleSide, roughness: .85, envMapIntensity: .6 }), iP = attribute('iP', 'vec2'), p = positionGeometry, k = p.x.div(1.25), a = k.mul(5.5).sub(live(time).mul(5.2)).add(iP.y), q = uv();
  m.colorNode = texture(tex, vec2(q.x.add(iP.x).div(n), q.y)).rgb; m.positionNode = positionLocal.add(normalLocal.mul(sin(a).mul(.17).mul(k).add(sin(a.mul(2.3).add(p.y.mul(1.5))).mul(.05).mul(k)))).sub(vec3(0, k.mul(k).mul(.22), 0)); return m;
}
export function skin(map, bump) {
  const m = new W.MeshStandardNodeMaterial({ map, bumpMap: bump, bumpScale: 2.6, metalness: 0, vertexColors: true }), base = texture(map, uv()).rgb.mul(vertexColor().rgb), l = dot(base, vec3(.3, .6, .1)); m.roughnessNode = mix(.72, .70, smoothstep(.01, .10, l));
  const nl = dot(normalView, uniform(keyLight.key.value)), wrap = clamp(nl.add(.42).div(1.42), 0, 1).sub(clamp(nl, 0, 1)); m.emissiveNode = base.mul(uniform(keyLight.keyCol.value)).mul(wrap).mul(vec3(.34, .10, .055)).mul(vertexColor().g).add(base.mul(uniform(keyLight.fill.value)).mul(.55)); m.outputNode = capped(); return m;
}
export function eye(iris) {
  const map = eyeMap(iris), m = new W.MeshStandardNodeMaterial({ roughness: .06, metalness: 0, envMapIntensity: 1.1 }), gaze = new W.Vector2(), q = uv(); m.userData.gaze = gaze;
  m.colorNode = texture(map, q.sub(uniform(gaze))).rgb.mul(mix(.35, 1, smoothstep(.98, .62, length(q.sub(.5)).mul(2)))).mul(mix(1, .58, smoothstep(.52, .78, q.y))); return m;
}
