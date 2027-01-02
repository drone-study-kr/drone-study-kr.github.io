// 바람 하나. 먼지·불티·풀·깃발·해무가 모두 이 식을 읽는다. 화면(셰이더)과 셈(JS)이 같은 수를 쓴다.
// 속도는 시각과 자리만으로 정해지고 이동 거리는 적분한 식으로 바로 구한다: 되감거나 건너뛰어도 같은 그림이다.
//   s(ξ, t) = U · (1 + G · Σ aᵢ sin(kᵢξ − wᵢt + φᵢ)),   ξ = 바람 방향으로 잰 자리(m)
export const WAVES = [[.045, .9, 0, .45], [.11, 1.9, 1.3, .25], [.31, 1.35, 2, .30]];   // [k, w, φ, a]. a 의 합은 1
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Wind {
  // dir [x, z], speed m/s, gust 0~0.9(돌풍의 세기)
  constructor({ dir = [1, 0], speed = 3, gust = .6 } = {}) { this.set({ dir, speed, gust }); }
  set({ dir, speed, gust } = {}) {
    if (dir) { const l = Math.hypot(dir[0], dir[1]) || 1; this.x = dir[0] / l; this.z = dir[1] / l; }
    if (speed != null) this.speed = Math.max(0, speed);
    if (gust != null) this.gust = clamp(gust, 0, .9);      // 0.9 를 넘으면 바람이 거꾸로 불 수 있다
    return this;
  }
  along(x, z) { return x * this.x + z * this.z; }
  // 그 자리, 그 시각의 빠르기(m/s)
  at(x, z, t) { const q = this.along(x, z); let g = 0; for (const [k, w, p, a] of WAVES) g += a * Math.sin(k * q - w * t + p); return this.speed * (1 + this.gust * g); }
  // t0 에서 t1 까지 그 자리를 지나간 바람의 길이(m)
  run(x, z, t0, t1) { const q = this.along(x, z); let g = 0; for (const [k, w, p, a] of WAVES) { const c = k * q + p; g += a * (Math.cos(c - w * t1) - Math.cos(c - w * t0)) / w; } return this.speed * (t1 - t0 + this.gust * g); }
}

/* 바람에 실린 알갱이 하나. 먼지·모래·불티가 값만 다른 같은 식을 쓴다.
   drag 공기에 붙들리는 빠르기(1/s), couple 바람을 따라가는 몫, fall 가라앉는 속도(m/s), rise·cool 뜨거울 때 떠오르는 속도와 식는 시간(s)
   돌려주는 것은 태어난 자리에서 잰 [x, y, z] */
export const KINDS = {
  haze:  { drag: 4.0, couple: .55, fall: .00, rise: 0,    cool: 1 },
  sand:  { drag: 7.0, couple: 1.3, fall: .00, rise: 0,    cool: 1 },
  ember: { drag: 2.2, couple: .62, fall: .55, rise: 2.35, cool: 2.1 },
};
export function carry(wind, kind, x, z, t0, age, v0 = [0, 0, 0]) {
  const k = KINDS[kind], e = (1 - Math.exp(-k.drag * age)) / k.drag, s = wind.run(x, z, t0, t0 + age) * k.couple, s0 = wind.at(x, z, t0) * k.couple;
  return [wind.x * (s - s0 * e) + v0[0] * e, k.rise * k.cool * (1 - Math.exp(-age / k.cool)) - k.fall * age + v0[1] * e, wind.z * (s - s0 * e) + v0[2] * e];
}

const n = v => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.'; };
// uniform vec4 livWind = (방향 x, 방향 z, 빠르기, 돌풍)
export const WIND_GLSL = `uniform vec4 livWind;uniform float livT;
float livGust(float q,float t){return livWind.z*(1.+livWind.w*(${WAVES.map(([k, w, p, a]) => `${n(a)}*sin(${n(k)}*q-${n(w)}*t+${n(p)})`).join('+')}));}
float livRun(float q,float a,float b){return livWind.z*(b-a+livWind.w*(${WAVES.map(([k, w, p, a]) => `${n(a / w)}*(cos(${n(k)}*q+${n(p)}-${n(w)}*b)-cos(${n(k)}*q+${n(p)}-${n(w)}*a))`).join('+')}));}`;
