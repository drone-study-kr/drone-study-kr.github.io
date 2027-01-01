/* 황금시간대 하늘과 공기. 해는 병력의 뒤쪽에 낮게 떠 있다(역광). 안개·하늘·먼지·풀이 같은 해와 같은 안개 식을 쓴다 */
import { STP } from './terrain.js';
const EL = 8.2 * Math.PI / 180, AZ = .34;
export const SUN = [Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL)];
export const SUN_COL = [1.0, .60, .285];
const v3 = a => `vec3(${a.map(v => v.toFixed(5)).join(', ')})`;
export const AIR = STP + `
const vec3 kSun = ${v3(SUN)}; const vec3 kSunCol = ${v3(SUN_COL)};
vec3 airBase(vec3 d) { float s = dot(normalize(vec3(d.x, 0., d.z) + 1e-5), normalize(vec3(kSun.x, 0., kSun.z))), g = .5 + .5 * s; vec3 hz = mix(vec3(.185, .175, .235), vec3(.80, .375, .150), pow(g, 2.1)); return hz; }
vec3 airGlow(vec3 d) { float m = max(dot(d, kSun), 0.); return kSunCol * (pow(m, 9.) * .26 + pow(m, 60.) * .46 + pow(m, 520.) * 1.5); }
vec3 airColor(vec3 d) { vec3 q = normalize(vec3(d.x, max(d.y, 0.) * .5, d.z)); return airBase(q) * .74 + airGlow(d) * .50; }
float airAmount(float dist, float y) { float h = exp(-max(y, 0.) * .020); return 1. - exp(-dist * .0013 * h - pow(dist * .0021, 2.) * h); }`;
/* three.js 의 안개 조각을 바꿔 끼운다: 모든 재질이 같은 공기 속에 있다 */
export function patchFog(T) {
  const C = T.ShaderChunk; C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAirV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvAirV = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vAirV;\n' + AIR + '\n#endif'; C.fog_fragment = '#ifdef USE_FOG\n{ float aD = length(vAirV); vec3 aN = vAirV / aD; gl_FragColor.rgb = mix(gl_FragColor.rgb, airColor(aN), airAmount(aD, cameraPosition.y * .5 + (cameraPosition.y + vAirV.y) * .5)); }\n#endif';
}
const NOISE = `float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }`;
const SKY = `${AIR}\n${NOISE}
uniform float uT; uniform float uDisc; varying vec3 vD;
float ridge(float a, float f, float s) { float w = fbm(vec2(a * f * .6 + s, s * 1.7)), q = a * f + s + w * 1.9; return fbm(vec2(q, s * 3.1)) * .80 + .16 * n2(vec2(a * f * .45 + s, 3.)) + .07 * fbm(vec2(a * f * 9. + s, 7.)); }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 hz = airBase(d), zen = vec3(.050, .098, .205); float t = pow(clamp(y * 1.55, 0., 1.), .55); vec3 c = mix(hz * .98, zen, t); c = mix(c, vec3(.46, .235, .215) * .8, .35 * exp(-pow((y - .16) / .13, 2.)));
  c += airGlow(d) * (1. - .45 * t);
  /* 새털구름: 해 쪽은 금빛, 반대쪽은 옅은 보랏빛 */
  if (d.y > .015) { vec2 p = d.xz / (d.y + .16); vec2 q = p * vec2(.55, 1.5) + vec2(uT * .004, uT * .0015); float w = fbm(q * .8 + 3.), cl = fbm(q * 1.6 + vec2(w * 1.8, w * .7)), m = stp(.50, .80, cl + .12 * w) * stp(.015, .11, d.y) * (1. - stp(.55, .95, d.y)); float s = pow(max(dot(d, kSun), 0.), 3.); vec3 lit = mix(vec3(.34, .235, .285), vec3(1.25, .60, .255), s * .8 + .2 * stp(-.2, .9, dot(normalize(d.xz), normalize(kSun.xz)))); c = mix(c, lit, m * .62); }
  /* 겹겹의 먼 산줄기 */
  float a = atan(d.x, -d.z); if (d.y < .125) for (int i = 0; i < 3; i++) { float fi = float(i), H = (.098 - .024 * fi) * (.35 + ridge(a, 3.2 + 2.3 * fi, 7. + fi * 13.)) * (1. - .25 * fi); float e = .0016; float k = stp(H + e, H - e, d.y); vec3 far = mix(vec3(.10, .085, .125), airColor(vec3(d.x, 0., d.z)), .80 - .17 * fi); c = mix(c, far, k); }
  c += kSunCol * uDisc * stp(.99994, .99998, dot(d, kSun)) * 34.;
  gl_FragColor = vec4(c, 1.); }`;
export function makeSky(T) { const u = { uT: { value: 0 }, uDisc: { value: 1 } }, m = new T.Mesh(new T.SphereGeometry(900, 48, 32), new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: SKY })); m.frustumCulled = false; /* 맨 나중에: 사람과 땅이 가린 곳은 셈하지 않는다 */ m.renderOrder = 1; m.u = u; return m; }
/* 하늘 빛을 재질의 환경광으로: 아래 반쪽은 마른 풀이 되비추는 빛 */
export function skyEnv(T, renderer) { const s = new T.Scene(), sky = makeSky(T); sky.u.uDisc.value = 0; sky.material.depthTest = false; sky.geometry = new T.SphereGeometry(5, 48, 32); s.add(sky); const g = new T.Mesh(new T.CircleGeometry(4, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(.30, .205, .105), fog: false })); g.position.y = -.35; s.add(g); const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .02, .1, 20).texture; p.dispose(); return t; }
