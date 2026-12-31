/* usannote.com 3D 명작관 공용 HUD v1.0 (museum/*.html 전용)
   버튼 4개: 전체화면 · 가로/세로 · 음성 · 자막(CC)

   연결:  </body> 바로 앞에 <script src="../assets/museum-hud.js" defer></script> 1줄
   음성:  assets/audio/museum/<slug>/<lang>.mp3 를 올리면 코드 수정 없이 바로 켜진다.
          slug = HTML 파일 이름(확장자 제외), lang = ko · en · ja · zh-TW · zh-CN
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
  if (new URLSearchParams(location.search).get('clean') === '1') return;

  var ME = D.currentScript && D.currentScript.src || new URL('../assets/museum-hud.js', location.href).href;
  var SLUG = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
  var IDLE = 5000, KEY = 'usan_museum_cc';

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
      at: { s: [['tr', 12, 154], ['tr', 12, 196], ['tl', 12, 196]], l: [['tl', 14, 46], ['tl', 14, 96]], d: [['left', '#uw'], ['tc', 26]] },
      cap: [{ when: '.open #card', of: ['#card h2', '#card .desc', '#card .reach'] }, { of: ['#head p', '#hint'] }],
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
      at: { s: [['tr', 16, 116], ['tr', 16, 262]], l: [['left', '#uw'], ['left', '#lang'], ['tc', 8]], d: [['left', '#uw'], ['tc', 24]] },
      cap: [{ when: '#card', of: ['#card h2', '#card p:not(.kd):not(.er):not(.gs)'] }, { of: ['#st', '#cap'] }],
      trim: '#story'
    },
    'world-architecture-3d': {
      ui: '#head h1,#lang,#info,#ctl,#sheet,#lineup,#uw',
      at: { s: [['tr', 14, 94], ['tl', 14, 60]], l: [['tl', 14, 50], ['tl', 14, 96]], d: [['left', '#uw'], ['tc', 18]] },
      cap: [{ of: ['#desc', '#note'] }, { of: ['#name', '#place'] }],
      trim: '#info,#ctl,#sheet',
      fix: '@media(max-width:999px) and (orientation:landscape) and (max-height:520px){#uw{top:auto;right:auto;left:8px;bottom:68px}}'
    }
  };
  var P = PAGES[SLUG] || { ui: 'header,footer,nav,button,select,#uw', at: { s: [['tr', 12, 66]], l: [['tr', 14, 64]], d: [['tr', 28, 80]] }, cap: [] };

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
    '#b.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .18s ease,visibility 0s}' +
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
    [].forEach.call(D.querySelectorAll(P.ui), function (e) { var r = seen(e); if (r) o.push([r.left, r.top, r.right, r.bottom]); });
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
    var w = bar.offsetWidth, h = bar.offsetHeight, o = blocks();
    if (!force && at && inside(at, w, h) && !hit(at[0], at[1], w, h, o, 1)) { bar.classList.remove('full'); return; }
    var p = find(P.at[kind()], w, h, o), full = !p || hit(p[0], p[1], w, h, o, 0) > 0;
    /* 목록이 화면을 다 덮어 빈자리가 없으면 닫힐 때까지 숨긴다 */
    bar.classList.toggle('full', full);
    if (!full) { at = p; move(bar, p); }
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
    awake = false; bar.classList.remove('on'); hideTip();
    if (R.activeElement) R.activeElement.blur();
  }
  function wake() {
    if (!host.isConnected) return;
    clearTimeout(idleT); idleT = setTimeout(sleep, IDLE);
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
      if (c.when && !((w = D.querySelector(c.when)) && seen(w))) continue;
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
  }
  function relang() {
    var n = readLang();
    if (n === li) return;
    li = n; paint(); layout(); tickCap(true);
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

  function start() {
    li = readLang();
    D.head.appendChild(css); H.appendChild(host);
    if (window.audioTracks) tracks = window.audioTracks;
    paint(); layout();
    var was = null; try { was = localStorage.getItem(KEY); } catch (e) {}
    if (was === '1') setCc(true, true);
    place(true); wake();
    new MutationObserver(relang).observe(H, { attributes: true, attributeFilter: ['lang'] });
    setInterval(function () { if (D.hidden) return; tickCap(false); if (awake) place(false); }, 250);
  }
  if (D.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
