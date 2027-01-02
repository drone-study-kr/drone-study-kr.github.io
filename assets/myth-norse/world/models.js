/* 아홉 세계 대지도 · 모형 v1.0 — 전당, 성벽, 세계수, 배, 말, 신과 전사. 모두 코드로 빚은 자체 모형이다(바깥 모형·영화의 모양 없음)
   · 위는 +y, 앞은 +z. 점마다 색 aCol, 팔다리 흔들림 aExt(진영 색의 몫, 부호, 축의 y, 축의 z), 스스로 내는 빛 aEm(0 없음 · 1 불빛 · 2 너울거리는 불꽃) */
const PI = Math.PI, hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
export const COL = Object.fromEntries(Object.entries({ wood: '#6b4630', dark: '#33241d', pale: '#a67c50', gold: '#edb848', goldd: '#bd822c', shine: '#ffd165', stone: '#8d8678', slate: '#5a5f6c', black: '#23222a', bone: '#d9cfb8', skin: '#cf9c76', iron: '#9aa0a8', steel: '#c4cad2', cloth: '#9a8a70', red: '#a63d2c', hide: '#5b4130', bay: '#7a4f34', grey: '#9298a4', white: '#e6e3da', thatch: '#8d7443', moss: '#6d7d45', ice: '#b7d7e6', bark: '#6a5240', barkd: '#4a392f', fire: '#ffb347', hot: '#ff6a24', ember: '#ffd98a', hel: '#7fd6bd', blue: '#39598c', char: '#2a1c1b', fur: '#656b78', furd: '#3f434e' }).map(([k, v]) => [k, hex(v)]));

export function kit(T) {
  const C = COL;
  class Shape {
    constructor() { this.P = []; this.N = []; this.K = []; this.E = []; this.G = []; this.M = new T.Matrix4(); }
    at(M) { this.M = M || new T.Matrix4(); return this; }
    /* g 도형, p 자리, c 색, o { r 회전, s 크기, t, sw, py, pz, em } */
    add(g, p, c, o) {
      o = o || {}; if (g.index) g = g.toNonIndexed(); const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), new T.Vector3(...(o.s || [1, 1, 1]))).premultiply(this.M), nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), a = g.attributes.position, b = g.attributes.normal;
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.K.push(c[0], c[1], c[2]); this.E.push(o.t || 0, o.sw || 0, o.py || 0, o.pz || 0); this.G.push(o.em || 0); } g.dispose(); return this;
    }
    box(w, h, d, p, c, o) { return this.add(new T.BoxGeometry(w, h, d), p, c, o); }
    cyl(a, b, h, p, c, o) { return this.add(new T.CylinderGeometry(a, b, h, (o && o.n) || 7, 1), p, c, o); }
    ball(r, p, c, o) { return this.add(new T.IcosahedronGeometry(r, (o && o.d) || 1), p, c, o); }
    cone(r, h, p, c, o) { return this.cyl(0, r, h, p, c, o); }
    raw(pos, c, o) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return this.add(g, [0, 0, 0], c, o); }
    /* 점들을 잇는 관. 굵기가 점마다 다르다 */
    tube(pts, rad, n, c, o) {
      const V = pts.map(p => new T.Vector3(...p)), rings = [], up = new T.Vector3(.31, .9, .17).normalize(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
      V.forEach((p, i) => { d.subVectors(V[Math.min(i + 1, V.length - 1)], V[Math.max(i - 1, 0)]).normalize(); a.crossVectors(d, up).normalize(); b.crossVectors(a, d); rings.push(Array.from({ length: n }, (_, j) => { const t = j / n * PI * 2, r = rad[i] * (1 + (o && o.knot ? Math.sin(j * 2.4 + i * 1.3) * o.knot : 0)); return [p.x + (a.x * Math.cos(t) + b.x * Math.sin(t)) * r, p.y + (a.y * Math.cos(t) + b.y * Math.sin(t)) * r, p.z + (a.z * Math.cos(t) + b.z * Math.sin(t)) * r]; })); });
      const pos = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, A = rings[i][j], B = rings[i][k], D = rings[i + 1][j], E = rings[i + 1][k]; pos.push(...A, ...D, ...B, ...B, ...D, ...E); } return this.raw(pos, c, o);
    }
    hull(S, c, o) { const pos = [], q = (a, b, d, e) => pos.push(...a, ...b, ...d, ...a, ...d, ...e), ring = ([z, w, lo, hi]) => [[-w, hi, z], [-w * .74, (lo + hi) / 2, z], [0, lo, z], [w * .74, (lo + hi) / 2, z], [w, hi, z]]; for (let i = 0; i < S.length - 1; i++) { const a = ring(S[i]), b = ring(S[i + 1]); for (let j = 0; j < 4; j++) q(a[j], a[j + 1], b[j + 1], b[j]); q(a[4], a[0], b[0], b[4]); } return this.raw(pos, c, o); }
    sail(w, h, p, c, o) { const g = new T.PlaneGeometry(w, h, 6, 4), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) / w * 2, y = a.getY(i) / h * 2; a.setZ(i, (1 - x * x) * (1 - y * y * .5) * w * .22); } g.computeVertexNormals(); return this.add(g, p, c, o); }
    flame(p, h, o) { const k = Object.assign({ em: 2 }, o); return this.cone(h * .30, h, [p[0], p[1] + h * .5, p[2]], C.hot, Object.assign({ n: 6 }, k)).cone(h * .17, h * .66, [p[0], p[1] + h * .34, p[2] + .002], C.ember, Object.assign({ n: 5 }, k)); }
    /* 맞배지붕 전당. 길이는 z, 용마루 끝에 엇갈린 들보 */
    hall(w, h, l, wall, roof, o) {
      o = o || {}; const e = h * .46, W = w * .68, L2 = l / 2, t = h; this.box(w, e, l, [0, e / 2, 0], wall);
      for (const s of [1, -1]) { const a = [s * W, e * .78, -L2 * 1.08], b = [s * W, e * .78, L2 * 1.08], m = [s * W * .38, e + (t - e) * .46, L2 * 1.08], n = [s * W * .38, e + (t - e) * .46, -L2 * 1.08], c = [0, t, L2 * 1.08], d = [0, t, -L2 * 1.08], f = (p, q, r, u) => s > 0 ? [...p, ...q, ...r, ...p, ...r, ...u] : [...p, ...r, ...q, ...p, ...u, ...r]; this.raw([...f(n, m, b, a).slice(), ...f(d, c, m, n)], roof); this.raw([...f(a, b, m, n), ...f(n, m, c, d)], roof); }
      for (const z of [L2, -L2]) { const s = Math.sign(z); this.raw(s > 0 ? [-w / 2, e, z, w / 2, e, z, 0, t * .97, z] : [w / 2, e, z, -w / 2, e, z, 0, t * .97, z], wall); this.box(w * .05, h * .34, w * .05, [w * .06, t * 1.06, z * 1.08], o.beam || roof, { r: [0, 0, -.62] }).box(w * .05, h * .34, w * .05, [-w * .06, t * 1.06, z * 1.08], o.beam || roof, { r: [0, 0, .62] }); this.box(w * .24, e * .74, .02, [0, e * .37, z + s * .012], C.ember, { em: o.lit == null ? .9 : o.lit }); }
      const n = Math.max(2, Math.round(l / w * 2.2)); for (let i = 0; i < n; i++) for (const s of [1, -1]) this.box(w * .05, e, w * .07, [s * w * .53, e / 2, (i / (n - 1) - .5) * l * .94], o.beam || roof); return this;
    }
    tower(r, h, wall, roof, o) { return this.cyl(r * .86, r, h, [0, h / 2, 0], wall, { n: 8 }).cyl(r * 1.12, r * 1.02, h * .12, [0, h, 0], wall, { n: 8 }).cone(r * 1.2, h * .55, [0, h * 1.32, 0], roof, { n: 8 }).box(r * .3, r * .5, .02, [0, h * .78, r * .9], C.ember, { em: (o && o.lit) || .8 }); }
    geo() { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('aCol', f(this.K, 3)); g.setAttribute('aExt', f(this.E, 4)); g.setAttribute('aEm', f(this.G, 1)); return g; }
  }
  const S = () => new Shape();

  /* ── 사람과 말 ── 키 1 */
  function man(s, y, o) {
    o = o || {}; const leg = o.leg || C.hide; if (!o.ride) for (const [x, k] of [[-.065, 1], [.065, -1]]) s.box(.085, .44, .10, [x, .22, 0], leg, { sw: k, py: .44 }); else for (const x of [-.13, .13]) s.box(.07, .32, .11, [x, y - .10, .03], leg, { r: [.3, 0, x > 0 ? .25 : -.25] });
    s.cyl(.10, .135, .36, [0, y + .18, 0], o.body || C.cloth, { t: o.t == null ? .6 : o.t, n: 7 }); s.box(.26, .05, .15, [0, y + .05, 0], C.dark); s.ball(.075, [0, y + .45, 0], C.skin);
    if (o.cloak !== 0) s.add(new T.CylinderGeometry(.09, .21, .54, 8, 1, true, PI * .5, PI), [0, y + .10, -.02], C.cloth, { t: 1 }).add(new T.CylinderGeometry(.088, .205, .54, 8, 1, true, PI * .5, PI), [0, y + .10, -.018], C.dark, { s: [-1, 1, 1], t: .8 });
    if (o.hair) s.ball(.083, [0, y + .47, -.022], o.hair).add(new T.ConeGeometry(.055, .16, 5), [0, y + .36, .055], o.hair, { r: [PI, 0, 0] }); if (o.helm) s.cone(.088, .15, [0, y + .55, 0], o.helm, { n: 8 }).cyl(.09, .09, .03, [0, y + .485, 0], C.goldd, { n: 8 }).box(.02, .07, .02, [0, y + .455, .08], o.helm);
    if (o.hat) s.cyl(.17, .18, .018, [0, y + .505, 0], C.blue, { n: 12 }).cone(.095, .17, [0, y + .58, 0], C.blue, { n: 9 }); if (o.spear) s.cyl(.011, .011, 1.24, [.19, y + .22, .06], C.pale, { n: 5 }).cone(.034, .14, [.19, y + .90, .06], C.steel, { n: 4 });
    if (o.shield) s.cyl(.17, .17, .03, [-.17, y + .16, .08], C.red, { r: [PI / 2, 0, .2], n: 14, t: .7 }).cyl(.045, .045, .05, [-.17, y + .16, .09], C.iron, { r: [PI / 2, 0, .2], n: 8 }); return s;
  }
  function horse(s, c, o) {
    o = o || {}; const m = o.mane || C.dark; s.add(new T.CapsuleGeometry ? new T.CapsuleGeometry(.14, .42, 3, 8) : new T.BoxGeometry(.24, .7, .26), [0, .64, 0], c, { r: [PI / 2, 0, 0], s: [1, 1, 1.05] }).box(.12, .38, .18, [0, .86, .36], c, { r: [.55, 0, 0] }).box(.10, .14, .30, [0, 1.02, .55], c, { r: [.42, 0, 0] }).box(.035, .36, .10, [0, .92, .27], m, { r: [.55, 0, 0] }).box(.05, .40, .07, [0, .58, -.42], m, { r: [.38, 0, 0] });
    const L = o.eight ? [[-.09, .30, 1], [.09, .30, -1], [-.10, .14, -1], [.10, .14, 1], [-.10, -.10, 1], [.10, -.10, -1], [-.09, -.26, -1], [.09, -.26, 1]] : [[-.08, .25, 1], [.08, .25, -1], [-.08, -.25, -1], [.08, -.25, 1]]; for (const [x, z, k] of L) s.box(.065, .56, .085, [x, .28, z], c, { sw: k, py: .56, pz: z }).box(.07, .07, .10, [x, .035, z + .01], C.black, { sw: k, py: .56, pz: z }); s.box(.27, .035, .32, [0, .79, 0], C.red, { t: .8 }); return s;
  }
  function wolf(s, c, d) { s.ball(.26, [0, .52, .12], c, { s: [.72, .78, 1.15] }).ball(.20, [0, .50, -.22], c, { s: [.72, .78, 1.2] }).ball(.17, [0, .70, .42], c, { s: [.85, .9, 1] }).box(.12, .10, .24, [0, .66, .60], d).box(.10, .035, .20, [0, .58, .585], C.red).cone(.055, .15, [-.08, .87, .38], d, { n: 4 }).cone(.055, .15, [.08, .87, .38], d, { n: 4 }); for (const x of [-.07, .07]) s.ball(.022, [x, .735, .56], C.ember, { em: 1.2, d: 0 }); for (const [x, z, k] of [[-.11, .22, 1], [.11, .22, -1], [-.10, -.30, -1], [.10, -.30, 1]]) s.box(.085, .44, .10, [x, .22, z], d, { sw: k, py: .44, pz: z }); s.tube([[0, .56, -.44], [0, .62, -.62], [0, .54, -.82]], [.07, .10, .02], 6, d); return s; }
  function ship(s, o) {
    o = o || {}; const w = o.wood || C.wood; s.hull([[-.50, .012, .18, .40], [-.42, .06, .05, .22], [-.24, .115, .005, .145], [0, .13, 0, .125], [.24, .115, .005, .145], [.42, .06, .05, .22], [.50, .012, .18, .40]], w).box(.18, .012, .70, [0, .118, 0], C.pale);
    s.tube([[0, .36, .495], [0, .50, .53], [0, .60, .57], [0, .63, .63]], [.022, .026, .03, .012], 6, o.trim || C.goldd).cone(.014, .07, [0, .665, .575], o.trim || C.goldd, { n: 4, r: [-.5, 0, 0] }).tube([[0, .36, -.495], [0, .48, -.55], [0, .55, -.52], [0, .53, -.47]], [.022, .022, .018, .01], 6, o.trim || C.goldd);
    for (let i = 0; i < 7; i++) for (const k of [-1, 1]) s.cyl(.052, .052, .016, [k * (.126 - Math.abs(i - 3) * .006), .145, -.27 + i * .09], i % 2 ? C.red : C.bone, { r: [0, 0, PI / 2], n: 10, t: i % 2 ? .6 : 0 });
    if (o.mast !== 0) { s.cyl(.011, .016, .78, [0, .50, .02], C.dark, { n: 6 }).box(.60, .016, .016, [0, .84, .03], C.dark); const n = 6; for (let i = 0; i < n; i++) { const g = new T.PlaneGeometry(.56 / n, .48, 1, 4), a = g.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j) + (i + .5) / n * .56 - .28, y = a.getY(j) / .24; a.setX(j, x); a.setZ(j, (1 - (x / .28) ** 2) * (1 - y * y * .45) * .13); } g.computeVertexNormals(); s.add(g, [0, .59, .035], i % 2 ? (o.sail || C.red) : (o.sail2 || C.white), { t: i % 2 && !o.sail ? .7 : 0 }); } } return s;
  }
  const MAKE = {
    rider: s => { horse(s, C.bay); man(s, .78, { ride: 1, helm: C.iron, spear: 1 }); }, valkyrie: s => { horse(s, C.white, { mane: C.bone }); man(s, .78, { ride: 1, helm: C.gold, spear: 1, shield: 1, body: C.steel, t: .4 }); },
    sleipnir: s => { horse(s, C.grey, { eight: 1, mane: C.furd }); man(s, .78, { ride: 1, helm: C.iron, t: .9 }); }, odin: s => { horse(s, C.grey, { eight: 1, mane: C.furd }); man(s, .78, { ride: 1, helm: C.gold, spear: 1, hair: C.bone, t: .9 }); },
    walker: s => man(s, .44, { hair: C.hide, t: .9 }).cyl(.012, .012, 1.05, [.19, .52, .07], C.pale, { n: 5 }), loki: s => man(s, .44, { hair: C.goldd, t: .9 }).box(.10, .05, .17, [-.065, .02, .03], C.gold, { sw: 1, py: .44, em: .5 }).box(.10, .05, .17, [.065, .02, .03], C.gold, { sw: -1, py: .44, em: .5 }),
    thor: s => man(s, .44, { hair: C.red, t: .9, body: C.iron }).cyl(.014, .014, .30, [.20, .62, .10], C.dark, { n: 5 }).box(.24, .12, .13, [.20, .80, .10], C.steel).add(new T.ConeGeometry(.07, .07, 4), [.20, .885, .10], C.steel, { s: [1.5, 1, .8] }),
    dwarf: s => { const M = new T.Matrix4().makeScale(1.25, .78, 1.25); s.at(M); man(s, .40, { hair: C.goldd, t: .7, cloak: 0 }); s.at(); s.cyl(.012, .012, .34, [.24, .36, .10], C.pale, { n: 5 }).box(.17, .09, .09, [.24, .54, .10], C.iron); }, smith: s => MAKE.dwarf(s),
    warrior: s => man(s, .44, { helm: C.iron, shield: 1, spear: 1, cloak: 0, t: .7 }), fiend: s => { man(s, .44, { helm: C.black, body: C.char, leg: C.char, cloak: 0, t: 0 }); s.flame([.19, .98, .06], .34).cyl(.014, .014, .9, [.19, .55, .06], C.dark, { n: 5 }).box(.20, .28, .05, [0, .63, .115], C.hot, { em: .9 }); },
    surt: s => { man(s, .44, { body: C.char, leg: C.char, t: 0, cloak: 0 }); s.box(.15, .24, .05, [0, .64, .125], C.hot, { em: 1 }).box(.05, .30, .05, [-.065, .22, .05], C.hot, { em: .9, sw: 1, py: .44 }).box(.05, .30, .05, [.065, .22, .05], C.hot, { em: .9, sw: -1, py: .44 }); s.flame([0, .92, -.02], .30).flame([-.11, .76, -.03], .2).flame([.11, .76, -.03], .2); s.box(.05, .86, .03, [.27, .98, .16], C.ember, { em: 1.3, r: [.35, 0, -.15] }).box(.16, .04, .05, [.235, .57, .02], C.dark, { r: [.35, 0, -.15] }); for (let i = 0; i < 4; i++) s.flame([.28 + i * .03, .72 + i * .16, .07 + i * .06], .24); },
    wolf: s => wolf(s, C.fur, C.furd), longship: s => ship(s), pyre: s => { ship(s, { mast: 0 }); s.box(.15, .07, .30, [0, .16, 0], C.dark); for (const [x, z, h] of [[0, 0, .62], [-.05, .15, .44], [.05, -.14, .48], [0, .28, .30], [.02, -.30, .28]]) s.flame([x, .17, z], h); },
    naglfar: s => { ship(s, { wood: C.bone, trim: C.furd, sail: C.black, sail2: C.furd }); for (let i = 0; i < 9; i++) { const M = new T.Matrix4().makeScale(.17, .17, .17); M.setPosition((i % 3 - 1) * .065, .12, -.30 + Math.floor(i / 3) * .17 - (i % 3) * .02); s.at(M); man(s, .44, { helm: C.ice, body: C.slate, leg: C.slate, cloak: 0, t: 0 }); s.at(); } },
    raven: s => { s.ball(.10, [0, 0, 0], C.black, { s: [.8, .7, 2] }).cone(.03, .12, [0, .01, .25], C.slate, { n: 4, r: [PI / 2, 0, 0] }); for (const k of [-1, 1]) s.raw(k > 0 ? [.04, .02, .10, .04, .02, -.10, .52, .05, -.06] : [-.04, .02, -.10, -.04, .02, .10, -.52, .05, -.06], C.black, { sw: k * 2 }); }
  };
  /* px 화면 크기 · len 앞뒤 길이(키의 몫) · step 한 걸음 */
  const KIND = { rider: { px: 58, step: 1.3 }, valkyrie: { px: 58, step: 1.3 }, sleipnir: { px: 74, step: 1.5 }, odin: { px: 78, step: 1.5 }, walker: { px: 48, step: .6 }, loki: { px: 56, step: .9 }, thor: { px: 66, step: .6 }, dwarf: { px: 48, step: .5 }, warrior: { px: 42, step: .6 }, fiend: { px: 44, step: .6 }, surt: { px: 118, step: .8 }, wolf: { px: 78, step: 1.1 }, longship: { px: 88, sea: 1 }, pyre: { px: 100, sea: 1 }, naglfar: { px: 128, sea: 1 } };
  const memo = {}; const get = k => memo[k] || (memo[k] = (() => { const s = S(); MAKE[k](s); return s.geo(); })());

  /* ── 이그드라실 ── 줄기, 세 뿌리, 가지. 잎 뭉치의 자리는 leaves 로 돌려준다 */
  function yggdrasil(dirs) {
    const s = S(), leaves = []; let q = 11; const r = () => (q = q * 16807 % 2147483647) / 2147483647; s.tube([[0, -.4, 0], [.05, .5, .03], [-.06, 1.5, .05], [.08, 2.6, -.04], [0, 3.7, .05], [-.04, 4.9, 0], [.02, 6.0, .04]], [1.25, .86, .70, .62, .54, .40, .20], 12, C.bark, { knot: .10 });
    dirs.forEach((a, i) => { const c = Math.cos(a), t = Math.sin(a), L = i < 3 ? 1 : .6, P = []; for (let k = 0; k <= 7; k++) { const u = k / 7, w = Math.sin(u * 7 + i * 2) * .22 * u; P.push([(c * (.5 + u * 3.3 * L) - t * w), .62 * (1 - u) ** 2 + .10 * Math.sin(u * 9 + i) - .12 * u, (t * (.5 + u * 3.3 * L) + c * w)]); } s.tube(P, [.50, .42, .33, .26, .20, .14, .09, .03].map(v => v * (L < 1 ? .6 : 1)), 8, C.bark, { knot: .08 }); });
    const limb = (p, a, e, len, rad, lv) => { const P = [p], n = 5; let x = p[0], y = p[1], z = p[2], A = a, E = e; for (let i = 0; i < n; i++) { A += (r() - .5) * .5; E += (r() - .42) * .28; x += Math.cos(A) * Math.cos(E) * len / n; y += Math.sin(E) * len / n; z += Math.sin(A) * Math.cos(E) * len / n; P.push([x, y, z]); if (lv && i > 1) leaves.push([x, y + .12, z, .40 + r() * .36]); } s.tube(P, P.map((_, i) => rad * (1 - i / (n + .6))), lv ? 5 : 7, lv ? C.barkd : C.bark); if (lv < 2) for (let k = 0; k < (lv ? 2 : 4); k++) { const j = 2 + Math.floor(r() * 3); limb(P[j], a + (r() - .5) * 2.2, .25 + r() * .5, len * .55, rad * .45, lv + 1); } leaves.push([x, y + .1, z, .62 + r() * .4]); };
    for (let i = 0; i < 11; i++) limb([0, 2.7 + i * .30, 0], i * 2.4, .30 + i * .075, 3.3 - i * .11, .27 - i * .011, 0); return { geo: s.geo(), leaves };
  }
  return { S, C, get, KIND, yggdrasil };
}
