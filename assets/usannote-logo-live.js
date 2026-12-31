/* 우산노트 라이브 아이콘 v1.0 (2026-12-31)
   금빛·흰색 0·1 비가 떨어지다 우산 지붕에 맞고, 반짝이며 튕기거나 곡면을 타고 흘러내린다. 5초마다 이음매 없이 반복.

   쓰는 법
     <span class="hs-stage" data-usan-logo-live> …정적 SVG 우산(64×64)… </span>   → 자동으로 비가 붙는다
     UsanLogoLive.mount(el, { view:[x,y,size], frame:false, worker:true })          → 직접 붙이기 / .destroy()
       view 는 64×64 우산 좌표에서 비를 그릴 범위, frame:false 는 금테 없는 우산(스플래시)
   우산은 항상 SVG 가 그린다(이 파일이 없어도 아이콘은 보인다). 여기서는 비와 반짝임만 캔버스에 그린다.

   · 궤적은 처음 한 번 계산해 두고 화면마다 읽기만 한다 → 매 프레임 물리 계산 없음
   · 모든 아이콘이 requestAnimationFrame 하나를 같이 쓰고, 화면 밖·탭 비활성이면 멈춘다
   · prefers-reduced-motion: reduce 이면 부딪히는 순간의 정지 화면 한 장만 그린다
   · 우산 안쪽과 그 아래는 궤적에서 피하고 한 번 더 오려 내므로 비가 한 픽셀도 들어가지 않는다 */
(function (W) {
  'use strict';
  if (W.UsanLogoLive) return;

  /* ───── 그리기 (화면·워커·아이콘 추출이 모두 같은 함수를 쓴다) ───── */
  function core() {
    var LOOP = 5, HZ = 60, N = LOOP * HZ, PI = Math.PI;
    var CX = 32, CY = 38, R = 18, HALF = 1.6;              /* 지붕은 반지름 18 의 반원, 선 두께의 절반 1.6 */
    var OUT = R + HALF, TOP = 14.4;                        /* 바깥 가장자리, 꼭지 끝 */
    var LOD = {                                            /* 크기별: 작을수록 글자는 크게, 수는 적게 */
      tiny:  { fs: 10.5, n: 17, v: 26, tr: 10, lw: .185, sp: 3 },
      small: { fs: 7.9,  n: 30, v: 26, tr: 13, lw: .160, sp: 4 },
      large: { fs: 5.5,  n: 58, v: 26, tr: 17, lw: .135, sp: 5 }
    };
    var STILL = { tiny: 168 / HZ, small: 297 / HZ, large: 156 / HZ };   /* 양쪽 어깨에서 함께 튀는 순간(정지 화면·아이콘용) */
    var cache = {};
    function rnd(n) { var s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

    function build(lod, view, frame) {
      var key = lod + view.join() + frame; if (cache[key]) return cache[key];
      var L = LOD[lod], fs = L.fs, rg = fs * .42, drops = [], hits = [];
      var in0 = frame ? 4.4 : 0, x0 = view[0] + in0, x1 = view[0] + view[2] - in0, y0 = view[1] + in0, y1 = view[1] + view[2] - in0;
      var span = x1 - x0 - fs * .7, wide = view[2] / 64, n = Math.round(L.n * wide);
      for (var i = 0; i < n; i++) {
        var lane = (i * .61803399 + .37) % 1, gold = rnd(i * 3.7) < .62;
        var x = x0 + fs * .35 + span * lane; if (Math.abs(x - CX) < 1.1) x = CX + (rnd(i) < .5 ? -1.1 : 1.1);
        var d = { t0: (i + .5 * rnd(i * 7.3)) / n * LOOP, g: gold, one: rnd(i * 5.1) < .52, tr: L.tr * (.75 + .6 * rnd(i * 2.9)), X: [], Y: [], A: [], P: [], hit: -1 };
        var y = y0 - fs * .6, vx = 0, vy = L.v * (.88 + .3 * rnd(i * 1.9)), rot = 0, w = 0, touch = 0, age = 0, side = x < CX ? -1 : 1, base = .80 + .20 * rnd(i * 8.7);
        for (var f = 0; f < N - 2; f++) {
          var fadeIn = clamp((y - y0 + fs * .6) / (fs * .8), 0, 1), out = clamp((y1 - y) / 9, 0, 1), a = base * fadeIn * out;
          if (touch) a *= clamp(1 - (age - .55) / .5, 0, 1);
          d.X.push(x); d.Y.push(y); d.A.push(a); d.P.push(rot);
          if (y > y1 + fs || (touch && age > 1.05)) break;
          var dt = 1 / HZ; vy = Math.min(vy + (touch ? 62 : 7) * dt, 46); x += vx * dt; y += vy * dt; rot += w * dt; if (touch) age += dt;
          /* 지붕(반원)과 꼭지에 부딪힘 */
          var C = [[CX, CY, OUT + rg], [CX, TOP + 1.6, 1.6 + rg]];
          for (var q = 0; q < 2; q++) {
            var dx = x - C[q][0], dy = y - C[q][1], r = Math.sqrt(dx * dx + dy * dy), rc = C[q][2];
            if (r >= rc || (q === 0 && dy > 0)) continue;
            var nx = dx / r, ny = dy / r, vn = vx * nx + vy * ny;
            if (Math.abs(nx) < .04) { nx = .04 * side; ny = -.999; }
            x = C[q][0] + nx * rc; y = C[q][1] + ny * rc;
            if (vn < 0) {
              var tx = -ny * side, ty = nx * side, vt = vx * tx + vy * ty, e = touch ? .22 : .40 + .16 * rnd(i * 4.3);
              if (-vn > 9 && touch < 3) hits.push({ f: Math.round(d.t0 * HZ) + f + 1, x: x - nx * rg, y: y - ny * rg, a: Math.atan2(y - CY, x - CX), nx: nx, ny: ny, p: touch ? .45 : 1, g: gold || !touch, s: i });
              if (!touch) { d.hit = f + 1; w = side * (2 + 3.5 * rnd(i * 6.1)); vt += 7 + 7 * rnd(i * 9.7); }
              touch++; vt = vt * .985 + .35; vx = tx * vt - nx * vn * e; vy = ty * vt - ny * vn * e;
            }
          }
          /* 처마 아래로는 우산 폭 바깥으로만 */
          var lim = OUT + fs * .27 + .3, wall = x1 - CX - fs * .27;
          if (y > CY - 1 && Math.abs(x - CX) < lim && touch) { x = CX + side * lim; if (vx * side < 0) vx = 0; }
          if (frame && Math.abs(x - CX) > wall) { x = CX + side * wall; vx *= .2; }
        }
        d.len = d.X.length; d.f0 = Math.round(d.t0 * HZ); drops.push(d);
      }
      return cache[key] = { L: L, drops: drops, hits: hits, x0: view[0], y0: view[1], s: view[2] };
    }

    function digit(g, one, fs, lw) {                       /* 글꼴에 기대지 않는 0 과 1 */
      g.beginPath();
      if (one) { g.moveTo(-.15 * fs, -.17 * fs); g.lineTo(.03 * fs, -.33 * fs); g.lineTo(.03 * fs, .33 * fs); g.moveTo(-.15 * fs, .33 * fs); g.lineTo(.21 * fs, .33 * fs); }
      else g.ellipse(0, 0, .195 * fs, .33 * fs, 0, 0, 2 * PI);
      g.lineWidth = lw * fs; g.stroke();
    }
    function rr(g, x, y, s, r) { g.moveTo(x + r, y); g.arcTo(x + s, y, x + s, y + s, r); g.arcTo(x + s, y + s, x, y + s, r); g.arcTo(x, y + s, x, y, r); g.arcTo(x, y, x + s, y, r); g.closePath(); }

    /* g: 2D 컨텍스트, px: 캔버스 한 변(픽셀), t: 초 */
    function draw(g, px, t, lod, view, frame) {
      var B = build(lod, view, frame), L = B.L, fs = L.fs, k = px / B.s, F = ((t % LOOP) + LOOP) % LOOP * HZ, i, d, h;
      g.setTransform(k, 0, 0, k, -B.x0 * k, -B.y0 * k);
      g.save(); g.lineCap = g.lineJoin = 'round';
      if (frame) { g.beginPath(); rr(g, 3.8, 3.8, 56.4, 12.5); g.clip(); }
      /* 우산 안쪽 + 그 아래를 오려 낸다 */
      g.beginPath(); g.rect(B.x0 - 1, B.y0 - 1, B.s + 2, B.s + 2);
      g.moveTo(CX - OUT, B.y0 + B.s + 1); g.lineTo(CX - OUT, CY); g.arc(CX, CY, OUT, PI, 0); g.lineTo(CX + OUT, B.y0 + B.s + 1); g.closePath(); g.clip('evenodd');
      for (i = 0; i < B.drops.length; i++) {
        d = B.drops[i]; var u = F - d.f0; if (u < 0) u += N;
        var tail = d.hit >= 0 ? d.hit + d.tr / L.v * HZ : 0;
        if (u >= Math.max(d.len - 1, tail)) continue;
        var j = Math.min(Math.floor(u), d.len - 2), m = Math.min(u - j, 1), x = d.X[j] + (d.X[j + 1] - d.X[j]) * m, y = d.Y[j] + (d.Y[j + 1] - d.Y[j]) * m, a = d.A[j] + (d.A[j + 1] - d.A[j]) * m;
        var c = d.g ? '246,203,92' : '232,241,255', hit = d.hit >= 0 && u >= d.hit;
        /* 빛 줄기: 떨어지는 동안은 글자 위로, 부딪힌 뒤에는 지붕으로 빨려 들며 짧아진다 */
        var ty = hit ? d.Y[d.hit] : y - fs * .36, tx = hit ? d.X[d.hit - 1] : x, len = hit ? d.tr - (u - d.hit) / HZ * L.v : d.tr;
        if (len > .5 && (hit || d.hit >= 0 || y < 60)) {
          var gr = g.createLinearGradient(0, ty - len, 0, ty), ta = hit ? .85 : a * (d.g ? .85 : .55);
          gr.addColorStop(0, 'rgba(' + c + ',0)'); gr.addColorStop(1, 'rgba(' + c + ',' + ta.toFixed(3) + ')');
          g.strokeStyle = gr; g.lineCap = 'butt'; g.beginPath(); g.moveTo(tx, ty - len); g.lineTo(tx, ty); g.lineWidth = fs * .13; g.stroke(); g.globalAlpha = .15; g.lineWidth = fs * .40; g.stroke(); g.globalAlpha = 1; g.lineCap = 'round';
        }
        if (u < d.len - 1 && a > .02) {
          g.save(); g.translate(x, y); if (hit) g.rotate(d.P[j]);
          g.strokeStyle = 'rgba(' + c + ',' + (a * .11).toFixed(3) + ')'; digit(g, d.one, fs, L.lw * 2.9); digit(g, d.one, fs, L.lw * 1.9);
          g.strokeStyle = 'rgba(' + (d.g ? '255,214,110' : '248,251,255') + ',' + a.toFixed(3) + ')'; digit(g, d.one, fs, L.lw); g.restore();
        }
      }
      /* 부딪히는 순간: 번짐 + 지붕 선을 따라 퍼지는 반짝임 + 튀는 빛 알갱이 */
      for (i = 0; i < B.hits.length; i++) {
        h = B.hits[i]; var q = (F - h.f + 2 * N) % N / HZ; if (q > .46) continue;
        var z = q / .46, al = Math.pow(1 - z, 1.4) * h.p, rad = (fs * .62 + 4.2 * Math.sqrt(z)) * (.6 + .4 * h.p);
        var rg2 = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, rad);
        rg2.addColorStop(0, 'rgba(255,240,196,' + (.95 * al).toFixed(3) + ')'); rg2.addColorStop(.35, 'rgba(250,206,96,' + (.55 * al).toFixed(3) + ')'); rg2.addColorStop(1, 'rgba(244,201,93,0)');
        g.fillStyle = rg2; g.beginPath(); g.arc(h.x, h.y, rad, 0, 2 * PI); g.fill();
        var wa = .06 + .20 * Math.sqrt(z) * h.p; g.strokeStyle = 'rgba(255,240,190,' + (al * al * al).toFixed(3) + ')'; g.lineWidth = .7;
        g.beginPath(); g.arc(CX, CY, OUT + .1, Math.max(-PI, h.a - wa), Math.min(0, h.a + wa)); g.stroke();
        if (h.p === 1) for (var s = 0; s < L.sp; s++) {
          var an = Math.atan2(h.ny, h.nx) + (s / (L.sp - 1) - .5) * 2.1 + .3 * (rnd(h.s * 3 + s) - .5), sp = 15 + 13 * rnd(h.s + s * 5.3);
          var sx = h.x + Math.cos(an) * sp * q, sy = h.y + Math.sin(an) * sp * q + 26 * q * q;
          g.fillStyle = 'rgba(255,226,150,' + clamp(al * 1.25, 0, 1).toFixed(3) + ')'; g.beginPath(); g.arc(sx, sy, fs * .10 * (1 - .5 * z), 0, 2 * PI); g.fill();
        }
      }
      g.restore();
    }
    return { LOOP: LOOP, STILL: STILL, draw: draw, build: build };
  }

  var C = core(), LOOP = C.LOOP, STILL = -2;
  var D = W.document, list = [], raf = 0, frozen = null, mq = null, reduced = false, io = null;
  function lodOf(cssPx) { return cssPx < 38 ? 'tiny' : cssPx <= 84 ? 'small' : 'large'; }
  try { mq = W.matchMedia('(prefers-reduced-motion: reduce)'); reduced = mq.matches; } catch (e) {}

  /* 공식 배지(배경·금테·한 줄 우산·시계 바늘). 화면에서는 SVG 가 맡고, 아이콘·영상 추출에만 쓴다 */
  function badge(g, px, o) {
    var k = px / 64; o = o || {}; g.setTransform(k, 0, 0, k, 0, 0); g.save(); g.lineCap = g.lineJoin = 'round';
    if (!o.bare) {
      var b = g.createLinearGradient(0, 0, 0, 64); b.addColorStop(0, '#16305A'); b.addColorStop(1, '#0A1730'); g.fillStyle = b;
      g.fill(new Path2D('M16.3 2.1H47.7A14.2 14.2 0 0 1 61.9 16.3V47.7A14.2 14.2 0 0 1 47.7 61.9H16.3A14.2 14.2 0 0 1 2.1 47.7V16.3A14.2 14.2 0 0 1 16.3 2.1Z'));
      g.strokeStyle = '#E5B94C'; g.lineWidth = o.rim || 3.4;
      g.stroke(new Path2D('M16.3 2.1H47.7A14.2 14.2 0 0 1 61.9 16.3V47.7A14.2 14.2 0 0 1 47.7 61.9H16.3A14.2 14.2 0 0 1 2.1 47.7V16.3A14.2 14.2 0 0 1 16.3 2.1Z'));
    }
    g.strokeStyle = '#fff'; g.lineWidth = 3.2; g.fillStyle = '#12294B';
    var dome = new Path2D('M14 38c0-10 8-18 18-18s18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0z');
    g.fill(dome); g.stroke(dome); g.stroke(new Path2D('M32 16v4M32 38v11a4.5 4.5 0 0 1-9 0'));
    g.strokeStyle = g.fillStyle = '#F4C95D'; g.lineWidth = 2.7; g.stroke(new Path2D('M32 29.5v-6M32 29.5l4.8 2.6')); g.beginPath(); g.arc(32, 29.5, 1.9, 0, 6.2832); g.fill(); g.restore();
  }

  function now() { return performance.now() / 1000; }
  function live() { return !reduced && frozen === null && !D.hidden; }
  function mark(it, s) { if (it.state !== s) { it.state = s; it.host.setAttribute('data-usan-live', s); } }
  function size(it) {
    var w = it.cv.getBoundingClientRect().width || 0, css = w * 64 / it.view[2], px = Math.max(16, Math.round(w * Math.min(W.devicePixelRatio || 1, 1.5)));
    it.lod = it.fix || lodOf(css); if (it.px !== px) { it.px = px; if (it.worker) it.worker.postMessage({ px: px, lod: it.lod }); else it.cv.width = it.cv.height = px; }
  }
  function paint(it, t) { if (!it.px || it.worker) return; it.g.setTransform(1, 0, 0, 1, 0, 0); it.g.clearRect(0, 0, it.px, it.px); C.draw(it.g, it.px, t, it.lod, it.view, it.frame); }
  function tick() {
    raf = 0; var t = now(), any = false;
    for (var i = list.length - 1; i >= 0; i--) {
      var it = list[i]; if (!it.host.isConnected) { it.destroy(); continue; }
      if (it.seen && !it.worker) { paint(it, t); any = true; }
    }
    if (any && live()) raf = W.requestAnimationFrame(tick);
  }
  function sync() {
    var on = live();
    if (raf && !on) { W.cancelAnimationFrame(raf); raf = 0; }
    list.forEach(function (it) {
      var run = on && it.seen;
      mark(it, reduced || frozen !== null ? 'still' : run ? 'on' : 'paused');
      if (it.worker) it.worker.postMessage({ run: run, still: frozen !== null ? frozen : reduced ? STILL : -1 });
      else if (reduced || frozen !== null) paint(it, frozen !== null && frozen !== STILL ? frozen : C.STILL[it.lod]);
    });
    if (on && !raf && list.some(function (it) { return it.seen && !it.worker; })) raf = W.requestAnimationFrame(tick);
  }

  /* 로딩 화면용: 3D 준비로 본문이 바빠도 끊기지 않게 워커가 그린다(안 되는 브라우저는 자동으로 일반 방식) */
  function startWorker(cv) {
    if (!cv.transferControlToOffscreen || !W.Worker || !W.Blob) return null;
    var src = 'var C=(' + core + ')(),g,c,px=0,lod,o,run=false,q=0;function d(t){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,px,px);C.draw(g,px,t,lod,o.view,o.frame)}' +
      'function k(){q=0;if(!run)return;if(px)d(performance.now()/1000);q=requestAnimationFrame(k)}' +
      'onmessage=function(e){var m=e.data;if(m.cv){c=m.cv;o=m;g=c.getContext("2d")}if(m.px){px=c.width=c.height=m.px;lod=m.lod}if("run" in m){run=m.run;if(m.still!==-1&&px)d(m.still===-2?C.STILL[lod]:m.still);if(run&&!q)q=requestAnimationFrame(k)}}';
    try {
      var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(url), off = cv.transferControlToOffscreen();
      return { w: w, off: off, url: url };
    } catch (e) { return null; }
  }

  function mount(host, o) {
    if (!host || host.__usanLive) return host && host.__usanLive; o = o || {};
    var it = { host: host, view: o.view || [0, 0, 64], frame: o.frame !== false, fix: o.lod, seen: true, px: 0 }, cv = it.cv = D.createElement('canvas'), v = it.view;
    cv.setAttribute('aria-hidden', 'true'); cv.className = 'usan-live-cv';
    cv.style.cssText = 'position:absolute;display:block;pointer-events:none;max-width:none;left:' + v[0] / .64 + '%;top:' + v[1] / .64 + '%;width:' + v[2] / .64 + '%;height:' + v[2] / .64 + '%';
    if (W.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(cv);
    var wk = o.worker ? startWorker(cv) : null;
    if (wk) { it.worker = wk.w; wk.w.postMessage({ cv: wk.off, view: v, frame: it.frame }, [wk.off]); } else it.g = cv.getContext('2d');
    it.destroy = function () {
      var i = list.indexOf(it); if (i < 0) return; list.splice(i, 1); if (io) io.unobserve(host); if (it.ro) it.ro.disconnect();
      if (it.worker) { it.worker.terminate(); URL.revokeObjectURL(wk.url); } if (cv.parentNode) cv.parentNode.removeChild(cv); host.removeAttribute('data-usan-live'); host.__usanLive = null;
    };
    host.__usanLive = it; list.push(it); size(it);
    if (W.ResizeObserver) { it.ro = new ResizeObserver(function () { size(it); if (reduced || frozen !== null) sync(); }); it.ro.observe(cv); }
    if (io) io.observe(host);
    sync(); return it;
  }
  function scan() { Array.prototype.forEach.call(D.querySelectorAll('[data-usan-logo-live]'), function (el) { var o = {}; try { o = JSON.parse(el.getAttribute('data-usan-logo-live') || '{}'); } catch (e) {} mount(el, o); }); }

  if (W.IntersectionObserver) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.target.__usanLive) e.target.__usanLive.seen = e.isIntersecting; }); sync(); }, { rootMargin: '40px' });
  D.addEventListener('visibilitychange', sync); W.addEventListener('pageshow', sync);
  if (mq) { var onMq = function () { reduced = mq.matches; sync(); }; if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }

  W.UsanLogoLive = {
    version: '1.0', LOOP: LOOP, STILL: C.STILL, mount: mount, scan: scan, badge: badge,
    draw: function (g, px, t, lod, view, frame) { C.draw(g, px, t, lod || lodOf(px), view || [0, 0, 64], frame !== false); },
    build: C.build,
    freeze: function (t) { frozen = t; sync(); }, resume: function () { frozen = null; sync(); },
    state: function () { return { reduced: reduced, hidden: D.hidden, running: !!raf, icons: list.map(function (i) { return { state: i.state, px: i.px, lod: i.lod, worker: !!i.worker }; }) }; }
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', scan);
  scan();   /* async 로 불려도 이미 있는 아이콘에는 바로 붙는다 */
})(window);
