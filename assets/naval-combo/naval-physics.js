/* 해전 물리: assets/physics-lite 의 부력 · 천 · 붕괴 모듈을 실제 범선에 맞게 잇는 층. 그림(three.js)을 모른다. node 에서도 그대로 돈다(test.mjs).
   먼저 buoyancy.js, cloth.js, debris.js 를 불러 두어야 한다(UsanPhysics).

   NavalShip   Ship + 복원력 곡선(18° 이하) + 포격 반동 + 강화한 선수 · 선미 포말
   Armor       뱃전 난간널을 Debris 조각으로 세운다. 배 기준 좌표(+x 앞, +z 우현)에서 셈하므로 배가 흔들려도 함께 움직인다
   Chips       배를 떠난 널과 나뭇조각: 날아가고, 갑판에 얹히고, 물에 떠서 흔들리다 가라앉는다
   Shots       포탄 · 돌. 선체에 닿으면 onHit, 물에 닿으면 onWater */
const U = globalThis.UsanPhysics, { sin, cos, sqrt, min, max, abs, exp, PI } = Math, D2R = PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(sin(a), cos(a));
export const ROLL_LIMIT = 18;                 /* 도. 요청한 상한 */
const SOFT = 9 * D2R, HARD = 16.5 * D2R;      /* 9° 부터 복원력이 가팔라지고, 16.5° 에서 멈춘다 */

/* ───── 세 척의 물리 값 ───── 길이 · 폭 · 흘수는 literary-assets 모형의 수치 */
export const SPECS = {
  pequod:  { kind: 'sailer', spec: { L: 33, B: 8.6, draft: 3.1, rollT: 5.6, pitchT: 4.3, dr: .12, dp: .3, feel: .58, heel: .012, speed: 5, turn: .12, bow: 1.15 } },
  galleon: { kind: 'sailer', spec: { L: 42, B: 11, draft: 4.0, rollT: 6.8, pitchT: 4.9, dr: .12, dp: .3, feel: .56, heel: .012, speed: 5, turn: .1, bow: 1.35 } },
  trireme: { kind: 'galley', spec: { L: 36.8, B: 5.2, draft: 1.25, rollT: 4.0, pitchT: 3.2, dr: .22, dp: .34, feel: .54, heel: .008, speed: 5.4, turn: .2, bow: .95 } },
};

export class NavalShip extends U.Ship {
  constructor(id, o) { const s = SPECS[id]; super({ kind: s.kind, spec: s.spec, ...o }); this.id = id; this.stop = 0; this.mk2 = 0; this.ac2 = 0; this.maxRoll = 0; this.k2 = (2 * PI / s.spec.rollT) ** 2; this.sprayK = 1; }
  sub(dt, sea, spray, wind) {
    super.sub(dt, sea, spray, wind);
    /* 기울수록 더 세게 되돌리는 복원력. 배의 옆면이 잠기면서 커지는 부력을 흉내 낸다 */
    const s = this.roll < 0 ? -1 : 1, a = abs(this.roll), over = a - SOFT;
    if (over > 0) { const q = over / (HARD - SOFT); this.vr -= s * over * this.k2 * (1.5 + 9 * q * q) * dt; if (this.vr * s > 0) this.vr *= exp(-dt * 7 * q); }
    if (a > HARD) { this.roll = s * HARD; if (this.vr * s > 0) this.vr = 0; this.stop++; }
    this.maxRoll = max(this.maxRoll, abs(this.roll));
  }
  /* 포격 반동과 피격: side +1 우현으로 쏨 */
  kick(side, k) { this.vr += side * k; }
  /* 선수 · 선미 포말. 원래 물보라(splash) 위에 이물 파도의 얇은 물막, 옆구리를 따라 흐르는 거품, 고물의 소용돌이를 더한다 */
  splash(dt, spray, fx, fz, rx, rz, wind) {
    super.splash(dt, spray, fx, fz, rx, rz, wind); if (!spray) return;
    const s = this.spec, v = abs(this.speed), K = this.sprayK, hit = this.bow.slam, A = s.L * .46, R = () => spray.rnd();
    this.ac2 = min(90, this.ac2 + dt * K * s.bow * (min(130, v * v * 4.2) + (this.bow.wet > 0 ? hit * hit * 190 : 0)));
    while (this.ac2 >= 1) {
      this.ac2--; const j = R() < .5 ? -1 : 1, t = R(), back = t * s.L * .2, w = s.B * (.06 + .42 * sqrt(t)), up = 1.6 + hit * 2.1 * (1 - t) + v * .42 * R(), out = (.9 + v * .34 + hit * 1.1) * (.5 + .6 * R());
      spray.emit(this.x + fx * (A - back) + rx * j * w, this.h[0] * (1 - t) + this.y * t + .1, this.z + fz * (A - back) + rz * j * w, rx * j * out + fx * v * .7, up, rz * j * out + fz * v * .7, (.45 + .85 * R()) * s.bow * (1 + min(1.1, hit * .4)), .8 + R() * 1.3);
    }
    if (hit > 1.4 && !this.slamT) { this.slamT = 1.1; this.onSlam && this.onSlam(hit, this.x + fx * A, this.h[0], this.z + fz * A); } this.slamT = max(0, (this.slamT || 0) - dt);
    this.mk2 += v * dt; const gap = s.L * .034;
    if (this.mk2 > gap && v > .4) {
      this.mk2 = 0; const q = min(1, v / 5);
      for (const j of [-1, 1]) {
        spray.mark(this.x + fx * s.L * .44 + rx * j * s.B * .2, this.z + fz * s.L * .44 + rz * j * s.B * .2, s.B * (.17 + .07 * q), rx * j * v * .3, rz * j * v * .3);
        const u = R() * .7 - .32; spray.mark(this.x + fx * s.L * u + rx * j * s.B * .52, this.z + fz * s.L * u + rz * j * s.B * .52, s.B * .12, rx * j * v * .07, rz * j * v * .07);
      }
      for (let i = 0; i < 2; i++) { const o = (R() - .5) * s.B * .75; spray.mark(this.x - fx * s.L * (.49 + R() * .03) + rx * o, this.z - fz * s.L * (.49 + R() * .03) + rz * o, s.B * (.22 + .16 * R()), rx * o * .05, rz * o * .05); }
      if (R() < .95) { const o = (R() - .5) * s.B * .6, h = this.h[1] + .1; for (let i = 0; i < 6; i++) spray.emit(this.x - fx * s.L * .49 + rx * o * (.4 + R()), h, this.z - fz * s.L * .49 + rz * o, -fx * v * .2 + (R() - .5), 1.2 + R() * 2.4 * q, -fz * v * .2 + (R() - .5), .4 + R() * .6, .7 + R() * .7); }
    }
  }
}

/* ───── 뱃전 난간널 ───── g: { u0, u1, half(u), sheer(u), deck(u), L, step, lift, skip(u, 쪽) } */
export class Armor {
  constructor(g, o = {}) {
    this.g = g; const d = this.d = new U.Debris({ max: o.max || 420, groundY: (x, z) => this.floor(x, z), dust: 8, seed: o.seed || 31 }), b = 0, n = Math.round((g.u1 - g.u0) * g.L / (g.step || 1.5));
    d.buildings.push({ kind: 'wall', x: 0, z: 0, from: 0 }); this.kind = [];
    const at = (u, side, y) => { const e = .004, a = [g.x(u - e), g.half(u - e)], c = [g.x(u + e), g.half(u + e)], tx = c[0] - a[0], tz = (c[1] - a[1]) * side; return [g.x(u), y, side * g.half(u), Math.atan2(-tz, tx)]; };
    for (const side of [1, -1]) for (let i = 0; i < n; i++) {
      const u = g.u0 + (g.u1 - g.u0) * (i + .5) / n, ua = g.u0 + (g.u1 - g.u0) * i / n; if (g.skip && g.skip(u, side)) continue;
      const w = (g.u1 - g.u0) * g.L / n, y = g.sheer(u) + (g.lift || .12), p = at(u, side, y), hh = (g.board || .28) / 2, q = at(ua, side, y);
      d.add(q[0], g.sheer(ua) + (g.lift || .12) + hh * 2.1, q[2] - side * .1, .05, hh * 2.25, .05, q[3], 1, { b, ground: true, hp: .9 }); this.kind.push(1);      /* 기둥 */
      const low = d.add(p[0], y + hh, p[2], w / 2 - .012, hh - .008, .035, p[3], 1, { b, ground: true, hp: .5 }); this.kind.push(0);
      d.add(p[0], y + hh * 3, p[2], w / 2 - .012, hh - .008, .035, p[3], 1, { b, rest: [low], hp: .45 }); this.kind.push(0);                          /* 윗널은 아랫널이 받친다. 아래가 깨지면 함께 무너진다 */
    }
    d.buildings[0].to = d.n; d.ready(); this.grow = new Float32Array(d.max).fill(1); this.quiet = 0; this.repairs = 0; this.gone = new Uint8Array(d.max);
  }
  floor(x, z) { const g = this.g, u = clamp(x / g.L + .5, 0, 1); return abs(x) < g.L * .49 && abs(z) < g.half(u) - .45 ? g.deck(u, z) : -60; }
  get standing() { const d = this.d; let c = 0; for (let i = 0; i < d.built; i++) if (d.state[i] === 0) c++; return c / (d.built || 1); }
  hit(x, y, z, r, power, dir) { this.quiet = 0; return this.d.hit(x, y, z, r, power, dir); }
  /* chips 로 넘기기: 뱃전 밖으로 나간 조각은 배를 떠나 세상 좌표로 간다 */
  step(dt, leave) {
    const d = this.d, g = this.g; d.step(dt, null); this.quiet += dt;
    if (d.active) for (let i = 0; i < d.n; i++) { if (d.state[i] !== 1) continue; const a = i * 3, u = clamp(d.p[a] / g.L + .5, 0, 1); if (abs(d.p[a + 2]) > g.half(u) - .3 && (d.age[i] > .1 || d.v[a + 1] < 0) || d.p[a + 1] < -1) { leave(d, i); d.state[i] = 3; d.p[a + 1] = -500; this.gone[i] = 1; } }
    /* 응급 수리: 절반 넘게 부서졌고 잠깐 잠잠해지면 널을 차례로 다시 댄다 */
    const st = this.standing; if (st < .5 && (this.quiet > 2.5 || st < .22)) { for (let i = 0; i < d.n; i++) if (d.state[i] === 1) leave(d, i); const was = new Uint8Array(d.state); d.reset(); this.gone.fill(0); for (let i = 0; i < d.built; i++) this.grow[i] = was[i] ? -this.d.rnd() * 2.6 : 1; this.repairs++; }
    for (let i = 0; i < d.built; i++) if (this.grow[i] < 1) this.grow[i] = min(1, this.grow[i] + dt * 1.5);
  }
}

/* ───── 널과 나뭇조각 ───── 상태 0 없음 · 1 공중 · 2 물 위 · 3 갑판 */
export class Chips {
  constructor(cap) { this.cap = cap; const f = k => new Float32Array(cap * k); this.p = f(3); this.v = f(3); this.q = f(4); this.w = f(3); this.e = f(3); this.st = new Uint8Array(cap); this.age = f(1); this.life = f(1); this.tint = f(1); this.host = new Int8Array(cap); this.i = 0; this.seed = 3; this.alive = 0; this.onSplash = null; }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  add(x, y, z, vx, vy, vz, hx, hy, hz, spin, q, tint) {
    const i = this.i, a = i * 3, b = i * 4; this.i = (i + 1) % this.cap; this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z; this.v[a] = vx; this.v[a + 1] = vy; this.v[a + 2] = vz; this.e[a] = hx; this.e[a + 1] = hy; this.e[a + 2] = hz;
    for (let k = 0; k < 3; k++) this.w[a + k] = (this.rnd() - .5) * spin; if (q) for (let k = 0; k < 4; k++) this.q[b + k] = q[k]; else { const h = this.rnd() * PI, t = this.rnd() - .5; this.q[b] = t; this.q[b + 1] = sin(h); this.q[b + 2] = t * .6; this.q[b + 3] = cos(h); this.norm(b); }
    this.st[i] = 1; this.age[i] = 0; this.life[i] = 14 + this.rnd() * 16; this.tint[i] = tint == null ? .7 + this.rnd() * .5 : tint; return i;
  }
  norm(b) { const q = this.q, l = 1 / sqrt(q[b] * q[b] + q[b + 1] * q[b + 1] + q[b + 2] * q[b + 2] + q[b + 3] * q[b + 3] || 1); q[b] *= l; q[b + 1] *= l; q[b + 2] *= l; q[b + 3] *= l; }
  step(dt, sea, wind, hosts) {
    dt = min(dt, .05); const { p, v, w, q, st } = this; let n = 0, dr = exp(-.25 * dt), wx = wind.x * wind.speed, wz = wind.z * wind.speed;
    for (let i = 0; i < this.cap; i++) {
      if (!st[i]) continue; const a = i * 3, b = i * 4; n++; this.age[i] += dt;
      if (st[i] === 3) { if (this.age[i] > this.life[i]) st[i] = 0; continue; }                          /* 갑판 위: 배 기준 좌표에 머문다(그릴 때 배의 행렬을 곱한다) */
      if (st[i] === 1) {
        v[a] += (wx - v[a]) * (1 - dr) * .35; v[a + 2] += (wz - v[a + 2]) * (1 - dr) * .35; v[a + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) p[a + k] += v[a + k] * dt;
        this.spin(b, w[a] * dt, w[a + 1] * dt, w[a + 2] * dt);
        if (v[a + 1] < 0) { const h = hosts && hosts(p[a], p[a + 1], p[a + 2]); if (h) { st[i] = 3; this.host[i] = h.id; p[a] = h.x; p[a + 1] = h.y + this.e[a + 1]; p[a + 2] = h.z; q[b] = q[b + 2] = 0; this.norm(b); continue; } }
        const y = p[a + 1] < 6 ? sea.height(p[a], p[a + 2]) : -99; if (p[a + 1] < y) { st[i] = 2; if (this.onSplash) this.onSplash(p[a], y, p[a + 2], this.e[a]); v[a] *= .25; v[a + 2] *= .25; v[a + 1] *= .15; }
      } else {
        /* 물 위: 물 높이를 따라가고, 눕고, 천천히 흘러가다 가라앉는다 */
        const left = this.life[i] - this.age[i], y = sea.height(p[a], p[a + 2], this.e[a] * 2) - .02 + min(0, left) * .5, sl = exp(-1.2 * dt); v[a] = wx * .02 + (v[a] - wx * .02) * sl; v[a + 2] = wz * .02 + (v[a + 2] - wz * .02) * sl; p[a] += v[a] * dt; p[a + 2] += v[a + 2] * dt; p[a + 1] += (y - p[a + 1]) * min(1, dt * 6);
        const e = 1 - exp(-2.2 * dt), bob = .09 * sin(this.age[i] * 2.1 + i); q[b] += (bob - q[b]) * e; q[b + 2] += (bob * .7 - q[b + 2]) * e; this.norm(b); if (left < -4) st[i] = 0;
      }
    }
    this.alive = n;
  }
  spin(b, x, y, z) { const q = this.q, X = q[b], Y = q[b + 1], Z = q[b + 2], W = q[b + 3]; q[b] += .5 * (x * W + y * Z - z * Y); q[b + 1] += .5 * (y * W + z * X - x * Z); q[b + 2] += .5 * (z * W + x * Y - y * X); q[b + 3] -= .5 * (x * X + y * Y + z * Z); this.norm(b); }
}

/* ───── 포탄 ───── */
export class Shots {
  constructor(cap = 40) { this.cap = cap; this.list = []; this.pool = []; this.fired = 0; }
  /* 조준: 표적이 그때 있을 자리로. time 은 날아가는 시간 */
  fire(o, from, to, vt, time, size) { if (this.list.length >= this.cap) return; const s = this.pool.pop() || {}; s.owner = o; s.x = from[0]; s.y = from[1]; s.z = from[2]; s.vx = (to[0] + vt[0] * time - s.x) / time; s.vy = (to[1] - s.y) / time + 4.9 * time; s.vz = (to[2] + vt[2] * time - s.z) / time; s.size = size; s.age = 0; this.list.push(s); this.fired++; }
  step(dt, sea, targets, onHit, onWater) {
    for (let k = this.list.length - 1; k >= 0; k--) {
      const s = this.list[k], n = 6, h = dt / n; let end = false; s.age += dt;
      for (let i = 0; i < n && !end; i++) {
        s.vy -= 9.8 * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
        for (const t of targets) if (t.id !== s.owner) { const q = t.inside(s.x, s.y, s.z); if (q) { onHit(t, q, s); end = true; break; } }
        if (!end && s.y < 5) { const y = sea.height(s.x, s.z); if (s.y < y) { onWater(s.x, y, s.z, s); end = true; } }
      }
      if (end || s.age > 9) { this.list.splice(k, 1); this.pool.push(s); }
    }
  }
}

/* ───── 함대 ───── 한 방향으로 나란히 항해한다. 바람을 거슬러 갈 수 없으므로 풍향이 바뀌면 함대가 함께 침로를 바꾼다 */
export class Fleet {
  constructor(ships, o = {}) { this.ships = ships; this.h = o.heading || 0; this.x = 0; this.z = 0; this.v = o.speed || 4.6; this.t = 0; this.rate = 0; this.st = o.stations; }
  step(dt, wind, sea, spray) {
    this.t += dt; const rel = wrap(wind.dir - this.h), lim = 100 * D2R, want = abs(rel) > lim ? clamp(rel - Math.sign(rel) * lim * .8, -1, 1) * .034 : 0; this.rate += (want - this.rate) * min(1, dt * .4); this.h = wrap(this.h + this.rate * dt);
    const fx = sin(this.h), fz = cos(this.h), sx = -fz, sz = fx; this.x += fx * this.v * dt; this.z += fz * this.v * dt;
    for (let i = 0; i < this.ships.length; i++) {
      const s = this.ships[i], q = this.st[i], T = this.t, a = q[0] + 7 * sin(T * .041 + i * 2.1), b = q[1] + 5 * sin(T * .029 + i * 1.3), gx = this.x + fx * a + sx * b, gz = this.z + fz * a + sz * b, ex = gx - s.x, ez = gz - s.z, al = ex * fx + ez * fz, lead = 75;
      s.sailTo(gx + fx * lead, gz + fz * lead); s.want = clamp(this.v + al * .07, 1.6, s.spec.speed * 1.45); s.step(dt, sea, spray, wind);
    }
    U.Ship.separate(this.ships, dt);
  }
}
export { clamp, wrap, D2R };
