/* One Earth VR · 헤드셋 없는 화면: 끌기 · 자이로 360도, 그리고 휴대폰을 눈에 대고 보는 좌우 스테레오
   여기의 카메라(flatCam, boxCam)는 VR 전용 카메라(comfort.js 의 vrCam)와 서로 값을 주고받지 않는다 */
import * as THREE from 'three';
import { EYE } from './comfort.js';
import { clamp } from './kit.js';

const D2R = Math.PI / 180, E = new THREE.Euler(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), ZA = new THREE.Vector3(0, 0, 1), YA = new THREE.Vector3(0, 1, 0), F = new THREE.Vector3();

export class View2D {
  constructor(scene, canvas) {
    this.flatCam = new THREE.PerspectiveCamera(70, 1, .1, 5000); this.boxCam = new THREE.PerspectiveCamera(84, 1, .1, 5000); this.boxCam.focus = 1000; scene.add(this.flatCam, this.boxCam);
    this.stereo = new THREE.StereoCamera(); this.stereo.eyeSep = .064; this.stereo.aspect = .5;
    this.c = canvas; this.pos = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.vy = 0; this.vp = 0; this.zoom = 1; this.gyro = false; this.raw = null; this.turn = 0; this.onTap = this.onHover = null; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.hear = e => { if (e.alpha === null && e.beta === null && e.gamma === null) return; this.raw = [e.alpha || 0, e.beta || 0, e.gamma || 0]; };
    this.bind();
  }
  static coarse() { return matchMedia('(pointer: coarse)').matches; }
  static hasGyro() { return 'DeviceOrientationEvent' in window && View2D.coarse(); }
  /* 누른 그 순간에 불러야 한다(아이폰은 이때 허락을 묻는다). 결과: 'ok' | 'denied' | 'none' */
  async startGyro() {
    const O = window.DeviceOrientationEvent; if (!O) return 'none';
    if (typeof O.requestPermission === 'function') { let r = 'denied'; try { r = await O.requestPermission(); } catch (e) {} if (r !== 'granted') return 'denied'; }
    this.raw = null; window.addEventListener('deviceorientation', this.hear);
    for (let i = 0; i < 15 && !this.raw; i++) await new Promise(ok => setTimeout(ok, 100));
    if (!this.raw) { window.removeEventListener('deviceorientation', this.hear); return 'none'; }
    const q = this.device(new THREE.Quaternion()); this.turn = this.yaw - this.yawOf(q); this.gyro = true; return 'ok';      /* 보던 방향에서 이어진다 */
  }
  stopGyro() { if (!this.gyro) return; const q = this.pose(new THREE.Quaternion()); F.set(0, 0, -1).applyQuaternion(q); this.yaw = this.yawOf(q); this.pitch = clamp(Math.asin(clamp(F.y, -1, 1)), -1.45, 1.45); this.gyro = false; this.raw = null; window.removeEventListener('deviceorientation', this.hear); }
  yawOf(q) { F.set(0, 0, -1).applyQuaternion(q); if (Math.hypot(F.x, F.z) < .2) { const s = F.y > 0 ? -1 : 1; F.set(0, s, 0).applyQuaternion(q); } return Math.atan2(-F.x, -F.z); }
  device(q) { const [a, b, g] = this.raw, o = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * D2R; E.set(b * D2R, a * D2R, -g * D2R, 'YXZ'); return q.setFromEuler(E).multiply(Q1).multiply(Q0.setFromAxisAngle(ZA, -o)); }
  pose(q) { if (this.gyro && this.raw) { this.device(q); return q.premultiply(Q0.setFromAxisAngle(YA, this.turn)); } return q.setFromEuler(E.set(this.pitch, this.yaw, 0, 'YXZ')); }
  place(p, yaw, pitch) { this.pos.copy(p); this.vy = this.vp = 0; if (yaw !== undefined) { if (this.gyro) this.turn += yaw - this.yawOf(this.pose(new THREE.Quaternion())); else { this.yaw = yaw; this.pitch = pitch || 0; } } }
  spin(rad) { if (this.gyro) this.turn += rad; else this.yaw += rad; }
  heading() { return this.gyro ? this.yawOf(this.pose(new THREE.Quaternion())) : this.yaw; }
  update(dt, w, h, box) {
    if (!this.down && !this.gyro && (this.vy || this.vp)) { const k = this.still ? 0 : Math.exp(-dt * 7); this.yaw += this.vy * dt; this.pitch = clamp(this.pitch + this.vp * dt, -1.45, 1.45); this.vy *= k; this.vp *= k; if (Math.abs(this.vy) + Math.abs(this.vp) < .002) this.vy = this.vp = 0; }
    const cam = box ? this.boxCam : this.flatCam; cam.position.set(this.pos.x, this.pos.y + EYE, this.pos.z); this.pose(cam.quaternion);
    /* 세로 화면에서도 좌우가 답답하지 않게, 가로 화각 52도를 지키되 세로 화각은 86도를 넘지 않는다. 넓은 화면은 가로 90도까지 */
    if (!box) { cam.aspect = w / h; cam.fov = clamp(clamp(2 * Math.atan(Math.tan(26 * D2R) / cam.aspect) / D2R, Math.min(62, 2 * Math.atan(1 / cam.aspect) / D2R), 86) / this.zoom, 24, 96); } else cam.aspect = w / h;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam;
  }
  ray(x, y, out = new THREE.Ray()) { const r = this.c.getBoundingClientRect(), c = this.flatCam; out.origin.setFromMatrixPosition(c.matrixWorld); out.direction.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, .5).unproject(c).sub(out.origin).normalize(); return out; }
  bind() {
    const P = new Map(), c = this.c; let moved = 0, gap = 0, z0 = 1, last = 0;
    const per = () => this.flatCam.fov * D2R / Math.max(1, c.clientHeight), two = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { if (e.button > 0) return; try { c.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.down = true; this.vy = this.vp = 0; last = performance.now(); if (P.size === 1) moved = 0; else { moved = 99; gap = two(); z0 = this.zoom; } });
    c.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) { if (this.onHover && e.pointerType === 'mouse') this.onHover(e.clientX, e.clientY); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (P.size > 1) { if (gap > 8) this.zoom = clamp(z0 * two() / gap, .8, 2.5); return; }
      moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; const k = per(), now = performance.now(), dt = Math.max(.008, (now - last) / 1000); last = now; this.spin(dx * k); if (!this.gyro) this.pitch = clamp(this.pitch + dy * k, -1.45, 1.45); this.vy = clamp(dx * k / dt, -3, 3); this.vp = clamp(dy * k / dt, -2, 2);
    });
    const up = e => { if (!P.delete(e.pointerId)) return; this.down = P.size > 0; if (performance.now() - last > 90 || this.gyro) this.vy = this.vp = 0; if (e.type === 'pointerup' && moved < 7 && !P.size && this.onTap) this.onTap(e.clientX, e.clientY); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * .0012), .8, 2.5); }, { passive: false });
  }
}
