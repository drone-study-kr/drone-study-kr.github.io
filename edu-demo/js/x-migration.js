/* 체험 3. 태평양이 가운데 오는 지도. 흰 점 = 사람의 흔적이 나온 자리, 점선 = 짐작한 길 */
(function (W) {
'use strict';
var CUT = -28, C0 = 152;
/* 길은 알려진 유적을 잇는 대표 경로다. 걷는 길은 땅, 건너는 길은 바다 위에 둔다 */
var WAYS = [
  [],
  [[[36, 4], [41, 11], [46, 15], [54, 18], [60, 25], [68, 25], [74, 19], [79, 15], [85, 21], [92, 23], [98, 17], [101, 8], [104, 1], [111, -4], [119, -8.5], [126, -9], [131, -11.5], [134, -12.5]], [[104, 1], [111, 1], [118, 0], [125, -1], [131, -1.5], [138, -4], [143, -6]]],
  [[[36, 4], [34, 13], [33, 22], [34, 30], [37, 36], [31, 39.5], [26, 43], [19, 47], [11.57, 50.66]]],
  [[[46, 15], [48, 25], [53, 33], [62, 38], [72, 42], [84, 48], [96, 49], [107, 45], [115.87, 39.66]]],
  [[[96, 49], [106, 55], [118, 62], [128, 67], [135.4, 70.7]]],
  [[[135.4, 70.7], [152, 69], [170, 67], [184, 65.5], [198, 65], [209, 62.5], [221, 59], [229, 54], [235, 47], [238, 41], [244, 35.5], [253.7, 32.8]]],
  [[[115.87, 39.66], [118, 31], [121, 24], [122, 15], [126, 7], [134, 1], [146, -4], [157, -8.5], [167, -15], [178, -17], [188, -14], [200, -17], [207, -17.5], [203, -25], [191, -33], [180, -38], [174, -41.4]]]
];
function ee(lon, lat) { /* Equal Earth 도법 */
  var l = (lon - C0) * Math.PI / 180, p = lat * Math.PI / 180, t = Math.asin(Math.sqrt(3) / 2 * Math.sin(p)), a = t * t, b = a * a * a, A = [1.340264, -.081106, .000893, .003796];
  return [l * Math.cos(t) / (Math.sqrt(3) / 2 * (A[0] + 3 * A[1] * a + b * (7 * A[2] + 9 * A[3] * a))), -t * (A[0] + A[1] * a + b * (A[2] + A[3] * a))];
}
function smooth(pts) { var o = []; for (var i = 0; i < pts.length - 1; i++) { var p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; for (var k = 0; k < 8; k++) { var t = k / 8; o.push([0, 1].map(function (d) { return .5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * t + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * t * t + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * t * t * t); })); } } o.push(pts[pts.length - 1]); return o; }

W.EDU_X = W.EDU_X || {};
W.EDU_X.migration = function (stage, api) {
  var cv = document.createElement('canvas'), g = cv.getContext('2d'), step = 0, sure = false, w = 0, h = 0, dpr = 1, raf = 0, last = 0, grow = 1, yr = 300000, cam = null, goal = null, hits = [];
  stage.insertBefore(cv, stage.firstChild);
  var land = W.EDU_LAND.map(function (r) { var o = []; for (var i = 0; i < r.length; i += 2) { var n = (i + 2) % r.length, a = [r[i], r[i + 1]], b = [r[n], r[n + 1]], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (var j = 0; j < k; j++) o.push(ee(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k)); } return o; });
  var ways = WAYS.map(function (s) { return s.map(function (l) { return smooth(l).map(function (p) { return ee(p[0], p[1]); }); }); });
  var sites = api.data.steps.map(function (s) { return ee(s.lon < CUT ? s.lon + 360 : s.lon, s.lat); });
  function frame(i) { /* 그 장면에서 보여 줄 범위: 새 길과 앞뒤 자리 */
    var P = [sites[i]]; if (i) { ways[i].forEach(function (l) { P = P.concat(l); }); P.push(sites[i - 1]); } else P = P.concat(ee(-22, 52) && [ee(-22, 50), ee(75, -36)]);
    var x0 = 9, x1 = -9, y0 = 9, y1 = -9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var world = Math.min(w / 5.5, h / 2.55), s = Math.min((w * .74) / Math.max(.5, x1 - x0), (h * .62) / Math.max(.4, y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; s = Math.max(world, Math.min(s, Math.max(world * 2.1, Math.max(w, h) / 2.6)));
    /* 세상 끝이 화면 안으로 들어오지 않게 */
    var mx = Math.max(0, 2.72 - w / 2 / s); cx = Math.max(-mx, Math.min(mx, cx)); return { x: cx, y: Math.max(-.75, Math.min(.55, cy)), s: s };
  }
  function X(p) { return w / 2 + (p[0] - cam.x) * cam.s; } function Y(p) { return h * (w < 600 ? (sure ? .74 : .6) : .53) + (p[1] - cam.y) * cam.s; }
  function trace(r) { g.beginPath(); r.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](X(p), Y(p)); }); }
  /* 왼쪽 위의 연대와 안내 글에 가리는 이름은 적지 않는다 */
  function under(x, y) { var b = stage.getBoundingClientRect(); return ['.when', '.sureline'].some(function (q) { var e = stage.querySelector(q), r = e && !e.hidden && e.getBoundingClientRect(); return r && x < r.right - b.left + 12 && x > r.left - b.left - 130 && y < r.bottom - b.top + 12 && y > r.top - b.top - 12; }); }
  function draw() {
    if (!w || !cam) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); var u = Math.max(.8, Math.min(2.2, Math.sqrt(w * h) / 760));
    var s = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * .75); s.addColorStop(0, '#1F2A30'); s.addColorStop(1, '#10171B'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.lineJoin = 'round'; g.fillStyle = '#6E5A34'; g.strokeStyle = '#B49A63'; g.lineWidth = 1;
    land.forEach(function (r) { trace(r); g.closePath(); g.fill(); g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; });
    /* 짐작한 길 */
    g.lineCap = 'butt';
    if (!sure) for (var i = 1; i <= step; i++) { var now = i === step; ways[i].forEach(function (l) { var n = now ? Math.max(2, Math.ceil(l.length * grow)) : l.length, part = l.slice(0, n); g.setLineDash([9 * u, 6 * u]); g.lineWidth = (now ? 5.5 : 3) * u; g.strokeStyle = 'rgba(16,14,8,.75)'; trace(part); g.lineWidth += 2.5 * u; g.stroke(); g.lineWidth = (now ? 4 : 2.2) * u; g.strokeStyle = now ? '#FFD877' : 'rgba(240,214,150,.72)'; g.stroke(); }); }
    g.setLineDash([]); hits = [];
    for (i = 0; i <= step; i++) {
      var d = api.data.steps[i], p = sites[i], x = X(p), y = Y(p), cur = i === step, on = !cur || sure || grow > .96; hits.push([x, y, i]); if (!on) continue;
      var r = (cur ? 9 : 5.5) * u; g.beginPath(); g.arc(x, y, r, 0, 7);
      if (d.k) { g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5 * u; g.strokeStyle = '#17120A'; g.stroke(); if (cur) { g.beginPath(); g.arc(x, y, r + 5 * u, 0, 7); g.lineWidth = 2 * u; g.strokeStyle = '#fff'; g.stroke(); } }
      else if (!sure) { g.setLineDash([5 * u, 4 * u]); g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, r + 5 * u, 0, 7); g.strokeStyle = '#FFD877'; g.stroke(); g.setLineDash([]); } else continue;
      if (x > -4 && x < w + 4 && (cur || (w > 700 && !under(x, y)))) { var fs = (cur ? 17 : 12.5) * u, t = api.t(d.p); g.font = (cur ? 700 : 500) + ' ' + fs + 'px ' + getComputedStyle(document.body).fontFamily; var tw = g.measureText(t).width, left = x + r + 12 * u + tw > w - 10, tx = left ? x - r - 11 * u - tw : x + r + 11 * u; tx = Math.max(8, tx); g.textBaseline = 'middle'; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(16,14,8,.85)'; g.strokeText(t, tx, y); g.fillStyle = cur ? '#fff' : '#E8DCBF'; g.fillText(t, tx, y); }
    }
  }
  function loop(t) { raf = requestAnimationFrame(loop); if (document.hidden || !goal) return; var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; var moving = false;
    if (grow < 1) { grow = Math.min(1, grow + dt / 2.1); moving = true; }
    var k = 1 - Math.exp(-dt * 3.2); ['x', 'y', 's'].forEach(function (q) { var d = goal[q] - cam[q]; if (Math.abs(d) > (q === 's' ? .2 : .0006)) { cam[q] += d * k; moving = true; } else cam[q] = goal[q]; });
    var a = api.data.steps[step].at; if (yr !== a) { yr = Math.abs(yr - a) < a * .004 ? a : yr + (a - yr) * (1 - Math.exp(-dt * 3.4)); api.tick(); moving = true; } if (moving || dirty) { dirty = false; draw(); } }
  var dirty = true;
  function go(i, jump) { step = i; goal = frame(i); if (!cam || jump || api.reduced) { cam = { x: goal.x, y: goal.y, s: goal.s }; yr = api.data.steps[i].at; grow = 1; } else grow = i ? 0 : 1; dirty = true; draw(); }
  function size() { dpr = Math.min(1.5, W.devicePixelRatio || 1); w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); goal = frame(step); cam = { x: goal.x, y: goal.y, s: goal.s }; draw(); }
  cv.addEventListener('click', function (e) { var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = null, d = 44; hits.forEach(function (q) { var k = Math.hypot(q[0] - x, q[1] - y); if (k < d) { d = k; best = q[2]; } }); if (best != null && best !== step) api.go(best); });
  size(); go(0, true); if (!api.reduced) raf = requestAnimationFrame(loop);
  return { step: function (i) { go(i, Math.abs(i - step) > 1); }, sure: function (v) { sure = v; draw(); }, lang: function () { draw(); }, resize: size, spoils: function () { return false; },
    when: function () { var n = yr > 100000 ? Math.round(yr / 1000) * 1000 : yr > 2000 ? Math.round(yr / 100) * 100 : Math.round(yr / 10) * 10; return api.ui('about', { n: api.num(n) }); },
    destroy: function () { cancelAnimationFrame(raf); cv.remove(); }, debug: function () { return { cam: cam, hits: hits, grow: grow }; } };
};
})(window);
