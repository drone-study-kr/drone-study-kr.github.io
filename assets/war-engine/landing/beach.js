/* 노르망디 1944년 6월 6일 아침: 해변으로 달리는 상륙정 → 문짝이 내려가고 물로 뛰어드는 병사들 → 모래톱을 질주해 장애물 뒤에 몸을 숨기고 절벽을 쏜다 */
import {
  HemisphereLight,
  SphereGeometry,
  CylinderGeometry,
  InstancedMesh,
  MeshStandardNodeMaterial,
  MeshBasicNodeMaterial,
  Matrix4,
  BufferAttribute,
} from 'three/webgpu';
import { smoothstep, vec3, vec4, float, output } from 'three/tsl';
import { mx, float_, glow, flash, shots } from '../src/scenes/kit.js';
import { field, terrain } from './ground.js';
import { plume, blaze, burst, column, tracer, muzzle, flak } from './fx.js';
import { attitude } from '../src/rigs.js';
import { blasts } from './effects.js';
import { squad, plan } from './men.js';
import { prints, casings } from './decals.js';
import { ss, lerp, clamp, rng, hash, fbm, add, norm, breath } from '../src/util.js';
const SH = -96,
  CUT = 3.8,
  CUT2 = 6.9;
export default {
  look: {
    sky: 'tex/sky-dawn.webp',
    env: 1.9,
    near: 0.45,
    shadow: 40,
    nb: 0.04,
    wind: 2.0,
    bloom: 0.34,
    fireL: 120,
    flashL: 300,
    aaa: { aoR: 0.55, aoK: 2.3, csLen: 0.5, aoFar: 60, smoke: 0.012, mist: 0.026, fogFar: 170, fogC: 0.6 },
    waves: [
      [46, 0.5, 96, 0.66],
      [29, 0.36, 124, 0.7],
      [18.5, 0.25, 78, 0.74],
      [12, 0.16, 112, 0.76],
      [7.8, 0.1, 88, 0.76],
      [5, 0.06, 136, 0.74],
      [3.2, 0.035, 66, 0.7],
      [2.1, 0.02, 108, 0.66],
    ],
    u: {
      skyK: 0.86,
      drift: 0,
      fogD: 0.0016,
      hazeH: 0.03,
      hazeT: [0.9, 0.97, 1.06],
      foam: 0.58,
      chop: 0.8,
      sss: [0.014, 0.034, 0.036],
      deep: [0.016, 0.026, 0.034],
      shal: [0.056, 0.058, 0.052],
      glit: 0.12,
      sunC: [0.25, 0.15, 0.08],
      exp: 1.06,
      sat: 0.98,
      ground: [0.03, 0.035, 0.04],
      groundK: 0.3,
      wet: 1,
      cloudV: 0.5,
      beach: [0, 1, SH, 1],
      beachL: 62,
      shoal: 0.09,
      surf: 0.3,
      fireK: 5.5,
      smokeFog: 0.6,
      vig: 0.72,
      warm: [1.0, 1.0, 1.02],
    },
  },
  async build(C) {
    const fill = new HemisphereLight(0xf2f7ff, 0x967a5e, 0.56);
    fill.layers.enable(C.SHIP);
    C.fill = fill;
    C.scene.add(fill);
    C.setSun([0.72, 0.24, 0.58], [1, 0.76, 0.58], 0.95, [0, 2, -6]);
    const r = rng(606),
      W = [1.9, -0.5];
    /* 포탄 구덩이 [x, 물가에서 잰 z, 반지름, 깊이] */
    const CR = [
        [6.3, -11.2, 1.7, 0.42],
        [-1.1, -6.1, 1.25, 0.26],
        [-6.4, -13.8, 2.2, 0.55],
        [12.5, -12, 2.0, 0.48],
        [2.2, -17.0, 2.5, 0.6],
        [-12, -6, 1.8, 0.42],
      ],
      pit = (x, z) =>
        CR.reduce((s, [a, b, R, D]) => {
          const r = Math.hypot(x - a, z - SH - b) / R;
          return r > 2
            ? s
            : s +
                (r < 1 ? -D * Math.pow(1 - r * r, 1.5) : 0) +
                0.34 * D * Math.exp(-Math.pow((r - 1.06) / 0.24, 2)) * (0.55 + 0.9 * fbm(x * 2.1, z * 2.1, 3)) +
                (r < 1.7 ? 0.3 * D * (fbm(x * 3.3 + 7, z * 3.3, 3) - 0.44) * ss(1.7, 0.9, r) : 0);
        }, 0);
    /* 모래톱 → 자갈 → 절벽 */
    const H0 = (x, z) => {
      const d = SH - z,
        cl =
          62 + 9 * Math.sin(x * 0.021 + 1) + 15 * (fbm(x * 0.02, 3) - 0.5) + 11 * (fbm(x * 0.075 + 5, 1) - 0.5),
        wall = ss(cl, cl + 16, d),
        n = fbm(x * 0.05, z * 0.05);
      if (d < 0) return d * 0.034 - 0.05;
      return (
        d * 0.028 -
        0.05 +
        0.3 * (fbm(x * 0.11, z * 0.11) - 0.45) * ss(4, 18, d) +
        2.6 * ss(cl - 20, cl, d) * n +
        wall * (27 + 9 * fbm(x * 0.016, 7) + 3.5 * (n - 0.5)) +
        7.5 * wall * (1 - wall) * 4 * (fbm(x * 0.09 + 2, d * 0.03) - 0.5) +
        3.2 * wall * (1 - wall) * 4 * (fbm(x * 0.31, d * 0.12 + 9) - 0.5) +
        7 * ss(cl, cl + 120, d) * n
      );
    };
    const rock = terrain(C, {
      bump: 1.7,
      a: { layer: 6, c: [0.245, 0.205, 0.145], tile: 6 },
      b: { layer: 6, c: [0.155, 0.125, 0.085], tile: 11 },
      mask: (f, m, n) => smoothstep(0.8, 0.62, n.y.add(m.sub(0.5).mul(0.25))),
      wet: (f, m, n, p) => smoothstep(2.1, 0.25, p.y.add(m.sub(0.5).mul(1.6))).mul(smoothstep(0.7, 0.95, n.y)),
    });
    /* 가까이 보는 모래톱은 17cm 간격의 촘촘한 땅을 따로 깐다. 그 자리의 먼 땅은 조금 내려 둔다 */
    const fine = !!C.U.a0,
      X0 = -26,
      X1 = 26,
      Z0 = SH - 22,
      Z1 = SH + 9,
      inn = (x, z, m) =>
        ss(X0 + m, X0 + m + 1.5, x) *
        ss(X1 - m, X1 - m - 1.5, x) *
        ss(Z0 + m, Z0 + m + 1.5, z) *
        ss(Z1 - m, Z1 - m - 1.5, z),
      H1 = (x, z) => H0(x, z) + pit(x, z) + 0.02 * (fbm(x * 1.3, z * 1.3, 3) - 0.45),
      NX = 306,
      NZ = 182,
      HG = fine ? new Float32Array((NX + 1) * (NZ + 1)) : null;
    /* 땅 높이는 한 번만 셈해 표에 두고, 땅 그림과 발 IK 가 같은 표를 읽는다: 보이는 땅과 딛는 땅이 똑같다 */ if (
      HG
    )
      for (let j = 0; j <= NZ; j++)
        for (let i = 0; i <= NX; i++) {
          const x = lerp(X0, X1, i / NX),
            z = lerp(Z0, Z1, j / NZ);
          HG[j * (NX + 1) + i] = H1(x, z);
        }
    const H = HG
      ? (x, z) => {
          const u = ((x - X0) / (X1 - X0)) * NX,
            v = ((z - Z0) / (Z1 - Z0)) * NZ;
          if (!(u >= 0 && v >= 0 && u < NX && v < NZ)) return H0(x, z);
          const i = u | 0,
            j = v | 0,
            a = u - i,
            b = v - j,
            k = j * (NX + 1) + i,
            h = HG;
          /* 네모 칸을 나누는 두 삼각형 가운데 그 점이 든 쪽 */ return a + b < 1
            ? h[k] + (h[k + 1] - h[k]) * a + (h[k + NX + 1] - h[k]) * b
            : h[k + NX + 2] + (h[k + NX + 1] - h[k + NX + 2]) * (1 - a) + (h[k + 1] - h[k + NX + 2]) * (1 - b);
        }
      : H0;
    const burn = [
      [-4.6, -15.2, 2.6, 8.15 + 20],
      [6.3, -11.2, 2.3, 0],
      [-6.4, -13.8, 3.0, 0],
      [2.2, -17, 3.3, 0],
      [12.5, -12, 2.6, 0],
    ].map((q) => [q[0], SH + q[1], q[2], q[3]]);
    if (fine) {
      const sand = terrain(C, {
        bump: 1.35,
        flat: 1,
        a: { layer: 6, c: [0.265, 0.218, 0.152], tile: 3.1 },
        b: { layer: 6, c: [0.165, 0.135, 0.095], tile: 7 },
        mask: (f, m) => smoothstep(0.42, 0.62, m.add(f.sub(0.5))),
        wet: (f, m, n, p) => smoothstep(0.66, 0.16, p.y.add(m.sub(0.5).mul(0.5))),
        shore: { z: SH, run: 3.2, amp: 1.5, burn, mirror: C.sea.mirror, haze: C.sky.horizon },
      });
      const near = field(
          X0,
          X1,
          Z0,
          Z1,
          NX,
          NZ,
          (x, z) => H(x, z) + 0.02 * inn(x, z, 0) - 0.16 * (1 - inn(x, z, 0)),
          sand,
        );
      /* 병사(-3) → 가까운 모래(-1) → 먼 땅(0): 앞을 먼저 그려 가려질 화소를 셈하지 않는다 */
      near.renderOrder = -1;
      C.scene.add(near);
    }
    C.scene.add(
      field(
        -300,
        300,
        SH - 210,
        SH + 40,
        300,
        210,
        (x, z) => H0(x, z) - (fine ? 0.8 * inn(x, z, 1.2) : 0),
        rock,
        (u, v) => [
          0.5 + (Math.sign(u - 0.5) * Math.pow(Math.abs(u * 2 - 1), 1.35)) / 2,
          1 - Math.pow(1 - v, 0.85),
        ],
      ),
    );
    /* 장애물 */
    const ob = (n, L, o) =>
      C.inst(
        'obstacles',
        n,
        L.map((q) => mx(q[0], H(q[0], q[1]) - 0.12, q[1], q[2], q[3] || 1, q[4] || 0, q[5] || 0)),
        o,
      );
    const hg = [];
    for (let i = 0; i < 46; i++) {
      const row = i % 3,
        x = -74 + (i / 46) * 150 + (r() - 0.5) * 3,
        z = SH + 7 - row * 9.5 + (r() - 0.5) * 3;
      if ((Math.abs(x - 2) < 5.2 && row < 2) || (Math.abs(x) < 10.5 && z < SH + 3)) continue;
      hg.push([x, z, r() * 6, 1 + r() * 0.15, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2]);
    }
    hg.push([14.8, SH - 6, 4, 1.1], [-14.5, SH - 9, 5, 1.1]);
    await ob('hedgehog', hg);
    const near = [
        [-7.6, SH - 8.2, 0.7, 1.12],
        [7.0, SH - 7.4, 2.3, 1.12],
      ].concat([
        [-0.48, SH - 9.4, 1.5, 1.15, 0.06],
        [3.9, SH - 11.4, 0.2, 1.12, 0, 0.08],
        [-3.2, SH - 10.6, 2.9, 1.15],
      ]),
      hn = await ob('hedgehog', near, {
        ship: 1,
        mat: C.mat('rust', { wet: 1, tint: vec3(1.25, 1.02, 0.86), bump: 0.9 }),
      });
    hn.userData.mirror = 1;
    const st = [];
    for (let i = 0; i < 22; i++)
      st.push([-80 + i * 7.6 + (r() - 0.5) * 3, SH + 15 + (r() - 0.5) * 5, -Math.PI / 2 + (r() - 0.5) * 0.3]);
    await ob(
      'stake',
      st.filter((q) => Math.abs(q[0] - 2) > 6),
    );
    await ob('gate', [
      [-34, SH + 3, -1.6],
      [30, SH + 2, -1.5],
      [52, SH + 4, -1.7],
      [-58, SH + 2, -1.5],
    ]);
    /* 벙커 */
    const bk = [
      [-27, 1.6, -1.25],
      [40, 1.6, -1.9],
      [92, 1.4, -2.0],
      [-98, 1.4, -1.2],
    ].map(([x, s, a]) => {
      let z = SH - 50;
      while (H(x, z) < 19 && z > SH - 130) z -= 1;
      return [x, H(x, z) - 2.2, z + 4.5, a, s];
    });
    /* 원래 모형의 모래주머니 줄은 평지 기준이라 가파른 절벽에서는 허공에 매달린 사슬처럼 보인다. 이 장면에서만 뺀다 */
    {
      const g = (await C.model('bunker')).parts.body,
        P = g.attributes.position,
        I = g.index.array,
        keep = [];
      for (let k = 0; k < I.length; k += 3)
        if (!(P.getZ(I[k]) > 7.8 || (P.getX(I[k]) > 4.3 && Math.abs(P.getZ(I[k])) > 4)))
          keep.push(I[k], I[k + 1], I[k + 2]);
      g.setIndex(new BufferAttribute(new Uint32Array(keep), 1));
    }
    for (const b of bk)
      await C.inst('bunker', 'body', [mx(b[0], b[1], b[2], b[3], b[4])], {
        mat: C.mat('bunk', { wet: 0, tint: vec3(1.5, 1.46, 1.38) }),
      });
    const mz = bk.map((b) => {
      const v = new C.THREE.Vector3(3.3, 2.05, 0).applyMatrix4(mx(b[0], b[1], b[2], b[3], b[4]));
      return { p: v.toArray(), d: [Math.cos(b[3]), -0.1, -Math.sin(b[3])], t: [b[0], b[1] + 6.2 * b[4], b[2]] };
    });
    /* 상륙정과 병사 */
    const men = C.mat('men', { vary: 1, wet: 0.7 }),
      B = [],
      load = async (g, hi) => {
        const m = g.userData.model.meta;
        await C.inst(
          'soldiers',
          hi ? 'usC' : 'usF',
          m.seats.map((q, i) => mx(q[0], q[1], q[2], (hash(i, 7) - 0.5) * 0.5, 1)),
          { mat: men, to: g, ship: 0 },
        );
        await C.inst('soldiers', 'ukB', [mx(-5.05, 0.1, 0.85, 0)], { mat: men, to: g });
      };
    for (let i = 0; i < 7; i++) {
      const g = await C.add('lcvp', { ship: 1 });
      g.userData.mirror = 1;
      await load(g, i < 2);
      B.push(g);
    }
    const L5 = await C.add('lcvp', { ship: 1 });
    L5.userData.mirror = 1;
    await C.inst(
      'soldiers',
      'usC',
      L5.userData.model.meta.seats
        .filter((q) => q[0] < -0.6)
        .slice(0, 10)
        .map((q) => mx(q[0], q[1], q[2], 0)),
      { mat: men, to: L5 },
    );
    /* 물가에 얹힌 상륙정: 문짝 경첩의 높이와 땅에 닿는 끝. 병사는 문짝도 땅으로 딛는다 */
    const BX = 2.0,
      BZ = SH + 10.5,
      BY = 0.28,
      TR = 0.02,
      hy = BY + 0.18 + 4.98 * TR,
      hz = BZ - 4.98,
      rl = 1.86,
      ry = H(BX, hz - 1.75),
      rd = Math.asin(clamp((hy - ry) / rl, 0, 0.8)),
      re = hz - rl * Math.cos(rd);
    const G = (x, z) => {
      const h = H(x, z) + (fine ? 0.02 : 0);
      if (Math.abs(x - BX) > 1.34 || z < re - 0.05) return h;
      return z > hz ? hy + (z - hz) * -TR : Math.max(h, lerp(hy, ry + 0.05, (hz - z) / (hz - re)));
    };
    const wl = (t) => (x, z) => C.sea.height(x, z, t + 40) * lerp(0.09, 1, clamp((z - SH) / 62));
    /* 병사: 출발 [x, z] · 떠나는 때 · 몸을 숨기는 자리 [x, z, 방향] · 자세 · 쏘기 시작 */
    const Y = Math.PI / 2,
      go = (from, t0, to, pose, o = {}) => {
        const e = [to[0], SH + to[1]],
          S0 = [from[0], SH + from[1]],
          via = (o.via || []).map((q) => [q[0], SH + q[1]]),
          P0 = [S0, ...(Math.abs(S0[0] - BX) < 1.4 && from[1] > 3 ? [[S0[0], re - 0.6]] : []), ...via, e],
          len = P0.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - P0[i - 1][0], q[1] - P0[i - 1][1]) : 0), 0),
          vw = o.vw || 1.9,
          vr = o.vr || 4.0,
          dw = Math.max(0.01, Math.min(len - 1.5, from[1] - 0.4)),
          tw = Math.max(0.5, dw / vw + 0.25),
          t1 = t0 + tw + Math.max(0.9, (len - dw) / vr + 0.55),
          wade = (t) =>
            ss(t0 - 0.2, t0 + 0.5, t) * (1 - ss(t0 + tw - 0.2, t0 + tw + 0.5, t)) * (from[1] > 1 ? 1 : 0),
          yaw = Y + (to[2] || 0),
          f = {
            kneel: { L: [0.37, -0.13], R: [-0.47, 0.13, -0.12] },
            crouch: { L: [0.16, -0.13], R: [-0.2, 0.13] },
            prone: { L: [-1.03, -0.24, 0.5], R: [-1.0, 0.26, -0.5] },
          }[pose],
          n = o.n == null ? 9 : o.n,
          hit = [];
        let h = t1 + (o.w || (pose === 'prone' ? 1.0 : 0.75));
        for (let i = 0; i < n; i++) {
          hit.push(h);
          h += 0.3 + 0.42 * hash(i, e[0] * 7.3);
        }
        return {
          plan: plan({
            path: P0,
            v: [
              [t0, from[1] > 1 ? 0 : vr],
              [t0 + 0.5, vw],
              [t0 + tw, vw],
              [t0 + tw + 0.6, vr],
              [t1 - 0.55, vr],
              [t1, 0.15],
            ],
            ph: hash(from[0], 3),
            wade,
            end: { x: e[0], z: e[1], yaw, low: pose === 'prone', ...f },
          }),
          wade,
          pose,
          up: o.up == null ? 0.2 : o.up,
          hit: pose === 'crouch' ? null : hit,
          kit: o.kit,
        };
      };
    C.groundAt = G;
    const SQ = await squad(C, [
      /* 문짝에서 */ go([1.5, 6.2], 1.5, [1.55, -8.15, 0.05], 'kneel', { via: [[1.4, 1.2]] }),
      go([2.6, 6.5], 1.8, [4.45, -10.1, 0.12], 'kneel', { via: [[3.0, 0.6]] }),
      go([1.3, 7.7], 2.45, [0.35, -8.3, -0.25], 'crouch', { via: [[0.9, 0.8]] }),
      go([2.7, 8.0], 2.85, [2.95, -10.0, -0.06], 'prone', { via: [[2.9, 0.4]] }),
      go([1.6, 9.0], 3.5, [-2.75, -9.35, 0.1], 'kneel', { via: [[0.6, 0.2]] }),
      go([2.5, 9.4], 3.9, [-1.55, -8.55, -0.1], 'crouch', { via: [[0.1, 0.3]] }),
      /* 옆 배에서 이미 내린 이들 */ go([-5.4, 4.2], 1.9, [-3.75, -9.5, -0.1], 'crouch'),
      go([-3.4, 6.6], 2.2, [-7.1, -7.05, 0.2], 'kneel'),
      go([6.9, 4.4], 2.3, [6.55, -6.35, 0.25], 'kneel', { vr: 3.5, w: 0.6 }),
      go([8.5, -5.7], 4.55, [8.5, -0.6, 0.0], 'crouch', { vr: 1.1, vw: 1.05 }),
      go([-9.2, 3.0], 2.6, [-8.2, -7.2, -0.15], 'crouch'),
      go([11.4, 2.6], 3.2, [12.3, -10.1, 0.1], 'prone'),
      /* 먼저 닿아 엎드린 이들 */ go([-1.4, 0.8], 0.2, [-0.9, -12.2, 0.08], 'prone', { n: 16 }),
      go([6.9, 0.6], 0.1, [6.9, -12.55, -0.05], 'prone', { n: 16 }),
      go([-6.5, 0.4], 0.0, [-5.6, -12.4, 0.1], 'prone', { n: 14 }),
      go([14, 0.4], 0.3, [14.7, -4.9, 0.1], 'kneel', { n: 12 }),
    ]);
    C.men = SQ;
    /* 발자국: 이 장면에서 찍히는 것 + 먼저 지나간 이들의 것 */
    if (fine && !C.off.includes('decal')) {
      const gr = (x, z) => {
          const e = 0.09;
          return {
            dx: Math.atan2(H(x + e, z) - H(x - e, z), 2 * e),
            dz: Math.atan2(H(x, z + e) - H(x, z - e), 2 * e),
          };
        },
        P = SQ.steps
          .filter((e) => H(e.x, e.z) > -0.01 && Math.abs(e.x) < 13)
          .map((e) => ({
            x: e.x,
            y: G(e.x, e.z),
            z: e.z,
            a: e.a,
            t: e.t,
            j: e.j,
            w: ss(0.55, 0.05, H(e.x, e.z)),
            k: 1,
            ...gr(e.x, e.z),
          }));
      for (let q = 0; q < 7; q++) {
        let x = -9 + q * 2.9 + r() * 1.6,
          z = SH - 0.6 - r() * 2,
          a = Y + (r() - 0.5) * 0.5;
        for (let i = 0; i < 15; i++) {
          const k = i % 2 ? 1 : -1;
          a += (r() - 0.5) * 0.16;
          x += Math.cos(a) * 0.78;
          z -= Math.sin(a) * 0.78;
          const px = x + Math.sin(a) * 0.09 * k,
            pz = z + Math.cos(a) * 0.09 * k;
          P.push({
            x: px,
            y: G(px, pz),
            z: pz,
            a: a - k * 0.1,
            t: -99,
            j: k > 0 ? 1 : 0,
            w: ss(0.55, 0.05, H(px, pz)),
            k: 0.62,
            ...gr(px, pz),
          });
        }
      }
      prints(C, P);
    }
    const BR =
      fine && !C.off.includes('decal')
        ? casings(
            C,
            150,
            Array.from({ length: 42 }, (_, i) =>
              [
                [6.9, -6.0],
                [7.4, -12.1],
                [-0.4, -11.9],
                [4.9, -9.8],
                [2.0, -7.9],
                [-5.1, -12.0],
              ][i % 6].map((v, k) => v + (r() - 0.35) * 0.9 + (k ? SH : 0)),
            ),
            H,
          )
        : null;
    const rn = 7,
      rm = await C.inst(
        'soldiers',
        'usR',
        Array.from({ length: rn }, (_, i) => {
          const x = -40 + i * 13,
            z = SH - 8 - hash(i, 1) * 20;
          return mx(x, H(x, z), z, Y);
        }),
        { mat: men },
      );
    await C.inst(
      'soldiers',
      'usP',
      [[-15.8, SH - 10.8]].map((q) => mx(q[0], H(q[0], q[1]) + 0.02, q[1], Y + (r() - 0.5) * 0.5)),
      { mat: men },
    );
    const D1 = await C.add('destroyer', { ship: 1, shadow: false }),
      D2 = await C.add('destroyer', { ship: 1, shadow: false });
    [D1, D2].forEach((g) => {
      g.userData.mirror = 1;
    });

    /* 함대: 앞의 두 척과 같은 모형을 줄지어 세운다. 이름 있는 배의 고증이 아니라 대형을 보여 주는 모식이다 */
    const FLEET = [
      [64, 92, 1.56],
      [-58, 124, 1.54],
      [118, 168, 1.6],
      [6, 196, 1.55],
      [-128, 214, 1.52],
      [62, 276, 1.57],
      [-44, 318, 1.55],
      [172, 300, 1.6],
      [-196, 356, 1.5],
    ];
    const fleet = [];
    for (let i = 0; i < FLEET.length; i++) {
      const g = await C.add('destroyer', { ship: 1, shadow: false });
      g.userData.mirror = i < 4;
      g.visible = false;
      fleet.push(g);
    }
    /* 저공 폭격을 막던 방공 기구와 줄 */
    const BAL = [
        [22, 40, 30],
        [-30, 47, 78],
        [84, 55, 112],
        [-96, 52, 150],
        [30, 62, 190],
        [-20, 66, 262],
        [132, 64, 232],
      ],
      bg = new SphereGeometry(1, 20, 14),
      bp = bg.attributes.position;
    for (let k = 0; k < bp.count; k++) {
      const x = bp.getX(k),
        taper = 1 - 0.34 * ss(0.1, 1, x);
      bp.setXYZ(k, x * 4.6, bp.getY(k) * 1.75 * taper, bp.getZ(k) * 1.75 * taper);
    }
    bg.computeVertexNormals();
    const bm0 = new MeshStandardNodeMaterial();
    bm0.colorNode = vec3(0.3, 0.32, 0.33);
    bm0.roughnessNode = float(0.5);
    bm0.metalnessNode = float(0.25);
    bm0.outputNode = vec4(output.rgb, C.U.oa);
    const fin = new SphereGeometry(1, 10, 8);
    fin.scale(1.5, 1.35, 0.3);
    const line = new CylinderGeometry(0.035, 0.035, 1, 4),
      lm0 = new MeshBasicNodeMaterial();
    lm0.colorNode = vec3(0.012, 0.014, 0.016);
    const bodies = new InstancedMesh(bg, bm0, BAL.length),
      fins = new InstancedMesh(fin, bm0, BAL.length * 3),
      ropes = new InstancedMesh(line, lm0, BAL.length),
      sky0 = [bodies, fins, ropes],
      bq = new Matrix4();
    BAL.forEach(([x, y, z], i) => {
      const yaw = 1.5 + 0.2 * hash(i, 2);
      bodies.setMatrixAt(i, mx(x, y, z, yaw, 1, 0, 0.08));
      for (let k = 0; k < 3; k++) {
        const roll = (k * Math.PI * 2) / 3 + Math.PI / 2,
          m = mx(x, y, z, yaw, 1, 0, 0.08);
        bq.makeRotationX(-roll).setPosition(-4.3, Math.sin(roll) * 1.35, Math.cos(roll) * 1.35);
        fins.setMatrixAt(i * 3 + k, m.multiply(bq.multiply(new Matrix4().makeRotationX(Math.PI / 2))));
      }
      ropes.setMatrixAt(i, new Matrix4().makeScale(1, y - 4, 1).setPosition(x, (y + 2) / 2, z));
    });
    sky0.forEach((m) => {
      m.frustumCulled = m.castShadow = m.visible = false;
      C.scene.add(m);
    });

    const lights = [0, 1, 2].map(() =>
      C.beam({ len: 420, r0: 0.55, r1: 10, c: [0.55, 0.62, 0.72], fall: -2.0 }),
    );
    const sh = [
        [1.7, 0.6],
        [4.0, 0.6],
        [6.2, 0.6],
        [7.9, 0.6],
      ],
      camA = shots(
        [
          [
            0,
            CUT,
            [[-6.6, 3.0, 11.5], [9.5, 5.2, -40], 52, 0.014],
            [[-7.1, 3.3, -13.6], [12.5, 7.2, -66], 49, -0.01],
          ],
        ],
        sh,
      ),
      camB = shots(
        [
          [
            CUT,
            CUT2,
            [[-2.7, 0.62, SH - 4.4], [1.9, 1.02, SH + 4.5], 39, -0.008],
            [[-2.1, 0.74, SH - 5.4], [2.3, 0.98, SH + 3.0], 36, 0.006],
          ],
          [
            CUT2,
            11,
            [[5.1, 1.3, SH - 2.3], [1.1, 0.72, SH - 11], 43, 0.006],
            [[4.3, 1.08, SH - 3.4], [0.7, 0.98, SH - 12], 38, -0.006],
          ],
        ],
        sh,
      );
    let side = null;
    return {
      camera: (t) => {
        if (t < CUT) {
          const c = camA(t);
          c.p[1] += C.sea.low(c.p[0], c.p[2], t + 40) * 0.14;
          return c;
        }
        const c = camB(t);
        c.p[1] += H(c.p[0], c.p[2]);
        return c;
      },
      update(t, u, eye) {
        const { P, K: S, sea } = C,
          A = C.landing ? false : t < CUT,
          shot = A ? 0 : t < CUT2 ? 1 : 2;
        if (shot !== side) {
          side = shot;
          C.setSun(
            [
              [0.72, 0.24, 0.58],
              [0.74, 0.3, 0.34],
              [0.66, 0.34, -0.52],
            ][shot],
            [1, 0.76, 0.58],
            [0.95, 1.45, 2.0][shot],
            [
              [0, 2, -12],
              [1, 1, SH],
              [2, 1, SH - 10],
            ][shot],
            1,
            shot ? 0.42 : 1,
          );
        }
        const V = 5.2,
          yw = Math.PI / 2,
          put = (g, i, x, z, a, o) =>
            float_(C, g, i, x, z, a, t, { speed: 1.35, decay: 0.2, y: 0.12, trim: 0.045, ...o });
        /* 절벽 쪽(-z)으로 달린다 */
        const LX = [
          [3.0, 1.5, 0.03],
          [-15, -23, -0.05],
          [19, -34, 0.05],
          [-37, -9, 0],
          [40, -18, 0.04],
          [-46, -36, 0],
          [56, -44, 0.03],
        ];
        B.forEach((g, i) => {
          const q = LX[i],
            z = A ? q[1] - t * V : SH + 26 + [22, 26, 46, 70, 58, 96, 88][i] - (t - CUT) * 4.6,
            x = A ? q[0] : [-26, 20, 37, -14, -48, 58, 6][i];
          const hull = C.convoy ? (i < 2 ? i : -1) : A ? (i < 4 ? i : -1) : i < 3 ? i + 1 : -1;
          put(g, hull, x, z, yw + q[2]);
        });
        if (A) {
          put(L5, -1, 2.0, SH + 14, yw, { speed: 0.5, trim: 0.05, y: 0.02, still: 0.25 });
          L5.ramp.rotation.z = -1.55;
        } else {
          L5.position.set(BX, BY, BZ);
          attitude(L5, yw, TR, 0);
          sea.hull(0, BX, BZ, yw, L5.userData.model.meta.L, L5.userData.model.meta.B, 0.5, 0.2);
          L5.ramp.rotation.z = lerp(-0.04, -Math.PI / 2 - rd, ss(1, 1.6, t));
        }
        D1.visible = D2.visible = true;
        float_(
          C,
          D1,
          C.convoy ? 3 : -1,
          C.convoy ? 24 : A ? 240 : -70,
          C.convoy ? 44 - t * 4 : A ? 190 : SH + 330,
          C.convoy ? 1.55 : A ? 2.6 : 0.25,
          t,
          { h: 0.5 },
        );
        float_(
          C,
          D2,
          C.convoy ? 4 : -1,
          C.convoy ? -30 : A ? -260 : 120,
          C.convoy ? 66 - t * 4 : A ? 130 : SH + 410,
          C.convoy ? 1.53 : A ? 0.4 : 3.0,
          t,
          { h: 0.5, speed: C.convoy ? 1 : 0, decay: 0.3 },
        );
        fleet.forEach((g, i) => {
          g.visible = !!C.convoy;
          if (C.convoy)
            float_(C, g, i ? -1 : 2, FLEET[i][0], FLEET[i][1] - t * 4, FLEET[i][2], t, {
              h: 0.5,
              speed: 1,
              decay: 0.3,
            });
        });
        sky0.forEach((m) => (m.visible = !!C.convoy));
        /* 뱃머리 물보라 */
        const spray = (g, k, sc) => {
          for (let i = 0; i < (C.lite ? 20 : 44) * sc; i++) {
            const T = 0.8 + hash(i, k) * 0.6,
              q = t / T + hash(i, k + 3),
              cy = Math.floor(q),
              a = (q - cy) * T,
              h = hash(i + cy * 17.3, k),
              h2 = hash(i * 3.3 + cy * 7.7, k),
              sd = h < 0.5 ? -1 : 1,
              g0 = g.position,
              po = 0.45 + 0.55 * Math.pow(Math.sin((t - a) * 2.3 + k) * 0.5 + 0.5, 1.5),
              vy = (2.2 + h2 * 4.4) * po,
              vx = sd * (1.4 + hash(i + cy, 5) * 3.4) * po,
              x = g0.x + sd * (1.25 + hash(i, 9) * 0.4) + vx * a + W[0] * a * a * 0.6,
              y = 0.55 + vy * a - 4.9 * a * a,
              z = g0.z - 4.6 + hash(i, 6) * 2.2 + a * 1.4;
            if (y < -0.3) continue;
            P.put(
              x,
              y + g0.y,
              z,
              0.28 + a * 1.15,
              0.52 * po * (1 - a / T) * Math.min(1, a * 14),
              h * 5 + h2,
              1,
              0,
              0.82,
              0.85,
              0.88,
              1.1,
            );
          }
        };
        B.forEach((g, i) => {
          if (A ? i < 5 : i < 4) spray(g, i * 3 + 1, i ? 0.55 : 1);
        });
        if (C.convoy)
          [D1, D2, fleet[0]].forEach((g, j) => {
            const L = g.userData.model.meta.L;
            for (let i = 0; i < 46; i++) {
              const T = 1.5,
                q = t / T + hash(i, j + 40),
                a = (q - Math.floor(q)) * T,
                sd = i % 2 ? 1 : -1,
                h = hash(i, j + 3);
              P.put(
                g.position.x + sd * (0.8 + a * (2.2 + 2 * h)),
                0.5 + (2.4 + 2.6 * h) * a - 2.6 * a * a,
                g.position.z - L * 0.98 + a * (5 + 3 * h),
                0.7 + 1.5 * a,
                0.42 * (1 - a / T) * Math.min(1, a * 8),
                h * 9,
                1,
                0,
                0.8,
                0.84,
                0.87,
                0.9,
              );
            }
          });
        /* 서치라이트와 벙커 */
        lights.forEach((b, i) => {
          const m = mz[i],
            w = Math.sin(t * 0.42 + i * 2.1),
            a = A
              ? [
                  [0.2 + 0.14 * w, -0.055, 1],
                  [-0.3 + 0.2 * w, -0.05, 1],
                  [-0.62 + 0.15 * w, 0.02, 1],
                ][i]
              : [
                  [0.34 + 0.12 * w, -0.07, 1],
                  [-0.28 + 0.14 * w, -0.07, 1],
                  [-0.8 + 0.1 * w, 0.0, 1],
                ][i];
          b.userData.aim(m.t, a);
          b.visible = !C.convoy;
          b.userData.I.value = (A ? 0.032 : 0.27) * (1 + 0.4 * breath(t, i));
          S.put(add(m.t, [0, 0, 0.3]), add(m.t, [0, 0.05, 1]), 0.75, 5, 5.4, 6.2, 0.9);
        });
        let f = 0,
          fp = [0, 2, 0];
        const fl = (v, p) => {
          if (v > f) {
            f = v;
            fp = p;
          }
        };
        [
          [0.5, 0],
          [2.3, 1],
          [3.6, 0],
          [4.6, 2],
          [6.0, 1],
          [7.2, 0],
          [9.1, 1],
        ].forEach(([q, i]) =>
          fl(muzzle(P, S, t, { t: q, at: mz[i].p, dir: mz[i].d, r: 3.4, wind: W }), add(mz[i].p, mz[i].d, 3)),
        );
        const mg = (i, to, q) =>
          !C.convoy &&
          tracer(S, t, {
            from: add(mz[i].p, [0, 3.2, 0]),
            to,
            a: -9,
            b: 99,
            v: 190,
            len: 7,
            w: 0.022,
            c: [5, 1.35, 0.42],
            sp: 0.03,
            ...q,
          });
        if (A) {
          mg(0, [-4, 0.6, 4 - t * V], { rate: t % 1.6 < 1.05 ? 12 : 0.01, seed: 1 });
          mg(1, [14, 0.6, -10 - t * V], { rate: (t + 0.6) % 1.9 < 1.2 ? 12 : 0.01, seed: 2 });
          mg(0, [-26, 0.4, -12], { rate: (t + 0.9) % 1.7 < 0.8 ? 10 : 0.01, seed: 3 });
          mg(2, [40, 0.4, -40], { rate: 8, seed: 5 });
        } else {
          mg(0, [7, 0.5, SH + 6], { rate: t % 1.5 < 1 ? 12 : 0.01, seed: 1 });
          mg(1, [-6, 0.5, SH + 8], { rate: (t + 0.7) % 1.6 < 1 ? 12 : 0.01, seed: 2 });
          mg(0, [-22, 0.5, SH + 26], { rate: 7, seed: 4 });
        }
        /* 총탄이 튀긴 물 */
        for (let i = 0; i < (C.convoy ? 0 : 26); i++) {
          const q = t * 1.5 + i * 0.37,
            cy = Math.floor(q),
            a = (q - cy) / 1.5,
            h = hash(i, cy),
            h2 = hash(i + 50, cy),
            x = A ? -16 + h * 34 : -14 + h * 34,
            z = A ? 6 - t * V - h2 * 26 : SH + 3 + h2 * 20;
          if (a < 0.55)
            P.put(
              x,
              sea.height(x, z, t + 40) + 0.9 * Math.sin(a * 5.7),
              z,
              0.22 + a * 0.6,
              0.6 * (1 - a / 0.55),
              h * 7,
              1,
              0,
              0.85,
              0.87,
              0.9,
              2.3,
            );
        }
        /* 포탄: 물기둥과 모래 폭발 */
        const co = (q, x, z, h, s) => {
          if (C.convoy) return;
          column(P, t, { t: q, at: [x, 0, z], h, n: 40, wind: W, seed: s });
        };
        if (A) {
          co(-0.9, -19, -34, 15, 2);
          co(0.9, 12, -37, 16, 3);
          co(1.7, -5.5, -24, 17, 4);
          co(3.1, 27, -62, 15, 5);
          co(4.0, -16, -62, 19, 6);
          co(2.5, -34, -50, 14, 7);
        } else {
          co(4.2, -18, SH + 34, 13, 8);
          co(6.2, 12.5, SH + 19, 15, 9);
          co(7.9, -11.5, SH + 23, 14, 10);
          co(9.0, 30, SH + 36, 14, 11);
        }
        if (shot === 2) {
          blaze(P, t, { at: [-13, H(-13, SH - 17) + 0.3, SH - 17], n: 12, w: 2.6, h: 3.4, s: 1.2, seed: 21 });
          plume(P, t + 25, {
            at: [-13, 1.6, SH - 17],
            n: 18,
            life: 11,
            rise: 2.6,
            s0: 1.1,
            s1: 7,
            wind: W,
            seed: 19,
            a: 0.8,
            w: 1.6,
            c: [0.026, 0.025, 0.025],
            fire: 1,
            fh: 0.12,
          });
          glow(C, [-13, 2.4, SH - 16.5], 0.5 * (1 + breath(t, 2)));
        }
        const bm = (q, x, z, R, s, o) =>
          fl(
            burst(P, S, t, {
              t: q,
              at: [x, H(x, z) + 0.4, z],
              r: R,
              n: 20,
              dur: 5.5,
              wind: W,
              seed: s,
              dirt: 22,
              dc: [0.16, 0.13, 0.09],
              c: [0.12, 0.105, 0.085],
              heat: 0.9,
              floor: -0.5,
              ...o,
            }) * 0.8,
            [x, H(x, z) + 3, z],
          );
        if (A) {
          bm(0.2, -8, SH - 24, 5, 21);
          bm(1.9, 22, SH - 34, 6, 22);
          bm(3.3, -38, SH - 30, 6, 23);
          bm(4.3, 5, SH - 20, 5, 24);
          bm(2.9, -40, SH - 62, 7, 25);
        } else {
          for (const [q, x, z, r, id] of blasts) bm(q, x, z, r, id, id === 34 ? { dirt: 34, sparks: 40, heat: 0.66 } : {});
        }
        /* 해변의 불과 연기 */
        plume(P, t + 30, {
          at: [-52, 3, SH - 30],
          n: C.lite ? 14 : 26,
          life: 17,
          rise: 3.4,
          s0: 2.6,
          s1: 15,
          wind: W,
          seed: 3,
          a: 0.85,
          w: 3,
          c: [0.026, 0.025, 0.025],
          fire: 1,
          fh: 0.1,
        });
        blaze(P, t, { at: [-52, 2.4, SH - 30], n: 9, w: 4, h: 5, s: 2, seed: 5 });
        plume(P, t + 20, {
          at: [58, bk[1][1] + 2, SH - 78],
          n: C.lite ? 12 : 22,
          life: 18,
          rise: 3.2,
          s0: 3,
          s1: 17,
          wind: W,
          seed: 9,
          a: 0.8,
          w: 4,
          c: [0.03, 0.029, 0.029],
          fire: 0.9,
          fh: 0.09,
        });
        if (shot === 1) {
          plume(P, t + 25, {
            at: [34, 1.2, SH + 30],
            n: 20,
            life: 13,
            rise: 3,
            s0: 1.6,
            s1: 10,
            wind: W,
            seed: 15,
            a: 0.85,
            w: 2,
            c: [0.026, 0.025, 0.025],
            fire: 1,
            fh: 0.14,
          });
          blaze(P, t, { at: [34, 1.3, SH + 30], n: 9, w: 3.4, h: 3.6, s: 1.5, seed: 11 });
          glow(C, [34, 3.5, SH + 30], 0.45 * (1 + breath(t)));
        } else if (A) glow(C, [-52, 6, SH - 28], 1.1 * (1 + breath(t)));
        /* 병사 */
        rm.visible = A;
        /* 뭍을 보는 컷에서는 등 뒤의 바다를 그리지 않는다(모래에 비치는 거울상은 그대로) */ if (fine)
          sea.mesh.visible = shot !== 2 || C.orbit;
        {
          if (A) {
            SQ.hide();
            if (BR) BR.q.visible = false;
          } else {
            SQ.update(t, G, wl(t), P);
            if (BR) BR.update(t, SQ.muzzle, eye);
            for (const m of SQ.muzzle)
              for (let k = 0; k < m.hit.length; k++) {
                const a = t - m.hit[k];
                if (a < 0) break;
                const e = (x, y = 0) => [m.p[0] + m.d[0] * x, m.p[1] + m.d[1] * x + y, m.p[2] + m.d[2] * x];
                if (a < 0.055) {
                  S.put(e(-0.02), e(0.42), 0.055, 7, 3.6, 1.3, 1 - a / 0.055);
                  S.put(e(0, -0.05), e(0.06, 0.16), 0.03, 5, 2.4, 0.9, 1 - a / 0.055);
                  if (a < 0.03) fl(0.028, e(0.3));
                }
                if (a < 0.9)
                  for (let q = 0; q < 3; q++)
                    P.put(
                      ...e(0.12 + q * 0.12 + 0.9 * (1 - Math.exp(-a * 5)), a * 0.25).map(
                        (v, i) => v + (i === 0 ? W[0] * a * 0.3 : 0),
                      ),
                      0.05 + 0.28 * a + q * 0.03,
                      0.34 * (1 - a / 0.9),
                      hash(k, q) * 7,
                      0,
                      Math.max(0, 0.7 - a * 14),
                      0.42,
                      0.41,
                      0.39,
                    );
                const to = e(75),
                  h = a * 420;
                if (k % 3 === 0 && h < 75) S.put(e(Math.max(0, h - 6)), e(h), 0.016, 3.2, 1.7, 0.6, 0.8);
                void to;
              }
          }
        }
        if (f > 0.01) flash(C, fp, Math.min(1.4, f), eye);
      },
    };
  },
};
