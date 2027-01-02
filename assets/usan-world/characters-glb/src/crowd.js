/* characters-glb · 군중과 거리별 단계
   화면에 보이는 키(픽셀)로 나눈다: 크게 보이는 몇 명은 GLB 전체 모션, 나머지는 원경 인스턴스. 느리면 근경 수를 먼저 줄인다 */
import { Actor, Clock } from './actor.js';
import { FarMesh, weaponId } from './far.js';
export const TIERS = {
  mobile:  { near: 6,  px: 64, tris: 420, horse: 420, fps: 20, lerp: false, lite: true,  shadow: false },
  desktop: { near: 24, px: 72,  tris: 800, horse: 800, fps: 20, lerp: true,  lite: false, shadow: true }
};
export class Crowd {
  constructor(T, o) { o = o || {}; this.T = T; this.tier = Object.assign({}, TIERS[o.tier] || TIERS.desktop, o.set); this.group = new T.Group(); this.group.name = 'characters-glb'; this.units = []; this.far = new Map(); this.pool = new Map(); this.budget = 1; this.sort = 0; this.frame = 0; this.ms = 16; this.govern = o.govern !== false; this.ground = o.ground || null; this.tmp = { f: new T.Frustum(), m: new T.Matrix4(), s: new T.Sphere(), v: new T.Vector3() }; this.stat = { near: 0, far: 0 }; this.blob = blobs(T); this.group.add(this.blob); }
  /* 원경 모양을 미리 만든다. 끝나기 전에도 근경은 나온다 */
  async prepare(asset, mount) { const t = this.tier, mk = (A, M, tris) => { if (!this.far.has(A)) { this.far.set(A, null); return FarMesh.make(this.T, A, M, { tris, fps: t.fps, lerp: t.lerp, lite: t.lite, shadow: t.shadow }).then((f) => { if (this.dead) { f.dispose(); return; } this.far.set(A, f); this.group.add(f.group); }); } }; await mk(asset, mount, t.tris); if (mount) await mk(mount, null, t.horse); }
  /* o: { x, z, yaw, speed, slot, size, mount } */
  add(asset, o) { o = o || {}; const u = { asset, mount: o.mount || null, x: o.x || 0, y: 0, z: o.z || 0, yaw: o.yaw || 0, speed: o.speed || 0, v: o.speed || 0, size: o.size || 1, clock: new Clock(asset), actor: null, want: false, px: 0, vis: true, steer: o.steer || null, home: [o.x || 0, o.z || 0] }; if (o.slot) { u.clock.slot = o.slot; u.clock.t = (o.phase || 0) * asset.clips[o.slot].clip.duration; } this.units.push(u); return u; }
  /* n 명을 줄지어 세운다. p: { gap, speed, slot, yaw, seed, columns, mounted, place(i, rnd) → {x, z, yaw} } */
  fill(n, p) {
    p = Object.assign({ gap: 1.5, speed: 0, yaw: 0, seed: 1 }, p); this.clear(); let s = p.seed * 7919 % 2147483647 || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, w = Math.min(n, p.columns || Math.ceil(Math.sqrt(n * 2))), rows = Math.ceil(n / w);
    for (let i = 0; i < n; i++) { const [A, M] = this.sets[i % this.sets.length], ride = p.mounted !== undefined ? p.mounted : !!A.entry.mounted, g = p.gap * (ride ? 2 : 1), far = g * (ride ? 1.6 : 1.1), cols = Math.min(w, n - Math.floor(i / w) * w), at = p.place ? p.place(i, rnd) : { x: ((i % w) - (cols - 1) / 2) * g + (n > 1 ? (rnd() - .5) * g * .35 : 0), z: ((rows - 1) / 2 - Math.floor(i / w)) * far + (n > 1 ? (rnd() - .5) * g * .35 : 0) }; this.add(A, { x: at.x, z: at.z, yaw: at.yaw === undefined ? p.yaw : at.yaw, speed: p.speed * (n > 1 ? .95 + rnd() * .1 : 1), slot: p.slot || (ride ? 'cavalry_gallop_slash' : 'idle'), phase: n > 1 ? rnd() : 0, size: n > 1 ? .96 + rnd() * .08 : 1, mount: M }); } this.sort = 0; return this;
  }
  play(u, slot, o) { (u.actor || u.clock).play(slot, o); }
  slotOf(u) { return (u.actor || u.clock).slot; }
  clear() { for (const u of this.units) if (u.actor) this.release(u); this.units = []; }
  take(u) { const k = u.asset.id + (u.mount ? '+' + u.mount.id : ''), p = this.pool.get(k) || (this.pool.set(k, []), this.pool.get(k)), a = p.pop() || new Actor(this.T, u.asset, { mount: u.mount, shadow: this.tier.shadow }); a.poolKey = k; a.restore(u.clock.snapshot(), u.v / u.size); this.group.add(a.root); u.actor = a; }
  release(u) { const a = u.actor; u.clock.set(a.snapshot()); this.group.remove(a.root); this.pool.get(a.poolKey).push(a); u.actor = null; }
  update(dt, camera, height) {
    const T = this.T, q = this.tmp, t = this.tier, U = this.units, cp = camera.position; this.frame++; camera.updateMatrixWorld(); q.f.setFromProjectionMatrix(q.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const scale = (height || 800) / (2 * Math.tan(camera.fov * Math.PI / 360)) / (camera.zoom ? 1 / camera.zoom : 1);
    for (const u of U) { const dx = u.x - cp.x, dy = u.y + 1 - cp.y, dz = u.z - cp.z; u.px = u.asset.height * u.size * scale / Math.max(.1, Math.sqrt(dx * dx + dy * dy + dz * dz)); q.s.center.set(u.x, u.y + 1, u.z); q.s.radius = u.mount ? 2.6 : 1.9; u.vis = q.f.intersectsSphere(q.s); }
    if ((this.sort -= dt) <= 0) { this.sort = .2; let n = Math.max(1, Math.round(t.near * this.budget)); const S = U.slice().sort((a, b) => (b.px * (b.actor ? 1.12 : 1) * (b.vis ? 1 : .01)) - (a.px * (a.actor ? 1.12 : 1) * (a.vis ? 1 : .01))); for (const u of S) { const far = this.far.get(u.asset), ready = far && (!u.mount || this.far.get(u.mount)); u.want = n > 0 && u.vis && (u.px > t.px * (u.actor ? .9 : 1)) || (!ready && n > 0); if (u.want) n--; } }
    for (const f of this.far.values()) if (f) f.begin(); let near = 0, far = 0, b = 0;
    for (const u of U) {
      u.v += (u.speed - u.v) * Math.min(1, dt * 3); if (u.steer) u.steer(u, dt); if (u.want && !u.actor) this.take(u); else if (!u.want && u.actor) this.release(u); let go;
      if (u.actor) { const a = u.actor; a.setSpeed(u.v / u.size); go = a.update(dt) * u.size; } else go = u.clock.step(dt, u.v / u.size) * u.size;
      u.x += Math.sin(u.yaw) * go; u.z += Math.cos(u.yaw) * go; u.y = this.ground ? this.ground(u.x, u.z) : 0;
      if (u.actor) { const r = u.actor.root; r.position.set(u.x, u.y, u.z); r.rotation.y = u.yaw; r.scale.setScalar(u.size); r.visible = u.vis; near++; }
      else if (u.vis) { const f = this.far.get(u.asset); if (!f) continue; const c = u.clock; f.put(u.x, u.y, u.z, u.yaw, u.size, c.slot, c.t, c.prev, c.pt, c.k, weaponId(c.slot, u.asset.arm)); if (u.mount && c.slot === 'cavalry_gallop_slash') { const h = this.far.get(u.mount); if (h) { const d = h.rows.gallop.d, R = u.asset.clips[c.slot], n = Math.max(1, Math.round(R.clip.duration / d)); h.put(u.x, u.y, u.z, u.yaw, u.size, 'gallop', c.t / R.clip.duration * n % 1 * d, null, 0, 1, 0); } } far++; }
      if (!t.shadow && u.vis && b < 1024) { const r = (u.mount ? 2.0 : .95) * u.size; q.m.makeScale(r, 1, r); q.m.setPosition(u.x, u.y + .012, u.z); this.blob.setMatrixAt(b++, q.m); }
    }
    for (const f of this.far.values()) if (f) f.end(); this.blob.count = b; this.blob.visible = b > 0; if (b) this.blob.instanceMatrix.needsUpdate = true; this.stat.near = near; this.stat.far = far;
  }
  /* 한 장에 걸린 시간(ms)을 알려 주면 근경 수를 조절한다 */
  pace(ms, goal) { if (!this.govern || ms > 400) return; goal = goal || 1000 / 45; this.ms += (ms - this.ms) * .06; if ((this.wait = (this.wait || 0) + ms) < 1200) return; this.wait = 0; if (this.ms > goal * 1.1) this.budget = Math.max(.15, this.budget * .75); else if (this.ms < goal * .8) this.budget = Math.min(1, this.budget * 1.12); }
  dispose() { this.dead = true; this.clear(); for (const p of this.pool.values()) p.forEach((a) => a.dispose()); this.pool.clear(); for (const f of this.far.values()) if (f) f.dispose(); this.far.clear(); this.blob.geometry.dispose(); this.blob.material.map.dispose(); this.blob.material.dispose(); this.blob.dispose(); this.group.removeFromParent(); }
}
/* 그림자를 쓰지 않는 기기의 발밑 그늘 */
function blobs(T) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.5, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }), 1024); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 1; return m; }
