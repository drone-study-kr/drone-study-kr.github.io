/* 디지털 박물관 로비 · 미니 3D 오브젝트
   모두 코드로 빚는다(외부 모형 0개). 재질 종류마다 한 덩어리로 합쳐 그리기 횟수를 줄인다.
   LOBBY_OBJECTS[작품 이름](env) → { group, tick(t, dt, night) }. 크기는 폭 1, 높이 1 안팎이고 받침 윗면이 y = 0 이다 */
(function () {
  'use strict';
  var T = THREE, PI = Math.PI;
  function C(h) { return new T.Color(h); }

  /* ───── 합치기 ───── */
  function Kit() { this.bins = {}; }
  Kit.prototype.add = function (kind, geo, color, m) {
    var g = geo, c = color instanceof T.Color ? color : C(color), b = this.bins[kind] || (this.bins[kind] = { p: [], n: [], c: [], i: [] }), P, N, CC = g.attributes.color, base = b.p.length / 3, k;
    if (m) { if (m.isMatrix4) g.applyMatrix4(m); else { var o = new T.Object3D(); if (m.p) o.position.fromArray(m.p); if (m.r) o.rotation.set(m.r[0], m.r[1], m.r[2]); if (m.s) { if (m.s.length) o.scale.fromArray(m.s); else o.scale.setScalar(m.s); } o.updateMatrix(); g.applyMatrix4(o.matrix); } }
    P = g.attributes.position; N = g.attributes.normal;
    for (k = 0; k < P.count; k++) { b.p.push(P.getX(k), P.getY(k), P.getZ(k)); b.n.push(N.getX(k), N.getY(k), N.getZ(k)); if (CC) b.c.push(CC.getX(k), CC.getY(k), CC.getZ(k)); else b.c.push(c.r, c.g, c.b); }
    if (g.index) for (k = 0; k < g.index.count; k++) b.i.push(base + g.index.getX(k)); else for (k = 0; k < P.count; k++) b.i.push(base + k);
    g.dispose(); return this;
  };
  Kit.prototype.build = function (mats, into) {
    var G = into || new T.Group(), k;
    for (k in this.bins) { var b = this.bins[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); var m = new T.Mesh(g, mats[k]); m.name = k; G.add(m); }
    return G;
  };
  var box = function (w, h, d) { return new T.BoxGeometry(w, h, d); }, cyl = function (a, b, h, n, open) { return new T.CylinderGeometry(a, b, h, n || 20, 1, !!open); }, sph = function (r, a, b) { return new T.SphereGeometry(r, a || 20, b || 14); };
  function lathe(pts, n) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 40); }
  function rod(kit, kind, a, b, r, color, n) { var A = new T.Vector3().fromArray(a), B = new T.Vector3().fromArray(b), d = B.clone().sub(A), m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), new T.Vector3(1, 1, 1)); kit.add(kind, cyl(r, r, d.length(), n || 6), color, m); }
  /* u·v 격자로 곡면을 만든다 */
  function grid(nu, nv, f, colorf) {
    var g = new T.BufferGeometry(), p = [], i = [], c = [], a, b, v = new T.Vector3(), q;
    for (a = 0; a <= nu; a++) for (b = 0; b <= nv; b++) { f(a / nu, b / nv, v); p.push(v.x, v.y, v.z); if (colorf) { q = colorf(a / nu, b / nv, v); c.push(q.r, q.g, q.b); } }
    for (a = 0; a < nu; a++) for (b = 0; b < nv; b++) { q = a * (nv + 1) + b; i.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (c.length) g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(i); g.computeVertexNormals(); return g;
  }
  function noise(x, y) { function h(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); } var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; }
  function fbm(x, y) { return noise(x, y) * .5 + noise(x * 2.1 + 9, y * 2.1) * .27 + noise(x * 4.3, y * 4.3 + 5) * .15 + noise(x * 9, y * 9) * .08; }

  /* ───── 재질 ───── */
  var cache = {};
  function std(name, o) { if (cache[name]) return cache[name]; o.vertexColors = true; return cache[name] = new T.MeshStandardMaterial(o); }
  function mats() {
    return {
      matte: std('matte', { roughness: .78, metalness: 0, envMapIntensity: .7 }),
      two: std('two', { roughness: .85, metalness: 0, side: T.DoubleSide, envMapIntensity: .7 }),
      gloss: std('gloss', { roughness: .28, metalness: .05, envMapIntensity: 1 }),
      metal: std('metal', { roughness: .3, metalness: .92, envMapIntensity: 1.7 }),
      rough: std('rough', { roughness: .5, metalness: .9, envMapIntensity: 1.1 }),
      glow: cache.glow || (cache.glow = new T.MeshBasicMaterial({ vertexColors: true, fog: false }))
    };
  }
  /* 빛 번짐 그림 한 장을 모두가 쓴다 */
  var haloTex;
  function halo(color, size, op) {
    if (!haloTex) { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); haloTex = new T.CanvasTexture(c); }
    var s = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: color, transparent: true, opacity: op == null ? 1 : op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s;
  }

  function dot() { if (!haloTex) halo('#fff', 1); return haloTex; }
  /* ───── 배의 선체: 앞뒤로 좁아지는 U 자 단면을 잇는다 ───── */
  function hull(L, W, D, sheer, color, tip) {
    return grid(28, 12, function (u, v, o) {
      var t = u * 2 - 1, a = (v - .5) * PI, w = W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.1 : 3.4)), .62), top = sheer * t * t * (t > 0 ? 1.1 : 1) + D, s = Math.sin(a), c = Math.cos(a);
      o.set(t * L / 2 + (t > 0 ? c * -.02 : 0), top - D * Math.pow(c, .7) * (1 - .25 * t * t), Math.sign(s) * Math.pow(Math.abs(s), .55) * w * (1 - .12 * c));
    }, function (u, v) { var band = Math.abs(v - .5) * 2; return C(color).multiplyScalar(band > .9 ? 1.5 : band > .74 ? .62 : .8 + .22 * noise(u * 40, v * 60)).lerp(C(tip || color), band > .9 ? .6 : 0); });
  }
  function deck(L, W, D, sheer, color) { return grid(20, 2, function (u, v, o) { var t = (u * 2 - 1) * .96, w = W * .93 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.1 : 3.4)), .62); o.set(t * L / 2, D - .03 + sheer * t * t, (v * 2 - 1) * -w); }, function (u) { return C(color).multiplyScalar(.85 + .3 * noise(u * 30, 1)); }); }
  function sea(color, r) {
    var g = new T.CircleGeometry(r || .56, 48, 0, PI * 2), m = new T.MeshStandardMaterial({ color: color, roughness: .12, metalness: .35, transparent: true, opacity: .92, envMapIntensity: 1.3 }); g = new T.RingGeometry(.001, r || .56, 56, 14); g.rotateX(-PI / 2); var me = new T.Mesh(g, m), P = g.attributes.position, base = P.array.slice();
    me.wave = function (t) { for (var i = 0; i < P.count; i++) { var x = base[i * 3], z = base[i * 3 + 2]; P.array[i * 3 + 1] = .012 * Math.sin(x * 17 + t * 1.9) + .009 * Math.sin(z * 23 - t * 1.5 + x * 7); } P.needsUpdate = true; g.computeVertexNormals(); };
    me.wave(0); return me;
  }

  var O = {};
  /* 대항해시대: 바람을 받은 돛배 */
  O['exploration-map'] = function () {
    var G = new T.Group(), S = new T.Group(), k = new Kit(), W = '#6b4023', i;
    k.add('two', hull(.86, .135, .17, .1, W, '#c89a4c')); k.add('two', deck(.86, .135, .17, .1, '#a9794a'));
    k.add('matte', box(.2, .075, .2), '#7a4a28', { p: [-.3, .25, 0] }); k.add('matte', box(.13, .06, .17), '#8a5730', { p: [-.335, .315, 0] }); k.add('matte', box(.12, .05, .12), '#7a4a28', { p: [.31, .25, 0] });
    k.add('metal', box(.215, .012, .215), '#d9a94a', { p: [-.3, .29, 0] }); k.add('metal', box(.13, .01, .13), '#d9a94a', { p: [.31, .278, 0] });
    for (i = 0; i < 3; i++) k.add('glow', box(.006, .026, .03), '#ffc566', { p: [-.402, .255, -.055 + i * .055] });
    [[.19, .66], [-.04, .82], [-.27, .6]].forEach(function (m, n) { rod(k, 'matte', [m[0], .14, 0], [m[0], m[1], 0], .009, '#5d3a20', 8); k.add('matte', cyl(.024, .016, .028, 10), '#5d3a20', { p: [m[0], m[1] - .09, 0] }); });
    rod(k, 'matte', [.36, .27, 0], [.56, .4, 0], .007, '#5d3a20');
    function sail(x, y, w, h, b) { rod(k, 'matte', [x + .012, y + h / 2, -w / 2 - .015], [x + .012, y + h / 2, w / 2 + .015], .006, '#5d3a20'); k.add('two', grid(8, 10, function (u, v, o) { var a = v - .5; o.set(x + .012 + b * Math.sin(u * PI * .86 + .25) * (1 - 1.6 * a * a), y + h / 2 - u * h, a * w * (1 + .1 * u)); }, function (u, v) { var s = Math.abs(v - .5) < .055 && u > .12 && u < .88; return C(s ? '#56779B' : '#efe3c8').multiplyScalar(.9 + .1 * Math.sin(v * 50)); })); }
    sail(.19, .47, .27, .2, .075); sail(-.04, .46, .35, .25, .1); sail(-.04, .7, .23, .15, .06);
    k.add('two', grid(8, 8, function (u, v, o) { o.set(-.27 - .17 + u * .3, .33 + v * (.1 + .25 * (1 - u)) , .05 * Math.sin(u * PI) * Math.sin(v * PI)); }, function () { return C('#e9dcbf'); }));
    [[.19, .6], [-.04, .78], [-.27, .56]].forEach(function (m) { [-1, 1].forEach(function (s) { rod(k, 'matte', [m[0], m[1], 0], [m[0] - .07, .2, s * .12], .0025, '#3a2a1c', 4); rod(k, 'matte', [m[0], m[1], 0], [m[0] + .03, .2, s * .125], .0025, '#3a2a1c', 4); }); });
    rod(k, 'matte', [.19, .62, 0], [.55, .395, 0], .0025, '#3a2a1c', 4); rod(k, 'matte', [-.04, .8, 0], [.19, .62, 0], .0025, '#3a2a1c', 4);
    k.add('two', grid(6, 2, function (u, v, o) { o.set(-.04 + u * .11, .8 + v * .045, .012 * Math.sin(u * 7)); }, function () { return C('#d9a94a'); }));
    k.build(mats(), S); S.position.y = .0; G.add(S); var w = sea('#1b4a68'); w.position.y = .06; G.add(w); G.rotation.y = .5;
    return { group: G, tick: function (t) { w.wave(t); S.rotation.z = .035 * Math.sin(t * 1.2); S.rotation.x = .05 * Math.sin(t * .9 + 1); S.position.y = .012 * Math.sin(t * 1.4); } };
  };
  /* 한국사: 삼층 석탑 */
  O['history-map'] = function () {
    var k = new Kit(), st = '#8f8b80', y = 0, G = new T.Group();
    function slab(w, h, c) { k.add('matte', box(w, h, w), C(c || st), { p: [0, y + h / 2, 0] }); y += h; }
    function posts(w, h, n) { for (var s = 0; s < 4; s++) for (var i = 0; i < n; i++) { var a = (i / (n - 1) - .5) * (w - .03), b = w / 2 + .002; k.add('matte', box(.026, h, .026), '#9c988c', { p: s < 2 ? [a, y + h / 2, s ? b : -b] : [s === 2 ? b : -b, y + h / 2, a] }); } }
    slab(.72, .03, '#8f8b80'); posts(.56, .09, 4); slab(.56, .09, '#7d7a71'); slab(.63, .025); posts(.46, .15, 3); slab(.46, .15, '#85817a'); slab(.53, .03);
    [[.36, .2, .58], [.3, .09, .49], [.25, .08, .41]].forEach(function (f) {
      posts(f[0], f[1], 2); slab(f[0], f[1], '#8c887d');
      for (var i = 4; i > 0; i--) slab(f[0] + .03 + (4 - i) * .028, .009, '#827f75');
      var r = f[2] / Math.SQRT2; k.add('matte', cyl(r, r, .02, 4), '#989486', { p: [0, y + .01, 0], r: [0, PI / 4, 0] }); y += .02;
      /* 지붕 면이 밖을 보게 둘레를 거꾸로 돈다 */ k.add('matte', grid(8, 4 * 6, function (u, v, o) { v = 1 - v; var s = Math.floor(v * 4 - 1e-6), q = v * 4 - s, h = f[2] / 2, w = h * (1 - .6 * u), up = .018 * Math.pow(Math.abs(q * 2 - 1), 3) * (1 - u), a = (q * 2 - 1) * w, yy = y + .055 * Math.pow(u, 1.35) + up; if (s === 0) o.set(a, yy, w); else if (s === 1) o.set(w, yy, -a); else if (s === 2) o.set(-a, yy, -w); else o.set(-w, yy, a); }, function (u, v) { return C('#938f83').multiplyScalar(.86 + .2 * noise(u * 9, v * 40)); })); /* 들린 추녀 아래를 막는 띠 */ k.add('matte', grid(1, 4 * 6, function (u, v, o) { v = 1 - v; var s = Math.floor(v * 4 - 1e-6), q = v * 4 - s, w = f[2] / 2, a = (q * 2 - 1) * w, yy = y - .002 + u * (.002 + .018 * Math.pow(Math.abs(q * 2 - 1), 3)); if (s === 0) o.set(a, yy, w); else if (s === 1) o.set(w, yy, -a); else if (s === 2) o.set(-a, yy, -w); else o.set(-w, yy, a); }), '#827f75'); y += .055; k.add('matte', box(f[2] * .4, .004, f[2] * .4), '#938f83', { p: [0, y - .002, 0] });
    });
    slab(.11, .03); k.add('matte', sph(.045, 16, 8), '#8c887d', { p: [0, y + .012, 0], s: [1, .8, 1] }); y += .045; rod(k, 'rough', [0, y - .02, 0], [0, y + .17, 0], .005, '#6b5a3a'); [0, 1, 2, 3].forEach(function (i) { k.add('matte', cyl(.034 - i * .005, .03 - i * .005, .014, 14), '#8f8b80', { p: [0, y + .015 + i * .034, 0] }); });
    k.build(mats(), G); return { group: G, spin: .18 };
  };
  /* 로마 제국: 아치를 세 층으로 두른 원형 경기장 */
  O['roman-empire-map'] = function () {
    var k = new Kit(), G = new T.Group(), n = 40, A = .5, B = .41, i, l, tier = .125;
    function bay(w, h, d) { var s = new T.Shape(), r = w * .3, q = new T.Path(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); q.moveTo(-r, .006); q.lineTo(-r, h * .5); q.absarc(0, h * .5, r, PI, 0, true); q.lineTo(r, .006); q.lineTo(-r, .006); s.holes.push(q); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }); }
    function seat(a, sx) { return { p: [Math.cos(a) * A * sx, 0, Math.sin(a) * B * sx], r: -Math.atan2(Math.sin(a) * A, Math.cos(a) * B) + PI / 2 }; }
    function per(a) { return Math.hypot(Math.sin(a) * A, Math.cos(a) * B) * 2 * PI / n; }
    for (i = 0; i < n; i++) { var a = i / n * PI * 2, full = a > 1.15 && a < 4.9, tall = full ? 3 : 2; for (l = 0; l < tall; l++) { var s = seat(a, full ? 1 : .86), w = per(a) * (full ? 1.03 : .9); k.add('matte', bay(w, tier, .035), C('#cbb48c').multiplyScalar(.86 + .26 * noise(i * 3.1, l * 7)), { p: [s.p[0], .05 + l * tier, s.p[2]], r: [0, s.r, 0] }); k.add('matte', box(w * 1.04, .012, .05), '#dcc8a2', { p: [s.p[0], .05 + (l + 1) * tier, s.p[2]], r: [0, s.r, 0] }); }
      if (full) { s = seat(a, 1); k.add('matte', box(per(a) * 1.03, .085, .032), C('#c2aa80').multiplyScalar(.9 + .2 * noise(i, 3)), { p: [s.p[0], .05 + 3 * tier + .045, s.p[2]], r: [0, s.r, 0] }); if (i % 2) k.add('glow', box(.014, .018, .04), '#2a2118', { p: [s.p[0], .05 + 3 * tier + .05, s.p[2]], r: [0, s.r, 0] }); } }
    /* 객석: 안쪽으로 낮아지는 층계 */
    for (l = 0; l < 9; l++) { var q = .78 - l * .052, h = .3 - l * .03; k.add('two', grid(64, 1, function (u, v, o) { var z = q - v * .052; o.set(Math.cos(u * 2 * PI) * A * z, .05 + h, Math.sin(u * 2 * PI) * B * z); }, function (u) { return C('#b79f76').multiplyScalar(.75 + .35 * noise(u * 30, l)); })); k.add('two', grid(64, 1, function (u, v, o) { o.set(Math.cos(u * 2 * PI) * A * (q - .052), .05 + h - v * .03, Math.sin(u * 2 * PI) * B * (q - .052)); }, function () { return C('#8d7856'); })); }
    k.add('matte', cyl(.5, .5, .012, 48), '#d6bf92', { p: [0, .06, 0], s: [.33, 1, .27] }); k.add('matte', cyl(.56, .58, .05, 64), '#6d6152', { p: [0, .025, 0], s: [1, 1, .86] });
    for (i = 0; i < 7; i++) k.add('matte', box(.26 - Math.abs(i - 3) * .03, .012, .006), '#7a6644', { p: [0, .068, -.075 + i * .025] });
    k.build(mats(), G); var hl = halo('#ffb25e', .7, .28); hl.position.y = .16; G.add(hl); G.scale.setScalar(1.08);
    return { group: G, spin: .16, tick: function (t, dt, n) { hl.material.opacity = .1 + .45 * n; } };
  };
  /* 적벽대전: 불붙은 군선 */
  O['chibi-battle-3d'] = function () {
    var G = new T.Group(), S = new T.Group(), k = new Kit(), i, fl = [];
    k.add('two', hull(.84, .15, .15, .09, '#4a2a1c', '#8d4a2c')); k.add('two', deck(.84, .15, .15, .09, '#7a5233'));
    k.add('matte', box(.3, .1, .19), '#5d3423', { p: [-.1, .24, 0] }); k.add('matte', box(.35, .016, .24), '#7e2f22', { p: [-.1, .297, 0] }); k.add('matte', box(.19, .075, .13), '#5d3423', { p: [-.1, .34, 0] }); k.add('matte', box(.24, .016, .18), '#7e2f22', { p: [-.1, .385, 0] });
    for (i = 0; i < 8; i++) [-1, 1].forEach(function (s) { k.add('metal', cyl(.024, .024, .008, 14), i % 2 ? '#a3625a' : '#c9973f', { p: [-.28 + i * .075, .175, s * .147], r: [PI / 2, 0, 0] }); });
    [[.18, .78, .34], [-.3, .68, .26]].forEach(function (m) { rod(k, 'matte', [m[0], .12, 0], [m[0], m[1], 0], .009, '#3a2418', 8); k.add('two', grid(18, 8, function (u, v, o) { var h = m[1] - .3; o.set(m[0] + .012 + .035 * Math.sin(v * PI), .29 + u * h, (v - .38) * m[2] * (1 - .3 * u) + .03 * u); }, function (u, v) { return C(Math.sin(u * PI * 14) > .8 ? '#4a1f16' : '#a8503a').multiplyScalar(.75 + .3 * u); })); });
    k.build(mats(), S); G.add(S);
    /* 불꽃: 늘 화면을 보는 판 한 장에 셰이더로 일렁임을 그린다 */
    var FV = 'uniform vec2 sz;varying vec2 u;void main(){u=uv;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 rt=normalize(cross(up,-normalize(m.xyz)));m.xyz+=(rt*position.x*sz.x+up*(position.y+.5)*sz.y);gl_Position=projectionMatrix*m;}', FF = 'uniform float t,k;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float y=u.y;float w=n(vec2(u.x*4.+k,y*3.5-t*2.6))*.6+n(vec2(u.x*9.-k,y*7.-t*4.4))*.4;float x=(u.x-.5)*2.+(w-.5)*1.1*y;float r=abs(x)/max(.001,(.72*pow(1.-y,.75))*(.55+.45*smoothstep(0.,.12,y)));float a=smoothstep(1.,.15,r)*smoothstep(0.,.06,y)*smoothstep(1.,.45,y+w*.35);vec3 c=mix(vec3(1.3,.2,.02),vec3(1.9,.95,.22),smoothstep(.15,.75,a));c=mix(c,vec3(2.,1.7,.95),smoothstep(.75,1.,a)*(1.-y));gl_FragColor=vec4(c*a,a*.5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
    function flame(x, y, z, s) { var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 }, k: { value: fl.length * 7.3 }, sz: { value: new T.Vector2(.21 * s, .36 * s) } }, vertexShader: FV, fragmentShader: FF })); m.position.set(x, y - .03, z); m.frustumCulled = false; fl.push(m); S.add(m); }
    flame(.18, .6, .02, 1.1); flame(.2, .44, -.07, .8); flame(-.02, .39, .05, 1); flame(-.17, .39, -.04, 1.25); flame(-.3, .55, .03, .85); flame(.3, .2, 0, .7);
    var h1 = halo('#ff7a2a', 1.1, .5), h2 = halo('#ff9a3a', .7, .5); h1.position.set(0, .48, 0); h2.position.set(-.15, .4, 0); G.add(h1, h2);
    var w = sea('#161a26'); w.material.emissive = C('#260b03'); w.position.y = .05; G.add(w); G.rotation.y = -.6;
    return { group: G, tick: function (t, dt, n) { w.wave(t); S.rotation.z = .03 * Math.sin(t); S.rotation.x = .04 * Math.sin(t * .8); fl.forEach(function (f) { f.material.uniforms.t.value = t; }); h1.material.opacity = .34 + .1 * Math.sin(t * 9) + .1 * n; } };
  };
  /* 성경의 역사: 펼친 책과 떠오르는 빛 */
  O['bible-map'] = function () {
    var k = new Kit(), G = new T.Group(), P = new T.Group(), i, j;
    function page(s) { var f = function (u) { return .012 + .075 * Math.pow(Math.sin(Math.min(1, u * 1.25) * PI * .5), .6) * (1 - .55 * u); };
      k.add('two', grid(18, 6, function (u, v, o) { o.set(s * u * .4, f(u), (v - .5) * .56 * (s > 0 ? -1 : 1)); }, function (u, v) { return C('#f3e7c9').multiplyScalar(.82 + .18 * Math.min(1, u * 5)); }));
      [-1, 1].forEach(function (e) { k.add('two', grid(18, 5, function (u, v, o) { o.set(s * u * .4, f(u) * (1 - v) + .004 * v, e * .28); }, function (u, v) { return C(Math.floor(v * 5) % 2 ? '#dcc794' : '#c9a85c'); })); }); k.add('two', grid(1, 5, function (u, v, o) { o.set(s * .4, f(1) * (1 - v) + .004 * v, (u - .5) * .56); }, function (u, v) { return C(Math.floor(v * 5) % 2 ? '#dcc794' : '#c9a85c'); }));
      for (j = 0; j < 2; j++) for (i = 0; i < 9; i++) { var L = .13 * (.72 + .28 * noise(i * 5 + j, s * 3 + 9)), x0 = .055 + j * .165; k.add('two', grid(4, 1, function (u, v, o) { var x = x0 + u * L; o.set(s * x, f(x / .4) + .0022, -.2 + i * .05 + v * .008); }, function () { return C(i === 0 && j === 0 ? '#9a3b2a' : '#6d5a3c'); })); } }
    page(1); page(-1); k.add('gloss', box(.86, .014, .61), '#4a3160', { p: [0, 0, 0] }); k.add('metal', box(.87, .006, .62), '#d2a24a', { p: [0, -.008, 0] }); k.add('gloss', box(.025, .003, .7), '#84709A', { p: [0, .013, .03] });
    k.build(mats(), P); P.rotation.x = .42; P.position.y = .22; G.add(P); var stand = new Kit(); stand.add('matte', box(.5, .03, .4), '#3b2517', { p: [0, .015, 0] }); stand.add('matte', cyl(.05, .09, .15, 20), '#4a2f1d', { p: [0, .1, -.02] }); stand.add('metal', cyl(.095, .095, .012, 24), '#d2a24a', { p: [0, .036, -.02] }); stand.build(mats(), G);
    var n = 46, pos = new Float32Array(n * 3), sd = [], g = new T.BufferGeometry(); for (i = 0; i < n; i++) sd.push([Math.random() - .5, Math.random(), Math.random() - .5, .5 + Math.random()]); g.setAttribute('position', new T.BufferAttribute(pos, 3)); var pt = new T.Points(g, new T.PointsMaterial({ map: dot(), size: .04, color: '#ffe2a0', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, fog: false })); pt.frustumCulled = false; G.add(pt); var hl = halo('#ffdf9a', .9, .3); hl.position.set(0, .45, .05); G.add(hl);
    return { group: G, tick: function (t, dt, ni) { for (i = 0; i < n; i++) { var q = sd[i], y = (q[1] + t * .07 * q[3]) % 1; pos[i * 3] = q[0] * .6 * (1 - y * .5) + .03 * Math.sin(t + i); pos[i * 3 + 1] = .3 + y * .65; pos[i * 3 + 2] = q[2] * .4 * (1 - y * .5); } g.attributes.position.needsUpdate = true; hl.material.opacity = .2 + .25 * ni; } };
  };
  /* 별의 먼지: 천천히 도는 나선 은하 */
  O['stardust-3d'] = function () {
    var G = new T.Group(), n = 5200, p = new Float32Array(n * 3), c = new Float32Array(n * 3), i, D = new T.Group(), g = new T.BufferGeometry(), a1 = C('#ffe9c2'), a2 = C('#9a86e8'), a3 = C('#5fb7ff'), q = new T.Color();
    for (i = 0; i < n; i++) { var core = i < n * .22, r = core ? Math.pow(Math.random(), 1.8) * .16 : .07 + Math.pow(Math.random(), .8) * .5, arm = (i % 3) / 3 * PI * 2, a = core ? Math.random() * 7 : arm + Math.log(r * 14) * 2.35 + (Math.random() - .5) * (.9 - r), s = core ? .06 * (1 - r / .17) : .012 + .012 * Math.random(); p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = (Math.random() - .5) * 2 * s; p[i * 3 + 2] = Math.sin(a) * r; q.copy(a1).lerp(Math.random() < .5 ? a2 : a3, Math.min(1, r * 2.3)); if (Math.random() < .03) q.set('#ff8fb0'); q.multiplyScalar(.26 + .8 * Math.random() * Math.random()); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); D.add(new T.Points(g, new T.PointsMaterial({ map: dot(), size: .02, vertexColors: true, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); var h = halo('#ffc98a', .38, .6), h2 = halo('#7a64d0', 1.3, .26); D.add(h); G.add(h2); D.position.y = h2.position.y = .46; D.rotation.set(.5, 0, .18); G.add(D);
    var k = new Kit(); k.add('metal', new T.TorusGeometry(.2, .012, 10, 48), '#b9a7d6', { p: [0, .02, 0], r: [PI / 2, 0, 0] }); k.add('glow', new T.TorusGeometry(.15, .005, 6, 48), '#a48fe0', { p: [0, .02, 0], r: [PI / 2, 0, 0] }); k.build(mats(), G);
    return { group: G, tick: function (t, dt) { D.rotateY(dt * .28); } };
  };
  /* 인류 100대 발명품: 백열전구 */
  O['100-inventions-3d'] = function () {
    var G = new T.Group(), k = new Kit(), i, y = .1;
    k.add('matte', cyl(.24, .27, .05, 40), '#2a1a10', { p: [0, .025, 0] }); k.add('metal', cyl(.245, .245, .01, 40), '#c9973f', { p: [0, .054, 0] }); k.add('metal', cyl(.085, .1, .05, 30), '#b98634', { p: [0, .08, 0] });
    for (i = 0; i < 5; i++) k.add('metal', new T.TorusGeometry(.082, .012, 8, 30), '#d8a94e', { p: [0, .115 + i * .022, 0], r: [PI / 2 + .06, 0, 0] }); k.add('metal', cyl(.08, .08, .12, 30), '#b98634', { p: [0, .16, 0] });
    k.add('matte', cyl(.02, .034, .16, 14), '#c8d4d2', { p: [0, .28, 0] }); rod(k, 'metal', [.012, .3, 0], [.085, .52, 0], .0035, '#c9c9c9'); rod(k, 'metal', [-.012, .3, 0], [-.085, .52, 0], .0035, '#c9c9c9'); [-1, 1].forEach(function (q) { k.add('metal', sph(.0055, 8, 6), '#c9c9c9', { p: [q * .085, .52, .013] }); }); k.build(mats(), G);
    var pts = []; for (i = 0; i <= 90; i++) { var u = i / 90, an = u * PI * 2 * 9; pts.push(new T.Vector3((u - .5) * .17, .52 + .05 * Math.sin(u * PI) + .013 * Math.sin(an), .013 * Math.cos(an))); }
    var fil = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, .0035, 5), new T.MeshBasicMaterial({ color: '#ffd27a', fog: false })); G.add(fil);
    var glass = lathe([[.078, .2], [.082, .24], [.1, .3], [.15, .39], [.19, .48], [.205, .57], [.19, .67], [.145, .75], [.08, .795], [.002, .81]], 48), gm = new T.MeshPhysicalMaterial({ color: '#dff6f4', roughness: .03, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 2.4, side: T.DoubleSide, depthWrite: false, clearcoat: 1 }); var gl = new T.Mesh(glass, gm); gl.renderOrder = 3; G.add(gl);
    var h = halo('#ffc862', .95, .8), h2 = halo('#fff2c8', .28, .9); h.position.y = h2.position.y = .55; G.add(h, h2);
    return { group: G, spin: .25, tick: function (t, dt, n) { var f = .9 + .06 * Math.sin(t * 2.1) + .04 * Math.sin(t * 13); h.material.opacity = (.5 + .42 * n) * f; fil.material.color.setRGB(1.9 * f, 1.3 * f, .55 * f); } };
  };
  /* 해저 2만 리: 방추형 잠수함 */
  O['20000-leagues-3d'] = function () {
    var G = new T.Group(), S = new T.Group(), k = new Kit(), i, br = '#b07f3c', ir = '#4d6a70';
    var prof = []; for (i = 0; i <= 30; i++) { var u = i / 30; prof.push([Math.max(.001, .135 * Math.pow(Math.sin(Math.pow(u, .92) * PI), .7)), -.52 + u * 1.04]); }
    k.add('rough', lathe(prof, 36), ir, { r: [0, 0, -PI / 2] }); [-.32, -.2, -.06, .08, .22, .34].forEach(function (x) { var q = (x + .52) / 1.04, r = .135 * Math.pow(Math.sin(Math.pow(q, .92) * PI), .7); k.add('metal', new T.TorusGeometry(r, .007, 8, 40), br, { p: [x, 0, 0], r: [0, PI / 2, 0] }); for (var j = 0; j < 14; j++) { var a = j / 14 * PI * 2; k.add('metal', sph(.006, 6, 4), '#e0b565', { p: [x + .018, Math.cos(a) * (r + .002), Math.sin(a) * (r + .002)] }); } });
    k.add('metal', new T.ConeGeometry(.022, .16, 12), '#d8d2c0', { p: [.57, 0, 0], r: [0, 0, -PI / 2] }); k.add('rough', box(.3, .03, .07), '#3d565c', { p: [0, .135, 0] }); k.add('metal', cyl(.05, .062, .06, 20), br, { p: [.1, .165, 0] }); k.add('metal', sph(.05, 18, 8), br, { p: [.1, .195, 0], s: [1, .6, 1] }); k.add('glow', box(.03, .02, .104), '#ffe2a0', { p: [.125, .175, 0] }); k.add('metal', cyl(.02, .026, .04, 12), br, { p: [-.12, .165, 0] });
    [-1, 1].forEach(function (s) { [[.2, .05], [0, .052], [-.17, .046]].forEach(function (o, j) { var q = (o[0] + .52) / 1.04, r = .135 * Math.pow(Math.sin(Math.pow(q, .92) * PI), .7); k.add('metal', new T.TorusGeometry(j === 1 ? .045 : .027, .007, 8, 26), '#e0b565', { p: [o[0], .012, s * (r + .002)] }); k.add('glow', cyl(j === 1 ? .042 : .025, j === 1 ? .042 : .025, .008, 24), '#ffdb8a', { p: [o[0], .012, s * r], r: [PI / 2, 0, 0] }); }); k.add('rough', box(.1, .008, .13), br, { p: [-.3, 0, s * .13], r: [0, s * .3, 0] }); });
    k.add('rough', box(.12, .2, .01), br, { p: [-.46, 0, 0] }); k.build(mats(), S); var pr = new T.Group(), pk = new Kit(); for (i = 0; i < 4; i++) pk.add('metal', box(.006, .1, .034), '#e0b565', { p: [0, .055 * Math.cos(i * PI / 2), .055 * Math.sin(i * PI / 2)], r: [i * PI / 2, 0, 0] }); pk.build(mats(), pr); pr.children[0].geometry.rotateY(0); pr.position.x = -.54; S.add(pr); S.position.y = .5; S.rotation.y = .35; G.add(S);
    var beam = new T.Mesh(new T.ConeGeometry(.16, .5, 24, 1, true), new T.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.rotation.z = PI / 2; beam.position.set(.42, .13, 0); beam.rotation.z = PI / 2 + .3; beam.visible = false; S.add(beam);
    var b = 34, bp = new Float32Array(b * 3), bs = [], bg = new T.BufferGeometry(); for (i = 0; i < b; i++) bs.push([(Math.random() - .5) * .9, Math.random(), (Math.random() - .5) * .5, .4 + Math.random()]); bg.setAttribute('position', new T.BufferAttribute(bp, 3)); var bub = new T.Points(bg, new T.PointsMaterial({ map: dot(), size: .034, color: '#9fe8ee', transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending, fog: false })); bub.frustumCulled = false; G.add(bub);
    var sk = new Kit(); sk.add('matte', cyl(.3, .36, .05, 24), '#9a8a66', { p: [0, .02, 0] }); [[.16, .1], [-.2, .06], [.02, -.17], [-.08, .2]].forEach(function (c, j) { for (i = 0; i < 4; i++) rod(sk, 'matte', [c[0], .04, c[1]], [c[0] + .07 * Math.cos(i * 1.6 + j), .13 + .05 * noise(i, j), c[1] + .07 * Math.sin(i * 1.6 + j)], .009, ['#c8614e', '#d98a4a', '#8a5a9a', '#46858C'][j], 6); }); sk.build(mats(), G); var hl = halo('#58c8d2', 1.2, .22); hl.position.y = .48; G.add(hl);
    return { group: G, tick: function (t, dt) { S.position.y = .48 + .025 * Math.sin(t * .8); S.rotation.z = .04 * Math.sin(t * .6); S.rotation.y = .35 + .3 * Math.sin(t * .18); pr.rotation.x += dt * 7; for (i = 0; i < b; i++) { var q = bs[i], y = (q[1] + t * .09 * q[3]) % 1; bp[i * 3] = q[0] + .02 * Math.sin(t * 2 + i); bp[i * 3 + 1] = .08 + y * .8; bp[i * 3 + 2] = q[2]; } bg.attributes.position.needsUpdate = true; } };
  };
  /* 5대 대멸종: 암모나이트 */
  O['mass-extinctions-3d'] = function () {
    var G = new T.Group(), S = new T.Group(), turns = 3.4, k = new Kit();
    var g = grid(360, 18, function (u, v, o) { var a = u * turns * 2 * PI, gr = Math.exp(.155 * a), R = .0118 * gr, r = R * .62, b = v * 2 * PI, rib = 1 + .07 * Math.pow(Math.abs(Math.sin(a * 7.5)), .7) * Math.min(1, u * 3), rr = r * rib; var c = R + rr * Math.cos(b) * .92; o.set(Math.cos(a) * c, Math.sin(a) * c, rr * Math.sin(b) * 1.02); }, function (u, v) { var a = u * turns * 15 * PI, q = Math.pow(Math.abs(Math.sin(a)), .6), h = new T.Color().setHSL((.07 + .09 * noise(u * 14, v * 3) + .32 * Math.pow(noise(u * 9 + 4, v * 4), 3)) % 1, .5, .3 + .2 * q); return h; });
    k.add('two', g, '#fff'); var m = mats(); m.two = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, metalness: .15, side: T.DoubleSide, envMapIntensity: 1.25, iridescence: .85, iridescenceIOR: 1.5, iridescenceThicknessRange: [160, 480], clearcoat: .5, clearcoatRoughness: .2 }); k.build(m, S);
    S.scale.setScalar(1.12); S.position.set(-.02, .5, 0); G.add(S); var s = new Kit(); s.add('matte', cyl(.25, .29, .05, 6), '#26231c', { p: [0, .025, 0] }); rod(s, 'metal', [0, .04, 0], [0, .2, 0], .012, '#c9973f', 10); s.add('metal', new T.TorusGeometry(.1, .01, 8, 24, PI), '#c9973f', { p: [0, .28, 0], r: [0, 0, PI] }); [-1, 1].forEach(function (q) { s.add('metal', sph(.0105, 10, 8), '#c9973f', { p: [q * .1, .28, 0] }); }); s.build(mats(), G); G.rotation.y = .3;
    return { group: G, spin: .3 };
  };
  /* 등반의 역사: 눈 덮인 봉우리 */
  O['mountaineering-3d'] = function () {
    var G = new T.Group(), k = new Kit(), R = .52;
    function H(x, z) { var d = Math.hypot(x, z) / R, e = Math.max(0, 1 - d), a = Math.atan2(z, x), ridge = 1 - Math.abs(Math.sin(a * 1.5 + .6)) * .42, h = Math.pow(e, 1.25) * .74 * (ridge * .55 + .5), n = fbm(x * 9 + 3, z * 9 + 8); h += e * .3 * (1 - Math.abs(n * 2 - 1)) * Math.min(1, d * 4) * .55; var d2 = Math.hypot(x - .2, z + .14) / .3; h = Math.max(h, Math.max(0, 1 - d2) * .42 + e * .12 * n); return h * Math.min(1, e * 10); /* 가장자리에서 땅에 닿게 */ }
    var g = new T.PlaneGeometry(R * 2, R * 2, 92, 92); g.rotateX(-PI / 2); var P = g.attributes.position, i, c = [], q = new T.Color(); for (i = 0; i < P.count; i++) { var x = P.getX(i), z = P.getZ(i), d = Math.hypot(x, z); if (d > R) { x *= R / d; z *= R / d; } P.setXYZ(i, x, H(x, z), z); } g.computeVertexNormals(); var N = g.attributes.normal; for (i = 0; i < P.count; i++) { var y = P.getY(i), up = N.getY(i), f = fbm(P.getX(i) * 22, P.getZ(i) * 22), sn = T.MathUtils.smoothstep(y + (f - .5) * .16, .2, .34) * T.MathUtils.smoothstep(up, .34, .62); q.set('#5a5750').multiplyScalar(.7 + .6 * f); if (y < .16) q.lerp(C('#3f5f47'), 1 - y / .16); q.lerp(C('#f2f6fb'), sn); c.push(q.r, q.g, q.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); k.add('matte', g, '#fff'); k.add('matte', cyl(R, R * .96, .05, 72, false), '#3a322a', { p: [0, -.025, 0] });
    var top = H(0, 0), best = [0, 0]; for (i = 0; i < 400; i++) { var a = [(i % 20 - 10) * .006, (Math.floor(i / 20) - 10) * .006], h = H(a[0], a[1]); if (h > top) { top = h; best = a; } } rod(k, 'matte', [best[0], top - .02, best[1]], [best[0], top + .13, best[1]], .004, '#e9e2d0'); k.build(mats(), G); G.position.y = .05;
    var F = new T.BufferGeometry(), fp = new Float32Array(7 * 2 * 3), id = []; for (i = 0; i < 6; i++) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); F.setAttribute('position', new T.BufferAttribute(fp, 3)); F.setIndex(id); var fm = new T.Mesh(F, new T.MeshBasicMaterial({ color: '#e0523c', side: T.DoubleSide })); fm.frustumCulled = false; fm.position.set(best[0], top + .075, best[1]); G.add(fm);
    var cl = [], j; for (j = 0; j < 5; j++) { var s = halo('#dfe9f5', .34, .3); s.userData.a = j * 1.3; s.position.y = .3 + .07 * (j % 3); s.scale.set(.4, .13, 1); cl.push(s); G.add(s); }
    return { group: G, spin: .12, tick: function (t) { for (i = 0; i < 7; i++) { var x = i / 6 * .11, z = .012 * Math.sin(i * 1.1 - t * 7) * i / 6; fp[i * 6] = x; fp[i * 6 + 1] = .05; fp[i * 6 + 2] = z; fp[i * 6 + 3] = x; fp[i * 6 + 4] = 0; fp[i * 6 + 5] = z; } F.attributes.position.needsUpdate = true; cl.forEach(function (s) { var a = s.userData.a + t * .1; s.position.x = Math.cos(a) * .43; s.position.z = Math.sin(a) * .43; }); } };
  };
  /* 돈의 권력 이동사: 금화 탑 */
  O['money-power-map'] = function () {
    var G = new T.Group(), k = new Kit(), au = ['#e2ac3e', '#d89c30', '#eebc55'], i;
    function coin(r, h, x, y, z, rx, rz, c) { var n = 40, g = cyl(r, r, h, n), P = g.attributes.position, m = { p: [x, y, z], r: [rx || 0, 0, rz || 0] }; for (i = 0; i < P.count; i++) if (Math.hypot(P.getX(i), P.getZ(i)) > r * .9) { var q = i % 2 ? 1 : .972; P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); } g.computeVertexNormals(); k.add('metal', g, c, m); }
    [[-.27, .1, 3], [-.1, -.13, 7], [.1, .06, 11], [.28, -.08, 15], [-.08, .2, 2], [.24, .2, 5]].forEach(function (s, j) { for (var n = 0; n < s[2]; n++) { var x = s[0] + (noise(n * 3.3, j * 7) - .5) * .018, z = s[1] + (noise(n * 5.1, j * 3) - .5) * .018; coin(.1, .026, x, .016 + n * .0285, z, 0, 0, au[(n + j) % 3]); k.add('metal', new T.TorusGeometry(.083, .005, 5, 30), '#c58a28', { p: [x, .03 + n * .0285, z], r: [PI / 2, 0, 0] }); } });
    [[-.35, -.12, .3], [.02, .33, 1.1], [.4, .1, 2]].forEach(function (c) { coin(.09, .024, c[0], .045, c[1], .5 * Math.cos(c[2]), .5 * Math.sin(c[2]), au[0]); }); k.build(mats(), G);
    /* 가운데 네모 구멍이 난 동전과 가운데가 솟은 금화: 두 시대의 돈 */
    var B = new T.Group(), b = new Kit(), s = new T.Shape(); s.absarc(0, 0, .15, 0, PI * 2); var q = new T.Path(); [[-.04, -.04], [-.04, .04], [.04, .04], [.04, -.04]].forEach(function (p, i) { q[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); q.closePath(); s.holes.push(q); b.add('metal', new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 40 }), '#e8b84e', { p: [0, 0, -.011] }); [-1, 1].forEach(function (e) { b.add('metal', new T.TorusGeometry(.136, .008, 6, 48), '#f2cb6c', { p: [0, 0, e * .015] }); for (i = 0; i < 4; i++) b.add('metal', box(.05, .009, .006), '#f2cb6c', { p: [(i % 2 ? 0 : (i - 1) * .088), (i % 2 ? (i - 2) * .088 : 0), e * .016], r: [0, 0, i % 2 ? 0 : PI / 2] }); }); b.build(mats(), B); B.position.set(-.16, .6, .02); G.add(B); var h = halo('#ffce5c', .8, .35); h.position.copy(B.position); G.add(h);
    return { group: G, tick: function (t, dt) { B.rotation.y += dt * 1.1; B.position.y = .6 + .02 * Math.sin(t * 1.3); h.position.y = B.position.y; } };
  };
  /* 서유기: 등불 하나 */
  O['journey-to-the-west-3d'] = function () {
    var G = new T.Group(), L = new T.Group(), k = new Kit(), w = '#3a1f14', i;
    k.add('matte', box(.5, .035, .24), w, { p: [0, .018, 0] }); k.add('matte', box(.035, .92, .035), w, { p: [-.2, .48, 0] }); k.add('matte', box(.48, .032, .035), w, { p: [.02, .92, 0] }); rod(k, 'matte', [-.2, .72, 0], [.0, .91, 0], .011, w, 6); k.add('metal', sph(.022, 12, 8), '#d2a24a', { p: [-.2, .955, 0] }); k.add('metal', sph(.018, 12, 8), '#d2a24a', { p: [.265, .92, 0] }); k.build(mats(), G);
    var b = new Kit(), pr = []; for (i = 0; i <= 16; i++) { var u = i / 16 * PI; pr.push([.08 + .13 * Math.pow(Math.sin(u), .8), -.15 + i / 16 * .3]); } var skin = lathe(pr, 48), SM = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uN: { value: 0 } }, vertexShader: 'varying vec3 P;varying vec3 N;varying vec3 V;void main(){P=position;N=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);V=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 P;varying vec3 N;varying vec3 V;uniform float uT,uN;void main(){float f=abs(dot(normalize(N),normalize(V)));float rib=smoothstep(.0,.35,abs(sin(atan(P.z,P.x)*9.)));float h=1.-smoothstep(.0,.19,abs(P.y+.03));float k=(.55+.6*h)*(.5+.6*f)*(.9+.07*sin(uT*6.)+.04*sin(uT*15.));vec3 c=mix(vec3(.62,.05,.02),vec3(1.9,.72,.16),clamp(k*.85,0.,1.))*mix(.55,1.,rib)*(.8+.6*uN);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    var me = new T.Mesh(skin, SM); L.add(me); [-1, 1].forEach(function (s) { b.add('metal', cyl(.085, .085, .03, 30), '#d2a24a', { p: [0, s * .16, 0] }); b.add('metal', cyl(.06, .07, .015, 30), '#b98634', { p: [0, s * .182, 0] }); }); rod(b, 'matte', [0, .18, 0], [0, .3, 0], .004, '#d2a24a'); b.add('metal', sph(.02, 12, 8), '#e0b04a', { p: [0, -.205, 0] }); for (i = 0; i < 14; i++) { var a = i / 14 * PI * 2; rod(b, 'matte', [.008 * Math.cos(a), -.215, .008 * Math.sin(a)], [.018 * Math.cos(a), -.34, .018 * Math.sin(a)], .003, '#c23a24', 4); } b.build(mats(), L); L.position.set(.1, .6, 0);
    var h = halo('#ff9a3c', 1.2, .6); L.add(h); G.add(L); var pv = .3; L.children.forEach(function (c) { c.position.y -= pv; }); L.position.y += pv;
    return { group: G, tick: function (t, dt, n) { SM.uniforms.uT.value = t; SM.uniforms.uN.value = n; L.rotation.z = .07 * Math.sin(t * 1.25); L.rotation.x = .035 * Math.sin(t * .9); h.material.opacity = .3 + .42 * n + .04 * Math.sin(t * 7); } };
  };

  window.LOBBY_OBJECTS = O;
  window.LOBBY_KIT = { Kit: Kit, mats: mats, box: box, cyl: cyl, sph: sph, lathe: lathe, rod: rod, grid: grid, halo: halo, noise: noise, fbm: fbm, C: C };
})();
