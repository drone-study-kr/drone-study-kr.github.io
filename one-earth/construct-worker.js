/* One Earth 박물관 · 짓는 모습이 있는 모형을 짓는 작업자. 하는 일은 모두 construct-build.js 에 있다 */
import { job } from './construct-build.js?v=1';
self.onmessage = e => { try { const r = job(e.data); self.postMessage(r.res, r.tr); } catch (x) { self.postMessage({ id: e.data.id || e.data.build, error: String(x && x.stack || x) }); } };
self.postMessage({ hello: 1 });
