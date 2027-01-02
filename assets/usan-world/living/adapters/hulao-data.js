// 호로관에 맞춘 값. 땅 높이 식은 three-kingdoms-heroes/src/battle.js 의 gh 와 같다(사람과 말이 서 있는 들판은 깎지 않는다)
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ground = (x, z) => .16 * Math.sin(x * .11 + 1.3) * Math.cos(z * .09) + .09 * Math.sin(x * .23 + z * .17) + ss(58, 150, Math.abs(x)) * (30 + 9 * Math.sin(z * .045 + x * .01) + 6 * Math.sin(x * .09 + z * .03) + 3.2 * Math.abs(Math.sin(x * .17 + z * .11)) + 1.6 * Math.abs(Math.sin(z * .31 - x * .13)));
export const WIND = { dir: [-.55, .30], speed: 3.6, gust: .68 };      // 작품이 망토와 먼지에 쓰는 바람과 같은 쪽
export const LAND = { keep: (x, z) => Math.abs(x) < 58, sand: [-.1, 6], sandAmount: .5, moss: [1, 34], mossAmount: .8, thick: 2.9, rock: 1, near: 110, grit: 1.35, carve: 1, colors: { light: [.37, .222, .115], dark: [.088, .054, .034], sand: [.45, .295, .16], moss: [.066, .078, .026] } };
export const RIDGE = [{ color: [.060, .050, .066], crest: 1 }, { color: [.100, .092, .128], crest: 1 }];
export const AIR = { range: [5, 40, 125, 420], amount: [.045, .22, .62], height: [3, 6.5, 27], color: [[.70, .43, .23], [.82, .52, .30], [.66, .475, .40]], glow: [.72, .34, .11], drift: .7 };
// 불티: 두 군대의 모닥불 줄과 들판 위로 넓게 흩어진다. 한곳에 뭉치지 않게 반지름을 크게 둔다
export const MOTES = { box: 48, dust: [.46, .29, .165], lit: [1.25, .76, .37], share: { haze: .15, sand: .65, ember: .20 }, fires: [{ at: [10, .3, 8], r: 11 }, { at: [18, .3, -12], r: 10 }, { at: [-4, .3, 26], r: 10 }, { at: [30, .3, 30], r: 9 }, { at: [-20, .5, -80], r: 7 }, { at: [20, .5, -80], r: 7 }] };
