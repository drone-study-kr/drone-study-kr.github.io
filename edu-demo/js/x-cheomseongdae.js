/* 체험 2. 공개된 치수로 첨성대를 한 단씩 쌓는다.
   치수(한국민족문화대백과사전): 기단 5.36 m · 5.18 m, 두 단 0.79 m. 몸통 27단 8.08 m. 둘레 16 m(1단) · 11.7 m(14단) · 9.2 m(27단)
   창 한 변 0.95 m(13~15단, 정남에서 동쪽 16°). 기단은 동쪽으로 19° 돌아가 있다. +z = 남쪽, +x = 동쪽
   단마다의 돌 수는 본편(cheomseongdae-3d.html)의 STONES 와 같다 */
(function (W) {
'use strict';
var STONES = [16, 15, 15, 16, 16, 15, 18, 15, 15, 14, 14, 13, 11, 10, 11, 11, 11, 11, 9, 10, 13, 12, 14, 14, 14, 14, 15];
var Y0 = .79, CH = 8.08 / 27, WIN = 16 * Math.PI / 180, BASE = 19 * Math.PI / 180, CUT = 100 * Math.PI / 180, CUTW = .98;
function radius(c) { /* c: 0 = 1단 바닥, 27 = 27단 윗면 */
  var t = c / 27, K = [[0, 2.546], [.18, 2.38], [.36, 2.09], [.5, 1.862], [.66, 1.63], [.82, 1.49], [.93, 1.455], [1, 1.464]];
  for (var i = 1; i < K.length; i++) if (t <= K[i][0]) { var a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u) * .25 + u * .75; return a[1] + (b[1] - a[1]) * u; } return 1.464;
}
function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function gap(a, b) { var d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; }

W.EDU_X = W.EDU_X || {};
W.EDU_X.cheomseongdae = function (stage, api) {
  var T = W.THREE, step = 0, sure = false, cut = false, have = -1, ctl = document.createElement('div'), ren = null, cv = document.createElement('canvas'), raf = 0, last = 0, w = 0, h = 0;
  ctl.className = 'ctl'; stage.appendChild(ctl);
  try { if (T && !/[?&]nogl=1/.test(location.search)) ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'low-power' }); } catch (e) { ren = null; }
  if (!ren) { cv = document.createElement('canvas'); }
  stage.insertBefore(cv, stage.firstChild);

  function to() { return api.data.steps[step].to; }
  function controls() {
    ctl.innerHTML = ren ? '<button type="button" class="btn" aria-pressed="' + cut + '">' + api.ui(cut ? 'outside' : 'inside') + '</button><span class="tip">' + api.ui('turn') + '</span>' : '<span class="tip">' + api.ui('noGl') + '</span>';
    var b = ctl.querySelector('button'); if (b) { b.removeAttribute('aria-pressed'); b.addEventListener('click', function () { cut = !cut; controls(); wedge(); if (cut) aim = CUT - .25; paint(); ctl.querySelector('button').focus({ preventScroll: true }); }); }
  }
  function when() { var n = to(); return n === 0 ? api.ui('base') : n > 27 ? api.ui('top') : api.ui('course', { n: n }); }
  var out = { lang: controls, when: when, spoils: function () { return false; } };
  controls();

  /* ── WebGL 이 없을 때: 앞모습 ── */
  if (!ren) {
    var g = cv.getContext('2d');
    var flat = function () {
      var d = Math.min(1.5, W.devicePixelRatio || 1); w = stage.clientWidth; h = stage.clientHeight; if (!w) return; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      var s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#15122A'); s.addColorStop(1, '#3A2E4C'); g.fillStyle = s; g.fillRect(0, 0, w, h);
      var k = Math.min((h - 150) / 10, w / 8), cx = w / 2, gy = h - 76, R = rnd(5), Y = function (y) { return gy - y * k; };
      g.fillStyle = '#241D2C'; g.fillRect(0, gy, w, h - gy);
      function stone(x, y, ww, hh) { var v = 176 + R() * 34 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 9) + ',' + (v - 20) + ')'; g.fillRect(x + .5, y + .5, ww - 1, hh - 1); }
      stone(cx - 2.68 * k, Y(.395), 5.36 * k, .395 * k); stone(cx - 2.59 * k, Y(.79), 5.18 * k, .395 * k);
      for (var c = 0; c < Math.min(27, to()); c++) { var r = radius(c + .5) * k, n = Math.ceil(STONES[c] / 2), a = -Math.PI / 2; for (var i = 0; i < n; i++) { var x0 = Math.sin(a + i * Math.PI / n) * r, x1 = Math.sin(a + (i + 1) * Math.PI / n) * r; stone(cx + x0, Y(Y0 + (c + 1) * CH), x1 - x0, CH * k); } }
      if (to() >= 15) { g.fillStyle = '#17121D'; g.fillRect(cx - .2 * k, Y(Y0 + 15 * CH), .95 * k, 3 * CH * k); }
      if (to() > 27) { stone(cx - 1.53 * k, Y(Y0 + 27 * CH + .31), 3.06 * k, .31 * k); stone(cx - 1.53 * k, Y(Y0 + 27 * CH + .63), 3.06 * k, .31 * k); }
    };
    out.step = function (i) { step = i; flat(); }; out.sure = function (v) { sure = v; flat(); }; out.resize = flat; out.destroy = function () { cv.remove(); ctl.remove(); }; flat(); return out;
  }

  /* ── 3D ── */
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 200), yaw = WIN + .62, pitch = .1, aim = null, fit = 1, drag = null, parts = [], dashed = [], clockT = 0;
  ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  scene.background = sky(); scene.fog = new T.Fog(0x2A2238, 26, 70);
  scene.add(new T.HemisphereLight(0x8E93C8, 0x2B2130, 1.05));
  var moon = new T.DirectionalLight(0xD9DEFF, 1.5); moon.position.set(-9, 15, 8); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.camera.left = moon.shadow.camera.bottom = -9; moon.shadow.camera.right = moon.shadow.camera.top = 11; moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; scene.add(moon);
  /* 경주의 밤처럼 아래에서 비추는 따뜻한 조명 */
  [[5.2, .25, 5.6, 62], [-5.6, .25, 3.4, 40], [1.5, .25, -6.4, 34]].forEach(function (p) { var s = new T.SpotLight(0xFFC98A, p[3], 22, .62, .75, 1.35); s.position.set(p[0], p[1], p[2]); s.target.position.set(0, 5.6, 0); scene.add(s, s.target); });

  function sky() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 1024; var g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 1024), R = rnd(11); l.addColorStop(0, '#0B0A1C'); l.addColorStop(.55, '#241E3C'); l.addColorStop(.8, '#4A3A56'); l.addColorStop(1, '#2A2230'); g.fillStyle = l; g.fillRect(0, 0, 1024, 1024);
    for (var i = 0; i < 420; i++) { var y = Math.pow(R(), 1.5) * 720, a = (1 - y / 760) * (.25 + R() * .75); g.fillStyle = 'rgba(235,238,255,' + a.toFixed(2) + ')'; var s = R() < .07 ? 2.3 : 1.1; g.beginPath(); g.arc(R() * 1024, y, s, 0, 7); g.fill(); }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function grain(n, lo, hi, rep) { /* 화강암의 알갱이 */
    var c = document.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d'), im = g.createImageData(n, n), R = rnd(23); for (var i = 0; i < n * n; i++) { var v = lo + (hi - lo) * (R() * .6 + R() * .4); if (R() < .05) v *= .62; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    /* 옅은 얼룩 */ g.globalAlpha = .03; for (i = 0; i < 60; i++) { g.fillStyle = R() < .5 ? '#fff' : '#000'; g.beginPath(); g.arc(R() * n, R() * n, n * (.08 + R() * .16), 0, 7); g.fill(); }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t;
  }
  var tex = grain(256, 196, 255, 1), bump = grain(256, 90, 255, 1); tex.colorSpace = T.SRGBColorSpace;
  var stoneM = new T.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: .7, roughness: .93, vertexColors: true });
  var coreM = new T.MeshBasicMaterial({ color: 0x0B0810 });
  var dirtT = grain(256, 120, 255, 1), dirtM; dirtT.repeat.set(5, .5); dirtT.colorSpace = T.SRGBColorSpace; dirtM = new T.MeshStandardMaterial({ color: 0x6E5C48, map: dirtT, bumpMap: dirtT, bumpScale: 4, roughness: 1 });

  /* 여러 덩어리를 한 물체로 모은다 */
  function Bag() { this.p = []; this.n = []; this.u = []; this.c = []; }
  Bag.prototype.quad = function (a, b, c, d, col) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, U = Math.hypot(ux, uy, uz), V = Math.hypot(vx, vy, vz), s = this.s || 0, me = this;
    [[a, 0, 0], [b, U, 0], [c, U, V], [a, 0, 0], [c, U, V], [d, 0, V]].forEach(function (q) { me.p.push(q[0][0], q[0][1], q[0][2]); me.n.push(nx / l, ny / l, nz / l); me.u.push(q[1] * .9 + s, q[2] * .9 + s * .7); me.c.push(col[0], col[1], col[2]); });
  };
  Bag.prototype.hex = function (b, t, col) { /* b: 아랫면 네 점(위에서 보아 반시계), t: 윗면 네 점 */
    this.quad(t[0], t[1], t[2], t[3], col); this.quad(b[3], b[2], b[1], b[0], col); for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; this.quad(b[i], b[j], t[j], t[i], col); }
  };
  Bag.prototype.mesh = function (m) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); var o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  var RR = rnd(91);
  function tone() { var v = .62 + RR() * .17, w = RR() * .035; return [v + w, v, v - .03 - w * .6]; }
  function slab(bag, cx, cy, cz, sx, sy, sz, yaw) { var q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(function (p) { var x = p[0] * sx / 2, z = p[1] * sz / 2, c = Math.cos(yaw), s = Math.sin(yaw); return [cx + x * c + z * s, cz - x * s + z * c]; }), e = .012; bag.s = RR() * 9; bag.hex(q.map(function (p) { return [p[0], cy - sy / 2 + e, p[1]]; }), q.map(function (p) { return [p[0], cy + sy / 2 - e, p[1]]; }), tone()); }
  function put(level, meshes) { meshes.forEach(function (m) { m.userData = { level: level, y: m.position.y }; scene.add(m); parts.push(m); }); }

  /* 기단 두 단: 긴 돌을 둘러 놓은 모습 */
  [[5.36, .1975], [5.18, .5925]].forEach(function (t, k) {
    var b = new Bag(), s = t[0], n = 3, d = .95, c = Math.cos(BASE), q = Math.sin(BASE);
    for (var side = 0; side < 4; side++) for (var i = 0; i < n; i++) { var len = (s - d) / n, x = -s / 2 + len * (i + .5), z = s / 2 - d / 2, a = side * Math.PI / 2 + BASE, ca = Math.cos(a), sa = Math.sin(a); slab(b, x * ca + z * sa, t[1], -x * sa + z * ca, len - .02, .395, d, a); }
    slab(b, 0, t[1] - .01, 0, s - 2 * d + .04, .375, s - 2 * d + .04, BASE); put(0, [b.mesh(stoneM)]);
  });
  /* 몸통 27단 */
  for (var c = 0; c < 27; c++) {
    var A = new Bag(), B = new Bag(), n = STONES[c], y = Y0 + c * CH, r0 = radius(c), r1 = radius(c + 1), win = c >= 12 && c <= 14, half = win ? Math.asin(.475 / radius(c + .5)) : 0, start = win ? WIN + half : RR() * 6.28, span = win ? 2 * Math.PI - 2 * half : 2 * Math.PI;
    for (var i = 0; i < n; i++) {
      var a0 = start + span * i / n, a1 = start + span * (i + 1) / n, mid = (a0 + a1) / 2, j = (RR() - .5) * .022, g0 = .004, seg = 3, col = tone(), into = Math.abs(gap(mid, CUT)) < CUTW ? B : A, e = .006, dep = .5 + RR() * .12; into.s = RR() * 9;
      for (var q = 0; q < seg; q++) { var u0 = a0 + g0 + (a1 - a0 - 2 * g0) * q / seg, u1 = a0 + g0 + (a1 - a0 - 2 * g0) * (q + 1) / seg, P = function (r, a, yy) { return [Math.sin(a) * r, yy, Math.cos(a) * r]; }, ya = y + e, yb = y + CH - e;
        into.hex([P(r0 + j, u0, ya), P(r0 + j, u1, ya), P(r0 - dep, u1, ya), P(r0 - dep, u0, ya)], [P(r1 + j, u0, yb), P(r1 + j, u1, yb), P(r1 - dep, u1, yb), P(r1 - dep, u0, yb)], col); }
    }
    var ms = [A.mesh(stoneM), B.mesh(stoneM)]; ms[1].name = 'wedge';
    if (c < 12) { var f = new T.Mesh(new T.CylinderGeometry(r1 - .42, r0 - .42, CH, 28), dirtM); f.position.y = y + CH / 2; f.receiveShadow = true; ms.push(f); }
    else { var core = new T.Mesh(new T.CylinderGeometry(r1 - .66, r0 - .66, CH, 24, 1, true), coreM); core.position.y = y + CH / 2; core.name = 'core'; ms.push(core); }
    if (c === 18 || c === 19 || c === 24 || c === 25) { var L = new Bag(), al = (c === 19 || c === 25 ? Math.PI / 2 : 0) + BASE, rr = radius(c + .5); [-1, 1].forEach(function (s) { var o = s * .62; slab(L, o * Math.sin(al), y + CH / 2, o * Math.cos(al), 2 * Math.sqrt(rr * rr - .38) + .56, CH * .96, .3, al); }); ms.push(L.mesh(stoneM)); }
    put(c + 1, ms);
  }
  /* 꼭대기: 긴 돌 여덟 개, 두 단 */
  [0, 1].forEach(function (k) { var b = new Bag(), y = Y0 + 8.08 + .157 + k * .315; for (var s = 0; s < 4; s++) { var al = s * Math.PI / 2 + BASE, odd = s % 2, L = odd ? 3.06 : 2.44; slab(b, Math.sin(al) * 1.37, y, Math.cos(al) * 1.37, k ? (odd ? 2.44 : 3.06) : L, .31, .32, al); } if (!k) { var hs = new Bag(); slab(hs, Math.cos(BASE) * .55, Y0 + 8.02, -Math.sin(BASE) * .55, .9, .1, 1.9, BASE); put(28, [hs.mesh(stoneM)]); } put(28 + k, [b.mesh(stoneM)]); });

  var ground = new T.Mesh(new T.CircleGeometry(60, 64), new T.MeshStandardMaterial({ color: 0x566046, map: grain(256, 150, 255, 26), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  var ring = new T.Mesh(new T.CircleGeometry(4.9, 64), new T.MeshStandardMaterial({ color: 0x7A6F60, map: grain(256, 170, 255, 5), roughness: 1 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .012; ring.receiveShadow = true; scene.add(ring);

  /* 추정: 사다리와 사람은 점선으로만 그린다 */
  function dash(pts, level, until) { var v = []; pts.forEach(function (l) { for (var i = 1; i < l.length; i++) { var a = new T.Vector3().fromArray(l[i - 1]), b = new T.Vector3().fromArray(l[i]), len = a.distanceTo(b), n = Math.max(1, Math.round(len / .15)); for (var k = 0; k < n; k++) { var p = a.clone().lerp(b, k / n), q = a.clone().lerp(b, (k + .56) / n), d = q.clone().sub(p), L = d.length(), m = new T.Mesh(stick, dashM); m.scale.set(1, L, 1); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, d.normalize()); v.push(m); } } }); var g = new T.Group(); v.forEach(function (m) { g.add(m); }); g.userData = { level: level, until: until || 99 }; scene.add(g); dashed.push(g); }
  var stick = new T.CylinderGeometry(.02, .02, 1, 5), dashM = new T.MeshBasicMaterial({ color: 0xE6D8FF }), up = new T.Vector3(0, 1, 0);
  var wx = Math.sin(WIN), wz = Math.cos(WIN), px = wz, pz = -wx, sill = Y0 + 12 * CH, rw = radius(12), F = function (out, side, y) { return [wx * out + px * side, y, wz * out + pz * side]; };
  (function () { var foot = rw + 1.75, head = rw + .06, lad = [[F(foot, -.24, .03), F(head, -.24, sill + .5)], [F(foot, .24, .03), F(head, .24, sill + .5)]], n = 13; for (var i = 1; i < n; i++) { var t = i / n, o = foot + (head - foot) * t, y = .03 + (sill + .47) * t; lad.push([F(o, -.24, y), F(o, .24, y)]); } dash(lad, 15); })();
  function man(o, s, y, lvl, arm) { var H = 1.6, p = function (a, b) { return F(o, s + a, y + b); }, circle = []; for (var i = 0; i <= 12; i++) circle.push(p(Math.sin(i / 12 * 6.283) * .13, H - .13 + Math.cos(i / 12 * 6.283) * .14)); dash([circle, [p(0, H - .28), p(-.24, H - .42), p(-.3, .55), p(-.16, .5), p(-.14, 0)], [p(0, H - .28), p(.24, H - .42), arm ? p(.52, H + .12) : p(.3, .8)], [p(.24, H - .42), p(.22, .5), p(.14, 0)], [p(-.3, .55), p(.24, .5)]], lvl); }
  man(rw + 2.55, .55, .02, 15, 0); man(.1, -.1, Y0 + 27 * CH, 29, 1);

  function wedge() { parts.forEach(function (m) { if (m.name === 'wedge' || m.name === 'core') m.userData.cut = cut; }); show(); }
  function show() { var n = to(); parts.forEach(function (m) { m.visible = m.userData.level <= n && !m.userData.cut; }); dashed.forEach(function (m) { m.visible = !sure && m.userData.level <= n && n <= m.userData.until; }); }
  function size() { w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return; ren.setPixelRatio(Math.min(1.5, W.devicePixelRatio || 1)); ren.setSize(w, h, false); cam.aspect = w / h; fit = Math.max(1, .74 / cam.aspect); cam.updateProjectionMatrix(); paint(); }
  function paint() {
    var R = (h < 320 ? 23.5 : 22) * fit, cy = 4.55; cam.position.set(Math.sin(yaw) * Math.cos(pitch) * R, Math.max(.5, cy + Math.sin(pitch) * R - .6), Math.cos(yaw) * Math.cos(pitch) * R); cam.lookAt(0, cy, 0); ren.render(scene, cam);
  }
  function drop(t) { /* 새로 얹는 단은 위에서 내려앉는다 */
    var busy = false; parts.forEach(function (m) { if (m.userData.t0 == null) return; var k = Math.min(1, Math.max(0, (t - m.userData.t0) / 420)), e = 1 - Math.pow(1 - k, 3); m.position.y = m.userData.y + (1 - e) * 1.6; m.visible = k > 0 && !m.userData.cut; if (k >= 1) m.userData.t0 = null; else busy = true; }); return busy;
  }
  function loop(t) { raf = requestAnimationFrame(loop); if (document.hidden) return; var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; var busy = drop(t); if (aim != null) { var d = gap(aim, yaw); yaw += d * (1 - Math.exp(-dt * 4)); if (Math.abs(d) < .005) aim = null; } else if (!drag && !busy && t - clockT > 2500) yaw += dt * .07; paint(); }
  function go(i, jump) {
    var was = have; step = i; var n = to(); have = n; show();
    if (!api.reduced && !jump && n > was) { var t = performance.now(), k = 0; for (var l = was + 1; l <= n; l++) { parts.forEach(function (m) { if (m.userData.level === l) { m.userData.t0 = t + k * 70; m.visible = false; } }); k++; } }
    else parts.forEach(function (m) { m.userData.t0 = null; m.position.y = m.userData.y; });
    if (!cut) { aim = [BASE + .5, .2, WIN + .32, BASE + .78, WIN + .5][i]; if (api.reduced) { yaw = aim; aim = null; } } clockT = performance.now() + 1500; paint();
  }
  cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; aim = null; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  cv.addEventListener('pointermove', function (e) { if (!drag) return; yaw -= (e.clientX - drag.x) * .0075; pitch = Math.max(-.02, Math.min(1.1, pitch + (e.clientY - drag.y) * .005)); drag = { x: e.clientX, y: e.clientY }; if (api.reduced) paint(); });
  ['pointerup', 'pointercancel'].forEach(function (k) { cv.addEventListener(k, function () { drag = null; clockT = performance.now(); }); });
  cv.tabIndex = 0; cv.setAttribute('role', 'img');
  cv.addEventListener('keydown', function (e) { var k = { ArrowLeft: -.15, ArrowRight: .15 }[e.key]; if (k) { yaw += k; clockT = performance.now(); paint(); e.stopPropagation(); } });
  size(); go(0, true); if (!api.reduced) raf = requestAnimationFrame(loop);
  out.step = function (i) { go(i, Math.abs(i - step) > 1); }; out.sure = function (v) { sure = v; show(); paint(); }; out.resize = size;
  out.destroy = function () { cancelAnimationFrame(raf); scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); cv.remove(); ctl.remove(); };
  out.debug = function () { return { shown: parts.filter(function (m) { return m.visible; }).length, dashed: dashed.filter(function (m) { return m.visible; }).length, top: Y0 + 8.08 + .63 }; };
  out.view = function (y, p) { yaw = y; pitch = p == null ? pitch : p; aim = null; clockT = 1e12; paint(); };
  return out;
};
})(window);
