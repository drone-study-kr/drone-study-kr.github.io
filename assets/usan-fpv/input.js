/* 우산노트 · USAN FPV ENGINE v1.0 · 입력 (2027-01-02) — 키보드 · 마우스 · 듀얼 가상 조이스틱 · 게임패드 · FPV 조종기를 한 가지 모양으로
   엔진이 받는 값  { x 옆, y 앞뒤, lift 오르내리기, lookX · lookY 시선(스틱, -1~1), dx · dy 시선(마우스·손가락, 라디안), roll, boost, act, actDown, source }
   키보드  W A S D · 방향키 이동 · Q/E 내려가기/올라가기 · Shift 빠르게 · Space 모드마다 정해진 동작 · 마우스 끌기 시선(lock() 을 부르면 커서를 숨기고 돌린다) · 휠 비행 속도
   스틱    걷기·탈것·범선: 왼쪽 = 이동, 오른쪽 = 시선
           비행·우주·잠수함(드론 조종법): Mode 2 = 왼쪽 세로 상승·하강, 왼쪽 가로 회전 / 오른쪽 세로 전진·후진, 오른쪽 가로 좌우
                                           Mode 1 = 두 스틱의 세로축이 서로 바뀐다(왼쪽 세로 전진·후진, 오른쪽 세로 상승·하강). 가로축은 같다
   게임패드  A·✕ = Space, L3 또는 LB = 빠르게, LT/RT = 카메라 아래/위(드론 조종법), 십자 좌우 = 기울기, X·□ = 가운데 핀 누르기, Y·△ = 다음 모드, Start = FPV 켜기/끄기
   조종기  브라우저가 '표준'으로 알아보지 못하는 장치(mapping !== 'standard', 축 4개 이상)는 채널 차례 AETR(1 좌우 2 앞뒤 3 상승 4 회전)로 읽는다. 차례가 다르면 set('rc', 'TAER'), 방향이 거꾸로면 set('rcFlip', [1, -1, 1, 1])
           송신기가 이미 Mode 1 로 맞춰져 있으면 여기서는 Mode 2(그대로)로 둔다: 송신기가 채널을 바꿔서 보내기 때문이다
           연결한 뒤 스로틀을 가운데로 한 번 지나기 전에는 오르내리지 않는다(맨 아래에 둔 채 연결해도 떨어지지 않게) */
(function (root) {
'use strict';
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
/* 데드존 안은 0, 밖은 0 부터 다시 편다. 스틱은 두 축을 함께 보고(대각선이 걸리지 않게), 채널은 축마다 본다 */
function dead1(v, d) { var a = Math.abs(v); return a <= d ? 0 : Math.sign(v) * Math.min(1, (a - d) / (1 - d)); }
function dead2(x, y, d) { var l = Math.hypot(x, y); if (l <= d) return [0, 0]; var k = Math.min(1, (l - d) / (1 - d)) / l; return [x * k, y * k]; }
/* Expo: 가운데를 무디게, 끝은 그대로 */
function expo(v, e) { return (1 - e) * v + e * v * v * v; }
function drone(mode, opt) { return mode === 'FLIGHT' || mode === 'SPACE' || mode === 'VOYAGE' && opt && opt.craft === 'submarine'; }
/* 두 스틱 → 엔진의 값. L·R = [가로, 세로(위가 +)] */
function sticks(I, L, R, isDrone, tx) {
  if (!isDrone) { I.x += L[0]; I.y += L[1]; I.lookX += R[0]; I.lookY += R[1]; return I; }
  I.lookX += L[0]; I.x += R[0]; if (tx === 1) { I.y += L[1]; I.lift += R[1]; } else { I.lift += L[1]; I.y += R[1]; } return I;
}

function input(el, o) {
  var D = document, W = window, C = Object.assign({ tx: 2, dead: .12, rcDead: .03, expo: .35, sense: 1, invert: false, touch: 'auto', rc: 'AETR', rcFlip: [1, 1, 1, 1], host: el.parentNode }, o), off = [], key = {}, dx = 0, dy = 0, wheel = 0, drag = null, moved = 0, actWas = false, padWas = [], pad = null, rcReady = false, src = 'none', hidden = false, stick = null, on = true, listen = {};
  function hear(t, n, f, p) { t.addEventListener(n, f, p); off.push(function () { t.removeEventListener(n, f, p); }); }
  function say(n, e) { (listen[n] || []).forEach(function (f) { f(e); }); }
  function typing(e) { var t = e.target; return t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t && t.isContentEditable; }

  /* ── 키보드 · 마우스 ── */
  var USE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, KeyQ: 1, KeyE: 1, ShiftLeft: 1, ShiftRight: 1, Space: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
  hear(W, 'keydown', function (e) { if (!on || typing(e) || e.ctrlKey || e.metaKey || e.altKey || !USE[e.code]) return; if (e.code === 'Space' && e.target.tagName === 'BUTTON') return; key[e.code] = true; src = 'keyboard'; e.preventDefault(); });
  hear(W, 'keyup', function (e) { key[e.code] = false; }); hear(W, 'blur', function () { key = {}; drag = null; }); hear(D, 'visibilitychange', function () { if (D.hidden) { key = {}; drag = null; } });
  function K(a, b) { return key[a] || key[b] ? 1 : 0; }
  function turn(x, y) { var k = .0026 * C.sense; dx += x * k; dy -= y * k * (C.invert ? -1 : 1); }
  hear(el, 'pointerdown', function (e) { if (!on || e.button > 0 || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }; moved = 0; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
  hear(el, 'pointermove', function (e) { if (!drag || e.pointerId !== drag.id || D.pointerLockElement === el) return; var x = e.clientX - drag.x, y = e.clientY - drag.y; moved += Math.abs(x) + Math.abs(y); drag.x = e.clientX; drag.y = e.clientY; var k = drag.touch ? 1.7 : 1; turn(x * k, y * k); src = drag.touch ? 'touch' : 'mouse'; });
  function up(e) { if (!drag || e.pointerId !== drag.id) return; drag = null; if (e.type === 'pointerup' && moved < 8) { var b = el.getBoundingClientRect(), lock = D.pointerLockElement === el; say('tap', lock ? { x: 0, y: 0 } : { x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }); } }
  hear(el, 'pointerup', up); hear(el, 'pointercancel', up);
  hear(D, 'mousemove', function (e) { if (on && D.pointerLockElement === el) { turn(e.movementX, e.movementY); src = 'mouse'; } });
  hear(el, 'wheel', function (e) { if (!on) return; wheel += e.deltaY < 0 ? 1 : -1; e.preventDefault(); }, { passive: false });

  /* ── 듀얼 가상 조이스틱 ── 손가락을 댄 자리가 가운데가 된다. 자리는 CSS 가 정한다(서명 위) */
  function make(side) {
    var b = D.createElement('div'), n = D.createElement('i'), t = D.createElement('span'), s = { v: [0, 0], id: null }; b.className = 'ufpv-stick ufpv-' + side; b.setAttribute('aria-hidden', 'true'); b.appendChild(n); b.appendChild(t); C.host.appendChild(b); s.el = b; s.cap = t;
    function at(e) { var r = b.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - s.cx) / (R * .78), y = (e.clientY - s.cy) / (R * .78), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } s.v[0] = x; s.v[1] = -y; n.style.transform = 'translate(' + (x * R * .6).toFixed(1) + 'px,' + (y * R * .6).toFixed(1) + 'px)'; src = 'touch'; }
    function end(e) { if (e.pointerId !== s.id) return; s.id = null; s.v[0] = s.v[1] = 0; n.style.transform = ''; b.classList.remove('on'); }
    hear(b, 'pointerdown', function (e) { if (s.id !== null) return; s.id = e.pointerId; var r = b.getBoundingClientRect(), m = r.width * .18; s.cx = cl(e.clientX, r.left + r.width / 2 - m, r.left + r.width / 2 + m); s.cy = cl(e.clientY, r.top + r.height / 2 - m, r.top + r.height / 2 + m); b.setPointerCapture(s.id); b.classList.add('on'); at(e); e.preventDefault(); });
    hear(b, 'pointermove', function (e) { if (e.pointerId === s.id) at(e); }); hear(b, 'pointerup', end); hear(b, 'pointercancel', end); hear(b, 'lostpointercapture', end); return s;
  }
  function touchy() { return C.touch === true || C.touch === 'auto' && W.matchMedia('(pointer:coarse)').matches; }
  function seat() { var want = touchy() && on; if (want && !stick) stick = { l: make('l'), r: make('r') }; if (stick) { var h = !want || !!pad; if (h !== hidden || !stick.seen) { hidden = h; stick.seen = true; [stick.l, stick.r].forEach(function (s) { s.el.classList.toggle('off', h); if (h) { s.v[0] = s.v[1] = 0; } }); } } }

  /* ── 게임패드 · 조종기 ── */
  function find() { var L = [], i; try { L = W.navigator.getGamepads ? W.navigator.getGamepads() : []; } catch (e) { return null; } var best = null; for (i = 0; i < L.length; i++) { var g = L[i]; if (g && g.connected !== false && g.axes.length >= 2 && (!best || g.timestamp > best.timestamp)) best = g; } return best; }
  function kind(g) { return g.mapping === 'standard' ? 'gamepad' : g.axes.length >= 4 ? 'rc' : 'gamepad'; }
  function plug() { var g = find(), id = g ? g.index + g.id : null, was = pad; if ((was && was.key) === id) return g; pad = g ? { key: id, id: g.id, kind: kind(g) } : null; padWas = []; rcReady = false; if (pad && pad.kind === 'rc') pad.start = true; seat(); say('device', pad ? { connected: true, kind: pad.kind, id: pad.id } : { connected: false }); return g; }
  hear(W, 'gamepadconnected', plug); hear(W, 'gamepaddisconnected', plug);
  function readPad(g, I, isDrone) {
    var e = C.expo, L, R, a = g.axes, i;
    if (pad.kind === 'rc') {
      var ch = {}, F = C.rcFlip; C.rc.split('').forEach(function (n, i) { ch[n] = expo(dead1(cl((a[i] || 0) * (F[i] || 1), -1, 1), C.rcDead), e); }); if (!rcReady && Math.abs(ch.T) < .12) rcReady = true; if (!rcReady) ch.T = 0;
      L = [ch.R, ch.T]; R = [ch.A, ch.E]; if (!isDrone) { L = [ch.A, ch.E]; R = [ch.R, ch.T * .6]; } sticks(I, L, R, isDrone, C.tx);
      for (i = 0; i < Math.min(4, g.buttons.length); i++) padWas[i] = g.buttons[i].pressed; if (Math.abs(ch.R) + Math.abs(ch.T) + Math.abs(ch.A) + Math.abs(ch.E) > .02) src = 'rc'; return;
    }
    L = dead2(a[0] || 0, -(a[1] || 0), C.dead); R = dead2(a[2] || 0, -(a[3] || 0), C.dead); L = L.map(function (v) { return expo(v, e); }); R = R.map(function (v) { return expo(v, e); }); sticks(I, L, [R[0], R[1] * (!isDrone && C.invert ? -1 : 1)], isDrone, C.tx);
    function B(i) { return g.buttons[i] ? g.buttons[i].value || (g.buttons[i].pressed ? 1 : 0) : 0; } function hit(i) { var v = B(i) > .5, was = padWas[i]; padWas[i] = v; return v && !was; }
    if (isDrone) I.lookY += B(7) - B(6); I.roll += B(15) - B(14); if (B(0) > .5) I.act = true; if (B(10) > .5 || B(4) > .5) I.boost = true; if (hit(2)) say('tap', { x: 0, y: 0 }); if (hit(3)) say('next', {}); if (hit(9)) say('toggle', {});
    if (Math.abs(L[0]) + Math.abs(L[1]) + Math.abs(R[0]) + Math.abs(R[1]) > .02 || I.act) src = 'gamepad';
  }

  var I = {};
  var api = { config: C,
    read: function (mode, opt) {
      var d = drone(mode, opt), g = plug(); I.x = K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'); I.y = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown'); I.lift = K('KeyE') - K('KeyQ'); I.lookX = I.lookY = I.roll = 0; I.boost = !!K('ShiftLeft', 'ShiftRight'); I.act = !!key.Space; I.dx = dx; I.dy = dy; dx = dy = 0;
      var l = Math.hypot(I.x, I.y); if (l > 1) { I.x /= l; I.y /= l; }
      if (stick && !hidden) { var e = C.expo * .6; sticks(I, stick.l.v.map(function (v) { return expo(dead1(v, .08), e); }), stick.r.v.map(function (v) { return expo(dead1(v, .08), e); }), d, C.tx); /* 걷기·탈것에서 왼쪽 스틱을 끝까지 밀면 빠르게 */ if (!d && Math.hypot(stick.l.v[0], stick.l.v[1]) > .97) I.boost = true; }
      if (g) readPad(g, I, d); ['x', 'y', 'lift', 'lookX', 'lookY', 'roll'].forEach(function (k) { I[k] = cl(I[k], -1, 1); }); I.actDown = I.act && !actWas; actWas = I.act; I.wheel = wheel; wheel = 0; I.source = src; return I;
    },
    on: function (n, f) { (listen[n] = listen[n] || []).push(f); return api; }, set: function (k, v) { if (!(k in C)) throw new Error('USAN_FPV: 없는 입력 설정 ' + k); if (k === 'tx' && v !== 1 && v !== 2) throw new Error('USAN_FPV: 조종 방식은 1 또는 2 입니다'); if (k === 'rc' && v.split('').sort().join('') !== 'AERT') throw new Error('USAN_FPV: 채널 차례는 A E T R 네 글자입니다'); C[k] = v; seat(); return api; },
    enable: function (v) { on = v; key = {}; drag = null; dx = dy = 0; seat(); }, lock: function () { if (el.requestPointerLock) { var p = el.requestPointerLock(); if (p && p.catch) p.catch(function () {}); } }, device: function () { return pad && { kind: pad.kind, id: pad.id }; }, touchVisible: function () { return !!stick && !hidden; }, scheme: drone,
    /* 스틱 밑의 짧은 글: fn(드론 조종법인지, 1|2) → [왼쪽, 오른쪽] */ captions: function (a) { if (stick) { stick.l.cap.textContent = a[0]; stick.r.cap.textContent = a[1]; } }, press: function (v) { key.Space = v; }, run: function (v) { key.ShiftLeft = v; },
    dispose: function () { off.forEach(function (f) { f(); }); if (stick) { stick.l.el.remove(); stick.r.el.remove(); } } };
  seat(); return api;
}
input.math = { dead1: dead1, dead2: dead2, expo: expo, sticks: sticks, drone: drone };
if (typeof module !== 'undefined' && module.exports) module.exports = input; else (root.USAN_FPV_PARTS = root.USAN_FPV_PARTS || {}).input = input;
})(typeof window !== 'undefined' ? window : globalThis);
