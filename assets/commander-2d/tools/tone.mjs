// 뮤트 톤: 선명한 색을 assets/theme-map.json 의 시그니처 6색 쪽으로 가라앉힌다(다크 아틀라스 · 박물관 앤틱)
//   node assets/commander-2d/tools/tone.mjs '#c8242f' '#2b4fa8'     새 색을 더할 때 이 값으로 바꿔 적는다
// 원본(roster.src · pins.src · parts.js · commander-2d.js)에는 이미 가라앉힌 색이 적혀 있다. build.mjs 가 ok() 로 화사한 색이 섞이지 않았는지 본다
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
export function lch(h) { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b), A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s; return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360]; }
function raw(L, C, H) { const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; }
export function hex(L, C, H) { let c = C, q = raw(L, c, H); while (c > .001 && q.some(v => v < -.0005 || v > 1.0005)) q = raw(L, c *= .97, H); return '#' + q.map(v => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join(''); }
export const dE = (a, b) => { const [l, c, h] = lch(a), [L, C, H] = lch(b), r = Math.PI / 180; return 100 * Math.hypot(l - L, c * Math.cos(h * r) - C * Math.cos(H * r), c * Math.sin(h * r) - C * Math.sin(H * r)); };
export const SIG = [...new Map(Object.values(JSON.parse(fs.readFileSync(ROOT + '/assets/theme-map.json', 'utf8')).categories).map(c => [c.clip, c.color]))].map(([k, c]) => [k, c, lch(c)]);
const gap = (a, b) => ((b - a + 540) % 360) - 180;
const S = Object.fromEntries(SIG.map(s => [s[0], s[2]]));
// 색 갈래마다 데려갈 색상, 끌어당기는 세기, 채도 위쪽 끝(시그니처 색의 채도), 밝기 보정
const FAM = [[[0, 38], S.burgundy[2] - 4, .5, S.burgundy[1] * 1.04, -.035], [[38, 72], S.gold[2], .25, S.gold[1] * .8, -.01], [[72, 112], S.gold[2], .5, S.gold[1] * .84, -.01], [[112, 180], S.teal[2] - 22, .42, S.teal[1] * 1.0, -.035], [[180, 222], S.teal[2], .5, S.teal[1] * 1.06, -.03], [[222, 285], S.navy[2] - 4, .55, S.navy[1] * 1.12, -.02], [[285, 345], S.purple[2], .4, S.purple[1] * 1.1, -.02], [[345, 361], S.burgundy[2] - 4, .5, S.burgundy[1] * 1.0, -.03]];
export const LMAX = .87;
const fam = H => FAM.find(f => H >= f[0][0] && H < f[0][1]);
export function tone(h) {
  const [L, C, H] = lch(h); if (L > .86 && C < .06) return hex(.5 + (L - .5) * .81, .036, 88);     // 흰색은 아이보리
  const [, to, pull, cap, dl] = fam(H), k = Math.min(1, C / .06), l = L > .5 ? .5 + (L - .5) * .76 : .5 - (.5 - L) * .95; // 밝은 쪽을 내리고 어두운 쪽은 조금만 든다
  return hex(l + dl * k, Math.min(cap, C * .6), (H + gap(H, to) * pull * k + 360) % 360);         // 회색과 살갗은 거의 그대로
}
export const ok = h => { const [L, C, H] = lch(h); return L <= LMAX && (C < .035 || C <= Math.max(fam(H)[3], fam((H + 352) % 360)[3], fam((H + 8) % 360)[3]) + .004); };
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) for (const c of process.argv.slice(2)) console.log(c, '→', tone(c.toLowerCase()));
