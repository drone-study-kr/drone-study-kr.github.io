/* 우산노트 바다 엔진(Ocean Engine) v1.0 (2027-01-01) — 대항해시대 지도의 울트라 · 풀 연출 전용 바다
   · 렌더러: WebGPU 를 먼저 켜고, 없거나 느리거나 화면이 검으면 WebGL2. 둘 다 안 되면 약속이 깨지고(reject) 부르는 쪽이 원래 연출을 그대로 쓴다
   · 렌더러 두 벌, 거스트너 파도, 번개, 물보라는 specials/storm-sea/engine.js 에서 가져왔다. 여기서는 스스로 돌지 않고 부르는 쪽이 준 진행률만 그린다
   · 배: 12대 해전 v4 의 갤리온을 구운 galleon-fair.bin · galleon-storm.bin (assets/ocean/tools/bake-galleon.js)
   · 첫 배는 원점에 두고 물이 배의 속도만큼 뒤로 흐른다. 뱃머리는 -z, 단위는 m
   쓰는 법  USN_OCEAN.open({ canvas, mood:'storm'|'sunset', ships:1~4, seed, force:''|'webgpu'|'webgl' }) → Promise<무대>
            무대.size(폭, 높이, DPR) · 무대.render(u 0~1, 흐른 시간 초) · 무대.pace(ms) · 무대.dispose() · 무대.onlost */
(function (w, d) {
'use strict';
var S = w.OCEAN_SHADERS, NG = S.NG, TAU = Math.PI * 2, ME = d.currentScript, BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0];
var MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function mix(a, b, t) { return a + (b - a) * t; }
function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* ═ 1. 무늬: 잔물결 기울기(RG) · 구름(B) · 거품 그물(A). 화면이 멈칫하지 않게 다른 일꾼(Worker)이 계산하고, 못 쓰면 여기서 한다 ═ */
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
var NC = {};
function mips(N) {
  return NC[N] || (NC[N] = new Promise(function (ok) {
    var here = function () { ok(noise(N)); };
    try {
      var url = URL.createObjectURL(new Blob(['var TAU=Math.PI*2;' + clamp + mix + ss + noise + 'onmessage=function(e){var r=noise(e.data);postMessage(r,r.map(function(x){return x.buffer}))}'], { type: 'text/javascript' })), k = new Worker(url);
      k.onmessage = function (e) { ok(e.data); k.terminate(); URL.revokeObjectURL(url); }; k.onerror = function () { k.terminate(); here(); }; k.postMessage(N);
    } catch (e) { here(); }
  }));
}
var BC = {};
function hull(name) {
  return BC[name] || (BC[name] = fetch(BASE + name + '.bin' + VER).then(function (r) { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then(function (b) {
    var h = new DataView(b), nv = h.getUint32(4, true), ni = h.getUint32(8, true); return { v: new Uint8Array(b, 16, nv * 16), i: new Uint16Array(b, 16 + nv * 16, ni) };
  }).catch(function (e) { delete BC[name]; throw e; }));
}

var SM = 1024, BMAX = 420, PMAX = 2600, NS = 4;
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
    if (!data.force && (soft || MOBILE && navigator.deviceMemory && navigator.deviceMemory <= 4 || ad.limits.maxTextureDimension2D < 8192 || (navigator.hardwareConcurrency || 8) < 4)) throw new Error('low');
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
      p.setBindGroup(0, g0); p.setPipeline(pipes.cast); p.setVertexBuffer(0, B.ship); p.setIndexBuffer(B.shipI, 'uint16'); p.drawIndexed(data.ship.i.length, F.ships); p.end();
      p = e.beginRenderPass({ colorAttachments: [{ view: skV, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
      p.setBindGroup(0, g0); p.setPipeline(pipes.sky); p.draw(3); p.end();
      var out = cx.getCurrentTexture();
      p = e.beginRenderPass({ colorAttachments: [{ view: msT.createView(), resolveTarget: out.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [.09, .11, .12, 1] }], depthStencilAttachment: { view: dpT.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
      p.setBindGroup(0, g1);
      p.setPipeline(pipes.ship); p.setVertexBuffer(0, B.ship); p.setIndexBuffer(B.shipI, 'uint16'); p.drawIndexed(data.ship.i.length, F.ships);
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
    g.useProgram(pr.cast); g.bindVertexArray(V.ship); g.drawElementsInstanced(g.TRIANGLES, data.ship.i.length, g.UNSIGNED_SHORT, 0, F.ships); g.disable(g.POLYGON_OFFSET_FILL);
    g.bindFramebuffer(g.FRAMEBUFFER, fk); g.viewport(0, 0, sw, shh); g.disable(g.DEPTH_TEST); g.useProgram(pr.sky); g.bindVertexArray(V.none); g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); bindT(tk, ts); g.enable(g.DEPTH_TEST); g.clearColor(.09, .11, .12, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.useProgram(pr.ship); g.bindVertexArray(V.ship); g.drawElementsInstanced(g.TRIANGLES, data.ship.i.length, g.UNSIGNED_SHORT, 0, F.ships);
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

/* 번개 줄기: 가운데를 어긋나게 쪼개 가며 줄기를 만들고, 마디에서 가지를 친다 */
function grow(out, a, b, wd, k, dep) {
  var P = [a, b], r = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * .17, i, n = dep ? 4 : 6;
  while (n--) { var N = [P[0]]; for (i = 1; i < P.length; i++) { var p = P[i - 1], q = P[i]; N.push([(p[0] + q[0]) / 2 + (Math.random() - .5) * r, (p[1] + q[1]) / 2 + (Math.random() - .5) * r * .55, (p[2] + q[2]) / 2 + (Math.random() - .5) * r], q); } P = N; r *= .54; }
  for (i = 1; i < P.length; i++) {
    var f = i / P.length; out.push([P[i - 1], P[i], wd * (1 - f * .45), k * (1 - f * (dep ? .75 : .2))]);
    if (dep < 2 && i < P.length * .8 && Math.random() < (dep ? .10 : .13)) { var s = (dep ? .45 : .5) * (1 - f) + .12, vx = b[0] - a[0], vy = b[1] - a[1]; var L = Math.hypot(vx, vy, b[2] - a[2]) * s; grow(out, P[i], [P[i][0] + (Math.random() - .5) * L * 1.5, P[i][1] + (vy < -100 ? -1 : -.4) * L * mix(.35, .8, Math.random()), P[i][2] + (Math.random() - .5) * L], wd * .5, k * .5, dep + 1); }
  }
}
function grid(nx, ny) { var v = new Float32Array((nx + 1) * (ny + 1) * 2), i = new Uint32Array(nx * ny * 6), k = 0, x, y; for (y = 0; y <= ny; y++) for (x = 0; x <= nx; x++) { v[k++] = x / nx * 2 - 1; v[k++] = y / ny; } k = 0; for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) { var a = y * (nx + 1) + x, b = a + nx + 1; i[k++] = a; i[k++] = a + 1; i[k++] = b; i[k++] = a + 1; i[k++] = b + 1; i[k++] = b; } return { v: v, i: i }; }

/* ═ 3. 날씨 ═ 시간에 따라 바뀌는 값은 [처음, 끝]
   sea 파도 · wind 바람 · rain 비 · bolt 번개 · storm 셰이더의 날씨(1 폭풍 · 0 노을) · clear 구름이 걷힌 정도 · wake 흰 항적 · key 해(구름 틈 빛) [방위, 높이] · kc 그 색 · disk 둥근 해
   at 나머지 배의 자리[오른쪽, 뒤쪽] · cam 카메라 [진행률, 방위, 높이각, 거리, 바라보는 높이]. 방위 0 = 뱃머리 앞에서, π = 고물 뒤에서. tall 은 세로 화면 */
var PI = Math.PI;
var MOODS = {
  storm: { rig: 'galleon-storm', sea: [.40, .66], wind: [.55, .88], rain: [.45, .95], bolt: [.30, .62], storm: 1, clear: 0, wake: .95, key: [3.48, .20], kw: 1, kc: [1, .95, .76], disk: 0, lamp: 1,
    at: [[-88, 74], [96, 128], [10, 210]],
    cam: [[0, 1.02, .100, 116, 15], [.42, .52, .052, 84, 15], [.78, .20, .070, 88, 14], [1, -.10, .120, 112, 15]],
    tall: [[0, .62, .115, 128, 11], [.42, .34, .062, 110, 11], [.78, .14, .075, 110, 10], [1, -.06, .125, 126, 11]] },
  sunset: { rig: 'galleon-fair', sea: [.13, .10], wind: [.22, .16], rain: [0, 0], bolt: [0, 0], storm: 0, clear: .135, wake: 1.25, key: [-.34, .115], kw: 1.55, kc: [1, .56, .25], disk: 1, lamp: .55,
    at: [[74, -92], [-92, -64], [26, -208]],
    cam: [[0, PI - 1.30, .100, 92, 13], [.40, PI - .82, .135, 98, 12], [.75, PI - .46, .190, 124, 9], [1, PI - .30, .235, 146, 7]],
    tall: [[0, PI - .98, .110, 126, 11], [.40, PI - .62, .150, 132, 9], [.75, PI - .36, .215, 152, 4], [1, PI - .24, .260, 168, 1]] }
};
/* 화질 단계: 0 에서 시작해 느리면 한 단계씩 내린다. 화면 배율은 부르는 쪽 값(1.5 이하)과 비교해 작은 쪽 */
var TIERS = [{ dpr: 1.5, sky: .60, rain: 1, parts: 1 }, { dpr: 1.25, sky: .46, rain: .7, parts: .75 }, { dpr: 1, sky: .36, rain: .5, parts: .5 }, { dpr: .75, sky: .26, rain: .3, parts: .3 }];
/* 길이 m · 진폭 m · 방향(도). 0° = 바람 방향. 앞 8개는 정점까지, 뒤 8개는 빛에만 쓴다 */
var WIND = Math.atan2(-.62, .78), WX = Math.cos(WIND), WZ = Math.sin(WIND), SPEED = 5.2, LEN = 44;
var WAVES = [[148, 4.0, 92], [103, 3.1, 18], [74, 1.95, 60], [54, 1.30, -24], [40, .88, 80], [29, .58, 30], [21, .37, -40], [15, .24, 66],
  [11.3, .155, 8], [8.4, .115, -31], [6.3, .085, 47], [4.8, .062, -12], [3.7, .046, 71], [2.9, .034, 22], [2.3, .026, -47], [1.8, .020, 38]];

function Stage(opt) {
  var M = MOODS[opt.mood] || MOODS.storm, n = clamp(opt.ships || 1, 1, NS), cv = opt.canvas, G = null, dead = false, U = new Float32Array(UN), T = 0, uu = 0, level = 0, cw = 2, ch = 2, dpr = 1, sig = '';
  var seed = (opt.seed || 7) * 7919 % 2147483647; function R() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  var st = { sea: 0, wind: 0, rain: 0, bolt: 0 }, me = { name: '', onlost: null };
  function at(a) { return mix(a[0], a[1], ss(0, .62, uu)); }
  function put(k, a, b, c, e) { var o = UO[k]; U[o] = a; U[o + 1] = b; U[o + 2] = c; U[o + 3] = e; }

  /* ── 파도 ── */
  var wv = WAVES.map(function (a, i) { var t = WIND + a[2] * PI / 180, k = TAU / a[0]; return { x: Math.cos(t), z: Math.sin(t), k: k, a0: a[1], a: 0, om: Math.sqrt(9.81 * k), ph: i * 2.399 + 1.3 + (opt.seed || 0), p: 0, q: 0 }; });
  function waves() {
    var m = mix(.10, 1.62, Math.pow(st.sea, 1.15)), sum = 0, top = 0, i, v;
    for (i = 0; i < NG; i++) { v = wv[i]; v.a = v.a0 * m; sum += v.k * v.a; top += v.a; }
    for (i = 0; i < 16; i++) { v = wv[i]; if (i >= NG) v.a = v.a0 * mix(.35, 1.25, Math.min(1, .35 * st.sea + .75 * st.wind)); v.q = i < NG ? Math.min(1, .92 / sum) : 0; v.p = ((v.om + v.k * v.z * SPEED) * T + v.ph) % TAU; }
    return top;
  }
  function sea(x, z, o) { /* 물 위 점 (x,z)의 높이. 옆으로 밀린 만큼 두 번 되짚는다 */
    var px = x, pz = z, y = 0, j, i, f, c, dx, dz, v;
    for (j = 0; j < 3; j++) { dx = dz = y = 0; for (i = 0; i < NG; i++) { v = wv[i]; f = v.k * (v.x * px + v.z * pz) - v.p; c = Math.cos(f) * v.q * v.a; dx += v.x * c; dz += v.z * c; y += Math.sin(f) * v.a; } px = x - dx; pz = z - dz; }
    if (o) { var xx = 0, zz = 0, xz = 0; for (i = 0; i < NG; i++) { v = wv[i]; f = v.k * (v.x * px + v.z * pz) - v.p; c = Math.sin(f) * v.q * v.a * v.k; xx += v.x * v.x * c; zz += v.z * v.z * c; xz += v.x * v.z * c; } o.J = (1 - xx) * (1 - zz) - xz * xz; }
    return y;
  }

  /* ── 배: 뱃바닥 아래 15곳의 물높이로 떠오름·앞뒤·좌우 흔들림을 구하고 무게만큼 늦게 따라간다 ── */
  var fleet = []; for (var q0 = 0; q0 < n; q0++) fleet.push({ x: q0 ? M.at[q0 - 1][0] : 0, z: q0 ? M.at[q0 - 1][1] : 0, y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, yaw: 0, ph: q0 * 2.1, m: new Float32Array(16) });
  function sail(s, dt) {
    var sx = 0, sy = 0, sz = 0, zz = 0, xx = 0, i, j, h, y = mix(.35, 1, st.wind); s.yaw = (.035 * Math.sin(T * .19 + s.ph) + .02 * Math.sin(T * .43 + s.ph)) * y;
    var cy = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    for (i = -2; i <= 2; i++) for (j = -1; j <= 1; j++) { var lx = j * 3.9, lz = i * 8.4; h = sea(s.x + lx * cy + lz * sn, s.z - lx * sn + lz * cy); sy += h; sz += h * lz; zz += lz * lz; sx += h * lx; xx += lx * lx; }
    var ty = sy / 15 * .95, tp = -Math.atan(sz / zz) * .92, tr = Math.atan(sx / xx) * .55 - .02 - .075 * st.wind;
    s.vy += ((ty - s.y) * 6.4 - s.vy * 3.4) * dt; s.y += s.vy * dt; s.vp += ((tp - s.p) * 4.6 - s.vp * 2.6) * dt; s.p += s.vp * dt; s.vr += ((tr - s.r) * 2.1 - s.vr * 1.4) * dt; s.r += s.vr * dt;
    var ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), cb = Math.cos(s.p), sb = Math.sin(s.p), cc = Math.cos(s.r), sc = Math.sin(s.r), m = s.m, L = LEN;
    m[0] = (ca * cc + sa * sb * sc) * L; m[1] = cb * sc * L; m[2] = (-sa * cc + ca * sb * sc) * L; m[4] = (-ca * sc + sa * sb * cc) * L; m[5] = cb * cc * L; m[6] = (sa * sc + ca * sb * cc) * L;
    m[8] = sa * cb * L; m[9] = -sb * L; m[10] = ca * cb * L; m[12] = s.x; m[13] = s.y - .5; m[14] = s.z; m[15] = 1;
  }
  function onShip(x, y, z) { var m = fleet[0].m; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }

  /* ── 번개: 1.2초 안에 두 번 치지 않는다(빛 과민 보호) ── */
  var bolt = { t: -99, next: 1.6, x: 0, y: 700, z: -1500, d: [0, 1, 0], D: new Float32Array(BMAX * 8), D0: [], pow: 1 };
  function strike() {
    var a = cam.az + (R() - .5) * 1.1, D = mix(950, 2100, R()); bolt.t = T; bolt.x = Math.sin(a) * D; bolt.z = -Math.cos(a) * D; bolt.y = mix(560, 780, R()); bolt.pow = mix(.70, 1.0, R());
    var l = Math.hypot(bolt.x, bolt.y, bolt.z); bolt.d = [bolt.x / l, bolt.y / l, bolt.z / l]; bolt.D0 = [];
    if (R() < .8) grow(bolt.D0, [bolt.x, bolt.y, bolt.z], [bolt.x + (R() - .5) * 420, -20, bolt.z + (R() - .5) * 300], 2.6, 1, 0); else grow(bolt.D0, [bolt.x - 420, bolt.y - 170, bolt.z], [bolt.x + 480, bolt.y - 120 * R(), bolt.z + 200], 1.7, .8, 0);
  }
  function flash() {
    var x = T - bolt.t, f; if (x < 0 || x > 2.6) return 0;
    f = Math.exp(-x / .10) + Math.exp(-x / .55) * .16; if (x > .38) f += (Math.exp(-(x - .38) / .13) * .62 + Math.exp(-(x - .38) / .6) * .10) * Math.min(1, (x - .38) / .03);
    return f * bolt.pow * Math.min(1, x / .025 + .35);
  }

  /* ── 물보라 ── */
  var mist = { n: 0, D: new Float32Array(PMAX * 8), a: [] }, bowV = 0, bowP = 0, slap = 0, crest = {};
  function puff(x, y, z, vx, vy, vz, s0, s1, life, al) { if (mist.a.length < PMAX * TIERS[level].parts) mist.a.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, s0: s0, s1: s1, t: 0, l: life, al: al, r: R() }); }
  function spray(dt) {
    var wsp = 4 + 15 * st.wind, i, j, k9 = mix(.45, 1, M.storm);
    var b = onShip(0, .035, -.475), h = sea(b[0], b[2]) - b[1], v = (h - bowP) / Math.max(dt, .001); bowP = h; bowV = mix(bowV, clamp(v, -9, 9), .35);
    var hit = clamp((bowV - .5) * .30, 0, 1) * ss(-2.2, 1, h) + .05, m = hit * 520 * dt * (.4 + st.sea) * k9; if (slap > 0) slap -= dt;
    if (hit > .42 && slap <= 0 && M.storm > .5) { slap = 1.5; m += 230 * (.4 + st.sea); }
    m = Math.floor(m + R()); for (i = 0; i < m; i++) {
      var s = R() < .5 ? -1 : 1, f = R(), p = onShip(s * (.012 + .10 * f), .02 + .03 * R(), -.50 + .20 * f), up = (3 + 9 * R()) * (.45 + hit);
      puff(p[0], Math.max(p[1], sea(p[0], p[2]) + .1), p[2], s * (2 + 5 * R()) * (.5 + hit), up * k9, -1.5 + 5 * R(), .2 + .35 * R(), (.8 + 2.0 * R() * R() + .4 * R()) * k9, .9 + 1.0 * R(), .14 + .24 * R());
    }
    m = Math.floor(st.sea * st.wind * 24 * dt + R()); if (M.storm > .5) for (i = 0; i < m; i++) { p = onShip(-.115, .05, -.35 + .8 * R()); h = sea(p[0] - 1, p[2]); if (h > p[1] - 1.8) for (j = 0; j < 7; j++) puff(p[0] - .6, h + .4, p[2] + (R() - .5) * 4, -1 + 2 * R(), 3 + 6 * R(), (R() - .5) * 3, .35, 1.5 + 1.7 * R(), .9 + .8 * R(), .24 + .2 * R()); }
    m = M.storm > .5 ? Math.floor(150 * st.wind * st.wind * (.25 + st.sea) * dt * 6 + R()) : 0; for (i = 0; i < m; i++) {
      var D = 14 + 150 * Math.sqrt(R()), a = cam.az + (R() - .5) * 1.7, x = cam.e[0] + Math.sin(a) * D, z = cam.e[2] - Math.cos(a) * D; h = sea(x, z, crest);
      if (crest.J < .50 && h > 1) puff(x, h + .2, z, WX * wsp * (.6 + .5 * R()), .8 + 2.4 * R(), WZ * wsp * (.6 + .5 * R()), .5 + .5 * R(), 2.6 + 4.5 * R(), .9 + 1.2 * R(), .10 + .17 * R());
    }
    var A = mist.a, k = 0, o = mist.D, F = Math.exp(-dt * .9); for (i = 0; i < A.length; i++) {
      var q = A[i]; q.t += dt; if (q.t >= q.l) continue; A[k] = q; q.vy -= 8.2 * dt; q.vx = WX * wsp * .8 + (q.vx - WX * wsp * .8) * F; q.vz = WZ * wsp * .8 + SPEED * .5 + (q.vz - WZ * wsp * .8 - SPEED * .5) * F;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; var u = q.t / q.l, e = k * 8; o[e] = q.x; o[e + 1] = q.y; o[e + 2] = q.z; o[e + 3] = mix(q.s0, q.s1, Math.sqrt(u)); o[e + 4] = q.al * Math.min(1, u * 9) * (1 - u) * (1 - u * .4); o[e + 5] = q.r; k++;
    }
    A.length = k; mist.n = k;
  }

  /* ── 카메라: 진행률이 정한 길을 따라간다. 물속에 잠기지 않게만 들어 올린다 ── */
  var cam = { e: [0, 12, 90], az: 0, lift: 0 };
  function pose(K) { var i = 1; while (i < K.length - 1 && uu > K[i][0]) i++; var a = K[i - 1], b = K[i], t = ss(a[0], b[0], uu); t = mix(clamp((uu - a[0]) / (b[0] - a[0]), 0, 1), t, .55); return [1, 2, 3, 4].map(function (k) { return mix(a[k], b[k], t); }); }
  function camera(dt) {
    var asp = cw / ch, tall = clamp((1.25 - asp) / .7, 0, 1), A = pose(M.cam), B = pose(M.tall), P = A.map(function (x, i) { return mix(x, B[i], tall); }), s0 = fleet[0];
    var fv = mix(.62, .82, tall), foc = [0, P[3] + s0.y * .35, -2], cp = Math.cos(P[1]), e = [foc[0] + Math.sin(P[0]) * cp * P[2], Math.sin(P[1]) * P[2] + 3.2, foc[2] - Math.cos(P[0]) * cp * P[2]];
    var top = 0; for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) top = Math.max(top, sea(e[0] + i * 5, e[2] + j * 5));
    var need = Math.max(0, top + 2.6 - e[1]); cam.lift += (need - cam.lift) * (1 - Math.exp(-dt * (need > cam.lift ? 7 : 1.2))); e[1] += Math.max(cam.lift, need * .98);
    var g = M.storm > .5 ? .20 + .35 * st.wind : .07; e[0] += Math.sin(T * .9) * .22 * g; e[1] += Math.sin(T * 1.27 + 1) * .30 * g;
    cam.e = e; var f = [foc[0] - e[0], foc[1] - e[1], foc[2] - e[2]], l = Math.hypot(f[0], f[1], f[2]); f = [f[0] / l, f[1] / l, f[2] / l];
    var x = [-f[2], 0, f[0]], lx = Math.hypot(x[0], x[2]); x = [x[0] / lx, 0, x[2] / lx]; var ro = .009 * Math.sin(T * .37) * (.15 + st.sea), y = [x[1] * f[2] - x[2] * f[1], x[2] * f[0] - x[0] * f[2], x[0] * f[1] - x[1] * f[0]];
    var cr = Math.cos(ro), sr = Math.sin(ro), X = [0, 1, 2].map(function (i) { return x[i] * cr + y[i] * sr; }), Y = [0, 1, 2].map(function (i) { return y[i] * cr - x[i] * sr; });
    cam.az = Math.atan2(f[0], -f[2]); var th = Math.tan(fv / 2), nn = .6, fr = 9000, Pz = [1 / (th * asp), 1 / th];
    var m = new Float32Array(16), tr = [-(X[0] * e[0] + X[1] * e[1] + X[2] * e[2]), -(Y[0] * e[0] + Y[1] * e[1] + Y[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2]];
    var gpu = G.name === 'WebGPU', Q = gpu ? fr / (nn - fr) : (fr + nn) / (nn - fr), W = gpu ? nn * fr / (nn - fr) : 2 * fr * nn / (nn - fr);
    for (i = 0; i < 3; i++) { m[i * 4] = X[i] * Pz[0]; m[i * 4 + 1] = Y[i] * Pz[1]; m[i * 4 + 2] = -f[i] * Q; m[i * 4 + 3] = f[i]; } m[12] = tr[0] * Pz[0]; m[13] = tr[1] * Pz[1]; m[14] = tr[2] * Q + W; m[15] = -tr[2];
    U.set(m, UO.vp); put('cam', e[0], e[1], e[2], T); put('cx', X[0], X[1], X[2], th * asp); put('cy', Y[0], Y[1], Y[2], th); put('cz', f[0], f[1], f[2], 0);
    put('res', cv.width, cv.height, 2 * th / cv.height, 1 / th); var bk = 34, fx = f[0] / lx, fz = f[2] / lx; put('grd', e[0] - fx * bk, e[2] - fz * bk, Math.min(PI, Math.atan(th * asp) + .30), 8800);
  }

  /* ── 빛과 그림자: 지금 가장 센 빛(해 또는 번개)에서 첫 배를 내려다본다 ── */
  function light(fl) {
    var kd = [Math.sin(M.key[0]) * Math.cos(M.key[1]), Math.sin(M.key[1]), -Math.cos(M.key[0]) * Math.cos(M.key[1])], l;
    var on = fl > .05, L = on ? bolt.d.slice() : kd; if (on && L[1] < .28) { L[1] = .28; l = Math.hypot(L[0], L[1], L[2]); L = L.map(function (x) { return x / l; }); }
    put('key', kd[0], kd[1], kd[2], M.kw); put('kc', M.kc[0], M.kc[1], M.kc[2], M.disk); put('mo', M.storm, M.clear, M.wake, n);
    put('fl', L === kd ? bolt.d[0] : L[0], L === kd ? Math.max(.28, bolt.d[1]) : L[1], L === kd ? bolt.d[2] : L[2], fl); put('fb', bolt.x, bolt.y, bolt.z, on ? 1 : 0);
    var x = [L[2], 0, -L[0]], lx = Math.hypot(x[0], x[2]) || 1; x = [x[0] / lx, 0, x[2] / lx]; var y = [L[1] * x[2] - L[2] * x[1], L[2] * x[0] - L[0] * x[2], L[0] * x[1] - L[1] * x[0]], off = on || M.storm > .5 ? 30 : 120, r = 38, Rr = 60 + off, c = [-L[0] * off, 16 + fleet[0].y - L[1] * off, -3 - L[2] * off], o = UO.smat, gpu = G.name === 'WebGPU', zs = gpu ? .5 : 1, zo = gpu ? .5 : 0;
    for (var i = 0; i < 3; i++) { U[o + i * 4] = x[i] / r; U[o + i * 4 + 1] = y[i] / r; U[o + i * 4 + 2] = -L[i] / Rr * zs; U[o + i * 4 + 3] = 0; }
    U[o + 12] = -(x[0] * c[0] + x[1] * c[1] + x[2] * c[2]) / r; U[o + 13] = -(y[0] * c[0] + y[1] * c[1] + y[2] * c[2]) / r; U[o + 14] = (L[0] * c[0] + L[1] * c[1] + L[2] * c[2]) / Rr * zs + zo; U[o + 15] = 1;
  }

  /* ── 한 장면 ── */
  function resize() {
    if (!G) return; var q = TIERS[level], r = Math.min(dpr, q.dpr), k = Math.min(1, G.max / Math.max(cw * r, ch * r)), W1 = Math.max(2, Math.round(cw * r * k)), H1 = Math.max(2, Math.round(ch * r * k)), s = q.sky * (G.name === 'WebGPU' ? 1 : .8), a = Math.max(2, Math.round(cw * s)), b = Math.max(2, Math.round(ch * s)), g = [W1, H1, a, b].join();
    if (g === sig) return false; sig = g; put('sky', a, b, 0, 0); G.size(W1, H1, a, b); return true;
  }
  function step(dt) {
    st.sea = at(M.sea); st.wind = at(M.wind); st.rain = at(M.rain); st.bolt = at(M.bolt); T += dt; me.top = waves();
    if (dt) { fleet.forEach(function (s) { sail(s, dt); }); if (st.bolt > .005 && T > bolt.next) { strike(); bolt.next = T + Math.max(1.4, mix(9, 2.2, st.bolt) * mix(.6, 1.35, R())); } }
    camera(dt); if (dt) spray(dt);
  }
  function draw(probe) {
    var fl = flash(), i, s, o; light(fl);
    put('par', .1 + st.sea * 1.4, st.wind, st.rain, me.top * .52); put('wnd', WX, WZ, 0, -SPEED * T);
    for (i = 0; i < NS; i++) { s = fleet[Math.min(i, n - 1)]; U.set(s.m, UO.sh + i * 16); o = UO.hul + i * 4; U[o] = s.x; U[o + 1] = s.z; U[o + 2] = Math.sin(s.yaw); U[o + 3] = Math.cos(s.yaw); }
    var lp = onShip(0, .335, .556); put('lmp', lp[0], lp[1], lp[2], M.lamp * (1 + .10 * Math.sin(T * 9.1) * Math.sin(T * 5.3)));
    for (i = 0; i < 16; i++) { var v = wv[i]; o = UO.wv + i * 4; U[o] = v.x; U[o + 1] = v.z; U[o + 2] = v.k; U[o + 3] = v.a; U[UO.wp + i * 4] = v.p; U[UO.wp + i * 4 + 1] = v.q; }
    var nb = 0, x = T - bolt.t, vis = x < 0 ? 0 : x < .30 ? Math.exp(-x / .13) : x > .38 && x < .85 ? Math.exp(-(x - .38) / .11) * .8 : 0;
    if (vis > .03) for (i = 0; i < bolt.D0.length && nb < BMAX; i++) { var b = bolt.D0[i], k = nb * 8, D = bolt.D; D[k] = b[0][0]; D[k + 1] = b[0][1]; D[k + 2] = b[0][2]; D[k + 3] = b[2]; D[k + 4] = b[1][0]; D[k + 5] = b[1][1]; D[k + 6] = b[1][2]; D[k + 7] = b[3] * vis; nb++; }
    return G.frame(U, { ships: n, bolt: nb, boltD: bolt.D, mist: mist.n, mistD: mist.D, rain: st.rain < .02 ? 0 : Math.round((G.name === 'WebGPU' ? 9000 : 3200) * TIERS[level].rain * (.15 + .85 * st.rain)), probe: probe });
  }
  function warm(sec) { for (var t = 0; t < sec; t += .033) step(.033); }

  /* ── 켜기: 첫 장면이 정말 보이는지 읽어 보고 나서야 합격시킨다 ── */
  function boot(kind) {
    var gpu = kind === 'webgpu', N = gpu ? 512 : 256;
    return Promise.all([mips(N), hull(M.rig)]).then(function (r) {
      if (dead) throw new Error('closed');
      var data = { N: N, mips: r[0], ship: r[1], grid: gpu ? grid(300, 330) : grid(150, 190), force: opt.force === 'webgpu' };
      var D = gpu ? { NS: '14', ND: '8', LODN: '95.0', LODF: '190.0' } : { NS: '8', ND: '4', LODN: '48.0', LODF: '95.0' };
      return gpu ? openGPU(cv, data, D) : openGL(cv, data, D);
    }).then(function (g) {
      if (dead) { g.kill(); throw new Error('closed'); }
      G = g; sig = ''; resize(); if (!T) warm(3); else step(0);
      return Promise.resolve(draw(true)).then(function (v) { if (!(v > 6) || g.bad) throw new Error('black'); me.name = g.name; g.lost = function () { if (!dead && me.onlost) me.onlost(g.name); }; return me; }).catch(function (e) { G = null; g.kill(); throw e; });
    });
  }
  me.size = function (W, H, r) { cw = Math.max(2, W); ch = Math.max(2, H); dpr = Math.min(r || 1, 1.5); return resize(); };
  /* u: 구간 진행률 0~1, dt: 그동안 흐른 시간(초). 0 이면 같은 순간을 다시 그린다 */
  me.render = function (u, dt) { if (!G || dead) return; uu = clamp(u, 0, 1); resize(); if (dt > 0) { var k = Math.max(1, Math.ceil(dt / .05)); for (var i = 0; i < k; i++) step(dt / k); } else step(0); draw(false); };
  me.warm = function (u, s) { uu = clamp(u, 0, 1); if (G && !dead) warm(s); };
  /* 느린 기기: 한 단계씩 낮춘다. 바닥에서도 느리면 false */
  var slow = 0, cnt = 0; me.pace = function (ms) { cnt++; slow += ((ms > 42 ? 1 : 0) - slow) * .06; if (cnt > 30 && slow > .7) { cnt = 0; slow = 0; if (level < 3) level++; else if (ms > 180) return false; } return true; };
  me.state = function () { return { name: me.name, t: T, u: uu, level: level, w: cv.width, h: cv.height, mist: mist.n, ships: n, sea: st.sea, rain: st.rain, flash: flash() }; };
  me.dispose = function () { if (dead) return; dead = true; if (G) G.kill(); G = null; mist.a = []; };
  me.boot = boot; return me;
}

/* ═ 4. 열기 ═ 캔버스는 한 번 WebGPU 로 쓰면 WebGL 로 바꿀 수 없어서 새것으로 갈아 끼운다 */
function open(o) {
  var kinds = o.force ? [o.force] : ['webgpu', 'webgl'], me = null;
  function go(k) {
    o.canvas = o.fresh(); var s = Stage(o); s.size(o.w, o.h, o.dpr); me = s;
    return s.boot(kinds[k]).catch(function (e) { s.dispose(); if (e && e.message === 'closed' || k + 1 >= kinds.length) throw e; return go(k + 1); });
  }
  var p = go(0); p.cancel = function () { if (me) me.dispose(); }; return p;
}
w.USN_OCEAN = { version: '1.0', open: open, moods: MOODS, preload: function (m) { return Promise.all([hull((MOODS[m] || MOODS.storm).rig), mips(navigator.gpu ? 512 : 256)]).catch(function () {}); } };
})(window, document);
