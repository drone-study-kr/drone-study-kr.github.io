// 원본(roster.src.mjs · pins.src.mjs)과 편 자료에서 data.js 와 sprites.svg 를 만든다.
//   node assets/commander-2d/tools/build.mjs          다시 만들기
//   node assets/commander-2d/tools/build.mjs --check  지금 파일이 원본과 같은지, 규칙을 지키는지만 본다
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { COMMANDERS } from './roster.src.mjs'; import { PINS } from './pins.src.mjs'; import { AUTH, DEFAULT, MAJOR, MODEL, REVIEWED } from './atlas.src.mjs'; import { ok, dE } from './tone.mjs';
const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(DIR, '../..'), CHECK = process.argv.includes('--check'), bad = [], LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
// 편 이름: 11편은 단어장·작품 목록과 같은 표기, 새 10편은 feat/history-10-specs 의 제목을 줄인 것
const WORKS = {
  'alexander': ['알렉산드로스 원정', 'Alexander’s Campaigns', 'アレクサンドロスの遠征', '亞歷山大東征', '亚历山大东征'], 'bible': 0, 'crusades': 0, 'exploration': 0, 'history': 0, 'money-power': 0,
  'mongol-empire': ['몽골 제국', 'Mongol Empire', 'モンゴル帝国', '蒙古帝國', '蒙古帝国'], 'roman-empire': 0, 'world-civ': 0, 'ww1': 0, 'ww2': 0,
  'hannibal': ['한니발 전쟁', 'Hannibal’s War', 'ハンニバル戦争', '漢尼拔戰爭', '汉尼拔战争'], 'persian-wars': ['페르시아 전쟁', 'Persian Wars', 'ペルシア戦争', '波希戰爭', '波希战争'], 'vikings': ['바이킹의 바닷길', 'Viking Sea Roads', 'ヴァイキングの海の道', '維京人的海路', '维京人的海路'], 'black-death': ['흑사병의 길', 'Path of the Black Death', '黒死病の道', '黑死病之路', '黑死病之路'], 'napoleon': ['나폴레옹 전쟁', 'Napoleonic Wars', 'ナポレオン戦争', '拿破崙戰爭', '拿破仑战争'], 'ottoman': ['오스만 제국의 길', 'The Ottoman Road', 'オスマン帝国の道', '鄂圖曼帝國之路', '奥斯曼帝国之路'], 'imjin': ['임진왜란 7년', 'The Imjin War', '文禄・慶長の役', '壬辰戰爭', '壬辰战争'], 'us-civil-war': ['미국 남북전쟁', 'American Civil War', 'アメリカ南北戦争', '美國南北戰爭', '美国南北战争'], 'polo-zhenghe': ['마르코 폴로와 정화', 'Marco Polo and Zheng He', 'マルコ・ポーロと鄭和', '馬可·波羅與鄭和', '马可·波罗与郑和'], 'aztec-inca': ['아스테카와 잉카', 'Aztecs and Incas', 'アステカとインカ', '阿茲特克與印加', '阿兹特克与印加']
};
const WB = json('assets/wordbook/maps.json').maps; for (const k in WORKS) if (!WORKS[k]) WORKS[k] = WB[k];
const OLD = new Set(['alexander', 'bible', 'crusades', 'exploration', 'history', 'money-power', 'mongol-empire', 'roman-empire', 'world-civ', 'ww1', 'ww2']);
// 이름이 그 편 자료에 실제로 나오는지 본다. 새 10편은 브랜치가 받아져 있을 때만
const text = {}; function src(w) { if (w in text) return text[w]; if (OLD.has(w)) return text[w] = fs.readFileSync(path.join(ROOT, 'episodes', w, 'episode.json'), 'utf8'); for (const r of ['origin/feat/history-10-specs', 'HEAD']) try { return text[w] = execFileSync('git', ['-C', ROOT, 'show', r + ':assets/data/maps-next-10/' + w + '.json'], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {} return text[w] = null; }
const fig = {}, mon = {}; for (const w of OLD) { fig[w] = json('episodes/' + w + '/episode.json').figures || {}; for (const i of json('assets/monuments/data/' + w + '-map.json').items) { const o = mon[i.m] || (mon[i.m] = { n: i.n, y: i.y, ll: {} }); o.ll[w] = i.ll; } }

const DEF = JSON.parse(fs.readFileSync(DIR + '/commander-2d.js', 'utf8').match(/var DEF = (\{.*?\});/)[1].replace(/([A-Z]):/g, '"$1":').replace(/'/g, '"'));
const commanders = COMMANDERS.map(([id, n, works, o]) => { const c = { id, n: null, works: works.split(',') }, p = {}; if (n[0] === '@') { const [w, k] = n.slice(1).split('/'); if (!fig[w] || !fig[w][k]) { bad.push(id + ': 이름 원본이 없음 ' + n); return null; } c.n = fig[w][k].n; c.src = 'figures'; } else { c.n = n.split('|'); let all = true, seen = false; for (const w of c.works) { const t = src(w); if (t) { seen = true; c.n.forEach(x => { if (!t.includes(x)) all = false; }); } } c.src = seen && all ? 'episode' : 'review'; } for (const k in o) if (/^[A-Z]/.test(k)) { if (DEF[k] !== o[k]) p[k] = o[k]; } else c[k] = o[k]; c.at = c.at || 'land'; c.p = p; return c; }).filter(Boolean);

/* 핀의 짧은 글꼴 → 길 */
const COL = { S: '#c8bea5', T: '#928671', W: '#ddd2b9', G: '#bea169', R: '#904e46', B: '#4a6c90', N: '#538071', K: '#2d3138', M: '#9fa5ab', O: '#7f654b', P: '#513e2c', C: '#a17856', D: '#38312b', A: '#53758d' };
const f1 = v => String(+(+v).toFixed(2)).replace(/^(-?)0\./, '$1.'); function glyph(L) { return L.map(l => { const k = l[0]; if (!COL[k]) throw Error('색 ' + k); return [k, l.slice(2).split(';').map(q => { q = q.trim(); if (q[0] === 'M') return q; const a = q.slice(2).trim().split(/[ ,]+/).map(f1); if (!'rcp'.includes(q[0]) || a.some(v => v === 'NaN')) throw Error('그림 글꼴: ' + q); return q[0] + a.join(' '); }).join(';')]; }); }
const pins = PINS.map(([id, n, works, y, L]) => { const c = { id, n: null, works: works.split(',') }; if (n === '@') { const m = mon[id]; if (!m) { bad.push(id + ': 유적 자료에 없음'); return null; } c.n = m.n; c.y = m.y; c.ll = m.ll; c.src = 'monuments'; } else { c.n = n.split('|'); if (y) c.y = y; c.src = 'review'; } c.L = glyph(L); return c; }).filter(Boolean);

/* ── USAN ATLAS 메타 ── mj 주요 · au [고증 등급, 근거] · m3 3D 모형 */
const all = [...commanders, ...pins], known = new Set(all.map(c => c.id)); for (const k of [...Object.keys(AUTH), ...MAJOR, ...Object.keys(MODEL)]) if (!known.has(k)) bad.push('atlas.src: 없는 id ' + k);
const mc = { document: {} }; mc.window = mc; vm.createContext(mc); for (const f of ['assets/fx-modules/landmarks-3d.js', 'assets/monuments/monuments-models.js', 'assets/alexander-fx/alexander-models.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), mc); const MB = mc.USANNOTE_LANDMARKS.builders;
for (const c of all) { c.au = AUTH[c.id] || DEFAULT; if (MAJOR.has(c.id)) c.mj = 1; const m = MODEL[c.id] || (c.L && MB[c.id] ? 'mon' : null); if (m) c.m3 = m; if (m && m[0] === '/' && !fs.existsSync(ROOT + m)) bad.push(c.id + ': 없는 3D 쪽 ' + m); if (!'ABCD'.includes(c.au[0]) || (!c.L && c.au[0] === 'A')) bad.push(c.id + ': 고증 등급 ' + c.au); }

/* ── 규칙 ── */
const ids = new Set(), flags = new Map(), gear = new Map(), drawn = c => { const [a, d, e] = c.g.split('.'), q = ctx.C2D_PARTS.FLAG[a], t = q.raw ? JSON.stringify(q.raw) : ''; return ['F', q.raw ? t.includes('"E"') : e && e !== 'none', !q.raw && d && d !== 'plain'].map((v, i) => v ? 'FED'[i] : 0).filter(Boolean); }, cols = c => drawn(c).map(k => c.p[k] || (k === 'D' ? c.p.B || DEF.B : DEF[k])).join(); // 실제로 그려지는 색만 견준다
const ctx = { console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(DIR + '/parts.js', 'utf8'), ctx); const P = ctx.C2D_PARTS;
for (const c of [...commanders, ...pins]) { if (ids.has(c.id)) bad.push('같은 id ' + c.id); ids.add(c.id); if (c.n.length !== 5 || c.n.some(x => !x || !x.trim())) bad.push(c.id + ': 5개국어 이름이 비어 있음'); for (const w of c.works) if (!WORKS[w]) bad.push(c.id + ': 모르는 편 ' + w); }
for (const c of commanders) {
  for (const [k, T] of [['h', 'HELM'], ['d', 'BEARD'], ['b', 'BODY'], ['c', 'CAPE'], ['w', 'WEAPON'], ['s', 'SHIELD'], ['m', 'MOUNT']]) if (c[k] && !P[T][c[k]]) bad.push(`${c.id}: 없는 부품 ${T}.${c[k]}`);
  const q = c.g.split('.'); if (!P.FLAG[q[0]] || (q[1] && !(q[1] in P.DIV)) || (q[2] && !(q[2] in P.EMB))) bad.push(c.id + ': 없는 깃발 ' + c.g);
  const fk = c.g + '|' + cols(c), gk = c.h + '+' + c.w; if (flags.has(fk)) bad.push(`깃발이 같음 ${c.id} = ${flags.get(fk)}`); flags.set(fk, c.id); if (gear.has(gk)) bad.push(`투구와 무기가 모두 같음 ${c.id} = ${gear.get(gk)}`); gear.set(gk, c.id); if (c.at === 'sea' && !['ship'].includes(P.MOUNT[c.m]?.k)) bad.push(c.id + ': 바다 장수에 배가 없음'); if (c.at === 'land' && P.MOUNT[c.m]?.k === 'ship') bad.push(c.id + ': 땅 장수가 배를 탐');
}
const out = { v: '1.1.0', atlas: '1.0', reviewed: REVIEWED, langs: LG, col: COL, works: WORKS, commanders, pins };
if (bad.length) { console.log('🔴 ' + bad.join('\n🔴 ')); process.exit(1); }
// 흔한 값은 적지 않는다: src 는 review 만, 고증 등급은 C·text 가 아닌 것만, 좌표는 소수 셋째 자리까지
const slim = JSON.parse(JSON.stringify(out)); for (const c of [...slim.commanders, ...slim.pins]) { if (c.src !== 'review') delete c.src; if (c.au.join() === DEFAULT.join()) delete c.au; if (c.at === 'land') delete c.at; for (const k in c.ll || {}) c.ll[k] = c.ll[k].map(v => +v.toFixed(3)); }
const js = '/* 우산노트 · commander-2d 자료. tools/build.mjs 가 만든다. 손으로 고치지 않는다.\n   n 이름(ko, en, ja, zh-TW, zh-CN) · works 편 · src 가 review 면 새로 적은 이름(사람의 확인 전), 없으면 사이트의 기존 표기\n   au [고증 등급, 근거], 없으면 C·text(초안, reviewed 가 false 면 사람의 확인 전) · mj 대륙 단계에서 먼저 나오는 주요 항목 · m3 3D 모형 */\n(typeof window===\'undefined\'?globalThis:window).C2D_DATA=' + JSON.stringify(slim).replace(/\},\{"id"/g, '},\n{"id"') + ';\n';

/* ── 톤 ── 화사한 색이 섞이지 않았는가, 같은 무늬의 깃발끼리 눈으로 구분되는가 */
for (const f of ['parts.js', 'data.js', 'commander-2d.js']) { const t = f === 'data.js' ? js : fs.readFileSync(DIR + '/' + f, 'utf8'); for (const h of new Set(t.match(/#[0-9a-f]{6}\b/g))) if (!ok(h) && !['#f0e7d2', '#dcc183'].includes(h)) bad.push(`${f}: 톤에서 벗어난 색 ${h} (node tools/tone.mjs '${h}')`); }
let near = [1e9, '']; commanders.forEach((a, i) => commanders.slice(i + 1).forEach(b => { if (a.g !== b.g) return; const A = cols(a).split(','), B = cols(b).split(','), d = Math.max(...A.map((x, k) => x && B[k] ? dE(x, B[k]) : 0)); if (d < near[0]) near = [d, a.id + '·' + b.id]; if (d < 8) bad.push(`깃발이 눈으로 구분되지 않음 ${a.id} · ${b.id} (색 차이 ${d.toFixed(1)})`); }));
if (bad.length) { console.log('🔴 ' + bad.join('\n🔴 ')); process.exit(1); }

/* ── sprites.svg ── 부품은 한 번만 적고 장수는 <use> 로 짜 맞춘다. 색은 CSS 변수라 밖에서도 바꿀 수 있다 */
vm.runInContext(js, ctx); vm.runInContext(fs.readFileSync(DIR + '/commander-2d.js', 'utf8').replace(/document\.currentScript/g, 'null'), ctx); const C = ctx.C2D;
const defs = new Map(), clip = new Map(); let n = 0; const hex = /^#/; function def(L) { const s = L.map(l => { let a = ''; if (l[2]) { if (!clip.has(l[2])) clip.set(l[2], 'k' + clip.size.toString(36)); a = ` clip-path="url(#${clip.get(l[2])})" stroke="none"`; } return `<path fill="${hex.test(l[0]) ? l[0] : `var(--${l[0]})`}" d="${l[1]}"${a}/>`; }).join(''); if (!defs.has(s)) defs.set(s, 'p' + (n++).toString(36)); return defs.get(s); }
const sym = []; for (const c of [...out.commanders, ...out.pins]) for (const mode of c.L ? ['pin'] : c.m ? ['ride', 'foot'] : ['foot']) { const pl = C.pal(c), O = C.compose(c.id, mode), used = new Set(); O.forEach(o => o.L.forEach(l => { if (!hex.test(l[0])) used.add(l[0]); })); const u = O.map(o => `<use href="#${def(o.L)}"${o.x || o.y ? ` transform="translate(${o.x || 0} ${o.y || 0})"` : ''}/>`).join(''), id = c.id + (mode === 'foot' && c.m ? '.foot' : ''); sym.push(`<symbol id="${id}" viewBox="${C.BOX[mode].join(' ')}" style="${[...used].map(k => `--${k}:${pl[k]}`).join(';')}"><g stroke="#0c1018" stroke-width="4.2" stroke-linejoin="round">${u}</g>${u}</symbol>`); }
const svg = `<svg xmlns="http://www.w3.org/2000/svg"><!-- 우산노트 commander-2d. tools/build.mjs 가 만든다. 쓰는 법: <svg><use href="sprites.svg#yisunsin"/></svg> · 걷는 모습은 #yisunsin.foot --><defs>${[...clip].map(([d, i]) => `<clipPath id="${i}"><path d="${d}"/></clipPath>`).join('')}${[...defs].map(([s, i]) => `<g id="${i}">${s}</g>`).join('\n')}</defs>\n${sym.join('\n')}\n</svg>\n`;
let stale = 0; for (const [f, s] of [['data.js', js], ['sprites.svg', svg]]) { const q = path.join(DIR, f), old = fs.existsSync(q) ? fs.readFileSync(q, 'utf8') : ''; if (CHECK) { if (old !== s) { stale++; console.log('🔴 ' + f + ' 가 원본과 다름. build.mjs 를 다시 돌리세요'); } } else fs.writeFileSync(q, s); }
const gr = k => 'ABCD'.split('').map(g => g + ' ' + out[k].filter(c => c.au[0] === g).length).join(' · '); console.log(`고증 등급(초안) 장수 ${gr('commanders')} / 핀 ${gr('pins')} · 주요 ${all.filter(c => c.mj).length} · 3D 모형 ${all.filter(c => c.m3 === 'mon').length}`);
const rv = out.commanders.concat(out.pins).filter(c => c.src === 'review');
console.log(`장수 ${out.commanders.length} · 핀 ${out.pins.length} · 깃발 ${flags.size}종(겹침 0, 같은 무늬끼리 가장 가까운 색 차이 ${near[0].toFixed(1)}) · 투구+무기 조합 ${gear.size}종(겹침 0)`); console.log('이름: 사이트의 기존 표기 ' + (out.commanders.length + out.pins.length - rv.length) + ' · 사람 확인 전 ' + rv.length + (rv.length ? ' (' + rv.map(c => c.id).join(', ') + ')' : '')); for (const w in WORKS) { const a = out.commanders.filter(c => c.works.includes(w)).length, b = out.pins.filter(c => c.works.includes(w)).length; console.log(`  ${WORKS[w][0]}: 장수 ${a} · 핀 ${b}`); }
process.exit(stale ? 1 : 0);
