/* One Earth VR · 장면별 환경음. 음원 파일 없이 공용 믹서(assets/audio-engine/usn-audio-mixer.js)가 브라우저 안에서 합성한다
   · 켜기 전에는 AudioContext 도 만들지 않는다. 켜는 것은 언제나 방문자의 누름이고, 화면을 벗어나면 멈추고 스스로 다시 켜지 않는다
   · 장면이 바뀌면 그림이 밝아지는 때에 맞춰 1.8초 동안 겹치며 바뀐다
   · 녹음된 해설이 나오는 동안만 -10 dB 로 내려간다(0.35초에 내리고 3초에 걸쳐 돌아온다). 자막만 보여 주는 해설에서는 내리지 않는다
   · 수면 타이머를 켜면 믹서의 '밤의 서재' 음색이 된다: 천둥과 높은 소리가 없고, 마지막 3분의 1 동안 작아지다 꺼진다
   공용 믹서 파일은 고치지 않는다. 여기서는 믹서 v1.0.0 의 bus(모으는 곳), stock(재료), gate(켜고 끄는 문), live(지금 나는 소리)를 함께 쓴다 */
const AUTO = {
  colosseum: { id: 'wind' },
  normandy: { id: 'waves', thunder: .16 },      /* 파도 위에 먼 천둥만 얹는다. 믹서의 '폭풍우'에는 비가 섞여 있어 쓰지 않는다 */
  stardust: { id: 'space' }
};
/* 소리마다 쓰는 믹서의 재료. 만드는 데 0.1~0.3초가 걸려, 바꾸기 직전에 먼저 만들어 둔다. 바꾸는 도중에 만들면 그동안 램프가 앞서가 소리가 튄다 */
const NEED = { waves: 'pink surf white brown', storm: 'pink drift brown thunder drops', wind: 'pink drift', desert: 'pink white drift', rain: 'pink drift drops', deepsea: 'brown pink drift bubbles', space: 'drift pink', campfire: 'brown pink drift crackle crickets' };
export const DUCK = -10, SLEEP = [15, 30, 45, 60];

export class Ambience {
  constructor(o = {}) { this.M = globalThis.UsnAudioMixer; this.ctx = o.context || null; this.mix = null; this.pick = 'auto'; this.scene = null; this.th = null; this.says = false; this.onChange = () => {}; }
  get ok() { return !!this.M && !!(this.ctx || globalThis.AudioContext || globalThis.webkitAudioContext); }
  get on() { return !!this.mix && this.mix.on; }
  get minutes() { return this.mix ? this.mix.sleepMin : 0; }
  get id() { return this.pick === 'auto' ? (AUTO[this.scene] || AUTO.colosseum).id : this.pick; }
  get far() { return this.pick === 'auto' && AUTO[this.scene] && AUTO[this.scene].thunder || 0; }
  static list() { return globalThis.UsnAudioMixer ? globalThis.UsnAudioMixer.SCENES : []; }
  static names() { return globalThis.UsnAudioMixer ? globalThis.UsnAudioMixer.NAMES : {}; }

  ready() {
    if (this.mix) return this.mix; const A = globalThis.AudioContext || globalThis.webkitAudioContext; this.ctx = this.ctx || new A({ latencyHint: 'playback' });
    /* 화면을 벗어날 때는 leave() 가 짧게 줄인 뒤 멈추므로 믹서 스스로 끊게 두지 않는다 */
    const m = this.mix = this.M.create({ context: this.ctx, duckDb: DUCK, whenHidden: 'keep' }); m._build(); m.says = this.says;
    m.listen(k => { if (k === 'sleepend' || k === 'stop') m.standard(); if (/^(start|stop|hold|sleep|sleepend)$/.test(k)) this.onChange(k); }); return m;
  }
  warm(id = this.id) { const m = this.mix; (NEED[id] || '').split(' ').forEach(k => k && m.stock.get(k)); if (this.far) m.stock.get('thunder'); }
  /* 누른 그 순간에 부른다. 소리가 실제로 돌기 시작하면 true */
  start() {
    if (!this.ok) return Promise.resolve(false); const m = this.ready(); this.warm(); const t = this.ctx.currentTime, key = this.id + (m.mode === 'night' ? '*' : '');
    /* 꺼져 있는 동안 장면이 바뀌었으면 앞 장면의 소리가 새어 나오지 않게 먼저 치운다 */
    if (!m.on) { for (const k in m.live) if (k !== key) { m._drop(m.live[k], .02, t); delete m.live[k]; } if (this.th && !this.far) this.hush(.02); }
    const p = m.play(this.id); this.thunder(); return p;
  }
  stop() { if (this.on) this.mix.stop(); }
  toggle() { if (this.on) { this.stop(); return Promise.resolve(null); } return this.start(); }
  /* 'auto' 또는 환경음 8종의 이름 */
  choose(k) { this.pick = k; return this.start(); }
  /* 장면이 바뀌었을 때. 켜져 있을 때만 소리를 바꾼다 */
  to(scene) { if (scene === this.scene) return; this.scene = scene; if (this.on) { this.warm(); this.mix.play(this.id); this.thunder(); } }
  sleep(min) { if (!this.ok) return Promise.resolve(false); const m = this.ready(); if (min) { this.warm(); const p = m.night(this.id, { minutes: min }); this.thunder(); return p; } m.sleep(0); m.standard(); if (m.on) this.thunder(); return Promise.resolve(true); }
  talk(b) { if (b === this.says) return; this.says = b; if (this.mix) this.mix.speech(b); }
  /* 화면을 벗어났다: 0.12초에 줄이고 그 자리에서 멈춘다. 남은 수면 시간도 함께 멈춘다 */
  leave() { const m = this.mix; if (!this.on) return; m.gate.to(0, .12, this.ctx.currentTime); setTimeout(() => m.hold(), 160); }
  /* VR 로 들어가는 누름에서 한 번: 헤드셋 안에서도 켤 수 있게 풀어 두고, 소리 재료를 미리 만들어 켜는 순간 화면이 걸리지 않게 한다 */
  prime() { if (!this.ok || this.on) return; const m = this.ready(), c = this.ctx; Promise.resolve(c.resume()).then(() => { if (!m.on) c.suspend(); }).catch(() => {}); Object.values(AUTO).forEach(a => this.warm(a.id)); m.stock.get('thunder'); }

  thunder() {
    const m = this.mix, want = m.mode === 'standard' ? this.far : 0; if (!want) { if (this.th) this.hush(m._cfg().fade); return; } if (this.th) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain(); s.buffer = m.stock.get('thunder'); s.loop = true; hp.type = 'highpass'; hp.frequency.value = 70; lp.type = 'lowpass'; lp.frequency.value = 320;
    s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(m.bus); const r = new m.gate.constructor(g.gain, 0); r.to(want, m._cfg().fade, t); s.start(t); this.th = { s, g, r };
  }
  hush(sec) { const { s, g, r } = this.th, t = this.ctx.currentTime; this.th = null; r.to(0, sec, t); s.stop(t + sec + .1); s.onended = () => g.disconnect(); }
  state() { return { ...(this.mix ? this.mix.state() : { on: false, context: 'none' }), pick: this.pick, scene: this.scene, id: this.id, thunder: !!this.th }; }
}
