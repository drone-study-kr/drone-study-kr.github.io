/* One Earth VR · 음성 해설. 녹음 파일만 재생한다(기계음 없음). 어느 장면에 어떤 녹음을 쓸지는 data/narration.json 한 곳에서 정한다
   · 자막의 시계는 audio.currentTime 하나다. 녹음이 없는 언어는 같은 문장을 자막으로만 보여 준다
   · 페이지는 소리 없이 열리고, 누른 그 순간에 play() 를 부른다 */
const L = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
const PACE = { ko: 7, en: 15, ja: 8, 'zh-TW': 5.2, 'zh-CN': 5.2 };      /* 자막만 볼 때 1초에 읽는 글자 수 */

export class Narration {
  constructor(base, url) { this.base = base; this.a = new Audio(); this.a.preload = 'none'; this.on = false; this.id = null; this.lang = 'ko'; this.seg = 0; this.clock = 0; this.line = ''; this.list = []; this.srt = new Map(); this.onChange = this.onLine = this.onError = () => {}; this.ready = fetch(url).then(r => { if (!r.ok) throw new Error('narration.json ' + r.status); return r.json(); }).then(d => (this.data = d)); this.a.addEventListener('error', () => { if (this.on && this.voice) { this.voice = null; this.clock = 0; this.list = this.silent(); this.onError(); } }); }
  has(id = this.id, lang = this.lang) { return !!this.voiceOf(this.data && this.data[id], lang); }
  voiceOf(d, lang) { const a = d && d.audio; return a && a.langs.includes(lang) ? { src: a.src.replace('{dir}', lang.toLowerCase()), cut: a.cut } : null; }
  /* 장면이나 언어를 바꾸면 멈추고 처음으로 돌아간다 */
  set(id, lang) { this.stop(); this.id = id; this.lang = lang; const d = this.data && this.data[id]; if (d && d.srt) this.subs(d, lang).catch(() => {}); }
  async subs(d, lang) { const u = this.base + d.srt.replace('{lang}', lang); if (!this.srt.has(u)) this.srt.set(u, fetch(u).then(r => { if (!r.ok) throw new Error('srt'); return r.text(); }).then(s => s.replace(/\r/g, '').trim().split(/\n\n+/).map(b => { const q = b.split('\n'), m = q[1].match(/\d+/g).map(Number), t = i => m[i] * 3600 + m[i + 1] * 60 + m[i + 2] + m[i + 3] / 1000; return [t(0), t(4), q.slice(2).join(/^(ko|en)$/.test(lang) ? ' ' : '').replace(/\s+/g, ' ')]; })).catch(e => { this.srt.delete(u); throw e; })); return this.srt.get(u); }
  silent() { const d = this.data[this.id], i = L.indexOf(this.lang), T = d.text ? d.text.map(q => q[i]) : d.cues ? d.cues.map(q => q[i + 2]) : this.list.map(q => q[2]); let t = 0; return T.map(s => { const n = Math.max(3.2, s.length / PACE[this.lang] + 1), q = [t, t + n, s]; t += n + .25; return q; }); }
  /* 첫 누름에서 바로 소리가 나도록 play() 를 먼저 부르고, 자막은 뒤이어 채운다 */
  play() {
    const d = this.data && this.data[this.id]; if (!d) return false; const v = this.voiceOf(d, this.lang); this.on = true; this.seg = 0; this.clock = 0; this.voice = v; const a = this.a, me = this.run = {};
    if (v) { const s = v.cut[0][0], u = new URL(v.src, this.base).href; if (this.src !== u) { this.src = u; a.src = u + '#t=' + s; } else a.currentTime = s; a.muted = false; a.volume = 1; const go = () => { if (this.run === me && Math.abs(a.currentTime - s) > .6) a.currentTime = s; }; a.readyState > 0 ? go() : a.addEventListener('loadedmetadata', go, { once: true });
      a.play().catch(e => { if (this.run !== me || e.name === 'AbortError') return; if (e.name === 'NotAllowedError') { this.stop(); this.onError('blocked'); } });
      const i = L.indexOf(this.lang); if (d.cues) this.list = d.cues.map(q => [q[0], q[1], q[i + 2]]); else { this.list = []; this.subs(d, this.lang).then(q => { if (this.run === me) this.list = q.filter(c => v.cut.some(k => c[0] >= k[0] && c[1] <= k[1] + .2)); }).catch(() => {}); } }
    else this.list = this.silent();
    this.onChange(); return true;
  }
  stop() { if (!this.a.paused) this.a.pause(); if (!this.on && !this.line) return; this.on = false; this.run = null; this.voice = null; this.say(''); this.onChange(); }
  toggle() { return this.on ? (this.stop(), false) : this.play(); }
  /* VR 로 들어가는 누름에서 한 번: 헤드셋 안의 조종기로도 소리를 켤 수 있게 풀어 둔다 */
  prime() { if (this.on || this.primed) return; this.primed = true; const d = this.data && this.data[this.id], v = this.voiceOf(d, this.lang); if (!v) return; const a = this.a, u = new URL(v.src, this.base).href; if (this.src !== u) { this.src = u; a.src = u + '#t=' + v.cut[0][0]; } a.muted = true; a.play().then(() => { if (!this.on) { a.pause(); a.muted = false; } }).catch(() => { a.muted = false; }); }
  say(s) { if (s !== this.line) { this.line = s; this.onLine(s); } }
  update(dt) {
    if (!this.on) return; let t;
    if (this.voice) { const c = this.voice.cut, a = this.a; t = a.currentTime; const k = c[this.seg]; if (a.readyState < 1 || t < k[0] - 1) return; if (t > k[0] + .3) a.volume = Math.max(0, Math.min(1, (k[1] - t) / .15)); if (t >= k[1] - .01 || a.ended) { if (++this.seg < c.length) { a.currentTime = c[this.seg][0]; a.volume = 1; return; } this.stop(); return; } }
    else { this.clock += dt; t = this.clock; if (this.list.length && t > this.list[this.list.length - 1][1]) { this.stop(); return; } }
    const q = this.list.find(c => t >= c[0] - .05 && t < c[1] + .25); this.say(q ? q[2] : '');
  }
}
