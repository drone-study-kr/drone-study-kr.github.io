/* 우산노트 · commander-2d 지도 연결 v1.1.0 — 지도 11편의 엔진(core-v3.js) 위에 장수와 핀을 얹는다. 아직 어느 지도에도 연결하지 않았다
   C2D.attach({ items: [
     { id: 'caesar', scene: 4, path: [[경도, 위도], …], t: [10, 60], team: '#e2604f' },   // scene 은 0부터, t 는 장면 재생률 %
     { id: 'colosseum' } ] })                                                              // 핀. 좌표와 연도는 data.js 에서 읽는다
   · 엔진은 고치지 않는다. 좌표는 EXPLORATION_GLOBE.sg.proj, 진행은 USAN_DGATE.state() 에서 읽기만 한다
   · 길은 재생이 닿은 데까지만 걷고, 닿지 않은 장면의 장수는 그리지 않는다. 핀은 그 장면의 해보다 나중 것이면 그리지 않는다
   · 확대 단계는 지도에서 저절로 읽는다(위도 0.5도가 몇 px 인지). 고르기는 돌려받은 것의 select('장수 id@장면'), 3D 는 commander-2d-3d.js 를 함께 부르면 붙는다
   · 땅의 장수는 sea: true 인 길에서 그리지 않는다(M02). 배를 탄 장수는 바다 길에만 쓴다(M01) */
(function (R) {
'use strict';
var D = document; function year(s) { var m = /(BC\s*)?(\d{1,4})/.exec(String(s || '')); return m ? (m[1] ? -m[2] : +m[2]) : null; }
C2D.attach = function (o) {
  var G = R.EXPLORATION_GLOBE, host = D.getElementById('globeLayer'); if (!G || !G.sg || !G.sg.proj || !host || !R.USAN_DGATE) return null;
  var cv = D.createElement('canvas'), g = cv.getContext('2d'), L = C2D.layer({ lang: D.documentElement.getAttribute('data-lang') || D.documentElement.lang, apart: o.apart, small: o.small, on3d: C2D.stage3d ? C2D.stage3d(host) : null }), raf = 0, last = 0, dead = false, page = (location.pathname.split('/').pop() || '').replace(/-map\.html$|\.html$/, '');
  cv.className = 'c2d-layer'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + (o.z || 5); host.appendChild(cv);
  var items = o.items.map(function (i) { var c = C2D.get(i.id), p = i.path, n = [0], k; if (!c) throw Error('commander-2d: ' + i.id); if (p) for (k = 1; k < p.length; k++) n.push(n[k - 1] + Math.hypot((p[k][0] - p[k - 1][0]) * Math.cos(p[k][1] * .01745), p[k][1] - p[k - 1][1])); return { i: i, c: c, p: p, n: n, ll: i.ll || (c.ll && (c.ll[page] || c.ll[Object.keys(c.ll)[0]])) }; });
  function at(q, f) { var d = q.n[q.n.length - 1] * f, k = 1; while (k < q.n.length - 1 && q.n[k] < d) k++; var u = Math.min(1, Math.max(0, (d - q.n[k - 1]) / ((q.n[k] - q.n[k - 1]) || 1))), a = q.p[k - 1], b = q.p[k]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a, b]; }
  function frame(now) { raf = 0; if (dead || D.hidden) return; var dt = last ? (now - last) / 1000 : 0; last = now; var b = host.getBoundingClientRect(), px = Math.min(R.devicePixelRatio || 1, 1.5), w = Math.round(b.width * px), h = Math.round(b.height * px); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } L.px = px; L.setLang(D.documentElement.getAttribute('data-lang') || D.documentElement.lang);
    var st = USAN_DGATE.state(), sc = st.scene, pct = st.pct, S = R.ROME && ROME.SCENES && ROME.SCENES[sc], yr = S ? year(S.endYear || S.year) : null, small = Math.min(b.width, b.height) < 520, list = [], km = 0;
    items.forEach(function (q, n) { var i = q.i, pin = q.c.kind === 'pin', on = true, P, hx = 0, hy = 0, mv = false; if (i.scene != null && i.scene !== sc) return; if (pin) { if (!q.ll) return; on = q.c.y == null || yr == null || q.c.y <= yr; P = G.sg.proj(q.ll[0], q.ll[1]); } else if (q.p) { var t = i.t || [0, 100], f = (pct - t[0]) / (t[1] - t[0]), a = at(q, Math.max(0, Math.min(1, f))), A, B; on = pct >= t[0] && !(i.sea && q.c.at === 'land'); mv = f > 0 && f < 1; P = G.sg.proj(a[0], a[1]); A = G.sg.proj(a[2][0], a[2][1]); B = G.sg.proj(a[3][0], a[3][1]); var ln = Math.hypot(B.x - A.x, B.y - A.y) || 1; hx = (B.x - A.x) / ln; hy = (B.y - A.y) / ln; } else { P = G.sg.proj(i.ll[0], i.ll[1]); hx = i.hx || 0; }
      if (P.x < -60 || P.y < -60 || P.x > b.width + 60 || P.y > b.height + 90) on = false; if (on && P.f && !km) { var g0 = pin ? q.ll : q.p ? [a[0], a[1]] : i.ll, K = G.sg.proj(g0[0], g0[1] + (g0[1] > 0 ? -.5 : .5)), dk = Math.hypot(K.x - P.x, K.y - P.y); if (K.f && dk > .01) km = 55.6 / dk; } list.push({ key: i.key || i.id + '@' + (i.scene == null ? '' : i.scene), id: i.id, x: P.x, y: P.y, hx: hx, hy: hy, moving: mv, on: on && !!P.f, h: i.h || (pin ? (small ? 34 : 42) : small ? 38 : 48), mode: i.mode, team: i.team, label: i.label, rank: pin ? 50 + n : n }); });
    L.blocks = (o.avoid ? [].slice.call(D.querySelectorAll(o.avoid)) : []).map(function (e) { var r = e.getBoundingClientRect(); return r.width ? [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top] : null; }).filter(Boolean); g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, b.width, b.height); if (km) L.setScale(km); L.update(list, dt).draw(g); go(); }
  function go() { if (!raf && !dead) raf = requestAnimationFrame(frame); } function vis() { last = 0; go(); } D.addEventListener('visibilitychange', vis); go();
  return { layer: L, canvas: cv, select: function (k) { L.select(k); }, stop: function () { L.select(null); dead = true; cancelAnimationFrame(raf); D.removeEventListener('visibilitychange', vis); cv.remove(); } };
};
})(window);
