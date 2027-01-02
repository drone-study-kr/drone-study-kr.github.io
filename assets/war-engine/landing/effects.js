/* 폭발 반응 · 탄착 · 발밑의 파문과 물방울. 모두 전장 시각 t 로 정해져 되감으면 같은 그림이 된다 */
import {
  InstancedMesh,
  PlaneGeometry,
  MeshBasicNodeMaterial,
  Matrix4,
  Euler,
  Quaternion,
  Vector3,
  InstancedBufferAttribute,
  DynamicDrawUsage,
  CustomBlending,
  OneFactor,
  ZeroFactor,
  OneMinusSrcAlphaFactor,
} from 'three/webgpu';
import {
  Fn,
  attribute,
  uv,
  vec2,
  vec3,
  vec4,
  float,
  length,
  normalize,
  reflect,
  positionWorld,
  cameraPosition,
  cos,
  exp,
  max,
  pow,
  dot,
  clamp,
  smoothstep,
  step,
  texture,
} from 'three/tsl';
import { ss, hash } from '../src/util.js';
import { drops } from './drops.js';

const G = 4.905,
  TAU = Math.PI * 2;
/* [시각, x, z, 크기, 씨앗] */
export const blasts = [
  [5.35, 15.5, -100, 3.4, 31],
  [7.1, -13.5, -102.5, 3.6, 32],
  [8.6, 21, -105, 4, 33],
  [8.15, -4.6, -111.2, 3, 34],
];
/* 충격파가 소리의 빠르기로 닿고, 사람마다 0.06~0.17초 늦게 움찔한다.
   k 세기 0~1 · x, z 는 폭발에서 사람 쪽으로 미는 방향 */
export function shock(t, x, z, i) {
  const out = { k: 0, x: 0, z: 0 };
  for (const [time, bx, bz] of blasts) {
    const d = Math.hypot(x - bx, z - bz) || 1,
      age = t - time - d / 343 - 0.058 - 0.115 * hash(i, 31),
      k = ss(0, 0.1, age) * ss(1.15, 0.16, age) * ss(27, 4, d);
    if (k > out.k) Object.assign(out, { k, x: (x - bx) / d, z: (z - bz) / d });
  }
  return out;
}

/* 총탄이 모래를 때리는 자리와 때 */
export const impacts = Array.from({ length: 34 }, (_, j) => ({
  t: 4.35 + j * 0.175,
  x: (j % 2 ? 1 : -1) * (0.75 + hash(j, 52) * 4.4) + 0.4,
  z: -97.2 - (j % 7) * 0.8 - (j > 13 ? 5.6 : 0),
}));

const over = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
  polygonOffset: true,
};
const plane = (n, name) => {
  const g = new PlaneGeometry(2, 2);
  g.rotateX(-Math.PI / 2);
  const a = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  a.setUsage(DynamicDrawUsage);
  g.setAttribute(name, a);
  return { g, a };
};

export function effects(C, ground) {
  const { U, T, sky } = C,
    D = drops(C),
    M = new Matrix4();
  /* 파문: 흰 고리를 그리지 않는다. 물결의 기울기가 하늘의 다른 곳을 비추는 만큼만 밝아지고 어두워진다 */
  const NR = 56,
    R0 = 0.72,
    rp = plane(NR, 'aR'),
    rm = new MeshBasicNodeMaterial({ ...over, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    ra = attribute('aR', 'vec4');
  const S = Fn(() => {
    const p = uv().sub(0.5).mul(2),
      r = length(p).mul(R0).toVar(),
      dir = p.div(max(length(p), 0.001)),
      front = ra.x.mul(0.58).add(0.05);
    const n = texture(T.ripple, p.mul(0.21).add(ra.z)).rg.sub(0.5).toVar();
    const q = r.sub(front).add(n.x.mul(0.05)).toVar();
    const a = cos(q.mul(TAU / 0.078))
      .mul(exp(q.add(0.07).mul(q.add(0.07)).div(-0.0085)))
      .mul(n.y.mul(1.5).add(0.9))
      .mul(ra.y)
      .mul(smoothstep(1, 0.8, r.div(R0)));
    const s = vec2(dir.x, dir.y.negate()).mul(a).mul(0.34),
      v = normalize(positionWorld.sub(cameraPosition)).toVar();
    const flat = reflect(v, vec3(0, 1, 0)),
      bent = reflect(v, normalize(vec3(s.x, 1, s.y))).toVar();
    const up = vec3(bent.x, max(bent.y, 0.02), bent.z);
    const F = pow(clamp(v.y.add(1), 0, 1), 4).mul(0.75).add(0.22);
    const d = sky.radiance(normalize(up), float(3)).sub(sky.radiance(flat, float(3))).mul(F).mul(2.4).toVar();
    /* 물막 밑 모래가 물결의 비탈만큼 밝고 어두워진다 */
    const facing = dot(s, U.key.xz).mul(1.9).toVar();
    const glint = pow(max(dot(normalize(up), U.key), 0), 48).mul(0.5).mul(clamp(a.abs().mul(3), 0, 1));
    const dark = clamp(dot(max(d.negate(), 0), vec3(1.3)).add(max(a.negate(), 0).mul(0.3)), 0, 0.5);
    return vec4(
      max(d, 0).add(U.keyC.mul(glint)).add(U.keyC.mul(vec3(0.085, 0.082, 0.076)).mul(max(facing, 0))),
      clamp(dark.add(max(facing.negate(), 0).mul(0.62)), 0, 0.62),
    );
  })().toVar();
  rm.colorNode = S.rgb;
  rm.opacityNode = S.a;
  const rings = new InstancedMesh(rp.g, rm, NR);
  rings.instanceMatrix.setUsage(DynamicDrawUsage);
  rings.frustumCulled = false;
  rings.renderOrder = 1.5;
  C.scene.add(rings);

  /* 탄착 자국: 움푹한 그늘과 둘레로 밀려난 밝은 모래 */
  const np = impacts.length,
    pp = plane(np, 'aP'),
    pm = new MeshBasicNodeMaterial({ ...over, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    pa = attribute('aP', 'vec4');
  const K = Fn(() => {
    const p = uv().sub(0.5).mul(2),
      n = texture(T.ripple, p.mul(0.13).add(pa.y)).b.sub(0.5),
      r = length(p).add(n.mul(0.75)),
      on = step(pa.x, U.t);
    const pit = smoothstep(0.46, 0.06, r),
      rim = smoothstep(0.3, 0.5, r).mul(smoothstep(0.92, 0.56, r)),
      side = dot(normalize(p.add(0.0001)), vec2(U.key.x, U.key.z.negate())).mul(0.5).add(0.5);
    return vec4(
      vec3(0.105, 0.083, 0.055).mul(rim).mul(side).mul(on).mul(0.55),
      clamp(pit.mul(0.72).add(rim.mul(side.oneMinus()).mul(0.45)), 0, 0.8).mul(on),
    );
  })().toVar();
  pm.colorNode = K.rgb;
  pm.opacityNode = K.a;
  const pocks = new InstancedMesh(pp.g, pm, np);
  pocks.frustumCulled = false;
  pocks.renderOrder = 1;
  const rot = new Quaternion(),
    eu = new Euler(),
    at = new Vector3(),
    size = new Vector3();
  impacts.forEach((e, i) => {
    const h = 0.12,
      dx = Math.atan2(ground(e.x + h, e.z) - ground(e.x - h, e.z), 2 * h),
      dz = Math.atan2(ground(e.x, e.z + h) - ground(e.x, e.z - h), 2 * h);
    rot.setFromEuler(eu.set(-dz, 0, dx));
    size.set(0.15 + 0.07 * hash(i, 8), 1, 0.13 + 0.05 * hash(i, 9));
    pocks.setMatrixAt(i, M.compose(at.set(e.x, ground(e.x, e.z) + 0.012, e.z), rot, size));
    pp.a.setXYZW(i, e.t + 20, hash(i, 4), 0, 0);
  });
  C.scene.add(pocks);

  const splash = (e, age, g, w, P) => {
    /* 발이 물막을 때리면 낮은 왕관 모양으로, 깊은 물이면 더 높게 튄다 */
    const deep = Math.min(1, Math.max(0, w - g) / 0.25),
      base = Math.max(w, g),
      hard = 0.75 + 0.7 * e.run,
      n = Math.round(34 + 20 * deep);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + hash(j, e.t) * 0.5,
        h = hash(j + 3, e.t * 7),
        h2 = hash(j + 9, e.t * 3);
      const out = (0.35 + 1.15 * h) * hard,
        up = (0.7 + 1.25 * h2 + 0.9 * deep * h) * hard,
        y = 0.015 + up * age - G * age * age;
      if (y < 0) continue;
      const fwd = 0.35 * hard;
      const vx = Math.cos(a) * out + Math.cos(e.a) * fwd,
        vz = Math.sin(a) * out - Math.sin(e.a) * fwd;
      D.water(
        e.x + 0.09 * Math.cos(a) + vx * age,
        base + y,
        e.z + 0.09 * Math.sin(a) + vz * age,
        0.0012 + 0.0034 * hash(j, 5) * h,
        vx,
        up - 2 * G * age,
        vz,
      );
    }
    if (P && deep > 0.15 && age < 0.45)
      for (let j = 0; j < 6; j++) {
        const a = hash(j, e.t * 91) * TAU,
          r = 0.08 + 0.7 * age;
        P.put(
          e.x + Math.cos(a) * r,
          base + 0.03 + 1.3 * hash(j, e.t) * age - G * age * age,
          e.z + Math.sin(a) * r,
          0.05 + 0.2 * age,
          0.26 * deep * (1 - age / 0.45),
          a,
          1,
          0,
          0.8,
          0.84,
          0.87,
          0.8,
        );
      }
  };
  const kick = (e, age, g) => {
    for (let j = 0; j < 24; j++) {
      const h = hash(j, e.t * 71),
        h2 = hash(j + 20, e.t * 43),
        back = (0.2 + 1.5 * h) * (0.5 + e.run),
        up = (0.5 + 1.5 * h2) * (0.55 + 0.6 * e.run),
        y = 0.01 + up * age - G * age * age;
      if (y < 0) continue;
      const vx = -Math.cos(e.a) * back + (h2 - 0.5) * 0.9,
        vz = Math.sin(e.a) * back + (hash(j, e.t) - 0.5) * 0.9;
      D.sand(e.x + vx * age, g + y, e.z + vz * age, 0.0015 + 0.0042 * hash(j, 6) ** 2, vx, up, vz, 0.6 + 0.7 * h);
    }
  };
  return {
    hide() {
      rings.visible = pocks.visible = false;
      D.hide();
    },
    update(t, steps, ground, water, P, cast) {
      rings.visible = pocks.visible = true;
      D.begin();
      let n = 0;
      const ring = (x, y, z, age, k, seed) => {
        if (n >= NR || age < 0 || age > 1.05) return;
        rings.setMatrixAt(n, M.makeScale(R0, 1, R0).setPosition(x, y, z));
        rp.a.setXYZW(n++, age, k * ss(1.05, 0.12, age), seed, 0);
      };
      for (const e of steps) {
        const age = t - e.t;
        if (age < 0) break;
        if (age > 1.3 || e.end || Math.abs(e.x) > 9) continue;
        const g = ground(e.x, e.z),
          w = water(e.x, e.z),
          dep = w - g;
        if (dep > 0.75) continue;
        /* 물이 있거나 물막이 덮인 낮은 모래에서만 파문이 인다 */
        const film = dep > 0 ? 1 : ss(0.13, 0.02, g);
        if (film > 0.05) {
          const y = Math.max(w, g) + 0.011,
            s = hash(e.x, e.z);
          ring(e.x, y, e.z, age, film, s);
          ring(e.x + 0.05, y, e.z - 0.04, age - 0.24, film * 0.6, s + 0.3);
          if (age < 0.7) splash(e, age, g, w, P);
        }
        if (dep < 0.01 && age < 0.55) kick(e, age, g);
      }
      /* 젖은 옷과 배낭에서 떨어지는 물방울 */
      cast.forEach((a, i) => {
        if (i > 5) return;
        const wet = a.d.weather.wet,
          m = a.mesh.position;
        for (let k = 0; k < 7; k++) {
          const T0 = 0.75 + 0.5 * hash(i, k),
            q = t / T0 + hash(k, i + 9),
            cy = Math.floor(q),
            age = (q - cy) * T0;
          if (hash(cy, i * 7 + k) > wet) continue;
          const h0 = 0.34 + 0.62 * hash(k, i + 2),
            y = m.y + h0 - G * age * age,
            an = hash(k + 5, i) * TAU,
            x = m.x + Math.cos(an) * 0.19,
            z = m.z + Math.sin(an) * 0.17;
          if (y > Math.max(ground(x, z), water(x, z))) D.water(x, y, z, 0.0026, 0, -2 * G * age - 0.1, 0);
        }
      });
      rings.count = Math.max(1, n);
      if (!n) rp.a.setXYZW(0, 0, 0, 0, 0);
      rings.instanceMatrix.needsUpdate = rp.a.needsUpdate = true;

      /* 탄착: 예광 → 곧게 솟는 모래 기둥 → 부챗살 알갱이 → 낮은 먼지. 넷이 같은 때와 자리를 쓴다 */
      impacts.forEach((e, j) => {
        const age = t - e.t,
          { x, z } = e,
          g = ground(x, z);
        if (age < -0.05 || age > 1.5) return;
        if (age < 0) {
          const q = (u) => [x - 55 * u, g + 60 * u, z - 155 * u];
          C.K.put(q(-age + 0.022), q(-age), 0.012, 4, 1.6, 0.48, 0.9);
          return;
        }
        const wet = ss(0.3, 0.02, g),
          tone = 1 - 0.42 * wet,
          fade = 1 - age / 1.5;
        if (age < 0.6)
          for (let k = 0; k < 7; k++) {
            const v = 1.1 + k * 0.52 + 0.4 * hash(k, j),
              y = v * age - G * age * age;
            if (y < 0) continue;
            P.put(
              x + (hash(j, k) - 0.35) * age * (0.35 + 0.16 * k),
              g + 0.05 + y,
              z + (hash(k, j + 1) - 0.3) * age * (0.35 + 0.16 * k),
              0.05 + 0.13 * age + 0.006 * k,
              0.46 * ss(0.6, 0.08, age) * (0.6 + 0.6 * hash(k, j + 2)),
              j + k * 1.7,
              3,
              0,
              0.34 * tone,
              0.275 * tone,
              0.19 * tone,
              1.7,
            );
          }
        P.put(
          x + 0.5 * age,
          g + 0.12 + 0.22 * age,
          z + 0.3 * age,
          0.13 + 0.55 * age,
          0.3 * fade * fade * (1 - 0.6 * wet),
          j * 1.3,
          0,
          0,
          0.3,
          0.245,
          0.17,
          0.8,
        );
        if (age < 1)
          for (let k = 0; k < 46; k++) {
            const a = hash(k, j) * TAU,
              h = hash(k + 4, j),
              up = 1.4 + 3.3 * hash(k + 8, j),
              out = (0.15 + 0.62 * h) * (1 + up * 0.22),
              y = up * age - G * age * age;
            if (y < 0) continue;
            const vx = Math.cos(a) * out + 0.3,
              vz = Math.sin(a) * out + 0.42;
            (wet > 0.5 && k % 4 === 0 ? D.water : D.sand)(
              x + vx * age,
              g + y,
              z + vz * age,
              0.0024 + 0.0085 * h * h,
              vx,
              up - 2 * G * age,
              vz,
              (0.55 + 0.8 * h) * tone,
            );
          }
      });
      /* 포탄이 퍼 올린 젖은 흙덩이 */
      for (const [q, bx, bz, r, seed] of blasts) {
        const age = t - q;
        if (age < 0 || age > 2.4) continue;
        const g = ground(bx, bz);
        for (let k = 0; k < 90; k++) {
          const a = hash(k, seed) * TAU,
            h = hash(k + 2, seed),
            up = (3.5 + 8 * hash(k + 5, seed)) * (r / 3.4),
            out = 1 + 4.6 * h,
            y = 0.1 + up * age - G * age * age;
          if (y < 0) continue;
          const vx = Math.cos(a) * out,
            vz = Math.sin(a) * out;
          D.sand(
            bx + vx * age,
            g + y,
            bz + vz * age,
            0.018 + 0.062 * h * h,
            vx + Math.sin(age * 9 + k),
            up,
            vz,
            0.45 + 0.5 * hash(k, 3),
          );
        }
      }
      D.end();
    },
  };
}
