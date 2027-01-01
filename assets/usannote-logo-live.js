/* 우산노트 라이브 우산 v3.1 (2027-01-01) — 사이트의 모든 우산은 이 파일 하나를 쓴다 (CLAUDE.md 8장 H04)
   모양: 흰색 한 줄 우산 + 금색 시곗바늘 + 하늘에서 떨어지는 파란·흰 0·1. 지붕에 맞은 숫자는 살짝 튄 뒤 금빛으로 또르르 굴러 물결 끝단에서 아래로 뚝 떨어진다
   우산 옆에서는 바닥에 똑 떨어져 납작한 물결을 남기고, 우산 밑에는 비가 오지 않는다. 고리 · 점 무리 · 번지는 빛은 그리지 않는다

   움직임 규칙 (바꾸지 않는다)
     '팡!' 은 처음 보일 때 딱 한 번. 접힌 우산이 비를 맞다가(0.95초) 펴지고, 분침이 세 칸 움직여 12시에 멎는다
     그 뒤로 우산과 바늘은 고정이고 0·1 만 계속 흐른다. 접는 동작은 이 파일에 없다. 탭을 바꿔도 색만 바뀐다
     prefers-reduced-motion: reduce 이면 처음부터 펴진 정지 화면 한 장

   두 가지 쓰임
     ① 투명(서명 · 페이지 안의 우산): <span data-usan-logo-live='{"bare":true}'></span>   ← 비워 두면 SVG 를 스스로 넣는다
        테두리와 배경 상자가 없고 채우지 않는다. 크기는 글자 크기(폭 2.667em)를 따르거나 폭을 직접 준다. 비율은 64:56
        선 색은 흰색이고, 흰 바탕의 창에서만 --usan-line 으로 짙은 남색을 준다(흰 바탕에 흰 선은 보이지 않는다)
        작게 보이므로 숫자를 1.8배로 크게, 초당 30장으로 그린다. "once":"이름" 을 주면 같은 탭에서 다시 읽어도 '팡!' 을 되풀이하지 않는다
     ② 상자(홈 헤더 · 푸터 로고만): <span class="hs-stage" data-usan-logo-live>…정적 SVG 우산(64×64)…</span>
        카테고리 색 60% 연동은 여기에만 있다. UsanLogoLive.setTheme('war') → 배지 · 헤더와 푸터 배경 · 배너의 비 · 고른 탭의 글자와 밑줄이 0.4초 동안 그 카테고리 색으로 바뀐다
          값은 assets/theme-map.json 의 카테고리 이름 · topic · 작품 파일 이름. 'all' 이나 모르는 값은 fallback(딥 네이비). 색 값은 그 JSON 에만 있다
          배경과 배너의 비는 <html> 의 --usn-band · --usn-rain · --usn-rain-2 · --usn-cat 으로 넘기고 'usannote:theme' 이벤트로 알린다. 먼저 정하려면 window.USAN_LOGO_THEME = 'war'
     직접 붙이기: UsanLogoLive.mount(el, { bare:true })   끄기: .destroy()

   서명은 assets/shell/usn-shell.js 가 붙인다. 로딩 화면(assets/usannote-loader.js)은 가장 먼저 떠야 해서 이 파일을 기다리지 않고 같은 수치를 따로 가진다.
   여기의 G · HOP · TICK 이나 DOME 을 바꾸면 로더의 SLIDE · TICK 도 함께 바꾼다(usan_qa.py 의 H04 가 비교한다)

   · 우산은 SVG 가, 금테는 CSS 가 그린다(이 파일이 없어도 우산은 보인다). 여기서는 0·1 과 꼬리, 물결만 캔버스에 그린다
   · 펴질 때는 크기가 아니라 path 의 점을 옮기므로 선 굵기(3.2)와 꼭지(돌출 0px)가 모든 프레임에서 같다
   · 모든 우산이 requestAnimationFrame 하나를 같이 쓰고, 화면 밖 · 탭 비활성이면 멈췄다가 멈춘 자리에서 이어진다
   · 펴진 우산의 안쪽과 그 아래는 오려 내므로 비가 한 픽셀도 들어가지 않는다 */
(function (W) {
  'use strict';
  if (W.UsanLogoLive) return;

  /* ───── 비와 우산 ───── 화면과 상관없는 계산. 좌표는 모두 64×64 우산 좌표, 시간은 초 */
  function core(Z, bare) {      /* Z: 숫자의 크기(1 = 홈 로고), bare: 투명 우산. 하늘과 바닥이 낮은 64×56 자리를 쓴다 */
    var PI = Math.PI, FONT = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', RAIN = [143, 215, 255], WHITE = [255, 255, 255], GOLD = [244, 201, 93], GOLD2 = [255, 234, 168];
    var CX = 32, CY = 38, OUT = 19.6, TOP = 15.6;          /* 지붕은 반지름 18 의 반원 + 선 두께 절반 1.6, 꼭지 끝 = 17.2 - 1.6 */
    var RG = 2.35 * Z, Y0 = bare ? 2 : 0, YH = bare ? 56 : 64, MID = .36;                              /* 숫자의 반지름 · 글자 크기에 곱하면 가운데에서 밑줄까지 */
    var G = 88;                                            /* 비탈을 구르는 중력(끝단까지 1초 안팎) */
    var TAIL = .42;                                        /* 꼬리 = 지나온 0.42초의 길. 빠를수록 길고, 지붕에서는 곡면을 따라 휜다 */
    var STILL = 9.7;                            /* 정지 화면의 시각 */
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function blend(a, b, k) { return k ? [0, 1, 2].map(function (z) { return Math.round(a[z] + (b[z] - a[z]) * k); }) : a; }
    function ink(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
    /* 바닥: 금테 안쪽 선. 둥근 모서리에서는 그만큼 높다 */
    function floor(x) { if (bare) return 56.6; var d = Math.max(0, 17.2 - Math.min(x, 64 - x)); return Math.min(57.4, 45.9 + Math.sqrt(Math.max(0, 158.7 - d * d))); }
    /* 숫자의 가운데가 지붕에 닿는 높이 */
    function roof(x) { var d = Math.abs(x - CX); return d < 1.2 * Z ? TOP - RG : d < OUT + RG ? CY - Math.sqrt((OUT + RG) * (OUT + RG) - d * d) : 1e9; }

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

    /* ───── 우산의 움직임 ───── { k: 펴진 정도, dy: 위아래, hand: 시곗바늘 크기, min: 분침의 각도(도, 0 = 12시), rot: 기울기(도), tau: 펴지기 시작한 뒤의 초(접혀 있으면 음수) }. 다 끝나면 null */
    var WET = .95, RISE = .35, POP = .5, HOP = .17, DONE = 1.45;      /* 접힌 채 비를 맞는 시간 · 올라오는 시간 · 펴지는 시간 · 지붕에 앉는 시간 · 펴지기 시작해 끝날 때까지 */
    function back(z) { z = clamp(z, 0, 1) - 1; return 1 + 2.70158 * z * z * z + 1.70158 * z * z; }
    /* 분침: 9시 → 10시 → 11시 → 12시. 한 칸마다 살짝 지나쳤다가 멎는다 */
    var TICK = [.56, .84, 1.12];
    function minute(tau) { for (var a = -90, i = 0; i < 3; i++) if (tau > TICK[i]) a += 30 * back((tau - TICK[i]) / .16); return a; }
    function opening(tau) {
      if (tau >= DONE) return null; var k = back(tau / POP), s = clamp((tau - .22) / .85, 0, 1);
      return { k: k, dy: -3 * (1 - k), hand: back((tau - .14) / .36), min: minute(tau), rot: 6 * Math.sin(2 * PI * (tau - .22) / .34) * Math.pow(1 - s, 1.6) * (s > 0 ? 1 : 0), tau: tau };      /* 펴자마자 좌우로 털기 */
    }
    function first(u) { if (u >= WET + RISE) return opening(u - WET - RISE); var r = 1 - clamp((u - WET) / RISE, 0, 1); return { k: 0, dy: 4 - 7 * (1 - r * r * r), hand: 0, min: -90, rot: 0, tau: -1 }; }

    /* ───── 비 ───── 숫자마다 태어나는 때 · 자리 · 크기 · 빠르기가 다르다. 줄도 주기도 없다
         fall  꼬리를 끌며 떨어진다 → 지붕에 닿으면 slide, 바닥에 닿으면 land
         slide 지붕 바깥선 위에 붙어 구른다. th = 꼭대기에서 잰 각도(0 ~ 90도), om = 각속도. 가속 = 중력 × sin(th). 끝단(90도)에서 drip
         drip  끝단에서 아래로 뚝. 바깥으로는 아주 조금만 밀린다 → 바닥의 물결
         sweep 우산이 펴질 때 그 밑에 있던 숫자가 옆으로 밀려 금테 밖으로 나간다
         toss  지붕 둘레에서 털려 나간 숫자. 바깥으로 날아가고, 덜 날아간 것은 우산 옆 바닥에 떨어진다
         land  바닥에 '똑': 작게 한 번 튀고 납작한 물결을 남기며 사라진다 */
    function World(seed, open) {
      var t = 0, next = .02, drops = [], rips = [], busy = !open, pose = busy ? first(0) : null, shaken = !busy, lastX = 0, made = 0;
      function rnd() { seed = (seed + 0x6D2B79F5) | 0; var a = Math.imul(seed ^ seed >>> 15, 1 | seed); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a; return ((a ^ a >>> 14) >>> 0) / 4294967296; }
      function R(a, b) { return a + (b - a) * rnd(); }
      /* 지붕으로 가는(또는 구르는) 숫자가 T초 뒤에 있을 각도. 왼쪽은 음수, 이미 끝단을 떠났으면 null */
      function later(o, T) {
        var side, th, om, r = OUT + 2.3 * Z, wait = 0, u;
        if (o.m === 'slide') { side = o.side; th = o.th; om = o.om; } else if (o.m === 'fall' && Math.abs(o.x - CX) < 22) { side = o.x < CX ? -1 : 1; th = Math.max(.18, Math.asin(Math.min(1, Math.abs(o.x - CX) / r))); om = .4; wait = (roof(o.x) - o.y) / o.vy; } else return null;
        for (u = wait + .08; u < T; u += .04) { om += (G / r * Math.sin(th) - .9 * om) * .04; th += om * .04; if (th > PI / 2) return null; }
        return side * th;
      }
      function room(x, v, y) {      /* 도착할 자리와 그 조금 뒤까지 비어 있는가 */
        var T = (roof(x) - y) / v, me = { m: 'fall', x: x, y: y, vy: v };
        return drops.every(function (o) { return [T, T + .25, T + .5].every(function (u) { var a = later(o, u), b = later(me, u); return a === null || b === null || Math.abs(a - b) * 22 > 9 * Z; }); });
      }
      function spawn() {
        var x, i, z = rnd(), v = 27 + 13 * z, early = !shaken && t < WET + RISE, side = rnd() < (early ? .22 : .3);
        if (early) v = 42 + 14 * z;                                                                        /* 처음 비는 펴지기 전에 우산 옆과 밑까지 내려온다 */
        for (i = 0; i < 10; i++) {
          x = side ? CX + (rnd() < .5 ? -1 : 1) * (bare ? R(24.6, 28) : R(24.9, 25.5)) : CX + R(-19, 19);
          if (!shaken && Math.abs(x - CX) < 6) x += (x < CX ? -7 : 7) * (bare ? 1.4 : 1);                                      /* 접힌 우산 뒤에 숨지 않게 */
          if (Math.abs(x - lastX) > (side ? 0 : 5) && !drops.some(function (d) { return Math.abs(d.x - x) < 5 * Z && d.y < (bare ? 21 : 17); }) && (side || early || room(x, v, -3))) break;
        }
        if (i === 10) return;                                                                               /* 빈자리가 없으면 이번에는 거른다 */
        drops.forEach(function (d) { if (d.m === 'fall' && Math.abs(d.x - x) < 5 * Z) v = Math.min(v, d.vy); });      /* 같은 길의 앞 숫자를 앞지르지 않는다 */
        lastX = x; drops.push({ id: ++made, x: x, y: early ? 1 : -3, vx: 0, vy: v, fs: (5.3 + 1.5 * z) * Z, al: .66 + .34 * z, wt: (made & 1), ch: rnd() < .5 ? '0' : '1', m: 'fall', gold: 0, rot: 0, w: 0, a: 1, n: 0, age: 0, h: [] });
      }
      function arc(d) { return OUT * Math.max(1, pose ? pose.k : 1) + d.fs * MID + .15; }                  /* 숫자 가운데가 지나는 원의 반지름: 지붕 선에 딱 붙는다 */
      function sit(d) {      /* 닿은 자리의 왼쪽 · 오른쪽 비탈을 고르고 곡면에 앉힌다. 꼭지 위에 떨어진 것은 꼭지 옆으로 내려앉는다 */
        var r = arc(d); d.side = d.x < CX - .3 ? -1 : d.x > CX + .3 ? 1 : rnd() < .5 ? -1 : 1;
        d.th = Math.max(Math.asin(clamp(Math.abs(d.x - CX) / r, 0, 1)), (3.7 * Z + d.fs * .1) / r); d.x0 = d.x; d.y0 = d.y; d.om = R(.3, .5); d.m = 'slide'; d.age = 0; d.w = 0; d.rot = 0;
      }
      /* 비탈을 구르기. 앞 숫자를 앞지르지 않고, 겹치면 앞은 밀고 뒤는 기다린다 */
      function slide(d, h) {
        var r = arc(d), z = Math.min(1, d.age / HOP), lead = 9 * Z, push = 0;
        drops.forEach(function (o) { if (o === d || o.m !== 'slide' || o.side !== d.side) return; var gap = (o.th - d.th) * r; if (gap > 0 || (gap === 0 && drops.indexOf(o) < drops.indexOf(d))) lead = Math.min(lead, gap); else push = Math.max(push, 5.4 * Z + gap); });
        d.om += (G / r * Math.sin(d.th) - .9 * d.om) * h * z;
        if (lead < 5.4 * Z) d.om = Math.min(d.om, .12 + lead * .06 / Z);
        d.th += (d.om + Math.max(0, push) * .35) * h * (.25 + .75 * z);
        var e = 1.5 * Math.sin(PI * z), q = z * z * (3 - 2 * z), x = CX + d.side * Math.sin(d.th) * (r + e), y = CY - Math.cos(d.th) * (r + e);
        d.x = d.x0 + (x - d.x0) * q; d.y = d.y0 + (y - d.y0) * q - e * (1 - q);                              /* 아주 작게 한 번 튀며 자리를 잡는다 */
        d.flat = z < 1 ? .34 * Math.max(0, 1 - z * 2.6) + .14 * Math.max(0, 1 - Math.abs(z - 1) * 5) : 0;    /* 닿을 때 납작해졌다 돌아온다 */
        d.rot = d.side * (d.th * q + .16 * Math.sin(d.th * r * .75) * z);                                  /* 비탈에 맞춰 기울고, 구르며 살짝 흔들린다 */
        d.gold = Math.min(1, d.gold + h / .14);
        if (d.th >= PI / 2) { d.m = 'drip'; d.age = 0; d.x = CX + d.side * r; d.y = CY; d.vy = Math.min(16, d.om * r * .5); d.vx = d.side * R(.6, 1.6); d.w = -d.side * 2.2; d.flat = 0; }
      }
      function dry() { return !pose || pose.tau > .2; }                                                    /* 지붕이 비를 막고 있다 */
      function toss(d) {
        var s = d.side = d.x < CX - .5 ? -1 : d.x > CX + .5 ? 1 : rnd() < .5 ? -1 : 1; d.age = 0; d.gold = d.gold || 0; d.w = s * R(2, 5); d.a = 1; d.flat = 0;
        if (d.y > 29) { d.m = 'sweep'; d.x0 = d.x; d.x1 = CX + s * R(32, 38); d.y0 = d.y; d.up = R(1, 5); }
        else { d.m = 'toss'; d.vx = s * R(24, 44); d.vy = -R(9, 19); d.n = 1; }
      }
      function land(d) { var drip = d.m === 'drip'; d.m = 'land'; d.age = 0; d.y = floor(d.x) - d.fs * MID; d.vy = drip ? -5 : -R(11, 15); d.quick = drip ? .16 : 0; d.vx = (d.x < CX ? 1 : -1) * R(-1.5, 1.5); d.w *= .3; rips.push({ x: d.x, y: floor(d.x), t: 0, wt: d.wt, gold: d.gold, al: d.al }); }
      function fly(d, h) {                                                                                 /* 털려 나가는 숫자: 중력 62, 지붕과 꼭지에 부딪힌다 */
        var k = pose ? pose.k : 1, s = d.side, C = [[CX, CY, OUT * k + RG], [CX, TOP + 1.6, 1.6 + RG]], q, dx, dy, r;
        if (k > .35) for (q = 0; q < 2; q++) {
          dx = d.x - C[q][0]; dy = d.y - C[q][1]; r = Math.sqrt(dx * dx + dy * dy) || 1; if (r > C[q][2] + .02 || (q === 0 && dy > 0)) continue;
          var nx = dx / r, ny = dy / r, vn = d.vx * nx + d.vy * ny; d.x = C[q][0] + nx * C[q][2]; d.y = C[q][1] + ny * C[q][2]; if (vn >= 0) continue;
          var tx = -ny * s, ty = nx * s, vt = d.vx * tx + d.vy * ty, e = d.n ? .22 : R(.38, .52); if (!d.n) { d.w = s * R(1, 2.5); vt += R(7, 14); }
          d.n++; vt = vt * .985 + .35; d.vx = tx * vt - nx * vn * e; d.vy = ty * vt - ny * vn * e;
        }
        var lim = OUT + 1.7; if (k > .9 && d.y > CY - 1 && Math.abs(d.x - CX) < lim) { d.x = CX + s * lim; if (d.vx * s < 0) d.vx = 0; }
        d.vy = Math.min(d.vy + 62 * h, 46); d.x += d.vx * h; d.y += d.vy * h;
      }
      function step(h) {
        var i, d, z; t += h; if (busy) { pose = first(t); busy = !!pose; }
        if (t >= next) { spawn(); next = t + (shaken ? R(.05, .29) * Z : R(.05, .12) * (bare ? 1.5 : 1)); }                          /* 고르지 않은 간격 */
        if (!shaken && (!pose || pose.tau > .04)) { shaken = true; drops.forEach(function (d) { if (Math.abs(d.x - CX) < 22 && d.y > 7) toss(d); }); }      /* 활짝: 둘레의 비를 모두 털어 낸다 */
        for (i = drops.length - 1; i >= 0; i--) {
          d = drops[i]; d.age += h; if (d.m !== 'slide' && d.m !== 'drip') d.rot += d.w * h;
          if (d.m === 'fall') {
            d.y += d.vy * h;
            if (shaken && d.y >= roof(d.x)) {
              if (!dry()) toss(d);
              else { d.y = roof(d.x); sit(d); }
            } else if (d.y >= floor(d.x) - d.fs * MID) land(d);
          } else if (d.m === 'sweep') {
            z = Math.min(1, d.age / .3); d.x = d.x0 + (d.x1 - d.x0) * (1 - Math.pow(1 - z, 3)); d.y = d.y0 - d.up * Math.sin(z * PI / 2);
            if (z >= 1) { drops.splice(i, 1); continue; }
          } else if (d.m === 'slide') slide(d, h);
          else if (d.m === 'drip') { d.vy = Math.min(d.vy + 95 * h, 58); d.vx *= 1 - 1.5 * h; d.x += d.vx * h; d.y += d.vy * h; d.rot += d.w * h; if (d.y >= floor(d.x) - d.fs * MID) land(d); }
          else if (d.m === 'land') { d.vy += 62 * h; d.x += d.vx * h; d.y = Math.min(d.y + d.vy * h, floor(d.x) - d.fs * MID); d.a = clamp((.4 - d.quick - d.age) / .24, 0, 1); if (d.a <= 0) { drops.splice(i, 1); continue; } }
          else { fly(d, h); if (Math.abs(d.x - CX) > 32) { drops.splice(i, 1); continue; } if (d.y >= floor(d.x) - d.fs * MID) land(d); }
          var on = d.m === 'slide' && d.age > HOP; if (on || d.m !== 'slide') d.h.push(on ? [CX + d.side * Math.sin(d.th) * (arc(d) - d.fs * .2), CY - Math.cos(d.th) * (arc(d) - d.fs * .2), t, 1] : [d.x, d.y, t, 0]); while (d.h.length && d.h[0][2] < t - TAIL) d.h.shift();
        }
        for (i = rips.length - 1; i >= 0; i--) if ((rips[i].t += h) > .55) rips.splice(i, 1);
      }
      this.run = function (dt) { for (dt = Math.min(dt, 60); dt > 1e-6; dt -= 1 / 60) step(Math.min(dt, 1 / 60)); return this; };
      this.pose = function () { return pose; };
      this.busy = function () { return busy; };
      this.list = function () { return drops.map(function (d) { return { m: d.m, x: d.x, y: d.y, ch: d.ch, fs: d.fs, th: d.th, id: d.id }; }); };
      this.draw = function (g, px, tone) { paint(g, px, tone, pose, drops, rips, t); };
    }

    /* tone: { rain: 비 색, k: 0 = 기본 금빛 ~ 1 = 카테고리 색 위의 밝은 금빛 } */
    function paint(g, px, tone, o, drops, rips, t) {
      var rain = tone ? tone.rain : RAIN, white = tone && tone.white || WHITE, gold = tone && tone.gold || blend(GOLD, GOLD2, tone ? tone.k : 0), k = px / 64, i, j, d, c, a, p, q, z;
      g.setTransform(k, 0, 0, k, 0, -Y0 * k); g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineCap = 'butt'; g.lineJoin = 'round';
      g.beginPath(); if (bare) g.rect(0, Y0, 64, YH); else { g.moveTo(17.2, 4.6); g.arcTo(59.4, 4.6, 59.4, 59.4, 12.6); g.arcTo(59.4, 59.4, 4.6, 59.4, 12.6); g.arcTo(4.6, 59.4, 4.6, 4.6, 12.6); g.arcTo(4.6, 4.6, 59.4, 4.6, 12.6); g.closePath(); } g.clip();
      /* 펴진 우산의 안쪽과 그 아래는 오려 낸다. 움직이는 동안에는 끝에서 지금 우산 모양만 지운다 */
      if (!o) { g.beginPath(); g.rect(-1, -1, 66, 66); g.moveTo(CX - OUT, 65); g.lineTo(CX - OUT, CY); g.arc(CX, CY, OUT, PI, 0); g.lineTo(CX + OUT, 65); g.closePath(); g.clip('evenodd'); }
      /* 바닥의 물결: 납작한 타원 하나 */
      for (i = 0; i < rips.length; i++) { d = rips[i]; z = d.t / .55; g.strokeStyle = ink(blend(d.wt ? white : rain, gold, d.gold), .7 * d.al * Math.pow(1 - z, 1.3)); g.lineWidth = .8 - .4 * z; g.beginPath(); g.ellipse(d.x, d.y - .5, .8 + 3.6 * Math.sqrt(z), .3 + .8 * Math.sqrt(z), 0, 0, 2 * PI); g.stroke(); }
      for (i = 0; i < drops.length; i++) {
        d = drops[i]; c = blend(d.wt ? white : rain, gold, d.gold); a = d.al * d.a * (d.gold ? 1 - .12 * d.gold : 1);
        /* 꼬리: 머리 쪽은 굵고 밝고, 끝으로 갈수록 가늘고 옅다 */
        for (j = d.h.length - 1; j > 0; j -= 2) {
          p = d.h[j]; q = d.h[Math.max(0, j - 2)]; z = (t - p[2]) / (d.m === 'sweep' ? .13 : TAIL); if (z >= 1) break; if (p[3] !== q[3]) continue; g.strokeStyle = ink(c, .62 * a * Math.pow(1 - z, 1.5)); g.lineWidth = d.fs / (bare ? 1.4 : 1) * ((p[3] ? .17 : .36 - .12 * d.gold) * (1 - z) + .04);
          g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
        }
        g.font = (d.gold > .5 ? '600 ' : '800 ') + (d.fs - .5 * d.gold).toFixed(2) + 'px ' + FONT; g.fillStyle = ink(c, a);
        if (d.rot || d.flat) { g.save(); g.translate(d.x, d.y); g.rotate(d.rot); if (d.flat) g.scale(1 + d.flat * .8, 1 - d.flat); g.fillText(d.ch, 0, d.fs * MID); g.restore(); } else g.fillText(d.ch, d.x, d.y + d.fs * MID);
      }
      if (o) {      /* 지금 우산이 차지한 자리를 지운다. 우산은 SVG 가 그린다 */
        var s = shape(o.k, o.dy), dome = new Path2D(s[0]); g.translate(CX, 44); g.rotate(o.rot * PI / 180); g.translate(-CX, -44);
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 3.2; g.lineCap = 'round'; g.fill(dome); g.stroke(dome); g.stroke(new Path2D(s[1]));
      }
      g.restore();
    }
    return { STILL: STILL, RAIN: RAIN, PAPER: { rain: [58, 134, 196], white: [30, 52, 88], gold: [201, 146, 32], k: 0 }, World: World, shape: shape, first: first, H: YH };
  }

  var C = core(1, false), B = core(1.8, true);      /* C: 홈 로고, B: 투명 우산 */
  var D = W.document, list = [], raf = 0, frozen = null, mq = null, reduced = false, io = null, first = null;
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
    /* 흰 창처럼 선을 짙게 그은 자리에서는 흰 숫자가 보이지 않으므로 짙은 남색과 파랑으로 내린다 */
    if (it.o.bare) { var p = it.host.querySelector('svg path'), m = p && /(\d+), (\d+), (\d+)/.exec(W.getComputedStyle(p).stroke); it.paper = !!m && +m[1] + +m[2] + +m[3] < 330; }
    if (it.px !== px) { it.px = px; it.cv.width = px; it.cv.height = Math.round(px * it.C.H / 64); }
  }
  /* ───── 언제 펴는가 ───── it.world: 이 마크의 비와 우산. it.wait: 접힌 채 처음 보이기를 기다림(비도 아직 없다) */
  /* 첫 화면이 덮고 있거나 번역을 넣느라 본문을 숨긴 동안에는 시작하지 않는다 */
  function covered() { var s = D.getElementById('usanSplash'), l = D.getElementById('usLoader'); return D.documentElement.classList.contains('i18n-wait') || D.documentElement.classList.contains('us-boot') || !!s && !s.classList.contains('usn-out') || !!l && !l.classList.contains('usl-out'); }
  function still(it, t, open) { for (var w = new it.C.World(7, open); t > 60; t -= 60) w.run(60); return w.run(t); }      /* 같은 시각이면 언제나 같은 그림 */
  function advance(it, t) {
    if (it.wait) { if (!it.met || !live() || covered()) return; it.wait = false; it.last = t; keep(it); }
    if (live()) it.world.run(Math.min(.1, Math.max(0, t - it.last))); it.last = t;
  }
  /* 같은 탭에서 이미 펴 본 우산(once)은 다시 접힌 채로 시작하지 않는다. 지도는 학습 모드로 바꿀 때 쪽을 새로 읽는다 */
  function opened(k) { try { return !!k && sessionStorage.getItem('usan_umb_' + k) === '1'; } catch (e) { return false; } }
  function keep(it) { if (it.once) try { sessionStorage.setItem('usan_umb_' + it.once, '1'); } catch (e) {} }
  /* SVG 우산의 점을 옮긴다. o 가 null 이면 원래 도형으로 되돌린다 */
  function pose(it, o) {
    var p = it.parts, d, r; if (!p || (!o && !it.posed)) return; it.posed = !!o;
    d = o ? it.C.shape(o.k, o.dy) : p.d; p.dome.setAttribute('d', d[0]); p.stem.setAttribute('d', d[1]);
    r = o && o.rot ? 'rotate(' + o.rot.toFixed(2) + ' 32 44)' : ''; [p.dome, p.stem].forEach(function (e) { if (r) e.setAttribute('transform', r); else e.removeAttribute('transform'); });
    p.hands.forEach(function (h) {
      if (!o) { h.removeAttribute('transform'); h.style.opacity = ''; return; }
      h.setAttribute('transform', r + 'translate(32 ' + (29.5 + o.dy).toFixed(3) + ') scale(' + Math.max(0, o.hand).toFixed(3) + ') ' + (h === p.minute ? 'rotate(' + o.min.toFixed(2) + ') ' : '') + 'translate(-32 -29.5)'); h.style.opacity = Math.min(1, Math.max(0, o.hand * 1.6)).toFixed(2);
    });
  }
  function anatomy(host) {
    var p = host.querySelectorAll('svg > path'), c = host.querySelector('svg > circle'); if (p.length === 2 && !c) return { dome: p[0], stem: p[1], hands: [], minute: null, d: [p[0].getAttribute('d'), p[1].getAttribute('d')] };      /* 시계 없는 우산: usannote.com 서명(assets/shell/usn-shell.js 의 MARK) */
    if (p.length !== 4 || !c) return null;
    return { dome: p[0], stem: p[1], hands: [c, p[2], p[3]], minute: p[2], d: [p[0].getAttribute('d'), p[1].getAttribute('d')] };
  }
  function paint(it, t) {
    var w = it.world; if (reduced) { it.wait = false; if (w.pose()) w = it.world = new it.C.World(1, true); w = still(it, it.C.STILL, true); } else if (frozen !== null) w = still(it, frozen, !it.parts); else if (it.o.bare && !it.wait && t - it.last < .03 && live()) return; else advance(it, t);
    pose(it, w.pose()); if (!it.px) return;
    it.g.setTransform(1, 0, 0, 1, 0, 0); it.g.clearRect(0, 0, it.px, it.px + 2); w.draw(it.g, it.px, tone(it));
  }
  function tick() {
    raf = 0; var t = now(), any = false;
    for (var i = list.length - 1; i >= 0; i--) {
      var it = list[i]; if (!it.host.isConnected) { it.destroy(); continue; }
      if (it.seen) { paint(it, t); any = true; }
    }
    if (any && live()) raf = W.requestAnimationFrame(tick);
  }
  function sync() {
    var on = live();
    if (raf && !on) { W.cancelAnimationFrame(raf); raf = 0; }
    list.forEach(function (it) {
      var run = on && it.seen;
      mark(it, reduced || frozen !== null ? 'still' : run ? 'on' : 'paused');
      if (reduced || frozen !== null) paint(it, now());
    });
    if (on && !raf && list.some(function (it) { return it.seen; })) raf = W.requestAnimationFrame(tick);
  }

  /* ───── 카테고리 색 ───── 값은 assets/theme-map.json 한 곳에서만 온다 */
  var MAP_URL = null, FADE = .4, map = null, asked = false, want = null, theme = null;   /* theme = { key, bg, dome, on } */
  try { MAP_URL = new URL('theme-map.json?v=8', D.currentScript.src).href; } catch (e) { MAP_URL = '/assets/theme-map.json?v=8'; }
  /* CSS 의 ease = cubic-bezier(.25,.1,.25,1). 배경(CSS)과 비(캔버스)가 같은 순간에 같은 만큼 바뀐다 */
  function ease(x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    for (var a = 0, b = 1, m = x, i = 0; i < 18; i++) { m = (a + b) / 2; if (3 * m * (1 - m) * .25 + m * m * m < x) a = m; else b = m; }   /* x(m) = .75·m(1-m)² + .75·m²(1-m) + m³ */
    return .3 * m * (1 - m) * (1 - m) + 3 * m * m * (1 - m) + m * m * m;
  }
  function tone(it) {
    if (it.paper) return C.PAPER;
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
  /* 바탕 = 카테고리 색, 우산 안쪽 = 그 색 60% + 딥 네이비 40%(탭마다 색이 보이면서도 흰 선·금빛 시곗바늘이 또렷하다), 금테와 그 안쪽의 가는 어두운 선은 index.html 의 .hs-stage::after 가 그린다(선 색만 --um-line 으로 넘긴다) */
  function skin() {
    if (D.getElementById('usanMarkCss')) return; var st = D.createElement('style'); st.id = 'usanMarkCss';
    st.textContent = '[data-usan-mark]{background-color:var(--um-bg)!important;transition:background-color .4s ease}' +
      '[data-usan-mark]>svg>path:first-of-type{fill:var(--um-dome);transition:fill .4s ease}' +
      '@media (prefers-reduced-motion:reduce){[data-usan-mark],[data-usan-mark]>svg>path:first-of-type{transition:none}}';
    D.head.appendChild(st);
  }
  function wear(it, quick) {
    if (!theme || it.o.bare) return; var s = it.host.style;
    it.a = quick || !live() ? theme.tone : tone(it); it.b = theme.tone; it.l0 = now();
    s.setProperty('--um-bg', theme.bg); s.setProperty('--um-dome', theme.dome); s.setProperty('--um-line', theme.line);
    it.host.setAttribute('data-usan-mark', theme.key);
  }
  /* 헤더·푸터 배경(band), 두 배너에 내리는 비(카테고리 색을 흰색에 섞은 파스텔 두 톤), 고른 탭의 글자와 밑줄(color 그대로). 마크와 같은 순간에 바뀐다 */
  function banner(k) {
    var s = D.documentElement.style, c = k === 'all' ? null : map.categories[k], r = c ? [mixHex(c.color, '#FFFFFF', .68), mixHex(c.color, '#FFFFFF', .9)] : [];
    [['--usn-cat', c && c.color], ['--usn-band', c && c.band], ['--usn-rain', r[0]], ['--usn-rain-2', r[1]]].forEach(function (p) { if (p[1]) s.setProperty(p[0], p[1]); else s.removeProperty(p[0]); });
    if (c) D.documentElement.setAttribute('data-usn-cat', k); else D.documentElement.removeAttribute('data-usn-cat');
    try { D.dispatchEvent(new CustomEvent('usannote:theme', { detail: { key: k } })); } catch (e) {}
  }
  function dress() {
    var k = findKey(want); if (theme && theme.key === k) return;
    var base = map.fallback, c = k === 'all' ? base : map.categories[k].color;
    theme = { key: k, bg: c, dome: mixHex(c, base, .6), line: k === 'all' ? 'transparent' : base, on: k === 'all' ? 0 : 1 };
    /* 비: '전체'는 원래 하늘색, 카테고리는 theme-map.json 의 color 를 밝힌 파스텔(그 색 바탕 위에서도 또렷하게) */
    theme.tone = { rain: k === 'all' ? C.RAIN : rgb(mixHex(c, '#FFFFFF', .16)), k: theme.on };
    skin(); list.forEach(function (it) { wear(it); }); banner(k); sync();
  }
  function setTheme(k) {
    want = k; if (map) return dress(); if (asked) return; asked = true;
    W.fetch(MAP_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (m) { map = m; dress(); }).catch(function () { asked = false; });   /* 못 읽으면 딥 네이비 그대로, 다음 호출 때 다시 읽는다 */
  }

  /* 투명 우산의 도형과 모양. 테두리 · 배경 · 채움은 어디에서도 줄 수 없다 */
  var LINE = '<svg viewBox="0 2 64 56" aria-hidden="true" focusable="false"><path d="M32 20c10 0 18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0c0-10 8-18 18-18zM32 20v-2.8"/><path d="M32 38v11a4.5 4.5 0 0 1-9 0"/><circle cx="32" cy="29.5" r="1.9"/><path class="uh" d="M32 29.5v-6"/><path class="uh" d="M32 29.5l4.8 2.6"/></svg>';
  function clear(host) {
    if (!D.getElementById('usanBareCss')) {
      var st = D.createElement('style'), q = '.usan-bare[data-usan-logo-live]'; st.id = 'usanBareCss';
      st.textContent = ':where(.usan-bare){position:relative;display:inline-block;flex:none;width:2.667em;height:auto;aspect-ratio:64/56;vertical-align:middle}' + q + '{box-sizing:border-box;padding:0;border:0!important;border-radius:0;background:transparent!important;box-shadow:none!important;overflow:visible;line-height:0}' +
        q + '>svg{position:absolute;inset:0;display:block;width:100%;height:100%;margin:0;overflow:visible;fill:none;stroke:var(--usan-line,#fff);stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;stroke-opacity:var(--usan-lo,1);filter:var(--usan-shade,none)}' +
        q + '>svg path{fill:none;stroke:var(--usan-line,#fff);stroke-width:var(--usan-w,3.2)}' + q + '>svg path:first-child{fill:var(--usan-fill,none);fill-opacity:.6}' + q + '>svg path.uh{stroke:var(--usan-hand,#F4C95D);stroke-width:2.7}' + q + '>svg circle{fill:var(--usan-hand,#F4C95D);stroke:none}' + q + '>svg :is(.uh,circle){display:var(--usan-hands,inline)}';
      D.head.insertBefore(st, D.head.firstChild);
    }
    host.classList.add('usan-bare'); if (!host.querySelector('svg')) host.insertAdjacentHTML('afterbegin', LINE);
  }

  function mount(host, o) {
    if (!host || host.__usanLive) return host && host.__usanLive; o = o || {};
    if (o.bare) { host.setAttribute('data-usan-logo-live', JSON.stringify(o)); clear(host); }
    var it = { host: host, o: o, C: o.bare ? B : C, once: o.once, seen: true, met: false, wait: false, last: now(), px: 0, l0: 0 }, cv = it.cv = D.createElement('canvas');
    it.a = it.b = { rain: C.RAIN, k: 0 };
    cv.setAttribute('aria-hidden', 'true'); cv.className = 'usan-live-cv';
    cv.style.cssText = 'position:absolute;display:block;pointer-events:none;max-width:none;left:0;top:0;width:100%;height:100%';
    if (W.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(cv);
    it.g = cv.getContext('2d');
    it.destroy = function () {
      var i = list.indexOf(it); if (i < 0) return; list.splice(i, 1); pose(it, null); if (io) io.unobserve(host); if (first) first.unobserve(host); if (it.ro) it.ro.disconnect();
      if (cv.parentNode) cv.parentNode.removeChild(cv); host.removeAttribute('data-usan-live'); host.removeAttribute('data-usan-mark'); host.__usanLive = null;
    };
    host.__usanLive = it; list.push(it); size(it); wear(it, true);
    /* 처음 화면에 들어올 때까지 접어 둔다. 우산이 표준 도형일 때만 */
    if (o.intro !== false && !opened(o.once) && !reduced && W.Path2D && (it.parts = anatomy(host))) { it.wait = true; if (first) first.observe(host); else it.met = true; }
    it.world = new it.C.World(Math.random() * 1e9 | 0, !it.wait); if (!it.wait) it.world.run(3);      /* 기다리지 않는 마크는 이미 비가 오던 모습으로 */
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
    version: '3.1', STILL: C.STILL, mount: mount, setTheme: setTheme, scan: scan, badge: badge, World: C.World, shape: C.shape,
    /* 검사용: freeze(초) = 펴기 시작한 지 그만큼 지난 그림(같은 값이면 늘 같다) · replay() = 처음부터 다시 */
    freeze: function (t) { frozen = t; sync(); }, resume: function () { frozen = null; sync(); },
    replay: function () { if (!reduced) list.forEach(function (it) { if (it.parts) { it.world = new it.C.World(Math.random() * 1e9 | 0); it.wait = true; } }); sync(); },
    state: function () { return { reduced: reduced, hidden: D.hidden, running: !!raf, theme: theme && theme.key, icons: list.map(function (i) { return { state: i.state, px: i.px, intro: i.wait ? 'wait' : i.world.busy() ? 'run' : null }; }) }; }
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', scan);
  if (W.USAN_LOGO_THEME) setTheme(W.USAN_LOGO_THEME);
  scan();   /* async 로 불려도 이미 있는 아이콘에는 바로 붙는다 */
})(window);
