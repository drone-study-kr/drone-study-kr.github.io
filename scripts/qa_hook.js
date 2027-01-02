/* 엔진 QA 훅 (scripts/usan_engine_qa.py 가 검사할 때만 페이지보다 먼저 넣는다. 사이트는 이 파일을 부르지 않는다)
   window.__USAN_QA_HOOK 을 만든다. 페이지가 자기 훅을 두면 그것을 그대로 쓴다.
     three()   renderer.info 와 같은 모양: memory{geometries,textures,programs} · render{calls,triangles,frame}
               WebGL 호출을 직접 세므로 Three.js 가 아닌 지도와 영상 지도도 잰다. 후처리를 쓰는 편은 renderer.info 가
               마지막 한 번(calls 1)만 알려 주지만 여기서는 한 프레임 전체를 센다
     canvas()  화면에서 가장 큰 WebGL 그림판      ready()  로딩 화면이 끝났는지
     scenes    갈 수 있는 장면 수(0 이면 장면을 바꿀 길이 없음)   go(i)  그 장면으로
     enter()   첫 장면으로   exit()  다른 장면으로 나감: 방문자가 작품 안에서 실제로 하는 진입·종료 */
(function () {
  'use strict';
  if (window.__USAN_QA_HOOK || window.__usanQaCount) return;
  var L = [], K = new WeakMap(), on = 0, F = { frame: 0, calls: 0, tris: 0, last: [] }, KINDS = { Buffer: 'buf', Texture: 'tex', Program: 'prog' };
  function fresh(k) { k.live = new WeakSet(); k.use = null; k.buf = k.tex = k.prog = 0; }
  function of(gl) {
    var k = K.get(gl);
    if (!k) {
      k = { ref: new WeakRef(gl) }; fresh(k); K.set(gl, k); L.push(k);
      /* 손실되면 GPU 자원이 모두 사라진다. 복구 뒤에는 처음부터 다시 센다 */
      if (gl.canvas && gl.canvas.addEventListener) gl.canvas.addEventListener('webglcontextlost', function () { fresh(k); });
    }
    return k;
  }
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(function (C) {
    if (!C) return;
    var P = C.prototype;
    Object.keys(KINDS).forEach(function (n) {
      var key = KINDS[n], mk = P['create' + n], rm = P['delete' + n];
      P['create' + n] = function () { var o = mk.apply(this, arguments); if (o) { var k = of(this); k.live.add(o); k[key]++; } return o; };
      P['delete' + n] = function (o) { var k = of(this); if (o && k.live.has(o)) { k.live.delete(o); k[key]--; } return rm.apply(this, arguments); };
    });
    var use = P.useProgram;
    P.useProgram = function (p) { of(this).use = p; return use.apply(this, arguments); };
    /* 손실된 동안, 그리고 되살린 뒤에도 옛 프로그램으로 부른 그리기는 화면에 아무것도 남기지 않으므로 세지 않는다 */
    function draw(n, cnt, inst) {
      var f = P[n]; if (!f) return;
      P[n] = function (mode) { var c = arguments[cnt] || 0, k = of(this); if (!k.use || !k.live.has(k.use) || this.isContextLost()) return f.apply(this, arguments); on++; F.calls++; F.tris += (mode === 4 ? c / 3 : mode === 5 || mode === 6 ? Math.max(0, c - 2) : 0) * (inst ? arguments[inst] || 0 : 1); return f.apply(this, arguments); };
    }
    draw('drawArrays', 2); draw('drawElements', 1); draw('drawArraysInstanced', 2, 3); draw('drawElementsInstanced', 1, 4); draw('drawRangeElements', 3);
  });
  /* 그린 장만 센다. 화면을 갱신할 때마다 그동안 쌓인 호출을 한 장으로 묶는다 */
  requestAnimationFrame(function tick() {
    if (on) { on = 0; F.frame++; F.last.push([F.calls, Math.round(F.tris)]); if (F.last.length > 60) F.last.shift(); F.calls = F.tris = 0; }
    requestAnimationFrame(tick);
  });
  /* frame 은 읽을 때마다 지금 값이어야 한다(F06 이 같은 객체를 두 번 읽는다) */
  function three() {
    var m = { geometries: 0, textures: 0, programs: 0, contexts: 0 }, top = [0, 0];
    L = L.filter(function (k) { return k.ref.deref(); });
    L.forEach(function (k) { if (k.ref.deref().isContextLost()) return; m.contexts++; m.geometries += k.buf; m.textures += k.tex; m.programs += k.prog; });
    F.last.forEach(function (x) { top = [Math.max(top[0], x[0]), Math.max(top[1], x[1])]; });
    return m.contexts || F.frame ? { info: { memory: m, render: { calls: top[0], triangles: top[1], get frame() { return F.frame; } } } } : null;
  }
  function canvas() {
    var best = null, area = 0;
    L.forEach(function (k) { var g = k.ref.deref(), c = g && g.canvas; if (!c || !c.isConnected || g.isContextLost()) return; var r = c.getBoundingClientRect(), a = r.width * r.height; if (a > area) { area = a; best = c; } });
    return best;
  }
  var q = function (s) { return document.querySelector(s); };
  var steps = function () { return window.ROME && ROME.N && ROME.cur ? document.querySelectorAll('#steps .step') : []; };
  var bar = function () { var s = q('#seek,#u3dRange,input[type=range].seek'); return s && +s.max > +s.min ? s : null; };
  var at = 0, PARTS = 6;
  function go(i) {
    var s = steps(), b = bar();
    if (s.length) { if (ROME.cur() !== i && s[i]) s[i].click(); }
    else if (b) { b.value = +b.min + (+b.max - +b.min) * (i + .5) / PARTS; ['input', 'change'].forEach(function (t) { b.dispatchEvent(new Event(t, { bubbles: true })); }); }
    else { for (; at < i; at++) q('#next').click(); for (; at > i; at--) q('#prev').click(); }
    at = i;
  }
  window.__usanQaCount = F;
  window.__USAN_QA_HOOK = {
    injected: true, three: three, canvas: canvas, go: go,
    get scenes() { return steps().length || (bar() || q('#next') && q('#prev') ? PARTS : 0); },
    ready: function () { return document.readyState === 'complete' && !document.getElementById('usLoader') && !document.documentElement.classList.contains('us-boot'); },
    /* 지금 어디인지. go() 뒤에 이 값이 그대로면 장면이 실제로는 바뀌지 않은 것이다 */
    where: function () { var b = bar(); return steps().length ? 'scene ' + ROME.cur() : b ? 't ' + Math.round(+b.value * PARTS / (+b.max - +b.min)) : document.body.innerText.replace(/\s+/g, ' ').slice(0, 4000); },
    enter: function () { go(0); }, exit: function () { go(1); }
  };
})();
