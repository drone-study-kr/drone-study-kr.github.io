/* characters-glb · 잰 값 내보내기. 작품이 불러도 되고 tools/verify.py 가 쓴다
   재지 않은 것(그림자 · 재질)은 적지 않는다 → 검사기가 미검사로 센다
   snapshot() 은 저장소 공통 검사기(scripts/usan_engine_qa.py 의 G01~G15)가 읽는 훅 자료다 */
import { posture } from './loader.js';
import { isRide } from './actor.js';
const deg = (r) => r * 180 / Math.PI;
/* 동작의 위상 0~1. 말을 타면 말의 걸음으로 본다 */
export function phaseOf(crowd, u) { const c = u.actor ? u.actor.snapshot() : u.clock, k = (u.actor || u.clock).riding > .5 && u.horse; return k ? u.horse.t / u.mount.clips[u.horse.slot].clip.duration : c.t / u.asset.clips[c.slot].clip.duration; }
/* 모두 같은 때에 움직이면 1, 고르게 흩어지면 0 */
export function sync(phases) { let x = 0, y = 0; for (const p of phases) { x += Math.cos(p * 2 * Math.PI); y += Math.sin(p * 2 * Math.PI); } return phases.length ? Math.hypot(x, y) / phases.length : 0; }
/* 지금 바인드 자세(T-pose)로 보이는가. 근경은 뼈를, 원경은 셰이더가 쓰는 행렬 표를 본다 */
export function exposed(T, crowd, u) {
  const A = u.asset; if (!A.humanoid) return false; if (u.actor) { const a = u.actor; a.root.updateMatrixWorld(true); return posture(T, (k) => a.names ? a.names[k] : (a.names = Object.fromEntries(Object.keys(A.map).map((n) => [n, a.body.getObjectByName(A.map[n].name)])))[k], (k) => A.info.rest.get(A.map[k]).lq); }
  const f = crowd.far.get(A); if (!f) return false; /* 행렬이 '선 자세 → 지금 자세' 이므로 위팔 둘이 돌지 않았으면 바인드 자세다 */ if (A.restArms === undefined) { const p = (k) => A.info.rest.get(A.map[k]).p, d = (S) => { const v = p('farm' + S).clone().sub(p('uarm' + S)).normalize(); return -v.y; }; A.restArms = d('L') < .82 && d('R') < .82; } if (!A.restArms) return false;
  return ['uarmL', 'uarmR'].every((k) => { const j = f.bone(A.map[k].name); if (j < 0) return false; const at = A.info.rest.get(A.map[k]).p, o = f.point(j, at.toArray(), u.clock.slot, u.clock.t, []), e = f.point(j, [at.x + 1, at.y, at.z], u.clock.slot, u.clock.t, []), g = f.point(j, [at.x, at.y + 1, at.z], u.clock.slot, u.clock.t, []); return Math.acos(Math.min(1, e[0] - o[0])) < .052 && Math.acos(Math.min(1, g[1] - o[1])) < .052; });
}
/* 안장과 골반 사이가 맞춘 값에서 벗어난 거리(m). 말을 타지 않았으면 null */
export function saddleGap(T, crowd, u) {
  const ride = (u.actor || u.clock).riding || 0, A = u.asset, M = u.mount; if (!M || ride < .999) return null; const up = .11 * A.height / 1.75;
  if (u.actor) { const a = u.actor; a.root.updateMatrixWorld(true); const s = M.seatAt.clone().applyMatrix4(a.seatBone.matrixWorld), h = new T.Vector3().setFromMatrixPosition(a.body.getObjectByName(A.map.hips.name).matrixWorld); a.root.worldToLocal(s); a.root.worldToLocal(h); return Math.hypot(h.x - s.x, h.y - s.y - up, h.z - s.z) * u.size; }
  const f = crowd.far.get(A), h = crowd.far.get(M); if (!f || !h) return null; const c = u.clock, j = f.bone(A.map.hips.name), p = A.info.rest.get(A.map.hips).p.toArray(), hip = f.point(j, p, c.slot, c.t, []); if (c.k < 1 && c.prev) { const b = f.point(j, p, c.prev, c.pt, []); for (let i = 0; i < 3; i++) hip[i] = b[i] + (hip[i] - b[i]) * c.k; }
  /* 기수의 행렬에서 말의 행렬을 뺀 만큼 = 안장 맞춤 */ const i = u.fi, k = u.hi; if (i === undefined || k === undefined) return null; const R = new T.Matrix4().fromArray(f.mesh.instanceMatrix.array, i * 16), H = new T.Matrix4().fromArray(h.mesh.instanceMatrix.array, k * 16).invert(), v = new T.Vector3(...hip).applyMatrix4(R).applyMatrix4(H), s = h.seat(u.horse); return Math.hypot(v.x - s[0], v.y - s[1] - up, v.z - s[2]) * u.size;
}
export function snapshot(T, crowd, work) {
  const units = crowd.units.map((u, i) => { const ride = (u.actor || u.clock).riding > .5, H = u.asset.height * u.size, W = ride ? .55 : .35, L = ride ? 2.2 : .35, sn = Math.abs(Math.sin(u.yaw)), cn = Math.abs(Math.cos(u.yaw)), w = W * cn + L * sn, l = L * cn + W * sn, h = ride ? H + .9 : H, y = u.y, base = u.base, c = u.actor ? u.actor.snapshot() : u.clock, C = u.asset.clips[c.slot], M = ride && u.mount.clips[u.horse.slot], stride = ride ? M.speed : C.speed, went = u.went === undefined ? u.v : u.went, rate = u.rate || 1, o = { id: 'u' + i, kind: ride ? 'cavalry' : 'soldier', pos: [u.x, y, u.z], rot: [0, deg(u.yaw), 0], velocity: [Math.sin(u.yaw) * went, 0, Math.cos(u.yaw) * went], heading_deg: deg(u.yaw), bbox: { min: [u.x - w / 2, y, u.z - l / 2], max: [u.x + w / 2, y + h, u.z + l / 2] }, height: h, ground_y: base, anim_phase_deg: phaseOf(crowd, u) * 360 % 360, lod: u.actor ? 0 : 1}; if (stride > 0 && went > .2) { o.stride_speed = stride * u.size; o.anim_speed = rate; } return o; });
  return { version: 1, work, mode: 'scene', units };
}
export { isRide };
