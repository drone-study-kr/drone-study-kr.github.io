/* USANNOTE · landmarks-3d v1.2.0
   Twenty low-poly landmark miniatures, built from code only (no model, texture or font files).
   Shared by every episode: no episode data in here.

   Classic script:  script src="landmarks-3d.js"      ->  window.USANNOTE_LANDMARKS
   ES module page:  import './landmarks-3d.js'        ->  the same global
   three.js is passed in by the host, so the page keeps a single copy:

     const LM   = USANNOTE_LANDMARKS;
     const data = await LM.load('assets/fx-modules/landmarks_data.json');
     const set  = LM.create(THREE, { data, lang: 'ko' });
     scene.add(set.group);
     set.placeOnGlobe({ radius: 1, scale: 0.1 });
     set.setYear(1238);                 // eased;  setYear(y, {immediate:true}) for capture
     set.update(dtSeconds);             // each frame; returns true while something still moves
     LM.createRenderer(THREE, canvas)   // preserveDrawingBuffer on, pixel ratio 1.5 at most on phones

   Axes: +Y up, +X east, +Z front. Globe axes match the site's sph(): lon 0 is +Z, lon 90E is +X.
   Years: negative = BC, there is no year 0. */
(function (root) {
'use strict';

/* ============================================================
   PALETTE  (gold family follows the site accent)
   ============================================================ */
var C = {
  ivory: [0.930, 0.870, 0.735], shade: [0.790, 0.700, 0.530], pale: [0.985, 0.950, 0.860],
  gold: [0.850, 0.640, 0.270], deep: [0.610, 0.415, 0.145], bronze: [0.300, 0.205, 0.095],
  dark: [0.085, 0.066, 0.045], water: [0.060, 0.125, 0.180], fire: [1.000, 0.700, 0.260]
};
var PI = Math.PI, TAU = PI * 2;
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
/* fixed pseudo-random, so every device builds the same mesh */
function rnd(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

/* ============================================================
   KIT  small mesh builder. Quads run counter-clockwise from outside.
   ============================================================ */
function Kit() { this.pos = []; this.nor = []; this.col = []; this.part = []; this.p = 0; this.m = [1,0,0,0, 0,1,0,0, 0,0,1,0]; }
var K = Kit.prototype;
/* run fn inside a moved / turned / scaled frame */
K.at = function (x, y, z, ry, s, fn) {
  var o = this.m, c = Math.cos(ry || 0), n = Math.sin(ry || 0), k = (typeof s === 'number') ? [s, s, s] : (s || [1, 1, 1]);
  var l = [c * k[0], 0, n * k[2], x, 0, k[1], 0, y, -n * k[0], 0, c * k[2], z], r = [];
  for (var i = 0; i < 3; i++) for (var j = 0; j < 4; j++)
    r[i * 4 + j] = o[i * 4] * l[j] + o[i * 4 + 1] * l[4 + j] + o[i * 4 + 2] * l[8 + j] + (j === 3 ? o[i * 4 + 3] : 0);
  this.m = r; fn.call(this, this); this.m = o; return this;
};
K.tri = function (a, b, c, col) {
  var m = this.m, v = [a, b, c].map(function (p) {
    return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  });
  var ux = v[1][0] - v[0][0], uy = v[1][1] - v[0][1], uz = v[1][2] - v[0][2], wx = v[2][0] - v[0][0], wy = v[2][1] - v[0][1], wz = v[2][2] - v[0][2];
  var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (l < 1e-9) return this;
  nx /= l; ny /= l; nz /= l;
  for (var i = 0; i < 3; i++) { this.pos.push(v[i][0], v[i][1], v[i][2]); this.nor.push(nx, ny, nz); this.col.push(col[0], col[1], col[2]); this.part.push(this.p); }
  return this;
};
K.quad = function (a, b, c, d, col) { return this.tri(a, b, c, col).tri(a, c, d, col); };
/* quad whose visible side must look along r */
K.quadN = function (a, b, c, d, r, col) {
  var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
  var s = (uy * wz - uz * wy) * r[0] + (uz * wx - ux * wz) * r[1] + (ux * wy - uy * wx) * r[2];
  return s >= 0 ? this.quad(a, b, c, d, col) : this.quad(a, d, c, b, col); /* same diagonal either way: the two sides of a curved sheet match */
};
/* thin sheet with real thickness (sail, wing, plate): the lit side looks along o, the back sits o behind it, and the four rims are closed */
K.sheet = function (a, b, c, d, o, col, back) {
  var f = [a, b, c, d], g = f.map(function (p) { return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; }), m = [0, 1, 2].map(function (i) { return (a[i] + b[i] + c[i] + d[i]) / 4; });
  this.quadN(a, b, c, d, o, col).quadN(g[0], g[1], g[2], g[3], [-o[0], -o[1], -o[2]], back || col);
  for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; this.quadN(f[i], f[j], g[j], g[i], [(f[i][0] + f[j][0]) / 2 - m[0], (f[i][1] + f[j][1]) / 2 - m[1], (f[i][2] + f[j][2]) / 2 - m[2]], back || col); }
  return this;
};
/* rectangular frustum standing on y */
K.frus = function (w0, d0, w1, d1, h, x, y, z, c, cap) {
  var p = [[-w0, d0], [w0, d0], [w0, -d0], [-w0, -d0]], q = [[-w1, d1], [w1, d1], [w1, -d1], [-w1, -d1]], A = [], B = [], i;
  for (i = 0; i < 4; i++) { A.push([x + p[i][0] / 2, y, z + p[i][1] / 2]); B.push([x + q[i][0] / 2, y + h, z + q[i][1] / 2]); }
  for (i = 0; i < 4; i++) this.quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], c);
  return this.quad(B[0], B[1], B[2], B[3], cap || c);
};
K.box = function (w, h, d, x, y, z, c, cap) { return this.frus(w, d, w, d, h, x, y, z, c, cap); };
/* body of revolution. o: rot, a0, a1 (partial), star (fold depth), cols (colour per band) */
K.lathe = function (prof, x, y, z, c, seg, o) {
  o = o || {}; var a0 = o.a0 == null ? (o.rot || 0) : o.a0, a1 = o.a1 == null ? a0 + TAU : o.a1, self = this;
  function P(j, i) { var a = a0 + (a1 - a0) * i / seg, r = prof[j][0] * (o.star && i % 2 ? 1 - o.star : 1); return [x + r * Math.sin(a), y + prof[j][1], z + r * Math.cos(a)]; }
  for (var j = 0; j < prof.length - 1; j++) for (var i = 0; i < seg; i++) self.quad(P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i), (o.cols && o.cols[j]) || c);
  /* an outline that stops at a width gets a lid, so nobody looks into a hollow shell. o.open keeps it open */
  var q = prof.length - 1, lid = (o.cols && o.cols[q - 1]) || c; if (!o.open && prof[q][0] > 1e-4) for (i = 0; i < seg; i++) self.tri(P(q, i), P(q, i + 1), [x, y + prof[q][1], z], lid);
  return this;
};
K.cyl = function (r0, r1, h, x, y, z, c, seg, o) { return this.lathe([[r0, 0], [r1, h], [0, h]], x, y, z, c, seg || 8, o); };
K.dome = function (r, h, x, y, z, c, seg, rings, o) {
  var p = [], n = rings || 4; for (var i = 0; i <= n; i++) { var a = PI / 2 * i / n; p.push([i === n ? 0 : r * Math.cos(a), h * Math.sin(a)]); }
  return this.lathe(p, x, y, z, c, seg || 12, o);
};
/* four-sided bar between two points */
K.beam = function (a, b, t, c, t2) {
  var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); if (l < 1e-6) return this;
  d = [d[0] / l, d[1] / l, d[2] / l]; var up = Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0];
  var s = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]], k = Math.sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]);
  s = [s[0] / k, s[1] / k, s[2] / k]; var v = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
  t2 = t2 == null ? t : t2;
  function R(p, w) { return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(function (q) { return [p[0] + (s[0] * q[0] + v[0] * q[1]) * w / 2, p[1] + (s[1] * q[0] + v[1] * q[1]) * w / 2, p[2] + (s[2] * q[0] + v[2] * q[1]) * w / 2]; }); }
  var A = R(a, t), B = R(b, t2);
  for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; this.quadN(A[i], A[j], B[j], B[i], [(A[i][0] + A[j][0]) / 2 - a[0], (A[i][1] + A[j][1]) / 2 - a[1], (A[i][2] + A[j][2]) / 2 - a[2]], c); }
  /* both cut ends are closed */
  this.quadN(A[0], A[1], A[2], A[3], [-d[0], -d[1], -d[2]], c).quadN(B[0], B[1], B[2], B[3], d, c);
  return this;
};
/* gable: ridge runs along z */
K.gable = function (w, h, d, x, y, z, c, end) {
  var a = [x - w / 2, y, z + d / 2], b = [x + w / 2, y, z + d / 2], t = [x, y + h, z + d / 2], a2 = [x - w / 2, y, z - d / 2], b2 = [x + w / 2, y, z - d / 2], t2 = [x, y + h, z - d / 2];
  return this.quad(b, b2, t2, t, c).quad(a2, a, t, t2, c).tri(a, b, t, end || c).tri(b2, a2, t2, end || c);
};
/* wall from A to B (A is left seen from outside) with one arched opening
   o: w opening share, top apex height, pointed, dep, back, flat (no arch) */
K.bay = function (A, B, y, h, o, c) {
  var ux = B[0] - A[0], uz = B[1] - A[1], L = Math.sqrt(ux * ux + uz * uz); ux /= L; uz /= L;
  var nx = -uz, nz = ux, ow = L * o.w, s0 = (L - ow) / 2, s1 = s0 + ow, ha = h * o.top, hs = o.flat ? ha : Math.max(ha - ow * (o.pointed ? .72 : .5), 0), dep = o.dep || 0, self = this, n = o.n || 4, arc = [], i;
  function P(s, t, k) { return [A[0] + ux * s - nx * (k || 0), y + t, A[1] + uz * s - nz * (k || 0)]; }
  for (i = 0; i <= n; i++) {
    var q = i / n, s, f;
    if (o.flat) { s = s0 + ow * q; f = 1; }
    else if (o.pointed) { s = s0 + ow * q; var e = 1 - Math.abs(q * 2 - 1); f = 1 - Math.pow(1 - e, 1.8) * .72 - .28 * (1 - e); }
    else { s = s0 + ow / 2 - ow / 2 * Math.cos(PI * q); f = Math.sin(PI * q); }
    arc.push([s, hs + (ha - hs) * f]);
  }
  self.quad(P(0, 0), P(s0, 0), P(s0, h), P(0, h), c).quad(P(s1, 0), P(L, 0), P(L, h), P(s1, h), c);
  for (i = 0; i < n; i++) self.quad(P(arc[i][0], arc[i][1]), P(arc[i + 1][0], arc[i + 1][1]), P(arc[i + 1][0], h), P(arc[i][0], h), c);
  if (dep) {
    var j = mixc(c, C.dark, .35);
    self.quadN(P(s0, 0), P(s0, 0, dep), P(s0, hs, dep), P(s0, hs), [ux, 0, uz], j).quadN(P(s1, 0), P(s1, 0, dep), P(s1, hs, dep), P(s1, hs), [-ux, 0, -uz], j);
    if (y > .05) self.quadN(P(s0, 0), P(s1, 0), P(s1, 0, dep), P(s0, 0, dep), [0, 1, 0], j); /* sill of an upper opening */
    for (i = 0; i < n; i++) self.quadN(P(arc[i][0], arc[i][1]), P(arc[i + 1][0], arc[i + 1][1]), P(arc[i + 1][0], arc[i + 1][1], dep), P(arc[i][0], arc[i][1], dep), [0, -1, 0], j);
  }
  /* cheek: how far the panel stands proud of the wall behind. Closes its two sides and its top */
  if (o.cheek) { var q0 = o.cheek; self.quadN(P(0, 0), P(0, 0, q0), P(0, h, q0), P(0, h), [-ux, 0, -uz], c).quadN(P(L, 0), P(L, 0, q0), P(L, h, q0), P(L, h), [ux, 0, uz], c).quadN(P(0, h), P(L, h), P(L, h, q0), P(0, h, q0), [0, 1, 0], c); }
  if (o.back !== null) self.quad(P(s0, 0, dep), P(s1, 0, dep), P(s1, ha, dep), P(s0, ha, dep), o.back || C.dark);
  return this;
};
/* East Asian roof skirt: concave slope, corners lifted. (w,d) eaves -> (wt,dt) top */
K.eaves = function (w, d, wt, dt, h, x, y, z, o) {
  o = o || {}; var R = o.rings || 3, S = o.seg || 4, lift = o.lift == null ? h * .35 : o.lift, c = o.c || C.gold, self = this, th = o.th || .012, pw = o.pow || 1.45;
  function P(k, s, i) {
    var t = -1 + 2 * i / S, hx = lerp(w, wt, k) / 2, hz = lerp(d, dt, k) / 2, up = lift * Math.pow(Math.abs(t), 3) * (1 - k) * (1 - k), ex = 1 + .035 * Math.pow(Math.abs(t), 4) * (1 - k);
    hx *= ex; hz *= ex; var q = [[t * hx, hz], [hx, -t * hz], [-t * hx, -hz], [-hx, t * hz]][s];
    return [x + q[0], y + h * Math.pow(k, pw) + up, z + q[1]];
  }
  for (var s = 0; s < 4; s++) {
    for (var r = 0; r < R; r++) for (var i = 0; i < S; i++) self.quad(P(r / R, s, i), P(r / R, s, i + 1), P((r + 1) / R, s, i + 1), P((r + 1) / R, s, i), c);
    for (i = 0; i < S; i++) {
      var a = P(0, s, i), b = P(0, s, i + 1), a2 = [a[0], a[1] - th, a[2]], b2 = [b[0], b[1] - th, b[2]];
      self.quad(a2, b2, b, a, o.edge || C.deep);
      var e = [x + (a[0] - x) * .66, y - th * .2, z + (a[2] - z) * .66], f = [x + (b[0] - x) * .66, y - th * .2, z + (b[2] - z) * .66];
      self.quadN(a2, b2, f, e, [0, -1, 0], o.under || C.bronze);
    }
    if (!s && wt > 1e-4 && dt > 1e-4) self.quad([x - wt / 2, y + h, z + dt / 2], [x + wt / 2, y + h, z + dt / 2], [x + wt / 2, y + h, z - dt / 2], [x - wt / 2, y + h, z - dt / 2], c); /* lid */
    if (o.hip !== false) for (r = 0; r < R; r++) { var u = P(r / R, s, S), v = P((r + 1) / R, s, S); self.beam([u[0], u[1] + th * .5, u[2]], [v[0], v[1] + th * .5, v[2]], th * 1.5, o.ridge || C.ivory); }
  }
  return this;
};
/* upper part of a hip-and-gable roof, ridge along x */
K.gableTop = function (w, d, h, x, y, z, c) {
  var n = 3, i, e = w * .53, self = this;
  function P(k, sx, sz) { return [x + sx * e, y + h * Math.pow(k, 1.25), z + sz * d / 2 * (1 - k)]; }
  for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n; self.quad(P(a, -1, 1), P(a, 1, 1), P(b, 1, 1), P(b, -1, 1), c).quad(P(a, 1, -1), P(a, -1, -1), P(b, -1, -1), P(b, 1, -1), c); [1, -1].forEach(function (s) { [1, -1].forEach(function (t) { var u = function (k, e2) { var p = P(k, s, t); if (e2) p[0] = x + s * w / 2; p[1] -= .002; return p; }; self.quadN(u(a), u(b), u(b, 1), u(a, 1), [0, -1, 0], C.bronze); }); }); } /* underside of the overhang */
  [1, -1].forEach(function (s) { for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n, q = function (k, sz) { var p = P(k, s, sz); p[0] = x + s * w / 2; return p; }; self.quadN(q(a, 1), q(a, -1), q(b, -1), q(b, 1), [s, 0, 0], C.shade); } });
  return this;
};
K.ridge = function (len, t, x, y, z, c) { var s = this; s.box(len, t, t * .8, x, y, z, c || C.ivory); [-1, 1].forEach(function (k) { s.frus(t * 1.5, t, t * .6, t * .8, t * 2.4, x + k * len / 2, y, z, c || C.ivory); }); return s; };
/* round terrain patch from a height function */
K.land = function (H, rad, rings, seg, colf) {
  var s = this; function P(r, i) { var a = i / seg * TAU + (r % 2 ? PI / seg : 0), q = rad * r / rings, x = q * Math.sin(a), z = q * Math.cos(a); return [x, H(x, z), z]; }
  for (var i = 0; i < seg; i++) { var o = P(0, 0), a1 = P(1, i), b1 = P(1, i + 1); s.tri(o, a1, b1, colf((o[1] + a1[1] + b1[1]) / 3)); }
  for (var r = 1; r < rings; r++) for (i = 0; i < seg; i++) {
    var a = P(r, i), b = P(r, i + 1), c = P(r + 1, i), d = P(r + 1, i + 1), col = colf((a[1] + b[1] + c[1] + d[1]) / 4 + (rnd(r * 31 + i) - .5) * .03);
    if (r % 2) s.tri(a, d, b, col).tri(a, c, d, col); else s.tri(a, c, b, col).tri(b, c, d, col);
  }
  return s;
};

/* ============================================================
   BUILDERS  one function per landmark; any size, scaled to the plinth later
   ============================================================ */
var B = {};

B['giza-pyramids'] = function (k) {
  function pyr(x, z, w, h, n, cap) {
    for (var i = 0; i < n; i++) { var a = 1 - i / n, b = 1 - (i + 1) / n, top = i === n - 1; k.frus(w * a, w * a, w * (top ? 0 : b + .018), w * (top ? 0 : b + .018), h / n, x, h * i / n, z, top || cap && i > n - 3 ? (top ? C.gold : C.pale) : i % 2 ? C.shade : C.ivory); }
  }
  pyr(.20, -.02, .62, .42, 11); pyr(-.28, -.30, .56, .405, 11, 1); pyr(-.62, -.50, .29, .19, 7);
  /* sphinx */
  k.box(.075, .05, .20, .02, 0, .47, C.gold); k.box(.022, .022, .11, -.022, 0, .60, C.gold); k.box(.022, .022, .11, .062, 0, .60, C.gold);
  k.frus(.075, .05, .055, .04, .055, .02, .05, .545, C.deep); k.box(.042, .05, .04, .02, .062, .562, C.gold);
};

B['parthenon'] = function (k) {
  var W = .62, D = 1.16, i, h = .235, y = .066;
  for (i = 0; i < 3; i++) k.box(W + .13 - i * .035, .022, D + .13 - i * .035, 0, i * .022, 0, i % 2 ? C.shade : C.ivory);
  function col(x, z) { k.lathe([[.0235, 0], [.0185, h]], x, y, z, C.pale, 7).box(.05, .014, .05, x, y + h, z, C.ivory); }
  for (i = 0; i < 8; i++) { var x = lerp(-W / 2 + .03, W / 2 - .03, i / 7); col(x, D / 2 - .03); col(x, -D / 2 + .03); }
  for (i = 1; i < 14; i++) { var z = lerp(-D / 2 + .03, D / 2 - .03, i / 14); col(W / 2 - .03, z); col(-W / 2 + .03, z); }
  k.box(W * .62, h, D * .74, 0, y, 0, C.shade); k.box(.12, h * .78, .004, 0, y, D * .37 + .002, C.dark);
  k.box(W + .012, .034, D + .012, 0, y + h + .014, 0, C.ivory); k.box(W + .02, .026, D + .02, 0, y + h + .048, 0, C.gold);
  k.gable(W + .06, .118, D + .05, 0, y + h + .074, 0, C.gold, C.deep);
  k.gable(W - .06, .088, .004, 0, y + h + .080, D / 2 + .028, C.ivory, C.ivory);
  k.frus(.03, .02, .008, .008, .045, 0, y + h + .19, D / 2 + .01, C.pale);
};

B['alexandria-lighthouse'] = function (k) {
  k.cyl(.47, .42, .05, 0, 0, 0, C.shade, 11, { rot: .2 });
  k.box(.60, .085, .60, 0, .05, 0, C.ivory); k.box(.55, .01, .55, 0, .135, 0, C.shade);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { k.box(.075, .13, .075, q[0] * .28, .05, q[1] * .28, C.ivory).box(.09, .014, .09, q[0] * .28, .18, q[1] * .28, C.gold); });
  k.frus(.27, .27, .205, .205, .56, 0, .14, 0, C.pale);
  for (var i = 0; i < 5; i++) for (var s = 0; s < 4; s++) k.at(0, .14, 0, s * PI / 2, 1, function () { var w = lerp(.27, .205, (i + .5) / 5) / 2 + .002; k.box(.018, .045, .006, -.035, .06 + i * .1, w, C.dark).box(.018, .045, .006, .035, .06 + i * .1, w, C.dark); });
  k.box(.075, .1, .01, 0, .14, .134, C.bronze);
  k.box(.245, .024, .245, 0, .70, 0, C.gold);
  k.lathe([[.088, 0], [.072, .24], [.092, .25], [.092, .268], [0, .268]], 0, .724, 0, C.ivory, 8, { rot: PI / 8, cols: [C.ivory, C.gold, C.gold, C.gold] });
  k.cyl(.052, .046, .12, 0, .992, 0, C.pale, 10); k.cyl(.062, .062, .012, 0, 1.112, 0, C.gold, 10);
  for (i = 0; i < 6; i++) { var a = i / 6 * TAU; k.beam([.042 * Math.sin(a), 1.124, .042 * Math.cos(a)], [.042 * Math.sin(a), 1.19, .042 * Math.cos(a)], .011, C.ivory); }
  k.lathe([[.022, 0], [.027, .02], [0, .062]], 0, 1.124, 0, C.fire, 6);
  k.cyl(.058, .012, .045, 0, 1.19, 0, C.gold, 10); k.frus(.022, .018, .012, .012, .055, 0, 1.235, 0, C.gold); k.box(.014, .016, .014, 0, 1.29, 0, C.gold);
};

B['great-wall'] = function (k) {
  function zc(x) { return .15 * Math.sin(x * 5.2 + .4) - .02; }
  function hr(x) { return .175 + .080 * Math.sin(x * 4.4 + 1.1) + .035 * Math.sin(x * 9.5); }
  function H(x, z) { var r = Math.sqrt(x * x + z * z) / .6, f = 1 - Math.pow(Math.min(r, 1), 5), q = (z - zc(x)) / .19; return Math.max(0, (hr(x) * Math.exp(-q * q) + .05 * Math.sin(x * 11) * Math.sin(z * 9)) * f); }
  k.land(H, .6, 9, 26, function (h) { return h > .17 ? mixc(C.deep, C.shade, .30) : h > .08 ? mixc(C.deep, C.bronze, .30) : mixc(C.deep, C.bronze, .62); });
  var n = 30, x0 = -.53, x1 = .53, w = .050, i, pts = [];
  for (i = 0; i <= n; i++) { var x = lerp(x0, x1, i / n), z = zc(x), y = H(x, z) + .088, dx = .01, dz = zc(x + dx) - zc(x), l = Math.sqrt(dx * dx + dz * dz); pts.push({ x: x, z: z, y: y, n: [-dz / l, dx / l] }); }
  function P(q, s, dy) { return [q.x + q.n[0] * s, q.y + dy, q.z + q.n[1] * s]; }
  function F(q, s) { var p = P(q, s, -.17); p[1] = Math.max(p[1], 0); return p; } /* foot of the wall: never below the ground */
  for (i = 0; i < n; i++) {
    var a = pts[i], b = pts[i + 1];
    k.quadN(F(a, w), F(b, w), P(b, w, 0), P(a, w, 0), [a.n[0], 0, a.n[1]], C.ivory).quadN(F(a, -w), F(b, -w), P(b, -w, 0), P(a, -w, 0), [-a.n[0], 0, -a.n[1]], C.ivory);
    k.quadN(P(a, w, 0), P(b, w, 0), P(b, -w, 0), P(a, -w, 0), [0, 1, 0], C.shade);
    [w, -w].forEach(function (s) { var m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }; k.at(m.x + a.n[0] * s, m.y - .004, m.z + a.n[1] * s, Math.atan2(a.n[0], a.n[1]), 1, function () { k.box(.020, .028, .011, 0, 0, 0, C.pale); }); });
  }
  [[pts[0], -1], [pts[n], 1]].forEach(function (e) { k.quadN(F(e[0], w), F(e[0], -w), P(e[0], -w, 0), P(e[0], w, 0), [e[1], 0, 0], C.ivory); }); /* cut ends of the wall */
  [3, 14, 25].forEach(function (i, j) {
    var q = pts[i]; k.at(q.x, q.y - .11, q.z, Math.atan2(q.n[0], q.n[1]), j === 1 ? 1.25 : 1.12, function () {
      k.frus(.150, .140, .134, .124, .185, 0, 0, 0, C.ivory); k.box(.148, .012, .138, 0, .185, 0, C.gold);
      for (var s = 0; s < 4; s++) k.at(0, 0, 0, s * PI / 2, 1, function () { for (var u = -1; u < 2; u++) k.box(.020, .034, .006, u * .036, .118, s % 2 ? .068 : .064, C.dark); for (u = -2; u < 3; u++) k.box(.018, .022, .012, u * .031, .197, s % 2 ? .066 : .060, C.pale); });
      if (j === 1) { k.box(.082, .045, .062, 0, .197, 0, C.shade); k.gable(.07, .035, .10, 0, .242, 0, C.gold); }
    });
  });
};

B['terracotta-army'] = function (k) {
  var W = 1.08, D = .92, i, r;
  k.box(W, .02, D, 0, 0, 0, C.deep);
  k.box(W, .15, .05, 0, 0, -D / 2, C.shade); for (i = 0; i < 5; i++) k.box(.045, .125, D, lerp(-W / 2 + .02, W / 2 - .02, i / 4), 0, 0, C.shade, C.ivory);
  function man(x, z, t) {
    k.at(x, .02, z, (rnd(t) - .5) * .16, 1.12 + rnd(t + 9) * .1, function () {
      var a = t % 3 ? C.ivory : C.gold, b = t % 3 ? C.shade : C.deep;
      k.box(.034, .034, .018, 0, 0, 0, b);
      k.lathe([[.030, .032], [.023, .075], [.026, .112], [.010, .124]], 0, 0, 0, a, 5);
      k.beam([-.027, .112, 0], [-.031, .060, .014], .013, b).beam([.027, .112, 0], [.031, .060, .014], .013, b);
      k.lathe([[.009, .118], [.0140, .136], [0, .162]], 0, 0, 0, C.pale, 5); k.box(.009, .014, .010, .004, .152, -.004, C.deep);
    });
  }
  function horse(x, z) {
    k.at(x, .02, z, 0, 1.35, function () {
      k.box(.034, .036, .098, 0, .048, 0, C.gold); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { k.box(.010, .050, .012, q[0] * .011, 0, q[1] * .040, C.deep); });
      k.beam([0, .070, .042], [0, .118, .066], .030, C.gold, .022).beam([0, .120, .058], [0, .102, .098], .022, C.gold, .014); k.beam([0, .08, -.048], [0, .04, -.062], .010, C.deep);
    });
  }
  for (i = 0; i < 4; i++) { var cx = lerp(-W / 2 + .02, W / 2 - .02, (i + .5) / 4); for (r = 0; r < 6; r++) for (var c = -1; c < 2; c++) { if (i === 1 && (r === 1 || r === 2)) continue; man(cx + c * .068, D / 2 - .085 - r * .138, i * 40 + r * 5 + c + 3); } if (i === 1) { horse(cx - .055, D / 2 - .30); horse(cx + .055, D / 2 - .30); } }
};

B['petra'] = function (k) {
  /* cliff: jagged blocks around a cut front */
  function rock(x, z, w, d, h, s) {
    var n = 6, m = 9;
    function P(j, i) { i %= m; var t = j / n, a = i / m * TAU + .3, e = 1 + (rnd(s + i * 5.3 + j * 11.7) - .5) * .30, q = Math.pow(1 - t * .42, .8) * e, sq = 1 / Math.pow(Math.pow(Math.abs(Math.sin(a)), 4) + Math.pow(Math.abs(Math.cos(a)), 4), .25); return [x + w / 2 * Math.sin(a) * sq * q, h * (t + (j && j < n ? (rnd(s + i * 3.1 + j * 7) - .5) * .09 : j ? (rnd(s + i * 2.7) - .5) * .13 : 0)), z + d / 2 * Math.cos(a) * sq * q]; }
    for (var j = 0; j < n; j++) for (var i = 0; i < m; i++) { var c = mixc(C.deep, C.shade, clamp(.10 + (j % 2) * .20 + rnd(s + j * 9 + i) * .28, 0, 1)); k.tri(P(j, i), P(j, i + 1), P(j + 1, i + 1), c).tri(P(j, i), P(j + 1, i + 1), P(j + 1, i), c); }
    for (i = 0; i < m; i++) k.tri([x, h * 1.03, z], P(n, i), P(n, i + 1), mixc(C.deep, C.shade, .5));
  }
  rock(-.53, -.08, .40, .60, 1.12, 1); rock(.53, -.08, .40, .60, 1.02, 21); rock(-.24, -.34, .66, .42, 1.34, 51); rock(.26, -.34, .62, .42, 1.24, 71);
  k.box(.72, 1.0, .10, 0, 0, -.10, mixc(C.shade, C.deep, .35)); k.box(.80, .035, .36, 0, 0, .06, C.shade); k.box(.70, .02, .30, 0, .035, .05, C.ivory);
  var y = .055, h = .33;
  function col(x, z, y, h, r) { k.box(r * 2.9, .016, r * 2.9, x, y, z, C.ivory).lathe([[r, .016], [r * .86, h - .035], [r * 1.5, h]], x, y, z, C.pale, 8, { cols: [C.pale, C.gold] }); }
  [-.285, -.185, -.085, .085, .185, .285].forEach(function (x) { col(x, .07, y, h, .023); });
  k.box(.16, .27, .006, 0, y, -.046, C.dark); k.box(.20, .29, .003, 0, y, -.0485, C.gold); k.box(.07, .16, .006, -.235, y, -.046, C.bronze); k.box(.07, .16, .006, .235, y, -.046, C.bronze);
  k.box(.66, .045, .17, 0, y + h, .02, C.ivory); k.box(.68, .014, .19, 0, y + h + .045, .02, C.gold);
  k.gable(.42, .062, .17, 0, y + h + .059, .02, C.gold, C.ivory); k.box(.68, .05, .13, 0, y + h + .059, 0, C.ivory);
  var y2 = y + h + .115, h2 = .24;
  [-.285, -.195, .195, .285].forEach(function (x) { col(x, .045, y2, h2, .019); });
  [-1, 1].forEach(function (s) {
    k.box(.15, h2, .05, s * .24, y2, -.02, C.shade); k.box(.155, .032, .13, s * .24, y2 + h2, .01, C.ivory); k.box(.165, .010, .145, s * .24, y2 + h2 + .032, .01, C.gold);
    var a = y2 + h2 + .042, o = s * .322, q = s * .158; /* half pediment */
    k.quadN([o, a, .08], [q, a, .08], [q, a + .072, .08], [o, a + .004, .08], [0, 0, 1], C.ivory).quadN([o, a + .004, .085], [q, a + .072, .085], [q, a + .072, -.05], [o, a + .004, -.05], [0, 1, 0], C.gold).quadN([q, a, .08], [q, a, -.05], [q, a + .072, -.05], [q, a + .072, .08], [-s, 0, 0], C.shade);
  });
  k.cyl(.062, .062, h2, 0, y2, .02, C.shade, 10); for (var i = 0; i < 7; i++) { var t = -PI / 2 + i / 6 * PI; col(.088 * Math.sin(t), .02 + .088 * Math.cos(t), y2, h2, .012); }
  k.cyl(.112, .112, .030, 0, y2 + h2, .02, C.ivory, 12); k.cyl(.118, .118, .010, 0, y2 + h2 + .03, .02, C.gold, 12);
  k.cyl(.108, .026, .088, 0, y2 + h2 + .04, .02, C.gold, 12); k.lathe([[.018, 0], [.014, .018], [.034, .040], [.030, .062], [.012, .074], [.016, .086], [0, .096]], 0, y2 + h2 + .128, .02, C.pale, 8);
};

B['colosseum'] = function (k) {
  var n = 40, i, s, rx = .60, rz = .50, fh = .118;
  function E(i, f) { var a = i / n * TAU; return [rx * f * Math.sin(a), rz * f * Math.cos(a)]; }
  k.at(0, 0, 0, 0, [rx, 1, rz], function () { k.lathe([[1.06, 0], [1.06, .018], [0, .018]], 0, 0, 0, C.shade, 32); });
  function tall(i) { return i >= 12 && i < 35; }          /* the surviving outer ring */
  for (i = 0; i < n; i++) {
    var f = tall(i) ? 1 : .86, top = tall(i) ? 3 : 2, g = f - .115;
    for (s = 0; s < top; s++) { k.bay(E(i, f), E(i + 1, f), .018 + s * fh, fh - .016, { w: .56, top: .84, dep: .022, n: 3 }, s % 2 ? C.ivory : C.pale); k.bay(E(i, f + .012), E(i + 1, f + .012), .018 + s * fh + fh - .016, .016, { w: .01, top: .01, flat: 1, n: 1, back: null }, C.gold); [0, 1].forEach(function (u) { var yy = .018 + s * fh + fh - .016 + u * .016, a = E(i, f), b = E(i + 1, f), c = E(i + 1, f + .012), d = E(i, f + .012); k.quadN([a[0], yy, a[1]], [b[0], yy, b[1]], [c[0], yy, c[1]], [d[0], yy, d[1]], [0, u ? 1 : -1, 0], C.gold); }); }
    var y = .018 + top * fh, A = E(i, f), D = E(i + 1, f), G = E(i, g), F = E(i + 1, g);
    if (tall(i)) { k.quad([A[0], y, A[1]], [D[0], y, D[1]], [D[0], y + .10, D[1]], [A[0], y + .10, A[1]], C.ivory); if (i % 2) { var m = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2]; k.at(m[0], y + .036, m[1], Math.atan2(m[0] / rx / rx, m[1] / rz / rz), 1, function () { k.box(.022, .028, .006, 0, 0, .002, C.dark); }); } y += .10; }
    k.quadN([A[0], y, A[1]], [D[0], y, D[1]], [F[0], y, F[1]], [G[0], y, G[1]], [0, 1, 0], C.gold);
    k.quadN([G[0], .2, G[1]], [F[0], .2, F[1]], [F[0], y, F[1]], [G[0], y, G[1]], [-G[0], 0, -G[1]], C.shade);
    if (g > .8) { var s0 = E(i, .80), s1 = E(i + 1, .80); k.quadN([G[0], .2, G[1]], [F[0], .2, F[1]], [s1[0], .235, s1[1]], [s0[0], .235, s0[1]], [0, 1, 0], C.shade); } /* walkway between the seats and the outer ring */
    if (tall(i) !== tall((i + n - 1) % n)) { var hi = .018 + 3 * fh + .10, In = E(i, .74), d = tall(i) ? -1 : 1, tx = Math.cos(i / n * TAU), tz = -Math.sin(i / n * TAU); A = E(i, 1); k.quadN([A[0], .018, A[1]], [In[0], .018, In[1]], [In[0], hi - .16, In[1]], [A[0], hi, A[1]], [tx * d, 0, tz * d], C.shade); var bk = function (p, y) { return [p[0] - tx * d * .03, y, p[1] - tz * d * .03]; }; k.quadN(bk(A, .018), bk(In, .018), bk(In, hi - .16), bk(A, hi), [-tx * d, 0, -tz * d], C.shade).quadN([In[0], hi - .16, In[1]], [A[0], hi, A[1]], bk(A, hi), bk(In, hi - .16), [0, 1, 0], C.gold).quadN([In[0], .018, In[1]], [In[0], hi - .16, In[1]], bk(In, hi - .16), bk(In, .018), [-In[0], 0, -In[1]], C.shade).quadN([A[0], .018, A[1]], [A[0], hi, A[1]], bk(A, hi), bk(A, .018), [A[0], 0, A[1]], C.ivory); var Gi = E(i, .885), Ao = E(i, 1.012); k.quadN([A[0], .018, A[1]], [Gi[0], .018, Gi[1]], [Gi[0], hi, Gi[1]], [A[0], hi, A[1]], [tx * d, 0, tz * d], C.shade); for (s = 0; s < 3; s++) { var b0 = .018 + s * fh + fh - .016; k.quadN([A[0], b0, A[1]], [Ao[0], b0, Ao[1]], [Ao[0], b0 + .016, Ao[1]], [A[0], b0 + .016, A[1]], [tx * d, 0, tz * d], C.gold); } }
  }
  /* seating and arena */
  k.at(0, 0, 0, 0, [rx, 1, rz], function () { var p = [], cs = []; for (var j = 0; j < 7; j++) { var r = .80 - j * .055, y = .235 - j * .030; p.push([r, y], [r - .055, y]); cs.push(j % 2 ? C.ivory : C.pale, C.shade); } p.push([.415, .02], [0, .02]); cs.push(C.shade, C.deep); k.lathe(p, 0, 0, 0, C.ivory, 28, { cols: cs }); });
  for (i = -3; i < 4; i++) { var L = .40 * Math.sqrt(1 - Math.pow(i / 4.6, 2)); k.box(L, .03, .010, 0, .02, i * .046, C.ivory, C.gold); }
};

B['pantheon'] = function (k) {
  var i, y = .02, H = .40;
  k.cyl(.44, .44, .02, 0, 0, -.16, C.shade, 28); k.lathe([[.40, 0], [.40, .13], [.412, .13], [.412, .145], [.40, .145], [.40, .27], [.412, .27], [.412, .285], [.40, .285], [.40, H], [.418, H], [.418, H + .018], [.375, H + .018]], 0, y, -.16, C.ivory, 28, { cols: [C.ivory, C.gold, C.gold, C.gold, C.ivory, C.gold, C.gold, C.gold, C.pale, C.gold, C.gold, C.gold] });
  var p = [], cs = []; for (i = 0; i < 5; i++) { p.push([.375 - i * .024, H + .018 + i * .020], [.375 - i * .024, H + .038 + i * .020]); cs.push(C.shade, C.gold); }
  for (i = 0; i <= 5; i++) { var a = lerp(.42, 1.40, i / 5); p.push([.302 * Math.cos(a) / Math.cos(.42) * .93, H + .118 + .170 * (Math.sin(a) - Math.sin(.42)) / (1 - Math.sin(.42)) * .96]); cs.push(i % 2 ? C.gold : mixc(C.gold, C.ivory, .35)); }
  p.push([0, H + .272]); cs.pop(); cs.push(C.dark); k.lathe(p, 0, y, -.16, C.gold, 28, { cols: cs });
  k.box(.60, .43, .17, 0, y, .20, C.ivory); k.box(.62, .014, .19, 0, y + .43, .20, C.gold);
  k.box(.66, .02, .36, 0, 0, .42, C.shade); k.box(.60, .30, .03, 0, y, .295, C.shade); k.box(.13, .24, .004, 0, y, .312, C.dark);
  function col(x, z) { k.box(.050, .012, .050, x, y, z, C.ivory).lathe([[.0215, .012], [.0185, .265], [.030, .292]], x, y, z, C.pale, 8, { cols: [C.pale, C.gold] }); }
  for (i = 0; i < 8; i++) col(lerp(-.275, .275, i / 7), .565); [0, 2, 5, 7].forEach(function (j) { col(lerp(-.275, .275, j / 7), .475); col(lerp(-.275, .275, j / 7), .385); });
  k.box(.62, .045, .32, 0, y + .292, .435, C.ivory); k.box(.64, .012, .34, 0, y + .337, .435, C.gold);
  k.gable(.66, .142, .35, 0, y + .349, .435, C.gold, C.deep); k.gable(.54, .108, .004, 0, y + .358, .611, C.ivory, C.ivory);
};

B['hagia-sophia'] = function (k) {
  var i, y = .02;
  k.box(1.04, .02, .94, 0, 0, 0, C.shade); k.box(.86, .21, .76, 0, y, 0, C.shade, C.gold); k.box(.60, .33, .72, 0, y, 0, C.ivory, C.gold); k.box(.86, .27, .34, 0, y, 0, C.ivory, C.gold);
  for (i = 0; i < 4; i++) k.at(0, y, 0, i * PI / 2, 1, function () { var d = i % 2 ? .43 : .38, w = i % 2 ? .115 : .13; for (var j = -2; j < 3; j++) k.bay([j * w - .045, d + .002], [j * w + .045, d + .002], .04, .14, { w: .62, top: .82, n: 3 }, C.ivory); });
  k.box(.50, .47, .50, 0, y, 0, C.ivory, C.gold);
  [-1, 1].forEach(function (s) {
    k.bay([-.20 * s, .252 * s], [.20 * s, .252 * s], y + .30, .17, { w: .82, top: .92, n: 6, back: C.shade }, C.pale); for (var r = 0; r < 2; r++) for (i = -2; i < 3; i++) if (!(r && Math.abs(i) > 1)) k.box(.026, .038, .004, i * .055, y + .325 + r * .058, s * .254, C.dark);
    [-.225, .225].forEach(function (x) { k.frus(.095, .23, .085, .10, .44, x, y, s * .34, C.ivory, C.gold); });
    /* half domes east and west, with small exedrae */
    k.at(s * .245, y + .27, 0, s * PI / 2, 1, function () { k.dome(.215, .185, 0, 0, 0, C.gold, 10, 4, { a0: -PI / 2, a1: PI / 2 }); k.lathe([[.222, -.04], [.222, 0], [.21, 0]], 0, 0, 0, C.pale, 10, { a0: -PI / 2, a1: PI / 2 }); [-1, 1].forEach(function (t) { k.dome(.10, .10, t * .155, -.06, .12, C.gold, 8, 3); }); });
  });
  k.cyl(.232, .232, .022, 0, y + .47, 0, C.gold, 20); k.cyl(.212, .212, .062, 0, y + .49, 0, C.pale, 20);
  for (i = 0; i < 20; i++) { var a = (i + .5) / 20 * TAU; k.at(.212 * Math.sin(a), y + .492, .212 * Math.cos(a), a, 1, function () { k.box(.020, .046, .005, 0, 0, 0, C.dark); }); k.at(.222 * Math.sin(a + PI / 20), y + .49, .222 * Math.cos(a + PI / 20), a + PI / 20, 1, function () { k.frus(.014, .030, .012, .012, .070, 0, 0, 0, C.ivory); }); }
  k.dome(.215, .165, 0, y + .55, 0, C.gold, 20, 5); k.lathe([[.012, 0], [.006, .03], [.013, .042], [0, .085]], 0, y + .712, 0, C.pale, 6);
  /* minarets are later than the church: separate part, raised by addons[] */
  k.p = 2; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var x = q[0] * .485, z = q[1] * .435; k.box(.082, .17, .082, x, y, z, C.ivory); k.cyl(.031, .027, .50, x, y + .17, z, C.pale, 9); k.cyl(.030, .044, .022, x, y + .52, z, C.gold, 9); k.cyl(.022, .021, .10, x, y + .67, z, C.pale, 9); k.cyl(.028, 0, .145, x, y + .77, z, C.gold, 9); }); k.p = 0;
};

B['hwangnyongsa-pagoda'] = function (k) {
  var i, y = .075; k.box(.80, .035, .80, 0, 0, 0, C.shade, C.ivory); k.box(.68, .04, .68, 0, .035, 0, C.ivory); for (i = 0; i < 4; i++) k.at(0, 0, 0, i * PI / 2, 1, function () { k.frus(.12, .10, .12, .02, .075, 0, 0, .37, C.shade); });
  for (i = 0; i < 9; i++) {
    var t = i / 8, w = lerp(.47, .245, t), h = lerp(.076, .055, t), e = w + lerp(.21, .15, t), rh = lerp(.050, .038, t);
    k.box(w, h, w, 0, y, 0, C.bronze);
    for (var s = 0; s < 4; s++) k.at(0, y, 0, s * PI / 2, 1, function () { var nb = i < 4 ? 6 : 5; for (var j = 0; j < nb; j++) k.box(.013, h, .010, lerp(-w / 2, w / 2, j / (nb - 1)), 0, w / 2, C.ivory); if (i) k.box(w + .05, .010, .006, 0, .014, w / 2 + .022, C.gold); });
    k.box(w + .05, .012, w + .05, 0, y + h - .010, 0, C.ivory);
    k.eaves(e, e, w * .80, w * .80, rh, 0, y + h + .004, 0, { rings: 2, lift: .024, th: .010, seg: 4 }); y += h + rh * .80;
  }
  k.eaves(.36, .36, .03, .03, .085, 0, y - .034, 0, { rings: 2, lift: .02, th: .009 });
  k.box(.055, .024, .055, 0, y + .044, 0, C.pale); k.dome(.03, .022, 0, y + .068, 0, C.gold, 8, 2); k.cyl(.0075, .005, .235, 0, y + .08, 0, C.gold, 6);
  for (i = 0; i < 9; i++) k.cyl(lerp(.032, .017, i / 8), lerp(.032, .017, i / 8), .0075, 0, y + .105 + i * .0165, 0, C.pale, 8); k.lathe([[0, 0], [.013, .014], [0, .034]], 0, y + .305, 0, C.gold, 6);
};

B['angkor-wat'] = function (k) {
  function tower(x, z, y, r, h) {
    var p = [], cs = [], n = r > .06 ? 7 : 5; for (var i = 0; i < n; i++) { var t = i / n, u = (i + 1) / n, a = r * Math.pow(Math.cos(t * 1.38), .72); p.push([a, h * t], [a * .97, h * (t + .72 / n)], [a * .84, h * (t + .72 / n)]); cs.push(C.ivory, C.gold, C.shade); }
    p.push([r * .10, h], [0, h + r * .5]); cs.push(C.gold); k.lathe(p, x, y, z, C.ivory, r > .06 ? 12 : 8, { cols: cs, star: .10 });
  }
  function gallery(w, d, y, h, t) {
    [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]].forEach(function (g) {
      k.at(g[0], y, g[1], g[3] ? PI / 2 : 0, 1, function () { k.box(g[2] + t, h, t, 0, 0, 0, C.ivory); k.at(0, h, 0, PI / 2, 1, function () { k.gable(t * 1.5, t * .62, g[2] + t, 0, 0, 0, C.gold, C.shade); }); var n = Math.round(g[2] / .062), s = g[0] + g[1] > 0 ? 1 : -1; if (g[3]) s = g[0] > 0 ? 1 : -1; for (var i = 0; i < n; i++) k.box(.022, h * .60, .004, lerp(-g[2] / 2 + .05, g[2] / 2 - .05, i / (n - 1)), h * .1, s * t / 2, C.dark); });
    });
  }
  k.box(1.10, .035, 1.02, 0, 0, -.02, C.shade); gallery(.98, .88, .035, .062, .062);
  k.frus(.80, .72, .76, .68, .095, 0, .035, -.04, C.shade); gallery(.68, .60, .13, .062, .056); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { tower(q[0] * .34, q[1] * .30, .19, .050, .13); });
  k.frus(.50, .50, .42, .42, .155, 0, .13, -.04, C.ivory); for (var i = 0; i < 4; i++) k.at(0, .13, -.04, i * PI / 2, 1, function () { k.frus(.085, .10, .085, .012, .158, 0, 0, .235, C.shade); });
  k.at(0, 0, -.04, 0, 1, function () { gallery(.34, .34, .285, .050, .046); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { tower(q[0] * .17, q[1] * .17, .33, .066, .25); }); k.box(.12, .10, .34, 0, .285, 0, C.ivory); k.box(.34, .10, .12, 0, .285, 0, C.ivory); tower(0, 0, .36, .092, .40); });
  k.box(.13, .10, .09, 0, .035, .46, C.ivory); k.gable(.15, .055, .12, 0, .135, .46, C.gold, C.ivory); k.box(.05, .075, .004, 0, .035, .507, C.dark); tower(0, .41, .12, .046, .11);
  k.box(.10, .028, .16, 0, 0, .55, C.ivory);
};

B['notre-dame'] = function (k) {
  var i, W = .44, z0 = .46, D = .10;
  k.box(.66, .018, 1.22, 0, 0, -.04, C.shade); var y = .018;
  /* west front */
  k.box(W, .36, D, 0, y, z0 - D / 2, C.ivory);
  [-1, 0, 1].forEach(function (s) { k.bay([s * .146 - .062, z0 + .012], [s * .146 + .062, z0 + .012], y, .135, { w: .74, top: s ? .86 : .94, pointed: 1, dep: .010, n: 6, back: C.bronze }, C.pale); });
  k.box(W + .02, .018, .03, 0, y + .135, z0, C.gold); for (i = 0; i < 15; i++) k.box(.012, .024, .008, lerp(-.2, .2, i / 14), y + .153, z0 + .003, C.pale); k.box(W + .02, .010, .03, 0, y + .177, z0, C.gold);
  k.at(0, y + .242, z0 + .002, 0, 1, function () { for (var j = 0; j < 12; j++) { var a = j / 12 * TAU, b = (j + 1) / 12 * TAU, f = function (r, t, z) { return [r * Math.sin(t), r * Math.cos(t), z]; }; k.quadN(f(.056, a, .008), f(.056, b, .008), f(.046, b, .008), f(.046, a, .008), [0, 0, 1], C.gold); k.quadN([0, 0, .003], f(.048, a, .003), f(.048, b, .003), f(.048, b, .003), [0, 0, 1], C.dark); k.beam([0, 0, .006], f(.048, a, .006), .0055, C.gold); } });
  [-1, 1].forEach(function (s) { k.bay([s * .146 - .05, z0 + .003], [s * .146 + .05, z0 + .003], y + .192, .10, { w: .66, top: .9, pointed: 1, n: 4 }, C.pale); });
  k.box(W + .02, .012, .02, 0, y + .306, z0, C.gold); for (i = 0; i < 14; i++) k.box(.010, .038, .010, lerp(-.205, .205, i / 13), y + .318, z0 + .002, C.pale); k.box(W + .02, .012, .02, 0, y + .354, z0, C.gold);
  [-1, 1].forEach(function (s) {
    var x = s * .146; k.box(.138, .20, .138, x, y + .36, z0 - .066, C.ivory); for (var q = 0; q < 4; q++) k.at(x, y + .366, z0 - .066, q * PI / 2, 1, function () { [-.031, .031].forEach(function (u) { k.box(.026, .145, .004, u, .015, .070, C.dark); }); [-.069, 0, .069].forEach(function (u) { k.box(.014, .20, .016, u, 0, .069, C.pale); }); });
    k.box(.156, .016, .156, x, y + .56, z0 - .066, C.gold); for (q = 0; q < 4; q++) k.at(x, y + .576, z0 - .066, q * PI / 2, 1, function () { for (var u = -2; u < 3; u++) k.box(.010, .018, .008, u * .032, 0, .071, C.pale); });
    [-.215, -.077, .077, .215].forEach(function (u) { k.box(.020, .36, .024, u, y, z0 + .010, C.pale); });
  });
  /* nave, transept, choir */
  k.box(.40, .13, .82, 0, y, -.05, C.shade, C.gold); k.box(.19, .30, .80, 0, y, -.04, C.ivory); k.gable(.215, .125, .80, 0, y + .30, -.04, C.gold, C.ivory);
  k.box(.46, .30, .135, 0, y, -.10, C.ivory); k.at(0, y + .30, -.10, PI / 2, 1, function () { k.gable(.155, .122, .46, 0, 0, 0, C.gold, C.ivory); }); [-1, 1].forEach(function (s) { k.at(s * .232, y + .20, -.10, s * PI / 2, 1, function () { k.at(0, 0, 0, 0, 1, function () { k.box(.075, .075, .004, 0, 0, 0, C.gold).box(.058, .058, .007, 0, .008, 0, C.dark); }); }); });
  k.at(0, y, -.44, PI, 1, function () { k.lathe([[.20, 0], [.20, .13], [.095, .15], [.095, .30], [.108, .30], [0, .425]], 0, 0, 0, C.ivory, 10, { a0: -PI / 2, a1: PI / 2, cols: [C.shade, C.gold, C.ivory, C.gold, C.gold] }); });
  /* flying buttresses */
  for (i = 0; i < 8; i++) { var z = .27 - i * .105; if (Math.abs(z + .10) < .09) continue; [-1, 1].forEach(function (s) { k.box(.040, .205, .016, s * .235, y, z, C.pale); k.frus(.030, .014, .004, .004, .042, s * .235, y + .205, z, C.gold); k.beam([s * .222, y + .185, z], [s * .097, y + .262, z], .015, C.pale); k.box(.004, .085, .034, s * .0965, y + .17, z - .05, C.dark); k.box(.004, .06, .034, s * .2015, y + .035, z - .05, C.dark); }); }
  for (i = 0; i < 5; i++) { var a = PI + lerp(-1.15, 1.15, i / 4); k.beam([.245 * Math.sin(a), y, -.44 + .245 * Math.cos(a)], [.245 * Math.sin(a), y + .20, -.44 + .245 * Math.cos(a)], .024, C.pale); k.beam([.24 * Math.sin(a), y + .185, -.44 + .24 * Math.cos(a)], [.097 * Math.sin(a), y + .262, -.44 + .097 * Math.cos(a)], .013, C.pale); }
  k.cyl(.030, .024, .07, 0, y + .40, -.10, C.gold, 8); k.cyl(.026, 0, .30, 0, y + .47, -.10, C.gold, 8);
};

/* throne hall used by the two palaces; the terrace, width and roof differ */
function hall(k, o) {
  var i, y = 0, t = o.tiers;
  for (i = 0; i < t; i++) {
    var w = o.tw - i * o.step, d = o.td - i * o.step; k.box(w, o.th, d, 0, y, 0, i % 2 ? C.shade : C.ivory, C.ivory);
    for (var s = 0; s < 4; s++) k.at(0, y + o.th, 0, s * PI / 2, 1, function () { var L = s % 2 ? d : w, z = (s % 2 ? w : d) / 2 - .008, n = Math.round(L / .075); for (var j = 0; j <= n; j++) k.box(.010, .030, .010, lerp(-L / 2 + .008, L / 2 - .008, j / n), 0, z, C.pale); k.box(L, .007, .007, 0, .017, z, C.pale); });
    k.frus(o.stair, .13, o.stair, .012, o.th, 0, y, d / 2 + .05, C.shade); k.box(.02, .012, .10, 0, y + o.th * .5, d / 2 + .045, C.gold); y += o.th;
  }
  function body(w, d, h, nb, ns, y) { k.box(w * .95, h, d * .92, 0, y, 0, C.bronze); for (var s = 0; s < 4; s++) k.at(0, y, 0, s * PI / 2, 1, function () { var L = s % 2 ? d : w, z = (s % 2 ? w : d) / 2, n = s % 2 ? ns : nb; for (var j = 0; j <= n; j++) k.box(.017, h, .017, lerp(-L / 2, L / 2, j / n), 0, z - .008, C.pale); k.box(L, .018, .012, 0, h - .024, z - .008, C.gold); for (j = 0; j < n; j++) k.box(L / n * .62, h * .62, .004, lerp(-L / 2, L / 2, (j + .5) / n), h * .06, z - .8 * (s % 2 ? w * .025 : d * .04) + .001, C.deep); }); k.box(w + .05, .022, d + .05, 0, y + h - .004, 0, C.ivory); }
  body(o.w, o.d, o.h1, o.nb, o.ns, y); y += o.h1 + .016;
  k.eaves(o.w + o.ov, o.d + o.ov, o.w * .88, o.d * .82, o.r1, 0, y, 0, { rings: 3, seg: 6, lift: o.lift, th: .014 }); y += o.r1 - .012;
  body(o.w * .86, o.d * .78, o.h2, o.nb, o.ns, y); y += o.h2 + .016;
  var W = o.w * .86 + o.ov, Dd = o.d * .78 + o.ov;
  if (o.hip) { k.eaves(W, Dd, o.w * .58, 0, o.r2, 0, y, 0, { rings: 4, seg: 6, lift: o.lift, th: .014, pow: 1.35 }); k.ridge(o.w * .58, .022, 0, y + o.r2 - .008, 0); }
  else { var mw = o.w * .72, md = Dd * .50; k.eaves(W, Dd, mw, md, o.r2 * .42, 0, y, 0, { rings: 3, seg: 6, lift: o.lift, th: .014 }); k.gableTop(mw, md, o.r2 * .60, 0, y + o.r2 * .41, 0, C.gold); k.ridge(mw * 1.06, .020, 0, y + o.r2 * 1.0, 0); }
}
B['gyeongbokgung'] = function (k) {
  k.box(1.16, .012, 1.0, 0, 0, 0, C.shade);
  k.at(0, .012, -.06, 0, 1, function () { hall(k, { tiers: 2, tw: .90, td: .80, step: .15, th: .046, stair: .15, w: .56, d: .42, h1: .135, h2: .072, nb: 5, ns: 5, ov: .17, r1: .070, r2: .175, lift: .034 }); });
  /* rank stones and side corridors */
  for (var i = 0; i < 5; i++) [-1, 1].forEach(function (s) { k.box(.014, .026, .010, s * .11, .012, .40 + i * .022, C.pale); });
  [-1, 1].forEach(function (s) { k.box(.055, .070, .94, s * .54, .012, -.02, C.ivory); k.gable(.105, .046, .98, s * .54, .082, -.02, C.gold, C.ivory); for (var j = 0; j < 11; j++) k.box(.004, .048, .052, s * (.54 - .029), .014, -.44 + j * .084, C.bronze); });
};
B['forbidden-city'] = function (k) {
  k.box(1.22, .012, .86, 0, 0, .02, C.shade);
  k.at(0, .012, -.02, 0, 1, function () { hall(k, { tiers: 3, tw: 1.12, td: .74, step: .11, th: .040, stair: .20, w: .76, d: .36, h1: .125, h2: .058, nb: 11, ns: 5, ov: .13, r1: .058, r2: .180, lift: .018, hip: 1 }); });
  [-1, 1].forEach(function (s) { k.box(.05, .06, .05, s * .30, .012, .40, C.gold); k.dome(.03, .025, s * .30, .072, .40, C.gold, 8, 2); k.box(.018, .10, .018, s * .20, .012, .41, C.pale); k.box(.034, .010, .034, s * .20, .112, .41, C.gold); });
};

B['machu-picchu'] = function (k) {
  function noise(a, s) { return 1 + .07 * Math.sin(a * 3 + s) + .05 * Math.sin(a * 7 + s * 2.1); }
  /* terraces */
  var n = 11, i, j, seg = 26, top = .30;
  function ring(i) { var r = lerp(.60, .30, Math.pow(i / n, .85)), o = []; for (var j = 0; j <= seg; j++) { var a = j / seg * TAU; o.push([r * noise(a, 1.3) * Math.sin(a) * 1.02, r * noise(a, 1.3) * Math.cos(a) * .92 + .02]); } return o; }
  for (i = 0; i < n; i++) { var A = ring(i), Bn = ring(i + 1), y0 = top * i / n, y1 = top * (i + 1) / n; for (j = 0; j < seg; j++) { var a = A[j], b = A[j + 1], c = Bn[j + 1], d = Bn[j]; k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], i % 2 ? C.ivory : C.shade).quad([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], i % 2 ? C.deep : mixc(C.gold, C.deep, .4)); } }
  Bn = ring(n); for (j = 0; j < seg; j++) k.tri([0, top, .02], [Bn[j][0], top, Bn[j][1]], [Bn[j + 1][0], top, Bn[j + 1][1]], mixc(C.gold, C.deep, .35));
  /* the peak behind */
  function peak(x, z, r, h, s, m) { var p = 9, q = 6; function P(j, i) { var t = j / q, rr = r * Math.pow(1 - t, .62) * (1 + (rnd(s + j * 13 + (i % p)) - .5) * .30), a = i / p * TAU + j * .22; return [x + rr * Math.sin(a) + t * m, h * t + (j && j < q ? (rnd(s + j * 7 + (i % p) * 3) - .5) * h * .05 : 0), z + rr * Math.cos(a)]; } for (var j = 0; j < q; j++) for (var i = 0; i < p; i++) { var c = mixc(C.bronze, C.shade, clamp(.25 + j / q * .7 + (rnd(s + i + j * 5) - .5) * .25, 0, 1)); k.tri(P(j, i), P(j, i + 1), P(j + 1, i + 1), c).tri(P(j, i), P(j + 1, i + 1), P(j + 1, i), c); } }
  peak(.08, -.37, .235, .92, 3, .03); peak(-.20, -.36, .17, .52, 60, -.01); peak(.34, -.27, .15, .40, 90, .02);
  /* roofless houses with stone gables */
  function house(x, z, w, d, r) { k.at(x, top, z, r, 1, function () { var h = .045, t = .012; k.box(w, h, t, 0, 0, d / 2, C.ivory).box(w, h, t, 0, 0, -d / 2, C.ivory).box(t, h, d, w / 2, 0, 0, C.pale).box(t, h, d, -w / 2, 0, 0, C.pale); k.at(0, h, 0, PI / 2, 1, function () { k.gable(d, .045, t, 0, 0, w / 2, C.pale).gable(d, .045, t, 0, 0, -w / 2, C.pale); }); k.box(.016, .03, .003, 0, 0, d / 2 + .007, C.dark); }); }
  [[-.20, .16, .11, .075, .1], [-.20, .05, .10, .07, .1], [-.19, -.06, .10, .07, .05], [.17, .17, .11, .075, -.12], [.18, .06, .10, .07, -.1], [.17, -.05, .10, .07, -.08], [.03, -.10, .09, .065, 0]].forEach(function (h) { house.apply(null, h); });
  k.box(.15, .006, .24, -.01, top, .09, C.gold); k.frus(.09, .08, .06, .05, .032, -.02, top, .24, C.ivory); k.box(.018, .03, .018, -.02, top + .032, .24, C.pale);
  /* stair down the front */
  for (i = 0; i < n; i++) k.box(.05, top / n, .05, .05, top * i / n, lerp(.60, .30, Math.pow(i / n, .85)) * .92 * noise(0, 1.3) + .03, C.pale);
};

B['taj-mahal'] = function (k) {
  var i, y = .075; k.box(1.08, .03, 1.08, 0, 0, 0, C.shade); k.box(.98, .045, .98, 0, .03, 0, C.ivory, C.pale); k.box(1.0, .008, 1.0, 0, .060, 0, C.gold);
  var a = .27, c = .165, h = .29; /* square with cut corners */
  for (i = 0; i < 4; i++) k.at(0, y, 0, i * PI / 2, 1, function () {
    k.bay([-.105, a + .006], [.105, a + .006], 0, h + .045, { w: .66, top: .80, pointed: 1, dep: .05, n: 8, back: C.shade }, C.pale); k.box(.05, .11, .004, 0, 0, a - .042, C.dark);
    k.quadN([.105, 0, a + .006], [.105, 0, a - .06], [.105, h + .045, a - .06], [.105, h + .045, a + .006], [1, 0, 0], C.pale).quadN([-.105, 0, a + .006], [-.105, 0, a - .06], [-.105, h + .045, a - .06], [-.105, h + .045, a + .006], [-1, 0, 0], C.pale);
    k.quadN([-.105, h + .045, a + .006], [.105, h + .045, a + .006], [.105, h + .045, a - .06], [-.105, h + .045, a - .06], [0, 1, 0], C.gold).quadN([-.105, h - .02, a - .06], [.105, h - .02, a - .06], [.105, h + .045, a - .06], [-.105, h + .045, a - .06], [0, 0, -1], C.shade);
    [[-c, -.105], [.105, c]].forEach(function (s) { for (var f = 0; f < 2; f++) k.bay([s[0], a], [s[1], a], f * h / 2, h / 2, { w: .60, top: .78, pointed: 1, dep: .018, n: 4, back: C.bronze }, C.ivory); });
    for (var f = 0; f < 2; f++) k.bay([c, a], [a, c], f * h / 2, h / 2, { w: .42, top: .78, pointed: 1, dep: .02, n: 4, back: C.bronze }, C.ivory);
    k.tri([0, h, 0], [-c, h, a], [c, h, a], C.shade).tri([0, h, 0], [c, h, a], [a, h, c], C.shade); k.beam([-c, h, a], [c, h, a], .012, C.gold).beam([c, h, a], [a, h, c], .012, C.gold);
    [-.105, .105].forEach(function (x) { k.cyl(.009, .008, h + .085, x, 0, a + .004, C.pale, 6); k.dome(.011, .018, x, h + .085, a + .004, C.gold, 6, 2); });
    /* corner kiosk */
    k.at(.168, h, .168, 0, 1, function () { for (var j = 0; j < 8; j++) { var t = (j + .5) / 8 * TAU; k.beam([.046 * Math.sin(t), 0, .046 * Math.cos(t)], [.046 * Math.sin(t), .055, .046 * Math.cos(t)], .010, C.pale); } k.cyl(.058, .054, .010, 0, .055, 0, C.gold, 8); k.lathe([[.044, 0], [.050, .018], [.042, .042], [.018, .062], [0, .078]], 0, .065, 0, C.pale, 10); k.cyl(.004, .002, .03, 0, .14, 0, C.gold, 5); });
    /* minaret */
    k.at(.45, 0, .45, 0, 1, function () { k.cyl(.036, .036, .03, 0, 0, 0, C.ivory, 8); k.cyl(.027, .021, .43, 0, .03, 0, C.pale, 10); [.16, .30, .445].forEach(function (q) { k.cyl(.026, .034, .012, 0, q, 0, C.gold, 10); }); for (var j = 0; j < 6; j++) { var t = j / 6 * TAU; k.beam([.018 * Math.sin(t), .457, .018 * Math.cos(t)], [.018 * Math.sin(t), .495, .018 * Math.cos(t)], .006, C.pale); } k.cyl(.027, .025, .006, 0, .495, 0, C.gold, 8); k.lathe([[.021, 0], [.023, .010], [.012, .030], [0, .042]], 0, .501, 0, C.pale, 8); });
  });
  k.cyl(.150, .146, .085, 0, y + h, 0, C.pale, 24); k.cyl(.156, .156, .012, 0, y + h + .082, 0, C.gold, 24);
  k.lathe([[.146, 0], [.166, .035], [.172, .075], [.160, .125], [.128, .175], [.082, .215], [.040, .243], [.022, .262], [0, .268]], 0, y + h + .094, 0, C.pale, 24, { cols: [C.pale, C.pale, C.pale, C.pale, C.pale, C.ivory, C.gold, C.gold] });
  k.lathe([[.010, 0], [.005, .02], [.014, .034], [.005, .048], [.009, .058], [0, .10]], 0, y + h + .358, 0, C.gold, 6);
};

B['statue-of-liberty'] = function (k) {
  var i; /* eleven-point fort */
  function star(r0, r1, y, h, c, cap) { var n = 22, P = function (i, yy) { var a = i / n * TAU + .143, r = i % 2 ? r1 : r0; return [r * Math.sin(a), yy, r * Math.cos(a)]; }; for (var i = 0; i < n; i++) { k.quad(P(i, y), P(i + 1, y), P(i + 1, y + h), P(i, y + h), c); k.tri([0, y + h, 0], P(i, y + h), P(i + 1, y + h), cap); } }
  star(.36, .27, 0, .050, C.shade, C.ivory);
  k.frus(.33, .33, .30, .30, .045, 0, .05, 0, C.ivory); k.frus(.235, .235, .205, .205, .075, 0, .095, 0, C.pale); k.box(.225, .016, .225, 0, .17, 0, C.gold);
  k.frus(.185, .185, .160, .160, .20, 0, .186, 0, C.ivory); for (i = 0; i < 4; i++) k.at(0, .186, 0, i * PI / 2, 1, function () { k.box(.085, .115, .004, 0, .055, .083, C.dark); [-.022, .022].forEach(function (x) { k.box(.011, .115, .010, x, .055, .083, C.pale); }); k.box(.05, .02, .004, 0, .012, .092, C.gold); });
  k.box(.195, .018, .195, 0, .386, 0, C.gold); k.box(.150, .030, .150, 0, .404, 0, C.ivory); var y = .434;
  /* figure */
  k.lathe([[.066, 0], [.060, .10], [.053, .20], [.046, .27], [.050, .315], [.044, .355], [.018, .378]], 0, y, 0, C.gold, 14, { star: .13 });
  k.beam([-.050, y + .345, .020], [.040, y + .14, .050], .020, C.deep, .026); k.beam([-.040, y + .33, -.02], [-.050, y + .10, -.03], .022, C.deep, .026);
  k.cyl(.015, .015, .02, 0, y + .37, .002, C.gold, 7); k.lathe([[.012, 0], [.023, .015], [.0245, .035], [.018, .052], [0, .060]], 0, y + .385, .003, C.gold, 9); k.beam([0, y + .407, .024], [0, y + .404, .032], .008, C.gold);
  k.cyl(.029, .031, .011, 0, y + .425, .002, C.pale, 12); for (i = 0; i < 7; i++) { var a = lerp(-1.35, 1.35, i / 6); k.beam([.027 * Math.sin(a), y + .433, .002 + .010 * Math.cos(a)], [.076 * Math.sin(a), y + .438 + .046 * Math.cos(a), .012], .0075, C.pale, .0015); }
  /* torch arm (her right), tablet arm (her left) */
  k.beam([-.040, y + .345, .004], [-.066, y + .425, .006], .034, C.gold, .025).beam([-.066, y + .42, .006], [-.073, y + .515, .008], .024, C.gold, .015);
  k.cyl(.006, .013, .032, -.073, y + .508, .008, C.deep, 7); k.cyl(.023, .023, .006, -.073, y + .540, .008, C.pale, 10); k.lathe([[.010, 0], [.016, .014], [.010, .034], [0, .056]], -.073, y + .546, .008, C.fire, 7);
  k.beam([.044, y + .335, .002], [.066, y + .25, .014], .032, C.gold, .025).beam([.066, y + .255, .014], [.044, y + .245, .052], .024, C.gold, .018); k.at(.058, y + .225, .048, .35, 1, function () { k.box(.044, .072, .012, 0, 0, 0, C.pale); });
};

B['eiffel-tower'] = function (k) {
  var i, s, G = C.gold, D = C.deep, L = C.ivory;
  function prof(y) { return y < .19 ? lerp(.300, .185, Math.pow(y / .19, .85)) : y < .38 ? lerp(.185, .100, Math.pow((y - .19) / .19, .85)) : .100 * Math.pow(1 - (y - .38) / .80, 1.35) + .012; }   /* outer half width */
  function leg(y) { return y < .19 ? lerp(.120, .085, y / .19) : lerp(.082, .062, (y - .19) / .19); }
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (q) { k.box(.175, .035, .175, q[0] * .245, 0, q[1] * .245, C.shade, C.ivory); });
  function cell(q, y0, y1, t) {
    function cs(y) { var o = prof(y), l = leg(y); return [[o, o], [o - l, o], [o - l, o - l], [o, o - l]].map(function (p) { return [p[0] * q[0], y, p[1] * q[1]]; }); }
    var a = cs(y0), b = cs(y1); for (var j = 0; j < 4; j++) { var n = (j + 1) % 4; k.beam(a[j], b[j], t, G); k.beam(a[j], b[n], t * .55, D).beam(a[n], b[j], t * .55, D); k.beam(b[j], b[n], t * .55, G); }
  }
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (q) { [[.03, .085], [.085, .138], [.138, .19]].forEach(function (r) { cell(q, r[0], r[1], .0145); }); [[.215, .295], [.295, .38]].forEach(function (r) { cell(q, r[0], r[1], .0125); }); });
  k.box(.420, .026, .420, 0, .19, 0, G, L); k.box(.440, .007, .440, 0, .216, 0, L); k.box(.225, .020, .225, 0, .38, 0, G, L); k.box(.240, .006, .240, 0, .400, 0, L);
  /* the four great arches */
  for (s = 0; s < 4; s++) k.at(0, 0, 0, s * PI / 2, 1, function () { var n = 10, p = null, p2 = null; for (i = 0; i <= n; i++) { var a = i / n * PI, y = .055 + .118 * Math.sin(a), x = -.185 * Math.cos(a), z = prof(y) - .008, z2 = prof(y + .016) - .008, c = [x, y, z], c2 = [x * 1.06, Math.min(y + .018, .188), z2]; if (p) { k.beam(p, c, .0105, L); k.beam(p2, c2, .0085, G); } k.beam(c, c2, .006, G); p = c; p2 = c2; } });
  var ys = [.406, .47, .54, .615, .695, .78, .87, .965, 1.06];
  for (i = 0; i < ys.length - 1; i++) { var y0 = ys[i], y1 = ys[i + 1], a = prof(y0), b = prof(y1), t = lerp(.0125, .0080, i / 8); for (s = 0; s < 4; s++) k.at(0, 0, 0, s * PI / 2, 1, function () { k.beam([-a, y0, a], [-b, y1, b], t, G); k.beam([-a, y0, a], [b, y1, b], t * .6, D).beam([a, y0, a], [-b, y1, b], t * .6, D); k.beam([-b, y1, b], [b, y1, b], t * .6, G); }); }
  k.box(.052, .020, .052, 0, 1.06, 0, L, G); k.box(.036, .024, .036, 0, 1.08, 0, G); k.dome(.018, .016, 0, 1.104, 0, L, 8, 2); k.cyl(.006, .002, .10, 0, 1.115, 0, G, 5);
};

B['panama-canal'] = function (k) {
  var W = .62, L = 1.16, st = [.05, .115, .18], z1 = L / 2, i, s; /* two lanes, three water levels rising to the back */
  k.box(1.0, .02, L, 0, 0, 0, C.deep);
  for (i = 0; i < 3; i++) { var a = z1 - i * L / 3, d = L / 3, zc = a - d / 2, h = st[i] + .055; [-1, 1].forEach(function (s) { k.box(.135, h + .02, d, s * .335, .0, zc, C.shade, C.ivory); k.frus(.13, d, .02, d, h * .9, s * .44, .02, zc, mixc(C.deep, C.bronze, .3)); k.box(.018, .006, d, s * .285, h + .02, zc, C.gold); k.box(.18, .012, d, s * .165, st[i], zc, C.water); for (var q = 0; q < 2; q++) k.box(.10, .0025, .008, s * .165 + (q ? .02 : -.03), st[i] + .012, zc + (q ? .07 : -.08), C.gold); }); k.box(.115, h + .02, d, 0, .0, zc, C.shade, C.ivory); k.box(.012, .006, d, -.045, h + .02, zc, C.gold).box(.012, .006, d, .045, h + .02, zc, C.gold); }
  /* mitre gates */
  for (i = 0; i < 4; i++) { var z = z1 - Math.min(i, 2.93) * L / 3 - .035, j = Math.min(i, 2), hh = st[j] + .068; [-1, 1].forEach(function (s) { if (s < 0 && i === 1) return; var x = s * .165; k.beam([x - .112, hh * .5, z], [x, hh * .5, z - .042], .002, C.gold); [[-1], [1]].forEach(function (e) { var p = [x + e[0] * .110, z], m = [x, z - .040]; k.quadN([p[0], .02, p[1]], [m[0], .02, m[1]], [m[0], hh, m[1]], [p[0], hh, p[1]], [0, 0, 1], C.gold).quadN([p[0], .02, p[1] - .016], [m[0], .02, m[1] - .016], [m[0], hh, m[1] - .016], [p[0], hh, p[1] - .016], [0, 0, -1], C.deep).quadN([p[0], hh, p[1]], [m[0], hh, m[1]], [m[0], hh, m[1] - .016], [p[0], hh, p[1] - .016], [0, 1, 0], C.pale).quadN([p[0], .02, p[1]], [p[0], .02, p[1] - .016], [p[0], hh, p[1] - .016], [p[0], hh, p[1]], [e[0], 0, 0], C.deep); for (var r = 1; r < 4; r++) k.beam([p[0], hh * r / 4, p[1] + .003], [m[0], hh * r / 4, m[1] + .003], .007, C.pale); }); }); }
  /* ship */
  k.at(-.165, st[1] + .012, .02, PI, 1.05, function () {
    var h = .098, w = .070, l = .42, P = [[-w, -l / 2], [w, -l / 2], [w * 1.05, l / 2 - .10], [0, l / 2], [-w * 1.05, l / 2 - .10]], q = P.map(function (p, i) { return [p[0] * .82, p[1] * (i === 3 ? .92 : .98)]; });
    for (var i = 0; i < 5; i++) { var j = (i + 1) % 5; k.quadN([q[i][0], -.01, q[i][1]], [q[j][0], -.01, q[j][1]], [P[j][0], h, P[j][1]], [P[i][0], h, P[i][1]], [(P[i][0] + P[j][0]), 0, (P[i][1] + P[j][1]) * .3 + (i === 0 ? -1 : 0)], C.gold); k.quadN([0, h, 0], [P[i][0], h, P[i][1]], [P[j][0], h, P[j][1]], [P[j][0], h, P[j][1]], [0, 1, 0], C.shade); }
    k.box(.10, .055, .055, 0, h, -.145, C.pale); k.box(.11, .014, .036, 0, h + .055, -.140, C.pale); k.cyl(.013, .012, .05, 0, h + .05, -.168, C.gold, 7);
    for (i = 0; i < 4; i++) for (var x = -1; x < 2; x++) k.box(.030, .020 + .012 * Math.floor(rnd(i * 3 + x + 5) * 3), .048, x * .033, h, -.08 + i * .054, (i + x) % 2 ? C.ivory : C.deep); k.cyl(.004, .003, .06, 0, h, .15, C.pale, 5);
  });
  /* control house on the centre pier */
  var y = st[1] + .075; k.box(.085, .075, .17, 0, y, -.04, C.pale); for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { k.box(.004, .035, .022, s * .043, y + .025, -.10 + i * .04, C.dark); }); k.box(.11, .010, .195, 0, y + .075, -.04, C.ivory); k.frus(.115, .20, .03, .11, .035, 0, y + .085, -.04, C.gold); k.box(.045, .040, .05, 0, y + .105, -.04, C.pale); k.frus(.065, .07, .01, .01, .03, 0, y + .145, -.04, C.gold);
  /* towing locomotives */
  [[-.335, .10], [0, .16], [.335, -.10]].forEach(function (q) { var yy = (q[1] > z1 - L / 3 ? st[0] : st[1]) + .075; k.box(.028, .022, .058, q[0], yy, q[1], C.gold); k.box(.022, .012, .018, q[0], yy + .022, q[1], C.pale); });
};

B['sydney-opera-house'] = function (k) {
  /* one shell = two curved triangles meeting at a ridge; opening looks along +z */
  function shell(x, z, w, h, l, r, dir) {
    k.at(x, .11, z, dir || 0, 1, function () {
      var A = [0, h, l * .52], R = [0, h * .06, -l * .50], n = 5;
      [1, -1].forEach(function (s) {
        var F = [s * w / 2, 0, l * .10];
        function P(a, b) { var c = 1 - a - b, p = [0, 1, 2].map(function (i) { return A[i] * a + R[i] * b + F[i] * c; }), e = c * (a + b) * 4, f = a * b * 4; return [p[0] + s * w * .15 * e, p[1] + h * (.13 * e * (a > b ? 1 : .6) + .20 * f), p[2] - l * .02 * e]; }
        /* inner skin: set back along the surface normal, so it never breaks through the outer one */
        function inn(a, b) { var p = P(a, b), g = .01, u = P(a + g, b), v = P(a, b + g), x = [u[0] - p[0], u[1] - p[1], u[2] - p[2]], y = [v[0] - p[0], v[1] - p[1], v[2] - p[2]], m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]) || 1, d = m[0] * s + m[1] * .55 - m[2] * .1 < 0 ? .009 / l : -.009 / l; return [p[0] + m[0] * d, p[1] + m[1] * d, p[2] + m[2] * d]; }
        function put(p, q, t, cc, pi, qi, ti) { var out = [s, .55, -.1], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]], d = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2]; if (d < 0) { var m = q; q = t; t = m; m = qi; qi = ti; ti = m; } k.tri(p, q, t, cc).tri(pi, ti, qi, C.shade); }
        for (var i = 0; i < n; i++) for (var j = 0; j < n - i; j++) { var a = i / n, b = j / n, d = 1 / n, cc = (i + j) % 2 ? C.pale : C.ivory; put(P(a, b), P(a + d, b), P(a, b + d), cc, inn(a, b), inn(a + d, b), inn(a, b + d)); if (i + j < n - 1) put(P(a + d, b), P(a + d, b + d), P(a, b + d), cc, inn(a + d, b), inn(a + d, b + d), inn(a, b + d)); }
        /* gold lip along the opening */
        for (i = 0; i < n; i++) k.beam(P(i / n, 0), P((i + 1) / n, 0), .011, C.gold); for (i = 0; i < n; i++) k.beam(P(i / n, 1 - i / n), P((i + 1) / n, 1 - (i + 1) / n), .008, C.gold);
        /* rims: close the gap between the outer and inner skins */
        for (i = 0; i < n; i++) { var i0 = i / n, i1 = (i + 1) / n; k.quadN(P(i0, 0), P(i1, 0), inn(i1, 0), inn(i0, 0), [0, 0, 1], C.gold).quadN(P(0, i0), P(0, i1), inn(0, i1), inn(0, i0), [0, -1, 0], C.shade); }
        /* glass wall, set back */
        for (i = 0; i < n; i++) { var p = inn(i / n * .9, .09), q = inn((i + 1) / n * .9, .09); if (!i) p[1] = 0; if (i === n - 1) q[0] = 0; k.quadN([0, p[1], p[2]], p, q, [0, q[1], q[2]], [0, 0, 1], i % 2 ? mixc(C.deep, C.bronze, .35) : mixc(C.deep, C.bronze, .6)).quadN([0, p[1], p[2] - .004], [p[0], p[1], p[2] - .004], [q[0], q[1], q[2] - .004], [0, q[1], q[2] - .004], [0, 0, -1], mixc(C.deep, C.bronze, .6)); }
      });
    });
  }
  k.at(0, 0, 0, 1.12, 1, function () {       /* sails seen from the side, as from the harbour */
  k.frus(1.0, 1.16, .96, 1.12, .045, 0, 0, 0, C.shade); k.frus(.90, 1.02, .87, .98, .035, 0, .045, .01, C.ivory); k.frus(.80, .90, .78, .86, .030, 0, .080, .02, C.shade, C.ivory); k.box(.965, .006, 1.125, 0, .045, 0, C.gold);
  for (var i = 0; i < 6; i++) k.box(.62, .018, .030, .0, .010 + i * .017, -.60 + i * .024, C.pale);
  /* concert hall */
  k.at(-.20, 0, 0, .10, 1, function () { shell(0, .27, .30, .30, .32, 0); shell(0, .06, .37, .43, .38, 0); shell(0, -.15, .33, .31, .32, 0); shell(0, -.33, .28, .22, .25, 0, PI); });
  /* opera theatre */
  k.at(.21, 0, .02, -.10, 1, function () { shell(0, .23, .245, .235, .27, 0); shell(0, .05, .30, .335, .32, 0); shell(0, -.13, .27, .24, .27, 0); shell(0, -.29, .23, .17, .21, 0, PI); });
  /* restaurant */
  shell(-.36, -.42, .13, .105, .15, 0, .2); shell(-.33, -.50, .12, .085, .12, 0, PI + .2);
  });
};

/* ============================================================
   MESH  scale to the plinth, bake soft shading, pack attributes
   ============================================================ */
var FOOT = .56, TOP = 1.2, PL = .045, PR = .62;     /* footprint radius, max height, plinth height and radius */
function mesh(THREE, id, o) {
  var k = new Kit(); B[id].call(null, k);
  var p = k.pos, n = p.length / 3, r = 0, h = 0, i, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (i = 0; i < n; i++) { x0 = Math.min(x0, p[i * 3]); x1 = Math.max(x1, p[i * 3]); z0 = Math.min(z0, p[i * 3 + 2]); z1 = Math.max(z1, p[i * 3 + 2]); h = Math.max(h, p[i * 3 + 1]); }
  var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (i = 0; i < n; i++) r = Math.max(r, Math.hypot(p[i * 3] - cx, p[i * 3 + 2] - cz));
  var s = Math.min(FOOT / r, TOP / h), base = o.plinth === false ? 0 : PL, H = h * s;
  for (i = 0; i < n; i++) {
    p[i * 3] = (p[i * 3] - cx) * s; p[i * 3 + 1] = p[i * 3 + 1] * s + base; p[i * 3 + 2] = (p[i * 3 + 2] - cz) * s;
    var q = clamp((p[i * 3 + 1] - base) / Math.min(H, .5), 0, 1), f = .70 + .30 * Math.sqrt(q); if (k.nor[i * 3 + 1] < -.3) f *= .55;
    k.col[i * 3] *= f; k.col[i * 3 + 1] *= f; k.col[i * 3 + 2] *= f;
  }
  if (base) { k.p = 1; k.lathe([[PR, 0], [PR, .014], [PR - .018, .022], [PR - .018, .034], [PR - .032, PL - .003], [0, PL - .003]], 0, 0, 0, C.bronze, 36, { cols: [C.bronze, C.gold, C.deep, C.gold, mixc(C.bronze, C.dark, .35)] }); k.p = 0; }
  var g = new THREE.BufferGeometry(), nn = new Int8Array(k.nor.length), cc = new Uint8Array(k.col.length);
  for (i = 0; i < nn.length; i++) { nn[i] = Math.round(k.nor[i] * 127); cc[i] = Math.round(clamp(k.col[i], 0, 1) * 255); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true));
  g.setAttribute('aCol', new THREE.BufferAttribute(cc, 3, true));
  g.setAttribute('aPart', new THREE.BufferAttribute(new Uint8Array(k.part), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (H + base) / 2, 0), Math.hypot(PR, (H + base) / 2) + .02);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-PR, 0, -PR), new THREE.Vector3(PR, H + base, PR));
  return { geo: g, height: H + base, base: base, tris: k.pos.length / 9 };
}

/* ============================================================
   MATERIAL  carries its own key light, so it looks the same in every host scene
   uRise 0..1 lifts the body out of the plinth · uGone 0..1 dissolves it from the top
   ============================================================ */
var VERT = [
'attribute vec3 aCol; attribute float aPart;',
'uniform float uRise,uGone,uAdd,uH,uB; uniform vec3 uKey,uFill;',
'varying vec3 vC,vN,vV,vL,vK,vF; varying float vP,vY;',
'#include <common>', '#include <logdepthbuf_pars_vertex>',
'void main(){',
'  vec3 p=position; vP=aPart; vL=position; vC=aCol;',
'  if(aPart>.5&&aPart<1.5){ float s=smoothstep(0.,.35,uRise)*(1.-smoothstep(.55,1.,uGone)); p.xz*=s; p.y*=s; vY=1.; }',
'  else { float r=aPart>1.5?min(uRise,uAdd):uRise; p.y-=(1.-r)*(uH-uB+.01)+uGone*uGone*uH*.16; vY=p.y-uB; }',
'  mat3 M=mat3(modelMatrix); vN=M*normal; vK=normalize(M*uKey); vF=normalize(M*uFill); vec4 w=modelMatrix*vec4(p,1.); vV=cameraPosition-w.xyz;',
'  gl_Position=projectionMatrix*viewMatrix*w;',
'  #include <logdepthbuf_vertex>',
'}'].join('\n');
var FRAG = [
'uniform float uRise,uGone,uAdd,uH,uB,uHi,uDim;',
'varying vec3 vC,vN,vV,vL,vK,vF; varying float vP,vY;',
'#include <common>', '#include <logdepthbuf_pars_fragment>',
'float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
'void main(){',
'  #include <logdepthbuf_fragment>',
'  bool body=vP<.5||vP>1.5; float ember=0.;',
'  if(body){ if(vY<-.0005&&(uRise<1.||uAdd<1.||uGone>0.))discard;',
'    if(uGone>0.){ float d=mix(h31(floor(vL*vec3(26.,34.,26.))),1.-(vL.y-uB)/uH,.58); if(d<uGone*1.03)discard; ember=1.-smoothstep(0.,.11,d-uGone*1.03); } }',
'  vec3 N=normalize(vN),V=normalize(vV),c=vC;',
'  float gold=smoothstep(.22,.42,vC.r-vC.b)*smoothstep(.30,.55,vC.r);',
'  float k=max(dot(N,vK),0.),f=max(dot(N,vF),0.);',
'  vec3 col=c*(vec3(.30,.31,.37)+vec3(1.02,.96,.84)*k+vec3(.20,.24,.34)*f);',
'  vec3 R=reflect(-V,N); float s=pow(max(dot(R,vK),0.),10.);',
'  col+=mix(vec3(.10,.095,.08),vec3(.62,.46,.20),gold)*s+c*gold*.22*smoothstep(-.2,.9,dot(R,normalize(vK+vF)));',
'  float rim=pow(1.-max(dot(N,V),0.),3.); col+=vec3(.55,.40,.17)*rim*(.20+.55*uHi);',
'  if(vC.r>.90&&vC.g<.70)col+=vec3(.75,.38,.08);',                                   /* lamp and torch */
'  if(body&&uRise<1.)col+=vec3(1.,.66,.24)*exp(-max(vY,0.)*26.)*(1.-uRise*uRise)*1.1;',
'  if(vP>1.5&&uAdd<1.)col+=vec3(1.,.66,.24)*exp(-max(vY,0.)*26.)*.9;',
'  col+=vec3(1.,.42,.10)*ember*1.25; col*=1.+.22*uHi; col*=uDim;',
'  col-=max(col-.80,0.)*.45;',                                                            /* soft shoulder */
'  gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(2.2)),1.);',                          /* palette is display-referred */
'  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
'}'].join('\n');

/* ============================================================
   YEARS
   ============================================================ */
function phasesOf(d) { return d.phases && d.phases.length ? d.phases : [[d.builtYear, d.destroyedYear == null ? null : d.destroyedYear]]; }
/* {state:'before'|'standing'|'gone', phase:i} */
function stateAt(d, y) {
  var p = phasesOf(d), last = -1;
  for (var i = 0; i < p.length; i++) if (y >= p[i][0]) last = i;
  if (last < 0) return { state: 'before', phase: 0 };
  return { state: p[last][1] == null || y < p[last][1] ? 'standing' : 'gone', phase: last };
}
/* full digits, no thousands marks, no K/M/B/T */
function formatYear(y, lang, approx) {
  y = Math.round(y); if (y === 0) y = 1; var bc = y < 0, n = String(Math.abs(y)), ad = !bc && y < 1000;
  switch (lang) {
    case 'en': return (approx ? 'c. ' : '') + (bc ? n + ' BC' : ad ? 'AD ' + n : n);
    case 'ja': return (bc ? '紀元前' : ad ? '西暦' : '') + n + '年' + (approx ? '頃' : '');
    case 'zh-tw': return (approx ? '約' : '') + (bc ? '西元前' : ad ? '西元' : '') + n + '年';
    case 'zh-cn': return (approx ? '约' : '') + (bc ? '公元前' : ad ? '公元' : '') + n + '年';
    default: return (bc ? '기원전 ' : ad ? '서기 ' : '') + n + '년' + (approx ? '경' : '');
  }
}
function validate(data) {
  var e = [], seen = {}; if (!data || !Array.isArray(data.landmarks)) return ['landmarks[] is missing'];
  data.landmarks.forEach(function (d, i) {
    var t = d.id || '#' + i; if (!d.id || seen[d.id]) e.push(t + ': id missing or repeated'); seen[d.id] = 1; if (!B[d.id]) e.push(t + ': no builder');
    if (!(Math.abs(d.lat) <= 90) || !(Math.abs(d.lon) <= 180)) e.push(t + ': lat/lon'); if (!Number.isInteger(d.builtYear) || d.builtYear === 0) e.push(t + ': builtYear');
    if (d.destroyedYear !== null && !(Number.isInteger(d.destroyedYear) && d.destroyedYear > d.builtYear)) e.push(t + ': destroyedYear');
    ['ko', 'en', 'ja', 'zh-tw', 'zh-cn'].forEach(function (l) { if (!d.name || !d.name[l]) e.push(t + ': name.' + l); });
    var p = phasesOf(d); if (p[0][0] !== d.builtYear || p[p.length - 1][1] !== d.destroyedYear) e.push(t + ': phases must start at builtYear and end at destroyedYear');
  });
  return e;
}
function load(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('landmarks_data.json: HTTP ' + r.status); return r.json(); }); }

/* ============================================================
   RENDERER HELPERS
   ============================================================ */
function isMobile() { var w = root, n = root.navigator || {}; return !!(w.matchMedia && w.matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent || '') || Math.min(w.innerWidth || 1e4, w.innerHeight || 1e4) <= 500; }
function pixelRatio(o) { o = o || {}; var m = o.mobile == null ? isMobile() : o.mobile; return Math.min(root.devicePixelRatio || 1, m ? 1.5 : (o.desktopMax || 2)); }
function createRenderer(THREE, canvas, o) {
  o = o || {}; var r = new THREE.WebGLRenderer({ canvas: canvas, antialias: o.antialias !== false, alpha: !!o.alpha, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(pixelRatio(o)); return r;
}

/* ============================================================
   SET
   ============================================================ */
function dirOf(lat, lon) { var a = lat * PI / 180, o = lon * PI / 180, c = Math.cos(a); return [c * Math.sin(o), Math.sin(a), c * Math.cos(o)]; }
/* move crowded neighbours apart on the unit sphere; true places stay in the data */
function spread(dirs, sep) {
  var p = dirs.map(function (d) { return d.slice(); }), n = p.length, it, i, j;
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); v[0] /= l; v[1] /= l; v[2] /= l; }
  for (it = 0; it < 260; it++) {
    var pull = it < 200 ? .05 : 0; for (i = 0; i < n; i++) { for (j = 0; j < 3; j++) p[i][j] += (dirs[i][j] - p[i][j]) * pull; norm(p[i]); }
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var a = p[i], b = p[j], dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], l = Math.hypot(dx, dy, dz); if (l >= sep) continue;
      if (l < 1e-5) { dx = dirs[i][2] + .01; dy = i - j; dz = -dirs[i][0]; l = Math.hypot(dx, dy, dz); var q = (sep) / 2 / l; } else q = (sep - l) / 2 / l;
      a[0] += dx * q; a[1] += dy * q; a[2] += dz * q; b[0] -= dx * q; b[1] -= dy * q; b[2] -= dz * q; norm(a); norm(b);
    }
  }
  return p;
}
function ease(t) { return 1 - Math.pow(1 - t, 3); }

function create(THREE, o) {
  o = o || {}; if (!o.data) throw new Error('create(THREE, {data}) needs the parsed landmarks_data.json');
  var group = new THREE.Group(); group.name = 'usannote-landmarks';
  var want = o.only ? o.data.landmarks.filter(function (d) { return o.only.indexOf(d.id) >= 0; }) : o.data.landmarks, items = [], byId = {}, lang = o.lang || 'ko', year = null, all = false, tris = 0;
  var reduce = o.reducedMotion == null ? !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) : o.reducedMotion;
  var tUp = o.riseSeconds || 1.5, tDown = o.goneSeconds || 1.8, KEY = new THREE.Vector3(-.50, .72, .62).normalize(), FIL = new THREE.Vector3(.75, .25, .35).normalize(), UP = new THREE.Vector3(0, 1, 0);
  want.forEach(function (d) {
    if (!B[d.id]) { if (root.console) console.warn('[landmarks-3d] no builder for ' + d.id); return; }
    var m = mesh(THREE, d.id, o), U = { uRise: { value: 0 }, uGone: { value: 0 }, uAdd: { value: 1 }, uH: { value: m.height }, uB: { value: m.base }, uHi: { value: 0 }, uDim: { value: 1 }, uKey: { value: KEY.clone() }, uFill: { value: FIL.clone() } };
    var mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG }), me = new THREE.Mesh(m.geo, mat);
    me.name = d.id; me.visible = false; group.add(me); tris += m.tris;
    var it = { id: d.id, data: d, mesh: me, uniforms: U, height: m.height, tris: m.tris, rise: 0, gone: 0, add: 1, phase: 0, state: 'before', heading: 0, frame: new THREE.Matrix4(), pos: new THREE.Vector3(), south: new THREE.Vector3(0, 0, 1), scale: 1, dir: dirOf(d.lat, d.lon) }; items.push(it); byId[d.id] = it;
  });
  /* leader from the true place to the moved miniature */
  var lead = null, LS = 8;
  function buildLead(radius, scale, moved) {
    if (lead) { group.remove(lead); lead.geometry.dispose(); lead.material.dispose(); lead = null; } if (o.leaders === false) return;
    var pos = [], own = [];
    items.forEach(function (it, i) {
      var a = it.dir, b = moved[i], gap = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (gap < scale / radius * .25) return;
      function P(t) { var v = [0, 1, 2].map(function (j) { return lerp(a[j], b[j], t); }), l = Math.hypot(v[0], v[1], v[2]), R = radius * 1.0022 / l; return [v[0] * R, v[1] * R, v[2] * R]; }
      for (var s = 0; s < LS; s++) { pos.push.apply(pos, P(s / LS).concat(P((s + 1) / LS))); own.push(i, i); }
      var e = Math.abs(a[1]) > .95 ? [1, 0, 0] : [0, 1, 0], u = new THREE.Vector3().fromArray(e).cross(new THREE.Vector3().fromArray(a)).normalize(), w = new THREE.Vector3().fromArray(a).cross(u), r = scale / radius * .10;
      for (s = 0; s < 10; s++) [s, s + 1].forEach(function (q) { var g = q / 10 * TAU, v = new THREE.Vector3().fromArray(a).addScaledVector(u, Math.cos(g) * r).addScaledVector(w, Math.sin(g) * r).normalize().multiplyScalar(radius * 1.0022); pos.push(v.x, v.y, v.z); own.push(i); });
    });
    if (!pos.length) return; var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(own.length * 4), 4));
    lead = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); lead.name = 'leaders'; lead.userData.own = own; group.add(lead); tintLead();
  }
  function tintLead() { if (!lead) return; var c = lead.geometry.attributes.color, own = lead.userData.own; for (var i = 0; i < own.length; i++) { var it = items[own[i]]; c.setXYZW(i, .88, .66, .30, it.mesh.visible ? .85 * Math.min(it.rise * 2, 1) * (1 - it.gone) : 0); } c.needsUpdate = true; }
  /* lean: the plinth stays flat on the ground while the body slants north, so a camera
     looking straight down still sees the front (oblique map projection) */
  function orient(it, up, pos, scale, heading, lean) {
    var y = new THREE.Vector3().fromArray(up), x = new THREE.Vector3(0, 1, 0).cross(y); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); var z = new THREE.Vector3().crossVectors(x, y);
    it.south = z.clone(); it.pos = new THREE.Vector3().fromArray(pos); it.scale = scale;
    it.frame = new THREE.Matrix4().makeBasis(x, y.multiplyScalar(Math.cos(lean || 0)).addScaledVector(z, -Math.sin(lean || 0)), z).scale(new THREE.Vector3(scale, scale, scale)).setPosition(it.pos);
    it.mesh.matrixAutoUpdate = false; it.mesh.position.copy(it.pos); turn(it, heading || 0);
  }
  /* the key light belongs to the ground: turning a miniature does not turn its light */
  function turn(it, a) { it.heading = a; it.mesh.matrix.copy(it.frame).multiply(new THREE.Matrix4().makeRotationY(a)); it.uniforms.uKey.value.copy(KEY).applyAxisAngle(UP, -a); it.uniforms.uFill.value.copy(FIL).applyAxisAngle(UP, -a); it.mesh.updateMatrixWorld(true); }
  function target(it) {
    if (all) return { rise: 1, gone: 0, add: 1, phase: it.phase, state: 'standing' };
    var s = stateAt(it.data, year), ad = 1; (it.data.addons || []).forEach(function (a) { if (year < a.builtYear) ad = 0; });
    return s.state === 'before' ? { rise: 0, gone: 0, add: ad, phase: 0, state: s.state } : { rise: 1, gone: s.state === 'gone' ? 1 : 0, add: ad, phase: s.phase, state: s.state };
  }
  function apply(it) { it.uniforms.uRise.value = ease(it.rise); it.uniforms.uGone.value = it.gone; it.uniforms.uAdd.value = ease(it.add); it.mesh.visible = it.rise > .001 && it.gone < .999; }
  function snap(it, t) { it.rise = t.rise; it.gone = t.gone; it.add = t.add; it.phase = t.phase; it.state = t.state; apply(it); }
  function step(v, to, d) { return v < to ? Math.min(v + d, to) : Math.max(v - d, to); }

  var api = {
    group: group, items: items, get: function (id) { return byId[id]; },
    stats: { landmarks: items.length, triangles: tris, drawCalls: items.length + 1 },
    get year() { return year; }, get lang() { return lang; }, setLang: function (l) { lang = l; return api; },
    name: function (id, l) { var n = byId[id].data.name; return n[l || lang] || n.en; },
    yearText: function (id, l) { var d = byId[id].data, p = phasesOf(d); l = l || lang; return p.map(function (q, i) { return formatYear(q[0], l, d.builtApprox && !i) + (q[1] == null ? '' : ' ~ ' + formatYear(q[1], l, d.destroyedApprox)); }).join(' · '); },
    /* year from the slider. immediate:true jumps to the final picture (capture, reduced motion) */
    setYear: function (y, p) { year = Math.round(y) || 1; if (p && p.immediate || reduce) { items.forEach(function (it) { snap(it, target(it)); }); tintLead(); } return api; },
    showAll: function (on, p) { all = on !== false; if (year == null) year = 2000; if (p && p.immediate || reduce) { items.forEach(function (it) { snap(it, target(it)); }); tintLead(); } return api; },
    /* seconds since the last frame; true while anything is still moving */
    update: function (dt) {
      if (year == null && !all) return false; dt = Math.min(dt || 0, .1); var moving = false;
      items.forEach(function (it) {
        var t = target(it); it.state = t.state;
        if (t.rise && !t.gone && it.gone > 0 && t.phase > it.phase) { it.gone = 0; it.rise = 0; }        /* rebuilt later: rise again */
        if (!t.rise && it.gone > .98) { it.gone = 0; it.rise = 0; }                                       /* rewound past the start */
        if (t.gone && it.rise === 0) { it.gone = 1; it.rise = 1; }                                        /* jumped over its whole life */
        if (t.gone && it.phase !== t.phase && it.gone === 0 && t.phase < it.phase) it.phase = t.phase;
        it.phase = t.phase; var a = it.rise, g = it.gone, d = it.add;
        it.rise = step(a, t.rise, dt / tUp); it.gone = step(g, t.gone, dt / tDown); it.add = it.rise < .02 && t.add ? 1 : step(d, t.add, dt / tUp); if (it.rise < .02 && !t.add) it.add = 0;
        if (it.rise !== a || it.gone !== g || it.add !== d) { moving = true; apply(it); }
      });
      if (moving) tintLead(); return moving;
    },
    /* radius of the host globe, scale = model size in the same unit. spread:false keeps true places,
       lean (radians) slants bodies so fronts show from above */
    placeOnGlobe: function (p) { p = p || {}; var R = p.radius || 1, s = p.scale || R * .1, dirs = items.map(function (i) { return i.dir; }), mv = p.spread === false ? dirs : spread(dirs, s / R * PR * 2 * 1.10); items.forEach(function (it, i) { it.at = mv[i]; orient(it, mv[i], mv[i].map(function (v) { return v * R * .9995; }), s, p.heading == null ? .38 : p.heading, p.lean == null ? .5 : p.lean); }); buildLead(R, s, mv); return api; },
    /* flat maps: project(lat, lon) -> [x, y, z] on a y-up ground */
    placeOnMap: function (project, p) { p = p || {}; items.forEach(function (it) { orient(it, [0, 1, 0], project(it.data.lat, it.data.lon), p.scale || 1, p.heading || 0); }); if (lead) lead.visible = false; return api; },
    placeGrid: function (p) { p = p || {}; var c = p.cols || 5, g = p.gap || 1.5, gz = p.gapZ || g, rows = Math.ceil(items.length / c); items.forEach(function (it, i) { var r = Math.floor(i / c), n = Math.min(c, items.length - r * c); orient(it, [0, 1, 0], [(i % c - (n - 1) / 2) * g, 0, (Math.floor(i / c) - (rows - 1) / 2) * gz], p.scale || 1, p.heading || 0); }); if (lead) lead.visible = false; return { cols: c, rows: rows, width: c * g, depth: rows * gz }; },
    setHeading: function (id, a) { turn(byId[id], a); return api; },
    highlight: function (id) { items.forEach(function (it) { it.uniforms.uHi.value = it.id === id ? 1 : 0; }); return api; },
    dim: function (v, except) { items.forEach(function (it) { it.uniforms.uDim.value = it.id === except ? 1 : v; }); return api; },
    pick: function (ray) { var h = ray.intersectObjects(items.filter(function (i) { return i.mesh.visible && i.rise > .5; }).map(function (i) { return i.mesh; }), false)[0]; return h ? h.object.name : null; },
    /* label anchors in CSS pixels. globe: radius, hides those behind the horizon */
    anchors: function (camera, w, h, globe) {
      var v = new THREE.Vector3(), c = camera.getWorldPosition(new THREE.Vector3()), out = [];
      items.forEach(function (it) { if (!it.mesh.visible) return; v.copy(it.pos).applyMatrix4(group.matrixWorld); var vis = !globe || v.dot(c) > globe * globe * 1.02; v.copy(it.pos).addScaledVector(it.south, PR * 1.02 * it.scale).applyMatrix4(group.matrixWorld).project(camera); if (vis && v.z < 1) out.push({ id: it.id, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, z: v.z, alpha: Math.min(it.rise * 1.6, 1) * (1 - it.gone) }); });
      return out.sort(function (a, b) { return a.z - b.z; });
    },
    dispose: function () { items.forEach(function (it) { it.mesh.geometry.dispose(); it.mesh.material.dispose(); }); if (lead) { lead.geometry.dispose(); lead.material.dispose(); } if (group.parent) group.parent.remove(group); }
  };
  return api;
}

root.USANNOTE_LANDMARKS = {
  version: '1.1.0', create: create, load: load, validate: validate, stateAt: stateAt, formatYear: formatYear,
  isMobile: isMobile, pixelRatio: pixelRatio, createRenderer: createRenderer, ids: function () { return Object.keys(B); },
  /* add your own: register('id', function (k) { k.box(w,h,d, x,y,z, k.C.gold) }) */
  register: function (id, fn) { B[id] = fn; }, palette: C,
  /* v1.1.0: the kit and the builders, for renderers without three.js (assets/monuments/) */
  Kit: Kit, builders: B, mix: mixc, rnd: rnd
};
K.C = C;
})(typeof globalThis !== 'undefined' ? globalThis : window);
