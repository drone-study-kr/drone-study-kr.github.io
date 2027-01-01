import {
  InstancedMesh,
  RingGeometry,
  MeshBasicNodeMaterial,
  Matrix4,
  DoubleSide,
  InstancedBufferAttribute,
} from 'three/webgpu';
import { attribute } from 'three/tsl';
import { ss, hash } from '../src/util.js';

export const blasts = [
  [5.35, 15.5, -100, 3.4, 31],
  [7.1, -13.5, -102.5, 3.6, 32],
  [8.6, 21, -105, 4, 33],
  [8.15, -4.6, -111.2, 3, 34],
];
export function reaction(t, x, z, i) {
  let strength = 0;
  for (const [time, bx, bz] of blasts) {
    const d = Math.hypot(x - bx, z - bz),
      age = t - time - d / 343 - 0.058 - 0.115 * hash(i, 31);
    strength = Math.max(strength, ss(0, 0.1, age) * ss(0.93, 0.13, age) * ss(25, 3, d));
  }
  return strength;
}
export function effects(C) {
  const geo = new RingGeometry(0.91, 1, 40);
  geo.rotateX(-Math.PI / 2);
  const m = new MeshBasicNodeMaterial({
    color: 0xc4d3d7,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const alpha = new InstancedBufferAttribute(new Float32Array(96), 1);
  geo.setAttribute('strength', alpha);
  m.opacityNode = attribute('strength', 'float');
  const rings = new InstancedMesh(geo, m, 96),
    mat = new Matrix4();
  rings.frustumCulled = false;
  C.scene.add(rings);
  return {
    hide() {
      rings.visible = false;
    },
    update(t, steps, ground, water, P) {
      rings.visible = true;
      let count = 0;
      for (const e of steps) {
        const age = t - e.t;
        if (age < 0) break;
        if (age > 0.81 || e.end) continue;
        const { x, z } = e,
          g = ground(x, z),
          w = water(x, z);
        if (g > 0.17 || g < w - 0.34) continue;
        for (let n = 0; n < 2 && count < 96; n++) {
          const dt = age - n * 0.12;
          if (dt < 0) continue;
          const r = 0.072 + 0.61 * dt;
          rings.setMatrixAt(count, mat.makeScale(r, 1, r).setPosition(x, Math.max(w, g) + 0.014, z));
          alpha.array[count++] = (0.54 * ss(0.81, 0.05, dt)) / (n + 1);
        }
        if (g > w - 0.02 && age < 0.43)
          for (let j = 0; j < 15; j++) {
            const angle = hash(j, e.t) * 6.283,
              r = (0.15 + hash(e.t, j)) * age;
            const h = (0.55 + hash(e.t * 3, j) * 1.5) * age - 4.905 * age * age;
            if (h > 0)
              P.put(
                x + r * Math.cos(angle),
                g + h,
                z + r * Math.sin(angle),
                0.017 + 0.012 * hash(j, 2),
                0.94,
                angle,
                1,
                0,
                0.85,
                0.92,
                1,
                1.55,
              );
          }
      }
      rings.count = count;
      rings.instanceMatrix.needsUpdate = alpha.needsUpdate = true;
      // The incoming streak and ballistic grains use the same time and position.
      for (let j = 0; j < 30; j++) {
        const age = t - (4.45 + j * 0.18),
          x = (j % 2 ? 1 : -1) * (0.7 + hash(j, 52) * 4.2);
        const z = -97.4 - (j % 7) * 0.77 - (j > 14 ? 5.4 : 0),
          g = ground(x, z);
        if (age < -0.055 || age > 0.58) continue;
        if (age < 0) {
          const point = (u) => [x - 55 * u, g + 60 * u, z - 155 * u];
          C.K.put(point(-age + 0.024), point(-age), 0.012, 4, 1.6, 0.48, 0.91);
          continue;
        }
        P.put(
          x,
          g + 0.17 + age * 0.45,
          z,
          0.18 + 0.65 * age,
          0.68 * (1 - age / 0.58),
          j,
          0,
          0,
          0.3,
          0.23,
          0.15,
          1.45,
        );
        for (let k = 0; k < 25; k++) {
          const h = (1 + hash(k, j) * 2.45) * age - 4.905 * age * age;
          if (h < 0) continue;
          P.put(
            x + (hash(k + 2, j) - 0.35) * age * 1.8,
            g + h,
            z + hash(k, j + 3) * age * 1.6,
            0.019 + 0.045 * hash(k, 3),
            0.91 * (1 - age / 0.58),
            k,
            3,
            0,
            0.28,
            0.2,
            0.11,
            1.8,
          );
        }
      }
    },
  };
}
