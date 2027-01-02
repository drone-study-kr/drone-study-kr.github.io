/* 우산노트 · USAN_TROOPS v1.0 (2027-01-02) — 지도가 함께 쓰는 병사 대열: 끼지 않고, 떨지 않고, 바다에 서지 않는다 (규격 M07)
   · 자리와 각도는 진행률과 시각만으로 셈한다. 지난 장면을 기억하지 않으므로 되감거나 프레임이 빠져도 같은 그림이다
   · 대열: 병사끼리의 간격은 언제나 몸집보다 넓다(SPACE). 흐트러진 느낌은 병사마다 정해진 작은 어긋남으로만 낸다
   · 맞붙기: 두 군대는 한 전선에서 마주 선다(contact). 서로의 대열 속으로 들어가지 않는다
   · 싸움의 움직임: 이웃한 병사가 함께 밀고 밀리는 0.25Hz 아래의 느린 물결 하나(push). 병사마다 다른 박자로 흔들지 않는다
   · 해안: 병사를 한 명씩 뭍으로 옮기지 않는다. 부대의 길을 미리 안쪽으로 펴고(road), 좁으면 대열을 줄이고, 그래도 물에 걸리는 자리는 옅어진다(shore)
   좌표는 평면(가로 x, 세로 y, 위가 +)이고 길이 단위는 부르는 쪽이 정한다. 지도는 '위도 1도'를 쓴다 */
(function (root) {
'use strict';
var TAU = Math.PI * 2;
/* 몸집(wide 좌우 · deep 앞뒤)과 간격(side · back). 모두 병사 키 기준 비율. reach: 전선에서 상대 맨 앞줄까지 두는 거리의 내 몫 */
var SPACE = { foot: { wide: .47, deep: .30, side: .60, back: .66, reach: .34 }, horse: { wide: .32, deep: 1.0, side: .62, back: 1.16, reach: .74 } };
var HZ = .17, AMP = .075, SWAY = .035;
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function ss(a, b, x) { x = cl((x - a) / ((b - a) || 1e-9), 0, 1); return x * x * (3 - 2 * x); }
function mix(a, b, k) { return a + (b - a) * k; }
function hash(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
/* 두 방향 사이를 짧은 쪽으로 돈다. 정반대로 돌아설 때도 중간에 길이가 0 이 되어 홱 뒤집히지 않는다 */
function turn(a, b, k) { var A = Math.atan2(a[1], a[0]), d = Math.atan2(b[1], b[0]) - A; d -= Math.round(d / TAU) * TAU; A += d * cl(k, 0, 1); return [Math.cos(A), Math.sin(A)]; }
/* 방향을 이어진 각도로: near 는 ref 에서 가장 가까운 같은 각, heads 는 길을 따라 놓인 방향들을 ±π 에서 끊기지 않게 펴고 고르게 한다.
   각도로 섞으면(mix) 정반대를 지날 때 도는 쪽이 뒤집히지 않는다 */
function near(a, ref) { return a - Math.round((a - ref) / TAU) * TAU; }
function heads(D, h) { var A = D.map(function (d) { return Math.atan2(d[1], d[0]); }); for (var i = 1; i < A.length; i++) A[i] = near(A[i], A[i - 1]); return soft(A, h); }
function unit(v, d) { var l = Math.hypot(v[0], v[1]); return l > 1e-9 ? [v[0] / l, v[1] / l] : (d || [1, 0]); }

/* ═ 대열 ═ i 번째 병사의 자리 {x 좌우(가운데 0), z 앞줄에서 뒤로, r 줄, c 칸 -1~1}. 길이 단위는 병사 키 */
function shape(n, kind, o) { o = o || {}; var S = SPACE[kind], files = o.files || (o.depth ? Math.ceil(n / o.depth) : Math.ceil(Math.sqrt(n * (kind === 'horse' ? 2.4 : 2.6)))); files = Math.max(1, Math.min(n, files)); var rows = Math.ceil(n / files); return { n: n, kind: kind, files: files, rows: rows, half: (files - 1) / 2 * S.side + S.wide / 2, deep: (rows - 1) * S.back + S.deep }; }
function slot(F, i, seed) { var S = SPACE[F.kind], r = Math.floor(i / F.files), inRow = Math.min(F.files, F.n - r * F.files), c = i % F.files - (inRow - 1) / 2; return { x: c * S.side + (hash(i, seed || 0) - .5) * 2 * SWAY, z: r * S.back + (hash(i, (seed || 0) + 9) - .5) * 2 * SWAY, r: r, c: F.files > 1 ? c / ((F.files - 1) / 2) : 0 }; }
/* ═ 밀고 밀리기 ═ x 는 전선을 따라간 자리(병사 키), 돌려주는 값은 전선을 가로지르는 이동. 마주 선 두 군대가 같은 x 에서 같은 값을 쓰므로 사이가 좁아지지 않는다 */
function push(t, x) { return AMP * Math.sin(TAU * HZ * t + x * .30); }
/* 싸우는 맨 앞 두 줄의 몸 기울기(라디안) */
function lean(t, r, c) { return r > 1 ? 0 : (.10 + .06 * Math.sin(TAU * HZ * t + c * 2.2)) * (r ? .5 : 1); }

/* ═ 짝짓기 ═ 같은 때(clash)에 맞붙는 서로 다른 편. 길이 아니라 대열이 마주 선다. 셋 이상이 얽힌 싸움에서는 첫 두 편만 전선을 잡고 나머지는 stop 이 세운다
   list: [{clash, side, s, until, col(종대면 true)}] → list[i].foe = j */
function pairs(list) { list.forEach(function (a, i) { a.foe = -1; }); list.forEach(function (a, i) { if (a.foe >= 0 || a.clash == null) return; for (var j = i + 1; j < list.length; j++) { var b = list[j]; if (b.foe < 0 && b.clash === a.clash && b.side !== a.side && !a.col && !b.col) { a.foe = j; b.foe = i; a.first = true; return; } } }); return list; }
/* ═ 전선 ═ A, B 는 각 군대가 걸어온 자리(from)와 길의 끝(to). 돌려주는 값 {m 가운데, n A 에서 B 쪽} */
function front(A, B) { var m = [(A.to[0] + B.to[0]) / 2, (A.to[1] + B.to[1]) / 2]; return { m: m, n: unit([B.from[0] - A.from[0], B.from[1] - A.from[1]], unit([B.to[0] - A.to[0], B.to[1] - A.to[1]])) }; }
/* 전선에서 각 군대의 맨 앞줄 가운데. gap 은 두 맨 앞줄 사이(reach 를 더한 값 × 키) */
function gap(kindA, kindB) { return SPACE[kindA].reach + SPACE[kindB].reach; }

/* ═ 네모 ═ 대열이 차지하는 자리. 맨 앞줄 가운데 p, 앞쪽 d, 반너비 h, 깊이 z */
function box(p, d, h, z) { var s = [d[1], -d[0]], q = [p[0] - d[0] * z / 2, p[1] - d[1] * z / 2]; return { c: q, a: [d, s], e: [z / 2, h] }; }
function cross(A, B, m) { var i, ax, D = [B.c[0] - A.c[0], B.c[1] - A.c[1]], list = A.a.concat(B.a); for (i = 0; i < 4; i++) { ax = list[i]; var r = 0; [A, B].forEach(function (Q) { r += Q.e[0] * Math.abs(Q.a[0][0] * ax[0] + Q.a[0][1] * ax[1]) + Q.e[1] * Math.abs(Q.a[1][0] * ax[0] + Q.a[1][1] * ax[1]); }); if (Math.abs(D[0] * ax[0] + D[1] * ax[1]) > r + (m || 0)) return false; } return true; }
/* ═ 멈출 자리 ═ 길을 따라 나아가다 다른 대열에 닿기 바로 앞까지의 비율 0~1. at(k) 는 그 자리의 네모, others 는 이미 자리를 잡은 네모들 */
function stop(at, others, m) { function hit(k) { var b = at(k); return others.some(function (o) { return cross(b, o, m); }); } if (!others.length || !hit(1)) return 1; var k = 1, lo, hi, j; while (k > 0 && hit(k)) k -= .02; if (k <= 0) return 1; lo = k; hi = k + .02; for (j = 0; j < 12; j++) { k = (lo + hi) / 2; hit(k) ? hi = k : lo = k; } return lo; }

/* ═ 옆과 뒤 ═ 이미 자리를 잡은 적(E, box 로 만든 네모)에게 다가서는 자리 넷: 앞, 오른쪽, 왼쪽, 뒤. from 은 내가 오는 쪽(적에서 나를 보는 방향)
   가까운 쪽부터 늘어놓고, 먼저 온 부대가 있으면 그 옆으로 나란히 비켜 본다. ok(네모, 번호) 가 참인 첫 자리를 고른다. 돌려주는 값 {i, p 맨 앞줄 가운데, d 바라보는 쪽} */
function side(E, i, g) { var v = [E.a[0], E.a[1], [-E.a[1][0], -E.a[1][1]], [-E.a[0][0], -E.a[0][1]]][i], e = i === 0 || i === 3 ? E.e[0] : E.e[1]; return { i: i, p: [E.c[0] + v[0] * (e + g), E.c[1] + v[1] * (e + g)], d: [-v[0], -v[1]] }; }
function flank(E, from, g, h, z, ok) { var L = [0, 1, 2, 3].map(function (i) { var s = side(E, i, g); s.w = -(s.d[0] * from[0] + s.d[1] * from[1]); return s; }).sort(function (a, b) { return b.w - a.w; }), n, m; for (m = 0; m < 3; m++) for (n = 0; n < 4; n++) { var q = L[n], o = m ? (m === 1 ? 1 : -1) * (2 * h + .1 * h) : 0, c = { i: q.i * 3 + m, p: [q.p[0] + q.d[1] * o, q.p[1] - q.d[0] * o], d: q.d }; if (ok(box(c.p, c.d, h, z), c.i)) return c; } return null; }

/* ═ 지나가기 ═ 다른 대열을 가로질러 돌아가는 부대는 겹치는 동안 옅어졌다가 빠져나온 뒤에 다시 또렷해진다. 길을 N 칸으로 나눈 짙기 표 */
function veil(at, others, N) { var A = [], i; for (i = 0; i < N; i++) { var b = at(i / (N - 1)); A.push(others.some(function (o) { return cross(b, o, 0); }) ? 0 : 1); } A[N - 1] = 1; if (A.indexOf(0) < 0) return null; A = A.map(function (v, i) { return Math.min(v, A[Math.max(0, i - 1)], A[Math.min(N - 1, i + 1)]); }); A = softEnds(A, 1).map(function (v) { return [v]; }); return A; }

/* ═ 해안 ═ F.d(경도, 위도): 해안까지의 거리(도, 바다 + · 땅 -) */
function soft(A, h) { var n = A.length, p; for (p = 0; p < 2; p++) A = A.map(function (_, i) { var s = 0, c = 0, j, w = Math.min(h, i, n - 1 - i); for (j = i - w; j <= i + w; j++) { s += A[j]; c++; } return s / c; }); return A; }
/* 해안에서 r 만큼 안쪽인 가장 가까운 땅 [경도, 위도, 옮긴 거리]. max 안에 없으면 null. pv 는 바로 앞 표본이 옮겨 간 양(이쪽저쪽 해안을 오가지 않게 한다) */
function inland(F, q, r, max, k, pv) { if (F.d(q[0], q[1]) <= -r) return [q[0], q[1], 0]; var best = null, v = 1e9, R, n; for (R = r * .25; R <= max; R *= 1.14) for (n = 0; n < 32; n++) { var x = q[0] + Math.cos(n * TAU / 32) * R / k, y = q[1] + Math.sin(n * TAU / 32) * R, d = F.d(x, y), c = R + Math.max(0, d + r) * 2.2 + (pv ? Math.hypot((x - q[0] - pv[0]) * k, y - q[1] - pv[1]) * .9 : 0); if (d < 0 && c < v) { v = c; best = [x, y, R]; } } return best; }
/* q 에서 s 쪽으로 땅이 이어지는 거리(max 까지) */
function reach(F, q, s, k, max) { var st = max / 40, a = F.d(q[0], q[1]), i; if (a > 0) return 0; for (i = 1; i <= 40; i++) { var b = F.d(q[0] + s[0] * st * i / k, q[1] + s[1] * st * i); if (b > 0) return st * (i - 1 + a / (a - b)); a = b; } return max; }
/* 길 하나를 펴기: 뭍으로 옮기고, 고르게 하고, 같은 간격으로 다시 깐다. 그래서 옮긴 구간에서도 빠르기와 대열의 간격이 달라지지 않는다
   P [[경도, 위도]] 고른 간격의 표본, d0 길이가 없는 길의 앞쪽, o {r, max, wide, sea 바다를 건너는 길로 볼 거리 [부터, 까지]}. 돌려주는 값 {T: 표본마다 [경도, 위도, 방향각, 옮긴 거리, 왼쪽 땅, 오른쪽 땅], len 길이(위도 기준 도)} */
function road(F, P, d0, o) {
  var n = P.length, i, k = Math.max(.2, Math.cos(P[n >> 1][1] * Math.PI / 180)), far = P.map(function () { return 0; }), Q = P.map(function (p) { return p.slice(0, 2); }), h = Math.max(1, Math.round(n / 7)), pass;
  if (F) for (pass = 0; pass < 2; pass++) { var M = [], lost = false; for (i = 0; i < n; i++) { var q = inland(F, Q[i], o.r * (pass ? .6 : 1), o.max, k, M[i - 1]); if (q) M.push([q[0] - Q[i][0], q[1] - Q[i][1], q[2]]); else M.push(i ? [M[i - 1][0], M[i - 1][1], o.max * 4] : [0, 0, o.max * 4]); }
    /* 넓은 바다를 건너는 구간(배로 가는 길)에서는 먼 해안으로 끌려가지 않고 제 길에 둔다. 거기서는 부르는 쪽이 far 로 옅게 한다 */ if (o.sea) M.forEach(function (m) { var w = 1 - ss(o.sea[0], o.sea[1], m[2]); m[0] *= w; m[1] *= w; });
    var X = softEnds(M.map(function (m) { return m[0]; }), h), Y = softEnds(M.map(function (m) { return m[1]; }), h); Q = Q.map(function (p, i) { return [p[0] + X[i], p[1] + Y[i]]; }); far = far.map(function (v, i) { return Math.max(v, pass ? 0 : M[i][2]); }); }
  var L = [0]; for (i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot((Q[i][0] - Q[i - 1][0]) * k, Q[i][1] - Q[i - 1][1])); var len = L[n - 1], E = [], j = 1, fz = soft(far, 2); for (i = 0; i < n; i++) { var x = len * i / (n - 1); while (j < n - 1 && L[j] < x) j++; var t = cl((x - L[j - 1]) / ((L[j] - L[j - 1]) || 1), 0, 1); E.push([mix(Q[j - 1][0], Q[j][0], t), mix(Q[j - 1][1], Q[j][1], t), 0, mix(fz[j - 1], fz[j], t)]); }
  if (F) [0, 1].forEach(function (j) { soft(E.map(function (e) { return e[j]; }), 4).forEach(function (v, i) { E[i][j] = v; }); });
  var D = E.map(function (p, i) { var a = E[Math.max(0, i - 1)], b = E[Math.min(n - 1, i + 1)]; return len > 1e-5 ? unit([(b[0] - a[0]) * k, b[1] - a[1]], d0) : d0; }), A = heads(D, h);
  var l = [], r = []; for (i = 0; i < n; i++) { E[i][2] = A[i]; var s = [Math.sin(A[i]), -Math.cos(A[i])]; l.push(F ? reach(F, E[i], [-s[0], -s[1]], k, o.wide) : 99); r.push(F ? reach(F, E[i], s, k, o.wide) : 99); } l = softEnds(l, h); r = softEnds(r, h); E.forEach(function (e, i) { e.push(l[i], r[i]); });
  return { T: E, len: Math.max(1e-6, len) };
}
function softEnds(A, h) { var p; for (p = 0; p < 2; p++) A = A.map(function (_, i) { var s = 0, c = 0, j; for (j = Math.max(0, i - h); j <= Math.min(A.length - 1, i + h); j++) { s += A[j]; c++; } return s / c; }); return A; }
/* 표를 부드럽게 읽는다(빠르기까지 이어지는 3차 곡선). 양 끝은 표의 값 그대로다 */
function at(T, k) { var n = T.length, x = cl(k, 0, 1) * (n - 1), i = Math.min(Math.floor(x), n - 2), f = x - i; if (n < 2) return T[0]; var w = [(1 - f) * (1 - f) * (1 - f) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6, f * f * f / 6]; return T[0].map(function (_, j) { function g(m) { return m < 0 ? 2 * T[0][j] - T[1][j] : m >= n ? 2 * T[n - 1][j] - T[n - 2][j] : T[m][j]; } return w[0] * g(i - 1) + w[1] * g(i) + w[2] * g(i + 1) + w[3] * g(i + 2); }); }
/* 좁은 땅에 대열 맞추기: 왼쪽 l, 오른쪽 r 만큼 땅이 있을 때 옆으로 비킬 양과 줄일 비율(.66 까지) */
function fit(l, r, half) { var z = cl((l + r) / (2 * half), .66, 1), h = half * z; return { x: l + r >= 2 * h ? cl(0, h - l, r - h) : (r - l) / 2, z: z }; }
/* 물가의 병사: 뭍이면 1, 물에 닿기 전에 0. w 는 옅어지는 폭 */
function shore(d, w) { return 1 - ss(-w, -w * .12, d); }

/* ═ 길 위의 정확한 거리 ═ 행렬이 표본에 맞춰 덜컥거리지 않게 한다. pos(i) 는 길 표본 i(0~n-1, 소수 가능)의 [화면 x, 화면 y, 그 밖의 값…], hx 는 선두의 표본 자리, far 는 잴 길이(px), sm 은 길의 꺾인 마디를 고르게 할 폭(px)
   돌려주는 on(d) 는 선두에서 d px 뒤의 같은 값들. 지나온 길이 모자라면 null, on.len 은 잰 길이 */
function trail(pos, hx, far, step, sm) { var P = [], ac = 0, pv = null, n = Math.ceil(hx / step), x = hx, i; for (;;) { var q = pos(x); if (pv) ac += Math.hypot(q[0] - pv[0], q[1] - pv[1]); P.push([ac, q]); pv = q; if (x <= 0 || ac > far) break; n--; x = Math.max(0, n * step); }
  function raw(d) { d = cl(d, 0, ac); i = 1; while (i < P.length - 1 && P[i][0] < d) i++; var A = P[i - 1], B = P[i], g = cl((d - A[0]) / ((B[0] - A[0]) || 1), 0, 1); return A[1].map(function (v, j) { return v + (B[1][j] - v) * g; }); }
  on.len = ac; return on; function on(d) { if (P.length < 2 || d > ac) return null; if (!sm) return raw(d); var R = raw(d).map(function (v) { return v * 3; }); [-2, -1, 1, 2].forEach(function (k) { var w = 3 - Math.abs(k); raw(d + k * sm / 2).forEach(function (v, j) { R[j] += v * w; }); }); return R.map(function (v) { return v / 9; }); } }
/* 떠날 때와 멈출 때 뚝 끊기지 않게: 진행률 p 에서 길의 진행 f(p) 를 조금 늦게, 고르게 따라간다(w %). 화살표보다 앞서지 않는다 */
function lag(f, p, w) { var s = 0, i; w = w || 2.4; for (i = 0; i < 9; i++) s += f(p - w * i / 8); return s / 9; }
/* 표본 배열 T 를 소수 자리로 읽는다: f(T[i]) 는 숫자 배열 */
function between(T, x, f) { x = cl(x, 0, T.length - 1); var i = Math.min(Math.floor(x), T.length - 2), g = x - i; if (T.length < 2) return f(T[0]); var A = f(T[i]), B = f(T[i + 1]); return A.map(function (v, j) { return Math.abs(B[j] - v) > 180 && j > 2 ? v : v + (B[j] - v) * g; }); }

/* ═ 자리 정해 주기 ═ 마지막에 설 자리 P([[x, y]]) 가운데 물에 걸리거나(bad) 서로 겹치는 것만 가장 가까운 빈 땅으로 옮긴다. 싸움마다 한 번만 부르고 그 값을 계속 쓴다
   gx, gy 는 두 자리 사이의 최소 간격, max 는 가장 멀리 옮길 거리. 돌려주는 값은 자리마다 [옮길 x, 옮길 y], 빈 땅이 없으면 null */
function settle(P, bad, gx, gy, max) { var put = [], out = P.map(function () { return null; }), free = function (x, y) { return put.every(function (q) { return Math.abs(q[0] - x) >= gx || Math.abs(q[1] - y) >= gy; }); };
  P.forEach(function (p, i) { if (!bad(p[0], p[1]) && free(p[0], p[1])) { out[i] = [0, 0]; put.push(p); } });
  P.forEach(function (p, i) { if (out[i]) return; for (var R = gy * .5; R <= max; R += gy * .5) for (var n = 0; n < 24; n++) { var x = p[0] + Math.cos(n * TAU / 24) * R, y = p[1] + Math.sin(n * TAU / 24) * R; if (!bad(x, y) && free(x, y)) { out[i] = [x - p[0], y - p[1]]; put.push([x, y]); return; } } }); return out; }

/* ═ 한 자리에 한 명 ═ 여러 부대가 한곳을 지나거나 모일 때 쓴다. 그 장에서 먼저 선 병사와 몸이 겹치는 만큼 뒤에 온 병사가 옅어진다(화면 좌표, z 키, 세로는 눌려 보이므로 .62)
   장마다 var C = crowd() 를 새로 만들고, 병사마다 짙기에 C(x, y, z, 짙기, 부대) 를 곱한다. 부대를 적으면 다른 부대하고만 견준다 */
function crowd() { var P = []; return function (x, y, z, a, u) { var f = 1, i; for (i = 0; i < P.length; i++) { var q = P[i]; if (u != null && q[4] === u) continue; var s = (z + q[2]) / 2, m = Math.max(Math.abs(x - q[0]) / (.64 * s), Math.abs(y - q[1]) / (.26 * s)); if (m < 1) f *= 1 - q[3] * (1 - ss(.64, 1, m)); } P.push([x, y, z, Math.min(1, (a == null ? 1 : a) * f * 1.4), u]); return f; }; }

/* ═ 검사용 ═ __TROOPS 가 배열이면 그리는 병사의 자리를 적는다 (scripts/usan_qa.py 의 M07) */
function log(v) { if (root.__TROOPS) root.__TROOPS.push(v); }

var API = { version: '1.0', SPACE: SPACE, HZ: HZ, AMP: AMP, SWAY: SWAY, hash: hash, ss: ss, mix: mix, turn: turn, near: near, heads: heads, unit: unit, shape: shape, slot: slot, push: push, lean: lean, pairs: pairs, front: front, gap: gap, box: box, cross: cross, stop: stop, side: side, flank: flank, veil: veil, inland: inland, reach: reach, road: road, at: at, fit: fit, shore: shore, trail: trail, between: between, lag: lag, settle: settle, crowd: crowd, log: log };
root.USAN_TROOPS = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
