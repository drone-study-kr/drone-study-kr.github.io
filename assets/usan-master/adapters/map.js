/* 지도 연결부 — 위인 연표 · 2D 장수 · 효과음을 지도 엔진(core-v3.js) 바깥에서 얹는다. 엔진과 공용 셸은 고치지 않고 읽기만 한다
   장수   어느 핀에 누가 서는지는 works.json 의 commanders(핀의 people 글에서 scripts/build_master.py 가 뽑는다). 지금 이야기하는 핀 옆 땅 위에 한 사람만 선다: 아직 오지 않은 해와 지나간 해의 사람은 나오지 않는다(T03)
   소리   ⚙ 에서 켰을 때만 파일을 받는다 */
(function (w, d) {
'use strict';
var M = w.USAN_MASTER, root = d.documentElement;
function li() { var l = (root.lang || 'ko').toLowerCase(); return /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 3 : 4) : Math.max(0, ['ko', 'en', 'ja'].indexOf(l.slice(0, 2))); }
var TX = { who: ['위인 연표', 'People timeline', '人物年表', '人物年表', '人物年表'], open: ['열기', 'Open', '開く', '開啟', '打开'] };

/* ⋯ 더보기 시트(새 지도 화면)와 ⚙ 패널(다른 지도)에 한 줄씩 */
function row(k, val, go) {
  var z = d.querySelector('#zen-more .z-row'), host, r, b;
  if (z) { host = z.parentNode; r = d.createElement('div'); r.className = 'z-row'; r.innerHTML = '<span></span><button type="button"></button>'; b = r.lastChild; }
  else { host = d.querySelector('.usn-ends'); if (!host) return null; r = b = d.createElement('button'); b.type = 'button'; b.className = 'usn-all'; }
  b.addEventListener('click', function (e) { e.stopPropagation(); go(); paint(); });
  function paint() { var i = li(), a = typeof k === 'function' ? k(i) : TX[k][i], v = val(i); if (z) { r.firstChild.textContent = a; b.textContent = v; b.setAttribute('aria-label', a + ' · ' + v); } else b.textContent = z === null && v && k !== 'who' ? a + ' · ' + v : a; }
  paint(); host.appendChild(r); new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['lang'] }); return r;
}
function wait(f, n) { if (f() || n <= 0) return; setTimeout(function () { wait(f, n - 1); }, 500); }

function army(h, L) {
  Promise.all([M.use('commanders'), M.works, M.limits()]).then(function (a) {
    var C2D = a[0], x = a[1].works.filter(function (q) { return q.id === M.work; })[0], lim = a[2], G = w.EXPLORATION_GLOBE, host = d.getElementById('globeLayer');
    if (!C2D || !x || !x.commanders || !G || !G.sg || !G.sg.proj || !host || !w.USAN_DGATE || !w.ROME) return;
    var cv = d.createElement('canvas'), g = cv.getContext('2d'), layer = C2D.layer({ lang: root.lang, small: lim.small }), last = 0, busy = false, gap = 1000 / lim.fps, still = matchMedia('(prefers-reduced-motion: reduce)').matches, drawn = '', seat = {};
    cv.className = 'c2d-layer'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5'; host.appendChild(cv);
    /* 땅인지는 works.json 의 dry(빌드 때 이 편의 해안선에서 구운 21×21칸)로 본다. 칸 밖은 모르는 곳이므로 세우지 않는다 */
    var BOAT = /galley|longship|caravel|carrack|panokseon|turtle|junk|dreadnought|carrier|cruiser|manowar|frigate/;
    function dry(s, dx, dy) { var b = Math.round(dx / .45) + 10, a = 10 - Math.round(dy / .45), k = a * 21 + b; return a >= 0 && a < 21 && b >= 0 && b < 21 && !!(parseInt(s.charAt(k >> 2), 16) >> (3 - (k & 3)) & 1); }
    var AV = '.pin,.z-now,#gvCap .gv-cap-line,#zen .z-bar,.usn-wm';
    var bad = 0;
    /* 덧그림이 잘못되면 그 층만 치운다. 지도는 그대로 돈다 */
    function frame(now) { try { draw(now); } catch (e) { if (++bad > 2) { cv.remove(); M.army = []; console.info('[master] 장수 층을 치웠습니다:', e && e.message || e); return; } } requestAnimationFrame(frame); }
    function draw(now) {
      if (d.hidden || now - last < gap || G.mode() !== '3d') { if (G.mode() !== '3d' && drawn) { g.clearRect(0, 0, 9999, 9999); drawn = ''; } return; }
      var st = w.USAN_DGATE.state(), S = w.ROME.SCENES[st.scene], dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now;
      var who = x.commanders.filter(function (q) { return q.s === st.scene + 1; }); if (!who.length || !S) { if (drawn) { g.clearRect(0, 0, 9999, 9999); drawn = ''; } M.army = []; return; }
      var b = host.getBoundingClientRect(), px = Math.min(w.devicePixelRatio || 1, lim.dpr), W = Math.round(b.width * px), H = Math.round(b.height * px), small = Math.min(b.width, b.height) < 520; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      /* st.pins 는 지금까지 나타난 핀의 수. 지금 이야기하는 핀(가장 나중에 나타난 것)의 사람만 세운다: 지나간 해의 사람이 뒤 장면에 남지 않는다(T03) */
      var now_ = null; (S.pins || []).forEach(function (p) { if ((p.n || 0) === (+st.pins || 0)) now_ = p; });
      var list = who.map(function (q, i) {
        if (!now_ || q.pin !== now_.id) return null; var P = G.sg.proj(now_.ll[0], now_.ll[1]), h1 = small ? 36 : 46, ok = !!P.f && P.x > 30 && P.y > 110 && P.x < b.width - 30 && P.y < b.height - 130, o = ok ? spot(now_, P, h1, q.dry) : null; if (!o) return null;
        var one = C2D.get(q.who); return { key: q.pin + q.who + seat[st.scene + now_.id + (small ? 's' : '')].n, id: q.who, x: P.x + o[0], y: P.y + o[1], hx: o[0] > 0 ? -1 : 1, moving: false, on: true, h: h1, mode: one && BOAT.test(one.m || '') ? 'foot' : 'ride', rank: i }; }).filter(Boolean);
      /* 설 자리: 핀 둘레에서 땅 위이고(M02) 병사와 이름표가 가장 적은 곳. 카메라가 멎은 뒤에 고르고, 이름표가 나중에 그 자리로 오면 세 번까지만 다시 고른다. 땅 위의 자리가 없으면 세우지 않는다 */
      function spot(p, P, h, grid) {
        var k = st.scene + p.id + (small ? 's' : ''), T = [], best = null, V = G.v2 && G.v2.probe ? G.v2.probe().rects || [] : [], Q = seat[k] || (seat[k] = { n: 0, t: now, x: P.x, y: P.y, at: null, c: 0 });
        function onName(X, Y) { return V.some(function (r) { return r.x < X + h * .55 && r.x + r.w > X - h * .55 && r.y < Y + 15 && r.y + r.h > Y - h * 1.1; }); }
        if (Q.at) { if (now - Q.c < 700) return Q.at; Q.c = now; if (Q.n >= 3 || !onName(P.x + Q.at[0], P.y + Q.at[1])) return Q.at; Q.at = null; Q.t = now; }
        if (Math.hypot(P.x - Q.x, P.y - Q.y) > 5) { Q.x = P.x; Q.y = P.y; Q.t = now; } if (now - Q.t < 600 || !V.length) return null;
        var A = G.sg.proj(p.ll[0] + .25, p.ll[1]), B = G.sg.proj(p.ll[0], p.ll[1] + .25), a = A.x - P.x, c = A.y - P.y, e = B.x - P.x, f = B.y - P.y, D = a * f - e * c; try { T = G.troops(st.pct, 0); } catch (z) {}
        [[-1.05, .1], [-.9, .95], [0, 1.35], [.95, 1.2], [-1, -.5], [0, -.75], [1.1, -.5], [1.15, .1], [-1.8, .3], [1.9, .3], [-1.6, 1.5], [1.6, 1.8], [0, 2.3], [-2.4, 1]].forEach(function (o, i) {
          var dx = o[0] * h, dy = o[1] * h, X = P.x + dx, Y = P.y + dy, n = i * .5, u = (dx * f - e * dy) / D, v = (a * dy - dx * c) / D; if (!dry(grid, u * .25, v * .25)) return;
          T.forEach(function (q) { if (Math.abs(q[2] - X) < h * .6 && q[3] > Y - h * 1.1 && q[3] < Y + h * .3) n++; }); if (onName(X, Y)) n += 60; if (!best || n < best[2]) best = [dx, dy, n]; });
        Q.n++; Q.c = now; if (best && best[2] < 50) Q.at = best; else Q.t = now + 1500; return Q.at;
      }
      layer.px = px; layer.setLang(root.getAttribute('data-lang') || root.lang); layer.blocks = [].map.call(d.querySelectorAll(AV), function (e) { var r = e.getBoundingClientRect(); return r.width ? [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top] : null; }).filter(Boolean);
      g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, b.width, b.height); layer.update(list, still ? 0 : dt).draw(g); drawn = 'y'; M.army = list.filter(function (q) { return q.on; }).map(function (q) { return [q.id, Math.round(q.x), Math.round(q.y)]; });
    }
    requestAnimationFrame(frame);
  });
}

M.adapters.map = function (M, h) {
  M.use('people').then(function (P) { if (!P) return; P.ready(function () { if (!P.count || P.count() > 0) wait(function () { if ([].some.call(d.querySelectorAll('.usn-all'), function (b) { return TX.who.indexOf(b.textContent.trim()) >= 0; })) return true; /* 공용 셸이 이미 둔 편 */ return !!row('who', function (i) { return TX.open[i]; }, function () { var x = d.querySelector('#zen-more .z-x'); if (x) x.click(); P.list(); }); }, 40); }); });
  army(h);
  M.sound(function (k, val, go) { var r = null; wait(function () { return !!(r = row(k, val, go)); }, 40); }, function () { return w.USAN_DGATE && w.USAN_DGATE.state().playing && M.army && M.army.length ? h.sfx.map.army : null; });
};
})(window, document);
