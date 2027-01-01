/* 땅: 높이 함수로 만든 격자와 세 방향 투영 재질 */
import { Mesh, BufferGeometry, BufferAttribute, MeshStandardNodeMaterial, Vector4 } from 'three/webgpu';
import {
  Fn,
  Loop,
  uniformArray,
  cameraPosition,
  vec4,
  length,
  exp,
  step,
  texture,
  positionWorld,
  normalWorldGeometry,
  vec2,
  vec3,
  float,
  mix,
  smoothstep,
  pow,
  abs,
  int,
  clamp,
  max,
  transformNormalToView,
  normalize,
  sin,
  dot,
  output,
} from 'three/tsl';
export function field(x0, x1, z0, z1, nx, nz, f, mat, warp) {
  const P = new Float32Array((nx + 1) * (nz + 1) * 3),
    I = new Uint32Array(nx * nz * 6);
  let k = 0;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      let u = i / nx,
        v = j / nz;
      if (warp) [u, v] = warp(u, v);
      const x = x0 + (x1 - x0) * u,
        z = z0 + (z1 - z0) * v,
        q = f(x, z);
      P[k++] = Array.isArray(q) ? q[0] : x;
      P[k++] = Array.isArray(q) ? q[1] : q;
      P[k++] = Array.isArray(q) ? q[2] : z;
    }
  k = 0;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = i + j * (nx + 1),
        b = a + nx + 1;
      I[k++] = a;
      I[k++] = b;
      I[k++] = a + 1;
      I[k++] = a + 1;
      I[k++] = b;
      I[k++] = b + 1;
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3));
  g.setIndex(new BufferAttribute(I, 1));
  g.computeVertexNormals();
  const m = new Mesh(g, mat);
  m.receiveShadow = true;
  m.castShadow = false;
  m.frustumCulled = false;
  return m;
}
/* o: a·b = {layer, c, tile, r} · mask(far, n, p) → 0~1 · snow · wet(p) */
export function terrain(C, o) {
  const { U, T } = C,
    m = new MeshStandardNodeMaterial({ envMapIntensity: 1 }),
    p = positionWorld,
    n = normalWorldGeometry,
    w0 = pow(abs(n), vec3(4)),
    w = w0.div(w0.x.add(w0.y).add(w0.z)),
    tri = (t, L, k) => {
      const s = (q) => texture(t, q).depth(int(L)).rgb;
      return o.flat
        ? s(p.xz.mul(k))
        : s(p.zy.mul(k))
            .mul(w.x)
            .add(s(p.xz.mul(k)).mul(w.y))
            .add(s(p.xy.mul(k)).mul(w.z));
    };
  const far = texture(T.c, p.xz.mul(0.011).add(0.3)).depth(int(7)).r,
    mid = texture(T.c, p.xz.mul(0.067).add(0.1)).depth(int(6)).r,
    A = o.a,
    B = o.b || o.a,
    ca = pow(tri(T.c, A.layer, 1 / A.tile).mul(2), vec3(1.7)).mul(vec3(...A.c)),
    na = tri(T.n, A.layer, 1 / A.tile),
    cb = pow(tri(T.c, B.layer, 1 / B.tile).mul(2), vec3(1.7)).mul(vec3(...B.c)),
    nb = tri(T.n, B.layer, 1 / B.tile);
  const k = o.b ? clamp(o.mask(far, mid, n, p), 0, 1) : float(0),
    sn = o.snow ? clamp(o.snow(far, mid, n, p), 0, 1).toVar() : float(0),
    wet = o.wet ? clamp(o.wet(far, mid, n, p), 0, 1).toVar() : float(0),
    nn = mix(na, nb, k);
  let col = mix(ca, cb, k).mul(mix(0.72, 1.22, smoothstep(0.38, 0.62, far)));
  col = mix(col, vec3(0.66, 0.7, 0.77).mul(mid.mul(0.5).add(0.72)), sn);
  col = col.mul(mix(1, 0.42, wet));
  let r = mix(nn.z.mul(0.5).add(0.5), 0.78, sn);
  r = mix(r, 0.16, wet.mul(0.9));
  m.colorNode = col;
  m.roughnessNode = clamp(r, 0.12, 1);
  m.metalnessNode = float(0);
  /* 젖은 모래톱(o.shore): 물러간 파도가 남긴 얇은 물막, 고인 물, 물결 자국, 밀려온 거품 줄, 그을린 자리. 물막에는 바다와 같은 거울상(병사 · 상륙정 · 장애물)이 비친다 */
  let calm = float(0);
  if (o.shore) {
    const S = o.shore,
      x = p.x,
      d = float(S.z).sub(p.z).toVar(),
      t = U.t,
      a1 = texture(T.ripple, p.xz.mul(0.021).add(0.13)).b.sub(0.5).toVar(),
      a2 = texture(T.ripple, p.xz.mul(0.083).add(0.57)).b.sub(0.5).toVar(),
      run = sin(t.mul(0.62).add(a1.mul(5)).add(x.mul(0.09))).toVar(),
      front = float(S.run).add(run.mul(S.amp)).add(a1.mul(5)).add(a2.mul(2.2)).toVar();
    const film = smoothstep(1.6, -1.2, d.sub(front)).toVar(),
      old = smoothstep(4.5, -1, d.sub(float(S.run + S.amp)).sub(a1.mul(6))).toVar(),
      pool = smoothstep(0.06, 0.17, a1.add(a2.mul(0.55)).add(float(0.05).sub(d.mul(0.0035))))
        .mul(smoothstep(26, 15, d))
        .toVar(),
      w = clamp(max(film, pool), 0, 1).toVar();
    calm = w;
    /* 물결 자국 */ const wv = d.mul(5.2).add(a2.mul(9)).add(a1.mul(6)),
      rip = smoothstep(-0.2, 1, sin(wv))
        .mul(w.oneMinus())
        .mul(smoothstep(34, 6, d));
    col = col.mul(rip.mul(0.16).add(0.92));
    /* 그을음 */ const B = uniformArray(
        S.burn.map((q) => new Vector4(...q)),
        'vec4',
      ),
      base = col;
    col = Fn(() => {
      const c = vec3(base).toVar(),
        sc = float(0).toVar();
      Loop(S.burn.length, ({ i }) => {
        const b = B.element(i),
          r = length(p.xz.sub(b.xy)).div(b.z).add(a2.mul(0.55)).add(mid.sub(0.5).mul(0.5));
        sc.assign(max(sc, smoothstep(1.15, 0.15, r).mul(step(b.w, t))));
      });
      return mix(c, c.mul(vec3(0.2, 0.19, 0.19)), sc.mul(0.85));
    })();
    col = col.mul(mix(1, 0.8, old)).mul(mix(1, 0.62, w));
    r = mix(mix(r, 0.3, old.mul(0.7)), mix(0.22, 0.13, pool), w);
    /* 거품 줄: 파도 끝의 밝은 선과 뒤에 남은 레이스 */ const f1 = texture(
        T.foam,
        p.xz.mul(0.31).add(vec2(t.mul(0.012), t.mul(0.03))),
      ).r,
      f2 = texture(T.foam, p.xz.mul(0.93)).r,
      e = d.sub(front),
      line = exp(e.mul(e).mul(-5)).mul(0.9),
      lace = smoothstep(0.6, -2, e)
        .mul(smoothstep(-9, -1, e))
        .mul(0.42),
      fo = smoothstep(0.62, 0.98, f1.mul(0.55).add(f2.mul(0.45)).add(line.add(lace).mul(0.62)))
        .mul(clamp(line.add(lace).mul(2), 0, 1))
        .toVar();
    col = mix(col, vec3(0.56, 0.58, 0.6), fo.mul(0.85));
    r = mix(r, 0.6, fo);
    calm = w.mul(fo.oneMinus());
    /* Small pools retain a soft silhouette. Break it with stationary sand slopes
       and two scales of moving capillary waves on the returning wash. */
    const wave = texture(T.ripple, p.xz.mul(0.39).add(vec2(t.mul(0.041), t.mul(-0.064)))).rg.sub(0.5);
    const slope = n.xz.mul(0.48).add(nn.xy.sub(0.5).mul(0.054)).add(vec2(a2, a1).mul(0.028));
    const bend = wave.mul(film.mul(0.046).add(0.015)).add(slope).mul(vec2(0.67, 1.2)).toVar();
    const scatter = clamp(length(bend).mul(19).add(fo.mul(0.4)), 0, 1).toVar();
    const c4 = U.mvp.mul(vec4(p, 1)),
      q = vec2(c4.x.div(c4.w).mul(0.5).add(0.5), c4.y.div(c4.w).mul(-0.5).add(0.5)).add(bend),
      nv = clamp(normalize(cameraPosition.sub(p)).y, 0.02, 1),
      F = pow(nv.oneMinus(), 5).mul(0.95).add(0.03),
      mr = S.mirror.sample(clamp(q, 0.001, 0.999)).level(mix(4.4, 2.15, w).add(scatter.mul(1.6))),
      mk = clamp(mr.a, 0, 1)
        .mul(U.mirror)
        .mul(w.mul(0.64).add(old.mul(0.1)).mul(scatter.mul(0.55).oneMinus()))
        .mul(fo.oneMinus())
        .toVar();
    m.emissiveNode = mix(
      mr.rgb.div(max(mr.a, 0.001)),
      S.haze(normalize(vec3(p.x.sub(cameraPosition.x), 0.05, p.z.sub(cameraPosition.z)))),
      0.26,
    )
      .mul(F)
      .mul(mk);
    m.aoNode = mk.mul(0.9).oneMinus();
    m.colorNode = col;
    m.roughnessNode = clamp(r, 0.04, 1);
  }
  if (U.a0) m.outputNode = vec4(output.rgb, U.oa);
  const d = nn.xy
    .sub(0.5)
    .mul(o.bump || 1.2)
    .mul(calm.mul(0.62).oneMinus())
    .mul(sn.mul(0.65).oneMinus())
    .mul(wet.mul(0.6).oneMinus());
  m.normalNode = transformNormalToView(
    normalize(
      n
        .add(vec3(d.x, 0, d.y.negate()).mul(w.y))
        .add(vec3(0, d.y, d.x.negate()).mul(w.x))
        .add(vec3(d.x, d.y, 0).mul(w.z)),
    ),
  );
  return m;
}
