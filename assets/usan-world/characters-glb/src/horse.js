/* characters-glb · 말의 시계. 기수와 따로 돈다: 말은 빠르기만 보고 서기 · 걷기 · 질주를 고르고, 기수는 제 동작만 한다
   근경(뼈)과 원경(행렬 표)이 이 시계 하나를 함께 본다 → 단계가 바뀌어도 말의 걸음이 이어진다 */
import { rateOf, beat, joinTime } from './actor.js';
export const GAITS = ['idle', 'walk', 'gallop'];
export class HorseClock {
  constructor(M, seed) { this.M = M; this.slot = 'idle'; this.t = (seed || 0) % 1 * M.clips.idle.clip.duration; this.prev = null; this.pt = 0; this.k = 1; this.seed = seed || 0; this.fade = .28; }
  /* 처음부터 달리는 말로 세운다 */
  start(v) { this.slot = this.gait(v); this.prev = null; this.k = 1; this.t = this.seed % 1 * this.M.clips[this.slot].clip.duration; return this; }
  gait(v) { const c = this.M.clips; if (v < .25) return 'idle'; const e = Math.sqrt(Math.max(.5, c.walk.speed) * Math.max(3, c.gallop.speed)); return v > e * (this.slot === 'gallop' ? .88 : 1.12) ? 'gallop' : 'walk'; }
  /* 나아간 거리(m)를 돌려준다 */
  step(dt, v) {
    const c = this.M.clips, g = this.gait(v); if (g !== this.slot && this.k > .5) { this.prev = this.slot; this.pt = this.t; this.t = this.slot !== 'idle' && g !== 'idle' ? joinTime(c[this.slot], c[g], this.t) : this.seed % 1 * c[g].clip.duration; this.slot = g; this.k = 0; }
    const run = (s, t) => (t + dt * rateOf(c[s], s === 'gallop' ? 'run' : s, v)) % c[s].clip.duration, pace = (s, t) => s === 'idle' ? 0 : c[s].speed * rateOf(c[s], 'run', v) * beat(c[s], t); let go = pace(this.slot, this.t) * this.k; if (this.k < 1) go += pace(this.prev, this.pt) * (1 - this.k);
    this.t = run(this.slot, this.t); if (this.k < 1) { this.pt = run(this.prev, this.pt); this.k = Math.min(1, this.k + dt / this.fade); if (this.k === 1) this.prev = null; } return go * dt;
  }
}
