/* 나라 경계를 굽는다: one-earth/data/world.json(경계선) · countries.json(이름 5개국어, 이름표 자리) · one-earth/tex/country-id.png(눌러서 고르는 그림)
   쓰기: NODE_PATH=<topojson-server, topojson-client, topojson-simplify 를 깐 곳>/node_modules node one-earth/tools/bake_countries.js <ne_50m_admin_0_countries.geojson>
         python3 one-earth/tools/bake_country_id.py            (country-id.png)
   원본: Natural Earth 1:50m (퍼블릭 도메인) https://github.com/nvkelso/natural-earth-vector 의 geojson/
   나라 이름은 브라우저와 같은 CLDR(Intl.DisplayNames)에서 읽고 여기에 따로 적지 않는다.
   원본과 다르게 한 것: 크림반도는 유엔 총회 결의 68/262 에 맞춰 우크라이나에 둔다. 북키프로스는 키프로스, 소말릴란드는 소말리아, 시아첸 빙하는 어느 나라에도 넣지 않는다 */
const fs = require('fs'), path = require('path'), ts = require('topojson-server'), tc = require('topojson-client'), tp = require('topojson-simplify');
const OUT = path.join(__dirname, '../data'), g = JSON.parse(fs.readFileSync(process.argv[2])), LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
const inside = (x, y, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
const by = {}, lab = {}, FIX = { 'Northern Cyprus': 'CY', Somaliland: 'SO', 'Siachen Glacier': null };
for (const f of g.features) {
  const p = f.properties, id = p.ADMIN in FIX ? FIX[p.ADMIN] : p.ISO_A2_EH; if (!id || id === '-99') { if (!(p.ADMIN in FIX)) throw new Error(p.ADMIN); continue; }
  for (const P of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) (by[id] = by[id] || []).push(P);
  if (!(p.ADMIN in FIX) && (!lab[id] || p.LABELRANK < lab[id][2])) lab[id] = [p.LABEL_X, p.LABEL_Y, p.LABELRANK];
}
const crimea = by.RU.filter(P => inside(34.1, 45.1, P[0])); if (crimea.length !== 1 || crimea[0][0].length > 400) throw new Error('크림반도 조각을 찾지 못함'); by.RU = by.RU.filter(P => P !== crimea[0]); by.UA.push(crimea[0]);
const ids = Object.keys(by).sort(), fc = { type: 'FeatureCollection', features: ids.map(id => ({ type: 'Feature', id, geometry: { type: 'MultiPolygon', coordinates: by[id] } })) };
let T = ts.topology({ c: fc }, 1e5); T.objects.c.geometries.forEach((q, i) => { const m = tc.mergeArcs(T, [q]); T.objects.c.geometries[i] = { type: 'MultiPolygon', id: q.id, arcs: m.arcs }; });
T = tp.presimplify(T); T = tp.simplify(T, .0012); T = tp.filter(T, tp.filterAttachedWeight(T, 1e-5)); T = tc.quantize(T, 4e4); /* 한 칸 0.009도 */
T.objects.c.geometries = T.objects.c.geometries.filter(q => q.arcs && q.arcs.length);
fs.writeFileSync(OUT + '/world.json', JSON.stringify({ transform: T.transform, arcs: T.arcs, c: T.objects.c.geometries.map(q => [q.id, q.type === 'Polygon' ? [q.arcs] : q.arcs]) }));
const N = LANGS.map(l => new Intl.DisplayNames([l], { type: 'region', style: 'short' })), have = {}; T.objects.c.geometries.forEach(q => have[q.id] = 1);
const C = {}; ids.forEach(id => { if (!have[id]) console.warn('모양이 너무 작아 빠짐: ' + id); C[id] = { n: N.map(n => n.of(id)), ll: lab[id] ? lab[id].slice(0, 2).map(v => +v.toFixed(2)) : null, r: lab[id] ? lab[id][2] : 9 }; });
fs.writeFileSync(OUT + '/countries.json', JSON.stringify(C).replace(/\},"/g, '},\n"'));
console.log(ids.length, '나라', T.arcs.length, '선', T.arcs.reduce((s, a) => s + a.length, 0), '점', Object.entries(C).filter(([k]) => ['KR', 'KP', 'TW', 'TR', 'GB', 'US', 'HK', 'CZ', 'PS', 'CD'].includes(k)).map(([k, v]) => k + ':' + v.n.join('/')).join('  '));
