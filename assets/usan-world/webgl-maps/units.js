/* 우산노트 · WebGL 지도의 이동체 v1.0 (2027-01-02) — 지도 위를 걷고 달리고 항해하는 작은 모형. 모두 코드로 빚으며 내려받는 모형은 없다
   · 앞은 +z, 위는 +y, 키(배는 길이)가 1 이다. 크기는 코어가 화면 픽셀로 정한다
   · 점마다 색(rgb)과 ext(진영 색을 입히는 몫, 흔들 팔다리의 부호, 축의 높이, 축의 z)를 가진다. 걸음과 노는 셰이더가 움직인다
   · KIND 의 값: px 화면 크기 · cols·rows 대열 · gap 앞뒤 간격 · lat 옆 간격(몸집의 몫) · at 'land'·'sea'·'air' · r 땅·바다를 살필 반지름 */
export const KIND = {
  inf:     { px: 27, cols: 3, rows: 5, gap: .62, lat: .52, at: 'land', r: .30, step: .62 },
  gun:     { px: 27, cols: 3, rows: 5, gap: .68, lat: .56, at: 'land', r: .30, step: .62 },
  walk:    { px: 27, cols: 2, rows: 4, gap: .74, lat: .60, at: 'land', r: .30, step: .58 },
  cav:     { px: 33, cols: 2, rows: 5, gap: .98, lat: .60, at: 'land', r: .36, step: 1.3 },
  camel:   { px: 36, cols: 1, rows: 5, gap: 1.06, lat: 0, at: 'land', r: .36, step: 1 },
  wagon:   { px: 34, cols: 1, rows: 4, gap: 1.25, lat: 0, at: 'land', r: .36, step: 1 },
  tank:    { px: 32, cols: 2, rows: 3, gap: 1.18, lat: .86, at: 'land', r: .36, step: 1 },
  galley:  { px: 62, cols: 3, rows: 1, gap: 1.1, lat: .62, at: 'sea', r: .50, step: .5 },
  cog:     { px: 50, cols: 2, rows: 1, gap: 1.1, lat: .70, at: 'sea', r: .48, step: 1 },
  sail:    { px: 46, cols: 1, rows: 2, gap: 1.2, lat: 0, at: 'sea', r: .48, step: 1 },
  carrack: { px: 60, cols: 1, rows: 3, gap: 1.12, lat: 0, at: 'sea', r: .50, step: 1 },
  junk:    { px: 52, cols: 3, rows: 1, gap: 1.1, lat: .66, at: 'sea', r: .50, step: 1 },
  steam:   { px: 60, cols: 1, rows: 3, gap: 1.1, lat: 0, at: 'sea', r: .50, step: 1 },
  war:     { px: 64, cols: 2, rows: 2, gap: 1.1, lat: .46, at: 'sea', r: .50, step: 1 },
  sub:     { px: 52, cols: 1, rows: 2, gap: 1.3, lat: 0, at: 'sea', r: .48, step: 1 },
  plane:   { px: 38, cols: 3, rows: 2, gap: 1.05, lat: 1.05, at: 'air', r: 0, step: 1 },
  /* 극지방 편. at 'ice' 는 땅과 얼어붙은 바다를 함께 걷는다. calm 은 얼음에 갇혀 떠내려가는 배라 물살을 그리지 않는다. 척수는 실제와 같다 */
  sloop:   { px: 50, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'sea', r: .42, step: 1 },
  bark:    { px: 62, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'sea', r: .48, step: 1 },
  bark2:   { px: 56, cols: 1, rows: 2, gap: 1.12, lat: 0, at: 'sea', r: .48, step: 1 },
  held:    { px: 62, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'sea', r: .42, step: 1, calm: 1 },
  held2:   { px: 56, cols: 2, rows: 1, gap: 1.1, lat: .72, at: 'sea', r: .42, step: 1, calm: 1 },
  boats:   { px: 30, cols: 1, rows: 3, gap: 1.25, lat: 0, at: 'sea', r: .42, step: 1 },
  boat:    { px: 34, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'sea', r: .42, step: 1 },
  tug:     { px: 52, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'sea', r: .42, step: 1 },
  breaker: { px: 62, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'sea', r: .42, step: 1 },
  dogs:    { px: 46, cols: 1, rows: 2, gap: 1.12, lat: 0, at: 'ice', r: .36, step: .9 },
  haul:    { px: 46, cols: 1, rows: 1, gap: 1.1, lat: 0, at: 'ice', r: .36, step: .8 },
  ponies:  { px: 46, cols: 1, rows: 2, gap: 1.12, lat: 0, at: 'ice', r: .36, step: .9 },
  trek:    { px: 27, cols: 2, rows: 4, gap: .74, lat: .60, at: 'ice', r: .30, step: .58 },
  trek2:   { px: 27, cols: 1, rows: 2, gap: .78, lat: 0, at: 'ice', r: .30, step: .58 },
  trek3:   { px: 27, cols: 1, rows: 3, gap: .78, lat: 0, at: 'ice', r: .30, step: .58 }
};
const SAME = { bark2: 'bark', held: 'bark', held2: 'bark', boats: 'boat', trek: 'walk', trek2: 'walk', trek3: 'walk' };

const C = { skin: [.62, .43, .31], iron: [.44, .46, .48], dark: [.10, .09, .08], wood: [.30, .18, .10], pale: [.50, .34, .20], hide: [.27, .16, .09], bay: [.33, .19, .11], sand: [.58, .43, .27], sailc: [.80, .74, .62], steel: [.35, .39, .43], olive: [.25, .27, .18], cloth: [.55, .50, .42], gold: [.72, .55, .25], red: [.40, .12, .09] };

export function buildUnits(T) {
  const cache = {};
  function shape() {
    const P = [], N = [], K = [], E = [], M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Euler(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    /* g 도형, [x,y,z] 자리, c 색, o {r 회전[x,y,z], s 크기[x,y,z], t 진영 색의 몫, sw 흔들림 부호, py·pz 흔드는 축} */
    function add(g, at, c, o) {
      o = o || {}; if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } U.set(...(o.r || [0, 0, 0])); Q.setFromEuler(U); M.compose(new T.Vector3(...at), Q, new T.Vector3(...(o.s || [1, 1, 1]))); nm.getNormalMatrix(M);
      const p = g.attributes.position, m = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); n.fromBufferAttribute(m, i).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(c[0], c[1], c[2]); E.push(o.t || 0, o.sw || 0, o.py || 0, o.pz || 0); } g.dispose(); return api;
    }
    const box = (w, h, d, at, c, o) => add(new T.BoxGeometry(w, h, d), at, c, o), cyl = (a, b, h, at, c, o) => add(new T.CylinderGeometry(a, b, h, (o && o.n) || 6, 1), at, c, o), ball = (r, at, c, o) => add(new T.IcosahedronGeometry(r, (o && o.d) || 0), at, c, o);
    /* 뱃몸: 옆에서 본 단면 [z, 반폭, 바닥, 갑판]을 이어 붙인다 */
    function hull(S, c, o) {
      const pos = [], tri = (a, b, d) => pos.push(...a, ...b, ...d), quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); }, ring = ([z, w, lo, hi]) => [[-w, hi, z], [-w * .72, (lo + hi) / 2, z], [0, lo, z], [w * .72, (lo + hi) / 2, z], [w, hi, z]];
      for (let i = 0; i < S.length - 1; i++) { const a = ring(S[i]), b = ring(S[i + 1]); for (let j = 0; j < 4; j++) quad(a[j], a[j + 1], b[j + 1], b[j]); quad(a[4], a[0], b[0], b[4]); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return add(g, [0, 0, 0], c, o);
    }
    /* 바람을 받아 부푼 돛 */
    function sail(w, h, at, c, o) { const g = new T.PlaneGeometry(w, h, 4, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2; p.setZ(i, (1 - x * x) * (1 - y * y * .6) * w * .24); if (o && o.taper) p.setX(i, p.getX(i) * (1 - (y + 1) * .5 * o.taper)); } g.computeVertexNormals(); const b = g.clone(); add(g, at, c, o); b.scale(1, 1, -1); b.scale(-1, 1, 1); for (let i = 0; i < b.attributes.position.count; i++) b.attributes.position.setZ(i, -b.attributes.position.getZ(i) - .004); b.index.array.reverse(); b.computeVertexNormals(); return add(b, at, c, o); }
    const api = { box, cyl, ball, hull, sail, add, done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(K, 3)); g.setAttribute('aExt', new T.Float32BufferAttribute(E, 4)); g.userData.tris = P.length / 9; return g; } };
    return api;
  }
  const PI = Math.PI;
  function man(s, y, o) { /* 사람 하나. y 는 엉덩이 높이(말 위에서는 안장) */
    o = o || {}; if (!o.ride) [[-.055, 1], [.055, -1]].forEach(([x, k]) => s.box(.075, .42, .09, [x, .21, 0], o.leg || C.cloth, { sw: k, py: .42 })); else [[-.11, 0], [.11, 0]].forEach(([x]) => s.box(.06, .30, .10, [x, y - .10, .02], o.leg || C.cloth, { r: [.3, 0, x > 0 ? .25 : -.25] }));
    s.box(.21, .32, .13, [0, y + .16, 0], o.body || C.cloth, { t: o.t == null ? .85 : o.t }); s.ball(.068, [0, y + .41, 0], C.skin);
    return s;
  }
  function horse(s, c) { s.box(.20, .24, .66, [0, .60, 0], c).box(.11, .34, .16, [0, .80, .36], c, { r: [.55, 0, 0] }).box(.095, .13, .27, [0, .94, .52], c, { r: [.35, 0, 0] }).box(.04, .30, .05, [0, .56, -.36], C.dark, { r: [.25, 0, 0] }); [[-.07, .25, 1], [.07, .25, -1], [-.07, -.25, -1], [.07, -.25, 1]].forEach(([x, z, k]) => s.box(.06, .50, .075, [x, .25, z], c, { sw: k, py: .50, pz: z })); return s; }
  const MAKE = {
    inf(s) { man(s, .42); s.cyl(.075, .085, .06, [0, .88, 0], C.iron).cyl(.03, .07, .05, [0, .93, 0], C.iron); s.cyl(.011, .011, 1.02, [.15, .62, .05], C.pale, { n: 4 }).cyl(0, .03, .09, [.15, 1.17, .05], C.iron, { n: 4 }); s.cyl(.14, .14, .03, [-.13, .56, .09], C.pale, { n: 8, r: [PI / 2, 0, 0], t: .9 }); },
    gun(s) { man(s, .42, { leg: C.olive, t: .55, body: C.olive }); s.cyl(.06, .095, .06, [0, .87, 0], C.olive, { n: 7 }); s.box(.03, .05, .52, [.10, .60, .10], C.wood, { r: [-.5, 0, 0] }); s.box(.15, .17, .07, [0, .62, -.10], C.hide); },
    walk(s) { man(s, .42, { t: .7 }); s.cyl(.10, .15, .30, [0, .36, 0], C.cloth, { t: .7, n: 7 }); s.ball(.078, [0, .845, -.012], C.cloth); s.cyl(.011, .011, .86, [.17, .43, .08], C.pale, { n: 4, r: [.08, 0, 0] }); },
    cav(s) { horse(s, C.bay); man(s, .74, { ride: 1 }); s.cyl(0, .075, .13, [0, 1.23, 0], C.iron); s.box(.24, .03, .30, [0, .735, 0], C.red, { t: .7 }); s.cyl(.010, .010, .95, [.17, 1.02, .16], C.pale, { n: 4, r: [.75, 0, 0] }); },
    camel(s) { const c = C.sand; s.box(.20, .22, .56, [0, .62, 0], c); s.ball(.13, [0, .78, .10], c, { s: [.8, 1, 1] }).ball(.13, [0, .78, -.13], c, { s: [.8, 1, 1] }); s.box(.08, .10, .34, [0, .72, .38], c, { r: [-.5, 0, 0] }).box(.07, .30, .08, [0, .90, .52], c).box(.08, .09, .20, [0, 1.03, .59], c); s.box(.44, .20, .30, [0, .68, -.02], C.red, { t: .42 }).box(.30, .10, .24, [0, .84, -.02], C.cloth, { t: .2 }); [[-.07, .21, 1], [.07, .21, -1], [-.07, -.21, 1], [.07, -.21, -1]].forEach(([x, z, k]) => s.box(.055, .54, .06, [x, .27, z], c, { sw: k, py: .54, pz: z })); },
    wagon(s) { s.box(.30, .06, .60, [0, .30, -.22], C.wood); s.add(new T.CylinderGeometry(.20, .20, .56, 8, 1, false, -PI / 2, PI), [0, .34, -.22], C.sailc, { r: [PI / 2, 0, PI], t: .25 }); [[-.19, -.40], [.19, -.40], [-.19, -.04], [.19, -.04]].forEach(([x, z]) => s.cyl(.15, .15, .04, [x, .15, z], C.wood, { r: [0, 0, PI / 2], n: 9 })); const q = C.hide; s.box(.17, .20, .44, [0, .38, .40], q).box(.10, .15, .20, [0, .48, .66], q); [[-.06, .54, 1], [.06, .54, -1], [-.06, .26, -1], [.06, .26, 1]].forEach(([x, z, k]) => s.box(.055, .30, .06, [x, .15, z], q, { sw: k, py: .30, pz: z })); s.box(.03, .03, .30, [0, .32, .12], C.wood); },
    tank(s) { const c = C.olive; [-.24, .24].forEach(x => s.box(.15, .19, .92, [x, .12, 0], C.dark)); s.box(.50, .16, .84, [0, .25, 0], c, { t: .28 }).box(.46, .05, .50, [0, .34, -.10], c, { t: .28 }).box(.32, .15, .36, [0, .43, -.02], c, { t: .38 }).cyl(.07, .07, .05, [.05, .53, -.08], c, { n: 8 }).cyl(.022, .026, .52, [0, .45, .40], C.steel, { r: [PI / 2, 0, 0] }); },
    galley(s) { s.hull([[-.48, .03, .10, .24], [-.40, .07, .02, .17], [-.15, .095, 0, .13], [.20, .09, 0, .13], [.40, .045, .02, .15], [.54, .006, .04, .10]], C.wood); s.box(.13, .012, .78, [0, .135, -.03], C.pale); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) s.box(.21, .008, .014, [k * .18, .075, -.34 + i * .078], C.pale, { r: [0, 0, k * -.32], sw: 2 * k, py: .12, pz: -.34 + i * .078 }); s.cyl(.010, .013, .50, [0, .38, .03], C.wood, { n: 5 }).sail(.44, .28, [0, .46, .05], C.sailc, { t: .55 }).box(.48, .014, .014, [0, .605, .04], C.wood); },
    cog(s) { s.hull([[-.44, .07, .08, .30], [-.28, .15, .01, .23], [0, .17, 0, .20], [.28, .13, .02, .24], [.46, .015, .10, .32]], C.pale); s.box(.24, .07, .18, [0, .30, -.34], C.wood).cyl(.012, .016, .70, [0, .54, .02], C.wood, { n: 5 }).sail(.46, .40, [0, .58, .05], C.sailc, { t: .6 }).box(.50, .016, .016, [0, .785, .035], C.wood); },
    sail(s) { s.hull([[-.44, .03, .16, .28], [-.28, .09, .03, .18], [0, .12, 0, .14], [.28, .08, .03, .18], [.46, .015, .18, .32]], C.pale); s.cyl(.010, .014, .58, [0, .42, .04], C.wood, { n: 5 }).sail(.46, .32, [0, .50, .07], C.sailc, { t: .45 }).box(.50, .014, .014, [0, .665, .055], C.wood); },
    carrack(s) { s.hull([[-.46, .09, .10, .36], [-.34, .125, .02, .30], [-.10, .135, 0, .20], [.18, .125, .01, .20], [.36, .08, .05, .27], [.48, .012, .16, .30]], C.wood); s.box(.17, .05, .20, [0, .375, -.36], C.pale).box(.262, .016, .60, [0, .215, -.06], C.gold, { t: .5 }); [[-.32, .44, .24, .17], [-.02, .60, .38, .26], [.26, .48, .30, .20]].forEach(([z, h, w, k]) => { s.cyl(.009, .014, h, [0, .22 + h / 2, z], C.wood, { n: 5 }); s.sail(w, k, [0, .22 + h * .48, z + .03], C.sailc, { t: .30 }).sail(w * .72, k * .6, [0, .22 + h * .88, z + .03], C.sailc, { t: .12 }); }); s.cyl(.006, .010, .30, [0, .36, .58], C.wood, { n: 4, r: [1.15, 0, 0] }); },
    junk(s) { s.hull([[-.46, .11, .12, .32], [-.30, .14, .02, .22], [0, .15, 0, .17], [.30, .13, .02, .20], [.46, .09, .10, .28]], C.hide); s.box(.20, .09, .20, [0, .28, -.33], C.red, { t: .5 }); [[-.16, .46, .32], [.16, .52, .36]].forEach(([z, h, w]) => { s.cyl(.010, .013, h, [0, .16 + h / 2, z], C.wood, { n: 5 }).sail(w, h * .78, [.02, .18 + h * .52, z + .03], C.sailc, { t: .55, taper: .22 }); for (let i = 0; i < 4; i++) s.box(w * (1 - i * .05), .008, .012, [.02, .24 + i * h * .20, z + .09], C.wood); }); },
    steam(s) { s.hull([[-.48, .06, .06, .20], [-.30, .095, 0, .17], [.10, .10, 0, .16], [.36, .06, .02, .19], [.52, .006, .06, .23]], C.dark); s.box(.19, .014, .84, [0, .175, 0], C.pale, { t: .4 }).box(.11, .05, .22, [0, .20, -.04], C.sailc).cyl(.028, .030, .20, [0, .30, -.02], C.dark, { n: 8 }); [[-.24, .40], [.22, .44]].forEach(([z, h]) => s.cyl(.007, .011, h, [0, .16 + h / 2, z], C.wood, { n: 5 }).sail(.28, h * .5, [0, .18 + h * .52, z + .02], C.sailc, { t: .25 })); },
    war(s) { s.hull([[-.50, .045, .05, .13], [-.30, .070, 0, .13], [.05, .072, 0, .135], [.32, .044, .02, .15], [.54, .004, .07, .18]], C.steel, { t: .18 }); s.box(.085, .05, .30, [0, .16, -.02], C.steel, { t: .25 }).box(.06, .10, .08, [0, .22, .06], C.steel, { t: .25 }).cyl(.006, .010, .20, [0, .36, .05], C.dark, { n: 5 }); [-.06, -.14].forEach(z => s.cyl(.022, .025, .12, [0, .245, z], C.dark, { n: 7 })); [[.20, 1], [.30, 1], [-.28, -1]].forEach(([z, k]) => s.box(.065, .035, .075, [0, .165, z], C.steel).box(.010, .010, .11, [.014, .175, z + k * .08], C.dark).box(.010, .010, .11, [-.014, .175, z + k * .08], C.dark)); },
    sub(s) { s.hull([[-.52, .008, .05, .08], [-.30, .042, .01, .09], [.10, .046, 0, .095], [.38, .030, .01, .09], [.54, .004, .05, .08]], C.steel, { t: .22 }); s.box(.045, .075, .13, [0, .125, .02], C.steel, { t: .35 }).cyl(.004, .004, .10, [0, .20, .03], C.dark, { n: 4 }).box(.014, .020, .06, [0, .11, .18], C.dark); },
    plane(s) { const y = .2; s.cyl(.035, .060, .74, [0, y, 0], C.olive, { r: [-PI / 2, 0, 0], n: 8, t: .2 }).cyl(.045, .056, .08, [0, y, .38], C.dark, { r: [PI / 2, 0, 0], n: 8 }); s.box(1.02, .020, .18, [0, y - .01, .12], C.olive, { t: .35 }).box(.36, .016, .11, [0, y + .01, -.33], C.olive, { t: .35 }).box(.016, .15, .12, [0, y + .08, -.33], C.olive, { t: .6 }).ball(.05, [0, y + .055, .06], C.steel, { s: [.8, .8, 1.6] }); }
    ,
    /* 돛대 하나, 세로돛과 삼각돛: 이외아호 */
    sloop(s) { s.hull([[-.44, .055, .07, .22], [-.28, .10, .01, .17], [0, .115, 0, .14], [.28, .08, .02, .17], [.46, .010, .12, .24]], C.pale); s.box(.12, .012, .62, [0, .150, -.03], C.wood).cyl(.010, .014, .74, [0, .50, .10], C.wood, { n: 5 }).cyl(.007, .007, .22, [0, .245, .54], C.wood, { n: 4, r: [PI / 2 - .18, 0, 0] });
      const tri = (a, b, c, t) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals(); s.add(g, [0, 0, 0], C.sailc, { t }); }; tri([.012, .24, .08], [.055, .24, -.40], [.030, .66, -.24], .35); tri([.012, .24, .08], [.030, .66, -.24], [.012, .78, .08], .35); tri([.012, .30, .14], [.012, .25, .62], [.012, .80, .12], .2); s.box(.04, .035, .05, [0, .165, -.20], C.red, { t: .5 }); },
    /* 돛대 셋에 굴뚝 하나: 프람 · 에러버스 · 테러 · 인듀어런스 */
    bark(s) { s.hull([[-.46, .065, .08, .27], [-.32, .105, .01, .22], [-.05, .115, 0, .18], [.22, .100, .01, .19], [.40, .050, .04, .24], [.50, .008, .14, .28]], C.dark); s.box(.19, .012, .70, [0, .195, -.04], C.pale, { t: .25 }).box(.13, .05, .16, [0, .235, -.30], C.wood).cyl(.024, .028, .16, [0, .28, -.16], C.dark, { n: 8 }).cyl(.006, .008, .24, [0, .30, .56], C.wood, { n: 4, r: [PI / 2 - .30, 0, 0] });
      [[.26, .58, .30], [.02, .64, .32], [-.30, .48, 0]].forEach(([z, h, w]) => { s.cyl(.008, .012, h, [0, .19 + h / 2, z], C.wood, { n: 5 }); if (w) { s.sail(w, h * .34, [0, .19 + h * .40, z + .03], C.sailc, { t: .22 }); s.sail(w * .78, h * .28, [0, .19 + h * .76, z + .03], C.sailc, { t: .22 }); } else s.box(.010, h * .52, .20, [0, .19 + h * .50, z - .10], C.sailc, { t: .22 }); }); },
    /* 노와 돛 하나의 작은 보트 */
    boat(s) { s.hull([[-.46, .03, .08, .22], [-.26, .13, .01, .17], [.05, .15, 0, .15], [.30, .10, .02, .18], [.48, .012, .12, .26]], C.sailc); s.cyl(.012, .016, .52, [0, .40, .08], C.wood, { n: 5 }).sail(.36, .30, [0, .46, .11], C.sailc, { t: .45 }); [[-.05, -.26], [.05, -.10], [-.04, .24]].forEach(([x, z]) => s.box(.09, .12, .09, [x, .20, z], C.hide, { t: .5 }).ball(.05, [x, .30, z], C.skin)); },
    tug(s) { s.hull([[-.46, .09, .05, .20], [-.28, .125, 0, .16], [.08, .125, 0, .17], [.34, .075, .02, .22], [.50, .008, .10, .29]], C.dark); s.box(.21, .012, .78, [0, .175, -.02], C.pale).box(.15, .11, .26, [0, .235, .04], C.sailc).box(.12, .07, .10, [0, .325, .10], C.sailc, { t: .3 }).cyl(.042, .048, .22, [0, .36, -.06], C.red, { n: 9, t: .6 }); [[.24, .44], [-.26, .36]].forEach(([z, h]) => s.cyl(.006, .010, h, [0, .17 + h / 2, z], C.wood, { n: 5 })); },
    /* 쇄빙연구선: 붉은 몸, 높은 선교, 뒤쪽 헬기 갑판 */
    breaker(s) { const q = [.46, .055, .045]; s.hull([[-.48, .10, .03, .16], [-.30, .115, 0, .16], [.10, .115, 0, .18], [.32, .085, .02, .22], [.50, .010, .14, .27]], q); s.box(.20, .012, .34, [0, .168, -.30], C.olive).box(.19, .15, .26, [0, .245, .08], [.78, .78, .76]).box(.205, .05, .10, [0, .345, .13], C.steel).box(.10, .07, .10, [0, .35, .01], q).cyl(.006, .009, .18, [0, .46, .10], C.dark, { n: 5 }).cyl(.010, .012, .18, [.06, .26, -.14], C.gold, { n: 5, r: [.7, 0, 0] }); },
    /* 개썰매: 개 여섯 마리, 짐 실은 썰매, 뒤에서 미는 사람 */
    dogs(s) { for (let i = 0; i < 6; i++) { const x = i % 2 ? .07 : -.07, z = .12 + (i >> 1) * .17, c = [C.dark, C.hide, C.cloth][i % 3]; s.box(.055, .07, .13, [x, .13, z], c).box(.042, .055, .06, [x, .17, z + .085], c).box(.016, .06, .02, [x, .19, z - .075], c, { r: [.5, 0, 0] }); [[-.018, .045, 1], [.018, -.045, -1]].forEach(([a, b, k]) => s.box(.018, .10, .022, [x + a, .05, z + b], c, { sw: k, py: .10, pz: z + b })); }
      s.box(.008, .008, .62, [0, .10, .18], C.pale); s.box(.15, .02, .34, [0, .085, -.19], C.wood).box(.13, .10, .27, [0, .145, -.19], C.red, { t: .7 }); [-.065, .065].forEach(x => s.box(.014, .05, .42, [x, .03, -.18], C.wood)); const g = -.45; [[-.03, 1], [.03, -1]].forEach(([x, k]) => s.box(.042, .19, .05, [x, .10, g], C.hide, { sw: k, py: .20, pz: g })); s.box(.11, .16, .08, [0, .28, g], C.cloth, { t: .7 }).ball(.040, [0, .40, g], C.skin).ball(.046, [0, .41, g - .012], C.hide); },
    /* 사람이 끄는 썰매: 앞에 넷, 뒤에 하나 */
    haul(s) { const one = (x, z, k) => { [[-.028, k], [.028, -k]].forEach(([a, w]) => s.box(.040, .19, .05, [x + a, .10, z], C.hide, { sw: w, py: .20, pz: z })); s.box(.10, .16, .075, [x, .275, z + .01], C.cloth, { t: .75, r: [.20, 0, 0] }).ball(.038, [x, .395, z + .03], C.skin); }; one(-.09, .44, 1); one(.09, .40, -1); one(-.09, .18, -1); one(.09, .14, 1); one(0, -.47, 1); s.box(.008, .008, .52, [-.05, .22, .12], C.pale, { r: [-.12, 0, 0] }).box(.008, .008, .48, [.05, .22, .10], C.pale, { r: [-.12, 0, 0] }); s.box(.16, .02, .40, [0, .075, -.17], C.wood).box(.14, .11, .32, [0, .140, -.17], C.pale, { t: .25 }); [-.07, .07].forEach(x => s.box(.014, .04, .48, [x, .03, -.16], C.wood)); },
    /* 조랑말 썰매 */
    ponies(s) { const k = .44, z0 = .22, c = C.bay; s.box(.10, .13, .32, [0, .30, z0], c).box(.055, .17, .08, [0, .41, z0 + .17], c, { r: [.55, 0, 0] }).box(.05, .065, .14, [0, .48, z0 + .25], c, { r: [.35, 0, 0] }).box(.03, .15, .03, [0, .27, z0 - .18], C.dark, { r: [.25, 0, 0] }); [[-.035, .12, 1], [.035, .12, -1], [-.035, -.12, -1], [.035, -.12, 1]].forEach(([x, z, w]) => s.box(.030, .25, .038, [x, .125, z0 + z], c, { sw: w, py: .25, pz: z0 + z })); [-.05, .05].forEach(x => s.box(.006, .006, .30, [x, .17, -.03], C.pale)); s.box(.15, .02, .32, [0, .075, -.28], C.wood).box(.13, .11, .26, [0, .14, -.28], C.red, { t: .55 }); [-.065, .065].forEach(x => s.box(.014, .04, .38, [x, .03, -.27], C.wood)); [[-.028, 1], [.028, -1]].forEach(([a, w]) => s.box(.040, .19, .05, [.13 + a, .10, z0 + .05], C.hide, { sw: w, py: .20, pz: z0 + .05 })); s.box(.10, .16, .075, [.13, .28, z0 + .05], C.cloth, { t: .7 }).ball(.038, [.13, .395, z0 + .05], C.skin); }
  };
  return { get(kind) { kind = SAME[kind] || kind; if (!cache[kind]) { const s = shape(); MAKE[kind](s); cache[kind] = s.done(); } return cache[kind]; }, dispose() { Object.values(cache).forEach(g => g.dispose()); } };
}
