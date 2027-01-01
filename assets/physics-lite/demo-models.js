/* 우산노트 PHYSICS-LITE 데모용 모형 (demo.html 만 부른다. 물리 모듈 4종은 이 파일이 없어도 된다)
   모든 모형은 코드로 만든 낱장 도형이고 색은 꼭짓점에 칠한다. 그림 파일 0개.
   aLimb = (축 높이, 축 앞뒤, 위상, 세기): 다리와 팔은 걸음 위상으로 흔들고, 세기 2 는 바퀴다. aTint 1 = 편 색을 입힐 자리 */
(function () {
'use strict';
var T = THREE, PI = Math.PI, V = T.Vector3, tmp = new T.Color();

function Bag() { this.p = []; this.n = []; this.c = []; this.l = []; this.t = []; }
Bag.prototype.add = function (g, color, o) {
  o = o || {}; g = g.index ? g.toNonIndexed() : g; var m = new T.Matrix4(), e = new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'), s = o.s || [1, 1, 1]; m.compose(new V(o.x || 0, o.y || 0, o.z || 0), new T.Quaternion().setFromEuler(e), new V(s[0], s[1], s[2])); g.applyMatrix4(m); if (!o.smooth) g.computeVertexNormals();
  var P = g.attributes.position, N = g.attributes.normal, L = o.limb || [0, 0, 0, 0]; tmp.set(color); var j = o.vary == null ? .1 : o.vary, k = 1;
  for (var i = 0; i < P.count; i++) { if (i % 6 === 0) k = 1 + (Math.sin(i * 12.9898 + P.count) * 43758.5453 % 1) * j; var ao = o.ao ? Math.min(1, .55 + .45 * (P.getY(i) - o.ao[0]) / o.ao[1]) : 1; this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(tmp.r * k * ao, tmp.g * k * ao, tmp.b * k * ao); this.l.push(L[0], L[1], L[2], L[3]); this.t.push(o.tint || 0); }
  return this;
};
Bag.prototype.done = function () { var g = new T.BufferGeometry(), f = function (a, k) { return new T.Float32BufferAttribute(a, k); }; g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aLimb', f(this.l, 4)); g.setAttribute('aTint', f(this.t, 1)); g.computeBoundingSphere(); return g; };
/* LITE: 멀리서 볼 때와 그림자에 쓰는 가벼운 모형. 면을 줄이고 작은 장식을 뺀다 */
var LITE = false;
function seg(n, lo) { return LITE ? Math.max(lo || 3, Math.round(n * .5)) : n; }
function box(w, h, d) { return new T.BoxGeometry(w, h, d); }
function cyl(a, b, h, n, open) { return new T.CylinderGeometry(a, b, h, seg(n || 7), 1, !!open || (LITE && Math.max(a, b) < .2)); }
function ball(r, w, h) { return new T.SphereGeometry(r, seg(w || 8, 4), seg(h || 6)); }
function ring(r, t, a, n, arc) { return new T.TorusGeometry(r, t, seg(a), seg(n, 8), arc || PI * 2); }

/* ───── 사람 ───── 키 1.72m, 앞 = +z */
function man(b, x, y, z, o) {
  o = o || {}; var skin = '#c08a63', cloth = o.cloth || '#b9ab8c', metal = o.metal || '#9aa0a6', leather = '#5b3d27', A = [0, .42, .16]; 
  if (!o.ride) {
    for (var k = -1; k <= 1; k += 2) { b.add(cyl(.085, .065, .46, 6), skin, { x: x + k * .1, y: y + .6, z: z, limb: [y + .86, z, k > 0 ? 0 : PI, .62] }); b.add(cyl(.066, .05, .4, 6), '#8f6748', { x: x + k * .1, y: y + .22, z: z - .01, limb: [y + .86, z, k > 0 ? 0 : PI, .62] }); b.add(box(.1, .07, .25), leather, { x: x + k * .1, y: y + .04, z: z + .05, limb: [y + .86, z, k > 0 ? 0 : PI, .62] }); }
  } else for (k = -1; k <= 1; k += 2) { b.add(cyl(.095, .075, .48, 6), cloth, { x: x + k * .27, y: y + .72, z: z + .1, rz: k * .34, rx: -.5 }); b.add(cyl(.07, .055, .42, 6), leather, { x: x + k * .35, y: y + .36, z: z + .12 }); }
  b.add(cyl(.17, .27, .36, 9), cloth, { x: x, y: y + .84, z: z, tint: 1, ao: [y + .66, .5] });               /* 치마 */
  b.add(cyl(.205, .175, .46, 9), metal, { x: x, y: y + 1.2, z: z, s: [1, 1, .78], vary: .05 });               /* 갑옷 */
  if (!LITE) b.add(cyl(.185, .19, .06, 9), leather, { x: x, y: y + 1.0, z: z, s: [1, 1, .8] });
  if (!LITE) for (k = -1; k <= 1; k += 2) b.add(ball(.09, 7, 5), metal, { x: x + k * .22, y: y + 1.38, z: z, s: [1, .8, 1] });
  if (!LITE) b.add(cyl(.055, .06, .1, 6), skin, { x: x, y: y + 1.47, z: z }); b.add(ball(.105, 8, 7), skin, { x: x, y: y + 1.58, z: z + .01, s: [.9, 1.1, 1] });
  b.add(new T.SphereGeometry(.128, seg(9, 5), seg(5, 2), 0, PI * 2, 0, PI * .56), metal, { x: x, y: y + 1.61, z: z - .005, s: [.95, 1.08, 1.05], vary: .04 });
  if (o.crest !== false) b.add(box(.035, .1, .26), cloth, { x: x, y: y + 1.77, z: z - .03, tint: 1 });
  /* 왼팔 + 방패 · 오른팔 + 창 */
  b.add(cyl(.05, .045, .34, 5), skin, { x: x - .26, y: y + 1.2, z: z + .07, rx: -.5 }); b.add(cyl(.045, .04, .3, 5), skin, { x: x - .25, y: y + 1.03, z: z + .2, rx: -1.4 });
  b.add(cyl(.05, .045, .34, 5), skin, { x: x + .26, y: y + 1.2, z: z + .05, rx: -.4 }); b.add(cyl(.045, .04, .28, 5), skin, { x: x + .27, y: y + 1.08, z: z + .2, rx: -1.7 });
  if (o.shield !== false && LITE) b.add(new T.CylinderGeometry(.31, .31, .04, 9), cloth, { x: x - .1, y: y + 1.04, z: z + .33, rx: PI / 2, tint: 1, vary: 0 });
  else if (o.shield !== false) { b.add(cyl(.3, .3, .035, 14), cloth, { x: x - .1, y: y + 1.04, z: z + .33, rx: PI / 2, tint: 1, vary: 0 }); b.add(ring(.3, .022, 5, 14), '#c9a24a', { x: x - .1, y: y + 1.04, z: z + .345, vary: 0 }); b.add(ball(.07, 7, 4), '#c9a24a', { x: x - .1, y: y + 1.04, z: z + .35, s: [1, 1, .6], vary: 0 }); }
  if (o.spear !== false) { var h = o.spear || 2.4; b.add(cyl(.016, .018, h, 5), '#7a5532', { x: x + .3, y: y + .1 + h / 2, z: z + .31 }); b.add(new T.ConeGeometry(.04, .2, 4), '#c6ccd2', { x: x + .3, y: y + .2 + h, z: z + .31 }); }
}
/* ───── 말 ───── 길이 2.3m */
function horse(b, x, z, color, o) {
  o = o || {}; var dark = '#2c1d14', k, f; b.add(new T.CapsuleGeometry(.27, .78, seg(4, 1), seg(9, 6)), color, { x: x, y: 1.12, z: z - .1, rx: PI / 2, s: [1, 1, 1.12], ao: [.75, .5] }); b.add(ball(.3, 8, 6), color, { x: x, y: 1.18, z: z - .55, s: [.95, 1, 1] });
  b.add(cyl(.13, .22, .74, 7), color, { x: x, y: 1.56, z: z + .52, rx: .68 }); b.add(box(.05, .6, .16), dark, { x: x, y: 1.66, z: z + .42, rx: .68 });
  b.add(cyl(.075, .125, .46, 7), color, { x: x, y: 1.79, z: z + .86, rx: 2.15 }); b.add(box(.11, .1, .1), dark, { x: x, y: 1.66, z: z + 1.04, rx: .6 }); for (k = -1; k <= 1; k += 2) b.add(new T.ConeGeometry(.035, .13, 4), color, { x: x + k * .06, y: 2.0, z: z + .7 });
  for (k = -1; k <= 1; k += 2) for (f = -1; f <= 1; f += 2) { var ph = (k > 0 ? 0 : .5) + (f > 0 ? 0 : 3.4), zz = z + (f > 0 ? .34 : -.56), L = [1.02, zz, ph, .7]; b.add(cyl(.11, .065, .5, 6), color, { x: x + k * .17, y: .84, z: zz, limb: L }); b.add(cyl(.055, .042, .48, 6), color, { x: x + k * .17, y: .38, z: zz, limb: L }); b.add(cyl(.055, .075, .12, 6), dark, { x: x + k * .17, y: .08, z: zz, limb: L }); }
  b.add(new T.ConeGeometry(.08, .7, 5), dark, { x: x, y: 1.0, z: z - .92, rx: .28, rz: PI });
  if (o.cloth !== false) b.add(cyl(.335, .36, .62, 10, true), '#cfc3a6', { x: x, y: 1.1, z: z - .12, rx: PI / 2, tint: 1, s: [1, 1, 1.08] });
}
var M = { };
M.infantry = function () { var b = new Bag(); man(b, 0, 0, 0, {}); return b.done(); };
M.cavalry = function () { var b = new Bag(); horse(b, 0, 0, '#6a432a'); man(b, 0, .7, -.12, { ride: true, spear: 2.3 }); return b.done(); };
M.chariot = function () {
  var b = new Bag(), wood = '#8a5a30', k, i; horse(b, -.42, .62, '#4f3322', { cloth: false }); horse(b, .42, .62, '#7a5236', { cloth: false });
  b.add(cyl(.035, .045, 2.1, 6), wood, { y: .86, z: .25, rx: PI / 2 }); b.add(box(1.2, .06, .08), wood, { y: 1.34, z: .98 });
  b.add(box(1.0, .07, .95), wood, { y: .62, z: -1.1 }); b.add(new T.CylinderGeometry(.56, .52, .72, 12, 1, true, -PI / 2, PI), '#b8a27a', { y: .98, z: -1.1, tint: 1, s: [1, 1, 1] }); b.add(ring(.56, .03, 5, 12, PI), '#c9a24a', { y: 1.34, z: -1.1, rx: PI / 2 });
  for (k = -1; k <= 1; k += 2) { var L = [.5, -1.15, 0, 2]; b.add(ring(.46, .045, 5, 18), '#3d2a1a', { x: k * .68, y: .5, z: -1.15, ry: PI / 2, limb: L }); b.add(cyl(.09, .09, .16, 8), '#c9a24a', { x: k * .68, y: .5, z: -1.15, rz: PI / 2, limb: L }); for (i = 0; i < (LITE ? 2 : 3); i++) b.add(box(.035, .9, .05), wood, { x: k * .68, y: .5, z: -1.15, rx: i * PI / (LITE ? 2 : 3), limb: L }); }
  b.add(cyl(.04, .04, 1.4, 6), '#3d2a1a', { y: .5, z: -1.15, rz: PI / 2 }); man(b, .2, .64, -1.1, { spear: 2.2, shield: false }); man(b, -.26, .64, -1.16, { spear: false, crest: false }); return b.done();
};
M.captain = function () { var b = new Bag(); man(b, 0, 0, 0, { metal: '#b99a54', spear: 2.6 }); return b.done(); };

/* ───── 배 ───── 단면을 이어 붙인 선체. w(t) 반폭, k(t) 용골 깊이, s(t) 뱃전 높이. t: 0 고물 ~ 1 뱃머리 */
function hull(b, L, o) {
  var n = o.n || 22, m = 9, P = [], i, j; for (i = 0; i <= n; i++) { var t = i / n, z = (t - .5) * L, w = o.w(t), k = o.k(t), s = o.s(t), row = []; for (j = 0; j <= m; j++) { var u = j / m, a = u * PI / 2, y = -k + (s + k) * (1 - Math.cos(a) * .0 - Math.pow(1 - u, 1.0)), x = w * Math.pow(Math.sin(Math.min(1, u * 1.18) * PI / 2), o.full || .7) * (1 - (o.tumble || 0) * Math.max(0, u - .6)); row.push([x, y, z + (o.rake ? o.rake(t, u) : 0)]); } P.push(row); }
  function quad(a, c, d, e, col) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([].concat(a, c, d, a, d, e), 3)); g.computeVertexNormals(); b.add(g, col, { vary: o.vary == null ? .16 : o.vary }); }
  function mir(p) { return [-p[0], p[1], p[2]]; }
  for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var c = o.color(j / m, i / n), A = P[i][j], B = P[i][j + 1], C = P[i + 1][j + 1], D = P[i + 1][j]; quad(A, B, C, D, c); quad(mir(A), mir(D), mir(C), mir(B), c); }
  for (i = 0; i < n; i++) { var t0 = i / n, d = o.deck, q = P[i][m], r = P[i + 1][m], y0 = o.s(t0) - d, y1 = o.s((i + 1) / n) - d; quad([-q[0] * .97, y0, q[2]], [q[0] * .97, y0, q[2]], [r[0] * .97, y1, r[2]], [-r[0] * .97, y1, r[2]], o.deckColor || '#a98456');      /* 갑판 */
    quad([q[0] * .96, y0, q[2]], [q[0], q[1], q[2]], [r[0], r[1], r[2]], [r[0] * .96, y1, r[2]].slice(), o.inner || '#6d4a2c'); quad([-q[0] * .96, y0, q[2]], [-r[0] * .96, y1, r[2]], [-r[0], r[1], r[2]], [-q[0], q[1], q[2]], o.inner || '#6d4a2c'); }
  [0, n].forEach(function (e) { for (var j = 0; j < m; j++) { var A = P[e][j], B = P[e][j + 1], c = o.color(j / m, e / n); if (e) quad(A, B, mir(B), mir(A), c); else quad(mir(A), mir(B), B, A, c); } });      /* 고물과 뱃머리 끝을 막는다 */
  return P;
}
var ss = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
M.galley = function () {
  var b = new Bag(), L = 34, i, k; hull(b, L, { deck: .7, full: .55, w: function (t) { return 2.45 * Math.pow(Math.sin(Math.pow(t, .8) * PI * .93 + .14), .6) + .05; }, k: function (t) { return 1.25 * Math.pow(Math.sin(t * PI * .94 + .12), .4); }, s: function (t) { return 1.75 + 2.6 * Math.pow(1 - Math.min(1, t / .16), 2) * (t < .16 ? 1 : 0) + 1.5 * ss(.9, 1, t); }, color: function (u) { return u < .42 ? '#5a3a22' : u > .84 ? '#b0863e' : u > .7 ? '#7a2f2a' : '#8a5c34'; } });
  b.add(new T.ConeGeometry(.42, 4.2, 6), '#b08a45', { y: -.35, z: L / 2 + 1.1, rx: PI / 2 });                               /* 충각 */
  b.add(box(1.5, .14, 24), '#a98456', { y: 1.62, z: -.5 }); for (i = 0; i < 18; i++) b.add(box(4.1, .1, .34), '#8f6a40', { y: 1.28, z: -10.4 + i * 1.2 });
  for (k = -1; k <= 1; k += 2) b.add(box(.22, .24, 24), '#6b4526', { x: k * 2.5, y: 1.92, z: 0 }); b.add(box(3.2, .16, 3), '#a98456', { y: 2.5, z: -13.2 }); for (i = 0; i < 5; i++) b.add(new T.TorusGeometry(1.5, .05, 4, 10, PI), '#6b4526', { y: 2.9, z: -14.4 + i * .62 }); b.add(new T.CylinderGeometry(1.52, 1.52, 2.6, 12, 1, true, -PI / 2, PI), '#7a2f2a', { y: 2.9, z: -13.15, rx: -PI / 2, rz: 0 });
  for (i = -2; i <= 2; i++) man(b, i % 2 * .5, 1.68, i * 4.2 + 1, { metal: '#a08a5a', cloth: '#a0463a' }); return b.done();
};
/* 노: 한쪽 20자루가 같은 축(뱃전의 줄)을 쓰므로 묶음 하나를 돌리면 모두 함께 젓는다 */
M.oars = function (side) { var b = new Bag(); for (var i = 0; i < 20; i++) { b.add(cyl(.045, .055, 6.2, 5), '#b08a58', { x: side * 2.35, y: -.6, z: (i - 9.5) * 1.15, rz: side * 1.32 }); b.add(box(.05, .3, 1.2), '#c09a66', { x: side * 5.0, y: -1.28, z: (i - 9.5) * 1.15, rz: side * 1.32, rx: 0, s: [1, 1, .3] }); b.add(box(1.2, .04, .26), '#c09a66', { x: side * 5.2, y: -1.34, z: (i - 9.5) * 1.15, rz: -side * .25 }); } return b.done(); };
M.sailer = function () {
  var b = new Bag(), L = 38, i, k; hull(b, L, { deck: 1.1, full: .5, tumble: .5, n: 24, w: function (t) { return 4.7 * Math.pow(Math.sin(Math.min(1, t * .78 + .3) * PI * (t > .55 ? 1 : 1)), .0 + .5) * (1 - ss(.72, 1, t) * .97) * (.72 + .28 * ss(0, .22, t)); }, k: function (t) { return 3.3 * (1 - .45 * ss(.8, 1, t)); }, s: function (t) { return 3.1 + 3.6 * (1 - ss(.16, .36, t)) + 2.0 * ss(.74, .84, t) + .8 * Math.pow(Math.abs(t - .5) * 2, 2); }, rake: function (t, u) { return t > .8 ? (t - .8) * 9 * u : t < .1 ? -(0.1 - t) * 14 * u : 0; },
    color: function (u, t) { return u < .44 ? '#5b4130' : u > .93 ? '#c19a4a' : u > .78 && u < .86 ? '#c19a4a' : u > .58 && u < .7 ? '#d9c492' : '#8a5a35'; } });
  for (k = -1; k <= 1; k += 2) for (i = 0; i < 7; i++) { var z = -8 + i * 2.9, x = 4.15 - (i > 5 ? .5 : 0); b.add(box(.3, .75, .85), '#3a2415', { x: k * x, y: 1.75, z: z }); b.add(cyl(.17, .2, 1.3, 7), '#26292c', { x: k * (x + .35), y: 1.72, z: z, rz: PI / 2 }); }
  for (i = 0; i < 4; i++) b.add(box(1.1, 1, .12), '#e8c46a', { x: -2.4 + i * 1.6, y: 4.7, z: -L / 2 - .95, vary: .02 }); b.add(box(7, .25, .3), '#c19a4a', { y: 5.5, z: -L / 2 - 1 }); b.add(box(7, .25, .3), '#c19a4a', { y: 3.9, z: -L / 2 - .7 });
  b.add(cyl(.16, .3, 13, 7), '#8a6238', { y: 6.6, z: L / 2 + 5, rx: 1.25 });
  for (i = 0; i < 3; i++) { var mz = [11, 0, -11.5][i], h = [23, 27, 19][i], y0 = [2, 2, 5][i]; b.add(cyl(.2, .44, h, 8), '#8a6238', { y: y0 + h / 2, z: mz }); b.add(cyl(.72, .5, .7, 9), '#6d4a2c', { y: y0 + h * .56 + .3, z: mz - .25 });
    for (k = -1; k <= 1; k += 2) for (var s = 0; s < 4; s++) { var A = new V(k * .2, y0 + h * .56, mz), B = new V(k * 4.3, 3.6 + (i === 2 ? 2.4 : 0), mz - 1.8 + s * 1.1), d = B.clone().sub(A), q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize()), e = new T.Euler().setFromQuaternion(q, 'YXZ'); b.add(cyl(.035, .035, d.length(), 4), '#2b2018', { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2, rx: e.x, ry: e.y, rz: e.z }); } }
  for (i = 0; i < 5; i++) man(b, (i % 3 - 1) * 1.6, 2.1, -7 + i * 3.4, { metal: '#4d5a6b', spear: false, shield: false, crest: false, cloth: '#6b5a44' }); return b.done();
};
M.warship = function () {
  var b = new Bag(), L = 74, g = '#7d8790', g2 = '#69737c', dk = '#3b4247', i, k; hull(b, L, { deck: .25, full: .42, n: 26, vary: .035, deckColor: '#8d7a5f', inner: '#69737c', w: function (t) { return 5.5 * Math.pow(Math.sin(Math.min(1, t * .74 + .27) * PI), .55) * (1 - ss(.66, 1, t) * .985); }, k: function (t) { return 4; }, s: function (t) { return 4.1 + 1.9 * ss(.62, 1, t); }, rake: function (t, u) { return t > .85 ? (t - .85) * 14 * u : 0; }, color: function (u) { return u < .46 ? '#6e2f2a' : u < .52 ? '#23272a' : g; } });
  b.add(box(6.6, 2.6, 24), g, { y: 5.3, z: 1, vary: .03 }); b.add(box(5.6, 2.4, 9), g2, { y: 7.8, z: 9, vary: .03 }); b.add(box(4.6, 2, 5), g, { y: 10, z: 9.5, vary: .03 }); for (i = -3; i <= 3; i++) b.add(box(.5, .55, .08), '#b9d2de', { x: i * .64, y: 10.2, z: 12.02, vary: 0 }); for (k = -1; k <= 1; k += 2) for (i = 0; i < 9; i++) b.add(cyl(.2, .2, .06, 8), '#22282c', { x: k * 3.32, y: 5.4, z: -9 + i * 2.5, rz: PI / 2, vary: 0 });
  for (i = 0; i < 3; i++) { var z = 3.2 - i * 6.2; b.add(cyl(1.15, 1.3, 7.2, 14), g2, { y: 10, z: z, rx: -.09, vary: .03 }); b.add(cyl(1.19, 1.19, .8, 14), dk, { y: 13.4, z: z - .31, rx: -.09, vary: 0 }); }
  [[24.5, 1, 4.9], [-19, -1, 4.2], [-27.5, -1, 4.2]].forEach(function (q) { b.add(cyl(2.5, 2.7, .9, 14), g2, { y: q[2] + .1, z: q[0], vary: .02 }); b.add(box(3.8, 1.7, 4.2), g, { y: q[2] + 1.3, z: q[0], vary: .03 }); for (k = -1; k <= 1; k += 2) b.add(cyl(.16, .24, 7, 8), dk, { x: k * .8, y: q[2] + 1.75, z: q[0] + q[1] * 5, rx: PI / 2 - q[1] * .07 }); });
  b.add(cyl(.12, .26, 16, 7), g2, { y: 17, z: 8 }); b.add(box(3.4, .12, .12), g2, { y: 21, z: 8 }); b.add(cyl(.9, .7, .8, 9), g, { y: 18.6, z: 8 }); b.add(cyl(.1, .2, 12, 7), g2, { y: 12, z: -14 }); b.add(cyl(.06, .08, 5, 6), g2, { y: 6.4, z: -L / 2 + 1 });
  for (k = -1; k <= 1; k += 2) for (i = 0; i < 2; i++) { b.add(new T.CapsuleGeometry(.75, 4, 3, 8), '#c9c6ba', { x: k * 4, y: 7.2, z: -4 - i * 7, rx: PI / 2, s: [1, 1, .7], vary: .03 }); } return b.done();
};
/* ───── 투석기 ───── 받침과 팔을 따로 만든다 */
M.trebuchet = function () { var b = new Bag(), w = '#84592f', k, i; for (k = -1; k <= 1; k += 2) { b.add(box(.32, .32, 6.4), w, { x: k * 1.25, y: .3 }); b.add(box(.26, 4.9, .26), w, { x: k * 1.2, y: 2.5, z: 1.15, rx: -.42 }); b.add(box(.26, 4.9, .26), w, { x: k * 1.2, y: 2.5, z: -1.15, rx: .42 }); b.add(box(.2, .2, 2.7), w, { x: k * 1.2, y: 2, z: 0 }); } for (i = -1; i <= 1; i++) b.add(box(2.9, .28, .28), w, { y: .34, z: i * 2.8 }); b.add(cyl(.13, .13, 2.9, 8), '#3b2a1c', { y: 4.55, rz: PI / 2 }); return b.done(); };
M.trebArm = function () { var b = new Bag(), w = '#9a6b3a'; b.add(cyl(.09, .2, 7.6, 6), w, { z: -2.3, rx: -PI / 2 }); b.add(box(1.3, 1.3, 1.1), '#5b3f26', { z: 2.1, y: -.75 }); b.add(box(1.36, .14, 1.16), '#2f2f31', { z: 2.1, y: -.5 }); b.add(box(1.36, .14, 1.16), '#2f2f31', { z: 2.1, y: -1.05 }); return b.done(); };
M.rock = function (seed) { var g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new V(); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var k = .78 + .16 * Math.sin(v.x * 3.1 + seed) * Math.cos(v.z * 2.7 + seed * 2) + .1 * Math.sin(v.y * 5.3 + v.x * 4 + seed); p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } return new Bag().add(g, '#8b857a', { ao: [-.3, .8], vary: .12 }).done(); };
M.tree = function () { var b = new Bag(); b.add(cyl(.16, .28, 2, 6), '#5a3f28', { y: 1 }); for (var i = 0; i < 4; i++) { var g = new T.ConeGeometry(2.1 - i * .45, 2.3, 9), p = g.attributes.position; for (var j = 0; j < p.count; j++) p.setY(j, p.getY(j) + Math.sin(j * 7.7 + i) * .16); b.add(g, ['#3f5a35', '#4a6a3c', '#567844', '#61844c'][i], { y: 2.4 + i * 1.35, ry: i, vary: .2 }); } return b.done(); };
M.tuft = function () { var p = [], c = [], i; for (i = 0; i < 6; i++) { var a = i * 1.05 + .3, x = Math.cos(a) * .1, z = Math.sin(a) * .1, h = .28 + (i * 37 % 10) * .025, w = .035, bx = Math.cos(a) * .17, bz = Math.sin(a) * .17; p.push(x - z * w * 10 * .1 - w, 0, z, x + w, 0, z, x + bx, h, z + bz); c.push(.15, .19, .07, .15, .19, .07, .42, .46, .2); } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); var n = []; for (i = 0; i < p.length; i += 3) n.push(0, 1, 0); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g; };
M.lite = function (k) { LITE = true; var g = M[k](); LITE = false; return g; };
M.Bag = Bag; M.cyl = cyl; M.box = box;
window.PL_MODELS = M;
})();
