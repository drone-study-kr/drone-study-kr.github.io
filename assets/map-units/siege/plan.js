/* 카르타고 공성전 · 배치표. 일꾼(계산)과 화면(그리기)이 같은 값을 쓴다
   지도 1칸 = 4m. 물리와 인물은 미터, 지도는 칸으로 셈한다. 병력 수·대형·성벽의 크기와 생김새는 모식 표현이다(실제 병력과 성벽이 아니다) */
export const K = 4, OX = -15, OZ = -3, DUR = 62, HZ = 10, DHZ = 30;
export const mx = x => (x - OX) * K, mz = z => (z - OZ) * K, ux = X => X / K + OX, uz = Z => Z / K + OZ;
/* 무너지는 서쪽 성벽: 꼭짓점(칸). 가운데 토막 BC 가 마지막에 뚫린다 */
export const LINE = { A: [-9.6, -3.9], B: [-11.5, -1.6], C: [-11.5, 1.6], D: [-10.4, 3.5] };
export const WALL = { height: 6.4, course: .64, block: 1.38, thick: 1.6, towerR: 1.95, towerH: 8.96, around: 9, level: .70 };
export const SURFACE = { hill: .9, hills: [[-5.2, .6, 4.6, 1.25]], flat: [[-15.5, -4.5, 7, .62]], level: [[LINE.A, LINE.B, 1.25, .70], [LINE.B, LINE.C, 1.25, .70], [LINE.C, LINE.D, 1.25, .70]] };
/* 나머지 성벽(움직이지 않는다) */
export const SIDE = [[[-7.0, -4.6], [-8.5, -4.3], LINE.A], [LINE.D, [-9.2, 3.9]], [[-7.0, -4.6], [-4.4, -2.6]]];
/* 부대. r 차림, n 수, cols 열, at 처음 자리(칸), h 바라보는 쪽(rad, 0 = +z) */
const E = Math.PI / 2, WST = -Math.PI / 2;
export const GROUPS = [
  { id: 'c1', team: 0, n: 84, cols: 14, at: [-20.1, -4.0], h: E, role: 'rome', seed: 'legio-a' },
  { id: 'c2', team: 0, n: 84, cols: 14, at: [-20.3, .75], h: E, role: 'rome', seed: 'legio-b' },
  { id: 'c3', team: 0, n: 84, cols: 14, at: [-19.9, -8.7], h: E, role: 'rome', seed: 'legio-c' },
  { id: 'bow', team: 0, n: 42, cols: 21, at: [-22.6, -1.9], h: E, role: 'bow', seed: 'sagit' },
  { id: 'sup', team: 0, n: 12, cols: 3, at: [-25.0, 1.9], h: E, role: 'carry', seed: 'calo' },
  { id: 'd1', team: 1, n: 48, cols: 12, at: [-12.95, -3.7], h: WST, role: 'pun', seed: 'qart-a' },
  { id: 'd2', team: 1, n: 64, cols: 8, at: [-8.0, .15], h: WST, role: 'pun', seed: 'qart-b' },
  { id: 'd3', team: 1, n: 60, cols: 10, at: [-4.6, 2.55], h: WST, role: 'pun', seed: 'qart-c' }
];
export const RIDERS = 22, TOTAL = GROUPS.reduce((a, g) => a + g.n, 0) + RIDERS;
export const S = ['idle', 'march', 'sprint', 'patrol', 'crawl', 'cover', 'retreat', 'command', 'carry', 'fight', 'shoot', 'ride'];
export const SI = Object.fromEntries(S.map((s, i) => [s, i]));
/* 무너진 틈에서 도심으로 들어가는 길. 집은 이 길을 비워 짓는다 */
export const STREET = [[-11.5, 0], [-9.6, .1], [-8.0, .15], [-6.9, .5]], YARD = [[-8.1, .15, 1.75], [-4.6, 2.55, 1.5], [-9.6, -1.9, 1.25], [-9.7, .2, 1.6], [-9.3, 2.0, .9]];
/* 투석. at 떨어질 자리: seg 토막, u 0~1, y 높이(m). 힘과 반지름은 물리 모듈의 단위 */
export const SHOTS = [
  [14.2, 'AB', .30, 5.9, .85, 1.1], [15.6, 'BC', .72, 6.2, .8, 1.0], [17.0, 'AB', .62, 5.2, .95, 1.3], [18.1, 'B', 0, 8.6, .9, 1.3], [19.4, 'BC', .34, 5.7, .95, 1.2], [20.9, 'CD', .45, 5.8, .9, 1.2], [22.2, 'BC', .58, 4.9, 1.0, 1.35], [23.6, 'AB', .40, 4.4, 1.05, 1.4], [25.0, 'C', 0, 8.2, 1.0, 1.4], [26.4, 'BC', .22, 5.3, 1.0, 1.3],
  [30.5, 'CD', .6, 4.9, 1.0, 1.3], [32.6, 'BC', .80, 5.0, 1.0, 1.3], [34.6, 'AB', .2, 5.5, .9, 1.2],
  [39.4, 'BC', .50, 2.6, 1.35, 1.9], [40.0, 'BC', .30, 1.7, 1.45, 1.9], [40.5, 'BC', .68, 1.6, 1.45, 1.9], [41.1, 'B', .1, 2.2, 1.5, 2.1], [41.6, 'BC', .48, 1.0, 1.5, 1.9], [42.3, 'BC', .86, 1.3, 1.45, 1.8], [42.9, 'BC', .16, 1.2, 1.45, 1.8]
];
export function target(s) { const [, k, u, y] = s, L = LINE; if (k.length === 1) return [mx(L[k][0]) - WALL.towerR * .8, y + WALL.level * K, mz(L[k][1])]; const a = L[k[0]], b = L[k[1]], x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s2 = nx > 0 ? -1 : 1; return [mx(x) + nx * s2 * WALL.thick * .42, y + WALL.level * K, mz(z) + nz * s2 * WALL.thick * .42]; }
