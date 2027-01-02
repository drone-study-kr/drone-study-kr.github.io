/* 동작 라이브러리: motions/usan-motions.glb 하나를 모든 인물이 함께 쓴다. 가까운 사람은 AnimationMixer 로, 먼 사람은 같은 표를 바로 읽는다 → 거리 단계가 바뀌어도 위상과 자세가 같다 */
import * as T3 from '../../usan-engine-gpt/src/three.js'; import { NAMES, BONES } from './skeleton.js'; import { nlerp } from './q.js';
const TRUNK = ['hips', 'spine', 'chest', 'neck', 'head', 'leftUpperArm', 'leftLowerArm', 'rightUpperArm', 'rightLowerArm'];
export function makeLibrary(gltf) {
  const meta = gltf.scene.userData.usan.clips, clips = Object.fromEntries(gltf.animations.map(c => [c.name, c])), T = {}; for (const [n, c] of Object.entries(clips)) { const t = T[n] = { n: c.tracks[0].times.length - 1, q: {}, hips: null }; for (const k of c.tracks) { const [b, p] = k.name.split('.'); if (p === 'position') t.hips = k.values; else t.q[b] = k.values; } }
  const lib = { meta, clips, names: Object.keys(clips),
    /* 위상 u(0~1)의 자세. 규격 뼈대의 지역 회전 */
    sample(name, u, bones = TRUNK) { const t = T[name], x = (u - Math.floor(u)) * t.n, i = Math.min(t.n - 1, x | 0), k = x - i, q = {}, H = BONES.hips[1]; for (const b of bones) { const v = t.q[b], a = i * 4; q[b] = nlerp([v[a], v[a + 1], v[a + 2], v[a + 3]], [v[a + 4], v[a + 5], v[a + 6], v[a + 7]], k); } return { hips: [0, 1, 2].map(j => t.hips[i * 3 + j] * (1 - k) + t.hips[i * 3 + 3 + j] * k - H[j]), q }; },
    /* 여러 클립을 몫대로 섞는다. W = [[이름, 위상, 몫]…] */
    blend(W) { let r = null, s = 0; for (const [n, u, w] of W) { if (w < .002) continue; const p = lib.sample(n, u); if (!r) { r = p; s = w; continue; } const k = w / (s + w); s += w; for (const b of TRUNK) r.q[b] = nlerp(r.q[b], p.q[b], k); r.hips = r.hips.map((v, i) => v * (1 - k) + p.hips[i] * k); } return r; },
    /* 가까운 사람 한 명의 살아 있는 뼈대. 규격 뼈대의 Bone 나무에 AnimationMixer 를 붙인다 */
    rig() { const B = {}; for (const n of NAMES) { const b = B[n] = new T3.Bone(), [p, a] = BONES[n], o = p ? BONES[p][1] : [0, 0, 0]; b.name = n; b.position.set(a[0] - o[0], a[1] - o[1], a[2] - o[2]); if (p) B[p].add(b); } const mx = new T3.AnimationMixer(B.hips), act = {}; B.hips.name = 'hips'; const H = BONES.hips[1]; return { bones: B, mixer: mx, blend(W) { let sum = 0; for (const q of W) sum += q[2]; for (const n in act) act[n].weight = 0; for (const [n, u, w] of W) { let a = act[n]; if (!a) { a = act[n] = mx.clipAction(clips[n]); a.play(); } a.time = (u - Math.floor(u)) * clips[n].duration; a.weight = w / sum; a.paused = false; } mx.update(0); const q = {}; for (const b of TRUNK) q[b] = B[b].quaternion.toArray(); const p = B.hips.position; return { hips: [p.x - H[0], p.y - H[1], p.z - H[2]], q }; }, dispose() { mx.stopAllAction(); mx.uncacheRoot(B.hips); } }; }
  }; return lib;
}
/* 빠르기 → 클립의 몫. 세 걸음이 같은 위상으로 돈다 */
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function weights(lib, v, ph, style, t) { const a = lib.meta[style].v, b = lib.meta.jog.v, c = lib.meta.run.v, mv = ss(.04, .62, v), kj = ss(a, b, v) * (1 - ss(b, c, v)), kr = ss(b, c, v), kw = 1 - kj - kr; return [[style, ph, kw * mv], ['jog', ph, kj * mv], ['run', ph, kr * mv], ['idle', t / lib.meta.idle.dur, 1 - mv]].filter(q => q[2] > .002); }
