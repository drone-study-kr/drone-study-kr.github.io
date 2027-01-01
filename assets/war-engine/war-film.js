/* 우산노트 · war-film.js v1.0 (2027-01-01) — 2차 세계대전 3D(ww2-3d.html)에 War Engine 명장면을 끼워 넣는다
   · '울트라'에서만 움직인다. 표준에서는 엔진도 모형도 내려받지 않는다
   · 영상 엔진의 시각 t 하나로만 그림이 정해진다. 대본 · 자막 · 연도 · 음성 시각표는 읽기만 한다
   · 지도보다 위, 자막보다 아래에 놓인다. 준비되지 않았거나 실패하면 지도 연출이 그대로 보인다(검은 화면 없음)
   · 순서: WebGPU → (없음 · 소프트웨어 · 고장 · 빈 그림) → WebGL2 → 지도. 대항해시대 3D 의 ocean-film.js 와 같은 방식이다
   주소: ?gfx=ultra|std 이 화면에서만 화질을 바꾼다 · ?renderer=webgl|webgpu 시험용 · ?war=full 해상도를 낮추지 않는다(녹화용) */
(function () {
'use strict';
var D = document, W = window, ME = D.currentScript, BASE = (ME && ME.src || '').replace(/[^\/]*$/, ''), VER = (ME && ME.src.match(/\?.*$/) || [''])[0], Q = new URLSearchParams(location.search);
var KEY = 'usannote_gfx_v1', BAD = 'usannote_we_bad', FORCE = Q.get('renderer'), FULL = Q.get('war') === 'full', MOB = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
var LITE = !FULL && (Math.min(screen.width || 999, screen.height || 999) < 620 || MOB && (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; } function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
function late(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('late')); }, ms); })]); }
var lib = null; function load() { return lib || (lib = W.USN_WAR ? Promise.resolve() : new Promise(function (ok, no) { var s = D.createElement('script'); s.src = BASE + 'war-engine.js' + VER; s.onload = ok; s.onerror = function () { lib = null; no(new Error('load')); }; D.head.appendChild(s); })); }
/* 그래픽 드라이버가 통째로 멎는 기기: 이 탭에서는 한 단계 낮춘다. 0 정상 · 1 WebGPU 끔 · 2 명장면 끔 */
function bad(v) { try { if (v != null) sessionStorage.setItem(BAD, String(v)); return +sessionStorage.getItem(BAD) || 0; } catch (e) { return 0; } }

/* list: [{a, b 시각, kind, fadeIn, fadeOut}] 시각 순서 */
W.USN_WARFILM = function (gl, list, H, isPlaying, redraw) {
  var ultra = (Q.get('gfx') || saved()) === 'ultra', E = null, state = 'idle', skipGPU = FORCE === 'webgl' || bad() > 0, scale = LITE ? .5 : MOB ? .67 : 1, born = 0, cur = 0, pr = null, tx, u = {}, sig = '', last = 0, slow = 0, n = 0, tries = 0, gpuDied = 0, want = '', dead = {}, ready = '', API;
  function size() { var h = Math.round(Math.min(H, 1080) * scale / 36) * 36; return [Math.round(h * 16 / 9), h]; }
  function find(t) { for (var i = 0; i < list.length; i++) if (t < list[i].b) return i; return -1; }
  /* 소프트웨어 어댑터와 아주 작은 칩은 WebGPU 를 쓰지 않는다 */
  function gpuOK() { if (skipGPU || !navigator.gpu) return Promise.resolve(false); return late(navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), 4000).then(function (a) { if (!a) return false; var soft = a.isFallbackAdapter || a.info && (a.info.isFallbackAdapter || /swiftshader|llvmpipe|warp|basic render/i.test(a.info.architecture + ' ' + a.info.description)); return FORCE === 'webgpu' || !soft && a.limits.maxTextureDimension2D >= 8192; }).catch(function () { return false; }); }
  /* 빈 그림 거르기 */
  function alive(e, k) { var c = D.createElement('canvas'); c.width = 32; c.height = 18; var x = c.getContext('2d', { willReadFrequently: true }); e.render(k, 1.2, .2); x.drawImage(e.canvas, 0, 0, 32, 18); var d = x.getImageData(0, 0, 32, 18).data, m = 0, v = 0, N = d.length / 4, i; for (i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; m /= N * 3; for (i = 0; i < d.length; i += 4) v += Math.abs((d[i] + d[i + 1] + d[i + 2]) / 3 - m); return m > 5 && m < 246 && v / N > 2; }
  function kill() { var e = E; E = null; ready = ''; sig = ''; if (e) try { e.dispose(); } catch (x) {} }
  function build() {
    if (state !== 'idle' || !ultra || STILL && isPlaying()) return; if (bad() > 1) { state = 'dead'; return; } state = 'busy'; tries++; var gpu = false, made = null, gone = false;
    load().then(gpuOK).then(function (g) {
      gpu = g; var s = size(), c = D.createElement('canvas');
      return late(W.USN_WAR.create(c, { webgl: !g, w: s[0], h: s[1], lite: LITE, onlost: function () { gone = true; if (gpu) gpuDied = performance.now(); if (E === made && E) { kill(); state = 'idle'; if (gpu) skipGPU = true; if (tries < 3) build(); else state = 'dead'; redraw(); } } }), 30000);
    }).then(function (e) { if (gone || e.lost) throw new Error('lost'); if (!ultra) { try { e.dispose(); } catch (x) {} state = 'idle'; return; } made = E = e; state = 'on'; stage(); })
      .catch(function (x) { fail(x, gpu, made); });
  }
  function fail(x, gpu, e) { if (W.console) console.info('[war]', x && x.message || x); if (E === e) kill(); else if (e) try { e.dispose(); } catch (y) {} if (!ultra) { state = 'idle'; return; } if (gpu && tries < 3) { gpuDied = performance.now(); skipGPU = true; state = 'idle'; build(); } else { state = 'dead'; if (!isPlaying()) redraw(); } }
  /* 가까워진 장면을 세운다. 엔진 하나가 장면을 갈아 끼운다 */
  function stage() { if (!E || !want || ready === want || dead[want] || stage.busy) return; var k = want, e = E; stage.busy = 1; late(e.prepare(k), 90000).then(function () { stage.busy = 0; if (E !== e) return; if (!alive(e, k)) throw new Error('blank ' + k); ready = k; born = performance.now(); sig = ''; if (want !== k) stage(); else if (!isPlaying()) redraw(); }).catch(function (x) { stage.busy = 0; if (E !== e) return; if (e.name === 'WebGPU' && tries < 3) { fail(x, true, e); return; } dead[k] = 1; if (W.console) console.info('[war]', k, x && x.message || x); if (want !== k) stage(); if (!isPlaying()) redraw(); }); }
  function alpha(t) { if (!ultra || !E) return 0; var i = find(t), w = list[i]; if (i < 0 || t <= w.a || ready !== w.kind) return 0; var r = isPlaying() ? sm((performance.now() - born) / 600) : 1; return sm((t - w.a) / w.fadeIn) * sm((w.b - t) / w.fadeOut) * r; }
  function prog() { function c(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; } pr = gl.createProgram(); gl.attachShader(pr, c(gl.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}'));
    /* 자막 뒤와 연도 뒤를 어둡게 하는 정도는 지도 화면과 같은 식이다 */
    gl.attachShader(pr, c(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;uniform sampler2D x;uniform float a,k;out vec4 o;void main(){vec3 c=texture(x,vec2(v.x,1.-v.y)).rgb;float n=abs(v.x*2.-1.);c*=1.-k*.62*smoothstep(.34,.02,v.y)*smoothstep(1.25,.25,n);c*=1.-.42*smoothstep(.80,1.,v.y)*smoothstep(0.,.9,n);vec2 q=(v-vec2(.13,.83))/vec2(.17,.12);c*=1.-.40*exp(-dot(q,q));o=vec4(c*a,a);}')); gl.linkProgram(pr); ['x', 'a', 'k'].forEach(function (q) { u[q] = gl.getUniformLocation(pr, q); });
    tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); }
  /* 느린 기기: 그림 크기를 줄이고, 그래도 느리면 지도로 돌아간다 */
  function pace(ms) { if (FULL) return; n++; slow += ((ms > 50 ? 1 : 0) - slow) * .10; if (n > 14 && slow > .7) { n = 0; slow = 0; if (scale > .36) { scale = Math.max(.34, scale * .72); var s = size(); E.size(s[0], s[1]); sig = ''; } else if (ms > 160) { kill(); state = 'dead'; } } }
  /* 지도 캔버스가 그림 능력을 잃으면 보던 자리에서 다시 연다 */
  gl.canvas.addEventListener('webglcontextlost', function () { if (!E && state !== 'busy') return; bad(gpuDied && performance.now() - gpuDied < 15000 ? 1 : E && E.name === 'WebGPU' || state === 'busy' && !skipGPU ? 1 : 2); var v = new URL(location.href); v.searchParams.set('t', cur.toFixed(2)); v.searchParams.delete('scene'); try { history.replaceState(null, '', v.href); if (isPlaying()) sessionStorage.setItem('u3d_resume', '1'); } catch (e) {} setTimeout(function () { location.reload(); }, 1200); });
  API = {
    list: list, alpha: alpha, get ultra() { return ultra; }, get state() { return state; }, get renderer() { return E ? E.name : ''; }, get engine() { return E; }, get ready_kind() { return ready; },
    /* 지금 보는 자리의 명장면을 아직 세우는 중인가(검사와 녹화가 기다릴 때 본다) */
    get pending() { var i = find(cur); return !!(ultra && i >= 0 && cur > list[i].a && state !== 'dead' && !dead[list[i].kind] && ready !== list[i].kind); },
    /* 이 시각의 옛 무대(war-cine)를 대신 맡는가. 맡는 동안 옛 무대는 쉬고, 고장이면 옛 무대가 나온다 */
    owns: function (t) { if (!ultra || state === 'dead' || STILL) return false; var i = find(t); return i >= 0 && !dead[list[i].kind] && t > list[i].a - 60; },
    set: function (on, keep) { ultra = !!on; if (keep) try { localStorage.setItem(KEY, on ? 'ultra' : 'std'); } catch (e) {} if (on) { if (state === 'dead') { state = 'idle'; tries = 0; dead = {}; } API.tick(cur); } else { kill(); if (state === 'on') state = 'idle'; } if (!isPlaying()) redraw(); },
    /* 그림 한 장 앞에서 부른다. 재생 중에는 45초 전부터, 멈춰 있으면 그 장면에서 세운다 */
    tick: function (t) { cur = t; if (!ultra || STILL && isPlaying()) return 0; var i = find(t); if (i < 0) return 0; var w = list[i]; if (t > w.a - (isPlaying() ? 45 : 0)) { want = w.kind; if (state === 'idle' && tries < 3) build(); else if (state === 'on' && ready !== want) stage(); } return alpha(t); },
    ready: function (t) { return new Promise(function (ok) { API.tick(t); (function w() { var i = find(t); if (!ultra || i < 0 || t <= list[i].a) return ok(false); if (state === 'busy' || stage.busy || state === 'on' && ready !== list[i].kind && !dead[list[i].kind]) setTimeout(w, 40); else ok(state === 'on' && ready === list[i].kind); })(); }); },
    draw: function (t, cap) {
      var a = alpha(t); if (a < .002) { last = 0; return; } if (!pr) prog(); var w = list[find(t)], s = t.toFixed(4) + scale; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
      if (s !== sig) { sig = s; if (!E.render(w.kind, t - w.a + (w.off || 0), clamp((t - w.a) / (w.b - w.a), 0, 1))) return; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, E.canvas); var now = performance.now(); if (isPlaying() && last && now - last < 900) pace(now - last); last = now; if (!E) return; }
      gl.useProgram(pr); gl.uniform1i(u.x, 0); gl.uniform1f(u.a, a); gl.uniform1f(u.k, cap || 0); gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
  return API;
};
})();
