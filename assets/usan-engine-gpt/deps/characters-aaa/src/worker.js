/* 인물 생성 일꾼: 정점 배열을 화면과 따로 만든다 */
import { build, palette, silhouette } from './build.js';
onmessage = e => { const { id, d, q } = e.data; try { const a = build(d, q).a, r = { id, q, a, pal: palette(a, d), far: q === 'mid' ? silhouette(a, .09) : null }; const t = [a.position, a.normal, a.uv, a.color, a.aMat, a.aWx, a.aHs, a.skinIndex, a.skinWeight, a.slot, a.index, r.pal].map(x => x.buffer); if (r.far) t.push(r.far.position.buffer, r.far.normal.buffer, r.far.aBone.buffer, r.far.index.buffer); postMessage(r, t); } catch (x) { postMessage({ id, q, error: String(x && x.stack || x) }); } };
