/* 우산노트 공용 로딩 화면 v2.5 (2026-12-31)
   지도 9편 · museum/ 12편 · specials/ 5편이 함께 쓰는 단일 스크립트. 모양은 이 파일에서만 바꾼다.

   · 우산: index.html 헤더의 공식 라인 우산과 같은 path. 홈 첫 화면처럼 금색 네모 테두리 없이 쓴다. 안쪽 면은 카테고리 시그니처 색(색을 못 찾으면 네이비)
   · 시작: 접힌 우산이 올라와 활짝 펴지며 둘레의 0·1 을 털어 낸다(1.1초). 비와 우산은 scene() 한 곳에서 캔버스에 그린다
   · 비: 테마색 숫자가 하나씩 산발적으로 떨어지고(세로로 줄지어 채우지 않는다), 떨어진 자리마다 물결이 퍼진다. 화면 위·중간·아래 고르게, 우산 아래는 비어 있다
   · 배경: 홈 카드 띠와 같은 카테고리 6색의 어두운 그라데이션
     색은 자동으로 정해진다. ① <meta name="usan-theme" content="war"> ② assets/theme-map.json 의 파일 이름
     ③ 홈(index.html) 카드의 data-topic ④ 모두 없으면 딥 네이비. 새 작품은 홈 카드만 올리면 되고 따로 적을 것이 없다
     색 값도 assets/theme-map.json 한 곳에만 있다(이 파일과 index.html 에는 없다)
   · 홈(index.html)은 이 파일을 data-home 으로 불러 카드 색(--card-accent)만 넣는다. 로딩 화면은 만들지 않는다
   · 막대: 얇은 골드. 실제 전송량이 아니라 시간에 따라 천천히 차오르고, 첫 3D 프레임이 준비되면 끝까지 찬다
   · 첫 3D 프레임 전에는 조작 버튼·usannote.com 을 덮고, 준비되면 장면 → 조작 버튼 순서로 부드럽게 나타난다

   연결: <head> 의 viewport 메타 바로 뒤에 defer 없이 한 줄. 첫 그림보다 먼저 실행돼야 한다.
   비와 우산은 워커가, 막대는 transform 이 움직여 3D 준비로 메인 스레드가 바빠도 멈추지 않는다.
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
  function paint() { root.style.setProperty('--usl-base', shade(THEMES[theme], .31)); if (el && el.scene) el.scene.look(); }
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

  var CSS =
    'html.usl{background:var(--usl-base,#0E1B2B)}' +
    /* 페이지마다 따로 있던 옛 로딩 표시는 이 화면이 끝날 때까지 숨긴다 */
    'html.usl #load,html.usl #boot{opacity:0!important;transition:none!important}' +
    '#usLoader{--w:clamp(84px,15vh,124px);position:fixed;inset:0;z-index:2147483647;overflow:hidden;contain:strict;' +
      'background:radial-gradient(120% 80% at 50% 44%,#1a3150 0,#0E1B2B 48%,#070e18 100%);transition:opacity ' + FADE + 'ms ease;-webkit-user-select:none;user-select:none}' +
    '#usLoader.usl-out{opacity:0;pointer-events:none}' +
    '#usLoader .usl-th{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}' +
    '#usLoader .usl-bg{position:absolute;inset:0;background:center/cover no-repeat;opacity:.2}' +
    '#usLoader .usl-cv{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#usLoader .usl-b{position:absolute;left:50%;top:calc(46% + var(--w)*.512 + 34px);width:132px;height:2px;margin-left:-66px;border-radius:2px;background:rgba(244,201,93,.2);overflow:hidden}' +
    '#usLoader .usl-b i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#c99a3a,#f4c95d 70%,#ffe6a3);transform-origin:left;transform:scaleX(.03);animation:usl-fill 16s cubic-bezier(.12,.62,.24,1) forwards}' +
    '@keyframes usl-fill{to{transform:scaleX(.94)}}' +
    '#usLoader .usl-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '@media print{#usLoader{display:none}}';

  /* ───── 비와 우산 ───── 한 장면을 캔버스 한 장에 그린다. 3D 준비로 본문이 바빠도 끊기지 않게 워커 안에서 이 함수가 그대로 돌아간다(바깥 변수를 쓰지 않는다)
     · 숫자 하나가 빗줄기 하나. 저마다 다른 자리에서 나타나 다른 높이에서 떨어지고, 떨어진 자리마다 빗방울 물결이 퍼진다(위·중간·아래 고르게)
     · 우산: 접힌 채 올라와 → 활짝 펴지며 둘레의 0·1 을 털어 내고 → 좌우로 한 번 턴다. 펴진 뒤에는 우산 아래로 비가 오지 않는다 */
  function scene() {
    var c, g, W = 0, H = 0, q = 1, s = 2, cx = 0, cy = 0, R = 40, still = false, ink = 'rgb(244,201,93)', fill = '#12294B', grad = null;
    var drops = [], bits = [], rips = [], t = 0, last = 0, open = false, shook = 0, gr = .37, load = 1, seen = 0, sum = 0;
    var FONT = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', POP = .46, TAU = Math.PI * 2;
    var LAY = [{ fs: [9, 11], tl: [14, 22], v: [95, 130], al: .5, w: 1 }, { fs: [12, 14], tl: [20, 32], v: [125, 170], al: .74, w: 1.3 }, { fs: [16, 19], tl: [30, 46], v: [160, 215], al: .95, w: 1.7 }];
    function rnd(a, b) { return a + (b - a) * Math.random(); }
    function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
    function out3(u) { return 1 - Math.pow(1 - lim(u, 0, 1), 3); }
    function back(u) { u = lim(u, 0, 1); return 1 + 3.1 * Math.pow(u - 1, 3) + 2.1 * Math.pow(u - 1, 2); }
    /* 지붕 바깥선: 반지름 18 의 반원 + 선 두께 절반, 꼭지는 15.6 까지(17.2 - 1.6, usannote-logo-live.js 의 TOP 과 같다) */
    function roof(x) { var d = lim(Math.abs(x - cx) / s, 0, 19.59), y = 38 - Math.sqrt(384.16 - d * d); return cy + ((d < 1.6 ? 15.6 : y) - 34.5) * s; }
    function count() { return Math.round(lim(W * H / 5200, 34, 150) * load); }

    function spawn(d, first) {
      var r = Math.random(), L = d.L = LAY[r < .42 ? 0 : r < .78 ? 1 : 2], top;
      gr = (gr + .618034 + rnd(-.03, .03) + 1) % 1; d.x = 6 + (W - 12) * gr;
      d.fs = rnd(L.fs[0], L.fs[1]); d.tl = rnd(L.tl[0], L.tl[1]); d.v = rnd(L.v[0], L.v[1]); d.ch = Math.random() < .5 ? '0' : '1'; d.gone = 0; d.roof = false;
      if (open && Math.abs(d.x - cx) < R + d.fs * .4 + 3) {      /* 우산 위: 지붕에 맞거나 그보다 높은 데서 떨어진다 */
        top = roof(d.x); d.roof = Math.random() < .6 || top < 70; d.end = d.roof ? top - 1 : rnd(18, top - 24);
      } else {
        d.end = H * rnd(.04, .975);
        if (open && Math.abs(d.x - cx) < R + 22 && d.end > cy - 20 * s) d.x = cx + (d.x < cx ? -1 : 1) * (R + rnd(22, 40));      /* 물결이 우산 아래로 번지지 않게 */
      }
      d.y0 = d.end - rnd(110, 330); d.y = first ? rnd(d.y0, d.end) : d.y0; d.wait = first ? 0 : rnd(0, .9);
      return d;
    }
    function bit(x, y, a, v, ch, fs, life) { if (bits.length < 170) bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ch: ch, fs: fs, t: 0, life: life, r: rnd(-.3, .3), w: rnd(-7, 7) }); }
    function digit() { return Math.random() < .5 ? '0' : '1'; }
    function land(d) {
      var i, k = d.L.w * .8;
      if (d.roof) {      /* 지붕에 '톡' */
        var nx = (d.x - cx) / R, a = Math.atan2(-Math.sqrt(1 - Math.min(.98, nx * nx)), nx);
        bit(d.x, d.end - d.fs * .5, a + rnd(-.3, .3), rnd(60, 105), d.ch, d.fs * .9, rnd(.45, .7));
        for (i = 0; i < 3; i++) bit(d.x, d.end - 2, a + rnd(-.9, .9), rnd(40, 95), '', rnd(.8, 1.4), rnd(.28, .45));
        return;
      }
      rips.push({ x: d.x, y: d.end, k: k, al: d.L.al, t: 0, life: rnd(.6, .9) });
      for (i = 0; i < 2; i++) bit(d.x, d.end - 1, -Math.PI / 2 + rnd(-.75, .75), rnd(38, 78) * Math.min(1.15, k), '', rnd(.6, 1.1) * Math.min(1.2, k), rnd(.24, .36));
    }
    /* 활짝: 우산 둘레에 있던 숫자를 바깥으로 털어 낸다 */
    function burst() {
      var i, d, a, y = cy + (31 - 34.5) * s; open = true;
      for (i = 0; i < drops.length; i++) {
        d = drops[i]; if (Math.abs(d.x - cx) > R * 1.5) continue; if (d.wait > 0) { spawn(d); continue; }
        if (d.y > y - R * 1.7 && d.y < y + R * 1.2) { a = Math.atan2(d.y - y - R * .35, d.x - cx); bit(cx + Math.cos(a) * Math.max(R * 1.05, Math.hypot(d.x - cx, d.y - y)), y + Math.sin(a) * R * 1.05, a, rnd(190, 330), d.ch, d.fs, rnd(.7, 1.05)); spawn(d); }
        else if (d.y >= y && Math.abs(d.x - cx) < R + 8) d.gone = .001;      /* 이미 우산 아래에 있던 비는 옅어지며 사라진다 */
        else if (Math.abs(d.x - cx) < R + 8 && d.end > roof(d.x)) { d.end = roof(d.x) - 1; d.roof = true; }
      }
      for (i = 0; i < 18; i++) { a = -Math.PI * (i + rnd(.2, .8)) / 18; bit(cx + Math.cos(a) * R * 1.12, cy + 3.5 * s + Math.sin(a) * R * 1.12, a + rnd(-.16, .16), rnd(170, 340), digit(), rnd(10, 16), rnd(.7, 1.1)); }
      for (i = 0; i < 20; i++) { a = -Math.PI * Math.random(); bit(cx + Math.cos(a) * R * 1.06, cy + 3.5 * s + Math.sin(a) * R * 1.06, a, rnd(120, 330), '', rnd(.8, 1.8), rnd(.35, .7)); }
    }
    function shake(side) { for (var i = 0; i < 5; i++) bit(cx + side * R * rnd(.86, 1.1), cy + rnd(-6, 2) * s, side > 0 ? rnd(-.75, -.05) : Math.PI + rnd(.05, .75), rnd(110, 210), digit(), rnd(9, 13), rnd(.55, .8)); }

    function step(dt) {
      var i, d, n = count(); t += dt;
      while (drops.length < n) drops.push(spawn({}, true)); if (drops.length > n) drops.length = n;
      if (!open && t >= POP + .06) burst();
      if (shook < 2 && t > POP + .34 + shook * .13) shake(shook++ ? -1 : 1);
      for (i = 0; i < n; i++) {
        d = drops[i]; if (d.wait > 0) { d.wait -= dt; continue; }
        d.y += d.v * dt; if (d.gone && (d.gone += dt) > .4) { spawn(d); continue; }
        if (d.y >= d.end) { land(d); spawn(d); }
      }
      for (i = bits.length; i--;) {
        d = bits[i]; d.t += dt; d.vy += 300 * dt; d.vx *= 1 - .9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.w * dt;
        if (d.t >= d.life || (open && Math.abs(d.x - cx) < R + d.fs * .45 && d.y > roof(d.x) - d.fs * .2)) bits.splice(i, 1);
      }
      for (i = rips.length; i--;) if ((rips[i].t += dt) > rips[i].life || (open && Math.abs(rips[i].x - cx) < R && rips[i].y > roof(rips[i].x))) rips.splice(i, 1);
    }

    function draw() {
      var i, d, a, z, r; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.save(); if (t > POP + .5) { g.beginPath(); g.rect(0, 0, W, H); g.rect(cx - R, cy + 3.5 * s, R * 2, H); g.clip('evenodd'); }      /* 우산 아래는 통째로 오려 낸다 */
      for (i = 0; i < rips.length; i++) {      /* 떨어진 자리의 빗방울 물결 */
        d = rips[i]; g.lineWidth = 1.1;
        for (r = 0; r < 2; r++) { z = d.t / d.life - r * .2; if (z <= 0) continue; a = (2 + (11 + r * 2) * Math.pow(z, .7)) * d.k; g.globalAlpha = (r ? .5 : .9) * Math.pow(1 - z, 1.4) * d.al; g.beginPath(); g.ellipse(d.x, d.y, a, a * .36, 0, 0, TAU); g.stroke(); }
      }
      if (!grad) { a = ink.replace('rgb', 'rgba').replace(')', ','); grad = g.createLinearGradient(0, -40, 0, 0); grad.addColorStop(0, a + '0)'); grad.addColorStop(1, a + '.8)'); }
      for (i = 0; i < drops.length; i++) {
        d = drops[i]; if (d.wait > 0) continue; a = d.L.al * lim((d.y - d.y0) / 46, 0, 1) * (d.gone ? 1 - d.gone / .4 : 1); if (a < .02) continue;
        g.globalAlpha = a; g.fillStyle = grad; z = d.tl / 40; g.setTransform(q, 0, 0, q * z, d.x * q, (d.y - d.fs * .8) * q); g.fillRect(-d.L.w / 2, -40, d.L.w, 40);
        g.setTransform(q, 0, 0, q, 0, 0); g.fillStyle = ink; g.font = '700 ' + d.fs.toFixed(1) + 'px ' + FONT; g.fillText(d.ch, d.x, d.y);
      }
      for (i = 0; i < bits.length; i++) {
        d = bits[i]; g.globalAlpha = Math.pow(1 - d.t / d.life, .7);
        if (!d.ch) { g.beginPath(); g.arc(d.x, d.y, d.fs, 0, TAU); g.fill(); continue; }
        g.save(); g.translate(d.x, d.y); g.rotate(d.r); g.font = '700 ' + d.fs.toFixed(1) + 'px ' + FONT; g.fillText(d.ch, 0, d.fs * .36); g.restore();
      }
      g.restore(); umbrella(); g.globalAlpha = 1;
    }
    function umbrella() {
      var op = t < POP - .12 ? 0 : t < POP ? -.05 * Math.sin((t - POP + .12) / .12 * Math.PI / 2) : -.05 + 1.05 * back((t - POP) / .28), u = t - POP - .2;
      var lift = t < POP - .12 ? 20 * (1 - out3(t / (POP - .12))) : t < POP ? 4 * (t - POP + .12) / .12 : 4 * (1 - out3((t - POP) / .12)) - 4 * Math.sin(lim((t - POP) / .34, 0, 1) * Math.PI);
      var turn = u > 0 ? .13 * Math.exp(-5.2 * u) * Math.sin(24 * u) : 0, wx = .17 + .83 * op, hy = 1.35 - .35 * op, k = lim((t - POP - .12) / .2, 0, 1);
      g.save(); g.globalAlpha = out3(t / .24); g.translate(cx, cy + lift * s); g.scale(s, s); g.translate(0, 12); g.rotate(turn); g.translate(-32, -46.5); g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#fff'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(32, 20 + 17 * hy); g.lineTo(32, 49); g.arc(27.5, 49, 4.5, 0, Math.PI); g.stroke();
      g.save(); g.translate(32, 20); g.scale(wx, hy); g.translate(-32, -20); g.beginPath(); g.moveTo(14, 38); g.bezierCurveTo(14, 28, 22, 20, 32, 20); g.bezierCurveTo(42, 20, 50, 28, 50, 38); g.bezierCurveTo(46.4, 35.3, 42.8, 35.3, 41, 38);
      g.bezierCurveTo(38.3, 35.3, 34.7, 35.3, 32, 38); g.bezierCurveTo(29.3, 35.3, 25.7, 35.3, 23, 38); g.bezierCurveTo(21.2, 35.3, 17.6, 35.3, 14, 38); g.closePath(); g.restore(); g.moveTo(32, 20); g.lineTo(32, 17.2); g.fillStyle = fill; g.fill(); g.stroke();
      if (k > 0) { g.globalAlpha = k; g.strokeStyle = g.fillStyle = '#F4C95D'; g.lineWidth = 2.7; g.beginPath(); g.moveTo(32, 23.5); g.lineTo(32, 29.5); g.lineTo(36.8, 32.1); g.stroke(); g.beginPath(); g.arc(32, 29.5, 1.9, 0, TAU); g.fill(); }
      if (t > POP + .08 && t < POP + .5) { u = (t - POP - .08) / .42; g.globalAlpha = .6 * (1 - u) * (1 - u); g.strokeStyle = ink; g.lineWidth = .9 * (1 - u) + .1; g.beginPath(); g.arc(32, 38, 21 + 17 * out3(u), Math.PI * 1.03, Math.PI * 1.97); g.stroke(); }
      g.restore();
    }
    function frame(now) {
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      if (++seen > 5 && seen <= 50) { sum += dt; if (seen === 50 && sum / 45 > .03) load = .5; }      /* 느린 기기는 비를 절반으로 */
      step(dt); draw(); requestAnimationFrame(frame);
    }
    return function (m) {
      if (m.cv) { c = m.cv; g = c.getContext('2d'); still = m.still; }
      if (m.ink) { ink = m.ink; grad = null; } if (m.fill) fill = m.fill;
      if (m.w) {
        var x = W ? m.w / W : 1, y = H ? m.h / H : 1; W = m.w; H = m.h; q = m.q; c.width = Math.round(W * q); c.height = Math.round(H * q); grad = null;
        s = lim(H * .15, 84, 124) / 42; cx = W / 2; cy = H * .46; R = 19.6 * s;
        drops.forEach(function (d) { d.x *= x; d.y *= y; d.y0 *= y; d.end *= y; });
        if (x !== 1 || y !== 1) drops.forEach(function (d) { if (open && Math.abs(d.x - cx) < R + 12 && d.end > roof(d.x) - 1) spawn(d); });
      }
      if (still) { if (!open) { open = true; shook = 2; for (var i = 0; i < 90; i++) step(1 / 30); t = 9; bits = []; } draw(); }      /* 동작 줄이기: 펴진 우산과 비의 정지 화면 한 장 */
      else if (m.cv) requestAnimationFrame(frame);
    };
  }
  /* 워커로 시작하고, 안 되는 브라우저는 같은 함수를 본문에서 돌린다 */
  function stage(me) {
    var w = null, run = null, url = '', still = false, ro = null;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    function size() { return { w: me.clientWidth || innerWidth, h: me.clientHeight || innerHeight, q: Math.min(window.devicePixelRatio || 1, 1.5) }; }
    function look() { return theme ? { ink: shade(THEMES[theme], 1.25), fill: THEMES[theme] } : {}; }
    function canvas() { var o = me.querySelector('.usl-cv'), n = doc.createElement('canvas'); n.className = 'usl-cv'; n.setAttribute('aria-hidden', 'true'); me.replaceChild(n, o); return n; }
    function init(cv) { var m = size(), l = look(); m.cv = cv; m.still = still; m.ink = l.ink; m.fill = l.fill; return m; }
    function send(m) { if (w) w.postMessage(m); else if (run) run(m); }
    function here() { if (w) { w.terminate(); w = null; } if (me.parentNode) { run = scene(); run(init(canvas())); } }
    var cv = canvas();
    try {
      url = URL.createObjectURL(new Blob(['var f=(' + scene + ')();onmessage=function(e){f(e.data)}'], { type: 'text/javascript' }));
      w = new Worker(url); w.onerror = here; var off = cv.transferControlToOffscreen(); w.postMessage(init(off), [off]);
    } catch (e) { here(); }
    if (window.ResizeObserver) { var k = innerWidth + 'x' + innerHeight; ro = new ResizeObserver(function () { var m = size(), n = m.w + 'x' + m.h; if (n !== k) { k = n; send(m); } }); ro.observe(me); }
    return { look: function () { send(look()); }, stop: function () { if (w) w.terminate(); w = run = null; if (ro) ro.disconnect(); if (url) URL.revokeObjectURL(url); } };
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
    done = false; bootGone = 0; shownAt = Date.now();
    el = doc.createElement('div'); el.id = 'usLoader'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="usl-th"' + (theme ? ' style="opacity:1;background:' + glow(theme) + '"' : '') + '></div><div class="usl-bg"></div><canvas class="usl-cv" aria-hidden="true"></canvas><div class="usl-b" aria-hidden="true"><i></i></div><span class="usl-t">' + TXT[lang()] + '</span>';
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
      if (me.scene) me.scene.stop();
      me.remove(); if (el !== me) return;
      el = null; root.classList.remove('usl'); root.style.removeProperty('--usl-base');
      window.UsannoteLoader.shown = false;
    }, FADE + 60);
  }

  window.UsannoteLoader = { version: '2.5', shown: true, theme: '', themeFrom: '' };
  findTheme();
  show();
  if (!isMap) addEventListener('error', function (e) { if (!errAt && !done && e.error) errAt = Date.now(); });
  /* 지도에서 보기 방식을 바꾸면 us-boot 가 다시 붙고 새로 읽는다. 그 순간부터 같은 화면으로 덮는다 */
  if (isMap) new MutationObserver(function () {
    if (!el && root.classList.contains('us-boot')) { window.UsannoteLoader.shown = true; show(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
