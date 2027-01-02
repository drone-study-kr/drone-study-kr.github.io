// 기병 모듈 묶음. 필요한 파일만 따로 불러도 된다. 쓰는 법은 README.md
export { Horse, GAITS, strideHz, gaitAt, legPhase } from './horse.js';
export { initSprings, stepSprings } from './springs.js';
export { hoofTracks, hoofPrints } from './hooves.js';
export { makeDust } from './dust.js';
export { makeSparks } from './clash.js';
export { LENS, lensFov, makeRig } from './camera.js';
export { goldenHour, lightRig } from './light.js';
export { chooseTier, openStage, freshCanvas, glRenderer, Pace, BUDGET, isMobile, lodDistance, lodAt } from './tier.js';
export { SLOTS } from './slots.js';
