/* 재질 목록. 처음 쓰일 때만 굽는다. tile = 텍스처 한 장이 덮는 길이(m) */
import * as T from '../vendor/three-r188/three.js';
import * as X from './textures.js';
import { enhance, U } from './world.js';
const H = X.hex;

const R = {
  /* 배: 널 */
  hullDark: { t: 2.6, f: X.planks({ c: H(0x4a3526), rows: 10, worn: 0x85776a, wear: .55, dirt: .6, ro: .52 }), b: 5, e: { wet: 1 } },
  hullOak: { t: 3.0, f: X.planks({ c: H(0x80552f), rows: 10, worn: 0xa08a68, wear: .35, dirt: .6, ro: .5 }), b: 5, e: { wet: 1 } },
  hullPine: { t: 2.2, f: X.planks({ c: H(0x8f6238), rows: 12, worn: 0xb59c74, wear: .4, dirt: .45, ro: .5 }), b: 5, e: { wet: 1 } },
  hullBlack: { t: 2.6, f: X.planks({ c: H(0x26211d), rows: 10, worn: 0x5d554c, wear: .5, dirt: .5, ro: .42 }), b: 5, e: { wet: 1 } },
  hullWhite: { t: 2.6, f: X.planks({ c: H(0xcfc6b4), rows: 10, worn: 0x8f8470, wear: .5, dirt: .45, stain: 0x5a3a20, ro: .55 }), b: 4, e: { wet: 1 } },
  paintRed: { t: 2.6, f: X.planks({ c: H(0x7c231a), rows: 10, worn: 0x5d4030, wear: .6, dirt: .5, ro: .48 }), b: 4, e: { wet: 1 } },
  paintOchre: { t: 2.6, f: X.planks({ c: H(0xa9742a), rows: 10, worn: 0x6d5335, wear: .55, dirt: .55, ro: .48 }), b: 4, e: { wet: 1 } },
  paintBlue: { t: 2.6, f: X.planks({ c: H(0x27506a), rows: 10, worn: 0x8a7f6a, wear: .6, dirt: .4, ro: .5 }), b: 4, e: { wet: 1 } },
  paintGreen: { t: 2.6, f: X.planks({ c: H(0x27432f), rows: 10, worn: 0x6a5c42, wear: .5, dirt: .45, ro: .5 }), b: 4, e: { wet: 1 } },
  deck: { t: 2.0, f: X.planks({ c: H(0xa58a63), rows: 12, worn: 0xc4b596, wear: .5, dirt: .55, ro: .6, seam: .06 }), b: 4 },
  wood: { t: 1.6, f: X.grain({ c: H(0x7d5531) }), b: 4 }, woodDark: { t: 1.6, f: X.grain({ c: H(0x46301f), worn: 0x77654f }), b: 4 }, woodPale: { t: 1.6, f: X.grain({ c: H(0xa88254), worn: 0xc9b48c }), b: 4 }, woodRed: { t: 1.6, f: X.grain({ c: H(0x6f2a1c), worn: 0x8a5a40, ro: .4 }), b: 3 },
  /* 쇠 */
  ironGreen: { t: 3.2, f: X.iron({ c: H(0x56665d), nx: 2, ny: 3, rust: .42, rt: .64, va: .24, streak: .7, edge: 0x9aa89c }), b: 6, e: { wet: 1 } },
  ironBlack: { t: 2.4, f: X.iron({ c: H(0x2a2b2d), nx: 2, ny: 2, rust: .22, rt: .62, ro: .36, me: .55 }), b: 4, e: { wet: 1 } },
  ironHull: { t: 4.2, f: X.iron({ c: H(0x1d2024), nx: 2, ny: 3, rust: .4, rt: .6, ro: .4, me: .35 }), b: 5, e: { wet: 1 } },
  ironRed: { t: 4.2, f: X.iron({ c: H(0x6d2018), nx: 2, ny: 3, rust: .45, ro: .5, me: .2 }), b: 5, e: { wet: 1 } },
  ironRust: { t: 1.6, f: X.iron({ c: H(0x55483f), nx: 1, ny: 1, r: 0, rust: .95, rt: .42 }), b: 6, e: { wet: 1 } },
  steel: { t: 1.2, f: X.metal({ c: H(0x9ba0a4), ro: .3, patina: .55, pc: 0x5b3a26 }), b: 2 },
  brass: { t: 1.2, f: X.metal({ c: H(0xc79a48), ro: .24, patina: .3, pt: .62, pc: 0x5d5a34 }), b: 2 }, bronze: { t: 1.4, f: X.metal({ c: H(0xa97238), ro: .3, patina: .5, pc: 0x3f7566, pt: .56, hammer: .3 }), b: 4, e: { wet: 1 } },
  copper: { t: 2.2, f: X.iron({ c: H(0x9c5a38), nx: 3, ny: 4, sp: 20, r: 3, rust: .0, me: .9, ro: .35, streak: 0 }), b: 4, e: { wet: 1 } }, gold: { t: .8, f: X.metal({ c: H(0xe2ac4c), ro: .2, patina: .25, pc: 0x5d3a14, hammer: .35 }), b: 3 },
  /* 천 · 줄 */
  sail: { t: 4, f: X.cloth({ c: H(0xd9ccae), n: 4, dirt: .45 }), b: 3, e: { sail: .34 }, ds: 1 }, sailOld: { t: 4, f: X.cloth({ c: H(0xa8987a), n: 4, dirt: .9, stain: 0x43301f }), b: 4, e: { sail: .32, torn: 1 }, ds: 1 },
  sailRust: { t: 4, f: X.cloth({ c: H(0xb9673c), n: 5, dirt: .5, stain: 0x5b2c1a }), b: 3, e: { sail: .38 }, ds: 1 }, sailStripe: { t: 5, f: X.cloth({ c: H(0xdccdab), n: 5, dirt: .4, stripe: { n: 2.5, w: .38, c: 0x8e2b20 } }), b: 3, e: { sail: .34 }, ds: 1 },
  black: { t: 2, f: X.cloth({ c: H(0x1b1a1c), n: 2, dirt: .3, stain: 0x4a443c }), b: 2, e: { sail: .2 }, ds: 1 }, coat: { t: .6, f: X.plain({ c: H(0x8d8f90), ro: .9 }), b: 2 }, skin: { t: .5, f: X.plain({ c: H(0xa9714f), va: .2, ro: .6, dirt: .2 }), b: 1 },
  rope: { t: .5, f: X.ropeT({ c: H(0x8c7350) }), b: 4, noAO: 1, noOcc: 1 }, ropeTar: { t: .5, f: X.ropeT({ c: H(0x3a2f25) }), b: 4, noAO: 1, noOcc: 1 },
  /* 돌 · 땅 */
  stone: { t: 5, f: X.masonry({ c: H(0xc0a888), ny: 9, nx: 5, dirt: .6, mossy: .25 }), b: 7, e: { wet: 1 } }, stoneDark: { t: 5, f: X.masonry({ c: H(0x8f7d66), ny: 9, nx: 5, dirt: .8, mossy: .4 }), b: 7, e: { wet: 1 } }, brick: { t: 1.3, f: X.masonry({ c: H(0x83412c), ny: 8, nx: 4, mortar: 0x8a7b68, mossy: 0, dirt: .8 }), b: 6 },
  rock: { t: 11, f: X.rock({ c: H(0xb3a184), mossy: .3 }), b: 9, e: { wet: 1, surf: 1 } }, rockDark: { t: 11, f: X.rock({ c: H(0x6f6a62), c2: 0x8c8172, mossy: .5 }), b: 9, e: { wet: 1, surf: 1 } }, seabed: { t: 12, f: X.rock({ c: H(0x59665f), c2: 0x7a7a5c, mossy: .6 }), b: 8, e: { caustic: 1 } }, sand: { t: 6, f: X.sand({ c: H(0xc9ae7e) }), b: 4, e: { wet: 1, surf: 1 } }, marble: { t: 3, f: X.rock({ c: H(0xd2c8b4), c2: 0xb09c7a, mossy: .35, ro: .6 }), b: 3 },
  bone: { t: 1.3, f: X.bone({ c: H(0xdccdaa) }), b: 5 }, ivory: { t: .8, f: X.bone({ c: H(0xe8dcc0), dirt: .25, ro: .35 }), b: 2 }, leather: { t: 1.2, f: X.plain({ c: H(0x4a2c1c), ro: .5, bm: .5 }), b: 4 }, wicker: { t: .5, f: (x, y, i, o) => { const u = x * 8, v = y * 8, a = (u | 0) + (v | 0), f = a % 2 ? Math.sin((v % 1) * Math.PI) : Math.sin((u % 1) * Math.PI), k = .35 + f * .7; X.set(o, H(0xa87c45), k); o.h = f; o.ro = .7; o.me = 0; }, b: 6 }, coal: { t: 1, f: X.plain({ c: H(0x141416), ro: .4, bm: 1, bf: .8 }), b: 9 },
  squid: { t: 3, f: X.plain({ c: H(0x5c2a30), ro: .32, bm: .7, va: .8, dirt: .6 }), b: 5, e: { caustic: 1 } }, leaf: { t: 1, f: X.plain({ c: H(0x39502c), va: .8, ro: .8 }), b: 3, ds: 1 },
};
export function materials({ size = 1024, aniso = 4 } = {}) {
  const cache = {}, lit = [];
  const api = {
    std(k, r) { const s = r.s || size, t = X.bake(Math.min(s, size), aniso, r.f), m = new T.MeshStandardMaterial({ map: t.map, bumpMap: t.brm, bumpScale: (r.b ?? 3) * (size >= 1024 ? .5 : .32), roughnessMap: t.brm, metalnessMap: t.brm, roughness: 1, metalness: 1, vertexColors: true, side: r.ds ? T.DoubleSide : T.FrontSide }); m.name = k; m.userData = { tile: r.t, noAO: r.noAO, noOcc: r.noOcc, tex: [t.map, t.brm] }; enhance(m, r.e || {}); return m; },
    add(k, m, u = {}) { m.name = k; m.vertexColors = true; m.userData = { tile: 1, ...m.userData, ...u }; cache[k] = m; return m; },
    /* 같은 텍스처에 다른 셰이더 확장(변형 등)을 얹은 재질 */
    variant(k, from, e, u = {}) { const b = P[from], m = b.clone(); m.name = k; m.userData = { ...b.userData, ...u, tex: [] }; enhance(m, { ...(R[from]?.e || {}), ...e }); m.userData.shared = 1; return cache[k] = m; },
    /* 불 켜진 창: 프리셋에 따라 밝기가 바뀐다 */
    light(k, col, gain = 1, map) { const m = new T.MeshStandardMaterial({ color: 0x20160c, emissive: new T.Color(...col), emissiveMap: map || null, roughness: .22, metalness: 0, vertexColors: false }); m.userData = { tile: 1, gain, noAO: 1 }; enhance(m, {}); m.name = k; cache[k] = m; lit.push(m); m.emissiveIntensity = gain * (api.win || 1); return m; },
    setWin(v) { api.win = v; for (const m of lit) m.emissiveIntensity = m.userData.gain * v; },
    dispose() { for (const k in cache) { const m = cache[k]; for (const q of ['map', 'bumpMap', 'emissiveMap']) m[q]?.dispose(); m.dispose(); delete cache[k]; } lit.length = 0; },
  };
  const P = new Proxy(cache, { get: (c, k) => c[k] || api[k] || (R[k] ? c[k] = api.std(k, R[k]) : undefined) });
  return P;
}
