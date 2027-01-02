// 실행 방법과 표본 정의는 docs/HULAO-LIGHTING.md를 참고한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { T } from '../src/index.js';
import { Battle, RIDERS, HORSE, gh, ss, HZ, END } from '../src/battle.js';
import { Horse, gaitAt, legPhase, hoofTracks, makeDust, goldenHour, BUDGET } from '../../usan-world/cavalry/index.js';
import * as shade from '../../usan-world/cavalry/shade-gl.js';

// Node에서 실제 뼈대를 읽되 접지 계산에 쓰이지 않는 이미지는 해독하지 않는다.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width: 1, height: 1});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const B = new Battle(), riders = {}, legs = ['HL3', 'FL2', 'HR3', 'FR2'];
for (const id of RIDERS) {
  const data = readFileSync('models/' + HORSE[id] + '.glb');
  const model = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  riders[id] = { hs: new Horse(model), s: {}, prev: {}, at: (t, o) => B.at(id, t, o) };
}
const tracks = hoofTracks({ riders: RIDERS.map(id => riders[id]), ground: gh, duration: END, hz: HZ, shade });
const gaps = [], slips = [];
for (let i = 0; i <= END * HZ; i++) {
  const t = i / HZ;
  for (const id of RIDERS) {
    const r = riders[id], h = r.hs, s = B.at(id, t, r.s);
    const c = Math.cos(s.h), q = Math.sin(s.h);
    const rear = id === 'lvbu' ? ss(16.3, 16.75, t) * (1 - ss(17, 17.45, t)) * .8 :
      id === 'zhangfei' ? ss(58, 58.5, t) * (1 - ss(58.9, 59.4, t)) * .6 : 0;
    h.group.position.set(s.x, s.y, s.z);
    h.group.rotation.y = s.h;
    s.time = t;
    h.update(1 / HZ, {
      v: s.v, turn: s.turn, t, ph: s.ph % 1, rear, plant: r.plant,
      gh: (x,z) => gh(s.x + x*c + z*q, s.z - x*q + z*c) - s.y
    });
    h.group.updateMatrixWorld(true);
    const gait = gaitAt(s.v);
    legs.forEach((key, n) => {
      if (legPhase(gait, s.ph % 1, n) >= gait.duty || (n % 2 && rear > 0)) {
        delete r.prev[key];
        return;
      }
      const p = h.bones[key].localToWorld(new T.Vector3(0, -.167, .069));
      const ref = new T.Vector3(0, -.167, .069).applyQuaternion(h.R[key]).add(h.W[key]).applyMatrix4(h.group.matrixWorld);
      assert(p.distanceTo(ref) < 1e-5, id + ' ' + key + ' @' + t);
      gaps.push(Math.abs(p.y - gh(p.x, p.z)) * 1000);
      const prev = r.prev[key];
      if (s.v > 1.25 && prev) slips.push(Math.hypot(p.x - prev.x, p.z - prev.z) * 1000);
      r.prev[key] = p;
    });
  }
  tracks.tick();
}
function stats(a) {
  a.sort((x,y) => x - y);
  assert(a.length && a.every(Number.isFinite));
  const p = q => +a[Math.round(q * (a.length - 1))].toFixed(2);
  return { n: a.length, median: p(.5), p95: p(.95), p99: p(.99), max: p(1) };
}
const height = stats(gaps), travel = stats(slips);
console.log({ height, travel, strikes: tracks.hits.length });
assert(height.p95 < 10 && height.max < 35 && travel.p95 < 5);
for (const name of Object.keys(BUDGET)) {
  const dust = makeDust({ hits: tracks.hits, sun: goldenHour().dir, ground: gh, ...BUDGET[name].dust, shade });
  function sample(t) {
    dust.userData.tick(t, 750);
    const g = dust.geometry, n = g.drawRange.count;
    assert(n > 0 && n <= g.attributes.position.count);
    return [g.attributes.position.array.slice(0, n*3), g.attributes.d.array.slice(0, n*4)];
  }
  const before = sample(3.31);
  sample(52.4);
  assert.deepEqual(sample(3.31), before);
}
