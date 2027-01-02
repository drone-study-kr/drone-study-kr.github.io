/* characters-glb · 발을 땅에 붙인다(Foot IK). 동작이 평지에서 찍혔으므로, 두 발 아래 땅 높이의 차이만큼 골반을 낮추고 다리 두 마디를 다시 굽힌다
   · 발의 수평 자리는 건드리지 않는다 → 보폭 맞추기가 그대로 살아 있다
   · 발판에서 땅으로 넘어간 발은 높이가 튀지 않게 0.07초에 걸쳐 따라간다
   · 평지에서는 셈하지 않는다 */
const ss = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
export class FootIK {
  constructor(T, actor) {
    const map = actor.asset.map, get = (k) => map[k] && actor.body.getObjectByName(map[k].name); this.T = T; this.actor = actor; this.legs = []; for (const s of ['L', 'R']) { const b = [get('thigh' + s), get('shin' + s), get('foot' + s)]; if (b.every(Boolean)) this.legs.push({ b, q: b.map(() => new T.Quaternion()), d: 0, r: 0, id: null, was: 0, n: new T.Vector3(0, 1, 0), at: new T.Vector3() }); }
    const V = () => new T.Vector3(), Q = () => new T.Quaternion(); this.ok = this.legs.length === 2; this.drop = 0; this.on = false; this.cold = true; this.t = { a: V(), b: V(), c: V(), to: V(), u: V(), n: V(), k: V(), x: V(), y: V(), up: new T.Vector3(0, 1, 0), q: Q(), r: Q(), p: Q(), w: [Q(), Q(), Q()], s: V() }; this.rest = this.ok ? actor.asset.info.rest.get(map.footL).p.y / actor.asset.height : .05;
  }
  /* 다음 동작을 입히기 전에 굽힌 다리를 되돌린다. mixer 는 값이 바뀐 뼈만 다시 쓰기 때문이다 */
  undo() { if (!this.on) return; for (const l of this.legs) l.b.forEach((b, i) => b.quaternion.copy(l.q[i])); this.actor.body.position.y -= this.shift || 0; this.shift = 0; this.on = false; }
  reset() { this.undo(); this.cold = true; this.drop = 0; for (const l of this.legs) { l.r = 0; l.id = null; l.n.set(0, 1, 0); } }
  /* surface(x, z) → { y, id }. base 는 몸이 선 자리의 땅 높이, k 는 세기(공중이면 0) */
  solve(surface, base, size, dt, k) {
    if (!this.ok) return; const t = this.t, A = this.actor, root = A.root, H = A.asset.height * size; root.updateWorldMatrix(true, false); A.body.updateWorldMatrix(false, true); const decay = this.cold ? 0 : Math.exp(-dt / .07), slow = this.cold ? 1 : 1 - Math.exp(-dt / .06); let low = 1e9, flat = true;
    for (const l of this.legs) {
      const p = l.at.setFromMatrixPosition(l.b[2].matrixWorld), g = surface(p.x, p.z), y = g.y - base, id = g.id; if (!this.cold && id !== l.id) l.r += l.was - y; l.r *= decay; if (Math.abs(l.r) < 1e-4) l.r = 0; l.was = y; l.id = id; const e = .09; t.n.set(-(surface(p.x + e, p.z).y - surface(p.x - e, p.z).y) / (2 * e), 1, -(surface(p.x, p.z + e).y - surface(p.x, p.z - e).y) / (2 * e)); if (t.n.y / t.n.length() < .76) t.n.set(0, 1, 0); t.n.normalize(); l.n.lerp(t.n, slow).normalize();
      l.d = (y + l.r) * k; low = Math.min(low, l.d); if (Math.abs(l.d) > .0015 || l.n.y < .9998) flat = false;
    }
    const want = Math.max(-.30 * H, Math.min(.16 * H, low)); this.drop += (want - this.drop) * slow; this.cold = false; if (flat && Math.abs(this.drop) < .0015) return;
    for (const l of this.legs) l.b.forEach((b, i) => l.q[i].copy(b.quaternion)); this.shift = this.drop / size; A.body.position.y += this.shift; A.body.updateWorldMatrix(false, true); this.on = true;
    for (const l of this.legs) {
      const [B0, B1, B2] = l.b; B0.matrixWorld.decompose(t.a, t.w[0], t.s); B1.matrixWorld.decompose(t.b, t.w[1], t.s); B2.matrixWorld.decompose(t.c, t.w[2], t.s);
      /* 발목이 갈 자리: 동작의 발목 높이 + 그 아래 땅의 높이 차. 기운 땅에서는 발목이 땅에서 떨어진 거리를 땅에 수직으로 잰다 */
      const lift = l.at.y - root.matrixWorld.elements[13], plant = 1 - ss(.14 * H, .34 * H, lift), l1 = t.a.distanceTo(t.b), l2 = t.b.distanceTo(t.c); t.to.set(l.at.x, l.at.y + l.d + Math.max(0, Math.min(.16 * H, lift)) * (1 / l.n.y - 1) * k, l.at.z); t.u.copy(t.to).sub(t.a); let D = t.u.length(); const max = (l1 + l2) * .9992; if (D > max) { D = max; } t.u.normalize(); t.to.copy(t.a).addScaledVector(t.u, D);
      const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); t.n.copy(t.b).sub(t.a); t.n.addScaledVector(t.u, -t.n.dot(t.u)); if (t.n.lengthSq() < 1e-7) { t.n.set(root.matrixWorld.elements[8], 0, root.matrixWorld.elements[10]); t.n.addScaledVector(t.u, -t.n.dot(t.u)); } t.n.normalize(); t.k.copy(t.a).addScaledVector(t.u, x).addScaledVector(t.n, h);
      t.q.setFromUnitVectors(t.x.copy(t.b).sub(t.a).normalize(), t.y.copy(t.k).sub(t.a).normalize()); t.w[0].premultiply(t.q); t.q.setFromUnitVectors(t.x.copy(t.c).sub(t.b).normalize(), t.y.copy(t.to).sub(t.k).normalize()); t.w[1].premultiply(t.q); t.q.setFromUnitVectors(t.up, l.n); t.r.identity().slerp(t.q, (.35 + .65 * plant) * k); t.w[2].premultiply(t.r);
      B0.parent.matrixWorld.decompose(t.x, t.p, t.s); B0.quaternion.copy(t.p.invert().multiply(t.w[0])); for (let i = 1; i < 3; i++) this.local(l.b, i, t);
    }
  }
  /* 부모와의 사이에 다른 뼈가 끼어 있어도 맞게 */
  local(b, i, t) { let o = b[i].parent; t.q.identity(); while (o && o !== b[i - 1]) { t.q.premultiply(o.quaternion); o = o.parent; } t.p.copy(t.w[i - 1]).multiply(t.q); b[i].quaternion.copy(t.p.invert().multiply(t.w[i])); }
}
