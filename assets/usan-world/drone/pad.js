/* 우산노트 · USAN_DRONE 조종기 v1.0 (2027-01-02) — 웹 표준 Gamepad API(navigator.getGamepads) 로 게임패드와 드론 조종기를 읽는다
   · Xbox · PlayStation 같은 표준 배치(mapping:'standard')는 꽂으면 바로 쓴다. USB 로 꽂아 조이스틱(HID)으로 잡히는 드론 조종기는 축 차례가 제각각이라 보정을 거친다
   · 이 파일은 화면을 모른다. 읽은 값을 flight.js 가 받는 { fwd, side, up, turn, tilt } 로만 바꾼다. 그래서 브라우저 없이 시험할 수 있다: node scripts/test_drone.js

   스틱 모드     Mode 2(기본) 왼쪽 = 고도 · 선회, 오른쪽 = 전후 · 좌우          Mode 1  왼쪽 = 전후 · 선회, 오른쪽 = 고도 · 좌우
   셈 차례       축 값 → 보정(가운데 · 양 끝 · 방향) → 데드존(남은 구간을 0~1 로 다시 편다) → Expo((1-e)x + e·x³) → 스틱 모드
   안전 잠금     드론 조종기의 스로틀은 가운데로 돌아오지 않는다. 꽂자마자 끝까지 내려간 값이 들어오면 추락하듯 내려가므로, 축마다 가운데를 한 번 지난 뒤에야 듣기 시작한다
   표준 단추     A/✕ 궤도 회전 · B/○ 제자리 · Y/△ 표시 숨김 · LB/RB 속도 · LT/RT 와 십자 위아래 짐벌 틸트 · 메뉴 단추 설정 */
(function (root) {
'use strict';
var CH = ['lx', 'ly', 'rx', 'ry', 'tilt'], DEF = { mode: 2, dead: .08, expo: .35 }, HIT = .45;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
function num(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }

/* ═ 1. 곡선 ═ */
function dead(x, d) { var a = Math.abs(x); return a <= d ? 0 : (x < 0 ? -1 : 1) * Math.min(1, (a - d) / (1 - d)); }
function expo(x, e) { return (1 - e) * x + e * x * x * x; }
function shape(x, c) { return expo(dead(cl(x, -1, 1), c.dead), c.expo); }
/* 보정값 하나: a 축 번호, c 가운데, lo · hi 양 끝, s 방향 */
function norm(v, k) { var d = num(v) - k.c, r = d >= 0 ? k.hi - k.c : k.c - k.lo; return cl(d / Math.max(.05, r), -1, 1) * k.s; }

/* ═ 2. 스틱 → 조작 ═ 스틱 값은 위와 오른쪽이 + */
function fly(s, mode) { return mode === 1 ? { fwd: s.ly, turn: s.lx, up: s.ry, side: s.rx, tilt: s.tilt } : { up: s.ly, turn: s.lx, fwd: s.ry, side: s.rx, tilt: s.tilt }; }

/* ═ 3. 무엇이 꽂혔나 ═ */
function kind(p) { var id = String(p.id || '').toLowerCase(); if (/xbox|xinput|045e/.test(id)) return 'xbox'; if (/dualsense|dualshock|playstation|054c|^wireless controller/.test(id)) return 'ps'; return p.mapping === 'standard' ? 'pad' : 'rc'; }
/* 보정 전 어림: 표준이 아닌 배치로 잡힌 게임패드(축 6개, 방아쇠가 축에 섞임), 드론 조종기(에일러론 · 엘리베이터 · 스로틀 · 러더 차례).
   조종기는 스틱이 아니라 기능을 보내므로 스틱 모드와 상관없이 기능에 바로 잇는다 */
function guess(p, k) {
  var n = p.axes.length, q = function (a, s) { return { a: a, c: 0, lo: -1, hi: 1, s: s }; };
  if (k !== 'rc') return n >= 6 ? { lx: q(0, 1), ly: q(1, -1), rx: q(3, 1), ry: q(4, -1) } : n >= 4 ? { lx: q(0, 1), ly: q(1, -1), rx: q(2, 1), ry: q(3, -1) } : null;
  return n >= 4 ? { raw: true, side: q(0, 1), fwd: q(1, 1), up: q(2, 1), turn: q(3, 1) } : null;
}
var STD = { lx: { a: 0, c: 0, lo: -1, hi: 1, s: 1 }, ly: { a: 1, c: 0, lo: -1, hi: 1, s: -1 }, rx: { a: 2, c: 0, lo: -1, hi: 1, s: 1 }, ry: { a: 3, c: 0, lo: -1, hi: 1, s: -1 } };
function good(k) { return !!k && k.a >= 0 && k.a < 32 && k.a % 1 === 0 && ['c', 'lo', 'hi'].every(function (n) { return typeof k[n] === 'number' && Math.abs(k[n]) <= 1.5; }) && k.lo < k.hi && (k.s === 1 || k.s === -1); }

function make(o) {
  o = o || {}; var clock = o.now || function () { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }, C = { mode: DEF.mode, dead: DEF.dead, expo: DEF.expo, cal: {} }, cur = null, prev = [], live = {}, wiz = null, wide = {};
  (function () { var s = null; try { s = o.load && o.load(); } catch (e) {} if (!s || typeof s !== 'object') return; if (s.mode === 1) C.mode = 1; if (s.dead >= 0 && s.dead <= .3) C.dead = +s.dead; if (s.expo >= 0 && s.expo <= .8) C.expo = +s.expo;
    Object.keys(s.cal || {}).slice(-6).forEach(function (id) { var k = s.cal[id]; if (k && ['lx', 'ly', 'rx', 'ry'].every(function (n) { return good(k[n]); }) && (!k.tilt || good(k.tilt))) C.cal[id] = k; }); })();
  function save() { try { if (o.save) o.save(JSON.parse(JSON.stringify(C))); } catch (e) {} }
  function pads() { try { return [].slice.call((o.get || function () { return navigator.getGamepads ? navigator.getGamepads() : []; })() || []).filter(function (p) { return p && p.connected !== false && (p.axes.length >= 4 || p.mapping === 'standard'); }); } catch (e) { return []; } }
  function down(b) { return !!b && (b.pressed || num(b.value) > .5); }
  function busy(p) { return p.buttons.some(down); }
  function map(p) { return C.cal[p.id] || (p.mapping === 'standard' ? STD : guess(p, kind(p))); }

  /* 매 장 한 번. 여러 개가 꽂혀 있으면 지금 쓰던 것, 없으면 마지막으로 단추를 누른 것 */
  function poll() {
    var L = pads(), p = null, i; if (cur) p = L.filter(function (q) { return q.index === cur.index && q.id === cur.id; })[0] || null;
    var hot = L.filter(function (q) { return q !== p && busy(q); })[0]; if (hot && (!p || !busy(p))) p = hot; if (!p) p = L[0] || null;
    var was = cur && { index: cur.index, id: cur.id }, out = { on: !!p, change: null, input: null, press: [], sticks: null };
    if (!p) { if (cur) { out.change = 'off'; cur = null; wiz = null; } return out; }
    if (!was || was.index !== p.index || was.id !== p.id) { cur = { index: p.index, id: p.id }; live = {}; wide = {}; prev = p.buttons.map(down); wiz = null; out.change = 'on'; }
    var k = map(p), std = p.mapping === 'standard'; out.info = { id: p.id, kind: kind(p), std: std, cal: !!C.cal[p.id], known: !!k }; out.sticks = { lx: 0, ly: 0, rx: 0, ry: 0, tilt: 0 };
    for (i = 0; i < p.axes.length; i++) { var w = wide[i] = wide[i] || [1, -1], v = num(p.axes[i]); w[0] = Math.min(w[0], v); w[1] = Math.max(w[1], v); }
    if (wiz) { if (wiz.step === 'done') CH.forEach(function (n) { var q = C.cal[p.id][n]; if (q) out.sticks[n] = norm(p.axes[q.a], q); }); walk(p); out.wiz = wiz && { step: wiz.step, n: STEPS.indexOf(wiz.step), of: STEPS.length, done: wiz.step === 'done', wait: wiz.rest }; out.input = { fwd: 0, side: 0, up: 0, turn: 0, tilt: 0 }; prev = p.buttons.map(down); return out; }
    function read(n) { var q = k && k[n]; if (!q) return 0; var x = norm(p.axes[q.a], q); if (!live[n]) { if (Math.abs(x) < .25) live[n] = 1; else { out.held = true; return 0; } } return x; }
    if (k && k.raw) { var r = { fwd: read('fwd'), side: read('side'), up: read('up'), turn: read('turn'), tilt: 0 }; out.sticks = C.mode === 1 ? { lx: r.turn, ly: r.fwd, rx: r.side, ry: r.up, tilt: 0 } : { lx: r.turn, ly: r.up, rx: r.side, ry: r.fwd, tilt: 0 }; }
    else CH.forEach(function (n) { out.sticks[n] = read(n); });
    if (std) { var b = p.buttons, t = function (n) { return b[n] ? Math.max(num(b[n].value), b[n].pressed ? 1 : 0) : 0; }; out.sticks.tilt = cl(out.sticks.tilt + t(7) - t(6) + t(12) - t(13), -1, 1); [[0, 'orbit'], [1, 'stop'], [3, 'hide'], [4, 'slower'], [5, 'faster'], [9, 'menu']].forEach(function (q) { if (down(b[q[0]]) && !prev[q[0]]) out.press.push(q[1]); }); }
    prev = p.buttons.map(down); var s = {}; CH.forEach(function (n) { s[n] = shape(out.sticks[n], C); }); out.input = fly(s, C.mode); return out;
  }

  /* ═ 4. 보정 ═ 가운데 → 왼쪽 위 → 왼쪽 오른쪽 → 오른쪽 위 → 오른쪽 오른쪽 → 틸트(건너뛸 수 있음) → 끝까지 돌리기
     스틱을 미는 단계는 가장 크게 움직인 축을 스스로 찾고, 가운데로 돌아오면 다음으로 넘어간다 */
  var STEPS = ['center', 'ly', 'lx', 'ry', 'rx', 'tilt', 'range', 'done'];
  function start() { if (!cur) return false; wiz = { step: 'center', c: null, k: {}, lo: [], hi: [], hit: 0, rest: false }; return true; }
  function go(s) { wiz.step = s; wiz.hit = 0; wiz.best = -1; wiz.rest = false; }
  function used(a) { return Object.keys(wiz.k).some(function (n) { return wiz.k[n].a === a; }); }
  function walk(p) {
    wiz.now = p.axes.map(num); if (!wiz.c) return; wiz.now.forEach(function (v, i) { wiz.lo[i] = Math.min(wiz.lo[i], v); wiz.hi[i] = Math.max(wiz.hi[i], v); });
    if (CH.indexOf(wiz.step) < 0) return;
    if (wiz.rest) { var q = wiz.k[wiz.step]; if (wiz.step === 'tilt' || Math.abs(wiz.now[q.a] - q.c) < .2) go(STEPS[STEPS.indexOf(wiz.step) + 1]); return; }
    var b = -1, m = HIT; wiz.now.forEach(function (v, i) { var d = Math.abs(v - wiz.c[i]); if (d > m && !used(i)) { m = d; b = i; } });
    if (b < 0 || b !== wiz.best) { wiz.best = b; wiz.hit = 0; wiz.at = clock(); return; } if (++wiz.hit < 2 || clock() - wiz.at < 150) return;      /* 스친 것이 아니라 0.15초 동안 밀고 있어야 한다 */
    wiz.k[wiz.step] = { a: b, c: wiz.c[b], lo: -1, hi: 1, s: wiz.now[b] > wiz.c[b] ? 1 : -1 }; wiz.rest = true;
  }
  /* 단추로 넘기는 단계: 가운데(지금 값을 가운데로), 틸트(건너뛰기), 끝까지 돌리기(움직인 폭을 양 끝으로) */
  function next() {
    if (!wiz || !wiz.now) return; if (wiz.step === 'center') { wiz.c = wiz.now.slice(); wiz.lo = wiz.now.slice(); wiz.hi = wiz.now.slice(); go('ly'); }
    else if (wiz.step === 'tilt') { if (!wiz.rest) delete wiz.k.tilt; go('range'); }
    else if (wiz.step === 'range') { Object.keys(wiz.k).forEach(function (n) { var k = wiz.k[n], up = wiz.hi[k.a] - k.c, dn = k.c - wiz.lo[k.a], m = Math.max(up, dn); k.hi = k.c + (up > m * .5 ? up : m) * .97; k.lo = k.c - (dn > m * .5 ? dn : m) * .97; }); C.cal[cur.id] = wiz.k; var ids = Object.keys(C.cal); if (ids.length > 6) delete C.cal[ids[0]]; save(); live = {}; go('done'); }
    else if (wiz.step === 'done') wiz = null;
  }
  return { poll: poll, config: function () { return { mode: C.mode, dead: C.dead, expo: C.expo }; },
    set: function (n) { if (n.mode === 1 || n.mode === 2) C.mode = n.mode; if (n.dead != null) C.dead = cl(+n.dead || 0, 0, .3); if (n.expo != null) C.expo = cl(+n.expo || 0, 0, .8); save(); },
    calibrate: start, next: next, cancel: function () { wiz = null; live = {}; }, calibrating: function () { return !!wiz; }, reset: function () { C.mode = DEF.mode; C.dead = DEF.dead; C.expo = DEF.expo; if (cur) delete C.cal[cur.id]; live = {}; save(); } };
}
var API = { version: '1.0', make: make, dead: dead, expo: expo, shape: shape, fly: fly, kind: kind, defaults: DEF };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.USAN_DRONE_PAD = API;
})(typeof window !== 'undefined' ? window : globalThis);
