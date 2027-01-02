// WebGL2 셰이딩. 기병 모듈은 그림 그리는 법을 모르고, 이 파일이나 shade-gpu.js 가 같은 이름의 함수로 재질을 내준다.
import * as T from 'three';
import { NOISE } from './math.js';
export const name = 'webgl';

/* ═ 1. 겉면 ═ 질감 배열 한 장 + 정점 속성(_mat = 금속, 거칠기, 질감 번호·비단 광택, 접지 AO)으로 말 한 필, 사람 한 명을 그리기 한 번에 끝낸다 */
export function surface(detail) {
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
  }; m.customProgramCacheKey = () => 'cavalry-surface'; return m;
}

/* ═ 2. 역광 겉면 ═ 먼지는 변형 전 높이로, 반사광은 현재 법선으로 계산한다. 질감 번호는 README.md 3절 */
const WEAR = `
float plate = step(2.5, pat) * (1. - step(5.5, pat));
float blade = float(pat == 15.);
float steel = max(blade, step(.65, vMat.x) * (1. - plate));
float leather = float(pat == 6.);
float silk = float(pat == 1. || pat == 2.);
float cloth = max(silk, float(pat == 13. || pat == 14.));
float coat = float(pat == 12.);
float feather = float(pat == 10.);
float fiber = max(cloth, feather);
float edge = smoothstep(.18, .68, length(dt.rg * 2. - 1.));
// 넓은 얼룩: 같은 질감을 크게 늘려 읽는다.
float blot = texture(tDetail, vec3(vTUv * .031 + .37, 0.)).b;
float chip = smoothstep(.50, .74, grime * .7 + blot * .3 + edge * .25) * edge * max(plate, steel * (1. - blade));
// 아래에서 튀어 오른 흙: 옷감과 가죽은 더 높이, 더 짙게 밴다.
float reach = .80 + .34 * max(cloth, leather);
float powder = (1. - smoothstep(.05, reach, vRestY + (grime - .5) * .42 + (blot - .5) * .62)) * (.40 + edge * .40 + cloth * .22);
powder += smoothstep(.60, .84, grime * .55 + blot * .45 + .14 * (1. - dt.b)) * (.13 + .20 * max(cloth, leather));
// 위를 보는 단단한 면(어깨 갑옷, 투구, 안장)에는 먼지가 내려앉는다.
float upward = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), viewMatrix).y;
powder += smoothstep(.45, .95, upward) * max(plate, max(leather, steel * .55 * (1. - blade))) * (.10 + .30 * (1. - dt.b)) * (.4 + blot);
powder = clamp(powder, 0., 1.);
diffuseColor.rgb *= 1. + plate * .30;
// 옷감은 햇볕에 바래고, 가죽은 닳은 자리가 밝아진다.
float fade = cloth * smoothstep(.38, .72, blot * .6 + grime * .4) * (.16 + .16 * dt.b);
diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.35,.5,.15)) * vec3(1.42,1.18,.92) + vec3(.012,.008,.005), fade);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.165,.088,.043), leather * smoothstep(.44, .74, grime * .5 + edge * .5) * .42);
// 금은 골이 검게 죽고 마루는 닳아 밝다.
diffuseColor.rgb *= mix(1., mix(.34, 1.0, smoothstep(.20, .66, dt.b)) * mix(.74, 1.08, blot), steel * (1. - blade) * .80);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46,.33,.20), chip * .36);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.275,.165,.082) * (.55 + dt.b), powder * .62);
if (pat == 15.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60,.61,.62), .46) * mix(.84, 1.06, smoothstep(.2, .7, blot));
float baseR = mix(vMat.y, .46, plate * .80);
baseR = mix(baseR, pat == 15. ? .25 : .41, steel * .90);
baseR = mix(baseR, .66, leather);
baseR = mix(baseR, silk > .5 ? .72 : .92, cloth * .92);
baseR = max(baseR, coat * .74);
roughnessFactor = clamp(baseR + .20 * (grime - .5) + .13 * (blot - .5) * max(plate, steel) + .15 * (.7 - dt.b)
    + powder * .36 - chip * .12 - broc * .12, .22, .98);
// 천의 결을 따라 도는 흰 테는 옅게, 갑옷과 가죽에서는 지운다.
shn *= mix(.22, .50, cloth);
// 가장 어두운 것도 완전한 검정은 아니다: 그늘에서 결이 남는다.
diffuseColor.rgb = sqrt(diffuseColor.rgb * diffuseColor.rgb + vec3(.00200, .00170, .00155));
metalnessFactor = clamp(vMat.x * (1. - .24 * plate) + chip * .29 + broc * .35
    - powder * .72, 0., 1.);
`;
// 잔무늬의 법선이 한 화소 안에서 크게 꺾이면 거칠게 본다: 멀리서 반짝이 가루처럼 튀지 않는다
const GLINT = `vec3 nx = dFdx(normal), ny = dFdy(normal); roughnessFactor = min(1., sqrt(roughnessFactor * roughnessFactor + min(.16, .30 * (dot(nx, nx) + dot(ny, ny)))));`;
const RIM = `
// 지는 해가 등 뒤에서 가장자리를 훑는다. 그림자 지도로 가려진 쪽에는 맺히지 않는다.
vec3 eyeDir = normalize(vViewPosition);
float grazing = 1. - clamp(abs(dot(normal, eyeDir)), 0., 1.);
float facingSun = dot(normal, uKey);
float back = smoothstep(-.35, .80, -dot(eyeDir, uKey));
// 해를 등진 면은 제 몸에 가려 그림자로 잡히므로 모서리에서는 하늘빛만큼 남긴다.
float lit = mix(.46, 1., sunVis) * mix(.30, 1., vMat.w) * back;
float hard = max(plate, steel), glossy = 1. - roughnessFactor;
// 단단한 면은 좁고 밝게, 옷감·털은 넓고 옅게 번진다.
float line = pow(grazing, 2.7) * smoothstep(-.52, .30, facingSun) * hard * (.25 + glossy);
float soft = pow(grazing, 2.2) * smoothstep(-.42, .55, facingSun) * (1. - hard);
vec3 tint = mix(vec3(1.), diffuseColor.rgb * 2.2 + .10, mix(.86, .50, hard));
outgoingLight += uKeyC * lit * tint * (line * .86 + soft * (.13 + .13 * fiber));
// 땅의 되비침: 아래를 보는 면일수록 많이 받고, 깊이 파인 곳은 덜 받는다.
outgoingLight += diffuseColor.rgb * uFill * (1. - .7 * metalnessFactor) * (.62 - .38 * upward) * mix(.30, 1., aoV);
// 얇은 것은 빛이 비쳐 든다: 꿩깃, 비단 자락.
outgoingLight += uKeyC * lit * diffuseColor.rgb * smoothstep(.1, -.8, facingSun) * (feather * .30 + silk * .055);
// 갈아 낸 날: 지평선의 띠가 시점과 함께 미끄러지고, 해 쪽은 금빛이 된다.
if (pat == 15.) {
  vec3 ray = inverseTransformDirection(reflect(-eyeDir, normal), viewMatrix);
  float band = exp(-abs(ray.y - .02) * 4.2);
  float warm = smoothstep(-.5, .7, dot(reflect(-eyeDir, normal), uKey));
  outgoingLight += mix(vec3(.50,.53,.58), vec3(1.55,.84,.36), warm) * (.08 + band * .80) * glossy * vMat.w * mix(.45, 1., sunVis);
}
`;
// 해(그림자를 드리우는 첫 번째 방향광)가 그 자리에 닿는 정도를 림라이트에 다시 쓴다. 그림자 지도를 한 번 더 읽지 않는다.
const lights = T.ShaderChunk.lights_fragment_begin.replace(
  /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/,
  '$1\n\t\tsunVis = directLight.color.r / max(directionalLight.color.r, 1e-4);');
if (!lights.includes('sunVis')) console.warn('[cavalry] three 의 조명 셰이더가 바뀌어 림라이트가 그림자를 따르지 않습니다');
// light: { direction, color, fill } 해의 방향(화면 좌표)과 색, 땅의 되비침. lightRig 의 rim 을 그대로 넘긴다
export function litSurface(detail, light) {
  const m = surface(detail), compile = m.onBeforeCompile;
  const bind = { value: null };
  // meshopt는 각 LOD의 좌표를 따로 양자화한다. 루트의 역바인드 행렬로 m 단위를 복원한다.
  m.onBeforeRender = (_renderer, _scene, _cam, _geo, mesh) => {
    bind.value = mesh.skeleton.boneInverses[0];
  };
  m.customProgramCacheKey = () => 'cavalry-sunset-3';
  m.onBeforeCompile = shader => {
    compile(shader);
    Object.assign(shader.uniforms, { uBind: bind, uKey: light.direction, uKeyC: light.color, uFill: light.fill });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uBind;')
      .replace('#include <project_vertex>', 'vRestY = (uBind * vec4(position, 1.)).y;\n#include <project_vertex>');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKey, uKeyC, uFill; float sunVis = 1.;')
      .replace('#include <normal_fragment_begin>', WEAR + '\n#include <normal_fragment_begin>')
      .replace('#include <lights_physical_fragment>', GLINT + '\n#include <lights_physical_fragment>')
      .replace('#include <lights_fragment_begin>', lights)
      // 선 자세에서 구운 접지 음영은 안장 깔개 뒤쪽 옆구리를 0까지 내린다. 다리를 뻗으면 드러나는 자리라 바닥값을 둔다.
      .replace('float ao = vMat.w * mix(', 'float ao = max(vMat.w, pat == 12. ? .46 : .22) * mix(')
      .replace('#include <opaque_fragment>', RIM + '\n#include <opaque_fragment>');
  };
  return m;
}

/* ═ 3. 땅 위의 것 ═ 접촉 음영, 말굽 자국, 먼지, 불꽃 */
export function contact() {
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: `attribute float strength; varying vec2 p; varying float alpha;
    void main(){ p = position.xy; alpha = strength;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 p; varying float alpha;
    void main(){ float a = max(0., 1. - dot(p,p));
      gl_FragColor = vec4(.040,.019,.012, a * mix(a, 1., .35 * a) * alpha); }`
  });
  return mat;
}
export function prints(life) {
  const time = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: { time },
    vertexShader: `attribute vec2 born, axis; uniform float time; varying vec2 p, sunward; varying float alpha, seed;
    void main(){ p = position.xy; sunward = axis; seed = born.y;
      float age = time - born.x; alpha = step(0., age) * (1. - smoothstep(${(life * .45).toFixed(1)}, ${life.toFixed(1)}, age));
      // 아직 찍히지 않았거나 지워진 자국은 그리지 않는다.
      gl_Position = alpha > 0. ? projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.) : vec4(2., 2., 2., 1.);
      alpha *= 1. - smoothstep(16., 34., -(modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z); }`,
    fragmentShader: `varying vec2 p, sunward; varying float alpha, seed;
    float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    // 높이: 말굽 모양으로 파이고 뒤로 흙이 밀려 올라온다.
    float ht(vec2 q){ float k = n(q * 4. + seed * 37.) - .5; float r = length((q - vec2(0., .12)) / vec2(.50, .56)) + k * .34;
      float pit = 1. - smoothstep(.62, 1.02, r), frog = (1. - smoothstep(.16, .42, length((q - vec2(0., -.10)) / vec2(.62, 1.))));
      float lip = smoothstep(.86, 1.10, r) * (1. - smoothstep(1.10, 1.72, r)) * mix(.35, 1., smoothstep(.3, -.6, q.y));
      return lip * (.55 + k) - pit * (1. - .55 * frog); }
    void main(){ float e = .05, c = ht(p); vec2 g = vec2(ht(p + vec2(e, 0.)) - c, ht(p + vec2(0., e)) - c) / e;
      float s = clamp(-dot(g, sunward) * .22, -1., 1.), hollow = smoothstep(-.1, -.9, c), fade = 1. - smoothstep(.72, 1., length(p));
      float dark = clamp(max(-s, 0.) * .66 + hollow * .30, 0., .66), bright = max(s, 0.) * .42;
      float a = max(dark, bright) * alpha * fade; if (a < .01) discard;
      gl_FragColor = vec4(mix(vec3(.060,.032,.020), vec3(.86,.50,.235), bright / max(dark + bright, 1e-3)), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  return { material: mat, time };
}
export function dust({ cap, sun }) {
  const g = new T.BufferGeometry(), px = { value: 1 };
  const pos = new T.BufferAttribute(new Float32Array(cap * 3), 3), data = new T.BufferAttribute(new Float32Array(cap * 4), 4), lift = new T.BufferAttribute(new Float32Array(cap), 1);
  g.setAttribute('position', pos); g.setAttribute('d', data); g.setAttribute('lift', lift);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { sun: { value: sun }, px },
    vertexShader: `attribute vec4 d; attribute float lift; uniform vec3 sun; uniform float px; varying vec4 a; varying vec2 base;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(d.x * px / max(-p.z,.1), 1., px * .5);
        float phase = max(0., dot(normalize(position - cameraPosition), sun));
        a = vec4(d.y * smoothstep(.45,2.4,-p.z), d.z, d.w, pow(phase,3.));
        base = vec2(lift, gl_PointSize * max(-p.z,.1) / px);
      }`,
    fragmentShader: `varying vec4 a; varying vec2 base;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1))) * 43758.5453); }
      float n(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 q = gl_PointCoord - .5;
        // 땅과 만나는 선이 칼로 자른 듯 보이지 않게 땅 가까이에서 옅어진다.
        float above = base.x - q.y * base.y;
        if (a.z > .5) {
          // 튀어 오른 흙덩이: 모난 조각, 해를 등진 쪽은 어둡다.
          float w = a.y * 6.283 + 1., c = cos(w), s = sin(w); vec2 e = mat2(c,-s,s,c) * q;
          if (abs(e.x) * 1.25 + abs(e.y) * .9 > .42 || above < 0.) discard;
          gl_FragColor = vec4(mix(vec3(.105,.056,.027), vec3(.62,.34,.145), smoothstep(.05,-.35,q.y) * (.35 + .65 * a.w)), a.x);
        } else {
          float k = n(q * 4.2 + a.y * 40.) * .55 + n(q * 9.5 + a.y * 17.) * .30 + n(q * 21. + a.y * 71.) * .15;
          float r = length(q * vec2(1., 1.16)) * 2.;
          float v = (1. - smoothstep(.02,.98,r + (k-.5)*.95)) * (1. - smoothstep(.72,1.,r)) * smoothstep(-.03,.16,above) * a.x;
          if (v < .004) discard;
          // 덩어리의 해 쪽 가장자리는 얇아서 빛이 비쳐 들고, 속은 제 그늘에 잠긴다.
          float thin = smoothstep(.25,1.,r + (k-.5)*.6), top = smoothstep(.40,-.45,q.y);
          vec3 shade = mix(vec3(.30,.175,.092), vec3(.56,.345,.18), top);
          vec3 glow = mix(vec3(.92,.53,.215), vec3(1.70,.98,.40), thin);
          gl_FragColor = vec4(mix(shade, glow, a.w * (.34 + .66 * top) * (.55 + .45 * thin)), v);
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return { object: new T.Points(g, m), pos, data, lift, px, flush(n) { g.setDrawRange(0, n); pos.needsUpdate = data.needsUpdate = lift.needsUpdate = true; } };
}
export const spark = color => new T.LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false });

/* ═ 4. 하늘 ═ U 는 light.js 의 skyUniforms. 배경과 환경광이 같은 식을 쓴다 */
const SKY = `uniform vec3 sun, skyLow, skyMid, skyTop, glowCol; uniform vec4 glow; ${NOISE} float fb(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += ns(p) * w; p = p * 2.03 + 7.1; w *= .5; } return a; }
vec3 sky(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(skyLow, skyMid, smoothstep(0., .42, y)); c = mix(c, skyTop, smoothstep(.35, 1., y)); float s = max(dot(d, sun), 0.); c += glowCol * (pow(s, 6.) * glow.x + pow(s, glow.w) * glow.y + glow.z * smoothstep(.99964,.99981,s)); vec2 q = d.xz / (y + .16); float k = fb(q * .85 + vec2(3., 1.)) * smoothstep(.02, .18, d.y); float m = smoothstep(.46, .78, k); c = mix(c, mix(vec3(.62,.56,.52), vec3(1.,.92,.80), fb(q * 1.9 + 4.)), m * .52); return c; }`;
export const sky = U => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `varying vec3 v; ${SKY} void main(){ gl_FragColor = vec4(sky(normalize(v)), 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
export const skyBox = U => new T.ShaderMaterial({ side: T.BackSide, uniforms: U, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 v; uniform vec3 groundNear, groundDeep; ${SKY} void main(){ vec3 d = normalize(v); vec3 c = d.y > 0. ? sky(d) : mix(groundNear, groundDeep, smoothstep(0., .6, -d.y)); gl_FragColor = vec4(c, 1.); }` });
export const PMREM = T.PMREMGenerator;
