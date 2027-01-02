/* 건축물 프리셋 표: 베벨 · 창 깊이 · 마모. 단위는 m. 모형은 building.js 가 이 표로 짓는다 */
/* 마모. edge 모서리 닳음 · dirt 틈의 때 · streak 빗물 자국 · base 벽 아래 흙(baseH 높이 m) · dust 윗면에 앉은 먼지 · moss 이끼 (모두 0~1) */
export const WEAR = {
  none: { edge: 0, dirt: 0, streak: 0, base: 0, baseH: .5, dust: 0, moss: 0 },
  new: { edge: .15, dirt: .25, streak: .08, base: .10, baseH: .35, dust: .05, moss: 0 },
  used: { edge: .45, dirt: .55, streak: .30, base: .35, baseH: .60, dust: .18, moss: 0 },
  old: { edge: .75, dirt: .80, streak: .55, base: .55, baseH: .95, dust: .30, moss: .18 },
  ruin: { edge: 1, dirt: 1, streak: .75, base: .75, baseH: 1.4, dust: .45, moss: .40 },
  desert: { edge: .85, dirt: .45, streak: .12, base: .80, baseH: 1.3, dust: .60, moss: 0 },
  war: { edge: .95, dirt: .95, streak: .70, base: .85, baseH: 1.2, dust: .35, moss: .05 },
};
/* glass 유리(0~1, 0 이면 뚫린 창) · room 방 깊이 · leaves 문짝 수 · studs [가로, 세로] 문짝마다 박은 못 · ring·vous 홍예석의 길이와 폭 · taper 옆으로 기우는 정도(없으면 batter 의 절반) · threshold 문지방 높이 · inside 방의 색(room.js)
   bevel 모서리를 깎은 폭 · reveal 벽 겉면에서 창틀까지의 깊이 · frame 창틀 폭 · win [폭, 높이] · arch 위가 둥근 창
   sill 창턱이 나온 길이 · lintel 창 위 돌의 높이 · door [폭, 높이] · depth 벽 두께 · batter 위로 갈수록 기우는 정도 · top 벽 위('cornice' 처마돌림 | 'cavetto' 오목한 처마 | 'merlon' 성가퀴 | 'none')
   값은 시대의 보통 생김새를 본뜬 모식 치수이고 특정 건물의 실측이 아니다 */
export const BUILDINGS = {
  normandy: { bevel: .022, reveal: .26, depth: .55, win: [.95, 1.45], door: [1.05, 2.15], frame: .07, sill: .10, lintel: .26, arch: 0, batter: 0, top: 'cornice', shutters: 1, bars: [2, 3], glass: 1, room: 3.4, wall: { kind: 'stone', color: [.36, .315, .235], pattern: 'rubble' }, trim: { kind: 'stone', color: [.47, .43, .35] }, wood: { kind: 'wood', color: [.10, .145, .150] }, wear: 'war' },
  sail: { bevel: .018, reveal: .34, depth: .70, win: [1.05, 1.9], door: [1.5, 2.9], frame: .09, sill: .12, lintel: .22, arch: 0, doorArch: 1, batter: 0, top: 'cornice', shutters: 0, bars: [2, 4], glass: 1, room: 4.2, wall: { kind: 'stone', color: [.62, .56, .45], tile: 4.5, bump: .28 }, trim: { kind: 'stone', color: [.50, .44, .33], pattern: { from: 'ashlar', h: .42, w: .8 } }, wood: { kind: 'wood', color: [.13, .070, .034] }, wear: 'used' },
  roman: { bevel: .030, reveal: .58, depth: .90, win: [1.0, 1.7], door: [1.9, 3.1], frame: .08, sill: .09, lintel: 0, arch: 1, doorArch: 1, batter: 0, top: 'cornice', shutters: 0, bars: [2, 3], room: 3.8, inside: { wall: [.36, .20, .13] }, wall: { kind: 'stone', color: [.40, .170, .095], pattern: { from: 'brick', h: .062, w: .30 }, tile: 2.2 }, trim: { kind: 'stone', color: [.56, .50, .39] }, wood: { kind: 'wood', color: [.11, .060, .030] }, wear: 'old' },
  egypt: { bevel: .060, reveal: .80, depth: 1.6, win: [.45, 1.5], door: [1.9, 4.0], frame: 0, sill: 0, lintel: .55, arch: 0, batter: .085, top: 'cavetto', shutters: 0, bars: [0, 0], room: 6, inside: { wall: [.42, .31, .18], floor: [.34, .25, .14], ceil: [.30, .22, .13], beams: 0, door: 0 }, wall: { kind: 'stone', color: [.50, .375, .215], pattern: 'megalith' }, trim: { kind: 'stone', color: [.54, .41, .245] }, wood: { kind: 'wood', color: [.16, .085, .042] }, wear: 'desert' },
  hulao: { bevel: .035, reveal: .70, depth: 1.4, win: [.55, .95], door: [2.8, 4.1], frame: .08, sill: .05, lintel: 0, arch: 0, doorArch: 1, batter: .055, top: 'merlon', shutters: 0, bars: [3, 0], room: 2.6, leaves: 2, studs: [4, 6], threshold: .16, inside: { wall: [.20, .18, .155], door: 0 }, wall: { kind: 'stone', color: [.215, .195, .165], pattern: { from: 'brick', h: .115, w: .42, gap: .012 }, tile: 2.6 }, trim: { kind: 'stone', color: [.28, .255, .215] }, wood: { kind: 'wood', color: [.145, .036, .022] }, wear: 'old' },
  /* 큰 성문: 이미 있는 성벽 모형의 앞면에 끼우는 한 칸. 문짝·쇠못·돌 테두리·성벽이 저마다 다른 재질 자리다 */
  gate: { bevel: .05, reveal: 1.5, depth: 1.9, win: [1, 1], door: [6.2, 7.7], frame: .16, sill: 0, lintel: 0, arch: 0, doorArch: 1, batter: .041, taper: .076, top: 'none', shutters: 0, bars: [0, 0], leaves: 2, studs: [4, 6], plank: .44, ring: .72, vous: .52, threshold: .26, wall: { kind: 'stone', color: [.215, .195, .165], pattern: { from: 'brick', h: .17, w: .52, gap: .020, deep: .016, round: .016, jit: .10, vary: .30, mortar: [.20, .175, .135] }, tile: 2.6 }, trim: { kind: 'stone', color: [.33, .30, .25] }, wood: { kind: 'wood', color: [.17, .045, .028] }, iron: { kind: 'metal', color: [.16, .125, .075], rust: .45 }, wear: 'old' },
};
