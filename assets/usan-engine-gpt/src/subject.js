/* 피사체 보조광과 림라이트. 영화 촬영장의 반사판처럼 주인공의 재질에만 얹으므로 하늘과 물, 물에 비친 그림자의 밝기는 그대로다. 네 갈래다
     key   해를 받은 면만 더 밝게. 그림자 지도의 값에 곱하므로 그늘로 새지 않는다
     base  바탕색을 고르게 조금. 그늘 안쪽이 함께 읽힌다
     fill  카메라 옆 · 해의 반대쪽에서 오는 넓은 빛. 해를 등진 구도에서 앞면을 살린다
     rim   해가 있는 쪽의 가장자리 빛
   fill 과 rim 은 노출로 나눠 적으므로 낮과 밤의 프리셋에서 같은 숫자가 같은 밝기다. 그림자 지도를 더 그리지 않는다: 한 점에서 곱셈 몇 번이다 */
import { Fn, cameraPosition, positionWorld, normalWorld, clamp, dot, pow, smoothstep, vec3, vec4, float, normalize, TSLproperty, TSLdiffuse } from './tsl.js';
export function glow(U, alb, k = 1, r = 1) {
  const V = cameraPosition.sub(positionWorld).normalize(), N = normalWorld, w = clamp(dot(N, U.subD).mul(.62).add(.38), 0, 1), f = pow(float(1).sub(clamp(dot(N, V), 0, 1)), 3.6), kh = normalize(vec3(U.key.x, .35, U.key.z)), side = smoothstep(-.35, .55, dot(N, kh));
  return alb.mul(U.subF).mul(w.mul(w).mul(k)).add(alb.mul(.75).add(.10).mul(U.subR).mul(f.mul(side).mul(r))).mul(U.subK);
}
/* 재질 하나를 피사체로 삼는다. 공용 PBR(umC)이면 그 색을, 아니면 three 가 셈한 바탕색을 쓴다 */
export function attach(U, mat, o = {}) {
  if (mat.userData.subject) return mat; const k = o.fill == null ? 1 : o.fill, alb = mat.userData.um ? TSLproperty('vec4', 'umC').rgb : TSLdiffuse.rgb, g = glow(U, alb, k, o.rim == null ? 1 : o.rim);
  lift(U, mat, o.key == null ? 1 : o.key); mat.emissiveNode = mat.emissiveNode ? mat.emissiveNode.add(g) : g; mat.userData.subject = true; mat.needsUpdate = true; return mat;
}
export function lift(U, mat, k = 1) { if (mat.colorNode) { const c = vec4(mat.colorNode); mat.colorNode = c.mul(vec4(vec3(U.subL.y.mul(U.subK).mul(k).add(1)), 1)); } mat.receivedShadowNode = Fn(([s]) => s.mul(U.subL.x.mul(U.subK).mul(k).add(1))); return mat; }
