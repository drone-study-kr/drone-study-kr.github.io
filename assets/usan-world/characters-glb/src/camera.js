/* characters-glb · 중·원거리 카메라와 역광. 얼굴과 관절이 아니라 윤곽과 무리를 보여 준다
   사람 키가 화면 높이의 TALL 을 넘게 다가가지 못한다. 끌기 · 확대 · 자동 회전 모두 같은 한도를 지킨다 */
export const LIMIT = { min: 6.5, max: 140, tall: .36, low: 3, high: 48, fov: 30 };
const RAD = Math.PI / 180, cl = (v, a, b) => v < a ? a : v > b ? b : v;
export class SilhouetteCamera {
  constructor(T, camera, o) { this.T = T; this.cam = camera; this.lim = Object.assign({}, LIMIT, o); camera.fov = this.lim.fov; camera.updateProjectionMatrix(); this.at = new T.Vector3(0, 1, 0); this.to = this.at.clone(); this.yaw = this.yaw1 = -.55; this.pitch = this.pitch1 = 9 * RAD; this.D = this.D1 = 16; }
  /* 사람 키가 화면에서 한도를 넘지 않는 가장 가까운 거리 */
  nearest(tall) { return Math.max(this.lim.min, (tall || 1.75) / (2 * Math.tan(this.cam.fov * RAD / 2) * this.lim.tall)); }
  /* 가로 w, 세로 h(m) 를 다 담는 거리 */
  frame(center, w, h, o) { o = o || {}; const t = Math.tan(this.cam.fov * RAD / 2); this.to.set(center[0], center[1], center[2]); this.D1 = Math.max(h / 2 / t, w / 2 / t / this.cam.aspect) * (o.pad || 1.12); if (o.yaw !== undefined) this.yaw1 = o.yaw * RAD; if (o.pitch !== undefined) this.pitch1 = o.pitch * RAD; this.tall = o.tall || this.tall; this.fix(); if (o.now) this.step(9); return this; }
  drag(dx, dy) { this.yaw1 -= dx * .006; this.pitch1 += dy * .004; this.fix(); }
  zoom(k) { this.D1 *= k; this.fix(); }
  fix() { const L = this.lim; this.D1 = cl(this.D1, this.nearest(this.tall), L.max); this.pitch1 = cl(this.pitch1, L.low * RAD, L.high * RAD); }
  /* units: 가까이 온 사람이 있으면 카메라가 물러난다 */
  step(dt, units) { const k = 1 - Math.exp(-dt * 5); this.at.lerp(this.to, k); this.yaw += (this.yaw1 - this.yaw) * k; this.pitch += (this.pitch1 - this.pitch) * k; this.D += (this.D1 - this.D) * k; const place = () => this.cam.position.set(this.at.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.D, this.at.y + Math.sin(this.pitch) * this.D, this.at.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.D); place(); if (units) { const min = this.lim.min, p = this.cam.position; let push = 0; for (const u of units) { const d = Math.hypot(u.x - p.x, (u.y || 0) + 1 - p.y, u.z - p.z); if (d < min) push = Math.max(push, min - d); } if (push) { this.D += push; place(); } } this.cam.lookAt(this.at); this.cam.updateMatrixWorld(); }
}
/* 역광: 해가 무리 뒤쪽 위에서 비춰 윤곽에 테가 생기고, 하늘빛이 앞쪽 그늘을 채운다 */
export function silhouetteLight(T, scene, o) { o = Object.assign({ sun: '#ffd9a6', sunPower: 3.6, sky: '#a9bdd4', ground: '#6b5a48', skyPower: 1.25, dir: [.45, .52, -.72], shadow: 0, size: 18 }, o); const sun = new T.DirectionalLight(o.sun, o.sunPower), sky = new T.HemisphereLight(o.sky, o.ground, o.skyPower), fill = new T.DirectionalLight(o.sky, .55), d = new T.Vector3(...o.dir).normalize(); scene.add(sun, sun.target, sky, fill); fill.position.set(-d.x * 30, 14, -d.z * 30); if (o.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(o.shadow, o.shadow); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; } const fit = (x, z, r) => { sun.position.set(x + d.x * r * 2, d.y * r * 2, z + d.z * r * 2); sun.target.position.set(x, 0, z); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = .1; c.far = r * 4.5; c.updateProjectionMatrix(); }; fit(0, 0, o.size); return { sun, sky, fill, fit }; }
