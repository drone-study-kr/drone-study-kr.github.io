// 질감 배열(16장). 세로로 이어 붙인 그림 한 장을 잘라 만든다. WebGL2 와 WebGPU 가 함께 쓴다
import * as T from 'three';
const N = 16;
export async function loadDetail(url, size) {
  const im = await new T.ImageLoader().loadAsync(url), S = size, c = document.createElement('canvas'); c.width = S; c.height = S * N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S * N);
  const d = new Uint8Array(g.getImageData(0, 0, S, S * N).data.buffer.slice(0)), t = new T.DataArrayTexture(d, S, S, N);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; c.width = 0; return t;
}
