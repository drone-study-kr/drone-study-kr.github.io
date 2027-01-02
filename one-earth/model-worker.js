/* One Earth 박물관 · 모형을 짓는 작업자. 하는 일은 모두 model-build.js 에 있다 */
import { job } from './model-build.js?v=1';
self.onmessage = e => { try { const r = job(e.data); self.postMessage(r.res, r.tr); } catch (x) { self.postMessage({ id: e.data.id, error: String(x && x.stack || x) }); } };
self.postMessage({ hello: 1 });
