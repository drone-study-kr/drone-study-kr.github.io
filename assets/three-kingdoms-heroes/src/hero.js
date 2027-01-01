// 영웅 한 명: 불러오기, 자세, 두 관절 IK(손은 무기에 고정), 스프링 물리, LOD
import * as T from 'three';
import { uber, skin, eye } from './materials.js';
import { MOVES } from './moves.js';
import { initSprings, stepSprings } from './springs.js';
const V = () => new T.Vector3(), Qn = () => new T.Quaternion(), D = Math.PI / 180, e0 = new T.Euler();
const a = V(), b = V(), c = V(), d = V(), n1 = V(), q1 = Qn(), q2 = Qn(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), X = V(), Y = V(), Z = V();
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
const quat = (q, r) => q.setFromEuler(e0.set((r?.[0] || 0) * D, (r?.[1] || 0) * D, (r?.[2] || 0) * D, 'YXZ'));
const basis = (m, y, n) => { Y.copy(y).normalize(); Z.copy(n).addScaledVector(Y, -n.dot(Y)).normalize(); X.crossVectors(Y, Z); return m.makeBasis(X, Y, Z); };
export class Hero {
  constructor(gltf, detail) {
    const g = this.group = gltf.scene, root = this.root = g.getObjectByProperty('type', 'Object3D').name.startsWith('hero_') ? g.getObjectByProperty('type', 'Object3D') : g.children[0]; this.info = root.userData; this.id = this.info.id;
    const B = this.bones = {}; g.traverse(o => { if (o.isBone) B[o.name] = o; }); this.lods = [0, 1, 2].map(i => ['body', 'head', 'eyes'].map(k => g.getObjectByName(`${k}_lod${i}`))); this.contact = g.getObjectByName('contact');
    const hm = this.lods[0][1].material, tx = gltf.parser; this.mat = uber(detail); const sk = skin(hm.map, null), ey = this.eyeMat = eye(this.info.iris);
    this.ready = tx.getDependency('texture', 1).then(t => { t.colorSpace = T.NoColorSpace; t.flipY = false; sk.bumpMap = t; sk.needsUpdate = true; }); for (const t of [hm.map]) { t.wrapS = T.RepeatWrapping; t.anisotropy = 4; }
    for (const [bd, hd, es] of this.lods) { bd.material = this.mat; hd.material = sk; es.material = ey; for (const o of [bd, hd, es]) { o.frustumCulled = false; o.castShadow = o !== es; o.receiveShadow = o !== es; } }
    this.contact.material = new T.MeshBasicMaterial({ map: this.contact.material.map, color: 0x000000, transparent: true, depthWrite: false, toneMapped: false }); this.contact.renderOrder = 1;
    // 묶은 자세(회전 없음)의 뼈 자리
    this.p0 = {}; this.R = {}; this.W = {}; const walk = (o, p) => { const w = p.clone().add(o.position); this.p0[o.name] = w; this.R[o.name] = Qn(); this.W[o.name] = w.clone(); o.userData.l0 = o.position.clone(); for (const k of o.children) if (k.isBone) walk(k, w); }; walk(B.root, V());
    this.springs = initSprings(this.info.springs, this.p0);
    this.move = MOVES[this.id] || MOVES.default; this.sig = -1; this.t = Math.random() * 20; this.blink = 2 + Math.random() * 3; this.wind = new T.Vector3(.34,0,.3); this.windPower = 1; this.calm = false; this.setLod(0);
  }
  setLod(i) { if (i === this.lod) return; this.lod = i; this.lods.forEach((l, k) => l.forEach(o => { o.visible = k === i; })); }
  get tris() { return this.info.tris[this.lod]; }
  signature() { this.sig = 0; }
  // 세계 좌표의 한 점을 바라보게 한다(고개와 눈이 나눠 돈다)
  lookAt(p) { if (!p) { this.look = null; return; } const v = this._lv || (this._lv = V()); this.root.worldToLocal(v.copy(p)); const h = this.info.head; v.x -= h[0]; v.y -= h[1]; v.z -= h[2]; this.look = this.look || { x: 0, y: 0 }; if (v.z < .1) { this.look.x = this.look.y = 0; return; } this.look.x = Math.atan2(v.x, v.z) / D; this.look.y = -Math.atan2(v.y, Math.hypot(v.x, v.z)) / D; }
  // 팔·다리: 어깨(고관절)와 손목(발목)을 잇고 팔꿈치(무릎)는 묶은 자세의 방향을 따른다
  limb(pr, A, M, E, target, hq) {
    const p = this.p0, R = this.R, W = this.W, S0 = p[A], M0 = p[M], E0 = p[E], l1 = S0.distanceTo(M0), l2 = M0.distanceTo(E0), S = W[A].copy(S0).sub(p[pr]).applyQuaternion(R[pr]).add(W[pr]);
    d.copy(target).sub(S); let L = Math.min(d.length(), (l1 + l2) * .9996); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    a.copy(E0).sub(S0).normalize(); b.copy(M0).sub(S0); b.addScaledVector(a, -b.dot(a)).normalize(); n1.copy(b).applyQuaternion(R[pr]); n1.addScaledVector(d, -n1.dot(d)).normalize();
    const El = W[M].copy(S).addScaledVector(d, x).addScaledVector(n1, h), En = W[E].copy(S).addScaledVector(d, L);
    const set = (bn, v0, v1) => { m2.copy(basis(m1, v0, b)).transpose(); basis(m1, v1, n1).multiply(m2); R[bn].setFromRotationMatrix(m1); }; set(A, c.copy(M0).sub(S0), a.copy(El).sub(S)); set(M, c.copy(E0).sub(M0), a.copy(En).sub(El)); if (hq) R[E].copy(hq); else R[E].copy(R[M]);
    const B = this.bones; B[A].quaternion.copy(q1.copy(R[pr]).invert()).multiply(R[A]); B[M].quaternion.copy(q1.copy(R[A]).invert()).multiply(R[M]); B[E].quaternion.copy(q1.copy(R[M]).invert()).multiply(R[E]);
  }
  fk(n, par, r, off) { const R = this.R, W = this.W, o = this.bones[n], l = o.userData.l0; quat(q1, r); R[n].copy(R[par]).multiply(q1); W[n].copy(l); if (off) W[n].add(a.fromArray(off)); o.position.copy(W[n]); W[n].applyQuaternion(R[par]).add(W[par]); o.quaternion.copy(q1); }
  update(dt, pose) {
    dt = Math.min(dt, .05); if (!this.calm) this.t += dt; const t = this.t, mv = this.move; let k = 0;
    if (this.sig >= 0) { this.sig += dt / mv.dur; if (this.sig >= 1) this.sig = -1; else k = this.sig; } const o = pose || mv.pose(t, this.sig >= 0 ? k : -1, this), p = this.p0, R = this.R, W = this.W, Bn = this.bones;
    if (this.look) { const L = this.look, lm = this.lookMax || 24, hy = cl(L.x, -lm, lm), hp = cl(L.y, -14, 14); this._hy = (this._hy || 0) + (hy - (this._hy || 0)) * Math.min(1, dt * 3.5); this._hp = (this._hp || 0) + (hp - (this._hp || 0)) * Math.min(1, dt * 3.5); o.neck = [o.neck[0] + this._hp * .3, o.neck[1] + this._hy * .35, o.neck[2]]; o.head = [o.head[0] + this._hp * .6, o.head[1] + this._hy * .6, o.head[2]]; const g = this.eyeMat.userData.gaze; g.set(cl((L.x - this._hy * .95) / 90, -.07, .07) + (o.gaze?.[0] || 0) * .03, cl(-(L.y - this._hp * .9) / 90, -.05, .05) + (o.gaze?.[1] || 0) * .03); }
    else if (o.gaze) this.eyeMat.userData.gaze.set(o.gaze[0] * .07, o.gaze[1] * .05);
    R.root.identity(); this.fk('hips', 'root', o.hips, o.hip); this.fk('spine', 'hips', o.spine); this.fk('chest', 'spine', o.chest); this.fk('neck', 'chest', o.neck); this.fk('head', 'neck', o.head);
    if (this.placeArms) this.placeArms(o, dt); else {
    for (const n of ['weapon', 'weapon2']) if (Bn[n] && Bn[n].parent === Bn.root) { const w = o[n] || {}, pv = a.fromArray(w.pivot || [0, 0, 0]); quat(R[n], w.rot); W[n].copy(p[n]).sub(pv).applyQuaternion(R[n]).add(pv); if (w.pos) W[n].add(b.fromArray(w.pos)); if (w.chest) W[n].add(b.copy(W.chest).sub(p.chest).multiplyScalar(w.chest)); Bn[n].position.copy(W[n]); Bn[n].quaternion.copy(R[n]); }
    for (const s of ['R', 'L']) { const w = this.info.hands[s].on, hn = 'hand' + s, f = o[hn] || {}; let tg = c, hq = q2; tg = this['_t' + s] || (this['_t' + s] = V()); hq = this['_q' + s] || (this['_q' + s] = Qn());
      if (w && w !== 'free' && Bn[w] && Bn[w].parent === Bn.root) { tg.copy(p[hn]).sub(p[w]).applyQuaternion(R[w]).add(W[w]); hq.copy(R[w]); } else { quat(hq, f.rot); hq.premultiply(q1.copy(R.chest)); tg.copy(p[hn]).sub(p.chest).applyQuaternion(R.chest).add(W.chest); if (f.pos) tg.add(a.fromArray(f.pos)); }
      this.limb('chest', 'uarm' + s, 'farm' + s, hn, tg, hq); } }
    for (const s of ['R', 'L']) this.limb('hips', 'thigh' + s, 'shin' + s, 'foot' + s, this['_f' + s] || (this['_f' + s] = V().copy(p['foot' + s])), this['_i'] || (this['_i'] = Qn()));
    this.blink -= dt; let bl = o.blink || 0; if (this.blink < .16 && !this.calm) { bl = Math.max(bl, Math.sin(Math.max(0, this.blink) / .16 * Math.PI)); if (this.blink <= 0) this.blink = 2.2 + Math.random() * 3.4; } for (const l of this.lods) if (l[1].morphTargetInfluences) l[1].morphTargetInfluences[0] = bl;
    stepSprings(this, dt, t); if (this.onUpdate) this.onUpdate(o, t, k);
  }
}
