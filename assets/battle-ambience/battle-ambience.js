/*!
 * battle-ambience.js v1.0.0 · 우산노트 전투 현장음 (저역·원거리) 확장 모듈
 * 음원 파일 없이 브라우저 안에서 소리를 합성한다. 외부 요청 0, 의존성 0.
 * 기본값 OFF: enable()을 부르기 전에는 AudioContext도 만들지 않는다.
 *
 *   var amb = BattleAmbience.create();            // 또는 create({ context, destination })
 *   button.onclick = function(){ amb.enable('naval'); };
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BattleAmbience = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var VERSION = '1.0.0';
  var SR = 22050;                       // 합성 표본율. 1,200Hz 위는 쓰지 않으므로 충분하다
  var TAU = Math.PI * 2;
  var FILTER_MIN = 120, FILTER_MAX = 1200;
  var LAYER_DEFAULT = 70;               // 레이어 슬라이더 기준값(= 설계 음량)
  var DEFAULTS = { scene: 'siege', volume: 60, filterHz: 600, duckDb: -10, duckAttack: 0.18, duckHold: 0.35, duckRelease: 0.9, autoDuckSpeech: true };

  /* ───────── 작은 도구 ───────── */
  function clamp(v, a, b) { v = +v; return v !== v ? a : v < a ? a : v > b ? b : v; }
  function taper(pct) { return Math.pow(clamp(pct, 0, 100) / 100, 1.5); }
  function layerGain(pct) { return Math.pow(clamp(pct, 0, 100) / LAYER_DEFAULT, 1.5); }
  function dbToGain(db) { return Math.pow(10, db / 20); }
  function makeRng(seed) {
    var a = seed >>> 0;
    var r = function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = function (lo, hi) { return lo + (hi - lo) * r(); };
    r.gauss = function () { return (r() + r() + r() + r() - 2) * 1.0; };
    return r;
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

  /* ───────── 신호 처리 ───────── */
  function buf(sec) { return new Float32Array(Math.max(1, Math.round(sec * SR))); }
  function noise(n, rng) { var x = new Float32Array(n); for (var i = 0; i < n; i++) x[i] = rng() * 2 - 1; return x; }
  function biquad(x, type, hz, q) {
    var w = TAU * Math.min(hz, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b0, b1, b2;
    if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); } else { b0 = al; b1 = 0; b2 = -al; }
    b0 /= a0; b1 /= a0; b2 /= a0; var a1 = -2 * c / a0, a2 = (1 - al) / a0, z1 = 0, z2 = 0;
    for (var i = 0; i < x.length; i++) { var s = x[i], y = b0 * s + z1; z1 = b1 * s - a1 * y + z2; z2 = b2 * s - a2 * y; x[i] = y; }
    return x;
  }
  function lp(x, hz) { return biquad(biquad(x, 'lp', hz, 0.541), 'lp', hz, 1.307); }   // 24dB/oct
  function hp(x, hz) { return biquad(x, 'hp', hz, 0.707); }
  function addAt(dst, src, at, g) { var o = Math.round(at * SR), n = Math.min(src.length, dst.length - o); for (var i = Math.max(0, -o); i < n; i++) dst[o + i] += src[i] * g; }
  function addWrap(dst, src, at, g) { var o = Math.round(at * SR), N = dst.length; for (var i = 0; i < src.length; i++) dst[(o + i) % N] += src[i] * g; }
  function peak(chs) { var p = 0; chs.forEach(function (x) { for (var i = 0; i < x.length; i++) { var v = Math.abs(x[i]); if (v > p) p = v; } }); return p; }
  function rms(chs) { var s = 0, n = 0; chs.forEach(function (x) { n += x.length; for (var i = 0; i < x.length; i++) s += x[i] * x[i]; }); return Math.sqrt(s / n); }
  function scale(chs, g) { chs.forEach(function (x) { for (var i = 0; i < x.length; i++) x[i] *= g; }); return chs; }
  function finishEvent(chs) {                          // 직류 제거, 끝을 0으로, 최대값 1로
    chs.forEach(function (x) { hp(x, 26); var f = Math.min(x.length, Math.round(0.5 * SR)); for (var i = 0; i < f; i++) x[x.length - 1 - i] *= i / f; for (var j = 0; j < 64 && j < x.length; j++) x[j] *= j / 64; });
    return scale(chs, 1 / (peak(chs) || 1));
  }
  function finishBed(chs) { return scale(chs, 0.12 / (rms(chs) || 1)); }

  /** 어두운 잔향. 고역이 먼저 사라지는 먼 야외·선창의 울림 */
  function space(chs, sec, dec, hz, mix) {
    var delays = [[0.0437, 0.0571, 0.0683, 0.0797], [0.0461, 0.0547, 0.0709, 0.0823]], n = Math.round(sec * SR);
    return chs.map(function (x, ch) {
      var out = new Float32Array(n), wet = new Float32Array(n), k = Math.exp(-TAU * hz / SR), i;
      delays[ch % 2].forEach(function (d) {
        var L = Math.round(d * SR), line = new Float32Array(L), g = Math.pow(10, -3 * d / dec), z = 0, p = 0;
        for (i = 0; i < n; i++) { var y = line[p]; z = y * (1 - k) + z * k; line[p] = (i < x.length ? x[i] : 0) + z * g; wet[i] += y * 0.25; if (++p === L) p = 0; }
      });
      [0.0113, 0.0037].forEach(function (d) {
        var L = Math.round(d * SR), line = new Float32Array(L), p = 0;
        for (i = 0; i < n; i++) { var y = line[p], s = wet[i] + y * -0.6; line[p] = s; wet[i] = y + s * 0.6; if (++p === L) p = 0; }
      });
      lp(wet, hz);
      for (i = 0; i < n; i++) out[i] = (i < x.length ? x[i] * (1 - mix) : 0) + wet[i] * mix * 2.2;
      return out;
    });
  }

  /** 고리로 이어 붙여도 이음매가 없는 잡음 두 채널 */
  function loopNoise(sec, rng, shape) {
    var n = Math.round(sec * SR), f = Math.round(1.5 * SR);
    return [0, 1].map(function () {
      var x = shape(noise(n + f, rng)), y = x.slice(0, n);
      for (var i = 0; i < f; i++) { var a = i / f; y[i] = x[i] * Math.sqrt(a) + x[n + i] * Math.sqrt(1 - a); }
      return y;
    });
  }
  /** 고리 길이에 딱 맞는 느린 일렁임 (0~1) */
  function sway(n, rng, cycles) {
    var ph = cycles.map(function () { return rng() * TAU; }), e = new Float32Array(n);
    for (var i = 0; i < n; i++) { var s = 0; for (var k = 0; k < cycles.length; k++) s += Math.sin(TAU * cycles[k] * i / n + ph[k]); e[i] = 0.5 + 0.5 * s / cycles.length; }
    return e;
  }

  /* ───────── 소리 재료 ───────── */

  /** 먼 포성: 둥근 어택 + 떨어지는 저음 + 지형을 굴러 돌아오는 여러 번의 메아리 */
  function boom(rng, o) {
    var n = Math.round(o.sec * SR), dry = new Float32Array(n), i, t, ph = 0;
    var bodyN = lp(noise(n, rng), o.bodyHz), g = 1.8 / Math.sqrt(o.bodyHz / 200) * 3;
    for (i = 0; i < n; i++) {
      t = i / SR; ph += TAU * (o.f1 + (o.f0 - o.f1) * Math.exp(-t / 0.13)) / SR;
      var atk = 1 - Math.exp(-t / o.attack);
      var s = Math.sin(ph) * Math.exp(-t / o.dec) * 0.9 + bodyN[i] * g * Math.exp(-t / (o.dec * 1.15));
      dry[i] = Math.tanh(s * atk * o.drive) / Math.tanh(o.drive);
    }
    var hits = [], k, count = o.echoes, tt = 0.12;
    for (k = 0; k < count; k++) { hits.push({ t: tt, a: Math.exp(-tt / (o.tail * 0.42)) * rng.range(0.45, 1), d: rng.range(0.35, 0.95) * o.tail * 0.3 }); tt += rng.range(0.12, 0.62) * o.tail / 5; }
    var common = noise(n, rng);
    return finishEvent([0, 1].map(function () {
      var w = noise(n, rng), far, near, env = new Float32Array(n);
      for (i = 0; i < n; i++) w[i] = w[i] * 0.75 + common[i] * 0.65;
      far = lp(w.slice(), o.tailHz * 0.55); near = lp(w, o.tailHz);
      hits.forEach(function (h) {
        var s0 = Math.round((h.t + rng.range(0, 0.05)) * SR), kd = Math.exp(-1 / (h.d * SR)), ku = 1 - Math.exp(-1 / (0.07 * SR)), e = h.a, u = 0;
        for (i = s0; i < n; i++) { u += (1 - u) * ku; e *= kd; env[i] += u * e; if (e < 1e-4) break; }
      });
      var out = new Float32Array(n);
      for (i = 0; i < n; i++) { var b = Math.exp(-(i / SR) / (o.tail * 0.35)); out[i] = dry[i] * o.dry + (near[i] * b * 4.2 + far[i] * (1 - b) * 7) * env[i] * o.wet; }
      return out;
    }));
  }
  function siegeGun(rng) { return boom(rng, { sec: 8.5, f0: rng.range(82, 98), f1: rng.range(38, 46), dec: rng.range(0.5, 0.75), bodyHz: 260, attack: 0.022, drive: 1.7, tail: 6.2, tailHz: 230, echoes: 9, dry: 0.85, wet: 0.95 }); }
  function fieldShell(rng) { return boom(rng, { sec: 5.2, f0: rng.range(88, 118), f1: rng.range(42, 54), dec: rng.range(0.28, 0.5), bodyHz: 300, attack: 0.03, drive: 1.5, tail: 3.8, tailHz: 250, echoes: 6, dry: 0.7, wet: 1 }); }

  /** 폭격 연쇄: 일정한 간격으로 떨어진 폭탄이 하나의 긴 울림으로 뭉친다 */
  function bombRun(rng) {
    var L = buf(12), R = buf(12), n = 6 + Math.floor(rng() * 4), gap = rng.range(0.24, 0.42), t = 0.05, one = [fieldShell(rng), siegeGun(rng)], k;
    for (k = 0; k < n; k++) { var b = one[k % 2], g = (0.45 + 0.55 * Math.sin(Math.PI * (k + 1) / (n + 1))) * rng.range(0.8, 1.1), p = (k / n - 0.5) * 0.5; addAt(L, b[0], t, g * (1 - p)); addAt(R, b[1], t, g * (1 + p)); t += gap * rng.range(0.85, 1.15); }
    return finishEvent([lp(L, 260), lp(R, 260)]);
  }

  /** 함포 일제사격: 뱃전을 따라 포구가 차례로 열리고, 수면 위로 긴 잔향이 깔린다 */
  function broadside(rng) {
    var L = buf(13), R = buf(13), guns = 9 + Math.floor(rng() * 6), t = 0.04, k;
    var g1 = boom(rng, { sec: 7, f0: 96, f1: 44, dec: 0.42, bodyHz: 380, attack: 0.02, drive: 1.8, tail: 5.4, tailHz: 320, echoes: 8, dry: 0.95, wet: 0.8 });
    var g2 = boom(rng, { sec: 7, f0: 80, f1: 38, dec: 0.55, bodyHz: 320, attack: 0.028, drive: 1.8, tail: 6, tailHz: 280, echoes: 8, dry: 0.95, wet: 0.85 });
    for (k = 0; k < guns; k++) { var b = rng() < 0.5 ? g1 : g2, a = rng.range(0.4, 1) * (k < 2 ? 1 : 0.85), p = (k / guns - 0.5) * 0.7; addAt(L, b[0], t, a * (1 - p)); addAt(R, b[1], t, a * (1 + p)); t += rng.range(0.07, 0.34); }
    return finishEvent(space([lp(L, 420), lp(R, 420)], 14, 5.5, 260, 0.3));
  }

  /** 낮은 북: 멀리 있는 큰 가죽북 */
  function warDrum(rng) {
    var n = Math.round(1.3 * SR), x = new Float32Array(n), skin = lp(noise(n, rng), 320), p1 = 0, p2 = 0, f = rng.range(56, 62);
    for (var i = 0; i < n; i++) { var t = i / SR, fr = f * (1 + 0.42 * Math.exp(-t / 0.05)); p1 += TAU * fr / SR; p2 += TAU * fr * 1.59 / SR; x[i] = (1 - Math.exp(-t / 0.007)) * (Math.sin(p1) * Math.exp(-t / 0.42) + 0.5 * Math.sin(p2) * Math.exp(-t / 0.22) + 0.26 * Math.sin(p2 * 1.45) * Math.exp(-t / 0.15) + skin[i] * 3.2 * Math.exp(-t / 0.08)); }
    return finishEvent(space([x, x], 4, 2.6, 260, 0.42));
  }

  /** 발 한 번: 수십 명의 발이 조금씩 어긋나 땅에 닿는다 */
  function footfall(rng) {
    var L = buf(0.75), R = buf(0.75), grains = [], k, i;
    for (k = 0; k < 6; k++) { var m = Math.round(0.24 * SR), g = new Float32Array(m), nz = lp(noise(m, rng), rng.range(240, 420)), f = rng.range(62, 92), d = rng.range(0.04, 0.075); for (i = 0; i < m; i++) { var t = i / SR; g[i] = (1 - Math.exp(-t / 0.006)) * (Math.sin(TAU * f * t) * Math.exp(-t / d) * 0.8 + nz[i] * 3.4 * Math.exp(-t / (d * 0.9))); } grains.push(g); }
    for (k = 0; k < 44; k++) { var at = clamp(0.13 + rng.gauss() * 0.075, 0, 0.45), a = rng.range(0.3, 1), p = rng(); addAt(L, grains[k % 6], at, a * Math.sqrt(1 - p)); addAt(R, grains[k % 6], at, a * Math.sqrt(p)); }
    return finishEvent(space([L, R], 1.7, 1.0, 300, 0.3));
  }

  /** 말발굽: 여러 마리가 각자의 걸음으로 흙길을 지난다 (이음매 없는 고리) */
  function hoofLoop(rng) {
    var sec = 17, n = Math.round(sec * SR), L = new Float32Array(n), R = new Float32Array(n), h, i;
    for (h = 0; h < 7; h++) {
      var m = Math.round(0.2 * SR), g = new Float32Array(m), nz = lp(noise(m, rng), rng.range(340, 520)), f = rng.range(92, 138);
      for (i = 0; i < m; i++) { var t = i / SR; g[i] = (1 - Math.exp(-t / 0.004)) * (Math.sin(TAU * f * t * (1 - t * 0.8)) * Math.exp(-t / 0.042) + nz[i] * 3 * Math.exp(-t / 0.03)); }
      var steps = Math.round(sec / rng.range(0.98, 1.2)), per = sec / steps, off = rng() * per, p = rng.range(0.12, 0.88), a = rng.range(0.35, 1), beat = [0, 0.23, 0.5, 0.74], s, b;
      for (s = 0; s < steps; s++) for (b = 0; b < 4; b++) { var at = (off + (s + beat[b]) * per + rng.gauss() * 0.014 + sec) % sec, v = a * rng.range(0.6, 1) * (b % 2 ? 0.75 : 1); addWrap(L, g, at, v * Math.sqrt(1 - p)); addWrap(R, g, at, v * Math.sqrt(p)); }
    }
    var e = sway(n, rng, [2, 3, 5]); for (i = 0; i < n; i++) { var w = 0.2 + 1.1 * e[i]; L[i] *= w; R[i] *= w; }
    return finishBed([L, R]);
  }

  /** 삐걱임: 나무가 걸렸다 미끄러지기를 되풀이하며 선체의 울림을 두드린다 */
  function creak(rng, idx) {
    var sec = rng.range(1.5, 2.9), n = Math.round(sec * SR), ex = new Float32Array(n), i, t = 0.03, deep = idx % 3 === 2;
    var r0 = deep ? rng.range(9, 14) : rng.range(16, 26), r1 = deep ? rng.range(18, 26) : rng.range(34, 58), bend = rng.range(0.35, 0.65);
    while (t < sec - 0.05) {
      var u = t / sec, arc = u < bend ? u / bend : (1 - u) / (1 - bend), rate = r0 + (r1 - r0) * arc * arc, env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 1.3);
      var o = Math.round(t * SR), a = env * rng.range(0.45, 1), w = Math.round(rng.range(0.0011, 0.0022) * SR);
      for (i = 0; i < w && o + i < n; i++) ex[o + i] += a * Math.sin(Math.PI * i / w);
      t += (1 / rate) * rng.range(0.78, 1.22);
    }
    var f = rng.range(0.86, 1.16), modes = deep ? [[96, 9, 1], [158, 10, 0.9], [251, 9, 0.5], [390, 8, 0.22]] : [[148, 10, 0.8], [236, 12, 1], [371, 11, 0.62], [548, 9, 0.3]], y = new Float32Array(n);
    modes.forEach(function (m) { var b = biquad(ex.slice(), 'bp', m[0] * f, m[1]); for (i = 0; i < n; i++) y[i] += b[i] * m[2] * m[1] * 0.12; });
    lp(y, 700);
    return finishEvent(space([y, y], sec + 1.3, 1.1, 420, 0.34));
  }

  /** 뱃머리가 물을 가르는 소리: 앞이 내려앉을 때 부풀고, 거품이 뒤로 흘러 사라진다 */
  function bowWash(rng) {
    var sec = rng.range(5.6, 7), n = Math.round(sec * SR), pk = rng.range(0.24, 0.34) * sec;
    return finishEvent([0, 1].map(function () {
      var a = hp(lp(noise(n, rng), 620), 130), b = lp(noise(n, rng), 190), m = lp(noise(n, rng), 9), i, mg = 0.32 / (rms([m]) || 1), out = new Float32Array(n);
      for (i = 0; i < n; i++) { var t = i / SR, e = t < pk ? Math.pow(Math.sin(Math.PI / 2 * t / pk), 2) : Math.exp(-(t - pk) / (sec * 0.21)); out[i] = e * (a[i] * clamp(0.75 + m[i] * mg, 0.1, 1.7) * 1.5 + b[i] * 2.1 * e); }
      return out;
    }));
  }

  /** 뱃머리 충돌: 선체가 파도 등을 들이받는 둔한 충격과 뒤따르는 물 덩어리 */
  function hullHit(rng) {
    var n = Math.round(3.4 * SR), ph = 0, i, knock = new Float32Array(n), nz = lp(noise(n, rng), 300), f = rng.range(38, 45);
    for (i = 0; i < n; i++) { var t = i / SR; ph += TAU * (f + 28 * Math.exp(-t / 0.08)) / SR; knock[i] = Math.tanh(1.5 * (1 - Math.exp(-t / 0.014)) * (Math.sin(ph) * Math.exp(-t / 0.4) + nz[i] * 2.6 * Math.exp(-t / 0.22))); }
    var wood = biquad(knock.slice(), 'bp', rng.range(112, 134), 7), chs = [0, 1].map(function () {
      var w = hp(lp(noise(n, rng), 520), 90), out = new Float32Array(n);
      for (var j = 0; j < n; j++) { var t = j / SR; out[j] = knock[j] * 0.7 + wood[j] * 1.7 + w[j] * 1.1 * (1 - Math.exp(-t / 0.16)) * Math.exp(-t / 0.75); }
      return out;
    });
    return finishEvent(space(chs, 4.4, 1.6, 260, 0.26));
  }

  /** 떨어지는 포탄의 낮은 바람: 휘파람이 아니라 430Hz에서 130Hz로 가라앉는 공기 덩어리 + 먼 물기둥 */
  function shellWind(rng) {
    var sec = rng.range(2.5, 3.5), full = sec + 3.2, n = Math.round(full * SR), m = Math.round(sec * SR), x = noise(n, rng), y = new Float32Array(n), s1 = 0, s2 = 0, i;
    var hi = rng.range(380, 430), lo = rng.range(118, 145), fl = rng.range(7, 10);
    for (i = 0; i < m; i++) {
      var u = i / m, fc = hi * Math.pow(lo / hi, Math.pow(u, 1.25)), F = 2 * Math.sin(Math.PI * fc / SR);
      s2 += F * s1; var h = x[i] - s2 - 0.42 * s1; s1 += F * h;
      var env = Math.pow(u, 1.9) * (u > 0.9 ? Math.pow(Math.cos((u - 0.9) / 0.1 * Math.PI / 2), 2) : 1);
      y[i] = (s1 * 0.85 + s2 * 0.35) * env * (0.86 + 0.14 * Math.sin(TAU * fl * i / SR * (1 - u * 0.3)));
    }
    lp(y, 460);
    var g = 1 / (peak([y]) || 1), dir = rng() < 0.5 ? 1 : -1, L = new Float32Array(n), R = new Float32Array(n);
    for (i = 0; i < n; i++) { var p = 0.5 + dir * 0.32 * (Math.min(1, i / m) * 2 - 1); L[i] = y[i] * g * Math.sqrt(1 - p); R[i] = y[i] * g * Math.sqrt(p); }
    var hit = hullHit(rng); addAt(L, hit[0], sec * 0.97, 0.42); addAt(R, hit[1], sec * 0.97, 0.42);
    return finishEvent([L, R]);
  }

  /* 바닥에 깔리는 소리 */
  function windBed(rng) {
    var chs = loopNoise(29, rng, function (x) { return hp(lp(x, 300), 55); }), e = sway(chs[0].length, rng, [2, 3, 7]), low = loopNoise(29, rng, function (x) { return lp(x, 120); });
    chs.forEach(function (x, c) { var g = rms([x]) / rms([low[c]]); for (var i = 0; i < x.length; i++) x[i] = x[i] * (0.15 + 1.1 * e[i] * e[i]) + low[c][i] * g * (0.35 + 0.4 * e[i]); });
    return finishBed(chs);
  }
  function seaBed(rng) {
    var n = Math.round(31 * SR), e = sway(n, rng, [3, 4]), e2 = sway(n, rng, [5, 7]), chs = loopNoise(31, rng, function (x) { return hp(lp(x, 420), 60); }), low = loopNoise(31, rng, function (x) { return lp(x, 130); });
    chs.forEach(function (x, c) { var g = rms([x]) / rms([low[c]]), sw = c ? e2 : e; for (var i = 0; i < n; i++) { var s = 0.6 * e[i] + 0.4 * sw[i]; x[i] = x[i] * (0.12 + 1.25 * s * s) + low[c][i] * g * (0.3 + 0.7 * s); } });
    return finishBed(chs);
  }
  function groundBed(rng, hz) {
    var chs = loopNoise(27, rng, function (x) { return hp(lp(x, hz), 30); }), h = loopNoise(27, rng, function (x) { return hp(lp(x, hz * 2.2), hz); }), e = sway(chs[0].length, rng, [2, 5, 9]);
    chs.forEach(function (x, c) { var g = 0.45 * rms([x]) / rms([h[c]]); for (var i = 0; i < x.length; i++) x[i] = (x[i] + h[c][i] * g) * (0.4 + 0.9 * e[i]); });
    return finishBed(chs);
  }

  /* ───────── 장면 4종 ─────────
   * bed: 끊김 없이 도는 바닥 소리 · hit: 불규칙하게 울리는 소리(variants만큼 만들어 두고 매번 높이·크기·위치를 바꿈)
   * agenda: 언제 무엇을 울릴지. run(t, play, r)은 다음 시각을 돌려준다 */
  var SCENES = {
    siege: {
      name: '공성전 원거리 포격', desc: '성벽 너머 대포와 낮은 북, 벌판의 바람',
      layers: {
        cannon: { name: '먼 대포 울림', type: 'hit', variants: 4, trim: 0.62, make: siegeGun },
        drum: { name: '낮은 북', type: 'hit', variants: 3, trim: 0.36, make: warDrum },
        wind: { name: '먼 바람', type: 'bed', trim: 0.62, make: windBed }
      },
      agenda: [
        { first: 1.2, run: function (t, play, r) { play('cannon', t, { gain: r.range(0.55, 1), rate: r.range(0.82, 1.1), pan: r.range(-0.5, 0.5) }); if (r() < 0.35) play('cannon', t + r.range(0.7, 2.2), { gain: r.range(0.3, 0.6), rate: r.range(0.78, 1), pan: r.range(-0.6, 0.6) }); return t + r.range(6.5, 14); } },
        { first: 3.4, run: function (t, play, r) { var beat = r.range(1.02, 1.1), n = 4 + Math.floor(r() * 5), i; for (i = 0; i < n; i++) { play('drum', t + i * beat + r.gauss() * 0.02, { gain: (i % 4 === 0 ? 1 : 0.62) * r.range(0.85, 1), rate: r.range(0.97, 1.03), pan: -0.22 }); if (i % 4 === 3) play('drum', t + (i + 0.5) * beat, { gain: 0.42, rate: 1.02, pan: -0.22 }); } return t + n * beat + r.range(5, 13); } }
      ]
    },
    march: {
      name: '군단 행군과 말발굽', desc: '수천 명의 발이 땅을 울리며 지나간다',
      layers: {
        steps: { name: '군단 발소리', type: 'hit', variants: 7, trim: 0.62, make: footfall },
        hooves: { name: '말발굽', type: 'bed', trim: 0.34, make: hoofLoop },
        ground: { name: '땅 진동', type: 'bed', trim: 0.36, make: function (r) { return groundBed(r, 85); } }
      },
      agenda: [
        { first: 0.4, run: function (t, play, r, m) { m.i = (m.i || 0) + 1; var swell = 0.78 + 0.22 * Math.sin(m.i / 23 * TAU); play('steps', t + r.gauss() * 0.012, { gain: (m.i % 2 ? 1 : 0.8) * swell * r.range(0.88, 1), rate: r.range(0.92, 1.07) * (m.i % 2 ? 0.97 : 1.03), pan: (m.i % 2 ? -0.1 : 0.1) }); return t + 0.585; } }
      ]
    },
    naval: {
      name: '해전', desc: '목조 범선의 갑판 아래에서 듣는 바다와 함포',
      layers: {
        creak: { name: '나무 범선 삐걱임', type: 'hit', variants: 6, trim: 0.42, make: creak },
        bow: { name: '뱃머리 물 가르는 소리', type: 'hit', variants: 4, trim: 0.42, make: bowWash },
        broadside: { name: '먼 함포 일제사격', type: 'hit', variants: 3, trim: 0.66, make: broadside },
        shell: { name: '떨어지는 포탄의 바람', type: 'hit', variants: 4, trim: 0.42, make: shellWind },
        ram: { name: '뱃머리 충돌', type: 'hit', variants: 3, trim: 0.56, make: hullHit },
        waves: { name: '파도', type: 'bed', trim: 0.5, make: seaBed }
      },
      agenda: [
        /* 배가 한 번 끄덕이는 주기에 맞춰 물 가름 → 충돌 → 삐걱임이 이어진다 */
        { first: 0.3, run: function (t, play, r) {
          var per = r.range(6.4, 8.8), side = r.range(-0.25, 0.25);
          play('bow', t, { gain: r.range(0.65, 1), rate: r.range(0.88, 1.08), pan: side });
          if (r() < 0.42) play('ram', t + r.range(1.3, 1.9), { gain: r.range(0.5, 1), rate: r.range(0.85, 1.08), pan: side });
          play('creak', t + r.range(2.2, 3.4), { gain: r.range(0.5, 1), rate: r.range(0.84, 1.1), pan: r.range(-0.6, 0.6) });
          if (r() < 0.55) play('creak', t + r.range(4.6, 6), { gain: r.range(0.35, 0.75), rate: r.range(0.8, 1.05), pan: r.range(-0.6, 0.6) });
          return t + per;
        } },
        { first: 5, run: function (t, play, r) {
          play('broadside', t, { gain: r.range(0.7, 1), rate: r.range(0.88, 1.06), pan: r.range(-0.4, 0.4) });
          var n = 1 + Math.floor(r() * 3), at = t + r.range(2.6, 4), i;
          for (i = 0; i < n; i++) { play('shell', at, { gain: r.range(0.5, 1), rate: r.range(0.85, 1.05), pan: r.range(-0.3, 0.3) }); at += r.range(0.9, 2.6); }
          return t + r.range(17, 32);
        } }
      ]
    },
    modern: {
      name: '현대 포화와 폭격', desc: '지평선 너머에서 그치지 않는 포격의 울림',
      layers: {
        barrage: { name: '먼 포화', type: 'hit', variants: 6, trim: 0.5, make: fieldShell },
        bombs: { name: '폭격 연쇄', type: 'hit', variants: 3, trim: 0.62, make: bombRun },
        rumble: { name: '저역 럼블', type: 'bed', trim: 0.46, make: function (r) { return groundBed(r, 105); } }
      },
      agenda: [
        { first: 0.6, run: function (t, play, r, m) { play('barrage', t, { gain: r.range(0.18, 1) * r.range(0.6, 1), rate: r.range(0.74, 1.12), pan: r.range(-0.75, 0.75) }); m.left = m.left > 0 ? m.left - 1 : Math.floor(r.range(4, 13)); return t + (m.left ? r.range(0.22, 1.5) : r.range(2.5, 5.5)); } },
        { first: 7, run: function (t, play, r) { play('bombs', t, { gain: r.range(0.65, 1), rate: r.range(0.84, 1.04), pan: r.range(-0.35, 0.35) }); return t + r.range(18, 36); } }
      ]
    }
  };

  /* ───────── 재료 만들기 (레이어마다 화면에 숨 쉴 틈을 준다) ───────── */
  var MATERIAL = {};      // 장면 id → { 레이어 id: [[L,R], ...] }
  var pending = {};
  function breathe() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  function prepare(id) {
    if (MATERIAL[id]) return Promise.resolve(MATERIAL[id]);
    if (pending[id]) return pending[id];
    var layers = SCENES[id].layers, out = {}, jobs = [];
    Object.keys(layers).forEach(function (k) { out[k] = []; for (var i = 0; i < (layers[k].variants || 1); i++) jobs.push([k, i]); });
    return pending[id] = jobs.reduce(function (p, j) {
      return p.then(breathe).then(function () { out[j[0]][j[1]] = layers[j[0]].make(makeRng(hash(id + '/' + j[0] + '/' + j[1])), j[1]); });
    }, Promise.resolve()).then(function () { MATERIAL[id] = out; delete pending[id]; return out; }, function (e) { delete pending[id]; throw e; });
  }

  /* ───────── 예약 값 추적: 브라우저마다 다른 AudioParam.value 읽기에 기대지 않는다 ───────── */
  function Ramp(param, v) { this.p = param; this.a = this.b = v; this.t0 = this.t1 = 0; param.setValueAtTime(v, 0); }
  Ramp.prototype.at = function (t) { return t >= this.t1 ? this.b : t <= this.t0 ? this.a : this.a + (this.b - this.a) * (t - this.t0) / (this.t1 - this.t0); };
  Ramp.prototype.to = function (v, now, sec, delay) {
    var c = this.at(now), s = now + (delay || 0);
    this.p.cancelScheduledValues(now); this.p.setValueAtTime(c, now); if (delay) this.p.setValueAtTime(c, s);
    this.p.linearRampToValueAtTime(v, s + sec); this.a = c; this.b = v; this.t0 = s; this.t1 = s + sec;
  };

  /* ───────── 소리 길: 레이어 → 장면 → 저역 필터 → 리미터 → 볼륨 → 덕킹 → 출력 ───────── */
  function Graph(ctx, dest, st) {
    this.ctx = ctx; this.scenes = []; this.buffers = {};
    var f1 = this.f1 = ctx.createBiquadFilter(), f2 = this.f2 = ctx.createBiquadFilter(), sub = ctx.createBiquadFilter(), lim = ctx.createDynamicsCompressor(), trim = ctx.createGain(), vol = ctx.createGain(), duck = ctx.createGain();
    this.input = ctx.createGain();
    f1.type = f2.type = 'lowpass'; f1.Q.value = -5.33; f2.Q.value = 2.32; f1.frequency.value = f2.frequency.value = st.filterHz;     // 4차 버터워스
    sub.type = 'highpass'; sub.frequency.value = 30; sub.Q.value = -3;
    lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.3; trim.gain.value = 0.62;
    [this.input, sub, f1, f2, lim, trim, vol, duck].reduce(function (a, b) { a.connect(b); return b; }).connect(dest);
    this.out = duck; this.vol = new Ramp(vol.gain, taper(st.volume)); this.duck = new Ramp(duck.gain, st.ducked ? dbToGain(st.duckDb) : 1);
  }
  Graph.prototype.setFilter = function (hz) { var t = this.ctx.currentTime; this.f1.frequency.setTargetAtTime(hz, t, 0.06); this.f2.frequency.setTargetAtTime(hz, t, 0.06); };
  Graph.prototype.audio = function (id, material) {
    if (this.buffers[id]) return this.buffers[id];
    var ctx = this.ctx, out = {};
    Object.keys(material).forEach(function (k) { out[k] = material[k].map(function (chs) { var b = ctx.createBuffer(2, chs[0].length, SR); b.getChannelData(0).set(chs[0]); b.getChannelData(1).set(chs[1]); return b; }); });
    return this.buffers[id] = out;
  };
  Graph.prototype.start = function (id, material, levels, seed, fade) {
    var ctx = this.ctx, now = ctx.currentTime, def = SCENES[id], audio = this.audio(id, material), bus = ctx.createGain();
    var s = { id: id, fade: new Ramp(bus.gain, 0), bus: bus, gains: {}, live: [], rng: makeRng(seed), agenda: null, last: {} };
    bus.connect(this.input); s.fade.to(1, now, fade);
    Object.keys(def.layers).forEach(function (k) {
      var L = def.layers[k], g = ctx.createGain(), tr = ctx.createGain(); tr.gain.value = L.trim; tr.connect(g); g.connect(bus);
      s.gains[k] = { ramp: new Ramp(g.gain, layerGain(levels[k])), input: tr };
      if (L.type === 'bed') { var src = ctx.createBufferSource(); src.buffer = audio[k][0]; src.loop = true; src.connect(tr); src.start(now, s.rng() * src.buffer.duration * 0.9); s.live.push(src); }
    });
    s.agenda = def.agenda.map(function (a) { return { run: a.run, next: now + a.first, memo: {} }; });
    s.play = function (k, t, o) {
      var set = audio[k], i = Math.floor(s.rng() * set.length); if (i === s.last[k]) i = (i + 1) % set.length; s.last[k] = i;    // 같은 소리가 연달아 나지 않게
      var src = ctx.createBufferSource(), g = ctx.createGain(), node = g; src.buffer = set[i]; src.playbackRate.value = o.rate || 1; g.gain.value = o.gain;
      if (ctx.createStereoPanner) { node = ctx.createStereoPanner(); node.pan.value = o.pan || 0; g.connect(node); }
      src.connect(g); node.connect(s.gains[k].input); src.start(Math.max(ctx.currentTime, t));
      s.live.push(src); src.onended = function () { var j = s.live.indexOf(src); if (j >= 0) s.live.splice(j, 1); node.disconnect(); };
      if (s.onhit) s.onhit(k, t);
    };
    this.scenes.push(s); return s;
  };
  Graph.prototype.schedule = function (until) {
    var now = this.ctx.currentTime;
    this.scenes.forEach(function (s) { if (s.leaving) return; s.agenda.forEach(function (a) { if (a.next < now - 1) a.next = now + 0.2; while (a.next < until) a.next = a.run(a.next, s.play, s.rng, a.memo); }); });
  };
  Graph.prototype.leave = function (s, fade) {
    if (s.leaving) return; s.leaving = true; var g = this, now = this.ctx.currentTime; s.fade.to(0, now, fade);
    s.live.forEach(function (n) { try { n.stop(now + fade + 0.05); } catch (e) {} });
    s.timer = setTimeout(function () { s.bus.disconnect(); g.scenes = g.scenes.filter(function (x) { return x !== s; }); if (!g.scenes.some(function (x) { return x.id === s.id; })) delete g.buffers[s.id]; }, (fade + 0.3) * 1000);
  };

  /* ───────── 밖에서 쓰는 조작부 ───────── */
  function BattleAmbience(o) {
    o = o || {};
    this._o = o; this._on = false; this._token = 0; this._graph = null; this._ctx = null; this._speakers = {}; this._subs = []; this._offs = [];
    var st = this._st = { scene: SCENES[o.scene] ? o.scene : DEFAULTS.scene, volume: clamp(o.volume == null ? DEFAULTS.volume : o.volume, 0, 100), filterHz: clamp(o.filterHz == null ? DEFAULTS.filterHz : o.filterHz, FILTER_MIN, FILTER_MAX), duckDb: Math.min(0, o.duckDb == null ? DEFAULTS.duckDb : +o.duckDb), ducked: false, levels: {} };
    Object.keys(SCENES).forEach(function (id) { st.levels[id] = {}; Object.keys(SCENES[id].layers).forEach(function (k) { st.levels[id][k] = LAYER_DEFAULT; }); });
    this._autoSpeech = o.autoDuckSpeech == null ? DEFAULTS.autoDuckSpeech : !!o.autoDuckSpeech;
  }
  var P = BattleAmbience.prototype;
  P._emit = function () { var s = this.state(); this._subs.forEach(function (f) { try { f(s); } catch (e) { setTimeout(function () { throw e; }); } }); };
  P.onChange = function (fn) { var a = this._subs; a.push(fn); return function () { var i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }; };
  P.state = function () {
    var s = this._st, c = this._ctx;
    return { on: this._on, loading: !!this._loading, scene: s.scene, volume: s.volume, filterHz: s.filterHz, ducked: s.ducked, duckDb: s.duckDb, layers: Object.assign({}, s.levels[s.scene]), duckNowDb: this._graph ? 20 * Math.log10(this._graph.duck.at(c.currentTime)) : s.ducked ? s.duckDb : 0, context: c ? c.state : 'none' };
  };

  /** 켜기. 반드시 누르기·터치 처리 안에서 부른다(브라우저 자동 재생 규칙) */
  P.enable = function (scene) {
    var self = this, o = this._o, st = this._st;
    if (this._dead) return Promise.reject(new Error('dispose된 BattleAmbience입니다'));
    if (scene != null) { if (!SCENES[scene]) return Promise.reject(new Error('없는 장면: ' + scene)); st.scene = scene; }
    clearTimeout(this._sleep);
    if (!this._ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!o.context && !AC) return Promise.reject(new Error('이 브라우저는 Web Audio를 지원하지 않습니다'));
      this._ctx = o.context || new AC({ latencyHint: 'playback' }); this._own = !o.context;
    }
    this._resume();
    if (!this._graph) this._graph = new Graph(this._ctx, o.destination || this._ctx.destination, st);
    this._on = true; this._watch(); return this._swap(1.6);
  };
  P._resume = function () { var c = this._ctx; if (c && c.state !== 'running' && c.state !== 'closed') { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } };
  P._swap = function (fade) {
    var self = this, token = ++this._token, id = this._st.scene, g = this._graph;
    if (g.scenes.some(function (s) { return s.id === id && !s.leaving; })) { this._loading = false; g.scenes.forEach(function (s) { if (s.id !== id) g.leave(s, fade); }); this._emit(); return Promise.resolve(this.state()); }
    this._loading = !MATERIAL[id]; this._emit();
    return prepare(id).then(function (m) {
      if (token !== self._token || !self._on) return self.state();
      g.scenes.forEach(function (s) { g.leave(s, fade); });
      var s = g.start(id, m, self._st.levels[id], self._o.seed == null ? (Math.random() * 4294967296) >>> 0 : self._o.seed, fade);
      s.onhit = self._o.onHit || null; g.schedule(self._ctx.currentTime + 2.5); self._loading = false; self._emit(); return self.state();
    }).catch(function (e) { if (token === self._token) { self._loading = false; self.disable(); } throw e; });
  };
  /** 끄기. 서서히 줄인 뒤 오디오 장치까지 쉬게 한다 */
  P.disable = function () {
    var self = this, g = this._graph; this._token++; this._on = false; this._loading = false; this._unwatch();
    if (g) { g.scenes.forEach(function (s) { g.leave(s, 0.9); }); if (this._own) { clearTimeout(this._sleep); this._sleep = setTimeout(function () { if (!self._on && self._ctx.state === 'running') self._ctx.suspend().catch(function () {}); }, 1400); } }
    this._emit(); return this.state();
  };
  P.toggle = function () { return this._on ? Promise.resolve(this.disable()) : this.enable(); };
  P.setScene = function (id) { if (!SCENES[id]) throw new Error('없는 장면: ' + id); this._st.scene = id; if (this._on) return this._swap(2.4); this._emit(); return Promise.resolve(this.state()); };
  P.setVolume = function (pct) { this._st.volume = clamp(pct, 0, 100); if (this._graph) this._graph.vol.to(taper(this._st.volume), this._ctx.currentTime, 0.12); this._emit(); return this; };
  P.setFilter = function (hz) { this._st.filterHz = clamp(hz, FILTER_MIN, FILTER_MAX); if (this._graph) this._graph.setFilter(this._st.filterHz); this._emit(); return this; };
  /** 레이어 볼륨. setLayer('naval','creak',40) */
  P.setLayer = function (scene, layer, pct) {
    var L = this._st.levels[scene]; if (!L || L[layer] == null) throw new Error('없는 레이어: ' + scene + '/' + layer);
    var v = L[layer] = clamp(pct, 0, 100), t = this._ctx ? this._ctx.currentTime : 0;
    if (this._graph) this._graph.scenes.forEach(function (s) { if (s.id === scene) s.gains[layer].ramp.to(layerGain(v), t, 0.12); });
    this._emit(); return this;
  };

  /** 나레이션이 말하는 동안 낮추기. 여러 곳에서 불러도 모두 끝나야 돌아온다 */
  P.duck = function (key, active) {
    if (typeof key === 'boolean') { active = key; key = 'manual'; }
    if (active) this._speakers[key] = 1; else delete this._speakers[key];
    var on = Object.keys(this._speakers).length > 0, st = this._st; if (on === st.ducked) return this; st.ducked = on;
    if (this._graph) this._graph.duck.to(on ? dbToGain(st.duckDb) : 1, this._ctx.currentTime, on ? DEFAULTS.duckAttack : DEFAULTS.duckRelease, on ? 0 : DEFAULTS.duckHold);
    this._emit(); return this;
  };
  /** 녹음 나레이션(<audio>, <video>)을 이어 두면 재생하는 동안만 낮춘다. 돌려주는 함수를 부르면 해제 */
  P.attachNarration = function (el) {
    var self = this, key = 'media' + (P._n = (P._n || 0) + 1), ev = ['play', 'playing', 'pause', 'ended', 'waiting', 'volumechange', 'emptied', 'error'];
    function sync() { self.duck(key, !el.paused && !el.ended && !el.muted && el.volume > 0 && el.readyState > 2); }
    ev.forEach(function (n) { el.addEventListener(n, sync); }); sync();
    var off = function () { ev.forEach(function (n) { el.removeEventListener(n, sync); }); self.duck(key, false); }; this._offs.push(off); return off;
  };
  P._watch = function () {
    if (this._tick) return; var self = this, syn = root.speechSynthesis;
    this._tick = setInterval(function () { if (self._graph) self._graph.schedule(self._ctx.currentTime + 2.5); }, 500);
    if (this._autoSpeech && syn) { var look = function () { self.duck('speech', !!syn.speaking && !syn.paused); }; look(); this._speech = setInterval(look, 100); }
    this._wake = function () { if (self._on && !(root.document && root.document.hidden)) self._resume(); };
    if (root.document) { root.document.addEventListener('visibilitychange', this._wake); root.document.addEventListener('pointerdown', this._wake, true); }
  };
  P._unwatch = function () {
    clearInterval(this._tick); clearInterval(this._speech); this._tick = this._speech = 0; this.duck('speech', false);
    if (this._wake && root.document) { root.document.removeEventListener('visibilitychange', this._wake); root.document.removeEventListener('pointerdown', this._wake, true); } this._wake = null;
  };
  /** 화면 표시용 분석 노드. 켜기 전에는 null */
  P.createAnalyser = function () { if (!this._graph) return null; var a = this._ctx.createAnalyser(); this._graph.out.connect(a); return a; };
  P.now = function () { return this._ctx ? this._ctx.currentTime : 0; };
  P.dispose = function () {
    if (this._dead) return; this._offs.forEach(function (f) { f(); }); this.disable(); clearTimeout(this._sleep); this._dead = true; this._subs = [];
    if (this._graph) { this._graph.scenes.forEach(function (s) { clearTimeout(s.timer); s.live.forEach(function (n) { try { n.stop(); } catch (e) {} }); s.bus.disconnect(); }); this._graph.out.disconnect(); }
    if (this._ctx && this._own && this._ctx.state !== 'closed') this._ctx.close().catch(function () {});
  };

  /** 장면을 파일용으로 미리 굽기. AudioBuffer를 돌려준다 (검사와 영상 편집용)
   *  opts: volume, filterHz, layers{}, seed, duck[{at, on}], sampleRate */
  function render(id, sec, opts) {
    opts = opts || {}; if (!SCENES[id]) return Promise.reject(new Error('없는 장면: ' + id));
    return prepare(id).then(function (m) {
      var rate = opts.sampleRate || 44100, OC = root.OfflineAudioContext || root.webkitOfflineAudioContext, ctx = new OC(2, Math.round(sec * rate), rate), lv = {};
      Object.keys(SCENES[id].layers).forEach(function (k) { lv[k] = opts.layers && opts.layers[k] != null ? opts.layers[k] : LAYER_DEFAULT; });
      var g = new Graph(ctx, ctx.destination, { filterHz: clamp(opts.filterHz == null ? DEFAULTS.filterHz : opts.filterHz, FILTER_MIN, FILTER_MAX), volume: opts.volume == null ? DEFAULTS.volume : opts.volume, ducked: false, duckDb: DEFAULTS.duckDb });
      var s = g.start(id, m, lv, opts.seed == null ? 1 : opts.seed, 0.8); if (opts.onHit) s.onhit = opts.onHit; g.schedule(sec);
      (opts.duck || []).forEach(function (d) { g.duck.p.setValueAtTime(d.on ? 1 : dbToGain(DEFAULTS.duckDb), d.at); g.duck.p.linearRampToValueAtTime(d.on ? dbToGain(DEFAULTS.duckDb) : 1, d.at + (d.on ? DEFAULTS.duckAttack : DEFAULTS.duckRelease)); });
      return ctx.startRendering();
    });
  }

  var list = Object.keys(SCENES).map(function (id) { var s = SCENES[id]; return { id: id, name: s.name, desc: s.desc, layers: Object.keys(s.layers).map(function (k) { return { id: k, name: s.layers[k].name }; }) }; });
  return { version: VERSION, scenes: list, filterRange: [FILTER_MIN, FILTER_MAX], layerDefault: LAYER_DEFAULT, defaults: Object.assign({}, DEFAULTS), create: function (o) { return new BattleAmbience(o); }, render: render };
});
