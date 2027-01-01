/* One Earth VR · 헤드셋 안에서 보이는 판(장면 단추 · 안전 안내 · 자막 · 지점 이름). 캔버스에 그려 평면에 붙인다
   머리에 붙이지 않고 공간에 세워 둔다. 머리를 따라다니는 판은 어지러움을 부른다 */
import * as THREE from 'three';

const FONT = '"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans JP","Noto Sans TC","Noto Sans SC","Noto Sans CJK KR",system-ui,sans-serif';
export const INK = { bg: 'rgba(12,22,36,.93)', edge: '#56779B', text: '#EEF1F5', dim: '#AEBBCB', cell: '#1C3049', hover: '#2C4869', on: '#56779B' };
function box(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
export function wrap(x, s, w) {      /* 띄어쓰기가 있으면 낱말로, 없으면 글자로 나눈다 */
  const out = []; for (const para of String(s).split('\n')) { const sp = / /.test(para) && !/[\u3040-\u30ff\u4e00-\u9fff]{6}/.test(para), T = sp ? para.split(' ') : [...para]; let l = ''; for (const t of T) { const n = l ? l + (sp ? ' ' : '') + t : t; if (x.measureText(n).width > w && l) { out.push(l); l = t; } else l = n; } out.push(l); } return out;
}

export class Panel {
  constructor(w, h, metres, order = 9500) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.btn = []; this.hot = null; this.draw = null; this.key = '';
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(metres, metres * h / w), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })); this.m.renderOrder = order; this.m.visible = false; this.mm = metres; }
  get on() { return this.m.visible; }
  render(key) { const k = key + '|' + this.hot; if (k === this.key) return; this.key = k; const { x, c } = this; x.clearRect(0, 0, c.width, c.height); this.btn = []; x.textBaseline = 'middle'; this.draw(x, c.width, c.height); this.t.needsUpdate = true; }
  card(w, h) { const x = this.x; box(x, 3, 3, w - 6, h - 6, 36); x.fillStyle = INK.bg; x.fill(); x.lineWidth = 3; x.strokeStyle = INK.edge; x.stroke(); }
  font(px, wt = 500) { this.x.font = wt + ' ' + px + 'px ' + FONT; }
  button(id, s, a, b, w, h, { on = false, px = 32, sub } = {}) {
    const x = this.x, hot = this.hot === id; this.btn.push({ id, a, b, w, h }); box(x, a, b, w, h, 20); x.fillStyle = on ? INK.on : hot ? INK.hover : INK.cell; x.fill(); if (hot) { x.lineWidth = 5; x.strokeStyle = '#E9EEF5'; x.stroke(); }
    x.textAlign = 'center'; x.fillStyle = INK.text; let f = px; do this.font(f, 650); while (x.measureText(s).width > w - 24 && --f > 18); x.fillText(s, a + w / 2, b + h / 2 - (sub ? 17 : 0)); if (sub) { x.fillStyle = on ? '#DCE6F2' : INK.dim; let q = 23; do this.font(q, 500); while (x.measureText(sub).width > w - 20 && --q > 14); x.fillText(sub, a + w / 2, b + h / 2 + 25); } }
  /* 광선이 판에 닿는 자리 → { id, d } */
  hit(ray) { if (!this.on) return null; const m = this.m; m.updateMatrixWorld(); const inv = m.matrixWorld.clone().invert(), o = ray.origin.clone().applyMatrix4(inv), d = ray.direction.clone().transformDirection(inv), hh = this.mm * this.c.height / this.c.width; if (Math.abs(d.z) < 1e-5) return null; const t = -o.z / d.z; if (t <= 0) return null; const x = o.x + d.x * t, y = o.y + d.y * t; if (Math.abs(x) > this.mm / 2 || Math.abs(y) > hh / 2) return null;
    const px = (x / this.mm + .5) * this.c.width, py = (.5 - y / hh) * this.c.height, b = this.btn.find(q => px >= q.a && px <= q.a + q.w && py >= q.b && py <= q.b + q.h); return { id: b ? b.id : null, d: t, panel: this }; }
}

/* 지점 표시: 바닥의 고리와 이름. 이름은 멀어도 같은 크기로 읽히고, 가까이 가면 사라진다 */
export class Pad {
  constructor(scene, pad) {
    this.pad = pad; this.g = new THREE.Group(); this.g.position.fromArray(pad.p); scene.add(this.g); const mat = this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .84, .55), transparent: true, opacity: .9, toneMapped: false, fog: false, side: THREE.DoubleSide, depthWrite: false });
    const r = new THREE.Mesh(new THREE.RingGeometry(.52, .6, 56), mat); r.rotation.x = -Math.PI / 2; r.position.y = .04; r.renderOrder = 5; this.g.add(r);
    this.c = document.createElement('canvas'); this.c.width = 512; this.c.height = 128; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); this.s.position.y = 2.1; this.s.renderOrder = 20; this.s.center.set(.5, 0); this.g.add(this.s);
  }
  name(s) { const x = this.c.getContext('2d'); x.clearRect(0, 0, 512, 128); let f = 46; do x.font = '650 ' + f + 'px ' + FONT; while (x.measureText(s).width > 420 && --f > 20); const w = this.w = x.measureText(s).width + 92; box(x, 256 - w / 2, 14, w, 78, 39); x.fillStyle = 'rgba(12,22,36,.84)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(174,187,203,.7)'; x.stroke(); x.fillStyle = INK.text; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(s, 256 - w / 2 + 62, 54); x.beginPath(); x.arc(256 - w / 2 + 38, 53, 9, 0, 7); x.lineWidth = 5; x.strokeStyle = '#FFD68C'; x.stroke(); x.fillStyle = 'rgba(12,22,36,.84)'; x.beginPath(); x.moveTo(246, 91); x.lineTo(266, 91); x.lineTo(256, 106); x.fill(); this.t.needsUpdate = true; }
  update(eye, k, hot, fw) { const d = this.g.position.distanceTo(eye), near = d < 3.2; this.g.visible = !near; if (near) return; /* 2D 화면에서는 깊이로 재어 가장자리에서도 이름표가 커지지 않는다 */ const q = (fw ? Math.max(d * .2, this.g.position.clone().sub(eye).dot(fw)) : d) * k; this.s.scale.set(q * 4, q, 1); this.s.material.opacity = hot ? 1 : .88; this.mat.opacity = hot ? 1 : .8; }
  /* 2D 화면: 왼쪽 위의 제목(head)과 겹치면 아래로, 먼저 놓인 이름표(done)와 겹치면 위로 비킨다. 단위는 px, 이름표 상자는 52px 가운데 위쪽 32px */
  clear(cam, w, h, head, done) { let c = 0; if (head && this.g.visible) { const p = this.s.getWorldPosition(new THREE.Vector3()).project(cam); if (p.z < 1) { const x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h, hw = this.w * 52 / 256, hit = (q, t) => x - hw < q.r && x + hw > q.l && t < q.b && t + 38 > q.t; let t = y - 46; if (hit(head, t)) t = head.b; else for (let i = 0; i < 4; i++) { const q = done.find(v => hit(v, t)); if (!q) break; t = q.t - 39; } c = (t + 46 - y) / 52; done.push({ l: x - hw, r: x + hw, t, b: t + 38 }); } } this.s.center.y = c; }
  /* 이름표까지의 각도(라디안). 멀리 있는 지점은 이름표를 겨누면 고를 수 있다 */
  angle(ray) { if (!this.g.visible) return 9; const p = this.s.getWorldPosition(new THREE.Vector3()), q = this.s.scale.y; p.y += q * (.5 - this.s.center.y); const v = p.sub(ray.origin), a = v.clone().normalize().angleTo(ray.direction), l = v.length(), b = ray.direction.clone(), t = v.dot(b), dx = v.clone().sub(b.multiplyScalar(t)); return Math.abs(dx.y) < q * .42 && Math.hypot(dx.x, dx.z) < q * 1.5 && t > 0 ? a : l < 40 && this.ground(ray) ? .001 : 9; }
  ground(ray) { const y = this.g.position.y; if (ray.direction.y >= -.01) return false; const t = (y - ray.origin.y) / ray.direction.y; return Math.hypot(ray.origin.x + ray.direction.x * t - this.g.position.x, ray.origin.z + ray.direction.z * t - this.g.position.z) < .75; }
  dispose() { this.g.removeFromParent(); this.t.dispose(); this.s.material.dispose(); this.mat.dispose(); }
}

/* 시선 점: 조종기가 없을 때 바라보고 있으면 고리가 차오르며 눌린다 */
export class Gaze {
  constructor() { this.g = new THREE.Group(); const m = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false, fog: false }); this.a = new THREE.Mesh(new THREE.RingGeometry(.012, .017, 40), m(0xffffff, .75)); this.b = new THREE.Mesh(new THREE.RingGeometry(.020, .028, 48, 1, Math.PI / 2, -Math.PI * 2), m(0xffd68c, 1)); this.b.material.side = THREE.DoubleSide; this.a.renderOrder = this.b.renderOrder = 9900; this.a.frustumCulled = this.b.frustumCulled = false; this.g.add(this.a, this.b); this.g.position.z = -2; this.g.scale.setScalar(1.5); this.k = 0; this.id = null; this.done = null; }
  attach(c) { if (this.g.parent !== c) c.add(this.g); }
  /* 같은 것을 1.5초 바라보면 true 를 한 번 돌려준다 */
  feed(id, dt) { if (id !== this.id) { this.id = id; this.k = 0; if (id !== this.done) this.done = null; } if (!id || this.done === id) { this.k = 0; this.b.visible = false; return false; } this.k += dt / 1.5; this.b.visible = true; this.b.geometry.setDrawRange(0, Math.floor(Math.min(1, this.k) * 48) * 6); if (this.k >= 1) { this.done = id; this.k = 0; return true; } return false; }
}
