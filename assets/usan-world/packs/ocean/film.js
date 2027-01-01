/* 우산노트 바다 팩 · 영상용 바다 (예전 assets/ocean-engine/ocean-engine.js v1.1, 2027-01-01 에 USAN_WORLD 로 옮김. 그림은 그대로)
   · 부르는 곳은 packs/ocean.js 하나다. three.js 는 코어의 r188 을 받아 쓴다(전에는 이 파일 안에 사본이 들어 있었다)
   · 압축된 묶음에서 우리 코드만 꺼내 three 이름을 되살린 것이라 우리 쪽 변수는 짧은 이름이다. 셰이더 함수는 t_ 로 시작한다
   · 무늬: 이 폴더의 ripple · foam · sky-storm · sky-dusk 와 assets/cine/tex/ 의 나무 · 천
   · create(캔버스, { webgl, w, h, lite, kinds:['storm','dusk'], onlost }) → Promise<무대>. 무대.render(종류, 초, 0~1, FPV 여부) */
USAN_WORLD.part("ocean/film", function(ctx, THREE) {
  var { bloom, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, Vector3, CatmullRomCurve3, Quaternion, WebGPURenderer, PCFShadowMap, ACESFilmicToneMapping, TextureLoader, RepeatWrapping, ClampToEdgeWrapping, SRGBColorSpace, NoColorSpace, LinearMipmapLinearFilter, Vector2, Vector4, Matrix4, Scene, PerspectiveCamera, MeshBasicNodeMaterial, BackSide, Mesh, SphereGeometry, DirectionalLight, HemisphereLight, DoubleSide, RenderTarget, HalfFloatType, MeshStandardNodeMaterial, CanvasTexture, Group, InstancedMesh, BoxGeometry, PointLight, DynamicDrawUsage, AdditiveBlending, PMREMGenerator, RenderPipeline, Color, NoToneMapping } = THREE;
  var { uniform: t_uniform, uniformArray: t_uniformArray, texture: t_texture, clamp: t_clamp, Fn: t_Fn, atan: t_atan, pow: t_pow, asin: t_asin, vec2: t_vec2, max: t_max, dot: t_dot, normalize: t_normalize, vec3: t_vec3, mix: t_mix, float: t_float, exp: t_exp, positionWorld: t_positionWorld, cameraPosition: t_cameraPosition, fog: t_fog, length: t_length, smoothstep: t_smoothstep, positionGeometry: t_positionGeometry, cos: t_cos, sin: t_sin, varying: t_varying, fwidth: t_fwidth, reflect: t_reflect, abs: t_abs, vec4: t_vec4, min: t_min, bool: t_bool, normalWorld: t_normalWorld, positionLocal: t_positionLocal, attribute: t_attribute, uv: t_uv, normalMap: t_normalMap, normalLocal: t_normalLocal, sqrt: t_sqrt, fract: t_fract, floor: t_floor, step: t_step, instanceIndex: t_instanceIndex, cross: t_cross, cameraViewMatrix: t_cameraViewMatrix, pass: t_pass, screenUV: t_screenUV } = THREE.TSL;
  var M = { add: (o, e, t = 1) => [o[0] + e[0] * t, o[1] + e[1] * t, o[2] + e[2] * t], sub: (o, e) => [o[0] - e[0], o[1] - e[1], o[2] - e[2]], mul: (o, e) => [o[0] * e, o[1] * e, o[2] * e], dot: (o, e) => o[0] * e[0] + o[1] * e[1] + o[2] * e[2], cross: (o, e) => [o[1] * e[2] - o[2] * e[1], o[2] * e[0] - o[0] * e[2], o[0] * e[1] - o[1] * e[0]], len: (o) => Math.hypot(o[0], o[1], o[2]), norm: (o) => {
    let e = Math.hypot(o[0], o[1], o[2]) || 1;
    return [o[0] / e, o[1] / e, o[2] / e];
  }, mix: (o, e, t) => [o[0] + (e[0] - o[0]) * t, o[1] + (e[1] - o[1]) * t, o[2] + (e[2] - o[2]) * t] }, ts = (o, e = 0, t = 1) => o < e ? e : o > t ? t : o, Be = (o, e, t) => o + (e - o) * t, qt = (o, e, t) => (t = ts((t - o) / (e - o)), t * t * (3 - 2 * t));
  function aa(o) {
    return () => {
      o = o + 1831565813 | 0;
      let e = Math.imul(o ^ o >>> 15, 1 | o);
      return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296;
    };
  }
  var be = (o) => [o >> 16 & 255, o >> 8 & 255, o & 255].map((e) => Math.pow(e / 255, 2.2)), lo = class {
    constructor() {
      this.b = {};
    }
    bucket(e) {
      return this.b[e] || (this.b[e] = { p: [], n: [], u: [], c: [], w: [], i: [] });
    }
    vert(e, t, s, i, n, r = 0) {
      return e.p.push(t[0], t[1], t[2]), e.n.push(s[0], s[1], s[2]), e.u.push(i[0], i[1]), e.c.push(n[0], n[1], n[2]), e.w.push(r), e.p.length / 3 - 1;
    }
    grid(e, t, s, i, n = {}) {
      let r = this.bucket(e), a = r.p.length / 3, l = [], u = [];
      for (let d = 0; d <= s; d++) for (let p = 0; p <= t; p++) {
        let f = i(p / t, d / s);
        l.push(f[0]), u.push(f);
      }
      let c = t + 1, h = (d, p) => l[(n.wrap ? (d + t) % t : ts(d, 0, t)) + ts(p, 0, s) * c];
      for (let d = 0; d <= s; d++) for (let p = 0; p <= t; p++) {
        let f = M.cross(M.sub(h(p + 1, d), h(p - 1, d)), M.sub(h(p, d + 1), h(p, d - 1)));
        M.len(f) < 1e-9 && (f = M.cross(M.sub(h(p + 1, ts(d + 1, 0, s)), h(p - 1, ts(d + 1, 0, s))), M.sub(h(p, d + 1), h(p, d - 1)))), M.len(f) < 1e-9 && (f = M.cross(M.sub(h(p + 1, ts(d - 1, 0, s)), h(p - 1, ts(d - 1, 0, s))), M.sub(h(p, d + 1), h(p, d - 1)))), f = M.norm(f), n.flip && (f = M.mul(f, -1));
        let m = u[p + d * c];
        this.vert(r, m[0], f, m[1] || [p / t, d / s], m[2] || n.c || [1, 1, 1], m[3] || 0);
      }
      for (let d = 0; d < s; d++) for (let p = 0; p < t; p++) {
        let f = a + p + d * c, m = f + 1, x = f + c, g = x + 1;
        n.flip ? r.i.push(f, x, m, m, x, g) : r.i.push(f, m, x, m, g, x);
      }
    }
    box(e, t, s, i, n) {
      let r = this.bucket(e), a = n ? n[0] : [1, 0, 0], l = n ? n[1] : [0, 1, 0], u = n ? n[2] : [0, 0, 1], c = [s[0] / 2, s[1] / 2, s[2] / 2], h = [a, l, u], d = t[0] * 0.37 + t[1] * 0.53 + t[2] * 0.71;
      for (let p = 0; p < 3; p++) for (let f of [1, -1]) {
        let m = M.mul(h[p], f), x = h[(p + 1) % 3], g = h[(p + 2) % 3], b = c[(p + 1) % 3], y = c[(p + 2) % 3], _ = M.add(t, h[p], c[p] * f), T = [], v = b > y;
        for (let [S, O] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.push(this.vert(r, M.add(M.add(_, x, b * S), g, y * O), m, v ? [d + y * O / 1.7, d + b * S / 4] : [d + b * S / 1.7, d + y * O / 4], i));
        f > 0 ? r.i.push(T[0], T[1], T[2], T[0], T[2], T[3]) : r.i.push(T[0], T[2], T[1], T[0], T[3], T[2]);
      }
    }
    tube(e, t, s, i, n, r = {}) {
      let a = this.bucket(e), l = a.p.length / 3, u = t.length, c = typeof s == "function" ? s : () => s, h = null, d = 0;
      for (let p = 0; p < u; p++) {
        let f = M.norm(M.sub(t[Math.min(u - 1, p + 1)], t[Math.max(0, p - 1)]));
        h || (h = Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
        let m = M.norm(M.cross(f, h));
        h = M.norm(M.cross(m, f)), p && (d += M.len(M.sub(t[p], t[p - 1])));
        let x = c(p / (u - 1)), g = r.flat ? x * r.flat : x, b = typeof n == "function" ? n(p / (u - 1)) : n;
        for (let y = 0; y <= i; y++) {
          let _ = y / i * Math.PI * 2, T = Math.cos(_), v = Math.sin(_);
          this.vert(a, M.add(M.add(t[p], m, T * x), h, v * g), M.norm(M.add(M.mul(m, T * g), h, v * x)), [y / i * x * 3.7, d / 4], b, r.w ? r.w(p / (u - 1)) : 0);
        }
      }
      for (let p = 0; p < u - 1; p++) for (let f = 0; f < i; f++) {
        let m = l + p * (i + 1) + f, x = m + 1, g = m + i + 1, b = g + 1;
        a.i.push(m, x, g, x, b, g);
      }
      if (r.cap) for (let p of [0, u - 1]) {
        let f = M.mul(M.norm(M.sub(t[Math.min(u - 1, p + 1)], t[Math.max(0, p - 1)])), p ? 1 : -1), m = this.vert(a, M.add(t[p], f, c(p ? 1 : 0) * (r.round || 0)), f, [0, 0], typeof n == "function" ? n(p ? 1 : 0) : n), x = l + p * (i + 1);
        for (let g = 0; g < i; g++) p ? a.i.push(x + g, x + g + 1, m) : a.i.push(x + g + 1, x + g, m);
      }
    }
    lathe(e, t, s, i, n, r) {
      let a = r ? r[0] : [1, 0, 0], l = r ? r[1] : [0, 1, 0], u = r ? r[2] : [0, 0, 1];
      this.grid(e, i, s.length - 1, (c, h) => {
        let d = s[Math.round(h * (s.length - 1))], p = c * Math.PI * 2;
        return [M.add(M.add(M.add(t, a, Math.cos(p) * d[0]), u, Math.sin(p) * d[0]), l, d[1]), [c * 2, d[1] / 2], d[2] || n];
      }, { flip: true, wrap: true });
    }
    geo(e) {
      let t = this.b[e];
      if (!t) return null;
      let s = new BufferGeometry(), i = t.p.length / 3;
      return s.setAttribute("position", new BufferAttribute(new Float32Array(t.p), 3)), s.setAttribute("normal", new BufferAttribute(new Float32Array(t.n), 3)), s.setAttribute("uv", new BufferAttribute(new Float32Array(t.u), 2)), s.setAttribute("color", new BufferAttribute(new Float32Array(t.c), 3)), s.setAttribute("flap", new BufferAttribute(new Float32Array(t.w), 1)), s.setIndex(new BufferAttribute(i > 65535 ? new Uint32Array(t.i) : new Uint16Array(t.i), 1)), s.computeBoundingSphere(), s;
    }
  };
  function _N(o, e) {
    let t = M.norm(o), s = M.cross(t, e || (Math.abs(t[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0]));
    return s = M.norm(s), [s, t, M.cross(s, t)];
  }
  var Ct = Math.PI, X3 = 5.15, Y3 = (o) => o < 0.5 ? 0.7 + 0.3 * Math.sin(Ct / 2 * o / 0.5) : Math.pow(Math.max(0, 1 - Math.pow((o - 0.5) / 0.5, 2.7)), 0.6), Xt = (o) => 4.25 + 2.7 * Math.pow(1 - o, 2.2) + 1.5 * o * o * o * o, TT = (o) => -4 + 3.6 * Math.pow(qt(0.8, 1.04, o), 1.4), j3 = (o) => 1 + 1.7 * (1 - o) * (1 - o) + 1.6 * o * o * o * o;
  function Jn(o, e) {
    let t = TT(o), s = j3(o), i = X3 * Y3(o);
    if (e < s) {
      let n = ts((e - t) / (s - t)), r = 0.4 + 2.3 * Math.pow(ts(1 - o / 0.46), 1.7) + 1.1 * Math.pow(ts((o - 0.62) / 0.38), 1.5);
      return i * Math.pow(Math.sin(n * Ct / 2), r);
    }
    return i * (1 - 0.15 * Math.pow((e - s) / 6, 1.25) * (1 - 0.55 * o));
  }
  var li = (o, e) => -18 + 35 * o + Math.pow(o, 7) * 2.6 * ((e - 1) / 6) - Math.pow(1 - o, 9) * 0.16 * (e + 4);
  function At(o, e, t, s = 0) {
    let i = [li(o, e), e, t * Jn(o, e)];
    if (!s) return i;
    let n = g0(o, e, t);
    return M.add(i, n, s);
  }
  function g0(o, e, t) {
    let i = M.sub(At(Math.min(1, o + 0.012), e, t), At(Math.max(0, o - 0.012), e, t)), n = M.sub(At(o, e + 0.15, t), At(o, e - 0.15, t));
    return M.norm(M.mul(M.cross(i, n), t));
  }
  var ls = (o) => (o + 18) / 35, cl = { poop: [0, 0.165, (o) => 10.3 + (0.165 - o) * 4.2], quarter: [0.165, 0.43, (o) => 8.05 + (0.43 - o) * 3], waist: [0.43, 0.715, (o) => Xt(o) + 0.62], fore: [0.715, 0.935, (o) => 7.35 + (o - 0.715) * 2.6] }, Ns = { poop: (o) => cl.poop[2](o) - 0.95, quarter: (o) => cl.quarter[2](o) - 1, waist: (o) => Xt(o) - 0.55, fore: (o) => cl.fore[2](o) - 0.95 }, Pe = { fore: { x: 9.6, r: 0.36, rake: 0.035 }, main: { x: -0.6, r: 0.44, rake: -0.012 }, miz: { x: -10.4, r: 0.28, rake: -0.05 } }, ht = (o, e) => o.x + (e - 5) * o.rake;
  function TN() {
    let o = new lo(), e = aa(1588), t = be(11111010), s = be(9071688), i = be(2826779), n = be(3943456), r = be(8268317), a = be(12159548), l = be(3362879), u = be(13218957), c = be(13021580), h = be(2369066), d = be(3812898), p = be(8021319), f = be(13212223), m = be(14274747), x = (N) => {
      N(1), N(-1);
    }, g = (N, D, B, A, $, V, q, K = 60) => x((J) => {
      let ne = [[0, 0], [V, 0.08 * $], [V, 0.92 * $], [0, $]];
      o.grid(N, K, 3, (Ne, ce) => {
        let Re = Be(D, B, Ne), ke = ne[Math.round(ce * 3)], Nt = A(Re) + ke[1];
        return [At(Re, Nt, J, ke[0] + 4e-3), [Nt / 1.7 + 0.5 * ce, li(Re, Nt) / 4], q];
      }, { flip: J > 0 });
    });
    x((N) => {
      o.grid("wood", 120, 34, (D, B) => {
        let A = D < 0.8 ? D * 1.0375 : 0.83 + (1 - Math.pow(1 - (D - 0.8) / 0.2, 1.6)) * 0.17, $ = TT(A), V = Be($, Xt(A), Math.pow(B, 0.92)), q = qt(0.9, -0.4, V), K = 0.8 + 0.2 * qt(0.2, 2.6, V), J = M.mix(s, t, qt(1.2, 3.6, V));
        return J = M.mul(J, K), J = M.mix(J, be(2301208), q * 0.92), [At(A, V, N), [(V + B * 1.6) / 1.7, li(A, V) / 4], J];
      }, { flip: N > 0 });
    }), g("wood", 0, 0.985, (N) => Xt(N) - 0.16, 0.26, 0.15, n, 90), g("wood", 0, 0.985, (N) => Xt(N) - 1.3, 0.3, 0.16, n, 90), g("wood", 0, 0.98, (N) => Xt(N) - 3.02, 0.32, 0.17, n, 90), g("wood", 0, 0.975, (N) => Xt(N) - 3.72, 0.3, 0.16, n, 90), x((N) => {
      for (let D of [0.475, 0.515, 0.6, 0.64, 0.68]) {
        let B = [];
        for (let A = 0; A <= 7; A++) B.push(At(D, Be(Xt(D) - 3, Xt(D) + 0.5, A / 7), N, 0.17));
        o.tube("wood", B, 0.1, 5, n);
      }
    });
    for (let N of ["poop", "quarter", "waist", "fore"]) {
      let [D, B, A] = cl[N];
      if (x(($) => {
        let V = Math.round((B - D) * 90);
        o.grid("wood", V, 7, (K, J) => {
          let ne = Be(D, B, K), Ne = Be(Xt(ne), A(ne), J), ce = M.mix(t, s, 0.2 + 0.2 * Math.sin(ne * 90));
          return N !== "waist" && J > 0.42 && (ce = M.mix(ce, r, 0.82)), [At(ne, Ne, $), [Ne / 1.7 + 0.13, li(ne, Ne) / 4], ce];
        }, { flip: $ > 0 }), o.grid("wood", V, 4, (K, J) => {
          let ne = Be(D, B, K), Ne = Be(Ns[N](ne) - 0.1, A(ne), J), ce = At(ne, Ne, $);
          return [[ce[0], ce[1], ce[2] - $ * 0.16], [Ne / 1.7, ce[0] / 4], M.mul(t, 0.62)];
        }, { flip: $ < 0 });
        let q = [];
        for (let K = 0; K <= V; K++) {
          let J = Be(D, B, K / V);
          q.push(M.add(At(J, A(J) + 0.03, $), [0, 0, -$ * 0.06]));
        }
        o.tube("wood", q, 0.15, 6, be(5915440), { flat: 0.55, cap: 1 });
      }), N !== "waist") {
        g("gold", D, B, (V) => Be(Xt(V), A(V), 0.4), 0.07, 0.05, f, 40), g("gold", D, B, (V) => Be(Xt(V), A(V), 0.9), 0.06, 0.05, f, 40);
        let $ = Math.round((B - D) * 34);
        x((V) => {
          for (let q = 0; q < $; q++) {
            let K = Be(D, B, (q + 0.5) / $), J = A(K) - Xt(K), ne = Xt(K) + J * 0.655, Ne = g0(K, ne, V), ce = At(K, ne, V, 0.012), Re = M.norm(M.sub(At(K + 0.01, ne, V), At(K - 0.01, ne, V))), ke = M.norm(M.cross(Re, Ne)), Nt = 0.3, gt = J * 0.19, De = o.bucket("wood"), ss = q % 2 ? a : u, wt = [[1, 0], [0, 1], [-1, 0], [0, -1]].map((Ut) => o.vert(De, M.add(M.add(ce, Re, Ut[0] * Nt), ke, Ut[1] * gt), Ne, [K * 9 + Ut[0] * 0.1, Ut[1] * 0.1], ss));
            De.i.push(wt[0], wt[1], wt[2], wt[0], wt[2], wt[3], wt[0], wt[2], wt[1], wt[0], wt[3], wt[2]);
          }
        });
      }
    }
    for (let N of ["poop", "quarter", "waist", "fore"]) {
      let [D, B] = cl[N];
      o.grid("deck", 26, 10, (A, $) => {
        let V = Be(D, B, A), q = Ns[N](V), K = Jn(V, q) - 0.12, J = Be(-K, K, $);
        return [[li(V, q), q + 0.1 * (1 - Math.pow(J / K, 2)), J], [J / 1.7, li(V, q) / 4], c];
      }, { flip: true });
    }
    function b(N, D, B, A, $) {
      let V = li(N, D), q = Jn(N, D) - 0.1, K = Jn(N, B) - 0.05;
      o.grid("wood", 12, 6, (J, ne) => {
        let Ne = Be(D, B, ne), ce = Be(q, K, ne);
        return [[V, Ne, Be(-ce, ce, J)], [Be(-ce, ce, J) / 1.7, Ne / 4], M.mix(s, r, ne > 0.75 ? 0.7 : 0)];
      }, { flip: A < 0 });
      for (let J of $) o.box("tar", [V + A * 0.05, D + 0.95, J], [0.1, 1.75, 0.78], be(2759956)), o.box("gold", [V + A * 0.08, D + 1.88, J], [0.1, 0.08, 0.95], f), x((ne) => o.box("wood", [V + A * 0.08, D + 0.95, J + ne * 0.43], [0.1, 1.85, 0.09], t));
      for (let J of [-2.35, 2.35, 0]) o.box("glass", [V + A * 0.06, D + 1.45, J], [0.04, 0.5, 0.42], [1, 0.62, 0.26]), o.box("tar", [V + A * 0.09, D + 1.45, J], [0.03, 0.5, 0.04], i), o.box("tar", [V + A * 0.09, D + 1.45, J], [0.03, 0.04, 0.42], i);
    }
    b(0.43, Ns.waist(0.43), Ns.quarter(0.43), 1, [-1.25, 1.25]), b(0.165, Ns.quarter(0.165), Ns.poop(0.165), 1, [-1.1, 1.1]), b(0.715, Ns.waist(0.715), Ns.fore(0.715), -1, [-1.2, 1.2]);
    function y(N, D, B) {
      let A = Ns[D](N), $ = li(N, A), V = 0.92, q = 17;
      for (let K = 0; K <= q; K++) {
        let J = Be(-B, B, K / q);
        o.lathe("wood", [$, A + 0.05, J], [[0.05, 0], [0.075, 0.08], [0.04, 0.2], [0.08, 0.42], [0.045, 0.62], [0.06, 0.8]], 6, t);
      }
      o.tube("wood", [[$, A + V, -B - 0.1], [$, A + V, B + 0.1]], 0.09, 6, be(5915440)), o.tube("wood", [[$, A + 0.06, -B], [$, A + 0.06, B]], 0.06, 5, s);
    }
    y(0.427, "quarter", Jn(0.43, 7) - 0.3), y(0.168, "poop", Jn(0.17, 9) - 0.25), y(0.718, "fore", Jn(0.715, 6.4) - 0.3);
    function _(N, D, B, A, $) {
      x((q) => o.tube("wood", [[N, D, $ + q * 0.36], [B, A, $ + q * 0.36]], 0.06, 4, s));
      for (let q = 1; q < 7; q++) o.box("wood", [Be(N, B, q / 7), Be(D, A, q / 7), $], [0.26, 0.05, 0.72], t);
    }
    x((N) => {
      let D = Ns.quarter(0.43), B = li(0.43, D), A = Ns.waist(0.47);
      _(B + 1.7, A + 0.05, B + 0.15, D, N * 2.7);
      let $ = Ns.poop(0.165), V = li(0.165, $);
      _(V + 1.7, Ns.quarter(0.21), V + 0.1, $, N * 2.2);
      let q = Ns.fore(0.715), K = li(0.715, q);
      _(K - 1.6, Ns.waist(0.67), K - 0.1, q, N * 2.6);
    });
    let T = (N) => Ns.waist(N) + 0.1;
    for (let [N, D] of [[0.5, 2], [0.685, 1.3]]) {
      let B = li(N, 4), A = T(N);
      o.box("wood", [B, A + 0.12, 0], [D + 0.3, 0.26, 2.3], n);
      for (let $ = 0; $ < 8; $++) o.box("wood", [B, A + 0.28, -1 + $ * 0.285], [D, 0.07, 0.09], t);
      for (let $ = 0; $ < Math.round(D * 4); $++) o.box("wood", [B - D / 2 + 0.12 + $ * 0.25, A + 0.3, 0], [0.09, 0.07, 2.05], t);
    }
    {
      let N = Ns.quarter(0.33) + 0.08, D = li(0.35, N);
      o.lathe("wood", [D, N, 0], [[0.52, 0], [0.5, 0.1], [0.3, 0.16], [0.27, 0.75], [0.44, 0.82], [0.46, 1], [0.2, 1.05], [0, 1.06]], 12, s);
      for (let B = 0; B < 4; B++) {
        let A = B * Ct / 4 + 0.2;
        o.tube("wood", [[D - Math.cos(A) * 1.5, N + 0.9, -Math.sin(A) * 1.5], [D + Math.cos(A) * 1.5, N + 0.9, Math.sin(A) * 1.5]], 0.05, 5, t);
      }
    }
    for (let [N, D] of [[0.445, 3.4], [0.46, 3.2], [0.7, -3], [0.445, -3.5]]) {
      let B = T(N), A = li(N, B);
      o.lathe("wood", [A, B, D], [[0.26, 0], [0.34, 0.2], [0.37, 0.45], [0.34, 0.7], [0.27, 0.9], [0, 0.9]], 12, s);
      for (let $ of [0.14, 0.32, 0.58, 0.78]) o.lathe("tar", [A, B + $, D], [[0.3 + 0.075 * Math.sin($ / 0.9 * Ct), -0.03], [0.315 + 0.075 * Math.sin($ / 0.9 * Ct), 0], [0.3 + 0.075 * Math.sin($ / 0.9 * Ct), 0.03]], 12, h);
    }
    for (let [N, D] of [[0.56, 3.9], [0.66, 3.6], [0.57, -3.9], [0.25, 2.6], [0.8, 1.8]]) {
      let B = N < 0.43 ? "quarter" : N > 0.715 ? "fore" : "waist", A = Ns[B](N) + 0.1, $ = li(N, A), V = [];
      for (let q = 0; q <= 60; q++) {
        let K = q / 60 * Ct * 8, J = 0.42 - 0.06 * Math.sin(q / 60 * Ct * 4);
        V.push([$ + Math.cos(K) * J, A + 0.05 + q / 60 * 0.26, D + Math.sin(K) * J]);
      }
      o.tube("rope", V, 0.045, 4, p);
    }
    function v(N, D, B, A, $) {
      let V = g0(N, D, B), q = M.norm(M.sub(At(N + 0.01, D, B), At(N - 0.01, D, B))), K = M.norm(M.cross(B > 0 ? V : q, B > 0 ? q : V)), J = K[1] < 0 ? M.mul(K, -1) : K, ne = [q, J, V], Ne = At(N, D, B), ce = 0.78 * A, Re = 0.74 * A;
      o.box("tar", M.add(Ne, V, 0.012), [ce, Re, 0.05], be(460293), ne), x((De) => {
        o.box("wood", M.add(M.add(Ne, q, De * (ce / 2 + 0.05)), V, 0.03), [0.1, Re + 0.2, 0.12], n, ne), o.box("wood", M.add(M.add(Ne, J, De * (Re / 2 + 0.05)), V, 0.03), [ce + 0.2, 0.1, 0.12], n, ne);
      }), o.lids.push({ p: M.add(M.add(Ne, J, Re / 2 + 0.03), V, 0.09), ax: q, U: J, n: V, w: ce, h: Re, sg: B, low: A > 0.95 });
      let ke = M.add(Ne, V, -0.25), Nt = M.add(Ne, V, $), gt = A > 0.95 ? "gunL" : "tar";
      o.tube(gt, [ke, M.add(Ne, V, $ - 0.28), M.add(Ne, V, $ - 0.2), M.add(Ne, V, $ - 0.06), Nt], (De) => [0.17, 0.125, 0.165, 0.165, 0.13][Math.round(De * 4)] * A, 10, h, { cap: 1 }), o.tube(gt, [M.add(Ne, V, $ - 0.05), M.add(Ne, V, $ + 4e-3)], 0.075 * A, 8, [0, 0, 0], { cap: 1 });
    }
    o.lids = [], x((N) => {
      for (let D = 0; D < 9; D++) {
        let B = 0.165 + D * 0.0745;
        v(B, Xt(B) - 2.05, N, 1, 0.62);
      }
      for (let D of [0.215, 0.285, 0.355]) v(D, Xt(D) + 0.72, N, 0.78, 0.5);
      for (let D of [0.765, 0.83]) v(D, Xt(D) + 0.66, N, 0.74, 0.5);
    }), x((N) => {
      for (let D of [0.475, 0.535, 0.595, 0.655]) {
        let B = T(D), A = li(D, B), $ = N * (Jn(D, B) - 1.25);
        o.box("wood", [A, B + 0.34, $], [0.52, 0.22, 1.35], s), x((V) => {
          for (let q of [-0.45, 0.45]) o.tube("wood", [[A + V * 0.24, B + 0.16, $ + q], [A + V * 0.36, B + 0.16, $ + q]], 0.16, 9, n, { cap: 1 });
        }), o.tube("tar", [[A, B + 0.62, $ - N * 0.8], [A, B + 0.6, $ - N * 0.7], [A, B + 0.6, $ + N * 0.1], [A, B + 0.6, $ + N * 0.85], [A, B + 0.6, $ + N * 1]], (V) => [0.07, 0.19, 0.165, 0.125, 0.15][Math.round(V * 4)], 10, h, { cap: 1 });
      }
    });
    let S = (N) => li(0, N) - 0.02, O = 10.6;
    o.grid("wood", 14, 30, (N, D) => {
      let B = Be(TT(0) + 0.1, O, D), A = Jn(0, B);
      return [[S(B), B, Be(-A, A, N)], [B / 1.7 + 0.2, Be(-A, A, N) / 4], B < 0.8 ? be(2366744) : B > 5.2 ? M.mix(s, r, 0.75) : s];
    }, { flip: false }), o.grid("gold", 16, 3, (N, D) => {
      let B = Be(-3, 3, N), A = 1 - Math.pow(B / 3, 2);
      return [[S(O) - 0.06 - 0.12 * Math.sin(D * Ct), O - 0.1 + D * (0.25 + 0.75 * A), B], [N, D], f];
    }, { flip: false });
    let Y = (N, D, B, A) => {
      let $ = S(N) - 0.05;
      o.box("glass", [$, N, D], [0.05, A, B], [1, 0.6, 0.24]);
      for (let V = -1; V <= 1; V++) o.box("tar", [$ - 0.035, N, D + V * B / 4], [0.03, A, 0.025], i);
      for (let V = -1; V <= 1; V++) o.box("tar", [$ - 0.035, N + V * A / 4, D], [0.03, 0.025, B], i);
      x((V) => {
        o.box("gold", [$ - 0.03, N, D + V * (B / 2 + 0.05)], [0.1, A + 0.16, 0.09], f), o.box("gold", [$ - 0.03, N + V * (A / 2 + 0.05), D], [0.1, 0.09, B + 0.16], f);
      });
    };
    for (let N = -2; N <= 2; N++) Y(6.35, N * 1.12, 0.74, 1);
    for (let N = -1; N <= 1; N++) Y(8.95, N * 1.2, 0.72, 0.85);
    {
      let D = S(5.35);
      o.box("wood", [D - 0.55, 5.35, 0], [1.2, 0.14, 6.9], s);
      for (let B = -3; B <= 3; B++) o.tube("gold", [[D + 0.05, 5.35 - 1.1, B * 1.05], [D - 0.35, 5.35 - 0.55, B * 1.05], [D - 1.02, 5.35 - 0.1, B * 1.05]], 0.09, 5, f);
      for (let B = 0; B <= 20; B++) o.lathe("wood", [D - 1.08, 5.35 + 0.05, Be(-3.35, 3.35, B / 20)], [[0.04, 0], [0.065, 0.1], [0.035, 0.22], [0.07, 0.42], [0.04, 0.6], [0.05, 0.72]], 6, a);
      o.tube("wood", [[D - 1.08, 5.35 + 0.82, -3.42], [D - 1.08, 5.35 + 0.82, 3.42]], 0.08, 6, n), o.tube("gold", [[D - 1.13, 5.35, -3.42], [D - 1.13, 5.35, 3.42]], 0.08, 5, f), x((B) => {
        o.tube("wood", [[D - 1.08, 5.35 + 0.82, B * 3.4], [D, 5.35 + 0.82, B * 3.4]], 0.07, 5, n);
      });
    }
    x((N) => {
      for (let D of [0.035, 0.085]) {
        let A = g0(D, 6.55, N), $ = M.norm(M.sub(At(D + 0.01, 6.55, N), At(D, 6.55, N))), V = [0, 1, 0], q = [$, V, A], K = At(D, 6.55, N, 0.06);
        o.box("wood", M.add(K, A, 0.1), [1.15, 1.55, 0.34], r, q), o.box("glass", M.add(K, A, 0.275), [0.66, 0.95, 0.03], [1, 0.6, 0.24], q);
        for (let J = -1; J <= 1; J++) o.box("tar", M.add(M.add(K, $, J * 0.165), A, 0.3), [0.025, 0.95, 0.02], i, q), o.box("tar", M.add(M.add(K, V, J * 0.24), A, 0.3), [0.66, 0.025, 0.02], i, q);
        x((J) => o.box("gold", M.add(M.add(K, V, J * 0.8), A, 0.16), [1.32, 0.12, 0.46], f, q));
      }
    });
    let z = [];
    for (let [N, D] of [[-2.1, 11.45], [0, 12.1], [2.1, 11.45]]) {
      let B = S(O) - 0.55, A = [B, D, N];
      z.push(A), o.tube("tar", [[B + 0.6, O - 0.3, N], [B + 0.1, D - 0.9, N], [B, D - 0.5, N]], 0.05, 5, h), o.lathe("gold", M.add(A, [0, -0.55, 0]), [[0, -0.12], [0.1, -0.08], [0.24, 0], [0.27, 0.06], [0, 0.07]], 8, f), o.lathe("glass", M.add(A, [0, -0.48, 0]), [[0.2, 0], [0.27, 0.62], [0, 0.63]], 8, [1.7, 0.95, 0.36]);
      for (let $ = 0; $ < 8; $++) {
        let V = $ / 8 * Ct * 2;
        o.tube("gold", [M.add(A, [Math.cos(V) * 0.22, -0.5, Math.sin(V) * 0.22]), M.add(A, [Math.cos(V) * 0.29, 0.16, Math.sin(V) * 0.29])], 0.02, 4, f);
      }
      o.lathe("gold", M.add(A, [0, 0.14, 0]), [[0.33, 0], [0.3, 0.07], [0.14, 0.26], [0.05, 0.34], [0.07, 0.42], [0, 0.5]], 8, f);
    }
    o.box("wood", [-19.35, 0.1, 0], [1.05, 7.2, 0.24], be(4864040), [[0.985, 0.17, 0], [-0.17, 0.985, 0], [0, 0, 1]]);
    for (let N of [-2.4, -0.4, 1.6, 3.3]) o.box("tar", [-19.15 - N * 0.155, N, 0], [1.3, 0.13, 0.34], h);
    {
      let N = [17.4, 4.7, 0], D = [23.3, 6.7, 0];
      o.tube("wood", [[17.2, 1, 0], [18.6, 2.7, 0], [20.6, 4.7, 0], [23, 6.3, 0]], (A) => 0.3 - 0.12 * A, 8, n), o.grid("wood", 14, 6, (A, $) => {
        let V = Be(16.4, 23, A), q = Be(1.75, 0.16, Math.pow(A, 0.85));
        return [[V, 5.05 + A * 1.35, Be(-q, q, $)], [$ * q, V / 4], c];
      }, { flip: true }), x((A) => {
        for (let [$, V] of [[0, 0.11], [0.75, 0.09], [-0.7, 0.1]]) {
          let q = [];
          for (let K = 0; K <= 12; K++) {
            let J = K / 12;
            q.push([Be(16.3, 23.1, J), 5.05 + $ * (1 - J * 0.8) + J * 1.35 - 0.5 * Math.sin(J * Ct) * ($ < 0 ? 0.4 : 0.7), A * Be(Jn(0.94, 5) * ($ < 0 ? 0.75 : 1.02), 0.14, Math.pow(J, 0.8))]);
          }
          o.tube($ > 0.5 ? "gold" : "wood", q, V, 6, $ > 0.5 ? f : n);
        }
        for (let $ = 1; $ < 8; $++) {
          let V = $ / 8, q = Be(16.3, 23.1, V), K = A * Be(Jn(0.94, 5) * 1.02, 0.14, Math.pow(V, 0.8));
          o.tube("wood", [[q, 5 + V * 1.35 - 0.35 * Math.sin(V * Ct), K], [q, 5 + 0.75 * (1 - V * 0.8) + V * 1.35 - 0.35 * Math.sin(V * Ct), K]], 0.055, 5, t);
        }
      });
      let B = [];
      for (let A = 0; A <= 26; A++) {
        let $ = -Ct * 0.6 + A / 26 * Ct * 3.1, V = 0.78 * (1 - A / 30);
        B.push([23.25 + Math.cos($) * V, 6.9 + Math.sin($) * V, 0]);
      }
      o.tube("gold", B, (A) => 0.2 - 0.12 * A, 8, f, { cap: 1 });
    }
    x((N) => {
      let B = At(0.895, 3.3, N, 0.35), A = [0.25, 0.97, 0], $ = M.norm(A), V = M.norm([0.97, -0.25, N * -0.28]), q = M.add(B, $, -1.7);
      o.tube("tar", [M.add(B, $, 1.6), q], 0.1, 7, h);
      let K = [];
      for (let J = 0; J <= 12; J++) {
        let ne = Be(-1.15, 1.15, J / 12);
        K.push(M.add(M.add(q, V, Math.sin(ne) * 1.35), $, 1.35 - Math.cos(ne) * 1.35));
      }
      o.tube("tar", K, (J) => 0.11 - 0.06 * Math.abs(J - 0.5) * 2, 6, h);
      for (let J of [0, 12]) o.box("tar", K[J], [0.42, 0.5, 0.07], h, [M.cross($, V), $, V]);
      o.tube("wood", [M.add(M.add(B, $, 1.35), [0, 0, N * -0.1], 1), M.add(M.add(B, $, 1.35), M.cross(V, $), 1.3 * N)], 0.14, 6, s), o.tube("tar", Array.from({ length: 11 }, (J, ne) => {
        let Ne = ne / 10 * Ct * 2;
        return M.add(M.add(B, $, 1.75 + Math.sin(Ne) * 0.2), V, Math.cos(Ne) * 0.2);
      }), 0.035, 4, h), o.tube("rope", [M.add(B, $, 1.95), At(0.88, 5, N, 0.1), At(0.86, 5.6, N, 0.05)], 0.075, 5, p);
    });
    {
      let D = T(0.63) + 0.62, B = 6.6, A = (q) => 1.02 * Math.pow(Math.max(0, Math.sin(Ct * ts(0.1 + q * 0.9))), 0.62), $ = (q) => -0.55 + 0.55 * Math.pow(Math.abs(q - 0.45) * 1.95, 3), V = (q) => 0.42 + 0.42 * Math.pow(Math.abs(q - 0.45) * 1.9, 2.2);
      for (let q of [0, 1]) x((K) => o.grid("wood", 24, 10, (J, ne) => {
        let Ne = ne * Ct / 2, ce = (Math.floor(ne * 5 + 1e-3) - ne * 5) * 0.03, Re = A(J) * Math.pow(Math.sin(Ne), 0.8) - q * 0.05, ke = Be($(J), V(J), 1 - Math.cos(Ne * 1)) + q * 0.03;
        return [[4.3 - B / 2 + J * B, D + ke, K * (Math.max(0, Re) + (q ? 0 : ce))], [ne * 0.8, J * 1.6], q ? M.mul(u, 0.7) : ne > 0.84 ? l : M.mix(u, t, 0.4)];
      }, { flip: K > 0 != !!q }));
      x((q) => o.tube("wood", Array.from({ length: 21 }, (K, J) => [4.3 - B / 2 + J / 20 * B, D + V(J / 20) + 0.02, q * A(J / 20)]), 0.055, 5, s));
      for (let q of [0.2, 0.36, 0.52, 0.68, 0.82]) o.box("wood", [4.3 - B / 2 + q * B, D + 0.22, 0], [0.26, 0.06, A(q) * 1.9], t);
      x((q) => {
        o.tube("wood", [[4.3 - 2.6, D + 0.42, q * 0.42], [4.3 + 2.5, D + 0.5, q * 0.3]], 0.035, 5, u), o.box("wood", [4.3 + 2.8, D + 0.51, q * 0.29], [0.75, 0.03, 0.17], u);
      });
      for (let q of [-1.8, 1.8]) x((K) => o.box("wood", [4.3 + q, D - 0.42, K * 0.55], [0.2, 0.5, 0.35], n)), o.tube("rope", Array.from({ length: 13 }, (K, J) => {
        let ne = J / 12 * Ct;
        return [4.3 + q, D - 0.55 + Math.sin(ne) * 1.12, Math.cos(ne) * 1.35];
      }), 0.035, 4, p);
    }
    let L = be(8216382), F = be(2893088);
    function H(N, D, B) {
      let A = N.r;
      for (let [$, V, q, K, J] of B) {
        o.tube("wood", [[ht(N, $) + J, $, 0], [ht(N, ($ + V) / 2) + J, ($ + V) / 2, 0], [ht(N, V) + J, V, 0]], (ne) => Be(q, K, ne), 12, L, { cap: 1 });
        for (let ne = $ + 1.4; ne < V - 0.8; ne += 1.75) {
          let Ne = (ne - $) / (V - $), ce = Be(q, K, Ne);
          o.lathe("rope", [ht(N, ne) + J, ne, 0], [[ce + 5e-3, -0.1], [ce + 0.035, -0.07], [ce + 0.035, 0.07], [ce + 5e-3, 0.1]], 10, p);
        }
      }
    }
    function W(N, D, B) {
      let A = [ht(N, D), D, 0];
      o.lathe("wood", A, [[N.r * 0.8, -0.9], [B * 0.72, 0], [B * 0.74, 0.05], [B, 0.95], [B + 0.05, 1], [B - 0.05, 1.02], [B * 0.7, 0.1], [0, 0.1]], 18, s), o.lathe("gold", M.add(A, [0, 0.52, 0]), [[B * 0.885, -0.05], [B * 0.925, 0], [B * 0.915, 0.05]], 18, a);
      for (let $ = 0; $ < 9; $++) {
        let V = $ / 9 * Ct * 2;
        o.tube("wood", [M.add(A, [Math.cos(V) * B * 0.74, 0.02, Math.sin(V) * B * 0.74]), M.add(A, [Math.cos(V) * B * 1.02, 1, Math.sin(V) * B * 1.02])], 0.05, 4, n);
      }
    }
    H(Pe.main, 2, [[2, 22.4, 0.46, 0.34, 0], [20.2, 32, 0.26, 0.17, 0.42], [31, 37.6, 0.14, 0.06, 0.42]]), H(Pe.fore, 3, [[3, 19.4, 0.38, 0.29, 0], [17.4, 27.6, 0.22, 0.14, 0.36], [26.8, 32.2, 0.12, 0.05, 0.36]]), H(Pe.miz, 5, [[5, 18.6, 0.29, 0.2, 0], [17.2, 23.6, 0.14, 0.06, 0.24]]), W(Pe.main, 20, 1.55), W(Pe.fore, 17.2, 1.32), W(Pe.miz, 16.4, 0.9);
    let j = [15.2, 6.4, 0.35], ie = [28.8, 15.2, 0.35];
    o.tube("wood", [j, M.mix(j, ie, 0.5), ie], (N) => 0.36 - 0.2 * N, 10, L, { cap: 1 });
    let oe = [], fe = (N, D, B = 0.03, A = 0, $ = d, V = 0) => {
      V = V || (A ? 8 : 1);
      let q = [];
      for (let K = 0; K <= V; K++) {
        let J = M.mix(N, D, K / V);
        J[1] -= Math.sin(K / V * Ct) * A, q.push(J);
      }
      return [q, B, $];
    }, ae = (N, ...D) => {
      let B = fe(...D);
      o.tube(N, B[0], B[1], 4, B[2]);
    };
    function ue(N, D, B, A, $, V) {
      let q = [ht(D, B) + V, B, 0], K = [Math.sin($), 0, Math.cos($)], J = [];
      for (let ne = 0; ne <= 8; ne++) J.push(M.add(q, K, (ne / 8 - 0.5) * A));
      return o.tube(N + "W", J, (ne) => 0.07 + 0.13 * (1 - Math.pow(Math.abs(ne - 0.5) * 2, 1.8)) * (A / 18), 8, L, { cap: 1 }), { c: q, d: K, n: [Math.cos($), 0, -Math.sin($)], len: A };
    }
    function Se(N, D, B, A, $, V, q, K, J) {
      let ne = (ce, Re) => {
        let ke = ce * 2 - 1, Nt = Be(B, A, Math.pow(Re, 0.85)) / 2 * (1 - 0.07 * Math.sin(Ct * Re)), gt = Math.pow(1 - Math.pow(Math.abs(ke), 2.3), 0.85) * Math.pow(Math.sin(Ct * ts(0.05 + Re * 0.8)), 0.9), De = M.add(M.add(D.c, D.d, ke * Nt), D.n, V * gt + 0.16 + V * 0.1 * Re);
        return De[1] -= 0.18 + $ * Re - (K || 0.1) * $ * Re * (1 - ke * ke) * Re, De[1] += 0.1 * Math.sin(ke * 11 + Re * 3) * (1 - Re) * 0.3, De;
      };
      o.grid(N + (q ? "X" : ""), 30, 22, (ce, Re) => [ne(ce, Re), [ce, 1 - Re], [1, 1, 1], Math.pow(Math.sin(Ct * ce), 0.5) * Math.sin(Ct * Math.min(1, Re * 1.02)) * 0.9 + Re * 0.25], { flip: true });
      let Ne = [[], [], []];
      for (let ce = 0; ce <= 14; ce++) Ne[0].push(ne(0, ce / 14)), Ne[1].push(ne(1, ce / 14)), Ne[2].push(ne(ce / 14, 1));
      Ne.forEach((ce) => o.tube(N + "R", ce, 0.05, 5, p));
      for (let ce = 0; ce <= 14; ce++) {
        let Re = ne(ce / 14, 0), ke = M.add(D.c, D.d, (ce / 14 - 0.5) * B);
        o.tube(N + "R", [Re, M.add(ke, [0, 0.2, 0]), M.add(ke, D.n, -0.14)], 0.025, 3, p);
      }
      for (let ce of [0.2, 0.34]) for (let Re = 1; Re < 14; Re++) {
        let ke = ne(Re / 14, ce);
        o.tube(N + "R", [M.add(ke, D.n, 0.03), M.add(M.add(ke, D.n, 0.06), [0, -0.42, 0])], 0.018, 3, u);
      }
      return ne;
    }
    function We(N, D, B, A) {
      let $ = [], V = e() * 9;
      for (let q = 0; q <= 46; q++) {
        let K = q / 46, J = K * 2 - 1;
        $.push(M.add(M.add(M.add(D.c, D.d, J * B / 2), [0, 1, 0], 0.1 + 0.05 * Math.sin(K * 40 + V)), D.n, 0.16 + 0.05 * Math.sin(K * 23 + V)));
      }
      o.tube(N, $, (q) => {
        let K = Math.abs(q * 2 - 1), J = Math.abs(q * 9 % 1 - 0.5) * 2;
        return A * (1 - 0.55 * K * K) * (0.78 + 0.3 * Math.pow(1 - J, 0.5)) + 0.02 * Math.sin(q * 90 + V);
      }, 12, [1, 1, 1], { cap: 1 });
      for (let q = 1; q <= 9; q++) {
        let K = (q - 0.5) / 9 + 0.055;
        if (K > 0.98) continue;
        let J = K * 2 - 1, ne = M.add(M.add(M.add(D.c, D.d, J * B / 2), [0, 1, 0], 0.08), D.n, 0.12), Ne = A * (1 - 0.55 * J * J) * 0.86;
        o.tube(N + "R", Array.from({ length: 11 }, (ce, Re) => {
          let ke = Re / 10 * Ct * 2;
          return M.add(M.add(ne, [0, 1, 0], Math.sin(ke) * Ne), D.n, Math.cos(ke) * Ne);
        }), 0.03, 4, p);
      }
    }
    function He(N, D, B, A, $, V, q, K) {
      let J = [ht(D, B) + 0.3, B, 0.32], ne = [Math.cos($) * Math.cos(V), -Math.sin($), Math.cos($) * Math.sin(V)], Ne = M.add(J, ne, A * 0.4), ce = M.add(J, ne, -A * 0.6), Re = [ht(D, 9) - 6.4, 9.6, 1];
      o.tube(N + "W", [Ne, J, ce], (De) => 0.06 + 0.1 * Math.sin(Ct * ts(De)), 8, L, { cap: 1 });
      let ke = M.norm(M.cross(M.sub(ce, Ne), M.sub(Re, Ne))), Nt = ke[2] > 0 ? 1 : -1, gt = (De, ss) => {
        let wt = M.mix(Ne, ce, Be(0.02, 0.98, De)), Ut = M.mix(Ne, Re, De), pl = M.mix(wt, Ut, ss * K);
        return M.add(pl, ke, Nt * q * Math.sin(Ct * De) * Math.sin(Ct * ts(ss * 0.8 + 0.1)) + 0);
      };
      return o.grid(N, 22, 18, (De, ss) => [gt(De, ss), [De, 1 - ss], [1, 1, 1], Math.sin(Ct * De) * ss], { flip: true }), o.tube(N + "R", Array.from({ length: 15 }, (De, ss) => gt(1, ss / 14)), 0.045, 5, p), o.tube(N + "R", Array.from({ length: 15 }, (De, ss) => gt(ss / 14, 1)), 0.045, 5, p), ae(N + "R", gt(1, 1), [-18.4, 10.2, 0], 0.035, 0.1), [Ne, ce];
    }
    let we = (N, D, B, A, $) => {
      for (let V of [-1, 1]) {
        let q = M.add(B.c, B.d, V * B.len * 0.47);
        ae(N + "R", q, [ht(D, A) + 0.3, A, V * 0.2], 0.026), ae(N + "R", q, $(V), 0.028, 0.5);
      }
    };
    {
      let D = ue("sailS", Pe.fore, 14, 17, 0.4, 0.62), B = ue("sailS", Pe.main, 16.4, 20.5, 0.4, 0.76), A = ue("sailS", Pe.main, 23.6, 12.2, 0.4, 0.72), $ = ue("sailS", Pe.fore, 20.6, 10.4, 0.4, 0.6), V = Se("sailS", D, 15.4, 15, 6.9, 3.7, 1, 0.24), q = Se("sailS", B, 18.4, 17.6, 8.2, 4.3, 1, 0.24);
      We("sailS", A, 11.2, 0.36), We("sailS", $, 9.6, 0.32), o.aloft = { Y: A }, He("sailS", Pe.miz, 12.4, 14.5, 0.78, 0.3, 0.9, 0.62), we("sailS", Pe.fore, D, 17, (K) => [ht(Pe.main, 14), 13.5, K * 0.3]), we("sailS", Pe.main, B, 19.8, (K) => [-11.6, 9.4, K * 3]), we("sailS", Pe.main, A, 30, (K) => [ht(Pe.miz, 16), 16.2, K * 0.2]), we("sailS", Pe.fore, $, 26, (K) => [ht(Pe.main, 19), 19.4, K * 0.3]);
      for (let [K, J, ne] of [[V, 16, 3.4], [q, 5.8, -7]]) for (let Ne of [0, 1]) {
        let ce = Ne ? 1 : -1, Re = K(Ne, 1);
        ae("sailSR", Re, At(ls(J), Xt(ls(J)) + 0.8, ce), 0.05, 0.05), ae("sailSR", Re, At(ls(ne), Xt(ls(ne)) + 0.9, ce), 0.05, 0.1);
      }
    }
    {
      let D = ue("sailC", Pe.fore, 15.9, 17, -0.34, 0.62), B = ue("sailC", Pe.main, 18.5, 20.5, -0.34, 0.76), A = ue("sailC", Pe.main, 29.6, 12.2, -0.34, 0.72), $ = ue("sailC", Pe.fore, 25.6, 10.4, -0.34, 0.6), V = Se("sailC", D, 15.6, 16.2, 8.7, 2.3, 1, 0.13), q = Se("sailC", B, 18.8, 19.4, 10.6, 2.7, 1, 0.12);
      Se("sailC", A, 11.2, 18.4, 10, 2.2, 0, 0.13), Se("sailC", $, 9.6, 15.4, 8.6, 1.9, 0, 0.13), He("sailC", Pe.miz, 13.4, 17.5, 0.82, -0.24, 1.1, 0.96), we("sailC", Pe.fore, D, 17.2, (K) => [ht(Pe.main, 14), 14.5, K * 0.3]), we("sailC", Pe.main, B, 20, (K) => [-11.6, 9.4, K * 3]), we("sailC", Pe.main, A, 31.6, (K) => [ht(Pe.miz, 16), 16.6, K * 0.2]), we("sailC", Pe.fore, $, 27.2, (K) => [ht(Pe.main, 21), 21.4, K * 0.3]);
      for (let [K, J, ne] of [[V, 16, 3.4], [q, 5.8, -7]]) for (let Ne of [0, 1]) {
        let ce = Ne ? 1 : -1, Re = K(Ne, 1);
        ae("sailCR", Re, At(ls(J), Xt(ls(J)) + 0.8, ce), 0.05, 0.12), ae("sailCR", Re, At(ls(ne), Xt(ls(ne)) + 0.9, ce), 0.05, 0.3);
      }
    }
    {
      let N = M.mix(j, ie, 0.66), D = { c: M.add(N, [0, -0.35, 0]), d: [0, 0, 1], n: [0.8, -0.6, 0], len: 9 };
      o.tube("wood", [M.add(D.c, [0, 0, -4.5]), D.c, M.add(D.c, [0, 0, 4.5])], (B) => 0.13 - 0.06 * Math.abs(B - 0.5) * 2, 7, L, { cap: 1 }), We("sail0", D, 8.2, 0.24);
      for (let B of [-1, 1]) ae("rope", M.add(D.c, [0, 0, B * 4.3]), M.mix(j, ie, 0.97), 0.026);
    }
    function Ze(N, D, B, A, $, V, q) {
      x((K) => {
        let J = [], ne = [ht(N, D) - 0.05, D, K * 0.3];
        for (let ke = 0; ke < B; ke++) {
          let Nt = Be(A, $, ke / (B - 1)), gt = ls(Nt), De = V(gt);
          J.push(At(gt, De, K, q));
        }
        let Ne = A - 0.5, ce = $ + 0.5;
        o.grid("wood", 8, 3, (ke, Nt) => {
          let gt = ls(Be(ce, Ne, ke)), De = V(gt);
          return [At(gt, De - 0.05 + (Nt > 0.9 || Nt < 0.1 ? 0 : 0.1) - 0.1, K, Nt < 0.5 ? 0 + Nt * 2 * (q + 0.12) : (q + 0.12) * (1 - (Nt - 0.5) * 0)), [Nt, ke], n];
        }, { flip: K < 0 }), o.tube("wood", Array.from({ length: 9 }, (ke, Nt) => {
          let gt = ls(Be(Ne, ce, Nt / 8));
          return At(gt, V(gt) - 0.05, K, q + 0.06);
        }), 0.1, 5, n, { cap: 1 }), J.forEach((ke, Nt) => {
          let gt = M.norm(M.sub(ne, ke)), De = M.add(ke, gt, 0.95);
          o.tube("rope", [De, ne], 0.042, 4, d);
          for (let wt of [0.12, 0.95]) {
            let Ut = M.add(ke, gt, wt);
            o.lathe("tar", Ut, [[0, -0.07], [0.13, -0.06], [0.16, 0], [0.13, 0.06], [0, 0.07]], 8, be(1906451), _N([0, 0, 1]));
          }
          for (let wt of [-0.07, 0, 0.07]) o.tube("rope", [M.add(M.add(ke, gt, 0.14), [wt, 0, 0]), M.add(M.add(ke, gt, 0.92), [wt, 0, 0])], 0.017, 3, p);
          let ss = ls(ke[0]);
          o.tube("tar", [ke, At(ss, ke[1] - 1.25, K, 0.2)], 0.035, 4, h);
        });
        let Re = D - J[0][1];
        for (let ke = 3; ke < Re / 0.42 - 3; ke++) {
          let Nt = ke * 0.42 / Re, gt = J.map((De) => M.add(M.mix(De, ne, Nt), [0, -0.012, 0]));
          o.tube("rope", gt, 0.017, 3, d);
        }
      });
    }
    let qe = (N) => Xt(N) + 0.02;
    Ze(Pe.main, 19.9, 7, 1.2, -5, qe, 0.72), Ze(Pe.fore, 17, 6, 11.4, 6.4, (N) => Xt(N) + 0.02, 0.68), Ze(Pe.miz, 16.2, 5, -9.6, -13.2, (N) => Xt(N) + 1.45, 0.5);
    for (let [N, D, B, A, $] of [[Pe.main, 20.9, 31, 1.5, 0.42], [Pe.fore, 18.1, 26.8, 1.27, 0.36], [Pe.miz, 17.3, 22.4, 0.86, 0.24]]) x((V) => {
      let q = [ht(N, B) + $, B, V * 0.1], K = [-0.75, -0.25, 0.25].map((ne) => [ht(N, D) + Math.sin(ne) * A, D, V * Math.cos(ne) * A]);
      K.forEach((ne) => o.tube("rope", [ne, q], 0.028, 3, d));
      let J = B - D;
      for (let ne = 2; ne < J / 0.42 - 3; ne++) o.tube("rope", K.map((Ne) => M.mix(Ne, q, ne * 0.42 / J)), 0.014, 3, d);
    });
    [[[ht(Pe.main, 20), 19.9, 0], [8.2, 7.4, 0], 0.085], [[ht(Pe.main, 31) + 0.42, 31.2, 0], [ht(Pe.fore, 17.6), 18, 0], 0.045], [[ht(Pe.main, 37) + 0.42, 37, 0], [ht(Pe.fore, 27) + 0.36, 27.4, 0], 0.028], [[ht(Pe.fore, 17), 17, 0], M.mix(j, ie, 0.55), 0.08], [[ht(Pe.fore, 27) + 0.36, 27, 0], M.mix(j, ie, 0.95), 0.042], [[ht(Pe.fore, 32) + 0.36, 32, 0], ie, 0.026], [[ht(Pe.miz, 16), 16.2, 0], [ht(Pe.main, 8) - 0.5, 8.6, 0], 0.055], [[ht(Pe.miz, 23) + 0.24, 23, 0], [ht(Pe.main, 20), 20.2, 0], 0.03]].forEach((N) => ae("rope", N[0], N[1], N[2], 0.12)), x((N) => {
      ae("rope", [ht(Pe.main, 31) + 0.42, 31, 0], At(ls(-7.6), cl.quarter[2](ls(-7.6)), N), 0.035, 0.1), ae("rope", [ht(Pe.fore, 27) + 0.36, 26.8, 0], At(ls(3.6), Xt(ls(3.6)) + 0.6, N), 0.032, 0.1), ae("rope", [ht(Pe.main, 37) + 0.42, 36.8, 0], At(ls(-8.6), cl.quarter[2](ls(-8.6)), N), 0.024, 0.1);
    });
    for (let N of [Pe.main, Pe.fore]) for (let D = 0; D < 7; D++) {
      let B = D / 7 * Ct * 2, A = N === Pe.main ? T(ls(N.x)) : Ns.fore(ls(N.x));
      o.tube("rope", [[N.x + Math.cos(B) * 1, A + 0.9, Math.sin(B) * 1], [ht(N, 15) + Math.cos(B) * 0.5, 15, Math.sin(B) * 0.5]], 0.022, 3, p);
    }
    let Ot = (N, D, B, A, $) => o.grid($, 26, 6, (V, q) => {
      let K = A ? 1 - V * A : 1;
      return [[N[0] - V * D, N[1] - 0.5 * B + (q - 0.5) * B * K + 0.5 * B, N[2]], [V, q], [1, 1, 1], V * D];
    });
    Ot([ht(Pe.main, 37.5) + 0.4, 37, 0], 5.6, 0.85, 0.8, "pen"), Ot([ht(Pe.fore, 32) + 0.34, 31.8, 0], 4.4, 0.75, 0.8, "pen"), Ot([ht(Pe.miz, 23.5) + 0.22, 23.2, 0], 3.2, 0.65, 0.8, "pen"), o.tube("wood", [[-19.6, 10.2, 0], [-20.4, 15.2, 0]], 0.07, 6, L, { cap: 1 }), Ot([-20.45, 13.9, 0], 3.7, 2.5, 0, "ens");
    let Vs = [be(11040340), be(9330497), be(12159076)], qs = [be(9206364), be(5916211), be(7024421), be(4149077), be(10129274), be(4868659)], Rr = [be(4010535), be(5522223), be(3093304), be(6246712)], Ui = [be(6104608), be(2828840), be(6969920), be(3424842)];
    function Je(N, D, B, A = 1) {
      let $ = o.bucket("crew"), V = $.w.length, q = Math.cos(D), K = Math.sin(D), J = B.lean || 0, ne = (Ke, is, fs) => {
        let Xs = is * Math.cos(J) - Ke * Math.sin(J), ns = Ke * Math.cos(J) + is * Math.sin(J);
        return [N[0] + (q * ns - K * fs) * A, N[1] + Xs * A, N[2] + (K * ns + q * fs) * A];
      }, Ne = (Ke, is, fs) => [N[0] + (q * Ke - K * fs) * A, N[1] + is * A, N[2] + (K * Ke + q * fs) * A], ce = Vs[e() * 3 | 0], Re = M.mul(qs[e() * 6 | 0], 0.8 + e() * 0.3), ke = Rr[e() * 4 | 0], Nt = Ui[e() * 4 | 0], gt = B.hip || 0.88, De = ne(0, gt / Math.cos(J) * 0.985, 0), ss = ne(0, gt + 0.5, 0), wt = (Ke, is, fs, Xs = 8, ns = {}) => o.tube("crew", Ke, is, Xs, fs, ns), Ut = (Ke, is, fs, Xs) => {
        let ns = ne(is, fs, Xs), Es = ne(0, 0, 0);
        return M.add(Ke, M.sub(ns, Es));
      };
      (B.feet || [[0.12, 0.13], [-0.16, -0.13]]).forEach(([Ke, is], fs) => {
        let Xs = Ut(De, 0, 0, fs ? -0.1 : 0.1), ns = Ne(Ke, 0.09, is), Es = M.add(M.mix(Xs, ns, 0.5), [q * 0.1 * A, 0.03 * A, K * 0.1 * A]);
        wt([Xs, M.mix(Xs, Es, 0.5), Es], (Qn) => (0.105 - 0.03 * Qn) * A, ke), wt([Es, M.mix(Es, ns, 0.4), ns], (Qn) => [0.07, 0.066, 0.046][Math.round(Qn * 2)] * A, M.mix(ce, be(12168596), 0.6)), wt([M.add(ns, [q * -0.05 * A, -0.035 * A, K * -0.05 * A]), M.add(ns, [q * 0.1 * A, -0.045 * A, K * 0.1 * A]), M.add(ns, [q * 0.19 * A, -0.06 * A, K * 0.19 * A])], (Qn) => (0.052 - 0.018 * Qn) * A, be(1971986), 6, { cap: 1 });
      }), wt([Ut(De, 0, -0.08, 0), Ut(De, 0, 0.06, 0), Ut(De, 0, 0.2, 0), Ut(De, 0, 0.36, 0), Ut(De, 0, 0.48, 0), Ut(De, 0, 0.555, 0)], (Ke) => [0.15, 0.158, 0.14, 0.165, 0.15, 0.062][Math.round(Ke * 5)] * A, Re, 10, { flat: 0.78 }), wt([Ut(De, 0, 0.02, 0), Ut(De, 0, 0.075, 0)], 0.163 * A, be(2759698), 10, { flat: 0.8 });
      let fl = (Ke) => Ut(De, 0, 0.47, Ke);
      (B.arms || [[0.25, 0.75, 0.3], [0.2, 0.8, -0.3]]).forEach(([Ke, is, fs], Xs) => {
        let ns = fl(Xs ? -0.165 : 0.165), Es = ne(Ke, is + (gt - 0.88), fs), Qn = M.mix(ns, Es, 0.5), uo = M.len(M.sub(Es, ns)) / A, Lu = Math.sqrt(Math.max(0, 0.3 * 0.3 - uo * uo / 4)), ca = M.add(Qn, [-q * Lu * 0.35 * A, -Lu * 0.9 * A, -K * Lu * 0.35 * A]);
        wt([ns, M.mix(ns, ca, 0.5), ca], (Ou) => (0.066 - 0.014 * Ou) * A, Re, 7, { cap: 1, round: 0.6 }), wt([ca, M.mix(ca, Es, 0.5), Es], (Ou) => (0.052 - 0.016 * Ou) * A, Xs % 2 ? Re : ce, 7), o.lathe("crew", Es, [[0, -0.05 * A], [0.036 * A, -0.02 * A], [0.036 * A, 0.02 * A], [0, 0.05 * A]], 6, ce);
      });
      let b0 = Ut(De, 0.01, 0.54, 0), vn = Ut(De, 0.035, 0.7, 0);
      wt([b0, vn], 0.052 * A, ce, 7), o.lathe("crew", vn, [[0, -0.13], [0.055, -0.115], [0.082, -0.05], [0.092, 0.02], [0.085, 0.08], [0.05, 0.125], [0, 0.14]].map((Ke) => [Ke[0] * A, Ke[1] * A, Ke[1] > 0.06 ? be(2759956) : null]).map((Ke) => Ke[2] ? Ke : [Ke[0], Ke[1]]), 10, ce), o.lathe("crew", M.add(vn, [0, 0.055 * A, 0]), (B.hat ? [[0.19, -5e-3], [0.2, 0.01], [0.105, 0.025], [0.098, 0.13], [0, 0.15]] : [[0.1, -0.02], [0.108, 0.02], [0.092, 0.08], [0.04, 0.13], [0, 0.13]]).map((Ke) => [Ke[0] * A, Ke[1] * A]), 10, Nt), wt([Ut(De, 0.115, 0.675, 0), Ut(De, 0.145, 0.665, 0)], 0.014 * A, ce, 5, { cap: 1 }), B.beard && o.lathe("crew", Ut(De, 0.075, 0.6, 0), [[0, -0.06 * A], [0.045 * A, -0.01 * A], [0.05 * A, 0.03 * A], [0, 0.05 * A]], 7, be(2890770)), B.cape && o.grid("crew", 8, 8, (Ke, is) => {
        let fs = Be(-1.5, 1.5, Ke);
        return [Ut(De, -0.13 - 0.06 * is - 0.14 * Math.cos(fs) * (0.6 + is * 0.7) + 0.1, 0.5 - is * 0.95, Math.sin(fs) * (0.2 + 0.16 * is)), [Ke, is], be(5974562)];
      }, { flip: false });
      for (let Ke = V; Ke < $.w.length; Ke++) $.w[Ke] = ts(($.p[Ke * 3 + 1] - N[1]) / 1.7);
    }
    let Rs = { lean: 0.42, hip: 0.8, feet: [[0.42, 0.14], [-0.34, -0.12]], arms: [[0.55, 1.05, 0.05], [0.35, 0.95, -0.05]] }, Li = { arms: [[0.16, 0.95, 0.24], [0.28, 1.55, -0.1]], hat: 1 }, vs = { lean: 0.12, arms: [[0.34, 1.15, 0.2], [0.34, 1.15, -0.2]] }, ua = { arms: [[0.12, 0.72, 0.28], [0.12, 0.72, -0.28]], beard: 1 }, hl = { arms: [[0.72, 1.42, 0.16], [0.05, 0.8, -0.3]], hat: 1, beard: 1, cape: 1 }, dl = { hip: 0.55, lean: 0.5, feet: [[0.25, 0.15], [-0.22, -0.15]], arms: [[0.45, 0.55, 0.15], [0.45, 0.55, -0.15]] }, ps = (N, D, B) => {
      let A = ls(D), $ = Ns[N](A);
      return [D, $ + 0.1, B];
    };
    Je(ps("quarter", -9.2, -1.7), 0.3, hl), Je(ps("quarter", -7, 1.4), 2.6, ua), Je(ps("quarter", -5.2, -2.7), -1.35, vs), Je(ps("quarter", -4.2, 2.8), 1.4, vs), Je(ps("poop", -15, 1.6), 0.5, Li), Je(ps("poop", -14.4, -2), -1.2, vs), [[2.2, 2.4], [3.1, 2.55], [4, 2.7], [4.9, 2.8]].forEach(([N, D]) => Je(ps("waist", N - 3.6, D), Ct, Rs)), [[1.4, -2.7], [2.4, -2.8], [3.5, -2.9]].forEach(([N, D]) => Je(ps("waist", N, D), 0.05, Rs)), ae("rope", [-2.6, 5, 2.2], [2.8, 4.9, 2.7], 0.035, 0.05, p), ae("rope", [0.6, 4.85, -2.7], [6.4, 5.1, -2.9], 0.035, 0.05, p), Je(ps("waist", 5.9, -3.7), -1.5, vs), Je(ps("waist", -1.6, -3.9), -1.6, dl), Je(ps("waist", 1, 3.9), 1.6, vs), Je(ps("waist", 6, 3.3), 1.2, dl), Je(ps("fore", 8.2, 2.1), 1.1, vs), Je(ps("fore", 11.6, -1.7), -0.4, Li), Je(ps("fore", 12.6, 1.2), 0.1, vs), Je(ps("fore", 10.4, -2.4), -1.4, ua), Je([ht(Pe.main, 20.1) + 0.75, 20.12, 0.5], 0.2, Li), Je([ht(Pe.fore, 17.3) + 0.7, 17.32, -0.4], -0.2, vs);
    {
      let N = M.mix([-0.65, 19.9, 0.3], At(ls(-1.9), Xt(ls(-1.9)), 1, 0.72), 0.55);
      Je(M.add(N, [0, -0.6, 0.28]), -Ct / 2, { lean: 0.1, arms: [[0.24, 1.5, 0.18], [0.24, 1.25, -0.18]], feet: [[0.08, 0.12], [0.08, -0.14]] });
    }
    {
      let N = o.aloft.Y, D = o.b.crew;
      o.b.crew = null, o.bucket("crew");
      for (let B of [-0.36, -0.24, 0.22, 0.35]) {
        let A = M.add(M.add(N.c, N.d, B * N.len), N.n, -0.3);
        Je([A[0], A[1] - 0.98, A[2]], Math.atan2(N.n[2], N.n[0]), { lean: 0.62, hip: 0.84, feet: [[-0.1, 0.12], [-0.1, -0.12]], arms: [[0.62, 0.82, 0.26], [0.6, 0.78, -0.26]] });
      }
      o.b.crewS = o.b.crew, o.b.crew = D;
    }
    return { M: o, lamp: z, lids: o.lids };
  }
  var Nr = Math.PI;
  function x0(o, e) {
    let t = (u, c) => {
      let h = Math.sin(u * 127.1 + c * 311.7) * 43758.5453;
      return h - Math.floor(h);
    }, s = Math.floor(o), i = Math.floor(e), n = o - s, r = e - i, a = n * n * (3 - 2 * n), l = r * r * (3 - 2 * r);
    return Be(Be(t(s, i), t(s + 1, i), a), Be(t(s, i + 1), t(s + 1, i + 1), a), l);
  }
  var vT = (o, e, t = 4) => {
    let s = 0.5, i = 0;
    for (let n = 0; n < t; n++) i += s * x0(o, e), o = o * 2.03 + 7.7, e = e * 2.03 + 3.1, s *= 0.5;
    return i;
  }, la = (o) => 132 + o * 0.018 + 26 * Math.sin(o * 62e-4 + 0.8) + 9 * Math.sin(o * 0.021) - Math.pow(Math.max(0, -o - 500) / 900, 2) * 95;
  function wd(o, e) {
    let t = o - la(e);
    return t < 0 ? Math.max(-3, t * 0.07) : 1.9 * qt(0, 26, t) + 2.6 * qt(22, 70, t) * (0.6 + 0.8 * x0(o * 0.03, e * 0.03)) + 58 * Math.pow(qt(190, 900, t), 1.3) * (0.35 + 1.3 * vT(o * 42e-4, e * 42e-4));
  }
  function vN() {
    let o = new lo(), e = aa(1498), t = be(13216636), s = be(8217926), i = be(5660719), n = be(8016435), r = be(14208180), a = be(12165242), l = be(8276528), u = be(8219208), c = be(6112816), h = be(1840914);
    o.grid("land", 110, 200, (z, L) => {
      let F = Be(90, -2900, Math.pow(L, 1.55)), H = la(F), W = H - 26 + 1050 * Math.pow(z, 2.1), j = W - H, ie = wd(W, F), oe = vT(W * 0.05, F * 0.05), fe = M.mix(s, t, qt(1, 12, j));
      return fe = M.mix(fe, M.mix(i, n, qt(0.35, 0.65, oe)), qt(18, 44, j + oe * 18)), fe = M.mix(fe, be(3752735), qt(150, 320, j)), [[W, ie, F], [W / 6, F / 6], M.mul(fe, 0.8 + 0.4 * oe)];
    }, { flip: true });
    for (let [z, L, F, H, W] of [[3300, 210, 200, 3800, 1], [6200, 640, -400, 7e3, 2], [9800, 1250, -900, 11e3, 3]]) o.grid("far", 220, 5, (j, ie) => {
      let oe = Be(F, H, j), fe = qt(0, 0.2, j), ae = L * fe * (0.22 + 1.05 * Math.pow(vT(oe / L * 0.42 + W * 9, W * 3.3, 6), 1.25));
      return [[oe, ae * ie - 5 + 0, -z + ie * -L * 1.2 + (x0(oe / L * 2, ie * 3 + W) - 0.5) * L * 0.5 * ie], [j * 40, ie * 3], be(4674106)];
    }, { flip: true });
    function d(z, L, F, H, W, j, ie) {
      let oe = Math.cos(j), fe = Math.sin(j), ae = wd(z, L) - 0.2, ue = (Ze, qe, yt) => [z + oe * Ze + fe * yt, ae + qe, L - fe * Ze + oe * yt], Se = [[oe, 0, -fe], [0, 1, 0], [fe, 0, oe]], We = M.mul(e() > 0.4 ? r : a, 0.82 + e() * 0.22), He = e() > 0.45 ? u : l;
      o.box("town", ue(0, 0.25, 0), [F + 1.6, 0.6, H + 1.6], a, Se), o.box("town", ue(0, W / 2 + 0.4, 0), [F, W, H], We, Se), p(ue, F, H, W + 0.3, ie || 1, He);
      let we = Math.max(2, Math.round(F / 2.6));
      for (let Ze of [-1, 1]) for (let qe = 0; qe < we; qe++) {
        let yt = Be(-F / 2 + 1, F / 2 - 1, we > 1 ? qe / (we - 1) : 0.5), Ot = qe === we >> 1;
        o.box("town", ue(yt, Ot ? 1.35 : 1.8, Ze * (H / 2 + 0.02)), [Ot ? 1.1 : 0.8, Ot ? 2 : 0.95, 0.1], h, Se), o.box("town", ue(yt, Ot ? 2.42 : 2.36, Ze * (H / 2 + 0.06)), [1.35, 0.14, 0.16], c, Se);
      }
      for (let Ze of [-1, 1]) for (let qe = 0; qe <= we; qe++) o.tube("town", [ue(Be(-F / 2 - 0.5, F / 2 + 0.5, qe / we), 0.4, Ze * (H / 2 + 1.1)), ue(Be(-F / 2 - 0.5, F / 2 + 0.5, qe / we), W * 0.78, Ze * (H / 2 + 1.1))], 0.1, 5, c);
      for (let Ze of [-1, 1]) e() > 0.55 && o.box("glass", ue(Be(-F / 3, F / 3, e()), 1.8, Ze * (H / 2 + 0.085)), [0.55, 0.75, 0.04], [1.2, 0.62, 0.24], Se);
    }
    function p(z, L, F, H, W, j) {
      let oe = Math.min(L, F) * 0.62 * W, fe = L / 2 + 1.5, ae = F / 2 + 1.5, ue = Math.max(0, (L - F) / 2 + 0.4), Se = (Ot, Vs, qs, Rr) => o.grid("roof", 12, 7, (Ui, Je) => {
        let Rs = M.mix(Ot, Vs, Ui), Li = M.mix(qs, Rr, Ui), vs = M.mix(Rs, Li, Je);
        return vs[1] -= Math.sin(Je * Nr) * oe * 0.1, vs[1] += Math.pow(Math.abs(Ui * 2 - 1), 6) * (1 - Je) * 0.35, [z(...vs), [Ui * M.len(M.sub(Ot, Vs)) / 1.4, Je * oe / 1.1], M.mul(j, 0.8 + 0.35 * x0(Ui * 9 + vs[0], Je * 7 + vs[2]))];
      }), We = [-fe, H - 0.35, -ae], He = [fe, H - 0.35, -ae], we = [fe, H - 0.35, ae], Ze = [-fe, H - 0.35, ae], qe = [-ue, H + oe, 0], yt = [ue, H + oe, 0];
      return Se(Ze, we, qe, yt), Se(He, We, yt, qe), Se(we, He, yt, yt), Se(We, Ze, qe, qe), o.tube("town", [z(-ue - 0.2, H + oe + 0.05, 0), z(ue + 0.2, H + oe + 0.05, 0)], 0.16, 6, M.mul(j, 0.7)), H + oe;
    }
    let f = [];
    for (let z = 0; z < 74; z++) {
      let L = -70 - Math.pow(e(), 1.25) * 900, F = 34 + Math.pow(e(), 0.8) * 120, H = la(L) + F, W = 7 + e() * 9, j = 5.5 + e() * 3.5;
      f.some((ie) => Math.hypot(ie[0] - H, ie[1] - L) < (ie[2] + W) * 0.62 + 3) || Math.hypot(H - (la(-265) + 62), L + 265) < 26 || (f.push([H, L, W]), d(H, L, W, j, 3 + e() * 1.6 + (e() > 0.8 ? 2.4 : 0), e() * 0.5 - 0.25 + (e() > 0.5 ? Nr / 2 : 0), 1 + e() * 0.25));
    }
    {
      let L = la(-265) + 62, F = wd(L, -265), H = 0.2, W = Math.cos(H), j = Math.sin(H), ie = (ae, ue, Se) => [L + W * ae + j * Se, F + ue, -265 - j * ae + W * Se], oe = [[W, 0, -j], [0, 1, 0], [j, 0, W]], fe = 0;
      for (let [ae, ue, Se] of [[25, 18, 4.6], [18, 12.5, 3], [11.5, 7.6, 2.4]]) {
        o.box("town", ie(0, fe + Se / 2, 0), [ae, Se, ue], ae > 20 ? r : be(6965808), oe);
        let We = Math.round(ae / 2.2);
        for (let He of [-1, 1]) for (let we = 0; we < We; we++) o.box("town", ie(Be(-ae / 2 + 1, ae / 2 - 1, we / (We - 1)), fe + Se * 0.52, He * (ue / 2 + 0.03)), [0.95, Se * 0.5, 0.1], we % 3 ? h : be(3099212), oe), we % 4 === 1 && o.box("glass", ie(Be(-ae / 2 + 1, ae / 2 - 1, we / (We - 1)), fe + Se * 0.5, He * (ue / 2 + 0.09)), [0.6, Se * 0.36, 0.04], [1.2, 0.62, 0.24], oe);
        p(ie, ae, ue, fe + Se, 0.62, l), fe += Se + 2.1;
      }
      o.lathe("town", ie(0, fe + 1.9, 0), [[0.28, 0], [0.4, 0.3], [0.12, 0.6], [0.2, 0.9], [0, 1.5]], 8, be(12159548)), f.push([L, -265, 26]);
    }
    function m(z, L, F, H, W, j, ie = "boat", oe = 0.42) {
      let fe = Math.cos(L), ae = Math.sin(L), ue = (we, Ze, qe) => [z[0] + fe * we + ae * qe, z[1] + Ze, z[2] - ae * we + fe * qe], Se = (we) => H / 2 * Math.pow(Math.max(0, Math.sin(Nr * ts(0.04 + we * 0.94))), 0.66), We = (we) => -W * 0.55 + W * 0.75 * Math.pow(Math.abs(we - 0.46) * 1.95, 3.2), He = (we) => W * 0.45 + W * oe * 1.6 * Math.pow(Math.abs(we - 0.44) * 1.9, 2.4);
      for (let we of [0, 1]) for (let Ze of [1, -1]) o.grid(ie, 22, 9, (qe, yt) => {
        let Ot = yt * Nr / 2, Vs = Math.max(0, Se(qe) * Math.pow(Math.sin(Ot), 0.75) - we * H * 0.03);
        return [ue((qe - 0.5) * F, Be(We(qe), He(qe), 1 - Math.cos(Ot)) + we * 0.03, Ze * Vs), [yt * 1.2, qe * F / 4], M.mul(j, we ? 0.5 : yt > 0.86 ? 0.55 : 1)];
      }, { flip: Ze > 0 != !!we });
      for (let we of [1, -1]) o.tube(ie, Array.from({ length: 17 }, (Ze, qe) => ue((qe / 16 - 0.5) * F, He(qe / 16) + 0.02, we * Se(qe / 16))), F * 6e-3 + 0.03, 5, M.mul(j, 0.5));
      for (let we of [0.2, 0.4, 0.6, 0.8]) o.box(ie, ue((we - 0.5) * F, W * 0.22, 0), [F * 0.03 + 0.08, 0.07, Se(we) * 1.9], M.mul(j, 0.8), [[fe, 0, -ae], [0, 1, 0], [ae, 0, fe]]);
      return { P: ue, tb: He, hb: Se };
    }
    function x(z, L, F, H) {
      let W = m(z, L, F, F * 0.27, F * 0.17, be(6966321), "boat", 0.6), j = W.P, ie = (We, He, we) => (o.tube("boat", [j(We, 0.4, 0), j(We + we * He, He, 0)], (Ze) => 0.17 - 0.08 * Ze, 7, c), j(We + we * He, He * 0.97, 0)), oe = ie(F * 0.06, F * 0.6, 0.1), fe = ie(-F * 0.27, F * 0.42, 0.06), ae = (We, He, we) => {
        let Ze = Math.cos(we), qe = Math.sin(we), yt = [Math.cos(L), 0, -Math.sin(L)], Ot = [We[0] + yt[0] * He * 0.42 * Ze, We[1] - He * 0.42 * qe, We[2] + yt[2] * He * 0.42 * Ze], Vs = [We[0] - yt[0] * He * 0.58 * Ze, We[1] + He * 0.58 * qe, We[2] - yt[2] * He * 0.58 * Ze];
        return o.tube("boat", [Ot, We, Vs], (qs) => 0.05 + 0.09 * Math.sin(Nr * ts(qs)), 6, c), [Ot, Vs];
      }, ue = ae(oe, F * 0.85, 0.72), Se = ae(fe, F * 0.55, 0.78);
      if (H) for (let [We, He] of [[ue, j(-F * 0.3, F * 0.13, F * 0.05)], [Se, j(-F * 0.53, F * 0.16, F * 0.03)]]) o.grid("dsail", 16, 12, (we, Ze) => {
        let qe = M.mix(M.mix(We[0], We[1], we), M.mix(We[0], He, we), Ze), yt = Math.sin(Nr * we) * Math.sin(Nr * ts(Ze * 0.85 + 0.1)) * F * 0.07;
        return [[qe[0] + Math.sin(L) * yt, qe[1], qe[2] + Math.cos(L) * yt], [we, 1 - Ze], [1, 1, 1], Math.sin(Nr * we) * Ze];
      });
      else for (let We of [ue, Se]) o.tube("dsail", Array.from({ length: 21 }, (He, we) => M.add(M.mix(We[0], We[1], 0.04 + we / 20 * 0.92), [0, -0.16, 0])), (He) => 0.1 + 0.09 * Math.sin(Nr * He) + 0.02 * Math.sin(He * 40), 7, [1, 1, 1]);
      for (let We of [oe, fe]) for (let He of [-1, 1]) for (let we of [-0.1, 0.02]) o.tube("boat", [We, j((We === oe ? F * 0.06 : -F * 0.27) + we * F, F * 0.1, He * F * 0.12)], 0.03, 3, h);
      o.box("boat", j(-F * 0.36, F * 0.115, 0), [F * 0.22, 0.14, F * 0.19], c, [[Math.cos(L), 0, -Math.sin(L)], [0, 1, 0], [Math.sin(L), 0, Math.cos(L)]]);
    }
    x([84, 0.1, -96], 0.5, 21, 0), x([62, 0.1, -205], 2.75, 25, 1), x([103, 0.1, -168], 1.2, 18, 0), x([22, 0.1, -430], 0.3, 24, 1), x([88, 0.1, -330], 0.8, 20, 0), x([-46, 0.1, -560], 2.9, 24, 1), x([106, 0.1, -470], 0.2, 19, 0);
    for (let z = 0; z < 17; z++) {
      let L = -45 - z * 17 - e() * 12, F = la(L) + 5 + e() * 8;
      m([F, wd(F, L) + 0.55, L], e() * 0.7 - 0.35, 7 + e() * 4, 1.7, 1.15, M.mul(be(8018490), 0.6 + e() * 0.6), "town");
    }
    for (let [z, L, F] of [[47, -44, 2.5], [58, -62, 2.7], [70, -140, 2.9]]) {
      let H = m([z, 0.12, L], F, 8.5, 1.45, 1, be(5914665));
      for (let W of [-2.6, -0.9, 0.9, 2.6]) {
        let j = H.P(W, 0.15, 0);
        o.lathe("boat", j, [[0.17, 0], [0.2, 0.2], [0.17, 0.45], [0.19, 0.6], [0.07, 0.68], [0.1, 0.78], [0.11, 0.88], [0, 1]], 8, W > 0 ? be(7030062) : be(13483935));
        let ie = W % 2 > 0 ? 1 : -1;
        o.tube("boat", [H.P(W + 0.3, 0.75, ie * 0.2), H.P(W - 0.5, -0.25, ie * 1.35)], 0.035, 4, c);
      }
    }
    {
      let L = la(-118) + 8;
      for (let F = 0; F < 13; F++) {
        let H = L - F * 2.6;
        for (let W of [-1, 1]) o.tube("town", [[H, -2, -118 + W * 1.3], [H + (e() - 0.5) * 0.2, 1.9 + e() * 0.4, -118 + W * 1.3]], 0.13, 6, c);
      }
      for (let F = 0; F < 110; F++) o.box("town", [L + 1 - F * 0.3, 1.42 + (e() - 0.5) * 0.04, -118], [0.26, 0.07, 3 + e() * 0.2], M.mul(be(8217927), 0.7 + e() * 0.5));
      for (let F = 0; F < 9; F++) {
        let H = L - e() * 26, W = -118 + (e() - 0.5) * 2;
        o.lathe("town", [H, 1.45, W], [[0.3, 0], [0.36, 0.3], [0.32, 0.75], [0.12, 0.9], [0, 0.92]], 8, M.mul(be(11111004), 0.7 + e() * 0.5));
      }
      for (let F = 0; F < 10; F++) {
        let H = L - e() * 28, W = -118 + (e() - 0.5) * 2.2;
        o.lathe("town", [H, 1.45, W], [[0.13, 0], [0.15, 0.5], [0.2, 0.85], [0.19, 1.25], [0.06, 1.38], [0.1, 1.48], [0.1, 1.6], [0, 1.7]], 7, [be(14208180), be(10111536), be(13214554), be(5913898)][e() * 4 | 0]);
      }
    }
    let g = new lo(), b = be(5202726), y = be(8028216), _ = 11, T = (z) => 1.7 * z * z, v = [T(1), _, 0];
    g.tube("palm", Array.from({ length: 9 }, (z, L) => {
      let F = L / 8;
      return [T(F), F * _, 0];
    }), (z) => 0.26 - 0.12 * z + 0.03 * Math.sin(z * 60), 7, be(7166790));
    for (let z = 0; z < 17; z++) {
      let L = z * 2.39996, F = Be(0.95, -0.35, z / 16), H = 4.3 + e() * 0.8, W = [Math.cos(L), 0, Math.sin(L)], j = [-Math.sin(L), 0, Math.cos(L)], ie = (ae) => [v[0] + W[0] * H * ae * Math.cos(F * 0.8), v[1] + Math.sin(F) * H * ae - 2.6 * ae * ae * (0.75 + 0.3 * Math.cos(F)), v[2] + W[2] * H * ae * Math.cos(F * 0.8)], oe = g.bucket("palm"), fe = 20;
      for (let ae = 1; ae < fe; ae++) for (let ue of [-1, 1]) {
        let Se = ae / fe, We = ie(Se), He = ie(Se + 0.028), we = 1.05 * Math.sin(Nr * ts(0.12 + Se * 0.86)), Ze = M.add(M.add(He, j, ue * we), [W[0] * we * 0.35, -we * 0.62, W[2] * we * 0.35]), qe = M.norm([j[0] * ue * 0.5, 0.8, j[2] * ue * 0.5]), yt = M.mul(M.mix(b, y, e()), 0.75 + e() * 0.5), Ot = [g.vert(oe, We, qe, [0, 0], yt, Se), g.vert(oe, He, qe, [0, 1], yt, Se), g.vert(oe, Ze, qe, [1, 0.5], M.mul(yt, 1.25), Se + 0.4)];
        oe.i.push(...Ot);
      }
      g.tube("palm", Array.from({ length: 6 }, (ae, ue) => ie(ue / 5)), 0.035, 3, y, { w: (ae) => ae });
    }
    for (let z = 0; z < 6; z++) {
      let L = z * 1.05;
      g.lathe("palm", [v[0] + Math.cos(L) * 0.28, v[1] - 0.45, Math.sin(L) * 0.28], [[0, -0.17], [0.13, -0.09], [0.15, 0.03], [0, 0.17]], 6, be(6973996));
    }
    let S = g.geo("palm"), O = [];
    for (let z = 0; O.length < 560 * 4 && z < 6e3; z++) {
      let L = -30 - Math.pow(e(), 1.35) * 1900, F = 15 + Math.pow(e(), 1.5) * 230, H = la(L) + F;
      f.some((W) => Math.hypot(W[0] - H, W[1] - L) < W[2] * 0.55 + 1) || O.push(H, wd(H, L) - 0.2, L, e() * 6.283 + (0.72 + e() * 0.55) * 10 * 0 + Math.floor((0.7 + e() * 0.6) * 100) * 10);
    }
    let Y = new InstancedBufferGeometry();
    for (let z of ["position", "normal", "color", "flap", "uv"]) Y.setAttribute(z, S.getAttribute(z));
    return Y.setIndex(S.getIndex()), Y.setAttribute("inst", new InstancedBufferAttribute(new Float32Array(O), 4)), Y.instanceCount = O.length / 4, { M: o, palms: Y };
  }
  var MN = 6, Z3 = [3, 4.5, 0.4], Iu = Math.PI / 180, Md = (o, e, t) => o < e ? e : o > t ? t : o, Uu = 2.45, wN = [[-1.2, "w", 49, 101, 67], [0, "w", 45, 94, 63], [0.45, "w", 39.5, 75, 59], [0.85, "w", 29, 41, 51.5], [1.18, "w", 20, 17.5, 46.5], [1.5, "h", 13.4, 5.4, 40.5], [1.75, "h", 9.6, 2.9, 32.5], [2.05, "h", 5.9, 2.9, 22], [2.32, "s", Uu, 6.6, -13.2], [2.5, "s", Uu, 8.15, -7.2], [2.64, "s", Uu, 8.15, -2.2], [2.76, "s", Uu, 7.35, 2.2], [2.88, "s", Uu - 0.1, 6.45, 6.2], [3.12, "s", Uu - 0.1, 6.5, 14.8], [3.42, "w", -8.6, 14.5, -28], [3.78, "w", -5, 22.5, -46], [4.14, "w", 1.5, 26, -65], [4.52, "w", 9.5, 22.5, -85.5], [5, "w", 19, 13.5, -111], [5.5, "h", 26.5, 7.2, -135], [6, "h", 30.5, 5.2, -149], [7, "h", 33, 4.6, -157], [8.4, "h", 34, 4.6, -160]], K3 = [[-1.2, -38], [0, -37], [0.6, -34], [1.1, -27], [1.6, -21], [2.2, -19.4], [2.8, -19.4], [3.1, -14], [3.6, 1], [4.2, 18], [4.8, 30], [5.4, 36], [6, 38], [8.4, 38.5]], J3 = [[-1.2, -54], [0, -55], [0.45, -56], [0.85, -46], [1.25, -25], [1.6, -7], [2, 2], [2.35, 4], [2.75, 2], [3.05, 9], [3.45, 20], [3.9, 20], [4.35, 8], [4.8, -5], [5.3, -1], [6, 5.5], [8.4, 6]], Q3 = [[-1.2, 10], [0, 12], [0.6, 5], [1.1, -9], [1.6, -6], [2.1, 5], [2.5, 3], [2.8, 0], [3.1, 0], [4.5, 0], [4.9, 9], [5.4, 5], [6, 0], [8.4, 0]], eF = [[-1.2, 55], [0, 55], [0.3, 57], [1, 70], [1.5, 75], [2.9, 75], [3.6, 72], [4.5, 66], [5.3, 54], [6, 47], [8.4, 46]], AN = [[1.16, -30, 1700, 0.7], [2.33, -31, 1150, 0.85], [3.6, 9, 1250, 0.95], [5.2, 25, 1600, 0.75]];
  function Sd(o) {
    let e = o.length, t = [], s = [];
    for (let i = 0; i < e - 1; i++) t.push((o[i + 1][1] - o[i][1]) / (o[i + 1][0] - o[i][0]));
    s[0] = t[0], s[e - 1] = t[e - 2];
    for (let i = 1; i < e - 1; i++) {
      let n = o[i][0] - o[i - 1][0], r = o[i + 1][0] - o[i][0];
      s[i] = t[i - 1] * t[i] <= 0 ? 0 : 3 * (n + r) / ((2 * r + n) / t[i - 1] + (r + 2 * n) / t[i]);
    }
    return (i) => {
      let n = 0;
      for (; n < e - 2 && i > o[n + 1][0]; ) n++;
      let r = o[n + 1][0] - o[n][0], a = Md((i - o[n][0]) / r, 0, 1), l = a * a, u = l * a;
      return o[n][1] * (2 * u - 3 * l + 1) + s[n] * r * (u - 2 * l + a) + o[n + 1][1] * (3 * l - 2 * u) + s[n + 1] * r * (u - l);
    };
  }
  function SN(o) {
    let [e, t, s] = Z3, i = t - e, n = Md(o - e, 0, i), r = 1 / (i - s), a = (l) => r * (l / 2 - s / (2 * Math.PI) * Math.sin(Math.PI * l / s));
    return 2 * Math.PI * (n < s ? a(n) : n > i - s ? 1 - a(i - n) : r * (s / 2 + n - s));
  }
  function CN(o, e) {
    let t = wN.map((L) => {
      let F = L[0];
      return L[1] === "s" ? new Vector3(...o.ship([L[2], L[3], L[4]], F)) : new Vector3(L[2], L[3] + (L[1] === "h" ? o.sea(L[2], L[4], F) : 0), L[4]);
    }), s = 120, i = new CatmullRomCurve3(t, false, "centripetal");
    i.arcLengthDivisions = s * (t.length - 1);
    let n = i.getLengths(), r = n[n.length - 1], a = Sd(wN.map((L, F) => [L[0], n[F * s]])), l = -1.2, u = 8.4, c = 120, h = Math.round((u - l) * c) + 1, d = [], p = new Vector3(), f = Sd(K3), m = Sd(J3), x = Sd(Q3), g = Sd(eF);
    for (let L = 0; L < h; L++) {
      let F = l + L / c;
      i.getPointAt(Md(a(F) / r, 0, 1), p), d.push([p.x, p.y, p.z, f(F), m(F), x(F), g(F)]);
    }
    let b = [0.055, 0.055, 0.055, 0.11, 0.09, 0.12, 0.1], y = d.map(() => []);
    b.forEach((L, F) => {
      let H = Math.ceil(L * 3 * c), W = [], j = 0;
      for (let ie = -H; ie <= H; ie++) {
        let oe = Math.exp(-0.5 * Math.pow(ie / c / L, 2));
        W.push(oe), j += oe;
      }
      for (let ie = 0; ie < h; ie++) {
        let oe = 0;
        for (let fe = -H; fe <= H; fe++) oe += d[Md(ie + fe, 0, h - 1)][F] * W[fe + H];
        y[ie][F] = oe / j;
      }
    });
    let _ = new Quaternion(), T = new Quaternion(), v = new Quaternion(), S = new Quaternion(), O = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), z = new Vector3(0, 0, 1);
    return function(L) {
      let F = Md((L - l) * c, 0, h - 1.001), H = Math.floor(F), W = F - H, j = y[H], ie = y[H + 1], oe = (fe) => j[fe] + (ie[fe] - j[fe]) * W;
      return T.setFromAxisAngle(Y, -oe(3) * Iu), v.setFromAxisAngle(O, oe(4) * Iu), S.setFromAxisAngle(z, e ? 0 : -(oe(5) * Iu + SN(L))), _.copy(T).multiply(v).multiply(S), { pos: [oe(0), oe(1), oe(2)], quat: _, fov: e ? 55 + (oe(6) - 55) * 0.4 : oe(6), yaw: oe(3) * Iu, pitch: oe(4) * Iu, roll: e ? 0 : oe(5) * Iu + SN(L) };
    };
  }
  var _i = Math.PI, tF = 9.81, sF = ctx.base, iF = {}, nF = (o, e) => iF[o] || sF + (e || "") + o, y0 = matchMedia("(prefers-reduced-motion:reduce)").matches, ST = { storm: { K: 1.2, rot: 0.45, sky: "sky-storm.webp", key: M.norm([-0.78, 0.34, 0.62]), keyC: [0.92, 0.97, 0.9], keyI: 1.55, env: 2.1, exp: 1.45, waves: [[138, 3.3, 112, 0.8], [80, 2.3, 140, 0.85], [50, 1.5, 88, 0.9], [31, 0.92, 126, 0.95], [20.5, 0.52, 158, 0.95], [13.6, 0.29, 100, 0.9], [8.9, 0.16, 74, 0.9], [5.7, 0.09, 132, 0.9]], wind: 122, speed: 3.4, yaw: 3.48, chop: 1, foam: 1, rain: 1, fog: 62e-5, sss: [0.01, 0.05, 0.05], deep: [45e-4, 0.014, 0.0175], roll: [0.115, 6.3], flap: 0.1, cam: [[[-14, 6.4, 72], [1, 12, 0], 35], [[-3, 5.6, 64], [0.6, 11.6, 0], 35]] }, dusk: { K: 3.6, rot: 0, sky: "sky-dusk.webp", key: M.norm([-0.4, 0.088, -0.915]), keyC: [1, 0.56, 0.24], keyI: 5.4, env: 1.25, exp: 0.92, waves: [[46, 0.17, 62, 0.5], [29, 0.125, 96, 0.5], [18.5, 0.085, 40, 0.55], [12.2, 0.06, 118, 0.55], [8.1, 0.041, 76, 0.55], [5.4, 0.028, 22, 0.55], [3.6, 0.019, 104, 0.55], [2.4, 0.012, 60, 0.55]], wind: 70, speed: 1.9, yaw: 0.84, chop: 0.165, foam: 0, rain: 0, fog: 105e-6, sss: [0.03, 0.038, 0.026], deep: [6e-3, 0.015, 0.018], roll: [0.012, 7.5], flap: 0.035, cam: [[[-3, 5.6, 76], [-3.5, 12.8, -8], 34], [[5, 6.6, 68], [-0.5, 12.6, -10], 34]] } }, rF = [[0.95, 0.3, 2300, 8, 0.45], [2.78, -0.34, 1150, 3, 1], [4.75, 0.13, 2100, 34, 0.5], [6.78, -0.21, 900, 21, 1.1]], NN = (o) => o < 0 ? 0 : Math.exp(-o / 0.085) + (o > 0.13 ? 0.75 * Math.exp(-(o - 0.13) / 0.11) : 0) + 0.1 * Math.exp(-o / 0.5);
  async function oF(o, e) {
    e = e || {};
    let t = new WebGPURenderer({ canvas: o, antialias: true, forceWebGL: !!e.webgl, powerPreference: "high-performance", alpha: false });
    await t.init();
    let s = !!t.backend.isWebGPUBackend, i = !!e.lite;
    t.shadowMap.enabled = true, t.shadowMap.type = PCFShadowMap, t.toneMapping = ACESFilmicToneMapping;
    let n = false, r = () => {
      n = true, e.onlost && e.onlost();
    };
    if (t.onDeviceLost !== void 0) {
      let C = t.onDeviceLost;
      t.onDeviceLost = (k) => {
        try {
          C.call(t, k);
        } catch {
        }
        r();
      };
    }
    o.addEventListener("webglcontextlost", (C) => {
      C.preventDefault(), r();
    });
    let a = new TextureLoader(), l = (C, k, P, se = true) => a.loadAsync(nF(C, k)).then((Z) => (Z.wrapS = Z.wrapT = se ? RepeatWrapping : ClampToEdgeWrapping, se || (Z.wrapS = RepeatWrapping), Z.colorSpace = P ? SRGBColorSpace : NoColorSpace, Z.anisotropy = i ? 2 : 8, Z.generateMipmaps = true, Z.minFilter = LinearMipmapLinearFilter, Z)), u = "../../../cine/tex/", c = e.kinds || ["storm", "dusk"], [h, d, p, f, m, x, ...g] = await Promise.all([l("ripple.webp"), l("foam.webp"), l("wood-c.webp", u, 1), l("wood-n.webp", u), l("cloth-c.webp", u, 1), l("cloth-n.webp", u), ...c.map((C) => l(ST[C].sky, "", 0, false))]), b = {};
    c.forEach((C, k) => b[C] = g[k]);
    let y = { t: t_uniform(0), key: t_uniform(new Vector3()), keyC: t_uniform(new Vector3()), fl: t_uniform(0), fd: t_uniform(new Vector3(0, 1, 0)), flC: t_uniform(new Vector3(0.72, 0.85, 1.12)), off: t_uniform(new Vector2()), wd: t_uniform(new Vector2()), chop: t_uniform(1), foam: t_uniform(1), rain: t_uniform(1), crest: t_uniform(4), fog: t_uniform(6e-4), sss: t_uniform(new Vector3()), deep: t_uniform(new Vector3()), hul: t_uniform(new Vector4()), fwd: t_uniform(new Vector2(0, -1)), foot: t_uniform(new Vector2()), K: t_uniform(1), dusk: t_uniform(0), mir: t_uniform(0), wet: t_uniform(0), flap: t_uniform(0.1), mvp: t_uniform(new Matrix4()), env: t_uniform(1), drift: t_uniform(0), coast: t_uniform(0), px: t_uniform(6e-4), arc: t_uniform(1.02), r0: t_uniform(2.2) }, _ = t_uniformArray(Array.from({ length: 8 }, () => new Vector4()), "vec4"), T = t_uniformArray(Array.from({ length: 8 }, () => new Vector4()), "vec4"), v = t_texture(g[0]), S = (C) => t_clamp(C, 0, 1), O = t_Fn(([C, k]) => {
      let P = t_atan(C.z, C.x).div(2 * _i).add(0.5).add(y.drift), se = t_pow(t_asin(t_clamp(C.y, 15e-4, 1)).div(_i / 2), 0.625), Z = v.sample(t_vec2(P, se)).level(k).rgb;
      return Z.mul(Z).mul(y.K);
    }), Y = t_Fn(([C, k]) => {
      let P = t_max(t_dot(C, t_normalize(y.fd.add(t_vec3(0, 0.1, 0)))), 0), se = k.r.add(k.g).mul(4.2);
      return y.flC.mul(y.fl).mul(t_pow(P, 22).mul(1.15).add(t_pow(P, 5).mul(0.13)).add(0.012)).mul(se.add(0.12));
    }), z = t_Fn(([C, k]) => {
      let P = O(C, k).toVar();
      return P.add(Y(C, P));
    }), L = t_Fn(([C]) => {
      let k = t_normalize(t_vec3(C.x, 0.012, C.z));
      return z(k, 6).mul(t_mix(1, 0.86, y.dusk));
    }), F = t_Fn(([C]) => t_float(1).sub(t_exp(t_pow(C.mul(y.fog), 1.25).negate()))), H = new Scene(), W = new PerspectiveCamera(33, 16 / 9, 0.5, 26e3), j = new PerspectiveCamera(33, 16 / 9, 0.5, 26e3), ie = 1;
    j.layers.set(ie);
    let oe = t_positionWorld.sub(t_cameraPosition);
    H.fogNode = t_fog(L(t_normalize(oe)), F(t_length(oe)));
    let fe = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
    fe.colorNode = t_Fn(() => {
      let C = t_normalize(t_positionWorld.sub(t_cameraPosition)).toVar(), k = C.xz.div(t_max(C.y, 0.05)).mul(0.16), P = h.isTexture ? t_texture(h, k.add(t_vec2(y.t.mul(22e-4), y.t.mul(11e-4)))).b : t_float(0.5), se = t_texture(h, k.mul(2.7).add(t_vec2(y.t.mul(4e-3), 0))).b, Z = t_smoothstep(0.07, 0.3, C.y), he = t_vec3(P.sub(0.5), se.sub(0.5).mul(0.6), P.sub(se)).mul(0.03).mul(Z), ee = z(t_normalize(C.add(he)), 0).toVar();
      ee.mulAssign(t_mix(t_float(1), P.mul(0.62).add(se.mul(0.5)).add(0.44), Z.mul(t_mix(0.2, 0.12, y.dusk))));
      let ge = t_atan(C.z, C.x), pe = t_texture(d, t_vec2(C.y.mul(0.1), ge.mul(1.1).add(C.y.mul(0.16)))).b.mul(0.6).add(t_texture(d, t_vec2(C.y.mul(0.06).add(0.3), ge.mul(2.3).add(C.y.mul(0.3)))).b.mul(0.4));
      ee.mulAssign(t_float(1).sub(y.rain.mul(0.2).mul(t_smoothstep(0.36, 0.74, pe)).mul(t_exp(C.y.mul(-6)))));
      let Te = t_max(t_dot(C, y.key), 0);
      return ee.addAssign(y.dusk.mul(y.keyC).mul(t_smoothstep(0.99988, 0.99995, Te).mul(26).add(t_pow(Te, 900).mul(2.6)).add(t_pow(Te, 60).mul(0.2)))), t_mix(ee, L(C), t_smoothstep(0.012, -2e-3, C.y));
    })();
    let ae = new Mesh(new SphereGeometry(2e4, 48, 32), fe);
    ae.frustumCulled = false, ae.renderOrder = -10, H.add(ae);
    let ue = new DirectionalLight(16777215, 1), Se = new HemisphereLight(16777215, 2240566, 0), We = [];
    ue.castShadow = true, ue.shadow.mapSize.set(i ? 1024 : 2048, i ? 1024 : 2048), Object.assign(ue.shadow.camera, { left: -30, right: 30, top: 42, bottom: -14, near: 10, far: 260 }), ue.shadow.bias = -6e-4, ue.shadow.normalBias = 0.05, ue.shadow.radius = 2.2, ue.layers.enable(ie), Se.layers.enable(ie), H.add(ue, ue.target, Se);
    function He(C, k) {
      let P = new Float32Array((C + 1) * (k + 1) * 3), se = new Uint32Array(C * k * 6), Z = 0;
      for (let ee = 0; ee <= k; ee++) for (let ge = 0; ge <= C; ge++) P[Z++] = ge / C * 2 - 1, P[Z++] = ee / k, P[Z++] = 0;
      Z = 0;
      for (let ee = 0; ee < k; ee++) for (let ge = 0; ge < C; ge++) {
        let pe = ge + ee * (C + 1), Te = pe + C + 1;
        se[Z++] = pe, se[Z++] = pe + 1, se[Z++] = Te, se[Z++] = pe + 1, se[Z++] = Te + 1, se[Z++] = Te;
      }
      let he = new BufferGeometry();
      return he.setAttribute("position", new BufferAttribute(P, 3)), he.setIndex(new BufferAttribute(se, 1)), he;
    }
    let we = new MeshBasicNodeMaterial({ side: DoubleSide, fog: true }), Ze = t_Fn(() => {
      let C = t_exp(t_positionGeometry.y.mul(6.6)).sub(1).div(Math.exp(6.6) - 1).mul(15e3).add(y.r0), k = t_positionGeometry.x.mul(y.arc), P = y.fwd, se = P.mul(t_cos(k)).add(t_vec2(P.y.negate(), P.x).mul(t_sin(k)));
      return y.foot.add(se.mul(C));
    })(), qe = t_varying(Ze, "vSeaP");
    we.positionNode = t_Fn(() => {
      let C = Ze.toVar(), k = t_vec3(C.x, 0, C.y).toVar(), P = t_length(C.sub(y.foot));
      for (let se = 0; se < 8; se++) {
        let Z = _.element(se), he = T.element(se), ee = t_smoothstep(260, 70, P.mul(Z.z)), ge = Z.z.mul(t_dot(Z.xy, C)).sub(he.x), pe = t_cos(ge).mul(he.y).mul(Z.w).mul(ee);
        k.addAssign(t_vec3(Z.x.mul(pe), t_sin(ge).mul(Z.w).mul(ee), Z.y.mul(pe)));
      }
      return k;
    })();
    let yt = new RenderTarget(16, 9, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, samples: 0 }), Ot = t_texture(yt.texture), Vs = (C, k) => {
      let P = k.mul(k), se = C.mul(C).mul(P.sub(1)).add(1);
      return P.div(se.mul(se).mul(_i));
    };
    we.colorNode = t_Fn(() => {
      let C = t_positionWorld, k = C.sub(t_cameraPosition).toVar(), P = t_length(k).toVar(), se = k.div(P).toVar(), Z = qe.toVar(), he = t_max(t_length(t_fwidth(Z)).mul(0.7), 5e-4).toVar(), ee = t_vec3(0, 1, 0).toVar(), ge = t_float(0).toVar(), pe = t_float(0).toVar(), Te = t_float(0).toVar();
      for (let Dd = 0; Dd < 8; Dd++) {
        let qi = _.element(Dd), qT = T.element(Dd), QN = t_smoothstep(2.6, 0.9, qi.z.mul(he)), N0 = qi.z.mul(t_dot(qi.xy, Z)).sub(qT.x), R0 = qi.z.mul(qi.w).mul(QN).toVar(), eR = t_sin(N0), Id = qT.y.mul(R0).mul(eR).toVar();
        ee.subAssign(t_vec3(qi.x.mul(R0).mul(t_cos(N0)), Id, qi.y.mul(R0).mul(t_cos(N0)))), ge.addAssign(qi.x.mul(qi.x).mul(Id)), pe.addAssign(qi.y.mul(qi.y).mul(Id)), Te.addAssign(qi.x.mul(qi.y).mul(Id));
      }
      let Me = t_float(1).sub(ge).mul(t_float(1).sub(pe)).sub(Te.mul(Te)).toVar(), Fe = Z.add(y.off), Ve = y.wd, Ee = t_vec2(t_dot(Fe, Ve), t_dot(Fe, t_vec2(Ve.y.negate(), Ve.x))).toVar(), Qe = y.t, it = t_texture(h, Ee.mul(0.0125).add(t_vec2(Qe.mul(-0.016), 0))), et = t_texture(h, Ee.mul(0.047).add(t_vec2(Qe.mul(-0.04), Qe.mul(6e-3)))), $t = t_texture(h, t_vec2(Ee.x.mul(0.8).sub(Ee.y.mul(0.6)), Ee.x.mul(0.6).add(Ee.y.mul(0.8))).mul(0.128).add(t_vec2(Qe.mul(-0.075), Qe.mul(0.021)))), Ys = t_texture(h, t_vec2(Ee.x.mul(0.6).add(Ee.y.mul(0.8)), Ee.x.mul(-0.8).add(Ee.y.mul(0.6))).mul(0.41).add(t_vec2(Qe.mul(-0.13), Qe.mul(-0.05)))), Bs = t_texture(h, Ee.mul(31e-4).add(t_vec2(Qe.mul(-0.01), 0.3))).b.toVar(), Ye = y.chop.mul(Bs.mul(1.15).add(0.42)).toVar(), ot = t_smoothstep(26, 5, he), Fs = t_smoothstep(7, 1, he), Bt = t_smoothstep(0.6, 0.05, he), Ps = it.xy.sub(0.5).mul(0.5).mul(ot).add(et.xy.sub(0.5).mul(t_mix(0.72, 0.46, y.dusk)).mul(Fs)).add($t.xy.sub(0.5).mul(0.62).mul(Fs)).add(Ys.xy.sub(0.5).mul(0.42).mul(Bt)).toVar(), Ie = Ve.mul(Ps.x).add(t_vec2(Ve.y.negate(), Ve.x).mul(Ps.y));
      ee.subAssign(t_vec3(Ie.x.mul(Ye), 0, Ie.y.mul(Ye))), ee.y.assign(t_max(ee.y, 0.12));
      let Le = t_normalize(ee).toVar(), $e = t_dot(Le, se.negate());
      Le.assign(t_normalize(Le.sub(se.mul(t_max(t_float(0.035).sub($e), 0)))));
      let Rt = t_max(t_dot(Le, se.negate()), 0.035).toVar(), Lt = t_reflect(se, Le).toVar();
      Lt.assign(t_normalize(t_vec3(Lt.x, t_abs(Lt.y).add(0.015), Lt.z)));
      let Vt = t_clamp(t_float(0.075).add(y.chop.mul(0.1)).add(t_smoothstep(0.15, 6, he).mul(t_mix(0.17, 0.13, y.dusk))), 0.05, 0.4).toVar(), Ti = t_float(0.02).add(t_pow(t_float(1).sub(Rt), 5).mul(0.98).mul(t_float(1).sub(Vt.mul(0.65)))).toVar(), js = z(t_normalize(Lt.add(t_vec3(0, Vt.mul(0.25), 0))), Vt.mul(9).add(1)).toVar(), er = y.mvp.mul(t_vec4(C.x, t_mix(t_float(0), C.y, 0.35), C.z, 1)).toVar(), Hi = t_vec2(er.x.div(er.w).mul(0.5).add(0.5), er.y.div(er.w).mul(-0.5).add(0.5)).toVar(), Er = t_float(10).div(P.add(14));
      Hi.addAssign(t_vec2(Le.x, Le.z.mul(-1)).mul(Er).mul(t_mix(0.55, 0.6, y.dusk)));
      let pa = t_smoothstep(0, 0.03, Hi.x).mul(t_smoothstep(1, 0.97, Hi.x)).mul(t_smoothstep(0, 0.02, Hi.y)).mul(t_smoothstep(1, 0.98, Hi.y)), gl = Ot.sample(t_clamp(Hi, 1e-3, 0.999)).level(Vt.mul(7)).toVar(), Vu = S(gl.a).mul(pa).mul(t_mix(t_smoothstep(75, 25, t_length(C.xz.sub(y.hul.xy))).mul(0.1), 1, y.dusk)).toVar();
      js.assign(t_mix(js, gl.rgb.div(t_max(gl.a, 1e-3)), Vu));
      let fa = S(C.y.div(t_max(y.crest, 0.4)).mul(0.6).add(0.3)).toVar(), ku = y.key, Fd = y.keyC, zu = y.fd, S0 = y.flC.mul(y.fl), LT = t_pow(fa, 2.2).mul(t_float(1).sub(Rt).mul(0.65).add(0.35)), OT = t_normalize(se.xz), UN = t_pow(S(t_dot(OT, t_normalize(ku.xz)).mul(0.5).add(0.5)), 3), LN = t_pow(S(t_dot(OT, t_normalize(zu.xz)).mul(0.5).add(0.5)), 2), ON = y.deep.mul(fa.mul(0.7).add(0.75)).add(y.sss.mul(LT).mul(UN.mul(1.6).add(0.35)).mul(Fd.g.mul(1.1))).add(S0.mul(t_vec3(15e-4, 8e-3, 0.011).add(t_vec3(8e-3, 0.056, 0.066).mul(LT).mul(LN.mul(1.5).add(0.25))))).toVar(), xl = t_mix(ON, js, Ti).toVar(), VT = t_normalize(ku.sub(se)), VN = t_min(Vs(S(t_dot(Le, VT)), Vt.mul(t_mix(1.15, 0.92, y.dusk))), 60).mul(t_pow(t_float(1).sub(S(t_dot(ku, VT))), 5).mul(0.97).add(0.03));
      xl.addAssign(Fd.mul(VN).mul(t_mix(0.055, 0.3, y.dusk)).mul(S(t_dot(Le, ku).mul(4).add(0.25))).mul(Vu.oneMinus()));
      let kT = t_normalize(zu.sub(se)), kN = t_min(Vs(S(t_dot(Le, kT)), Vt.add(0.06)), 16).mul(t_pow(t_float(1).sub(S(t_dot(zu, kT))), 5).mul(0.97).add(0.03));
      xl.addAssign(S0.mul(kN).mul(0.62).mul(S(t_dot(Le, zu).mul(2).add(0.1))).mul(Vu.oneMinus()));
      let zT = t_texture(d, Ee.mul(0.083).add(t_vec2(Qe.mul(-0.01), 0))), GT = t_texture(d, t_vec2(Ee.x.mul(0.6).sub(Ee.y.mul(0.8)), Ee.x.mul(0.8).add(Ee.y.mul(0.6))).mul(0.237)), zN = zT.r.mul(0.62).add(GT.r.mul(0.38)).toVar(), GN = t_texture(d, t_vec2(Ee.x.mul(62e-4).sub(Qe.mul(3e-3)), Ee.y.mul(0.022))).b.mul(t_texture(d, t_vec2(Ee.x.mul(0.016), Ee.y.mul(0.061))).b).toVar(), WN = t_smoothstep(0.9, 0.3, Me), co = WN.mul(1.55).mul(t_smoothstep(0.4, 0.82, fa.add(Bs.mul(0.25)))).toVar();
      co.addAssign(t_smoothstep(0.44, 0.97, fa).mul(0.55).add(0.4).mul(t_smoothstep(0.2, 0.46, GN))), co.mulAssign(y.foam);
      let Pd = C.xz.sub(y.hul.xy), ma = t_vec2(Pd.x.mul(y.hul.z).sub(Pd.y.mul(y.hul.w)), Pd.x.mul(y.hul.w).add(Pd.y.mul(y.hul.z))).toVar(), $N = t_clamp(ma.x.add(0.6).div(17.6), -1, 1), HN = t_pow(t_max(t_float(1).sub(t_pow(t_abs($N), 3)), 0), 0.55).mul(5), M0 = t_abs(ma.y).sub(HN).toVar(), A0 = zT.g, WT = t_smoothstep(21, 17, t_abs(ma.x)), qN = t_mix(1, 0.5, y.dusk), XN = t_exp(t_max(M0, 0).mul(t_float(0.62).sub(A0.mul(0.22))).negate()).mul(WT).mul(A0.mul(0.6).add(0.75)), C0 = t_float(18).sub(ma.x), YN = t_exp(t_abs(M0.sub(C0.mul(0.34)).add(1.2)).mul(-0.55)).mul(t_smoothstep(-1, 3, C0)).mul(t_exp(t_max(C0.sub(3), 0).mul(-0.052))), $T = t_max(ma.x.negate().sub(17), 0), jN = t_exp(t_pow(t_abs(ma.y).div($T.mul(0.1).add(3.9)), 2).negate()).mul(t_exp($T.mul(-0.016))).mul(t_smoothstep(16.5, 21, ma.x.negate())).mul(A0.mul(0.7).add(0.5));
      co.addAssign(XN.mul(1).add(YN.mul(0.95)).add(jN.mul(0.92)).mul(qN)), co.addAssign(y.coast.mul(0));
      let ZN = t_smoothstep(t_float(0.98).sub(co.mul(0.92)), t_float(1.5).sub(co.mul(0.56)), zN.add(0.34)), HT = S(t_mix(ZN, S(co.mul(0.4)), t_smoothstep(0.6, 4.5, he)).mul(S(co.mul(2.2)))).toVar(), KN = t_float(0.62).add(GT.g.mul(0.36)).add(Ys.x.sub(0.5).mul(0.3)), JN = z(t_normalize(t_vec3(Le.x, 1, Le.z)), 6).mul(0.74).mul(Le.y.mul(0.45).add(0.55)).add(t_mix(t_vec3(Fd.g), Fd, y.dusk).mul(0.17).mul(S(t_dot(Le, ku).mul(1.4).add(0.18)).mul(0.9).add(0.1))).add(S0.mul(S(t_dot(Le, zu).mul(0.95).add(0.05)).mul(0.56).add(0.035)));
      return xl.assign(t_mix(xl, JN.mul(KN), HT.mul(0.94))), xl.mulAssign(t_float(1).sub(t_exp(t_max(M0, 0).mul(-0.55)).mul(WT).mul(0.42).mul(HT.oneMinus()))), t_max(xl, 0);
    })();
    let qs = new Mesh(He(i ? 300 : 460, i ? 230 : 360), we);
    qs.frustumCulled = false, H.add(qs);
    let Rr = (C) => t_bool(y.mir.lessThan(0.5)).or(t_positionWorld.y.greaterThan(-0.02)), Ui = t_Fn(() => {
      let C = t_texture(h, t_positionWorld.xz.add(t_positionWorld.y).mul(0.11)).b, k = S(t_normalWorld.y);
      return S(y.wet.mul(C.mul(0.7).add(0.55)).add(t_smoothstep(1.4, -0.2, t_positionLocal.y).mul(0.6)).add(k.mul(y.wet).mul(0.2)));
    });
    function Je(C) {
      let k = new MeshStandardNodeMaterial(Object.assign({ side: DoubleSide, envMapIntensity: 1 }, C || {}));
      return k.maskNode = Rr(), k;
    }
    let Rs = t_attribute("color", "vec3"), Li = t_attribute("flap", "float"), vs = Je();
    {
      let C = t_texture(p, t_uv()).rgb, k = C.g, P = Ui();
      vs.colorNode = C.mul(Rs).mul(2.9).mul(t_mix(1, 0.6, P)), vs.normalNode = t_normalMap(t_texture(f, t_uv()), t_vec2(1.15)), vs.roughnessNode = t_clamp(t_mix(t_float(0.86).sub(k.mul(0.25)), t_float(0.36).add(k.oneMinus().mul(0.2)), P), 0.2, 1);
    }
    let ua = Je();
    {
      let C = t_texture(p, t_uv()).rgb, k = Ui();
      ua.colorNode = C.mul(Rs).mul(2.2).mul(t_mix(1, 0.48, k)), ua.normalNode = t_normalMap(t_texture(f, t_uv()), t_vec2(0.8)), ua.roughnessNode = t_mix(0.82, 0.2, k);
    }
    let hl = Je({ roughness: 0.48, metalness: 0.35 });
    hl.colorNode = Rs.mul(1.15), hl.roughnessNode = t_mix(0.55, 0.22, y.wet);
    let dl = Je({ metalness: 0.72 });
    dl.colorNode = Rs.mul(1.05), dl.roughnessNode = t_float(0.38).add(t_texture(h, t_uv()).b.sub(0.5).mul(0.3));
    let ps = Je({ roughness: 0.95 });
    ps.colorNode = Rs.mul(t_mix(1.1, 0.55, y.wet));
    let N = Je({ roughness: 0.12 });
    N.colorNode = t_vec3(0.02, 0.015, 0.01), N.emissiveNode = Rs.mul(t_mix(1.25, 1.15, y.dusk)).mul(t_sin(y.t.mul(9).add(t_positionLocal.y.mul(7)).add(t_positionLocal.z.mul(3))).mul(0.06).add(t_sin(y.t.mul(23)).mul(0.03)).add(1));
    let D = Je({ roughness: 0.9 });
    D.colorNode = Rs.mul(t_mix(1.15, 0.75, y.wet)), D.roughnessNode = t_mix(0.9, 0.5, y.wet), D.positionNode = t_positionLocal.add(t_vec3(t_sin(y.t.mul(2.1).add(t_positionLocal.x.mul(1.7))), 0, t_cos(y.t.mul(1.7).add(t_positionLocal.x.mul(2.3)))).mul(Li.mul(Li)).mul(0.055));
    function B(C) {
      let k = document.createElement("canvas");
      k.width = k.height = 1024;
      let P = k.getContext("2d"), se = m.image, Z = aa(C ? 5 : 9);
      for (let ee = 0; ee < 2; ee++) for (let ge = 0; ge < 2; ge++) P.save(), P.translate(ge * 512 + 256, ee * 512 + 256), P.scale(ge ? -1 : 1, ee ? -1 : 1), P.drawImage(se, -256, -256, 512, 512), P.restore();
      P.globalAlpha = 0.42, P.fillStyle = "#d9cfb8", P.fillRect(0, 0, 1024, 1024), P.globalAlpha = 1;
      for (let ee = 0; ee < 26; ee++) {
        let ge = P.createLinearGradient(0, 0, 0, 1024), pe = ee / 26 * 1024 + Z() * 20;
        ge.addColorStop(0, "rgba(70,52,32," + (0.05 + Z() * 0.12) + ")"), ge.addColorStop(0.4 + Z() * 0.4, "rgba(70,52,32,0)"), P.fillStyle = ge, P.fillRect(pe, 0, 14 + Z() * 46, 1024);
      }
      if (C) {
        let ee = [512, 500], ge = (pe, Te, Me, Fe) => {
          P.fillStyle = Fe;
          for (let Ve = 0; Ve < 4; Ve++) P.save(), P.translate(ee[0], ee[1]), P.rotate(Ve * _i / 2), P.beginPath(), P.moveTo(-Te, 0), P.lineTo(-Te, -pe * 0.62), P.quadraticCurveTo(-Te * 1.05, -pe * 0.8, -Me, -pe), P.lineTo(Me, -pe), P.quadraticCurveTo(Te * 1.05, -pe * 0.8, Te, -pe * 0.62), P.lineTo(Te, 0), P.closePath(), P.fill(), P.restore();
        };
        P.globalAlpha = 0.8, ge(286, 50, 112, "#7c1d16"), P.globalAlpha = 0.85, P.fillStyle = "#cfc4aa", P.fillRect(ee[0] - 15, ee[1] - 214, 30, 428), P.fillRect(ee[0] - 214, ee[1] - 15, 428, 30), P.globalAlpha = 1, P.globalCompositeOperation = "multiply", P.globalAlpha = 0.55, P.drawImage(se, 0, 0, 1024, 1024), P.globalCompositeOperation = "source-over", P.globalAlpha = 1;
      }
      for (let ee = 1; ee < 22; ee++) {
        let ge = ee / 22 * 1024;
        P.fillStyle = "rgba(52,38,24,.42)", P.fillRect(ge - 1.4, 0, 2.6, 1024), P.fillStyle = "rgba(255,248,226,.20)", P.fillRect(ge + 1.6, 0, 2, 1024);
      }
      for (let ee of [0.2, 0.34]) P.fillStyle = "rgba(60,44,28,.30)", P.fillRect(0, ee * 1024 - 9, 1024, 2), P.fillRect(0, ee * 1024 + 8, 1024, 2), P.fillStyle = "rgba(200,186,155,.25)", P.fillRect(0, ee * 1024 - 7, 1024, 15);
      P.strokeStyle = "rgba(60,42,26,.6)", P.lineWidth = 12, P.strokeRect(4, 4, 1016, 1016);
      let he = new CanvasTexture(k);
      return he.colorSpace = SRGBColorSpace, he.anisotropy = 8, he;
    }
    let A = [B(0), B(1)], $ = (C, k) => {
      let P = t_normalWorld, se = S(t_dot(P, y.key).negate()), Z = S(t_dot(P, y.fd).negate());
      return C.mul(y.keyC.mul(se).mul(k).add(y.flC.mul(y.fl).mul(Z).mul(1.3)));
    };
    function V(C, k) {
      let P = Je({ roughness: 0.9 }), se = t_Fn(() => {
        let Te = t_texture(h, t_uv().mul(t_vec2(1.3, 0.5)).add(0.2)).b, Me = t_texture(h, t_uv().mul(t_vec2(5, 1.1))).b;
        return S(y.wet.mul(t_smoothstep(0.36, 0.62, Te.mul(0.6).add(Me.mul(0.4)).add(t_uv().y.oneMinus().mul(0.12))).mul(0.75).add(0.35)));
      }), Z = se(), he = t_texture(C, t_uv()).rgb.mul(k || 1), ee = he.mul(t_mix(t_vec3(1), t_vec3(0.46, 0.44, 0.41), Z));
      P.colorNode = ee, P.roughnessNode = t_mix(0.92, 0.42, Z), P.normalNode = t_normalMap(t_texture(x, t_uv().mul(3)), t_vec2(0.9)), P.emissiveNode = $(ee.mul(t_vec3(1, 0.9, 0.74)), t_mix(0.16, 0.52, y.dusk));
      let ge = Li, pe = t_positionLocal;
      return P.positionNode = t_Fn(() => {
        let Te = t_sin(y.t.mul(7.3).add(pe.y.mul(1.5)).add(pe.z.mul(0.7))).mul(0.55).add(t_sin(y.t.mul(12.7).add(pe.y.mul(3.1)).sub(pe.z.mul(2.2))).mul(0.28)).add(t_sin(y.t.mul(2.1).add(pe.x)).mul(0.8));
        return pe.add(t_normalLocal.mul(Te).mul(ge).mul(y.flap));
      })(), P;
    }
    let q = [V(A[0]), V(A[1])];
    function K(C) {
      let k = document.createElement("canvas");
      k.width = 512, k.height = 340;
      let P = k.getContext("2d");
      if (C) {
        P.fillStyle = "#d8d0bd", P.fillRect(0, 0, 512, 340), P.fillStyle = "#8c2118";
        let pe = [256, 170];
        for (let Te = 0; Te < 4; Te++) P.save(), P.translate(...pe), P.rotate(Te * _i / 2), P.beginPath(), P.moveTo(-20, 0), P.lineTo(-20, -82), P.lineTo(-46, -128), P.lineTo(46, -128), P.lineTo(20, -82), P.lineTo(20, 0), P.fill(), P.restore();
        P.fillStyle = "#d8d0bd", P.fillRect(250, 86, 12, 168), P.fillRect(172, 164, 168, 12);
      } else P.fillStyle = "#7d231a", P.fillRect(0, 0, 512, 340), P.fillStyle = "#a5803a", P.fillRect(0, 150, 512, 40);
      P.globalCompositeOperation = "multiply", P.globalAlpha = 0.5, P.drawImage(m.image, 0, 0, 512, 340);
      let se = new CanvasTexture(k);
      se.colorSpace = SRGBColorSpace;
      let Z = Je({ roughness: 0.9 }), he = t_texture(se, t_uv()).rgb.mul(t_mix(1, 0.6, y.wet));
      Z.colorNode = he, Z.emissiveNode = $(he, 0.22);
      let ee = t_positionLocal, ge = Li;
      return Z.positionNode = ee.add(t_vec3(0, t_sin(ge.mul(1.9).sub(y.t.mul(6.1))).mul(0.05).sub(ge.mul(t_mix(0.05, 0.16, y.dusk))), t_sin(ge.mul(2.7).sub(y.t.mul(t_mix(12, 6.5, y.dusk))).add(ee.y.mul(0.8))).mul(0.13).add(t_sin(ge.mul(5.3).sub(y.t.mul(19))).mul(0.03))).mul(t_sqrt(ge).mul(0.9))), Z;
    }
    let J = TN(), ne = new Group(), Ne = { S: [], C: [] };
    function ce(C, k, P, se = true) {
      let Z = J.M.geo(C);
      if (!Z) return null;
      let he = new Mesh(Z, k);
      return he.castShadow = se, he.receiveShadow = true, he.layers.enable(ie), he.frustumCulled = false, ne.add(he), P && Ne[P].push(he), he;
    }
    ce("wood", vs), ce("deck", ua), ce("tar", hl), ce("gold", dl), ce("rope", ps), ce("glass", N, null, false), ce("crew", D), ce("pen", K(0)), ce("ens", K(1)), ce("sail0", q[0]), ce("sail0R", ps);
    for (let C of ["S", "C"]) ce("sail" + C, q[0], C), ce("sail" + C + "X", q[1], C), ce("sail" + C + "R", ps, C), ce("sail" + C + "W", vs, C);
    ce("crewS", D, "S"), ce("gunL", hl, "C");
    let Re = new InstancedMesh(new BoxGeometry(1, 1, 1), Je({ roughness: 0.8 }), J.lids.length);
    Re.castShadow = Re.receiveShadow = true, Re.layers.enable(ie), Re.frustumCulled = false;
    {
      let C = Re.material, k = t_texture(p, t_uv().mul(0.5)).rgb;
      C.colorNode = k.mul(t_vec3(0.62, 0.13, 0.08)).mul(2.1).mul(t_mix(1, 0.5, y.wet)), C.roughnessNode = t_mix(0.8, 0.25, y.wet), C.normalNode = t_normalMap(t_texture(f, t_uv().mul(0.5)), t_vec2(1));
    }
    ne.add(Re);
    function ke(C) {
      let k = new Matrix4();
      J.lids.forEach((P, se) => {
        let Z = C === "dusk" ? 1.75 : P.low ? 0.03 : 1.35, he = M.add(M.mul(P.U, -Math.cos(Z)), P.n, Math.sin(Z)), ee = M.norm(M.cross(P.ax, he)), ge = M.add(P.p, he, P.h / 2);
        k.makeBasis(new Vector3(...M.mul(P.ax, P.w + 0.06)), new Vector3(...M.mul(he, P.h + 0.06)), new Vector3(...M.mul(ee, 0.075))), k.setPosition(...ge), Re.setMatrixAt(se, k);
      }), Re.instanceMatrix.needsUpdate = true;
    }
    H.add(ne);
    let Nt = new PointLight(16752708, 0, 26, 1.6);
    Nt.position.set(-20.2, 11.2, 0), Nt.layers.enable(ie), ne.add(Nt);
    let gt = [0, 1].map(() => {
      let C = new Group();
      return ne.children.forEach((k) => {
        if (k.isLight || k === Re) return;
        let P = k.clone();
        P.castShadow = false, P.receiveShadow = false, P.userData.src = k, C.add(P);
      }), H.add(C), C;
    }), De = null, ss = null;
    if (c.includes("storm")) {
      let C = new lo(), k = aa(1488), P = (ee, ge) => {
        let pe = (it, et) => {
          let $t = Math.sin(it * 127.1 + et * 311.7) * 43758.5453;
          return $t - Math.floor($t);
        }, Te = Math.floor(ee), Me = Math.floor(ge), Fe = ee - Te, Ve = ge - Me, Ee = Fe * Fe * (3 - 2 * Fe), Qe = Ve * Ve * (3 - 2 * Ve);
        return Be(Be(pe(Te, Me), pe(Te + 1, Me), Ee), Be(pe(Te, Me + 1), pe(Te + 1, Me + 1), Ee), Qe);
      }, se = (ee, ge) => {
        let pe = 0.5, Te = 0;
        for (let Me = 0; Me < 6; Me++) Te += pe * (1 - Math.abs(P(ee, ge) * 2 - 1)), ee = ee * 2.07 + 5.1, ge = ge * 2.07 + 1.7, pe *= 0.5;
        return Te;
      };
      C.grid("rock", 210, 70, (ee, ge) => {
        let pe = ee * 1900, Te = (ge - 0.5) * 760, Me = Math.exp(-Math.pow((pe - 330) / 150, 2)) * 215 + Math.exp(-Math.pow((pe - 620) / 230, 2)) * 150 + qt(760, 1500, pe) * 330 * (1 - 0.35 * qt(1500, 1900, pe)), Fe = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(Te) / (150 + pe * 0.14), 1.7)), 0.75), Ve = se(pe * 6e-3, Te * 6e-3 + 3), Ee = Me * (0.62 + 0.55 * Ve) * qt(60, 250, pe) * Fe - 6 - (Fe <= 0 ? 6 : 0);
        return [[pe, Ee, Te], [pe / 60, (Ee + Te) / 60], [0.115 + 0.06 * Ve, 0.112 + 0.055 * Ve, 0.095 + 0.04 * Ve]];
      });
      let Z = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }), he = t_texture(h, t_uv()).b.mul(0.7).add(t_texture(h, t_uv().mul(5)).b.mul(0.4));
      Z.colorNode = t_Fn(() => {
        let ee = t_normalize(t_positionWorld.sub(t_cameraPosition));
        return z(t_normalize(t_vec3(ee.x, t_max(ee.y, 0.05), ee.z)), 5).mul(S(t_dot(t_normalWorld, t_normalize(t_vec3(-0.6, 0.6, 0.5)))).mul(0.3).add(0.4).mul(he.mul(0.5).add(0.72))).mul(t_vec3(0.92, 0.97, 1));
      })(), ss = new Mesh(C.geo("rock"), Z), ss.frustumCulled = false, H.add(ss);
    }
    if (c.includes("dusk")) {
      De = new Group();
      let C = vN(), k = (Me, Fe) => {
        let Ve = C.M.geo(Me);
        if (!Ve) return;
        let Ee = new Mesh(Ve, Fe);
        return Ee.layers.enable(ie), Ee.frustumCulled = false, De.add(Ee), Ee;
      }, P = Je({ roughness: 1 });
      {
        let Me = t_texture(h, t_uv()).b, Fe = t_texture(h, t_uv().mul(5.3)).b;
        P.colorNode = Rs.mul(Me.mul(0.7).add(Fe.mul(0.5)).add(0.42)), P.normalNode = t_normalMap(t_vec3(t_texture(h, t_uv().mul(2)).xy, 1), t_vec2(0.7));
      }
      k("land", P);
      let se = Je({ roughness: 1 });
      se.colorNode = Rs.mul(t_texture(h, t_uv().mul(0.3)).b.add(0.5)), k("far", se);
      let Z = Je({ roughness: 0.95 });
      {
        let Me = t_texture(h, t_positionLocal.xz.add(t_positionLocal.y.mul(0.7)).mul(0.21)).b;
        Z.colorNode = Rs.mul(Me.mul(0.5).add(0.78));
      }
      k("town", Z);
      let he = Je({ roughness: 0.8 });
      {
        let Me = t_positionLocal;
        he.colorNode = t_texture(p, t_uv()).rgb.mul(Rs).mul(3.4), he.normalNode = t_normalMap(t_texture(f, t_uv()), t_vec2(0.8)), he.positionNode = Me.add(t_vec3(0, t_sin(y.t.mul(1.05).add(Me.x.mul(0.05)).add(Me.z.mul(0.07))).mul(0.16), 0));
      }
      k("boat", he);
      let ee = Je({ roughness: 0.95 });
      {
        let Me = t_abs(t_fract(t_uv().x.mul(3)).sub(0.5)), Fe = t_abs(t_fract(t_uv().y.mul(3)).sub(0.5));
        ee.colorNode = Rs.mul(Me.mul(0.9).add(0.58)).mul(Fe.mul(0.5).add(0.8)).mul(1.15);
      }
      k("roof", ee), k("glass", N);
      let ge = Je({ roughness: 0.9 });
      {
        let Me = t_texture(A[0], t_uv()).rgb.mul(t_vec3(0.86, 0.74, 0.58));
        ge.colorNode = Me, ge.emissiveNode = $(Me, 0.3);
        let Fe = t_positionLocal;
        ge.positionNode = Fe.add(t_vec3(0, t_sin(y.t.mul(1.05).add(Fe.x.mul(0.05)).add(Fe.z.mul(0.07))).mul(0.16), 0));
      }
      k("dsail", ge);
      let pe = Je({ roughness: 0.8 });
      {
        let Me = t_attribute("inst", "vec4"), Fe = t_floor(Me.w.div(10)).div(100), Ve = Me.w.mul(1.618), Ee = t_positionGeometry.mul(Fe), Qe = Li.mul(Li).mul(t_sin(y.t.mul(1.5).add(Me.x.mul(0.2)).add(Li.mul(2)))).mul(0.22), it = Ee.x.add(Qe), et = t_cos(Ve), $t = t_sin(Ve);
        pe.positionNode = t_vec3(it.mul(et).add(Ee.z.mul($t)), Ee.y, it.mul($t).negate().add(Ee.z.mul(et))).add(Me.xyz), pe.colorNode = Rs.mul(1.25), pe.emissiveNode = Rs.mul(y.keyC).mul(t_step(0.02, Li)).mul(0.035);
      }
      let Te = new Mesh(C.palms, pe);
      Te.frustumCulled = false, Te.layers.enable(ie), De.add(Te), H.add(De);
    }
    let wt = (C, k) => t_fract(t_sin(C.mul(12.9898).add(k * 78.233)).mul(43758.5453));
    function Ut(C) {
      let k = new InstancedBufferGeometry();
      return k.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)), k.setIndex([0, 1, 2, 0, 2, 3]), k.instanceCount = C, k;
    }
    let pl = (C) => Object.assign(new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false }), C), fl = pl({}), b0 = i ? 2600 : 6500;
    {
      let C = t_float(t_instanceIndex), k = t_vec3(wt(C, 1), wt(C, 2), wt(C, 3)), P = wt(C, 4).mul(0.35).add(0.85), se = t_vec3(70, 48, 70), Z = t_vec3(y.wd.x.mul(15), -25, y.wd.y.mul(15)).mul(P), he = t_cameraPosition.add(t_vec3(y.fwd.x, 0, y.fwd.y).mul(30)), ee = t_fract(k.add(Z.mul(y.t).div(se)).sub(he.div(se))).sub(0.5).mul(se).add(he), ge = ee.sub(t_cameraPosition), pe = t_length(ge), Te = t_normalize(Z), Me = t_normalize(t_cross(Te, ge.div(pe))), Fe = pe.mul(y.px), Ve = t_max(0.01, Fe.mul(0.62));
      fl.positionNode = ee.add(Te.mul(t_positionGeometry.y).mul(P).mul(0.95)).add(Me.mul(t_positionGeometry.x).mul(Ve));
      let Ee = t_varying(t_min(t_float(0.01).div(Fe.mul(0.62)), 1).mul(t_smoothstep(5, 14, pe)).mul(t_smoothstep(62, 38, pe))), Qe = t_abs(t_positionGeometry.x).oneMinus().mul(t_positionGeometry.y.mul(t_positionGeometry.y).oneMinus());
      fl.colorNode = t_vec3(0.34, 0.4, 0.43).add(y.flC.mul(y.fl).mul(0.85)), fl.opacityNode = Qe.mul(Ee).mul(0.46);
    }
    let vn = new Mesh(Ut(b0), fl);
    vn.frustumCulled = false, vn.renderOrder = 6, H.add(vn);
    let Ke = i ? 480 : 1300, is = new InstancedBufferAttribute(new Float32Array(Ke * 4), 4), fs = new InstancedBufferAttribute(new Float32Array(Ke * 4), 4);
    is.setUsage(DynamicDrawUsage), fs.setUsage(DynamicDrawUsage);
    let Xs = pl({}), ns = Ut(Ke);
    ns.setAttribute("pa", is), ns.setAttribute("pb", fs);
    {
      let C = t_attribute("pa", "vec4"), k = t_attribute("pb", "vec4"), P = k.y.mul(6.2832), se = t_positionGeometry, Z = se.x.mul(t_cos(P)).sub(se.y.mul(t_sin(P))), he = se.x.mul(t_sin(P)).add(se.y.mul(t_cos(P))), ee = t_vec3(t_cameraViewMatrix.element(0).x, t_cameraViewMatrix.element(1).x, t_cameraViewMatrix.element(2).x), ge = t_vec3(t_cameraViewMatrix.element(0).y, t_cameraViewMatrix.element(1).y, t_cameraViewMatrix.element(2).y);
      Xs.positionNode = C.xyz.add(ee.mul(Z).add(ge.mul(he).mul(k.w)).mul(C.w));
      let pe = t_varying(k), Te = se.xy, Me = t_dot(Te, Te), Fe = t_texture(h, Te.mul(0.16).add(pe.y.mul(7.3))).b, Ve = t_texture(d, Te.mul(0.3).add(pe.y.mul(3.7))).g, Ee = t_smoothstep(0.25, 0.85, Me.oneMinus().mul(0.78).add(Fe.sub(0.5).mul(1)).add(Ve.sub(0.45).mul(0.55))).mul(S(Me.oneMinus().mul(2.4))), Qe = t_texture(h, Te.mul(0.045).add(pe.y.mul(5.1))).b, it = t_texture(h, Te.mul(0.11).add(pe.y.mul(2.3))).b, et = t_mix(Ee, t_smoothstep(0.1, 0.95, Me.oneMinus().add(Qe.sub(0.5).mul(1.1)).add(it.sub(0.5).mul(0.55))).mul(S(Me.oneMinus().mul(1.5))), pe.z), $t = z(t_vec3(0, 1, 0), 7).mul(1.15).add(L(t_normalize(t_positionWorld.sub(t_cameraPosition))).mul(0.55));
      Xs.colorNode = $t.add(y.keyC.mul(0.16)).add(y.flC.mul(y.fl).mul(0.42)).mul(t_mix(Fe.mul(0.9).add(0.5), Qe.mul(0.8).add(0.75), pe.z)), Xs.opacityNode = et.mul(pe.x);
    }
    let Es = new Mesh(ns, Xs);
    Es.frustumCulled = false, Es.renderOrder = 5, H.add(Es);
    let Qn = rF.map((C) => {
      let k = aa(C[3] * 977), P = [];
      (function et($t, Ys, Bs, Ye) {
        let ot = [$t, Ys], Fs = Math.hypot(Ys[0] - $t[0], Ys[1] - $t[1]) * (Ye ? 0.13 : 0.085), Bt = Ye ? 4 - (Ye > 1) : 6;
        for (let Ie = 0; Ie < Bt; Ie++) {
          let Le = [ot[0]];
          for (let $e = 1; $e < ot.length; $e++) {
            let Rt = ot[$e - 1], Lt = ot[$e], Vt = [Lt[0] - Rt[0], Lt[1] - Rt[1]], Ti = Math.hypot(Vt[0], Vt[1]) || 1, js = (k() - 0.5) * 2 * Fs;
            Le.push([(Rt[0] + Lt[0]) / 2 - Vt[1] / Ti * js, (Rt[1] + Lt[1]) / 2 + Vt[0] / Ti * js, 0], Lt);
          }
          ot = Le, Fs *= 0.54;
        }
        let Ps = ot.length - 1;
        for (let Ie = 1; Ie <= Ps; Ie++) {
          let Le = Ie / Ps;
          if (P.push([ot[Ie - 1], ot[Ie], Bs * (Ye ? 1 - Le * 0.85 : 1 - 0.2 * Le)]), Ye < 2 && Le > 0.08 && Le < 0.82 && k() < (Ye ? 0.07 : 0.15)) {
            let $e = (Ye ? 90 : 230) * (0.35 + k() * 0.9), Rt = (k() < 0.5 ? -1 : 1) * (0.35 + k() * 0.55);
            et(ot[Ie], [ot[Ie][0] + Math.sin(Rt) * $e, ot[Ie][1] - Math.cos(Rt) * $e, 0], Bs * (Ye ? 0.4 : 0.34), Ye + 1);
          }
        }
      })([(k() - 0.5) * 200, 760, 0], [(k() - 0.5) * 120, -4, 0], 1, 0);
      let se = Ut(P.length), Z = new Float32Array(P.length * 4), he = new Float32Array(P.length * 4);
      P.forEach((et, $t) => {
        Z.set([...et[0], et[2]], $t * 4), he.set([...et[1], et[2]], $t * 4);
      }), se.setAttribute("qa", new InstancedBufferAttribute(Z, 4)), se.setAttribute("qb", new InstancedBufferAttribute(he, 4));
      let ee = pl({ blending: AdditiveBlending }), ge = t_uniform(1), pe = t_attribute("qa", "vec4"), Te = t_attribute("qb", "vec4"), Me = t_normalize(Te.xy.sub(pe.xy)), Fe = C[2], Ve = t_max(pe.w.mul(3), y.px.mul(Fe).mul(0.95)).mul(5.5);
      ee.positionNode = t_vec3(t_mix(pe.xy, Te.xy, t_positionGeometry.y.mul(0.5).add(0.5)).add(Me.mul(t_positionGeometry.y).mul(Ve).mul(0.12)).add(t_vec2(Me.y.negate(), Me.x).mul(t_positionGeometry.x).mul(Ve)), 0);
      let Ee = t_abs(t_positionGeometry.x), Qe = t_varying(pe.w);
      ee.colorNode = t_vec3(0.72, 0.86, 1.15).mul(t_exp(Ee.mul(Ee).mul(-70)).mul(9).add(t_exp(Ee.mul(-5)).mul(0.26).mul(Ee.oneMinus()))).mul(ge).mul(Qe.mul(0.8).add(0.2)), ee.opacityNode = t_float(1);
      let it = new Mesh(se, ee);
      return it.frustumCulled = false, it.renderOrder = 2, it.visible = false, it.userData = { I: ge, s: C }, H.add(it), it;
    }), uo = {}, Lu = new PMREMGenerator(t), ca = new RenderPipeline(t), Ou = t_pass(H, W), MT = Ou.getTextureNode("output"), AT = bloom(MT, 0.3, 0.55, 1);
    AT.smoothWidth.value = 0.6;
    let _0 = t_uniform(1);
    ca.outputNode = t_Fn(() => {
      let C = t_screenUV.sub(0.5).mul(t_vec2(1.55, 1.25)), k = t_smoothstep(1.05, 0.28, t_length(C)), P = MT.rgb.add(AT.rgb).mul(_0).mul(t_mix(0.62, 1, k)).toVar(), se = t_dot(P, t_vec3(0.3, 0.55, 0.15));
      return t_vec4(t_max(t_mix(t_vec3(se), P, t_mix(1.02, 1.08, y.dusk)), 0), 1);
    })();
    let Ad = [], Xe = null, ml = "", T0 = 1;
    function Oi(C, k, P) {
      let se = 0;
      for (let Z of Ad) se += Math.sin(Z.k * (Z.x * C + Z.z * k) - Z.ph(P)) * Z.a;
      return se;
    }
    function ha(C) {
      let k = 0, P = 0, se = 0, Z = Math.cos(Xe.yaw), he = Math.sin(Xe.yaw), ee = [0, 0.22, 0.45, 0.7];
      for (let pe of ee) {
        let Te = 0, Me = 0, Fe = 0, Ve = 0, Ee = 0;
        for (let Qe of [-15, -7.5, 0, 7.5, 15]) for (let it of [-4.5, 0, 4.5]) {
          let et = Oi(Z * Qe + he * it, -he * Qe + Z * it, C - pe);
          Fe += et, Te += et * Qe, Me += et * it, Ve += Qe * Qe, Ee += it * it;
        }
        k += Fe / 15, P += Te / Ve, se += Me / Ee;
      }
      let ge = ee.length;
      return { y: k / ge * 0.92 - 0.15, pitch: Math.atan(P / ge) * 0.95, roll: -Math.atan(se / ge) * 0.75 + Xe.roll[0] * Math.sin(C * 2 * _i / Xe.roll[1] + 0.6) + (ml === "storm" ? 0.055 : 0.012) };
    }
    let Cd = new Quaternion(), Nd = new Quaternion(), Rd = new Quaternion(), CT = new Vector3(1, 0, 0), NT = new Vector3(0, 1, 0), RT = new Vector3(0, 0, 1);
    function Ed(C, k, P = 0, se = 0, Z = Xe.yaw) {
      Cd.setFromAxisAngle(NT, Z), Nd.setFromAxisAngle(RT, k.pitch), Rd.setFromAxisAngle(CT, k.roll), C.quaternion.copy(Cd).multiply(Nd).multiply(Rd), C.position.set(P, k.y, se), C.updateMatrixWorld(true);
    }
    function v0(C) {
      if (ml === C) return;
      ml = C, Xe = ST[C];
      let k = C === "dusk", P = 0;
      Ad = Xe.waves.map((Z, he) => {
        let ee = 2 * _i / Z[0], ge = Math.sqrt(tF * ee), pe = Z[2] * _i / 180, Te = Math.cos(pe), Me = Math.sin(pe), Fe = Math.cos(Xe.yaw), Ve = -Math.sin(Xe.yaw), Ee = ee * (Te * Fe + Me * Ve) * Xe.speed;
        return P += Z[1], { k: ee, a: Z[1], x: Te, z: Me, q: Z[3] / (ee * Z[1] * 8) > 1 / (ee * Z[1]) ? 1 : Math.min(1, Z[3] / (ee * Z[1] * 8)), ph: (Qe) => (ge - Ee) * Qe + he * 1.913 };
      }), Ad.forEach((Z, he) => {
        _.array[he].set(Z.x, Z.z, Z.k, Z.a);
      }), T0 = P, v.value = b[C], y.K.value = Xe.K, y.dusk.value = k ? 1 : 0, y.wet.value = k ? 0 : 1, y.chop.value = Xe.chop, y.foam.value = Xe.foam, y.rain.value = Xe.rain, y.crest.value = P * 0.55, y.fog.value = Xe.fog, y.sss.value.set(...Xe.sss), y.deep.value.set(...Xe.deep), y.flap.value = Xe.flap, y.keyC.value.set(...Xe.keyC).multiplyScalar(k ? 1.5 : 0.55);
      let se = Xe.wind * _i / 180;
      if (y.wd.value.set(Math.cos(se), Math.sin(se)), _0.value = Xe.exp, Ne.S.forEach((Z) => Z.visible = !k), Ne.C.forEach((Z) => Z.visible = k), gt.forEach((Z, he) => {
        Z.visible = k || he === 0, Z.children.forEach((ee) => ee.visible = ee.userData.src.visible);
      }), ke(C), De && (De.visible = k), ss && (ss.visible = !k, ss.position.set(330, 0, -1850), ss.rotation.y = 0.28), vn.visible = !k, Nt.intensity = k ? 16 : 30, Se.intensity = 0, !uo[C]) {
        y.fl.value = 0, y.t.value = 0, y.drift.value = Xe.rot;
        let Z = new Scene(), he = new Mesh(new SphereGeometry(10, 48, 32), new MeshBasicNodeMaterial({ side: BackSide, fog: false }));
        he.material.colorNode = t_Fn(() => {
          let ee = t_normalize(t_positionWorld), ge = O(t_vec3(ee.x, t_abs(ee.y), ee.z), 2), pe = y.deep.mul(3).add(O(t_normalize(t_vec3(ee.x, 0.25, ee.z)), 5).mul(0.2));
          return t_mix(pe, ge, t_smoothstep(-0.06, 0.02, ee.y));
        })(), Z.add(he), uo[C] = Lu.fromScene(Z, 0, 0.1, 100), he.geometry.dispose(), he.material.dispose();
      }
      H.environment = uo[C].texture;
    }
    let ET = {}, w0 = (C) => {
      let k = ml + Math.round(C * 20);
      return ET[k] || (ET[k] = ha(Math.round(C * 20) / 20));
    }, RN = (C) => {
      let k = w0(C), P = w0(C - 0.1), se = k.y + Math.sin(k.pitch) * 16, Z = P.y + Math.sin(P.pitch) * 16, he = Math.cos(Xe.yaw), ee = Math.sin(Xe.yaw), ge = Oi(he * 17, -ee * 17, C);
      return ts(0.22 + (ge - se + 1.2) * 0.22) * ts(0.45 + (Z - se) * 2.6) + 0.1;
    };
    function EN(C, k) {
      let P = is.array, se = fs.array, Z = ml === "dusk", he = Math.cos(Xe.yaw), ee = Math.sin(Xe.yaw), ge = [he, 0, -ee], pe = [ee, 0, he], Te = [y.wd.value.x, 0, y.wd.value.y], Me = Z ? 90 : Ke * 0.62 | 0, Fe = 0;
      for (let Ve = 0; Ve < Ke; Ve++) {
        let Ee = (Ye) => {
          let ot = Math.sin(Ve * 12.9898 + Ye * 78.233) * 43758.5453;
          return ot - Math.floor(ot);
        }, Qe = 0, it = 0, et = [0, -99, 0], $t = 0, Ys = 1, Bs = 0;
        if (Ve < Me) {
          let Ye = 1.05 + Ee(1) * 0.95, ot = C / Ye + Ee(2), Fs = Math.floor(ot), Bt = (ot - Fs) * Ye, Ps = C - Bt, Ie = (Vu) => {
            let fa = Math.sin((Ve + Fs * 131.7) * 7.137 + Vu * 41.77) * 15731.743;
            return fa - Math.floor(fa);
          }, Le = Z ? 0.16 : RN(Ps), $e = Ie(1) < 0.5 ? -1 : 1, Rt = 17.6 - Ie(2) * Ie(2) * 11, Lt = 5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((Rt + 0.6) / 18), 3)), 0.55), Vt = w0(Ps), Ti = ge[0] * Rt + pe[0] * $e * Lt, js = ge[2] * Rt + pe[2] * $e * Lt, er = Math.max(Oi(Ti, js, Ps), Vt.y + Math.sin(Vt.pitch) * Rt - 0.5) + 0.2, Hi = (6 + Ie(3) * 12) * Math.sqrt(Le) * (Z ? 0.5 : 1), Er = (2.2 + Ie(4) * 5) * Math.sqrt(Le), pa = Bt * Bt * 3.2 * (Z ? 0.1 : 1);
          et = [Ti + pe[0] * $e * Er * Bt + Te[0] * pa - ge[0] * Xe.speed * Bt + (Ie(5) - 0.5), er + Hi * Bt - 4.6 * Bt * Bt, js + pe[2] * $e * Er * Bt + Te[2] * pa - ge[2] * Xe.speed * Bt + (Ie(6) - 0.5)];
          let gl = Bt / Ye;
          Qe = qt(0, 0.08, gl) * Math.pow(1 - gl, 1.25) * Math.min(1, Le * (Z ? 0.8 : 1.7)) * (0.16 + 0.5 * Ie(7)), it = (0.3 + Ie(8) * Ie(8) * 1.5 + Bt * 1.5) * (Z ? 0.34 : 1), $t = Ie(9), et[1] < Oi(et[0], et[2], C) - 0.3 && (Qe *= 0.15);
        } else if (k) {
          let Ye = BN(Ve - Me, C, k, Te);
          Ye && (et = Ye.p, Qe = Ye.al, it = Ye.sz, $t = Ye.an, Ys = Ye.asp, Bs = Ye.soft || 0);
        } else if (!Z) {
          let Ye = 2 + Ee(1) * 1.6, ot = C / Ye + Ee(2), Fs = Math.floor(ot), Bt = (ot - Fs) * Ye, Ps = (Er) => {
            let pa = Math.sin((Ve + Fs * 57.3) * 9.731 + Er * 33.17) * 24634.6345;
            return pa - Math.floor(pa);
          }, Ie = 34 + Math.pow(Ps(1), 1.4) * 200, Le = (Ps(2) - 0.5) * 1.5, $e = y.fwd.value, Rt = W.position.x + ($e.x * Math.cos(Le) - $e.y * Math.sin(Le)) * Ie, Lt = W.position.z + ($e.y * Math.cos(Le) + $e.x * Math.sin(Le)) * Ie, Vt = Rt + Te[0] * 11 * Bt, Ti = Lt + Te[2] * 11 * Bt, js = Oi(Rt, Lt, C - Bt), er = qt(0.3, 0.85, js / (T0 * 0.55));
          et = [Vt, Math.max(Oi(Vt, Ti, C), js - Bt * 0.6) + 0.5 + Bt * 0.7, Ti];
          let Hi = Bt / Ye;
          Qe = er * qt(0, 0.2, Hi) * (1 - Hi) * 0.13, it = 1.8 + Ie * 0.022 + Bt * 2.6, $t = 0, Ys = 0.34;
        }
        if (k && Qe > 4e-3) {
          let Ye = et[0] - k.pos[0], ot = et[1] - k.pos[1], Fs = et[2] - k.pos[2];
          Qe *= qt(0.6, 2.2 + it * 0.9, Math.hypot(Ye, ot, Fs));
        }
        Qe > 4e-3 && (P[Fe * 4] = et[0], P[Fe * 4 + 1] = et[1], P[Fe * 4 + 2] = et[2], P[Fe * 4 + 3] = it, se[Fe * 4] = Qe, se[Fe * 4 + 1] = $t, se[Fe * 4 + 2] = Bs, se[Fe * 4 + 3] = Ys, Fe++);
      }
      ns.instanceCount = Math.max(1, Fe), Fe || (se[0] = 0), is.needsUpdate = fs.needsUpdate = true;
    }
    let da = null, BT = new Matrix4(), Bd = 40;
    function FT() {
      if (da) return da;
      let C = ml;
      v0("storm");
      let k = new Vector3(), P = new Quaternion(), se = new Vector3(1, 1, 1);
      return da = CN({ sea: (Z, he, ee) => Oi(Z, he, ee + Bd), ship: (Z, he) => {
        let ee = ha(he + Bd);
        return Cd.setFromAxisAngle(NT, Xe.yaw), Nd.setFromAxisAngle(RT, ee.pitch), Rd.setFromAxisAngle(CT, ee.roll), P.copy(Cd).multiply(Nd).multiply(Rd), BT.compose(k.set(0, ee.y, 0), P, se), k.set(...Z).applyMatrix4(BT), [k.x, k.y, k.z];
      } }, y0 || !!e.calm), C && C !== "storm" && v0(C), da;
    }
    let ws = (C, k) => {
      let P = Math.sin(C * 7.137 + k * 41.77) * 15731.743;
      return P - Math.floor(P);
    };
    function BN(C, k, P, se) {
      let Z = k - Bd, he = Math.min(200, Ke * 0.15 | 0), ee = Math.min(210, Ke * 0.16 | 0);
      if (C < he) {
        if (Z > 1.05) return null;
        let Bs = ws(C, 1) * 6.2832, Ye = 9 + Math.sqrt(ws(C, 2)) * 120, ot = 58 + ws(C, 3) * 21;
        return { p: [36 + Math.cos(Bs) * Ye + se[0] * 6 * Z, ot, 50 + Math.sin(Bs) * Ye + se[2] * 6 * Z], al: (0.34 + 0.34 * ws(C, 5)) * qt(8, 40, Ye), sz: 15 + 19 * ws(C, 4), an: ws(C, 6), asp: 0.8, soft: 1 };
      }
      if (C -= he, C < ee) {
        let Bs = C % 2 ? 1 : -1, Ye = C % 7 ? 1.24 + ws(C, 1) * 0.7 : 2.62 + ws(C, 1) * 0.28, ot = Z - Ye, Fs = 0.55 + ws(C, 2) * 0.5;
        if (ot < 0 || ot > Fs) return null;
        let Bt = da(Ye + 0.3).pos, Ps = da(Ye + 0.34).pos, Ie = Ps[0] - Bt[0], Le = Ps[2] - Bt[2], $e = Math.hypot(Ie, Le), Rt = -Le / $e * Bs, Lt = Ie / $e * Bs, Vt = 1.5 + ws(C, 3) * 2, Ti = Bt[0] + Rt * Vt, js = Bt[2] + Lt * Vt, er = 0.78 + 0.22 * Math.sin(Ye * 31 + Bs), Hi = (2 + 7 * ws(C, 5)) * er, Er = 1 + 3 * ws(C, 8);
        return { p: [Ti + (Rt * Er + se[0] * 6) * ot, Oi(Ti, js, Ye + Bd) - 0.15 + Hi * ot - 6.5 * ot * ot, js + (Lt * Er + se[2] * 6) * ot], al: qt(0, 0.05, ot) * Math.pow(1 - ot / Fs, 1.2) * (0.07 + 0.15 * ws(C, 9)), sz: 0.55 + ws(C, 6) * 0.75 + ot * 2.6, an: (ws(C, 7) - 0.5) * 0.12, asp: 0.62, soft: 0 };
      }
      C -= ee;
      let ge = 2 + ws(C, 1) * 1.6, pe = k / ge + ws(C, 2), Te = Math.floor(pe), Me = (pe - Te) * ge, Fe = C + Te * 57.3, Ve = -95 + ws(Fe, 3) * 230, Ee = 70 - ws(Fe, 4) * 330, Qe = Ve + se[0] * 11 * Me, it = Ee + se[2] * 11 * Me, et = Oi(Ve, Ee, k - Me), $t = qt(0.3, 0.85, et / (T0 * 0.55)), Ys = Me / ge;
      return { p: [Qe, Math.max(Oi(Qe, it, k), et - Me * 0.6) + 0.5 + Me * 0.7, it], al: $t * qt(0, 0.2, Ys) * (1 - Ys) * 0.16, sz: 2.2 + ws(Fe, 5) * 2.2 + Me * 2.6, an: 0, asp: 0.36 };
    }
    let PT = new Matrix4(), FN = (C) => C * C * (3 - 2 * C);
    function DT(C, k, P, se) {
      v0(C);
      let Z = C === "dusk";
      y.t.value = k + 20, y.drift.value = Xe.rot + k * (Z ? -6e-5 : -35e-5);
      let he = k + 40;
      Ad.forEach((Ie, Le) => {
        let $e = Ie.ph(he);
        T.array[Le].set($e % (2 * _i), Ie.q, 0, 0);
      });
      let ee = Math.cos(Xe.yaw), ge = -Math.sin(Xe.yaw);
      y.off.value.set(ee * Xe.speed * he % 4096, ge * Xe.speed * he % 4096);
      let pe = ha(he);
      Ed(ne, pe), y.hul.value.set(ne.position.x, ne.position.z, Math.cos(Xe.yaw), Math.sin(Xe.yaw));
      let Te = 0.55 * P + 0.45 * FN(P), Me = Xe.cam, Fe = M.mix(Me[0][0], Me[1][0], Te), Ve = M.mix(Me[0][1], Me[1][1], Te), Ee = Fe[1] + Oi(Fe[0], Fe[2], he) * (Z ? 0.15 : 0.55);
      Ee = Math.max(Ee, Oi(Fe[0], Fe[2], he) + 2.1);
      let Qe = y0 ? 0 : Z ? 0.05 : 0.22;
      W.fov = Be(Me[0][2], Me[1][2], Te), W.position.set(Fe[0] + Qe * Math.sin(k * 0.9), Ee + Qe * 0.7 * Math.sin(k * 1.3 + 1), Fe[2]), W.up.set(Math.sin(k * 0.7) * (Z ? 2e-3 : 0.016), 1, 0), W.lookAt(Ve[0], Ve[1] + ne.position.y * (Z ? 0.2 : 0.45), Ve[2]), W.updateProjectionMatrix(), W.updateMatrixWorld(true);
      let it = se && C === "storm" ? FT()(k) : null;
      y.arc.value = it ? _i : 1.02, y.r0.value = it ? 0 : 2.2, _0.value = Xe.exp * (it ? 1.2 : 1), it && (y.drift.value += 0.14), it && (W.up.set(0, 1, 0), W.fov = it.fov, W.position.set(...it.pos), W.quaternion.copy(it.quat), W.updateProjectionMatrix(), W.updateMatrixWorld(true));
      let et = new Vector3();
      W.getWorldDirection(et);
      let $t = Math.hypot(et.x, et.z);
      if (y.fwd.value.set(et.x / $t, et.z / $t), y.foot.value.set(W.position.x, W.position.z), ae.position.copy(W.position), y.px.value = 2 * Math.tan(W.fov * _i / 360) / Math.max(360, o.height), Z) Ed(gt[0], Object.assign(ha(he + 3), {}), -62, -148, Xe.yaw + 0.1), Ed(gt[1], ha(he + 7), -128, -292, Xe.yaw + 0.04);
      else {
        let Ie = ha(he + 2.6), Le = 82, $e = -205, Rt = Oi(Le, $e, he);
        Ed(gt[0], { y: Rt * 0.9 - 0.2, pitch: Ie.pitch, roll: Ie.roll }, Le, $e, Xe.yaw + 0.12);
      }
      De && De.position.set(-20 - ee * Xe.speed * k * 0.9, 0, -ge * Xe.speed * k * 0.9);
      let Ys = 0, Bs = null, Ye = null;
      if (it ? Qn.forEach((Ie, Le) => {
        let $e = AN[Le], Rt = k - $e[0], Lt = NN(Rt) * $e[3] * (y0 || e.calm ? 0.35 : 1);
        if (Ie.visible = Rt >= 0 && Rt < 0.46, Rt >= 0 && Lt > 4e-3 && (Ys += Lt, Ye = [Math.sin($e[1] * _i / 180), -Math.cos($e[1] * _i / 180)]), Ie.visible) {
          Ie.userData.I.value = Math.min(1.6, Lt * 1.5);
          let Vt = da($e[0]).pos;
          Ie.position.set(Vt[0] + Math.sin($e[1] * _i / 180) * $e[2], 0, Vt[2] - Math.cos($e[1] * _i / 180) * $e[2]), Ie.scale.setScalar($e[2] / 1150), Ie.lookAt(W.position.x, 0, W.position.z);
        }
      }) : Qn.forEach((Ie) => {
        let Le = Ie.userData.s, $e = k - Le[0], Rt = Z ? 0 : NN($e) * Le[4] * (y0 ? 0.35 : 1);
        if (Ie.visible = !Z && $e >= 0 && $e < 0.46, $e >= 0 && Rt > 4e-3 && (Ys += Rt, Bs = Ie), Ie.visible) {
          Ie.userData.I.value = Math.min(1.6, Rt * 1.5);
          let Lt = y.fwd.value, Vt = Le[1], Ti = Lt.x * Math.cos(Vt) - Lt.y * Math.sin(Vt), js = Lt.y * Math.cos(Vt) + Lt.x * Math.sin(Vt);
          Ie.position.set(W.position.x + Ti * Le[2], 0, W.position.z + js * Le[2]), Ie.scale.setScalar(Le[2] / 1150), Ie.lookAt(W.position.x, 0, W.position.z);
        }
      }), y.fl.value = Math.min(1.25, Ys * 0.82), Bs) {
        let Ie = Bs.userData.s, Le = y.fwd.value, $e = Ie[1];
        y.fd.value.set(Le.x * Math.cos($e) - Le.y * Math.sin($e), 0.3, Le.y * Math.cos($e) + Le.x * Math.sin($e)).normalize();
      }
      Ye && y.fd.value.set(Ye[0], 0.3, Ye[1]).normalize();
      let ot = Xe.key, Fs = y.fl.value > 0.1;
      y.key.value.set(...ot);
      let Bt = Fs ? [y.fd.value.x * 0.8 + y.fwd.value.y * -0.5, 0.62, y.fd.value.z * 0.55] : ot, Ps = M.norm(Bt);
      Fs ? (ue.color.setRGB(0.74, 0.87, 1), ue.intensity = 1.2 + y.fl.value * 7.5) : (ue.color.setRGB(...Xe.keyC), ue.intensity = Xe.keyI), ue.position.set(Ps[0] * 120, Ps[1] * 120 + 12, Ps[2] * 120), ue.target.position.set(0, 12, 0), ue.target.updateMatrixWorld(), H.environmentIntensity = Xe.env * (1 + y.fl.value * 0.55), EN(he, it), j.fov = W.fov, j.aspect = W.aspect, j.position.set(W.position.x, -W.position.y, W.position.z), j.up.set(-W.up.x, 1, 0), j.lookAt(W.position.x + et.x * 100, -(W.position.y + et.y * 100), W.position.z + et.z * 100), j.updateProjectionMatrix(), j.updateMatrixWorld(true), PT.multiplyMatrices(j.projectionMatrix, j.matrixWorldInverse), y.mvp.value.copy(PT);
    }
    let PN = new Color(0, 0, 0);
    function IT(C, k, P, se) {
      if (n) return false;
      DT(C, k, P, se);
      let Z = t._nodes && t._nodes.nodeFrame;
      Z && Z.update && Z.update(), y.mir.value = 1;
      let he = t.toneMapping;
      t.toneMapping = NoToneMapping, t.setRenderTarget(yt), t.setClearColor(PN, 0);
      let ee = [vn.visible, Es.visible, qs.visible, ae.visible];
      vn.visible = Es.visible = qs.visible = ae.visible = false;
      let ge = H.fogNode;
      return t.clear(), t.render(H, j), [vn.visible, Es.visible, qs.visible, ae.visible] = ee, t.setRenderTarget(null), t.toneMapping = he, y.mir.value = 0, ca.render(), !n;
    }
    function UT(C, k) {
      t.setPixelRatio(1), t.setSize(C, k, false), W.aspect = C / k;
      let P = i ? 3 : 2;
      yt.setSize(Math.max(16, C / P | 0), Math.max(9, k / P | 0));
    }
    UT(e.w || 1280, e.h || 720);
    async function DN(C) {
      IT(C, 0, 0), s && t.backend.device && t.backend.device.queue.onSubmittedWorkDone && await t.backend.device.queue.onSubmittedWorkDone();
    }
    function IN() {
      n = true;
      try {
        for (let C in uo) uo[C].dispose();
        yt.dispose(), H.traverse((C) => {
          C.geometry && C.geometry.dispose();
        }), t.dispose();
      } catch {
      }
    }
    return { setupOnly: DT, track: FT, pose: ha, heightAt: Oi, fpv: { dur: MN }, dbg: null, name: s ? "WebGPU" : "WebGL2", render: IT, size: UT, warm: DN, dispose: IN, canvas: o, renderer: t, get lost() {
      return n;
    }, _: { scene: H, cam: W, ship: ne, U: y, KIND: ST } };
  }
  return { create: oF, kinds: ["storm", "dusk"] };
});
