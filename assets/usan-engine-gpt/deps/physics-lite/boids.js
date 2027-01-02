/* 우산노트 PHYSICS-LITE ① boids.js v1.0.0 (2027-01-02) — 군중·대열 회피 물리
   보병 · 기병 · 전차가 서로 겹치거나 통과하지 않고, 대열을 지키고, 장애물을 돌아가고, 부딪치면 무게에 따라 밀려난다.
   외부 라이브러리 0, WASM 0. 그리기와 상관없는 계산만 한다(three.js 를 몰라도 된다). 매 프레임 새로 만드는 객체 0개.

   쓰기
     var b = new UsanPhysics.Boids({ max: 600 });
     var g = b.addFormation({ type:'infantry', count:120, cols:20, x:0, z:0, heading:0, team:0 });
     b.addCircle(x, z, 반지름);  b.addBox(x, z, 가로/2, 세로/2, 각도);      // 장애물
     b.march(g, x, z, { run:false });                                        // 그 자리로 행군
     b.step(dt);                                                             // dt = 초
     b.writeMatrices('infantry', mesh.instanceMatrix.array, 바닥높이함수);   // 열 우선 4×4, InstancedMesh 에 그대로
   방향: heading 0 = +z 쪽. 앞 = (sin h, cos h)

   한 걸음의 차례
     1 부대 기준점이 목표로 간다. 뒤처진 병사가 많으면 기다리고, 적과 맞닿으면 미는 속도로 늦춘다
     2 Spatial Hash(계수 정렬)로 가까운 짝만 찾는다. 짝 목록 하나를 조향과 충돌이 함께 쓰고, 많이 움직이지 않았으면 몇 걸음 동안 다시 쓴다
     3 조향 = 대열 자리로 가기 + 장애물 돌아가기 + 거리 두기 + 부딪칠 상대 미리 비켜 가기 + 이웃과 속도 맞추기
     4 위치 보정을 겹침이 0.4% 아래가 될 때까지(최대 iterations 번, 보통 1~8번) 되풀이한다. 가벼운 쪽이 더 밀린다 */
(function (root) {
'use strict';
var P = root.UsanPhysics = root.UsanPhysics || {};
var sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI;
function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }

/* r 충돌 원(m). 보이는 몸은 그 98% 안에 들어가야 한다(SKIN): 남는 2%가 떠밀릴 때의 오차를 받아 몸끼리는 겹치지 않는다 · m 무게 비 · walk/run 속도(m/s) · acc 가속 · turn 회전(rad/s) · side 옆 미끄러짐을 줄이는 세기 · gap 대열 간격(원과 원 사이) · stride 보폭 · bob 걸을 때 오르내림 */
var TYPES = {
  infantry: { r: .46, m: 1,  walk: 1.7, run: 3.4, acc: 9,   turn: 6,   side: 0, gap: .34, stride: 1.5, bob: .05 },
  cavalry:  { r: 1.2, m: 7,  walk: 2.6, run: 7.5, acc: 6.5, turn: 2.8, side: 2, gap: .5,  stride: 3.2, bob: .07 },
  chariot:  { r: 1.85, m: 11, walk: 2.4, run: 6.5, acc: 4.5, turn: 2.0, side: 3, gap: .8,  stride: 3.2, bob: .02 }
};
var NAMES = Object.keys(TYPES), SKIN = .98;

function Boids(o) {
  o = o || {};
  var N = this.max = o.max || 1024;
  this.types = o.types || TYPES; this.n = 0; this.groups = []; this.time = 0;
  this.iterations = o.iterations || 20; this.seed = o.seed || 11;
  var f = function () { return new Float32Array(N); };
  this.x = f(); this.z = f(); this.vx = f(); this.vz = f(); this.h = f(); this.r = f(); this.im = f();
  this.sx = f(); this.sz = f();                     /* 대열 안의 자리(부대 기준) */
  this.phase = f(); this.gait = f(); this.stagger = f(); this.lx = f(); this.lz = f();   /* 걸음 · 비틀거림과 그 방향 */
  this.ax = f(); this.az = f(); this.nx = f(); this.nz = f(); this.nn = f();
  this.type = new Uint8Array(N); this.group = new Uint16Array(N); this.team = new Uint8Array(N);
  this.cand = []; this.cn = 0; this.obs = [];                                    /* {k:0 원, x, z, r} · {k:1 상자, x, z, hx, hz, c, s} */
  /* Spatial Hash: 칸 머리표 + 계수 정렬. 좌표 범위에 제한이 없다 */
  this.cell = o.cell || 5.3; this.bx = f(); this.bz = f(); this.bn = -1; var H = 1; while (H < N * 2) H <<= 1; this.mask = H - 1;
  this.start = new Int32Array(H + 1); this.sorted = new Int32Array(N); this.key = new Int32Array(N); this.cx = new Int32Array(N); this.cz = new Int32Array(N);
  this.pairMax = N * 28; this.pa = new Int32Array(this.pairMax); this.pb = new Int32Array(this.pairMax); this.pn = 0;
  this.qa = new Int32Array(this.pairMax); this.qb = new Int32Array(this.pairMax); this.oq = new Int32Array(N * 4); this.ou = new Int32Array(N * 4);      /* 이번 걸음에 닿을 수 있는 짝, 장애물과 병사 */
  this.stats = { pairs: 0, contacts: 0, maxOverlap: 0, iterations: 0 };
}
var B = Boids.prototype;
Boids.TYPES = TYPES; Boids.SKIN = SKIN;

B.addCircle = function (x, z, r) { var o = { k: 0, x: x, z: z, r: r, R: r, on: true }; this.obs.push(o); return o; };
B.addBox = function (x, z, hx, hz, yaw) { yaw = yaw || 0; var o = { k: 1, x: x, z: z, hx: hx, hz: hz, c: cos(yaw), s: sin(yaw), R: sqrt(hx * hx + hz * hz), on: true }; this.obs.push(o); return o; };

/* 부대 하나. 자리는 가운데를 기준으로 좌우 · 앞뒤 대칭이라, 뒤로 돌 때 모두가 제자리에서 돌아선다 */
B.addFormation = function (o) {
  var t = NAMES.indexOf(o.type || 'infantry'), T = this.types[NAMES[t]], cnt = min(o.count, this.max - this.n);
  var cols = o.cols || Math.ceil(sqrt(cnt * 2)), rows = Math.ceil(cnt / cols), s = 2 * T.r + (o.gap == null ? T.gap : o.gap);
  var g = { id: this.groups.length, type: t, from: this.n, count: cnt, team: o.team || 0, x: o.x || 0, z: o.z || 0, h: o.heading || 0, v: 0, speed: T.walk, tx: o.x || 0, tz: o.z || 0, th: null,
    going: false, lag: 0, press: 0, half: max(cols, 1) * s / 2, depth: rows * s / 2 };
  var c = cos(g.h), sn = sin(g.h);
  for (var i = 0; i < cnt; i++) {
    var q = this.n++, row = (i / cols) | 0, inRow = row === rows - 1 ? cnt - row * cols : cols, lx = ((i % cols) - (inRow - 1) / 2) * s, lz = ((rows - 1) / 2 - row) * s;
    this.sx[q] = lx; this.sz[q] = lz; this.x[q] = g.x + lx * c + lz * sn; this.z[q] = g.z - lx * sn + lz * c; this.vx[q] = this.vz[q] = 0;
    this.h[q] = g.h; this.r[q] = T.r; this.im[q] = 1 / T.m; this.type[q] = t; this.group[q] = g.id; this.team[q] = g.team;
    this.phase[q] = this.rnd() * 6.283; this.gait[q] = 0; this.stagger[q] = 0;
  }
  this.groups.push(g); return g;
};
B.rnd = function () { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; };

/* (x, z) 로 행군. o.run 달리기, o.face 도착한 뒤 바라볼 방향 */
B.march = function (g, x, z, o) {
  o = o || {}; var T = this.types[NAMES[g.type]];
  g.tx = x; g.tz = z; g.th = o.face == null ? null : o.face; g.speed = o.run ? T.run : T.walk; g.going = true;
  var dx = x - g.x, dz = z - g.z;
  if (dx * dx + dz * dz > 4 && abs(wrap(Math.atan2(dx, dz) - g.h)) > 1.9) this.aboutFace(g);
};
/* 뒤로 돌아: 대열은 그대로 두고 앞뒤만 바꾼다. 넓은 대열이 큰 원을 그리며 서로 뚫고 지나가지 않는다 */
B.aboutFace = function (g) { g.h = wrap(g.h + PI); for (var i = g.from, e = g.from + g.count; i < e; i++) { this.sx[i] = -this.sx[i]; this.sz[i] = -this.sz[i]; } };

/* 바깥에서 주는 충격(폭발, 돌이 떨어진 바람): 둘레의 병사가 밀려났다가 제자리로 돌아온다 */
B.push = function (x, z, radius, power) {
  for (var i = 0; i < this.n; i++) {
    var dx = this.x[i] - x, dz = this.z[i] - z, d = sqrt(dx * dx + dz * dz); if (d > radius) continue;
    var k = (1 - d / radius) * power * sqrt(this.im[i]); d = d || 1; this.vx[i] += dx / d * k; this.vz[i] += dz / d * k; this.hitLean(i, dx / d, dz / d, k * .25);
  }
};
B.hitLean = function (i, nx, nz, k) { if (k > this.stagger[i]) { this.stagger[i] = min(1, k); this.lx[i] = nx; this.lz[i] = nz; } };

B.step = function (dt) {
  dt = min(dt, .05); if (!(dt > 0) || !this.n) return;
  var n = dt > .0175 ? Math.ceil(dt / .0168) : 1, h = dt / n;
  for (var i = 0; i < n; i++) this.sub(h);
};

B.sub = function (dt) {
  var n = this.n, x = this.x, z = this.z, vx = this.vx, vz = this.vz, ax = this.ax, az = this.az, r = this.r, im = this.im, hd = this.h, grp = this.group, team = this.team, stg = this.stagger;
  var nvx = this.nx, nvz = this.nz, nn = this.nn, pa = this.pa, pb = this.pb, i, j, k, p, g, T, G = this.groups;
  this.time += dt;
  this.moveGroups(dt); if (this.stale()) this.hash();

  /* ── 짝마다: 거리 두기 · 미리 비켜 가기 · 속도 맞추기 ── */
  for (i = 0; i < n; i++) ax[i] = az[i] = nvx[i] = nvz[i] = nn[i] = 0;
  for (p = 0; p < this.pn; p++) {
    i = pa[p]; j = pb[p];
    var dx = x[i] - x[j], dz = z[i] - z[j], d2 = dx * dx + dz * dz, R = r[i] + r[j], d = sqrt(d2) || 1e-4, same = grp[i] === grp[j], foe = team[i] !== team[j];
    var wi = im[i] / (im[i] + im[j]), wj = 1 - wi, want = R + (same ? .22 : .5), f;
    if (d < want && !foe) { f = (want - d) / (want - R + .001); f = min(f, 1.6) * 5; dx /= d; dz /= d; ax[i] += dx * f * wi * 2; az[i] += dz * f * wi * 2; ax[j] -= dx * f * wj * 2; az[j] -= dz * f * wj * 2; }
    if (same) { nvx[i] += vx[j]; nvz[i] += vz[j]; nn[i]++; nvx[j] += vx[i]; nvz[j] += vz[i]; nn[j]++; }
    else if (!foe) {                                     /* 다른 부대: 1.3초 안에 부딪칠 것 같으면 옆으로 비킨다 */
      dx = x[i] - x[j]; dz = z[i] - z[j]; var wx = vx[i] - vx[j], wz = vz[i] - vz[j], w2 = wx * wx + wz * wz, dot = dx * wx + dz * wz;
      if (dot < 0 && w2 > .04) { var t = -dot / w2; if (t < 1.3) { var mx = dx + wx * t, mz = dz + wz * t, m = sqrt(mx * mx + mz * mz), need = R * 1.15;
        if (m < need) { if (m < .05) { mx = -wz; mz = wx; m = sqrt(w2); } f = (1 - t / 1.3) * 11 * (1 - min(m, need) / need + .25); mx *= f / m; mz *= f / m; ax[i] += mx * wi * 2; az[i] += mz * wi * 2; ax[j] -= mx * wj * 2; az[j] -= mz * wj * 2; } } }
    }
  }

  /* ── 한 명마다: 자리로 가기 + 장애물 돌아가기 → 속도 → 위치 ── */
  for (k = 0; k < G.length; k++) {
    g = G[k]; T = this.types[NAMES[g.type]];
    var c = cos(g.h), s = sin(g.h), gx = s * g.v, gz = c * g.v, err = 0, vmax = g.going ? max(g.speed * 1.35, T.walk * 1.5) : T.walk * 1.6, acc = T.acc, press = g.press, near = this.close(g);
    for (i = g.from, j = g.from + g.count; i < j; i++) {
      GP[0] = g.x + this.sx[i] * c + this.sz[i] * s; GP[1] = g.z - this.sx[i] * s + this.sz[i] * c;
      var ri = r[i], ox = GP[0], oz = GP[1]; if (near) { this.freeSpot(ri); this.around(x[i], z[i], ri); }
      var ex = GP[0] - x[i], ez = GP[1] - z[i], e = sqrt(ex * ex + ez * ez), detour = ox !== GP[0] || oz !== GP[1]; err += min(6, e);
      var ux = gx, uz = gz, kk = press > .05 ? .9 : 1.9;
      if (detour && e > .3) { var sp = max(g.v, T.walk) * 1.15; ux = ex / e * sp; uz = ez / e * sp; }
      else if (e > ri * .1) { ux += ex * kk; uz += ez * kk; }
      if (nn[i] && g.going) { ux += (nvx[i] / nn[i] - vx[i]) * .22; uz += (nvz[i] / nn[i] - vz[i]) * .22; }
      var u = sqrt(ux * ux + uz * uz); if (u > vmax) { ux *= vmax / u; uz *= vmax / u; }
      var ctl = 1 - stg[i] * .85, fx = (ux - vx[i]) * 6, fz = (uz - vz[i]) * 6, fl = sqrt(fx * fx + fz * fz); if (fl > acc) { fx *= acc / fl; fz *= acc / fl; }
      fx = fx * ctl + ax[i]; fz = fz * ctl + az[i]; fl = sqrt(fx * fx + fz * fz); if (fl > acc * 1.8) { fx *= acc * 1.8 / fl; fz *= acc * 1.8 / fl; }
      var qx = vx[i] + fx * dt, qz = vz[i] + fz * dt, v = sqrt(qx * qx + qz * qz);
      /* 바라보는 쪽: 움직이면 가는 쪽, 서면 부대 방향. 말과 전차는 옆으로 미끄러지지 않는다 */
      var to = v > .45 && (g.going || e > .6) ? Math.atan2(qx, qz) : g.h, da = wrap(to - hd[i]), lim = T.turn * dt * ctl; if (abs(da) > 2.2 && v < 1.2) da = wrap(g.h - hd[i]);
      hd[i] = wrap(hd[i] + max(-lim, min(lim, da * min(1, 9 * dt) * 1.4)));
      if (T.side && v > .8) { var hx = sin(hd[i]), hz = cos(hd[i]), lat = qx * hz - qz * hx, cut = lat * (1 - Math.exp(-T.side * dt)); qx -= hz * cut; qz += hx * cut; }
      if (v > T.run * 1.5) { qx *= T.run * 1.5 / v; qz *= T.run * 1.5 / v; }
      vx[i] = qx; vz[i] = qz; x[i] += qx * dt; z[i] += qz * dt;
      stg[i] = max(0, stg[i] - dt * 1.5);
      v = sqrt(qx * qx + qz * qz); this.phase[i] = (this.phase[i] + v * dt * 6.283 / T.stride) % 628.3185; this.gait[i] += (min(1, v / (T.walk * .9)) - this.gait[i]) * min(1, dt * 8);
    }
    g.lag = err / g.count;
  }
  this.collide(dt);
};

var GP = new Float64Array(2);       /* around · freeSpot 이 돌려주는 점. 숫자 상자를 새로 만들지 않으려고 배열에 둔다 */

/* 부대 둘레의 장애물만 추려 둔다. 하나도 없으면 병사마다 살피지 않는다 */
B.close = function (g) { var R = sqrt(g.half * g.half + g.depth * g.depth) + 8 + g.lag * 3, c = 0; for (var q = 0; q < this.obs.length; q++) { var o = this.obs[q], dx = o.x - g.x, dz = o.z - g.z, d = o.R + R; if (o.on && dx * dx + dz * dz < d * d) this.cand[c++] = o; } this.cn = c; return c > 0; };
/* 대열 자리가 장애물 안이면 바깥으로 옮긴다 */
B.freeSpot = function (r) {
  for (var q = 0; q < this.cn; q++) {
    var o = this.cand[q], dx = GP[0] - o.x, dz = GP[1] - o.z, far = o.R + r + .3; if (dx * dx + dz * dz > far * far) continue;
    if (o.k === 0) { var d = sqrt(dx * dx + dz * dz) || 1, R = o.r + r + .15; if (d < R) { GP[0] = o.x + dx / d * R; GP[1] = o.z + dz / d * R; } }
    else { var lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, hx = o.hx + r + .15, hz = o.hz + r + .15;
      if (abs(lx) < hx && abs(lz) < hz) { if (hx - abs(lx) < hz - abs(lz)) lx = lx < 0 ? -hx : hx; else lz = lz < 0 ? -hz : hz; GP[0] = o.x + lx * o.c + lz * o.s; GP[1] = o.z - lx * o.s + lz * o.c; } }
  }
};
/* (px, pz) 에서 (GP[0], GP[1]) 로 가는 길을 장애물이 막으면, 더 가까운 옆을 지나는 점으로 목표를 바꾼다 */
B.around = function (px, pz, r) {
  for (var q = 0; q < this.cn; q++) {
    var o = this.cand[q], ox = o.x - px, oz = o.z - pz, dx = GP[0] - px, dz = GP[1] - pz, L = sqrt(dx * dx + dz * dz); if (L < .4) return;
    var near = o.R + r + 7; if (ox * ox + oz * oz > near * near) continue;
    dx /= L; dz /= L;
    if (o.k === 0) {
      var al = ox * dx + oz * dz, R = o.r + r + .25; if (al < 0 || al > L + R) continue;
      var si = ox * dz - oz * dx; if (abs(si) >= R) continue;          /* 길에서 장애물 가운데까지의 옆 거리 */
      var sg = si > 0 ? -1 : 1, D = sqrt(ox * ox + oz * oz) || 1;      /* 가운데의 반대쪽으로 돈다 */
      var tx = oz / D * sg, tz = -ox / D * sg;
      if (D > R) { var a = R / D, b = sqrt(1 - a * a); GP[0] = px + (ox / D * b + tx * a) * D * b; GP[1] = pz + (oz / D * b + tz * a) * D * b; GP[0] += tx * .2; GP[1] += tz * .2; }
      else { GP[0] = px + tx * 2 - ox / D; GP[1] = pz + tz * 2 - oz / D; }
    } else {
      var hx = o.hx + r + .2, hz = o.hz + r + .2, ax = -(ox * o.c - oz * o.s), az = -(ox * o.s + oz * o.c), ux = dx * o.c - dz * o.s, uz = dx * o.s + dz * o.c;
      if (!cross(ax, az, ux * L, uz * L, hx, hz)) continue;
      var bx = ax + ux * L, bz = az + uz * L, best = 1e9, wx = 0, wz = 0;
      for (var m = 0; m < 4; m++) {
        var kx = (m & 1 ? 1 : -1) * (hx + .15), kz = (m & 2 ? 1 : -1) * (hz + .15), e1 = sqrt((kx - ax) * (kx - ax) + (kz - az) * (kz - az)); if (e1 < .35) continue;
        var cost = e1 + sqrt((kx - bx) * (kx - bx) + (kz - bz) * (kz - bz)); if (cross(ax, az, kx - ax, kz - az, hx, hz)) cost += 60;
        if (cost < best) { best = cost; wx = kx; wz = kz; }
      }
      GP[0] = o.x + wx * o.c + wz * o.s; GP[1] = o.z - wx * o.s + wz * o.c;
    }
  }
};
/* 선분이 원점의 상자 안쪽을 지나가나 */
function cross(ax, az, dx, dz, hx, hz) {
  var t0 = 0, t1 = 1, a, b, t;
  if (abs(dx) < 1e-6) { if (abs(ax) >= hx) return false; } else { a = (-hx - ax) / dx; b = (hx - ax) / dx; if (a > b) { t = a; a = b; b = t; } t0 = max(t0, a); t1 = min(t1, b); }
  if (abs(dz) < 1e-6) { if (abs(az) >= hz) return false; } else { a = (-hz - az) / dz; b = (hz - az) / dz; if (a > b) { t = a; a = b; b = t; } t0 = max(t0, a); t1 = min(t1, b); }
  return t1 - t0 > 1e-3;
}

B.moveGroups = function (dt) {
  for (var k = 0; k < this.groups.length; k++) {
    var g = this.groups[k], T = this.types[NAMES[g.type]], dx = g.tx - g.x, dz = g.tz - g.z, d = sqrt(dx * dx + dz * dz), want = 0, w = min(T.turn * .5, max(T.walk, g.speed) * .55 / max(1, g.half));
    if (g.going && d > .5) {
      var da = wrap(Math.atan2(dx, dz) - g.h); g.h = wrap(g.h + max(-w * dt, min(w * dt, da)));
      want = min(g.speed, d * .8 + .3) * max(0, cos(da)) * max(.12, 1 - max(0, g.lag - T.r * 1.2) / (T.r * 5)); if (abs(da) < .5) want = max(want, .2);
      want *= 1 - .9 * min(1, g.press * 4);
    } else if (g.going) g.going = false;
    if (!g.going && g.th != null) { var db = wrap(g.th - g.h); g.h = wrap(g.h + max(-w * dt, min(w * dt, db))); if (abs(db) < .01) g.th = null; }
    g.v += (want - g.v) * min(1, dt * 2.5); if (!g.going && g.v < .02) g.v = 0;
    g.x += sin(g.h) * g.v * dt; g.z += cos(g.h) * g.v * dt;
  }
};

/* ── Spatial Hash ── 칸 좌표를 섞어 표에 넣고 계수 정렬한다. 짝은 한 번씩만 담는다 */
/* 짝 목록은 여유(0.5m)를 두고 만들어 몇 걸음 동안 다시 쓴다. 누구든 그 절반 가까이 움직이면 새로 만든다: 놓치는 짝은 없다 */
B.stale = function () { if (this.bn !== this.n) return true; var x = this.x, z = this.z, bx = this.bx, bz = this.bz; for (var i = 0; i < this.n; i++) { var dx = x[i] - bx[i], dz = z[i] - bz[i]; if (dx * dx + dz * dz > .04) return true; } return false; };
B.hash = function () {
  var n = this.n, C = 1 / this.cell, M = this.mask, st = this.start, so = this.sorted, key = this.key, cx = this.cx, cz = this.cz, x = this.x, z = this.z, r = this.r, pa = this.pa, pb = this.pb, i, k, c = 0, lim = this.pairMax;
  st.fill(0); this.bx.set(x); this.bz.set(z); this.bn = n;
  for (i = 0; i < n; i++) { cx[i] = Math.floor(x[i] * C); cz[i] = Math.floor(z[i] * C); k = key[i] = (Math.imul(cx[i], 73856093) ^ Math.imul(cz[i], 19349663)) & M; st[k]++; }
  for (i = 0, k = 0; i <= M; i++) { k += st[i]; st[i] = k; } st[M + 1] = k;
  for (i = n - 1; i >= 0; i--) so[--st[key[i]]] = i;
  for (i = 0; i < n; i++) {
    var X = cx[i], Z = cz[i], xi = x[i], zi = z[i], ri = r[i];
    for (var q = 0; q < 5; q++) {                          /* 내 칸 + 앞쪽 네 칸: 나머지 네 칸은 상대가 나를 찾는다 */
      var gx = X + (q === 0 ? 0 : q === 4 ? 0 : q - 2), gz = Z + (q === 0 ? 0 : 1); if (q === 4) { gx = X + 1; gz = Z; }
      k = (Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663)) & M;
      for (var e = st[k], E = st[k + 1]; e < E; e++) {
        var j = so[e]; if (cx[j] !== gx || cz[j] !== gz || (q === 0 && j <= i)) continue;
        var dx = xi - x[j], dz = zi - z[j], R = ri + r[j] + 1.55; if (dx * dx + dz * dz < R * R && c < lim) { pa[c] = i; pb[c] = j; c++; }
      }
    }
  }
  this.pn = c; this.stats.pairs = c;
};

/* ── 충돌 ── 부딪치는 속도를 무게로 나눠 갖고, 겹친 만큼 밀어낸다 */
B.collide = function () {
  var x = this.x, z = this.z, vx = this.vx, vz = this.vz, r = this.r, im = this.im, pa = this.pa, pb = this.pb, pn = this.pn, G = this.groups, n = this.n, p, i, j, dx, dz, d, R, it, worst = 0, hits = 0, q, qa = this.qa, qb = this.qb, qn = 0, on = 0, oq = this.oq, ou = this.ou;
  for (i = 0; i < G.length; i++) G[i].touch = 0;
  for (p = 0; p < pn; p++) {
    i = pa[p]; j = pb[p]; dx = x[i] - x[j]; dz = z[i] - z[j]; R = r[i] + r[j]; d = dx * dx + dz * dz; if (d < (R + .4) * (R + .4)) { qa[qn] = i; qb[qn++] = j; } if (d > (R + .04) * (R + .04)) continue;
    d = sqrt(d) || 1e-4; dx /= d; dz /= d; hits++;
    if (this.team[i] !== this.team[j]) { G[this.group[i]].touch++; G[this.group[j]].touch++; }
    var vn = (vx[i] - vx[j]) * dx + (vz[i] - vz[j]) * dz; if (vn >= 0) continue;
    var J = -1.08 * vn / (im[i] + im[j]), a = J * im[i], b = J * im[j]; vx[i] += dx * a; vz[i] += dz * a; vx[j] -= dx * b; vz[j] -= dz * b;
    if (a > 1.1) this.hitLean(i, dx, dz, (a - .6) * .3); if (b > 1.1) this.hitLean(j, -dx, -dz, (b - .6) * .3);
  }
  for (i = 0; i < G.length; i++) { var g = G[i]; g.press += (min(1, g.touch / (g.count * .5)) - g.press) * .08; }
  for (q = 0; q < this.obs.length; q++) { var ob = this.obs[q]; if (ob.on) for (i = 0; i < n; i++) { dx = x[i] - ob.x; dz = z[i] - ob.z; R = ob.R + r[i] + .4; if (dx * dx + dz * dz < R * R && on < oq.length) { oq[on] = q; ou[on++] = i; } } }
  for (it = 0; it < this.iterations; it++) {
    worst = 0;
    for (p = 0; p < qn; p++) {
      i = qa[p]; j = qb[p]; dx = x[i] - x[j]; dz = z[i] - z[j]; R = r[i] + r[j]; d = dx * dx + dz * dz; if (d >= R * R) continue;
      d = sqrt(d); if (d < 1e-4) { dx = ((i * 7 + j) % 3 - 1) || .5; dz = 1; d = sqrt(dx * dx + 1); dx /= d; dz /= d; d = 0; } else { dx /= d; dz /= d; }
      var o = R - d; if (o / R > worst) worst = o / R; o *= 1.04 / (im[i] + im[j]); x[i] += dx * o * im[i]; z[i] += dz * o * im[i]; x[j] -= dx * o * im[j]; z[j] -= dz * o * im[j];
    }
    for (p = 0; p < on; p++) this.wall(this.obs[oq[p]], ou[p]);
    if (worst < .004) { it++; break; }
  }
  this.stats.contacts = hits; this.stats.iterations = it; this.stats.maxOverlap = worst;
};
B.wall = function (o, i) {
  var x = this.x, z = this.z, r = this.r, vx = this.vx, vz = this.vz;
    var dx = x[i] - o.x, dz = z[i] - o.z, R = o.R + r[i]; if (dx * dx + dz * dz >= R * R) return;
    var nx, nz, pen, d;
    if (o.k === 0) { d = sqrt(dx * dx + dz * dz) || 1e-4; nx = dx / d; nz = dz / d; pen = R - d; }
    else {
      var lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = max(-o.hx, min(o.hx, lx)), qz = max(-o.hz, min(o.hz, lz)), ex = lx - qx, ez = lz - qz; d = sqrt(ex * ex + ez * ez);
      if (d >= r[i]) return;
      if (d > 1e-4) { ex /= d; ez /= d; pen = r[i] - d; } else if (o.hx - abs(lx) < o.hz - abs(lz)) { ex = lx < 0 ? -1 : 1; ez = 0; pen = o.hx - abs(lx) + r[i]; } else { ex = 0; ez = lz < 0 ? -1 : 1; pen = o.hz - abs(lz) + r[i]; }
      nx = ex * o.c + ez * o.s; nz = -ex * o.s + ez * o.c;
    }
    x[i] += nx * pen; z[i] += nz * pen; var v = vx[i] * nx + vz[i] * nz; if (v < 0) { vx[i] -= nx * v; vz[i] -= nz * v; }
};

/* 검사용: 몸(충돌 원의 98%)끼리 겹친 짝의 수와 가장 깊은 겹침(반지름 합에 대한 비율), 장애물 안으로 들어간 깊이(m) */
B.audit = function () {
  var w = 0, c = 0, o = 0, i, j;
  for (i = 0; i < this.n; i++) for (j = i + 1; j < this.n; j++) { var R = (this.r[i] + this.r[j]) * SKIN, dx = this.x[i] - this.x[j], dz = this.z[i] - this.z[j], d2 = dx * dx + dz * dz; if (d2 < R * R) { c++; w = max(w, 1 - sqrt(d2) / R); } }
  for (var q = 0; q < this.obs.length; q++) { var b = this.obs[q]; if (!b.on) continue; for (i = 0; i < this.n; i++) { var ex = this.x[i] - b.x, ez = this.z[i] - b.z, d; if (b.k === 0) d = sqrt(ex * ex + ez * ez) - b.r; else { var lx = abs(ex * b.c - ez * b.s) - b.hx, lz = abs(ex * b.s + ez * b.c) - b.hz; d = lx > 0 || lz > 0 ? sqrt(max(0, lx) * max(0, lx) + max(0, lz) * max(0, lz)) : max(lx, lz); } o = max(o, this.r[i] - d); } }
  return { maxOverlap: w, overlaps: c, obstacle: max(0, o) };
};

/* InstancedMesh 에 그대로 쓰는 4×4. gaitOut 을 주면 (걸음 위상, 걸음 세기, 편) 을 함께 쓴다. 돌려주는 값 = 쓴 개수 */
B.writeMatrices = function (type, out, groundY, gaitOut) {
  var t = NAMES.indexOf(type), c = 0, bob = this.types[type].bob || 0;
  for (var i = 0; i < this.n; i++) {
    if (this.type[i] !== t) continue;
    var o = c * 16, h = this.h[i], s = sin(h), k = cos(h), l = this.stagger[i] * .5, ux = this.lx[i] * l, uz = this.lz[i] * l, L = 1 / sqrt(1 + ux * ux + uz * uz), x = this.x[i], z = this.z[i];
    /* 위쪽 축을 밀린 쪽으로 기울이고 앞 · 옆 축을 다시 직각으로 맞춘다 */
    ux *= L; uz *= L; var uy = L, d = s * ux + k * uz, fx = s - ux * d, fy = -uy * d, fz = k - uz * d, fl = 1 / sqrt(fx * fx + fy * fy + fz * fz); fx *= fl; fy *= fl; fz *= fl;
    out[o] = uy * fz - uz * fy; out[o + 1] = uz * fx - ux * fz; out[o + 2] = ux * fy - uy * fx; out[o + 3] = 0;
    out[o + 4] = ux; out[o + 5] = uy; out[o + 6] = uz; out[o + 7] = 0; out[o + 8] = fx; out[o + 9] = fy; out[o + 10] = fz; out[o + 11] = 0;
    out[o + 12] = x; out[o + 13] = (groundY ? groundY(x, z) : 0) + abs(sin(this.phase[i])) * this.gait[i] * bob; out[o + 14] = z; out[o + 15] = 1;
    if (gaitOut) { gaitOut[c * 3] = this.phase[i]; gaitOut[c * 3 + 1] = this.gait[i]; gaitOut[c * 3 + 2] = this.team[i]; }
    c++;
  }
  return c;
};

P.Boids = Boids;
if (typeof module !== 'undefined' && module.exports) module.exports = Boids;
})(typeof window !== 'undefined' ? window : globalThis);
