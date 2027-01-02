/* USAN WAR GLOBE · 전선 셈 (그리기 없음. 브라우저와 tools/check_data.mjs 가 함께 쓴다)
   전선은 선이 아니라 '가장 가까운 전선까지의 거리'(SDF)로 다룬다. 연합군 땅은 +, 독일군 땅은 -, 전선은 0 이다.
   두 날짜의 거리 그림을 날짜 비율로 섞으면 떨어져 있던 교두보가 이어지고, 포위망이 닫히고, 고립된 항구가 남는 것까지 따로 적지 않아도 나온다
   거리의 단위는 위도 1도(약 111km). 격자는 둘이다: wide = 전역 전체 0.05도 · fine = 노르망디 0.0125도 */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.WG_FRONT = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CX = Math.cos(49 * Math.PI / 180), DAY = 864e5;
  function unpack(a, k, from) { var x = 0, y = 0, o = []; for (var i = from || 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x / k, y / k]); } return o; }
  function sd(P, x, y) {   /* 폴리곤 하나까지의 거리. 안쪽이 + */
    var m = 1e9, c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var ax = P[j][0] * CX, ay = P[j][1], bx = P[i][0] * CX, by = P[i][1], dx = bx - ax, dy = by - ay, t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; var ex = x - ax - dx * t, ey = y - ay - dy * t, e = ex * ex + ey * ey; if (e < m) m = e; if (by > y !== ay > y && x < (ax - bx) * (y - by) / (ay - by) + bx) c = !c; } return (c ? 1 : -1) * Math.sqrt(m);
  }
  function at(key, lon, lat) { var x = lon * CX, v = -1e9; key.al.forEach(function (p) { v = Math.max(v, sd(p, x, lat)); }); key.ax.forEach(function (p) { v = Math.min(v, -sd(p, x, lat)); }); return v; }
  function make(F, TH) {
    var keys = F.keys, cache = {}, G = { wide: { b: TH.box, s: .05 }, fine: { b: TH.fine, s: .0125 } }; Object.keys(G).forEach(function (k) { var g = G[k]; g.w = Math.round((g.b[2] - g.b[0]) / g.s) + 1; g.h = Math.round((g.b[3] - g.b[1]) / g.s) + 1; });
    /* 날짜 → 앞뒤의 두 그림과 섞는 비율. est: 사료 지도에 없는 날 */
    function span(d) { d = Math.max(0, Math.min(keys[keys.length - 1].day, d)); var i = 0; while (i < keys.length - 2 && keys[i + 1].day <= d) i++; var a = keys[i], b = keys[i + 1], k = (d - a.day) / (b.day - a.day), on = k < 1e-6 ? a : k > 1 - 1e-6 ? b : null; return { a: i, b: i + 1, k: k, est: !on || on.basis !== 'map', src: on ? [on.src] : a.src === b.src ? [a.src] : [a.src, b.src], from: a.day, to: b.day, on: on }; }
    function grid(i, which) { var id = i + which; if (cache[id]) return cache[id]; var g = G[which], o = new Float32Array(g.w * g.h), n = 0; for (var y = 0; y < g.h; y++) for (var x = 0; x < g.w; x++) o[n++] = at(keys[i], g.b[0] + x * g.s, g.b[1] + y * g.s); return cache[id] = o; }
    function value(d, lon, lat) { var s = span(d); return at(keys[s.a], lon, lat) * (1 - s.k) + at(keys[s.b], lon, lat) * s.k; }
    /* 부대가 제 편 땅에 서게 한다: 전선에 너무 붙거나 넘어가 있으면 전선에서 멀어지는 쪽으로 민다 */
    function seat(d, side, lon, lat, gap) { var w = side === 'al' ? 1 : -1, e = .004; for (var i = 0; i < 14; i++) { var v = value(d, lon, lat) * w; if (v >= gap) break; var gx = (value(d, lon + e / CX, lat) - value(d, lon - e / CX, lat)) * w, gy = (value(d, lon, lat + e) - value(d, lon, lat - e)) * w, n = Math.hypot(gx, gy); if (n < 1e-7) break; var m = Math.min(gap - v + .002, .12); lon += gx / n * m / CX; lat += gy / n * m; } return [lon, lat]; }
    return { keys: keys, G: G, span: span, grid: grid, value: value, seat: seat, clear: function () { cache = {}; } };
  }
  function track(T, d) { if (d <= T[0][0]) return [T[0][1], T[0][2]]; for (var i = 1; i < T.length; i++) if (d <= T[i][0]) { var a = T[i - 1], b = T[i], k = (d - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } var z = T[T.length - 1]; return [z[1], z[2]]; }
  function inPoly(P, lon, lat) { return sd(P, lon * CX, lat) > 0; }
  return { make: make, unpack: unpack, track: track, inPoly: inPoly, sd: sd, CX: CX, date: function (start, d) { return new Date(Date.parse(start + 'T00:00:00Z') + Math.floor(d + 1e-6) * DAY); } };
});
