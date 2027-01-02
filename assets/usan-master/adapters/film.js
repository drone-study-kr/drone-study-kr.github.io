/* 3D 영상 연결부 — 명장면 무대 갈아 끼우기와 효과음. 영상 엔진, 대본, 자막, 음성 시각표는 읽기만 한다
   무대     war-film.js 가 부르는 USN_WAR.create 하나만 대신 맡는다. 공용 무대가 서지 않으면 원래 무대를 그대로 세운다. '울트라'가 아니면 war-film 이 무대를 부르지 않으므로 아무것도 내려받지 않는다
   고르기   hub.json 의 works.<편>.stage, 이 화면에서만 보려면 ?master=stage:materials · ?master=stage:engine */
(function (w, d) {
'use strict';
var M = w.USAN_MASTER;
M.adapters.film = function (M, h, mine) {
  var pick = (/^stage:(\w+)/.exec(M.want || '') || [])[1] || mine.stage || 'original', F = h.sfx.film;
  if (pick !== 'original' && w.USN_WARFILM) M.limits().then(function (L) { if (L.stage) hook(pick); });
  function hook(mode) {
    var old = w.USN_WAR, plain = null, src = (d.querySelector('script[src*="war-engine/war-film.js"]') || {}).src || '';
    function origin() { return plain || (plain = old && old.create ? Promise.resolve(old) : new Promise(function (ok, no) { var s = d.createElement('script'), keep = w.USN_WAR; s.src = src.replace('war-film.js', 'war-engine.js'); s.onload = function () { var o = w.USN_WAR; w.USN_WAR = keep; ok(o); }; s.onerror = function () { plain = null; no(new Error('war-engine')); }; d.head.appendChild(s); })); }
    var asked = false; w.USN_WAR = { v: 'master', create: function (canvas, opt) { asked = true; return M.use('stage').then(function (S) { if (!S) throw new Error('stage'); return S.create(mode, canvas, opt, { use: M.use, url: M.url, origin: origin, limits: M.limits }); }).catch(function (e) { console.info('[master] 공용 무대 대신 원래 무대를 씁니다:', e && e.message || e); return origin().then(function (o) { return o.create(d.createElement('canvas'), opt); }); }); } };
    /* 그 장면으로 바로 들어오면 원래 무대가 먼저 설 수 있다. 다 선 뒤에 한 번만 껐다 켜서 다시 세운다 */
    (function again(n) { var W = w.__WAR; if (asked || n <= 0 || !W || !W.ultra) return; if (W.state === 'on' && W.ready_kind) { W.set(false); W.set(true); return; } setTimeout(function () { again(n - 1); }, 500); })(240);
    M.stage = mode; M.emit('stage', mode);
  }
  M.sound(function (k, val, go) {
    (function put(n) { var g = d.querySelectorAll('.we-sheet'), host = g[g.length - 1]; if (!host) { if (n) setTimeout(function () { put(n - 1); }, 500); return; }
      var b = d.createElement('button'); b.type = 'button'; function paint() { var i = M.li(); b.textContent = k(i) + ' · ' + val(i); } paint(); b.addEventListener('click', function (e) { e.stopPropagation(); go(); paint(); }); new MutationObserver(paint).observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] }); host.appendChild(b); })(40);
  }, function () { var W = w.__WAR, a = d.querySelector('audio'), t = w.__U3D_CLOCK ? w.__U3D_CLOCK() : null, n = W && W.list.filter(function (q) { return q.kind === 'normandy'; })[0]; return n && t != null && t > n.a && t < n.b && !(a && a.paused) ? F.normandy : null; });
};
})(window, document);
