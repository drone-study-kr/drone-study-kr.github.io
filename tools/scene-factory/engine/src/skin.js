/* 뼈가 있는 자산: 낙타(측대보)와 걷는 사람(공용 모션 USAN_MOTION). 자리와 위상은 개체마다 iA · iB 로 준다
   iA = (x, 땅 높이, z, 방향) · iB = (걸음 위상, 크기, 앞뒤 기울기, 씨앗) */
import { InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage, Mesh, DataTexture, RGBAFormat, FloatType, NearestFilter } from 'three/webgpu';
import { Fn, attribute, positionGeometry, normalGeometry, normalLocal, vec2, vec3, vec4, float, sin, cos, fract, mix, step, max, abs, smoothstep, dot, floor, int, ivec2, textureLoad, mod } from 'three/tsl';
import { uber } from './mats.js';
export function instanced(src, n) { const g = new InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); g.instanceCount = n; const a = new InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(DynamicDrawUsage); b.setUsage(DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); return { g, a, b, set(i, x, y, z, yaw, ph, s, pitch, seed) { const k = i * 4; a.array[k] = x; a.array[k + 1] = y; a.array[k + 2] = z; a.array[k + 3] = yaw; b.array[k] = ph; b.array[k + 1] = s; b.array[k + 2] = pitch; b.array[k + 3] = seed; }, done() { a.needsUpdate = b.needsUpdate = true; } }; }
const turn = (v, a) => { const s = sin(a), c = cos(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };
const tilt = (v, a) => { const s = sin(a), c = cos(a); return vec3(v.x.mul(c).sub(v.y.mul(s)), v.x.mul(s).add(v.y.mul(c)), v.z); };
/* 낙타: museum/silkroad/shaders.js 의 herdPos 를 그대로 옮겼다. 같은 쪽 앞뒤 다리가 함께 나간다. 한 걸음(위상 1) = 2.35 m */
export const CAMEL_STRIDE = 2.35;
export function camelMat(U, T) {
  const K = attribute('bone', 'vec4').mul(255), A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4');
  const pos = Fn(() => {
    const bn = floor(K.x.add(.5)).toVar(), wu = K.y.div(255), wl = K.z.div(255), gp = floor(K.w.add(.5)), ph = B.x, q = vec3(positionGeometry).toVar(), n = vec3(normalGeometry).toVar(), TA = 6.28318;
    const walker = step(2.5, gp), rot = (c, a) => { const s = sin(a), k = cos(a), d = q.xy.sub(c); q.assign(vec3(c.x.add(d.x.mul(k)).sub(d.y.mul(s)), c.y.add(d.x.mul(s)).add(d.y.mul(k)), q.z)); n.assign(vec3(n.x.mul(k).sub(n.y.mul(s)), n.x.mul(s).add(n.y.mul(k)), n.z)); };
    /* 다리 1~4: 앞왼 앞오 뒤왼 뒤오 */
    const leg = step(.5, bn).mul(step(bn, 4.5)).mul(walker.oneMinus()), hind = step(2.5, bn), right = step(.5, fract(bn.mul(.5).add(.5))).oneMinus().toVar(), f = fract(ph.add(right.mul(.5)).add(hind.oneMinus().mul(.07))), th = cos(f.mul(TA)).mul(.335).add(.02), sw = max(sin(f.sub(.5).mul(TA)), 0), kn = sw.mul(-.92).mul(float(1).sub(hind.mul(.42)));
    rot(mix(vec2(.505, .57), vec2(-.805, .63), hind), kn.mul(wl).mul(leg)); rot(mix(vec2(.49, 1.17), vec2(-.66, 1.25), hind), th.add(sw.mul(.16)).mul(wu).mul(leg));
    const nk = step(4.5, bn).mul(step(bn, 5.5)).mul(walker.oneMinus()); rot(vec2(.88, 1.34), sin(ph.mul(12.5664).add(.6)).mul(.05).sub(.02).mul(wu).mul(nk)); q.z.addAssign(sin(ph.mul(TA).add(B.w.mul(9))).mul(.045).mul(wu).mul(nk));
    const tl = step(5.5, bn).mul(step(bn, 6.5)).mul(walker.oneMinus()); q.z.addAssign(sin(ph.mul(3.14159).add(B.w.mul(7))).mul(.10).mul(wu).mul(tl));
    const wl2 = step(6.5, bn).mul(step(bn, 8.5)).mul(walker), sd = step(7.5, bn); rot(vec2(0, .90), sin(ph.add(sd.mul(.5)).mul(TA)).mul(.42).mul(wu).mul(wl2));
    const bob = sin(ph.mul(12.5664).add(.9)).mul(.026), ro = sin(ph.mul(TA)).mul(.030), up = smoothstep(.55, 1.15, q.y).mul(walker.oneMinus());
    q.assign(vec3(q.x, q.y.add(bob.add(q.z.mul(ro)).mul(up)).add(sin(ph.mul(12.5664)).mul(.018).mul(walker)), q.z.sub(q.y.sub(1.1).mul(ro).mul(up))));
    normalLocal.assign(turn(tilt(n, B.z), A.w)); return turn(tilt(q.mul(B.y), B.z), A.w).add(A.xyz);
  })();
  return uber(U, T, { position: pos, seed: B.w.mul(97).add(1), tint: vec3(.95), cap: 1.8, bump: .9, wet: 0, snow: 0 });
}
/* 사람: 한 걸음을 64장으로 구운 뼈 행렬을 무늬 한 장에 담아 꼭짓점에서 읽는다 */
export function gaitTex(G) { const b = G.bake(64), t = new DataTexture(b.data, b.width, b.height, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; }
export function personMat(U, T, tex) {
  const K = attribute('bone', 'vec4').mul(255), A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4');
  const pos = Fn(() => {
    const fr = fract(B.x).mul(64).toVar(), f0 = int(floor(fr)), f1 = int(mod(floor(fr).add(1), 64)), k = fract(fr), ba = int(K.x.add(.5)), bb = int(K.y.add(.5)), w = K.z.div(255);
    const row = (b, r) => mix(textureLoad(tex, ivec2(b.mul(3).add(r), f0)), textureLoad(tex, ivec2(b.mul(3).add(r), f1)), k), R = [0, 1, 2].map(r => mix(row(ba, r), row(bb, r), w).toVar()), p = vec4(positionGeometry, 1), n = normalGeometry;
    const q = vec3(dot(R[0], p), dot(R[1], p), dot(R[2], p)), m = vec3(dot(R[0].xyz, n), dot(R[1].xyz, n), dot(R[2].xyz, n));
    /* 모션 좌표(x 왼쪽 · z 앞) → 엔진 좌표(x 앞 · z 오른쪽) */ normalLocal.assign(turn(vec3(m.z, m.y, m.x.negate()), A.w)); return turn(vec3(q.z, q.y, q.x.negate()).mul(B.y), A.w).add(A.xyz);
  })();
  return uber(U, T, { position: pos, seed: B.w.mul(97).add(1), tint: vec3(.95), bump: .8, cap: 2.4, wet: 0, snow: 0 });
}
export function skinned(scene, src, n, mat) { const I = instanced(src, n), m = new Mesh(I.g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return Object.assign(I, { mesh: m }); }
