// 호로관. 같은 시각을 되찾으면 같은 자리에 디디고 같은 먼지가 일도록 60 Hz 경로에서 접지 구간을 찾는다.
import { T } from './index.js';
import { gaitAt, legPhase } from './horse.js';
import { gh, ss, cl, HZ, END } from './battle.js';

const legs = ['HL3', 'FL2', 'HR3', 'FR2'];
const sole = .167, toe = .069;
const vec = () => new T.Vector3();

function strides(battle, id, horse, hits) {
  const tracks = legs.map(() => []), state = {};
  for (let i = 0; i <= (END + .75) * HZ; ++i) {
    const t = i / HZ;
    battle.at(id, t, state);
    const gait = gaitAt(state.v);
    for (let n = 0; n < 4; ++n) {
      if (state.v < .45 || legPhase(gait, state.ph, n) >= gait.duty) continue;
      const row = tracks[n], last = row[row.length - 1];
      if (last && last.end + 1.1 / HZ >= t) last.end = t;
      else row.push({ start: t, end: t });
    }
  }
  tracks.forEach((row, n) => {
    const rest = horse.p0[legs[n]];
    for (const step of row) {
      const t = (step.start + step.end) * .5;
      const { x, h, z, v } = battle.at(id, t, state);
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

function makePlant(tracks, rider) {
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
    const ground = f => gh(x + c * target.x + s * (target.z + f),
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
export function hoofTracks(battle, riders, ids) {
  const hits = [], count = ids.length * 5;
  const geo = new T.PlaneGeometry(2, 2);
  const opacity = new T.InstancedBufferAttribute(new Float32Array(count), 1);
  geo.setAttribute('strength', opacity);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: `attribute float strength; varying vec2 p; varying float alpha;
    void main(){ p = position.xy; alpha = strength;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 p; varying float alpha;
    void main(){ float a = max(0., 1. - dot(p,p));
      gl_FragColor = vec4(.040,.019,.012, a * mix(a, 1., .35 * a) * alpha); }`
  });
  const shade = new T.InstancedMesh(geo, mat, count);
  shade.frustumCulled = false;
  shade.renderOrder = 2;
  for (const id of ids) {
    const r = riders[id];
    r.plant = makePlant(strides(battle, id, r.hs, hits), r);
  }
  hits.sort((a,b) => a.start - b.start);
  const point = vec(), right = vec(), front = vec(), up = vec(), matrix = new T.Matrix4();
  function tick() {
    let k = 0;
    for (const id of ids) {
      const { hs, s } = riders[id], c = Math.cos(s.h), q = Math.sin(s.h);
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
        shade.setMatrixAt(k, matrix);
        opacity.setX(k++, body ? .38 : .80 * (1 - ss(0, .26, lift)) * Math.exp(-lift * 7));
      }
    }
    opacity.needsUpdate = shade.instanceMatrix.needsUpdate = true;
  }
  return { hits, shade, tick };
}

// 지나간 자리에 남는 말굽 자국. 노르망디의 발자국처럼 찍힌 시각만 적어 두므로 되감으면 자국도 사라진다.
export function hoofPrints(hits, sun, low) {
  const list = low ? hits.filter((_, i) => i % 2 === 0) : hits, n = list.length, life = 26;
  const geo = new T.PlaneGeometry(2, 2), born = new Float32Array(n * 2), axis = new Float32Array(n * 2);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: { time: { value: 0 } },
    vertexShader: `attribute vec2 born, axis; uniform float time; varying vec2 p, sunward; varying float alpha, seed;
    void main(){ p = position.xy; sunward = axis; seed = born.y;
      float age = time - born.x; alpha = step(0., age) * (1. - smoothstep(${(life * .45).toFixed(1)}, ${life.toFixed(1)}, age));
      // 아직 찍히지 않았거나 지워진 자국은 그리지 않는다.
      gl_Position = alpha > 0. ? projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.) : vec4(2., 2., 2., 1.);
      alpha *= 1. - smoothstep(16., 34., -(modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z); }`,
    fragmentShader: `varying vec2 p, sunward; varying float alpha, seed;
    float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    // 높이: 말굽 모양으로 파이고 뒤로 흙이 밀려 올라온다.
    float ht(vec2 q){ float k = n(q * 4. + seed * 37.) - .5; float r = length((q - vec2(0., .12)) / vec2(.50, .56)) + k * .34;
      float pit = 1. - smoothstep(.62, 1.02, r), frog = (1. - smoothstep(.16, .42, length((q - vec2(0., -.10)) / vec2(.62, 1.))));
      float lip = smoothstep(.86, 1.10, r) * (1. - smoothstep(1.10, 1.72, r)) * mix(.35, 1., smoothstep(.3, -.6, q.y));
      return lip * (.55 + k) - pit * (1. - .55 * frog); }
    void main(){ float e = .05, c = ht(p); vec2 g = vec2(ht(p + vec2(e, 0.)) - c, ht(p + vec2(0., e)) - c) / e;
      float s = clamp(-dot(g, sunward) * .22, -1., 1.), hollow = smoothstep(-.1, -.9, c), fade = 1. - smoothstep(.72, 1., length(p));
      float dark = clamp(max(-s, 0.) * .66 + hollow * .30, 0., .66), bright = max(s, 0.) * .42;
      float a = max(dark, bright) * alpha * fade; if (a < .01) discard;
      gl_FragColor = vec4(mix(vec3(.060,.032,.020), vec3(.86,.50,.235), bright / max(dark + bright, 1e-3)), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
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
  return { mesh, tick(t) { mat.uniforms.time.value = t; } };
}
