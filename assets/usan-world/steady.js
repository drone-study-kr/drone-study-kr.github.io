/* 우산노트 · USAN_STEADY v1.0 (2027-01-01) — 전편이 함께 쓰는 병기(배·전차·비행기·포·차량·기병) 이동 안정화
   · 같은 시각이면 언제나 같은 자리다. 앞 장의 값을 쌓지 않으므로 되감거나 프레임이 빠져도 튀지 않는다
   · 길: 간격이 고르지 않거나 꺾인 길을 부드럽게 펴고 같은 간격으로 다시 깐다. 배는 바다, 병사와 전차는 땅을 벗어나지 않는 만큼만 편다
   · 방향: 길을 따라 미리 펼쳐(±π 를 넘겨 이어) 두고, 종류마다 정한 회전 속도를 넘지 않을 때까지 고르게 한다
   · 좌우 보기: 세로로 달릴 때 왼쪽·오른쪽을 오가며 뒤집히지 않게, 확실히 돌아선 곳에서 한 번만 돌아선다
   · 서로 밀치거나 해안에서 튕기지 않는다. 저마다 정해진 차선을 지킨다
   · 흔들림: 배는 0.25Hz 아래의 느린 너울만, 전차·차량·포는 흔들지 않는다 */
(function (root) {
'use strict';
var TAU = Math.PI * 2, RAD = Math.PI / 180;
/* turn 1초에 도는 각도 상한(도) · heave 위아래(몸집의 몫) · roll 좌우로 기우는 각(도) · hz 너울의 빠르기 · bank 도는 쪽으로 기우는 각(도) */
var KIND = {
  ship:  { turn: 26, heave: .016, roll: .9, hz: .22, at: 'sea' }, boat: { turn: 40, heave: .020, roll: 1.4, hz: .25, at: 'sea' },
  tank:  { turn: 60, heave: 0, roll: 0, hz: 0, at: 'land' }, gun: { turn: 30, heave: 0, roll: 0, hz: 0, at: 'land' }, vehicle: { turn: 70, heave: 0, roll: 0, hz: 0, at: 'land' },
  horse: { turn: 120, heave: 0, roll: 0, hz: 0, at: 'land' }, foot: { turn: 140, heave: 0, roll: 0, hz: 0, at: 'land' },
  plane: { turn: 55, heave: 0, roll: 0, hz: 0, bank: 32, at: 'air' }, still: { turn: 999, heave: 0, roll: 0, hz: 0, at: '' }
};
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
/* ═ 각도 ═ */
function near(a, ref) { return a - Math.round((a - ref) / TAU) * TAU; }          /* ref 에서 가장 가까운 같은 각 */
function unwrap(A) { for (var i = 1; i < A.length; i++) A[i] = near(A[i], A[i - 1]); return A; }
function mix(a, b, k) { return a + (near(b, a) - a) * k; }                       /* 짧은 쪽으로 돈다 */
/* 한 장에 돌 수 있는 만큼만. 상태를 쓰는 화면(지도)의 마지막 안전망 */
function turn(a, to, kind, dt) { var d = near(to, a) - a, m = (KIND[kind] || KIND.still).turn * RAD * Math.min(dt, .05); return a + cl(d, -m, m); }
/* ═ 빠르기 ═ 앞뒤 14%에서만 서서히 붙고 줄며 가운데는 한결같다. 시작과 끝의 속도가 0 이다 */
var RAMP = .14;
function ease(x) { var r = RAMP, v = 1 / (1 - r); x = cl(x, 0, 1); return x < r ? v * x * x / (2 * r) : x > 1 - r ? 1 - v * (1 - x) * (1 - x) / (2 * r) : v * (x - r / 2); }
/* ═ 너울 ═ */
function sway(kind, t, seed) { var K = KIND[kind] || KIND.still; return { heave: K.heave * Math.sin(t * K.hz * TAU + seed * 6.283), roll: K.roll * RAD * Math.sin(t * K.hz * .82 * TAU + seed * 9.1) }; }
/* ═ 고르게 하기 ═ 양 끝은 그 자리에 둔다. P 는 좌표 묶음(몇 차원이든), h 는 좌우로 섞는 칸 */
function soft(P, h, pass) { var n = P.length, D = P[0].length, i, j, k, q; for (pass = pass || 2; pass--;) { var S = [new Array(D).fill(0)]; for (i = 0; i < n; i++) { q = S[i].slice(); for (k = 0; k < D; k++) q[k] += P[i][k]; S.push(q); } var o = []; for (i = 0; i < n; i++) { j = Math.min(h, i, n - 1 - i); q = []; for (k = 0; k < D; k++) q.push((S[i + j + 1][k] - S[i - j][k]) / (2 * j + 1)); o.push(q); } P = o; } return P; }
function softFree(A, h, pass) { var n = A.length, i; for (pass = pass || 2; pass--;) { var S = [0]; for (i = 0; i < n; i++) S.push(S[i] + A[i]); A = A.map(function (_, i) { var a = Math.max(0, i - h), b = Math.min(n, i + h + 1); return (S[b] - S[a]) / (b - a); }); } return A; }
function lens(P) { var c = [0], i, k; for (i = 1; i < P.length; i++) { var s = 0; for (k = 0; k < P[i].length; k++) s += (P[i][k] - P[i - 1][k]) * (P[i][k] - P[i - 1][k]); c.push(c[i - 1] + Math.sqrt(s)); } return c; }
/* 같은 간격으로 다시 깐다 */
function even(P, n) { var c = lens(P), T = c[c.length - 1] || 1e-9, o = [], k = 1, i; for (i = 0; i < n; i++) { var x = T * i / (n - 1); while (k < c.length - 1 && c[k] < x) k++; var f = cl((x - c[k - 1]) / ((c[k] - c[k - 1]) || 1), 0, 1); o.push(P[k - 1].map(function (v, j) { return v + (P[k][j] - v) * f; })); } o.len = T; return o; }
function sample(A, x) { x = cl(x, 0, A.length - 1); var i = Math.min(Math.floor(x), A.length - 2); return A[i] + (A[i + 1] - A[i]) * (x - i); }

/* 갔다가 되돌아오는 뾰족한 가지를 잘라 낸다: 길로는 먼데 곧장은 가까운 두 점을 바로 잇는다 */
function prune(P, body) { for (var n = 0; n < 8; n++) { var c = lens(P), best = 0, I = 0, J = 0, i, j, k; for (i = 0; i < P.length - 3; i++) for (j = i + 3; j < P.length && c[j] - c[i] < body * 7; j += 2) { var s = 0; for (k = 0; k < P[i].length; k++) s += (P[j][k] - P[i][k]) * (P[j][k] - P[i][k]); var g = (c[j] - c[i]) - Math.sqrt(s) / .42; if (g > best) { best = g; I = i; J = j; } } if (best < body * .12) break; P = P.slice(0, I + 1).concat(P.slice(J)); } return P; }
/* ═ 3D 영상 지도 ═ 길 한 줄 = 구 위의 점 PN 개. 셰이더는 uPath 그림의 xyz(자리)와 w(방향·좌우)를 읽는다 */
function unit3(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function bearing(a, b, p) { /* p 에서 본 동쪽 0 · 북쪽 +90° */ var e = unit3([p[2], 0, -p[0]]), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = [p[1] * e[2] - p[2] * e[1], p[2] * e[0] - p[0] * e[2], p[0] * e[1] - p[1] * e[0]]; return Math.atan2(d[0] * n[0] + d[1] * n[1] + d[2] * n[2], d[0] * e[0] + d[1] * e[1] + d[2] * e[2]); }
function heads(R, w) { var n = R.length, A = [], i; for (i = 0; i < n; i++) A.push(bearing(R[Math.max(0, i - w)], R[Math.min(n - 1, i + w)], R[i])); return unwrap(A); }
function worst(A, w, a, b) { var m = 0; for (var i = a; i + w <= b; i++) m = Math.max(m, Math.abs(A[i + w] - A[i])); return m; }
/* list: 병기 목록({row,t0,t1,s0,s1,size,icon,face}) · E: {rows, pn, kind(아이콘)→이름, clear(길, 종류, 몸집, a, b)→여유} */
function lanes(list, E) {
  var G = {}, M = E.pn - 1; list.forEach(function (o) { (G[o.row] = G[o.row] || []).push(o); });
  Object.keys(G).forEach(function (k) {
    var L = G[k], R = E.rows[k], first = !R.steady, sz = 0, a = 1, b = 0, kind = 'still', rate = 0;
    L.forEach(function (o) { var q = E.kind(o.icon); if (KIND[q].turn < KIND[kind].turn) kind = q; sz = Math.max(sz, o.size); });
    if (kind === 'still') return;
    if (first) {
      L.forEach(function (o) { a = Math.min(a, o.s0, o.s1); b = Math.max(b, o.s0, o.s1); }); a = cl(a, 0, 1); b = cl(b, 0, 1);
      var c0 = lens(R), T = c0[M] || 1e-9, body = Math.max(2, Math.round(sz / T * M)), E0 = even(prune(R, sz), E.pn), best = null, tries = [0, 2, 4, 7, 11, 16, 24, 34, 46], lim = (KIND[kind].at === 'sea' ? 30 : KIND[kind].at === 'air' ? 26 : 44) * RAD, i0, i1;
      i0 = Math.max(0, Math.floor(sample(c0, a * M) / T * M) - 2); i1 = Math.min(M, Math.ceil(sample(c0, b * M) / T * M) + 2);
      var c1 = E.clear ? E.clear(E0, kind, sz, i0, i1) : 1; if (E0.len < T * .995 && E.clear) { var cr = E.clear(even(R, E.pn), kind, sz, i0, i1); if (c1 < Math.min(cr, 0) - 1e-6) { E0 = even(R, E.pn); c1 = cr; } }
      if (T > sz * .25) tries.some(function (h) { var Q = h ? even(soft(E0, h, 2).map(unit3), E.pn) : E0, H = heads(Q, 2), w = worst(H, Math.min(body, M >> 1), i0, i1), c = h && E.clear ? E.clear(Q, kind, sz, i0, i1) : c1, ok = c >= Math.min(c1, 0) - 1e-6 && (c >= .12 || c >= c1 - 1e-6); if (ok && (!best || w < best.w - .05)) best = { Q: Q, w: w }; return ok && w < lim; });
      /* 통째로는 못 펴는 좁은 바다: 해안에 걸리는 곳만 원래 길로 두고 나머지를 편다 */
      if ((!best || best.w > lim * 1.6) && E.gap && T > sz * .25) [24, 14, 8, 4].some(function (h) { var S0 = soft(E0, h, 2).map(unit3), g0 = E.gap(E0, kind, sz, i0, i1), W = E0.map(function () { return 0; }), t, Q; for (t = 0; t < 6; t++) { Q = S0.map(function (q, i) { var k = Math.min(1, W[i]); return unit3(q.map(function (v, j) { return v + (E0[i][j] - v) * k; })); }); var g = E.gap(Q, kind, sz, i0, i1), bad = 0; g.forEach(function (v, n) { if (v < Math.min(.12, g0[n] - 1e-6)) { bad++; W[i0 + n] = 1.6; } }); if (!bad) break; W = softFree(W, 3, 2).map(function (v) { return Math.min(1.6, v * 1.5); }); } if (t === 6) return false; Q = even(Q, E.pn); var w = worst(heads(Q, 2), Math.min(body, M >> 1), i0, i1); if (!best || w < best.w - .05) best = { Q: Q, w: w }; return w < lim * 1.3; });
      var Q = best ? best.Q : E0, c2 = Q.map(unit3); c2.len = Q.len; c2.steady = 1; c2.c0 = c0; c2.T0 = T;
      E.rows[k] = c2; R = c2;
    }
    /* 길의 칸이 달라졌으므로 시작과 끝을 같은 땅으로 옮긴다. 길 밖(음수, 1 초과)은 그만큼 그대로 밖에 둔다 */
    function map(s) { return s < 0 || s > 1 ? s : sample(R.c0, s * M) / R.T0; }
    L.forEach(function (o) { if (o.steady) return; o.steady = 1; o.s0 = map(o.s0); o.s1 = map(o.s1); if (o.fade && o.fade < 1) o.fade = map(o.fade); rate = Math.max(rate, Math.abs(cl(o.s1, 0, 1) - cl(o.s0, 0, 1)) * M / Math.max(.2, o.t1 - o.t0) / (1 - RAMP)); });
    if (!first && R.rate >= rate) return; R.rate = rate;
    /* 방향: 몸집만 한 창으로 재고, 회전 속도가 넘으면 창을 넓힌다 */
    var bd = cl(Math.round(sz / (R.len || 1e-9) * M * .5), 2, 60), A = heads(R, Math.max(2, bd >> 1)), h = bd, lm = KIND[kind].turn * RAD, B = A, n; for (n = 0; n < 9; n++) { B = softFree(A, h, 2); if (worst(B, 1, 0, M) * rate <= lm) break; h = Math.round(h * 1.5) + 1; }
    /* 좌우: 되돌아선 쪽이 충분히 길 때만 돌아선다 */
    var F = [], s = 0, i; for (i = 0; i <= M; i++) { var cs = Math.cos(B[i]); if (!s || cs * s < -.30) s = cs < 0 ? -1 : 1; F.push(s); } var need = Math.max(6, bd * 2.4), j, run;
    for (n = 0; n < 6; n++) { var bad = null; for (i = 0; i <= M; i = j) { j = i; run = 0; while (j <= M && F[j] === F[i]) { run += Math.abs(Math.cos(B[j])); j++; } if (run < need && !(i === 0 && j > M) && (!bad || run < bad[2])) bad = [i, j, run]; } if (!bad) break; for (i = bad[0]; i < bad[1]; i++) F[i] *= -1; }
    F = softFree(F, Math.max(2, Math.round(rate * .25)), 1); R.B = B; R.F = F;
  });
}
/* ═ 최소 간격 ═ 밀어내지 않는다. 떠나기 전에 정해 둔 시작·도착 자리만 고친다
   ① 같은 길의 대열은 앞뒤와 옆 간격을 몸집에 맞춘다 ② 다른 길의 병기와 도착 자리가 겹치면 뒤쪽이 제 차선에서 덜 나아간다 ③ 그래도 비좁으면 대열을 함께 줄인다(0.74배까지)
   E: {rows, pn, kind, wide(아이콘)→그림의 가로 폭, tall(아이콘)→세로 폭}(몸집의 몫) */
function space(list, E) {
  var M = E.pn - 1, G = {}, Z = {}, all = []; function pt(R, s, lat) { var x = cl(s, 0, 1) * M, i = Math.min(Math.floor(x), M - 1), h = x - i, a = R[i], b = R[i + 1], p = unit3([a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h, a[2] + (b[2] - a[2]) * h]), e = unit3([p[2], 0, -p[0]]), n = [p[1] * e[2] - p[2] * e[1], p[2] * e[0] - p[0] * e[2], p[0] * e[1] - p[1] * e[0]], q = R.B ? sample(R.B, x) : 0, c = Math.cos(q), g = Math.sin(q); return [p[0] + (e[0] * g - n[0] * c) * lat, p[1] + (e[1] * g - n[1] * c) * lat, p[2] + (e[2] * g - n[2] * c) * lat, e, n]; }
  list.forEach(function (o) { if (E.kind(o.icon) !== 'tank' || o.spaced || Math.abs(o.s1 - o.s0) < .004) return; o.spaced = 1; /* 이미 대형을 짠 부대는 대형째로 다룬다 */ if (o.form) { (Z[o.form] = Z[o.form] || []).push(o); return; } (G[o.row + '/' + o.t1.toFixed(1)] = G[o.row + '/' + o.t1.toFixed(1)] || []).push(o); });
  Object.keys(G).forEach(function (k) { var L = G[k], R = E.rows[L[0].row], sz = L[0].size, W = E.wide(L[0].icon) * sz, S = L.map(function (o) { return o.s1; }).sort(function (a, b) { return b - a; }).filter(function (v, i, a) { return !i || a[i - 1] - v > 1e-4; }), n = S.length, gap = n > 1 ? (S[0] - S[n - 1]) / (n - 1) * R.len : W, lo = Math.min.apply(0, L.map(function (o) { return o.s0; })), room = (S[0] - Math.max(0, lo)) * R.len, need = W * 1.02, z = 1;
    if (n > 1 && need * (n - .4) > room) z = cl(room / (need * (n - .4)), .74, 1); need *= z; var f = n > 1 ? Math.max(1, need / gap) : 1, top = S[0], t0 = Math.max.apply(0, L.map(function (o) { return o.s0; }));
    L.forEach(function (o) { o.size *= z; o.s1 = Math.max(.01, top - (top - o.s1) * f); o.s0 = Math.min(o.s1 - .008, t0 - (t0 - o.s0) * f); o.lat *= Math.max(1, E.tall(o.icon) * 1.04 / .66) * z; all.push(o); }); });
  var put = [];
  /* 대형: 다른 대형과 겹치면 한 대씩 흩지 않고 통째로 제 길에서 덜 나아간다 */
  function near(o, p, q) { var d = [p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]], x = d[0] * q.p[3][0] + d[1] * q.p[3][1] + d[2] * q.p[3][2], y = d[0] * q.p[4][0] + d[1] * q.p[4][1] + d[2] * q.p[4][2], z = (o.size + q.o.size) / 2; return !(o.w[0] > q.o.w[3] || q.o.w[0] > o.w[3]) && Math.abs(x) < E.wide(o.icon) * z && Math.abs(y) < E.tall(o.icon) * z * .95; }
  Object.keys(Z).forEach(function (k) { var L = Z[k], n, P, low = Math.min.apply(0, L.map(function (o) { return o.s1 - o.s0; })); for (n = 0; n < 30; n++) { P = L.map(function (o) { return pt(E.rows[o.row], o.s1 - n * .02, o.lat); }); if (!P.some(function (p, i) { return put.some(function (q) { return near(L[i], p, q); }); }) || (n + 1) * .02 > low - .02) break; } L.forEach(function (o, i) { o.s1 -= n * .02; put.push({ o: o, p: P[i] }); }); });
  all.sort(function (a, b) { return b.s1 - a.s1; });
  all.forEach(function (o) { var R = E.rows[o.row], n, p, hit; for (n = 0; n < 26; n++) { p = pt(R, o.s1, o.lat); hit = put.some(function (q) { if (q.o.row === o.row && Math.abs(q.o.s1 - o.s1) * R.len > o.size * .6 || o.w[0] > q.o.w[3] || q.o.w[0] > o.w[3]) return false; var d = [p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]], x = d[0] * q.p[3][0] + d[1] * q.p[3][1] + d[2] * q.p[3][2], y = d[0] * q.p[4][0] + d[1] * q.p[4][1] + d[2] * q.p[4][2], z = (o.size + q.o.size) / 2; return q.o.row !== o.row && Math.abs(x) < E.wide(o.icon) * z * .90 && Math.abs(y) < E.tall(o.icon) * z * .82; }); if (!hit || o.s1 - .03 <= Math.max(.02, o.s0 + .03)) break; o.s1 -= .03; } put.push({ o: o, p: p }); });
}
/* 그림 한 칸의 네 번째 값: 첫 칸은 길이(예전 그대로), 나머지는 좌우 0~100 × 64 + (방향 + 32). 다루지 않은 길은 -1 */
function code(R, i) { return i === 0 ? R.len : !R.B ? -1 : Math.round((cl(R.F[i], -1, 1) + 1) * 50) * 64 + cl(R.B[i], -31, 31) + 32; }
var HD = 'vec2 stHd(float r,float s){float m=float(textureSize(uPath,0).x-1),x=clamp(s,0.,1.)*m,i=clamp(floor(x),1.,m-1.),a=texelFetch(uPath,ivec2(int(i),int(r)),0).w,b=texelFetch(uPath,ivec2(int(i)+1,int(r)),0).w;if(a<0.)return vec2(-99.);vec2 f=floor(vec2(a,b)/64.),h=vec2(a,b)-f*64.-32.;return mix(vec2(h.x,f.x/50.-1.),vec2(h.y,f.y/50.-1.),clamp(x-i,0.,1.));}\n';
function glsl(x) { return x.toFixed(4); }
var EZ = 'float ez(float x){x=clamp(x,0.,1.);float r=' + glsl(RAMP) + ',v=1./(1.-r);return x<r?v*x*x/(2.*r):x>1.-r?1.-v*(1.-x)*(1.-x)/(2.*r):v*(x-r*.5);}';
/* 9편이 같은 꼴로 쓰는 셰이더에 끼운다. SH 는 {이름:[정점, 조각]}. USN_WALK.patch 다음에 부른다 */
function patch(SH) {
  var K0 = KIND.ship;
  Object.keys(SH).forEach(function (k) { var v = SH[k][0]; if (v.indexOf('vec3 at(float r,float s,out vec3 T)') < 0) return;
    v = v.replace('float ez(float x){return mix(x,x*x*(3.-2.*x),.5);}', EZ).replace('vec3 at(float r,float s,out vec3 T)', HD + 'vec3 at(float r,float s,out vec3 T)')
      .replace('T=normalize(d+e*1e-6);return P;}', 'vec2 q=stHd(r,s);T=q.x<-90.?normalize(d+e*1e-6):normalize(e*cos(q.x)+cross(P,e)*sin(q.x));return P;}'); SH[k] = [v, SH[k][1]].concat(SH[k].slice(2)); });
  var v = SH.unit[0], n = 0; function re(a, b) { var w = v.replace(a, b); if (w === v) throw new Error('steady: ' + String(a).slice(0, 50)); v = w; }
  re('float face=f.w==0.?(d.x<0.?-1.:1.):f.w;', 'vec2 hq=stHd(k.x,s);float fw=f.w!=0.?f.w:hq.x<-90.?(d.x<0.?-1.:1.):hq.y,face=fw<0.?-1.:1.;');
  re(/go\*\(1\.-sf\)\*[^;]*?abs\(sin\(uT\*8\.\+c\.w\*6\.283\)\)\+sf\*\.03\*sin\(uT\*2\.3\+c\.w\*6\.283\)/, 'sf*' + glsl(K0.heave) + '*sin(uT*' + glsl(K0.hz * TAU) + '+c.w*6.283)');
  /* 돌아설 때는 종이가 돌아가듯 폭이 좁아졌다 넓어진다 */
  re('p=vec2(p.x*cos(an)-p.y*sin(an)', 'an+=sf*' + glsl(K0.roll * RAD) + '*sin(uT*' + glsl(K0.hz * .82 * TAU) + '+c.w*9.1);p.x*=max(abs(fw),.10);p=vec2(p.x*cos(an)-p.y*sin(an)');
  re('*face*sf', '*clamp(fw,-1.,1.)*sf');
  v = v.replace('{an=atan(d.y,d.x);face=1.;}', '{an=atan(d.y,d.x);face=1.;float bk=clamp((stHd(k.x,s+.03).x-stHd(k.x,s-.03).x)*1.4,-' + glsl(KIND.plane.bank * RAD) + ',' + glsl(KIND.plane.bank * RAD) + ');p.y*=cos(bk);}');
  SH.unit = [v, SH.unit[1]];
}

/* ═ 지도 ═ 길 P([경도, 위도] 목록) 옆으로 side(도)만큼 떨어진 차선. F 는 USAN_SEA.field 의 격자, r 은 해안에서 지킬 거리(도)
   차선 전체를 한 번에 정해 두므로 병기가 매 장 자리를 다시 찾지 않는다. z 는 좁은 곳에서 줄이는 비율 */
function lane(F, P, side, r, at) {
  var n = P.length, k = Math.max(.2, F.k), B = [], i, t; for (i = 0; i < n; i++) { var a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)]; B.push(Math.atan2(b[1] - a[1], (b[0] - a[0]) * k)); } unwrap(B); B = softFree(B, 3, 2);
  var Q = P.map(function (p, i) { return [p[0] + Math.sin(B[i]) * side / k, p[1] - Math.cos(B[i]) * side]; }), sea = at === 'sea';
  function need(q) { return sea ? F.d(q[0], q[1]) : -F.d(q[0], q[1]); }
  function fix(q, rr) { if (need(q) >= rr) return q; if (sea) return F.to(q[0], q[1], rr); var w = F.land(q[0], q[1], rr, r * 6); return w ? [w[0], w[1]] : q; }
  for (t = 0; t < 7; t++) { var off = Q.map(function (q) { var w = fix(q, r * (t < 4 ? 1 : .8)); return [w[0] - q[0], w[1] - q[1]]; }), big = 0; off.forEach(function (o) { big = Math.max(big, Math.hypot(o[0] * k, o[1])); }); if (big < r * .04) break; off = softEnds(off, [8, 6, 5, 4, 3, 2, 1][t]); Q = Q.map(function (q, i) { return [q[0] + off[i][0], q[1] + off[i][1]]; }); if (t < 5) Q = softEnds(Q, [3, 3, 2, 2, 1][t]); }
  var Z = Q.map(function (q) { return sea ? cl(need(q) / (r * .92), .5, 1) : 1; }), Y = Z.map(function (_, i) { return Math.min.apply(0, Z.slice(Math.max(0, i - 3), i + 4)); });
  return { Q: Q, Z: softFree(Y, 3, 1), D: Q.map(need) };
}
function softEnds(P, h) { /* 양 끝도 이웃과 섞는다 */ var X = softFree(P.map(function (p) { return p[0]; }), h, 1), Y = softFree(P.map(function (p) { return p[1]; }), h, 1); return X.map(function (x, i) { return [x, Y[i]]; }); }
/* 값 하나를 목표로 천천히: 빠르기 상한 v(1초), 느려지며 닿는다 */
function glide(a, to, v, dt) { dt = Math.min(dt, .05); var d = (to - a) * (1 - Math.exp(-dt * 3)); return a + cl(d, -v * dt, v * dt); }

/* ═ 땅에 세우기(3D 무대) ═ h(x, z) 땅 높이 · L 앞뒤로 닿는 길이 · W 좌우 너비 · yaw 는 -z 를 앞으로 본 각도.
   바퀴·궤도·발이 닿는 아홉 자리의 높이에 평면을 맞춘다. 시간을 쓰지 않으므로 되감아도 같고, 길이만큼 고르게 만들어져 잔 요철에 떨리지 않는다.
   돌려주는 값: y 바닥 높이(모형의 바닥을 여기에 맞춘다) · pitch 코가 들린 각도 · roll 오른쪽이 들린 각도. max 를 넘는 기울기는 자른다 */
function ground(h, x, z, yaw, L, W, max) { var fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, i, j, s = 0, p = 0, r = 0, v; for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { v = h(x + fx * i * L / 2 + rx * j * W / 2, z + fz * i * L / 2 + rz * j * W / 2); s += v; p += v * i; r += v * j; } var m = max == null ? .5 : max; return { y: s / 9, pitch: cl(Math.atan(p / 3 / L), -m, m), roll: cl(Math.atan(r / 3 / W), -m, m) }; }
/* 모형의 가장 낮은 점(Box3)을 바닥에 0 으로: 한 번만 재어 둔다. T 는 three */
function foot(T, o) { if (o.userData.foot == null) { var q = o.quaternion.clone(), b; o.quaternion.identity(); o.updateMatrixWorld(true); b = new T.Box3().setFromObject(o); o.userData.foot = o.position.y - b.min.y; o.quaternion.copy(q); } return o.userData.foot; }
function stand(T, o, h, x, z, yaw, L, W) { var g = ground(h, x, z, yaw, L, W), u = foot(T, o), e = new T.Euler(g.pitch, yaw, g.roll, 'YXZ'), n; o.quaternion.setFromEuler(e); n = new T.Vector3(0, u, 0).applyQuaternion(o.quaternion); o.position.set(x + n.x, g.y + n.y, z + n.z); return g; }

/* ═ 비켜 앉기(지도) ═ 해안을 피하려고 길에서 비켜난 양 (x, y)를 부드럽게 따라간다. 자리를 매 장 새로 찾으면 순간 이동이 되기 때문이다.
   B 저장소 · id 부대 · t 지금(초) · px 화면 1px 의 크기(x, y 와 같은 단위). 가까우면 1초에 v px 까지 미끄러지고, 36px 보다 멀면 옅어졌다가 새 자리에서 다시 나타난다.
   오래(.4초) 안 불렸거나 되감으면 바로 그 자리에서 시작한다. 돌려주는 값 { x, y, a 짙기 }
   4배속에서는 길이 그만큼 빨리 흐르므로 따라가는 걸음도 두 배로 잰다(USAN_RATE 는 지도 엔진이 적는다). 2배속까지는 그대로다 */
function seat(B, id, t, x, y, px, v) {
  var q = B[id], dt, d, k; if (!q || t < q.t || t - q.t > .4) return B[id] = { x: x, y: y, a: 1, t: t };
  dt = Math.min(t - q.t, .05) * Math.max(1, (root.USAN_RATE || 1) / 2); q.t = t; d = Math.hypot(x - q.x, y - q.y) / (px || 1e-9); if (q.out || d > 36) { q.out = 1; q.a -= dt / .20; if (q.a <= 0) { q.vx = q.vy = 0; q.x = x; q.y = y; q.a = 0; q.out = 0; } return q; }
  /* 바라는 빠르기로 천천히 붙는다(급출발 · 급정지 없음) */ var m = v || 70, w = d > 1e-4 ? Math.min(4 * d, m) / d : 0, e = Math.min(1, dt * 7); q.vx = (q.vx || 0) + ((x - q.x) * w - (q.vx || 0)) * e; q.vy = (q.vy || 0) + ((y - q.y) * w - (q.vy || 0)) * e; q.x += q.vx * dt; q.y += q.vy * dt; q.a = Math.min(1, q.a + dt / .25); return q;
}
/* 길의 방향을 미리 고르게: H[i] 는 표본 i 에서의 방향(라디안, 이어진 값) */
function smoothHead(H, h) { return softFree(unwrap(H.slice()), h || 3, 2); }

root.USAN_STEADY = { version: '1.4', seat: seat, smoothHead: smoothHead, ground: ground, stand: stand, KIND: KIND, near: near, unwrap: unwrap, mix: mix, turn: turn, ease: ease, sway: sway, soft: soft, softFree: softFree, even: even, sample: sample, lane: lane, glide: glide, film: { lanes: lanes, space: space, code: code, patch: patch } };
if (typeof module !== 'undefined' && module.exports) module.exports = root.USAN_STEADY;
})(typeof window !== 'undefined' ? window : this);
