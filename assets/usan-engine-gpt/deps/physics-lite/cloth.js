/* 우산노트 PHYSICS-LITE ② cloth.js v1.0.0 (2027-01-02) — 깃발 · 망토 · 돛 · 천막의 바람 물리
   외부 라이브러리 0, WASM 0. 위치 기반(PBD) 천 + 전역 바람(풍향 · 세기 · 돌풍). 매 프레임 새로 만드는 객체 0개.

   쓰기
     var wind = new UsanPhysics.Wind({ dir: 0.6, speed: 7, gust: .5 });       // dir 는 바람이 '불어 가는' 쪽, 0 = +z
     var flag = UsanPhysics.Cloth.make('flag', { width: 3, height: 2 });       // flag · cape · sail · tent
     flag.setMatrix(object3D.matrixWorld.elements);                            // 깃대 · 어깨 · 활대가 움직이면 매 프레임
     wind.step(dt); flag.step(dt, wind);
     geometry.position = flag.pos, normal = flag.nor, index = flag.index, uv = flag.uv

   고정점(anchor) 잠금 — 이 파일의 약속
     고정점은 물리로 풀지 않는다. 계산 앞과 뒤에 setMatrix 로 받은 자리를 그대로 덮어쓰므로 깃대와 천의 거리는 언제나 0 이다.
     다른 점은 가장 가까운 고정점에서 천의 길이보다 멀어질 수 없다(LRA). 그래서 반복을 적게 해도 늘어나거나 떨어져 나가지 않는다.
     붙은 물체가 한 번에 1.5m 넘게 옮겨지면(순간 이동) 천을 통째로 함께 옮긴다. anchorError() 로 언제든 확인한다 */
(function (root) {
'use strict';
var P = root.UsanPhysics = root.UsanPhysics || {};
var sqrt = Math.sqrt, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs;

/* ───── 바람 ───── 돌풍은 바람 가는 쪽으로 흘러가는 물결이라, 가까운 깃발부터 차례로 펄럭인다 */
function Wind(o) { o = o || {}; this.dir = o.dir || 0; this.speed = o.speed == null ? 6 : o.speed; this.gust = o.gust == null ? .45 : o.gust; this.time = 0; this.x = 0; this.z = 1; this.out = new Float32Array(3); this.step(0); }
Wind.prototype.step = function (dt) { this.time += min(dt, .05); this.x = sin(this.dir); this.z = cos(this.dir); };
Wind.prototype.strength = function (x, z) {        /* 그 자리의 바람 세기(m/s) */
  var a = x * this.x + z * this.z, t = this.time, g = sin(a * .045 - t * .9) * .5 + sin(a * .11 - t * 1.9 + 1.3) * .3 + sin(t * .37 + 2) * .2;
  g = max(0, g + .25); return this.speed * (1 - this.gust * .35 + this.gust * 1.3 * g * g);
};
Wind.prototype.sample = function (x, y, z, out) { out = out || this.out; var s = this.strength(x, z) * min(1.25, .8 + max(0, y) * .02); out[0] = this.x * s; out[1] = 0; out[2] = this.z * s; return out; };

/* ───── 천 ───── rest(u, v) → 부착 기준 좌표(m). u · v 는 0~1. pin(i, j) 가 참이면 고정점 */
function Cloth(o) {
  var nx = this.cols = o.cols, ny = this.rows = o.rows, N = this.n = nx * ny, i, j, k, self = this;
  this.kind = o.kind || 'cloth'; this.iterations = o.iterations || 4; this.gravity = o.gravity == null ? 9.8 : o.gravity;
  this.drag = o.drag || 2.2; this.skin = o.skin || .05; this.flutter = o.flutter == null ? .3 : o.flutter; this.wave = o.wave || 1.6; this.damp = o.damp || .5;
  this.groundY = o.groundY == null ? null : o.groundY; this.colliders = o.colliders || [];     /* {a:[x,y,z], b:[x,y,z], r, front:[x,y,z]} 기준 좌표의 캡슐: 몸통, 돛대 */
  this.pos = new Float32Array(N * 3); this.prev = new Float32Array(N * 3); this.vel = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); this.uv = new Float32Array(N * 2);
  this.rest = new Float32Array(N * 3); this.w = new Uint8Array(N); this.near = new Int16Array(N); this.reach = new Float32Array(N);
  this.m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); this.m0 = new Float32Array(this.m); this.mt = new Float32Array(this.m); this.fresh = true; this.time = o.phase || 0;
  var pins = this.pins = [], q = [0, 0, 0], sl = o.slack || 1;
  for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { k = j * nx + i; q = o.rest(i / (nx - 1), j / (ny - 1)); this.rest[k * 3] = q[0]; this.rest[k * 3 + 1] = q[1]; this.rest[k * 3 + 2] = q[2]; this.uv[k * 2] = i / (nx - 1); this.uv[k * 2 + 1] = 1 - j / (ny - 1); this.w[k] = o.pin(i, j, nx, ny) ? 0 : 1; if (!this.w[k]) pins.push(k); }
  /* 거리 제약: 가로 · 세로 · 대각선 · 두 칸 건너(뻣뻣함) */
  var A = [], L = [], S = [], R = this.rest;
  function dist(a, b) { var x = R[a * 3] - R[b * 3], y = R[a * 3 + 1] - R[b * 3 + 1], z = R[a * 3 + 2] - R[b * 3 + 2]; return sqrt(x * x + y * y + z * z); }
  function link(a, b, s) { if (!self.w[a] && !self.w[b]) return; A.push(a, b); L.push(dist(a, b) * sl); S.push(s); }
  for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { k = j * nx + i; if (i + 1 < nx) link(k, k + 1, 1); if (j + 1 < ny) link(k, k + nx, 1); }
  for (j = 0; j + 1 < ny; j++) for (i = 0; i + 1 < nx; i++) { k = j * nx + i; link(k, k + nx + 1, .5); link(k + 1, k + nx, .5); }
  var bend = o.bend == null ? .3 : o.bend; if (bend) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { k = j * nx + i; if (i + 2 < nx) link(k, k + 2, bend); if (j + 2 < ny) link(k, k + 2 * nx, bend); }
  this.cl = new Float32Array(L); this.cs = new Float32Array(S); this.ca = new Int32Array(A.length); this.cw = new Float32Array(A.length); this.main = 0;
  for (k = 0; k < L.length; k++) { var ia = A[k * 2], ib = A[k * 2 + 1], wa = this.w[ia], wb = this.w[ib]; this.ca[k * 2] = ia * 3; this.ca[k * 2 + 1] = ib * 3; this.cw[k * 2] = wa / (wa + wb) * S[k]; this.cw[k * 2 + 1] = wb / (wa + wb) * S[k]; if (S[k] >= .5) this.main = k + 1; }      /* 색인은 ×3, 무게는 미리 나눠 둔다: 푸는 자리에 갈림길이 없다 */
  for (k = 0; k < N; k++) { var b = -1, bd = 1e9; for (i = 0; i < pins.length; i++) { var d = dist(k, pins[i]); if (d < bd) { bd = d; b = pins[i]; } } this.near[k] = b; this.reach[k] = bd * sl * 1.015; }
  var ix = []; for (j = 0; j + 1 < ny; j++) for (i = 0; i + 1 < nx; i++) { k = j * nx + i; ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); } this.index = new Uint16Array(ix);
  this.reset();
}
var C = Cloth.prototype;

/* 붙은 물체의 자리: 열 우선 4×4(three.js 의 matrixWorld.elements 그대로) */
C.setMatrix = function (e) { for (var i = 0; i < 16; i++) this.mt[i] = e[i]; if (this.fresh) { this.m.set(this.mt); this.m0.set(this.mt); this.reset(); this.fresh = false; } };
C.reset = function () { var p = this.pos, r = this.rest, m = this.m; for (var k = 0; k < this.n * 3; k += 3) { p[k] = m[0] * r[k] + m[4] * r[k + 1] + m[8] * r[k + 2] + m[12]; p[k + 1] = m[1] * r[k] + m[5] * r[k + 1] + m[9] * r[k + 2] + m[13]; p[k + 2] = m[2] * r[k] + m[6] * r[k + 1] + m[10] * r[k + 2] + m[14]; } this.prev.set(p); this.vel.fill(0); this.normals(); };
C.lock = function (m) { var p = this.pos, r = this.rest, q = this.pins; for (var i = 0; i < q.length; i++) { var k = q[i] * 3, x = r[k], y = r[k + 1], z = r[k + 2]; p[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; p[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; p[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } };
/* 고정점이 붙은 자리에서 떨어진 가장 먼 거리(m). 언제나 0 이어야 한다 */
C.anchorError = function () { var e = 0, r = this.rest, m = this.m, q = this.pins, f = Math.fround; for (var i = 0; i < q.length; i++) { var k = q[i] * 3, x = r[k], y = r[k + 1], z = r[k + 2]; for (var a = 0; a < 3; a++) e = max(e, abs(this.pos[k + a] - f(m[a] * x + m[a + 4] * y + m[a + 8] * z + m[a + 12]))); } return e; };
/* 가로 · 세로 실이 늘어난 가장 큰 비율 */
C.stretch = function () { var e = 0, p = this.pos; for (var c = 0; c < this.cl.length; c++) { if (this.cs[c] < 1) continue; var a = this.ca[c * 2], b = this.ca[c * 2 + 1], x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]; e = max(e, sqrt(x * x + y * y + z * z) / this.cl[c] - 1); } return e; };

/* 멀리 있는 천은 한 프레임 걸러 한 번만 푼다: 쉬는 프레임에는 ride() 로 붙은 물체를 따라가기만 하고(고정점은 그대로 잠긴다), 푸는 프레임에는 step(dt × 2, wind, true) */
C.ride = function () { var t = this.mt, m = this.m, p = this.pos, x = t[12] - m[12], y = t[13] - m[13], z = t[14] - m[14]; if (x || y || z) for (var k = 0; k < this.n * 3; k += 3) { p[k] += x; p[k + 1] += y; p[k + 2] += z; } m.set(t); this.lock(m); };
C.step = function (dt, wind, far) {
  dt = min(dt, .05); if (!(dt > 0)) return;
  var m = this.m, t = this.mt, m0 = this.m0, i, dx = t[12] - m[12], dy = t[13] - m[13], dz = t[14] - m[14];
  if (dx * dx + dy * dy + dz * dz > 2.25) { for (i = 0; i < this.n * 3; i += 3) { this.pos[i] += dx; this.pos[i + 1] += dy; this.pos[i + 2] += dz; } m[12] = t[12]; m[13] = t[13]; m[14] = t[14]; }
  var lim = far ? .0345 : .0175, n = dt > lim ? Math.ceil(dt / (lim * .97)) : 1, h = dt / n; m0.set(m);
  for (var s = 1; s <= n; s++) { if (s === n) m.set(t); else for (i = 0; i < 16; i++) m[i] = m0[i] + (t[i] - m0[i]) * s / n; this.sub(h, wind); }
  this.normals();
};

C.sub = function (dt, wind) {
  var p = this.pos, q = this.prev, v = this.vel, no = this.nor, w = this.w, N = this.n, k, i, c, m = this.m, W = wind.sample(m[12], m[13], m[14]), wx = W[0], wy = W[1], wz = W[2], sp = sqrt(wx * wx + wz * wz), ux = wind.x, uz = wind.z;
  this.time += dt;
  /* 깃발 뒤로 번갈아 생기는 소용돌이: 바람 가는 쪽으로 흘러가는 옆바람 물결 */
  var T = this.time, K = 6.2832 / this.wave, om = K * sp * .62, fl = sp * this.flutter, kn = this.drag * sp * dt, a1 = 1 - Math.exp(-kn - .6 * dt), a2 = 1 - Math.exp(-this.skin * (sp + 1) * dt), gd = this.gravity * dt, dp = Math.exp(-this.damp * dt), ph = m[12] * 1.7 + m[14] * 2.3;
  this.om = (this.om || 0) + om * dt; om = this.om;
  q.set(p); this.lock(m);
  for (i = 0, k = 0; i < N; i++, k += 3) {
    if (!w[i]) continue;
    var al = (p[k] - m[12]) * ux + (p[k + 2] - m[14]) * uz, hh = p[k + 1] - m[13], s = (sin(al * K - om + hh * .9 + ph) + .45 * sin(al * K * 1.9 - om * 1.63 - hh * 1.7 + ph * 2)) * fl;
    var rx = wx - uz * s - v[k], ry = wy + s * .22 - v[k + 1], rz = wz + ux * s - v[k + 2], nx = no[k], ny = no[k + 1], nz = no[k + 2], d = (rx * nx + ry * ny + rz * nz) * a1;
    v[k] = (v[k] + nx * d + rx * a2) * dp; v[k + 1] = (v[k + 1] + ny * d + ry * a2) * dp - gd; v[k + 2] = (v[k + 2] + nz * d + rz * a2) * dp;
    p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;
  }
  /* 뻣뻣함(두 칸 건너)은 한 걸음에 한 번, 접히는 쪽만 막는다. 가로 · 세로 · 대각선은 앞뒤로 번갈아 훑어 적은 반복으로 덜 늘어나게 한다 */
  var near = this.near, reach = this.reach, M = this.main, E = this.iterations; this.solve(M, this.cl.length, 1, true);
  for (var it = 0; it < E; it++) {
    this.solve(it & 1 ? M - 1 : 0, it & 1 ? -1 : M, it & 1 ? -1 : 1, false);
    if (it & 1 || it === E - 1) for (i = 0, k = 0; i < N; i++, k += 3) { if (!w[i]) continue; var e = near[i] * 3, X = p[k] - p[e], Y = p[k + 1] - p[e + 1], Z = p[k + 2] - p[e + 2], D = X * X + Y * Y + Z * Z, R = reach[i]; if (D > R * R) { D = R / sqrt(D); p[k] = p[e] + X * D; p[k + 1] = p[e + 1] + Y * D; p[k + 2] = p[e + 2] + Z * D; } }
    if (this.colliders.length && (it & 1 || it === E - 1)) this.hit();
  }
  if (this.groundY != null) { var gy = typeof this.groundY === 'function' ? this.groundY(m[12], m[14]) : this.groundY; gy += .03; for (i = 0, k = 0; i < N; i++, k += 3) if (w[i] && p[k + 1] < gy) { p[k + 1] = gy; p[k] += (q[k] - p[k]) * .6; p[k + 2] += (q[k + 2] - p[k + 2]) * .6; } }
  var inv = 1 / dt; for (k = 0; k < N * 3; k++) { var nv = (p[k] - q[k]) * inv; v[k] = nv > 40 ? 40 : nv < -40 ? -40 : nv; }
  this.lock(m);                                        /* 마지막에 한 번 더: 고정점은 붙은 자리 그대로 */
};

C.solve = function (from, to, by, bend) {
  var p = this.pos, A = this.ca, L = this.cl, Q = this.cw;
  for (var c = from; c !== to; c += by) {
    var a = A[c * 2], b = A[c * 2 + 1], x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2], l = sqrt(x * x + y * y + z * z) + 1e-9, f = 1 - L[c] / l; if (bend && f > 0) continue;
    var u = f * Q[c * 2], v = f * Q[c * 2 + 1]; p[a] -= x * u; p[a + 1] -= y * u; p[a + 2] -= z * u; p[b] += x * v; p[b + 1] += y * v; p[b + 2] += z * v;
  }
};
/* 기준 좌표의 캡슐(몸통, 돛대) 밖으로 밀어낸다. front 를 주면 언제나 그쪽으로만 밀어, 바람이 거꾸로 불어도 천이 돛대나 몸을 지나 반대편에 걸리지 않는다 */
C.hit = function () {
  var p = this.pos, w = this.w, m = this.m;
  for (var c = 0; c < this.colliders.length; c++) {
    var o = this.colliders[c], a = o.a, b = o.b, ax = m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12], ay = m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13], az = m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14];
    var dx = m[0] * b[0] + m[4] * b[1] + m[8] * b[2] + m[12] - ax, dy = m[1] * b[0] + m[5] * b[1] + m[9] * b[2] + m[13] - ay, dz = m[2] * b[0] + m[6] * b[1] + m[10] * b[2] + m[14] - az, L = dx * dx + dy * dy + dz * dz || 1, r = o.r, F = o.front, fx = 0, fy = 0, fz = 0; if (F) { fx = m[0] * F[0] + m[4] * F[1] + m[8] * F[2]; fy = m[1] * F[0] + m[5] * F[1] + m[9] * F[2]; fz = m[2] * F[0] + m[6] * F[1] + m[10] * F[2]; }
    for (var i = 0, k = 0; i < this.n; i++, k += 3) { if (!w[i]) continue; var x = p[k] - ax, y = p[k + 1] - ay, z = p[k + 2] - az, t = (x * dx + y * dy + z * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= dx * t; y -= dy * t; z -= dz * t;
      if (F) { var s = x * fx + y * fy + z * fz, la = x * x + y * y + z * z - s * s; if (la >= r * r) continue; if (s > -(o.deep || 2.2) * r) { s = sqrt(r * r - la) - s; if (s > 0) { p[k] += fx * s; p[k + 1] += fy * s; p[k + 2] += fz * s; } continue; } }
      var d = x * x + y * y + z * z; if (d < r * r) { d = sqrt(d) || 1e-5; d = (r - d) / d; p[k] += x * d; p[k + 1] += y * d; p[k + 2] += z * d; } }
  }
};

C.normals = function () {
  var p = this.pos, n = this.nor, nx = this.cols, ny = this.rows, k = 0;
  for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++, k += 3) {
    var l = (i ? k - 3 : k), r = (i + 1 < nx ? k + 3 : k), u = (j ? k - nx * 3 : k), d = (j + 1 < ny ? k + nx * 3 : k);
    var ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, q = 1 / (sqrt(x * x + y * y + z * z) || 1);
    n[k] = x * q; n[k + 1] = y * q; n[k + 2] = z * q;
  }
};

/* ───── 준비된 네 가지 ─────
   flag  깃대 = 기준 좌표의 y 축. 원점이 깃발 위쪽 끝, 천은 +x 로 나간다. 깃대 쪽 한 변을 모두 잠근다
   cape  원점이 목 뒤, 천은 아래(-y)로 내려간다. 등 쪽이 -z. 어깨 줄을 모두 잠근다
   sail  원점이 활대 가운데, 천은 아래로. 활대 한 줄과 아래 두 귀를 잠근다. 배가 부르도록 천을 조금 넉넉히(slack) 잡는다
   tent  원점이 바닥 가운데. 처마의 말뚝 줄과 가운데 기둥 끝을 잠근다 */
Cloth.make = function (kind, o) {
  o = o || {}; var w = o.width, h = o.height, d = { kind: kind }, k;
  if (kind === 'flag') {
    w = w || 2.4; h = h || 1.6; d.cols = 13; d.rows = 8; d.wave = w * .72; d.flutter = .42; d.drag = 2.4; d.skin = .09; d.iterations = 6; d.bend = .3;
    d.rest = function (u, v) { var t = o.taper ? 1 - o.taper * u : 1; return [u * w, -h * .5 - (v - .5) * h * t, .04 * sin(u * 6) * u]; };
    d.pin = function (i) { return i === 0; };
  } else if (kind === 'cape') {
    w = w || .62; h = h || 1.15; d.cols = 7; d.rows = 9; d.wave = .9; d.flutter = .25; d.drag = 1.1; d.skin = .05; d.iterations = 6; d.bend = .3;
    d.rest = function (u, v) { var a = (u - .5) * 2, hw = w * (.5 + .32 * v); return [a * hw, -v * h, -.03 - .1 * v + .09 * a * a * (1 - v)]; };
    d.pin = function (i, j) { return j === 0; };
    d.colliders = [{ a: [0, -.12, .17], b: [0, -h * .8, .17], r: .19, front: [0, 0, -1], deep: .3 }];
  } else if (kind === 'sail') {
    w = w || 8; h = h || 6; d.cols = 11; d.rows = 9; d.wave = w * .9; d.flutter = .1; d.drag = 1.1; d.skin = .02; d.slack = 1.06; d.iterations = 5; d.bend = .15; d.damp = 1.1;
    d.rest = function (u, v) { var f = o.foot || 1.06, hw = w * .5 * (1 + (f - 1) * v); return [(u - .5) * 2 * hw, -v * h + (o.arch || .05) * h * v * sin(u * Math.PI), .02]; };
    d.pin = function (i, j, nx, ny) { return j === 0 || (j === ny - 1 && (i === 0 || i === nx - 1)); };
  } else if (kind === 'tent') {
    w = w || 6; h = h || 3.2; var l = o.length || w, e = o.eave == null ? 1.1 : o.eave; d.cols = 13; d.rows = 13; d.wave = 2.2; d.flutter = .35; d.drag = .7; d.skin = .02; d.slack = 1.015; d.iterations = 4; d.bend = .3; d.damp = 1.4;
    d.rest = function (u, v) { var x = (u - .5) * 2, z = (v - .5) * 2, q = max(abs(x), abs(z)); return [x * w / 2, e + (h - e) * Math.pow(1 - q, 1.25), z * l / 2]; };
    d.pin = function (i, j, nx, ny) { var E = i === 0 || j === 0 || i === nx - 1 || j === ny - 1; return (E && (i % 3 === 0 && j % 3 === 0)) || (i === (nx - 1) / 2 && j === (ny - 1) / 2); };
  } else throw new Error('Cloth.make: ' + kind);
  for (k in o) if (k !== 'width' && k !== 'height') d[k] = o[k];
  return new Cloth(d);
};

P.Wind = Wind; P.Cloth = Cloth;
if (typeof module !== 'undefined' && module.exports) module.exports = { Wind: Wind, Cloth: Cloth };
})(typeof window !== 'undefined' ? window : globalThis);
