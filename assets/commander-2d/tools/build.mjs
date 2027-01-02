// 원본(roster.src.mjs · pins.src.mjs)과 편 자료에서 data.js 와 sprites.svg 를 만든다.
//   node assets/commander-2d/tools/build.mjs          다시 만들기
//   node assets/commander-2d/tools/build.mjs --check  지금 파일이 원본과 같은지, 규칙을 지키는지만 본다
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { COMMANDERS } from './roster.src.mjs'; import { PINS } from './pins.src.mjs';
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

const commanders = COMMANDERS.map(([id, n, works, o]) => { const c = { id, n: null, works: works.split(',') }, p = {}; if (n[0] === '@') { const [w, k] = n.slice(1).split('/'); if (!fig[w] || !fig[w][k]) { bad.push(id + ': 이름 원본이 없음 ' + n); return null; } c.n = fig[w][k].n; c.src = 'figures'; } else { c.n = n.split('|'); let all = true, seen = false; for (const w of c.works) { const t = src(w); if (t) { seen = true; c.n.forEach(x => { if (!t.includes(x)) all = false; }); } } c.src = seen && all ? 'episode' : 'review'; } for (const k in o) if (/^[A-Z]/.test(k)) p[k] = o[k]; else c[k] = o[k]; c.at = c.at || 'land'; c.p = p; return c; }).filter(Boolean);

/* 핀의 짧은 글꼴 → 길 */
const COL = { S: '#e2d4b4', T: '#a99570', W: '#f4efe2', G: '#e8b84a', R: '#b8472f', B: '#3f74b5', N: '#4f9a78', K: '#2b303c', M: '#b4bec9', O: '#94643a', P: '#5d3a1e', C: '#c67a45', D: '#3b2f24', A: '#3a86a8' };
const f1 = v => +(+v).toFixed(2); function glyph(L) { return L.map(l => { const k = l[0], d = l.slice(2).split(';').map(q => { q = q.trim(); if (q[0] === 'M') return q; const a = q.slice(2).trim().split(/[ ,]+/).map(Number); if (q[0] === 'r') return `M${f1(a[0])} ${f1(a[1])}h${f1(a[2])}v${f1(a[3])}h${f1(-a[2])}Z`; if (q[0] === 'c') return `M${f1(a[0] - a[2])} ${f1(a[1])}a${f1(a[2])} ${f1(a[2])} 0 1 0 ${f1(2 * a[2])} 0a${f1(a[2])} ${f1(a[2])} 0 1 0 ${f1(-2 * a[2])} 0Z`; if (q[0] === 'p') { let s = 'M'; for (let i = 0; i < a.length; i += 2) s += (i ? 'L' : '') + f1(a[i]) + ' ' + f1(a[i + 1]); return s + 'Z'; } throw Error('그림 글꼴: ' + q); }).join(''); if (!COL[k]) throw Error('색 ' + k); return [COL[k], d]; }); }
const pins = PINS.map(([id, n, works, y, L]) => { const c = { id, n: null, works: works.split(',') }; if (n === '@') { const m = mon[id]; if (!m) { bad.push(id + ': 유적 자료에 없음'); return null; } c.n = m.n; c.y = m.y; c.ll = m.ll; c.src = 'monuments'; } else { c.n = n.split('|'); if (y) c.y = y; c.src = 'review'; } c.L = glyph(L); return c; }).filter(Boolean);

/* ── 규칙 ── */
const ids = new Set(), flags = new Map(), gear = new Map(), cols = c => ['F', 'E', 'D'].map(k => c.p[k] || (k === 'D' ? c.p.B : '')).join(); const ctx = { console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(DIR + '/parts.js', 'utf8'), ctx); const P = ctx.C2D_PARTS;
for (const c of [...commanders, ...pins]) { if (ids.has(c.id)) bad.push('같은 id ' + c.id); ids.add(c.id); if (c.n.length !== 5 || c.n.some(x => !x || !x.trim())) bad.push(c.id + ': 5개국어 이름이 비어 있음'); for (const w of c.works) if (!WORKS[w]) bad.push(c.id + ': 모르는 편 ' + w); }
for (const c of commanders) {
  for (const [k, T] of [['h', 'HELM'], ['d', 'BEARD'], ['b', 'BODY'], ['c', 'CAPE'], ['w', 'WEAPON'], ['s', 'SHIELD'], ['m', 'MOUNT']]) if (c[k] && !P[T][c[k]]) bad.push(`${c.id}: 없는 부품 ${T}.${c[k]}`);
  const q = c.g.split('.'); if (!P.FLAG[q[0]] || (q[1] && !(q[1] in P.DIV)) || (q[2] && !(q[2] in P.EMB))) bad.push(c.id + ': 없는 깃발 ' + c.g);
  const fk = c.g + '|' + cols(c), gk = c.h + '+' + c.w; if (flags.has(fk)) bad.push(`깃발이 같음 ${c.id} = ${flags.get(fk)}`); flags.set(fk, c.id); if (gear.has(gk)) bad.push(`투구와 무기가 모두 같음 ${c.id} = ${gear.get(gk)}`); gear.set(gk, c.id); if (c.at === 'sea' && !['ship'].includes(P.MOUNT[c.m]?.k)) bad.push(c.id + ': 바다 장수에 배가 없음'); if (c.at === 'land' && P.MOUNT[c.m]?.k === 'ship') bad.push(c.id + ': 땅 장수가 배를 탐');
}
const out = { v: '1.0.0', langs: LG, works: WORKS, commanders, pins };
if (bad.length) { console.log('🔴 ' + bad.join('\n🔴 ')); process.exit(1); }
const js = '/* 우산노트 · commander-2d 자료. tools/build.mjs 가 만든다. 손으로 고치지 않는다.\n   n 이름(ko, en, ja, zh-TW, zh-CN) · works 편 · src 이름의 출처(figures·monuments·episode = 사이트의 기존 표기, review = 사람의 확인 전) */\n(typeof window===\'undefined\'?globalThis:window).C2D_DATA=' + JSON.stringify(out).replace(/\},\{"id"/g, '},\n{"id"') + ';\n';

/* ── sprites.svg ── 부품은 한 번만 적고 장수는 <use> 로 짜 맞춘다. 색은 CSS 변수라 밖에서도 바꿀 수 있다 */
vm.runInContext(js, ctx); vm.runInContext(fs.readFileSync(DIR + '/commander-2d.js', 'utf8').replace(/document\.currentScript/g, 'null'), ctx); const C = ctx.C2D;
const defs = new Map(), clip = new Map(); let n = 0; const hex = /^#/; function def(L) { const s = L.map(l => { let a = ''; if (l[2]) { if (!clip.has(l[2])) clip.set(l[2], 'k' + clip.size.toString(36)); a = ` clip-path="url(#${clip.get(l[2])})" stroke="none"`; } return `<path fill="${hex.test(l[0]) ? l[0] : `var(--${l[0]})`}" d="${l[1]}"${a}/>`; }).join(''); if (!defs.has(s)) defs.set(s, 'p' + (n++).toString(36)); return defs.get(s); }
const sym = []; for (const c of [...out.commanders, ...out.pins]) for (const mode of c.L ? ['pin'] : c.m ? ['ride', 'foot'] : ['foot']) { const pl = C.pal(c), O = C.compose(c.id, mode), used = new Set(); O.forEach(o => o.L.forEach(l => { if (!hex.test(l[0])) used.add(l[0]); })); const u = O.map(o => `<use href="#${def(o.L)}"${o.x || o.y ? ` transform="translate(${o.x || 0} ${o.y || 0})"` : ''}/>`).join(''), id = c.id + (mode === 'foot' && c.m ? '.foot' : ''); sym.push(`<symbol id="${id}" viewBox="${C.BOX[mode].join(' ')}" style="${[...used].map(k => `--${k}:${pl[k]}`).join(';')}"><g stroke="#0c1018" stroke-width="4.2" stroke-linejoin="round">${u}</g>${u}</symbol>`); }
const svg = `<svg xmlns="http://www.w3.org/2000/svg"><!-- 우산노트 commander-2d. tools/build.mjs 가 만든다. 쓰는 법: <svg><use href="sprites.svg#yisunsin"/></svg> · 걷는 모습은 #yisunsin.foot --><defs>${[...clip].map(([d, i]) => `<clipPath id="${i}"><path d="${d}"/></clipPath>`).join('')}${[...defs].map(([s, i]) => `<g id="${i}">${s}</g>`).join('\n')}</defs>\n${sym.join('\n')}\n</svg>\n`;
let stale = 0; for (const [f, s] of [['data.js', js], ['sprites.svg', svg]]) { const q = path.join(DIR, f), old = fs.existsSync(q) ? fs.readFileSync(q, 'utf8') : ''; if (CHECK) { if (old !== s) { stale++; console.log('🔴 ' + f + ' 가 원본과 다름. build.mjs 를 다시 돌리세요'); } } else fs.writeFileSync(q, s); }
const rv = out.commanders.concat(out.pins).filter(c => c.src === 'review');
console.log(`장수 ${out.commanders.length} · 핀 ${out.pins.length} · 깃발 ${flags.size}종(겹침 0) · 투구+무기 조합 ${gear.size}종(겹침 0)`); console.log('이름: 사이트의 기존 표기 ' + (out.commanders.length + out.pins.length - rv.length) + ' · 사람 확인 전 ' + rv.length + (rv.length ? ' (' + rv.map(c => c.id).join(', ') + ')' : '')); for (const w in WORKS) { const a = out.commanders.filter(c => c.works.includes(w)).length, b = out.pins.filter(c => c.works.includes(w)).length; console.log(`  ${WORKS[w][0]}: 장수 ${a} · 핀 ${b}`); }
process.exit(stale ? 1 : 0);
