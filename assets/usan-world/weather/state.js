// 날씨의 셈. 계절·시각·날씨를 기온과 내리는 양으로 바꾸고, 쌓이고 녹고 젖고 마르는 양을 구한다. 화면과 three.js 를 모른다.
// 입력이 그대로인 동안의 변화를 닫힌 식으로 푼다: 10초를 한 번에 넘기든 600장으로 나눠 넘기든 같은 값이다.
export const KINDS = ['clear', 'rain', 'snow', 'sand'];
// 계절 0 봄 · 1 여름 · 2 가을 · 3 겨울(사이 값은 이어진다). temp 하루 평균 기온 ℃, sun 한낮 해의 높이(°), day 낮의 길이(시간)
const YEAR = [{ temp: 11, sun: 55, day: 12.8 }, { temp: 25, sun: 74, day: 14.6 }, { temp: 13, sun: 46, day: 11.2 }, { temp: -3, sun: 30, day: 9.6 }];
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function season(s) { s = ((s % 4) + 4) % 4; const i = Math.floor(s), t = s - i, a = YEAR[i], b = YEAR[(i + 1) % 4], o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; }

/* 가득 쌓이는 데 걸리는 시간(초). 작품의 시계 기준이라 실제보다 훨씬 빠르다. pace 로 통째로 늘리고 줄인다 */
export const PACE = { snow: 26, sand: 24, melt: .0038, wetIn: .55, dryIn: .045, poolIn: .10, poolOut: .035 };
/* 조작값 → 그 순간의 날씨. hour 0~24, season 0~4, kind, amount 0~1. temp 을 주면 셈한 기온 대신 쓴다 */
export function climate({ hour = 12, season: s = 0, kind = 'clear', amount = 1, temp = null, wind = null } = {}) {
  if (!KINDS.includes(kind)) throw new Error('weather: 없는 날씨 ' + kind);
  const y = season(s), a = cl(amount), base = y.temp + 5 * Math.sin((hour - 9) / 24 * 2 * Math.PI);
  // 눈이 내리는 동안에는 영하로, 모래바람에는 더 덥게, 비에는 조금 서늘하게
  const T = temp != null ? temp : kind === 'snow' ? Math.min(base, -1) : kind === 'rain' ? Math.max(1, base - 3) : kind === 'sand' ? base + 6 : base;
  const blow = { clear: [2.6, .5], rain: [3 + 6.5 * a, .6], snow: [2.5 + 10 * a * a, .7], sand: [5 + 9 * a, .68] }[kind];
  return { hour, season: s, kind, amount: a, temp: T, rain: kind === 'rain' ? a : 0, snow: kind === 'snow' ? a : 0, sand: kind === 'sand' ? a : 0, cloud: { clear: .12, rain: .55 + .4 * a, snow: .55 + .4 * a, sand: .35 + .35 * a }[kind], speed: wind != null ? wind : blow[0], gust: blow[1] };
}
// 쌓인 것 한 벌. snow·sand 0~1, wet 젖은 정도, pool 고인 물, melt 녹고 있는 정도
export const bare = () => ({ snow: 0, sand: 0, wet: 0, pool: 0, melt: 0 });
const rates = (c, snowy) => {
  const melt = c.snow > 0 && c.temp < 1 ? 0 : Math.max(0, c.temp) * PACE.melt + c.rain * .05, thaw = snowy && melt > 0 ? cl(melt * 14) : 0, wetTo = Math.max(c.rain > 0 ? .35 + .65 * c.rain : 0, thaw * .8, c.snow * .12);
  return { snow: c.snow / PACE.snow - melt, sand: c.sand / PACE.sand - c.rain * .11 - (c.kind === 'clear' ? .006 : 0) - c.snow * .01, wetTo, poolTo: Math.max(c.rain * 1.0, thaw * .45), thaw, dry: PACE.dryIn * (1 + Math.max(0, c.temp) / 18 + c.speed / 12) };
};
/* c 가 그대로일 때 dt 초 뒤의 모습. 눈이 다 녹는 순간에는 젖는 식이 달라지므로 거기서 한 번 끊는다 */
export function advance(s, c, dt, pace = 1) {
  let o = { ...s }, left = dt * pace; if (!(left > 0)) { o.melt = rates(c, o.snow > 1e-6).thaw; return o; }
  for (let guard = 0; left > 1e-9 && guard < 3; guard++) {
    const r = rates(c, o.snow > 1e-9), zero = r.snow < 0 && o.snow > 1e-9 ? o.snow / -r.snow : Infinity, h = Math.min(left, zero), to = (v, goal, up, down) => goal + (v - goal) * Math.exp(-(goal > v ? up : down) * h);
    o = { snow: h === zero ? 0 : cl(o.snow + r.snow * h), sand: cl(o.sand + r.sand * h), wet: to(o.wet, r.wetTo, PACE.wetIn, r.dry), pool: to(o.pool, r.poolTo, PACE.poolIn, PACE.poolOut), melt: r.thaw }; left -= h;
  }
  return o;
}
/* ═ 하늘과 빛 ═ 색은 선형 RGB */
const c3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), SKY = {
  night: { top: [.006, .011, .028], low: [.020, .030, .055], key: [.34, .46, .78], k: .55, fill: .42 },
  dawn:  { top: [.085, .125, .26],  low: [.78, .40, .22],    key: [1, .56, .28],   k: 2.6, fill: .95 },
  day:   { top: [.105, .25, .56],   low: [.52, .66, .82],    key: [1, .93, .82],   k: 4.1, fill: 1.55 } };
export function light({ hour, season: s, cloud = 0, rain = 0, snow = 0, sand = 0 }) {
  const y = season(s), rise = 12 - y.day / 2, u = (hour - rise) / y.day, up = Math.sin(Math.PI * u) * (u > -.5 && u < 1.5 ? 1 : 0), alt = (u >= 0 && u <= 1 ? up : -Math.abs(up) - .02) * y.sun, az = mix(-95, 95, cl(u, -.2, 1.2));      // 동쪽에서 남쪽을 지나 서쪽으로
  const day = ss(-3, 20, alt), dusk = ss(-9, -1, alt) * (1 - ss(5, 24, alt)), N = SKY.night, D = SKY.day, W = SKY.dawn, pick = k => Array.isArray(N[k]) ? c3(c3(N[k], D[k], day), W[k], dusk * .85) : mix(mix(N[k], D[k], day), W[k], dusk * .85);
  const moon = alt < -3, A = (moon ? 38 : Math.max(4, alt)) * Math.PI / 180, B = (moon ? 40 : az) * Math.PI / 180, lum = mix(.030, 1, day) + dusk * .16;
  const storm = cl(cloud * 1.1), sum = rain + snow + sand || 1, grey = [.36, .40, .45].map(v => v * lum), veil = [0, 1, 2].map(i => (snow * [.60, .66, .74][i] + sand * [.66, .40, .17][i] + rain * [.27, .31, .35][i]) / sum * lum), heavy = Math.max(rain, snow, sand), dusty = sand / sum;      // 날씨가 바뀌는 동안에는 섞인다
  const top = c3(c3(pick('top'), grey, storm * .92), veil, heavy * mix(.35, .95, dusty)), low = c3(c3(pick('low'), grey.map(v => v * 1.25), storm * .88), veil, cl(heavy * mix(.85, 1.2, dusty)));
  return { sun: [Math.cos(A) * Math.sin(B), Math.sin(A), Math.cos(A) * Math.cos(B)], alt, moon, night: 1 - day, top, low, key: c3(pick('key'), c3([.86, .92, 1], [1, .62, .30], dusty), Math.max(storm * .6, heavy * .5)), keyPower: pick('k') * (1 - .82 * storm) * (1 - .45 * heavy), fill: pick('fill') * mix(1, 1.18, storm), disc: 1 - ss(.25, .75, storm),
    fog: low.map((v, i) => mix(v, top[i], .12)), far: mix(mix(900, 420, storm), (snow * 62 + sand * 80 + rain * 210) / sum, ss(0, 1, heavy)) };
}
// 풀과 잎의 빛깔(곱하는 값): 봄 연두 · 여름 짙은 초록 · 가을 누런빛 · 겨울 마른 풀
const LEAF = [[.86, 1.12, .52], [.52, .86, .36], [1.50, .88, .28], [1.18, .92, .56]];
export function leaf(s) { s = ((s % 4) + 4) % 4; const i = Math.floor(s); return c3(LEAF[i], LEAF[(i + 1) % 4], ss(.25, .75, s - i)); }

/* ═ 흐름 ═ 눈앞의 날씨는 갑자기 바뀌지 않고 1초 남짓에 걸쳐 따라간다. 바람이 지나간 길이(run)와 밀려간 자리(go)도 함께 적분해 둔다 */
const SOFT = 1.1, FIELDS = ['rain', 'snow', 'sand', 'cloud', 'speed', 'gust', 'dx', 'dz'];
const aim = (c, dir) => ({ rain: c.rain, snow: c.snow, sand: c.sand, cloud: c.cloud, speed: c.speed, gust: c.gust, dx: Math.sin(dir), dz: Math.cos(dir) });
export const begin = (c, dir = .9, cover = bare()) => ({ cover: { ...cover }, see: aim(c, dir), run: 0, gx: 0, gz: 0 });
export function forward(s, c, dt, { pace = 1, dir = .9 } = {}) {
  if (!(dt > 0)) return { ...s, cover: advance(s.cover, c, 0, pace) };
  const g = aim(c, dir), k = Math.exp(-SOFT * dt), see = {}, way = g.speed * dt + (s.see.speed - g.speed) * (1 - k) / SOFT; for (const f of FIELDS) see[f] = g[f] + (s.see[f] - g[f]) * k;
  return { cover: advance(s.cover, c, dt, pace), see, run: s.run + way, gx: s.gx + way * g.dx, gz: s.gz + way * g.dz };
}

/* 작품의 일정표. keys = [{ t, hour, season, kind, amount, dir }] 를 시각 차례로 적는다. 날씨는 다음 줄까지 이어지고, 시각과 계절은 다음 줄로 고르게 흘러간다.
   at(t) 는 처음부터 접어 구하므로 연표를 아무 데로나 옮겨도 늘 같은 눈이 쌓여 있고 깃발의 모양도 같다 */
export class Schedule {
  constructor(keys, { start = bare(), pace = 1 } = {}) {
    if (!keys || !keys.length) throw new Error('weather: 일정표가 비었습니다');
    this.keys = [...keys].sort((a, b) => a.t - b.t); this.pace = pace; let s = null;
    this.memo = this.keys.map((k, i) => { const c = climate(k), dir = k.dir == null ? .9 : k.dir, p = this.memo0; s = i ? forward(s, p.c, k.t - p.t, { pace, dir: p.dir }) : begin(c, dir, start); return this.memo0 = { t: k.t, s, c, dir, k }; });
  }
  at(t) {
    let i = 0; while (i + 1 < this.memo.length && this.memo[i + 1].t <= t) i++; const m = this.memo[i], x = this.keys[i + 1], f = x ? cl((t - m.t) / (x.t - m.t)) : 0;
    return { climate: m.c, hour: x ? mix(m.c.hour, x.hour == null ? m.c.hour : x.hour, f) : m.c.hour, season: x ? mix(m.c.season, x.season == null ? m.c.season : x.season, f) : m.c.season, ...forward(m.s, m.c, Math.max(0, t - m.t), { pace: this.pace, dir: m.dir }) };
  }
}

