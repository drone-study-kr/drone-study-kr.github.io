/* 우산노트 공용 '양방향 관성 타임랩스' 제스처 v1.0.0 (2026-12-31)
   연도 숫자·타임라인 막대를 좌우로 튕기면 손가락 속도에 비례한 배속으로 시간이 흐르다가 저절로 멈춘다.
     오른쪽(→) = 미래로 빨리 감기(+)     왼쪽(←) = 과거로 되감기(−)     도는 중에 화면을 한 번 누르면 바로 감속 정지

   지구본 회전과 겹치지 않는 이유: 캔버스 이벤트를 가로채지 않는다. 연도 글자와 막대 위에만 투명한 판(.utf-pad)을 얹고
   그 판에서 시작한 손가락만 처리하므로, 판 밖의 드래그·핀치·버튼은 예전 경로 그대로다.
   ?clean=1(영상 촬영용 화면)에서는 아무것도 하지 않는다.

   다른 편에 붙이기: 이 파일을 불러오고 아래 PAGES 에 한 칸을 더하거나, 페이지에서 직접 부른다.
     UsannoteTimelapse.attach({
       get, set,            // 현재 시각 읽기 / 옮기기(초). 연속 값이어야 장면이 끊기지 않는다
       max,                 // 끝 시각(숫자 또는 함수)
       min,                 // 시작 시각(기본 0)
       playing, pause,      // 자동 재생 여부 / 멈추기. 튕기면 자동 재생을 멈추고, 끝나도 멈춘 채로 둔다
       ready,               // 선택: 연도가 화면에 보일 때만 true. false 인 동안 판을 치워 둔다
       year: { el, up },    // 연도 글자 요소, 판을 위로 더 늘릴 px
       track: { el, css },  // 막대 상자, 판의 자리(기본 inset:0). 누르면 이동 · 천천히 끌면 따라오기는 그대로 유지
       scrub,               // 선택: 막대를 누르거나 끌 때의 이동(없으면 set)
       wheelTo              // 선택: 연도 위에서 굴린 휠을 넘겨줄 캔버스
     }) */
(function () {
  'use strict';
  if (window.UsannoteTimelapse) return;

  var TUNE = {
    gain: 8,          // 손가락 1px/ms 당 배속
    maxRate: 20,      // 최고 배속
    minFlick: 0.25,   // 이보다 느리게 떼면 관성 없음(px/ms)
    friction: 1.8,    // 관성 시간상수(초). 클수록 오래 미끄러진다
    brake: 0.06,      // 탭 정지 시간상수(초)
    stopRate: 0.35,   // 이 배속 아래면 정지
    edge: 3.2,        // 양 끝 감속: 남은 거리(초) × edge 를 넘는 배속 금지 → 튕김 없이 멈춤
    slop: 6,          // 움직임으로 보는 최소 거리(px)
    flickStart: 0.6,  // 막대에서 이보다 빠르게 시작하면 '따라오기'가 아니라 '튕기기'
    hold: 110         // 막대를 누른 채 이만큼 있으면 그 자리로 이동(ms)
  };
  var doc = document;
  var clean = new URLSearchParams(location.search).get('clean') === '1';

  function $(e) { return typeof e === 'string' ? doc.querySelector(e) : e; }
  function val(f, d) { return typeof f === 'function' ? f() : f === undefined ? d : f; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function style() {
    if (doc.getElementById('utf-css')) return;
    var s = doc.createElement('style');
    s.id = 'utf-css';
    s.textContent = '.utf-pad{position:absolute;display:block;pointer-events:auto;touch-action:none;cursor:ew-resize;' +
      '-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}' +
      '.utf-pad.track{cursor:pointer}.utf-pad.off{pointer-events:none}';
    doc.head.appendChild(s);
  }

  function attach(o) {
    if (clean) return null;
    var tune = Object.assign({}, TUNE, o.tune);
    var rate = 0, tau = tune.friction, pos = 0, seen = 0, raf = 0, last = 0;   // 관성
    var drag = null, carry = 0, carryAt = -1e9;                               // 손가락
    var pads = [];
    style();

    function lo() { return Math.min(val(o.min, 0), o.get()); }
    function put(t) { pos = t; o.set(t); seen = o.get(); }

    function stop() { rate = 0; if (raf) cancelAnimationFrame(raf); raf = 0; }
    function fling(r) {
      stop();
      if (o.playing && o.playing()) o.pause();
      rate = clamp(r, -tune.maxRate, tune.maxRate);
      tau = tune.friction; pos = seen = o.get(); last = 0;
      raf = requestAnimationFrame(step);
    }
    function step(now) {
      raf = 0;
      /* 버튼·키보드·자동 재생 등 다른 쪽이 시간을 움직였으면 그쪽이 먼저다 */
      if ((o.playing && o.playing()) || Math.abs(o.get() - seen) > 1e-3) return stop();
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      rate *= Math.exp(-dt / tau);
      var end = rate > 0 ? val(o.max) : lo(), left = Math.abs(end - pos);
      if (left < 0.02) { put(end); return stop(); }
      if (Math.abs(rate) < tune.stopRate) return stop();
      /* 끝에 가까울수록 남은 거리에 비례해 느려진다. 지수식이라 프레임이 느려도 끝을 넘지 않는다 */
      var go = Math.min(Math.abs(rate) * dt, left * (1 - Math.exp(-tune.edge * dt)) + 0.01, left);
      put(pos + (rate > 0 ? go : -go));
      raf = requestAnimationFrame(step);
    }

    /* 도는 중 화면 1탭: 빈 곳·지구본이면 급감속, 버튼 같은 조작 요소면 즉시 멈추고 그 동작에 양보 */
    addEventListener('pointerdown', function (e) {
      if (!raf) return;
      carry = rate; carryAt = e.timeStamp;
      var t = e.target;
      if (t && t.closest && t.closest('button,a,select,input,label,[role=button]')) stop();
      else tau = tune.brake;
    }, { capture: true, passive: true });
    addEventListener('keydown', stop, true);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); });

    function speed(e) {
      var s = drag.log, b = s[s.length - 1], a = b;
      if (e.timeStamp - b[0] > 80) return 0;                 // 멈췄다가 뗀 경우
      for (var i = s.length - 1; i >= 0 && b[0] - s[i][0] <= 100; i--) a = s[i];
      return a === b ? 0 : (b[1] - a[1]) / Math.max(8, b[0] - a[0]);
    }
    function follow(x) {                                      // 막대: 손가락 자리로
      var r = drag.box, k = clamp((x - r.left) / r.width, 0, 1);
      if (o.scrub) o.scrub(k * val(o.max)); else o.set(k * val(o.max));
    }
    function jog(x) {                                         // 튕기기 준비: 잡은 순간의 시각에서 상대 이동
      if (o.playing && o.playing()) o.pause();
      put(clamp(drag.t0 + (x - drag.x0) * tune.gain / 1000, drag.min, val(o.max)));
    }

    function pad(host, isTrack, css) {
      var n = doc.createElement('i');
      n.className = 'utf-pad' + (isTrack ? ' track' : '');
      n.setAttribute('aria-hidden', 'true');
      n.style.cssText = css;
      host.appendChild(n);
      pads.push(n);

      n.addEventListener('pointerdown', function (e) {
        if (drag || !e.isPrimary || e.button > 0) return;
        try { n.setPointerCapture(e.pointerId); } catch (x) {}
        drag = { id: e.pointerId, x0: e.clientX, at: e.timeStamp, t0: o.get(), min: lo(), box: n.getBoundingClientRect(), mode: '', caught: carryAt === e.timeStamp, log: [[e.timeStamp, e.clientX]] };
        if (isTrack) drag.timer = setTimeout(function () {
          if (drag && !drag.mode) { stop(); drag.mode = 'follow'; follow(drag.log[drag.log.length - 1][1]); }
        }, tune.hold);
      });
      n.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        drag.log.push([e.timeStamp, e.clientX]);
        if (drag.log.length > 40) drag.log.shift();
        var dx = e.clientX - drag.x0;
        if (!drag.mode) {
          if (Math.abs(dx) < tune.slop) return;
          stop();
          drag.mode = !isTrack || Math.abs(dx) / Math.max(1, e.timeStamp - drag.at) >= tune.flickStart ? 'jog' : 'follow';
          drag.t0 = o.get();
        }
        if (drag.mode === 'jog') jog(e.clientX); else follow(e.clientX);
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag, v = e.type === 'pointerup' && d.mode ? speed(e) : 0;
        clearTimeout(d.timer);
        /* 막대를 톡 누르면 그 자리로 이동. 도는 중의 탭은 '정지'만 한다 */
        if (e.type === 'pointerup' && !d.mode && isTrack && !d.caught) { stop(); follow(e.clientX); }
        drag = null;
        if (Math.abs(v) < tune.minFlick) return;
        var r = v * tune.gain;
        if (carry * r > 0 && e.timeStamp - carryAt < 600) r += carry * 0.6;   // 같은 방향으로 잇달아 튕기면 더 빨라진다
        carry = 0;
        fling(r);
      }
      /* 브라우저 자체 플링 인식을 끈다. 켜져 있으면 튕긴 뒤 약 1초 동안 다른 버튼의 탭(click)이 무시된다 */
      n.addEventListener('touchstart', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
      n.addEventListener('pointerup', up);
      n.addEventListener('pointercancel', up);
      n.addEventListener('lostpointercapture', up);
      if (o.wheelTo) n.addEventListener('wheel', function (e) {
        e.preventDefault();
        $(o.wheelTo).dispatchEvent(new WheelEvent('wheel', e));
      }, { passive: false });
      return n;
    }

    var y = o.year && $(o.year.el), k = o.track && $(o.track.el);
    if (y) {
      if (getComputedStyle(y).position === 'static') y.style.position = 'relative';
      /* 짧은 연도(2026)에서도 튕길 자리가 남도록 최소 폭을 둔다. 왼쪽은 휴대폰 '뒤로 가기' 쓸기와 겹치지 않게 조금만 */
      var yp = pad(y, false, 'left:-8px;top:' + -(o.year.up || 0) + 'px;bottom:-4px;width:max(calc(100% + 24px),240px)');
      if (o.ready) (function look() { yp.classList.toggle('off', !o.ready()); setTimeout(look, 250); })();
    }
    if (k) pad(k, true, o.track.css || 'inset:0');

    return {
      stop: stop,
      fling: fling,
      state: function () { return { running: !!raf, rate: rate, braking: tau === tune.brake, dragging: drag ? drag.mode || 'press' : '' }; },
      pads: pads
    };
  }

  /* ───── 편별 연결 ───── */
  var PAGES = {
    'earth-time-machine-3d': function () {
      var G = window.GTM;
      if (!G || !G.ready) return null;
      var first = G.tOf(2026 - G.stops()[0].a), seek = $('#seek');   // 되감기의 끝 = 4,600,000,000년 전(표지로 넘어가 연도가 사라지지 않게)
      return {
        get: function () { return G.state().T; },
        set: function (t) { hidePop(); G.seek(t); },
        scrub: function (t) { seek.value = t; seek.dispatchEvent(new Event('input', { bubbles: true })); },
        min: first, max: G.duration,
        playing: function () { return G.state().playing; }, pause: G.pause,
        ready: function () { return +$('#hud').style.opacity > 0.5; },
        year: { el: '#yl', up: 26 },
        track: { el: '#bar', css: 'left:0;top:-4px;width:100%;height:calc(100% + 12px)' },   // #seek 와 같은 자리
        wheelTo: '#gl'
      };
      function hidePop() { var p = $('#pop'); if (p && !p.hidden) p.hidden = true; }
    }
  };

  var api = window.UsannoteTimelapse = { version: '1.0.0', TUNE: TUNE, PAGES: PAGES, attach: attach, active: null };
  if (clean) return;
  var make = PAGES[(location.pathname.split('/').pop() || '').replace(/\.html?$/i, '')];
  if (!make) return;
  var tries = 0;
  (function wait() {
    var o = make();
    if (o) api.active = attach(o);
    else if (++tries < 600) setTimeout(wait, 200);
  })();
})();
