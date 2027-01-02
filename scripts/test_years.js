#!/usr/bin/env node
/* 연도 읽기 검사: 화면의 기간 글(5개국어)을 한국어 원본과 같은 해로 읽는가. 기원전이 서기로 뒤집히면 실패한다
     node scripts/test_years.js
   2027-01-02: usannote-deeplink.js 가 紀元前 · 西元前 · 公元前 을 몰라 로마 지도 1~4장면의 일본어 · 번체 · 간체 연도가 서기로 나오던 오류의 재발을 막는다 */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), D = { documentElement: { getAttribute() { return 'ko'; } }, addEventListener() {} }, w = { location: { search: '', href: 'http://x/' }, addEventListener() {}, document: D };
new Function('window', 'document', 'location', 'URLSearchParams', 'MutationObserver', fs.readFileSync(path.join(R, 'assets/usannote-deeplink.js'), 'utf8'))(w, D, w.location, URLSearchParams, function () { this.observe = () => {}; });
const Y = t => JSON.stringify(w.USN_LINK.years(t)), bad = []; let n = 0;
[['BC 264~146', '紀元前264〜146年'], ['BC 264~146', '西元前264~146年'], ['BC 264~146', '公元前264～146年'], ['기원전 27~서기 14년', '紀元前27~紀元後14年'], ['기원전 27~서기 14년', '西元前27~西元14年'], ['BC 4~AD 30년', '紀元前4～紀元30年'], ['기원전 336~334년', '336–334 BC'], ['기원전 12~10세기', '12th–10th century BC'], ['기원전 12~10세기', '紀元前12～10世紀'], ['1914년 6~8월', 'Jun–Aug 1914'], ['서기 98~117년', '紀元後98~117年'], ['1945년 오전 9시', '1945年 午前9時']].forEach(q => { n++; if (Y(q[0]) !== Y(q[1])) bad.push(`${q[1]} → ${Y(q[1])}, 바른 값 ${Y(q[0])}`); });
for (const s of fs.readdirSync(path.join(R, 'episodes'))) {
  const f = path.join(R, 'episodes', s, 'episode.json'); if (!fs.existsSync(f)) continue; const e = JSON.parse(fs.readFileSync(f, 'utf8'));
  e.scenes.forEach((S, i) => ['en', 'ja', 'zh-TW', 'zh-CN'].forEach(L => { const T = ((e.i18n[L] || {}).scenes || [])[i]; if (!T || !T.tagYear) return; n++; if (Y(S.tagYear) !== Y(T.tagYear)) bad.push(`${s} ${i + 1}장면 ${L}: ${T.tagYear} → ${Y(T.tagYear)}, 한국어 ${S.tagYear}`); }));
}
bad.forEach(x => console.log('🔴 ' + x)); console.log(`연도 읽기: ${n}건 · 🔴 ${bad.length}`); process.exit(bad.length ? 1 : 0);
