/* 실제 장면 다섯 곳에 공용 재질을 입히는 연결부. 비교 촬영에만 쓴다: 작품 파일은 하나도 고치지 않고, 열린 화면의 재질만 바꿔 끼운다.
   모형 · 카메라 · 해 · 하늘 · 안개 · 효과는 원본 그대로이고 바뀌는 것은 재질뿐이다. 사람과 말은 작품마다 둔 전용 재질을 그대로 쓴다 */
import { create } from '../../index.js';
import { createGPU } from '../../tsl.js';
/* 촬영 서버에는 그래픽카드가 없고, 그 소프트웨어 렌더러는 textureGrad 의 비등방을 무시한다. 실제 기기의 선명도에 맞추려고 손으로 나눠 읽는다 */
const aniso = 'manual';

/* 세계 유적 팩(three r170 · WebGL2): 콜로세움 · 기자. 유적 팩이 구운 구석 그늘(격자 AO)과 돌마다 다른 색은 빛과 모형의 몫이므로 그대로 읽는다 */
async function monuments(tier, set) {
  const T = window.THREE, um = await create(T, { tier, aniso }).load(['stone', 'sand', 'soil', 'metal', 'wood']), G = window.GALLERY, cur = G.cur, mk = {};
  const hook = u => ({ vertexPars: 'attribute vec4 aTint;varying vec4 umTi;varying vec3 umL,umNL;', vertex: 'umTi=aTint;umL=position;umNL=normal;',
    pars: 'precision highp sampler3D;varying vec4 umTi;varying vec3 umL,umNL;uniform sampler3D tVol;uniform vec3 uMin,uInv;uniform float uCell;float umOcc(vec3 p,float l){return textureLod(tVol,(p-uMin)*uInv,l).r;}',
    surface: '{vec3 n=normalize(umNL),p=umL;float c=uCell,o=umOcc(p+n*c*1.5,0.)*.26+umOcc(p+n*c*3.2,1.)*.30+umOcc(p+n*c*6.5,2.)*.30+umOcc(p+(n*.75+vec3(0.,.66,0.))*c*14.,3.)*.34,a=clamp(1.-o*1.05,0.,1.)*umTi.a;um.c*=umTi.rgb*1.992*mix(vec3(.62,.56,.48),vec3(1.),smoothstep(.05,.8,a));um.ao*=a;}' });
  const vol = Object.values(cur.mats).find(m => m.userData.uniforms).userData.uniforms, uniforms = { tVol: vol.tVol, uMin: vol.uMin, uInv: vol.uInv, uCell: vol.uCell }, lib = set(um, q => ({ ...q, hook: hook(), uniforms }));
  cur.object.traverse(x => { if (!x.isMesh || !lib[x.name]) return; x.material = mk[x.name] || (mk[x.name] = lib[x.name]()); });
  G.renderer.shadowMap.needsUpdate = true; window.__um = um; G.shot(); return um.stats();
}
export const rome = tier => monuments(tier, (um, h) => ({
  stone: () => um.material('stone', h({ coords: 'uv', uvScale: 7, color: [.66, .545, .385], pattern: { from: 'ashlar', h: 1.40, w: 2.33, gap: .028, deep: .045, round: .07, jit: .55, vary: .26, mortar: [.20, .165, .12] }, tile: 4.2, wear: { from: 'old', dirt: .9, streak: .8, moss: .05, base: .30, baseH: 2.5 }, bump: 1.9 })),
  brick: () => um.material('stone', h({ coords: 'uv', uvScale: 3.2, color: [.40, .19, .115], pattern: { from: 'brick', h: .23, w: .64, gap: .03, deep: .02, round: .02 }, wear: 'old' })),
  seat: () => um.material('stone', h({ color: [.52, .45, .34], wear: { from: 'ruin', moss: .35 } })),
  arena: () => um.terrain([{ kind: 'sand' }, { kind: 'soil', noise: .5 }], h({})),
  ground: () => um.material('stone', h({ coords: 'uv', uvScale: 14, color: [.40, .36, .285], pattern: { from: 'ashlar', h: 1.6, w: 2.0, gap: .06, deep: .05, round: .09, jit: .6, vary: .26, mortar: [.12, .10, .07] }, wear: { from: 'used', dust: .45 } })),
}));
export const egypt = tier => monuments(tier, (um, h) => ({
  stone: () => um.material('stone', h({ color: [.62, .465, .275], bump: 2.3, tile: 4.4, macro: 1.3, wear: { from: 'desert', base: .5, baseH: 4, dust: .7 }, dust: [.62, .46, .27] })),
  casing: () => um.material('stone', h({ color: [.64, .50, .32], bump: .8, wear: 'desert', dust: [.62, .46, .27] })),
  sphinx: () => um.material('stone', h({ color: [.58, .43, .25], bump: 2.0, tile: 5.2, macro: 1.2, wear: { from: 'desert', base: .6, baseH: 2.2 }, ground: -4.2, dust: [.62, .46, .27] })),
  head: () => um.material('stone', h({ color: [.58, .435, .26], bump: 1.3, tile: 3.8, wear: { from: 'desert', base: 0, dust: .25 }, dust: [.62, .46, .27] })),
  ground: () => um.terrain([{ kind: 'sand', color: [.61, .455, .265], tile: 3.4 }, { kind: 'soil', color: [.47, .345, .20], noise: .30 }, { kind: 'stone', color: [.52, .39, .235], slope: [.30, .55] }], h({ bump: 2, wear: { from: 'none', dirt: .4 } })),
}));

/* 호로관(three r188 · WebGL2): 땅, 산줄기, 관문. 사람과 말은 그 작품 전용 재질이라 그대로 둔다 */
export async function hulao(tier) {
  const T = window.__T, S = window.__S, um = await create(T, { tier, aniso }).load(['soil', 'sand', 'stone', 'wood']); let land, gate; S.traverse(x => { if (x.isMesh && x.name === 'hulao_lod0') gate = x; if (x.isMesh && x.geometry.type === 'PlaneGeometry' && x.material.vertexColors && x.material.map) land = x; });
  const tint = { vertexPars: 'attribute vec3 color;varying vec3 umCol;', vertex: 'umCol=color;', pars: 'varying vec3 umCol;', surface: 'um.c*=mix(vec3(1.),umCol,.8);' };
  land.material = um.terrain([{ kind: 'soil', color: [.335, .222, .128], tile: 3.8 }, { kind: 'sand', color: [.385, .265, .158], noise: .5, tile: 3 }, { kind: 'stone', color: [.235, .180, .120], slope: [.16, .42] }], { hook: tint, env: .6, bump: 2, macro: .45, sharp: 1.3 });
  /* 관문: 꼭짓점이 든 질감 번호(4 성벽 벽돌 · 6 돌 테두리 · 9 나무 · 3 기와 · 7 쇠 · 0 회벽)로 재질을 고른다. 색은 꼭짓점 색 그대로 */
  const old = gate.material, W = [1, 1, 1]; await um.load(['metal']); gate.material = um.multi([{ kind: 'stone', color: W, tile: 2.6, pattern: { from: 'brick', h: .17, w: .52, gap: .020, deep: .016, round: .016, jit: .10, vary: .30, mortar: [.20, .175, .135] } }, { kind: 'stone', color: W, pattern: { from: 'ashlar', h: .6, w: 1.3 } }, { kind: 'wood', color: W, turn: true }, { kind: 'stone', color: W, rough: .8, pattern: { from: 'brick', h: .30, w: .26, gap: .03, deep: .035, round: .07, shift: 0, jit: 0, mortar: [.03, .03, .03] } }, { kind: 'metal', color: [.10, .085, .07], rust: .8 }, { kind: 'stone', color: W, rough: 1 }],
    { pick: 'umK', side: T.DoubleSide, env: .8, macro: .9, wear: { from: 'old', dirt: .7, moss: 0, streak: .5, base: .55, baseH: 2.2, dust: .1 }, dust: [.30, .195, .108], bump: 1.25,
      hook: { vertexPars: 'attribute vec4 _mat;varying vec4 umMt;' + 'attribute vec3 color;varying vec3 umCol;', vertex: 'umMt=_mat;umCol=color.rgb;', pars: 'varying vec4 umMt;varying vec3 umCol;\n#define umZ int(floor(floor(umMt.z*255.+.5)/16.+.001))\n#define umK (umZ==4?0:umZ==6?1:umZ==9?2:umZ==3?3:umZ==7?4:5)\n', surface: 'um.c*=pk==4?vec3(1.):umCol*1.15;um.ao*=mix(.5,1.,umMt.w);' } });
  window.__um = um; return { ...um.stats(), was: old.type };
}

/* 노르망디(three r188 · TSL): 해변과 절벽, 상륙정 · 장애물 · 벙커 · 병사. 모형의 꼭짓점이 든 재질 번호(0 도장 강판 1 맨쇠 2 나무 3 콘크리트 4 벽돌 5 천 6 흙)를 공용 재질로 옮긴다 */
export async function normandy(tier) {
  const C = window.E.stage.C, T = window.__T, X = T.TSL, um = await createGPU(T, { tier, aniso }).load(['sand', 'soil', 'stone', 'metal', 'wood', 'cloth']), { attribute, mod, step, varying, smoothstep, mix, vec3, clamp, positionWorld } = X, done = new Map(), sea = C.sea && C.sea.mesh;
  const code = attribute('surf', 'vec4').x.mul(255).add(.5).floor(), pick = varying(mod(code, 8)).add(.5).floor(), glow = varying(step(63.5, mod(code, 128))), tint = attribute('tint', 'vec4'), sf = attribute('surf', 'vec4');
  const LIST = [{ kind: 'metal', rust: .55 }, { kind: 'metal', rust: 1 }, { kind: 'wood' }, { kind: 'stone', tile: 2.2, color: [.34, .33, .30] }, { kind: 'stone', color: [.34, .17, .11] }, { kind: 'cloth', tile: .34 }, { kind: 'soil' }, { kind: 'stone' }].map(l => ({ ...l, color: [1, 1, 1] }));
  /* 병사(men · gi)는 젖은 바지와 역광까지 셈하는 그 작품 전용 재질이 더 나아 그대로 둔다 */
  const keep = [C.mats.men, C.mats.gi], uber = old => { const base = tint.rgb.mul(tint.rgb);
    return um.multi(LIST, { pick, space: 'object', macro: .9, wear: { from: 'war', base: 0, dust: 0, streak: .5, moss: 0 }, bump: 1.2, side: old.side, position: old.positionNode || undefined,
      hook: (s, k) => { const isM = pick.lessThan(1.5), chip = s.m.oneMinus().mul(sf.w).mul(isM.select(1, 0)).toVar(); s.c.assign(mix(s.c.mul(base), vec3(.155, .075, .040).mul(s.h.add(.5)), chip.mul(.75))); s.ao.mulAssign(tint.w); s.m.assign(clamp(sf.z.mul(s.m), 0, 1)); s.r.assign(clamp(mix(s.r, sf.y.add(s.r.sub(.5).mul(.5)), isM.select(.8, .45)), .12, 1));
        const wet = C.U.wet.mul(smoothstep(1.6, -.1, positionWorld.y.add(k.n1.r.sub(.5).mul(.9)))).toVar(); s.c.mulAssign(mix(1, .50, wet)); s.r.assign(mix(s.r, s.r.mul(.45), wet)); s.c.mulAssign(mix(.50, 1, tint.w)); },
      glow: () => tint.rgb.mul(tint.rgb).mul(glow).mul(3) }); };
  C.scene.traverse(x => { if (!x.isMesh || x === sea) return; const g = x.geometry.attributes, old = x.material;
    if (keep.includes(old)) return; if (g.tint && g.surf) { if (!done.has(old)) done.set(old, uber(old)); x.material = done.get(old); }
    else if (old.isMeshStandardNodeMaterial && !g.uv && x.geometry.index && x.geometry.index.count > 100000) { const near = !!old.emissiveNode;   /* 가까운 모래톱: 물러간 파도의 물막과 고인 물(자리와 거울상)은 작품의 연출이라 같은 식으로 지킨다 */
      const pools = (s, k) => { const p = k.P, d = X.float(-96).sub(p.z), a = q => X.texture(C.T.ripple, q).b.sub(.5), a1 = a(p.xz.mul(.021).add(.13)).toVar(), a2 = a(p.xz.mul(.083).add(.57)).toVar(), run = X.sin(C.U.t.mul(.62).add(a1.mul(5)).add(p.x.mul(.09))), front = run.mul(1.5).add(3.2).add(a1.mul(5)).add(a2.mul(2.2)), film = smoothstep(1.6, -1.2, d.sub(front)), pool = smoothstep(.06, .17, a1.add(a2.mul(.55)).add(X.float(.05).sub(d.mul(.0035)))).mul(smoothstep(26, 15, d)), w = clamp(X.max(film, pool), 0, 1).toVar(); s.c.mulAssign(mix(1, .60, w)); s.r.assign(mix(s.r, .045, w)); s.g.mulAssign(w.mul(.93).oneMinus()); s.ao.assign(mix(s.ao, 1, w)); };
      x.material = um.terrain([{ kind: 'sand', color: [.225, .184, .130], tile: near ? 1.7 : 1.35 }, { kind: 'soil', color: [.150, .122, .084], tile: 1.9, noise: near ? .22 : .36 }, { kind: 'stone', color: [.175, .155, .120], tile: 5, slope: [.18, .40] }], { bump: near ? 1 : 1.35, macro: .9, sharp: 1.2, hook: near ? pools : undefined, glow: near ? () => old.emissiveNode : undefined,
        wet: (s, k) => smoothstep(2.1, .25, k.W.y.add(k.n1.r.sub(.5).mul(1.6))).mul(smoothstep(.7, .95, k.Nw.y)).mul(k.n1.g.mul(.9).add(.30)) }); }
    if (x.material !== old && old.outputNode) x.material.outputNode = old.outputNode; });
  window.__um = um; return um.stats();
}

/* 대항해(three r188 · TSL): 범선의 선체 · 갑판 · 쇠붙이 · 금칠 · 밧줄 · 돛, 항구의 땅 */
export async function sail(tier) {
  const S = window.__S, T = window.__T, { attribute, positionLocal, smoothstep, uv } = T.TSL, um = await createGPU(T, { tier, aniso }).load(['wood', 'metal', 'cloth', 'soil', 'stone']), C = attribute('color', 'vec3'), by = new Map(), ne = S.children.find(g => g.isGroup && g.children.some(x => x.isLight)), M = ne.children.filter(x => x.isMesh), at = i => M[i].material;
  const keep = (old, m) => { m.maskNode = old.maskNode; m.positionNode = old.positionNode; m.envMapIntensity = old.envMapIntensity; return m; }, D = T.DoubleSide, wl = k => smoothstep(1.5, -.3, positionLocal.y.add(k.n2.g.sub(.5).mul(1.2)));
  const along = () => uv().yx.mul(T.TSL.vec2(4, 1.7));   /* 이 배의 UV: 세로 1 = 결 방향 4m, 가로 1 = 1.7m */
  const [wood, deck, tar, gold, rope] = [0, 1, 2, 3, 4].map(at);
  by.set(wood, um.material('wood', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.20), tap: along, pattern: { from: 'plank', h: .28, w: 7.5, gap: .016, deep: .030, round: .022, vary: .24 }, bump: 1.7, wear: { from: 'old', moss: .05, base: 0, dust: 0, streak: .75 }, wet: (s, k) => wl(k).mul(.85) }));
  by.set(deck, um.material('wood', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.0), tap: along, pattern: { from: 'plank', h: .20, w: 6, gap: .014, deep: .014 }, bump: 1.4, wear: { from: 'used', base: 0, dust: 0 } }));
  by.set(tar, um.material('metal', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.6), rust: .55, wear: null })); by.set(gold, um.material('metal', { side: D, space: 'object', color: [1, 1, 1], tint: C.mul(1.5), rust: .06, rough: .8, wear: { from: 'none', dirt: .7 } }));
  by.set(rope, um.material('cloth', { side: D, space: 'object', tile: .12, color: [1, 1, 1], tint: C.mul(1.1) }));
  /* 돛: 십자가와 기운 자리가 그려진 그림은 작품의 것이라 색으로 곱하고, 실의 결과 구김만 입힌다 */
  for (const m of M) { const o = m.material; if (by.has(o) || !o.normalNode || !o.emissiveNode || !o.positionNode) continue; by.set(o, um.material('cloth', { side: D, space: 'object', tile: .42, color: [1, 1, 1], tint: o.colorNode, bump: 1.5, fuzz: .4, wear: { from: 'none', dirt: .45 }, glow: () => o.emissiveNode })); }
  by.forEach((m, o) => keep(o, m)); S.traverse(x => { if (x.isMesh && by.has(x.material)) x.material = by.get(x.material); }); window.__um = um; return um.stats();
}
