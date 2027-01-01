/* 대표 장면 전용 겹(울트라): ① 접지 음영(SSAO) + 해 쪽으로 더듬는 접촉 그림자 ② 부피 안개(포연 · 물안개). 둘을 반 크기 그림 한 장에 함께 셈한다
   r 접지 음영 · g 안개 투과 · b 안개에 번진 불빛 · a 깊이(m). 마지막에 깊이를 보고 온 크기로 편다 */
import { Vector2, Vector3, Matrix4 } from 'three/webgpu';
import { Fn, uniform, vec2, vec3, vec4, float, screenUV, uv, rtt, Loop, If, dot, cross, normalize, length, max, min, abs, exp, sin, cos, fract, floor, mix, smoothstep, clamp, pow, sqrt, texture, perspectiveDepthToViewZ, step } from 'three/tsl';
export function makeAAA(C, PL, tex, X, off = []) {
  const { U, T, sky, cam } = C, A = X.aaa, on = k => !off.includes(k), dT = PL.getTextureNode('depth'), tan = uniform(new Vector2(1, 1)), res = uniform(new Vector2(960, 540)), near = uniform(.25), far = uniform(26000), L = uniform(new Vector3(0, 1, 0)), V2W = uniform(new Matrix4()), eye = uniform(new Vector3());
  const ao = on('ssao'), fog = on('vfog'); if (!ao && !fog) return null;
  const lin = q => perspectiveDepthToViewZ(dT.sample(q).r, near, far).negate(), pos = (q, z) => vec3(q.x.mul(2).sub(1).mul(tan.x).mul(z), q.y.mul(-2).add(1).mul(tan.y).mul(z), z.negate());
  const buf = rtt(Fn(() => {
    const q = uv().toVar(), z = lin(q).toVar(), px = floor(q.mul(res)), ign = fract(float(52.9829189).mul(fract(dot(px, vec2(.06711056, .00583715))))).toVar(), P = pos(q, min(z, 400)).toVar(), o = float(1).toVar(), tr = float(1).toVar(), gl = float(0).toVar();
    if (ao) If(z.lessThan(A.aoFar || 60), () => {
      /* 법선: 네 이웃 가운데 깊이가 가까운 쪽으로 기울기를 잰다 */ const e = vec2(1).div(res), zl = lin(q.sub(vec2(e.x, 0))).toVar(), zr = lin(q.add(vec2(e.x, 0))).toVar(), zu = lin(q.sub(vec2(0, e.y))).toVar(), zd = lin(q.add(vec2(0, e.y))).toVar();
      const dx = abs(zl.sub(z)).lessThan(abs(zr.sub(z))).select(P.sub(pos(q.sub(vec2(e.x, 0)), zl)), pos(q.add(vec2(e.x, 0)), zr).sub(P)), dy = abs(zu.sub(z)).lessThan(abs(zd.sub(z))).select(pos(q.sub(vec2(0, e.y)), zu).sub(P), P.sub(pos(q.add(vec2(0, e.y)), zd))), N = normalize(cross(dx, dy)).toVar();
      const R = float(A.aoR || .55).mul(z.mul(.03).add(1)).toVar(), rs = min(R.div(z.mul(tan.y).mul(2)), .22).toVar(), s = float(0).toVar(), asp = tan.y.div(tan.x);
      Loop(8, ({ i }) => { const k = float(i).add(.5).add(ign.mul(.5)).div(8.5), a = float(i).mul(2.39996).add(ign.mul(6.2832)), r = k.mul(rs).add(e.y), w = q.add(vec2(cos(a).mul(asp), sin(a)).mul(r)), v = pos(w, lin(w)).sub(P).toVar(), l2 = dot(v, v); s.addAssign(max(dot(v, N).sub(z.mul(.0016).add(.008)), 0).div(l2.add(.012)).mul(smoothstep(R.mul(R).mul(1.6), 0, l2))); });
      o.assign(pow(clamp(float(1).sub(s.mul(float(A.aoK || 1.5).mul(R).div(8)).mul(1.9)), 0, 1), 1.35));
      /* 비스듬히 본 땅에서는 이웃 화소의 깊이 차가 크다. 그만큼 여유를 두지 않으면 물막 위에 점무늬가 생긴다 */ const pxz = min(min(abs(zu.sub(z)), abs(zd.sub(z))).add(min(abs(zl.sub(z)), abs(zr.sub(z)))).mul(1.6), .09).toVar();
      /* 접촉 그림자: 해 쪽으로 0.5m 를 여덟 걸음. 발밑 · 총 밑 · 장애물 밑처럼 그림자 지도가 놓치는 좁은 틈 */
      const nl = dot(N, L), st = float(A.csLen || .5).mul(z.mul(.02).add(1)).div(8), h = float(0).toVar(); Loop(8, ({ i }) => { const p = P.add(N.mul(.012)).add(L.mul(st.mul(float(i).add(.35).add(ign.mul(.9))))).toVar(), w = vec2(p.x.div(p.z.negate().mul(tan.x)).mul(.5).add(.5), p.y.div(p.z.negate().mul(tan.y)).mul(-.5).add(.5)), dz = p.z.negate().sub(lin(w)); h.assign(max(h, step(z.mul(.0014).add(.006).add(pxz), dz).mul(step(dz, .32)).mul(float(1).sub(float(i).div(9))))); });
      o.mulAssign(mix(1, float(1).sub(h.mul(.58)), smoothstep(-.05, .25, nl))); o.assign(mix(o, 1, smoothstep(float(A.aoFar || 60).mul(.55), A.aoFar || 60, z))); });
    if (fog) { const rd = V2W.mul(vec4(normalize(P), 0)).xyz.toVar(), D = min(length(P).mul(z.greaterThan(400).select(float(3), float(1))), A.fogFar || 170).toVar(), dt = float(1).div(10), t0 = float(0).toVar(), od = float(0).toVar();
      Loop(10, ({ i }) => { const a = float(i).add(1).mul(dt), t1 = D.mul(a.mul(a).mul(.85).add(a.mul(.15))).toVar(), ds = t1.sub(t0), m = eye.add(rd.mul(mix(t0, t1, ign))).toVar(), y = max(m.y, 0), w = U.wd.mul(U.t);
        const n1 = texture(T.ripple, m.xz.mul(.0115).sub(w.mul(.010)).add(vec2(0, y.mul(.010)))).level(1).b, n2 = texture(T.ripple, m.xz.mul(.041).sub(w.mul(.030)).add(vec2(y.mul(.05), 0))).level(1).b, n = smoothstep(.30, .78, n1.mul(.66).add(n2.mul(.34)));
        /* 포연은 낮게 깔린 뭉치, 물안개는 물가를 따라 무릎 높이 */ const shore = m.z.sub(U.beach.z), smoke = exp(y.mul(-.17)).mul(n.mul(1.7).add(.10)).mul(A.smoke || .012), mist = exp(y.mul(-.95)).mul(exp(shore.mul(shore).mul(-.0035))).mul(n2.mul(1.2).add(.2)).mul(A.mist || .03), d = smoke.add(mist).mul(smoothstep(.6, 4, t1)).toVar(), k = d.mul(ds);
        const f = U.fire.xyz.sub(m); gl.addAssign(tr.mul(k).mul(U.fire.w.mul(90).div(dot(f, f).add(40)).add(U.fl.mul(.02)))); tr.mulAssign(exp(k.negate())); od.addAssign(k); t0.assign(t1); }); }
    return vec4(o, tr, gl, min(z, 2000)); })(), null, null, { resolutionScale: .5, depthBuffer: false });
  return { buf, sync(W, H, sunDir) { const t = Math.tan(cam.fov * Math.PI / 360); tan.value.set(t * W / H, t); res.value.set(Math.floor(W / 2), Math.floor(H / 2)); near.value = cam.near; far.value = cam.far; L.value.copy(sunDir).transformDirection(cam.matrixWorldInverse); V2W.value.copy(cam.matrixWorld); eye.value.copy(cam.position); },
    /* 온 크기로 펴며 얹는다. a = 그 자리에 쌓인 연기의 짙기 */
    apply: c0 => { const q = screenUV, z = lin(q).toVar(), e = vec2(1).div(res), b = vec4(0).toVar(), ws = float(0).toVar(), tap = (x, y, w) => { const s = buf.sample(q.add(vec2(x, y).mul(e))), k = exp(abs(s.a.sub(min(z, 2000))).div(z.mul(.02).add(.03)).negate()).mul(w).add(1e-4); b.addAssign(s.mul(k)); ws.addAssign(k); };
      [[-1.5, -1.5, 1], [.5, -1.5, 1], [2.5, -1.5, .6], [-1.5, .5, 1], [.5, .5, 1.3], [2.5, .5, .6], [-1.5, 2.5, .6], [.5, 2.5, .6], [-.5, -.5, 1.3]].forEach(t => tap(...t)); b.divAssign(ws);
      const c = c0.rgb.toVar(), lum = dot(c, vec3(.3, .55, .15)), sm = clamp(c0.a, 0, 1);
      if (ao) c.mulAssign(mix(vec3(1), mix(vec3(.05, .055, .07), vec3(1), b.r), sm.oneMinus().mul(smoothstep(2.2, .7, lum))));
      if (fog) { const rd = normalize(V2W.mul(vec4(q.x.mul(2).sub(1).mul(tan.x), q.y.mul(-2).add(1).mul(tan.y), -1, 0)).xyz), g = clamp(dot(rd, U.key), 0, 1), ph = pow(g, 6).mul(.55).add(pow(g, 2).mul(.22)).add(.10), fc = sky.horizon(rd).mul(A.fogC || .62).add(U.keyC.mul(ph).mul(.42)); c.assign(c.mul(b.g).add(fc.mul(b.g.oneMinus())).add(U.fireC.mul(b.b))); }
      return vec4(c, c0.a); }, dispose() { buf.dispose && buf.dispose(); buf.renderTarget && buf.renderTarget.dispose(); } };
}
