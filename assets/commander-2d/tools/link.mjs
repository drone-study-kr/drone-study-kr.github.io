#!/usr/bin/env node
// USAN ATLAS 공용 연결표(link.js) 만들기. 지도와 One Earth 가 같은 표를 읽는다
//   node assets/commander-2d/tools/link.mjs           만들기
//   node assets/commander-2d/tools/link.mjs --check   원본과 같은지만 본다
//
// 새 사실을 적지 않는다. 장수가 어느 핀에 서는지는 이미 공개된 episodes/<편>/episode.json 의 핀 people(인물) 글에서만 읽는다
//   · ATLAS 에 있는 장수의 이름이 그 글에 그대로 나오면 그 핀에 세운다. '↔' 앞이면 왼쪽, 뒤면 오른쪽
//   · 줄여 적은 이름은 ALIAS 에 적은 것만 인정한다(같은 이름의 다른 사람을 잘못 세우지 않게)
//   · 말이나 코끼리를 타는 것은 전투 핀(inline.battle)과 이름이 적힌 행군 길에서만, 배를 타는 것은 함대가 싸우는 핀에서만. 나머지는 걷는 모습
// 공용 키는 '<지도>#<핀 id>' 이다. One Earth 항목의 source(usn:<지도>#<앞글자+핀 id>)와 같은 자리를 가리킨다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), OUT = path.join(HERE, '../link.js');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
await import('../data.js'); const D = globalThis.C2D_DATA;

// 지도에서 켠 편. 한 편씩 확인한 뒤 더한다(2027-01-02 시범: 로마 제국)
const ON = new Set(['roman-empire-map']);
const ALIAS = { caesar: ['카이사르'], hannibal: ['한니발'] };
// 그 편의 명단에는 없지만 같은 사람이 핀에 적혀 있는 것
const GUEST = { 'roman-empire-map': ['mehmed2'] };
// 부대의 색: 지도에 이미 그려진 제 편 부대가 핀의 어느 쪽에서 오는지 보고 장수를 그쪽에 세운다. own 은 이 색을 쓰는 편의 장수(둘 다 이 편인 내전이면 먼저 적힌 쪽)
const SIDE = { 'roman-empire-map': { color: '#ff7a66', own: ['scipio', 'aemilianus', 'caesar', 'pompey', 'agrippa', 'trajan', 'stilicho', 'belisarius'] } };
// 다른 작품에서 온 One Earth 항목 가운데 같은 사건
const SAME = { 'naval-actium': 'roman-empire-map#s4a' };

const has = (t, n) => { let i = -1; while ((i = t.indexOf(n, i + 1)) >= 0) if (!/^[가-힣]/.test(t.slice(i - 1, i)) || i === 0) { if (!/^\s*\d+\s*세/.test(t.slice(i + n.length))) return i; } return -1; };
const maps = {}, oe = {}, op = {}; let n = 0;
for (const dir of fs.readdirSync(path.join(ROOT, 'episodes')).sort()) {
  const f = `episodes/${dir}/episode.json`; if (!fs.existsSync(path.join(ROOT, f))) continue;
  const e = json(f), slug = e.slug, C = D.commanders.filter(c => c.works.includes(dir) || (GUEST[slug] || []).includes(c.id)), R = e.reveal && e.reveal.scenes, sc = [], go = {};
  e.scenes.forEach((s, i) => {
    const rv = R && R[i] || {}, fx = Array.isArray(rv.fx) ? rv.fx : [], bt = e.inline && e.inline.scenes[i] && e.inline.scenes[i].battle || [], win = rv.pins || [];
    // 이름이 적힌 행군 길: 그 길과, 끝점이 맞닿아 이어지는 같은 색의 길
    (s.arrows || []).forEach((a, j) => { const c = C.find(c => a.label && [c.n[0], ...(ALIAS[c.id] || [])].some(x => has(a.label, x) >= 0)); if (!c || a.sea) return; const L = [j]; for (let m = j + 1, p = a; s.arrows[m] && s.arrows[m].color === a.color && !s.arrows[m].sea; m++) { const q = s.arrows[m], z = p.ll[p.ll.length - 1]; if (Math.hypot(q.ll[0][0] - z[0], q.ll[0][1] - z[1]) > .01) break; L.push(m); p = q; } (go[i] = go[i] || []).push([c.id, L]); });
    sc.push(s.pins.map((p, j) => {
      const t = p.people || '', cut = t.indexOf('↔'), a = win[j] && win[j].show, b = win[j + 1] ? win[j + 1].show : 101, when = a == null ? [] : fx.filter(x => x.ll && /^(army|charge|fleet)$/.test(x.type) && x.s < b - 1 && (x.untilPct == null ? x.e : x.untilPct) > a + 1), dry = when.filter(x => x.type !== 'fleet'), near = dry.length ? dry : when;   // 뭍에서 싸우면 지나가는 함대는 보지 않는다
      const war = bt.includes(p.id) || (go[i] || []).some(g => [D.commanders.find(c => c.id === g[0]).n[0], ...(ALIAS[g[0]] || [])].some(x => has(t, x) >= 0)), Q = SIDE[slug];
      const L = C.map(c => { const at = Math.max(...[c.n[0], ...(ALIAS[c.id] || [])].map(x => has(t, x))); return at < 0 ? null : { c, at }; }).filter(Boolean).sort((x, y) => x.at - y.at);
      const ours = Q && L.find(x => Q.own.includes(x.c.id));
      return L.map(({ c, at }) => {
        const mine = Q ? near.filter(x => (x.color === Q.color) === (ours && ours.c === c)) : near, land = mine.filter(x => x.type !== 'fleet'), ship = mine.some(x => x.type === 'fleet') && !land.length, avg = A => A.reduce((v, x) => v + x.ll[0][0], 0) / A.length, rest = near.filter(x => !mine.includes(x)), from = mine.length ? avg(mine) - (rest.length ? avg(rest) : p.ll[0]) : 0;
        return (n++, [c.id, cut < 0 ? 0 : Math.abs(from) > .15 ? Math.sign(from) : at < cut ? -1 : 1, c.at === 'sea' ? (ship ? 's' : 'f') : war ? 'r' : 'f']); });
    }));
  });
  const mf = `assets/monuments/data/${slug}.json`, mk = fs.existsSync(path.join(ROOT, mf)) ? json(mf).items.filter(x => D.pins.some(p => p.id === x.m)).map(x => [x.m, x.s]) : [];
  maps[slug] = { on: ON.has(slug) ? 1 : 0, sc, go, mk };
}
const items = json('one-earth/data/items.json').items;
for (const x of items) {
  const m = /^usn:([\w-]+)#(.+)$/.exec(x.source); let key = SAME[x.id];
  if (!key && m && maps[m[1]]) { const e = json(`episodes/${m[1].replace(/-map$/, '')}/episode.json`), all = e.scenes.flatMap(s => s.pins.map(p => p.id)); const id = all.includes(m[2]) ? m[2] : all.includes(m[2].slice(1)) ? m[2].slice(1) : ''; if (id) key = m[1] + '#' + id; }
  if (key) { const [slug, id] = key.split('#'), e = json(`episodes/${slug.replace(/-map$/, '')}/episode.json`); for (let i = 0; i < e.scenes.length; i++) { const j = e.scenes[i].pins.findIndex(p => p.id === id); if (j >= 0) { if (maps[slug].sc[i][j].length) oe[x.id] = [slug, i, j]; break; } } }
  // 유물 · 랜드마크: 이름이 사이트의 기존 표기인 것만(src 가 review 인 새 이름은 사람의 확인 전이라 잇지 않는다)
  const p = D.pins.find(p => !p.src && (x.id === p.id || x.id === 'her-' + p.id || m && m[2] === p.id)) || D.pins.find(p => !p.src && x.category === 'heritage' && Object.values(p.ll || {}).some(l => Math.hypot(l[0] - x.lon, l[1] - x.lat) < .002)); if (p) op[x.id] = p.id;
}
const text = `/* 우산노트 · USAN ATLAS ${D.v} 공용 연결표. tools/link.mjs 가 episode.json 의 인물 글과 One Earth 항목의 출처에서 만든다. 손으로 고치지 않는다
   maps[지도].sc[장면][핀] = [[장수, 편(-1 왼쪽 · 1 오른쪽 · 0 혼자), r 탈것 · f 걸음 · s 배], …] · go 이름이 적힌 행군 길 · mk [유물, 장면] · on 지도에서 켠 편
   oe[One Earth 항목] = [지도, 장면, 핀] · op[One Earth 항목] = 유물 */
(typeof window==='undefined'?globalThis:window).C2D_LINK=${JSON.stringify({ v: D.v, maps, oe, op })};
`;
const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
const S = Object.entries(maps).map(([k, m]) => `${m.on ? '●' : '○'} ${k}: 장수 ${new Set(m.sc.flat(2).map(x => x[0])).size}명 · 자리 ${m.sc.flat(2).length}곳 · 유물 ${m.mk.length}`);
if (process.argv.includes('--check')) { if (old !== text) { console.error('🔴 link.js 가 원본과 다름: node assets/commander-2d/tools/link.mjs'); process.exit(1); } console.log('🟢 link.js 가 원본과 같음'); } else fs.writeFileSync(OUT, text);
console.log(S.join('\n')); console.log(`One Earth: 장수가 서는 항목 ${Object.keys(oe).length} · 유물 그림이 붙는 항목 ${Object.keys(op).length}`);
