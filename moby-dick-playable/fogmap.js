/* 안개 지도: 연 구간만 보이고 그 앞은 안개로 덮인다. 이름표와 길은 연 것만 그린다(안개 뒤에도 남기지 않는다)
   해안선은 coast.js(Natural Earth, 공유 저작물), 구간과 길은 words.js 의 LEGS */
import COAST from './coast.js';
import { LEGS } from './words.js';

const raw = atob(COAST), by = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) by[i] = raw.charCodeAt(i);
const I = new Int16Array(by.buffer); export const rings = [];
for (let q = 0; q < I.length;) { const n = I[q++], r = []; let off = 0, last = null; for (let e = 0; e < n; e++) { const lo = I[q++] / 100, la = I[q++] / 100; if (last !== null) { if (lo + off - last > 180) off -= 360; else if (lo + off - last < -180) off += 360; } last = lo + off; r.push([last, la]); } rings.push(r); }
const box = r => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [999, 999, -999, -999]), BOX = rings.map(box);

/* 길: 구간마다 부드러운 곡선으로 잇고, 길이로 고르게 잰다 */
function smooth(P) { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 12; j++) { const t = j / 12, t2 = t * t, t3 = t2 * t, k = .35; o.push([0, 1].map(q => { const m1 = (c[q] - a[q]) * k, m2 = (d[q] - b[q]) * k; return (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m2; })); } } o.push(P[P.length - 1]); return o; }
export const PATHS = LEGS.slice(1).map((L, i) => { const p = smooth([LEGS[i].at, ...L.way, L.at]), s = [0]; for (let j = 1; j < p.length; j++) s.push(s[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1])); return { p, s, n: s[s.length - 1] }; });
/* 진행 0~7 → [경도, 위도] */
export function along(v) { const N = PATHS.length; v = Math.max(0, Math.min(N, v)); const i = Math.min(N - 1, Math.floor(v)), A = PATHS[i], d = (v - i) * A.n; let j = 1; while (j < A.s.length - 1 && A.s[j] < d) j++; const k = (d - A.s[j - 1]) / (A.s[j] - A.s[j - 1] || 1), a = A.p[j - 1], b = A.p[j]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0], b[1] - a[1]]; }

export const COL = { real: '#8ed3c0', est: '#f0cb72', imag: '#d7b3ee' };

export class FogMap {
  constructor(cv, calm) { this.c = cv; this.g = cv.getContext('2d'); this.calm = calm; this.f = document.createElement('canvas'); this.fg = this.f.getContext('2d'); this.v = 0; this.max = 0; this.cx = -58; this.cy = 30; this.label = () => ''; this.font = 'sans-serif'; this.make(); }
  /* 안개 결: 이음매 없는 잡음 한 장 */
  make() { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const lat = [4, 8, 16, 32].map(n => ({ n, a: Array.from({ length: n * n }, r) })), f = t => t * t * (3 - 2 * t); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, w = .5; for (const { n, a } of lat) { const u = x / S * n, q = y / S * n, i = Math.floor(u), j = Math.floor(q), p = f(u - i), z = f(q - j), A = (k, l) => a[(l % n) * n + k % n]; v += w * ((A(i, j) * (1 - p) + A(i + 1, j) * p) * (1 - z) + (A(i, j + 1) * (1 - p) + A(i + 1, j + 1) * p) * z); w /= 2; } const k = (y * S + x) * 4; d.data[k] = 196; d.data[k + 1] = 208; d.data[k + 2] = 214; d.data[k + 3] = Math.max(0, Math.min(1, (v - .32) * 2.6)) * 150; } g.putImageData(d, 0, 0); this.tile = c; }
  size() { const r = this.c.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); if (!r.width) return false; this.W = r.width; this.H = r.height; const w = Math.round(r.width * k), h = Math.round(r.height * k); if (this.c.width !== w || this.c.height !== h) { this.c.width = this.f.width = w; this.c.height = this.f.height = h; } this.k = k; return true; }
  X(lo) { return this.W / 2 + (lo - this.cx) * this.z; }
  Y(la) { return this.H / 2 - (la - this.cy) * this.z * 1.12; }
  /* v 배의 자리, max 안개가 걷힌 데까지 */
  draw(t, v, max, cur, snap) {
    if (!this.size()) return; const g = this.g, W = this.W, H = this.H, s = along(v); this.z = W / Math.max(74, Math.min(112, W / 3.6));
    const tx = s[0] + (this.z ? Math.min(9, 24 / this.z) : 0), hy = H / 2 / this.z / 1.12, ty = Math.max(-58 + hy, Math.min(58 - hy, s[1])), e = snap || this.calm ? 1 : .09; this.cx += (tx - this.cx) * e; this.cy += (ty - this.cy) * e;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); const sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#123443'); sea.addColorStop(1, '#0b2431'); g.fillStyle = sea; g.fillRect(0, 0, W, H);
    /* 위선과 경선 */
    g.strokeStyle = 'rgba(210,228,228,.10)'; g.lineWidth = 1; g.beginPath(); for (let lo = -180; lo <= 240; lo += 15) { const x = Math.round(this.X(lo)) + .5; if (x > 0 && x < W) { g.moveTo(x, 0); g.lineTo(x, H); } } for (let la = -60; la <= 60; la += 15) { const y = Math.round(this.Y(la)) + .5; if (y > 0 && y < H) { g.moveTo(0, y); g.lineTo(W, y); } } g.stroke();
    g.strokeStyle = 'rgba(210,228,228,.26)'; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(0, this.Y(0)); g.lineTo(W, this.Y(0)); g.stroke(); g.setLineDash([]);
    /* 육지 */
    const l = this.cx - W / 2 / this.z, r = this.cx + W / 2 / this.z; g.beginPath(); rings.forEach((R, i) => { const b = BOX[i]; for (const o of [-360, 0, 360]) { if (b[2] + o < l || b[0] + o > r) continue; R.forEach((p, j) => { const x = this.X(p[0] + o), y = this.Y(p[1]); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); } }); g.fillStyle = '#b9a888'; g.fill('evenodd'); g.strokeStyle = 'rgba(38,30,20,.55)'; g.lineWidth = .8; g.lineJoin = 'round'; g.stroke();
    /* 지나온 길: 점선 = 추정 항로 */
    g.lineCap = 'round'; g.strokeStyle = '#fff3d4'; g.lineWidth = 2; g.setLineDash([.1, 5]); g.beginPath(); const N = Math.ceil(v * 46); for (let i = 0; i <= N; i++) { const q = along(v * i / Math.max(1, N)); i ? g.lineTo(this.X(q[0]), this.Y(q[1])) : g.moveTo(this.X(q[0]), this.Y(q[1])); } g.stroke(); g.setLineDash([]);
    this.fog(t, max); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.f, 0, 0); g.setTransform(this.k, 0, 0, this.k, 0, 0);
    /* 이름표: 연 구간만 */
    const top = Math.floor(max + .02), bx = []; this.shown = []; const sx = this.X(s[0]); let sy = this.Y(s[1]); if (Math.hypot(this.X(LEGS[cur].pin[0]) - sx, this.Y(LEGS[cur].pin[1]) - sy) < 15) sy = this.Y(LEGS[cur].pin[1]) - 19; bx.push([sx - 13, sy - 13, sx + 13, sy + 13]);
    const ord = LEGS.map((_, i) => i).filter(i => i <= top).sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
    for (const i of ord) { const L = LEGS[i], x = this.X(L.pin[0]), y = this.Y(L.pin[1]); if (x < -8 || x > W + 8 || y < -8 || y > H + 8) continue; this.pin(x, y, L.badge, i === cur); const txt = this.label(i), fs = i === cur ? 13 : 12; g.font = `600 ${fs}px ${this.font}`; const w = g.measureText(txt).width; let done = false;
      for (const [ax, ay] of [[x + 11, y - 2], [x - 11 - w, y - 2], [x - w / 2, y - 16], [x - w / 2, y + 17], [x + 11, y + 14], [x - 11 - w, y + 14], [x + 9, y - 18], [x - 9 - w, y - 18]]) { const b = [ax - 3, ay - 8, ax + w + 3, ay + 8]; if (b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4 || bx.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue; bx.push(b); g.textBaseline = 'middle'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,20,28,.9)'; g.strokeText(txt, ax, ay); g.fillStyle = i === cur ? '#fff8e6' : '#dfe6e2'; g.fillText(txt, ax, ay); done = true; break; }
      if (done) this.shown.push(i); }
    this.ship(sx, sy, s[2] < 0);
  }
  fog(t, max) { const g = this.fg, W = this.W, H = this.H, m = this.calm ? 0 : t; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = '#56707b'; g.fillRect(0, 0, W, H);
    const ox = -this.cx * this.z, oy = this.cy * this.z * 1.12, pt = this.pt || (this.pt = g.createPattern(this.tile, 'repeat')); for (const [sc, vx, vy, al] of [[1.9, 5, 1.2, .95], [1.1, -3.2, 2, .7]]) { pt.setTransform(new DOMMatrix([sc, 0, 0, sc, ox + m * vx, oy + m * vy])); g.globalAlpha = al; g.fillStyle = pt; g.fillRect(0, 0, W, H); } g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-out'; const R = Math.max(30, 12.5 * this.z), n = Math.max(1, Math.ceil(max * 15)); for (let i = 0; i <= n; i++) { const p = along(max * i / n), x = this.X(p[0]), y = this.Y(p[1]); if (x < -R || x > W + R || y < -R || y > H + R) continue; const q = R * (1 + .07 * Math.sin(i * 2.4 + m * .5)), d = g.createRadialGradient(x, y, q * .32, x, y, q); d.addColorStop(0, 'rgba(0,0,0,.72)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  /* 배지 모양: 실제 = 꽉 찬 원, 추정 = 점선 원, 상상 = 네 갈래 별 */
  pin(x, y, b, on) { const g = this.g, r = on ? 6 : 4.5; g.save(); g.translate(x, y); g.lineWidth = 2; g.strokeStyle = 'rgba(6,20,28,.9)'; if (b === 'imag') { const q = r * 1.5; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? q * .38 : q; g.lineTo(Math.sin(a) * k, -Math.cos(a) * k); } g.closePath(); g.stroke(); g.fillStyle = COL.imag; g.fill(); } else if (b === 'est') { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = 'rgba(6,20,28,.75)'; g.fill(); g.strokeStyle = COL.est; g.setLineDash([2.6, 2.2]); g.stroke(); } else { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.fillStyle = COL.real; g.fill(); } g.restore(); }
  ship(x, y, flip) { const g = this.g; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.lineJoin = 'round'; const P = new Path2D('M-10 3.5H10L7.2 8H-7.400ZM-6.500 1.500V-7Q-1.500-3.500-1.800 1.500ZM0 1.500V-10.500Q6-5.500 5.300 1.500ZM6.600 1.500V-6Q10-2.500 9.600 1.500Z'); g.lineWidth = 3; g.strokeStyle = 'rgba(6,20,28,.9)'; g.stroke(P); g.fillStyle = '#fffaf0'; g.fill(P); g.restore(); }
}
