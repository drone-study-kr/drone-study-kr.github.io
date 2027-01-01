// USAN_WORLD 카메라 모드와 프리셋 점검(몇 초, 브라우저 없이): node scripts/test_camera.js
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), C = require('../assets/usan-world/camera.js');
let bad = 0; const ok = (n, v, m) => { if (!v) bad++; console.log((v ? '  통과  ' : '🔴 실패  ') + n + (m ? '  ' + m : '')); }, boom = f => { try { f(); return false; } catch (e) { return true; } };
const key = [{ t: 0, D: 10 }, { t: 10, D: 2 }];
/* 1. 멀미 방지: fpv 와 webxr 는 서로 대신할 수 없다 */
ok('fpv 를 headset 에 열면 오류', boom(() => C.make('fpv', { keys: key }, { device: 'headset' })));
ok('webxr 를 화면에 열면 오류', boom(() => C.make('webxr', {}, { device: 'screen' })));
['keys', 'path', 'roll', 'lens', 'auto', 'loop'].forEach(k => ok('webxr 에 ' + k + ' 를 주면 오류', boom(() => C.make('webxr', { [k]: k === 'keys' ? key : 1 }))));
const xr = C.make('webxr', { start: { x: 0, z: 0 } }); ok('webxr 는 화면용 구도를 내지 않음', boom(() => xr.at(0)));
xr.teleport(9, 0); ok('webxr 순간 이동은 한 번에 2m 까지', Math.abs(xr.rig().x - 2) < 1e-9); const y0 = xr.rig().yaw; xr.snap(1); ok('webxr 는 30도씩 돈다', Math.abs(xr.rig().yaw - y0 - 30 * C.RAD) < 1e-9);
/* 2. 프리셋 6종: 모양, 5개국어 이름, 한도는 좁히기만 */
['warfare', 'civilization', 'economy', 'cosmos', 'literature', 'expedition'].forEach(id => { const p = JSON.parse(fs.readFileSync(path.join(R, 'assets/usan-world/presets', id + '.json'), 'utf8')); let w = '';
  try { C.check(p); if (p.id !== id) w = 'id'; ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'].forEach(l => { if (!p.name[l]) w = '이름 ' + l; });
    for (const m in p.cameras) { const L = C.limits(m, p.cameras[m].limits), B = C.modes[m].limits; for (const k in p.cameras[m].limits) { if (!(k in B)) w = m + '.' + k; else if (JSON.stringify(L[k]) !== JSON.stringify(p.cameras[m].limits[k])) w = m + '.' + k + ' 가 본래 한도보다 넓음'; } } } catch (e) { w = e.message; }
  ok('프리셋 ' + id, !w, w || Object.keys(p.cameras).join(' · ')); });
/* 3. 나머지 모드가 한도 안에서 움직이는지 */
const at = C.make('literary-atlas', { stops: [{ x: 0, z: 0, D: 30 }, { x: 60, z: -20, D: 30 }, { x: 140, z: 10, D: 40 }] }), a = C.measure(t => at.at(t), at.t0, at.t1); ok('literary-atlas 회전·거리', a.turn <= at.limits.turn && a.dive <= at.limits.dive, a.turn.toFixed(2) + '도/초 · ' + a.dive.toFixed(2));
const ex = C.make('explore', {}); ex.drag(0, 9999, 1); ex.zoom(99); ok('explore 는 한도에서 멈춤', ex.at().p <= 80 * C.RAD + 1e-9 && ex.at().D <= 12.5);
/* 4. 길 자료: specials · museum 의 story-path.json */
const find = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? find(path.join(d, e.name)) : e.name === 'story-path.json' ? [path.join(d, e.name)] : []);
['specials', 'museum'].flatMap(d => find(path.join(R, d))).forEach(f => { const P = JSON.parse(fs.readFileSync(f, 'utf8')), pre = JSON.parse(fs.readFileSync(path.join(R, 'assets/usan-world/presets', P.preset + '.json'), 'utf8')), n = path.relative(R, f), sub = () => ({ x: 141, y: 1.4, z: -31 });
  [['story', P.story, .1], ['loop', P.loop.keys, .05]].forEach(q => { const c = C.make('fpv', { keys: q[1], limits: pre.cameras.fpv.limits }), m = C.measure(t => c.at(t, { subAt: sub }), c.t0, c.t1, q[2]); ok(n + ' ' + q[0], m.turn <= c.limits.turn && m.roll <= c.limits.roll && m.dive <= c.limits.dive, m.turn.toFixed(1) + '/' + c.limits.turn + '도/초 · 기울기 ' + m.roll.toFixed(1) + '/' + c.limits.roll + '도 · 거리 ' + m.dive.toFixed(2) + '/' + c.limits.dive); });
  const k = P.loop.keys; ok(n + ' 루프 길이 ' + k[k.length - 1].t + '초, 처음과 끝이 이어짐', k[k.length - 1].t === pre.pace.loop && k[0].veil === 1 && k[k.length - 1].veil === 1);
  const N = pre.cameras['night-library'], c = C.make('night-library', Object.assign({ speed: N.speed, limits: N.limits }, P.night)); let lo = 9, hi = 0, e0 = null; for (let t = 0; t <= 3600; t++) { const e = C.eye(c.at(t)); if (e0) { const v = Math.hypot(e[0] - e0[0], e[1] - e0[1], e[2] - e0[2]) * P.night.unit; lo = Math.min(lo, v); hi = Math.max(hi, v); } e0 = e; }
  ok(n + ' 밤의 서재 60분 빠르기', lo >= .1 && hi <= .6, lo.toFixed(2) + '~' + hi.toFixed(2) + ' m/초'); ok(n + ' 밤의 서재 밝기', N.light >= .25 && N.light <= .4, N.light * 100 + '%'); });
console.log(bad ? '\n실패 ' + bad + '건' : '\n모두 통과'); process.exit(bad ? 1 : 0);
