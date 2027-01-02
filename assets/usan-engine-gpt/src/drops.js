/* B·D. 물방울과 모래 알갱이(노르망디 v2 drops.js). 연기 무늬가 아니라 작은 입체이므로 하늘빛이 맺히고 가까이에서도 뭉개지지 않는다.
   모든 자리는 시각으로 셈해 넣는다(되감으면 같은 그림). */
import {
  InstancedMesh,
  IcosahedronGeometry,
  MeshStandardNodeMaterial,
  InstancedBufferAttribute,
  DynamicDrawUsage,
} from './three.js';
import { attribute, output, vec3, vec4, float, min } from './tsl.js';

export function drops(C, N = 1500) {
  const layer = (geo, set) => {
    const shade = new InstancedBufferAttribute(new Float32Array(N), 1);
    shade.setUsage(DynamicDrawUsage);
    geo.setAttribute('aS', shade);
    const m = new MeshStandardNodeMaterial();
    set(m, attribute('aS', 'float'));
    m.outputNode = vec4(min(output.rgb, vec3(2.2)), C.U.oa);
    const q = new InstancedMesh(geo, m, N);
    q.instanceMatrix.setUsage(DynamicDrawUsage);
    q.frustumCulled = q.castShadow = q.receiveShadow = false;
    C.scene.add(q);
    return { q, a: q.instanceMatrix.array, s: shade, n: 0 };
  };
  const water = layer(new IcosahedronGeometry(1, 1), (m, s) => {
    m.colorNode = vec3(0.80, 0.85, 0.87).mul(s);
    m.roughnessNode = float(0.07);
    m.envMapIntensity = 1.5;
  });
  const sand = layer(new IcosahedronGeometry(1, 0), (m, s) => {
    m.colorNode = vec3(0.24, 0.19, 0.125).mul(s);
    m.roughnessNode = float(0.82);
  });
  /* 세로축을 나는 방향으로 눕혀 늘인다 */
  const put = (L, x, y, z, r, vx, vy, vz, stretch, shade, spin) => {
    if (L.n >= N || r <= 0) return;
    /* 렌즈 바로 앞의 방울은 자갈처럼 커 보인다 */
    const e = C.cam.position,
      far = Math.hypot(x - e.x, y - e.y, z - e.z);
    if (far < 0.5) return;
    r *= Math.min(1, 0.35 + far * 0.45);
    const v = Math.hypot(vx, vy, vz) || 1,
      ux = vx / v,
      uy = vy / v,
      uz = vz / v,
      h = Math.hypot(uz, ux) || 1;
    const ax = h > 0.01 ? uz / h : 1,
      az = h > 0.01 ? -ux / h : 0;
    const bx = -az * uy,
      by = az * ux - ax * uz,
      bz = ax * uy;
    const k = L.n * 16,
      a = L.a,
      l = r * (1 + stretch * Math.min(v, 6)),
      w = r * spin;
    a[k] = ax * r;
    a[k + 1] = 0;
    a[k + 2] = az * r;
    a[k + 3] = 0;
    a[k + 4] = ux * l;
    a[k + 5] = uy * l;
    a[k + 6] = uz * l;
    a[k + 7] = 0;
    a[k + 8] = bx * w;
    a[k + 9] = by * w;
    a[k + 10] = bz * w;
    a[k + 11] = 0;
    a[k + 12] = x;
    a[k + 13] = y;
    a[k + 14] = z;
    a[k + 15] = 1;
    L.s.array[L.n++] = shade;
  };
  return {
    begin() {
      water.n = sand.n = 0;
    },
    water: (x, y, z, r, vx, vy, vz, shade = 1) => put(water, x, y, z, r, vx, vy, vz, 0.55, shade, 1),
    sand: (x, y, z, r, vx, vy, vz, shade = 1) => put(sand, x, y, z, r, vx, vy, vz, 0.03, shade, 0.7),
    end() {
      for (const L of [water, sand]) {
        L.q.visible = L.n > 0;
        L.q.count = Math.max(1, L.n);
        L.q.instanceMatrix.needsUpdate = L.s.needsUpdate = true;
      }
    },
    hide() {
      water.q.visible = sand.q.visible = false;
    },
  };
}
