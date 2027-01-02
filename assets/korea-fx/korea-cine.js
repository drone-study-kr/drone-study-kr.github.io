/* 한국사 지도 · 입체 유적과 명장면 v1.0 (2026-12-31)
   · 유물 모형은 assets/relics/relic-viewer.js(이미 있는 20종)를 그대로 쓰고, 경복궁·수원 화성·독립문만 여기서 짓는다
   · 배는 3D 명작관 12대 해전의 판옥선·거북선(용머리)·안택선·관선 모형을 옮긴 ships.bin 을 쓴다
   · 그림은 지금 지구본의 카메라로 투영한 자리에 선다. 필요한 장면에 들어가기 전에는 아무것도 내려받지 않는다
   · 명장면: 광개토대왕릉비 줌인 · 살수대첩 물살 · 한산도 학익진 · 경복궁과 수원 화성 · 독립문과 밤 불빛 */
(function () {
'use strict';
var D = document, root = D.documentElement, PL = window.HIST_PLACES; if (!PL) return;
var BASE = new URL('.', D.currentScript.src).href, BOX = window.HIST_BOX = window.HIST_BOX || { units: [], mons: [] };
var PI = Math.PI, TAU = PI * 2;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mix(a, b, t) { return a + (b - a) * t; }
function ss(a, b, v) { v = clamp((v - a) / ((b - a) || 1), 0, 1); return v * v * (3 - 2 * v); }
function back(t) { t = clamp(t, 0, 1); var s = 1.35; t -= 1; return t * t * ((s + 1) * t + s) + 1; }
function hash(i, k) { var s = Math.sin(i * 127.1 + (k || 0) * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); }
function has(c) { return root.classList.contains(c); }
function globe() { return window.EXPLORATION_GLOBE; }

/* ═ 모형 짓기 ═  1 = 약 10m. 바닥 y=0, 앞 +z */
function lin(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.pow(v / 255, 2.2); }); }
var COL = {}; function C(h) { return COL[h] || (COL[h] = lin(h)); }
function vary(h, k) { var c = C(h); return [c[0] * k, c[1] * k, c[2] * k]; }
function Kit() { this.p = []; this.n = []; this.c = []; this.o = [0, 0, 0]; }
Kit.prototype = {
  tri: function (a, b, c, col) { var o = this.o, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z); if (l < 1e-9) return; col = typeof col === 'string' ? C(col) : col; [a, b, c].forEach(function (q) { this.p.push(q[0] + o[0], q[1] + o[1], q[2] + o[2]); this.n.push(x / l, y / l, z / l); this.c.push(col[0], col[1], col[2]); }, this); },
  quad: function (a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); },
  box: function (w, h, d, x, y, z, col, top) { var a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h; this.quad([a, y, f], [b, y, f], [b, g, f], [a, g, f], col); this.quad([b, y, e], [a, y, e], [a, g, e], [b, g, e], col); this.quad([b, y, f], [b, y, e], [b, g, e], [b, g, f], col); this.quad([a, y, e], [a, y, f], [a, g, f], [a, g, e], col); this.quad([a, g, f], [b, g, f], [b, g, e], [a, g, e], top || col); },
  cyl: function (r0, r1, h, x, y, z, col, seg) { seg = seg || 10; for (var i = 0; i < seg; i++) { var a = i / seg * TAU, b = (i + 1) / seg * TAU, A = [Math.sin(a), Math.cos(a)], B = [Math.sin(b), Math.cos(b)]; this.quad([x + A[0] * r0, y, z + A[1] * r0], [x + B[0] * r0, y, z + B[1] * r0], [x + B[0] * r1, y + h, z + B[1] * r1], [x + A[0] * r1, y + h, z + A[1] * r1], col); this.tri([x, y + h, z], [x + A[0] * r1, y + h, z + A[1] * r1], [x + B[0] * r1, y + h, z + B[1] * r1], col); } },
  /* 기와지붕. W×D 는 처마 끝 크기, gable 은 팔작지붕의 합각이 서는 자리(0이면 우진각), cut 은 아래층 지붕처럼 위가 잘린 높이 비율 */
  roof: function (W, Dp, h, x, y, z, o) {
    if (Dp > W) { /* 세로로 긴 집은 가로로 지어 돌려 놓는다 */ var k = new Kit(), oo = {}, key; for (key in o || {}) oo[key] = o[key]; oo.nx = (o || {}).nz; oo.nz = (o || {}).nx; k.roof(Dp, W, h, 0, y, 0, oo); for (var q = 0; q < k.p.length; q += 3) { this.p.push(x + k.p[q + 2], k.p[q + 1], z - k.p[q]); this.n.push(k.n[q + 2], k.n[q + 1], -k.n[q]); this.c.push(k.c[q], k.c[q + 1], k.c[q + 2]); } return; }
    o = o || {}; var hw = W / 2, hd = Dp / 2, gb = o.gable || 0, cut = o.cut || 1, lift = o.lift == null ? h * .24 : o.lift, nx = o.nx || 44, nz = o.nz || 20, X = [], Z = [], i, j, S = this;
    for (i = 0; i <= nx; i++) X.push(-hw + W * i / nx); for (j = 0; j <= nz; j++) Z.push(-hd + Dp * j / nz);
    function H(px, pz) { var tz = (hd - Math.abs(pz)) / hd, tx = (hw - Math.abs(px)) / hd; if (gb && Math.abs(px) < hw - gb * hd) tx = 1; var t = Math.min(tx, tz, cut); t = clamp(t, 0, 1); var e = Math.pow(Math.abs(px) / hw, 5) * Math.pow(Math.abs(pz) / hd, 5); return y + h * (.62 * t + .38 * t * t) + lift * e + lift * .28 * Math.pow(Math.abs(px) / hw, 4) * (1 - t); }
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) {
      var x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, side = (hw - Math.abs(mx)) < (hd - Math.abs(mz)) && !(gb && Math.abs(mx) < hw - gb * hd), k = (side ? j : i) % 2 ? 1.12 : .74;
      S.quad([x + x0, H(x0, z1), z + z1], [x + x1, H(x1, z1), z + z1], [x + x1, H(x1, z0), z + z0], [x + x0, H(x0, z0), z + z0], vary('#5a6470', k));
      if (i === 0 || i === nx - 1 || j === 0 || j === nz - 1 || o.under !== false) S.quad([x + x0, H(x0, z0) - h * .07, z + z0], [x + x1, H(x1, z0) - h * .07, z + z0], [x + x1, H(x1, z1) - h * .07, z + z1], [x + x0, H(x0, z1) - h * .07, z + z1], i % 2 ? '#2f7d63' : '#a8442f');
    }
    /* 처마 끝 */ for (i = 0; i < nx; i++) [-1, 1].forEach(function (s) { var a = X[i], b = X[i + 1], A = H(a, s * hd), B = H(b, s * hd), q = [[x + a, A - h * .07, z + s * hd], [x + b, B - h * .07, z + s * hd], [x + b, B, z + s * hd], [x + a, A, z + s * hd]]; if (s > 0) S.quad(q[0], q[1], q[2], q[3], i % 2 ? '#c9a45a' : '#3a424c'); else S.quad(q[1], q[0], q[3], q[2], '#3a424c'); });
    for (j = 0; j < nz; j++) [-1, 1].forEach(function (s) { var a = Z[j], b = Z[j + 1], A = H(s * hw, a), B = H(s * hw, b), q = [[x + s * hw, A - h * .07, z + a], [x + s * hw, B - h * .07, z + b], [x + s * hw, B, z + b], [x + s * hw, A, z + a]]; if (s < 0) S.quad(q[0], q[1], q[2], q[3], '#3a424c'); else S.quad(q[1], q[0], q[3], q[2], '#3a424c'); });
    /* 흰 회로 바른 용마루와 내림마루 */ var rc = o.ridge || '#e8e2d2', rw = h * .09;
    if (cut >= 1) { var rl = gb ? W - 2 * gb * hd : W - 2 * hd; S.box(Math.max(rl, W * .12), h * .17, rw, x, H(0, 0) - h * .03, z, rc); [-1, 1].forEach(function (s) { S.box(rw * 1.3, h * .3, rw * 1.5, x + s * Math.max(rl, W * .12) / 2, H(0, 0) - h * .03, z, rc); }); }
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { var n = 9, t0 = gb && cut >= 1 ? gb : cut; for (var q = 0; q < n; q++) { var a = q / n * t0, b = (q + 1) / n * t0, P = [sx * (hw - a * hd), sz * (hd - a * hd)], R = [sx * (hw - b * hd), sz * (hd - b * hd)], u = [P[0] - R[0], P[1] - R[1]], l = Math.hypot(u[0], u[1]) || 1, nn = [-u[1] / l * rw * .5, u[0] / l * rw * .5], ha = H(P[0], P[1]) + h * .08, hb = H(R[0], R[1]) + h * .08, v1 = [x + P[0] + nn[0], ha, z + P[1] + nn[1]], v2 = [x + P[0] - nn[0], ha, z + P[1] - nn[1]], v3 = [x + R[0] - nn[0], hb, z + R[1] - nn[1]], v4 = [x + R[0] + nn[0], hb, z + R[1] + nn[1]]; S.quad(v1, v2, v3, v4, rc); S.quad(v4, v3, v2, v1, rc); var d = h * .1, dn = function (w) { return [w[0], w[1] - d, w[2]]; }; S.quad(dn(v1), v1, v4, dn(v4), rc); S.quad(dn(v4), v4, v1, dn(v1), rc); S.quad(dn(v2), v2, v3, dn(v3), rc); S.quad(dn(v3), v3, v2, dn(v2), rc); } }); });
    /* 합각 */ if (gb && cut >= 1) [-1, 1].forEach(function (s) { var gx = s * (hw - gb * hd), yb = H(gx + s * .001, 0), a = [x + gx + s * .012, yb, z + hd * (1 - gb)], b = [x + gx + s * .012, yb, z - hd * (1 - gb)], c = [x + gx + s * .012, H(0, 0), z]; S.tri(a, b, c, '#9c4a35'); S.tri(b, a, c, '#9c4a35'); });
  },
  /* 기둥과 창호, 단청 띠가 있는 한 층 */
  hall: function (W, Dp, h, x, y, z, bx, bz) {
    this.box(W * .955, h, Dp * .94, x, y, z, '#5f7f68'); var i, S = this; function pillar(px, pz) { S.cyl(h * .055, h * .052, h * .84, px, y, pz, '#a5402e', 7); }
    for (i = 0; i <= bx; i++) [-1, 1].forEach(function (s) { pillar(x - W / 2 + W * i / bx, z + s * Dp / 2); }); for (i = 1; i < bz; i++) [-1, 1].forEach(function (s) { pillar(x + s * W / 2, z - Dp / 2 + Dp * i / bz); });
    for (i = 0; i < bx; i++) { var cx = x - W / 2 + W * (i + .5) / bx, w = W / bx * .8; [-1, 1].forEach(function (s) { S.box(w, h * .6, .012, cx, y + h * .03, z + s * Dp * .478, '#8c3f2e'); for (var q = 0; q < 4; q++) S.box(w * .2, h * .44, .02, cx - w * .375 + w * .25 * q, y + h * .15, z + s * Dp * .478, '#d9c79a'); }); }
    this.box(W * 1.02, h * .1, Dp * 1.02, x, y + h * .74, z, '#2f7d63'); this.box(W * 1.05, h * .06, Dp * 1.05, x, y + h * .84, z, '#c5563c'); for (i = 0; i < bx * 3; i++) [-1, 1].forEach(function (s) { S.box(W / bx * .17, h * .12, .05, x - W / 2 + W * (i + .5) / (bx * 3), y + h * .88, z + s * Dp * .53, i % 2 ? '#3f8f74' : '#d19a3f'); }); this.box(W * 1.02, h * .12, Dp * 1.02, x, y + h * .9, z, '#38685a');
  }
};
/* 한 단씩 돌을 쌓는다. open(y) 는 그 높이에서 비워 둘 문의 반폭(없으면 0) */
function course(k, w, h, d, x, y, z, nx, ny, a, open, gap) { var cw = w / nx, ch = h / ny; for (var j = 0; j < ny; j++) { var o = open ? open((j + .5) * ch) : 0, S = o > 0 ? [[-w / 2, -o], [o, w / 2]] : [[-w / 2, w / 2]]; S.forEach(function (s, m) { if (s[1] - s[0] < .02) return; for (var i = 0; i <= nx; i++) { var c = -w / 2 + cw * (i + (j % 2 ? 0 : .5)), l = Math.max(s[0], c - cw / 2), r = Math.min(s[1], c + cw / 2); if (r - l < cw * .08) continue; k.box(r - l - gap, ch - gap, d, x + (l + r) / 2, y + ch * j, z, vary(a, .84 + .3 * hash(i * 13 + j * 7 + m, 9))); } }); } }
function stones(k, w, h, d, x, y, z, nx, ny, a, open) { if (!open) k.box(w * .985, h, d * .93, x, y, z, vary(a, .55)); course(k, w, h, d, x, y, z, nx, ny, a, open, .014); }
var MAKE = {
  /* 경복궁 근정전: 두 단 월대, 중층 팔작지붕, 둘레 행각과 근정문 */
  palace: function () {
    var a = new Kit(), b = new Kit(), c = new Kit(), i;
    a.box(9.4, .12, 8.4, 0, 0, 0, '#b9ad94', '#cfc3a6'); for (i = 0; i < 7; i++) a.box(.34, .02, 3.1, -1.02 + i * .34, .12, 2.6, i === 3 ? '#e4dac2' : vary('#cabfa5', .92 + .1 * (i % 2)));
    a.box(4.9, .26, 3.9, 0, .12, -.7, '#c9c1ae', '#ddd5c1'); a.box(4.2, .26, 3.2, 0, .38, -.7, '#cfc7b4', '#e2dac7');
    [[4.9, 3.9, .38], [4.2, 3.2, .64]].forEach(function (q) { for (i = 0; i <= 16; i++) [-1, 1].forEach(function (s) { a.box(.06, .15, .06, -q[0] / 2 + q[0] * i / 16, q[2], -.7 + s * q[1] / 2, '#eee7d6'); }); [-1, 1].forEach(function (s) { a.box(q[0], .035, .05, 0, q[2] + .13, -.7 + s * q[1] / 2, '#f3ecdb'); a.box(.05, .035, q[1], s * q[0] / 2, q[2] + .13, -.7, '#f3ecdb'); for (i = 1; i < 12; i++) a.box(.06, .15, .06, s * q[0] / 2, q[2], -.7 - q[1] / 2 + q[1] * i / 12, '#eee7d6'); }); });
    for (i = 0; i < 6; i++) a.box(.9, .09 * (6 - i), .13, 0, .12, 1.02 + i * .13, '#ddd5c1');
    b.hall(3.1, 2.15, .92, 0, .64, -.7, 5, 5); b.roof(4.15, 3.2, .92, 0, 1.6, -.7, { cut: .5 }); b.hall(2.5, 1.55, .46, 0, 2.02, -.7, 5, 3);
    c.roof(3.55, 2.6, 1.12, 0, 2.5, -.7, { gable: .46 });
    /* 행각 */ function gallery(w, d, x, z) { b.box(w * .97, .4, d * .7, x, .12, z, '#8f5140'); c.roof(w, d, .34, x, .52, z, { nx: Math.max(8, Math.round(w * 5)), nz: Math.max(8, Math.round(d * 5)), gable: .8, lift: .02 }); }
    gallery(9.4, .8, 0, -3.8); gallery(3.5, .8, -2.95, 3.8); gallery(3.5, .8, 2.95, 3.8);
    [-1, 1].forEach(function (s) { b.box(.56, .4, 6.8, s * 4.3, .12, 0, '#8f5140'); c.roof(.8, 6.9, .34, s * 4.3, .52, 0, { nx: 8, nz: 34, gable: .8, lift: .02 }); });
    b.hall(1.9, .9, .62, 0, .12, 3.8, 3, 2); b.roof(2.6, 1.5, .44, 0, .76, 3.8, { cut: .55 }); b.hall(1.5, .6, .24, 0, .98, 3.8, 3, 2); c.roof(2.2, 1.24, .6, 0, 1.22, 3.8, { gable: .5, nx: 30, nz: 14 });
    return { parts: [a, b, c], w: 9.6, h: 3.8, pitch: .46, yaw: -.42 };
  },
  /* 수원 화성 장안문: 옹성을 두른 중층 문루, 성벽과 여장, 공심돈 */
  fortress: function () {
    var a = new Kit(), b = new Kit(), c = new Kit(), i;
    var arch = function (y) { return y < .62 ? .42 : y < 1.04 ? Math.sqrt(.42 * .42 - (y - .62) * (y - .62)) : 0; };
    a.box(9.6, .08, 4.6, 0, 0, .4, '#6f7f4f', '#7d8c58'); stones(a, 3.5, 1.45, 1.5, 0, .08, 0, 12, 7, '#b8ab93', arch); a.box(.86, 1.06, 1.3, 0, .08, 0, '#17130f'); for (i = 0; i < 10; i++) { var t0 = i / 10 * PI, t1 = (i + 1) / 10 * PI, z = .79; a.quad([0, .7, z], [Math.cos(t0) * .42, .7 + Math.sin(t0) * .42, z], [Math.cos(t1) * .42, .7 + Math.sin(t1) * .42, z], [0, .7, z], '#17130f'); a.quad([Math.cos(t0) * .42, .7 + Math.sin(t0) * .42, z + .01], [Math.cos(t0) * .56, .7 + Math.sin(t0) * .56, z + .01], [Math.cos(t1) * .56, .7 + Math.sin(t1) * .56, z + .01], [Math.cos(t1) * .42, .7 + Math.sin(t1) * .42, z + .01], vary('#d8ccb2', i % 2 ? 1 : .86)); }
    /* 성벽 */ [-1, 1].forEach(function (s) { stones(a, 2.7, 1.05, .8, s * 3.1, .08, -.1, 9, 5, '#a99d86'); for (i = 0; i < 6; i++) a.box(.36, .28, .16, s * (1.95 + i * .46), 1.13, .22, '#8d8478', '#cdc5b4'); });
    for (i = 0; i < 9; i++) a.box(.3, .24, .12, -1.6 + i * .4, 1.53, .68, '#8d8478', '#cdc5b4');
    /* 옹성: 벽돌로 쌓은 반달 모양 */ var n = 18, R = 1.75; for (i = 0; i < n; i++) { var A = -PI / 2 + i / n * PI, B = -PI / 2 + (i + 1) / n * PI, m = (A + B) / 2; if (Math.abs(m) < .17) continue; for (var j = 0; j < 6; j++) { var y0 = .08 + j * .15, y1 = y0 + .145, col = vary('#8a7a6c', .82 + .3 * hash(i * 3 + j * 17, 2)); var P = function (r, t, y) { return [Math.sin(t) * r, y, .7 + Math.cos(t) * r]; }; a.quad(P(R, A, y0), P(R, B, y0), P(R, B, y1), P(R, A, y1), col); a.quad(P(R - .3, B, y0), P(R - .3, A, y0), P(R - .3, A, y1), P(R - .3, B, y1), col); if (j === 5) a.quad(P(R, A, y1), P(R, B, y1), P(R - .3, B, y1), P(R - .3, A, y1), '#b3a998'); } if (i % 2) { var q = P(R - .08, m, .98); a.box(.2, .2, .16, q[0], q[1], q[2], '#8d8478', '#cdc5b4'); } }
    [-1, 1].forEach(function (s) { a.box(.14, .92, .34, s * .32, .08, .7 + R - .15, '#8d8478'); }); a.box(.8, .16, .34, 0, .92, .7 + R - .15, '#8d8478', '#cdc5b4');
    b.hall(2.7, 1.0, .62, 0, 1.53, 0, 5, 2); b.roof(3.6, 1.95, .56, 0, 2.17, 0, { cut: .5 }); b.hall(2.3, .7, .36, 0, 2.46, 0, 5, 2); c.roof(3.15, 1.6, .82, 0, 2.84, 0, {});
    /* 공심돈 */ stones(a, 1.05, 1.0, 1.05, 4.15, .08, .1, 4, 4, '#a99d86'); stones(b, .92, .95, .92, 4.15, 1.08, .1, 6, 6, '#8a7565'); for (i = 0; i < 6; i++) b.box(.1, .1, .02, 3.88 + (i % 3) * .27, 1.35 + Math.floor(i / 3) * .3, .57, '#1a1512'); b.hall(.7, .7, .3, 4.15, 2.03, .1, 2, 2); c.roof(1.25, 1.2, .46, 4.15, 2.34, .1, { gable: .5, nx: 18, nz: 14 });
    return { parts: [a, b, c], w: 9.4, h: 3.8, pitch: .36, yaw: -.4 };
  },
  /* 독립문: 화강석 홍예문. 앞의 두 돌기둥은 영은문 주초 */
  gate: function () {
    var a = new Kit(), b = new Kit(), c = new Kit(), i, S = '#cfc8b8';
    var open = function (y) { return y < 1.02 ? .57 : y < 1.59 ? Math.sqrt(.57 * .57 - (y - 1.02) * (y - 1.02)) : 0; };
    a.box(3.4, .07, 3.4, 0, 0, .7, '#8f8a7c', '#b0a996');
    course(a, 2.3, 1.75, 1.2, 0, .07, 0, 14, 11, S, open, .012);
    /* 홍예석 */ for (i = 0; i < 11; i++) { var A = i / 11 * PI, B = (i + 1) / 11 * PI; [-1, 1].forEach(function (s) { var z = s * .625, q = [[Math.cos(A) * .57, 1.09 + Math.sin(A) * .57, z], [Math.cos(A) * .74, 1.09 + Math.sin(A) * .74, z], [Math.cos(B) * .74, 1.09 + Math.sin(B) * .74, z], [Math.cos(B) * .57, 1.09 + Math.sin(B) * .57, z]], cc = vary('#e2dccd', i % 2 ? 1.05 : .88); if (s > 0) a.quad(q[0], q[1], q[2], q[3], cc); else a.quad(q[3], q[2], q[1], q[0], cc); }); a.quad([Math.cos(B) * .57, 1.09 + Math.sin(B) * .57, .625], [Math.cos(B) * .57, 1.09 + Math.sin(B) * .57, -.625], [Math.cos(A) * .57, 1.09 + Math.sin(A) * .57, -.625], [Math.cos(A) * .57, 1.09 + Math.sin(A) * .57, .625], vary(S, .5)); } a.box(.17, .24, 1.3, 0, 1.6, 0, '#ece6d8');
    a.box(2.42, .07, 1.32, 0, 1.82, 0, '#e4deCF'.toLowerCase()); course(b, 2.3, .5, 1.2, 0, 1.89, 0, 14, 3, S, null, .012); b.box(1.0, .27, 1.24, 0, 2.0, 0, '#efe9da'); [-.24, 0, .24].forEach(function (x) { b.box(.13, .15, 1.26, x, 2.06, 0, '#4b463c'); });
    [-1, 1].forEach(function (s) { b.box(.26, .19, 1.245, s * .72, 2.04, 0, '#f6f3ea'); [-1, 1].forEach(function (f) { for (i = 0; i < 12; i++) { var A = i / 12 * TAU, B = (i + 1) / 12 * TAU, z = f * .626, p = [s * .72, 2.135, z], q = [s * .72 + Math.cos(A) * .062, 2.135 + Math.sin(A) * .062, z], r = [s * .72 + Math.cos(B) * .062, 2.135 + Math.sin(B) * .062, z]; if (f > 0) b.tri(p, q, r, i < 6 ? '#c8322c' : '#24509c'); else b.tri(p, r, q, i < 6 ? '#c8322c' : '#24509c'); } }); });
    b.box(2.56, .09, 1.46, 0, 2.39, 0, '#e8e2d3'); b.box(2.42, .07, 1.32, 0, 2.48, 0, vary(S, 1)); for (i = 0; i <= 12; i++) [-1, 1].forEach(function (s) { c.box(.075, .17, .075, -1.12 + 2.24 * i / 12, 2.55, s * .58, '#ddd6c6'); }); for (i = 1; i < 6; i++) [-1, 1].forEach(function (s) { c.box(.075, .17, .075, s * 1.12, 2.55, -.58 + 1.16 * i / 6, '#ddd6c6'); }); [-1, 1].forEach(function (s) { c.box(2.36, .06, .13, 0, 2.72, s * .58, '#ece6d8'); c.box(.13, .06, 1.2, s * 1.12, 2.72, 0, '#ece6d8'); });
    [-1, 1].forEach(function (s) { a.box(.36, .2, .36, s * .62, .07, 1.95, '#b7ae9a'); a.box(.27, 1.0, .27, s * .62, .27, 1.95, vary('#c4bba6', 1)); a.box(.33, .1, .33, s * .62, 1.27, 1.95, '#b7ae9a'); });
    return { parts: [a, b, c], w: 3.3, h: 2.9, pitch: .2, yaw: -.42 };
  }
};

/* ═ 렌더러 ═  유물 뷰어의 three.js·조명을 빌려 쓴다(라이브러리를 두 벌 받지 않는다) */
var V = null, T = null, wait = null, dead = false, lay = null, under = null, over = null, U = 100, size = '', stage = null;
function script(u) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); }
function boot() {
  if (V) return Promise.resolve(V); if (wait) return wait;
  wait = (window.RelicViewer ? Promise.resolve() : script(new URL('../relics/relic-viewer.js?v=1.0.0', BASE).href)).then(function () {
    var h = D.createElement('div'); h.style.cssText = 'position:absolute;left:-9999px;top:0;width:200px;height:200px'; D.body.appendChild(h);
    var v = new window.RelicViewer.Viewer(h, { mode: 'clean', pins: false, title: false, bg: 'none', keep: 99 }); if (v.fail) throw new Error('webgl');
    v.on = false; v.ro.disconnect(); D.removeEventListener('visibilitychange', v.io); h.remove();
    var cy = v.ped.children[0], BG = Object.getPrototypeOf(cy.geometry.constructor), BA = Object.getPrototypeOf(cy.geometry.attributes.position.constructor);
    T = { Mesh: cy.constructor, Mat: cy.material.constructor, Group: v.tt.constructor, Geo: BG, Attr: BA, Cam: v.cam.constructor };
    v.ped.visible = false; v.tt.visible = false; v.cv.className = 'kfx-gl'; v.cv.style.cssText = ''; v.key.shadow.mapSize.set(1024, 1024); v.key.shadow.camera.left = v.key.shadow.camera.bottom = -4; v.key.shadow.camera.right = v.key.shadow.camera.top = 4;
    stage = new T.Group(); v.s.add(stage); v.cam2 = new T.Cam(12, 1, 1, 90);
    v.cv.addEventListener('webglcontextlost', function () { drop3d(); });
    V = v; size = ''; return v;
  }); wait.catch(function (e) { dead = true; if (window.console) console.warn('[korea-cine]', e && e.message || e); });
  return wait;
}
function drop3d() { dead = true; if (V && V.cv.parentNode) V.cv.remove(); V = null; }
function mat(o) { var m = new T.Mat({ roughness: .78, metalness: 0, vertexColors: true, side: 2 }); for (var k in o || {}) m[k] = o[k]; return m; }
function geo(p, n, c, idx, q) { var g = new T.Geo(); g.setAttribute('position', new T.Attr(p, 3, !!q)); g.setAttribute('normal', new T.Attr(n, q ? 4 : 3, !!q)); g.setAttribute('color', new T.Attr(c, q ? 4 : 3, !!q)); if (idx) g.setIndex(new T.Attr(idx, 1)); return g; }

/* 묶음 안의 여덟 모서리. 화면에서 차지하는 자리를 정확히 재는 데 쓴다 */
function corners(g) { g.updateMatrixWorld(true); var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; g.traverse(function (o) { if (!o.isMesh || !o.geometry) return; var G = o.geometry; if (!G.boundingBox) G.computeBoundingBox(); var n = o.isInstancedMesh ? null : G.boundingBox; if (!n) return; for (var i = 0; i < 8; i++) { var e = o.matrixWorld.elements, x = i & 1 ? n.max.x : n.min.x, y = i & 2 ? n.max.y : n.min.y, z = i & 4 ? n.max.z : n.min.z, w = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; for (var k = 0; k < 3; k++) { a[k] = Math.min(a[k], w[k]); b[k] = Math.max(b[k], w[k]); } } }); return [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]; }); }
function rect(g, Q, W, H) { g.updateMatrixWorld(true); var e = g.matrixWorld.elements, cz = V.cam2.position.z, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; Q.forEach(function (q) { var x = e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + e[12], y = e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13], z = e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + e[14], k = cz / (cz - z) * U, X = W / 2 + x * k, Y = H / 2 - y * k; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
/* 유적 하나: {g:묶음, w·h 는 높이 1 기준 폭과 높이, parts} */
var MODEL = {}, LINE = Promise.resolve();
function model(m) {
  if (MODEL[m.id]) return MODEL[m.id];
  return MODEL[m.id] = boot().then(function (v) {
    var g = new T.Group();
    if (m.relic) /* 유물은 한 번에 하나씩 받는다. 겹쳐 부르면 다른 유물의 모형이 들어온다 */ return LINE = LINE.catch(function () {}).then(function () { return v.load(m.relic); }).then(function () { var e = v.m; g.add(e.w); var k = 1 / e.H; e.w.scale.multiplyScalar(k); return { g: g, q: corners(g), w: e.R * 2 * k, parts: null, pitch: .2 + e.pitch * .5, yaw: e.yaw }; });
    var o = MAKE[m.own](), k = 1 / o.h, M = mat(), P = o.parts.map(function (q) { var s = new T.Mesh(geo(new Float32Array(q.p), new Float32Array(q.n), new Float32Array(q.c)), M); s.castShadow = s.receiveShadow = true; s.scale.set(k, k, k); g.add(s); return s; });
    return { g: g, q: corners(g), w: o.w * k, parts: P, k: k, pitch: o.pitch, yaw: o.yaw };
  });
}

/* ═ 배 ═ */
var SHIPS = null;
function ships() {
  if (SHIPS) return SHIPS;
  return SHIPS = Promise.all([boot(), fetch(BASE + 'ships.bin?v=1.0').then(function (r) { if (!r.ok) throw new Error('ships.bin'); return r.arrayBuffer(); })]).then(function (a) {
    var b = a[1], hl = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), at = 4 + hl, out = {}; function pad(n) { return n + (-n & 3); }
    H.forEach(function (q) { var p = new Int16Array(b, at, q.v * 3); at += pad(q.v * 6); var n = new Int8Array(b, at, q.v * 4); at += q.v * 4; var c = new Uint8Array(b.slice(at, at + q.v * 4)); at += q.v * 4; var ix = new Uint16Array(b, at, q.i); at += pad(q.i * 2);
      /* 깃발(흰색)만 편 색으로 */ var t = q.n === 'turtle' || q.n === 'panok' ? [214, 60, 34] : [236, 232, 222]; for (var i = 0; i < c.length; i += 4) if (c[i] > 250 && c[i + 1] > 250 && c[i + 2] > 250) { c[i] = t[0]; c[i + 1] = t[1]; c[i + 2] = t[2]; } for (i = 0; i < c.length; i++) if (i % 4 < 3) c[i] = 255 * Math.pow(c[i] / 255, 1.75);
      out[q.n] = geo(p, n, c, ix, true); });
    out.mat = mat({ roughness: .72 }); return out;
  });
}

/* ═ 층 ═ */
function layer() {
  var host = D.getElementById('globeLayer'), ln = D.getElementById('globeLinks'); if (!host) return false; if (lay && lay.isConnected) { if (lay.nextSibling !== ln) host.insertBefore(lay, ln); return true; }
  lay = D.createElement('div'); lay.className = 'kfx'; lay.setAttribute('aria-hidden', 'true'); under = D.createElement('canvas'); over = D.createElement('canvas'); lay.appendChild(under); lay.appendChild(over); host.insertBefore(lay, D.getElementById('globeLinks')); size = ''; return true;
}
function fit(W, H) {
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5), k = W + 'x' + H + 'x' + dpr + (V ? 1 : 0); if (V && V.cv.parentNode !== lay) lay.insertBefore(V.cv, over); if (k === size) return; size = k;
  [under, over].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c._d = dpr; });
  if (V) { U = Math.max(W, H) / 6.4; V.r.setPixelRatio(dpr); V.r.setSize(W, H, false); var c = V.cam2; c.aspect = W / H; c.position.set(0, 0, H / U / 2 / Math.tan(6 * PI / 180)); c.near = 5; c.far = 120; c.updateProjectionMatrix(); }
}
function ctx(cv) { var c = cv.getContext('2d'); c.setTransform(cv._d, 0, 0, cv._d, 0, 0); c.clearRect(0, 0, cv.width, cv.height); return c; }
function proj(ll) { return globe().sg.proj(ll[0], ll[1]); }
/* 앞으로 당겨 세운 만큼(z) 원근으로 벌어지는 것을 되돌려, 모형의 밑바닥이 화면의 (x, y) 에 정확히 선다(앵커 오차 0) */
function place(g, x, y, W, H, z) { var cz = V.cam2.position.z, k = (cz - (z || 0)) / cz; g.position.set((x - W / 2) / U * k, (H / 2 - y) / U * k, z || 0); }
/* 모형이 차지하는 칸(키 1 을 기준으로 한 왼쪽·위·폭·높이). 살랑이는 폭까지 한 번만 재 두므로 이름표가 모형의 흔들림을 따라 떨지 않는다 */
function hull(q, W, H) { if (q.hull && q.hullAt === W + 'x' + H) return q.hull; var g = q.g, p = g.position.clone(), r = g.rotation.clone(), s = g.scale.clone(), h = 40, b = [1e9, 1e9, -1e9, -1e9]; g.position.set(0, 0, 0); g.scale.set(h / U, h / U, h / U); [-.16, 0, .16].forEach(function (d) { g.rotation.set(q.pitch + .06, q.yaw * .6 + d, 0); var c = rect(g, q.q, W, H); b = [Math.min(b[0], c.x), Math.min(b[1], c.y), Math.max(b[2], c.x + c.w), Math.max(b[3], c.y + c.h)]; }); g.position.copy(p); g.rotation.copy(r); g.scale.copy(s); g.updateMatrixWorld(true); q.hullAt = W + 'x' + H; return q.hull = [(b[0] - W / 2) / h, (b[1] - H / 2) / h, (b[2] - b[0]) / h, (b[3] - b[1]) / h]; }

/* ═ 유적 세우기 ═ */
var HOLD = {}, sceneNow = -1, padT = 0;
function monuments(i, p, live, W, H, cu, co, t) {
  if (!live) { try { p = USAN_DGATE.state().pct; } catch (e) {} } /* 탐험 모드에는 100 이 넘어온다. 자리를 넘기는 유적은 실제 진행률로 본다 */
  var L = PL.mons(i), any = false, small = W < 520 ? 1 : clamp(W / 900, 1.12, 1.5);
  L.forEach(function (m) {
    var a = m.at[i], on = live ? p >= a[0] - 3 && p < a[1] : !a[4] || p < a[1]; if (!on) { if (a[4] && HOLD[m.id] && HOLD[m.id].q) HOLD[m.id].q.g.visible = false; return; } var o = HOLD[m.id];
    if (!o) { o = HOLD[m.id] = {}; model(m).then(function (q) { o.q = q; o.born = performance.now(); q.g.visible = false; stage.add(q.g); }, function () { o.bad = 1; }); }
    if (!o.q) return; var s = proj(m.ll); if (!s.f || (live && p < a[0])) { o.q.g.visible = false; return; }
    var rise = live ? ss(0, 1, (p - a[0]) / 2.5) : 1, out = (live || a[4]) && a[1] < 100 ? 1 - ss(a[1] - 3, a[1], p) : 1, hero = live && a.length > 2 ? ss(a[2], a[2] + 5, p) * (1 - ss(a[3] - 1, a[3] + 5, p)) : 0;
    var h = mix(m.h, Math.min(m.H, H * .36), hero) * small * out; if (o.q.w * h > W * .86) h = W * .86 / o.q.w; if (h < 4) { o.q.g.visible = false; return; }
    if (s.x < -80 || s.x > W + 80 || s.y < -20 || s.y > H + 120) { o.q.g.visible = false; return; }
    if (hero > 0) { var top = Math.max(8, (padT || 0) + 6), room = (s.y - top) / (o.q.parts ? .98 : 1.06); if (h > room) h = Math.max(m.h * .8, room); }
    var y = s.y, x = s.x, hw = o.q.w * h / 2, g = o.q.g; any = true;
    /* 화면 끝에 걸려도 안쪽으로 밀지 않는다. 모형은 언제나 앵커 위에 선다 */
    /* 탐험·학습에서 이웃한 유적끼리 겹치면 먼저 선 것만 둔다 */ if (!live && BOX.mons.some(function (b) { return x + hw > b.x && x - hw < b.x + b.w && y + hw * .4 > b.y && y - h < b.y + b.h; })) { g.visible = false; return; }
    /* 그림자와 솟을 때의 흙먼지 */ cu.fillStyle = 'rgba(3,7,13,.42)'; cu.beginPath(); cu.ellipse(x, y, hw * .98 * mix(.4, 1, rise), Math.max(4, hw * .26), 0, 0, 7); cu.fill();
    if (live && rise < 1) for (var j = 0; j < 22; j++) { var z = (t * 1.1 + hash(j, 2)) % 1, an = hash(j, 3) * TAU; co.fillStyle = 'rgba(226,206,164,' + (.34 * (1 - z) * (1 - rise * .6)).toFixed(3) + ')'; co.beginPath(); co.arc(x + Math.cos(an) * hw * (.7 + z * .5), y + Math.sin(an) * hw * .2 - z * h * .12, h * (.03 + .07 * z), 0, 7); co.fill(); }
    if (hero > .02) { var gl = cu.createRadialGradient(x, y - h * .45, 0, x, y - h * .45, Math.max(hw, h) * 1.05); gl.addColorStop(0, 'rgba(255,214,130,' + .34 * hero + ')'); gl.addColorStop(1, 'rgba(255,214,130,0)'); cu.fillStyle = gl; cu.fillRect(x - h * 2, y - h * 2, h * 4, h * 3); }
    g.visible = true; place(g, x, y, W, H, (y / H) * .8 + hero * .6); var sc = h / U; g.scale.set(sc, sc * (o.q.parts ? 1 : mix(.02, 1, back(rise))), sc);
    if (o.q.parts) o.q.parts.forEach(function (q, k) { var r = clamp(back(clamp(rise * 1.9 - k * .42, 0, 1)), .001, 1.1); q.scale.y = o.q.k * r; q.position.y = 0; q.visible = r > .01; });
    g.rotation.set(o.q.pitch + .06, o.q.yaw * .6 + Math.sin(t * .35) * .16 + (1 - rise) * -1.1 + hero * Math.sin(t * .5) * .22, 0);
    var hb = hull(o.q, W, H), fid = window.USAN_ANCHOR ? USAN_ANCHOR.id : 0; BOX.mons.push({ id: m.id, ll: m.ll, f: fid, ax: x, ay: y, x: x + hb[0] * h - 3, y: y + hb[1] * h - 3, w: hb[2] * h + 6, h: hb[3] * h + 6 }); if (window.__ANCHORLOG && window.USAN_ANCHOR) USAN_ANCHOR.note('model', m.id, { ll: m.ll, ax: s.x, ay: s.y, x: x, y: y });
  });
  Object.keys(HOLD).forEach(function (id) { var o = HOLD[id]; if (o.q && !L.some(function (m) { return m.id === id; })) o.q.g.visible = false; });
  return any;
}

/* ═ 살수: 강을 따라 내려오는 물살 ═  '수공'은 후대에 전하는 이야기다(장면 해설에 밝혀 두었다) */
var SALSU = [[126.75, 40.32], [126.45, 40.12], [126.15, 39.98], [125.88, 39.82], [125.62, 39.71], [125.38, 39.61], [125.12, 39.53]];
function curve(P, n) { var o = [], i, k; for (i = 0; i < P.length - 1; i++) { var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (k = 0; k < n; k++) { var t = k / n, u = t * t, v = u * t; o.push([0, 1].map(function (q) { return .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v); })); } } o.push(P[P.length - 1]); return o; }
var SAL = curve(SALSU, 10);
function flood(c, c2, p, t) {
  var a = ss(43, 46, p) * (1 - ss(66, 71, p)); if (a <= 0) return false; var P = SAL.map(function (q) { return proj(q); }).filter(function (q) { return q.f; }); if (P.length < 8) return false;
  var n = P.length, head = ss(44, 57, p) * (n - 1), span = Math.hypot(P[n - 1].x - P[0].x, P[n - 1].y - P[0].y), B = clamp(span * .085, 9, 26), i, j;
  function nrm(i) { var u = P[Math.max(0, i - 1)], v = P[Math.min(n - 1, i + 1)], l = Math.hypot(v.x - u.x, v.y - u.y) || 1; return [-(v.y - u.y) / l, (v.x - u.x) / l, (v.x - u.x) / l, (v.y - u.y) / l]; }
  function wid(i) { var d = head - i; return d < 0 ? 0 : B * (.55 + .45 * i / n) * ss(0, 2.4, d) * (1 + .1 * Math.sin(i * .9 - t * 6)); }
  function ribbon(k, col) { var up = [], dn = []; for (i = 0; i <= Math.min(n - 1, Math.ceil(head)); i++) { var q = nrm(i), w = wid(i) * k; up.push([P[i].x + q[0] * w, P[i].y + q[1] * w]); dn.push([P[i].x - q[0] * w, P[i].y - q[1] * w]); } if (up.length < 2) return; c.beginPath(); up.concat(dn.reverse()).forEach(function (q, z) { z ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.fillStyle = col; c.fill(); }
  c.save(); c.globalAlpha = a; c.lineCap = 'round'; ribbon(1.22, 'rgba(6,26,44,.55)'); ribbon(1.06, '#e6f6fb'); ribbon(.96, '#2f86b4'); ribbon(.62, '#3fa0cc');
  /* 물결 줄기 */ for (j = 0; j < 9; j++) { var o = (j / 8 - .5) * 1.6; c.beginPath(); var st = 0; for (i = 0; i <= head - 1; i++) { var q = nrm(i), w = wid(i) * o * .9 + Math.sin(i * .8 - t * 7 + j) * 1.3; if (st++) c.lineTo(P[i].x + q[0] * w, P[i].y + q[1] * w); else c.moveTo(P[i].x + q[0] * w, P[i].y + q[1] * w); } c.setLineDash([7 + j % 3 * 4, 9 + j % 2 * 6]); c.lineDashOffset = -t * 90 - j * 13; c.strokeStyle = j % 2 ? 'rgba(236,250,255,.75)' : 'rgba(168,222,242,.7)'; c.lineWidth = 1.4; c.stroke(); } c.setLineDash([]); c.restore();
  /* 물머리: 솟구치는 흰 물 */ var hi = Math.min(n - 1, Math.floor(head)), h = P[hi], q = nrm(hi), k = head < n - 1.2 ? 1 : 1 - ss(57, 62, p); c2.save(); c2.globalAlpha = a * k;
  if (k > 0) { for (j = 0; j < 60; j++) { var z = (t * 1.9 + hash(j, 1)) % 1, s = (hash(j, 2) - .5) * 2, bx = h.x + q[0] * s * B * 1.15 - q[2] * (1 - Math.abs(s)) * -B * .35 + q[2] * z * B * .8, by = h.y + q[1] * s * B * 1.15 + q[3] * z * B * .8 - Math.sin(z * PI) * B * (.9 + .8 * hash(j, 3)), r = B * (.09 + .16 * hash(j, 4)) * (1 - z * .6); c2.fillStyle = j % 3 ? 'rgba(244,252,255,' + (.92 * (1 - z * .7)).toFixed(3) + ')' : 'rgba(120,196,226,' + (.85 * (1 - z)).toFixed(3) + ')'; c2.beginPath(); c2.arc(bx, by, r, 0, 7); c2.fill(); } }
  for (j = 0; j < 26; j++) { i = Math.floor(hash(j, 7) * Math.max(1, hi)); q = nrm(i); z = (t * .8 + hash(j, 8)) % 1; s = hash(j, 9) < .5 ? -1 : 1; c2.globalAlpha = a * (1 - z) * .8; c2.fillStyle = '#f0fafe'; c2.beginPath(); c2.arc(P[i].x + q[0] * wid(i) * s * (1 + z * .25), P[i].y + q[1] * wid(i) * s * (1 + z * .25) - z * 4, 1 + 1.8 * hash(j, 6), 0, 7); c2.fill(); }
  c2.restore(); return true;
}

/* ═ 한산도 학익진 ═  배의 크기와 간격은 보기 쉽게 키운 모식도다 */
var FLT = null, HN = { a: 30.5, b: 51 };
function fleet() {
  if (FLT) return FLT; FLT = { g: null, L: [] };
  ships().then(function (S) {
    var g = new T.Group(), L = [], i; function add(k, side, o) { var m = new T.Mesh(S[k], S.mat); m.castShadow = m.receiveShadow = true; var n = new T.Group(); n.add(m); g.add(n); o.m = n; o.k = k; o.side = side; o.i = L.length; L.push(o); }
    /* 조선: 가운데 거북선 3척, 좌우 날개 판옥선 12척 */ [0, -1, 1].forEach(function (s) { add('turtle', 0, { u: s * .13, f: s ? -.32 : -.62, hero: !s }); }); for (i = 0; i < 12; i++) { var s = i % 2 ? 1 : -1, r = Math.floor(i / 2) + 1; add('panok', 0, { u: s * (.1 + r * .15), f: 0 }); }
    /* 일본: 안택선 4척과 관선 9척 */ for (i = 0; i < 13; i++) add(i < 4 ? 'atake' : 'seki', 1, { c: (i % 3) - 1, r: Math.floor(i / 3), sink: hash(i, 21) < .72 ? 41.5 + 6.5 * hash(i, 22) : 999 });
    g.visible = false; stage.add(g); FLT.g = g; FLT.L = L;
  }, function () { FLT.bad = 1; });
  return FLT;
}
function hansan(p, W, H, cu, co, t) {
  if (p < HN.a - 6 || p > HN.b) return false; var F = fleet(); if (!F.g) return false; if (p < HN.a) { F.g.visible = false; return false; }
  var SC = [128.40, 34.16], s = proj(SC), s1 = proj([SC[0], SC[1] - .2]), ppd = Math.hypot(s1.x - s.x, s1.y - s.y) * 5; if (!s.f) { F.g.visible = false; return false; }
  var A = ss(HN.a, HN.a + 1.6, p) * (1 - ss(HN.b - 1.8, HN.b, p)), cl = 1 - ss(35.2, 37.4, p), wing = ss(37.4, 42, p), /* 거제도와 대마도 사이 트인 바다(반지름 약 0.5°)를 벗어나지 않는 크기 */ R = Math.min(W * .40, ppd * .47, 230), cx = s.x, cy = s.y, g = F.g;
  g.visible = true; place(g, cx, cy, W, H, .9); g.rotation.set(.62, 0, 0); var ax = .98 - .25 * ss(37, 49, p), sn = Math.sin(ax), cs = Math.cos(ax), k = R / U;   /* 공격 방향: 오른쪽 위 */
  var fire = [], hit = [];
  function screen(x, z, y) { var sy = Math.sin(.62), cy2 = Math.cos(.62); return [cx + x * R, cy - (y || 0) * R * cy2 + z * R * sy]; }
  F.L.forEach(function (o) {
    var X, Z, yaw = ax, L = .3, sink = 0, vis = A, y = 0;
    if (o.side === 0) { var u = o.u, f = mix(-.42 + o.f * -.16, -.40 + Math.pow(Math.abs(u), 1.7) * .92 + (o.f ? -.1 - o.f * .2 : 0), wing), adv = mix(-.32, 0, ss(35.5, 41, p)); f += adv; X = f * sn + u * cs * .92; Z = -f * cs + u * sn * .92; yaw = ax - wing * u * 1.05; L = o.k === 'turtle' ? .26 : .215;
      if (o.hero) { L = mix(L, .98, cl); X = mix(X, -.06, cl); Z = mix(Z, .2, cl); yaw = mix(yaw, 1.98 + Math.sin(t * .5) * .1, cl); } else vis *= 1 - cl; }
    else { var q = mix(.86, .34, ss(35, 42, p)) + o.r * .2; X = q * sn + o.c * .2 * cs; Z = -q * cs + o.c * .2 * sn; yaw = ax + PI + (hash(o.i, 4) - .5) * .35; L = o.k === 'atake' ? .26 : .2; vis *= 1 - cl; sink = clamp((p - o.sink) / 5, 0, 1); }
    if (vis < .01) { o.m.visible = false; return; } o.m.visible = true; var w = Math.sin(t * 1.7 + o.i * 1.9); y = w * .008 - sink * .2 * L / .3 * .5;
    o.m.position.set(X * k, y * k, Z * k); o.m.scale.setScalar(L * k * mix(.6, 1, vis)); o.m.rotation.set(w * .03 + sink * .5, -yaw, Math.sin(t * 1.3 + o.i) * .04 + sink * .45, 'YXZ');
    var P = screen(X, Z), wd = L * R * .62; o.x = P[0]; o.y = P[1]; o.sinkK = sink; o.wd = vis > .3 ? wd : 0;
    /* 물결 */ cu.save(); cu.globalAlpha = vis * (1 - sink); cu.translate(P[0], P[1]); cu.scale(1, .6); cu.rotate(yaw - PI / 2); cu.fillStyle = 'rgba(3,12,22,.4)'; cu.beginPath(); cu.ellipse(0, 0, wd * .86, wd * .34, 0, 0, 7); cu.fill(); cu.strokeStyle = 'rgba(224,244,250,.55)'; cu.lineWidth = Math.max(1, wd * .035); [-1, 1].forEach(function (d) { cu.beginPath(); cu.moveTo(wd * .82, 0); cu.quadraticCurveTo(wd * .2, d * wd * .36, -wd * 1.35, d * wd * (.5 + .05 * Math.sin(t * 3 + o.i))); cu.stroke(); }); cu.restore();
    if (vis > .5 && sink < .6 && P[0] > -20 && P[0] < W + 20) BOX.mons.push({ id: 'ship', x: P[0] - wd * .75, y: P[1] - L * R * .62, w: wd * 1.5, h: L * R * .98 });
    if (o.side === 0 && p > 39.5 && p < 48.6) fire.push(o); if (o.side && sink < .5) hit.push(o);
    if (sink > .02 || (o.side && p > o.sink - 2)) for (var j = 0; j < 7; j++) { var z = (t * .55 + j / 7 + hash(o.i, j)) % 1; co.globalAlpha = A * (1 - z) * .75 * (1 - ss(.7, 1, sink)); co.fillStyle = j % 2 ? '#55504e' : '#ff8d3c'; co.beginPath(); co.arc(P[0] + (hash(j, o.i) - .5) * wd * .8 + z * wd * .4, P[1] - wd * .3 - z * wd * 1.2, wd * (.1 + .24 * z), 0, 7); co.fill(); }
  }); co.globalAlpha = A;
  /* 용머리에서 피어나는 연기 */ if (cl > .05) { var h = F.L[0], hd = .98 * R; for (var j = 0; j < 26; j++) { var z = (t * .5 + j / 26) % 1, hx = h.x + Math.sin(1.98) * hd * .56, hy = h.y + hd * .02; co.fillStyle = 'rgba(236,232,222,' + (.42 * (1 - z) * cl * A).toFixed(3) + ')'; co.beginPath(); co.arc(hx + z * hd * .34 + (hash(j, 5) - .5) * hd * .06, hy - z * hd * .12 + (hash(j, 6) - .5) * hd * .07 * (1 + z), hd * (.012 + .055 * z), 0, 7); co.fill(); } }
  /* 포격: 날개 안쪽으로 모인다 */ if (hit.length) fire.forEach(function (o) { for (var n = 0; n < 2; n++) { var c = t * .62 + hash(o.i, 31 + n), z = c - Math.floor(c), q = hit[Math.floor(hash(o.i + Math.floor(c) * 7, 33 + n) * hit.length)], x0 = o.x, y0 = o.y - R * .05, x1 = q.x + (hash(o.i, Math.floor(c) + 40) - .5) * R * .1, y1 = q.y - R * .02, r = z / .42; if (z < .12) { co.fillStyle = 'rgba(255,206,110,' + (1 - z / .12) + ')'; co.beginPath(); co.arc(x0, y0, R * .035, 0, 7); co.fill(); } if (z < .7) { co.fillStyle = 'rgba(232,228,220,' + (.34 * (1 - z / .7)).toFixed(3) + ')'; co.beginPath(); co.arc(x0, y0 - z * R * .05, R * (.02 + .07 * z), 0, 7); co.fill(); } if (r < 1) { co.fillStyle = '#ffe9b8'; co.beginPath(); co.arc(mix(x0, x1, r), mix(y0, y1, r) - Math.sin(r * PI) * R * .16, 1.7, 0, 7); co.fill(); } else if (z < .62) { var e = (z - .42) / .2; co.strokeStyle = 'rgba(236,250,255,' + (1 - e) + ')'; co.lineWidth = 1.6; co.beginPath(); co.ellipse(x1, y1, R * .06 * e, R * .034 * e, 0, 0, 7); co.stroke(); co.fillStyle = 'rgba(255,150,70,' + (.8 * (1 - e)) + ')'; co.beginPath(); co.arc(x1, y1 - R * .03, R * .03 * (1 - e * .4), 0, 7); co.fill(); } } });
  co.globalAlpha = 1; return true;
}

/* ═ 근현대의 밤 ═ */
var CITY = [[126.98, 37.55, 1], [126.70, 37.45, .62], [127.01, 37.28, .5], [129.05, 35.13, .8], [128.60, 35.87, .62], [127.38, 36.35, .5], [126.85, 35.16, .5], [129.31, 35.54, .5], [127.15, 35.82, .36], [127.49, 36.64, .36], [128.68, 35.23, .42], [127.73, 37.88, .26], [128.90, 37.75, .24], [127.93, 37.35, .26], [126.39, 34.81, .26], [127.68, 34.75, .3], [128.08, 35.19, .26], [129.36, 36.02, .34], [128.73, 36.57, .2], [126.53, 33.50, .3], [125.75, 39.02, .2], [127.44, 39.16, .06], [127.54, 39.92, .08]];
var ROAD = [[0, 2, 9, 5, 4, 3], [0, 8, 6], [0, 13, 12], [3, 10, 16, 15, 14], [4, 17, 7, 3], [0, 11], [9, 5, 8]];
function glow(c, x, y, r, a, col) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); g.addColorStop(.25, 'rgba(' + col + ',' + (a * .42).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function night(p, W, H, c, t) {
  var a = ss(62, 69, p); if (a <= 0) return false; c.fillStyle = 'rgba(3,7,20,' + .56 * a + ')'; c.fillRect(0, 0, W, H); var k = ss(66, 92, p), P = CITY.map(function (q) { return proj(q); }), o = proj([126.98, 37.55]), o2 = proj([127.98, 37.55]), u = Math.hypot(o2.x - o.x, o2.y - o.y); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  ROAD.forEach(function (R, r) { for (var i = 0; i < R.length - 1; i++) { var A = P[R[i]], B = P[R[i + 1]], g = clamp(k * 2.4 - r * .12 - i * .16, 0, 1); if (!A.f || !B.f || g <= 0) continue; var x = mix(A.x, B.x, g), y = mix(A.y, B.y, g); c.strokeStyle = 'rgba(255,178,84,' + .16 * a + ')'; c.lineWidth = 4; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(x, y); c.stroke(); c.strokeStyle = 'rgba(255,214,140,' + .6 * a + ')'; c.lineWidth = 1; c.stroke(); for (var j = 0; j < 2; j++) { var z = (t * .16 + j / 2 + r * .13) % 1; if (z < g) { c.fillStyle = 'rgba(255,244,214,' + .8 * a + ')'; c.beginPath(); c.arc(mix(A.x, B.x, z), mix(A.y, B.y, z), 1.2, 0, 7); c.fill(); } } } });
  CITY.forEach(function (q, i) { var s = P[i]; if (!s.f) return; var g = a * clamp(k * 2.2 - i * .045 + .25, 0, 1), r = clamp(u * .95 * q[2], 9, 130); if (g <= 0) return; glow(c, s.x, s.y, r, g * (.55 + .45 * q[2]), '255,190,96'); glow(c, s.x, s.y, r * .34, g * .9, '255,240,205'); var n = Math.round(70 * q[2] * k); for (var j = 0; j < n; j++) { var d = Math.pow(hash(j, i + 1), 1.7) * r * .8, an = hash(j, i + 50) * TAU, tw = .55 + .45 * Math.sin(t * 2 + j * 1.7); c.fillStyle = (j % 5 ? 'rgba(255,226,160,' : 'rgba(196,224,255,') + (.85 * g * tw).toFixed(3) + ')'; c.fillRect(s.x + Math.cos(an) * d, s.y + Math.sin(an) * d * .8, 1.3, 1.3); } });
  c.restore(); return true;
}
/* 독립문을 아래에서 비추는 등불 */
function uplight(c, t) { BOX.mons.forEach(function (b) { if (b.id !== 'dongnimmun') return; c.save(); c.globalCompositeOperation = 'lighter'; glow(c, b.x + b.w / 2, b.y + b.h * .9, b.w * .8, .5, '255,190,96'); [.28, .72].forEach(function (k) { glow(c, b.x + b.w * k, b.y + b.h * .86, b.w * .3, .7, '255,222,150'); }); c.restore(); }); }

/* ═ 한 장면 그리기 ═ */
var last = 0, shown = false, fade = 0, cov = '', padAt = -1e4;
function clear() { if (!shown) return; shown = false; cov = ''; BOX.mons = []; if (under) { ctx(under); ctx(over); } if (V) { stage.visible = false; V.r.render(V.s, V.cam2); } }
function tick(i, pct, live) {
  var g = globe(), now = performance.now(); if (!g || g.mode() !== '3d') { clear(); return; } /* 지구본과 같은 프레임에서 불리면(USAN_ANCHOR.on) 건너뛰지 않는다. 한 장만 쉬어도 모형이 이름표·지도보다 늦는다 */ if (now - last < (window.USAN_ANCHOR ? 4 : 32)) return; last = now;
  var need = PL.mons(i).length || (live && (i === 6 || i === 18 || i === 24)); if (!need || !layer()) { clear(); return; }
  if (sceneNow !== i) { sceneNow = i; fade = 0; Object.keys(HOLD).forEach(function (k) { if (HOLD[k].q) HOLD[k].q.g.visible = false; }); if (FLT && FLT.g) FLT.g.visible = false; }
  var st = g.state(), W = st.W, H = st.H, t = now / 1000; if (W < 8 || H < 8) return; fade = Math.min(1, fade + .08); if (now - padAt > 600) { padAt = now; try { padT = g.v2.probe().pad.t; var cap = D.querySelector('#usnRoot .usn-cap'), mb = D.getElementById('mapbox').getBoundingClientRect(), cr = cap && +getComputedStyle(cap).opacity > .05 && cap.getBoundingClientRect(); if (cr && cr.height && !has('ux-land')) padT = Math.max(padT, cr.bottom - mb.top); } catch (e) {} } fit(W, H); var cu = ctx(under), co = ctx(over); BOX.mons = []; shown = true;
  var dark = i === 24 && live ? night(pct, W, H, cu, t) : false, f = i === 6 && live ? flood(cu, co, pct, t) : false, m = !dead && monuments(i, pct, live, W, H, cu, co, t), s = !dead && i === 18 && live ? hansan(pct, W, H, cu, co, t) : false;
  if (i === 18 && FLT && FLT.g && !s) FLT.g.visible = false; cov = s ? 'hansan' : ''; if (i === 18 && live && pct > 18) ships().catch(function () {});
  if (dark) uplight(co, t);
  if (V) { stage.visible = !!(m || s); V.key.intensity = dark ? 1.1 : 2.6; V.s.environmentIntensity = dark ? .32 : .72; V.r.render(V.s, V.cam2); }
  lay.style.opacity = (fade * (live ? clamp(Math.min(pct / 1.5, (100.5 - pct) / 2), 0, 1) : 1)).toFixed(3);
}
/* 다음 장면에 쓸 모형을 미리 짓는다 */
function warm(i) { if (dead) return; PL.mons(i).forEach(function (m) { model(m).catch(function () {}); }); if (i === 18) ships().catch(function () {}); }
window.HIST_CINE = { tick: tick, clear: clear, warm: warm, covers: function (k) { return cov === k || (k === 'hansan' && !dead && !!(FLT && FLT.g)); }, state: function () { return { gl: !!V, dead: dead, scene: sceneNow, cover: cov, boxes: BOX.mons.length, mons: Object.keys(HOLD).map(function (k) { return k + ':' + (HOLD[k].q ? (HOLD[k].q.g.visible ? 'on' : 'off') : HOLD[k].bad ? 'bad' : 'wait'); }), fleet: !!(FLT && FLT.g), ships: cov === 'hansan' && FLT ? FLT.L.filter(function (o) { return o.wd; }).map(function (o) { return [o.x, o.y, o.wd]; }) : [] }; }, _v: function () { return { V: V, T: T, ships: ships, stage: stage }; } };
})();
