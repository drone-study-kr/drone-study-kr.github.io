/* 우산노트 · USAN ATLAS 공용 연결 v1.0 (2027-01-02 시범) — 장수 146명 · 핀 107종을 One Earth 와 개별 지도에 같은 규격으로 세운다
   부르는 차례: usan-world/unit-scale.js → parts.js → data.js → commander-2d.js → link.js → 이 파일

   공용 규격 (이 파일의 SPEC 한 곳에서만 바꾼다)
     크기     휴대폰과 PC 의 본디 키에 USAN_SCALE(병사 · 말 · 함선과 같은 배율)을 곱한다. 지도와 One Earth 가 같다
     자리     누가 어디에 서는지는 link.js 에서만 읽는다(지도의 핀 번호 = One Earth 항목의 출처 번호). 이 파일에 사실을 적지 않는다
     이름표   data.js 의 5개국어 이름. 지명 · 핀 이름 · 단추 · 자막을 비켜 선다
     땅과 바다 땅의 장수는 뭍에만, 배를 탄 장수는 바다에만 선다(M01 · M02). 놓을 자리가 없으면 그리지 않는다
     유물     3D 모형(monuments.js, One Earth 의 모형)이 서 있으면 2D 그림은 물러난다. 한 자리에 둘을 세우지 않는다(M03)
   지도       link.js 에서 켠 편(on)에만 붙는다. 엔진의 무대 그리기(USAN_STAGE.draw)에 이어 같은 카메라로 그리므로 사진 저장과 녹화(S31)에도 들어간다. core-v3.js 는 고치지 않는다
              재생이 다다른 핀의 장수만 나온다. 이름이 적힌 행군 길이 있으면 길이 그려지는 만큼만 걷는다
   One Earth  USAN_ATLAS.globe({…}) 를 부른다
   끄기       주소에 ?atlas=0 */
(function (w, d) {
'use strict';
if (w.USAN_ATLAS || !w.C2D || !w.C2D_LINK || /[?&](atlas=0|preview=60)(&|$)/.test(w.location.search)) return;
var K = w.C2D_LINK, root = d.documentElement, RAD = Math.PI / 180, CLEAN = /[?&]clean=1(&|$)/.test(w.location.search);
var SPEC = { version: K.v, commander: [31, 46], pin: [27, 40], font: [11.5, 12.5], near: 4.4 /* 이야기 지도는 늘 '국가' 단계보다 가까운 그림(온전한 그림과 이름)으로 */, many: [10, 22] /* One Earth 에서 한 화면에 세우는 수: 휴대폰 · PC */ };
function big(W, H) { return w.USAN_SCALE ? w.USAN_SCALE.k(W, H) : 1; }
/* 휴대폰은 [0]×배율, PC 는 [1]. 그 사이 화면은 고르게 이어진다 */
function tall(q, W, H) { var k = big(W, H), B = w.USAN_SCALE ? w.USAN_SCALE.BIG : 1.65, t = Math.min(1, (k - 1) / (B - 1)); return (q[1] + (q[0] - q[1]) * t) * k; }
function font(W, H) { return Math.min(W, H) < 520 ? SPEC.font[0] : SPEC.font[1]; }
function uv(o, l) { var c = Math.cos(l * RAD); return [c * Math.sin(o * RAD), Math.sin(l * RAD), c * Math.cos(o * RAD)]; }
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
/* 느린 기기에서 한 장이 길어져도 나타나는 시간(0.3초)이 늘어나지 않게 나누어 셈한다 */
function run(L, list, gap) { var n = Math.max(1, Math.min(8, Math.ceil(gap / .05))), i; for (i = 0; i < n; i++) L.update(list, Math.min(.05, gap / n)); return L; }
function body(mode, h) { return mode === 'f' ? [h * .34, h * 1.02] : mode === 's' ? [h * .72, h * 1.2] : [h * .55, h * 1.28]; }   /* 발 가운데에서 잰 [반너비, 높이] */
function over(r, B) { var a = 0; for (var i = 0; i < B.length; i++) { var q = B[i], x = Math.min(r[2], q[2]) - Math.max(r[0], q[0]), y = Math.min(r[3], q[3]) - Math.max(r[1], q[1]); if (x > 0 && y > 0) a += x * y; } return a / ((r[2] - r[0]) * (r[3] - r[1]) || 1); }
/* 이름표가 화면 끝에서 잘리지 않게 네 변도 벽으로 둔다 */
function rim(W, H) { return [[-999, -999, 3, 9999], [W - 3, -999, 9999, 9999], [-999, -999, 9999, 3], [-999, H - 3, 9999, 9999]]; }
function rects(L) { return (L || []).map(function (q) { return [q.x, q.y, q.x + q.w, q.y + q.h]; }); }

/* ═ 자리 ═ 핀(ax, ay) 곁에서 이름표와 단추를 덜 가리고 땅(또는 바다)인 곳. 한번 앉은 자리는 가려질 때만 바꾼다 */
var SEAT = {}, SLIP = {};
function seat(key, ax, ay, side, mode, h, B, W, H, top, bot, ok, now) {
  var b = body(mode, h), L = [], g = side || 1, R = b[0] + 15, s = SEAT[key];
  [[g, .32], [g, -.28], [g, .9], [g * .55, 1.42], [g, -.9], [-g, .32], [-g, -.28], [-g * .55, 1.42], [g * 1.5, .5], [g * 1.5, -.5], [g * .4, -.62], [g * 1.9, .1], [g * .2, -1.05], [-g * .7, -.85], [g * .2, 2.05], [-g * .5, 2.05], [g * 1.2, -1.5], [-g * 1.2, -1.5]].forEach(function (c) { L.push([c[0] * R, c[1] * h]); });
  if (mode === 's') { L = []; [1, 1.5, 2.1].forEach(function (m) { for (var a = 0; a < 16; a++) L.push([Math.cos(a * Math.PI / 8) * R * m, Math.sin(a * Math.PI / 8) * R * m * .8 + h * .3]); }); }   /* 배는 둘레의 트인 바다를 모두 찾아본다 */
  function rate(i) { var x = ax + L[i][0], y = ay + L[i][1], r = [x - b[0], y - b[1], x + b[0], y + 3]; if (r[0] < 4 || r[2] > W - 4 || r[1] < top || r[3] > bot) return 9; var v = ok ? ok(x, y) : 1; if (v === 0) return 9; if (ok && mode !== 's' && [.3, .42, .54, .66, .78, .9].some(function (t) { return ok(ax + L[i][0] * t, ay + L[i][1] * t) === 0; })) return 9;   /* 바다 건너편 땅에는 세우지 않는다 */
    var v2 = over(r, B); if (v2 > .17) return 9;   /* 이름표나 단추를 눈에 띄게 가릴 자리라면 차라리 세우지 않는다 */
    return v2 + (L[i][0] * g < (mode === 's' ? -R * .5 : 0) ? .16 : 0) + (mode === 's' ? Math.hypot(L[i][0], L[i][1]) / R * .05 : i * .006); }
  if (s && s.i >= 0 && now - s.t < 1500 && rate(s.i) < .12) s.t = now;
  else if (!s || now > s.next || now - s.t >= 1500) { var best = -1, m = .46; for (var i = 0; i < L.length; i++) { var v = rate(i); if (v < m) { m = v; best = i; } } s = SEAT[key] = { i: best, t: now, next: now + 700 }; }
  return s.i < 0 ? null : [ax + L[s.i][0], ay + L[s.i][1]];
}

/* ═══ 지도 ═══ */
var layer = null, LOG = { list: [] }, bad = 0, last = 0, BOX = [];
var DOM = { t: 0, L: [] }, WALL = '#zen .z-top button,#zen .z-name,#zen .z-now,#zen .z-bar,#zen .z-dock,#zen .z-compass,#zen .z-sheet,.usn-wz,.usn-src,.usn-cap,.usn-find-b,.usn-joy.on,.usn-scene-note,#stagePick,#speechBar.on,#gvCap,.mon.on b,.mon.on i,#globeOverlay .gpin-lbl,#globeOverlay .gpin';
function walls(now) {
  if (now - DOM.t < 240) return DOM.L; DOM.t = now; var m = d.getElementById('mapbox'), L = []; if (!m) return DOM.L = L; var b = m.getBoundingClientRect(), ld = root.classList.contains('ux-land'), cc = root.classList.contains('land-ccw');
  [].forEach.call(d.querySelectorAll(WALL), function (e) { var r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return; var s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .05) return;
    L.push(!ld ? [r.left - b.left - 2, r.top - b.top - 2, r.right - b.left + 2, r.bottom - b.top + 2] : cc ? [b.bottom - r.bottom - 2, r.left - b.left - 2, b.bottom - r.top + 2, r.right - b.left + 2] : [r.top - b.top - 2, b.right - r.right - 2, r.bottom - b.top + 2, b.right - r.left + 2]); });
  return DOM.L = L;
}
/* 지금 가리키는 핀. 재생이 다다른 데까지만, 연도 문(장면의 끝 해)보다 뒤의 핀은 열지 않는다 */
function stageOf(i, st, staged) {
  var S = w.ROME.SCENES[i], sel = d.querySelector('#pins .pin.sel'), P = S.pins, raw = w.USN && USN.episode && USN.episode.scenes[i], R = w.USN && USN.episode && USN.episode.reveal && USN.episode.reveal.scenes, rv = R && R[i] && R[i].pins || [], j = -1, k, id = null;
  if (root.classList.contains('mv-explore')) { id = sel && sel.getAttribute('data-id'); if (!id) return -1; }
  else if (staged && rv.length) { for (k = 0; k < rv.length; k++) if (rv[k].show <= st.pct) id = rv[k].id; }
  else { try { k = w.EXPLORATION_GLOBE.v2.stage(); } catch (e) { k = P.length - 1; } id = P[Math.min(P.length - 1, Math.max(0, k))]; id = id && id.id; }
  for (k = 0; k < raw.pins.length; k++) if (raw.pins[k].id === id) j = k;
  return j >= 0 && P.some(function (p) { return p.id === id; }) ? j : -1;
}
function field(ll) { var n = 7; return w.USAN_SEA ? w.USAN_SEA.field([[ll[0] - n, ll[1] - n * .7], [ll[0] + n, ll[1] + n * .7]]) : null; }
function yearAt(raw, j) { return w.USN && USN.year ? USN.year(raw.pins[j].year) : 9999; }
/* 길의 자리: 이어진 길들을 차례로, 그려진 만큼만 */
function along(E, L, o, lim) { var SG = w.USAN_STAGE, p = null; for (var n = 0; n < L.length; n++) { var v = SG.lane(L[n]), a = E.lane(L[n]); if (!v || !a || v.h <= .01) break; var T = a.pts, x = cl(v.h, 0, 1) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(x)), f = x - i, A = T[i], C = T[i + 1], B2 = T[Math.max(0, i - 6)]; p = { u: [A[0] + (C[0] - A[0]) * f, A[1] + (C[1] - A[1]) * f, A[2] + (C[2] - A[2]) * f], b: B2, go: v.h < 1 }; if (v.h < 1) break; } return p; }
function lonlat(u) { return [Math.atan2(u[0], u[2]) / RAD, Math.asin(cl(u[1] / Math.hypot(u[0], u[1], u[2]), -1, 1)) / RAD]; }

function paint(c, E, M) {
  var i = w.ROME.cur(), raw = w.USN.episode.scenes[i]; if (i < 0 || !raw) return; var now = performance.now(), gap = Math.min(.4, (now - last) / 1000), W = E.W, H = E.H, o = { x: 0, y: 0, z: 0, w: 0 }, lim = 1 / E.dist + .01, st = w.USAN_DGATE ? w.USAN_DGATE.state() : {}, staged = w.USAN_STAGE.on(i), j = stageOf(i, st, staged), list = [], km = 0; last = now;
  if (!layer) layer = w.C2D.layer({ lang: root.getAttribute('lang'), calm: !!E.reduce, font: font(W, H) });
  layer.px = Math.min(w.devicePixelRatio || 1, 1.5); layer.calm = !!E.reduce; layer.setLang(root.getAttribute('lang')); layer.font = font(W, H); LOG.list = [];
  var B = rects(E.rects).concat(rects(E.obs), walls(now)), hC = tall(SPEC.commander, W, H), hP = tall(SPEC.pin, W, H), top = 8, bot = H - 8;
  function put(u) { E.proj(u, o); return o.w > .05 && o.z > lim ? [o.x, o.y] : null; }
  function scale(ll) { var a = put(uv(ll[0], ll[1])), b = a && put(uv(ll[0], ll[1] + (ll[1] > 0 ? -.5 : .5))), k = b && Math.hypot(a[0] - b[0], a[1] - b[1]); return k > .01 ? 55.6 / k : 0; }
  var z = null;
  if (j >= 0) {
    var P = raw.pins[j]; z = put(uv(P.ll[0], P.ll[1])); var F = field(P.ll), ex = z && put(uv(P.ll[0] + .5, P.ll[1])), ny = z && put(uv(P.ll[0], P.ll[1] + .5)); km = scale(P.ll);
    if (z && ex && ny && z[0] > -20 && z[1] > -20 && z[0] < W + 20 && z[1] < H + 20) {
      var ax = (ex[0] - z[0]) * 2, ay = (ex[1] - z[1]) * 2, bx = (ny[0] - z[0]) * 2, by = (ny[1] - z[1]) * 2, D = ax * by - ay * bx;
      (M.sc[i][j] || []).forEach(function (q, n) {
        var go = staged && (M.go[i] || []).filter(function (g) { return g[0] === q[0]; })[0], sea = q[2] === 's', p = null, hx = q[1] ? -q[1] : 1, mv = false, r = go && along(E, go[1]);
        if (r && r.go) { var a = put(r.u), b = put(r.b), g = lonlat(r.u), FR = field(g); if (a && !(FR && FR.d(g[0], g[1]) > 0)) { p = [a[0], a[1] - 1]; if (b) { var l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; hx = (a[0] - b[0]) / l; } mv = true;
          /* 걷다가 이름표 밑을 지날 때는 이름을 가리지 않게 길 뒤쪽이나 아래로 비켜 걷는다(땅일 때만). 비키는 양은 부드럽게 바꾼다 */
          var bw = body(q[2], hC), e1 = put(uv(g[0], g[1] - .5)), e2 = put(uv(g[0] + .5, g[1])), dx = hx, dy = b ? (a[1] - b[1]) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1) : 0, N = B.filter(function (t) { return t[2] - t[0] < W * .5; }), best = [0, 0], bm = 9, T = [[0, 0], [0, .45], [-.5, 0], [0, .85], [-.5, .45], [-1, 0], [-1, .45], [-1.5, 0], [-1, .85]];
          if (e1 && e2) { var X1 = (e2[0] - a[0]) * 2, X2 = (e2[1] - a[1]) * 2, Y1 = (a[0] - e1[0]) * 2, Y2 = (a[1] - e1[1]) * 2, D1 = X1 * Y2 - X2 * Y1;
            for (var c1 = 0; c1 < T.length && bm > .03; c1++) { var ox = dx * T[c1][0] * hC, oy = dy * T[c1][0] * hC + T[c1][1] * hC; if (c1 && (Math.abs(D1) < 1e-6 || FR && FR.d(g[0] + (ox * Y2 - oy * Y1) / D1, g[1] + (oy * X1 - ox * X2) / D1) > -.02)) continue; var v3 = over([p[0] + ox - bw[0], p[1] + oy - bw[1], p[0] + ox + bw[0], p[1] + oy - 6], N) + c1 * .004; if (v3 < bm) { bm = v3; best = [ox, oy]; } } }
          var key = q[0] + '@' + i, sl = SLIP[key]; if (!sl || now - sl.t > 900) sl = SLIP[key] = { x: best[0], y: best[1] }; var ek = 1 - Math.exp(-gap * 5); sl.x += (best[0] - sl.x) * ek; sl.y += (best[1] - sl.y) * ek; sl.t = now; p[0] += sl.x; p[1] += sl.y; } }
        if (!p && !(r && r.go)) { var wet = function (x, y) { if (!F || Math.abs(D) < 1e-6) return 1; x -= z[0]; y -= z[1]; var v = F.d(P.ll[0] + (x * by - y * bx) / D, P.ll[1] + (y * ax - x * ay) / D); return sea ? (v * Math.hypot(bx, by) > hC * .34 ? 1 : 0) : v < -.02 ? 1 : 0; };   /* 배는 선체 절반만큼 해안에서 떨어진 바다 */ p = seat(i + '/' + j + '/' + q[0], z[0], z[1], q[1], q[2], hC, B, W, H, top, bot, wet, now); }
        if (!p) return; var bd = body(q[2], hC); B.push([p[0] - bd[0], p[1] - bd[1], p[0] + bd[0], p[1] + 2]);
        list.push({ key: q[0] + '@' + i, id: q[0], x: p[0], y: p[1], hx: hx, moving: mv, h: hC, mode: q[2] === 'f' ? 'foot' : 'ride', rank: n, label: !CLEAN, exact: !mv }); LOG.list.push([q[0], i + 1, P.id, q[2]]);
      });
    }
    /* 유물: 이 장면의 것 가운데 이미 세워진 해이고, 3D 모형이 그 자리에 서 있지 않을 때만 */
    var Y = yearAt(raw, j); M.mk.forEach(function (m, n) { var q = w.C2D.get(m[0]); if (m[1] !== i || !q || q.y > Y) return; var ll = q.ll && (q.ll[M.key] || q.ll[Object.keys(q.ll)[0]]); if (!ll || w.USAN_MON && (!w.USAN_MON.items || w.USAN_MON.items.some(function (t) { return t.m === m[0] || t.ll && Math.abs(t.ll[0] - ll[0]) + Math.abs(t.ll[1] - ll[1]) < .02; }))) return; var a = put(uv(ll[0], ll[1])); if (!a) return; list.push({ key: 'p:' + m[0], id: m[0], x: a[0], y: a[1] - 9, h: hP, rank: 50 + n, label: !CLEAN }); LOG.list.push([m[0], i + 1, '', 'pin']); });
  }
  layer.blocks = B.slice(0, B.length - list.filter(function (x) { return x.rank < 50; }).length).concat(rim(W, H));   /* 제 몸은 층이 스스로 비킨다 */
  if (km) layer.setScale(Math.min(km, SPEC.near)); run(layer, list, gap); c.save(); layer.draw(c); c.restore(); c.globalAlpha = 1;
  var O = layer.probe(), busy = false; BOX = []; Object.keys(O).forEach(function (k) { var q = O[k]; if (q.a > 0 && q.a < 1 || q.la > 0 && q.la < 1) busy = true; if (q.a <= .3) return; BOX.push({ x: q.x - q.h * .5, y: q.y - q.h * 1.1, w: q.h, h: q.h * 1.1 }); var T = (layer.U.get(k) || {}).T; if (q.la > .05 && T) BOX.push({ x: q.lx - T.w / 2 + 4, y: q.ly - T.h / 2 + 4, w: T.w - 8, h: T.h - 8 }); });
  /* 멈춘 화면에서도 카메라가 선 뒤 1초까지는 더 그려 자리와 이름표를 맞춘다 */ var sig = [i, j, Math.round(km * 40), z ? Math.round(z[0]) : 0, z ? Math.round(z[1]) : 0].join('|'); if (sig !== paint.sig) { paint.sig = sig; paint.t = now; } if ((busy || now - paint.t < 1100) && w.EXPLORATION_GLOBE.sg && w.EXPLORATION_GLOBE.sg.dirty) w.EXPLORATION_GLOBE.sg.dirty(); LOG.scene = i + 1; LOG.stage = j; LOG.h = hC; LOG.W = W; LOG.H = H; LOG.probe = O;
}
function join(M) {
  var SG = w.USAN_STAGE, was = SG.draw; SG.draw = function (c, E) { if (was) was.call(this, c, E); if (bad > 2) return; c.save(); try { paint(c, E, M); } catch (e) { if (!bad && w.console) console.warn('[usan-atlas]', e && e.stack || e); bad++; } c.restore(); c.globalAlpha = 1; };
  var g = w.EXPLORATION_GLOBE; if (g && g.sg) g.sg.dirty(); root.classList.add('usan-atlas');
}
function slug() { return (w.location.pathname.split('/').pop() || '').replace(/\.html$/, ''); }
var MAP = K.maps[slug()]; if (MAP && MAP.on) { MAP.key = slug().replace(/-map$/, ''); (function wait(n) { if (w.USAN_STAGE && w.USAN_DGATE && w.ROME && w.ROME.cur && w.USN && USN.episode && w.EXPLORATION_GLOBE && EXPLORATION_GLOBE.sg && (!d.querySelector('script[src*="usn-inline"]') || w.USN_INLINE && root.classList.contains('usn-inline') || n > 80)) return join(MAP); if (n < 600) setTimeout(wait, 60, n + 1); })(0); }

/* ═══ One Earth ═══
   o: { canvas: 지구 캔버스, G: 지구, items, shown(x) 보일 항목인지, chosen() 연 항목, model(x) 3D 모형이 서 있는지, models() 서 있는 모형의 상자 {x, y, s}, walls() 단추의 상자 [왼, 위, 오른, 아래], lang() }
   돌려주는 것: { frame(now) 지구를 그린 바로 다음에, icon(x) 이 항목에 그림이 서 있는지, boxes() } */
function globe(o) {
  var cv = d.createElement('canvas'), g = cv.getContext('2d'), L = null, last = 0, ON = {}, G = o.G, pick = [], tp = 0; cv.id = 'atlas'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; o.canvas.parentNode.insertBefore(cv, o.canvas.nextSibling);
  var war = o.items.filter(function (x) { var q = K.oe[x.id]; return q && K.maps[q[0]].on; }), rel = o.items.filter(function (x) { return K.op[x.id]; }), calm = w.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function cast(x) { var q = K.oe[x.id]; return q && K.maps[q[0]].on ? K.maps[q[0]].sc[q[1]][q[2]] : []; }
  /* 병사는 땅에, 배는 바다에(M01 · M02). 땅 그림을 아직 못 읽었으면 가리지 않는다 */
  function ashore(x, y) { return G.wet && G.wet(x, y) === true ? 0 : 1; }
  function afloat(x, y) { return G.wet && [[0, 0], [-1, 0], [1, 0]].some(function (c) { return G.wet(x + c[0] * hull, y) === false; }) ? 0 : 1; }
  var hull = 16;
  function frame(now) {
    var S = G.size(), W = S[0], H = S[1], px = Math.min(w.devicePixelRatio || 1, 1.5), cw = Math.round(W * px), ch = Math.round(H * px), gap = Math.min(.4, (now - last) / 1000), km = 2 * G.pose.d * Math.tan(G.FOV * Math.PI / 360) * 6371 / H, mob = Math.min(W, H) < 520, me = o.chosen(), list = []; last = now;
    if (!L) L = w.C2D.layer({ lang: o.lang(), calm: calm, font: font(W, H) }); L.px = px; L.setLang(o.lang()); L.setScale(km); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    var hC = tall(SPEC.commander, W, H), hP = tall(SPEC.pin, W, H), B = o.walls(), BW = B.slice(), lv = L.level, cap = SPEC.many[mob ? 0 : 1];
    function see(x) { if (!o.shown(x) || G.horizon(x.v) < .16) return null; var p = G.project(x.v); return p[0] > 8 && p[1] > 20 && p[0] < W - 8 && p[1] < H - 8 ? p : null; }
    if (now - tp > 160 || me !== frame.me) { tp = now; frame.me = me; pick = []; if (lv > 0 || me) { var all = [], rk = function (x, p) { return (x === me ? -1e6 : 0) + (w.C2D.major(K.op[x.id] || cast(x)[0][0]) ? 0 : 300) + Math.hypot(p[0] - W / 2, p[1] - H / 2); }; rel.concat(war).forEach(function (x) { if (x !== me && lv < 1) return; if (!K.op[x.id] && x !== me && lv < 2) return; var p = see(x); if (p && !(K.op[x.id] && o.model(x))) all.push([rk(x, p), x, p]); }); all.sort(function (a, b) { return a[0] - b[0]; }); var used = [], who = {}, solo = me && cast(me).length;   /* 전투 카드를 열면 그 싸움의 장수만 선다 */ all.forEach(function (q) { var C0 = K.op[q[1].id] ? [] : cast(q[1]); if (C0.length && solo && q[1] !== me || C0.some(function (c) { return who[c[0]]; })) return;   /* 같은 사람은 한 화면에 한 번 */
        if (pick.length >= cap || q[1] !== me && o.models && o.models().some(function (b) { return b.s > 20 && Math.abs(b.x - q[2][0]) < b.s * .5 + hP * .42 && Math.abs(b.y - q[2][1]) < b.s * .5 + hP * .6; }) || q[1] !== me && used.some(function (u) { return Math.hypot(u[0] - q[2][0], u[1] - q[2][1]) < (mob ? 58 : 66); })) return; used.push(q[2]); C0.forEach(function (c) { who[c[0]] = 1; }); pick.push(q[1]); }); } }
    /* 장수는 3D 모형 위에도 서지 않는다. 유물은 단추나 칩 밑에 깔릴 자리면 핀으로 남긴다 */
    var roof = 0; BW.forEach(function (r) { if (r[2] - r[0] > W * .5 && r[1] < H * .2 && r[3] < H * .4) roof = Math.max(roof, r[3]); });   /* 머리글과 필터 줄의 아래 */
    hull = hC * .34; (o.models ? o.models() : []).forEach(function (b) { if (b.s > 20) B.push([b.x - b.s * .42, b.y - b.s * .52, b.x + b.s * .42, b.y + b.s * .26]); });
    ON = {}; pick.forEach(function (x, n) { var p = see(x); if (!p) return; if (K.op[x.id]) { if (x !== me && (p[1] - hP < roof || over([p[0] - hP * .5, p[1] - hP, p[0] + hP * .5, p[1]], BW) > .12)) return; ON[x.id] = 1; list.push({ key: 'p:' + x.id, id: K.op[x.id], x: p[0], y: p[1] + 2, h: x === me ? hP * 1.35 : hP, rank: n, label: false }); return; }
      cast(x).slice(0, 2).forEach(function (q, k) { var z = seat('oe/' + x.id + '/' + q[0], p[0], p[1], q[1], q[2], hC, B, W, H, 8, H - 8, q[2] === 's' ? afloat : ashore, now); if (!z) return; ON[x.id] = 1; var b = body(q[2], hC); B.push([z[0] - b[0], z[1] - b[1], z[0] + b[0], z[1]]); list.push({ key: q[0] + '@' + x.id, id: q[0], x: z[0], y: z[1], hx: q[1] ? -q[1] : 1, moving: false, h: hC, mode: q[2] === 'f' ? 'foot' : 'ride', rank: n + k * .1, exact: true }); }); });
    L.blocks = o.walls().concat(rim(W, H)); run(L, list, gap); g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, W, H); L.draw(g); var O = L.probe(), k, busy = false; for (k in O) if (O[k].a > 0 && O[k].a < 1 || O[k].la > 0 && O[k].la < 1) busy = true; /* 카메라가 선 뒤에도 자리를 한 번 더 맞출 때까지는 그린다 */ var sig = [W, H, G.pose.lon, G.pose.lat, G.pose.d, pick.length].map(function (v) { return Math.round(v * 500); }).join('|'); if (sig !== frame.sig) { frame.sig = sig; frame.t = now; } if (busy || now - frame.t < 2400) G.touch(); globe.log = { km: km, level: lv, list: list.map(function (q) { return q.id; }), probe: O, h: [hC, hP] };
  }
  return { frame: frame, icon: function (x) { return !!ON[x.id]; }, canvas: cv, boxes: function () { var O = L ? L.probe() : {}, B = []; Object.keys(O).forEach(function (k) { var q = O[k], s = q.h * .5, T = (L.U.get(k) || {}).T; if (q.a <= .3) return; B.push([q.x - s, q.y - q.h * 1.1, q.x + s, q.y + 2]); if (q.la > .05 && T) B.push([q.lx - T.w / 2 + 4, q.ly - T.h / 2 + 4, q.lx + T.w / 2 - 4, q.ly + T.h / 2 - 4]); }); return B; }, log: function () { return globe.log; } };
}
w.USAN_ATLAS = { version: K.v, link: '1.0', spec: SPEC, tall: tall, map: MAP && MAP.on ? MAP : null, boxes: function () { return BOX; }, log: function () { return LOG; }, errors: function () { return bad; }, globe: globe };
})(window, document);
