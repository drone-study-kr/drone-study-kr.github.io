/* 공용 인물 생성기 · 씨앗 → 인물 한 명의 모든 값. 같은 씨앗은 언제나 같은 사람이다 */
import { rng, clamp } from './math.js';
export const FACES = ['round', 'angular', 'long'];
export const TONES = ['#e6c2aa', '#d9ae92', '#c99a7b', '#b58566', '#a27459', '#835b45', '#624133', '#452e26'];      /* 피부 8단계 */
export const EYES = ['almond', 'round', 'mono', 'deep', 'hooded', 'downturned'];                                       /* 눈매 6 */
export const BROWS = ['straight', 'arched', 'bushy', 'thin', 'angled', 'sparse'];                                       /* 눈썹 6 */
export const NOSES = ['straight', 'aquiline', 'broad', 'button'];                                                       /* 코 4 */
export const BEARDS = ['none', 'stubble', 'mustache', 'goatee', 'full', 'long'];                                       /* 수염 6 */
export const HAIRS = ['shaved', 'crop', 'curly', 'parted', 'slick', 'topknot', 'braids', 'long'];                       /* 머리 8 */
export const EXPRESSIONS = ['calm', 'focus', 'shout', 'weary'];                                                         /* 평온·집중·함성·피로 */
export const PRESETS = {
  'rome-soldier':    { ko: '로마 병사', props: ['spear', 'sword', 'spear'], tones: { 1: 2, 2: 4, 3: 4, 4: 2, 5: 1, 6: .5 }, hair: { crop: 6, curly: 4, shaved: 1 }, beard: { none: 4, stubble: 4, full: 1.5, mustache: .1 }, f: 0, age: [19, 44] },
  'rome-citizen':    { ko: '로마 시민', props: ['scroll', 'scroll', 'lantern', 'none'], tones: { 1: 3, 2: 4, 3: 3, 4: 2, 5: 1, 6: .5 }, hair: { crop: 4, curly: 5, slick: 2, shaved: 1 }, fhair: { topknot: 5, long: 1 }, beard: { none: 5, stubble: 2, full: 2, goatee: .6 }, f: .4, age: [22, 66] },
  'mongol-cavalry':  { ko: '몽골 기병', props: ['bow', 'sabre', 'lance'], tones: { 2: 3, 3: 5, 4: 4, 1: 1 }, hair: { braids: 1 }, beard: { none: 2, mustache: 4, goatee: 4, stubble: 1, long: .5 }, f: 0, age: [20, 52], ea: 1 },
  'joseon-soldier':  { ko: '조선 병사', props: ['trident', 'hwando', 'crossbow', 'lantern'], tones: { 1: 3, 2: 5, 3: 4 }, hair: { topknot: 1 }, beard: { none: 2, mustache: 3, goatee: 4, long: 1, stubble: 1 }, f: 0, age: [19, 50], ea: 1 },
  'joseon-merchant': { ko: '조선 상인', props: ['staff', 'scroll', 'lantern'], tones: { 1: 2, 2: 5, 3: 5, 4: 1 }, hair: { topknot: 1 }, beard: { none: 1, mustache: 3, goatee: 5, long: 2 }, f: 0, age: [22, 62], ea: 1 },
  'egypt-worker':    { ko: '이집트 일꾼', props: ['mallet', 'oar', 'mallet', 'staff'], tones: { 3: 2, 4: 5, 5: 5, 6: 3, 7: 1 }, hair: { shaved: 3, crop: 4, curly: 3 }, beard: { none: 5, stubble: 3, goatee: 1, mustache: 1 }, f: 0, age: [18, 50] },
  'egypt-priest':    { ko: '이집트 제사장', props: ['lantern', 'scroll', 'staff'], tones: { 3: 2, 4: 5, 5: 5, 6: 2 }, hair: { shaved: 1 }, beard: { none: 1 }, f: 0, age: [30, 66] },
  'modern-soldier':  { ko: '근대 군인', props: ['rifle', 'rifle', 'rifle', 'lantern'], tones: { 0: 3, 1: 4, 2: 3, 3: 1.5, 4: 1, 5: 1, 6: 1, 7: .6 }, hair: { crop: 5, parted: 4, slick: 3, curly: 1 }, beard: { none: 4, stubble: 4, mustache: 3 }, f: 0, age: [18, 42] },
  'modern-sailor':   { ko: '근대 선원', props: ['oar', 'lantern', 'none'], tones: { 0: 3, 1: 4, 2: 3, 3: 2, 4: 1, 5: 1, 6: 1, 7: .6 }, hair: { crop: 4, parted: 4, curly: 3, slick: 2 }, beard: { none: 2, stubble: 3, full: 4, mustache: 1, goatee: 1 }, f: 0, age: [18, 58] },
  'carthage-soldier':{ ko: '카르타고 병사', props: ['spear', 'spear', 'sword'], tones: { 2: 2, 3: 4, 4: 4, 5: 3, 6: 1 }, hair: { curly: 5, crop: 4, shaved: .6 }, beard: { none: 1, stubble: 3, full: 4, goatee: 1.5, long: .8 }, f: 0, age: [18, 50] },
  'explorer':        { ko: '현대 탐험가', props: ['pole', 'scroll', 'lantern'], tones: { 0: 2, 1: 3, 2: 3, 3: 2, 4: 2, 5: 1.5, 6: 1.5, 7: 1 }, hair: { crop: 3, parted: 4, curly: 3, slick: 1, long: 1, shaved: .5 }, fhair: { long: 4, topknot: 4, crop: 1, curly: 1 }, beard: { none: 2, stubble: 4, full: 3, goatee: .5 }, f: .45, age: [21, 60] }
};
export const ROLES = Object.keys(PRESETS);
const clear = o => Object.keys(o).forEach(k => o[k] === undefined && delete o[k]);
export function makeDNA(seed, opt) {
  opt = Object.assign({}, opt); clear(opt); const R = t => rng(seed, t), role = opt.role || R('role').pick(ROLES), P = PRESETS[role], d = { seed, role };
  d.sex = opt.sex || (R('sex').b(P.f) ? 'f' : 'm'); const f = d.sex === 'f'; let r = R('age'); d.age = opt.age || Math.round(r.f(P.age[0], P.age[1])); const old = clamp((d.age - 30) / 35, 0, 1);
  r = R('body'); d.height = opt.height || clamp(1 + r.g(.038) - (f ? .03 : 0), .92, 1.08); d.shoulder = opt.shoulder || clamp(1 + r.g(.04) - (f ? .035 : 0), .92, 1.08); d.build = clamp(r.g(.5), -1, 1); d.limb = r.s(.03); d.posture = r.s(1);
  r = R('face'); d.face = opt.face || r.pick(FACES); d.tone = opt.tone !== undefined ? opt.tone : +r.w(P.tones); d.toneMix = r.s(.5); d.ruddy = r.f(.2, 1);
  r = R('eye'); d.eye = opt.eye || r.w(P.ea ? { mono: 4, hooded: 3, almond: 2.5, downturned: 2, round: .8, deep: .3 } : { almond: 3, round: 2.5, deep: 3, hooded: 2.5, downturned: 2, mono: .4 });
  d.iris = opt.iris || (d.tone > 3 || P.ea ? r.pick(['#3a2114', '#2c1a10', '#4a2c18']) : r.pick(['#3f2616', '#5a3a1e', '#54704f', '#5b7f96', '#6c6a3a', '#48301c', '#3a2114']));
  r = R('brow'); d.brow = opt.brow || r.w(f ? { arched: 4, thin: 4, straight: 2, angled: 1, sparse: 1, bushy: .3 } : { straight: 3, arched: 1.5, bushy: 3, thin: 1, angled: 3, sparse: 1.5 });
  r = R('nose'); d.nose = opt.nose || r.w(P.ea ? { straight: 3, broad: 3, button: 2.5, aquiline: 1 } : d.tone > 4 ? { broad: 4, straight: 2.5, aquiline: 1.5, button: 1.5 } : { straight: 3, aquiline: 3, broad: 1.5, button: 1.8 });
  r = R('beard'); d.beard = f ? 'none' : opt.beard || r.w(P.beard); if (d.age < 22 && /full|long/.test(d.beard)) d.beard = 'stubble';
  r = R('hair'); d.hair = opt.hair || r.w(f && P.fhair ? P.fhair : P.hair); const grey = Math.max(0, Math.pow(old, 1.3) * 1.3 - r() * .6);
  d.hairColor = opt.hairColor || (P.ea || d.tone > 3 ? r.pick(['#15100d', '#1b1310', '#221712']) : r.pick(['#1e1410', '#2c1c13', '#3f2918', '#5c3c20', '#7c5a30', '#8a4a22', '#241a15', '#a37d48'])); d.grey = clamp(grey, 0, .9);
  r = R('expr'); d.expr = opt.expr || r.w({ calm: 5, focus: 3, weary: 1.5, shout: .3 });
  /* 연속값: 같은 종류를 골라도 얼굴이 다르다 */
  r = R('shape'); d.g = { faceW: r.g(.45), faceL: r.g(.5), jawW: r.g(.5), chinW: r.g(.5), chinZ: r.g(.5), cheek: r.g(.5), browR: r.g(.5), fore: r.g(.5), eyeX: r.g(.5), eyeS: r.g(.5), eyeY: r.g(.5), eyeT: r.g(.5), noseL: r.g(.5), noseZ: r.g(.5), noseW: r.g(.5), bridge: r.g(.5), mouthW: r.g(.5), mouthY: r.g(.5), lip: r.g(.5), lipR: r.g(.5), ear: r.g(.5), earOut: r.g(.5), neck: r.g(.5), fat: r.g(.5), as1: r.s(1), as2: r.s(1), as3: r.s(1), hl: r.g(.5) };
  r = R('mark'); d.marks = { freckle: r() < .22 ? r() : 0, mole: r() < .35 ? [r.s(5), r.f(-8, 5)] : null, scar: !f && r() < (/soldier|cavalry|sailor/.test(role) ? .28 : .07) ? [r.i(3), r.s(1)] : null, dirt: /worker|soldier|cavalry/.test(role) ? r() : 0 };
  r = R('hand'); d.hand = { size: clamp(1 + r.g(.03) - (f ? .07 : 0), .88, 1.08), fat: clamp(r.g(.4) + d.build * .3 - (f ? .5 : 0), -1, 1), variant: r.i(3) };
  r = R('cloth'); d.cloth = { hue: r(), val: r.s(1), wear: r(), a: r(), b: r(), c: r(), d: r() };
  r = R('prop'); d.prop = opt.prop || r.pick(P.props); d.bare = !!opt.bare; d.handL = opt.handL || null; d.handR = opt.handR || null; d.lean = r.s(1); d.turn = r.s(1); d.stance = r(); d.old = old;
  /* 계급: 병졸이 대부분이고 지휘자는 드물다 */
  r = R('rank'); const RK = { 'rome-soldier': { legionary: 10, optio: 1.2, centurion: .9 }, 'carthage-soldier': { private: 11, officer: .9 }, 'mongol-cavalry': { trooper: 9, mingghan: 1.3, tumen: .5 }, 'joseon-soldier': { private: 8, armored: 2.4, officer: .9 }, 'modern-soldier': { private: 9, sergeant: 1.8, officer: .9, medic: 1.1 } }[role]; d.rank = opt.rank || (RK ? r.w(RK) : null); d.leader = /centurion|tumen|officer/.test(d.rank || ''); d.sub = /optio|mingghan|sergeant|armored/.test(d.rank || '');
  if (!opt.prop) { if (d.rank === 'centurion') d.prop = r.pick(['vitis', 'sword']); if (d.rank === 'tumen') d.prop = 'sabre'; if (role === 'joseon-soldier' && d.leader) d.prop = 'hwando'; if (role === 'modern-soldier' && (d.leader || d.rank === 'medic')) d.prop = d.leader ? 'scroll' : 'none'; }
  d.era = opt.era || (role === 'modern-soldier' ? 'ww2' : ''); d.emblem = opt.emblem === undefined ? r.i(4) : opt.emblem; d.accent = R('accent').pick(['#c2562c', '#2f6d80', '#b98a2c', '#5a7a4a', '#8a3a4a']);
  /* 낡음: 사람마다 다른 바탕값. 화면의 세기 슬라이더가 여기에 곱해진다 */
  r = R('weather'); const fld = /soldier|cavalry/.test(role) ? 1 : /worker|sailor|explorer/.test(role) ? .8 : .45; d.weather = { mud: fld * r.f(.35, 1), soot: (/modern-soldier|rome-soldier|joseon-soldier|cavalry/.test(role) ? 1 : .35) * r.f(.1, 1), wet: (/sailor/.test(role) ? 1 : .7) * Math.pow(r(), 1.5) * (r.b(.6) ? 1 : .2), wear: fld * r.f(.3, 1) * (d.leader ? .6 : 1) }; d.wseed = R('ws').f(0, 9);
  /* 움직임의 버릇 */
  r = R('motion'); d.motion = { speed: 1 + r.s(.25), delay: r.f(0, 2.4), courage: clamp(.5 + r.g(.22) + (d.leader ? .25 : 0), .05, .98), breath: r.f(.82, 1.22), look: r.f(.5, 1.5), lean: r.s(1), stride: r.f(.92, 1.08), bob: r.f(.8, 1.25), width: r.f(.85, 1.25), arm: r.f(.75, 1.25), side: r.pick([1, -1]), phase: r(), a: r(), b: r() };
  return d;
}
/* 두 사람이 얼마나 다른가(0 = 쌍둥이). 얼굴에서 눈에 띄는 항목의 무게를 더 준다 */
export function distance(a, b) {
  let s = 0; for (const [k, w] of [['face', 1.2], ['eye', 1], ['brow', .9], ['nose', 1.2], ['beard', 1.6], ['hair', 1], ['expr', .5]]) if (a[k] !== b[k]) s += w; s += Math.min(1.2, Math.abs(a.tone - b.tone) * .5);
  let q = 0, n = 0; for (const k in a.g) { q += (a.g[k] - b.g[k]) ** 2; n++; } s += Math.sqrt(q / n) * 1.2; s += Math.abs(a.height - b.height) * 8 + Math.abs(a.shoulder - b.shoulder) * 6 + Math.abs(a.age - b.age) * .02; return s;
}
/* 부대 뽑기: 앞서 뽑은 near 명과 min 이상 다를 때까지 다시 뽑는다 */
export function squad(n, seed, opt, near, min) {
  const out = []; near = near || 12; min = min === undefined ? 3.2 : min;
  for (let k = 0; k < n; k++) { let best = null, bd = -1; for (let t = 0; t < 24; t++) { const o = typeof opt === 'function' ? opt(k) : opt, d = makeDNA(seed + '/' + k + (t ? '.' + t : ''), o); let m = 99; for (let j = Math.max(0, out.length - near); j < out.length; j++) m = Math.min(m, distance(d, out[j])); if (m > bd) { bd = m; best = d; } if (m >= min) break; } out.push(best); } return out;
}
