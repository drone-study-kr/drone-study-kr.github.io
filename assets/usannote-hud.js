/* 우산노트 공용 HUD v1.4 (2026-12-31)
   지도 9편 · museum/ 7편 · specials/ 4편이 함께 쓰는 단일 스크립트. 설정은 assets/hud-config.json 한 곳에서만 바꾼다.

   fadeOutMs             조작이 없을 때 조작 막대를 숨기기까지의 시간(ms). 0 = 숨기지 않음
   wakeTransitionMs      화면을 한 번 탭했을 때 조작 막대가 돌아오는 시간(ms)
   fadeTransitionMs      숨을 때 걸리는 시간(ms). 900~1200 을 권한다
   fadeEasing            숨을 때의 속도 곡선
   subtitlePosition      "bottom" = 자막·설명을 가로·세로 모두 아래쪽에 고정 (다른 값이면 스페셜 설명 카드만 원래 자리로)
   buttons               보여 줄 공용 버튼. 이름을 빼면 전편에서 그 버튼이 사라진다
   allowSpeechSynthesis  false = 브라우저 기계음(speechSynthesis) 차단

   설정 파일을 읽지 못하면 아래 DEFAULTS 로 움직인다.
   1부 공통(설정·기계음 차단·지도 연결·스페셜 4편 버튼)  2부 박물관 7편 버튼과 자막 띠(옛 assets/museum-hud.js 를 합침)
   지도는 이미 있는 버튼·자막·자동 숨김을 그대로 쓰고 시간과 표시 여부만 여기서 받는다.
   명작관·스페셜의 버튼은 오른쪽 위 4×2 박스 둘째 줄(assets/usannote-wordbook.js)이 그린다. 여기서는 상태와 동작만 내준다: UsannoteHUD.tools
   지도 ⚙ 설정에서 방문자가 직접 고른 자동 숨김 시간이 있으면 그 기기에서는 그 값이 먼저다. */
(function () {
  'use strict';
  if (window.UsannoteHUD) return;

  var doc = document, root = doc.documentElement;
  var DEFAULTS = {
    fadeOutMs: 5000, wakeTransitionMs: 180, fadeTransitionMs: 1050, fadeEasing: 'cubic-bezier(0.22,1,0.36,1)', subtitlePosition: 'bottom',
    buttons: ['fullscreen', 'rotate', 'audio', 'cc'], allowSpeechSynthesis: false
  };
  var cfg = assign({}, DEFAULTS);
  var CONFIG_URL = new URL('hud-config.json', (doc.currentScript && doc.currentScript.src) || new URL('/assets/usannote-hud.js', location.href)).href;

  /* 스페셜 4편과 번외 01. land: 1 = 화면 방향을 잠글 수 없는 기기(아이폰 등)에서도 지도 9편처럼 화면을 90도 돌려 가로로 보여 준다(html.ux-land). 그 편의 배치가 html.ux-land 를 따라야 켤 수 있다
     fade: 숨길 조작 요소 · cap: 설명(자막) · audio: 페이지가 이미 가진 현장음 버튼
     slot: 낭독 MP3 폴더. specials/<slot>/audio/<ko|en|ja|zh-tw|zh-cn>/ch01.mp3 … 가 실제 파일이면 [낭독] 버튼이 저절로 나타난다.
     지금은 0바이트 자리표시 파일이라 숨어 있다(404 도 나지 않는다). 같은 이름의 완성 MP3 로 덮어쓰면 끝이고 코드는 고치지 않는다 */
  var PAGES = {
    '20000-leagues-3d':      { fade: 'header,footer', cap: '#card', audio: '#sound', slot: 'nautilus' },
    'chibi-battle-3d':       { fade: 'header,footer,#reset', cap: '#card', audio: '#snd', slot: 'chibi' },
    'divine-comedy-3d':      { fade: 'header,footer', cap: '#card', audio: '#sound', slot: 'comedy' },
    'journey-to-the-west-3d':{ fade: 'header,footer', cap: '#card', audio: '#sound', slot: 'journey' },
    'stardust-3d':           { fade: 'header,footer', cap: '#cap', audio: '#snd', land: 1 }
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
  /* 로딩 화면(usannote-loader.js)이 덮고 있는 동안은 세지 않고, 걷힌 순간부터 5초를 센다 */
  function loading() { return root.classList.contains('usl'); }
  function afterLoad(fn) {
    if (!loading()) return;
    var o = new MutationObserver(function () { if (!loading()) { o.disconnect(); fn(); } });
    o.observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  function busy() {
    for (var k in down) return true;
    if ($('dialog[open]') || loading()) return true;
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
    fullscreen: '<svg viewBox="0 0 24 24" class="u-off"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><svg viewBox="0 0 24 24" class="u-on"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
    rotate: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 7a6 6 0 0 1 10-2.5M17.5 1.5v3.4h-3.4"/></svg>',
    audio: '<svg viewBox="0 0 24 24" class="u-on"><path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg><svg viewBox="0 0 24 24" class="u-off"><path d="M4 9.5v5h3.5L12 18.5V5.5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></svg>',
    cc: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 11h4M13.5 11H17M7 15h7M16.5 15h.5"/></svg>'
  };
  var TX = {
    ko: { bar: '화면 조작', fullscreen: '전체화면', rotate: '화면 회전', audio: '소리', cc: '설명 자막', turn: '이 기기에서는 자동 회전이 되지 않습니다. 휴대폰을 직접 돌려 주세요.', nofs: '이 브라우저는 전체화면을 지원하지 않아 조작 단추만 숨깁니다. 화면을 누르면 돌아옵니다.' },
    en: { bar: 'View controls', fullscreen: 'Full screen', rotate: 'Rotate screen', audio: 'Sound', cc: 'Captions', turn: 'This device cannot rotate the screen for you. Please turn your phone.', nofs: 'This browser has no full screen, so the controls are hidden instead. Tap to bring them back.' },
    ja: { bar: '画面の操作', fullscreen: '全画面', rotate: '画面の回転', audio: '音', cc: '字幕', turn: 'この端末では自動で回転できません。本体を回してください。', nofs: 'このブラウザーは全画面に対応していないため、操作ボタンだけを隠します。画面を押すと戻ります。' },
    'zh-tw': { bar: '畫面操作', fullscreen: '全螢幕', rotate: '旋轉畫面', audio: '聲音', cc: '字幕', turn: '此裝置無法自動旋轉，請直接轉動手機。', nofs: '此瀏覽器不支援全螢幕，因此只隱藏操作按鈕。點一下畫面即可恢復。' },
    'zh-cn': { bar: '画面操作', fullscreen: '全屏', rotate: '旋转画面', audio: '声音', cc: '字幕', turn: '此设备无法自动旋转，请直接转动手机。', nofs: '此浏览器不支持全屏，因此只隐藏操作按钮。点一下画面即可恢复。' }
  };
  function tx() {
    var l = (root.lang || 'ko').toLowerCase();
    if (/^zh/.test(l)) return TX[/tw|hk|hant/.test(l) ? 'zh-tw' : 'zh-cn'];
    return TX[l.slice(0, 2)] || TX.en;
  }
  var bar = null, tip = null, tipT = 0;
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
      if (page.land && (laid() || innerHeight > innerWidth)) return turnLand();
      var o = screen.orientation, to = innerWidth > innerHeight ? 'portrait' : 'landscape', mine = !fsEl() && canFs();
      if (!o || !o.lock || !matchMedia('(pointer:coarse)').matches) return toast(tx().turn);
      /* 안드로이드 크롬은 전체화면일 때만 돌려 준다. 실패하면 원래 화면으로 되돌린다 */
      (mine ? enterFs() : Promise.resolve()).then(function () { return o.lock(to); }).catch(function () {
        if (mine && fsEl()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
        toast(tx().turn);
      });
    },
    audio: function () { var b = sndBtn(); if (b) b.click(); },
    cc: function () { root.classList.toggle('unh-nocap'); }
  };
  /* 세로 → 가로: 전체화면 + 방향 잠금을 먼저 쓰고, 그래도 세로면 화면 전체를 90도 돌린다. 다시 누르면 처음 화면으로 돌아간다 */
  var landFs = false;
  function laid() { return root.classList.contains('ux-land'); }
  function setLand(on) {
    if (on === laid()) return;
    root.classList.toggle('ux-land', on);
    window.dispatchEvent(new Event('resize'));
    if (!on && landFs) { landFs = false; if (fsEl()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); }
  }
  function turnLand() {
    if (laid()) return setLand(false);
    var o = screen.orientation, mine = !fsEl() && canFs();
    (mine ? enterFs() : Promise.resolve()).then(function () { landFs = mine; }, function () {})
      .then(function () { return o && o.lock ? o.lock('landscape') : 0; }).catch(function () {})
      .then(function () { setTimeout(function () { if (innerHeight > innerWidth) setLand(true); else landFs = false; }, 260); });
  }
  if (page && page.land) {
    /* 기기를 실제로 눕히거나 전체화면에서 나오면 돌려 둔 것을 푼다 */
    addEventListener('resize', function () { if (laid() && innerWidth > innerHeight) { landFs = false; setLand(false); } });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, function () { if (!fsEl() && landFs) { landFs = false; setLand(false); } }); });
  }
  function usable(k) {
    if (k === 'audio') return !!page.audio; /* 소리가 없는 편에는 소리 버튼을 만들지 않는다 */
    if (k === 'cc') return !!page.cap;
    if (k === 'fullscreen') return canFs();
    if (k === 'rotate') return matchMedia('(pointer:coarse)').matches; /* 컴퓨터 모니터는 돌릴 수 없다 */
    return false;
  }
  function pressed(k) {
    if (k === 'fullscreen') return !!fsEl();
    if (k === 'cc') return !root.classList.contains('unh-nocap');
    if (k === 'audio') return lit(sndBtn());
    return null;
  }
  /* 1줄 캡슐(usannote-wordbook.js)이 있으면 버튼을 따로 그리지 않고 목록·상태·동작만 내준다 */
  function merged() { return root.classList.contains('uwb'); }
  function tell() { try { window.dispatchEvent(new Event('usannote:hud-tools')); } catch (e) {} }
  function voiceOn() { var v = $('#voice'); return v && !v.hidden ? v : null; }
  function sndBtn() { return voiceOn() || $(page.audio); }
  function lit(b) { return !!b && (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('data-on') === '1'); }
  function tools() {
    var t = tx();
    return {
      list: cfg.buttons.filter(function (k) { return ACT[k]; }).map(function (k) { return { k: k, label: t[k], on: pressed(k), amb: k === 'audio' && !voiceOn() }; }),
      act: function (k) { if (ACT[k]) { ACT[k](); setTimeout(tell, 60); } }
    };
  }
  function syncBar() {
    if (merged()) return tell();
    if (!bar) return;
    var t = tx();
    bar.setAttribute('aria-label', t.bar);
    [].forEach.call(bar.children, function (b) {
      var k = b.getAttribute('data-k'), p = pressed(k);
      if (b.title !== t[k]) { b.title = t[k]; b.setAttribute('aria-label', t[k]); }
      if (p !== null) b.setAttribute('aria-pressed', String(p));
    });
  }
  function buildBar() {
    if (!page || clean || !doc.body) return;
    var list = cfg.buttons.filter(function (k) { return ACT[k] && usable(k); });
    if (cfg.buttons.indexOf('cc') < 0) root.classList.remove('unh-nocap');
    if (merged()) {
      if (!api.tools) {
        api.tools = tools;
        ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, tell); });
        [page.audio, '#voice'].forEach(function (s) { var a = s && $(s); if (a) new MutationObserver(tell).observe(a, { attributes: true, attributeFilter: ['aria-pressed', 'data-on', 'hidden'] }); });
      }
      return tell();
    }
    if (!bar) {
      bar = doc.createElement('div'); bar.id = 'usnHud'; bar.setAttribute('role', 'group');
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        ACT[b.getAttribute('data-k')](); setTimeout(syncBar, 60);
      });
      /* 버튼 조작이 뒤쪽 3D 장면의 드래그·단축키로 새지 않게 한다 */
      ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'wheel', 'keydown', 'keyup', 'click'].forEach(function (t) {
        bar.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
      });
      doc.body.appendChild(bar);
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, syncBar); });
      new MutationObserver(syncBar).observe(root, { attributes: true, attributeFilter: ['lang'] });
      var a = page.audio && $(page.audio);
      if (a) new MutationObserver(syncBar).observe(a, { attributes: true, attributeFilter: ['aria-pressed', 'data-on'] });
    }
    bar.innerHTML = list.map(function (k) { return '<button type="button" data-k="' + k + '">' + ICON[k] + '</button>'; }).join('');
    bar.hidden = !list.length;
    syncBar();
  }

  /* ───── 스페셜 4편: 우측 하단 usannote.com ─────
     조작 막대가 숨은 뒤에도 남는다. 영상 촬영용(?clean=1)에서는 만들지 않는다.
     언어 전환(지구본)은 우측 상단 2×2 단추(assets/usannote-wordbook.js)가 맡는다 */
  function buildMark() {
    if (!page || clean || !doc.body || $('#usnWm')) return;
    var w = doc.createElement('div'); w.id = 'usnWm'; w.textContent = 'usannote.com'; doc.body.appendChild(w);
  }

  /* ───── 모양 ───── */
  function css() {
    var s = 'html{--unh-wake:180ms;--unh-fade:1050ms;--unh-ease:cubic-bezier(0.22,1,0.36,1)}';
    if (isMap) {
      s += 'html.unh-waking:not(.ux-idle):not(.ux-idle3):not(.ux-idle-hold) body :is(' + MAP_FADE + '){transition-duration:var(--unh-wake)!important;transition-delay:0s!important}';
      /* 숨을 때: 지도 위 막대·설명·자막 덮개가 모두 같은 시간과 곡선으로 옅어진다 */
      s += 'html:is(.ux-idle,.ux-idle3,.ux-idle-hold) body :is(' + MAP_FADE + '){transition:opacity var(--unh-fade) var(--unh-ease)!important;transition-delay:0s!important}';
      Object.keys(MAP_BUTTONS).forEach(function (k) {
        /* #_ 네 번: 지도 쪽 display 규칙(!important)보다 항상 앞서게 하는 자리표시 */
        s += 'html[data-unh-off~="' + k + '"] body :is(' + MAP_BUTTONS[k] + ',#_#_#_#_){display:none!important}';
      });
    } else if (page) {
      var f = ':is(' + page.fade + ',#usnHud)', S = 'html[data-unh-sub="bottom"][data-unh="';
      s += 'html.unh body ' + f + '{transition:opacity var(--unh-wake) ease}' +
        'html.unh.unh-idle body ' + f + '{opacity:0!important;pointer-events:none!important;transition:opacity var(--unh-fade) var(--unh-ease)}' + /* visibility 는 건드리지 않는다: 키보드 초점이 살아 있어야 다음 키에 바로 이어진다 */
        'html.unh.unh-idle body ' + f + ' *{pointer-events:none!important}' +
        /* 예전에 페이지마다 따로 돌던 반투명 처리는 쓰지 않는다 */
        'html.unh:not(.unh-idle) :is(.idle,body.idle) :is(header,footer),html.unh.idle:not(.unh-idle) :is(header,footer){opacity:1}' +
        'html.unh-nocap body :is(' + page.cap + '){display:none!important}' +
        '#usnHud{position:fixed;z-index:30;display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(244,201,93,.62);border-radius:12px;background:rgba(8,20,44,.74)}' +
        '#usnHud[hidden]{display:none}' +
        '#usnHud button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:42px;height:42px;color:#f4d58a;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
        '#usnHud button+button{border-top:1px solid rgba(244,201,93,.24)}' +
        '#usnHud button[aria-pressed="true"]{background:rgba(244,201,93,.24);color:#fff3cf}' +
        '#usnHud button:focus-visible{outline:2px solid #fff;outline-offset:-3px;border-radius:10px}' +
        '@media(hover:hover){#usnHud button:hover{background:rgba(244,201,93,.14)}}' +
        '#usnHud svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}' +
        '#usnHud button:not([aria-pressed="true"]) .u-on,#usnHud button[aria-pressed="true"] .u-off{display:none}' +
        '#usnWm{position:fixed;z-index:29;right:max(18px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));font:600 11.5px/14px system-ui,-apple-system,sans-serif;letter-spacing:.01em;color:#f4c95d;opacity:.82;text-shadow:0 0 5px rgba(3,8,18,.9),0 1px 2px rgba(3,8,18,.9);pointer-events:none;-webkit-user-select:none;user-select:none}' +
        '@media(min-width:1000px) and (min-height:561px){#usnWm{right:max(28px,env(safe-area-inset-right));bottom:10px;font-size:13px;line-height:16px}}' +
        '@media print{#usnWm{display:none}}' +
        '#usnHudTip{position:fixed;z-index:60;left:50%;bottom:max(96px,18vh);transform:translateX(-50%);width:max-content;max-width:calc(100vw - 40px);padding:10px 16px;border-radius:10px;background:rgba(9,17,32,.94);color:#f3f1ea;font:500 14px/1.5 system-ui,sans-serif;text-align:center;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .2s}' +
        '#usnHudTip.on{opacity:1}';
      /* 자리: 세로 = 왼쪽 가장자리, 가로 = 오른쪽 가장자리. 비어 있지 않은 페이지만 아래에서 따로 정한다 */
      s += '#usnHud{right:max(16px,env(safe-area-inset-right));top:50%;transform:translateY(-50%)}' +
        '@media(max-aspect-ratio:1/1){#usnHud{right:auto;left:max(10px,env(safe-area-inset-left));top:206px;transform:none}}' +
        '@media(min-aspect-ratio:1/1) and (max-height:520px){#usnHud{top:auto;bottom:66px;transform:none}}';
      if (name === 'chibi-battle-3d') s += '@media(max-height:560px) and (orientation:landscape){#usnWm{bottom:2px;font-size:10.5px;line-height:12px}}'; /* 재생 막대 아래 장면 이름과 겹치지 않게 */
      if (name === 'divine-comedy-3d') s += '@media(min-aspect-ratio:1/1){#usnHud{right:200px}}'; /* 오른쪽 끝에 지옥·연옥산·천국 눈금이 있다(가장 긴 이름은 영어 Mount Purgatory) */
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
    cfg.fadeTransitionMs = num(raw.fadeTransitionMs, DEFAULTS.fadeTransitionMs, 5000);
    cfg.fadeEasing = typeof raw.fadeEasing === 'string' ? raw.fadeEasing : DEFAULTS.fadeEasing;
    cfg.subtitlePosition = typeof raw.subtitlePosition === 'string' ? raw.subtitlePosition : DEFAULTS.subtitlePosition;
    cfg.buttons = Array.isArray(raw.buttons) ? raw.buttons.slice() : DEFAULTS.buttons.slice();
    cfg.allowSpeechSynthesis = raw.allowSpeechSynthesis === true;
    root.style.setProperty('--unh-wake', cfg.wakeTransitionMs + 'ms');
    root.style.setProperty('--unh-fade', cfg.fadeTransitionMs + 'ms');
    root.style.setProperty('--unh-ease', cfg.fadeEasing);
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

  var api = window.UsannoteHUD = { version: '1.4', config: cfg, loaded: false, fadeMs: fadeMs, isIdle: isIdle, reload: load, hasAudio: hasAudio, loading: loading, afterLoad: afterLoad };
  if (!isMap && !isMuseum && !page) return;
  root.classList.add('unh');
  root.setAttribute('data-unh', name);
  var st = doc.createElement('style'); st.id = 'usnHudCss'; st.textContent = css(); doc.head.appendChild(st);
  watchWake();
  if (page && !clean) { watchPage(); afterLoad(wake); }
  if (page && page.slot) watchSlot();
  if (isMap) watchVoice();
  if (doc.body) load(); else doc.addEventListener('DOMContentLoaded', load);
})();

/* ═════════════ 2부. 3D 명작관(museum/) 7편 ═════════════
   버튼 4개: 전체화면 · 가로/세로 · 음성 · 자막(CC)

   음성:  assets/audio/museum/<slug>/<lang>.mp3 를 올리면 코드 수정 없이 바로 켜진다.
          slug = HTML 파일 이름(확장자 제외), lang = ko · en · ja · zh-TW · zh-CN
          지금은 0바이트 자리표시 파일이라 음성 버튼이 숨어 있다(404 도 나지 않는다). 같은 이름의 완성 MP3 로 덮어쓰면 저절로 나타난다.
          녹음이 없는 언어에서는 이 버튼이 그 편의 현장음(#snd)을 켜고 끈다. 현장음도 없으면 '음성 준비 중'만 알린다.
          다른 주소를 쓰려면 MuseumHud.audioTracks = { ko: '주소', en: '주소' }
          녹음 파일만 재생한다. 브라우저 음성 합성은 쓰지 않는다.
   자막:  각 편 화면에 이미 있는 5개국어 해설을 읽어 1~2줄로 나눠 보여 준다(자막 원고를 따로 두지 않음).
          켜져 있는 동안 화면 요소 전체를 자막 띠 높이만큼 올려 겹침을 막고, 3D 캔버스는 띠 뒤까지 그대로 그린다.
   배치:  버튼 바는 편별 자리 목록에서 비어 있는 첫 자리를 쓰고, 카드·메뉴가 열려 막히면 다음 자리로 옮긴다.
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
    vOn:   ['음성 켜기', 'Turn on narration', '音声をオン', '開啟語音', '打开语音'],
    vOff:  ['음성 끄기', 'Turn off narration', '音声をオフ', '關閉語音', '关闭语音'],
    cOn:   ['자막 켜기', 'Turn on subtitles', '字幕をオン', '開啟字幕', '打开字幕'],
    cOff:  ['자막 끄기', 'Turn off subtitles', '字幕をオフ', '關閉字幕', '关闭字幕'],
    bar:   ['화면 도구', 'View controls', '表示ツール', '畫面工具', '画面工具'],
    sayL:  ['기기를 가로로 돌려 주세요', 'Please turn your device sideways', '端末を横向きにしてください', '請將裝置轉為橫向', '请把设备横过来'],
    sayP:  ['기기를 세로로 돌려 주세요', 'Please turn your device upright', '端末を縦向きにしてください', '請將裝置轉為直向', '请把设备竖过来'],
    sayV:  ['음성 준비 중', 'Narration coming soon', '音声は準備中です', '語音準備中', '语音准备中'],
    sayIm: ['화면에 꽉 차게 맞췄습니다', 'Fitted to the full screen', '画面いっぱいに合わせました', '已填滿整個畫面', '已铺满整个画面']
  };

  /* ── 편별 설정 ──
     ui   : 버튼 바가 피해야 할 화면 요소
     at   : 버튼 바 자리 후보(앞에서부터). [기준, 값...] 형식은 아래 spot() 참고
     cap  : 자막으로 읽을 요소. 앞 항목이 비어 있으면 다음 항목
     hide : 자막을 켠 동안 숨길 원래 해설(자막과 같은 문장이 두 번 보이지 않게)
     trim : 높이 제한이 화면 높이 기준이라 자막 띠만큼 줄여야 하는 요소
     fix  : 원래 화면에 있던 겹침 바로잡기(주로 휴대폰 가로 화면의 usannote.com 표시 위치) */
  var PAGES = {
    '100-inventions-3d': {
      ui: '#head h1,#head p,#filters button,#hint,#count,#lang,#uw,.open #card,#foot',
      at: { s: [['tr', 12, 154], ['tr', 12, 196], ['tl', 12, 196]], l: [['tl', 14, 46], ['tl', 14, 96]], d: [['left', '#lang'], ['tc', 26]] },
      cap: [{ when: '.open #mu-dock,.open #card', of: ['#card h2', '#card .desc', '#card .reach'] }, { of: ['#head p', '#hint'] }],
      hide: '#hint',
      fix: '@media(max-width:899px) and (min-aspect-ratio:115/100){#uw{top:auto;right:auto;left:8px;bottom:58px}}@media(max-width:430px){body[data-l=en] #head h1{font-size:18.5px}}'
    },
    'cosmic-zoom': {
      ui: '.brand b,.num small,.num b,.num span,.lang button,.langsel,.cardx>*,.ctl button,.hint,.rule,.dm,#uw',
      at: { s: [['tl', 12, 102], ['tl', 12, 150]], l: [['tl', 14, 96], ['tc', 8]], d: [['br', 36, 30], ['tc', 26]] },
      cap: [{ of: ['.cardx .desc'] }, { of: ['.cardx h1', '.cardx .size'] }],
      hide: '.cardx .desc',
      fix: '@media(max-height:520px) and (min-aspect-ratio:115/100){#uw{top:auto;right:12px;bottom:1px;padding:2px 6px}}'
    },
    'earth-time-machine-3d': {
      ui: '#t1,#t2,#world,#meta,#ch,#cap,#era,#yl,#basis,#bar,#ctl,#top,#menu,#view,#pop,#cv0,#cv1,#cv2,#uw',
      at: { s: [['tr', 12, 66], ['tl', 12, 66], ['tl', 12, 118]], l: [['tr', 14, 64], ['tl', 14, 60], ['tc', 60]], d: [['tr', 32, 86], ['tc', 84], ['tl', 360, 34]] },
      cap: [{ of: ['#cap'] }, { of: ['#cv1', '#cv2'] }, { of: ['#ch'] }],
      hide: '#cap',
      fix: '@media(max-height:480px) and (min-aspect-ratio:1/1){#uw{top:36px;left:12px;padding:4px 8px}}'
    },
    'impact-to-humans-3d': {
      ui: '#view,#lang,#uw,#year,#ch,#cap,#t1,#t2,#end,footer',
      at: { s: [['tr', 12, 62], ['tl', 12, 62], ['tr', 12, 110]], l: [['tr', 28, 68], ['tc', 16]], d: [['tr', 28, 72], ['tc', 18]] },
      cap: [{ of: ['#cap'] }, { of: ['#t1', '#t2'] }, { of: ['#ch'] }],
      hide: '#cap'
    },
    'naval-battles-12-3d': {
      ui: 'header,#pick,#rail,#comp,#card,#reset,#nb,footer,#uw',
      at: { s: [['under', '#comp'], ['tl', 10, 164], ['tr', 10, 230]], l: [['under', '#comp'], ['tc', 56]], d: [['right', '#comp'], ['tc', 76]] },
      cap: [{ each: '#rows section', lead: '#pt' }, { of: ['#pt'] }],
      trim: '#card,#rail',
      fix: '#bar button{min-height:0}@media(max-width:1100px) and (orientation:portrait){#fold{height:36px;min-height:36px}}@media(max-width:430px){body[data-l=ja] #brand b{font-size:13.5px}}'
    },
    'silkroad-trade-3d': {
      ui: '#ttl,#sub,#lang,#story,#side,#leg,#card,#bar,#uw',
      at: { s: [['tr', 16, 116], ['tr', 16, 262]], l: [['left', '#lang'], ['tc', 8]], d: [['left', '#lang'], ['tc', 24]] },
      cap: [{ when: '#card', of: ['#card h2', '#card p:not(.kd):not(.er):not(.gs)'] }, { of: ['#st', '#cap'] }],
      trim: '#story'
    },
    'world-architecture-3d': {
      ui: '#head h1,#lang,#info,#ctl,#sheet,#lineup,#uw',
      at: { s: [['tr', 14, 94], ['tl', 14, 60]], l: [['tl', 14, 50], ['tl', 14, 96]], d: [['left', '#lang'], ['tc', 18]] },
      cap: [{ of: ['#desc', '#note'] }, { of: ['#name', '#place'] }],
      trim: '#info,#ctl,#sheet',
      fix: '@media(max-width:999px) and (orientation:landscape) and (max-height:520px){#uw{top:auto;right:auto;left:8px;bottom:68px}}'
    }
  };
  /* 새 편은 페이지가 스스로 자리 정보를 준다: window.USANNOTE_HUD_PAGE = { ui, at, cap, hide, trim, fix } */
  var P = PAGES[SLUG] || window.USANNOTE_HUD_PAGE || { ui: 'header,footer,nav,button,select,#uw', at: { s: [['tr', 12, 66]], l: [['tr', 14, 64]], d: [['tr', 28, 80]] }, cap: [] };
  /* 명작관 공용 UI(assets/museum-ui.js)의 하단 칩·단어장·드롭다운도 피한다 */
  P.ui += ',#mu-dock .mu-chip,#mu-dock .mu-book,.mu-dd>button,.mu-pop';

  /* ── 상태 ── */
  var li = 0, cc = false, voice = false, immersive = false, awake = false, idleT = 0, toastT = 0, tipFor = null;
  var W = innerWidth, V = innerHeight, strip = 0, at = null;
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
  var svg = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
  R.innerHTML = '<style>' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    '#r{font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#fbf4e2;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}' +
    '#r:lang(ja){font-family:system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI","Noto Sans JP","Noto Sans CJK JP",sans-serif}' +
    '#r:lang(zh-TW){font-family:system-ui,-apple-system,"PingFang TC","Microsoft JhengHei","Noto Sans TC","Noto Sans CJK TC",sans-serif}' +
    '#r:lang(zh-CN){font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif}' +
    '#b,#o,#p{position:fixed;left:0;top:0;border:1px solid rgba(244,201,93,.62);background:rgba(8,20,44,.74)}' +
    '#b{display:flex;border-radius:12px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .6s ease,visibility 0s .6s}' +
    '#b.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity var(--unh-wake,.18s) ease,visibility 0s}' +
    '#b.full{opacity:0;visibility:hidden;pointer-events:none}' +
    'button{width:43px;height:42px;display:grid;place-items:center;border:0;background:none;color:#f4d58a;cursor:pointer;font:700 13px/1 inherit;touch-action:manipulation;-webkit-user-select:none;user-select:none}' +
    'button+button{border-left:1px solid rgba(244,201,93,.24)}' +
    'button:first-child{border-radius:11px 0 0 11px}button:last-child{border-radius:0 11px 11px 0}' +
    'button[aria-pressed=true]{background:rgba(244,201,93,.24);color:#fff3cf}' +
    'button:focus-visible{outline:2px solid #ffe3a0;outline-offset:-4px}' +
    '@media(hover:hover){button:hover{background:rgba(244,201,93,.16);color:#fff3cf}button[aria-pressed=true]:hover{background:rgba(244,201,93,.32)}}' +
    'svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}' +
    'svg text{font:700 9.4px/1 Arial,Helvetica,sans-serif;fill:currentColor;stroke:none;letter-spacing:.2px}' +
    'button .y{display:none}button[data-on="1"] .y{display:inline}button[data-on="1"] .n{display:none}' +
    '#o,#p{max-width:calc(100vw - 20px);border-radius:9px;font-weight:500;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s .18s}' +
    '#o{padding:9px 14px;font-size:14.5px;line-height:1.4;background:rgba(8,20,44,.92)}' +
    '#p{padding:6px 10px;font-size:12.5px;line-height:1.35;white-space:nowrap;background:rgba(8,20,44,.94)}' +
    '#o.on,#p.on{opacity:1;visibility:visible;transition:opacity .18s ease,visibility 0s}' +
    '#s{position:fixed;left:0;right:0;bottom:0;display:none;align-items:center;justify-content:center;text-align:center;border-top:1px solid rgba(244,201,93,.55);background:rgba(8,20,44,.82);color:#fbf4e2;pointer-events:none;padding:0 max(14px,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(14px,env(safe-area-inset-left))}' +
    '#s.on{display:flex}' +
    '#s span{display:block;max-width:46em;font-weight:500;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;transition:opacity .16s ease}' +
    '#r:lang(ja) #s span,#r:lang(zh) #s span{word-break:normal;line-break:strict}' +
    '#s span.x{opacity:0}' +
    '@media print{#r{display:none}}' +
    '@media(prefers-reduced-motion:reduce){#b,#o,#p,#s span{transition-duration:.01s}}' +
    '</style><div id="r"><div id="s"><span></span></div><div id="b" role="toolbar">' +
    '<button type="button" data-k="fs">' + svg('<g class="n"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></g><g class="y"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></g>') + '</button>' +
    '<button type="button" data-k="ro">' + svg('<rect x="3" y="3.5" width="8.6" height="14" rx="1.8"/><path d="M14.6 12h4.6A1.8 1.8 0 0 1 21 13.800v4.900a1.800 1.800 0 0 1-1.800 1.800H9.500"/><path d="M15 4.200c2.600.2 4.300 1.700 4.600 4.300M21.300 6.800l-1.700 1.900-1.900-1.600"/>') + '</button>' +
    '<button type="button" data-k="vo" aria-pressed="false">' + svg('<path d="M4 9.500v5h3.300l4.700 4v-13l-4.700 4z"/><path class="y" d="M15.200 9.200a4 4 0 0 1 0 5.600M17.800 6.600a7.600 7.600 0 0 1 0 10.800"/><path class="n" d="M15.800 9.700l4.600 4.600M20.400 9.700l-4.600 4.600"/>') + '</button>' +
    '<button type="button" data-k="cc" aria-pressed="false">' + svg('<rect x="2.200" y="5" width="19.600" height="14" rx="2.600"/><text x="12" y="15.400" text-anchor="middle">CC</text>') + '</button>' +
    '</div><div id="o" role="status" aria-live="polite"></div><div id="p" aria-hidden="true"></div></div>';
  var $ = function (q) { return R.querySelector(q); };
  var root = $('#r'), bar = $('#b'), out = $('#o'), tip = $('#p'), sub = $('#s'), line = $('#s span');
  var btn = {};
  [].forEach.call(R.querySelectorAll('button'), function (b) { btn[b.dataset.k] = b; });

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

  /* ── 빈자리 찾기 ── */
  function seen(e) {
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    var c = getComputedStyle(e);
    if (c.visibility === 'hidden' || c.display === 'none') return null;
    var r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= V) return null;
    return r;
  }
  function blocks() {
    var o = [];
    [].forEach.call(D.querySelectorAll(P.ui + ',.uwb-box,.uwb-chip,.uwb-pop'), function (e) { var r = seen(e); if (r) o.push([r.left, r.top, r.right, r.bottom]); });
    return o;
  }
  function hit(x, y, w, h, o, g) {
    var s = 0;
    for (var i = 0; i < o.length; i++) {
      var a = Math.min(x + w + g, o[i][2]) - Math.max(x - g, o[i][0]), b = Math.min(y + h + g, o[i][3]) - Math.max(y - g, o[i][1]);
      if (a > 0 && b > 0) s += a * b;
    }
    return s;
  }
  /* 자리 표기: tl/tr/br [가로 여백, 세로 여백] · tc [위 여백] · left/right/under [기준 요소] */
  function spot(c, w, h) {
    var k = c[0], e, r;
    if (k === 'tl') return [c[1], c[2]];
    if (k === 'tr') return [W - c[1] - w, c[2]];
    if (k === 'br') return [W - c[1] - w, V - strip - c[2] - h];
    if (k === 'tc') return [Math.round((W - w) / 2), c[1]];
    e = D.querySelector(c[1]); r = e && seen(e);
    if (!r) return null;
    if (k === 'left') return [Math.round(r.left - w - 12), Math.round(r.top + (r.height - h) / 2)];
    if (k === 'right') return [Math.round(r.right + 14), Math.round(r.top)];
    return [Math.round(Math.min(r.right, W - 8) - w), Math.round(r.bottom + 10)];
  }
  function inside(p, w, h) { return p && p[0] >= 4 && p[1] >= 4 && p[0] + w <= W - 4 && p[1] + h <= V - strip - 4; }
  function find(list, w, h, o) {
    var i, p, x, y, s, best = null, low = Infinity;
    for (i = 0; i < list.length; i++) if (inside(p = spot(list[i], w, h), w, h) && !hit(p[0], p[1], w, h, o, 1)) return p;
    for (y = 8; y + h <= V - strip - 8; y += 8) for (x = W - w - 10; x >= 10; x -= 12) {
      s = hit(x, y, w, h, o, 4);
      if (s < low) { low = s; best = [x, y]; if (!s) return best; }
    }
    return best;
  }
  function kind() { return W >= 1000 ? 'd' : W > V ? 'l' : 's'; }
  function move(e, p) { e.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; }
  function place(force) {
    if (merged()) return;
    var w = bar.offsetWidth, h = bar.offsetHeight, o = blocks();
    if (!force && at && inside(at, w, h) && !hit(at[0], at[1], w, h, o, 1)) { bar.classList.remove('full'); return; }
    var p = find(P.at[kind()], w, h, o), full = !p || hit(p[0], p[1], w, h, o, 0) > 0;
    /* 목록이 화면을 다 덮어 빈자리가 없으면 닫힐 때까지 숨긴다 */
    bar.classList.toggle('full', full);
    if (!full) { at = p; move(bar, p); }
  }

  /* ── 4×2 박스(usannote-wordbook.js)에 내주는 목록 ── 소리는 낭독 → 현장음 순서이고, 둘 다 없는 편은 '음성 준비 중'을 알린다 */
  function merged() { return H.classList.contains('uwb'); }
  function amb() { return D.getElementById('snd'); }
  function ambOn() { var b = amb(); return !!b && (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('data-on') === '1' || b.classList.contains('on')); }
  var NAME = { fullscreen: 'fs', rotate: 'ro', audio: 'vo', cc: 'cc' };
  var TA = [['현장음 켜기', 'Turn on ambient sound', '現場音をオン', '開啟現場音效', '打开现场音效'], ['현장음 끄기', 'Turn off ambient sound', '現場音をオフ', '關閉現場音效', '关闭现场音效']];
  function tell() { try { window.dispatchEvent(new Event('usannote:hud-tools')); } catch (e) {} }
  function tools() {
    return {
      list: HUD.config.buttons.filter(function (k) { return NAME[k]; }).map(function (k) {
        var a = k === 'audio' && !hasVoice && !!amb(), none = k === 'audio' && !hasVoice && !a;
        return { k: k, amb: a, label: none ? t('sayV') : a ? TA[ambOn() ? 1 : 0][li] : btn[NAME[k]].getAttribute('aria-label'), on: k === 'fullscreen' ? !!fsEl() || immersive : k === 'cc' ? cc : k === 'audio' ? (a ? ambOn() : voice) : null };
      }),
      act: function (k) { if (k === 'audio' && !hasVoice) { if (amb()) amb().click(); else toast(t('sayV')); setTimeout(tell, 60); } else if (NAME[k]) act[NAME[k]](); }
    };
  }
  var hasVoice = false, voiceSeq = 0;
  function checkVoice() {
    var my = ++voiceSeq;
    HUD.hasAudio(sources(li)[0]).then(function (ok) { if (my !== voiceSeq) return; hasVoice = ok; if (!ok && voice) stopVoice(); tell(); });
  }

  /* ── 토스트와 도움말 ── */
  function toast(msg) {
    hideTip();
    out.textContent = msg;
    var w = out.offsetWidth, h = out.offsetHeight, o = blocks(), b = at || [W - 190, 60], bw = bar.offsetWidth, bh = bar.offsetHeight;
    o.push([b[0], b[1], b[0] + bw, b[1] + bh]);
    var cx = Math.max(10, Math.min(W - w - 10, Math.round(b[0] + (bw - w) / 2)));
    var c = [[cx, b[1] + bh + 8], [cx, b[1] - h - 8], [b[0] - w - 8, b[1]], [b[0] + bw + 8, b[1]]], p = null;
    for (var i = 0; i < c.length && !p; i++) if (inside(c[i], w, h) && !hit(c[i][0], c[i][1], w, h, o, 2)) p = c[i];
    move(out, p || find([], w, h, o) || c[0]);
    out.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { out.classList.remove('on'); }, 2200);
  }
  function hideTip() { tipFor = null; tip.classList.remove('on'); }
  function showTip(b) {
    if (out.classList.contains('on')) return;
    tipFor = b; tip.textContent = b.getAttribute('aria-label');
    var r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var y = r.bottom + 7 + h <= V - strip - 4 ? r.bottom + 7 : r.top - h - 7;
    move(tip, [Math.round(Math.max(6, Math.min(W - w - 6, r.left + (r.width - w) / 2))), Math.round(y)]);
    tip.classList.add('on');
  }

  /* ── 5초 뒤 사라지고 누르면 0.18초 만에 돌아오기 ── */
  function sleep() {
    if (HUD.loading()) { idleT = setTimeout(sleep, 1000); return; }
    awake = false; bar.classList.remove('on'); H.classList.add('unh-idle'); hideTip();
    if (R.activeElement) R.activeElement.blur();
  }
  function wake() {
    if (!host.isConnected) return;
    var ms = HUD.fadeMs();
    clearTimeout(idleT); if (isFinite(ms)) idleT = setTimeout(sleep, ms);
    H.classList.remove('unh-idle');
    if (awake) return;
    awake = true; place(true); bar.classList.add('on');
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
    var l = LANGS[i], o = tracks || {}, own = o[l] || o[l.toLowerCase()];
    if (own) return [new URL(own, location.href).href];
    var dir = new URL('audio/museum/' + SLUG + '/', ME).href;
    return l === l.toLowerCase() ? [dir + l + '.mp3'] : [dir + l + '.mp3', dir + l.toLowerCase() + '.mp3'];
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
      if (n >= list.length) { stopVoice(); auKey = ''; toast(t('sayV')); return; }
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
    paint(); layout(); kick(); tickCap(true); place(true);
  }

  /* ── 버튼 그림과 이름 ── */
  function name(k, s) { btn[k].setAttribute('aria-label', s); if (tipFor === btn[k]) tip.textContent = s; }
  function paint() {
    var f = !!fsEl() || immersive;
    root.lang = LANGS[li]; bar.setAttribute('aria-label', t('bar'));
    btn.fs.dataset.on = f ? 1 : 0; name('fs', t(f ? 'fsOff' : 'fsOn'));
    name('ro', t(landscape() ? 'toP' : 'toL'));
    btn.vo.dataset.on = voice ? 1 : 0; btn.vo.setAttribute('aria-pressed', voice); name('vo', t(voice ? 'vOff' : 'vOn'));
    btn.cc.setAttribute('aria-pressed', cc); name('cc', t(cc ? 'cOff' : 'cOn'));
    if (merged()) tell();
  }
  function relang() {
    var n = readLang();
    if (n === li) return;
    li = n; paint(); layout(); tickCap(true); checkVoice();
    if (voice) playVoice();
  }

  /* ── 연결 ── */
  var act = { fs: toggleFs, ro: rotate, vo: function () { voice ? stopVoice() : playVoice(); }, cc: function () { setCc(!cc); } };
  Object.keys(btn).forEach(function (k) {
    var b = btn[k];
    b.addEventListener('click', function () { hideTip(); act[k](); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showTip(b); });
    b.addEventListener('pointerleave', hideTip);
    b.addEventListener('focus', function () { if (b.matches(':focus-visible')) { wake(); showTip(b); } });
    b.addEventListener('blur', hideTip);
  });
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'].forEach(function (k) { window.addEventListener(k, wake, { capture: true, passive: true }); });
  /* 버튼 조작이 3D 화면의 끌기, 단축키로 이어지지 않게 막는다 */
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup', 'click', 'dblclick'].forEach(function (k) {
    host.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true });
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (k) { D.addEventListener(k, function () { paint(); settle(); wake(); }); });
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', settle);
  window.addEventListener('orientationchange', settle);
  var reT = 0;
  window.addEventListener('resize', function () {
    var moved = innerWidth !== W || innerHeight !== V;
    if (!moved) return;
    layout(); paint(); if (cc) tickCap(true);
    clearTimeout(reT); reT = setTimeout(function () { place(true); }, 700);
    place(true);
  });

  window.MuseumHud = {
    version: '1.0', slug: SLUG,
    get audioTracks() { return tracks; },
    set audioTracks(v) { tracks = v || {}; auKey = ''; if (voice) playVoice(); }
  };

  /* 공용 설정: 보여 줄 버튼과 순서, 숨김 시간 */
  function configure() {
    var K = { fullscreen: 'fs', rotate: 'ro', audio: 'vo', cc: 'cc' };
    var list = HUD.config.buttons.map(function (k) { return btn[K[k]]; }).filter(Boolean);
    bar.textContent = '';
    list.forEach(function (b) { bar.appendChild(b); });
    bar.style.display = list.length && !merged() ? '' : 'none';
    if (merged()) { HUD.tools = tools; tell(); }
    if (cc && list.indexOf(btn.cc) < 0) setCc(false, true);
    awake = false; wake();
  }

  function start() {
    li = readLang();
    D.head.appendChild(css); H.appendChild(host);
    if (window.audioTracks) tracks = window.audioTracks;
    paint(); layout();
    var was = null; try { was = localStorage.getItem(KEY); } catch (e) {}
    if (was === '1') setCc(true, true);
    configure(); checkVoice(); HUD.afterLoad(wake);
    if (amb()) new MutationObserver(tell).observe(amb(), { attributes: true });
    window.addEventListener('usannote:hud-config', configure);
    new MutationObserver(relang).observe(H, { attributes: true, attributeFilter: ['lang'] });
    setInterval(function () { if (D.hidden) return; tickCap(false); if (awake) place(false); }, 250);
  }
  if (D.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
