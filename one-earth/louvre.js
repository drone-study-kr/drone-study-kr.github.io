/* One Earth 박물관 · 루브르의 유리 피라미드(단위 m, 정면 = +z). 유적 팩(assets/monuments/aaa)과 같은 틀로 짓고, 그 팩의 파일은 고치지 않는다
   · 피라미드  밑변 35.42 · 높이 21.64. 한 면을 18칸으로 나눈 마름모 격자라 문 자리를 빼면 마름모 603 · 삼각형 70 이 된다
   · 모식 재현  둘레의 작은 피라미드와 삼각 연못, 뒤의 궁전은 전시대에 맞게 당기고 줄였다. 궁전은 어느 한 채가 아니라 안뜰을 두른 건물의 생김새를 간추린 것이다
   · 이름이 cut 으로 시작하는 재질은 그늘 격자(volume)에서 빠진다. 유리와 살이 안쪽을 깜깜하게 막지 않는다. 유리(two)는 가까운 모습에서만 비친다(models.js 의 AA_GLASS) */
(function (root) {
'use strict';
var AAA = root.USAN_AAA, B = 17.71, H = 21.64, N = 18, CZ = 9;
AAA.add('louvre', {
  res: 150,
  mats: {
    ground: { tex: 'paving', tile: 9, dirt: .5, streak: 0, color: [.66, .65, .63] }, stone: { tex: 'lutetian', tile: 6.5, streak: .45, stain: [.55, .5, .44], v: .12 }, curb: { tex: 'granite', tile: 5, streak: .1, color: [.55, .56, .6] },
    roof: { tex: 'lead', tile: 5, streak: .25, env: 1.2, metal: .1, color: [.62, .70, .82] }, pane: { tex: 'paint', tile: 4, color: [.075, .095, .13], streak: 0, dirt: 0, v: .05, rough: .25, env: 1.5 },
    cutglass: { tex: 'paint', two: 1, tile: 30, color: [.10, .27, .42], streak: 0, dirt: 0, v: 0, n: 0, ao: 0, rough: .12, env: 2.3 }, cutsteel: { tex: 'metal', tile: 3, metal: .55, color: [.84, .88, .93], streak: 0, dirt: 0, v: .04, ao: 0, env: 1.5 },
    hall: { tex: 'slab', tile: 8, streak: 0, dirt: .2, color: [.50, .49, .47] }
  },
  build: function (g) {
    var i, j, k, s;
    g.plate(39, 32, function () { return 0; }, { n: 40, low: -2.4 });

    /* ═══ 유리 피라미드 하나 ═══ b 밑변의 반, h 높이, n 한 면의 칸, w 살의 굵기, door 앞면에 문 */
    function pyramid(x, z, b, h, n, w, door) {
      g.push().tr(x, 0, z); var up = .12;
      for (var f = 0; f < 4; f++) {
        g.push().ry(f * Math.PI / 2); var front = door && f === 0, L = Math.hypot(h, b), nx = [0, b / L, h / L];
        var P = function (i, j, o) { var u = i / n, v = j / n; return [-b + 2 * b * u + b * v, up + h * v + nx[1] * (o || 0), b - b * v + nx[2] * (o || 0)]; };
        var open = function (q) { if (!front) return false; var cx = 0, cy = 0; q.forEach(function (p) { cx += p[0] / q.length; cy += p[1] / q.length; }); return Math.abs(cx) < 3.1 && cy < 3.7; };
        g.mat('cutglass').col(1);
        if (g.lod === 2) g.face([P(0, 0), P(n, 0), P(0, n)]);
        else { for (j = 0; j < n; j++) for (i = 0; i + j < n; i++) { var q = i ? [P(i, j), P(i, j + 1), P(i - 1, j + 2), P(i - 1, j + 1)] : null; if (q && i + j + 1 <= n && !open(q)) { g.jit(.13); g.face(q); } if (!j) { q = [P(i, 0), P(i + 1, 0), P(i, 1)]; if (!open(q)) { g.jit(.13); g.face(q); } } } g.still(); }
        /* 살: 두 빗변과 나란한 줄. 먼 모습은 줄을 성기고 굵게 */
        g.mat('cutsteel').col(1); var st = g.q(1, 1, 3), W = w * g.q(1, 1.25, 2.6);
        var rod = function (a, c) { if (!front) { g.bar(a, c, W, W); return; } /* 문 자리를 지나는 살은 문틀 위에서 멈춘다 */ var t0 = 0; for (var e = 0; e <= 40; e++) { var t = e / 40, px = a[0] + (c[0] - a[0]) * t, py = a[1] + (c[1] - a[1]) * t; if (Math.abs(px) < 3.2 && py < 4) t0 = t; } if (Math.abs(a[0]) >= 3.2 && t0) t0 = 0; if (t0 < .97) g.bar([a[0] + (c[0] - a[0]) * t0, a[1] + (c[1] - a[1]) * t0, a[2] + (c[2] - a[2]) * t0], c, W, W); };
        for (i = st; i < n; i += st) { rod(P(i, 0, .05), P(i, n - i, .05)); rod(P(i, 0, .05), P(0, i, .05)); }
        g.bar(P(0, 0, .02), P(0, n, .02), W * 1.5, W * 1.5); g.bar(P(0, 0, .02), P(n, 0, .02), W * 1.5, W * 1.5); g.pop();
      }
      g.pop();
    }
    pyramid(0, CZ, B, H, N, .17, true);
    /* 문: 유리면에서 앞으로 나온 네모 틀 */
    g.push().tr(0, 0, CZ + B); g.mat('cutsteel').col(1); var dz = .9, dh = 4.1, dw = 3.3;
    [-dw, -dw / 3, dw / 3, dw].forEach(function (x) { g.cb(x, 0, dz, .2, dh, .2); }); g.box(-dw - .15, dh - .1, -2.9, dw + .15, dh + .18, dz + .25, .04); if (g.lod < 2) { g.box(-dw, 2.7, dz - .08, dw, 2.84, dz + .08); [-dw, dw].forEach(function (x) { g.bar([x, dh, dz], [x, dh, -2.8], .16, .16); g.bar([x, .1, dz], [x, .1, 0], .12, .12); }); }
    g.mat('cutglass'); [-1, 1].forEach(function (s) { g.face([[s * dw, .1, dz], [s * dw, .1, .1], [s * dw, dh, -3.2], [s * dw, dh, dz]]); }); g.quad([-dw, 2.84, dz], [dw, 2.84, dz], [dw, dh, dz], [-dw, dh, dz]); g.pop();
    /* 안쪽: 밝은 바닥과 아래층으로 내려가는 세모난 구멍, 난간, 나선 계단의 기둥 */
    g.push().tr(0, 0, CZ); g.mat('hall').col(1.05); g.box(-B + .7, .0, -B + .7, B - .7, .1, B - .7, 0, 'y');
    if (g.lod < 2) { g.mat('pane').col(1); g.face([[-11, .13, 4], [11, .13, 4], [0, .13, -9.5]].reverse().slice().reverse()); g.mat('cutsteel'); [[[-11, 4], [11, 4]], [[11, 4], [0, -9.5]], [[0, -9.5], [-11, 4]]].forEach(function (e) { [.55, 1.15].forEach(function (y) { g.bar([e[0][0], y, e[0][1]], [e[1][0], y, e[1][1]], .1, .1); }); });
      g.mat('hall').col(1.15); var tn = g.q(44, 22, 10); for (i = 0; i < tn; i++) { var a = i / tn * Math.PI * 2.3, c = (i + 1) / tn * Math.PI * 2.3, y0 = .2 + i / tn * 1.5, y1 = .2 + (i + 1) / tn * 1.5; g.quad([Math.sin(a) * 1.5, y0, Math.cos(a) * 1.5], [Math.sin(a) * 3, y0, Math.cos(a) * 3], [Math.sin(c) * 3, y1, Math.cos(c) * 3], [Math.sin(c) * 1.5, y1, Math.cos(c) * 1.5]); g.quad([Math.sin(a) * 3, y0 - .15, Math.cos(a) * 3], [Math.sin(c) * 3, y1 - .15, Math.cos(c) * 3], [Math.sin(c) * 3, y1 + .75, Math.cos(c) * 3], [Math.sin(a) * 3, y0 + .75, Math.cos(a) * 3]); } g.mat('cutsteel').col(1); g.lathe([[1.1, .1], [1.1, 2.3], [0, 2.3]], g.q(24, 14, 8)); }
    g.pop();
    /* 작은 피라미드 셋 */
    [[-28.5, CZ], [28.5, CZ], [0, CZ - 24]].forEach(function (p) { pyramid(p[0], p[1], 3.3, 4.2, g.q(5, 5, 3), .13, false); });

    /* 삼각 연못: 검은 화강암 테두리와 물 */
    function pool(x, z, sx, sz) { var A = 11.5, t = .75, y = .55; g.push().tr(x, 0, z).sc(sx, 1, sz); var o = [[0, 0], [A, 0], [0, A]], q = [[t, t], [A - t * 2.42, t], [t, A - t * 2.42]]; g.mat('curb').col(1); for (var i = 0; i < 3; i++) { var a = o[i], b = o[(i + 1) % 3], c = q[i], d = q[(i + 1) % 3]; g.quad([b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], y, a[1]], [b[0], y, b[1]]); g.quad([b[0], y, b[1]], [a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]]); } g.mat('water').col(.9, 1.1, 1.2); g.face([[q[0][0], y - .1, q[0][1]], [q[2][0], y - .1, q[2][1]], [q[1][0], y - .1, q[1][1]]]); g.pop(); }
    [-1, 1].forEach(function (s) { pool(s * 21.5, CZ + B + .6, s, -1); pool(s * 21.5, CZ - B - .6, s, 1); });

    /* ═══ 뒤의 궁전 ═══ 아치가 난 아래층, 박공을 얹은 창의 위층, 다락, 푸른 잿빛 지붕 */
    var BW = 5.5, Z0 = -19.5, Y1 = 6.6, Y2 = 12.6, Y3 = 16.2, DP = 8.5;
    function glassIn(x0, y0, x1, y1, z) { g.mat('pane').col(1); g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); if (g.hi) { g.mat('stone').col(1.05); g.box((x0 + x1) / 2 - .06, y0, z, (x0 + x1) / 2 + .06, y1, z + .08, 0, 'z'); for (var e = 1; e < 3; e++) g.box(x0, y0 + (y1 - y0) * e / 3 - .05, z, x1, y0 + (y1 - y0) * e / 3 + .05, z + .08, 0, 'z'); } g.mat('stone').col(1); }
    function holeWall(w, y0, y1, a, b0, b1, t) { g.quad([-w, y0, 0], [-a, y0, 0], [-a, y1, 0], [-w, y1, 0]); g.quad([a, y0, 0], [w, y0, 0], [w, y1, 0], [a, y1, 0]); if (b0 > y0) g.quad([-a, y0, 0], [a, y0, 0], [a, b0, 0], [-a, b0, 0]); g.quad([-a, b1, 0], [a, b1, 0], [a, y1, 0], [-a, y1, 0]); g.quad([-a, b0, 0], [-a, b0, -t], [-a, b1, -t], [-a, b1, 0]); g.quad([a, b0, -t], [a, b0, 0], [a, b1, 0], [a, b1, -t]); g.quad([-a, b1, -t], [a, b1, -t], [a, b1, 0], [-a, b1, 0]); g.quad([-a, b0, 0], [a, b0, 0], [a, b0, -t], [-a, b0, -t]); glassIn(-a, b0, a, b1, -t); }
    function band(x0, x1, y, h, d) { g.mat('stone').col(1.06); if (g.lod === 2) g.box(x0, y, -.1, x1, y + h, d, 0, 'z'); else { g.box(x0, y, -.1, x1, y + h * .45, d * .55, .03, 'z'); g.box(x0, y + h * .45, -.1, x1, y + h, d, .05, 'z'); } g.col(1); }
    function bay(x, z, alt) {
      var w = BW / 2; g.push().tr(x, 0, z); g.mat('stone'); g.jit(.04); g.uo = g.vo = 0;
      g.archWall({ w: BW, h: Y1, y0: 0, a: 2.9, sp: 3.5, t: .9, sill: .5, n: 10, back: false }); if (g.lod < 2) g.archMould(1.45, 3.5, 'round', [[0, 0], [0, .12], [.3, .16], [.34, 0]], { n: 10 }); glassIn(-1.45, .5, 1.45, 5.0, -.85);
      holeWall(w, Y1, Y2, 1.05, Y1 + 1.1, Y2 - 1.5, .7); holeWall(w, Y2, Y3, .85, Y2 + .9, Y3 - .7, .6);
      if (g.lod < 2) { g.mat('stone').col(1.06); g.box(-1.4, Y2 - 1.45, 0, 1.4, Y2 - 1.2, .4, .04, 'z'); if (alt) g.extrude([[-1.5, Y2 - 1.2], [1.5, Y2 - 1.2], [0, Y2 - .5]], 0, .4, .04); else g.extrude([[-1.5, Y2 - 1.2], [1.5, Y2 - 1.2], [.9, Y2 - .72], [0, Y2 - .55], [-.9, Y2 - .72]], 0, .4, .04); g.box(-1.3, Y1 + .9, 0, 1.3, Y1 + 1.1, .28, .03, 'z'); g.box(-1.1, Y2 + .72, 0, 1.1, Y2 + .9, .2, .03, 'z'); g.col(1); }
      g.still(); g.pop();
    }
    function pilaster(x, z) { g.push().tr(x, 0, z); g.mat('stone').col(1.05); if (g.lod < 2) { g.cb(0, 0, .12, .95, 1, .5, .05, 'z'); g.cb(0, 1, .08, .7, Y1 - 1.8, .36, .05, 'z'); g.cb(0, Y1 - .8, .12, .9, .35, .5, .04, 'z'); g.cb(0, Y1 + .55, .08, .66, Y2 - Y1 - 1.6, .34, .05, 'z'); g.cb(0, Y2 - 1.05, .14, .9, .55, .5, .05, 'z'); g.cb(0, Y2 + .5, .05, .5, Y3 - Y2 - 1, .24, .04, 'z'); } else g.cb(0, 0, .08, .7, Y3, .3, 0, 'z'); g.col(1); g.pop(); }
    function wing(x0, n, z, d) {
      var x1 = x0 + n * BW; for (var i = 0; i < n; i++) { bay(x0 + (i + .5) * BW, z, i % 2); pilaster(x0 + i * BW, z); } pilaster(x1, z); g.push().tr(0, 0, z); band(x0 - .4, x1 + .4, Y1 - .35, .75, .55); band(x0 - .4, x1 + .4, Y2 - .5, .75, .6); band(x0 - .5, x1 + .5, Y3 - .5, .95, .95);
      /* 난간 */ if (g.lod < 2) { g.mat('stone').col(1.05); g.box(x0 - .2, Y3 + 1.25, .1, x1 + .2, Y3 + 1.5, .55, .03); for (i = 0; i < n * g.q(8, 4, 1); i++) g.cb(x0 + (i + .5) * BW / g.q(8, 4, 1), Y3 + .45, .32, .26, .8, .26); g.col(1); }
      g.pop(); g.mat('stone'); g.quad([x1, 0, z], [x1, 0, z - d], [x1, Y3, z - d], [x1, Y3, z]); g.quad([x0, 0, z - d], [x0, 0, z], [x0, Y3, z], [x0, Y3, z - d]); g.quad([x1, 0, z - d], [x0, 0, z - d], [x0, Y3, z - d], [x1, Y3, z - d]);
    }
    /* 꺾인 지붕: 가파른 아래 면과 완만한 윗면 */
    function mansard(x0, x1, z0, z1, y, h, in1) { g.mat('roof').col(1); var a = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], b = [[x0 + in1, y + h, z1 - in1], [x1 - in1, y + h, z1 - in1], [x1 - in1, y + h, z0 + in1], [x0 + in1, y + h, z0 + in1]]; for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; g.quad(a[i], a[j], b[j], b[i]); } g.face(b); g.mat('stone').col(1.05); if (g.lod < 2) g.box(x0 + in1 - .1, y + h - .05, z1 - in1 - .25, x1 - in1 + .1, y + h + .25, z1 - in1 + .15, .04); g.col(1); }
    function dormer(x, y, z) { if (g.lod === 2) return; g.push().tr(x, y, z); g.mat('stone').col(1.05); g.box(-.95, 0, -1.6, .95, 2.3, 0, .05, 'y'); g.extrude([[-1.15, 2.3], [1.15, 2.3], [0, 3.1]], -1.6, .15, .04); g.col(1); glassIn(-.55, .35, .55, 1.95, .02); g.pop(); }
    var half = 6.5 * BW, side = 5; wing(-half, side, Z0, DP); wing(half - side * BW, side, Z0, DP); wing(-1.5 * BW, 3, Z0 + 1.8, DP + 1.8);
    [[-half, -1.5 * BW], [1.5 * BW, half]].forEach(function (x) { mansard(x[0], x[1], Z0 - DP, Z0 - .3, Y3 + .4, 4.6, 1.7); for (i = 0; i < side; i++) dormer(x[0] + (i + .5) * BW, Y3 + .5, Z0 - .6); });
    /* 가운데 채: 한 층을 더 올리고 네모난 돔을 얹는다 */
    var cw = 1.5 * BW, cz = Z0 + 1.8, Y4 = 20.4; g.push().tr(0, 0, cz); g.mat('stone'); g.box(-cw, Y3 + .4, -DP - 1.8, cw, Y4, -.15, 0, 'yY'); [-1, 0, 1].forEach(function (q) { g.push().tr(q * BW, 0, -.13); glassIn(-.95, Y3 + 1.5, .95, Y4 - .7, .04); if (g.lod < 2) { g.mat('stone').col(1.05); [-1, 1].forEach(function (e) { g.cb(e * 1.5, Y3 + .5, .1, .5, Y4 - Y3 - .9, .35, .04, 'z'); }); g.col(1); } g.pop(); }); band(-cw - .4, cw + .4, Y4 - .4, .9, .7);
    if (g.lod < 2) { g.mat('stone').col(1.07); g.extrude([[-4.4, Y4 + .5], [4.4, Y4 + .5], [0, Y4 + 2.6]], -.9, .5, .06); g.col(1); } g.pop();
    g.mat('roof').col(1); var D0 = cz - .4, D1 = cz - DP - 1.4, zc = (D0 + D1) / 2, hz = (D0 - D1) / 2, hx = cw - .2, rn = g.q(9, 6, 3); for (k = 0; k < rn; k++) { var prof = function (t) { return [1 - .42 * t * t - .10 * t, Y4 + .5 + 7.2 * Math.sin(t * 1.35)]; }, u = prof(k / rn), v = prof((k + 1) / rn), R = function (q, x, z) { return [x * hx * q[0], q[1], zc + z * hz * q[0]]; }; g.quad(R(u, -1, 1), R(u, 1, 1), R(v, 1, 1), R(v, -1, 1)); g.quad(R(u, 1, 1), R(u, 1, -1), R(v, 1, -1), R(v, 1, 1)); g.quad(R(u, 1, -1), R(u, -1, -1), R(v, -1, -1), R(v, 1, -1)); g.quad(R(u, -1, -1), R(u, -1, 1), R(v, -1, 1), R(v, -1, -1)); if (k === rn - 1) { g.face([R(v, -1, 1), R(v, 1, 1), R(v, 1, -1), R(v, -1, -1)]); g.mat('stone').col(1.05); g.box(-hx * v[0] - .2, v[1] - .05, zc - hz * v[0] - .2, hx * v[0] + .2, v[1] + .4, zc + hz * v[0] + .2, .05); } }
    g.col(1);
  }
});
})(typeof window !== 'undefined' ? window : globalThis);
