#!/usr/bin/env node
/* 'AI로 더 묻기' 단위 검사 (규격 S29) — node scripts/test_ask.js
   assets/usannote-ask.js 의 질문 만들기와 AI 4종 주소를 화면 없이 본다. 하나라도 어긋나면 실패(끝낸 값 1) */
'use strict';
const path = require('path'), A = require(path.resolve(process.argv[2] || path.join(__dirname, '../assets/usannote-ask.js')));
let n = 0; const bad = [];
function ok(name, v, got) { n++; if (!v) bad.push(name + (got === undefined ? '' : ' → ' + String(got).slice(0, 220))); }
const C = [
  { work: '로마 제국', no: 2, total: 10, title: '포에니 전쟁 — 한니발과 카르타고의 종말', year: '기원전 264~146년', lines: ['시칠리아를 둘러싸고 로마와 카르타고가 세 차례 전쟁을 벌였다.', '한니발은 알프스를 넘었다.'] },
  { work: 'The Roman Empire', no: 2, total: 10, title: 'The Punic Wars & Hannibal', year: '264–146 BC', lines: ['Rome & Carthage fought three wars.', 'Was it 100% decided? #yes'] },
  { work: 'ローマ帝国', no: 2, total: 10, title: 'ポエニ戦争', year: '紀元前264~146年', lines: ['三度の戦争。', '二行目。'] },
  { work: '羅馬帝國', no: 2, total: 10, title: '布匿戰爭', year: '西元前264~146年', lines: ['三次戰爭。', '第二行。'] },
  { work: '罗马帝国', no: 2, total: 10, title: '布匿战争', year: '公元前264~146年', lines: ['三次战争。', '第二行。'] }
].map((c, i) => ({ ...c, url: 'https://usannote.com/roman-empire-map.html?scene=2&lang=' + A.LANGS[i].toLowerCase() }));
const HOST = { chatgpt: ['https://chatgpt.com', '/'], claude: ['https://claude.ai', '/new'], perplexity: ['https://www.perplexity.ai', '/search'] };
const Q = ['왜 카르타고는 졌나요?', 'Why did Carthage lose? 50% & more #1 + ?', 'なぜ負けたのですか？', '為什麼迦太基會輸？', '为什么迦太基会输？'];

ok('AI 4종', A.AIS.map(a => a.id).join() === 'chatgpt,claude,gemini,perplexity', A.AIS.map(a => a.id));
A.LANGS.forEach((lang, L) => {
  ok(lang + ' 언어 번호', A.langIndex(lang) === L);
  for (const q of ['', Q[L]]) for (const ai of A.AIS) {
    const r = A.link(ai.id, C[L], q, L), u = new URL(r.url), tag = `${ai.name} ${lang}${q ? ' + 질문' : ''}`;
    ok(tag + ' https', u.protocol === 'https:');
    if (ai.id === 'gemini') { ok(tag + ' 주소', r.url === 'https://gemini.google.com/app', r.url); ok(tag + ' 복사 필요', r.copy && !r.cut); }
    else {
      ok(tag + ' 주소', u.origin === HOST[ai.id][0] && u.pathname === HOST[ai.id][1] && [...u.searchParams.keys()].join() === 'q', r.url);
      ok(tag + ' 질문이 그대로 되살아남(& # % + ? 줄바꿈)', u.searchParams.get('q') === r.text && r.text === r.full && !r.copy && !r.cut);
      ok(tag + ' 길이', r.url.length <= A.MAX, r.url.length);
    }
    for (const part of [C[L].work, '2/10', C[L].title, C[L].year, ...C[L].lines, C[L].url]) ok(tag + ' 담긴 내용', r.full.includes(part), part);
    ok(tag + ' 질문', r.full.includes(q || A.TX.d0[L]));
  }
});
/* 길 때 */
const long = { ...C[0], lines: ['가'.repeat(400), '나'.repeat(400)] };
for (const ai of A.AIS) for (const q of ['', '다'.repeat(600), '😀'.repeat(600)]) {
  const r = A.link(ai.id, long, q, 0); if (ai.id === 'gemini') { ok('Gemini 긴 글 복사', r.copy && r.full.includes(q)); continue; }
  const back = new URL(r.url).searchParams.get('q');
  ok(ai.name + ' 긴 글: 길이 제한', r.url.length <= A.MAX, r.url.length); ok(ai.name + ' 긴 글: 줄이고 전체는 복사', r.cut && r.copy && r.full.includes(q) && r.full.includes('나'.repeat(400)));
  ok(ai.name + ' 긴 글: 출처 주소는 남김', back.includes(C[0].url)); ok(ai.name + ' 긴 글: 글자가 깨지지 않음', !back.includes('\uFFFD'));
}
ok('짝 없는 글자', !!A.link('claude', C[0], 'a\uD83D', 0).url);
/* 장면이 없을 때 · 명언 */
ok('장면 없음', A.compose({ work: '별의 먼지', url: 'https://usannote.com/x' }, '', 0).startsWith('[별의 먼지]\n출처: https://usannote.com/x\n\n질문: ' + A.TX.d2[0]));
ok('명언', A.compose({ work: 'W', title: 'P', lines: ['q'], quote: true }, '', 1).includes('Quote:\n- q') && A.compose({ work: 'W', quote: true }, '', 1).includes(A.TX.d1[1]));
ok('문장 나누기', A.sentences('1099.7.15 성벽을 넘었다. 5.2배였다! 끝').length === 3 && A.sentences('三度の戦争。二行目。').length === 2, A.sentences('1099.7.15 성벽을 넘었다. 5.2배였다! 끝'));
ok('태그 지우기', A.compose({ work: '<b>가</b>&amp;나' }, '', 0).startsWith('[가&나]'));
/* 3D 영상 자막 */
const S = A.srt('1\r\n00:00:00,000 --> 00:00:03,000\r\n훅\r\n\r\n2\r\n00:00:03,150 --> 00:00:06,000\r\n제1장 · 공화정\r\n\r\n3\r\n00:00:06,500 --> 00:00:10,000\r\n하나\r\n\r\n4\r\n00:00:10,500 --> 00:00:14,000\r\n둘\r\n\r\n5\r\n00:00:14,500 --> 00:00:18,000\r\n셋');
const sc = [{ start: 3, end: 57, beats: [{ year: -509 }, { year: 14 }] }], f = A.film(sc, S, 15, 0);
ok('영상 장면', f.no === 1 && f.title === '공화정' && f.year === '기원전 509년 ~ 14년' && f.lines.join() === '둘,셋', JSON.stringify(f)); ok('영상 여는 장면', A.film(sc, S, 1, 0) === null);
/* 5개국어 문구 */
for (const k in A.TX) { const v = A.TX[k]; ok('문구 ' + k, v.length === 5 && v.every(x => x && x.trim()) && /[가-힣]/.test(v[0]) && v.slice(1).every(x => !/[가-힣]/.test(x)), v); }

if (bad.length) { console.error(`실패 ${bad.length} / ${n}\n- ` + bad.join('\n- ')); process.exit(1); }
console.log(`통과 ${n}건: AI 4종 × 5개국어 주소, 길이 제한, 복사, 영상 자막, 문구`);
