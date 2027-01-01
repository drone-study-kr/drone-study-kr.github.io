/* 우산노트 · USAN_WORLD 공통 카메라 모드 v1.0 (2027-01-02) — 설계는 docs/USAN_WORLD_SPEC.md 7장
   · 모드 6종: documentary · fpv · explore · literary-atlas · night-library · webxr. 그래픽 라이브러리에 기대지 않는 셈만 있다
   · 멀미 방지: fpv 와 webxr 는 서로 다른 카메라다. fpv 는 화면(screen)에서만 길을 따라 스스로 움직이고, webxr 는 머리에 쓴 기기(headset)에서 사람이 움직일 때만 움직인다.
     headset 에 fpv 를 열거나 webxr 에 길·기울임·화각을 주면 오류를 던진다. 한쪽을 다른 쪽으로 바꿔 쓰는 길을 만들지 않는다
   · 같은 시각이면 언제나 같은 구도다. 앞 장의 값을 쌓지 않으므로 되감거나 한 장씩 뽑아도 같다(사람이 만지는 explore · webxr 만 예외)
   · 프리셋(presets/<id>.json)은 여기 적힌 한도를 좁힐 수만 있고 넓힐 수 없다
   구도(pose) { x, y, z 바라보는 점 · D 거리 · p 내려다보는 각 · yaw 도는 각(라디안) · m 0 모형 ~ 1 지도 · roll 기울기(라디안) · lens 화각 배수 }
   쓰기  var c = USAN_CAMERA.make('fpv', { keys: […], limits: {…} });  c.at(초, { sub: {x, y, z}, fit: 거리 배수, calm: 동작 줄이기 }) → pose */
(function (root) {
'use strict';
var RAD = Math.PI / 180, TAU = Math.PI * 2;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
function mix(a, b, k) { return a + (b - a) * k; }
function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function near(a, ref) { return a - Math.round((a - ref) / TAU) * TAU; }

/* ═ 1. 모드 ═ device 가 다르면 서로 바꿔 쓸 수 없다. limits 는 [가장 작은 값, 가장 큰 값] 또는 위 한도 하나 */
var MODES = {
  'documentary':    { device: 'screen',  moves: 'auto',  limits: { zoom: [.45, 2.5] } },                                   /* 작품이 정한 자동 카메라 × 사용자 배율 */
  'fpv':            { device: 'screen',  moves: 'path',  limits: { turn: 16, roll: 3, lens: [1, 1.5], dive: .6 } },       /* turn 도/초 · roll 도 · dive 1초에 거리가 바뀌는 몫(자연로그) */
  'explore':        { device: 'screen',  moves: 'hand',  limits: { zoom: [.45, 2.5], pitch: [4, 80], turn: 120 } },
  'literary-atlas': { device: 'screen',  moves: 'path',  limits: { turn: 6, roll: 0, lens: [1, 1], pitch: [45, 80], dive: .3 } },   /* 책장을 넘기듯 지도 위 장소를 옮겨 다닌다 */
  'night-library':  { device: 'screen',  moves: 'loop',  limits: { speed: [.1, .6], light: [.25, .4], minutes: [15, 60], turn: 2, roll: 0, lens: [1, 1], flash: 0, burst: 0 } },   /* speed m/초 · light 화면 밝기 · flash 섬광 · burst 갑자기 커지는 소리 */
  'webxr':          { device: 'headset', moves: 'head',  limits: { roll: 0, step: [.5, 2], snap: [30, 45], stand: [1.2, 1.9], scripted: 0 } }      /* step 순간 이동 m · snap 한 번에 도는 각(도) · scripted 스스로 움직임 0 */
};
/* 프리셋이 준 한도를 본래 한도와 겹친다. 넓히려는 값은 본래 한도에서 잘린다 */
function limits(mode, more) {
  var L = MODES[mode].limits, o = {}, k; for (k in L) { var a = L[k], b = more && more[k]; o[k] = b == null ? a : Array.isArray(a) ? [cl(b[0], a[0], a[1]), cl(b[1], a[0], a[1])] : Math.min(a, b); } return o;
}

/* ═ 2. 길 ═ 값마다 넘치지 않는 3차 곡선(Fritsch–Carlson)으로 잇는다. 거리는 로그로 이어 멀고 가까움이 고르게 느껴진다 */
function curve(T, V) {
  var n = T.length, d = [], s = [], i; if (n < 2) return function () { return V[0]; };
  for (i = 0; i < n - 1; i++) d.push((V[i + 1] - V[i]) / (T[i + 1] - T[i]));
  for (i = 0; i < n; i++) { if (!i || i === n - 1) { s.push(0); continue; } if (d[i - 1] * d[i] <= 0) { s.push(0); continue; } var a = T[i] - T[i - 1], b = T[i + 1] - T[i]; s.push(3 * (a + b) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i])); }
  return function (t) { if (t <= T[0]) return V[0]; if (t >= T[n - 1]) return V[n - 1]; var k = 0; while (T[k + 1] < t) k++; var h = T[k + 1] - T[k], u = (t - T[k]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * V[k] + (u3 - 2 * u2 + u) * h * s[k] + (-2 * u3 + 3 * u2) * V[k + 1] + (u3 - u2) * h * s[k + 1]; };
}
/* keys: [{ t, x, y, z, D, p(도), yaw(도), m, sub 0~1 따라가는 몫(x·y·z 는 그때 벗어난 거리), lens, …작품이 더한 값 }] */
var BASE = { x: 0, y: 0, z: 0, D: 5, p: 0, yaw: 0, m: 0, sub: 0, lens: 1, fit: 0 };
function path(keys) {
  var T = keys.map(function (k) { return k.t; }), C = {}, names = {}, last = {};
  keys.forEach(function (k) { for (var n in k) if (n !== 't') names[n] = 1; }); for (var b in BASE) names[b] = 1;
  Object.keys(names).forEach(function (n) { if (n === 'x' || n === 'y' || n === 'z' || n === 'sub') return; var v = BASE[n] || 0; C[n] = curve(T, keys.map(function (k) { if (k[n] != null) v = k[n]; return n === 'D' ? Math.log(v) : v; })); });
  var P = keys.map(function (k) { ['x', 'y', 'z', 'sub'].forEach(function (n) { if (k[n] != null) last[n] = k[n]; }); return { x: last.x || 0, y: last.y || 0, z: last.z || 0, sub: last.sub || 0, D: k.D != null ? last.D = k.D : last.D || BASE.D }; });
  function raw(t, sub) {
    t = cl(t, T[0], T[T.length - 1]); var o = {}, n, i = 0; for (n in C) o[n] = C[n](t); while (i < T.length - 2 && T[i + 1] < t) i++;
    /* 바라보는 점은 거리와 같은 걸음으로 옮긴다: 멀 때 크게, 가까울 때 작게 */
    var a = P[i], c = P[i + 1] || a, D = Math.exp(o.D), g = Math.abs(a.D / c.D - 1) > .12 ? cl((D - a.D) / (c.D - a.D), 0, 1) : ss(T[i], T[i + 1] || T[i] + 1, t);
    function q(k, n) { return k[n] * 1 + (sub ? sub[n] * k.sub : 0); } o.x = mix(q(a, 'x'), q(c, 'x'), g); o.y = mix(q(a, 'y'), q(c, 'y'), g); o.z = mix(q(a, 'z'), q(c, 'z'), g); return o;
  }
  /* 앞뒤를 조금씩 섞어 꺾이는 곳을 없앤다. 양 끝은 제자리 */
  var W = [1, 4, 6, 4, 1];
  function at(t, subAt) { var h = Math.min(.9, (t - T[0]) / 2, (T[T.length - 1] - t) / 2), o = null, i, n; if (h <= 0) h = 0;
    for (i = 0; i < 5; i++) { var u = t + (i - 2) * h, r = raw(u, subAt && subAt(u)); if (!o) { o = {}; for (n in r) o[n] = 0; } for (n in r) o[n] += r[n] * W[i] / 16; } o.D = Math.exp(o.D); return o; }
  return { t0: T[0], t1: T[T.length - 1], at: at };
}
function blend(a, b, k) { /* 구도 둘 사이. 거리는 로그, 각은 짧은 쪽 */
  if (k <= 0) return a; if (k >= 1) return b; var o = {}, n, D = Math.exp(mix(Math.log(a.D), Math.log(b.D), k)), g = Math.abs(a.D / b.D - 1) > .05 ? cl((D - a.D) / (b.D - a.D), 0, 1) : k;
  for (n in b) o[n] = typeof b[n] === 'number' ? mix(a[n] == null ? (n === 'lens' ? 1 : 0) : a[n], b[n], k) : b[n]; for (n in a) if (o[n] == null) o[n] = typeof a[n] === 'number' ? a[n] * (1 - k) : a[n];
  o.D = D; ['x', 'y', 'z'].forEach(function (n) { o[n] = mix(a[n], b[n], g); }); o.yaw = mix(a.yaw, near(b.yaw, a.yaw), k); return o;
}
function eye(q) { return [q.x + Math.sin(q.yaw) * Math.cos(q.p) * q.D, q.y + Math.sin(q.p) * q.D, q.z + Math.cos(q.yaw) * Math.cos(q.p) * q.D]; }
function rad(q) { q.p *= RAD; q.yaw *= RAD; return q; }

/* ═ 3. 모드마다 카메라 하나 ═ */
var MAKE = {
  'documentary': function (s) { return { at: function (t, c) { return s.auto(t, c); } }; },
  'fpv': function (s, L) {
    var P = path(s.keys);
    return { t0: P.t0, t1: P.t1, at: function (t, c) { c = c || {}; var q = rad(P.at(t, c.subAt)); q.D *= mix(1, c.fit || 1, q.fit); q.lens = cl(q.lens, L.lens[0], L.lens[1]); q.roll = 0;
      if (c.calm) q.lens = 1; else float(q, t, L); return q; } };
  },
  /* 사람이 끌고 벌리는 카메라. 놓으면 0.25초 안에 멎는다(오래 미끄러지지 않는다) */
  'explore': function (s, L) {
    var q = Object.assign({ x: 0, y: 0, z: 0, D: 5, p: 20 * RAD, yaw: 0, m: 0 }, s.home), D0 = q.D, vy = 0, vp = 0;
    return { drag: function (dx, dy, dt) { vy = cl(-dx * .005 / (dt || .016), -L.turn * RAD, L.turn * RAD); vp = cl(dy * .004 / (dt || .016), -L.turn * RAD, L.turn * RAD); this.step(dt || .016, true); },
      zoom: function (k) { q.D = cl(q.D * k, D0 * L.zoom[0], D0 * L.zoom[1]); },
      step: function (dt, held) { q.yaw += vy * dt; q.p = cl(q.p + vp * dt, L.pitch[0] * RAD, L.pitch[1] * RAD); if (!held) { var f = Math.exp(-dt / .08); vy *= f; vp *= f; } },
      at: function () { return Object.assign({}, q); } };
  },
  /* 지도 위 장소를 차례로 짚는다. 위에서 내려다보고, 옮겨 갈 때는 먼저 물러났다가 다가간다 */
  'literary-atlas': function (s, L) {
    var k = [], go = s.travel || 9, stay = s.stay || 12, t = 0; s.stops.forEach(function (a, i) { var n = s.stops[i + 1], e = { x: a.x, y: a.y || 0, z: a.z, D: a.D, p: cl(a.p || 62, L.pitch[0], L.pitch[1]), yaw: 0, m: 1 }; k.push(Object.assign({ t: t }, e)); t += stay; k.push(Object.assign({ t: t }, e));
      if (n) { var far = Math.hypot(n.x - a.x, n.z - a.z), D = Math.max(a.D, n.D, far * 1.1), need = Math.max(Math.log(D / a.D), Math.log(D / n.D)) * 1.6 / L.dive, h = Math.max(go / 2, need); k.push({ t: t + h, x: (a.x + n.x) / 2, y: 0, z: (a.z + n.z) / 2, D: D, p: cl(70, L.pitch[0], L.pitch[1]), yaw: 0, m: 1 }); t += h * 2; } });
    var P = path(k); return { t0: P.t0, t1: P.t1, at: function (t, c) { var q = rad(P.at(t)); q.roll = 0; q.lens = 1; return q; } };
  },
  /* 닫힌 고리 하나를 아주 느리게 돈다. 빠르기는 늘 speed 안이고 멎거나 되돌아가지 않는다. unit = 화면 1단위가 몇 m 인지 */
  'night-library': function (s, L) {
    var lo = L.speed[0], hi = L.speed[1], mid = cl(s.speed || .3, lo + .05, hi - .05), amp = Math.min(mid - lo, hi - mid, .1) * .8, W = TAU / 97, N = 720, Q = [], C = [0], i;
    function ring(u) { var a = u * TAU; return { x: s.at.x, y: s.at.y, z: s.at.z, D: s.at.D * (1 + s.sway.D * Math.cos(a)), p: (s.at.p + s.sway.p * Math.cos(a + .6)) * RAD, yaw: (s.at.yaw + s.sway.yaw * Math.sin(a)) * RAD, m: 0, roll: 0, lens: 1 }; }
    for (i = 0; i <= N; i++) { Q.push(eye(ring(i / N))); if (i) C.push(C[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]) * s.unit); }
    return { length: C[N], speed: function (t) { return mid + amp * Math.sin(W * t); }, at: function (t) { var d = (mid * t + amp / W * (1 - Math.cos(W * t))) % C[N], a = 0, b = N; while (b - a > 1) { var k = a + b >> 1; if (C[k] <= d) a = k; else b = k; } return ring((a + (d - C[a]) / (C[b] - C[a])) / N); } };
  },
  /* 머리에 쓴 기기. 화면용 구도(pose)를 내지 않는다: 사람이 선 자리(rig)만 정하고, 어디를 보는지는 기기가 정한다.
     옮기기는 순간 이동(어두워졌다 밝아짐), 돌기는 snap 도씩 한 번에. 스스로 움직이기 · 가속 · 기울임 · 화각 바꾸기 없음 */
  'webxr': function (s, L) {
    ['keys', 'path', 'roll', 'lens', 'auto', 'loop'].forEach(function (k) { if (s[k] != null) throw new Error('USAN_CAMERA: webxr 에는 ' + k + ' 를 줄 수 없습니다(멀미 방지)'); });
    var r = Object.assign({ x: 0, y: 0, z: 0, yaw: 0 }, s.start), ang = cl(s.snap || L.snap[0], L.snap[0], L.snap[1]) * RAD;
    return { rig: function () { return Object.assign({ stand: cl(s.stand || 1.6, L.stand[0], L.stand[1]), fade: .18 }, r); }, snap: function (way) { r.yaw += way < 0 ? -ang : ang; },
      teleport: function (x, z, y) { var d = Math.hypot(x - r.x, z - r.z); if (d > L.step[1]) { x = r.x + (x - r.x) * L.step[1] / d; z = r.z + (z - r.z) * L.step[1] / d; } r.x = x; r.z = z; if (y != null) r.y = y; },
      at: function () { throw new Error('USAN_CAMERA: webxr 는 화면용 구도를 내지 않습니다. rig() 를 쓰세요'); } };
  }
};
/* 물에 뜬 듯한 느린 흔들림. 주기 14~23초, 기울기는 한도의 절반까지 */
function float(q, t, L) { q.yaw += .45 * RAD * Math.sin(t * TAU / 23); q.p += .30 * RAD * Math.sin(t * TAU / 17 + 1); q.roll = (q.roll || 0) + L.roll * .4 * RAD * Math.sin(t * TAU / 19 + 2) * (1 - (q.m || 0)); }

function make(mode, spec, o) {
  var M = MODES[mode]; o = o || {}; if (!M) throw new Error('USAN_CAMERA: 없는 모드 ' + mode);
  if ((o.device || M.device) !== M.device) throw new Error('USAN_CAMERA: ' + mode + ' 는 ' + M.device + ' 에서만 씁니다(멀미 방지)');
  spec = spec || {}; var L = limits(mode, spec.limits), c = MAKE[mode](spec, L); c.mode = mode; c.device = M.device; c.limits = L; return c;
}
/* 길이 한도를 지키는지 잰다: 가장 빠른 회전(도/초), 가장 큰 기울기(도), 거리가 바뀌는 몫(1/초), 눈이 움직이는 빠르기(거리의 몫/초) */
function measure(at, t0, t1, dt) {
  dt = dt || .1; var o = { turn: 0, roll: 0, dive: 0, glide: 0, at: {} }, a = null, t;
  function dir(q) { return [-Math.sin(q.yaw) * Math.cos(q.p), -Math.sin(q.p), -Math.cos(q.yaw) * Math.cos(q.p)]; } function top(k, v) { if (v > o[k]) { o[k] = v; o.at[k] = +t.toFixed(1); } }
  for (t = t0; t <= t1 + 1e-6; t += dt) { var b = at(t); if (a) { var u = dir(a), v = dir(b), e = eye(a), f = eye(b), c = cl(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1); top('turn', Math.acos(c) / RAD / dt); top('dive', Math.abs(Math.log(b.D / a.D)) / dt); top('glide', Math.hypot(f[0] - e[0], f[1] - e[1], f[2] - e[2]) / a.D / dt); } top('roll', Math.abs(b.roll || 0) / RAD); a = b; }
  return o;
}
/* 프리셋 읽기. 모르는 모드가 적혀 있거나 fpv 와 webxr 를 한 줄에 묶으면 오류 */
var got = {}, ME = typeof document !== 'undefined' && document.currentScript, HERE = ME && ME.src;
function check(p) {
  if (!p || !p.id || !p.cameras || !MODES[p.camera] || !p.cameras[p.camera]) throw new Error('USAN_CAMERA: 프리셋 모양이 다릅니다');
  for (var k in p.cameras) { if (!MODES[k]) throw new Error('USAN_CAMERA: 없는 모드 ' + k); if (p.cameras[k].device && p.cameras[k].device !== MODES[k].device) throw new Error('USAN_CAMERA: ' + k + ' 의 device 는 바꿀 수 없습니다'); } return p;
}
function preset(id) { return got[id] || (got[id] = fetch(new URL('presets/' + id + '.json', HERE).href + (HERE.match(/\?.*$/) || [''])[0]).then(function (r) { if (!r.ok) throw new Error('preset ' + id); return r.json(); }).then(check).catch(function (e) { delete got[id]; throw e; })); }

var API = { version: '1.0', modes: MODES, limits: limits, make: make, path: path, curve: curve, blend: blend, float: float, eye: eye, measure: measure, preset: preset, check: check, near: near, ss: ss, cl: cl, mix: mix, RAD: RAD };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.USAN_CAMERA = API;
})(typeof window !== 'undefined' ? window : globalThis);
