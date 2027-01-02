/* 우산노트 · USAN FPV ENGINE v1.0 (2027-01-02) — 사람이 조종하는 1인칭 시점 공통 모듈. 쓰는 법과 이벤트 표는 README.md
   · 모드 6종: WALK · FLIGHT · RIDE · VOYAGE · SPACE · CINEMATIC. 그래픽 라이브러리에 기대지 않는 셈만 있고, 구도(pose) { p 자리, q 사원수, fov, … } 를 돌려준다
   · 이미 있는 것은 다시 만들지 않고 부른다
       걸음과 말발굽의 박자  assets/usan-world/motion.js (USAN_MOTION)     배의 너울  assets/usan-world/steady.js (USAN_STEADY)
       자동 경로의 한도      assets/usan-world/camera.js (USAN_CAMERA 의 fpv)   three.js  assets/usan-world/core.js 의 한 벌
   · VR 은 여기에 없다. 머리에 쓰는 기기는 USAN_CAMERA 의 webxr 만 쓴다(멀미 방지). headset 으로 만들면 오류를 던진다
   · 소리를 내지 않는다. 언제 무엇이 일어났는지만 알린다(HOOKS)
   · 시간이 둘이다. time.world 는 세계의 빠르기(파도, 연출), time.move 는 내 움직임의 빠르기. 서로 영향을 주지 않는다
   쓰기  var E = USAN_FPV.create({ world: 세계 또는 function (모드) → 세계, input: USAN_FPV.input(캔버스) });
         E.mode('FLIGHT');  매 장: var P = E.update(흐른 초);  USAN_FPV.three(카메라, P, 가로세로 비) */
(function (root) {
'use strict';
var node = typeof module !== 'undefined' && module.exports, PARTS = root.USAN_FPV_PARTS || {};
var CAM = node ? require('../usan-world/camera.js') : root.USAN_CAMERA, MOTION = node ? require('../usan-world/motion.js') : root.USAN_MOTION, STEADY = node ? require('../usan-world/steady.js') : root.USAN_STEADY;
var FIELD = node ? require('./field.js') : PARTS.field, PATH = node ? require('./path.js') : PARTS.path, EARTH = node ? require('./earth.js') : PARTS.earth;
if (!CAM || !MOTION || !STEADY || !FIELD || !PATH || !EARTH) throw new Error('USAN_FPV: camera.js · motion.js · steady.js · field.js · path.js · earth.js 를 먼저 불러야 합니다');
var RAD = Math.PI / 180, TAU = Math.PI * 2, cl = CAM.cl, mix = CAM.mix, ss = CAM.ss;

/* ═ 1. 정해 둔 값 ═ */
var MODES = ['WALK', 'FLIGHT', 'RIDE', 'VOYAGE', 'SPACE', 'CINEMATIC'];
/* settle 은 목표 속도의 95%에 닿는 초(0.3~0.8). look 은 시선이 따라오는 초(63%) */
var SPEC = {
  roll: 12, pitch: 85, fov: 75,
  WALK: { eye: 1.65, walk: 1.4, run: 4, settle: .3, look: .045, step: .35, radius: .3, slope: 48, wade: .6, jump: 2.9 },
  FLIGHT: { agl: 2, min: 2, max: 40, radius: .8, styles: {
    cinema: { cruise: 8, max: 15, settle: .8, look: .20, turn: 45, bank: 5 }, standard: { cruise: 16, max: 28, settle: .55, look: .10, turn: 85, bank: 8 }, sport: { cruise: 30, max: 40, settle: .3, look: .05, turn: 130, bank: 12 } } },
  RIDE: { look: .07, turn: 62, slope: 34, mounts: {
    horse: { eye: 2.45, pace: 3.6, boost: 10, settle: .8, wade: .9, body: [[0, 1.25, -1.05, .5], [0, 1.25, 0, .5], [0, 1.25, .85, .5], [0, 2.2, 0, .45]] },
    camel: { eye: 2.95, pace: 1.6, boost: 4.6, settle: .8, wade: .9, body: [[0, 1.35, -1.25, .55], [0, 1.35, 0, .55], [0, 1.35, .95, .55], [0, 2.65, 0, .5]] },
    chariot: { eye: 2.2, pace: 4, boost: 9, settle: .8, wade: .45, body: [[-.55, 1.2, -3.9, .5], [.55, 1.2, -3.9, .5], [-.55, 1.2, -2.6, .5], [.55, 1.2, -2.6, .5], [-.45, 1.05, 0, .7], [.45, 1.05, 0, .7], [0, 1.95, 0, .45]] } } },
  VOYAGE: { look: .10, crafts: {
    ship: { max: 6.5, settle: .8, turn: 9, draft: 2, stations: { bow: [.55, 4.45, -10.2], helm: [-1.5, 5.7, 5.2] }, body: [[0, 1.5, -13, 1.8], [0, 1.5, -9, 2.7], [0, 1.5, -3.5, 3.2], [0, 1.5, 2, 3.2], [0, 1.8, 7, 3.1], [0, 2.4, 11, 2.6], [.55, 6.1, -10.2, .6], [-1.5, 7.35, 5.2, .6]], keel: [[0, -15], [0, 13], [3, 0], [-3, 0], [0, 0], [2.6, -8], [-2.6, -8], [2.6, 8], [-2.6, 8]] },
    submarine: { max: 8, settle: .8, turn: 20, floor: 1.2, eye: [0, 1.5, -4.2], body: [[0, 0, -5, 1.9], [0, 0, 0, 2.1], [0, 0, 5, 1.9], [0, 1.5, -4.2, .8]] } } },
  SPACE: { max: 12, boost: 24, settle: .8, look: .16, turn: 50, radius: .8 },
  CINEMATIC: { seconds: [15, 30, 60] } };
/* 멀미 방지: 하나씩 끄고 켠다. 값은 처음 상태이고, 동작 줄이기이면 CALM 으로 시작한다 */
var COMFORT = { bob: true, bank: true, sway: true, fov: true, vignette: true, level: true, brake: false }, CALM = { bob: false, bank: false, sway: false, fov: false, vignette: true, level: true, brake: true };
/* 오디오가 듣는 이름 7개와 화면이 듣는 이름. 다른 모듈의 표기 차이는 ALIAS 에서 맞춘다 */
var HOOKS = ['onFootstep', 'onHoofstep', 'onVehicleLoop', 'onSailCreak', 'onSceneChange', 'onPinClick', 'onEnvironmentChange'], SIGNALS = ['onModeChange', 'onFpvToggle', 'onYearChange', 'onLoop', 'onInputChange'], ALIAS = { onHoofStep: 'onHoofstep' };

/* ═ 2. 이벤트 ═ 듣는 쪽에서 난 오류가 엔진을 멈추지 않는다 */
function hub() {
  var on = {}, log = null;
  function name(n) { n = ALIAS[n] || n; if (n !== '*' && HOOKS.indexOf(n) < 0 && SIGNALS.indexOf(n) < 0) throw new Error('USAN_FPV: 없는 이벤트 ' + n + ' (있는 이름: ' + HOOKS.concat(SIGNALS).join(', ') + ')'); return n; }
  return { on: function (n, f) { n = name(n); (on[n] = on[n] || []).push(f); return function () { var i = on[n].indexOf(f); if (i >= 0) on[n].splice(i, 1); }; },
    emit: function (n, e) { e.name = n; if (log) { log.push(JSON.parse(JSON.stringify(e))); return; } (on[n] || []).concat(on['*'] || []).forEach(function (f) { try { f(e); } catch (x) { console.error(x); } }); },
    /* 촬영하는 동안에는 울리지 않고 적어만 둔다 → 나중에 소리를 입힐 때 쓰는 목록 */
    hush: function (v) { var was = log; log = v ? [] : null; return was; },
    /* 다른 모듈에 잇는다: 대상에 같은 이름의 함수가 있으면 부르고, 없으면 대상의 emit(이름, 내용)을 부른다. names 로 이름을 바꿔 넘길 수 있다 */
    connect: function (to, names) { names = names || {}; return HOOKS.map(function (n) { return this.on(n, function (e) { var m = names[n] || n; if (typeof to[m] === 'function') to[m](e); else if (typeof to.emit === 'function') to.emit(m, e); }); }, this).reduce(function (a, f) { return function () { a(); f(); }; }); } };
}

/* ═ 3. 시대와 연도 ═ 재생이 다다르지 않은 해로는 갈 수 없고, 그 뒤의 것은 보여 주지 않는다 */
function history_(emit, o) {
  var c = Object.assign({ work: null, scene: null, era: null, year: null, reached: null }, o); if (c.reached == null) c.reached = c.year;
  function yearOf(it) { var y = it.year != null ? it.year : it.startYear != null ? it.startYear : it.hist_year; return typeof y === 'number' ? y : null; }
  return { get: function () { return { work: c.work, scene: c.scene, era: c.era, year: c.year, reached: c.reached }; },
    /* 재생이 여기까지 왔다 */ reach: function (y, era) { if (c.reached == null || y > c.reached) c.reached = y; this.year(y, era); },
    /* 연도 막대로 옮긴다. 다다른 해까지만 */ year: function (y, era) { if (y == null) return c.year; if (!Number.isInteger(y) || y === 0) throw new Error('USAN_FPV: 연도는 0 이 아닌 정수입니다(기원전은 음수)'); if (c.reached != null && y > c.reached) y = c.reached; var was = c.year; c.year = y; if (era !== undefined) c.era = era; if (was !== y) emit('onYearChange', { from: was, to: y }); return y; },
    scene: function (work, scene) { c.work = work; c.scene = scene; },
    /* 연도가 적히지 않은 것은 숨긴다. 늘 보여도 되는 것에만 always 를 적는다 */ shows: function (it) { if (it.always || c.year == null) return true; var y = yearOf(it); return y != null && y <= c.year; },
    label: function (y) { y = y == null ? c.year : y; return y == null ? '' : (y < 0 ? 'BC ' : 'AD ') + Math.abs(y); } };
}

/* ═ 4. 거리에 따른 세밀함(LOD) ═ 화면에서 몇 화소로 보이는지로 정한다. 경계에서 깜빡이지 않게 15% 넉넉하게 본다 */
function lod() {
  var A = [], at = 0;
  return { bias: 1, count: 0, get size() { return A.length; },
    /* { x, y, z, r, px:[120, 30, 6], set(단계) } 단계 0 이 가장 세밀, px.length 이면 그리지 않는다 */ add: function (o) { o._lod = -1; A.push(o); return o; }, clear: function () { A.length = 0; at = 0; }, reset: function () { A.forEach(function (o) { o._lod = -1; }); at = 0; },
    update: function (pose, vh, vfov, all) { var k = vh / 2 / Math.tan(vfov * RAD / 2) * this.bias, n = all ? A.length : Math.min(A.length, Math.max(64, Math.ceil(A.length / 8))), p = pose.p; this.count = 0;
      for (var i = 0; i < n; i++) { at = (at + 1) % A.length; var o = A[at], d = Math.max(.1, Math.hypot(o.x - p[0], o.y - p[1], o.z - p[2]) - o.r), s = 2 * o.r * k / d, l = 0; while (l < o.px.length && s < o.px[l] * (l >= o._lod ? .85 : 1.15)) l++; if (l !== o._lod) { o._lod = l; o.set(l); this.count++; } } } };
}
/* 한 장의 시간(ms)을 보고 화질을 한 단계씩 낮추거나 올린다 → 0(가장 좋음)~3. target 은 모바일 33.3, PC 16.7 */
function pacer(target) { var e = target, over = 0, under = 0, hold = 0; return { level: 0, get ms() { return e; }, tick: function (ms) { if (ms > 250) return this.level; e += (ms - e) * .08; if (hold > 0) { hold--; return this.level; } over = e > target * 1.22 ? over + 1 : 0; under = e < target * .62 ? under + 1 : 0; if (over > 40 && this.level < 3) { this.level++; over = 0; hold = 60; } else if (under > 400 && this.level > 0) { this.level--; under = 0; hold = 120; } return this.level; } }; }

/* ═ 5. 셈 도구 ═ 아래 두 식은 장수(fps)가 달라도 같은 자리에 닿는다 */
function tau(settle) { return settle / 3; }
function ease(v, to, T, dt) { return to + (v - to) * Math.exp(-dt / T); }
function glide(v, to, T, dt) { return to * dt + (v - to) * T * (1 - Math.exp(-dt / T)); }   /* 그동안 나아간 거리 */
/* flat: 밀려날 때 가로로만 비킨다(걷기, 탈것, 배). land:false 이면 땅은 높이와 비탈로 따로 셈한다 */
function body(list, flat) { return list.map(function (b) { return { x: b[0], y: b[1], z: b[2], r: b[3], flat: !!flat, land: !flat }; }); }
var BODY = { walk: [.65, 1.15, 1.55].map(function (y) { return { x: 0, y: y, z: 0, r: SPEC.WALK.radius, flat: true }; }), air: [.65, 1.15, 1.55].map(function (y) { return { x: 0, y: y, z: 0, r: SPEC.WALK.radius }; }), fly: body([[0, 0, 0, SPEC.FLIGHT.radius]]), space: body([[0, 0, 0, SPEC.SPACE.radius]]) };
Object.keys(SPEC.RIDE.mounts).forEach(function (k) { BODY[k] = body(SPEC.RIDE.mounts[k].body, true); }); Object.keys(SPEC.VOYAGE.crafts).forEach(function (k) { BODY[k] = body(SPEC.VOYAGE.crafts[k].body, k === 'ship'); });
/* 걸음 → 박자. 자세를 그리는 쪽(USAN_MOTION)과 같은 위상이라 발이 닿는 순간과 소리가 맞는다 */
var GAIT = {}; function gait(n) { return GAIT[n] || (GAIT[n] = MOTION.make(n)); }
/* 화각: 화면의 긴 변을 기준으로 잰다. 넓은 화면에서도 가로 시야가 115도(S38)를 넘지 않는다 → three.js 가 쓰는 세로 화각 */
function vfov(f, aspect) { return aspect > 1 ? 2 * Math.atan(Math.tan(f * RAD / 2) / aspect) / RAD : f; }

/* ═ 6. 엔진 ═ */
function create(o) {
  o = o || {}; if (o.device && o.device !== 'screen') throw new Error('USAN_FPV: ' + o.device + ' 에서는 쓸 수 없습니다. 머리에 쓰는 기기는 USAN_CAMERA 의 webxr 를 씁니다(멀미 방지)');
  var H = hub(), worldOf = typeof o.world === 'function' ? o.world : function () { return o.world; }, fields = new Map(), calm = !!o.calm, feel = Object.assign({}, calm ? CALM : COMFORT, o.comfort), ctx = history_(emit, o.context), L = lod(), pins = [], input = o.input || null, rec = null, replay = null, script = null;
  var F = null, mode = null, on = false, wt = 0, mt = 0, last = {}, opt = { style: 'standard', mount: 'horse', craft: 'ship', station: 'bow', follow: true, seconds: 30, scene: 0, agl: 12, cruise: {} }, time = { world: 1, move: 1 };
  var S = { p: [0, 0, 0], v: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, yawT: 0, pitchT: 0, rollT: 0, q: [0, 0, 0, 1], head: 0, turn: 0, speed: 0, phase: 0, beat: 0, air: false, vy: 0, lift: 0, sail: 0, anchor: false, heave: 0, tilt: 0, tiltV: 0, cine: 0, pause: false, fov: 75, vig: 0, veil: 0, look: 0, rate: 0 };
  var P = { p: [0, 1.65, 0], q: [0, 0, 0, 1], yaw: 0, pitch: 0, roll: 0, fov: 75, near: .08, veil: 0, vignette: 0, mode: null, env: null }, env = null, vehicle = null, loopAt = -1, creakAt = -9, tack = 0, cines = new Map(), stat = { frames: 0, hits: 0, stuck: 0, inside: 0, nearest: Infinity, agl: Infinity };
  var ZERO = { x: 0, y: 0, lift: 0, lookX: 0, lookY: 0, dx: 0, dy: 0, roll: 0, boost: false, act: false, actDown: false, source: 'none' }, TMP = [0, 0, 0], E3 = [0, 0, 0], QT = [0, 0, 0, 1];

  function emit(n, e) { e = e || {}; e.t = +wt.toFixed(4); e.mode = mode; var c = ctx.get(); e.scene = c.scene; e.year = c.year; if (e.at) { var d = [e.at[0] - P.p[0], e.at[1] - P.p[1], e.at[2] - P.p[2]], l = Math.hypot(d[0], d[1], d[2]), a = P.yaw; e.distance = l; e.pan = l > .01 ? (d[0] * Math.cos(a) - d[2] * Math.sin(a)) / l : 0; e.delay = F && F.world.env === 'space' ? 0 : l / 340; } H.emit(n, e); }
  function field(w) { var f = fields.get(w); if (!f) fields.set(w, f = FIELD.make(w)); return f; }
  function surface(x, z, y) { var w = F.world; if (F.water(x, z, wt) > y + .03) return 'water'; return w.surface ? w.surface(x, z, y) : 'ground'; }
  function high(x, z) { return Math.max(F.height(x, z), F.water(x, z, wt)); }

  /* ── 모드 바꾸기 ── 그 모드로 있던 마지막 자리로 돌아간다. 걷기·비행·탈것은 지금 선 자리에서 이어진다 */
  var LAND = { WALK: 1, FLIGHT: 1, RIDE: 1 };
  function key() { return mode === 'RIDE' ? mode + opt.mount : mode === 'VOYAGE' ? mode + opt.craft : mode; }
  function spawn(m) { var w = F.world.spawn || {}, k = m === 'VOYAGE' ? w[opt.craft] : m === 'RIDE' ? w[opt.mount] || w.RIDE : w[m]; return k || w.WALK || { p: [0, 0, 0], yaw: 0 }; }
  function setMode(m, more) {
    if (MODES.indexOf(m) < 0) throw new Error('USAN_FPV: 없는 모드 ' + m + (/^(VR|XR|WEBXR)$/i.test(m) ? ' (VR 은 USAN_CAMERA 의 webxr)' : ''));
    var was = mode, whole = F && F.world, here = S.p.slice(), yaw = P.yaw, pitch = P.pitch, k; if (mode) last[key()] = { p: S.p.slice(), yaw: mode === 'RIDE' || mode === 'VOYAGE' ? S.head : S.yaw, world: whole };
    if (more) for (k in more) opt[k] = more[k]; if (!SPEC.FLIGHT.styles[opt.style] || !SPEC.RIDE.mounts[opt.mount] || !SPEC.VOYAGE.crafts[opt.craft] || !SPEC.VOYAGE.crafts.ship.stations[opt.station]) throw new Error('USAN_FPV: 없는 종류입니다');
    var w = worldOf(m); if (!w) throw new Error('USAN_FPV: ' + m + ' 에서 쓸 세계가 없습니다'); F = field(w); stop(); mode = m; replay = null; if (w.scene !== undefined) ctx.scene(ctx.get().work, w.scene);
    var from = spawn(m), same = whole === w && LAND[was] && LAND[m] && !(more && more.reset) && !more_(more, 'at'), keep = last[key()]; if (more && more.at) from = { p: more.at, yaw: more.yaw || 0 }; else if (same && standing(m, here)) from = { p: here, yaw: yaw }; else if (keep && keep.world === w && !(more && more.reset)) from = keep;
    S.v[0] = S.v[1] = S.v[2] = 0; S.speed = S.turn = S.vy = S.lift = S.rate = 0; S.roll = S.rollT = 0; S.air = false; S.pause = false; S.sail = m === 'VOYAGE' && opt.craft === 'ship' ? .55 : 0; S.anchor = false; S.phase = 0; S.cine = 0; S.head = from.yaw || 0;
    S.yaw = S.yawT = m === 'RIDE' || m === 'VOYAGE' ? 0 : from.yaw || 0; S.pitch = S.pitchT = same && m !== 'RIDE' ? pitch : m === 'FLIGHT' ? -.12 : 0; place(from.p, same); S.veil = was && !(same && was !== m && calm === false && m === 'FLIGHT') ? 1 : 0; snap(); vehicle = null; loopAt = -1;
    firstEye(); compose(0); senses(); if (whole && whole !== w) emit('onSceneChange', { from: whole.scene || null, to: w.scene || null, reason: 'mode' }); emit('onModeChange', { from: was, to: m, style: m === 'FLIGHT' ? opt.style : m === 'RIDE' ? opt.mount : m === 'VOYAGE' ? opt.craft : null }); return P;
  }
  function more_(m, k) { return !!(m && m[k]); }
  function standing(m, p) { if (m === 'FLIGHT') return true; var h = F.height(p[0], p[2]), w = F.water(p[0], p[2], wt); return w - h < .3 && slope(p[0], p[2]) < 30; }
  function slope(x, z) { var e = .5, a = (F.height(x + e, z) - F.height(x - e, z)) / (2 * e), b = (F.height(x, z + e) - F.height(x, z - e)) / (2 * e); return Math.atan(Math.hypot(a, b)) / RAD; }
  function place(p, same) {
    var q = p.slice(), B, r;
    if (mode === 'WALK') { q[1] = F.floor(q[0], q[2], p[1] == null ? 1e4 : p[1] + .01, .01); if (!(q[1] > -1e5)) q[1] = F.height(q[0], q[2]); B = BODY.walk; }
    else if (mode === 'RIDE') { q[1] = F.height(q[0], q[2]); B = BODY[opt.mount]; }
    else if (mode === 'FLIGHT') { var low = high(q[0], q[2]); q[1] = Math.max(low + SPEC.FLIGHT.agl + .5, same ? q[1] + 1.8 : q[1]); opt.agl = Math.max(6, Math.min(60, q[1] - low)); B = BODY.fly; }
    else if (mode === 'VOYAGE') { if (opt.craft === 'ship') q[1] = F.water(q[0], q[2], wt); B = BODY[opt.craft]; } else B = BODY.space;
    if (mode !== 'CINEMATIC') { r = F.free(q, S.head, B); if (!r) throw new Error('USAN_FPV: ' + mode + ' 를 시작할 빈자리가 없습니다'); q = r; if (mode === 'WALK' || mode === 'RIDE') q[1] = mode === 'WALK' ? F.floor(q[0], q[2], q[1], .6) : F.height(q[0], q[2]); }
    S.p[0] = q[0]; S.p[1] = q[1]; S.p[2] = q[2]; S.eyeY = null; S.heave = 0; S.agl = mode === 'FLIGHT' ? q[1] - high(q[0], q[2]) : 0;
  }
  var NEAR = { WALK: .08, RIDE: .1, VOYAGE: .12, FLIGHT: .15, SPACE: .15, CINEMATIC: .15 };   /* 가까운 면. 그 모서리가 몸의 반지름 안에 들어와야 벽이 잘려 보이지 않는다 */
  function snap() { P.near = NEAR[mode]; PATH.fromYPR(S.yawT, S.pitchT, 0, S.q); S.fov = baseFov(); S.vig = 0; }
  function baseFov() { return mode === 'FLIGHT' ? 85 : SPEC.fov; }

  /* ── 시선 ── 사원수로 목표를 따라가고, 기울기는 따로 셈해 얹는다. 그래서 고개를 돌리는 도중에도 수평선이 기울지 않는다 */
  function look(I, dt, T, rate, limit) {
    var y0 = S.yaw; S.yawT -= I.dx + I.lookX * rate * RAD * dt; S.pitchT = cl(S.pitchT + I.dy + I.lookY * rate * .7 * RAD * dt, -SPEC.pitch * RAD, SPEC.pitch * RAD);
    if (limit) S.yawT = cl(S.yawT, -limit * RAD, limit * RAD);
    PATH.fromYPR(S.yawT, S.pitchT, 0, QT); PATH.slerp(S.q, QT, 1 - Math.exp(-dt / T), S.q); PATH.toYPR(S.q, E3); S.yaw = CAM.near(E3[0], S.yawT); S.pitch = E3[1]; PATH.fromYPR(S.yaw, S.pitch, 0, S.q);
    S.look = ease(S.look, (S.yaw - y0) / dt, .09, dt);
  }
  /* 기울기: 도는 쪽으로 조금 눕고, 손을 놓으면 0 으로 돌아온다. 어떤 모드에서도 12도를 넘지 않는다 */
  function lean(want, manual, dt) { var lim = SPEC.roll * RAD; if (manual) S.rollT = cl(S.rollT - manual * 24 * RAD * dt, -lim, lim); else if (feel.level) S.rollT = ease(S.rollT, 0, .35, dt); S.roll = cl(ease(S.roll, cl((feel.bank ? want : 0) + S.rollT, -lim, lim), .22, dt), -lim, lim); }
  function go(to, B, yaw1, ok) { var R = F.sweep(S.p, to, S.head, yaw1, B, ok); S.p[0] = R.p[0]; S.p[1] = R.p[1]; S.p[2] = R.p[2]; if (R.hit) { stat.hits++; stat.stuck += R.stuck; } return R; }
  /* 높이를 정한 뒤에도 몸이 들어가는 자리인지 */
  var FIT = [0, 0, 0]; function fits(q, yaw, B) { FIT[0] = q[0]; FIT[1] = q[1]; FIT[2] = q[2]; return F.settle(FIT, yaw, B) === 0 && Math.abs(FIT[0] - q[0]) + Math.abs(FIT[1] - q[1]) + Math.abs(FIT[2] - q[2]) < .01; }
  /* 부딪힌 면 쪽으로 가던 속도만 없앤다(미끄러진다) */
  function slide(R) { if (!R.hit) return; var d = S.v[0] * R.nx + S.v[1] * R.ny + S.v[2] * R.nz; if (d < 0) { S.v[0] -= R.nx * d; S.v[1] -= R.ny * d; S.v[2] -= R.nz * d; } }

  /* ── WALK ── */
  function walk(I, dt) {
    var W = SPEC.WALK, m = Math.min(1, Math.hypot(I.x, I.y)), top = I.boost ? W.run : W.walk, T = tau(W.settle + (I.boost ? .2 : 0)), c, s, p = S.p; look(I, dt, W.look, 120);
    c = Math.cos(S.yaw); s = Math.sin(S.yaw); var k = m > .01 ? m / Math.hypot(I.x, I.y) * top : 0, tx = (I.x * c - I.y * s) * k, tz = (-I.x * s - I.y * c) * k, x = p[0] + glide(S.v[0], tx, T, dt), z = p[2] + glide(S.v[2], tz, T, dt); S.v[0] = ease(S.v[0], tx, T, dt); S.v[2] = ease(S.v[2], tz, T, dt);
    if (I.actDown && !S.air) { S.air = true; S.vy = W.jump; } var y = p[1], ox = p[0], oz = p[2], feet = p[1]; if (S.air) { y += S.vy * dt - 4.9 * dt * dt; S.vy -= 9.81 * dt; }
    var R = go([x, y, z], S.air ? BODY.air : BODY.walk, S.head, function (q, sx, sz) { var a = F.floor(q[0], q[2], feet, W.step), b = F.floor(sx, sz, feet, W.step); q[1] = S.air || feet - a > W.step + .02 ? Math.max(q[1], a) : a; if (!fits(q, S.head, S.air ? BODY.air : BODY.walk)) return false; if (F.water(q[0], q[2], wt) - a > W.wade && a <= b) return false; return a <= b || a > F.height(q[0], q[2]) + .01 || (a - b) <= Math.tan(W.slope * RAD) * Math.hypot(q[0] - sx, q[2] - sz) + .002; }); slide(R);
    var g = F.floor(p[0], p[2], feet, W.step), moved = Math.hypot(p[0] - ox, p[2] - oz);
    if (S.air) { if (p[1] <= g && S.vy <= 0) { p[1] = g; S.air = false; emit('onFootstep', step(2, 'land', -S.vy)); S.vy = 0; } } else if (p[1] - g > W.step + .02) { S.air = true; S.vy = 0; } else p[1] = g;
    S.speed = moved / dt; var fast = S.speed > 2.2, G = gait(fast ? 'humanRun' : 'humanWalk'), a = S.phase; if (!S.air) S.phase += moved / mix(gait('humanWalk').stride, gait('humanRun').stride, ss(1.6, 3.4, S.speed)) * (S.speed < 1 ? 1.25 : 1);
    if (moved > 1e-5 && !S.air) G.landings(a, S.phase, function (i) { emit('onFootstep', step(i, fast ? 'run' : 'walk', S.speed)); });
    S.beat = ease(S.beat, S.air ? 0 : cl(S.speed / 1.2, 0, 1), .12, dt); lean(-S.look * .012, 0, dt);
    /* 눈: 계단은 부드럽게 오르내리되 천장 쪽으로는 벗어나지 않는다 */
    S.eyeY = S.eyeY == null ? p[1] : cl(ease(S.eyeY, p[1], .09, dt), p[1] - .28, p[1] + .06); var b = feel.bob ? S.beat : 0, ph = TAU * S.phase, dyBob = -G.bob * 1.15 * Math.cos(2 * (ph - TAU * .06)) * b, sx = G.sway * .8 * Math.cos(ph - Math.PI * G.duty) * b; c = Math.cos(S.yaw); s = Math.sin(S.yaw);
    P.p[0] = p[0] + c * sx; P.p[1] = S.eyeY + W.eye + dyBob; P.p[2] = p[2] - s * sx; S.fovT = SPEC.fov + 4 * ss(1.6, 4, S.speed); S.accel = 0;
  }
  function step(i, kind, v) { var a = S.yaw, s = i === 0 ? -.095 : i === 1 ? .095 : 0, at = [S.p[0] + Math.cos(a) * s, S.p[1], S.p[2] - Math.sin(a) * s]; return { foot: i === 0 ? 'L' : i === 1 ? 'R' : 'both', gait: kind, speed: v, surface: surface(at[0], at[2], at[1]), indoor: env === 'indoor', energy: cl(.5 * 70 * v * v * .05, 2, 60), at: at }; }

  /* ── FLIGHT ── */
  function fly(I, dt) {
    var K = SPEC.FLIGHT, Y = K.styles[opt.style], T = tau(Y.settle), p = S.p, cruise = cl((opt.cruise[opt.style] || Y.cruise) + (I.wheel || 0), K.min, Y.max), m = Math.min(1, Math.hypot(I.x, I.y)), c, s; look(I, dt, Y.look, Y.turn); c = Math.cos(S.yaw); s = Math.sin(S.yaw);
    if (I.wheel) opt.cruise[opt.style] = cruise; var v = m > .02 && !I.act ? Math.max(K.min, m * (I.boost ? Y.max : cruise)) : 0, h = Math.hypot(I.x, I.y) || 1, ix = I.x / h * v, iy = I.y / h * v, sink = 0, flat = 1; if (opt.style === 'sport') { flat = Math.cos(S.pitch); sink = iy * Math.sin(S.pitch); } var tx = ix * c - iy * s * flat, tz = -ix * s - iy * c * flat, up = I.act ? 0 : I.lift * cl(cruise * .55, 2, 12), ty = up + sink;
    /* 지형 추종: 1.4초 앞까지의 땅을 내다보고 같은 높이를 지킨다. 높이는 오르내리기로 바꾼다 */
    var ahead = high(p[0], p[2]), i; if (opt.follow && opt.style !== 'sport') { for (i = 1; i <= 4; i++) ahead = Math.max(ahead, high(p[0] + S.v[0] * i * .35, p[2] + S.v[2] * i * .35) - i * .5); opt.agl = cl(opt.agl + up * dt, K.agl + .5, 400); ty = cl((ahead + opt.agl - p[1]) / .7, -9, 16); }
    /* 오르내리는 몫까지 합쳐도 방식마다 정한 최고 속도를 넘지 않는다 */ ty = cl(ty, -Y.max * .7, Y.max * .7); var flatMax = Math.sqrt(Y.max * Y.max - ty * ty), flatV = Math.hypot(tx, tz); if (flatV > flatMax) { tx *= flatMax / flatV; tz *= flatMax / flatV; }
    var x = p[0] + glide(S.v[0], tx, T, dt), y = p[1] + glide(S.v[1], ty, T, dt), z = p[2] + glide(S.v[2], tz, T, dt), a0 = S.v[0], a2 = S.v[2]; S.v[0] = ease(S.v[0], tx, T, dt); S.v[1] = ease(S.v[1], ty, T, dt); S.v[2] = ease(S.v[2], tz, T, dt);
    var ceil = F.world.ceiling || 400, low = Math.max(high(x, z), high((x + p[0]) / 2, (z + p[2]) / 2)) + K.agl; if (y < low) { y = low; if (S.v[1] < 0) S.v[1] = 0; } if (y > ceil) { y = ceil; S.v[1] = Math.min(0, S.v[1]); }
    var R = go([x, y, z], BODY.fly, S.head, function (q) { var g = high(q[0], q[2]) + K.agl; if (q[1] < g) { if (g - q[1] > 6) return false; q[1] = g; return F.clearance(q[0], q[1], q[2], true, 2) >= K.radius - .002; } return true; }); slide(R); if (R.hit && !R.nx && !R.nz) { S.v[0] *= .6; S.v[2] *= .6; }
    S.speed = Math.hypot(S.v[0], S.v[1], S.v[2]); var agl = p[1] - high(p[0], p[2]); S.agl = agl; stat.agl = Math.min(stat.agl, agl); S.accel = Math.hypot(S.v[0] - a0, S.v[2] - a2) / dt; var side = (S.v[0] * c - S.v[2] * s) / Y.max; lean(cl(S.look * cl(S.speed / 9, 0, 1) * .16 - side * .10, -Y.bank * RAD, Y.bank * RAD), I.roll, dt);
    P.p[0] = p[0]; P.p[1] = p[1]; P.p[2] = p[2]; S.fovT = 85 + 10 * ss(4, 40, S.speed); vehicle = { kind: 'drone', speed: S.speed, load: cl(m * .7 + Math.abs(I.lift) * .3 + .2, 0, 1), at: p };
  }

  /* ── RIDE ── 고삐(좌우)로 몸을 돌리고 시선은 따로 둘러본다 */
  function ride(I, dt) {
    var K = SPEC.RIDE, M = K.mounts[opt.mount], B = BODY[opt.mount], p = S.p, T = tau(M.settle), ox = p[0], oz = p[2]; look(I, dt, K.look, 110, 120);
    var want = I.act ? 0 : I.y > 0 ? I.y * (I.boost ? M.boost : M.pace) : I.y * .9; S.turn = ease(S.turn, -I.x * K.turn * RAD * (1 - .45 * cl(Math.abs(S.speed) / 10, 0, 1)) * cl(.35 + Math.abs(S.speed) / 2, 0, 1), .2, dt); var d = glide(S.speed, want, T, dt), y1 = S.head + S.turn * dt, a0 = S.speed; S.speed = ease(S.speed, want, T, dt);
    var feet = p[1], R = go([p[0] - Math.sin(y1) * d, p[1], p[2] - Math.cos(y1) * d], B, y1, function (q, sx, sz) { var a = F.height(q[0], q[2]), b = F.height(sx, sz), l = Math.hypot(q[0] - sx, q[2] - sz); if (F.water(q[0], q[2], wt) - a > M.wade && a <= b) return false; if (a > b && a - b > Math.tan(K.slope * RAD) * l + .002) return false; q[1] = a; return fits(q, S.head, B); });
    S.head = R.yaw; p[1] = F.height(p[0], p[2]); var moved = Math.hypot(p[0] - ox, p[2] - oz), sign = S.speed < 0 ? -1 : 1; if (R.hit && moved < Math.abs(d) * .7) S.speed = sign * Math.min(Math.abs(S.speed), moved / dt + .2);
    var v = Math.abs(S.speed), cam = opt.mount === 'camel', name = cam ? 'camelWalk' : v < 2.5 ? 'horseWalk' : v < 6 ? 'horseTrot' : 'horseGallop', G = gait(name), a = S.phase; S.phase += moved / (cam ? G.stride * mix(1, 1.5, ss(1.8, 4.6, v)) : v < 2.5 ? gait('horseWalk').stride : v < 6 ? gait('horseTrot').stride : mix(3.6, 4.4, ss(7, 10, v)));
    if (moved > 1e-5) { var team = opt.mount === 'chariot' ? 2 : 1; for (var h = 0; h < team; h++) { var f = h * .37; G.landings(a + f, S.phase + f, function (i) { emit('onHoofstep', hoof(i, h, name, v, team)); }); } }
    S.beat = ease(S.beat, cl(v / 1.5, 0, 1), .2, dt); var n = G.walk ? 2 : 1, w = function (k) { return Math.cos(TAU * n * (S.phase - k)); }, soft = opt.mount === 'chariot' ? .25 : .62, bob = feel.bob ? S.beat * soft : 0; S.eyeY = S.eyeY == null ? p[1] : cl(ease(S.eyeY, p[1], .14, dt), p[1] - .3, p[1] + .12);
    P.p[0] = p[0]; P.p[1] = S.eyeY + M.eye + (G.bounce * w(.88) + .022 * w(.97)) * bob; P.p[2] = p[2]; lean(feel.sway ? S.turn * cl(v / 10, 0, 1) * .10 : 0, 0, dt); S.fovT = SPEC.fov + 7 * ss(3, 10, v); S.accel = Math.abs(S.speed - a0) / dt; S.gait = name;
    vehicle = opt.mount === 'chariot' ? { kind: 'chariot', speed: v, load: cl(v / M.boost, 0, 1), at: p } : null;
  }
  function hoof(i, h, name, v, team) { var B = gait(name), f = B.foot(S.phase + h * .37, i), x = -f.x + (team > 1 ? (h ? .55 : -.55) : 0), z = -(f.ahead + f.z * .8) - (team > 1 ? 3.2 : 0), c = Math.cos(S.head), s = Math.sin(S.head), at = [S.p[0] + x * c + z * s, 0, S.p[2] - x * s + z * c]; at[1] = F.height(at[0], at[2]); return { foot: i, horse: h, mount: opt.mount, gait: name, speed: v, surface: surface(at[0], at[2], at[1]), energy: cl(v * v * 14, 10, 900), at: at }; }

  /* ── VOYAGE ── */
  function sail(I, dt) {
    var K = SPEC.VOYAGE, M = K.crafts[opt.craft], B = BODY[opt.craft], p = S.p, ship = opt.craft === 'ship', T = tau(M.settle) * (ship ? 3.2 : 1.6), a0 = S.speed; look(I, dt, K.look, 90, ship ? 150 : 100); var turnT, want, W = F.world.wind || { dir: 0, speed: 8 };
    if (ship) { if (I.actDown) S.anchor = !S.anchor; if (S.anchor && I.y > .2) S.anchor = false; S.sail = cl(S.sail + I.y * .4 * dt, 0, 1); var off = Math.abs(CAM.near(S.head - W.dir, 0)) / RAD, drive = off < 110 ? mix(.85, 1, ss(0, 100, off)) : mix(1, .22, ss(110, 165, off)); S.drive = drive; want = S.anchor ? 0 : S.sail * drive * M.max * cl(W.speed / 9, .4, 1) * (I.boost ? 1.2 : 1); }
    else want = I.act ? 0 : I.y * (I.boost ? M.max : M.max * .55) * (I.y < 0 ? .5 : 1);
    turnT = -I.x * M.turn * RAD * cl(.25 + Math.abs(S.speed) / 4, 0, 1) * (S.speed < -.1 ? -1 : 1); S.turn = ease(S.turn, turnT, ship ? .6 : .35, dt); var d = glide(S.speed, want, T, dt), y1 = S.head + S.turn * dt, ox = p[0], oz = p[2]; S.speed = ease(S.speed, want, T, dt); var lift = ship ? 0 : glide(S.vy, I.act ? 0 : I.lift * 3.2, tau(.8), dt); if (!ship) S.vy = ease(S.vy, I.act ? 0 : I.lift * 3.2, tau(.8), dt);
    var R = go([p[0] - Math.sin(y1) * d, p[1] + lift, p[2] - Math.cos(y1) * d], B, y1, function (q) { return ship ? afloat(q, y1, M) : under(q, M); }); S.head = R.yaw; var moved = Math.hypot(p[0] - ox, p[2] - oz); if (R.hit && moved < Math.abs(d) * .7) S.speed = Math.sign(S.speed) * Math.min(Math.abs(S.speed), moved / dt);
    /* 얕은 물에 걸리면 깊은 쪽으로 천천히 밀려나며 뱃머리를 돌린다 */ if (ship && R.hit && moved < .4 * dt && S.sail > .05) offshore(B, M, dt);
    var e = M.eye, c = Math.cos(S.head), s = Math.sin(S.head), y;
    if (ship) { /* 물높이 세 곳의 평균과 공용 너울. 기울기는 배에만 주고 카메라는 그 1/3 만 따른다 */
      var sw = STEADY.sway('ship', wt, .37), w0 = (F.water(p[0], p[2], wt) + F.water(p[0] - s * 9, p[2] - c * 9, wt) + F.water(p[0] + s * 9, p[2] + c * 9, wt)) / 3, was = S.tiltV, heel = -Math.sin(S.head - W.dir) * S.sail * .05 * (S.drive || 1), tilt = sw.roll * 2.4 + heel + S.turn * .35; S.heave = ease(S.heave, sw.heave * 16, .25, dt); y = S.tilt; S.tilt = ease(S.tilt, tilt, .5, dt); S.tiltV = (S.tilt - y) / dt; p[1] = w0;
      var k = feel.sway ? 1 : .15; var st = M.stations[opt.station]; P.p[0] = p[0] + s * st[2] + c * st[0]; P.p[1] = p[1] + S.heave * k + st[1] + SPEC.WALK.eye; P.p[2] = p[2] + c * st[2] - s * st[0]; lean(feel.sway ? S.tilt * .34 : 0, 0, dt); 
      /* 삐걱임: 기울던 쪽이 바뀌는 순간과 바람을 받는 쪽이 바뀌는 순간 */ var side = Math.sin(S.head - W.dir) > 0 ? 1 : -1; if (wt - creakAt > .9 && S.speed > .4 && (was * S.tiltV < 0 || tack && side !== tack)) { creakAt = wt; emit('onSailCreak', { strength: cl(.25 + S.sail * .5 + Math.abs(S.turn) * 1.5 + (tack && side !== tack ? .3 : 0), 0, 1), tack: !!tack && side !== tack, sail: S.sail, wind: W.speed, at: [p[0], p[1] + 9, p[2]] }); } tack = side; }
    else { P.p[0] = p[0] + e[2] * s; P.p[1] = p[1] + e[1]; P.p[2] = p[2] + e[2] * c; lean(feel.sway ? S.turn * .12 : 0, 0, dt); S.tilt = S.turn * .2; }
    S.accel = Math.abs(S.speed - a0) / dt; S.fovT = SPEC.fov; vehicle = { kind: opt.craft, speed: Math.abs(S.speed), load: ship ? S.sail : cl(Math.abs(S.speed) / M.max, 0, 1), depth: ship ? 0 : Math.max(0, F.water(p[0], p[2], wt) - p[1]), at: p };
  }
  /* 배는 육지 위에 서지 않는다(M01): 용골 아홉 점의 물 깊이가 흘수보다 깊어야 나아간다 */
  function afloat(q, yaw, M) { q[1] = S.p[1]; if (!fits(q, yaw, BODY.ship)) return false; var c = Math.cos(yaw), s = Math.sin(yaw); return M.keel.every(function (k) { var x = q[0] + k[0] * c + k[1] * s, z = q[2] - k[0] * s + k[1] * c; return F.water(x, z, wt) - F.height(x, z) > M.draft; }); }
  function offshore(B, M, dt) { var x = S.p[0], z = S.p[2], d = function (a, b) { return -F.height(x + a, z + b); }, gx = d(16, 0) - d(-16, 0), gz = d(0, 16) - d(0, -16), L = Math.hypot(gx, gz); if (L < .01) return; var turn = cl(CAM.near(Math.atan2(-gx, -gz), S.head) - S.head, -6 * RAD * dt, 6 * RAD * dt), R = go([x + gx / L * .9 * dt, S.p[1], z + gz / L * .9 * dt], B, S.head + turn, function (q) { return afloat(q, S.head, M); }); S.head = R.yaw; }
  /* 잠수함: 위로는 수면까지, 아래로는 바닥에서 배 밑이 1.2m 뜨는 곳까지 */
  function under(q, M) { var w = F.water(q[0], q[2], wt) - .2, g = F.height(q[0], q[2]) + 2.1 + M.floor; if (w < g) { /* 물이 얕은 곳: 더 깊은 쪽으로만 */ if (F.height(q[0], q[2]) > F.height(S.p[0], S.p[2]) + 1e-6) return false; g = w; } if (q[1] > w) { q[1] = w; S.vy = Math.min(0, S.vy); } if (q[1] < g) { if (g - q[1] > 1.5) return false; q[1] = g; S.vy = Math.max(0, S.vy); } return fits(q, S.head, BODY.submarine); }

  /* ── SPACE ── 놓아도 계속 흐른다. Space(act)나 '자동 제동'이면 0.8초에 멎는다 */
  function space(I, dt) {
    var K = SPEC.SPACE, p = S.p, T = tau(K.settle), c, s, cp, sp, top = I.boost ? K.boost : K.max, i; look(I, dt, K.look, K.turn); c = Math.cos(S.yaw); s = Math.sin(S.yaw); cp = Math.cos(S.pitch); sp = Math.sin(S.pitch); var any = Math.abs(I.x) + Math.abs(I.y) + Math.abs(I.lift) > .02, stopNow = I.act || feel.brake && !any;
    var a = [I.x * c - I.y * s * cp + I.lift * s * sp, I.y * sp + I.lift * cp, -I.x * s - I.y * c * cp + I.lift * c * sp], A = I.boost ? 9 : 4.5, v0 = S.v.slice(); if (!S.push) S.push = [0, 0, 0]; for (i = 0; i < 3; i++) S.push[i] = ease(S.push[i], a[i] * A, .18, dt);
    for (i = 0; i < 3; i++) { TMP[i] = p[i]; if (stopNow) { TMP[i] += glide(S.v[i], 0, T, dt); S.v[i] = ease(S.v[i], 0, T, dt); } else { S.v[i] += S.push[i] * dt; TMP[i] += (v0[i] + S.v[i]) / 2 * dt; } } var v = Math.hypot(S.v[0], S.v[1], S.v[2]); if (v > top) { var k = mix(1, top / v, 1 - Math.exp(-dt / .3)); for (i = 0; i < 3; i++) S.v[i] *= k; }
    slide(go([TMP[0], TMP[1], TMP[2]], BODY.space, S.head)); S.speed = Math.hypot(S.v[0], S.v[1], S.v[2]); lean(0, I.roll, dt); S.accel = Math.hypot(S.v[0] - v0[0], S.v[1] - v0[1], S.v[2] - v0[2]) / dt; P.p[0] = p[0]; P.p[1] = p[1]; P.p[2] = p[2]; S.fovT = SPEC.fov + 5 * ss(4, K.boost, S.speed);
    vehicle = { kind: 'thruster', speed: S.speed, load: cl(Math.hypot(S.push[0], S.push[1], S.push[2]) / 9, 0, 1), at: p };
  }

  /* ── CINEMATIC ── 시각만으로 정해지는 길. 15·30·60초에 처음으로 돌아온다 */
  function cinema() {
    var w = F.world, list = w.cinematic || [], k = (w.scene || '') + '|' + opt.scene + '|' + opt.seconds, c = cines.get(k); if (c) return c; var s = list[opt.scene % Math.max(1, list.length)]; if (!s) throw new Error('USAN_FPV: world.cinematic 이 비어 있습니다'); if (SPEC.CINEMATIC.seconds.indexOf(opt.seconds) < 0) throw new Error('USAN_FPV: 루프는 15 · 30 · 60초입니다');
    var keys = s.keys ? s.keys[opt.seconds] || s.keys : PATH.orbit(s.center, s.radius, s.height, opt.seconds, s); c = PATH.clearLoop(keys, opt.seconds, F, s.room || 1.2); cines.set(k, c); return c;
  }
  function film(I, dt) {
    if (I.actDown) S.pause = !S.pause; var c = cinema(), was = S.cine; if (!S.pause) S.cine += dt; if (Math.floor(was / opt.seconds) !== Math.floor(S.cine / opt.seconds)) emit('onLoop', { seconds: opt.seconds, count: Math.floor(S.cine / opt.seconds) });
    c.at(S.cine, P, !feel.bank); PATH.toYPR(P.q, E3); S.yaw = S.yawT = E3[0]; S.pitch = S.pitchT = E3[1]; S.roll = E3[2]; S.p[0] = P.p[0]; S.p[1] = P.p[1]; S.p[2] = P.p[2]; S.fov = S.fovT = P.fov; S.speed = 0; S.accel = 0; S.look = 0;
  }

  /* ── 한 장 마무리 ── */
  function compose(dt) {
    var yaw = S.yaw, head = mode === 'RIDE' || mode === 'VOYAGE' ? S.head : 0; if (mode !== 'CINEMATIC') PATH.fromYPR(yaw + head, S.pitch, S.roll, P.q);
    S.fov = mode === 'CINEMATIC' ? S.fov : dt ? ease(S.fov, feel.fov ? S.fovT : baseFov(), .32, dt) : S.fov; var spin = Math.abs(S.look + (head ? S.turn : 0)) / RAD, vg = feel.vignette && mode !== 'CINEMATIC' ? cl((spin - 45) / 130, 0, .5) + cl((S.accel || 0) / 60, 0, .2) : 0; S.vig = dt ? ease(S.vig, vg, .18, dt) : 0; S.veil = dt ? Math.max(0, S.veil - dt / .35) : S.veil;
    P.yaw = yaw + head; P.pitch = S.pitch; P.roll = S.roll; P.fov = S.fov; P.vignette = S.vig; P.veil = S.veil; P.mode = mode;
  }
  /* 첫 장의 눈 자리 */
  function firstEye() { var M; if (mode === 'WALK') { P.p[0] = S.p[0]; P.p[1] = S.p[1] + SPEC.WALK.eye; P.p[2] = S.p[2]; } else if (mode === 'RIDE') { M = SPEC.RIDE.mounts[opt.mount]; P.p[0] = S.p[0]; P.p[1] = S.p[1] + M.eye; P.p[2] = S.p[2]; } else if (mode === 'CINEMATIC') { film(ZERO, 0); } else { P.p[0] = S.p[0]; P.p[1] = S.p[1]; P.p[2] = S.p[2]; if (mode === 'VOYAGE') { M = SPEC.VOYAGE.crafts[opt.craft]; var z = M.stations ? M.stations[opt.station] : M.eye, sn = Math.sin(S.head), cs = Math.cos(S.head); P.p[0] += sn * z[2] + cs * z[0]; P.p[2] += cs * z[2] - sn * z[0]; P.p[1] += z[1] + (M.stations ? SPEC.WALK.eye : 0); } } }
  function senses() {
    var was = env, e = F.environment(P.p[0], P.p[1], P.p[2], wt, env), V = vehicle; if (e !== was) { env = P.env = e; emit('onEnvironmentChange', { from: was, to: e, depth: e === 'underwater' ? F.water(P.p[0], P.p[2], wt) - P.p[1] : 0 }); } P.env = env;
    if (V) { var st = loopAt < 0 ? 'start' : 'update'; if (loopAt < 0 || mt - loopAt >= .1) { loopAt = mt; emit('onVehicleLoop', { vehicle: V.kind, state: st, speed: V.speed, load: V.load, depth: V.depth || 0, environment: env, at: V.at.slice() }); } }
  }
  function stop() { if (vehicle && loopAt >= 0) emit('onVehicleLoop', { vehicle: vehicle.kind, state: 'stop', speed: 0, load: 0, depth: 0, environment: env, at: vehicle.at.slice() }); vehicle = null; loopAt = -1; }
  /* 눈이 물체 속에 들어간 장을 센다(늘 0 이어야 한다). 배와 잠수함 위의 눈은 몸이 대신 막는다 */
  function audit() { var d = F.clearance(P.p[0], P.p[1], P.p[2], true, 3); stat.frames++; if (d < stat.nearest) stat.nearest = d; if (d < corner(P.near, P.fov) ) stat.inside++; }
  function corner(near, fov) { var t = Math.tan(fov * RAD / 2), v = t * 9 / 16; return near * Math.sqrt(1 + t * t + v * v); }

  var RUN = { WALK: walk, FLIGHT: fly, RIDE: ride, VOYAGE: sail, SPACE: space, CINEMATIC: film };
  function update(dt) {
    if (!mode) throw new Error('USAN_FPV: mode() 를 먼저 부르세요'); dt = cl(dt, 0, .25); var I = script ? script(mt, mode) : input ? input.read(mode, opt, dt) : ZERO; I = Object.assign({}, ZERO, I); var left = dt, n = Math.max(1, Math.ceil(dt * 30 - 1e-6)), h = dt / n;
    for (var i = 0; i < n && h > 0; i++) { var m = h * time.move; wt += h * time.world; mt += h; if (i) { I.dx = I.dy = I.wheel = 0; I.actDown = false; } if (replay) again(h); else if (m > 0) { RUN[mode](I, m); compose(m); } audit(); senses(); if (rec) rec.add(mt, P); } return P;
  }
  function again(h) { replay.t += h * time.move; if (replay.t > replay.path.seconds) { if (replay.loop) { replay.t %= replay.path.seconds; emit('onLoop', { seconds: replay.path.seconds, count: 1 }); } else { var end = replay.end; replay.t = replay.path.seconds; replay.path.at(replay.t, P); resume(); if (end) end(); return; } } replay.path.at(replay.t, P); PATH.toYPR(P.q, E3); P.yaw = E3[0]; P.pitch = E3[1]; P.roll = E3[2]; P.vignette = P.veil = 0; }
  function resume() { replay = null; P.mode = mode; S.veil = 1; firstEye(); compose(0); }

  /* ── 핀 ── 화면의 한 점(-1~1)에서 쏘아 처음 닿는 핀. 건물에 가렸거나 아직 오지 않은 해의 핀은 눌리지 않는다 */
  function pick(nx, ny, aspect) {
    var v = Math.tan(vfov(P.fov, aspect) * RAD / 2), d = [nx * v * aspect, ny * v, -1], q = P.q, l = Math.hypot(d[0], d[1], 1), x = d[0] / l, y = d[1] / l, z = -1 / l, tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x), w = [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx], best = null, bd = Infinity;
    pins.forEach(function (k) { if (!ctx.shows(k)) return; var a = [k.at[0] - P.p[0], k.at[1] - P.p[1], k.at[2] - P.p[2]], t = a[0] * w[0] + a[1] * w[1] + a[2] * w[2]; if (t <= 0 || t > bd) return; var m = Math.hypot(a[0] - w[0] * t, a[1] - w[1] * t, a[2] - w[2] * t); if (m < Math.max(k.r || .5, t * .022)) { best = k; bd = t; } });
    if (!best || F.ray(P.p, w, bd) < bd - (best.r || .5) - .6) return null; emit('onPinClick', { id: best.id, pin: best, at: best.at.slice() }); return best;
  }

  var API = { version: VERSION, spec: SPEC, comfort: feel, time: time, lod: L, context: ctx, options: opt, pose: P,
    on: H.on, connect: function (a, b) { return H.connect(a, b); }, hush: H.hush, mode: function (m, more) { return m ? setMode(m, more) : mode; }, update: update,
    /* FPV 켜고 끄기. 연도 · 장면 · 자리는 그대로 남는다 */ toggle: function (v) { v = v == null ? !on : !!v; if (v === on) return on; on = v; if (!v) stop(); if (v) S.veil = 1; emit('onFpvToggle', { on: on, context: ctx.get() }); return on; }, active: function () { return on; },
    set: function (k, v) { if (k in feel) feel[k] = !!v; else if (k === 'speed') opt.cruise[opt.style] = cl(v, SPEC.FLIGHT.min, SPEC.FLIGHT.styles[opt.style].max); else if (k === 'style' || k === 'mount' || k === 'craft' || k === 'seconds' || k === 'scene') { var m = {}; m[k] = v; if (k === 'style' && SPEC.FLIGHT.styles[v]) opt.style = v; else if (k === 'mount' && mode === 'RIDE' || k === 'craft' && mode === 'VOYAGE' || (k === 'seconds' || k === 'scene') && mode === 'CINEMATIC') setMode(mode, m); else opt[k] = v; } else if (k in opt) opt[k] = v; else throw new Error('USAN_FPV: 없는 설정 ' + k); return API; },
    /* 다른 장면으로: 세계를 바꾸고 그 장면의 시작 자리에 선다 */ scene: function (w, more) { var was = F && F.world.scene; worldOf = typeof w === 'function' ? w : function () { return w; }; last = {}; cines.clear(); stop(); F = null; setMode(mode || 'WALK', Object.assign({ reset: true }, more)); emit('onSceneChange', { from: was || null, to: F.world.scene || null, reason: 'scene' }); return P; },
    pins: function (l) { if (l) pins = l; return pins.filter(ctx.shows); }, pick: pick, input: function (i) { input = i; }, script: function (f) { script = f; },
    record: function (hz) { rec = PATH.recorder({ hz: hz }); return rec; }, stopRecord: function () { if (!rec) return null; var r = rec; rec = null; if (r.count < 2) return null; var c = ctx.get(); return r.save({ mode: mode, work: c.work, scene: c.scene, year: c.year }); }, recording: function () { return rec; },
    /* 기록한 길을 튼다. 재생이 끝나면 원래 자리로 돌아온다 */ replay: function (f, o) { stop(); replay = Object.assign({ t: 0 }, o, { path: PATH.player(f) }); return replay.path.seconds; }, stopReplay: function () { if (replay) resume(); }, replaying: function () { return !!replay; },
    cinema: function () { return cinema(); }, seek: function (t) { S.cine = t; film(ZERO, 0); return P; },
    /* 다시 같은 그림을 그릴 수 있게 시계와 몸을 처음으로 돌린다 */ reset: function (m, more) { L.reset(); wt = mt = 0; creakAt = -9; tack = 0; last = {}; S.tilt = S.tiltV = S.heave = S.beat = S.look = 0; S.push = [0, 0, 0]; opt.agl = 12; env = null; setMode(m || mode, Object.assign({ reset: true }, more)); S.veil = 0; compose(0); return P; },
    /* 탈것을 그리는 쪽이 읽는 값 */ rider: function () { return { mode: mode, kind: mode === 'RIDE' ? opt.mount : mode === 'VOYAGE' ? opt.craft : null, p: S.p, yaw: S.head, phase: S.phase, gait: S.gait, speed: S.speed, sail: S.sail, tilt: S.tilt, heave: S.heave, turn: S.turn, depth: vehicle ? vehicle.depth || 0 : 0 }; },
    now: function () { return { world: wt, real: mt, cine: S.cine }; }, field: function () { return F; }, state: function () { return { mode: mode, on: on, options: Object.assign({}, opt), environment: env, speed: S.speed, agl: mode === 'FLIGHT' ? S.agl : null, p: P.p.slice(), yaw: P.yaw, pitch: P.pitch, roll: P.roll, fov: P.fov, context: ctx.get(), stats: Object.assign({}, stat) }; }, clearStats: function () { stat = { frames: 0, hits: 0, stuck: 0, inside: 0, nearest: Infinity, agl: Infinity }; } };
  return API;
}
/* three.js 카메라에 얹기. 배율은 부르는 쪽이 DPR 1.5 이하로 지킨다 */
function three(cam, P, aspect) { cam.position.set(P.p[0], P.p[1], P.p[2]); cam.quaternion.set(P.q[0], P.q[1], P.q[2], P.q[3]); cam.fov = vfov(P.fov, aspect); cam.aspect = aspect; cam.near = P.near; cam.updateProjectionMatrix(); }

var VERSION = '1.0.0', api = { version: VERSION, MODES: MODES, HOOKS: HOOKS, SIGNALS: SIGNALS, SPEC: SPEC, COMFORT: COMFORT, CALM: CALM, create: create, three: three, vfov: vfov, pacer: pacer, lod: lod, hub: hub, path: PATH, earth: EARTH, field: FIELD, input: PARTS.input, studio: PARTS.studio };
if (node) module.exports = api; else root.USAN_FPV = api;
})(typeof window !== 'undefined' ? window : globalThis);
