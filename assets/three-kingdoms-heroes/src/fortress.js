// 성벽·성문·땅을 공용 PBR 재질(../../usan-materials)로 입힌다. 모형 파일(models/hulao.glb)은 고치지 않는다.
// 원래 모형의 문짝은 벽 속에 묻혀 있어, 그 부품을 빼고 같은 크기(6.2 × 7.7m)의 성문을 끼운다.
// 주소의 ?pbr=0 은 예전 재질, ?um=low|medium|high 는 재질 등급을 정한다(시험용). 재질을 내려받지 못하면 예전 재질 그대로 둔다
import { facade } from '../../usan-materials/building.js';
const KINDS = ['stone', 'soil', 'sand', 'wood', 'metal'], DUST = [.34, .235, .135], W = [1, 1, 1];
const PICK = { mobile: 'LOW', high: 'MEDIUM', ultra: 'HIGH' };                       // 화질 단계(tier.js)와 재질 등급의 짝
const ZONE = { 4: 'wall', 6: 'stone', 9: 'wood', 3: 'roof', 7: 'metal', 0: 'plaster' };   // 꼭짓점이 든 질감 번호(_mat.z 의 윗자리)
const BRICK = { from: 'brick', h: .17, w: .52, gap: .020, deep: .016, round: .016, jit: .10, vary: .30, mortar: [.20, .175, .135] };

export async function fortress({ gate, land, scene, tier, base, sky, force = '' }) {
  const gpu = !!tier.gpu, T = gpu ? await import('three/webgpu') : await import('three'), lib = gpu ? await import('../../usan-materials/tsl.js') : await import('../../usan-materials/index.js');
  const um = await (gpu ? lib.createGPU : lib.create)(T, { tier: force || PICK[tier.name], base: new URL(base + '../usan-materials/', location.href).href, version: '2.0.0' }).load(KINDS), low = um.tier === 'LOW';
  um.climate('plain', { ground: gate.position.y - 14.9, sandH: 1.5, wind: [.55, -.84], sun: [sky.dir.x, sky.dir.z] });
  /* calm: 땅의 색 차이를 줄인다. 말굽 자국과 그림자, 먼지가 땅 무늬에 묻히지 않게 */
  /* 꼭짓점 색과 구운 그늘은 모형의 몫이라 그대로 읽는다 */
  const X = gpu && T.TSL, col = gpu && X.attribute('color'), calm = [.345, .236, .139], tint = k => gpu ? (s, q) => { s.c.assign(X.mix(s.c, X.vec3(...calm), .45)); s.c.mulAssign(X.mix(1, col.rgb, k)); } : { vertexPars: 'attribute vec3 color;varying vec3 umCol;', vertex: 'umCol=color;', pars: 'varying vec3 umCol;', before: `um.c=mix(um.c,vec3(${calm.join()}),.45);um.c*=mix(vec3(1.),umCol,${k.toFixed(2)});` };
  const worn = gpu ? (s, q) => { s.c.mulAssign(col.rgb.mul(1.15)); s.ao.mulAssign(X.mix(.5, 1, X.attribute('_mat', 'vec4').w)); } : { vertexPars: 'attribute vec4 _mat;varying float umAw;attribute vec4 color;varying vec3 umCol;', vertex: 'umAw=_mat.w;umCol=color.rgb;', pars: 'varying float umAw;varying vec3 umCol;', before: 'um.c*=umCol*1.15;um.ao*=mix(.5,1.,umAw);' };
  const M = (kind, q) => um.material(kind, { side: T.DoubleSide, env: .8, macro: .9, bump: 1.25, color: W, hook: worn, dust: DUST, ...q }), wallQ = { tile: 2.6, pattern: BRICK, wear: { from: 'old', dirt: .7, moss: 0, streak: .3, base: .30, baseH: 2, dust: .1 } };

  /* 1. 성벽: 한 덩어리 모형을 재질 자리로 나눈다 */
  const A = gate.geometry.attributes, at = i => [A.position.getX(i) * gate.scale.x, A.position.getY(i) * gate.scale.y + 14.9, A.position.getZ(i) * gate.scale.z + .225];
  const pick = (i, g, j, k) => { const z = ZONE[Math.floor(Math.floor(A._mat.getZ(i) * 255 + .5) / 16 + .001)] || 'plaster', P = [i, j, k].map(at), all = f => P.every(f);
    if (z === 'wall' && all(p => Math.abs(p[0]) < 13.2 && p[1] < 15.5 && Math.abs(p[2] - (7 - p[1] * .0409)) < .05)) return null;      // 문루 받침의 앞면(성문 한 칸이 대신한다)
    if (z !== 'wall' && all(p => Math.abs(p[0]) < 4.3 && p[1] < 9.6 && p[2] > 6.2)) return null;      // 묻힌 문짝, 문설주, 못
    return z === 'plaster' && A.color.getX(i) < .2 ? 'ridge' : z; };
  const body = lib.slots(T, gate, pick, {
    wall: M('stone', wallQ), stone: M('stone', { pattern: { from: 'ashlar', h: .6, w: 1.3 }, wear: 'old' }), wood: M('wood', { turn: true, wear: { from: 'used', base: 0 }, weather: { damp: 0, sand: .2 } }),
    roof: M('stone', { rough: .72, pattern: { from: 'brick', h: .30, w: .26, gap: .03, deep: .035, round: .07, shift: 0, jit: 0, mortar: [.03, .03, .03] }, wear: { from: 'old', base: 0, moss: 0 }, weather: { moss: 2.4, sand: .5 } }),
    ridge: M('stone', { rough: .8, tile: 1.4, wear: { from: 'old', base: 0, moss: 0 } }), metal: M('metal', { color: [.10, .085, .07], rust: .8 }), plaster: M('stone', { bump: .5, tile: 3.4, wear: { from: 'used', base: 0, streak: .6 } }) });

  /* 2. 성문 한 칸 */
  const door = facade(T, um, 'gate', { w: 26.06, h: 15.4, cols: 1, rows: 1, mats: { wall: { ...wallQ, color: [.190, .160, .122], env: .8, macro: .9, bump: 1.25, dust: DUST }, trim: { color: [.30, .25, .19], env: .8, bump: 1.4, dust: DUST }, wood: { env: .8, dust: DUST }, metal: { env: .9 } } });
  door.group.position.set(gate.position.x, gate.position.y - 14.9, gate.position.z - .225 + 7.02); door.group.name = 'hulao_gate'; door.group.traverse(o => { o.castShadow = false; }); scene.add(door.group);

  /* 3. 땅: 흙 위에 모래가 얼룩지고 비탈에는 바위. 휴대폰은 두 겹으로 줄인다 */
  const soil = { kind: 'soil', color: [.335, .222, .128], tile: 3.8 }, sand = { kind: 'sand', color: [.385, .265, .158], noise: .5, tile: 3 }, rock = { kind: 'stone', color: [.235, .180, .120], slope: [.16, .42] };
  const oldLand = land.material; land.material = um.terrain(low ? [soil, sand] : [soil, sand, rock], { hook: tint(.8), env: .6, bump: low ? .8 : 1.15, macro: .30, sharp: 1.3, dust: DUST, weather: low ? false : undefined });
  return { um, body, door, stats: () => ({ ...um.stats(), slots: [...body.names, ...door.group.children.map(o => o.name)] }), restore() { body.restore(); land.material = oldLand; scene.remove(door.group); door.dispose(); um.dispose(); } };
}
