/* 공성전 일꾼. sim: 성벽과 군중을 62초 끝까지 굴려 시각표를 만든다 · arch: 먼 거리 병사의 윤곽과 동작표를 만든다 */
import './env.js';
import '../surface.js';
import { SiegeSim } from './sim.js';
import { archetype } from './clips.js';
import { DUR } from './plan.js';
onmessage = e => { const m = e.data; try {
  if (m.job === 'sim') { const sim = new SiegeSim(Object.assign({ sf: new globalThis.MapUnits.Surface(m.region, m.surface) }, m.in)); for (let t = 2; t < DUR; t += 2) { sim.runTo(t); postMessage({ job: 'progress', v: t / DUR }); } sim.runTo(DUR); const r = sim.result(); postMessage({ job: 'sim', r }, [r.frames.buffer, r.keys.buffer, r.off.buffer]); }
  else if (m.job === 'arch') { const r = archetype(m.d); r.job = 'arch'; r.k = m.k; postMessage(r, [r.clip.buffer]); }
} catch (x) { postMessage({ job: 'error', error: String(x && x.stack || x) }); } };
