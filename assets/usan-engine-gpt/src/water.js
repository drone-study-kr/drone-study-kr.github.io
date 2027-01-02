/* B. 물: Ocean Engine v1.0(거스트너 파도 8겹) → war-engine → 노르망디 v2 를 거친 바다를 작품에서 떼어 낸 것. 바다 · 강 · 항구가 함께 쓴다.
   이어받은 것: 여러 크기의 파도, 물결 기울기로 흔들리는 하늘 반사와 거울상, 프레넬, 뱃전 거품 · 뱃머리 물결 · 항적, 부서지는 물마루
   새로 만든 것: 물 바닥의 높이 그림(bed)으로 어떤 해안에서도 깊이 · 색 · 물가 거품이 정해진다(예전에는 곧은 해변 하나뿐), 발 · 물체가 낸 파문 24개, 구름 그림자 */
import { Mesh, BufferGeometry, BufferAttribute, MeshBasicNodeMaterial, DoubleSide, RenderTarget, HalfFloatType, LinearMipmapLinearFilter, Vector4, Color } from './three.js';
import { Fn, vec2, vec3, vec4, float, uniformArray, texture, positionGeometry, positionWorld, cameraPosition, varying, length, normalize, sin, cos, max, min, abs, clamp, mix, smoothstep, pow, exp, dot, reflect, fwidth, Loop, If } from './tsl.js';
export const RINGS = 24, CALM = .32;   /* CALM: 배 둘레에서 파도 높이를 남기는 비율 */
function grid(I, W) { const D = new Float32Array((I + 1) * (W + 1) * 3), X = new Uint32Array(I * W * 6); let z = 0; for (let y = 0; y <= W; y++) for (let x = 0; x <= I; x++) { D[z++] = x / I * 2 - 1; D[z++] = y / W; D[z++] = 0; } z = 0; for (let y = 0; y < W; y++) for (let x = 0; x < I; x++) { const a = x + y * (I + 1), b = a + I + 1; X[z++] = a; X[z++] = a + 1; X[z++] = b; X[z++] = a + 1; X[z++] = b + 1; X[z++] = b; } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(D, 3)); g.setIndex(new BufferAttribute(X, 1)); return g; }
export function makeSea(U, T, sky, o) {
  const HULLS = o.hulls || 6;
  const A = uniformArray(Array.from({ length: 8 }, () => new Vector4()), 'vec4'), B = uniformArray(Array.from({ length: 8 }, () => new Vector4()), 'vec4'), H = uniformArray(Array.from({ length: HULLS }, () => new Vector4(0, 1e5, 1, 0)), 'vec4'), K = uniformArray(Array.from({ length: HULLS }, () => new Vector4(1, 1, 0, 0)), 'vec4'), Q = uniformArray(Array.from({ length: RINGS }, () => new Vector4(0, 1e5, 0, 0)), 'vec4'), QS = uniformArray(Array.from({ length: RINGS }, () => new Vector4(1, 0, 0, 0)), 'vec4'), G4 = uniformArray(Array.from({ length: 4 }, () => new Vector4(0, 1e5, 1, 0)), 'vec4');
  /* 물 깊이(m). 그림 밖은 깊은 물로 본다 */
  const lay = T.bed ? texture(T.bed) : null, deepAt = p => { if (!lay) return float(200); const q = p.sub(U.bed.xy).div(U.bed.z.mul(2)).add(.5), inn = smoothstep(.5, .46, max(abs(q.x.sub(.5)), abs(q.y.sub(.5)))); return mix(float(200), U.bed.w.sub(lay.sample(q).level(0).r), inn); };
  const mat = new MeshBasicNodeMaterial({ side: DoubleSide, fog: true, transparent: true, depthWrite: true }), sat = x => clamp(x, 0, 1);
  const p0 = Fn(() => { const r = exp(positionGeometry.y.mul(6.6)).sub(1).div(Math.exp(6.6) - 1).mul(15000).add(U.near), a = positionGeometry.x.mul(U.spread), f = U.fwd; return U.foot.add(f.mul(cos(a)).add(vec2(f.y.negate(), f.x).mul(sin(a))).mul(r)); })(), P = varying(p0, 'vSeaP');
  /* 얕은 곳 0 → 깊은 곳 1 */
  const shoal = p => lay ? sat(deepAt(p).div(U.bedD)) : float(1);
  mat.positionNode = Fn(() => { const q = p0.toVar(), w = vec3(q.x, 0, q.y).toVar(), d = length(q.sub(U.foot)), sh = shoal(q).toVar(), cm = float(1).toVar(); Loop(HULLS, ({ i }) => { const h = H.element(i), k = K.element(i), e = q.sub(h.xy), u = vec2(e.x.mul(h.z).sub(e.y.mul(h.w)).div(k.x.mul(1.1).add(1)), e.x.mul(h.w).add(e.y.mul(h.z)).div(k.y.mul(1.7).add(1))); cm.assign(min(cm, smoothstep(.95, 2.3, length(u)))); }); const calm = mix(CALM, 1, cm); Loop(8, ({ i }) => { const a = A.element(i), b = B.element(i), k = smoothstep(o.far * 3.6, o.far, d.mul(a.z)), ph = a.z.mul(dot(a.xy, q)).sub(b.x), am = a.w.mul(k).mul(mix(U.shoal, 1, sh)).mul(calm), c = cos(ph).mul(b.y).mul(am); w.addAssign(vec3(a.x.mul(c), sin(ph).mul(am), a.y.mul(c))); });
    /* 큰 사건(고래 · 배 · 바위)이 만든 너울: 사건 시각과 같은 시계로 퍼진다 */ Loop(4, ({ i }) => { const e = G4.element(i), r = length(q.sub(e.xy)), u = r.sub(e.z); w.y.addAssign(cos(u.mul(.9)).mul(exp(u.mul(u).mul(-.10))).mul(e.w)); }); return w; })();
  const rt = new RenderTarget(16, 9, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, samples: 0 }), rT = texture(rt.texture);
  const ggx = (c, r) => { const a = r.mul(r), d = c.mul(c).mul(a.sub(1)).add(1); return a.div(d.mul(d).mul(Math.PI)); };
  mat.colorNode = Fn(() => {
    const W = positionWorld.toVar(), toW = W.sub(cameraPosition).toVar(), D = length(toW).toVar(), v = toW.div(D).toVar(), q = P.toVar(), fw = max(length(fwidth(q)).mul(.7), 5e-4).toVar(), N = vec3(0, 1, 0).toVar(), jx = float(0).toVar(), jz = float(0).toVar(), jw = float(0).toVar(), sh = shoal(q).toVar();
    Loop(8, ({ i }) => { const a = A.element(i), b = B.element(i), lod = smoothstep(2.6, .9, a.z.mul(fw)), ph = a.z.mul(dot(a.xy, q)).sub(b.x), ka = a.z.mul(a.w).mul(lod).mul(mix(U.shoal, 1, sh)).toVar(), s = sin(ph), c = cos(ph), j = b.y.mul(ka).mul(s).toVar(); N.subAssign(vec3(a.x.mul(ka).mul(c), j, a.y.mul(ka).mul(c))); jx.addAssign(a.x.mul(a.x).mul(j)); jz.addAssign(a.y.mul(a.y).mul(j)); jw.addAssign(a.x.mul(a.y).mul(j)); });
    const J = float(1).sub(jx).mul(float(1).sub(jz)).sub(jw.mul(jw)).toVar(), g = q.add(U.off), wd = U.wd, x = vec2(dot(g, wd), dot(g, vec2(wd.y.negate(), wd.x))).toVar(), t = U.t;
    const R = (k, r, sp) => texture(T.ripple, (r ? vec2(x.x.mul(r[0]).sub(x.y.mul(r[1])), x.x.mul(r[1]).add(x.y.mul(r[0]))) : x).mul(k).add(vec2(t.mul(sp[0]), t.mul(sp[1]))));
    const a1 = R(.0125, 0, [-.016, 0]), a2 = R(.047, 0, [-.04, .006]), a3 = R(.128, [.8, .6], [-.075, .021]), a4 = R(.41, [.6, -.8], [-.13, -.05]), gust = R(.0031, 0, [-.01, .003]).b.toVar(), ch = U.chop.mul(gust.mul(1.15).add(.42)).toVar(), l1 = smoothstep(26, 5, fw), l2 = smoothstep(7, 1, fw), l3 = smoothstep(.6, .05, fw);
    const sl = a1.xy.sub(.5).mul(.5).mul(l1).add(a2.xy.sub(.5).mul(.70).mul(l2)).add(a3.xy.sub(.5).mul(.60).mul(l2)).add(a4.xy.sub(.5).mul(.30).mul(l3)).toVar(), sw = wd.mul(sl.x).add(vec2(wd.y.negate(), wd.x).mul(sl.y)); N.subAssign(vec3(sw.x.mul(ch), 0, sw.y.mul(ch))); 
    /* 파문: 발이나 물체가 닿은 자리에서 퍼지는 고리. 그림을 얹지 않고 기울기만 바꾼다 */
    const rf = float(0).toVar(); if (o.rings) Loop(RINGS, ({ i }) => { const e = Q.element(i); If(e.w.greaterThan(0), () => { /* 빈 고리는 셈하지 않는다 */ const dd = W.xz.sub(e.xy).toVar(), r = length(dd).max(.01), s_ = QS.element(i).x, R = e.z.mul(.85).mul(s_.sqrt()).add(s_.mul(.06)), w = e.z.mul(.10).mul(s_.sqrt()).add(s_.mul(.07)), env_ = exp(r.sub(R).div(w).pow(2).negate()).mul(e.w).toVar(); N.subAssign(vec3(dd.x, 0, dd.y).div(r).mul(sin(r.sub(R).mul(float(5).div(w.mul(3)))).mul(env_).mul(.55))); rf.addAssign(env_.mul(smoothstep(s_.mul(.5), 0, e.z))); }); });
    N.y.assign(max(N.y, .12)); const n = normalize(N).toVar(); n.assign(normalize(n.sub(v.mul(max(float(.035).sub(dot(n, v.negate())), 0)))));
    const nv = max(dot(n, v.negate()), .035).toVar(), r = reflect(v, n).toVar(); r.assign(normalize(vec3(r.x, abs(r.y).add(.015), r.z))); const ro = clamp(float(.075).add(U.chop.mul(.1)).add(smoothstep(.15, 6, fw).mul(.16)), .05, .4).toVar(), F = float(.02).add(pow(float(1).sub(nv), 5).mul(.98).mul(float(1).sub(ro.mul(.65)))).toVar();
    const env = sky.radiance(normalize(r.add(vec3(0, ro.mul(.25), 0))), ro.mul(9).add(1)).toVar();
    /* 배와 해안의 거울상 */
    const c4 = U.mvp.mul(vec4(W.x, mix(float(0), W.y, .35), W.z, 1)), uv = vec2(c4.x.div(c4.w).mul(.5).add(.5), c4.y.div(c4.w).mul(-.5).add(.5)).toVar(); uv.addAssign(vec2(n.x, n.z.negate()).mul(float(10).div(D.add(14))).mul(.55).mul(mix(U.surf.mul(.6).add(.4), 1, sh))); const inS = smoothstep(-.02, .0, uv.y).mul(smoothstep(1.02, 1, uv.y)), mr = rT.sample(clamp(uv, .001, .999)).level(ro.mul(7)).toVar(), mk = sat(mr.a).mul(inS).mul(U.mirror).toVar(); env.assign(mix(env, mr.rgb.div(max(mr.a, .001)), mk));
    const hi = sat(W.y.div(max(U.crest, .4)).mul(.6).add(.3)).toVar(), thin = pow(hi, 2.2).mul(float(1).sub(nv).mul(.65).add(.35)), bk = pow(sat(dot(normalize(v.xz), normalize(U.key.xz)).mul(.5).add(.5)), 3);
    const sh0 = (sky.shade ? sky.shade(W) : float(1)).toVar(), deep = mix(U.shal, U.deep, sh).mul(sh0.mul(.35).add(.65)), body = deep.mul(hi.mul(.7).add(.75)).add(U.sss.mul(thin).mul(bk.mul(1.6).add(.35)).mul(U.keyC.g.mul(1.1))).add(U.fdC.mul(U.fl).mul(vec3(.004, .010, .010))).toVar(), C = mix(body, env, F).toVar();
    const spec = (L, rr, mx) => { const h = normalize(L.sub(v)); return min(ggx(sat(dot(n, h)), rr), mx).mul(pow(float(1).sub(sat(dot(L, h))), 5).mul(.97).add(.03)); };
    C.addAssign(U.keyC.mul(sh0).mul(spec(U.key, ro.mul(1.05), 60)).mul(U.glit).mul(sat(dot(n, U.key).mul(4).add(.25))).mul(mk.oneMinus()));
    /* 불빛이 물에 어린다 */
    const fl = U.fire.xyz.sub(W), fd = length(fl), fL = fl.div(fd), fr = normalize(fL.sub(v)); C.addAssign(U.fireC.mul(U.fire.w).mul(ggx(sat(dot(n, fr)), ro.mul(1.7)).mul(.045).add(.004)).mul(float(900).div(fd.mul(fd).add(900))));
    /* 거품: 부서지는 물마루 · 배 둘레 · 항적 · 물가 */
    const f1 = texture(T.foam, x.mul(.083).add(vec2(t.mul(-.01), 0))), f2 = texture(T.foam, vec2(x.x.mul(.6).sub(x.y.mul(.8)), x.x.mul(.8).add(x.y.mul(.6))).mul(.237)), net = f1.r.mul(.62).add(f2.r.mul(.38)).toVar(), wsk = texture(T.foam, vec2(x.x.mul(.0062).sub(t.mul(.003)), x.y.mul(.022))).b.mul(texture(T.foam, vec2(x.x.mul(.016), x.y.mul(.061))).b).toVar();
    const fo = smoothstep(.9, .3, J).mul(1.55).mul(smoothstep(.4, .82, hi.add(gust.mul(.25)))).toVar(); fo.addAssign(smoothstep(.44, .97, hi).mul(.55).add(.4).mul(smoothstep(.2, .46, wsk))); fo.mulAssign(U.foam); const dk = float(1).toVar(), fs = float(0).toVar() /* 배가 만든 흰 물 */;
    Loop(HULLS, ({ i }) => { const h = H.element(i), k = K.element(i), d = W.xz.sub(h.xy), u = vec2(d.x.mul(h.z).sub(d.y.mul(h.w)), d.x.mul(h.w).add(d.y.mul(h.z))).toVar(), L = k.x, b = k.y, s = k.z;
      /* 이 배의 물살과 그늘이 닿는 칸 밖이면 건너뛴다. 빈 자리(L = 0)도 여기서 빠진다 */ const reach = b.mul(1.2).add(2.2).div(max(U.key.y, .16)).add(2), wide = b.mul(2.2).add(max(L.sub(u.x), 0).mul(.44)).add(reach);
      If(L.greaterThan(0).and(u.x.lessThan(L.mul(1.3).add(reach))).and(u.x.greaterThan(L.mul(-9))).and(abs(u.y).lessThan(wide)), () => {
      const e = pow(max(float(1).sub(pow(abs(clamp(u.x.div(L), -1, 1)), 3)), 0), .55).mul(b), side = abs(u.y).sub(e).toVar(), inL = smoothstep(L.mul(1.16), L.mul(.98), abs(u.x)), sc = b.mul(.42).add(.7);
      const edge = exp(max(side, 0).div(sc).mul(float(1.5).sub(f1.g.mul(.5))).negate()).mul(inL).mul(f1.g.mul(.6).add(.7)).mul(s.mul(.9).add(.35)), back = L.mul(1.02).sub(u.x), bow = exp(abs(side.sub(back.mul(.30)).add(b.mul(.15))).div(sc.mul(1.1)).negate()).mul(smoothstep(L.mul(-.02), L.mul(.12), back)).mul(exp(max(back, 0).div(L).mul(-1.1))).mul(s);
      const ast = max(u.x.negate().sub(L.mul(.94)), 0).toVar(), wake = exp(pow(abs(u.y).div(ast.mul(.055).add(b.mul(.95))), 2).negate()).mul(exp(ast.div(L).mul(k.w).negate())).mul(smoothstep(L.mul(.92), L.mul(1.06), u.x.negate())).mul(f1.g.mul(.75).add(.5)).mul(s);
      fo.addAssign(edge.mul(1.75).add(bow.mul(1.9)).add(wake.mul(1.7))); dk.mulAssign(float(1).sub(exp(max(side, 0).mul(-.55)).mul(inL).mul(.42)));
      /* 배와 물의 맞닿음(U.ship): 선수 포말, 켈빈 각(19.5°)으로 벌어지는 V자 항적과 그 잔물결, 해 반대쪽으로 눕는 접촉 그늘. 세기는 빠르기 s 를 따른다 */
      If(U.ship.greaterThan(0), () => {
        const bk = L.mul(1.0).sub(u.x).toVar(), on = smoothstep(0, L.mul(.10), bk).toVar(), arm = abs(u.y).sub(b.mul(.30)).sub(bk.mul(.354)).toVar(), w = bk.mul(.040).add(b.mul(.16)).add(.25).toVar(), fade = exp(bk.div(L.mul(3.4)).negate()).mul(on).mul(smoothstep(.08, .55, s)).toVar();
        const crest = exp(pow(arm.div(w), 2).negate()).mul(fade).toVar(), lace = f1.r.mul(.9).add(f2.g.mul(.6)); fs.addAssign(crest.mul(lace.add(.3)).mul(2.5));
        /* 뱃머리를 감싸는 흰 물: 앞으로 밀려난 둔덕과 옆구리로 갈라져 나가는 두 가닥 */ const nose = length(vec2(u.x.sub(L.mul(1.0)).div(L.mul(.20).add(1.8)), u.y.div(b.mul(.95).add(1.5)))), curl = abs(u.y).sub(b.mul(.50)).sub(bk.mul(.48)).div(b.mul(.34).add(.8).add(bk.mul(.05))); fs.addAssign(edge.mul(1.15)); fs.addAssign(exp(nose.mul(nose).mul(1.2).negate()).mul(smoothstep(.08, .7, s)).mul(f1.g.mul(.6).add(.9)).mul(3.1)); fs.addAssign(exp(curl.mul(curl).negate()).mul(smoothstep(0, L.mul(.05), bk)).mul(exp(bk.div(L.mul(.9)).negate())).mul(smoothstep(.1, .8, s)).mul(f2.g.mul(.8).add(.7)).mul(2.9));
        /* 항적 안쪽의 거품띠: 가운데는 매끈하고 가장자리가 흰 */ const as2 = max(u.x.negate().sub(L.mul(.9)), 0).toVar(), ww = b.mul(.75).add(as2.mul(.05)).toVar(); fs.addAssign(exp(pow(abs(u.y).sub(ww).div(ww.mul(.42).add(.3)), 2).negate()).mul(exp(as2.div(L.mul(3.0)).negate())).mul(smoothstep(0, L.mul(.1), as2)).mul(s).mul(f2.r.mul(.9).add(.3)).mul(.95));
        /* 접촉 그늘: 뱃몸을 해 반대쪽 물 위로 눕힌다 */ const kh = U.key.xz.mul(b.mul(1.2).add(2.2).div(max(U.key.y, .16))), kd = vec2(kh.x.mul(h.z).sub(kh.y.mul(h.w)), kh.x.mul(h.w).add(kh.y.mul(h.z))), U0 = vec2(u.x.div(L), u.y.div(b)).toVar(), D0 = vec2(kd.x.div(L), kd.y.div(b)).toVar(), q0 = clamp(dot(U0, D0).negate().div(max(dot(D0, D0), .001)), 0, 1), rr = length(U0.add(D0.mul(q0))); dk.mulAssign(float(1).sub(smoothstep(1.22, .72, rr).mul(.52).mul(clamp(U.keyC.g.mul(1.6), 0, 1)))); dk.mulAssign(float(1).sub(exp(max(side, 0).div(b.mul(.35).add(.4)).negate()).mul(inL).mul(.34)));
      }); }); });
    /* 물가: 깊이를 바닥 기울기로 나눠 물가까지의 거리로 바꾸고, 밀려오는 흰 줄을 얹는다 */
    if (lay) { const bd = deepAt(W.xz).mul(U.bedK).toVar(), rol = sin(bd.mul(.30).add(t.mul(.75)).add(f1.b.mul(2.2)).add(gust.mul(5))); fo.addAssign(U.surf.mul(smoothstep(62, 4, bd).mul(smoothstep(.35, .98, rol)).mul(1.35).add(smoothstep(9, 0, bd).mul(.75)).add(smoothstep(90, 10, bd).mul(.22)))); }
    fo.addAssign(rf.mul(1.1)); fo.addAssign(fs);
    const sf = clamp(fw.mul(1.6), .05, .4), cov = smoothstep(float(.98).sub(fo.mul(.92)).sub(sf), float(1.5).sub(fo.mul(.56)).add(sf), net.add(.34)), a = sat(mix(cov, sat(fo.mul(.4)), smoothstep(.6, 4.5, fw)).mul(sat(fo.mul(2.2)))).toVar(), lit = sky.radiance(normalize(vec3(n.x, 1, n.z)), 6).mul(.74).mul(n.y.mul(.45).add(.55)).add(U.keyC.mul(.17).mul(sat(dot(n, U.key).mul(1.4).add(.18)).mul(.9).add(.1))).add(U.fdC.mul(U.fl).mul(.02)).toVar();
    /* 배의 흰 물은 낮은 눈높이에서도 남는다: 무늬가 뭉개지는 먼 화소에서는 덮인 몫으로 센다. 물방울이 섞여 물결 거품보다 희다 */ const wa = sat(smoothstep(.22, 1.5, fs.mul(mix(net.mul(1.25).add(.35), 1, smoothstep(.8, 5, fw)))).mul(.96)).toVar(), wl = lit.add(U.keyC.mul(sat(dot(n, U.key).mul(.7).add(.35))).mul(.46)).toVar(); lit.assign(mix(lit, wl, wa)); a.assign(max(a, wa));
    C.assign(mix(C, lit.mul(float(.62).add(f2.g.mul(.36)).add(a4.x.sub(.5).mul(.3))), a.mul(.94))); C.mulAssign(mix(dk, 1, a)); return max(C, 0);
  })();
  /* 물이 얕아질수록 옅어져 모래의 물막으로 이어진다. 잘린 종이 같은 경계가 생기지 않는다 */
  if (lay) { const dp = positionWorld.y.sub(U.bed.w).add(deepAt(positionWorld.xz)); mat.opacityNode = smoothstep(.002, .09, dp).mul(mix(.62, 1, sat(dp.mul(U.clear)))); } else mat.opacityNode = float(1);
  mat.outputNode = null;
  const mesh = new Mesh(grid(...o.grid), mat); mesh.frustumCulled = false;
  let W = [], amp = 0; const G = 9.81;
  let rn = 0, gn = 0;
  return { mesh, mat, rt, H, K, Q, mirror: rT, n: HULLS,
    /* 파문 하나: 닿은 지 age 초, 세기 k */
    ring(x, z, age, k, s = 1) { const L = 2.6 * Math.sqrt(s); if (rn >= RINGS || k < .01 || age < 0 || age > L) return; QS.array[rn].x = s; Q.array[rn++].set(x, z, age, k * Math.exp(-age / L * 3.5)); },
    /* 너울 하나: 앞머리가 R(m) 만큼 나아갔고 높이가 a(m) */
    swellRing(x, z, R, a) { if (gn < 4 && Math.abs(a) > .004) G4.array[gn++].set(x, z, R, a); },
    /* waves: [[파장, 높이, 방향°, 뾰족함]] */
    setup(waves) { amp = 0; W = waves.map((z, i) => { const k = 2 * Math.PI / z[0], a = z[2] * Math.PI / 180, om = Math.sqrt(G * k); amp += z[1]; return { k, a: z[1], x: Math.cos(a), z: Math.sin(a), q: Math.min(1, z[3] / (k * z[1] * 8)), ph: t => om * t + i * 1.913 }; }); W.forEach((w, i) => A.array[i].set(w.x, w.z, w.k, w.a)); U.crest.value = amp * .55; },
    tick(t) { W.forEach((w, i) => B.array[i].set(w.ph(t) % (2 * Math.PI), w.q, 0, 0)); },
    height(x, z, t) { let s = 0; for (const w of W) s += Math.sin(w.k * (w.x * x + w.z * z) - w.ph(t)) * w.a; return s; },
    /* 카메라가 타는 긴 너울(30m 이상)만의 높이 */
    low(x, z, t) { let s = 0; for (const w of W) if (w.k < .21) s += Math.sin(w.k * (w.x * x + w.z * z) - w.ph(t)) * w.a; return s; },
    /* 뱃몸 아래 긴 너울의 평균. 배보다 짧은 파도는 서로 지워진다 */
    swell(x, z, yaw, L, Bm, t) { const c = Math.cos(yaw), s = Math.sin(yaw); let y = 0; for (const u of [-.8, -.4, 0, .4, .8]) for (const v of [-.8, .8]) y += this.low(x + c * u * L + s * v * Bm, z - s * u * L + c * v * Bm, t) / 10; return y; },
    /* 뱃몸이 걸친 너울의 기울기(도): [앞뒤, 좌우]. 뱃머리가 들리면 + */
    tilt(x, z, yaw, L, Bm, t) { const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => { let a = 0; for (const w of W) if (w.k * L < 9) a += Math.sin(w.k * (w.x * (x + c * u + s * v) + w.z * (z - s * u + c * v)) - w.ph(t)) * w.a; return a; }, d = 180 / Math.PI, a = L * .36, b = Math.max(1.6, Bm * .5); return [Math.atan((at(a, 0) - at(-a, 0)) / (2 * a)) * d, -Math.atan((at(0, b) - at(0, -b)) / (2 * b)) * d]; },
    hull(i, x, z, yaw, L, b, speed = 0, decay = .22) { H.array[i].set(x, z, Math.cos(yaw), Math.sin(yaw)); K.array[i].set(L, b, speed, decay); }, clear() { for (let i = 0; i < HULLS; i++) this.hull(i, 0, 1e5, 0, 1, 1, 0); rn = gn = 0; for (let i = 0; i < RINGS; i++) Q.array[i].set(0, 1e5, 9, 0); for (let i = 0; i < 4; i++) G4.array[i].set(0, 1e5, 1, 0); }, dispose() { rt.dispose(); mesh.geometry.dispose(); mat.dispose(); } };
}
