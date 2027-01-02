/* 실크로드 3D · 지상 무대 엔진 (2026-12-31 · 2027-01-02 밤과 등불 · 모래바람의 들숨날숨)
   · 무대를 열어 두면 해가 지고 등불이 켜진 밤을 지나 다시 낮이 된다(44초에 한 바퀴). '동작 줄이기'에서는 낮에 머문다. 밤의 정도는 night() 한 곳에서 정한다
   · 무대 다섯: 사막 대상 · 장안 · 둔황 · 사마르칸트 · 콘스탄티노폴리스. 땅·물·하늘·모래바람은 셰이더, 도시는 models.js, 낙타와 사람은 herd.bin
   · 렌더러: WebGPU 를 먼저 켜 보고, 없거나 느리거나 화면이 검으면 WebGL2, 그것도 안 되면 정지 그림(still-<무대>.webp). specials/storm-sea/engine.js 와 같은 순서
     울트라(풀 연출) = WebGPU → WebGL → 정지 그림 · 반사 그림 · 2048 그림자 · 모래바람 전량 / 표준 = WebGL → 정지 그림 · 1024 그림자 · 반사는 하늘만 · 입자 1/3
     주소 뒤 ?renderer=webgpu · webgl · still 로 골라 볼 수 있다(시험용)
   · 도시는 열릴 때 1.4초에 짓는다: 기초 → 기둥과 벽(비계) → 지붕과 돔 → 완공 광택 */
(function (w, d) {
'use strict';
var S = w.SILK_SHADERS, M = w.SILK_MODELS, ME = d.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0];
var Q = new URLSearchParams(location.search), FORCE = Q.get('renderer'), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), TAU = Math.PI * 2, BUILD = 1.4, NH = S.NH, NL = 10, PMAX = 1400, PALL = PMAX + NL * 2;
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; } function mix(a, b, t) { return a + (b - a) * t; } function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function sunAt(az, el) { az *= Math.PI / 180; el *= Math.PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; }

/* ═ 1. 무대 ═ 방위 0° = 화면 안쪽(-z), 시계 방향. cam: 바라보는 곳 · 방위(카메라가 서는 쪽) · 높낮이 · 거리 · 화각 */
var ST = {
  desert: { sun: [-79, 15.5], si: 5.4, sc: [1.0, .66, .36], ray: .95, amb: [.27, .31, .44], hz: [.98, .62, .37], fog: 7.5e-5, zn: [.115, .225, .47], cl: .85, gnd: [.30, .185, .10], gh: .0010, dust: .75, wind: [-.86, .32],
    water: { y: 0, k: 1, box: [-46, 14, 60, 58], c: [.010, .150, .132], w: .070 }, sh: [[-2, 6, 10], 46], mt: { a0: -85, a1: 95, h: 2700, r: 11500 },
    nt: 0, lk: .060, ls: 1, lamp: [],
    herd: { n: 13, walk: 2, v: 1.05, gap: 4.5, len: 235, at: function (s) { var x = 108 - s; return [x, M.crestZ(x) + 1.1]; }, start: 134 }, trk: 1,
    cam: { t: [1, 5.6, -4], yaw: 9, pitch: -2.6, dist: 56, fov: 27, sway: 6 }, tall: { t: [-1, 5.4, -4], yaw: 6, pitch: -2.2, dist: 56, fov: 44, sway: 4 } },
  changan: { sun: [-118, 21], si: 5.0, sc: [1.0, .72, .43], ray: .2, amb: [.31, .36, .48], hz: [.90, .66, .46], fog: 3.0e-4, zn: [.13, .25, .48], cl: .8, gnd: [.24, .18, .125], gh: .0045, dust: .25, wind: [.8, -.5], sh: [[0, 14, 22], 92], mt: { a0: -120, a1: 120, h: 950, r: 12500 },
    nt: 6, lk: .022, ls: 1.5, lamp: [[-14.6, 5.6, 20, 4.6], [14.6, 5.6, 20, 4.6], [-14.6, 5.6, 31, 4.6], [14.6, 5.6, 31, 4.6], [-14.6, 5.6, 42, 4.6], [14.6, 5.6, 42, 4.6], [-14.6, 5.6, 53, 4.6], [14.6, 5.6, 53, 4.6]],
    herd: { n: 9, walk: 4, v: 1.0, gap: 4.6, len: 170, at: function (s) { return [3.4 + .25 * Math.sin(s * .2), 150 - s]; }, start: 98 }, trk: 2,
    cam: { t: [3, 14.5, 8], yaw: 9, pitch: -4.6, dist: 86, fov: 37, sway: 6 }, tall: { t: [2, 15, 8], yaw: 6, pitch: -2.4, dist: 112, fov: 47, sway: 5 } },
  dunhuang: { sun: [128, 21], si: 5.0, sc: [1.0, .70, .40], ray: .3, amb: [.30, .35, .48], hz: [.94, .66, .43], fog: 1.7e-4, zn: [.11, .24, .50], cl: .7, gnd: [.30, .19, .105], gh: .003, dust: .35, wind: [-.8, .5],
    water: { y: 0, k: 1, box: [-84, 40, 84, 96], c: [.008, .128, .118], w: .046 }, sh: [[0, 12, 26], 100], mt: { a0: -140, a1: 140, h: 1500, r: 16000, sn: .5 },
    nt: 5, lk: .020, ls: 1.4, lamp: [[-34, 5.4, 11, 4.4], [-12, 6.2, 10, 5.2], [12, 5.4, 11, 4.4], [34, 5.4, 11, 4.4], [-22, 14.5, 9, 3.4], [22, 14.5, 9, 3.4], [1, 15.5, 10, 4.2]],
    herd: { n: 9, walk: 3, v: 1.0, gap: 4.6, len: 190, at: function (s) { var x = 92 - s; return [x, 41.5 + 1.6 * Math.sin(x * .05)]; }, start: 118 }, trk: 3,
    cam: { t: [0, 13, 8], yaw: -15, pitch: -2.6, dist: 98, fov: 38, sway: 7 }, tall: { t: [-4, 13, 12], yaw: -10, pitch: -1.6, dist: 98, fov: 52, sway: 5 } },
  samarkand: { sun: [118, 24], si: 5.0, sc: [1.0, .74, .47], ray: .3, amb: [.32, .38, .52], hz: [.90, .68, .50], fog: 1.9e-4, zn: [.10, .24, .52], cl: .8, gnd: [.27, .21, .145], gh: .003, dust: .12, wind: [.7, .6],
    water: { y: .22, k: 3, box: [-8.8, 20.7, 8.8, 83.3], c: [.008, .090, .105], w: .035, flat: 1.4 }, sh: [[0, 20, 8], 88], mt: { a0: -130, a1: 130, h: 2300, r: 17500 },
    nt: 4, lk: .022, ls: 1.3, lamp: [[-7.4, 4.6, 5, 6.5], [7.4, 4.6, 5, 6.5], [0, 11, 3.2, 9], [-27, 4.2, 4.6, 8], [27, 4.2, 4.6, 8], [-9.9, 1.9, 26, 5], [9.9, 1.9, 26, 5], [-9.9, 1.9, 46, 5], [9.9, 1.9, 46, 5]],
    herd: { n: 6, walk: 7, v: .9, gap: 4.7, len: 110, at: function (s) { var x = 52 - s; return [x, 15.6]; }, start: 66, y: .47 }, trk: 0,
    cam: { t: [0, 20, -4], yaw: 12, pitch: -2.4, dist: 108, fov: 37, sway: 7 }, tall: { t: [0, 21, -4], yaw: 6, pitch: -1.6, dist: 128, fov: 49, sway: 4 } },
  constantinople: { sun: [-58, 13], si: 5.0, sc: [1.0, .66, .38], ray: .6, amb: [.30, .34, .47], hz: [.98, .64, .43], fog: 2.1e-4, zn: [.12, .23, .47], cl: 1.0, gnd: [.20, .165, .13], gh: .0035, dust: 0, wind: [.7, .7],
    water: { y: 0, k: 2, box: [-1500, 60, 1500, 2600], c: [.008, .070, .115], w: .26, n: 1 }, sh: [[0, 34, 26], 118], mt: { a0: -150, a1: 150, h: 420, r: 9000, sn: -2 },
    nt: 2, lk: .0050, ls: 4, lamp: [[-96, 15, 63, 2.6], [-48, 15, 63, 2.6], [0, 15, 63, 2.6], [48, 15, 63, 2.6], [96, 15, 63, 2.6], [-26, 40, 48, 2.0], [26, 40, 48, 2.0], [0, 52, 44, 1.6]],
    cam: { t: [2, 34, 14], yaw: -12, pitch: -3.6, dist: 262, fov: 31, sway: 6 }, tall: { t: [0, 36, 14], yaw: -8, pitch: -2.8, dist: 300, fov: 40, sway: 4 } }
};
var ORDER = Object.keys(ST);

/* ═ 2. 자료 ═ */
var A = null, asking = null, few = null;
function bmp(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('asset'); return r.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(function () { return createImageBitmap(b); }); }); }
function bin(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('asset'); return r.arrayBuffer(); }); }
function assets() {
  if (A) return Promise.resolve(A); if (asking) return asking;
  asking = Promise.all([lite(), bmp(BASE + 'mat-c.webp' + VER), bmp(BASE + 'mat-n.webp' + VER), bmp(BASE + 'sand-nr-2048.webp' + VER)]).then(function (r) { A = { herd: r[0].herd, ao: r[0].ao, c: r[1], n: r[2], sand: r[3] }; return A; });
  asking.catch(function () { asking = null; }); return asking;
}
/* 지구본이 함께 쓰는 것: 낙타와 사람, 그늘 */
function lite() { if (!few) { few = Promise.all([bin(BASE + 'herd.bin' + VER), bin(BASE + 'ao.bin' + VER).catch(function () { return null; })]).then(function (r) { return { herd: herd(r[0]), ao: aoMap(r[1]) }; }); few.catch(function () { few = null; }); } return few; }
/* 낙타와 사람: 20바이트 점을 무대의 32바이트 점으로 편다 */
function herd(b) {
  var D = new DataView(b), n = D.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, out = {}, G = { camel: 0, load: 1, rider: 2, walker: 3 };
  h.forEach(function (x) { var nv = x[2], ni = x[3], v = new ArrayBuffer(nv * 32), F = new Float32Array(v), I = new Int8Array(v), U8 = new Uint8Array(v), k, j; for (k = 0; k < nv; k++) { var p = o + k * 20, q = k * 8; for (j = 0; j < 4; j++) { F[q + j] = D.getInt16(p + j * 2, true) / 1e4; I[k * 32 + 16 + j] = D.getInt8(p + 8 + j); U8[k * 32 + 20 + j] = D.getUint8(p + 12 + j); } F[q + 6] = D.getUint8(p + 16) + 16 * G[x[0]]; F[q + 7] = D.getUint8(p + 17) / 255; } o += nv * 20; out[x[0] + x[1]] = { v: v, i: new Uint32Array(new Uint16Array(b.slice(o, o + ni * 2))) }; o += ni * 2; if ((o - 4 - n) % 4) o += 4 - (o - 4 - n) % 4; });
  return out;
}
function aoMap(b) { if (!b) return {}; var n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, m = {}; h.forEach(function (x) { m[x[0] + x[1]] = new Uint8Array(b, o, x[2]); o += x[2]; }); return m; }
function packCity(m, ao) { var v = new ArrayBuffer(m.n * 32), F = new Float32Array(v), I = new Int8Array(v), U8 = new Uint8Array(v), k, a = m.a, ok = ao && ao.length === m.n; for (k = 0; k < m.n; k++) { var s = k * 12, q = k * 8, b = k * 32; F[q] = a[s]; F[q + 1] = a[s + 1]; F[q + 2] = a[s + 2]; F[q + 3] = a[s + 3]; I[b + 16] = a[s + 4] * 127; I[b + 17] = a[s + 5] * 127; I[b + 18] = a[s + 6] * 127; I[b + 19] = a[s + 7]; U8[b + 20] = clamp(a[s + 8], 0, 1) * 255; U8[b + 21] = clamp(a[s + 9], 0, 1) * 255; U8[b + 22] = clamp(a[s + 10], 0, 1) * 255; U8[b + 23] = ok ? ao[k] : 215; F[q + 6] = m.uv[k * 2]; F[q + 7] = m.uv[k * 2 + 1]; } return { v: v, i: m.ix }; }
/* 땅: 가까이는 촘촘하고 멀수록 성긴 격자. 법선과 '해가 드는 정도'를 함께 굽는다 */
function landMesh(id, N) {
  var f = M.land[id], sun = sunAt.apply(0, ST[id].sun), foc = [0, id === 'constantinople' ? 40 : 14], K = N + 1, ax = new Float64Array(K), H = new Float32Array(K * K), v = new Float32Array(K * K * 8), i, j, k, R = id === 'constantinople' ? 1500 : 2400;
  for (i = 0; i < K; i++) { var u = i / N * 2 - 1, a = Math.abs(u); ax[i] = Math.sign(u) * (62 * a + (R - 62) * Math.pow(a, 5.2)); }
  for (j = 0; j < K; j++) for (i = 0; i < K; i++) H[j * K + i] = f(ax[i] + foc[0], ax[j] + foc[1]);
  var T = new Uint16Array(4097), t = 0; for (i = 0; i <= 4096; i++) { var x = (i / 2048 - 1) * R; while (t < N - 1 && ax[t + 1] < x) t++; T[i] = t; }
  function at(x, z) { if (Math.abs(x) >= R || Math.abs(z) >= R) return -99; var i = T[(x / R + 1) * 2048 | 0], j = T[(z / R + 1) * 2048 | 0]; while (i < N - 1 && ax[i + 1] < x) i++; while (i > 0 && ax[i] > x) i--; while (j < N - 1 && ax[j + 1] < z) j++; while (j > 0 && ax[j] > z) j--; var fx = (x - ax[i]) / (ax[i + 1] - ax[i]), fz = (z - ax[j]) / (ax[j + 1] - ax[j]), q = j * K + i; return mix(mix(H[q], H[q + 1], fx), mix(H[q + K], H[q + K + 1], fx), fz); }
  var sl = Math.hypot(sun[0], sun[2]), sx = sun[0] / sl, sz = sun[2] / sl, tn = sun[1] / sl, kd = { desert: 0, changan: 1, dunhuang: 0, samarkand: 1, constantinople: 1.6 }[id];
  for (j = 0; j < K; j++) for (i = 0; i < K; i++) {
    k = j * K + i; var i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(N, j + 1), nx = -(H[j * K + i1] - H[j * K + i0]) / (ax[i1] - ax[i0]), nz = -(H[j1 * K + i] - H[j0 * K + i]) / (ax[j1] - ax[j0]), l = Math.hypot(nx, 1, nz), X = ax[i], Z = ax[j], h = H[k], vs = 1, s, st = 1.6;
    for (s = 1.2; s < 330; s += st, st *= 1.28) { var g = at(X + sx * s, Z + sz * s); if (g < -90) break; vs = Math.min(vs, .5 + (h + .12 + tn * s - g) / (.035 * s + .10)); if (vs <= 0) { vs = 0; break; } }
    var o = k * 8; v[o] = X + foc[0]; v[o + 1] = h; v[o + 2] = Z + foc[1]; v[o + 3] = clamp(vs, 0, 1); v[o + 4] = nx / l; v[o + 5] = 1 / l; v[o + 6] = nz / l; v[o + 7] = kd === 1 ? 1 + .6 * ss(110, 260, Math.hypot(X, Z)) * (id === 'changan' ? 1 : .35) : id === 'dunhuang' ? .75 * ss(6, 1.2, h) * ss(170, 120, Math.abs(X)) : kd;
  }
  var ix = new Uint32Array(N * N * 6); k = 0; for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a0 = j * K + i, b0 = a0 + K; ix[k++] = a0; ix[k++] = b0; ix[k++] = a0 + 1; ix[k++] = a0 + 1; ix[k++] = b0; ix[k++] = b0 + 1; }
  return { v: v.buffer, i: ix };
}
/* 멀리 둘러선 산: 파미르와 톈산의 설산, 장안의 친링, 바다 건너 언덕 */
function ridge(x, y) { var s = 0, a = .56, f = 1, p = 1, i; for (i = 0; i < 6; i++) { var n = 1 - Math.abs(M.vn(x * f + i * 7.3, y * f + i * 3.1, 40 + i) * 2 - 1); n = i ? n * n : .35 * n + .65 * n * n; s += n * a * p; p = Math.min(1, n * 1.6); a *= .5; f *= 2.07; } return s; }
function mountMesh(id, NA) {
  var m = ST[id].mt, NR = Math.round(NA * .26), K = NA + 1, v = new Float32Array(K * (NR + 1) * 8), P = new Float32Array(K * (NR + 1) * 3), i, j, k, a0 = m.a0 * Math.PI / 180, a1 = m.a1 * Math.PI / 180;
  for (j = 0; j <= NR; j++) for (i = 0; i < K; i++) { var a = mix(a0, a1, i / NA), t = j / NR, r = m.r * mix(.42, 1.9, t), x = Math.sin(a) * r, z = -Math.cos(a) * r, e = Math.sin(Math.PI * Math.pow(t, .8)), ed = ss(0, .10, i / NA) * ss(1, .90, i / NA), s = 1 / (m.r * .27), h = m.h * (1.30 * ridge(x * s + 5, z * s) * (.45 + .85 * M.vn(x * s * .34, z * s * .34, 77)) * e * ss(.0, .30, t) + .06 * e) * ed - 60 * (1 - e) - 8; k = (j * K + i) * 3; P[k] = x; P[k + 1] = h; P[k + 2] = z; }
  for (j = 0; j <= NR; j++) for (i = 0; i < K; i++) { var A0 = (j * K + Math.max(0, i - 1)) * 3, B0 = (j * K + Math.min(NA, i + 1)) * 3, C0 = (Math.max(0, j - 1) * K + i) * 3, D0 = (Math.min(NR, j + 1) * K + i) * 3, ax = P[B0] - P[A0], ay = P[B0 + 1] - P[A0 + 1], az = P[B0 + 2] - P[A0 + 2], bx = P[D0] - P[C0], by = P[D0 + 1] - P[C0 + 1], bz = P[D0 + 2] - P[C0 + 2], n = norm([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]); if (n[1] < 0) n = [-n[0], -n[1], -n[2]]; var o = (j * K + i) * 8; k = (j * K + i) * 3; v[o] = P[k]; v[o + 1] = P[k + 1]; v[o + 2] = P[k + 2]; v[o + 3] = 1; v[o + 4] = n[0]; v[o + 5] = n[1]; v[o + 6] = n[2]; v[o + 7] = 3; }
  var ix = new Uint32Array(NA * NR * 6); k = 0; for (j = 0; j < NR; j++) for (i = 0; i < NA; i++) { var a2 = j * K + i, b2 = a2 + K; ix[k++] = a2; ix[k++] = b2; ix[k++] = a2 + 1; ix[k++] = a2 + 1; ix[k++] = b2; ix[k++] = b2 + 1; } return { v: v.buffer, i: ix };
}
function waterMesh(id) {
  var W = ST[id].water; if (!W) return null; var b = W.box, NX = W.flat ? 2 : W.n ? 220 : 150, NZ = W.flat ? 2 : W.n ? 170 : 100, K = NX + 1, v = new Float32Array(K * (NZ + 1) * 8), f = M.land[id], i, j, k = 0;
  for (j = 0; j <= NZ; j++) for (i = 0; i <= NX; i++) { var u = i / NX * 2 - 1, x = W.n ? Math.sign(u) * (210 * Math.abs(u) + (b[2] - 210) * Math.pow(Math.abs(u), 5)) : mix(b[0], b[2], i / NX), t = j / NZ, z = W.n ? b[1] + 170 * t + (b[3] - b[1] - 170) * Math.pow(t, 6) : mix(b[1], b[3], t); v[k++] = x; v[k++] = W.y; v[k++] = z; v[k++] = 1; v[k++] = 0; v[k++] = 1; v[k++] = 0; v[k++] = W.flat || W.y - f(x, z); }
  var ix = new Uint32Array(NX * NZ * 6); k = 0; for (j = 0; j < NZ; j++) for (i = 0; i < NX; i++) { var a = j * K + i, c = a + K; ix[k++] = a; ix[k++] = c; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = c; ix[k++] = c + 1; } return { v: v.buffer, i: ix };
}
/* 이어 붙는 잡음 512: 기울기(RG) · 구름(B) · 가는 결(A) */
var NZ = null; function noise() {
  if (NZ) return NZ; var N = 256, P = new Uint8Array(512), i, seed = 7; function r() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; } for (i = 0; i < 256; i++) P[i] = i; for (i = 255; i > 0; i--) { var j = r() * (i + 1) | 0, t = P[i]; P[i] = P[j]; P[j] = t; } for (i = 0; i < 256; i++) P[i + 256] = P[i];
  function pn(x, y, per, s) { var X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, x0 = X % per, y0 = Y % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per; function g(a, b, u, v) { var q = P[(P[(a + s) & 255] + b) & 511] & 15, c = q * TAU / 16; return Math.cos(c) * u + Math.sin(c) * v; } var u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10); return mix(mix(g(x0, y0, fx, fy), g(x1, y0, fx - 1, fy), u), mix(g(x0, y1, fx, fy - 1), g(x1, y1, fx - 1, fy - 1), u), v); }
  var H = new Float32Array(N * N), B = new Float32Array(N * N), Q2 = new Float32Array(N * N), x, y, o; for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var k = y * N + x, h = 0, b = 0, c = 0, am = 1; for (o = 0; o < 5; o++) { h += (1 - Math.abs(pn(x / N * (5 << o), y / N * (5 << o), 5 << o, o * 17 + 3)) * 2) * am * .9; b += pn(x / N * (4 << o), y / N * (4 << o), 4 << o, o * 31 + 60) * am; c += pn(x / N * (9 << o), y / N * (9 << o), 9 << o, o * 13 + 120) * am; am *= .53; } H[k] = h; B[k] = b; Q2[k] = c; }
  var L0 = new Uint8Array(N * N * 4); for (y = 0; y < N; y++) for (x = 0; x < N; x++) { k = (y * N + x) * 4; L0[k] = clamp(.5 + (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * 2.4, 0, 1) * 255; L0[k + 1] = clamp(.5 + (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * 2.4, 0, 1) * 255; L0[k + 2] = clamp(.5 + B[k / 4] * .82, 0, 1) * 255; L0[k + 3] = clamp(.5 + Q2[k / 4] * .82, 0, 1) * 255; }
  var L = [L0]; for (var n = N; n > 1; n >>= 1) { var s = L[L.length - 1], m = n >> 1, q = new Uint8Array(m * m * 4); for (y = 0; y < m; y++) for (x = 0; x < m; x++) for (c = 0; c < 4; c++) q[(y * m + x) * 4 + c] = (s[(y * 2 * n + x * 2) * 4 + c] + s[(y * 2 * n + x * 2 + 1) * 4 + c] + s[((y * 2 + 1) * n + x * 2) * 4 + c] + s[((y * 2 + 1) * n + x * 2 + 1) * 4 + c] + 2) >> 2; L.push(q); } return NZ = { N: N, L: L };
}
/* 재질 그림을 층별로 자르고 반씩 줄인 그림까지 만든다 */
function levels(img, y, size, max) { var out = [], n = Math.min(size, max), src = img, sy = y, sn = size; while (n >= 1) { var c = d.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, sy, sn, sn, 0, 0, n, n); out.push(c); src = c; sy = 0; sn = n; n >>= 1; } return out; }

/* ═ 3. 그리는 차례 ═ */
var LA = { stride: 32, at: [[0, 'f4', 0], [1, 'f4', 16]] }, CA = { stride: 32, at: [[0, 'f4', 0], [1, 'b4', 16], [2, 'u4', 20], [3, 'f2', 24]] }, DA = { stride: 32, at: [[0, 'f4', 0], [1, 'f4', 16]], inst: 1 };
var PIPES = {
  ccast: { s: S.CCAST, to: 'shadow', L: CA }, hcast: { s: S.HCAST, to: 'shadow', L: CA },
  back: { s: S.BACK, to: 'both', z: 'le' }, land: { s: S.LAND, to: 'both', L: LA, z: 'write' }, city: { s: S.CITY, to: 'both', L: CA, z: 'write' }, herd: { s: S.HERD, to: 'both', L: CA, z: 'write' },
  water: { s: S.WATER, to: 'main', L: LA, z: 'write' }, rope: { s: S.ROPE, to: 'main', z: 'write' }, dust: { s: S.DUST, to: 'main', L: DA, z: 'less', blend: 1 },
  bright: { s: S.BRIGHT, to: 'post' }, blurx: { s: S.BLURX, to: 'post' }, blury: { s: S.BLURY, to: 'post' }, rays: { s: S.RAYS, to: 'post' }, final: { s: S.FINAL, to: 'canvas' }
};
var UN = 0, UO = {}; S.UBO.forEach(function (x) { UO[x[0]] = UN; UN += (x[1] === 'mat4' ? 16 : 4) * (x[2] || 1); });
/* 후처리 순서: 밝은 곳 → 번짐 가로·세로 → 빛내림 → 둘을 더한 그림을 마지막에 얹는다 */

/* ── WebGPU ── */
function openGPU(cv, tier, sm) {
  var late = function (ms) { return new Promise(function (_, no) { setTimeout(function () { no(new Error('late')); }, ms); }); };
  if (!navigator.gpu) return Promise.reject(new Error('none'));
  return Promise.race([navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), late(4000)]).then(function (ad) {
    if (!ad) throw new Error('adapter'); var soft = ad.isFallbackAdapter || ad.info && ad.info.isFallbackAdapter;
    if (FORCE !== 'webgpu' && (soft || MOBILE && navigator.deviceMemory && navigator.deviceMemory <= 4 || ad.limits.maxTextureDimension2D < 8192 || (navigator.hardwareConcurrency || 8) < 4)) throw new Error('low');
    return Promise.race([ad.requestDevice(), late(6000)]);
  }).then(function (dv) {
    var G = { name: 'WebGPU', lost: null, bad: false }, fmt = navigator.gpu.getPreferredCanvasFormat(), cx = cv.getContext('webgpu'), dead = false, HD = 'rgb10a2unorm'; if (!cx) throw new Error('context');
    cx.configure({ device: dv, format: fmt, alphaMode: 'opaque', usage: 0x10 | 0x01 }); dv.lost.then(function () { if (!dead && G.lost) G.lost(); });
    dv.addEventListener('uncapturederror', function (e) { e.preventDefault(); G.err = e.error && e.error.message; if (!dead && !G.bad) { G.bad = true; if (G.lost) G.lost(); } });
    function buf(a, us) { var b = dv.createBuffer({ size: a.byteLength + 3 & ~3, usage: us | 8 }); dv.queue.writeBuffer(b, 0, a.buffer || a, a.byteOffset || 0, a.byteLength); return b; }
    var ub = [0, 1].map(function () { return dv.createBuffer({ size: UN * 4, usage: 0x40 | 8 }); });
    function T2(wd, h, f, us, o) { return dv.createTexture(Object.assign({ size: [wd, h], format: f, usage: us }, o || {})); }
    var nz = noise(), tn = T2(nz.N, nz.N, 'rgba8unorm', 6, { mipLevelCount: nz.L.length }); nz.L.forEach(function (m, i) { var n = nz.N >> i; dv.queue.writeTexture({ texture: tn, mipLevel: i }, m, { bytesPerRow: n * 4 }, [n, n]); });
    function img(im, layers, size, max) { var n = Math.min(size, max), mips = Math.log2(n) + 1, t = dv.createTexture({ size: [n, n, layers], format: 'rgba8unorm', mipLevelCount: mips, usage: 4 | 2 | 16 }); for (var l = 0; l < layers; l++) levels(im, l * size, size, max).forEach(function (c, i) { dv.queue.copyExternalImageToTexture({ source: c }, { texture: t, mipLevel: i, origin: [0, 0, l] }, [c.width, c.height]); }); return t; }
    var ta = img(A.sand, 1, 2048, tier ? 1024 : 2048), tc = img(A.c, 10, 1024, tier ? 512 : 1024), tr = img(A.n, 10, 1024, tier ? 512 : 1024);
    var sN = dv.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 8 }), sK = dv.createSampler({ magFilter: 'linear', minFilter: 'linear' }), sS = dv.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
    var T1 = T2(1, 1, HD, 4 | 16), Z1 = T2(1, 1, 'depth32float', 4 | 16), shT = T2(sm, sm, 'depth32float', 4 | 16), shV = shT.createView();
    var lay = dv.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 2, texture: {} }, { binding: 2, visibility: 2, sampler: {} }, { binding: 3, visibility: 2, sampler: {} }, { binding: 4, visibility: 2, texture: { sampleType: 'depth' } }, { binding: 5, visibility: 2, sampler: { type: 'comparison' } }, { binding: 6, visibility: 2, texture: {} }, { binding: 7, visibility: 2, texture: { viewDimension: '2d-array' } }, { binding: 8, visibility: 2, texture: { viewDimension: '2d-array' } }, { binding: 9, visibility: 2, texture: {} }, { binding: 10, visibility: 2, texture: {} }] });
    var one = T1.createView(), AV = { dimension: '2d-array' }; function group(u, z, k, p) { return dv.createBindGroup({ layout: lay, entries: [{ binding: 0, resource: { buffer: ub[u] } }, { binding: 1, resource: tn.createView() }, { binding: 2, resource: sN }, { binding: 3, resource: sK }, { binding: 4, resource: z }, { binding: 5, resource: sS }, { binding: 6, resource: ta.createView({ dimension: '2d' }) }, { binding: 7, resource: tc.createView(AV) }, { binding: 8, resource: tr.createView(AV) }, { binding: 9, resource: k || one }, { binding: 10, resource: p || one }] }); }
    var gS = group(0, Z1.createView()), pl = dv.createPipelineLayout({ bindGroupLayouts: [lay] }), P = {}, VF = { f2: 'float32x2', f4: 'float32x4', b4: 'snorm8x4', u4: 'unorm8x4' }, g = {}, tx = {}, jobs = [];
    dv.pushErrorScope('validation');
    Object.keys(PIPES).forEach(function (k) { var p = PIPES[k], m = dv.createShaderModule({ code: S.toWGSL(p.s) }); (p.to === 'both' ? ['main', 'refl'] : [p.to]).forEach(function (to) {
      var D = { layout: pl, vertex: { module: m, entryPoint: 'vs', buffers: p.L ? [{ arrayStride: 32, stepMode: p.L.inst ? 'instance' : 'vertex', attributes: p.L.at.map(function (a) { return { shaderLocation: a[0], format: VF[a[1]], offset: a[2] }; }) }] : [] }, primitive: { topology: 'triangle-list' } };
      if (p.s.fs) D.fragment = { module: m, entryPoint: 'fs', targets: p.s.nocol ? [] : [{ format: to === 'canvas' ? fmt : HD, blend: p.blend ? { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } : undefined }] };
      if (to === 'shadow') D.depthStencil = { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 2.2 }; else if (to === 'main' || to === 'refl') { D.depthStencil = { format: 'depth24plus', depthWriteEnabled: p.z === 'write', depthCompare: p.z === 'le' ? 'less-equal' : 'less' }; if (to === 'main') D.multisample = { count: 4 }; }
      jobs.push(dv.createRenderPipelineAsync(D).then(function (x) { P[k + (to === 'refl' ? '_r' : '')] = x; })); }); });
    var dust = dv.createBuffer({ size: PALL * 32, usage: 0x20 | 8 }), W = 0, H = 0;
    G.mesh = function (m) { return { v: buf(new Uint8Array(m.v), 0x20), i: buf(m.i, 0x10), n: m.i.length }; }; G.free = function (h) { h.v.destroy(); h.i.destroy(); };
    G.max = Math.min(8192, dv.limits.maxTextureDimension2D);
    G.size = function (W1, H1) {
      W = cv.width = W1; H = cv.height = H1; Object.keys(tx).forEach(function (k) { tx[k].destroy(); }); var q = [Math.max(1, W >> 2), Math.max(1, H >> 2)], r = [Math.max(1, Math.round(W * .6)), Math.max(1, Math.round(H * .6))];
      tx = { ms: T2(W, H, HD, 16, { sampleCount: 4 }), z: T2(W, H, 'depth24plus', 16, { sampleCount: 4 }), sc: T2(W, H, HD, 4 | 16), rf: T2(r[0], r[1], HD, 4 | 16), rz: T2(r[0], r[1], 'depth24plus', 16), a: T2(q[0], q[1], HD, 4 | 16), b: T2(q[0], q[1], HD, 4 | 16), c: T2(q[0], q[1], HD, 4 | 16) };
      var V = {}; Object.keys(tx).forEach(function (k) { V[k] = tx[k].createView(); }); g = { V: V, main: group(0, shV, null, V.rf), refl: group(1, shV), sc: group(0, Z1.createView(), V.sc), a: group(0, Z1.createView(), V.a), b: group(0, Z1.createView(), V.b), fin: group(0, Z1.createView(), V.sc, V.c) };
    };
    function draw(p, k, h, inst) { p.setPipeline(P[k]); p.setVertexBuffer(0, h.v); p.setIndexBuffer(h.i, 'uint32'); p.drawIndexed(h.n, inst || 1); }
    function scene(p, F, r) { if (F.city) draw(p, 'city' + r, F.city); if (F.nc) { draw(p, 'herd' + r, F.camel, F.nc); draw(p, 'herd' + r, F.load, F.nc); draw(p, 'herd' + r, F.rider, F.nc); } if (F.nw) draw(p, 'herd' + r, F.walker, F.nw); draw(p, 'land' + r, F.land); draw(p, 'land' + r, F.mount); }
    G.frame = function (U, UR, F) {
      dv.queue.writeBuffer(ub[0], 0, U); if (UR) dv.queue.writeBuffer(ub[1], 0, UR); if (F.dust) dv.queue.writeBuffer(dust, 0, F.dustD.buffer, 0, F.dust * 32);
      var e = dv.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: shV, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } }); p.setBindGroup(0, gS);
      if (F.city) draw(p, 'ccast', F.city); if (F.nc) { draw(p, 'hcast', F.camel, F.nc); draw(p, 'hcast', F.load, F.nc); draw(p, 'hcast', F.rider, F.nc); } if (F.nw) draw(p, 'hcast', F.walker, F.nw); p.end();
      if (UR) { p = e.beginRenderPass({ colorAttachments: [{ view: g.V.rf, loadOp: 'clear', storeOp: 'store', clearValue: [.3, .25, .2, 1] }], depthStencilAttachment: { view: g.V.rz, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } }); p.setBindGroup(0, g.refl); scene(p, F, '_r'); p.setPipeline(P.back_r); p.draw(3); p.end(); }
      p = e.beginRenderPass({ colorAttachments: [{ view: g.V.ms, resolveTarget: g.V.sc, loadOp: 'clear', storeOp: 'discard', clearValue: [.3, .25, .2, 1] }], depthStencilAttachment: { view: g.V.z, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } }); p.setBindGroup(0, g.main); scene(p, F, '');
      if (F.nc) { p.setPipeline(P.rope); p.draw(72, F.nc); } if (F.water) draw(p, 'water', F.water); p.setPipeline(P.back); p.draw(3); if (F.dust) { p.setPipeline(P.dust); p.setVertexBuffer(0, dust); p.draw(6, F.dust); } p.end();
      function post(k, to, grp) { var q = e.beginRenderPass({ colorAttachments: [{ view: to, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] }); q.setBindGroup(0, grp); q.setPipeline(P[k]); q.draw(3); q.end(); }
      post('bright', g.V.a, g.sc); post('blurx', g.V.b, g.a); post('blury', g.V.a, g.b); post('rays', g.V.c, g.a);
      var out = cx.getCurrentTexture(); post('final', out.createView(), g.fin); var rb = null;
      if (F.probe) { var bp = Math.ceil(W * 4 / 256) * 256; rb = dv.createBuffer({ size: bp * H, usage: 1 | 8 }); e.copyTextureToBuffer({ texture: out }, { buffer: rb, bytesPerRow: bp }, [W, H]); }
      dv.queue.submit([e.finish()]); if (rb) return rb.mapAsync(1).then(function () { var a = new Uint8Array(rb.getMappedRange()), v = lum(a, bp, W, H); if (F.grab) F.grab({ W: W, H: H, bp: bp, a: a.slice(), bgr: fmt[0] === 'b' }); rb.unmap(); rb.destroy(); return v; });
    };
    G.kill = function () { dead = true; try { dv.destroy(); } catch (e) {} };
    return Promise.race([Promise.all(jobs), late(FORCE === 'webgpu' ? 90000 : 25000)]).then(function () { return dv.popErrorScope(); }).then(function (er) { if (er) { api.error = er.message; throw new Error('shader'); } return G; }).catch(function (e) { api.error = api.error || String(e); G.kill(); throw e; });
  });
}

/* ── WebGL2 ── */
function openGL(cv, tier, sm) {
  var g = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!g) throw new Error('webgl2');
  var G = { name: 'WebGL', lost: null }, dead = false; cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (!dead && G.lost) G.lost(); });
  function sh(t, s) { var x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; } var pr = {}, par = g.getExtension('KHR_parallel_shader_compile'), sl = {};
  Object.keys(PIPES).forEach(function (k) { var c = S.toGLSL(PIPES[k].s), p = g.createProgram(); sl[k] = [sh(g.VERTEX_SHADER, c.vs), sh(g.FRAGMENT_SHADER, c.fs)]; g.attachShader(p, sl[k][0]); g.attachShader(p, sl[k][1]); g.linkProgram(p); pr[k] = p; });
  function finish() { Object.keys(pr).forEach(function (k) { var p = pr[k]; if (!g.getProgramParameter(p, g.LINK_STATUS)) { api.error = k + ': ' + g.getProgramInfoLog(p) + g.getShaderInfoLog(sl[k][0]) + g.getShaderInfoLog(sl[k][1]); throw new Error('shader'); } g.uniformBlockBinding(p, g.getUniformBlockIndex(p, 'UB'), 0); g.useProgram(p); ['tN', 'tK', 'tP', 'tA', 'tC', 'tR', 'tS'].forEach(function (n, i) { var l = g.getUniformLocation(p, n); if (l) g.uniform1i(l, i); }); }); }
  function buf(t, a, u) { var b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, a, u || g.STATIC_DRAW); return b; }
  var ub = [0, 1].map(function () { return buf(g.UNIFORM_BUFFER, UN * 4, g.DYNAMIC_DRAW); }), FT = { f2: [2, g.FLOAT, false], f4: [4, g.FLOAT, false], b4: [4, g.BYTE, true], u4: [4, g.UNSIGNED_BYTE, true] };
  function vao(L, vb, ib) { var v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, vb); L.at.forEach(function (a) { var f = FT[a[1]]; g.enableVertexAttribArray(a[0]); g.vertexAttribPointer(a[0], f[0], f[1], f[2], 32, a[2]); if (L.inst) g.vertexAttribDivisor(a[0], 1); }); if (ib) g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bindVertexArray(null); return v; }
  G.mesh = function (m, land) { g.bindVertexArray(null); var vb = buf(g.ARRAY_BUFFER, m.v), ib = buf(g.ELEMENT_ARRAY_BUFFER, m.i); return { a: vao(land ? LA : CA, vb, ib), v: vb, i: ib, n: m.i.length }; }; G.free = function (h) { g.deleteVertexArray(h.a); g.deleteBuffer(h.v); g.deleteBuffer(h.i); };
  var db = buf(g.ARRAY_BUFFER, PALL * 32, g.DYNAMIC_DRAW), dv = vao(DA, db), none = g.createVertexArray(), an = g.getExtension('EXT_texture_filter_anisotropic');
  function tex(u, T, f) { var t = g.createTexture(); g.activeTexture(g.TEXTURE0 + u); g.bindTexture(T, t); f(); return t; } function pm(T, mn, wr) { g.texParameteri(T, g.TEXTURE_MIN_FILTER, mn); g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, wr); g.texParameteri(T, g.TEXTURE_WRAP_T, wr); if (an && mn !== g.LINEAR) g.texParameteri(T, an.TEXTURE_MAX_ANISOTROPY_EXT, tier ? 4 : 8); }
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); var nz = noise(); tex(0, g.TEXTURE_2D, function () { nz.L.forEach(function (m, i) { g.texImage2D(g.TEXTURE_2D, i, g.RGBA8, nz.N >> i, nz.N >> i, 0, g.RGBA, g.UNSIGNED_BYTE, m); }); pm(g.TEXTURE_2D, g.LINEAR_MIPMAP_LINEAR, g.REPEAT); });
  tex(3, g.TEXTURE_2D, function () { levels(A.sand, 0, 2048, tier ? 1024 : 2048).forEach(function (c, i) { g.texImage2D(g.TEXTURE_2D, i, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, c); }); pm(g.TEXTURE_2D, g.LINEAR_MIPMAP_LINEAR, g.REPEAT); });
  function arr(u, im) { tex(u, g.TEXTURE_2D_ARRAY, function () { var n = tier ? 512 : 1024, L = Math.log2(n) + 1; g.texStorage3D(g.TEXTURE_2D_ARRAY, L, g.RGBA8, n, n, 10); for (var l = 0; l < 10; l++) levels(im, l * 1024, 1024, n).forEach(function (c, i) { g.texSubImage3D(g.TEXTURE_2D_ARRAY, i, 0, 0, l, c.width, c.height, 1, g.RGBA, g.UNSIGNED_BYTE, c); }); pm(g.TEXTURE_2D_ARRAY, g.LINEAR_MIPMAP_LINEAR, g.REPEAT); }); } arr(4, A.c); arr(5, A.n);
  function depth(n) { return tex(6, g.TEXTURE_2D, function () { g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, n, n, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); pm(g.TEXTURE_2D, g.LINEAR, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); }); }
  var z1 = depth(1), ts = depth(sm), fs = g.createFramebuffer(), W = 0, H = 0, tx = {}, fb = {}, rb = {}, rs = [1, 1], q4 = [1, 1]; g.bindFramebuffer(g.FRAMEBUFFER, fs); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, ts, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
  var t1 = tex(1, g.TEXTURE_2D, function () { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([90, 80, 70, 255])); pm(g.TEXTURE_2D, g.LINEAR, g.CLAMP_TO_EDGE); });
  var MS = Math.min(4, g.getParameter(g.MAX_SAMPLES)); G.max = Math.min(8192, g.getParameter(g.MAX_RENDERBUFFER_SIZE)); function bind(u, t) { g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, t); }
  G.size = function (W1, H1) {
    W = cv.width = W1; H = cv.height = H1; Object.keys(tx).forEach(function (k) { g.deleteTexture(tx[k]); }); Object.keys(fb).forEach(function (k) { g.deleteFramebuffer(fb[k]); }); Object.keys(rb).forEach(function (k) { g.deleteRenderbuffer(rb[k]); }); rs = [Math.max(1, Math.round(W * .6)), Math.max(1, Math.round(H * .6))]; q4 = [Math.max(1, W >> 2), Math.max(1, H >> 2)];
    function rt(k, s) { tx[k] = tex(1, g.TEXTURE_2D, function () { g.texImage2D(g.TEXTURE_2D, 0, g.RGB10_A2, s[0], s[1], 0, g.RGBA, g.UNSIGNED_INT_2_10_10_10_REV, null); pm(g.TEXTURE_2D, g.LINEAR, g.CLAMP_TO_EDGE); }); fb[k] = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb[k]); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tx[k], 0); }
    function rr(k, f, s, n) { rb[k] = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, rb[k]); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, f, s[0], s[1]); }
    rt('sc', [W, H]); rt('a', q4); rt('b', q4); rt('c', q4); rt('rf', rs); rr('rz', g.DEPTH_COMPONENT24, rs, 0); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rb.rz);
    fb.ms = g.createFramebuffer(); rr('mc', g.RGB10_A2, [W, H], MS); rr('mz', g.DEPTH_COMPONENT24, [W, H], MS); g.bindFramebuffer(g.FRAMEBUFFER, fb.ms); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rb.mc); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rb.mz); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE && !g.isContextLost()) throw new Error('target');
  };
  function draw(k, h, inst) { g.useProgram(pr[k]); g.bindVertexArray(h.a); if (inst) g.drawElementsInstanced(g.TRIANGLES, h.n, g.UNSIGNED_INT, 0, inst); else g.drawElements(g.TRIANGLES, h.n, g.UNSIGNED_INT, 0); }
  function full(k) { g.useProgram(pr[k]); g.bindVertexArray(none); g.drawArrays(g.TRIANGLES, 0, 3); }
  function scene(F) { g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS); if (F.city) draw('city', F.city); if (F.nc) { draw('herd', F.camel, F.nc); draw('herd', F.load, F.nc); draw('herd', F.rider, F.nc); } if (F.nw) draw('herd', F.walker, F.nw); draw('land', F.land); draw('land', F.mount); }
  G.frame = function (U, UR, F) {
    g.bindBuffer(g.UNIFORM_BUFFER, ub[0]); g.bufferSubData(g.UNIFORM_BUFFER, 0, U); if (UR) { g.bindBuffer(g.UNIFORM_BUFFER, ub[1]); g.bufferSubData(g.UNIFORM_BUFFER, 0, UR); } if (F.dust) { g.bindBuffer(g.ARRAY_BUFFER, db); g.bufferSubData(g.ARRAY_BUFFER, 0, F.dustD, 0, F.dust * 8); }
    g.bindBufferBase(g.UNIFORM_BUFFER, 0, ub[0]); bind(1, t1); bind(2, t1); bind(6, z1); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS);
    g.bindFramebuffer(g.FRAMEBUFFER, fs); g.viewport(0, 0, sm, sm); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2.2, 2); if (F.city) draw('ccast', F.city); if (F.nc) { draw('hcast', F.camel, F.nc); draw('hcast', F.load, F.nc); draw('hcast', F.rider, F.nc); } if (F.nw) draw('hcast', F.walker, F.nw); g.disable(g.POLYGON_OFFSET_FILL); bind(6, ts); g.clearColor(.3, .25, .2, 1);
    if (UR) { g.bindBufferBase(g.UNIFORM_BUFFER, 0, ub[1]); g.bindFramebuffer(g.FRAMEBUFFER, fb.rf); g.viewport(0, 0, rs[0], rs[1]); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); scene(F); g.depthMask(false); g.depthFunc(g.LEQUAL); full('back'); g.depthMask(true); g.bindBufferBase(g.UNIFORM_BUFFER, 0, ub[0]); bind(2, tx.rf); }
    g.bindFramebuffer(g.FRAMEBUFFER, fb.ms); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); scene(F); if (F.nc) { g.useProgram(pr.rope); g.bindVertexArray(none); g.drawArraysInstanced(g.TRIANGLES, 0, 72, F.nc); } if (F.water) draw('water', F.water); g.depthMask(false); g.depthFunc(g.LEQUAL); full('back'); g.depthFunc(g.LESS);
    if (F.dust) { g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); g.useProgram(pr.dust); g.bindVertexArray(dv); g.drawArraysInstanced(g.TRIANGLES, 0, 6, F.dust); g.disable(g.BLEND); } g.depthMask(true);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, fb.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, fb.sc); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); g.disable(g.DEPTH_TEST);
    function post(k, to, a, b, s) { g.bindFramebuffer(g.FRAMEBUFFER, to); g.viewport(0, 0, s[0], s[1]); bind(1, a); bind(2, b || t1); full(k); }
    post('bright', fb.a, tx.sc, null, q4); post('blurx', fb.b, tx.a, null, q4); post('blury', fb.a, tx.b, null, q4); post('rays', fb.c, tx.a, null, q4); post('final', null, tx.sc, tx.c, [W, H]); g.bindVertexArray(null);
    if (F.probe) { if (g.isContextLost()) return Promise.resolve(0); var a = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return Promise.resolve(lum(a, W * 4, W, H)); }
  };
  G.kill = function () { dead = true; var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  return new Promise(function (ok, no) { var t = performance.now(); (function wt() { if (par && performance.now() - t < 25000 && Object.keys(pr).some(function (k) { return !g.getProgramParameter(pr[k], par.COMPLETION_STATUS_KHR); })) { setTimeout(wt, 30); return; } try { finish(); ok(G); } catch (e) { G.kill(); no(e); } })(); });
}
function lum(a, bp, W, H) { var s = 0, n = 0, lo = 1e9, hi = 0; for (var y = 4; y < H; y += Math.max(1, H / 40 | 0)) for (var x = 4; x < W; x += Math.max(1, W / 40 | 0)) { var k = y * bp + x * 4, v = a[k] + a[k + 1] + a[k + 2]; s += v; n += 3; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo < 24 ? 0 : s / n; }

/* ═ 4. 상태 ═ */
var box = null, cv = null, G = null, tier = 0, cur = null, B = {}, U = new Float32Array(UN), UR = new Float32Array(UN), T = 0, t0 = 0, run = false, raf = 0, token = 0, seq = Promise.resolve();
var cam = { yaw: 0, pitch: 0, z: 1, e: [0, 0, 0] }, dr = { n: 0, a: [], D: new Float32Array(PALL * 8) }, hp = [], lamp = [], SUN = [0, 1, 0];
function put(k, a, b, c, e) { var o = UO[k]; U[o] = a; U[o + 1] = b; U[o + 2] = c; U[o + 3] = e; }
/* ── 낮과 밤 ── 0 낮 · .5 해가 막 진 때 · 1 밤. 무대를 연 지 몇 초인지로만 정해진다 */
function night() { if (api.night !== undefined) return api.night; if (CALM) return 0; var c = (T - t0 + (ST[cur].nt || 0)) % 44; return ss(9, 16, c) * (1 - ss(36, 43, c)); }
/* 모래바람: 잔잔하다가 11초쯤마다 한 번 몰아친다 */
function gust() { if (CALM) return .25; var a = Math.sin(T * .57) * .6 + Math.sin(T * .23 + 1.3) * .4; return ss(-.1, .85, a); }
/* 등불 자리: 대상이 든 등과 도시의 등. [x, y, z, 세기] */
function lamps(n) {
  var s = ST[cur], h = s.herd, L = [], i; if (n > .25 && h) { var on = ss(.25, .6, n); for (i = 0; i < hp.length && L.length < (s.lamp.length ? 2 : 6); i++) { var p = hp[i]; if (p[5] || i % 2) continue; var c = p[3], q = -p[4], lx = .62, lz = -.72; L.push([p[0] + lx * c + lz * q, p[1] + 1.78, p[2] - lx * q + lz * c, 3.0 * on]); } }
  if (n > .25) s.lamp.forEach(function (p, k) { if (L.length < NL) L.push([p[0], p[1], p[2], p[3] * ss(.25 + k * .03, .5 + k * .03, n)]); });
  return L.map(function (p, k) { var f = .90 + .07 * Math.sin(T * 7.1 + k * 2.7) + .05 * Math.sin(T * 12.7 + k * 5.1); return [p[0], p[1], p[2], p[3] * (CALM ? 1 : f)]; });
}
function glow(s) { var O = dr.D, i; for (i = 0; i < lamp.length; i++) for (var j = 0; j < 2; j++) { var q = lamp[i], e = dr.n * 8, k = ss(0, 3, q[3]); O[e] = q[0]; O[e + 1] = q[1]; O[e + 2] = q[2]; O[e + 3] = (j ? .26 : 1.9) * (s.ls || 1); O[e + 4] = (j ? 7.5 : .55) * k; O[e + 5] = 0; O[e + 6] = -1; O[e + 7] = 0; dr.n++; } }
function view() {
  var s = ST[cur], W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, asp = W / H, k = clamp((1.25 - asp) / .7, 0, 1), a = s.cam, b = s.tall, m = function (n) { return mix(a[n], b[n], k); }, z = (w.USHELL ? w.USHELL.z : 1), el = T - t0, intro = CALM ? 0 : Math.exp(-el * .55) * .16;
  var dist = m('dist') * z * (1 + intro), yaw = (m('yaw') + (CALM ? 0 : m('sway') * Math.sin(el * .085 - .5))) * Math.PI / 180 + cam.yaw, pt = m('pitch') * Math.PI / 180 + cam.pitch + intro * .12, f = [0, 1, 2].map(function (i) { return mix(a.t[i], b.t[i], k); }), cp = Math.cos(pt);
  var e = [f[0] + Math.sin(yaw) * cp * dist, f[1] + Math.sin(pt) * dist, f[2] + Math.cos(yaw) * cp * dist], g = M.land[cur](e[0], e[2]), wy = s.water ? s.water.y : -99; g = Math.max(g, wy) + (cur === 'constantinople' ? 5 : 1.5); if (e[1] < g) e[1] = g; cam.e = e;
  var F = norm([f[0] - e[0], f[1] - e[1], f[2] - e[2]]), X = norm([-F[2], 0, F[0]]), Y = [X[1] * F[2] - X[2] * F[1], X[2] * F[0] - X[0] * F[2], X[0] * F[1] - X[1] * F[0]], th = Math.tan(m('fov') * Math.PI / 360), gpu = G.name === 'WebGPU';
  function set(Uo, mir) { /* 물에 비친 그림은 물 높이로 뒤집은 카메라로 그린다 */
    var n = .5, fr = 34000, E = mir ? [e[0], 2 * wy - e[1], e[2]] : e, sy = mir ? -1 : 1, A0 = gpu ? fr / (n - fr) : (fr + n) / (n - fr), B0 = gpu ? n * fr / (n - fr) : 2 * fr * n / (n - fr), o = UO.vp, i, Px = 1 / (th * asp), Py = 1 / th;
    for (i = 0; i < 3; i++) { var q = i === 1 ? sy : 1; Uo[o + i * 4] = X[i] * q * Px; Uo[o + i * 4 + 1] = Y[i] * q * Py; Uo[o + i * 4 + 2] = -F[i] * q * A0; Uo[o + i * 4 + 3] = F[i] * q; } var d3 = function (v) { return v[0] * E[0] + v[1] * sy * E[1] + v[2] * E[2]; }; Uo[o + 12] = -d3(X) * Px; Uo[o + 13] = -d3(Y) * Py; Uo[o + 14] = d3(F) * A0 + B0; Uo[o + 15] = -d3(F);
    var pp = function (n2, v, l) { var q2 = UO[n2]; Uo[q2] = v[0]; Uo[q2 + 1] = v[1] * sy; Uo[q2 + 2] = v[2]; Uo[q2 + 3] = l; }; pp('cx', X, th * asp); pp('cy', Y, th); pp('cz', F, 0); o = UO.cam; Uo[o] = E[0]; Uo[o + 1] = E[1]; Uo[o + 2] = E[2]; Uo[o + 3] = T;
  }
  set(U, false); var sd = SUN, z2 = sd[0] * F[0] + sd[1] * F[1] + sd[2] * F[2], sx = (sd[0] * X[0] + sd[1] * X[1] + sd[2] * X[2]) / Math.max(z2, .02) / (th * asp), sy2 = (sd[0] * Y[0] + sd[1] * Y[1] + sd[2] * Y[2]) / Math.max(z2, .02) / th, ab = clamp((el - .25 - BUILD) / 1.5, 0, 1);
  put('sp', sx * .5 + .5, sy2 * .5 + .5, (z2 > .05 ? s.ray * (1 - .85 * api.dark) * clamp(1.5 - .75 * Math.max(Math.abs(sx), Math.abs(sy2)), 0, 1) : 0), CALM ? 0 : ab); put('res', cv.width, cv.height, 2 * th / cv.height, 1 / api.sm); return set;
}
/* 밤의 빛: 하늘 꼭대기 · 지평선 · 환경 · 땅 · 달빛 */
var NT = { zn: [.0075, .0150, .0440], hz: [.030, .042, .082], amb: [.036, .050, .100], gnd: [.016, .018, .026], sc: [.36, .50, .84], si: 1.9, moon: [-38, 33] }, SS = { hz: [.95, .36, .17], sc: [1.0, .40, .15] };
function m3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
function lights() {
  var s = ST[cur], n = night(), set = ss(0, .5, n), moon = ss(.5, 1, n), dusk = Math.sin(Math.PI * clamp(n * 1.5, 0, 1)) * .75, L = n < .5 ? sunAt(s.sun[0], s.sun[1] * (1 - .82 * set)) : sunAt(NT.moon[0], NT.moon[1]); api.dark = n; SUN = L;
  var si = n < .5 ? s.si * (1 - set) * (1 - .3 * set) : NT.si * moon, sc = n < .5 ? m3(s.sc, SS.sc, set) : NT.sc, sg = n < .5 ? 1 - .72 * set * set : .22 * moon, hz = m3(m3(s.hz, SS.hz, dusk), NT.hz, ss(.35, .95, n)), zn = m3(s.zn, NT.zn, ss(.1, .9, n)), am = m3(s.amb, NT.amb, ss(.1, .9, n)), gd = m3(s.gnd, NT.gnd, ss(.1, .85, n));
  var x = norm([L[2], 0, -L[0]]), y = [L[1] * x[2] - L[2] * x[1], L[2] * x[0] - L[0] * x[2], L[0] * x[1] - L[1] * x[0]], c = s.sh[0], r = s.sh[1], R = r * 3.2, o = UO.smat, gpu = G.name === 'WebGPU', zs = gpu ? .5 : 1, zo = gpu ? .5 : 0;
  for (var i = 0; i < 3; i++) { U[o + i * 4] = x[i] / r; U[o + i * 4 + 1] = y[i] / r; U[o + i * 4 + 2] = -L[i] / R * zs; U[o + i * 4 + 3] = 0; } function dt(v) { return v[0] * c[0] + v[1] * c[1] + v[2] * c[2]; } U[o + 12] = -dt(x) / r; U[o + 13] = -dt(y) / r; U[o + 14] = dt(L) / R * zs + zo; U[o + 15] = 1;
  /* 빛깔에 sg 를 곱한 만큼 세기를 되돌려, 하늘의 해 둘레만 어두워지고 땅에 닿는 빛은 그대로다 */ put('sun', L[0], L[1], L[2], si / sg); put('scol', sc[0] * sg, sc[1] * sg, sc[2] * sg, s.ray); put('amb', am[0], am[1], am[2], 0); put('hz', hz[0], hz[1], hz[2], s.fog); put('zn', zn[0], zn[1], zn[2], s.cl * (1 - .55 * n)); put('gnd', gd[0], gd[1], gd[2], s.gh);
  var q = s.water; if (q) { put('wat', q.y, q.k, 0, tier ? 0 : 1); put('wc', q.c[0], q.c[1], q.c[2], q.w); } else { put('wat', -99, 0, 0, 0); put('wc', 0, 0, 0, 0); }
}
/* 대상: 길을 따라 걷고, 언덕의 기울기에 몸을 맞춘다 */
function march() {
  var s = ST[cur], h = s.herd, f = M.land[cur], n = 0, k = 0, i, o; hp = []; if (!h) { put('trk', 0, 0, 0, 0); return [0, 0]; }
  n = tier ? Math.min(h.n, 9) : h.n; k = Math.min(NH - n, h.walk || 0); var lead = (h.start + (T - t0) * h.v) % (h.len + 30), x0 = h.at(lead);
  for (i = 0; i < n + k; i++) {
    var wk = i >= n, j = i - n, g = wk ? lead + (j === 0 ? 3.2 : -(j * 2 - .5) * h.gap + 1.1) : lead - i * h.gap + .35 * Math.sin(i * 2.3), L2 = h.len + 30; g = ((g % L2) + L2) % L2; var p = h.at(g), q = h.at(g + 1), e = h.at(g - 1), side = wk && j ? (j % 2 ? 1.5 : -1.5) : 0, yw = Math.atan2(-(q[1] - e[1]), q[0] - e[0]), x = p[0] + Math.sin(yw) * side, z = p[1] + Math.cos(yw) * side, y = h.y === undefined ? f(x, z) : h.y, pt = h.y === undefined ? Math.atan2(f(q[0], q[1]) - f(e[0], e[1]), Math.hypot(q[0] - e[0], q[1] - e[1])) : 0, sc = wk ? .97 + .06 * ((i * 7) % 3) : .94 + .10 * ((i * 5 % 7) / 7), str = wk ? 1.42 : 1.62;
    var fd = ss(0, 10, g) * ss(L2, L2 - 10, g); o = UO.ha + i * 4; U[o] = x; U[o + 1] = y - .03; U[o + 2] = z; U[o + 3] = yw; o = UO.hb + i * 4; U[o] = (g / str / sc + i * .37) % 64; U[o + 1] = sc * Math.max(.001, fd); U[o + 2] = wk ? 2 : (i % 4 === 1 ? 1 : 0); U[o + 3] = wk ? 0 : pt; hp.push([x, y, z, Math.cos(yw), -Math.sin(yw), wk]);
  }
  put('trk', s.trk, cur === 'changan' ? x0[1] : x0[0], 0, n); return [n, k];
}
/* 먼지: 발굽이 차올린 흙먼지 + 마루를 넘는 모래바람 */
var R0 = Math.random;
function puff(x, y, z, vx, vy, vz, s0, s1, life, al, st) { if (dr.a.length < PMAX * (tier ? .34 : 1)) dr.a.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, s0: s0, s1: s1, t: 0, l: life, al: al, r: R0(), st: st || 1 }); }
function dusty(dt) {
  var s = ST[cur], f = M.land[cur], gu = gust(), W = [s.wind[0] * (.8 + .9 * gu), s.wind[1] * (.8 + .9 * gu)], i, n, k = tier ? .35 : 1; if (!CALM) {
    for (i = 0; i < hp.length; i++) { var h = hp[i]; if (R0() < dt * (h[5] ? 2 : 9) * k * (s.trk ? 1 : .25)) { var o = (R0() < .5 ? .55 : -.75) + (R0() - .5) * .3; puff(h[0] + h[3] * o, h[1] + .06, h[2] + h[4] * o + (R0() - .5) * .5, W[0] * .5 + (R0() - .5) * .3, .22 + R0() * .35, W[1] * .5, .10, .55 + R0() * .75, 1.6 + R0() * 1.8, .20 + R0() * .20, 1); } }
    if (s.dust > .05) { n = s.dust * 70 * dt * k * (.55 + 1.9 * gu); n = Math.floor(n + R0()); for (i = 0; i < n; i++) { var x, z, y; if (cur === 'desert' && R0() < .62) { x = cam.e[0] * .3 + (R0() - .5) * 170; z = M.crestZ(x) + (R0() - .3) * 3; y = f(x, z) + .1 + R0() * .7; puff(x, y, z, W[0] * (4 + 3 * R0()), .15 + .5 * R0(), W[1] * (4 + 3 * R0()) - 1.2, .6 + R0() * .8, 2.4 + R0() * 3.2, 1.8 + R0() * 2.2, (.10 + .16 * R0()) * (1 + .7 * gu), 2.6 + 1.4 * gu); } else { var a = R0() * TAU, D = 12 + 120 * Math.sqrt(R0()); x = mix(cam.e[0], s.cam.t[0], .55) + Math.sin(a) * D; z = mix(cam.e[2], s.cam.t[2], .55) + Math.cos(a) * D; y = f(x, z); if (s.water && y < s.water.y + .1) continue; puff(x, y + .2 + R0() * 1.2, z, W[0] * (3 + 4 * R0()), .1 + .3 * R0(), W[1] * (3 + 4 * R0()), 1.0 + R0(), 3.5 + R0() * 4.5, 2.6 + R0() * 2.6, (.035 + .06 * R0()) * (1 + 1.5 * gu), 3.4 + 2.2 * gu); } } }
  }
  var A1 = dr.a, m = 0, O = dr.D; for (i = 0; i < A1.length; i++) { var q = A1[i]; q.t += dt; if (q.t >= q.l) continue; A1[m] = q; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy *= 1 - dt * .5; var u = q.t / q.l, e = m * 8; O[e] = q.x; O[e + 1] = q.y; O[e + 2] = q.z; O[e + 3] = mix(q.s0, q.s1, Math.sqrt(u)); O[e + 4] = q.al * Math.min(1, u * 7) * (1 - u) * (1 - u * .3); O[e + 5] = q.r; O[e + 6] = q.st; O[e + 7] = 0; m++; } A1.length = m;
  /* 멀리 있는 것부터 그린다 */ dr.n = m;
}
function frame(dt, probe, grab) {
  T += dt; resize(); lights(); var s = ST[cur], N = march(), set = view(); dusty(dt); lamp = lamps(api.dark); if (lamp.length) glow(s); var bt = CALM ? 1 : clamp((T - t0 - .25) / BUILD, 0, 1); api.built = bt; put('par', bt, s.dust * (.65 + 1.15 * gust()), s.wind[0], s.wind[1]); put('nt', api.dark, lamp.length, s.lk || .06, N[0] + N[1]); for (var li = 0; li < lamp.length; li++) { var lo = UO.lp + li * 4; U[lo] = lamp[li][0]; U[lo + 1] = lamp[li][1]; U[lo + 2] = lamp[li][2]; U[lo + 3] = lamp[li][3]; } var F = B.F, rf = !tier && s.water; F.nc = N[0]; F.nw = N[1]; F.dust = dr.n; F.dustD = dr.D; F.probe = probe; F.grab = grab;
  if (rf) { UR.set(U); set(UR, true); UR[UO.wat + 2] = 1; } return G.frame(U, rf ? UR : null, F);
}

/* ═ 5. 화질과 크기 ═ */
var TIER = [{ dpr: 1.5, sm: 2048, land: 380, mt: 620 }, { dpr: 1, sm: 1024, land: 230, mt: 320 }], drop = 0, sig = '';
function resize() { var q = TIER[tier].dpr * Math.pow(.8, drop), W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, r = Math.min(w.devicePixelRatio || 1, 1.5, q); if (q < 1) r = q; var k = Math.min(1, G.max / Math.max(W * r, H * r)), a = Math.max(8, Math.round(W * r * k)), b = Math.max(8, Math.round(H * r * k)), s = a + 'x' + b + tier; if (s === sig) return; sig = s; api.dpr = r; G.size(a, b); }
var last = 0, ft = [], slow = 0;
function loop(t) {
  if (!run) return; raf = requestAnimationFrame(loop); if (d.hidden) { last = t; return; } var raw = t - last; last = t; if (raw <= 0) return; if (cam.v) { cam.yaw += cam.v; cam.v *= .94; if (Math.abs(cam.v) < 1e-5) cam.v = 0; }
  frame(api.hold ? 0 : Math.min(raw / 1000, .05)); if (raw < 1000) { ft.push(raw); if (ft.length >= 50) { var m = ft.slice().sort(function (x, y) { return x - y; })[25]; api.fps = Math.round(1000 / m); ft = []; if (m > 34 && !Q.has('hold')) { if (++slow >= 2) { slow = 0; if (drop < 3) { drop++; sig = ''; } else if (G.name === 'WebGPU' && FORCE !== 'webgpu') swap(); } } else slow = 0; } }
}

/* ═ 6. 열고 닫기 ═ */
function canvas() { if (cv) cv.remove(); cv = d.createElement('canvas'); cv.className = 'stg-c'; box.insertBefore(cv, box.firstChild); hook(cv); sig = ''; }
function meshes(id) { var q = TIER[tier], ids = B.id === id && B.g === G; if (ids) return; if (B.g === G && B.F) ['land', 'mount', 'water', 'city'].forEach(function (k) { if (B.F[k]) G.free(B.F[k]); }); var F = B.g === G && B.F || { camel: G.mesh(A.herd[tier && MOBILE ? 'camel1' : 'camel0']), load: G.mesh(A.herd[tier && MOBILE ? 'load1' : 'load0']), rider: G.mesh(A.herd[tier && MOBILE ? 'rider1' : 'rider0']), walker: G.mesh(A.herd.walker0) }; F.land = G.mesh(landMesh(id, q.land), 1); F.mount = G.mesh(mountMesh(id, q.mt), 1); var wm = waterMesh(id); F.water = wm ? G.mesh(wm, 1) : null; F.city = G.mesh(packCity(M.city(id, 0), A.ao[id + 0])); B = { id: id, g: G, F: F }; }
function start(kind) { canvas(); var sm = TIER[tier].sm; api.sm = sm; return Promise.resolve().then(function () { return kind === 'webgpu' ? openGPU(cv, tier, sm) : openGL(cv, tier, sm); }).then(function (g) { G = g; sig = ''; return trial().catch(function (e) { g.kill(); G = null; throw e; }); }); }
/* 첫 장면을 읽어 보고, 검거나 한 빛깔이면 다음 렌더러로 */
function trial() { meshes(cur); T = t0 = 40 + Math.random() * 4; if (api.seed !== undefined) T = t0 = api.seed; dr.a = []; for (var i = 0; i < 40; i++) { march(); dusty(.05); } var pt = t0; t0 = T - 3; return Promise.resolve(frame(0, true)).then(function (v) { t0 = pt; if (!(v > 6) || G.bad) { api.error = api.error || G.err || 'black ' + v; throw new Error('black'); } G.lost = swap; api.renderer = G.name; }); }
function chain(order) { var k = order.shift(); if (!k) return Promise.reject(new Error('still')); return start(k).catch(function (e) { api.log.push(k + ' ' + (e && e.message) + ' ' + (api.error || '')); api.error = ''; return chain(order); }); }
function swap() { if (!run) return; run = false; cancelAnimationFrame(raf); var id = cur, g = G; G = null; B = {}; if (g) g.kill(); start('webgl').then(function () { go(); }, function () { still(id); }); }
function go() { run = true; last = performance.now(); ft = []; slow = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
function still(id) { api.renderer = 'still'; if (cv) { cv.remove(); cv = null; } G = null; B = {}; return new Promise(function (ok) { var im = d.createElement('img'); im.className = 'stg-s'; im.alt = ''; im.onload = im.onerror = function () { box.querySelectorAll('.stg-s').forEach(function (x) { if (x !== im) x.remove(); }); ok(); }; im.src = BASE + 'still-' + id + '.webp' + VER; box.insertBefore(im, box.firstChild); }); }
var pt = null; function hook(c) { c.addEventListener('pointerdown', function (e) { if (e.button) return; pt = { id: e.pointerId, x: e.clientX, y: e.clientY }; cam.v = 0; try { c.setPointerCapture(e.pointerId); } catch (x) {} if (api.ontouch) api.ontouch(); }); c.addEventListener('pointermove', function (e) { if (!pt || e.pointerId !== pt.id) return; var x = e.clientX - pt.x, y = e.clientY - pt.y; pt.x = e.clientX; pt.y = e.clientY; cam.yaw -= x * .0042; cam.v = -x * .0009; cam.pitch = clamp(cam.pitch + y * .0026, -.10, .95); }); ['pointerup', 'pointercancel'].forEach(function (k) { c.addEventListener(k, function () { pt = null; }); }); }

var api = w.SILK_STAGE = {
  ids: ORDER, stages: ST, renderer: '', fps: 0, dpr: 1, built: 0, dark: 0, log: [], error: '', hold: false,
  /* host 안에 무대를 연다. q = 'ultra' | 'std' */
  open: function (id, host, q) {
    var me = ++token, tr = q === 'ultra' ? 0 : 1; box = host; return (seq = seq.catch(function () {}).then(function () {
      if (me !== token) return false; run = false; cancelAnimationFrame(raf); cur = id; cam.yaw = cam.pitch = cam.v = 0;
      if (G && tr === tier && api.renderer !== 'still') { meshes(id); T = t0 = 40 + Math.random() * 4; if (api.seed !== undefined) T = t0 = api.seed; dr.a = []; for (var i = 0; i < 40; i++) { march(); dusty(.05); } frame(0); go(); return true; }
      if (G) { G.kill(); G = null; } B = {}; tier = tr; drop = 0; box.querySelectorAll('.stg-s').forEach(function (x) { x.remove(); });
      if (FORCE === 'still') return still(id).then(function () { return true; });
      return assets().then(function () { return chain(FORCE === 'webgl' || FORCE === 'webgpu' ? [FORCE] : tr ? ['webgl'] : ['webgpu', 'webgl']); }).then(function () { if (me !== token) return false; go(); return true; }).catch(function () { return still(id).then(function () { return true; }); });
    }));
  },
  /* 도시를 다시 짓는다 */
  rebuild: function () { t0 = T; }, pause: function (p) { if (!G) return; if (p) { run = false; cancelAnimationFrame(raf); } else if (!run) go(); },
  close: function () { token++; run = false; cancelAnimationFrame(raf); cur = null; }, free: function () { api.close(); if (G) G.kill(); G = null; B = {}; api.renderer = ''; if (cv) { cv.remove(); cv = null; } },
  turn: function (x, y) { cam.yaw += x; cam.pitch = clamp(cam.pitch + y, -.10, .95); },
  /* 촬영용: 연 지 e 초 뒤의 한 장면 */
  shot: function (e, grab) { run = false; cancelAnimationFrame(raf); t0 = T - e; return Promise.resolve(frame(0, true, grab)); }, warm: assets, lite: lite, tier: function () { return tier; }
};
})(window, document);
