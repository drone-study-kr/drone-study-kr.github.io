/* 실제 장면 다섯 곳에 공용 재질을 입히는 연결부. 비교 촬영에만 쓴다: 작품 파일은 하나도 고치지 않고, 열린 화면의 재질만 바꿔 끼운다.
   모형 · 카메라 · 해 · 하늘 · 안개 · 효과는 원본 그대로이고 바뀌는 것은 재질뿐이다. 사람과 말은 작품마다 둔 전용 재질을 그대로 쓴다 */
import { create, slots, archUV, arcade } from '../../index.js';
import { facade } from '../../building.js';
import { createGPU } from '../../tsl.js';
/* 촬영 서버에는 그래픽카드가 없고, 그 소프트웨어 렌더러는 textureGrad 의 비등방을 무시한다. 실제 기기의 선명도에 맞추려고 손으로 나눠 읽는다 */
const aniso = 'manual';

/* 세계 유적 팩(three r170 · WebGL2): 콜로세움 · 기자. 유적 팩이 구운 구석 그늘(격자 AO)과 돌마다 다른 색은 빛과 모형의 몫이므로 그대로 읽는다 */
async function monuments(tier, set, climate, prep) {
  const T = window.THREE, um = await create(T, { tier, aniso }).load(['stone', 'sand', 'soil', 'metal', 'wood']), G = window.GALLERY, cur = G.cur, mk = {}; um.climate(...climate);
  /* before: 아치 면에서는 몰딩 마디마다 칠한 색(홍예석의 수와 어긋난다)을 빼고 홍예석마다 다른 색을 쓴다 */
  const hook = u => ({ vertexPars: 'attribute vec4 aTint;varying vec4 umTi;varying vec3 umL,umNL;', vertex: 'umTi=aTint;umL=position;umNL=normal;',
    pars: 'precision highp sampler3D;varying vec4 umTi;varying vec3 umL,umNL;uniform sampler3D tVol;uniform vec3 uMin,uInv;uniform float uCell;float umOcc(vec3 p,float l){return textureLod(tVol,(p-uMin)*uInv,l).r;}',
    before: `{vec3 n=normalize(umNL),p=umL;float c=uCell,o=umOcc(p+n*c*1.5,0.)*.26+umOcc(p+n*c*3.2,1.)*.30+umOcc(p+n*c*6.5,2.)*.30+umOcc(p+(n*.75+vec3(0.,.66,0.))*c*14.,3.)*.34,a=clamp(1.-o*1.05,0.,1.)*umTi.a;um.c*=${u ? 'mix(umTi.rgb*1.992,vec3(1.),onA?1.:0.)' : 'umTi.rgb*1.992'}*mix(vec3(.62,.56,.48),vec3(1.),smoothstep(.05,.8,a));um.ao*=a;}` });
  const vol = Object.values(cur.mats).find(m => m.userData.uniforms).userData.uniforms, uniforms = { tVol: vol.tVol, uMin: vol.uMin, uInv: vol.uInv, uCell: vol.uCell }, lib = set(um, (q, arch) => ({ ...q, hook: hook(arch), uniforms })), note = {};
  cur.object.traverse(x => { if (!x.isMesh || !lib[x.name]) return; if (prep && prep[x.name]) { x.geometry = prep[x.name](T, x.geometry); note[x.name] = x.geometry.userData.arch; } x.material = mk[x.name] || (mk[x.name] = lib[x.name]()); });
  G.renderer.shadowMap.needsUpdate = true; window.__um = um; G.shot(); return { ...um.stats(), arch: note };
}
/* 콜로세움의 아치 자리: 유적 팩이 모형을 지을 때 쓴 치수(둘레 80칸의 타원, 바깥 고리 세 층과 안쪽 고리 두 층)를 그대로 옮긴 것 */
function romeArches() {
  const N = 80, A = 94, B = 78, W = 2 * Math.PI * Math.sqrt((A * A + B * B) / 2) / N, Y = [0, 12.2, 24.1, 35.7], list = [], point = (x, y, z) => { const t = x / W / N * 2 * Math.PI, S = Math.sin(t), C = Math.cos(t), l = Math.hypot(S / A, C / B); return [A * S + S / A / l * z, y, B * C + C / B / l * z]; };
  const add = (i, s, z, depth) => list.push({ x: (i + .5) * W, z, y: Y[s] + (s ? 1.3 - .5 : 0) + (Y[s + 1] - Y[s]) * .46, r: (4.35 - s * .06) / 2, ring: .8, depth, front: .33 });
  for (let i = -31; i < 3; i++) for (let s = 0; s < 3; s++) add(i, s, 0, 2.5); for (let i = -40; i < 40; i++) for (let s = 0; s < 2; s++) add(i, s, -8.2, 2.2); return arcade(point, list);
}
export const rome = tier => monuments(tier, (um, h) => ({
  stone: () => um.material('stone', h({ coords: 'uv', uvScale: 7, color: [.66, .545, .385], pattern: { from: 'ashlar', h: 1.40, w: 2.33, gap: .028, deep: .045, round: .07, jit: .55, vary: .26, mortar: [.20, .165, .12] }, arch: { ring: .8, n: 13, deep: 1.25, gap: .024, cut: .040, round: .06 }, tile: 4.2, wear: { from: 'old', dirt: .8, streak: .35, moss: 0, base: .20, baseH: 2.5 }, bump: 1.9 }, true)),
  brick: () => um.material('stone', h({ coords: 'uv', uvScale: 3.2, color: [.40, .19, .115], pattern: { from: 'brick', h: .23, w: .64, gap: .03, deep: .02, round: .02 }, wear: { from: 'old', moss: 0 } })),
  seat: () => um.material('stone', h({ color: [.52, .45, .34], wear: { from: 'ruin', moss: 0 } })),
  arena: () => um.terrain([{ kind: 'sand' }, { kind: 'soil', noise: .5 }], h({})),
  ground: () => um.material('stone', h({ coords: 'uv', uvScale: 14, color: [.40, .36, .285], pattern: { from: 'ashlar', h: 1.6, w: 2.0, gap: .06, deep: .05, round: .09, jit: .6, vary: .26, mortar: [.12, .10, .07] }, wear: { from: 'used', dust: .45 } })),
}), ['temperate', { rain: .9, moss: .80, damp: .55, sand: .12, rise: 1.6, sun: [-.7, .7] }], { stone: (T, g) => archUV(T, g, romeArches()) });
export const egypt = tier => monuments(tier, (um, h) => ({
  stone: () => um.material('stone', h({ color: [.62, .465, .275], bump: 2.3, tile: 4.4, macro: 1.3, wear: { from: 'desert', base: .5, baseH: 4, dust: .7 }, dust: [.62, .46, .27] })),
  casing: () => um.material('stone', h({ color: [.64, .50, .32], bump: .8, wear: 'desert', dust: [.62, .46, .27] })),
  sphinx: () => um.material('stone', h({ color: [.58, .43, .25], bump: 2.0, tile: 5.2, macro: 1.2, wear: { from: 'desert', base: .6, baseH: 2.2 }, ground: -4.2, dust: [.62, .46, .27] })),
  head: () => um.material('stone', h({ color: [.58, .435, .26], bump: 1.3, tile: 3.8, wear: { from: 'desert', base: 0, dust: .25 }, dust: [.62, .46, .27] })),
  ground: () => um.terrain([{ kind: 'sand', color: [.61, .455, .265], tile: 3.4 }, { kind: 'soil', color: [.47, .345, .20], noise: .30 }, { kind: 'stone', color: [.52, .39, .235], slope: [.30, .55] }], h({ bump: 2, wear: { from: 'none', dirt: .4 } })),
}), ['desert', { ground: -4.2, sandH: 1.0, sand: .8, wind: [.8, -.6] }]);

/* 호로관(three r188 · WebGL2): 땅, 산줄기, 관문. 사람과 말은 그 작품 전용 재질이라 그대로 둔다 */
export async function hulao(tier) {
  const T = window.__T, S = window.__S, um = await create(T, { tier, aniso }).load(['soil', 'sand', 'stone', 'wood']); um.climate('plain', { ground: -.3, sandH: 1.5, wind: [.55, -.84], sun: [-.9, .1] }); let land, gate; S.traverse(x => { if (x.isMesh && x.name === 'hulao_lod0') gate = x; if (x.isMesh && x.geometry.type === 'PlaneGeometry' && x.material.vertexColors && x.material.map) land = x; });
  const tint = { vertexPars: 'attribute vec3 color;varying vec3 umCol;', vertex: 'umCol=color;', pars: 'varying vec3 umCol;', surface: 'um.c*=mix(vec3(1.),umCol,.8);' };
  land.material = um.terrain([{ kind: 'soil', color: [.335, .222, .128], tile: 3.8 }, { kind: 'sand', color: [.385, .265, .158], noise: .5, tile: 3 }, { kind: 'stone', color: [.235, .180, .120], slope: [.16, .42] }], { hook: tint, env: .6, bump: 2, macro: .45, sharp: 1.3 });
  /* 관문: 한 덩어리 모형을 재질 자리로 나눈다. 꼭짓점이 든 질감 번호(4 성벽 벽돌 · 6 돌 · 9 나무 · 3 기와 · 7 쇠 · 0 회벽과 용마루)와 모형 자리로 고른다.
     원래 성문은 벽 속에 묻혀 돌판이 세모로 비친다: 그 부품과 문루 받침의 앞면을 빼고, 같은 폭(6.2m)과 높이(7.7m)의 성문 한 칸을 끼운다 */
  const old = gate.material, W = [1, 1, 1], G = gate.geometry.attributes; await um.load(['metal']);
  const at = i => [G.position.getX(i) * gate.scale.x + gate.position.x, G.position.getY(i) * gate.scale.y + gate.position.y + .3, G.position.getZ(i) * gate.scale.z + gate.position.z + 128];
  const Z = { 4: 'wall', 6: 'stone', 9: 'wood', 3: 'roof', 7: 'metal', 0: 'plaster' }, pick = (i, g, j, k) => {
    const z = Z[Math.floor(Math.floor(G._mat.getZ(i) * 255 + .5) / 16 + .001)] || 'plaster', P = [i, j, k].map(at), all = f => P.every(f);
    if (z === 'wall' && all(p => Math.abs(p[0]) < 13.2 && p[1] < 15.5 && Math.abs(p[2] - (7 - p[1] * .0409)) < .05)) return null;      // 문루 받침의 앞면
    if (z !== 'wall' && all(p => Math.abs(p[0]) < 4.3 && p[1] < 9.6 && p[2] > 6.2)) return null;      // 묻힌 문짝, 문설주, 못
    if (z === 'plaster' && G.color.getX(i) < .2) return 'ridge'; return z; };
  /* 색은 꼭짓점 색 그대로. 자리마다 재질이 따로라 하나만 바꿔도 나머지는 그대로다 */
  const hook = { vertexPars: 'attribute vec4 _mat;varying vec4 umMt;attribute vec3 color;varying vec3 umCol;', vertex: 'umMt=_mat;umCol=color.rgb;', pars: 'varying vec4 umMt;varying vec3 umCol;', before: 'um.c*=umCol*1.15;um.ao*=mix(.5,1.,umMt.w);' }, M = (kind, q) => um.material(kind, { side: T.DoubleSide, env: .8, macro: .9, bump: 1.25, color: W, hook, dust: [.34, .235, .135], ...q });
  const brick = { from: 'brick', h: .17, w: .52, gap: .020, deep: .016, round: .016, jit: .10, vary: .30, mortar: [.20, .175, .135] }, wallQ = { tile: 2.6, pattern: brick, wear: { from: 'old', dirt: .7, moss: 0, streak: .3, base: .30, baseH: 2.0, dust: .1 } };
  const S8 = slots(T, gate, pick, {
    wall: M('stone', wallQ), stone: M('stone', { pattern: { from: 'ashlar', h: .6, w: 1.3 }, wear: 'old' }), wood: M('wood', { turn: true, wear: { from: 'used', base: 0 }, weather: { damp: 0, sand: .2 } }),
    roof: M('stone', { rough: .72, pattern: { from: 'brick', h: .30, w: .26, gap: .03, deep: .035, round: .07, shift: 0, jit: 0, mortar: [.03, .03, .03] }, wear: { from: 'old', base: 0, moss: 0 }, weather: { moss: 2.4, sand: .5 } }),
    ridge: M('stone', { rough: .8, tile: 1.4, wear: { from: 'old', base: 0, moss: 0 } }), metal: M('metal', { color: [.10, .085, .07], rust: .8 }), plaster: M('stone', { bump: .5, tile: 3.4, wear: { from: 'used', base: 0, streak: .6 } }) });
  const dust = [.34, .235, .135], door = facade(T, um, 'gate', { w: 26.06, h: 15.4, cols: 1, rows: 1, wear: 'old', mats: { wall: { ...wallQ, color: [.190, .160, .122], env: .8, macro: .9, bump: 1.25, dust }, trim: { color: [.30, .25, .19], env: .8, bump: 1.4, dust }, wood: { env: .8, dust }, metal: { env: .9 } } });
  door.group.position.set(0, -.3, -128 + 7.02); S.add(door.group);
  /* 자리 확인용: 자리마다 다른 색을 칠한다 */
  window.__paint = () => { const C = { wall: 0x8a8f98, stone: 0xd9d2c0, wood: 0x9c5a2e, roof: 0x2f6f8f, ridge: 0x1d3f66, metal: 0xe0b040, plaster: 0xe9dcc0, trim: 0xd98a3a, door: 0xb3261e, room: 0x101010 }, flat = c => new T.MeshStandardMaterial({ color: c, roughness: .9, side: T.DoubleSide }); S8.names.forEach(k => S8.set(k, flat(C[k]))); door.group.children.forEach(x => { const k = x.name.slice(3); x.material = flat(C[k === 'wood' ? 'door' : k]); }); };
  window.__um = um; return { ...um.stats(), slots: [...S8.names, ...door.group.children.map(x => '성문 ' + x.name)], tris: S8.tris, gone: S8.gone, was: old.type };
}

/* 노르망디(three r188 · TSL): 해변과 절벽, 상륙정 · 장애물 · 벙커 · 병사. 모형의 꼭짓점이 든 재질 번호(0 도장 강판 1 맨쇠 2 나무 3 콘크리트 4 벽돌 5 천 6 흙)를 공용 재질로 옮긴다 */
export async function normandy(tier) {
  const C = window.E.stage.C, T = window.__T, X = T.TSL, um = await createGPU(T, { tier, aniso }).load(['sand', 'soil', 'stone', 'metal', 'wood', 'cloth']), { attribute, mod, step, varying, smoothstep, mix, vec3, clamp, positionWorld } = X, done = new Map(), sea = C.sea && C.sea.mesh; um.climate('coast', { water: .1, splash: 2.4, sand: .55, moss: 0, damp: .3, ground: -.4, sandH: 1.1, wind: [.25, 1] });
  const code = attribute('surf', 'vec4').x.mul(255).add(.5).floor(), pick = varying(mod(code, 8)).add(.5).floor(), glow = varying(step(63.5, mod(code, 128))), tint = attribute('tint', 'vec4'), sf = attribute('surf', 'vec4');
  const LIST = [{ kind: 'metal', rust: .55 }, { kind: 'metal', rust: 1 }, { kind: 'wood' }, { kind: 'stone', tile: 2.2, color: [.34, .33, .30] }, { kind: 'stone', color: [.34, .17, .11] }, { kind: 'cloth', tile: .34 }, { kind: 'soil' }, { kind: 'stone' }].map(l => ({ ...l, color: [1, 1, 1] }));
  /* 병사(men · gi)는 젖은 바지와 역광까지 셈하는 그 작품 전용 재질이 더 나아 그대로 둔다 */
  const keep = [C.mats.men, C.mats.gi], uber = old => { const base = tint.rgb.mul(tint.rgb);
    return um.multi(LIST, { pick, space: 'object', macro: .9, weather: { damp: 0, rain: .6, sand: .14, salt: 0, moss: 0 }, dust: [.225, .184, .130], wear: { from: 'war', base: 0, dust: 0, streak: .5, moss: 0 }, bump: 1.2, side: old.side, position: old.positionNode || undefined,
      hook: (s, k) => { const isM = pick.lessThan(1.5), chip = s.m.oneMinus().mul(sf.w).mul(isM.select(1, 0)).toVar(); s.c.assign(mix(s.c.mul(base), vec3(.155, .075, .040).mul(s.h.add(.5)), chip.mul(.75))); s.ao.mulAssign(tint.w); s.m.assign(clamp(sf.z.mul(s.m), 0, 1)); s.r.assign(clamp(mix(s.r, sf.y.add(s.r.sub(.5).mul(.5)), isM.select(.8, .45)), .12, 1));
        const wet = C.U.wet.mul(smoothstep(1.6, -.1, positionWorld.y.add(k.n1.r.sub(.5).mul(.9)))).toVar(); s.c.mulAssign(mix(1, .50, wet)); s.r.assign(mix(s.r, s.r.mul(.45), wet)); s.c.mulAssign(mix(.50, 1, tint.w)); },
      glow: () => tint.rgb.mul(tint.rgb).mul(glow).mul(3) }); };
  C.scene.traverse(x => { if (!x.isMesh || x === sea) return; const g = x.geometry.attributes, old = x.material;
    if (keep.includes(old)) return; if (g.tint && g.surf) { if (!done.has(old)) done.set(old, uber(old)); x.material = done.get(old); }
    else if (old.isMeshStandardNodeMaterial && !g.uv && x.geometry.index && x.geometry.index.count > 100000) { const near = !!old.emissiveNode;   /* 가까운 모래톱: 물러간 파도의 물막과 고인 물(자리와 거울상)은 작품의 연출이라 같은 식으로 지킨다 */
      const pools = (s, k) => { const p = k.P, d = X.float(-96).sub(p.z), a = q => X.texture(C.T.ripple, q).b.sub(.5), a1 = a(p.xz.mul(.021).add(.13)).toVar(), a2 = a(p.xz.mul(.083).add(.57)).toVar(), run = X.sin(C.U.t.mul(.62).add(a1.mul(5)).add(p.x.mul(.09))), front = run.mul(1.5).add(3.2).add(a1.mul(5)).add(a2.mul(2.2)), film = smoothstep(1.6, -1.2, d.sub(front)), pool = smoothstep(.06, .17, a1.add(a2.mul(.55)).add(X.float(.05).sub(d.mul(.0035)))).mul(smoothstep(26, 15, d)), w = clamp(X.max(film, pool), 0, 1).toVar(); s.c.mulAssign(mix(1, .60, w)); s.r.assign(mix(s.r, .045, w)); s.g.mulAssign(w.mul(.93).oneMinus()); s.ao.assign(mix(s.ao, 1, w)); };
      x.material = um.terrain([{ kind: 'sand', color: [.225, .184, .130], tile: near ? 1.7 : 1.35 }, { kind: 'soil', color: [.150, .122, .084], tile: 1.9, noise: near ? .22 : .36 }, { kind: 'stone', color: [.175, .155, .120], tile: 5, slope: [.18, .40] }], { bump: near ? 1 : 1.35, macro: .9, sharp: 1.2, weather: false, hook: near ? pools : undefined, glow: near ? () => old.emissiveNode : undefined,
        wet: (s, k) => smoothstep(2.1, .25, k.W.y.add(k.n1.r.sub(.5).mul(1.6))).mul(smoothstep(.7, .95, k.Nw.y)).mul(k.n1.g.mul(.9).add(.30)) }); }
    if (x.material !== old && old.outputNode) x.material.outputNode = old.outputNode; });
  window.__um = um; return um.stats();
}

/* 대항해(three r188 · TSL): 범선의 선체 · 갑판 · 쇠붙이 · 금칠 · 밧줄 · 돛, 항구의 땅 */
export async function sail(tier) {
  const S = window.__S, T = window.__T, { attribute, positionLocal, smoothstep, uv } = T.TSL, um = await createGPU(T, { tier, aniso }).load(['wood', 'metal', 'cloth', 'soil', 'stone']), C = attribute('color', 'vec3'), by = new Map(), ne = S.children.find(g => g.isGroup && g.children.some(x => x.isLight)), M = ne.children.filter(x => x.isMesh), at = i => M[i].material; um.climate('coast', { splash: 1.7, sand: 0, damp: 0 });
  /* 배의 수면은 배를 따라 오르내린다: 모형 자리로 셈한다 */ const hull = { local: true, water: .25, damp: 0, sand: 0, rain: .9, moss: .35, salt: .75 }, dry = { damp: 0, sand: 0, salt: 0, rain: 0, moss: .2 };
  const keep = (old, m) => { m.maskNode = old.maskNode; m.positionNode = old.positionNode; m.envMapIntensity = old.envMapIntensity; return m; }, D = T.DoubleSide, wl = k => smoothstep(1.5, -.3, positionLocal.y.add(k.n2.g.sub(.5).mul(1.2)));
  const along = () => uv().yx.mul(T.TSL.vec2(4, 1.7));   /* 이 배의 UV: 세로 1 = 결 방향 4m, 가로 1 = 1.7m */
  const [wood, deck, tar, gold, rope] = [0, 1, 2, 3, 4].map(at);
  by.set(wood, um.material('wood', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.20), tap: along, pattern: { from: 'plank', h: .28, w: 7.5, gap: .016, deep: .030, round: .022, vary: .24 }, bump: 1.7, weather: hull, wear: { from: 'old', moss: 0, base: 0, dust: 0, streak: .75 }, wet: (s, k) => wl(k).mul(.85) }));
  by.set(deck, um.material('wood', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.0), tap: along, pattern: { from: 'plank', h: .20, w: 6, gap: .014, deep: .014 }, bump: 1.4, weather: dry, wear: { from: 'used', base: 0, dust: 0 } }));
  by.set(tar, um.material('metal', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.6), rust: .55, wear: null, weather: { ...hull, rain: .4 } })); by.set(gold, um.material('metal', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.5), rust: .06, rough: .8, weather: false, wear: { from: 'none', dirt: .7 } }));
  by.set(rope, um.material('cloth', { side: D, space: 'object', tile: .12, color: [1, 1, 1], tint: C.mul(1.1), weather: false }));
  /* 돛: 십자가와 기운 자리가 그려진 그림은 작품의 것이라 색으로 곱하고, 실의 결과 구김만 입힌다 */
  for (const m of M) { const o = m.material; if (by.has(o) || !o.normalNode || !o.emissiveNode || !o.positionNode) continue; by.set(o, um.material('cloth', { side: D, space: 'object', tile: .42, color: [1, 1, 1], tint: o.colorNode, bump: 1.5, fuzz: .4, weather: false, wear: { from: 'none', dirt: .45 }, glow: () => o.emissiveNode })); }
  by.forEach((m, o) => keep(o, m)); S.traverse(x => { if (x.isMesh && by.has(x.material)) x.material = by.get(x.material); }); window.__um = um; return um.stats();
}
