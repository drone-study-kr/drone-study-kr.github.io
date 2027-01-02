/* 우산노트 PHYSICS-LITE ④ debris.js v1.0.0 (2027-01-02) — 성벽 · 탑 · 목조 건물의 붕괴와 파편
   외부 라이브러리 0, WASM 0. 건물은 처음부터 돌과 목재 낱개로 쌓는다. 맞은 자리의 조각이 빠지고, 받칠 곳을 잃은 위쪽이 기울며 무너지고, 구르고 쌓인 뒤 멈춘다.
   조각은 사라지지 않는다. 사람과 피는 이 파일에 없다(건물과 흙먼지만 다룬다).

   쓰기
     var d = new UsanPhysics.Debris({ max: 1600, groundY: 함수 또는 숫자 });
     var wall = d.buildWall({ x, z, yaw, length:24, height:7, thick:1.7 });  d.buildTower({ x, z, radius:3.2, height:11 });  d.buildHouse({ x, z, yaw });
     d.ready();                                   // 다 쌓은 뒤 한 번: 누가 누구를 받치는지 찾는다
     d.fire({ from:[x,y,z], to:[x,y,z], time:1.6, power:1 });     // 투석 · 포탄. 먼저 닿는 조각에서 터진다
     d.hit(x, y, z, 반지름, 힘, [dx, dy, dz]);    // 바로 때리기
     d.step(dt, wind);  d.writeMatrices(0, 돌.instanceMatrix.array);  d.writeMatrices(1, 목재…);  d.reset();

   한 조각의 일생: 서 있음(0) → 떨어지는 중(1) → 바닥에 안착(2). 안착한 조각은 셈에서 빠지므로 무너진 뒤에는 비용이 0 에 가깝다
   바닥 찾기: 0.5m 칸마다 그 위에 놓인 조각의 윗면 높이를 적어 둔다. 떨어지는 조각은 모서리마다 칸 하나만 보면 된다 → 돌무더기가 실제로 쌓인다
   받치던 조각이 사라지면 그 위에 얹혀 있던 조각을 다시 깨운다 → 허공에 남는 조각 0 */
(function (root) {
'use strict';
var P = root.UsanPhysics = root.UsanPhysics || {};
var sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, min = Math.min, max = Math.max, abs = Math.abs, PI = Math.PI, CELL = .5;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function Debris(o) {
  o = o || {}; var N = this.max = o.max || 1600, f = function (k) { return new Float32Array(N * k); };
  this.groundY = o.groundY || 0; this.gravity = o.gravity || 9.8; this.seed = this.seed0 = o.seed || 21; this.n = 0; this.built = 0; this.time = 0;
  this.p = f(3); this.v = f(3); this.q = f(4); this.w = f(3); this.e = f(3); this.R = f(9);     /* 자리 · 속도 · 회전 · 도는 속도 · 절반 크기 · 회전 행렬 */
  this.p0 = f(3); this.q0 = f(4); this.tint = f(1); this.state = new Uint8Array(N); this.mat = new Uint8Array(N); this.hp = f(1); this.quiet = f(1); this.age = f(1); this.wait = f(1); this.bid = new Int16Array(N); this.grounded = new Uint8Array(N); this.touch = new Uint8Array(N);
  this.bigV = f(3); this.bigW = f(3);                                          /* 무너지기 시작할 때 받을 속도(덩어리째 기울기) */
  /* 칸 → 조각 목록. 칸 머리표는 해시라 넓이에 제한이 없다 */
  this.H = 1 << 14; this.head = new Int32Array(this.H).fill(-1); this.nodes = N * 26; this.nNext = new Int32Array(this.nodes); this.nPrev = new Int32Array(this.nodes); this.nOwn = new Int32Array(this.nodes); this.nTop = new Float32Array(this.nodes); this.nBot = new Float32Array(this.nodes); this.nCx = new Int16Array(this.nodes); this.nCz = new Int16Array(this.nodes); this.nLink = new Int32Array(this.nodes); this.own = new Int32Array(N).fill(-1); this.free = 0; for (var i = 0; i < this.nodes; i++) this.nNext[i] = i + 1 < this.nodes ? i + 1 : -1;
  this.below = []; this.above = []; this.side = []; this.buildings = []; this.shots = []; this.active = 0; this.dirty = true; this.look = new Uint8Array(N); this.todo = false;
  /* 흙먼지: 부풀며 바람에 흘러가는 점 */
  var D = this.dcap = o.dust || 360; this.dpos = new Float32Array(D * 3).fill(-999); this.dvel = new Float32Array(D * 3); this.dlook = new Float32Array(D * 3); this.dage = new Float32Array(D); this.dlife = new Float32Array(D); this.dsize = new Float32Array(D); this.di = 0; this.dalive = 0;   /* dlook: 크기 · 진하기 · 재질(0 돌, 1 나무) */
  this.onLand = null;                                                          /* (x, z, 무게) 큰 조각이 떨어질 때. 둘레의 군중을 밀 때 쓴다 */
}
var D = Debris.prototype;
D.rnd = function () { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; };
D.floor = function (x, z) { return typeof this.groundY === 'function' ? this.groundY(x, z) : this.groundY; };

/* 조각 하나. mat 0 돌, 1 목재. hx · hy · hz 는 절반 크기. o.q 로 기울여 놓을 수 있다 */
D.add = function (x, y, z, hx, hy, hz, yaw, mat, o) {
  if (this.n >= this.max) return -1; var i = this.n++, a = i * 3, b = i * 4, p = this.p, e = this.e, q = this.q; o = o || {};
  p[a] = x; p[a + 1] = y; p[a + 2] = z; e[a] = hx; e[a + 1] = hy; e[a + 2] = hz; if (o.q) { q[b] = o.q[0]; q[b + 1] = o.q[1]; q[b + 2] = o.q[2]; q[b + 3] = o.q[3]; } else { q[b] = 0; q[b + 1] = sin(yaw / 2); q[b + 2] = 0; q[b + 3] = cos(yaw / 2); }
  this.mat[i] = mat; this.state[i] = 0; this.hp[i] = o.hp || (mat ? .8 : 1); this.tint[i] = .82 + this.rnd() * .36; this.bid[i] = o.b == null ? -1 : o.b; this.grounded[i] = o.ground ? 1 : 0; this.rot(i); this.dirty = true;
  this.below[i] = o.rest ? o.rest.slice() : null; return i;
};
D.rot = function (i) {
  var q = this.q, b = i * 4, R = this.R, r = i * 9, x = q[b], y = q[b + 1], z = q[b + 2], w = q[b + 3];
  R[r] = 1 - 2 * (y * y + z * z); R[r + 1] = 2 * (x * y + w * z); R[r + 2] = 2 * (x * z - w * y); R[r + 3] = 2 * (x * y - w * z); R[r + 4] = 1 - 2 * (x * x + z * z); R[r + 5] = 2 * (y * z + w * x); R[r + 6] = 2 * (x * z + w * y); R[r + 7] = 2 * (y * z - w * x); R[r + 8] = 1 - 2 * (x * x + y * y);
};

/* ───── 칸 적기 ───── 조각의 면을 0.4m 간격으로 짚어, 지나는 칸마다 윗면과 아랫면 높이를 적는다 */
D.cellKey = function (cx, cz) { return (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) & (this.H - 1); };
D.put = function (i) {
  var a = i * 3, r = i * 9, e = this.e, R = this.R, p = this.p, ex = e[a], ey = e[a + 1], ez = e[a + 2], nx = Math.ceil(ex * 2 / .4) + 1, ny = Math.ceil(ey * 2 / .4) + 1, nz = Math.ceil(ez * 2 / .4) + 1, u, v, t;
  /* 가장 곧게 선 축은 짚지 않고 두께로 셈한다 */
  var u0 = abs(R[r + 1]), u1 = abs(R[r + 4]), u2 = abs(R[r + 7]), ax = u1 >= u0 && u1 >= u2 ? 1 : u0 >= u2 ? 0 : 2, n1 = ax === 0 ? ny : nx, n2 = ax === 2 ? ny : nz, A = ax === 0 ? 1 : 0, C = ax === 2 ? 1 : 2, hA = e[a + A], hC = e[a + C], hT = e[a + ax];
  var half = hT / abs(R[r + ax * 3 + 1]);
  for (u = 0; u < n1; u++) for (v = 0; v < n2; v++) {
    var s = (u / (n1 - 1) * 2 - 1) * hA * .96, w = (v / (n2 - 1) * 2 - 1) * hC * .96, x = p[a] + R[r + A * 3] * s + R[r + C * 3] * w, y = p[a + 1] + R[r + A * 3 + 1] * s + R[r + C * 3 + 1] * w, z = p[a + 2] + R[r + A * 3 + 2] * s + R[r + C * 3 + 2] * w, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (t = this.own[i]; t >= 0; t = this.nLink[t]) if (this.nCx[t] === cx && this.nCz[t] === cz) break;
    if (t >= 0) { this.nTop[t] = max(this.nTop[t], y + half); this.nBot[t] = min(this.nBot[t], y - half); continue; }
    t = this.free; if (t < 0) return; this.free = this.nNext[t]; var k = this.cellKey(cx, cz);
    this.nCx[t] = cx; this.nCz[t] = cz; this.nOwn[t] = i; this.nTop[t] = y + half; this.nBot[t] = y - half; this.nNext[t] = this.head[k]; this.nPrev[t] = -1 - k; if (this.head[k] >= 0) this.nPrev[this.head[k]] = t; this.head[k] = t; this.nLink[t] = this.own[i]; this.own[i] = t;
  }
};
D.take = function (i) {        /* 칸에서 빼고, 그 위에 얹혀 있던 안착 조각을 깨운다 */
  for (var t = this.own[i], nx; t >= 0; t = nx) {
    nx = this.nLink[t]; for (var s = this.head[this.cellKey(this.nCx[t], this.nCz[t])]; s >= 0; s = this.nNext[s]) { var j = this.nOwn[s]; if (j !== i && this.state[j] === 2 && this.nCx[s] === this.nCx[t] && this.nCz[s] === this.nCz[t] && this.nBot[s] > this.nBot[t] - .05) this.look[j] = 1; }
    if (this.nPrev[t] < 0) this.head[-1 - this.nPrev[t]] = this.nNext[t]; else this.nNext[this.nPrev[t]] = this.nNext[t]; if (this.nNext[t] >= 0) this.nPrev[this.nNext[t]] = this.nPrev[t];
    this.nNext[t] = this.free; this.free = t;
  }
  this.own[i] = -1; this.todo = true;
};
/* (x, z) 칸에서 y 아래에 있는 가장 높은 면. 없으면 땅 */
D.top = function (x, y, z, self) {
  var cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), best = this.floor(x, z);
  for (var t = this.head[this.cellKey(cx, cz)]; t >= 0; t = this.nNext[t]) { var h = this.nTop[t]; if (h > best && h <= y && this.nOwn[t] !== self && this.nCx[t] === cx && this.nCz[t] === cz) best = h; }
  return best;
};
/* 그 점이 서 있는 조각의 안쪽인가 */
D.solid = function (x, y, z, self) { var cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (var t = this.head[this.cellKey(cx, cz)]; t >= 0; t = this.nNext[t]) if (this.nCx[t] === cx && this.nCz[t] === cz && y < this.nTop[t] - .05 && y > this.nBot[t] + .05) { var j = this.nOwn[t]; if (j !== self && this.state[j] === 0 && this.inside(j, x, y, z, .02)) return j; } return -1; };
D.inside = function (i, x, y, z, pad) { var a = i * 3, r = i * 9, R = this.R, e = this.e; x -= this.p[a]; y -= this.p[a + 1]; z -= this.p[a + 2]; return abs(x * R[r] + y * R[r + 1] + z * R[r + 2]) <= e[a] + pad && abs(x * R[r + 3] + y * R[r + 4] + z * R[r + 5]) <= e[a + 1] + pad && abs(x * R[r + 6] + y * R[r + 7] + z * R[r + 8]) <= e[a + 2] + pad; };

/* ───── 건물 쌓기 ───── */
D.buildWall = function (o) {
  var b = this.buildings.length, L = o.length || 20, Hh = o.height || 6, T = o.thick || 1.6, bw = o.block || 1.5, bh = o.course || .75, c = cos(o.yaw || 0), s = sin(o.yaw || 0), rows = Math.round(Hh / bh), layers = 2, self = this, g = .012; this.buildings.push({ kind: 'wall', x: o.x, z: o.z, from: this.n });
  function at(lx, y, lz, hx, hy, hz, gr) { var x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c; self.add(x, y, z, hx - g, hy - g * .5, hz - g, o.yaw || 0, 0, { b: b, ground: gr }); }
  var base = this.floor(o.x, o.z);
  for (var r = 0; r < rows; r++) for (var l = 0; l < layers; l++) {
    var off = (r + l) % 2 ? bw / 2 : 0, x0 = -L / 2, gate = o.gate && r * bh < o.gate.h, sill = o.gate && !gate && (r - 1) * bh < o.gate.h, gw = o.gate ? o.gate.w / 2 + (sill ? .75 : 0) : 0;
    for (var x = x0 - off; x < L / 2 - .01; x += bw) {
      var a = max(x, x0), e = min(x + bw, L / 2); if (e - a < .1) continue;
      if (gate || sill) { var ga = (o.gate.x || 0) - gw, gb = ga + gw * 2; if (a >= ga - .01 && e <= gb + .01) continue; if (a < ga && e > ga) e = ga; if (e > gb && a < gb) a = gb; if (e - a < .1) continue; }
      at((a + e) / 2, base + (r + .5) * bh, (l - .5) * T / 2, (e - a) / 2, bh / 2, T / 4, r === 0);
    }
    if (sill) at(o.gate.x || 0, base + (r + .5) * bh, (l - .5) * T / 2, gw, bh / 2, T / 4, false);      /* 성문 위를 가로지르는 긴 돌 */
  }
  /* 성가퀴 */
  if (o.merlon !== false) for (x = -L / 2 + .5; x < L / 2 - .2; x += 1.9) at(x + .1, base + rows * bh + .45, -T / 4 - .05, .5, .45, .26);
  this.buildings[b].to = this.n; return b;
};
D.buildTower = function (o) {
  var b = this.buildings.length, R = o.radius || 3, Hh = o.height || 10, bh = o.course || .75, T = o.thick || .95, n = o.around || 12, rows = Math.round(Hh / bh), base = this.floor(o.x, o.z), g = .012; this.buildings.push({ kind: 'tower', x: o.x, z: o.z, from: this.n, rows: rows, around: n, R: R });
  for (var r = 0; r < rows; r++) for (var i = 0; i < n; i++) { var a = (i + (r % 2 ? .5 : 0)) / n * 2 * PI, rr = R - T / 2, hw = R * Math.tan(PI / n) * .985; this.add(o.x + sin(a) * rr, base + (r + .5) * bh, o.z + cos(a) * rr, hw - g, bh / 2 - g * .5, T / 2, a, 0, { b: b, ground: r === 0 }); }
  /* 윗바닥 널과 성가퀴, 깃대 */
  var y = base + rows * bh, k; for (k = -3; k <= 3; k++) { var z = k * R * .27, hl = sqrt(max(.2, R * R * .93 - z * z)); this.add(o.x, y + .08, o.z + z, hl, .08, R * .13, 0, 1, { b: b }); }
  for (i = 0; i < n; i += 2) { a = i / n * 2 * PI; this.add(o.x + sin(a) * (R - .28), y + .62, o.z + cos(a) * (R - .28), .5, .45, .26, a, 0, { b: b }); }
  if (o.pole !== false) this.buildings[b].pole = this.add(o.x, y + .17 + 2.6, o.z, .07, 2.6, .07, 0, 1, { b: b, hp: 2 });
  this.buildings[b].to = this.n; return b;
};
/* 통나무집: 네 벽은 번갈아 엇물린 통나무, 그 위에 들보와 지붕널. cols 는 길이 방향의 토막 수 */
D.buildHouse = function (o) {
  var b = this.buildings.length, L = o.length || 8, Wd = o.width || 6, Hh = o.height || 3.3, lh = .33, rows = Math.round(Hh / lh), c = cos(o.yaw || 0), s = sin(o.yaw || 0), yaw = o.yaw || 0, self = this, base = this.floor(o.x, o.z), ids = [], r, i, k; this.buildings.push({ kind: 'house', x: o.x, z: o.z, from: this.n });
  function at(lx, y, lz, hx, hy, hz, ex) { ex = ex || {}; ex.b = b; return self.add(o.x + lx * c + lz * s, y, o.z - lx * s + lz * c, hx, hy, hz, yaw, 1, ex); }
  for (r = 0; r < rows; r++) { var y = base + (r + .5) * lh, cut = r % 2 ? .6 : 0; for (k = -1; k <= 1; k += 2) {
    var door = k === 1 && r < rows * .62, n = 2; for (i = 0; i < n; i++) { var xa = -L / 2 - .2 + i * (L + .4) / n + (i ? cut - .3 : 0), xb = -L / 2 - .2 + (i + 1) * (L + .4) / n + (i < n - 1 ? cut - .3 : 0); if (door) { if (i === 0) xb = min(xb, -.75); else xa = max(xa, .75); } at((xa + xb) / 2, y, k * Wd / 2, (xb - xa) / 2 - .01, lh / 2 - .004, .15, { ground: r === 0 }); }
    for (i = 0; i < 2; i++) at(k * L / 2, y, (i - .5) * (Wd - .3) / 2, .15, lh / 2 - .004, (Wd - .3) / 4 - .01, { ground: r === 0 }); } }
  /* 박공 지붕: 서까래를 겸한 판자. 비탈을 따라 기울여 얹는다 */
  var top = base + rows * lh, rise = Wd * .36, tilt = Math.atan2(rise, Wd / 2 + .45), sl = sqrt(rise * rise + (Wd / 2 + .45) * (Wd / 2 + .45)), m = Math.round(L / .62) + 1;
  for (i = 0; i < 5; i++) at(-L / 2 + .1 + i * (L - .2) / 4, top + rise / 2, 0, .11, rise / 2, .11);
  for (i = 0; i < 4; i++) ids.push(at(-L / 2 + (i + .5) * L / 4, top + rise + .1, 0, L / 8 + .1, .1, .12));      /* 마룻대: 지붕널은 모두 여기에 기댄다 */
  for (i = 0; i < 5; i++) at(-L / 2 + .1 + i * (L - .2) / 4, top + .0, 0, .1, .1, Wd / 2 + .1, { hp: 1.2 });
  for (k = -1; k <= 1; k += 2) for (i = 0; i < m; i++) { var lx = -L / 2 - .2 + (i + .5) * (L + .4) / m, h = k * tilt / 2, qy = yaw / 2, sx = sin(h), cx = cos(h), sy = sin(qy), cy = cos(qy); at(lx, top + rise / 2 + .12, k * (Wd / 2 + .45) / 2, (L + .4) / m / 2 - .01, .05, sl / 2, { rest: [ids[clamp(Math.floor((lx / L + .5) * 4), 0, 3)]], q: [sx * cy, cx * sy, -sx * sy, cx * cy] }); }
  this.buildings[b].to = this.n; return b;
};

/* 다 쌓은 뒤: 아래에서 받치는 조각과 옆에서 맞물린 조각을 찾는다 */
D.ready = function () {
  this.built = this.n; this.p0.set(this.p); this.q0.set(this.q); this.head.fill(-1); this.own.fill(-1); this.free = 0; for (var i = 0; i < this.nodes; i++) this.nNext[i] = i + 1 < this.nodes ? i + 1 : -1;
  for (i = 0; i < this.n; i++) this.put(i);
  for (i = 0; i < this.n; i++) { this.below[i] = this.below[i] || []; this.above[i] = []; this.side[i] = []; }
  for (i = 0; i < this.n; i++) { var seen = {}; for (var t = this.own[i]; t >= 0; t = this.nLink[t]) for (var s = this.head[this.cellKey(this.nCx[t], this.nCz[t])]; s >= 0; s = this.nNext[s]) {
    var j = this.nOwn[s]; if (j === i || seen[j] || this.bid[j] !== this.bid[i] || this.nCx[s] !== this.nCx[t] || this.nCz[s] !== this.nCz[t]) continue; var gap = this.nBot[t] - this.nTop[s];
    if (abs(gap) < .2 && this.p[j * 3 + 1] < this.p[i * 3 + 1] - .03) { seen[j] = 1; if (this.below[i].indexOf(j) < 0) this.below[i].push(j); } else if (abs(this.p[j * 3 + 1] - this.p[i * 3 + 1]) < .05 && !this.grounded[i]) { seen[j] = 1; this.side[i].push(j); } } }
  this.need = new Float32Array(this.max);      /* 처음 받치던 조각의 수. orphans = 받칠 것 없이 떠 있게 잘못 쌓은 조각(0 이어야 한다) */ this.orphans = 0;
  for (i = 0; i < this.n; i++) { for (j = 0; j < this.below[i].length; j++) this.above[this.below[i][j]].push(i); this.need[i] = this.below[i].length; if (!this.grounded[i] && !this.below[i].length) this.orphans++; }
  this.keep = { hp: new Float32Array(this.hp), seed: this.seed }; this.dirty = true;
};
D.reset = function () {
  this.n = this.built; this.seed = this.keep.seed; this.p.set(this.p0); this.q.set(this.q0); this.hp.set(this.keep.hp); this.v.fill(0); this.w.fill(0); this.state.fill(0); this.wait.fill(0); this.look.fill(0); this.shots.length = 0; this.dlife.fill(0); this.dpos.fill(-999); this.dlook.fill(0); this.active = 0;
  this.head.fill(-1); this.own.fill(-1); this.free = 0; for (var i = 0; i < this.nodes; i++) this.nNext[i] = i + 1 < this.nodes ? i + 1 : -1; for (i = 0; i < this.n; i++) { this.rot(i); this.put(i); } this.dirty = true; this.todo = false;
};

/* ───── 맞기 ───── */
D.loose = function (i, vx, vy, vz, spin) {
  if (this.state[i] === 1) return; if (this.own[i] >= 0) this.take(i); var a = i * 3; this.state[i] = 1; this.v[a] = vx; this.v[a + 1] = vy; this.v[a + 2] = vz; this.w[a] = (this.rnd() - .5) * spin; this.w[a + 1] = (this.rnd() - .5) * spin; this.w[a + 2] = (this.rnd() - .5) * spin; this.quiet[i] = 0; this.age[i] = 0; this.wait[i] = 0; this.look[i] = 0; this.active++; this.todo = true; this.dirty = true;
};
D.hit = function (x, y, z, r, power, dir) {
  r = r || 1.6; power = power || 1; dir = dir || [0, 0, 0]; var n = 0, i, a, m = 0;
  for (i = 0; i < this.n; i++) {
    a = i * 3; if (this.state[i] === 1) continue; var dx = this.p[a] - x, dy = this.p[a + 1] - y, dz = this.p[a + 2] - z, R = this.R, q = i * 9, e = this.e;
    /* 조각 안에서 맞은 점에 가장 가까운 곳까지의 거리: 긴 통나무도 제대로 맞는다 */
    var lx = -(dx * R[q] + dy * R[q + 1] + dz * R[q + 2]), ly = -(dx * R[q + 3] + dy * R[q + 4] + dz * R[q + 5]), lz = -(dx * R[q + 6] + dy * R[q + 7] + dz * R[q + 8]); lx -= clamp(lx, -e[a], e[a]); ly -= clamp(ly, -e[a + 1], e[a + 1]); lz -= clamp(lz, -e[a + 2], e[a + 2]); var d = sqrt(lx * lx + ly * ly + lz * lz); if (d > r * 1.7) continue;
    this.hp[i] -= power * 1.5 * (1 - d / (r * 1.7)); if (this.hp[i] > 0) continue;
    var L = sqrt(dx * dx + dy * dy + dz * dz) || 1, k = power * (3.4 + this.rnd() * 3) * (1 - d / (r * 1.9)), vol = sqrt(.5 / (.15 + e[a] * e[a + 1] * e[a + 2] * 8)); k *= clamp(vol, .6, 1.5); m += this.mat[i];
    this.loose(i, dx / L * k + dir[0] * k * .9, dy / L * k * .6 + 1.2 * power * this.rnd() + dir[1] * k * .3, dz / L * k + dir[2] * k * .9, 7); n++;
  }
  var wood = n && m / n > .5 ? 1 : 0, c = Math.round(10 + 9 * power); for (i = 0; i < c; i++) this.puff(x + (this.rnd() - .5) * r, y + (this.rnd() - .5) * r, z + (this.rnd() - .5) * r, 2.4 * power, 1.2 + this.rnd() * 1.2, wood);
  /* 부스러기: 작은 돌조각이나 나뭇조각. 이것도 바닥에 남는다 */
  if (n) for (i = 0; i < 9; i++) { var s = .07 + this.rnd() * .11, j = this.add(x + (this.rnd() - .5) * r, y + (this.rnd() - .3) * r, z + (this.rnd() - .5) * r, wood ? s * 3.2 : s * 1.2, s * .7, wood ? s * .6 : s, this.rnd() * 6, wood, {}); if (j < 0) break; this.below[j] = []; this.above[j] = []; this.side[j] = []; this.need[j] = 0; this.loose(j, (this.rnd() - .5) * 9 * power - dir[0] * 3, 2 + this.rnd() * 5 * power, (this.rnd() - .5) * 9 * power - dir[2] * 3, 16); }
  this.todo = true; return n;
};
/* 받침 살피기: 땅에서부터 이어져 있지 않은 조각을 모아 덩어리째 기울여 떨어뜨린다 */
D.support = function () {
  this.todo = false; var n = this.built, ok = this.touch, i, j, k, ch = true, it = 0; ok.fill(0, 0, n);
  for (i = 0; i < n; i++) if (this.state[i] === 0 && this.grounded[i]) ok[i] = 1;
  while (ch && it++ < 60) { ch = false; for (i = 0; i < n; i++) {
    if (ok[i] || this.state[i]) continue; var b = this.below[i], c = 0; for (k = 0; k < b.length; k++) if (ok[b[k]]) c++;
    if (b.length && c && c >= this.need[i] * .34) { ok[i] = 1; ch = true; continue; }
    /* 옆 맞물림: 양옆이 모두 버티면 한 칸쯤은 아치처럼 걸려 있다 */
    var s = this.side[i], l = 0, r = 0, a = i * 3; for (k = 0; k < s.length; k++) if (ok[s[k]] === 1) { j = s[k] * 3; if ((this.p[j] - this.p[a]) * this.R[i * 9] + (this.p[j + 2] - this.p[a + 2]) * this.R[i * 9 + 2] > 0) l = 1; else r = 1; } if (l && r) { ok[i] = 2; ch = true; }
  } }
  var B = this.buildings; this.balance(ok);
  for (var q = 0; q < B.length; q++) {
    var f = B[q].from, t = B[q].to, c1 = 0, x = 0, z = 0, y0 = 1e9, c2 = 0, hx = 0, hz = 0; for (i = f; i < t; i++) { if (this.state[i]) { if (this.p0[i * 3 + 1] < this.p0[f * 3 + 1] + 20) { c2++; hx += this.p0[i * 3]; hz += this.p0[i * 3 + 2]; } continue; } if (ok[i] || this.wait[i] > 0) continue; c1++; x += this.p[i * 3]; z += this.p[i * 3 + 2]; y0 = min(y0, this.p[i * 3 + 1]); }
    if (!c1) continue; x /= c1; z /= c1; var dx = c2 ? hx / c2 - x : 0, dz = c2 ? hz / c2 - z : 0, L = sqrt(dx * dx + dz * dz); if (L < .15) { L = this.rnd() * 6.28; dx = sin(L); dz = cos(L); } else { dx /= L; dz /= L; }
    var rate = B[q].kind === 'tower' ? .62 : .16;
    for (i = f; i < t; i++) { if (this.state[i] || ok[i] || this.wait[i] > 0) continue; a = i * 3; var h = this.p[a + 1] - y0; this.wait[i] = .03 + h * .035 + this.rnd() * .07;      /* 아래부터 위로 차례로 무너진다 */
      this.bigV[a] = dx * rate * h; this.bigV[a + 1] = -.2; this.bigV[a + 2] = dz * rate * h; this.bigW[a] = dz * rate; this.bigW[a + 1] = 0; this.bigW[a + 2] = -dx * rate; }
  }
};

/* 균형: 탑은 한 층이 한쪽으로 크게 패면 그 위가 통째로 넘어가고, 집은 조각의 4분의 1을 잃으면 윗부분이 주저앉는다 */
D.balance = function (ok) {
  for (var q = 0; q < this.buildings.length; q++) {
    var b = this.buildings[q], i, r, c, sx, sz, p = this.p0;
    if (b.kind === 'tower') for (r = 0; r < b.rows; r++) {
      for (c = sx = sz = 0, i = b.from + r * b.around; i < b.from + (r + 1) * b.around; i++) if (ok[i]) { c++; sx += p[i * 3] - b.x; sz += p[i * 3 + 2] - b.z; }
      if (c > b.around * .7 && sqrt(sx * sx + sz * sz) < c * b.R * .2) continue;
      for (i = b.from + (r + 1) * b.around; i < b.to; i++) ok[i] = 0; break;
    } else if (b.kind === 'house') { for (c = 0, i = b.from; i < b.to; i++) if (ok[i]) c++; if (c < (b.to - b.from) * .75) { var y = p[b.from * 3 + 1] + .8; for (i = b.from; i < b.to; i++) if (p[i * 3 + 1] > y) ok[i] = 0; } }
  }
};

/* ───── 날아오는 돌 · 포탄 ───── */
D.fire = function (o) { var T = o.time || 1.6, f = o.from, t = o.to, g = this.gravity; this.shots.push({ x: f[0], y: f[1], z: f[2], vx: (t[0] - f[0]) / T, vy: (t[1] - f[1]) / T + g * T / 2, vz: (t[2] - f[2]) / T, r: o.radius || 1.7, power: o.power || 1, size: o.size || .32, age: 0, skip: o.skip == null ? -1 : o.skip }); };
D.fly = function (dt) {
  for (var k = this.shots.length - 1; k >= 0; k--) {
    var s = this.shots[k], n = 5, h = dt / n, hit = false; s.age += dt;
    for (var i = 0; i < n && !hit; i++) { s.vy -= this.gravity * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; var V = sqrt(s.vx * s.vx + s.vy * s.vy + s.vz * s.vz) || 1;
      if (this.solid(s.x, s.y, s.z, -1) >= 0) { this.hit(s.x, s.y, s.z, s.r, s.power, [s.vx / V, s.vy / V, s.vz / V]); hit = true; }
      else if (s.y <= this.floor(s.x, s.z) + s.size * .5) { for (var q = 0; q < 9; q++) this.puff(s.x, s.y + .2, s.z, 1.6, 1.1, 0); hit = true; } }
    if (hit || s.age > 12) this.shots.splice(k, 1);
  }
};

/* ───── 흙먼지 ───── */
D.puff = function (x, y, z, sp, size, wood) { var i = this.di, k = i * 3; this.di = (i + 1) % this.dcap; var a = this.rnd() * 6.283, r = this.rnd() * sp; this.dpos[k] = x; this.dpos[k + 1] = y; this.dpos[k + 2] = z; this.dvel[k] = cos(a) * r; this.dvel[k + 1] = .3 + this.rnd() * sp * .35; this.dvel[k + 2] = sin(a) * r; this.dage[i] = 0; this.dlife[i] = 2.6 + this.rnd() * 2.8; this.dsize[i] = size; this.dlook[k + 2] = wood || 0; };
D.dust = function (dt, wind) {
  var c = 0, wx = 0, wz = 0, dr = Math.exp(-1.7 * dt); if (wind) { wx = wind.x * wind.speed * .22; wz = wind.z * wind.speed * .22; }
  for (var i = 0, k = 0; i < this.dcap; i++, k += 3) { if (this.dlife[i] <= 0) continue; this.dage[i] += dt; var u = this.dage[i] / this.dlife[i]; if (u >= 1) { this.dlife[i] = 0; this.dlook[k + 1] = 0; this.dpos[k + 1] = -999; continue; }
    var v = this.dvel, p = this.dpos; v[k] = wx + (v[k] - wx) * dr; v[k + 1] = .12 + (v[k + 1] - .12) * dr; v[k + 2] = wz + (v[k + 2] - wz) * dr; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt; this.dlook[k] = this.dsize[i] * (1 + 2.6 * sqrt(u)); this.dlook[k + 1] = min(1, u * 14) * (1 - u) * (1 - u); c++; }
  this.dalive = c;
};

/* ───── 한 걸음 ───── */
D.step = function (dt, wind) {
  dt = min(dt, .05); if (!(dt > 0)) return; this.time += dt;
  if (this.shots.length) this.fly(dt);
  if (this.todo) { this.wake(); this.support(); }
  var i, n = dt > .0175 ? Math.ceil(dt / .0168) * 2 : 2, h = dt / n, s;
  for (i = 0; i < this.built; i++) if (this.wait[i] > 0) { this.wait[i] -= dt; if (this.wait[i] <= 0 && this.state[i] === 0) { var a = i * 3, vx = this.bigV[a], vy = this.bigV[a + 1], vz = this.bigV[a + 2]; this.loose(i, vx, vy, vz, .5); this.w[a] += this.bigW[a]; this.w[a + 2] += this.bigW[a + 2]; if (this.rnd() < .22) this.puff(this.p[a], this.p[a + 1], this.p[a + 2], 1, 1, this.mat[i]); } }
  if (this.active) { for (s = 0; s < n; s++) this.move(h, s === n - 1); this.dirty = true; }
  if (this.dalive || this.active || this.shots.length || this.dlife[(this.di + this.dcap - 1) % this.dcap] > 0) this.dust(dt, wind);
};
D.wake = function () { for (var i = 0; i < this.n; i++) if (this.look[i]) { this.look[i] = 0; if (this.state[i] === 2) this.loose(i, 0, 0, 0, .2); } };

var SX = [-1, 1, -1, 1, -1, 1, -1, 1, 0, 0, 0, 0], SY = [-1, -1, 1, 1, -1, -1, 1, 1, -1, 1, 0, 0], SZ = [-1, -1, -1, -1, 1, 1, 1, 1, 0, 0, -1, 1];
D.move = function (dt, last) {
  var p = this.p, v = this.v, w = this.w, q = this.q, e = this.e, R = this.R, act = 0, g = this.gravity * dt;
  for (var i = 0; i < this.n; i++) {
    if (this.state[i] !== 1) continue; act++;
    var a = i * 3, r = i * 9, b = i * 4, ex = e[a], ey = e[a + 1], ez = e[a + 2], rad = sqrt(ex * ex + ey * ey + ez * ez); this.age[i] += dt;
    v[a + 1] -= g; var px = p[a], pz = p[a + 2]; p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt;
    /* 서 있는 벽 속으로 들어가면 되돌리고 튕긴다 */
    if ((v[a] * v[a] + v[a + 2] * v[a + 2]) > .09 && this.solid(p[a], p[a + 1], p[a + 2], i) >= 0 && this.solid(px, p[a + 1], pz, i) < 0) { p[a] = px; p[a + 2] = pz; v[a] *= -.22; v[a + 2] *= -.22; }
    var wx = w[a], wy = w[a + 1], wz = w[a + 2], qx = q[b], qy = q[b + 1], qz = q[b + 2], qw = q[b + 3], hd = dt * .5;
    q[b] += hd * (wx * qw + wy * qz - wz * qy); q[b + 1] += hd * (wy * qw + wz * qx - wx * qz); q[b + 2] += hd * (wz * qw + wx * qy - wy * qx); q[b + 3] += hd * (-wx * qx - wy * qy - wz * qz); var l = 1 / sqrt(q[b] * q[b] + q[b + 1] * q[b + 1] + q[b + 2] * q[b + 2] + q[b + 3] * q[b + 3]); q[b] *= l; q[b + 1] *= l; q[b + 2] *= l; q[b + 3] *= l; this.rot(i);
    /* 모서리마다 바닥과 만나는지 본다. 긴 목재는 가운데 점도 본다 */
    var cnt = 0, deep = 0, ix = 3 / (ey * ey + ez * ez + .004), iy = 3 / (ex * ex + ez * ez + .004), iz = 3 / (ex * ex + ey * ey + .004), pts = max(ex, ez, ey) > 1.1 ? 12 : 8, long = ex > ez ? (ex > ey ? 0 : 1) : ez > ey ? 2 : 1, hard = 0;
    for (var c = 0; c < pts; c++) {
      var sx = SX[c] * ex, sy = SY[c] * ey, sz = SZ[c] * ez; if (c > 7) { var f = (c & 1 ? 1 : -1) * .5; sx = long === 0 ? ex * f * (c > 9 ? .2 : 1) : 0; sy = long === 1 ? ey * f * (c > 9 ? .2 : 1) : 0; sz = long === 2 ? ez * f * (c > 9 ? .2 : 1) : 0; }
      var ox = R[r] * sx + R[r + 3] * sy + R[r + 6] * sz, oy = R[r + 1] * sx + R[r + 4] * sy + R[r + 7] * sz, oz = R[r + 2] * sx + R[r + 5] * sy + R[r + 8] * sz; if (c > 7) { var th = abs(R[r + 1]) * ex + abs(R[r + 4]) * ey + abs(R[r + 7]) * ez - abs(long === 0 ? R[r + 1] * ex : long === 1 ? R[r + 4] * ey : R[r + 7] * ez); oy -= th; }
      var y = p[a + 1] + oy, gy = this.top(p[a] + ox, y + .34, p[a + 2] + oz, i), pen = gy - y; if (pen <= 0) continue; cnt++; if (pen > deep) deep = pen;
      var ux = v[a] + wy * oz - wz * oy, uy = v[a + 1] + wz * ox - wx * oz, uz = v[a + 2] + wx * oy - wy * ox, imp; if (uy < hard) hard = uy;
      /* 위로 미는 충격: 도는 관성은 조각 축 기준으로 셈해 되돌린다 */
      if (uy < 0) { var tx = -oz, tz = ox, L0 = tx * R[r] + tz * R[r + 2], L1 = tx * R[r + 3] + tz * R[r + 5], L2 = tx * R[r + 6] + tz * R[r + 8], k = 1 / (1 + L0 * L0 * ix + L1 * L1 * iy + L2 * L2 * iz), bounce = uy < -1.6 ? 1.22 : 1; imp = -uy * bounce * k; v[a + 1] += imp; var A0 = L0 * ix * imp, A1 = L1 * iy * imp, A2 = L2 * iz * imp; wx += R[r] * A0 + R[r + 3] * A1 + R[r + 6] * A2; wy += R[r + 1] * A0 + R[r + 4] * A1 + R[r + 7] * A2; wz += R[r + 2] * A0 + R[r + 5] * A1 + R[r + 8] * A2;
        /* 마찰 */
        var ul = sqrt(ux * ux + uz * uz); if (ul > .001) { var fr = min(.62 * imp, ul * .5 * k) / ul, jx = -ux * fr, jz = -uz * fr; v[a] += jx; v[a + 2] += jz; tx = oy * jz; var ty = oz * jx - ox * jz; tz = -oy * jx; L0 = (tx * R[r] + ty * R[r + 1] + tz * R[r + 2]) * ix; L1 = (tx * R[r + 3] + ty * R[r + 4] + tz * R[r + 5]) * iy; L2 = (tx * R[r + 6] + ty * R[r + 7] + tz * R[r + 8]) * iz; wx += R[r] * L0 + R[r + 3] * L1 + R[r + 6] * L2; wy += R[r + 1] * L0 + R[r + 4] * L1 + R[r + 7] * L2; wz += R[r + 2] * L0 + R[r + 5] * L1 + R[r + 8] * L2; } }
    }
    if (deep > 0) p[a + 1] += min(deep > .02 ? (deep - .01) * .35 : 0, .05);
    if (cnt) { var dm = Math.exp(-(1.1 + min(6, this.age[i] * .55)) * dt), dw = Math.exp(-(1.8 + min(9, this.age[i] * .8)) * dt); v[a] *= dm; v[a + 2] *= dm; wx *= dw; wy *= dw; wz *= dw; }
    var wl = sqrt(wx * wx + wy * wy + wz * wz), wm = 14 / max(1, rad); if (wl > wm) { wx *= wm / wl; wy *= wm / wl; wz *= wm / wl; wl = wm; } w[a] = wx; w[a + 1] = wy; w[a + 2] = wz;
    var vl = sqrt(v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]); if (vl > 22) { v[a] *= 22 / vl; v[a + 1] *= 22 / vl; v[a + 2] *= 22 / vl; }
    /* 비탈: 쌓인 높이가 45° 보다 가파르면 낮은 쪽으로 미끄러진다. 돌무더기가 기둥처럼 서지 않고 퍼진다 */
    if (last && cnt && this.age[i] < 5) { var hy = p[a + 1] + ey, s = .55 + rad * .35, gx = this.top(p[a] + s, hy, p[a + 2], i) - this.top(p[a] - s, hy, p[a + 2], i), gz = this.top(p[a], hy, p[a + 2] + s, i) - this.top(p[a], hy, p[a + 2] - s, i), gl = sqrt(gx * gx + gz * gz); if (gl > 2 * s && p[a + 1] - ey > this.floor(p[a], p[a + 2]) + .5) { var pu = min(1, gl / (4 * s)) * 9 * dt * 2 / gl; v[a] -= gx * pu; v[a + 2] -= gz * pu; this.quiet[i] = 0; } }
    /* 떨어진 순간의 먼지 */
    if (hard < -3.2 && rad > .3) { if (this.rnd() < .34) this.puff(p[a], p[a + 1] - ey * .5, p[a + 2], min(3, -hard * .3), .6 + rad * .8, this.mat[i]); if (this.onLand && rad > .6) this.onLand(p[a], p[a + 2], rad); }
    /* 안착: 조용한 시간이 0.25초를 넘으면 멈추고 칸에 윗면을 적는다 */
    if (cnt && vl < .32 && wl * rad < .34) this.quiet[i] += dt; else this.quiet[i] = max(0, this.quiet[i] - dt * .5);
    if (cnt && (this.quiet[i] > .25 && cnt > 1 || (this.age[i] > 6 && vl < 1))) { this.settle(i); act--; }
  }
  this.active = act;
};
/* 마지막 자리 맞춤: 가장 깊이 박힌 모서리 또는 가장 가까운 바닥에 밑면을 댄다 */
D.settle = function (i) { var g = this.gap(i), a = i * 3; if (g > 0) this.p[a + 1] -= min(g, .3); else if (g < -.06) this.p[a + 1] += min(-g - .04, .12); this.v[a] = this.v[a + 1] = this.v[a + 2] = this.w[a] = this.w[a + 1] = this.w[a + 2] = 0; this.state[i] = 2; this.put(i); };
/* 밑면과 그 아래 바닥 사이의 가장 좁은 틈(m). + 떠 있음, - 박힘 */
D.gap = function (i) { var a = i * 3, r = i * 9, R = this.R, e = this.e, best = 1e9; for (var c = 0; c < 27; c++) { var sx = (c % 3 - 1) * e[a], sy = (((c / 3) | 0) % 3 - 1) * e[a + 1], sz = (((c / 9) | 0) - 1) * e[a + 2], x = this.p[a] + R[r] * sx + R[r + 3] * sy + R[r + 6] * sz, y = this.p[a + 1] + R[r + 1] * sx + R[r + 4] * sy + R[r + 7] * sz, z = this.p[a + 2] + R[r + 2] * sx + R[r + 5] * sy + R[r + 8] * sz; best = min(best, y - this.top(x, y + .34, z, i)); } return best; };

/* 검사용: 서 있는 · 떨어지는 · 안착한 수, 안착했는데 떠 있는 조각의 수와 가장 큰 틈 */
D.audit = function () { var s = [0, 0, 0], fl = 0, w = 0, under = 0; for (var i = 0; i < this.n; i++) { s[this.state[i]]++; if (this.state[i] === 2) { var g = this.gap(i); if (g > .08) fl++; w = max(w, g); } if (this.p[i * 3 + 1] < this.floor(this.p[i * 3], this.p[i * 3 + 2]) - .05) under++; } return { pieces: this.n, standing: s[0], falling: s[1], settled: s[2], floating: fl, maxGap: w, belowGround: under }; };

/* InstancedMesh 용 4×4(크기 포함: 한 변이 1 인 상자에 맞춘다). tintOut 을 주면 조각마다의 밝기 차이를 함께 쓴다 */
D.writeMatrices = function (mat, out, tintOut) {
  var c = 0, p = this.p, e = this.e, R = this.R; for (var i = 0; i < this.n; i++) { if (this.mat[i] !== mat) continue; var o = c * 16, a = i * 3, r = i * 9, x = e[a] * 2, y = e[a + 1] * 2, z = e[a + 2] * 2; out[o] = R[r] * x; out[o + 1] = R[r + 1] * x; out[o + 2] = R[r + 2] * x; out[o + 3] = 0; out[o + 4] = R[r + 3] * y; out[o + 5] = R[r + 4] * y; out[o + 6] = R[r + 5] * y; out[o + 7] = 0; out[o + 8] = R[r + 6] * z; out[o + 9] = R[r + 7] * z; out[o + 10] = R[r + 8] * z; out[o + 11] = 0; out[o + 12] = p[a]; out[o + 13] = p[a + 1]; out[o + 14] = p[a + 2]; out[o + 15] = 1; if (tintOut) tintOut[c] = this.tint[i]; c++; } return c;
};
/* 조각 하나의 자리(크기 없이). 깃대처럼 다른 것이 붙어 있을 때 쓴다 */
D.pose = function (i, m, lx, ly, lz) { var a = i * 3, r = i * 9, R = this.R; lx = lx || 0; ly = ly || 0; lz = lz || 0; for (var k = 0; k < 3; k++) { m[k] = R[r + k]; m[4 + k] = R[r + 3 + k]; m[8 + k] = R[r + 6 + k]; m[12 + k] = this.p[a + k] + R[r + k] * lx + R[r + 3 + k] * ly + R[r + 6 + k] * lz; } m[3] = m[7] = m[11] = 0; m[15] = 1; return m; };

P.Debris = Debris;
if (typeof module !== 'undefined' && module.exports) module.exports = Debris;
})(typeof window !== 'undefined' ? window : globalThis);
