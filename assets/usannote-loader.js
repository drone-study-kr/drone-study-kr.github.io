/* 우산노트 공용 로딩 화면 v2.2 (2026-12-31)
   지도 9편 · museum/ 12편 · specials/ 5편이 함께 쓰는 단일 스크립트. 모양은 이 파일에서만 바꾼다.

   · 우산: index.html 헤더의 공식 라인 우산과 같은 path. 홈 첫 화면처럼 금색 네모 테두리 없이 쓴다
   · 우산에 맞고 튕기는 비: 헤더와 같은 assets/usannote-logo-live.js 를 불러 얹는다(v1.0 의 라이브 아이콘을 합침). 못 불러오면 조용한 비만 보인다
   · 배경: 홈 카드 띠와 같은 카테고리 6색의 어두운 그라데이션 + 은은한 노랑·흰색 0·1 비. 우산 아래는 비어 있다
     색은 자동으로 정해진다. ① <meta name="usan-theme" content="war"> ② assets/theme-map.json 의 파일 이름
     ③ 홈(index.html) 카드의 data-topic ④ 모두 없으면 딥 네이비. 새 작품은 홈 카드만 올리면 되고 따로 적을 것이 없다
     색 값도 assets/theme-map.json 한 곳에만 있다(이 파일과 index.html 에는 없다)
   · 홈(index.html)은 이 파일을 data-home 으로 불러 카드 색(--card-accent)만 넣는다. 로딩 화면은 만들지 않는다
   · 막대: 얇은 골드. 실제 전송량이 아니라 시간에 따라 천천히 차오르고, 첫 3D 프레임이 준비되면 끝까지 찬다
   · 첫 3D 프레임 전에는 조작 버튼·usannote.com 을 덮고, 준비되면 장면 → 조작 버튼 순서로 부드럽게 나타난다

   연결: <head> 의 viewport 메타 바로 뒤에 defer 없이 한 줄. 첫 그림보다 먼저 실행돼야 한다.
   비·막대는 transform·opacity 만 움직여, 3D 준비로 메인 스레드가 바빠도 멈추지 않는다.
   촬영용 주소(?clean · shorts · still · notext · embed)와 홈의 60초 미리보기(?preview=60)에서는 만들지 않는다. */
(function () {
  'use strict';
  if (window.UsannoteLoader) return;

  var doc = document, root = doc.documentElement;
  var tag = doc.currentScript, BASE = (tag && tag.src) || new URL('/assets/', location.href).href;

  /* ───── 카테고리 색 ───── assets/theme-map.json 한 곳에서 읽는다 */
  var THEMES = {}, TOPIC = {}, WORKS = {}; /* 이름 → 색 · 홈 카드의 data-topic → 이름 · 파일 이름 → 이름 */
  function known(n) { n = (n || '').trim(); n = TOPIC[n] || n; return THEMES.hasOwnProperty(n) ? n : ''; }
  function fileName(u) { return u.replace(/^.*\//, '').replace(/\.html$/, ''); }
  function learn(map) {
    var c = map.categories, k;
    for (k in c) if (/^#[0-9a-f]{6}$/i.test(c[k].color)) { THEMES[k] = c[k].color; TOPIC[c[k].topic] = k; (c[k].works || []).forEach(function (f) { WORKS[fileName(f)] = k; }); }
    return map;
  }

  /* 홈: data-topic 이 같은 카드 모두에 색을 넣는다. data-topic 을 빠뜨린 카드는 링크의 파일 이름으로 찾아 붙인다 */
  if (tag && tag.hasAttribute('data-home')) {
    fetch(new URL('theme-map.json?v=2', BASE).href).then(function (r) { return r.json(); }).then(function (map) {
      learn(map);
      var css = ':root{--card-accent:' + map.fallback + '}', t, st = doc.createElement('style');
      for (t in TOPIC) css += '[data-topic="' + t + '"],[data-topic="' + TOPIC[t] + '"]{--card-accent:' + THEMES[TOPIC[t]] + '}';
      st.id = 'usanCardAccent'; st.textContent = css; doc.head.appendChild(st);
      function fill() {
        [].forEach.call(doc.querySelectorAll('.card.acc.c34:not([data-topic]),#mw3 li:not([data-topic]),#sci3 li:not([data-topic]),#mus3 li:not([data-topic])'), function (e) {
          var a = e.querySelector('a[href]'), n = WORKS[fileName(e.getAttribute('data-href') || (a && a.getAttribute('href')) || '')];
          if (n) e.setAttribute('data-topic', n);
        });
      }
      if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fill); else fill();
    }).catch(function () {});
    return;
  }

  if (/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;

  var LIVE_URL = new URL('usannote-logo-live.js?v=1.2', BASE).href;
  var FADE = 700, HUD_DELAY = 380, HUD_FADE = 520;
  var isMap = /-map(\.html)?$/.test(location.pathname);
  var TXT = { ko: '불러오는 중', en: 'Loading', ja: '読み込み中', 'zh-TW': '載入中', 'zh-CN': '加载中' };

  var theme = '', themeFrom = '';
  /* 어둡게 하면 색끼리 비슷해져, 채도를 조금 올린 뒤 어둡게 한다 */
  function shade(hex, k) {
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }), l = c[0] * .299 + c[1] * .587 + c[2] * .114;
    return 'rgb(' + c.map(function (v) { return Math.round(Math.max(0, Math.min(255, l + (v - l) * 1.5)) * k); }).join(',') + ')';
  }
  function glow(n) { var h = THEMES[n]; return 'radial-gradient(120% 80% at 50% 44%,' + shade(h, .56) + ' 0,' + shade(h, .31) + ' 48%,' + shade(h, .14) + ' 100%)'; }
  function setTheme(n, from) {
    if (!n || (n === theme && from === themeFrom)) return;
    theme = n; themeFrom = from;
    if (window.UsannoteLoader) { window.UsannoteLoader.theme = n; window.UsannoteLoader.themeFrom = from; }
    if (!el) return;
    var t = el.querySelector('.usl-th'); t.style.background = glow(n); t.style.opacity = 1;
    root.style.setProperty('--usl-base', shade(THEMES[n], .31));
  }
  function fromMeta() { var m = doc.querySelector('meta[name="usan-theme"]'), n = known(m && m.content); if (n) setTheme(n, 'meta'); return !!n; }
  /* 주소 → 홈을 기준으로 한 경로. '/museum/cosmic-zoom.html' 과 '/museum/cosmic-zoom' 은 같다 */
  function pathKey(u) { return new URL(u, new URL('../', BASE)).pathname.replace(/(index)?\.html$/, ''); }
  /* 홈 카드 중 이 작품을 여는 첫 카드(전체 탭이 먼저). 없으면 이 폴더를 여는 카드(3D 스페셜) */
  function fromHome(html) {
    var me = pathKey(location.href), dir = me.replace(/[^\/]*$/, ''), byDir = '', m, h, k, n;
    var re = /<\w+\b[^>]*\sdata-topic="([\w-]+)"[^>]*>(?:\s*<a\b[^>]*>)?/g;
    while ((m = re.exec(html))) {
      h = /\sdata-href="([^"]+)"/.exec(m[0]) || /\shref="([^"]+)"/.exec(m[0]); n = known(m[1]);
      if (!h || !n) continue;
      try { k = pathKey(h[1]); } catch (e) { continue; }
      if (k === me) return n;
      if (!byDir && k === dir && dir !== pathKey('./')) byDir = n;
    }
    return byDir;
  }
  function findTheme() {
    /* 첫 그림부터 제 색이어야 한다. 무거운 편은 본문 스크립트가 몇 초씩 스레드를 잡아 비동기 응답이 그 뒤로 밀리므로(건축물 5초),
       2KB 인 이 파일만 바로 읽는다. 홈을 거쳐 오면 이미 브라우저 캐시에 있다 */
    try { var x = new XMLHttpRequest(); x.open('GET', new URL('theme-map.json?v=2', BASE).href, false); x.send(); if (x.status === 200) learn(JSON.parse(x.responseText)); } catch (e) {}
    if (fromMeta()) return;
    /* 이 스크립트보다 뒤에 적힌 meta 도 우선한다 */
    doc.addEventListener('DOMContentLoaded', fromMeta);
    var n = known(WORKS[pathKey(location.href).split('/').pop()]);
    if (n) return setTheme(n, 'map');
    /* 목록에 없는 새 작품: 홈 카드에서 찾는다. 못 찾으면 딥 네이비 그대로 */
    if (window.fetch) fetch(new URL('../', BASE).href).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (html) { if (!fromMeta()) setTheme(fromHome(html), 'home'); }).catch(function () {});
  }

  /* index.html 헤더 svg.hs-umb 와 같은 도형 */
  var UMBRELLA = '<svg class="usl-u" viewBox="11 13 42 43" aria-hidden="true" focusable="false">' +
    '<path d="M14 38c0-10 8-18 18-18s18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0z" fill="#12294B" stroke="#FFFFFF" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<path d="M32 16v4" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M32 38v11a4.5 4.5 0 0 1-9 0" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="29.5" r="1.9" fill="#F4C95D"/>' +
    '<path d="M32 29.5v-6" stroke="#F4C95D" stroke-width="2.7" stroke-linecap="round"/>' +
    '<path d="M32 29.5l4.8 2.6" stroke="#F4C95D" stroke-width="2.7" stroke-linecap="round"/></svg>';

  var CSS =
    'html.usl{background:var(--usl-base,#0E1B2B)}' +
    /* 페이지마다 따로 있던 옛 로딩 표시는 이 화면이 끝날 때까지 숨긴다 */
    'html.usl #load,html.usl #boot{opacity:0!important;transition:none!important}' +
    '#usLoader{--w:clamp(84px,15vh,124px);position:fixed;inset:0;z-index:2147483647;overflow:hidden;contain:strict;' +
      'background:radial-gradient(120% 80% at 50% 44%,#1a3150 0,#0E1B2B 48%,#070e18 100%);transition:opacity ' + FADE + 'ms ease;-webkit-user-select:none;user-select:none}' +
    '#usLoader.usl-out{opacity:0;pointer-events:none}' +
    '#usLoader .usl-th{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}' +
    '#usLoader .usl-bg{position:absolute;inset:0;background:center/cover no-repeat;opacity:.2}' +
    '#usLoader .usl-c{position:absolute;top:0;height:100%;width:18px;margin-left:-9px;overflow:hidden}' +
    '#usLoader .usl-d{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;' +
      'font:700 var(--f)/1.24 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;will-change:transform;animation:usl-fall var(--t) linear var(--s) infinite}' +
    '#usLoader .usl-d i{font-style:normal}' +
    '@keyframes usl-fall{from{transform:translateY(-100%)}to{transform:translateY(190px)}}' +
    '#usLoader .usl-u{position:absolute;left:50%;top:46%;width:var(--w);height:calc(var(--w)*43/42);margin:calc(var(--w)*-43/84) 0 0 calc(var(--w)*-.5);overflow:visible}' +
    /* 64×64 우산 좌표 상자. 라이브 비가 이 좌표에 맞춰 그려진다 */
    '#usLoader .usl-l{position:absolute!important;left:calc(50% - var(--w)*32/42);top:calc(46% - var(--w)*34.5/42);width:calc(var(--w)*64/42);height:calc(var(--w)*64/42);opacity:.8}' +
    /* 우산에서 멀어질수록 옅어져 뒤쪽 비와 이어진다 */
    '#usLoader .usl-l canvas{-webkit-mask-image:radial-gradient(46% 66% at 50% 80%,#000 28%,rgba(0,0,0,.45) 58%,transparent 100%);mask-image:radial-gradient(46% 66% at 50% 80%,#000 28%,rgba(0,0,0,.45) 58%,transparent 100%);animation:usl-in .6s ease backwards}' +
    '@keyframes usl-in{from{opacity:0}}' +
    '#usLoader .usl-roof{transition:opacity .5s}#usLoader.usl-live .usl-roof{opacity:0}' +
    '#usLoader .usl-b{position:absolute;left:50%;top:calc(46% + var(--w)*.512 + 34px);width:132px;height:2px;margin-left:-66px;border-radius:2px;background:rgba(244,201,93,.2);overflow:hidden}' +
    '#usLoader .usl-b i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#c99a3a,#f4c95d 70%,#ffe6a3);transform-origin:left;transform:scaleX(.03);animation:usl-fill 16s cubic-bezier(.12,.62,.24,1) forwards}' +
    '@keyframes usl-fill{to{transform:scaleX(.94)}}' +
    '#usLoader .usl-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '@media (prefers-reduced-motion:reduce){#usLoader .usl-d{animation-play-state:paused}}' +
    '@media print{#usLoader{display:none}}';

  /* ───── 비 ───── */
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function column(left, height, size, alpha) {
    var n = 6 + Math.floor(rnd() * 5), gold = rnd() < .45, h = '', dur = 5.5 + rnd() * 5, i;
    for (i = 0; i < n; i++) {
      /* 아래쪽(앞머리)이 가장 밝고 위로 갈수록 옅다 */
      var a = alpha * Math.pow((i + 1) / n, 1.5);
      h += '<i style="color:rgba(' + (gold ? '244,201,93' : '232,240,255') + ',' + a.toFixed(3) + ')">' + (rnd() < .5 ? 0 : 1) + '</i>';
    }
    return '<div class="usl-c" style="left:' + left + (height ? ';height:' + height : '') + '"><div class="usl-d" style="--f:' + size + 'px;--t:' + dur.toFixed(2) + 's;--s:-' + (rnd() * dur).toFixed(2) + 's">' + h + '</div></div>';
  }
  function rain() {
    var h = '', per = Math.min(44, Math.ceil(Math.max(innerWidth || 0, screen.width || 0) / 2 / 25)), i, x, y;
    for (i = 0; i < per; i++) [-1, 1].forEach(function (s) {
      var gap = i * 25 + rnd() * 8;
      h += column('calc(50% ' + (s < 0 ? '-' : '+') + ' (var(--w)*.58 + ' + gap.toFixed(1) + 'px))', '', 11 + Math.floor(rnd() * 6), .3 + rnd() * .32);
    });
    h += '<div class="usl-roof">';
    /* 라이브 비가 올 때까지 우산 위로 떨어지는 비: 갓 곡선(중심 32, 반지름 18) 바로 안쪽에서 끝나 갓 뒤로 숨는다 */
    for (x = 17; x <= 47; x += 5) {
      if (x === 32) continue;
      y = 38 - 18 * Math.sqrt(1 - Math.pow((x - 32) / 18, 2)) + 1;
      h += column('calc(50% + var(--w)*' + ((x - 32) / 42).toFixed(4) + ')', 'calc(46% - var(--w)*' + ((43 / 2 - (y - 13)) / 42).toFixed(4) + ')', 11, .3 + rnd() * .3);
    }
    return h + '</div>';
  }

  /* 우산에 맞고 튕기는 비(헤더와 같은 코드). 3D 준비로 바빠도 끊기지 않게 워커가 그린다 */
  function live(me) {
    function on() {
      if (el !== me || me.usl || !window.UsanLogoLive) return;
      me.usl = window.UsanLogoLive.mount(me.querySelector('.usl-l'), { view: [-28, -64, 120], frame: false, worker: true });
      if (me.usl) me.classList.add('usl-live');
    }
    if (window.UsanLogoLive) return on();
    var s = doc.createElement('script'); s.async = true; s.src = LIVE_URL; s.onload = on; (doc.head || root).appendChild(s);
  }

  /* ───── 보이기 ───── */
  var el = null, style = null, timer = 0, shownAt = 0, loadedAt = 0, bootGone = 0, errAt = 0, done = false;
  function lang() {
    var l = '';
    try { l = new URLSearchParams(location.search).get('lang') || localStorage.getItem('usan_lang') || ''; } catch (e) {}
    l = (l || root.lang || 'ko').toLowerCase();
    if (/^zh/.test(l)) return /tw|hk|hant/.test(l) ? 'zh-TW' : 'zh-CN';
    return TXT[l.slice(0, 2)] ? l.slice(0, 2) : 'ko';
  }
  /* 지도에서 보기 방식을 바꿀 때 넘겨받은 직전 지도 그림. 지우는 일은 지도 쪽 us-boot-text 가 한다 */
  function veil() {
    try {
      var v = JSON.parse(sessionStorage.getItem('usannote_veil') || 'null');
      return v && Date.now() - v.t < 15000 && /^data:image\//.test(v.img) ? v.img : '';
    } catch (e) { return ''; }
  }
  function show() {
    if (el) return;
    if (!style) { style = doc.createElement('style'); style.id = 'usLoaderCss'; style.textContent = CSS; (doc.head || root).appendChild(style); }
    seed = 7; done = false; bootGone = 0; shownAt = Date.now();
    el = doc.createElement('div'); el.id = 'usLoader'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="usl-th"' + (theme ? ' style="opacity:1;background:' + glow(theme) + '"' : '') + '></div><div class="usl-bg"></div><div aria-hidden="true">' + rain() + '</div><div class="usl-l" aria-hidden="true"></div>' + UMBRELLA + '<div class="usl-b" aria-hidden="true"><i></i></div><span class="usl-t">' + TXT[lang()] + '</span>';
    var img = isMap && veil();
    if (img) el.querySelector('.usl-bg').style.backgroundImage = 'url("' + img + '")';
    if (theme) root.style.setProperty('--usl-base', shade(THEMES[theme], .31));
    root.classList.add('usl');
    root.appendChild(el); /* body 가 만들어지기 전이라 html 바로 아래에 둔다 */
    live(el);
    clearInterval(timer); timer = setInterval(check, 60);
  }

  /* ───── 준비 확인 ───── */
  function has(c) { return root.classList.contains(c) || !!(doc.body && doc.body.classList.contains(c)); }
  function failed() {
    if (isMap) return false;
    var f = doc.getElementById('fail');
    return has('nogl') || has('failed') || !!(f && !f.hidden) || !!doc.querySelector('#load>p:not([id])');
  }
  function ready() {
    if (isMap) {
      /* us-boot 는 제목·재생 바가 준비되면 풀린다. 지구본의 첫 그림은 그 뒤일 수 있어 한 번 더 본다 */
      if (!doc.body || root.classList.contains('us-boot')) { bootGone = 0; return false; }
      if (!bootGone) bootGone = Date.now();
      var G = window.EXPLORATION_GLOBE;
      try { if (G && ((G.state && G.state().renderCount > 1) || (G.mode && G.mode() === '2d'))) return true; } catch (e) {}
      return Date.now() - bootGone > 6000;
    }
    return has('ready') || !!(window.SR && window.SR.ready) || !!(window.__PLAYER && window.__PLAYER.ready) || !!doc.querySelector('html[data-ready="1"],body[data-ready="1"]');
  }
  function check() {
    if (done) return;
    if (failed()) return finish(true);
    if (ready()) {
      done = true; clearInterval(timer);
      /* 준비 신호 뒤 실제로 두 프레임이 그려진 다음 연다 */
      requestAnimationFrame(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { finish(false); }); }); });
      return;
    }
    /* 준비 신호 전에 페이지 스크립트가 멈춘 경우(3D 를 열 수 없는 기기 등): 4초를 더 기다려 보고 연다 */
    if (errAt && Date.now() - errAt > 4000) return finish(true);
    /* 어떤 신호도 오지 않으면 문서를 다 받은 지 40초 뒤에 연다. 페이지의 원래 화면(오류 안내 포함)이 보인다 */
    if (doc.readyState === 'complete') { if (!loadedAt) loadedAt = Date.now(); if (Date.now() - Math.max(loadedAt, shownAt) > 40000) finish(true); }
  }

  /* ───── 장면 → 조작 버튼 순서로 나타나기 ───── */
  var MAP_HUD = 'header,#gvFooter>*,#miniBar,.tg-pill,#zoomGauge,#timelinePanel,#goldChip,#fsWm,.wm,.gv-chip,.gv-edge,#mapCtrl,#mvTabs,#mvAuto,#viewSwitch,#gvCap';
  function hudParts() {
    if (isMap) return [].slice.call(doc.querySelectorAll(MAP_HUD));
    var l = [].slice.call(doc.body.children), s = doc.getElementById('stage'), h = doc.getElementById('museum-hud');
    if (h && h.parentNode === root) l.push(h); /* 박물관 공용 버튼은 html 바로 아래에 있다 */
    /* 장면(#stage)을 감싼 상자가 있으면 상자 대신 그 안의 요소를 하나씩 다룬다 */
    if (s && s.parentNode !== doc.body) l = l.filter(function (e) { return !e.contains(s); }).concat([].slice.call(s.parentNode.children));
    if (s) l = l.concat([].slice.call(s.children));
    return l.filter(function (e) { return !/^(CANVAS|SCRIPT|STYLE|TEMPLATE|DIALOG)$/.test(e.tagName) && !/^(stage|load|boot|fail|no|nogl)$/.test(e.id); });
  }
  function finish(quick) {
    done = true; clearInterval(timer);
    var me = el; if (!me) return;
    if (!quick) {
      var bar = me.querySelector('.usl-b i');
      if (bar.animate) {
        bar.animate([{ transform: getComputedStyle(bar).transform }, { transform: 'scaleX(1)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
        /* 페이지의 CSS 는 건드리지 않는다. 애니메이션이 끝나면 원래 투명도로 돌아간다 */
        hudParts().forEach(function (e) {
          var opt = { duration: HUD_FADE, delay: HUD_DELAY, easing: 'ease-out', fill: 'backwards' };
          e.animate([{ opacity: 0 }, {}], opt);
          /* 지도 워터마크는 투명도가 !important 로 고정돼 있어 filter 로 같은 효과를 낸다 */
          if (e.matches('.wm,#fsWm')) e.animate([{ filter: 'opacity(0)' }, { filter: 'opacity(1)' }], opt);
        });
      }
    }
    if (quick) root.classList.remove('usl'); /* 옛 로딩 자리에 오류 안내를 쓰는 편이 있어 바로 돌려준다 */
    me.classList.add('usl-out');
    setTimeout(function () {
      if (me.usl) me.usl.destroy();
      me.remove(); if (el !== me) return;
      el = null; root.classList.remove('usl'); root.style.removeProperty('--usl-base');
      window.UsannoteLoader.shown = false;
    }, FADE + 60);
  }

  window.UsannoteLoader = { version: '2.2', shown: true, theme: '', themeFrom: '' };
  findTheme();
  show();
  if (!isMap) addEventListener('error', function (e) { if (!errAt && !done && e.error) errAt = Date.now(); });
  /* 지도에서 보기 방식을 바꾸면 us-boot 가 다시 붙고 새로 읽는다. 그 순간부터 같은 화면으로 덮는다 */
  if (isMap) new MutationObserver(function () {
    if (!el && root.classList.contains('us-boot')) { window.UsannoteLoader.shown = true; show(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
