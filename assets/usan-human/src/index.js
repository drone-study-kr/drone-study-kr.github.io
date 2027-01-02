/* 우산 사람 움직임(usan-human) v1.0 — 쓰는 법은 docs/USAN_HUMAN.md. 그리기는 우산 엔진 GPT판(usan-engine-gpt)이 맡고, 이 묶음은 뼈대 규격 · 동작 라이브러리 · 걸음 · 무리 · 검사를 맡는다 */
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeHumans } from './crowd.js'; import { makeLibrary } from './library.js'; import { makeTrack } from './track.js'; import { GAITS, gaitAt } from './motion.js'; import * as skeleton from './skeleton.js'; import { loadBody } from './body.js'; import { makeImpostor } from './impostor.js'; import * as ride from './ride.js'; import { rideQA, RIDE_LIMITS } from './ride-qa.js'; import { makeQA, gHook } from './qa.js';
export const VERSION = '1.0.0'; export { stepSprings } from '../../usan-engine-gpt/deps/three-kingdoms-heroes/v2/src/springs.js'; export { loadBody, rideQA, RIDE_LIMITS, ride, makeTrack, GAITS, gaitAt, skeleton, makeQA, gHook, makeLibrary, GLTFLoader };
/* E 는 엔진의 장면 문맥. groups 는 엔진의 peopleAdd 와 같은 꼴이고, 사람마다 {path, v, style, platform, end, rest …} 또는 만들어 둔 track 을 준다 */
export async function humans(E, groups, o = {}) {
  const L = new GLTFLoader(), url = p => E.url('usan-human/' + p), log = { bodies: [], ms: 0 }, t0 = performance.now(); const gl = await L.loadAsync(url('motions/usan-motions.glb')), lib = makeLibrary(gl), cache = new Map();
  for (const g of groups) if (g.glb) { const list = await (await fetch(url('models/manifest.json'))).json(); g.cast = list.cast[g.glb]; if (!g.cast) throw new Error('models: ' + g.glb); }
  const body = async (kd, make) => { if (!kd.cast || o.procedural) return make(); const f = kd.cast.file; if (!cache.has(f)) cache.set(f, loadBody(L, url('models/' + f))); const r = await cache.get(f); log.bodies.push({ file: f, ok: r.ok, problems: r.problems, fixes: r.fixes }); if (r.ok) return Object.assign({ source: 'glb' }, r.copy()); console.warn('usan-human: ' + f + ' 을 쓰지 않고 절차 모형으로 되돌아갑니다: ' + r.problems.join(' / ')); return make(); };
  if (o.cull !== false) groups = groups.map(g => Object.assign({}, g, { men: E.tier.crowd < 1 && !g.keep ? g.men.filter((m, i) => i < 2 || Math.abs(Math.sin(i * 91.7)) < E.tier.crowd) : g.men }));
  if (o.lod) E.humanLod = o.lod; const H = E.humans = E.people = await makeHumans(Object.assign(E, {}), groups, { lib, body, impostor: o.impostor === false ? null : makeImpostor }); H.log = log; log.ms = performance.now() - t0; H.qa = makeQA(E, H); return H;
}
