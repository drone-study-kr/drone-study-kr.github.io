/* characters-glb · 긴 무기의 방향. 맨손으로 찍은 동작에 창을 쥐여 주면 팔을 따라 휘둘린다.
   GLB 가 가져온 동작에서만 창과 소총이 아래 쪽을 가리키게 잡아 준다. 칼과 절차적 동작은 손을 그대로 따른다 */
const AIM = { idle: [-.05, .95, .30], walk: [-.04, .90, .43], run: [.03, .28, .96], disembark: [-.05, .74, .67], hit_recoil: [-.16, .86, .48], spear_thrust: [.03, .05, 1] };
/* mix: [[동작, 무게, 출처], …] · weapon 은 손 뼈의 자식, body 는 그 사람의 뿌리 */
export function steady(T, body, weapon, mix, tmp) {
  if (!weapon || weapon.userData.weapon === 'sword') return; const home = weapon.userData.home; if (!home) return; let k = 0, x = 0, y = 0, z = 0; for (const [slot, w, src] of mix) { const a = AIM[slot.replace(/^ride:/, '')]; if (!a || src === 'procedural' || src === 'none') continue; k += w; x += a[0] * w; y += a[1] * w; z += a[2] * w; }
  weapon.quaternion.copy(home); if (k < .01) return; const hand = weapon.parent, q = tmp.q || (tmp.q = new T.Quaternion()), b = tmp.b || (tmp.b = new T.Quaternion()), h = tmp.h || (tmp.h = new T.Quaternion()), v = tmp.v || (tmp.v = new T.Vector3()), p = tmp.p || (tmp.p = new T.Vector3()), s = tmp.s || (tmp.s = new T.Vector3()), Z = tmp.Z || (tmp.Z = new T.Vector3(0, 0, 1));
  hand.updateWorldMatrix(true, false); hand.matrixWorld.decompose(p, h, s); body.matrixWorld.decompose(p, b, s); q.setFromUnitVectors(Z, v.set(x, y, z).normalize()).premultiply(b).premultiply(h.invert()); weapon.quaternion.slerp(q, Math.min(1, k));
}
