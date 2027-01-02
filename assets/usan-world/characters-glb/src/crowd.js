/* characters-glb · 군중과 거리별 단계
   화면에 보이는 키(픽셀)로 나눈다: 크게 보이는 몇 명은 GLB 전체 모션, 나머지는 원경 인스턴스. 느리면 근경 수를 먼저 줄인다 */
import { Actor, Clock } from './actor.js';
import { FarMesh, weaponId } from './far.js';
import { HorseClock } from './horse.js';
export const TIERS = {
  mobile:  { near: 6,  px: 64, tris: 420, horse: 420, fps: 20, hfps: 40, lerp: false, lite: true,  shadow: false },
  desktop: { near: 24, px: 72,  tris: 800, horse: 800, fps: 20, hfps: 30, lerp: true,  lite: false, shadow: true }
};
export class Crowd {
  constructor(T, o) { o = o || {}; this.T = T; this.tier = Object.assign({}, TIERS[o.tier] || TIERS.desktop, o.set); this.group = new T.Group(); this.group.name = 'characters-glb'; this.units = []; this.far = new Map(); this.pool = new Map(); this.budget = 1; this.sort = 0; this.frame = 0; this.ms = 16; this.govern = o.govern !== false; this.ik = o.ik !== false; this.ground = o.ground || null; this.platforms = []; this.seeds = 0; this.hit = { y: 0, id: 'g' }; this.surface = (x, z) => this.support(x, z); this.tmp = { q: new T.Quaternion(), r: new T.Quaternion(), e: new T.Euler(), p: new T.Vector3(), n: new T.Vector3(), up: new T.Vector3(0, 1, 0), sc: new T.Vector3(), w: new T.Matrix4(), c: new T.Vector3(), f: new T.Frustum(), m: new T.Matrix4(), s: new T.Sphere(), v: new T.Vector3() }; this.stat = { near: 0, far: 0 }; this.blob = blobs(T); this.group.add(this.blob); }
  /* 원경 모양을 미리 만든다. 끝나기 전에도 근경은 나온다 */
  async prepare(asset, mount) { const t = this.tier, mk = (A, M, tris) => { if (!this.far.has(A)) { this.far.set(A, null); return FarMesh.make(this.T, A, M, { tris, fps: A.kind === 'mount' ? t.hfps : t.fps, lerp: t.lerp, lite: t.lite, shadow: t.shadow }).then((f) => { if (this.dead) { f.dispose(); return; } this.far.set(A, f); this.group.add(f.group); }); } }; await mk(asset, mount, t.tris); if (mount) await mk(mount, null, t.horse); }
  /* o: { x, z, yaw, speed, slot, size, mount, mounted, seed, tempo }
     seed 는 걸음이 시작하는 때(0~1). 비우면 차례대로 고르게 흩어진다 */
  add(asset, o) {
    o = o || {}; const seed = o.seed === undefined ? (this.seeds++ * .7548776662) % 1 : o.seed, tempo = o.tempo || 1, u = { asset, mount: o.mount || null, x: o.x || 0, y: 0, z: o.z || 0, yaw: o.yaw || 0, speed: o.speed || 0, v: o.speed || 0, size: o.size || 1, seed, tempo, clock: new Clock(asset, seed, tempo), horse: null, actor: null, want: false, px: 0, vis: true, steer: o.steer || null, sway: o.sway || 0, on: null, lx: 0, lz: 0, lyaw: 0, off: 0, vy: 0, base: 0, cx: 0, cz: 0, sid: null, nx: 0, nz: 0, cold: true, home: [o.x || 0, o.z || 0] };
    if (u.mount) u.horse = new HorseClock(u.mount, (seed * 1.618 + .31) % 1).start(u.v); if (o.slot) { u.clock.slot = o.slot; const c = asset.clips[o.slot]; u.clock.t = c.loop ? seed * c.clip.duration : 0; if (c.loop) u.clock.base = o.slot; } u.clock.mounted = !!o.mounted && !!u.mount; this.units.push(u); return u;
  }
  /* n 명을 줄지어 세운다. p: { gap, speed, slot, yaw, seed, columns, mounted, place(i, rnd) → {x, z, yaw} } */
  fill(n, p) {
    p = Object.assign({ gap: 1.5, speed: 0, yaw: 0, seed: 1 }, p); this.clear(); let s = p.seed * 7919 % 2147483647 || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, w = Math.min(n, p.columns || Math.ceil(Math.sqrt(n * 2))), rows = Math.ceil(n / w);
    for (let i = 0; i < n; i++) { const [A, M] = this.sets[i % this.sets.length], ride = p.mounted !== undefined ? p.mounted : !!A.entry.mounted, g = p.gap * (ride ? 2 : 1), far = g * (ride ? 1.6 : 1.1), cols = Math.min(w, n - Math.floor(i / w) * w), at = p.place ? p.place(i, rnd) : { x: ((i % w) - (cols - 1) / 2) * g + (n > 1 ? (rnd() - .5) * g * .35 : 0), z: ((rows - 1) / 2 - Math.floor(i / w)) * far + (n > 1 ? (rnd() - .5) * g * .35 : 0) }; this.add(A, { x: at.x, z: at.z, yaw: at.yaw === undefined ? p.yaw : at.yaw, speed: p.speed, sway: n > 1 ? .05 : 0, slot: p.slot || (ride ? 'cavalry_gallop_slash' : 'idle'), mounted: ride, /* 옆 · 앞 · 대각선 사람과 걸음이 늘 어긋나는 배치(R2 수열) */ seed: n > 1 ? ((i % w) * .7548776662 + Math.floor(i / w) * .5698402910 + p.seed * .37) % 1 : 0, tempo: n > 1 ? .94 + rnd() * .12 : 1, size: n > 1 ? .96 + rnd() * .08 : 1, mount: M }); } this.sort = 0; return this;
  }
  play(u, slot, o) { (u.actor || u.clock).play(slot, o); }
  /* 모두에게 같은 동작을 시키되 spread 초 안에서 저마다 다른 때에 시작한다 */
  playAll(slot, o) { o = Object.assign({ spread: .6 }, o); for (const u of this.units) u.due = { slot, in: (u.seed * 2.618 + .17) % 1 * o.spread, o, speed: o.speed }; }
  setMounted(u, on) { u.clock.mounted = !!on && !!u.mount; if (u.actor) u.actor.setMounted(on); else u.clock.play(on ? 'ride' : 'idle'); }
  /* 움직이는 발판을 더한다. 발판은 부르는 쪽이 옮기고 platform.update(dt) 를 먼저 부른다 */
  addPlatform(p) { this.platforms.push(p); return p; }
  /* 발판 위에 태운다. x · z · yaw 는 발판 좌표 */
  board(u, p, x, z, yaw) { u.on = p; u.lx = x; u.lz = z; u.lyaw = yaw || 0; u.off = u.vy = u.cx = u.cz = 0; u.cold = true; u.base = 0; const y = p.deck(x, z), w = p.world(x, y === null ? 0 : y, z); u.x = w.x; u.y = w.y; u.z = w.z; u.yaw = p.yaw + u.lyaw; u.sid = p.id; return u; }
  /* (x, z) 아래에서 가장 높은 것: 발판 또는 땅 */
  support(x, z) { const h = this.hit; h.y = this.ground ? this.ground(x, z) : 0; h.id = 'g'; for (const p of this.platforms) { const y = p.height(x, z); if (y !== null && y > h.y) { h.y = y; h.id = p.id; } } return h; }
  slotOf(u) { return (u.actor || u.clock).slot; }
  clear() { for (const u of this.units) if (u.actor) this.release(u); this.units = []; }
  take(u) { const k = u.asset.id + (u.mount ? '+' + u.mount.id : ''), p = this.pool.get(k) || (this.pool.set(k, []), this.pool.get(k)), a = p.pop() || new Actor(this.T, u.asset, { mount: u.mount, shadow: this.tier.shadow }); a.poolKey = k; a.seed = u.seed; a.tempo = u.tempo; if (u.horse) { a.horse = u.horse; a.shared = true; } a.mounted = u.clock.mounted; a.restore(u.clock.snapshot(), u.v / u.size); this.group.add(a.root); u.actor = a; }
  release(u) { const a = u.actor; u.clock.set(a.snapshot()); this.group.remove(a.root); this.pool.get(a.poolKey).push(a); u.actor = null; }
  update(dt, camera, height) {
    const T = this.T, q = this.tmp, t = this.tier, U = this.units, cp = camera.position; this.frame++; camera.updateMatrixWorld(); q.f.setFromProjectionMatrix(q.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const scale = (height || 800) / (2 * Math.tan(camera.fov * Math.PI / 360)) / (camera.zoom ? 1 / camera.zoom : 1);
    for (const u of U) { const dx = u.x - cp.x, dy = u.y + 1 - cp.y, dz = u.z - cp.z; u.px = u.asset.height * u.size * scale / Math.max(.1, Math.sqrt(dx * dx + dy * dy + dz * dz)); q.s.center.set(u.x, u.y + 1, u.z); q.s.radius = u.mount ? 2.6 : 1.9; u.vis = q.f.intersectsSphere(q.s); }
    if ((this.sort -= dt) <= 0) { this.sort = .2; let n = Math.max(1, Math.round(t.near * this.budget)); const S = U.slice().sort((a, b) => (b.px * (b.actor ? 1.12 : 1) * (b.vis ? 1 : .01)) - (a.px * (a.actor ? 1.12 : 1) * (a.vis ? 1 : .01))); for (const u of S) { const far = this.far.get(u.asset), ready = far && (!u.mount || this.far.get(u.mount)); u.want = n > 0 && u.vis && (u.px > t.px * (u.actor ? .9 : 1)) || (!ready && n > 0); if (u.want) n--; } }
    for (const f of this.far.values()) if (f) f.begin(); let near = 0, far = 0, b = 0;
    this.time = (this.time || 0) + dt; const rough = !!this.ground || this.platforms.length > 0;
    for (const u of U) {
      if (u.due && (u.due.in -= dt) <= 0) { const d = u.due; u.due = null; if (d.speed !== undefined) u.speed = d.speed; if (!/^(idle|walk|run)$/.test(d.slot) || !/^(idle|walk|run)$/.test(this.slotOf(u))) this.play(u, d.slot, d.o); }
      /* 저마다 조금 빨라졌다 느려진다. 평균이 같아 오래 달려도 줄이 무너지지 않는다 */ const aim = u.sway ? u.speed * (1 + u.sway * Math.sin(this.time * .7 + u.seed * 6.283)) : u.speed; u.v += (aim - u.v) * Math.min(1, dt * 3); if (u.steer) u.steer(u, dt); if (u.want && !u.actor) this.take(u); else if (!u.want && u.actor) this.release(u); let go; const a = u.actor;
      if (a) { a.setSpeed(u.v / u.size); go = a.update(dt) * u.size; } else { const k = u.clock; go = k.step(dt, u.v / u.size); if (k.riding > 0 && u.horse) go += u.horse.step(dt, u.v / u.size) * k.riding; go *= u.size; }
      this.move(u, go, dt); const ride = (a || u.clock).riding || 0; this.pose(u, ride, rough, dt);
      if (a) { const r = a.root; r.position.set(u.x, u.y, u.z); r.quaternion.copy(q.q); r.scale.setScalar(u.size); r.visible = u.vis; if (rough && this.ik && u.vis) a.plant(this.surface, dt, { base: u.base + Math.min(0, u.off), size: u.size, k: 1 - Math.min(1, Math.max(0, (u.off - .02) / .12)) }); near++; }
      else if (u.vis) { const f = this.far.get(u.asset), h = u.mount && this.far.get(u.mount); if (!f) continue; const c = u.clock, cy = Math.cos(u.yaw), sy = Math.sin(u.yaw), air = Math.max(0, 1 - u.off / .1) * (1 - ride); q.w.compose(q.p.set(u.x, u.y, u.z), q.q, q.sc.setScalar(u.size)); if (ride > .02 && h) { u.hi = h.put(q.w.elements, u.horse, 0); const s = h.seat(u.horse), A = u.asset; q.m.makeTranslation((s[0] - A.hipAt.x) * ride, (s[1] + .11 * A.height / 1.75 - A.hipAt.y) * ride, (s[2] - A.hipAt.z) * ride); q.w.multiply(q.m); } u.fi = f.put(q.w.elements, c, weaponId(c.slot, u.asset.arm), (u.nx * cy - u.nz * sy) * air, (u.nx * sy + u.nz * cy) * air); far++; }
      if (!t.shadow && u.vis && b < 1024) { const r = (ride > .5 ? 2.0 : .95) * u.size; q.r.setFromUnitVectors(q.up, q.n.set(-u.nx, 1, -u.nz).normalize()); q.m.compose(q.p.set(u.x, u.base + .014, u.z), q.r, q.sc.set(r, 1, r)); this.blob.setMatrixAt(b++, q.m); }
    }
    for (const f of this.far.values()) if (f) f.end(); this.blob.count = b; this.blob.visible = b > 0; if (b) this.blob.instanceMatrix.needsUpdate = true; this.stat.near = near; this.stat.far = far;
  }
  /* 몸 옮기기. 발판 위에서는 발판 좌표로 걷고, 끝을 넘으면 그 장의 세계 자리 · 방향 · 빠르기를 이어받는다 */
  move(u, go, dt) {
    const p = u.on, c = this.tmp.c, xx = u.x, zz = u.z; let n, id, gv;
    if (p) {
      const y0 = p.deck(u.lx, u.lz); u.lx += Math.sin(u.lyaw) * go; u.lz += Math.cos(u.lyaw) * go; const y = p.deck(u.lx, u.lz); u.ly = y === null ? y0 : y; const w = p.world(u.lx, u.ly, u.lz); u.x = w.x; u.z = w.z; n = w.y; id = p.id; u.yaw = p.yaw + u.lyaw; gv = (n - u.base) / dt;
      /* 끝을 넘었거나, 땅이 발판보다 높아지는 곳(두 면이 만나는 선)이면 갈아탄다 */
      if (y === null || this.ground && this.ground(u.x, u.z) >= n) { p.speed(u.lx, u.ly, u.lz, c); u.cx = c.x; u.cz = c.z; u.on = null; u.left = true; }
    } else { u.x += Math.sin(u.yaw) * go + u.cx * dt; u.z += Math.cos(u.yaw) * go + u.cz * dt; if (u.cx || u.cz) { const k = Math.exp(-dt / .2); u.cx *= k; u.cz *= k; if (Math.abs(u.cx) + Math.abs(u.cz) < .002) u.cx = u.cz = 0; } }
    if (!u.on) { const g = this.support(u.x, u.z); n = g.y; id = g.id; gv = id === u.sid ? (n - u.base) / dt : (this.support(2 * u.x - xx, 2 * u.z - zz).y - n) / dt; }
    this.ride(u, n, id, gv, dt);
  }
  /* 몸의 높이. 땅에 붙어 가다가, 땅이 꺾이거나 발판이 바뀌면 오르내리던 빠르기를 이어받는다
     떠 있으면 중력으로 떨어지고, 눌리면 무릎이 받아 낸다(몸만 낮아지고 발은 Foot IK 가 땅에 둔다) */
  ride(u, n, id, gv, dt) {
    if (u.cold || !(dt > 0)) { u.y = n; u.base = n; u.sid = id; u.off = u.vy = 0; return; } gv = Math.max(-6, Math.min(6, gv)); let y = u.y + u.vy * dt; const rel = u.vy - gv;
    if (Math.abs(y - n) < .012 && Math.abs(rel) < .3) { /* 붙어 간다. 남은 차이는 몇 장에 걸쳐 없앤다 */ const d = (y - n) * .7; u.vy = gv; y = Math.abs(d) < 1e-4 ? n : n + d; }
    else if (y > n) { u.vy -= 9.8 * dt; } else { const w = 11; u.vy += (w * w * (n - y) - 2 * w * rel) * dt; if (y < n - .16) y = n - .16; }
    u.y = y; u.base = n; u.sid = id; u.off = y - n;
  }
  /* 땅의 기울기와 몸의 방향. 말은 몸통째 기울고, 사람은 곧게 선다(발은 Foot IK 가 맞춘다). 결과는 tmp.q */
  pose(u, ride, rough, dt) {
    const q = this.tmp; if (rough) { const e = .2, k = u.cold ? 1 : 1 - Math.exp(-dt / .08), lim = (v) => Math.max(-.7, Math.min(.7, v)), gx = (this.support(u.x + e, u.z).y - this.support(u.x - e, u.z).y) / (2 * e), gz = (this.support(u.x, u.z + e).y - this.support(u.x, u.z - e).y) / (2 * e); u.nx += (lim(gx) - u.nx) * k; u.nz += (lim(gz) - u.nz) * k; } u.cold = false;
    q.q.setFromAxisAngle(q.up, u.yaw); if (rough && ride > .02) { q.n.set(-u.nx, 1, -u.nz).normalize(); q.r.setFromUnitVectors(q.up, q.n); if (ride < 1) q.r.slerp(q.e0 || (q.e0 = new this.T.Quaternion()), 1 - ride); q.q.premultiply(q.r); }
  }
  /* 한 장에 걸린 시간(ms)을 알려 주면 근경 수를 조절한다 */
  pace(ms, goal) { if (!this.govern || ms > 400) return; goal = goal || 1000 / 45; this.ms += (ms - this.ms) * .06; if ((this.wait = (this.wait || 0) + ms) < 1200) return; this.wait = 0; if (this.ms > goal * 1.1) this.budget = Math.max(.15, this.budget * .75); else if (this.ms < goal * .8) this.budget = Math.min(1, this.budget * 1.12); }
  dispose() { this.dead = true; this.clear(); for (const p of this.pool.values()) p.forEach((a) => a.dispose()); this.pool.clear(); for (const f of this.far.values()) if (f) f.dispose(); this.far.clear(); this.blob.geometry.dispose(); this.blob.material.map.dispose(); this.blob.material.dispose(); this.blob.dispose(); this.group.removeFromParent(); }
}
/* 그림자를 쓰지 않는 기기의 발밑 그늘 */
function blobs(T) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.5, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }), 1024); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 1; return m; }
