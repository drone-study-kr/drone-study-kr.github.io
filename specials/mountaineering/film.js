/* 등반의 역사 3D · 연출 (2027-01-01)
   시각 t 를 주면 그 순간의 장면을 돌려준다. 그리기는 assets/alpine-engine(USAN_ALPINE)이, 글·자막·단추는 player.js 가 맡는다.
   본편 = 4장면(MOUNT_FILM.cuts), FPV = 한 번에 이어지는 46초 비행(MOUNT_FILM.fpv). 좌표는 정상이 원점이고 x 동쪽, z 남쪽, 단위 m */
(function (w) {
'use strict';
var A = w.USAN_ALPINE, M = A.math, mix = M.mix, ss = M.ss, clamp = M.clamp, S5 = M.smooth5;
function G(L, p) { return [p[0], p[1] > 2000 ? p[1] : L.height(p[0], p[2]) + p[1], p[2]]; }           /* 둘째 값이 2000 아래면 땅에서 잰 높이 */
function along(L, P, o) { /* 땅 위를 걷는 길 */
  o = o || {}; var R = A.path(P.map(function (p) { return [p[0], 0, p[1]]; }));
  var F = function (d) { var s = clamp(d / R.len, 0, 1), p = R.at(s), q = R.dir(s), y = L.height(p[0], p[2]), g = (L.height(p[0] + q[0] * .5, p[2] + q[2] * .5) - L.height(p[0] - q[0] * .5, p[2] - q[2] * .5)); return { x: p[0], y: y - .05 - Math.min(.12, Math.abs(g) * .05) + (o.dy || 0), z: p[2], yaw: Math.atan2(q[0], -q[2]), lean: clamp(-g * .10, -.16, .10) }; }; F.len = R.len; return F;
}
/* ═ 걷는 사람 ═ 움직임은 assets/usan-world/motion.js. 위상은 걸어간 거리로 정하므로 발과 지팡이가 눈 위의 한 점에 박힌다 */
var MO = w.USAN_MOTION, BASE_RIG = { hip: [.09, .93, 0], knee: [.11, .50, .035], ankle: [.115, .09, 0], heel: -.055, ball: .13, sole: 0, pelvis: [0, .97, 0], waist: [0, 1.06, 0], neck: [0, 1.49, 0], shoulder: [.20, 1.40, 0], elbow: [.272, 1.1775, -.005], hand: [.275, .955, .10] };
/* 지팡이를 쥔 오른손·팔꿈치·끝. tools/bake_climbers.py 와 같은 자리 */
var POLE = { hand: [-.36, 1.24, .34], elbow: [-.35, 1.23, .12], tip: [-.40, -.07, .535] }, AXE = { hand: [-.34, .99, .30], elbow: [-.305, 1.195, .095], tip: [-.36, -.03, .40] }, GAITS = {};
function gait(id, stride) { var k = id + stride; return GAITS[k] || (GAITS[k] = MO.make('humanClimb', { stride: stride, lift: id === 'climber1924' ? .12 : .15 }, Object.assign({}, BASE_RIG, { staff: /1786/.test(id) ? POLE : AXE }))); }
/* P 길(거리 → 자리), H 발 디딜 높이, o { stride 두 걸음의 길이, offset 개체별 위상, speed 초속(눈가루의 나이) } → 거리 d 에서의 모습 */
function hiker(id, P, H, o) {
  var g = gait(id, o.stride || .9), W = MO.walker(g, function (d) { var p = P(d); return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(Math.sin(p.yaw), -Math.cos(p.yaw)) }; }, H, { staffX: o.staffX, offset: o.offset || 0, sink: o.sink === undefined ? .045 : o.sink });
  return function (d, v) { var r = W(d), q = { id: id, x: r.x, y: r.y, z: r.z, yaw: P(d).yaw, face: r.yaw, s: 1, bones: r.bones, puffs: [] }; v = v === undefined ? o.speed : v; if (v) for (var i = 0; i < 2; i++) { var l = r.landed(i), a = l.age * g.stride / v / .9; if (a < 1) q.puffs.push([l.p[0], l.p[1] + .04, l.p[2], a]); } return q; };
}
/* 몸의 한 점이 지금 어디 있는지(뼈 번호, 선 자세의 자리) */
function spotOn(q, b, p) { var B = q.bones, i = b * 12, x = B[i] * p[0] + B[i + 1] * p[1] + B[i + 2] * p[2] + B[i + 3], y = B[i + 4] * p[0] + B[i + 5] * p[1] + B[i + 6] * p[2] + B[i + 7], z = B[i + 8] * p[0] + B[i + 9] * p[1] + B[i + 10] * p[2] + B[i + 11], c = Math.cos(q.face), s = Math.sin(q.face); return [q.x + x * c + z * s, q.y + y, q.z - x * s + z * c]; }
function crewOf(f) { f.puffs = [].concat.apply([], f.figs.map(function (q) { return q.puffs || []; })); }
function waist(f, h, b) { var s = Math.sin(f.yaw), c = -Math.cos(f.yaw); return [f.x - s * (b || 0), f.y + (h || 1), f.z - c * (b || 0)]; }
function rope(a, b, sag) { return { a: a.bones ? spotOn(a, 0, [0, 1.0, 0]) : waist(a, 1, 0), b: b.bones ? spotOn(b, 0, [0, 1.0, 0]) : waist(b, 1, 0), sag: sag === undefined ? .55 : sag, w: .012 }; }
/* 한 컷: 눈 자리와 바라보는 곳이 각각 곡선을 따라 움직인다 */
function cut(L, eye, at, o) { o = o || {}; var E = A.path(eye.map(function (p) { return G(L, p); })), T = at.length > 1 ? A.path(at.map(function (p) { return G(L, p); })) : null, T0 = G(L, at[0]); return function (u) { var k = o.lin ? u : mix(u, ss(0, 1, u), .55), e = E.at(k), y = L.height(e[0], e[2]) + (o.min || 1.2); if (e[1] < y) e[1] = y; var c = A.aim(e, T ? T.at(k) : T0, (o.roll || 0) * Math.sin(u * 3.1)); c.fov = mix(o.fov || .80, o.fov2 || o.fov || .80, k); return c; }; }

/* 정상에서 내려가며 등마루를 더듬는다. 걷는 길은 거꾸로 돌려 오르막으로 쓴다 */
function crest(L, x, z, az, n, st) { var a = az * Math.PI / 180, a0 = a, P = [[x, z]], i, j; for (i = 0; i < n; i++) { var b = -1e9, ba = a; for (j = -7; j <= 7; j++) { var q = clamp(a + j * .085, a0 - .8, a0 + .8), y = L.height(x + Math.sin(q) * st * 1.6, z - Math.cos(q) * st * 1.6) - Math.abs(j) * .12; if (y > b) { b = y; ba = q; } } a = ba; x += Math.sin(a) * st; z -= Math.cos(a) * st; P.push([x, z]); }
  return P.map(function (p, k) { var s = [0, 0], m = 0; for (var q = -2; q <= 2; q++) { var o = P[clamp(k + q, 0, P.length - 1)]; s[0] += o[0]; s[1] += o[1]; m++; } return k ? [s[0] / m, s[1] / m] : p; }).reverse(); }
/* 등반가를 둘러싸고 도는 컷. az = 등반가에서 카메라로 가는 방위(도), off = 등반가를 화면 가운데에서 옆으로 비키는 정도 */
function ring(L, f, u, o) { var m = function (v) { return Array.isArray(v) ? mix(v[0], v[1], k) : v; }, k = mix(u, ss(0, 1, u), .6), az = m(o.az) * Math.PI / 180, di = m(o.dist), e = [f.x + Math.sin(az) * di, f.y + m(o.up), f.z - Math.cos(az) * di], g = 0; for (var i = 0; i < 5; i++) { var q = i * di * .16; g = Math.max(g, L.height(e[0] - Math.sin(az) * q, e[2] + Math.cos(az) * q) - i * .25); } e[1] = Math.max(e[1], g + (o.min || .7));
  var of = m(o.off || 0) * di, c = A.aim(e, [f.x + Math.cos(az) * of, f.y + m(o.h === undefined ? 1.1 : o.h), f.z + Math.sin(az) * of]); c.fov = m(o.fov || .78); return c; }

/* ═ 장면마다: 지형을 받은 뒤 한 번만 짜 둔다 ═ */
var SETS = {
  montblanc: { land: ['montblanc', 'day'], make: function (L) {
    var P = along(L, [[-172, -3690], [-150, -3640], [-128, -3590], [-112, -3540], [-96, -3480], [-70, -3400]]), Q = along(L, [[-70, -236], [-50, -150], [-26, -76], [-2, -5]]);
    var H = function (x, z) { return L.height(x, z); }, ga = [P, Q].map(function (W) { return hiker('guide1786', W, H, { stride: .96, offset: .13 }); }), gb = [P, Q].map(function (W) { return hiker('doctor1786', W, H, { stride: .90, offset: .58 }); });
    var c1 = cut(L, [[-420, 120, -4700], [-310, 44, -4230], [-205, 12, -3800], [-176, 2.6, -3690]], [[0, 4300, 0], [-60, 3500, -2600], [-159, 1.5, -3660]], { fov: .86, min: 2.4 });
    return function (t, f) {
      f.look = A.look('clear', { snow: [2450, 1, .30], sun: [mix(27, 16, t / 28), 3.15], sunc: [1, mix(.94, .82, t / 28), mix(.84, .60, t / 28)], haze: .000030, cirrus: .4 }); f.wind = [1, .35, 5, .25];
      var d = t < 11 ? 20 + t * .55 : 62 + (t - 11) * .6, W = 0, v = t < 11 ? .55 : .6, a, b; if (t >= 19) { W = 1; v = .75; d = Q.len - 22 + (t - 19) * v; }
      a = ga[W](d + 3.3, v); b = gb[W](d, v); f.figs = [a, b]; crewOf(f); f.focus = [a.x, a.y + 1, a.z]; f.focusR = 6;
      if (t < 11) f.cam = c1(t / 11); else if (t < 19) f.cam = ring(L, b, (t - 11) / 8, { az: [18, 52], dist: [6.4, 4.8], up: [.9, .5], h: [1.5, 1.7], off: [.16, .22], fov: .74 }); else { f.cam = ring(L, a, (t - 19) / 9, { az: [34, -20], dist: [9, 52], up: [.3, 17], h: [1.7, 1.4], off: [.14, .03], fov: [.72, .84] }); f.wind = [1, .35, 9, .45]; f.flakes = .12; }
    }; } },
  northeast: { land: ['everest', 'morning'], make: function (L) {
    var R = [[673, -870], [639, -833], [612, -791], [577, -755], [547, -715], [529, -665], [491, -631], [462, -591], [436, -548]], P = along(L, R), crest = R.concat([[394, -517], [365, -476], [338, -434], [279, -415], [228, -329], [133, -269], [91, -233], [29, -198], [5, -150], [0, 0]]);
    var H = function (x, z) { return L.height(x, z); }, ga = hiker('climber1924', P, H, { stride: .74, offset: .2, speed: .42 }), gb = hiker('climber1924', P, H, { stride: .70, offset: .71, speed: .42 });
    var c1 = cut(L, [[2600, 8930, -2250], [2000, 8820, -1750], [1400, 8700, -1480]], [[300, 8420, -300], [200, 8560, -250]], { fov: .74 });
    return function (t, f) {
      var g = ss(20, 27.3, t); f.look = A.look('high', { sun: [mix(21, 30, t / 28), 3.2], layer: [mix(6900, 8800, g), mix(70, 110, g), mix(.0016, .0075, g)], sea: [6850, 210, 9000, 1 - ss(.12, .4, g)], storm: .010 * g * g, fog: [.48, .56, .66] }); f.wind = [.62, .78, 17, .7];
      f.flakes = mix(.28, 1, g); f.plume = crest.slice(2, 18).map(function (p, i) { return [p[0], L.height(p[0], p[1]) + .6, p[1], .55 + .45 * ((i * 7) % 5) / 4]; });
      var d = 34 + (t < 10 ? 0 : t - 10) * .42, a = ga(d + 7), b = gb(d); f.figs = [a, b]; crewOf(f); f.ropes = [rope(a, b, .7)]; f.focus = [a.x, a.y, a.z]; f.focusR = 9;
      f.cam = t < 10 ? c1(t / 10) : t < 19 ? ring(L, b, (t - 10) / 9, { az: [62, 28], dist: [7.5, 6], up: [1.5, .9], h: [2.0, 2.6], off: [.05, .22], fov: .84 }) : ring(L, a, (t - 19) / 9, { az: [22, -18], dist: [11, 92], up: [3, 34], h: [1.4, 6], off: [.1, 0], fov: [.72, .80] });
    }; } },
  icefall: { land: ['everest', 'day'], make: function (L) {
    var c = L.meta.ice, X = c[0], Z = c[1], gz = L.meta.gap[2], SE = [[122, 306], [92, 236], [66, 172], [52, 128], [38, 96], [16, 42], [0, 0]], P = along(L, SE);
    /* 사다리를 걸 자리: 크레바스의 폭이 사다리(5.49 m)보다 좁고 양쪽 높이가 비슷한 곳을 찾는다 */
    var S = null; for (var x = X - 84; x <= X + 96; x += 3) { var lo = 1e9, zc = 0, z; for (z = Z + gz - 18; z < Z + gz + 18; z += .5) { var h = L.height(x, z); if (h < lo) { lo = h; zc = z; } } var n = zc, s = zc, rn = L.height(x, zc - 9), rs = L.height(x, zc + 9); while (zc - n < 8 && L.height(x, n) < rn - 1.1) n -= .25; while (s - zc < 8 && L.height(x, s) < rs - 1.1) s += .25; var wd = s - n, sc = Math.abs(wd - 4.1) * 1.2 + Math.abs(rn - rs) * .8 + Math.abs(x - X) * .006; if (!S || sc < S.sc) S = { sc: sc, x: x, z: (n + s) / 2, w: wd }; }
    var lx = S.x, zc = S.z, hn = L.height(lx, zc - 2.75), hs = L.height(lx, zc + 2.75), ly = (hn + hs) / 2 + .10, tl = Math.atan2(hs - hn, 5.5); this.spot = S;
    function deck(z) { return ly + Math.tan(tl) * (z - zc); }
    var lad = { id: 'ladder', x: lx, y: ly, z: zc, yaw: 0, lean: -tl };
    var c1 = cut(L, [[X + 120, 40, Z - 270], [X + 70, 26, Z - 170], [X + 10, 20, Z - 60], [X + 10, 24, Z + 60], [lx - 14, 15, Z + 170]], [[X, 2, Z - 20], [X - 10, 4, Z + 120], [lx, 1, zc]], { fov: .88, min: 6 });
    /* 사다리 위에서는 발판을, 양쪽에서는 눈을 딛는다 */ function step(x, z) { return Math.abs(z - zc) < 2.74 && Math.abs(x - lx) < .6 ? deck(z) + .03 : L.height(x, z); }
    function line(x, z0) { return function (d) { return { x: x, y: 0, z: z0 + d, yaw: Math.PI }; }; }
    var ga = hiker('climber1953', line(lx, zc - 2.3), step, { stride: .61, offset: .1, sink: 0, staffX: -.18 }), gw = hiker('climber1950s', line(lx + .4, zc - 5.2), step, { stride: .5, offset: .09 }), HL = function (x, z) { return L.height(x, z); }, gu = hiker('climber1953', P, HL, { stride: .84, offset: .17, speed: .7 }), gv = hiker('climber1953b', P, HL, { stride: .80, offset: .63, speed: .7 });
    var c4 = { az: [150, 96], dist: [9, 40], up: [2.0, 15], h: [1.5, 1.5], off: [-.16, -.04], fov: [.74, .86] };
    return function (t, f) {
      f.wind = [.9, .35, 7, .2]; var a, b, d;
      if (t < 18) {
        f.look = A.look('clear', { sun: [34, 3.1], haze: .000022, cirrus: .35 }); f.flakes = .08; d = Math.max(0, t - 9.5) * .40; var az = zc - 2.3 + d;
        a = ga(d, 0); b = gw(0, 0); f.figs = [a, b, lad]; f.focus = [lx, ly, zc]; f.focusR = 6.5;
        var rl = function (s) { return { a: [lx + s * .75, L.height(lx + s * .75, zc - 4.6) + .6, zc - 4.6], b: [lx + s * .6, L.height(lx + s * .6, zc + 4.6) + .6, zc + 4.6], sag: .22, w: .014 }; }; f.ropes = [rope(a, b, .16), rl(-1), rl(1)];
        if (t < 9.5) f.cam = c1(t / 9.5); else { var u = (t - 9.5) / 8.5, e = [lx - mix(8.2, 5.4, ss(0, 1, u)), ly + mix(1.5, .35, ss(0, 1, u)), zc - mix(.9, .1, u)]; f.cam = A.aim(e, [lx, ly + mix(.35, .9, u), zc + mix(.1, .3, u)]); f.cam.fov = mix(.92, .86, u); f.cam.near = .1; }
      } else {
        f.look = A.look('high', { sun: [44, 3.15], sea: [6500, 200, 9000, 1], layer: [6520, 70, .0016] }); f.wind = [.95, .25, 15, .6]; f.flakes = .22; f.plume = SE.slice(1).concat([[10, -49], [21, -98], [5, -150]]).map(function (p, i) { return [p[0], L.height(p[0], p[1]) + .5, p[1], .5 + .4 * ((i * 3) % 4) / 3]; });
        d = t < 25 ? P.len - 236 + (t - 18) * .7 : P.len - 17 + (t - 25) * .95; a = gu(d + 6, t < 25 ? .7 : .95); b = gv(d, t < 25 ? .7 : .95); f.figs = [a, b]; crewOf(f); f.ropes = [rope(a, b, .5)]; f.focus = [a.x, a.y, a.z]; f.focusR = 8;
        f.cam = t < 25 ? ring(L, b, (t - 18) / 7, { az: [128, 152], dist: [30, 10], up: [6, 1.6], h: [5.2, 2.6], off: [-.10, -.2], fov: .84 }) : ring(L, a, (t - 25) / 7, c4);
      } }; } },
  annapurna: { land: ['annapurna', 'dusk'], make: function (L) {
    var c1 = cut(L, [[-2300, 5900, -4700], [-1500, 6050, -4300], [-700, 6250, -3900]], [[150, 6900, -200], [200, 7150, 0]], { fov: .78 }), P = along(L, crest(L, 0, 0, 350, 90, 12)), H = function (x, z) { return L.height(x, z); }, ga = hiker('climber1950s', P, H, { stride: .78, offset: .22, speed: .45 }), gb = hiker('climber1950s', P, H, { stride: .74, offset: .66, speed: .45 });
    return function (t, f) { f.look = A.look('dusk', { snow: [4800, 1, .55], sun: [mix(8, 5, t / 15), 2.75], cirrus: .55 }); f.wind = [.8, -.3, 9, .4]; f.flakes = .12; var d = P.len - 420 + t * .45, a = ga(d + 5), b = gb(d); f.figs = [a, b]; crewOf(f); f.ropes = [rope(a, b, .45)]; f.focus = [a.x, a.y, a.z]; f.focusR = 7; f.cam = t < 8 ? c1(t / 8) : ring(L, b, (t - 8) / 7, { az: [332, 302], dist: [9, 34], up: [1.4, 9], h: [2, 5], off: [.14, .03], fov: [.80, .88] }); }; } },
  k2: { land: ['k2', 'dusk'], make: function (L) {
    var R = [[1346, 386], [1178, 227], [972, 236], [757, 259], [574, 174], [394, 66], [175, 97], [0, 0]], P = along(L, crest(L, 0, 0, 118, 90, 12)), H = function (x, z) { return L.height(x, z); }, ga = hiker('climber1950s', P, H, { stride: .84, offset: .31, speed: .55 }), gb = hiker('climber1950s', P, H, { stride: .80, offset: .77, speed: .55 }), c2 = cut(L, [[-900, 6000, 5200], [-1300, 6000, 5900], [-1700, 5950, 6700]], [[0, 7480, 0], [0, 7350, 0]], { fov: .66, fov2: .80 });
    return function (t, f) { var k = clamp(t / 19, 0, 1); f.look = A.look('dusk', { sun: [mix(7.5, 1.2, k), 2.8], sunc: [1, mix(.52, .30, k), mix(.23, .13, k)], zen: [mix(.020, .010, k), mix(.038, .020, k), mix(.110, .080, k)], amb: [mix(.115, .075, k), mix(.135, .090, k), mix(.265, .200, k)], star: ss(.55, 1, k) * .8, belt: mix(.34, .5, k), cirrus: .55 }); f.wind = [1, .2, 13, .5]; f.flakes = .14;
      f.plume = R.slice(2).concat([[-60, -90], [-140, -200], [-230, -320]]).map(function (p, i) { return [p[0], L.height(p[0], p[1]) + 1, p[1], .9]; });
      var d = P.len - 24 + t * .55, a = ga(d + 6), b = gb(d); f.figs = [a, b]; crewOf(f); f.ropes = [rope(a, b, .6)]; f.focus = [a.x, a.y, a.z]; f.focusR = 8; f.cam = t < 8 ? ring(L, b, t / 8, { az: [172, 226], dist: [8, 46], up: [1.2, 9], h: [1.8, 1.2], off: [-.16, -.04], fov: [.78, .86] }) : c2((t - 8) / 11); }; } },
  /* ═ FPV: 화이트아웃 눈보라 → 크레바스 → 등불 → 뒤집으며 구름 돌파 → 황금빛 정상 ═ */
  flight: { land: ['everest', 'gold'], make: function (L) {
    var c = L.meta.ice, X = c[0], Z = c[1], s = L.meta.slot, mid = []; for (var k = 0; k <= 8; k++) { var x = X + mix(-168, 158, k / 8), b = 1e9, zc = Z + s[2]; for (var z = Z + s[2] - 26; z < Z + s[2] + 26; z += 1) { var m = 0; for (var q = -3; q <= 3; q++) m += L.height(x, z + q * 1.5); if (m < b) { b = m; zc = z; } } mid.push([x, zc]); }
    function rim(p) { return Math.min(L.height(p[0], p[1] - 24), L.height(p[0], p[1] + 24)); }
    var low = [[X + 150, 34, Z - 420], [X + 60, 16, Z - 300], [X - 40, 13, Z - 180], [X - 30, 15, Z - 60], [X - 130, 13, Z + 60], [X - 215, 10, Z + 150]].map(function (p) { return G(L, p); });
    var slot = mid.map(function (p, i) { return [p[0], rim(p) - [3, 13, 18, 19, 18, 18, 16, 9, -4][i], p[1]]; }), out = [[X + 235, 26, Z + 190], [X + 330, 70, Z + 120]].map(function (p) { return G(L, p); });
    var A1 = A.path(low.concat(slot, out)), kIn = A1.knot(low.length), kOut = A1.knot(low.length + 7);
    /* 능선: 등불을 든 등반가 곁을 스치고 곧장 솟는다 */
    var R = [[808, -1018], [769, -985], [737, -947], [717, -899], [673, -870], [639, -833], [612, -791]], hero = [650, -846], hy = L.height(hero[0], hero[1]), C = A.path(R.map(function (p) { return [p[0], 0, p[1]]; })), B = [], i;
    function roof(s) { var y = 0; for (var q = -26; q <= 26; q += 4) { var p = C.at(s + q / C.len); y = Math.max(y, L.height(p[0], p[2]) - Math.abs(q) * .10); } return y; }
    /* 등불을 든 사람과 뒤따르는 사람: 드론이 스치는 때(25.7초)에 hero 자리를 지난다 */ function beeline(x, z, yaw) { return function (d) { return { x: x + Math.sin(yaw) * d, y: 0, z: z - Math.cos(yaw) * d, yaw: yaw }; }; } var HH = function (x, z) { return L.height(x, z); }, g1 = hiker('lantern', beeline(hero[0], hero[1], 2.35), HH, { stride: .70, offset: .2 }), g2 = hiker('climber1950s', beeline(639, -833, Math.atan2(hero[0] - 639, -(hero[1] + 833))), HH, { stride: .68, offset: .6 });
    var sH = 0, dm = 1e9; for (i = 0; i <= 400; i++) { var w0 = C.at(i / 400), e0 = Math.hypot(w0[0] - hero[0], w0[2] - hero[1]); if (e0 < dm) { dm = e0; sH = i / 400; } }
    for (i = 0; i < 6; i++) { var ds = (i - 6) * 23 / C.len, p0 = C.at(Math.max(0, sH + ds)); B.push([p0[0], roof(Math.max(0, sH + ds)) + [13, 9, 6.5, 5, 4, 3.1][i], p0[2]]); }
    B.push([hero[0] + 2.1, hy + 2.3, hero[1] + 1.9]); var nh = B.length - 1, pa = C.at(Math.min(1, sH + 30 / C.len)); B.push([pa[0], roof(Math.min(1, sH + 30 / C.len)) + 9, pa[2]], [566, 8572, -742], [520, 8640, -690], [500, 8745, -690], [470, 8850, -740], [395, 8925, -800], [230, 8968, -790], [20, 8985, -650], [-190, 8990, -440], [-330, 8985, -190]);
    var B1 = A.path(B), kH = B1.knot(nh), kF = B1.knot(nh + 3), kT = B1.knot(nh + 5);
    var T1 = 21, D = 46;                                                                    /* 화이트아웃 속에서 빙하 → 능선으로 넘어가는 때 */
    /* 시각 → 길 위의 자리: 정한 때에 정한 점을 지난다(속도가 끊기지 않는 곡선) */
    function timing(K) { var n = K.length, m = [], i; for (i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? (i ? (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]) : (K[1][1] - K[0][1]) / (K[1][0] - K[0][0])) : 0); for (i = 1; i < n - 1; i++) { var a = (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]), b = (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]); m[i] = a * b <= 0 ? 0 : 2 * a * b / (a + b); } if (K.end !== undefined) m[n - 1] = K.end;
      return function (x) { x = clamp(x, K[0][0], K[n - 1][0]); for (var j = 0; j < n - 2 && x > K[j + 1][0]; j++); var h = K[j + 1][0] - K[j][0], u = (x - K[j][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[j][1] + (u3 - 2 * u2 + u) * h * m[j] + (-2 * u3 + 3 * u2) * K[j + 1][1] + (u3 - u2) * h * m[j + 1]; }; }
    var K1 = [[0, 0], [9.5, kIn], [18, kOut], [T1, 1]], K2 = [[T1, 0], [26.2, kH], [29.6, kF], [32.8, kT], [D, 1]]; K2.end = .004; var E1 = timing(K1), E2 = timing(K2);
    var F1 = A.fpv({ path: A1, look: 30, bank: 1 }), flip = { at: 29.3, len: 4.3, axis: 'pitch', turns: 1 }, F2 = A.fpv({ path: B1, look: 24, bank: 1, land: L, lift: 1.5, ease: function (t) { return E2(t); }, flips: [flip], aim: function (t) {
      var g = ss(23.2, 25.0, t) * (1 - ss(25.7, 26.5, t)), h = S5((t - 31.2) / 3.2); return h > 0 ? [[mix(0, 120, ss(39, 46, t)), mix(8835, 8560, ss(38, 46, t)), mix(0, 500, ss(39, 46, t))], h] : [[hero[0] - .2, hy + 1.25, hero[1]], g * .75]; } });
    return function (t, f) {
      var still = f.calm; f.land = L; f.wind = [-.35, .94, 30, 1]; var one = t < T1, pose, gust = .5 + .5 * Math.sin(t * .83 + Math.sin(t * .41) * 2.1), top = 8600;
      if (still) { /* 동작 줄이기: 날지 않는다. 다섯 자리의 멈춘 장면을 천천히 바꿔 비춘다 */
        var I = [[0, 3.2], [9.5, 13.4], [18, 25.15], [27, 30.0], [33, 43]], i = 0; while (i < 4 && t >= I[i + 1][0]) i++; var a0 = I[i][0], a1 = i < 4 ? I[i + 1][0] : D, tt = I[i][1]; f.fade = Math.max(1 - ss(0, 1.1, t - a0), i < 4 ? ss(a1 - 1.1, a1, t) : 0); one = tt < T1; flip.turns = 0; t = tt; }
      else flip.turns = 1;
      pose = one ? F1.pose(E1(t)) : F2.pose(t); var q = one ? F1.pose(E1(Math.min(T1, t + .05))) : F2.pose(Math.min(D, t + .05)), v = M.sub(q.eye, pose.eye).map(function (x) { return x / .05; }); if (still) v = [0, 0, 0];
      var y = pose.eye[1], above = one ? 0 : ss(top + 26, top + 150, y), near = one ? 0 : ss(top - 60, top + 60, y);
      /* 시정: 돌풍마다 20 m 안팎에서 150 m 까지 오르내린다. 넘어가는 때에는 아무것도 보이지 않는다 */
      var inS = ss(9.3, 11, t) * (1 - ss(17, 18.6, t)), white = one ? Math.max(ss(19.2, 20.8, t), 1 - ss(0, 1.1, t) * 1) : 1 - ss(T1, 23.4, t), vis = mix(mix(.0060, .019, gust * gust), .0034, inS); if (!one) vis = mix(.026, .0155, ss(22.6, 24.5, t)); vis = mix(vis, .11, white);
      var a = A.look('storm', { storm: vis, layer: [top, 42, .012] }), b = A.look('dusk', { sun: [6.2, 3.3], sunc: [1, .50, .20], storm: 0, layer: [top - 70, 42, .006], sea: [top - 90, 165, 9000, 1], hor: [.46, .31, .25], zen: [.014, .036, .125], amb: [.095, .120, .255], exp: .56, belt: .30, cirrus: .35, haze: .000020, snow: [5200, 1, .5], fog: [.62, .47, .40] });
      a.fog = [0, 1, 2].map(function (i) { return mix(a.fog[i] * (1 - .42 * inS), [.95, .80, .62][i], near * .8); }); a.amb = [0, 1, 2].map(function (i) { return mix(a.amb[i] * (1 - .34 * inS), [.66, .58, .52][i], near * .7); });
      f.look = A.blend(a, b, above); f.look.sea[3] = ss(.25, .8, above); f.look.exp = mix(a.exp, b.exp, above) + .55 * near * (1 - above) * (still ? 0 : 1);
      f.flakes = one ? mix(1, .55, inS) : 1 - above * .93; f.shutter = .020; f.flakeV = [mix(f.wind[0] * 17, f.wind[0] * 5, inS), -2 - 2 * gust, mix(f.wind[1] * 17, f.wind[1] * 5, inS)];
      f.drift = [f.wind[0] * 13 * t, -2.6 * t, f.wind[1] * 13 * t]; f.wisp = still ? 0 : one ? .35 * (1 - inS) * gust + .6 * white : Math.max(.55 * white, ss(27.2, 29.6, t) * (1 - ss(top + 40, top + 130, y)) * .95); f.wispT = t * .9;
      pose.fov = one ? 1.22 : mix(1.22, .98, ss(33, 41, t)); pose.vel = v; f.cam = pose; f.wind = [-.35, .94, 24, mix(1, .5, above)];
      /* 흔들림: 돌풍에 밀리는 드론 */
      if (!still) { var n = (1 - above) * (one ? .011 : .012) * (.4 + gust); pose.fwd = M.norm(M.add(M.add(pose.fwd, pose.up, n * Math.sin(t * 7.3)), M.cross(pose.fwd, pose.up), n * Math.sin(t * 5.1 + 1))); }
      if (!one) { var dw = (still ? 0 : t - 25.7) * .30, hd = g1(dw, 0), p2 = g2(dw, 0), lp = spotOn(hd, 1, [.40, 1.04, .40]); hd.lit = 1; f.figs = [hd, p2]; f.lamp = [lp[0], lp[1], lp[2], (1.5 + .16 * Math.sin(t * 11) * Math.sin(t * 7.3)) * (1 - above)]; f.ropes = [rope(hd, p2, .8)]; f.focus = [hd.x, hd.y, hd.z]; f.focusR = 5; f.plume = above > .3 ? [[10, -49], [21, -98], [5, -150], [0, 0], [-12, 48], [-72, 69], [-84, 125], [-95, -32], [-166, -112]].map(function (p) { return [p[0], L.height(p[0], p[1]) + .8, p[1], above]; }) : []; }
    }; } }
};
var CUTS = [{ set: 'montblanc', a: 0, b: 28 }, { set: 'northeast', a: 28, b: 56 }, { set: 'icefall', a: 56, b: 88 }, { set: 'annapurna', a: 88, b: 103 }, { set: 'k2', a: 103, b: 124 }], DUR = 124, FLY = 46;

/* 무대 하나에 붙는 영화. need(t) = 그 순간에 필요한 지형 이름, ready(t), frame(t) */
w.MOUNT_FILM = { duration: DUR, flight: FLY, cuts: CUTS, sets: SETS, open: function (stage, calm) {
  var got = {}, wait = {};
  function load(n) { if (got[n]) return Promise.resolve(got[n]); return wait[n] || (wait[n] = stage.load.apply(stage, SETS[n].land).then(function (L) { delete wait[n]; var k = Object.keys(got); if (k.length > (A.mobile ? 1 : 2)) delete got[k[0]]; return got[n] = { land: L, at: SETS[n].make(L) }; }, function (e) { delete wait[n]; throw e; })); }
  function cutAt(t, fly) { if (fly) return { set: 'flight', a: 0, b: FLY }; for (var i = CUTS.length - 1; i > 0; i--) if (t >= CUTS[i].a) return CUTS[i]; return CUTS[0]; }
  function next(t, fly) { if (fly) return null; var i = CUTS.indexOf(cutAt(t)); return CUTS[i + 1] || null; }
  return { load: load, cut: cutAt, ready: function (t, fly) { return !!got[cutAt(t, fly).set]; }, need: function (t, fly) { return load(cutAt(t, fly).set); }, ahead: function (t, fly) { var n = next(t, fly); if (n && !got[n.set] && n.a - t < 14) load(n.set).catch(function () {}); },
    frame: function (t, fly) { var c = cutAt(t, fly), g = got[c.set]; if (!g) return null; var x = t - c.a, L = c.b - c.a, f = { t: x + c.a, land: g.land, figs: [], calm: calm, fade: 0 }; g.at(Math.min(x, L - .001), f);
      f.fade = Math.max(f.fade || 0, 1 - ss(0, .9, x), fly || c.b < DUR ? fly ? 0 : ss(L - .7, L, x) : ss(L - 2.2, L, x) * .0); if (calm && !fly) { f.flakes = (f.flakes || 0) * .5; } return f; } };
} };
})(window);
