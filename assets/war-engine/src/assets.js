/* 모형(.bin)과 재질 무늬 내려받기 */
import { BufferGeometry, BufferAttribute, DataArrayTexture, RGBAFormat, UnsignedByteType, RepeatWrapping, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, TextureLoader, Box3, Vector3, Sphere } from 'three/webgpu';
const ME = typeof document !== 'undefined' && document.currentScript, SRC = ME && ME.src || '', VER = (SRC.match(/\?.*$/) || [''])[0];
export const BASE = window.__WAR_BASE || SRC.replace(/[^\/]*$/, '');
const url = u => new URL(u, BASE || location.href).href + VER;
const cache = {};
export function model(name) { return cache[name] || (cache[name] = (async () => {
  const r = await fetch(url('models/' + name + '.bin')); if (!r.ok) throw new Error(name + ' ' + r.status);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), dv = new DataView(b), n = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, M = { meta: h, anchors: h.anchors, parts: {} };
  for (const p of h.parts) { const P = new Uint16Array(b, o + p.P, p.vc * 4), N = new Int8Array(b, o + p.N, p.vc * 4), g = new BufferGeometry(), pos = new Float32Array(p.vc * 3), nor = new Float32Array(p.vc * 3); for (let i = 0; i < p.vc; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + P[i * 4 + k] / 65535 * p.sz[k]; nor[i * 3 + k] = N[i * 4 + k] / 127; }
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(b, o + p.U, p.vc * 2), 2)); g.setAttribute('tint', new BufferAttribute(new Uint8Array(b, o + p.C, p.vc * 4), 4, true)); g.setAttribute('surf', new BufferAttribute(new Uint8Array(b, o + p.M, p.vc * 4), 4, true)); g.setIndex(new BufferAttribute(p.i32 ? new Uint32Array(b, o + p.I, p.ic) : new Uint16Array(b, o + p.I, p.ic), 1));
    g.boundingBox = new Box3(new Vector3(...p.lo), new Vector3(p.lo[0] + p.sz[0], p.lo[1] + p.sz[1], p.lo[2] + p.sz[2])); g.boundingSphere = g.boundingBox.getBoundingSphere(new Sphere()); g.userData.pivot = p.pv; M.parts[p.n] = g; }
  return M; })().catch(e => { delete cache[name]; throw e; })); }
const img = u => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = url(u); });
/* 무늬 8층을 배열 텍스처 하나로 */
export async function layers(pre, S) { const I = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(i => img('tex/' + pre + i + '.webp'))), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(S * S * 4 * 8); I.forEach((im, i) => { x.drawImage(im, 0, 0, S, S); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); }); const t = new DataArrayTexture(d, S, S, 8); t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = NoColorSpace; t.needsUpdate = true; return t; }
const TL = new TextureLoader();
export const picture = (u, wrap = true, aniso = 4) => TL.loadAsync(url(u)).then(t => { t.wrapS = RepeatWrapping; t.wrapT = wrap ? RepeatWrapping : ClampToEdgeWrapping; t.colorSpace = NoColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; return t; });
