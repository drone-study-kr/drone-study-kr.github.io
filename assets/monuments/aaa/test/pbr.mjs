/* 몇 초짜리 점검: node assets/monuments/aaa/test/pbr.mjs  (등급 나누기 규칙. 화면 점검은 tools/pbr_pilot.py) */
import { tierFor, isMobile, has } from '../usn-aaa-pbr.js';
let n = 0, bad = 0; const eq = (a, b, m) => { n++; if (a !== b) { bad++; console.log(`✗ ${m}: ${a} (바라는 값 ${b})`); } };
const fine = () => ({ matches: false }), touch = () => ({ matches: true }), nav = (userAgent, maxTouchPoints = 0) => ({ userAgent, maxTouchPoints });
eq(tierFor(true), 'LOW', '휴대폰 기본'); eq(tierFor(false), 'MEDIUM', '컴퓨터 기본');
for (const q of ['cinematic', 'CINEMATIC', 'Cinematic']) { eq(tierFor(true, q), 'LOW', '휴대폰에서 ' + q + ' 차단'); eq(tierFor(false, q), 'CINEMATIC', '컴퓨터에서 직접 고른 ' + q); }
eq(tierFor(true, 'medium'), 'MEDIUM', '휴대폰에서 직접 고른 medium'); for (const q of ['', null, '없음', 'toString']) { eq(tierFor(true, q), 'LOW', '휴대폰, 모르는 값 ' + q); eq(tierFor(false, q), 'MEDIUM', '컴퓨터, 모르는 값 ' + q); }
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
eq(isMobile(nav('Mozilla/5.0 (Linux; Android 15; SM-S938N) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', 5), touch), true, '안드로이드 폰'); eq(isMobile(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', 5), touch), true, '아이폰');
eq(isMobile(nav(MAC, 5), fine), true, '컴퓨터인 척하는 아이패드'); eq(isMobile(nav('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', 5), touch), true, '데스크톱 보기를 켠 안드로이드');
eq(isMobile(nav(MAC), fine), false, '맥'); eq(isMobile(nav('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', 10), fine), false, '터치 화면이 달린 윈도 노트북');
eq(has('giza'), true, '기자에만 연결'); for (const k of ['colosseum', 'parthenon', 'greatwall', 'taihe', 'geunjeong', 'angkor', 'machu', 'petra', 'notredame', 'toString']) eq(has(k), false, k + ' 은 원래 재질');
console.log(bad ? `실패 ${bad} / ${n}` : `통과 ${n}`); process.exit(bad ? 1 : 0);
