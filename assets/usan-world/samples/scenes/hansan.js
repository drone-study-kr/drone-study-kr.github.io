/* 샘플 3 · 한국사. 1592년 한산도 앞바다, 학익진. 반달처럼 벌린 두 날개와 거북선의 윤곽이 주인공이다
   배 모형은 지금 공개된 한국사 지도의 것(assets/korea-fx/ships.bin)이다. 배의 수 · 간격 · 섬의 자리와 하늘빛은 보기 쉽게 고친 모식 재현이며 전투는 낮에 있었으므로 기본은 CLEAR_DAY 다. ?mode=before 는 얹기 전 모습 */
import { before, dress, pick, tintOf, woods } from '../look.js';
import { warships, island, ridge } from '../models.js';
const OLD = before(import.meta.url), PI = Math.PI, AHEAD = PI / 2, V = 1.5;
const WAVES = [[46, .22, 96, .5], [29, .17, 124, .55], [18.5, .12, 78, .6], [12, .08, 112, .66], [7.8, .055, 88, .7], [5, .036, 136, .7], [3.2, .022, 66, .68], [2.1, .014, 108, .64]];
const scene = {
  id: 'hansan-crane', preset: 'maritime', dur: 15, place: { lat: 34.78, lon: 128.48, heading: 0 }, when: { y: 1592, m: 8, d: 14, h: 10, solar: true }, shadow: 95, year: 1592, evidence: 'reconstruction',
  ground: () => -200, water: { waves: WAVES, u: OLD ? { deep: [.006, .024, .036], shal: [.02, .07, .08], glit: .30, chop: .8, foam: .6 } : {} },
  async build(E) {
    const { T3: T, tsl: t, util } = E, { hash, fbm } = util, M = await warships(T, E.url('korea-fx/ships.bin'));
    const K = OLD ? null : await dress(E, { kinds: ['wood', 'stone', 'soil'], climate: ['coast', { splash: 1.2, sand: 0, damp: 0, moss: .2 }], wind: { dir: [.8, .6], speed: 4, gust: .5 },
      air: { range: [30, 220, 620, 3600], height: [4, 20, 210], drift: .75 } }), um = K && K.um, dayK = K ? (K.day - 1) / 1.2 : 1, mixc = (a, b) => a.map((v, i) => v + (b[i] - v) * dayK);
    /* 지금 지도는 꼭짓점 색만 칠한 재질 하나다 */
    const hull = OLD ? new T.MeshStandardNodeMaterial({ roughness: .78, metalness: 0, side: T.DoubleSide }) : um.material('wood', { side: T.DoubleSide, space: 'object', color: [1, 1, 1], tint: tintOf(E, 'aTint', 1.25), pattern: { from: 'plank', h: .34, w: 6, gap: .02, deep: .03, round: .024, vary: .26 }, bump: 1.6, weather: { local: true, water: .1, damp: 0, sand: 0, rain: .8, moss: .25, salt: .6 }, wear: { from: 'old', moss: 0, base: 0, dust: 0, streak: .6 }, hook: s => { const q = t.attribute('aTint', 'vec4'); s.c.assign(t.mix(q.rgb.mul(.72), s.c, q.a)); s.h.assign(t.mix(0, s.h, q.a)); } });
    if (!OLD) E.subject(hull); if (OLD) hull.colorNode = t.vec4(tintOf(E), 1);
    /* 조선: 가운데 거북선 3척, 좌우 날개의 판옥선. 일본: 안택선과 관선 */
    const n = pick(E, { low: 7, medium: 9, high: 12 }), foe = pick(E, { low: 12, medium: 18, high: 25 }), fleet = [], add = (k, x, z, yaw, side) => { const g = new T.Group(), far = !OLD && z < -130; /* 먼 배는 그림자와 거울상을 그리지 않는다: 몇 화소뿐이다 */ E.add(new T.Mesh(M[k], hull), { to: g, ship: far ? 0 : 1, shadow: !far, cull: OLD ? false : undefined }); if (!far) g.userData.mirror = 1; E.scene.add(g); fleet.push({ g, k, x, z, yaw, side, i: fleet.length, L: M[k].userData.len }); return fleet[fleet.length - 1]; };
    add('turtle', 0, 34, AHEAD, 0); add('turtle', -46, 50, AHEAD - .05, 0); add('turtle', 46, 50, AHEAD + .05, 0);
    for (let r = 1; r <= n; r++) for (const s of [-1, 1]) { const u = r / n, x = s * (34 + u * 190), z = 78 - Math.pow(u, 1.55) * 205; add('panok', x, z, AHEAD + s * u * 1.02, 0); if (r % 3 === 2 && r < n) add('panok', x + s * 30, z + 30, AHEAD + s * u * .9, 0); }
    for (let i = 0; i < foe; i++) { const row = Math.floor(i / 5), x = ((i % 5) - 2) * 42 + (hash(i, 4) - .5) * 15 + (row % 2) * 16, z = -96 - row * 46 - hash(i, 5) * 14; add(i % 5 === 4 || i % 10 === 0 ? 'atake' : 'seki', x, z, -PI / 2 + (hash(i, 6) - .5) * .7, 1); }
    /* 한려수도의 섬들: 겹겹이 물러나는 다섯 덩이와 먼 산줄기 */
    const G = []; [[-430, -560, 250, 150, 92, 1.3, .3], [470, -640, 290, 160, 118, 3.6, -.4], [-190, -1080, 330, 170, 140, 6.2, .1], [330, -1420, 420, 200, 170, 8.8, .3], [-760, -1300, 380, 220, 190, 4.4, -.2]].forEach(([x, z, r, rz, h, seed, ry]) => { const g = island(T, fbm, { r, rz, h, seed, n: pick(E, { low: 44, medium: 60, high: 80 }), peaks: 5 }); g.rotateY(ry); g.translate(x, 0, z); G.push(g); });
    const isle = OLD ? E.surface('isle', { layer: 6, tint: [.20, .25, .13], tile: 46 }) : woods(E, { rock: [.075, .068, .058].map(v => v * K.day), wood: [[.016, .026, .013], [.034, .046, .020]].map(c => c.map(v => v * K.day)), size: 8, cover: .90, shore: 7 }); G.forEach((g, i) => { const m = new T.Mesh(g, isle); E.add(m, { ship: 1, shadow: false });  });
    [[2400, 190, 4, .2], [4200, 360, 9, 1]].forEach(([R, h, seed, c]) => { const m = new T.Mesh(ridge(T, fbm, { R, h, seed, a0: -85, a1: 85, lift: .25, n: 260 }), new T.MeshBasicNodeMaterial({ color: new T.Color(.34, .42, .50), side: T.DoubleSide, fog: true })); m.frustumCulled = false; E.scene.add(m); if (K) K.L.backdrop(m, { color: E.far(c), crest: .5, relief: 1 - .8 * dayK }); });
    /* 가운데 컷에서만 앞선 거북선이 옆구리를 돌려 쏜다 */ const mid = tt => tt >= 5 && tt < 10;
    /* 포격: 날개에서 안쪽으로. 엔진의 onCannonFire 훅이 같은 때 울린다 */
    const gunners = fleet.filter(s => !s.side), pos = (s, tt) => s.side ? [s.x, s.z + V * .6 * tt] : [s.x, s.z - V * tt];
    for (let i = 0; i < 30; i++) { const s = i % 7 === 0 ? fleet[Math.floor(i / 7) % 3] : gunners[3 + Math.floor(hash(i, 31) * (gunners.length - 3))], t0 = .5 + i * .49 + hash(i, 32) * .2, [x, z] = pos(s, t0), d = s.i === 0 && mid(t0) ? [.25, -1] : [0 - x * .8, -190 - z], l = Math.hypot(...d), h = s.k === 'turtle' ? 3.4 : 5.2; E.cannon({ t: t0, at: [x + d[0] / l * (s.k === 'turtle' ? 15 : 9), h, z + d[1] / l * (s.k === 'turtle' ? 15 : 9)], dir: [d[0] / l, .06, d[1] / l], r: 2.6 }); }
    const burn = fleet.filter(s => s.side && s.k === 'atake').slice(0, 2);
    return { boxes: [], shadowAt: tt => mid(tt) ? [0, 3, 30] : [0, 3, -20], shadowZ: tt => mid(tt) ? .6 : 2.6,
      update(tt) { const c = tt < 5 ? [0, 1, 2, 3, 4, 5] : tt < 10 ? [0, 1, 2, 3, 4, 6] : [0, 1, 3, 5, 7, 9]; fleet.forEach(s => { const q = c.indexOf(s.i), [x, z] = pos(s, tt); E.float(s.g, OLD ? q < 0 ? 9 + s.i : q : s.i, x, z, (!s.i && mid(tt) ? .30 : s.yaw) + .03 * Math.sin(tt * .2 + s.i), tt, OLD ? { L: s.L, B: s.L * .32, speed: .6, decay: .8, h: 1, y: .05 } : { L: s.L, B: s.L * .32, auto: true, v: V * (s.side ? .6 : 1), decay: .5, wave: .8, h: 1, y: -.55 }); }); if (K) { K.tick(tt); if (burn[0]) E.glow([burn[0].g.position.x, 9, burn[0].g.position.z], .7 + .15 * Math.sin(tt * 9) * Math.sin(tt * 5.3), [1, .42, .12]); } },
      particles(tt, P) { const w = E.windAt(tt).map(v => v * .35); burn.forEach((s, i) => { const p = s.g.position; E.fx.blaze(P, tt, { at: [p.x, 7, p.z], w: 4.5, h: 6.5, n: 12, seed: i + 3, s: 1.7, heat: .42 }); E.fx.plume(P, tt + i * 5, { at: [p.x, 12, p.z], n: 26, life: 13, rise: 4.2, s0: 3, s1: 17, wind: w, seed: i + 5, a: .62, c: mixc([.020, .020, .023], [.12, .11, .10]), fire: .5 }); });
        /* 날개 위에 깔리는 화약 연기 */ for (let i = 0; i < 8; i++) { const s = gunners[3 + (i * 5) % (gunners.length - 3)], p = s.g.position, a = (tt / 9 + i * .31) % 1; P.put(p.x + w[0] * a * 30, 5 + a * 9, p.z + w[1] * a * 30 - 8, 9 + a * 17, .30 * Math.sin(PI * a), i * 3.3, E.fx.SMOKE, 0, ...mixc([.085, .088, .10], [.7, .7, .7])); } },
      camera: E.shots([
        [0, 5, [[-46, 118, 296], [4, 4, -92], 42], [[-36, 106, 274], [4, 4, -96], 42], { subject: [0, 0, -40], width: 350, shorts: { sky: .34 } }],
        [5, 10, [tt => [16, 3.4, 84 - V * tt], tt => [3, 9.8, 14 - V * tt], 40], [tt => [8, 4.2, 86 - V * tt], tt => [3, 9.8, 14 - V * tt], 40], { subject: tt => [0, 2, 34 - V * tt], width: 40, hand: .3, shorts: { zoom: 1.2, sky: .41, x: 0 } }],
        [10, 15, [[176, 17, 232], [34, 17, -150], 34], [[160, 21, 224], [30, 17, -150], 34], { subject: [40, 6, -40], width: 150, shorts: { sky: .41 } }]]) };
  }
};
/* 포구 섬광이 하늘과 바다 전체를 밝히지 않게 한다: 초당 두 번꼴의 포격에서 화면이 번쩍이지 않도록 */ /* 시간대: 실제 전투가 있던 낮이 기본. 포구 섬광이 하늘과 바다 전체를 밝히지 않게 한다(초당 두 번꼴의 포격에서 화면이 번쩍이지 않도록) */
if (!OLD) { scene.atmos = 'CLEAR_DAY'; /* 보조광의 몫: tools/light.py 로 재어 주인공이 약 30% 밝아지게 맞춘 값 */ scene.subject = { BLUE_HOUR: .66, CLEAR_DAY: .48, GOLDEN_DAWN: 1.25, GOLDEN_HOUR: 1.05, MISTY_MORNING: 1.39, MOONLIT_NIGHT: 1.03, OVERCAST: .52, SIGNATURE_NAVY_GOLD: .62, STORM: .27, DUSTY_SUNSET: 1.23 }; scene.skies = ['CLEAR_DAY', 'MISTY_MORNING']; scene.atmosFor = { '*': { look: { u: { fdC: [.022, .012, .006] } } }, CLEAR_DAY: { sun: { az: 118, el: 44 } }, SIGNATURE_NAVY_GOLD: { sun: { az: -7, el: 5.2 }, look: { light: { tint: [1, .74, .46], env: 1.3, fill: .22 } }, sea: { chop: .85, foam: .40 } } }; }
export default scene;
