/* 우산노트 공용 HUD v2.0 (2026-12-31)
   지도 9편 · museum/ 7편 · specials/ 4편이 함께 쓰는 단일 스크립트. 설정은 assets/hud-config.json 한 곳에서만 바꾼다.

   fadeOutMs             조작이 없을 때 조작 막대를 숨기기까지의 시간(ms). 0 = 숨기지 않음
   wakeTransitionMs      화면을 한 번 탭했을 때 조작 막대가 돌아오는 시간(ms)
   subtitlePosition      "bottom" = 자막·설명을 가로·세로 모두 아래쪽에 고정 (다른 값이면 스페셜 설명 카드만 원래 자리로)
   buttons               보여 줄 공용 버튼. 이름을 빼면 전편에서 그 버튼이 사라진다
   allowSpeechSynthesis  false = 브라우저 기계음(speechSynthesis) 차단

   설정 파일을 읽지 못하면 아래 DEFAULTS 로 움직인다.
   우측 상단 상자    20편 모두 같은 자리(위 58px · 오른쪽 10px · 칸 38px)다. 자리와 모양은 아래 quadCss() 한 곳에서만 정한다
                       칸 1 화면 회전 · 칸 2 전체화면 은 전편 공통이다.
                       지도 9편(2×2)        칸 3 자동 카메라 · 칸 4 연표와 패널 접기
                       명작관·스페셜(2×4)  다크 · 단어장 / 언어 · 설정 (assets/usannote-wordbook.js) / 소리 · 자막
   1부 공통(설정·기계음 차단·상자·지도 9편·스페셜 4편)  2부 박물관 7편의 기능과 자막 띠
   지도의 예전 버튼(#mapCtrl · #mvAuto · #gFs · #fsClose2)은 화면에서만 감추고, 새 칸이 그 버튼을 대신 누른다.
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
    fullscreen: '#usnQuad [data-k="fs"]', rotate: '#usnQuad [data-k="ro"]',
    audio: '#uxAudioBtn,#uxAudioFs,#uxFoldAudio', cc: '#tgCap,#mvCap'
  };
  var MAP_FADE = '#gvFooter,#dock,#miniBar,.tg-pill,#zoomGauge,#timelinePanel,#vocPanel,#legend,#goldSide,#goldChip,#fsWm,.wm,.gv-chip,.gv-edge,#usnQuad,#mvTabs,#viewSwitch,.side,#card';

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

  /* ───── 우측 상단 상자 ───── */
  function svg(s) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + s + '</svg>'; }
  /* data-on="1" 이면 .y 를, 아니면 .n 을 보인다 */
  var ICON = {
    ro: svg('<path d="M19.800 12.600A7.900 7.900 0 1 1 17.400 6.300L20 8.900M20 4v4.900h-4.900"/>'),
    fs: svg('<g class="n"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></g><g class="y"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></g>'),
    cam: svg('<path d="M4.500 8h3.100l1.500-2.300h5.800L16.400 8h3.100A1.500 1.500 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500v-8A1.500 1.500 0 0 1 4.500 8z"/><circle cx="12" cy="13.200" r="3.400"/>'),
    fold: svg('<path class="n" d="M6 14.500l6-6 6 6"/><path class="y" d="M6 9.500l6 6 6-6"/>'),
    au: svg('<path d="M4 9.500v5h3.300l4.700 4v-13l-4.700 4z"/><path class="y" d="M15.200 9.200a4 4 0 0 1 0 5.600M17.800 6.600a7.600 7.600 0 0 1 0 10.800"/><path class="n" d="M15.800 9.700l4.600 4.600M20.400 9.700l-4.600 4.600"/>'),
    cc: svg('<rect x="2.200" y="5" width="19.600" height="14" rx="2.600"/><text x="12" y="15.400" text-anchor="middle">CC</text>')
  };
  var TX = {
    box:   ['화면 도구', 'View controls', '画面ツール', '畫面工具', '画面工具'],
    toL:   ['가로로 보기', 'Landscape view', '横向きで見る', '橫向觀看', '横屏观看'],
    toP:   ['세로로 보기', 'Portrait view', '縦向きで見る', '直向觀看', '竖屏观看'],
    fsOn:  ['전체화면', 'Full screen', '全画面', '全螢幕', '全屏'],
    fsOff: ['전체화면 끝내기', 'Exit full screen', '全画面を終了', '結束全螢幕', '退出全屏'],
    camOn: ['자동 카메라 켜짐', 'Auto camera on', '自動カメラ オン', '自動鏡頭開啟', '自动镜头已开'],
    camOff:['자동 카메라 꺼짐', 'Auto camera off', '自動カメラ オフ', '自動鏡頭關閉', '自动镜头已关'],
    fold:  ['연표와 패널 접기', 'Hide timeline and panels', '年表とパネルを閉じる', '收合年表與面板', '收起年表与面板'],
    open:  ['연표와 패널 펼치기', 'Show timeline and panels', '年表とパネルを開く', '展開年表與面板', '展开年表与面板'],
    vOn:   ['소리 켜기', 'Turn sound on', '音声をオン', '開啟聲音', '打开声音'],
    vOff:  ['소리 끄기', 'Turn sound off', '音声をオフ', '關閉聲音', '关闭声音'],
    cOn:   ['자막 켜기', 'Turn captions on', '字幕をオン', '開啟字幕', '打开字幕'],
    cOff:  ['자막 끄기', 'Turn captions off', '字幕をオフ', '關閉字幕', '关闭字幕'],
    sayL:  ['기기를 가로로 돌려 주세요', 'Please turn your device sideways', '端末を横向きにしてください', '請將裝置轉為橫向', '请把设备横过来'],
    sayP:  ['기기를 세로로 돌려 주세요', 'Please turn your device upright', '端末を縦向きにしてください', '請將裝置轉為直向', '请把设备竖过来'],
    sayPc: ['화면 회전은 휴대폰과 태블릿에서 쓸 수 있습니다', 'Screen rotation works on phones and tablets', '画面の回転はスマートフォンとタブレットで使えます', '畫面旋轉適用於手機與平板', '屏幕旋转适用于手机和平板']
  };
  function li() {
    var l = (root.lang || 'ko').toLowerCase();
    if (/^zh/.test(l)) return /tw|hk|hant/.test(l) ? 3 : 4;
    return Math.max(0, ['ko', 'en', 'ja'].indexOf(l.slice(0, 2)));
  }
  function t(k) { return TX[k][li()]; }
  function handheld() { return matchMedia('(pointer:coarse)').matches; }

  function button(k) {
    var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('data-k', k); b.innerHTML = ICON[k];
    if (k === 'ro' && !handheld()) b.setAttribute('aria-disabled', 'true'); /* 컴퓨터 모니터는 돌릴 수 없다. 자리는 그대로 둔다 */
    return b;
  }
  function label(b, s) { if (b.getAttribute('aria-label') !== s) { b.setAttribute('aria-label', s); if (tipFor === b) tip.textContent = s; } }

  /* 이름표(마우스·키보드)와 짧은 안내. 상자 왼쪽에 뜬다 */
  var box = null, tip = null, tipFor = null, note = null, noteT = 0;
  function beside(e, y) { var r = box.getBoundingClientRect(); e.style.right = Math.round(doc.documentElement.clientWidth - r.left + 8) + 'px'; e.style.top = Math.round(y) + 'px'; }
  function hideTip() { tipFor = null; if (tip) tip.classList.remove('on'); }
  function showTip(b) {
    if (!b.getAttribute('aria-label') || root.classList.contains('ux-land')) return;
    tipFor = b; tip.textContent = b.getAttribute('aria-label');
    var r = b.getBoundingClientRect(); beside(tip, r.top + r.height / 2 - 15); tip.classList.add('on');
  }
  function toast(s) {
    hideTip(); if (!note) return;
    note.textContent = s; beside(note, Math.max(8, box.getBoundingClientRect().top)); note.classList.add('on');
    clearTimeout(noteT); noteT = setTimeout(function () { note.classList.remove('on'); }, 2600);
  }
  /* first 는 맨 앞, last 는 맨 뒤에 넣는다. 가운데는 단어장 스크립트가 만든 네 단추 */
  function adopt(el, first, last) {
    box = el; box.classList.add('usn-quad');
    first.slice().reverse().forEach(function (b) { box.insertBefore(b, box.firstChild); });
    last.forEach(function (b) { box.appendChild(b); });
    if (!tip) {
      tip = doc.createElement('div'); tip.id = 'usnTip'; tip.setAttribute('aria-hidden', 'true');
      note = doc.createElement('div'); note.id = 'usnNote'; note.setAttribute('role', 'status');
      doc.body.appendChild(tip); doc.body.appendChild(note);
    }
    box.addEventListener('pointerover', function (e) { var b = e.target.closest('button'); if (b && e.pointerType === 'mouse' && b !== tipFor) showTip(b); });
    box.addEventListener('pointerleave', hideTip);
    box.addEventListener('focusin', function (e) { var b = e.target.closest('button'); if (b && b.matches(':focus-visible')) showTip(b); });
    box.addEventListener('focusout', hideTip);
    box.addEventListener('click', hideTip);
    root.classList.add('unh-q');
  }
  /* 설정에서 뺀 버튼. 칸 1·2 는 자리를 남겨 다른 칸이 밀리지 않게 한다 */
  function gate(map) {
    Object.keys(map).forEach(function (k) { var b = map[k], off = cfg.buttons.indexOf(k) < 0; if (k === 'rotate' || k === 'fullscreen') b.style.visibility = off ? 'hidden' : ''; else b.style.display = off ? 'none' : ''; });
  }

  function fsEl() { return doc.fullscreenElement || doc.webkitFullscreenElement; }
  function canFs() { return !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled); }
  function enterFs() { var f = root.requestFullscreen || root.webkitRequestFullscreen; return f ? Promise.resolve(f.call(root)) : Promise.reject(); }
  function lock(to) {
    var o = screen.orientation;
    return new Promise(function (ok, no) { if (!o || !o.lock) return no(); Promise.resolve(o.lock(to)).then(ok, no); });
  }

  /* 스페셜 4편: 칸 1·2 와 소리·자막 */
  var sp = null;
  function rotatePage() {
    if (!handheld()) { toast(t('sayPc')); return; }
    var to = innerWidth > innerHeight ? 'portrait' : 'landscape', mine = !fsEl();
    (mine ? enterFs() : Promise.resolve()).then(function () { return lock(to); }).catch(function () {
      if (mine && fsEl()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      toast(t(to === 'portrait' ? 'sayP' : 'sayL'));
    });
  }
  function fullPage() {
    if (fsEl()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
    else if (canFs()) enterFs().catch(function () {});
    else { clearTimeout(timer); root.classList.add('unh-idle'); } /* 전체화면이 없는 기기(아이폰): 조작 요소를 바로 걷어 장면만 남긴다 */
  }
  function syncPage() {
    if (!sp) return;
    var a = $(page.audio), on = !!a && (a.getAttribute('aria-pressed') === 'true' || a.getAttribute('data-on') === '1'), cap = !root.classList.contains('unh-nocap'), f = !!fsEl();
    label(sp.rotate, t(innerWidth > innerHeight ? 'toP' : 'toL'));
    sp.fullscreen.setAttribute('data-on', f ? 1 : 0); label(sp.fullscreen, t(f ? 'fsOff' : 'fsOn'));
    sp.audio.setAttribute('data-on', on ? 1 : 0); sp.audio.setAttribute('aria-pressed', on); label(sp.audio, t(on ? 'vOff' : 'vOn'));
    sp.cc.setAttribute('aria-pressed', cap); label(sp.cc, t(cap ? 'cOff' : 'cOn'));
  }
  function buildPage() {
    var el = $('#uwb .uwb-box');
    if (!page || clean || !el) return;
    if (!sp) {
      sp = { rotate: button('ro'), fullscreen: button('fs'), audio: button('au'), cc: button('cc') };
      adopt(el, [sp.rotate, sp.fullscreen], [sp.audio, sp.cc]);
      sp.rotate.addEventListener('click', rotatePage);
      sp.fullscreen.addEventListener('click', fullPage);
      sp.audio.addEventListener('click', function () { var a = $(page.audio); if (a) a.click(); syncPage(); });
      sp.cc.addEventListener('click', function () { root.classList.toggle('unh-nocap'); syncPage(); });
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (k) { doc.addEventListener(k, syncPage); });
      addEventListener('resize', syncPage);
      new MutationObserver(syncPage).observe(root, { attributes: true, attributeFilter: ['lang'] });
      var a = $(page.audio);
      if (a) new MutationObserver(syncPage).observe(a, { attributes: true, attributeFilter: ['aria-pressed', 'data-on'] });
    }
    if (cfg.buttons.indexOf('cc') < 0) root.classList.remove('unh-nocap');
    gate(sp); syncPage();
  }

  /* 지도 9편: 2×2 */
  var mq = null;
  function has(c) { return root.classList.contains(c); }
  function press(id) { var b = doc.getElementById(id); if (b) b.click(); }
  function cam() { var g = window.EXPLORATION_GLOBE; return g && g.v2 && g.v2.free && g.v2.follow && g.v2.stop && has('globe-on') ? g.v2 : null; }
  function wideNow() { return (innerWidth > innerHeight) !== has('ux-land'); } /* ux-land = 화면만 90도 돌린 상태 */
  function rotateMap() {
    if (!handheld()) { toast(t('sayPc')); return; }
    if (!wideNow()) { press('mapFsLand'); return; }
    if (has('ux-fs')) press('mapFsPort'); else press('uxFs');
    if (innerWidth > innerHeight) setTimeout(function () {
      if (innerWidth > innerHeight && has('ux-fs')) lock('portrait').catch(function () { toast(t('sayP')); });
    }, 450);
  }
  function fullMap() {
    if (has('ux-fs')) { press('uxClose'); try { if (window.__romeFsUnlock) window.__romeFsUnlock(); } catch (e) {} }
    else press('uxFs');
  }
  function foldMap() {
    var on = root.classList.toggle('usn-fold');
    /* 작은 화면의 범례는 처음에 접혀 있다. 펼치기를 누르면 연표와 함께 나온다 */
    if (has('mv-compact')) root.classList.toggle('mv-lg', !on);
    syncMap();
    [0, 80, 320].forEach(function (ms) { setTimeout(function () { dispatchEvent(new Event('resize')); }, ms); });
  }
  function syncMap() {
    if (!mq) return;
    /* 화면을 90도 돌리면 지도와 단추가 #landWrap 으로 옮겨진다. 상자도 따라간다 */
    var home = (has('ux-land') && doc.getElementById('landWrap')) || doc.body;
    if (box.parentNode !== home) home.appendChild(box);
    var f = has('ux-fs'), g = cam(), on = !!g && !g.free(), fold = has('usn-fold');
    box.setAttribute('aria-label', t('box'));
    label(mq.rotate, t(wideNow() ? 'toP' : 'toL'));
    mq.fullscreen.setAttribute('data-on', f ? 1 : 0); label(mq.fullscreen, t(f ? 'fsOff' : 'fsOn'));
    mq.cam.setAttribute('aria-pressed', on); mq.cam.setAttribute('aria-disabled', !g); label(mq.cam, t(on ? 'camOn' : 'camOff'));
    mq.fold.setAttribute('data-on', fold ? 1 : 0); mq.fold.setAttribute('aria-expanded', !fold); label(mq.fold, t(fold ? 'open' : 'fold'));
  }
  function buildMap() {
    if (!isMap || !doc.body || /[?&]preview=60(?:&|$)/.test(location.search)) return; /* 홈의 60초 미리보기 창에는 두지 않는다 */
    if (!mq) {
      mq = { rotate: button('ro'), fullscreen: button('fs'), cam: button('cam'), fold: button('fold') };
      var el = doc.createElement('div'); el.id = 'usnQuad'; el.setAttribute('role', 'toolbar'); doc.body.appendChild(el);
      adopt(el, [mq.rotate, mq.fullscreen], [mq.cam, mq.fold]);
      mq.rotate.addEventListener('click', rotateMap);
      mq.fullscreen.addEventListener('click', fullMap);
      mq.cam.addEventListener('click', function () { var g = cam(); if (g) { if (g.free()) g.follow(); else g.stop(); } syncMap(); });
      mq.fold.addEventListener('click', foldMap);
      new MutationObserver(function () { requestAnimationFrame(syncMap); }).observe(root, { attributes: true, attributeFilter: ['class', 'lang'] });
      addEventListener('resize', syncMap);
      setInterval(function () { if (!doc.hidden) syncMap(); }, 400); /* 지구본을 손으로 돌리면 자동 카메라가 풀린다 */
      setTimeout(function () { dispatchEvent(new Event('resize')); }, 0); /* 떠 있는 알약과 연표가 상자 자리를 비켜 앉게 한다 */
    }
    syncMap();
  }

  /* ───── 스페셜 4편: 우측 하단 usannote.com ─────
     조작 막대가 숨은 뒤에도 남는다. 영상 촬영용(?clean=1)에서는 만들지 않는다.
     언어 전환(지구본)은 우측 상단 2×2 단추(assets/usannote-wordbook.js)가 맡는다 */
  function buildMark() {
    if (!page || clean || !doc.body || $('#usnWm')) return;
    var w = doc.createElement('div'); w.id = 'usnWm'; w.textContent = 'usannote.com'; doc.body.appendChild(w);
  }

  /* ───── 모양 ───── */
  /* 자리와 모양은 20편이 함께 쓴다. :is() 안의 아이디 덕분에 각 편의 규칙보다 앞선다 */
  function quadCss() {
    var B = 'html.unh.unh :is(#usnQuad,#uwb .uwb-box).usn-quad';
    return B + '{all:revert;position:fixed;z-index:155;top:max(58px,calc(env(safe-area-inset-top,0px) + 8px));right:max(10px,env(safe-area-inset-right,0px));left:auto;bottom:auto;box-sizing:border-box;width:auto;margin:0;display:grid;grid-template-columns:38px 38px;gap:2px;padding:3px;border:1px solid rgba(244,201,93,.42);border-radius:14px;background:rgba(8,20,44,.72);box-shadow:0 4px 16px rgba(0,4,14,.3);transition:opacity .4s ease;-webkit-user-select:none;user-select:none}' +
      B + ' button{all:unset;position:relative;box-sizing:border-box;display:grid;place-items:center;width:38px;height:38px;border-radius:10px;color:#f1e6c9;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      '@media(hover:hover){' + B + ' button:hover{background:rgba(244,201,93,.14);color:#ffe9b0}}' +
      B + ' button:is([aria-pressed="true"]:not([data-u]),[aria-expanded="true"][aria-haspopup],.uwb-open){background:rgba(244,201,93,.15);color:#f4c95d;box-shadow:inset 0 0 0 1px rgba(244,201,93,.5)}' +
      B + ' button[data-k="cam"][aria-pressed="true"]::after{content:"";position:absolute;right:5px;top:5px;width:5px;height:5px;border-radius:50%;background:#f4c95d}' +
      B + ' button[aria-disabled="true"]{color:rgba(241,230,201,.42)}' +
      B + ' button:focus-visible{outline:2px solid #ffe3a0;outline-offset:-2px}' +
      B + ' svg{display:block;width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}' +
      B + ' svg text{font:700 9.4px/1 Arial,Helvetica,sans-serif;fill:currentColor;stroke:none;letter-spacing:.2px}' +
      B + ' .y{display:none}' + B + ' [data-on="1"] .y{display:inline}' + B + ' [data-on="1"] .n{display:none}' +
      ':is(#usnTip,#usnNote){position:fixed;z-index:9500;width:max-content;max-width:min(280px,calc(100vw - 116px));box-sizing:border-box;border:1px solid rgba(244,201,93,.42);border-radius:9px;background:rgba(8,20,44,.95);color:#fbf4e2;font:500 13px/1.4 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif;word-break:keep-all;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s .18s}' +
      '#usnTip{padding:5px 10px;white-space:nowrap}#usnNote{padding:9px 14px;font-size:14px}' +
      ':is(#usnTip,#usnNote).on{opacity:1;visibility:visible;transition:opacity .18s ease,visibility 0s}' +
      '@media print{:is(#usnQuad,#usnTip,#usnNote){display:none!important}}';
  }
  function mapCss() {
    var I = ':not(#_#_#_#_)', M = 'html.usn-fold' + I;
    return 'html.unh.unh #usnQuad.usn-quad{position:absolute}html.unh.unh.ux-fs #usnQuad.usn-quad{position:fixed;z-index:9400}' +
      'html.unh.unh #usnQuad.usn-quad{transition:opacity .28s ease}' +
      'html:is(.ux-idle,.ux-idle3,.ux-idle-hold,.ov-idle)' + I + ' #usnQuad:not(:has(:focus-visible)){opacity:0;pointer-events:none}html:is(.ux-idle,.ux-idle3,.ux-idle-hold,.ov-idle)' + I + ' #usnQuad *{pointer-events:none}' +
      'html.ux-spot-on' + I + ' #usnQuad{z-index:auto}' +
      /* 자리를 옮긴 예전 버튼 */
      'html' + I + ' body :is(#mapCtrl,#mvAuto,#gFs,#fsClose2){display:none!important}' +
      /* 화면을 90도 돌리면 하단 바가 #gvFooter 밖으로 나와 감춰 둔 예전 단추가 되살아난다 */
      'html.ux-fs' + I + ' body #dock #bar > #gRot,html.mv2.ux-fs' + I + ' body #dock #bar > :is(#gOp,#gLang,#dockCollapseBtn,#docentBtn,#docentAllBtn,#docentReplayBtn,.ctl-sp,.zoomrow,#bigBtn,#wideBtn){display:none!important}' +
      'html.ux-fs.ux-lland' + I + ' body #legend.legend{right:auto!important;width:max-content!important;max-width:calc(100% - 270px)!important}' +
      /* 알약에 자막·단어집이 있는 화면에서는 하단 바의 같은 버튼을 감춘다 */
      'html.mv2:is(.mv-land,.mv-wide,.ux-fs)' + I + ' body #dock #bar > :is(#mvCap,#mvVoc){display:none!important}' +
      'html.mv2.mv-wide:not(.ux-fs)' + I + ' body #dock #bar > #docentRateBtn{margin-left:auto!important}html.mv2.mv-wide.mv-explore:not(.ux-fs)' + I + ' body #dock #bar > #uxAudioBtn{margin-left:auto!important}' +
      /* 낮은 화면에서 언어 창 위쪽이 잘리지 않게 창 안에서 굴린다 */
      'html' + I + ' body .gold-pop{max-height:calc(100dvh - 16px);overflow-y:auto;box-sizing:border-box}' +
      /* 상자 자리 비우기 */
      'html.mv2.mv-port:not(.ux-fs)' + I + ' body #legend.legend{right:106px!important;justify-content:flex-start}' +
      'html.mv2.mv-land:not(.ux-fs)' + I + ' body #legend.legend{max-width:calc(100% - 230px)!important}' +
      'html[data-unh^="ww"].mv2.mv-land:not(.ux-fs)' + I + ' body #legend.legend{right:106px!important}' + /* 1·2차 대전은 범례가 오른쪽 끝에 붙는다 */
      'html.ux-fs' + I + ' body #mapbox .wm{display:none!important}' + /* 전체화면의 출처 표시는 #fsWm 하나 */
      'html.mv2.mv-land.mv-watch' + I + ' body .wm-src[data-at="cam"]{bottom:32px}' + /* 자동 카메라 버튼이 비운 자리로 */
      'html.mv2.mv-explore:is(.mv-wide,.mv-land):not(.ux-fs)' + I + ' body #mvStops{padding-top:12px}' +
      'html.mv2.mv-explore:is(.mv-wide,.mv-land):not(.ux-fs)' + I + ' body #mvStops :is(.mv-k,h2){margin-right:92px}' +
      'html.mv2.mv-explore:is(.mv-wide,.mv-land):not(.ux-fs)' + I + ' body #mvStops h2{min-height:58px}' +
      'html.mv2.mv-explore.mv-wide:not(.ux-fs)' + I + ' body #mvStops{padding-top:64px}' +
      'html.mv2.mv-wide:not(.ux-fs)' + I + ' body #tgPill{padding:2px 4px;gap:2px}html.mv2.mv-wide:not(.ux-fs)' + I + ' body #tgPill .tg-grip{display:none!important}html.mv2.mv-wide:not(.ux-fs)' + I + ' body #tgPill .tgb{padding:0 7px!important;font-size:11.5px!important;gap:3px!important}' +
      'html.mv2.mv-quick' + I + ' body #mvQuick{margin-top:100px}' +
      '@media(max-width:559px) and (orientation:portrait){html.ux-fs:not(.ux-land)' + I + ' body #stagePick{top:152px}html.mv-sc.ux-fs:not(.ux-land):not(.usn-fold):not(.ux-tl-off)' + I + ' body #stagePick{top:308px}}' + /* 단계 탭은 알약·연표 아래 */
      '@media(max-width:559px){html.ux-fs' + I + ' body #tgPill{max-width:calc(100% - 118px)!important;gap:3px!important}html.ux-fs' + I + ' body #tgPill .tg-grip,html.ux-fs' + I + ' body #tgPill .tgb svg{display:none!important}html.ux-fs' + I + ' body #tgPill .tgb{padding:0 9px!important}}' +
      '@media(max-height:520px) and (orientation:landscape){html.mv-sc:not(.ux-fs):not(.usn-fold)' + I + ' body .board{padding-right:92px!important}}' +
      /* 칸 4: 연표·범례·제목·설명 열을 접고 지도를 넓힌다 */
      M + ' body :is(#steps,#legend,#timelinePanel,#tlSpacer,#mvInfo,#mvRail){display:none!important}' +
      M.replace('fold', 'fold:not(.ux-fs)') + ' body .side{display:none!important}' +
      M.replace('fold', 'fold:not(.ux-fs)') + ' body .board{grid-template-columns:minmax(0,1fr)!important}' +
      M.replace('fold', 'fold.mv2.mv-port:not(.mv-watch):not(.ux-fs)') + ' body{height:100dvh;overflow:hidden}' +
      M.replace('fold', 'fold.mv2.mv-port:not(.mv-watch):not(.ux-fs)') + ' body .app{padding-bottom:0!important}' +
      M.replace('fold', 'fold.mv2.mv-port:not(.mv-watch):not(.ux-fs)') + ' body #mapbox{height:calc(100dvh - var(--mvf))!important}' +
      M.replace('fold', 'fold:not(.mv2):not(.ux-fs)') + ' body .stage-col{padding-top:0!important}';
  }
  function css() {
    var s = 'html{--unh-wake:180ms}' + quadCss();
    if (isMap) {
      s += mapCss();
      s += 'html.unh-waking:not(.ux-idle):not(.ux-idle3):not(.ux-idle-hold) body :is(' + MAP_FADE + '){transition-duration:var(--unh-wake)!important;transition-delay:0s!important}';
      Object.keys(MAP_BUTTONS).forEach(function (k) {
        /* #_ 네 번: 지도 쪽 display 규칙(!important)보다 항상 앞서게 하는 자리표시 */
        s += 'html[data-unh-off~="' + k + '"] body :is(' + MAP_BUTTONS[k] + ',#_#_#_#_){display:none!important}';
      });
    } else if (page) {
      var f = ':is(' + page.fade + ',#uwb .uwb-box)', S = 'html[data-unh-sub="bottom"][data-unh="';
      s += 'html.unh body ' + f + '{transition:opacity var(--unh-wake) ease}' +
        'html.unh.unh-idle body ' + f + '{opacity:0!important;pointer-events:none!important;transition:opacity .5s ease}' + /* visibility 는 건드리지 않는다: 키보드 초점이 살아 있어야 다음 키에 바로 이어진다 */
        'html.unh.unh-idle body ' + f + ' *{pointer-events:none!important}' +
        /* 예전에 페이지마다 따로 돌던 반투명 처리는 쓰지 않는다 */
        'html.unh:not(.unh-idle) :is(.idle,body.idle) :is(header,footer),html.unh.idle:not(.unh-idle) :is(header,footer){opacity:1}' +
        'html.unh-nocap body :is(' + page.cap + '){display:none!important}' +
        /* 칸으로 옮긴 현장음 버튼 */
        'html.unh.unh-q body :is(' + page.audio + '){display:none!important}' +
        '#usnWm{position:fixed;z-index:29;right:max(18px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));font:600 11.5px/14px system-ui,-apple-system,sans-serif;letter-spacing:.01em;color:#f4c95d;opacity:.82;text-shadow:0 0 5px rgba(3,8,18,.9),0 1px 2px rgba(3,8,18,.9);pointer-events:none;-webkit-user-select:none;user-select:none}' +
        '@media(min-width:1000px) and (min-height:561px){#usnWm{right:max(28px,env(safe-area-inset-right));bottom:10px;font-size:13px;line-height:16px}}' +
        '@media print{#usnWm{display:none}}';
      if (name === 'chibi-battle-3d') s += '@media(max-height:560px) and (orientation:landscape){#usnWm{bottom:2px;font-size:10.5px;line-height:12px}}'; /* 재생 막대 아래 장면 이름과 겹치지 않게 */
      /* 설명 카드를 가로 화면에서도 아래에 붙인다. --h 는 페이지가 글 분량에 맞춰 정하는 카드 높이 */
      if (name !== 'chibi-battle-3d') s += '@media(min-width:761px){html[data-unh-sub="bottom"] body #card{top:auto;translate:0 calc(100% - var(--h,100%));bottom:104px}}' +
        '@media(min-width:761px) and (max-height:700px){html[data-unh-sub="bottom"] body #card{bottom:80px;max-height:calc(100dvh - 148px)}}';
    } else if (isMuseum) {
      /* '충돌에서 인류까지'에 따로 있던 3.5초 반투명 처리도 공용 시간에 맞춘다 */
      s += 'html:not(.unh-idle) .idle :is(header,footer),html.idle:not(.unh-idle) :is(header,footer){opacity:1}' +
        'html.unh.unh #uwb .uwb-box.usn-quad{opacity:1;transition:opacity var(--unh-wake) ease}html.unh.unh.unh-idle #uwb .uwb-box.usn-quad:not(:has(:focus-visible,[aria-expanded="true"])){opacity:0;pointer-events:none;transition:opacity .6s ease}html.unh-idle #uwb .uwb-box.usn-quad *{pointer-events:none}' +
        'html.unh.unh-q[data-unh="naval-battles-12-3d"] body footer #snd,html.unh.unh-q[data-unh="earth-time-machine-3d"] body #top #snd{display:none!important}';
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
    buildPage(); buildMap(); buildMark();
    if (page) arm();
    try { window.dispatchEvent(new Event('usannote:hud-config')); } catch (e) {}
  }
  function load() {
    return fetch(CONFIG_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { apply(j); api.loaded = true; })
      .catch(function () { apply(DEFAULTS); });
  }

  var api = window.UsannoteHUD = { version: '2.0', config: cfg, loaded: false, fadeMs: fadeMs, isIdle: isIdle, reload: load,
    /* 2부(박물관)가 함께 쓰는 것 */
    button: button, adopt: adopt, label: label, gate: gate, toast: toast, handheld: handheld };
  if (!isMap && !isMuseum && !page) return;
  root.classList.add('unh');
  root.setAttribute('data-unh', name);
  var st = doc.createElement('style'); st.id = 'usnHudCss'; st.textContent = css(); doc.head.appendChild(st);
  if (!isMuseum) watchWake();
  if (page && !clean) watchPage();
  if (page && page.slot) watchSlot();
  if (isMap) watchVoice();
  if (doc.body) load(); else doc.addEventListener('DOMContentLoaded', load);
})();

/* ═════════════ 2부. 3D 명작관(museum/) 7편 ═════════════
   버튼 4개(화면 회전 · 전체화면 · 소리 · 자막)는 1부의 우측 상단 상자에 들어간다

   음성:  assets/audio/museum/<slug>/<lang>.mp3 를 올리면 코드 수정 없이 바로 켜진다.
          slug = HTML 파일 이름(확장자 제외), lang = ko · en · ja · zh-TW · zh-CN
          다른 주소를 쓰려면 MuseumHud.audioTracks = { ko: '주소', en: '주소' }
          녹음 파일만 재생한다. 브라우저 음성 합성은 쓰지 않는다.
          지금은 0바이트 자리표시 파일이라 "음성 준비 중"이 나온다. 같은 이름의 완성 MP3 로 덮어쓰면 된다.
          현장음이 있는 편(snd)은 같은 칸이 그 현장음을 켜고 끈다. 해설 MP3 가 있으면 함께 나온다.
   자막:  각 편 화면에 이미 있는 5개국어 해설을 읽어 1~2줄로 나눠 보여 준다(자막 원고를 따로 두지 않음).
          켜져 있는 동안 화면 요소 전체를 자막 띠 높이만큼 올려 겹침을 막고, 3D 캔버스는 띠 뒤까지 그대로 그린다.
   ?clean=1(영상 촬영용 화면)에서는 아무것도 넣지 않는다. */
(function () {
  'use strict';
  if (window.MuseumHud || !window.UsannoteHUD) return;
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
    vOn:   ['소리 켜기', 'Turn sound on', '音声をオン', '開啟聲音', '打开声音'],
    vOff:  ['소리 끄기', 'Turn sound off', '音声をオフ', '關閉聲音', '关闭声音'],
    cOn:   ['자막 켜기', 'Turn on subtitles', '字幕をオン', '開啟字幕', '打开字幕'],
    cOff:  ['자막 끄기', 'Turn off subtitles', '字幕をオフ', '關閉字幕', '关闭字幕'],
    sayL:  ['기기를 가로로 돌려 주세요', 'Please turn your device sideways', '端末を横向きにしてください', '請將裝置轉為橫向', '请把设备横过来'],
    sayP:  ['기기를 세로로 돌려 주세요', 'Please turn your device upright', '端末を縦向きにしてください', '請將裝置轉為直向', '请把设备竖过来'],
    sayV:  ['음성 준비 중', 'Narration coming soon', '音声は準備中です', '語音準備中', '语音准备中'],
    sayPc: ['화면 회전은 휴대폰과 태블릿에서 쓸 수 있습니다', 'Screen rotation works on phones and tablets', '画面の回転はスマートフォンとタブレットで使えます', '畫面旋轉適用於手機與平板', '屏幕旋转适用于手机和平板'],
    sayIm: ['화면에 꽉 차게 맞췄습니다', 'Fitted to the full screen', '画面いっぱいに合わせました', '已填滿整個畫面', '已铺满整个画面']
  };

  /* ── 편별 설정 ──
     snd  : 페이지가 이미 가진 현장음 버튼(소리 칸이 대신 누른다)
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
      snd: '#snd',
      cap: [{ of: ['#cap'] }, { of: ['#cv1', '#cv2'] }, { of: ['#ch'] }],
      hide: '#cap',
      fix: '@media(max-height:480px) and (min-aspect-ratio:1/1){#uw{top:36px;left:12px;padding:4px 8px}}'
    },
    'impact-to-humans-3d': {
      cap: [{ of: ['#cap'] }, { of: ['#t1', '#t2'] }, { of: ['#ch'] }],
      hide: '#cap'
    },
    'naval-battles-12-3d': {
      snd: '#snd',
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
  /* 새 편은 페이지가 스스로 자막 정보를 준다: window.USANNOTE_HUD_PAGE = { cap, hide, trim, fix, snd } */
  var P = PAGES[SLUG] || window.USANNOTE_HUD_PAGE || { cap: [] };

  /* ── 상태 ── */
  var li = 0, cc = false, voice = false, immersive = false, idleT = 0;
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
    '#s{position:fixed;left:0;right:0;bottom:0;display:none;align-items:center;justify-content:center;text-align:center;border-top:1px solid rgba(244,201,93,.55);background:rgba(8,20,44,.82);color:#fbf4e2;pointer-events:none;padding:0 max(14px,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(14px,env(safe-area-inset-left))}' +
    '#s.on{display:flex}' +
    '#s span{display:block;max-width:46em;font-weight:500;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;transition:opacity .16s ease}' +
    '#r:lang(ja) #s span,#r:lang(zh) #s span{word-break:normal;line-break:strict}' +
    '#s span.x{opacity:0}' +
    '@media print{#r{display:none}}' +
    '@media(prefers-reduced-motion:reduce){#s span{transition-duration:.01s}}' +
    '</style><div id="r"><div id="s"><span></span></div></div>';
  var $ = function (q) { return R.querySelector(q); };
  var root = $('#r'), sub = $('#s'), line = $('#s span');
  var btn = { ro: HUD.button('ro'), fs: HUD.button('fs'), vo: HUD.button('au'), cc: HUD.button('cc') };
  var toast = HUD.toast;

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

  function seen(e) {
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    var c = getComputedStyle(e);
    if (c.visibility === 'hidden' || c.display === 'none') return null;
    var r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= V) return null;
    return r;
  }

  /* ── 5초 뒤 사라지고 누르면 0.18초 만에 돌아오기 ── */
  function sleep() {
    /* 언어·설정 목록이나 단어장 창이 열려 있는 동안에는 숨기지 않는다 */
    if (D.querySelector('#uwb .uwb-pop:not([hidden]),dialog[open]')) { wake(); return; }
    H.classList.add('unh-idle');
    var a = D.activeElement; if (a && a.closest && a.closest('.usn-quad')) a.blur();
  }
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
    if (!HUD.handheld()) return toast(t('sayPc'));
    if (!so || !so.lock) return ask();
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
    return [new URL('audio/museum/' + SLUG + '/' + l + '.mp3', ME).href];
  }
  function playVoice(quiet) {
    var list = sources(li), key = li + '|' + list[0], n = 0;
    if (!au) {
      au = new Audio(); au.preload = 'none';
      au.addEventListener('ended', function () { voice = false; auKey = ''; paint(); });
    }
    voice = true; paint();
    if (auKey === key) { au.play().catch(function () { stopVoice(); }); return; }
    auKey = key;
    (function next() {
      if (n >= list.length) { stopVoice(); auKey = ''; if (!quiet) toast(t('sayV')); return; }
      au.src = list[n++];
      au.play().catch(function (e) {
        if (auKey !== key || !voice || (e && e.name === 'AbortError')) return;
        next();
      });
    })();
  }
  /* 소리 칸: 페이지가 가진 현장음이 있으면 그 버튼을 대신 누르고, 해설 MP3 가 있으면 함께 켠다 */
  var own = P.snd ? D.querySelector(P.snd) : null;
  function ownOn() { return !!own && (own.getAttribute('aria-pressed') === 'true' || own.getAttribute('data-on') === '1'); }
  function toggleVoice() {
    if (!own) { if (voice) stopVoice(); else playVoice(); return; }
    var on = ownOn(); own.click();
    if (on || voice) stopVoice(); else playVoice(true);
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
    paint(); layout(); kick(); tickCap(true);
  }

  /* ── 버튼 그림과 이름 ── */
  function paint() {
    var f = !!fsEl() || immersive, on = voice || ownOn();
    root.lang = LANGS[li];
    HUD.label(btn.ro, t(landscape() ? 'toP' : 'toL'));
    btn.fs.dataset.on = f ? 1 : 0; HUD.label(btn.fs, t(f ? 'fsOff' : 'fsOn'));
    btn.vo.dataset.on = on ? 1 : 0; btn.vo.setAttribute('aria-pressed', on); HUD.label(btn.vo, t(on ? 'vOff' : 'vOn'));
    btn.cc.setAttribute('aria-pressed', cc); HUD.label(btn.cc, t(cc ? 'cOff' : 'cOn'));
  }
  function relang() {
    var n = readLang();
    if (n === li) return;
    li = n; paint(); layout(); tickCap(true);
    if (voice) playVoice();
  }

  /* ── 연결 ── */
  var act = { fs: toggleFs, ro: rotate, vo: toggleVoice, cc: function () { setCc(!cc); } };
  Object.keys(btn).forEach(function (k) { btn[k].addEventListener('click', act[k]); });
  /* 큰 파일이라 load 를 기다리지 않고 상자부터 채운다 */
  var box = D.querySelector('#uwb .uwb-box');
  if (box) { li = readLang(); paint(); HUD.adopt(box, [btn.ro, btn.fs], [btn.vo, btn.cc]); }
  if (own) new MutationObserver(paint).observe(own, { attributes: true, attributeFilter: ['aria-pressed', 'data-on'] });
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
    version: '2.0', slug: SLUG,
    get audioTracks() { return tracks; },
    set audioTracks(v) { tracks = v || {}; auKey = ''; if (voice) playVoice(); }
  };

  /* 공용 설정: 보여 줄 버튼, 숨김 시간 */
  function configure() {
    HUD.gate({ rotate: btn.ro, fullscreen: btn.fs, audio: btn.vo, cc: btn.cc });
    if (cc && HUD.config.buttons.indexOf('cc') < 0) setCc(false, true);
    wake();
  }

  function start() {
    li = readLang();
    if (!box) return;
    D.head.appendChild(css); H.appendChild(host);
    if (window.audioTracks) tracks = window.audioTracks;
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
