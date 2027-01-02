/* characters-glb · 움직이는 발판(상륙정 · 배 · 수레). 탄 사람은 발판 좌표로 살고, 끝을 넘는 그 장에 세계 좌표로 옮겨 적는다
   옮겨 적을 때 자리 · 방향 · 빠르기 · 높이 차를 그대로 넘기므로 튀지 않는다. 높이 차는 그 뒤 중력으로 줄어든다
   deck(x, z) → 그 자리의 높이(발판 좌표, m) 또는 밖이면 null. 경사판처럼 움직이는 곳은 그때그때 다른 값을 돌려주면 된다 */
export class Platform {
  constructor(T, object, o) { this.T = T; this.object = object; this.deck = o.deck; this.exit = o.exit || null; this.reach = o.reach || 12; this.M = new T.Matrix4(); this.I = new T.Matrix4(); this.was = new T.Matrix4(); this.v = new T.Vector3(); this.e = new T.Vector3(); this.age = 0; this.id = 'p' + Math.random().toString(36).slice(2, 8); this.out = { x: 0, y: 0, z: 0 }; this.update(0); }
  /* 물체를 옮긴 뒤 한 장에 한 번 부른다 */
  update(dt) { this.was.copy(this.M); this.object.updateWorldMatrix(true, false); this.M.copy(this.object.matrixWorld); this.I.copy(this.M).invert(); if (!this.age++) this.was.copy(this.M); this.dt = dt; const m = this.M.elements; this.yaw = Math.atan2(m[8], m[10]); }
  world(x, y, z) { const v = this.v.set(x, y, z).applyMatrix4(this.M); this.out.x = v.x; this.out.y = v.y; this.out.z = v.z; return this.out; }
  /* 그 점이 지난 한 장에 움직인 빠르기 */
  speed(x, y, z, r) { if (!(this.dt > 0)) return r.set(0, 0, 0); r.set(x, y, z).applyMatrix4(this.M); this.v.set(x, y, z).applyMatrix4(this.was); return r.sub(this.v).multiplyScalar(1 / this.dt); }
  /* 세계의 (x, z) 바로 아래 발판 높이. 기울어 있어 두 번 되짚는다 */
  height(x, z) {
    const m = this.M.elements, dx = x - m[12], dz = z - m[14]; if (dx * dx + dz * dz > this.reach * this.reach) return null; let y = m[13], h = null;
    for (let i = 0; i < 3; i++) { const p = this.v.set(x, y, z).applyMatrix4(this.I); h = this.deck(p.x, p.z); if (h === null) return null; y = this.v.set(p.x, h, p.z).applyMatrix4(this.M).y; } return y;
  }
}
