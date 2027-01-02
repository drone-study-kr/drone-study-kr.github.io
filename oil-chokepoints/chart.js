/* 유가 차트(SVG). 밖의 라이브러리를 쓰지 않는다
   · 세 자료(연평균 · 정유사 월평균 · 브렌트 월평균)는 재는 값이 달라 선을 잇지 않는다
   · 세로축은 늘 0 에서 시작하고 축은 하나다. 마지막 자료 뒤로는 아무 선도 긋지 않는다(예측 없음)
   · 커서는 달 하나다. 마우스 · 손가락 · 방향키(← → 한 달, PageUp PageDown 한 해, Home End)로 옮긴다
   OIL_CHART(상자, prices, { onmove(달) }) → { view(기간), span(기간), cuts([{from,to,label}]), cur(달), at(달), draw(), list } */
(function () {
  'use strict';
  function num(s) { var a = s.split('-'); return +a[0] * 12 + (+a[1] || 1) - 1; }   /* 'YYYY-MM' → 달의 차례 */
  function str(n) { return Math.floor(n / 12) + '-' + String(n % 12 + 1).padStart(2, '0'); }
  window.OIL_MONTH = { num: num, str: str };
  window.OIL_CHART = function (box, P, o) {
    var A = Object.keys(P.annual).sort(), rac0 = num(P.rac.start), br0 = num(P.brent.start), FIRST = num(A[0] + '-01'), LAST = br0 + P.brent.v.length - 1, S = { view: null, span: null, cuts: [], cur: LAST }, W = 0, H = 0, X0, X1, YM, m = { l: 34, r: 12, t: 12, b: 20 };
    function at(n) { if (n < FIRST || n > LAST) return null; if (n >= br0) return { v: P.brent.v[n - br0], k: 'brent' }; if (n >= rac0) return { v: P.rac.v[n - rac0], k: 'rac' }; return { v: P.annual[String(Math.floor(n / 12))], k: 'annual' }; }
    function x(n) { return m.l + (n - X0) / (X1 - X0) * (W - m.l - m.r); } function y(v) { return H - m.b - v / YM * (H - m.t - m.b); }
    function line(v, n0) { var d = '', on = false; v.forEach(function (q, i) { var n = n0 + i; if (n < X0 - 1 || n > X1 + 1) { on = false; return; } d += (on ? 'L' : 'M') + x(n).toFixed(1) + ' ' + y(q).toFixed(1); on = true; }); return d; }
    function draw() {
      W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; X0 = S.view ? num(S.view[0]) : FIRST; X1 = S.view ? num(S.view[1]) + .5 : LAST + 14;
      var top = 0; for (var n = Math.max(FIRST, X0); n <= Math.min(LAST, X1); n++) { var q = at(n); if (q) top = Math.max(top, q.v); } var st = [5, 10, 20, 25, 50].filter(function (s) { return top * 1.06 / s <= (H < 100 ? 2.01 : 3.01); })[0] || 50; YM = Math.ceil(top * 1.06 / st) * st;
      var s = '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(228,121,108,.10)"/><rect width="1.6" height="6" fill="rgba(228,121,108,.5)"/></pattern><clipPath id="inp"><rect x="' + m.l + '" y="0" width="' + (W - m.l - m.r) + '" height="' + H + '"/></clipPath></defs>';
      for (var v = 0; v <= YM; v += st) s += '<line class="' + (v ? 'gr' : 'ax') + '" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (m.l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (v === YM ? '$' : '') + v + '</text>';
      var ys = (X1 - X0) / 12, by = [1, 2, 5, 10, 20].filter(function (k) { return ys / k * 42 <= W - m.l - m.r; })[0] || 20; for (var a = Math.ceil(X0 / 12 / by) * by; a * 12 <= X1; a++) if (a % by === 0 && x(a * 12) < W - 14) s += '<text x="' + x(a * 12) + '" y="' + (H - 5) + '" text-anchor="' + (x(a * 12) - m.l < 16 ? 'start' : 'middle') + '">' + a + '</text><line class="ax" x1="' + x(a * 12) + '" x2="' + x(a * 12) + '" y1="' + y(0) + '" y2="' + (y(0) + 4) + '"/>';
      s += '<g clip-path="url(#inp)">'; function band(f, t, c) { var p = Math.max(m.l, x(num(f) - .5)), e = Math.min(W - m.r, x(num(t) + .5)); return e <= p ? null : ['<rect class="' + c + '" x="' + p + '" y="' + m.t + '" width="' + Math.max(3, e - p) + '" height="' + (H - m.t - m.b) + '"/>', (p + e) / 2]; }
      if (S.span) { var b = band(S.span[0], S.span[1], 'span'); if (b) s += b[0]; } var tags = ''; S.cuts.forEach(function (c) { var b = band(c.from, c.to, 'cutb'); if (!b) return; s += b[0]; var w = c.label.length * 11.5, z = Math.min(W - m.r - w / 2, Math.max(m.l + w / 2, b[1])); tags += '<text class="cutl" x="' + z + '" y="' + (m.t - 2) + '" text-anchor="middle">' + c.label + '</text>'; });
      s += '<path class="ln rac" d="' + line(P.rac.v, rac0) + '"/><path class="ln brent" d="' + line(P.brent.v, br0) + '"/>'; A.forEach(function (k) { var n = num(k + '-07'); if (n > X0 && n < X1) s += '<circle class="yr" cx="' + x(n) + '" cy="' + y(P.annual[k]) + '" r="4.5"/>'; }); s += '</g>' + tags;
      var c = at(S.cur); if (c && S.cur >= X0 && S.cur <= X1) { var cx = x(c.k === 'annual' ? num(Math.floor(S.cur / 12) + '-07') : S.cur); s += '<line class="cur" x1="' + cx + '" x2="' + cx + '" y1="' + m.t + '" y2="' + y(0) + '"/><circle class="dot" cx="' + cx + '" cy="' + y(c.v) + '" r="5"/>'; }
      box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + s + '</svg>';
    }
    function go(n) { n = Math.max(FIRST, Math.min(LAST, Math.round(n))); if (S.view) n = Math.max(X0, Math.min(Math.floor(X1), n)); if (n === S.cur) return; S.cur = n; draw(); o.onmove(n); }
    function pick(e) { var r = box.getBoundingClientRect(); go(X0 + (e.clientX - r.left - m.l) / (W - m.l - m.r) * (X1 - X0)); }
    var held = false; box.addEventListener('pointerdown', function (e) { held = true; try { box.setPointerCapture(e.pointerId); } catch (x) { } pick(e); }); box.addEventListener('pointermove', function (e) { if (held || e.pointerType === 'mouse') pick(e); }); ['pointerup', 'pointercancel'].forEach(function (k) { box.addEventListener(k, function () { held = false; }); });
    box.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -12, PageUp: 12 }[e.key]; if (d) go(S.cur + d); else if (e.key === 'Home') go(X0); else if (e.key === 'End') go(X1); else return; e.preventDefault(); });
    return { S: S, at: at, first: FIRST, last: LAST, draw: draw, set: function (q) { for (var k in q) S[k] = q[k]; draw(); }, px: function (n) { return x(n); } };
  };
})();
