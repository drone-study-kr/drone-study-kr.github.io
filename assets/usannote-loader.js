/* 우산노트 공용 로딩 화면 v2.7.1 (2026-12-31)
   지도 9편 · museum/ 12편 · specials/ 5편이 함께 쓰는 단일 스크립트. 모양은 이 파일에서만 바꾼다.

   · 화면에는 마크 하나만 둔다. 어느 언어에서도 이름 글자를 쓰지 않고, 금색 네모 테두리도 없다. 시계는 뜻이 있는 두 순간(5초 지연 · 준비 완료)에만 잠깐 나타난다
   · 우산: 얇은 한 줄(굵기 1.5). 바깥 둘레(반지름 19.6)와 꼭지 끝(15.6)은 헤더 우산과 같다. 안쪽 면은 카테고리 시그니처 색(색을 못 찾으면 네이비)
     홈 첫 화면(index.html #usanSplash)의 SVG 도 같은 도형이다. 고치면 두 곳을 함께 고친다
   · 시간별 동작(화면이 뜬 때부터). 애니메이션을 보여 주려고 기다리게 하지 않는다. 준비되면 어느 때든 바로 끝낸다
       0.3초 전      어두운 바탕만. 이때 준비되면 우산·비·막대 없이 그대로 작품으로
       0.3 ~ 0.9초   접힌 우산이 올라와 활짝 펴지며 둘레의 0·1 을 털어 낸다
       3초부터       막대 아래 점 3개 = 실제 단계(① 문서 받음 ② 자료 받음 ③ 첫 3D 프레임). 켜진 점이 끝난 단계, 깜빡이는 점이 지금 단계
       5초부터       우산 속에 금색 시계가 나타나 천천히 돈다(지연 안내). 화면 읽기 프로그램에는 5개국어 문장으로 알린다
       준비 완료      막대가 끝까지 차고 → 우산 속에서 금색 시계가 한 번 빛나고 → 0.25초 페이드로 작품이 나타난다(합쳐 0.45초)
   · 눈에 보이는 글자·숫자·로고·소리는 넣지 않는다. 우산·시계·막대는 CSS(transform·opacity), 비는 scene() 이 워커에서 그린다
   · 비: 테마색 숫자가 하나씩 드문드문 잔잔하게 떨어진다(꼬리를 달거나 줄지어 채우지 않는다). 우산 아래는 비어 있다
     숫자마다 깊이가 다르다. 위에서 끝나는 것은 멀어서 작고 옅고 느리며, 아래에서 끝나는 것은 가까워서 크고 진하다
     끝나는 모습은 톡톡 튀기 · 잔물결 · 공중에서 옅어지기 · 화면 밖으로 나가기 네 가지. 지붕에 닿은 것은 튕기고 곡면을 타고 처마 밖으로 떨어진다
   · 배경: 홈 카드 띠와 같은 카테고리 6색의 어두운 그라데이션
     색은 자동으로 정해진다. ① <meta name="usan-theme" content="war"> ② assets/theme-map.json 의 파일 이름
     ③ 홈(index.html) 카드의 data-topic ④ 모두 없으면 딥 네이비. 새 작품은 홈 카드만 올리면 되고 따로 적을 것이 없다
     색 값도 assets/theme-map.json 한 곳에만 있다(이 파일과 index.html 에는 없다)
   · 홈(index.html)은 이 파일을 data-home 으로 불러 카드 색(--card-accent)과 첫 화면의 비(우산 없이 같은 scene)만 넣는다. 로딩 화면은 만들지 않는다
   · 막대: 얇은 골드. 실제 전송량이 아니라 시간에 따라 천천히 차오르고, 첫 3D 프레임이 준비되면 끝까지 찬다
   · 첫 3D 프레임 전에는 조작 버튼·usannote.com 을 덮고, 준비되면 장면 → 조작 버튼 순서로 부드럽게 나타난다

   연결: <head> 의 viewport 메타 바로 뒤에 defer 없이 한 줄. 첫 그림보다 먼저 실행돼야 한다.
   우산을 캔버스나 메인 스레드 코드로 그리지 말 것: 무거운 편은 본문 스크립트가 몇 초씩 스레드를 잡아 워커가 늦게 뜬다. CSS 우산은 그동안에도 제때 펴진다.
   촬영용 주소(?clean · shorts · still · notext · embed)와 홈의 60초 미리보기(?preview=60)에서는 만들지 않는다. */
(function () {
  'use strict';
  if (window.UsannoteLoader) return;

  var doc = document, root = doc.documentElement;
  var tag = doc.currentScript, BASE = (tag && tag.src) || new URL('/assets/', location.href).href;

  /* ───── 카테고리 색 ───── assets/theme-map.json 한 곳에서 읽는다 */
  var THEMES = {}, TOPIC = {}, WORKS = {}, TONE = {}; /* 이름 → 색 · 홈 카드의 data-topic → 이름 · 파일 이름 → 이름 */
  function known(n) { n = (n || '').trim(); n = TOPIC[n] || n; return THEMES.hasOwnProperty(n) ? n : ''; }
  function fileName(u) { return u.replace(/^.*\//, '').replace(/\.html$/, ''); }
  function learn(map) {
    var c = map.categories, k;
    for (k in c) if (/^#[0-9a-f]{6}$/i.test(c[k].color)) { THEMES[k] = c[k].color; TONE[k] = c[k].loader || {}; TOPIC[c[k].topic] = k; (c[k].works || []).forEach(function (f) { WORKS[fileName(f)] = k; }); }
    return map;
  }

  /* 홈: data-topic 이 같은 카드 모두에 색을 넣는다. data-topic 을 빠뜨린 카드는 링크의 파일 이름으로 찾아 붙인다 */
  if (tag && tag.hasAttribute('data-home')) {
    /* 첫 화면의 비. 먼저 온 쪽이 기다리지 않도록 이 파일과 첫 화면 스크립트가 서로 부른다. 우산은 첫 화면의 SVG 가 그린다 */
    window.UsannoteRain = function () { var sp = doc.getElementById('usanSplash'); if (sp && !sp.usl && sp.querySelector('.usl-cv')) sp.usl = stage(sp, true); };
    window.UsannoteRain();
    fetch(new URL('theme-map.json?v=5', BASE).href).then(function (r) { return r.json(); }).then(function (map) {
      learn(map);
      var css = ':root{--card-accent:' + map.fallback + Object.keys(THEMES).map(function (k) { return ';--cat-' + k.replace(/_/g, '-') + ':' + THEMES[k]; }).join('') + '}', t, st = doc.createElement('style');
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

  var FADE = 250, HOLD = 300, OPENED = 900, GLINT = 200, HUD_DELAY = 140, HUD_FADE = 360;
  var isMap = /-map(\.html)?$/.test(location.pathname);
  var TXT = { ko: '불러오는 중', en: 'Loading', ja: '読み込み中', 'zh-TW': '載入中', 'zh-CN': '加载中' };
  var LATE = { ko: '시간이 조금 더 걸리고 있습니다', en: 'This is taking a little longer', ja: 'もう少し時間がかかっています', 'zh-TW': '還需要一點時間', 'zh-CN': '还需要一点时间' };

  var theme = '', themeFrom = '';
  /* 어둡게 하면 색끼리 비슷해져, 채도를 조금 올린 뒤 어둡게 한다 */
  function shade(hex, k, sat) {
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }), l = c[0] * .299 + c[1] * .587 + c[2] * .114;
    return 'rgb(' + c.map(function (v) { return Math.round(Math.max(0, Math.min(255, l + (v - l) * (sat || 1.5))) * k); }).join(',') + ')';
  }
  /* 가운데 은은한 조명은 그대로 두고 둘레만 loader.dark 배로 어둡게 한다(theme-map.json 에 적은 카테고리만) */
  function glow(n) { var h = THEMES[n], d = TONE[n].dark || 1, t = TONE[n].sat; return 'radial-gradient(120% 80% at 50% 44%,' + shade(h, .56, t) + ' 0,' + shade(h, .31 * d, t) + ' 48%,' + shade(h, .14 * d, t) + ' 100%)'; }
  function rain() { return TONE[theme].rain ? shade(TONE[theme].rain, 1, 1) : shade(THEMES[theme], 1.25); }
  function paint() { root.style.setProperty('--usl-base', shade(THEMES[theme], .31 * (TONE[theme].dark || 1), TONE[theme].sat)); root.style.setProperty('--usl-umb', THEMES[theme]); root.style.setProperty('--usl-ink', rain()); if (el && el.scene) el.scene.look(); }
  function setTheme(n, from) {
    if (!n || (n === theme && from === themeFrom)) return;
    theme = n; themeFrom = from;
    if (window.UsannoteLoader) { window.UsannoteLoader.theme = n; window.UsannoteLoader.themeFrom = from; }
    if (!el) return;
    var t = el.querySelector('.usl-th'); t.style.background = glow(n); t.style.opacity = 1;
    paint();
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
    try { var x = new XMLHttpRequest(); x.open('GET', new URL('theme-map.json?v=5', BASE).href, false); x.send(); if (x.status === 200) learn(JSON.parse(x.responseText)); } catch (e) {}
    if (fromMeta()) return;
    /* 이 스크립트보다 뒤에 적힌 meta 도 우선한다 */
    doc.addEventListener('DOMContentLoaded', fromMeta);
    var n = known(WORKS[pathKey(location.href).split('/').pop()]);
    if (n) return setTheme(n, 'map');
    /* 목록에 없는 새 작품: 홈 카드에서 찾는다. 못 찾으면 딥 네이비 그대로 */
    if (window.fetch) fetch(new URL('../', BASE).href).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (html) { if (!fromMeta()) setTheme(fromHome(html), 'home'); }).catch(function () {});
  }

  /* 우산: 얇은 한 줄(굵기 1.5), 홈 첫 화면의 SVG 와 같은 도형. 조각마다 svg 를 나눠야 본문이 멈춰 있어도 브라우저가 따로 움직여 준다 */
  function part(cls, d, more) { return '<svg class="' + cls + '" viewBox="11 13 42 43" focusable="false"><path d="' + d + '" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"' + (more || '') + '/></svg>'; }
  var HANDS = ['M32 29.5l4.8 2.6', 'M32 29.5v-6'], DOT = 'M32 29.5h.01', GOLD = ' style="stroke:#F4C95D;stroke-width:1.8"', LIT = ' style="stroke:#FFF5D2;stroke-width:1.8"';
  var UMBRELLA = '<div class="usl-u" aria-hidden="true"><div class="usl-m">' +
    part('usl-h', 'M32 38v11a4.5 4.5 0 0 1-9 0') +
    part('usl-c0', 'M32 19.15c-1.78 0-3.2 11.3-3.2 25.45h6.4c0-14.15-1.42-25.45-3.2-25.45zM32 19.15v-2.8', ' class="usl-f"') +
    part('usl-c1', 'M32 19.15c10.47 0 18.85 8.38 18.85 18.85c-3.77-2.83-7.54-2.83-9.425 0-2.83-2.83-6.6-2.83-9.425 0-2.83-2.83-6.6-2.83-9.425 0-1.885-2.83-5.655-2.83-9.425 0c0-10.47 8.38-18.85 18.85-18.85zM32 19.15v-2.8', ' class="usl-f"') +
    '<div class="usl-k">' + part('usl-kh', HANDS[0], GOLD) + part('usl-km', HANDS[1], GOLD) + part('', DOT, ' style="stroke:#F4C95D;stroke-width:2.6"') + '</div>' +
    '<div class="usl-kl"><b></b>' + part('usl-kh', HANDS[0], LIT) + part('usl-km', HANDS[1], LIT) + part('', DOT, ' style="stroke:#FFF5D2;stroke-width:2.6"') + '</div></div></div>';

  /* 펴지는 순간 바깥으로 털려 나가는 숫자 8개 + 워커가 늦게 뜰 때를 메우는 예비 비(한 줄기 = 숫자 하나 + 떨어진 자리의 물결). 모두 CSS 라 본문이 멈춰 있어도 움직인다 */
  function rnd(a, b) { return a + (b - a) * Math.random(); }
  function fling() {
    var h = '', i, a, d; for (i = 0; i < 8; i++) { a = -Math.PI * (i + rnd(.2, .8)) / 8; d = rnd(.95, 1.5); h += '<i style="--x:calc(var(--w)*' + (Math.cos(a) * d).toFixed(2) + ');--y:calc(var(--w)*' + (Math.sin(a) * d * .8).toFixed(2) + ');--r:' + Math.round(rnd(-260, 260)) + 'deg;font-size:' + Math.round(rnd(10, 16)) + 'px">' + (i % 2) + '</i>'; }
    return '<div class="usl-z" aria-hidden="true">' + h + '</div>';
  }
  function spare() {
    var n = Math.round(Math.min(18, Math.max(9, innerWidth / 60))), h = '', i, x, y, side, t, u = Math.min(124, Math.max(84, innerHeight * .15)), W = innerWidth, H = innerHeight;
    for (i = 0; i < n; i++) {
      x = 8 + (W - 16) * ((i * .618034 + .2) % 1); y = H * (.08 + .9 * ((i * .7549 + .1) % 1)); side = x < W / 2 ? -1 : 1;
      if (Math.abs(x - W / 2) < u * .47 + 24) { if (y > H * .46 - u * .55) y = rnd(.06, .8) * (H * .46 - u * .55); }      /* 우산 자리에서는 지붕보다 위에서만 */
      t = rnd(3, 5); h += '<i style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--t:' + t.toFixed(2) + 's;--s:' + (.7 - rnd(0, t)).toFixed(2) + 's;--a:' + rnd(.45, .95).toFixed(2) + ';font-size:' + Math.round(rnd(9, 18)) + 'px"><b>' + (i % 2) + '</b><u></u></i>';
    }
    return '<div class="usl-r" aria-hidden="true">' + h + '</div>';
  }

  var CSS =
    'html.usl{background:var(--usl-base,#0E1B2B)}' +
    /* 페이지마다 따로 있던 옛 로딩 표시는 이 화면이 끝날 때까지 숨긴다 */
    'html.usl #load,html.usl #boot{opacity:0!important;transition:none!important}' +
    '#usLoader{--w:clamp(84px,15vh,124px);position:fixed;inset:0;z-index:2147483647;overflow:hidden;contain:strict;' +
      'background:radial-gradient(120% 80% at 50% 44%,#1a3150 0,#0E1B2B 48%,#070e18 100%);transition:opacity ' + FADE + 'ms ease;-webkit-user-select:none;user-select:none}' +
    '#usLoader.usl-out{opacity:0;pointer-events:none}' +
    '#usLoader .usl-th{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}' +
    '#usLoader .usl-bg{position:absolute;inset:0;background:center/cover no-repeat;opacity:.2}' +
    /* 0.3초 안에 준비되면 우산·비·막대는 아예 나타나지 않는다 */
    '#usLoader .usl-cv,#usLoader .usl-b{animation:usl-in .18s ease ' + HOLD + 'ms backwards}@keyframes usl-in{from{opacity:0}}' +
    '#usLoader .usl-cv{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#usLoader .usl-p{position:absolute;left:50%;top:calc(46% + var(--w)*.512 + 50px);display:flex;gap:10px;transform:translateX(-50%);animation:usl-in .5s ease 3s backwards}' +
    '#usLoader .usl-p i{width:5px;height:5px;border-radius:50%;background:#F4C95D;opacity:.22}#usLoader .usl-p i.on{opacity:.95}#usLoader .usl-p i.now{animation:usl-now 1.4s ease-in-out infinite alternate}@keyframes usl-now{to{opacity:.7}}' +
    '#usLoader .usl-z,#usLoader .usl-r{position:absolute;inset:0;color:var(--usl-ink,#F4C95D);font:700 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}#usLoader .usl-z i,#usLoader .usl-r i{position:absolute;font-style:normal}' +
    '#usLoader .usl-z i{left:50%;top:44%;margin:-6px 0 0 -4px;opacity:0;animation:usl-z .75s cubic-bezier(.1,.7,.3,1) ' + (HOLD + 330) + 'ms}@keyframes usl-z{0%{opacity:0;transform:translate(calc(var(--x)*.42),calc(var(--y)*.42))}8%{opacity:1}55%{opacity:.9}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}' +
    '#usLoader .usl-r{opacity:1;animation:usl-in .4s ease 700ms backwards;transition:opacity .35s}#usLoader.usl-live .usl-r{opacity:0}#usLoader.usl-live .usl-r *{animation-play-state:paused}' +
    '#usLoader .usl-r b{position:absolute;left:-.3em;top:-1em;opacity:0;animation:usl-fall var(--t) linear var(--s) infinite}' +
    '@keyframes usl-fall{0%{transform:translateY(-210px);opacity:0}16%{opacity:var(--a)}69%{transform:none;opacity:var(--a)}70%,100%{transform:none;opacity:0}}' +
    '#usLoader .usl-r u{position:absolute;left:-13px;top:-5px;width:26px;height:9px;border:1px solid;border-radius:50%;opacity:0;animation:usl-ring var(--t) ease-out var(--s) infinite}@keyframes usl-ring{0%,69%{transform:scale(.1);opacity:0}71%{opacity:var(--a)}100%{transform:none;opacity:0}}' +
    '#usLoader .usl-u{position:absolute;left:50%;top:46%;width:var(--w);height:calc(var(--w)*43/42);margin:calc(var(--w)*-43/84) 0 0 calc(var(--w)*-.5)}' +
    '#usLoader .usl-u div,#usLoader .usl-u svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}#usLoader .usl-f{fill:var(--usl-umb,#12294B);transition:fill .3s}' +
    /* 펴지기 1.1초(0.3초 뒤 시작): 올라옴 → 웅크림 → 활짝 → 좌우로 털기. 끝 모양이 기본값이라 움직임을 끄면 펴진 우산이 그대로 보인다 */
    '#usLoader .usl-m{transform-origin:50% 77.9%;will-change:transform,opacity;animation:usl-m 1.1s ' + HOLD + 'ms backwards}' +
    '@keyframes usl-m{0%{transform:translateY(46%);opacity:0;animation-timing-function:cubic-bezier(.2,.8,.3,1)}16%{transform:none;opacity:1}27%{transform:translateY(8%);animation-timing-function:cubic-bezier(.2,.8,.3,1)}38%{transform:translateY(-9%)}50%{transform:rotate(6deg)}62%{transform:rotate(-4.5deg)}74%{transform:rotate(2.4deg)}86%{transform:rotate(-1deg)}100%{transform:none}}' +
    '#usLoader .usl-c0{opacity:0;animation:usl-c0 1.1s ' + HOLD + 'ms backwards}@keyframes usl-c0{0%,27%{opacity:1}28%{opacity:0}}' +
    '#usLoader .usl-c1{transform-origin:50% 14.3%;will-change:transform,opacity;animation:usl-c1 1.1s ' + HOLD + 'ms backwards}@keyframes usl-c1{0%,27%{transform:scale(.24,1.32);opacity:0;animation-timing-function:cubic-bezier(.2,.7,.3,1)}28%{transform:scale(.3,1.3);opacity:1}38%{transform:scale(1.08,.96)}46%{transform:scale(.98,1.015)}54%{transform:none}}' +
    /* 시계: 평소에는 보이지 않는다. 5초가 지나면 나타나 천천히 돈다 */
    '#usLoader .usl-u .usl-k{opacity:0;animation:usl-k .7s ease 5s forwards}@keyframes usl-k{to{opacity:1}}' +
    '#usLoader .usl-kh,#usLoader .usl-km{transform-origin:50% 38.4%;animation:usl-turn 3s linear 5s infinite}#usLoader .usl-kh{animation-duration:36s}@keyframes usl-turn{to{transform:rotate(360deg)}}' +
    /* 다 준비되면 금색 시계가 한 번 은은하게 빛난다 */
    '#usLoader .usl-kl b{position:absolute;left:14%;top:3%;width:72%;height:70.7%;border-radius:50%;background:radial-gradient(circle,rgba(255,226,140,.62) 0,rgba(255,214,110,.22) 45%,rgba(255,214,110,0) 70%)}' +
    '#usLoader .usl-u .usl-kl{opacity:0}#usLoader.usl-lit .usl-u .usl-kl{animation:usl-lit .5s ease-out}@keyframes usl-lit{40%,60%{opacity:1}}' +
    '#usLoader .usl-b{position:absolute;left:50%;top:calc(46% + var(--w)*.512 + 34px);width:132px;height:2px;margin-left:-66px;border-radius:2px;background:rgba(244,201,93,.2);overflow:hidden}' +
    '#usLoader .usl-b i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#c99a3a,#f4c95d 70%,#ffe6a3);transform-origin:left;transform:scaleX(.03);animation:usl-fill 16s cubic-bezier(.12,.62,.24,1) forwards}' +
    '@keyframes usl-fill{to{transform:scaleX(.94)}}' +
    '#usLoader .usl-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '@media (prefers-reduced-motion:reduce){#usLoader .usl-p i.now{animation:none;opacity:.5}#usLoader .usl-u,#usLoader .usl-u *,#usLoader .usl-z *{animation:none!important}#usLoader .usl-r{display:none}}' +
    '@media print{#usLoader{display:none}}';

  /* ───── 비 ───── 워커 안에서 이 함수가 그대로 돌아간다(바깥 변수를 쓰지 않는다)
     · 숫자 하나씩, 저마다 다른 자리에서 나타나 다른 높이에서 끝난다. 화면 폭 390 에서 양옆 3개·우산 위 3개, 1280 에서 8개·4개
     · 우산은 CSS 가 그린다(UMBRELLA). 시각은 같은 시계(at)로 재서, 펴지는 순간 둘레의 0·1 을 털어 내고 그 뒤로 우산 아래에는 비가 오지 않는다
     · 워커가 늦게 뜨면 이미 펴진 우산 위로 비가 서서히 나타난다 */
  function scene(say) {
    var c, g, bare = false, dead = false, W = 0, H = 0, q = 1, s = 2, cx = 0, cy = 0, R = 40, still = false, ink = 'rgb(244,201,93)', at = 0, ease = 0;
    var drops = [], bits = [], rips = [], rolls = [], t = 0, last = 0, open = false, shook = 0, gr = .37, load = 1, seen = 0, sum = 0;
    var FONT = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', POP = .3, TAU = Math.PI * 2;
    function rnd(a, b) { return a + (b - a) * Math.random(); }
    function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
    function out3(u) { return 1 - Math.pow(1 - lim(u, 0, 1), 3); }
    /* 지붕 바깥선: 반지름 18 의 반원 + 선 두께 절반, 꼭지는 15.6 까지(17.2 - 1.6, usannote-logo-live.js 의 TOP 과 같다) */
    function roof(x) { var d = lim(Math.abs(x - cx) / s, 0, 19.59), y = 38 - Math.sqrt(384.16 - d * d); return cy + ((d < .75 ? 15.6 : y) - 34.5) * s; }
    function sides() { return Math.max(2, Math.round(lim(W / 150, 3, 9) * load)); }
    function count() { return sides() + (W < 700 ? 3 : 4); }      /* 앞쪽 번호는 양옆, 나머지는 우산 위 */

    function spawn(d, first) {
      var u, e, side; d.gone = 0; d.t = 0; d.ch = digit(); d.roof = d.i >= sides(); gr = (gr + .618034) % 1;
      if (d.roof) {      /* 우산 위: 지붕에 맞아 튕긴다. 숫자끼리 겹치지 않게 폭을 나누어 쓴다 */
        d.k = .5; d.fs = rnd(4.6, 5.2) * s; d.al = .8; d.v = rnd(9, 11) * s;
        d.x = cx + (((d.i - sides() + rnd(.2, .8)) / (count() - sides())) * 2 - 1) * R * .86; d.end = roof(d.x) - d.fs * .1; d.how = 'roof';
        d.y0 = d.end - rnd(40, 58) * s;
      } else {      /* 양옆: 끝나는 높이가 곧 깊이다. 왼쪽·오른쪽을 번갈아 쓰고 우산 곁은 비운다 */
        e = .3 + .72 * gr; d.k = lim((e - .3) / .65, 0, 1); side = d.i % 2 ? 1 : -1; u = R + 26; d.x = cx + side * (u + (W / 2 - u - 14) * rnd(.06, .96));
        d.end = H * e; d.fs = 10 + 7 * d.k + rnd(-.5, .5); d.al = .5 + .42 * d.k; d.v = 36 + 40 * d.k + rnd(-4, 4);
        u = Math.random(); d.how = e > .97 ? 'out' : e < .46 ? (u < .6 ? 'melt' : 'sink') : u < .46 ? 'hop' : u < .84 ? 'sink' : 'melt';
        if (d.how === 'out') d.end = H + 24;
        d.y0 = d.end - rnd(150, 210) - 130 * d.k;
      }
      d.y = first ? d.roof ? d.y0 + (d.end - d.y0) * (d.i * 2 % (count() - sides()) + rnd(.1, .5)) / (count() - sides()) : rnd(d.y0, d.end) : d.y0; d.wait = first ? 0 : rnd(.2, 1.6);
      return d;
    }
    function bit(x, y, a, v, ch, fs, life) { if (bits.length < 170) bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ch: ch, fs: fs, t: 0, life: life, r: rnd(-.3, .3), w: rnd(-7, 7) }); }
    function digit() { return Math.random() < .5 ? '0' : '1'; }
    function ring(d, k, al) { rips.push({ x: d.x, y: d.end + 2, k: k, al: al, t: 0, life: 1 + .5 * d.k }); }
    function land(d) {
      var i, a, z = .7 + .6 * d.k;
      if (d.how === 'roof') {      /* 지붕에 '톡': 튕기고, 곡면을 타고, 처마 바깥으로 */
        i = (d.x - cx) / s; a = Math.atan2(-Math.sqrt(384.16 - i * i), i);
        rolls.push({ x: 32 + i, y: (d.y - d.fs * .36 - cy) / s + 34.5, vx: 0, vy: 26, r: 0, w: 0, n: 0, t: 0, e: rnd(.4, .56), side: i < 0 ? -1 : 1, ch: d.ch, fs: d.fs });
        for (i = 0; i < 3; i++) bit(d.x, d.end, a + rnd(-.9, .9), rnd(36, 72), '', rnd(.7, 1.2), rnd(.28, .45));
      } else if (d.how === 'hop') {      /* 톡톡: 두 번 작게 튀고 사라진다 */
        rolls.push({ px: d.x, py: d.end, floor: d.end, vx: (d.x < cx ? -1 : 1) * rnd(7, 13) * z, vy: -rnd(68, 84) * z, r: 0, w: (d.x < cx ? -1 : 1) * rnd(.6, 1.3), t: 0, n: 0, ch: d.ch, fs: d.fs, al: d.al });
        ring(d, .7 * z, d.al * .75);
      } else if (d.how === 'sink') { ring(d, 1.25 * z, d.al); d.sink = 1; }
    }
    /* 튕기는 숫자. 지붕 쪽은 우산 좌표(64×64)로 계산한다: 중력 62 · 되튐 .40~.56 · 최대 46. usannote-logo-live.js 의 bounce() 와 같은 값 */
    function hopStep(o, dt) {
      o.t += dt; o.r += o.w * dt;
      if (o.px) { o.vy += 300 * dt; o.px += o.vx * dt; o.py += o.vy * dt; if (o.py > o.floor && o.vy > 0) { o.py = o.floor; o.vy *= -.5; if (++o.n > 1) { o.end = o.end || o.t; o.vx = o.w = o.vy = 0; } } if (o.end) o.py = o.floor; return o.end && o.t > o.end + .35; }
      for (var h = Math.min(4, Math.max(1, Math.round(dt * 60))), z = dt / h, rg = o.fs / s * .42, q2; h--;) {
        for (q2 = 0; q2 < 2; q2++) {
          var yy = q2 ? 16.35 : 38, rc = (q2 ? .75 : 19.6) + rg, dx = o.x - 32, dy = o.y - yy, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = dx / l, ny = dy / l, vn = o.vx * nx + o.vy * ny;
          if (l > rc + .02 || (!q2 && dy > 0)) continue; o.x = 32 + nx * rc; o.y = yy + ny * rc; if (vn >= 0) continue;
          var tx = -ny * o.side, ty = nx * o.side, vt = o.vx * tx + o.vy * ty, e = o.n ? .22 : o.e;
          if (!o.n++) { o.w = o.side * rnd(2, 5.5); vt += rnd(7, 14); } vt = vt * .985 + .35; o.vx = tx * vt - nx * vn * e; o.vy = ty * vt - ny * vn * e;
        }
        dx = Math.abs(o.x - 32); l = 19.9 + o.fs / s * .27; if (o.y > 37 && dx < l) { o.x = 32 + o.side * l; if (o.vx * o.side < 0) o.vx = 0; } if (dx > 24.6) { o.x = 32 + o.side * 24.6; o.vx *= .2; }
        o.vy = Math.min(o.vy + 62 * z, 46); o.x += o.vx * z; o.y += o.vy * z;
      }
      return o.t > 1.25;
    }
    /* 활짝: 우산 둘레에 있던 숫자를 바깥으로 털어 낸다 */
    function burst() {
      var i, d, a, y = cy + (31 - 34.5) * s; open = true;
      for (i = 0; i < drops.length; i++) {
        d = drops[i]; if (Math.abs(d.x - cx) > R * 1.5) continue; if (d.wait > 0) { spawn(d); continue; }
        if (d.y > y - R * 1.7 && d.y < y + R * 1.2) { a = Math.atan2(d.y - y - R * .35, d.x - cx); bit(cx + Math.cos(a) * Math.max(R * 1.05, Math.hypot(d.x - cx, d.y - y)), y + Math.sin(a) * R * 1.05, a, rnd(110, 190), d.ch, d.fs, rnd(.7, 1.05)); spawn(d); }
        else if (d.y >= y && Math.abs(d.x - cx) < R + 8) d.gone = .001;      /* 이미 우산 아래에 있던 비는 옅어지며 사라진다 */
      }
      for (i = 0; i < 8; i++) { a = -Math.PI * (i + rnd(.2, .8)) / 8; bit(cx + Math.cos(a) * R * 1.12, cy + 3.5 * s + Math.sin(a) * R * 1.12, a + rnd(-.16, .16), rnd(110, 200), digit(), rnd(10, 15), rnd(.7, 1.1)); }
      for (i = 0; i < 8; i++) { a = -Math.PI * Math.random(); bit(cx + Math.cos(a) * R * 1.06, cy + 3.5 * s + Math.sin(a) * R * 1.06, a, rnd(80, 190), '', rnd(.7, 1.3), rnd(.35, .7)); }
    }
    function shake(side) { for (var i = 0; i < 2; i++) bit(cx + side * R * rnd(.86, 1.1), cy + rnd(-6, 2) * s, side > 0 ? rnd(-.75, -.05) : Math.PI + rnd(.05, .75), rnd(80, 140), digit(), rnd(9, 13), rnd(.55, .8)); }

    function step(dt) {
      var i, d, n = count(); t += dt;
      while (drops.length < n) drops.push(spawn({ i: drops.length }, true)); if (drops.length > n) drops.length = n;
      if (!open && t >= POP + .06) burst();
      if (shook < 2 && t > POP + .34 + shook * .13) shake(shook++ ? -1 : 1);
      for (i = 0; i < n; i++) {
        d = drops[i]; if (d.wait > 0) { d.wait -= dt; continue; }
        d.y += d.v * dt; if (d.gone && (d.gone += dt) > .4) { spawn(d); continue; }
        if (d.y >= d.end) { land(d); if (d.how === 'sink') { d.y = d.end; d.v = 5; d.end = 1e9; d.how = ''; d.gone = .001; } else spawn(d); }
      }
      for (i = bits.length; i--;) {
        d = bits[i]; d.t += dt; d.vy += 300 * dt; d.vx *= 1 - .9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.w * dt;
        if (d.t >= d.life || (open && Math.abs(d.x - cx) < R + d.fs * .45 && d.y > roof(d.x) - d.fs * .2)) bits.splice(i, 1);
      }
      for (i = rolls.length; i--;) if (hopStep(rolls[i], dt)) rolls.splice(i, 1);
      for (i = rips.length; i--;) if ((rips[i].t += dt) > rips[i].life || (open && Math.abs(rips[i].x - cx) < R && rips[i].y > roof(rips[i].x))) rips.splice(i, 1);
    }

    function draw() {
      var i, d, a, z, r; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.save(); if (t > POP + .5) { g.beginPath(); g.rect(0, 0, W, H); g.rect(cx - R, cy + 3.5 * s, R * 2, H); g.clip('evenodd'); }      /* 우산 아래는 통째로 오려 낸다 */
      if (!bare && t > POP + .08 && t < POP + .5) { z = (t - POP - .08) / .42; g.globalAlpha = .6 * (1 - z) * (1 - z); g.lineWidth = (.9 * (1 - z) + .1) * s; g.beginPath(); g.arc(cx, cy + 3.5 * s, (21 + 17 * out3(z)) * s, Math.PI * 1.03, Math.PI * 1.97); g.stroke(); }
      for (i = 0; i < rips.length; i++) {      /* 떨어진 자리의 빗방울 물결 */
        d = rips[i]; g.lineWidth = 1.1;
        for (r = 0; r < 2; r++) { z = d.t / d.life - r * .2; if (z <= 0) continue; a = (2 + (11 + r * 2) * Math.pow(z, .7)) * d.k; g.globalAlpha = (r ? .5 : .9) * Math.pow(1 - z, 1.4) * d.al * lim(ease, 0, 1); g.beginPath(); g.ellipse(d.x, d.y, a, a * .36, 0, 0, TAU); g.stroke(); }
      }
      for (i = 0; i < drops.length; i++) {
        d = drops[i]; if (d.wait > 0) continue; a = d.al * lim(ease, 0, 1) * lim((d.y - d.y0) / 40, 0, 1) * (d.gone ? 1 - d.gone / .4 : 1); if (d.how === 'melt') a *= lim((d.end - d.y) / 70, 0, 1); if (a < .02) continue;
        g.globalAlpha = a; g.font = '700 ' + d.fs.toFixed(1) + 'px ' + FONT; g.fillText(d.ch, d.x, d.y);
      }
      for (i = 0; i < rolls.length; i++) {
        d = rolls[i]; g.save(); g.font = '700 ' + d.fs.toFixed(1) + 'px ' + FONT;
        if (d.px) { g.globalAlpha = d.al * (d.end ? lim(1 - (d.t - d.end) / .35, 0, 1) : 1); g.translate(d.px, d.py - d.fs * .36); } else { g.globalAlpha = .95 * lim(1 - (d.t - .75) / .5, 0, 1); g.translate(cx + (d.x - 32) * s, cy + (d.y - 34.5) * s); }
        g.rotate(d.r); g.fillText(d.ch, 0, d.fs * .36); g.restore();
      }
      for (i = 0; i < bits.length; i++) {
        d = bits[i]; g.globalAlpha = Math.pow(1 - d.t / d.life, .7);
        if (!d.ch) { g.beginPath(); g.arc(d.x, d.y, d.fs, 0, TAU); g.fill(); continue; }
        g.save(); g.translate(d.x, d.y); g.rotate(d.r); g.font = '700 ' + d.fs.toFixed(1) + 'px ' + FONT; g.fillText(d.ch, 0, d.fs * .36); g.restore();
      }
      g.restore(); g.globalAlpha = 1;
    }
    function frame(now) {
      if (dead) return; if (Date.now() < at) return requestAnimationFrame(frame);
      if (!last && !bare) { t = (Date.now() - at) / 1000; if (t > POP + .25) { open = true; shook = 2; } }
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      if (++seen > 5 && seen <= 50) { sum += dt; if (seen === 50 && sum / 45 > .03) load = .5; }      /* 느린 기기는 비를 절반으로 */
      ease += dt * 4; step(dt); draw(); if (say) { say(); say = null; } requestAnimationFrame(frame);
    }
    return function (m) {
      if (m.stop) { dead = true; return; }
      if (m.cv) { c = m.cv; g = c.getContext('2d'); still = m.still; at = m.at; if (m.bare) { bare = open = true; shook = 2; t = 9; } }
      if (m.ink) ink = m.ink;
      if (m.w) {
        var x = W ? m.w / W : 1, y = H ? m.h / H : 1; W = m.w; H = m.h; q = m.q; c.width = Math.round(W * q); c.height = Math.round(H * q);
        s = lim(H * .15, 84, 124) / 42; cx = W / 2; cy = H * .46; R = 19.6 * s;
        drops.forEach(function (d) { d.x *= x; d.y *= y; d.y0 *= y; d.end *= y; });
        if (x !== 1 || y !== 1) drops.forEach(function (d) { if (open && Math.abs(d.x - cx) < R + 12 && d.end > roof(d.x) - 1) spawn(d); });
      }
      if (still) { if (!open) { open = true; shook = 2; for (var i = 0; i < 90; i++) step(1 / 30); t = 9; ease = 1; bits = []; rolls = []; } draw(); }      /* 동작 줄이기: 펴진 우산과 비의 정지 화면 한 장 */
      else if (m.cv) requestAnimationFrame(frame);
    };
  }
  /* 워커로 시작하고, 안 되는 브라우저는 같은 함수를 본문에서 돌린다 */
  function stage(me, bare) {
    var w = null, run = null, url = '', still = false, ro = null;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    function size() { return { w: me.clientWidth || innerWidth, h: me.clientHeight || innerHeight, q: Math.min(window.devicePixelRatio || 1, 1.5) }; }
    function look() { return theme ? { ink: rain() } : {}; }
    function canvas() { var o = me.querySelector('.usl-cv'), n = doc.createElement('canvas'); n.className = 'usl-cv'; n.setAttribute('aria-hidden', 'true'); o.parentNode.replaceChild(n, o); return n; }
    function init(cv) { var m = size(), l = look(); m.cv = cv; m.still = still; m.bare = !!bare; m.ink = l.ink; m.at = bare ? 0 : shownAt + HOLD; return m; }
    function send(m) { if (w) w.postMessage(m); else if (run) run(m); }
    function live() { me.classList.add('usl-live'); }
    function here() { if (w) { w.terminate(); w = null; } if (me.parentNode) { run = scene(live); run(init(canvas())); } }
    var cv = canvas();
    try {
      url = URL.createObjectURL(new Blob(['var f=(' + scene + ')(function(){postMessage(1)});onmessage=function(e){f(e.data)}'], { type: 'text/javascript' }));
      w = new Worker(url); w.onerror = here; w.onmessage = live; var off = cv.transferControlToOffscreen(); w.postMessage(init(off), [off]);
    } catch (e) { here(); }
    if (window.ResizeObserver) { var k = innerWidth + 'x' + innerHeight; ro = new ResizeObserver(function () { var m = size(), n = m.w + 'x' + m.h; if (n !== k) { k = n; send(m); } }); ro.observe(me); }
    return { still: still, look: function () { send(look()); }, stop: function () { if (w) w.terminate(); else if (run) run({ stop: true }); w = run = null; if (ro) ro.disconnect(); if (url) URL.revokeObjectURL(url); } };
  }

  /* ───── 보이기 ───── */
  var el = null, style = null, timer = 0, shownAt = 0, loadedAt = 0, bootGone = 0, errAt = 0, done = false, late = false;
  function lang() {
    var l = '';
    try { l = new URLSearchParams(location.search).get('lang') || localStorage.getItem('usan_lang') || ''; } catch (e) {}
    /* 처음 온 사람은 브라우저 언어를 따른다. 이 파일은 편이 html lang 을 바꾸기 전에 실행된다 */
    l = (l || navigator.language || root.lang || 'ko').toLowerCase();
    if (/^zh/.test(l)) return /tw|hk|mo|hant/.test(l) ? 'zh-TW' : 'zh-CN';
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
    done = late = false; bootGone = 0; shownAt = Date.now();
    el = doc.createElement('div'); el.id = 'usLoader'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="usl-th"' + (theme ? ' style="opacity:1;background:' + glow(theme) + '"' : '') + '></div><div class="usl-bg"></div>' + spare() + '<canvas class="usl-cv" aria-hidden="true"></canvas>' + fling() + UMBRELLA + '<div class="usl-b" aria-hidden="true"><i></i></div><div class="usl-p" aria-hidden="true"><i class="now"></i><i></i><i></i></div><span class="usl-t">' + TXT[lang()] + '</span>';
    var img = isMap && veil();
    if (img) el.querySelector('.usl-bg').style.backgroundImage = 'url("' + img + '")';
    if (theme) paint();
    root.classList.add('usl');
    root.appendChild(el); /* body 가 만들어지기 전이라 html 바로 아래에 둔다 */
    el.scene = stage(el);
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
  /* 막대 아래 점 3개: 실제로 끝난 단계만 켠다 */
  function stages() {
    var n = doc.readyState === 'loading' ? 0 : doc.readyState === 'interactive' ? 1 : 2, p = el.querySelectorAll('.usl-p i'), i;
    for (i = 0; i < 3; i++) p[i].className = i < n ? 'on' : i === n ? 'now' : '';
    if (!late && Date.now() - shownAt > 5000) { late = true; el.querySelector('.usl-t').textContent = LATE[lang()]; }
  }
  function check() {
    if (done || !el) return;
    stages();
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
    var me = el, age = Date.now() - shownAt, wait = 0; if (!me) return;
    if (age < HOLD) { if (me.scene) me.scene.stop(); me.scene = null; }      /* 0.3초 안에 준비됨: 연출 없이 바로 */
    else if (!quick) {
      var bar = me.querySelector('.usl-b i'); me.querySelector('.usl-p').lastChild.className = 'on';
      if (bar.animate) bar.animate([{ transform: getComputedStyle(bar).transform }, { transform: 'scaleX(1)' }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
      if (age > OPENED && me.scene && !me.scene.still) { me.classList.add('usl-lit'); wait = GLINT; }      /* 우산이 다 펴진 뒤에만 시계가 빛난다 */
    }
    /* 0 이 아니라 .07 에서 시작한다: 공용 셸은 투명도 .06 이하를 없는 요소로 치고 서명 자리를 재므로, 0 이면 서명이 설명 판 자리로 잠깐 내려앉는다 */
    if (!quick && me.animate) hudParts().concat([].slice.call(doc.querySelectorAll('.usn-wm,.usn-chips'))).forEach(function (e) {
      /* 페이지의 CSS 는 건드리지 않는다. 애니메이션이 끝나면 원래 투명도로 돌아간다 */
      var opt = { duration: HUD_FADE, delay: wait + HUD_DELAY + (/usn-(wm|chips)/.test(e.className) ? 200 : 0), easing: 'ease-out', fill: 'backwards' };
      e.animate([{ opacity: .07 }, {}], opt);
      /* 지도 워터마크는 투명도가 !important 로 고정돼 있어 filter 로 같은 효과를 낸다 */
      if (e.matches('.wm,#fsWm')) e.animate([{ filter: 'opacity(0)' }, { filter: 'opacity(1)' }], opt);
    });
    if (quick) root.classList.remove('usl'); /* 옛 로딩 자리에 오류 안내를 쓰는 편이 있어 바로 돌려준다 */
    me.style.transitionDelay = wait + 'ms'; me.classList.add('usl-out');
    setTimeout(function () {
      if (me.scene) me.scene.stop();
      me.remove(); if (el !== me) return;
      el = null; root.classList.remove('usl'); root.style.removeProperty('--usl-base'); root.style.removeProperty('--usl-umb'); root.style.removeProperty('--usl-ink');
      window.UsannoteLoader.shown = false;
    }, wait + FADE + 40);
  }

  window.UsannoteLoader = { version: '2.7.1', shown: true, theme: '', themeFrom: '' };
  findTheme();
  show();
  if (!isMap) addEventListener('error', function (e) { if (!errAt && !done && e.error) errAt = Date.now(); });
  /* 지도에서 보기 방식을 바꾸면 us-boot 가 다시 붙고 새로 읽는다. 그 순간부터 같은 화면으로 덮는다 */
  if (isMap) new MutationObserver(function () {
    if (!el && root.classList.contains('us-boot')) { window.UsannoteLoader.shown = true; show(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
