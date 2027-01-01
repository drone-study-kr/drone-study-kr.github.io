/* 가까이 잡히는 병사: 부위마다 한 부품(models/gi.bin)을 공용 모션(assets/usan-world/motion.js)의 뼈로 움직인다.
   · 발은 그 자리 땅 높이에 정확히 놓이고, 나아간 거리로 걸음을 정해 미끄러지지 않는다
   · 키 · 머리 방향 · 걸음의 어긋남 · 무기 쥔 자세가 사람마다 다르다
   · 물속이면 다리를 감싸는 흰 거품, 모래 위면 발밑의 짙은 그림자를 바닥에 붙여 깐다 */
import { InstancedMesh, Matrix4, CircleGeometry, MeshBasicNodeMaterial, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, InstancedBufferAttribute } from 'three/webgpu';
import { uv, length, vec2, vec3, float, smoothstep, texture, positionWorld, attribute, sin, mix } from 'three/tsl';
import { hash, clamp, ss, lerp } from './util.js';
import { mx } from './scenes/kit.js';
const BONE = { pelvis: 0, torso: 1, head: 2, thighL: 3, shinL: 4, footL: 5, thighR: 6, shinR: 7, footR: 8 };
/* 공용 모션의 행렬(x 왼쪽 · z 앞)을 이 엔진의 모형 좌표(x 앞 · z 오른쪽)로 */
function bone(M, b, m) { const o = b * 12, a = (r, c) => M[o + r * 4 + c]; return m.set(a(2, 2), a(2, 1), -a(2, 0), a(2, 3), a(1, 2), a(1, 1), -a(1, 0), a(1, 3), -a(0, 2), -a(0, 1), a(0, 0), -a(0, 3), 0, 0, 0, 1); }
/* L: [{x, z, yaw, sp 빠르기, pose 'A'|'B'|'C', run}] */
export async function squad(C, L) {
  const MO = window.USAN_MOTION; if (!MO || C.lite) return null; const G = (await C.model('gi')).parts, n = L.length, mat = C.mat('gi', { vary: 1, wet: 1, soak: 1, rim: 1.15, bump: .8, cap: 2.2 }), K = {};
  const wade = MO.make('humanWalk', { stride: .92, lift: .17, lean: .17, arms: 'hold', bob: .020, sway: .034, twist: .07, sink: .05 }), run = MO.make('humanMarch', { stride: 1.42, lift: .17, lean: .30, bob: .030, sway: .022, sink: .07, push: .75, curl: .55 });
  const part = (g, w) => { const m = new InstancedMesh(G[g], mat, w); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; C.scene.add(m); return { m, n: 0 }; };
  Object.keys(BONE).forEach(b => { if (b !== 'torso' && b !== 'head') K[b] = part(b, n); }); ['A', 'B', 'C'].forEach(p => { const c = L.filter(q => q.pose === p).length; if (c) K['torso' + p] = part('torso' + p, c); }); ['A', 'B'].forEach((p, k) => { const c = L.filter((q, i) => i % 3 === 2 === !!k).length; if (c) K['head' + p] = part('head' + p, c); });
  /* 바닥에 까는 두 겹: 그림자와 거품 */ const disc = new CircleGeometry(1, 28); disc.rotateX(-Math.PI / 2); const flat = f => { const g = disc.clone(), a = new InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aK', a); const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), p = uv().sub(.5).mul(2), r = length(p), k = attribute('aK', 'float'); f(m, r, k, p); const q = new InstancedMesh(g, m, n); q.frustumCulled = false; q.renderOrder = 1; C.scene.add(q); return { q, a }; };
  const dark = flat((m, r, k) => { const a = smoothstep(1, 0, r).mul(.62).add(smoothstep(.55, 0, r).mul(.34)).mul(k); m.colorNode = vec3(.010, .010, .012).mul(a); m.opacityNode = a; });
  const foam = flat((m, r, k) => { const w = positionWorld.xz, t = C.U.t, f = texture(C.T.foam, w.mul(.62).add(vec2(t.mul(.045), t.mul(-.03)))).r, g = texture(C.T.foam, w.mul(1.45).add(vec2(t.mul(-.07), t.mul(.05)))).r, ring = smoothstep(1, .30, r).mul(smoothstep(.0, .22, r).mul(.5).add(.5)), pulse = sin(t.mul(5.2).add(w.x.mul(3)).add(w.y.mul(2))).mul(.10).add(.90), a = smoothstep(.34, .86, f.mul(.62).add(g.mul(.55)).add(ring.mul(.42)).sub(.16)).mul(ring).mul(pulse).mul(k).mul(.92); m.colorNode = vec3(.66, .70, .74).mul(C.U.keyC.mul(.45).add(.55)).mul(a); m.opacityNode = a; });
  const S = new Matrix4(), B = new Matrix4(), N = new Matrix4(), H1 = new Matrix4(), T = new Matrix4();
  return { hide() { Object.values(K).forEach(k => { k.m.visible = false; }); dark.q.visible = foam.q.visible = false; },
    /* at(i) → [x, z]  · ground(x, z) 땅 높이 · water(x, z) 물 높이 */
    update(t, at, ground, water, P) { Object.values(K).forEach(k => { k.n = 0; k.m.visible = true; }); dark.q.visible = foam.q.visible = true;
      L.forEach((q, i) => { const [x, z, go] = at(i), s = (.955 + .10 * hash(i, 11)) * 1.03, G_ = q.run ? run : wade, ph = go / (G_.stride * s) + hash(i, 5), M = G_.pose(ph), y = ground(x, z), w = water(x, z), dep = w - y, yaw = q.yaw + (hash(i, 2) - .5) * .34;
        S.copy(mx(x, y, z, yaw, s)); const put = (key, b, extra) => { const k = K[key]; N.multiplyMatrices(S, bone(M, b, B)); if (extra) N.multiply(extra); k.m.setMatrixAt(k.n++, N); }; for (const b in BONE) if (b !== 'torso' && b !== 'head') put(b, BONE[b]); put('torso' + q.pose, 1);
        /* 머리는 저마다 다른 곳을 본다 */ const ay = (hash(i, 7) - .5) * .9 + .12 * Math.sin(t * .9 + i * 2.3), ax = (hash(i, 8) - .35) * .22; H1.makeRotationY(ay); T.makeTranslation(.0, 1.50, 0); T.multiply(H1).multiply(H1.makeRotationZ(-ax)).multiply(H1.makeTranslation(0, -1.50, 0)); put('head' + (i % 3 === 2 ? 'B' : 'A'), 2, T);
        const wet = ss(.02, .10, dep); dark.q.setMatrixAt(i, mx(x, Math.max(y, w) + .030, z, yaw, lerp(.56, .66, wet) * s)); dark.a.array[i] = lerp(1, .55, wet); foam.q.setMatrixAt(i, mx(x, w + .035, z, hash(i, 3) * 6, (.52 + .30 * clamp(dep / .6)) * s)); foam.a.array[i] = wet * (1 - ss(1.1, 1.5, dep));
        /* 발이 물을 차고 들어갈 때 튀는 물 */ if (P && wet > .1) for (let j = 0; j < 9; j++) { const u = (ph * 2 + j * .111) % 1, c = Math.floor(ph * 2 + j * .111), h = hash(i * 7 + j, c), h2 = hash(j, c + i * 3), a = u * .55, an = h * 6.283, r = .10 + (.5 + 1.1 * h2) * a; P.put(x + Math.cos(an) * r, w + .05 + (1.5 + 1.6 * h2) * a - 4.9 * a * a, z + Math.sin(an) * r, .055 + .15 * a, .62 * wet * (1 - u), h * 9, 1, 0, .86, .89, .92, 1.3); } });
      Object.values(K).forEach(k => { k.m.instanceMatrix.needsUpdate = true; }); [dark, foam].forEach(k => { k.q.instanceMatrix.needsUpdate = true; k.a.needsUpdate = true; }); } };
}
