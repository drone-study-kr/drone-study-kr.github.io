/* 우산노트 · film-steady.js v1.0 — 3D 영상의 지도 위 부대에 안정화(steady.js) · 잔상과 접지 그림자(trail.js)를 잇는 공용 연결
   쓰는 법: FS = USN_FILMSTEADY(ICON, { 아이콘: [움직임, 잔상, 바닥] })
     · 움직임 steady.js 의 KIND(ship boat tank gun vehicle horse foot plane still) · 잔상 trail.js 의 PRESET 이름(없으면 '') · 바닥 그림의 가장 낮은 점이 땅에 닿게 올리는 값(없으면 그대로)
     FS.shaders(SH, HEAD, CAMU, PATHU)  셰이더를 컴파일하기 전에(USN_WALK.patch 다음)
     FS.run(UNO, { rows, pn, polys, rad })  한 장의 부대를 모두 부른 뒤, 그림 자료로 바꾸기 전에
     FS.set(UNO, { attr, vao, vbo, onRow })  → 묶음 · FS.draw(v, 묶음, draw3)  부대를 그리기 직전에 · FS.n 지금 입자 수 */
(function (w) {
'use strict';
w.USN_FILMSTEADY = function (ICON, MAP) {
  var S = w.USAN_STEADY, T = w.USAN_TRAIL, K = [], P = [], F = []; Object.keys(MAP).forEach(function (n) { var i = ICON[n], m = MAP[n]; if (i == null) return; K[i] = m[0]; P[i] = m[1]; F[i] = m[2]; });
  var RAD = Math.PI / 180, me = { n: T.COUNT[T.tier()], kind: function (i) { return K[i] || 'still'; } };
  w.__TRAIL = function (n) { if (n != null) me.n = n; return me.n; };
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  me.shaders = function (SH, HEAD, CAMU, PATHU) {
    var f = T.film, vz = (HEAD + CAMU + PATHU).indexOf('float vz(') < 0 ? 'float vz(float a){return min(a,(length(uE)-1.)*.45);}\n' : ''; SH.trail = f.shader(HEAD, CAMU + vz, PATHU); SH.contact = f.ground(HEAD, CAMU + vz, PATHU); SH.track = f.track(HEAD, CAMU + vz, PATHU);
    S.film.patch(SH);
    /* 바퀴 · 발 · 발굽이 있는 그림은 가장 낮은 점을 땅에 맞춘다 */
    var v = SH.unit[0], a = ''; F.forEach(function (y, i) { if (y) a += 'if(abs(k.w-' + i + '.)<.5)fy=' + y.toFixed(3) + ';'; });
    if (a) { var q = v.replace(/p\.y\+=([^;]*?);/, 'float fy=$1;' + a + 'p.y+=fy;'); if (q === v) throw new Error('film-steady: foot'); SH.unit = [q, SH.unit[1]]; }
  };
  /* 해안까지의 여유(몸집의 몫). 배는 바다 쪽, 나머지는 땅 쪽이 + */
  function gap(e) { return function (R, k, sz, a, b) { var at = S.KIND[k].at; if (at === 'air' || !w.USN_FILMSEA) return [1]; var Q = [], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ref = null, i; for (i = a; i <= b; i++) { var lo = Math.atan2(R[i][0], R[i][2]) / RAD, la = Math.asin(cl(R[i][1], -1, 1)) / RAD; if (ref != null) { while (lo - ref > 180) lo -= 360; while (lo - ref < -180) lo += 360; } ref = lo; Q.push([lo, la]); x0 = Math.min(x0, lo); x1 = Math.max(x1, lo); y0 = Math.min(y0, la); y1 = Math.max(y1, la); } var pad = Math.max(sz / RAD * 4, .05), G = w.USN_FILMSEA.field(e.polys, x0 - pad, y0 - pad, x1 + pad, y1 + pad), r = sz / RAD * .4; return Q.map(function (q) { return G.d(q[0], q[1]) * (at === 'sea' ? 1 : -1) / r; }); }; }
  me.run = function (UNO, e) { var g = gap(e), E = { rows: e.rows, pn: e.pn, kind: me.kind, gap: g, clear: function (R, k, sz, a, b) { return Math.min.apply(0, g(R, k, sz, a, b)); }, wide: function () { return 1; }, tall: function () { return .8; } }; S.film.lanes(UNO, E); S.film.space(UNO, E); };
  me.set = function (UNO, g) {
    function inst(d, N) { var v = g.vao(function () { g.vbo(d); for (var i = 0; i < 4; i++) g.attr(i, 4, 64, i * 16, N); }); v.n = d.length / 16 * N; return v; }
    var D = T.film.data(UNO, { preset: function (o) { return P[o.icon]; }, soil: function (o) { var p = g.onRow(o.row, cl((o.s0 + o.s1) / 2, 0, 1)); return T.soil(Math.atan2(p[0], p[2]) / RAD, Math.asin(p[1]) / RAD, o.mon || 0); } });
    return { part: D.part, v: {}, inst: inst, ct: D.contact.length ? inst(D.contact, 1) : null, tk: D.track.length ? inst(D.track, 1) : null };
  };
  me.draw = function (v, s, draw3) { if (!me.n || !s) return; if (s.tk && me.n > 12) draw3(v, 'track', s.tk, 42); if (s.ct) draw3(v, 'contact', s.ct, 4); if (s.part.length) draw3(v, 'trail', s.v[me.n] || (s.v[me.n] = s.inst(s.part, me.n)), 4); };
  /* 자막의 달: 겨울의 눈과 여름의 흙먼지를 가른다 */
  me.month = function (b) { if (!b) return 0; var s = [].concat(b.captions || [], b.caption || []).join(' '), m = /(\d{1,2})\s*[월月]/.exec(s); return m ? +m[1] : 0; };
  return me;
};
})(window);
