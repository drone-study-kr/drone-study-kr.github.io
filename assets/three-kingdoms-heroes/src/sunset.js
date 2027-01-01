// 호로관 전용. 노르망디 mats.gi처럼 먼지는 변형 전 높이로, 반사광은 현재 법선으로 계산한다.
// 질감 번호는 tools/kit.py의 PAT와 일치한다. 기존 배열의 법선과 명암을 다시 사용한다.
const surface = `
float plate = step(2.5, pat) * (1. - step(5.5, pat));
float steel = max(step(14.5, pat), step(.65, vMat.x) * (1. - plate));
float leather = float(pat == 6.);
float cloth = float(pat == 1. || pat == 2. || pat == 13. || pat == 14.);
float feather = float(pat == 10.);
float fiber = max(cloth, feather);
float edge = smoothstep(.18, .68, length(dt.rg * 2. - 1.));
float chip = smoothstep(.53, .79, grime + edge * .25) * edge * max(plate, steel);
float powder = (1. - smoothstep(.07, .75, vRestY + (grime - .5) * .48)) * (.37 + edge * .46);
powder += smoothstep(.65, .84, grime + .14 * (1. - dt.b)) * .13;
diffuseColor.rgb *= 1. + plate * .36;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.43,.32,.20), chip * .31);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.245,.142,.066) * (.55 + dt.b), powder * .58);
if (pat == 15.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66,.71,.78), .26);
float baseR = mix(vMat.y, .36, plate * .65);
baseR = mix(baseR, pat == 15. ? .205 : .28, steel * .83);
baseR = mix(baseR, .57, leather);
baseR = mix(baseR, pat == 1. ? .62 : .81, cloth * .85);
roughnessFactor = clamp(baseR + .18 * (grime - .5) + .15 * (.7 - dt.b)
    + powder * .32 - chip * .18 - broc * .17, .16, .98);
metalnessFactor = clamp(vMat.x * (1. - .24 * plate) + chip * .29 + broc * .35
    - powder * .72, 0., 1.);
`;
const rim = `
// 태양을 향한 모서리만 밝힌다. 그림자 쪽에서는 환경 반사만 남긴다.
vec3 eyeDir = normalize(vViewPosition);
// 갈아 낸 날은 지평선의 좁은 반사띠가 시점과 함께 움직인다.
if (pat == 15.) {
  vec3 ray = inverseTransformDirection(reflect(-eyeDir, normal), viewMatrix);
  float skyBand = exp(-abs(ray.y + .18) * 6.) + .48 * exp(-abs(ray.y - .36) * 16.);
  outgoingLight += vec3(.58,.68,.82) * (.095 + skyBand) * (1.-roughnessFactor) * vMat.w;
}
float fresnel = pow(clamp(1. - abs(dot(normal, eyeDir)), 0., 1.), 3.);
float facingSun = smoothstep(-.18, .63, dot(normal, uKey));
float visibleSun = smoothstep(.001, .055, dot(reflectedLight.directDiffuse +
    reflectedLight.directSpecular, vec3(.33)));
float back = smoothstep(-.25, .88, -dot(eyeDir, uKey));
float scatter = (.07 + .19 * max(plate, steel) + .11 * fiber) * facingSun * visibleSun;
scatter += feather * (.045 + .18 * fresnel) * (.25 + .75 * dt.b);
outgoingLight += uKeyC * back * vMat.w * (fresnel * scatter + .015 * feather * dt.b);
`;
export function dress(actor, light) {
  const m = actor.mat, compile = m.onBeforeCompile;
  const bind = { value: null };
  // meshopt는 각 LOD의 좌표를 따로 양자화한다. 루트의 역바인드 행렬로 m 단위를 복원한다.
  m.onBeforeRender = (_renderer, _scene, _cam, _geo, mesh) => {
    bind.value = mesh.skeleton.boneInverses[0];
  };
  m.customProgramCacheKey = () => 'hulao-sunset-1';
  m.onBeforeCompile = shader => {
    compile(shader);
    Object.assign(shader.uniforms, { uBind: bind, uKey: light.direction, uKeyC: light.color });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uBind;')
      .replace('#include <project_vertex>', 'vRestY = (uBind * vec4(position, 1.)).y;\n#include <project_vertex>');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKey, uKeyC;')
      .replace('#include <normal_fragment_begin>', surface + '\n#include <normal_fragment_begin>')
      .replace('#include <opaque_fragment>', rim + '\n#include <opaque_fragment>');
  };
}
