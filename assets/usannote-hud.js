/* 우산노트 공용 HUD v1.4 (2026-12-31)
   지도 9편 · museum/ 전편 · specials/ 4편이 함께 쓰는 단일 스크립트. 설정은 assets/hud-config.json 한 곳에서만 바꾼다.

   fadeOutMs             조작이 없을 때 조작 막대를 숨기기까지의 시간(ms). 0 = 숨기지 않음
   wakeTransitionMs      화면을 한 번 탭했을 때 조작 막대가 돌아오는 시간(ms)
   subtitlePosition      "bottom" = 자막·설명을 가로·세로 모두 아래쪽에 고정 (다른 값이면 스페셜 설명 카드만 원래 자리로)
   buttons               보여 줄 공용 버튼. 이름을 빼면 전편에서 그 버튼이 사라진다
   allowSpeechSynthesis  false = 브라우저 기계음(speechSynthesis) 차단

   설정 파일을 읽지 못하면 아래 DEFAULTS 로 움직인다.
   1부 공통(설정·기계음 차단·지도 연결·스페셜 4편 버튼)  2부 박물관 버튼과 자막 띠(옛 assets/museum-hud.js 를 합침)
   박물관·스페셜 전편의 버튼 4개는 따로 막대를 띄우지 않고 우측 상단 통합 박스(assets/usannote-wordbook.js)의
   둘째 줄에 들어간다: 1줄 다크·단어장·언어·설정 / 2줄 전체화면·회전·소리·자막. 자리와 모양은 usannote-wordbook.css 가 정한다.
   지도는 이미 있는 버튼·자막·자동 숨김을 그대로 쓰고 시간과 표시 여부만 여기서 받는다.
   지도 ⚙ 설정에서 방문자가 직접 고른 자동 숨김 시간이 있으면 그 기기에서는 그 값이 먼저다. */
(function () {
  'use strict';
  if (window.UsannoteHUD) return;

  var doc = document, root = doc.documentElement;
  var DEFAULTS = {
    fadeOutMs: 5000, wakeTransitionMs: 180, subtitlePosition: 'bottom',
    buttons: ['fullscreen', 'rotate', 'audio', 'cc'], allowSpeechSynthesis: false
  };
  var cfg = assign({}, DEFAULTS);
  var CONFIG_URL = new URL('hud-config.json', (doc.currentScript && doc.currentScript.src) || new URL('/assets/usannote-hud.js', location.href)).href;

  /* 스페셜 4편. fade: 숨길 조작 요소 · cap: 설명(자막) · audio: 페이지가 이미 가진 현장음 버튼
     slot: 낭독 MP3 폴더. specials/<slot>/audio/<ko|en|ja|zh-tw|zh-cn>/ch01.mp3 … 가 실제 파일이면 [낭독] 버튼이 저절로 나타난다.
     지금은 0바이트 자리표시 파일이라 숨어 있다(404 도 나지 않는다). 같은 이름의 완성 MP3 로 덮어쓰면 끝이고 코드는 고치지 않는다 */
  var PAGES = {
    '20000-leagues-3d':      { fade: 'header,footer', cap: '#card', audio: '#sound', slot: 'nautilus' },
    'chibi-battle-3d':       { fade: 'header,footer,#reset', cap: '#card', audio: '#snd', slot: 'chibi' },
    'divine-comedy-3d':      { fade: 'header,footer', cap: '#card', audio: '#sound', slot: 'comedy' },
    'journey-to-the-west-3d':{ fade: 'header,footer', cap: '#card', audio: '#sound', slot: 'journey' }
  };
  var MAP_BUTTONS = {
    fullscreen: '#mapFsPort', rotate: '#mapFsLand',
    audio: '#uxAudioBtn,#uxAudioFs,#uxFoldAudio', cc: '#tgCap,#mvCap'
  };
  var MAP_FADE = '#gvFooter,#dock,#miniBar,.tg-pill,#zoomGauge,#timelinePanel,#vocPanel,#legend,#goldSide,#goldChip,#fsWm,.wm,.gv-chip,.gv-edge,#mapCtrl,#mapCtrl > button,#mvTabs,#mvAuto,#viewSwitch,.side,#card';

  var name = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var isMap = /-map$/.test(name), isMuseum = /\/museum\//.test(location.pathname);
  var page = isMap || isMuseum ? null : PAGES[name];
  var clean = /[?&](clean|shorts|still|notext)\b/.test(location.search);

  function assign(a, b) { for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k]; return a; }
  function $(s) { return doc.querySelector(s); }
  function num(v, d, max) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, max) : d; }

  /* ───── 기계음 차단 ───── */
  (function () {
    var P = window.SpeechSynthesis && window.SpeechSynthesis.prototype;
    if (!P || !P.speak) return;
    var speak = P.speak;
    P.speak = function (u) {
      if (cfg.allowSpeechSynthesis === true) return speak.call(this, u);
      setTimeout(function () { try { u.dispatchEvent(new Event('end')); } catch (e) {} }, 0);
    };
  })();

  /* ───── 자동 숨김 ───── */
  function fadeMs() {
    if (isMap && typeof window.__usnHideOwnSec === 'function') {
      var own = window.__usnHideOwnSec();
      if (own !== null) return own > 0 ? own * 1000 : Infinity;
    }
    return cfg.fadeOutMs > 0 ? cfg.fadeOutMs : Infinity;
  }
  var timer = 0, down = {}, selectAt = 0, startX = 0, startY = 0, wakeTap = false, mx = null, my = null, wakeT = 0;
  function mapIdle() { return root.classList.contains('ux-idle') || root.classList.contains('ux-idle3') || root.classList.contains('ux-idle-hold'); }
  function isIdle() { return isMap ? mapIdle() : root.classList.contains('unh-idle'); }
  function busy() {
    for (var k in down) return true;
    if ($('dialog[open]')) return true;
    if (selectAt && Date.now() - selectAt < 30000) return true;
    return false;
  }
  function arm() {
    clearTimeout(timer);
    var ms = fadeMs();
    if (page && !clean && isFinite(ms)) timer = setTimeout(function () { if (busy()) arm(); else root.classList.add('unh-idle'); }, ms);
  }
  function wake() { root.classList.remove('unh-idle'); arm(); }
  function watchPage() {
    var opt = { capture: true, passive: true };
    addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) down[e.pointerId] = 1;
      selectAt = e.target && e.target.closest && e.target.closest('select') ? Date.now() : 0;
      startX = e.clientX; startY = e.clientY; wakeTap = isIdle();
      if (!wakeTap || e.pointerType === 'mouse') wake();
    }, opt);
    addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') {
        if (e.clientX === mx && e.clientY === my) return;
        mx = e.clientX; my = e.clientY; wake();
      } else if (wakeTap) {
        /* 숨은 상태에서 장면을 끌어 돌리는 동안에는 막대를 띄우지 않는다 (지도와 같은 규칙) */
        if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 8) wakeTap = false;
      } else if (!isIdle()) arm();
    }, opt);
    addEventListener('pointerup', function (e) { delete down[e.pointerId]; if (wakeTap || !isIdle()) wake(); wakeTap = false; }, opt);
    addEventListener('pointercancel', function (e) { delete down[e.pointerId]; wakeTap = false; if (!isIdle()) arm(); }, opt);
    ['keydown', 'wheel', 'focusin'].forEach(function (t) { addEventListener(t, wake, opt); });
    addEventListener('change', function () { selectAt = 0; wake(); }, opt);
    addEventListener('blur', function () { down = {}; });
  }
  /* 복귀 속도(wakeTransitionMs)는 숨는 순간에 미리 걸어 두고, 돌아온 뒤에 푼다.
     깨어날 때 걸면 다른 스크립트가 먼저 화면을 계산해 원래 속도(0.32초)로 시작하는 경우가 있다. */
  function watchWake() {
    var was = isIdle();
    new MutationObserver(function () {
      var now = isIdle();
      if (now === was) return;
      was = now;
      clearTimeout(wakeT);
      if (now) root.classList.add('unh-waking');
      else wakeT = setTimeout(function () { root.classList.remove('unh-waking'); }, cfg.wakeTransitionMs + 120);
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  /* ───── 공용 버튼 (지도는 원래 버튼을 쓴다) ───── */
  var ICON = {
    fullscreen: '<g class="u-off"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></g><g class="u-on"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></g>',
    rotate: '<rect x="3" y="3.5" width="8.6" height="14" rx="1.8"/><path d="M14.6 12h4.6a1.8 1.8 0 0 1 1.8 1.8v4.9a1.8 1.8 0 0 1-1.8 1.8H9.5M15 4.2c2.6.2 4.3 1.7 4.6 4.3M21.3 6.8l-1.7 1.9-1.9-1.6"/>',
    audio: '<path d="M4 9.5v5h3.3l4.7 4v-13l-4.7 4z"/><path class="u-on" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="u-off" d="M15.8 9.7l4.6 4.6M20.4 9.7l-4.6 4.6"/>',
    cc: '<rect x="2.5" y="5" width="19" height="14" rx="2.6"/><path d="M10.6 10.3a2.3 2.3 0 1 0 0 3.4M17.3 10.3a2.3 2.3 0 1 0 0 3.4"/>'
  };
  /* 페이지가 원래 가진 소리 버튼. 박스의 소리 버튼이 대신 눌러 주고 원래 것은 감춘다(같은 버튼이 두 번 보이지 않게) */
  var NATIVE = { 'naval-battles-12-3d': '#snd', 'earth-time-machine-3d': '#snd' };
  Object.keys(PAGES).forEach(function (k) { NATIVE[k] = PAGES[k].audio; });
  /* 통합 박스 둘째 줄에 버튼을 넣는다. 박스가 없으면(?clean=1 등) null */
  function dock(list, act) {
    var box = $('#uwb .uwb-box'), out = {};
    if (!box) return null;
    [].forEach.call(box.querySelectorAll('.uwb-h'), function (b) { b.remove(); });
    list.forEach(function (k) {
      var b = out[k] = doc.createElement('button');
      b.type = 'button'; b.className = 'uwb-h'; b.setAttribute('data-k', k);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[k] + '</svg>';
      b.addEventListener('click', function () { act(k); });
      box.appendChild(b);
    });
    box.classList.toggle('uwb-1', !list.length);
    root.classList.toggle('unh-snd', !!out.audio && !!NATIVE[name]);
    return out;
  }
  /* 이름(말풍선·화면 읽기)과 켜짐 표시. on 이 null 이면 켜고 끄는 버튼이 아니다 */
  function face(b, label, on) {
    if (!b) return;
    if (b.title !== label) { b.title = label; b.setAttribute('aria-label', label); }
    if (on !== null) b.setAttribute('aria-pressed', String(on));
  }
  var TX = {
    ko: { fullscreen: '전체화면', rotate: '화면 회전', audio: '소리', cc: '설명 자막', turn: '이 기기에서는 자동 회전이 되지 않습니다. 휴대폰을 직접 돌려 주세요.', nofs: '이 브라우저는 전체화면을 지원하지 않아 조작 단추만 숨깁니다. 화면을 누르면 돌아옵니다.' },
    en: { fullscreen: 'Full screen', rotate: 'Rotate screen', audio: 'Sound', cc: 'Captions', turn: 'This device cannot rotate the screen for you. Please turn your phone.', nofs: 'This browser has no full screen, so the controls are hidden instead. Tap to bring them back.' },
    ja: { fullscreen: '全画面', rotate: '画面の回転', audio: '音', cc: '字幕', turn: 'この端末では自動で回転できません。本体を回してください。', nofs: 'このブラウザーは全画面に対応していないため、操作ボタンだけを隠します。画面を押すと戻ります。' },
    'zh-tw': { fullscreen: '全螢幕', rotate: '旋轉畫面', audio: '聲音', cc: '字幕', turn: '此裝置無法自動旋轉，請直接轉動手機。', nofs: '此瀏覽器不支援全螢幕，因此只隱藏操作按鈕。點一下畫面即可恢復。' },
    'zh-cn': { fullscreen: '全屏', rotate: '旋转画面', audio: '声音', cc: '字幕', turn: '此设备无法自动旋转，请直接转动手机。', nofs: '此浏览器不支持全屏，因此只隐藏操作按钮。点一下画面即可恢复。' }
  };
  function tx() {
    var l = (root.lang || 'ko').toLowerCase();
    if (/^zh/.test(l)) return TX[/tw|hk|hant/.test(l) ? 'zh-tw' : 'zh-cn'];
    return TX[l.slice(0, 2)] || TX.en;
  }
  var btns = null, tip = null, tipT = 0;
  function fsEl() { return doc.fullscreenElement || doc.webkitFullscreenElement; }
  function canFs() { return !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled); }
  function enterFs() { var f = root.requestFullscreen || root.webkitRequestFullscreen; return f ? Promise.resolve(f.call(root)) : Promise.reject(); }
  function toast(s) {
    if (!tip) { tip = doc.createElement('div'); tip.id = 'usnHudTip'; tip.setAttribute('role', 'status'); doc.body.appendChild(tip); }
    tip.textContent = s; tip.classList.add('on');
    clearTimeout(tipT); tipT = setTimeout(function () { tip.classList.remove('on'); }, 3200);
  }
  var ACT = {
    fullscreen: function () {
      if (fsEl()) return (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      if (canFs()) return enterFs().catch(function () {});
      toast(tx().nofs); clearTimeout(timer); root.classList.add('unh-idle');
    },
    rotate: function () {
      var o = screen.orientation, to = innerWidth > innerHeight ? 'portrait' : 'landscape', mine = !fsEl() && canFs();
      if (!o || !o.lock || !matchMedia('(pointer:coarse)').matches) return toast(tx().turn);
      /* 안드로이드 크롬은 전체화면일 때만 돌려 준다. 실패하면 원래 화면으로 되돌린다 */
      (mine ? enterFs() : Promise.resolve()).then(function () { return o.lock(to); }).catch(function () {
        if (mine && fsEl()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
        toast(tx().turn);
      });
    },
    audio: function () { var b = $(page.audio); if (b) b.click(); },
    cc: function () { root.classList.toggle('unh-nocap'); }
  };
  function pressed(k) {
    if (k === 'fullscreen') return !!fsEl();
    if (k === 'cc') return !root.classList.contains('unh-nocap');
    if (k === 'audio') { var b = $(page.audio); return !!b && (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('data-on') === '1'); }
    return null;
  }
  function syncBar() {
    if (!btns) return;
    var t = tx();
    Object.keys(btns).forEach(function (k) { face(btns[k], t[k], pressed(k)); });
  }
  function buildBar() {
    if (!page || clean || !doc.body) return;
    if (cfg.buttons.indexOf('cc') < 0) root.classList.remove('unh-nocap');
    var first = !btns;
    btns = dock(cfg.buttons.filter(function (k) { return ACT[k]; }), function (k) { ACT[k](); setTimeout(syncBar, 60); });
    if (btns && first) {
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, syncBar); });
      new MutationObserver(syncBar).observe(root, { attributes: true, attributeFilter: ['lang'] });
      var a = $(page.audio);
      if (a) new MutationObserver(syncBar).observe(a, { attributes: true, attributeFilter: ['aria-pressed', 'data-on'] });
    }
    syncBar();
  }

  /* ───── 스페셜 4편: 우측 하단 usannote.com ─────
     조작 막대가 숨은 뒤에도 남는다. 영상 촬영용(?clean=1)에서는 만들지 않는다.
     언어 전환(지구본)은 우측 상단 통합 박스(assets/usannote-wordbook.js)가 맡는다 */
  function buildMark() {
    if (!page || clean || !doc.body || $('#usnWm')) return;
    var w = doc.createElement('div'); w.id = 'usnWm'; w.textContent = 'usannote.com'; doc.body.appendChild(w);
  }

  /* ───── 모양 ───── */
  function css() {
    var s = 'html{--unh-wake:180ms}' + (NATIVE[name] ? 'html.unh-snd ' + NATIVE[name] + '{display:none!important}' : '');
    if (isMap) {
      s += 'html.unh-waking:not(.ux-idle):not(.ux-idle3):not(.ux-idle-hold) body :is(' + MAP_FADE + '){transition-duration:var(--unh-wake)!important;transition-delay:0s!important}';
      Object.keys(MAP_BUTTONS).forEach(function (k) {
        /* #_ 네 번: 지도 쪽 display 규칙(!important)보다 항상 앞서게 하는 자리표시 */
        s += 'html[data-unh-off~="' + k + '"] body :is(' + MAP_BUTTONS[k] + ',#_#_#_#_){display:none!important}';
      });
    } else if (page) {
      var f = ':is(' + page.fade + ')', S = 'html[data-unh-sub="bottom"][data-unh="';
      s += 'html.unh body ' + f + '{transition:opacity var(--unh-wake) ease}' +
        'html.unh.unh-idle body ' + f + '{opacity:0!important;pointer-events:none!important;transition:opacity .5s ease}' + /* visibility 는 건드리지 않는다: 키보드 초점이 살아 있어야 다음 키에 바로 이어진다 */
        'html.unh.unh-idle body ' + f + ' *{pointer-events:none!important}' +
        /* 예전에 페이지마다 따로 돌던 반투명 처리는 쓰지 않는다 */
        'html.unh:not(.unh-idle) :is(.idle,body.idle) :is(header,footer),html.unh.idle:not(.unh-idle) :is(header,footer){opacity:1}' +
        'html.unh-nocap body :is(' + page.cap + '){display:none!important}' +
        '#usnWm{position:fixed;z-index:29;right:max(18px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));font:600 11.5px/14px system-ui,-apple-system,sans-serif;letter-spacing:.01em;color:#f4c95d;opacity:.82;text-shadow:0 0 5px rgba(3,8,18,.9),0 1px 2px rgba(3,8,18,.9);pointer-events:none;-webkit-user-select:none;user-select:none}' +
        '@media(min-width:1000px) and (min-height:561px){#usnWm{right:max(28px,env(safe-area-inset-right));bottom:10px;font-size:13px;line-height:16px}}' +
        '@media print{#usnWm{display:none}}' +
        '#usnHudTip{position:fixed;z-index:60;left:50%;bottom:max(96px,18vh);transform:translateX(-50%);width:max-content;max-width:calc(100vw - 40px);padding:10px 16px;border-radius:10px;background:rgba(9,17,32,.94);color:#f3f1ea;font:500 14px/1.5 system-ui,sans-serif;text-align:center;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .2s}' +
        '#usnHudTip.on{opacity:1}';
      if (name === 'chibi-battle-3d') s += '@media(max-height:560px) and (orientation:landscape){#usnWm{bottom:2px;font-size:10.5px;line-height:12px}}'; /* 재생 막대 아래 장면 이름과 겹치지 않게 */
      /* 설명 카드를 가로 화면에서도 아래에 붙인다. --h 는 페이지가 글 분량에 맞춰 정하는 카드 높이 */
      if (name !== 'chibi-battle-3d') s += '@media(min-width:761px){html[data-unh-sub="bottom"] body #card{top:auto;translate:0 calc(100% - var(--h,100%));bottom:104px}}' +
        '@media(min-width:761px) and (max-height:700px){html[data-unh-sub="bottom"] body #card{bottom:80px;max-height:calc(100dvh - 148px)}}';
    } else if (isMuseum) {
      /* '충돌에서 인류까지'에 따로 있던 3.5초 반투명 처리도 공용 시간에 맞춘다 */
      s += 'html:not(.unh-idle) .idle :is(header,footer),html.idle:not(.unh-idle) :is(header,footer){opacity:1}';
    }
    return s;
  }

  /* ───── 스페셜 [낭독] 버튼: 지금 언어의 1장 MP3 가 실제로 있을 때만 보인다 ───── */
  function hasAudio(url) {
    return fetch(url, { method: 'HEAD', cache: 'no-cache' }).then(function (r) {
      var n = r.headers.get('content-length');
      return r.ok && !/text\/html/.test(r.headers.get('content-type') || '') && (n === null || +n >= 200);
    }).catch(function () { return false; });
  }
  function watchSlot() {
    var b = $('#voice'), seq = 0, last = '';
    if (!b) return;
    function check() {
      var l = (root.lang || 'ko').toLowerCase(), my;
      l = /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 'zh-tw' : 'zh-cn') : l.slice(0, 2);
      if (l === last) return;
      last = l; my = ++seq;
      hasAudio(page.slot + '/audio/' + l + '/ch01.mp3').then(function (ok) {
        if (my !== seq) return;
        if (!ok && b.getAttribute('aria-pressed') === 'true') b.click();
        b.hidden = !ok;
      });
    }
    check();
    new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }

  /* ───── 지도: 소리가 켜져 있으면 ▶ 가 음성 해설을 재생한다 ─────
     단계 연출(siege-core.js · discovery-gate.js · 각 지도의 같은 코드)이 ▶ 를 가로채 해설 MP3 가 시작되지 않던 문제를 여기서 푼다.
     연출은 USAN_VOICE_GATES 에 { on, playing, full } 을 등록한다. full() 은 연출을 멈추고 장면을 완성된 상태로 연다.
     · 음소거(기본): 예전 그대로 ▶ = 단계 연출
     · 소리 켬: 스피커를 켜는 순간, 또는 ▶ 를 누르는 순간 바로 해설. 지난번에 소리를 켜 둔 방문자는 첫 ▶ 에서 바로 나온다
     play() 는 반드시 사용자가 누른 click 안에서 바로 불러야 휴대폰에서 막히지 않는다 */
  function watchVoice() {
    var pressed = false;
    function soundOn() { try { return !!window.USAN_AUDIO_ON(); } catch (e) { return false; } }
    function narrating() {
      var a = $('#docentAudio'), b = $('#docentAllBtn');
      return !!(a && !a.paused && !a.ended) || !!(b && b.getAttribute('data-on') === 'true');
    }
    function gate() {
      var l = window.USAN_VOICE_GATES || [];
      for (var i = 0; i < l.length; i++) { try { if (l[i].on()) return l[i]; } catch (e) {} }
      return null;
    }
    function start(g) {
      var b = $('#docentAllBtn');
      if (!b) return false;
      window.USAN_VOICE_PASS = true;
      try { b.click(); } finally { window.USAN_VOICE_PASS = false; }
      if (!narrating()) return false;
      try { g.full(); } catch (e) {}
      return true;
    }
    /* 언어 창의 음성 열(map-lang-audio.js)에서 소리를 켰을 때. 스피커 버튼과 같게 움직인다 */
    api.startVoice = function () { var g = !narrating() && gate(); if (g) { pressed = true; start(g); } };
    addEventListener('click', function (e) {
      if (!e.isTrusted || !e.target.closest) return;
      var amb = window.USAN_AMBIENCE, s = amb && amb.state();
      if (s && s.want && s.context === 'suspended' && amb.engine._resume) amb.engine._resume();
      if (e.target.closest('.ux-au,#uxFoldAudio')) {
        /* 스피커 버튼의 처리가 끝난 바로 뒤. 이미 해설 중이면 소리만 켜지므로 할 일이 없다 */
        setTimeout(function () { var g = soundOn() && !narrating() && gate(); if (g) { pressed = true; start(g); } }, 0);
        return;
      }
      if (!e.target.closest('#gvPlay,#widePlayBtn,#docentBtn,#docentAllBtn')) return;
      var g = soundOn() && !narrating() ? gate() : null, was = pressed;
      pressed = true;
      if (!g || (was && g.playing())) return;
      if (start(g)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }

  /* ───── 설정 적용 ───── */
  function apply(raw) {
    raw = raw || {};
    cfg.fadeOutMs = num(raw.fadeOutMs, DEFAULTS.fadeOutMs, 3600000);
    cfg.wakeTransitionMs = num(raw.wakeTransitionMs, DEFAULTS.wakeTransitionMs, 5000);
    cfg.subtitlePosition = typeof raw.subtitlePosition === 'string' ? raw.subtitlePosition : DEFAULTS.subtitlePosition;
    cfg.buttons = Array.isArray(raw.buttons) ? raw.buttons.slice() : DEFAULTS.buttons.slice();
    cfg.allowSpeechSynthesis = raw.allowSpeechSynthesis === true;
    root.style.setProperty('--unh-wake', cfg.wakeTransitionMs + 'ms');
    root.setAttribute('data-unh-sub', cfg.subtitlePosition);
    root.setAttribute('data-unh-off', DEFAULTS.buttons.filter(function (k) { return cfg.buttons.indexOf(k) < 0; }).join(' '));
    buildBar(); buildMark();
    if (page) arm();
    try { window.dispatchEvent(new Event('usannote:hud-config')); } catch (e) {}
  }
  function load() {
    return fetch(CONFIG_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { apply(j); api.loaded = true; })
      .catch(function () { apply(DEFAULTS); });
  }

  var api = window.UsannoteHUD = { version: '1.4', config: cfg, loaded: false, fadeMs: fadeMs, isIdle: isIdle, reload: load, dock: dock, face: face, native: NATIVE[name] };
  if (!isMap && !isMuseum && !page) return;
  root.classList.add('unh');
  root.setAttribute('data-unh', name);
  var st = doc.createElement('style'); st.id = 'usnHudCss'; st.textContent = css(); doc.head.appendChild(st);
  watchWake();
  if (page && !clean) watchPage();
  if (page && page.slot) watchSlot();
  if (isMap) watchVoice();
  if (doc.body) load(); else doc.addEventListener('DOMContentLoaded', load);
})();

/* ═════════════ 2부. 3D 명작관(museum/) 전편 ═════════════
   버튼 4개: 전체화면 · 가로/세로 · 소리 · 자막(CC). 우측 상단 통합 박스의 둘째 줄에 들어간다(1부 dock)
   소리: 편에 원래 소리 버튼이 있으면(해전·지구 타임머신) 그것을 켜고 끄고, 녹음 해설이 있으면 함께 튼다

   음성:  assets/audio/museum/<slug>/<lang>.mp3 를 완성 MP3 로 덮어쓰면 코드 수정 없이 바로 켜진다.
          지금은 0바이트 자리표시 파일이라 404 없이 '음성 준비 중'만 알린다.
          slug = HTML 파일 이름(확장자 제외), lang = ko · en · ja · zh-TW · zh-CN
          다른 주소를 쓰려면 MuseumHud.audioTracks = { ko: '주소', en: '주소' }
          녹음 파일만 재생한다. 브라우저 음성 합성은 쓰지 않는다.
   자막:  각 편 화면에 이미 있는 5개국어 해설을 읽어 1~2줄로 나눠 보여 준다(자막 원고를 따로 두지 않음).
          켜져 있는 동안 화면 요소 전체를 자막 띠 높이만큼 올려 겹침을 막고, 3D 캔버스는 띠 뒤까지 그대로 그린다.
   ?clean=1(영상 촬영용 화면)에서는 아무것도 넣지 않는다. */
(function () {
  'use strict';
  if (window.MuseumHud) return;
  var D = document, H = D.documentElement;
  if (!/\/museum\//.test(location.pathname) || new URLSearchParams(location.search).get('clean') === '1') return;

  var ME = D.currentScript && D.currentScript.src || new URL('../assets/usannote-hud.js', location.href).href;
  var SLUG = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var HUD = window.UsannoteHUD, KEY = 'usan_museum_cc';

  /* ── 문구 ── */
  var T = {
    fsOn:  ['전체화면', 'Full screen', '全画面', '全螢幕', '全屏'],
    fsOff: ['전체화면 끝내기', 'Exit full screen', '全画面を終了', '結束全螢幕', '退出全屏'],
    toL:   ['가로로 보기', 'Landscape view', '横向きで見る', '橫向觀看', '横屏观看'],
    toP:   ['세로로 보기', 'Portrait view', '縦向きで見る', '直向觀看', '竖屏观看'],
    vOn:   ['소리 켜기', 'Turn on sound', '音をオン', '開啟聲音', '打开声音'],
    vOff:  ['소리 끄기', 'Turn off sound', '音をオフ', '關閉聲音', '关闭声音'],
    cOn:   ['자막 켜기', 'Turn on subtitles', '字幕をオン', '開啟字幕', '打开字幕'],
    cOff:  ['자막 끄기', 'Turn off subtitles', '字幕をオフ', '關閉字幕', '关闭字幕'],
    sayL:  ['기기를 가로로 돌려 주세요', 'Please turn your device sideways', '端末を横向きにしてください', '請將裝置轉為橫向', '请把设备横过来'],
    sayP:  ['기기를 세로로 돌려 주세요', 'Please turn your device upright', '端末を縦向きにしてください', '請將裝置轉為直向', '请把设备竖过来'],
    sayV:  ['음성 준비 중', 'Narration coming soon', '音声は準備中です', '語音準備中', '语音准备中'],
    sayIm: ['화면에 꽉 차게 맞췄습니다', 'Fitted to the full screen', '画面いっぱいに合わせました', '已填滿整個畫面', '已铺满整个画面']
  };

  /* ── 편별 설정 ──
     cap  : 자막으로 읽을 요소. 앞 항목이 비어 있으면 다음 항목
     hide : 자막을 켠 동안 숨길 원래 해설(자막과 같은 문장이 두 번 보이지 않게)
     trim : 높이 제한이 화면 높이 기준이라 자막 띠만큼 줄여야 하는 요소
     fix  : 원래 화면에 있던 겹침 바로잡기(주로 휴대폰 가로 화면의 usannote.com 표시 위치) */
  var PAGES = {
    '100-inventions-3d': {
      cap: [{ when: '.open #mu-dock,.open #card', of: ['#card h2', '#card .desc', '#card .reach'] }, { of: ['#head p', '#hint'] }],
      hide: '#hint',
      fix: '@media(max-width:899px) and (min-aspect-ratio:115/100){#uw{top:auto;right:auto;left:8px;bottom:58px}}@media(max-width:430px){body[data-l=en] #head h1{font-size:18.5px}}'
    },
    'cosmic-zoom': {
      cap: [{ of: ['.cardx .desc'] }, { of: ['.cardx h1', '.cardx .size'] }],
      hide: '.cardx .desc',
      fix: '@media(max-height:520px) and (min-aspect-ratio:115/100){#uw{top:auto;right:12px;bottom:1px;padding:2px 6px}}'
    },
    'earth-time-machine-3d': {
      cap: [{ of: ['#cap'] }, { of: ['#cv1', '#cv2'] }, { of: ['#ch'] }],
      hide: '#cap',
      fix: '@media(max-height:480px) and (min-aspect-ratio:1/1){#uw{top:36px;left:12px;padding:4px 8px}}'
    },
    'impact-to-humans-3d': {
      cap: [{ of: ['#cap'] }, { of: ['#t1', '#t2'] }, { of: ['#ch'] }],
      hide: '#cap'
    },
    'naval-battles-12-3d': {
      cap: [{ each: '#rows section', lead: '#pt' }, { of: ['#pt'] }],
      trim: '#card,#rail',
      fix: '#bar button{min-height:0}@media(max-width:1100px) and (orientation:portrait){#fold{height:36px;min-height:36px}}@media(max-width:430px){body[data-l=ja] #brand b{font-size:13.5px}}'
    },
    'silkroad-trade-3d': {
      cap: [{ when: '#card', of: ['#card h2', '#card p:not(.kd):not(.er):not(.gs)'] }, { of: ['#st', '#cap'] }],
      trim: '#story'
    },
    'world-architecture-3d': {
      cap: [{ of: ['#desc', '#note'] }, { of: ['#name', '#place'] }],
      trim: '#info,#ctl,#sheet',
      fix: '@media(max-width:999px) and (orientation:landscape) and (max-height:520px){#uw{top:auto;right:auto;left:8px;bottom:68px}}'
    }
  };
  /* 새 편은 페이지가 스스로 자막 정보를 준다: window.USANNOTE_HUD_PAGE = { cap, hide, trim, fix } (ui·at 은 이제 쓰지 않는다) */
  var P = PAGES[SLUG] || window.USANNOTE_HUD_PAGE || { cap: [] };

  /* ── 상태 ── */
  var li = 0, cc = false, voice = false, immersive = false, idleT = 0, toastT = 0;
  var W = innerWidth, V = innerHeight, strip = 0;
  function t(k) { return T[k][li]; }
  function readLang() {
    var m = { 'zh-hant': 'zh-tw', 'zh-hans': 'zh-cn', zh: 'zh-cn' };
    var l = String(H.lang || new URLSearchParams(location.search).get('lang') || 'ko').toLowerCase();
    l = m[l] || l;
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].toLowerCase() === l) return i;
    return Math.max(0, ['ko', 'en', 'ja'].indexOf(l.slice(0, 2)));
  }

  /* ── 화면 요소: 섀도 DOM 이라 각 편의 CSS 와 서로 영향을 주지 않는다 ── */
  var host = D.createElement('div');
  host.id = 'museum-hud';
  host.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:60';
  var R = host.attachShadow({ mode: 'open' });
  R.innerHTML = '<style>' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    '#r{font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#fbf4e2;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}' +
    '#r:lang(ja){font-family:system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI","Noto Sans JP","Noto Sans CJK JP",sans-serif}' +
    '#r:lang(zh-TW){font-family:system-ui,-apple-system,"PingFang TC","Microsoft JhengHei","Noto Sans TC","Noto Sans CJK TC",sans-serif}' +
    '#r:lang(zh-CN){font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif}' +
    '#o{position:fixed;left:0;top:0;border:1px solid rgba(244,201,93,.62);background:rgba(8,20,44,.74)}' +
    '#o{max-width:calc(100vw - 20px);border-radius:9px;font-weight:500;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s .18s}' +
    '#o{padding:9px 14px;font-size:14.5px;line-height:1.4;background:rgba(8,20,44,.92)}' +
    '#o.on{opacity:1;visibility:visible;transition:opacity .18s ease,visibility 0s}' +
    '#s{position:fixed;left:0;right:0;bottom:0;display:none;align-items:center;justify-content:center;text-align:center;border-top:1px solid rgba(244,201,93,.55);background:rgba(8,20,44,.82);color:#fbf4e2;pointer-events:none;padding:0 max(14px,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(14px,env(safe-area-inset-left))}' +
    '#s.on{display:flex}' +
    '#s span{display:block;max-width:46em;font-weight:500;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;transition:opacity .16s ease}' +
    '#r:lang(ja) #s span,#r:lang(zh) #s span{word-break:normal;line-break:strict}' +
    '#s span.x{opacity:0}' +
    '@media print{#r{display:none}}' +
    '@media(prefers-reduced-motion:reduce){#o,#s span{transition-duration:.01s}}' +
    '</style><div id="r"><div id="s"><span></span></div>' +
    '<div id="o" role="status" aria-live="polite"></div></div>';
  var $ = function (q) { return R.querySelector(q); };
  var root = $('#r'), out = $('#o'), sub = $('#s'), line = $('#s span');
  var btn = {}, own = null;

  /* 자막을 켠 동안: body 를 띠 높이만큼 줄이고 기준 틀로 만들어 position:fixed 요소를 모두 띠 위로 올린다.
     캔버스는 화면 전체 높이를 유지하므로 3D 는 띠 뒤로 이어지고 다시 그릴 필요가 없다. */
  var css = D.createElement('style');
  css.textContent =
    'html.mhud-im,html.mhud-im>body{position:fixed!important;left:0;top:0;width:100vw!important;height:100vh!important;height:100dvh!important;margin:0!important;overflow:hidden!important;overscroll-behavior:none}' +
    'html.mhud-cc{overflow:hidden!important}' +
    'html.mhud-cc>body{height:calc(100vh - var(--mhud-strip))!important;height:calc(100dvh - var(--mhud-strip))!important;overflow:visible!important;transform:translateZ(0)}' +
    'html.mhud-cc #c,html.mhud-cc #gl{height:100vh!important;height:100dvh!important}' +
    (P.hide ? 'html.mhud-cc ' + P.hide + '{display:none!important}' : '') + (P.fix || '');

  /* ── 크기 보정 ── */
  function kick() {
    /* 각 편의 resize 처리기가 캔버스 크기, 카메라 비율, DPR(최대 1.5)을 다시 맞춘다 */
    window.dispatchEvent(new Event('resize'));
  }
  function settle() { [60, 260, 600, 1100].forEach(function (ms) { setTimeout(kick, ms); }); }

  function measureStrip() {
    var low = V <= 480 && W > V, big = W >= 1000 && V >= 700;
    var fs = low ? 14.5 : big ? 19 : 15.5, rows = low ? 1 : 2, lh = 1.48;
    sub.style.fontSize = fs + 'px'; sub.style.lineHeight = lh; line.style.maxWidth = low ? 'none' : '';
    var h = Math.ceil(fs * lh * rows + (low ? 13 : big ? 22 : 18));
    line.dataset.max = Math.ceil(fs * lh * rows) + 2;
    sub.style.height = 'calc(' + h + 'px + env(safe-area-inset-bottom))';
    return h;
  }
  function layout() {
    W = innerWidth; V = innerHeight;
    measureStrip();
    strip = cc ? sub.getBoundingClientRect().height : 0;
    H.style.setProperty('--mhud-strip', strip + 'px');
    if (P.trim) [].forEach.call(D.querySelectorAll(P.trim), function (e) {
      e.style.maxHeight = '';
      if (!cc) return;
      var m = getComputedStyle(e).maxHeight;
      if (/px$/.test(m)) e.style.maxHeight = Math.max(80, parseFloat(m) - strip) + 'px';
    });
  }

  /* ── 보이는 요소인지 ── */
  function seen(e) {
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    var c = getComputedStyle(e);
    if (c.visibility === 'hidden' || c.display === 'none') return null;
    var r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= V) return null;
    return r;
  }
  /* ── 토스트: 통합 박스 바로 아래 오른쪽 ── */
  function toast(msg) {
    out.textContent = msg;
    var b = D.querySelector('#uwb .uwb-box'), r = b && b.getBoundingClientRect(), w = out.offsetWidth;
    out.style.transform = 'translate(' + Math.round(Math.max(10, (r ? r.right : W - 10) - w)) + 'px,' + Math.round((r ? r.bottom : 10) + 8) + 'px)';
    out.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { out.classList.remove('on'); }, 2200);
  }

  /* ── 5초 뒤 사라지고 누르면 0.18초 만에 돌아오기 ── */
  function sleep() { H.classList.add('unh-idle'); }
  function wake() {
    if (!host.isConnected) return;
    var ms = HUD.fadeMs();
    clearTimeout(idleT); if (isFinite(ms)) idleT = setTimeout(sleep, ms);
    H.classList.remove('unh-idle');
  }

  /* ── 전체화면 ── */
  function fsEl() { return D.fullscreenElement || D.webkitFullscreenElement || null; }
  function canFs() { return !!((H.requestFullscreen && D.fullscreenEnabled !== false) || (H.webkitRequestFullscreen && D.webkitFullscreenEnabled !== false)); }
  function goFs() {
    try {
      var p = H.requestFullscreen ? H.requestFullscreen({ navigationUI: 'hide' }) : H.webkitRequestFullscreen();
      return Promise.resolve(p);
    } catch (e) { return Promise.reject(e); }
  }
  function outFs() {
    try { return Promise.resolve((D.exitFullscreen || D.webkitExitFullscreen).call(D)).catch(function () {}); } catch (e) { return Promise.resolve(); }
  }
  function setImmersive(on) {
    immersive = on; H.classList.toggle('mhud-im', on);
    if (on) { try { scrollTo(0, 0); } catch (e) {} toast(t('sayIm')); }
    paint(); settle();
  }
  function toggleFs() {
    if (fsEl()) return outFs();
    if (immersive) return setImmersive(false);
    if (!canFs()) return setImmersive(true);
    goFs().catch(function () { setImmersive(true); });
  }

  /* ── 가로/세로 ── */
  function landscape() { return innerWidth > innerHeight; }
  function rotate() {
    var want = landscape() ? 'portrait' : 'landscape', so = screen.orientation;
    var ask = function () { toast(t(want === 'landscape' ? 'sayL' : 'sayP')); };
    var handheld = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0;
    if (!so || !so.lock || !handheld) return ask();
    var lock = function () { try { return Promise.resolve(so.lock(want)); } catch (e) { return Promise.reject(e); } };
    /* 안드로이드 크롬은 전체화면일 때만 회전을 허용한다. 회전에 실패하면 원래 화면으로 되돌린다 */
    var mine = !fsEl() && canFs();
    (mine ? goFs().then(lock) : lock()).then(settle, function () { if (mine && fsEl()) outFs(); ask(); settle(); });
  }

  /* ── 음성: 녹음 MP3 만 ── */
  var tracks = {}, au = null, auKey = '';
  function sources(i) {
    var l = LANGS[i], o = tracks || {}, mine = o[l] || o[l.toLowerCase()];
    if (mine) return [new URL(mine, location.href).href];
    return [new URL('audio/museum/' + SLUG + '/' + l + '.mp3', ME).href];
  }
  function playVoice() {
    var list = sources(li), key = li + '|' + list[0], n = 0;
    if (!au) {
      au = new Audio(); au.preload = 'none';
      au.addEventListener('ended', function () { voice = false; auKey = ''; paint(); });
    }
    voice = true; paint();
    if (auKey === key) { au.play().catch(function () { stopVoice(); }); return; }
    auKey = key;
    (function next() {
      if (n >= list.length) { stopVoice(); auKey = ''; if (!own) toast(t('sayV')); return; }
      au.src = list[n++];
      au.play().catch(function (e) {
        if (auKey !== key || !voice || (e && e.name === 'AbortError')) return;
        next();
      });
    })();
  }
  function stopVoice() { voice = false; if (au) au.pause(); paint(); }
  /* 화면을 벗어나면(usannote-audio-guard.js) 버튼도 꺼짐으로 되돌린다. 다시 누르면 멈춘 자리부터 */
  D.addEventListener('usannote:hold', function () { if (voice) stopVoice(); });
  function ownOn() { return !!own && (own.getAttribute('aria-pressed') === 'true' || own.getAttribute('data-on') === '1'); }
  function toggleSound() {
    var on = voice || ownOn();
    if (own && ownOn() === on) own.click();
    if (on) stopVoice(); else playVoice();
  }

  /* ── 자막 ── */
  var srcText = '', parts = [], pi = 0, partAt = 0, partFor = 0;
  function txt(e) { return e.textContent.replace(/\s+/g, ' ').replace(/\bA\.?I\b/g, 'artificial intelligence').trim(); }
  function join(a) {
    var end = /[.!?。！？…:：]$/, cjk = li > 1;
    return a.filter(Boolean).map(function (s, i) { return i < a.length - 1 && !end.test(s) ? s + (cjk ? '。' : '.') : s; }).join(cjk ? '' : ' ');
  }
  function block(e) { var k = e.children; return k.length && [].every.call(k, function (c) { return c.tagName === 'P'; }) ? [].map.call(k, txt) : [txt(e)]; }
  function caption() {
    for (var i = 0; i < P.cap.length; i++) {
      var c = P.cap[i], a = [], w;
      /* 단어장(uwb-on)이 켜지면 원래 카드는 요약 칩으로 바뀌어 보이지 않지만 글은 그대로 갱신된다 */
      if (c.when && !((w = D.querySelector(c.when)) && (seen(w) || (H.classList.contains('uwb-on') && !w.hidden)))) continue;
      if (c.each) {
        [].forEach.call(D.querySelectorAll(c.each), function (s) {
          var tag = s.querySelector('em'), p = s.querySelector('p');
          if (p) a.push((tag ? '[' + txt(tag) + '] ' : '') + txt(p));
        });
        w = a.length && c.lead && D.querySelector(c.lead);
        if (w) a.unshift(txt(w));
      } else [].forEach.call(D.querySelectorAll(c.of.join(',')), function (e) { a = a.concat(block(e)); });
      a = a.filter(Boolean);
      if (a.length) return join(a);
    }
    return '';
  }
  function fits(s) { line.textContent = s; return line.offsetHeight <= +line.dataset.max; }
  function split(s) {
    /* 문장 단위로 묶되 정해진 줄 수를 넘으면 쉼표, 띄어쓰기 순서로 나눈다 */
    var sen = [], out = [], cur = '', glue = li > 1 ? '' : ' ', m, re = /[^.!?。！？]+(?:[.!?](?!\s|$)[^.!?。！？]*)*(?:[.!?。！？]+["'”’」』）)]*\s*|$)/g, keep = line.textContent;
    while ((m = re.exec(s)) && m[0]) sen.push(m[0].trim());
    /* "c. 480" 같은 짧은 약어 뒤에서는 끊지 않는다 */
    for (var i = 0; i < sen.length - 1;) if (/(^|\s)[A-Za-z]{1,2}\.$/.test(sen[i])) sen.splice(i, 2, sen[i] + ' ' + sen[i + 1]); else i++;
    sen.forEach(function (x) {
      if (cur && fits(cur + glue + x)) { cur += glue + x; return; }
      if (cur) out.push(cur);
      cur = '';
      while (!fits(x)) {
        var lo = 1, hi = x.length, k;
        while (lo < hi) { k = (lo + hi + 1) >> 1; if (fits(x.slice(0, k))) lo = k; else hi = k - 1; }
        var head = x.slice(0, lo), c = Math.max(head.lastIndexOf(', '), head.lastIndexOf('、'), head.lastIndexOf('，')), sp = head.lastIndexOf(' ');
        k = c > lo * .45 ? c + 1 : sp > lo * .4 ? sp : lo;
        out.push(x.slice(0, k).trim()); x = x.slice(k).trim();
        if (!x) break;
      }
      cur = x;
    });
    if (cur) out.push(cur);
    line.textContent = keep;
    return out;
  }
  var RATE = [125, 62, 145, 185, 185];
  function show(i) {
    pi = i; partAt = Date.now();
    var s = parts[i] || '';
    partFor = Math.max(2400, 900 + s.length * RATE[li]);
    line.classList.add('x');
    setTimeout(function () { line.textContent = parts[pi] || ''; line.classList.remove('x'); }, 120);
  }
  function tickCap(force) {
    if (!cc) return;
    var s = caption();
    if (force || s !== srcText) { srcText = s; parts = s ? split(s) : []; show(0); }
    else if (parts.length > 1 && Date.now() - partAt > partFor) show((pi + 1) % parts.length);
  }
  function setCc(on, quiet) {
    cc = on;
    if (!quiet) try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    sub.classList.toggle('on', on); H.classList.toggle('mhud-cc', on);
    if (!on) { line.textContent = ''; srcText = ''; parts = []; }
    paint(); layout(); kick(); tickCap(true);
  }

  /* ── 버튼 그림과 이름 ── */
  function paint() {
    var f = !!fsEl() || immersive, v = voice || ownOn();
    root.lang = LANGS[li];
    HUD.face(btn.fullscreen, t(f ? 'fsOff' : 'fsOn'), f);
    HUD.face(btn.rotate, t(landscape() ? 'toP' : 'toL'), null);
    HUD.face(btn.audio, t(v ? 'vOff' : 'vOn'), v);
    HUD.face(btn.cc, t(cc ? 'cOff' : 'cOn'), cc);
  }
  function relang() {
    var n = readLang();
    if (n === li) return;
    li = n; paint(); layout(); tickCap(true);
    if (voice) playVoice();
  }

  /* ── 연결 ── */
  var act = { fullscreen: toggleFs, rotate: rotate, audio: toggleSound, cc: function () { setCc(!cc); } };
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'].forEach(function (k) { window.addEventListener(k, wake, { capture: true, passive: true }); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (k) { D.addEventListener(k, function () { paint(); settle(); wake(); }); });
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', settle);
  window.addEventListener('orientationchange', settle);
  window.addEventListener('resize', function () {
    var moved = innerWidth !== W || innerHeight !== V;
    if (!moved) return;
    layout(); paint(); if (cc) tickCap(true);
  });

  window.MuseumHud = {
    version: '1.1', slug: SLUG,
    get audioTracks() { return tracks; },
    set audioTracks(v) { tracks = v || {}; auKey = ''; if (voice) playVoice(); }
  };

  /* 공용 설정: 보여 줄 버튼과 순서, 숨김 시간 */
  function configure() {
    btn = HUD.dock(HUD.config.buttons.filter(function (k) { return act[k]; }), function (k) { act[k](); }) || {};
    if (cc && !btn.cc) setCc(false, true);
    paint(); wake();
  }

  function start() {
    li = readLang();
    D.head.appendChild(css); H.appendChild(host);
    if (window.audioTracks) tracks = window.audioTracks;
    own = HUD.native && D.querySelector(HUD.native);
    if (own) new MutationObserver(paint).observe(own, { attributes: true, attributeFilter: ['aria-pressed', 'data-on'] });
    paint(); layout();
    var was = null; try { was = localStorage.getItem(KEY); } catch (e) {}
    if (was === '1') setCc(true, true);
    configure();
    window.addEventListener('usannote:hud-config', configure);
    new MutationObserver(relang).observe(H, { attributes: true, attributeFilter: ['lang'] });
    setInterval(function () { if (D.hidden) return; tickCap(false); }, 250);
  }
  if (D.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
