/* node assets/usan-master/test/check.mjs — 얹는 코드(usan-master.js)를 실제 원본에 대고 본다. 파일은 바꾸지 않는다(몇 초) */
import fs from 'node:fs'; import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), rd = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const { PATCH } = createRequire(import.meta.url)('../usan-master.js'), LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; let n = 0, bad = 0;
const ok = (x, s) => { n++; if (!x) { bad++; console.log('🔴 ' + s); } }, T = LG.map(l => rd(`one-earth/data/text-${l}.json`)), I = Object.fromEntries(rd('one-earth/data/items.json').items.map(x => [x.id, x]));
const E = rd('one-earth/data/edits.json').edits, run = (k, j, items) => { const l = { applied: [], conflicts: [] }, a = JSON.stringify(j); PATCH[k](j, { items }, l); return { ...l, before: a, after: JSON.stringify(j) }; };
const item = (id, more, ll) => { const c = f => T.map(t => t[id][f]), mk = (k, f) => [c(f), c(f).map(s => s && s + '‡')]; return { id, key: { t: c(0), d: c(3) }, text: { t: mk('t', 0), y: mk('y', 1), d: mk('d', 3) }, ...(ll ? { ll: [[I[id].lon, I[id].lat], [I[id].lon + .2, I[id].lat + .1]] } : {}), ...more }; };
/* 1 지도: 시범 2편의 모든 사건을 하나씩. 다섯 언어 × 세 칸과 자리가 모두 바뀌고, 다른 사건의 글은 그대로여야 한다 */
for (const [w, f] of [['roman-empire-map', 'roman-empire'], ['exploration-map', 'exploration']]) for (const id in I) {
  if (!id.startsWith('ev-') || !I[id].source.startsWith(`usn:${w}#`) || E[id]) continue;
  const r = run('map', rd(`episodes/${f}/episode.json`), [item(id, { pin: id.slice(4) }, 1)]); ok(r.applied.length === 16 && !r.conflicts.length, `${w} ${id}: 16칸 가운데 ${r.applied.length} · ${r.conflicts}`);
  /* 바뀐 글은 그 사건의 칸(원본 · pins[].i18n · i18n.<언어>.scenes[].pins[])에만 있다. 영어의 year 와 yearTxt 처럼 한 칸 안에 같은 글이 둘이면 둘 다 바뀐다 */
  const j = JSON.parse(r.after), box = new Set(); (function go(o, at) { if (typeof o === 'string') { if (o.includes('‡')) box.add(at.replace(/\.\w+$/, '')); } else if (o && typeof o === 'object') for (const k in o) go(o[k], at + '.' + k); })(j, '');
  ok(box.size === 5, `${w} ${id}: 바뀐 칸 ${[...box]}`);
}
/* 2 고친 것이 없으면 한 글자도 바뀌지 않는다 */
{ const r = run('map', rd('episodes/roman-empire/episode.json'), []); ok(r.before === r.after, '빈 자료인데 원본이 달라짐'); }
/* 3 원본이 그사이 바뀌었으면 손대지 않는다 */
{ const q = item('ev-rs2c', { pin: 's2c' }, 1); q.ll[0] = [1, 1]; const r = run('map', rd('episodes/roman-empire/episode.json'), [{ ...q, text: undefined }]); ok(r.before === r.after && r.conflicts.length === 1, '어긋난 자리를 덮어씀'); }
{ const r = run('map', rd('episodes/roman-empire/episode.json'), [item('ev-rs2c', { pin: 'nope' }, 1)]); ok(r.before === r.after && r.conflicts.length === 1, '없는 핀'); }
/* 4 3D 영상: 핀만 옮기고 자막·연도·카메라는 그대로 */
for (const x of ['', '.en', '.ja', '.zh-tw', '.zh-cn']) { const j = rd(`discovery-timeline-v2${x}.json`), b = j.scenes[5].beats[3], c = JSON.stringify([b.captions, b.year, b.cam, b.say]), r = run('film', j, [{ id: 'ev-xs6d', at: [5, 3], ll: [b.pin.slice(), [124.1, 10.4]] }]); ok(r.applied.length === 1 && b.pin[0] === 124.1 && JSON.stringify([b.captions, b.year, b.cam, b.say]) === c, '영상 핀 ' + x); }
/* 5 유적 모형과 유물 팝업 · 6 명작관·스페셜의 설명 */
{ const h = rd('assets/heritage/heritage.json'), q = h.items['pont-du-gard'], r = run('rows', h, [{ id: 'her-pont-du-gard', row: 'pont-du-gard', text: { d: [q.t.slice(), q.t.map(s => s + '‡')] } }]); ok(r.applied.length === 1 && h.items['pont-du-gard'].t.every(s => s.endsWith('‡')), '유물 팝업'); }
{ const r = run('book', rd('assets/wordbook/mountaineering-3d.json'), [item('climb-montblanc', { book: 'montblanc' })]); ok(r.applied.length === 15 && !r.conflicts.length, '단어장 ' + r.conflicts); }
console.log(`${n}항목 · 🔴 ${bad}`); process.exit(bad ? 1 : 0);
