/* 우산노트 · USAN FPV ENGINE v1.0 · 길 (2027-01-02) — 기록 · 저장 · 재생 · 15/30/60초 루프
   · 자리는 2차 미분까지 이어지는 3차 스플라인, 방향은 사원수(Quaternion) 스플라인이다. 같은 시각이면 언제나 같은 구도다
   · 루프의 한도는 assets/usan-world/camera.js 의 fpv 한도(회전 16도/초, 기울기 3도)를 그대로 쓴다. 여기서 따로 정하지 않는다
   · 저장은 파일(JSON)이 기본이다. 브라우저 저장소에는 스스로 쓰지 않는다(쓰려면 privacy.html 을 먼저 고친다)
   길 파일 { format:'usan-fpv-path', v:1, mode, work, scene, year, closed, keys:[[초, x, y, z, qx, qy, qz, qw, 화각]] } */
(function (root) {
'use strict';
var node = typeof module !== 'undefined' && module.exports, CAM = node ? require('../usan-world/camera.js') : root.USAN_CAMERA, RAD = Math.PI / 180, TAU = Math.PI * 2;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ═ 사원수 ═ [x, y, z, w]. 차례는 three.js 의 'YXZ'(좌우 → 위아래 → 기울기) */
function fromYPR(y, p, r, o) { var a = Math.cos(y / 2), b = Math.sin(y / 2), c = Math.cos(p / 2), d = Math.sin(p / 2), e = Math.cos(r / 2), f = Math.sin(r / 2); o = o || [0, 0, 0, 1]; o[0] = a * d * e + b * c * f; o[1] = b * c * e - a * d * f; o[2] = a * c * f - b * d * e; o[3] = a * c * e + b * d * f; return o; }
function toYPR(q, o) {
  var x = q[0], y = q[1], z = q[2], w = q[3], fx = -2 * (x * z + w * y), fy = -2 * (y * z - w * x), fz = -(1 - 2 * (x * x + y * y)); o = o || [0, 0, 0];
  var Y = Math.atan2(-fx, -fz), rx = 1 - 2 * (y * y + z * z), ry = 2 * (x * y + w * z), rz = 2 * (x * z - w * y), lx = Math.cos(Y), lz = -Math.sin(Y);
  /* 수평 오른쪽(l)과 그때의 위(u = l × f)에 견주어 실제 오른쪽이 얼마나 기울었는지 */
  var ux = -lz * fy, uy = lz * fx - lx * fz, uz = lx * fy; o[0] = Y; o[1] = Math.asin(cl(fy, -1, 1)); o[2] = Math.atan2(rx * ux + ry * uy + rz * uz, rx * lx + rz * lz); return o;
}
function slerp(a, b, k, o) {
  var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, p, q, i; d = Math.abs(d); o = o || [0, 0, 0, 1];
  if (d > .99995) { p = 1 - k; q = k * s; } else { var t = Math.acos(d), n = Math.sin(t); p = Math.sin((1 - k) * t) / n; q = Math.sin(k * t) / n * s; }
  for (i = 0; i < 4; i++) o[i] = a[i] * p + b[i] * q; return unit(o);
}
function unit(q) { var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q; }
function angle(a, b) { return 2 * Math.acos(cl(Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]), 0, 1)); }

/* ═ 3차 스플라인 ═ T 시각, V[i] = 값 묶음. closed 이면 끝이 처음으로 이어진다(V 에 처음 값을 되풀이해 적지 않고, 한 바퀴의 길이는 period) */
function thomas(a, b, c, d) { var n = b.length, i, m; b = b.slice(); d = d.slice(); for (i = 1; i < n; i++) { m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; } var x = new Array(n); x[n - 1] = d[n - 1] / b[n - 1]; for (i = n - 2; i >= 0; i--) x[i] = (d[i] - c[i] * x[i + 1]) / b[i]; return x; }
function spline(T, V, period) {
  var n = V.length, D = V[0].length, closed = period > 0, h = [], M = [], i, k;
  if (n < 2) return function (t, o) { o = o || []; for (k = 0; k < D; k++) o[k] = V[0][k]; return o; };
  for (i = 0; i < (closed ? n : n - 1); i++) h.push((i < n - 1 ? T[i + 1] : T[0] + period) - T[i]);
  for (k = 0; k < D; k++) {
    var a = [], b = [], c = [], d = [], v = function (i) { return V[(i + n) % n][k]; }, H = function (i) { return h[(i + h.length) % h.length]; };
    for (i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) { a.push(0); b.push(1); c.push(0); d.push(0); continue; }
      a.push(H(i - 1)); b.push(2 * (H(i - 1) + H(i))); c.push(H(i)); d.push(6 * ((v(i + 1) - v(i)) / H(i) - (v(i) - v(i - 1)) / H(i - 1)));
    }
    if (closed && n > 2) { /* 고리: Sherman–Morrison */ var g = -b[0], A = a[0], C = c[n - 1], bb = b.slice(), u = new Array(n).fill(0); bb[0] -= g; bb[n - 1] -= A * C / g; u[0] = g; u[n - 1] = C; var x = thomas(a, bb, c, d), y = thomas(a, bb, c, u), f = (x[0] + A * x[n - 1] / g) / (1 + y[0] + A * y[n - 1] / g); M.push(x.map(function (q, i) { return q - f * y[i]; })); }
    else M.push(closed ? [0, 0] : thomas(a, b, c, d));
  }
  return function (t, o) {
    o = o || new Array(D); if (closed) t = T[0] + ((t - T[0]) % period + period) % period; else t = cl(t, T[0], T[n - 1]);
    var lo = 0, hi = closed ? n : n - 1; while (hi - lo > 1) { var m = lo + hi >> 1; if (T[m] <= t) lo = m; else hi = m; }
    var j = (lo + 1) % n, e = h[lo], q = (t - T[lo]) / e, p = 1 - q; for (var k = 0; k < D; k++) o[k] = p * V[lo][k] + q * V[j][k] + ((p * p * p - p) * M[k][lo] + (q * q * q - q) * M[k][j]) * e * e / 6; return o;
  };
}

/* ═ 기록 ═ 엔진의 한 장이 끝날 때마다 add(초, 구도). hz 마다 한 점만 남긴다 */
function recorder(o) {
  o = o || {}; var gap = 1 / (o.hz || 10), max = o.max || 600, K = [], next = 0, t0 = null;
  return { add: function (t, pose) { if (t0 === null) t0 = t; var s = t - t0; if (s + 1e-6 < next || s > max) return false; next = s + gap; K.push([s].concat(pose.p, pose.q, pose.fov)); return true; },
    get seconds() { return K.length ? K[K.length - 1][0] : 0; }, get count() { return K.length; },
    save: function (meta) { return check(Object.assign({ format: 'usan-fpv-path', v: 1, closed: false }, meta, { keys: K.map(function (k) { return k.map(function (v, i) { return +v.toFixed(i && i < 4 ? 4 : 5); }); }) })); } };
}
function check(f) {
  if (typeof f === 'string') f = JSON.parse(f);
  if (!f || f.format !== 'usan-fpv-path' || f.v !== 1 || !Array.isArray(f.keys) || f.keys.length < 2) throw new Error('USAN_FPV: 길 파일의 모양이 다릅니다');
  f.keys.forEach(function (k, i) { if (!Array.isArray(k) || k.length !== 9 || !k.every(Number.isFinite) || i && k[0] <= f.keys[i - 1][0]) throw new Error('USAN_FPV: 길 파일의 ' + (i + 1) + '번째 점이 잘못됐습니다'); });
  return f;
}
/* 저장한 길을 다시 튼다 → { seconds, at(초, 구도) } */
function player(f) {
  f = check(f); var K = f.keys, T = K.map(function (k) { return k[0]; }), last = null;
  var V = K.map(function (k) { var q = k.slice(4, 8); if (last && q[0] * last[0] + q[1] * last[1] + q[2] * last[2] + q[3] * last[3] < 0) q = q.map(function (v) { return -v; }); last = q; return k.slice(1, 4).concat(q, k[8]); });
  var S = spline(T, V), b = [], sec = T[T.length - 1];
  return { seconds: sec, file: f, at: function (t, o) { S(cl(t, 0, sec), b); o = o || { p: [0, 0, 0], q: [0, 0, 0, 1], fov: 75 }; for (var i = 0; i < 3; i++) o.p[i] = b[i]; for (i = 0; i < 4; i++) o.q[i] = b[3 + i]; unit(o.q); o.fov = b[7]; return o; } };
}

/* ═ 루프 ═ keys: [{ p:[x, y, z], look:[x, y, z], fov }] 를 seconds 초에 한 바퀴. 속도가 한결같고 이음매에서 튀지 않는다 */
function loop(keys, seconds, o) {
  o = o || {}; var n = keys.length, L = CAM.limits('fpv', o.limits), U = [0], i, j, N = 2400; if (n < 3) throw new Error('USAN_FPV: 루프에는 점이 3개 이상 있어야 합니다');
  for (i = 0; i < n; i++) { var a = keys[i].p, b = keys[(i + 1) % n].p; U.push(U[i] + Math.max(.01, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])))); }
  var P = U.pop(), S = spline(U, keys.map(function (k) { return k.p.concat(k.look, k.fov || 75); }), P), C = [0], q0 = S(0), q;
  for (i = 1; i <= N; i++) { q = S(P * i / N); C.push(C[i - 1] + Math.hypot(q[0] - q0[0], q[1] - q0[1], q[2] - q0[2])); q0 = q; }
  var len = C[N], buf = [];
  function raw(t, out) { var s = ((t / seconds) % 1 + 1) % 1 * len, lo = 0, hi = N; while (hi - lo > 1) { var m = lo + hi >> 1; if (C[m] <= s) lo = m; else hi = m; } return S(P * (lo + (s - C[lo]) / ((C[hi] - C[lo]) || 1)) / N, out); }
  function dir(b) { var x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2], l = Math.hypot(x, y, z) || 1; return [Math.atan2(-x, -z), Math.asin(y / l)]; }
  /* 시선을 한 바퀴 미리 재어 두고, 회전이 한도를 넘으면 넘지 않을 때까지 고르게 편다. 길은 그대로이고 고개만 천천히 돈다 */
  var B = 240, Y = [], Q = [], turns, lim = L.turn * .9 * RAD, width = 0; for (i = 0; i < B; i++) { var e = dir(raw(seconds * i / B, [])); Y.push(i ? CAM.near(e[0], Y[i - 1]) : e[0]); Q.push(e[1]); }
  turns = Math.round((CAM.near(Y[0], Y[B - 1]) - Y[0]) / TAU); for (i = 0; i < B; i++) Y[i] -= turns * TAU * i / B;
  function spin() { var m = 0, h = seconds / B; for (var i = 0; i < B; i++) { var k = (i + 1) % B, a = Y[k] - Y[i] + turns * TAU / B, b = Q[k] - Q[i]; m = Math.max(m, Math.hypot(a * Math.cos(Q[i]), b) / h); } return m; }
  function soft(A) { return A.map(function (v, i) { return (A[(i + B - 2) % B] + 4 * A[(i + B - 1) % B] + 6 * v + 4 * A[(i + 1) % B] + A[(i + 2) % B]) / 16; }); }
  while (spin() > lim && width < 4000) { Y = soft(Y); Q = soft(Q); width++; }
  var head = spline(Y.map(function (_, i) { return seconds * i / B; }), Y.map(function (y, i) { return [y, Q[i]]; }), seconds), hb = [];
  function yawAt(t, o) { var u = t / seconds; o = head(t, o); o[0] += turns * TAU * (u - Math.floor(u)); return o; }
  function at(t, out, calm) {
    raw(t, buf); out = out || { p: [0, 0, 0], q: [0, 0, 0, 1], fov: 75 }; out.p[0] = buf[0]; out.p[1] = buf[1]; out.p[2] = buf[2]; out.fov = buf[6]; yawAt(t, hb); var roll = 0;
    if (!calm) { var A = yawAt(t - .3, [])[0], C1 = yawAt(t + .3, [])[0], w = CAM.near(C1, A) - A; roll = cl(w / .6 * .18, -L.roll * RAD, L.roll * RAD); }
    fromYPR(hb[0], hb[1], roll, out.q); return out;
  }
  /* 한도를 지키는지, 무엇에 얼마나 가까이 가는지 */
  function report(field) { var m = { seconds: seconds, length: +len.toFixed(1), speed: +(len / seconds).toFixed(2), turn: 0, roll: 0, near: Infinity }, dt = .05, p = null, y = [0, 0, 0]; for (var t = 0; t <= seconds + 1e-6; t += dt) { var c = at(t); if (p) m.turn = Math.max(m.turn, angle(p, c.q) / RAD / dt); toYPR(c.q, y); m.roll = Math.max(m.roll, Math.abs(y[2]) / RAD); if (field) m.near = Math.min(m.near, field.clearance(c.p[0], c.p[1], c.p[2], true, 6)); p = c.q.slice(); } m.ok = m.turn <= L.turn + .5 && m.roll <= L.roll + .01; return m; }
  return { seconds: seconds, limits: L, softened: width, at: at, report: report, keys: keys };
}
/* 물체에 너무 가까운 점을 밀어낸 루프 */
function clearLoop(keys, seconds, field, room, o) {
  var K = keys.map(function (k) { return { p: k.p.slice(), look: k.look.slice(), fov: k.fov }; }), L = loop(K, seconds, o), body = [{ x: 0, y: 0, z: 0, r: room || 1.2 }];
  for (var n = 0; n < 24; n++) {
    var moved = 0, push = K.map(function () { return [0, 0, 0]; });
    for (var i = 0; i < 480; i++) { var c = L.at(seconds * i / 480), q = c.p.slice(); if (field.clearance(q[0], q[1], q[2], true, 6) >= body[0].r - 1e-3) continue; field.settle(q, 0, body); moved++; var best = 0, bd = Infinity; K.forEach(function (k, j) { var d = Math.hypot(k.p[0] - c.p[0], k.p[1] - c.p[1], k.p[2] - c.p[2]); if (d < bd) { bd = d; best = j; } }); for (var a = 0; a < 3; a++) { var v = (q[a] - c.p[a]) * 1.3; if (Math.abs(v) > Math.abs(push[best][a])) push[best][a] = v; } }
    if (!moved) return L; K.forEach(function (k, j) { for (var a = 0; a < 3; a++) k.p[a] += push[j][a]; }); L = loop(K, seconds, o);
  }
  return L;
}
/* 한곳을 바라보며 도는 루프. 한 바퀴가 회전 한도를 넘는 짧은 길이(15초)에서는 호를 따라 갔다가 돌아온다 */
function orbit(c, r, h, seconds, o) {
  o = o || {}; var K = [], n = 12, full = 360 / seconds <= CAM.modes.fpv.limits.turn * .85, a0 = (o.from || 0) * RAD, half = Math.min(seconds * 2.2, 50) * RAD;
  for (var i = 0; i < n; i++) { var u = i / n * TAU, a = full ? a0 + u : a0 + half * Math.sin(u), R = full ? r : r * (1 - .16 * Math.cos(u)), y = h * (1 + (full ? .18 * Math.sin(u) : .22 * Math.cos(u))); K.push({ p: [c[0] + Math.sin(a) * R, c[1] + y, c[2] + Math.cos(a) * R], look: [c[0], c[1] + (o.lift || 0), c[2]], fov: o.fov || 75 }); } return K;
}
/* 이야기 작품의 길(story-path.json, docs/USAN_WORLD_SPEC.md 7장) 모양으로 바꾼다: 눈에서 D 만큼 앞을 바라보는 점 */
function toStory(f, D) { f = check(f); D = D || 10; return f.keys.map(function (k) { var e = toYPR(k.slice(4, 8)), y = e[0], p = e[1]; return { t: k[0], x: +(k[1] - Math.sin(y) * Math.cos(p) * D).toFixed(3), y: +(k[2] + Math.sin(p) * D).toFixed(3), z: +(k[3] - Math.cos(y) * Math.cos(p) * D).toFixed(3), D: D, p: +(-p / RAD).toFixed(2), yaw: +(y / RAD).toFixed(2), m: 0, lens: 1 }; }); }

var api = { fromYPR: fromYPR, toYPR: toYPR, slerp: slerp, angle: angle, spline: spline, recorder: recorder, check: check, player: player, loop: loop, clearLoop: clearLoop, orbit: orbit, toStory: toStory };
if (node) module.exports = api; else (root.USAN_FPV_PARTS = root.USAN_FPV_PARTS || {}).path = api;
})(typeof window !== 'undefined' ? window : globalThis);
