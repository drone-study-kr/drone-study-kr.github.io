/* USANNOTE · 유적 3D 에셋 팩 — 여러 유적이 함께 쓰는 부재 (기둥, 조각상, 난간, 동아시아 전각) */
(function (root) {
'use strict';
var AAA = root.USAN_AAA, U = AAA.util, S = AAA.sdf, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, rect = U.rect, lerp = U.lerp, hypot = Math.hypot, P = AAA.parts = {};

/* 도리아식 기둥: 드럼을 쌓아 색이 조금씩 다르다. cut = 부서진 높이 비율 */
P.doric = function (g, r, h, o) {
  o = o || {}; var cp = h * .082, sh = (h - cp) * (o.cut || 1), rt = r * .775, n = g.q(o.drums || 9, 1, 1), i, K = g.k; if (o.cut) n = Math.max(1, Math.round(n * o.cut));
  for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n, f = o.cut || 1, e = function (t) { t *= f; return lerp(r, rt, t) + .02 * r * 4 * t * (1 - t); }; g.jit(.07); var q = g.vo; g.push().tr(0, sh * a, 0); g.vo = q; g.flute(e(a), e(b) * .997, sh * (b - a), 20, .075, { rows: 1, ent: 0 }); g.pop(); }
  if (o.cut) return g.still().cap(ring(rt * 1.08, 14), sh);
  g.jit(.05); g.lathe([[rt * .97, sh], [rt * 1.03, sh + cp * .05], [rt * 1.02, sh + cp * .1], [rt * 1.14, sh + cp * .2], [rt * 1.42, sh + cp * .42], [rt * 1.5, sh + cp * .52], [rt * 1.44, sh + cp * .58]], g.q(28, 12, 6)); var w = rt * 1.52; g.box(-w, sh + cp * .56, -w, w, h, w, .03); return g.still();
};
function ring(r, n, k) { var p = []; for (var i = 0; i < n; i++) p.push([cos(i / n * PI * 2) * r, sin(i / n * PI * 2) * r]); return p; } P.ring = ring;
P.base = function (r) { return [[r * 1.42, 0], [r * 1.42, r * .22], [r * 1.36, r * .24], [r * 1.42, r * .32], [r * 1.42, r * .44], [r * 1.34, r * .52], [r * 1.16, r * .56], [r * 1.12, r * .68], [r * 1.24, r * .74], [r * 1.26, r * .84], [r * 1.18, r * .92], [r * 1.05, r * .96], [r, r * 1.06]]; };
/* 잎 한 장: 밖으로 말리는 작은 곡면 */
P.leaf = function (g, w, h, out) { g.grid(g.q(4, 2, 1), g.q(4, 2, 1), function (u, v) { var x = (u - .5) * 2, t = v, ww = w * .5 * (1 - .35 * t) * (1 - .18 * Math.pow(abs(sin(u * PI * 3)), 2)) * (t > .85 ? .7 : 1), z = out * (Math.pow(t, 3) * 1.1 + .12 * (1 - x * x)) + .01; return [x * ww, h * (t < .86 ? t : .86 + (t - .86) * -.9), z]; }, { uv: 'len', tint: function (p, n) { var e = .8 + .35 * (p[2] / (out || 1)); return [e, e, e]; } }); };
/* 코린트식 주두 */
P.corCap = function (g, r, h) {
  var k = g.q(20, 9, 5); g.lathe([[r * 1.06, 0], [r * 1.1, h * .03], [r * 1.02, h * .07], [r * 1.0, h * .3], [r * 1.12, h * .7], [r * 1.36, h * .88]], k);
  if (g.lod < 2) { var n = g.q(8, 6, 0); for (var q = 0; q < 2; q++) for (var i = 0; i < n; i++) { g.push().ry((i + q * .5) / n * PI * 2).tr(0, h * .06, r * (1 + q * .02)); P.leaf(g, r * .8, h * (q ? .62 : .36), r * (q ? .44 : .38)); g.pop(); }
    if (g.hi) for (i = 0; i < 4; i++) { g.push().ry((i + .5) * PI / 2).tr(0, h * .76, r * 1.34); [-1, 1].forEach(function (s) { g.at(0, 0, 0, s * .5, function (g) { g.rx(PI / 2 * 0); g.extrude(ring(r * .2, 10), -r * .1, r * .1, .01); g.extrude(ring(r * .1, 8), r * .1, r * .16); }); }); g.pop(); } }
  var w = r * 1.5, c = r * 1.18, a = [], m = g.q(5, 2, 1); for (i = 0; i < 4; i++) for (var j = 0; j < m; j++) { var t = j / m * 2 - 1, d = lerp(c, w, t * t), x = t * w, A = i * PI / 2; a.push([cos(A) * x + sin(A) * d, -sin(A) * x + cos(A) * d]); }
  g.band([[-r * .1, h * .88], [0, h * .92], [0, h]], a); g.cap(a, h);
};
/* 코린트·이오니아 기둥. fl = 홈 수(0 이면 민기둥) */
P.corinth = function (g, r, h, o) { o = o || {}; var bh = r * 1.06, ch = r * 2.35; g.cb(0, -r * .25 + .0, 0, r * 2.9, r * .25, r * 2.9, .02); g.lathe(P.base(r), g.q(24, 10, 6)); g.push().tr(0, bh, 0); if (o.fl) g.flute(r, r * .86, h - bh - ch, o.fl, .09, { rows: 5, fil: .1 }); else g.lathe([[r, 0], [r * 1.015, (h - bh - ch) * .35], [r * .87, h - bh - ch]], g.q(24, 10, 6)); g.pop(); g.at(0, h - ch, 0, 0, function (g) { P.corCap(g, r * .86, ch); }); };

/* 옷주름이 있는 조각상 */
P.figure = function (g, h, o) {
  o = o || {}; var R = g.R, k = g.q(14, 7, 4), sd = R() * 9, w = h * .135 * (o.w || 1), lean = (R() - .5) * .08; if (g.lod === 2) return g.lathe([[w, 0], [w * .8, h * .5], [w, h * .78], [w * .3, h * .86], [w * .45, h * .93], [0.001, h]], 4);
  g.push().rz(lean); g.lathe([[w * 1.1, 0], [w * .95, h * .2], [w * .82, h * .45], [w * .78, h * .56], [w * .98, h * .7], [w * 1.02, h * .77], [w * .6, h * .83], [w * .32, h * .85]], k * (g.hi ? 1 : 1), { rad: function (t, y) { var f = y / h; return (f < .6 ? 1 + .1 * sin(t * 9 + sd + f * 3) * (1 - f) : 1) * (.72 + .28 * abs(sin(t))); } });
  g.lathe([[w * .3, h * .84], [w * .33, h * .87], [w * .48, h * .91], [w * .5, h * .95], [w * .36, h * .99], [0.001, h * 1.005]], g.q(10, 6, 4));
  if (o.halo) g.at(0, h * .935, -w * .2, 0, function (g) { g.extrude(ring(w * .95, 12), -.03 * h, 0, .005); });
  [-1, 1].forEach(function (s) { var up = o.arm === undefined ? R() : o.arm, el = [s * w * 1.25, h * .6, w * .25], hd = up > .5 ? [s * w * .45, h * .7, w * .95] : [s * w * .9, h * .46, w * .75]; g.sweep([[w * .2, 0], [0, w * .2], [-w * .2, 0], [0, -w * .2]], [[s * w * .85, h * .77, 0], el, hd]); });
  if (o.wing) [-1, 1].forEach(function (s) { g.face(s > 0 ? [[w * .3, h * .8, -w * .3], [w * 1.2, h * .35, -w * .6], [w * 1.9, h * .7, -w * .9], [w * 1.5, h * 1.02, -w * .9]] : [[-w * 1.5, h * 1.02, -w * .9], [-w * 1.9, h * .7, -w * .9], [-w * 1.2, h * .35, -w * .6], [-w * .3, h * .8, -w * .3]]); }); g.pop();
};
/* 앉은 석수(해태·사자·계단 상) */
P.beast = function (g, h, o) { o = o || {}; var q = g.q(o.res || 20, 11, 6), s = S; g.sdf(function (x, y, z) { x /= h; y /= h; z /= h; x = abs(x); var d = s.ell(x, y - .36, z + .08, .2, .3, .26); d = s.smin(d, s.ell(x, y - .5, z - .08, .17, .22, .16), .12); d = s.smin(d, s.ell(x, y - .78, z - .14, .17, .18, .2), .07); d = s.smin(d, s.ell(x, y - .72, z - .32, .09, .08, .1), .05); d = s.smin(d, s.cap(x, y, z, [.12, .5, .12], [.13, .04, .2], .07, .065), .05); d = s.smin(d, s.ell(x - .17, y - .14, z + .1, .1, .15, .2), .05); d = s.smin(d, s.ell(x - .15, y - .05, z - .24, .07, .05, .1), .03); d = s.smin(d, s.ell(x - .14, y - .93, z - .08, .05, .07, .04), .03); d = Math.max(d, -s.ell(x - .07, y - .83, z - .33, .035, .03, .03)); return d * h; }, [-h * .36, 0, -h * .42], [h * .36, h * 1.06, h * .5], q); };

/* 돌난간. pts = [[x,z],…], y 높이, sp 기둥 간격, kind 'cn' 한백옥 난간 | 'kr' 하엽동자 돌난대 */
P.rail = function (g, pts, y, h, o) {
  o = o || {}; var cn = o.kind !== 'kr', i, j; for (i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz), n = Math.max(1, Math.round(L / (o.sp || 2) / g.q(1, 1, 3))), s = L / n, an = Math.atan2(-dz, dx), pw = h * (cn ? .17 : .2); g.push().tr(a[0], y, a[1]).ry(an);
    for (j = 0; j <= n; j++) { if (j === n && !o.last && i < pts.length - 2) break; g.jit(.07); var x = j * s;
      g.cb(x, 0, 0, pw, h * .98, pw, .02, 'y'); if (g.lod < 2) g.push().tr(x, h * .98, 0).lathe(cn ? [[pw * .32, 0], [pw * .3, h * .04], [pw * .5, h * .07], [pw * .5, h * .26], [pw * .42, h * .3], [0.001, h * .32]] : [[pw * .4, 0], [pw * .36, h * .04], [pw * .56, h * .1], [pw * .5, h * .18], [0.001, h * .25]], g.q(8, 5, 3)).pop();
      if (j < n) { if (cn) { g.box(x + pw / 2, 0, -pw * .32, x + s - pw / 2, h * .52, pw * .32, .015, 'yxX'); if (g.hi) { g.box(x + pw, h * .12, -pw * .38, x + s - pw, h * .42, pw * .38, .012, 'yxXzZ'); g.box(x + pw * 1.1, h * .1, pw * .3, x + s - pw * 1.1, h * .4, pw * .42, .03, 'z'); g.box(x + pw * 1.1, h * .1, -pw * .42, x + s - pw * 1.1, h * .4, -pw * .3, .03, 'Z'); [.25, .75].forEach(function (t) { g.cb(x + s * t, h * .52, 0, pw * .9, h * .22, pw * .45, .02, 'yY'); }); } g.box(x + pw / 2, h * .74, -pw * .3, x + s - pw / 2, h * .86, pw * .3, .02, 'xX'); }
        else { if (g.lod < 2) g.sweep([[pw * .3, 0], [pw * .22, pw * .22], [0, pw * .3], [-pw * .22, pw * .22], [-pw * .3, 0], [-pw * .22, -pw * .22], [0, -pw * .3], [pw * .22, -pw * .22]], [[x + pw / 2, h * .76, 0], [x + s - pw / 2, h * .76, 0]], { nocap: 1 }); else g.box(x, h * .65, -pw * .2, x + s, h * .85, pw * .2); g.cb(x + s / 2, 0, 0, pw * 1.3, h * .2, pw * .7, .02, 'y'); g.push().tr(x + s / 2, h * .2, 0).lathe([[pw * .34, 0], [pw * .24, h * .2], [pw * .42, h * .36], [pw * .5, h * .46]], g.q(8, 4, 3)).pop(); g.box(x + pw / 2, 0, -pw * .2, x + s - pw / 2, h * .1, pw * .2, 0, 'yxX'); } } }
    g.still().pop(); } };
/* 수미좌 단면: 높이 h, 들고 나는 폭 d */
P.xumi = function (h, d) { return [[d, 0], [d, h * .12], [d * .9, h * .15], [d * .9, h * .22], [d * .5, h * .28], [d * .15, h * .32], [d * .15, h * .62], [d * .5, h * .67], [d * .85, h * .74], [d * .85, h * .82], [d, h * .86], [d, h]]; };

/* ── 동아시아 전각 ── */
/* 공포 한 벌: 폭 w, 높이 h, 밖으로 내민 길이 d */
P.bracket = function (g, w, h, d, c1, c2, c3) { var n = g.q(3, 2, 1), i; if (g.lod === 2) { g.t = c1; g.box(-w / 2, 0, 0, w / 2, h, d * .6, 0, 'zy'); return; } g.t = c2; g.box(-w * .2, 0, -w * .1, w * .2, h * .2, w * .26, 0, 'zY'); for (i = 0; i < n; i++) { var y = h * (.2 + .8 * i / n), z = d * (i + 1) / n, q = h * .8 / n, ww = w * (.62 + .36 * i / n); g.t = i % 2 ? c2 : c1; g.box(-ww / 2, y, z - w * .2, ww / 2, y + q * .5, z - w * .04, 0, 'zY'); g.t = c1; g.box(-w * .07, y, -w * .1, w * .07, y + q * .62, z + w * .16, 0, 'z'); if (g.hi) { g.t = c3; g.box(-w * .075, y + q * .1, z + w * .16, w * .075, y + q * .5, z + w * .2, 0, 'z'); g.t = i % 2 ? c1 : c2; [-1, 0, 1].forEach(function (s) { g.box(s * ww * .4 - w * .08, y + q * .5, z - w * .22, s * ww * .4 + w * .08, y + q, z - w * .0, 0, 'zY'); }); } } };
/* o: X,Z 벽 반너비, bx[],bz[] 기둥 자리, h 기둥 높이, r, col, kr */
P.hallBody = function (g, o) {
  var i, a, kr = o.kr, sides = [[o.bx, o.Z, 0, o.X], [o.bz, o.X, PI / 2, o.Z], [o.bx, o.Z, PI, o.X], [o.bz, o.X, -PI / 2, o.Z]], c = g.t;
  sides.forEach(function (s, k) { g.push().ry(s[2]); var b = s[0], Z = s[1], ZP = Z; if (k === 0 && o.porch) Z -= o.porch;
    for (i = 0; i < b.length - 1; i++) { var x0 = b[i] + o.r * .9, x1 = b[i + 1] - o.r * .9, w = x1 - x0, hd = o.h * .74, back = k === 2 && o.wallBack && abs(b[i] + b[i + 1]) > .1, side = (k % 2) && o.wallSide;
      if (side || back) { g.mat('wall').t = o.wallCol || [1, 1, 1]; g.box(x0 - o.r, 0, Z - o.r * .8, x1 + o.r, o.h, Z - o.r * .1, 0, 'yYz'); if (o.dado) { g.mat('stone').col(1); g.box(x0, 0, Z - o.r * .2, x1, o.h * .28, Z + o.r * .25, .04, 'y'); } }
      else { var n = Math.max(2, Math.round(w / (o.h * .2)) & ~1) || 2; g.mat('lattice').col(1); var z = Z - o.r * .2; g.face([[x0, 0, z], [x1, 0, z], [x1, hd, z], [x0, hd, z]]); lat(g, n / 2, 1); g.face([[x0, hd, z], [x1, hd, z], [x1, o.h, z], [x0, o.h, z]]); lat(g, n / 2, .3, .3); g.mat('wood').t = o.col; if (g.lod < 2) { for (var q = 0; q <= n; q++) g.box(x0 + w * q / n - .05, 0, z, x0 + w * q / n + .05, o.h, z + .09, 0, 'zyY'); g.box(x0, hd - .1, z, x1, hd + .1, z + .16, 0, 'zxX'); g.box(x0, 0, z, x1, .22, z + .2, 0, 'zxXy'); } } }
    g.mat('wood').t = o.col; for (i = 0; i < b.length - 1 + (k > 3 ? 1 : 0); i++) { g.push().tr(b[i], 0, ZP); if (o.plinth && o.y !== 0) { g.mat('stone').col(1); g.lathe([[o.r * 1.7, 0], [o.r * 1.6, o.r * .25], [o.r * 1.15, o.r * .5]], g.q(16, 8, 5)); } g.mat('wood').t = o.col; g.lathe([[o.r, 0], [o.r * 1.01, o.h * .35], [o.r * .9, o.h]], g.q(18, 9, 5)); g.pop(); if (ZP !== Z) { g.push().tr(b[i], 0, Z); g.mat('wood').t = o.col; g.lathe([[o.r, 0], [o.r * .92, o.h]], g.q(14, 8, 4)); g.pop(); } }
    g.pop(); });
  g.t = c;
  function lat(g, ru, rv, off) { var b = g.b, n = b.nv, e = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (var j = 0; j < 4; j++) { b.u[(n - 4 + j) * 2] = e[j][0] * ru; b.u[(n - 4 + j) * 2 + 1] = (off || 0) + e[j][1] * rv; } }
  P.lat = lat;
};
/* 창방·평방 + 단청 띠 + 공포 줄. y 부터 h 높이, 벽 반너비 X,Z */
P.frieze = function (g, o) {
  var m = o.mat || 'dancheong', hb = o.hb, d = o.d, i; g.mat(m).col(1); [[o.X, o.Z, 0], [o.Z, o.X, PI / 2], [o.X, o.Z, PI], [o.Z, o.X, -PI / 2]].forEach(function (s, k) { g.push().ry(s[2]).tr(0, o.y, 0); var X = s[0], Z = s[1], L = 2 * X + .6, rep = Math.max(1, Math.round(L / (hb * 2.1)) / 2); function strip(y0, y1, z, rv) { g.face([[-L / 2, y0, z], [L / 2, y0, z], [L / 2, y1, z], [-L / 2, y1, z]]); P.lat(g, rep, rv || .5); }
    g.mat(m).col(1); strip(0, hb, Z + .3); g.face([[-L / 2, 0, Z - .3], [L / 2, 0, Z - .3], [L / 2, 0, Z + .3], [-L / 2, 0, Z + .3]]); strip(hb * 1.02, hb * 1.45, Z + .42, .5); g.mat('wood').t = o.c1; g.face([[-L / 2, hb * 1.45, Z + .42], [L / 2, hb * 1.45, Z + .42], [L / 2, hb * 1.45, Z - .2], [-L / 2, hb * 1.45, Z - .2]]); g.face([[-L / 2, hb * 1.02, Z - .2], [L / 2, hb * 1.02, Z - .2], [L / 2, hb * 1.02, Z + .42], [-L / 2, hb * 1.02, Z + .42]]);
    /* 공포 뒤 벽 */ g.t = o.back || [.5, .2, .14]; g.face([[-X, hb * 1.45, Z + .02], [X, hb * 1.45, Z + .02], [X, o.h + .5, Z + .02], [-X, o.h + .5, Z + .02]]);
    var n = Math.round(2 * X / o.sp / g.q(1, 1, 2)), w = 2 * X / n; g.a = .92; for (i = 0; i <= n; i++) { if (k % 2 && (i === 0 || i === n)) continue; g.push().tr(-X + i * w, hb * 1.45, Z + .1); if (i === 0 || i === n) g.ry((i ? 1 : -1) * PI / 4).sc(1, 1, 1.35); P.bracket(g, Math.min(w * .96, o.sp * .96), o.h - hb * 1.45, d, o.c1, o.c2, o.c3); g.pop(); } g.a = 1; g.pop(); }); g.col(1);
};
/* 취두·용두: 옆모습을 두껍게 */
P.chiwen = function (g, h, fl) { var p = [[0, 0], [.5, 0], [.62, .18], [.56, .42], [.66, .6], [.62, .82], [.4, 1], [.2, .96], [.12, .8], [.3, .78], [.36, .66], [.18, .58], [0, .5], [-.14, .42], [-.2, .24], [-.1, .2], [-.16, .08]].map(function (q) { return [q[0] * h * fl, q[1] * h]; }); g.extrude(p, -h * .13, h * .13, h * .04); if (g.hi) [1, -1].forEach(function (s) { g.at(h * .2 * fl, h * .34, s * h * .13, 0, function (g) { g.sc(1, 1, s); g.extrude(ring(h * .1, 10), 0, h * .05, h * .02); }); }); };
/* 추녀마루 위 잡상 n 개 */
P.beasts = function (g, at, t0, t1, n, h) { for (var i = 0; i < n; i++) { var p = at(lerp(t1, t0, i / n)), q = at(lerp(t1, t0, i / n) - .02); g.push().tr(p[0], p[1], p[2]).ry(Math.atan2(p[0] - q[0], p[2] - q[2])); if (g.lod === 2) { g.pop(); continue; } g.lathe([[h * .22, 0], [h * .2, h * .12], [h * .15, h * .3], [h * .19, h * .55], [h * .1, h * .68], [h * .16, h * .82], [h * .08, h], [0.001, h * 1.04]], g.q(7, 4, 3), { rad: function (t) { return 1 + .25 * cos(t); } }); if (g.hi) g.cb(0, h * .68, h * .16, h * .12, h * .14, h * .2, .01); g.pop(); } };
})(typeof window !== 'undefined' ? window : globalThis);
