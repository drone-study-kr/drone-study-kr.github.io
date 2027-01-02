/* 우산노트 공용 PBR 재질 엔진 v2.0.0 · WebGPU 판(TSL). WebGPURenderer 를 쓰는 작품용이고, WebGPU 가 없으면 three 가 같은 셰이더로 WebGL2 를 쓴다
     import { createGPU } from '…/assets/usan-materials/tsl.js'
     const um = await createGPU(THREE).load(['sand', 'metal']);      // THREE = three/webgpu (TSL 이 함께 들어 있다)
   부르는 법과 값의 뜻은 index.js 와 같다. 다른 것은 hook 하나로, GLSL 글 대신 함수 (s, k) => {} 를 받아 s.c·s.h·s.r·s.ao·s.m·s.g 를 고친다 */
import { TABLE, TIERS, PATTERNS, KINDS, pickTier, reads, weatherReads } from './table.js';
import { Shelf } from './textures.js';
import { WEAR } from './building-presets.js';
import { CLIMATES, REACT, climateOf, packClimate, react, DRIPS } from './weather.js';
import { weatherTSL, arcTSL, roomTSL } from './weather-tsl.js';
export { TABLE, TIERS, PATTERNS, KINDS, pickTier, reads, weatherReads, WEAR, CLIMATES, REACT };
export { slots, splitSlots, archUV, arcade, meterUV, uvMeters } from './mesh.js';

export function createGPU(THREE, o = {}) {
  const T = THREE, X = o.TSL || THREE.TSL, { Fn, If, vec2, vec3, vec4, float, texture, uniform, attribute, varying, property, positionWorld, positionGeometry, positionView, normalWorldGeometry, normalViewGeometry, normalGeometry, modelWorldMatrix, faceDirection, dFdx, dFdy, floor, fract, abs, max, min, pow, mix, clamp, smoothstep, step, dot, cross, sin, cos, sign, length, normalize, select, normalView, cameraPosition, int } = X;
  const name = pickTier(o.tier), tier = { ...TIERS[name], ...o.set, manual: o.aniso === 'manual' }, shelf = new Shelf(T, tier, o), time = uniform(0), made = new Set();
  let clim = o.climate ? climateOf(o.climate) : null; const CU = packClimate(clim || climateOf('none')).map(v => uniform(new T.Vector4(...v)));
  const h1 = p => { const q = fract(vec3(p.x, p.y, p.x).mul(.1031)).toVar(); q.addAssign(dot(q, q.yzx.add(33.33))); return fract(q.x.add(q.y).mul(q.z)); };
  const h3 = p => { const q = fract(vec3(p.x, p.y, p.x).mul(vec3(.1031, .1030, .0973))).toVar(); q.addAssign(dot(q, q.yxz.add(33.33))); return fract(q.xxy.add(q.yzz).mul(q.zyx)); };
  const col = c => c == null ? null : Array.isArray(c) ? c : new T.Color(c).toArray(), v3 = c => vec3(...c), rd1 = (t, uv, L, dx, dy) => texture(t, uv).depth(int(L)).grad(dx, dy);
  /* manual: textureGrad 의 비등방을 무시하는 장치에서 비스듬한 면을 네 번 나눠 읽는다 */
  const rd = (t, uv, L, dx, dy) => { if (!tier.manual) return rd1(t, uv, L, dx, dy); const x = vec2(dx).toVar(), y = vec2(dy).toVar(), k = dot(x, x).greaterThan(dot(y, y)), M = select(k, x, y).toVar(), m = select(k, y, x).toVar(), g = M.mul(.25).toVar(), u = vec2(uv).toVar(); return [-.375, -.125, .125, .375].map(a => rd1(t, u.add(M.mul(a)), L, g, m)).reduce((a, b) => a.add(b)).mul(.25); };

  function shade(q, body) {
    const pc = property('vec4', 'umC' ), ps = property('vec4', 'umS'), pg = property('vec2', 'umG'), unit = q.unit ?? 1, w = q.wear ? typeof q.wear === 'string' ? WEAR[q.wear] : { ...WEAR[q.wear.from || 'none'], ...q.wear } : null; if (q.wear && !w) throw new Error('usan-materials: 없는 마모 프리셋 ' + q.wear);
    const m = new T.MeshStandardNodeMaterial({ side: q.side ?? T.FrontSide, envMapIntensity: q.env ?? 1, transparent: !!q.transparent }), dust = v3(col(q.dust) || [.46, .35, .22]), edge = q.edge ? attribute('umEdge', 'vec2') : null, we = react(q.weather, q.react || q.kinds[0], !!clim && !q.noClimate), pl = varying(positionGeometry), mac = q.macro ?? 1;
    const P = (q.space === 'object' ? varying(positionGeometry.mul(vec3(length(modelWorldMatrix[0].xyz), length(modelWorldMatrix[1].xyz), length(modelWorldMatrix[2].xyz)))) : positionWorld).mul(unit), N0 = q.space === 'object' ? varying(normalGeometry) : normalWorldGeometry, W = positionWorld.mul(unit);
    m.colorNode = Fn(() => {
      const p = P.toVar(), k = { P: p, Px: dFdx(p).toVar(), Py: dFdy(p).toVar(), N: normalize(N0).toVar(), W, Nw: normalWorldGeometry }, N = uv => texture(shelf.noise.value, uv);
      { const u = W.xz.add(W.y.mul(vec2(.41, .73))).toVar(), v = vec2(u.x.mul(.819).sub(u.y.mul(.574)), u.x.mul(.574).add(u.y.mul(.819))), b = N(v.mul(.01370).add(.31)).rgb.toVar(), r = vec2(u.x.mul(.956).add(u.y.mul(.292)), u.y.mul(.956).sub(u.x.mul(.292))); k.n1 = clamp(N(r.mul(.047).add(b.rg.sub(.5).mul(1.5))).rgb.sub(.5).mul(.80).add(b.sub(.5).mul(.55)).add(.5), 0, 1).toVar(); } k.n2 = N(W.zx.add(W.y.mul(vec2(.67, -.52))).mul(.33)).rgb.toVar(); k.noise = N;
      const s = { c: vec3(0).toVar(), h: float(0).toVar(), r: float(0).toVar(), ao: float(0).toVar(), m: float(0).toVar(), g: vec2(0).toVar() }; body(s, k);
      { const a = k.n1.r.sub(.5).mul(mac).toVar(), b = k.n2.r.sub(.5).mul(mac); s.c.mulAssign(max(.2, a.mul(.62).add(b.mul(.30)).add(1)).mul(mix(vec3(1), vec3(1.06, 1, .90), clamp(k.n1.g.mul(2).sub(1), -1, 1).mul(mac * .9)))); s.r.assign(clamp(s.r.add(a.mul(.10)), 0, 1)); }
      if (edge) s.ao.mulAssign(edge.y);
      if (w) { const up = k.Nw.y, big = k.n2.r, fine = k.n2.g;
        if (w.dirt) s.c.mulAssign(mix(vec3(1), vec3(.44, .38, .32), clamp(s.ao.oneMinus().mul(.9).add(s.h.oneMinus().mul(.35)).mul(w.dirt).mul(big.mul(.8).add(.6)), 0, .9)));
        if (w.streak) { const t = smoothstep(.52, .80, N(vec2(dot(W.xz, vec2(.83, .57)).mul(.55), W.y.mul(.035))).b.add(big.sub(.5).mul(.5))).mul(abs(up).oneMinus()).toVar(); s.c.mulAssign(vec3(1).sub(vec3(.72, .78, .84).mul(t).mul(w.streak))); s.r.assign(min(1, s.r.add(t.mul(.06)))); }
        if (w.edge && edge) { const e = smoothstep(.30, .85, edge.x.mul(s.h.mul(.55).add(.55)).add(fine.sub(.5).mul(.55))).mul(w.edge).toVar(); s.c.assign(mix(s.c, select(s.m.greaterThan(.5), s.c.mul(1.5).add(.05), s.c.mul(1.28).add(vec3(.035, .03, .022))), e)); s.r.assign(mix(s.r, select(s.m.greaterThan(.5), s.r.mul(.7), min(1, s.r.add(.05))), e)); }
        if (w.base) { const b = smoothstep(w.baseH, 0, W.y.sub(q.ground ?? 0).add(fine.sub(.5).mul(w.baseH * 1.3))).mul(max(0, up).mul(.6).oneMinus()).mul(w.base).toVar(); s.c.assign(mix(s.c, dust.mul(s.h.mul(.5).add(.55)), b)); s.m.mulAssign(b.oneMinus()); s.r.assign(mix(s.r, .95, b)); }
        if (w.dust) { const d = smoothstep(.35, .95, up.add(s.h.sub(.5).mul(-.5)).add(fine.sub(.5).mul(.5))).mul(w.dust).toVar(); s.c.assign(mix(s.c, dust.mul(s.h.mul(.45).add(.72)), d)); s.m.mulAssign(d.oneMinus()); s.r.assign(mix(s.r, .96, d)); s.g.mulAssign(d.mul(.45).oneMinus()); }
        if (w.moss) { const d = smoothstep(.50, .78, big.mul(.55).add(fine.mul(.45)).add(float(.5).sub(s.h).mul(.25)).add(max(0, up).mul(.16))).mul(w.moss).toVar(); s.c.assign(mix(s.c, vec3(.085, .105, .035).mul(s.h.add(.6)), d)); s.r.assign(mix(s.r, .98, d)); } }
      if (q.wet != null) { const K = clamp(typeof q.wet === 'function' ? q.wet(s, k) : smoothstep(q.wet + .35, q.wet - .05, W.y.add(k.n2.g.sub(.5).mul(.5))), 0, 1).toVar(), pool = smoothstep(.30, .72, K.sub(s.h.mul(.95))).toVar(); s.c.mulAssign(mix(1, .46, K)); s.r.assign(mix(s.r, mix(.34, .07, pool), K)); s.g.mulAssign(pool.mul(K).mul(.80).oneMinus()); }
      if (q.hook) q.hook(s, k);
      if (we) weatherTSL(X, s, k, we, CU, { lo: tier.taps < 3, terrain: q.terrain, localY: we.local, dust, drips: tier.taps === 3 && q.drips ? q.drips.slice(0, DRIPS) : null, L: pl, sand: shelf.kinds.includes('sand') ? (up, Nw) => { const t = { c: vec3(0).toVar(), h: float(0).toVar(), r: float(0).toVar(), ao: float(0).toVar(), m: float(0).toVar(), g: vec2(0).toVar() }, gx = dFdx(W).toVar(), gy = dFdy(W).toVar(), F = v => select(up.greaterThan(.5), v.xz, select(abs(Nw.x).greaterThan(abs(Nw.z)), v.zy, v.xy)).toVar(); tap(t, float(1), F(W), F(gx), F(gy), 'sand', TABLE.sand.tile, tier.taps === 3); return t; } : null });
      pc.assign(vec4(s.c, s.h)); ps.assign(vec4(s.r, s.ao, s.m, 0)); pg.assign(s.g); return vec4(max(s.c, 0), q.opacity ?? 1);
    })();
    m.metalnessNode = clamp(ps.z, 0, 1); m.aoNode = clamp(ps.y, 0, 1);
    const nn = Fn(() => { const n = (q.side === T.DoubleSide ? normalViewGeometry.mul(faceDirection) : normalViewGeometry).normalize().toVar(), x = dFdx(positionView), y = dFdy(positionView), a = cross(y, n).toVar(), b = cross(n, x).toVar(), d = dot(x, a).toVar(), g = pg.mul((q.bump ?? 1) / unit), v = abs(d).mul(n).sub(sign(d).mul(g.x.mul(a).add(g.y.mul(b)))).toVar(), l = dot(v, v).toVar(); return select(l.greaterThan(1e-20), v.div(l.sqrt()), n); })().toVar();
    m.normalNode = nn; m.roughnessNode = tier.glint ? Fn(() => { const a = dFdx(nn), b = dFdy(nn), r = clamp(ps.x, .03, 1); return min(1, r.mul(r).add(min(.18, dot(a, a).add(dot(b, b)).mul(.25))).sqrt()); })() : clamp(ps.x, .03, 1);
    if (q.fuzz || q.scatterSkin || q.glow) m.emissiveNode = Fn(() => { const V = cameraPosition.sub(positionWorld).normalize(), nv = abs(dot(normalView, positionView.negate().normalize())); let e = vec3(0); if (q.fuzz) e = e.add(pc.rgb.mul(pow(nv.oneMinus(), 3)).mul(q.fuzz * .12)); if (q.scatterSkin && q.sun) { const n = dot(normalWorldGeometry, q.sun.dir); e = e.add(pc.rgb.mul(q.sun.color).mul(clamp(n.add(.45).div(1.45), 0, 1).sub(clamp(n, 0, 1))).mul(vec3(.20, .060, .032)).mul(q.scatterSkin)); } if (q.glow) e = e.add(q.glow(pc.rgb, V)); return e; })();
    if (q.position) m.positionNode = q.position; m.userData.um = { kinds: q.kinds, tier: name }; made.add(m); m.addEventListener('dispose', () => made.delete(m)); return m;
  }

  /* 그림 한 겹(index.js 의 umTap) */
  function tap(s, amt, q, qx, qy, kind, tile, hex = true) {
    const t = TABLE[kind], L = shelf.layer(kind), metal = kind === 'metal', uv = q.div(tile).toVar(), dx = qx.div(tile).toVar(), dy = qy.div(tile).toVar(), a = vec4(0).toVar(), b = vec4(0).toVar(), A = shelf.a.value, B = shelf.b.value;
    if (tier.taps === 3 && hex && t.hex) {
      const k = uv.mul(1.35), st = vec2(k.x.sub(k.y.mul(.57735027)), k.y.mul(1.15470054)).toVar(), i = floor(st).toVar(), f = fract(st).toVar(), z = f.x.add(f.y).oneMinus().toVar(), e = step(0, z.negate()).toVar(), d = e.mul(2).sub(1), w = vec3(z.negate().mul(d), e.sub(f.y.mul(d)), e.sub(f.x.mul(d))).toVar(), G = float(0).toVar(); w.assign(w.mul(w).mul(w)); w.divAssign(w.x.add(w.y).add(w.z));
      [[w.x, i.add(e)], [w.y, i.add(vec2(e, e.oneMinus()))], [w.z, i.add(vec2(e.oneMinus(), e))]].forEach(([wj, v]) => { If(wj.greaterThan(.015), () => { const h = h3(v).toVar(), an = h.z.sub(.5).mul(t.turn), c = cos(an).toVar(), n = sin(an).toVar(), R = p => vec2(c.mul(p.x).sub(n.mul(p.y)), n.mul(p.x).add(c.mul(p.y))), p = R(uv).add(h.xy).toVar(), x = rd(A, p, L, R(dx), R(dy)).toVar(), y = rd(B, p, L, R(dx), R(dy)).toVar(), g = wj.mul(x.a.mul(x.a).add(.12)).toVar(), sl = y.xy.sub(.50196).toVar(); a.addAssign(x.mul(g)); b.addAssign(vec4(c.mul(sl.x).add(n.mul(sl.y)).add(.50196), c.mul(sl.y).sub(n.mul(sl.x)).add(.50196), y.zw).mul(g)); G.addAssign(g); }); });
      a.divAssign(G); b.divAssign(G);
    } else if (tier.taps === 2 && hex && t.hex) { const k = texture(shelf.noise.value, uv.mul(.071).add(.19)).r.mul(9).toVar(), i = floor(k).toVar(), f = smoothstep(.34, .66, k.sub(i)).toVar(), at = j => uv.add(sin(vec2(3.1, 7.3).mul(j))), u0 = at(i).toVar(), u1 = at(i.add(1)).toVar();
      If(f.lessThan(.01).or(f.greaterThan(.99)), () => { const u = select(f.lessThan(.5), u0, u1).toVar(); a.assign(rd(A, u, L, dx, dy)); b.assign(rd(B, u, L, dx, dy)); }).Else(() => { const a0 = rd(A, u0, L, dx, dy).toVar(), a1 = rd(A, u1, L, dx, dy).toVar(), g = clamp(f.sub(.5).mul(1.6).add(.5).add(a1.a.sub(a0.a).mul(.8)), 0, 1).toVar(); a.assign(mix(a0, a1, g)); b.assign(mix(rd(B, u0, L, dx, dy), rd(B, u1, L, dx, dy), g)); });
    } else { a.assign(rd(A, uv, L, dx, dy)); b.assign(rd(B, uv, L, dx, dy)); if (tier.taps === 1 && t.hex && hex) { const l = dot(rd(A, uv.mul(.2137).add(.37), L, dx.mul(.2137), dy.mul(.2137)).rgb, vec3(.3, .6, .1)).toVar(); a.rgb.mulAssign(clamp(l.mul(.45).div(max(.02, dot(a.rgb, vec3(.3, .6, .1)).mul(.5).add(l.mul(.5)))).add(.55), .7, 1.3)); } }
    const sl = b.xy.sub(.50196).mul(2 * t.range).toVar(); if (tier.detail) { const fd = smoothstep(.012, .0015, length(dx).add(length(dy))).toVar(); If(fd.greaterThan(.01), () => { const u = uv.yx.mul(5.37).add(.21), x = rd(A, u, L, dx.yx.mul(5.37), dy.yx.mul(5.37)), y = rd(B, u, L, dx.yx.mul(5.37), dy.yx.mul(5.37)).toVar(); a.rgb.mulAssign(mix(1, x.a.mul(.56).add(.72), fd.mul(.7))); sl.addAssign(y.yx.sub(.50196).mul(2 * t.range * .42).mul(fd)); }); }
    s.c.addAssign(a.rgb.mul(amt)); s.h.addAssign((metal ? float(.5) : a.a).mul(amt)); if (metal) s.m.addAssign(a.a.mul(amt)); s.r.addAssign(b.z.mul(amt)); s.ao.addAssign(b.w.mul(amt)); s.g.addAssign(vec2(dot(sl, qx), dot(sl, qy)).mul(amt));
  }
  function surf(s, k, kind, tile, flip) {
    const w = pow(abs(k.N), vec3(tier.proj === 1 ? 3 : 6)).toVar(), { P, Px, Py } = k; if (tier.proj === 1) { const j = k.n2.g.sub(.5).mul(.9); w.mulAssign(vec3(j.add(1), 1, j.oneMinus())); const M = max(w.x, max(w.y, w.z)).toVar(), x = step(M, w.x).toVar(), y = step(M, w.y).mul(x.oneMinus()).toVar(); w.assign(vec3(x, y, x.oneMinus().mul(y.oneMinus()))); } else { w.divAssign(w.x.add(w.y).add(w.z)); if (tier.proj === 2) { const M = min(w.x, min(w.y, w.z)).toVar(); w.assign(max(w.sub(M).sub(.02), 0)); w.divAssign(w.x.add(w.y).add(w.z)); } }
    const a = v => flip ? v.yz : vec2(v.z, v.y.negate()), b = v => flip ? v.zx : v.xz, c = v => flip ? v.yx : vec2(v.x, v.y.negate()); [[w.x, a], [w.y, b], [w.z, c]].forEach(([g, f]) => If(g.greaterThan(.02), () => tap(s, g, f(P), f(Px), f(Py), kind, tile)));
  }
  const tone = (s, kind, q) => { const c = col(q.color); if (kind === 'metal') { const S = TABLE.metal.steel, rs = s.m.oneMinus().mul(q.rust ?? 1).toVar(), st = mix(s.c, v3(S).mul(s.h.mul(.28).add(.86)), s.m.oneMinus()).div(v3(S)).mul(v3(c || S)).toVar(); if (q.tint) st.mulAssign(q.tint); s.c.assign(mix(st, s.c, rs)); s.r.assign(mix(s.r.mul(mix(1, .55, s.m.oneMinus())), s.r, clamp(rs.add(s.m), 0, 1))); s.m.assign(rs.oneMinus()); } else { s.c.mulAssign(v3((c || TABLE[kind].mean).map((v, i) => v / TABLE[kind].mean[i]))); if (q.tint) s.c.mulAssign(q.tint); } };
  /* 벽돌·마름돌·널(index.js 의 umLay) */
  function lay(s, k, q, qx, qy, t) {
    const wob = k.noise(q.mul(.23)).rg.sub(.5).mul(typeof t.h === 'number' ? Math.min(.022, Math.min(t.h, t.w) * .07) : min(.022, min(t.h, t.w).mul(.07))), p = q.add(wob).toVar(), y = p.y.div(t.h).toVar(), r = floor(y).toVar(), x = p.x.div(t.w).add(r.mul(t.shift)).add(h1(vec2(r, 7)).mul(t.jit)).toVar(), i = floor(x).toVar(), E = j => j.add(h1(vec2(j, r)).sub(.5).mul(t.jit * .9)), l = E(i).toVar(), R = E(i.add(1)).toVar();
    If(x.lessThan(l), () => { i.subAssign(1); R.assign(l); l.assign(E(i)); }).ElseIf(x.greaterThan(R), () => { i.addAssign(1); l.assign(R); R.assign(E(i.add(1))); });
    const ex = min(x.sub(l), R.sub(x)).mul(t.w).toVar(), ey = min(y.sub(r), r.add(1).sub(y)).mul(t.h).toVar(), px = max(length(qx), length(qy)).toVar(), j = t.gap * .5, e = px.mul(.7).add(t.round).toVar(), kx = clamp(ex.sub(j).div(e), 0, 1), ky = clamp(ey.sub(j).div(e), 0, 1), fade = clamp(float(1.6).sub(px.div(t.gap + t.round * .5)), 0, 1);
    const d = vec2(select(x.sub(l).lessThan(R.sub(x)), 1, -1), select(y.sub(r).lessThan(.5), 1, -1)), sl = d.mul(vec2(select(ex.greaterThan(j), kx.oneMinus().mul(kx.oneMinus()), 0), select(ey.greaterThan(j), ky.oneMinus().mul(ky.oneMinus()), 0))).mul(3 * t.deep).div(e).mul(fade).toVar(); sl.divAssign(length(sl).mul(.6).add(1));
    return { g: vec2(dot(sl, qx), dot(sl, qy)), a: h1(vec2(i, r).add(3.7)).toVar(), b: h1(vec2(i, r).add(91.3)).toVar(), joint: smoothstep(j * .55, px.add(j * 1.15), min(ex, ey)).oneMinus().mul(clamp(float(t.gap * 1.6).div(px), 0, 1)).toVar() };
  }

  /* 재질 한 겹(material 과 multi 가 함께 쓴다) */
  function layer(s, k, kind, q) {
    const tile = q.tile || TABLE[kind].tile, pt = q.pattern && (typeof q.pattern === 'string' ? PATTERNS[q.pattern] : { ...PATTERNS[q.pattern.from || 'ashlar'], ...q.pattern });
    if (pt || q.tap || q.arch) { let u, x, y; if (q.tap) { u = q.tap(k).toVar(); x = dFdx(u).toVar(); y = dFdy(u).toVar(); } else { const up = abs(k.N).y.greaterThan(.72), tg = normalize(floor(vec2(k.N.z, k.N.x.negate()).mul(64).add(.5)).add(vec2(1e-3, 0))).toVar(), F = v => select(up, v.xz, vec2(dot(v.xz, tg), v.y.negate())); u = F(k.P).toVar(); x = F(k.Px).toVar(); y = F(k.Py).toVar(); } if (q.turn) { u = u.yx; x = x.yx; y = y.yx; }
      /* 아치 면: 홍예석으로 쌓은 결과를 따로 셈해 바꿔 끼운다 */
      const Aq = q.arch && { ring: .6, n: 15, deep: 1.1, ...q.arch }, O = Aq && arcTSL(X, varying(attribute('umArch', 'vec4')), [Aq.ring, Aq.n, Aq.deep]); let JA = null;
      if (O) { const b = pt || { gap: .012, deep: .01, round: .02, vary: .2 }, g = h1(floor(O.q.div(O.cell.y)).add(3.7)), g2 = h1(floor(O.q.div(O.cell.y)).add(91.3)); if (pt) { JA = lay(s, k, O.q, O.x, O.y, { h: O.cell.x, w: O.cell.y, gap: Aq.gap ?? b.gap, deep: Aq.cut ?? b.deep, round: Aq.round ?? b.round, jit: 0, shift: 0 }); JA.a = select(O.grain, g, JA.a); JA.b = select(O.grain, g2, JA.b); JA.joint = select(O.grain, 0, JA.joint); JA.g = select(O.grain, vec2(0), JA.g); }
        const p = k2 => vec2(0, k2.mul(.9)), j = Aq.plain || pt ? float(0) : g; O.qt = O.q.add(p(O.skin.x)).add(vec2(5.1, 2.3).mul(j)); O.xt = O.x.add(p(O.skin.y)); O.yt = O.y.add(p(O.skin.z)); if (!pt) { u = select(O.on, O.qt, u).toVar(); x = select(O.on, O.xt, x).toVar(); y = select(O.on, O.yt, y).toVar(); } }
      if (pt) { let J = lay(s, k, u, x, y, pt); if (O) { const P = (a, b) => select(O.on, a, b).toVar(); J = { a: P(JA.a, J.a), b: P(JA.b, J.b), g: P(JA.g, J.g), joint: P(JA.joint, J.joint) }; u = P(O.qt, u); x = P(O.xt, x); y = P(O.yt, y); } tap(s, float(1), u.add(vec2(J.a, J.b).mul(vec2(7.3, 3.1))), x, y, kind, tile, false); tone(s, kind, q); s.c.mulAssign(J.a.sub(.5).mul(2 * pt.vary).mul(vec3(1, .96, .90)).add(1)); s.r.assign(clamp(s.r.add(J.b.sub(.5).mul(.10)), 0, 1)); s.g.assign(s.g.mul(J.joint.mul(.6).oneMinus()).add(J.g)); s.c.assign(mix(s.c, v3(pt.mortar).mul(s.h.mul(.5).add(.6)), J.joint.mul(.86))); s.ao.mulAssign(J.joint.mul(.55).oneMinus()); s.h.mulAssign(J.joint.mul(.6).oneMinus()); s.m.mulAssign(J.joint.oneMinus()); }
      else { tap(s, float(1), u, x, y, kind, tile); tone(s, kind, q); }
    } else { surf(s, k, kind, tile, q.turn); tone(s, kind, q); }
    if (q.rough != null) s.r.assign(clamp(s.r.mul(q.rough), 0, 1));
  }

  const api = {
    version: '2.0.0', gpu: true, tier: name, spec: tier, time, shelf, THREE,
    async load(kinds = KINDS) { await shelf.load(kinds); return api; }, update(t) { time.value = t; },
    climate(name = 'none', q) { clim = climateOf(name, q); packClimate(clim).forEach((v, i) => CU[i].value.set(...v)); return { ...clim }; },
    /* 창 안쪽의 방. 햇빛 자리를 그리려면 sun: { dir, color } 노드를 준다(WebGL2 판은 방향광을 스스로 읽는다) */
    room(q = {}) { const m = roomTSL(T, X, q, { noise: shelf.noise, col }); made.add(m); m.addEventListener('dispose', () => made.delete(m)); return m; },
    /* index.js 와 같은 값. 더해서 tint: 색에 곱할 노드(꼭짓점 색 등), sun: { dir, color } 노드(피부의 비침), glow: (색, 시선) => 노드, position: 노드, tap: (k) => vec2 노드(작품의 UV, m) */
    material(kind, q = {}) {
      if (kind === 'water') return api.water(q); const t = TABLE[kind]; if (!t) throw new Error('usan-materials: 없는 재질 ' + kind); if (q.pattern && typeof q.pattern === 'string' && !PATTERNS[q.pattern]) throw new Error('usan-materials: 없는 쌓기 ' + q.pattern); shelf.layer(kind);
      return shade({ macro: kind === 'skin' ? .25 : kind === 'metal' ? .5 : 1, fuzz: kind === 'cloth' ? .55 : 0, scatterSkin: kind === 'skin' ? 1 : 0, ...q, kinds: [kind] }, (s, k) => layer(s, k, kind, q));
    },
    /* 모형 하나에 여러 재질. pick 은 정수 노드 */
    multi(list, q = {}) { return shade({ macro: .7, ...q, kinds: list.map(l => l.kind) }, (s, k) => { const n = int(q.pick).toVar(); list.forEach((l, i) => If(n.equal(i), () => layer(s, k, l.kind, l))); if (q.tint) s.c.mulAssign(q.tint); }); },
    terrain(layers, q = {}) {
      if (!layers.length || layers.length > 4) throw new Error('usan-materials: 땅은 재질 1~4겹'); const n = layers.length, sharp = q.sharp ?? .8, bl = q.blend ? attribute('umBlend', 'vec4') : null;
      return shade({ ...q, terrain: true, kinds: layers.map(l => l.kind) }, (s, k) => { const sl = clamp(k.N.y, 0, 1).oneMinus().toVar(), mx = [k.n1.g.mul(.6).add(k.n2.b.mul(.4)), k.n1.r.mul(.6).add(k.n2.r.mul(.4))];
        const W = layers.map((l, i) => { let a = float(l.amount ?? 1); const nz = l.noise ?? 0, c = .5 + .22 * (1 - nz); if (l.slope) a = a.mul(smoothstep(l.slope[0], l.slope[1], sl.add(k.n2.g.sub(.5).mul(.22)))); if (l.height) a = a.mul(smoothstep(l.height[0], l.height[1], k.W.y.add(k.n2.r.sub(.5).mul(Math.abs(l.height[1] - l.height[0]))))); if (nz) a = a.mul(smoothstep(c - .24, c + .24, mx[i % 2])); if (l.mask) a = a.mul(l.mask(k)); if (bl) a = a.mul(bl.element(i)); return clamp(a, 0, 1).toVar(); });
        for (let i = n - 2; i >= 0; i--) for (let j = i + 1; j < n; j++) W[i].mulAssign(W[j].oneMinus());
        const S = layers.map((l, i) => { const t = { c: vec3(0).toVar(), h: float(0).toVar(), r: float(0).toVar(), ao: float(0).toVar(), m: float(0).toVar(), g: vec2(0).toVar() }; If(W[i].greaterThan(.004), () => { surf(t, k, l.kind, l.tile || TABLE[l.kind].tile); if (l.color) t.c.mulAssign(v3(col(l.color).map((v, c) => v / TABLE[l.kind].mean[c]))); }); t.k = t.h.mul(.9).add(W[i].mul(2)).toVar(); return t; }), top = S.reduce((a, t, i) => max(a, select(W[i].greaterThan(.004), t.k, 0)), float(0)).toVar(), V = float(0).toVar();
        S.forEach((t, i) => { const a = select(W[i].greaterThan(.004), max(0, t.k.sub(top).add(sharp)), 0).toVar(); V.addAssign(a); for (const f of ['c', 'h', 'r', 'ao', 'm', 'g']) s[f].addAssign(t[f].mul(a)); }); V.assign(max(V, 1e-4)); for (const f of ['c', 'h', 'r', 'ao', 'm', 'g']) s[f].divAssign(V); if (q.color) s.c.mulAssign(v3(col(q.color))); if (q.tint) s.c.mulAssign(q.tint); if (q.rough != null) s.r.assign(clamp(s.r.mul(q.rough), 0, 1)); });
    },
    water(q = {}) {
      const w = q.wind || [.5, .22], tl = q.tile || TABLE.water.tile, d = v3(col(q.deep) || [.010, .030, .036]), e = v3(col(q.shallow) || [.045, .115, .110]);
      return shade({ macro: .35, env: 1.15, ...q, wear: null, weather: false, kinds: ['water'] }, (s, k) => { const f = (z, sp, off) => tap(s, float(.5), k.P.xz.add(vec2(w[0] * sp, w[1] * sp).mul(time)).add(off), k.Px.xz, k.Py.xz, 'water', tl * z); f(1, -1, 0); f(.31, 1.7, 3.7); const fm = smoothstep(.42, .85, s.h).mul(q.foam ?? .35).toVar(); s.g.mulAssign(q.choppy ?? 1); s.c.assign(mix(mix(d, e, clamp(k.n2.r.mul(.7).add(s.h.mul(.5)), 0, 1)), vec3(.74, .78, .77), fm)); s.r.assign(mix(.055, .7, fm)); s.ao.assign(1); s.h.assign(.5); s.m.assign(0); });
    },
    apply(root, map) { const back = [], R = Object.entries(map).map(([k, v]) => [new RegExp(k), v]); root.traverse(x => { if (!x.isMesh) return; const old = x.material, hit = R.find(([r]) => r.test(x.name) || [].concat(old).some(m => m && r.test(m.name || ''))); if (!hit) return; x.material = typeof hit[1] === 'function' ? hit[1](x) : hit[1]; back.push([x, old]); }); return () => back.forEach(([x, m]) => { x.material = m; }); },
    stats() { return { tier: name, kinds: [...shelf.kinds], textureMB: +(shelf.bytes / 1048576).toFixed(1), materials: made.size }; },
    dispose() { [...made].forEach(m => m.dispose()); made.clear(); shelf.dispose(); },
  };
  return api;
}
