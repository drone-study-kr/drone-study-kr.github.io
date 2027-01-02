/*!
 * usn-audio-mixer.js v1.2.0 · 우산노트 공용 환경음 믹서
 * 음원 파일 0개, 외부 요청 0, 의존성 0. 환경음 8종을 브라우저 안에서 합성해 해설 밑에 깐다.
 * 기본값 OFF: start() 를 부르기 전에는 AudioContext 도 만들지 않는다.
 *
 *   var mix = UsnAudioMixer.create();
 *   mix.attach(audio, { cues: [[0.0, 4.58], …] });            // 해설 <audio>. cues 는 없어도 된다
 *   button.onclick = function () { mix.play('waves'); };       // 반드시 누른 그 이벤트 안에서
 *   mix.night('rain', { minutes: 30 });                        // 밤의 서재 + 수면 페이드아웃
 *
 * 해설 <audio> 의 소리 길은 건드리지 않는다(언제 말하는지만 본다). 자세한 사용법은 같은 폴더의 README.md
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.UsnAudioMixer = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var VERSION = '1.2.0', TAU = Math.PI * 2;
  var TARGET_LUFS = -24;                       /* volume 1 에서 모든 환경음의 평균 음량. TRIM 이 맞춘다 */
  var SLEEP = [15, 30, 45, 60];
  var NIGHT_HZ = 1000;                         /* 밤의 서재 로우패스(24 dB/oct) */
  /* 덕킹: db 는 -12 ~ -8 로 제한. lead 는 시각표가 있을 때 말보다 먼저 내려가는 시간, bridge 보다 짧은 쉼은 같은 말로 본다(출렁임 방지) */
  var MODE = {
    standard: { duckDb: -10, attack: 0.35, release: 3, lead: 0.3, bridge: 1.5, hold: 1, fade: 1.8 },
    night:    { duckDb: -8,  attack: 1.2,  release: 6, lead: 1.0, bridge: 2.5, hold: 2, fade: 5 }
  };
  var NAMES = {
    waves:    { ko: '파도',       en: 'Ocean waves',     ja: '波',           'zh-TW': '海浪',     'zh-CN': '海浪' },
    storm:    { ko: '폭풍우',     en: 'Storm',           ja: '嵐',           'zh-TW': '暴風雨',   'zh-CN': '暴风雨' },
    wind:     { ko: '바람',       en: 'Wind',            ja: '風',           'zh-TW': '風聲',     'zh-CN': '风声' },
    desert:   { ko: '사막 모래바람', en: 'Desert sand',   ja: '砂漠の砂嵐',    'zh-TW': '沙漠風沙', 'zh-CN': '沙漠风沙' },
    rain:     { ko: '비',         en: 'Rain',            ja: '雨',           'zh-TW': '雨聲',     'zh-CN': '雨声' },
    deepsea:  { ko: '심해',       en: 'Deep sea',        ja: '深海',         'zh-TW': '深海',     'zh-CN': '深海' },
    space:    { ko: '우주',       en: 'Space drone',     ja: '宇宙',         'zh-TW': '太空',     'zh-CN': '太空' },
    campfire: { ko: '밤 모닥불',   en: 'Night campfire',  ja: '夜の焚き火',    'zh-TW': '夜晚營火', 'zh-CN': '夜晚篝火' }
  };
  /* [기본, 밤의 서재] 음량 보정(dB). test/verify.py --calibrate 가 재어 준 값이다. 음색을 고치면 다시 잰다 */
  var TRIM = { waves: [-23.2, -22.9], storm: [-10.5, -7.7], wind: [-2.0, -1.3], desert: [-2.5, 0.3], rain: [-8.9, -3.2], deepsea: [-5.4, -5.1], space: [-11.5, -11.2], campfire: [-5.0, -4.3] };

  /* ───────── 작은 도구 ───────── */
  function clamp(v, a, b) { v = +v; return v !== v ? a : v < a ? a : v > b ? b : v; }
  function gain(db) { return Math.pow(10, db / 20); }
  function toDb(g) { return g > 1e-5 ? 20 * Math.log10(g) : -100; }
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function quiet(p) { if (p && p.catch) p.catch(function () {}); return p; }

  /** 지금 값을 계산으로 아는 램프. 도중에 방향을 바꿔도 튀지 않는다. exp 는 dB 로 고르게 움직인다 */
  function Ramp(param, v, exp) { this.p = param; this.exp = exp; this.a = this.b = v; this.t0 = this.t1 = 0; param.value = v; }
  Ramp.prototype.at = function (t) {
    if (t >= this.t1) return this.b; if (t <= this.t0) return this.a;
    var k = (t - this.t0) / (this.t1 - this.t0);
    return this.exp ? this.a * Math.pow(this.b / this.a, k) : this.a + (this.b - this.a) * k;
  };
  Ramp.prototype.to = function (v, sec, t) {
    var now = this.at(t), p = this.p;
    p.cancelScheduledValues(t); p.setValueAtTime(now, t);
    this.a = now; this.b = v; this.t0 = t; this.t1 = t + Math.max(0.02, sec);
    if (this.exp) p.exponentialRampToValueAtTime(v, this.t1); else p.linearRampToValueAtTime(v, this.t1);
  };

  /* ───────── 재료: 처음 쓸 때 한 번 만들어 문맥 안에서 나눠 쓴다 ───────── */
  function Stock(ctx) { this.ctx = ctx; this.b = {}; }
  Stock.prototype.get = function (k) { return this.b[k] || (this.b[k] = MAKE[k](this.ctx)); };

  function buffer(ctx, ch, sec, sr, fill) {
    var n = Math.round(sec * sr), b = ctx.createBuffer(ch, n, sr), c;
    for (c = 0; c < ch; c++) fill(b.getChannelData(c), n, sr, c);
    return b;
  }
  /* 끝과 처음을 겹쳐 이음매를 없앤 잡음. 좌우가 서로 달라 넓게 들린다 */
  function noise(seed, sec, step) {
    return function (ctx) {
      return buffer(ctx, 2, sec, 48000, function (x, n, sr, c) {
        var r = rng(seed + c * 977), f = Math.round(sr * 0.6), raw = new Float32Array(n + f), st = [0, 0, 0, 0, 0, 0, 0], i, a;
        for (i = 0; i < 4000; i++) step(r() * 2 - 1, st);
        for (i = 0; i < n + f; i++) raw[i] = step(r() * 2 - 1, st);
        for (i = 0; i < n; i++) x[i] = raw[i];
        for (i = 0; i < f; i++) { a = i / f; x[i] = raw[i] * Math.sqrt(a) + raw[n + i] * Math.sqrt(1 - a); }
      });
    };
  }
  /* 짧은 알갱이(불티, 빗방울, 물방울)를 흩뿌린 고리. 길이가 다른 고리를 겹쳐 되풀이가 들리지 않는다 */
  function grains(seed, sec, perSec, one) {
    return function (ctx) {
      var r = rng(seed), list = [], k;
      for (k = 0; k < sec * perSec; k++) list.push({ t: r() * sec, pan: r(), g: one(r) });
      return buffer(ctx, 2, sec, 24000, function (x, n, sr, c) {
        var q = rng(seed + 5);
        list.forEach(function (e) {
          var g = e.g, at = Math.floor(e.t * sr), len = Math.round(g.d * 7 * sr), amp = g.a * Math.sqrt(c ? e.pan : 1 - e.pan), ph = 0, i, t, s;
          for (i = 0; i < len; i++) {
            t = i / sr; ph += TAU * g.f * (1 + (g.up || 0) * t) / sr;
            s = Math.sin(ph) * (1 - g.n) + (q() * 2 - 1) * g.n;
            x[(at + i) % n] += s * amp * Math.min(1, t / (g.at || 0.0004)) * Math.exp(-t / g.d);
          }
        });
      });
    };
  }
  /* 물거품 떼: 크기가 다른 거품(울림통) 수십 개가 제멋대로 터진다. 잡음을 거르는 대신 알갱이를 쌓아야 물소리로 들린다 */
  function bubbles(seed, sec, count, lo, hi, q, perSec, tail, tilt) {
    return function (ctx) {
      var left = null;
      return buffer(ctx, 2, sec, 32000, function (x, n, sr, c) {
        var r = rng(seed), k, i, pre = Math.round(sr * 0.05), half = n >> 1;
        if (c) { x.set(left.subarray(half)); x.set(left.subarray(0, half), n - half); return; }            /* 오른쪽은 반 바퀴 어긋난 같은 소리: 서로 다르게 들리고 시간은 절반 */
        left = x;
        for (k = 0; k < count; k++) {
          var f = lo * Math.pow(hi / lo, (k + r()) / count), w = TAU * f / sr, R = Math.exp(-w / (2 * q)), a1 = 2 * R * Math.cos(w), a2 = R * R, g = Math.pow(f / lo, -tilt) * Math.sin(w), y1 = 0, y2 = 0, rate = perSec / count / sr, next = -Math.log(1 - r()) / rate;
          for (i = 0; i < n + pre; i++) {
            var e = 0; if (--next <= 0) { e = (r() < 0.5 ? -g : g) * Math.pow(1 - r() * 0.985, -tail); next += -Math.log(1 - r()) / rate; }
            var y = e + a1 * y1 - a2 * y2; y2 = y1; y1 = y; x[i % n] += y * 0.1;
          }
        }
      });
    };
  }
  /* 아주 느린 조절 신호(0~1). 짧은 버퍼에 그려 두고 아주 천천히 틀어 쓰므로 타이머가 필요 없다 */
  var CTL = 32768, CTL_SR = 8000;
  function control(fill) { return function (ctx) { var b = ctx.createBuffer(1, CTL, CTL_SR), x = b.getChannelData(0), i, lo = 1e9, hi = -1e9; fill(x); for (i = 0; i < CTL; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); } for (i = 0; i < CTL; i++) x[i] = (x[i] - lo) / (hi - lo); return b; }; }

  /* 파도가 오는 때(초)와 크기. 간격이 모두 다르고, 큰 파도는 몇 번에 한 번 온다 */
  var SEA = 61, SWELL = [[4.2, .62], [11.3, .95], [18.1, .5], [26.4, .78], [33, .42], [41.2, 1], [48.3, .66], [55.6, .5]];
  function surf(shape) {
    return function (ctx) {
      var b = ctx.createBuffer(1, CTL, CTL_SR), x = b.getChannelData(0);
      SWELL.forEach(function (w) { for (var i = 0; i < CTL; i++) { var t = i / CTL * SEA - w[0]; if (t < -6) t += SEA; else if (t > SEA - 6) t -= SEA; x[i] += shape(t / Math.pow(w[1], 0.3)) * w[1]; } });
      for (var i = 0; i < CTL; i++) x[i] = Math.min(1, x[i]);
      return b;
    };
  }

  var MAKE = {
    white: noise(11, 7.3, function (w) { return w * 0.5; }),
    pink: noise(23, 9.1, function (w, s) {
      s[0] = 0.99886 * s[0] + w * 0.0555179; s[1] = 0.99332 * s[1] + w * 0.0750759; s[2] = 0.969 * s[2] + w * 0.153852; s[3] = 0.8665 * s[3] + w * 0.3104856; s[4] = 0.55 * s[4] + w * 0.5329522; s[5] = -0.7616 * s[5] - w * 0.016898;
      var y = s[0] + s[1] + s[2] + s[3] + s[4] + s[5] + s[6] + w * 0.5362; s[6] = w * 0.115926; return y * 0.11;
    }),
    brown: noise(37, 11.9, function (w, s) { s[0] = s[0] * 0.997 + w * 0.045; return s[0]; }),
    drift: control(function (x) { var r = rng(5), h, p, i; for (h = 1; h <= 14; h++) { p = r() * TAU; for (i = 0; i < CTL; i++) x[i] += Math.sin(TAU * h * i / CTL + p) / Math.sqrt(h); } }),
    /* 물살의 잔 떨림(초당 1~12번). 매끈한 소리는 잡음으로 들린다 */
    ripple: control(function (x) { var r = rng(61), h, p, i; for (h = 6; h <= 96; h += 1 + Math.floor(r() * 2)) { p = r() * TAU; for (i = 0; i < CTL; i++) x[i] += Math.sin(TAU * h * i / CTL + p) / Math.pow(h, 0.35); } }),
    /* 파도 여덟 번의 시간표 하나에서 네 곡선을 뽑는다: 밀려옴(roll) → 부서짐(crash) → 거품이 쓸려 감(wash) → 잦아드는 거품(fizz) */
    roll: surf(function (t) { return t < 0 ? Math.exp(t / 1.3) : Math.exp(-t / 0.9); }),
    crash: surf(function (t) { return t < 0 ? Math.exp(t / 0.28) : t < 0.25 ? 1 : 0.72 * Math.exp(-(t - 0.25) / 0.75) + 0.28 * Math.exp(-(t - 0.25) / 2.2); }),
    wash: surf(function (t) { return t < -0.2 ? 0 : t < 0.9 ? Math.pow((t + 0.2) / 1.1, 1.3) : Math.exp(-(t - 0.9) / 1.7); }),
    heave: surf(function (t) { return t < 0 ? Math.exp(-t * t / 2.4) : Math.exp(-t / 2.6) * (1 + t / 2.6); }),      /* 밤의 파도: 부서지지 않고 부풀었다 가라앉는다 */
    fizz: surf(function (t) { return t < 0.3 ? 0 : t < 2.4 ? (t - 0.3) / 2.1 : Math.exp(-(t - 2.4) / 2.1); }),
    foam: bubbles(211, 7.9, 44, 420, 9000, 5, 9000, 0.35, 0.35),
    spray: bubbles(311, 8.7, 40, 420, 9000, 6, 1500, 0.62, 0.3),
    lump: bubbles(331, 10.1, 28, 140, 1400, 5, 260, 0.55, 0.35),
    gurgle: bubbles(227, 11.3, 28, 170, 1100, 11, 95, 0.5, 0.5),
    crackle: grains(71, 9.7, 13, function (r) { var big = r() < 0.05; return { f: 900 + r() * 3600, d: big ? 0.006 + r() * 0.009 : 0.0006 + r() * 0.0025, a: big ? 0.45 + r() * 0.4 : 0.05 + Math.pow(r(), 3) * 0.4, n: 0.65 }; }),
    drops: grains(83, 8.3, 70, function (r) { return { f: 1400 + r() * 3800, d: 0.002 + r() * 0.006, a: 0.04 + Math.pow(r(), 4) * 0.34, n: 0.25 }; }),
    bubbles: grains(97, 13.1, 1.5, function (r) { return { f: 190 + r() * 520, d: 0.03 + r() * 0.05, a: 0.1 + r() * 0.3, n: 0, up: 3 + r() * 5, at: 0.012 }; }),
    crickets: function (ctx) {
      return buffer(ctx, 2, 6.4, 24000, function (x, n, sr, c) {
        for (var k = 0; k < 8; k++) for (var j = 0; j < 3; j++) { var at = Math.round(((k + (c ? 0.43 : 0)) * 0.8 + j * 0.055 + 0.03) * sr), len = Math.round(0.042 * sr); for (var i = 0; i < len; i++) x[(at + i) % n] += Math.sin(TAU * (c ? 4520 : 4310) * i / sr) * Math.pow(Math.sin(Math.PI * i / len), 2) * 0.5; }
      });
    },
    /* 먼 천둥: 47초에 두 번 낮게 구른다. 처음이 둥글어 놀라게 하지 않는다 */
    thunder: function (ctx) {
      return buffer(ctx, 2, 47, 8000, function (x, n, sr, c) {
        var r = rng(131 + c), e = rng(139), s = 0;
        [[6, 8.5, 1], [31, 10, .7]].forEach(function (h) {
          var bumps = [], k; for (k = 0; k < 7; k++) bumps.push([0.5 + e() * h[1] * 0.55, 0.35 + e() * 0.9, 0.35 + e() * 0.65]);
          for (var i = 0, len = h[1] * sr; i < len; i++) {
            var t = i / sr, a = 0; s = s * 0.985 + (r() * 2 - 1) * 0.12;
            for (k = 0; k < 7; k++) { var d = (t - bumps[k][0]) / bumps[k][1]; a += bumps[k][2] * Math.exp(-d * d); }
            x[Math.floor(h[0] * sr) + i] = s * a * h[2] * Math.min(1, t / 0.6) * Math.min(1, (h[1] - t) / 2);
          }
        });
      });
    }
  };

  /* ───────── 배선 도구 ───────── 모두 브라우저 기본 노드라 한 번 이어 놓으면 JS 가 할 일이 없다 */
  function Kit(ctx, stock, out, calm) { this.ctx = ctx; this.stock = stock; this.out = out; this.calm = calm; this.src = []; this.seed = rng(calm ? 4242 : 1717); this.t = ctx.currentTime; }
  Kit.prototype = {
    play: function (name, rate) {
      var s = this.ctx.createBufferSource(), b = s.buffer = this.stock.get(name);
      s.loop = true; s.playbackRate.value = rate || 1; s.start(this.t, this.seed() * b.duration * 0.98); this.src.push(s); return s;
    },
    filt: function (type, hz, q) { var f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q == null ? 0.7 : q; try { f.frequency.automationRate = 'k-rate'; } catch (e) {} return f; },
    amp: function (v) { var g = this.ctx.createGain(); g.gain.value = v; return g; },
    osc: function (type, hz, cents) { var o = this.ctx.createOscillator(); o.type = type; o.frequency.value = hz; o.detune.value = cents || 0; o.start(this.t); this.src.push(o); return o; },
    /* param 을 lo~hi 사이에서 sec 초짜리 곡선으로 흔든다. 밤에는 1.5배 느리게, 가운데 값 둘레로 폭을 30%(파도는 60%)로 줄인다 */
    move: function (param, name, sec, lo, hi) {
      if (this.calm) { var m = (lo + hi) / 2, h = (hi - lo) * (name === 'surf' ? 0.3 : 0.15); sec *= 1.5; lo = m - h; hi = m + h; }
      param.value = lo; var g = this.amp(hi - lo); this.play(name, CTL / CTL_SR / sec).connect(g); g.connect(param);
    },
    /* 파도 곡선 하나를 여러 값에 함께 싣는다: to = [[param, lo, hi], …]. at(초)이 같으면 같은 파도다 */
    ride: function (name, sec, at, to) {
      var s = this.ctx.createBufferSource(), b = s.buffer = this.stock.get(name), me = this;
      s.loop = true; s.playbackRate.value = CTL / CTL_SR / sec; s.start(this.t, ((at / sec) % 1 + 1) % 1 * b.duration); this.src.push(s);
      to.forEach(function (p) { p[0].value = p[1]; var g = me.amp(p[2] - p[1]); s.connect(g); g.connect(p[0]); });
    },
    pan: function (v) { if (!this.ctx.createStereoPanner) return this.amp(1); var p = this.ctx.createStereoPanner(); p.pan.value = v; return p; },
    line: function () { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); arguments[arguments.length - 1].connect(this.out); return arguments[arguments.length - 1]; }
  };

  /* ───────── 환경음 8종 ───────── k.calm 이면 불티·빗방울·천둥처럼 튀는 소리를 아예 만들지 않는다 */
  var SCENES = {
    /* 층의 비율은 실제 바다 녹음(ESC-50)의 음색·출렁임·알갱이 통계에 맞춰 찾은 값이다. 녹음 자체는 쓰지 않는다 */
    waves: function (k) {
      var at = k.seed() * SEA, c = k.calm, T = c ? SEA * 1.3 : SEA;
      function v(lo, span) { return c ? [lo * 0.8, lo + span * 0.5] : [lo * 0.7, lo + span]; }
      function shore(out, on, T, loud) {
        function part(tex, curve, lo, span, f) {
          var g = k.amp(0), w = k.amp(0), a = [k.play(tex)].concat(f || [], g, w, out), y = v(lo, span); k.ride('ripple', 6.3 + k.seed() * 4, k.seed() * 6, [[w.gain, c ? 0.65 : 0.45, c ? 1.4 : 1.65]]); a.reduce(function (p, q) { p.connect(q); return q; });
          k.ride(c && curve !== 'fizz' ? 'heave' : curve, T, on, [[g.gain, y[0] * loud, y[1] * loud]].concat(f ? [[f.frequency, f.lo, f.hi]] : []));
        }
        function open(lo, hi) { var f = k.filt('lowpass', lo, 0); f.lo = lo; f.hi = hi; return f; }
        part('brown', 'roll', 0.12, 0.06, open(260, 260));
        part('pink', 'crash', 0.31, 4.1, open(3200, 20000));
        part('lump', 'crash', 0.02, 4.9);
        part('foam', 'wash', 0.82, 3.45, open(1900, 10000));
        part('spray', 'wash', 0.57, 0.44, open(1900, 10000));
        part('gurgle', 'fizz', 0, 6.3);
      }
      [-0.6, 0.6].forEach(function (x, i) { var p = k.pan(x); p.connect(k.out); shore(p, at - i * 0.55, T, 1); });     /* 부서지는 자리가 물가를 따라 번진다 */
    },
    storm: function (k) {
      var g = k.amp(0); k.move(g.gain, 'drift', 70, 0.35, 0.8); k.line(k.play('pink'), k.filt('highpass', 420), k.filt('lowpass', 7200), g);
      [[310, 33, 1.6], [560, 47, 2.4]].forEach(function (w) { var f = k.filt('bandpass', w[0], w[2]), a = k.amp(0); k.move(f.frequency, 'drift', w[1], w[0] * 0.6, w[0] * 1.7); k.move(a.gain, 'drift', w[1] * 0.8, 0.15, 1.5); k.line(k.play('pink', 0.91), f, a); });
      k.line(k.play('brown'), k.filt('lowpass', 120), k.amp(0.6));
      if (!k.calm) { k.line(k.play('thunder'), k.filt('lowpass', 320), k.amp(0.55)); k.line(k.play('drops'), k.amp(0.35)); }
    },
    wind: function (k) {
      [[260, 41, 2.2, 1.4], [480, 29, 3.5, 1.2], [820, 53, 5, 0.6]].forEach(function (w) {
        var f = k.filt('bandpass', w[0], w[2]), a = k.amp(0); k.move(f.frequency, 'drift', w[1], w[0] * 0.55, w[0] * 1.6); k.move(a.gain, 'drift', w[1] * 1.3, 0.05, w[3]); k.line(k.play('pink', 0.9 + w[2] / 50), f, a);
      });
      k.line(k.play('pink'), k.filt('lowpass', 420), k.amp(0.3));
    },
    desert: function (k) {
      var f = k.filt('bandpass', 380, 3), a = k.amp(0); k.move(f.frequency, 'drift', 37, 230, 640); k.move(a.gain, 'drift', 43, 0.1, 1.3); k.line(k.play('pink', 0.93), f, a);
      var s = k.filt('bandpass', 3600, 0.8), b = k.amp(0), c = k.amp(0);                         /* 모래알: 두 곡선을 곱해 몰아쳤다 잦아든다 */
      k.move(s.frequency, 'drift', 31, 2400, 5200); k.move(b.gain, 'drift', 23, 0.05, 1); k.move(c.gain, 'drift', 7.9, 0.15, 0.5); k.line(k.play('white'), s, b, c);
      k.line(k.play('pink'), k.filt('lowpass', 300), k.amp(0.35));
    },
    rain: function (k) {
      var g = k.amp(0); k.move(g.gain, 'drift', 80, 0.55, 0.85); k.line(k.play('pink'), k.filt('highpass', 350), k.filt('lowpass', 8200), g);
      k.line(k.play('pink', 0.83), k.filt('bandpass', 520, 0.6), k.amp(0.45));
      if (!k.calm) { k.line(k.play('drops'), k.amp(0.5)); k.line(k.play('drops', 0.79), k.amp(0.4)); }
    },
    deepsea: function (k) {
      k.line(k.play('brown', 0.8), k.filt('lowpass', 190), k.amp(0.45));
      [[150, 59, 5], [270, 43, 6], [440, 67, 7]].forEach(function (w, i) { var f = k.filt('bandpass', w[0], w[2]), a = k.amp(0); k.move(f.frequency, 'drift', w[1], w[0] * 0.75, w[0] * 1.3); k.move(a.gain, 'drift', w[1] * 0.7, 0.3, 1.7); k.line(k.play('pink', 0.7), f, a); });
      if (!k.calm) k.line(k.play('bubbles'), k.filt('lowpass', 900), k.amp(0.22));
    },
    space: function (k) {
      var lp = k.filt('lowpass', 600); k.move(lp.frequency, 'drift', 71, 380, 1100); lp.connect(k.out);
      [[82.41, 5, .4], [110, -6, .4], [110, 7, .4], [164.81, 3, .36], [220, -5, .34], [329.63, 6, .26], [440, -4, .14]].forEach(function (v, i) {
        var g = k.amp(0); k.move(g.gain, 'drift', 29 + i * 9, v[2] * 0.12, v[2] * 0.42); k.osc(i % 3 === 1 ? 'triangle' : 'sine', v[0], v[1]).connect(g); g.connect(lp);
      });
      var f = k.filt('bandpass', 700, 4), a = k.amp(0); k.move(f.frequency, 'drift', 83, 300, 1500); k.move(a.gain, 'drift', 61, 0.04, 0.5); k.line(k.play('pink'), f, a);
    },
    campfire: function (k) {
      var g = k.amp(0), h = k.amp(0); k.move(g.gain, 'drift', 5.3, 0.25, 1); k.move(h.gain, 'drift', 17, 0.5, 1); k.line(k.play('brown'), k.filt('lowpass', 420), g, h);          /* 너울대는 불길 */
      var s = k.filt('bandpass', 1100, 0.6), a = k.amp(0); k.move(a.gain, 'drift', 3.7, 0.05, 0.3); k.line(k.play('pink'), s, a);
      if (!k.calm) { k.line(k.play('crackle'), k.amp(0.75)); k.line(k.play('crackle', 0.83), k.filt('lowpass', 2600), k.amp(0.6)); k.line(k.play('crickets'), k.amp(0.06)); }
    }
  };
  var IDS = Object.keys(SCENES);

  /* ───────── 믹서 ───────── */
  /**
   * o.volume      0~1 (1 = -24 LUFS)
   * o.duckDb      -12 ~ -8. 주지 않으면 기본 -10, 밤의 서재 -8
   * o.whenHidden  'night'(기본. 화면을 벗어나면 멈추되 밤의 서재만 잇는다) | 'pause'(밤의 서재도 멈춘다). 멈춘 뒤에는 스스로 다시 틀지 않는다
   * o.context     이미 있는 AudioContext. 주지 않으면 첫 start() 에서 만든다
   * o.destination 나갈 곳. 기본은 context.destination
   */
  function Mixer(o) {
    o = o || {};
    this.o = o; this.mode = 'standard'; this.on = false; this.held = false;
    this.levels = {}; this.live = {}; this.voices = []; this.fns = []; this.says = false; this.ducked = false;
    this.vol = clamp(o.volume == null ? 1 : o.volume, 0, 1); this.sleepMin = 0; this.sleepEnd = 0; this.whenHidden = o.whenHidden === 'pause' ? 'pause' : 'night';
    var me = this, D = root.document;
    if (D && D.addEventListener) {
      this._hide = function () { if (D.visibilityState === 'hidden' && !me.keeps()) me.hold(); };
      this._held = function () { if (D.visibilityState !== 'hidden') me.hold(); };                       /* 예고편 재생처럼 화면이 보이는 채로 문지기가 모두 멈춘 때 */
      this._bye = function () { me.hold(); };
      D.addEventListener('visibilitychange', this._hide); root.addEventListener('pagehide', this._bye); D.addEventListener('usannote:hold', this._held);
    }
  }
  var P = Mixer.prototype;

  P._tell = function (type) { var s = this.state(); this.fns.forEach(function (f) { f(type, s); }); };
  P._cfg = function () { var c = Object.assign({}, MODE[this.mode]); if (this.o.duckDb != null) c.duckDb = +this.o.duckDb; c.duckDb = clamp(c.duckDb, -12, -8); return c; };

  /** 지금 화면이 꺼져도 이어지는가. 예외를 모르는 옛 문지기(1.2 이하)가 있으면 멈추는 쪽을 따른다 */
  P.keeps = function () { var G = root.USAN_GUARD; return this.on && this.mode === 'night' && this.whenHidden === 'night' && (!G || !!G.keep); };
  /* 문지기에게 밤의 서재를 켠 동안만 알린다. 해설은 sleep: true 로 붙인 것만 함께 잇는다 */
  P._pass = function () {
    var G = root.USAN_GUARD, old = this._un; this._un = null;
    if (G && G.keep && this.keeps()) this._un = G.keep(this.ctx, this.voices.filter(function (v) { return v.o.sleep; }).map(function (v) { return v.el; }));
    if (old) old();
  };
  P.hiddenMode = function (m) { this.whenHidden = m === 'pause' ? 'pause' : 'night'; this._pass(); };

  P._build = function () {
    if (this.ctx) return;
    var AC = root.AudioContext || root.webkitAudioContext, c = this.ctx = this.o.context || (AC ? new AC({ latencyHint: 'playback' }) : null), me = this;
    if (!c) throw new Error('Web Audio 를 쓸 수 없는 브라우저입니다');
    this.stock = new Stock(c);
    var bus = this.bus = c.createGain(), d = c.createGain(), v = c.createGain(), s = c.createGain(), g = c.createGain(), m = this.meter = c.createAnalyser(), to = this.o.destination || c.destination;
    this.duck = new Ramp(d.gain, 1, true); this.sleepG = new Ramp(s.gain, 1, true); this.gate = new Ramp(g.gain, 0); this.volG = new Ramp(v.gain, this.vol * this.vol);
    /* 소리 문지기(usannote-audio-guard.js)는 현장음을 9 dB 낮춰 내보낸다. 그만큼에, 상한에 눌려 잃는 1 dB 를 더해 올려 보내 목표 음량을 지킨다. 문지기의 상한(-18 dBFS)은 그대로 걸린다 */
    var fix = c.createGain(); fix.gain.value = root.USAN_GUARD && !this.o.context && !this.o.destination ? 1.12 / 0.355 : 1;
    m.fftSize = 2048;
    [bus, d, v, s, g, fix].reduce(function (a, b) { a.connect(b); return b; }); g.connect(m); fix.connect(to);
    c.onstatechange = function () { if (c.state === 'interrupted' && me.on) me.hold(); else me._tell('context'); };
  };

  /** 누른 그 이벤트 안에서 부른다. 소리가 실제로 돌기 시작하면 true */
  P.start = function () {
    var me = this, c;
    /* iPhone: 무음 스위치에서도 들리고, iOS 17.5 부터는 화면이 잠겨도 이어진다. 문맥을 만들기 전에 정한다 */
    try { if (root.navigator && root.navigator.audioSession) root.navigator.audioSession.type = 'playback'; } catch (e) {}
    this._build(); c = this.ctx; clearTimeout(this._off); this.on = true; this.held = false; this._pass();
    if (!c.startRendering) {
      try { var b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start(0); } catch (e) {}
      quiet(c.resume());
    }
    this._sync(); this.gate.to(1, this.mode === 'night' ? 4 : 0.8, c.currentTime);
    if (this.sleepMin && !this.sleepEnd) this._arm();
    clearInterval(this._iv); if (!c.startRendering) this._iv = setInterval(function () { me._tick(); }, 60);
    this._tell('start');
    /* resume() 의 약속은 믿지 않는다. 막히면 끝내 답이 없고, 소리 문지기는 먼저 답한 뒤 조금 있다가 깨운다 */
    return new Promise(function (ok) {
      var n = 0; (function look() { var live = c.state === 'running' || !!c.startRendering; if (live || ++n > 16) { me._tell('context'); ok(live); } else setTimeout(look, 50); })();
    });
  };
  /** 서서히 끄고 쉰다 */
  P.stop = function (sec) {
    if (!this.ctx || !this.on) return; var me = this, c = this.ctx; sec = sec == null ? (this.mode === 'night' ? 3 : 0.8) : +sec;
    this.on = false; this.gate.to(0, sec, c.currentTime); this._clearSleep();
    clearTimeout(this._off); this._off = setTimeout(function () { me._rest(); }, sec * 1000 + 80); this._tell('stop');
  };
  P._rest = function () { clearInterval(this._iv); this._pass(); if (!this.ctx.startRendering) quiet(this.ctx.suspend()); };
  /** 화면을 벗어났을 때. 그 자리에서 멈추고, 다시 누를 때까지 스스로 켜지 않는다(수면 시간도 함께 멈춘다) */
  P.hold = function () { if (!this.ctx || !this.on || this.held) return; this.on = false; this.held = true; this._rest(); this._tell('hold'); };

  /* ───── 환경음 고르기 ───── */
  /** 하나만 튼다. 이미 다른 소리가 나고 있으면 서로 겹치며 바뀐다 */
  P.play = function (id, o) { var l = {}; l[id] = 1; return this.mix(l, o); };
  /** 여러 개를 섞는다: mix({ waves: 1, campfire: 0.6 }). 합친 음량은 하나일 때와 같게 맞춘다 */
  P.mix = function (levels, o) {
    var l = {}; Object.keys(levels).forEach(function (k) { if (!SCENES[k]) throw new Error('없는 환경음: ' + k); var v = clamp(levels[k], 0, 1); if (v) l[k] = v; });
    this.levels = l; if (o && o.silent) return Promise.resolve(false);
    if (this.on) { this._sync(); this._tell('scene'); return Promise.resolve(true); }
    return this.start();
  };
  P._sync = function () {
    var me = this, t = this.ctx.currentTime, calm = this.mode === 'night', fade = this._cfg().fade, sum = 0, want = {};
    Object.keys(this.levels).forEach(function (id) { sum += me.levels[id] * me.levels[id]; });
    Object.keys(this.levels).forEach(function (id) { want[id + (calm ? '*' : '')] = me.levels[id] / Math.max(1, Math.sqrt(sum)); });
    Object.keys(this.live).forEach(function (k) { if (!want[k]) { me._drop(me.live[k], fade, t); delete me.live[k]; } });
    Object.keys(want).forEach(function (k) { var v = me.live[k] || (me.live[k] = me._voice(k.replace('*', ''), calm)); v.r.to(want[k], fade, t); });
  };
  P._voice = function (id, calm) {
    var c = this.ctx, inp = c.createGain(), out = c.createGain(), k = new Kit(c, this.stock, inp, calm), last = inp;
    inp.gain.value = gain(TRIM[id][calm ? 1 : 0]);
    var cut = k.filt('highpass', 70); last.connect(cut); last = cut;                     /* 휴대폰 스피커로는 들리지 않고 여유만 잡아먹는 초저음을 뺀다 */
    if (calm) (id === 'waves' ? [0.707] : [0.54, 1.31]).forEach(function (q) { var f = k.filt('lowpass', id === 'waves' ? 2400 : NIGHT_HZ, toDb(q)); last.connect(f); last = f; });
    last.connect(out); out.connect(this.bus); SCENES[id](k);
    return { r: new Ramp(out.gain, 0), src: k.src, out: out };
  };
  P._drop = function (v, sec, t) { v.r.to(0, sec, t); v.src.forEach(function (s) { s.stop(t + sec + 0.1); }); v.src[0].onended = function () { v.out.disconnect(); }; };

  /* ───── 모드 ───── */
  P._setMode = function (m) { if (this.mode === m) return; this.mode = m; this._pass(); if (this.ducked) this.duck.to(gain(this._cfg().duckDb), 2, this.ctx.currentTime); };
  /** 밤의 서재: 돌발음 0, 로우패스, 느린 덕킹, 수면 시간 15·30·45·60분 */
  P.night = function (id, o) {
    this._setMode('night'); if (o && o.minutes != null) this.sleep(o.minutes);
    return this.play(id || Object.keys(this.levels)[0] || 'waves');
  };
  P.standard = function () { this._setMode('standard'); if (this.on) this._sync(); this._tell('mode'); };
  P.volume = function (v) { this.vol = clamp(v, 0, 1); if (this.ctx) this.volG.to(this.vol * this.vol, 0.15, this.ctx.currentTime); };
  /** -12 ~ -8 dB */
  P.duckDepth = function (db) { this.o.duckDb = clamp(db, -12, -8); if (this.ducked) this.duck.to(gain(this.o.duckDb), 0.4, this.ctx.currentTime); return this.o.duckDb; };

  /* ───── 수면 페이드아웃 ───── 오디오 시계에 통째로 예약하므로 화면이 느려져도 어긋나지 않는다 */
  /** 분. 앞의 2/3 은 그대로, 뒤의 1/3 동안 -60 dB 까지 고르게 내려간 뒤 꺼진다. 0 이면 취소 */
  P.sleep = function (min) {
    min = clamp(min, 0, 180); this._clearSleep(); this.sleepMin = min;
    if (min && this.ctx && this.on) this._arm();
    this._tell('sleep');
  };
  P._arm = function () {
    var c = this.ctx, t = c.currentTime, T = this.sleepMin * 60, F = T / 3, r = this.sleepG, p = r.p, me = this, s = this._mark = c.createBufferSource();
    var lift = r.at(t) < 0.999 ? 1.5 : 0; if (lift) r.to(1, lift, t);
    p.setValueAtTime(1, t + T - F); p.exponentialRampToValueAtTime(0.001, t + T);
    r.a = 1; r.b = 0.001; r.t0 = t + T - F; r.t1 = this.sleepEnd = t + T;
    s.buffer = c.createBuffer(1, 800, 8000); s.loop = true; s.connect(this.bus); s.start(t); s.stop(t + T); s.onended = function () { me._slept(); };
  };
  P._clearSleep = function () {
    if (this._mark) { this._mark.onended = null; try { this._mark.stop(); } catch (e) {} this._mark = null; }
    if (this.sleepEnd) { this.sleepG.to(1, 1.5, this.ctx.currentTime); this.sleepEnd = 0; }
    this.sleepMin = 0; this.voices.forEach(unfade);
  };
  P._slept = function () {
    this.voices.forEach(function (v) { if (v.o.sleep && !v.el.paused) v.el.pause(); });
    this.gate.to(0, 0.05, this.ctx.currentTime); this.on = false; this._clearSleep();
    var me = this; clearTimeout(this._off); this._off = setTimeout(function () { me._rest(); }, 200); this._tell('sleepend');
  };
  function unfade(v) { if (v.base != null) { v.el.volume = v.base; v.base = null; } }

  /* ───── 덕킹: 해설이 말하는 동안만 내린다 ───── */
  /**
   * 해설 <audio> 를 지켜본다. 소리 길은 바꾸지 않는다. 말하는 때를 아는 방법은 위에서부터 되는 것을 쓴다
   *   cues     o.cues = [[시작, 끝], …] 초. episode.json 의 audio.cues.ko[장면] 을 그대로 넣어도 된다
   *   listen   captureStream 으로 소리 크기를 잰다(Chrome · Android)
   *   playing  재생 중이면 말하는 것으로 본다(그 밖의 브라우저)
   * o.listen = false 이면 listen 을 건너뛴다
   * o.sleep = true 이면 수면 페이드아웃 때 해설도 함께 작아지고 끝에 멈춘다(iPhone 은 크기를 바꿀 수 없어 끝에 멈추기만 한다)
   */
  P.attach = function (el, o) { this._cut(el); this.voices.push({ el: el, o: o || {}, cues: o && o.cues || null, last: -9, zero: 0, base: null }); this._pass(); return this; };
  P.cues = function (el, cues) { this.voices.forEach(function (v) { if (v.el === el) v.cues = cues || null; }); };
  P.detach = function (el) { this._cut(el); this._pass(); };
  P._cut = function (el) { this.voices = this.voices.filter(function (v) { if (v.el !== el) return true; unfade(v); if (v.node) v.node.disconnect(); return false; }); };
  /** <audio> 가 아닌 해설일 때 직접 알린다 */
  P.speech = function (b) { this.says = !!b; this._tick(); };

  P._speaks = function (v, c, now) {
    var el = v.el, i, t, q, lead, join;
    if (el.paused || el.ended || el.muted || !el.volume || el.readyState < 2) { v.last = -9; return false; }
    if (v.cues) {
      v.how = 'cues'; t = el.currentTime; q = v.cues; lead = c.lead * (el.playbackRate || 1);
      for (i = 0; i < q.length; i++) {
        join = q[i + 1] && q[i + 1][0] - q[i][1] < c.bridge ? q[i + 1][0] : q[i][1] + 0.15;
        if (t >= q[i][0] - lead && t < join) return true;
      }
      return false;
    }
    if (el.captureStream && v.o.listen !== false && v.dead !== el.currentSrc) {
      try {
        if (!v.node || v.src !== el.currentSrc) {
          if (v.node) v.node.disconnect(); var s = el.captureStream(); v.node = null;
          if (s.getAudioTracks().length) { v.node = this.ctx.createMediaStreamSource(s); v.an = this.ctx.createAnalyser(); v.an.fftSize = 2048; v.buf = new Float32Array(2048); v.node.connect(v.an); v.src = el.currentSrc; v.zero = now; }
        }
        if (v.node) {
          v.an.getFloatTimeDomainData(v.buf); for (i = 0, t = 0; i < 2048; i++) t += v.buf[i] * v.buf[i];
          t = Math.sqrt(t / 2048); if (t > 0) v.zero = now; if (t > 0.006) v.last = now;
          if (now - v.zero < 2.5) { v.how = 'listen'; return now - v.last < c.hold; }
          v.dead = el.currentSrc;                                                                   /* 값이 전혀 오지 않으면 재생 여부로 본다 */
        }
      } catch (e) { v.dead = el.currentSrc; }
    }
    v.how = 'playing'; return true;
  };
  P._tick = function () {
    if (!this.ctx || !this.on) return;
    var me = this, c = this._cfg(), t = this.ctx.currentTime, talk = this.says;
    this.voices.forEach(function (v) {
      if (me._speaks(v, c, t)) talk = true;
      if (v.o.sleep && me.sleepEnd) { var g = me.sleepG.at(t); if (g < 0.999) { if (v.base == null) v.base = v.el.volume; v.el.volume = clamp(v.base * g, 0.001, 1); } }
    });
    if (talk !== this.ducked) { this.ducked = talk; this.duck.to(talk ? gain(c.duckDb) : 1, talk ? c.attack : c.release, t); this._tell('duck'); }
  };

  /* ───── 그 밖 ───── */
  P.listen = function (fn) { this.fns.push(fn); var me = this; return function () { me.fns = me.fns.filter(function (f) { return f !== fn; }); }; };
  /** 지금 나가는 소리의 크기(dBFS, RMS) */
  P.loudness = function () { if (!this.ctx || !this.on) return -100; var b = this._mb || (this._mb = new Float32Array(2048)), s = 0; this.meter.getFloatTimeDomainData(b); for (var i = 0; i < 2048; i++) s += b[i] * b[i]; return toDb(Math.sqrt(s / 2048)); };
  P.state = function () {
    var c = this.ctx, t = c ? c.currentTime : 0;
    return {
      on: this.on, keeps: this.keeps(), running: !!c && c.state === 'running', held: this.held, context: c ? c.state : 'none', mode: this.mode, levels: Object.assign({}, this.levels), volume: this.vol,
      ducked: this.ducked, duckDb: this._cfg().duckDb, duckNowDb: c ? toDb(this.duck.at(t)) : 0, detect: this.voices.map(function (v) { return v.how || 'none'; }),
      sleepMinutes: this.sleepMin, sleepLeft: this.sleepEnd ? Math.max(0, this.sleepEnd - t) : this.sleepMin * 60, sleepNowDb: c ? toDb(this.sleepG.at(t)) : 0
    };
  };
  P.destroy = function () {
    var me = this; this.voices.slice().forEach(function (v) { me.detach(v.el); }); clearInterval(this._iv); clearTimeout(this._off); this.on = false; this.fns = []; this._pass();
    if (this._hide) { root.document.removeEventListener('visibilitychange', this._hide); root.removeEventListener('pagehide', this._bye); root.document.removeEventListener('usannote:hold', this._held); }
    if (this.ctx) { this.ctx.onstatechange = null; this.bus.disconnect(); if (!this.o.context) quiet(this.ctx.close()); }
  };

  return { version: VERSION, create: function (o) { return new Mixer(o); }, SCENES: IDS, NAMES: NAMES, SLEEP: SLEEP, TARGET_LUFS: TARGET_LUFS, TRIM: TRIM, MODE: MODE };
});
