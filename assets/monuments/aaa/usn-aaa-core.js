/* USANNOTE · 유적 3D 에셋 팩 — 공용 엔진 v1.0
   외부 이미지·모델 파일 0개. 모양은 코드로 짓고, 재질(albedo · normal · roughness)은 캔버스에 그려서 만든다.
   쓰는 법 (THREE 는 부르는 쪽이 넘긴다. 자세한 것은 README.md):
     var pack = USAN_AAA.create(THREE), m = pack.build('parthenon'); scene.add(m.object); var rig = pack.rig(scene, renderer); rig.fit(m); rig.set('golden');
   · Ctx   : 모양 짓기(베벨 상자, 회전체, 세로 홈 기둥, 아치, 몰딩, 곡면 기와지붕, SDF 조각)
   · Tex   : 재질 그리기. 한 재질 = 색 캔버스 + (노멀 xy, 거칠기) 캔버스
   · Vol   : LOD1 모양을 3D 격자로 옮겨 접지 AO 와 횃불 빛을 미리 셈한다. 화면에서는 3D 텍스처를 읽기만 하므로 횃불이 몇 개든 값이 같다
   · LOD   : 근경 / 중경 / 원경 세 단계를 같은 코드에서 만든다 */
(function (root) {
'use strict';
var AAA = root.USAN_AAA = root.USAN_AAA || {};
AAA.version = '1.0.0'; AAA.sites = AAA.sites || {}; AAA.order = AAA.order || [];
var PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, sqrt = Math.sqrt, hypot = Math.hypot;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function h3(x, y, z) { var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function noise3(x, y, z) { var X = floor(x), Y = floor(y), Z = floor(z), a = x - X, b = y - Y, c = z - Z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  return lerp(lerp(lerp(h3(X, Y, Z), h3(X + 1, Y, Z), a), lerp(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), a), b), lerp(lerp(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), a), lerp(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), a), b), c) * 2 - 1; }
function fbm3(x, y, z, o) { var s = 0, a = .5; for (var i = 0; i < (o || 4); i++) { s += a * noise3(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= .5; } return s; }
AAA.util = { clamp: clamp, lerp: lerp, ss: ss, rng: rng, noise3: noise3, fbm3: fbm3 };

/* ═════════ 1. 모양 짓기 ═════════ */
function Buf() { this.nv = 0; this.ni = 0; this.cap = 4096; this.icap = 12288; this.p = new Float32Array(this.cap * 3); this.n = new Int16Array(this.cap * 4); this.u = new Float32Array(this.cap * 2); this.c = new Uint8Array(this.cap * 4); this.i = new Uint32Array(this.icap); }
function grow(a, n) { var b = new a.constructor(n); b.set(a); return b; }
Buf.prototype.need = function (v, i) {
  if (this.nv + v > this.cap) { while (this.nv + v > this.cap) this.cap *= 2; this.p = grow(this.p, this.cap * 3); this.n = grow(this.n, this.cap * 4); this.u = grow(this.u, this.cap * 2); this.c = grow(this.c, this.cap * 4); }
  if (this.ni + i > this.icap) { while (this.ni + i > this.icap) this.icap *= 2; this.i = grow(this.i, this.icap); }
};
function Ctx(lod, seed) { this.lod = lod; this.hi = lod === 0; this.R = rng(seed || 1); this.B = {}; this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st = []; this._c(); this.t = [1, 1, 1]; this.k = 1; this.a = 1; this.uo = 0; this.vo = 0; this.warp = null; this.ground = false; this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; this.lights = []; this.mat('stone'); }
var C = Ctx.prototype;
/* lod 에 따라 고르기: g.q(근경, 중경, 원경) */
C.q = function (a, b, c) { return this.lod === 0 ? a : this.lod === 1 ? b : c; };
C.mat = function (n) { this.b = this.B[n] || (this.B[n] = new Buf()); this.name = n; return this; };
C.push = function () { this.st.push(this.m.slice()); return this; };
C.pop = function () { this.m = this.st.pop(); this._c(); return this; };
C._c = function () { var m = this.m; this.cf = [m[4] * m[8] - m[5] * m[7], m[5] * m[6] - m[3] * m[8], m[3] * m[7] - m[4] * m[6], m[7] * m[2] - m[8] * m[1], m[8] * m[0] - m[6] * m[2], m[6] * m[1] - m[7] * m[0], m[1] * m[5] - m[2] * m[4], m[2] * m[3] - m[0] * m[5], m[0] * m[4] - m[1] * m[3]]; this.det = m[0] * this.cf[0] + m[1] * this.cf[1] + m[2] * this.cf[2]; };
/* m = 열 우선 3x3 + 이동 */
C.tr = function (x, y, z) { var m = this.m; m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z; return this; };
C._mul = function (r) { var m = this.m, o = m.slice(); for (var c = 0; c < 3; c++) for (var i = 0; i < 3; i++) o[c * 3 + i] = m[i] * r[c * 3] + m[3 + i] * r[c * 3 + 1] + m[6 + i] * r[c * 3 + 2]; this.m = o; this._c(); return this; };
C.ry = function (a) { var c = cos(a), s = sin(a); return this._mul([c, 0, -s, 0, 1, 0, s, 0, c]); };
C.rx = function (a) { var c = cos(a), s = sin(a); return this._mul([1, 0, 0, 0, c, s, 0, -s, c]); };
C.rz = function (a) { var c = cos(a), s = sin(a); return this._mul([c, s, 0, -s, c, 0, 0, 0, 1]); };
C.sc = function (x, y, z) { return this._mul([x, 0, 0, 0, y === undefined ? x : y, 0, 0, 0, z === undefined ? x : z]); };
C.at = function (x, y, z, ry, f) { this.push().tr(x, y, z); if (ry) this.ry(ry); f(this); return this.pop(); };
C.col = function (r, g, b) { this.t = [r, g === undefined ? r : g, b === undefined ? r : b]; return this; };
/* 돌 하나하나의 색을 조금씩 다르게 하고 무늬 자리도 옮긴다 */
C.jit = function (k) { this.k = 1 + (this.R() - .5) * 2 * k; this.uo = this.R() * 7; this.vo = this.R() * 7; return this; };
C.still = function () { this.k = 1; this.uo = this.vo = 0; return this; };
C.T = function (p) { var m = this.m, x = p[0], y = p[1], z = p[2]; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; };
/* 꼭짓점 하나 (이미 변환된 좌표) */
C._e = function (p, nx, ny, nz, u, v, w) {
  var b = this.b, i = b.nv++, x = p[0], y = p[1], z = p[2];
  if (this.warp) { var o = this.warp(x, y, z, nx, ny, nz); x = o[0]; y = o[1]; z = o[2]; nx = o[3]; ny = o[4]; nz = o[5]; }
  b.p[i * 3] = x; b.p[i * 3 + 1] = y; b.p[i * 3 + 2] = z;
  b.n[i * 4] = nx * 32767; b.n[i * 4 + 1] = ny * 32767; b.n[i * 4 + 2] = nz * 32767;
  b.u[i * 2] = u; b.u[i * 2 + 1] = v;
  var k = this.k * (w || 1) * 128, t = this.t;
  b.c[i * 4] = min(255, t[0] * k); b.c[i * 4 + 1] = min(255, t[1] * k); b.c[i * 4 + 2] = min(255, t[2] * k); b.c[i * 4 + 3] = clamp(this.a, 0, 1) * 255;
  if (!this.ground) { var l = this.min, h = this.max; if (x < l[0]) l[0] = x; if (y < l[1]) l[1] = y; if (z < l[2]) l[2] = z; if (x > h[0]) h[0] = x; if (y > h[1]) h[1] = y; if (z > h[2]) h[2] = z; }
  return i;
};
/* 평면 다각형 (볼록, 바깥에서 볼 때 반시계). 무늬는 면의 가로·세로 방향 실제 거리(m)로 입힌다 */
C.face = function (pts, w, ao) {
  var P = [], n = pts.length, i; for (i = 0; i < n; i++) P.push(this.T(pts[i])); if (this.det < 0) P.reverse();
  var nx = 0, ny = 0, nz = 0; for (i = 0; i < n; i++) { var a = P[i], c = P[(i + 1) % n]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  var l = hypot(nx, ny, nz); if (l < 1e-9) return this; nx /= l; ny /= l; nz /= l;
  var tx, ty = 0, tz; if (abs(ny) > .96) { tx = 1; tz = 0; } else { l = hypot(nz, nx); tx = nz / l; tz = -nx / l; }
  var bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, b = this.b, A = this.a; b.need(n, (n - 2) * 3);
  for (i = 0; i < n; i++) { var p = P[i]; if (ao) this.a = A * ao[this.det < 0 ? n - 1 - i : i]; var k = this._e(p, nx, ny, nz, p[0] * tx + p[2] * tz + this.uo, p[0] * bx + p[1] * by + p[2] * bz + this.vo, w); if (i > 1) { b.i[b.ni++] = k - i; b.i[b.ni++] = k - 1; b.i[b.ni++] = k; } }
  this.a = A; return this;
};
/* 막음 면: 차례와 상관없이 (x, y, z) 쪽을 보게 붙인다(벽 끝, 지붕 끝, 단의 옆구리) */
C.plug = function (pts, x, y, z, w) { var nx = 0, ny = 0, nz = 0, n = pts.length; for (var i = 0; i < n; i++) { var a = pts[i], c = pts[(i + 1) % n]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); } return this.face(nx * x + ny * y + nz * z < 0 ? pts.slice().reverse() : pts, w); };
C.quad = function (a, b, c, d, w, ao) { return this.face([a, b, c, d], w, ao); };
/* 상자. bv = 모서리 베벨(m, 근경만). skip 에 적은 면은 그리지 않는다: 'y'=아래 'Y'=위 'x' 'X' 'z' 'Z' */
C.box = function (x0, y0, z0, x1, y1, z1, bv, skip) {
  skip = skip || ''; var e = this.hi && bv ? min(bv, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3) : 0, s = this, no = function (c) { return skip.indexOf(c) < 0; };
  var a0 = x0 + e, a1 = x1 - e, b0 = y0 + (no('y') ? e : 0), b1 = y1 - e, c0 = z0 + e, c1 = z1 - e;
  if (no('Z')) s.quad([a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]);
  if (no('z')) s.quad([a1, b0, z0], [a0, b0, z0], [a0, b1, z0], [a1, b1, z0]);
  if (no('X')) s.quad([x1, b0, c1], [x1, b0, c0], [x1, b1, c0], [x1, b1, c1]);
  if (no('x')) s.quad([x0, b0, c0], [x0, b0, c1], [x0, b1, c1], [x0, b1, c0]);
  if (no('Y')) s.quad([a0, y1, c1], [a1, y1, c1], [a1, y1, c0], [a0, y1, c0]);
  if (no('y')) s.quad([a0, y0, c0], [a1, y0, c0], [a1, y0, c1], [a0, y0, c1]);
  if (!e) return s; var w = 1.13;
  if (no('Y')) { if (no('Z')) s.quad([a0, b1, z1], [a1, b1, z1], [a1, y1, c1], [a0, y1, c1], w); if (no('z')) s.quad([a1, b1, z0], [a0, b1, z0], [a0, y1, c0], [a1, y1, c0], w); if (no('X')) s.quad([x1, b1, c1], [x1, b1, c0], [a1, y1, c0], [a1, y1, c1], w); if (no('x')) s.quad([x0, b1, c0], [x0, b1, c1], [a0, y1, c1], [a0, y1, c0], w); }
  if (no('Z')) { if (no('X')) s.quad([a1, b0, z1], [x1, b0, c1], [x1, b1, c1], [a1, b1, z1], w); if (no('x')) s.quad([x0, b0, c1], [a0, b0, z1], [a0, b1, z1], [x0, b1, c1], w); }
  if (no('z')) { if (no('X')) s.quad([x1, b0, c0], [a1, b0, z0], [a1, b1, z0], [x1, b1, c0], w); if (no('x')) s.quad([a0, b0, z0], [x0, b0, c0], [x0, b1, c0], [a0, b1, z0], w); }
  if (no('Y')) { if (no('Z') && no('X')) s.face([[a1, b1, z1], [x1, b1, c1], [a1, y1, c1]], w); if (no('Z') && no('x')) s.face([[x0, b1, c1], [a0, b1, z1], [a0, y1, c1]], w); if (no('z') && no('X')) s.face([[x1, b1, c0], [a1, b1, z0], [a1, y1, c0]], w); if (no('z') && no('x')) s.face([[a0, b1, z0], [x0, b1, c0], [a0, y1, c0]], w); }
  if (no('y')) { if (no('Z')) s.quad([a0, y0, c1], [a1, y0, c1], [a1, b0, z1], [a0, b0, z1], w); if (no('z')) s.quad([a1, y0, c0], [a0, y0, c0], [a0, b0, z0], [a1, b0, z0], w); }
  return s;
};
C.cb = function (x, y, z, w, h, d, bv, skip) { return this.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, bv, skip); };
/* 곡면 격자 f(i/nu, j/nv) → [x,y,z]. uv: 'len' 길이대로, 'dom' 가까운 축, 'xz' 위에서, 함수 */
C.grid = function (nu, nv, f, o) {
  o = o || {}; var W = nu + 1, P = [], i, j, s = this; for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) P.push(f(i / nu, j / nv, i, j));
  var N = []; for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
    var a = P[j * W + (i > 0 ? i - 1 : o.cu ? nu - 1 : 0)], b = P[j * W + (i < nu ? i + 1 : o.cu ? 1 : nu)], c = P[(j > 0 ? j - 1 : 0) * W + i], d = P[(j < nv ? j + 1 : nv) * W + i];
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1; if (o.flip) l = -l; N.push([x / l, y / l, z / l]); }
  /* 한 점으로 모인 줄(부채꼴의 가운데)은 법선을 셈할 수 없다. 이웃 줄의 것을 빌려 검은 얼룩을 막는다 */
  for (i = 0; i < N.length; i++) if (!N[i][0] && !N[i][1] && !N[i][2]) { var nb = [N[i + W], N[i - W], N[i + 1], N[i - 1]].filter(function (q) { return q && (q[0] || q[1] || q[2]); })[0]; if (nb) N[i] = nb; }
  return this.mesh(P, N, function (emit) { for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var A = j * W + i, B = A + 1, D = A + W, E = D + 1; if (o.skip && o.skip(i, j)) continue; if (o.flip) { emit(A, D, B); emit(B, D, E); } else { emit(A, B, D); emit(B, E, D); } } }, o, W);
};
/* 색인 메시 내보내기 */
C.mesh = function (P, N, tris, o, W) {
  o = o || {}; var s = this, b = this.b, cf = this.cf, sg = this.det < 0 ? -1 : 1, Q = P.map(function (p) { return s.T(p); }), M = N.map(function (n) { var x = (cf[0] * n[0] + cf[3] * n[1] + cf[6] * n[2]) * sg, y = (cf[1] * n[0] + cf[4] * n[1] + cf[7] * n[2]) * sg, z = (cf[2] * n[0] + cf[5] * n[1] + cf[8] * n[2]) * sg, l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; });
  var T0 = this.t, A0 = this.a, paint = function (i) { if (o.tint) { var c = o.tint(P[i], N[i], i); s.t = [T0[0] * c[0], T0[1] * c[1], T0[2] * c[2]]; s.a = A0 * (c[3] === undefined ? 1 : c[3]); } };
  if (!o.uv || o.uv === 'dom' || o.uv === 'rock') {
    tris(function (a, c, d) { b.need(3, 3); var A = Q[a], B = Q[c], D = Q[d], nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); nx = abs(nx); ny = abs(ny); nz = abs(nz);
      var ax = ny > nx * 1.1 && ny > nz * 1.1 ? 1 : nx > nz ? 0 : 2; [a, c, d].forEach(function (i) { paint(i); var p = Q[i], n = M[i]; s._e(p, n[0], n[1], n[2], (ax === 0 ? p[2] : p[0]) + s.uo, (ax === 1 ? -p[2] : p[1]) + s.vo); });
      var k = b.nv; b.i[b.ni++] = k - 3; if (sg < 0) { b.i[b.ni++] = k - 1; b.i[b.ni++] = k - 2; } else { b.i[b.ni++] = k - 2; b.i[b.ni++] = k - 1; } });
  } else {
    var base = b.nv, U = null; b.need(P.length, 0);
    if (o.uv === 'len') { U = []; for (var q = 0; q < P.length; q++) { var c = q % W, r = (q - c) / W; U.push([c ? U[q - 1][0] + hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1], P[q][2] - P[q - 1][2]) : 0, r ? U[q - W][1] + hypot(P[q][0] - P[q - W][0], P[q][1] - P[q - W][1], P[q][2] - P[q - W][2]) : 0]); } }
    for (var i = 0; i < P.length; i++) { paint(i); var u = U ? U[i] : o.uv === 'xz' ? [Q[i][0], -Q[i][2]] : o.uv(P[i], i % W, floor(i / W)); this._e(Q[i], M[i][0], M[i][1], M[i][2], u[0] + this.uo, u[1] + this.vo); }
    tris(function (a, c, d) { b.need(0, 3); b.i[b.ni++] = base + a; if (sg < 0) { b.i[b.ni++] = base + d; b.i[b.ni++] = base + c; } else { b.i[b.ni++] = base + c; b.i[b.ni++] = base + d; } });
  }
  this.t = T0; this.a = A0; return this;
};
/* 회전체. 옆모습 [[반지름, 높이], …] 아래→위. 꺾인 곳은 각지게, 완만한 곳은 둥글게 */
C.lathe = function (pr, seg, o) {
  o = o || {}; var a0 = o.a0 || 0, a1 = o.a1 === undefined ? PI * 2 : o.a1, n = pr.length, N = [], i, j, s = this, rr = 0;
  for (i = 0; i < n - 1; i++) { var dr = pr[i + 1][0] - pr[i][0], dy = pr[i + 1][1] - pr[i][1], l = hypot(dr, dy) || 1; N.push([dy / l, -dr / l]); rr = max(rr, pr[i][0]); }
  rr = o.ur || max(rr, pr[n - 1][0]); var v = 0, b = this.b, cf = this.cf, sg = this.det < 0 ? -1 : 1;
  for (i = 0; i < n - 1; i++) {
    var A = N[i], B = N[i], p = N[i - 1], q = N[i + 1], len = hypot(pr[i + 1][0] - pr[i][0], pr[i + 1][1] - pr[i][1]); if (len < 1e-6) continue;
    if (p && p[0] * A[0] + p[1] * A[1] > .72) A = [A[0] + p[0], A[1] + p[1]]; if (q && q[0] * B[0] + q[1] * B[1] > .72) B = [B[0] + q[0], B[1] + q[1]];
    b.need((seg + 1) * 2, seg * 6); var base = b.nv;
    for (var r = 0; r < 2; r++) { var M = r ? B : A, R = pr[i + r][0], Y = pr[i + r][1]; for (j = 0; j <= seg; j++) { var t = lerp(a0, a1, j / seg), S = sin(t), K = cos(t), f = o.rad ? o.rad(t, Y) : 1, nx = M[0] * S, ny = M[1], nz = M[0] * K, x = (cf[0] * nx + cf[3] * ny + cf[6] * nz) * sg, y = (cf[1] * nx + cf[4] * ny + cf[7] * nz) * sg, z = (cf[2] * nx + cf[5] * ny + cf[8] * nz) * sg, L = hypot(x, y, z) || 1; s._e(s.T([S * R * f, Y, K * R * f]), x / L, y / L, z / L, t * rr + s.uo, v + r * len + s.vo); } }
    for (j = 0; j < seg; j++) { var c = base + j, d = c + seg + 1; if (sg > 0) { b.i[b.ni++] = c; b.i[b.ni++] = c + 1; b.i[b.ni++] = d; b.i[b.ni++] = c + 1; b.i[b.ni++] = d + 1; b.i[b.ni++] = d; } else { b.i[b.ni++] = c; b.i[b.ni++] = d; b.i[b.ni++] = c + 1; b.i[b.ni++] = c + 1; b.i[b.ni++] = d; b.i[b.ni++] = d + 1; } }
    v += len;
  }
  return this;
};
/* 세로 홈(플루팅) 기둥 몸통. 배흘림(entasis) 포함, 홈 안쪽은 어둡게 */
C.flute = function (r0, r1, h, n, dp, o) {
  o = o || {}; var s = this, K = this.q(4, 2, 0), rows = this.q(o.rows || 6, 3, 1), en = o.ent === undefined ? .018 : o.ent, a0 = o.a0 || 0, a1 = o.a1 === undefined ? PI * 2 : o.a1, fil = o.fil || 0;
  function rad(t) { return lerp(r0, r1, t) + en * r0 * 4 * t * (1 - t); }
  if (!K) { var pr = []; for (var q = 0; q <= 2; q++) pr.push([rad(q / 2) * (1 - dp * .5), h * q / 2]); return this.lathe(pr, 8, { a0: a0, a1: a1 }); }
  var b = this.b, cnt = max(1, Math.round(n * (a1 - a0) / (PI * 2))), da = (a1 - a0) / cnt, A = this.a, cf = this.cf, sg = this.det < 0 ? -1 : 1;
  for (var f = 0; f < cnt; f++) {
    b.need((K + 1) * (rows + 1), K * rows * 6); var base = b.nv;
    for (var j = 0; j <= rows; j++) { var t = j / rows, R = rad(t); for (var k = 0; k <= K; k++) {
      var e = k / K, th = a0 + (f + (k === 0 ? fil : k === K ? 1 - fil : e)) * da, d = sin(e * PI), rr = R * (1 - dp * d), g = cos(e * PI) * dp * PI / da * .9, l = hypot(1, g), nr = 1 / l, nt = g / l, S = sin(th), Q = cos(th), nx = nr * S + nt * Q, nz = nr * Q - nt * S;
      this.a = A * (1 - .42 * d); var x = (cf[0] * nx + cf[6] * nz) * sg, y = (cf[1] * nx + cf[7] * nz) * sg, z = (cf[2] * nx + cf[8] * nz) * sg, L = hypot(x, y, z) || 1;
      this._e(this.T([S * rr, t * h, Q * rr]), x / L, y / L, z / L, th * r0 + this.uo, t * h + this.vo, d < .1 ? 1.07 : 1); } }
    for (j = 0; j < rows; j++) for (k = 0; k < K; k++) { var c = base + j * (K + 1) + k, D = c + K + 1; if (sg > 0) { b.i[b.ni++] = c; b.i[b.ni++] = c + 1; b.i[b.ni++] = D; b.i[b.ni++] = c + 1; b.i[b.ni++] = D + 1; b.i[b.ni++] = D; } else { b.i[b.ni++] = c; b.i[b.ni++] = D; b.i[b.ni++] = c + 1; b.i[b.ni++] = c + 1; b.i[b.ni++] = D; b.i[b.ni++] = D + 1; } }
  }
  this.a = A; return s;
};
/* 몰딩: 옆모습 [[바깥으로 나온 거리, 높이], …]을 바닥 다각형(반시계, 위에서 볼 때 [x,z])을 따라 두른다. 모서리는 연귀맞춤 */
C.band = function (pr, poly, o) {
  o = o || {}; if (!o.open) poly = orient(poly); var n = poly.length, open = o.open, D = [], i, j, L = [0];
  for (i = 0; i < n; i++) { var p = poly[(i + n - 1) % n], c = poly[i], q = poly[(i + 1) % n], ax = c[0] - p[0], az = c[1] - p[1], bx = q[0] - c[0], bz = q[1] - c[1], al = hypot(ax, az) || 1, bl = hypot(bx, bz) || 1; if (open && i === 0) { ax = bx; az = bz; al = bl; } if (open && i === n - 1) { bx = ax; bz = az; bl = al; }
    var n1x = -az / al, n1z = ax / al, n2x = -bz / bl, n2z = bx / bl, k = 1 + n1x * n2x + n1z * n2z; if (k < .15) k = .15; D.push([(n1x + n2x) / k, (n1z + n2z) / k]); L.push(L[i] + bl); }
  var ao = o.ao; for (i = 0; i < n - (open ? 1 : 0); i++) { var a = poly[i], b = poly[(i + 1) % n], da = D[i], db = D[(i + 1) % n]; if (o.skip && o.skip(i)) continue;
    for (j = 0; j < pr.length - 1; j++) { var u = pr[j], v = pr[j + 1]; if (u[0] === v[0] && u[1] === v[1]) continue; this.quad([a[0] + da[0] * u[0], u[1], a[1] + da[1] * u[0]], [b[0] + db[0] * u[0], u[1], b[1] + db[1] * u[0]], [b[0] + db[0] * v[0], v[1], b[1] + db[1] * v[0]], [a[0] + da[0] * v[0], v[1], a[1] + da[1] * v[0]], pr[j][2], ao ? [ao[j], ao[j], ao[j + 1], ao[j + 1]] : null); } }
  return this;
};
/* 위에서 볼 때 바깥 법선이 밖을 향하는 순서의 사각형 */
function rect(hx, hz, cx, cz) { cx = cx || 0; cz = cz || 0; return [[cx - hx, cz + hz], [cx + hx, cz + hz], [cx + hx, cz - hz], [cx - hx, cz - hz]]; }
/* 바깥 법선이 밖을 향하게 차례를 맞춘다 */
function orient(p) { var a = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a > 0 ? p.slice().reverse() : p; }
/* 모서리를 여러 번 꺾은 평면(앙코르 탑): steps = [[x,z], …] 첫째 사분면의 바깥 점들 */
function redent(a, n, d) { var q = [], i, out = []; for (i = 0; i <= n; i++) { q.push([a - d * i, a - d * (n - i)]); if (i < n) q.push([a - d * (i + 1), a - d * (n - i)]); } q = q.filter(function (p, i) { return !i || p[0] !== q[i - 1][0] || p[1] !== q[i - 1][1]; });
  /* q: (a, a-dn) → (a-dn, a) 안쪽으로 꺾인 계단 */ var seq = []; for (i = 0; i <= n; i++) { seq.push([a - d * i, a - d * (n - i)]); if (i < n) seq.push([a - d * (i + 1), a - d * (n - i)]); }
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (s, k) { var t = seq.map(function (p) { return [p[0] * s[0], p[1] * s[1]]; }); if (k % 2) t.reverse(); out = out.concat(t); }); return orient(out.filter(function (p, i) { var q = out[(i + 1) % out.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; })); }
AAA.util.rect = rect; AAA.util.redent = redent;
/* 다각형 윗면(up=1)·아랫면 */
C.cap = function (poly, y, off, up) {
  poly = orient(poly); var s = this, n = poly.length, pts = poly, T = this.THREE; if (off) { pts = poly.map(function (c, i) { var p = poly[(i + n - 1) % n], q = poly[(i + 1) % n], ax = c[0] - p[0], az = c[1] - p[1], bx = q[0] - c[0], bz = q[1] - c[1], al = hypot(ax, az) || 1, bl = hypot(bx, bz) || 1, nx = -az / al - bz / bl, nz = ax / al + bx / bl, k = max(.15, 1 + (az * bz + ax * bx) / al / bl); return [c[0] + nx / k * off, c[1] + nz / k * off]; }); }
  if (n === 4) { var q = [[pts[0][0], y, pts[0][1]], [pts[1][0], y, pts[1][1]], [pts[2][0], y, pts[2][1]], [pts[3][0], y, pts[3][1]]]; if (up === -1) q.reverse(); return s.face(q); }
  var v = pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), f = T.ShapeUtils.triangulateShape(v, []); f.forEach(function (t) { var a = pts[t[0]], b = pts[t[1]], c = pts[t[2]], cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), r = [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]]; if (cr > 0 === (up !== -1)) r.reverse(); s.face(r); }); return s;
};
/* 정면 모양(xy 평면)을 z0→z1 로 두껍게. 앞면 둘레 베벨 */
C.extrude = function (pts, z0, z1, bv, holes) {
  var s = this, T = this.THREE, V = function (a) { return a.map(function (p) { return new T.Vector2(p[0], p[1]); }); }, ar = T.ShapeUtils.area(V(pts)); if (ar < 0) pts = pts.slice().reverse(); holes = (holes || []).map(function (h) { return T.ShapeUtils.area(V(h)) > 0 ? h.slice().reverse() : h; });
  var all = pts.concat.apply(pts, holes), f = T.ShapeUtils.triangulateShape(V(pts), holes.map(V)), e = this.hi && bv ? bv : 0;
  f.forEach(function (t) { s.face([0, 1, 2].map(function (k) { return [all[t[k]][0], all[t[k]][1], z1]; })); s.face([2, 1, 0].map(function (k) { return [all[t[k]][0], all[t[k]][1], z0]; })); });
  [pts].concat(holes).forEach(function (r) { for (var i = 0; i < r.length; i++) { var a = r[i], b = r[(i + 1) % r.length]; s.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1 - e], [a[0], a[1], z1 - e]); if (e) s.quad([a[0], a[1], z1 - e], [b[0], b[1], z1 - e], [b[0], b[1], z1], [a[0], a[1], z1], 1.1); } }); return s;
};
/* 아치 곡선: 'round' 반원, 'point' 첨두, 'flat' 얕은 호, 'trap' 사다리꼴. 왼쪽 기점 → 오른쪽 기점 */
function arch(a, kind, n, k) { var p = [], i, t; if (kind === 'point') { k = k || 1.25; var R = a * 2 * k / 1.0, cx = R - a; /* 중심이 반대쪽 */ var th = Math.acos(cx / R); for (i = 0; i <= n; i++) { t = i / n; if (t <= .5) { var q = lerp(PI, PI - th, t * 2); p.push([cx + R * cos(q), R * sin(q)]); } else { q = lerp(th, 0, t * 2 - 1); p.push([-cx + R * cos(q), R * sin(q)]); } } }
  else if (kind === 'flat') { k = k || .3; for (i = 0; i <= n; i++) { t = i / n * 2 - 1; p.push([a * t, a * k * (1 - t * t)]); } } else for (i = 0; i <= n; i++) { t = PI * (1 - i / n); p.push([a * cos(t), a * sin(t)]); } return p; }
AAA.util.arch = arch;
/* 아치 구멍이 뚫린 벽 한 칸. 앞면 z=0, 두께 t 만큼 뒤로 */
C.archWall = function (o) {
  var s = this, w = o.w / 2, h = o.h, a = o.a / 2, sp = o.sp, y0 = o.y0 || 0, t = o.t, n = this.q(o.n || 12, 6, 4), cv = arch(a, o.kind, n, o.k), i, yb = o.sill || y0;
  function side(z, f) { var q = function (x0, ya, x1, yb2, y2, y3) { var r = [[x0, ya, z], [x1, yb2, z], [x1, y3, z], [x0, y2, z]]; if (f) r.reverse(); s.face(r); };
    q(-w, y0, -a, y0, sp, sp); q(a, y0, w, y0, sp, sp); if (yb > y0) q(-a, y0, a, y0, yb, yb); q(-w, sp, -a, sp, h, h); q(a, sp, w, sp, h, h);
    for (i = 0; i < n; i++) { var p = cv[i], c = cv[i + 1]; q(p[0], sp + p[1], c[0], sp + c[1], h, h); } }
  side(0, 0); if (o.back !== false) side(-t, 1);
  s.quad([-a, yb, 0], [-a, yb, -t], [-a, sp, -t], [-a, sp, 0]); s.quad([a, yb, -t], [a, yb, 0], [a, sp, 0], [a, sp, -t]); if (yb > y0) s.quad([-a, yb, 0], [a, yb, 0], [a, yb, -t], [-a, yb, -t]);
  for (i = 0; i < n; i++) { p = cv[i]; c = cv[i + 1]; s.quad([p[0], sp + p[1], 0], [p[0], sp + p[1], -t], [c[0], sp + c[1], -t], [c[0], sp + c[1], 0]); var p, c; }
  return s;
};
/* 아치 둘레 몰딩(아키볼트). 옆모습 [[곡선에서 바깥으로, 앞으로 나온 z], …]. 쐐기돌마다 색이 다르다 */
C.archMould = function (a, sp, kind, pr, o) {
  o = o || {}; var n = this.q(o.n || 12, 6, 4), cv = arch(a, kind, n, o.k), N = [], i, j, k0 = this.k, leg = o.leg;
  if (leg !== undefined) { cv.unshift([-a, leg - sp]); cv.push([a, leg - sp]); n += 2; }
  for (i = 0; i <= n; i++) { var p = cv[max(0, i - 1)], q = cv[min(n, i + 1)], x = -(q[1] - p[1]), y = q[0] - p[0], l = hypot(x, y); if (kind === 'point' && i === n / 2) { x = 0; y = 1; l = .82; } N.push([x / l, y / l]); }
  for (i = 0; i < n; i++) { if (o.vous && this.lod < 2) this.k = k0 * (1 + (this.R() - .5) * o.vous); var c = cv[i], d = cv[i + 1], A = N[i], B = N[i + 1];
    for (j = 0; j < pr.length - 1; j++) { var u = pr[j], v = pr[j + 1]; this.quad([c[0] + A[0] * u[0], sp + c[1] + A[1] * u[0], u[1]], [d[0] + B[0] * u[0], sp + d[1] + B[1] * u[0], u[1]], [d[0] + B[0] * v[0], sp + d[1] + B[1] * v[0], v[1]], [c[0] + A[0] * v[0], sp + c[1] + A[1] * v[0], v[1]]); } }
  this.k = k0; return this;
};
/* 길을 따라 단면을 훑기(용마루, 난간 두겁, 장식 띠). sec = 닫힌 단면 [[옆, 위], …] 반시계 */
C.sweep = function (sec, path, o) {
  o = o || {}; /* 단면이 어느 차례로 적혀 있어도 바깥 면이 밖을 보게 맞춘다 */ var ar = 0; sec.forEach(function (p, i) { var q = sec[(i + 1) % sec.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar > 0) sec = sec.slice().reverse(); var n = path.length, F = [], i, j, m = sec.length, s = this; for (i = 0; i < n; i++) { var a = path[max(0, i - 1)], b = path[min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(d[0], d[1], d[2]) || 1, sx = -d[2], sz = d[0], k = hypot(sx, sz); if (k < 1e-5) { sx = 1; sz = 0; k = 1; } sx /= k; sz /= k; d = [d[0] / l, d[1] / l, d[2] / l]; /* 위 = 옆 × 앞 */ var up = [0 * d[2] - sz * d[1], sz * d[0] - sx * d[2], sx * d[1] - 0 * d[0]]; if (up[1] < 0) up = [-up[0], -up[1], -up[2]]; var e = o.scale ? o.scale(i / (n - 1)) : 1; F.push(sec.map(function (q) { return [path[i][0] + sx * q[0] * e + up[0] * q[1] * e, path[i][1] + up[1] * q[1] * e, path[i][2] + sz * q[0] * e + up[2] * q[1] * e]; })); }
  for (i = 0; i < n - 1; i++) for (j = 0; j < m; j++) { var J = (j + 1) % m; if (o.open && J === 0) continue; s.quad(F[i][j], F[i][J], F[i + 1][J], F[i + 1][j]); }
  if (!o.nocap) { s.face(F[n - 1].slice()); s.face(F[0].slice().reverse()); } return s;
};
C.bar = function (a, b, w, h) { return this.sweep([[w / 2, -h / 2], [-w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].reverse(), [a, b]); };
/* 계단: 폭 w, 앞으로 내려온다 (y=h, z=0) → (y=0, z=run) */
C.stairs = function (w, h, run, n, bv) { n = this.q(n, max(3, n >> 1), 0); this.plug([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], 0, 0, -1); if (!n) { this.plug([[w / 2, 0, 0], [w / 2, 0, run], [w / 2, h, 0]], 1, 0, 0); this.plug([[-w / 2, 0, 0], [-w / 2, 0, run], [-w / 2, h, 0]], -1, 0, 0); return this.face([[-w / 2, 0, run], [w / 2, 0, run], [w / 2, h, 0], [-w / 2, h, 0]]); } for (var i = 0; i < n; i++) { var y1 = h * (1 - i / n), y0 = y1 - h / n, z1 = run * (i + 1) / n, z0 = run * i / n, e = this.hi ? min(bv || .03, h / n * .3) : 0; this.jit(.05); this.quad([-w / 2, y0, z1], [w / 2, y0, z1], [w / 2, y1 - e, z1], [-w / 2, y1 - e, z1], 1, [.72, .72, 1, 1]); if (e) this.quad([-w / 2, y1 - e, z1], [w / 2, y1 - e, z1], [w / 2, y1, z1 - e], [-w / 2, y1, z1 - e], 1.18); this.quad([-w / 2, y1, z1 - e], [w / 2, y1, z1 - e], [w / 2, y1, z0], [-w / 2, y1, z0], 1, [1, 1, .74, .74]); this.face([[w / 2, 0, z1], [w / 2, 0, z0], [w / 2, y1, z0], [w / 2, y1, z1]]); this.face([[-w / 2, 0, z0], [-w / 2, 0, z1], [-w / 2, y1, z1], [-w / 2, y1, z0]]); } return this.still(); };
/* SDF 조각(스핑크스, 석수, 바위) → 표면 그물. 둘레에 빈 칸을 한 겹 더 두어, 모양이 상자 끝에 닿아도 면이 언제나 닫힌다 */
C.sdf = function (f, lo, hi, res, o) {
  o = o || {}; var d = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / res, nx = Math.ceil((hi[0] - lo[0]) / d) + 1, ny = Math.ceil((hi[1] - lo[1]) / d) + 1, nz = Math.ceil((hi[2] - lo[2]) / d) + 1; lo = [lo[0] - d, lo[1] - d, lo[2] - d]; nx += 2; ny += 2; nz += 2; var V = new Float32Array(nx * ny * nz), i, j, k, q = 0;
  /* 4칸 덩어리의 가운데가 겉면에서 멀면 통째로 채운다 */ var far = d * 3.46 * (o.safe || 1.5), bi, bj, bk, ie, je, ke; for (bk = 0; bk < nz; bk += 4) for (bj = 0; bj < ny; bj += 4) for (bi = 0; bi < nx; bi += 4) { var c0 = f(lo[0] + (bi + 1.5) * d, lo[1] + (bj + 1.5) * d, lo[2] + (bk + 1.5) * d), sk = abs(c0) > far; ie = min(nx, bi + 4); je = min(ny, bj + 4); ke = min(nz, bk + 4); for (k = bk; k < ke; k++) for (j = bj; j < je; j++) for (i = bi; i < ie; i++) V[i + j * nx + k * nx * ny] = sk ? c0 : f(lo[0] + i * d, lo[1] + j * d, lo[2] + k * d); }
  for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) if (!i || !j || !k || i === nx - 1 || j === ny - 1 || k === nz - 1) { q = i + j * nx + k * nx * ny; if (!(V[q] > 0)) V[q] = d * .5; } q = 0;
  var id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], sy = nx, sz = nx * ny, ed = [[0, 1], [0, sy], [0, sz], [1, 1 + sy], [1, 1 + sz], [sy, sy + 1], [sy, sy + sz], [sz, sz + 1], [sz, sz + sy], [1 + sy, 1 + sy + sz], [1 + sz, 1 + sy + sz], [sy + sz, 1 + sy + sz]], e = d * .5;
  for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) { var b = i + j * sy + k * sz, c = 0, x = 0, y = 0, z = 0; for (q = 0; q < 12; q++) { var A = b + ed[q][0], B = b + ed[q][1], va = V[A], vb = V[B]; if (va < 0 === vb < 0) continue; var t = va / (va - vb); c++; x += lerp(A % sy, B % sy, t); y += lerp(floor(A / sy) % ny, floor(B / sy) % ny, t); z += lerp(floor(A / sz), floor(B / sz), t); }
    if (!c) continue; x = lo[0] + x / c * d; y = lo[1] + y / c * d; z = lo[2] + z / c * d; id[b] = P.length; P.push([x, y, z]); var gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = hypot(gx, gy, gz) || 1; N.push([gx / l, gy / l, gz / l]); }
  return this.mesh(P, N, function (emit) { function Q(a, b, c, d, fl) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) { emit(a, b, c); emit(a, c, d); } else { emit(a, c, b); emit(a, d, c); } }
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) { var b = i + j * sy + k * sz, s = V[b] < 0; if (s !== V[b + 1] < 0) Q(id[b], id[b - sy], id[b - sy - sz], id[b - sz], s); if (s !== V[b + sy] < 0) Q(id[b], id[b - sz], id[b - sz - 1], id[b - 1], s); if (s !== V[b + sz] < 0) Q(id[b], id[b - 1], id[b - 1 - sy], id[b - sy], s); } }, { uv: 'dom', tint: o.tint });
};
var S = AAA.sdf = { smin: function (a, b, k) { var h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax: function (a, b, k) { return -S.smin(-a, -b, k); },
  ell: function (x, y, z, a, b, c) { var k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; },
  box: function (x, y, z, a, b, c, r) { r = r || 0; x = abs(x) - a + r; y = abs(y) - b + r; z = abs(z) - c + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; },
  cap: function (x, y, z, a, b, r, r2) { var px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - lerp(r, r2 === undefined ? r : r2, h); } };
/* 나무: 잎 카드 묶음. kind 'broad' 'pine' 'cypress' 'palm' */
C.tree = function (x, y, z, h, kind, tn) {
  if (this.lod === 2 && this.R() < .5) return this; var s = this, R = this.R, gr = this.ground, nm = this.name, T0 = this.t, n = this.q(kind === 'cypress' ? 46 : 64, 22, 8), i, q, w0; this.ground = true;
  var pm = kind === 'palm', th = kind === 'cypress' ? .08 : kind === 'pine' ? .25 : .32, cw = kind === 'cypress' ? .13 : kind === 'pine' ? .24 : pm ? .15 : .40; tn = tn || [1, 1, 1]; var tv = .8 + R() * .4;
  if (this.lod < 2) { this.mat('bark').col(.9); this.at(x, y, z, 0, function (g) { g.lathe([[h * .03, -h * .03], [h * .017, h * .25], [h * .008, h * (pm ? .9 : .75)]], g.q(6, 4, 3)); }); }
  this.mat('leaf'); var b = this.b, cx, cy, cz; for (i = 0; i < n; i++) {
    var t = (i + .5) / n, a = i * 2.399 + R(), ex, ey, ez; if (kind === 'pine' || kind === 'cypress') { ey = th + (1 - th) * t; var rr = cw * (kind === 'pine' ? (1 - t) * (.55 + .6 * R()) : sin(PI * min(1, .18 + t * .86)) * .9); ex = cos(a) * rr * .7; ez = sin(a) * rr * .7; q = (kind === 'pine' ? .2 * (1.25 - t) : .12) * this.q(1, 1.5, 2.3); } else { var v = 1 - 2 * t, lm = 1 + .38 * noise3(cos(a) * 1.3 + x, v * 1.6, sin(a) * 1.3 + z), ro = sqrt(1 - v * v) * (.5 + .5 * R()) * lm; ex = cos(a) * ro * cw * .86; ez = sin(a) * ro * cw * .86; ey = pm ? .9 + v * .12 : .58 + v * .34 * lm; q = (pm ? .11 : .2) * (.7 + .6 * R()) * this.q(1, 1.6, 2.5); }
    var nx = ex / cw, ny = (ey - (pm ? .86 : kind === 'broad' || !kind ? .6 : ey - .25)) / .4, nz = ez / cw, l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    var ya = R() * 6.28, pt = (R() - .5) * 1.3, ux = cos(ya), uz = sin(ya), vx = -sin(ya) * sin(pt), vy = cos(pt), vz = cos(ya) * sin(pt), qh = q * h * .5; cx = x + ex * h; cy = y + ey * h; cz = z + ez * h;
    var br = tv * (.5 + .65 * clamp(.5 + .5 * ny + .35 * hypot(ex, ez) / cw, 0, 1)); this.t = [tn[0] * br, tn[1] * br, tn[2] * br * .95]; b = this.b; b.need(4, 6); var tl = R() < .5 ? 0 : .5, tv0 = R() < .5 ? 0 : .5;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c, k) { var p = s.T([cx + (ux * c[0] + vx * c[1]) * qh, cy + vy * c[1] * qh, cz + (uz * c[0] + vz * c[1]) * qh]), e = s._e(p, nx, ny, nz, tl + (c[0] * .5 + .5) * .5, tv0 + (c[1] * .5 + .5) * .5); if (k === 3) { b.i[b.ni++] = e - 3; b.i[b.ni++] = e - 2; b.i[b.ni++] = e - 1; b.i[b.ni++] = e - 3; b.i[b.ni++] = e - 1; b.i[b.ni++] = e; } });
  }
  this.ground = gr; this.t = T0; return this.mat(nm);
};
/* 바위 */
C.rock = function (x, y, z, r, sy, sd) { var n = this.q(12, 8, 5); sd = sd || this.R() * 99; return this.at(x, y, z, sd, function (g) { g.grid(n, max(3, n * .6 | 0), function (u, v) { var a = u * PI * 2, b = (v - .5) * PI, X = cos(b) * sin(a), Y = sin(b), Z = cos(b) * cos(a), k = r * (1 + .55 * fbm3(X * 1.4 + sd, Y * 1.4, Z * 1.4, 3)); return [X * k, Y * k * (sy || .7), Z * k]; }, { uv: 'dom', cu: 1 }); }); };
/* 횃불·바닥 조명. flame 0 이면 불꽃 없이 빛만 */
C.light = function (x, y, z, o) { if (this.lod !== 1) return this; var p = this.T([x, y, z]); if (this.warp) { var q = this.warp(p[0], p[1], p[2], 0, 1, 0); p = [q[0], q[1], q[2]]; } this.lights.push({ p: p, r: o.r, i: o.i === undefined ? 1 : o.i, f: o.flame || 0, s: o.s || 0 }); return this; };
C.brazier = function (x, y, z, h, r, i) { var nm = this.name, t = this.t; this.mat('bronze').col(1).at(x, y, z, 0, function (g) { var k = g.q(12, 7, 4); g.lathe([[h * .24, 0], [h * .24, h * .05], [h * .06, h * .1], [h * .045, h * .62], [h * .1, h * .7], [h * .24, h * .86], [h * .27, h], [h * .22, h * .97], [0.001, h * .9]], k); g.light(0, h * 1.18, 0, { r: r || h * 9, i: i || 1, flame: h * .62 }); }); this.t = t; return this.mat(nm); };

/* ── 동아시아 기와지붕 ──
   한 면을 (가로 x, 경사 t 0=위 1=처마)로 놓고 기왓골을 따라 면과 수키와를 낸다. 네 면을 돌려 세운다. */
C.slope = function (o) {
  /* o: xm(t) 반너비, zt(t) 앞으로 나온 거리, yt(t) 높이, X 처마 반너비, t0 시작, lift, lp, sp 기왓골 간격, nT, bow */
  var s = this, X = o.X, cols = max(4, Math.round(2 * X / (o.sp * this.q(1, 2, 4)))), nT = this.q(o.nT || 8, 4, 2), t0 = o.t0 || 0; if (this.lod === 2) cols += cols % 2; var ro = o.sp * this.q(.27, 0, 0), mu = this.q(1, 2, 4), bow = o.bow || 0;
  function tmin(x) { x = abs(x); if (x <= o.xm(t0)) return t0; var a = t0, b = 1; for (var i = 0; i < 18; i++) { var m = (a + b) / 2; if (o.xm(m) < x) a = m; else b = m; } return b; }
  function P(x, t, up) { var q = pow(abs(x) / X, o.lp) * t * t; return [x, o.yt(t) + o.lift * q + (up || 0), o.zt(t) - bow * (1 - min(1, x * x / X / X)) * t * t]; }
  function pow(a, b) { return Math.pow(a, b); }
  var px = []; for (var i = 0; i <= cols; i++) px.push(-X + 2 * X * i / cols); var V = o.vs || 1;
  for (i = 0; i < cols; i++) { var x0 = px[i], x1 = px[i + 1], a0 = tmin(x0), a1 = tmin(x1); if (a0 > .999 && a1 > .999) continue;
    if (this.lod < 2) this.k = .9 + this.R() * .2; (function (x0, x1, a0, a1) { s.grid(1, nT, function (u, v) { var x = u ? x1 : x0, a = u ? a1 : a0; return P(x, lerp(a, 1, v)); }, { flip: 1, uv: function (p, a, b) { return [((i + a) * mu + .5) * o.ut, -lerp(a ? a1 : a0, 1, b / nT) * o.len]; } }); })(x0, x1, a0, a1);
    if (ro) { var xc = x0, ac = a0; if (i === 0) continue; if (ac < .97) { (function (xc, ac) { var K = s.q(3, 2, 0), A = s.a; s.grid(K, nT, function (u, v) { var t = lerp(ac, 1, v), a = PI * (1 - u), p = P(xc, t); return [p[0] + cos(a) * ro, p[1] + sin(a) * ro * 1.15 + .01, p[2] + (v === 1 ? ro * .25 : 0)]; }, { flip: 1, uv: function (p, a, b) { return [(i + .5 + (a / K - .5) * .54) * o.ut, -lerp(ac, 1, b / nT) * o.len]; } });
      if (s.hi) { var e = P(xc, 1), z = e[2] + ro * .25, c = [], j; for (j = 0; j <= 6; j++) c.push([e[0] + cos(PI * j / 3) * ro * 1.06, e[1] + ro * .25 + sin(PI * j / 3) * ro * 1.06, z]); s.face(c.slice(0, 6), 1.15); } s.a = A; })(xc, ac); } } }
  this.k = 1;
  /* 처마 밑면과 서까래 */
  if (o.soffit) { var nm = this.name, T0 = this.t, n2 = this.q(20, 14, max(4, cols)), ts = o.ts || .55, dy = o.dy || .35; this.mat(o.soffit[0]).t = o.soffit[1]; this.a = .8;
    this.grid(n2, o.ends ? nT : 2, function (u, v) { var t = lerp(ts, 1, v), x = (u * 2 - 1) * o.xm(t), p = P(x, t, -dy * lerp(1.5, 1, v)); return p; }, { uv: 'len' });
    this.grid(n2, 1, function (u, v) { var x = (u * 2 - 1) * X, p = P(x, 1, v ? -.02 : -dy); return p; }, { uv: 'len' }); this.a = 1;
    if (o.ends) for (i = 0; i < nT; i++) [-X, X].forEach(function (x) { var a = lerp(ts, 1, i / nT), b = lerp(ts, 1, (i + 1) / nT), lo = function (t) { return -dy * lerp(1.5, 1, (t - ts) / (1 - ts)); }; s.plug([P(x, a), P(x, b), P(x, b, lo(b)), P(x, a, lo(a))], x, 0, 0); });
    if (o.raft && this.lod < 2) { this.t = o.raft; var st = max(o.sp * this.q(1.15, 2.6, 9), .3), nr = floor(2 * X / st), rw = st * .2; for (i = 0; i <= nr; i++) { var xr = -X + (i + .5) * 2 * X / (nr + 1), tr = max(ts, tmin(xr)); if (tr > .97) continue; var A = P(xr, tr, -dy * 1.5 - rw * .7), E = P(xr, 1, -dy - rw * .5); E[2] += rw * .6; this.bar(A, E, rw * 2, rw * 2); if (this.hi && o.tip) { var tt = this.t; this.t = o.tip; this.quad([E[0] - rw, E[1] - rw, E[2] + .01], [E[0] + rw, E[1] - rw, E[2] + .01], [E[0] + rw, E[1] + rw, E[2] + .01], [E[0] - rw, E[1] + rw, E[2] + .01]); this.t = tt; } } }
    this.mat(nm).t = T0; }
  return P;
};
/* 네 면 지붕. kind 'hip' 우진각(태화전 겹처마 위), 'gable' 팔작, 'skirt' 아래층 처마.
   o: X,Z 처마 반너비, ey 처마 높이, ty 꼭대기 높이, ix,iz 안쪽(용마루 반길이 / 윗벽), tg 합각이 시작하는 경사 비율, k 곡률 */
C.roof = function (o) {
  var s = this, k = o.k === undefined ? .38 : o.k, H = o.ty - o.ey, tg = o.kind === 'gable' ? o.tg : 0, y = function (t) { return o.ty - H * (t * (1 + k) - k * t * t); }, iz = o.iz || 0, len = hypot(H, o.Z - iz) / (o.sp * 8);
  var fx = function (t) { return t <= tg ? o.ix : lerp(o.ix, o.X, (t - tg) / (1 - tg)); }, fz = function (t) { return lerp(iz, o.Z, t); }, c = { sp: o.sp, nT: o.nT, lift: o.lift, lp: o.lp, soffit: o.soffit, raft: o.raft, tip: o.tip, dy: o.dy, ut: .125, bow: o.bow, yt: y, len: len, ts: o.ts };
  function side(a, f) { s.push().ry(a); f(); s.pop(); }
  var PF, PS, mk = function (e) { return Object.assign({}, c, e); };
  [0, PI].forEach(function (a) { side(a, function () { PF = s.slope(mk({ X: o.X, xm: fx, zt: fz })); }); });
  [PI / 2, -PI / 2].forEach(function (a) { side(a, function () { PS = s.slope(mk({ X: o.Z, xm: fz, zt: fx, t0: tg })); }); });
  o.hipAt = function (t, sx, sz) { var x = fx(t), z = fz(t), q = Math.pow(x / o.X, o.lp) * t * t; return [sx * x, y(t) + o.lift * q, sz * z]; }; o.y = y; o.fx = fx; o.fz = fz; o.zAt = function (t) { return fz(t); };
  return o;
};
/* 마루(용마루·내림마루·추녀마루): 단면을 쌓은 기와 모양으로 */
C.ridge = function (path, w, h, o) { o = o || {}; var b0 = -h * .3; /* 지붕면과 벌어진 틈이 보이지 않게 아래로 조금 묻는다 */ var z = this.hi ? [[w * .62, b0], [w * .62, h * .18], [w * .46, h * .22], [w * .46, h * .72], [w * .6, h * .76], [w * .55, h * .86], [w * .28, h], [-w * .28, h], [-w * .55, h * .86], [-w * .6, h * .76], [-w * .46, h * .72], [-w * .46, h * .22], [-w * .62, h * .18], [-w * .62, b0]] : [[w * .5, b0], [w * .5, h * .8], [0, h], [-w * .5, h * .8], [-w * .5, b0]]; return this.sweep(z, path, o); };

/* ── 전시대 ── 땅 함수 f(x,z) → 높이. 가장자리는 잘린 지층과 검은 받침 */
C.plate = function (W, D, f, o) {
  o = o || {}; var s = this, n = this.q(o.n || 84, 40, 16), pw = o.round || 9, nm = this.name, gr = this.ground; this.ground = true;
  function pos(u, v) { u = u * 2 - 1; v = v * 2 - 1; var m = max(abs(u), abs(v)); if (m < 1e-6) return [0, 0]; var L = Math.pow(Math.pow(abs(u), pw) + Math.pow(abs(v), pw), 1 / pw), q = m / L; return [u * q * W, v * q * D]; }
  this.mat(o.mat || 'ground'); this.grid(n, n, function (u, v) { var p = pos(u, v); return [p[0], f(p[0], p[1]), p[1]]; }, { flip: 1, uv: o.uv || 'xz', tint: o.tint });
  var rim = [], i, m = this.q(o.n || 84, 40, 16); function add(u, v) { var p = pos(u, v); rim.push(p); } for (i = 0; i < m; i++) add(i / m, 1); for (i = 0; i < m; i++) add(1, 1 - i / m); for (i = 0; i < m; i++) add(1 - i / m, 0); for (i = 0; i < m; i++) add(0, i / m);
  var N = rim.length, low = o.low === undefined ? -W * .05 : o.low, S0 = W * .012, B = W * .085; this.mat('cut');
  this.grid(N, 3, function (u, v, i, j) { var p = rim[i % N], y = f(p[0], p[1]); return [p[0], lerp(low, y, v), p[1]]; }, { uv: function (p, i) { return [i * 2 * (W + D) * 2 / N, p[1]]; }, cu: 1 });
  var ring = function (pr, mt, col) { s.mat(mt).col(col || 1); s.grid(N, pr.length - 1, function (u, v, i, j) { var p = rim[i % N], a = rim[(i + N - 1) % N], b = rim[(i + 1) % N], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [p[0] - dz / l * pr[j][0], pr[j][1], p[1] + dx / l * pr[j][0]]; }, { uv: 'len', cu: 1 }); };
  ring([[S0 * .9, low - S0 * .7], [S0 * 1.1, low - S0 * .35], [S0 * .9, low], [0, low]], 'brass'); ring([[S0 * 2, low - B], [S0 * 2.4, low - B + S0], [S0 * 2.4, low - S0 * 1.3], [S0 * 1.9, low - S0 * .7], [S0 * .9, low - S0 * .7]], 'plinth');
  s.still(); this.bottom = low - B; this.ground = gr; this.t = [1, 1, 1]; this.plateR = hypot(W, D); return this.mat(nm);
};

/* ═════════ 2. 재질 그리기 (캔버스) ═════════ */
function Tex(THREE, N, aniso) { this.T = THREE; this.N = N; this.an = aniso; this.c = {}; }
var X = Tex.prototype;
/* 이어 붙여도 이음매가 없는 잡음 */
X.lay = function (f, seed, oct, gain) { var key = 'L' + f + '_' + seed + '_' + oct + '_' + (gain || .5); if (this.c[key]) return this.c[key]; var N = this.N, A = new Float32Array(N * N), amp = 1, tot = 0; gain = gain || .5;
  for (var o = 0; o < oct && f <= N / 2; o++) { var r = rng(seed * 131 + o * 17), G = new Float32Array(f * f); for (var i = 0; i < f * f; i++) G[i] = r(); var ix = new Int32Array(N), jx = new Int32Array(N), wx = new Float32Array(N); for (i = 0; i < N; i++) { var q = i * f / N, a = floor(q), t = q - a; ix[i] = a; jx[i] = (a + 1) % f; wx[i] = t * t * (3 - 2 * t); }
    for (var y = 0, k = 0; y < N; y++) { var r0 = ix[y] * f, r1 = jx[y] * f, v = wx[y]; for (var x = 0; x < N; x++, k++) { var u = wx[x], p = G[r0 + ix[x]], s = G[r1 + ix[x]]; p += (G[r0 + jx[x]] - p) * u; s += (G[r1 + jx[x]] - s) * u; A[k] += (p + (s - p) * v) * amp; } } tot += amp; amp *= gain; f *= 2; }
  for (i = 0; i < N * N; i++) A[i] = clamp((A[i] / tot - .5) * 1.7 + .5, 0, 1); return this.c[key] = A; };
/* 돌 쌓기: E = 줄눈까지 거리(px), I = 돌마다 다른 수 */
X.brick = function (rows, cols, seed, o) { o = o || {}; var N = this.N, E = new Float32Array(N * N), I = new Float32Array(N * N), J = new Float32Array(N * N), r = rng(seed), ys = [0], i, j, wob = this.lay(6, seed + 3, 4), wf = (o.wob || .6) * N / 512, tot = 0, hs = []; for (i = 0; i < rows; i++) { var hh = 1 + (r() - .5) * (o.rj || 0); hs.push(hh); tot += hh; } for (i = 0; i < rows; i++) ys.push(ys[i] + hs[i] / tot * N);
  var R = []; for (i = 0; i < rows; i++) { var xs = [], off = (i % 2 ? .5 : 0) + (o.cj ? (r() - .5) * .5 : 0); for (j = 0; j < cols; j++) xs.push([(j + off + (r() - .5) * (o.cj || 0)) * N / cols, r(), r()]); R.push(xs); }
  for (var y = 0, k = 0; y < N; y++) for (var x = 0; x < N; x++, k++) { var w = (wob[k] - .5) * wf * 9, yy = (y + w + N) % N, xx = x + w, ri = 0; while (ri < rows - 1 && yy >= ys[ri + 1]) ri++; var row = R[ri], best = null, dl = 1e9, dr = 1e9; for (j = 0; j < cols; j++) { var d = ((xx - row[j][0]) % N + N) % N; if (d < dl) { dl = d; best = row[j]; } dr = min(dr, N - d); } var e = min(dl, dr, yy - ys[ri], ys[ri + 1] - yy); E[k] = e * 512 / N; I[k] = best[1]; J[k] = best[2]; } return { E: E, I: I, J: J }; };
/* 불규칙한 돌(보로노이) */
X.cell = function (nx, ny, seed, jt) { var N = this.N, E = new Float32Array(N * N), I = new Float32Array(N * N), r = rng(seed), P = [], i; for (i = 0; i < nx * ny; i++) P.push([r() * jt + (1 - jt) * .5, r() * jt + (1 - jt) * .5, r()]); for (var y = 0, k = 0; y < N; y++) for (var x = 0; x < N; x++, k++) { var u = x * nx / N, v = y * ny / N, cu = floor(u), cv = floor(v), a = 9, b = 9, id = 0; for (var q = -1; q < 2; q++) for (var p = -1; p < 2; p++) { var c = ((cv + q + ny) % ny) * nx + (cu + p + (((cv + q + ny) % ny) % 2 ? 0 : 0) + nx) % nx, o = P[c], dx = cu + p + o[0] - u, dy = cv + q + o[1] - v, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = o[2]; } else if (d < b) b = d; } E[k] = (sqrt(b) - sqrt(a)) * 512 / max(nx, ny); I[k] = id; } return { E: E, I: I }; };
/* 높이·색·거칠기 → 캔버스 두 장 */
X.bake = function (name, fn, str) {
  var N = this.N, H = new Float32Array(N * N), T = this.T, mk = function () { var c = document.createElement('canvas'); c.width = c.height = N; return c; }, ca = mk(), cn = mk(), xa = ca.getContext('2d'), xn = cn.getContext('2d'), da = xa.createImageData(N, N), dn = xn.createImageData(N, N), A = da.data, M = dn.data, o = { h: 0, r: 0, g: 0, b: 0, q: .8 }, k, x, y;
  for (y = 0, k = 0; y < N; y++) for (x = 0; x < N; x++, k++) { fn(k, x / N, y / N, o); H[k] = o.h; A[k * 4] = o.r; A[k * 4 + 1] = o.g; A[k * 4 + 2] = o.b; A[k * 4 + 3] = 255; M[k * 4 + 2] = clamp(o.q, 0, 1) * 255; M[k * 4 + 3] = 255; }
  str = (str || 1) * N / 512 * 3; for (y = 0, k = 0; y < N; y++) for (x = 0; x < N; x++, k++) { var l = H[y * N + (x + N - 1) % N], r = H[y * N + (x + 1) % N], u = H[(y + N - 1) % N * N + x], d = H[(y + 1) % N * N + x], nx = (l - r) * str, ny = (d - u) * str, L = 1 / sqrt(nx * nx + ny * ny + 1); M[k * 4] = (nx * L * .5 + .5) * 255; M[k * 4 + 1] = (ny * L * .5 + .5) * 255; }
  xa.putImageData(da, 0, 0); xn.putImageData(dn, 0, 0); return { map: this.tx(ca, true), nr: this.tx(cn, false), name: name };
};
X.tx = function (c, srgb) { var T = this.T, t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = this.an; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
function mix3(o, a, b, t, m) { m = m === undefined ? 1 : m; o.r = lerp(a[0], b[0], t) * m; o.g = lerp(a[1], b[1], t) * m; o.b = lerp(a[2], b[2], t) * m; }
function tow(o, c, t) { o.r = lerp(o.r, c[0], t); o.g = lerp(o.g, c[1], t); o.b = lerp(o.b, c[2], t); }
/* 마름돌 벽: 여러 석재가 함께 쓴다 */
X.ashlar = function (name, p) {
  var a = this.lay(4, p.s, 6), b = this.lay(16, p.s + 1, 5), c = this.lay(64, p.s + 2, 3, .7), w = p.rows ? this.brick(p.rows, p.cols, p.s + 9, p) : null, pit = p.pit || 0, gp = p.gap || 3, N = this.N, pl = p.pit ? this.lay(24, p.s + 5, 4) : null;
  return this.bake(name, function (k, u, v, o) {
    var e = w ? ss(0, gp, w.E[k] - b[k] * gp * .5) : 1, I = w ? w.I[k] : .5, n = a[k] * .55 + b[k] * .45, h = (n - .5) * p.ro + (c[k] - .5) * p.gr, d = 1 + (I - .5) * p.vb + (c[k] - .5) * .2 + (b[k] - .5) * .22;
    mix3(o, p.c0, p.c1, clamp(n * .8 + (w ? w.J[k] * .35 : .1) , 0, 1), d); if (p.c2) tow(o, p.c2, ss(.62, .85, a[(k + 7777) % (N * N)]) * .6);
    var q = p.q + (c[k] - .5) * .18; if (pit) { var y = floor(v * N), x = floor(u * N), z = pl[(y * 2 % N) * N + (x >> 1)]; z = ss(.66, .8, z); h -= z * pit; var m = 1 - z * .26; o.r *= m; o.g *= m * .98; o.b *= m * .95; }
    if (w) { h += e * p.dp + (I - .5) * p.dp * .5 * e; var jt = lerp(p.jd || .55, 1, e); o.r *= jt; o.g *= jt; o.b *= jt; if (p.mc) tow(o, p.mc, (1 - e) * .8); var ed = (1 - ss(gp, gp * 3.2, w.E[k])) * e; d = 1 + ed * .1; o.r *= d; o.g *= d; o.b *= d; }
    o.h = h; o.q = q; }, p.str);
};
var DEF = {
  travertine: function (t) { return t.ashlar('travertine', { s: 11, rows: 5, cols: 3, rj: .25, cj: .35, gap: 3.4, dp: 1.1, ro: 1.1, gr: .7, pit: .9, vb: .2, c0: [176, 154, 122], c1: [226, 211, 182], c2: [152, 130, 102], q: .84 }); },
  limestone: function (t) { return t.ashlar('limestone', { s: 21, ro: 3.2, gr: 1.3, pit: 1.3, vb: 0, c0: [184, 158, 118], c1: [228, 206, 166], c2: [160, 132, 96], q: .92 }); },
  casing: function (t) { return t.ashlar('casing', { s: 23, rows: 8, cols: 5, rj: .3, cj: .4, gap: 2.2, dp: .8, ro: 1.2, gr: .6, vb: .16, c0: [196, 168, 124], c1: [232, 213, 172], q: .74 }); },
  marble: function (t) { var a = t.lay(3, 31, 6), b = t.lay(9, 32, 5), c = t.lay(64, 33, 3, .7), d = t.lay(5, 37, 6); return t.bake('marble', function (k, u, v, o) { var ve = 1 - abs(d[k] - .5) * 2; ve = ss(.9, 1, ve); mix3(o, [212, 198, 170], [246, 240, 226], clamp(a[k] * .7 + b[k] * .45, 0, 1), 1 + (c[k] - .5) * .1); tow(o, [150, 132, 108], ve * .22); tow(o, [196, 156, 106], ss(.62, .95, b[k]) * .2); var p = ss(.72, .86, c[k] * .6 + b[k] * .4); o.r *= 1 - p * .22; o.g *= 1 - p * .24; o.b *= 1 - p * .27; o.h = (b[k] - .5) * 1.1 + (c[k] - .5) * .55 - p * 1.2; o.q = .56 + b[k] * .2 + p * .2; }, .8); },
  marbleWall: function (t) { return t.ashlar('marbleWall', { s: 35, rows: 4, cols: 2, cj: .15, gap: 2.2, dp: .9, ro: .9, gr: .5, vb: .12, c0: [212, 198, 170], c1: [244, 237, 221], c2: [196, 164, 120], q: .62 }); },
  whiteMarble: function (t) { var a = t.lay(3, 41, 6), b = t.lay(12, 42, 5), c = t.lay(64, 43, 3, .7), s = t.lay(5, 47, 4); return t.bake('whiteMarble', function (k, u, v, o) { mix3(o, [196, 192, 182], [240, 238, 231], clamp(a[k] * .55 + b[k] * .5, 0, 1), 1 + (c[k] - .5) * .08); tow(o, [150, 146, 134], ss(.6, .9, s[k]) * .25); o.h = (b[k] - .5) * .9 + (c[k] - .5) * .5; o.q = .55 + b[k] * .25; }, .7); },
  granite: function (t) { var a = t.lay(4, 51, 5), c = t.lay(128, 52, 2, .8), d = t.lay(90, 54, 2, .8), w = t.brick(4, 3, 57, { rj: .25, cj: .35 }); return t.bake('granite', function (k, u, v, o) { var e = ss(0, 3, w.E[k]), g = c[k] > .66 ? .22 : 0, m = d[k] > .7 ? -.2 : 0; mix3(o, [150, 143, 130], [205, 198, 183], a[k], (1 + g + m + (w.I[k] - .5) * .2) * lerp(.55, 1, e)); o.h = (c[k] - .5) * .9 + e * 1.1 + (a[k] - .5) * .8; o.q = .8; }, .8); },
  rose: function (t) { var a = t.lay(3, 61, 6), b = t.lay(10, 62, 5), c = t.lay(64, 63, 3, .7), N = t.N; return t.bake('rose', function (k, u, v, o) { var w = v + (a[k] - .5) * .09 + (b[k] - .5) * .02, s = .5 + .5 * sin(w * PI * 2 * 5), s2 = .5 + .5 * sin(w * PI * 2 * 13 + 2), s3 = .5 + .5 * sin(w * PI * 2 * 29); mix3(o, [176, 116, 92], [216, 160, 130], clamp(s * .4 + s2 * .25 + a[k] * .35, 0, 1), 1 + (c[k] - .5) * .18); tow(o, [150, 96, 90], ss(.72, .95, s2) * .3); tow(o, [230, 196, 168], ss(.8, .98, s) * .28); var p = ss(.62, .8, b[k]) * ss(.3, .7, s3); o.h = s3 * .55 + (b[k] - .5) * 1.8 + (c[k] - .5) * .9 - p * 1.3; o.r *= 1 - p * .2; o.g *= 1 - p * .24; o.b *= 1 - p * .24; o.q = .88 - s * .06; }, 1); },
  angkor: function (t) { var l = t.lay(14, 79, 5), T = t.ashlar('angkor', { s: 71, rows: 6, cols: 4, rj: .2, cj: .3, gap: 3.6, dp: 1.5, ro: 2, gr: 1.1, pit: .7, vb: .3, c0: [118, 108, 92], c1: [188, 175, 148], c2: [80, 76, 68], q: .9, str: 1.1 }); return T; },
  inca: function (t) { var w = t.cell(6, 9, 83, .82), a = t.lay(5, 84, 5), b = t.lay(24, 85, 4), c = t.lay(128, 86, 2, .8), l = t.lay(18, 87, 4); return t.bake('inca', function (k, u, v, o) { var e = ss(1, 9, w.E[k]), f = ss(.5, 4, w.E[k]); mix3(o, [120, 116, 106], [196, 190, 174], clamp(w.I[k] * .7 + a[k] * .35, 0, 1), (1 + (c[k] - .5) * .25) * lerp(.36, 1, f)); tow(o, [214, 208, 182], ss(.66, .8, l[k]) * .45 * f); tow(o, [84, 92, 58], ss(.62, .85, a[k]) * (1 - e) * .7); o.h = e * 2.4 + (b[k] - .5) * 1 + (c[k] - .5) * .5; o.q = .88; }, 1); },
  drystone: function (t) { var w = t.cell(9, 15, 93, .95), a = t.lay(4, 94, 5), b = t.lay(28, 95, 4), l = t.lay(12, 97, 4); return t.bake('drystone', function (k, u, v, o) { var e = ss(0, 10, w.E[k]), f = ss(0, 5, w.E[k]); mix3(o, [104, 99, 86], [182, 173, 152], clamp(w.I[k] * .8 + b[k] * .25, 0, 1), lerp(.3, 1, f)); tow(o, [88, 104, 54], ss(.5, .8, l[k]) * .5); o.h = e * 3 + (b[k] - .5) * 1.1; o.q = .92; }, 1); },
  brick: function (t) { return t.ashlar('brick', { s: 101, rows: 14, cols: 5, gap: 2.6, dp: 1, ro: .9, gr: .9, wob: .35, vb: .36, c0: [108, 101, 91], c1: [160, 149, 131], c2: [84, 80, 74], mc: [150, 142, 126], jd: .85, q: .9 }); },
  lutetian: function (t) { return t.ashlar('lutetian', { s: 111, rows: 7, cols: 4, rj: .15, cj: .3, gap: 2.2, dp: .8, ro: .9, gr: .6, vb: .17, c0: [176, 158, 126], c1: [226, 212, 182], c2: [142, 126, 102], q: .84 }); },
  statuary: function (t) { return t.ashlar('statuary', { s: 117, ro: 2.1, gr: .9, vb: 0, c0: [170, 152, 122], c1: [224, 210, 180], c2: [126, 112, 92], q: .84 }); },
  /* 기와: 한 장에 8골 × 8줄 */
  tile: function (t, pal, nm, q) { var a = t.lay(6, 121, 5), b = t.lay(40, 122, 3), r = rng(5), I = []; for (var i = 0; i < 128; i++) I.push(r()); return t.bake(nm, function (k, u, v, o) { var x = u * 8, y = v * 12, cx = floor(x), fx = x - cx - .5, rd = abs(fx) < .27, h, id; if (rd) { h = sqrt(1 - (fx / .27) * (fx / .27)) * 7; var yy = y * .75, f = yy - floor(yy); h += f * 1.1; id = I[(cx * 13 + floor(yy) * 7) % 128]; h -= (f < .07 ? 1.6 : 0); } else { var g = abs(fx) - .5; f = y - floor(y); h = g * g * 26 + f * 2.4 - 2; id = I[(cx * 17 + floor(y) * 5 + 3) % 128]; } var d = (1 + (id - .5) * .42 + (b[k] - .5) * .25) * (rd ? 1 : .62) * (f < .09 ? .55 : 1); mix3(o, pal[0], pal[1], clamp(a[k] * .6 + id * .4, 0, 1), d); tow(o, pal[2], ss(.66, .88, a[k]) * .5); o.h = h * .62 + (b[k] - .5) * .5; o.q = q + (b[k] - .5) * .2 + (f < .09 ? .2 : 0); }, 1); },
  giwa: function (t) { return DEF.tile(t, [[58, 62, 66], [112, 114, 114], [92, 96, 84]], 'giwa', .7); },
  glaze: function (t) { return DEF.tile(t, [[176, 106, 18], [232, 166, 46], [120, 84, 34]], 'glaze', .3); },
  paint: function (t) { var a = t.lay(5, 131, 5), b = t.lay(64, 132, 3, .7), N = t.N, g = t.lay(32, 133, 3); return t.bake('paint', function (k, u, v, o) { var y = floor(v * N), x = floor(u * N), w = g[floor(y / 12) * N + x], m = .8 + a[k] * .2 + (w - .5) * .14, c = ss(.8, .9, b[k] * .5 + a[k] * .5); m *= 1 - c * .3; o.r = o.g = o.b = 225 * m; o.h = (w - .5) * 1 - c * .8; o.q = .5 + (w - .5) * .3 + c * .3; }, .7); },
  plaster: function (t) { var a = t.lay(3, 141, 6), b = t.lay(40, 142, 4); return t.bake('plaster', function (k, u, v, o) { mix3(o, [206, 200, 186], [240, 236, 226], a[k], 1 + (b[k] - .5) * .1); o.h = (b[k] - .5) * .9; o.q = .88; }, .7); },
  lead: function (t) { var a = t.lay(4, 151, 6), b = t.lay(32, 152, 4); return t.bake('lead', function (k, u, v, o) { var x = (u * 6) % 1, y = (v * 3 + floor(u * 6) * .5) % 1, s = ss(.04, .012, abs(x - .5)) , j = ss(.014, .004, abs(y - .5)); mix3(o, [78, 88, 94], [136, 146, 150], clamp(a[k] * .9 + (b[k] - .5) * .4, 0, 1), 1 + s * .18 - j * .35); tow(o, [170, 178, 176], ss(.7, .9, a[(k + 999) % a.length]) * .4); o.h = s * 3.4 - j * 1.4 + (b[k] - .5) * .8; o.q = .5 + a[k] * .2; }, 1); },
  sand: function (t) { var a = t.lay(4, 161, 6), b = t.lay(32, 162, 4), c = t.lay(128, 163, 2, .8); return t.bake('sand', function (k, u, v, o) { var rp = sin((v + (a[k] - .5) * .12) * PI * 2 * 22) * .5 + .5, p = c[k] > .8 ? 1 : 0; mix3(o, [186, 150, 102], [226, 194, 144], clamp(a[k] * .6 + rp * .14 + b[k] * .25, 0, 1), 1 - p * .22); o.h = rp * .55 + (b[k] - .5) * 1.5 + p * .8; o.q = .95; }, .8); },
  grass: function (t) { var a = t.lay(4, 171, 6), b = t.lay(48, 172, 3, .75), c = t.lay(128, 173, 2, .8), d = t.lay(7, 175, 5); return t.bake('grass', function (k, u, v, o) { var n = clamp(b[k] * .5 + c[k] * .5, 0, 1); mix3(o, [52, 64, 26], [134, 142, 68], clamp(n * .75 + a[k] * .3, 0, 1), .75 + n * .5); tow(o, [158, 136, 92], ss(.66, .84, d[k]) * .7); o.h = n * 3.4 + (a[k] - .5); o.q = .95; }, .9); },
  paving: function (t) { return t.ashlar('paving', { s: 181, rows: 6, cols: 6, rj: .3, cj: .35, gap: 3, dp: 1, ro: 1.1, gr: .8, vb: .24, c0: [142, 130, 110], c1: [196, 184, 160], c2: [112, 104, 88], q: .84 }); },
  slab: function (t) { var w = t.cell(7, 7, 187, .75), a = t.lay(5, 188, 5), c = t.lay(100, 189, 2, .8); return t.bake('slab', function (k, u, v, o) { var e = ss(.5, 5, w.E[k]); mix3(o, [140, 132, 116], [200, 192, 174], clamp(w.I[k] * .6 + a[k] * .4, 0, 1), (1 + (c[k] - .5) * .24) * lerp(.5, 1, e)); tow(o, [110, 112, 70], (1 - e) * .4); o.h = e * 1.5 + (c[k] - .5) * .8 + (w.I[k] - .5) * .8; o.q = .84; }, .9); },
  cliff: function (t) { var a = t.lay(3, 191, 7), b = t.lay(10, 192, 6), c = t.lay(64, 193, 3, .7), e1 = t.lay(5, 195, 6), e2 = t.lay(7, 196, 5); return t.bake('cliff', function (k, u, v, o) { var cr = min(ss(0, .022, abs(e1[k] - .5)), ss(0, .016, abs(e2[k] - .46)) * .5 + .5); mix3(o, [96, 90, 78], [172, 162, 142], clamp(a[k] * .6 + b[k] * .45, 0, 1), (1 + (c[k] - .5) * .26) * lerp(.7, 1, cr)); tow(o, [96, 100, 62], ss(.6, .85, a[(k + 4444) % a.length]) * .4); o.h = (b[k] - .5) * 5 + (a[k] - .5) * 5 + (c[k] - .5) * .9 + cr * 1.1; o.q = .92; }, 1); },
  cut: function (t) { var a = t.lay(3, 201, 6), b = t.lay(20, 202, 5), c = t.lay(80, 203, 3, .7); return t.bake('cut', function (k, u, v, o) { var w = v * 6 + (a[k] - .5) * 1.1, s = .5 + .5 * sin(w * PI * 2), s2 = .5 + .5 * sin(v * PI * 2 * 17 + a[k] * 6), p = ss(.66, .76, b[k]); mix3(o, [74, 58, 43], [128, 104, 77], clamp(s * .6 + s2 * .2 + b[k] * .2, 0, 1), 1 + (c[k] - .5) * .3); tow(o, [176, 162, 138], p * .6); o.h = s2 * .5 + p * 1.8 + (c[k] - .5) * 1.1; o.q = .95; }, 1); },
  wood: function (t) { var a = t.lay(3, 211, 5), b = t.lay(128, 212, 2, .7), N = t.N; return t.bake('wood', function (k, u, v, o) { var y = floor(v * N), x = floor(u * N), g = b[y * N + (x >> 5)], r = .5 + .5 * sin((v * 9 + a[y * N + (x >> 2)] * 2.4) * PI * 2); mix3(o, [34, 21, 14], [70, 44, 28], clamp(r * .5 + g * .5, 0, 1)); o.h = (g - .5) * .7; o.q = .36 + g * .16; }, .5); },
  metal: function (t) { var a = t.lay(5, 221, 5), b = t.lay(64, 222, 3); return t.bake('metal', function (k, u, v, o) { var m = 205 + (a[k] - .5) * 60; o.r = o.g = o.b = m; o.h = (b[k] - .5) * .5; o.q = .34 + a[k] * .26; }, .6); },
  water: function (t) { var a = t.lay(6, 231, 5), b = t.lay(24, 232, 4); return t.bake('water', function (k, u, v, o) { mix3(o, [18, 34, 30], [34, 52, 42], a[k]); o.h = (a[k] - .5) * 2 + (b[k] - .5) * .8; o.q = .05 + b[k] * .04; }, .22); },
  /* 창호(꽃살): 붉은 살과 한지 */
  lattice: function (t) { return DEF._lat(t, 'lattice', [112, 28, 20], [148, 40, 28], [136, 40, 28], [176, 70, 42]); },
  latticeKr: function (t) { return DEF._lat(t, 'latticeKr', [44, 92, 78], [64, 118, 98], [104, 118, 92], [136, 146, 112]); },
  _lat: function (t, nm, A, B, C2, D2) { var b = t.lay(32, 241, 4), c = t.lay(5, 242, 4); return t.bake(nm, function (k, u, v, o) { var fx = u * 2 % 1, fy = v, fr = fx < .07 || fx > .93 || fy < .03 || fy > .97 || (fy > .655 && fy < .69), pn = fy > .69, g, h; if (fr) { mix3(o, A, B, c[k]); o.h = 3; o.q = .5; return; } if (pn) { var px = abs(fx - .5), py = abs(fy - .83), q = px < .33 && py < .1; mix3(o, A, B, c[k], q ? 1.1 : .9); if (q && Math.hypot((fx - .5) * 1.1, (fy - .83) * 1.6) < .12) { tow(o, [206, 158, 62], .85); o.h = 3; } else o.h = q ? 2 : 1; o.q = .5; return; } var s = 13, a = (fx * s + fy * s * 2) % 1, d = ((fx * s - fy * s * 2) % 1 + 1) % 1, e = fx * s % 1; g = a < .24 || d < .24 || e < .18; if (g) { mix3(o, C2, D2, c[k]); o.h = 2; o.q = .55; } else { mix3(o, [172, 150, 112], [214, 192, 150], b[k]); o.h = 0; o.q = .9; } }, 1); },
  /* 단청·채화: 부재에 입히는 무늬 띠 */
  dancheong: function (t) { return DEF._dan(t, 'dancheong', [[38, 104, 84], [176, 58, 40], [226, 212, 180], [40, 78, 128], [214, 158, 60]]); },
  hexi: function (t) { return DEF._dan(t, 'hexi', [[26, 78, 132], [30, 110, 92], [224, 176, 70], [20, 58, 104], [240, 206, 110]]); },
  _dan: function (t, nm, P) { var b = t.lay(48, 251, 3), a = t.lay(5, 252, 4); return t.bake(nm, function (k, u, v, o) { var x = u * 4 % 1, id = floor(u * 4), y = v * 2 % 1, c, X = abs(x - .5) * 2, Y = abs(y - .5) * 2, r = hypot(X * 1.05, Y), h = 0; if (Y > .9) { c = P[2]; h = .6; } else if (Y > .8) { c = P[3]; } else if (X > .82) { var s = floor((X - .82) / .045); c = [P[2], P[1], P[4], P[0]][s % 4]; h = .4; } else { var an = Math.atan2(y - .5, x - .5), pet = .52 + .13 * cos(an * 8); if (r < .15) { c = P[4]; h = 1; } else if (r < .24) c = P[1]; else if (r < pet) { c = id % 2 ? P[3] : P[1]; h = .6; if (r > pet - .07) c = P[2]; } else if (r < pet + .09) c = P[4]; else c = nm === 'hexi' && id % 2 ? P[1] : P[0]; } o.r = c[0]; o.g = c[1]; o.b = c[2]; var m = .8 + a[k] * .25 + (b[k] - .5) * .2; o.r *= m; o.g *= m; o.b *= m; o.h = h; o.q = .6; }, .6); },
  /* 장미창: 방사형 색유리 */
  glass: function (t) { var b = t.lay(20, 261, 4), r = rng(9), I = []; for (var i = 0; i < 512; i++) I.push(r()); var P = [[28, 48, 150], [160, 24, 40], [70, 28, 130], [20, 96, 150], [190, 120, 30], [36, 110, 70]]; return t.bake('glass', function (k, u, v, o) { var x = u * 2 - 1, y = v * 2 - 1, R = hypot(x, y), a = Math.atan2(y, x) / PI / 2 + .5, ring = floor(R * 11), n = [1, 12, 12, 24, 24, 24, 48, 48, 48, 48, 48, 48, 48][min(12, ring)], s = max(0, min(n - 1, floor(a * n))), fr = R * 11 - ring, fa = a * n - s, e = min(fr, 1 - fr, min(fa, 1 - fa) * R * 11 * 6.28 / n), id = I[(ring * 53 + s * 7) % 512], c = P[floor(id * 6 * .999)], l = ss(.06, .14, e), m = (.5 + b[k] * .9) * l; if (id > .82) m *= 1.5; o.r = c[0] * m; o.g = c[1] * m; o.b = c[2] * m; o.h = (1 - l) * 2; o.q = lerp(.7, .18, l); }, .8); }
};
X.plaque = function (tx, bg, fg, vert) { var N = this.N, c = document.createElement('canvas'), n = tx.length, t = this; c.width = vert ? N / 2 : N; c.height = vert ? N : N * .4; var x = c.getContext('2d'), w = c.width, h = c.height; x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = N * .012; x.strokeRect(w * .03, h * .03, w * .94, h * .94); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; var z = vert ? h / n * .86 : h * .74; x.font = '700 ' + z + 'px "Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Songti SC","Noto Serif KR",serif'; for (var i = 0; i < n; i++) x.fillText(tx[i], vert ? w / 2 : w * (.5 + (i - (n - 1) / 2) * .3), vert ? h * (.5 + (i - (n - 1) / 2) * .3) : h * .53); var d = document.createElement('canvas'); d.width = d.height = 4; var y = d.getContext('2d'); y.fillStyle = 'rgb(128,128,110)'; y.fillRect(0, 0, 4, 4); return { map: t.tx(c, true), nr: t.tx(d, false) }; };
X.get = function (n) { return this.c[n] || (this.c[n] = DEF[n](this)); };
X.leaf = function () { if (this.c.leafT) return this.c.leafT; var S = 512, c = document.createElement('canvas'), r = rng(77); c.width = c.height = S; var x = c.getContext('2d'); for (var q = 0; q < 4; q++) { var ox = q % 2 * 256 + 128, oy = (q >> 1) * 256 + 128; for (var b = 0; b < 15; b++) { var ba = r() * 6.283, bl = 50 + r() * 66, bx = 0, by = 0; for (var i = 0; i < 26; i++) { var f = (i + r()) / 26; bx = cos(ba + f * .6) * bl * f; by = sin(ba + f * .6) * bl * f; for (var z = 0; z < 5; z++) { var l = 4 + r() * 4.5, w = 120 + r() * 115, sa = ba + (z ? 1 : -1) * (.5 + r() * .7); x.save(); var sp = (r() - .5) * 26, sq = (r() - .5) * 26; x.translate(ox + bx + cos(sa) * l + sp, oy + by + sin(sa) * l + sq); x.rotate(sa); x.fillStyle = 'rgb(' + [w * .50, w * .565, w * .30].map(floor) + ')'; x.beginPath(); x.ellipse(0, 0, l, l * .34, 0, 0, 6.3); x.fill(); x.restore(); } } } } return this.c.leafT = this.tx(c, true); };
/* 큰 얼룩·빗물 자국·이끼 자리를 정하는 잡음 한 장 (RGB) */
X.macro = function () { if (this.c.macro) return this.c.macro; var N = this.N, a = this.lay(4, 301, 6), b = this.lay(8, 302, 6), d = this.lay(6, 303, 6), c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), I = g.createImageData(N, N), D = I.data; for (var k = 0; k < N * N; k++) { D[k * 4] = a[k] * 255; D[k * 4 + 1] = b[k] * 255; D[k * 4 + 2] = d[k] * 255; D[k * 4 + 3] = 255; } g.putImageData(I, 0, 0); return this.c.macro = this.tx(c, false); };

/* 재질 표. tile = 무늬 한 장이 덮는 실제 거리(m). 유적마다 덮어쓴다 */
var MATS = {
  stone: { tex: 'limestone', tile: 6 }, ground: { tex: 'sand', tile: 12, streak: 0 }, /* 받침의 옆면은 늘 가장 바깥이라 그늘(ao)이 없다. 격자 밖을 읽어 새까맣게 되던 것을 막는다 */ cut: { tex: 'cut', tile: 15, streak: 0, v: .2, ao: 0 }, plinth: { tex: 'wood', tile: 20, streak: 0, dirt: 0, v: .05, n: .6, ao: 0 }, brass: { tex: 'metal', tile: 8, metal: .9, color: [.85, .6, .28], streak: 0, dirt: 0, v: .05, ao: 0 },
  bronze: { tex: 'metal', tile: 2, metal: .7, color: [.3, .24, .17], streak: 0, v: .1 }, gold: { tex: 'metal', tile: 2, metal: .9, color: [1, .72, .28], streak: 0, dirt: .3 }, bark: { tex: 'wood', tile: 2, streak: 0, color: [2.2, 2, 1.8] }, dark: { tex: 'paint', tile: 4, color: [.05, .042, .036], streak: 0 }, paint: { tex: 'paint', tile: 3, v: .18, streak: .25 },
  giwa: { tex: 'giwa', tile: 1, mac: 9, streak: .15 }, glaze: { tex: 'glaze', tile: 1, mac: 9, streak: .1, env: 1.25 }, lattice: { tex: 'lattice', tile: 1, streak: 0, v: .05, glow: .5 }, dancheong: { tex: 'dancheong', tile: 1, streak: 0, v: .08 }, hexi: { tex: 'hexi', tile: 1, streak: 0, v: .08 },
  water: { tex: 'water', tile: 14, streak: 0, dirt: 0, v: 0, env: 1.6 }, leaf: { leaf: 1 }
};
AAA.MATS = MATS; AAA.DEF = DEF;

/* ═════════ 3. 3D 격자: 접지 AO + 횃불 ═════════ */
function volume(THREE, g, res) {
  var lo = g.min.slice(), hi = g.max.slice(), d = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], cell = max(d[0], d[1], d[2]) / res, i, j, k; while ((d[0] / cell + 8) * (d[1] / cell + 8) * (d[2] / cell + 8) > 1.5e6) cell *= 1.05;
  lo = [lo[0] - cell * 4, lo[1] - cell * 2, lo[2] - cell * 4]; var n = [0, 1, 2].map(function (a) { return Math.ceil((hi[a] + cell * 4 - lo[a]) / cell); }), nx = n[0], ny = n[1], nz = n[2], sz = nx * ny, V = new Uint8Array(sz * nz), ic = 1 / cell;
  Object.keys(g.B).forEach(function (m) { if (/leaf|brass|plinth|cut/.test(m)) return; var b = g.B[m], P = b.p, I = b.i; for (var t = 0; t < b.ni; t += 3) { var A = I[t] * 3, B = I[t + 1] * 3, D = I[t + 2] * 3, ax = (P[A] - lo[0]) * ic, ay = (P[A + 1] - lo[1]) * ic, az = (P[A + 2] - lo[2]) * ic, ux = (P[B] - P[A]) * ic, uy = (P[B + 1] - P[A + 1]) * ic, uz = (P[B + 2] - P[A + 2]) * ic, vx = (P[D] - P[A]) * ic, vy = (P[D + 1] - P[A + 1]) * ic, vz = (P[D + 2] - P[A + 2]) * ic, s = min(600, Math.ceil(max(hypot(ux, uy, uz), hypot(vx, vy, vz), hypot(ux - vx, uy - vy, uz - vz)) * 1.5) + 1);
    for (var p = 0; p <= s; p++) for (var q = 0; q <= s - p; q++) { var e = p / s, f = q / s, x = ax + ux * e + vx * f | 0, y = ay + uy * e + vy * f, z = az + uz * e + vz * f | 0; if (y < 0) y = 0; y |= 0; if (x >= 0 && x < nx && y < ny && z >= 0 && z < nz) V[x + y * nx + z * sz] = 255; } } });
  /* 위에서 물을 부어 닿지 않는 곳(속, 땅 밑)은 꽉 찬 것으로 */
  var W = new Uint8Array(V.length), st = new Int32Array(V.length), sp = 0; for (k = 0; k < nz; k++) for (i = 0; i < nx; i++) { j = i + (ny - 1) * nx + k * sz; if (!V[j]) { W[j] = 1; st[sp++] = j; } }
  while (sp) { var c = st[--sp], x = c % nx, r = (c - x) / nx, y = r % ny, z = (r - y) / ny, h; if (x > 0 && !V[h = c - 1] && !W[h]) { W[h] = 1; st[sp++] = h; } if (x < nx - 1 && !V[h = c + 1] && !W[h]) { W[h] = 1; st[sp++] = h; } if (y > 0 && !V[h = c - nx] && !W[h]) { W[h] = 1; st[sp++] = h; } if (y < ny - 1 && !V[h = c + nx] && !W[h]) { W[h] = 1; st[sp++] = h; } if (z > 0 && !V[h = c - sz] && !W[h]) { W[h] = 1; st[sp++] = h; } if (z < nz - 1 && !V[h = c + sz] && !W[h]) { W[h] = 1; st[sp++] = h; } }
  for (i = 0; i < V.length; i++) if (!W[i]) V[i] = 255;
  function t3(a, x, y, z, rg, mip) { var t = new THREE.Data3DTexture(a, x, y, z); t.format = rg ? THREE.RGBAFormat : THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = !!mip; t.unpackAlignment = 1; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; }
  /* 횃불: 반 해상도. 거리 감쇠 × 격자 그림자, 방향은 가중 평균 */
  var hx = (nx >> 1) + 1, hy = (ny >> 1) + 1, hz = (nz >> 1) + 1, F = new Float32Array(hx * hy * hz * 4), hc = cell * 2;
  g.lights.forEach(function (L) { var px = (L.p[0] - lo[0]) / hc, py = (L.p[1] - lo[1]) / hc, pz = (L.p[2] - lo[2]) / hc, R = L.r / hc, r0 = L.r * .22, x0 = max(0, floor(px - R)), x1 = min(hx - 1, px + R), y0 = max(0, floor(py - R)), y1 = min(hy - 1, py + R), z0 = max(0, floor(pz - R)), z1 = min(hz - 1, pz + R);
    for (var z = z0; z <= z1; z++) for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var dx = px - x - .5, dy = py - y - .5, dz = pz - z - .5, q = hypot(dx, dy, dz); if (q >= R) continue; var d = q * hc, a = 1 - q / R; a = a * a * L.i * r0 * r0 / (d * d + r0 * r0); if (a < .004) continue; var s = min(10, floor(q * 2) - 3), tr = 1; for (var e = 1; e <= s; e++) { var f = (e + 1) / (s + 3), vx = (x + .5 + dx * f) * 2 | 0, vy = (y + .5 + dy * f) * 2 | 0, vz = (z + .5 + dz * f) * 2 | 0; if (V[vx + vy * nx + vz * sz]) { tr *= .42; if (tr < .05) break; } } if (tr < .05) continue; a *= tr; var o = (x + y * hx + z * hx * hy) * 4; q = q || 1; F[o] += dx / q * a; F[o + 1] += dy / q * a; F[o + 2] += dz / q * a; F[o + 3] += a; } });
  var Q = new Uint8Array(F.length); for (i = 0; i < F.length; i += 4) { var l = hypot(F[i], F[i + 1], F[i + 2]) || 1; Q[i] = (F[i] / l * .5 + .5) * 255; Q[i + 1] = (F[i + 1] / l * .5 + .5) * 255; Q[i + 2] = (F[i + 2] / l * .5 + .5) * 255; Q[i + 3] = min(255, sqrt(F[i + 3] / 2) * 255); }
  return { vol: t3(V, nx, ny, nz, false, true), tor: t3(Q, hx, hy, hz, true, false), min: lo, inv: [1 / (nx * cell), 1 / (ny * cell), 1 / (nz * cell)], tinv: [1 / (hx * hc), 1 / (hy * hc), 1 / (hz * hc)], cell: cell, n: n };
}

/* ═════════ 4. 재질 셰이더 (MeshStandardMaterial 에 끼워 넣기) ═════════ */
var VTX = 'attribute vec4 aTint; varying vec4 vTint; varying vec3 vL; varying vec3 vNL;\n';
var FRG = ['uniform sampler2D tNR,tMac; uniform sampler3D tVol,tTor; uniform vec3 uMin,uInv,uTInv,uTorCol,uMossC,uStainC; uniform float uCell,uTorch,uN,uVar,uStreak,uDirt,uMoss,uDust,uMk,uGlow,uAO; uniform vec3 uDustC; uniform mat3 normalMatrix;',
  'varying vec4 vTint; varying vec3 vL; varying vec3 vNL; float aaAO; vec3 aaNR; float aaMoss;',
  'float aaOcc(vec3 p,float l){return textureLod(tVol,(p-uMin)*uInv,l).r;}',
  'float aaVol(vec3 p,vec3 n){float c=uCell;float o=aaOcc(p+n*c*1.5,0.)*.26+aaOcc(p+n*c*3.2,1.)*.30+aaOcc(p+n*c*6.5,2.)*.30+aaOcc(p+(n*.75+vec3(0.,.66,0.))*c*14.,3.)*.34;return clamp(1.-o*1.05,0.,1.);}\n'].join('\n');
var F_MAP = ['#ifdef USE_MAP', 'vec4 aaT=texture2D(map,vMapUv); diffuseColor.rgb*=aaT.rgb; diffuseColor.a*=aaT.a;', '#endif', 'aaNR=texture2D(tNR,vMapUv).rgb; vec3 aaN=normalize(vNL);', '#ifdef DOUBLE_SIDED', 'if(!gl_FrontFacing)aaN=-aaN;', '#endif',
  'aaAO=mix(1.,aaVol(vL,aaN),uAO)*vTint.a; diffuseColor.rgb*=vTint.rgb*1.992;',
  'vec3 aaM=texture2D(tMac,vMapUv*uMk).rgb; float aaS=texture2D(tMac,vec2(vMapUv.x*uMk*2.7+.37,vMapUv.y*uMk*.34)).g; float aaUp=max(aaN.y,0.); diffuseColor.rgb*=1.+(aaM.r-.5)*2.*uVar;',
  'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uStainC,smoothstep(.5,.82,aaS)*uStreak*(1.-aaUp)); diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.50,.43,.36),vec3(1.),smoothstep(.05,.85,aaAO)),uDirt);',
  'aaMoss=smoothstep(.52,.74,aaM.b+aaUp*.17+(1.-aaAO)*.22-(1.-uMoss)*.5)*step(.001,uMoss); diffuseColor.rgb=mix(diffuseColor.rgb,uMossC*(.45+1.1*aaT.g),aaMoss*.82);',
  'float aaD=uDust*smoothstep(.55,.95,aaUp)*(.4+.6*aaM.g); diffuseColor.rgb=mix(diffuseColor.rgb,uDustC*(.7+.5*aaT.g),aaD);'].join('\n');
var F_NRM = ['{ vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition); vec2 s0=dFdx(vMapUv),s1=dFdy(vMapUv); vec3 a=cross(q1,normal),b=cross(normal,q0); vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float dt=max(dot(T,T),dot(B,B)); float sc=dt==0.?0.:inversesqrt(dt);',
  'vec2 xy=(aaNR.xy*2.-1.)*uN*(1.-aaMoss*.4); vec3 m=vec3(xy,sqrt(max(.05,1.-dot(xy,xy)))); normal=normalize(-T*sc*m.x-B*sc*m.y+normal*m.z); }'].join('\n');
var F_AO = ['reflectedLight.indirectDiffuse*=aaAO*(.35+.65*aaAO); reflectedLight.indirectSpecular*=clamp(pow(max(dot(normal,geometryViewDir),0.)+aaAO,exp2(-16.*material.roughness-1.))-1.+aaAO,0.,1.); reflectedLight.directDiffuse*=mix(.62,1.,vTint.a)*mix(.8,1.,aaAO);',
  'if(uTorch>.001){ vec4 t=texture(tTor,(vL+aaN*uCell*1.4-uMin)*uTInv); vec3 L=normalize(normalMatrix*(t.rgb*2.-1.)+1e-4); float I=t.a*t.a*2.*uTorch; float nl=max(0.,dot(normal,L)*.8+.2); vec3 H=normalize(L+geometryViewDir); float sp=pow(max(0.,dot(normal,H)),mix(60.,6.,material.roughness))*(1.-material.roughness)*.8; reflectedLight.directDiffuse+=uTorCol*I*(nl*diffuseColor.rgb+sp)*mix(.6,1.,aaAO)*vTint.a; }'].join('\n');

function Pack(THREE, o) {
  o = o || {}; this.T = THREE; this.o = o; this.hq = o.quality !== 'mobile'; this.tex = new Tex(THREE, o.texSize || (this.hq ? 512 : 512), o.anisotropy || (this.hq ? 8 : 4)); this.time = { value: 0 }; this.torch = { value: 0 }; this.torCol = { value: new THREE.Color(1, .5, .17) }; this.cache = {}; this.mats = [];
}
var K = Pack.prototype;
K.material = function (def, vol) {
  var T = this.T, s = this; if (def.leaf) { var l = new T.MeshStandardMaterial({ map: this.tex.leaf(), alphaTest: .5, side: T.DoubleSide, roughness: .92 }); l.onBeforeCompile = function (h) { h.uniforms.uTorch = s.torch; h.vertexShader = 'attribute vec4 aTint; varying vec3 vTc;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTc=aTint.rgb*1.992;'); h.fragmentShader = 'varying vec3 vTc;\n' + h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vTc;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>', 'diffuseColor.a=(diffuseColor.a-.45)/max(fwidth(diffuseColor.a),.0001)+.5; if(diffuseColor.a<.5)discard; diffuseColor.a=1.;'); }; l.customProgramCacheKey = function () { return 'usn-aaa-leaf'; }; this.mats.push(l); return l; }
  var t = def.text ? this.tex.plaque(def.text, def.bg, def.fg, def.vert) : this.tex.get(def.tex), c = def.color || [1, 1, 1], V3 = function (a) { return new T.Vector3(a[0], a[1], a[2]); }, m = new T.MeshStandardMaterial({ map: t.map, metalness: def.metal || 0, roughness: def.rough || 1, side: def.two ? T.DoubleSide : T.FrontSide }); m.color.setRGB(c[0], c[1], c[2]); m.envMapIntensity = def.env || 1;
  var U = { tNR: { value: t.nr }, tMac: { value: this.tex.macro() }, tVol: { value: vol.vol }, tTor: { value: vol.tor }, uMin: { value: V3(vol.min) }, uInv: { value: V3(vol.inv) }, uTInv: { value: V3(vol.tinv) }, uCell: { value: vol.cell }, uTorch: this.torch, uTorCol: this.torCol, uN: { value: def.n === undefined ? 1 : def.n }, uVar: { value: def.v === undefined ? .16 : def.v }, uStreak: { value: def.streak === undefined ? .5 : def.streak }, uStainC: { value: V3(def.stain || [.55, .5, .46]) }, uDirt: { value: def.dirt === undefined ? .8 : def.dirt }, uMoss: { value: def.moss || 0 }, uMossC: { value: V3(def.mossC || [.20, .23, .07]) }, uDust: { value: def.dust || 0 }, uDustC: { value: V3(def.dustC || [.62, .47, .29]) }, uMk: { value: def.tile / (def.mac || max(def.tile * 6, 9)) }, uGlow: { value: def.glow || 0 }, uAO: { value: def.ao === undefined ? 1 : def.ao } };
  m.onBeforeCompile = function (h) { Object.assign(h.uniforms, U);
    h.vertexShader = VTX + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=aTint; vL=position; vNL=normal;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + FRG).replace('#include <map_fragment>', F_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(roughness*aaNR.b,.95,max(aaMoss,aaD)),.04,1.);').replace('#include <normal_fragment_maps>', F_NRM).replace('#include <aomap_fragment>', F_AO).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=aaT.rgb*aaT.rgb*uGlow*(.04+uTorch);'); };
  m.customProgramCacheKey = function () { return 'usn-aaa-1'; }; m.userData.uniforms = U; this.mats.push(m); return m;
};
/* 유적 하나 짓기. o.base=false 면 전시대 없이 유적만, o.lods=[0,1,2] */
K.build = function (id, o) {
  o = o || {}; var T = this.T, s = this, site = AAA.sites[id], t0 = performance.now(); if (!site) throw new Error('USAN_AAA: ' + id);
  var ctx = [0, 1, 2].map(function (l) { var g = new Ctx(l, 7); g.THREE = T; g.base = o.base !== false; site.build(g, AAA.util); return g; }), t1 = performance.now(), vol = volume(T, ctx[1], site.res || 150), t2 = performance.now();
  var defs = Object.assign({}, MATS, site.mats), mats = {}, root = new T.Group(), lod = new T.LOD(), lo = ctx[1].min, hi = ctx[1].max, R = ctx[1].plateR || hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2, info = [];
  ctx.forEach(function (g, l) { var G = new T.Group(), tri = 0, dc = 0; Object.keys(g.B).forEach(function (n) { var b = g.B[n], def = defs[n]; if (!b.ni) return; if (!def) throw new Error('재질 없음: ' + id + '/' + n); mats[n] = mats[n] || s.material(def, vol); var q = new T.BufferGeometry(), k = def.leaf ? 1 : 1 / def.tile, u = b.u.slice(0, b.nv * 2); for (var i = 0; i < u.length; i++) u[i] *= k;
      q.setAttribute('position', new T.BufferAttribute(b.p.slice(0, b.nv * 3), 3)); q.setAttribute('normal', new T.BufferAttribute(b.n.slice(0, b.nv * 4), 4, true)); q.setAttribute('uv', new T.BufferAttribute(u, 2)); q.setAttribute('aTint', new T.BufferAttribute(b.c.slice(0, b.nv * 4), 4, true)); q.setIndex(new T.BufferAttribute(b.nv < 65536 ? new Uint16Array(b.i.subarray(0, b.ni)) : b.i.slice(0, b.ni), 1));
      q.computeBoundingSphere(); var m = new T.Mesh(q, mats[n]); m.name = n; m.castShadow = !/^(cut|plinth|brass|water|ground)$/.test(n) || !!def.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); tri += b.ni / 3; dc++; }); info.push({ tris: tri, draws: dc }); G.matrixAutoUpdate = false; lod.addLevel(G, [0, R * (site.lod ? site.lod[0] : 3.4), R * (site.lod ? site.lod[1] : 7)][l], .06); });
  root.add(lod); var fl = this.flames(ctx[1].lights, vol); if (fl) root.add(fl);
  var e = { id: id, site: site, object: root, lod: lod, info: info, flames: fl, radius: R, min: lo, max: hi, bottom: ctx[0].bottom === undefined ? lo[1] : ctx[0].bottom, lights: ctx[1].lights.length, ms: { geo: Math.round(t1 - t0), vol: Math.round(t2 - t1), all: 0 }, grid: vol.n, mats: mats };
  /* 쓴 재질 그림만 남기고, 만들 때 쓴 잡음 배열은 바로 비운다(휴대폰 메모리) */ e.tex = Object.keys(mats).map(function (k) { return defs[k].tex; }); s.live = (s.live || []).concat(e); Object.keys(s.tex.c).forEach(function (k) { if (/^L\d/.test(k)) delete s.tex.c[k]; });
  e.dispose = function () { s.live = s.live.filter(function (x) { return x !== e; }); e.tex.forEach(function (n) { var t = s.tex.c[n]; if (!t || !t.nr || s.live.some(function (x) { return x.tex.indexOf(n) >= 0; })) return; t.map.dispose(); t.nr.dispose(); delete s.tex.c[n]; }); s.mats = s.mats.filter(function (m) { return !Object.keys(mats).some(function (k) { if (mats[k] !== m) return false; if (defs[k].text) { m.map.dispose(); m.userData.uniforms.tNR.value.dispose(); } return true; }); }); s.fl = (s.fl || []).filter(function (f) { return f !== fl; }); if (fl) fl.material.dispose(); root.traverse(function (x) { if (x.geometry) x.geometry.dispose(); }); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); vol.vol.dispose(); vol.tor.dispose(); if (root.parent) root.parent.remove(root); };
  e.ms.all = Math.round(performance.now() - t0); return e;
};
/* 불꽃: 한 번에 그리는 빌보드 */
K.flames = function (L, vol) {
  var T = this.T; L = L.filter(function (l) { return l.f; }); if (!L.length) return null; var n = L.length, c = new Float32Array(n * 12), q = new Float32Array(n * 16), I = []; L.forEach(function (l, i) { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (k, j) { c.set(l.p, (i * 4 + j) * 3); q.set([k[0], k[1], l.f, i * 1.7], (i * 4 + j) * 4); }); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(c, 3)); g.setAttribute('aQ', new T.BufferAttribute(q, 4)); g.setIndex(I); g.computeBoundingSphere();
  var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: this.time, k: this.torch }, vertexShader: 'attribute vec4 aQ; varying vec3 v; varying float s; void main(){ v=vec3(aQ.xy,aQ.w); s=aQ.z; vec4 p=modelViewMatrix*vec4(position,1.); float z=length(modelMatrix[1].xyz); vec3 u=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); p.xyz+=vec3(aQ.x*aQ.z*.95*z,0.,0.)+u*(aQ.y*2.7-.95)*aQ.z*z; p.z+=aQ.z*z*.3; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform float t,k; varying vec3 v; varying float s; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ vec2 p=vec2(v.x,v.y*2.7-.95); float y=p.y; float w=n(vec2(p.x*2.5+v.z*9.,y*2.2-t*3.2+v.z*5.))-.5; float d=abs(p.x+w*.55*max(0.,y+.2)); float f=smoothstep(.42*(1.-clamp(y*.62,0.,1.)),.0,d)*smoothstep(-.35,.05,y)*smoothstep(1.55,.5,y+w*.9); float g=exp(-dot(p,p)*3.2)*.34; vec3 c=mix(vec3(1.,.26,.03),vec3(1.,.82,.42),clamp(f*1.3-y*.35,0.,1.))*f*2.6+vec3(1.,.42,.12)*g; gl_FragColor=vec4(c*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  var o = new T.Mesh(g, m); o.renderOrder = 5; o.name = 'flames'; var s = this; o.onBeforeRender = function () {}; o.visible = this.torch.value > .01; this.fl = this.fl || []; this.fl.push(o); return o;
};

/* ═════════ 5. 조명 프리셋 ═════════ */
AAA.PRESETS = {
  golden: { sun: [-.70, .40, .62], sunC: [1, .78, .54], sunI: 5.5, sky: [.48, .63, .92], gnd: [.50, .37, .26], hemi: .48, env: .66, exp: .95, torch: 0, top: [.045, .085, .15], mid: [.20, .17, .17], hor: [.52, .32, .18], low: [.05, .038, .034], glow: [.9, .48, .20], stars: 0 },
  noon: { sun: [-.42, .84, .48], sunC: [1, .95, .86], sunI: 4.0, sky: [.62, .76, 1], gnd: [.46, .42, .36], hemi: .8, env: .7, exp: .88, torch: 0, top: [.07, .17, .32], mid: [.24, .36, .48], hor: [.50, .57, .62], low: [.09, .10, .11], glow: [.7, .68, .6], stars: 0 },
  night: { sun: [.55, .62, .50], sunC: [.52, .68, 1], sunI: .95, sky: [.22, .32, .58], gnd: [.07, .07, .11], hemi: .34, env: .26, exp: 1.12, torch: 2.9, top: [.003, .006, .018], mid: [.008, .014, .035], hor: [.026, .033, .062], low: [.006, .007, .011], glow: [.10, .14, .25], stars: 1 }
};
K.rig = function (scene, renderer, o) {
  o = o || {}; var T = this.T, s = this, sun = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x444444, 1), rig = { sun: sun, hemi: hemi, name: '' }, R = 1, C3 = function (a) { return new T.Color(a[0], a[1], a[2]); };
  sun.castShadow = true; sun.shadow.mapSize.set(o.shadow || 2048, o.shadow || 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; scene.add(sun, sun.target, hemi); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  var U = { top: { value: new T.Color() }, mid: { value: new T.Color() }, hor: { value: new T.Color() }, low: { value: new T.Color() }, glow: { value: new T.Color() }, sun: { value: new T.Vector3() }, stars: { value: 0 }, boost: { value: 1 } };
  var sky = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: 'uniform vec3 top,mid,hor,low,glow,sun; uniform float stars,boost; varying vec3 d; float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);} void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(hor,mid,smoothstep(-.02,.15,y)); c=mix(c,top,smoothstep(.06,.5,y)); float g=max(0.,dot(n,normalize(sun))); c+=glow*(pow(g,6.)*.22+pow(g,60.)*.5*boost); float f=smoothstep(-.03,-.5,y); c=mix(c,low,smoothstep(.0,1.,f)); if(stars>.5&&y>.02){ vec3 q=floor(n*260.); float r=h(q); c+=step(.9955,r)*smoothstep(.0,.2,y)*(.12+.8*h(q+3.)*h(q+5.))*vec3(.8,.88,1.)*smoothstep(.5,.05,length(fract(n*260.)-.5)); } c+=(h(n*999.)-.5)*.008; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; if (o.sky !== false) scene.add(sky); rig.sky = sky;
  var pm = new T.PMREMGenerator(renderer), envs = {};
  /* 받침 아래 부드러운 그림자 */
  var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); var blob = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); blob.rotation.x = -PI / 2; blob.renderOrder = -5; if (o.sky !== false) scene.add(blob);
  rig.fit = function (m) { R = m.radius; rig.m = m; var h = m.max[1] - m.min[1], r = max(R * 1.02, h * .8); sun.target.position.set(0, h * .3, 0); rig.r = r; var q = sun.shadow.camera; q.left = q.bottom = -r; q.right = q.top = r; q.near = .1; q.far = r * 6; q.updateProjectionMatrix(); sun.shadow.normalBias = r / 2048 * 5; blob.position.y = m.bottom; blob.scale.set(R * 1.3, R * 1.3, 1); if (rig.name) rig.set(rig.name); };
  rig.set = function (n) { var p = AAA.PRESETS[n]; if (!p) return; rig.name = n; rig.p = p; var q = rig.m && rig.m.site.sun && n !== 'night' ? rig.m.site.sun : p.sun, d = new T.Vector3(q[0], q[1], q[2]).normalize(); rig.dir = d; sun.position.copy(sun.target.position).addScaledVector(d, (rig.r || 10) * 3); sun.color.copy(C3(p.sunC)); sun.intensity = p.sunI; hemi.color.copy(C3(p.sky)); hemi.groundColor.copy(C3(p.gnd)); hemi.intensity = p.hemi; renderer.toneMappingExposure = p.exp; ['top', 'mid', 'hor', 'low', 'glow'].forEach(function (k) { U[k].value.copy(C3(p[k])); }); U.sun.value.copy(d); U.stars.value = p.stars;
    if (!envs[n]) { var es = new T.Scene(), k = sky.clone(); es.add(k); U.boost.value = 6; var st = U.stars.value, lw = U.low.value.clone(); U.stars.value = 0; U.low.value.copy(C3(p.gnd)).multiplyScalar(n === 'night' ? .5 : .45); var tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; envs[n] = pm.fromScene(es, .02, .1, 10).texture; renderer.toneMapping = tm; U.boost.value = 1; U.stars.value = st; U.low.value.copy(lw); }
    scene.environment = envs[n]; if ('environmentIntensity' in scene) scene.environmentIntensity = p.env; s.torch.value = p.torch; (s.fl || []).forEach(function (f) { f.visible = p.torch > .01; }); renderer.shadowMap.needsUpdate = true; };
  rig.update = function (t) { s.time.value = t; var p = rig.p; if (p && p.torch) s.torch.value = p.torch * (o.still ? 1 : 1 + .07 * sin(t * 7.3) * sin(t * 3.1) + .04 * sin(t * 17)); };
  rig.dispose = function () { scene.remove(sun, sun.target, hemi, sky, blob); Object.keys(envs).forEach(function (k) { envs[k].dispose(); }); pm.dispose(); };
  return rig;
};
AAA.Ctx = Ctx; AAA.Tex = Tex; AAA.volume = volume; /* 로비(museum-lobby/exhibit-build.js)가 작업자 안에서 모양·재질·격자를 따로 짓는 데 쓴다 */
AAA.create = function (THREE, o) { return new Pack(THREE, o); };
AAA.add = function (id, site) { AAA.sites[id] = site; if (AAA.order.indexOf(id) < 0) AAA.order.push(id); };
})(typeof window !== 'undefined' ? window : globalThis);
