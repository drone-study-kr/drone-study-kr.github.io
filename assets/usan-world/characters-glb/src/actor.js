/* characters-glb · 한 사람의 움직임. AnimationMixer + crossFadeTo(0.15~0.3초) + 보폭 맞추기
   · 전환 중에 또 전환해도 무게의 합은 늘 1 이다. 같은 동작을 다시 부르면 쌍둥이 action 으로 넘어가 처음 자세로 튀지 않는다
   · 걷기와 달리기는 왼발이 앞에 온 때를 맞춰 잇고, 재생 빠르기 = 실제 빠르기 ÷ 그 동작이 나아가는 빠르기
   · moved: 이번 장에 몸을 옮겨야 할 거리(m). 이만큼만 옮기면 전환 중에도 발이 미끄러지지 않는다 */
import { weaponFor } from './mannequin.js';
import { steady } from './hold.js';
export const FADE = [.15, .3], cl = (v, a, b) => v < a ? a : v > b ? b : v;
const LOCO = { idle: 1, walk: 1, run: 1 };
/* 빠르기에 맞는 걸음. 경계에서 오락가락하지 않게 지금 걸음 쪽으로 12% 당긴다 */
export function gaitOf(A, v, now) { if (v < .12) return 'idle'; const edge = Math.sqrt(Math.max(.3, A.clips.walk.speed) * Math.max(1, A.clips.run.speed)); return v > edge * (now === 'run' ? .88 : 1.12) ? 'run' : 'walk'; }
/* 그 동작을 지금 빠르기로 틀 때의 배속 */
export function rateOf(c, slot, v) { return (slot === 'walk' || slot === 'run' || slot === 'gallop' || slot === 'cavalry_gallop_slash') && c.speed > 0 ? cl(v / c.speed, .5, 2) : 1; }
/* 그 동작이 1초에 나아가는 거리 */
export function paceOf(c, slot, v, t) { if (slot === 'idle') return 0; if (c.loop) return c.speed * rateOf(c, slot, v) * beat(c, t); const u = t / c.clip.duration, w = c.window; return c.travel && u >= w[0] && u <= w[1] ? c.travel / ((w[1] - w[0]) * c.clip.duration) : 0; }
/* 한 걸음 안에서 빨라졌다 느려지는 몫. 평균은 1 */
export function beat(c, t) { const p = c.pace; if (!p) return 1; const x = (t / c.clip.duration % 1) * (p.length - 1), i = x | 0; return p[i] + (p[Math.min(p.length - 1, i + 1)] - p[i]) * (x - i); }
/* 막 시작한 동작의 무게는 mixer 가 한 번 돌기 전까지 0 이다 */
const W = (e) => e.fresh ? 0 : e.a.getEffectiveWeight();
/* 한 번짜리 동작은 이만큼 남았을 때 다음으로 넘어간다 */
const tail = (c) => Math.min(.2, c.clip.duration * .3);
/* 걸음이 이어지는 시각 */
export function joinTime(a, b, t) { const d = a.clip.duration, u = ((t / d - (a.phase || 0) + (b.phase || 0)) % 1 + 1) % 1; return u * b.clip.duration; }
/* 말 탄 동작 한 바퀴에 말은 몇 걸음 뛰나 */
export function strides(rider, horse) { return Math.max(1, Math.round(rider.clip.duration / horse.clip.duration)); }

/* 말과 짝지으면 그 말의 빠르기가 기마 동작의 빠르기다 */
export function bindMount(A, M) { const r = A.clips.cavalry_gallop_slash, h = M.clips.gallop; if (A.status.source === 'glb' && (A.entry.speeds || {}).cavalry_gallop_slash) return; r.speed = h.speed * strides(r, h) * h.clip.duration / r.clip.duration; }

export class Actor {
  constructor(T, asset, o) {
    o = o || {}; this.T = T; this.asset = asset; this.root = new T.Group(); this.root.name = 'actor-' + asset.id; this.body = asset.clone(asset.scene); this.root.add(this.body); this.mixer = new T.AnimationMixer(this.body); this.sets = {}; this.live = []; this.speed = 0; this.moved = 0; this.base = 'idle'; this.slot = null; this.cur = null; this.auto = true; this.weapons = []; this.onend = null;
    this.body.traverse((n) => { if (n.userData.weapon) { this.weapons.push(n); const src = asset.weapons && asset.weapons[n.userData.weapon]; if (src && src.userData.home) n.userData.home = src.userData.home; } if (n.isSkinnedMesh) n.skeleton.computeBoneTexture && !n.skeleton.boneTexture && n.skeleton.computeBoneTexture(); if (n.isMesh) n.castShadow = n.receiveShadow = o.shadow !== false; });
    if (o.mount) this.setMount(o.mount, o); this.play('idle', { now: true });
  }
  setMount(asset, o) { this.mountAsset = asset; const b = this.mount = asset.clone(asset.scene); b.visible = false; b.traverse((n) => { if (n.isMesh) n.castShadow = n.receiveShadow = !o || o.shadow !== false; }); this.root.add(b); this.mountMix = new this.T.AnimationMixer(b); const c = asset.clips.gallop; this.mountAct = this.mountMix.clipAction(c.clip); this.mountAct.play(); }
  get weight() { return this.cur ? W(this.cur) : 0; }
  get time() { return this.cur ? this.cur.a.time : 0; }
  /* 쉬고 있는 action 을 고른다. 모두 사라지는 중이면 하나 더 만든다(0.15초 안에 연타할 때만 셋 이상이 된다) */
  pick(slot) { const c = this.asset.clips[slot], s = this.sets[slot] || (this.sets[slot] = []), idle = s.find((e) => !this.live.includes(e)); if (idle) return idle; const e = { slot, c, a: this.mixer.clipAction(s.length ? c.clip.clone() : c.clip) }; s.push(e); return e; }
  /* slot: 8칸 가운데 하나. o.fade 초(0.15~0.3 으로 자른다) · o.now 바로 · o.then 끝난 뒤의 동작 */
  play(slot, o) {
    o = o || {}; const A = this.asset, c = A.clips[slot]; if (!c) throw new Error('characters-glb: 없는 동작 ' + slot); if (LOCO[slot] && !o.keep) { this.base = slot; } if (this.cur && this.cur.slot === slot && c.loop && !o.now) return this;
    const fade = o.now ? 0 : cl(o.fade === undefined ? .22 : o.fade, FADE[0], FADE[1]), next = this.pick(slot), a = next.a, was = this.cur; let at = o.time || 0; if (was && o.time === undefined && was.slot !== 'idle' && LOCO[was.slot] && LOCO[slot] && slot !== 'idle') at = joinTime(was.c, c, was.a.time);
    a.reset(); a.setLoop(c.loop ? this.T.LoopRepeat : this.T.LoopOnce, c.loop ? Infinity : 1); a.clampWhenFinished = true; a.time = Math.min(at, c.clip.duration - 1e-4); a.timeScale = 1; a.setEffectiveWeight(1); a.play(); this.live = this.live.filter((e) => e !== next);
    if (fade && was) { for (const e of this.live) { const w = W(e); e.a.stopFading(); e.a.setEffectiveWeight(w); if (e !== was) e.a.fadeOut(fade); } was.a.crossFadeTo(a, fade, false); } else { this.live.forEach((e) => e.a.stop()); this.live = []; }
    next.fresh = !!(fade && was); this.live.push(next); this.cur = next; this.slot = slot; this.then = o.then || null; this.fade = fade; if (o.auto !== undefined) this.auto = o.auto; const hold = weaponFor(slot, A.arm); for (const w of this.weapons) w.visible = w.userData.weapon === hold; return this;
  }
  /* 실제 이동 빠르기(m/초). auto 면 서기 · 걷기 · 달리기를 알아서 고른다 */
  setSpeed(v) { this.speed = Math.max(0, v); return this; }
  update(dt) {
    const A = this.asset, cur = this.cur, c = cur.c; if (this.auto && LOCO[cur.slot]) { const g = gaitOf(A, this.speed, cur.slot); if (g !== cur.slot) this.play(g); }
    else if (!c.loop && cur.a.time >= c.clip.duration - tail(c)) { const done = cur.slot, go = this.then || (this.auto ? gaitOf(A, this.speed, this.base) : 'idle'); this.play(go, { fade: .25 }); if (this.onend) this.onend(done); }
    /* 두 걸음이 섞이는 동안에는 한 바퀴 도는 빠르기를 같게 둔다 */
    let f = 0, fw = 0; for (const e of this.live) if (e.slot === 'walk' || e.slot === 'run') { const w = W(e); f += w * rateOf(e.c, e.slot, this.speed) / e.c.clip.duration; fw += w; }
    this.moved = 0; let ride = 0; for (const e of this.live) { const w = W(e), step = e.slot === 'walk' || e.slot === 'run'; e.a.timeScale = step && fw > 1e-4 ? f / fw * e.c.clip.duration : rateOf(e.c, e.slot, this.speed); this.moved += w * dt * (step ? e.c.speed * e.a.timeScale * beat(e.c, e.a.time) : paceOf(e.c, e.slot, this.speed, e.a.time)); if (e.slot === 'cavalry_gallop_slash') ride += w; }
    this.mixer.update(dt); cur.fresh = this.cur.fresh = false; this.live = this.live.filter((e) => e === this.cur || e.a.enabled && e.a.getEffectiveWeight() > 0);
    if (this.mount) { this.mount.visible = ride > .02; if (ride > 0) { const e = this.live.find((q) => q.slot === 'cavalry_gallop_slash'), h = this.mountAsset.clips.gallop; if (e) { const n = strides(e.c, h), u = e.a.time / e.c.clip.duration * n % 1; this.mountAct.time = u * h.clip.duration; this.mountMix.update(0); const s = seatOffset(A, this.mountAsset, u); this.body.position.set(0, s[1] * ride, s[2] * ride); } } else this.body.position.set(0, 0, 0); }
    const held = this.weapons.find((w) => w.visible); if (held) { const s = this.live.map((e) => [e.slot, e.a.getEffectiveWeight(), e.c.source]); steady(this.T, this.body, held, s, this.tmp || (this.tmp = {})); } return this.moved;
  }
  snapshot() { const p = this.live.filter((e) => e !== this.cur).sort((a, b) => W(b) - W(a))[0]; return { slot: this.cur.slot, t: this.cur.a.time, prev: p ? p.slot : null, pt: p ? p.a.time : 0, k: p ? W(this.cur) : 1, then: this.then }; }
  restore(s, v) {
    this.speed = v; this.live.forEach((e) => e.a.stop()); this.live = []; this.cur = null;
    if (s.prev && s.k < .98) { /* 섞이던 만큼 섞인 채로 이어받는다: 동작의 시각은 세워 두고 전환만 k 까지 돌린다 */ this.play(s.prev, { now: true, time: s.pt, keep: true }); this.play(s.slot, { time: s.t, fade: .22, then: s.then, keep: true }); for (const e of this.live) e.a.timeScale = 0; this.mixer.update(.22 * s.k); this.cur.fresh = false; } else this.play(s.slot, { now: true, time: s.t, then: s.then }); this.update(0);
  }
  dispose() { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.body); if (this.mount) { this.mountMix.stopAllAction(); this.mountMix.uncacheRoot(this.mount); } this.root.traverse((n) => { if (n.isSkinnedMesh) n.skeleton.dispose(); }); this.root.removeFromParent(); }
}
/* 안장 높이 − 사람 골반 높이. 말의 등이 오르내리는 대로 사람도 오르내린다 */
export function seatOffset(A, M, u) { const P = M.seatPath, n = P.length - 1, x = u * n, i = Math.min(n - 1, x | 0), k = x - i, y = P[i][1] + (P[i + 1][1] - P[i][1]) * k, z = P[i][2] + (P[i + 1][2] - P[i][2]) * k, up = .11 * A.height / 1.75; return [0, y + up - A.hipAt.y, z - A.hipAt.z]; }

/* 원경용 시계: 뼈를 움직이지 않고 어느 동작의 몇 초인지만 센다. Actor 와 서로 이어받는다 */
export class Clock {
  constructor(asset) { this.asset = asset; this.slot = 'idle'; this.t = 0; this.prev = null; this.pt = 0; this.k = 1; this.fade = .22; this.then = null; this.base = 'idle'; }
  set(s) { this.slot = s.slot; this.t = s.t; this.prev = s.prev; this.pt = s.pt; this.k = s.k; this.then = s.then; }
  snapshot() { return { slot: this.slot, t: this.t, prev: this.k < 1 ? this.prev : null, pt: this.pt, k: this.k, then: this.then }; }
  play(slot, o) { const A = this.asset, c = A.clips[slot]; if (slot === this.slot && c.loop) return; const was = A.clips[this.slot]; this.pt = this.t; this.prev = this.slot; this.t = o && o.time || (LOCO[slot] && LOCO[this.slot] && slot !== 'idle' && this.slot !== 'idle' ? joinTime(was, c, this.t) : 0); this.slot = slot; this.k = 0; this.fade = cl(o && o.fade || .22, FADE[0], FADE[1]); this.then = o && o.then || null; }
  step(dt, v) {
    const A = this.asset; let c = A.clips[this.slot]; if (LOCO[this.slot]) { const g = gaitOf(A, v, this.slot); if (g !== this.slot) this.play(g); } else if (!c.loop && this.t >= c.clip.duration - tail(c)) this.play(this.then || gaitOf(A, v, 'walk'), { fade: .25 }); c = A.clips[this.slot];
    const adv = (slot, t) => { const q = A.clips[slot], d = q.clip.duration, n = t + dt * rateOf(q, slot, v); return q.loop ? n % d : Math.min(n, d - 1e-4); }, pace = paceOf(c, this.slot, v, this.t), p0 = this.k < 1 ? paceOf(A.clips[this.prev], this.prev, v, this.pt) : 0, moved = dt * (pace * this.k + p0 * (1 - this.k)); this.t = adv(this.slot, this.t); if (this.k < 1) { this.pt = adv(this.prev, this.pt); this.k = Math.min(1, this.k + dt / this.fade); } return moved;
  }
}
