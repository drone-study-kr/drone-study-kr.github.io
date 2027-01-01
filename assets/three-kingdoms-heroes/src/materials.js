// 재질: 질감 배열 한 장 + 정점 속성(_mat = 금속, 거칠기, 질감·비단 광택, 접지 AO)으로 영웅 한 명의 옷·갑주·무기를 그리기 한 번에 끝낸다.
import * as T from 'three';
const N = 16;
export async function loadDetail(url, size) {
  const im = await new T.ImageLoader().loadAsync(url), S = size, c = document.createElement('canvas'); c.width = S; c.height = S * N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S * N);
  const d = new Uint8Array(g.getImageData(0, 0, S, S * N).data.buffer.slice(0)), t = new T.DataArrayTexture(d, S, S, N);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; c.width = 0; return t;
}
const shared = { key: { value: new T.Vector3(0, 0, 1) }, keyCol: { value: new T.Color(1, 1, 1) } };
export function setKeyLight(light, camera) { shared.key.value.copy(light.position).sub(light.target.position).transformDirection(camera.matrixWorldInverse); shared.keyCol.value.copy(light.color).multiplyScalar(light.intensity); }
export function uber(detail) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: 1, roughness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.tDetail = { value: detail };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _mat; varying vec4 vMat; varying vec2 vTUv; varying float vRestY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = _mat; vTUv = uv;').replace('#include <project_vertex>', 'vRestY = transformed.y;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2DArray tDetail; varying vec4 vMat; varying vec2 vTUv; varying float vRestY;
float pk, pat, shn; vec4 dt;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
pk = floor(vMat.z * 255. + .5); pat = floor(pk / 16. + .001); shn = (pk - pat * 16.) / 15.; dt = texture(tDetail, vec3(vTUv, pat));
float broc = 0.;
if (pat == 2.) { broc = smoothstep(.42, .62, dt.b); diffuseColor.rgb = mix(diffuseColor.rgb * mix(.72, 1.05, dt.b * 2.), mix(diffuseColor.rgb * 1.5, vec3(.72, .50, .20), .55) , broc * .72); }
else if (pat == 8.) diffuseColor.rgb *= mix(.35, 1.75, dt.b);
else if (pat == 12.) diffuseColor.rgb *= mix(.62, 1.36, dt.b);
else if (pat == 10.) diffuseColor.rgb *= mix(.66, 1.1, dt.b);
else diffuseColor.rgb *= mix(.50, 1.16, dt.b);
float grime = texture(tDetail, vec3(vTUv * .117, 0.)).b;                     // 풍화: 얼룩과 밑단 흙먼지
diffuseColor.rgb *= mix(.80, 1.08, grime); float dust = smoothstep(.42, .0, vRestY + grime * .22 - .08);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .155, .11), dust * .38);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMat.y + (1. - dt.b) * .22 * vMat.x + (grime - .5) * .22 + dust * .25 - broc * .12, .06, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(vMat.x * (1. - dust * .5) * mix(.72, 1., dt.b) + broc * .55, 0., 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vTUv), s1 = dFdy(vTUv); vec3 a = cross(q1, normal), b = cross(normal, q0);
  vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y; float md = max(dot(tx, tx), dot(ty, ty)); float k = md > 0. ? inversesqrt(md) : 0.;
  vec2 n2 = dt.rg * 2. - 1.; n2 *= (faceDirection < 0. ? .6 : 1.) * (pat == 12. ? .55 : 1.); normal = normalize(normal * sqrt(max(1. - dot(n2, n2), .05)) + (tx * n2.x + ty * n2.y) * k); }`)
      .replace('#include <aomap_fragment>', `float ao = vMat.w * mix(.62, 1., min(dt.b * 1.5, 1.)); float aoV = pow(ao, 1.25);
reflectedLight.indirectDiffuse *= aoV; reflectedLight.indirectSpecular *= mix(aoV * aoV, 1., .12); reflectedLight.directDiffuse *= mix(.62, 1., vMat.w); reflectedLight.directSpecular *= mix(.35, 1., vMat.w);`)
      .replace('#include <opaque_fragment>', `float nv = 1. - abs(dot(normal, normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * shn * (pow(nv, 2.4) * 1.6 + .10) * mix(.35, 1., vMat.w);
if (pat == 8.) { float sp = pow(max(0., 1. - abs(dt.r * 2. - 1.)), 3.) * pow(1. - nv, 3.) * .05; outgoingLight += vec3(sp) * vMat.w; }
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tkh-uber'; return m;
}
export function skin(map, bump) {
  const m = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.6, roughness: .52, metalness: 0, vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uKey: shared.key, uKeyC: shared.keyCol });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uKey, uKeyC;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; { float l = dot(diffuseColor.rgb, vec3(.3,.6,.1)); roughnessFactor = mix(.72, roughness, smoothstep(.01, .10, l)); }')
      .replace('#include <opaque_fragment>', `{ float nl = dot(normal, uKey); float wrap = clamp((nl + .42) / 1.42, 0., 1.) - clamp(nl, 0., 1.); outgoingLight += diffuseColor.rgb * uKeyC * wrap * vec3(.34, .10, .055) * vColor.g; }
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tkh-skin'; return m;
}
const eyes = new Map();
export function eye(iris) {     // 시선은 질감 자리를 밀어 움직인다(사람마다 재질 하나)
  const gaze = { value: new T.Vector2() }; const m = new T.MeshStandardMaterial({ map: eyeMap(iris), roughness: .06, metalness: 0, envMapIntensity: 1.1 }); m.userData.gaze = gaze.value;
  m.onBeforeCompile = s => { s.uniforms.uGaze = gaze; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uGaze;').replace('#include <map_fragment>', 'vec2 gz = vMapUv - uGaze; diffuseColor *= texture2D(map, gz);').replace('#include <opaque_fragment>', 'float lid = smoothstep(.98, .62, length(vMapUv - .5) * 2.); outgoingLight *= mix(.35, 1., lid) * mix(1., .58, smoothstep(.52, .78, vMapUv.y));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'tkh-eye'; return m;
}
function eyeMap(iris) {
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
