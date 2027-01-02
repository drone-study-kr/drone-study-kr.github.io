// 쇠붙이가 부딪칠 때 튀는 작은 불똥. 빛나는 검기는 쓰지 않는다
import * as T from 'three';
import { rnd } from './math.js';
const FULL = 14;
// events: [{ t 맞닿는 시각(초), p 접점(Vector3) }]
// amount: 불꽃이 내는 빛의 양. 1 = 줄이기 전, .5 = 절반. 톤 매핑이 밝기 차이를 눌러 버리므로 밝기가 아니라 가닥 수를 줄여야 화면에서도 그만큼 줄어든다
export function makeSparks({ events, amount = .5, life = .22, color = new T.Color(3.2, 2.1, 1.0), shade }) {
  const R = rnd(5), sd = Array.from({ length: FULL }, () => [R() - .5, R() * .9 - .1, R() - .5]), reach = n => sd.slice(0, n).reduce((a, s) => a + Math.hypot(s[0] * 4.6, s[1] * 3.8, s[2] * 4.6), 0);
  const K = Math.max(1, Math.round(FULL * amount)), glow = amount * reach(FULL) / reach(K), pos = new Float32Array(K * 6), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setDrawRange(0, K * 2);
  const m = shade.spark(color.clone().multiplyScalar(glow)), o = new T.LineSegments(g, m); o.frustumCulled = false; o.userData.glow = glow;
  o.userData.tick = t => {
    const e = events.find(e => t >= e.t && t < e.t + life); o.visible = !!e; if (!e) return; const u = t - e.t; m.opacity = (1 - u / life) * .9;
    for (let i = 0; i < K; i++) { const s = sd[i]; for (const [j, v] of [[0, u], [3, u + .018]]) { pos[i * 6 + j] = e.p.x + s[0] * 4.6 * v; pos[i * 6 + j + 1] = e.p.y + s[1] * 3.8 * v - 4.9 * v * v; pos[i * 6 + j + 2] = e.p.z + s[2] * 4.6 * v; } } g.attributes.position.needsUpdate = true;
  };
  return o;
}
