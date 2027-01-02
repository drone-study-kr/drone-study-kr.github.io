/* 우산노트 · 다음 지도의 이동체와 유적 v1.0 (2027-01-02) — units.js 의 16종에 더하는 것. 단위와 값의 뜻은 units.js 첫머리와 같다
   · 코드로 빚는 것: 남북전쟁의 보병 · 기병 · 포병, 조총병, 방패와 곤봉을 든 보병(중앙아메리카 · 안데스), 벽돌 요새, 묘비
   · units.bin 에서 읽는 것: 한국사 편의 판옥선 · 거북선 · 안택선 · 관선, 시대 키트의 보선과 유적(scripts/bake_next_units.py 가 줄여 담은 것)
   · at 'site' 는 움직이지 않는 유적이다. 실제 자리에만 작게 세운다(M03). px 는 너비와 높이 가운데 큰 쪽 */
const ship = (px, o) => Object.assign({ px, cols: 1, rows: 2, gap: 1.12, lat: .62, at: 'sea', r: .46, step: 1, bin: 1 }, o), site = (px, o) => Object.assign({ px, cols: 1, rows: 1, at: 'site', r: 0, step: 1, bin: 1 }, o);
export const KIND_NEXT = {
  uinf: { px: 27, cols: 3, rows: 5, gap: .60, lat: .52, at: 'land', r: .30, step: .62 },
  ucav: { px: 33, cols: 2, rows: 3, gap: .98, lat: .60, at: 'land', r: .36, step: 1.3 },
  uart: { px: 37, cols: 1, rows: 2, gap: 1.72, lat: 0, at: 'land', r: .40, step: 1 },
  ashi: { px: 27, cols: 3, rows: 5, gap: .62, lat: .52, at: 'land', r: .30, step: .62 },
  club: { px: 27, cols: 3, rows: 5, gap: .62, lat: .54, at: 'land', r: .30, step: .62 },
  panok: ship(44, { cols: 2, rows: 2 }), turtle: ship(44, { rows: 1 }), atake: ship(50, { rows: 1 }), seki: ship(40, { cols: 2, rows: 2 }), baochuan: ship(62), qship: ship(54),
  templo: site(78), hagia: site(68), notredame: site(64), citadel: site(68), trebuchet: site(58), sungnyemun: site(64), stupa: site(58), fort: site(58, { bin: 0 }), graves: site(58, { bin: 0 })
};

export function makeNext({ man, horse, C, PI }) {
  const navy = [.13, .15, .20], brass = [.60, .42, .18], brick = [.42, .20, .14], stone = [.46, .44, .40], W = C.wood;
  const kepi = (s, y, z) => s.cyl(.066, .078, .085, [0, y, z], navy, { n: 7, t: .75, r: [.16, 0, 0] }).box(.09, .012, .06, [0, y - .03, z + .085], C.dark);
  /* 총: 어깨에 멘 것. 개머리판 · 총열 · 총검 */ const rifle = s => s.box(.035, .07, .22, [.13, .53, .02], W, { r: [-1.15, 0, 0] }).cyl(.011, .013, .66, [.13, .83, -.10], C.iron, { n: 4, r: [-.30, 0, 0] }).cyl(0, .009, .16, [.13, 1.22, -.215], C.steel, { n: 3, r: [-.30, 0, 0] });
  const wheel = (s, x, z, r) => { s.cyl(r, r, .035, [x, r, z], W, { r: [0, 0, PI / 2], n: 12 }).cyl(r * .80, r * .80, .040, [x, r, z], [.16, .10, .06], { r: [0, 0, PI / 2], n: 12 }); for (let i = 0; i < 3; i++) s.box(.045, r * 1.66, .022, [x, r, z], C.pale, { r: [i * PI / 3, 0, 0] }); return s.cyl(.035, .035, .07, [x, r, z], C.dark, { r: [0, 0, PI / 2], n: 6 }); };
  /* 끄는 말: horse() 보다 작고 목띠와 끈을 맸다 */ const team = (s, x, z, c, k) => { s.box(.15, .18, .46, [x, .44, z], c).box(.08, .24, .12, [x, .58, z + .25], c, { r: [.55, 0, 0] }).box(.07, .10, .19, [x, .68, z + .36], c, { r: [.35, 0, 0] }).box(.03, .22, .035, [x, .40, z - .25], C.dark, { r: [.25, 0, 0] }).cyl(.105, .105, .05, [x, .47, z + .15], C.dark, { n: 7, r: [PI / 2 - .3, 0, 0] }); [[-.05, .17, 1], [.05, .17, -1], [-.05, -.17, -1], [.05, -.17, 1]].forEach(([a, b, q]) => s.box(.042, .36, .052, [x + a, .18, z + b], c, { sw: q * k, py: .36, pz: z + b })); return s; };
  return {
    uinf(s) { man(s, .42, { leg: [.34, .38, .46], body: navy, t: .8 }); kepi(s, .885, 0); rifle(s); s.box(.16, .15, .07, [0, .64, -.10], C.hide).cyl(.035, .035, .19, [0, .735, -.10], C.cloth, { r: [0, 0, PI / 2], n: 6 }); s.box(.10, .09, .05, [-.11, .43, -.03], C.dark); },
    ucav(s) { horse(s, C.bay); man(s, .74, { ride: 1, leg: [.34, .38, .46], body: navy, t: .8 }); kepi(s, 1.205, 0); s.box(.25, .025, .34, [0, .73, -.02], navy, { t: .55 }).box(.20, .05, .10, [0, .77, -.20], C.cloth); /* 뽑아 든 기병도 */ s.box(.05, .24, .06, [.15, 1.06, .06], navy, { r: [-.9, 0, 0], t: .8 }).box(.014, .46, .030, [.15, 1.36, .20], C.steel, { r: [.22, 0, 0] }).cyl(.030, .030, .02, [.15, 1.13, .15], brass, { n: 6 }); /* 등에 멘 기병총 */ s.box(.03, .40, .04, [-.06, .90, -.09], W, { r: [0, 0, .5] }); },
    uart(s) { /* 앞차와 말 두 필, 뒤에 매단 12파운드 포(1857년식), 곁을 걷는 포병 둘. 말의 수는 줄인 모식이다 */
      team(s, -.13, .78, C.bay, 1); team(s, .13, .78, C.hide, -1); s.box(.030, .030, .62, [0, .36, .44], W).box(.34, .025, .03, [0, .36, .46], W);
      wheel(s, -.20, .08, .17); wheel(s, .20, .08, .17); s.box(.36, .04, .05, [0, .17, .08], W).box(.27, .15, .20, [0, .29, .08], W, { t: .22 }).box(.29, .02, .22, [0, .375, .08], C.dark);
      wheel(s, -.21, -.62, .21); wheel(s, .21, -.62, .21); s.box(.40, .05, .06, [0, .21, -.62], W).box(.09, .08, .62, [0, .23, -.28], W, { r: [-.05, 0, 0] });
      s.cyl(.050, .078, .62, [0, .315, -.74], brass, { r: [-PI / 2 - .04, 0, 0], n: 10 }).cyl(.060, .060, .05, [0, .327, -1.04], brass, { r: [-PI / 2, 0, 0], n: 10 }).ball(.040, [0, .305, -.40], brass);
      const gunner = (x, z, k) => { [[-.042, 1], [.042, -1]].forEach(([a, q]) => s.box(.058, .32, .07, [x + a, .16, z], [.34, .38, .46], { sw: q * k, py: .32, pz: z })); s.box(.16, .245, .10, [x, .44, z], navy, { t: .8 }).ball(.052, [x, .635, z], C.skin).cyl(.050, .060, .062, [x, .70, z], navy, { n: 7, t: .75 }); }; gunner(-.36, -.28, 1); gunner(.36, -.10, -1); s.cyl(.010, .010, .62, [.42, .46, -.10], C.pale, { n: 4, r: [.35, 0, 0] }).cyl(.030, .030, .07, [.42, .75, .005], C.cloth, { n: 6, r: [.35, 0, 0] }); },
    ashi(s) { man(s, .42, { leg: C.dark, body: [.20, .17, .15], t: .55 }); s.box(.23, .15, .145, [0, .47, 0], [.16, .13, .11], { t: .6 }); /* 진가사 */ s.cyl(.012, .165, .085, [0, .895, 0], [.14, .11, .09], { n: 9, t: .25 }); /* 화승총 */ s.box(.032, .055, .24, [.12, .60, .06], W, { r: [-.55, 0, 0] }).cyl(.011, .011, .56, [.12, .78, .28], C.iron, { n: 4, r: [PI / 2 - .55, 0, 0] }); s.box(.012, .30, .16, [0, 1.03, -.13], C.sailc, { t: .9 }).cyl(.007, .007, .62, [0, .87, -.10], W, { n: 3 }); },
    club(s) { man(s, .42, { leg: C.skin, body: C.cloth, t: .6 }); s.cyl(.10, .15, .17, [0, .40, 0], C.cloth, { n: 7, t: .6 }); s.cyl(.071, .071, .035, [0, .862, 0], C.red, { n: 7, t: .8 }).ball(.060, [0, .885, -.012], C.dark); s.cyl(.145, .145, .026, [-.15, .56, .08], C.pale, { n: 10, r: [PI / 2, 0, 0], t: .55 }).cyl(.05, .05, .034, [-.15, .56, .085], C.red, { n: 7, r: [PI / 2, 0, 0], t: .8 }); s.cyl(.012, .012, .34, [.15, .60, .08], W, { n: 4, r: [.35, 0, 0] }).box(.060, .24, .026, [.15, .86, .175], W, { r: [.35, 0, 0] }).box(.078, .20, .010, [.15, .86, .175], C.dark, { r: [.35, 0, 0] }); },
    /* 섬터 요새처럼 다섯 모난 벽돌 요새. 포구멍은 두 줄 */
    fort(s) { s.cyl(.50, .52, .06, [0, .03, 0], stone, { n: 5 }); for (let i = 0; i < 5; i++) { const a = (i + .5) * PI * .4, x = Math.sin(a), z = Math.cos(a), w = .535; s.box(w, .26, .075, [x * .365, .19, z * .365], brick, { r: [0, a, 0] }).box(w + .02, .022, .10, [x * .365, .33, z * .365], stone, { r: [0, a, 0] }); for (let j = -2; j <= 2; j++) for (const y of [.14, .24]) s.box(.030, .040, .012, [x * .407 + z * j * .095, y, z * .407 - x * j * .095], C.dark, { r: [0, a, 0] }); } s.cyl(.33, .33, .02, [0, .07, 0], [.36, .32, .24], { n: 5 }).box(.20, .12, .07, [0, .13, -.18], brick).cyl(.007, .009, .42, [.06, .32, .05], W, { n: 4 }).box(.15, .085, .008, [.14, .48, .05], C.sailc, { t: .7 }); },
    /* 십자가를 새긴 둥근 묘비 */
    graves(s) { const stone = [.80, .77, .70]; [[0, .08, .24, .3], [-.30, -.06, .18, -.4], [.29, -.04, .20, .5], [-.14, -.30, .16, .1], [.16, -.28, .17, -.3]].forEach(([x, z, r, a]) => { s.ball(r * .72, [x, r * .62, z], stone, { s: [.95, 1.18, .52], r: [0, a, 0], d: 1 }); const f = r * .40, q = [x + Math.sin(a) * f, r * .70, z + Math.cos(a) * f]; s.box(r * .12, r * .74, r * .05, q, C.dark, { r: [0, a, 0] }).box(r * .50, r * .12, r * .05, [q[0], q[1] + r * .10, q[2]], C.dark, { r: [0, a, 0] }); }); }
  };
}

/* units.bin → 이름마다 three.js 도형. 면마다 법선을 세우고, 필요한 이름만 푼다 */
let file = null; export async function loadBin(T, kinds) {
  const want = kinds.filter(k => KIND_NEXT[k] && KIND_NEXT[k].bin), out = {}; if (!want.length) return out;
  const B = await (file || (file = fetch(new URL('units.bin?v=1', import.meta.url)).then(r => { if (!r.ok) throw new Error('units.bin ' + r.status); return r.arrayBuffer(); }).catch(e => { file = null; throw e; }))), D = new DataView(B), h = D.getUint32(0, true); let at = 4 + h;
  for (const { k, n } of JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, h)))) { const o = at; at += n * 22; if (!want.includes(k)) continue;
    const P = new Float32Array(n * 9), N = new Float32Array(n * 9), K = new Float32Array(n * 9), E = new Float32Array(n * 12);
    for (let i = 0; i < n; i++) { const a = o + i * 22, p = i * 9; for (let j = 0; j < 9; j++) P[p + j] = D.getInt16(a + j * 2, true) / 20000; const ux = P[p + 3] - P[p], uy = P[p + 4] - P[p + 1], uz = P[p + 5] - P[p + 2], vx = P[p + 6] - P[p], vy = P[p + 7] - P[p + 1], vz = P[p + 8] - P[p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
      for (let j = 0; j < 3; j++) { N[p + j * 3] = x / l; N[p + j * 3 + 1] = y / l; N[p + j * 3 + 2] = z / l; for (let c = 0; c < 3; c++) K[p + j * 3 + c] = (D.getUint8(a + 18 + c) / 255) ** 2; E[i * 12 + j * 4] = D.getUint8(a + 21) / 255; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aCol', new T.BufferAttribute(K, 3)); g.setAttribute('aExt', new T.BufferAttribute(E, 4)); g.userData.tris = n; out[k] = g; }
  return out;
}
