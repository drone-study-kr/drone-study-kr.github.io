/* 우산노트 라이브 아이콘 v2.0 (2026-12-31)
   비 = 첫 헤더 마크(2026-12-27)의 정갈한 0·1 아홉 줄 그대로: 글자 6.4 · 굵기 800 · 세로 간격 8 · #8FD7FF · 줄마다 5.4~6.9초에 한 바퀴
        글자 대부분은 농도 18% 로 옅게 깔리고, 밝은 무리만 줄마다 저마다의 때에 한 번씩 내려와 드문드문 보인다
   물리 = 지붕에 닿은 숫자가 금빛으로 튕기거나 곡면을 타고 흘러내린다(중력 · 되튐 · 스플래시 값은 v1.7 과 같다)
   줄마다 저마다의 주기로 이음매 없이 돈다.

   처음 한 번 '팡!' (헤더 · 푸터가 같은 코드)
     접힌 슬림 우산이 0.35초 동안 올라옴 → easeOutBack 으로 활짝 → 사방으로 0·1 스플래시, 우산 아래의 비가 위에서부터 걷힘 → 기본 반복(합쳐 1.85초)
     마크가 화면에 처음 들어올 때 한 번만 재생한다(IntersectionObserver). 홈 첫 화면(#usanSplash)이 덮고 있으면 걷히기 시작할 때까지 접힌 채 기다린다
     크기를 늘리지 않고 path 의 점을 옮기므로 선 굵기(3.2)와 꼭지 정점(돌출 0px)은 모든 프레임에서 같다
     그 뒤로는 setTheme 으로 색이 바뀔 때마다(홈의 탭) 보이는 마크가 0.26초 동안 접혔다가 바로 다시 '팡!' 펴진다. 접히는 중에 또 누르면 색만 바뀌고 이어서 한 번만 펴진다
     prefers-reduced-motion: reduce 이면 처음부터 펴진 우산. 끄려면 data-usan-logo-live='{"intro":false}'

   쓰는 법
     <span class="hs-stage" data-usan-logo-live> …정적 SVG 우산(64×64)… </span>   → 자동으로 비가 붙는다
     UsanLogoLive.mount(el, { view:[x,y,size], frame:false, worker:true })          → 직접 붙이기 / .destroy()
       view 는 64×64 우산 좌표에서 비를 그릴 범위. 네 번째 값에 'calm' 을 주면 우산 위에만 숫자가 하나씩 천천히 떨어진다(로딩 화면). frame:false 는 금테 없는 우산(스플래시)
     UsanLogoLive.setTheme('war')                                                   → 금테 배지·헤더 배경·푸터 배경·두 배너의 0·1 비를 그 카테고리 색으로 0.4초 동안 한꺼번에 바꾼다
       값은 assets/theme-map.json 의 카테고리 이름(war) · topic(masterworks) · 작품 파일 이름(ww2-map) 중 아무거나. 'all' 이나 모르는 값은 fallback(딥 네이비)
       색 값은 이 파일에 없다. JSON 은 setTheme 을 처음 부를 때만 읽으므로 부르지 않는 페이지는 아무것도 달라지지 않는다
       배경과 배너의 비는 <html> 의 CSS 변수 --usn-band · --usn-rain · --usn-rain-2 로 넘기고 'usannote:theme' 이벤트로 알린다. '전체'에서는 변수를 비워 홈의 기본 모습(화면 테마의 헤더 색 · 네이비 푸터 · 다섯 색 비)으로 돌아간다
       이 파일보다 먼저 정해지면 window.USAN_LOGO_THEME = 'war' 로 적어 둔다(불러오면서 읽는다). 금테 없는 우산(스플래시·로딩)은 바뀌지 않는다
   우산은 항상 SVG 가 그린다(이 파일이 없어도 아이콘은 보인다). 여기서는 비와 반짝임만 캔버스에 그린다.

   · 궤적은 처음 한 번 계산해 두고 화면마다 읽기만 한다 → 매 프레임 물리 계산 없음
   · 모든 아이콘이 requestAnimationFrame 하나를 같이 쓰고, 화면 밖·탭 비활성이면 멈춘다
   · prefers-reduced-motion: reduce 이면 부딪히는 순간의 정지 화면 한 장만 그린다
   · 우산 꼭지: 좌우 지붕 선과 꼭지가 모두 정점 (32, 20) 한 점에서 시작하는 한 path 를 한 번만 긋는다. 굵기가 같아 꼭지의 둥근 끝이 지붕 선 밖으로 나올 수 없다
     DOME[1](펴진 우산)과 같은 도형: index.html 의 헤더·푸터 마크 · ambient-studio.js. 꼭지 길이를 바꾸면 여기 TOP 도 함께 바꾼다
   · 우산 안쪽과 그 아래는 궤적에서 피하고 한 번 더 오려 내므로 비가 한 픽셀도 들어가지 않는다 */
(function (W) {
  'use strict';
  if (W.UsanLogoLive) return;

  /* ───── 그리기 (화면·워커·아이콘 추출이 모두 같은 함수를 쓴다) ───── */
  function core() {
    /* 떨어지는 비: 첫 헤더 마크(2026-12-27, SVG .bm-rain)의 값 그대로. [가로 자리, 한 바퀴(64) 도는 초, 시작 시각(초), 아래→위 여덟 글자]
       양끝 줄만 6 → 6.6, 58 → 57.4: 지금 금테 안쪽에서 글자가 잘리지 않는 자리 */
    var COL = [[6.6, 5.6, .4, '01110010'], [12, 6.4, 2.9, '01010110'], [18, 5.9, 1.3, '01001111'], [24, 6.9, 3.8, '00110011'], [32, 5.4, .9, '00011011'],
      [40, 6.6, 2.2, '01111001'], [46, 5.7, 4.4, '01101111'], [52, 6.2, 1.7, '00100010'], [57.4, 5.9, 3.1, '01110110']];
    var RFS = 6.4, STEP = 8, RMID = 2.3, RAIN = [143, 215, 255];
    /* 튕기는 숫자: 글자 5.6. 비는 지붕에 닿기 직전 금빛이 되면서 이 크기로 이어진다 */
    var FS = 5.6, MID = 2.02, FONT = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', GOLD = [244, 201, 93], WARM = [235, 198, 105], GOLD2 = [255, 234, 168];
    var ORDER = [4, 3, 0, 5, 2, 6, 1], SOFT = [232, 240, 255];                            /* 잔잔한 비(calm): 일곱 자리에 6초마다 숫자 하나씩, 저마다 다른 높이에서 따로 떨어진다 */
    var LOOP = 6, HZ = 60, N = 5.4 * HZ, PI = Math.PI;      /* LOOP 는 calm 의 주기 */
    var CX = 32, CY = 38, OUT = 19.6, TOP = 15.6;          /* 지붕은 반지름 18 의 반원 + 선 두께 절반 1.6, 꼭지 끝 = 17.2 - 1.6 */
    var RG = FS * .42;                                     /* 숫자 한 개의 반지름 */
    var STILL = 6.95, cache = {};                      /* 양쪽 어깨에서 함께 튀는 순간(정지 화면·아이콘용) */
    function rnd(n) { var s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function mod(a, n) { return ((a % n) + n) % n; }
    function fade(y) { var u = y / 64; return u <= 0 ? .18 : u < .3 ? .18 + .74 * u / .3 : u < .78 ? .92 - .32 * (u - .3) / .48 : u < 1 ? .6 * (1 - (u - .78) / .22) : 0; }

    /* 옛 마크의 농도는 화면이 아니라 줄에 붙어 함께 내려간다. p: 이 줄이 한 바퀴에서 내려온 거리(0~64). 새 무리는 번쩍 켜지지 않고 0.7초에 걸쳐 밝아진다 */
    function wave(y, p, v) { var r = clamp(p / v / .7, 0, 1); return .18 + (fade(y - p) - .18) * r * r * (3 - 2 * r); }

    /* 숫자가 지붕에 닿은 뒤: 튕기고, 곡면을 타고 미끄러지고, 처마 바깥으로 떨어진다 */
    function bounce(x, y, seed) {
      var X = [], Y = [], A = [], P = [], hits = [], side = x < CX - .1 ? -1 : x > CX + .1 ? 1 : rnd(seed * 5.9) < .5 ? -1 : 1;
      var vx = 0, vy = 26, rot = 0, w = 0, touch = 0, age = 0, C = [[CX, CY, OUT + RG], [CX, TOP + 1.6, 1.6 + RG]];
      if (Math.abs(x - CX) < .1) x += side * .5;
      for (var f = 0; f < N - 2 && age < 1.3; f++) {
        for (var q = 0; q < 2; q++) {
          var dx = x - C[q][0], dy = y - C[q][1], r = Math.sqrt(dx * dx + dy * dy), rc = C[q][2];
          if (r > rc + .02 || (q === 0 && dy > 0)) continue;
          var nx = dx / r, ny = dy / r, vn = vx * nx + vy * ny; x = C[q][0] + nx * rc; y = C[q][1] + ny * rc;
          if (vn < 0) {
            var tx = -ny * side, ty = nx * side, vt = vx * tx + vy * ty, e = touch ? .22 : .40 + .16 * rnd(seed * 4.3);
            if (-vn > 9 && touch < 3) hits.push({ f: f, x: x - nx * RG, y: y - ny * RG, a: Math.atan2(y - CY, x - CX), nx: nx, ny: ny, p: touch ? .45 : 1, s: seed });
            if (!touch) { w = side * (2 + 3.5 * rnd(seed * 6.1)); vt += 7 + 7 * rnd(seed * 9.7); }
            touch++; vt = vt * .985 + .35; vx = tx * vt - nx * vn * e; vy = ty * vt - ny * vn * e;
          }
        }
        /* 처마 아래로는 우산 폭 바깥, 옆 열의 비와 겹치지 않는 좁은 길로만 */
        var lim = OUT + FS * .27 + .3; if (y > CY - 1 && Math.abs(x - CX) < lim) { x = CX + side * lim; if (vx * side < 0) vx = 0; }
        var far = 24.6 - 2.9 * clamp((y - 24) / 8, 0, 1); if (Math.abs(x - CX) > far) { x = CX + side * far; vx *= .2; }
        X.push(x); Y.push(y); P.push(rot); A.push(.95 * clamp(1 - (age - .75) / .5, 0, 1) * clamp((66 - y) / 9, 0, 1));
        var dt = 1 / HZ; vy = Math.min(vy + 62 * dt, 46); x += vx * dt; y += vy * dt; rot += w * dt; age += dt;
      }
      return { X: X, Y: Y, A: A, P: P, hits: hits, len: X.length };
    }

    function build(view, frame) {
      var key = view.join() + !!frame; if (cache[key]) return cache[key];
      var cols = [], drops = [], hits = [], calm = view[3] === 'calm', x0 = frame ? 4 : view[0], x1 = frame ? 60 : view[0] + view[2];
      function at(i) { return COL[mod(i, 9)][0] + 58 * Math.floor(i / 9); }
      for (var i = 9 * Math.floor(x0 / 58) - 1; at(i) <= x1; i++) {
        if (at(i) < x0 || (calm && Math.abs(at(i) - CX) >= OUT)) continue;
        var d = COL[mod(i, 9)], L = calm ? LOOP : d[1], c = { i: i, x: at(i), L: L, v: 64 / L, off: 64 * d[2] / L, per: 8, ch: [], sel: [], on: 0, stop: 1e9 }, dx = Math.abs(c.x - CX);
        if (dx < OUT + RG) c.stop = dx < 1 ? TOP - RG : Math.min(CY - Math.sqrt(Math.pow(OUT + RG, 2) - dx * dx), 1e9);
        if (calm) c.off = -c.v * LOOP * ORDER[mod(i, 7)] / 7;     /* 높이가 서로 겹치지 않게 고르게 */
        for (var n = 0; n < c.per; n++) {                    /* 여덟 칸마다 되풀이 = c.L 초 */
          c.ch.push(calm ? String(ORDER[mod(i, 7)] % 2) : d[3].charAt(n));
          var hit = c.stop < 1e9, pick = hit && mod(n * 5 + i * 3 + (rnd(i * 2.3 + n) > .5 ? 1 : 0), 5) < 2; if (calm) pick = n === c.on; c.sel.push(pick);
          if (!hit || (calm && !pick)) continue;
          var t = mod((c.stop + RMID - c.off + n * STEP) / c.v, L), seed = i * 17 + n + 3;   /* 이 칸이 지붕에 닿는 시각 */
          if (pick) { var b = bounce(c.x, c.stop, seed); b.t0 = t; b.L = L; b.c = c.ch[n]; drops.push(b); b.hits.forEach(function (h) { h.t = mod(t + h.f / HZ, L); h.L = L; hits.push(h); }); }
          else { var ax = c.x - CX, r = Math.sqrt(ax * ax + Math.pow(c.stop - CY, 2)), top = dx < 1; hits.push({ t: t, L: L, x: top ? CX : c.x - ax / r * RG, y: top ? TOP : c.stop + (CY - c.stop) / r * RG, a: Math.atan2(c.stop - CY, ax), nx: ax / r, ny: (c.stop - CY) / r, p: .28, s: seed }); }
        }
        cols.push(c);
      }
      return cache[key] = { cols: cols, drops: drops, hits: hits, x0: view[0], y0: view[1], s: view[2], calm: calm };
    }

    function rr(g, x, y, s, r) { g.moveTo(x + r, y); g.arcTo(x + s, y, x + s, y + s, r); g.arcTo(x + s, y + s, x, y + s, r); g.arcTo(x, y + s, x, y, r); g.arcTo(x, y, x + s, y, r); g.closePath(); }
    function ink(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }

    /* '팡!' 하는 순간: 지붕 둘레로 퍼지는 빛 한 줄 + 사방으로 털려 나가는 0·1 과 알갱이. z: 터진 뒤의 초 */
    function splash(g, z, rain, gold) {
      var e = 1 - Math.exp(-5.2 * z), i, w = Math.max(0, 1 - z / .5);
      if (w) { g.strokeStyle = ink([255, 240, 190], .8 * w * w); g.lineWidth = .5 + 1.5 * w; g.beginPath(); g.arc(CX, CY, OUT + .8 + 8 * e, -PI * 1.04, PI * .04); g.stroke(); }
      for (i = 0; i < 22; i++) {
        var big = i % 2 === 0, life = .62 + .34 * rnd(i * 3.7), a = 1 - z / life; if (a <= 0) continue;
        var an = -PI * (-.07 + 1.14 * (i + .2 + .6 * rnd(i * 7.7)) / 22), r = OUT + 2 + (7 + 9 * rnd(i * 5.1)) * e, x = CX + Math.cos(an) * r, y = CY + Math.sin(an) * r + 16 * z * z;
        if (y > CY - 2) x = CX + (x < CX ? -1 : 1) * Math.max(Math.abs(x - CX), OUT + 2);
        g.fillStyle = ink(i % 4 ? gold : rain, Math.min(1, a * 1.5));
        if (big) { g.save(); g.translate(x, y); g.rotate((rnd(i * 2.9) - .5) * 9 * e); g.fillText(i % 4 ? '1' : '0', 0, MID); g.restore(); }
        else { g.beginPath(); g.arc(x, y, .5 + .45 * a, 0, 2 * PI); g.fill(); }
      }
    }

    function blend(a, b, k) { return k ? [0, 1, 2].map(function (z) { return Math.round(a[z] + (b[z] - a[z]) * k); }) : a; }
    /* ───── 우산 도형 ───── 접힘(0)과 펴짐(1)이 같은 개수의 점을 가져 사이를 그대로 잇는다. 두 도형 모두 정점 (32, 20) 한 점에서 시작해 그 점에서 끝난다 */
    var DOME = [
      [32, 20, 33.6, 20, 35, 32, 35, 45, 34.5, 44.3, 34, 44.3, 33.5, 45, 33, 44.3, 32.5, 44.3, 32, 45, 31.5, 44.3, 31, 44.3, 30.5, 45, 30, 44.3, 29.5, 44.3, 29, 45, 29, 32, 30.4, 20, 32, 20],
      [32, 20, 42, 20, 50, 28, 50, 38, 46.4, 35.3, 42.8, 35.3, 41, 38, 38.3, 35.3, 34.7, 35.3, 32, 38, 29.3, 35.3, 25.7, 35.3, 23, 38, 21.2, 35.3, 17.6, 35.3, 14, 38, 14, 28, 22, 20, 32, 20]];
    /* k: 펴진 정도(easeOutBack 이라 잠깐 1 을 넘는다), dy: 위아래 이동 → [지붕과 꼭지, 손잡이] */
    function shape(k, dy) {
      var p = DOME[0].map(function (a, i) { return (a + (DOME[1][i] - a) * k + (i % 2 ? dy : 0)).toFixed(3); }), d = 'M' + p[0] + ' ' + p[1];
      for (var i = 2; i < p.length; i += 6) d += 'C' + p.slice(i, i + 6).join(' ');
      return [d + 'zM32 ' + (20 + dy).toFixed(3) + 'v-2.8', 'M32 ' + (45 - 7 * k + dy).toFixed(3) + 'V' + (49 + dy).toFixed(3) + 'a4.5 4.5 0 0 1-9 0'];
    }

    /* ───── 첫 진입 '팡!' ───── u: 시작한 뒤의 초 → { k, dy, hand: 시곗바늘 크기, tau: 펴지기 시작한 뒤의 초 }. 끝났으면 null */
    var RISE = .35, POP = .5, CAUGHT = .16, DONE = 1.85;
    function back(z) { z = clamp(z, 0, 1) - 1; return 1 + 2.70158 * z * z * z + 1.70158 * z * z; }
    function intro(u) {
      if (u >= DONE) return null;
      var r = 1 - clamp(u / RISE, 0, 1), k = back((u - RISE) / POP);
      return { k: k, dy: u < RISE ? 4 - 7 * (1 - r * r * r) : -3 * (1 - k), hand: back((u - RISE - .14) / .36), tau: u - RISE };
    }

    /* ───── 접었다 다시 펴기 ───── u: 접기 시작한 뒤의 초, f: 접기 시작할 때의 모습. 다 접히면 올라오는 동작 없이 곧바로 intro() 의 '팡!' 으로 이어진다
       wet: 0 = 지붕이 비를 막고 있음 ~ 1 = 다 접혀 비가 우산 자리를 그대로 지나감 */
    var FOLD = .26;
    function refold(u, f) {
      if (u >= FOLD) return intro(RISE + u - FOLD);
      var z = clamp(u / FOLD, 0, 1); z = z * z * (3 - 2 * z);
      return { k: f.k * (1 - z), dy: f.dy + (-3 - f.dy) * z, hand: Math.max(0, f.hand * (1 - 1.5 * z)), tau: -1, wet: f.wet + (1 - f.wet) * z };
    }
    /* 펴지는 도중에 다시 접을 때 이어받을 모습 */
    function now(o) { return o ? { k: o.k, dy: o.dy, hand: o.hand, wet: o.wet >= 0 ? o.wet : 1 - clamp((o.tau - CAUGHT + .1) / .95, 0, 1) } : { k: 1, dy: 0, hand: 1, wet: 0 }; }

    /* g: 2D 컨텍스트, px: 캔버스 한 변(픽셀), t: 초, tone: { rain: 비 색, k: 0 = 기본 금빛 ~ 1 = 카테고리 색 위의 밝은 금빛 }, o: intro() 의 값(펴지는 중일 때만) */
    function draw(g, px, t, view, frame, tone, o) {
      var lift = tone ? tone.k : 0, rain = tone ? tone.rain : RAIN, gold = blend(GOLD, GOLD2, lift), warm = blend(WARM, GOLD2, lift);
      var B = build(view, frame), k = px / B.s, i, j, big = '800 ' + RFS + 'px ' + FONT;
      var held = o ? o.tau - CAUGHT : 1e9;                   /* 지붕이 비를 막기 시작한 뒤의 초. 음수면 아직 접혀 있어 비가 그대로 지나간다 */
      var wet = o && o.wet >= 0 ? o.wet : null;              /* 접히는 중 */
      var dim = o ? .5 * (1 - clamp(held, 0, 1)) * (wet === null ? 1 : wet) : 0;        /* 펴지는 동안은 걷히는 비가 보이게 조금 진하게 */
      g.setTransform(k, 0, 0, k, -B.x0 * k, -B.y0 * k);
      g.save(); g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      if (frame) { g.beginPath(); rr(g, 4.6, 4.6, 54.8, 11.6); g.clip(); }
      /* 우산 안쪽 + 그 아래를 오려 낸다(펴지는 중에는 아래의 비가 걷히는 모습이 보여야 하므로 끝에서 우산 모양만 지운다) */
      if (!o) {
        g.beginPath(); g.rect(B.x0 - 1, B.y0 - 1, B.s + 2, B.s + 2);
        g.moveTo(CX - OUT, B.y0 + B.s + 1); g.lineTo(CX - OUT, CY); g.arc(CX, CY, OUT, PI, 0); g.lineTo(CX + OUT, B.y0 + B.s + 1); g.closePath(); g.clip('evenodd');
      }
      /* 비 */
      for (i = 0; i < B.cols.length; i++) {
        var c = B.cols[i], s = c.off + c.v * mod(t, c.L), m = Math.floor((s - B.y0) / STEP), low = B.y0 + B.s + 4, end = o ? low : Math.min(c.stop, low);
        for (j = m; ; j--) {
          var y = s - j * STEP, yc = y - RMID; if (yc >= end) break;
          var n = mod(j, c.per); if (B.calm && n !== c.on) continue;
          var base = B.calm ? SOFT : rain, a = B.calm ? .74 : Math.max(wave(y, mod(s, 64), c.v), dim), near = c.stop - yc, col = base, q = 0;
          if (a < .015) { if (y > 60) break; continue; }
          if (near <= 0) { if (wet !== null) a *= clamp((62 * wet - (yc - c.stop)) / 9, 0, 1); else if (held > -.1) a *= clamp((yc - c.stop + 4 - 62 * Math.pow((held + .1) / .95, 1.3)) / 9, 0, 1); }   /* 이미 지나간 비는 위에서부터 걷힌다 */
          else if (wet !== null || held + near / c.v > 0) {
            if (c.sel[n] && near < 7) { q = 1 - near / 7; q *= q * (wet === null ? clamp((held + .3) / .3, 0, 1) : 1 - wet); col = blend(base, warm, q); a += (.92 - a) * q; }   /* 튕길 숫자는 닿기 직전 금빛으로 */
            else if (near < 1.4) a *= wet === null ? near / 1.4 : near / 1.4 + (1 - near / 1.4) * wet;
          }
          if (a < .015) continue;
          g.font = q ? '800 ' + (RFS + (FS - RFS) * q).toFixed(2) + 'px ' + FONT : big; g.fillStyle = ink(col, a); g.fillText(c.ch[n], c.x, y - (RMID - MID) * q);
        }
      }
      g.font = '700 ' + FS + 'px ' + FONT;
      if (wet !== null) { held = 1e9; g.globalAlpha = 1 - wet; }   /* 접히는 동안 튕기던 숫자와 빛은 옅어진다 */
      /* 지붕에 맞고 튕겨 흘러내리는 숫자 */
      for (i = 0; i < B.drops.length; i++) {
        var d = B.drops[i], u = mod(t - d.t0, d.L) * HZ; if (u >= d.len - 1 || u > held * HZ) continue;
        j = Math.floor(u); var f = u - j, al = d.A[j] + (d.A[j + 1] - d.A[j]) * f; if (al < .02) continue;
        g.save(); g.translate(d.X[j] + (d.X[j + 1] - d.X[j]) * f, d.Y[j] + (d.Y[j + 1] - d.Y[j]) * f); g.rotate(d.P[j] + (d.P[j + 1] - d.P[j]) * f);
        g.fillStyle = ink(gold, al); g.fillText(d.c, 0, MID); g.restore();
      }
      /* 닿는 순간의 미세한 반짝임: 번짐 + 지붕 선을 따라 퍼지는 빛 + 튀는 알갱이 */
      for (i = 0; i < B.hits.length; i++) {
        var h = B.hits[i], v = mod(t - h.t, h.L); if (v > .46 || v > held) continue;
        var z = v / .46, w = Math.pow(1 - z, 1.4) * h.p, rad = (FS * .62 + 4.2 * Math.sqrt(z)) * (.45 + .4 * h.p), rg = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, rad);
        rg.addColorStop(0, ink([255, 240, 196], .95 * w)); rg.addColorStop(.35, ink([250, 206, 96], .5 * w)); rg.addColorStop(1, ink(GOLD, 0));
        g.fillStyle = rg; g.beginPath(); g.arc(h.x, h.y, rad, 0, 2 * PI); g.fill();
        if (h.p < .4) continue;
        var wa = .06 + .20 * Math.sqrt(z) * h.p; g.strokeStyle = ink([255, 240, 190], w * w * w); g.lineWidth = .7;
        g.beginPath(); g.arc(CX, CY, OUT + .1, Math.max(-PI, h.a - wa), Math.min(0, h.a + wa)); g.stroke();
        if (h.p === 1) for (j = 0; j < 4; j++) {
          var an = Math.atan2(h.ny, h.nx) + (j / 3 - .5) * 2.1 + .3 * (rnd(h.s * 3 + j) - .5), sp = 13 + 11 * rnd(h.s + j * 5.3);
          g.fillStyle = ink([255, 226, 150], w * 1.2); g.beginPath(); g.arc(h.x + Math.cos(an) * sp * v, h.y + Math.sin(an) * sp * v + 26 * v * v, .5 * (1 - .5 * z), 0, 2 * PI); g.fill();
        }
      }
      g.globalAlpha = 1;
      if (o) {
        if (o.tau > .1) splash(g, o.tau - .1, rain, gold);
        /* 지금 우산이 차지한 자리를 지운다. 우산은 SVG 가 그린다 */
        var p = shape(o.k, o.dy), dome = new Path2D(p[0]);
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 3.2; g.fill(dome); g.stroke(dome); g.stroke(new Path2D(p[1]));
      }
      g.restore();
      /* 금테 없는 화면(로딩·첫 화면)은 가장자리가 직선으로 잘려 보이지 않게 옅어지며 사라진다 */
      if (frame === 0) {
        g.save(); g.globalCompositeOperation = 'destination-in';
        [[0, B.s, .22, .84], [B.s, 0, .24, .76]].forEach(function (e) {
          var m = g.createLinearGradient(B.x0, B.y0, B.x0 + e[0], B.y0 + e[1]);
          m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(e[2], '#000'); m.addColorStop(e[3], '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = m; g.fillRect(B.x0, B.y0, B.s, B.s);
        });
        g.restore();
      }
    }
    return { STILL: STILL, RAIN: RAIN, draw: draw, build: build, shape: shape, intro: intro, refold: refold, now: now, FOLD: FOLD, DONE: DONE };
  }

  var C = core(), STILL = -2;
  var D = W.document, list = [], raf = 0, frozen = null, frozenU = null, mq = null, reduced = false, io = null, first = null;
  try { mq = W.matchMedia('(prefers-reduced-motion: reduce)'); reduced = mq.matches; } catch (e) {}

  /* 공식 배지(배경·금테·한 줄 우산·시계 바늘). 화면에서는 SVG 가 맡고, 아이콘·영상 추출에만 쓴다 */
  function badge(g, px, o) {
    var k = px / 64; o = o || {}; g.setTransform(k, 0, 0, k, 0, 0); g.save(); g.lineCap = g.lineJoin = 'round';
    if (!o.bare) {
      g.fillStyle = '#0E1E36';
      g.fill(new Path2D('M16.3 2.1H47.7A14.2 14.2 0 0 1 61.9 16.3V47.7A14.2 14.2 0 0 1 47.7 61.9H16.3A14.2 14.2 0 0 1 2.1 47.7V16.3A14.2 14.2 0 0 1 16.3 2.1Z'));
      g.strokeStyle = '#E5B94C'; g.lineWidth = o.rim || 3.4;
      g.stroke(new Path2D('M16.3 2.1H47.7A14.2 14.2 0 0 1 61.9 16.3V47.7A14.2 14.2 0 0 1 47.7 61.9H16.3A14.2 14.2 0 0 1 2.1 47.7V16.3A14.2 14.2 0 0 1 16.3 2.1Z'));
    }
    g.strokeStyle = '#fff'; g.lineWidth = 3.2; g.fillStyle = '#0E1E36';
    var dome = new Path2D('M32 20c10 0 18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0c0-10 8-18 18-18zM32 20v-2.8');
    g.fill(dome); g.stroke(dome); g.stroke(new Path2D('M32 38v11a4.5 4.5 0 0 1-9 0'));
    g.strokeStyle = g.fillStyle = '#F4C95D'; g.lineWidth = 2.7; g.stroke(new Path2D('M32 29.5v-6M32 29.5l4.8 2.6')); g.beginPath(); g.arc(32, 29.5, 1.9, 0, 6.2832); g.fill(); g.restore();
  }

  function now() { return performance.now() / 1000; }
  function live() { return !reduced && frozen === null && !D.hidden; }
  function mark(it, s) { if (it.state !== s) { it.state = s; it.host.setAttribute('data-usan-live', s); } }
  function size(it) {
    var w = it.cv.getBoundingClientRect().width || 0, px = Math.max(16, Math.round(w * Math.min(W.devicePixelRatio || 1, 1.5)));
    if (it.px !== px) { it.px = px; if (it.worker) it.worker.postMessage({ px: px }); else it.cv.width = it.cv.height = px; }
  }
  /* ───── 첫 진입 '팡!' ───── it.intro: 'wait' = 접힌 채 기다림 · 숫자 = 시작한 시각 · null = 끝남 */
  /* 첫 화면이 덮고 있거나 번역을 넣느라 본문을 숨긴 동안에는 시작하지 않는다 */
  function covered() { var s = D.getElementById('usanSplash'); return D.documentElement.classList.contains('i18n-wait') || !!s && !s.classList.contains('usn-out'); }
  function step(it, t) {
    if (reduced) { it.intro = null; return null; }                                   /* 동작 줄이기: 처음부터 펴진 우산 */
    if (frozen !== null) return frozenU === null || !it.parts ? null : C.intro(frozenU);
    if (it.fold !== null) { var f = C.refold(t - it.fold, it.from); if (!f) it.fold = null; return f; }
    if (it.intro === null) return null;
    if (it.intro === 'wait') { if (!it.met || !live() || covered()) return C.intro(0); it.intro = t; }
    var o = C.intro(t - it.intro); if (!o) it.intro = null; return o;
  }
  /* 색이 바뀔 때: 보이는 마크를 접었다가 다시 편다. 처음 펴지기를 기다리는 마크와 화면 밖의 마크는 그대로 둔다 */
  function flap(it) {
    var t = now(); if (!it.parts || !it.seen || it.intro === 'wait' || !live() || covered()) return;
    if (it.fold !== null && t - it.fold < C.FOLD) return;
    it.from = C.now(step(it, t)); it.intro = null; it.fold = t;
  }
  /* SVG 우산의 점을 옮긴다. o 가 null 이면 원래 도형으로 되돌린다 */
  function pose(it, o) {
    var p = it.parts, d; if (!p || (!o && !it.posed)) return; it.posed = !!o;
    d = o ? C.shape(o.k, o.dy) : p.d; p.dome.setAttribute('d', d[0]); p.stem.setAttribute('d', d[1]);
    p.hands.forEach(function (h) {
      if (!o) { h.removeAttribute('transform'); h.style.opacity = ''; return; }
      h.setAttribute('transform', 'translate(32 ' + (29.5 + o.dy).toFixed(3) + ') scale(' + Math.max(0, o.hand).toFixed(3) + ') translate(-32 -29.5)'); h.style.opacity = Math.min(1, Math.max(0, o.hand * 1.6)).toFixed(2);
    });
  }
  function anatomy(host) {
    var p = host.querySelectorAll('svg > path'), c = host.querySelector('svg > circle'); if (p.length !== 4 || !c) return null;
    return { dome: p[0], stem: p[1], hands: [c, p[2], p[3]], d: [p[0].getAttribute('d'), p[1].getAttribute('d')] };
  }
  function paint(it, t) {
    if (it.worker) return; var o = step(it, t); pose(it, o); if (!it.px) return;
    it.g.setTransform(1, 0, 0, 1, 0, 0); it.g.clearRect(0, 0, it.px, it.px); C.draw(it.g, it.px, t, it.view, it.frame, tone(it), o);
  }
  function tick() {
    raf = 0; var t = now(), any = false;
    for (var i = list.length - 1; i >= 0; i--) {
      var it = list[i]; if (!it.host.isConnected) { it.destroy(); continue; }
      if (it.seen && !it.worker) { paint(it, t); any = true; }
    }
    if (any && live()) raf = W.requestAnimationFrame(tick);
  }
  function sync() {
    var on = live();
    if (raf && !on) { W.cancelAnimationFrame(raf); raf = 0; }
    list.forEach(function (it) {
      var run = on && it.seen;
      mark(it, reduced || frozen !== null ? 'still' : run ? 'on' : 'paused');
      if (it.worker) it.worker.postMessage({ run: run, still: frozen !== null ? frozen : reduced ? STILL : -1 });
      else if (reduced || frozen !== null) paint(it, frozen !== null && frozen !== STILL ? frozen : C.STILL);
    });
    if (on && !raf && list.some(function (it) { return it.seen && !it.worker; })) raf = W.requestAnimationFrame(tick);
  }

  /* ───── 카테고리 색 ───── 값은 assets/theme-map.json 한 곳에서만 온다 */
  var MAP_URL = null, FADE = .4, map = null, asked = false, want = null, theme = null;   /* theme = { key, bg, dome, on } */
  try { MAP_URL = new URL('theme-map.json?v=5', D.currentScript.src).href; } catch (e) { MAP_URL = '/assets/theme-map.json?v=5'; }
  /* CSS 의 ease = cubic-bezier(.25,.1,.25,1). 배경(CSS)과 비(캔버스)가 같은 순간에 같은 만큼 바뀐다 */
  function ease(x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    for (var a = 0, b = 1, m = x, i = 0; i < 18; i++) { m = (a + b) / 2; if (3 * m * (1 - m) * .25 + m * m * m < x) a = m; else b = m; }   /* x(m) = .75·m(1-m)² + .75·m²(1-m) + m³ */
    return .3 * m * (1 - m) * (1 - m) + 3 * m * m * (1 - m) + m * m * m;
  }
  function tone(it) {
    var z = ease((now() - it.l0) / FADE), a = it.a, b = it.b; if (z >= 1) return b;
    return { rain: [0, 1, 2].map(function (i) { return Math.round(a.rain[i] + (b.rain[i] - a.rain[i]) * z); }), k: a.k + (b.k - a.k) * z };
  }
  function findKey(k) {
    k = String(k || ''); var c = map.categories, n; if (c.hasOwnProperty(k)) return k;
    for (n in c) if (c[n].topic === k || (c[n].works || []).indexOf(k) >= 0) return n;
    return 'all';
  }
  function mixHex(a, b, t) { return '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(parseInt(a.substr(i, 2), 16) * t + parseInt(b.substr(i, 2), 16) * (1 - t)).toString(16)).slice(-2); }).join(''); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  /* 바탕 = 카테고리 색, 우산 안쪽 = 그 색 60% + 딥 네이비 40%(탭마다 색이 보이면서도 흰 선·금빛 시곗바늘이 또렷하다), 금테 안쪽에는 가는 어두운 선 */
  function skin() {
    if (D.getElementById('usanMarkCss')) return; var st = D.createElement('style'); st.id = 'usanMarkCss';
    st.textContent = '[data-usan-mark]{background-color:var(--um-bg)!important;transition:background-color .4s ease}' +
      '[data-usan-mark]>svg>path:first-of-type{fill:var(--um-dome);transition:fill .4s ease}' +
      '[data-usan-mark]::after{content:"";position:absolute;inset:5.9%;border-radius:19.5%;box-shadow:inset 0 0 0 1px var(--um-line);opacity:var(--um-on);transition:opacity .4s ease;pointer-events:none}' +
      '@media (prefers-reduced-motion:reduce){[data-usan-mark],[data-usan-mark]>svg>path:first-of-type,[data-usan-mark]::after{transition:none}}';
    D.head.appendChild(st);
  }
  function wear(it, quick) {
    if (!theme || !it.frame) return; var s = it.host.style;
    it.a = quick || !live() ? theme.tone : tone(it); it.b = theme.tone; it.l0 = now();
    s.setProperty('--um-bg', theme.bg); s.setProperty('--um-dome', theme.dome); s.setProperty('--um-line', theme.line); s.setProperty('--um-on', theme.on);
    it.host.setAttribute('data-usan-mark', theme.key);
  }
  /* 헤더·푸터 배경(band)과 두 배너에 내리는 비(카테고리 색을 흰색에 섞은 파스텔 두 톤). 마크와 같은 순간에 바뀐다 */
  function banner(k) {
    var s = D.documentElement.style, c = k === 'all' ? null : map.categories[k], r = c ? [mixHex(c.color, '#FFFFFF', .68), mixHex(c.color, '#FFFFFF', .9)] : [];
    [['--usn-band', c && c.band], ['--usn-rain', r[0]], ['--usn-rain-2', r[1]]].forEach(function (p) { if (p[1]) s.setProperty(p[0], p[1]); else s.removeProperty(p[0]); });
    if (c) D.documentElement.setAttribute('data-usn-cat', k); else D.documentElement.removeAttribute('data-usn-cat');
    try { D.dispatchEvent(new CustomEvent('usannote:theme', { detail: { key: k } })); } catch (e) {}
  }
  function dress() {
    var k = findKey(want), again = !!theme; if (theme && theme.key === k) return;
    var base = map.fallback, c = k === 'all' ? base : map.categories[k].color;
    theme = { key: k, bg: c, dome: mixHex(c, base, .6), line: base, on: k === 'all' ? 0 : 1 };
    /* 비: '전체'는 원래 하늘색, 카테고리는 theme-map.json 의 color 를 밝힌 파스텔(그 색 바탕 위에서도 또렷하게) */
    theme.tone = { rain: k === 'all' ? C.RAIN : rgb(mixHex(c, '#FFFFFF', .16)), k: theme.on };
    skin(); list.forEach(function (it) { wear(it); if (again) flap(it); }); banner(k); sync();
  }
  function setTheme(k) {
    want = k; if (map) return dress(); if (asked) return; asked = true;
    W.fetch(MAP_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (m) { map = m; dress(); }).catch(function () { asked = false; });   /* 못 읽으면 딥 네이비 그대로, 다음 호출 때 다시 읽는다 */
  }

  /* 로딩 화면용: 3D 준비로 본문이 바빠도 끊기지 않게 워커가 그린다(안 되는 브라우저는 자동으로 일반 방식) */
  function startWorker(cv) {
    if (!cv.transferControlToOffscreen || !W.Worker || !W.Blob) return null;
    var src = 'var C=(' + core + ')(),g,c,px=0,o,run=false,q=0;function d(t){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,px,px);C.draw(g,px,t,o.view,o.frame)}' +
      'function k(){q=0;if(!run)return;if(px)d(performance.now()/1000);q=requestAnimationFrame(k)}' +
      'onmessage=function(e){var m=e.data;if(m.cv){c=m.cv;o=m;g=c.getContext("2d")}if(m.px){px=c.width=c.height=m.px}if("run" in m){run=m.run;if(m.still!==-1&&px)d(m.still===-2?C.STILL:m.still);if(run&&!q)q=requestAnimationFrame(k)}}';
    try {
      var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(url), off = cv.transferControlToOffscreen();
      return { w: w, off: off, url: url };
    } catch (e) { return null; }
  }

  function mount(host, o) {
    if (!host || host.__usanLive) return host && host.__usanLive; o = o || {};
    var it = { host: host, view: o.view || [0, 0, 64], frame: o.frame !== false ? true : 0, seen: true, met: false, intro: null, fold: null, from: null, px: 0, l0: 0 }, cv = it.cv = D.createElement('canvas'), v = it.view;
    it.a = it.b = { rain: C.RAIN, k: 0 };
    cv.setAttribute('aria-hidden', 'true'); cv.className = 'usan-live-cv';
    cv.style.cssText = 'position:absolute;display:block;pointer-events:none;max-width:none;left:' + v[0] / .64 + '%;top:' + v[1] / .64 + '%;width:' + v[2] / .64 + '%;height:' + v[2] / .64 + '%';
    if (W.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(cv);
    var wk = o.worker ? startWorker(cv) : null;
    if (wk) { it.worker = wk.w; wk.w.postMessage({ cv: wk.off, view: v, frame: it.frame }, [wk.off]); } else it.g = cv.getContext('2d');
    it.destroy = function () {
      var i = list.indexOf(it); if (i < 0) return; list.splice(i, 1); pose(it, null); if (io) io.unobserve(host); if (first) first.unobserve(host); if (it.ro) it.ro.disconnect();
      if (it.worker) { it.worker.terminate(); URL.revokeObjectURL(wk.url); } if (cv.parentNode) cv.parentNode.removeChild(cv); host.removeAttribute('data-usan-live'); host.removeAttribute('data-usan-mark'); host.__usanLive = null;
    };
    host.__usanLive = it; list.push(it); size(it); wear(it, true);
    /* 처음 화면에 들어올 때까지 접어 둔다. 우산이 표준 도형일 때만 */
    if (it.frame && !it.worker && o.intro !== false && !reduced && W.Path2D && (it.parts = anatomy(host))) { it.intro = 'wait'; if (first) first.observe(host); else it.met = true; }
    paint(it, now()); host.removeAttribute('data-usan-fold');
    if (W.ResizeObserver) { it.ro = new ResizeObserver(function () { size(it); if (reduced || frozen !== null) sync(); }); it.ro.observe(cv); }
    if (io) io.observe(host);
    sync(); return it;
  }
  function scan() { Array.prototype.forEach.call(D.querySelectorAll('[data-usan-logo-live]'), function (el) { var o = {}; try { o = JSON.parse(el.getAttribute('data-usan-logo-live') || '{}'); } catch (e) {} mount(el, o); }); }

  if (W.IntersectionObserver) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.target.__usanLive) e.target.__usanLive.seen = e.isIntersecting; }); sync(); }, { rootMargin: '40px' });
  /* '팡!'은 마크가 60% 넘게 보일 때 한 번만 */
  if (W.IntersectionObserver) first = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; first.unobserve(e.target); if (e.target.__usanLive) e.target.__usanLive.met = true; }); }, { threshold: .6 });
  D.addEventListener('visibilitychange', sync); W.addEventListener('pageshow', sync);
  if (mq) { var onMq = function () { reduced = mq.matches; sync(); }; if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }

  W.UsanLogoLive = {
    version: '2.0', STILL: C.STILL, mount: mount, setTheme: setTheme, scan: scan, badge: badge,
    draw: function (g, px, t, view, frame, u) { C.draw(g, px, t, view || [0, 0, 64], frame !== false, null, u >= 0 ? C.intro(u) : null); },
    build: C.build, shape: C.shape, intro: C.intro, refold: C.refold,
    /* 검사용: freeze(비의 시각, '팡!'이 시작된 뒤의 초) · replay() = 다시 펴기 */
    freeze: function (t, u) { frozen = t; frozenU = u >= 0 ? u : null; sync(); }, resume: function () { frozen = frozenU = null; sync(); },
    replay: function () { if (!reduced) list.forEach(function (it) { if (it.parts) { it.fold = null; it.intro = 'wait'; } }); sync(); },
    state: function () { return { reduced: reduced, hidden: D.hidden, running: !!raf, theme: theme && theme.key, icons: list.map(function (i) { return { state: i.state, px: i.px, worker: !!i.worker, intro: i.intro, fold: i.fold }; }) }; }
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', scan);
  if (W.USAN_LOGO_THEME) setTheme(W.USAN_LOGO_THEME);
  scan();   /* async 로 불려도 이미 있는 아이콘에는 바로 붙는다 */
})(window);
