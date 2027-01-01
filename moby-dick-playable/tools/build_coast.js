/* 안개 지도의 해안선(coast.js)을 만든다: node moby-dick-playable/tools/build_coast.js
   원본: assets/fx-modules/fx-land.js (Natural Earth 1:50m, 공유 저작물). 해안선을 단순화해 [점 수, 경도×100, 위도×100 …] Int16 으로 담는다 */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
global.window = {};
eval(fs.readFileSync(path.join(root, 'assets/fx-modules/fx-land.js'), 'utf8'));
function dec(s) { let i = 0, x = 0, y = 0, o = []; const n = () => { let b, r = 0, k = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { x += n(); y += n(); o.push([x, y]); } return o; }
function rdp(p, e) {
  if (p.length < 3) return p; const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
  while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, L = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = L < 1 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / L; if (d > m) { m = d; k = i; } }
    if (m > e) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}
/* 항로가 지나는 자리의 작은 섬은 넓이와 상관없이 남긴다: 난터킷, 아조레스, 카보베르데, 세인트헬레나, 크로제, 바시 제도 */
const KEEP = [[-71.5, 41, -69.5, 42], [-32, 36, -24, 40], [-26, 14, -22, 18], [-7, -17, -5, -15], [50, -47, 53, -45.5], [121, 19.5, 123, 21.5]];
const out = []; let rings = 0;
for (const s of window.UsanFX.landData.rings) {
  const r = dec(s); let a = 0, cx = 0, cy = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; cx += p[0]; cy += p[1]; }
  cx /= r.length * 100; cy /= r.length * 100; const small = Math.abs(a) / 2 < 3500, kept = KEEP.some(k => cx > k[0] && cx < k[2] && cy > k[1] && cy < k[3]);
  if (cy < -62 || small && !kept) continue;
  const t = rdp(r, small ? 3 : 16); if (t.length < 3) continue; rings++; out.push(t.length); t.forEach(p => out.push(p[0], p[1]));
}
const b = Buffer.from(new Int16Array(out).buffer).toString('base64');
fs.writeFileSync(path.join(__dirname, '../coast.js'), '/* tools/build_coast.js 가 만든다. 손으로 고치지 않는다. 해안선: Natural Earth 1:50m(공유 저작물)을 단순화 */\nexport default "' + b + '";\n');
console.log(rings + ' rings', (out.length - rings) / 2 + ' points', b.length + ' bytes');
