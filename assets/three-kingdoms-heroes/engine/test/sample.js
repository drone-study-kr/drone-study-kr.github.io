// 엔진만으로 만드는 가장 작은 기마전: 두 사람, 8초, 평평한 땅. 작품의 대본과 상관없이 엔진이 도는지 본다
import { film } from '../src/film.js'; import { T } from '../src/index.js'; import { makeSky } from '../src/sky.js'; import { terrain, ridges, grass, stones } from '../src/land.js'; import { mix, ss } from '../src/util.js';
const ground = () => 0, ring = (a, c) => t => [Math.sin(c + t * .9) * 1.6, Math.cos(c + t * .9) * 1.6];
const rider = (id, horse, c, foe, o = {}) => ({ horse, height: 1.9, at: ring(1, c), reach: 1.35, grab: 1.2, breath: [1.2, 1], ready: [34, 40, -.26, 1.12, .24], look: [[0, foe]], shaft: [-1.0, 1.35], ...o });
export const script = a => ({ end: 8, ground, center: () => [0, 0], riders: { [a[0]]: rider(a[0], a[1], 0, a[2]), [a[2]]: rider(a[2], a[3], Math.PI, a[0]) }, clash: [[2, a[0], a[2], 'cut'], [3.6, a[2], a[0], 'heavy'], [5.2, a[0], a[2], 'thrust'], [6.6, a[2], a[0], 'cut']] });
const one = s => ({ ko: s, en: s, ja: s, 'zh-TW': s, 'zh-CN': s });
export const start = ({ base, files, who }) => film({ script: script(who), base, files, views: ['cinematic', who[0], who[2], 'tactical', 'free'], camera: { eye: [5, 7] },
  cuts: ({ ctr, orb, face, duel, V }) => [[0, t => ({ p: orb(ctr(t), .6 + t * .2, 6, 1.9), l: ctr(t).add(V(0, 1.8, 0)), f: 42 })], [3, t => duel(who[0], who[2], t, 4.6, 1.5, 44)], [5, t => face(who[0], t, 1.6, .5, 0, 28)]],
  land: async ({ low, gh }) => { const g = new T.Group(), time = { value: 0 }, L = { gh, time, az: 0 }; g.add(makeSky(), terrain(L, low), ridges(), grass(L, low), stones(L, low)); return { group: g, time }; },
  data: { title: one('sample'), source: one(''), note: one(''), timeNote: one(''), tags: { x: one('') }, scenes: [{ start: 0, end: 8, title: one('1'), text: one(''), type: 'x' }], views: Object.fromEntries(['cinematic', who[0], who[2], 'tactical', 'free'].map(v => [v, one(v)])), ui: { play: one('play'), pause: one('pause'), save: one('save'), seek: one('seek'), heroes: one(''), remove: one('x'), fail: one('fail') } } });
