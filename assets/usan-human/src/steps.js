/* 걸음 계획. usan-engine-gpt/src/steps.js(노르망디 v2 men.js)에서 옮기고 걸음새를 밖에서 줄 수 있게 했다. 길을 적분해 발 디딜 자리와 때를 먼저 정한다
   o: {path [[x,z]…], v [[t, 빠르기 m/s]…], ph 첫 걸음의 어긋남, wade(t) 물 깊이 0~1, end {x, z, yaw, L [앞, 옆], R [앞, 옆]} 마지막 발 자리} */
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const PI = Math.PI,
  TAU = PI * 2;

const gait0 = (v, wade) => {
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
  const gait = o.gait ? (v, w) => o.gait(v, w) : gait0;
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
          tm = Math.min(t1, when(m - off + g.du * (g.mid || 0.5))),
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
          if (ah > 0.52 + 0.14 * (B_.run || 0)) {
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
