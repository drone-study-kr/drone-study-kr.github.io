/* 우산노트 · USAN_DRONE 비행 셈 v1.1 (2027-01-02) — 설계는 docs/USAN_DRONE.md
   · 사람이 직접 모는 자유 비행이다. 정해 둔 길을 따라가는 FPV(assets/usan-world/camera.js 의 fpv)와 섞지 않는다: 이 파일은 길(keys)을 받지 않고, FPV 는 조작을 받지 않는다
   · 그래픽 라이브러리와 화면을 모른다. 어디를 나는지는 세계(world)가 답한다. 그래서 브라우저 없이 시험할 수 있다: node scripts/test_drone.js
   · 비행 모드 둘. F(안정화, 기본): 스틱이 속도를 정하고 놓으면 수평으로 제자리에 멎는다. M(매뉴얼 · Acro): 스틱이 도는 빠르기(각속도)와 추력을 정하고, 놓아도 기운 채로 있다
   · 단위는 m · 초 · 라디안. yaw 0 = 북, 시계 방향. tilt 는 짐벌 각(0 수평, 아래가 음수)

   세계가 답할 것   world = {
     min                 땅에서 떨어질 가장 작은 높이(m). 2 보다 작게 적어도 2 로 본다
     move(pos, e, n)     동쪽으로 e, 북쪽으로 n 만큼 옮긴 새 자리 { …, alt 그대로, turn 옮기며 틀어진 방위(없으면 0) }
     ground(pos)         그 자리 땅의 해발(m)
     pace(pos)           그 자리에서 빠르기에 곱하는 값(지구본처럼 높이에 비례해 빨라지는 곳)
     limit(pos, v)       가장자리와 천장. v = { e, n, u } 를 줄여 준다
     offset(pos, to)     pos 에서 to 까지 { e, n, u }(m)
     unit(pos)           M 모드에서 1m 로 칠 길이. 없으면 1(실제 크기). 지구본처럼 줄여 놓은 세계만 답한다
     mount(pos)          M 모드에서 카메라를 달 각. 없으면 위로 12도. 지구본 상공은 지평선이 한참 아래에 있다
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
/* M 모드. roll 은 롤 · 피치, yaw 는 요(도/초), lift 는 스로틀을 끝까지 올렸을 때의 추력(중력의 배수). 스로틀 가운데 = 1배(수평이면 그 높이에 머묾), 끝까지 내리면 0
   공기 저항은 수평으로 기울여 날 때 위 표의 v 근처에서 맞서도록 잡는다. MOUNT 는 기체에 단 카메라가 위를 보는 각 */
var ACRO = { cine: { roll: 90, yaw: 60, lift: 2 }, std: { roll: 180, yaw: 100, lift: 2.8 }, sport: { roll: 320, yaw: 160, lift: 4 } }, G = 9.81, MOUNT = 12 * RAD, LENS = [-75 * RAD, 60 * RAD];

/* ═ 2. Smooth Damping ═ 넘치지 않고 멎는 용수철(임계 감쇠)의 정확한 풀이라, 30장이든 120장이든 같은 길을 난다 */
function damp(o, k, to, soft, dt) {
  var w = 2 / Math.max(1e-4, soft), q = o['_' + k] || 0, x = o[k] - to, e = Math.exp(-w * dt), t = (q + w * x) * dt;
  o[k] = to + (x + t) * e; o['_' + k] = (q - w * t) * e; return o[k];
}

/* ═ 3. 땅 ═ 한 점만 재면 벼랑 모서리가 화면을 뚫는다. 둘레 1.5m 까지 가장 높은 곳을 땅으로 본다 */
var RING = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]];
function floorAt(W, pos) { var h = -1e9, i; for (i = 0; i < RING.length; i++) h = Math.max(h, W.ground(i ? W.move(pos, RING[i][0], RING[i][1]) : pos)); return h + Math.max(FLOOR, W.min || 0); }

/* 벡터 [동, 북, 위]. spin 은 v 를 축 k 둘레로 a 만큼(오른손) 돌린다 */
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function unit(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function spin(v, k, a) { var c = Math.cos(a), s = Math.sin(a), x = cross(k, v), q = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * q, v[1] * c + x[1] * s + k[1] * q, v[2] * c + x[2] * s + k[2] * q]; }

function make(W, at, o) {
  o = o || {};
  var S = { pos: Object.assign({}, at), yaw: o.yaw || 0, tilt: cl(o.tilt || 0, TILT[0], TILT[1]), roll: 0, e: 0, n: 0, u: 0, ry: 0, rt: 0, ly: 0, lt: 0 }, tier = TIERS[o.tier] ? o.tier : 'std', ring = null, auto = null, calm = !!o.calm;
  /* M 모드: B 기체(앞 f · 위 u · 도는 빠르기), aid 스스로 수평을 잡는 동안의 까닭. S.att 는 카메라의 앞 · 위이고 F 에서는 null */
  var acro = o.fly === 'M', guard = o.guard !== false, B = null, aid = null, held = false; S.att = null; S.bank = 0;
  S.pos.alt = Math.max(S.pos.alt, floorAt(W, S.pos));

  /* 한 걸음. I = { fwd, side, up, turn, tilt } 는 -1 ~ 1, dragYaw · dragTilt 는 이번 장에 끈 각(라디안) */
  function step(dt, I) {
    dt = cl(dt, 0, .25); var n = Math.max(1, Math.ceil(dt / (1 / 60) - 1e-6)), i;
    S.ly += I.dragYaw || 0; S.lt += I.dragTilt || 0;
    for (i = 0; i < n; i++) tick(dt / n, I);
    return S;
  }
  function tick(dt, I) {
    if (B || acro) { if (acro && !B && auto && !held && Math.max(Math.abs(I.fwd || 0), Math.abs(I.side || 0), Math.abs(I.turn || 0), Math.abs(I.up || 0), Math.abs(I.tilt || 0), Math.abs(I.dragYaw || 0), Math.abs(I.dragTilt || 0)) > .05) auto = null; if (B || !auto) return manual(dt, I); }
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

  /* ═ M 모드 ═ 몸이 기운 쪽으로 민다. 앞 스틱 = 기수 내림, 옆 = 오른쪽 롤, 선회 = 요, 오르내림 = 스로틀 */
  function body() { var y = S.yaw; B = { f: [Math.sin(y), Math.cos(y), 0], u: [0, 0, 1], p: 0, r: 0, y: 0, cam: S.tilt, to: W.mount ? W.mount(S.pos) : MOUNT, lean: S.roll, w: 0 }; ring = auto = null; }
  function manual(dt, I) {
    if (!B) body(); if (!(dt > 0)) { look(); return; }      /* 간격이 0 인 장(같은 시각에 두 번 그림)에서는 움직이지 않는다 */
    var T = TIERS[tier], A = ACRO[tier], big = !!W.unit, m = big ? W.unit(S.pos) : 1, z = [0, 0, 1], go = S, k, lo;
    k = 1 - Math.exp(-dt / .07); var dy = S.ly * k, dt2 = S.lt * k; S.ly -= dy; S.lt -= dt2;
    if (held && !aid) aid = { why: 'hold', t: 0 };
    if (!aid && guard && !big && falling()) aid = { why: 'guard', t: 0 };
    if (aid) {
      /* 수평 잡기: 가장 짧은 쪽으로 몸을 세운다. 까닭이 F 면 세운 뒤 F 로 넘기고, 나머지는 조종을 돌려준다 */
      aid.t += dt; B.p = B.r = B.y = 0; var a = Math.acos(cl(B.u[2], -1, 1)), x = cross(B.u, z); x = dot(x, x) < 1e-8 ? B.f : unit(x); B.w += (Math.min(a / .16, 7) - B.w) * (1 - Math.exp(-dt / .06)); var q = Math.min(a, B.w * dt); B.u = unit(spin(B.u, x, q)); B.f = spin(B.f, x, q);
      var home = aid.why === 'F' ? cl(B.cam, TILT[0], TILT[1]) : B.to; B.cam += (home - B.cam) * (1 - Math.exp(-dt / .2));
      var H = S.pos.alt - floorAt(W, S.pos), safe = Math.min(12, T.climb); damp(S, 'e', aid.why === 'guard' ? S.e * .9 : 0, .45, dt); damp(S, 'n', aid.why === 'guard' ? S.n * .9 : 0, .45, dt); damp(S, 'u', aid.why === 'guard' && H < 12 ? safe : 0, .3, dt);
      if (W.limit) W.limit(S.pos, S); shun(T, m);
      if (!held && a < .01 && (aid.why === 'F' ? Math.abs(home - B.cam) < .003 : aid.why === 'guard' ? H > 8 && aid.t > .5 : Math.hypot(S.e, S.n, S.u) < m * .5)) { if (aid.why === 'F') { aid = null; level(); S._e = S._n = S._u = 0; return; } aid = null; B.w = 0; S._e = S._n = S._u = 0; }
    } else {
      var R = A.roll * RAD * (calm ? .5 : 1), Y = A.yaw * RAD * (calm ? .5 : 1), e = 1 - Math.exp(-dt / .05), side = cross(B.f, B.u), d;
      B.p += ((I.fwd || 0) * R - B.p) * e; B.r += ((I.side || 0) * R - B.r) * e; B.y += ((I.turn || 0) * Y - B.y) * e;
      /* 세 축을 한꺼번에: 오른쪽 축 둘레로 -피치, 앞 축 둘레로 롤, 위 축 둘레로 -요(시계 방향이 +) */
      var g = [0, 1, 2].map(function (i) { return -side[i] * B.p + B.f[i] * B.r - B.u[i] * (B.y + dy / dt); }), n = Math.sqrt(dot(g, g)); if (n > 1e-9) { g = unit(g); B.f = spin(B.f, g, n * dt); B.u = spin(B.u, g, n * dt); }
      B.to = cl(B.to + (I.tilt || 0) * T.tilt * RAD * dt + dt2, LENS[0], LENS[1]); B.cam += (B.to - B.cam) * (1 - Math.exp(-dt / .25));
      var up = I.up || 0, th = up < 0 ? 1 + up : 1 + up * (A.lift - 1), v = Math.hypot(S.e, S.n, S.u) / m, drag = G * v / (T.v * T.v) + .2;
      d = Math.exp(-drag * dt); S.e = (S.e + B.u[0] * th * G * m * dt) * d; S.n = (S.n + B.u[1] * th * G * m * dt) * d; S.u = (S.u + (B.u[2] * th - 1) * G * m * dt) * d;
      if (W.limit) { go = { e: S.e, n: S.n, u: S.u }; W.limit(S.pos, go); k = 1 - Math.exp(-dt * 4); S.e += (go.e - S.e) * k; S.n += (go.n - S.n) * k; S.u += (go.u - S.u) * k; }      /* 가장자리와 천장: 움직이는 폭은 바로, 속도는 서서히 줄인다 */
    }
    /* 셈이 쌓여 틀어지지 않게 직각을 다시 맞춘다 */
    B.u = unit(B.u); k = dot(B.f, B.u); B.f = unit([B.f[0] - B.u[0] * k, B.f[1] - B.u[1] * k, B.f[2] - B.u[2] * k]);
    var to = W.move(S.pos, go.e * dt, go.n * dt); to.alt = S.pos.alt + go.u * dt; lo = floorAt(W, to);
    /* 복구를 껐어도 땅에서 2m 아래로는 내려가지 않는다. 벼랑에 부딪히면 그 앞에서 멎고, 비탈에서는 미끄러진다. 자세는 그대로 둔다 */
    if (!aid && !big && lo > to.alt && lo - S.pos.alt > Math.hypot(go.e, go.n) * dt * 1.2 + .05) { S.e = S.n = 0; to = Object.assign({}, S.pos, { alt: S.pos.alt + S.u * dt, turn: 0 }); lo = floorAt(W, to); }
    if (to.alt < lo) { to.alt = lo; if (S.u < 0) S.u = S._u = 0; if (!aid && !big) { k = Math.exp(-dt * 2.5); S.e *= k; S.n *= k; } }
    S.pos = to; if (to.turn) { B.f = spin(B.f, z, -to.turn); B.u = spin(B.u, z, -to.turn); }
    B.lean *= Math.exp(-dt / .2); look();
  }
  /* 카메라와 읽는 값. 방위는 앞이 하늘이나 땅을 볼 때에도 튀지 않게 위 방향을 섞어 잰다 */
  function look() {
    var s = cross(B.f, B.u), f = spin(B.f, s, B.cam), u = spin(B.u, s, B.cam); if (Math.abs(B.lean) > 1e-4) u = spin(u, f, B.lean); S.att = { f: f, u: u };
    var x = B.f[0] * Math.abs(B.u[2]) - B.f[2] * B.u[0], y = B.f[1] * Math.abs(B.u[2]) - B.f[2] * B.u[1]; if (x * x + y * y > 1e-4) S.yaw = ((Math.atan2(x, y) % TAU) + TAU) % TAU;
    S.tilt = Math.asin(cl(f[2], -1, 1)); S.roll = 0; S.bank = Math.atan2(-s[2], B.u[2]);
  }
  /* 지금 이대로면 1초 안에 땅 위 2m 에 닿는가. 빠를수록 여유를 더 둔다 */
  function falling() {
    var v = Math.hypot(S.e, S.n, S.u), t, i, L = [.12, .3, .6, 1]; if (v < 1.5) return false;
    for (i = 0; i < 4; i++) { t = L[i]; if (S.pos.alt + S.u * t < floorAt(W, W.move(S.pos, S.e * t, S.n * t)) + Math.min(4, v * .03)) return true; } return false;
  }
  /* M 을 끝내고 F 로: 기체가 수평이므로 방위와 카메라 각만 이어받는다 */
  function level() { S.yaw = ((Math.atan2(B.f[0], B.f[1]) % TAU) + TAU) % TAU; S.tilt = cl(B.cam, TILT[0], TILT[1]); S.roll = S._roll = S.bank = 0; S.ry = S.rt = S._ry = S._rt = 0; S.att = B = null; }
  function mode(v) {
    if (v !== 'F' && v !== 'M') return acro ? 'M' : 'F'; if ((v === 'M') === acro) return v; acro = v === 'M';
    if (acro) { aid = null; if (!B) { if (ring) ring = null; } } else if (B) aid = { why: 'F', t: 0 }; return v;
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

  return { s: S, step: step, orbit: function (p) { if (!p || acro || B) { ring = null; return null; } return start(p); }, orbiting: function () { return ring; }, ease: function (alt, tilt) { auto = { alt: alt, tilt: tilt }; if (calm) { S.pos.alt = Math.max(alt, floorAt(W, S.pos)); S.tilt = tilt; auto = null; } },
    tier: function (t) { if (TIERS[t]) tier = t; return tier; }, mode: mode, guard: function (v) { if (typeof v === 'boolean') guard = v; return guard; }, aid: function () { return aid && aid.why; },
    /* 설정 창이나 화면 잠금처럼 조종할 수 없는 동안: M 에서도 수평으로 제자리에 머문다 */
    hold: function (v) { v = !!v; if (v === held) return; held = v; if (!held && aid && aid.why === 'hold') aid = { why: 'stop', t: 0 }; },
    stop: function () { if (B) { if (!aid || aid.why !== 'F') aid = { why: 'stop', t: 0 }; S.ly = S.lt = 0; return; } S.e = S.n = S.u = S.ry = S.rt = S._e = S._n = S._u = S._ry = S._rt = S.ly = S.lt = 0; ring = auto = null; }, agl: function () { return S.pos.alt - W.ground(S.pos); }, heading: function () { return S.yaw / RAD; }, speed: function () { return Math.hypot(S.e, S.n, S.u); } };
}

var API = { version: '1.1', FLOOR: FLOOR, tiers: TIERS, acro: ACRO, damp: damp, make: make, floorAt: floorAt, RAD: RAD };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.USAN_DRONE_FLIGHT = API;
})(typeof window !== 'undefined' ? window : globalThis);
