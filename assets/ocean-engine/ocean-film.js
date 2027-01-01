/* 우산노트 · ocean-film.js v1.1 (2027-01-01) — 대항해시대 3D(discovery-3d.html)에 Ocean Engine 장면을 끼워 넣는다
   · '울트라 · 풀 연출'에서만 움직인다. 표준에서는 엔진과 무늬를 내려받지도 않는다
   · 영상 엔진의 시각 t 하나로만 그림이 정해진다. 대본 · 자막 · 연도 · 시각표는 읽기만 하고 고치지 않는다
   · 바다 그림은 지도보다 위, 자막보다 아래에 놓인다. 준비되지 않았거나 실패하면 원래 지도 연출이 그대로 보인다(검은 화면 없음)
   · 순서: WebGPU → (없음 · 느린 소프트웨어 · 고장 · 빈 그림) → WebGL2 → 지도
   주소: ?gfx=ultra|std 품질을 이 화면에서만 바꾼다 · ?renderer=webgl|webgpu 시험용 · ?ocean=full 해상도를 낮추지 않는다(녹화용)
   · FPV 카메라: ⚙ 의 FPV 단추를 누른 사람만, 희망봉 폭풍 장면에서만. 저장하지 않으므로 다시 열면 늘 일반 카메라다 */
(function () {
'use strict';
var D = document, W = window, ME = D.currentScript, BASE = (ME && ME.src || '').replace(/[^\/]*$/, ''), VER = (ME && ME.src.match(/\?.*$/) || [''])[0], Q = new URLSearchParams(location.search);
var KEY = 'usannote_gfx_v1', FORCE = Q.get('renderer'), FULL = Q.get('ocean') === 'full', MOB = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
var LITE = !FULL && (Math.min(screen.width || 999, screen.height || 999) < 620 || MOB && (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; } function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
function late(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('late')); }, ms); })]); }
var lib = null; function load() { return lib || (lib = W.USN_OCEAN ? Promise.resolve() : new Promise(function (ok, no) { var s = D.createElement('script'); s.src = BASE + 'ocean-engine.js' + VER; s.onload = ok; s.onerror = function () { lib = null; no(new Error('load')); }; D.head.appendChild(s); })); }

/* 그래픽 드라이버가 통째로 멎어 지도 캔버스까지 잃는 기기: 이 탭에서는 한 단계 낮춘 방법만 쓴다. 0 = 정상, 1 = WebGPU 끔, 2 = 바다 장면 끔 */
function bad(v) { try { if (v != null) sessionStorage.setItem('usannote_oe_bad', String(v)); return +sessionStorage.getItem('usannote_oe_bad') || 0; } catch (e) { return 0; } }

/* list: [{a, b 시각, kind, fadeIn, fadeOut}] */
W.USN_OCEANFILM = function (gl, list, H, isPlaying, redraw) {
  var ultra = (Q.get('gfx') || saved()) === 'ultra', E = null, state = 'idle', skipGPU = FORCE === 'webgl' || bad() > 0, scale = LITE ? .5 : MOB ? .67 : 1, born = 0, cur = 0, pr = null, tx, u = {}, sig = '', last = 0, slow = 0, n = 0, warmed = {}, tries = 0, gpuDied = 0, fpv = false, lent = false, API;
  function size() { var h = Math.round(Math.min(H, 1080) * scale / 36) * 36; return [Math.round(h * 16 / 9), h]; }
  function find(t) { for (var i = 0; i < list.length; i++) if (t < list[i].b) return i; return -1; }
  /* 소프트웨어 어댑터와 아주 작은 칩은 WebGPU 를 쓰지 않는다 */
  function gpuOK() { if (skipGPU || !navigator.gpu) return Promise.resolve(false); return late(navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), 4000).then(function (a) { if (!a) return false; var soft = a.isFallbackAdapter || a.info && (a.info.isFallbackAdapter || /swiftshader|llvmpipe|warp|basic render/i.test(a.info.architecture + ' ' + a.info.description)); return FORCE === 'webgpu' || !soft && a.limits.maxTextureDimension2D >= 8192; }).catch(function () { return false; }); }
  /* 빈 그림 거르기: 실제로 그린 장면을 작게 읽어 밝기와 변화를 본다 */
  function alive(e) { var c = D.createElement('canvas'), ok = 0; c.width = 32; c.height = 18; var x = c.getContext('2d', { willReadFrequently: true }); list.forEach(function (w) { e.render(w.kind, 2.2, .3); x.clearRect(0, 0, 32, 18); x.drawImage(e.canvas, 0, 0, 32, 18); var d = x.getImageData(0, 0, 32, 18).data, m = 0, v = 0, N = d.length / 4, i; for (i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; m /= N * 3; for (i = 0; i < d.length; i += 4) v += Math.abs((d[i] + d[i + 1] + d[i + 2]) / 3 - m); if (m > 6 && m < 246 && v / N > 2) ok++; }); return ok === list.length; }
  function kill() { var e = E; E = null; sig = ''; if (e) try { e.dispose(); } catch (x) {} }
  function build() {
    if (state !== 'idle' || !ultra) return; if (bad() > 1) { state = 'dead'; return; } state = 'busy'; tries++; var gpu = false, made = null, dead = false;
    load().then(gpuOK).then(function (g) {
      gpu = g; var s = size(), c = D.createElement('canvas');
      return late(W.USN_OCEAN.create(c, { webgl: !g, w: s[0], h: s[1], lite: LITE, onlost: function () { dead = true; if (gpu) gpuDied = performance.now(); if (E === made && E) { kill(); state = 'idle'; if (gpu) skipGPU = true; if (tries < 3) build(); else state = 'dead'; redraw(); } } }), 30000);
    }).then(function (e) { made = e; if (e.name === 'WebGPU') return late(e.warm(list[0].kind), 30000).then(function () { return e; }); return e; })
      .then(function (e) { if (dead || e.lost || !alive(e)) throw new Error('blank'); if (!ultra) { E = e; kill(); state = 'idle'; return; } E = e; state = 'on'; born = performance.now(); sig = ''; if (!isPlaying()) redraw(); })
      .catch(function (x) { if (W.console) console.info('[ocean]', x && x.message || x); if (made) try { made.dispose(); } catch (y) {} E = null; if (gpu && tries < 3) { gpuDied = performance.now(); skipGPU = true; state = 'idle'; build(); } else state = 'dead'; });
  }
  function alpha(t) { if (!ultra || !E) return 0; var i = find(t), w = list[i]; if (i < 0 || t <= w.a) return 0; var r = isPlaying() ? sm((performance.now() - born) / 600) : 1; return sm((t - w.a) / w.fadeIn) * sm((w.b - t) / w.fadeOut) * r; }
  function prog() { function c(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; } pr = gl.createProgram(); gl.attachShader(pr, c(gl.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}'));
    /* 자막 뒤와 연도 뒤를 어둡게 하는 정도는 지도 화면과 같은 식이다 */
    gl.attachShader(pr, c(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;uniform sampler2D x;uniform float a,k;out vec4 o;void main(){vec3 c=texture(x,vec2(v.x,1.-v.y)).rgb;float n=abs(v.x*2.-1.);c*=1.-k*.62*smoothstep(.40,.04,v.y)*smoothstep(1.25,.25,n);c*=1.-.42*smoothstep(.80,1.,v.y)*smoothstep(0.,.9,n);vec2 q=(v-vec2(.13,.81))/vec2(.17,.13);c*=1.-.40*exp(-dot(q,q));o=vec4(c*a,a);}')); gl.linkProgram(pr); ['x', 'a', 'k'].forEach(function (q) { u[q] = gl.getUniformLocation(pr, q); });
    tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); }
  /* 느린 기기: 그림 크기를 줄이고, 그래도 느리면 지도로 돌아간다 */
  function pace(ms) { if (FULL) return; n++; slow += ((ms > 50 ? 1 : 0) - slow) * .10; if (n > 14 && slow > .7) { n = 0; slow = 0; if (scale > .36) { scale = Math.max(.34, scale * .72); var s = size(); E.size(s[0], s[1]); sig = ''; } else if (ms > 160) { kill(); state = 'dead'; } } }
  /* 지도 캔버스가 그림 능력을 잃으면(드라이버 재시작) 보던 자리에서 다시 연다. 검은 화면으로 남지 않는다 */
  gl.canvas.addEventListener('webglcontextlost', function () { if (!E && state !== 'busy') return; bad(gpuDied && performance.now() - gpuDied < 15000 ? 1 : E && E.name === 'WebGPU' || state === 'busy' && !skipGPU ? 1 : 2); var v = new URL(location.href); v.searchParams.set('t', cur.toFixed(2)); v.searchParams.delete('scene'); try { history.replaceState(null, '', v.href); if (isPlaying()) sessionStorage.setItem('u3d_resume', '1'); } catch (e) {} setTimeout(function () { location.reload(); }, 1200); });
  API = {
    list: list, alpha: alpha, get ultra() { return ultra; }, get state() { return state; }, get renderer() { return E ? E.name : ''; }, get engine() { return E; },
    set: function (on, keep) { ultra = !!on; if (keep) { lent = false; if (!on) fpv = false; } if (keep) try { localStorage.setItem(KEY, on ? 'ultra' : 'std'); } catch (e) {} if (on) { if (state === 'dead') { state = 'idle'; tries = 0; } build(); } else { kill(); if (state === 'on') state = 'idle'; } if (!isPlaying()) redraw(); },
    get fpv() { return fpv; },
    /* 켜면 그래픽을 이 화면에서만 울트라로 빌려 쓰고(저장 안 함), 끄면 돌려놓는다. 준비되면 장면의 시작 시각, 실패하면 null 을 준다 */
    setFpv: function (on) {
      var w = list.filter(function (q) { return q.kind === 'storm'; })[0]; sig = '';
      if (!on) { fpv = false; if (lent) { lent = false; API.set(false); } else if (!isPlaying()) redraw(); return Promise.resolve(null); }
      if (!w) return Promise.resolve(null); fpv = true; if (!ultra) { lent = true; API.set(true); }
      return API.ready(w.a + .05).then(function (ok) { if (!fpv) return null; if (!ok) { API.setFpv(false); return null; } return w.a; });
    },
    /* 그림 한 장 앞에서 부른다. 장면이 가까워지면(재생 중 45초 전, 멈춰 있으면 그 장면에서) 엔진을 세운다 */
    tick: function (t) { cur = t; if (!ultra) return 0; var i = find(t); if (i >= 0 && state === 'idle' && t > list[i].a - (isPlaying() ? 45 : 0) && tries < 3) build(); return alpha(t); },
    ready: function (t) { return new Promise(function (ok) { API.tick(t); (function w() { if (state === 'busy') setTimeout(w, 40); else ok(state === 'on'); })(); }); },
    draw: function (t, cap) {
      var a = alpha(t); if (a < .002) { last = 0; return; } if (!pr) prog(); var w = list[find(t)], fp = fpv && w.kind === 'storm', s = t.toFixed(4) + scale + fp; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
      if (s !== sig) { sig = s; if (!(fp ? E.render(w.kind, clamp(t - w.a - .35, -1.1, 8.3), 0, true) : E.render(w.kind, t - w.a, clamp((t - w.a) / (w.b - w.a), 0, 1)))) return; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, E.canvas); var now = performance.now(); if (isPlaying() && last && now - last < 900) pace(now - last); last = now; }
      gl.useProgram(pr); gl.uniform1i(u.x, 0); gl.uniform1f(u.a, a); gl.uniform1f(u.k, cap || 0); gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
  return API;
};
})();
