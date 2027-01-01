// 호로관 전용. 노르망디 mats.gi처럼 먼지는 변형 전 높이로, 반사광은 현재 법선으로 계산한다.
// 질감 번호는 tools/kit.py의 PAT와 일치한다. 기존 배열의 법선과 명암을 다시 사용한다.
import { T } from './index.js';
const surface = `
float plate = step(2.5, pat) * (1. - step(5.5, pat));
float blade = float(pat == 15.);
float steel = max(blade, step(.65, vMat.x) * (1. - plate));
float leather = float(pat == 6.);
float silk = float(pat == 1. || pat == 2.);
float cloth = max(silk, float(pat == 13. || pat == 14.));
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
diffuseColor.rgb *= mix(1., mix(.42, 1.06, smoothstep(.22, .62, dt.b)), steel * (1. - blade) * .62);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46,.33,.20), chip * .36);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.275,.165,.082) * (.55 + dt.b), powder * .62);
if (pat == 15.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60,.61,.62), .46) * mix(.84, 1.06, smoothstep(.2, .7, blot));
float baseR = mix(vMat.y, .33, plate * .75);
baseR = mix(baseR, pat == 15. ? .19 : .27, steel * .85);
baseR = mix(baseR, .55, leather);
baseR = mix(baseR, silk > .5 ? .60 : .88, cloth * .88);
roughnessFactor = clamp(baseR + .20 * (grime - .5) + .13 * (blot - .5) * max(plate, steel) + .15 * (.7 - dt.b)
    + powder * .36 - chip * .16 - broc * .17, .15, .98);
metalnessFactor = clamp(vMat.x * (1. - .24 * plate) + chip * .29 + broc * .35
    - powder * .72, 0., 1.);
`;
const rim = `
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
outgoingLight += uKeyC * lit * tint * (line * 1.15 + soft * (.11 + .12 * fiber));
// 얇은 것은 빛이 비쳐 든다: 꿩깃, 비단 자락.
outgoingLight += uKeyC * lit * diffuseColor.rgb * smoothstep(.1, -.8, facingSun) * (feather * .30 + silk * .055);
// 갈아 낸 날: 지평선의 띠가 시점과 함께 미끄러지고, 해 쪽은 금빛이 된다.
if (pat == 15.) {
  vec3 ray = inverseTransformDirection(reflect(-eyeDir, normal), viewMatrix);
  float band = exp(-abs(ray.y - .02) * 4.2);
  float warm = smoothstep(-.5, .7, dot(reflect(-eyeDir, normal), uKey));
  outgoingLight += mix(vec3(.66,.69,.74), vec3(2.1,1.16,.52), warm) * (.12 + band * .95) * glossy * vMat.w * mix(.45, 1., sunVis);
}
`;
// 해(그림자를 드리우는 첫 번째 방향광)가 그 자리에 닿는 정도를 림라이트에 다시 쓴다. 그림자 지도를 한 번 더 읽지 않는다.
const lights = T.ShaderChunk.lights_fragment_begin.replace(
  /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/,
  '$1\n\t\tsunVis = directLight.color.r / max(directionalLight.color.r, 1e-4);');
if (!lights.includes('sunVis')) console.warn('[hulao] three 의 조명 셰이더가 바뀌어 림라이트가 그림자를 따르지 않습니다');
export function dress(actor, light) {
  const m = actor.mat, compile = m.onBeforeCompile;
  const bind = { value: null };
  // meshopt는 각 LOD의 좌표를 따로 양자화한다. 루트의 역바인드 행렬로 m 단위를 복원한다.
  m.onBeforeRender = (_renderer, _scene, _cam, _geo, mesh) => {
    bind.value = mesh.skeleton.boneInverses[0];
  };
  m.customProgramCacheKey = () => 'hulao-sunset-2';
  m.onBeforeCompile = shader => {
    compile(shader);
    Object.assign(shader.uniforms, { uBind: bind, uKey: light.direction, uKeyC: light.color });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uBind;')
      .replace('#include <project_vertex>', 'vRestY = (uBind * vec4(position, 1.)).y;\n#include <project_vertex>');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKey, uKeyC; float sunVis = 1.;')
      .replace('#include <normal_fragment_begin>', surface + '\n#include <normal_fragment_begin>')
      .replace('#include <lights_fragment_begin>', lights)
      // 선 자세에서 구운 접지 음영은 안장 깔개 뒤쪽 옆구리를 0까지 내린다. 다리를 뻗으면 드러나는 자리라 바닥값을 둔다.
      .replace('float ao = vMat.w * mix(', 'float ao = max(vMat.w, pat == 12. ? .36 : .05) * mix(')
      .replace('#include <opaque_fragment>', rim + '\n#include <opaque_fragment>');
  };
}
