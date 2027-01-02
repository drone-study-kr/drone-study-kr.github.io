/* 샘플 2 · 대항해시대. 맑은 낮이나 늦은 오후의 바다를 건너는 범선 다섯 척. 바람을 받은 돛과 바위 곶의 겹겹이 주인공이다
   배는 특정 선박이 아닌 일반형(packs/ocean 의 갤리온)이고 자리와 간격은 모식 재현이다. ?mode=before 는 얹기 전 모습 */
import { before, dress, pick, tintOf, woods } from '../look.js';
import { island, ridge } from '../models.js';
import { galleon } from '../../../usan-engine-gpt/demo/kit/galleon.js';
const OLD = before(import.meta.url), L = 30, B = 8.4, SP = 3.2, YAW = -.62, CX = Math.cos(YAW), CZ = -Math.sin(YAW);
const scene = {
  id: 'sail-fleet', preset: 'maritime', dur: 15, place: { lat: -34.4, lon: 18.4, heading: 250 }, when: { y: 1498, m: 1, d: 10, h: 9.5, solar: true }, shadow: 60, year: 1498, evidence: 'reconstruction',
  ground: () => -200, water: { u: OLD ? { deep: [.006, .024, .036], shal: [.02, .07, .08], sss: [.016, .070, .062], glit: .30, chop: 1, foam: .95 } : {} },
  async build(E) {
    const { T3: T, tsl: t, util, U } = E, { hash, fbm } = util, M = await galleon(E, E.url('usan-world/packs/ocean/galleon-fair.bin'), 34);
    const K = OLD ? null : await dress(E, { kinds: ['wood', 'cloth', 'stone', 'soil'], climate: ['coast', { splash: 1.7, sand: 0, damp: 0, moss: .2 }], wind: { dir: [.94, .34], speed: 9, gust: .4 },
      air: { range: [30, 180, 700, 4200], height: [4, 22, 260], drift: .5 } }), um = K && K.um;
    const F = t.attribute('aF', 'float'), p = t.positionLocal, flap = p.add(t.vec3(t.sin(U.t.mul(2.1).add(p.y.mul(.5)).add(p.z.mul(.7))), 0, t.sin(U.t.mul(2.7).add(p.y.mul(.35)))).mul(F.abs()).mul(.22)), back = t.smoothstep(.1, -.7, t.dot(t.normalWorld.mul(t.faceDirection), U.key));
    let wood, sail;
    if (OLD) { wood = E.surface('hull', { layer: 2, tint: [.82, .72, .60], tile: 1.9, local: true, edge: 'aTint', rough: .72, bump: .8, streak: 1, double: true, dust: 0 }); sail = E.surface('sail', { layer: 5, tint: [1.25, 1.2, 1.1], tile: 1.5, local: true, edge: 'aTint', rough: .93, bump: .5, age: .45, streak: .6, double: true, dust: 0, rim: 0, position: flap }); }
    else { wood = um.material('wood', { side: T.DoubleSide, space: 'object', color: [1, 1, 1], tint: tintOf(E, 'aTint', 1.1), pattern: { from: 'plank', h: .28, w: 7.5, gap: .016, deep: .03, round: .022, vary: .24 }, bump: 1.7, weather: { local: true, water: .25, damp: 0, sand: 0, rain: .9, moss: .35, salt: .75 }, wear: { from: 'old', moss: 0, base: 0, dust: 0, streak: .75 } });
      sail = um.material('cloth', { side: T.DoubleSide, space: 'object', tile: .42, color: [1, 1, 1], tint: tintOf(E, 'aTint', 1.05), bump: 1.5, fuzz: .4, weather: false, wear: { from: 'none', dirt: .45 }, position: flap, glow: c => c.mul(U.keyC).mul(back).mul(2.1) }); E.subject(wood); E.subject(sail, { fill: .8 }); }
    /* 배 다섯 척: 앞선 한 척과 뒤따르는 네 척 */
    const ships = [[0, 0, 0], [-62, -66, .7], [64, -96, 1.3], [-150, -60, 2.1], [-20, -190, 2.9]].map(([x, z, q], i) => { const g = new T.Group(); E.add(new T.Mesh(M.hull, wood), { to: g, ship: 1, cull: false }); E.add(new T.Mesh(M.sail, sail), { to: g, ship: 1, cull: false }); g.userData.mirror = 1; E.scene.add(g); return { g, x, z, q }; }), run = q => q * SP;
    /* 선미 등불 */
    const bulb = new T.SphereGeometry(.34, 10, 8), glow = new T.MeshBasicNodeMaterial({ fog: false }); glow.colorNode = t.vec3(9, 4.2, 1.3); if (!OLD && E.atmos.lamps > .1) ships.forEach(s => { const m = new T.Mesh(bulb, glow); m.position.set(-14.6, 8.6, 0); m.layers.enable(E.SHIP); s.g.add(m); });
    /* 곶과 섬: 모형은 전후가 같고, 후에는 지형 자동 디테일(지층 · 바위 · 이끼)이 얹힌다 */
    const rock = OLD ? E.surface('cape', { layer: 4, tint: [.34, .33, .28], tile: 60 }) : null, capes = [{ r: 620, rz: 300, h: 235, seed: 2.3, at: [640, 0, -1050], ry: .5 }, { r: 420, rz: 230, h: 130, seed: 5.1, at: [-700, 0, -1350], ry: -.4 }, { r: 200, rz: 110, h: 74, seed: 7.7, at: [140, 0, -820], ry: .2 }];
    const all = []; capes.forEach((c, i) => { const g = island(T, fbm, { ...c, n: pick(E, { low: 48, medium: 64, high: 110 }), peaks: 4 }); g.rotateY(c.ry); g.translate(...c.at); all.push(g); });
    { /* 한 모형으로 모은다 */ let n = 0, m = 0; all.forEach(g => { n += g.attributes.position.count; m += g.index.count; }); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint32Array(m); let a = 0, b = 0; all.forEach(g => { P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); g.index.array.forEach((v, k) => { I[b + k] = v + a; }); a += g.attributes.position.count; b += g.index.count; g.dispose(); }); const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setIndex(new T.BufferAttribute(I, 1)); G.computeBoundingSphere();
      const mesh = new T.Mesh(G, rock || woods(E, { rock: [.105, .092, .072].map(v => v * K.day), wood: [[.030, .034, .018], [.058, .058, .030]].map(c => c.map(v => v * K.day)), size: 11, cover: .72, shore: 16 })); E.add(mesh, { ship: 1, shadow: false }); if (K) K.L.terrain(mesh, { near: 0, rocks: 0, carve: 1, sandAmount: 0, mossAmount: .15, thick: 15, colors: K.tone({ light: [.120, .108, .088], dark: [.035, .032, .030], moss: [.030, .036, .020] }) }); }
    [[3400, 210, 4, .2], [6200, 420, 9, 1]].forEach(([R, h, seed, c]) => { const m = new T.Mesh(ridge(T, fbm, { R, h, seed, a0: -75, a1: 48, lift: .12, n: 260 }), new T.MeshBasicNodeMaterial({ color: new T.Color(.34, .42, .50), side: T.DoubleSide, fog: true })); m.frustumCulled = false; E.scene.add(m); if (K) K.L.backdrop(m, { color: E.far(c), crest: .5, relief: 1 - .8 * (K.day - 1) / 1.2 }); });
    const at = (tt, x, y, z) => [run(tt) * CX + x, y, run(tt) * CZ + z];
    return { boxes: [], shadowAt: tt => at(tt, 0, 6, 0),
      update(tt) { ships.forEach((s, i) => E.float(s.g, i, s.x + run(tt) * CX, s.z + run(tt) * CZ, YAW + s.q * .03 - .04, tt, OLD ? { L, B, speed: .85, decay: .5, list: -2.2, h: .9, y: -.1 } : { L, B, auto: true, v: SP, decay: .4, wave: .6, list: -2.2, h: .9, y: -1.15 })); if (K) { K.tick(tt); const a = ships[0].g.position; E.glow([a.x - 14.6 * CX, 8.6, a.z - 14.6 * CZ], .10 * E.atmos.lamps, [1, .5, .2]); } },
      particles(tt, P, _, D) { if (!OLD) return; /* 후에는 엔진이 모든 배에 물보라를 준다 */ ships.slice(0, 3).forEach((q, i) => { const k = Math.sin(tt * .9 + q.q * 3); if (k > .55) E.layers.splash(E, P, D, null, tt, { at: [q.g.position.x + 13 * CX, .05, q.g.position.z + 13 * CZ], seed: i * 9 + Math.floor((tt * .9 + q.q * 3) / 6.283), dir: [2.4 * CX, 2.4 * CZ] }, (k - .55) * 1.4, .26, E.windAt(tt)); }); },
      camera: E.shots([
        [0, 5, [tt => at(tt, -8, 5.5, 176), tt => at(tt, 4, 25, -60), 40], [tt => at(tt, -12, 6.5, 166), tt => at(tt, 4, 25, -60), 40], { subject: tt => at(tt, 0, 4, -60), width: 125, shorts: { sky: .40 } }],
        [5, 10, [tt => at(tt, 24, 5.4, 62), tt => at(tt, -3, 16.5, -6), 42], [tt => at(tt, 16, 6.4, 60), tt => at(tt, -3, 16.5, -6), 42], { subject: tt => at(tt, 0, 2, 0), width: 44, hand: .3, shorts: { sky: .46, x: 3 } }],
        [10, 15, [tt => at(tt, -96, 40, 215), tt => at(tt, -4, 14, -160), 40], [tt => at(tt, -84, 50, 228), tt => at(tt, -4, 14, -160), 40], { subject: tt => at(tt, -30, 8, -90), width: 175, shorts: { sky: .38, x: 3 } }]]) };
  }
};
if (!OLD) { scene.atmos = 'CLEAR_DAY'; /* 보조광의 몫: tools/light.py 로 재어 주인공이 약 30% 밝아지게 맞춘 값 */ scene.subject = { BLUE_HOUR: .86, CLEAR_DAY: 1.07, DUSTY_SUNSET: 1.39, GOLDEN_DAWN: .79, GOLDEN_HOUR: 1.13, MISTY_MORNING: 1.23, MOONLIT_NIGHT: 1.17, OVERCAST: 1.6, SIGNATURE_NAVY_GOLD: .71, STORM: 1.2 }; scene.skies = ['CLEAR_DAY', 'GOLDEN_HOUR']; scene.atmosFor = { CLEAR_DAY: { sun: { az: -112, el: 42 } }, GOLDEN_HOUR: { sun: { az: 48, el: 10 } }, SIGNATURE_NAVY_GOLD: { sun: { az: 9, el: 3.6 }, look: { light: { tint: [1, .74, .46], env: 1.3, fill: .2 } }, sea: { chop: 1.05, foam: .62 } } }; }
export default scene;
