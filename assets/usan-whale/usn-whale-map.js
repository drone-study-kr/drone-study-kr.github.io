/* 우산노트 · 공용 고래 모듈의 지도 연결부 v1.0 (2027-01-02) — 3D 지구본 지도 위로 이따금 고래가 지나간다
   · 부르는 법  <script src="assets/usan-whale/usn-whale.js?v=…" defer></script><script src="assets/usan-whale/usn-whale-map.js?v=…" data-work="<작품 이름>" defer></script>
   · 지도 엔진(core-v3.js)은 고치지 않는다. 엔진이 내놓은 EXPLORATION_GLOBE 의 읽기 함수(sg.proj · lanes · state)만 쓰고, 지구본 그림 바로 위에 작은 캔버스 한 장을 얹는다
   · 어느 장면의 어느 바다인지는 whale-plan.json 에만 적는다. 나타나기 전에 지나갈 길 전체를 먼저 재어, 하나라도 어긋나면 그 자리는 건너뛴다
       ① 길과 물결 전부가 먼바다(sea-mask.png)인가  ② 그 장면의 모든 항로에서 떨어져 있는가  ③ 화면 안이고 지명·핀·자막·단추와 겹치지 않는가
   · 지나가는 동안 지명·자막이 다가오거나 화면 가장자리로 밀리면 0.3초 안에 물러난다
   · 장면에 들어와 6초 뒤부터, 한 번 지나가면 24초를 쉰다. 장면마다 많아야 3번
   · 나오지 않는 때: 2D 지도, 울트라 연출이 지도를 덮은 동안, 시트·창이 열린 동안, 동작 줄이기, ?clean=1, 60초 미리보기, ?whale=0
   시험용: USAN_WHALE.map.now() 기다리지 않고 바로 · USAN_WHALE.map.qa() 지금 상태와 지나온 자리 */
(function () {
'use strict';
var D = document, w = window, R = D.documentElement, K = w.USAN_WHALE, ME = D.currentScript, WORK = ME.getAttribute('data-work'), BASE = new URL('.', ME.src).href, VER = (ME.src.match(/\?.*$/) || [''])[0];
if (!K || !WORK || K.off || /[?&](?:preview=60|clean=1)(?:&|$)/.test(location.search)) return; var CALM = matchMedia('(prefers-reduced-motion: reduce)');
var RAD = Math.PI / 180, FIRST = 6000, REST = 24000, MOST = 3, GAP = 30, me = { scene: -1, since: 0, last: -1e9, n: 0, k: 0, run: null, log: [], why: '' }, P = {}, mask = null, W = null, cv = null, box = null, loading = false, lanes = null, raf = 0;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; } function sm(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function G() { var g = w.EXPLORATION_GLOBE; return g && g.sg && g.mode() === '3d' ? g : null; }
function scene() { var g = w.USAN_DGATE && USAN_DGATE.state(); return g ? g.scene : -1; }
/* 지도가 가려져 있거나 창이 열려 있으면 쉰다 */
function busy() { return D.hidden || CALM.matches || R.classList.contains('dfx-on') || w.USAN_STAGE && USAN_STAGE.cover || !!D.querySelector('dialog[open],[role=dialog]:not([hidden]).on,.z-sheet.on,.z-sheet.open'); }
function sea(lon, lat) { var M = mask, x = ((Math.floor((lon + 180) / 360 * M.w) % M.w) + M.w) % M.w, y = clamp(Math.floor((90 - lat) / 180 * M.h), 0, M.h - 1); var i = y * M.w + x; return !!(M.d[i >> 3] & 1 << (i & 7)); }

function load() {
  if (loading) return; loading = true; var i = new Image();
  i.onload = function () { var c = D.createElement('canvas'), x; c.width = i.naturalWidth; c.height = i.naturalHeight; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); var W0 = c.width, H0 = c.height, b = new Uint8Array(W0 * H0 + 7 >> 3), y, d, k; /* 한 칸에 1비트(130KB)만 남긴다 */
    for (y = 0; y < H0; y += 60) { d = x.getImageData(0, y, W0, Math.min(60, H0 - y)).data; for (k = 0; k < d.length; k += 4) if (d[k] > 127) b[(y * W0 + k / 4) >> 3] |= 1 << ((y * W0 + k / 4) & 7); } mask = { w: W0, h: H0, d: b }; c.width = c.height = 1; };
  i.src = BASE + 'sea-mask.png' + VER; cv = D.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'usn-whale';
  cv.style.cssText = 'position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;max-width:none!important;margin:0!important;border-radius:0!important;pointer-events:none!important;transform-origin:0 0;will-change:transform;visibility:hidden';
  var gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) return;
  cv.addEventListener('webglcontextlost', function () { stop('lost'); W = null; }); W = K.create(gl); W.gl = gl; W.ready.catch(function (e) { W = null; if (w.console) console.info('[whale]', e && e.message || e); });
}
/* 겹치면 안 되는 것들: 지명, 핀, 자막, 단추, 서명. 지도 상자 기준 좌표 */
function walls() {
  var m = box.getBoundingClientRect(), o = []; D.querySelectorAll('#globeOverlay > *, .mon-l > *, .mon-ul > *, #gvCap, #mapbox .utg-bar, #mapbox .utg-msg, .usn-wz, #usnNote, .usn-note, #zen button, #zen h1, #zen h2, #zen [class*=year], #zen [class*=title], #zen [class*=bar], .mapcredit, #quoteCard, [class*=quote-banner]').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3 || r.width * r.height > m.width * m.height * .45) return; var s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .05) return; o.push([r.left - m.left, r.top - m.top, r.right - m.left, r.bottom - m.top]); }); return o;
}
function hits(pts, rects, pad) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); return rects.some(function (r) { return r[0] - pad < x1 && r[2] + pad > x0 && r[1] - pad < y1 && r[3] + pad > y0; }); }
function at(q, s) { var g = G(); if (!g) return null; var c = K.seat(q, q.len, s), n = K.seat(q, q.len, s + .5), a = g.sg.proj(c[0], c[1]), b = g.sg.proj(n[0], n[1]), e = K.along(c, q.hd, q.len / 2), f = K.along(c, q.hd + 180, q.len / 2), x = g.sg.proj(e[0], e[1]), y = g.sg.proj(f[0], f[1]); return { c: c, x: a.x, y: a.y, f: a.f && b.f && x.f && y.f, dx: b.x - a.x, dy: b.y - a.y, px: Math.hypot(x.x - y.x, x.y - y.y) }; }
/* 몸과 물결(뒤로 37m, 뒤로 갈수록 넓어진다)이 차지하는 바다가 모두 먼바다인가 */
function wet(q, c) { for (var x = -37; x <= 11; x += 4) { var a = K.along(c, q.hd, x / K.BODY * q.len), z = (2.1 + Math.max(0, 9.5 - x) * .29) / K.BODY * q.len, b = K.along(a, q.hd + 90, z), d = K.along(a, q.hd - 90, z); if (!sea(a[0], a[1]) || !sea(b[0], b[1]) || !sea(d[0], d[1])) return false; } return true; }
/* 일정에 있는 장면의 항로만 여덟 점에 하나씩 [경도, 위도]로 남긴다 */
function roads() { if (lanes) return; lanes = {}; G().lanes().forEach(function (L, i) { if (!P[i]) return; var o = []; L.forEach(function (l) { for (var k = 0; k < l.line.length; k += 8) { var u = l.line[k]; o.push(Math.atan2(u[0], u[2]) / RAD, Math.asin(clamp(u[1], -1, 1)) / RAD); } }); lanes[i] = new Float32Array(o); }); }
/* 이 자리로 지나가도 되는가. 되면 null, 아니면 까닭 */
function check(q) {
  var v = G().sg.view(), Wd = v.W, Ht = v.H, s, i, j, L = [], rects = walls(), pts, a, h, p;
  h = lanes[me.scene] || []; for (i = 0; i < h.length; i += 2) { p = G().sg.proj(h[i], h[i + 1]); if (p.f) L.push([p.x, p.y]); }
  for (s = 0; s <= K.DUR; s += K.DUR / 6) {
    a = at(q, s); if (!a || !a.f) return 'behind'; if (a.px < q.px * .5) return 'limb'; if (!wet(q, a.c)) return 'land'; h = K.hull(a.dx, a.dy, q.px); pts = h.map(function (d) { return [a.x + d[0], a.y + d[1]]; });
    for (i = 0; i < pts.length; i++) { p = pts[i]; if (p[0] < 10 || p[1] < 10 || p[0] > Wd - 10 || p[1] > Ht - 10) return 'screen'; for (j = 0; j < L.length; j++) if (Math.abs(L[j][0] - pts[i][0]) < GAP && Math.abs(L[j][1] - pts[i][1]) < GAP) return 'lane'; }
    if (hits(pts, rects, 8)) return 'label';
  }
  return null;
}
/* 카메라가 다음 장소로 날아가는 중이면 기다린다 */
function still() { var s = G().state(), a = s.view, b = s.target, d = Math.abs(((a.lon - b.lon) % 360 + 540) % 360 - 180); return d < 1.5 && Math.abs(a.lat - b.lat) < 1.5 && Math.abs(a.dist / b.dist - 1) < .03; }
/* 한 번에 한 자리만 재어 본다(한 장의 그림을 붙들지 않게). all 이면 끝까지 */
function start(all) {
  var g = G(), list = P[me.scene], v = g.sg.view(), px = clamp(Math.min(v.W, v.H) * .088, 40, 86), i, q, c, a, why = ''; roads();
  for (i = 0; i < (all ? list.length : 1); i++) {
    q = null; c = list[(me.k + i) % list.length]; var o = g.sg.proj(c.ll[0], c.ll[1]), n = K.along(c.ll, c.hd, .02), m = g.sg.proj(n[0], n[1]), e = K.along(c.ll, c.hd + 90, .02), z = g.sg.proj(e[0], e[1]); if (!o.f) { why += 'behind '; c = 1; continue; }
    /* 몸길이를 지금 배율에서 구면의 길이로 바꿔 둔다. 그 뒤로 확대하면 고래도 함께 커진다 */
    a = Math.max(Math.hypot(m.x - o.x, m.y - o.y), Math.hypot(z.x - o.x, z.y - o.y)) / .02; q = { ll: c.ll, hd: c.hd, tone: c.tone, px: Math.min(px, a * .105) }; q.len = q.px / a; /* 지구본을 멀리서 볼 때는 고래도 작게 */ if (q.px < 28) { why += 'far '; c = 1; continue; }
    c = check(q); if (!c) { break; } why += c + ' ';
  }
  me.why = why.trim(); me.k = (me.k + i + 1) % list.length; if (c || !q) return false;
  var dpr = Math.min(w.devicePixelRatio || 1, 1.5), r = K.reach, U = q.px * 1.15 / K.BODY; cv.width = Math.round((r.back + r.front) * U * dpr); cv.height = Math.round((r.up + r.down) * U * dpr); cv.style.width = (r.back + r.front) * U + 'px'; cv.style.height = (r.up + r.down) * U + 'px'; q.U = U; q.dpr = dpr; q.t0 = performance.now(); q.t = 0; q.a = 1; q.scene = me.scene; q.see = 0;
  var L = D.getElementById('globeLayer'), S = D.getElementById('globeShips'); if (cv.parentNode !== L) L.insertBefore(cv, S && S.parentNode === L ? S : null); me.run = q; me.n++; me.log.push({ scene: me.scene + 1, ll: q.ll, hd: q.hd, len: +(q.len / RAD).toFixed(2) }); if (!raf) raf = requestAnimationFrame(frame); return true;
}
function stop(why) { if (me.run) { var short = me.run.t < 5 && why !== 'scene'; me.run = null; me.last = performance.now() - (short ? REST - 4000 : 0); if (short) me.n -= .5; /* 꼬리를 치기 전에 물러났으면 4초 뒤 다시 */ me.why = why || ''; } if (cv) cv.style.visibility = 'hidden'; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
function frame(now) {
  raf = 0; var q = me.run; if (!q || !W || !W.ok) return stop('gone'); var dt = Math.min(.1, Math.max(0, (now - (q.was || now)) / 1000)), s0 = performance.now(); q.was = now; q.t += dt; if (q.t >= K.DUR || scene() !== q.scene || busy()) return stop('end');
  var g = G(), r = K.reach, c = K.seat(q, q.len, q.t), o = g.sg.proj(c[0], c[1]), E = K.along(c, q.hd, q.len / 2), F = K.along(c, q.hd + 90, q.len / 2), e = g.sg.proj(E[0], E[1]), f = g.sg.proj(F[0], F[1]); if (!o.f || !e.f) return stop('behind');
  /* 지금 배율에서의 몸길이. 기운 쪽으로는 짧아 보이므로 처음 잰 비율을 쓴다 */
  var a = { x: o.x, y: o.y, dx: e.x - o.x, dy: e.y - o.y }, px = 2 * Math.max(Math.hypot(a.dx, a.dy), Math.hypot(f.x - o.x, f.y - o.y)), m = px / K.BODY; if (px > q.px * 2.6) return stop('near');
  /* 지명·자막과의 거리는 0.4초마다 잰다 */
  if (now - q.see > 400) { q.see = now; var v = g.sg.view(), h = K.hull(a.dx, a.dy, px).map(function (d) { return [a.x + d[0], a.y + d[1]]; }); q.out = a.x < 30 || a.y < 30 || a.x > v.W - 30 || a.y > v.H - 30 || hits(h, walls(), 2); }
  q.a = clamp(q.a + (q.out ? -dt / .3 : dt / .5), 0, 1); if (q.out && q.a <= 0) return stop('label');
  var left = Math.cos(K.face(a.dx, a.dy)) < 0, X0 = left ? -r.front : -r.back, z = m / q.U, gl = W.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  W.paint({ x: -X0 * q.U, y: r.up * q.U, len: q.U * K.BODY, dx: a.dx, dy: a.dy, t: q.t, a: q.a * sm(0, .5, q.t) * (1 - sm(K.DUR - .7, K.DUR, q.t)), w: (r.back + r.front) * q.U, h: (r.up + r.down) * q.U, k: q.dpr, tone: q.tone, to: null, view: [0, 0, cv.width, cv.height] });
  cv.style.transform = 'translate3d(' + (a.x + X0 * m).toFixed(1) + 'px,' + (a.y - r.up * m).toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')'; if (!q.seen) { q.seen = true; cv.style.visibility = 'visible'; }
  me.ms = (me.ms || 0) + performance.now() - s0; me.f = (me.f || 0) + 1; raf = requestAnimationFrame(frame);
}
function tick(force) {
  var i = scene(), now = performance.now(); if (i !== me.scene) { stop('scene'); me.scene = i; me.since = now; me.n = 0; me.last = -1e9; }
  if (!P[i] || me.run || !G() || busy()) { if (!me.run) me.since = Math.max(me.since, D.hidden ? now : me.since); return false; } box = box || D.getElementById('mapbox'); load(); if (!W || !W.ok || !mask) return false;
  if (!force && (now - me.since < FIRST || now - me.last < REST || me.n >= MOST)) return false; if (!still()) { me.why = 'flying'; return false; } return start(force);
}
K.map = { now: function () { return tick(true); }, qa: function () { return { scene: me.scene + 1, on: !!me.run, t: me.run ? +me.run.t.toFixed(2) : null, count: me.n, why: me.why, log: me.log, ms: me.f ? +(me.ms / me.f).toFixed(3) : 0, frames: me.f || 0, ready: !!(W && W.ok && mask) }; }, check: function (c, px) { roads(); box = box || D.getElementById('mapbox'); return check(c, px); } };
K.plan(WORK).then(function (list) { list.forEach(function (q) { (P[q.scene - 1] = P[q.scene - 1] || []).push(q); }); if (list.length) setInterval(tick, 500); }).catch(function (e) { if (w.console) console.info('[whale]', e && e.message || e); });
})();
