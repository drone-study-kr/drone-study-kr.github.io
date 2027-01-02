/* 그림 내려받기. 쓰는 재질만 골라 배열 텍스처 두 장으로 묶는다(재질을 섞어도 셰이더가 잡는 그림 자리는 3개).
   A = BaseColor rgb + 높이(쇠는 금속도)     B = 기울기 u·v + 거칠기 + AO
   풀고 묶는 일은 작업자(worker)가 맡아 화면이 멎지 않는다. 작업자를 못 쓰면 같은 함수를 그 자리에서 돌린다 */
import { TABLE } from './table.js';
export const BASE = new URL('.', import.meta.url).href;

/* 작업자에서도 그대로 도는 함수: 바깥 변수를 쓰지 않는다 */
async function pack(urls, S, range, metal) {
  const read = async u => {
    const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status);
    const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S }), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(b, 0, 0, S, S); if (b.close) b.close(); return x.getImageData(0, 0, S, S).data;
  };
  const [c, n, o, h] = await Promise.all(urls.map(read)), A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 4), k = 127.5 / range;
  for (let i = 0; i < A.length; i += 4) {
    A[i] = c[i]; A[i + 1] = c[i + 1]; A[i + 2] = c[i + 2]; A[i + 3] = metal ? o[i + 2] : h[i];
    const x = n[i] / 127.5 - 1, y = n[i + 1] / 127.5 - 1, z = Math.max(.12, n[i + 2] / 127.5 - 1), u = 127.5 - x / z * k, v = 127.5 + y / z * k;   /* 그림 첫 줄이 v=0 이라 세로는 부호가 바뀐다 */
    B[i] = u < 0 ? 0 : u > 255 ? 255 : u + .5; B[i + 1] = v < 0 ? 0 : v > 255 ? 255 : v + .5; B[i + 2] = o[i + 1]; B[i + 3] = o[i];
  }
  return { A, B };
}
let hand = null, seq = 0; const wait = new Map();
function worker() {
  if (hand !== null) return hand;
  try {
    const u = URL.createObjectURL(new Blob([pack.toString() + ';onmessage=async e=>{const[i,a]=e.data;try{const r=await pack(...a);postMessage([i,r],[r.A.buffer,r.B.buffer])}catch(x){postMessage([i,null,String(x&&x.message||x)])}}'], { type: 'text/javascript' }));
    hand = new Worker(u); URL.revokeObjectURL(u); hand.onmessage = e => { const [i, r, x] = e.data, w = wait.get(i); wait.delete(i); r ? w[0](r) : w[1](new Error(x)); };
    hand.onerror = () => { hand = false; wait.forEach(w => w[1](new Error('worker'))); wait.clear(); };
  } catch (e) { hand = false; }
  return hand;
}
const run = (...a) => { const w = worker(); return w ? new Promise((ok, no) => { const i = ++seq; wait.set(i, [ok, no]); w.postMessage([i, a]); }).catch(() => pack(...a)) : pack(...a); };

export class Shelf {
  /* THREE 는 부르는 쪽 것을 쓴다(사본을 두지 않는다). WebGL 판과 WebGPU 판이 함께 쓴다 */
  constructor(THREE, tier, o = {}) { this.T = THREE; this.tier = tier; this.base = o.base || BASE; this.ver = o.version ? '?v=' + o.version : ''; this.kinds = []; this.a = { value: null }; this.b = { value: null }; this.noise = { value: null }; this.raw = new Map(); this.bytes = 0; }
  url(kind, map, size = this.tier.size) { return new URL(`tex/${size}/${kind}-${map}.webp`, this.base).href + this.ver; }
  layer(kind) { const i = this.kinds.indexOf(kind); if (i < 0) throw new Error(`usan-materials: 먼저 load(['${kind}']) 를 부르세요`); return i; }
  async load(kinds) {
    for (const k of kinds) if (!TABLE[k]) throw new Error('usan-materials: 없는 재질 ' + k);
    const all = [...new Set([...this.kinds, ...kinds])], S = this.tier.size, T = this.T, add = all.filter(k => !this.raw.has(k));
    if (!this.noise.value) { const n = await new T.TextureLoader().loadAsync(new URL('tex/noise.webp', this.base).href + this.ver); n.wrapS = n.wrapT = T.RepeatWrapping; n.colorSpace = T.NoColorSpace; n.minFilter = T.LinearMipmapLinearFilter; n.generateMipmaps = true; this.noise.value = n; }
    await Promise.all(add.map(async k => this.raw.set(k, await run(['c', 'n', 'orm', 'h'].map(m => this.url(k, m)), S, TABLE[k].range, k === 'metal'))));
    if (!add.length && this.a.value) return this;
    const make = (k, srgb) => { const d = new Uint8Array(S * S * 4 * all.length); all.forEach((n, i) => d.set(this.raw.get(n)[k], i * S * S * 4)); const t = new T.DataArrayTexture(d, S, S, all.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = this.tier.aniso; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.needsUpdate = true; return t; };
    const old = [this.a.value, this.b.value]; this.a.value = make('A', true); this.b.value = make('B', false); this.kinds = all; old.forEach(t => t && t.dispose()); const n = this.noise.value.image; this.bytes = Math.round((S * S * 4 * 2 * all.length + n.width * n.height * 4) * 4 / 3); return this;   /* 얼룩 그림까지 더한 값 */
  }
  /* 다 올린 뒤 컴퓨터 메모리 쪽 사본을 비운다. 그 뒤에 load 로 재질을 더하면 다시 내려받는다 */
  trim() { this.raw.clear(); }
  dispose() { [this.a, this.b, this.noise].forEach(u => { if (u.value) u.value.dispose(); u.value = null; }); this.raw.clear(); this.kinds = []; this.bytes = 0; }
}

/* 이 장치의 textureGrad 가 비등방(비스듬한 면의 선명도)을 지키는지 한 번 재어 본다. 어기면 create(THREE, { aniso: 'manual' }) 로 연다.
   가로로 16배 늘린 줄무늬를 읽어, 줄이 살아 있으면 지키는 것이고 회색으로 뭉개지면 무시하는 것이다 (WebGL 렌더러용) */
export function honoursAniso(THREE, renderer) {
  const T = THREE, N = 64, d = new Uint8Array(N * N * 4).map((_, i) => i % 4 === 3 ? 255 : (i / (N * 4) | 0) % 2 ? 255 : 0), t = new T.DataTexture(d, N, N), rt = new T.WebGLRenderTarget(4, 4), out = new Uint8Array(4); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; t.needsUpdate = true;
  const m = new T.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;void main(){gl_FragColor=textureGrad(t,vec2(.5,1.5/64.),vec2(.25,0.),vec2(0.,1./64.));}' }), s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), was = renderer.getRenderTarget(); q.frustumCulled = false; s.add(q);
  renderer.setRenderTarget(rt); renderer.render(s, new T.Camera()); renderer.readRenderTargetPixels(rt, 1, 1, 1, 1, out); renderer.setRenderTarget(was); [t, rt, m, q.geometry].forEach(x => x.dispose()); return out[0] > 190;
}
