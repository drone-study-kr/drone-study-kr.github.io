/* 우산노트 소리 문지기 v1.3 (2027-01-02): 화면 이탈 자동 일시정지 + 현장음 크기 상한 + 첫 손짓에 AudioContext 깨우기 + 밤의 서재 예외
   지도 · museum/ · specials/ 전편이 함께 쓴다. <head> 맨 앞에서 defer 없이 불러야 한다(다른 스크립트보다 먼저 소리를 등록하기 위해).

   화면을 벗어날 때(visibilitychange → hidden, pagehide)
     1) 재생 중인 이야기·이어 듣기·장면 넘김을 각 편의 일시정지로 멈춘다 → 버튼도 ▶ 로 바뀐다
     2) 모든 <audio>/<video>(문서에 붙지 않은 new Audio() 포함)를 pause()
     3) 모든 AudioContext 를 suspend()
     4) requestAnimationFrame 을 세워 둔다
   돌아왔을 때
     화면 그리기만 다시 돌린다. 이야기와 소리는 멈춘 그대로이고, 방문자가 재생이나 소리 켜기를 누르면 멈춘 자리부터 이어진다.
     스크립트가 스스로 부르는 play()·resume() 은 그때까지 받아들이지 않는다.

   현장음 크기 상한(v1.1)
     WebAudio 로 만드는 현장음은 모두 이 파일의 출구 하나를 지나 나간다. 음량을 끝까지 올려도 출력이 -18 dBFS(최댓값 0.1259)를 넘지 않는다.
     낭독 MP3 는 <audio> 로 재생하므로 영향을 받지 않는다. 현장음은 언제나 꺼진 채로 시작한다(각 편의 켜기 단추를 눌러야 난다)

   첫 손짓에 깨우기(v1.2 · 규격 A06)
     화면 어디든 누르는 순간(pointerdown · touchstart · touchend · click · keydown) suspended 인 AudioContext 를 그 자리에서 resume() 한다.
     각 편이 스스로 쉬게 한 것(suspend() 를 부른 것, 예: 현장음 끄기)은 깨우지 않는다. 낭독 <audio> 는 각 편의 ▶ 처리기가 켠다.

   밤의 서재 예외(v1.3 · 2027-01-02 사람이 정함)
     화면이 꺼지거나 다른 앱으로 가도 밤의 서재의 소리만 잇는다. 이야기, 3D 그리기, 나머지 소리는 지금처럼 모두 멈춘다.
     assets/audio-engine/usn-audio-mixer.js 가 밤의 서재를 켠 동안만 USAN_GUARD.keep(AudioContext, [함께 이을 <audio>]) 로 등록하고, 끄면 돌려받은 함수로 푼다. 다른 곳에서는 부르지 않는다.
     화면이 보이는 채로 부른 hold()(예고편 재생 등)에는 예외가 없다.

   이벤트: document 에 'usannote:hold'(멈춤) · 'usannote:release'(방문자가 다시 재생). 상태: USAN_GUARD.state() */
(function () {
  'use strict';
  if (window.USAN_GUARD) return;
  var W = window, D = document;
  var hidden = false;     /* 화면을 벗어나 있다 */
  var locked = false;     /* 돌아왔지만 아직 재생을 누르지 않았다 */
  var tapAt = -1e9;       /* 방문자가 마지막으로 누른 시각 */
  var TAP = 1000;
  var media = [], ctxs = [], resumeAt = null;
  var keeps = [];         /* 밤의 서재로 등록한 { c, media } */
  var spare = false;      /* 이번 멈춤이 화면 이탈이라 예외를 지킨다 */
  function kept(x) { return spare && keeps.some(function (k) { return k.c === x || k.media.indexOf(x) >= 0; }); }

  function add(list, x) { if (list.indexOf(x) < 0) list.push(x); }
  function tapped() { return !hidden && performance.now() - tapAt < TAP; }
  function $(s) { return D.querySelector(s); }
  function attr(s, k, v) { var e = $(s); return !!e && e.getAttribute(k) === v; }
  function quiet(p) { if (p && p.catch) p.catch(function () {}); return p; }

  /* ───── 1. 편별 재생 상태와 일시정지 ───── */
  function film(n) { return { on: function () { return !!W[n].playing; }, stop: function () { W[n].pause(); } }; }
  function state(n, k) { return { on: function () { return !!W[n].state()[k]; }, stop: function () { W[n].pause(); } }; }
  var MAP = {
    on: function () {
      var a = $('#docentAudio');
      return !!(a && !a.paused && !a.ended) || attr('#docentAllBtn', 'data-on', 'true') || attr('#docentBtn', 'data-state', 'playing') || attr('#play', 'data-on', 'true') || gates().some(function (g) { return g.state().playing; });
    },
    stop: function () {
      var a = $('#docentAudio'), src = a && a.src;
      if (a && src && !a.paused && !a.ended && a.currentTime > 0) resumeAt = { el: a, src: src, t: a.currentTime };
      gates().forEach(function (g) { if (g.pause && g.state().playing) g.pause(); });
      /* 연출(단계 공개)이 버튼을 가로채지 않게 하고 원래 버튼의 '정지'를 그대로 쓴다 */
      var pass = W.USAN_VOICE_PASS; W.USAN_VOICE_PASS = true;
      try {
        if (attr('#docentAllBtn', 'data-on', 'true')) $('#docentAllBtn').click();
        else if (attr('#docentBtn', 'data-state', 'playing')) $('#docentBtn').click();
        if (attr('#play', 'data-on', 'true')) $('#play').click();
      } finally { W.USAN_VOICE_PASS = pass; }
      if (a && !a.paused) a.pause();   /* 한국사 지도의 재생 시계는 요소에 따로 만든 pause() 를 쓴다 */
    }
  };
  function gates() { return [W.USAN_DGATE, W.SIEGE1453].filter(function (g) { return g && g.state; }); }
  var PAGE = {
    '100-inventions-3d': { on: function () { return !!W.INVENT100.info().playing; }, stop: function () { W.INVENT100.stop(); } },
    'cosmic-zoom': state('COSMIC', 'play'),
    'earth-time-machine-3d': state('GTM', 'playing'),
    'impact-to-humans-3d': state('IMPACT', 'playing'),
    'naval-battles-12-3d': film('NAVAL'),
    'silkroad-trade-3d': { on: function () { return !!W.SR.st.play; }, stop: function () { $('#play').click(); } },
    /* world-architecture-3d 는 이야기 재생과 소리가 없다. 화면 그리기만 세운다 */
    '20000-leagues-3d': film('NAUTILUS'), 'chibi-battle-3d': film('CHIBI'),
    'divine-comedy-3d': film('COMEDY'), 'journey-to-the-west-3d': film('XIYOUJI')
  };
  var name = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  /* 목록에 없는 새 작품은 페이지가 내보내는 window.USANNOTE_WORK = { playing, pause, … } 를 그대로 쓴다 */
  var WORK = { on: function () { return !!W.USANNOTE_WORK.playing(); }, stop: function () { W.USANNOTE_WORK.pause(); } };
  var page = /-map$/.test(name) ? MAP : PAGE[name] || WORK;
  /* 아직 준비 중이라 API 가 없으면 재생 중이 아닌 것으로 본다 */
  function playing() { try { return page.on(); } catch (e) { return false; } }
  function stopPage() { if (playing()) { try { page.stop(); } catch (e) {} } }

  /* ───── 2. <audio> · <video> ───── */
  var MP = W.HTMLMediaElement && W.HTMLMediaElement.prototype, play = MP && MP.play;
  if (play) MP.play = function () {
    add(media, this);
    if (!this.muted && (hidden || locked) && !kept(this)) {
      if (!tapped()) return Promise.reject(new DOMException('화면을 벗어나 일시정지된 상태입니다', 'AbortError'));
      release();
    }
    var r = resumeAt, el = this;
    if (r && r.el === el) {
      resumeAt = null;
      /* 같은 장면을 다시 틀면 처음이 아니라 멈춘 자리부터 */
      if (r.src === el.src && Math.abs(el.currentTime - r.t) > 0.3) {
        var seek = function () { try { el.currentTime = r.t; } catch (e) {} };
        if (el.readyState > 0) seek(); else el.addEventListener('loadedmetadata', seek, { once: true });
      }
    }
    return play.apply(this, arguments);
  };
  /* 멈춰 있는 동안 진행 바를 끌어 옮겼으면 옮긴 자리부터 */
  D.addEventListener('seeking', function (e) { if (resumeAt && resumeAt.el === e.target) resumeAt.t = e.target.currentTime; }, true);
  function stopMedia() {
    [].forEach.call(D.querySelectorAll('audio,video'), function (m) { add(media, m); });
    media.forEach(function (m) { try { if (!m.paused && !kept(m)) m.pause(); } catch (e) {} });
  }

  /* ───── 3. AudioContext ───── */
  function own(c) {
    var it = { c: c, want: false, off: false, resume: c.resume, suspend: c.suspend };
    ctxs.push(it);
    c.resume = function () {
      it.off = false;
      if ((hidden || locked) && !kept(c)) { it.want = true; return Promise.resolve(); }
      return it.resume.apply(c, arguments);
    };
    c.suspend = function () { it.want = false; it.off = true; return it.suspend.apply(c, arguments); };
    /* 전화·다른 앱 때문에 끊겼던 소리를 브라우저가 스스로 되살리는 경우까지 막는다 */
    c.addEventListener('statechange', function () {
      if (c.state === 'closed') ctxs.splice(ctxs.indexOf(it), 1);
      else if ((hidden || locked) && !kept(c) && c.state === 'running') sleep(it);
    });
    if (hidden || locked) sleep(it);
    return c;
  }
  function sleep(it) { it.want = true; try { quiet(it.suspend.call(it.c)); } catch (e) {} }
  function stopContexts() { ctxs.forEach(function (it) { if (it.c.state === 'running' && !kept(it.c)) sleep(it); }); }
  /* 등록을 풀 때 아직 화면 밖이면 그 자리에서 재운다 */
  function keep(c, list) {
    var k = { c: c, media: list || [] }; keeps.push(k);
    return function () {
      var i = keeps.indexOf(k); if (i < 0) return; keeps.splice(i, 1);
      if (hidden) { stopMedia(); stopContexts(); }
    };
  }
  ['AudioContext', 'webkitAudioContext'].forEach(function (k) {
    var AC = W[k];
    if (!AC || !W.Proxy || !W.Reflect) return;
    W[k] = new Proxy(AC, { construct: function (t, a, n) { return own(Reflect.construct(t, a, n)); } });
  });

  /* 누르는 그 이벤트 안에서 바로 깨운다. 휴대폰은 pointerdown·touchstart 를 사용자 조작으로 치지 않기도 하므로 touchend·click 에서도 다시 본다 */
  function unlock(e) {
    if (!e.isTrusted || hidden || locked) return;
    ctxs.forEach(function (it) { if (!it.off && it.c.state !== 'running' && it.c.state !== 'closed') { try { quiet(it.resume.call(it.c)); } catch (x) {} } });
  }
  ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (k) { W.addEventListener(k, unlock, { capture: true, passive: true }); });

  /* ───── 3-1. 현장음 출구: 스피커로 가는 모든 연결을 이 자리로 돌린다 ───── */
  var CEIL = 0.1258;   /* -18.0 dBFS */
  var AN = W.AudioNode && W.AudioNode.prototype, link = AN && AN.connect, unlink = AN && AN.disconnect;
  function outlet(c) {
    for (var i = 0; i < ctxs.length; i++) if (ctxs[i].c === c) {
      var it = ctxs[i];
      if (!it.out) {
        it.out = c.createWaveShaper();
        /* 평소에는 9 dB 낮추기만 하고(음색 그대로), 갑자기 큰 소리는 상한 안쪽에서 부드럽게 눌러 어떤 입력에도 넘지 않는다 */
        var n = 2049, v = new Float32Array(n);
        for (var j = 0; j < n; j++) v[j] = CEIL * Math.tanh((j / (n - 1) * 2 - 1) * 0.355 / CEIL);
        it.out.curve = v;
        link.call(it.out, c.destination);
      }
      return it.out;
    }
    return null;   /* OfflineAudioContext 등은 건드리지 않는다 */
  }
  if (link) {
    AN.connect = function (to) {
      var o = to && W.AudioDestinationNode && to instanceof W.AudioDestinationNode ? outlet(to.context) : null;
      if (!o) return link.apply(this, arguments);
      link.call(this, o); return to;
    };
    AN.disconnect = function (to) {
      var o = to && W.AudioDestinationNode && to instanceof W.AudioDestinationNode ? outlet(to.context) : null;
      return o ? unlink.call(this, o) : unlink.apply(this, arguments);
    };
  }

  /* ───── 4. 화면 그리기 ───── */
  var raf = W.requestAnimationFrame, caf = W.cancelAnimationFrame, wait = [], fake = -1, real = {};
  W.requestAnimationFrame = function (f) {
    if (!hidden) return raf.call(W, f);
    wait.push({ id: fake, f: f });
    return fake--;
  };
  W.cancelAnimationFrame = function (id) {
    if (id >= 0 || id === undefined || id === null) return caf.call(W, id);
    wait = wait.filter(function (w) { return w.id !== id; });
    if (real[id]) { caf.call(W, real[id]); delete real[id]; }
  };
  function wakeFrames() {
    var list = wait; wait = [];
    list.forEach(function (w) { real[w.id] = raf.call(W, function (t) { delete real[w.id]; run(w.f, t); }); });
  }
  /* 이미 예약돼 있던 한 장은 그대로 그려지고, 그 안에서 다시 예약하는 것부터 세워 둔다 */
  function run(f, t) { if (hidden) wait.push({ id: fake--, f: f }); else f(t); }

  /* ───── 5. 멈춤 · 복귀 · 다시 재생 ───── */
  function tell(n) { try { D.dispatchEvent(new Event('usannote:' + n)); } catch (e) {} }
  function hold() {
    if (hidden) return;
    spare = D.visibilityState === 'hidden';
    hidden = locked = true; tapAt = -1e9;
    stopPage(); stopMedia(); stopContexts();
    tell('hold');
  }
  function show() {
    if (!hidden || D.visibilityState === 'hidden') return;
    /* 벗어나 있는 동안 준비가 끝나 스스로 시작한 재생도 멈춘 채로 보여 준다 */
    stopPage(); stopMedia(); stopContexts();
    hidden = false;
    wakeFrames();
  }
  function release() {
    if (!locked || hidden) return;
    locked = false;
    ctxs.forEach(function (it) { if (it.want) { it.want = false; quiet(it.resume.call(it.c)); } });
    tell('release');
  }
  var poll = 0, wantSound = false;
  /* 소리 켜기 버튼을 눌러 켠 상태가 되었는지 */
  var SOUND = '#snd,#sound,#ambSw,#usnHud [data-k="audio"],#uwb [data-k="audio"]';
  function soundOn() {
    return ['#snd', '#sound', '#ambSw'].some(function (s) { return attr(s, 'aria-pressed', 'true') || attr(s, 'aria-checked', 'true') || attr(s, 'data-on', '1'); });
  }
  function onTap(e) {
    if (!locked || hidden || !e.isTrusted) return;
    tapAt = performance.now();
    if (e.type === 'click' && e.target && e.target.closest && e.target.closest(SOUND)) wantSound = true;
    /* 화면을 한 번 눌러 재생하는 지도(0.4초 뒤), 장면을 옮긴 뒤 저절로 시작하는 연출, 받아 오는 데 시간이 걸리는 장면까지 잠깐 지켜본다 */
    clearInterval(poll);
    var n = 0;
    poll = setInterval(look, 250);
    setTimeout(look, 0);
    function look() {
      if (locked && !hidden && (playing() || (wantSound && soundOn()))) release();
      wantSound = false;
      if (!locked || hidden || ++n > 24) clearInterval(poll);
    }
  }
  W.addEventListener('click', onTap, true);
  W.addEventListener('pointerup', onTap, true);
  W.addEventListener('keydown', onTap, true);

  D.addEventListener('visibilitychange', function () { if (D.hidden) hold(); else show(); }, true);
  W.addEventListener('pagehide', hold, true);
  W.addEventListener('pageshow', show, true);

  W.USAN_GUARD = {
    version: '1.3', ceiling: CEIL, outlet: function () { return ctxs.map(function (it) { return it.out; }).filter(Boolean); }, hold: hold, show: show, keep: keep,
    state: function () {
      return {
        hidden: hidden, locked: locked, leaving: spare, playing: playing(), waitingFrames: wait.length, keeping: keeps.length,
        media: media.map(function (m) { return { src: m.currentSrc || m.src, paused: m.paused, muted: m.muted, t: m.currentTime }; }),
        contexts: ctxs.map(function (it) { return it.c.state; })
      };
    }
  };
})();
