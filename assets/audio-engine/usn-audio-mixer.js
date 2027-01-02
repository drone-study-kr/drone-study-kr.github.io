/*!
 * usn-audio-mixer.js v1.1.0 · 우산노트 공용 환경음 믹서
 * 음원 파일 0개, 외부 요청 0, 의존성 0. 환경음 8종을 브라우저 안에서 합성해 해설 밑에 깐다.
 * v1.1: 바람·파도·천둥·우주를 새로 만들었다. 잡음을 좁은 필터로 훑던 방식(휘파람 같은 바람)을 버리고, 돌풍·부서지는 물마루·거품·번개 길을 하나씩 흉내 내 Worker 에서 굽는다
 *   UsnAudioMixer.prepare(['wind'])  누르기 전에 미리 구워 둔다(AudioContext 를 만들지 않는다). 부르지 않아도 첫 play() 가 알아서 굽는다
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

  var VERSION = '1.1.0', TAU = Math.PI * 2;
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
  var TRIM = { waves: [-8.2, -10.7], storm: [-13.8, -8.8], wind: [-8.0, -8.5], desert: [-8.5, -7.6], rain: [-8.9, -3.2], deepsea: [-5.4, -5.1], space: [-7.6, -7.2], campfire: [-5.0, -4.3] };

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

  /* ───────── 굽는 재료 ───────── 자연의 소리는 잡음을 필터로 훑어서는 나오지 않는다. 일어나는 일을 하나씩 흉내 내 긴 고리로 굽는다.
     이 함수는 통째로 Worker 에 넘기므로 바깥의 것을 쓰지 않는다. 돌려주는 값: { sr, ch: [왼쪽, 오른쪽] }. 모두 끝과 처음이 이어진다 */
  function Bakery() {
    var TAU = Math.PI * 2;
    function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function exp1(r) { return -Math.log(1 - r() * 0.9999); }
    /* 난류의 흔들림: 느릴수록 크다(에너지가 주파수의 -5/3 제곱). 한 고리에서 제자리로 돌아온다. 평균 0, 편차 1 */
    function gusts(r, sec, rate, lo, hi) {
      var n = Math.round(sec * rate), x = new Float32Array(n), k, i, s = 0;
      for (k = Math.max(1, Math.ceil(lo * sec)); k <= hi * sec; k += k < 40 ? 1 : k < 200 ? 3 : 11) { var f = k / sec, a = Math.pow(f, -5 / 6) * (k < 40 ? 1 : k < 200 ? 1.7 : 3.3) * (0.5 + r()), p = r() * TAU, c = Math.cos(TAU * k / n), d = Math.sin(TAU * k / n), u = Math.cos(p), v = Math.sin(p), t; for (i = 0; i < n; i++) { x[i] += a * u; t = u * c - v * d; v = u * d + v * c; u = t; } }
      for (i = 0; i < n; i++) s += x[i] * x[i]; s = Math.sqrt(s / n) || 1; for (i = 0; i < n; i++) x[i] /= s; return x;
    }
    function white(r, n) { var x = new Float32Array(n), i; for (i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; }
    /* src 를 f 둘레의 넓은 띠로 걸러 g(느린 곡선, rate Hz)를 곱해 out 에 더한다. q 가 1 안팎이라 휘파람처럼 울리지 않는다 */
    function band(out, src, sr, type, f, q, g, rate, amp) {
      var n = src.length, w = TAU * f / sr, s = Math.sin(w), c = Math.cos(w), al = s / (2 * q), a0 = 1 + al, b0, b1, b2, a1 = -2 * c / a0, a2 = (1 - al) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, i, x, y, m = g.length, st = rate / sr, warm = Math.min(n, sr >> 1);
      if (type === 'lp') { b0 = b2 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; } else { b0 = al / a0; b1 = 0; b2 = -b0; }
      for (i = n - warm; i < n; i++) { x = src[i]; y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; }
      for (i = 0; i < n; i++) { x = src[i]; y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; var t = i * st, k = t | 0, u = g[k % m]; out[i] += y * amp * (u + (g[(k + 1) % m] - u) * (t - k)); }
    }
    function level(ch, rms) { var s = 0, n = ch[0].length, c, i; for (c = 0; c < ch.length; c++) for (i = 0; i < n; i++) s += ch[c][i] * ch[c][i]; s = rms / Math.sqrt(s / n / ch.length); for (c = 0; c < ch.length; c++) for (i = 0; i < n; i++) ch[c][i] *= s; return ch; }

    /* 여러 사람이 같은 음을 길게 내는 듯한 화음(PADsynth): 배음마다 폭을 조금 준 스펙트럼을 한 번에 소리로 바꾼다. 잡음은 섞지 않는다 */
    function pad(seed, notes, H, roll, cents, hi) {
      var N = 1 << 19, sr = 16000, r = rng(seed), re = new Float32Array(N), im = new Float32Array(N), M = new Float32Array(N / 2);
      notes.forEach(function (v) { for (var h = 1; h <= H; h++) { var f = v[0] * h * Math.pow(1 + 0.00008 * h * h, 0.5), a = v[1] / Math.pow(h, roll) * (h > 1 && h % 2 === 0 ? 0.75 : 1) / (1 + Math.pow(f / hi, 4)), bw = (Math.pow(2, cents / 1200) - 1) * f, c = f / sr * N, w = Math.max(1.2, bw / sr * N), k, k0 = Math.floor(c - 4 * w), k1 = Math.ceil(c + 4 * w); if (f > 7000) break; for (k = k0; k <= k1; k++) { var d = (k - c) / w; M[k] += a / Math.sqrt(w) * Math.exp(-d * d); } if (h < 4) M[Math.round(c)] += a * 1.5;      /* 가운데 심이 있어야 음이 꺼졌다 켜지지 않는다 */ } });
      /* 왼쪽은 실수부, 오른쪽은 허수부: 변환 한 번에 둘을 얻는다 */
      for (var k = 1; k < N / 2; k++) if (M[k] > 1e-7) { var p = r() * TAU, q = p + (r() - 0.5) * 3.6, a = M[k], lr = a * Math.cos(p), li = a * Math.sin(p), rr = a * Math.cos(q), ri = a * Math.sin(q); re[k] += lr - ri; im[k] += li + rr; re[N - k] += lr + ri; im[N - k] += rr - li; }
      fft(re, im); return { sr: sr, ch: level([re, im], 0.1) };
    }
    function fft(re, im) {
      var N = re.length, i, j = 0, k, s, t; for (i = 1; i < N; i++) { k = N >> 1; while (j & k) { j ^= k; k >>= 1; } j ^= k; if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      var C = new Float64Array(N / 2), S = new Float64Array(N / 2); for (i = 0; i < N / 2; i++) { C[i] = Math.cos(TAU * i / N); S[i] = Math.sin(TAU * i / N); }
      for (s = 1; s < N; s <<= 1) { var st = N / (2 * s); for (i = 0; i < N; i += 2 * s) for (k = 0; k < s; k++) { var c = C[k * st], d = S[k * st], a = i + k, b = a + s, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
    }

    return {
      /* 트인 곳의 바람. 세게 불수록 커지기만 하는 것이 아니라 높은 소리가 더 많이 는다. 띠마다 따로 흔들리고, 돌풍은 한쪽 귀에 먼저 닿는다 */
      wind: function () {
        var sr = 24000, T = 71, n = T * sr, R = 100, m = T * R, r = rng(2027), slow = gusts(r, T, R, 0.02, 1.2), ch = [], c, b, i;
        for (c = 0; c < 2; c++) {
          var out = new Float32Array(n), own = gusts(r, T, R, 0.06, 4), U = new Float32Array(m), lag = c ? 23 : 0;
          for (i = 0; i < m; i++) { var v = slow[(i + lag) % m] * 0.8 + own[i] * 0.42; v = 1.5 * Math.tanh(v / 1.5); U[i] = Math.exp(v * (v > 0 ? 0.25 : 0.34)); }
          [70, 140, 280, 560, 1100, 2200, 4300].forEach(function (f, b) {
            var fast = gusts(r, T, R, 0.4, 7 + b * 2), g = new Float32Array(m), p = 1.1 + 0.27 * b; for (var i = 0; i < m; i++) g[i] = Math.pow(U[i], p) * Math.exp(fast[i] * (0.30 - b * 0.02)); band(out, white(r, n), sr, 'bp', f, 0.75, g, R, Math.pow(10, [-1, 0, -3, -8, -15, -24, -35][b] / 20));
          });
          /* 나뭇잎: 바람이 셀 때만 성기게 부딪는 잔소리 */
          var leaf = new Float32Array(n), env = new Float32Array(m), at = 0; for (i = 0; i < m; i++) env[i] = Math.pow(Math.min(1.9, U[(i + m - 30) % m]), 2.2);
          while (true) { at += exp1(r) / (160 + 900 * env[Math.min(m - 1, (at * R) | 0)]); i = (at * sr) | 0; if (i >= n) break; leaf[i] += (r() < 0.5 ? -1 : 1) * Math.pow(r(), 2.5); }
          band(out, leaf, sr, 'bp', 2600, 1.1, env, R, 0.11); band(out, leaf, sr, 'bp', 5200, 1.2, env, R, 0.055); ch.push(out);
        }
        return { sr: sr, ch: level(ch, 0.1) };
      },

      /* 가까운 물가. 파도 하나하나가 부풀고, 몇 군데에서 잇달아 부서지고, 거품이 터지며 모래를 타고 빠진다 */
      shore: function () {
        var sr = 32000, T = 67, n = T * sr, R = 200, m = T * R, r = rng(606), B = 6, ch = [new Float32Array(n), new Float32Array(n)], G = [], F = [new Float32Array(m), new Float32Array(m)], c, b, i;
        for (c = 0; c < 2; c++) { G.push([]); for (b = 0; b < B; b++) G[c].push(new Float32Array(m)); }
        function hump(g, t0, up, down, a) { var i0 = Math.floor((t0 - up) * R), len = Math.floor((up + down * 6) * R), i; for (i = 0; i < len; i++) { var t = i / R - up, e = t < 0 ? 0.5 - 0.5 * Math.cos(Math.PI * (t + up) / up) : Math.exp(-t / down) * (1 + t / down * 0.35); g[((i0 + i) % m + m) % m] += a * e; } }
        [[4.0, .84], [12.6, .62], [20.3, 1], [31.2, .74], [39.0, .92], [49.8, .58], [57.4, .85]].forEach(function (w, k) {
          var t0 = w[0], s = w[1], dir = r() < 0.5 ? -1 : 1, J = 5 + Math.round(s * 5), j, c;
          for (c = 0; c < 2; c++) { hump(G[c][0], t0 + 0.2, 2.8, 1.3, 0.55 * s); hump(G[c][1], t0 + 0.3, 1.7, 1.1, 0.35 * s); }
          for (j = 0; j < J; j++) {                                          /* 물마루가 옆으로 번지며 부서진다 */
            var tj = t0 + 2.9 * Math.pow(j / J, 1.1) + r() * 0.25, a = s * (0.55 + 0.6 * r()) * (1 - 0.45 * j / J) * (j === 0 ? 0.4 : j === 1 ? 0.7 : 1), pan = Math.max(0.08, Math.min(0.92, 0.5 + dir * (j / J - 0.4) * 0.9 + (r() - 0.5) * 0.25)), up = (0.62 + r() * 0.4) * (j < 2 ? 1.9 : 1), d = 0.45 + r() * 0.6;
            for (c = 0; c < 2; c++) { var q = a * Math.sqrt(c ? pan : 1 - pan), g = G[c]; hump(g[1], tj, up * 1.2, d * 1.5, q * 0.8); hump(g[2], tj, up, d * 1.2, q); hump(g[3], tj + 0.14, up * 1.1, d, q); hump(g[4], tj + 0.3, up * 1.25, d * 1.2, q * 0.9); hump(F[c], tj + 0.55, 0.8, 1.7 + s * 1.3, q * 0.8); }
          }
          for (c = 0; c < 2; c++) { hump(F[c], t0 + 3.6, 1.4, 1.5, 0.28 * s); hump(G[c][5], t0 + 4.3 + r() * 0.4, 1.7, 1.25, 0.6 * s); }      /* 모래를 끌며 빠지는 물 */
        });
        var amp = [1.05, 0.82, 0.55, 0.20, 0.06, 0.085], hz = [95, 210, 520, 1250, 3000, 1900], q = [0.8, 0.8, 0.7, 0.7, 0.6, 0.5];
        for (c = 0; c < 2; c++) {
          for (b = 0; b < B; b++) { var rough = gusts(r, T, R, 1, 26), g = G[c][b], fl = [0.32, 0.23, 0.13, 0.075, 0.045, 0.02][b]; for (i = 0; i < m; i++) g[i] = (Math.pow(g[i], 0.64) + fl) * Math.exp(rough[i] * 0.27); band(ch[c], white(r, n), sr, 'bp', hz[b], q[b], g, R, amp[b]); }
        }
        /* 거품: 물방울 하나가 터질 때마다 크기에 맞는 높이로 짧게 울린다(큰 방울은 낮고 길게). 물소리를 바람과 가르는 것이 이 소리다 */
        for (c = 0; c < 2; c++) { var at = 0, out = ch[c], f = F[c]; while (true) {
          var e = Math.pow(f[Math.min(m - 1, (at * R) | 0)], 0.8); at += exp1(r) / (25 + 3400 * e); i = (at * sr) | 0; if (i >= n) break;
          var hzb = 500 * Math.pow(18, Math.pow(r(), 0.72)), de = 0.13 * hzb + 0.0072 * Math.pow(hzb, 1.5), k2 = Math.exp(-de / sr), w = TAU * hzb / sr, A = (0.0075 + 0.034 * Math.pow(r(), 5)) * Math.pow(1500 / (hzb + 700), 0.35), len = Math.min(3000, (5 / de * sr) | 0), c1 = 2 * k2 * Math.cos(w), c2 = k2 * k2, y1 = 0, y2 = -A * Math.sin(w), y, j; if (r() < 0.5) y2 = -y2;
          for (j = 0; j < len; j++) { y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; out[(i + j) % n] += y; } } }
        return { sr: sr, ch: level(ch, 0.1) };
      },

      /* 멀리 이어지는 해안: 여러 파도가 겹쳐 둥글어진 낮은 울림. 높은 소리는 공기에 먹혔다 */
      swell: function () {
        var sr = 16000, T = 53, n = T * sr, R = 50, m = T * R, r = rng(808), ch = [], c;
        for (c = 0; c < 2; c++) {
          var out = new Float32Array(n), g = [0, 1, 2].map(function () { return new Float32Array(m); }), t = 0;
          while (t < T - 1) { t += 1.6 + r() * 3.2; var a = 0.35 + r() * 0.65, up = 1.1 + r() * 1.4, dn = 1.2 + r() * 1.8, i, L = (up + dn * 5) * R; for (i = 0; i < L; i++) { var u = i / R - up, e = a * (u < 0 ? 0.5 - 0.5 * Math.cos(Math.PI * (u + up) / up) : Math.exp(-u / dn) * (1 + u / dn * 0.4)), k = (((t - up) * R | 0) + i + m) % m; g[0][k] += e; g[1][k] += e * e * 0.9; g[2][k] += e * e * e * 0.8; } }
          [[150, 0.7, 1], [380, 0.6, 0.55], [900, 0.6, 0.22]].forEach(function (b, k) { var ro = gusts(r, T, R, 0.8, 12), x = g[k]; for (var i = 0; i < m; i++) x[i] = (x[i] + 0.15) * Math.exp(ro[i] * 0.22); band(out, white(r, n), sr, 'bp', b[0], b[1], x, R, b[2]); }); ch.push(out);
        }
        return { sr: sr, ch: level(ch, 0.1) };
      },

      /* 먼 천둥: 구불구불한 번개 길의 마디마다 낸 충격파가 거리만큼 늦게 닿아 저절로 우르릉거린다. 73초에 두 번 */
      thunder: function () {
        var sr = 8000, T = 73, n = T * sr, r = rng(1944), ch = [new Float32Array(n), new Float32Array(n)];
        [[11, 4200, 1], [47, 5600, 0.8]].forEach(function (ev) {
          var x = ev[1], y = 0, z = 0, hx = 0, hy = 0, P = [], k; for (k = 0; k < 520; k++) { hx = hx * 0.86 + (r() - 0.5); hy = hy * 0.86 + (r() - 0.5); if (z < 3800) z += 26 * (0.5 + r()); x += hx * (z < 3800 ? 20 : 34) + (z < 3800 ? 0 : 7); y += hy * (z < 3800 ? 20 : 34); P.push([x, y, z]); if (r() < 0.25) P.push([x + (r() - 0.5) * 260, y + (r() - 0.5) * 260, Math.max(60, z - r() * 300)]); }
          var near = Math.min.apply(null, P.map(function (p) { return Math.hypot(p[0], p[1], p[2]); }));
          [0, 1].forEach(function (c) {
            var ec = new Float32Array(26 * sr), i; P.forEach(function (p) { var d = Math.hypot(p[0], p[1] + (c ? -9 : 9), p[2]), a = near / d * (0.25 + exp1(r)) * (r() < 0.5 ? 1 : 0.8), i0 = ((d - near) / 340 * sr) | 0, L = (0.006 + r() * 0.012) * sr | 0, j; for (j = 0; j < L; j++) if (i0 + j < ec.length) ec[i0 + j] += a * (1 - 2 * j / L); });
            /* 땅과 구름에 되울린 꼬리 */
            var w = new Float32Array(ec.length), k; for (i = 0; i < ec.length; i++) w[i] = ec[i]; for (k = 0; k < 90; k++) { var dl = (0.15 + Math.pow(r(), 1.4) * 5) * sr | 0, ga = 0.5 * Math.exp(-dl / sr / 1.6) * (r() < 0.5 ? -1 : 1); for (i = dl; i < w.length; i++) w[i] += ec[i - dl] * ga; }
            var s1 = 0, s2 = 0, s3 = 0, at = (ev[0] * sr) | 0; for (i = 0; i < w.length; i++) { var t = i / sr, co = 1 - Math.exp(-TAU * (190 + 420 * Math.exp(-t / 2.2)) / sr); s1 += (w[i] - s1) * co; s2 += (s1 - s2) * co; s3 += (s2 - s3) * 0.02; ch[c][(at + i) % n] += (s2 - s3) * ev[2] * Math.min(1, t / 0.35) * Math.min(1, (26 - t) / 6); }
          });
        });
        return { sr: sr, ch: level(ch, 0.05) };
      },

      /* 우주: 바닥에 깔리는 낮은 음, 그 위에서 아주 천천히 자리를 바꾸는 두 화음, 먼 데서 비치는 높은 음 */
      padLow: function () { return pad(11, [[73.42, 1], [110, 0.75], [146.83, 0.5]], 14, 1.15, 9, 900); },
      padA: function () { return pad(23, [[220, 1], [293.66, 0.9], [329.63, 0.7]], 7, 1.5, 11, 1700); },
      padB: function () { return pad(37, [[196, 1], [246.94, 0.75], [293.66, 0.8]], 7, 1.5, 11, 1700); },
      padHigh: function () { return pad(53, [[440, 1], [587.33, 0.8], [659.26, 0.6], [880, 0.35]], 3, 1.9, 13, 2600); }
    };
  }
  /* 소리마다 구워야 하는 재료 */
  var RAW = { wind: ['wind'], waves: ['shore', 'swell'], storm: ['wind', 'thunder'], desert: ['wind'], space: ['padLow', 'padA', 'padB', 'padHigh'], thunder: ['thunder'] };
  var BAKED = {}, baking = {}, worker = null, bench = null;
  function raw(ids) { var l = []; [].concat(ids).forEach(function (id) { (RAW[id] || []).forEach(function (k) { if (l.indexOf(k) < 0) l.push(k); }); }); return l; }
  function bake(k) { if (!BAKED[k]) BAKED[k] = (bench = bench || Bakery())[k](); return BAKED[k]; }
  /* Worker 를 쓸 수 없으면 한 재료씩 쉬어 가며 여기서 굽는다 */
  function oven(k) {
    if (BAKED[k]) return Promise.resolve(); if (baking[k]) return baking[k].p; var j = baking[k] = {}; j.p = new Promise(function (ok) { j.ok = function () { delete baking[k]; ok(); }; });
    var slow = function () { setTimeout(function () { bake(k); j.ok(); }, 0); };
    try {
      if (worker === null) {
        var u = URL.createObjectURL(new Blob(['var B=(' + Bakery + ')();onmessage=function(e){var o=B[e.data]();postMessage([e.data,o],[o.ch[0].buffer,o.ch[1].buffer])}'], { type: 'text/javascript' })); worker = new Worker(u);
        worker.onmessage = function (e) { BAKED[e.data[0]] = e.data[1]; if (baking[e.data[0]]) baking[e.data[0]].ok(); };
        worker.onerror = function () { worker = false; Object.keys(baking).forEach(function (q) { setTimeout(function () { if (baking[q]) { bake(q); baking[q].ok(); } }, 0); }); };
      }
      if (worker) worker.postMessage(k); else slow();
    } catch (e) { worker = false; slow(); }
    return j.p;
  }
  function prepare(ids) { return Promise.all(raw(ids || IDS).map(oven)); }

  /* ───────── 재료: 처음 쓸 때 한 번 만들어 문맥 안에서 나눠 쓴다 ───────── */
  function Stock(ctx) { this.ctx = ctx; this.b = {}; }
  Stock.prototype.get = function (k) {
    if (this.b[k]) return this.b[k]; if (MAKE[k]) return (this.b[k] = MAKE[k](this.ctx));
    var o = bake(k), b = this.b[k] = this.ctx.createBuffer(2, o.ch[0].length, o.sr); b.getChannelData(0).set(o.ch[0]); b.getChannelData(1).set(o.ch[1]); if (!this.ctx.startRendering) delete BAKED[k]; return b;      /* 옮겨 담았으면 원본은 버린다 */
  };
  Stock.prototype.has = function (id) { var me = this; return !!me.ctx.startRendering || raw(id).every(function (k) { return me.b[k] || BAKED[k]; }); };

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
  /* 아주 느린 조절 신호(0~1). 짧은 버퍼에 그려 두고 아주 천천히 틀어 쓰므로 타이머가 필요 없다 */
  var CTL = 32768, CTL_SR = 8000;
  function control(fill) { return function (ctx) { var b = ctx.createBuffer(1, CTL, CTL_SR), x = b.getChannelData(0), i, lo = 1e9, hi = -1e9; fill(x); for (i = 0; i < CTL; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); } for (i = 0; i < CTL; i++) x[i] = (x[i] - lo) / (hi - lo); return b; }; }

  var MAKE = {
    white: noise(11, 7.3, function (w) { return w * 0.5; }),
    pink: noise(23, 9.1, function (w, s) {
      s[0] = 0.99886 * s[0] + w * 0.0555179; s[1] = 0.99332 * s[1] + w * 0.0750759; s[2] = 0.969 * s[2] + w * 0.153852; s[3] = 0.8665 * s[3] + w * 0.3104856; s[4] = 0.55 * s[4] + w * 0.5329522; s[5] = -0.7616 * s[5] - w * 0.016898;
      var y = s[0] + s[1] + s[2] + s[3] + s[4] + s[5] + s[6] + w * 0.5362; s[6] = w * 0.115926; return y * 0.11;
    }),
    brown: noise(37, 11.9, function (w, s) { s[0] = s[0] * 0.997 + w * 0.045; return s[0]; }),
    drift: control(function (x) { var r = rng(5), h, p, i; for (h = 1; h <= 14; h++) { p = r() * TAU; for (i = 0; i < CTL; i++) x[i] += Math.sin(TAU * h * i / CTL + p) / Math.sqrt(h); } }),
    crackle: grains(71, 9.7, 13, function (r) { var big = r() < 0.05; return { f: 900 + r() * 3600, d: big ? 0.006 + r() * 0.009 : 0.0006 + r() * 0.0025, a: big ? 0.45 + r() * 0.4 : 0.05 + Math.pow(r(), 3) * 0.4, n: 0.65 }; }),
    drops: grains(83, 8.3, 70, function (r) { return { f: 1400 + r() * 3800, d: 0.002 + r() * 0.006, a: 0.04 + Math.pow(r(), 4) * 0.34, n: 0.25 }; }),
    bubbles: grains(97, 13.1, 1.5, function (r) { return { f: 190 + r() * 520, d: 0.03 + r() * 0.05, a: 0.1 + r() * 0.3, n: 0, up: 3 + r() * 5, at: 0.012 }; }),
    crickets: function (ctx) {
      return buffer(ctx, 2, 6.4, 24000, function (x, n, sr, c) {
        for (var k = 0; k < 8; k++) for (var j = 0; j < 3; j++) { var at = Math.round(((k + (c ? 0.43 : 0)) * 0.8 + j * 0.055 + 0.03) * sr), len = Math.round(0.042 * sr); for (var i = 0; i < len; i++) x[(at + i) % n] += Math.sin(TAU * (c ? 4520 : 4310) * i / sr) * Math.pow(Math.sin(Math.PI * i / len), 2) * 0.5; }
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
    /* param 을 lo~hi 사이에서 sec 초짜리 곡선으로 흔든다. 밤에는 1.5배 느리게, 가운데 값 둘레로 폭을 30%로 줄인다 */
    move: function (param, name, sec, lo, hi) {
      if (this.calm) { var m = (lo + hi) / 2, h = (hi - lo) * 0.15; sec *= 1.5; lo = m - h; hi = m + h; }
      param.value = lo; var g = this.amp(hi - lo); this.play(name, CTL / CTL_SR / sec).connect(g); g.connect(param);
    },
    line: function () { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); arguments[arguments.length - 1].connect(this.out); return arguments[arguments.length - 1]; }
  };

  /* ───────── 환경음 8종 ───────── k.calm 이면 불티·빗방울·천둥처럼 튀는 소리를 아예 만들지 않는다 */
  var SCENES = {
    /* 가까운 물가와 멀리 이어지는 해안. 밤에는 먼 쪽만 또렷하고 가까운 파도는 벽 너머처럼 둥글다 */
    waves: function (k) {
      if (k.calm) { k.line(k.play('swell'), k.amp(1)); k.line(k.play('swell', 0.81), k.amp(0.9)); k.line(k.play('swell', 0.66), k.amp(0.8)); k.line(k.play('shore', 0.94), k.filt('lowpass', 520), k.amp(0.22)); k.line(k.play('pink'), k.filt('lowpass', 320), k.amp(0.85)); return; }
      k.line(k.play('shore'), k.amp(1)); k.line(k.play('swell'), k.amp(0.45));
    },
    storm: function (k) {
      var g = k.amp(0); k.move(g.gain, 'drift', 70, 0.35, 0.8); k.line(k.play('pink'), k.filt('highpass', 420), k.filt('lowpass', 7200), g);
      k.line(k.play('wind', 1.12), k.amp(k.calm ? 0.8 : 1.5)); k.line(k.play('wind', 0.87), k.amp(k.calm ? 0.8 : 1)); k.line(k.play('brown'), k.filt('lowpass', 120), k.amp(0.5));
      if (!k.calm) { k.line(k.play('thunder'), k.amp(1.3)); k.line(k.play('drops'), k.amp(0.35)); }
    },
    /* 길이와 빠르기가 다른 두 겹이 어긋나 같은 돌풍이 되풀이되지 않는다 */
    wind: function (k) {
      if (k.calm) { k.line(k.play('wind', 0.88), k.filt('lowpass', 700), k.amp(0.7)); k.line(k.play('wind', 0.73), k.filt('lowpass', 500), k.amp(0.7)); k.line(k.play('wind', 0.61), k.filt('lowpass', 500), k.amp(0.7)); k.line(k.play('pink'), k.filt('lowpass', 420), k.amp(0.6)); return; }
      k.line(k.play('wind'), k.amp(1)); k.line(k.play('wind', 0.83), k.filt('lowpass', 1800), k.amp(0.5));
    },
    desert: function (k) {
      k.line(k.play('wind', 1.06), k.amp(k.calm ? 0.6 : 1)); k.line(k.play('wind', 0.79), k.filt('lowpass', 1400), k.amp(0.6)); if (k.calm) { k.line(k.play('wind', 0.64), k.amp(0.6)); k.line(k.play('pink'), k.filt('lowpass', 600), k.amp(0.6)); }
      var s = k.filt('bandpass', 3600, 0.6), b = k.amp(0), c = k.amp(0);                         /* 모래알: 두 곡선을 곱해 몰아쳤다 잦아든다 */
      k.move(b.gain, 'drift', 23, 0.05, 1); k.move(c.gain, 'drift', 7.9, 0.1, 0.34); k.line(k.play('white'), s, b, c);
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
    /* 잡음은 쓰지 않는다. 낮은 음 위에서 두 화음이 천천히 자리를 바꾸고, 휴대폰 스피커로도 들리는 가운데 음이 있다 */
    space: function (k) {
      var lp = k.filt('lowpass', 1400, 0.5); k.move(lp.frequency, 'drift', 71, 900, 2600); lp.connect(k.out);
      [['padLow', 41, 0.7, 1], ['padA', 53, 0.08, 0.85], ['padB', 67, 0.08, 0.85], ['padHigh', 37, 0, 0.3]].forEach(function (v) { var g = k.amp(0); k.move(g.gain, 'drift', v[1], v[2], v[3]); k.play(v[0]).connect(g); g.connect(lp); });
    },
    campfire: function (k) {
      var g = k.amp(0), h = k.amp(0); k.move(g.gain, 'drift', 5.3, 0.25, 1); k.move(h.gain, 'drift', 17, 0.5, 1); k.line(k.play('brown'), k.filt('lowpass', 420), g, h);          /* 너울대는 불길 */
      var s = k.filt('bandpass', 1100, 0.6), a = k.amp(0); k.move(a.gain, 'drift', 3.7, 0.05, 0.3); k.line(k.play('pink'), s, a);
      if (!k.calm) { k.line(k.play('crackle'), k.amp(0.75)); k.line(k.play('crackle', 0.83), k.filt('lowpass', 2600), k.amp(0.6)); k.line(k.play('crickets'), k.amp(0.06)); }
    }
  };
  var IDS = Object.keys(SCENES);
  /* 굽지 않고 그 자리에서 만드는 재료 */
  var USES = { storm: ['pink', 'drift', 'brown', 'drops'], wind: ['pink'], waves: ['pink'], desert: ['white', 'drift', 'pink'], rain: ['pink', 'drift', 'drops'], deepsea: ['brown', 'pink', 'drift', 'bubbles'], space: ['drift'], campfire: ['brown', 'pink', 'drift', 'crackle', 'crickets'] };

  /* ───────── 믹서 ───────── */
  /**
   * o.volume      0~1 (1 = -24 LUFS)
   * o.duckDb      -12 ~ -8. 주지 않으면 기본 -10, 밤의 서재 -8
   * o.attack      덕킹으로 내려가는 시간(초). 기본 0.35. 더 길게만 바꿀 수 있다
   * o.whenHidden  'pause'(기본. 화면을 벗어나면 멈추고 스스로 다시 틀지 않는다) | 'keep'(화면이 꺼져도 잇는다. usannote-audio-guard.js 가 있는 쪽에서는 문지기가 멈춘다)
   * o.context     이미 있는 AudioContext. 주지 않으면 첫 start() 에서 만든다
   * o.destination 나갈 곳. 기본은 context.destination
   */
  function Mixer(o) {
    o = o || {};
    this.o = o; this.mode = 'standard'; this.on = false; this.held = false;
    this.levels = {}; this.live = {}; this.voices = []; this.fns = []; this.says = false; this.ducked = false;
    this.vol = clamp(o.volume == null ? 1 : o.volume, 0, 1); this.sleepMin = 0; this.sleepEnd = 0; this.whenHidden = o.whenHidden === 'keep' ? 'keep' : 'pause';
    var me = this, D = root.document;
    if (D && D.addEventListener) {
      this._hide = function () { if (D.visibilityState === 'hidden' && me.whenHidden === 'pause') me.hold(); };
      this._bye = function () { me.hold(); };
      D.addEventListener('visibilitychange', this._hide); root.addEventListener('pagehide', this._bye);
    }
  }
  var P = Mixer.prototype;

  P._tell = function (type) { var s = this.state(); this.fns.forEach(function (f) { f(type, s); }); };
  P._cfg = function () { var c = Object.assign({}, MODE[this.mode]); if (this.o.duckDb != null) c.duckDb = +this.o.duckDb; if (this.o.attack) c.attack = Math.max(c.attack, +this.o.attack); c.duckDb = clamp(c.duckDb, -12, -8); return c; };

  P._build = function () {
    if (this.ctx) return;
    var AC = root.AudioContext || root.webkitAudioContext, c = this.ctx = this.o.context || (AC ? new AC({ latencyHint: 'playback' }) : null), me = this;
    if (!c) throw new Error('Web Audio 를 쓸 수 없는 브라우저입니다');
    this.stock = new Stock(c);
    var bus = this.bus = c.createGain(), d = c.createGain(), v = c.createGain(), s = c.createGain(), g = c.createGain(), m = this.meter = c.createAnalyser(), to = this.o.destination || c.destination;
    this.duck = new Ramp(d.gain, 1, true); this.sleepG = new Ramp(s.gain, 1, true); this.gate = new Ramp(g.gain, 0); this.volG = new Ramp(v.gain, this.vol * this.vol);
    /* 소리 문지기(usannote-audio-guard.js)는 현장음을 9 dB 낮춰 내보낸다. 그만큼 올려 보내 목표 음량을 지킨다. 문지기의 상한(-18 dBFS)은 그대로 걸린다 */
    var fix = c.createGain(); fix.gain.value = root.USAN_GUARD && !this.o.context && !this.o.destination ? 1 / 0.355 : 1;
    m.fftSize = 2048;
    [bus, d, v, s, g, fix].reduce(function (a, b) { a.connect(b); return b; }); g.connect(m); fix.connect(to);
    c.onstatechange = function () { if (c.state === 'interrupted' && me.on) me.hold(); else me._tell('context'); };
  };

  /** 누른 그 이벤트 안에서 부른다. 소리가 실제로 돌기 시작하면 true */
  P.start = function () {
    var me = this, c;
    this._build(); c = this.ctx; clearTimeout(this._off); this.on = true; this.held = false;
    /* iPhone 무음 스위치에서도 들리게 한다(지원하는 브라우저만) */
    try { if (root.navigator && root.navigator.audioSession) root.navigator.audioSession.type = 'playback'; } catch (e) {}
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
  P._rest = function () { clearInterval(this._iv); if (!this.ctx.startRendering) quiet(this.ctx.suspend()); };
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
    var me = this, calm = this.mode === 'night', fade = this._cfg().fade, sum = 0, want = {}, late = Object.keys(this.levels).filter(function (id) { return !me.stock.has(id); }), t;
    if (late.length) { prepare(late).then(function () { if (me.on && me.stock.has(late)) me._sync(); }); return; }      /* 굽는 동안에는 지금 나는 소리를 그대로 둔다 */
    /* 재료를 먼저 다 담고 나서 시각을 읽는다. 담는 동안 시각이 흐르면 램프가 앞서가 딱 소리가 난다 */
    Object.keys(this.levels).forEach(function (id) { (USES[id] || []).concat(RAW[id] || []).forEach(function (k) { me.stock.get(k); }); }); t = this.ctx.currentTime;
    Object.keys(this.levels).forEach(function (id) { sum += me.levels[id] * me.levels[id]; });
    Object.keys(this.levels).forEach(function (id) { want[id + (calm ? '*' : '')] = me.levels[id] / Math.max(1, Math.sqrt(sum)); });
    Object.keys(this.live).forEach(function (k) { if (!want[k]) { me._drop(me.live[k], fade, t); delete me.live[k]; } });
    Object.keys(want).forEach(function (k) { var v = me.live[k] || (me.live[k] = me._voice(k.replace('*', ''), calm)); v.r.to(want[k], fade, t); });
  };
  P._voice = function (id, calm) {
    var c = this.ctx, inp = c.createGain(), out = c.createGain(), k = new Kit(c, this.stock, inp, calm), last = inp;
    inp.gain.value = gain(TRIM[id][calm ? 1 : 0]);
    var cut = k.filt('highpass', 70); last.connect(cut); last = cut;                     /* 휴대폰 스피커로는 들리지 않고 여유만 잡아먹는 초저음을 뺀다 */
    if (calm) [0.54, 1.31].forEach(function (q) { var f = k.filt('lowpass', NIGHT_HZ, toDb(q)); last.connect(f); last = f; });
    last.connect(out); out.connect(this.bus); SCENES[id](k);
    return { r: new Ramp(out.gain, 0), src: k.src, out: out };
  };
  P._drop = function (v, sec, t) { v.r.to(0, sec, t); v.src.forEach(function (s) { s.stop(t + sec + 0.1); }); v.src[0].onended = function () { v.out.disconnect(); }; };

  /* ───── 모드 ───── */
  P._setMode = function (m) { if (this.mode === m) return; this.mode = m; if (this.ducked) this.duck.to(gain(this._cfg().duckDb), 2, this.ctx.currentTime); };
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
  P.attach = function (el, o) { this.detach(el); this.voices.push({ el: el, o: o || {}, cues: o && o.cues || null, last: -9, zero: 0, base: null }); return this; };
  P.cues = function (el, cues) { this.voices.forEach(function (v) { if (v.el === el) v.cues = cues || null; }); };
  P.detach = function (el) { this.voices = this.voices.filter(function (v) { if (v.el !== el) return true; unfade(v); if (v.node) v.node.disconnect(); return false; }); };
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
      on: this.on, running: !!c && c.state === 'running', held: this.held, context: c ? c.state : 'none', mode: this.mode, levels: Object.assign({}, this.levels), volume: this.vol,
      ducked: this.ducked, duckDb: this._cfg().duckDb, duckNowDb: c ? toDb(this.duck.at(t)) : 0, detect: this.voices.map(function (v) { return v.how || 'none'; }),
      sleepMinutes: this.sleepMin, sleepLeft: this.sleepEnd ? Math.max(0, this.sleepEnd - t) : this.sleepMin * 60, sleepNowDb: c ? toDb(this.sleepG.at(t)) : 0
    };
  };
  P.destroy = function () {
    var me = this; this.voices.slice().forEach(function (v) { me.detach(v.el); }); clearInterval(this._iv); clearTimeout(this._off); this.on = false; this.fns = [];
    if (this._hide) { root.document.removeEventListener('visibilitychange', this._hide); root.removeEventListener('pagehide', this._bye); }
    if (this.ctx) { this.ctx.onstatechange = null; this.bus.disconnect(); if (!this.o.context) quiet(this.ctx.close()); }
  };

  return { version: VERSION, create: function (o) { return new Mixer(o); }, prepare: prepare, SCENES: IDS, NAMES: NAMES, SLEEP: SLEEP, TARGET_LUFS: TARGET_LUFS, TRIM: TRIM, MODE: MODE };
});
