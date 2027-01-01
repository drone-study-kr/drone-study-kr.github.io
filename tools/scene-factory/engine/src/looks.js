/* 조명 · 하늘 · 안개 · 물결 프리셋. scene.json 의 timeOfDay × weather × 땅 종류로 정해지고, 다른 곳에서 바꿀 수 없다
   해의 방위는 북쪽 0° 시계 방향. sky 의 u 는 그 파노라마에서 해가 밝은 자리 */
const SUNU = { 'sky-day': .342, 'sky-dawn': .583, 'sky-winter': .347, 'sky-overcast': .16, 'sky-dusk': .19, 'sky-storm': .341 };
const TIME = {
  dawn: { sky: 'sky-dawn', az: 62, el: 11, sun: [1, .70, .46], I: 1.05, k: .92, t: [1.02, .98, 1], sunC: [1.5, .85, .42], exp: 1.08, warm: [1.02, 1, .98], env: 1.35 },
  day: { sky: 'sky-day', az: 232, el: 40, sun: [1, .93, .80], I: 1.25, k: 1, t: [1, 1, 1], sunC: [2.2, 2, 1.6], exp: 1.06, warm: [1.02, 1, .97], env: 1.2 },
  dusk: { sky: 'sky-dusk', az: 296, el: 9.5, sun: [1, .62, .34], I: 1.45, k: 2.15, t: [.88, .92, 1.10], z: [.58, .76, 1.22], sunC: [2.4, 1.25, .5], exp: 1.10, warm: [1.0, 1, 1.0], env: 1.35 },
  night: { sky: 'sky-overcast', az: 148, el: 30, sun: [.56, .70, 1], I: .44, k: .040, t: [.50, .74, 1.45], sunC: [.10, .13, .18], exp: 2.25, warm: [.94, .99, 1.07], env: 1.6, star: 1, moon: 1 }
};
const SEA = [[92, .50, 58, .6], [61, .40, 112, .62], [37, .30, 24, .66], [23, .20, 84, .7], [14.5, .125, 141, .7], [9, .075, 47, .7], [5.7, .045, 101, .65], [3.6, .024, 8, .6]];
const ROUGH = [[128, 2.05, 72, .62], [78, 1.30, 104, .66], [47, .78, 50, .7], [29, .46, 92, .74], [17.5, .27, 64, .76], [10.5, .15, 120, .76], [6.4, .085, 42, .72], [3.9, .045, 86, .68]];
const D_ = (Q, w) => w === 'clear' && Q.z ? Q.z : Q.t;
export function look(biome, time, weather) {
  const Q = Object.assign({}, TIME[time]), night = time === 'night', L = { biome, time, weather, flakes: [] }, sea = biome === 'sea';
  const u = { fogD: 1.5e-4, hazeH: .02, hazeT: [1, 1, 1], foam: .45, chop: .62, sss: [.010, .050, .052], deep: [.0045, .024, .047], shal: [.01, .05, .07], glit: .16, sat: 1.05, contrast: 1, ground: [.03, .035, .04], groundK: .3, wet: sea ? .5 : 0, cloudV: .3, fireK: 5.5, smokeFog: .65, vig: .62, star: 0, moon: 0, moonR: .020, starLo: .012, starH: .0, snow: 0, mud: [0, 0, 0, 0], mudH: 1, fall: 1, fallC: [1, 1, 1], space: 0 };
  let cover = 0;                                                         /* 0 맑음 → 1 해가 가려짐 */
  if (weather === 'storm') { Q.sky = 'sky-storm'; Q.k = night ? .30 : 1.15; Q.t = night ? [.62, .82, 1.25] : time === 'dusk' ? [1.25, 1.0, .85] : time === 'dawn' ? [1.12, 1, .95] : [1, 1, 1.02]; cover = .72; u.fogD = sea ? 7e-4 : 1.4e-3; u.foam = .78; u.chop = 1; u.deep = [.010, .024, .030]; u.shal = [.02, .05, .055]; u.sss = [.014, .044, .044]; u.sat = .96; Q.exp *= 1.42; u.cloudV = .5; u.wet = .9; L.rain = 1; L.bolt = 1; }
  if (weather === 'snow') { Q.sky = 'sky-winter'; if (night) { Q.k = .05; Q.t = [.6, .8, 1.3]; } else { Q.k = time === 'day' ? .95 : .78; Q.t = [.97, .99, 1.03]; } cover = .45; u.fogD = sea ? 1.1e-3 : 2.6e-3; u.hazeH = .05; u.snow = .92; u.sat = .95; u.fallC = night ? [.16, .19, .25] : [.66, .70, .76]; L.snow = 1; }
  if (weather === 'fog') { Q.sky = 'sky-overcast'; if (!night) { Q.k = .92; Q.t = time === 'dusk' ? [1.12, .95, .86] : time === 'dawn' ? [1.08, .98, .93] : [1, 1, 1]; } else Q.k = .045; cover = .62; u.fogD = sea ? 3.0e-3 : 5.2e-3; u.hazeH = .16; u.sat = .92; u.foam = .25; u.chop = .4; }
  if (weather === 'sandstorm') { Q.sky = 'sky-overcast'; Q.k = night ? .05 : .95; Q.t = night ? [1.15, .85, .6] : time === 'day' ? [1.28, .92, .56] : [1.35, .82, .44]; cover = .5; u.fogD = 7.2e-3; u.hazeH = .30; u.sat = .98; u.smokeFog = .8; L.sand = 1; }
  if (sea) { L.waves = weather === 'storm' ? ROUGH : weather === 'fog' ? SEA.map(w => [w[0], w[1] * .45, w[2], w[3] * .8]) : SEA; u.ground = [.01, .04, .07]; u.groundK = .25; if (night) { u.deep = [.0012, .0045, .010]; u.shal = [.002, .008, .013]; u.sss = [.001, .004, .005]; u.glit = .5; } if (time === 'dusk' && weather === 'clear') { u.deep = [.006, .016, .030]; u.glit = .30; u.sss = [.03, .035, .022]; } }
  if (biome === 'desert') { u.ground = [.42, .25, .13]; u.groundK = .35; u.mud = [.50, .34, .20, .55]; u.mudH = .55; if (weather === 'clear') { u.fogD = 4.2e-4; u.hazeT = time === 'day' ? [1.03, 1, .94] : [1.06, 1, .92]; } u.sat = 1.03; }
  if (biome === 'plain') { u.ground = [.10, .09, .07]; u.mud = [.13, .11, .085, .6]; u.mudH = .9; if (weather === 'clear') u.fogD = 5.5e-4; }
  if (biome === 'mountain') { u.ground = [.42, .46, .54]; u.groundK = .6; u.snow = Math.max(u.snow, .35); if (time === 'day') { Q.I *= .8; Q.exp *= .92; } if (weather === 'clear') { u.fogD = 1.1e-4; u.hazeT = [.94, .98, 1.05]; } if (weather === 'storm') { L.snow = 1; L.rain = 0; L.bolt = 0; u.fogD = 4.2e-3; u.fallC = night ? [.16, .19, .25] : [.66, .70, .76]; Q.sky = 'sky-winter'; Q.k = night ? .05 : .7; L.gale = 1; } }
  if (biome === 'space') { Object.assign(Q, { sky: 'sky-overcast', k: .0006, az: 250, el: 24, sun: [1, .97, .92], I: 1.65, sunC: [3, 2.8, 2.5], exp: 1, env: .35, moon: 0, star: 1, t: [1, 1, 1], warm: [1, 1, 1] }); cover = 0; u.fogD = 1e-9; u.hazeH = -2; u.space = 1; u.star = 2.6; u.starLo = 1; u.starH = 2; u.ground = [0, 0, 0]; u.groundK = 0; u.vig = .5; u.snow = 0; }
  if (biome === 'library') { Object.assign(Q, { sky: 'sky-overcast', az: 205, el: 33, sun: [.50, .66, 1], I: night ? .9 : 1.9, k: night ? .030 : .16, exp: 1.18, env: 1.5, warm: [1.03, 1, .96] }); cover = 0; u.fogD = 2.2e-3; u.ground = [.020, .012, .007]; u.groundK = .0; u.snow = 0; u.wet = 0; u.vig = .85; if (!night) Q.sun = time === 'day' ? [1, .92, .8] : [1, .66, .4]; }
  if (Q.star && weather === 'clear') { u.star = 1.1; u.moon = 1; u.starLo = .022; } if (night && weather === 'clear' && biome !== 'space') u.cloudV = .15;
  /* 땅 위의 낮은 해: 비스듬한 빛이 너무 어두워지지 않게 조금 올리고 세게 */ if ((biome === 'desert' || biome === 'plain' || biome === 'mountain') && (time === 'dusk' || time === 'dawn')) { Q.el = 15; Q.I *= 1.42; Q.exp *= 1.06; u.hazeT = [1.03, .97, .96]; }
  /* 바닥에서 되비치는 빛은 그 시각의 밝기를 따른다 */ if (!['space', 'library'].includes(biome)) { const g = (night ? .035 : time === 'day' ? 1 : .5) * (1 - cover * .55); u.ground = u.ground.map((v, i) => v * g * (night ? [.7, .9, 1.4][i] : 1)); }
  const a = Q.az * Math.PI / 180, e = Q.el * Math.PI / 180, d = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
  u.skyK = Q.k; u.skyT = Q.t; u.skyZ = D_(Q, weather); u.exp = Q.exp; u.warm = Q.warm; u.sunC = Q.sunC.map(v => v * (1 - cover) * (1 - cover)); u.drift = (SUNU[Q.sky] - (Math.atan2(d[2], d[0]) / (2 * Math.PI) + .5) + 2) % 1;
  L.sky = Q.sky; L.u = u; L.sun = { d, c: Q.sun.map((v, i) => v + ([.92, .96, 1][i] * .8 - v) * cover * .6), I: Q.I * (1 - cover * .62) }; L.env = Q.env * (1 + cover * .25); L.bloom = biome === 'library' ? .5 : night ? .42 : .30; L.wind = weather === 'storm' ? [9, 3.5] : weather === 'sandstorm' ? [11, 2.5] : weather === 'snow' ? [3.2, 1.2] : [2.6, .9];
  return L;
}
