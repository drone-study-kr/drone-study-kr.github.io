/* 우산노트 · 극지방 탐험 시리즈의 이동체 v1.0 (2027-01-03) — 공용 units.js 는 고치지 않고 KIND · EXTRA 에 더하기만 한다
   부르는 법  import './units.js?v=5' (코어와 같은 ?v= 여야 같은 units.js 를 나눠 쓴다)
   at 'ice' 는 땅과 얼어붙은 바다를 함께 걷는다. calm 은 얼음에 갇혀 떠내려가는 배라 물살을 그리지 않는다. 척수는 실제와 같다 */
const { KIND, EXTRA } = await import(new URL('../webgl-maps/units.js' + new URL(import.meta.url).search, import.meta.url).href);
Object.assign(KIND, {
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
});
const models = (T, { man, horse, C, PI }) => ({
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
});
const SAME = { bark2: 'bark', held: 'bark', held2: 'bark', boats: 'boat' }, WALK = ['trek', 'trek2', 'trek3'];
for (const k of ['sloop', 'bark', 'boat', 'tug', 'breaker', 'dogs', 'haul', 'ponies', ...Object.keys(SAME)]) EXTRA[k] = (T, tool) => { const s = tool.shape(); models(T, tool)[SAME[k] || k](s); return s.done(); };
for (const k of WALK) EXTRA[k] = (T, tool) => tool.make('walk');
