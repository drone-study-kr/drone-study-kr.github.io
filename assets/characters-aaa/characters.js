/* 우산노트 · 공용 3D 인물 생성기 v1.0 (2027-01-02) — 씨앗 하나로 얼굴·체형·손·복식·계급·낡음·움직임이 모두 다른 사람을 만든다
   · three.js 는 부르는 쪽이 넘긴다(r170 이상, WebGL). 이 폴더는 바깥 파일을 부르지 않는다
   쓰기  import { CharacterKit } from '/assets/characters-aaa/characters.js?v=2';
         const kit = new CharacterKit(THREE, renderer);            // tier: 'mobile' | 'desktop' | 'studio', 비우면 기기에 맞춘다
         scene.add(kit.group); kit.weather = .5;                    // 낡음 0~1
         kit.world = { danger: (x, z) => 0~1, front: (x, z) => 전선까지 m, steer: (agent, dt) => 돌릴 각도 };
         kit.squad(60, 'legio', { role: 'rome-soldier' }).forEach((d, i) => kit.add(d, { x: i % 10, z: i / 10 | 0 }));
         매 장면: kit.update(dt, camera); kit.govern(장면 시간 ms);
   자세히는 README.md */
export { CharacterKit, TIERS } from './src/crowd.js';
export { makeDNA, squad, distance, PRESETS, ROLES, FACES, TONES, EYES, BROWS, NOSES, BEARDS, HAIRS, EXPRESSIONS } from './src/dna.js';
export { RANKS } from './src/outfit.js';
export { Agent, STATES, STATE_NAMES, pair } from './src/behavior.js';
export { build, actor, QUALITY } from './src/build.js';
export { studio } from './src/kit.js';
