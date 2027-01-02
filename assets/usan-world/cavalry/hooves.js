// 발굽 접지. 같은 시각을 되찾으면 같은 자리에 디디고 같은 먼지가 일도록, 정해진 이동 경로에서 접지 구간을 미리 찾는다.
// 길을 받는 법: 기수마다 { hs: Horse, s: 지금 상태, at(t, out) → { x, y, z, h 방향, v 속력, ph 보폭 위상, turn } }
import * as T from 'three';
import { gaitAt, legPhase } from './horse.js';
import { ss, cl } from './math.js';

const legs = ['HL3', 'FL2', 'HR3', 'FR2'];
const sole = .167, toe = .069;
const vec = () => new T.Vector3();

function strides(rider, hits, duration, hz) {
  const horse = rider.hs;
  const tracks = legs.map(() => []), state = {};
  for (let i = 0; i <= (duration + .75) * hz; ++i) {
    const t = i / hz;
    rider.at(t, state);
    const gait = gaitAt(state.v);
    for (let n = 0; n < 4; ++n) {
      if (state.v < .45 || legPhase(gait, state.ph, n) >= gait.duty) continue;
      const row = tracks[n], last = row[row.length - 1];
      if (last && last.end + 1.1 / hz >= t) last.end = t;
      else row.push({ start: t, end: t });
    }
  }
  tracks.forEach((row, n) => {
    const rest = horse.p0[legs[n]];
    for (const step of row) {
      const t = (step.start + step.end) * .5;
      const { x, h, z, v } = rider.at(t, state);
      const lateral = rest.x * (1 - .18 * cl((v - 4) / 5)), forward = rest.z + toe;
      step.x = x + Math.cos(h) * lateral + Math.sin(h) * forward;
      step.z = z - Math.sin(h) * lateral + Math.cos(h) * forward;
      step.h = h;
      step.v = v;
      if (v > 1.25 && step.end > step.start && step.start > 0) hits.push(step);
    }
  });
  return tracks;
}

function makePlant(tracks, rider, heightAt) {
  return (n, target, roll, rear) => {
    const { x, z, h, y, time } = rider.s;
    const front = n % 2 === 1;
    if (front && rear > 0) return roll;
    const row = tracks[n];
    let lo = 0, hi = row.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (row[mid].end < time - .065) lo = mid + 1;
      else hi = mid;
    }
    let locked = rider.s.v < .45 ? 1 : 0;
    const step = row[lo], c = Math.cos(h), s = Math.sin(h);
    if (step && time >= step.start - .065) {
      const dx = step.x - x, dz = step.z - z;
      const w = ss(step.start - .065, step.start, time) * (1 - ss(step.end, step.end + .065, time));
      // 급선회와 보법 전환 때 관절의 가동 범위 안에서만 발굽을 고정한다.
      const rest = rider.hs.p0[legs[n]];
      target.x += cl(dx * c - dz * s - target.x, -.35, .35) * w;
      const reach = front ? .67 : .65;
      const anchor = rest.z + cl(dx * s + dz * c - toe - rest.z, -reach, reach);
      target.z += (anchor - target.z) * w;
      locked = Math.max(locked, w);
      roll *= 1 - w;
    }
    // 밑창의 앞뒤 두 점을 재고 몸통과 독립적으로 기울인다.
    const ground = f => heightAt(x + c * target.x + s * (target.z + f),
                                z - s * target.x + c * (target.z + f)) - y;
    const slope = Math.atan2(ground(0) - ground(.14), .14);
    const contact = 1 - ss(.01, .13, target.y - .17 - ground(toe));
    roll += slope * contact;
    const sn = Math.sin(roll), cs = Math.cos(roll);
    const bottom = ground(toe * cs - sole * sn) + sole * cs + toe * sn + .064 * Math.abs(sn);
    target.y = bottom - .007 + (1 - locked) * Math.max(0, target.y - .009 * contact - bottom + .007);
    return roll;
  };
}

// 발굽 네 개와 배 아래의 부드러운 접촉 음영을 말 네 필 모두 한 번에 그린다.
export function hoofTracks({ riders, ground: gh, duration, hz = 60, shade }) {
  const hits = [], count = riders.length * 5;
  const geo = new T.PlaneGeometry(2, 2);
  const opacity = new T.InstancedBufferAttribute(new Float32Array(count), 1);
  geo.setAttribute('strength', opacity);
  const mesh = new T.InstancedMesh(geo, shade.contact(), count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  for (const r of riders) r.plant = makePlant(strides(r, hits, duration, hz), r, gh);
  hits.sort((a,b) => a.start - b.start);
  const point = vec(), right = vec(), front = vec(), up = vec(), matrix = new T.Matrix4();
  function tick() {
    let k = 0;
    for (const { hs, s } of riders) {
      const c = Math.cos(s.h), q = Math.sin(s.h);
      for (let n = 0; n < 5; n++) {
        const body = n === 4, key = legs[n];
        if (body) point.set(s.x, s.y, s.z);
        else point.set(0, -sole, toe).applyQuaternion(hs.R[key]).add(hs.W[key]).applyMatrix4(hs.group.matrixWorld);
        const { x, z, y } = point, floor = gh(x, z), lift = Math.max(0, y - floor);
        const dx = (gh(x + .1, z) - gh(x - .1, z)) * 5;
        const dz = (gh(x, z + .1) - gh(x, z - .1)) * 5;
        right.set(c, dx*c - dz*q, -q).multiplyScalar(body ? .70 : .185 + lift * .42);
        front.set(-q, -dx*q - dz*c, -c).multiplyScalar(body ? 1.42 : .255 + lift * .55);
        up.crossVectors(right, front).normalize();
        matrix.makeBasis(right, front, up).setPosition(x, floor + .006, z);
        mesh.setMatrixAt(k, matrix);
        opacity.setX(k++, body ? .38 : .80 * (1 - ss(0, .26, lift)) * Math.exp(-lift * 7));
      }
    }
    opacity.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
  }
  return { hits, shade: mesh, tick };
}

// 지나간 자리에 남는 말굽 자국. 노르망디의 발자국처럼 찍힌 시각만 적어 두므로 되감으면 자국도 사라진다.
// every: 몇 개마다 하나를 그릴지(작은 화면 2)
export function hoofPrints({ hits, sun, ground: gh, every = 1, life = 26, shade }) {
  const list = hits.filter((_, i) => i % every === 0), n = list.length;
  const geo = new T.PlaneGeometry(2, 2), born = new Float32Array(n * 2), axis = new Float32Array(n * 2);
  const look = shade.prints(life), mat = look.material;
  const mesh = new T.InstancedMesh(geo, mat, n), right = vec(), front = vec(), up = vec(), m = new T.Matrix4();
  list.forEach((step, i) => {
    const { x, z, h } = step, c = Math.cos(h), q = Math.sin(h), y = gh(x, z), size = .118 * (1 + .25 * ss(3, 9, step.v));
    const dx = (gh(x + .1, z) - gh(x - .1, z)) * 5, dz = (gh(x, z + .1) - gh(x, z - .1)) * 5;
    right.set(c, dx * c - dz * q, -q); front.set(q, dx * q + dz * c, c); up.crossVectors(front, right).normalize();
    axis.set([right.dot(sun), front.dot(sun)], i * 2); born.set([step.start, (i * .618) % 1], i * 2);
    right.multiplyScalar(-size); front.multiplyScalar(size * 1.35); axis[i * 2] *= -1;
    m.makeBasis(right, front, up).setPosition(x, y + .004, z); mesh.setMatrixAt(i, m);
  });
  geo.setAttribute('born', new T.InstancedBufferAttribute(born, 2)); geo.setAttribute('axis', new T.InstancedBufferAttribute(axis, 2));
  mesh.frustumCulled = false; mesh.renderOrder = 1;
  return { mesh, tick(t) { look.time.value = t; } };
}
