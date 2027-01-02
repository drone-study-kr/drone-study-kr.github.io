/* 우산노트 · USAN_DRONE 세계 v1.1 (2027-01-02) — 드론이 나는 곳 두 가지. 셈은 flight.js, 화면과 조작은 stages/drone.js
   · globe    지구본 상공. 본편 엔진(window.GTM)이 그린 그림을 그대로 쓰고 카메라 자리만 준다. 8K 위성 그림이 버티는 600 km 아래로는 내려가지 않는다
   · terrain  산 네 곳. assets/alpine-engine 의 미터 단위 지형을 그대로 쓴다. 땅에서 2m 까지 내려간다
   본편 엔진의 함수를 잠시 감싸지만, 드론을 끄면(live = false) 받은 값을 그대로 넘긴다. 드론을 한 번도 켜지 않으면 이 파일을 내려받지도 않는다 */
(function (W) {
'use strict';
if (W.USAN_DRONE_WORLDS) return;
var D = document, RAD = Math.PI / 180, R0 = 6371000;
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* 정상의 자리는 assets/alpine-engine/tools/bake_terrain.py 의 원점. from = 처음 떠 있는 자리 [정상에서 동쪽 m, 남쪽 m, 땅 위 m], yaw · tilt 도
   src 는 등반의 역사 3D 가 쓰는 출처 글 그대로다: srtm · eudem 은 표고 자료 + 잔결, made 는 봉우리 자리와 높이에 맞춘 재구성 */
var PLACES = [
  { id: 'montblanc', la: 45.8326, lo: 6.8652, light: 'day', src: 'eudem', from: [-2600, -8600, 1500], yaw: 163, tilt: 3, look: ['clear', { snow: [2450, 1, .30], sun: [25, 3.15], sunc: [1, .93, .80], haze: .00003, cirrus: .4 }] },
  { id: 'everest', la: 27.98808, lo: 86.92528, light: 'gold', src: 'srtm', from: [-3600, 1500, 900], yaw: 66, tilt: 3, look: ['dusk', { sun: [11, 3.3], sunc: [1, .66, .36], zen: [.014, .040, .135], hor: [.42, .36, .36], amb: [.11, .15, .29], cirrus: .4, exp: .62, haze: .00002 }] },
  { id: 'annapurna', la: 28.5961, lo: 83.8203, light: 'dusk', src: 'made', from: [-1400, -6900, 800], yaw: 168, tilt: 4, look: ['dusk', { snow: [4800, 1, .55], sun: [8, 2.75], cirrus: .55 }] },
  { id: 'k2', la: 35.88194, lo: 76.51333, light: 'dusk', src: 'srtm', from: [-900, 6200, 750], yaw: 8, tilt: 4, look: ['dusk', { sun: [7.5, 2.8], cirrus: .55 }] }
];

/* ═ 1. 지구본 상공 ═ */
var FLOOR = 600000, TOP = 6.5e6, eng = null;
function hook() {
  if (eng) return eng;
  var E = W.GTM._w, c = E.cam, U = E.U, V = c.position.constructor, air = null, h = eng = { live: false, s: null, k: 0, fov: 32, sun: new V(), eye: new V(), E: E, lens: c.fov, near: c.near };
  E.sc.traverse(function (o) { if (o.renderOrder === 4.5) air = o.material; });
  function dir(la, lo) { return new V(Math.cos(la * RAD) * Math.cos(lo * RAD), Math.sin(la * RAD), -Math.cos(la * RAD) * Math.sin(lo * RAD)); }
  h.dir = dir;
  h.basis = function (la, lo) { var up = dir(la, lo), e = new V(0, 1, 0).cross(up).normalize(); return { up: up, e: e, n: up.clone().cross(e) }; };
  /* 엔진은 장마다 카메라를 정한 뒤 updateMatrixWorld 를 부른다. 그 순간에 드론의 자리로 바꾼다 */
  var umw = c.updateMatrixWorld;
  c.updateMatrixWorld = function () {
    if (h.live && h.s) {
      var s = h.s, b = h.basis(s.pos.la, s.pos.lo), R = 1 + s.pos.alt / R0, f = b.n.clone().multiplyScalar(Math.cos(s.yaw)).addScaledVector(b.e, Math.sin(s.yaw)).multiplyScalar(Math.cos(s.tilt)).addScaledVector(b.up, Math.sin(s.tilt));
      if (s.att) { f = b.e.clone().multiplyScalar(s.att.f[0]).addScaledVector(b.n, s.att.f[1]).addScaledVector(b.up, s.att.f[2]); }      /* M 모드: 기체에 단 카메라의 앞 · 위를 그대로 쓴다 */
      c.position.copy(b.up).multiplyScalar(R); if (s.att) c.up.copy(b.e).multiplyScalar(s.att.u[0]).addScaledVector(b.n, s.att.u[1]).addScaledVector(b.up, s.att.u[2]); else c.up.copy(b.up); c.near = Math.max(.004, (R - 1.02) * .3); c.fov = h.fov; c.clearViewOffset(); c.updateProjectionMatrix(); c.lookAt(c.position.clone().add(f)); if (s.roll) c.rotateZ(-s.roll);
      h.eye.copy(c.position); U.uCam.value.copy(c.position); if (air) air.side = 1;      /* 대기층은 늘 먼 쪽 면으로 그린다. 가까운 면은 바로 앞에서 잘려 이음선이 보인다(셈은 보는 방향만 쓰므로 그림은 같다) */
      /* 해는 짐벌을 돌려도 제자리다: 드론이 떠 있는 곳의 남동쪽 42도 */
      h.sun.copy(b.up).multiplyScalar(Math.sin(42 * RAD)).addScaledVector(b.e, Math.cos(42 * RAD) * .77).addScaledVector(b.n, -Math.cos(42 * RAD) * .64).normalize();
    }
    return umw.apply(c, arguments);
  };
  var rr = E.rn.render; E.rn.render = function () { if (h.live && h.s) U.uSun.value.copy(h.sun); return rr.apply(E.rn, arguments); };
  /* 이름표가 지평선 뒤에서 비치지 않게 실제 눈 자리로 잰다 */
  var pr = E.pr; E.pr = function (q) { if (!h.live) return pr.apply(E, arguments); var n = q.clone().normalize(), to = h.eye.clone().sub(q).normalize(), d = n.dot(to), p = q.clone().project(c); return [(p.x * .5 + .5) * E.cur.w, (.5 - p.y * .5) * E.cur.h, p.z > 1 ? -1 : d > .03 ? .3 + d : -1]; };
  var ps = W.USHELL.pose; W.USHELL.pose = function () { if (!h.live || !h.s) return ps.apply(W.USHELL, arguments); var p = h.s.pos; return [p.la, p.lo, 1.2]; };
  h.release = function () { h.live = false; h.s = null; c.fov = h.lens; c.near = h.near; if (air) air.side = 0; };
  return h;
}
function globe() {
  var h = hook(), G = W.GTM, view = null, scale = 1, sum = 0, num = 0, base = 1, w = {
    id: 'globe', min: FLOOR, top: TOP,
    ground: function () { return 0; },
    pace: function (p) { return p.alt * .30 / 42; }, unit: function (p) { return p.alt * .30 / 42; }, mount: function (p) { return -Math.acos(R0 / (R0 + p.alt)) - 6 * RAD; },
    move: function (p, e, n) { var R = R0 + p.alt, la = cl(p.la + n / R / RAD, -84, 84), dl = e / (R * Math.cos(p.la * RAD)) / RAD, lo = p.lo + dl; lo -= Math.round(lo / 360) * 360; return { la: la, lo: lo, alt: p.alt, turn: Math.sin(p.la * RAD) * dl * RAD }; },
    limit: function (p, s) { if (s.u > 0) s.u *= 1 - ss(TOP * .8, TOP, p.alt); else s.u *= ss(FLOOR * .98, FLOOR * 1.25, p.alt); if (Math.abs(p.la) > 76 && s.n * p.la > 0) s.n *= 1 - ss(76, 83, Math.abs(p.la)); },
    offset: function (p, t) { var b = h.basis(p.la, p.lo), q = h.dir(t.la, t.lo).multiplyScalar(R0 + (t.alt || 0)).sub(b.up.clone().multiplyScalar(R0 + p.alt)); return { e: q.dot(b.e), n: q.dot(b.n), u: q.dot(b.up) }; },
    open: function () { return Promise.resolve(); },
    /* 지금 보던 자리에서 이어서 난다 */
    start: function () { var q = h.E.cam.position, r = q.length(), la = Math.asin(q.y / r) / RAD, lo = Math.atan2(-q.z, q.x) / RAD; return { pos: { la: cl(la, -75, 75), lo: lo, alt: cl((r - 1) * R0, FLOOR * 1.6, TOP * .9) }, yaw: 0, tilt: -78 * RAD, ease: [1500000, -42 * RAD] }; },
    above: function (place) { return { pos: { la: place.la, lo: place.lo, alt: FLOOR * 1.2 }, yaw: 0, tilt: -62 * RAD, ease: [1300000, -50 * RAD] }; },
    enter: function () { view = { lo: G.view.lo, la: G.view.la, z: G.view.z }; G.view.lo = G.view.la = 0; G.view.z = 1; base = scale = 1; var s = G.state(), want = Math.min(W.devicePixelRatio || 1, 1.5); if (s.dpr && want) base = scale = Math.min(1, s.dpr / want); h.live = true; G.dry = false; },
    /* 산으로 내려가 있는 동안은 지구본을 그리지 않는다 */
    rest: function () { h.live = false; G.dry = true; },
    leave: function () { h.release(); G.dry = false; if (view) { G.view.lo = view.lo; G.view.la = view.la; G.view.z = view.z; } if (scale !== base) h.E.setScale(base); G.redraw(); },
    draw: function (s, f) { h.s = s; h.fov = f.fov; G.redraw(); if (f.ms > 0 && f.ms < 400 && !navigator.webdriver) { sum += f.ms; if (++num >= 45) { var a = sum / num, z = a > 23 ? Math.max(.62, scale * .88) : a < 14 ? Math.min(1, scale * 1.06) : scale; sum = num = 0; if (z !== scale) h.E.setScale(scale = z); } } },
    /* 화면의 한 점 아래 땅. 하늘이면 null */
    hit: function (x, y) { var c = h.E.cam, o = c.position.clone(), d = o.clone().set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(c).sub(o).normalize(), b = o.dot(d), k = b * b - o.dot(o) + 1; if (k < 0 || b > 0) return null; o.addScaledVector(d, -b - Math.sqrt(k)); return { la: Math.asin(cl(o.y, -1, 1)) / RAD, lo: Math.atan2(-o.z, o.x) / RAD, alt: 0 }; },
    /* 가까운 산(도). 바로 위에서 더 내려가면 그 산으로 들어간다 */
    near: function (p, deg) { var b = null, m = deg || 3.2; PLACES.forEach(function (q) { var a = Math.acos(cl(h.dir(p.la, p.lo).dot(h.dir(q.la, q.lo)), -1, 1)) / RAD; if (a < m) { m = a; b = q; } }); return b; },
    /* 화면 가운데에 가장 가까운 이름표: 본편이 그해의 이름으로 띄운 것을 읽는다. 이름을 여기서 적지 않는다 */
    label: function (rad) { var b = null, m = rad * Math.min(innerWidth, innerHeight), cx = innerWidth / 2, cy = innerHeight * .5; [].forEach.call(D.querySelectorAll('#labels button'), function (e) { if (e.style.visibility !== 'visible' || +e.style.opacity < .2) return; var t = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(e.style.transform); if (!t) return; var d = Math.hypot(t[1] - cx, t[2] - cy); if (d < m) { m = d; b = { name: e.textContent, x: +t[1], y: +t[2] }; } }); return b; },
    poi: function (p) {
      var l = w.label(.42), c = w.hit(innerWidth / 2, innerHeight / 2), q = c && w.near(c, 5), t, name = null; if (q) { t = { la: q.la, lo: q.lo, alt: 0 }; name = q; } else if (l && (t = w.hit(l.x, l.y))) name = l.name; else t = c;
      if (!t) { t = w.move(p, 0, 0); t.alt = 0; } t.near = p.alt * .7; t.far = p.alt * 2.4; t.clear = 0; t.name = name; return t;
    }
  };
  return w;
}

/* ═ 2. 산 ═ 좌표: x 동쪽, z 남쪽, 원점은 정상, 높이는 해발 */
var EDGE = 13500, CEIL = 11500, wait = {}, ME = (D.currentScript && D.currentScript.src) || location.href, ALP = new URL('../../alpine-engine/', ME).href, TIER = W.matchMedia && matchMedia('(pointer:coarse)').matches ? 2 : 1;
function script(f) { return wait[f] || (wait[f] = new Promise(function (ok, no) { var s = D.createElement('script'); s.src = ALP + f; s.onload = ok; s.onerror = function () { s.remove(); delete wait[f]; no(new Error(f)); }; D.head.appendChild(s); })); }
function terrain(place, host) {
  var st = null, L = null, K = null, t = 0, dead = false, sum = 0, num = 0, tries = 0, w = {
    id: place.id, place: place, min: 2, top: CEIL,
    ground: function (p) { return L.height(p.x, p.z); },
    pace: function (p) { return cl(Math.sqrt(Math.max(1, p.alt - L.height(p.x, p.z)) / 160), .32, 1.7); },      /* 땅에 붙으면 천천히, 높이 오르면 빠르게 */
    move: function (p, e, n) { return { x: p.x + e, z: p.z - n, alt: p.alt, turn: 0 }; },
    limit: function (p, s) { var r = Math.hypot(p.x, p.z), out = r > 1 ? (s.e * p.x - s.n * p.z) / r : 0; if (out > 0) { var k = out * ss(EDGE - 1800, EDGE, r) / r; s.e -= k * p.x; s.n += k * p.z; } if (s.u > 0) s.u *= 1 - ss(CEIL - 900, CEIL, p.alt); },
    offset: function (p, q) { return { e: q.x - p.x, n: p.z - q.z, u: q.alt - p.alt }; },
    start: function () { var f = place.from; return { pos: { x: f[0], z: f[1], alt: L.height(f[0], f[1]) + f[2] }, yaw: place.yaw * RAD, tilt: place.tilt * RAD }; },
    poi: function () { return { x: 0, z: 0, alt: L.height(0, 0), near: 700, far: 12000, clear: 60, name: place }; },
    open: function () {
      return script('alpine-shaders.js?v=1.1').then(function () { return script('alpine-engine.js?v=1.2'); }).then(function () { K = W.USAN_ALPINE.look(place.look[0], place.look[1]); return boot(''); }).catch(function (e) { if (dead) throw e; kill(); return boot('webgl'); });
    },
    enter: function () { w.size(); }, leave: function () { dead = true; kill(); },
    size: function () { if (st) st.size(innerWidth, innerHeight, Math.min(W.devicePixelRatio || 1, 1.5)); },
    draw: function (s, f) {
      if (!st) return; t += f.dt; w.size(); st.render(frame(s, f.fov * RAD));
      if (f.ms > 0 && f.ms < 400 && !navigator.webdriver) { sum += f.ms; if (++num >= 45) { var a = sum / num; sum = num = 0; if (a > 30 && st.tier < 3) { st.quality(st.tier + 1); w.size(); } } }
    },
    state: function () { return { renderer: st && st.renderer, tier: st && st.tier }; }
  };
  function frame(s, fov) {
    var c = Math.cos(s.tilt), y = Math.sin(s.tilt), f = [Math.sin(s.yaw) * c, y, -Math.cos(s.yaw) * c], up = [0, 1, 0], M = W.USAN_ALPINE.math, r, u;
    if (Math.abs(y) > .99) up = [Math.sin(s.yaw), 0, -Math.cos(s.yaw)].map(function (v) { return y < 0 ? v : -v; }); r = M.norm(M.cross(f, up)); u = M.cross(r, f); if (s.roll) u = M.turn(u, f, s.roll);
    if (s.att) { f = [s.att.f[0], s.att.f[2], -s.att.f[1]]; u = [s.att.u[0], s.att.u[2], -s.att.u[1]]; }      /* M 모드 */
    return { t: t, land: L, look: K, cam: { eye: [s.pos.x, s.pos.alt, s.pos.z], fwd: f, up: u, fov: fov, vel: [s.e, s.u, -s.n] }, figs: [], ropes: [], plume: [], wind: [1, .25, 7, .2], flakes: 0 };
  }
  function kill() { if (st) { st.onlost = null; try { st.dispose(); } catch (e) {} st = null; } }
  function fresh() { var c = D.createElement('canvas'), o = host.querySelector('canvas'); c.className = 'dr-gl'; c.setAttribute('aria-hidden', 'true'); if (o) host.replaceChild(c, o); else host.insertBefore(c, host.firstChild); return c; }
  /* WebGPU 를 먼저 켜고, 안 되거나 첫 그림이 검으면 WebGL2. 켠 뒤에 끊겨도 WebGL2 로 한 번 더 연다 */
  function boot(kind) {
    return W.USAN_ALPINE.open({ canvas: fresh(), renderer: kind }).then(function (x) {
      if (dead) { x.dispose(); throw new Error('closed'); } st = x; st.quality((W.USHELL || {}).gfx === 'eco' ? 3 : TIER); return st.load(place.id, place.light);
    }).then(function (l) {
      if (dead) throw new Error('closed'); L = l; w.size(); var s = w.start(), f = frame({ pos: s.pos, yaw: s.yaw, tilt: s.tilt, roll: 0, e: 0, n: 0, u: 0 }, .8); f.probe = true; return st.render(f);
    }).then(function (v) { if (!(v > 3)) throw new Error('black'); if (dead) throw new Error('closed'); st.onlost = function () { if (dead || ++tries > 2) return w.onfail && w.onfail(); kill(); boot('webgl').catch(function () { if (!dead && w.onfail) w.onfail(); }); }; });
  }
  return w;
}

W.USAN_DRONE_WORLDS = { places: PLACES, globe: globe, terrain: terrain, floor: FLOOR };
})(window);
