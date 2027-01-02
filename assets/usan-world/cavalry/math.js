// 기병 모듈이 함께 쓰는 작은 셈. 같은 씨앗이면 언제나 같은 값이 나온다(Math.random 을 쓰지 않는다)
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, k) => a + (b - a) * k;
export const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// 셰이더에서 쓰는 값 노이즈
export const NOISE = `float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
