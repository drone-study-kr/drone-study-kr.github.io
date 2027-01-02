// 호로관 삼영전여포의 대본. 누가 언제 어디로 달리고, 어느 순간에 무기가 맞닿는가. 꼴은 engine/README.md 의 '기마전 대본'
import { V, cl, ss, mix, spline } from '../engine/src/util.js';
const PI = Math.PI;
// 도는 바퀴("주마등처럼 에워싸고"): 중심, 반지름, 여포의 방향각
const C = spline([[17, 1.6, 2.0], [18, 1.6, 2.0], [26, -1, 5], [33, 2, 6], [42, 0, 8], [48, -2, 6], [56.6, 0, 5], [61, 0, 5]]), Rw = spline([[17, 1.62], [18, 1.60], [30.5, 1.60], [33.2, 1.86], [45, 1.86], [47.5, 2.22], [61, 2.22]]), Hw = spline([[17, -1.2], [18, 0], [22, 6.2], [26, 13.6], [33, 26.18], [40, 36.2], [47, 47.12], [52, 53.6], [56.6, 59.69], [61, 65.6]]);
const wheel = (t, off, r = 0) => { const c = C(t), h = Hw(t)[0] + off, R = Rw(t)[0] + r; return [c[0] - Math.cos(h) * R, c[1] + Math.sin(h) * R]; };
const OFF = { lvbu: () => 0, zhangfei: t => PI + (PI / 3) * ss(31, 34, t) - (PI / 3) * ss(45, 48, t), guanyu: t => 2 * PI / 3 - (PI / 6) * ss(45, 48, t), liubei: () => 3 * PI / 2 };
const IN = { lvbu: 17.6, zhangfei: 17.7, guanyu: 32.8, liubei: 46.8 }, stop = t => t < 57 ? t : 57 + (1 - Math.exp(-(t - 57) * .9)) / .9;
const lvOut = (() => { const p = wheel(56.6, 0); return t => { const u = Math.max(0, t - 56.6); return [p[0] - .05 * u * u, p[1] - (3.6 * u + 1.75 * u * u - .06 * u ** 3)]; }; })();
const PATH = { lvbu: spline([[0, -4, -64], [2, -4, -42], [4, -3.9, -20.5], [5, -3.4, -12.6], [6, -2.7, -7.6], [7, -2, -4.9], [8, -1.5, -3.3], [10, -.5, -1.4], [13, .15, .0], [16, -.25, 1.0], [17.2, -.1, 1.45], [18, 0, 2.0]]), zhangfei: spline([[0, 9, 57], [12.6, 9, 56.9], [13.3, 8.8, 54.6], [14, 8.3, 48.5], [15, 7.2, 37.2], [16, 6, 25.4], [17, 4.6, 13.2], [17.6, 3.5, 6.4], [18, 3.20, 2.0]]), guanyu: spline([[0, 14, 44.4], [28.2, 14, 44], [28.9, 13.8, 42.6], [29.6, 13.1, 38.9], [30.5, 11.3, 31], [31.4, 9, 21.2], [32.3, 5.6, 12.2], [33, 3.86, 6]]), liubei: spline([[0, -20, 41], [29, -20, 40.9], [31, -21.5, 38.5], [35, -27.5, 29.5], [39, -33, 20], [41.6, -34.2, 15], [42.6, -31.5, 13.4], [43.6, -23.8, 11.8], [44.8, -13.2, 10.2], [46, -5.6, 8.5], [47, -1.8, 8.3]]) };
// 길: 달려 들어오는 길에서 도는 바퀴로 0.9초에 걸쳐 옮겨 탄다
const at = id => t => { const k = ss(IN[id], IN[id] + .9, t), q = k > 0 ? wheel(id === 'lvbu' ? t : stop(t), OFF[id](t), id === 'liubei' ? .75 * ss(55.5, 56.1, t) : 0) : null, r = k < 1 ? PATH[id](t) : null; if (id === 'lvbu' && t > 56.6) return lvOut(t); return k <= 0 ? r : k >= 1 ? q : [mix(r[0], q[0], k), mix(r[1], q[1], k)]; };
const ground = (x, z) => .16 * Math.sin(x * .11 + 1.3) * Math.cos(z * .09) + .09 * Math.sin(x * .23 + z * .17) + ss(58, 150, Math.abs(x)) * (30 + 9 * Math.sin(z * .045 + x * .01) + 6 * Math.sin(x * .09 + z * .03) + 3.2 * Math.abs(Math.sin(x * .17 + z * .11)) + 1.6 * Math.abs(Math.sin(z * .31 - x * .13)));
export const script = {
  end: 60, ground, center: (t, B) => { if (t >= 17) return C(t); const a = B.at('lvbu', t); return [a.x, a.z]; },
  // 사람이 아닌 곳을 볼 때의 점
  points: { field: (t, s) => V(s.x + 40 * Math.sin(t * .9 - 9), 2, 50) },
  riders: {
    lvbu: { horse: 'redhare', height: 2.02, at: at('lvbu'), h0: 0, reach: 1.30, tip: 1.55, grab: 1.20, blade: 1.34, shaft: [-1.12, 1.30], breath: [1.1, .9], ready: [34, 46, -.26, 1.14, .26],
      look: [[0, null], [8, 'field'], [13, 'zhangfei'], [33, 'guanyu'], [35, 'zhangfei'], [36.2, 'guanyu'], [39.2, 'zhangfei'], [42.2, 'guanyu'], [45, 'zhangfei'], [46.6, 'liubei'], [48.8, 'guanyu'], [50.3, 'liubei'], [53.0, 'guanyu'], [55.0, 'liubei'], [56.5, null]],
      rear: t => ss(16.3, 16.75, t) * (1 - ss(17.0, 17.45, t)) * .8,
      mood(t, m) { const c = 1 - ss(3.5, 6.5, t); m.b = mix(m.b, 24, c); m.e = mix(m.e, 22, c); const s = ss(56.5, 57.2, t); m.b = mix(m.b, 150, s); m.e = mix(m.e, -6, s); m.hp = [mix(m.hp[0], -.12, s), mix(m.hp[1], 1.0, s), mix(m.hp[2], .18, s)]; m.cy += 26 * s; } },
    zhangfei: { horse: 'horse_zhang', height: 1.90, at: at('zhangfei'), h0: PI + .1, reach: 1.50, tip: 1.45, grab: 1.55, blade: 1.72, shaft: [-.68, 1.70], breath: [2.0, 1.8], ready: [30, 10, -.28, 1.06, .16], look: [[0, 'lvbu']],
      rear: t => ss(58.0, 58.5, t) * (1 - ss(58.9, 59.4, t)) * .6,
      mood(t, m) { const c = ss(13, 13.8, t) * (1 - ss(17.9, 18.6, t)); m.b = mix(m.b, 12, c); m.e = mix(m.e, 4, c); m.hp = [mix(m.hp[0], -.30, c), mix(m.hp[1], 1.08, c), mix(m.hp[2], .10, c)]; m.cp += 7 + 6 * c; m.sp += 5; },
      after(t, o) { const s = ss(13.0, 13.5, t) * (1 - ss(14.4, 15, t)); o.head[0] -= 5 * s; o.head[2] += Math.sin(t * 60) * .5 * s; } },     // 달려 나가며 지르는 고함
    guanyu: { horse: 'horse_guan', height: 1.98, at: at('guanyu'), h0: PI + .15, reach: 1.36, tip: 1.35, grab: 1.28, blade: 1.46, shaft: [-1.10, 1.44], breath: [.95, .8], ready: [38, 56, -.28, 1.12, .24], look: [[0, 'lvbu']],
      mood(t, m) { const w = 1 - ss(28.2, 29, t), c = ss(28.4, 29.2, t) * (1 - ss(32.3, 33, t)); m.b = mix(mix(m.b, 66, w), -18, c * .8); m.e = mix(mix(m.e, 40, w), 34, c); m.hp[1] -= .06 * w; m.cp += 2 * c; } },
    liubei: { horse: 'horse_liu', height: 1.84, at: at('liubei'), h0: PI - .5, pair: true, reach: .84, tip: .80, grab: .78, blade: .91, shaft: [-.10, .90], breath: [1.3, .9], ready: [-24, 52, -.40, 1.12, .26], ready2: [26, 50, .40, 1.12, .26],
      look: [[0, 'lvbu'], [30, 'guanyu'], [33, 'zhangfei'], [36, 'lvbu'], [39, 'guanyu'], [41, 'lvbu']],
      mood(t, m) { const c = ss(42, 42.8, t) * (1 - ss(46.6, 47.3, t)); m.e = mix(m.e, 22, c); m.e2 = mix(m.e2, 24, c); } },
  },
  // 공방: [두 무기가 맞닿는 시각, 공격, 방어, 종류, 접점 비율(생략하면 팔과 무기 길이로 셈한다)]
  clash: [
    [18.4, 'zhangfei', 'lvbu', 'thrust'],
    [19.7, 'lvbu', 'zhangfei', 'cut'],
    [21.0, 'zhangfei', 'lvbu', 'thrust'],
    [21.75, 'zhangfei', 'lvbu', 'thrust'],
    [23.1, 'lvbu', 'zhangfei', 'cut'],
    [24.4, 'zhangfei', 'lvbu', 'cut'],
    [25.6, 'lvbu', 'zhangfei', 'cut'],
    [27.0, 'zhangfei', 'lvbu', 'thrust'],
    [28.6, 'lvbu', 'zhangfei', 'cut'],
    [30.2, 'zhangfei', 'lvbu', 'thrust'],
    [31.7, 'lvbu', 'zhangfei', 'cut'],
    [34.1, 'guanyu', 'lvbu', 'heavy'],
    [35.6, 'zhangfei', 'lvbu', 'thrust'],
    [37.0, 'lvbu', 'guanyu', 'cut'],
    [38.7, 'guanyu', 'lvbu', 'heavy'],
    [40.0, 'zhangfei', 'lvbu', 'thrust'],
    [41.3, 'lvbu', 'zhangfei', 'cut'],
    [43.0, 'guanyu', 'lvbu', 'heavy'],
    [44.6, 'lvbu', 'guanyu', 'cut', .47],
    [46.0, 'zhangfei', 'lvbu', 'thrust', .552],
    [48.1, 'liubei', 'lvbu', 'pair', .445],
    [49.6, 'guanyu', 'lvbu', 'heavy'],
    [51.0, 'lvbu', 'liubei', 'cut', .545],
    [52.4, 'liubei', 'lvbu', 'pair', .445],
    [53.9, 'guanyu', 'lvbu', 'heavy'],
    [55.95, 'lvbu', 'liubei', 'feint', .66]],
};
