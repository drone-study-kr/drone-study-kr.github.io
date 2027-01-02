#!/usr/bin/env node
/* USAN WAR GLOBE · 부대 자리 잡기 → data/positions-normandy.json
   편제 자료의 거친 경로(track)를 날마다 한 점으로 풀고, 육군은 '제 편 땅 위'에서 경로에 가장 가까운 점으로 옮긴다.
   그래서 어느 날에도 전선을 넘어가 있거나 바다에 서 있는 사단이 없다. 자리는 모식이며 화면에 [추정]으로 적는다   node war-globe/tools/seat_units.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), F = createRequire(import.meta.url)('../front.js'), J = f => JSON.parse(fs.readFileSync(path.join(H, '../data', f)));
const TH = J('theater-west.json'), D = J('normandy-1944.json'), FR = F.make(J('fronts-normandy.json'), TH), land = TH.land.map(a => F.unpack(a, TH.k)); export const onLand = (x, y) => land.filter(p => F.inPoly(p, x, y)).length % 2 === 1;
const out = {}; let far = 0, jump = 0;
for (const u of D.units) { const P = []; let last = null; for (let day = u.from; day <= u.to; day++) { const t = F.track(u.track, day); let best = null;
    if (u.layer !== 'land') best = t; else { const s = u.side === 'al' ? 1 : -1; for (const gap of [.022, .014, .008]) { const ok = (x, y) => FR.value(day, x, y) * s >= gap && onLand(x, y) && onLand(x + .007, y) && onLand(x - .007, y) && onLand(x, y + .005) && onLand(x, y - .005); if (ok(t[0], t[1])) { best = t; break; } for (let r = .01; r < 1 && !best; r += .01) { let m = 1e9; for (let a = 0; a < 40; a++) { const x = t[0] + Math.cos(a * Math.PI / 20) * r / F.CX, y = t[1] + Math.sin(a * Math.PI / 20) * r; if (!ok(x, y)) continue; const e = last ? Math.hypot((x - last[0]) * F.CX, y - last[1]) : 0; if (e < m) { m = e; best = [x, y]; } } } if (best) break; } if (!best) { console.error('자리 없음', u.id, day); process.exit(1); } far = Math.max(far, Math.hypot((best[0] - t[0]) * F.CX, best[1] - t[1]) * 111); }
    if (last) jump = Math.max(jump, Math.hypot((best[0] - last[0]) * F.CX, best[1] - last[1]) * 111); last = best; P.push(Math.round(best[0] * 1e3) / 1e3, Math.round(best[1] * 1e3) / 1e3); } out[u.id] = P; }
fs.writeFileSync(path.join(H, '../data/positions-normandy.json'), JSON.stringify({ _: 'tools/seat_units.mjs 가 만든 파일. 부대마다 from 날부터 하루 한 점 [경도, 위도, …]', p: out })); console.log('부대', D.units.length, '· 경로에서 옮긴 거리 최대', far.toFixed(0), 'km · 하루 이동 최대', jump.toFixed(0), 'km ·', Math.round(JSON.stringify(out).length / 1024), 'KB');
