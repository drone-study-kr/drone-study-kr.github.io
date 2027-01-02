// 시범 장면 1. 산기슭의 성문: 눈보라가 지붕·성벽·땅·모자·어깨에 쌓인다. 실제 유적이 아니라 기능을 보는 모식 장면이다
import { kit, hold, rnd, ss, mix, vn } from './kit.js';
export const title = '눈보라 치는 성채', view = { at: [0, 3.9, 2], from: [-15.5, 3.6, 25], near: 9, far: 58, yaw: [-1.15, 1.15] }, start = { hour: 15.2, season: 3, kind: 'snow', amount: .85, dir: 2.0 }, shade = 46;
export const height = (x, z) => { const r = Math.hypot(x, z), flat = ss(30, 52, r), path = ss(6, 2.2, Math.abs(x + Math.sin(z * .07) * 2.2)) * ss(0, 5, z); return (vn(x * .09, z * .09) - .5) * .55 * (1 - path) + flat * ((vn(x * .035 + 9, z * .035) - .25) * 9 + ss(-10, -70, z) * 16) - ss(18, 60, z) * 2.2; };
export async function build({ T, scene, low }) {
  const K = kit(T), R = rnd(41), put = o => { scene.add(o); return o; }, yaw = (x, z) => Math.atan2(x, z);
  const fort = put(await K.hub('fort', 20)); const wallM = await K.stone('masonry'), capM = await K.stone('r_pale');
  const W = new T.Group(); scene.add(W); const merlon = [], caps = []; for (const s of [-1, 1]) { const len = 44, b = new T.Mesh(K.box(len, 6.6, 3.9), wallM); b.position.set(s * (13.1 + len / 2), 5 - 3.3, -.35); b.castShadow = b.receiveShadow = true; W.add(b); for (let i = 0; i < 24; i++) merlon.push([s * (14.1 + i * 1.82), 5.45, 1.3]); }
  W.add(K.many(K.box(1.15, .95, .48), wallM, merlon)); W.add(K.many(K.box(1.27, .10, .62), capM, merlon.map(([x, , z]) => [x, 5.97, z])));
  const earth = await K.stone('earth', { vertexColors: true, color: '#ffffff' }), path = (x, z) => ss(5.2, 2.4, Math.abs(x + Math.sin(z * .07) * 2.2) + (vn(x * .6, z * .6) - .5) * 2) * ss(-1, 3, z), land = put(new T.Mesh(K.land(240, low ? 90 : 170, height, (x, z) => { const p = path(x, z), g = .75 + .5 * vn(x * .21, z * .21); return [mix(.62 * g, .92, p), mix(.66 * g, .84, p), mix(.38 * g, .72, p)]; }), earth)); land.receiveShadow = true;
  const at = (x, z, a, s) => [x, height(x, z), z, a, s];
  /* 소나무와 풀 */
  const spots = []; for (let i = 0; i < 900 && spots.length < (low ? 46 : 92); i++) { const x = (R() - .5) * 170, z = -62 + R() * 96; if (Math.abs(x) < 15 && z > -9 || Math.abs(z + .3) < 6 && Math.abs(x) < 60 || (Math.hypot(x + 15, z - 25) < 9) || (z > 4 && Math.abs(x) < 19)) continue; spots.push(at(x, z, R() * 6.28, .8 + R() * .9)); }
  const pines = put(K.many(K.pine(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: T.DoubleSide }), spots));
  const tufts = []; for (let i = 0; i < 9000 && tufts.length < (low ? 420 : 1900); i++) { const x = (R() - .5) * 62, z = 2.5 + R() * 34; if (path(x, z) > .25 || R() > .35 + vn(x * .3, z * .3)) continue; tufts.push(at(x, z, R() * 6.28, .7 + R() * .8)); }
  const grass = put(K.many(K.tuft(), new T.MeshStandardMaterial({ color: new T.Color(.24, .25, .11), roughness: .9, side: T.DoubleSide }), tufts, false));
  /* 깃발: 길 양쪽과 성벽 위 */
  const poles = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 6 + i * 4.4; poles.push(at(s * 5.4 - Math.sin(z * .07) * 2.2, z)); } for (const x of [-46, -36, -26, -17, 17, 26, 36, 46]) poles.push([x, 5, .2]);
  const wood = new T.MeshStandardMaterial({ color: new T.Color(.10, .065, .04), roughness: .7 }); put(K.many(new T.CylinderGeometry(.045, .06, 5.2, 7).translate(0, 2.6, 0), wood, poles)); put(K.many(new T.ConeGeometry(.085, .34, 7).translate(0, 5.36, 0), new T.MeshStandardMaterial({ color: new T.Color(.5, .33, .09), roughness: .35, metalness: .8 }), poles));
  const flags = put(K.tint(K.many(K.flag(2.5, 1.7, low ? 14 : 22, low ? 4 : 7), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .86 }), poles.map(([x, y, z]) => [x, y + 4.25, z])), ['#9c2f22', '#23456e', '#b98a2c', '#2d5a40'])); flags.name = 'flags';
  /* 파수꾼 */
  const men = [[-3.6, 9.6, .5], [3.1, 8.2, -.4], [-8.2, 13.8, .9], [-10.4, 17.6, 2.5], [-9.0, 18.4, 2.9], [5.6, 14.6, -.8], [1.4, 4.4, .1], [-1.5, 4.2, -.1]].map(([x, z, a]) => at(x, z, a)), up = [[-9.5, -.5, .2], [9.8, -.6, -.3], [-20, -.4, .3], [22, -.5, -.2]].map(([x, z, a]) => [x, 5, z, a]), all = [...men, ...up];
  const people = put(await K.people('staff', all, [.34, .29, .25])), hats = put(K.many(K.hat(), new T.MeshStandardMaterial({ color: new T.Color(.16, .115, .07), roughness: .85, side: T.DoubleSide }), all)), cloaks = put(K.tint(K.many(K.cloak(1.08, low ? 8 : 14, low ? 7 : 13), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }), all), ['#7d2a22', '#2b4768', '#6b5a2e', '#39503c', '#5a3040'])); cloaks.name = 'cloaks';
  /* 화톳불 */
  const pits = [at(-6.3, 12.2), at(6.6, 11.2)], stones = []; pits.forEach(([x, y, z]) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; stones.push([x + Math.cos(a) * .5, y + .05, z + Math.sin(a) * .5, a, .8 + .3 * R()]); } }); put(K.many(new T.DodecahedronGeometry(.16, 0), wallM, stones)); const ember = put(K.many(new T.ConeGeometry(.34, .42, 7).translate(0, .2, 0), new T.MeshStandardMaterial({ color: '#1c0f08', emissive: '#ff5a18', emissiveIntensity: 2.2, roughness: 1 }), pits, false));
  const lamps = low ? [] : pits.map(([x, y, z]) => { const l = new T.PointLight(0xff8a3c, 26, 13, 1.8); l.position.set(x, y + 1.1, z); return put(l); });
  return {
    fires: pits.map(([x, y, z]) => ({ at: [x, y + .25, z], r: .28 })), movers: [flags, cloaks, hats, people, grass],
    weather(W) {
      W.cover(fort, { base: 0 }); W.cover(hold(T, wallM, capM), { base: 0 }); W.cover(land, { base: 0, porous: .9 }); W.lift(land, .11); W.cover(pines, { porous: .6, pool: false, leaf: false }); W.cover(grass, { leaf: true, pool: false }); W.cover(people, { pool: false, porous: .8, cling: .3, gloss: .5 }); W.cover(hats, { pool: false, porous: .8 }); for (const o of [cloaks, flags]) W.cover(o, { pool: false, porous: .8, cling: 0, hold: .25, gloss: .42 });
      W.sway(flags, 'flag', { len: 2.5 }); W.sway(cloaks, 'cloak', { len: 1.08 }); W.sway(grass, 'grass', { to: .6 }); W.sway(pines, 'grass', { from: .8, to: 6.4, bend: .12, flutter: .05, press: .05 });
      W.shelter(scene, { half: 62, z: 6, hide: [flags, cloaks, hats, people, grass, ember] }); pits.forEach(([x, y, z], i) => W.smoke({ at: [x, y + .35, z], r: .2, rise: 1.5 + i * .2, life: 6.5, size: 1.7, alpha: .42 })); W.fall({ box: 28 });
    },
    tick(t) { lamps.forEach((l, i) => { l.intensity = 24 + 5 * Math.sin(t * 9 + i * 2) + 3 * Math.sin(t * 23 + i); }); },
  };
}
