/* 우산노트 · USAN_ENGINE 공용 GLB 인물 v1.1 (2027-01-02) — 설명은 README_GLB.md
   · .glb 를 assets/models/ 에 넣으면 그 인물을, 없으면 절차적 모델을 같은 방법으로 재생한다. three.js 는 부르는 쪽이 넘긴다(r170 이상, WebGLRenderer)
   쓰기  import { createCharacters } from '/assets/usan-world/characters-glb/index.js?v=2';
         const chars = createCharacters(THREE, renderer);                  // tier: 'mobile' | 'desktop', 비우면 기기에 맞춘다
         const one = await chars.actor('ancient-infantry');  scene.add(one.root);
         one.setSpeed(1.4);  one.play('spear_thrust', { fade: .2 });      // 매 장: one.update(dt)
         const crowd = await chars.crowd('steppe-cavalry', 300);  scene.add(crowd.group);   // 매 장: crowd.update(dt, camera, 화면 높이) */
import { Library } from './src/loader.js';
import { Actor, bindMount } from './src/actor.js';
import { Crowd, TIERS } from './src/crowd.js';
import { SilhouetteCamera, silhouetteLight, LIMIT } from './src/camera.js';
import { SLOTS } from './src/motions.js';
import { Platform } from './src/platform.js';
export { Platform, Library, Actor, Crowd, TIERS, SilhouetteCamera, silhouetteLight, LIMIT, SLOTS };
export const isMobile = () => typeof navigator !== 'undefined' && (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);

export function createCharacters(THREE, renderer, o) {
  o = o || {}; const lib = new Library(THREE, renderer, o), tier = o.tier || (isMobile() ? 'mobile' : 'desktop');
  /* 말이 필요한 인물이면 말까지 함께 읽는다 */
  const pair = async (id) => { const A = typeof id === 'string' ? await lib.load(id) : id, m = A.entry.mount === undefined ? 'horse' : A.entry.mount; if (!m) return [A, null]; const M = await lib.load(m); bindMount(A, M); return [A, M]; };
  return {
    slots: SLOTS, tier, lib, load: (id) => lib.load(id), loadFile: (buf, entry) => lib.loadBuffer(buf, entry), manifest: () => lib.manifest(),
    async actor(id, p) { const [A, M] = await pair(id); return new Actor(THREE, A, Object.assign({ mount: M, shadow: tier !== 'mobile' }, p)); },
    /* id 는 이름 하나 또는 여러 개. 여러 개면 번갈아 세운다. p 는 Crowd.fill 과 Crowd 의 값 */
    async crowd(id, n, p) { const sets = await Promise.all([].concat(id).map(pair)), c = new Crowd(THREE, Object.assign({ tier }, p)); for (const [A, M] of sets) await c.prepare(A, M); c.sets = sets; return c.fill(n, p); },
    dispose: () => lib.dispose()
  };
}
