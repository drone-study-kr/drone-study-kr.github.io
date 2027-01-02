// WebGPU 셰이딩(TSL). shade-gl.js 와 같은 이름의 함수가 같은 값으로 같은 그림을 낸다. 한쪽의 값을 고치면 다른 쪽도 고친다.
// WebGPU 를 쓰는 기기에서만 내려받는다. 렌더러가 선형 공간에서 섞고 마지막에 ACES 를 씌우므로 재질마다 톤 매핑을 넣지 않는다.
import * as W from 'three/webgpu';
const { Fn, Loop, Discard, attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, dFdx, dFdy, dot, cross, exp, faceDirection, float, floor, fract, inverseSqrt, length, mat3, max, min, mix, modelViewMatrix, normalViewGeometry, normalView, normalize, output, pow, positionGeometry, positionLocal, positionView, reflect, select, shadow, sin, smoothstep, sqrt, step, texture, uniform, uv, varying, vec2, vec3, vec4, vertexColor } = W.TSL;
export const name = 'webgpu', PMREM = W.PMREMGenerator;
// { value } 로 건네받은 수를 매 프레임 따라가는 유니폼. 벡터와 색은 같은 물체를 그대로 쓴다
export const live = (ref, init = ref.value) => uniform(init).onRenderUpdate(() => ref.value);
export function makeRenderer(canvas) {
  const r = new W.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = W.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = W.PCFShadowMap; return r;
}
// WebGL2 는 톤 매핑 뒤에, WebGPU 는 그 앞에 안개를 섞는다. 같은 거리에서 같은 짙기로 보이게 맞춘 값
export const fogScale = .74;
// 림라이트가 해의 그림자 값을 함께 쓰도록 그림자 노드를 하나만 만든다
export function shareShadow(light) { return light.shadow.shadowNode = shadow(light); }

/* ═ 노이즈 ═ */
const h2 = p => fract(sin(dot(p, vec2(41.3, 289.1))).mul(43758.5453));
export const ns = Fn(([p]) => { const i = floor(p).toVar(), g = fract(p).toVar(), f = g.mul(g).mul(vec2(3).sub(g.mul(2))).toVar(); return mix(mix(h2(i), h2(i.add(vec2(1, 0))), f.x), mix(h2(i.add(vec2(0, 1))), h2(i.add(vec2(1, 1))), f.x), f.y); });
const is = (p, n) => float(p.equal(n));
const toWorld = v => cameraViewMatrix.transpose().mul(vec4(v, 0)).xyz;

// 아주 가는 끈에서는 결의 기울기가 무너져 한 점만 눈부시게 튄다: 나가는 빛의 위를 막고, 셈이 깨진 화소(NaN)는 비운다
export const capped = (top = 2.4) => { const c = output.rgb; return vec4(select(c.equal(c).all(), min(max(c, vec3(0)), vec3(top)), vec3(0)), output.a); };

/* ═ 1. 겉면 ═ 질감 배열 한 장 + 정점 속성 _mat. lit 은 litSurface 에서만 쓴다 */
function build(detail, lit, tint = null) {
  const m = new W.MeshStandardNodeMaterial({ side: W.DoubleSide, metalness: 1, roughness: 1 }); m.userData.detail = detail;
  const at = attribute('_mat', 'vec4'), q = uv(), pk = floor(at.z.mul(255).add(.5)).toVar(), pat = floor(pk.div(16).add(.001)).toVar(), shn0 = pk.sub(pat.mul(16)).div(15), dt = texture(detail, q).depth(pat.toInt()).toVar(), grime = texture(detail, q.mul(.117)).depth(W.TSL.int(0)).b.toVar();
  // meshopt 는 각 LOD 의 좌표를 따로 양자화한다. 루트의 역바인드 행렬로 m 단위를 복원한다.
  const bind = lit && uniform(new W.Matrix4()).onObjectUpdate(({ object }, self) => { if (object.skeleton) self.value.copy(object.skeleton.boneInverses[0]); });
  const restY = varying(lit ? bind.mul(vec4(positionGeometry, 1)).y : positionGeometry.y);
  const is2 = is(pat, 2), broc = is2.mul(smoothstep(.42, .62, dt.b)).toVar(), base = tint ? vertexColor().rgb.mul(tint) : vertexColor().rgb;
  const plain = base.mul(select(pat.equal(8), mix(.35, 1.75, dt.b), select(pat.equal(12), mix(.62, 1.36, dt.b), select(pat.equal(10), mix(.66, 1.1, dt.b), mix(.50, 1.16, dt.b)))));
  const damask = mix(base.mul(mix(.72, 1.05, dt.b.mul(2))), mix(base.mul(1.5), vec3(.72, .50, .20), .55), broc.mul(.72));
  const dust = smoothstep(.42, 0, restY.add(grime.mul(.22)).sub(.08)); let col = mix(select(pat.equal(2), damask, plain).mul(mix(.80, 1.08, grime)), vec3(.20, .155, .11), dust.mul(.38)).toVar();
  let rough = clamp(at.y.add(dt.b.oneMinus().mul(.22).mul(at.x)).add(grime.sub(.5).mul(.22)).add(dust.mul(.25)).sub(broc.mul(.12)), .06, 1), metal = clamp(at.x.mul(dust.mul(.5).oneMinus()).mul(mix(.72, 1, dt.b)).add(broc.mul(.55)), 0, 1), shn = shn0, aoFloor = float(0), K = null;
  if (lit) {
    const plate = step(2.5, pat).mul(step(5.5, pat).oneMinus()).toVar(), blade = is(pat, 15), steel = max(blade, step(.65, at.x).mul(plate.oneMinus())).toVar(), leather = is(pat, 6), silk = max(is(pat, 1), is2), cloth = max(silk, max(is(pat, 13), is(pat, 14))).toVar(), coat = is(pat, 12), feather = is(pat, 10), fiber = max(cloth, feather);
    const edge = smoothstep(.18, .68, length(dt.rg.mul(2).sub(1))).toVar(), blot = texture(detail, q.mul(.031).add(.37)).depth(W.TSL.int(0)).b.toVar(), hard = max(plate, steel).toVar(), dull = blade.oneMinus();
    const chip = smoothstep(.50, .74, grime.mul(.7).add(blot.mul(.3)).add(edge.mul(.25))).mul(edge).mul(max(plate, steel.mul(dull))).toVar(), reach = max(cloth, leather).mul(.34).add(.80);
    // 위를 보는 면의 먼지는 결을 입히기 전의 법선으로 본다
    const upward = toWorld(normalViewGeometry.mul(faceDirection)).y.toVar();
    const powder = clamp(smoothstep(.05, reach, restY.add(grime.sub(.5).mul(.42)).add(blot.sub(.5).mul(.62))).oneMinus().mul(edge.mul(.40).add(cloth.mul(.22)).add(.40)).add(smoothstep(.60, .84, grime.mul(.55).add(blot.mul(.45)).add(dt.b.oneMinus().mul(.14))).mul(max(cloth, leather).mul(.20).add(.13))).add(smoothstep(.45, .95, upward).mul(max(plate, max(leather, steel.mul(.55).mul(dull)))).mul(dt.b.oneMinus().mul(.30).add(.10)).mul(blot.add(.4))), 0, 1).toVar();
    let c = col.mul(plate.mul(.30).add(1)); const fade = cloth.mul(smoothstep(.38, .72, blot.mul(.6).add(grime.mul(.4)))).mul(dt.b.mul(.16).add(.16));
    c = mix(c, vec3(dot(c, vec3(.35, .5, .15))).mul(vec3(1.42, 1.18, .92)).add(vec3(.012, .008, .005)), fade); c = mix(c, vec3(.165, .088, .043), leather.mul(smoothstep(.44, .74, grime.mul(.5).add(edge.mul(.5)))).mul(.42));
    c = c.mul(mix(1, mix(.34, 1, smoothstep(.20, .66, dt.b)).mul(mix(.74, 1.08, blot)), steel.mul(dull).mul(.80))); c = mix(c, vec3(.46, .33, .20), chip.mul(.36)); c = mix(c, vec3(.275, .165, .082).mul(dt.b.add(.55)), powder.mul(.62));
    c = mix(c, mix(c, vec3(.60, .61, .62), .46).mul(mix(.84, 1.06, smoothstep(.2, .7, blot))), blade); col = sqrt(c.mul(c).add(vec3(.00200, .00170, .00155))).toVar();
    let r = mix(at.y, .46, plate.mul(.80)); r = mix(r, mix(.41, .25, blade), steel.mul(.90)); r = mix(r, .66, leather); r = mix(r, mix(.92, .72, step(.5, silk)), cloth.mul(.92)); r = max(r, coat.mul(.74));
    rough = clamp(r.add(grime.sub(.5).mul(.20)).add(blot.sub(.5).mul(.13).mul(hard)).add(dt.b.oneMinus().sub(.3).mul(.15)).add(powder.mul(.36)).sub(chip.mul(.12)).sub(broc.mul(.12)), .22, .98);
    metal = clamp(at.x.mul(plate.mul(.24).oneMinus()).add(chip.mul(.29)).add(broc.mul(.35)).sub(powder.mul(.72)), 0, 1).toVar(); shn = shn0.mul(mix(.22, .50, cloth)); aoFloor = mix(.22, .46, coat); K = { hard, blade, feather, silk, fiber, upward };
  }
  // 결: 질감 자리의 화면 기울기로 접선을 세운다
  m.normalNode = Fn(() => {
    const n = normalViewGeometry.mul(faceDirection).toVar(), q0 = dFdx(positionView).toVar(), q1 = dFdy(positionView).toVar(), s0 = dFdx(q).toVar(), s1 = dFdy(q).toVar(), a = cross(q1, n).toVar(), b = cross(n, q0).toVar(), tx = a.mul(s0.x).add(b.mul(s1.x)).toVar(), ty = a.mul(s0.y).add(b.mul(s1.y)).toVar(), md = max(dot(tx, tx), dot(ty, ty)).toVar();
    const k = select(md.greaterThan(0), inverseSqrt(max(md, 1e-30)), float(0)), n2 = dt.rg.mul(2).sub(1).mul(select(faceDirection.lessThan(0), float(.6), float(1))).mul(select(pat.equal(12), float(.55), float(1))).toVar();
    return normalize(n.mul(sqrt(max(dot(n2, n2).oneMinus(), .05))).add(tx.mul(n2.x).add(ty.mul(n2.y)).mul(k)));
  })();
  const ao = max(at.w, aoFloor).mul(mix(.62, 1, min(dt.b.mul(1.5), 1))), aoV = pow(ao, 1.25).toVar();
  if (lit) { const nx = dFdx(normalView), ny = dFdy(normalView); rough = min(1, sqrt(rough.mul(rough).add(min(.16, dot(nx, nx).add(dot(ny, ny)).mul(.30))))); }
  // 인스턴스 색(tint)은 렌더러가 마지막에 한 번 더 곱하므로 미리 나눠 둔다
  rough = rough.toVar(); const paint = col.mul(mix(.76, 1, at.w)); m.colorNode = tint ? paint.div(max(tint, vec3(.004))) : paint; m.roughnessNode = rough; m.metalnessNode = metal; m.aoNode = aoV;
  const eye = normalize(positionView.negate()).toVar(), nv = dot(normalView, eye).abs().oneMinus().toVar();
  let glow = col.mul(shn).mul(pow(nv, 2.4).mul(1.6).add(.10)).mul(mix(.35, 1, at.w)).add(is(pat, 8).mul(pow(max(0, dt.r.mul(2).sub(1).abs().oneMinus()), 3)).mul(pow(nv.oneMinus(), 3)).mul(.05).mul(at.w));
  if (lit) {
    // 지는 해가 등 뒤에서 가장자리를 훑는다. 값은 shade-gl.js 의 RIM 과 같다
    const key = uniform(lit.direction.value), keyC = uniform(lit.color.value), fill = uniform(lit.fill.value), { hard, blade, feather, silk, fiber, upward } = K, seen = clamp(nv, 0, 1), face = dot(normalView, key).toVar(), vis = (lit.shadow ? lit.shadow : float(1)).toVar(), glossy = rough.oneMinus();
    const on = mix(.46, 1, vis).mul(mix(.30, 1, at.w)).mul(smoothstep(-.35, .80, dot(eye, key).negate())).toVar(), line = pow(seen, 2.7).mul(smoothstep(-.52, .30, face)).mul(hard).mul(glossy.add(.25)), soft = pow(seen, 2.2).mul(smoothstep(-.42, .55, face)).mul(hard.oneMinus()), tint = mix(vec3(1), col.mul(2.2).add(.10), mix(.86, .50, hard));
    glow = glow.add(keyC.mul(on).mul(tint).mul(line.mul(.86).add(soft.mul(fiber.mul(.13).add(.13))))).add(col.mul(fill).mul(metal.mul(.7).oneMinus()).mul(upward.mul(-.38).add(.62)).mul(mix(.30, 1, aoV))).add(keyC.mul(on).mul(col).mul(smoothstep(.1, -.8, face)).mul(feather.mul(.30).add(silk.mul(.055))));
    const ref = reflect(eye.negate(), normalView).toVar(), band = exp(toWorld(ref).y.sub(.02).abs().mul(-4.2)), warm = smoothstep(-.5, .7, dot(ref, key)); glow = glow.add(mix(vec3(.50, .53, .58), vec3(1.55, .84, .36), warm).mul(band.mul(.80).add(.08)).mul(glossy).mul(at.w).mul(mix(.45, 1, vis)).mul(blade));
  }
  m.emissiveNode = glow; m.outputNode = capped(); return m;
}
export const surface = detail => build(detail, null);
// 인스턴스마다 색이 다른 군중: 색을 먼저 입히고 그 위에 흙먼지를 얹는다(WebGL2 와 같은 차례)
export const crowdSurface = detail => build(detail, null, W.TSL.instanceColor);
export const litSurface = (detail, light) => build(detail, light);

/* ═ 2. 땅 위의 것 ═ */
const flat = o => new W.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, ...o });
export function contact() {
  const m = flat({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), p = positionGeometry.xy, a = max(0, dot(p, p).oneMinus()).toVar(); m.fragmentNode = vec4(.0030, .0015, .0010, a.mul(mix(a, 1, a.mul(.35))).mul(attribute('strength', 'float'))); return m;
}
export function prints(life) {
  const time = { value: 0 }, t = live(time), m = flat({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), born = attribute('born', 'vec2'), axis = varying(attribute('axis', 'vec2')), seed = varying(born.y), age = t.sub(born.x), on = step(0, age).mul(smoothstep(life * .45, life, age).oneMinus()), alpha = varying(on), p = varying(positionGeometry.xy);
  m.positionNode = select(on.greaterThan(0), positionLocal, vec3(0, -60, 0));      // 아직 찍히지 않았거나 지워진 자국은 그리지 않는다
  const ht = Fn(([q]) => { const k = ns(q.mul(4).add(seed.mul(37))).sub(.5).toVar(), r = length(q.sub(vec2(0, .12)).div(vec2(.50, .56))).add(k.mul(.34)).toVar(), pit = smoothstep(.62, 1.02, r).oneMinus(), frog = smoothstep(.16, .42, length(q.sub(vec2(0, -.10)).div(vec2(.62, 1)))).oneMinus(), lip = smoothstep(.86, 1.10, r).mul(smoothstep(1.10, 1.72, r).oneMinus()).mul(mix(.35, 1, smoothstep(.3, -.6, q.y))); return lip.mul(k.add(.55)).sub(pit.mul(frog.mul(.55).oneMinus())); });
  m.fragmentNode = Fn(() => { const e = .05, c = ht(p).toVar(), g = vec2(ht(p.add(vec2(e, 0))).sub(c), ht(p.add(vec2(0, e))).sub(c)).div(e), s = clamp(dot(g, axis).mul(-.22), -1, 1).toVar(), hollow = smoothstep(-.1, -.9, c), fade = smoothstep(.72, 1, length(p)).oneMinus(), dark = clamp(max(s.negate(), 0).mul(.66).add(hollow.mul(.30)), 0, .66).toVar(), bright = max(s, 0).mul(.42).toVar(), a = max(dark, bright).mul(alpha).mul(fade).mul(smoothstep(16, 34, positionView.z.negate()).oneMinus()).toVar(); Discard(a.lessThan(.01)); return vec4(mix(vec3(.060, .032, .020), vec3(.86, .50, .235), bright.div(max(dark.add(bright), 1e-3))), a); })();
  return { material: m, time };
}
// WebGPU 의 점은 크기가 1화소뿐이라 사각형을 카메라 쪽으로 세워 그린다
export function dust({ cap, sun }) {
  const g = new W.InstancedBufferGeometry(), B = (n, k) => { const a = new W.InstancedBufferAttribute(new Float32Array(cap * k), k); a.setUsage(W.DynamicDrawUsage); g.setAttribute(n, a); return a; }, px = { value: 1 }; g.setAttribute('position', new W.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
  const pos = B('at', 3), data = B('d', 4), lift = B('lift', 1), at = attribute('at', 'vec3'), d = attribute('d', 'vec4'), S = uniform(sun), m = flat({ side: W.DoubleSide }), v = modelViewMatrix.mul(vec4(at, 1)).toVar(), dist = max(v.z.negate(), .1), size = min(d.x, dist.mul(.5));
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v.xy.add(positionGeometry.xy.mul(size)), v.zw)); const phase = max(0, dot(normalize(at.sub(W.TSL.cameraPosition)), S)), a = varying(vec4(d.y.mul(smoothstep(.45, 2.4, v.z.negate())), d.z, d.w, pow(phase, 3))), base = varying(vec2(attribute('lift', 'float'), size)), q = varying(vec2(positionGeometry.x, positionGeometry.y.negate()));
  m.fragmentNode = Fn(() => {
    const above = base.x.sub(q.y.mul(base.y)).toVar(), w = a.y.mul(6.283).add(1), c = cos(w), s = sin(w), e = vec2(c.mul(q.x).add(s.mul(q.y)), s.negate().mul(q.x).add(c.mul(q.y))), chunk = a.z.greaterThan(.5).toVar(), cut = e.x.abs().mul(1.25).add(e.y.abs().mul(.9)).greaterThan(.42).or(above.lessThan(0));
    const k = ns(q.mul(4.2).add(a.y.mul(40))).mul(.55).add(ns(q.mul(9.5).add(a.y.mul(17))).mul(.30)).add(ns(q.mul(21).add(a.y.mul(71))).mul(.15)).toVar(), r = length(q.mul(vec2(1, 1.16))).mul(2).toVar(), o = smoothstep(.02, .98, r.add(k.sub(.5).mul(.95))).oneMinus().mul(smoothstep(.72, 1, r).oneMinus()).mul(smoothstep(-.03, .16, above)).mul(a.x).toVar();
    Discard(select(chunk, cut, o.lessThan(.004))); const thin = smoothstep(.25, 1, r.add(k.sub(.5).mul(.6))), top = smoothstep(.40, -.45, q.y), shade = mix(vec3(.30, .175, .092), vec3(.56, .345, .18), top), glow = mix(vec3(.92, .53, .215), vec3(1.70, .98, .40), thin), soft = mix(shade, glow, a.w.mul(top.mul(.66).add(.34)).mul(thin.mul(.45).add(.55)));
    return select(chunk, vec4(mix(vec3(.105, .056, .027), vec3(.62, .34, .145), smoothstep(.05, -.35, q.y).mul(a.w.mul(.65).add(.35))), a.x), vec4(soft, o.mul(.82)));
  })();
  return { object: new W.Mesh(g, m), pos, data, lift, px, flush(n) { g.instanceCount = n; pos.needsUpdate = data.needsUpdate = lift.needsUpdate = true; } };
}
export const spark = color => new W.LineBasicNodeMaterial({ color, transparent: true, opacity: 0, depthWrite: false });

/* ═ 3. 하늘 ═ */
const fb = Fn(([p0]) => { const p = vec2(p0).toVar(), a = float(0).toVar(), w = float(.5).toVar(); Loop(5, () => { a.addAssign(ns(p).mul(w)); p.assign(p.mul(2.03).add(7.1)); w.mulAssign(.5); }); return a; });
function skyColor(U, d) {
  const u = k => uniform(U[k].value), y = max(d.y, 0), G = u('glow'); let c = mix(u('skyLow'), u('skyMid'), smoothstep(0, .42, y)); c = mix(c, u('skyTop'), smoothstep(.35, 1, y)); const s = max(dot(d, u('sun')), 0).toVar(); c = c.add(u('glowCol').mul(pow(s, 6).mul(G.x).add(pow(s, G.w).mul(G.y)).add(G.z.mul(smoothstep(.99964, .99981, s)))));
  const q = d.xz.div(y.add(.16)).toVar(), m = smoothstep(.46, .78, fb(q.mul(.85).add(vec2(3, 1))).mul(smoothstep(.02, .18, d.y))); return mix(c, mix(vec3(.62, .56, .52), vec3(1, .92, .80), fb(q.mul(1.9).add(4))), m.mul(.52));
}
export function sky(U) {
  const m = new W.MeshBasicNodeMaterial({ side: W.BackSide, depthWrite: false, fog: false }), p = cameraProjectionMatrix.mul(vec4(mat3(cameraViewMatrix).mul(positionGeometry), 1)).toVar(); m.vertexNode = vec4(p.xy, p.w, p.w); m.fragmentNode = Fn(() => vec4(skyColor(U, normalize(varying(positionGeometry)).toVar()), 1))(); return m;
}
export function skyBox(U) {
  const m = new W.MeshBasicNodeMaterial({ side: W.BackSide, fog: false }); m.colorNode = Fn(() => { const d = normalize(varying(positionGeometry)).toVar(); return select(d.y.greaterThan(0), skyColor(U, d), mix(uniform(U.groundNear.value), uniform(U.groundDeep.value), smoothstep(0, .6, d.y.negate()))); })(); return m;
}
