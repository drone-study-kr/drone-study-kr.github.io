/* 우산노트 · USAN_DRONE 비행 셈 v1.0 (2027-01-02) — 설계는 docs/USAN_DRONE.md
   · 사람이 직접 모는 자유 비행이다. 정해 둔 길을 따라가는 FPV(assets/usan-world/camera.js 의 fpv)와 섞지 않는다: 이 파일은 길(keys)을 받지 않고, FPV 는 조작을 받지 않는다
   · 그래픽 라이브러리와 화면을 모른다. 어디를 나는지는 세계(world)가 답한다. 그래서 브라우저 없이 시험할 수 있다: node scripts/test_drone.js
   · 단위는 m · 초 · 라디안. yaw 0 = 북, 시계 방향. tilt 는 짐벌 각(0 수평, 아래가 음수)

   세계가 답할 것   world = {
     min                 땅에서 떨어질 가장 작은 높이(m). 2 보다 작게 적어도 2 로 본다
     move(pos, e, n)     동쪽으로 e, 북쪽으로 n 만큼 옮긴 새 자리 { …, alt 그대로, turn 옮기며 틀어진 방위(없으면 0) }
     ground(pos)         그 자리 땅의 해발(m)
     pace(pos)           그 자리에서 빠르기에 곱하는 값(지구본처럼 높이에 비례해 빨라지는 곳)
     limit(pos, v)       가장자리와 천장. v = { e, n, u } 를 줄여 준다
     offset(pos, to)     pos 에서 to 까지 { e, n, u }(m)
   } */
(function (root) {
'use strict';
var RAD = Math.PI / 180, TAU = Math.PI * 2, FLOOR = 2;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
function near(a, ref) { return a - Math.round((a - ref) / TAU) * TAU; }

/* ═ 1. 속도 3단 ═ v 앞뒤 · 옆 m/초, climb 오르내림 m/초, turn 선회 도/초, tilt 짐벌 도/초, soft 멎고 떠나는 데 걸리는 시간(초), ring 궤도 회전 도/초 */
var TIERS = {
  cine:  { v: 14,  climb: 6,  turn: 20, tilt: 14, soft: .95, ring: 3 },
  std:   { v: 42,  climb: 16, turn: 42, tilt: 30, soft: .50, ring: 6 },
  sport: { v: 120, climb: 44, turn: 72, tilt: 46, soft: .28, ring: 12 }
};
var TILT = [-89 * RAD, 30 * RAD];

/* ═ 2. Smooth Damping ═ 넘치지 않고 멎는 용수철(임계 감쇠)의 정확한 풀이라, 30장이든 120장이든 같은 길을 난다 */
function damp(o, k, to, soft, dt) {
  var w = 2 / Math.max(1e-4, soft), q = o['_' + k] || 0, x = o[k] - to, e = Math.exp(-w * dt), t = (q + w * x) * dt;
  o[k] = to + (x + t) * e; o['_' + k] = (q - w * t) * e; return o[k];
}

/* ═ 3. 땅 ═ 한 점만 재면 벼랑 모서리가 화면을 뚫는다. 둘레 1.5m 까지 가장 높은 곳을 땅으로 본다 */
var RING = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]];
function floorAt(W, pos) { var h = -1e9, i; for (i = 0; i < RING.length; i++) h = Math.max(h, W.ground(i ? W.move(pos, RING[i][0], RING[i][1]) : pos)); return h + Math.max(FLOOR, W.min || 0); }

function make(W, at, o) {
  o = o || {};
  var S = { pos: Object.assign({}, at), yaw: o.yaw || 0, tilt: cl(o.tilt || 0, TILT[0], TILT[1]), roll: 0, e: 0, n: 0, u: 0, ry: 0, rt: 0, ly: 0, lt: 0 }, tier = TIERS[o.tier] ? o.tier : 'std', ring = null, auto = null, calm = !!o.calm;
  S.pos.alt = Math.max(S.pos.alt, floorAt(W, S.pos));

  /* 한 걸음. I = { fwd, side, up, turn, tilt } 는 -1 ~ 1, dragYaw · dragTilt 는 이번 장에 끈 각(라디안) */
  function step(dt, I) {
    dt = cl(dt, 0, .25); var n = Math.max(1, Math.ceil(dt / (1 / 60) - 1e-6)), i;
    S.ly += I.dragYaw || 0; S.lt += I.dragTilt || 0;
    for (i = 0; i < n; i++) tick(dt / n, I);
    return S;
  }
  function tick(dt, I) {
    var T = TIERS[tier], m = W.pace ? W.pace(S.pos) : 1, v = { e: 0, n: 0, u: 0 }, k, soft = T.soft;
    if (ring && Math.max(Math.abs(I.fwd || 0), Math.abs(I.side || 0), Math.abs(I.turn || 0)) > .25) ring = null;      /* 직접 몰기 시작하면 궤도에서 벗어난다 */
    if (auto && (Math.abs(I.up || 0) + Math.abs(I.tilt || 0) > .1 || I.dragTilt)) auto = null;
    /* 끌기는 손가락을 바로 따라가되 0.07초에 걸쳐 스며든다 */
    k = 1 - Math.exp(-dt / .07); var dy = S.ly * k, dt2 = S.lt * k; S.ly -= dy; S.lt -= dt2;

    if (ring) orbit(dt, I, T, m, v, dy, dt2);
    else {
      damp(S, 'ry', (I.turn || 0) * T.turn * RAD, soft * .7, dt); S.yaw += S.ry * dt + dy;
      damp(S, 'rt', (I.tilt || 0) * T.tilt * RAD, soft * .7, dt); S.tilt += S.rt * dt + dt2;
      if (S.tilt < TILT[0] || S.tilt > TILT[1]) { S.tilt = cl(S.tilt, TILT[0], TILT[1]); S.rt = S._rt = 0; }
      /* 비스듬히 밀어도 더 빨라지지 않는다 */
      var f = I.fwd || 0, s = I.side || 0, q = Math.max(1, Math.hypot(f, s)), c = Math.cos(S.yaw), d = Math.sin(S.yaw);
      v.e = (f * d + s * c) / q * T.v * m; v.n = (f * c - s * d) / q * T.v * m; v.u = (I.up || 0) * T.climb * m;
      if (auto) { var g = auto.alt - S.pos.alt; v.u = cl(g * .9, -Math.abs(g) * 1.2, Math.abs(g) * 1.2); damp(S, 'tilt', auto.tilt, .8, dt); if (Math.abs(g) < Math.abs(auto.alt) * .004 && Math.abs(S.tilt - auto.tilt) < .006) auto = null; }
    }
    damp(S, 'e', v.e, soft, dt); damp(S, 'n', v.n, soft, dt); damp(S, 'u', v.u, soft, dt);
    if (W.limit) W.limit(S.pos, S);
    shun(T, m);
    var to = W.move(S.pos, S.e * dt, S.n * dt); S.yaw += to.turn || 0; to.alt = S.pos.alt + S.u * dt; S.pos = to;
    /* 마지막 보증: 어떤 경우에도 땅에서 2m 아래로 내려가지 않는다 */
    var lo = floorAt(W, S.pos); if (S.pos.alt < lo) { S.pos.alt = lo; if (S.u < 0) S.u = S._u = 0; }
    S.yaw = ((S.yaw % TAU) + TAU) % TAU; if (ring) ring.yaw = near(ring.yaw, S.yaw);
    damp(S, 'roll', calm ? 0 : cl(S.ry * .05 * Math.min(1, Math.hypot(S.e, S.n) / (T.v * m)), -3 * RAD, 3 * RAD), .5, dt);
  }
  /* 앞을 1.8초 내다보고 미리 솟는다. 오르막이 너무 가파르면 그만큼 앞으로 나아가는 빠르기를 줄인다 */
  function shun(T, m) {
    var h = Math.hypot(S.e, S.n), need = -1e9, t, i, AHEAD = [.2, .5, 1, 1.8]; if (h < .01 && S.u >= 0) return;
    for (i = 0; i < 4; i++) { t = AHEAD[i]; need = Math.max(need, (floorAt(W, W.move(S.pos, S.e * t, S.n * t)) + Math.min(6, h * .05) * Math.min(1, t) - S.pos.alt) / t); }
    if (need <= S.u) return; var top = Math.max(T.climb * m * 1.5, h * 1.1); if (need > top) { var k = Math.max(.02, top / need); S.e *= k; S.n *= k; S._e = (S._e || 0) * k; S._n = (S._n || 0) * k; need = top; }
    S.u = need; if ((S._u || 0) < 0) S._u = 0;
  }

  /* ═ 4. POI 궤도 회전 ═ 지금 거리와 높이를 그대로 잡고 돈다. 너무 가까우면 물러나고, 도는 길에 봉우리가 있으면 먼저 그 위로 오른다 */
  function start(p) {
    var a = W.offset(S.pos, p), d = Math.hypot(a.e, a.n), R = cl(d, p.near || 60, p.far || 1e9), hi = -1e9, i, c = W.move(S.pos, a.e, a.n);
    for (i = 0; i < 48; i++) { var q = i / 48 * TAU; hi = Math.max(hi, W.ground(W.move(c, Math.sin(q) * R, Math.cos(q) * R))); }
    ring = { p: p, R: R, alt: Math.max(S.pos.alt, hi + Math.max(W.min || 0, p.clear || 40)), dir: p.dir || 1, yaw: S.yaw, oy: 0, ot: 0 }; auto = null; return ring;
  }
  function orbit(dt, I, T, m, v, dy, dt2) {
    var a = W.offset(S.pos, ring.p), d = Math.max(1e-6, Math.hypot(a.e, a.n)), x = a.e / d, y = a.n / d, w = T.ring * (calm ? .5 : 1) * RAD * ring.dir, pull = cl((d - ring.R) * .6, -ring.R * .25, ring.R * .25);
    /* 아직 높이를 얻는 중이면 천천히 돈다 */
    ring.alt += (I.up || 0) * T.climb * m * dt * 2; ring.alt = Math.max(ring.alt, floorAt(W, S.pos)); var g = ring.alt - S.pos.alt, slow = 1 / (1 + Math.max(0, g) / (ring.R * .15));
    v.e = x * pull - y * w * d * slow; v.n = y * pull + x * w * d * slow;   /* 위에서 보아 시계 방향 */
     v.u = cl(g * .7, -ring.R * .12, ring.R * .12);
    /* 짐벌은 늘 그곳을 본다. 끌면 그만큼 비켜 본다 */
    ring.oy = cl(ring.oy + dy, -.6, .6); ring.ot = cl(ring.ot + dt2, -.5, .5); var lag = .7, q = { yaw: near(S.yaw, ring.yaw), _yaw: ring.vy || 0, tilt: S.tilt, _tilt: ring.vt || 0 }, want = near(Math.atan2(a.e, a.n) + ring.oy, q.yaw);
    damp(q, 'yaw', want + w * slow * lag, lag, dt); damp(q, 'tilt', cl(Math.atan2(a.u, d) + ring.ot, TILT[0], TILT[1]), lag, dt);
    S.ry = q._yaw; S.rt = 0; S._ry = S._rt = 0; S.yaw = ring.yaw = q.yaw; S.tilt = q.tilt; ring.vy = q._yaw; ring.vt = q._tilt;
  }

  return { s: S, step: step, orbit: function (p) { if (!p) { ring = null; return null; } return start(p); }, orbiting: function () { return ring; }, ease: function (alt, tilt) { auto = { alt: alt, tilt: tilt }; if (calm) { S.pos.alt = Math.max(alt, floorAt(W, S.pos)); S.tilt = tilt; auto = null; } },
    tier: function (t) { if (TIERS[t]) tier = t; return tier; }, stop: function () { S.e = S.n = S.u = S.ry = S.rt = S._e = S._n = S._u = S._ry = S._rt = S.ly = S.lt = 0; ring = auto = null; }, agl: function () { return S.pos.alt - W.ground(S.pos); }, heading: function () { return S.yaw / RAD; }, speed: function () { return Math.hypot(S.e, S.n, S.u); } };
}

var API = { version: '1.0', FLOOR: FLOOR, tiers: TIERS, damp: damp, make: make, floorAt: floorAt, RAD: RAD };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.USAN_DRONE_FLIGHT = API;
})(typeof window !== 'undefined' ? window : globalThis);
