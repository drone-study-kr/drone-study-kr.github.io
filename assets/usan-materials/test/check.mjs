/* 몇 초짜리 점검: node assets/usan-materials/test/check.mjs  (그림·표·규칙. 화면 점검은 test/browser.py) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { KINDS, TABLE, TIERS, PATTERNS, reads, pickTier } from '../table.js'; import { WEAR, BUILDINGS } from '../building-presets.js';
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), bake = JSON.parse(fs.readFileSync(D + '/tex/bake.json')); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('✗ ' + m); } };
ok(KINDS.length === 8 && KINDS.every(k => TABLE[k] && bake[k]), '재질 8종이 표와 굽기 기록에 모두 있다');
for (const k of KINDS) { const b = bake[k]; ok(b.tile === TABLE[k].tile, k + ' 타일 크기'); ok(b.mean.every((v, i) => Math.abs(v - TABLE[k].mean[i]) < .002), k + ' 평균색 ' + b.mean); ok(b.seam < 2, k + ' 이음매 ' + b.seam); if (k !== 'metal') ok(b.albedo[0] > .03 && b.albedo[2] < .82, k + ' 반사율이 실제 물질의 범위 안 ' + b.albedo); }
const size = f => { const b = fs.readFileSync(f); return b.toString('latin1', 8, 12) !== 'WEBP' ? 0 : b.toString('latin1', 12, 16) === 'VP8 ' ? b.readUInt16LE(26) & 0x3fff : b.toString('latin1', 12, 16) === 'VP8X' ? b.readUIntLE(24, 3) + 1 : (b.readUInt32LE(21) & 0x3fff) + 1; };
for (const S of [512, 1024, 2048]) for (const k of KINDS) for (const m of ['c', 'n', 'orm', 'h']) { const f = `${D}/tex/${S}/${k}-${m}.webp`; ok(fs.existsSync(f) && size(f) === S, `${S}/${k}-${m} 크기`); }
ok(Object.keys(TIERS).join() === 'LOW,MEDIUM,HIGH,CINEMATIC', '네 등급'); const r = Object.keys(TIERS).map(t => reads(t)); ok(r.every((v, i) => !i || v > r[i - 1]), '등급이 오를수록 많이 읽는다 ' + r); ok(pickTier('low') === 'LOW' && pickTier('없음') !== 'CINEMATIC', '자동 선택은 CINEMATIC 을 고르지 않는다');
for (const [k, b] of Object.entries(BUILDINGS)) { ok(WEAR[b.wear], k + ' 마모'); for (const q of [b.wall, b.trim, b.wood]) ok(TABLE[q.kind] && (!q.pattern || PATTERNS[q.pattern.from || q.pattern]), k + ' 재질'); ok(b.reveal < b.depth && b.bevel > 0, k + ' 창 깊이 < 벽 두께'); }
for (const [k, w] of Object.entries(WEAR)) ok(Object.entries(w).every(([a, v]) => a === 'baseH' || v >= 0 && v <= 1), k + ' 마모 0~1');
/* 엔진 파일에는 작품 이름·주소·three 사본이 없다 */
for (const f of ['index.js', 'tsl.js', 'glsl.js', 'table.js', 'textures.js', 'building.js']) { const s = fs.readFileSync(`${D}/${f}`, 'utf8'); ok(!/from\s+['"]three|https?:\/\/|\.html/.test(s), f + ' 은 three 를 품지 않고 바깥 주소가 없다'); ok(s.length < 60000, f + ' 크기'); }
const kb = S => Math.round(KINDS.flatMap(k => ['c', 'n', 'orm', 'h'].map(m => fs.statSync(`${D}/tex/${S}/${k}-${m}.webp`).size)).reduce((a, b) => a + b) / 1024); console.log(`그림 내려받기(8종 합계, KB): 512 ${kb(512)} · 1024 ${kb(1024)} · 2048 ${kb(2048)}`); console.log(bad ? `실패 ${bad} / ${n}` : `통과 ${n}`); process.exit(bad ? 1 : 0);
