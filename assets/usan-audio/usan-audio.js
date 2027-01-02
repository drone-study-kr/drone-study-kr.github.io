/*!
 * USAN AUDIO ENGINE v1.4.0 · 우산노트 공용 효과음·배경 음악
 * 완성된 소리 파일만 재생한다. 브라우저에서 소리를 만들어 내는 코드는 없다.
 *
 *   USAN_AUDIO.play('war_horse_gallop');        // 반드시 누른 그 이벤트 안에서. 루프는 stop() 까지 이어진다
 *   USAN_AUDIO.stop('war_horse_gallop');
 *   USAN_AUDIO.bgm('bgm_history');              // null 이면 끈다. 바꾸면 1.5초 동안 겹쳐 넘어간다
 *   USAN_AUDIO.narration(audio);                // 이 해설이 나오는 동안 낮춘다. 해설의 소리 길은 건드리지 않는다
 *   USAN_AUDIO.settings(패널, { lang: 'ko' });   // ⚙ 패널에 스위치와 슬라이더를 넣는다
 *
 * 목록과 수치는 manifest.json, 원본은 assets/sfx/ 한 곳. 파일이 없는 칸은 요청도 오류도 없이 건너뛴다.
 * 다른 목록을 쓰는 쪽은 <script data-manifest="목록 주소"> 로 바꾼다(원본 폴더는 그 목록에서 본 자리). v1.4: data-manifest · defaultOn · lite() · unlock()
 * 주소에 ?sfx=0 을 붙이면 꺼진 채로 열린다. 자세한 사용법은 같은 폴더의 README.md
 */
(function () {
  'use strict';
  if (window.USAN_AUDIO) return;
  var W = window, D = document, VERSION = '1.4.0', KEY = 'usannote_sfx_v3';
  var HERE = new URL('.', (D.currentScript && D.currentScript.src) || location.href).href;
  var LIST = new URL((D.currentScript && D.currentScript.getAttribute('data-manifest')) || 'manifest.json', HERE).href;
  var MAX_VOICES = 4, BGM_FADE = 1.5;

  /* ───────── 작은 도구 ───────── */
  function clamp(v, a, b) { v = +v; return v !== v ? a : v < a ? a : v > b ? b : v; }
  function lin(db) { return Math.pow(10, db / 20); }
  function db(g) { return g > 0 ? 20 * Math.log10(g) : -Infinity; }
  function quiet(p) { if (p && p.catch) p.catch(function () {}); return p; }
  function now() { return performance.now() / 1000; }

  /* ───────── 저장값과 주소 스위치 ───────── */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  var off = /[?&]sfx=0(?:&|$)/.test(location.search);
  var on = off ? false : saved.on !== false;
  var pos = { sfx: saved.sfx == null ? 50 : clamp(saved.sfx, 0, 100), bgm: saved.bgm == null ? 50 : clamp(saved.bgm, 0, 100) };
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ on: on, sfx: pos.sfx, bgm: pos.bgm })); } catch (e) {} }

  /* ───────── 목록 ───────── */
  var M = null, lists = [];
  var ready = fetch(LIST, { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })
    .then(function (m) { M = m || { sounds: {}, groups: {} }; if (saved.on == null && M.defaultOn === false) on = false; applyVolume(); tell('ready'); return M; });
  function cfg() {
    var d = (M && M.duck) || {}, q = d.eq || {};
    return { db: d.db == null ? -10 : d.db, down: d.downSec || 0.4, up: d.upSec || 3, lo: q.lowHz || 2000, hi: q.highHz || 4000, min: q.minDb == null ? -3 : q.minDb, max: q.maxDb == null ? -6 : q.maxDb };
  }
  function item(id) { return M && Object.prototype.hasOwnProperty.call(M.sounds, id) ? M.sounds[id] : null; }
  function has(id) { var s = item(id); return !!(s && !broken[id] && (local[id] || (s.file && s.file.name))); }
  /* 절약 모드(lite)에서는 작은 사본이 있으면 그것을 받는다 */
  var small = false;
  function url(s) { var f = small && s.lite && s.lite.name ? s.lite : s.file; return new URL((M.masters || '../sfx/') + f.name + '?v=' + String(f.sha256 || '').slice(0, 8), LIST).href; }

  /* 슬라이더 50 이 기본 음량이다. 0 은 무음, 아래로 downDb, 위로 maxGain 까지 dB 로 고르게 움직인다 */
  function scale(kind) { var v = (M && M.volume) || {}, g = kind === 'bgm' ? (M && M.defaultGainBgm) || 0.013 : (M && M.defaultGain) || 0.2; return { g: g, down: v.downDb || 24, up: db((v.maxGain || 0.5) / g) }; }
  function gainAt(kind) {
    var p = clamp(pos[kind], 0, 100), s = scale(kind); if (!p) return 0;
    return s.g * lin((p - 50) / 50 * (p < 50 ? s.down : s.up));
  }
  function posAt(kind, g) {
    if (!(g > 0)) return 0;
    var s = scale(kind), d = db(g / s.g); return clamp(50 + d / (d < 0 ? s.down : s.up) * 50, 0.1, 100);
  }

  /* ───────── 소리 길: 목소리 → 하이패스 → 음량 → 다이내믹 EQ → 덕킹 → 출구 ───────── */
  var ctx = null, bus = null;
  function context() {
    if (!ctx) {
      var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      var c = cfg(), mid = Math.sqrt(c.lo * c.hi), q = mid / (c.hi - c.lo);
      bus = { sfx: ctx.createGain(), bgm: ctx.createGain(), eq: ctx.createBiquadFilter(), duck: ctx.createGain(), out: ctx.createGain(), band: ctx.createBiquadFilter(), full: ctx.createAnalyser(), part: ctx.createAnalyser() };
      bus.eq.type = 'peaking'; bus.eq.frequency.value = mid; bus.eq.Q.value = q; bus.eq.gain.value = eq.at();
      bus.band.type = 'bandpass'; bus.band.frequency.value = mid; bus.band.Q.value = q;
      bus.full.fftSize = bus.part.fftSize = 4096;
      bus.duck.gain.value = lin(dip.at());
      bus.sfx.connect(bus.eq); bus.bgm.connect(bus.eq);
      [bus.sfx, bus.bgm].forEach(function (b) { b.connect(bus.full); b.connect(bus.band); });
      bus.band.connect(bus.part);
      bus.eq.connect(bus.duck); bus.duck.connect(bus.out); bus.out.connect(ctx.destination);
      bus.out.gain.value = 1 / guardSlope();
      bus.sfx.gain.value = gainAt('sfx'); bus.bgm.gain.value = gainAt('bgm');
      dip.bind(bus.duck.gain); eq.bind(bus.eq.gain);
    }
    if (ctx.state !== 'running') quiet(ctx.resume());
    return ctx;
  }
  /* 사이트의 소리 문지기(usannote-audio-guard.js)는 WebAudio 를 9 dB 낮춘다. 그만큼 올려 보내 귀로 확정한 음량을 지킨다. 상한(-18 dBFS)은 그대로 걸린다 */
  function guardSlope() {
    try {
      var o = W.USAN_GUARD.outlet().filter(function (x) { return x.context === ctx; })[0], v = o.curve, m = (v.length - 1) / 2;
      return (v[m + 1] - v[m - 1]) * m / 2 || 1;
    } catch (e) { return 1; }
  }
  function highpass(from, hz) {
    var r = (M && M.highpassRangeHz) || [20, 45], a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter();
    a.type = b.type = 'highpass'; a.frequency.value = b.frequency.value = clamp(hz || r[1], r[0], r[1]);
    a.Q.value = -5.33; b.Q.value = 2.32;                      /* 버터워스 24 dB/oct. 하이패스의 Q 는 dB 단위다 */
    from.connect(a); a.connect(b); return b;
  }
  function applyVolume() {
    if (!ctx) return;
    ['sfx', 'bgm'].forEach(function (k) { bus[k].gain.setTargetAtTime(gainAt(k), ctx.currentTime, 0.03); });
  }

  /* ───────── 덕킹 ───────── */
  /* dB 로 고르게 움직이는 값. 지금 값을 계산으로 알기 때문에 도중에 방향을 바꿔도 튀지 않는다 */
  function Fade(asGain) { this.asGain = asGain; this.a = this.b = 0; this.t0 = this.t1 = 0; }
  Fade.prototype.at = function () { var t = now(); return t >= this.t1 ? this.b : this.a + (this.b - this.a) * (t - this.t0) / (this.t1 - this.t0); };
  Fade.prototype.to = function (v, sec) { this.a = this.at(); this.b = v; this.t0 = now(); this.t1 = this.t0 + Math.max(0.02, sec); this.write(); };
  Fade.prototype.bind = function (p) { this.p = p; this.write(); };
  Fade.prototype.write = function () {
    if (!this.p || !ctx) return;
    var t = ctx.currentTime, left = Math.max(0.02, this.t1 - now()), v = this.at();
    this.p.cancelScheduledValues(t);
    if (this.asGain) { this.p.setValueAtTime(lin(v), t); this.p.exponentialRampToValueAtTime(lin(this.b), t + left); }
    else { this.p.setValueAtTime(v, t); this.p.linearRampToValueAtTime(this.b, t + left); }
  };
  var dip = new Fade(true), eq = new Fade(false), voice = false, voices = [], watch = 0, depth = null;

  /* 효과음·음악이 2~4 kHz 에 몰려 있을수록 더 깊게 판다(-3 ~ -6 dB) */
  var fa = new Float32Array(4096), fb = new Float32Array(4096);
  function rms(an, x) { an.getFloatTimeDomainData(x); for (var i = 0, s = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length); }
  function wanted() {
    var c = cfg(), full = ctx ? rms(bus.full, fa) : 0;
    if (full < 1e-7) return c.min;
    return c.min + (c.max - c.min) * clamp((db(rms(bus.part, fb) / full) + 18) / 12, 0, 1);
  }
  function follow() {
    if (now() < eq.t1) return;
    var w = wanted(); if (Math.abs(w - eq.b) > 0.25) eq.to(w, 0.25);
  }
  function speaking(v) {
    if (v === voice) return;
    voice = v; var c = cfg();
    if (v && !W.USAN_GUARD) wake();
    dip.to(v ? c.db : 0, v ? c.down : c.up);
    eq.to(v ? wanted() : 0, v ? c.down : c.up);
    clearInterval(watch); if (v) watch = setInterval(follow, 150);
    tell('duck');
  }
  var asked = false;
  function listen() { speaking(asked || voices.some(function (a) { return !a.paused && !a.ended && !a.muted && a.volume > 0; })); }
  function duck(v) { asked = !!v; listen(); }
  var EV = ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied', 'error'];
  function narration(el) {
    if (!el || voices.indexOf(el) >= 0) return function () {};
    voices.push(el); EV.forEach(function (e) { el.addEventListener(e, listen); }); listen();
    return function () { voices = voices.filter(function (x) { return x !== el; }); EV.forEach(function (e) { el.removeEventListener(e, listen); }); listen(); };
  }

  /* ───────── 받아 오기 ───────── */
  var buffers = {}, broken = {}, local = {};
  function load(id) {
    if (buffers[id]) return buffers[id];
    var s = item(id), c = ctx;
    var raw = local[id] ? local[id].arrayBuffer() : fetch(url(s)).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); });
    var p = raw.then(function (b) { return new Promise(function (ok, no) { quiet(c.decodeAudioData(b, ok, no)); }); })
      .then(function (b) { return s.loop ? seam(b, local[id] ? null : s.loopRangeSec, s.loopCrossfadeSec) : { b: b, from: 0, end: b.duration }; });
    buffers[id] = p;
    p.catch(function () { if (buffers[id] === p) { delete buffers[id]; broken[id] = true; tell('change'); } });
    return p;
  }
  /* 원본의 앞뒤가 서서히 사라지면 그 사이(range)만 되풀이하고, 끝부분을 첫머리에 겹쳐 이음매를 없앤다. 메모리에 푼 사본에만 하고 원본 파일은 그대로다 */
  function seam(b, range, sec) {
    var r = b.sampleRate, z = range && range[1] <= b.duration + 0.05 ? range : [0, b.duration], from = Math.floor(z[0] * r), last = Math.min(b.length, Math.floor(z[1] * r));
    var n = Math.floor(Math.min(sec || 0, (last - from) / r / 4) * r), keep = last - n, c, i, x, k;
    for (c = 0; n > 1 && c < b.numberOfChannels; c++) {
      x = b.getChannelData(c);
      for (i = 0; i < n; i++) { k = i / n; x[from + i] = x[from + i] * Math.sqrt(k) + x[keep + i] * Math.sqrt(1 - k); }
    }
    return { b: b, from: from / r, end: keep / r };
  }

  /* ───────── 효과음 ───────── */
  var live = {}, want = {}, NONE = { stop: function () {} };
  function play(id, opt) {
    opt = opt || {};
    if (!M) { if (on) context(); var h = { stop: function () { h.dead = true; } }; ready.then(function () { if (!h.dead) h.stop = play(id, opt).stop; }); return h; }
    var s = item(id); if (!s || s.kind !== 'sfx') return NONE;
    if (s.loop) want[id] = opt;
    if (!on || !has(id) || !context()) return { stop: function () { if (s.loop) stop(id); } };
    wake();
    var mine = live[id] || (live[id] = []);
    if (s.loop && mine.length) return mine[0];
    if (mine.length >= MAX_VOICES) mine[0].stop(0.03);
    var v = { id: id, dead: false, stop: function (f) { if (s.loop) delete want[id]; cut(v, f); } };
    mine.push(v); tell('change');
    load(id).then(function (a) {
      if (v.dead) return;
      var src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, top = lin((local[id] ? 0 : s.trimDb || 0) + (+opt.gainDb || 0)), rise = opt.fade == null ? (s.loop ? 0.6 : 0) : +opt.fade, tail;
      src.buffer = a.b; if (opt.rate) src.playbackRate.value = clamp(opt.rate, 0.5, 2); src.loop = !!s.loop; if (s.loop) { src.loopStart = a.from; src.loopEnd = a.end; }
      if (rise > 0) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + rise); } else g.gain.value = top;
      src.connect(g); tail = highpass(g, s.highpassHz);
      if (opt.presenceDb) { var sh = ctx.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 350; sh.gain.value = clamp(opt.presenceDb, -12, 12); tail.connect(sh); tail = sh; }   /* 저음뿐인 소리를 작은 스피커에서도 들리게 */
      if (opt.pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = clamp(opt.pan, -1, 1); tail.connect(p); tail = p; }
      tail.connect(bus.sfx);
      src.onended = function () { tail.disconnect(); drop(v); };
      v.src = src; v.g = g; src.start(0, a.from);
    }, function () { drop(v); });
    return v;
  }
  function drop(v) { v.dead = true; var l = live[v.id] || [], i = l.indexOf(v); if (i >= 0) { l.splice(i, 1); tell('change'); } }
  function cut(v, f) {
    if (v.dead) return;
    f = Math.max(0.02, f == null ? 0.25 : +f);
    if (v.src) { var t = ctx.currentTime, p = v.g.gain, x = p.value; p.cancelScheduledValues(t); p.setValueAtTime(x, t); p.linearRampToValueAtTime(0, t + f); v.src.stop(t + f + 0.02); }
    drop(v);
  }
  function stop(id, f) { delete want[id]; (live[id] || []).slice().forEach(function (v) { cut(v, f); }); }

  /* ───────── 배경 음악: 길어서 다 풀지 않고 흘려 받는다 ───────── */
  var tune = null, wantTune = null;
  function bgm(id) {
    if (!M) { if (on) context(); ready.then(function () { bgm(id); }); return; }
    var s = id && item(id); if (!s || s.kind !== 'bgm') s = id = null;
    wantTune = id || null;
    if (id) wake();
    if (tune && tune.id === id && on) { if (tune.el.paused) quiet(tune.el.play()); return; }
    if (tune) endTune(tune);
    tune = null;
    if (id && on && has(id) && context()) {
      wake();
      var el = new Audio(), g = ctx.createGain(), t = ctx.currentTime, me = { id: id, el: el, g: g };
      el.loop = true; el.preload = 'auto';
      if (local[id]) me.blob = el.src = URL.createObjectURL(local[id]); else el.src = url(s);
      ctx.createMediaElementSource(el).connect(g); me.tail = highpass(g, s.highpassHz); me.tail.connect(bus.bgm);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lin(local[id] ? 0 : s.trimDb || 0), t + BGM_FADE);
      el.addEventListener('error', function () { if (tune === me) { broken[id] = true; tune = null; tell('change'); } });
      tune = me; quiet(el.play());
    }
    tell('change');
  }
  function endTune(x) {
    var t = ctx.currentTime, p = x.g.gain, v = p.value;
    p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(0, t + BGM_FADE);
    setTimeout(function () { x.el.pause(); x.tail.disconnect(); if (x.blob) URL.revokeObjectURL(x.blob); }, BGM_FADE * 1000 + 60);
  }

  /* ───────── 켜기·끄기와 화면 이탈 ───────── */
  function enabled(v) {
    if (v === undefined) return on;
    v = !!v; if (v === on) return on;
    on = v; save();
    if (!on) { Object.keys(live).forEach(function (id) { live[id].slice().forEach(function (x) { cut(x); }); }); if (tune) { endTune(tune); tune = null; } }
    else { Object.keys(want).forEach(function (id) { play(id, want[id]); }); if (wantTune) bgm(wantTune); }
    tell('change'); return on;
  }
  /* 화면을 벗어나면 멈추고 스스로 다시 켜지 않는다. 방문자가 다시 누르면 멈춘 자리부터 이어진다 */
  var held = false;
  function hold() {
    if (held) return; held = true;
    if (tune) tune.el.pause();
    if (ctx && !W.USAN_GUARD) quiet(ctx.suspend());
    tell('change');
  }
  function wake() {
    if (!held || D.hidden) return; held = false;
    if (ctx) quiet(ctx.resume());
    if (tune) quiet(tune.el.play());
    tell('change');
  }
  D.addEventListener('visibilitychange', function () { if (D.hidden) hold(); });
  W.addEventListener('pagehide', hold);
  D.addEventListener('usannote:hold', hold);
  D.addEventListener('usannote:release', function () { held = true; wake(); });

  function volume(kind, p) {
    if (!(kind in pos)) return;
    if (p !== undefined) { pos[kind] = clamp(p, 0, 100); save(); applyVolume(); tell('volume'); }
    return pos[kind];
  }
  function playing(id) {
    if (held || !on) return false;
    if (id) return !!((live[id] || []).length || (tune && tune.id === id));
    return !!tune || Object.keys(live).some(function (k) { return live[k].length; });
  }
  function tell(k) { lists.forEach(function (f) { f(k); }); }

  /* ───────── ⚙ 패널에 넣는 줄 ───────── */
  var T = {
    ko: ['효과음·음악', '효과음 음량', '배경 음악 음량', '끔', '기본값으로'], en: ['Sound effects and music', 'Effects volume', 'Music volume', 'Off', 'Reset'],
    ja: ['効果音・BGM', '効果音の音量', 'BGMの音量', 'オフ', '初期値に戻す'], 'zh-TW': ['音效與音樂', '音效音量', '音樂音量', '關', '恢復預設'], 'zh-CN': ['音效与音乐', '音效音量', '音乐音量', '关', '恢复默认']
  };
  var CSS = '.ua-set{display:grid;gap:4px}.ua-set button{font:inherit;color:inherit;background:none;border:0;min-height:44px;padding:0;cursor:pointer;touch-action:manipulation}.ua-set button:active{opacity:.78}.ua-set :focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:8px}' +
    '.ua-sw{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;text-align:start}.ua-sw i{flex:none;width:46px;height:26px;border-radius:999px;background:rgba(160,180,205,.35);position:relative;transition:background-color .2s}.ua-sw i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}.ua-sw[aria-checked=true] i{background:var(--ua-accent,#F2C95E)}.ua-sw[aria-checked=true] i::after{transform:translateX(20px)}' +
    '.ua-sl{display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:12px;font-size:15px}.ua-sl output{font-variant-numeric:tabular-nums}.ua-sl input{grid-column:1/-1;width:100%;height:44px;margin:0;accent-color:var(--ua-accent,#F2C95E)}.ua-set .ua-re{justify-self:end;padding:0 4px;text-decoration:underline;text-underline-offset:3px;font-size:14px}@media (prefers-reduced-motion:reduce){.ua-sw i,.ua-sw i::after{transition:none}}';
  function settings(host, opt) {
    if (!D.getElementById('ua-css')) { var st = D.createElement('style'); st.id = 'ua-css'; st.textContent = CSS; D.head.appendChild(st); }
    var L = T[opt && opt.lang] || T.ko, box = D.createElement('div'), sw = D.createElement('button'), re = D.createElement('button'), rows = {};
    box.className = 'ua-set'; sw.type = re.type = 'button'; sw.className = 'ua-sw'; re.className = 'ua-re'; sw.setAttribute('role', 'switch');
    sw.appendChild(D.createElement('span')); sw.appendChild(D.createElement('i')); box.appendChild(sw);
    ['sfx', 'bgm'].forEach(function (k) {
      var l = D.createElement('label'), s = D.createElement('span'), o = D.createElement('output'), i = D.createElement('input');
      l.className = 'ua-sl'; i.type = 'range'; i.min = 0; i.max = 100; i.step = 0.1; i.id = 'ua-' + k; i.addEventListener('input', function () { volume(k, +i.value); });
      l.appendChild(s); l.appendChild(o); l.appendChild(i); box.appendChild(l); rows[k] = { s: s, o: o, i: i };
    });
    box.appendChild(re);
    sw.addEventListener('click', function () { enabled(!on); });
    re.addEventListener('click', function () { volume('sfx', 50); volume('bgm', 50); });
    function paint() {
      sw.firstChild.textContent = L[0]; re.textContent = L[4]; sw.setAttribute('aria-checked', on);
      ['sfx', 'bgm'].forEach(function (k, n) { var r = rows[k], g = gainAt(k), t = g ? '−' + Math.abs(db(g)).toFixed(1) + ' dB' : L[3]; r.s.textContent = L[n + 1]; r.o.textContent = t; r.i.value = pos[k]; r.i.setAttribute('aria-valuetext', t); });
    }
    lists.push(paint); paint(); host.appendChild(box);
    return { lang: function (l) { L = T[l] || T.ko; paint(); } };
  }

  W.USAN_AUDIO = {
    version: VERSION, ready: ready, play: play, stop: stop, bgm: bgm, narration: narration, duck: duck, enabled: enabled, volume: volume,
    gain: function (kind, g) { if (g !== undefined) volume(kind, posAt(kind, g)); return gainAt(kind); }, settings: settings, playing: playing, hold: hold,
    stopAll: function (f) { want = {}; Object.keys(live).forEach(function (id) { stop(id, f); }); bgm(null); },
    preload: function (ids) { return ready.then(function () { return on && context() ? Promise.all([].concat(ids).filter(function (id) { return has(id) && item(id).kind === 'sfx'; }).map(function (id) { return load(id).then(function () {}, function () {}); })) : []; }); },
    /* 누른 그 이벤트 안에서 소리 장치만 깨운다. 파일은 받지 않는다 */
    unlock: function () { return !!(on && context()); },
    /* 절약 모드: 바꾸면 다음에 트는 소리부터 작은 사본을 받는다 */
    lite: function (v) { if (v !== undefined && !!v !== small) { small = !!v; Object.keys(buffers).forEach(function (id) { if (!(live[id] || []).length) delete buffers[id]; }); tell('change'); } return small; },
    unload: function (id) { stop(id); delete buffers[id]; },
    /* 파일을 올리기 전에 귀로 확인할 때만 쓴다. 이 화면의 메모리에만 있고 어디에도 저장하거나 보내지 않는다 */
    audition: function (id, file) { if (!item(id)) return false; stop(id, 0.03); if (tune && tune.id === id) bgm(null); delete buffers[id]; delete broken[id]; local[id] = file; tell('change'); return true; },
    status: function (id) { return !item(id) ? 'unknown' : broken[id] ? 'broken' : has(id) ? 'ready' : 'empty'; },
    on: function (f) { lists.push(f); return function () { lists = lists.filter(function (x) { return x !== f; }); }; },
    state: function () { return { on: on, voice: voice, duckDb: dip.at(), eqDb: eq.at(), gain: { sfx: gainAt('sfx'), bgm: gainAt('bgm') }, held: held, bgm: tune && tune.id, playing: Object.keys(live).filter(function (k) { return live[k].length; }), context: ctx && ctx.state }; }
  };
})();
