import { makeCast, animate } from './cast.js';
import { effects } from './effects.js';
/* 경로를 적분해 발 디딜 위치와 시각을 미리 정한다. 같은 위치를 발 IK, 그림자, 발자국, 물보라에 쓴다. */
import {
  InstancedMesh,
  Matrix4,
  CircleGeometry,
  MeshBasicNodeMaterial,
  CustomBlending,
  OneFactor,
  ZeroFactor,
  OneMinusSrcAlphaFactor,
  InstancedBufferAttribute,
  DynamicDrawUsage,
  Vector3,
} from 'three/webgpu';
import { uv, length, vec2, vec3, float, smoothstep, texture, positionWorld, attribute, sin } from 'three/tsl';
import { hash, clamp, ss, lerp } from '../src/util.js';
import { mx } from '../src/scenes/kit.js';

const PI = Math.PI,
  TAU = PI * 2;

const gait = (v, wade) => {
  const r = ss(1.3, 3.0, v);
  return {
    st: lerp(0.62 + 0.52 * Math.min(v, 1.4), 1.05 + 0.42 * Math.min(v, 4.4), r) * (1 - 0.1 * wade),
    du: lerp(0.64, 0.37, r),
    up: lerp(0.07, 0.16, r) + 0.1 * wade,
  };
};
const DT = 1 / 90;
/* o: {path [[x,z]…], v [[t, 빠르기]…], wade(t) 0~1, end {x, z, yaw, L [앞, 옆], R [앞, 옆]} 마지막 자세의 발 자리} */
export function plan(o) {
  const P = o.path,
    c = [0];
  for (let i = 1; i < P.length; i++)
    c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = c[c.length - 1];
  const raw = (s) => {
    s = clamp(s, 0, T);
    let k = 1;
    while (k < c.length - 1 && c[k] < s) k++;
    const f = (s - c[k - 1]) / (c[k] - c[k - 1] || 1);
    return [lerp(P[k - 1][0], P[k][0], f), lerp(P[k - 1][1], P[k][1], f)];
  };
  /* 꺾인 길을 둥글린다 */ const pos = (s) => {
    const e = 0.55,
      n = 4;
    let x = 0,
      z = 0;
    for (let i = -n; i <= n; i++) {
      const q = raw(
        clamp(s, 0, T) + ((e * i) / n) * Math.min(1, Math.min(s, T - s) / e < 0 ? 0 : Math.min(s, T - s) / e),
      );
      x += q[0];
      z += q[1];
    }
    return [x / (2 * n + 1), z / (2 * n + 1)];
  };
  const yawAt = (s) => {
    const a = pos(Math.max(0, s - 0.25)),
      b = pos(Math.min(T, s + 0.25));
    return Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  };
  const K = o.v,
    t0 = K[0][0],
    t1 = K[K.length - 1][0],
    n = Math.ceil((t1 - t0) / DT) + 1,
    S = new Float32Array(n),
    F = new Float32Array(n),
    A = new Float32Array(n),
    vel = (t) => {
      if (t <= t0) return K[0][1];
      for (let i = 1; i < K.length; i++)
        if (t < K[i][0]) {
          const f = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
          return lerp(K[i - 1][1], K[i][1], f * f * (3 - 2 * f));
        }
      return K[K.length - 1][1];
    };
  let s = 0;
  F[0] = o.ph || 0;
  for (let i = 1; i < n; i++) {
    s += vel(t0 + (i - 0.5) * DT) * DT;
    S[i] = s;
  }
  const k = s > 0 ? T / s : 0;
  /* 길이를 길에 맞춘다 */ for (let i = 0; i < n; i++) S[i] *= k;
  A[0] = yawAt(0);
  for (let i = 1; i < n; i++) {
    const v = (S[i] - S[i - 1]) / DT,
      g = gait(v, o.wade ? o.wade(t0 + i * DT) : 0);
    F[i] = F[i - 1] + (v / g.st) * DT;
    let a = yawAt(S[i]);
    while (a - A[i - 1] > PI) a -= TAU;
    while (a - A[i - 1] < -PI) a += TAU;
    A[i] = a;
  }
  const at = (L, t) => {
      const x = clamp((t - t0) / DT, 0, n - 1),
        i = Math.min(Math.floor(x), n - 2);
      return lerp(L[i], L[i + 1], x - i);
    },
    when = (f) => {
      if (f <= F[0]) return t0;
      if (f >= F[n - 1]) return 1e9;
      let a = 0,
        b = n - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        F[m] < f ? (a = m) : (b = m);
      }
      return t0 + DT * (a + (f - F[a]) / (F[b] - F[a] || 1));
    };
  const E = o.end,
    feet = [-1, 1].map((sd, j) => {
      const off = j ? 0.5 : 0,
        L = [],
        w = 0.078,
        side = (x, z, a, m, l) => [
          x + Math.cos(a) * m + Math.sin(a) * l,
          z - Math.sin(a) * m + Math.cos(a) * l,
        ];
      let q = pos(0),
        a = A[0],
        e = side(q[0], q[1], a, 0.04 * sd, w * sd);
      L.push({ x: e[0], z: e[1], a, a0: -1e9, a1: 0 });
      for (let m = Math.ceil(F[0] + off + 1e-4); m < F[n - 1] + off + 1; m++) {
        const td = when(m - off);
        if (td > t1 - 0.22) break;
        const v = (at(S, td + 0.05) - at(S, td - 0.05)) / 0.1,
          g = gait(v, o.wade ? o.wade(td) : 0),
          tm = Math.min(t1, when(m - off + g.du / 2)),
          lo = when(m - off + g.du),
          b = at(S, tm);
        q = pos(b);
        a = at(A, tm);
        const nr = w * lerp(1, 0.62, ss(1.5, 3.2, v));
        e = side(q[0], q[1], a, 0, nr * sd);
        const last = L[L.length - 1],
          up = when(m - 1 - off + g.du);
        last.a1 = Math.max(last.a0 > -1e8 ? last.a0 + 0.1 : t0, Math.min(up, td - 0.16));
        L.push({ x: e[0], z: e[1], a: a - sd * 0.09, a0: td, a1: lo, run: ss(1.5, 3, v) });
      }
      /* 마지막 걸음은 자세가 정한 자리에 디딘다 */ if (E) {
        const r = j ? E.R : E.L,
          p = side(E.x, E.z, E.yaw, r[0], r[1]),
          last = L[L.length - 1],
          go = Math.max(last.a0 + 0.12, Math.min(last.a1, t1 - 0.3 + j * 0.14));
        last.a1 = go;
        if (E.low) {
          /* 엎드릴 때는 무릎 자리를 거쳐 다리를 뒤로 뻗는다 */ const m = side(
              E.x,
              E.z,
              E.yaw,
              -0.4,
              0.13 * sd,
            ),
            up = Math.max(t1 + 0.22 + j * 0.07, go + 0.42);
          L.push({ x: m[0], z: m[1], a: E.yaw - sd * 0.06, a0: go + 0.34, a1: up, end: 1 });
          L.push({ x: p[0], z: p[1], a: E.yaw - sd * 0.1 + (r[2] || 0), a0: up + 0.38, a1: 1e9, end: 1 });
        } else L.push({ x: p[0], z: p[1], a: E.yaw - sd * 0.1 + (r[2] || 0), a0: go + 0.34, a1: 1e9, end: 1 });
      } else L[L.length - 1].a1 = 1e9;
      /* 몸이 디딘 발을 너무 앞질러 가기 전에 뗀다(멈추려고 걸음이 느려질 때 다리가 끌리지 않는다) */ for (
        let m = 0;
        m + 1 < L.length;
        m++
      ) {
        const A_ = L[m],
          B_ = L[m + 1];
        for (let t = Math.max(t0, A_.a0) + 0.08; t < A_.a1; t += 0.01) {
          const b = pos(at(S, t)),
            h = at(A, t),
            ah = (b[0] - A_.x) * Math.cos(h) - (b[1] - A_.z) * Math.sin(h);
          if (ah > 0.47) {
            A_.a1 = t;
            B_.a0 = Math.min(Math.max(t + 0.18, Math.min(B_.a0, t + 0.42)), B_.a1 - 0.06);
            break;
          }
        }
      }
      return L;
    });
  let tr = t1;
  for (let i = 1; i < n; i++)
    if ((S[i] - S[i - 1]) / DT > 2.3) {
      tr = t0 + i * DT;
      break;
    }
  return {
    t0,
    t1,
    T,
    tr,
    feet,
    pos: (t) => pos(at(S, t)),
    yaw: (t) => {
      const a = at(A, t);
      if (!E) return a;
      let e = E.yaw;
      while (e - a > PI) e -= TAU;
      while (e - a < -PI) e += TAU;
      return lerp(a, e, ss(t1 - 0.55, t1 + 0.15, t));
    },
    phase: (t) => at(F, t),
    speed: (t) => (t <= t0 || t >= t1 ? 0 : (at(S, t + 0.04) - at(S, t - 0.04)) / 0.08),
  };
}
export async function squad(C, L) {
  // The withdrawing man faces up the beach while walking backwards.
  const retreat = L[9].plan;
  retreat.yaw = () => Math.PI / 2;
  for (const steps of retreat.feet) for (const e of steps) e.a = Math.PI / 2;
  retreat.feet.reverse();
  const n = L.length,
    cast = makeCast(C, L),
    fx = effects(C);
  const W = new Matrix4(),
    tmp = new Vector3(),
    api = { list: L, cast, muzzle: [], dispose: cast.dispose };
  /* 바닥에 까는 겹: 그림자(발 둘 + 몸) · 거품. 어둡게만 하고 알파는 건드리지 않는다(접지 음영 겹이 알파로 연기를 가린다) */
  const disc = new CircleGeometry(1, 24);
  disc.rotateX(-PI / 2);
  const flat = (N, f, keep) => {
    const g = disc.clone(),
      a = new InstancedBufferAttribute(new Float32Array(N), 1);
    a.setUsage(DynamicDrawUsage);
    g.setAttribute('aK', a);
    const m = new MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
        ...(keep ? { blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } : {}),
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -6,
      }),
      p = uv().sub(0.5).mul(2),
      r = length(p),
      k = attribute('aK', 'float');
    f(m, r, k, p);
    const q = new InstancedMesh(g, m, N);
    q.instanceMatrix.setUsage(DynamicDrawUsage);
    q.frustumCulled = false;
    q.renderOrder = 2;
    C.scene.add(q);
    return { q, a };
  };
  const dark = flat(
    n * 3,
    (m, r, k) => {
      const a = smoothstep(1, 0, r)
        .mul(0.55)
        .add(smoothstep(0.62, 0.1, r).mul(0.42))
        .mul(k);
      m.colorNode = vec3(0.006, 0.006, 0.007).mul(a);
      m.opacityNode = a;
    },
    1,
  );
  const foam = flat(
    n * 2,
    (m, r, k) => {
      const w = positionWorld.xz,
        t = C.U.t,
        f = texture(C.T.foam, w.mul(0.62).add(vec2(t.mul(0.045), t.mul(-0.03)))).r,
        g = texture(C.T.foam, w.mul(1.45).add(vec2(t.mul(-0.07), t.mul(0.05)))).r,
        ring = smoothstep(1, 0.3, r).mul(smoothstep(0.0, 0.22, r).mul(0.5).add(0.5)),
        pulse = sin(t.mul(5.2).add(w.x.mul(3)).add(w.y.mul(2)))
          .mul(0.1)
          .add(0.9),
        a = smoothstep(0.34, 0.86, f.mul(0.62).add(g.mul(0.55)).add(ring.mul(0.42)).sub(0.16))
          .mul(ring)
          .mul(pulse)
          .mul(k)
          .mul(0.92);
      m.colorNode = vec3(0.66, 0.7, 0.74).mul(C.U.keyC.mul(0.45).add(0.55)).mul(a);
      m.opacityNode = a;
    },
    1,
  );
  /* 발자국이 땅에 닿은 모든 순간(자국 · 튐) */
  api.steps = [];
  L.forEach((o, i) =>
    o.plan.feet.forEach((f, j) =>
      f.forEach((e) => {
        if (e.a0 > -1e8)
          api.steps.push({ i, j, x: e.x, z: e.z, a: e.a, t: e.a0, t1: e.a1, run: e.run || 0, end: e.end });
      }),
    ),
  );
  api.steps.sort((a, b) => a.t - b.t);
  return Object.assign(api, {
    hide() {
      cast.forEach((a) => (a.mesh.visible = false));
      fx.hide();
      dark.q.visible = foam.q.visible = false;
    },
    update(t, ground, water, P) {
      dark.q.visible = foam.q.visible = true;
      api.muzzle.length = 0;
      fx.update(t, api.steps, ground, water, P);
      L.forEach((o, i) => {
        const r = animate(cast[i], o, i, t, ground);
        if (o.hit && r.aiming) api.muzzle.push({ i, p: r.tip, d: r.axis, hit: o.hit, yaw: r.yaw });
        r.feet.forEach((f, j) => {
          const E = f.E,
            g = ground(E.x, E.z),
            w = water(E.x, E.z),
            dep = w - g,
            wet = ss(0.01, 0.07, dep),
            near = Math.exp(-f.lift * 11);
          W.makeRotationY(E.a)
            .scale(tmp.set(lerp(0.27, 0.21, near) * r.sc, 1, lerp(0.15, 0.105, near) * r.sc))
            .setPosition(E.x + Math.cos(E.a) * 0.03, g + 0.016, E.z - Math.sin(E.a) * 0.03);
          dark.q.setMatrixAt(i * 3 + j, W);
          dark.a.array[i * 3 + j] = (0.25 + 0.72 * near) * (1 - wet * 0.9);
          foam.q.setMatrixAt(
            i * 2 + j,
            mx(E.x, w + 0.03, E.z, hash(i, 3 + j) * 6, (0.26 + 0.3 * clamp(dep / 0.5)) * r.sc),
          );
          foam.a.array[i * 2 + j] = wet * (1 - ss(1.1, 1.5, dep)) * (f.g ? 1 : 0.55);
        });
        /* 몸 아래: 낮출수록 짙고 넓다 */ const lo = 1 - clamp((r.pel.y - 0.12) / 0.75),
          g = ground(r.x, r.z),
          w = water(r.x, r.z),
          c = Math.cos(r.yaw),
          s = Math.sin(r.yaw),
          pr = o.pose === 'prone' ? r.k2 : 0;
        W.makeRotationY(r.yaw)
          .scale(tmp.set(lerp(lerp(0.46, 0.62, lo), 1.02, pr), 1, lerp(0.36, 0.44, lo)))
          .setPosition(r.x - c * 0.18 * pr, Math.max(g, w) + 0.014, r.z + s * 0.18 * pr);
        dark.q.setMatrixAt(i * 3 + 2, W);
        dark.a.array[i * 3 + 2] = lerp(0.4, 0.86, lo) * (w > g + 0.02 ? 0.55 : 1);
      });
      /* 발이 닿은 순간: 물이면 튀고, 젖은 모래면 알갱이가 차인다 */
      if (P)
        for (const e of api.steps) {
          const a = t - e.t;
          if (a < 0) break;
          if (a > 0.7) continue;
          const g = ground(e.x, e.z),
            w = water(e.x, e.z),
            dep = w - g,
            bc = Math.cos(e.a),
            bs = Math.sin(e.a),
            pw = 0.55 + 0.9 * e.run;
          if (dep > 0.02) {
            for (let j = 0; j < 12; j++) {
              const h = hash(j, e.t * 91),
                h2 = hash(j + 20, e.t * 57),
                an = h * TAU,
                r = 0.05 + (0.5 + 1.2 * h2) * pw * a,
                vy = (1.3 + 2.1 * hash(j + 7, e.t * 33)) * pw;
              P.put(
                e.x + Math.cos(an) * r + bc * 0.7 * a,
                w + 0.04 + vy * a - 4.9 * a * a,
                e.z + Math.sin(an) * r - bs * 0.7 * a,
                0.045 + 0.16 * a,
                0.6 * (1 - a / 0.7),
                h * 9,
                1,
                0,
                0.86,
                0.89,
                0.92,
                1.25,
              );
            }
          } else if (a < 0.5)
            for (let j = 0; j < 7; j++) {
              const h = hash(j, e.t * 71),
                h2 = hash(j + 20, e.t * 43),
                vy = (0.7 + 1.3 * h2) * pw,
                b = a + 0.02;
              P.put(
                e.x - bc * (0.25 + 1.1 * h) * b * pw + (h2 - 0.5) * 0.25 * b * 4,
                g + 0.02 + vy * b - 4.9 * b * b,
                e.z + bs * (0.25 + 1.1 * h) * b * pw + (hash(j + 9, e.t) - 0.5) * b,
                0.03 + 0.09 * b,
                0.55 * (1 - a / 0.5),
                h * 7,
                3,
                0,
                0.15,
                0.125,
                0.09,
                0.8,
              );
            }
        }
      [dark, foam].forEach((k) => {
        k.q.instanceMatrix.needsUpdate = true;
        k.a.needsUpdate = true;
      });
    },
  });
}
