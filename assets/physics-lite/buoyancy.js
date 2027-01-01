/* 우산노트 PHYSICS-LITE ③ buoyancy.js v1.0.0 (2027-01-02) — 파도와 함선 부력, 선수 물보라
   외부 라이브러리 0, WASM 0. 파도는 Gerstner 6겹이고, 셈(JS)과 그림(GLSL)이 같은 식과 같은 값을 쓰므로 배가 물에서 뜨거나 잠겨 보이지 않는다.

   쓰기
     var sea = new UsanPhysics.Waves({ level:.5, dir:0 });  sea.step(dt);  sea.height(x, z);   // 물 높이(m)
     var ship = new UsanPhysics.Ship({ kind:'galley', x:0, z:0, heading:0, speed:3 });          // galley · sailer · warship
     ship.sailTo(x, z);  ship.step(dt, sea, spray, wind);  ship.writeMatrix(object3D.matrix.elements);
     UsanPhysics.Ship.separate([ship, …], dt);                                                // 배끼리 겹치지 않게
     var spray = new UsanPhysics.Spray(1200);  spray.step(dt, wind);   // 물보라 점 · 물거품 자국
   그림: 꼭짓점 셰이더에 UsanPhysics.Waves.GLSL 을 넣고 uniform vec4 uWave[6], uWaveB[6], uShore 에 sea.uA, sea.uB, sea.uShore 를 준다

   배의 셈: 뱃머리 · 고물 · 왼쪽 뱃전 · 오른쪽 뱃전 네 점의 물 높이를 재고, 네 점마다 잠긴 깊이만큼 뜨는 힘을 준다.
     네 힘의 합 = 히브(위아래), 앞뒤 차이 = 피치, 좌우 차이 = 롤. 물 밖으로 나온 점은 힘이 0 이라 큰 파도에서 뱃머리가 들렸다가 떨어진다
     파장이 배 길이보다 짧은 물결은 선체가 평균을 내므로 덜 흔들린다(큰 배일수록 잔물결에 둔하다) */
(function (root) {
'use strict';
var P = root.UsanPhysics = root.UsanPhysics || {};
var sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, min = Math.min, max = Math.max, abs = Math.abs, PI2 = Math.PI * 2, G = 9.81, NW = 6;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function wrap(a) { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; }

/* ───── 파도 ───── level 0 = 잔잔, 1 = 거친 바다(큰 물결의 높이 약 4m). dir = 물결이 나아가는 쪽, 0 = +z */
var LEN = [71, 43, 27, 17, 10.5, 6.3], AMP = [1.05, .62, .36, .2, .11, .06], FAN = [0, .38, -.46, .8, -.95, .2], STEEP = [.55, .6, .65, .7, .7, .6];
function Waves(o) {
  o = o || {}; this.level = o.level == null ? .45 : o.level; this.dir = o.dir || 0; this.y0 = o.y || 0; this.time = 0;
  this.uA = new Float32Array(NW * 4); this.uB = new Float32Array(NW * 4); this.uShore = new Float32Array([0, 0, 0, -1]);   /* 해안: (nx, nz, d, 폭). 폭이 음수면 없음 */
  this.k = new Float64Array(NW); this.w = new Float64Array(NW); this.ph = new Float64Array(NW); this.amp = new Float64Array(NW); this.dx = new Float64Array(NW); this.dz = new Float64Array(NW); this.ang = new Float64Array(NW);
  for (var i = 0; i < NW; i++) { this.k[i] = PI2 / LEN[i]; this.w[i] = sqrt(G * this.k[i]); this.ph[i] = i * 1.731; this.ang[i] = this.dir + FAN[i]; this.amp[i] = AMP[i] * this.level; }
  this.step(0);
}
var W = Waves.prototype;
Waves.N = NW; Waves.LEN = LEN;
/* 해안선 nx·x + nz·z = d 에서 바다 쪽으로 width 만큼 가는 동안 파도가 0 에서 제 높이로 자란다 */
W.shore = function (nx, nz, d, width) { this.uShore.set([nx, nz, d, width]); };
W.calm = function (x, z) { var s = this.uShore; if (s[3] <= 0) return 1; var t = clamp((s[0] * x + s[1] * z - s[2]) / s[3], 0, 1); return t * t * (3 - 2 * t); };
W.step = function (dt) {
  this.time += dt;
  for (var i = 0; i < NW; i++) {
    /* 방향이 바뀌면 그 물결은 잦아든 뒤 새 방향으로 다시 인다. 한꺼번에 돌리면 바다 전체가 미끄러져 보인다 */
    var want = this.dir + FAN[i], off = abs(wrap(want - this.ang[i])) > .02, goal = off ? 0 : AMP[i] * this.level, rate = dt * (off ? .5 + i * .12 : .55);
    this.amp[i] += clamp(goal - this.amp[i], -rate, rate); if (off && this.amp[i] < .004) this.ang[i] = want;
    this.ph[i] = (this.ph[i] + this.w[i] * dt) % PI2; this.dx[i] = sin(this.ang[i]); this.dz[i] = cos(this.ang[i]);
    this.uA[i * 4] = this.dx[i]; this.uA[i * 4 + 1] = this.dz[i]; this.uA[i * 4 + 2] = this.k[i]; this.uA[i * 4 + 3] = this.amp[i]; this.uB[i * 4] = this.ph[i]; this.uB[i * 4 + 1] = STEEP[i];
  }
};
/* (x, z) 의 물 높이. Gerstner 는 물이 옆으로도 움직이므로 세 번 되짚어 그 자리에 온 물을 찾는다. len > 0 이면 그보다 짧은 물결은 덜 넣는다. 세로 속도는 this.vy 에 남는다 */
W.height = function (x, z, len) {
  var X = x, Z = z, i, it, y, vy, c = this.calm(x, z), th, a, sx, sz; len = len || 0;
  for (it = 0; it < 4; it++) {
    y = 0; vy = 0; sx = 0; sz = 0;
    for (i = 0; i < NW; i++) {
      th = this.k[i] * (this.dx[i] * X + this.dz[i] * Z) - this.ph[i]; a = this.amp[i] * c; if (len) a *= min(1, LEN[i] / len * .9);
      var S = sin(th), C = cos(th); y += a * S; vy -= a * this.w[i] * C; sx += STEEP[i] * a * this.dx[i] * C; sz += STEEP[i] * a * this.dz[i] * C;
    }
    if (it < 3) { X = x - sx; Z = z - sz; }
  }
  this.vy = vy; return this.y0 + y;
};
/* 셈과 똑같은 식의 셰이더. p0 = 쉬고 있는 물의 (x, z). 돌려주는 값 = 옮겨진 자리, n = 법선, foam = 물마루가 접힌 정도 */
Waves.GLSL = [
  'uniform vec4 uWave[6]; uniform vec4 uWaveB[6]; uniform vec4 uShore;',
  'float usanCalm(vec2 p){ if(uShore.w<=0.) return 1.; float t=clamp((dot(uShore.xy,p)-uShore.z)/uShore.w,0.,1.); return t*t*(3.-2.*t); }',
  'vec3 usanWave(vec2 p0, out vec3 n, out float foam){ vec3 q=vec3(p0.x,0.,p0.y); vec3 tx=vec3(1.,0.,0.), tz=vec3(0.,0.,1.); float c0=usanCalm(p0);',
  ' for(int i=0;i<6;i++){ vec4 w=uWave[i]; vec2 b=uWaveB[i].xy; float th=w.z*dot(w.xy,p0)-b.x, S=sin(th), C=cos(th), a=w.w*c0, ka=w.z*a;',
  '  q+=vec3(b.y*a*w.x*C, a*S, b.y*a*w.y*C); tx+=vec3(-b.y*ka*w.x*w.x*S, ka*w.x*C, -b.y*ka*w.x*w.y*S); tz+=vec3(-b.y*ka*w.x*w.y*S, ka*w.y*C, -b.y*ka*w.y*w.y*S); }',
  ' n=normalize(cross(tz,tx)); foam=1.-(tx.x*tz.z-tx.z*tz.x); return q; }'].join('\n');

/* ───── 물보라와 물거품 ───── 점은 미리 만들어 두고 돌려 쓴다 */
function Spray(cap, foamCap) {
  this.cap = cap || 1000; this.pos = new Float32Array(this.cap * 3); this.vel = new Float32Array(this.cap * 3); this.look = new Float32Array(this.cap * 2); this.age = new Float32Array(this.cap); this.life = new Float32Array(this.cap); this.sea = new Float32Array(this.cap); this.i = 0; this.alive = 0; this.emitted = 0;
  this.fcap = foamCap || 400; this.foam = new Float32Array(this.fcap * 4); this.fage = new Float32Array(this.fcap).fill(1e9); this.fdrift = new Float32Array(this.fcap * 2); this.fi = 0;   /* foam: x, z, 크기, 진하기 */
  this.seed = 5; this.pos.fill(-999); this.wind = null;
}
var S = Spray.prototype;
S.rnd = function () { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; };
S.emit = function (x, y, z, vx, vy, vz, size, life) { var i = this.i, k = i * 3; this.i = (i + 1) % this.cap; this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z; this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz; this.look[i * 2] = size; this.look[i * 2 + 1] = 1; this.age[i] = 0; this.life[i] = life; this.sea[i] = y - .8; this.emitted++; };
S.mark = function (x, z, size, dx, dz) { var i = this.fi; this.fi = (i + 1) % this.fcap; this.foam[i * 4] = x; this.foam[i * 4 + 1] = z; this.foam[i * 4 + 2] = size; this.foam[i * 4 + 3] = 1; this.fage[i] = 0; this.fdrift[i * 2] = dx || 0; this.fdrift[i * 2 + 1] = dz || 0; };
S.step = function (dt, wind) {
  dt = min(dt, .05); var p = this.pos, v = this.vel, l = this.look, a = this.age, f = this.life, n = 0, i, k, wx = 0, wz = 0, dr = Math.exp(-.9 * dt); if (wind) { wx = wind.x * wind.speed; wz = wind.z * wind.speed; }
  for (i = 0, k = 0; i < this.cap; i++, k += 3) {
    if (f[i] <= 0) continue; a[i] += dt; if (a[i] > f[i] || (v[k + 1] < 0 && p[k + 1] < this.sea[i])) { f[i] = 0; l[i * 2 + 1] = 0; p[k + 1] = -999; continue; }
    v[k] = wx + (v[k] - wx) * dr; v[k + 1] = v[k + 1] * dr - 8.2 * dt; v[k + 2] = wz + (v[k + 2] - wz) * dr; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;
    var u = a[i] / f[i]; l[i * 2 + 1] = (1 - u) * min(1, u * 12); l[i * 2] *= 1 + dt * .9; n++;
  }
  this.alive = n;
  for (i = 0; i < this.fcap; i++) { if (this.fage[i] > 9) { this.foam[i * 4 + 3] = 0; continue; } this.fage[i] += dt; this.foam[i * 4] += this.fdrift[i * 2] * dt; this.foam[i * 4 + 1] += this.fdrift[i * 2 + 1] * dt; this.foam[i * 4 + 2] += dt * .55; k = this.fage[i] / 9; this.foam[i * 4 + 3] = (1 - k) * (1 - k) * min(1, this.fage[i] * 3); }
};

/* ───── 배 ───── L 길이 · B 폭 · draft 잠긴 깊이 · rollT 롤 주기(초) · pitchT 피치 주기 · dz/dr/dp 흔들림이 잦아드는 정도 · turn 도는 빠르기 · heel 바람에 기우는 정도 · feel 옆 파도의 기울기를 느끼는 정도(선체가 둥글고 무거울수록 작다) */
var SHIPS = {
  galley:  { L: 34, B: 5.2, draft: 1.3, rollT: 3.9, pitchT: 3.1, dh: .34, dr: .17, dp: .3,  speed: 4.2, turn: .22, heel: .010, feel: .72, bow: .9 },
  sailer:  { L: 38, B: 9.6, draft: 3.4, rollT: 5.9, pitchT: 4.4, dh: .32, dr: .07,  dp: .28, speed: 5,   turn: .13, heel: .016, feel: .66, bow: 1.15 },
  warship: { L: 74, B: 11, draft: 4.2, rollT: 7.2, pitchT: 5.4, dh: .36, dr: .08, dp: .32, speed: 7.5, turn: .09, heel: .002, feel: .42, bow: 1.5 }
};
function Ship(o) {
  o = o || {}; var s = this.spec = Object.assign({}, SHIPS[o.kind || 'sailer'], o.spec || {}); this.kind = o.kind || 'sailer';
  this.x = o.x || 0; this.z = o.z || 0; this.y = 0; this.heading = o.heading || 0; this.speed = this.want = o.speed == null ? s.speed : o.speed; this.pitch = this.roll = this.vy = this.vp = this.vr = this.turnRate = 0; this.target = null; this.acc = 0; this.mk = 0;
  this.h = new Float32Array(4); this.v = new Float32Array(4); this.bow = { slam: 0, wet: 0, prev: 0 };
  /* 네 점의 팔 길이와 관성: 정해 둔 롤 · 피치 주기가 나오도록 회전 반지름을 거꾸로 셈한다 */
  this.ax = s.L * .42; this.bx = s.B * .5; var k4 = G / (4 * s.draft); this.k4 = k4; this.ip = 2 * k4 * this.ax * this.ax / Math.pow(PI2 / s.pitchT, 2); this.ir = 2 * k4 * this.bx * this.bx / Math.pow(PI2 / s.rollT, 2);
  this.ch = 2 * s.dh * sqrt(G / s.draft); this.cp = 2 * s.dp * PI2 / s.pitchT; this.cr = 2 * s.dr * PI2 / s.rollT; this.settled = false;
}
Ship.SPECS = SHIPS;
var H = Ship.prototype;
H.sailTo = function (x, z) { this.target = [x, z]; };
H.step = function (dt, sea, spray, wind) { dt = min(dt, .05); if (!(dt > 0)) return; var n = dt > .0175 ? Math.ceil(dt / .0168) : 1; for (var i = 0; i < n; i++) this.sub(dt / n, sea, spray, wind); };
H.sub = function (dt, sea, spray, wind) {
  var s = this.spec, h = this.heading, fx = sin(h), fz = cos(h), rx = fz, rz = -fx, i, len = s.L * .5, lenB = s.B * 1.2;
  /* 나아가기와 돌기 */
  var goal = 0; if (this.target) { var tx = this.target[0] - this.x, tz = this.target[1] - this.z, d = sqrt(tx * tx + tz * tz); if (d < s.L * .5) this.target = null; else goal = clamp(wrap(Math.atan2(tx, tz) - h) * .8, -1, 1) * s.turn; }
  this.turnRate += (goal - this.turnRate) * min(1, dt * .8); this.heading = wrap(h + this.turnRate * dt); this.speed += (this.want - this.speed) * min(1, dt * .3);
  this.x += fx * this.speed * dt; this.z += fz * this.speed * dt;
  /* 네 점의 물 높이: 0 뱃머리 · 1 고물 · 2 왼쪽 · 3 오른쪽(+x 쪽) */
  var A = this.ax, B = this.bx, x = this.x, z = this.z, H4 = this.h, V = this.v;
  H4[0] = sea.height(x + fx * A, z + fz * A, len); V[0] = sea.vy; H4[1] = sea.height(x - fx * A, z - fz * A, len); V[1] = sea.vy; H4[2] = sea.height(x - rx * B, z - rz * B, lenB); V[2] = sea.vy; H4[3] = sea.height(x + rx * B, z + rz * B, lenB); V[3] = sea.vy;
  var mid = (H4[2] + H4[3]) / 2; H4[2] = mid + (H4[2] - mid) * s.feel; H4[3] = mid + (H4[3] - mid) * s.feel;
  if (!this.settled) { this.settled = true; this.y = (H4[0] + H4[1] + H4[2] + H4[3]) / 4; this.pitch = Math.atan2(H4[0] - H4[1], 2 * A); this.roll = Math.atan2(H4[3] - H4[2], 2 * B); }
  /* 잠긴 깊이 → 힘(무게로 나눈 값). pitch + = 뱃머리가 들림, roll + = 오른쪽(+x)이 들림 */
  var sp = sin(this.pitch), sr = sin(this.roll), D = s.draft, mxd = D * 2.1, k = this.k4, F0 = k * clamp(H4[0] - (this.y + A * sp) + D, 0, mxd), F1 = k * clamp(H4[1] - (this.y - A * sp) + D, 0, mxd), F2 = k * clamp(H4[2] - (this.y - B * sr) + D, 0, mxd), F3 = k * clamp(H4[3] - (this.y + B * sr) + D, 0, mxd);
  var wv = (V[0] + V[1] + V[2] + V[3]) / 4, wp = (V[0] - V[1]) / (2 * A), wr = (V[3] - V[2]) / (2 * B) * s.feel;
  this.vy += (F0 + F1 + F2 + F3 - G - this.ch * (this.vy - wv)) * dt;
  this.vp += ((F0 - F1) * A / this.ip - this.cp * (this.vp - wp)) * dt;
  var heel = this.turnRate * this.speed * .05; if (wind) heel -= .13 * Math.tanh((wind.x * rx + wind.z * rz) * wind.strength(x, z) * s.heel / .13);      /* 바람이 미는 쪽(내려가는 쪽)으로 기운다. 돛을 줄이므로 7.5° 를 넘지 않는다 */
  this.vr += ((F3 - F2) * B / this.ir + heel * Math.pow(PI2 / s.rollT, 2) - this.cr * (1 + 11 * abs(this.vr)) * (this.vr - wr)) * dt;      /* 빨리 흔들릴수록 더 크게 죽인다. 파도와 롤의 박자가 맞아도 뒤집히지 않는다 */
  this.y += this.vy * dt; this.pitch = clamp(this.pitch + this.vp * dt, -.5, .5); this.roll = clamp(this.roll + this.vr * dt, -.7, .7);
  this.splash(dt, spray, fx, fz, rx, rz, wind);
};
/* 배끼리 부딪침: 선체를 원 다섯 개로 보고, 닿으면 가벼운 배가 더 밀려나고 서로 바깥으로 돌아선다 */
Ship.separate = function (ships, dt) {
  for (var a = 0; a < ships.length; a++) for (var b = a + 1; b < ships.length; b++) {
    var A = ships[a], C = ships[b], dx = A.x - C.x, dz = A.z - C.z, far = (A.spec.L + C.spec.L) * .5 + 4; if (dx * dx + dz * dz > far * far) continue;
    var ma = A.spec.L * A.spec.B * A.spec.draft, mb = C.spec.L * C.spec.B * C.spec.draft, R = A.spec.B * .62 + C.spec.B * .62 + 1, best = 0, nx = 0, nz = 0, la = 0, lb = 0, sa = sin(A.heading), ca = cos(A.heading), sb = sin(C.heading), cb = cos(C.heading);
    for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) { var u = i * .21 * A.spec.L, w = j * .21 * C.spec.L, x = dx + sa * u - sb * w, z = dz + ca * u - cb * w, d = sqrt(x * x + z * z) || .01; if (R - d > best) { best = R - d; nx = x / d; nz = z / d; la = u; lb = w; } }
    if (!best) continue; var ka = mb / (ma + mb), kb = 1 - ka; A.x += nx * best * ka; A.z += nz * best * ka; C.x -= nx * best * kb; C.z -= nz * best * kb;
    /* 미는 힘이 배를 돌린다: 뱃머리 쪽이 닿으면 뱃머리가 바깥으로 */
    A.turnRate += (la * (ca * nx - sa * nz)) / (A.spec.L * A.spec.L) * ka * dt * 14; C.turnRate -= (lb * (cb * nx - sb * nz)) / (C.spec.L * C.spec.L) * kb * dt * 14; A.speed *= 1 - dt * .5 * ka; C.speed *= 1 - dt * .5 * kb;
  }
};
/* 선수 물보라: 뱃머리가 물에 박히는 속도가 클수록 많이, 높이. 달리는 동안에는 뱃머리 물결이 조금씩 계속 부서진다 */
H.splash = function (dt, spray, fx, fz, rx, rz) {
  var s = this.spec, A = s.L * .47, by = this.y + A * sin(this.pitch), bv = this.vy + A * this.vp * cos(this.pitch), slope = (this.h[0] - this.h[1]) / (2 * this.ax), sink = this.v[0] - bv + slope * this.speed, wet = this.h[0] - by + s.draft * .5;
  var hit = wet > 0 ? max(0, sink - .9) : 0; this.bow.slam = hit; this.bow.wet = wet; if (!spray) return;
  var v = abs(this.speed), rate = (wet > 0 ? hit * hit * 120 : 0) * s.bow + min(110, v * v * 3.4) * s.bow; if (v < .5 && !hit) rate = 0;
  this.acc = min(60, this.acc + rate * dt);
  while (this.acc >= 1) {
    this.acc--; var q = spray.rnd(), side = spray.rnd() < .5 ? -1 : 1, back = q * s.L * .1, w = .25 + q * s.B * .16, pw = .35 * v + hit * 1.5, r1 = spray.rnd(), r2 = spray.rnd(), y = this.h[0] + .15;
    spray.emit(this.x + fx * (A - back) + rx * side * w, y, this.z + fz * (A - back) + rz * side * w, rx * side * (.8 + pw * .55 * r1) + fx * v * (.55 + .3 * r2), 1.4 + pw * (.55 + .95 * r2), rz * side * (.8 + pw * .55 * r1) + fz * v * (.55 + .3 * r2), (.34 + .5 * r1) * s.bow * (hit > 0 ? 1.5 : .8), .8 + r2 * 1.2);
  }
  /* 물거품 자국: 뱃머리 양옆과 고물 뒤 */
  this.mk += v * dt; var gap = s.L * .055; if (this.mk > gap) { this.mk = 0; var o = spray.rnd() - .5; for (var j = -1; j <= 1; j += 2) spray.mark(this.x + fx * s.L * .38 + rx * j * s.B * .36, this.z + fz * s.L * .38 + rz * j * s.B * .36, s.B * .2, rx * j * v * .16, rz * j * v * .16); spray.mark(this.x - fx * s.L * .47 + rx * o * s.B * .4, this.z - fz * s.L * .47 + rz * o * s.B * .4, s.B * .34, 0, 0); }
};
/* three.js 의 Matrix4.elements 에 그대로. 배의 기준점 = 물에 잠기는 선의 가운데, 앞 = +z, 오른쪽 뱃전 = +x */
H.writeMatrix = function (e) {
  var ch = cos(this.heading), sh = sin(this.heading), cp = cos(this.pitch), sp = sin(this.pitch), cr = cos(this.roll), sr = sin(this.roll);
  /* R = Ry(heading) · Rx(-pitch) · Rz(roll) */
  var zx = 0, x0 = cr, x1 = sr, y0 = -sr, y1 = cr;
  e[0] = ch * x0 + sh * (-sp * x1); e[1] = cp * x1; e[2] = -sh * x0 + ch * (-sp * x1); e[3] = zx;
  e[4] = ch * y0 + sh * (-sp * y1); e[5] = cp * y1; e[6] = -sh * y0 + ch * (-sp * y1); e[7] = 0;
  e[8] = sh * cp; e[9] = sp; e[10] = ch * cp; e[11] = 0; e[12] = this.x; e[13] = this.y; e[14] = this.z; e[15] = 1; return e;
};

P.Waves = Waves; P.Ship = Ship; P.Spray = Spray;
if (typeof module !== 'undefined' && module.exports) module.exports = { Waves: Waves, Ship: Ship, Spray: Spray };
})(typeof window !== 'undefined' ? window : globalThis);
