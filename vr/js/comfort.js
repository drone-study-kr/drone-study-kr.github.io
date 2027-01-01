/* One Earth VR · 멀미를 막는 장치를 모은 파일
   ① VR 전용 카메라   Rig 안의 vrCam 은 헤드셋만 움직인다. 이 코드와 2D 화면의 카메라는 vrCam 의 자리와 방향에 값을 쓰지 않는다
   ② 이동             걷거나 나는 이동이 없다. 짧게 어두워졌다가 옮겨 간 뒤 밝아지는 텔레포트뿐이다
   ③ 회전             기본은 30도씩 끊어 도는 Snap Turn. 부드러운 회전은 기본으로 꺼져 있고, 켜면 도는 내내 시야 가장자리를 가린다
   ④ 시야 가림         Comfort Vignette. 돌거나 옮길 때 가장자리를 어둡게 한다
   ⑤ 눈높이           1.6 m 를 기준으로 삼는다. 앉아서 쓰거나 바닥을 모르는 기기는 1.6 m 로 올려 맞춘다 */
import * as THREE from 'three';

export const EYE = 1.6, LOW_EYE = 1.25;      /* LOW_EYE 보다 낮게 재어지면 앉은 것으로 본다 */
export const COMFORT = { turn: 'snap', deg: 30, smooth: 45, vignette: 1, seated: false };      /* turn: 'snap' | 'smooth' · vignette: 0 끔, 1 보통, 2 강하게 */
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

export class Rig {
  constructor(scene) { this.g = new THREE.Group(); this.g.name = 'vr-rig'; this.vrCam = new THREE.PerspectiveCamera(70, 1, .1, 5000); this.vrCam.name = 'vr-camera'; this.g.add(this.vrCam); scene.add(this.g); this.off = 0; this.floor = 0; }
  head(out = new THREE.Vector3()) { this.g.updateMatrixWorld(); return this.vrCam.getWorldPosition(out); }
  headYaw() { this.vrCam.getWorldQuaternion(Q); V.set(0, 0, -1).applyQuaternion(Q); if (Math.hypot(V.x, V.z) < .25) { W.set(0, V.y > 0 ? -1 : 1, 0).applyQuaternion(Q); V.copy(W); } return Math.atan2(-V.x, -V.z); }
  /* 머리가 p 의 바로 위에 오도록 발판(rig)만 옮긴다. yaw 를 주면 그쪽을 보게 돌린다 */
  place(p, yaw) { if (yaw !== undefined) this.g.rotation.y += yaw - this.headYaw(); this.floor = p.y; this.g.position.y = p.y + this.off; this.head(V); this.g.position.x += p.x - V.x; this.g.position.z += p.z - V.z; this.g.updateMatrixWorld(true); }
  /* 머리를 축으로 돈다. 눈의 자리는 그대로다 */
  turn(rad) { this.head(V); const p = this.g.position, c = Math.cos(rad), s = Math.sin(rad), x = p.x - V.x, z = p.z - V.z; p.x = V.x + x * c + z * s; p.z = V.z - x * s + z * c; this.g.rotation.y += rad; this.g.updateMatrixWorld(true); }
  /* 눈높이 맞추기. measured = 바닥(또는 시작점)에서 잰 머리 높이, known = 기기가 실제 바닥을 아는지 */
  calibrate(measured, known, force) { const low = !known || measured < LOW_EYE || COMFORT.seated || !!force; this.off = low ? EYE - measured : 0; this.g.position.y = this.floor + this.off; this.g.updateMatrixWorld(true); return { eye: measured + this.off, lifted: low }; }
}

/* 시야 가림과 암전을 함께 맡는 껍질. 지금 쓰는 카메라에 붙인다 */
export class Veil {
  constructor() {
    this.u = { vig: { value: 0 }, fade: { value: 1 } }; this.pulse = 0; this.hold = 0; this.v = 0; this.goal = 0; this.rate = 1; this.wait = [];
    this.m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); d = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float vig, fade; varying vec3 d; void main(){ float a = degrees(acos(clamp(-normalize(d).z, -1., 1.))), r = mix(64., 22., vig), k = smoothstep(r, r + 14., a) * smoothstep(0., .12, vig); gl_FragColor = vec4(0., 0., 0., max(k, fade)); }' }));
    this.m.renderOrder = 9000; this.m.frustumCulled = false;
  }
  attach(cam) { if (this.m.parent !== cam) cam.add(this.m); }
  kick(k = 1) { this.pulse = Math.max(this.pulse, k); }
  /* 어둡기를 to 까지 sec 초 동안 바꾼다 */
  to(v, sec = .14) { this.goal = v; this.rate = Math.abs(v - this.u.fade.value) / Math.max(sec, .001) || 1; return new Promise(ok => this.wait.push(ok)); }
  update(dt) {
    const f = this.u.fade, d = this.goal - f.value, st = this.rate * dt; f.value = Math.abs(d) <= st ? this.goal : f.value + Math.sign(d) * st; if (f.value === this.goal && this.wait.length) this.wait.splice(0).forEach(ok => ok());
    this.pulse = Math.max(0, this.pulse - dt / .38); const k = [0, .55, 1][COMFORT.vignette], want = k * Math.max(this.hold, Math.min(1, this.pulse * 1.8)); this.v += (want - this.v) * Math.min(1, dt * (want > this.v ? 40 : 9)); this.u.vig.value = this.v < .004 ? 0 : this.v; this.m.visible = this.u.vig.value > 0 || f.value > 0;
  }
}

/* 설 수 있는 바닥: { x, z, r, y } 원 · { x, z, a, b, in:[a, b], y } 타원(고리) · { h(x, z) → 높이 | null } 땅 */
export function floorAt(areas, x, z, y) {
  let best = null;
  for (const a of areas) { let h = null; if (a.h) h = a.h(x, z); else if (a.r) h = Math.hypot(x - a.x, z - a.z) <= a.r ? a.y : null; else { const u = x - a.x, v = z - a.z; h = Math.hypot(u / a.a, v / a.b) <= 1 && (!a.in || Math.hypot(u / a.in[0], v / a.in[1]) >= 1) ? a.y : null; } if (h !== null && h <= y + .02 && (best === null || h > best)) best = h; }
  return best;
}
/* 포물선(speed>0) 또는 곧은 선(speed=0)을 따라가며 처음 닿는 바닥을 찾는다 */
export function trace(areas, o, d, { speed = 9, max = 60, path } = {}) {
  let x = o.x, y = o.y, z = o.z, vx = d.x * (speed || 1), vy = d.y * (speed || 1), vz = d.z * (speed || 1); const dt = speed ? .035 : .25; if (path) path.length = 0;
  for (let i = 0; i < (speed ? 110 : max / dt); i++) {
    const px = x, py = y, pz = z; x += vx * dt; y += vy * dt; z += vz * dt; if (speed) vy -= 9.8 * dt; if (path) path.push(px, py, pz);
    const h = floorAt(areas, x, z, py); if (h !== null && y <= h) { const k = py - y > 1e-6 ? Math.min(1, Math.max(0, (py - h) / (py - y))) : 1; const p = new THREE.Vector3(px + (x - px) * k, h, pz + (z - pz) * k); if (path) path.push(p.x, p.y, p.z); return p; }
  }
  return null;
}

/* 텔레포트 표시: 포물선의 점, 도착 고리, 그리고 도착했을 때의 눈높이(1.6 m)를 알려 주는 가는 기둥 */
export class Aim {
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.path = [];
    this.ok = new THREE.Color(1, .80, .44); this.no = new THREE.Color(.42, .46, .52); const mat = this.mat = new THREE.MeshBasicMaterial({ color: this.ok, transparent: true, opacity: .95, toneMapped: false, fog: false, side: THREE.DoubleSide });
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 8, 6), mat, 40); this.dots.frustumCulled = false; this.g.add(this.dots);
    this.mark = new THREE.Group(); const flat = o => { o.rotation.x = -Math.PI / 2; o.position.y = .03; return o; };
    this.mark.add(flat(new THREE.Mesh(new THREE.RingGeometry(.34, .40, 48), mat)), flat(new THREE.Mesh(new THREE.CircleGeometry(.07, 24), mat)));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, EYE, 6), mat); pole.position.y = EYE / 2; const tick = new THREE.Mesh(new THREE.TorusGeometry(.09, .007, 6, 32), mat); tick.rotation.x = Math.PI / 2; tick.position.y = EYE; this.mark.add(pole, tick); this.g.add(this.mark);
  }
  show(p, arc) { const m = new THREE.Matrix4(), L = this.path, n = L.length / 3; this.g.visible = true; this.mat.color.copy(p ? this.ok : this.no); this.mark.visible = !!p; if (p) this.mark.position.copy(p); this.dots.visible = arc && n > 1; if (this.dots.visible) { for (let i = 0; i < 40; i++) { const t = (i + 1) / 41 * (n - 1), k = Math.floor(t), f = t - k, q = k * 3, e = Math.min(n - 1, k + 1) * 3; const z = Math.min(1, .3 + i * .045); m.makeTranslation(L[q] + (L[e] - L[q]) * f, L[q + 1] + (L[e + 1] - L[q + 1]) * f, L[q + 2] + (L[e + 2] - L[q + 2]) * f).scale(new THREE.Vector3(z, z, z)); this.dots.setMatrixAt(i, m); } this.dots.instanceMatrix.needsUpdate = true; } }
  hide() { this.g.visible = false; }
}
export { UP };
