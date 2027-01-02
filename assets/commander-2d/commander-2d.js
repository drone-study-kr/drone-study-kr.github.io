/* 우산노트 · commander-2d v1.0.0 — 2D 지도(캔버스)에 장수·유물·랜드마크를 구분되게 그리는 공용 층
   쓰는 법: parts.js → data.js → commander-2d.js 차례로 부른다. 자세한 것은 README.md, 둘러보기는 gallery.html
   · 그림은 모두 길(path)이다. 크기마다 한 번만 비트맵으로 굽고 그 뒤로는 장수 하나에 drawImage 한 번
   · 떨림: 이름표는 바운스를 따르지 않고, 자리 잡음은 예측 거르개로 없애며, 장수에게서 비켜나는 빠르기는 한 장에 .45px 이하다. 이름표가 자리를 바꿀 때는 미끄러지지 않고 사라졌다가 새 자리에 나타난다
   · 크기: 한 장 사이에 커지거나 작아지는 폭은 돌아서는 동작까지 합쳐 15% 이하(MAXR). 프레임이 빠져도 같다
   · 좌우: 나아가는 쪽이 확실히 바뀐 때만 돌아선다. 폭을 .62까지 좁혔다가 뒤집어 편다(0까지 줄이지 않는다)
   · 배·차량은 걷지 않는다. 배는 .22Hz 느린 너울, 차량은 흔들리지 않는다(docs/USAN_STEADY.md 와 같은 원칙) */
(function (R) {
'use strict';
var P = R.C2D_PARTS, DATA = R.C2D_DATA || { commanders: [], pins: [], works: {} };
var LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], FR = 12, LINE = '#0c1018', RIM = 'rgba(255,244,214,.62)', MAXR = 1.12;
var BOX = { foot: [-32, -34, 128, 104], ride: [-36, -60, 136, 138], pin: [-7, -18, 62, 76] }, AT = { foot: [32, 64], ride: [32, 64], pin: [24, 53] }, TALL = { foot: 64, ride: 82, pin: 52 };
var DEF = { A: '#a42a2a', B: '#e8e2d2', C: '#7c1f28', P: '#c8242f', M: '#c3ccd6', G: '#e8b84a', K: '#2a2320', S: '#e9bd93', H: '#26201d', W: '#f4efe2', F: '#a42a2a', E: '#e8b84a', U: '#7c4a2a', L: '#3a2a22' };
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function shade(h, k) { if (h.charAt(0) !== '#') return h; var n = parseInt(h.slice(1), 16), f = function (v) { return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); }; return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); }
function li(l) { l = String(l || 'ko').toLowerCase(); return /^en/.test(l) ? 1 : /^ja/.test(l) ? 2 : /^zh-(cn|hans|sg)/.test(l) ? 4 : /^zh/.test(l) ? 3 : 0; }
var byId = {}; DATA.commanders.forEach(function (c) { byId[c.id] = c; c.kind = 'commander'; }); DATA.pins.forEach(function (c) { byId[c.id] = c; c.kind = 'pin'; });
function pal(c) { var o = {}, k; for (k in DEF) o[k] = DEF[k]; for (k in c.p) o[k] = c.p[k]; if (!o.V) o.V = shade(o.U, -.28); o.H2 = o.H2 || shade(o.U, o.U === '#33302f' ? .18 : -.45); if (!o.D) o.D = o.B; return o; }

/* ═ 짜 맞추기 ═ [{g: 움직임 묶음, L: [[색, 길, 자를 모양?]…], at: 도는 축}] 뒤에서 앞으로 */
function flagLayers(spec) {
  var q = String(spec || 'none').split('.'), s = P.FLAG[q[0]]; if (!s || q[0] === 'none') return []; if (s.raw) return [P.POLE].concat(s.raw);
  var L = [P.POLE]; if (s.bar) L.push(['G', 'M-7 -12H21V-9H-7Z']); L.push(['F', s.d]);
  var d = P.DIV[q[1]]; if (d) { d = d.replace(/\{([xy])([+-][\d.]+)?\}/g, function (_, a, b) { return +(s[a] + (+b || 0)).toFixed(1); }); if (q[1] === 'border') L.pop(), L.push(['D', s.d], ['F', 'M' + (s.x - 7.5) + ' ' + (s.y - 5.5) + 'h15v11h-15Z', s.d]); else L.push(['D', d, s.d]); }
  var e = P.EMB[q[2]]; if (e) L.push(['E', e(s.x, s.y, s.r || 5.4), s.d]); return L;
}
function compose(id, mode) {
  var c = typeof id === 'string' ? byId[id] : id; if (c.kind === 'pin') return [{ g: 'pin', L: [['#1b2230', 'M8 44C8 40 40 40 40 44C40 47.5 32 48.6 27.6 49L24 54L20.4 49C16 48.6 8 47.5 8 44Z'], ['#d9b667', 'M10.5 44C10.5 41.4 37.5 41.4 37.5 44C37.5 46.4 10.5 46.4 10.5 44Z']].concat(c.L) }];
  var m = mode === 'foot' || !c.m ? null : P.MOUNT[c.m], dy = m ? m.dy : 0, O = [], h = P.HELM[c.h] || {}, add = function (g, L, o) { if (L && L.length) { o = o || {}; o.g = g; o.L = L; O.push(o); } };
  if (m) { if (m.legs) { add('mleg', m.legs[1], { s: -1 }); add('mleg', m.legs[0], { s: 1 }); } add('mount', m.b); }
  add('flag', flagLayers(c.g), { y: dy, at: [14, 20] }); add('cape', P.CAPE[c.c], { y: dy, at: [27, 34] });
  if (!m) { add('leg', P.LEG, { s: -1, at: [37, 50], x: 10 }); add('leg', P.LEG, { s: 1, at: [27, 50] }); }
  if (h.b) add('fig', h.b, { y: dy }); add('fig', P.BODY[c.b], { y: dy });
  add('fig', [['S', P.h.c(32, 24, 9.6)], ['#14100d', P.h.c(37.6, 24.6, 1.5)]].concat(c.d ? [['H', P.BEARD[c.d]]] : []).concat(h.f || []), { y: dy });
  if (m) add('mount', m.f); if (c.s) add('fig', P.SHIELD[c.s], { y: dy });
  if (c.w) add('arm', P.WEAPON[c.w].concat([['A', 'M37 36.4C40 35 42 36.4 43 38L49 42L46.4 47.4L37 43.4Z'], ['S', P.h.c(47.4, 44.6, 3.3)]]), { y: dy, at: [39, 39] }); return O;
}

/* ═ 굽기 ═ */
var P2 = {}, n2 = 0; function path(d) { var q = P2[d]; if (!q) { if (++n2 > 4000) { P2 = {}; n2 = 1; } q = P2[d] = new Path2D(d); } return q; }
function paint(g, O, pl, ph, walk, wind) {
  var sw = Math.sin(ph * 6.2832) * walk, w1 = Math.sin(wind * 6.2832), w2 = Math.cos(wind * 6.2832), pass, i, j, o, l, a;
  g.lineJoin = 'round'; for (pass = 0; pass < 3; pass++) for (i = 0; i < O.length; i++) { o = O[i]; for (j = 0; j < o.L.length; j++) { l = o.L[j]; if (pass < 2 && l[2]) continue; g.save(); g.translate(o.x || 0, o.y || 0); a = o.at;
    if (o.g === 'leg') { g.translate(a[0] - (o.x || 0), a[1]); g.rotate(sw * o.s * .42); g.translate(-a[0] + (o.x || 0), -a[1] - Math.max(0, sw * o.s) * 1.6); }
    else if (o.g === 'mleg') { var q = /^M([-\d.]+) ([-\d.]+)/.exec(l[1]), x = +q[1] + 4, y = +q[2]; g.translate(x, y); g.rotate(sw * o.s * (j ? -.36 : .36)); g.translate(-x, -y); }
    else if (o.g === 'flag') { if (l !== P.POLE) { g.translate(a[0], 0); g.transform(1 + w2 * .03, w1 * .075, 0, 1, 0, 0); g.translate(-a[0], 0); } }
    else if (o.g === 'cape') { g.translate(a[0], a[1]); g.rotate(w1 * .05 + (walk ? .05 : 0)); g.translate(-a[0], -a[1]); }
    else if (o.g === 'arm') { g.translate(a[0], a[1]); g.rotate(sw * .05); g.translate(-a[0], -a[1]); }
    var p = path(l[1]); if (pass === 0) { g.strokeStyle = RIM; g.lineWidth = 6.4; g.stroke(p); } else if (pass === 1) { g.strokeStyle = LINE; g.lineWidth = 4.2; g.stroke(p); } else { if (l[2]) g.clip(path(l[2])); g.fillStyle = pl[l[0]] || l[0]; g.fill(p, 'nonzero'); if (!l[2]) { g.strokeStyle = 'rgba(12,16,24,.62)'; g.lineWidth = .9; g.stroke(p); } } g.restore(); } }
}
var CACHE = new Map(), BYTES = 0, CAP = 28e6, stat = { bakes: 0, draws: 0 };
function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function keep(key, make) { var s = CACHE.get(key); if (s) { CACHE.delete(key); CACHE.set(key, s); return s; } s = make(); s.by = s.c.width * s.c.height * 4; BYTES += s.by; CACHE.set(key, s); CACHE.forEach(function (v, k) { if (BYTES > CAP && v !== s) { BYTES -= v.by; v.c.width = v.c.height = 0; CACHE.delete(k); } }); return s; }
/* k = 화면 px / 그림 1칸(기기 배율 포함). 1.25배 단으로 구워 두고 그 사이는 늘이거나 줄여 그린다 */
function bake(id, mode, k, fr, walk) { var b = BOX[mode], n = Math.ceil(Math.log(Math.max(.15, k)) / Math.log(1.25)), q = Math.pow(1.25, n); return keep([id, mode, n, fr, walk].join('|'), function () { stat.bakes++; var c = canvas(Math.ceil(b[2] * q), Math.ceil(b[3] * q)), g = c.getContext('2d'); g.setTransform(q, 0, 0, q, -b[0] * q, -b[1] * q); paint(g, compose(id, mode), pal(byId[id]), fr / FR, walk, fr / FR); return { c: c, q: q }; }); }
/* 걷는 몸의 위아래와 앞뒤 기울기. 시각과 걸음만으로 정해지므로 되감아도 같다 */
var GAIT = { foot: { up: 1.5, tilt: .020, len: 30, hz: [.75, 1.5] }, horse: { up: 2.5, tilt: .036, len: 62, hz: [.7, 1.35] }, elephant: { up: 1.2, tilt: .014, len: 70, hz: [.4, .7] }, litter: { up: .9, tilt: .008, len: 34, hz: [.7, 1.2] }, ship: {}, vehicle: {}, plane: {} };
function gait(k, ph, walk, t, seed) { var G = GAIT[k] || GAIT.foot; if (k === 'ship') return { up: .9 * Math.sin(t * 1.382 + seed * 6.28), tilt: .016 * Math.sin(t * 1.13 + seed * 9.1) }; if (k === 'plane') return { up: 1.1 * Math.sin(t * 1.2 + seed * 6.28), tilt: .012 * Math.sin(t * .9 + seed * 5) }; if (k === 'vehicle') return { up: 0, tilt: 0 }; return { up: G.up * walk * (1 - Math.cos(ph * 12.5664)) / 2, tilt: G.tilt * walk * Math.sin(ph * 6.2832 + .6) }; }
function kindOf(c, mode) { return mode === 'ride' && c.m ? P.MOUNT[c.m].k : c.kind === 'pin' ? 'pin' : 'foot'; }

/* 한 장만 그리기. x, y = 발밑(화면 px), h = 발에서 머리끝까지의 높이 px */
function draw(g, id, o) { var c = byId[id]; if (!c) return; o = o || {}; var mode = c.kind === 'pin' ? 'pin' : o.mode === 'foot' || !c.m ? 'foot' : 'ride', k = (o.h || 44) / (c.kind === 'pin' ? TALL.pin : TALL.foot), px = o.px || 1, ph = o.phase || 0, walk = o.walk == null ? 1 : o.walk, t = o.t || 0, kd = kindOf(c, mode), G = kd === 'pin' ? { up: 0, tilt: 0 } : gait(kd, ph, walk, t, o.seed || 0), cyc = !walk || /ship|vehicle|plane/.test(kd), fr = kd === 'pin' || o.still ? 0 : cyc ? Math.floor((t / 2.6 + (o.seed || 0)) % 1 * FR) : Math.floor((ph % 1 + 1) % 1 * FR), S = bake(id, mode, k * px, fr, cyc ? 0 : 1), b = BOX[mode], a = AT[mode];
  g.save(); g.globalAlpha *= o.alpha == null ? 1 : o.alpha; g.translate(o.x, o.y); if (kd !== 'pin' && o.shadow !== false) { var at = c.at, w = mode === 'ride' ? 30 : 15; g.fillStyle = at === 'sea' && mode === 'ride' ? 'rgba(190,225,240,.20)' : 'rgba(4,7,12,.42)'; g.beginPath(); g.ellipse(0, 0, w * k, w * k * .24, 0, 0, 6.3); g.fill(); if (o.team) { g.strokeStyle = o.team; g.lineWidth = 1.6; g.stroke(); } }
  g.translate(0, -G.up * k); g.rotate(G.tilt * (o.face < 0 ? -1 : 1)); g.scale(k * (o.face < 0 ? -1 : 1) * (o.turn || 1), k); g.drawImage(S.c, b[0] - a[0], b[1] - a[1], S.c.width / S.q, S.c.height / S.q); stat.draws++; g.restore(); }

/* ═ 이름표 ═ 글자를 비트맵으로 구워 소수점 자리에 그린다(글자를 매번 다시 놓으면 한 획씩 튄다) */
var FONT = ['"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif', '"Pretendard Variable",Pretendard,-apple-system,"Segoe UI","Noto Sans",sans-serif', '"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",sans-serif', '"PingFang TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif', '"PingFang SC","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif'], MC = null;
function label(txt, l, px, size, color) { return keep(['T', txt, l, px, size, color].join('|'), function () { var f = '700 ' + size + 'px ' + FONT[l], m = MC || (MC = canvas(1, 1).getContext('2d')); m.font = f; var w = Math.ceil(m.measureText(txt).width) + 8, h = Math.ceil(size * 1.5) + 2, c = canvas(Math.ceil(w * px), Math.ceil(h * px)), g = c.getContext('2d'); c.lang = LG[l]; g.scale(px, px); g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,10,18,.92)'; g.lineWidth = 3.6; g.strokeText(txt, w / 2, h / 2); g.fillStyle = color; g.fillText(txt, w / 2, h / 2); return { c: c, w: w, h: h }; }); }

/* ═ 층 ═ 지도가 매 장면 자리를 넘기면 떨림·크기·좌우·이름표를 맡는다 */
function Layer(o) { o = o || {}; this.lang = li(o.lang); this.px = Math.min(o.px || R.devicePixelRatio || 1, 2); this.calm = o.calm != null ? o.calm : !!(R.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); this.surface = o.surface || null; this.apart = o.apart === undefined ? function () { return true; } : o.apart; this.font = o.font || 12; this.blocks = []; this.U = new Map(); this.t = 0; }
Layer.prototype.setLang = function (l) { l = li(l); if (l !== this.lang) { this.lang = l; } };
/* list: [{key, id, x, y, h?, mode?, hx? 나아가는 쪽, moving?, on? 보일지, label?, rank?, team?}] · dt 초 */
Layer.prototype.update = function (list, dt) {
  var self = this, now = new Set(); dt = cl(dt || 0, 0, .05); self.t += dt;
  var MX = [], MY = [], pan = [0, 0]; list.forEach(function (i) { var u = self.U.get(i.key || i.id); if (u && u.id === i.id) { MX.push(i.x - u.px); MY.push(i.y - u.py); } }); if (MX.length > 2) { var num = function (a, b) { return a - b; }; MX.sort(num); MY.sort(num); pan = [MX[MX.length >> 1], MY[MY.length >> 1]]; if (Math.hypot(pan[0], pan[1]) < 2) pan = [0, 0]; }
  list.forEach(function (i, n) { var c = byId[i.id]; if (!c) return; var key = i.key || i.id, u = self.U.get(key), want = i.h || (c.kind === 'pin' ? 40 : 46); now.add(key);
    if (!u || u.id !== i.id) { u = { id: i.id, c: c, x: i.x, y: i.y, vx: 0, vy: 0, px: i.x, py: i.y, h: want, face: i.hx < 0 ? -1 : 1, turn: 1, flip: 0, hold: 0, a: 0, ph: (n * .37) % 1, walk: 0, ax: 0, lx: 0, ly: 8, la: 0, slot: 0, next: 0, seed: (n * .618) % 1, born: self.t }; self.U.set(key, u); }
    u.i = i; u.mode = c.kind === 'pin' ? 'pin' : i.mode === 'foot' || !c.m ? 'foot' : 'ride'; u.kd = kindOf(c, u.mode); u.rank = i.rank == null ? n : i.rank; var ox = u.x, oy = u.y;
    /* 자리: 등속이면 늦지 않는 예측 거르개. 지도를 끌 때는 모두가 함께 움직인 만큼(pan)을 먼저 옮겨 땅에서 미끄러지지 않는다. 핀은 좌표 그대로 */
    if (c.kind === 'pin' || i.exact || !dt || Math.hypot(i.x - u.x - pan[0], i.y - u.y - pan[1]) > 60) { u.x = i.x; u.y = i.y; u.vx = u.vy = 0; } else { u.x += pan[0]; u.y += pan[1]; if (i.hx != null && i.hx * u.ohx < 0) u.vx = -u.vx; var k2 = Math.min(dt * 60, 2), qx = u.x + u.vx * dt, qy = u.y + u.vy * dt, ex = i.x - qx, ey = i.y - qy, e = Math.hypot(ex, ey), f2 = cl((e - 1) / 3, 0, 1), g1 = Math.min(.5, (.08 + .12 * f2) * k2), h1 = (.003 + .017 * f2) * k2 * 60; u.x = qx + ex * g1; u.y = qy + ey * g1; u.vx += ex * h1; u.vy += ey * h1; ex = i.x - u.x; ey = i.y - u.y; e = Math.hypot(ex, ey); if (e > 3) { u.x += ex * (1 - 3 / e) * .5; u.y += ey * (1 - 3 / e) * .5; } } u.px = i.x; u.py = i.y; u.ohx = i.hx || 0;
    /* 좌우: 확실히 돌아섰을 때만, 한 번 돌면 .5초는 그대로 */
    var hx = i.hx != null ? i.hx : Math.abs(u.vx) > 4 ? u.vx : 0, dir = hx > .18 ? 1 : hx < -.18 ? -1 : 0, tr = 1; u.hold = Math.max(0, u.hold - dt); if (dir && dir !== u.face && !u.flip && !u.hold) u.flip = 1;
    if (u.flip) { if (self.calm) { u.face = -u.face; u.flip = 0; } else { tr = u.turn; if (u.flip === 1) { u.turn = Math.max(.62, u.turn * .9); if (u.turn <= .62) { u.face = -u.face; u.flip = 2; } } else { u.turn = Math.min(1, u.turn / .9); if (u.turn >= 1) { u.flip = 0; u.hold = .5; } } tr = u.turn / tr; } }
    /* 크기: 부드럽게 따라가되 한 장에 12% 이하, 돌아서는 동안은 2% 이하 */
    var to = u.h * Math.exp(Math.log(want / u.h) * (1 - Math.exp(-dt * 9))), cap = u.flip || tr !== 1 ? 1.02 : MAXR; u.h = cl(to, u.h / cap, u.h * cap); if (Math.abs(u.h - want) < .02) u.h = want;
    /* 걸음: 나아간 거리로 밟되 너무 빠르거나 느리지 않게 */
    var mv = i.moving != null ? i.moving : Math.hypot(u.vx, u.vy) > 3, G = GAIT[u.kd]; u.mv = mv; if (self.calm) mv = false; u.walk += cl((mv ? 1 : 0) - u.walk, -dt * 4, dt * 4); if (G && G.len && u.walk > 0) { var k = u.h / TALL.foot, sp = Math.hypot(u.vx, u.vy) / (G.len * k); u.ph = (u.ph + dt * cl(sp, G.hz[0], G.hz[1])) % 1; }
    /* 땅의 장수는 땅에서만, 배는 바다에서만 */
    var ok = i.on !== false; if (ok && self.surface && c.kind === 'commander' && c.at !== 'air') { var w = self.surface(i.x, i.y), need = u.mode === 'ride' ? c.at : 'land'; if (w && w !== need) ok = false; } u.ok = ok; });
  self.U.forEach(function (u, k) { if (!now.has(k)) u.ok = false; });
  /* 맞붙은 장수: 서로 포개지지 않게 좌우로 비켜선다. 몸 크기의 .9배까지, 1초에 걸쳐 미끄러지고, 땅과 바다를 넘지 않는다 */
  var C = []; self.U.forEach(function (u) { if (u.c.kind === 'commander' && u.ok && self.apart) { u.to = 0; C.push(u); } else u.to = 0; }); C.sort(function (a, b) { return a.x - b.x || a.rank - b.rank; });
  for (var n1 = 0; n1 < C.length; n1++) for (var n2 = n1 + 1; n2 < C.length; n2++) { var c1 = C[n1], c2 = C[n2], rw = function (u) { return u.h * (u.mode === 'ride' ? .62 : .46); }, gap = rw(c1) + rw(c2) - Math.abs(c2.x - c1.x); if (gap > 0 && Math.abs(c2.y - c1.y) < (c1.h + c2.h) * .34) { c1.to -= gap / 2; c2.to += gap / 2; } }
  /* 핀 위에 멈춰 선 장수는 핀을 가리지 않게 옆으로 */
  C.forEach(function (u) { if (!u.mv && !u.to) self.U.forEach(function (q) { if (q.c.kind !== 'pin' || q.a < .5) return; var dx = u.x - q.x, gap = u.h * .5 + q.h * .36 - Math.abs(dx); if (gap > 0 && Math.abs(u.y - q.y) < q.h * .7) u.to = dx < 0 ? -gap : gap; }); });
  self.U.forEach(function (u) { var m = u.h * .9, to = cl(u.to, -m, m); if (to && !self.apart(u.x + to, u.y, u.c.at)) to = self.apart(u.x - to, u.y, u.c.at) ? -to : 0; var d = to - u.ax; u.ax += cl(d * (1 - Math.exp(-dt * 3)), -40 * dt, 40 * dt); });
  /* 겹침: 차례가 앞선 것이 먼저. 핀은 한 자리에 둘을 세우지 않는다 */
  var A = []; self.U.forEach(function (u) { A.push(u); }); A.sort(function (a, b) { return a.rank - b.rank; }); var pins = [];
  A.forEach(function (u) { u.show = u.ok; if (u.ok && u.c.kind === 'pin') { var need = u.h * (u.a > .5 ? .42 : .62); if (pins.some(function (q) { return Math.hypot(q.x - u.x, q.y - u.y) < need; })) u.show = false; else pins.push(u); } var f = self.calm ? 1 : dt / .3; u.a = cl(u.a + (u.show ? f : -f), 0, 1); });
  /* 이름표 자리: 아래 → 위 → 오른쪽 → 왼쪽. 지금 자리가 비어 있으면 그대로 둔다 */
  var B = self.blocks.map(function (b) { return b.slice(); }); A.forEach(function (u) { if (!u.show) return; var k = u.h / TALL[u.c.kind === 'pin' ? 'pin' : 'foot'], w = (u.c.kind === 'pin' ? 15 : 13) * k; u.bb = [u.x + u.ax - w, u.y - u.h * .8, u.x + u.ax + w, u.y - 2]; B.push(u.bb); });
  A.forEach(function (u) { var want = u.show && u.i.label !== false; if (want) { var T = label(name(u.c, self.lang), self.lang, self.px, self.font, u.c.kind === 'pin' ? '#f0d48f' : '#f7f1e2'), up = u.h * (u.mode === 'ride' ? 1.36 : 1.06) + T.h / 2, sd = T.w / 2 + u.h * (u.mode === 'ride' ? .62 : .46), S = [[0, T.h / 2 + 3], [0, -up], [sd, -u.h * .4], [-sd, -u.h * .4]]; u.T = T; var hit = function (s, pad) { var x0 = u.x + u.ax + S[s][0] - T.w / 2 + 3 - pad, y0 = u.y + S[s][1] - T.h / 2 + 2 - pad, x1 = x0 + T.w - 6 + 2 * pad, y1 = y0 + T.h - 4 + 2 * pad; return B.some(function (b) { return b !== u.bb && b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0; }) ? null : [x0, y0, x1, y1]; }; var s = u.slot, r = hit(s, u.la > 0 ? -1.5 : 1); if (!r) for (var j = 0; j < 4; j++) if ((r = hit(j, 1))) { s = j; break; }
        if (!r) want = false; else { B.push(r); if (s !== u.slot) { if (u.la <= 0) { u.slot = s; u.lx = S[s][0]; u.ly = S[s][1]; } else want = false; } if (u.la <= 0) { u.lx = S[u.slot][0]; u.ly = S[u.slot][1]; } else { var dx = S[u.slot][0] - u.lx, dy = S[u.slot][1] - u.ly, d = Math.hypot(dx, dy), q = d > .45 ? .45 / d : 1; if (d > 14) want = false; else { u.lx += dx * q; u.ly += dy * q; } } } }
    var f = self.calm ? 1 : dt / .18; u.la = cl(u.la + (want ? f : -f), 0, 1); });
  self.U.forEach(function (u, k) { if (!now.has(k) && u.a <= 0) self.U.delete(k); }); self.order = A.filter(function (u) { return u.a > 0; }).sort(function (a, b) { return (a.c.kind === 'pin' ? 0 : 1) - (b.c.kind === 'pin' ? 0 : 1) || a.y - b.y || a.rank - b.rank; }); return self;
};
Layer.prototype.draw = function (g) { var self = this; (self.order || []).forEach(function (u) { draw(g, u.id, { x: u.x + u.ax, y: u.y, h: u.h, mode: u.mode, face: u.face, turn: u.turn, phase: u.ph, walk: self.calm ? 0 : u.walk > .5 ? 1 : 0, t: self.calm ? 0 : self.t, seed: u.seed, alpha: u.a, team: u.i.team, px: self.px, still: self.calm }); }); (self.order || []).forEach(function (u) { if (u.la > 0 && u.T) { g.save(); g.globalAlpha *= u.la * u.a; g.drawImage(u.T.c, u.x + u.ax + u.lx - u.T.w / 2, u.y + u.ly - u.T.h / 2, u.T.w, u.T.h); g.restore(); } }); };
Layer.prototype.hit = function (x, y) { var o = this.order || []; for (var i = o.length; i--;) { var u = o[i], r = Math.max(22, u.h * .5); if (Math.abs(x - u.x - u.ax) < r && y > u.y - u.h * 1.1 - 4 && y < u.y + 12) return u.id; } return null; };
/* 검사와 시연이 읽는 값: 지금 그리는 자리와 크기 */
Layer.prototype.probe = function () { var o = {}; this.U.forEach(function (u, k) { o[k] = { x: u.x + u.ax, y: u.y, ax: u.ax, lx: u.x + u.ax + u.lx, ly: u.y + u.ly, la: u.la, a: u.a, h: u.h, w: u.h * u.turn, face: u.face, slot: u.slot, up: u.kd === 'pin' ? 0 : gait(u.kd, u.ph, u.walk > .5 ? 1 : 0, 0, u.seed).up * u.h / TALL.foot }; }); return o; };
function name(c, l) { c = typeof c === 'string' ? byId[c] : c; return c.n[typeof l === 'number' ? l : li(l)]; }

/* ═ SVG ═ 문서 안에 바로 넣는 그림. 움직임은 <style> 한 벌(C2D.css)로 */
function svg(id, o) { o = o || {}; var c = byId[id], mode = c.kind === 'pin' ? 'pin' : o.mode === 'foot' || !c.m ? 'foot' : 'ride', b = BOX[mode], O = compose(c, mode), pl = pal(c), cid = 'c2' + id + mode + (svg.n = (svg.n || 0) + 1), clips = [], k = kindOf(c, mode);
  var body = O.map(function (q) { var x = q.x || 0, y = q.y || 0, cls = { leg: q.s > 0 ? 'c2-l' : 'c2-r', flag: 'c2-f', cape: 'c2-c', arm: 'c2-a' }[q.g] || '', A = q.at ? ' style="transform-origin:' + (q.at[0] - x) + 'px ' + q.at[1] + 'px"' : ''; var ps = q.L.map(function (l, j) { var s = '<path fill="' + (pl[l[0]] || l[0]) + '" d="' + l[1] + '"'; if (l[2]) { var n = clips.indexOf(l[2]); if (n < 0) n = clips.push(l[2]) - 1; s += ' clip-path="url(#' + cid + n + ')" stroke="none"'; } if (q.g === 'mleg') { var m = /^M([-\d.]+) ([-\d.]+)/.exec(l[1]); s += ' class="' + ((j ? -q.s : q.s) > 0 ? 'c2-l' : 'c2-r') + '" style="transform-origin:' + (+m[1] + 4) + 'px ' + m[2] + 'px"'; } return s + '/>'; }).join(''); return '<g' + (x || y ? ' transform="translate(' + x + ' ' + y + ')"' : '') + '><g' + (cls ? ' class="' + cls + '"' : '') + A + '>' + ps + '</g></g>'; }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" class="c2 c2-k-' + k + (o.walk === false ? '' : ' c2-go') + '" viewBox="' + b.join(' ') + '"' + (o.label === false ? ' aria-hidden="true"' : ' role="img" aria-label="' + name(c, o.lang || 'ko').replace(/"/g, '&quot;') + '"') + '>' + (clips.length ? '<defs>' + clips.map(function (d, n) { return '<clipPath id="' + cid + n + '"><path d="' + d + '"/></clipPath>'; }).join('') + '</defs>' : '') + '<g' + (o.face < 0 ? ' transform="translate(64 0) scale(-1 1)"' : '') + '><g class="c2-b"><g stroke="' + LINE + '" stroke-width="4.2" stroke-linejoin="round">' + body + '</g><g>' + body + '</g></g></g></svg>'; }
var CSS = '.c2{display:block;overflow:visible}.c2-go.c2-k-foot .c2-b{animation:c2bf .5s ease-in-out infinite}.c2-go.c2-k-horse .c2-b{animation:c2bh .46s ease-in-out infinite}.c2-go.c2-k-elephant .c2-b,.c2-go.c2-k-litter .c2-b{animation:c2bf .9s ease-in-out infinite}.c2-go.c2-k-ship .c2-b,.c2-go.c2-k-plane .c2-b{transform-origin:32px 60px;animation:c2bs 4.5s ease-in-out infinite}.c2-go .c2-l{animation:c2l 1s ease-in-out infinite}.c2-go .c2-r{animation:c2l 1s ease-in-out -.5s infinite}.c2-go.c2-k-elephant .c2-l,.c2-go.c2-k-elephant .c2-r{animation-duration:1.8s}.c2-go .c2-f{animation:c2f 1.6s ease-in-out infinite}.c2-go .c2-c{animation:c2c 1.3s ease-in-out infinite}@keyframes c2bf{50%{transform:translateY(-1.5px)}}@keyframes c2bh{50%{transform:translateY(-2.5px)}}@keyframes c2bs{0%,100%{transform:rotate(-.9deg)}50%{transform:translateY(-.9px) rotate(.9deg)}}@keyframes c2l{0%,100%{transform:rotate(19deg)}50%{transform:rotate(-19deg)}}@keyframes c2f{0%,100%{transform:skewY(-3.5deg)}50%{transform:skewY(3.5deg)}}@keyframes c2c{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(4deg)}}@media(prefers-reduced-motion:reduce){.c2 *{animation:none!important}}';

R.C2D = { V: '1.0.0', LANGS: LG, data: DATA, get: function (id) { return byId[id]; }, name: name, compose: compose, pal: pal, draw: draw, layer: function (o) { return new Layer(o); }, svg: svg, css: CSS, gait: gait, stat: stat, cache: function () { return { n: CACHE.size, bytes: BYTES }; }, clear: function () { CACHE.forEach(function (v) { v.c.width = 0; }); CACHE.clear(); BYTES = 0; }, flagLayers: flagLayers, BOX: BOX, TALL: TALL, FR: FR };
})(typeof window === 'undefined' ? globalThis : window);
