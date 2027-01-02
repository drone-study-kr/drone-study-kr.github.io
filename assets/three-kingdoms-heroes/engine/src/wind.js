// 바람장 하나: 수염, 망토, 깃발, 말갈기, 흙먼지가 모두 이 값을 읽는다. 무게와 관성의 차이는 저마다의 뻣뻣함과 저항이 만든다.
export const WIND = { x: -.55, z: .30 };
export const gust = (x, z, t) => { const a = x * .045 - t * .9, b = z * .05 + t * .35; return .62 + .30 * Math.sin(a + 1.7 * Math.sin(b * .7)) + .22 * Math.sin(a * 2.7 + b * 1.9 + 1.3) + .10 * Math.sin(a * 6.1 - b * 3.3 + t * 1.1); };
export const windAt = (x, z, t, o) => { const g = gust(x, z, t), s = .28 * Math.sin(x * .03 - z * .05 + t * .5); o.x = (WIND.x - WIND.z * s) * g; o.z = (WIND.z + WIND.x * s) * g; return o; };
export const WIND_GLSL = `float gustAt(vec2 p, float t){ float a = p.x * .045 - t * .9, b = p.y * .05 + t * .35; return .62 + .30 * sin(a + 1.7 * sin(b * .7)) + .22 * sin(a * 2.7 + b * 1.9 + 1.3) + .10 * sin(a * 6.1 - b * 3.3 + t * 1.1); }`;
