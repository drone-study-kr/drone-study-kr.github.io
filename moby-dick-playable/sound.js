/* 소리: 공용 환경음 믹서(assets/audio-engine)로 파도와 바람을 깐다. 음원 파일은 없다
   · 덕킹: 솟구침 소리가 나는 동안, 그리고 해설 녹음이 생기면 해설이 말하는 동안 환경음이 -10 dB 내려간다
   · 밤의 서재: 1,000 Hz 로우패스, 돌발음 없음. 솟구침 소리는 아예 내지 않는다 */
export class Sound {
  constructor() { this.m = null; this.lv = { waves: 1, wind: .4 }; this.night = false; this.fns = []; this.fail = false; }
  get on() { return !!this.m && this.m.on; }
  make() { if (this.m || this.fail) return this.m; try { this.m = window.UsnAudioMixer.create({ volume: 1 }); this.m.listen((k, s) => this.fns.forEach(f => f(k, s))); } catch (e) { this.fail = true; } return this.m; }
  listen(f) { this.fns.push(f); }
  /* 누른 그 이벤트 안에서 부른다 */
  start() { if (!this.make()) return Promise.resolve(false); try { const p = this.m.mix(this.lv); return p.catch(() => false); } catch (e) { this.fail = true; this.m = null; return Promise.resolve(false); } }
  stop() { if (this.m) this.m.stop(); }
  levels(l) { this.lv = l; if (this.on) this.m.mix(l); }
  setNight(v, min) { this.night = v; if (!this.make()) return; if (v) { const on = this.on; if (min != null) this.m.sleep(min); if (on) { this.m.night('waves'); this.m.mix(this.lv); } else this.m._setMode('night'); } else { this.m.sleep(0); this.m.standard(); } }
  sleep(min) { if (this.m) this.m.sleep(min); }
  duck(v) { if (this.m) this.m.speech(v); }
  /* 해설 녹음이 생기면 여기에 잇는다: voice(audio, [[시작, 끝], …]) */
  voice(el, cues) { if (this.make()) this.m.attach(el, { cues, sleep: true }); }
  out() { const c = this.m.ctx; if (!this.bus) { this.bus = c.createGain(); this.bus.gain.value = (window.USAN_GUARD ? 1 / .355 : 1) * .5; this.bus.connect(c.destination); } return this.bus; }
  noise(name, type, hz0, hz1, env, peak, q = .7) { const c = this.m.ctx, t = c.currentTime + .02, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), L = env[env.length - 1][0]; s.buffer = this.m.stock.get(name); s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(hz0, t); f.frequency.exponentialRampToValueAtTime(hz1, t + L); g.gain.setValueAtTime(.0001, t); env.forEach(e => g.gain.linearRampToValueAtTime(Math.max(.0001, e[1] * peak), t + e[0])); s.connect(f); f.connect(g); g.connect(this.out()); s.start(t, Math.random() * 5); s.stop(t + L + .1); }
  thud(hz0, hz1, sec, peak) { const c = this.m.ctx, t = c.currentTime + .02, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(hz0, t); o.frequency.exponentialRampToValueAtTime(hz1, t + sec); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + sec); o.connect(g); g.connect(this.out()); o.start(t); o.stop(t + sec + .05); }
  /* 솟구침: rise 물이 부풀어 오름 → burst 수면을 뚫음 → slam 떨어짐 */
  hit(k) { if (!this.on || this.night || this.m.ctx.state !== 'running') return; if (k === 'rise') { this.duck(true); this.noise('brown', 'lowpass', 90, 320, [[2.4, .8], [3.1, 1], [3.8, 0]], .30); } else if (k === 'burst') { this.noise('pink', 'bandpass', 500, 2600, [[.12, 1], [1.1, .6], [3.4, 0]], .34, .5); this.noise('white', 'highpass', 2600, 5200, [[.2, .6], [1.5, .5], [5, 0]], .07); } else if (k === 'slam') { this.thud(74, 30, 1.9, .42); this.noise('pink', 'lowpass', 2600, 300, [[.05, 1], [.6, .7], [3.8, 0]], .50); this.noise('white', 'highpass', 2200, 6000, [[.3, .7], [2, .5], [6.5, 0]], .08); setTimeout(() => this.duck(false), 4200); } else if (k === 'end') this.duck(false); }
}
