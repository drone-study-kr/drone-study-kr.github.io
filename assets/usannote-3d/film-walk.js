/* 우산노트 · film-walk.js v1.0 — 3D 영상 9편의 지도 위 부대가 걷고 달리는 그림
   · 걸음은 assets/usan-world/motion.js 한 곳에서 온다. 옆에서 본 뼈대 위에 차림을 그려 20컷 + 선 자세 1컷의 띠를 만든다(벡터, 내려받는 그림 없음)
   · 십자군·2차 대전은 3D 모형을 같은 걸음으로 구운 그림 띠를 쓴다(assets/cine/tools/bake-video-units.html)
   · 어느 컷을 보일지는 그 부대가 나아간 거리로 정한다. 되감아도 같은 그림이고, 멈추면 선 자세다
   · 지도 위의 부대는 몸집에 비해 아주 빨리 움직인다. 빠르면 행군에서 구보로, 걷기에서 속보·질주로 바꾸고, 그래도 넘치는 만큼은 발놀림을 1초 2.4바퀴에서 묶는다
   쓰는 법: USN_WALK.patch(SH) 셰이더를 컴파일하기 전에 · W = USN_WALK.make(gl, ICON, { 아이콘: 차림 }, 그림 띠) · W.bind(프로그램) 부대를 그리기 직전에 */
(function (w) {
'use strict';
var MO = w.USAN_MOTION, N = 20, C = N + 1, S = 192, TAU = Math.PI * 2, CAP = 2.4;
if (!MO) { w.USN_WALK = { patch: function () {}, make: function () { return { bind: function () {} }; }, load: function () { return Promise.resolve(null); } }; return; }

/* ═ 그리는 손 ═ 단위 0~100, 바닥 92. o 1 이면 둘레를 두른 윤곽 */
/* f 는 굵기: 지도 위에서는 손톱만 하게 보이므로 실제 사람보다 통통하게 그린다 */
function Pen(g, o, f) { this.g = g; this.o = o; this.f = f || 1; }
Pen.prototype = {
  path: function (P, soft) { var g = this.g, n = P.length, i; g.beginPath(); if (!soft) { P.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); } else { for (i = 0; i < n; i++) { var a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; if (!i) g.moveTo(b[0], b[1]); g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } } g.closePath(); },
  poly: function (P, soft, gap) { var g = this.g; this.path(P, soft); if (this.o) { g.lineWidth = 9; g.stroke(); } else if (gap) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = gap * 2; g.stroke(); g.globalCompositeOperation = 'source-over'; } g.fill(); },
  /* 끝마다 굵기가 다른 팔다리 */
  limb: function (P, R, gap) { var g = this.g, me = this, f = this.f; R = R.map(function (x) { return x * f; }); function run(x) { P.forEach(function (p, i) { g.beginPath(); g.arc(p[0], p[1], R[i] + x, 0, 7); g.fill(); if (i) { var q = P[i - 1], a = Math.atan2(p[1] - q[1], p[0] - q[0]), nx = -Math.sin(a), ny = Math.cos(a), r0 = R[i - 1] + x, r1 = R[i] + x; g.beginPath(); g.moveTo(q[0] + nx * r0, q[1] + ny * r0); g.lineTo(p[0] + nx * r1, p[1] + ny * r1); g.lineTo(p[0] - nx * r1, p[1] - ny * r1); g.lineTo(q[0] - nx * r0, q[1] - ny * r0); g.fill(); } }); } if (me.o) return run(4.5); if (gap) { g.globalCompositeOperation = 'destination-out'; run(gap); g.globalCompositeOperation = 'source-over'; } run(0); },
  line: function (P, t) { var g = this.g; g.lineWidth = t * (1 + (this.f - 1) * .8) + (this.o ? 9 : 0); g.beginPath(); P.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); },
  cut: function (P, t) { if (this.o) return; var g = this.g; g.globalCompositeOperation = 'destination-out'; g.lineWidth = t; g.beginPath(); P.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); g.globalCompositeOperation = 'source-over'; },
  disc: function (p, r, gap) { this.limb([p], [r], gap); },
  ring: function (p, r, t) { var g = this.g; g.lineWidth = t + (this.o ? 9 : 0); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.stroke(); }
};
/* 뼈 b 에 붙은 점 → 화면. 앞(+z)이 오른쪽이라 가까운 쪽은 몸의 오른쪽(-x)이다 */
function eye(M, u, cx) { return function (b, p) { var i = b * 12, y = M[i + 4] * p[0] + M[i + 5] * p[1] + M[i + 6] * p[2] + M[i + 7], z = M[i + 8] * p[0] + M[i + 9] * p[1] + M[i + 10] * p[2] + M[i + 11]; return [cx + u * z, 92 - u * y]; }; }
function side(p, s) { return [p[0] * s, p[1], p[2]]; }

/* ═ 사람 ═ */
var U1 = 44;
function manLeg(d, E, r, s, gap, o) { var b = s > 0 ? 3 : 6, k = o.fat || 1; d.limb([E(b, side(r.hip, s)), E(b, side(r.knee, s)), E(b + 1, side(r.ankle, s))], [4.6 * k, 3.3 * k, 2.2 * k], gap); var a = r.ankle; d.limb([E(b + 2, [a[0] * s, .035, a[2] - .045]), E(b + 2, [a[0] * s, .030, a[2] + .135])], [2.2 * k, 1.7 * k], gap * .5); }
function man(d, M, G, o) {
  var E = eye(M, U1, o.cx || 48), r = G.rig, T = function (y, z) { return E(1, [0, y, z * 1.34]); };
  if (o.back) o.back(d, E, T);
  if (!o.robe) { manLeg(d, E, r, 1, 0, o); manLeg(d, E, r, -1, 1.2, o); }
  else { /* 긴 옷: 두 발 사이를 덮는 자락. 앞선 무릎이 옷을 민다 */
    [1, -1].forEach(function (s) { var b = s > 0 ? 3 : 6, a = r.ankle; d.limb([E(b + 2, [a[0] * s, .04, a[2] - .05]), E(b + 2, [a[0] * s, .03, a[2] + .14])], [2.5, 1.9]); });
    var H = [1, -1].map(function (s) { var b = s > 0 ? 3 : 6; return [E(b, side(r.knee, s)), E(b + 1, [r.ankle[0] * s, .16, r.ankle[2]])]; }), f = H[0][0][0] > H[1][0][0] ? 0 : 1, k = 1 - f, y = 92 - U1 * .11;
    d.poly([T(1.0, .15), [Math.max(H[f][0][0], H[k][0][0]) + 5.2, H[f][0][1]], [Math.max(H[0][1][0], H[1][1][0]) + 5.4, Math.min(y, Math.max(H[0][1][1], H[1][1][1]) + 1.5)], [(H[0][1][0] + H[1][1][0]) / 2, y + .8], [Math.min(H[0][1][0], H[1][1][0]) - 5.0, y - 1], [Math.min(H[f][0][0], H[k][0][0]) - 5.4, H[k][0][1]], T(1.0, -.15)], 1); }
  /* 윗몸과 허리옷 */
  if (!o.robe) { var hx = E(0, [0, .93, 0]), h1 = E(3, [.085, .66, 0]), h2 = E(6, [-.085, .66, 0]), lo = Math.min(h1[0], h2[0]), hi = Math.max(h1[0], h2[0]); d.poly([T(1.05, .15), [hi + 6.4, (h1[1] + h2[1]) / 2], [lo - 6.4, (h1[1] + h2[1]) / 2 + .6], T(1.05, -.15)], 0); void hx; }
  d.poly([T(.90, .135), T(1.12, .165), T(1.33, .165), T(1.44, .07), T(1.44, -.07), T(1.36, -.165), T(1.10, -.145), T(.90, -.135)], 1);
  /* 머리 */ var hd = E(2, [0, 1.63, .02]); d.limb([T(1.42, 0), hd], [2.6, 4.6]); if (o.hat) HATS[o.hat](d, function (y, z) { return E(2, [0, 1.63 + (y - 1.63) * 1.24, z * 1.26 + .01]); });
  if (o.arm) o.arm(d, E, T, M);
}
var HATS = {
  helm: function (d, h) { d.poly([h(1.60, -.16), h(1.72, -.15), h(1.82, -.02), h(1.74, .13), h(1.645, .165), h(1.645, .10), h(1.60, -.02)], 1); },
  crest: function (d, h) { HATS.helm(d, h); d.poly([h(1.79, .12), h(1.92, .02), h(1.88, -.16), h(1.66, -.25), h(1.74, -.13), h(1.80, -.02)], 1); },
  plume: function (d, h) { HATS.helm(d, h); d.line([h(1.80, -.02), h(1.98, -.03)], 2.4); },
  morion: function (d, h) { d.poly([h(1.66, -.24), h(1.70, -.12), h(1.84, -.02), h(1.72, .11), h(1.69, .26), h(1.645, .12), h(1.645, -.12)], 0); },
  brodie: function (d, h) { d.poly([h(1.68, -.24), h(1.77, -.12), h(1.82, 0), h(1.77, .12), h(1.68, .24)], 0); },
  cone: function (d, h) { d.poly([h(1.66, -.30), h(1.90, 0), h(1.66, .30)], 0); },
  cloth: function (d, h) { d.poly([h(1.72, .09), h(1.80, -.02), h(1.70, -.15), h(1.42, -.20), h(1.40, -.06), h(1.60, -.04)], 1); },
  lion: function (d, h) { d.poly([h(1.66, .17), h(1.80, .10), h(1.82, -.06), h(1.70, -.16), h(1.40, -.20), h(1.38, -.06), h(1.62, .0)], 1); }
};
function hand(M, G, s) { return function (E) { return E(s > 0 ? 10 : 12, side(G.rig.hand, s)); }; }
/* 팔과 무기. 무기는 윗몸을 따라 움직이므로 걸음에 맞춰 함께 흔들린다 */
function grip(y, z) { return function (d, E, T) { var h = T(y, z); d.limb([T(1.33, -.01), T((1.33 + y) / 2 - .10, z * .42 - .03), h], [2.9, 2.5, 2.1], .9); return h; }; }
var ARM = {
  spear: function (len, shield) { return function (d, E, T) { if (shield === 'round') { d.disc(T(1.08, .22), 9.2, 1.1); d.cut([T(1.28, .17), T(1.08, .22), T(.88, .17)], 1.6); } else if (shield === 'tall') { d.poly([T(1.38, .10), T(1.36, .36), T(.62, .34), T(.52, .22), T(.64, .07)], 0, 1.1); d.cut([T(1.28, .22), T(.68, .21)], 1.8); } var x = .36; grip(1.12, x)(d, E, T); d.line([T(.12, x - .05), T(len, x + .07)], 2.7); d.poly([T(len - .10, x - .005), T(len + .17, x + .08), T(len - .10, x + .13)], 0); }; },
  staff: function (d, E, T, M, G) { var a = E(13, [0, 0, 0]); void a; },
  rifle: function (d, E, T) { d.limb([T(1.33, -.02), T(1.10, .10), T(1.18, .30)], [2.9, 2.4, 2.0], .9); d.line([T(1.04, -.10), T(1.58, .50)], 3.6); d.line([T(1.58, .50), T(1.79, .70)], 1.9); d.poly([T(1.36, -.17), T(1.36, -.36), T(.98, -.34), T(.98, -.15)], 0); },
  matchlock: function (d, E, T) { d.limb([T(1.33, -.02), T(1.08, .06), T(1.16, .26)], [2.9, 2.4, 2.0], .9); d.line([T(1.08, -.20), T(1.32, .70)], 3.4); d.line([T(1.08, -.20), T(.94, -.34)], 4.4); },
  bow: function (d, E, T) { d.limb([T(1.34, .0), T(1.30, .26), T(1.28, .46)], [2.9, 2.4, 1.9], .9); d.line([T(1.84, .40), T(1.66, .56), T(1.28, .62), T(.88, .56), T(.70, .40)], 2.5); d.line([T(1.84, .40), T(1.28, .22), T(.70, .40)], 1.2); d.poly([T(1.48, -.20), T(1.50, -.38), T(.92, -.24), T(.94, -.10)], 0); },
  aquila: function (d, E, T) { grip(1.16, .28)(d, E, T); d.line([T(.30, .26), T(1.84, .31)], 3.0); d.poly([T(1.90, .31), T(2.06, .60), T(1.95, .57), T(1.83, .40), T(1.77, .31), T(1.83, .22), T(1.95, .05), T(2.06, .02)], 0); d.line([T(1.66, .17), T(1.66, .46)], 2.8); }
};
function pole(d, E, r) { var t = r.staff.tip, h = r.staff.hand; d.limb([E(1, side(r.shoulder, h[0] > 0 ? 1 : -1)), E(9 + (h[0] > 0 ? 0 : 2), r.staff.elbow), E(13, h)], [2.9, 2.5, 2.0], .9); d.line([E(13, t), E(13, [h[0], 1.80, h[2]])], 2.6); }

/* ═ 네발짐승 ═ */
function legs(d, E, r, s, gap, k) { [0, 1].forEach(function (h) { var P = h ? r.hind : r.front, b = h ? (s > 0 ? 11 : 15) : (s > 0 ? 5 : 8), n = P.length, L = P.map(function (p, i) { return E(b + Math.min(i, n - 2), side(p, s)); }), R = (h ? [5.6, 3.6, 2.1, 1.7] : [4.6, 2.5, 1.7]).map(function (x) { return x * k; }), t = h ? r.toeH : r.toeF; L.push(E(b + n - 1, side(t, s))); R.push(1.9 * k); d.limb(L, R, gap); }); }
/* 말: 등과 배의 곡선, 목, 머리, 갈기, 꼬리 */
function horse(d, M, r, u, cx, k) { var E = eye(M, u, cx), B = function (y, z) { return E(0, [0, y, z]); }, K = function (y, z) { return E(1, [0, y, z]); }, H = function (y, z) { return E(2, [0, y, z]); }; k = k || u / 31;
  legs(d, E, r, 1, 0, k); legs(d, E, r, -1, 1.1, k);
  d.poly([B(1.46, -.86), B(1.55, -.62), B(1.49, -.30), B(1.48, .10), B(1.56, .42), B(1.36, .74), B(1.00, .66), B(.86, .40), B(.84, 0), B(.92, -.34), B(.96, -.66), B(1.16, -.92)], 1);
  d.poly([K(1.55, .30), K(1.86, .78), K(1.98, 1.06), K(1.84, 1.22), K(1.58, .98), K(1.30, .78), K(1.06, .66), K(1.20, .36)], 1);
  d.poly([H(2.02, 1.04), H(1.98, 1.18), H(1.76, 1.38), H(1.52, 1.58), H(1.43, 1.54), H(1.50, 1.38), H(1.68, 1.16), H(1.82, 1.02)], 1); d.line([H(1.94, 1.08), H(2.08, 1.10)], 2.2 * k);
  d.limb([E(3, [0, 1.38, -.86]), E(3, [0, 1.36, -1.06]), E(4, [0, 1.08, -1.28]), E(4, [0, .74, -1.38])], [2.0 * k, 2.9 * k, 2.7 * k, .9 * k]); return E; }
function rider(d, M, r, E, o, k) { var Q = function (y, z) { return E(19, [0, y, z]); }; /* 다리는 말 옆구리에 */ d.limb([E(0, [-.30, 1.42, -.06]), E(0, [-.33, 1.16, .16]), E(0, [-.33, .86, .02]), E(0, [-.33, .80, .16])], [3.4 * k, 2.8 * k, 1.9 * k, 1.6 * k], 1);
  d.poly([Q(1.44, .14), Q(1.72, .17), Q(2.04, .19), Q(2.13, .02), Q(2.04, -.21), Q(1.74, -.19), Q(1.44, -.24)], 1, 0); if (o.cape) { var c1 = function (y, z) { return E(20, [0, y, z]); }, c2 = function (y, z) { return E(21, [0, y, z]); }; d.poly([Q(2.08, -.06), c1(1.98, -.42), c2(1.84, -.86), c2(1.60, -.80), c1(1.66, -.40), Q(1.76, -.12)], 1); }
  var h = Q(2.28, .06); d.limb([Q(2.08, 0), h], [2.0 * k, 3.7 * k]); HATS[o.hat || 'helm'](d, function (y, z) { return Q(2.285 + (y - 1.63) * 1.25, z * 1.25 + .05); });
  if (o.bow) { d.limb([Q(2.0, 0), Q(1.96, .26), Q(1.96, .46)], [2.2 * k, 1.8 * k, 1.5 * k], .8); d.line([Q(2.46, .40), Q(2.30, .56), Q(1.94, .60), Q(1.58, .54), Q(1.44, .40)], 2.2); d.line([Q(2.46, .40), Q(1.96, .24), Q(1.44, .40)], 1.1); }
  else { d.limb([Q(2.0, -.02), Q(1.76, .10), Q(1.80, .34)], [2.2 * k, 1.8 * k, 1.5 * k], .8); d.line([Q(1.56, -.98), Q(2.10, 1.62)], 2.3); d.poly([Q(2.07, 1.56), Q(2.17, 1.90), Q(2.13, 1.52)], 0); } }
var BEAST = { donkey: [1.06, .56, .225, .44, .36, .040], camel: [1.72, .70, .300, .52, .74, .052] };
function donkey(d, M, G, q) { var u = 46, E = eye(M, u, 43), h = q[0], L = q[1], b = q[2], cy = h - b * .98, r = G.rig, k = 1.0, B = function (y, z) { return E(0, [0, y, z]); }, K = function (y, z) { return E(1, [0, y, z]); }, H = function (y, z) { return E(2, [0, y, z]); };
  legs(d, E, r, 1, 0, k); legs(d, E, r, -1, 1.1, k); d.poly([B(h - .01, -L * 1.0), B(h + .02, -L * .5), B(h - .03, 0), B(h + .02, L * .6), B(cy, L * 1.02), B(cy - b * .9, L * .6), B(cy - b * 1.02, 0), B(cy - b * .8, -L * .6), B(cy, -L * 1.08)], 1);
  d.poly([K(h + .02, L * .5), K(h + .36, L * .78 + .22), K(h + .46, L * .78 + .36), K(h + .24, L * .78 + .42), K(cy - .02, L * 1.0), K(cy - .1, L * .7)], 1); d.poly([H(h + .56, L * .78 + .30), H(h + .46, L * .78 + .50), H(h + .20, L * .78 + .72), H(h + .10, L * .78 + .66), H(h + .22, L * .78 + .44), H(h + .36, L * .78 + .26)], 1);
  d.limb([H(h + .50, L * .78 + .32), H(h + .76, L * .78 + .22)], [1.9, 1.2]); d.limb([E(3, [0, h - .08, -L * 1.04]), E(4, [0, h * .44, -L * 1.16])], [1.3, 1.8]);
  d.poly([B(h + .24, -.24), B(h + .26, .16), B(h + .06, .26), B(cy - .12, .22), B(cy - .14, -.30), B(h + .06, -.32)], 1, 1.1); d.cut([B(h + .02, -.30), B(h + .02, .24)], 1.8); d.cut([B(h + .24, -.04), B(cy - .12, -.04)], 1.5); }
function camel(d, M, G, q, two) { var u = 33, E = eye(M, u, 40), h = q[0], L = q[1], b = q[2], cy = h - b * .98, r = G.rig, k = .96, B = function (y, z) { return E(0, [0, y, z]); }, K = function (y, z) { return E(1, [0, y, z]); }, H = function (y, z) { return E(2, [0, y, z]); };
  legs(d, E, r, 1, 0, k); legs(d, E, r, -1, 1.1, k); d.poly(two ? [B(h - .10, -L * 1.1), B(h + .06, -L * .78), B(h + .36, -L * .46), B(h + .06, -L * .08), B(h + .04, L * .10), B(h + .38, L * .40), B(h + .04, L * .80), B(cy, L * 1.12), B(cy - b * .9, L * .66), B(cy - b * .98, 0), B(cy - b * .74, -L * .7), B(cy, -L * 1.12)] : [B(h - .10, -L * 1.1), B(h + .04, -L * .66), B(h + .42, -.06), B(h + .02, L * .62), B(cy, L * 1.12), B(cy - b * .9, L * .66), B(cy - b * .98, 0), B(cy - b * .74, -L * .7), B(cy, -L * 1.12)], 1);
  d.limb([B(cy + .02, L * .80), K(cy - .10, L * .86 + .34), K(cy + .24, L * .86 + .60), K(h + .30, L * .86 + .66), H(h + .48, L * .80 + .70)], [6.2, 4.6, 3.5, 2.9, 2.7]); d.poly([H(h + .62, L * .80 + .62), H(h + .60, L * .80 + .84), H(h + .46, L * .80 + 1.14), H(h + .36, L * .80 + 1.10), H(h + .40, L * .80 + .80), H(h + .44, L * .80 + .62)], 1);
  d.limb([E(3, [0, h - .12, -L * 1.04]), E(4, [0, h * .48, -L * 1.16])], [1.2, 1.6]); d.poly(two ? [B(h + .30, -L * .10), B(h + .30, L * .12), B(cy - .10, L * .30), B(cy - .12, -L * .28)] : [B(h + .56, -.26), B(h + .58, .12), B(h + .10, .34), B(cy - .14, .30), B(cy - .16, -.40), B(h + .10, -.44)], 1, 1.1); d.cut([B(cy + .16, -.28), B(cy + .16, .26)], 1.8); }
/* 코끼리: 기둥 같은 다리, 머리와 귀, 늘어진 코, 모는 사람 */
var ELE = { front: [[.34, 1.55, .82], [.34, .86, .84], [.34, .20, .84]], hind: [[.34, 1.50, -.88], [.34, .98, -.80], [.34, .56, -.92], [.34, .20, -.90]], toeF: [.34, 0, .96], heelF: [.34, 0, .72], toeH: [.34, 0, -.78], heelH: [.34, 0, -1.02], body: [0, 1.6, 0], neck: [0, 1.9, .95], head: [0, 2.1, 1.25], tail: [0, 2.0, -1.22], tail2: [0, 1.4, -1.34] };
function elephant(d, M, G) { var u = 27.5, E = eye(M, u, 45), r = G.rig, B = function (y, z) { return E(0, [0, y, z]); }, H = function (y, z) { return E(2, [0, y, z]); }; function L(s, gap) { [0, 1].forEach(function (h) { var P = h ? r.hind : r.front, b = h ? (s > 0 ? 11 : 15) : (s > 0 ? 5 : 8), n = P.length; d.limb(P.map(function (p, i) { return E(b + Math.min(i, n - 2), side(p, s)); }).concat([E(b + n - 1, side([.34, .09, h ? -.90 : .84], s))]), h ? [7.4, 5.8, 4.8, 4.6, 4.9] : [6.6, 5.0, 4.5, 4.8], gap); }); }
  L(1, 0); L(-1, 1.2); d.poly([B(2.20, -1.20), B(2.46, -.70), B(2.50, 0), B(2.42, .70), B(2.20, 1.10), B(1.40, 1.16), B(1.16, .60), B(1.08, 0), B(1.16, -.66), B(1.50, -1.22)], 1);
  d.poly([H(2.52, .98), H(2.70, 1.24), H(2.50, 1.58), H(2.10, 1.66), H(1.78, 1.50), H(1.72, 1.20), H(1.96, .94)], 1); d.limb([H(2.14, 1.58), H(1.56, 1.76), H(.96, 1.74), H(.58, 1.84), H(.52, 2.00)], [5.2, 3.9, 2.9, 2.2, 1.5]); d.line([H(1.82, 1.54), H(1.66, 1.82), H(1.74, 2.06)], 2.6);
  d.poly([H(2.40, .92), H(2.36, 1.26), H(1.90, 1.30), H(1.56, 1.06), H(1.84, .82)], 1, 1.3); d.line([E(3, [0, 2.05, -1.20]), E(4, [0, 1.20, -1.40])], 2.4);
  d.limb([B(2.48, .62), B(2.92, .58)], [3.6, 3.2]); d.disc(B(3.14, .62), 3.4); d.line([B(2.86, .66), B(3.06, 1.16)], 1.9); d.limb([B(2.52, .70), B(2.26, .86)], [2.2, 1.6], .8); }
/* 두 바퀴 전차: 말 하나로 한 쌍을 나타낸다. 바퀴는 한 걸음에 살 하나 간격의 정수배만큼 돈다 */
function chariot(d, M, G, ph) { var u = 21.5, E = horse(d, M, G.rig, u, 62, .74), Y = function (y, z) { return [62 + u * z, 92 - u * y]; }, j = .012 * Math.sin(ph * TAU * 2), R = .62, c = Y(R, -2.05), i;
  d.line([Y(.86 + j, -1.9), E(0, [0, 1.16, .30])], 2.4); d.poly([Y(1.52 + j, -2.62), Y(1.50 + j, -2.50), Y(.98 + j, -2.42), Y(.96 + j, -1.72), Y(1.54 + j, -1.62), Y(1.54 + j, -1.48), Y(.76 + j, -1.50), Y(.76 + j, -2.58)], 0);
  [[-2.32, 1.0], [-1.86, .96]].forEach(function (q, n) { var y = .92 + j, z = q[0], k = q[1]; d.poly([Y(y, z - .17), Y(y + .46 * k, z - .18), Y(y + .84 * k, z - .15), Y(y + .84 * k, z + .13), Y(y + .46 * k, z + .17), Y(y, z + .18)], 1, n ? .9 : 0); d.disc(Y(y + 1.06 * k, z + .02), 3.1, n ? .8 : 0); if (n) { d.line([Y(y + .66, z + .05), Y(y + .56, z + .44), E(2, [0, 1.56, 1.46])], 1.3); } else { d.line([Y(y + 1.30, z + .46), Y(y + .98, z + .62), Y(y + .50, z + .50)], 1.9); d.line([Y(y + .76, z), Y(y + .84, z + .58)], 2.2); } });
  d.disc(c, R * u + 1.2, 1); d.cut([[c[0], c[1]], [c[0] + .01, c[1]]], (R * u - 2.0) * 2); d.disc(c, 2.2); var tn = Math.round(G.stride / R / (TAU / 8)) * (TAU / 8); for (i = 0; i < 4; i++) { var a = ph * tn + i * TAU / 8, x = Math.cos(a) * R * u, y = Math.sin(a) * R * u; d.line([[c[0] - x, c[1] - y], [c[0] + x, c[1] + y]], 1.7); } }

/* ═ 차림 ═ 아이콘마다 [느린 걸음, 빠른 걸음]. u 그림에서 1 m 의 크기, zoom 옛 그림과 같은 크기로 맞추는 배수 */
var HOLD = { arms: 'hold' }, STAFF = { staff: { hand: [-.225, 1.20, .31], elbow: [-.275, 1.13, .10], tip: [-.215, 0, .345] } };
function foot(o) { return { u: U1, f: 1.3, g: [['humanMarch', { stride: 1.44, lift: .085 }], ['humanRun', HOLD]], draw: function (d, M, G) { man(d, M, G, o); } }; }
function horseman(o) { return { u: 31, f: 1.16, g: [['horseTrot', {}], ['horseGallop', { stride: 3.6 }]], draw: function (d, M, G) { var E = horse(d, M, G.rig, 31, 45); rider(d, M, G.rig, E, o, 1); } }; }
var KIT = {
  hoplite: foot({ hat: 'helm', arm: ARM.spear(1.96, 'round') }), legion: foot({ hat: 'crest', arm: ARM.spear(1.90, 'tall') }), spear: foot({ hat: 'plume', arm: ARM.spear(2.02, 'tall') }), pike: foot({ hat: 'morion', arm: ARM.spear(2.06) }), rifle: foot({ hat: 'brodie', arm: ARM.rifle }), ashigaru: foot({ hat: 'cone', arm: ARM.matchlock }), archer: foot({ hat: 'helm', arm: ARM.bow }), aquila: foot({ hat: 'lion', arm: ARM.aquila }),
  traveller: { u: U1, f: 1.3, g: [['humanWalk', { stride: 1.30, arms: 'staff', arm: .16, ahead: .20, staffDuty: .62 }, STAFF]], draw: function (d, M, G) { man(d, M, G, { robe: 1, hat: 'cloth', arm: function (d, E) { pole(d, E, G.rig); } }); } },
  cavalry: horseman({ hat: 'helm', cape: 1 }), lancer: horseman({ hat: 'helm' }), horsebow: horseman({ hat: 'helm', bow: 1 }),
  chariot: { u: 21.5, zoom: 1.18, f: 1.16, g: [['horseTrot', {}], ['horseGallop', { stride: 3.6 }]], draw: function (d, M, G, ph) { chariot(d, M, G, ph); } },
  donkey: { u: 46, f: 1.1, g: [['horseWalk', { stride: 1.04, lift: [.09, .07] }, MO.rigs.beast(BEAST.donkey)], ['horseTrot', { stride: 1.84, lift: [.15, .11], sink: .02 }, MO.rigs.beast(BEAST.donkey)]], draw: function (d, M, G) { donkey(d, M, G, BEAST.donkey); } },
  camel: { u: 33, g: [['camelWalk', { stride: 1.9 }, MO.rigs.beast(BEAST.camel, 1)], ['camelWalk', { stride: 3.2, duty: .421875, lift: [.22, .17] }, MO.rigs.beast(BEAST.camel, 1)]], draw: function (d, M, G) { camel(d, M, G, BEAST.camel); } },
  bactrian: { u: 33, g: [['camelWalk', { stride: 1.9 }, MO.rigs.beast(BEAST.camel, 1)], ['camelWalk', { stride: 3.2, duty: .421875, lift: [.22, .17] }, MO.rigs.beast(BEAST.camel, 1)]], draw: function (d, M, G) { camel(d, M, G, BEAST.camel, 1); } },
  elephant: { u: 27.5, g: [['horseWalk', { stride: 2.6, duty: .609375, lift: [.16, .12], bounce: .02, sway: .03, push: [.20, .24], curl: [.20, .12] }, ELE]], draw: function (d, M, G) { elephant(d, M, G); } }
};

/* ═ 띠 만들기 ═ 한 줄 = 걸음 하나. R 채우기 · G 윤곽 */
function strip(names) {
  var rows = [], at = {}; names.forEach(function (n) { if (at[n]) return; var K = KIT[n], L = K.g.map(function (g) { rows.push([K, MO.make(g[0], g[1], g[2])]); return rows.length - 1; }); at[n] = L; });
  function sheet(o) { var c = document.createElement('canvas'); c.width = S * C; c.height = S * rows.length; var g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.fillStyle = g.strokeStyle = '#fff'; rows.forEach(function (r, j) { for (var i = 0; i < C; i++) { var G = r[1], ph = i < N ? i / N : .5 * G.duty - G.off[0] + .25; g.save(); g.beginPath(); g.rect(i * S, j * S, S, S); g.clip(); g.setTransform(S / 100 * .9, 0, 0, S / 100 * .9, i * S + S * .05, j * S + S * .05); r[0].draw(new Pen(g, o, r[0].f), i < N ? G.pose(ph) : still(G), G, ph); g.restore(); } }); return c; }
  var a = sheet(0), b = sheet(1), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = a.width; c.height = a.height;
  [[a, '#f00'], [b, '#0f0']].forEach(function (q) { var x = q[0].getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = q[1]; x.fillRect(0, 0, c.width, c.height); });
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; g.drawImage(a, 0, 0); g.drawImage(b, 0, 0); return { canvas: c, rows: rows, at: at };
}
/* 선 자세: 보폭을 거의 없앤 같은 사람 */
function still(G) { var H = MO.make(G.name, Object.assign({}, G, { stride: G.stride * .12, lift: G.kind === 'horse' ? [0, 0] : 0, lean: (G.lean || 0) * .2, sink: .008, bob: 0, bounce: 0, pitch: 0, arm: .05, duty: .75, off: G.off }), G.rig); return H.pose(.37); }

/* ═ 셰이더에 끼우기 ═ */
function sub(s, a, b) { if (s.indexOf(a) < 0) throw new Error('film-walk: ' + a.slice(0, 40)); return s.replace(a, function () { return b; }); }
/* 항적은 배의 고물에서 시작한다. 배 그림은 옆모습이라 화면에서 0.22 라디안까지만 기우는데, 항적은 실제 항로를 따라가서 위아래로 가는 배에서는 선체와 어긋나 굴뚝 연기처럼 섰다.
   배 가까이는 선체 쪽으로 돌려 잇고, 뒤로 갈수록 실제로 지나온 길에 맞춘다(막 방향을 튼 배의 물길처럼 휜다) */
function wakeFix(SH) {
  var k = SH.wake, a = 'vec2 sc=vec2(960,540),d=(B.xy/B.w-A.xy/A.w)*sc;';
  if (!k || k[0].split(a).length !== 2) return;
  k[0] = k[0].replace('void main(){', 'vec2 wr(vec2 v,float n){return vec2(v.x*cos(n)-v.y*sin(n),v.x*sin(n)+v.y*cos(n));}\nvoid main(){')
    .replace(a, 'vec2 sc=vec2(960,540);vec3 T0,P0=at(k.x,s,T0);P0=normalize(P0+cross(P0,T0)*k.y);vec4 O=proj(P0*1.0002);vec2 o0=O.xy/O.w,hd=vec2(dot(T0,uR),dot(T0,uU));' +
      'float fc=hd.x<0.?-1.:1.,ha=clamp(atan(hd.y,abs(hd.x)+1e-4),-.22,.22);vec2 hh=vec2(fc*cos(ha),sin(ha));float de=atan(hd.x*hh.y-hd.y*hh.x,dot(hd,hh));' +
      'A.xy=(wr((A.xy/A.w-o0)*sc,de*(1.-smoothstep(.25,1.15,j)))/sc+o0)*A.w;B.xy=(wr((B.xy/B.w-o0)*sc,de*(1.-smoothstep(.25,1.15,j+.04)))/sc+o0)*B.w;vec2 d=(B.xy/B.w-A.xy/A.w)*sc;');
}
function patch(SH) {
  wakeFix(SH);
  var v = SH.unit[0], f = SH.unit[1], tex = f.indexOf('vec4 m=texture(uX') >= 0;
  v = sub(v, 'out vec4 vC;', 'out vec4 vC;flat out float vY;out vec2 vG;uniform vec4 uGA[20],uGB[20];uniform float uGR;');
  v = sub(v, 'void main(){', 'void main(){vec4 gA=uGA[int(k.w+.5)],gB=uGB[int(k.w+.5)];float gk=step(0.,gA.x);');
  v = sub(v, 'p*=z;', 'p*=z*mix(1.,gB.w,gk);');
  v = sub(v, 'go*(1.-sf)*', 'go*(1.-sf)*(1.-gk)*');
  v = sub(v, ';vC=vec4(', ';{float gL=texelFetch(uPath,ivec2(0,int(k.x)),0).w,gz=k.z*max(gB.z*gB.w,.1),gv=abs(m.w-m.z)*gL/max(m.y-m.x,.01)/gz,gf=step(gB.x,gv),gs=mix(gA.z,gA.w,gf),gt=abs(s-m.z)*gL/gz/gs*min(1.,gB.y*gs/max(gv,1e-4));vG=vec2(((go>.5&&gv>.02?floor(fract(gt+c.w*7.31)*' + N + '.):' + N + '.)+clamp(ux,.008,.992))/' + C + '.,(mix(gA.x,gA.y,gf)+clamp(1.-u.y,.006,.994))/uGR);vY=gk;}vC=vec4(');
  f = sub(f, 'in vec4 vC;', 'in vec4 vC;flat in float vY;in vec2 vG;uniform sampler2D uY;');
  if (tex) { f = sub(f, 'rg;', 'rg;vec2 yg=vG*vec2(1.,.5);m=mix(m,texture(uY,yg,-.7),vY);g=mix(g,texture(uY,yg+vec2(0,.5),-.7).rg,vY);'); f = sub(f, 'float b=smoothstep(1.,.965,vU.y*2.);', 'float b=max(vY,smoothstep(1.,.965,vU.y*2.));'); }
  else { f = sub(f, 'float a=texture(uX,vU,-.35).a,s=texture(uX,vU+vec2(0,.5),-.35).a;', 'vec2 yg=texture(uY,vG,-.35).rg;float a=mix(texture(uX,vU,-.35).a,yg.r,vY),s=mix(texture(uX,vU+vec2(0,.5),-.35).a,yg.g,vY);'); }
  SH.unit = [v, f]; SH.unit.walk = 1;
}
/* 구운 그림 띠를 부른다. 못 읽거나 8초를 넘기면 null — 그때는 걷지 않는 예전 그림 그대로 보인다 */
function load(url) { return new Promise(function (ok) { var i = new Image(), t = setTimeout(function () { ok(null); }, 8000); i.onload = function () { clearTimeout(t); ok(i); }; i.onerror = function () { clearTimeout(t); ok(null); }; i.src = url; }); }
/* map: { 아이콘 이름: 차림 } 또는 (그림 띠를 쓸 때) { 아이콘 이름: [느린 줄, 빠른 줄, 느린 보폭, 빠른 보폭, 키우는 배수] }. 보폭은 그림 한 칸의 높이를 1 로 잰다.
   img: { image, rows 줄 수, size 셰이더가 그림을 키우는 배수 } */
function make(gl, ICON, map, img) {
  var A = new Float32Array(80).fill(-1), B = new Float32Array(80), t = gl.createTexture(), R = 1, sheet = null, up = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
  function put(i, a, b, sa, sb, zoom) { A.set([a, b, sa, sb], i * 4); /* 느린 걸음으로 발놀림이 1초 두 바퀴를 넘기면 빠른 걸음으로 */ B.set([a === b ? 1e9 : sa * 2.0, CAP, img && img.size || 1, zoom || 1], i * 4); }
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (img && !img.image) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
  else if (img) { R = img.rows; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img.image); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, up); Object.keys(map).forEach(function (k) { put.apply(null, [ICON[k]].concat(map[k])); }); }
  else { sheet = strip(Object.keys(map).map(function (k) { return map[k]; })); R = sheet.rows.length; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, sheet.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, up);
    Object.keys(map).forEach(function (k) { var L = sheet.at[map[k]], u = KIT[map[k]].u * .009, a = L[0], b = L[L.length - 1]; put(ICON[k], a, b, sheet.rows[a][1].stride * u, sheet.rows[b][1].stride * u, KIT[map[k]].zoom); }); }
  gl.generateMipmap(gl.TEXTURE_2D); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
  var L = null, P = null; return { texture: t, table: A, sheet: sheet, bind: function (p) { if (P !== p) { P = p; L = ['uY', 'uGA', 'uGB', 'uGR'].map(function (n) { return gl.getUniformLocation(p, n); }); } gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(L[0], 2); gl.uniform4fv(L[1], A); gl.uniform4fv(L[2], B); gl.uniform1f(L[3], R); gl.activeTexture(gl.TEXTURE0); } };
}
w.USN_WALK = { version: '1.0', patch: patch, make: make, load: load, strip: strip, kits: Object.keys(KIT), frames: N };
})(window);
