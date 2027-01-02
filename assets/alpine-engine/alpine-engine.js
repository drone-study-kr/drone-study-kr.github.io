/* 우산노트 USAN_ALPINE v1.3 (2027-01-02) — 설산 · 빙하 · FPV 드론 카메라 엔진
   · 쓰는 곳: specials/mountaineering-3d.html(등반의 역사). 작품의 글·시간표·장면은 모른다. 다른 작품이나 게임은 이 폴더(assets/alpine-engine/)만 가져가면 된다
   · 렌더러: WebGPU 를 먼저 켜고, 없거나 느리거나 화면이 검으면 WebGL2. 둘 다 안 되면 약속이 깨지고(reject) 부르는 쪽이 정지 그림을 보여 준다
   · 스스로 돌지 않는다. 부르는 쪽이 시각 t 와 카메라를 주면 그 순간을 그린다. 같은 t 면 늘 같은 그림이라 앞뒤로 옮겨 다닐 수 있다
   · 좌표: x 동쪽, z 남쪽(북쪽은 -z), y 해발. 단위 m. 원점은 산마다의 기준점(정상)

   쓰는 법
     USAN_ALPINE.open({ canvas, renderer:''|'webgpu'|'webgl' }) → Promise<무대>
     무대.load('everest','morning') → Promise<지형>     terrain/<이름>.alp 와 <이름>.<빛>.sun. 지형.height(x,z) · 지형.slope(x,z) 는 발 디딜 높이(충돌 계산용)
     무대.size(폭, 높이, DPR) · 무대.render(장면) · 무대.quality(0~3) · 무대.dispose() · 무대.onlost
     장면 = { t, land:지형, look:{…}, cam:{ eye, fwd, up, fov, near, vel }, figs:[…], ropes:[…], plume:[…], lamp:[x,y,z,세기], wind:[x,z,빠르기,땅눈보라], drift:[x,y,z], flakes, wisp, wispT, fade, probe }   probe:true 면 밝기 평균, 'pixels' 면 그린 화소를 약속으로 돌려준다(검사·정지 그림용)
     look.air = [중경, 원경] 은 160 m~1.5 km, 1.5~8 km 에서 더해지는 공기의 흐림(빛이 줄어드는 지수). 0 이면 없음
     look 은 USAN_ALPINE.looks 의 본보기를 섞어(USAN_ALPINE.blend) 쓴다
     figs = { id:'climber1953', x, y, z, yaw, s, lean, lit, bones, face }   id 는 climbers.bin 의 이름(USAN_ALPINE.parts). bones 는 USAN_MOTION 의 자세(사람은 꼭 있어야 한다, 4명까지), face 는 앞(+z)이 도는 각
     puffs = [[x, y, z, 나이 0~1], …]  발이 닿은 자리의 눈가루 16곳까지
   FPV 카메라
     USAN_ALPINE.path(점들) → 고르게 나아가는 매끄러운 곡선(Catmull-Rom). at(s 0~1) 자리 · dir(s) 방향 · len 길이
     USAN_ALPINE.fpv({ path, ease, bank, look, lift, flips:[{ at, len, axis:'pitch'|'roll', turns }] }).pose(u) → { eye, fwd, up, vel방향, speed }
     기울기(bank)는 곡선이 휘는 만큼, 뒤집기(flip)는 부드럽게 시작하고 끝난다. land 와 lift 를 주면 땅에서 lift m 아래로 내려가지 않는다 */
(function (w, d) {
'use strict';
var S = w.USAN_ALPINE_SHADERS, TAU = Math.PI * 2, ME = d.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0];
var MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function mix(a, b, t) { return a + (b - a) * t; }
function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len(a) { return Math.hypot(a[0], a[1], a[2]); }
function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function turn(v, k, a) { var c = Math.cos(a), s = Math.sin(a), x = cross(k, v), q = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * q, v[1] * c + x[1] * s + k[1] * q, v[2] * c + x[2] * s + k[2] * q]; }

/* ═ 1. 일꾼(Worker)에게 맡기는 계산: 무늬와 지형 풀기 ═ */
function noise(N) { /* 기울기(RG) · 구름(B) · 금(A). 이어 붙는 그림. specials/storm-sea/engine.js 의 것을 눈과 바위에 맞게 고쳤다 */
  var P = new Uint8Array(512), i, seed = 7;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
  for (i = 0; i < 256; i++) P[i] = i;
  for (i = 255; i > 0; i--) { var j = rnd() * (i + 1) | 0, t = P[i]; P[i] = P[j]; P[j] = t; }
  for (i = 0; i < 256; i++) P[i + 256] = P[i];
  var GX = [], GY = []; for (i = 0; i < 16; i++) { GX.push(Math.cos(i * Math.PI / 8)); GY.push(Math.sin(i * Math.PI / 8)); }
  function pn(x, y, per, s) {
    var X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, x0 = X % per, y0 = Y % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
    var a = P[P[(x0 + s) & 255] + y0 & 511] & 15, b = P[P[(x1 + s) & 255] + y0 & 511] & 15, c = P[P[(x0 + s) & 255] + y1 & 511] & 15, e = P[P[(x1 + s) & 255] + y1 & 511] & 15;
    var u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    return mix(mix(GX[a] * fx + GY[a] * fy, GX[b] * (fx - 1) + GY[b] * fy, u), mix(GX[c] * fx + GY[c] * (fy - 1), GX[e] * (fx - 1) + GY[e] * (fy - 1), u), v);
  }
  var H = new Float32Array(N * N), B = new Float32Array(N * N), A = new Float32Array(N * N), x, y, o, k;
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    var u = x / N, v = y / N, h = 0, b = 0, c = 0, am = 1; k = y * N + x;
    for (o = 0; o < 6; o++) { var pr = 4 << o; h += (1 - Math.abs(pn(u * pr, v * pr, pr, o * 17 + 3)) * 2) * am; am *= .56; }
    am = 1; for (o = 0; o < 7; o++) { var p2 = 3 << o; b += pn(u * p2, v * p2, p2, o * 31 + 60) * am; am *= .53; }
    am = 1; for (o = 0; o < 4; o++) { var p3 = 9 << o; c = Math.max(c, (1 - Math.abs(pn(u * p3, v * p3, p3, o * 23 + 130)) * 9) * am); am *= .8; }
    H[k] = h; B[k] = b; A[k] = c;
  }
  var L0 = new Uint8Array(N * N * 4), g = N / 30;
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    k = (y * N + x) * 4;
    L0[k] = clamp(.5 + (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * g * .25, 0, 1) * 255;
    L0[k + 1] = clamp(.5 + (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * g * .25, 0, 1) * 255;
    L0[k + 2] = clamp(.5 + B[k / 4] * .82, 0, 1) * 255; L0[k + 3] = clamp(A[k / 4], 0, 1) * 255;
  }
  return mipm(L0, N);
}
function mipm(L0, N) {
  var L = [L0]; for (var n = N; n > 1; n >>= 1) { var s = L[L.length - 1], m = n >> 1, r = new Uint8Array(m * m * 4), x, y, c, a, b; for (y = 0; y < m; y++) for (x = 0; x < m; x++) { a = (y * 2 * n + x * 2) * 4; b = a + n * 4; for (c = 0; c < 4; c++) r[(y * m + x) * 4 + c] = (s[a + c] + s[a + 4 + c] + s[b + c] + s[b + 4 + c] + 2) >> 2; } L.push(r); }
  return L;
}
function mipf(a, N, k) { /* 높이를 반씩 줄인 것 k 벌. 먼 곳의 꼭짓점이 읽는다 */
  var L = []; for (; k > 0; k--, N >>= 1) { var m = N >> 1, r = new Float32Array(m * m), x, y, i; for (y = 0; y < m; y++) for (x = 0; x < m; x++) { i = y * 2 * N + x * 2; r[y * m + x] = (a[i] + a[i + 1] + a[i + N] + a[i + N + 1]) * .25; } L.push(a = r); }
  return L;
}
function unpack(buf) { /* 'ALP1' + 길이 + JSON + deflate */
  var v = new DataView(buf); if (v.getUint32(0) !== 0x414c5031) throw new Error('ALP1'); var n = v.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  return new Response(new Blob([new Uint8Array(buf, 8 + n)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function (b) { return { head: head, data: b }; });
}
function raise(alp, sun) { /* 높이를 되살리고 기울기·그늘 그림과 작은 그림들을 만든다 */
  return Promise.all([unpack(alp), unpack(sun)]).then(function (a) {
    var H = a[0].head, N = H.n, M = H.m, D = new Uint8Array(a[0].data), Z = new Uint8Array(a[1].data), at = 0, out = { head: H, az: a[1].head.az, h: [], k: [], m: [], q: [] };
    H.levels.forEach(function (l, li) {
      var hi = at, lo = at + N * N, ao = lo + N * N, bl = ao + M * M, sn = bl + M * M, q = new Int32Array(N * N), h = new Float32Array(N * N), x, y, k; at = sn + M * M;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) { k = y * N + x; var p = y ? x ? q[k - N] + q[k - 1] - q[k - N - 1] : q[k - N] : x ? q[k - 1] : 0; q[k] = p + ((D[hi + k] << 8 | D[lo + k]) - 32768); h[k] = l.lo + (q[k] & 65535) * l.st; q[k] &= 65535; }
      var m = new Uint8Array(N * N * 4), g = .5 / l.c;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) { k = y * N + x; var x0 = x ? k - 1 : k, x1 = x < N - 1 ? k + 1 : k, y0 = y ? k - N : k, y1 = y < N - 1 ? k + N : k, gx = (h[x0] - h[x1]) * g, gz = (h[y0] - h[y1]) * g, r = 127.5 / Math.sqrt(1 + gx * gx + gz * gz); m[k * 4] = 127.5 + gx * r; m[k * 4 + 1] = 127.5 + gz * r; m[k * 4 + 2] = 128; m[k * 4 + 3] = 255; }
      var w = new Uint8Array(M * M * 4); for (k = 0; k < M * M; k++) { w[k * 4] = D[ao + k]; w[k * 4 + 1] = Z[li * M * M + k]; w[k * 4 + 2] = D[sn + k]; w[k * 4 + 3] = D[bl + k]; }
      out.h.push(h); out.k.push(mipf(h, N, HK)); out.m.push(mipm(m, N)); out.q.push(mipm(w, M));
    });
    return out;
  });
}
var HK = 5, crew = null, jobs = {}, jobN = 0;
function ask(kind, arg, move) {
  var here = function () { return kind === 'noise' ? Promise.resolve(noise(arg)) : raise(arg[0], arg[1]); };
  if (crew === null) {
    try {
      var src = 'var clamp=' + clamp + ',mix=' + mix + ';' + 'var HK=' + HK + ';' + noise + mipm + mipf + unpack + raise + 'onmessage=function(e){var i=e.data[0];Promise.resolve().then(function(){return e.data[1]==="noise"?noise(e.data[2]):raise(e.data[2][0],e.data[2][1])}).then(function(r){var T=[];(Array.isArray(r)?r:[].concat(r.h,[].concat.apply([],r.k),[].concat.apply([],r.m),[].concat.apply([],r.q))).forEach(function(a){T.push(a.buffer)});postMessage([i,r],T)},function(x){postMessage([i,null,String(x)])})}';
      crew = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      crew.onmessage = function (e) { var j = jobs[e.data[0]]; delete jobs[e.data[0]]; if (j) { if (e.data[1]) j[0](e.data[1]); else j[1](new Error(e.data[2])); } };
      crew.onerror = function () { var k = jobs; jobs = {}; crew = false; Object.keys(k).forEach(function (i) { k[i][2]().then(k[i][0], k[i][1]); }); };
    } catch (e) { crew = false; }
  }
  if (!crew) return here();
  return new Promise(function (ok, no) { var i = ++jobN; jobs[i] = [ok, no, here]; crew.postMessage([i, kind, arg]); });
}
function bin(f) { return fetch(BASE + f + VER).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }); }

/* ═ 2. 지형: 발 디딜 높이 ═ */
function Land(name, sun, r) { this.name = name; this.sun = sun; this.az = r.az * Math.PI / 180; this.src = r.head.src; this.n = r.head.n; this.m = r.head.m; this.lv = r.head.levels; this.meta = r.head; this.h = r.h; this.hk = r.k; this.mm = r.m; this.qq = r.q; }
Land.prototype.one = function (x, z, i) {
  var l = this.lv[i], N = this.n, u = clamp((x - l.x) / l.c + N / 2 - .5, 0, N - 1.001), v = clamp((z - l.z) / l.c + N / 2 - .5, 0, N - 1.001), X = u | 0, Y = v | 0, a = u - X, b = v - Y, h = this.h[i], k = Y * N + X;
  return mix(mix(h[k], h[k + 1], a), mix(h[k + N], h[k + N + 1], a), b);
};
Land.prototype.height = function (x, z) { var y = this.one(x, z, 0); for (var i = 1; i < this.lv.length; i++) { var l = this.lv[i], e = Math.max(Math.abs(x - l.x), Math.abs(z - l.z)) / (l.c * 1024), a = 1 - ss(.43, .49, e); if (a > 0) y = mix(y, this.one(x, z, i), a); } return y; };
Land.prototype.slope = function (x, z, e) { e = e || 2; return [(this.height(x + e, z) - this.height(x - e, z)) / (2 * e), (this.height(x, z + e) - this.height(x, z - e)) / (2 * e)]; };

/* ═ 3. 그릴 것 ═ */
var SM = 1024, FIGA = [[0, 's4', 0], [1, 'b4', 8], [2, 'u4', 12], [3, 'f1', 0, 1]];
var PIPES = {
  cast: { s: S.CAST, to: 'shadow', stride: 16, at: FIGA }, fig: { s: S.FIG, stride: 16, at: FIGA, z: 'write' },
  land: { s: S.LAND, stride: 8, at: [[0, 'f2', 0]], z: 'write' }, sky: { s: S.SKY, z: 'le' }, cloud: { s: S.CLOUD, blend: 'pre', z: 'less' },
  rope: { s: S.ROPE, blend: 'pre', z: 'less' }, plume: { s: S.PLUME, blend: 'pre', z: 'less' }, puff: { s: S.PUFF, blend: 'pre', z: 'less' }, glow: { s: S.GLOW, blend: 'pre', z: 'less' }, flake: { s: S.FLAKE, blend: 'pre', z: 'less' }, veil: { s: S.VEIL, blend: 'pre', z: 'any' }
};
var UN = 0, UO = {}; S.UBO.forEach(function (x) { UO[x[0]] = UN; UN += (x[1] === 'mat4' ? 16 : 4) * (x[2] || 1); });
function sheet(nx, ny) { var v = new Float32Array((nx + 1) * (ny + 1) * 2), i = new Uint32Array(nx * ny * 6), k = 0, x, y; for (y = 0; y <= ny; y++) for (x = 0; x <= nx; x++) { v[k++] = x / nx * 2 - 1; v[k++] = y / ny; } k = 0; for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) { var a = y * (nx + 1) + x, b = a + nx + 1; i[k++] = a; i[k++] = a + 1; i[k++] = b; i[k++] = a + 1; i[k++] = b + 1; i[k++] = b; } return { v: v, i: i }; }
/* 한 장면의 순서. G = 렌더러, F = 그릴 수 */
function order(F, go) {
  F.figs.forEach(function (f, i) { go('fig', f.ni, f.i0, i); });
  go('land'); go('sky'); if (F.cloud) go('cloud'); if (F.rope) go('rope', 6, 0, 0, F.rope * 16); if (F.plume) go('plume', 6, 0, 0, F.plume); if (F.puff) go('puff', 6, 0, 0, F.puff * 14); if (F.glow) go('glow', 6, 0, 0, 2); if (F.flake) go('flake', 6, 0, 0, F.flake); if (F.veil) go('veil');
}

/* ── WebGPU ── */
function openGPU(cv, data, D, force) {
  var late = function (ms) { return new Promise(function (_, no) { setTimeout(function () { no(new Error('late')); }, ms); }); };
  if (!navigator.gpu) return Promise.reject(new Error('none'));
  return Promise.race([navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), late(4000)]).then(function (ad) {
    if (!ad) throw new Error('adapter');
    var soft = ad.isFallbackAdapter || ad.info && ad.info.isFallbackAdapter;
    if (!force && (soft || MOBILE && navigator.deviceMemory && navigator.deviceMemory <= 4 || ad.limits.maxTextureDimension2D < 8192)) throw new Error('low');
    return Promise.race([ad.requestDevice(), late(6000)]);
  }).then(function (dv) {
    var G = { name: 'WebGPU', lost: null, bad: false }, fmt = navigator.gpu.getPreferredCanvasFormat(), cx = cv.getContext('webgpu'), dead = false; if (!cx) throw new Error('context');
    cx.configure({ device: dv, format: fmt, alphaMode: 'opaque', usage: 0x10 | 0x01 });
    dv.lost.then(function () { if (!dead && G.lost) G.lost(); });
    dv.addEventListener('uncapturederror', function (e) { e.preventDefault(); G.err = e.error && e.error.message; if (!dead && !G.bad) { G.bad = true; if (G.lost) G.lost(); } });
    function buf(a, u) { var b = dv.createBuffer({ size: a.byteLength + 3 & ~3, usage: u | 8 }); dv.queue.writeBuffer(b, 0, a.buffer, a.byteOffset, a.byteLength); return b; }
    function put2(t, m, lay, n, bpp) { dv.queue.writeTexture({ texture: t, mipLevel: m[0], origin: [0, 0, lay] }, m[1], { bytesPerRow: n * bpp, rowsPerImage: n }, [n, n, 1]); }
    var ub = dv.createBuffer({ size: UN * 4, usage: 0x40 | 8 }), tn = dv.createTexture({ size: [data.N, data.N], format: 'rgba8unorm', mipLevelCount: data.noise.length, usage: 4 | 2 }); data.noise.forEach(function (m, i) { put2(tn, [i, m], 0, data.N >> i, 4); });
    var dn = data.detail[0].width, td = dv.createTexture({ size: [dn, dn], format: 'rgba8unorm', mipLevelCount: data.detail.length, usage: 4 | 2 | 16 }); data.detail.forEach(function (b, i) { dv.queue.copyExternalImageToTexture({ source: b }, { texture: td, mipLevel: i }, [dn >> i, dn >> i]); });
    var sn = dv.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' }), sm = dv.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' }), sc = dv.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
    var shT = dv.createTexture({ size: [SM, SM], format: 'depth32float', usage: 4 | 16 }), shV = shT.createView(), Z1 = dv.createTexture({ size: [1, 1], format: 'depth32float', usage: 4 | 16 }).createView(), AR = { viewDimension: '2d-array' };
    var lay = dv.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 3, texture: {} }, { binding: 2, visibility: 3, sampler: {} }, { binding: 3, visibility: 3, texture: AR }, { binding: 4, visibility: 3, texture: AR }, { binding: 5, visibility: 3, sampler: {} }, { binding: 6, visibility: 3, texture: { viewDimension: '2d-array', sampleType: 'unfilterable-float' } }, { binding: 7, visibility: 2, texture: { sampleType: 'depth' } }, { binding: 8, visibility: 2, sampler: { type: 'comparison' } }, { binding: 9, visibility: 3, texture: {} }] });
    var pl = dv.createPipelineLayout({ bindGroupLayouts: [lay] }), pipes = {}, VF = { f1: 'float32', f2: 'float32x2', s4: 'snorm16x4', b4: 'snorm8x4', u4: 'unorm8x4' }, PRE = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    dv.pushErrorScope('validation');
    var work = Object.keys(PIPES).map(function (k) {
      var p = PIPES[k], m = dv.createShaderModule({ code: S.toWGSL(p.s, D) }), B = [];
      if (p.at) { B.push({ arrayStride: p.stride, attributes: p.at.filter(function (a) { return !a[3]; }).map(function (a) { return { shaderLocation: a[0], format: VF[a[1]], offset: a[2] }; }) }); p.at.forEach(function (a) { if (a[3]) B.push({ arrayStride: 4, stepMode: 'instance', attributes: [{ shaderLocation: a[0], format: VF[a[1]], offset: 0 }] }); }); }
      var o = { layout: pl, vertex: { module: m, entryPoint: 'vs', buffers: B }, primitive: { topology: 'triangle-list' } };
      if (p.s.fs) o.fragment = { module: m, entryPoint: 'fs', targets: [{ format: fmt, blend: p.blend ? PRE : undefined }] };
      if (p.to === 'shadow') o.depthStencil = { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 2 };
      else { o.depthStencil = { format: 'depth32float', depthWriteEnabled: p.z === 'write', depthCompare: p.z === 'any' ? 'always' : p.z === 'le' ? 'less-equal' : 'less' }; o.multisample = { count: 4 }; }
      return dv.createRenderPipelineAsync(o).then(function (x) { pipes[k] = x; });
    });
    var B = { grid: buf(data.grid.v, 0x20), gridI: buf(data.grid.i, 0x10), fig: buf(data.fig.v, 0x20), figI: buf(data.fig.i, 0x10), ids: buf(new Float32Array(12).map(function (_, i) { return i; }), 0x20) }, msT = null, dpT = null, W = 0, H = 0;
    G.figs = function (q) { var a = B.fig, b = B.figI; B.fig = buf(q.v, 0x20); B.figI = buf(q.i, 0x10); a.destroy(); b.destroy(); };
    G.max = Math.min(8192, dv.limits.maxTextureDimension2D);
    G.land = function (L) {
      var n = L.lv.length, T = { m: dv.createTexture({ size: [L.n, L.n, n], format: 'rgba8unorm', mipLevelCount: L.mm[0].length, usage: 4 | 2 }), q: dv.createTexture({ size: [L.m, L.m, n], format: 'rgba8unorm', mipLevelCount: L.qq[0].length, usage: 4 | 2 }), h: dv.createTexture({ size: [L.n, L.n, n], format: 'r32float', mipLevelCount: HK + 1, usage: 4 | 2 }) };
      for (var i = 0; i < n; i++) { L.mm[i].forEach(function (x, j) { put2(T.m, [j, x], i, L.n >> j, 4); }); L.qq[i].forEach(function (x, j) { put2(T.q, [j, x], i, L.m >> j, 4); }); put2(T.h, [0, L.h[i]], i, L.n, 4); L.hk[i].forEach(function (x, j) { put2(T.h, [j + 1, x], i, L.n >> j + 1, 4); }); }
      function grp(z) { return dv.createBindGroup({ layout: lay, entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: tn.createView() }, { binding: 2, resource: sn }, { binding: 3, resource: T.m.createView({ dimension: '2d-array' }) }, { binding: 4, resource: T.q.createView({ dimension: '2d-array' }) }, { binding: 5, resource: sm }, { binding: 6, resource: T.h.createView({ dimension: '2d-array' }) }, { binding: 7, resource: z }, { binding: 8, resource: sc }, { binding: 9, resource: td.createView() }] }); }
      T.g = [grp(Z1), grp(shV)]; T.free = function () { T.m.destroy(); T.q.destroy(); T.h.destroy(); }; return T;
    };
    G.size = function (w1, h1) { if (msT) { msT.destroy(); dpT.destroy(); } W = cv.width = w1; H = cv.height = h1; msT = dv.createTexture({ size: [W, H], sampleCount: 4, format: fmt, usage: 16 }); dpT = dv.createTexture({ size: [W, H], sampleCount: 4, format: 'depth32float', usage: 16 }); };
    G.grid = function (g) { B.grid.destroy(); B.gridI.destroy(); data.grid = g; B.grid = buf(g.v, 0x20); B.gridI = buf(g.i, 0x10); };
    G.frame = function (U, F, T) {
      dv.queue.writeBuffer(ub, 0, U); var e = dv.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: shV, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
      p.setBindGroup(0, T.g[0]); p.setPipeline(pipes.cast); p.setVertexBuffer(0, B.fig); p.setIndexBuffer(B.figI, 'uint32'); F.figs.forEach(function (f, i) { p.setVertexBuffer(1, B.ids, i * 4); p.drawIndexed(f.ni, 1, f.i0); }); p.end();
      var out = cx.getCurrentTexture(); p = e.beginRenderPass({ colorAttachments: [{ view: msT.createView(), resolveTarget: out.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [.5, .55, .6, 1] }], depthStencilAttachment: { view: dpT.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } }); p.setBindGroup(0, T.g[1]);
      order(F, function (k, n, i0, id, inst) { p.setPipeline(pipes[k]);
        if (k === 'fig') { p.setVertexBuffer(0, B.fig); p.setVertexBuffer(1, B.ids, id * 4); p.setIndexBuffer(B.figI, 'uint32'); p.drawIndexed(n, 1, i0); }
        else if (k === 'land') { p.setVertexBuffer(0, B.grid); p.setIndexBuffer(B.gridI, 'uint32'); p.drawIndexed(data.grid.i.length); }
        else p.draw(n || 3, inst || 1); }); p.end();
      var rb = null; if (F.probe) { var bp = Math.ceil(W * 4 / 256) * 256; rb = dv.createBuffer({ size: bp * H, usage: 1 | 8 }); e.copyTextureToBuffer({ texture: out }, { buffer: rb, bytesPerRow: bp }, [W, H]); }
      dv.queue.submit([e.finish()]); if (rb) return rb.mapAsync(1).then(function () { var px = new Uint8Array(rb.getMappedRange()), v = F.probe === 'pixels' ? { w: W, h: H, stride: bp, format: fmt, data: px.slice() } : lum(px, bp, W, H); rb.unmap(); rb.destroy(); return v; });
    };
    G.kill = function () { dead = true; try { dv.destroy(); } catch (e) {} };
    return Promise.race([Promise.all(work), late(25000)]).then(function () { return dv.popErrorScope(); }).then(function (er) { if (er) throw new Error('shader ' + er.message); return G; }).catch(function (e) { G.kill(); throw e; });
  });
}

/* ── WebGL2 ── */
function openGL(cv, data, D) {
  var g = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!g) throw new Error('webgl2');
  var G = { name: 'WebGL', lost: null }, dead = false, pr = {}, par = g.getExtension('KHR_parallel_shader_compile');
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (!dead && G.lost) G.lost(); });
  function sh(t, s) { var x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }
  Object.keys(PIPES).forEach(function (k) { var c = S.toGLSL(PIPES[k].s, D), p = g.createProgram(); p._s = [sh(g.VERTEX_SHADER, c.vs), sh(g.FRAGMENT_SHADER, c.fs)]; g.attachShader(p, p._s[0]); g.attachShader(p, p._s[1]); g.linkProgram(p); pr[k] = p; });
  function finish() { Object.keys(pr).forEach(function (k) { var p = pr[k]; if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('shader ' + k + ' ' + (g.getShaderInfoLog(p._s[0]) || '') + (g.getShaderInfoLog(p._s[1]) || '') + g.getProgramInfoLog(p)); g.uniformBlockBinding(p, g.getUniformBlockIndex(p, 'UB'), 0); g.useProgram(p); ['tN', 'tM', 'tQ', 'tH', 'tS', 'tD'].forEach(function (n, i) { var l = g.getUniformLocation(p, n); if (l) g.uniform1i(l, i); }); }); }
  function buf(t, a, u) { var b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, a, u || g.STATIC_DRAW); return b; }
  var ub = buf(g.UNIFORM_BUFFER, UN * 4, g.DYNAMIC_DRAW); g.bindBufferBase(g.UNIFORM_BUFFER, 0, ub);
  var FT = { f1: [1, g.FLOAT, false], f2: [2, g.FLOAT, false], s4: [4, g.SHORT, true], b4: [4, g.BYTE, true], u4: [4, g.UNSIGNED_BYTE, true] };
  function vao(p, vb, ib, id, off) { var v = g.createVertexArray(); g.bindVertexArray(v); p.at.forEach(function (a) { var f = FT[a[1]]; g.bindBuffer(g.ARRAY_BUFFER, a[3] ? id : vb); g.enableVertexAttribArray(a[0]); g.vertexAttribPointer(a[0], f[0], f[1], f[2], a[3] ? 4 : p.stride, a[3] ? off : a[2]); if (a[3]) g.vertexAttribDivisor(a[0], 1); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bindVertexArray(null); return v; }
  var fv = buf(g.ARRAY_BUFFER, data.fig.v), fi = buf(g.ELEMENT_ARRAY_BUFFER, data.fig.i), ids = buf(g.ARRAY_BUFFER, new Float32Array(12).map(function (_, i) { return i; })), V = { fig: [], none: g.createVertexArray() };
  for (var i = 0; i < 12; i++) V.fig.push(vao(PIPES.fig, fv, fi, ids, i * 4));
  G.figs = function (q) { g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, fv); g.bufferData(g.ARRAY_BUFFER, q.v, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, fi); g.bufferData(g.ELEMENT_ARRAY_BUFFER, q.i, g.STATIC_DRAW); };
  G.grid = function (q) { data.grid = q; if (V.land) g.deleteVertexArray(V.land); V.land = vao(PIPES.land, buf(g.ARRAY_BUFFER, q.v), buf(g.ELEMENT_ARRAY_BUFFER, q.i)); }; G.grid(data.grid);
  function par2(t, mn, mg, wr) { g.texParameteri(t, g.TEXTURE_MIN_FILTER, mn); g.texParameteri(t, g.TEXTURE_MAG_FILTER, mg); g.texParameteri(t, g.TEXTURE_WRAP_S, wr); g.texParameteri(t, g.TEXTURE_WRAP_T, wr); }
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, g.createTexture()); data.noise.forEach(function (m, j) { g.texImage2D(g.TEXTURE_2D, j, g.RGBA8, data.N >> j, data.N >> j, 0, g.RGBA, g.UNSIGNED_BYTE, m); }); par2(g.TEXTURE_2D, g.LINEAR_MIPMAP_LINEAR, g.LINEAR, g.REPEAT);
  g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, data.detail[0]); g.generateMipmap(g.TEXTURE_2D); par2(g.TEXTURE_2D, g.LINEAR_MIPMAP_LINEAR, g.LINEAR, g.REPEAT);
  function depth(n) { var t = g.createTexture(); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, n, n, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); par2(g.TEXTURE_2D, g.LINEAR, g.LINEAR, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); return t; }
  var z1 = depth(1), ts = depth(SM), fs = g.createFramebuffer(), W = 0, H = 0; g.bindFramebuffer(g.FRAMEBUFFER, fs); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, ts, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); g.bindFramebuffer(g.FRAMEBUFFER, null);
  G.max = Math.min(8192, g.getParameter(g.MAX_RENDERBUFFER_SIZE));
  G.land = function (L) {
    var n = L.lv.length, A = g.TEXTURE_2D_ARRAY;
    function arr(fmt, N, mips, f2, ty, get, mn, mg) { var t = g.createTexture(); g.activeTexture(g.TEXTURE1); g.bindTexture(A, t); g.texStorage3D(A, mips, fmt, N, N, n); for (var k = 0; k < n; k++) for (var j = 0; j < mips; j++) g.texSubImage3D(A, j, 0, 0, k, N >> j, N >> j, 1, f2, ty, get(k, j)); par2(A, mn, mg, g.CLAMP_TO_EDGE); return t; }
    var T = { m: arr(g.RGBA8, L.n, L.mm[0].length, g.RGBA, g.UNSIGNED_BYTE, function (k, j) { return L.mm[k][j]; }, g.LINEAR_MIPMAP_LINEAR, g.LINEAR), q: arr(g.RGBA8, L.m, L.qq[0].length, g.RGBA, g.UNSIGNED_BYTE, function (k, j) { return L.qq[k][j]; }, g.LINEAR_MIPMAP_LINEAR, g.LINEAR), h: arr(g.R32F, L.n, HK + 1, g.RED, g.FLOAT, function (k, j) { return j ? L.hk[k][j - 1] : L.h[k]; }, g.NEAREST_MIPMAP_NEAREST, g.NEAREST) };
    T.free = function () { g.deleteTexture(T.m); g.deleteTexture(T.q); g.deleteTexture(T.h); }; return T;
  };
  G.size = function (a, b) { W = cv.width = a; H = cv.height = b; };
  G.frame = function (U, F, T) {
    g.bindBuffer(g.UNIFORM_BUFFER, ub); g.bufferSubData(g.UNIFORM_BUFFER, 0, U); [T.m, T.q, T.h].forEach(function (t, j) { g.activeTexture(g.TEXTURE1 + j); g.bindTexture(g.TEXTURE_2D_ARRAY, t); });
    g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, z1); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS);
    g.bindFramebuffer(g.FRAMEBUFFER, fs); g.viewport(0, 0, SM, SM); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 2); g.useProgram(pr.cast); F.figs.forEach(function (f, j) { g.bindVertexArray(V.fig[j]); g.drawElementsInstanced(g.TRIANGLES, f.ni, g.UNSIGNED_INT, f.i0 * 4, 1); }); g.disable(g.POLYGON_OFFSET_FILL);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.bindTexture(g.TEXTURE_2D, ts); g.clearColor(.5, .55, .6, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE);
    order(F, function (k, n, i0, id, inst) { var p = PIPES[k]; g.useProgram(pr[k]); if (p.blend) g.enable(g.BLEND); else g.disable(g.BLEND); g.depthMask(p.z === 'write'); g.depthFunc(p.z === 'any' ? g.ALWAYS : p.z === 'le' ? g.LEQUAL : g.LESS);
      if (k === 'fig') { g.bindVertexArray(V.fig[id]); g.drawElementsInstanced(g.TRIANGLES, n, g.UNSIGNED_INT, i0 * 4, 1); }
      else if (k === 'land') { g.bindVertexArray(V.land); g.drawElements(g.TRIANGLES, data.grid.i.length, g.UNSIGNED_INT, 0); }
      else { g.bindVertexArray(V.none); if (inst) g.drawArraysInstanced(g.TRIANGLES, 0, n, inst); else g.drawArrays(g.TRIANGLES, 0, 3); } });
    g.bindVertexArray(null); g.depthMask(true); g.disable(g.BLEND);
    if (F.probe) { if (g.isContextLost()) return Promise.resolve(0); var a = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return Promise.resolve(F.probe === 'pixels' ? { w: W, h: H, stride: W * 4, format: 'rgba8unorm-flipped', data: a } : lum(a, W * 4, W, H)); }
  };
  G.kill = function () { dead = true; var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  return new Promise(function (ok, no) { var t = performance.now(); (function wt() {
    if (par && performance.now() - t < 20000 && Object.keys(pr).some(function (k) { return !g.getProgramParameter(pr[k], par.COMPLETION_STATUS_KHR); })) { setTimeout(wt, 30); return; }
    try { finish(); ok(G); } catch (e) { G.kill(); no(e); } })(); });
}
function lum(a, bp, W, H) { var s = 0, n = 0; for (var y = 4; y < H; y += Math.max(1, H / 40 | 0)) for (var x = 4; x < W; x += Math.max(1, W / 40 | 0)) { var k = y * bp + x * 4; s += a[k] + a[k + 1] + a[k + 2]; n += 3; } return s / n; }

/* ═ 4. 날씨와 빛의 본보기 ═ 색은 선형 값. sun=[높이(도), 세기] · 방위는 지형의 .sun 이 정한다 */
var LOOKS = { /* 눈이 편한 톤(2027-01-02): 해는 낮추고 데우며, 그늘의 하늘빛은 올리고 푸른 기를 덜었다 */
  clear:  { sun: [33, 2.75], sunc: [1, .91, .775], zen: [.032, .084, .215], hor: [.30, .43, .60], cirrus: .45, star: 0, amb: [.225, .300, .440], belt: 0, fog: [.54, .60, .67], haze: .000030, air: [.30, .62], layer: [0, 60, 0], storm: 0, sea: [0, 90, 9000, 0], snow: [5200, 1, .25], exp: .42, vig: .14 },
  high:   { sun: [28, 2.85], sunc: [1, .90, .765], zen: [.018, .050, .142], hor: [.22, .35, .54], cirrus: .40, star: 0, amb: [.190, .262, .395], belt: 0, fog: [.50, .57, .66], haze: .000022, air: [.26, .56], layer: [6900, 70, .0016], storm: 0, sea: [6850, 210, 9000, 1], snow: [5300, 1, .12], exp: .40, vig: .15 },
  dusk:   { sun: [6, 2.35], sunc: [1, .54, .27], zen: [.034, .048, .110], hor: [.41, .29, .27], cirrus: .8, star: 0, amb: [.145, .152, .262], belt: .28, fog: [.42, .34, .38], haze: .000028, air: [.14, .24], layer: [0, 60, 0], storm: 0, sea: [0, 90, 2600, 0], snow: [5200, 1, .25], exp: .72, vig: .18 },
  storm:  { sun: [9, .22], sunc: [.9, .85, .8], zen: [.11, .13, .16], hor: [.20, .235, .285], cirrus: 0, star: 0, amb: [.215, .262, .335], belt: 0, fog: [.235, .280, .350], haze: .00004, air: [0, 0], layer: [8600, 46, .010], storm: .010, sea: [8600, 60, 2400, 0], snow: [5200, 1, .8], exp: .95, vig: .18 }
};
function blend(a, b, t) { var o = {}; Object.keys(a).forEach(function (k) { var x = a[k], y = b[k]; o[k] = Array.isArray(x) ? x.map(function (v, i) { return mix(v, y[i], t); }) : mix(x, y, t); }); return o; }
function look(name, over) { var o = blend(LOOKS[name], LOOKS[name], 0); if (over) Object.keys(over).forEach(function (k) { o[k] = over[k]; }); return o; }

/* ═ 5. 카메라 길 ═ */
function path(P) { /* 점 사이를 길이에 맞춰 잇는 곡선(centripetal Catmull-Rom). 고르게 나아가도록 길이 표를 만든다 */
  var n = P.length, K = [add(P[0], sub(P[1], P[0]), -1)].concat(P, [add(P[n - 1], sub(P[n - 1], P[n - 2]), 1)]), T = [0], i, Q = [], R = [0], m = (n - 1) * 24;
  for (i = 1; i < K.length; i++) T.push(T[i - 1] + Math.sqrt(Math.max(len(sub(K[i], K[i - 1])), 1e-4)));
  function raw(u) { var k = clamp(Math.floor(u), 0, n - 2) + 1, t = mix(T[k], T[k + 1], u - (k - 1)), l = function (a, b, ta, tb) { var f = (t - ta) / (tb - ta); return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; }, a = l(K[k - 1], K[k], T[k - 1], T[k]), b = l(K[k], K[k + 1], T[k], T[k + 1]), c = l(K[k + 1], K[k + 2], T[k + 1], T[k + 2]); return l(l(a, b, T[k - 1], T[k + 1]), l(b, c, T[k], T[k + 2]), T[k], T[k + 1]); }
  for (i = 0; i <= m; i++) { Q.push(raw(i / 24)); if (i) R.push(R[i - 1] + len(sub(Q[i], Q[i - 1]))); }
  function at(s) { var x = clamp(s, 0, 1) * R[m], a = 0, b = m; while (b - a > 1) { var c = a + b >> 1; if (R[c] <= x) a = c; else b = c; } return raw((a + (x - R[a]) / Math.max(R[b] - R[a], 1e-6)) / 24); }
  /* 몇 번째 점을 지나는 때(0~1). 장면 시간을 점에 맞출 때 쓴다 */
  return { at: at, len: R[m], knot: function (i) { return R[i * 24] / R[m]; }, dir: function (s, e) { e = e || .004; return norm(sub(at(Math.min(1, s + e)), at(Math.max(0, s - e)))); } };
}
function smooth5(x) { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
function fpv(o) {
  var P = o.path, E = o.ease || function (u) { return u; }, bank = o.bank === undefined ? 1 : o.bank, ah = (o.look || 26) / P.len, flips = o.flips || [];
  function eye(s) { var p = P.at(s); if (o.land && o.lift) { var y = o.land.height(p[0], p[2]) + o.lift; if (p[1] < y) p[1] = y; } return p; }
  return { pose: function (u) {
    var s = E(u), p = eye(s), h = .0015, q = eye(Math.min(1, E(Math.min(1, u + h)))), v = sub(q, p), sp = len(v) / h, f = norm(sub(P.at(Math.min(1, s + ah)), p)); if (s > 1 - ah) f = norm(add(f, P.dir(1), (s - 1 + ah) / ah * 2));
    /* 기울기: 앞뒤 방향의 차이만큼 안쪽으로 눕는다 */
    var a = P.dir(Math.max(0, s - ah * .6)), b = P.dir(Math.min(1, s + ah * .9)), yaw = Math.atan2(a[0] * b[2] - a[2] * b[0], a[0] * b[0] + a[2] * b[2]), up = [0, 1, 0], r = norm(cross(f, up)), U = cross(r, f); U = turn(U, f, clamp(yaw * 1.15, -1.05, 1.05) * bank);
    if (o.aim) { var k = o.aim(u); if (k && k[1] > 0) { var g = norm(sub(k[0], p)), m = norm(add(add([0, 0, 0], f, 1 - k[1]), g, k[1])); r = norm(cross(m, up)); U = norm(add(add([0, 0, 0], U, 1 - k[1]), cross(r, m), k[1])); U = norm(add(U, m, -dot(U, m))); f = m; } }
    flips.forEach(function (x) { var t = smooth5((u - x.at) / x.len) * TAU * (x.turns || 1); if (!t) return; if (x.axis === 'roll') U = turn(U, f, t); else { var R1 = cross(f, U); f = turn(f, R1, t); U = turn(U, R1, t); } });
    return { eye: p, fwd: f, up: U, vel: norm(v), speed: sp };
  } };
}
function aim(eye, at, roll) { var f = norm(sub(at, eye)), r = norm(cross(f, [0, 1, 0])), U = cross(r, f); return { eye: eye, fwd: f, up: roll ? turn(U, f, roll) : U }; }

/* ═ 6. 무대 ═ */
var TIERS = [{ dpr: 1.5, flake: 1, plume: 1, grid: [430, 880] }, { dpr: 1.25, flake: .7, plume: .75, grid: [360, 660] }, { dpr: 1, flake: .5, plume: .5, grid: [280, 480] }, { dpr: .75, flake: .3, plume: .35, grid: [220, 360] }];
function Stage(cv, G, data, kind) { this.cv = cv; this.G = G; this.data = data; this.renderer = G.name; this.U = new Float32Array(UN); this.tier = 0; this.onlost = null; this.keep = []; this.W = this.H = 2; var me = this; G.lost = function () { if (me.onlost) me.onlost(me); }; }
Stage.prototype.load = function (name, sun) {
  var key = name + '.' + sun, L = CACHE[key], k = Object.keys(CACHE);
  if (L) { delete CACHE[key]; CACHE[key] = L; } else if (k.length >= (MOBILE ? 2 : 3)) delete CACHE[k[0]];      /* 지형 하나가 약 45 MB 라 몇 벌만 들고 있는다 */
  if (!L) L = CACHE[key] = Promise.all([bin('terrain/' + name + '.alp'), bin('terrain/' + key + '.sun')]).then(function (a) { return ask('land', a); }).then(function (r) { return new Land(name, sun, r); });
  L.catch(function () { delete CACHE[key]; }); return L.then(function (x) { return x; });
};
var CACHE = {};
/* 지형 그림은 두 벌만 그래픽 기억장치에 둔다 */
Stage.prototype.bind = function (L) { var k = this.keep, i; for (i = 0; i < k.length; i++) if (k[i][0] === L) { k.push(k.splice(i, 1)[0]); return k[k.length - 1][1]; } if (k.length > 1) k.shift()[1].free(); var T = this.G.land(L); k.push([L, T]); return T; };
Stage.prototype.size = function (w1, h1, dpr) { var q = TIERS[this.tier], r = Math.min(dpr || 1, q.dpr); if (q.dpr < 1) r = q.dpr; var k = Math.min(1, this.G.max / Math.max(w1 * r, h1 * r)), W = Math.max(2, Math.round(w1 * r * k)), H = Math.max(2, Math.round(h1 * r * k)); if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.G.size(W, H); };
Stage.prototype.quality = function (t) { t = clamp(t | 0, 0, 3); if (t === this.tier) return; this.tier = t; var g = TIERS[Math.max(t, MOBILE ? 2 : this.G.name === 'WebGPU' ? 0 : 1)].grid; if (g[0] !== this.gx) { this.gx = g[0]; this.gy = g[1]; this.G.grid(sheet(g[0], g[1])); } };
Stage.prototype.dispose = function () { this.G.lost = null; this.G.kill(); };
Stage.prototype.render = function (f) {
  var me = this, U = this.U, L = f.land, C = f.cam, K = f.look, T = this.bind(L), W = this.W, H = this.H, asp = W / H, i, gpu = this.G.name === 'WebGPU', q = TIERS[this.tier];
  function put(k, a, b, c, e, o) { o = UO[k] + (o || 0) * 4; U[o] = a; U[o + 1] = b; U[o + 2] = c; U[o + 3] = e; }
  var fz = norm(C.fwd), X = norm(cross(fz, C.up)), Y = cross(X, fz), th = Math.tan(C.fov / 2), e = C.eye, clear = Math.max(.5, e[1] - L.height(e[0], e[2])), n = C.near || clamp(clear * .12, .12, 1.2), fr = 46000, P = [1 / (th * asp), 1 / th], m = new Float32Array(16);
  /* 카메라: 물체의 자리를 해발 그대로 쓰므로 높이에서 정밀도가 모자라지 않게 near 를 지면과의 거리로 정한다 */
  var A = gpu ? fr / (n - fr) : (fr + n) / (n - fr), B = gpu ? n * fr / (n - fr) : 2 * fr * n / (n - fr);
  for (i = 0; i < 3; i++) { m[i * 4] = X[i] * P[0]; m[i * 4 + 1] = Y[i] * P[1]; m[i * 4 + 2] = -fz[i] * A; m[i * 4 + 3] = fz[i]; }
  m[12] = -dot(X, e) * P[0]; m[13] = -dot(Y, e) * P[1]; m[14] = dot(fz, e) * A + B; m[15] = -dot(fz, e); U.set(m, UO.vp);
  put('cam', e[0], e[1], e[2], f.t); put('cx', X[0], X[1], X[2], th * asp); put('cy', Y[0], Y[1], Y[2], th); put('cz', fz[0], fz[1], fz[2], 0); put('res', W, H, 2 * th / H, K.exp);
  var el = K.sun[0] * Math.PI / 180, sd = [Math.sin(L.az) * Math.cos(el), Math.sin(el), -Math.cos(L.az) * Math.cos(el)];
  put('sun', sd[0], sd[1], sd[2], K.sun[1]); put('sunc', K.sunc[0], K.sunc[1], K.sunc[2], Math.tan(el)); put('skz', K.zen[0], K.zen[1], K.zen[2], K.star); put('skh', K.hor[0], K.hor[1], K.hor[2], K.cirrus); put('amb', K.amb[0], K.amb[1], K.amb[2], K.belt);
  put('fgc', K.fog[0], K.fog[1], K.fog[2], K.haze); put('fgl', K.layer[0], K.layer[1], K.layer[2], K.storm); put('cld', K.sea[0], K.sea[1], K.sea[2], K.sea[3]); put('par', K.snow[0], { everest: 0, k2: 1, montblanc: 2 }[L.name] === undefined ? 3 : { everest: 0, k2: 1, montblanc: 2 }[L.name], K.snow[1], K.snow[2]);
  var wd = f.wind || [1, 0, 6, 0], wl = Math.hypot(wd[0], wd[1]) || 1; put('wnd', wd[0] / wl, wd[1] / wl, wd[2], wd[3]);
  /* 지형 격자: 보이는 쪽으로만 편다. 아래나 위를 볼 때는 한 바퀴를 다 덮는다 */
  var hx = Math.hypot(fz[0], fz[2]), tilt = Math.asin(clamp(Math.abs(fz[1]), 0, 1)), dg = Math.atan(Math.hypot(th * asp, th)), all = tilt + dg > 1.42, ha = all ? Math.PI : Math.min(Math.PI, Math.asin(clamp(Math.sin(dg) / Math.cos(tilt), 0, 1)) + .10), bk = all ? 0 : Math.min(clear * .7 + 1, 400);
  var fx = fz[0] / (hx || 1), fzz = fz[2] / (hx || 1); put('grd', e[0] - fx * bk, e[2] - fzz * bk, ha, Math.atan2(fx, -fzz)); var g0 = clamp(clear * .10, .25, 30); put('gr2', g0, 16200, L.lv.length, Math.log(16200 / g0) / this.gy); put('hz3', K.air[0], K.air[1], 2 * ha / this.gx, 0);
  var cv = C.vel || [0, 0, 0], sh = f.shutter === undefined ? .022 : f.shutter, ws = f.flakeV || [wd[0] / wl * wd[2], -1.4, wd[1] / wl * wd[2]]; put('vel', ws[0] - cv[0], ws[1] - cv[1], ws[2] - cv[2], sh); var dr = f.drift || [ws[0] * f.t, ws[1] * f.t, ws[2] * f.t]; put('flk', dr[0], dr[1], dr[2], f.flakes || 0);
  put('pst', K.vig, f.wisp || 0, f.fade || 0, f.wispT || 0); var lp = f.lamp || [0, 0, 0, 0]; put('lmp', lp[0], lp[1], lp[2], lp[3]);
  for (i = 0; i < 4; i++) { var l = L.lv[Math.min(i, L.lv.length - 1)]; put('lv', l.x, l.z, l.c, 0, i); }
  var dt = ultra(); if (dt && !this.more) { this.more = 1; finer(this); }
  var draw = [], nb = 0; (f.figs || []).slice(0, 12).forEach(function (o, j) { var p = me.data.fig.id[o.id]; if (!p) return; var j1 = draw.length; draw.push(p); put('fig', o.x, o.y, o.z, o.yaw || 0, j1 * 2); var sl = -1; if (o.bones && nb < 4) { sl = nb++ * 42; skin(U, UO.bon + sl * 4, o.bones, o.face || 0, o.s || 1); } put('fig', o.s || 1, sl, o.lean || 0, o.lit || 0, j1 * 2 + 1);
    /* 울트라에서 가까운 사람에게만 끈·버클·단추·아이젠을 얹는다: 같은 자세, 같은 자리 */
    var x = dt && o.bones && sl >= 0 && draw.length < 12 && me.data.fig.id[o.id + '-d']; if (x && Math.hypot(o.x - e[0], o.y + 1 - e[1], o.z - e[2]) * th < 14) { var j2 = draw.length; draw.push(x); put('fig', o.x, o.y, o.z, o.yaw || 0, j2 * 2); put('fig', o.s || 1, sl, o.lean || 0, o.lit || 0, j2 * 2 + 1); } });
  var pf = (f.puffs || []).slice(0, 16); for (i = 0; i < 16; i++) { var w0 = pf[i]; put('puf', w0 ? w0[0] : 0, w0 ? w0[1] : 0, w0 ? w0[2] : 0, w0 ? w0[3] : -1, i); }
  /* 등반가 그림자: 해 쪽에서 내려다본다 */
  var c = f.focus || (f.figs && f.figs[0] ? [f.figs[0].x, f.figs[0].y + 1, f.figs[0].z] : e), r = f.focusR || 9, sx = norm(cross([0, 1, 0], sd)), sy = cross(sd, sx), o = UO.smat, zs = gpu ? .5 : 1, zo = gpu ? .5 : 0, R = r * 2.2 + 30;
  for (i = 0; i < 3; i++) { U[o + i * 4] = sx[i] / r; U[o + i * 4 + 1] = sy[i] / r; U[o + i * 4 + 2] = -sd[i] / R * zs; U[o + i * 4 + 3] = 0; } U[o + 12] = -dot(sx, c) / r; U[o + 13] = -dot(sy, c) / r; U[o + 14] = dot(sd, c) / R * zs + zo; U[o + 15] = 1;
  var rp = (f.ropes || []).slice(0, 8); rp.forEach(function (x, j) { put('rop', x.a[0], x.a[1], x.a[2], x.sag || 0, j * 2); put('rop', x.b[0], x.b[1], x.b[2], x.w || .012, j * 2 + 1); });
  var pm = f.plume || []; for (i = 0; i < 16; i++) { var v = pm[i]; put('plm', v ? v[0] : 0, v ? v[1] : 0, v ? v[2] : 0, v ? v[3] : 0, i); }
  return this.G.frame(U, { figs: draw, cloud: K.sea[3] > 0 && e[1] > K.sea[0] + K.sea[1] + 1, rope: rp.length, plume: pm.length ? Math.round(900 * q.plume) : 0, puff: pf.length, glow: lp[3] > 0, flake: f.flakes > 0 ? Math.round((gpu ? 15000 : 9000) * q.flake * Math.min(1, .25 + f.flakes)) : 0, veil: true, probe: f.probe }, T);
};

/* 자세(앞 = +z)를 이 모형(앞 = -z)의 꼭짓점에 바로 곱할 수 있게 옮긴다: 세계 = 방위 × 크기 × 뼈 × 반 바퀴 */
function skin(U, o, B, yaw, s) { var c = Math.cos(yaw) * s, n = Math.sin(yaw) * s; for (var b = 0; b < 14; b++) for (var k = 0; k < 4; k++) { var g = k === 0 || k === 2 ? -1 : 1, i = b * 12, x = B[i + k] * g, y = B[i + 4 + k] * g, z = B[i + 8 + k] * g, q = o + b * 12; U[q + k] = x * c + z * n; U[q + 4 + k] = y * s; U[q + 8 + k] = -x * n + z * c; } }

/* ═ 7. 열기 ═ */
var figs = null;
function climbers() { return figs || (figs = bin('climbers.bin').then(unpack).then(function (r) { var P = r.head.parts, last = P[P.length - 1], nv = last.v0 + last.nv, ni = last.i0 + last.ni, v = new Uint8Array(r.data, 0, nv * 16), ix = new Uint32Array(r.data.slice(nv * 16, nv * 16 + ni * 4)), id = {}; P.forEach(function (p) { id[p.id] = p; for (var k = p.i0; k < p.i0 + p.ni; k++) ix[k] += p.v0; }); api.parts = P.map(function (p) { return p.id; }); return { v: v, i: ix, id: id }; })); }
/* 인물 디테일: 손으로 고른 울트라에서만 climbers-d.bin 을 내려받아 뒤에 잇는다. 다 받으면 다음 장부터 보인다 */
function ultra() { return !MOBILE && (w.USHELL || {}).gfx === 'ultra'; }
var figD = null;
function finer(st) { Promise.all([climbers(), figD || (figD = bin('climbers-d.bin').then(unpack))]).then(function (a) { var b = a[0], R = a[1], P = R.head.parts, last = P[P.length - 1], n = last.v0 + last.nv, m = last.i0 + last.ni, v0 = b.v.length / 16, i0 = b.i.length, v = new Uint8Array((v0 + n) * 16), ix = new Uint32Array(i0 + m), id = Object.assign({}, b.id), q = new Uint32Array(R.data.slice(n * 16, n * 16 + m * 4)); v.set(b.v); v.set(new Uint8Array(R.data, 0, n * 16), v0 * 16); ix.set(b.i); P.forEach(function (p) { for (var k = p.i0; k < p.i0 + p.ni; k++) ix[i0 + k] = q[k] + p.v0 + v0; id[p.id + '-d'] = { ni: p.ni, i0: p.i0 + i0 }; }); var F = { v: v, i: ix, id: id }; st.G.figs(F); st.data.fig = F; }).catch(function (e) { figD = null; if (w.console) console.info('[alpine] ' + (e && e.message || e)); }); }
/* 바위 세부 그림. WebGL 은 작은 그림들을 스스로 만들고, WebGPU 에는 줄인 그림을 함께 넘긴다. 휴대폰은 1024 로 줄인다 */
function detail(gpu) { return fetch(BASE + 'detail.webp' + VER).then(function (r) { if (!r.ok) throw new Error('detail ' + r.status); return r.blob(); }).then(function (b) { var N = MOBILE ? 1024 : 2048, L = []; for (var n = N; n >= (gpu ? 1 : N); n >>= 1) L.push(createImageBitmap(b, { resizeWidth: n, resizeHeight: n, resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); return Promise.all(L); }); }
function open(o) {
  var cv = o.canvas, want = o.renderer || '';
  function one(kind) { var gpu = kind === 'webgpu', N = gpu && !MOBILE ? 512 : 256, g = TIERS[MOBILE ? 2 : gpu ? 0 : 1].grid; return Promise.all([ask('noise', N), climbers(), detail(gpu)]).then(function (a) { var data = { N: N, noise: a[0], fig: a[1], detail: a[2], grid: sheet(g[0], g[1]) }, D = { NC: gpu ? '20' : MOBILE ? '10' : '14' }; return (gpu ? openGPU(cv, data, D, want === 'webgpu') : Promise.resolve().then(function () { return openGL(cv, data, D); })).then(function (G) { var s = new Stage(cv, G, data); s.gx = g[0]; s.gy = g[1]; return s; }); }); }
  if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('DecompressionStream'));
  if (want === 'webgl') return one('webgl');
  return one('webgpu').catch(function (e) { if (w.console && want) console.warn('USAN_ALPINE: ' + e.message); if (want === 'webgpu') throw e; var n = cv.cloneNode(false); if (cv.parentNode) cv.parentNode.replaceChild(n, cv); cv = n; if (o.oncanvas) o.oncanvas(n); return one('webgl'); });
}
var api = w.USAN_ALPINE = { version: '1.3', open: open, looks: LOOKS, look: look, blend: blend, path: path, fpv: fpv, aim: aim, parts: [], mobile: MOBILE, math: { clamp: clamp, mix: mix, ss: ss, smooth5: smooth5, sub: sub, add: add, dot: dot, cross: cross, len: len, norm: norm, turn: turn } };
})(window, document);
