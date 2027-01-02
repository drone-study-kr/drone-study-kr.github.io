/* 우산노트 공용 PBR 재질 · 표 한 곳. 재질 8종, 화질 4등급의 값은 여기서만 바꾼다.
   tile   그림 한 장이 덮는 실제 거리(m)            mean   BaseColor 의 평균(선형). color 를 주면 이 값으로 나눠 색만 바꾼다
   range  기울기를 8비트에 담는 폭                  turn   반복을 지울 때 돌려도 되는 각도(라디안). 결이 있는 재질은 작게
   hex    0 이면 조각 섞기를 하지 않는다(실이 어긋나 보이는 천)   steel  녹을 뺀 쇠의 평균색
   tile·mean 은 tools/bake_textures.py 가 적은 tex/bake.json 과 같아야 한다(test/check.mjs 가 본다) */
export const KINDS = ['stone', 'soil', 'sand', 'wood', 'metal', 'cloth', 'skin', 'water'];
export const TABLE = {
  stone: { tile: 3.0, mean: [.3836, .3205, .2262], range: 3, turn: .5, hex: 1 },
  soil: { tile: 2.4, mean: [.2200, .1422, .0811], range: 4, turn: 6.283, hex: 1 },
  sand: { tile: 1.8, mean: [.5310, .3800, .2092], range: 3, turn: .6, hex: 1 },
  wood: { tile: 1.6, mean: [.2171, .1138, .0521], range: 2, turn: 0, hex: 1 },
  metal: { tile: 1.0, mean: [.2772, .2479, .2427], range: 2, turn: 6.283, hex: 1, steel: [.338, .340, .352] },
  cloth: { tile: .24, mean: [.4138, .3513, .2531], range: 2.5, turn: 0, hex: 0 },
  skin: { tile: .16, mean: [.5369, .2693, .1720], range: 1.2, turn: 6.283, hex: 1 },
  water: { tile: 6.0, mean: [.0594, .1232, .1128], range: 1.6, turn: .5, hex: 1 },
};
/* size 그림 크기 · proj 한 점을 몇 방향에서 비추나(1 가장 가까운 면, 2 두 면, 3 세 면) · taps 조각 섞기(1 없음, 2 두 자리를 번갈아, 3 세 조각)
   aniso 비스듬한 면의 선명도 · detail 코앞의 잔결 · glint 먼 곳의 반짝임 누르기
   ⚙ 그래픽 이름과의 짝: 절전 LOW · 표준 MEDIUM · 울트라 HIGH · 영상 촬영 CINEMATIC */
export const TIERS = {
  LOW: { size: 512, proj: 1, taps: 2, aniso: 2, detail: 0, glint: 0 },
  MEDIUM: { size: 1024, proj: 1, taps: 3, aniso: 4, detail: 0, glint: 1 },
  HIGH: { size: 1024, proj: 2, taps: 3, aniso: 8, detail: 0, glint: 1 },
  CINEMATIC: { size: 2048, proj: 3, taps: 3, aniso: 16, detail: 1, glint: 1 },
};
/* 한 점을 칠할 때 그림을 읽는 횟수(가장 많을 때). 재질 한 겹 기준이고 그림은 두 묶음이다 */
export const reads = (t, hex = 1) => { const q = TIERS[t]; return q.proj * (hex ? q.taps : 1) * 2 + q.detail * 2 + (q.taps < 3 ? 1 : 0) + 3; };
/* 기후를 켜면 더해지는 횟수: 빗물 자국, 그리고 모래가 덮인 곳에서만 모래 그림 */
export const weatherReads = t => TIERS[t].taps < 3 ? 1 + 2 : 2 + 6;
/* 기기를 보고 고른다. CINEMATIC 은 영상 촬영용이라 스스로 고르지 않는다 */
export function pickTier(force) {
  const q = force || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('um')) || ''; if (TIERS[String(q).toUpperCase()]) return String(q).toUpperCase();
  if (typeof navigator === 'undefined') return 'MEDIUM';
  const mob = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory || 4, core = navigator.hardwareConcurrency || 4;
  return mob ? (mem <= 3 || core < 6 ? 'LOW' : 'MEDIUM') : core < 4 ? 'MEDIUM' : 'HIGH';
}
/* 벽돌·마름돌·널. 그림이 아니라 셈으로 그리므로 몇 m 를 이어도 같은 돌이 되풀이되지 않는다 (단위 m)
   h 한 단의 높이 · w 길이 · gap 줄눈 폭 · deep 줄눈 깊이 · round 모서리 둥글기 · jit 길이의 들쭉날쭉 · vary 장마다 다른 밝기 · shift 단마다 어긋남 · mortar 줄눈 색 */
export const PATTERNS = {
  ashlar: { h: .52, w: 1.15, gap: .010, deep: .014, round: .030, jit: .34, vary: .20, shift: .5, mortar: [.30, .26, .20] },
  megalith: { h: 1.05, w: 1.9, gap: .016, deep: .035, round: .07, jit: .45, vary: .24, shift: .5, mortar: [.10, .085, .065] },
  rubble: { h: .24, w: .42, gap: .024, deep: .022, round: .045, jit: .62, vary: .38, shift: .37, mortar: [.42, .37, .29] },
  brick: { h: .077, w: .24, gap: .011, deep: .007, round: .008, jit: .05, vary: .34, shift: .5, mortar: [.44, .40, .33] },
  plank: { h: .22, w: 3.2, gap: .006, deep: .010, round: .010, jit: .5, vary: .26, shift: .41, mortar: [.02, .015, .01] },
};
