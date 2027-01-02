/* One Earth 박물관 · 짓는 모습: 대표 랜드마크 6점을 착공에서 완공까지 세운다
   · 모양과 때는 construct-sites.js, 연도와 글은 data/build.json 이 정하고, 여기서는 지금 얼마나 지었는지(p 0~1)를 받아 그리기만 한다
   · 한 점이 그리기 1~2번. 아직 놓이지 않은 삼각형은 부르지 않으므로(놓이는 차례로 늘어놓았다) 처음일수록 가볍다
   · 작업자가 짓는 것은 고를 때 한 번뿐이다. 최근 두 점만 기억하고 그 밖은 지운다
   OE_CONSTRUCT({ globe, models, data, tier }) → { has, load(id), set(id, p | null), stage(id, p), year(id, p), at(id, 연도) } */
(function () {
  'use strict';
  var w = window, T = w.THREE;
  w.OE_CONSTRUCT = function (o) {
    var D = o.data.items, ST = [0].concat(o.data.stages), M = o.models, G = o.globe, X = { ids: Object.keys(D), stages: ST }, memo = {}, want = {}, seq = 0, KEEP = 2;
    X.has = function (id) { return !!D[id]; }; X.info = function (id) { return D[id]; };
    /* 몇째 단계인가(0~3) */ X.stage = function (p) { for (var i = 1; i < 4; i++) if (p < ST[i] - 1e-6) return i - 1; return 3; };
    /* 연도 ↔ 지은 정도. 단계의 날짜가 전해지면(dates) 그 날짜에, 아니면 착공과 완공 사이를 고르게 나눈 값 */
    function axis(d) { return d.dates || [d.y0, d.y1]; } function posOf(d) { return d.dates ? ST : [0, 1]; }
    X.year = function (id, p) { var d = D[id], a = axis(d), q = posOf(d), i = 1; while (i < q.length - 1 && p > q[i]) i++; return a[i - 1] + (a[i] - a[i - 1]) * Math.max(0, Math.min(1, (p - q[i - 1]) / (q[i] - q[i - 1]))); };
    X.load = function (id) {
      if (memo[id]) { memo[id].n = ++seq; return memo[id].ready; } var e = memo[id] = { id: id, n: ++seq, obj: null, p: -1 };
      e.ready = new Promise(function (ok, no) { var got = false; M.build(id, o.tier() > 2 ? 0 : 1, function (r) { if (memo[id] !== e) return; make(e, r); got = true; }, function () { if (!got && memo[id] === e) { delete memo[id]; X.fail = id; no(new Error('construct ' + id)); } else ok(e); G.touch(); }); }); e.ready.catch(function () { });
      Object.keys(memo).sort(function (a, b) { return memo[b].n - memo[a].n; }).slice(KEEP).forEach(function (k) { if (want[k] === undefined) drop(k); }); return e.ready;
    };
    function make(e, r) {
      var U = e.U = { uT: { value: 0 }, uDrop: { value: r.drop }, uK: { value: new T.Vector4() }, uK0: { value: 1 }, uHot: { value: 1 }, tPar: { value: M.table(r) }, uSunL: { value: new T.Vector3(.46, .68, .57).normalize() } }, O = new T.Group(); O.matrixAutoUpdate = false; O.visible = false; e.R = r.R; e.bottom = r.bottom; e.top = 0; e.hgt = r.hgt; e.ms = r.ms; e.parts = []; e.tris = 0; var L = r.lods[Object.keys(r.lods)[0]];
      for (var k in L) { var g = L[k], q = new T.BufferGeometry(), ib = new T.InterleavedBuffer(g.n, 4); q.setAttribute('position', new T.BufferAttribute(g.p, 3)); q.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 0, true)); q.setAttribute('aMat', new T.InterleavedBufferAttribute(ib, 1, 3)); q.setAttribute('uv', new T.BufferAttribute(g.u, 2)); q.setAttribute('aTint', new T.BufferAttribute(g.c, 4, true)); q.setAttribute('aW', new T.BufferAttribute(g.w, 4, true)); q.setAttribute('aA', new T.BufferAttribute(g.a, 4, true)); q.setAttribute('aS', new T.BufferAttribute(g.s, 4, true)); q.setIndex(new T.BufferAttribute(g.i, 1)); var m = new T.Mesh(q, M.material(k === 'leaf', U)); m.frustumCulled = false; O.add(m); e.parts.push([q, g.cnt]); e.tris += g.i.length / 3; }
      e.obj = O; e.p = -1; G.models.add(O); put(e);
    }
    function drop(id) { var e = memo[id]; delete memo[id]; if (!e || !e.obj) return; G.models.remove(e.obj); e.obj.children.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); e.U.tPar.value.dispose(); }
    function put(e) { var p = want[e.id]; if (p === undefined) p = 1; if (p === e.p || !e.obj) return; e.p = p; var U = e.U, i = X.stage(p), a = ST[i], k = Math.max(0, Math.min(1, (p - a) / (ST[i + 1] - a))), K = [0, 0, 0, 0]; K[i] = k; if (i) K[i - 1] = 1 - k; U.uK0.value = i ? 0 : 1 - k; U.uK.value.fromArray(K); U.uT.value = p; U.uHot.value = p < 1 ? .55 : 0; var c = Math.min(254, Math.floor(p * 254 + .01)); e.top = e.hgt[c]; e.parts.forEach(function (q) { q[0].setDrawRange(0, q[1][c]); }); G.touch(); }
    /* p 를 주면 그만큼 지은 모습으로, null 이면 평소 모형으로 */
    X.set = function (id, p) { if (p === null) { if (want[id] === undefined) return; delete want[id]; if (memo[id] && memo[id].obj) memo[id].obj.visible = false; G.touch(); return; } want[id] = Math.max(0, Math.min(1, p)); if (memo[id]) { memo[id].n = ++seq; put(memo[id]); } else X.load(id).catch(function () { }); };
    X.clear = function (but) { Object.keys(want).forEach(function (k) { if (k !== but) X.set(k, null); }); };
    X.up = function (id) { return !!(memo[id] && memo[id].obj); };
    X.now = function (id) { return want[id]; };
    M.alt = function (id) { var e = want[id] !== undefined && memo[id]; return e && e.obj ? e : null; };
    X.stats = function () { return Object.keys(memo).map(function (k) { var e = memo[k]; return { id: k, up: !!e.obj, tris: e.tris, ms: e.ms, draws: e.parts ? e.parts.length : 0 }; }); };
    return X;
  };
})();
