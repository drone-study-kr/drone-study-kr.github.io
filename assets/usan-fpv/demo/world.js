/* 우산노트 · USAN FPV ENGINE 데모의 세계 (2027-01-02) — 섬 하나와 우주 정거장 하나. 그림과 부딪힘이 같은 목록(parts)을 읽으므로 보이는 것과 막히는 것이 같다
   실제 유적이나 지명이 아닌 시험용 무대다. three.js 를 부르지 않아 node 검사(tools/verify.js)도 이 파일을 그대로 쓴다 */
(function (root) {
'use strict';
var PI = Math.PI, N = 321, CELL = 3, HALF = (N - 1) * CELL / 2, TOWN = 6;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; } function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } function mix(a, b, k) { return a + (b - a) * k; }
function hash(i, j) { var x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }
function noise(x, z) { var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }
function fbm(x, z) { return noise(x, z) * .5 + noise(x * 2.1 + 7, z * 2.1) * .27 + noise(x * 4.3, z * 4.3 + 3) * .14; }
function hill(x, z, a, b, h, s) { var d = ((x - a) * (x - a) + (z - b) * (z - b)) / (s * s); return h * Math.exp(-d); }

/* ═ 땅 ═ 3m 칸의 격자. 그림의 삼각형과 똑같은 면에서 높이를 읽으므로 눈이 땅 밑으로 들어가지 않는다 */
function raw(x, z) {
  var r = Math.hypot(x, z), a = Math.atan2(z, x), R = 188 + 20 * Math.sin(3 * a + 1) + 12 * Math.sin(5 * a + 2), out = ss(R - 26, R + 150, r), flat = 1 - ss(62, 104, r);
  var land = TOWN + (hill(x, z, -78, -128, 64, 50) + hill(x, z, 88, -122, 36, 42) + hill(x, z, -140, 20, 17, 40) + fbm(x * .022, z * .022) * 9 + fbm(x * .09, z * .09) * 1.6) * (1 - flat);
  return mix(land, -46 + fbm(x * .015 + 9, z * .015) * 12 + fbm(x * .07, z * .07) * 2, out);
}
var G = new Float32Array(N * N); for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) G[j * N + i] = raw(i * CELL - HALF, j * CELL - HALF);
function height(x, z) { var u = cl((x + HALF) / CELL, 0, N - 1.001), v = cl((z + HALF) / CELL, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i, h00 = G[k], h10 = G[k + 1], h01 = G[k + N], h11 = G[k + N + 1]; return a + b <= 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b); }
/* 물결: 그림의 셰이더도 같은 식을 쓴다 */
var WAVES = [[.045, .020, .62, .16], [-.030, .062, .88, .10], [.110, -.085, 1.25, .05]];
function water(x, z, t) { var h = 0; for (var i = 0; i < 3; i++) { var w = WAVES[i]; h += Math.sin(x * w[0] + z * w[1] + t * w[2]) * w[3]; } return h; }

/* ═ 세울 것 ═ mat: stone plaster wood roof dark leaf bark rock metal panel glow */
var P = [], trees = [], pins = [];
function add(p) { P.push(p); return p; }
function box(x, y, z, w, h, d, mat, yaw, o) { return add(Object.assign({ type: 'box', x: x, y: y + h / 2, z: z, hx: w / 2, hy: h / 2, hz: d / 2, yaw: yaw || 0, mat: mat }, o)); }
function cyl(x, y, z, r, h, mat, o) { return add(Object.assign({ type: 'cyl', x: x, y: y + h / 2, z: z, r: r, hy: h / 2, mat: mat }, o)); }
function ball(x, y, z, r, mat, o) { return add(Object.assign({ type: 'ball', x: x, y: y, z: z, r: r, mat: mat }, o)); }
var F = TOWN;
/* 전시관: 안으로 걸어 들어갈 수 있다 */
box(0, F - 1, -36, 30, 1.25, 24, 'stone'); box(0, F - 1, -36, 28.8, 1.5, 22.8, 'stone'); box(0, F - 1, -36, 27.6, 1.75, 21.6, 'stone'); var f0 = F + .75, zc = -38, i2;
box(-10, f0, zc, .6, 3.4, 16, 'plaster'); box(10, f0, zc, .6, 3.4, 16, 'plaster'); box(0, f0, zc - 8, 20.6, 6, .6, 'plaster'); box(-6.2, f0, zc + 8, 8.2, 6, .6, 'plaster'); box(6.2, f0, zc + 8, 8.2, 6, .6, 'plaster'); box(0, f0 + 4.2, zc + 8, 4.2, 1.8, .6, 'plaster');
for (i2 = -2; i2 <= 2; i2++) { box(-10, f0 + 3.4, zc + i2 * 3.75, .6, 2.6, 1.1, 'plaster'); box(10, f0 + 3.4, zc + i2 * 3.75, .6, 2.6, 1.1, 'plaster'); }
box(0, f0 + 6, -36, 25, .7, 21, 'stone'); box(0, f0 + 6.7, -36, 23.4, .6, 19.4, 'roof'); cyl(0, f0 + 7.3, zc, 6.3, 1.1, 'stone'); for (i2 = 0; i2 < 12; i2++) { var de = i2 / 12 * PI / 2; cyl(0, f0 + 8.4 + Math.sin(de) * 5.4, zc, Math.cos(de) * 6, (Math.sin((i2 + 1) / 12 * PI / 2) - Math.sin(de)) * 5.4, 'roof'); } cyl(0, f0 + 13.8, zc, .5, .9, 'stone');
for (i2 = 0; i2 < 6; i2++) { var cx = -10.5 + i2 * 4.2; cyl(cx, f0, -27.2, .52, 5.6, 'stone'); box(cx, f0 + 5.6, -27.2, 1.3, .4, 1.3, 'stone'); box(cx, f0, -27.2, 1.3, .25, 1.3, 'stone'); }
[[-5.6, -42], [5.6, -42], [-5.6, -34.4], [5.6, -34.4]].forEach(function (q, k) { cyl(q[0], f0, q[1], .42, 6, 'stone'); });
[[-3, -43, 1000], [3, -43, 1100], [-3, -35.2, 1200], [3, -35.2, 1300]].forEach(function (q, k) { box(q[0], f0, q[1], 1.1, 1.05, 1.1, 'dark'); if (k % 2) ball(q[0], f0 + 1.45, q[1], .4, 'metal'); else cyl(q[0], f0 + 1.05, q[1], .24, .85, 'metal'); pins.push({ id: 'pin-' + (k + 1), n: k + 1, year: q[2], r: .42, at: [q[0], f0 + 2.55, q[1]] }); });
/* 광장 둘레의 집. 둘은 문이 열려 있다 */
var HOUSES = [[-34, -18, 11, 8, .2, 2], [-44, 2, 9, 9, -.1, 1], [-36, 24, 12, 8, .5, 2], [36, -16, 10, 9, -.25, 1], [45, 6, 9, 11, .1, 2], [35, 28, 12, 8, -.5, 1], [-14, 42, 10, 8, .1, 1], [16, 43, 9, 8, -.1, 2], [-58, -24, 10, 8, .9, 1], [60, -22, 9, 9, -.8, 1]];
HOUSES.forEach(function (h) { var y = Math.min(height(h[0], h[1]), TOWN + .3) - .6, H = h[5] * 3.1 + .9, c = Math.cos(h[4]), s = Math.sin(h[4]); box(h[0], y, h[1], h[2] + .5, 1, h[3] + .5, 'stone', h[4]); box(h[0], y + 1, h[1], h[2], H, h[3], 'plaster', h[4]); box(h[0], y + 1 + H, h[1], h[2] + 1.1, .35, h[3] + 1.1, 'roof', h[4]); box(h[0], y + 1.35 + H, h[1], h[2] * .72, .9, h[3] * .66, 'roof', h[4]); box(h[0], y + 2.25 + H, h[1], h[2] * .42, .6, h[3] * .3, 'roof', h[4]);
  for (var k = -1; k <= 1; k++) for (var q = 0; q < h[5]; q++) { var lx = k * h[2] * .3, lz = h[3] / 2 + .02; if (!q && !k) { box(h[0] + lx * c + lz * s, y + 1, h[1] - lx * s + lz * c, 1.3, 2.3, .12, 'wood', h[4]); continue; } box(h[0] + lx * c + lz * s, y + 2 + q * 3.1, h[1] - lx * s + lz * c, 1, 1.3, .1, 'dark', h[4]); } for (q = 0; q < h[5]; q++) [[0, -1], [1, 0], [-1, 0]].forEach(function (w) { [-.25, .25].forEach(function (m) { var wx = w[0] ? w[0] * (h[2] / 2 + .02) : m * h[2], wz = w[1] ? w[1] * (h[3] / 2 + .02) : m * h[3]; box(h[0] + wx * c + wz * s, y + 2 + q * 3.1, h[1] - wx * s + wz * c, w[0] ? .1 : 1, 1.3, w[0] ? 1 : .1, 'dark', h[4]); box(h[0] + wx * c + wz * s, y + 1.9 + q * 3.1, h[1] - wx * s + wz * c, w[0] ? .22 : 1.3, .12, w[0] ? 1.3 : .22, 'stone', h[4]); }); }); });
/* 우물 · 낮은 담 · 계단 단상 */
cyl(0, F - .2, 8, 1.7, 1, 'stone'); cyl(0, F + .8, 8, 1.35, .06, 'dark'); [-1.5, 1.5].forEach(function (x) { cyl(x, F + .8, 8, .11, 2, 'wood'); }); box(0, F + 2.7, 8, 3.8, .2, 1.8, 'roof');
for (i2 = 0; i2 < 7; i2++) box(22, F - .5, -38 - i2 * .42, 7, .5 + .28 * (i2 + 1), 7 - i2 * .8 + .4, 'stone');
for (i2 = 0; i2 < 9; i2++) { var wa = i2 / 9 * PI * 1.1 + .22; box(Math.cos(wa) * 66, height(Math.cos(wa) * 66, Math.sin(wa) * 66) - .5, Math.sin(wa) * 66, 9, 1.5, .6, 'stone', -wa + PI / 2); }
/* 부두와 등대 */
var pz; for (pz = 150; pz < 216; pz += 6) { box(30, .9, pz, 5, .35, 6, 'wood'); [-2.2, 2.2].forEach(function (x) { cyl(30 + x, height(30 + x, pz) - 1, pz, .2, 2.4 - height(30 + x, pz), 'bark'); }); }
var LH = [150, 62], ly = height(LH[0], LH[1]) - 1; cyl(LH[0], ly, LH[1], 5.2, 2.2, 'stone'); cyl(LH[0], ly + 2.2, LH[1], 3.1, 9, 'plaster'); cyl(LH[0], ly + 11.2, LH[1], 2.8, 9, 'plaster'); cyl(LH[0], ly + 20.2, LH[1], 3.9, .5, 'stone'); cyl(LH[0], ly + 20.7, LH[1], 1.6, 2.6, 'glow'); cyl(LH[0], ly + 23.3, LH[1], 2.3, .4, 'roof'); ball(LH[0], ly + 23.9, LH[1], 1.3, 'roof');
/* 바위: 해안과 바다 */
for (i2 = 0; i2 < 46; i2++) { var ra = hash(i2, 3) * PI * 2, rr = 150 + hash(i2, 5) * 88, rx = Math.cos(ra) * rr, rz = Math.sin(ra) * rr, rs = .8 + hash(i2, 7) * 2.6; if (Math.abs(rx - 30) < 9 && rz > 130) continue; ball(rx, height(rx, rz) + rs * .25, rz, rs, 'rock'); }
[[250, 190, 9], [262, 200, 6], [-250, 150, 10], [-262, 161, 6], [120, 330, 8], [-60, 372, 7]].forEach(function (r) { var h = height(r[0], r[1]), n; for (n = 0; n * r[2] * .9 < 6 - h; n++) ball(r[0] + n * .6, h + n * r[2] * .9, r[1], r[2] * (1 - n * .07), 'rock'); });
/* 물속의 기둥 길: 잠수함 시험용 */
var SB = [-110, 318]; for (i2 = 0; i2 < 8; i2++) [-8.5, 8.5].forEach(function (x, k) { var X = SB[0] + x, Z = SB[1] - 20 - i2 * 11, y = height(X, Z) - 1, h = i2 === 3 && k || i2 === 6 && !k ? 6 : 15; cyl(X, y, Z, 1.2, h, 'rock'); box(X, y + h, Z, 3.4, .9, 3.4, 'rock'); }); [1, 4].forEach(function (n) { var Z = SB[1] - 20 - n * 11, y = Math.max(height(SB[0] - 8.5, Z), height(SB[0] + 8.5, Z)); box(SB[0], y + 14.9, Z, 22, 1.4, 3, 'rock'); });
/* 나무: 몸통은 기둥, 잎은 공 */
for (i2 = 0; i2 < 620 && trees.length < 230; i2++) { var ta = hash(i2, 11) * PI * 2, tr = 74 + Math.sqrt(hash(i2, 13)) * 118, tx = Math.cos(ta) * tr, tz = Math.sin(ta) * tr, th = height(tx, tz), g = Math.hypot(height(tx + 2, tz) - height(tx - 2, tz), height(tx, tz + 2) - height(tx, tz - 2)) / 4; if (th < 2.6 || th > 44 || g > .55 || Math.abs(Math.hypot(tx, tz) - 88) < 6 || Math.hypot(tx - LH[0], tz - LH[1]) < 14 || Math.abs(tx - 30) < 10 && tz > 60 || trees.some(function (q) { return Math.hypot(q.x - tx, q.z - tz) < 5; })) continue; var tk = .75 + hash(i2, 17) * .75, t = { x: tx, y: th, z: tz, s: tk, a: hash(i2, 19) * 6.28, c: hash(i2, 23) }; trees.push(t); cyl(tx, th - .4, tz, .24 * tk, 3.6 * tk + .4, 'bark', { tree: trees.length - 1 }); ball(tx, th + 4.1 * tk, tz, 2.45 * tk, 'leaf', { tree: trees.length - 1 }); }
function surface(x, z, y) { var h = height(x, z); if (y > h + .12) return Math.abs(x - 30) < 2.6 && z > 146 ? 'wood' : 'stone'; if (h < 2.2) return 'sand'; if (Math.hypot(x, z) < 30 || Math.abs(Math.hypot(x, z) - 88) < 4) return 'dirt'; return h > 40 ? 'rock' : 'grass'; }

/* 마을에서 바다로 나갔다가 돌아오는 길. 모서리는 엔진이 물체에서 밀어낸다 */
var TRIP = { 60: [[0, 16, 62], [10, 14, 26], [20, 20, -6], [34, 26, -44], [70, 34, -60], [118, 34, -18], [178, 32, 44], [176, 30, 104], [118, 22, 168], [40, 16, 206], [-14, 18, 150]], 30: [[-20, 26, 86], [30, 24, 78], [72, 26, 44], [84, 30, -8], [62, 32, -66], [0, 34, -96], [-62, 40, -70], [-82, 34, -6], [-66, 28, 52]] };
function trip(sec) { var c = sec === 60 ? null : [0, 9, -34]; return TRIP[sec].map(function (p, i, A) { var n = A[(i + 2) % A.length]; return { p: p, look: c ? [c[0], c[1], c[2]] : [mix(n[0], 40, .35), mix(n[1], 8, .5), mix(n[2], 10, .35)], fov: 78 }; }); }

var EARTH = { scene: 'island', env: 'outdoor', height: height, water: water, surface: surface, colliders: P, ceiling: 150, bounds: { x: 0, z: 0, r: 440 }, wind: { dir: -.9, speed: 9 }, parts: P, trees: trees, pins: pins, grid: { n: N, cell: CELL, half: HALF, h: G }, waves: WAVES, lighthouse: [LH[0], ly + 22, LH[1]],
  zones: [{ env: 'indoor', box: { x: 0, y: f0 + 3, z: zc, hx: 9.7, hy: 3, hz: 7.7 } }],
  spawn: { WALK: { p: [8.5, null, 16], yaw: .17 }, FLIGHT: { p: [16, 24, 96], yaw: .16 }, RIDE: { p: [Math.cos(1.1) * 88, 0, Math.sin(1.1) * 88], yaw: -1.1 }, ship: { p: [150, 0, 262], yaw: .62 }, submarine: { p: [SB[0], -20, SB[1]], yaw: 0 }, CINEMATIC: { p: [0, 20, 60], yaw: 0 } },
  cinematic: [{ id: 'hall', center: [0, 12, -36], radius: 50, height: 14, from: 12, fov: 75 }, { id: 'lighthouse', center: [LH[0], ly + 15, LH[1]], radius: 62, height: 12, from: 70, fov: 75 }, { id: 'trip', keys: { 15: root_orbit([0, 10, -30], 92, 24, 15, 18), 30: trip(30), 60: trip(60) }, room: 2 }] };
function root_orbit(c, r, h, sec, from) { var path = typeof module !== 'undefined' && module.exports ? require('../path.js') : root.USAN_FPV_PARTS.path; return path.orbit(c, r, h, sec, { from: from, fov: 78 }); }

/* ═ 우주 ═ 정거장과 바위. 땅도 물도 없다 */
var S = []; P = S; cyl(0, -15, 0, 3.6, 30, 'metal'); cyl(0, 15, 0, 2.2, 5, 'panel'); cyl(0, -19, 0, 2.2, 4, 'panel'); ball(0, 21, 0, 2.3, 'metal'); cyl(0, -2.4, 0, 4.4, 4.8, 'panel');
for (i2 = 0; i2 < 4; i2++) { var q4 = i2 * PI / 2; box(Math.cos(q4) * 14, -.9, -Math.sin(q4) * 14, 20, 1.8, 1.8, 'metal', q4); }
for (i2 = 0; i2 < 24; i2++) { var r6 = i2 / 24 * PI * 2; box(Math.cos(r6) * 25, -1.7, -Math.sin(r6) * 25, 3.4, 3.4, 6.75, i2 % 6 ? 'metal' : 'panel', r6); if (i2 % 2) box(Math.cos(r6) * 26.72, -.55, -Math.sin(r6) * 26.72, .1, 1, 3.6, 'glow', r6); }
[-1, 1].forEach(function (k) { box(k * 15, 11, 0, 22, .16, 7, 'dark'); box(k * 15, -11, 0, 22, .16, 7, 'dark'); [11, -11].forEach(function (y) { box(k * 8, y - .1, 0, 9, .35, .35, 'metal'); }); });
for (i2 = 0; i2 < 30; i2++) { var aa = hash(i2, 31) * PI * 2, ar = 48 + hash(i2, 37) * 90, ay = (hash(i2, 41) - .5) * 70; ball(Math.cos(aa) * ar, ay, Math.sin(aa) * ar, 1.2 + hash(i2, 43) * 5, 'rock'); }
function none() { return -1e6; }
var SPACE = { scene: 'orbit', env: 'space', height: none, colliders: S, parts: S, trees: [], pins: [{ id: 'pin-5', n: 5, year: 1200, r: .9, at: [0, 2.5, 31] }], bounds: { x: 0, y: 0, z: 0, r: 150, ball: true }, spawn: { SPACE: { p: [30, 7, 46], yaw: .58 }, WALK: { p: [30, 7, 46], yaw: .58 } }, cinematic: [{ id: 'station', center: [0, 0, 0], radius: 52, height: 15, from: 30, fov: 75, room: 2 }] };

var api = { earth: EARTH, space: SPACE, of: function (mode) { return mode === 'SPACE' ? SPACE : EARTH; }, anchor: { lat: 0, lng: 0, alt: 0, heading: 0 } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.UFPV_WORLD = api;
})(typeof window !== 'undefined' ? window : globalThis);
