/* USAN_RUINS v1.0.0 (2027-01-02) · 함락된 도시의 폐허와 연기 (전 지도 · One Earth · 새 편 공용)
   쓰는 법: 지도는 monuments.js 보다 먼저, One Earth 는 models.js 와 app.js 사이에
     <script src="assets/usan-world/ruins.js?v=1.0.0" defer></script> 한 줄. 그다음은 자료만 적는다. 편마다 코드를 고치지 않는다.

   자료(usannote.fall/1): 지도 episode.json 의 핀, One Earth items.json 의 항목에 "fall"(또는 "conquered")을 적는다. 모두 생략할 수 있다.
     "fall": true                                     핀의 좌표와 연도에 연기만
     "fall": { "ruin": "jupiter-temple", "hurt": .6, "smoke": .8, "ll": [12.48, 41.89], "y": 455, "at": 81, "life": 14 }
       ruin   유적 모형 이름. 그 모형이 그을리고 무너진다. true 면 그 자리에 이미 서 있는 모형을 쓴다. 없으면 연기만
       hurt   무너지는 정도 0~1(기본 .5). 0 이면 그을음만
       smoke  연기의 짙기 0~1(기본 .8)      ll · y  핀과 자리나 해가 다를 때만
       at     장면의 몇 % 에서 함락되는가(없으면 그 핀을 설명하는 동안의 가운데)     life  1배속에서 되살아날 때까지 걸리는 초(기본 14)

   · 모든 그림은 '함락된 뒤 흐른 재생 시간(age)' 하나로만 정해진다. 벽시계와 난수를 쓰지 않으므로 같은 age 는 언제나 같은 그림이다.
     그래서 배속(1~4배)은 그대로 따라가고, 되감으면 연기가 거꾸로 빨려 들어가며 무너진 모형이 다시 선다. 멈추면 그리기도 멈춘다
   · 차례: 함락 → 그을음과 붕괴 → 연기와 잿가루 → 옅어짐 → 평화. 장면이 먼저 끝나면 남은 시간에 맞춰 줄인다
   · 단계: high(큰 화면) · mid(휴대폰) · low(절약 화질, 데이터 절약, 초당 28장 아래로 느려진 기기: 연기 8덩이, 잿가루 없음, 초당 15장, 배율 1.0)
   · 도시마다 작은 그림판 하나(약 130×150)만 쓴다. 지도의 WebGL 은 건드리지 않는다
   · ?ruins=0 이면 끈다(전후 비교), ?ruins=low|mid|high 는 단계를 고정한다(검사용)
   새 화면에 붙이기: USAN_RUINS.mount({ host, before, falls, clock, project, tier, model }). 뜻은 mount 의 머리글에 있다 */
(function (root) {
  'use strict';
  var V = '1.0.0', D = root.document, QS = D ? (/[?&]ruins=(\w+)/.exec(root.location.search) || [])[1] : '', LIFE = 14, MIN = 5;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ss(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function rnd(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  /* ───── 셈 ───── 화면 없이도 부를 수 있다(node 검사) ───── */
  /* 자료 한 칸 → 규격에 맞춘 값. base: { id, ll, y } */
  function norm(f, base) {
    if (!f) return null; if (f === true || typeof f === 'number') f = {}; var ll = f.ll || base.ll; if (!ll || !isFinite(ll[0]) || !isFinite(ll[1])) return null;
    return { id: base.id, ll: [+ll[0], +ll[1]], y: f.y !== undefined ? f.y : base.y, ruin: f.ruin || '', hurt: f.ruin ? clamp(f.hurt === undefined ? .5 : +f.hurt, 0, 1) : 0, smoke: clamp(f.smoke === undefined ? .8 : +f.smoke, 0, 1), at: f.at, life: +f.life || LIFE };
  }
  function fallOf(o) { return o && (o.fall || o.conquered); }
  /* age: 함락된 뒤 흐른 재생 시간(초), T: 되살아날 때까지의 시간 */
  function env(age, T) {
    if (!(age > 0) || age >= T) return { phase: age >= T ? 'peace' : 'before', fire: 0, ruin: 0, soot: 0 }; var k = age / T;
    return { phase: k < .09 ? 'fall' : k < .52 ? 'ruin' : 'rebuild', fire: ss(0, .05, k) * (1 - ss(.38, .74, k)), ruin: ss(.01, .09, k) * (1 - ss(.55, .9, k)), soot: ss(0, .07, k) * (1 - ss(.6, .96, k)) };
  }
  /* 연기 한 덩이: 태어난 때의 짙기를 지니고 올라가므로, 불이 꺼진 뒤에도 마지막 연기가 마저 흩어진다 */
  function puffs(age, T, n, out) {
    out = out || []; out.length = 0; for (var i = 0; i < n; i++) { var life = T * (.17 + .09 * rnd(i + 1)), x = (age - life * (i / n)) / life; if (x < 0) continue; var gen = Math.floor(x), l = x - gen, b = age - l * life, e = env(b < 1e-4 ? 1e-4 : b, T).fire; if (e < .01) continue; var s = i * 7.3 + gen * 3.1;
      out.push({ x: (rnd(s) - .5) * .30 * (1 - .4 * l) + .58 * Math.pow(l, 1.4) * (.7 + .5 * rnd(s + 2)) + .045 * Math.sin(l * 8 + s), y: Math.pow(l, .9) * (.74 + .26 * rnd(s + 4)), r: .085 + .21 * l + .045 * rnd(s + 5), a: e * ss(0, .09, l) * Math.pow(1 - l, 1.1), t: (i + gen) % 3, rot: s + l * 1.4, dark: 1 - ss(.05, .5, l) }); }
    return out;
  }
  /* 잿가루: 솟았다가 바람을 타고 내려앉는다. 처음에는 몇 낱이 붉다 */
  function ashes(age, T, n, out) {
    out = out || []; out.length = 0; for (var i = 0; i < n; i++) { var life = T * (.16 + .12 * rnd(i + 51)), x = (age - life * (i / n)) / life; if (x < 0) continue; var gen = Math.floor(x), l = x - gen, b = age - l * life, e = env(b < 1e-4 ? 1e-4 : b, T).fire; if (e < .02) continue; var s = i * 5.7 + gen * 2.3 + 90;
      out.push({ x: (rnd(s) - .5) * .5 + l * (.3 + .5 * rnd(s + 1)) + .04 * Math.sin(l * 12 + s), y: (1.5 + rnd(s + 2)) * l * (1.15 - l) + .04, a: e * ss(0, .1, l) * (1 - ss(.7, 1, l)), red: rnd(s + 3) > .62 ? 1 - ss(.05, .45, l) : 0, z: .8 + rnd(s + 4) * .8 }); }
    return out;
  }
  /* 같은 도시에서 이어진 함락은 짙은 쪽을 따른다 */
  var api = { version: V, norm: norm, fallOf: fallOf, env: env, puffs: puffs, ashes: ashes, MIN: MIN, LIFE: LIFE };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (!D || root.USAN_RUINS) return; root.USAN_RUINS = api; api.off = QS === '0' || QS === 'off'; if (api.off) return;

  /* ───── 단계 ───── */
  var TIER = { high: { puff: 30, ash: 18, dpr: 1.5, gap: 0 }, mid: { puff: 16, ash: 10, dpr: 1.5, gap: 30 }, low: { puff: 8, ash: 0, dpr: 1, gap: 62 } }, slow = false, calm = false;
  try { calm = root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function tier(ask) {
    if (TIER[QS]) return QS; var c = root.navigator && navigator.connection; if (slow || c && c.saveData || root.USHELL && USHELL.eco || ask === 'low') return 'low';
    return ask || (Math.min(innerWidth, innerHeight) < 600 ? 'mid' : 'high');
  }

  /* ───── 그리기 ───── 연기 그림 여섯 장(모양 3 × 짙은 것·옅은 것)은 처음 한 번만 만든다 */
  var SP = null;
  function sprites() {
    if (SP) return SP; SP = [[], []]; [[74, 66, 60], [184, 177, 168]].forEach(function (c, k) { for (var t = 0; t < 3; t++) { var s = D.createElement('canvas'), x = s.getContext('2d'); s.width = s.height = 64;
      for (var i = 0; i < 13; i++) { var a = i * 2.4 + t, d = i ? 6 + 13 * rnd(i + t * 11) : 0, r = 7 + 8 * rnd(i * 3 + t * 5), g = x.createRadialGradient(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 0, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r); g.addColorStop(0, 'rgba(' + c + ',.5)'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } SP[k].push(s); } });
    return SP;
  }
  var P = [], A = [], W = 136, H = 150, FX = 52, FY = 126;   /* 그림판의 크기와 도시가 놓이는 점(CSS px) */
  function paint(c, x, f, age, T, q, k) {
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); var e = env(age, T), U = 78; if (e.phase === 'before' || e.phase === 'peace') return 0;
    /* 그을린 땅. 옅은 연기만 적은 도시(smoke .5 아래)에는 없다 */
    var burn = e.soot * ss(.45, .85, f.smoke); if (burn > .01) { x.save(); x.translate(FX, FY); x.scale(1, .5); var g = x.createRadialGradient(0, 0, 2, 0, 0, 27); g.addColorStop(0, 'rgba(14,11,10,' + (.62 * burn).toFixed(3) + ')'); g.addColorStop(.55, 'rgba(18,14,12,' + (.36 * burn).toFixed(3) + ')'); g.addColorStop(1, 'rgba(18,14,12,0)'); x.fillStyle = g; x.fillRect(-28, -28, 56, 56); x.restore(); }
    var s = sprites(), n = 1, L = puffs(calm ? T * .3 : age, T, q.puff, P), gain = f.smoke * (q.puff < 10 ? 1.1 : .86), fade = calm ? e.fire : 1;
    L.forEach(function (p) { var r = p.r * U, px = FX + p.x * U * .8, py = FY - 4 - p.y * 104, a = clamp(p.a * gain * fade, 0, 1); if (a < .012) return; x.globalAlpha = a; x.setTransform(k * Math.cos(p.rot), k * Math.sin(p.rot), -k * Math.sin(p.rot), k * Math.cos(p.rot), px * k, py * k); x.drawImage(s[p.dark > .5 ? 0 : 1][p.t], -r, -r, r * 2, r * 2); n++; });
    x.setTransform(k, 0, 0, k, 0, 0);
    if (q.ash && !calm) ashes(age, T, q.ash, A).forEach(function (p) { x.globalAlpha = clamp(p.a * (.3 + .6 * f.smoke), 0, 1); x.fillStyle = p.red > .25 ? '#e88a4a' : '#cfc7bb'; x.fillRect(FX + p.x * U, FY - 6 - p.y * 74, p.z, p.z); n++; });
    x.globalAlpha = 1; return n;
  }

  /* ───── 붙이기 ─────
     o.host      그림판을 넣을 요소   o.before  이 요소 앞(아래층)에 넣는다. 이름표가 연기에 가리지 않게 한다
     o.falls()   지금 장면의 함락 [{ …norm 의 값, t0, T }]. 함락된 때와 되살아나는 데 걸리는 시간(재생 시간 초)
     o.clock()   지금 재생 시간(초). 쉬는 동안(탐험, 여행 모드, 재생이 끝난 뒤)에는 null
     o.project(ll) → { x, y, s(1 = 보통 크기), f(보이는 쪽인가) }      o.tier() → 'high' | 'mid' | 'low' | ''
     o.model(list)  모형에 줄 값이 바뀔 때마다 [{ f, soot, hurt }] */
  function mount(o) {
    var live = {}, rest = 0, last = 0, pace = 16, seen = 0, said = '', S = { draws: 0, ops: 0, ms: 0, n: 0, tier: '' }, avg = 0;
    function cell(f) { var c = D.createElement('canvas'); c.className = 'usan-ruin'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none;transform-origin:0 0;visibility:hidden'; o.host.insertBefore(c, o.before || null); return live[f.id] = { c: c, x: c.getContext('2d'), age: -1, at: 0, k: 0, tr: '', vis: false }; }
    function drop(id) { live[id].c.remove(); delete live[id]; }
    function step(now) {
      if (D.hidden) return 400; var t = o.clock(), F = t === null ? [] : o.falls(), on = {}, M = [], T0 = tier(o.tier && o.tier()), q = TIER[T0]; S.tier = T0;
      F.forEach(function (f) {
        var age = t - f.t0, e = env(age, f.T); if (e.phase === 'before' || e.phase === 'peace') return; if (f.ruin) M.push({ f: f, soot: e.soot, hurt: e.ruin * f.hurt });
        var p = o.project(f.ll), L = live[f.id] || cell(f), show = !!(p && p.f); on[f.id] = 1;
        if (show !== L.vis) { L.vis = show; L.c.style.visibility = show ? 'visible' : 'hidden'; } if (!show) return;
        var tr = 'translate(' + (p.x - FX * p.s).toFixed(1) + 'px,' + (p.y - FY * p.s).toFixed(1) + 'px) scale(' + p.s.toFixed(3) + ')'; if (tr !== L.tr) L.c.style.transform = L.tr = tr;
        var k = Math.min(root.devicePixelRatio || 1, q.dpr); if (k !== L.k) { L.k = k; L.c.width = Math.round(W * k); L.c.height = Math.round(H * k); L.age = -1; }
        if (Math.abs(age - L.age) < 1e-4 || q.gap && now - L.at < q.gap && Math.abs(age - L.age) < .6) return;   /* 멈춰 있으면 그리지 않는다. 크게 건너뛰면 바로 그린다 */
        var a = performance.now(); S.ops = paint(L.c, L.x, f, age, f.T, q, k); L.age = age; L.at = now; a = performance.now() - a; S.draws++; S.ms += a; avg = avg * .95 + a * .05; if (S.draws > 40 && avg > 4 && !slow && !TIER[QS]) slow = true;
      });
      for (var id in live) if (!on[id]) drop(id); S.n = Object.keys(live).length;
      /* 연기가 피는 동안 화면이 초당 28장 아래로 느려지면 LOW 로 내린다. 되올리지 않아 오락가락하지 않는다 */
      if (S.n) { if (last) { pace += (Math.min(200, now - last) - pace) * .04; if (++seen > 60 && pace > 36 && !TIER[QS]) slow = true; } last = now; } else last = 0;
      var key = M.map(function (m) { return m.f.id + m.soot.toFixed(2) + m.hurt.toFixed(2); }).join(); if (key !== said) { said = key; if (o.model) o.model(M); }
      return F.length ? 0 : 250;
    }
    function loop(now) { if (now >= rest) { var w = 250; try { w = step(now); } catch (e) { if (root.console) console.warn('[ruins]', e); w = 2000; } rest = w ? now + w : 0; if (w) return void setTimeout(function () { requestAnimationFrame(loop); }, w); } requestAnimationFrame(loop); }
    requestAnimationFrame(loop); S.live = live; return S;
  }
  api.mount = mount; api.tier = tier; var run = api.run = [];
  api.state = function () { return run.map(function (r) { var t = r.o.clock(), F = t === null ? [] : r.o.falls(); return { kind: r.kind, clock: t, tier: r.s.tier, draws: r.s.draws, ops: r.s.ops, ms: r.s.draws ? +(r.s.ms / r.s.draws).toFixed(3) : 0, live: r.s.n, falls: F.map(function (f) { var e = env(t - f.t0, f.T); return { id: f.id, t0: +f.t0.toFixed(2), T: +f.T.toFixed(2), age: +(t - f.t0).toFixed(3), phase: e.phase, smoke: +(e.fire * f.smoke).toFixed(3), soot: +e.soot.toFixed(3), ruin: +(e.ruin * f.hurt).toFixed(3) }; }) }; }); };

  /* ═════ 지도(core-v3.js) ═════ 핀의 fall 을 읽는다. 시계는 단계 재생의 진행률이나 해설의 currentTime 이다 */
  var HURT = {};
  /* 유적 모형은 monuments-gl.js 가 그린 그림 위에 덧칠한다: 들쭉날쭉하게 허물고 그을린다. 모형 파일과 렌더러는 그대로다 */
  var TOP = {};
  /* 모형의 지붕선. 크기가 바뀔 때 한 번만 읽는다 */
  function roof(x, id, w, t) { var k = id + w, q = TOP[k]; if (q) return q; var d; try { d = x.getImageData(0, 0, w, t).data; } catch (e) { return TOP[k] = { y: t * .1, l: w * .2, r: w * .8 }; } var y0 = t, l = w, r = 0, X, Y; for (Y = 0; Y < t * .7; Y++) for (X = 0; X < w; X++) if (d[(Y * w + X) * 4 + 3] > 120) { if (Y < y0) y0 = Y; if (Y < t * .5) { if (X < l) l = X; if (X > r) r = X; } } return TOP[k] = { y: y0, l: Math.min(l, w * .4), r: Math.max(r, w * .6) }; }
  function wreck(x, h, id) {
    var w = x.canvas.width, t = x.canvas.height, sd = id.length * 3.7 + id.charCodeAt(0), i, n = 9, q = roof(x, id, w, t), tall = t * .80 - q.y, span = q.r - q.l, g; x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    /* 한쪽이 크게 내려앉고 나머지는 이가 빠진다 */
    if (h.hurt > .01) { var L = []; for (i = 0; i <= n; i++) { var u = i / n, d = (.14 + .86 * ss(.28, .72, u) * (1 - .45 * ss(.86, 1, u)) + .5 * (rnd(i * 3 + sd) - .5)) * h.hurt; L.push([q.l + span * (u - .04), q.y + Math.max(0, d) * tall], [q.l + span * (u + .03), q.y + Math.max(0, d * (.55 + .8 * rnd(i + sd))) * tall]); }
      x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(-2, -2); x.lineTo(-2, L[0][1]); L.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(w + 2, L[L.length - 1][1]); x.lineTo(w + 2, -2); x.closePath(); x.fill();
      /* 부서진 면은 밝은 돌빛 한 줄 */ x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(206,188,160,' + Math.min(.8, h.hurt * 1.5).toFixed(2) + ')'; x.lineWidth = Math.max(1, t * .022); x.beginPath(); L.forEach(function (p, j) { x[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.stroke(); }
    x.globalCompositeOperation = 'source-atop'; g = x.createLinearGradient(0, q.y, 0, t); g.addColorStop(0, 'rgba(22,17,15,' + (.8 * h.soot).toFixed(3) + ')'); g.addColorStop(.5, 'rgba(32,26,23,' + (.64 * h.soot).toFixed(3) + ')'); g.addColorStop(.82, 'rgba(38,31,27,' + (.4 * h.soot).toFixed(3) + ')'); g.addColorStop(1, 'rgba(38,31,27,0)'); x.fillStyle = g; x.fillRect(0, 0, w, t);
    for (i = 0; i < 4; i++) { var cx = q.l + span * (.1 + .8 * rnd(sd + i * 9)), cy = q.y + tall * (.35 + .5 * rnd(sd + i * 4)), r = w * (.09 + .09 * rnd(sd + i)); g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(8,6,6,' + (.62 * h.soot).toFixed(3) + ')'); g.addColorStop(1, 'rgba(8,6,6,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    /* 발치의 돌무더기 */
    if (h.hurt > .05) { x.globalCompositeOperation = 'source-over'; for (i = 0; i < 9; i++) { var a = h.hurt * w * (.03 + .035 * rnd(i + sd)), bx = q.l + span * (.38 + .6 * rnd(i * 5 + sd)), by = t * (.72 + .10 * rnd(i * 2 + sd)); x.fillStyle = ['#8d7f6e', '#5d5148', '#a89a86'][i % 3]; x.beginPath(); x.moveTo(bx - a, by + a * .6); x.lineTo(bx - a * .5, by - a * .6); x.lineTo(bx + a * .6, by - a * .4); x.lineTo(bx + a, by + a * .6); x.closePath(); x.fill(); } }
    x.restore();
  }
  function wrap(G) { if (!G || G.ruins) return G; var make = G.create; G.ruins = 1; G.create = function (o) { var g = make.call(G, o); if (!g) return g; var draw = g.draw; g.draw = function (id, lod, p, yaw, t, hi, x) { var h = HURT[id], ok = draw.call(g, id, lod, p, yaw, h && h.soot > .3 ? 3.59 : t /* 그을린 동안은 금빛 줄기가 모형 밖에 머문다 */, h ? 0 : hi, x); if (ok && h) wreck(x, h, id); return ok; }; return g; }; return G; }
  function trap() { var v = root.USANNOTE_MONUMENT_GL; if (v) return void wrap(v); Object.defineProperty(root, 'USANNOTE_MONUMENT_GL', { configurable: true, enumerable: true, get: function () { return v; }, set: function (x) { v = wrap(x); } }); }

  function map() {
    var G = root.EXPLORATION_GLOBE, host = D.getElementById('globeLayer'), R = D.documentElement, LIST = {}, tail = 0, tailAt = 0, key = '', mode = null;
    function narrator() { var a = D.getElementById('docentAudio'); var st = root.USAN_DGATE && USAN_DGATE.state(), src = a && (a.getAttribute('src') || a.src); return src && st && a.currentTime > .05 && a.duration > 1 && isFinite(a.duration) && ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'].some(function (l) { return USN.slot(st.scene, l) === src; }) ? a : null; }   /* 앞 장면의 녹음이 아직 물려 있으면 쓰지 않는다 */
    function audioOn(a) { var all = D.getElementById('docentAllBtn'); return a && (!a.paused || all && all.getAttribute('data-on') === 'true' || mode === 'voice' && !a.ended); }
    /* 지금 어느 시계로 재생하는가: 단계 재생(진행률 → 초) 또는 해설(currentTime). 둘 다 아니면 쉰다 */
    function now() {
      var st = root.USAN_DGATE && USAN_DGATE.state(); if (!st || st.scene < 0 || !R.classList.contains('globe-on')) return null; var i = st.scene, a = narrator(), ex = R.classList.contains('mv-explore'), L = len();
      if (i !== key) { key = i; mode = null; tail = 0; }
      if (st.on && !ex && !(a && !a.paused && !st.playing && st.pct >= 100)) { mode = 'step'; tail = 0; return { i: i, m: 'step', t: st.pct / 100 * L, end: L }; }
      if (audioOn(a)) { mode = 'voice'; tail = 0; tailAt = 0; return { i: i, m: 'voice', t: a.currentTime, end: a.duration }; }
      /* 해설이 끝난 뒤에도 남은 연기가 마저 걷힐 때까지만 더 흐른다 */
      if (mode === 'voice' && a && a.ended) { var n = performance.now(); tail += tailAt ? Math.min(.1, (n - tailAt) / 1000) : 0; tailAt = n; return tail < MIN + 1 ? { i: i, m: 'voice', t: a.duration + tail, end: a.duration } : null; }
      if (mode === 'step' && !ex && st.pct < 100) return { i: i, m: 'step', t: st.pct / 100 * L, end: L }; return null;
    }
    function len() { return root.ROME_SHOW && ROME_SHOW.DUR || 45; }
    function falls() {
      var c = now(); if (!c) return []; var k = c.i + c.m + Math.round(c.end); if (LIST[k]) return LIST[k]; var S = ROME.SCENES[c.i], pins = S && S.pins || [], n = pins.length, sh = root.ROME_SHOW && ROME_SHOW.scenes && ROME_SHOW.scenes[c.i], C = c.m === 'voice' && root.USN && USN.cues ? USN.cues(c.i) : null;
      return LIST[k] = pins.map(function (p, j) {
        var f = norm(fallOf(p), { id: p.id, ll: p.ll, y: p.year }); if (!f) return null; var z = sh && sh.pins && sh.pins[j], pc = f.at !== undefined ? +f.at : z && z.told !== undefined ? z.told + ((z.move || z.told + 12) - z.told) * .5 : 91 * (j + .5) / n, t0 = pc / 100 * c.end;
        if (C) { var q = C.filter(function (u) { return u[7] === j + 1; })[0]; if (q) t0 = q[0] + .3; }   /* 해설이 그 핀을 말하기 시작한 때 */
        f.t0 = t0; f.T = clamp(c.end - t0, MIN, f.life); return f;
      }).filter(Boolean);
    }
    /* 이름을 적은 유적이 다른 장면에만 있으면 이 장면에도 세운다(monuments 의 자료를 그대로 빌린다. 새 글 없음) */
    function stand() {
      var I = root.USAN_MON && USAN_MON.items; if (!I) return false; ROME.SCENES.forEach(function (S, i) { (S.pins || []).forEach(function (p) { var f = norm(fallOf(p), { id: p.id, ll: p.ll }); if (!f || typeof f.ruin !== 'string' || !f.ruin || I.some(function (m) { return m.s === i && m.m === f.ruin; })) return; var src = I.filter(function (m) { return m.m === f.ruin && near(m.ll, f.ll); })[0]; if (src) { var c = {}; for (var z in src) c[z] = src[z]; c.s = i; I.push(c); } }); }); return true;
    }
    function near(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < .8; }
    (function wait(n) { if (!stand() && n < 240) setTimeout(function () { wait(n + 1); }, 250); })(0);
    var o = {
      host: host, before: D.getElementById('globeOverlay'), falls: falls, clock: function () { var c = now(); return c && c.t; },
      tier: function () { var q = ''; try { q = G.v2.quality(); q = q && q.name || q; } catch (e) {} return q === 'eco' ? 'low' : ''; },
      project: function (ll) { var p = G.sg.proj(ll[0], ll[1]), q = G.sg.proj(ll[0], ll[1] + 1), d = Math.hypot(p.x - q.x, p.y - q.y), big = Math.min(innerWidth, innerHeight) < 600 ? 1 : 1.25; return { x: p.x, y: p.y, f: p.f && p.x > -60 && p.y > -20 && p.x < host.clientWidth + 60 && p.y < host.clientHeight + 120, s: clamp(d / 20, .62, 1) * big }; },
      model: function (L) { HURT = {}; var I = root.USAN_MON && USAN_MON.items || [], c = key; L.forEach(function (m) { I.forEach(function (it) { if (it.s !== c || !(m.f.ruin === it.m || near(it.ll, m.f.ll))) return; var h = HURT[it.m] || { soot: 0, hurt: 0 }; HURT[it.m] = { soot: Math.max(h.soot, m.soot), hurt: Math.max(h.hurt, m.f.ruin === true || m.f.ruin === it.m ? m.hurt : 0) }; }); }); }
    };
    run.push({ kind: 'map', o: o, s: mount(o) });
  }

  /* ═════ One Earth ═════ items.json 의 fall 을 읽는다. 시계는 연도 막대이고, 몇백 년이 1초에 지나가므로 걸리는 시간을 줄인다(SPAN) */
  var SPAN = .22, RU = null;
  /* 모형 셰이더에 그을음과 무너짐을 더한다. 먼 덩어리는 모형마다의 값(uRu[N]), 가까운 모형은 한 값 */
  function soot(mat, U) {
    if (mat.userData.ruin || mat.defines && mat.defines.OE_BUILD) return; mat.userData.ruin = 1; var was = mat.onBeforeCompile, key = mat.customProgramCacheKey, far = !!(mat.defines && mat.defines.OE_BATCH);
    mat.onBeforeCompile = function (h, r) { was.call(mat, h, r); h.uniforms.uRu = U; h.vertexShader = (far ? 'uniform vec2 uRu[OE_N];' : 'uniform vec2 uRu;') + 'flat varying vec2 vRu;varying vec3 vRp;\n' + h.vertexShader.replace('#include <project_vertex>', 'vRp=position;vRu=' + (far ? 'uRu[int(aX.x+.5)]' : 'uRu') + ';\n#include <project_vertex>');
      h.fragmentShader = 'flat varying vec2 vRu;varying vec3 vRp;\n' + h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vRu.x>.002){float rn=texture2D(tMac,vRp.xy*.23+vRp.zy*.17).g;if(vRp.y>vRu.y+(rn-.5)*.9)discard;float rk=vRu.x*smoothstep(.12,.62,rn+vRu.x*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*.20+vec3(.012,.010,.009),rk*.9);}'); };
    mat.customProgramCacheKey = function () { return key.call(mat) + '-ruin'; }; mat.needsUpdate = true;
  }
  function hookModels() {
    var make = root.OE_MODELS; root.OE_MODELS = function (o) {
      var T = root.THREE, X, one = { value: new T.Vector2(0, 1e9) }; RU = { far: { value: o.items.map(function () { return new T.Vector2(0, 1e9); }) }, one: one }; var add = o.globe.models.add;
      o.globe.models.add = function () { for (var i = 0; i < arguments.length; i++) arguments[i].traverse(function (m) { if (m.isMesh && m.material && m.material.onBeforeCompile) soot(m.material, m.material.defines && m.material.defines.OE_BATCH ? RU.far : one); }); return add.apply(this, arguments); };
      X = make(o); return X;
    };
  }
  function globe() {
    var E = root.OE, TL = E.TL, G = E.G, M = E.M, gl = D.getElementById('gl'), F = null, NEAR = .8;
    function list() {
      if (F) return F; F = E.items.map(function (x) { var f = norm(fallOf(x), { id: x.id, ll: [x.lon, x.lat], y: x.year }); if (!f) return null; f.t0 = E.yearU(f.y) * TL.T; f.T = Math.max(3, f.life * SPAN); f.v = G.xyz(f.ll[0], f.ll[1]); f.item = x; return f; }).filter(Boolean); return F;
    }
    var o = {
      host: gl.parentNode, before: D.getElementById('labels'), falls: list, clock: function () { return TL.y === null || TL.y === undefined || !TL.T || E.S.mode === 'travel' || E.S.b ? null : TL.u * TL.T; },
      tier: function () { return G.renderer.getPixelRatio() < 1 ? 'low' : ''; },
      project: function (ll) { var f = list().filter(function (q) { return q.ll === ll; })[0], p = G.project(f.v), s = G.size(), big = Math.min(s[0], s[1]) < 600 ? .62 : .8; return { x: p[0], y: p[1], f: G.horizon(f.v) > .14, s: big }; },
      model: function (L) {
        if (!RU) return; RU.far.value.forEach(function (v) { v.set(0, 1e9); }); RU.one.value.set(0, 1e9);
        M.items.forEach(function (e, n) { L.forEach(function (m) { if (Math.abs(e.lon - m.f.ll[0]) + Math.abs(e.lat - m.f.ll[1]) > NEAR) return; var v = RU.far.value[n], hurt = m.f.ruin === true || m.f.ruin === e.id ? m.hurt : 0, top = e.top || 0, bot = e.bottom || 0; v.x = Math.max(v.x, m.soot); if (hurt > .01) v.y = Math.min(v.y, top - (top - bot) * .55 * hurt); if (M.near && M.near.id === e.id) RU.one.value.copy(v); }); }); G.touch();
      }
    };
    run.push({ kind: 'globe', o: o, s: mount(o) });
  }

  /* ───── 어느 화면인지 스스로 알아본다 ───── */
  if (root.OE_MODELS) { hookModels(); (function wait(n) { if (root.OE && OE.G && OE.TL && OE.TL.T) globe(); else if (n < 400) setTimeout(function () { wait(n + 1); }, 150); })(0); }
  else { trap(); (function wait(n) { var g = root.EXPLORATION_GLOBE; if (g && g.sg && g.sg.proj && root.USAN_DGATE && root.ROME && ROME.SCENES && D.getElementById('globeLayer')) { if (/[?&]preview=60(&|$)/.test(location.search)) return; if (ROME.SCENES.some(function (S) { return (S.pins || []).some(fallOf); })) map(); } else if (n < 600) setTimeout(function () { wait(n + 1); }, 150); })(0); }
})(typeof window !== 'undefined' ? window : this);
