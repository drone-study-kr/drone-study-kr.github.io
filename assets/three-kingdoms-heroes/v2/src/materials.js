// 개선판 재질. 금속·비단·가죽·면은 질감 배열 한 장으로, 피부·눈·털은 저마다의 빛 계산으로 나눈다.
import * as T from 'three';
const N = 20;      // 0~15 원본 질감, 16 흠집과 손때, 17 큰 주름, 18 잔올, 19 살결·가죽결
export async function loadDetail(url, size) {
  const im = await new T.ImageLoader().loadAsync(url), S = size, c = document.createElement('canvas'); c.width = S; c.height = S * N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S * N);
  const d = new Uint8Array(g.getImageData(0, 0, S, S * N).data.buffer.slice(0)), t = new T.DataArrayTexture(d, S, S, N);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; c.width = 0; return t;
}
const TBN = `vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(UVX), s1 = dFdy(UVX); vec3 a_ = cross(q1, normal), b_ = cross(normal, q0); vec3 tx = a_ * s0.x + b_ * s1.x, ty = a_ * s0.y + b_ * s1.y; float md = max(dot(tx, tx), dot(ty, ty)); float kk = md > 0. ? inversesqrt(md) : 0.; tx *= kk; ty *= kk;`;
export function uber(detail, { fine = true, edge = true } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: 1, roughness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.tDetail = { value: detail };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _mat; varying vec4 vMat; varying vec2 vTUv; varying float vRestY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = _mat; vTUv = uv;').replace('#include <project_vertex>', 'vRestY = transformed.y;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment + `
#undef RE_Direct
#define RE_Direct RE_Direct_Uber
void RE_Direct_Uber( const in IncidentLight L, const in vec3 P, const in vec3 Nn, const in vec3 Vd, const in vec3 Nc, const in PhysicalMaterial material, inout ReflectedLight r ) { RE_Direct_Physical(L, P, Nn, Vd, Nc, material, r); if (skinK > .5) { float nl = dot(Nn, L.direction); vec3 w = vec3(.34, .15, .08); r.directDiffuse += (max((vec3(nl) + w) / ((1. + w) * (1. + w)), 0.) - max(nl, 0.)) * L.color * material.diffuseColor * RECIPROCAL_PI; } }`)
      .replace('#include <common>', `#include <common>
uniform sampler2DArray tDetail; varying vec4 vMat; varying vec2 vTUv; varying float vRestY;
float pk, pat, shn, metalK, clothK, leathK, skinK, wear; vec4 dt, mi, mw;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
pk = floor(vMat.z * 255. + .5); pat = floor(pk / 16. + .001); shn = (pk - pat * 16.) / 15.; dt = texture(tDetail, vec3(vTUv, pat));
metalK = smoothstep(.45, .65, vMat.x); leathK = (1. - metalK) * step(5.5, pat) * step(pat, 6.5); skinK = (1. - metalK) * (pat == 0. && shn < .01 && vMat.y > .4 ? 1. : 0.); clothK = (1. - metalK) * (1. - leathK) * (1. - skinK) * (pat == 8. || pat == 9. || pat == 10. || pat == 12. || pat == 15. ? 0. : 1.);
float edge = ${edge ? 'vColor.a * 2. - 1.' : '0.'};
vec4 sc = ${fine ? 'texture(tDetail, vec3(vTUv * vec2(1.7, 1.3), 16.))' : 'vec4(.5)'}, sc2 = texture(tDetail, vec3(vTUv * .23 + .37, 16.));
mw = ${fine ? 'texture(tDetail, vec3(vTUv * .21, 17.))' : 'vec4(.5)'}; ${fine ? 'mi = texture(tDetail, vec3(vTUv * (leathK > .5 ? 3.1 : skinK > .5 ? 2.6 : 5.3), leathK + skinK > .5 ? 19. : 18.));' : 'mi = vec4(.5);'}
float broc = 0.;
if (pat == 2.) { broc = smoothstep(.42, .62, dt.b); diffuseColor.rgb = mix(diffuseColor.rgb * mix(.66, 1.02, dt.b * 2.), mix(diffuseColor.rgb * 1.35, vec3(.58, .40, .16), .55), broc * .66); }
else if (pat == 12.) diffuseColor.rgb *= mix(.55, 1.36, dt.b);
else if (pat == 10.) diffuseColor.rgb *= mix(.66, 1.1, dt.b);
else diffuseColor.rgb *= mix(mix(.62, 1.08, dt.b), mix(.34, 1.10, smoothstep(.05, .75, dt.b)), metalK);
float grime = texture(tDetail, vec3(vTUv * .117, 0.)).b;
// 닳은 모서리는 밝은 쇠가 드러나고, 틈에는 묵은 때가 낀다
float cav = (1. - smoothstep(.10, .55, dt.b)) * .7 + clamp(-edge, 0., 1.) * .5 + (1. - vMat.w) * .45; wear = metalK * clamp(smoothstep(.10, .55, edge + (sc2.b - .5) * .9) * .85 + smoothstep(.74, .96, dt.b) * smoothstep(.45, .75, sc2.b) * .55, 0., 1.);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.5, vec3(.56, .53, .48), .35), wear * .55);
float soot = clamp(metalK * cav * (.55 + .6 * grime), 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.24, .19, .15), soot * .66);
diffuseColor.rgb *= 1. + clothK * (mi.b - .5) * .34 + leathK * (mi.b - .5) * .7; diffuseColor.rgb *= 1. + clothK * (mw.b - .5) * .30;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + .012, leathK * smoothstep(.15, .6, edge + (sc2.b - .5)) * .6);
{ float lu = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lu) * vec3(1.06, 1., .90), clothK * .20 + .04); } diffuseColor.rgb *= mix(.78, 1.08, grime); float dust = smoothstep(.55, .0, vRestY + grime * .30 - .10);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .13, .095), dust * .42);`)
      .replace('#include <roughnessmap_fragment>', `float smud = (sc2.b - .5) * .30 + (sc.b - .5) * .22;
float roughnessFactor = clamp(vMat.y + metalK * (.03 + smud * .8 + soot * .34 - wear * .12) + (1. - metalK) * ((grime - .5) * .20 + (mi.b - .5) * .18 * clothK) + dust * .28 - broc * .12 + (pat == 8. ? .24 : 0.) + leathK * (.10 - mi.b * .22), .12, 1.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(vMat.x * (1. - dust * .5) * (1. - soot * .55) + broc * .5, 0., 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ ${TBN.replaceAll('UVX', 'vTUv')}
  vec2 n2 = (dt.rg * 2. - 1.) * (pat == 12. ? .55 : 1.) + (sc.rg * 2. - 1.) * .13 * metalK + (mw.rg * 2. - 1.) * .30 * clothK + (mi.rg * 2. - 1.) * (.34 * clothK + .55 * leathK + .22 * skinK);
  n2 *= (faceDirection < 0. ? .6 : 1.); normal = normalize(normal * sqrt(max(1. - dot(n2, n2), .05)) + tx * n2.x + ty * n2.y); }`)
      .replace('#include <aomap_fragment>', `float ao = vMat.w * mix(.58, 1., min(dt.b * 1.5, 1.)); float aoV = pow(ao, 1.3);
reflectedLight.indirectDiffuse *= aoV; reflectedLight.indirectSpecular *= mix(aoV * aoV, 1., .08); reflectedLight.directDiffuse *= mix(.55, 1., vMat.w); reflectedLight.directSpecular *= mix(.28, 1., vMat.w) * (1. - soot * .5);
// 천은 쇠처럼 번득이지 않는다: 반사가 약하고 물든 빛을 띤다
vec3 ct = mix(vec3(1.), (diffuseColor.rgb * 2.2 + .13) * (.34 + shn * .9), clothK); reflectedLight.directSpecular *= ct; reflectedLight.indirectSpecular *= ct; reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(1.14, .96, .90), skinK);`)
      .replace('#include <opaque_fragment>', `float nv = 1. - abs(dot(normal, normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * shn * clothK * (pow(nv, 3.) * .9 + .015) * mix(.3, 1., vMat.w) * (.6 + .8 * mi.b);
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tkh2-uber' + fine + edge; return m;
}
// 피부: 빛이 살 속으로 번지는 만큼 빨강이 그늘 쪽으로 더 나아간다
const PH = T.ShaderChunk.lights_physical_pars_fragment;
export function skin(map, aux, detail) {
  const m = new T.MeshStandardMaterial({ map, bumpMap: aux, bumpScale: 2.2, roughness: 1, metalness: 0, vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.tDetail = { value: detail };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2DArray tDetail; float gThick, gOcc; vec3 gAlb;')
      .replace('#include <bumpmap_pars_fragment>', T.ShaderChunk.bumpmap_pars_fragment.replaceAll(').x', ').g'))
      .replace('#include <lights_physical_pars_fragment>', PH + `
#undef RE_Direct
#define RE_Direct RE_Direct_Skin
void RE_Direct_Skin( const in IncidentLight L, const in vec3 P, const in vec3 Nn, const in vec3 Vd, const in vec3 Nc, const in PhysicalMaterial material, inout ReflectedLight r ) {
  RE_Direct_Physical(L, P, Nn, Vd, Nc, material, r); float nl = dot(Nn, L.direction); vec3 w = vec3(.25, .12, .07) * (.75 + gThick * .5);
  vec3 sub = max((vec3(nl) + w) / ((1. + w) * (1. + w)), 0.) - max(nl, 0.); r.directDiffuse += sub * L.color * gAlb * RECIPROCAL_PI * mix(.6, 1., gOcc);
  float back = pow(clamp(dot(-Vd, L.direction) * .5 + .5, 0., 1.), 3.) * smoothstep(.55, .95, gThick); r.directDiffuse += L.color * gAlb * vec3(.9, .22, .10) * back * .05; }`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 ax_ = texture2D(bumpMap, vBumpMapUv); gThick = ax_.b; gOcc = vColor.g;')
      .replace('#include <roughnessmap_fragment>', 'vec4 mi = texture(tDetail, vec3(vMapUv * vec2(21., 19.), 19.)); float roughnessFactor = clamp(ax_.r * 1.12 + .02 + (mi.b - .5) * .24, .34, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ ${TBN.replaceAll('UVX', 'vMapUv')} float fd = smoothstep(2.6, .7, length(vViewPosition)); vec2 n2 = (mi.rg * 2. - 1.) * .30 * fd; normal = normalize(normal + tx * n2.x + ty * n2.y); } gAlb = diffuseColor.rgb;`)
      .replace('#include <opaque_fragment>', `outgoingLight -= reflectedLight.indirectSpecular * (1. - .42 * vColor.g) + reflectedLight.directSpecular * .28; outgoingLight += diffuseColor.rgb * vec3(.55, .42, .36) * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 4.) * .20 * vColor.g;
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tkh2-skin'; return m;
}
// 눈: 홍채는 눈알 위의 '방향'으로 그린다. 두 눈이 저마다 같은 한 점을 향해 돈다
export function eye(iris, hr = [1, 0, 0, 0, 1, 0, 0, 0, 1]) {
  const gz = { value: [new T.Vector3(0, 0, 1), new T.Vector3(0, 0, 1)] }, lid = { value: 0 }; const m = new T.MeshStandardMaterial({ roughness: .5, metalness: 0, envMapIntensity: 1 }); m.defines = { USE_UV: '' }; m.userData.gaze = gz.value; m.userData.lid = lid;
  m.onBeforeCompile = s => { s.uniforms.uG = gz; s.uniforms.uHR = { value: new T.Matrix3().set(...hr) }; s.uniforms.uIris = { value: new T.Color(iris) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAx, vAy, vAz; uniform mat3 uHR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAx = normalMatrix * (uHR * vec3(1.,0.,0.)); vAy = normalMatrix * (uHR * vec3(0.,1.,0.)); vAz = normalMatrix * (uHR * vec3(0.,0.,1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAx, vAy, vAz; uniform vec3 uG[2], uIris; float gWet, gCor, gLim, gRim; vec3 gNd;
float h1(float n){ return fract(sin(n * 91.345) * 47453.54); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = h1(i.x + i.y*57.), b = h1(i.x + 1. + i.y*57.), c = h1(i.x + (i.y+1.)*57.), d = h1(i.x + 1. + (i.y+1.)*57.); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }`)
      .replace('#include <map_fragment>', `gWet = step(1.5, vUv.y); float left = gWet > .5 ? 0. : step(1.5, vUv.x); vec2 q = (vec2(vUv.x - 2. * left, vUv.y) - .5) * 2.; float el = length(q) * 1.39626; vec3 d = vec3(q / max(length(q), 1e-5) * sin(el), cos(el)); gNd = d; vec3 g = left > .5 ? uG[1] : uG[0];
vec3 rx = normalize(cross(vec3(0.,1.,0.), g)), ry = cross(g, rx); vec2 e = vec2(dot(d, rx), dot(d, ry)); vec3 Vh = normalize(vec3(dot(vViewPosition, normalize(vAx)), dot(vViewPosition, normalize(vAy)), dot(vViewPosition, normalize(vAz)))); float c0 = dot(d, g); float r0 = length(e);
// 각막 아래로 가라앉은 홍채: 보는 쪽에 따라 조금 밀린다
const float RI = .475; vec2 par = vec2(dot(Vh, rx), dot(Vh, ry)) * .10 * smoothstep(RI, .25, r0); vec2 ei = e - par; float r = length(ei) / RI, a = atan(ei.y, ei.x); if (c0 < 0.) r = 9.; gCor = smoothstep(1.10, .98, r0 / RI) * step(0., c0);
vec3 scl = mix(vec3(.66, .59, .53), vec3(.60, .40, .33), smoothstep(.55, 1.05, length(d.xy) ) * .8); float ve = vn(vec2(a * 9. + vn(vec2(r0 * 9., a * 3.)) * 2.4, r0 * 3.)); scl = mix(scl, vec3(.52, .16, .11), smoothstep(.70, .95, ve) * .30 * smoothstep(.45, .95, r0));
float fb = vn(vec2(a * 22., r * 3.)) * .6 + vn(vec2(a * 51., r * 6.)) * .4; vec3 ir = uIris * mix(.55, 2.3, fb) * mix(1.25, .8, r); ir = mix(ir, uIris * 2.6 + vec3(.04, .02, 0.), smoothstep(.62, .40, r) * .45); ir *= 1. - .78 * smoothstep(.76, 1.0, r); ir *= mix(.45, 1.15, smoothstep(.75, -.55, ei.y / RI));
float pu = smoothstep(.36, .40, r + (fb - .5) * .03); ir *= pu; gLim = smoothstep(.90, 1.10, r); vec3 col = mix(ir, scl, gLim);
if (gWet > .5) col = vec3(.50, .24, .19); diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gWet > .5 ? .10 : mix(.24, .045, gCor);')
      .replace('#include <normal_fragment_maps>', `if (gWet < .5) { vec3 g = vUv.x > 1.5 ? uG[1] : uG[0]; vec3 nh = normalize(gNd + (gNd - g * dot(gNd, g)) * .62 * gCor); normal = normalize(nh.x * normalize(vAx) + nh.y * normalize(vAy) + nh.z * normalize(vAz)); }`)
      .replace('#include <opaque_fragment>', `float sh = 1.; if (gWet < .5) { vec2 q = (vec2(vUv.x > 1.5 ? vUv.x - 2. : vUv.x, vUv.y) - .5) * 2.; sh = mix(.30, 1., smoothstep(.34, -.02, q.y)) * mix(.45, 1., smoothstep(.98, .52, abs(q.x))); } outgoingLight = totalDiffuse * sh + totalSpecular * mix(.55, 1., sh) * (gWet > .5 ? .8 : 1.);
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'tkh2-eye'; return m;
}
// 털: 굵은 다발, 중간 갈래, 잔털을 붓으로 그린 한 장을 리본에 입힌다
const ATL = new Map();
export function hairAtlas(S = 1024) {
  if (ATL.has(S)) return ATL.get(S); const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(4711), K = 8, W = S / K; g.clearRect(0, 0, S, S); g.lineCap = 'round';
  for (let k = 0; k < K; k++) { const ty = k < 3 ? 0 : k < 6 ? 1 : 2, n = [84, 30, 7][ty], x0 = k * W, tip = [.30, .16, .5][ty], wv = (R() - .5) * .10;
    for (let i = 0; i < n; i++) { const u = (i + R()) / n * 2 - 1, a = u * .86 * (ty === 2 ? .8 : 1), end = (ty === 2 ? .55 + R() * .45 : 1 - Math.abs(u) ** 1.5 * .35 - R() * (ty ? .34 : .26)), bow = (R() - .5) * .16, ph = R() * 6.28, br = Math.round(90 + R() * 165), cut = .015 + R() * .05 + Math.abs(u) ** 2 * .07; const N = 26, lw = S / 1024 * (ty === 2 ? 1.7 : 1.1 + R() * 1.7); let px, py;
      for (let j = 0; j <= N; j++) { const v = cut + (end - cut) * j / N, s = v, x = x0 + W * (.5 + .47 * (a * (1 - s) + a * tip * s + bow * Math.sin(s * 3.1) + .035 * Math.sin(s * 9 + ph) + wv * s * s)), y = S * (1 - v * .995) - 1; if (j) { const t = j / N; g.strokeStyle = `rgba(${br},${br},${br},${(1 - t ** 6) * (.75 + .25 * R())})`; g.lineWidth = lw * (1.25 - t * .95); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); } px = x; py = y; } } }
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.premultiplyAlpha = false; ATL.set(S, t); return t;
}
export function hair(atlas) {
  const m = new T.MeshStandardMaterial({ map: atlas, vertexColors: true, side: T.DoubleSide, roughness: .5, metalness: 0, envMapIntensity: .7, alphaTest: .22, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvec3 gT, gHc; float gVar, gRoot;')
      .replace('#include <lights_physical_pars_fragment>', PH + `
#undef RE_Direct
#define RE_Direct RE_Direct_Hair
void RE_Direct_Hair( const in IncidentLight L, const in vec3 P, const in vec3 Nn, const in vec3 Vd, const in vec3 Nc, const in PhysicalMaterial material, inout ReflectedLight r ) {
  float nl = clamp(dot(Nn, L.direction) * .6 + .4, 0., 1.); vec3 H = normalize(L.direction + Vd); vec3 t1 = normalize(gT + Nn * (.10 + (gVar - .5) * .30)), t2 = normalize(gT - Nn * (.16 + (gVar - .5) * .30)); float a = dot(t1, H), b = dot(t2, H); float sa = sqrt(max(1. - a * a, 0.)), sb = sqrt(max(1. - b * b, 0.));
  r.directDiffuse += nl * nl * L.color * gHc * RECIPROCAL_PI * 1.05; r.directSpecular += nl * L.color * (pow(sa, 120.) * vec3(.016, .015, .0145) + pow(sb, 24.) * (gHc * 1.2 + .001) * .40) * gRoot * (.35 + gVar); }`)
      .replace('#include <map_fragment>', `vec4 tx_ = texture2D(map, vMapUv); vec2 dx = dFdx(vMapUv) * 1024., dy = dFdy(vMapUv) * 1024.; float mp = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a = tx_.a * (1. + mp * .22); gVar = tx_.a > .01 ? tx_.r : .5;`)
      .replace('#include <color_fragment>', 'gRoot = vColor.a; diffuseColor.rgb = vColor.rgb * mix(.55, 1.55, gVar) * mix(.45, 1., gRoot); gHc = diffuseColor.rgb;')
      .replace('#include <normal_fragment_maps>', `{ gT = normalize(vTangent); vec3 V_ = normalize(vViewPosition); if (dot(normal, V_) < 0.) normal = -normal; }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = reflectedLight.directDiffuse + reflectedLight.directSpecular + reflectedLight.indirectDiffuse * mix(.35, 1., gRoot) + reflectedLight.indirectSpecular * .06 * gRoot;\n#include <opaque_fragment>');
  }; m.defines = { ...m.defines, USE_TANGENT: '' }; m.customProgramCacheKey = () => 'tkh2-hair'; return m;
}
export const setKeyLight = () => { };      // 원본과 부르는 법을 맞춘다(개선판은 그림자를 받은 빛을 바로 쓴다)

// 말의 몸 털. 결은 털이 눕는 방향(접선)을 따르고, 윤기는 결을 가로질러 띠로 흐른다. 껍질(sh)은 가까이서 털끝의 깊이를 만든다
let FUR = new Map();
export function furMaps(S = 512) {
  if (FUR.has(S)) return FUR.get(S); const R = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(9091), mk = f => { const c = document.createElement('canvas'); c.width = c.height = S; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }, k = S / 512;
  const strand = mk(g => { g.fillStyle = 'rgb(112,112,112)'; g.fillRect(0, 0, S, S); g.lineCap = 'round'; for (let i = 0; i < 9000; i++) { const x = R() * S, y = R() * S, l = (26 + R() * 74) * k, b = Math.round(40 + R() * 190), w = (i < 1400 ? 3.2 + R() * 3 : .8 + R() * 1.5) * k, d = (R() - .5) * 13 * k, a = i < 1400 ? .20 : .55; for (const ox of [0, x < 14 * k ? S : x > S - 14 * k ? -S : 0]) for (const oy of [0, y + l > S ? -S : 0]) { if (!ox && !oy || ox || oy) { g.strokeStyle = `rgba(${b},${b},${b},${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + d * .2, y + oy + l * .5, x + ox + d, y + oy + l); g.stroke(); } if (!ox && !oy) break; } } });
  const dots = mk(g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); for (let i = 0; i < 15000; i++) { const x = R() * S, y = R() * S, b = Math.round(70 + R() * 185), r = (1.1 + R() * 1.3) * k; g.fillStyle = `rgb(${b},${b},${b})`; for (const ox of [0, x < 4 ? S : x > S - 4 ? -S : 0]) for (const oy of [0, y < 4 ? S : y > S - 4 ? -S : 0]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill(); } } });
  const o = { strand, dots }; FUR.set(S, o); return o;
}
export function coat(maps, shells = 0) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, ...(shells ? { alphaTest: .30, alphaToCoverage: true } : {}) }); m.defines = { USE_TANGENT: '', USE_UV: '', ...(shells ? { SHELL: '' } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tS: { value: maps.strand }, tD: { value: maps.dots } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _rst; varying vec3 vR, vRN; varying float vH; varying vec3 vF;\n#ifdef SHELL\nattribute float sh;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = _rst.xyz * 2.5; vRN = normal; vF = tangent.xyz; vH = 0.;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef SHELL\nvH = sh; transformed += normalize(objectNormal) * uv.x * sh * .80 + normalize(objectTangent) * uv.x * sh * sh * 1.1;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tS, tD; varying vec3 vR, vRN, vF; varying float vH; vec3 gT, gC; float gV, gG;
vec2 furUV(vec3 p, vec3 n, vec3 f){ vec3 a = abs(n); if (a.x > max(a.y, a.z) * .85) { return abs(f.y) > .72 ? vec2(p.z, -p.y) : vec2(p.y * .95 - p.z * .30, -p.z * .95 - p.y * .30); } if (a.y > a.z) return vec2(p.x, -p.z); return vec2(p.x, -p.y); }`)
      .replace('#include <lights_physical_pars_fragment>', PH + `
#undef RE_Direct
#define RE_Direct RE_Direct_Coat
void RE_Direct_Coat( const in IncidentLight L, const in vec3 P, const in vec3 Nn, const in vec3 Vd, const in vec3 Nc, const in PhysicalMaterial material, inout ReflectedLight r ) {
  if (gG < .5) { RE_Direct_Physical(L, P, Nn, Vd, Nc, material, r); return; }
  float nl = dot(Nn, L.direction), w = clamp((nl + .16) / 1.16, 0., 1.); vec3 H = normalize(L.direction + Vd); float a = dot(normalize(gT + Nn * (.10 + (gV - .5) * .55)), H), b = dot(normalize(gT - Nn * (.14 - (gV - .5) * .55)), H); float sa = sqrt(max(1. - a * a, 0.)), sb = sqrt(max(1. - b * b, 0.)), k = smoothstep(-.05, .35, nl);
  r.directDiffuse += w * L.color * gC * RECIPROCAL_PI; r.directSpecular += k * L.color * (pow(sa, 60.) * vec3(.040, .036, .032) + pow(sb, 14.) * (gC * .9 + .004) * .46) * (.25 + 1.1 * gV); }`)
      .replace('#include <color_fragment>', `float fl = 1. - step(.5, vUv.y), eyeK = step(1.5, vUv.y); gG = fl; vec2 fu = furUV(vR, normalize(vRN), normalize(vF)); float s1 = texture2D(tS, fu / .17).r, s2 = texture2D(tS, fu / .61 + .37).r, s3 = texture2D(tS, fu * vec2(.55, .28) + .11).r; gV = clamp(s1 * .62 + s2 * .38, 0., 1.); float ao = vColor.a;
diffuseColor.rgb = vColor.rgb; if (fl > .5) { float lu = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lu) * vec3(1.15, 1., .88), .26) * .78; diffuseColor.rgb *= mix(.50, 1.52, gV) * mix(.92, 1.08, s3); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.0, .82), smoothstep(.5, .8, gV) * .5); float dust = smoothstep(.62, .0, vR.y + s2 * .22 - .06); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .145, .10), dust * .40); } if (eyeK > .5) diffuseColor.rgb = vec3(.012, .007, .005);
#ifdef SHELL
if (fl < .5) discard; float d1 = texture2D(tD, fu / .36).r, cl_ = texture2D(tD, fu / 1.9 + .2).r * .5 + s2 * .5; float hh = d1 * (.62 + .55 * cl_); diffuseColor.a = smoothstep(vH * .92 - .10, vH * .92 + .16, hh) * (1. - vH * .25); diffuseColor.rgb *= mix(.62, 1.22, vH);
#else
diffuseColor.a = 1.; diffuseColor.rgb *= fl > .5 && uShell > .5 ? .86 : 1.;
#endif
gC = diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = eyeK > .5 ? .16 : fl > .5 ? mix(.66, .46, gV) : .55;')
      .replace('#include <normal_fragment_maps>', `gT = normalize(vTangent); { vec3 B_ = normalize(cross(normal, gT)); float e = 1.1 / 512.; float dx = texture2D(tS, fu / .17 + vec2(e, 0.)).r - s1; normal = normalize(normal + B_ * dx * -1.1 * fl); gT = normalize(gT + B_ * (s2 - .5) * .55); }`)
      .replace('#include <aomap_fragment>', 'float aV = pow(ao, 1.2); reflectedLight.indirectDiffuse *= aV; reflectedLight.indirectSpecular *= aV * (fl > .5 ? .40 : 1.); reflectedLight.directDiffuse *= mix(.55, 1., ao); reflectedLight.directSpecular *= mix(.3, 1., ao);')
      .replace('#include <opaque_fragment>', `if (fl > .5) { float nv = 1. - abs(dot(normal, normalize(vViewPosition))); outgoingLight += gC * (pow(nv, 2.6) * .24) * mix(.3, 1., ao) * (.5 + gV); }
#include <opaque_fragment>`).replace('uShell > .5', 'false');
  }; m.customProgramCacheKey = () => 'tkh2-coat' + (shells ? 1 : 0); return m;
}
