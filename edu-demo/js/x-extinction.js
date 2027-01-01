/* 체험 1. 물속에 생물 100마리(= 100종)가 떠 있다. 몇 종이 사라질지 맞히면 그만큼 바닥 지층으로 가라앉는다.
   연구마다 갈리는 수(페름기 81~96)는 가라앉지도 떠 있지도 못하고 점선으로 남는다 */
(function (W) {
'use strict';
var TINT = ['#CDE8C4', '#F0DFA6', '#A8DAD2', '#F1BFA0', '#DCE9F2'];
/* 크기 1 안에서 그리는 여섯 생물. 선 하나로 이어 점선으로도 읽힌다 */
var SHAPES = [
  function (p) { /* 암모나이트 */ for (var a = 0; a <= 17.3; a += .2) { var r = .06 + .025 * a; p[a ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.lineTo(.62, -.28); p.quadraticCurveTo(.42, -.34, .2, -.47); },
  function (p) { /* 삼엽충 */ p.ellipse(0, 0, .33, .5, 0, 0, 7); p.moveTo(-.31, -.18); p.quadraticCurveTo(0, -.02, .31, -.18); [-.02, .12, .26].forEach(function (y) { p.moveTo(-.3, y); p.lineTo(.3, y); }); p.moveTo(-.1, -.08); p.lineTo(-.07, .48); p.moveTo(.1, -.08); p.lineTo(.07, .48); },
  function (p) { /* 물고기 */ p.moveTo(.52, .02); p.quadraticCurveTo(.18, -.36, -.26, -.03); p.lineTo(-.52, -.26); p.lineTo(-.44, .02); p.lineTo(-.52, .28); p.lineTo(-.26, .05); p.quadraticCurveTo(.18, .36, .52, .02); p.moveTo(.3, -.05); p.arc(.27, -.05, .035, 0, 7); },
  function (p) { /* 조개 */ p.moveTo(0, .4); p.quadraticCurveTo(-.56, .2, -.46, -.12); p.quadraticCurveTo(-.3, -.45, 0, -.45); p.quadraticCurveTo(.3, -.45, .46, -.12); p.quadraticCurveTo(.56, .2, 0, .4); [-.3, -.1, .1, .3].forEach(function (x) { p.moveTo(0, .38); p.lineTo(x, -.38 + Math.abs(x) * .3); }); },
  function (p) { /* 바다나리 */ p.moveTo(0, .55); p.quadraticCurveTo(.1, .25, 0, 0); [-.42, -.22, 0, .22, .42].forEach(function (x) { p.moveTo(0, .02); p.quadraticCurveTo(x * 1.2, -.12, x, -.5); }); },
  function (p) { /* 불가사리 */ for (var i = 0; i <= 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .2 : .5; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }
];
function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

W.EDU_X = W.EDU_X || {};
W.EDU_X.extinction = function (stage, api) {
  var cv = document.createElement('canvas'), g = cv.getContext('2d'), w = 0, h = 0, dpr = 1, list = [], step = 0, shown = false, sure = false, guess = 50, raf = 0, last = 0, paths = SHAPES.map(function (f) { var p = new Path2D(); f(p); return p; });
  stage.insertBefore(cv, stage.firstChild);
  var ctl = document.createElement('div'); ctl.className = 'ctl pad'; stage.appendChild(ctl);

  function make() {
    var R = rnd(77 + step * 131), order = [], i; list = [];
    for (i = 0; i < 100; i++) order.push(i);
    for (i = 99; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    for (i = 0; i < 100; i++) list.push({ n: order[i], k: Math.floor(R() * 6), jx: R() - .5, jy: R() - .5, ph: R() * 6.28, sp: .4 + R() * .5, sz: .84 + R() * .36, r: (R() - .5) * .5, fr: (R() - .5) * 3.2, fx: R(), fy: R(), delay: R() * 1.5, d: 0 });
    /* 먼 것부터 그린다 */
    list.forEach(function (o, i) { o.i = i; });
  }
  function fate(o) { /* 0 = 살아남음, 1 = 사라짐, .5 = 연구마다 갈림 */
    if (!shown || sure) return 0; var L = api.data.steps[step].lost; return o.n < L[0] ? 1 : o.n < L[1] ? .5 : 0;
  }
  function size() {
    dpr = Math.min(1.5, W.devicePixelRatio || 1); w = stage.clientWidth; h = stage.clientHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); draw(0);
  }
  function draw(dt) {
    if (!w || !h) return; var t = performance.now() / 1000, still = api.reduced;
    var box = ctl.hidden ? 0 : ctl.offsetHeight + 16, rem = parseFloat(getComputedStyle(document.documentElement).fontSize), floor = h - box - Math.max(h * .13, 34), topY = Math.min(h * .26, rem * 6.2), best = 0, cols = 10;
    /* 100 마리가 빈칸 없이 차는 줄 수 가운데 가장 크게 그려지는 것 */
    [10, 20, 25].forEach(function (c) { var z = Math.min((w - 24) / c, (floor - topY) / (100 / c)); if (z > best) { best = z; cols = c; } }); var rows = 100 / cols;
    var cw = (w - 24) / cols, ch = (floor - topY) / rows, unit = Math.min(cw, ch) * .78;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2C5A50'); s.addColorStop(.45, '#17382F'); s.addColorStop(1, '#0B1A14'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    /* 물 위에서 내려오는 빛 */
    g.save(); g.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 5; k++) { var x = w * (.08 + k * .22) + (still ? 0 : Math.sin(t * .15 + k) * w * .02), l = g.createLinearGradient(0, 0, 0, floor); l.addColorStop(0, 'rgba(170,220,200,.085)'); l.addColorStop(1, 'rgba(170,220,200,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * .07, 0); g.lineTo(x + w * .2, floor); g.lineTo(x + w * .02, floor); g.fill(); }
    g.restore();
    /* 지층 */
    var bands = ['#4A4B38', '#3E4234', '#33392E', '#282F27'], by = floor, bh = (h - floor) / 4;
    bands.forEach(function (c, i) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); g.lineTo(0, by + i * bh); for (var x = 0; x <= w + 20; x += 20) g.lineTo(x, by + i * bh + Math.sin(x * .011 + i * 1.9 + step) * 5 + Math.sin(x * .031 + i) * 2); g.lineTo(w, h); g.fill(); });
    g.lineCap = g.lineJoin = 'round';
    var bedH = Math.max(30, h - box - floor - 6);
    list.forEach(function (o) {
      var f = fate(o), to = f; o.wait = to > 0 && o.d === 0 && !still ? (o.wait == null ? o.delay : o.wait - dt) : null;
      if (o.wait == null || o.wait <= 0) { o.d += (to - o.d) * (still ? 1 : 1 - Math.exp(-dt * 1.5)); if (Math.abs(to - o.d) < .002) o.d = to; }
      var c = o.i % cols, r = Math.floor(o.i / cols), x = 12 + (c + .5 + o.jx * .34) * cw, y = topY + (r + .5 + o.jy * .34) * ch;
      if (!still) { x += Math.sin(t * o.sp + o.ph) * cw * .09 * (1 - o.d); y += Math.cos(t * o.sp * .8 + o.ph) * ch * .09 * (1 - o.d); }
      var e = f === .5 ? 0 : Math.min(1, o.d), bx = 14 + o.fx * (w - 28), byy = floor + 8 + o.fy * bedH, q = e * e * (3 - 2 * e);
      x += (bx - x) * q * .9; y += (byy - y) * q;
      var hint = !shown && !sure && o.n < guess;
      g.save(); g.translate(x, y); g.rotate(o.r * (1 - e) + o.fr * e); var z = unit * o.sz * (1 - .32 * e); g.scale(z, z);
      var lw = Math.max(1.5, unit * .055) / z; g.lineWidth = lw; g.globalAlpha = hint ? .36 : 1;
      if (f === .5 && o.d > .1) { g.setLineDash([lw * 2, lw * 2.2]); g.strokeStyle = TINT[step]; g.globalAlpha = .85; }
      else if (e > .02) { g.strokeStyle = mix(TINT[step], '#9A9A82', q); g.globalAlpha = 1 - .25 * q; }
      else { g.fillStyle = TINT[step]; g.globalAlpha *= .2; g.fill(paths[o.k]); g.globalAlpha = hint ? .36 : 1; g.strokeStyle = TINT[step]; }
      g.stroke(paths[o.k]); g.restore();
    });
  }
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function mix(a, b, k) { a = hex(a); b = hex(b); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
  function loop(t) { raf = requestAnimationFrame(loop); var dt = Math.min(.05, (t - last) / 1000 || 0); if (document.hidden) return; last = t; draw(dt); }

  function panel() {
    var L = api.data.steps[step].lost; ctl.hidden = sure;
    if (sure) return;
    if (!shown) {
      ctl.innerHTML = '<label class="q" for="guess">' + api.ui('guess') + '</label><output for="guess"></output><input type="range" id="guess" min="0" max="100" step="1" value="' + guess + '"><button type="button" class="btn main" data-act="reveal">' + api.ui('reveal') + '</button>';
      var inp = ctl.querySelector('input'), out = ctl.querySelector('output'), put = function () { guess = +inp.value; inp.style.setProperty('--v', guess + '%'); out.textContent = api.ui('guessN', { n: guess }); inp.setAttribute('aria-valuetext', out.textContent); if (api.reduced) draw(0); };
      inp.addEventListener('input', put); put(); ctl.querySelector('button').addEventListener('click', function () { shown = true; panel(); api.changed(); kick(); ctl.querySelector('button').focus({ preventScroll: true }); });
    } else {
      var two = L[0] !== L[1];
      ctl.innerHTML = '<p class="res" aria-live="polite">' + api.ui(two ? 'lost2' : 'lost1', { a: L[0], b: L[1] }) + '<small>' + api.ui('guessN', { n: guess }) + '. ' + api.ui(two ? 'between' : 'fallen') + '</small></p><button type="button" class="btn" data-act="again">' + api.ui('again') + '</button>';
      ctl.querySelector('button').addEventListener('click', function () { shown = false; panel(); api.changed(); kick(); ctl.querySelector('input').focus({ preventScroll: true }); });
    }
  }
  function kick() { if (api.reduced) draw(1); }
  make(); panel(); size(); if (!api.reduced) raf = requestAnimationFrame(loop);
  return {
    step: function (i) { step = i; shown = false; guess = 50; make(); panel(); kick(); },
    sure: function (v) { sure = v; panel(); kick(); }, lang: panel, resize: size,
    /* 결과를 보기 전에는 답이 되는 비율을 카드와 본문에서 가린다 */
    spoils: function (t) { return !shown && !sure && /%/.test(t); },
    when: function () { return api.ui('ago', { n: api.num(api.data.steps[step].at) }); },
    destroy: function () { cancelAnimationFrame(raf); cv.remove(); ctl.remove(); },
    debug: function () { return { shown: shown, down: list.filter(function (o) { return o.d > .9; }).length, mid: list.filter(function (o) { return fate(o) === .5; }).length }; }
  };
};
})(window);
