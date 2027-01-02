// WebGPU 로 그리는 법. glsl.js 와 terrain.js · air.js · motes.js 의 GLSL 을 TSL 로 그대로 옮겼다. 한쪽을 고치면 다른 쪽도 고친다
import * as W from '../vendor/three-r188/three-webgpu.js';
import { WAVES, KINDS } from './wind.js';
import { MAX_FIRES } from './motes.js';
const { Fn, If, Discard, abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, cross, dFdx, dFdy, dot, exp, float, floor, fract, int, length, max, min, mix, mod, modelWorldMatrix, normalView, normalViewGeometry, normalWorldGeometry, normalize, output, positionGeometry, positionLocal, positionView, positionWorld, pow, property, select, sign, sin, smoothstep, sqrt, step, texture, uniform, uniformArray, varying, varyingProperty, vec2, vec3, vec4 } = W.TSL;

export function painter({ T, U, tier, patched }) {
  /* 값은 glsl.js 와 같은 U 한 벌. 숫자만 해마다 읽어 온다 */
  const u = {}; for (const k in U) { const v = U[k].value; if (v && v.isTexture) u[k] = v; else if (Array.isArray(v)) u[k] = uniformArray(v); else if (typeof v === 'number') u[k] = uniform(0).onRenderUpdate(() => U[k].value); else u[k] = uniform(v); }
  const tx = (q, lod) => lod ? texture(u.livNoise, q).level(0) : texture(u.livNoise, q), w = u.livWind, wd = w.xy;
  const gust = (q, t) => w.z.mul(WAVES.reduce((s, [k, o, p, a]) => s.add(sin(q.mul(k).sub(t.mul(o)).add(p)).mul(a)), float(0)).mul(w.w).add(1));
  const run = (q, a, b) => w.z.mul(b.sub(a).add(w.w.mul(WAVES.reduce((s, [k, o, p, m]) => s.add(cos(q.mul(k).add(p).sub(b.mul(o))).sub(cos(q.mul(k).add(p).sub(a.mul(o)))).mul(m / o)), float(0)))));

  /* ═ 땅 ═ */
  const H = property('float', 'livH'), K = property('float', 'livK'), G = property('vec2', 'livG');
  const groundColor = base => Fn(() => {
    const b0 = vec4(base).toVar(), c = b0.rgb.toVar(), P = positionWorld, px = dFdx(P).toVar(), py = dFdy(P).toVar(), n0 = normalWorldGeometry.normalize(), N = select(n0.y.lessThan(0), n0.negate(), n0).toVar(), dist = length(P.sub(cameraPosition)), C = u.livCliff, Sd = u.livSand, Mo = u.livMoss, hs = n => fract(sin(n.mul(12.9898)).mul(43758.5453)), tg4 = (q, x, y) => texture(u.livNoise, q).grad(x, y);
    const sl = clamp(N.y, 0, 1).oneMinus().toVar(), a = tx(P.xz.mul(.0173).add(.13)).rgb.toVar(), b = tx(P.xz.mul(.117).add(vec2(.4, .7)).add(P.y.mul(.031))).rga.toVar(), near = select(u.livNear.greaterThan(0), smoothstep(u.livNear.mul(.35), max(u.livNear, .001), dist).oneMinus(), 0).toVar();
    const cliff = smoothstep(C.x, C.y, sl.add(b.g.sub(.5).mul(.16))).mul(C.w).toVar(), face = float(0).toVar(), thin = float(0).toVar(), crack = float(0).toVar(), rock = vec3(c).toVar();
    If(cliff.greaterThan(.003), () => {
      const q = P.y.add(a.r.sub(.5).mul(C.z).mul(1.15)).add(dot(P.xz, vec2(.045, -.028))).div(C.z).toVar(), f = fract(q).toVar(), e = hs(floor(q)).toVar(), sub = q.mul(4.3).add(e.mul(5)).toVar(), si = floor(sub).toVar(); face.assign(smoothstep(0, .16, f).mul(smoothstep(.70, 1, f).oneMinus())); thin.assign(mix(hs(si.add(.5)), hs(si.add(1.5)), smoothstep(.70, 1, sub.sub(si))));
      const tg = normalize(vec2(N.z.negate(), N.x).add(1e-4)).toVar(), at = v => vec2(dot(v.xz, tg).mul(.061), v.y.mul(.017)); crack.assign(smoothstep(.02, .30, tg4(at(P).add(vec2(0, e)), at(px), at(py)).b).oneMinus());
      rock.assign(mix(u.livCb, u.livCa, clamp(e.mul(.55).add(b.r.mul(.55)), 0, 1)).mul(face.mul(.52).add(.56)).mul(mix(.72, 1.18, thin.mul(.62).add(b.b.mul(.38)))).mul(crack.mul(.52).oneMinus()));
    });
    const low = smoothstep(Sd.x, Sd.y, P.y.add(a.g.sub(.5).mul(Sd.y.sub(Sd.x)).mul(.9))).oneMinus(), sand = low.mul(smoothstep(.05, .20, sl).oneMinus()).mul(smoothstep(.46, .68, a.g.mul(.72).add(b.g.mul(.28)).add(dot(N.xz, wd).mul(1.6)))).mul(Sd.z).toVar();
    const shade = dot(N.xz, u.livSun.xz).mul(-.5).div(max(length(N.xz).mul(length(u.livSun.xz)), .05)).mul(smoothstep(.02, .12, sl)).add(.5);
    const moss = smoothstep(.56, .76, a.b.mul(.20).add(b.r.mul(.34)).add(shade.mul(.34)).add(face.oneMinus().mul(cliff).mul(.16)).add(b.g.mul(.10))).mul(smoothstep(Mo.x, Mo.x.add(Mo.y.sub(Mo.x).mul(.25)), P.y)).mul(smoothstep(Mo.y.mul(.8).add(Mo.x.mul(.2)), Mo.y, P.y).oneMinus()).mul(smoothstep(.02, .10, sl)).mul(Mo.z).toVar();
    const rip = sin(dot(P.xz, wd).mul(9).add(a.r.sub(.5).mul(26)).add(b.r.mul(5))).toVar(), on = u.livOn;
    c.assign(mix(c, u.livCs.mul(b.r.mul(.30).add(.84)).mul(rip.mul(near).mul(.085).add(b.b.sub(.5).mul(near).mul(.34)).add(1)), sand.mul(on))); c.assign(mix(c, rock, cliff.mul(on))); c.assign(mix(c, u.livCm.mul(b.r.mul(.9).add(.55)), moss.mul(on)));
    K.assign(max(cliff, moss).mul(on)); G.assign(vec2(0)); H.assign(0);
    if (tier.detail > 1) {
      const gk = near.mul(near).mul(cliff.oneMinus()).mul(Sd.w).mul(on).toVar(); If(gk.greaterThan(.01), () => { const g = P.xz.mul(.31).add(a.rg.mul(.3)).toVar(), gx = px.xz.mul(.31), gy = py.xz.mul(.31), t = tg4(g, gx, gy).a.toVar(); G.assign(vec2(tg4(g.add(vec2(.011, 0)), gx, gy).a.sub(t), tg4(g.add(vec2(0, .011)), gx, gy).a.sub(t)).mul(gk).mul(1.5)); c.mulAssign(gk.mul(t.mul(.55).add(b.b.mul(.45)).sub(.5)).mul(.85).add(1)); });
      H.assign(cliff.mul(face.mul(C.z).mul(.085).add(thin.mul(.030)).sub(crack.mul(.16)).add(b.b.mul(.05))).add(sand.mul(rip.mul(.011).add(b.b.mul(.030)))).add(moss.mul(b.b).mul(.05)).mul(on).mul(near));
    }
    return vec4(c, b0.a);
  })();
  const bump = n0 => Fn(() => { const n = vec3(n0).toVar(), x = dFdx(positionView), y = dFdy(positionView), a = cross(y, n).toVar(), b = cross(n, x).toVar(), d = dot(x, a).toVar(), hx = clamp(dFdx(H), -.12, .12), hy = clamp(dFdy(H), -.12, .12), v = abs(d).mul(n).sub(sign(d).mul(hx.mul(a).add(hy.mul(b)))).toVar(), l = dot(v, v).toVar(); return normalize(select(l.greaterThan(1e-20), v.div(sqrt(max(l, 1e-20))), n).sub(cameraViewMatrix.mul(vec4(G.x, 0, G.y, 0)).xyz)); })();
  const { materialColor, materialRoughness, materialMetalness } = W.TSL;

  /* ═ 공기 ═ [겹친 색, 남는 몫] */
  const mean = (a, b, h) => { const p = max(a, 0).div(h).toVar(), q = max(b, 0).div(h).toVar(), d = q.sub(p).toVar(); return select(abs(d).lessThan(1e-3), exp(p.negate()), exp(p.negate()).sub(exp(q.negate())).div(select(abs(d).lessThan(1e-3), float(1), d))); };
  const air = (c0, drift = tier.drift) => Fn(() => {
    const c = vec3(c0).toVar(), P = positionWorld, V = P.sub(cameraPosition).toVar(), d = length(V).toVar(), ya = cameraPosition.y.sub(u.livAirH.w), yb = P.y.sub(u.livAirH.w), s = max(dot(V.div(max(d, 1e-3)), u.livSun), 0), s2 = s.mul(s).toVar(), g = s2.mul(s2).mul(.55).add(s2.mul(.12)).toVar(), R = u.livAirR, D = u.livAirD, h = u.livAirH, on = u.livAirOn;
    let bank = float(1); if (drift) { const q = P.xz.sub(u.livFlow).mul(.0105); bank = mix(1, smoothstep(.22, .80, tx(q).r.mul(.62).add(tx(q.mul(2.7).add(.3)).g.mul(.38))).mul(1.75), D.w); }
    const t2 = D.z.mul(max(0, min(d, R.w).sub(R.z))).mul(mean(ya, yb, h.z)), t1 = D.y.mul(max(0, min(d, R.z).sub(R.y))).mul(mean(ya, yb, h.y)).mul(bank);
    c.assign(mix(u.livAir2.add(u.livGlow.mul(g)), c, exp(t2.negate().mul(on)))); c.assign(mix(u.livAir1.add(u.livGlow.mul(g).mul(.8)), c, exp(t1.negate().mul(on))));
    if (tier.air > 2) { const t0 = D.x.mul(max(0, min(d, R.y).sub(R.x))).mul(mean(ya, yb, h.x)); c.assign(mix(u.livAir0.add(u.livGlow.mul(g).mul(.5)), c, exp(t0.negate().mul(on)))); }
    return c;
  })();

  function ground(mesh) {
    const m = mesh.material, old = { c: m.colorNode, r: m.roughnessNode, e: m.metalnessNode, n: m.normalNode }; patched.set(m, 1);
    m.colorNode = groundColor(old.c || materialColor); m.roughnessNode = mix(old.r || materialRoughness, .93, K); m.metalnessNode = float(old.e || materialMetalness).mul(K.oneMinus()); if (tier.detail > 1) m.normalNode = bump(old.n || normalViewGeometry); m.needsUpdate = true;
    return () => { m.colorNode = old.c; m.roughnessNode = old.r; m.metalnessNode = old.e; m.normalNode = old.n; patched.delete(m); m.needsUpdate = true; };
  }
  const spur = q => { const k = tx(q.mul(vec2(.0021, .0034))).r; return tx(vec2(q.x.mul(.0066).add(k.mul(.34)), q.y.mul(.0019))).g.mul(.62).add(tx(vec2(q.x.mul(.0190).add(k.mul(.55)), q.y.mul(.0062).add(.4))).g.mul(.30)).add(tx(vec2(q.x.mul(.055), q.y.mul(.026))).r.mul(.08)); };
  return {
    ground,
    // 안개를 받는 모든 재질에 한 번에 걸린다(fog: false 인 재질은 그대로). 장면의 fogNode 하나만 바꾼다
    air(root) { if (!root.isScene) return () => {}; const old = root.fogNode; root.fogNode = vec4(air(output.rgb), output.a); root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m) { m.needsUpdate = true; if (m.fog !== false) patched.set(m, 1); } }); return () => { root.fogNode = old; root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m) m.needsUpdate = true; }); }; },
    rock() { const a = U.livCa.value, b = U.livCb.value, m = new W.MeshStandardNodeMaterial({ color: new T.Color((a.x + b.x) * .5, (a.y + b.y) * .5, (a.z + b.z) * .5), roughness: .95, metalness: 0, envMapIntensity: .6 }); ground({ material: m }); return m; },
    ridge(mesh, color, crest, relief = 1) {
      const g = mesh.geometry; if (!g.attributes.livEdge) { const P = g.attributes.position, a = new Float32Array(P.count); g.computeBoundingBox(); const lo = g.boundingBox.min.y; for (let i = 0; i < P.count; i++) a[i] = P.getY(i) > lo + .01 ? 1 : 0; g.setAttribute('livEdge', new T.BufferAttribute(a, 1)); }
      const m = new W.MeshBasicNodeMaterial({ side: T.DoubleSide, fog: false }), edge = varying(attribute('livEdge', 'float'));
      m.colorNode = Fn(() => { const P = positionWorld, cq = vec2(P.x.mul(.031).add(P.z.mul(.01)), .37); if (crest) Discard(edge.greaterThan(mix(1, tx(cq).r.mul(.10).add(tx(cq.mul(vec2(3.3, 1))).g.mul(.045)).oneMinus(), crest)));
        const q = vec2(P.x.add(P.z.mul(.4)), P.y), a = spur(q.sub(vec2(2.4, 0))).toVar(), b = spur(q.add(vec2(2.4, 0))).toVar(), c = spur(q.add(vec2(0, 3))).toVar(), k = a.add(b).mul(.5).toVar(); return air(vec3(...color).mul(clamp(b.sub(a).mul(6 * relief).add(k.sub(c).mul(3 * relief)).add(k.sub(.5).mul(1.2 * relief)).add(1 - .08 * relief), .42, 1.8)), 0); })(); return m;
    },
    sway(mesh, { axis, from, to, bend }) {
      const m = mesh.material, old = m.positionNode, iM = mesh.isInstancedMesh ? mesh : null, at = iM ? offsets(T, mesh) : null, o = at ? attribute('livAt', 'vec2') : modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xz, k0 = clamp(positionGeometry[axis].sub(from).div(to - from), 0, 1), k = k0.mul(k0), g = gust(dot(o, wd), u.livT).div(8), f = u.livT.mul(g.mul(3).add(3)).add(o.x.mul(1.7)).add(o.y.mul(2.3));
      // positionLocal 은 인스턴스를 세운 뒤의 자리이므로 바람이 미는 쪽을 그대로 더한다(장면 묶음이 돌아 있지 않을 때)
      m.positionNode = vec3(old || positionLocal).add(vec3(w.x, 0, w.y).mul(g.mul(.9).add(sin(f).mul(.16).mul(g)).add(.05)).add(vec3(w.y.negate(), 0, w.x).mul(sin(f.mul(1.37)).mul(.16).mul(g))).mul(k.mul(bend))); m.needsUpdate = true; patched.set(m, 1);
      return () => { m.positionNode = old; m.needsUpdate = true; patched.delete(m); };
    },
    motes() {
      const m = new W.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }); m.premultipliedAlpha = false;
      const sd = attribute('seed', 'vec4'), kind = attribute('kind', 'float'), h = n => fract(sin(n.mul(12.9898).add(4.1)).mul(43758.5453)), gy = p => texture(u.livGroundMap, clamp(p.sub(u.livGroundBox.xy).div(u.livGroundBox.z).mul(.5).add(.5), .004, .996)).level(0).r, E = KINDS.ember, t = u.livT, pos = positionGeometry;
      const A = varyingProperty('vec4', 'vMoA'), B = varyingProperty('vec2', 'vMoB'), mq = varyingProperty('vec2', 'vMoQ');      // 정점에서 적고 화소에서 읽는다
      const clip = Fn(() => {
        const p = vec3(0).toVar(), v = vec3(0).toVar(), size = float(.01).toVar(), len = float(0).toVar(), a = float(0).toVar(), heat = float(0).toVar();
        If(kind.lessThan(1.5), () => {
          const box = u.livBox.x, sand = kind.greaterThan(.5), o = sd.xy.mul(box).toVar(), c = select(sand, float(KINDS.sand.couple), float(KINDS.haze.couple)), q = o.add(wd.mul(run(dot(o, wd), float(0), t)).mul(c).mul(sd.z.mul(.5).add(.75))).add(vec2(w.y.negate(), w.x).mul(sin(t.mul(sd.w.add(.5)).add(sd.z.mul(40)))).mul(select(sand, float(.16), float(.5))));
          const s = q.sub(u.livLook.xz).add(box.mul(.5)).toVar(), r = s.sub(floor(s.div(box)).mul(box)).sub(box.mul(.5)).toVar(), xz = u.livLook.xz.add(r).toVar(), g = gust(dot(xz, wd), t).div(max(w.z, .01)).toVar(), act = smoothstep(.85, 1.35, g).mul(.78).add(.22).toVar(), edge = smoothstep(.36, .5, max(abs(r.x), abs(r.y)).div(box)).oneMinus().toVar(), gr = gy(xz).toVar();
          If(sand, () => { const hop = abs(sin(t.mul(sd.w.mul(4).add(3)).add(sd.z.mul(50)))); p.assign(vec3(xz.x, gr.add(.03).add(hop.mul(.55).mul(sd.w).mul(sd.w)), xz.y)); size.assign(sd.w.mul(.016).add(.016)); len.assign(g.mul(.70).mul(sd.z).add(.22)); v.assign(vec3(w.x, .10, w.y)); a.assign(act.mul(edge).mul(.95)); })
            .Else(() => { size.assign(sd.z.mul(3.6).add(1.5)); p.assign(vec3(xz.x, gr.add(sd.w.mul(sd.w).mul(1.5)).add(size.mul(.17)), xz.y)); len.assign(size.mul(.9)); v.assign(vec3(w.x, 0, w.y)); a.assign(act.mul(.34).add(.06).mul(edge)); });
        }).Else(() => {
          const F = u.livFire.element(int(min(floor(sd.z.mul(u.livFires)), MAX_FIRES - 1))), L = sd.w.mul(3.4).add(2.6).toVar(), q0 = t.div(L).add(sd.x), c = floor(q0).toVar(), age = q0.sub(c).mul(L).toVar(), t0 = t.sub(age).toVar(), s1 = h(c.add(sd.y.mul(97))).toVar(), s2 = h(c.mul(1.7).add(sd.x.mul(61))).toVar(), s3 = h(c.mul(2.3).add(sd.w.mul(31))).toVar();
          const o = F.xz.add(vec2(cos(s1.mul(6.283)), sin(s1.mul(6.283))).mul(sqrt(s2)).mul(F.w)).toVar(), q = dot(o, wd).toVar(), e = exp(age.mul(-E.drag)).oneMinus().div(E.drag).toVar(), far = run(q, t0, t).sub(gust(q, t0).mul(e)).mul(E.couple), up = exp(age.div(-E.cool)).oneMinus().mul(E.rise * E.cool).sub(age.mul(E.fall)).add(s3.mul(2.2).add(1.2).mul(e)), curl = vec2(sin(age.mul(s2.mul(3).add(2.1)).add(s1.mul(20))), cos(age.mul(s3.mul(2.6).add(1.7)).add(s2.mul(20)))).mul(.16).mul(age);
          const xz = o.add(wd.mul(far)).add(curl).toVar(), low = gy(xz).add(.02).toVar(), gs = gust(q, t).mul(E.couple), y = F.y.add(up).toVar(); v.assign(vec3(w.x.mul(gs), exp(age.div(-E.cool)).mul(E.rise).sub(E.fall), w.y.mul(gs))); If(y.lessThan(low), () => { y.assign(low); v.assign(vec3(.01, 0, 0)); }); p.assign(vec3(xz.x, y, xz.y));
          heat.assign(exp(age.negate().mul(s3.mul(.5).add(.42)))); size.assign(s2.mul(s2).mul(.017).add(.011)); len.assign(size.mul(.5).add(length(v).mul(.022))); a.assign(select(u.livFires.lessThan(.5), float(0), smoothstep(0, .12, age).mul(smoothstep(L.mul(.72), L, age).oneMinus()).mul(sin(t.mul(s1.mul(17).add(9)).add(s2.mul(50))).mul(.28).add(.72))));
        });
        const c = cameraViewMatrix.mul(vec4(p, 1)).toVar(), d = max(c.z.negate(), .05).toVar(), px = d.div(u.livPx).mul(1.25).toVar(), k = float(1).toVar(); If(size.lessThan(px), () => { k.assign(max(size.div(px), .16)); size.assign(px); });
        const dv = cameraViewMatrix.mul(vec4(v, 0)).xy.toVar(), l = length(dv).toVar(), dir = select(l.greaterThan(1e-4), dv.div(max(l, 1e-4)), vec2(1, 0)).toVar();
        If(kind.lessThan(.5), () => { c.xy.addAssign(vec2(pos.x.mul(size.add(len)), pos.y.mul(size).mul(.62))); }).Else(() => { c.xy.addAssign(dir.mul(pos.x).mul(size.add(len.mul(min(1, l.div(max(length(v), 1e-3)))))).add(vec2(dir.y.negate(), dir.x).mul(pos.y).mul(size))); });
        const near = select(kind.lessThan(.5), smoothstep(5, 13, d), smoothstep(.25, .9, d)).toVar(); mq.assign(pos.xy); A.assign(vec4(a.mul(k).mul(near), heat, kind, sd.w)); B.assign(vec2(pow(max(dot(normalize(p.sub(cameraPosition)), u.livSun), 0), 3), select(kind.lessThan(.5), pos.y.mul(size).mul(.62).add(p.y).sub(gy(p.xz)), float(1))));
        return select(a.mul(near).lessThan(.002), vec4(0, 0, -2, 1), cameraProjectionMatrix.mul(c));
      })();
      m.vertexNode = clip; const vA = A, vB = B;
      const rgba = Fn(() => { const r = length(mq).mul(2).toVar(); Discard(r.greaterThan(1)); const a = vA.x.mul(u.livMoteOn).toVar(), c = vec3(0).toVar(), al = float(0).toVar();
        const n = tx(mq.mul(.42).add(vA.w.mul(7.3))).r.toVar();
        If(vA.z.lessThan(.5), () => { al.assign(a.mul(smoothstep(.15, 1, r.add(n.sub(.5).mul(.9))).oneMinus()).mul(smoothstep(-.02, .5, vB.y))); c.assign(mix(u.livDustC, u.livDustL, vB.x.mul(.7).add(.3)).mul(al)); })
          .ElseIf(vA.z.lessThan(1.5), () => { al.assign(a.mul(r.mul(r).oneMinus())); c.assign(mix(u.livDustL.mul(.72), u.livDustL.mul(1.55), vB.x).mul(al)); })
          .Else(() => { c.assign(mix(vec3(.9, .085, .008), vec3(1, .36, .065), vA.y).mul(vA.y.mul(2.6).add(.7)).mul(smoothstep(0, 1, r).oneMinus()).mul(a)); });
        return vec4(c, al); })();
      m.fragmentNode = rgba; return m;
    },
  };
}
// 인스턴스마다 선 자리(x, z). 바람의 물결이 풀밭을 지나가게 한다
function offsets(T, mesh) { const g = mesh.geometry; if (!g.attributes.livAt) { const a = new Float32Array(mesh.count * 2), e = mesh.instanceMatrix.array; for (let i = 0; i < mesh.count; i++) { a[i * 2] = e[i * 16 + 12]; a[i * 2 + 1] = e[i * 16 + 14]; } g.setAttribute('livAt', new T.InstancedBufferAttribute(a, 2)); } return g.attributes.livAt; }
