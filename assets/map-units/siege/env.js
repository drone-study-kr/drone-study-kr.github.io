/* 일꾼(Worker)과 node 에는 window 가 없다. 고전 스크립트(surface.js · boids.js · debris.js)가 기대는 이름을 먼저 세운다 */
if (typeof globalThis.window === 'undefined') globalThis.window = globalThis;
