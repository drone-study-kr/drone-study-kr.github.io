// 화질 단계. 기기를 보고 처음 단계를 고르고, 달리는 동안 느리면 스스로 낮춘다.
//   ultra   WebGPU 를 쓸 수 있는 컴퓨터        high   WebGL2 컴퓨터        mobile   휴대폰과 태블릿(WebGL2)
import * as T from 'three';
export const isMobile = () => Math.min(screen.width, screen.height) < 620 || /Android|iPhone|iPad/i.test(navigator.userAgent);
// lodRider·lodHorse: 모형을 한 단계 낮추는 거리(m, 47mm 렌즈로 환산)
export const BUDGET = {
  ultra: { gpu: true, shadow: 4096, normalBias: .010, detail: 512, dust: { cap: 1100, burst: 24 }, printEvery: 1, terrain: 210, tufts: 3000, crowd: 1, lodRider: [7, 32], lodHorse: [8, 34] },
  high: { gpu: false, shadow: 2048, normalBias: .012, detail: 512, dust: { cap: 760, burst: 18 }, printEvery: 1, terrain: 170, tufts: 2000, crowd: 1, lodRider: [5.2, 24], lodHorse: [6, 26] },
  mobile: { gpu: false, shadow: 1024, normalBias: .019, detail: 256, dust: { cap: 260, burst: 7 }, printEvery: 2, terrain: 110, tufts: 700, crowd: 1.5, lodRider: [2.6, 11], lodHorse: [3, 13] },
};
const late = (p, ms) => { let h; return Promise.race([p, new Promise((_, no) => { h = setTimeout(() => no(new Error('late')), ms); })]).finally(() => clearTimeout(h)); };
// 쓸 만한 WebGPU 인지 본다. 기준은 usan-world/core.js 의 gpu() 와 같다(소프트웨어 어댑터, 한도가 작은 칩, 코어 4개 미만은 쓰지 않는다)
async function gpuReady(force) {
  if (!navigator.gpu) return false;
  try { const a = await late(navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), 4000); if (!a) return false; if (force) return true; const i = a.info || {}; return !(a.isFallbackAdapter || i.isFallbackAdapter || /swiftshader|llvmpipe|warp|basic render/i.test(i.architecture + ' ' + i.description) || a.limits.maxTextureDimension2D < 8192 || (navigator.hardwareConcurrency || 8) < 4); } catch (e) { return false; }
}
// force: 'webgpu' | 'webgl' | 'mobile' | 'ultra' | 'high' (시험용). 없으면 기기를 보고 고른다
export async function chooseTier({ force = '', mobile = isMobile() } = {}) {
  const want = force === 'webgpu' || force === 'ultra'; let name = mobile ? 'mobile' : 'high';
  if (force === 'mobile') name = 'mobile'; else if (force === 'webgl' || force === 'high') name = force === 'high' ? 'high' : name; else if ((want || !mobile) && await gpuReady(want)) name = 'ultra';
  return { name, ...BUDGET[name] };
}
export function glRenderer(canvas, { shadow = true, keep = false } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: keep }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = shadow; r.shadowMap.type = T.PCFShadowMap; return r;
}
// 그린 것이 화면 캔버스까지 오는지 한 번 본다. 주황으로 칠하고 되읽는다
function shows(r, canvas) {
  const s = new T.Scene(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); s.background = new T.Color(1, .4, .05); c.width = c.height = 4; r.setSize(8, 8, false); r.render(s, new T.PerspectiveCamera()); x.drawImage(canvas, 0, 0, 4, 4); const d = x.getImageData(1, 1, 1, 1).data; return d[0] > 90 && d[0] > d[2] + 30;
}
/* 단계에 맞는 렌더러와 셰이딩을 연다. WebGPU 가 열리지 않거나 화면에 나오지 않으면 새 캔버스에 WebGL2 로 다시 연다(한 캔버스는 한 방식만 받는다).
   onBroken: 달리는 도중 장치를 잃거나 셰이더가 깨졌을 때 한 번 부른다. 부른 쪽이 WebGL2 로 다시 연다 */
export async function openStage(canvas, tier, { keep = false, trust = false, onBroken = null } = {}) {
  if (tier.gpu) {
    let r = null;
    try {
      const shade = await import('./shade-gpu.js'); r = shade.makeRenderer(canvas); await late(r.init(), 15000); if (!r.backend.isWebGPUBackend) throw new Error('backend'); if (!trust && !shows(r, canvas)) throw new Error('blank');
      let told = false; const broken = why => { if (told || !onBroken) return; told = true; onBroken(why); }; r.onDeviceLost = i => broken('lost ' + (i.message || '')); r.backend.device.addEventListener('uncapturederror', e => broken(e.error.message));
      return { renderer: r, shade, tier, canvas };
    } catch (e) { console.info('[cavalry] WebGPU → WebGL2: ' + e.message); try { r && r.dispose(); } catch (_) { } canvas = freshCanvas(canvas); tier = { name: 'high', ...BUDGET.high }; }
  }
  return { renderer: glRenderer(canvas, { keep }), shade: await import('./shade-gl.js'), tier, canvas };
}
export function freshCanvas(old) { const c = old.cloneNode(false); old.replaceWith(c); return c; }
/* 프레임 시간의 중앙값이 21ms 를 넘으면 화면 배율(1.5 → 1.0), 모형 단계, 그림자 지도 차례로 낮춘다.
   fixed: 시험용 고정. onShadow: 그림자 지도를 줄일 때 부른다 */
export class Pace {
  constructor(r, { fixed = '', onShadow = null } = {}) { this.r = r; this.max = Math.min(devicePixelRatio || 1, 1.5); this.dpr = this.max; this.bias = 0; this.ft = []; this.hold = 0; this.all = []; this.onShadow = onShadow; if (fixed) { this.fixed = true; this.bias = fixed === 'low' ? 1 : 0; this.dpr = fixed === 'low' ? 1 : this.max; } r.setPixelRatio(this.dpr); }
  tick(ms) { this.all.push(ms); if (this.all.length > 3600) this.all.shift(); if (this.fixed) return false; this.ft.push(ms); if (this.ft.length < 50) return false; const s = [...this.ft].sort((a, b) => a - b), m = s[s.length >> 1]; this.ft.length = 0; if (m > 21 && this.hold < 9) { this.hold++; if (this.dpr > 1.01) { this.dpr = Math.max(1, this.dpr - .25); this.r.setPixelRatio(this.dpr); } else if (this.bias < 2) this.bias++; else if (this.onShadow) { this.onShadow(); this.onShadow = null; } return true; } return false; }
  stats() { const s = [...this.all].sort((a, b) => a - b), n = s.length || 1, i = this.r.info; return { frames: s.length, median: +(s[n >> 1] || 0).toFixed(1), low1: +(s[Math.floor(n * .99)] || 0).toFixed(1), dpr: this.dpr, bias: this.bias, calls: i.render.drawCalls ?? i.render.calls, triangles: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries }; }
}
// 거리와 화각으로 모형 단계를 고른다. d 는 47mm 렌즈로 환산한 거리
export const lodDistance = (cam, p) => cam.position.distanceTo(p) * Math.tan(cam.fov * Math.PI / 360) / .364;
export const lodAt = (d, [near, far], bias = 0) => cl(( d < near ? 0 : d < far ? 1 : 2) + bias);
const cl = x => Math.min(2, Math.max(0, x));
