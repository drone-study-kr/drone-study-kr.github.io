/* 카메라 여섯 구도. 자리는 앞장선 만호장을 기준으로 적는다(+z 가 나아가는 쪽, 해는 뒤쪽 낮은 곳). 모든 구도가 해를 마주 본다
   pos·look (t 0~1) → [좌우, 땅에서의 높이, 앞뒤] · fov 세로 화각(가로 화면 기준) · len 초 · shadow 그림자 지도 반폭(m) */
import { mix, ss, clamp } from '../../assets/characters-aaa/src/math.js'; import { height, KNOLL, KNOLL_Y, LOOP } from './terrain.js'; import { ROCKS } from './troop.js';
const L = (a, b) => t => a.map((v, i) => mix(v, b[i], t));
export const SHOTS = [
  { id: 'wide', len: 12, fov: 25, shadow: 34, pos: L([-7, 4.2, 41], [-2.5, 2.1, 27]), look: L([1.5, 2.9, -14], [2.2, 3.2, -10]) },
  { id: 'near', len: 11, fov: 27, shadow: 17, pos: L([-4.6, 1.75, 8.8], [-2.9, 1.95, 6.2]), look: L([.35, 1.75, -1.2], [.25, 1.95, -.6]), hand: 1 },
  { id: 'hoof', len: 9, fov: 36, shadow: 20, pos: L([2.9, .40, 9.6], [1.9, .48, 5.4]), look: L([-.5, .95, -2], [-.1, 1.05, -1]), hand: 1 },
  { id: 'flag', len: 10, fov: 31, shadow: 18, pos: L([-6.4, 1.5, 5.6], [-5.6, 1.9, 7.6]), look: L([-1.2, 3.1, -3.6], [-.6, 2.9, -3.2]), hand: 1 },
  { id: 'side', len: 11, fov: 30, shadow: 24, pos: L([-21, 2.3, 9], [-17, 2.6, 15]), look: L([3, 1.9, -7], [4, 1.8, -5]), hand: .6 },
  { id: 'crest', len: 12, fov: 36, shadow: 34, pos: L([-24, 15, 30], [-15, 11.5, 36]), look: L([4, .5, -24], [3, 1, -18]) }
];
/* 언덕 구도: 병력이 언덕 앞을 지날 때만 여섯째 구도를 대신한다 */
const knoll = z => Math.abs(z - (KNOLL.z - 20)) < 75;
export function frameShot(S, s, time, a) {
  const c = S.cam, t = clamp(time / s.len, 0, 1.15), e = t * t * (3 - 2 * Math.min(1, t)) * .5 + t * .5, T = Math.min(1.1, e), p = s.pos(T), q = s.look(T), u = S.user; S.knoll = false; let px = a.x + p[0], pz = a.z + p[2], lx = a.x + q[0], lz = a.z + q[2], py = height(px, pz) + p[1], ly = height(lx, lz) + q[1], fov = s.fov;
  if (s.id === 'crest' && (S.onKnoll = time < .05 ? knoll(a.z) : S.onKnoll)) { S.knoll = true; px = KNOLL.x - 9.5; pz = KNOLL.z + 8.5 + time * .22; py = KNOLL_Y + 2.15; lx = a.x - 6; lz = a.z - 16; ly = height(lx, lz) + 2.2; fov = 38; }
  /* 세로 화면: 가로로 보이는 폭을 지키려고 화각을 넓히고, 모자라면 물러난다 */
  const A = c.aspect, h = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.6); let back = 1; if (A < 1.6) { const want = A < 1 ? h * .47 : h * mix(.80, 1, ss(1, 1.6, A)), v = 2 * Math.atan(Math.tan(want / 2) / A) * 180 / Math.PI, lim = A < 1 ? 50 : 46; if (v > lim) { back = Math.tan(v * Math.PI / 360) / Math.tan(lim * Math.PI / 360); fov = lim; } else fov = Math.max(v, fov * .8); }
  let dx = px - lx, dy = py - ly, dz = pz - lz; let R = Math.hypot(dx, dy, dz) * u.zoom * mix(1, back, .9), yaw = Math.atan2(dx, dz) + u.yaw, pit = clamp(Math.asin(dy / Math.hypot(dx, dy, dz)) + u.pitch, -.12, 1.25); px = lx + Math.sin(yaw) * Math.cos(pit) * R; pz = lz + Math.cos(yaw) * Math.cos(pit) * R; py = ly + Math.sin(pit) * R;
  const hd = (s.hand || .25) * (S.o.calm ? 0 : 1), w = S.t; px += hd * (.035 * Math.sin(w * 1.7) + .02 * Math.sin(w * 4.1)); py += hd * (.028 * Math.sin(w * 2.3 + 1) + .016 * Math.sin(w * 5.3)); ly += hd * .03 * Math.sin(w * 1.9 + 2);
  /* 땅과 바위 위로 */
  let floor = height(px, pz) + .32; if (!S.knoll) for (const [x, z, r] of ROCKS) { const zz = z + Math.round((pz - z) / LOOP) * LOOP, d = Math.hypot(px - x, pz - zz); floor = Math.max(floor, height(px, pz) + .32 + ss(r + 7, r + 1.2, d) * r * 1.25); } py = Math.max(py, floor);
  c.position.set(px, py, pz); c.lookAt(lx, ly, lz); if (c.fov !== fov) { c.fov = fov; } c.updateProjectionMatrix(); c.updateMatrixWorld();
}
