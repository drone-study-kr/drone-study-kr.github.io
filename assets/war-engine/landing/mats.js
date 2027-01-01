/* PBR 재질 하나로 도장 강판 · 맨 금속 · 나무 · 콘크리트 · 벽돌 · 천 · 흙을 모두 그린다. 층 · 거칠기 · 금속 · 벗겨짐은 꼭짓점이 들고 있다 */
import { MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, DoubleSide, FrontSide } from 'three/webgpu';
import { attribute, positionGeometry, texture, uv, vec2, vec3, vec4, float, mix, clamp, smoothstep, pow, max, normalMap, positionWorld, positionLocal, normalWorldGeometry, normalWorld, varying, int, sin, fract, floor, mod, step, dot, cameraPosition, length, output, Fn, instanceIndex, hash } from 'three/tsl';
export function uber(U, T, o = {}) {
  const m = new (o.gi === 1 ? MeshPhysicalNodeMaterial : MeshStandardNodeMaterial)({ side: o.double ? DoubleSide : FrontSide, envMapIntensity: 1 });
  const tint = attribute('tint', 'vec4'), surf = attribute('surf', 'vec4'), code = surf.x.mul(255).add(.5).floor(), layer = mod(code, 8), edge = step(127.5, code), glow = step(63.5, mod(code, 128));
  const ly = varying(layer).add(.5).floor().toInt(), ed = varying(edge), gl = varying(glow), q = uv();
  const cT = texture(T.c, q).depth(ly).rgb, nT = texture(T.n, q).depth(ly).rgb, far = texture(T.c, q.mul(.137).add(vec2(.31, .17))).depth(int(7)).r, spot = texture(T.c, q.mul(.61).add(.4)).depth(int(1)).r;
  const det = pow(cT.mul(2), vec3(1.7)).toVar(), grime = smoothstep(.36, .62, far).toVar(), ao = tint.w;
  const wear = surf.w, chip = ed.mul(smoothstep(.40, .60, spot.add(far.sub(.5).mul(.8)))).mul(wear).mul(.85).toVar();
  let col = tint.rgb.mul(tint.rgb).mul(o.tint || vec3(1)).mul(det).mul(mix(.74, 1.16, grime)); if (o.vary) col = col.mul(hash(instanceIndex).mul(.5).add(.72));
  /* 아래쪽에 낀 흙먼지와 그늘진 틈의 때 */
  const cav = smoothstep(.75, .25, ao), dust = U.mud.w.mul(smoothstep(U.mudH, 0, positionLocal.y.add(far.sub(.5).mul(.9)))).mul(.85);
  col = mix(col, col.mul(vec3(.42, .36, .30)), cav.mul(.55)); col = mix(col, U.mud.rgb.mul(det.r.mul(.6).add(.5)), clamp(dust, 0, 1)); col = mix(col, vec3(.30, .29, .275), chip);
  let rough = clamp(surf.y.add(nT.z.sub(.5).mul(.62)).add(grime.sub(.5).mul(.12)).add(dust.mul(.25)).sub(chip.mul(.22)), .17, 1), metal = clamp(surf.z.add(chip.mul(.7)).sub(dust.mul(.5)), 0, 1);
  /* 젖음: 물에서 나온 배와 상륙정 */
  const wet = U.wet.mul(clamp(smoothstep(1.6, -.1, positionWorld.y.add(far.sub(.5).mul(1.6))).mul(.85).add(.15), 0, 1)).mul(o.wet == null ? 1 : o.wet); col = col.mul(mix(1, .56, wet)); rough = mix(rough, rough.mul(.42), wet);
  /* 물에 잠겼던 아랫도리: 허리 아래로 갈수록 짙고 번들거린다. 젖은 금이 고르지 않게 번진다 */
  if (o.soak) { const k = smoothstep(1.18, .55, positionWorld.y.add(far.sub(.5).mul(.7)).add(spot.sub(.5).mul(.25))).toVar(); col = col.mul(mix(1, .50, k)); rough = mix(rough, .46, k.mul(.8)); }
  /* 병사(1)와 총(2): 선 자세의 높이(positionGeometry.y)로 젖은 금 · 진흙 · 그을음의 자리를 정하므로 앉거나 엎드려도 옷에 붙어 있다. aS 는 사람마다 다른 씨앗 */
  let film = null; if (o.gi) { const S = attribute('aS', 'float'), h = positionGeometry.y, n1 = far.sub(.5), n2 = spot.sub(.5), fine = texture(T.c, q.mul(2.3).add(S.mul(7))).depth(int(6)).r, big = texture(T.ripple, vec2(h.mul(.9).add(S.mul(5)), positionGeometry.x.add(positionGeometry.z).mul(.8).add(S))).b.sub(.5).toVar();
    col = col.mul(S.mul(.34).add(.90));
    if (o.gi === 1) { const wl = S.mul(.22).add(.98), soak = smoothstep(wl.add(.10), wl.sub(.16), h.add(big.mul(.45)).add(n2.mul(.18))).toVar(), steel = smoothstep(1.640, 1.652, h).toVar(), drip = smoothstep(.10, .30, big.add(n2.mul(.5))).mul(smoothstep(1.70, 1.30, h)).mul(.55);
      const w = clamp(max(soak, drip), 0, 1).toVar(); col = col.mul(mix(vec3(1), vec3(.46, .45, .44), w)); rough = mix(rough, .40, w.mul(.85));
      /* 진흙: 각반과 무릎에 두텁고 위로는 튄 자국만 */ const md = max(smoothstep(.62, .16, h.add(big.mul(.7)).add(n1.mul(.5))), smoothstep(.60, .74, fine.add(smoothstep(1.25, .35, h).mul(.16))).mul(smoothstep(1.35, .5, h)).mul(.85)).toVar(); col = mix(col, vec3(.145, .112, .072).mul(det.r.mul(.5).add(.6)), md.mul(.82)); rough = mix(rough, .46, md.mul(.7)); metal = metal.mul(md.oneMinus());
      /* 포연 그을음: 얼굴 · 어깨 · 배낭 윗면 */ const so = smoothstep(.02, .30, big.add(S.mul(.16)).add(n1.mul(.5))).mul(smoothstep(1.28, 1.46, h)).mul(steel.mul(.5).oneMinus()).mul(.48); col = mix(col, vec3(.020, .018, .016), so); rough = mix(rough, .7, so.mul(.6));
      /* 젖은 철모: 얇은 물막과 맺힌 물방울 */ const bead = smoothstep(.56, .70, fine).mul(steel); col = mix(col, col.mul(.72), steel.mul(.8)); rough = mix(rough, mix(float(.40), .16, bead), steel); film = w.mul(.22).add(steel.mul(.55)); }
    else { const w = smoothstep(-.05, .25, big.add(.12)); rough = rough.mul(mix(.95, .58, w)); col = mix(col, vec3(.145, .112, .072), smoothstep(.58, .72, fine).mul(.45)); } }
  /* 눈: 위를 보는 면에 쌓이고 결을 따라 끊긴다 */
  const sn = U.snow.mul(smoothstep(.38, .74, normalWorldGeometry.y.add(far.sub(.5).mul(1.0)).add(nT.x.sub(.5).mul(.5)))).mul(smoothstep(.22, .55, ao)).mul(o.snow == null ? 1 : o.snow).toVar(); col = mix(col, vec3(.74, .78, .84).mul(det.r.mul(.16).add(.84)), sn); rough = mix(rough, .82, sn); metal = metal.mul(sn.oneMinus());
  m.colorNode = col.mul(mix(.50, 1, ao)); m.roughnessNode = rough; m.metalnessNode = metal; m.aoNode = ao.mul(ao).mul(.35).add(ao.mul(.65));
  if (film) { m.clearcoatNode = clamp(film, 0, 1); m.clearcoatRoughnessNode = float(.24); }
  m.normalNode = normalMap(vec3(nT.xy, 1), vec2(float(o.bump || .55).mul(sn.mul(.6).oneMinus())));
  m.emissiveNode = tint.rgb.mul(tint.rgb).mul(gl).mul(o.glow || 3);
  /* 역광 테두리 빛 */
  if (o.rim) { const V = cameraPosition.sub(positionWorld).normalize(), f = pow(float(1).sub(clamp(dot(normalWorld, V), 0, 1)), 3.2), bk = smoothstep(.35, -.75, dot(V, U.key)).mul(.8).add(.2); m.emissiveNode = m.emissiveNode.add(U.keyC.mul(f).mul(bk).mul(smoothstep(-.45, .5, dot(normalWorld, U.key))).mul(ao).mul(o.rim).mul(vec3(.55).add(col.mul(2)))); }
  /* 아주 가는 끈에서 무늬의 기울기가 무너지면 한 점만 눈부시게 튄다: 나가는 빛의 위를 막는다 */ if (o.cap) m.outputNode = vec4(clamp(output.rgb, 0, o.cap), output.a);
  /* 불투명한 면은 알파를 0 으로(거울상을 그릴 때만 1 로) 적는다: 연기가 쌓인 만큼만 알파가 남아 접지 음영이 연기 위로 비치지 않는다 */ if (o.alpha0 || U.a0) m.outputNode = vec4(o.cap ? clamp(output.rgb, 0, o.cap) : output.rgb, U.oa);
  if (o.position) m.positionNode = o.position; return m;
}
