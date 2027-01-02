/* 우산노트 공용 HUD v2.3 (2027-01-01: 등반의 역사 3D 등록)
   지도 9편 · museum/ 12편 · specials/ 4편이 함께 쓰는 단일 스크립트. 설정은 assets/hud-config.json 한 곳에서만 바꾼다.

   fadeOutMs             조작이 없을 때 조작 막대를 숨기기까지의 시간(ms). 0 = 숨기지 않음
   wakeTransitionMs      화면을 한 번 탭했을 때 조작 막대가 돌아오는 시간(ms)
   fadeTransitionMs      숨을 때 걸리는 시간(ms). 900~1200 을 권한다
   fadeEasing            숨을 때의 속도 곡선
   subtitlePosition      "bottom" = 자막·설명을 가로·세로 모두 아래쪽에 고정 (다른 값이면 스페셜 설명 카드만 원래 자리로)
   buttons               보여 줄 공용 버튼. 이름을 빼면 전편에서 그 버튼이 사라진다
   allowSpeechSynthesis  false = 브라우저 기계음(speechSynthesis) 차단

   설정 파일을 읽지 못하면 아래 DEFAULTS 로 움직인다.
   1부 공통(설정·기계음 차단·2×2 조작 상자·화면 잠금·지도 연결·스페셜 4편)  2부 박물관 버튼과 자막 띠(옛 assets/museum-hud.js 를 합침)

   2×2 조작 상자: 공용 셸(assets/shell)이 있는 편에서는 띄우지 않는다. 네 칸은 모두 오른쪽 위 ⚙ 패널 안에 있다. 셸이 없는 쪽에서만 아래 모양으로 나온다
     [ 세로 전체화면 | 가로 전체화면 ]      fullscreen | rotate
     [ ▲/▾ 패널     | 화면 잠금     ]      panel      | lock
   스페셜은 #usnHud, 박물관은 섀도 DOM 안의 #b 다. 크기·선·색은 둘이 같다.
   스페셜과 박물관의 자리는 다른 요소와 겹치지 않으면서 오른쪽 아래에 가장 가까운 곳(box.seat)이다.
   화면 잠금(UsannoteHUD.lock)은 25편이 이 파일의 것 하나를 함께 쓴다.
   지도는 이미 있는 버튼·자막·자동 숨김을 그대로 쓰고 시간과 표시 여부만 여기서 받는다.
   명작관·스페셜의 버튼은 오른쪽 위 4×2 박스 둘째 줄(assets/usannote-wordbook.js)도 부른다. 상태와 동작을 내준다: UsannoteHUD.tools
   지도 ⚙ 설정에서 방문자가 직접 고른 자동 숨김 시간이 있으면 그 기기에서는 그 값이 먼저다. */
(function () {
  'use strict';
  if (window.UsannoteHUD) return;

  var doc = document, root = doc.documentElement;
  var DEFAULTS = {
    fadeOutMs: 5000, wakeTransitionMs: 180, fadeTransitionMs: 1050, fadeEasing: 'cubic-bezier(0.22,1,0.36,1)', subtitlePosition: 'bottom',
    buttons: ['fullscreen', 'rotate', 'panel', 'lock', 'audio', 'cc'], allowSpeechSynthesis: false
  };
  var cfg = assign({}, DEFAULTS);
  var CONFIG_URL = new URL('hud-config.json', (doc.currentScript && doc.currentScript.src) || new URL('/assets/usannote-hud.js', location.href)).href;

  /* 스페셜 4편과 번외 01. land: 1 = 화면 방향을 잠글 수 없는 기기(아이폰 등)에서도 지도 9편처럼 화면을 90도 돌려 가로로 보여 준다(html.ux-land). 그 편의 배치가 html.ux-land 를 따라야 켤 수 있다
     fade: 숨길 조작 요소 · cap: 설명(자막) = 2×2 상자의 ▲ 가 접는 패널 · audio: 페이지가 이미 가진 소리 버튼(합성 배경음은 2027-01-02 에 모두 없앴다. 없으면 낭독만 쓴다)
     nobox: 1 = 오른쪽 아래 2×2 상자를 띄우지 않는다(화면을 통째로 돌리는 번외 01 은 배치를 아직 맞추지 않았다)
     slot: 낭독 MP3 폴더. specials/<slot>/audio/<ko|en|ja|zh-tw|zh-cn>/ch01.mp3 … 가 실제 파일이면 [낭독] 버튼이 저절로 나타난다.
     지금은 0바이트 자리표시 파일이라 숨어 있다(404 도 나지 않는다). 같은 이름의 완성 MP3 로 덮어쓰면 끝이고 코드는 고치지 않는다 */
  var PAGES = {
    '20000-leagues-3d':      { fade: 'header,footer', cap: '#card', slot: 'nautilus' },
    'chibi-battle-3d':       { fade: 'header,footer,#reset', cap: '#card', slot: 'chibi' },
    'divine-comedy-3d':      { fade: 'header,footer', cap: '#card', slot: 'comedy' },
    'journey-to-the-west-3d':{ fade: 'header,footer', cap: '#card', slot: 'journey' },
    'stardust-3d':           { fade: 'header,footer', cap: '#cap', audio: '#snd', land: 1, nobox: 1 },
    'mountaineering-3d':     { fade: 'header,footer', cap: '#cap', audio: '#snd' }
  };
  var MAP_BUTTONS = {
    fullscreen: '.usn-cells [data-k=port]', rotate: '.usn-cells [data-k=wide]',
    audio: '#uxAudioBtn,#uxAudioFs,#uxFoldAudio', cc: '#tgCap,#mvCap,.usn-opts [data-o=cap]'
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

  /* ═════ 2×2 조작 상자 (전편 공통) ═════ */
  var SV = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"';
  var FRAME = '<path d="M3 8.2V3h5M21 8.2V3h-5M3 15.8v5.2h5M21 15.8v5.2h-5"/>';
  var ICON = { /* 앞의 셋은 지도에 있던 [세로 | 가로 | ▲] 그림 그대로 */
    port: SV + '>' + FRAME + '<rect x="8.8" y="5.2" width="6.4" height="13.6" rx="1.8"/><path d="M10.8 16.2h2.4"/></svg>',
    land: SV + '>' + FRAME + '<rect x="5.2" y="8.8" width="13.6" height="6.4" rx="1.8"/><path d="M16.2 10.8v2.4"/></svg>',
    panel: SV + ' class="u-on u-f"><path d="M5.4 8.2h13.2L12 16.6z"/></svg>' + SV + ' class="u-off u-f"><path d="M5.4 15.8h13.2L12 7.4z"/></svg>',
    lock: SV + '><rect x="5" y="10.6" width="14" height="9.8" rx="2.2"/><path d="M8.2 10.600V7.800a3.800 3.800 0 0 1 7.600 0v2.800M12 14.400v2.200"/></svg>'
  };
  var TX = {
    ko: { none: '음성 준비 중', bar: '화면 조작', fullscreen: '전체화면', rotate: '화면 회전', audio: '소리', cc: '설명 자막', port: '세로 전체화면', portX: '세로 전체화면 끝내기', land: '가로 전체화면', landX: '가로 전체화면 끝내기', panel: '패널 펼치기', panelX: '패널 접기', lock: '화면 잠금', free: '해제', freeL: '화면 잠금 해제', locked: '화면을 잠갔습니다. [해제]를 누르면 풀립니다.', turn: '이 기기에서는 자동 회전이 되지 않습니다. 휴대폰을 직접 돌려 주세요.', nofs: '이 브라우저는 전체화면을 지원하지 않아 조작 단추만 숨깁니다. 화면을 누르면 돌아옵니다.' },
    en: { none: 'Narration coming soon', bar: 'View controls', fullscreen: 'Full screen', rotate: 'Rotate screen', audio: 'Sound', cc: 'Captions', port: 'Portrait full screen', portX: 'Exit portrait full screen', land: 'Landscape full screen', landX: 'Exit landscape full screen', panel: 'Show panel', panelX: 'Hide panel', lock: 'Lock screen', free: 'Unlock', freeL: 'Unlock screen', locked: 'Screen locked. Tap [Unlock] to release it.', turn: 'This device cannot rotate the screen for you. Please turn your phone.', nofs: 'This browser has no full screen, so the controls are hidden instead. Tap to bring them back.' },
    ja: { none: '音声は準備中です', bar: '画面の操作', fullscreen: '全画面', rotate: '画面の回転', audio: '音', cc: '字幕', port: '縦の全画面', portX: '縦の全画面を終了', land: '横の全画面', landX: '横の全画面を終了', panel: 'パネルを開く', panelX: 'パネルを閉じる', lock: '画面ロック', free: '解除', freeL: '画面ロックを解除', locked: '画面をロックしました。[解除]を押すと戻ります。', turn: 'この端末では自動で回転できません。本体を回してください。', nofs: 'このブラウザーは全画面に対応していないため、操作ボタンだけを隠します。画面を押すと戻ります。' },
    'zh-tw': { none: '語音準備中', bar: '畫面操作', fullscreen: '全螢幕', rotate: '旋轉畫面', audio: '聲音', cc: '字幕', port: '直向全螢幕', portX: '結束直向全螢幕', land: '橫向全螢幕', landX: '結束橫向全螢幕', panel: '展開面板', panelX: '收合面板', lock: '鎖定畫面', free: '解鎖', freeL: '解除畫面鎖定', locked: '畫面已鎖定。點一下[解鎖]即可解除。', turn: '此裝置無法自動旋轉，請直接轉動手機。', nofs: '此瀏覽器不支援全螢幕，因此只隱藏操作按鈕。點一下畫面即可恢復。' },
    'zh-cn': { none: '语音准备中', bar: '画面操作', fullscreen: '全屏', rotate: '旋转画面', audio: '声音', cc: '字幕', port: '竖屏全屏', portX: '退出竖屏全屏', land: '横屏全屏', landX: '退出横屏全屏', panel: '展开面板', panelX: '收起面板', lock: '锁定画面', free: '解锁', freeL: '解除画面锁定', locked: '画面已锁定。点一下[解锁]即可解除。', turn: '此设备无法自动旋转，请直接转动手机。', nofs: '此浏览器不支持全屏，因此只隐藏操作按钮。点一下画面即可恢复。' }
  };
  function tx() {
    var l = (root.lang || 'ko').toLowerCase();
    if (/^zh/.test(l)) return TX[/tw|hk|hant/.test(l) ? 'zh-tw' : 'zh-cn'];
    return TX[l.slice(0, 2)] || TX.en;
  }
  function fsEl() { return doc.fullscreenElement || doc.webkitFullscreenElement; }
  function canFs() { return !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled); }
  function enterFs() { var f = root.requestFullscreen || root.webkitRequestFullscreen; return f ? Promise.resolve(f.call(root)) : Promise.reject(); }
  function isLand() { return innerWidth > innerHeight; }
  /* 상자 색: 공용 셸(assets/shell/usn-shell.css)의 캡슐과 같은 딥 네이비 · 얇은 골드 테두리 · 활성 골드. 셸이 없는 쪽에서는 뒤의 값 */
  var LOOK = 'border:1px solid var(--usn-line,rgba(201,164,84,.3));border-radius:13px;background:var(--usn-navy,rgba(11,21,38,.86));color:var(--usn-ink,#d9d3c4)';
  var GOLD = 'var(--usn-gold2,#e6cc92)', CELL_ON = 'background:rgba(201,164,84,.2);color:' + GOLD;

  function imp(css) { return css.replace(/;|$/g, '!important;'); }

  /* 지도 상자(.usn-quad)와 같은 크기: 40px 칸 = 82px 정사각형, 낮은 화면은 36px 칸 = 74px */
  function cell(h) { return h <= 520 || innerWidth <= 360 ? 36 : 40; }
  /* 네 칸 사이의 가는 십자 선 */
  function cross(b) { return b + ':nth-child(odd){border-right:1px solid var(--usn-line,rgba(201,164,84,.3))}' + b + ':nth-child(-n+2){border-bottom:1px solid var(--usn-line,rgba(201,164,84,.3))}'; }
  /* 자리 찾기: 막는 것이 없는 자리 가운데 오른손 엄지에 가장 가까운 곳. 오른쪽 끝에서 멀어진 만큼 + 바닥에서 높아진 만큼(0.6배)이 가장 작은 자리다.
     area [왼,위,오,아래] · shapes [{ w, h }] · obs [[왼,위,오,아래]] · gap 간격 · min 더 왼쪽으로는 가지 않는 선 · top 이면 위쪽 구석부터 */
  function seat(area, shapes, obs, gap, min, top) {
    var best = null, low = Infinity;
    for (var x = area[2]; x >= min && area[2] - x < low; x -= 6) for (var i = 0; i < shapes.length; i++) {
      var w = shapes[i].w, h = shapes[i].h, l = x - w, y = top ? area[1] : area[3] - h, n = 0;
      if (l < min) continue;
      for (; n < 60 && y >= area[1] && y + h <= area[3]; n++) {
        var hit = null;
        for (var k = 0; k < obs.length && !hit; k++) { var o = obs[k]; if (l < o[2] + gap && x > o[0] - gap && y < o[3] + gap && y + h > o[1] - gap) hit = o; }
        if (!hit) {
          var cost = area[2] - x + .6 * (top ? y - area[1] : area[3] - h - y);
          if (cost < low) { low = cost; best = { x: l, y: y, shape: shapes[i], cost: cost }; }
          break;
        }
        y = top ? hit[3] + gap : hit[1] - gap - h;
      }
    }
    return best;
  }
  /* 지금 자리(kept)를 지키되, 훨씬 나은 자리(best)가 1.5초 넘게 비어 있으면 옮긴다. 시작 제목을 피해 잡은 자리가 그대로 굳지 않게 한다 */
  var usedAt = -1e9;
  function used() { usedAt = Date.now(); }
  function steady(memo, area, kept, best) {
    if (!kept) { memo.at = 0; return best; }
    if (Date.now() - usedAt < 6000) { memo.at = 0; return kept; } /* 방금 누른 상자가 손가락 밑에서 달아나지 않게 */
    var cost = area[2] - kept.x - kept.shape.w + .6 * (area[3] - kept.y - kept.shape.h);
    if (!best || cost - best.cost < 60) { memo.at = 0; return kept; }
    var id = best.x + ',' + best.y;
    if (!memo.at || memo.id !== id) { memo.id = id; memo.at = Date.now(); }
    if (Date.now() - memo.at < 1500) return kept;
    memo.at = 0; return best;
  }
  /* 노치·홈 막대 여백(px) */
  var probe = null;
  function safe() {
    if (!probe) { probe = doc.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; root.appendChild(probe); }
    var c = getComputedStyle(probe);
    return { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0 };
  }
  /* 공용 셸의 캡슐 · 거리 칩 · 서명. 자동 숨김 때 visibility 로 사라지지만 곧 돌아오므로 늘 자리를 비워 둔다 */
  function shell(only) {
    return [].map.call(doc.querySelectorAll(only || '#usnRoot .usn-cap,#usnRoot .usn-src,#usnRoot .usn-wm'), function (e) { var r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? [r.left, r.top, r.right, r.bottom] : null; }).filter(Boolean);
  }
  /* 조작 요소가 모두 숨은 동안에는 셸이 서명을 아래로 내린다. 그때의 자리에 맞춰 상자를 옮기지 않는다 */
  function asleep() { return ['usn-hide', 'usn-quiet', 'ux-idle', 'ux-idle3', 'ux-idle-hold', 'unh-idle'].some(function (c) { return root.classList.contains(c); }); }
  /* 로딩 화면이 걷히고 화면 크기가 정해질 때까지, 그리고 그 뒤 2.5초는 자리를 붙들지 않고 매번 가장 좋은 곳을 다시 고른다 */
  var settleTo = Date.now() + 2500, settleKey = '';
  function settling() {
    var k = innerWidth + 'x' + innerHeight, now = Date.now();
    if (k !== settleKey || doc.getElementById('usLoader') || root.classList.contains('us-boot')) { settleKey = k; settleTo = now + 2500; }
    return now < settleTo;
  }
  /* 화면에 놓인 요소의 네모들. 자동 숨김으로 흐려진 것도 곧 돌아오므로 자리를 비워 둔다 */
  function rects(sel, skip) {
    return [].map.call(doc.querySelectorAll(sel), function (e) {
      if (skip && (skip === e || skip.contains(e))) return null;
      if (e.checkVisibility ? !e.checkVisibility({ visibilityProperty: true }) : !e.offsetWidth) return null;
      var r = e.getBoundingClientRect();
      return r.width > 2 && r.height > 2 ? [r.left, r.top, r.right, r.bottom] : null;
    }).filter(Boolean);
  }
  /* [세로 전체화면][가로 전체화면]: 같은 방향으로 이미 전체화면이면 끝내고, 아니면 전체화면 → 그 방향으로 회전.
     h = { on(), enter(), leave(), say() } — 회전할 수 없는 기기에서는 say() 로 직접 돌려 달라고 알린다 */
  function screenTo(want, h) {
    var on = h.on(), touch = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0;
    if (on && (!touch || isLand() === (want === 'land'))) return h.leave();
    Promise.resolve(on ? true : h.enter()).then(function (ok) {
      if (!touch || ok === false) return;
      var o = screen.orientation, ask = function () { if (isLand() !== (want === 'land')) h.say(want); };
      if (!o || !o.lock) return ask();
      return Promise.resolve(o.lock(want === 'land' ? 'landscape' : 'portrait')).catch(ask);
    }).catch(function () {});
  }

  /* ═════ 화면 잠금 (전편 공통) ═════
     켜면 투명한 막이 화면 전체를 덮어 끌기·두 손가락 확대·휠·잘못 닿은 터치를 모두 막는다. 재생·음성·자막·카메라는 건드리지 않는다.
     남는 것은 구석의 [해제] 칩 하나. 한 번 누르거나 0.6초 누르고 있으면 풀린다(키보드는 Esc).
     스크립트가 만든 클릭(자동 장면 넘김)은 사용자의 터치가 아니므로 그대로 통과시킨다 */
  var lock = (function () {
    var on = false, host = null, R = null, chip = null, msg = null, hold = 0, press = null, hotT = 0, msgT = 0, quietTo = 0, back = null, HOLD_MS = 600;
    function q(s) { return R.querySelector(s); }
    function build() {
      host = doc.createElement('div'); host.id = 'usnLock';
      host.style.cssText = 'all:initial;position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483600;display:none;touch-action:none';
      R = host.attachShadow({ mode: 'open' });
      R.innerHTML = '<style>*{box-sizing:border-box;margin:0}#w{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
        '#k{all:unset;box-sizing:border-box;position:absolute;display:flex;align-items:center;gap:6px;height:40px;padding:0 13px 0 10px;overflow:hidden;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;' + LOOK + ';opacity:.62;font:600 13px/1 system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif;white-space:nowrap;transition:opacity .25s,border-color .25s}' +
        '#k svg{position:relative;width:17px;height:17px;fill:none;stroke:' + GOLD + ';stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#k span{position:relative}' +
        '#k::before{content:"";position:absolute;inset:0;background:' + GOLD + ';opacity:.32;transform:scaleX(0);transform-origin:0 50%}' +
        '#k.press::before{transform:none;transition:transform ' + HOLD_MS + 'ms linear}#k:is(.hot,.press,:focus-visible){opacity:1;border-color:' + GOLD + '}#k:focus-visible{outline:2px solid ' + GOLD + ';outline-offset:2px}' +
        '@media(hover:hover){#k:hover{opacity:1}}' +
        '#m{position:absolute;max-width:min(300px,calc(100% - 24px));padding:9px 13px;' + LOOK + ';font:500 13.5px/1.45 system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif;word-break:keep-all;pointer-events:none;opacity:0;transition:opacity .25s}#m.on{opacity:1}' +
        '@media print{#w{display:none}}</style><div id="w"><button id="k" type="button">' + ICON.lock + '<span></span></button><div id="m" role="status"></div></div>';
      chip = q('#k'); msg = q('#m'); root.appendChild(host);
      chip.addEventListener('click', function (e) { if (!e.detail) set(false); }); /* 화면 낭독기·키보드 */
    }
    function words() { var t = tx(); q('span').textContent = t.free; chip.setAttribute('aria-label', t.freeL); chip.title = t.freeL; }
    function put() {
      if (!on) return;
      var w = q('#w'), st = stage(), s = st ? { t: 0, r: 0 } : safe();
      w.style.cssText = st ? 'width:' + st.w + 'px;height:' + st.h + 'px;transform:' + st.css + ';transform-origin:0 0' : '';
      var W = st ? st.w : innerWidth, H = st ? st.h : innerHeight, cw = chip.offsetWidth, p = api.lockSpot && api.lockSpot(cw, 40);
      if (!p) p = { x: W - Math.max(10, s.r) - cw, y: Math.max(8, s.t) };
      chip.style.left = p.x + 'px'; chip.style.top = p.y + 'px';
      msg.style.right = Math.max(12, W - p.x - cw) + 'px'; msg.style.top = Math.min(p.y + 48, H - 60) + 'px';
    }
    function hot() { chip.classList.add('hot'); clearTimeout(hotT); hotT = setTimeout(function () { chip.classList.remove('hot'); }, 1400); }
    function set(v) {
      v = !!v; if (v === on) return;
      if (!host) build();
      on = v; clearTimeout(hold); press = null; chip.classList.remove('press');
        root.classList.toggle('usn-lock', on);
      host.style.display = on ? 'block' : 'none';
      if (on) {
        back = doc.activeElement; words(); put(); hot();
        msg.textContent = tx().locked; msg.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(function () { msg.classList.remove('on'); }, 2600);
        try { chip.focus({ preventScroll: true, focusVisible: false }); } catch (e) {}
      } else {
        quietTo = Date.now() + 350; /* 풀린 직후 같은 손가락이 만든 클릭이 뒤의 지도에 닿지 않게 */
        try { if (back && back !== doc.body && back.focus) back.focus({ preventScroll: true, focusVisible: false }); else chip.blur(); } catch (e) {}
        back = null;
      }
      try { dispatchEvent(new CustomEvent('usannote:lock', { detail: { on: on } })); } catch (e) {}
    }
    function mine(e) { return e.target === host; }
    function guard(e) {
      if (!e.isTrusted) return;
      var t = e.type, end = /up$|end$|cancel$/.test(t);
      if (!on) {
        if (Date.now() < quietTo && /^(click|dblclick|mouseup|touchend)$/.test(t) && !(e.target.closest && e.target.closest('.usn-gear,.usn-morph,#usnHud,#museum-hud'))) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
        return;
      }
      if (end && !mine(e)) return; /* 잠그기 전에 시작한 손가락은 정상적으로 끝나게 둔다 */
      if (t === 'click' && mine(e) && !e.detail) return;
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
      var hit = mine(e) && (e.composedPath ? e.composedPath().indexOf(chip) >= 0 : false);
      if (t === 'pointerdown') {
        if (hit && !press) {
          press = { id: e.pointerId }; chip.classList.add('press');
          clearTimeout(hold); hold = setTimeout(function () { set(false); }, HOLD_MS);
        } else if (!hit) hot(); /* 빈 곳을 누르면 칩이 잠깐 밝아져 위치를 알려 준다 */
      } else if (press && e.pointerId === press.id && end) {
        clearTimeout(hold); press = null; chip.classList.remove('press');
        var r = chip.getBoundingClientRect(), g = 12;
        if (t === 'pointerup' && e.clientX > r.left - g && e.clientX < r.right + g && e.clientY > r.top - g && e.clientY < r.bottom + g) set(false);
      }
    }
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel', 'gesturestart', 'gesturechange', 'gestureend', 'dragstart'].forEach(function (t) {
      addEventListener(t, guard, { capture: true, passive: false });
    });
    addEventListener('keydown', function (e) {
      if (!on || !e.isTrusted) return;
      if (e.key === 'Escape') { e.stopImmediatePropagation(); set(false); }
      else if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); chip.focus({ preventScroll: true }); }
      else if (e.target === host) e.stopImmediatePropagation(); /* 칩에서 누른 Enter·Space 는 해제에만 쓴다 */
    }, true);
    ['resize', 'orientationchange'].forEach(function (t) { addEventListener(t, function () { put(); setTimeout(put, 350); }); });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, function () { setTimeout(put, 120); }); });
    new MutationObserver(function () { if (on) { words(); put(); } }).observe(root, { attributes: true, attributeFilter: ['lang'] });
    return { set: set, on: function () { return on; }, put: put };
  })();

  /* 지도의 '가로 전체화면'은 회전을 막는 기기에서 화면 전체를 CSS 로 90° 돌린다(#landWrap). 그때의 회전값 */
  function stage() {
    var l = isMap && root.classList.contains('ux-land') && doc.getElementById('landWrap');
    if (!l) return null;
    var c = getComputedStyle(l), m;
    if (c.transform === 'none' || c.display === 'none') return null;
    try { m = new DOMMatrix(c.transform); } catch (e) { return null; }
    return { css: c.transform, w: parseFloat(c.width), h: parseFloat(c.height), inv: m.inverse() };
  }
  function toLocal(st, r) {
    if (!st) return r;
    var a = st.inv.transformPoint(new DOMPoint(r[0], r[1])), b = st.inv.transformPoint(new DOMPoint(r[2], r[3]));
    return [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)];
  }

  /* ───── 지도 9편: 조작은 공용 셸(assets/shell/usn-shell.js)의 ⚙ 패널이 맡는다. 여기서는 잠금 칩 자리(지도의 오른쪽 위 빈 곳)와 풀린 뒤 깨우기만 맡는다 ───── */
  function mapLock() {
    api.lockSpot = function (w, h) {
      var m = doc.getElementById('mapbox'), st = stage(), r = m && m.getBoundingClientRect();
      if (!r || r.width < 80 || r.height < 80) return null;
      r = toLocal(st, [r.left, r.top, r.right, r.bottom]);
      var o = rects('.top,#gvCap,#dock,#gvFooter,.side,#timelinePanel').map(function (q) { return toLocal(st, q); });
      return seat([r[0] + 8, r[1] + 10, r[2] - Math.max(12, st ? 0 : safe().r), r[3] - 8], [{ w: w, h: h }], o, 6, r[0], true);
    };
    addEventListener('usannote:lock', function (e) {
      if (e.detail.on) return;
      try { if (window.__romeIdleReset) window.__romeIdleReset(); if (window.USAN_OV) window.USAN_OV.show(); } catch (x) {}
    });
  }

  /* ───── 스페셜 4편: #usnHud ───── */
  var bar = null, tip = null, tipT = 0, barAt = null, barMemo = {};
  function toast(s) {
    if (!tip) { tip = doc.createElement('div'); tip.id = 'usnHudTip'; tip.setAttribute('role', 'status'); doc.body.appendChild(tip); }
    tip.textContent = s; tip.classList.add('on');
    clearTimeout(tipT); tipT = setTimeout(function () { tip.classList.remove('on'); }, 3200);
  }
  var SCREEN = {
    on: function () { return !!fsEl(); },
    enter: function () { if (canFs()) return enterFs().then(function () { return true; }); ACT.fullscreen(); return false; },
    leave: function () { (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); },
    say: function () { toast(tx().turn); }
  };
  var CELLS = [['port', 'fullscreen'], ['land', 'rotate'], ['panel', 'panel'], ['lock', 'lock']];
  var ACT = {
    port: function () { screenTo('port', SCREEN); },
    land: function () { if (!canFs() && !isLand()) toast(tx().turn); else screenTo('land', SCREEN); },
    panel: function () { root.classList.toggle('unh-nocap'); },
    lock: function () { lock.set(true); },
    /* 위쪽 캡슐이 tools() 로 부르는 동작 */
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
    audio: function () { var b = sndBtn(); if (b) b.click(); else toast(tx().none); },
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
    if (k === 'port') return !!fsEl() && !isLand();
    if (k === 'land') return !!fsEl() && isLand();
    if (k === 'panel') return !root.classList.contains('unh-nocap');
    if (k === 'fullscreen') return !!fsEl();
    if (k === 'cc') return !root.classList.contains('unh-nocap');
    if (k === 'audio') return lit(sndBtn());
    return null;
  }
  /* 1줄 캡슐(usannote-wordbook.js)이 있으면 버튼을 따로 그리지 않고 목록·상태·동작만 내준다 */
  function merged() { return root.classList.contains('uwb'); }
  function tell() { try { window.dispatchEvent(new Event('usannote:hud-tools')); } catch (e) {} }
  function voiceOn() { var v = $('#voice'); return v && !v.hidden ? v : null; }
  function sndBtn() { return voiceOn() || (page.audio ? $(page.audio) : null); }
  function lit(b) { return !!b && (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('data-on') === '1'); }
  function tools() {
    var t = tx();
    return {
      list: cfg.buttons.filter(function (k) { return ACT[k] && k !== 'panel'; }).map(function (k) { return { k: k, label: k === 'audio' && !sndBtn() ? t.none : t[k], on: pressed(k), amb: k === 'audio' && !voiceOn() && !!sndBtn() }; }),
      act: function (k) { if (ACT[k]) { ACT[k](); setTimeout(tell, 60); } }
    };
  }
  function syncBar() {
    if (merged()) tell();
    if (!bar) return;
    var t = tx();
    bar.setAttribute('aria-label', t.bar);
    [].forEach.call(bar.children, function (b) {
      var k = b.getAttribute('data-k'), p = pressed(k), w = t[p ? k + 'X' : k];
      if (b.title !== w) { b.title = w; b.setAttribute('aria-label', w); }
      if (p !== null) b.setAttribute('aria-pressed', String(p));
    });
  }
  function placeBar() {
    if (!bar || bar.hidden || (barAt && asleep() && barAt.W === innerWidth && barAt.H === innerHeight)) return;
    var W = innerWidth, H = innerHeight, s = safe(), S = cell(H), z = S * 2 + 2, o;
    o = rects('header :is(a,button,h1,b,span),footer,#card,#gauge,#comp,#reset,#seal,#usnWm,#uwb .uwb-box,#uwb .uwb-chip,#uwb .uwb-pocket', bar).concat(shell());
    var area = [8, 8, W - Math.max(10, s.r), H - Math.max(8, s.b)], p = barAt && !settling() && barAt.W === W && barAt.H === H && seat([barAt.x, barAt.y, barAt.x + z, barAt.y + z], [{ w: z, h: z }], o, 3, barAt.x);
    p = steady(barMemo, area, p, seat(area, [{ w: z, h: z }], o, 8, W * .4));
    bar.style.visibility = p ? '' : 'hidden';
    if (!p || (barAt && barAt.x === p.x && barAt.y === p.y && barAt.W === W && barAt.H === H)) return;
    barAt = { x: p.x, y: p.y, W: W, H: H };
    bar.style.setProperty('left', p.x + 'px', 'important'); bar.style.setProperty('top', p.y + 'px', 'important'); bar.style.setProperty('--bs', S + 'px');
  }
  function buildBar() {
    if (!page || clean || !doc.body) return;
    var list = page.nobox || merged() ? [] /* ⚙ 패널이 있으면 화면 위에 따로 띄우지 않는다 */ : CELLS.filter(function (c) { return cfg.buttons.indexOf(c[1]) >= 0; });
    if (cfg.buttons.indexOf('cc') < 0 && cfg.buttons.indexOf('panel') < 0) root.classList.remove('unh-nocap');
    if (merged() && !api.tools) {
      api.tools = tools;
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, tell); });
      [page.audio, '#voice'].forEach(function (s) { var a = s && $(s); if (a) new MutationObserver(tell).observe(a, { attributes: true, attributeFilter: ['aria-pressed', 'data-on', 'hidden'] }); });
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
      bar.addEventListener('pointerdown', used, true);
      doc.body.appendChild(bar);
      ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { doc.addEventListener(t, syncBar); });
      new MutationObserver(syncBar).observe(root, { attributes: true, attributeFilter: ['lang'] });
      addEventListener('resize', function () { syncBar(); placeBar(); });
      addEventListener('usannote:lock', function (e) { if (!e.detail.on) wake(); });
      setInterval(function () { if (!doc.hidden) placeBar(); }, 300);
    }
    bar.innerHTML = list.map(function (c) { return '<button type="button" data-k="' + c[0] + '">' + ICON[c[0]] + '</button>'; }).join('');
    bar.hidden = !list.length;
    syncBar(); placeBar();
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
    var s = 'html{--unh-wake:180ms;--unh-fade:1050ms;--unh-ease:cubic-bezier(0.22,1,0.36,1)}html.usn-lock:not(#_#_) :is(.usn-cap,.usn-menu,.usn-peek){opacity:0!important;pointer-events:none!important;transition:opacity .3s ease!important}';
    if (isMap) {
      s +=
        /* 잠금: 지도 위 조작 요소를 모두 거두고, 지도 밖의 머리글·재생 막대는 흐리게 둔다. 자막과 출처 표시는 재생의 일부라 남긴다 */
        'html.usn-lock:not(#_#_#_) body :is(#mapCtrl,#mvAuto,#legend,#lgX,#stagePick,#tgPill,#zoomGauge,#goldChip,#goldSide,#viewSwitch,#gestureHint,#mapRs,.gv-chip,.gv-edge),html.usn-lock.ux-fs:not(#_#_#_) body :is(#dock,#miniBar,#timelinePanel,#vocPanel,.side,#card){opacity:0!important;pointer-events:none!important;transition:opacity .3s ease!important}' +
        'html.usn-lock:not(.ux-fs):not(#_#_#_) body :is(.top,#gvFooter,.side,#timelinePanel){opacity:.38!important;transition:opacity .3s ease!important}' +
        /* 감상·탐험 화면에서 재생 막대 뒤에 깔린 해설 묶음이 흐려진 막대 사이로 비치지 않게 한다 */
        'html.usn-lock.mv2:not(.ux-fs):not(#_#_#_) body #usnpp-pack{visibility:hidden!important}';
      s += 'html.unh-waking:not(.ux-idle):not(.ux-idle3):not(.ux-idle-hold) body :is(' + MAP_FADE + '){transition-duration:var(--unh-wake)!important;transition-delay:0s!important}';
      /* 숨을 때: 지도 위 막대·설명·자막 덮개가 모두 같은 시간과 곡선으로 옅어진다 */
      s += 'html:is(.ux-idle,.ux-idle3,.ux-idle-hold) body :is(' + MAP_FADE + '){transition:opacity var(--unh-fade) var(--unh-ease)!important;transition-delay:0s!important}';
      Object.keys(MAP_BUTTONS).forEach(function (k) {
        /* #_ 네 번: 지도 쪽 display 규칙(!important)보다 항상 앞서게 하는 자리표시 */
        s += 'html[data-unh-off~="' + k + '"] :is(' + MAP_BUTTONS[k] + ',#_#_#_#_#_#_){display:none!important}';
      });
    } else if (page) {
      var f = ':is(' + page.fade + ',#usnHud)', S = 'html[data-unh-sub="bottom"][data-unh="';
      s += 'html.unh body ' + f + '{transition:opacity var(--unh-wake) ease}' +
        'html.unh.unh-idle body ' + f + '{opacity:0!important;pointer-events:none!important;transition:opacity var(--unh-fade) var(--unh-ease)}' + /* visibility 는 건드리지 않는다: 키보드 초점이 살아 있어야 다음 키에 바로 이어진다 */
        'html.unh.unh-idle body ' + f + ' *{pointer-events:none!important}' +
        /* 예전에 페이지마다 따로 돌던 반투명 처리는 쓰지 않는다 */
        'html.unh:not(.unh-idle) :is(.idle,body.idle) :is(header,footer),html.unh.idle:not(.unh-idle) :is(header,footer){opacity:1}' +
        'html.unh-nocap body :is(' + page.cap + '){display:none!important}' +
        '#usnHud{position:fixed;z-index:30;left:-999px;right:auto!important;bottom:auto!important;display:grid;grid-template-columns:repeat(2,var(--bs,40px));overflow:hidden;' + LOOK + '}' +
        '#usnHud[hidden]{display:none}' +
        '#usnHud button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:var(--bs,40px);height:var(--bs,40px);color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
        cross('#usnHud button') + '#usnHud button[aria-pressed="true"]{' + CELL_ON + '}' +
        '#usnHud button:focus-visible{outline:2px solid ' + GOLD + ';outline-offset:-3px}' +
        '@media(hover:hover){#usnHud button:hover{' + CELL_ON + '}}' +
        '#usnHud svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}' +
        '#usnHud svg.u-f{width:17px;height:17px;fill:currentColor;stroke:none}' +
        /* 잠금: 조작 요소를 모두 거둔다. 설명 글은 ▲ 로 펴 두었을 때만 남는다 */
        'html.usn-lock:not(#_) body ' + f + ',html.usn-lock:not(#_) #uwb :is(.uwb-box,.uwb-pop,.uwb-pocket,.uwb-chip button){opacity:0!important;pointer-events:none!important;transition:opacity .3s ease}' +
        '#usnHud button:not([aria-pressed="true"]) .u-on,#usnHud button[aria-pressed="true"] .u-off{display:none}' +
        '#usnWm{position:fixed;z-index:29;right:max(18px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));font:600 11.5px/14px system-ui,-apple-system,sans-serif;letter-spacing:.01em;color:#f4c95d;opacity:.82;text-shadow:0 0 5px rgba(3,8,18,.9),0 1px 2px rgba(3,8,18,.9);pointer-events:none;-webkit-user-select:none;user-select:none}' +
        '@media(min-width:1000px) and (min-height:561px){#usnWm{right:max(28px,env(safe-area-inset-right));bottom:10px;font-size:13px;line-height:16px}}' +
        '@media print{#usnWm{display:none}}' +
        '#usnHudTip{position:fixed;z-index:9600;left:50%;bottom:max(96px,18vh);transform:translateX(-50%);width:max-content;max-width:calc(100vw - 40px);padding:10px 16px;border-radius:10px;background:rgba(9,17,32,.94);color:#f3f1ea;font:500 14px/1.5 system-ui,sans-serif;text-align:center;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .2s}' +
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
     · 첫 ▶: 누른 click 안에서 USAN_SOUND.arm() 으로 소리를 켜고 바로 해설(규격 A06). 소리 없이 저절로 재생 중이었다면 멈춤이 아니라 소리 켜기다
     · 스피커로 직접 끈 사람: ▶ = 소리 없는 단계 연출 그대로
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
    /* 이 장면에 녹음이 실제로 있을 때만 해설로 들어간다. 없는 편에서 들어가면 장면이 끝(100%)으로 튀었다가 되돌아온다(규격 S37) */
    var dead = {};
    function src() { try { var i = ROME.cur(), u = USN.slot(i, 'ko'); return window.USAN_LANG_AUDIO && u ? USAN_LANG_AUDIO.url(i, u) : u; } catch (e) { return null; } }
    function voiced() { var u = src(); return u === null || (!!u && !dead[u]); }
    function stage() { try { return window.USAN_DGATE ? USAN_DGATE.state() : null; } catch (e) { return null; } }
    /* 녹음을 받지 못하면(시작도 못 했을 때) 해설을 거두고, 보던 자리에서 소리 없는 단계 재생을 잇는다 */
    var from = null;
    document.addEventListener('error', function (e) {
      var a = e.target, b = $('#docentAllBtn'), z = from;
      if (!a || a.id !== 'docentAudio' || a.currentTime > .05 || !a.getAttribute('src')) return;
      dead[a.getAttribute('src')] = 1; if (z === null) return; from = null;
      if (b && b.getAttribute('data-on') === 'true') { window.USAN_VOICE_PASS = true; try { b.click(); } finally { window.USAN_VOICE_PASS = false; } }
      try { USAN_DGATE.seek(z); USAN_DGATE.play(); } catch (x) {}
    }, true);
    function start(g) {
      var b = $('#docentAllBtn'), a = $('#docentAudio'), held = !!(window.USN && USN.hold), st = stage(), p = g.pct ? g.pct() : st && typeof st.pct === 'number' ? st.pct : 0;
      if (!b || !voiced()) return false;
      window.USAN_VOICE_PASS = true;
      try { b.click(); } finally { window.USAN_VOICE_PASS = false; }
      if (!narrating()) return false;
      if (held) return true;                          /* 멈췄던 해설은 그 자리부터. 장면을 다시 열지 않는다 */
      from = p;
      /* 소리 없이 보던 중이면 해설도 그만큼 지난 자리에서 시작한다. 처음으로 되감지 않는다 */
      if (a && p > 2 && p < 97) { var go = function () { try { if (a.duration && a.currentTime < a.duration * p / 100) a.currentTime = a.duration * p / 100; } catch (e) {} }; if (a.readyState > 0) go(); else { try { var C = USN.cues(ROME.cur()); if (C) a.currentTime = C[C.length - 1][1] * p / 100; } catch (e) {} a.addEventListener('loadedmetadata', go, { once: true }); } }
      try { g.full(); } catch (e) {}
      return true;
    }
    /* 언어 창의 음성 열(map-lang-audio.js)에서 소리를 켰을 때. 스피커 버튼과 같게 움직인다 */
    api.startVoice = function () { var g = !narrating() && gate(); if (g) { pressed = true; start(g); } };
    /* ▶ 를 눌렀을 때. 여기서 해설을 켰으면 true(원래 단추 처리는 하지 않는다). await 나 setTimeout 뒤로 미루지 않는다 */
    function press() {
      var ran = narrating(), held = !!(window.USN && USN.hold), woke = !!(window.USAN_SOUND && window.USAN_SOUND.arm());
      if (woke && ran) { pressed = true; return true; }
      var on = soundOn(), G = gate(), a = $('#docentAudio'), g = on && !narrating() ? G : null;
      pressed = true;
      /* 해설을 멈춘 뒤 소리를 끄고 누르면, 그만큼 지난 자리에서 단계 재생을 잇는다 */
      if (!on && held && G && a && a.duration && !narrating()) { var at = Math.min(99, a.currentTime / a.duration * 100); try { if (G.seek) G.seek(at); else USAN_DGATE.seek(at); } catch (x) {} if (window.USN) USN.hold = false; return false; }
      /* 재생 중(⏸)에 누르면 언제나 일시정지다. 소리 없이 저절로 돌던 것을 처음 누를 때만 소리를 켠다(규격 A06) */
      if (!g || (!woke && g.playing())) return false;
      return start(g);
    }
    api.pressPlay = press;
    /* 소리가 켜져 있는데 단계 연출만 소리 없이 도는 일이 없게 한다(멈춘 채 장면을 넘긴 뒤 저절로 시작할 때 등). 해설을 못 켜면 그 장면에서는 다시 해 보지 않는다 */
    var gaveUp = -1;
    setInterval(function () {
      if (document.hidden || !soundOn() || narrating()) return;
      var g = gate(), i = window.ROME && window.ROME.cur ? window.ROME.cur() : 0;
      if (!g || !g.playing() || gaveUp === i) return;
      gaveUp = i; pressed = true; start(g);
    }, 300);
    document.addEventListener('exp:scene', function () { gaveUp = -1; });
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
      if (press()) { e.preventDefault(); e.stopImmediatePropagation(); }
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

  var api = window.UsannoteHUD = { version: '1.9', config: cfg, loaded: false, fadeMs: fadeMs, isIdle: isIdle, reload: load, hasAudio: hasAudio, loading: loading, afterLoad: afterLoad,
    lock: lock, box: { icon: ICON, words: tx, look: LOOK, on: CELL_ON, cell: cell, cross: cross, seat: seat, safe: safe, rects: rects, steady: steady, used: used, shell: shell, asleep: asleep, settling: settling, screenTo: screenTo } };
  if (!isMap && !isMuseum && !page) return;
  root.classList.add('unh');
  root.setAttribute('data-unh', name);
  var st = doc.createElement('style'); st.id = 'usnHudCss'; st.textContent = css(); doc.head.appendChild(st);
  watchWake();
  if (page && !clean) { watchPage(); afterLoad(wake); }
  if (page && page.slot) watchSlot();
  if (isMap) { watchVoice(); mapLock(); }
  if (doc.body) load(); else doc.addEventListener('DOMContentLoaded', load);
})();

/* ═════════════ 2부. 3D 명작관(museum/) ═════════════
   2×2 조작 상자: 세로 전체화면 · 가로 전체화면 · ▲/▾ 패널 · 화면 잠금   + 그 위(좁으면 왼쪽)의 두 칸: 음성 · 자막(CC)

   음성:  assets/audio/museum/<slug>/<lang>.mp3 를 올리면 코드 수정 없이 바로 켜진다.
          slug = HTML 파일 이름(확장자 제외), lang = ko · en · ja · zh-TW · zh-CN
          지금은 0바이트 자리표시 파일이라 음성 버튼이 숨어 있다(404 도 나지 않는다). 같은 이름의 완성 MP3 로 덮어쓰면 저절로 나타난다.
          녹음이 없는 언어에서는 이 버튼이 그 편의 현장음(#snd)을 켜고 끈다. 현장음도 없으면 '음성 준비 중'만 알린다.
          다른 주소를 쓰려면 MuseumHud.audioTracks = { ko: '주소', en: '주소' }
          녹음 파일만 재생한다. 브라우저 음성 합성은 쓰지 않는다.
   자막:  각 편 화면에 이미 있는 5개국어 해설을 읽어 1~2줄로 나눠 보여 준다(자막 원고를 따로 두지 않음).
          켜져 있는 동안 화면 요소 전체를 자막 띠 높이만큼 올려 겹침을 막고, 3D 캔버스는 띠 뒤까지 그대로 그린다.
   패널:  ▲ 는 하단 요약 칩과 편별 패널(fold)을 접는다. 잠금은 1부의 공용 화면 잠금을 쓴다.
   배치:  오른쪽 끝·아래쪽부터 화면 요소(ui)와 겹치지 않는 첫 자리에 앉고, 카드·메뉴가 열려 막힐 때만 옮긴다.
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
     fold : ▲ 로 하단 요약 칩과 함께 접을 편별 패널
     lock : 화면을 잠그는 동안 거둘 조작 요소(공통 목록 LOCK 에 더한다)
     cap  : 자막으로 읽을 요소. 앞 항목이 비어 있으면 다음 항목
     hide : 자막을 켠 동안 숨길 원래 해설(자막과 같은 문장이 두 번 보이지 않게)
     trim : 높이 제한이 화면 높이 기준이라 자막 띠만큼 줄여야 하는 요소
     fix  : 원래 화면에 있던 겹침 바로잡기(주로 휴대폰 가로 화면의 usannote.com 표시 위치) */
  var PAGES = {
    '100-inventions-3d': {
      ui: '#head h1,#head p,#filters button,#hint,#count,#lang,#uw,.open #card,#foot',
      cap: [{ when: '.open #mu-dock,.open #card', of: ['#card h2', '#card .desc', '#card .reach'] }, { of: ['#head p', '#hint'] }],
      hide: '#hint',
      fix: '@media(max-width:899px) and (min-aspect-ratio:115/100){#uw{top:auto;left:auto;right:8px;bottom:58px}}@media(max-width:430px){body[data-l=en] #head h1{font-size:18.5px}}'
    },
    'cosmic-zoom': {
      ui: '.brand b,.num small,.num b,.num span,.lang button,.langsel,.cardx>*,.ctl button,.hint,.rule,.dm,#uw',
      cap: [{ of: ['.cardx .desc'] }, { of: ['.cardx h1', '.cardx .size'] }],
      hide: '.cardx .desc',
      fix: '@media(max-height:520px) and (min-aspect-ratio:115/100){#uw{top:auto;right:12px;bottom:1px;padding:2px 6px}}'
    },
    'earth-time-machine-3d': {
      ui: '#t1,#t2,#world,#meta,#ch,#cap,#era,#yl,#basis,#bar,#ctl,#top,#menu,#view,#pop,#cv0,#cv1,#cv2,#uw',
      cap: [{ of: ['#cap'] }, { of: ['#cv1', '#cv2'] }, { of: ['#ch'] }],
      hide: '#cap',
      fix: '@media(max-height:480px) and (min-aspect-ratio:1/1){#uw{top:36px;left:12px;padding:4px 8px}}'
    },
    'impact-to-humans-3d': {
      ui: '#view,#lang,#uw,#year,#ch,#cap,#t1,#t2,#end,footer',
      cap: [{ of: ['#cap'] }, { of: ['#t1', '#t2'] }, { of: ['#ch'] }],
      hide: '#cap'
    },
    'naval-battles-12-3d': {
      ui: 'header,#pick,#rail,#comp,#card,#reset,#nb,footer,#uw',
      cap: [{ each: '#rows section', lead: '#pt' }, { of: ['#pt'] }],
      trim: '#card,#rail',
      fix: '#bar button{min-height:0}@media(max-width:1100px) and (orientation:portrait){#fold{height:36px;min-height:36px}}@media(max-width:430px){body[data-l=ja] #brand b{font-size:13.5px}}'
    },
    'silkroad-trade-3d': {
      fold: '#side,#leg',
      ui: '#ttl,#sub,#lang,#story,#side,#leg,#card,#bar,#uw',
      cap: [{ when: '#card', of: ['#card h2', '#card p:not(.kd):not(.er):not(.gs)'] }, { of: ['#st', '#cap'] }],
      trim: '#story'
    },
    'world-architecture-3d': {
      fold: '#ctl,#sheet',
      ui: '#head h1,#lang,#info,#ctl,#sheet,#lineup,#uw',
      cap: [{ of: ['#desc', '#note'] }, { of: ['#name', '#place'] }],
      trim: '#info,#ctl,#sheet',
      fix: '@media(max-width:999px) and (orientation:landscape) and (max-height:520px){#uw{top:auto;left:auto;right:8px;bottom:68px}}'
    }
  };
  /* 새 편은 페이지가 스스로 정보를 준다: window.USANNOTE_HUD_PAGE = { ui, cap, hide, trim, fix, fold, lock }. 예전의 at(자리 목록)은 쓰지 않는다 */
  var P = PAGES[SLUG] || window.USANNOTE_HUD_PAGE || { ui: 'header,footer,nav,button,select,#uw', cap: [] };
  /* 명작관 공용 UI(assets/museum-ui.js)의 하단 칩·단어장·드롭다운도 피한다 */
  P.ui += ',#mu-dock .mu-chip,#mu-dock .mu-book,.mu-dd>button,.uwb-box,.uwb-chip,.uwb-pocket';
  var LOCK = 'header,footer,nav,#lang,#bar,#foot,#filters,#ctl,#sheet,#lineup,#top,#menu,#pick,#rail,#nb,#reset,#view,.ctl,.rule,.hint,#hint,#side,#leg,#inst button,.mu-dd,.mu-pop,.uwb-box,.uwb-pop,.uwb-pocket,.uwb-chip button' + (P.lock ? ',' + P.lock : '');

  /* ── 상태 ── */
  var li = 0, cc = false, voice = false, immersive = false, awake = false, idleT = 0, toastT = 0, tipFor = null;
  var W = innerWidth, V = innerHeight, strip = 0, at = null;
  function t(k) { return T[k] ? T[k][li] : HUD.box.words()[k]; }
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
    '#o,#p{position:fixed;left:0;top:0;border:1px solid rgba(244,201,93,.62);background:rgba(8,20,44,.74)}' +
    '#b{position:fixed;left:0;top:0;display:flex;flex-direction:column;gap:6px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .6s ease,visibility 0s .6s}' +
    '#b.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity var(--unh-wake,.18s) ease,visibility 0s}' +
    '#b.full,#b.locked{opacity:0;visibility:hidden;pointer-events:none}#b.row{flex-direction:row;align-items:flex-end}' +
    '.g{display:grid;grid-template-columns:repeat(2,var(--bs,40px));overflow:hidden;' + HUD.box.look + '}.row .a{grid-template-columns:var(--bs,40px)}' + HUD.box.cross('.m button') + '.g[hidden],button[hidden]{display:none}' +
    'button{width:var(--bs,40px);height:var(--bs,40px);display:grid;place-items:center;border:0;background:none;color:inherit;cursor:pointer;font:700 13px/1 inherit;touch-action:manipulation;-webkit-user-select:none;user-select:none}' +
    'button[aria-pressed=true]{' + HUD.box.on + '}' +
    'button:focus-visible{outline:2px solid #ffe3a0;outline-offset:-4px}' +
    '@media(hover:hover){button:hover{' + HUD.box.on + '}}' +
    'svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}svg.u-f{width:17px;height:17px;fill:currentColor;stroke:none}button:not([aria-pressed=true]) .u-on,button[aria-pressed=true] .u-off{display:none}' +
    'svg text{font:700 9.4px/1 Arial,Helvetica,sans-serif;fill:currentColor;stroke:none;letter-spacing:.2px}' +
    'button .y{display:none}button[data-on="1"] .y{display:inline}button[data-on="1"] .n{display:none}' +
    '#o,#p{max-width:calc(100vw - 20px);border-radius:9px;font-weight:500;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s .18s}' +
    '#o{padding:9px 14px;font-size:14.5px;line-height:1.4;background:rgba(8,20,44,.92)}' +
    '#p{padding:6px 10px;font-size:12.5px;line-height:1.35;white-space:nowrap;background:rgba(8,20,44,.94)}' +
    '#o.on,#p.on{opacity:1;visibility:visible;transition:opacity .18s ease,visibility 0s}' +
    '#s{position:fixed;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));bottom:max(calc(var(--lift,10px) + env(safe-area-inset-bottom)),var(--usn-ws,0px));max-width:860px;margin:0 auto;display:none;align-items:center;justify-content:center;text-align:center;border:1px solid rgba(244,201,93,.42);border-radius:12px;background:rgba(8,20,44,.82);color:#fbf4e2;pointer-events:none;padding:0 14px}' +
    /* 사용자가 옮긴 자막(assets/shell/usn-caption.js): 글 너비만큼만 차지한다 */
    '#s.free{right:auto;left:8px;bottom:8px;margin:0;width:max-content;max-width:min(84vw,860px)}' +
    '#s.on{display:flex}' +
    '#s span{display:block;max-width:46em;font-weight:500;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;transition:opacity .16s ease}' +
    '#r:lang(ja) #s span,#r:lang(zh) #s span{word-break:normal;line-break:strict}' +
    '#s span.x{opacity:0}' +
    '#s span::highlight(usn-her){text-decoration:underline dotted #f4c95d 2px;color:#ffe3a0}@media print{#r{display:none}}' +
    '@media(prefers-reduced-motion:reduce){#b,#o,#p,#s span{transition-duration:.01s}}' +
    '</style><div id="r"><div id="s"><span></span></div><div id="b" role="toolbar"><div class="g a">' +
    '<button type="button" data-k="vo" aria-pressed="false">' + svg('<path d="M4 9.500v5h3.300l4.700 4v-13l-4.700 4z"/><path class="y" d="M15.200 9.200a4 4 0 0 1 0 5.600M17.800 6.600a7.600 7.600 0 0 1 0 10.800"/><path class="n" d="M15.800 9.700l4.600 4.600M20.400 9.700l-4.600 4.600"/>') + '</button>' +
    '<button type="button" data-k="cc" aria-pressed="false">' + svg('<rect x="2.200" y="5" width="19.600" height="14" rx="2.600"/><text x="12" y="15.400" text-anchor="middle">CC</text>') + '</button></div><div class="g m">' +
    ['port', 'land', 'panel', 'lock'].map(function (k) { return '<button type="button" data-k="' + k + '">' + HUD.box.icon[k] + '</button>'; }).join('') +
    '</div></div><div id="o" role="status" aria-live="polite"></div><div id="p" aria-hidden="true"></div></div>';
  var $ = function (q) { return R.querySelector(q); };
  var root = $('#r'), bar = $('#b'), out = $('#o'), tip = $('#p'), sub = $('#s'), line = $('#s span');
  var btn = {};
  [].forEach.call(R.querySelectorAll('button'), function (b) { btn[b.dataset.k] = b; });

  /* 자막을 켠 동안: body 를 띠 높이만큼 줄이고 기준 틀로 만들어 position:fixed 요소를 모두 띠 위로 올린다.
     캔버스는 화면 전체 높이를 유지하므로 3D 는 띠 뒤로 이어지고 다시 그릴 필요가 없다. */
  var css = D.createElement('style');
  css.textContent =
    'html.mhud-im,html.mhud-im>body{position:fixed!important;left:0;top:0;width:100vw!important;height:100vh!important;height:100dvh!important;margin:0!important;overflow:hidden!important;overscroll-behavior:none}' +
    'html.mhud-im.usn-foot:not(.mhud-cc)>body{height:calc(100vh - var(--usn-ws,42px))!important;height:calc(100dvh - var(--usn-ws,42px))!important;overflow:visible!important}html.mhud-cc{overflow:hidden!important}' +
    'html.mhud-cc>body{height:calc(100vh - var(--mhud-strip))!important;height:calc(100dvh - var(--mhud-strip))!important;overflow:visible!important;transform:translateZ(0)}' +
    'html.mhud-cc #c,html.mhud-cc #gl{height:100vh!important;height:100dvh!important}' +
    (P.hide ? 'html.mhud-cc ' + P.hide + '{display:none!important}' : '') + (P.fix || '') +
    'html.usn-fold:not(#_) :is(#uwb .uwb-chip,#uwb .uwb-pocket' + (P.fold ? ',' + P.fold : '') + '){display:none!important}' +
    'html.usn-lock:not(#_) body :is(' + LOCK + '),html.usn-lock:not(#_) #uwb :is(.uwb-box,.uwb-pop,.uwb-pocket,.uwb-chip button){opacity:0!important;pointer-events:none!important;transition:opacity .3s ease!important}';

  /* ── 크기 보정 ── */
  function kick() {
    /* 각 편의 resize 처리기가 캔버스 크기, 카메라 비율, DPR(최대 1.5)을 다시 맞춘다 */
    window.dispatchEvent(new Event('resize'));
  }
  function settle() { [60, 260, 600, 1100].forEach(function (ms) { setTimeout(kick, ms); }); }

  var capK = 1, capFree = false;   /* 사용자가 정한 글 크기와, 상자를 옮겼는지(assets/shell/usn-caption.js) */
  function measureStrip() {
    var low = V <= 480 && W > V, big = W >= 1000 && V >= 700;
    var fs = (low ? 14.5 : big ? 19 : 15.5) * capK, rows = low ? 1 : 2, lh = 1.48;
    /* 자막 안전 영역: 바닥에 붙이지 않고 화면 높이의 5% 만큼 띄운다 */
    sub.style.setProperty('--lift', (low ? 10 : Math.round(Math.min(56, V * .05))) + 'px');
    sub.style.fontSize = fs + 'px'; sub.style.lineHeight = lh; line.style.maxWidth = low ? 'none' : '';
    var h = Math.ceil(fs * lh * rows + (low ? 13 : big ? 22 : 18));
    line.dataset.max = Math.ceil(fs * lh * rows) + 2;
    /* 서명은 화면 오른쪽 아래에 고정이다. 자막 띠는 서명 높이(--usn-ws) 위에 뜬다(위 #s 의 bottom) */
    sub.style.height = h + 'px';
    return h;
  }
  function layout() {
    W = innerWidth; V = innerHeight;
    measureStrip();
    strip = cc && !capFree ? Math.round(V - sub.offsetTop + 6) : 0;   /* 옮긴 자막은 자리를 비워 둘 것이 없다 */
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
    [].forEach.call(D.querySelectorAll(P.ui), function (e) { var r = seen(e); if (r) o.push([r.left, r.top, r.right, r.bottom]); });
    /* 재생 막대는 시작 화면에서 잠시 투명해도 곧 나타나므로 처음부터 자리를 비워 둔다 */
    return o.concat(HUD.box.rects('footer,#bar,#ctl,#foot'), HUD.box.shell());
  }
  function hit(x, y, w, h, o, g) {
    var s = 0;
    for (var i = 0; i < o.length; i++) {
      var a = Math.min(x + w + g, o[i][2]) - Math.max(x - g, o[i][0]), b = Math.min(y + h + g, o[i][3]) - Math.max(y - g, o[i][1]);
      if (a > 0 && b > 0) s += a * b;
    }
    return s;
  }
  function inside(p, w, h) { return p && p[0] >= 4 && p[1] >= 4 && p[0] + w <= W - 4 && p[1] + h <= V - strip - 4; }
  function find(w, h, o) {
    var x, y, s, best = null, low = Infinity;
    for (y = 8; y + h <= V - strip - 8; y += 8) for (x = W - w - 10; x >= 10; x -= 12) {
      s = hit(x, y, w, h, o, 4);
      if (s < low) { low = s; best = [x, y]; if (!s) return best; }
    }
    return best;
  }
  function move(e, p) { e.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; }
  /* 상자 모양 후보: 두 칸(음성·자막)을 위에 얹은 세로형, 왼쪽에 세운 가로형. 크기는 실제로 재어 둔다 */
  var shapes = [], shapeKey = '', memo = {};
  function wear(s) { bar.classList.toggle('row', s.row); bar.style.setProperty('--bs', s.s + 'px'); }
  function measure() {
    var k = V + '|' + bar.querySelectorAll('button:not([hidden])').length;
    if (k === shapeKey) return;
    shapeKey = k; shapes = [];
    [HUD.box.cell(V), 34].forEach(function (s) { [false, true].forEach(function (row) { var o = { s: s, row: row }; wear(o); o.w = bar.offsetWidth; o.h = bar.offsetHeight; shapes.push(o); }); });
    if (at) wear(at.shape);
  }
  function place(force) {
    if (merged() && window.USHELL) { bar.style.display = 'none'; return; }      /* 네 칸은 ⚙ 패널에 있다. 셸이 없는 쪽에서만 상자를 띄운다 */
    if (!force && at && HUD.box.asleep() && at.W === W && at.V === V) return;
    measure();
    var o = blocks(), p = null, b = HUD.box, sf = b.safe(), end = V - strip;
    if (!force && at && at.W === W && at.V === V && !b.settling() && b.seat([at[0], at[1], at[0] + at.shape.w, at[1] + at.shape.h], [at.shape], end < at[1] + at.shape.h + 4 ? [[0, 0, W, V]] : o, 1, at[0])) p = { x: at[0], y: at[1], shape: at.shape };
    var area = [8, 8, W - Math.max(10, sf.r), end - 8 - (strip ? 0 : sf.b)], q = null;
    for (var i = 0; i < shapes.length && !q; i += 2) q = b.seat(area, shapes.slice(i, i + 2), o, 6, W * .4);
    q = b.steady(memo, area, p, q);
    if (q) { p = [q.x, q.y]; p.shape = q.shape; p.W = W; p.V = V; } else p = null;
    /* 메뉴가 상자를 덮거나 목록이 화면을 다 덮어 빈자리가 없으면 닫힐 때까지 숨긴다 */
    var full = !p || b.rects('.uwb-pop,.mu-pop').some(function (r) { return p[0] < r[2] && p[0] + p.shape.w > r[0] && p[1] < r[3] && p[1] + p.shape.h > r[1]; });
    bar.classList.toggle('full', full);
    if (p) { at = p; wear(p.shape); move(bar, p); }
  }

  /* ── 4×2 박스(usannote-wordbook.js)에 내주는 목록 ── 소리는 낭독 → 현장음 순서이고, 둘 다 없는 편은 '음성 준비 중'을 알린다 */
  function merged() { return H.classList.contains('uwb'); }
  function amb() { return D.getElementById('snd'); }
  function ambOn() { var b = amb(); return !!b && (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('data-on') === '1' || b.classList.contains('on')); }
  var NAME = { fullscreen: 'fs', rotate: 'ro', audio: 'vo', cc: 'cc', lock: 'lock' };
  var TF = [['전체화면', 'Full screen', '全画面', '全螢幕', '全屏'], ['전체화면 끝내기', 'Exit full screen', '全画面を終了', '結束全螢幕', '退出全屏'], ['가로로 보기', 'Landscape view', '横向きで見る', '橫向觀看', '横屏观看'], ['세로로 보기', 'Portrait view', '縦向きで見る', '直向觀看', '竖屏观看']];
  function toolName(k) { return k === 'lock' ? t('lock') : k === 'fullscreen' ? TF[SCREEN.on() ? 1 : 0][li] : k === 'rotate' ? TF[innerWidth > innerHeight ? 3 : 2][li] : btn[NAME[k]].getAttribute('aria-label'); }
  var TA = [['현장음 켜기', 'Turn on ambient sound', '現場音をオン', '開啟現場音效', '打开现场音效'], ['현장음 끄기', 'Turn off ambient sound', '現場音をオフ', '關閉現場音效', '关闭现场音效']];
  function tell() { try { window.dispatchEvent(new Event('usannote:hud-tools')); } catch (e) {} }
  function tools() {
    return {
      list: HUD.config.buttons.filter(function (k) { return NAME[k]; }).map(function (k) {
        var a = k === 'audio' && !hasVoice && !!amb(), none = k === 'audio' && !hasVoice && !a;
        return { k: k, amb: a, label: none ? t('sayV') : a ? TA[ambOn() ? 1 : 0][li] : toolName(k), on: k === 'fullscreen' ? !!fsEl() || immersive : k === 'cc' ? cc : k === 'audio' ? (a ? ambOn() : voice) : null };
      }),
      act: function (k) { if (k === 'audio' && !hasVoice) { if (amb()) amb().click(); else toast(t('sayV')); setTimeout(tell, 60); } else if (NAME[k]) act[NAME[k]](); },
      panel: { on: !H.classList.contains('usn-fold'), act: function () { fold(); setTimeout(tell, 60); } }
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
    move(out, p || find(w, h, o) || c[0]);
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
    awake = true;
    /* 깨어난 순간에는 서명·자막이 아직 숨은 자리(아래)에 있다. 그때 새로 고르면 상자가 아래에 나타났다가 튀어 오르므로 원래 자리를 지킨다 */
    place(!at || at.W !== W || at.V !== V); bar.classList.add('on');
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
  /* 전체화면을 지원하지 않는 기기(일부 iPhone)는 화면 꽉 채우기(immersive)로 대신한다 */
  var SCREEN = {
    on: function () { return !!fsEl() || immersive; },
    enter: function () { return (canFs() ? goFs() : Promise.reject()).then(settle, function () { setImmersive(true); }); },
    leave: function () { if (fsEl()) outFs(); if (immersive) setImmersive(false); },
    say: function (want) { toast(t(want === 'land' ? 'sayL' : 'sayP')); }
  };
  function fold() { H.classList.toggle('usn-fold'); paint(); place(false); }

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
  /* 글 크기만 바뀌었을 때: 읽던 문장을 놓치지 않게 같은 글자가 든 조각부터 이어 보여 준다 */
  function resize1() {
    layout(); place(true);
    if (!cc || !srcText) return;
    var at0 = parts.slice(0, pi).join('').length, n = 0, i = 0;
    parts = split(srcText);
    while (i < parts.length - 1 && n + parts[i].length <= at0) n += parts[i++].length;
    pi = i; partAt = Date.now(); line.textContent = parts[i] || ''; line.classList.remove('x');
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
    var f = SCREEN.on(), l = innerWidth > innerHeight, set = function (k, on) { btn[k].setAttribute('aria-pressed', on); name(k, t(on ? k + 'X' : k)); };
    root.lang = LANGS[li]; bar.setAttribute('aria-label', t('bar'));
    set('port', f && !l); set('land', f && l); set('panel', !H.classList.contains('usn-fold')); name('lock', t('lock'));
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
  var act = {
    fs: function () { if (SCREEN.on()) SCREEN.leave(); else SCREEN.enter(); },
    ro: function () { HUD.box.screenTo(innerWidth > innerHeight ? 'port' : 'land', SCREEN); },
    port: function () { HUD.box.screenTo('port', SCREEN); }, land: function () { HUD.box.screenTo('land', SCREEN); }, panel: fold, lock: function () { HUD.lock.set(true); }, vo: function () { voice ? stopVoice() : playVoice(); }, cc: function () { setCc(!cc); } };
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
  bar.addEventListener('pointerdown', HUD.box.used, true);
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup', 'click', 'dblclick'].forEach(function (k) {
    host.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true });
  });
  window.addEventListener('usannote:lock', function (e) { bar.classList.toggle('locked', e.detail.on); if (!e.detail.on) { awake = false; wake(); } });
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
    version: '1.2', slug: SLUG,
    /* 자막 상자를 옮기고 키우는 곳(assets/shell/usn-caption.js)과 유물 이름을 찾는 곳(assets/heritage/usn-heritage.js)에 내준다 */
    strip: { el: sub, line: line, on: function () { return cc; }, size: function (k) { if (k !== capK) { capK = k; resize1(); } }, free: function (v) { v = !!v; if (v !== capFree) { capFree = v; sub.classList.toggle('free', v); layout(); place(true); } } },
    box: function () { return at && bar.classList.contains('on') ? bar.getBoundingClientRect() : null; },
    get audioTracks() { return tracks; },
    set audioTracks(v) { tracks = v || {}; auKey = ''; if (voice) playVoice(); }
  };

  /* 공용 설정: 보여 줄 버튼과 순서, 숨김 시간 */
  function configure() {
    var K = { fullscreen: 'port', rotate: 'land', panel: 'panel', lock: 'lock', audio: 'vo', cc: 'cc' };
    var list = HUD.config.buttons.map(function (k) { return btn[K[k]]; }).filter(Boolean);
    /* 음성·자막은 위쪽 캡슐이 tools() 로 부른다. 캡슐이 있는 화면에서는 2×2 상자의 네 칸만 띄운다 */
    Object.keys(btn).forEach(function (k) { btn[k].hidden = list.indexOf(btn[k]) < 0 || (merged() && (k === 'vo' || k === 'cc')); });
    [].forEach.call(R.querySelectorAll('.g'), function (g) { g.hidden = !g.querySelector('button:not([hidden])'); });
    bar.style.display = list.length ? '' : 'none';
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
