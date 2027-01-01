/* 우산노트 공용 로딩 화면 v3.1 (2027-01-01, 확정본)
   지도 9편 · museum/ 12편 · specials/ 5편이 함께 쓰는 단일 스크립트. 모양은 이 파일에서만 바꾼다.

   · 이 모양은 사람이 승인한 확정본이다(CLAUDE.md 8장 H08). '확정 모양' 표시 구간은 승인 없이 고치지 않는다. 원본: _backup/loader-v31-approved/
     v3.1: 사람의 지시(2027-01-01)로 우산의 움직임을 전편 단일 기준에 맞췄다. 펴진 뒤 우산과 바늘은 고정, 지붕에 맞은 숫자는 튕겨 나가지 않고 금빛으로 굴러 끝단에서 떨어진다
   · 가장 먼저 떠야 해서 assets/usannote-logo-live.js 를 기다리지 않는다. 우산 도형과 SLIDE · TICK 은 그 파일의 수치(×2.983)와 같아야 하고 usan_qa.py 의 H04 가 비교한다
   · 우산: 굵은 흰 선, 안쪽 면은 카테고리 시그니처 색(색을 못 찾으면 네이비), 그 안에 금색 시계(#F2C95E). 어느 언어에서도 이름 글자를 쓰지 않는다
   · 시간별 동작(화면이 뜬 때부터). 애니메이션을 보여 주려고 기다리게 하지 않는다. 준비되면 어느 때든 바로 끝낸다
       0.3초 전      어두운 바탕만. 이때 준비되면 우산·비·막대 없이 그대로 작품으로
       0.3초부터     접힌 우산이 올라와 활짝 펴지며 둘레의 0·1 을 털어 내고, 시계가 나타난다
       1.4초부터     긴 침이 9시에서 세 칸 딱딱딱 움직여 12시에 멎는다. 그 뒤로 우산과 바늘은 움직이지 않고 0·1 만 흐른다
       3초부터       막대 아래 작은 안내(5개국어), 5초부터 지연 안내
       준비 완료      막대가 끝까지 차고 금색 시계가 한 번 빛나며, 0.25초 페이드로 작품이 나타난다
   · 큰 퍼센트 숫자·LOADING 문구·로고·소리는 넣지 않는다. 우산·시계·막대는 CSS(transform·opacity), 비는 scene() 이 워커에서 그린다
   · 비: 카테고리 색 0·1 이 꼬리를 끌며 떨어진다. 바닥에 닿으면 물결이 되고, 우산에 닿으면 살짝 튄 뒤 금빛으로 곡면을 굴러 끝단에서 아래로 떨어진다. 우산 아래는 비어 있다
   · 배경: 홈 카드 띠와 같은 카테고리 6색의 어두운 그라데이션
     색은 자동으로 정해진다. ① <meta name="usan-theme" content="war"> ② assets/theme-map.json 의 파일 이름
     ③ 홈(index.html) 카드의 data-topic ④ 모두 없으면 딥 네이비. 새 작품은 홈 카드만 올리면 되고 따로 적을 것이 없다
     색 값도 assets/theme-map.json 한 곳에만 있다(이 파일과 index.html 에는 없다)
   · 홈(index.html)은 이 파일을 data-home 으로 불러 카드 색(--card-accent)과 첫 화면의 우산·비(같은 mark() 와 scene())를 넣는다. 로딩 화면은 만들지 않는다
     홈 첫 화면의 색은 theme-map.json 의 6색(clip 이름) 중 하나를 뜰 때마다 무작위로 고르고(tone()), 직전 색은 뺀다. 작품 쪽은 늘 자기 장르 색이다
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

  /* ▼ 확정 모양 v3.1 — 여기부터 ▲ 까지는 승인본이다. 사람이 승인하지 않으면 바꾸지 않는다.
     scripts/usan_qa.py 의 H08 이 이 구간의 지문을 확인한다. 원본은 _backup/loader-v31-approved/ */
  /* 좌표는 390×844 화면 기준, 시간표의 숫자는 기준 영상의 프레임 번호(30fps, 1 = 시작)다 */
  var K = {
    dy: [[1, 30], [2, 26], [4, 15], [5, 8], [6, 4], [7, 1], [8, 0], [10, 0], [11, 2], [12, 5], [13, 9], [14.5, 3], [16, -5], [17, -10], [18, -12], [19, -12], [20.5, -11], [22, -8], [23, -4], [24, 0]],
    alpha: [[1, 0], [2, .7], [4, .9], [5, 1]],
    half: [[1, 9], [10, 9], [11, 8.2], [12, 7.2], [13, 11.3], [14, 22], [15, 31], [16, 42.3], [17, 56.3], [18, 59.3], [19, 58.3], [20.5, 56], [22, 54.2], [23, 53.7]],
    tilt: [[19, 0], [20, 3.5], [22, 5.3], [23, 2.7], [24, -1.1], [25, -2.1], [26.5, -2.2], [28, 0], [29.5, 1.1], [31, 0], [33, -.5], [35, 0]],
    hand: [[17, 0], [18, .1], [19, .35], [20.5, .5], [22, .78], [24, 1]],
    ringR: [[16.4, 64], [17, 72], [18, 83], [19, 94], [20, 99], [22, 104], [24, 107]],
    ringA: [[16.4, .6], [17, .58], [18, .52], [19, .42], [20, .32], [22, .17], [24, 0]],
    bar: [[1, .045], [11, .129], [21, .212], [31, .295], [41, .364], [51, .417], [61, .477], [71, .523], [81, .561], [91, .598], [101, .629], [121, .682], [141, .727], [161, .758], [181, .788], [201, .818], [221, .841], [241, .85], [600, .93], [1801, .97]]
  };
  function key(k, x) { if (x <= k[0][0]) return k[0][1]; for (var i = 1; i < k.length; i++) if (x < k[i][0]) { var a = k[i - 1], b = k[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return k[k.length - 1][1]; }
  /* 우산이 펴지는 순간 흩어지는 숫자: 숫자, 크기, 처음 x·y, 0.233초 뒤 x·y */
  var BURST = [[1, 15, 186, 305, 179, 256], [0, 12, 164, 327, 147, 288], [0, 12, 171, 325, 154, 290], [0, 12, 187, 325, 179, 298], [1, 12, 214, 327, 228, 296], [0, 9, 231, 327, 254, 273], [1, 11, 237, 338, 258, 311],
    [0, 12, 252, 342, 300, 303], [1, 10, 259, 350, 315, 319], [0, 12, 268, 369, 326, 357], [0, 10, 274, 381, 334, 376], [1, 14, 269, 390, 308, 406], [0, 9, 266, 394, 303, 414], [1, 10, 267, 397, 307, 421],
    [1, 11, 149, 336, 114, 297], [0, 12, 142, 342, 115, 315], [1, 10, 135, 352, 101, 325], [0, 12, 109, 356, 68, 333], [0, 12, 123, 361, 69, 354], [0, 11, 120, 372, 63, 354], [1, 11, 118, 376, 58, 372], [0, 12, 120, 387, 83, 389]];
  /* 0 과 1 의 모양. 기기 글꼴에 따라 달라지지 않게 외곽선으로 그린다 */
  var GLYPH = ['M-.061 .001Q-.061 -.025 -.043 -.042Q-.026 -.06 0 -.06Q.026 -.06 .043 -.042Q.061 -.025 .061 .001Q.061 .027 .043 .044Q.026 .062 0 .062Q-.026 .062 -.043 .044Q-.061 .027 -.061 .001ZM0 -.255Q-.05 -.255 -.073 -.194Q-.096 -.133 -.096 .001Q-.096 .135 -.073 .196Q-.05 .257 0 .257Q.05 .257 .073 .196Q.096 .135 .096 .001Q.096 -.133 .073 -.194Q.05 -.255 0 -.255ZM-.241 .001Q-.241 -.188 -.181 -.283Q-.121 -.377 0 -.377Q.121 -.377 .181 -.283Q.241 -.189 .241 .001Q.241 .191 .181 .285Q.121 .379 0 .379Q-.121 .379 -.181 .285Q-.241 .19 -.241 .001Z',
    'M-.209 .238H-.048V-.235L-.198 -.198V-.328L-.047 -.364H.092V.238H.253V.365H-.209Z'];
  var GOLD = '#F2C95E', LIT = '#FFF6DC', SHAPES = [1, 10.5, 11.5, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 17, 18, 19, 20.5, 22, 23];
  /* 분침이 딱 움직이는 때: 우산이 펴지기 시작한 뒤의 초(usannote-logo-live.js 의 TICK 과 같다) */
  var TICK = [.56, .84, 1.12];
  function rnd(a, b) { return a + (b - a) * Math.random(); }
  function f2(v) { return Math.round(v * 100) / 100; }
  function glyph(ch, fs) { return '<svg viewBox="-.5 -.5 1 1" focusable="false" style="width:calc(var(--u)*' + f2(fs) + ')"><path d="' + GLYPH[ch] + '"/></svg>'; }
  /* 우산 한 장. 펴진 정도(hw)에 따라 지붕 폭과 처마 높이가 함께 바뀐다 */
  function canopy(hw, x) {
    var b = 398.5 - .42 * (hw - 53.7), t = 345.4, h = b - t, e = .5523, w = hw / 2, i, a, d;
    d = 'M' + f2(x - hw) + ' ' + f2(b) + 'C' + [x - hw, b - h * e, x - hw * e, t, x, t, x + hw * e, t, x + hw, b - h * e, x + hw, b].map(f2).join(' ');
    for (i = 0; i < 4; i++) { a = x + hw - w * i; d += 'C' + [a - w * .32, b - 7.8, a - w * .68, b - 7.8, a - w, b].map(f2).join(' '); }
    return '<path class="usl-f" d="' + d + 'Z"/><path d="M' + x + ' 337.2V346M' + x + ' ' + f2(b - 1) + 'V431.2a13.35 13.35 0 0 1-26.7 0"/>';
  }
  /* 시계는 지붕 안쪽에서만 보인다 */
  function inner() {
    var p = [], i, x, u, z; function pt(x, y) { p.push(f2((x + 70) / 1.4) + '% ' + f2((y - 315) / 1.45) + '%'); }
    for (i = -12; i <= 12; i++) { x = 48.6 * i / 12; pt(x, 398.5 - Math.sqrt(48.6 * 48.6 - x * x)); }
    for (i = 0; i < 4; i++) for (z = 0; z <= 6; z++) { u = z / 6; x = 53.7 - 26.85 * i - 26.85 * u; if (Math.abs(x) < 48.6) pt(x, 398.5 - 3 * u * (1 - u) * 7.8 - 4.8); }
    return 'polygon(' + p.join(',') + ')';
  }
  function hand(cls, d, w, col) { return '<svg class="' + cls + '" viewBox="-70 315 140 145" focusable="false"><path d="' + d + '" style="stroke:' + col + ';stroke-width:' + w + '"/></svg>'; }
  function clock(col, w) { return hand('', 'M0 373.4L13.9 380.6', w, col) + hand('usl-km', 'M0 373.4V356.6', w, col) + hand('', 'M0 373.4h.01', w + 2.6, col); }
  /* 우산·시계·막대·흩어지는 숫자·고리. 조각마다 svg 를 나눠 두어 본문 스크립트가 멈춰 있어도 브라우저가 따로 움직여 준다 */
  function mark(bar) {
    var n = SHAPES.length, h = '<div class="usl-u" aria-hidden="true"><div class="usl-m"><div class="usl-s"><svg viewBox="-70 315 ' + 140 * n + ' 145" focusable="false">', i;
    for (i = 0; i < n; i++) h += canopy(key(K.half, SHAPES[i]), 140 * i);
    h += '</svg></div><div class="usl-k" style="clip-path:' + inner() + '">' + clock(GOLD, 8.2) + '<div class="usl-kl"><b></b>' + clock(LIT, 6.4) + '</div></div></div></div>' +
      '<svg class="usl-o" viewBox="-110 -110 220 112" aria-hidden="true" focusable="false"><path d="M-107 0a107 107 0 0 1 214 0"/></svg><div class="usl-z" aria-hidden="true">';
    BURST.forEach(function (q, i) { h += '<i style="animation-name:usl-z' + i + ';animation-duration:' + BLIFE[i] + 's;--x:' + (q[2] - 195) + ';--y:' + (q[3] - 391) + ';--f:' + (q[1] + 1.6) + '">' + glyph(q[0], q[1] + 1.6) + '</i>'; });
    return h + '</div>' + (bar ? '<div class="usl-b" aria-hidden="true"><i></i></div>' : '');
  }
  var BLIFE = BURST.map(function () { return f2(rnd(.85, 1.2)); });
  function stops(pts, a, b, fn, more) { return pts.map(function (p) { return f2((p - a) / (b - a) * 100) + '%{' + fn(p) + (more || '') + '}'; }).join(''); }
  function look(id) {
    var s = '', i, T = [1, 2, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14.5, 16, 17, 18, 19, 20, 20.5, 22, 23, 24, 25, 26.5, 28, 29.5, 31, 33, 35], n = SHAPES.length;
    function sec(a) { return 'calc(var(--h) + ' + f2(a) + 's)'; }
    s += id + ' .usl-u{position:absolute;left:calc(50% - var(--u)*70);top:calc(46.33% - var(--u)*76);width:calc(var(--u)*140);height:calc(var(--u)*145)}' +
      id + ' .usl-u div,' + id + ' .usl-u svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
      id + ' .usl-u path{fill:none;stroke:#fff;stroke-width:9.6;stroke-linecap:round;stroke-linejoin:round}' + id + ' .usl-u .usl-f{fill:var(--usl-umb,#12294B);transition:fill .3s}' +
      id + ' .usl-m{transform-origin:50% 72.41%;will-change:transform,opacity;animation:usl-m 1.1333s linear var(--h) backwards}' +
      '@keyframes usl-m{' + stops(T, 1, 35, function (p) { return 'opacity:' + f2(key(K.alpha, p)) + ';transform:translateY(calc(var(--u)*' + f2(key(K.dy, p)) + ')) rotate(' + f2(key(K.tilt, p)) + 'deg)'; }) + '}' +
      id + ' .usl-u .usl-s{overflow:hidden}' + id + ' .usl-u .usl-s svg{width:' + n * 100 + '%;transform:translateX(-' + f2((n - 1) / n * 1e4) / 100 + '%);animation:usl-s 1.1333s step-end var(--h) backwards}' +
      '@keyframes usl-s{' + SHAPES.map(function (p, i) { return f2((p - 1) / 34 * 100) + '%{transform:translateX(-' + (i / n * 100).toFixed(4) + '%)}'; }).join('') + '100%{transform:translateX(-' + ((n - 1) / n * 100).toFixed(4) + '%)}}' +
      id + ' .usl-u .usl-s svg{transform:translateX(-' + ((n - 1) / n * 100).toFixed(4) + '%)}' +
      id + ' .usl-u .usl-k{animation:usl-k .2333s linear ' + sec(.5333) + ' backwards}@keyframes usl-k{' + stops([17, 18, 19, 20.5, 22, 24], 17, 24, function (p) { return 'opacity:' + key(K.hand, p); }) + '}' +
      /* 긴 침: 9시에서 세 칸 딱딱딱, 살짝 넘었다 멈춘다. 12시에 멎은 뒤에는 움직이지 않는다 */
      id + ' .usl-km{transform-origin:50% 40.28%;animation:usl-km ' + f2(TICK[2] + .16 - TICK[0]) + 's linear ' + sec(.5267 + TICK[0]) + ' backwards}@keyframes usl-km{0%{transform:rotate(-90deg)}';
    for (i = 0; i < 3; i++) { var q0 = (TICK[i] - TICK[0]) / (TICK[2] + .16 - TICK[0]) * 100, q1 = 16 / (TICK[2] + .16 - TICK[0]); s += (i ? f2(q0) + '%{transform:rotate(' + (30 * i - 90) + 'deg)}' : '') + f2(q0 + q1 * .6) + '%{transform:rotate(' + (30 * i - 57) + 'deg)}' + (i < 2 ? f2(q0 + q1) + '%{transform:rotate(' + (30 * i - 60) + 'deg)}' : ''); }
    s += '100%{transform:none}}' +
      id + ' .usl-u .usl-kl{opacity:0}' + id + '.usl-lit .usl-u .usl-kl{animation:usl-lit .28s ease-in-out}@keyframes usl-lit{45%,60%{opacity:1}}' +
      id + ' .usl-kl b{position:absolute;left:20%;top:11.3%;width:60%;height:57.9%;border-radius:50%;background:radial-gradient(circle closest-side,#FFE9B4d0 7%,#F2C95E70 45%,#F2C95E00)}' +
      id + ' .usl-o{position:absolute;left:calc(50% - var(--u)*110);top:calc(46.33% - var(--u)*111);width:calc(var(--u)*220);height:calc(var(--u)*112);overflow:visible;opacity:0;transform-origin:50% 98.2%;animation:usl-o .2533s linear ' + sec(.5133) + '}' + id + ' .usl-o path{fill:none;stroke:var(--usl-ink,#F4C95D);stroke-width:1.9}' +
      '@keyframes usl-o{' + stops([16.4, 17, 18, 19, 20, 22, 24], 16.4, 24, function (p) { return 'opacity:' + key(K.ringA, p) + ';transform:scale(' + (key(K.ringR, p) / 107).toFixed(3) + ')'; }) + '}' +
      id + ' .usl-z,' + id + ' .usl-r{position:absolute;inset:0;color:var(--usl-ink,#F4C95D)}' + id + ' .usl-z i,' + id + ' .usl-r i{position:absolute;font-style:normal}' + id + ' .usl-z svg,' + id + ' .usl-r svg{display:block;overflow:visible;fill:currentColor;aspect-ratio:1}' +
      id + ' .usl-z i{left:calc(50% + var(--u)*(var(--x) - var(--f)/2));top:calc(46.33% + var(--u)*(var(--y) - var(--f)/2));opacity:0;animation:1s linear ' + sec(.5267) + '}';
    /* 던져진 숫자의 포물선: 중력 200, 도는 방향은 날아가는 쪽 */
    BURST.forEach(function (q, i) {
      var vx = (q[4] - q[2]) / .233, vy = (q[5] - q[3]) / .233 - 23.3, L = BLIFE[i], w = (q[4] < q[2] ? -1 : 1) * rnd(92, 240);
      s += '@keyframes usl-z' + i + '{' + stops([0, .14, .28, .42, .56, .7, .85, 1], 0, 1, function (u) { var t = u * L; return 'opacity:' + f2(.95 * Math.min(1, 1.25 * (1 - u))) + ';transform:translate(calc(var(--u)*' + f2(vx * t) + '),calc(var(--u)*' + f2(vy * t + 100 * t * t) + ')) rotate(' + Math.round(w * t) + 'deg)'; }) + '}';
    });
    s += id + ' .usl-b{position:absolute;left:calc(50% - var(--u)*66);top:calc(46.33% + var(--u)*95);width:calc(var(--u)*132);height:max(1.6px,calc(var(--u)*1.9));background:linear-gradient(90deg,#F2C95E48,#F2C95E40 90%,#F2C95E00);overflow:hidden;animation:usl-in .1s linear var(--h) backwards}' +
      id + ' .usl-b i{display:block;height:100%;background:linear-gradient(90deg,#C79C3C,#F2C95E 70%,#FFE9B4);transform-origin:left;transform:scaleX(.97);animation:usl-fill 60s linear var(--h) backwards}' +
      '@keyframes usl-fill{' + K.bar.map(function (p) { return ((p[0] - 1) / 18).toFixed(3) + '%{transform:scaleX(' + p[1] + ')}'; }).join('') + '}@keyframes usl-in{from{opacity:0}}' +
      id + ' .usl-cv{position:absolute;inset:0;width:100%;height:100%;display:block;animation:usl-in .1s linear var(--h) backwards}' +
      /* 워커가 늦게 뜰 때를 메우는 예비 비: 꼬리를 끌고 떨어져 물결이 된다 */
      id + ' .usl-r{animation:usl-in .4s ease 700ms backwards;transition:opacity .35s}' + id + '.usl-live .usl-r{opacity:0}' + id + '.usl-live .usl-r *{animation-play-state:paused}' +
      id + ' .usl-r b{position:absolute;opacity:0;animation:usl-fall var(--t) linear var(--s) infinite}' + id + ' .usl-r b::before{content:"";position:absolute;left:calc(50% - .7px);bottom:90%;width:1.4px;height:calc(var(--u)*var(--l));background:linear-gradient(transparent,currentColor)}' +
      '@keyframes usl-fall{0%{transform:translateY(calc(var(--u)*-300));opacity:0}8%{opacity:var(--a)}69%{transform:none;opacity:var(--a)}70%,100%{transform:none;opacity:0}}' +
      id + ' .usl-r u{position:absolute;left:-6px;top:10px;width:24px;height:8px;border:1px solid;border-radius:50%;opacity:0;animation:usl-ring var(--t) ease-out var(--s) infinite}@keyframes usl-ring{0%,69%{transform:scale(.15);opacity:0}71%{opacity:var(--a)}96%,100%{transform:none;opacity:0}}';
    return s;
  }
  function spare() {
    var n = Math.round(Math.min(34, Math.max(20, innerWidth / 18))), h = '', i, x, y, t, z, W = innerWidth, H = innerHeight, u = unit(W, H);
    for (i = 0; i < n; i++) {
      x = 6 + (W - 24) * ((i * .618034 + .2) % 1); y = H * (.06 + .88 * ((i * .7549 + .1) % 1)); z = Math.pow(Math.random(), 1.7); t = rnd(2.6, 3.6) - z;
      if (Math.abs(x - W / 2) < 66 * u && y > H * .4633 - 66 * u) y = rnd(.05, .9) * (H * .4633 - 66 * u);      /* 우산 자리에서는 지붕보다 위에서만 */
      h += '<i style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--t:' + t.toFixed(2) + 's;--s:' + (.7 - rnd(0, t)).toFixed(2) + 's;--a:' + f2(.4 + .58 * z) + ';--l:' + f2(18 + 24 * z) + '"><b>' + glyph(i % 2, 11 + 6.5 * z) + '</b><u></u></i>';
    }
    return '<div class="usl-r" aria-hidden="true">' + h + '</div>';
  }
  /* 화면 크기 → 기준 좌표 1 의 픽셀 크기. 낮은 가로 화면에서도 우산이 너무 작아지지 않게 한다 */
  function unit(w, h) { return Math.max(.62, Math.min(w / 390, h / 800)); }

  /* ───── 비 ───── 워커 안에서 이 함수가 그대로 돌아간다(바깥 변수를 쓰지 않는다)
     꼬리를 끌며 떨어지는 0·1. 바닥에 닿으면 물결이 되고, 우산에 닿으면 금빛으로 곡면을 굴러 끝단에서 떨어지고, 우산 아래에는 오지 않는다. 우산은 mark() 가 CSS 로 그린다 */
  function scene(say) {
    var c, g, dead = false, W = 0, H = 0, q = 1, s = 1, ox = 0, oy = 0, x0 = 0, x1 = 390, y0 = 0, y1 = 844, still = false, ink = '#F4C95D', at = 0, k = null, G = 200, OPEN = .5267, gl = null, GOLD = '#F4C95D';
    var SLIDE = { g: 88, drag: .9, hop: .17, fall: 95, k: 2.983 };      /* usannote-logo-live.js 의 구르기와 같은 수치. k = 우산 좌표(64) → 이 화면의 좌표 */
    var t = 0, last = 0, born = -1, drops = null, rings = [], bits = [], hops = [], rolls = [], opened = false, load = 1, seen = 0, sum = 0;
    function R(a, b) { return a + (b - a) * Math.random(); }
    function key(k, x) { if (x <= k[0][0]) return k[0][1]; for (var i = 1; i < k.length; i++) if (x < k[i][0]) { var a = k[i - 1], b = k[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return k[k.length - 1][1]; }
    function drop(first) {
      var z = Math.pow(Math.random(), 1.7), hh = y1 - y0, land = y0 + hh * R(.05, .97);
      return { g: Math.random() < .5 ? 0 : 1, z: z, x: R(x0 + 4, x1 - 4), y: first ? R(y0 - 20, land) : y0 - R(10, 150), land: land, f: 11 + 6.5 * z, v: 105 + 100 * z, tail: 18 + 24 * z, a: .4 + .58 * z };
    }
    function fill() {
      var n = Math.round(56 * load * Math.min(4, (x1 - x0) * (y1 - y0) / 329160)); drops = drops || [];
      while (drops.length < n) { var d = drop(true); if (opened && Math.abs(d.x - 195) < 62 && d.y > 330) d = drop(); drops.push(d); } drops.length = n;
    }
    /* 우산 윗면의 높이. 우산 밖이면 null */
    function roof(x) {
      var fr = t * 30 + 1, hw = key(k.half, fr), b = 398.5 - .42 * (hw - 53.7), u = (x - 195) / (hw + 5); if (Math.abs(u) >= 1) return null;
      return key(k.dy, fr) + b - (b - 340.6) * Math.sqrt(1 - u * u);
    }
    function spray(x, y, a, n) { while (n--) bits.push({ x: x + R(-3, 3), y: y, vx: R(-32, 32), vy: R(-62, -22), r: R(.6, 1.1), a: a, t: 0, life: R(.22, .42) }); }
    function step(dt) {
      var i, d, a, v, top, was, side, off;
      if (!opened && t >= OPEN) {
        opened = true;
        if (t < OPEN + .3) for (i = 0; i < 14; i++) { a = R(Math.PI, 2 * Math.PI); v = R(70, 170); bits.push({ x: 195 + 62 * Math.cos(a), y: 390 + 60 * Math.sin(a), vx: v * Math.cos(a), vy: v * Math.sin(a), r: R(.7, 1.3), a: .8, t: 0, life: R(.35, .7) }); }
        for (i = 0; i < drops.length; i++) { d = drops[i]; if (d.y > 385 && d.y < 520 && Math.abs(d.x - 195) < 50) d.land = Math.min(d.land, d.y + R(0, 25)); }      /* 우산 밑의 비는 그친다 */
      }
      for (i = 0; i < drops.length; i++) {
        d = drops[i]; was = d.y; d.y += d.v * dt; top = t > OPEN - .1 ? roof(d.x) : null;
        if (top !== null && was + d.f * .36 <= top + 6 && d.y + d.f * .36 >= top) {      /* 우산에 맞는다 */
          side = d.x < 195 ? -1 : 1; off = Math.min(1, Math.abs(d.x - 195) / 58.5);
          if (t < OPEN + .35) hops.push({ g: d.g, f: d.f, x: d.x, y: top - d.f * .36, vx: side * (16 + R(18, 34) * off + R(0, 14)), vy: -R(38, 72), r: 0, w: side * R(1.6, 4.5), a: d.a, t: 0, life: R(.5, .75) });      /* 펴지는 동안에는 털려 나간다 */
          else if (rolls.some(function (p) { return p.vy === undefined && Math.abs(p.x - d.x) < d.f * .95; })) spray(d.x, top - 1, d.a, 2);      /* 앞 숫자가 아직 그 자리에 있으면 겹쳐 그리지 않는다 */
          else rolls.push({ g: d.g, f: d.f, side: side, x0: d.x, y0: top - d.f * .36, x: d.x, y: top - d.f * .36, th: Math.max(Math.asin(off), .2), om: R(.3, .5), r: 0, a: d.a, t: 0, c: 0 });
          if (t < OPEN + .35) spray(d.x, top - 1, d.a, 3); drops[i] = drop();
        } else if (d.y >= d.land) {      /* 바닥에 닿아 물결이 된다 */
          rings.push({ x: d.x, y: d.land + d.f * .3, m: 9 + 9 * d.z, a: .5 + .45 * d.z, t: 0, life: .6 + .2 * d.z });
          spray(d.x, d.land, d.a * .9, 2); drops[i] = drop();
        }
      }
      function age(o) { o.t += dt; return o.t < o.life; }
      function fly(o) { o.vy += G * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.w) o.r += o.w * dt; return age(o); }
      rolls = rolls.filter(function (o) { return roll(o, dt); }); rings = rings.filter(age); bits = bits.filter(fly); hops = hops.filter(fly);
    }
    /* 지붕을 구르는 숫자: 살짝 튀며 앉은 뒤 비탈이 가파를수록 빨라지고, 끝단(90도)에서 아래로 뚝 떨어져 물결이 된다 */
    function roll(o, dt) {
      var K = SLIDE.k, r = 58.5 + o.f * .36 + .4, z, q, e, lead = 1e9, x, y; o.t += dt; o.c = Math.min(1, o.c + dt / .14);
      if (o.vy !== undefined) { o.vy = Math.min(o.vy + SLIDE.fall * K * dt, 173); o.x += o.vx * dt; o.y += o.vy * dt; o.r -= o.side * 2.2 * dt; if (o.y < o.land) return true; rings.push({ x: o.x, y: o.land + o.f * .3, m: 12, a: .75 * o.a, t: 0, life: .6, gold: 1 }); return false; }
      z = Math.min(1, o.t / SLIDE.hop); rolls.forEach(function (p) { if (p !== o && p.vy === undefined && p.side === o.side && p.th > o.th) lead = Math.min(lead, (p.th - o.th) * r); });
      o.om += (SLIDE.g * K / r * Math.sin(o.th) - SLIDE.drag * o.om) * dt * z; if (lead < o.f) o.om = Math.min(o.om, .15); o.th += o.om * dt * (.25 + .75 * z);
      e = 4.5 * Math.sin(Math.PI * z); q = z * z * (3 - 2 * z); x = 195 + o.side * Math.sin(o.th) * (r + e); y = 398.5 - Math.cos(o.th) * (r + e) * .991;
      o.x = o.x0 + (x - o.x0) * q; o.y = o.y0 + (y - o.y0) * q - e * (1 - q); o.r = o.side * (o.th * q + .16 * Math.sin(o.th * r * .25) * z);
      if (o.th >= Math.PI / 2) { o.vy = Math.min(48, o.om * r * .5); o.vx = o.side * R(1.8, 4.8); o.land = o.y + R(45, 84); }
      return true;
    }
    function digit(n, x, y, f, r, a) { g.save(); g.globalAlpha = a; g.translate(x, y); if (r) g.rotate(r); g.scale(f, f); g.fill(gl[n]); g.restore(); }
    function rgba(a) { var m = /(\d+),\s*(\d+),\s*(\d+)/.exec(ink); return m ? 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',' + a + ')' : ink; }
    function draw(ease) {
      var i, o, u, rx, w, b, l;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(q * s, 0, 0, q * s, q * ox, q * oy); g.fillStyle = g.strokeStyle = ink;
      for (i = 0; i < rings.length; i++) {
        o = rings[i]; u = o.t / o.life; rx = 2.5 + (o.m - 2.5) * (1 - Math.pow(1 - u, 1.7)); g.strokeStyle = o.gold ? GOLD : ink; g.globalAlpha = o.a * (1 - u) * ease; g.lineWidth = 1.3; g.beginPath(); g.ellipse(o.x, o.y, rx, rx * .33, 0, 0, 7); g.stroke();
        if (u < .5) { g.globalAlpha *= .6; g.beginPath(); g.ellipse(o.x, o.y, rx * .55, rx * .18, 0, 0, 7); g.stroke(); }
      }
      for (i = 0; i < drops.length; i++) {      /* 꼬리를 끌며 떨어지는 숫자 */
        o = drops[i]; if (o.y < y0 - 14) continue; b = o.y - o.f * .4; w = 1.1 + .7 * o.z;
        l = g.createLinearGradient(0, b - o.tail, 0, b); l.addColorStop(0, rgba(0)); l.addColorStop(.55, rgba(.4)); l.addColorStop(1, rgba(.85));
        g.globalAlpha = o.a * ease; g.fillStyle = l; g.fillRect(o.x - w / 2, b - o.tail, w, o.tail); g.fillStyle = ink; digit(o.g, o.x, o.y, o.f, 0, o.a * ease);
      }
      for (i = 0; i < bits.length; i++) { o = bits[i]; g.globalAlpha = o.a * (1 - o.t / o.life); g.beginPath(); g.arc(o.x, o.y, o.r, 0, 7); g.fill(); }
      for (i = 0; i < hops.length; i++) { o = hops[i]; digit(o.g, o.x, o.y, o.f, o.r, o.a * Math.min(1, 1.25 * (1 - o.t / o.life))); }
      for (i = 0; i < rolls.length; i++) { o = rolls[i]; if (o.c < 1) { g.fillStyle = ink; digit(o.g, o.x, o.y, o.f, o.r, o.a * (1 - o.c)); } g.fillStyle = GOLD; digit(o.g, o.x, o.y, o.f, o.r, Math.max(.8, o.a) * o.c); }
    }
    function frame(now) {
      if (dead) return; if (Date.now() < at) return requestAnimationFrame(frame);
      t = (Date.now() - at) / 1000; if (born < 0) born = t; if (!drops) { opened = t > OPEN + .3; fill(); }
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      if (++seen > 5 && seen <= 50) { sum += dt; if (seen === 50 && sum / 45 > .03) { load = .5; fill(); } }      /* 느린 기기는 비를 절반으로 */
      step(dt); draw(Math.min(1, (t - born) / (born > .1 ? .3 : .08))); if (say) { say(); say = null; } requestAnimationFrame(frame);
    }
    return function (m) {
      if (m.stop) { dead = true; return; }
      if (m.cv) { c = m.cv; g = c.getContext('2d'); still = m.still; at = m.at; k = m.k; gl = m.gl.map(function (d) { return new Path2D(d); }); }
      if (m.ink) ink = m.ink;
      if (m.w) {
        W = m.w; H = m.h; q = m.q; s = m.s; c.width = Math.round(W * q); c.height = Math.round(H * q);
        ox = W / 2 - 195 * s; oy = H * .4633 - 391 * s; x0 = -ox / s; x1 = (W - ox) / s; y0 = -oy / s; y1 = (H - oy) / s; if (drops) fill();
      }
      if (still) { if (!drops) { t = 3; opened = true; fill(); for (var i = 0; i < 90; i++) step(1 / 30); hops = []; bits = []; } draw(1); }      /* 동작 줄이기: 비의 정지 화면 한 장 */
      else if (m.cv) requestAnimationFrame(frame);
    };
  }
  /* ▲ 확정 모양 v3.1 */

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
    /* 첫 화면의 색: 6색 중 무작위 하나. 직전에 보여 준 색의 이름(theme-map.json 의 clip: navy·burgundy·purple·teal·green·gold)을 sessionStorage 에 두고 다음번에는 뺀다.
       첫 화면을 실제로 띄울 때(index.html 이 usnOn 을 켠다)만 고르고 적는다. 색표가 그보다 늦으면 기본 네이비에서 0.3초에 옮겨 간다 */
    var LAST = 'usannote_splash_color_v1', HUES = {};      /* 색 이름 → 분류. 골드처럼 두 분류가 함께 쓰는 색도 하나로 친다 */
    var tone = function () {
      var sp = doc.getElementById('usanSplash'), n = Object.keys(HUES), last = '', pick, t;
      if (!sp || !sp.usnOn || sp.usnTone || !n.length || sp.classList.contains('usn-out')) return;
      try { last = sessionStorage.getItem(LAST) || ''; } catch (e) {}
      if (n.length > 1) n = n.filter(function (k) { return k !== last; });
      sp.usnTone = pick = n[Math.floor(Math.random() * n.length)]; theme = HUES[pick];
      try { sessionStorage.setItem(LAST, pick); } catch (e) {}
      t = doc.createElement('div'); t.setAttribute('aria-hidden', 'true'); t.style.cssText = 'position:absolute;inset:0;background:' + glow(theme); sp.insertBefore(t, sp.firstChild);
      if (t.animate && window.performance && performance.getEntriesByName && performance.getEntriesByName('first-paint').length) t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease' });
      sp.style.setProperty('--usl-umb', THEMES[theme]); sp.style.setProperty('--usl-ink', rain());
      if (sp.usl) sp.usl.look();
    };
    /* 첫 화면의 우산과 비. 먼저 온 쪽이 기다리지 않도록 이 파일과 첫 화면 스크립트가 서로 부른다 */
    window.UsannoteRain = function () {
      tone();
      var sp = doc.getElementById('usanSplash'), u = sp && sp.querySelector('.usn-umb'), st, h; if (!u || sp.usl) return;
      h = +getComputedStyle(u).opacity > 0 ? -1200 : 0;      /* 늦게 왔으면 이미 보이는 펴진 우산에서 이어 간다 */
      st = doc.createElement('style'); st.textContent = '#usanSplash{--h:' + h + 'ms;--u:' + unit(innerWidth, innerHeight).toFixed(4) + 'px}' + look('#usanSplash'); sp.appendChild(st);
      st = doc.createElement('div'); st.innerHTML = mark(false); u.parentNode.replaceChild(st, u);
      sp.usl = stage(sp, h);
    };
    window.UsannoteRain();
    fetch(new URL('theme-map.json?v=9', BASE).href).then(function (r) { return r.json(); }).then(function (map) {
      learn(map); Object.keys(THEMES).forEach(function (k) { var c = map.categories[k].clip || k; HUES[c] = HUES[c] || k; }); tone();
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

  var FADE = 250, HOLD = 300, OPENED = 1000, HUD_DELAY = 140, HUD_FADE = 360;
  var isMap = /-map(\.html)?$/.test(location.pathname);
  var TXT = { ko: '불러오는 중', en: 'Loading', ja: '読み込み中', 'zh-TW': '載入中', 'zh-CN': '加载中' };
  var SOON = { ko: '작품을 준비하고 있어요', en: 'Preparing your exhibit', ja: '作品を準備しています', 'zh-TW': '正在準備作品', 'zh-CN': '正在准备作品' };
  var LATE = { ko: '평소보다 조금 오래 걸리고 있어요', en: 'This is taking a little longer than usual', ja: 'いつもより少し時間がかかっています', 'zh-TW': '比平常多花一點時間', 'zh-CN': '比平时多花一点时间' };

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
    try { var x = new XMLHttpRequest(); x.open('GET', new URL('theme-map.json?v=9', BASE).href, false); x.send(); if (x.status === 200) learn(JSON.parse(x.responseText)); } catch (e) {}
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
    '#usLoader{--h:' + HOLD + 'ms;--u:1px;position:fixed;inset:0;z-index:2147483647;overflow:hidden;contain:strict;' +
      'background:radial-gradient(120% 80% at 50% 44%,#1a3150 0,#0E1B2B 48%,#070e18 100%);transition:opacity ' + FADE + 'ms cubic-bezier(.6,0,.9,.45);-webkit-user-select:none;user-select:none}' +
    '#usLoader.usl-out{opacity:0;pointer-events:none}' +
    '#usLoader .usl-th{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}' +
    '#usLoader .usl-bg{position:absolute;inset:0;background:center/cover no-repeat;opacity:.2}' + look('#usLoader') +
    /* 오래 걸릴 때만: 3초부터 진행 안내, 5초부터 지연 안내 */
    '#usLoader .usl-n{position:absolute;left:24px;right:24px;top:calc(46.33% + var(--u)*112);text-align:center;color:#fff;opacity:0;font:500 14px/1.5 Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Hiragino Sans","PingFang TC","PingFang SC","Noto Sans TC","Noto Sans SC",system-ui,sans-serif;animation:usl-n 2s linear 3s}' +
    '#usLoader .usl-n+.usl-n{animation:usl-n2 .4s ease 5s forwards}@keyframes usl-n{20%,92%{opacity:.78}}@keyframes usl-n2{to{opacity:.78}}' +
    '#usLoader .usl-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '@media (prefers-reduced-motion:reduce){#usLoader .usl-u *,#usLoader .usl-z *,#usLoader .usl-o{animation:none!important}#usLoader .usl-r{display:none}}' +
    '@media print{#usLoader{display:none}}';


  /* 워커로 시작하고, 안 되는 브라우저는 같은 함수를 본문에서 돌린다 */
  function stage(me, hold) {
    var w = null, run = null, url = '', still = false, ro = null, at = Date.now() + hold;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    function size() { var w = me.clientWidth || innerWidth, h = me.clientHeight || innerHeight, s = unit(w, h); me.style.setProperty('--u', s.toFixed(4) + 'px'); return { w: w, h: h, s: s, q: Math.min(window.devicePixelRatio || 1, 1.5) }; }
    function tint() { return theme ? { ink: rain() } : {}; }
    function canvas() { var o = me.querySelector('.usl-cv'), n = doc.createElement('canvas'); n.className = 'usl-cv'; n.setAttribute('aria-hidden', 'true'); o.parentNode.replaceChild(n, o); return n; }
    function init(cv) { var m = size(), l = tint(); m.cv = cv; m.still = still; m.ink = l.ink || 'rgb(244,201,93)'; m.k = { dy: K.dy, half: K.half }; m.gl = GLYPH; m.at = at; return m; }
    function send(m) { if (w) w.postMessage(m); else if (run) run(m); }
    function live() { me.classList.add('usl-live'); }
    function here() { if (w) { w.terminate(); w = null; } if (me.parentNode) { run = scene(live); run(init(canvas())); } }
    var cv = canvas();
    try {
      url = URL.createObjectURL(new Blob(['var f=(' + scene + ')(function(){postMessage(1)});onmessage=function(e){f(e.data)}'], { type: 'text/javascript' }));
      w = new Worker(url); w.onerror = here; w.onmessage = live; var off = cv.transferControlToOffscreen(); w.postMessage(init(off), [off]);
    } catch (e) { here(); }
    if (window.ResizeObserver) { var k = innerWidth + 'x' + innerHeight; ro = new ResizeObserver(function () { var m = size(), n = m.w + 'x' + m.h; if (n !== k) { k = n; send(m); } }); ro.observe(me); }
    return { still: still, look: function () { send(tint()); }, stop: function () { if (w) w.terminate(); else if (run) run({ stop: true }); w = run = null; if (ro) ro.disconnect(); if (url) URL.revokeObjectURL(url); } };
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
    el.innerHTML = '<div class="usl-th"' + (theme ? ' style="opacity:1;background:' + glow(theme) + '"' : '') + '></div><div class="usl-bg"></div>' + spare() + '<canvas class="usl-cv" aria-hidden="true"></canvas>' + mark(true) + '<div class="usl-n" aria-hidden="true">' + SOON[lang()] + '</div><div class="usl-n" aria-hidden="true">' + LATE[lang()] + '</div><span class="usl-t">' + TXT[lang()] + '</span>';
    var img = isMap && veil();
    if (img) el.querySelector('.usl-bg').style.backgroundImage = 'url("' + img + '")';
    if (theme) paint();
    root.classList.add('usl');
    root.appendChild(el); /* body 가 만들어지기 전이라 html 바로 아래에 둔다 */
    el.scene = stage(el, HOLD);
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
  /* 화면 읽기 프로그램에도 같은 때에 알린다 */
  function tell() {
    if (!late && Date.now() - shownAt > 5000) { late = true; el.querySelector('.usl-t').textContent = LATE[lang()]; }
  }
  function check() {
    if (done || !el) return;
    tell();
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
    var me = el, age = Date.now() - shownAt, kl, km, a; if (!me) return;
    if (age < HOLD) { if (me.scene) me.scene.stop(); me.scene = null; }      /* 0.3초 안에 준비됨: 연출 없이 바로 */
    else if (!quick) {
      /* 막대가 끝까지 차고, 긴 침이 12시로 맞춰지고, 금색 시계가 한 번 빛난다. 모두 0.25초 페이드 안에서 끝나 로딩을 붙잡지 않는다 */
      var bar = me.querySelector('.usl-b i'), end = { duration: 100, easing: 'ease-out', fill: 'forwards' };
      if (bar.animate) bar.animate([{ transform: getComputedStyle(bar).transform }, { transform: 'scaleX(1)' }], end);
      if (age > OPENED && me.scene && !me.scene.still && bar.animate) {
        km = me.querySelectorAll('.usl-km'); a = new DOMMatrix(getComputedStyle(km[0]).transform); a = (Math.atan2(a.b, a.a) * 180 / Math.PI + 360) % 360;
        for (kl = 0; kl < km.length; kl++) km[kl].animate([{ transform: 'rotate(' + a + 'deg)' }, { transform: 'rotate(' + (a < 1 ? 0 : 360) + 'deg)' }], end);
        me.classList.add('usl-lit');
      }
    }
    /* 0 이 아니라 .07 에서 시작한다: 공용 셸은 투명도 .06 이하를 없는 요소로 치고 서명 자리를 재므로, 0 이면 서명이 설명 판 자리로 잠깐 내려앉는다 */
    if (!quick && me.animate) hudParts().concat([].slice.call(doc.querySelectorAll('.usn-wm,.usn-chips'))).forEach(function (e) {
      /* 페이지의 CSS 는 건드리지 않는다. 애니메이션이 끝나면 원래 투명도로 돌아간다 */
      var opt = { duration: HUD_FADE, delay: HUD_DELAY + (/usn-(wm|chips)/.test(e.className) ? 200 : 0), easing: 'ease-out', fill: 'backwards' };
      e.animate([{ opacity: .07 }, {}], opt);
      /* 지도 워터마크는 투명도가 !important 로 고정돼 있어 filter 로 같은 효과를 낸다 */
      if (e.matches('.wm,#fsWm')) e.animate([{ filter: 'opacity(0)' }, { filter: 'opacity(1)' }], opt);
    });
    if (quick) root.classList.remove('usl'); /* 옛 로딩 자리에 오류 안내를 쓰는 편이 있어 바로 돌려준다 */
    me.classList.add('usl-out');
    setTimeout(function () {
      if (me.scene) me.scene.stop();
      me.remove(); if (el !== me) return;
      el = null; root.classList.remove('usl'); root.style.removeProperty('--usl-base'); root.style.removeProperty('--usl-umb'); root.style.removeProperty('--usl-ink');
      window.UsannoteLoader.shown = false;
    }, FADE + 40);
  }

  window.UsannoteLoader = { version: '3.1', shown: true, theme: '', themeFrom: '' };
  findTheme();
  show();
  if (!isMap) addEventListener('error', function (e) { if (!errAt && !done && e.error) errAt = Date.now(); });
  /* 지도에서 보기 방식을 바꾸면 us-boot 가 다시 붙고 새로 읽는다. 그 순간부터 같은 화면으로 덮는다 */
  if (isMap) new MutationObserver(function () {
    if (!el && root.classList.contains('us-boot')) { window.UsannoteLoader.shown = true; show(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
