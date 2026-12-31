/* 폭풍 바다 쇼케이스 · 엔진 (2026-12-31)
   · 렌더러: WebGPU 를 먼저 켜 보고, 없거나 느리거나 화면이 검으면 WebGL2 경량판으로 넘어간다. 둘 다 안 되면 정지 그림(still.webp)
     주소 뒤 ?renderer=webgl · ?renderer=webgpu 로 골라 볼 수 있다(시험용)
   · 선체: museum/naval-battles-12-3d.html v4 의 3층 전열함을 폭풍용 돛으로 바꿔 구운 ship.bin (정점 26,477 · 삼각형 24,387)
     한 점 16바이트 = 자리 i16×3 · 펄럭임 i16 / 법선 i8×3 · 재질×4 i8 / 색 u8×3 · 그늘 u8
   · 배는 원점에 두고 물이 배의 속도만큼 뒤로 흐른다. 단위는 m */
(function (w, d) {
'use strict';
var S = w.STORM_SHADERS, NG = S.NG, TAU = Math.PI * 2, root = d.documentElement;
var ME = d.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0];
var Q = new URLSearchParams(location.search), FORCE = Q.get('renderer'), CLEAN = root.classList.contains('clean');
var CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function mix(a, b, t) { return a + (b - a) * t; }
function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* ═ 1. 무늬: 잔물결 기울기(RG) · 구름(B) · 거품 그물(A). 이어 붙는 그림을 한 번 계산한다 ═ */
function noise(N) {
  var P = new Uint8Array(512), i, seed = 7;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
  for (i = 0; i < 256; i++) P[i] = i;
  for (i = 255; i > 0; i--) { var j = rnd() * (i + 1) | 0, t = P[i]; P[i] = P[j]; P[j] = t; }
  for (i = 0; i < 256; i++) P[i + 256] = P[i];
  var GX = [], GY = []; for (i = 0; i < 16; i++) { GX.push(Math.cos(i * TAU / 16)); GY.push(Math.sin(i * TAU / 16)); }
  function pn(x, y, per, s) {
    var X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, x0 = X % per, y0 = Y % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
    var a = P[P[(x0 + s) & 255] + y0 & 511] & 15, b = P[P[(x1 + s) & 255] + y0 & 511] & 15, c = P[P[(x0 + s) & 255] + y1 & 511] & 15, e = P[P[(x1 + s) & 255] + y1 & 511] & 15;
    var u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    return mix(mix(GX[a] * fx + GY[a] * fy, GX[b] * (fx - 1) + GY[b] * fy, u), mix(GX[c] * fx + GY[c] * (fy - 1), GX[e] * (fx - 1) + GY[e] * (fy - 1), u), v);
  }
  function cells(n, s) { var a = new Float32Array(n * n * 2); seed = s; for (var k = 0; k < a.length; k++) a[k] = rnd(); return a; }
  function edge(x, y, n, C) { /* 가장 가까운 두 점의 거리 차: 거품 방울 사이의 막 */
    var X = Math.floor(x), Y = Math.floor(y), f1 = 9, f2 = 9;
    for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var cx = (X + a + n) % n, cy = (Y + b + n) % n, k = (cy * n + cx) * 2, dx = X + a + C[k] - x, dy = Y + b + C[k + 1] - y, q = dx * dx + dy * dy; if (q < f1) { f2 = f1; f1 = q; } else if (q < f2) f2 = q; }
    return Math.sqrt(f2) - Math.sqrt(f1); }
  var H = new Float32Array(N * N), B = new Float32Array(N * N), A = new Float32Array(N * N), C1 = cells(11, 91), C2 = cells(25, 417), lo = 9, hi = -9;
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
    var u = x / N, v = y / N, k = y * N + x, h = 0, b = 0, am = 1, o;
    for (o = 0; o < 5; o++) { var pr = 5 << o; h += (1 - Math.abs(pn(u * pr, v * pr * 1, pr, o * 17 + 3)) * 2) * am * (o ? 1 : .8); am *= .5; }
    am = 1; for (o = 0; o < 6; o++) { var p2 = 4 << o; b += pn(u * p2, v * p2, p2, o * 31 + 60) * am; am *= .53; }
    var wx = pn(u * 6, v * 6, 6, 200) * .06, wy = pn(u * 6, v * 6, 6, 230) * .06;
    A[k] = (1 - ss(.02, .30, edge(((u + wx + 1) % 1) * 11, ((v + wy + 1) % 1) * 11, 11, C1))) * .6 + (1 - ss(.02, .34, edge(((u - wy + 1) % 1) * 25, ((v + wx + 1) % 1) * 25, 25, C2))) * .4;
    H[k] = h; B[k] = b; if (b < lo) lo = b; if (b > hi) hi = b;
  }
  var L0 = new Uint8Array(N * N * 4), g = N / 26;
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    k = (y * N + x) * 4;
    L0[k] = clamp(.5 + (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * g * .25, 0, 1) * 255;
    L0[k + 1] = clamp(.5 + (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * g * .25, 0, 1) * 255;
    L0[k + 2] = clamp(.5 + B[k / 4] * .82, 0, 1) * 255;
    L0[k + 3] = clamp(A[k / 4] * (.75 + B[k / 4] * .9), 0, 1) * 255;
  }
  var L = [L0]; for (var n = N; n > 1; n >>= 1) { var s = L[L.length - 1], m = n >> 1, r = new Uint8Array(m * m * 4); for (y = 0; y < m; y++) for (x = 0; x < m; x++) for (var c = 0; c < 4; c++) r[(y * m + x) * 4 + c] = (s[(y * 2 * n + x * 2) * 4 + c] + s[(y * 2 * n + x * 2 + 1) * 4 + c] + s[((y * 2 + 1) * n + x * 2) * 4 + c] + s[((y * 2 + 1) * n + x * 2 + 1) * 4 + c] + 2) >> 2; L.push(r); }
  return L;
}

/* ═ 2. 그릴 것: 이름 · 셰이더 · 점 자료의 모양 ═ */
var SM = 1024;
var F32x4x2 = [[0, 'f4', 0], [1, 'f4', 16]], SHIPA = [[0, 's4', 0], [1, 'b4', 8], [2, 'u4', 12]];
var PIPES = {
  sky: { s: S.SKY, to: 'sky' }, cast: { s: S.CAST, to: 'shadow', stride: 16, at: SHIPA },
  back: { s: S.BACK, z: 'le' }, bolt: { s: S.BOLT, stride: 32, at: F32x4x2, inst: 1, blend: 'add', z: 'less' },
  sea: { s: S.SEA, stride: 8, at: [[0, 'f2', 0]], z: 'write' }, ship: { s: S.SHIP, stride: 16, at: SHIPA, z: 'write' },
  mist: { s: S.MIST, stride: 32, at: F32x4x2, inst: 1, blend: 'pre', z: 'less' }, rain: { s: S.RAIN, blend: 'pre', z: 'less' }
};
var UN = 0, UO = {}; S.UBO.forEach(function (x) { UO[x[0]] = UN; UN += (x[1] === 'mat4' ? 16 : 4) * (x[2] || 1); });

/* ── WebGPU ── */
function openGPU(cv, data, D) {
  var late = function (ms) { return new Promise(function (_, no) { setTimeout(function () { no(new Error('late')); }, ms); }); };
  if (!navigator.gpu) return Promise.reject(new Error('none'));
  return Promise.race([navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), late(4000)]).then(function (ad) {
    if (!ad) throw new Error('adapter');
    /* 저사양 거르기: 소프트웨어 어댑터, 메모리 4GB 이하 휴대폰, 버퍼 한도가 작은 칩 */
    var soft = ad.isFallbackAdapter || ad.info && ad.info.isFallbackAdapter;
    if (FORCE !== 'webgpu' && (soft || MOBILE && navigator.deviceMemory && navigator.deviceMemory <= 4 || ad.limits.maxTextureDimension2D < 8192 || (navigator.hardwareConcurrency || 8) < 4)) throw new Error('low');
    return Promise.race([ad.requestDevice(), late(6000)]);
  }).then(function (dv) {
    var G = { name: 'WebGPU', lost: null, bad: false }, fmt = navigator.gpu.getPreferredCanvasFormat(), cx = cv.getContext('webgpu'), dead = false;
    if (!cx) throw new Error('context');
    cx.configure({ device: dv, format: fmt, alphaMode: 'opaque', usage: 0x10 | 0x01 });
    dv.lost.then(function () { if (!dead && G.lost) G.lost(); });
    dv.addEventListener('uncapturederror', function (e) { e.preventDefault(); if (!dead && !G.bad) { G.bad = true; if (G.lost) G.lost(); } });
    function buf(a, usage) { if (a.byteLength & 3) { var c4 = new a.constructor(a.length + 1); c4.set(a); a = c4; } var b = dv.createBuffer({ size: a.byteLength + 3 & ~3, usage: usage | 8 }); dv.queue.writeBuffer(b, 0, a.buffer, a.byteOffset, a.byteLength); return b; }
    var ub = dv.createBuffer({ size: UN * 4, usage: 0x40 | 8 });
    var tn = dv.createTexture({ size: [data.N, data.N], format: 'rgba8unorm', mipLevelCount: data.mips.length, usage: 4 | 2 });
    data.mips.forEach(function (m, i) { var n = data.N >> i; dv.queue.writeTexture({ texture: tn, mipLevel: i }, m, { bytesPerRow: n * 4 }, [n, n]); });
    var sn = dv.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 4 }), sk = dv.createSampler({ magFilter: 'linear', minFilter: 'linear' }), sc = dv.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
    var T1 = dv.createTexture({ size: [1, 1], format: 'rgba16float', usage: 4 | 16 }), Z1 = dv.createTexture({ size: [1, 1], format: 'depth32float', usage: 4 | 16 });
    var shT = dv.createTexture({ size: [SM, SM], format: 'depth32float', usage: 4 | 16 }), shV = shT.createView();
    var lay = dv.createBindGroupLayout({ entries: [
      { binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 2, texture: {} }, { binding: 2, visibility: 2, sampler: {} }, { binding: 3, visibility: 2, texture: {} },
      { binding: 4, visibility: 2, texture: { sampleType: 'depth' } }, { binding: 5, visibility: 2, sampler: { type: 'comparison' } }, { binding: 6, visibility: 2, sampler: {} }] });
    function group(k, z) { return dv.createBindGroup({ layout: lay, entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: tn.createView() }, { binding: 2, resource: sn }, { binding: 3, resource: k }, { binding: 4, resource: z }, { binding: 5, resource: sc }, { binding: 6, resource: sk }] }); }
    var g0 = group(T1.createView(), Z1.createView()), g1 = null, pl = dv.createPipelineLayout({ bindGroupLayouts: [lay] }), pipes = {};
    var VF = { f2: 'float32x2', f4: 'float32x4', s4: 'snorm16x4', b4: 'snorm8x4', u4: 'unorm8x4' };
    var BL = { add: { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } }, pre: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } };
    dv.pushErrorScope('validation');
    var jobs = Object.keys(PIPES).map(function (k) {
      var p = PIPES[k], m = dv.createShaderModule({ code: S.toWGSL(p.s, D) }), desc = { layout: pl, vertex: { module: m, entryPoint: 'vs', buffers: p.stride ? [{ arrayStride: p.stride, stepMode: p.inst ? 'instance' : 'vertex', attributes: p.at.map(function (a) { return { shaderLocation: a[0], format: VF[a[1]], offset: a[2] }; }) }] : [] }, primitive: { topology: 'triangle-list' } };
      if (p.s.fs) desc.fragment = { module: m, entryPoint: 'fs', targets: [{ format: p.to === 'sky' ? 'rgba16float' : fmt, blend: BL[p.blend] }] };
      if (p.to === 'shadow') desc.depthStencil = { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 2 };
      else if (p.to !== 'sky') { desc.depthStencil = { format: 'depth24plus', depthWriteEnabled: p.z === 'write', depthCompare: p.z === 'le' ? 'less-equal' : 'less' }; desc.multisample = { count: 4 }; }
      return dv.createRenderPipelineAsync(desc).then(function (x) { pipes[k] = x; });
    });
    var B = { grid: buf(data.grid.v, 0x20), gridI: buf(data.grid.i, 0x10), ship: buf(data.ship.v, 0x20), shipI: buf(data.ship.i, 0x10), bolt: dv.createBuffer({ size: BMAX * 32, usage: 0x20 | 8 }), mist: dv.createBuffer({ size: PMAX * 32, usage: 0x20 | 8 }) };
    var skT = null, skV, msT = null, dpT = null, W = 0, H = 0;
    G.size = function (W1, H1, sw, sh) {
      if (msT) { msT.destroy(); dpT.destroy(); } W = cv.width = W1; H = cv.height = H1;
      msT = dv.createTexture({ size: [W, H], sampleCount: 4, format: fmt, usage: 16 }); dpT = dv.createTexture({ size: [W, H], sampleCount: 4, format: 'depth24plus', usage: 16 });
      if (skT) skT.destroy(); skT = dv.createTexture({ size: [sw, sh], format: 'rgba16float', usage: 4 | 16 }); skV = skT.createView(); g1 = group(skV, shV);
    };
    G.max = Math.min(8192, dv.limits.maxTextureDimension2D);
    G.frame = function (U, F) {
      dv.queue.writeBuffer(ub, 0, U);
      if (F.bolt) dv.queue.writeBuffer(B.bolt, 0, F.boltD, 0, F.bolt * 8);
      if (F.mist) dv.queue.writeBuffer(B.mist, 0, F.mistD, 0, F.mist * 8);
      var e = dv.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: shV, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
      p.setBindGroup(0, g0); p.setPipeline(pipes.cast); p.setVertexBuffer(0, B.ship); p.setIndexBuffer(B.shipI, 'uint16'); p.drawIndexed(data.ship.i.length); p.end();
      p = e.beginRenderPass({ colorAttachments: [{ view: skV, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
      p.setBindGroup(0, g0); p.setPipeline(pipes.sky); p.draw(3); p.end();
      var out = cx.getCurrentTexture();
      p = e.beginRenderPass({ colorAttachments: [{ view: msT.createView(), resolveTarget: out.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [.09, .11, .12, 1] }], depthStencilAttachment: { view: dpT.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
      p.setBindGroup(0, g1);
      p.setPipeline(pipes.ship); p.setVertexBuffer(0, B.ship); p.setIndexBuffer(B.shipI, 'uint16'); p.drawIndexed(data.ship.i.length);
      p.setPipeline(pipes.sea); p.setVertexBuffer(0, B.grid); p.setIndexBuffer(B.gridI, 'uint32'); p.drawIndexed(data.grid.i.length);
      p.setPipeline(pipes.back); p.draw(3);
      if (F.bolt) { p.setPipeline(pipes.bolt); p.setVertexBuffer(0, B.bolt); p.draw(6, F.bolt); }
      if (F.mist) { p.setPipeline(pipes.mist); p.setVertexBuffer(0, B.mist); p.draw(6, F.mist); }
      if (F.rain) { p.setPipeline(pipes.rain); p.draw(6, F.rain); }
      p.end();
      var rb = null;
      if (F.probe) { var bp = Math.ceil(W * 4 / 256) * 256; rb = dv.createBuffer({ size: bp * H, usage: 1 | 8 }); e.copyTextureToBuffer({ texture: out }, { buffer: rb, bytesPerRow: bp }, [W, H]); rb._bp = bp; }
      dv.queue.submit([e.finish()]);
      if (rb) return rb.mapAsync(1).then(function () { var v = lum(new Uint8Array(rb.getMappedRange()), rb._bp, W, H); rb.unmap(); rb.destroy(); return v; });
    };
    G.kill = function () { dead = true; try { dv.destroy(); } catch (e) {} };
    return Promise.race([Promise.all(jobs), late(25000)]).then(function () { return dv.popErrorScope(); }).then(function (er) { if (er) throw new Error('shader'); return G; }).catch(function (e) { G.kill(); throw e; });
  });
}

/* ── WebGL2 ── */
function openGL(cv, data, D) {
  var g = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!g) throw new Error('webgl2');
  var G = { name: 'WebGL', lost: null }, dead = false, hf = g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float');
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (!dead && G.lost) G.lost(); });
  function sh(t, s) { var x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }
  var pr = {}, par = g.getExtension('KHR_parallel_shader_compile');
  Object.keys(PIPES).forEach(function (k) { var c = S.toGLSL(PIPES[k].s, D), p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, c.vs)); g.attachShader(p, sh(g.FRAGMENT_SHADER, c.fs)); g.linkProgram(p); pr[k] = p; });
  function finish() {
    Object.keys(pr).forEach(function (k) {
      var p = pr[k]; if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('shader');
      g.uniformBlockBinding(p, g.getUniformBlockIndex(p, 'UB'), 0); g.useProgram(p);
      ['tN', 'tK', 'tS'].forEach(function (n, i) { var l = g.getUniformLocation(p, n); if (l) g.uniform1i(l, i); });
    });
  }
  function buf(t, a, u) { var b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, a, u || g.STATIC_DRAW); return b; }
  var ub = buf(g.UNIFORM_BUFFER, UN * 4, g.DYNAMIC_DRAW); g.bindBufferBase(g.UNIFORM_BUFFER, 0, ub);
  var FT = { f2: [2, g.FLOAT, false], f4: [4, g.FLOAT, false], s4: [4, g.SHORT, true], b4: [4, g.BYTE, true], u4: [4, g.UNSIGNED_BYTE, true] };
  function vao(p, vb, ib) { var v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, vb); p.at.forEach(function (a) { var f = FT[a[1]]; g.enableVertexAttribArray(a[0]); g.vertexAttribPointer(a[0], f[0], f[1], f[2], p.stride, a[2]); if (p.inst) g.vertexAttribDivisor(a[0], 1); }); if (ib) g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bindVertexArray(null); return v; }
  g.bindVertexArray(null);
  var bb = buf(g.ARRAY_BUFFER, BMAX * 32, g.DYNAMIC_DRAW), mb = buf(g.ARRAY_BUFFER, PMAX * 32, g.DYNAMIC_DRAW);
  var V = { sea: vao(PIPES.sea, buf(g.ARRAY_BUFFER, data.grid.v), buf(g.ELEMENT_ARRAY_BUFFER, data.grid.i)), ship: vao(PIPES.ship, buf(g.ARRAY_BUFFER, data.ship.v), buf(g.ELEMENT_ARRAY_BUFFER, data.ship.i)), bolt: vao(PIPES.bolt, bb), mist: vao(PIPES.mist, mb), none: g.createVertexArray() };
  function tex(u, f) { var t = g.createTexture(); g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, t); f(); return t; }
  function par2(mn, mg, wr) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mn); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, mg); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wr); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wr); }
  tex(0, function () { data.mips.forEach(function (m, i) { g.texImage2D(g.TEXTURE_2D, i, g.RGBA8, data.N >> i, data.N >> i, 0, g.RGBA, g.UNSIGNED_BYTE, m); }); par2(g.LINEAR_MIPMAP_LINEAR, g.LINEAR, g.REPEAT); var x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameteri(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); });
  var tk = tex(1, function () { par2(g.LINEAR, g.LINEAR, g.CLAMP_TO_EDGE); });
  function depth(n) { return tex(2, function () { g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, n, n, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); par2(g.LINEAR, g.LINEAR, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); }); }
  var z1 = depth(1), ts = depth(SM), k1 = tex(1, function () { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([80, 90, 95, 255])); par2(g.LINEAR, g.LINEAR, g.CLAMP_TO_EDGE); });
  var fs = g.createFramebuffer(), fk = g.createFramebuffer(), W = 0, H = 0, sw = 0, shh = 0;
  g.bindFramebuffer(g.FRAMEBUFFER, fs); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, ts, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
  function bindT(k, z) { g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, k); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, z); }
  G.max = Math.min(8192, g.getParameter(g.MAX_RENDERBUFFER_SIZE));
  G.size = function (W1, H1, a, b) {
    W = cv.width = W1; H = cv.height = H1; sw = a; shh = b; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tk);
    if (hf) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, sw, shh, 0, g.RGBA, g.HALF_FLOAT, null); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, sw, shh, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    g.bindFramebuffer(g.FRAMEBUFFER, fk); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tk, 0);
    if (hf && g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { hf = null; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, sw, shh, 0, g.RGBA, g.UNSIGNED_BYTE, null); }
  };
  G.frame = function (U, F) {
    g.bindBuffer(g.UNIFORM_BUFFER, ub); g.bufferSubData(g.UNIFORM_BUFFER, 0, U);
    if (F.bolt) { g.bindBuffer(g.ARRAY_BUFFER, bb); g.bufferSubData(g.ARRAY_BUFFER, 0, F.boltD, 0, F.bolt * 8); }
    if (F.mist) { g.bindBuffer(g.ARRAY_BUFFER, mb); g.bufferSubData(g.ARRAY_BUFFER, 0, F.mistD, 0, F.mist * 8); }
    bindT(k1, z1); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS);
    g.bindFramebuffer(g.FRAMEBUFFER, fs); g.viewport(0, 0, SM, SM); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 2);
    g.useProgram(pr.cast); g.bindVertexArray(V.ship); g.drawElements(g.TRIANGLES, data.ship.i.length, g.UNSIGNED_SHORT, 0); g.disable(g.POLYGON_OFFSET_FILL);
    g.bindFramebuffer(g.FRAMEBUFFER, fk); g.viewport(0, 0, sw, shh); g.disable(g.DEPTH_TEST); g.useProgram(pr.sky); g.bindVertexArray(V.none); g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); bindT(tk, ts); g.enable(g.DEPTH_TEST); g.clearColor(.09, .11, .12, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.useProgram(pr.ship); g.bindVertexArray(V.ship); g.drawElements(g.TRIANGLES, data.ship.i.length, g.UNSIGNED_SHORT, 0);
    g.useProgram(pr.sea); g.bindVertexArray(V.sea); g.drawElements(g.TRIANGLES, data.grid.i.length, g.UNSIGNED_INT, 0);
    g.depthMask(false); g.depthFunc(g.LEQUAL); g.useProgram(pr.back); g.bindVertexArray(V.none); g.drawArrays(g.TRIANGLES, 0, 3);
    g.depthFunc(g.LESS); g.enable(g.BLEND);
    if (F.bolt) { g.blendFuncSeparate(g.ONE, g.ONE, g.ZERO, g.ONE); g.useProgram(pr.bolt); g.bindVertexArray(V.bolt); g.drawArraysInstanced(g.TRIANGLES, 0, 6, F.bolt); }
    g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE);
    if (F.mist) { g.useProgram(pr.mist); g.bindVertexArray(V.mist); g.drawArraysInstanced(g.TRIANGLES, 0, 6, F.mist); }
    if (F.rain) { g.useProgram(pr.rain); g.bindVertexArray(V.none); g.drawArraysInstanced(g.TRIANGLES, 0, 6, F.rain); }
    g.bindVertexArray(null); g.depthMask(true);
    if (F.probe) { if (g.isContextLost()) return Promise.resolve(0); var a = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return Promise.resolve(lum(a, W * 4, W, H)); }
  };
  G.kill = function () { dead = true; var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  /* 셰이더가 다 준비될 때까지 화면을 멈추지 않고 기다린다 */
  return new Promise(function (ok, no) { var t = performance.now(); (function wt() {
    if (par && performance.now() - t < 20000 && Object.keys(pr).some(function (k) { return !g.getProgramParameter(pr[k], par.COMPLETION_STATUS_KHR); })) { setTimeout(wt, 30); return; }
    try { finish(); ok(G); } catch (e) { G.kill(); no(e); } })(); });
}
/* 그림이 정말 나왔는지: 화면을 성기게 훑어 밝기의 평균을 본다 */
function lum(a, bp, W, H) { var s = 0, n = 0; for (var y = 4; y < H; y += Math.max(1, H / 40 | 0)) for (var x = 4; x < W; x += Math.max(1, W / 40 | 0)) { var k = y * bp + x * 4; s += a[k] + a[k + 1] + a[k + 2]; n += 3; } return s / n; }

/* ═ 3. 파도 ═ 길이 m · 진폭 m · 방향(도). 0° = 바람 방향. 앞 8개는 정점까지, 뒤 8개는 빛에만 쓴다 */
var WIND = Math.atan2(-.62, .78), WX = Math.cos(WIND), WZ = Math.sin(WIND), SPEED = 5.2;
var WAVES = [[148, 4.0, 92], [103, 3.1, 18], [74, 1.95, 60], [54, 1.30, -24], [40, .88, 80], [29, .58, 30], [21, .37, -40], [15, .24, 66],
  [11.3, .155, 8], [8.4, .115, -31], [6.3, .085, 47], [4.8, .062, -12], [3.7, .046, 71], [2.9, .034, 22], [2.3, .026, -47], [1.8, .020, 38]];
var wv = WAVES.map(function (a, i) { var t = WIND + a[2] * Math.PI / 180, k = TAU / a[0]; return { x: Math.cos(t), z: Math.sin(t), k: k, a0: a[1], a: 0, om: Math.sqrt(9.81 * k), ph: i * 2.399 + 1.3, p: 0, q: 0 }; });
function waves(t, s) { /* s: 파도 높이 0~1 → 진폭 배율 */
  var m = mix(.10, 1.62, Math.pow(s, 1.15)), sum = 0, top = 0, i, v;
  for (i = 0; i < NG; i++) { v = wv[i]; v.a = v.a0 * m; sum += v.k * v.a; top += v.a; }
  for (i = 0; i < 16; i++) { v = wv[i]; if (i >= NG) v.a = v.a0 * mix(.35, 1.25, Math.min(1, .35 * s + .75 * st.wind)); v.q = i < NG ? Math.min(1, .92 / sum) : 0; v.p = ((v.om + v.k * v.z * SPEED) * t + v.ph) % TAU; }
  return top;
}
/* 물 위 점 (x,z)의 높이. 옆으로 밀린 만큼 두 번 되짚는다 */
function sea(x, z, o) {
  var px = x, pz = z, y = 0, j, i, f, c, dx, dz, v;
  for (j = 0; j < 3; j++) { dx = dz = y = 0; for (i = 0; i < NG; i++) { v = wv[i]; f = v.k * (v.x * px + v.z * pz) - v.p; c = Math.cos(f) * v.q * v.a; dx += v.x * c; dz += v.z * c; y += Math.sin(f) * v.a; } px = x - dx; pz = z - dz; }
  if (o) { var xx = 0, zz = 0, xz = 0; for (i = 0; i < NG; i++) { v = wv[i]; f = v.k * (v.x * px + v.z * pz) - v.p; c = Math.sin(f) * v.q * v.a * v.k; xx += v.x * v.x * c; zz += v.z * v.z * c; xz += v.x * v.z * c; } o.J = (1 - xx) * (1 - zz) - xz * xz; }
  return y;
}

/* ═ 4. 상태 ═ */
var st = { sea: .55, wind: .60, bolt: .45, hi: false, tier: null, play: !CALM }; /* 움직임을 줄인 기기는 멈춘 첫 장면으로 시작한다 */
var T = 0, G = null, cv = d.getElementById('gl'), U = new Float32Array(UN), data = null, level = 0, DEF = null;
var BMAX = 420, PMAX = 2600, mode = '', running = false, dead = false;
var ship = { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, yaw: 0, m: new Float32Array(16) };
var LEN = 60;

/* 배: 뱃바닥 아래 15곳의 물높이로 떠오름·앞뒤 흔들림·좌우 흔들림을 구하고 무게만큼 늦게 따라간다 */
function sail(dt) {
  var sx = 0, sy = 0, sz = 0, zz = 0, xx = 0, i, j, h; ship.yaw = .035 * Math.sin(T * .19) + .02 * Math.sin(T * .43);
  var cy = Math.cos(ship.yaw), sn = Math.sin(ship.yaw);
  for (i = -2; i <= 2; i++) for (j = -1; j <= 1; j++) { var lx = j * 5.2, lz = i * 11.5; h = sea(lx * cy + lz * sn, -lx * sn + lz * cy); sy += h; sz += h * lz; zz += lz * lz; sx += h * lx; xx += lx * lx; }
  var ty = sy / 15 * .94, tp = -Math.atan(sz / zz) * .92, tr = Math.atan(sx / xx) * .55 - .045 - .05 * st.wind;
  ship.vy += ((ty - ship.y) * 5.2 - ship.vy * 3.1) * dt; ship.y += ship.vy * dt;
  ship.vp += ((tp - ship.p) * 3.6 - ship.vp * 2.3) * dt; ship.p += ship.vp * dt;
  ship.vr += ((tr - ship.r) * 1.7 - ship.vr * 1.25) * dt; ship.r += ship.vr * dt;
  /* 회전 = 방위(Y) · 앞뒤(X) · 좌우(Z) */
  var a = ship.yaw, b = ship.p, c = ship.r, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c), m = ship.m, s = LEN;
  m[0] = (ca * cc + sa * sb * sc) * s; m[1] = cb * sc * s; m[2] = (-sa * cc + ca * sb * sc) * s; m[3] = 0;
  m[4] = (-ca * sc + sa * sb * cc) * s; m[5] = cb * cc * s; m[6] = (sa * sc + ca * sb * cc) * s; m[7] = 0;
  m[8] = sa * cb * s; m[9] = -sb * s; m[10] = ca * cb * s; m[11] = 0; m[12] = 0; m[13] = ship.y - 1.5; m[14] = 0; m[15] = 1;
}
function onShip(x, y, z) { var m = ship.m; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }

/* ═ 5. 번개 ═ 1초에 세 번을 넘지 않게 묶는다(빛 과민 보호). 움직임을 줄인 기기에서는 천천히 밝아졌다 어두워진다 */
var bolt = { t: -99, next: 3.2, x: 0, y: 700, z: -1500, d: [0, 1, 0], n: 0, D: new Float32Array(BMAX * 8), D0: [], L: 0, last: -99, pow: 1 };
function strike(near) {
  if (T - bolt.last < 1.2) return false; bolt.last = bolt.t = T;
  var a = cam.az + (Math.random() - .5) * (near ? .5 : 1.5), D = near ? 1050 : mix(950, 2300, Math.random()); /* 바라보는 쪽에 친다 */
  bolt.x = Math.sin(a) * D; bolt.z = -Math.cos(a) * D; bolt.y = mix(560, 780, Math.random()); bolt.pow = mix(.75, 1.15, Math.random()) * (near ? 1.1 : 1);
  var l = Math.hypot(bolt.x, bolt.y * 1.0, bolt.z); bolt.d = [bolt.x / l, bolt.y * 1.0 / l, bolt.z / l];
  bolt.D0 = []; if (CALM) return true;
  if (near || Math.random() < .78) grow([bolt.x, bolt.y, bolt.z], [bolt.x + (Math.random() - .5) * 420, -20, bolt.z + (Math.random() - .5) * 300], 2.6, 1, 0);
  else grow([bolt.x - 420, bolt.y - 170, bolt.z], [bolt.x + 480, bolt.y - 120 * Math.random(), bolt.z + 200], 1.7, .8, 0);
  return true;
}
function grow(a, b, wd, k, dep) { /* 가운데를 어긋나게 쪼개 가며 줄기를 만들고, 마디에서 가지를 친다 */
  var P = [a, b], r = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * .17, i, n = dep ? 4 : 6;
  while (n--) { var N = [P[0]]; for (i = 1; i < P.length; i++) { var p = P[i - 1], q = P[i]; N.push([(p[0] + q[0]) / 2 + (Math.random() - .5) * r, (p[1] + q[1]) / 2 + (Math.random() - .5) * r * .55, (p[2] + q[2]) / 2 + (Math.random() - .5) * r], q); } P = N; r *= .54; }
  for (i = 1; i < P.length; i++) {
    var f = i / P.length; bolt.D0.push([P[i - 1], P[i], wd * (1 - f * .45), k * (1 - f * (dep ? .75 : .2))]);
    if (dep < 2 && i < P.length * .8 && Math.random() < (dep ? .10 : .13)) { var s = (dep ? .45 : .5) * (1 - f) + .12, vx = b[0] - a[0], vy = b[1] - a[1]; var L = Math.hypot(vx, vy, b[2] - a[2]) * s; grow(P[i], [P[i][0] + (Math.random() - .5) * L * 1.5, P[i][1] + (vy < -100 ? -1 : -.4) * L * mix(.35, .8, Math.random()), P[i][2] + (Math.random() - .5) * L], wd * .5, k * .5, dep + 1); }
  }
}
function flash() {
  var x = T - bolt.t, f;
  if (CALM) return x < 3 && x >= 0 ? .16 * Math.sin(x / 3 * Math.PI) : 0;
  if (x < 0 || x > 2.6) return 0;
  f = Math.exp(-x / .10) * 1.0 + Math.exp(-x / .55) * .16; if (x > .38) f += (Math.exp(-(x - .38) / .13) * .62 + Math.exp(-(x - .38) / .6) * .10) * Math.min(1, (x - .38) / .03);
  return f * bolt.pow * Math.min(1, x / .025 + .35);
}

/* ═ 6. 물보라 ═ */
var mist = { n: 0, D: new Float32Array(PMAX * 8), a: [] };
function puff(x, y, z, vx, vy, vz, s0, s1, life, al) { if (mist.a.length < PMAX * quality().parts) mist.a.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, s0: s0, s1: s1, t: 0, l: life, al: al, r: Math.random() }); }
var bowV = 0, bowP = 0, slap = 0, crest = {};
function spray(dt) {
  var R = Math.random, wsp = 4 + 15 * st.wind, i, j;
  /* 뱃머리: 물이 뱃머리로 치솟는 빠르기만큼 튄다 */
  var b = onShip(0, .035, -.475), h = sea(b[0], b[2]) - b[1], v = (h - bowP) / Math.max(dt, .001); bowP = h; bowV = mix(bowV, clamp(v, -9, 9), .35);
  var hit = clamp((bowV - .5) * .30, 0, 1) * ss(-2.8, 1.2, h) + .05, n = hit * 560 * dt * (.4 + st.sea); if (slap > 0) slap -= dt;
  if (hit > .42 && slap <= 0 && !CALM) { slap = 1.5; n += 260 * (.4 + st.sea); }
  n = Math.floor(n + R()); for (i = 0; i < n; i++) {
    var s = R() < .5 ? -1 : 1, f = R(), p = onShip(s * (.012 + .10 * f), .02 + .03 * R(), -.50 + .20 * f), up = (4 + 11 * R()) * (.45 + hit);
    puff(p[0], Math.max(p[1], sea(p[0], p[2]) + .1), p[2], s * (2.5 + 6 * R()) * (.5 + hit), up, -1.5 + 6 * R(), .25 + .4 * R(), 1.2 + 3.2 * R() * R() + .6 * R(), 1.0 + 1.3 * R(), .24 + .36 * R());
  }
  /* 바람 받는 뱃전 */
  n = Math.floor(st.sea * st.wind * 26 * dt + R()); for (i = 0; i < n; i++) { p = onShip(-.115, .05, -.35 + .8 * R()); h = sea(p[0] - 1, p[2]); if (h > p[1] - 2.2) for (j = 0; j < 7; j++) puff(p[0] - .6, h + .4, p[2] + (R() - .5) * 5, -1 + 2 * R(), 3 + 7 * R(), (R() - .5) * 3, .4, 1.8 + 2 * R(), .9 + .8 * R(), .25 + .2 * R()); }
  /* 물마루에서 바람에 뜯긴 물보라 */
  n = Math.floor(150 * st.wind * st.wind * (.25 + st.sea) * dt * 6 + R()); for (i = 0; i < n; i++) {
    var D = 14 + 150 * Math.sqrt(R()), a = cam.az + (R() - .5) * 1.7, x = cam.e[0] + Math.sin(a) * D, z = cam.e[2] - Math.cos(a) * D; h = sea(x, z, crest);
    if (crest.J < .50 && h > 1) puff(x, h + .2, z, WX * wsp * (.6 + .5 * R()), .8 + 2.4 * R(), WZ * wsp * (.6 + .5 * R()), .5 + .5 * R(), 2.6 + 4.5 * R(), .9 + 1.2 * R(), .10 + .17 * R());
  }
  var A = mist.a, k = 0, o = mist.D, F = Math.exp(-dt * .9); for (i = 0; i < A.length; i++) {
    var q = A[i]; q.t += dt; if (q.t >= q.l) continue; A[k] = q; q.vy -= 8.2 * dt; q.vx = WX * wsp * .8 + (q.vx - WX * wsp * .8) * F; q.vz = WZ * wsp * .8 + SPEED * .5 + (q.vz - WZ * wsp * .8 - SPEED * .5) * F;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; var u = q.t / q.l, e = k * 8; o[e] = q.x; o[e + 1] = q.y; o[e + 2] = q.z; o[e + 3] = mix(q.s0, q.s1, Math.sqrt(u)); o[e + 4] = q.al * Math.min(1, u * 9) * (1 - u) * (1 - u * .4); o[e + 5] = q.r; o[e + 6] = 0; o[e + 7] = 0; k++;
  }
  A.length = k; mist.n = k;
}

/* ═ 7. 카메라 ═ 거리 = 기본 거리 × 사용자 배율(공용 셸 USHELL.z) */
var KEYAZ = 3.48, cam = { yaw: 0, pitch: .085, tY: 0, tP: .085, e: [0, 12, 90], az: 0, auto: true, blend: 1, u: 0, free: [0, 0] };
function autoPose(t, tall) { return [mix(.60, .30, tall) + mix(.46, .34, tall) * Math.sin(t * .052 - .35) + mix(.10, .06, tall) * Math.sin(t * .127), .088 + .046 * Math.sin(t * .071 + .6)]; }
function camera(dt) {
  var sh = w.USHELL, auto = !sh || sh.auto, zm = sh ? sh.z : 1, W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight, asp = W / H;
  if (auto && !CALM && st.play) cam.u += dt;
  if (auto !== cam.auto) { cam.auto = auto; cam.blend = 0; } cam.blend = Math.min(1, cam.blend + dt / 2.2);
  /* 세로 화면은 뱃머리 쪽에서 담고 조금 물러선다 */
  var tall = clamp((1.25 - asp) / .7, 0, 1);
  if (auto) { var p = autoPose(cam.u, tall), k = 1 - Math.exp(-dt * mix(.4, 3, cam.blend)), dy = ((p[0] - cam.tY + Math.PI) % TAU + TAU) % TAU - Math.PI; cam.tY += dy * k; cam.tP += (p[1] - cam.tP) * k; }
  var s = 1 - Math.exp(-dt * 9); cam.yaw += (cam.tY - cam.yaw) * s; cam.pitch += (cam.tP - cam.pitch) * s;
  var fv = mix(.62, .86, tall), dist = mix(128, 140, tall) * (1 + .10 * Math.sin(cam.u * .043)) * zm, foc = [0, mix(23, 23, tall) + ship.y * .35, mix(-4, -7, tall)];
  var cp = Math.cos(cam.pitch), e = [foc[0] + Math.sin(cam.yaw) * cp * dist, foc[1] + Math.sin(cam.pitch) * dist - mix(19, 17, tall) * Math.min(1, zm), foc[2] - Math.cos(cam.yaw) * cp * dist];
  var top = 0; for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) top = Math.max(top, sea(e[0] + i * 5, e[2] + j * 5));
  cam.lift = cam.lift === undefined ? 0 : cam.lift; var need = Math.max(0, top + 3.0 - e[1]); cam.lift += (need - cam.lift) * (1 - Math.exp(-dt * (need > cam.lift ? 7 : 1.2))); e[1] += Math.max(cam.lift, need * .98);
  if (!CALM) { var g = .20 + .35 * st.wind; e[0] += Math.sin(T * .9) * .22 * g; e[1] += Math.sin(T * 1.27 + 1) * .30 * g; }
  cam.e = e; var f = [foc[0] - e[0], foc[1] - e[1], foc[2] - e[2]], l = Math.hypot(f[0], f[1], f[2]); f = [f[0] / l, f[1] / l, f[2] / l];
  var x = [-f[2], 0, f[0]], lx = Math.hypot(x[0], x[2]); x = [x[0] / lx, 0, x[2] / lx]; var ro = CALM ? 0 : .010 * Math.sin(T * .37) * (.3 + st.sea), y = [x[1] * f[2] - x[2] * f[1], x[2] * f[0] - x[0] * f[2], x[0] * f[1] - x[1] * f[0]];
  var cr = Math.cos(ro), sr = Math.sin(ro), X = [0, 1, 2].map(function (i) { return x[i] * cr + y[i] * sr; }), Y = [0, 1, 2].map(function (i) { return y[i] * cr - x[i] * sr; });
  cam.az = Math.atan2(f[0], -f[2]); var th = Math.tan(fv / 2), n = .6, fr = 9000, P = [1 / (th * asp), 1 / th];
  var m = new Float32Array(16), tr = [-(X[0] * e[0] + X[1] * e[1] + X[2] * e[2]), -(Y[0] * e[0] + Y[1] * e[1] + Y[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2]];
  var gpu = G && G.name === 'WebGPU', A = gpu ? fr / (n - fr) : (fr + n) / (n - fr), B = gpu ? n * fr / (n - fr) : 2 * fr * n / (n - fr);
  for (i = 0; i < 3; i++) { m[i * 4] = X[i] * P[0]; m[i * 4 + 1] = Y[i] * P[1]; m[i * 4 + 2] = -f[i] * A; m[i * 4 + 3] = f[i]; } m[12] = tr[0] * P[0]; m[13] = tr[1] * P[1]; m[14] = tr[2] * A + B; m[15] = -tr[2];
  U.set(m, UO.vp); put('cam', e[0], e[1], e[2], T); put('cx', X[0], X[1], X[2], th * asp); put('cy', Y[0], Y[1], Y[2], th); put('cz', f[0], f[1], f[2], 0);
  put('res', cv.width, cv.height, 2 * th / cv.height, 1 / (th * 1)); var bk = 34, fx = f[0] / (lx || 1), fz = f[2] / (lx || 1); put('grd', e[0] - fx * bk, e[2] - fz * bk, Math.min(Math.PI, Math.atan(th * asp) + .30), 8800);
}
function put(k, a, b, c, e) { var o = UO[k]; U[o] = a; U[o + 1] = b; U[o + 2] = c; U[o + 3] = e; }

/* 그림자: 지금 가장 센 빛(틈 빛 또는 번개)에서 배를 내려다본다 */
function light(fl) {
  var kd = [Math.sin(KEYAZ), .20, -Math.cos(KEYAZ)], l = Math.hypot(kd[0], kd[1], kd[2]); kd = kd.map(function (x) { return x / l; });
  var on = fl > .05, L = on ? bolt.d.slice() : kd; if (on && L[1] < .28) { L[1] = .28; l = Math.hypot(L[0], L[1], L[2]); L = L.map(function (x) { return x / l; }); }
  put('key', kd[0], kd[1], kd[2], 1); put('fl', L === kd ? bolt.d[0] : L[0], L === kd ? Math.max(.28, bolt.d[1]) : L[1], L === kd ? bolt.d[2] : L[2], fl); put('fb', bolt.x, bolt.y, bolt.z, on ? 1 : 0);
  var x = [L[2], 0, -L[0]], lx = Math.hypot(x[0], x[2]) || 1; x = [x[0] / lx, 0, x[2] / lx]; var y = [L[1] * x[2] - L[2] * x[1], L[2] * x[0] - L[0] * x[2], L[0] * x[1] - L[1] * x[0]], c = [0, 24 + ship.y, -4], r = 50, R = 110, o = UO.smat, gpu = G && G.name === 'WebGPU', zs = gpu ? .5 : 1, zo = gpu ? .5 : 0;
  for (var i = 0; i < 3; i++) { U[o + i * 4] = x[i] / r; U[o + i * 4 + 1] = y[i] / r; U[o + i * 4 + 2] = -L[i] / R * zs; U[o + i * 4 + 3] = 0; }
  U[o + 12] = -(x[0] * c[0] + x[1] * c[1] + x[2] * c[2]) / r; U[o + 13] = -(y[0] * c[0] + y[1] * c[1] + y[2] * c[2]) / r; U[o + 14] = (L[0] * c[0] + L[1] * c[1] + L[2] * c[2]) / R * zs + zo; U[o + 15] = 1;
}

/* ═ 8. 품질 ═ 0 울트라 · 1 표준 · 2 절약 · 3 최소. 자동이면 0 에서 시작해 느리면 한 단계씩 내린다 */
var TIERS = [{ dpr: 1.5, sky: .60, rain: 1, parts: 1 }, { dpr: 1.25, sky: .46, rain: .7, parts: .75 }, { dpr: 1, sky: .36, rain: .5, parts: .5 }, { dpr: .75, sky: .26, rain: .3, parts: .3 }];
function quality() { return TIERS[st.tier === null ? Math.max(level, w.USHELL && w.USHELL.eco ? 2 : 0) : st.tier]; }
function pc() { return !MOBILE && matchMedia('(pointer:fine)').matches; }
function resize() {
  if (!G) return; var q = quality(), real = w.devicePixelRatio || 1, cap = st.hi && G.name === 'WebGPU' && pc() ? 2 : q.dpr, r = Math.min(real, cap), W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight; if (q.dpr < 1) r = Math.min(r, q.dpr);
  var k = Math.min(1, G.max / Math.max(W * r, H * r)), W1 = Math.max(2, Math.round(W * r * k)), H1 = Math.max(2, Math.round(H * r * k)), s = q.sky * (G.name === 'WebGPU' ? 1 : .8), a = Math.max(2, Math.round(W * s)), b = Math.max(2, Math.round(H * s)), sig = [W1, H1, a, b].join();
  if (sig === resize.s) return; resize.s = sig; put('sky', a, b, 0, 0); api.dpr = r; G.size(W1, H1, a, b);
}

/* ═ 9. 한 장면 ═ */
function step(dt) {
  var go = dt; if (!st.play) go = 0; T += go; var top = waves(T, st.sea); if (go) sail(go);
  if (st.bolt > .005 && T > bolt.next) { strike(); bolt.next = T + mix(24, 2.6, Math.pow(st.bolt, .7)) * mix(.55, 1.45, Math.random()); }
  camera(dt); if (go) spray(go); return top;
}
function draw(top, probe) {
  var fl = flash(), i, q = quality(), gpu = G.name === 'WebGPU'; light(fl);
  put('par', .1 + st.sea * 1.4, st.wind, st.wind, top * .52); put('wnd', WX, WZ, 0, -SPEED * T); put('hul', 0, 0, Math.sin(ship.yaw), Math.cos(ship.yaw));
  var lp = onShip(0, .232, .575); put('lmp', lp[0], lp[1], lp[2], 1 + .10 * Math.sin(T * 9.1) * Math.sin(T * 5.3)); U.set(ship.m, UO.ship);
  for (i = 0; i < 16; i++) { var v = wv[i], o = UO.wv + i * 4; U[o] = v.x; U[o + 1] = v.z; U[o + 2] = v.k; U[o + 3] = v.a; U[UO.wp + i * 4] = v.p; U[UO.wp + i * 4 + 1] = v.q; }
  var n = 0, x = T - bolt.t, vis = CALM ? 0 : x < .30 ? Math.exp(-x / .13) : x > .38 && x < .85 ? Math.exp(-(x - .38) / .11) * .8 : 0;
  if (vis > .03) for (i = 0; i < bolt.D0.length && n < BMAX; i++) { var s = bolt.D0[i], k = n * 8, D = bolt.D; D[k] = s[0][0]; D[k + 1] = s[0][1]; D[k + 2] = s[0][2]; D[k + 3] = s[2]; D[k + 4] = s[1][0]; D[k + 5] = s[1][1]; D[k + 6] = s[1][2]; D[k + 7] = s[3] * vis; n++; }
  return G.frame(U, { bolt: n, boltD: bolt.D, mist: mist.n, mistD: mist.D, rain: Math.round((gpu ? 9000 : 3200) * q.rain * (st.wind < .02 ? 0 : .15 + .85 * st.wind)), probe: probe });
}

/* ═ 10. 돌리기와 넘어가기 ═ */
var last = 0, ft = [], slow = 0, shown = 0, base = null, held = false;
function loop(t) {
  if (dead) return; requestAnimationFrame(loop); if (!running) { last = t; return; }
  var raw = t - last; last = t; if (raw <= 0) return; var dt = Math.min(raw / 1000, .05);
  resize(); draw(step(CALM ? dt * .45 : dt));
  if (raw < 1000) { ft.push(raw); if (ft.length > 60) ft.shift(); }
  if (t - shown > 500 && ft.length > 4) { shown = t; var s = 0; ft.forEach(function (x) { s += x; }); api.fps = Math.round(1000 * ft.length / s); if (api.onstat) api.onstat(); govern(); }
}
/* 0.5초마다: 34fps 아래가 2.5초 이어지면 한 단계 내리고, WebGPU 가 바닥에서도 느리면 WebGL 로 바꾼다 */
function govern() {
  if (held || st.tier !== null || d.hidden || T < 3) return; slow = api.fps < 34 ? slow + 1 : Math.max(0, slow - 1); if (slow < 5) return; slow = 0;
  if (st.hi) { st.hi = false; if (api.onstat) api.onstat(); return; }
  /* 두 단계를 내려도 빨라지지 않으면 기기가 초당 장면 수를 묶어 둔 것(저전력 모드)이다. 처음 화질로 되돌리고 더 건드리지 않는다 */
  if (!base) base = { l: level, f: api.fps }; else if (level - base.l >= 2 && api.fps < base.f * 1.12 && api.fps >= 24) { level = base.l; held = true; return; }
  if (level < 3) { level++; ft = []; } else if (G.name === 'WebGPU' && FORCE !== 'webgpu') { level = 1; base = null; swap('webgl'); }
}
function fresh() { var n = cv.cloneNode(false); cv.parentNode.replaceChild(n, cv); cv = n; resize.s = ''; hook(); }
function grid(nx, ny) { var v = new Float32Array((nx + 1) * (ny + 1) * 2), i = new Uint32Array(nx * ny * 6), k = 0, x, y; for (y = 0; y <= ny; y++) for (x = 0; x <= nx; x++) { v[k++] = x / nx * 2 - 1; v[k++] = y / ny; } k = 0; for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) { var a = y * (nx + 1) + x, b = a + nx + 1; i[k++] = a; i[k++] = a + 1; i[k++] = b; i[k++] = a + 1; i[k++] = b + 1; i[k++] = b; } return { v: v, i: i }; }
function prep(gpu) {
  data.N = gpu ? 512 : 256; data.mips = noise(data.N); data.grid = gpu ? grid(300, 330) : grid(150, 190);
  DEF = gpu ? { NS: '14', ND: '8', LODN: '95.0', LODF: '190.0' } : { NS: '8', ND: '4', LODN: '48.0', LODF: '95.0' };
}
/* 첫 장면이 정말 보이는지 읽어 보고 나서야 합격시킨다 */
function trial(g) {
  var pl = st.play; st.play = true; G = g; resize.s = ''; resize(); if (T === 0) { for (var i = 0; i < 90; i++) { waves(T += .033, st.sea); sail(.033); spray(.033); } var a0 = autoPose(0, clamp((1.25 - innerWidth / innerHeight) / .7, 0, 1)); cam.tY = cam.yaw = a0[0]; cam.pitch = cam.tP = a0[1]; }
  var f1 = step(.016); st.play = pl; return Promise.resolve(draw(f1, true)).then(function (v) { if (!(v > 6) || g.bad) throw new Error('black'); g.lost = function () { swap(g.name === 'WebGPU' ? 'webgl' : 'again'); }; api.renderer = g.name; return g; });
}
function open(kind) {
  if (kind === 'webgpu') { prep(true); return openGPU(cv, data, DEF).then(function (g) { return trial(g).catch(function (e) { g.kill(); throw e; }); }); }
  prep(false); return Promise.resolve().then(function () { return openGL(cv, data, DEF); }).then(function (g) { return trial(g).catch(function (e) { g.kill(); throw e; }); });
}
var again = 0;
function swap(k) {
  if (dead || !running && mode === 'swap') return; mode = 'swap'; running = false; var old = G; G = null; if (old) old.kill(); if (k === 'again' && ++again > 2) { still(); return; }
  fresh(); open('webgl').then(go, still);
}
function go() { mode = ''; ft = []; slow = 0; running = true; root.classList.remove('nogl'); if (api.onstat) api.onstat(); }
/* 어느 렌더러도 안 되면 정지 그림. 빈 화면은 보이지 않는다 */
function still() { dead = true; running = false; G = null; api.renderer = ''; root.classList.add('nogl'); done(); if (api.onstat) api.onstat(); }
function done() { d.body.classList.add('ready'); }

/* 손으로 돌리기 */
var pt = null;
function hook() {
  cv.addEventListener('pointerdown', function (e) { if (e.button) return; pt = { id: e.pointerId, x: e.clientX, y: e.clientY, go: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  cv.addEventListener('pointermove', function (e) { if (!pt || e.pointerId !== pt.id) return; var dx = e.clientX - pt.x, dy = e.clientY - pt.y; if (!pt.go) { if (Math.abs(dx) + Math.abs(dy) < 6) return; pt.go = true; if (api.onfree) api.onfree(); } pt.x = e.clientX; pt.y = e.clientY; cam.tY -= dx * .0052; cam.tP = clamp(cam.tP + dy * .0040, -.02, 1.05); });
  ['pointerup', 'pointercancel'].forEach(function (k) { cv.addEventListener(k, function () { pt = null; }); });
}
function turn(x, y) { cam.tY += x; cam.tP = clamp(cam.tP + y, -.02, 1.05); }

var api = w.STORM = {
  renderer: '', fps: 0, dpr: 1, onstat: null, onfree: null, onplay: null, set: function (k, v) { st[k] = v; if (k === 'bolt') bolt.next = Math.min(bolt.next, T + mix(24, 2.6, Math.pow(Math.max(v, .001), .7))); if (k === 'hi') resize(); }, get: function (k) { return st[k]; },
  turn: turn, strike: strike, warm: function (s) { var p = st.play; st.play = true; for (; s > 0; s -= .033) step(.033); st.play = p; }, canHi: function () { return !!G && G.name === 'WebGPU' && pc(); },
  /* 공용 셸의 화질: 0 울트라 · 1 표준 · 3 절약. 자동으로 돌아오면 셸이 resize 만 보내므로 거기서 푼다 */
  atelier: { setTier: function (k) { st.tier = k === 3 ? 2 : k; resize(); } },
  state: function () { return { renderer: api.renderer, fps: api.fps, dpr: api.dpr, w: cv.width, h: cv.height, level: level, tier: st.tier, hi: st.hi, mist: mist.n, flash: flash(), t: T, running: running }; }
};
/* 화면을 벗어나면 멈추고, 돌아와도 스스로 다시 움직이지 않는다 */
d.addEventListener('visibilitychange', function () { if (d.hidden && st.play) { st.play = false; if (api.onplay) api.onplay(); } });
w.addEventListener('resize', function () { var sh = w.USHELL; if (sh && sh.gfx === 'auto') st.tier = null; resize(); });
hook();
fetch(BASE + 'ship.bin' + VER).then(function (r) { if (!r.ok) throw new Error('ship'); return r.arrayBuffer(); }).then(function (b) {
  var h = new DataView(b), nv = h.getUint32(4, true), ni = h.getUint32(8, true); data = { ship: { v: new Uint8Array(b, 16, nv * 16), i: new Uint16Array(b, 16 + nv * 16, ni) } };
  if (FORCE === 'webgl') return open('webgl'); return open('webgpu').catch(function () { G = null; fresh(); return open('webgl'); });
}).then(function () { go(); requestAnimationFrame(loop); done(); }).catch(still);
})(window, document);
