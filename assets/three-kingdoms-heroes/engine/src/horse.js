// 군마: 걸음걸이 네 가지(보행, 속보, 구보, 질주)를 위상으로 섞고, 발굽은 땅에 붙인다.
import * as T from 'three';
import { uber, hair, hairAtlas, coat, furMaps } from './materials.js';
import { stepSprings, initSprings } from './springs.js';
const V = () => new T.Vector3(), Qn = () => new T.Quaternion(), TAU = Math.PI * 2, a = V(), b = V(), c = V(), d = V(), n1 = V(), q1 = Qn(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), X = V(), Y = V(), Z = V(), e0 = new T.Euler();
const basis = (m, y, n) => { Y.copy(y).normalize(); Z.copy(n).addScaledVector(Y, -n.dot(Y)).normalize(); X.crossVectors(Y, Z); return m.makeBasis(X, Y, Z); };
// 위상: [뒤왼, 앞왼, 뒤오른, 앞오른], duty = 땅을 딛는 비율, hz = 보폭 빈도, len = 한 보폭에 나아가는 거리
export const GAITS = {
  stand: { ph: [0, .25, .5, .75], duty: 1, v: 0, lift: 0, bob: 0, pitch: 0 },
  walk: { ph: [0, .25, .5, .75], duty: .64, v: 1.6, lift: .10, bob: .014, pitch: .8 },
  trot: { ph: [0, .5, .5, 0], duty: .46, v: 3.8, lift: .17, bob: .045, pitch: .6 },
  canter: { ph: [.3, .62, 0, .3], duty: .38, v: 6.5, lift: .22, bob: .070, pitch: 4.2 },
  gallop: { ph: [.10, .48, 0, .36], duty: .27, v: 12, lift: .30, bob: .085, pitch: 5.2 },
};
const ORDER = ['stand', 'walk', 'trot', 'canter', 'gallop'];
export const strideHz = v => v < .05 ? 0 : v < 1.6 ? .55 + v * .28 : v < 3.8 ? 1.0 + (v - 1.6) * .20 : v < 6.5 ? 1.44 + (v - 3.8) * .09 : 1.68 + Math.min(v - 6.5, 8) * .075;
// 발 하나의 상태. n: 0 뒤왼 1 앞왼 2 뒤오른 3 앞오른.  q<duty 이면 땅을 딛고 있다
export function foot(v, ph, n) { v = Math.abs(v); let i = 0; while (i < 3 && v > GAITS[ORDER[i + 1]].v) i++; const A = GAITS[ORDER[i]], B = GAITS[ORDER[i + 1]], k = Math.min(1, Math.max(0, (v - A.v) / (B.v - A.v))), ks = k * k * (3 - 2 * k), duty = A.duty + (B.duty - A.duty) * ks, hz = strideHz(v), len = hz > 0 ? v / hz : 0; let dp = B.ph[n] - A.ph[n]; dp -= Math.round(dp); let q = (ph + A.ph[n] + dp * ks) % 1; if (q < 0) q++; return { q, duty, reach: Math.min(len * duty, n % 2 ? 1.15 : 1.10) * .5 }; }
export const HOOF = [[.14, -.53], [.13, .475], [-.14, -.53], [-.13, .475]];
export class Horse {
  constructor(gltf, detail, { low = false } = {}) {
    const g = this.group = gltf.scene, root = this.root = g.children[0]; this.info = root.userData; this.id = this.info.id; const B = this.bones = {}; g.traverse(o => { if (o.isBone) B[o.name] = o; });
    this.lods = [0, 1, 2].map(i => ['body', 'coat', 'hair'].map(k => g.getObjectByName(`${k}_lod${i}`))); this.mat = uber(detail, { fine: !low }); const cm = coat(furMaps(low ? 256 : 512)), hm = hair(hairAtlas(low ? 512 : 1024)); for (const [b, c, h] of this.lods) { b.material = this.mat; c.material = cm; h.material = hm; for (const o of [b, c, h]) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } }
    { const c = this.lods[0][1], n = low ? 3 : 7, q = new T.InstancedBufferGeometry(); q.index = c.geometry.index; Object.assign(q.attributes, c.geometry.attributes); q.instanceCount = n; q.setAttribute('sh', new T.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i + 1) / n), 1)); const s = new T.SkinnedMesh(q, coat(furMaps(low ? 256 : 512), n)); s.name = 'fur'; s.bind(c.skeleton, c.bindMatrix); s.position.copy(c.position); s.quaternion.copy(c.quaternion); s.scale.copy(c.scale); s.frustumCulled = false; s.receiveShadow = true; c.parent.add(s); this.fur = s; }      // 가까이서만 보이는 짧은 털 껍질
    const ct = this.contact = g.getObjectByName('contact'); ct.material = new T.MeshBasicMaterial({ map: ct.material.map, color: 0, transparent: true, depthWrite: false, toneMapped: false }); ct.scale.set(1.25, 1, 1.25);
    this.p0 = {}; this.R = {}; this.W = {}; const walk = (o, p) => { const w = p.clone().add(o.position); this.p0[o.name] = w; this.R[o.name] = Qn(); this.W[o.name] = w.clone(); o.userData.l0 = o.position.clone(); for (const k of o.children) if (k.isBone) walk(k, w); }; walk(B.root, V());
    this.springs = initSprings(this.info.springs, this.p0); this.seat = new T.Object3D(); root.add(this.seat); this.wind = new T.Vector3(.2, 0, -.2); this.windPower = 1; this.lod = -1; this.setLod(0);
  }
  setLod(i) { if (i === this.lod) return; this.lod = i; this.lods.forEach((l, k) => l.forEach(o => { o.visible = k === i; })); this.fur.visible = i === 0; }
  get tris() { return this.info.tris[this.lod]; }
  fk(n, par, x = 0, y = 0, z = 0, off) { const R = this.R, W = this.W, o = this.bones[n]; q1.setFromEuler(e0.set(x, y, z, 'YXZ')); R[n].copy(R[par]).multiply(q1); W[n].copy(o.userData.l0); if (off) W[n].add(off); o.position.copy(W[n]); W[n].applyQuaternion(R[par]).add(W[par]); o.quaternion.copy(q1); }
  two(pr, A, M, E, target) {
    const p = this.p0, R = this.R, W = this.W, B = this.bones, l1 = p[A].distanceTo(p[M]), l2 = p[M].distanceTo(p[E]), S = W[A].copy(p[A]).sub(p[pr]).applyQuaternion(R[pr]).add(W[pr]); d.copy(target).sub(S); const L = Math.min(d.length(), (l1 + l2) * .998); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    a.copy(p[E]).sub(p[A]).normalize(); b.set(0, 0, A[0] === 'F' ? 1 : 1); b.addScaledVector(a, -b.dot(a)).normalize(); n1.copy(b).applyQuaternion(R[pr]); n1.addScaledVector(d, -n1.dot(d)).normalize(); W[M].copy(S).addScaledVector(d, x).addScaledVector(n1, h); W[E].copy(S).addScaledVector(d, L);
    const set = (bn, v0, v1) => { m2.copy(basis(m1, v0, b)).transpose(); basis(m1, v1, n1).multiply(m2); R[bn].setFromRotationMatrix(m1); }; set(A, c.copy(p[M]).sub(p[A]), a.copy(W[M]).sub(S)); set(M, c.copy(p[E]).sub(p[M]), a.copy(W[E]).sub(W[M])); B[A].quaternion.copy(q1.copy(R[pr]).invert()).multiply(R[A]); B[M].quaternion.copy(q1.copy(R[A]).invert()).multiply(R[M]);
  }
  // s: {v 속력, ph 보폭 위상, turn 선회(rad/s), rear 앞발 들기 0..1, gh(x,z) 땅 높이, t}
  update(dt, s) {
    const v = Math.abs(s.v), W = this.W, R = this.R, p = this.p0, t = s.t; let i = 0; while (i < 3 && v > GAITS[ORDER[i + 1]].v) i++; const A = GAITS[ORDER[i]], B = GAITS[ORDER[i + 1]], k = Math.min(1, Math.max(0, (v - A.v) / (B.v - A.v))), ks = k * k * (3 - 2 * k), mix = n => A[n] + (B[n] - A[n]) * ks, ph = s.ph, duty = mix('duty'), lift = mix('lift'), hz = strideHz(v), len = hz > 0 ? v / hz * Math.sign(s.v || 1) : 0, rear = s.rear || 0;
    const fast = Math.min(1, Math.max(0, (v - 4) / 5)), bob = Math.sin(ph * TAU * (v < 5 ? 2 : 1) + 1) * mix('bob'), pit = Math.sin(ph * TAU + .6) * mix('pitch') * Math.PI / 180, br = Math.sin(t * 1.7) * .004, lean = Math.max(-.20, Math.min(.20, -(s.turn || 0) * v * .028));
    R.root.identity(); W.root.set(0, 0, 0); const sv = s.shove || { x: 0, z: 0, roll: 0, pitch: 0 }; this.bob = bob; this.lean = lean + sv.roll; this.fk('hbody', 'root', pit - rear * .62 + sv.pitch, 0, lean + sv.roll, a.set(sv.x, bob + br - .03 * fast + rear * .20 - Math.abs(sv.roll) * .25, -rear * .30 + sv.z)); this.fk('hrump', 'hbody', -pit * .9 + rear * .30 + Math.sin(ph * TAU + 2.2) * .07 * fast, (s.turn || 0) * -.05, 0);
    const nod = Math.sin(ph * TAU * (v < 2.5 ? 2 : 1) + 2.4) * (v < 2.5 ? .045 * Math.min(1, v) : .07), look = Math.sin(t * .7) * .05 * (1 - fast); this.fk('hneck', 'hbody', fast * .34 + nod - pit * .7 + rear * .12 + Math.sin(t * 1.1) * .012, (s.turn || 0) * .16 + look, 0); this.fk('hneck2', 'hneck', fast * .10 + nod * .6 - rear * .10, (s.turn || 0) * .14 + look, 0); this.fk('hhead', 'hneck2', -sv.pitch * 3.2 - Math.abs(sv.roll) * 1.6 - fast * .30 - nod * .8 + rear * .35 + Math.sin(t * .9 + 1) * .03, look * .8, 0);
    const legs = [['H', 'L', 0], ['F', 'L', 1], ['H', 'R', 2], ['F', 'R', 3]];
    for (const [f, sd, n] of legs) {
      const fet = f + sd + (f === 'F' ? 2 : 3), rest = p[fet]; let dp = B.ph[n] - A.ph[n]; dp -= Math.round(dp); let q = (ph + A.ph[n] + dp * ks) % 1; if (q < 0) q++; const st = Math.min(len * duty, f === 'F' ? 1.15 : 1.10); let zf, yf, roll;
      if (duty >= .999 || v < .05) { zf = 0; yf = 0; roll = 0; } else if (q < duty) { const u = q / duty; zf = st * (.5 - u) + (f === 'F' ? .05 : -.02) * fast; yf = .03 * Math.max(0, u - .7) / .3; roll = .55 * Math.max(0, u - .6) / .4; } else { const u = (q - duty) / (1 - duty), us = u * u * (3 - 2 * u); zf = st * (us - .5) + (f === 'F' ? .05 : -.02) * fast; yf = Math.sin(u * Math.PI) * lift * (f === 'F' ? 1.15 : .95) + .03 * (1 - u); roll = .55 * (1 - u) * (1 - u) + Math.sin(u * Math.PI) * (f === 'F' ? 1.35 : 1.0) - .18 * Math.sin(u * Math.PI) * u; }
      const gy = s.gh ? s.gh(rest.x, rest.z + zf) : 0, tg = this['_t' + fet] || (this['_t' + fet] = V()); tg.set(rest.x * (1 - .18 * fast), rest.y + yf + gy, rest.z + zf);
      if (rear > 0 && f === 'F') { const wv = Math.sin(t * 7 + (sd === 'L' ? 0 : 1.9)); a.set(rest.x, .98 + wv * .16, .78 + wv * .12); tg.lerp(a, Math.min(1, rear * 1.4)); roll += rear * (1.1 + wv * .4); } if (rear > 0 && f === 'H') tg.z += rear * .22;
      if (f === 'F') { this.two('hbody', `F${sd}0`, `F${sd}1`, fet, tg); }
      else { const hk = p[`H${sd}2`], an = -.10 * zf + roll * .55 - .15 * yf; c.copy(hk).sub(rest); const cs = Math.cos(an), sn = Math.sin(an), y = c.y * cs - c.z * sn, z = c.y * sn + c.z * cs; d.set(c.x, y, z); const H = this['_h' + sd] || (this['_h' + sd] = V()); H.copy(tg).add(d); this.two('hrump', 'H' + sd + 0, 'H' + sd + 1, 'H' + sd + 2, H); const cn = 'H' + sd + 2; a.copy(tg).sub(W[cn]).normalize(); b.copy(rest).sub(hk).normalize(); R[cn].setFromUnitVectors(b, a); W[fet].copy(rest).sub(hk).applyQuaternion(R[cn]).add(W[cn]); this.bones[cn].quaternion.copy(q1.copy(R[`H${sd}1`]).invert()).multiply(R[cn]); }
      q1.setFromEuler(e0.set(roll, 0, 0)); R[fet].copy(q1); const pr = f + sd + (f === 'F' ? 1 : 2); this.bones[fet].quaternion.copy(c_q.copy(R[pr]).invert()).multiply(q1);
    }
    this.seat.position.copy(W.hbody); this.seat.quaternion.copy(R.hbody); this.bodyPitch = pit; stepSprings(this, dt, t); return this;
  }
}
const c_q = Qn();
// 기수를 안장에 앉힌다. 기수의 골반이 안장 좌면에 오고, 발은 등자 높이에 고정된다.
Horse.prototype.mount = function (r) { const s = r.root.scale.x; this.seat.add(r.group); r.group.position.set(0, 1.545 - r.p0.hips.y * s - this.p0.hbody.y, .0 - this.p0.hbody.z - .03); r.contact.visible = false; r.riding = this; this.rider = r; r.calm = false; };
