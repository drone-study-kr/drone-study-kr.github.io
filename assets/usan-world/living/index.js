/* 우산노트 · 살아 있는 세계(USAN_ENGINE living) v1.0.1 (2027-01-02) — 쓰는 법은 README.md
   지형 자동 디테일 · 3단 대기 원근 · 바람에 실린 먼지와 불티 · 기기별 자동 LOD 를 이미 있는 three.js 장면에 얹는다.
     import { createLiving } from '…/usan-world/living/index.js';
     const L = await createLiving({ T, renderer, scene, camera, sun, ground: { height, half }, wind: { dir, speed, gust } });
     L.terrain(땅); L.air(); L.motes({ fires: [{ at: [x, y, z], r: 1 }] });   그리기 전마다  L.tick(t, 지난 ms);
   three.js 를 품지 않는다(부르는 쪽의 T 를 쓴다). 작품 이름과 장면 번호는 adapters/ 밖에 적지 않는다.
   켜고 끄기와 되돌리기: L.set({ terrain, air, motes }) 0~1, L.dispose() 는 장면을 처음 그대로 돌려놓는다 */
import { Wind } from './wind.js';
import { TIERS, LEVELS, readDevice, pickTier, gpuName, Governor } from './lod.js';
import { noiseTexture, groundTexture } from './noise.js';
import { survey, terrace, rocks } from './terrain.js';
import { AIR, airFrom, density } from './air.js';
import { quads, MAX_FIRES } from './motes.js';
export { Wind, TIERS, LEVELS, readDevice, pickTier, Governor, survey, AIR, density };
export const VERSION = '1.0.1';
/* 땅 결(가까운 땅의 자갈과 알갱이) 세기의 기준. 1.35 에서는 위에서 볼 때 말굽 자국이 땅 무늬에 묻혀, 자국과 지형 디테일이 함께 읽히는 .6 으로 정했다(feat/hulao-pbr 의 docs/HULAO-LIVING.md 에서 잼) */
export const GRIT = .6;
const merge = (a, b) => { const o = { ...a }; for (const k in b) if (b[k] !== undefined) o[k] = b[k]; return o; };

export async function createLiving({ T, renderer, scene, camera, sun = [0, 1, 0], ground = null, wind = {}, tier = 'auto', level = null, calm = null, onLevel = null }) {
  const gpu = !!renderer.isWebGPURenderer, dev = readDevice(), name = tier === 'auto' ? pickTier(dev, { webgpu: gpu, gpuName: gpu ? '' : gpuName(renderer) }) : tier, Q = TIERS[name]; if (!Q) throw new Error('living: 없는 단계 ' + name);
  const still = calm == null ? dev.calm : calm, W = wind instanceof Wind ? wind : new Wind(wind), S = Array.isArray(sun) ? new T.Vector3(...sun).normalize() : sun.clone().normalize(), V4 = (...a) => ({ value: new T.Vector4(...a) }), V3 = (...a) => ({ value: new T.Vector3(...a) }), F = v => ({ value: v });
  const own = [], undo = [], patched = new Map(), area = { x: 0, z: 0, half: 90, ...ground }, map = groundTexture(T, ground && ground.height || (() => 0), area, Q.map), noise = noiseTexture(T, Q.noise); own.push(map, noise);
  /* 모든 셰이더가 함께 읽는 값 한 벌 */
  const U = {
    livT: F(0), livWind: V4(W.x, W.z, W.speed, W.gust), livSun: { value: S }, livNoise: F(noise), livFlow: { value: new T.Vector2() }, livOn: F(1), livAirOn: F(0), livMoteOn: F(1), livNear: F(0),
    livCliff: V4(.1, .3, 3, 1), livSand: V4(0, 1, .7, 0), livMoss: V4(0, 1, .6, 0), livCa: V3(.33, .225, .135), livCb: V3(.125, .088, .060), livCs: V3(.44, .305, .18), livCm: V3(.088, .100, .040),
    livAirR: V4(0, 1, 2, 3), livAirH: V4(1, 1, 1, 0), livAirD: V4(0, 0, 0, 0), livAir0: V3(), livAir1: V3(), livAir2: V3(), livGlow: V3(),
    livGroundMap: F(map), livGroundBox: V4(area.x, area.z, area.half, 0), livBox: V4(46, 0, 0, 0), livLook: V3(), livFires: F(0), livFire: { value: Array.from({ length: MAX_FIRES }, () => new T.Vector4()) }, livPx: F(800), livDustC: V3(.52, .33, .19), livDustL: V3(1.15, .70, .34),
  };
  const lib = await import(gpu ? './tsl.js' : './glsl.js'), draw = lib.painter({ T, U, tier: Q, patched });
  const K = { near: 0 }, hills = [], on = { terrain: 1, air: 1, motes: 1 }; let mote = null, airSet = null, rock = null, ground0 = null;
  const gov = new Governor(Q.ms, { fixed: level, onChange: (n, L) => { apply(); if (onLevel) onLevel(n, L); } });
  function apply() { const L = LEVELS[gov.level]; U.livNear.value = Q.detail > 1 ? K.near * L.near : 0; if (airSet) U.livAirD.value.w = Q.drift * L.drift * airSet.drift * (still ? .6 : 1); if (mote) mote.geometry.instanceCount = Math.max(1, Math.round(mote.userData.n * L.motes)); }
  const put = (o, v) => { U[o].value.set(...v); };

  const api = {
    version: VERSION, tier: name, spec: Q, wind: W, uniforms: U, gpu, get level() { return gov.level; },
    /* 땅. 경계는 모형을 재어 정하고, 준 값만 덮어쓴다.
       cliff [시작, 끝] 비탈 · thick 지층 두께 m · rock 바위 세기 · sand [아래, 위] 높이와 sandAmount · grit 가까운 땅의 자갈과 알갱이 · moss [아래, 위]와 mossAmount · colors { light, dark, sand, moss } · near 잔무늬 거리 m
       carve 비탈을 층층이 깎는 세기(0 이면 그대로) · rocks 바위 수의 배수 · keep(x, z) 손대지 않을 자리 */
    terrain(mesh, o = {}) {
      mesh.updateWorldMatrix(true, false); const s = survey(mesh), G = merge({ cliff: s.cliff, thick: Math.min(4.2, Math.max(.7, s.range * .075)), rock: .92, sand: [s.low + s.range * .01, s.low + s.range * .22], sandAmount: .7, grit: GRIT, moss: [s.low + s.range * .03, s.low + s.range * .80], mossAmount: .62, colors: {}, near: 75, carve: .8, rocks: 1, keep: null }, o), c = G.colors; ground0 = { ...s, ...G, rocks: 0 };
      if (G.carve && s.steepShare > .01) { const r = terrace(mesh, { ...s, cliff: G.cliff }, { amount: G.carve, keep: G.keep, step: o.step }); ground0.carved = r.moved; ground0.step = +r.step.toFixed(2); undo.push(() => r.restore()); }
      put('livCliff', [...G.cliff, G.thick, G.rock]); put('livSand', [...G.sand, G.sandAmount, G.grit]); put('livMoss', [...G.moss, G.mossAmount, 0]); if (c.light) put('livCa', c.light); if (c.dark) put('livCb', c.dark); if (c.sand) put('livCs', c.sand); if (c.moss) put('livCm', c.moss);
      K.near = G.near; undo.push(draw.ground(mesh)); const n = Math.round(Q.rocks * G.rocks); if (n && s.steepShare > .01) { rock = rocks(T, mesh, { ...s, cliff: G.cliff }, n, { keep: G.keep, size: Math.min(1.5, G.thick * .42) }); if (rock) { rock.material = draw.rock(); scene.add(rock); own.push(rock.geometry, rock.material, rock); undo.push(() => scene.remove(rock)); ground0.rocks = rock.count; } }
      apply(); return ground0;
    },
    /* 공기. 장면 전체의 안개를 세 층으로 바꾼다(fog: false 인 재질은 그대로). 값은 air.js 의 AIR. 색을 주지 않으면 장면의 안개 색에서 정한다 */
    air(o = {}) {
      const a = airSet = merge(merge(AIR, airFrom(scene.fog)), o), D = density(a); put('livAirR', a.range); put('livAirH', [...a.height, a.base]); put('livAirD', [...D, 0]); a.color.forEach((c, i) => put('livAir' + i, c)); put('livGlow', a.glow); U.livAirOn.value = on.air; undo.push(draw.air(scene)); apply(); return a;
    },
    // 나중에 더한 것에 공기를 입힌다
    adopt(root) { if (airSet) undo.push(draw.air(root)); },
    // 배경으로 세운 먼 산(안개를 받지 않는 재질). crest 마루를 거칠게 자르는 세기
    backdrop(mesh, { color = [.085, .078, .082], crest = 1 } = {}) { const old = mesh.material, m = draw.ridge(mesh, color, crest); mesh.material = on.air ? m : old; hills.push([mesh, m, old]); own.push(m); undo.push(() => { mesh.material = old; }); },
    /* 바람에 흔들리는 것(풀·깃발). axis 세기를 재는 모형의 축, from~to 그 축에서 0~1, bend 가장 많이 밀리는 거리 m */
    sway(mesh, { axis = 'y', from = 0, to = 1, bend = .1 } = {}) { undo.push(draw.sway(mesh, { axis, from, to, bend: still ? bend * .35 : bend })); },
    /* 먼지·모래·불티. share 세 가지의 비, box 카메라 둘레 상자 한 변 m, fires 불티가 나는 곳(8곳까지), dust·lit 먼지의 그늘색과 해 받은 색 */
    motes({ share = { haze: .15, sand: .57, ember: .28 }, box = 46, fires = [], dust, lit, amount = 1 } = {}) {
      if (fires.length > MAX_FIRES) throw new Error('living: 불은 8곳까지'); const s = fires.length ? share : { ...share, ember: 0 }, n = Math.max(6, Math.round(Q.motes * amount * (still ? .4 : 1))), q = quads(T, n, s); U.livBox.value.x = box; U.livFires.value = fires.length; fires.forEach((f, i) => U.livFire.value[i].set(...f.at, f.r || .5)); if (dust) put('livDustC', dust); if (lit) put('livDustL', lit);
      const m = draw.motes(q.geometry); mote = new T.Mesh(q.geometry, m); mote.name = 'living_motes'; mote.frustumCulled = false; mote.renderOrder = 6; mote.userData = { n, count: q.count }; scene.add(mote); own.push(q.geometry, m); undo.push(() => scene.remove(mote)); apply(); return mote;
    },
    // 그리기 전마다 한 번. t 장면의 시각(초), ms 지난 장부터 흐른 시간(자동 조절에만 쓴다. 없으면 조절하지 않는다)
    tick(t, ms = 0) {
      U.livT.value = t; put('livWind', [W.x, W.z, W.speed, W.gust]); const r = W.run(0, 0, 0, t) * .55; U.livFlow.value.set(W.x * r, W.z * r);
      const e = camera.matrixWorld.elements, p = camera.position, b = U.livBox.value.x * .36, l = Math.hypot(e[8], e[10]) || 1; U.livLook.value.set(p.x - e[8] / l * b, 0, p.z - e[10] / l * b); U.livPx.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); if (ms) gov.push(ms);
    },
    set(o) { Object.assign(on, o); U.livOn.value = on.terrain; U.livAirOn.value = on.air; U.livMoteOn.value = on.motes; if (mote) mote.visible = on.motes > 0; if (rock) rock.visible = on.terrain > 0; hills.forEach(([x, m, old]) => { x.material = on.air ? m : old; }); },
    stats() { return { version: VERSION, tier: name, level: gov.level, median: gov.median, backend: gpu ? 'webgpu' : 'webgl2', materials: patched.size, motes: mote ? { drawn: mote.geometry.instanceCount, ...mote.userData.count } : null, terrain: ground0, textureKB: Math.round((Q.noise ** 2 * 4 * 1.333 + Q.map ** 2 * 8) / 1024) }; },
    dispose() { undo.reverse().forEach(f => f()); undo.length = 0; own.forEach(x => x && x.dispose && x.dispose()); own.length = 0; patched.clear(); hills.length = 0; mote = rock = null; },
  };
  return api;
}
/* 공통 엔진 이름으로도 부를 수 있다. 이미 있는 USAN_ENGINE 은 지우지 않고 한 칸만 더한다 */
const E = globalThis.USAN_ENGINE = globalThis.USAN_ENGINE || {}; if (!E.living) E.living = { version: VERSION, create: createLiving };
