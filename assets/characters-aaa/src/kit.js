/* 공용 인물 생성기 · three.js 쪽. 재질 하나, 결 아틀라스 하나, 얼굴 아틀라스 한 장(16칸)을 모두가 함께 쓴다 */
import { makeTiles, TILE } from './tiles.js';
import { MODE } from './geo.js';
const VERT_HEAD = `attribute vec4 aMat; attribute vec4 aWx; attribute vec2 aHs; varying vec3 vRest; varying vec3 vRn; varying vec2 vKuv; flat varying vec4 vMat; varying vec4 vWx; varying vec2 vHs;\n`;
const FRAG_HEAD = `precision highp sampler2DArray; uniform sampler2DArray uTiles; uniform sampler2D uFace; uniform sampler2D uDecal; uniform float uWeather; uniform float uUnit; varying vec3 vRest; varying vec3 vRn; varying vec2 vKuv; flat varying vec4 vMat; varying vec4 vWx; varying vec2 vHs; float kSkin; float kRough; float kMetal; vec2 kDh;
vec4 kTri(vec3 p, vec3 w, float l) { return texture(uTiles, vec3(p.zy, l)) * w.x + texture(uTiles, vec3(p.xz, l)) * w.y + texture(uTiles, vec3(p.xy, l)) * w.z; }
`;
const FRAG_MAIN = `
{ int md = int(vMat.w + .5); float ly = vMat.x; kSkin = (md == 0 || md == 3) ? 1. : 0.; kRough = vMat.y; kMetal = vMat.z; kDh = vec2(0.); vec3 w = pow(abs(normalize(vRn)), vec3(5.)); w /= w.x + w.y + w.z; float bump = .0011; vec4 t; vec3 px = dFdx(vRest), py = dFdy(vRest);
  if (md == 0) diffuseColor.rgb *= texture2D(uFace, vKuv).rgb; if (md == 5) { vec4 f = texture2D(uDecal, vKuv); if (f.a < .5) discard; diffuseColor.rgb *= f.rgb / max(f.a, .5); }
  if (md == 1) { t = texture(uTiles, vec3(vKuv, ly)); vec2 g = (t.rg * 2. - 1.); kDh = vec2(dot(g, dFdx(vKuv)), dot(g, dFdy(vKuv))) * .012; }
  else if (md != 4 && md != 5) { float sc = md == 2 ? (ly == 6. ? 3.4 : ly == 7. ? 7. : ly == 1. || ly == 3. ? 9. : 5.) : 16.; vec3 q = vRest * sc; float l = md == 2 ? ly : 14.; vec4 a = texture(uTiles, vec3(q.zy, l)), b = texture(uTiles, vec3(q.xz, l)), c = texture(uTiles, vec3(q.xy, l)); t = a * w.x + b * w.y + c * w.z; vec3 g = vec3((b.r * 2. - 1.) * w.y + (c.r * 2. - 1.) * w.z, (a.g * 2. - 1.) * w.x + (c.g * 2. - 1.) * w.z, (a.r * 2. - 1.) * w.x + (b.g * 2. - 1.) * w.y); kDh = vec2(dot(g, px), dot(g, py)) * (md == 2 ? (ly == 6. ? .055 : .045) * (ly == 7. ? .6 : 1.) : .020); }
  else t = vec4(.5, .5, .784, .5);
  diffuseColor.rgb *= t.b * 1.275; kRough = clamp(kRough + (t.a - .502), .04, 1.);
  /* 낡음: 진흙 · 그을음 · 젖음 · 해짐과 벗겨짐. 세기는 uWeather 하나로 0~1 */
  float W = uWeather; if (W > .001 && dot(abs(vWx), vec4(1.)) > 0.) {
    vec3 s = vRest + vec3(vHs.y * 7.13, vHs.y * 3.71, vHs.y * 5.17); vec4 g1 = kTri(s * 1.9, w, 16.), g2 = kTri(s * 5.3 + .37, w, 16.); float metalK = step(.0, vWx.w) * step(vMat.z, 2.); bool hard = vWx.w > 0. && vMat.w < 4.5 && (vMat.x == 5. || vMat.x == 0. || vMat.x == 6. || vMat.x == 7.) ; float wear = abs(vWx.w) * W;
    if (vWx.w > 0. && !hard && md != 5) { /* 천: 밑단 올 풀림과 구멍, 바램 */ float e = vHs.x * 1.0 + (g2.a - .5) * .75 + (g1.a - .5) * .35; if (vHs.x < .999 && e < wear * .66 - .46) discard; if (g1.a * .55 + g2.a * .45 > 1.02 - wear * .17) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))) * 1.06, wear * .22 * g1.r); }
    if (hard) { /* 금속과 칠: 긁힌 선, 벗겨진 도색, 눌린 얼룩 */ float sc = smoothstep(.25, .7, g2.b + g1.b * .6) * min(1., wear), ch = smoothstep(1.06 - wear * .26, 1.10 - wear * .24, g2.a * .6 + g1.a * .5); vec3 bare = vMat.z > .5 ? vec3(.62, .60, .56) : vec3(.34, .32, .30), rust = vec3(.16, .075, .035); diffuseColor.rgb = mix(diffuseColor.rgb, mix(bare, rust, g1.r * .75), max(ch, sc * .85)); kMetal = mix(kMetal, .85, max(ch * .7, sc * .8)); kRough = mix(kRough, .42 + .35 * g1.r, max(ch, sc)); kRough = clamp(kRough + (g1.r - .4) * .35 * min(1., wear), .08, 1.); diffuseColor.rgb *= 1. - .35 * min(1., wear) * g1.r * vMat.z; kDh += vec2(dFdx(ch), dFdy(ch)) * -.0006; }
    float soot = smoothstep(.95 - vWx.y * W * .85, 1.35 - vWx.y * W * .7, g1.r * .8 + g2.r * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .016, .015), soot * .82); kRough = mix(kRough, .94, soot * .7); kMetal *= 1. - soot * .7;
    float m0 = vWx.x * W, mud = smoothstep(1.02 - m0 * 1.0, 1.16 - m0 * .95, g1.g * .55 + g2.g * .45 + m0 * .16 + g1.r * .12); vec3 mc = mix(vec3(.115, .078, .048), vec3(.23, .168, .108), g2.r); diffuseColor.rgb = mix(diffuseColor.rgb, mc, mud * .93); kRough = mix(kRough, .97, mud); kMetal *= 1. - mud; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.80, .70, .58), (1. - mud) * clamp(m0 * .8, 0., .8)); kDh += vec2(dFdx(mud), dFdy(mud)) * .0013;
    float wet = smoothstep(.80 - vWx.z * W * .95, 1.12 - vWx.z * W * .85, g1.r * .85 + g2.g * .18 + .05); diffuseColor.rgb *= mix(1., md == 0 || md == 3 ? .86 : .50, wet); kRough = mix(kRough, kSkin > .5 ? .42 : vMat.z > .5 ? .2 : .42, wet * wet * .85); kDh *= 1. - wet * .45;
  } kDh *= uUnit; }
`;
const SSS = `
void RE_Direct_Kit(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  if (kSkin > .5) { float n = dot(geometryNormal, directLight.direction); vec3 w = vec3(.42, .16, .08), q = clamp((n + w) / (1. + w), 0., 1.); q *= q; vec3 add = max(q - vec3(saturate(n)), 0.); reflectedLight.directDiffuse += add * directLight.color * BRDF_Lambert(material.diffuseContribution) * vec3(1.05, .62, .5); }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Kit
`;
export function makeMaterial(T, tiles, faceTex, uniforms) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.uTiles = { value: tiles }; s.uniforms.uFace = { value: faceTex }; s.uniforms.uDecal = { value: uniforms.decal }; s.uniforms.uWeather = uniforms.weather; s.uniforms.uUnit = uniforms.unit || { value: 1 };
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vRn = normal; vKuv = uv; vMat = aMat; vWx = aWx; vHs = aHs;');
    s.fragmentShader = FRAG_HEAD + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_MAIN)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMetal;')
      .replace('#include <normal_fragment_maps>', `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1); vec2 dh = kDh; float far = smoothstep(1.5, 9., length(vViewPosition) / uUnit); dh *= 1. - far * .6; vec3 gr = sign(dt) * (dh.x * R1 + dh.y * R2); normal = normalize(abs(dt) * normal - gr * faceDirection); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1.05, 0.) * 1.3;')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + (parseInt(T.REVISION) < 181 ? SSS.replace('diffuseContribution', 'diffuseColor') : SSS));
  }; m.customProgramCacheKey = () => 'usan-character-1'; return m;
}
export function makeTileTexture(T, N) { const t = makeTiles(N), x = new T.DataArrayTexture(t.data, N, N, t.layers); x.format = T.RGBAFormat; x.type = T.UnsignedByteType; x.wrapS = x.wrapT = T.RepeatWrapping; x.minFilter = T.LinearMipmapLinearFilter; x.magFilter = T.LinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x; }
export function toGeometry(T, a) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a.position, 3)); g.setAttribute('normal', new T.BufferAttribute(a.normal, 3)); g.setAttribute('uv', new T.BufferAttribute(a.uv, 2)); g.setAttribute('color', new T.BufferAttribute(a.color, 3)); g.setAttribute('aMat', new T.BufferAttribute(a.aMat, 4)); g.setAttribute('aWx', new T.BufferAttribute(a.aWx, 4)); g.setAttribute('aHs', new T.BufferAttribute(a.aHs, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(a.skinIndex, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(a.skinWeight, 4)); g.setIndex(new T.BufferAttribute(a.index, 1)); return g; }
/* 작은 스튜디오 반사: 바깥 그림 없이 하늘·땅·창 */
export function studio(T, renderer) { const s = new T.Scene(), c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#b9c6d6'); g.addColorStop(.48, '#8b8f94'); g.addColorStop(.52, '#6a635b'); g.addColorStop(1, '#4a443e'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.filter = 'blur(5px)'; x.fillRect(150, 18, 34, 30); x.fillStyle = '#cdd9ea'; x.fillRect(40, 26, 20, 34); const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; const p = new T.PMREMGenerator(renderer), r = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return r; }

/* 뼈 행렬을 자세 풀이가 직접 채우는 뼈대 */
export function makePoseSkeleton(T, n) { const bones = Array.from({ length: n }, () => new T.Bone()); const k = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); k.update = function () { if (this.boneTexture) this.boneTexture.needsUpdate = true; }; return k; }
/* 휘장 아틀라스: 방패 문양·완장·계급장 */
export function paintDecals(x, X, Y, S) {
  const c = S / 4, at = (i, f) => { x.save(); x.beginPath(); x.rect(X + (i % 4) * c, Y + Math.floor(i / 4) * c, c, c); x.clip(); x.translate(X + (i % 4 + .5) * c, Y + (Math.floor(i / 4) + .5) * c); x.scale(c / 2 * .94, c / 2 * .94); f(); x.restore(); }; x.clearRect(X, Y, S, S);
  const bolt = (r, n) => { for (let k = 0; k < n; k++) { x.save(); x.rotate(k * Math.PI * 2 / n + r); x.beginPath(); x.moveTo(.10, .28); x.lineTo(.02, .52); x.lineTo(.09, .50); x.lineTo(-.02, .84); x.lineTo(.0, .58); x.lineTo(-.07, .60); x.closePath(); x.fill(); x.restore(); } }, wing = s => { for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(s * (.40 + k * .02), -.34 - k * .085, .30 - k * .025, .045, s * (-.35 - k * .05), 0, 7); x.fill(); } for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(s * (.40 + k * .02), .34 + k * .085, .30 - k * .025, .045, s * (.35 + k * .05), 0, 7); x.fill(); } };
  const base = ['#8c2018', '#1f3f5c', '#7c1f22', '#3d3a24'], ink = ['#d9b25a', '#d8cba0', '#e0c472', '#c98a3a'];
  for (let i = 0; i < 4; i++) at(i, () => { x.fillStyle = base[i]; x.fillRect(-1.1, -1.1, 2.2, 2.2); x.fillStyle = x.strokeStyle = ink[i]; x.lineWidth = .05; x.strokeRect(-.93, -.95, 1.86, 1.90); if (i === 0) { wing(1); wing(-1); bolt(0, 2); } if (i === 1) { bolt(Math.PI / 4, 4); x.lineWidth = .06; x.beginPath(); x.arc(0, 0, .30, 0, 7); x.stroke(); } if (i === 2) { bolt(0, 8); } if (i === 3) { for (const s of [1, -1]) { x.lineWidth = .07; x.beginPath(); x.arc(s * .95, 0, .62, Math.PI * (s > 0 ? .62 : -.38), Math.PI * (s > 0 ? 1.38 : .38)); x.stroke(); } wing(1); wing(-1); } });
  at(4, () => { x.fillStyle = '#e4e0d6'; x.beginPath(); x.arc(0, 0, .98, 0, 7); x.fill(); x.fillStyle = '#b3211d'; x.fillRect(-.19, -.60, .38, 1.2); x.fillRect(-.60, -.19, 1.2, .38); });
  const chev = (n) => { x.fillStyle = '#2c3022'; x.beginPath(); x.moveTo(0, -.98); x.lineTo(.96, -.35); x.lineTo(.96, n > 1 ? .95 : .30); x.lineTo(0, n > 1 ? .55 : -.25); x.lineTo(-.96, n > 1 ? .95 : .30); x.lineTo(-.96, -.35); x.closePath(); x.fill(); x.strokeStyle = '#b6ab7c'; x.lineWidth = .20; x.lineJoin = 'miter'; for (let k = 0; k < n; k++) { x.beginPath(); x.moveTo(-.84, -.02 + k * .34); x.lineTo(0, -.58 + k * .34); x.lineTo(.84, -.02 + k * .34); x.stroke(); } };
  at(5, () => chev(3)); at(6, () => chev(1)); at(7, () => { x.fillStyle = '#c3a75c'; x.fillRect(-.8, -.42, 1.6, .84); x.fillStyle = '#8f7838'; x.fillRect(-.8, .30, 1.6, .12); });
}
