/* 한국사 지도 · 시대별 부대와 배 v1.5 (2026-12-31)
   fx-field-battle.js · fx-naval.js 의 표준(2D) 그리기만 이 쪽에서 바꾼다. 행군·충돌·패주 일정(진행률)과 화살·포격은 원래 모듈 그대로다.
   · 병사 수만큼 점을 찍던 것을 부대 몇 명의 옆모습으로 바꾼다. 개마무사·삼국 중장보병·별무반·조선군·의병·독립군·상대 군대
   · 배는 3D 명작관 12대 해전의 판옥선·거북선·안택선 모형을 찍은 그림(ships.webp)을 쓴다
   timeline-gate.js → fx-core.js 다음에 불러온다. 다른 지도에는 영향이 없다 */
(function (root) {
'use strict';
var F = root.UsanFX, TG = root.UsanTimelineGate; if (!F || !TG) return;
var U = TG.util, hash = U.hash, clamp = U.clamp, ss = U.ss, mix = U.mix, D = document, DOC = D.documentElement;
var BASE = new URL('.', D.currentScript.src).href;
var BOX = root.HIST_BOX = root.HIST_BOX || { units: [], mons: [] };

/* ═ 나라 → 차림 ═ */
var WHO = null;
function who(col) {
  if (!WHO) { WHO = {}; var cs = getComputedStyle(DOC); ['hubaekje', 'goguryeo', 'baekje', 'silla', 'tang', 'han', 'japan', 'joseon', 'goryeo', 'khitan', 'jurchen', 'mongol', 'qing', 'army', 'dprk', 'rok', 'west', 'gojoseon', 'balhae'].forEach(function (k) { WHO[cs.getPropertyValue('--' + k).trim()] = k; }); }
  return WHO[col] || 'silla';
}
/* 배의 움직임 고르기(assets/usan-world/steady.js). 병사의 자리는 USAN_TROOPS 가 정한다(M07). 옮길 자리를 매 장 새로 찾으면 순간 이동이 되므로, 찾은 자리로는 미끄러져 가고 멀면 옅어졌다 그 자리에서 떠오른다 */
var ST = root.USAN_STEADY && !(root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? root.USAN_STEADY : null, SEAT = {}; function now() { return performance.now() / 1000; }
function glide(id, t, x, y, px, v) { return ST ? ST.seat(SEAT, id, t, x, y, px, v) : { x: x, y: y, a: 1 }; }
/* 점 (x,y)가 안 되는 자리면 되는 자리 (X,Y) 쪽으로 경계까지만 당긴다 */
function pull(ok, x, y, X, Y) { if (ok(x, y)) return [x, y]; var a = 0, b = 1, m, i; for (i = 0; i < 7; i++) { m = (a + b) / 2; if (ok(mix(x, X, m), mix(y, Y, m))) b = m; else a = m; } return [mix(x, X, b), mix(y, Y, b)]; }
function scene() { try { return root.ROME.cur(); } catch (e) { return 0; } }
/* 부대 한 줄에 섞이는 차림 */
function looks(o) {
  var w = who(o.color), u = o.unit, s = scene(), cav = u === 'cavalry';
  if (w === 'goguryeo') return cav ? ['gaema'] : u === 'archer' ? ['gog-bow', 'gog-bow', 'gog'] : ['gog'];
  if (w === 'baekje') return s === 12 ? ['bae', 'bae', 'bae-sw'] : u === 'sword' ? ['bae-sw', 'bae'] : ['bae'];
  if (w === 'silla') return ['sil'];
  if (w === 'gojoseon') return ['gjs'];
  if (w === 'han') return ['han'];
  if (w === 'tang') return ['tang'];
  if (w === 'goryeo') return cav ? ['singi'] : s === 15 ? ['sinbo', 'sinbo', 'hangma'] : u === 'archer' ? ['gor-bow', 'gor'] : ['gor'];
  if (w === 'khitan' || w === 'jurchen' || w === 'mongol' || w === 'qing') return cav ? ['nomad'] : ['nomad-ft'];
  if (w === 'joseon') return o.id === 'gy' ? ['jos-bow', 'uibyeong', 'jos-bow', 'monk'] : u === 'archer' ? ['jos-bow'] : u === 'musket' ? ['jos-gun'] : ['jos'];
  if (w === 'japan') return s >= 20 ? ['ija'] : ['ash-gun', 'ash', 'ash-gun', 'samurai'];
  if (w === 'army') return ['indep', 'indep', 'indep-h'];
  if (w === 'dprk') return ['modern'];
  return ['sil'];
}

/* ═ 그림 ═  바닥 y=100, 오른쪽을 본다 */
var IRON = '#aeb8c2', DARK = '#3b434d', WOOD = '#7a5630', SKIN = '#e3b48a', GOLD = '#e2b64f', LEA = '#6d4a2c', WHT = '#f1ece0';
function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function f(v) { return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); } return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; }
function poly(c, col, p) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function line(c, col, w, p) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (var i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.stroke(); }
function oval(c, col, x, y, rx, ry, a) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, a || 0, 0, 7); c.fill(); }
/* 찰갑: 가로로 엮은 미늘 줄 */
function lamel(c, x0, x1, y0, y1, n, col) { for (var i = 1; i < n; i++) { var y = y0 + (y1 - y0) * i / n; line(c, col, 1.3, [x0, y, x1, y]); } }
function legs(c, st, cloth, boot) { var a = [[-9, 11], [-2, 5], [7, -7]][st]; [[a[0], .86], [a[1], 1]].forEach(function (q, i) { line(c, i ? cloth : shade2(cloth), 8, [39, 62, 40 + q[0] * .55, 80]); line(c, boot, 7, [40 + q[0] * .55, 80, 40 + q[0], 96]); line(c, boot, 5, [40 + q[0], 97, 45 + q[0], 97]); }); }
function shade2(c) { return c.charAt(0) === '#' ? shade(c, -.28) : c; }
function spear(c, lean) { var x = 57 + (lean || 0); line(c, WOOD, 2.6, [50, 92, x, 2]); poly(c, '#e9eef3', [x - 3, 4, x + 1, -13, x + 4, 4]); }
function torso(c, arm, cloth, long) { poly(c, cloth, [27, 60, 53, 60, 56, long ? 82 : 72, 24, long ? 82 : 72]); poly(c, arm, [30, 33, 50, 33, 54, 64, 26, 64]); lamel(c, 28, 52, 33, 64, 6, 'rgba(20,26,34,.42)'); }
function face(c) { oval(c, SKIN, 42, 24, 6.6, 7.6); }
function helmet(c, col, crest, pl) { poly(c, col, [31, 24, 33, 15, 41, 8, 49, 15, 51, 22, 35, 22, 35, 32, 30, 31]); line(c, 'rgba(20,26,34,.45)', 1.2, [41, 9, 41, 21]); line(c, GOLD, 2, [32, 22, 51, 22]); if (crest) { line(c, crest, 3, [41, 9, 41, 1]); if (pl === 'tuft') oval(c, crest, 39, 0, 3.6, 5); if (pl === 'feather') { line(c, crest, 2.6, [39, 10, 31, -5]); line(c, crest, 2.6, [42, 9, 42, -8]); } if (pl === 'disc') { oval(c, GOLD, 41, 2, 5, 4); } } }
function bow(c) { line(c, SKIN, 5, [45, 40, 62, 38]); c.strokeStyle = LEA; c.lineWidth = 3.4; c.beginPath(); c.moveTo(56, 14); c.quadraticCurveTo(62, 22, 66, 30); c.quadraticCurveTo(71, 38, 66, 46); c.quadraticCurveTo(62, 54, 56, 62); c.stroke(); line(c, '#f3ead2', 1.1, [56, 14, 46, 38, 56, 62]); line(c, '#f3ead2', 1.8, [45, 38, 74, 38]); poly(c, IRON, [73, 35.5, 80, 38, 73, 40.5]); poly(c, LEA, [22, 38, 29, 34, 33, 58, 26, 60]); line(c, WHT, 1.6, [23, 36, 21, 29]); line(c, WHT, 1.6, [27, 34, 26, 27]); }
function gun(c, len) { line(c, SKIN, 5, [44, 41, 58, 41]); line(c, WOOD, 4.6, [33, 45, 56, 39]); line(c, '#2c3138', 2.8, [52, 39.5, len || 80, 33]); }
function shield(c, col, h) { poly(c, shade(col, -.32), [44, 36, 63, 38, 63, 36 + h, 53, 42 + h, 44, 35 + h]); poly(c, col, [46, 38.5, 61, 40, 61, 34.5 + h, 53, 39 + h, 46, 33.5 + h]); oval(c, GOLD, 53.5, 38 + h * .45, 3.8); }
function sabre(c) { line(c, SKIN, 5, [46, 42, 58, 36]); line(c, '#eef3f7', 3.2, [58, 37, 73, 12]); line(c, GOLD, 3, [55, 36, 61, 39]); }

var FOOT = {
  /* 삼국 중장보병: 찰갑과 투구, 방패와 창 */
  'gog': function (c, k, s) { legs(c, s, '#5c4a3c', DARK); torso(c, IRON, k); face(c); helmet(c, IRON, '#d8322c', 'tuft'); spear(c, 4); shield(c, k, 36); },
  'gog-bow': function (c, k, s) { legs(c, s, WHT, DARK); torso(c, k, shade(k, -.3)); lamel(c, 30, 50, 34, 44, 3, 'rgba(255,255,255,.28)'); face(c); poly(c, '#2c2622', [33, 21, 41, 11, 50, 21]); line(c, WHT, 2.4, [38, 15, 31, -2]); line(c, WHT, 2.4, [43, 13, 43, -4]); bow(c); },
  'bae': function (c, k, s) { legs(c, s, '#6a5638', DARK); torso(c, '#c9b27c', k); face(c); helmet(c, '#c6a75c', GOLD, 'disc'); spear(c, 4); shield(c, k, 32); },
  'bae-sw': function (c, k, s) { legs(c, s, '#6a5638', DARK); torso(c, '#c9b27c', k); face(c); helmet(c, '#c6a75c', GOLD, 'disc'); shield(c, k, 30); sabre(c); },
  'sil': function (c, k, s) { legs(c, s, '#4d5a68', DARK); torso(c, IRON, k); face(c); helmet(c, '#c2ccd6', WHT, 'feather'); spear(c, 4); shield(c, k, 34); },
  'gjs': function (c, k, s) { legs(c, s, '#8b7248', LEA); torso(c, '#8d6a3c', k); face(c); poly(c, '#7d5b32', [33, 22, 35, 13, 47, 12, 50, 22]); oval(c, '#2a211a', 37, 11, 4); shield(c, '#8d6a3c', 28); sabre(c); },
  'han': function (c, k, s) { legs(c, s, '#5d5470', DARK); torso(c, '#8e98a6', k); face(c); poly(c, '#7b8592', [32, 24, 34, 13, 48, 13, 50, 22, 36, 22, 36, 31, 31, 31]); line(c, k, 3.4, [41, 12, 41, 5]); spear(c, 4); shield(c, k, 30); },
  'tang': function (c, k, s) { legs(c, s, '#594b72', DARK); torso(c, '#c5b27a', k, 1); oval(c, '#e9ddb0', 40, 44, 6.5); face(c); poly(c, '#c5b27a', [31, 26, 33, 14, 41, 8, 49, 14, 50, 21, 37, 21, 36, 34, 29, 34]); line(c, k, 3.2, [41, 9, 41, 0]); spear(c, 4); },
  'gor': function (c, k, s) { legs(c, s, '#46624f', DARK); torso(c, '#9aa5ae', k, 1); face(c); poly(c, '#aab4bd', [32, 21, 34, 13, 41, 7, 48, 13, 50, 21]); line(c, DARK, 3, [29, 21.5, 54, 21.5]); line(c, '#d8322c', 3, [41, 8, 41, 0]); spear(c, 4); shield(c, k, 32); },
  'gor-bow': function (c, k, s) { legs(c, s, '#46624f', DARK); torso(c, k, shade(k, -.35), 1); face(c); poly(c, '#aab4bd', [32, 21, 34, 13, 41, 7, 48, 13, 50, 21]); line(c, DARK, 3, [29, 21.5, 54, 21.5]); bow(c); },
  /* 별무반: 신보군(보병) · 항마군(승려) */
  'sinbo': function (c, k, s) { legs(c, s, '#46624f', DARK); torso(c, '#8b96a0', k); face(c); poly(c, '#aab4bd', [32, 21, 34, 13, 41, 7, 48, 13, 50, 21]); line(c, DARK, 3, [29, 21.5, 54, 21.5]); line(c, '#d8322c', 3, [41, 8, 41, 0]); spear(c, 4); shield(c, k, 38); },
  'hangma': function (c, k, s) { legs(c, s, '#8b8577', LEA); torso(c, '#9a9384', '#b8b09c', 1); line(c, '#b2442c', 6, [31, 36, 53, 62]); face(c); poly(c, SKIN, [35.5, 24, 36, 16, 42, 13, 48, 17, 48.5, 24]); line(c, WOOD, 3.6, [47, 95, 62, 2]); oval(c, GOLD, 62.5, 0, 4.6); },
  /* 조선 */
  'jos': function (c, k, s) { legs(c, s, WHT, DARK); torso(c, k, shade(k, -.3), 1); line(c, '#c23b33', 3, [27, 60, 53, 60]); face(c); poly(c, '#23262e', [33, 20, 35, 11, 47, 11, 49, 20]); line(c, '#23262e', 4, [26, 20.5, 57, 20.5]); line(c, '#d8322c', 3.2, [44, 11, 51, 4]); spear(c, 4); },
  'jos-bow': function (c, k, s) { legs(c, s, WHT, DARK); torso(c, k, shade(k, -.3), 1); line(c, '#c23b33', 3, [27, 60, 53, 60]); face(c); poly(c, '#23262e', [33, 20, 35, 11, 47, 11, 49, 20]); line(c, '#23262e', 4, [26, 20.5, 57, 20.5]); line(c, '#d8322c', 3.2, [44, 11, 51, 4]); bow(c); },
  'jos-gun': function (c, k, s) { legs(c, s, WHT, DARK); torso(c, k, shade(k, -.3), 1); line(c, '#c23b33', 3, [27, 60, 53, 60]); face(c); poly(c, '#23262e', [33, 20, 35, 11, 47, 11, 49, 20]); line(c, '#23262e', 4, [26, 20.5, 57, 20.5]); line(c, '#d8322c', 3.2, [44, 11, 51, 4]); gun(c); },
  /* 의병: 흰옷과 머리띠, 죽창 · 승병 */
  'uibyeong': function (c, k, s) { legs(c, s, '#e8e2d2', LEA); poly(c, WHT, [29, 33, 51, 33, 55, 74, 25, 74]); line(c, '#b9ad93', 1.8, [34, 34, 47, 56]); line(c, k, 3, [27, 57, 53, 57]); face(c); oval(c, '#2a211a', 40, 17, 7, 5); oval(c, '#2a211a', 40, 10, 3.4, 4); line(c, WHT, 3, [34, 20, 49, 20]); line(c, SKIN, 5, [45, 42, 57, 46]); line(c, '#a8b06a', 3.8, [40, 92, 72, 6]); poly(c, '#e4e8b8', [69, 9, 76, -5, 75, 9]); },
  'monk': function (c, k, s) { legs(c, s, '#8b8577', LEA); torso(c, '#8f8a80', '#a39c8d', 1); line(c, '#b2442c', 6, [31, 36, 53, 62]); face(c); poly(c, '#c9a866', [24, 20, 41, 7, 58, 20]); line(c, WOOD, 3.4, [47, 95, 62, 4]); poly(c, '#e9eef3', [59, 5, 63, -11, 67, 5]); },
  /* 독립군: 솜옷과 털모자·군모, 소총 */
  'indep': function (c, k, s) { legs(c, s, '#6b6146', '#c9bd9b'); poly(c, '#8a7b55', [29, 33, 51, 33, 55, 72, 26, 72]); line(c, LEA, 3.4, [27, 57, 54, 57]); line(c, LEA, 3, [31, 35, 50, 57]); [40, 47].forEach(function (y) { line(c, '#5d5138', 1.4, [31, y, 50, y]); }); face(c); poly(c, '#6b6146', [33, 20, 34, 12, 49, 12, 50, 19]); line(c, '#3d3626', 3, [47, 20, 56, 21]); oval(c, k, 46, 15.5, 2.4); gun(c, 84); },
  'indep-h': function (c, k, s) { legs(c, s, '#d9d1bb', '#c9bd9b'); poly(c, '#e3dcc8', [29, 33, 51, 33, 55, 74, 26, 74]); poly(c, k, [30, 34, 36, 34, 52, 60, 48, 62]); line(c, LEA, 3.4, [27, 57, 54, 57]); face(c); poly(c, '#5b4630', [31, 30, 32, 13, 49, 11, 51, 20, 38, 20, 38, 31]); gun(c, 84); },
  /* 상대 */
  'ash': function (c, k, s) { legs(c, s, '#4b4450', '#8d7f63'); torso(c, '#4a2630', k); face(c); poly(c, '#2b2026', [26, 21, 41, 7, 57, 21]); oval(c, k, 41, 15, 2.6); spear(c, 5); },
  'ash-gun': function (c, k, s) { legs(c, s, '#4b4450', '#8d7f63'); torso(c, '#4a2630', k); face(c); poly(c, '#2b2026', [26, 21, 41, 7, 57, 21]); oval(c, k, 41, 15, 2.6); gun(c); },
  'samurai': function (c, k, s) { legs(c, s, '#3e3a48', DARK); torso(c, '#5b2434', k); poly(c, k, [22, 34, 32, 34, 30, 50, 20, 48]); face(c); poly(c, '#2b2430', [30, 28, 32, 13, 41, 8, 50, 14, 52, 21, 36, 21, 35, 30, 27, 32]); line(c, GOLD, 2.8, [42, 13, 36, 0]); line(c, GOLD, 2.8, [44, 13, 53, 1]); sabre(c); line(c, '#e9dcc0', 1.6, [27, 40, 25, -8]); poly(c, k, [25, -9, 13, -8, 14, 16, 25, 15]); },
  'nomad-ft': function (c, k, s) { legs(c, s, '#6b5236', LEA); torso(c, '#7f6847', k, 1); face(c); poly(c, '#5a4228', [32, 21, 35, 11, 47, 11, 50, 21]); line(c, '#8f6d44', 5, [32, 21, 51, 21]); bow(c); },
  'ija': function (c, k, s) { legs(c, s, '#7c7048', '#5b5236'); poly(c, '#97895a', [29, 33, 51, 33, 54, 70, 27, 70]); line(c, LEA, 3.2, [27, 57, 53, 57]); face(c); poly(c, '#97895a', [33, 19, 34, 11, 49, 11, 50, 19]); line(c, '#c8322c', 2.4, [34, 17, 50, 17]); line(c, '#2d2a20', 3, [47, 20, 56, 21.5]); gun(c, 86); line(c, '#e9eef3', 1.8, [86, 32, 97, 30]); },
  'modern': function (c, k, s) { legs(c, s, '#6f6a48', '#38352a'); poly(c, '#7f7950', [29, 33, 51, 33, 54, 70, 27, 70]); line(c, '#38352a', 3.2, [27, 57, 53, 57]); poly(c, '#5d5938', [21, 36, 30, 34, 30, 52, 22, 52]); face(c); poly(c, '#5f5b3c', [30, 22, 33, 12, 41, 8, 49, 12, 53, 22]); oval(c, k, 43, 16, 2.8); gun(c, 80); }
};

/* 말: 바닥 y=100, 폭 140 */
function horse(c, col, st, mane) {
  var dk = shade(col, -.35), L = [[[30, -14], [38, 10], [88, 14], [96, -8]], [[30, 8], [38, -6], [88, -8], [96, 14]], [[30, 0], [38, 4], [88, 2], [96, -2]]][st];
  L.forEach(function (q, i) { var f = q[0], a = q[1], cc = i % 2 ? col : dk; line(c, cc, 8, [f, 58, f + a * .55, 78]); line(c, cc, 5.4, [f + a * .55, 78, f + a, 96]); line(c, '#221a14', 6, [f + a, 98, f + a + 3, 98]); });
  c.strokeStyle = mane; c.lineWidth = 7; c.beginPath(); c.moveTo(21, 42); c.quadraticCurveTo(8, 48, 9, 74); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(18, 52); c.bezierCurveTo(16, 34, 40, 34, 58, 37); c.bezierCurveTo(72, 38, 82, 36, 88, 30); c.bezierCurveTo(94, 18, 100, 8, 108, 3); c.lineTo(112, -4); c.lineTo(115, 3); c.bezierCurveTo(124, 8, 129, 18, 132, 25); c.bezierCurveTo(133, 30, 128, 32, 123, 29); c.bezierCurveTo(116, 25, 112, 27, 108, 34); c.bezierCurveTo(104, 46, 102, 56, 94, 60); c.bezierCurveTo(78, 66, 44, 68, 30, 63); c.bezierCurveTo(22, 60, 19, 58, 18, 52); c.closePath(); c.fill();
  c.strokeStyle = mane; c.lineWidth = 5; c.beginPath(); c.moveTo(86, 30); c.quadraticCurveTo(94, 10, 107, 2); c.stroke(); oval(c, '#16110d', 117, 12, 1.8);
}
function rider(c, arm, cloth, plates) { line(c, cloth, 9, [57, 34, 66, 50]); line(c, DARK, 7, [66, 50, 63, 66]); line(c, DARK, 5, [62, 67, 70, 67]); poly(c, arm, [47, 2, 66, 2, 71, 36, 45, 36]); if (plates) lamel(c, 47, 69, 2, 36, 6, 'rgba(20,26,34,.42)'); }
function rhead(c, f) { c.save(); c.translate(16, -31); f(); c.restore(); }
var HORSE = {
  /* 개마무사: 사람과 말이 모두 찰갑을 두르고 긴 삭을 든다 */
  'gaema': function (c, k, s) {
    horse(c, '#4d3a2c', s, '#1d1612');
    c.fillStyle = '#9aa6b1'; c.beginPath(); c.moveTo(14, 40); c.lineTo(52, 35); c.lineTo(86, 28); c.lineTo(101, 6); c.lineTo(113, 12); c.lineTo(110, 36); c.lineTo(104, 76); for (var i = 0; i <= 8; i++) c.lineTo(104 - i * 10.6 - 2, 76 + (i % 2 ? 0 : 5)); c.lineTo(15, 74); c.closePath(); c.fill();
    lamel(c, 17, 103, 42, 78, 6, 'rgba(24,32,42,.5)'); line(c, k, 4.4, [17, 77, 103, 77]); line(c, 'rgba(24,32,42,.5)', 1.4, [92, 26, 109, 30]); line(c, 'rgba(24,32,42,.5)', 1.4, [97, 16, 111, 21]);
    poly(c, '#d3dae1', [106, 0, 114, -3, 126, 8, 132, 20, 129, 27, 118, 20, 108, 12]); oval(c, '#16110d', 117.5, 10.5, 2.1); line(c, '#d8322c', 3.4, [110, 0, 106, -11]);
    rider(c, '#c1cad3', k, 1); poly(c, k, [45, 34, 71, 34, 73, 46, 43, 46]);
    rhead(c, function () { face(c); helmet(c, '#c1cad3', '#d8322c', 'tuft'); });
    line(c, SKIN, 5, [62, 14, 78, 22]); line(c, WOOD, 3.4, [30, 32, 148, 10]); poly(c, '#eef3f7', [146, 6.6, 164, 7, 147, 13.6]); poly(c, '#d8322c', [136, 13, 144, 11.4, 140, 22]);
  },
  /* 신기군: 별무반의 기병 */
  'singi': function (c, k, s) { horse(c, '#7a5636', s, '#2b1c12'); poly(c, k, [40, 36, 78, 34, 80, 52, 38, 54]); line(c, GOLD, 2, [38, 53, 80, 51]); rider(c, '#a9b4bd', '#46624f', 1); rhead(c, function () { face(c); poly(c, '#aab4bd', [32, 21, 34, 13, 41, 7, 48, 13, 50, 21]); line(c, DARK, 3, [29, 21.5, 54, 21.5]); line(c, '#d8322c', 3.4, [41, 8, 41, -1]); }); line(c, SKIN, 5, [62, 14, 80, 18]); line(c, WOOD, 3.2, [44, 34, 128, -4]); poly(c, '#eef3f7', [125, -6.5, 141, -10, 128, .5]); poly(c, k, [110, 4, 124, -2, 118, 12]); },
  'nomad': function (c, k, s) { horse(c, '#8a6a48', s, '#33241a'); poly(c, shade(k, -.25), [42, 36, 76, 34, 77, 48, 41, 50]); rider(c, '#7a6040', '#5a4630', 1); line(c, k, 4, [46, 29, 70, 29]); rhead(c, function () { face(c); poly(c, '#5a4228', [32, 21, 35, 9, 41, 4, 47, 9, 50, 21]); line(c, '#a07c50', 5, [32, 21, 51, 21]); line(c, k, 3, [41, 5, 41, -4]); }); c.save(); c.translate(14, -28); bow(c); c.restore(); }
};

/* 한 번 그려 둔 그림을 돌려 쓴다. 어두운 테두리를 둘러 지도 위에서 또렷하게 보인다 */
var CACHE = {}, TOP = 46;
function sprite(kind, col, st) {
  var key = kind + col + st; if (CACHE[key]) return CACHE[key];
  var hs = HORSE[kind], W = hs ? 176 : 112, H = 100 + TOP + 8, a = D.createElement('canvas'), b = D.createElement('canvas'); a.width = b.width = W; a.height = b.height = H;
  var c = a.getContext('2d'); c.translate(hs ? 6 : 8, TOP); (hs || FOOT[kind] || FOOT.sil)(c, col, st);
  var g = b.getContext('2d'); for (var i = 0; i < 12; i++) g.drawImage(a, Math.cos(i * Math.PI / 6) * 3, Math.sin(i * Math.PI / 6) * 3); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a111b'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.drawImage(a, 0, 0);
  return CACHE[key] = { c: b, w: W, h: H, ax: hs ? 70 : 48, ay: TOP + 98 };
}
function put(c, kind, col, st, x, y, H, dir, rot, al) { var s = sprite(kind, col, st), k = H / 100; c.save(); c.globalAlpha *= al; c.translate(x, y); if (rot) c.rotate(rot); c.scale(dir * k, k); c.drawImage(s.c, -s.ax, -s.ay); c.restore(); }
function flag(c, x, y, H, col, T, dir) { var w = H * .46, h = H * .7, y0 = y - H * 1.95, j; line(c, '#0a111b', H * .11, [x, y, x, y0]); line(c, '#d9c08a', H * .055, [x, y, x, y0]); c.beginPath(); c.moveTo(x, y0); for (j = 0; j <= 5; j++) c.lineTo(x - dir * w * j / 5, y0 + Math.sin(T * 4 - j) * H * .035 * j / 5); for (j = 5; j >= 0; j--) c.lineTo(x - dir * w * j / 5, y0 + h + Math.sin(T * 4 - j) * H * .035 * j / 5 + (j % 2 ? H * .07 : 0)); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#0a111b'; c.lineWidth = Math.max(1, H * .04); c.stroke(); oval(c, 'rgba(255,248,226,.92)', x - dir * w * .5, y0 + h * .46, H * .1); }

/* ═ 병사는 땅 위로만 ═  부대의 길을 처음에 한 번 땅 쪽으로 펴 두고(USAN_TROOPS.road) 그 길을 걷는다. 매 장 가까운 땅을 새로 찾지 않는다(규격 M07).
   그래도 물에 걸리는 병사는 옮기지 않고 그 자리에서 옅어진다. 배로 건너는 먼바다에서는 부대 전체가 옅어진다 */
var DRY = { d: function (x, y) { var d = depth(x, y); return d === 9 ? -1 : d; /* 9 = 자료 바깥(만주·연해주 내륙) */ } };
function roadOf(o, E, half) {
  var TR = root.USAN_TROOPS; if (!TR || !root.HIST_SEA || !root.HIST_SEA.ready()) return null; if (o._rd && o._rdw === E.W) return o._rd; var st = E.st, P = [], i, N = 41, a, b; for (i = 0; i < N; i++) { var q = o.path.k(i / (N - 1)); P.push(st.ll(q.x, q.z)); }
  a = st.xz(P[0][0], P[0][1]); b = st.xz(P[0][0], P[0][1] + .2); a = E.at(a[0], a[1]); b = E.at(b[0], b[1]); var ppd = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) * 5), R = TR.road(DRY, P, [1, 0], { r: clamp(half * .75 / ppd, .04, .4), max: 1.5, wide: 1, sea: [.8, 1.25] }); o._rdw = E.W;
  R.off = P.map(function (p, i) { var t = R.T[i]; return [t[0] - p[0], t[1] - p[1], t[3]]; }); return o._rd = R;
}
/* 화면 좌표가 물 위인지(도, 바다 + · 땅 -) */
function wetAt(E) { var st = E.st, a = st.ll(0, 0), v = st.xz(a[0] + .2, a[1]), w = st.xz(a[0], a[1] + .2), g = st.xz(a[0], a[1]), P1 = E.at(v[0], v[1]), P2 = E.at(w[0], w[1]), P0 = E.at(g[0], g[1]), ax = (P1[0] - P0[0]) * 5, ay = (P1[1] - P0[1]) * 5, bx = (P2[0] - P0[0]) * 5, by = (P2[1] - P0[1]) * 5, D0 = ax * by - ay * bx; if (Math.abs(D0) < 1e-6) return null; var f = function (x, y) { x -= P0[0]; y -= P0[1]; return DRY.d(a[0] + (x * by - y * bx) / D0, a[1] + (y * ax - x * ay) / D0); }; f.ppd = Math.max(1, Math.hypot(bx, by)); return f; }
/* 물에 걸린 병사를 옅게 하고, 부대 전체의 진하기를 돌려준다 */
function ashore(o, E, B, H) {
  if (!B.length || !root.HIST_SEA || !root.HIST_SEA.ready()) return 1; var wet = wetAt(E), out = 0; if (!wet) return 1; var need = -Math.min(.06, H * .22 / wet.ppd);
  B.forEach(function (b) { b.al = 1 - ss(need, need * .08, wet(b.x, b.y)); out += 1 - b.al; });
  if (root.__SEALOG) root.__SEALOG.push({ k: 'army' + (o.id || o.i), n: B.length, sea: B.filter(function (b) { return b.al > .02 && wet(b.x, b.y) > .004; }).length, out: Math.round(out) });
  return clamp(1.6 - out / B.length * 1.6);
}
/* 휴대폰에서 병사 · 말 · 배를 키우는 배율(assets/usan-world/unit-scale.js). 이 편은 본디 병사 키가 25px 이라 상한을 1.5 로 둔다 */
function KU(E) { return root.USAN_SCALE ? root.USAN_SCALE.k(E.W, E.H, 1.5) : 1; }
/* 부대의 자리. 같은 시각에는 한 번만 셈한다: 맞붙는 상대도 이 값을 읽어 서로 비켜 선다 */
function rank(o, E) {
  if (o._rk && o._rk.t === E.T && o._rk.p === E.pct && o._rk.w === E.W) return o._rk; var R = o._rk = { t: E.T, p: E.pct, w: E.W, B: [], sunk: 0 };
  var f = F.fieldFrame(o, E.pct), m = f.m, P = E.at(m.x, m.z), W = E.W, cav = o.unit === 'cavalry', small = o.size < .75 && o.size > .62 ? 1 : 1;
  var H = (W < 520 ? 25 : 31) * clamp(Math.sqrt(E.s / 7), .9, 1.18) * (cav ? 1.12 : 1) * small * KU(E);
  var rd = roadOf(o, E, H * 2), sh = rd ? root.USAN_TROOPS.at(rd.off, f.k) : [0, 0, 0]; R.sunk = 1 - ss(.8, 1.25, sh[2]); if (rd) P = via(E, m.x, m.z, sh);
  var n = cav ? clamp(Math.round(Math.sqrt(o.count) * .5), 4, 7) : clamp(Math.round(Math.sqrt(o.count) * .62), 5, 13);
  if (KU(E) > 1) n = Math.max(cav ? 3 : 4, Math.round(n * root.USAN_SCALE.few(KU(E))));   /* 커진 만큼 수를 줄여 대열이 서로 파고들지 않게 한다(M07) */
  var tx = o.face ? o.face[0] : m.tx, tz = o.face ? o.face[1] : m.tz, Q = E.at(m.x + tx * 3, m.z + tz * 3), dx = Q[0] - P[0], dir = Math.abs(dx) < .25 * Math.hypot(dx, Q[1] - P[1]) ? (o._dir || (dx < 0 ? -1 : 1)) : (dx > 0 ? 1 : -1); o._dir = dir;
  var col = o.formation === 'column', run = o.breakPct != null && E.pct > o.breakPct && o.flee, kf = run ? ss(o.breakPct, o.breakPct + 24, E.pct) : 0, brk = o.breakPct == null ? o.clash + 40 : o.breakPct, fight = o.clash < 100 ? ss(o.clash, o.clash + 3, E.pct) * (1 - ss(brk - 3, brk, E.pct)) : 0;
  R.H = H; R.cav = cav; R.f = f; R.run = run; R.kf = kf; R.fight = fight; R.G = [P[0], P[1]]; R.dir = dir; if (run && kf >= 1) return R;
  var G = [P[0], P[1]]; if (run) { var go2 = E.at(o.flee[0], o.flee[1]); dir = go2[0] >= P[0] ? 1 : -1; G = [mix(P[0], go2[0], kf), mix(P[1], go2[1], kf)]; }
  var losses = clamp(o.losses || 0), le = o.lossToPct != null ? o.lossToPct : o.breakPct != null ? o.breakPct + 10 : Math.min(100, o.endPct + 20), lk = losses ? clamp((E.pct - o.clash) / Math.max(1, le - o.clash)) * losses : 0;
  var rows = n <= 5 ? 2 : 3, per = Math.ceil(n / rows), gx2 = H * (cav ? 1.28 : .66), gy = H * (cav ? .5 : .4), B = R.B, i, go = f.mv > .05 || run, TR = root.USAN_TROOPS; R.per = per; R.gx = gx2; R.half = ((per - 1) / 2 + .5) * gx2 + H * .2; R.tall = rows * gy;
  for (i = 0; i < n; i++) {
    var x, y, r = i % rows;
    if (col) { var back = (Math.floor(i / 2) * H * .82 + H * .2) / E.s, a = o.path.at(clamp(f.k) * o.path.len - back), A = rd ? via(E, a.x, a.z, root.USAN_TROOPS.at(rd.off, clamp(f.k - back / Math.max(1e-6, o.path.len)))) : E.at(a.x, a.z); if (clamp(f.k) * o.path.len < back) continue; /* 두 줄은 길의 양옆으로 벌린다 */ var a2 = o.path.at(clamp(f.k) * o.path.len - back + H * .5 / E.s), A2 = rd ? via(E, a2.x, a2.z, root.USAN_TROOPS.at(rd.off, clamp(f.k - (back - H * .5 / E.s) / Math.max(1e-6, o.path.len)))) : E.at(a2.x, a2.z), vx = A2[0] - A[0], vy = A2[1] - A[1], vl = Math.hypot(vx, vy); if (vl < 1e-3) { vx = 1; vy = 0; vl = 1; } var sd = (i % 2 ? 1 : -1) * H * .27; x = A[0] - vy / vl * sd; y = A[1] + vx / vl * sd * .8; }
    else { var k = Math.floor(i / rows) - (per - 1) / 2; x = G[0] + (k + (r % 2 ? .5 : 0) - .2) * gx2 + (hash(i, 3) - .5) * H * .1; y = G[1] + (r - (rows - 1) / 2) * gy + (hash(i, 4) - .5) * H * .06; }
    /* 걸음은 줄마다 박자를 맞춘다. 싸울 때는 마주 선 두 편이 함께 밀리고 민다(USAN_TROOPS.push) */
    var dead = hash(i, 71 + o.i) < lk, st = go ? Math.floor(E.T * (cav ? 7 : 5) + r * .5) % 2 : 2, bob = go ? Math.abs(Math.sin(E.T * (cav ? 11 : 7.85) + r * .5 * Math.PI)) * H * .022 : 0;
    if (fight && TR) x += fight * TR.push(E.T, r * 1.2) * H * 1.3;
    if (run) { x += (x - G[0]) * kf * .7; y += (y - G[1]) * kf * .9; }
    B.push({ i: i, x: x, y: y, st: st, dead: dead, bob: bob, al: 1 });
  }
  R.dir = dir; R.G = G; return R;
}
/* 무대 좌표의 한 점을 땅 쪽으로 옮긴 만큼(도) 옮겨 화면 좌표로 */
function via(E, x, z, sh) { var l = E.st.ll(x, z), v = E.st.xz(l[0] + sh[0], l[1] + sh[1]); return E.at(v[0], v[1]); }
/* 함께 싸우는 부대의 묶음 {c 가운데에 선 부대, L 나머지}와 저마다의 자리 _sd(-1 왼쪽, 1 오른쪽). 한 번만 정한다
   ① 맞붙는 때(clash)가 3% 안으로 같은 부대끼리 묶는다. 상대가 적혀 있지 않으면 그 자리를 지키던 다른 편과 묶는다 ② 셋 이상이면 가장 많이 잃은 쪽이 가운데에서 협공을 받는다 ③ 왼쪽·오른쪽은 떠난 자리로 정한다 */
function num(v) { return typeof v === 'number' ? v : 0; }
function bouts(o) {
  if (o._bt !== undefined || !o.all) return; var L = o.all.filter(function (f) { return f.path && (f.type === 'army' || f.type === 'charge'); }), G = [], x0 = function (f) { return f.path.k(0).x; }, until = function (f) { return f.untilPct == null ? 999 : f.untilPct; };
  L.forEach(function (f) { f._bt = null; f._sd = 0; }); L.filter(function (f) { return f.clash < 100; }).sort(function (a, b) { return a.clash - b.clash; }).forEach(function (f) { var g = G[G.length - 1]; if (g && f.clash - g[0].clash <= 3) g.push(f); else G.push([f]); });
  G.forEach(function (g) { if (g.length === 1) { var f = g[0], e = f.path.k(1), best = null, bd = 1e9; L.forEach(function (h) { if (h.clash < 100 || h.color === f.color || h.startPct > f.clash || until(h) < f.clash) return; var q = h.path.k(1), d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; best = h; } }); if (best) g.push(best); }
    if (!g.some(function (f) { return f.color !== g[0].color; })) return; var C = g.length > 2 ? g.slice().sort(function (a, b) { return num(b.losses) - num(a.losses); })[0] : g[1], rest = g.filter(function (f) { return f !== C && f.color !== C.color; }); if (!rest.length) return; C._bt = { c: C, L: rest }; rest.forEach(function (f) { f._bt = C._bt; f._sd = x0(f) < x0(C) ? -1 : 1; }); if (rest.length === 1) C._sd = -rest[0]._sd; });
}
/* 다른 부대와 겹치지 않게 비켜설 양 [오른쪽, 아래](px). 맞붙은 적과는 좌우로 마주 서고, 제 편과는 앞뒤로 나누어 선다. 비켜설 쪽은 떠난 자리로 정해 두므로 도중에 바뀌지 않는다 */
function others(o, E, R, f) { if (o.all && R.half && R.kf <= .5) o.all.forEach(function (A) { if (A === o || !A.path || (A.type !== 'army' && A.type !== 'charge')) return; var on = (A.startPct > 0 ? ss(A.startPct, A.startPct + 3, E.pct) : 1) * (A.untilPct == null ? 1 : 1 - ss(A.untilPct, A.untilPct + 3, E.pct)); if (on <= 0) return; var Q = rank(A, E); if (!Q.half || !Q.B.length || Q.kf > .5) return; var T = o._bt; f(A, Q, T && T === A._bt && (T.c === o || T.c === A), on * (1 - ss(.15, .5, Math.max(R.kf, Q.kf)))); }); }
/* 좌우로 벌릴지 앞뒤로 벌릴지: 맞붙는 때의 자리에서 두 편이 모두 땅에 서는 쪽. 부대마다 한 번만 정한다. 옆이 바다면 앞뒤로 마주 선다 */
function north(o, A) { var a = o.path.k(0), b = A.path.k(0); return Math.abs(a.z - b.z) > .05 ? (a.z < b.z ? -1 : 1) : o.i < A.i ? -1 : 1; }
function wide(R, Q) { return R.half + Q.half + (R.cav || Q.cav ? .35 : .15) * R.H; }
function high(R, Q) { return (R.tall + Q.tall) / 2 + (R.cav || Q.cav ? .7 : .5) * R.H; }
function axis(f, C, E) {
  if (f._ax && f._axw === E.W) return f._ax; var wet = root.HIST_SEA && root.HIST_SEA.ready() && wetAt(E); if (!wet) return 'x'; f._axw = E.W; var E2 = Object.create(E), h = f._bt.L.length === 1 ? .5 : 1, sd = f._sd, sg = north(f, C); E2.pct = Math.min(100, Math.max(f.clash < 100 ? f.clash : 0, C.clash < 100 ? C.clash : 0)); var R = rank(f, E2), Q = rank(C, E2); f._rk = C._rk = null;
  function dry(G, U, x, y) { var n = 0, k = 0, i, j; for (i = -2; i <= 2; i++) for (j = -1; j <= 1; j++) { n++; if (wet(G[0] + x + i * U.half * .45, G[1] + y + j * U.tall * .4) < 0) k++; } return k / n; }
  var nx = Math.max(0, wide(R, Q) - (R.G[0] - Q.G[0]) * sd), ny = Math.max(0, high(R, Q) - (R.G[1] - Q.G[1]) * sg), X = Math.min(dry(R.G, R, nx * h * sd, 0), dry(Q.G, Q, -nx * (1 - h) * sd, 0)), Y = Math.min(dry(R.G, R, 0, ny * h * sg), dry(Q.G, Q, 0, -ny * (1 - h) * sg)); return f._ax = X >= .85 || X >= Y ? 'x' : 'y';
}
function foeAxis(o, A, E) { return axis(o === o._bt.c ? A : o, o._bt.c, E); }
function besides(o, E, R) { if (R.sx != null) return R.sx; bouts(o); var x = 0, T = o._bt; others(o, E, R, function (A, Q, foe, w) { if (!foe || foeAxis(o, A, E) !== 'x') return; var sd = o._sd || -A._sd, near = 1 - ss(.75, 1.6, Math.abs(R.G[1] - Q.G[1]) / (high(R, Q) + .1 * R.H)), half = T.L.length === 1 ? .5 : o === T.c ? 0 : 1; x += Math.max(0, wide(R, Q) - (R.G[0] - Q.G[0]) * sd) * half * near * sd * w; }); return R.sx = x; }
/* 교대하는 두 부대는 서로 밀지 않는다. 앞 부대가 1.5% 안에 먼저 옅어지고, 다음 부대는 그 뒤에 나타난다. 돌려주는 값은 진하기 0~1 */
function relay(A, B) { return A.untilPct != null && B.startPct > 0 && B.startPct >= A.untilPct - .5 && B.startPct < A.untilPct + 3; }
function turnA(o, pct) { var v = 1; if (o.all) o.all.forEach(function (A) { if (A === o || !A.path || (A.type !== 'army' && A.type !== 'charge')) return; if (relay(o, A)) v = Math.min(v, 1 - ss(o.untilPct, o.untilPct + 1.5, pct)); if (relay(A, o)) v = Math.min(v, ss(A.untilPct + 1.5, A.untilPct + 3, pct)); }); return v; }
/* 앞뒤로 나누어 서기: 화면에 있는 부대를 한꺼번에 놓고 겹치는 만큼 서로 밀어 여덟 번 고른다. 그 장의 자리만으로 셈하므로 되감아도 같다 */
function stack(o, E) {
  var K = o.all._ys; if (K && K.t === E.T && K.p === E.pct && K.w === E.W) return K; K = o.all._ys = { t: E.T, p: E.pct, w: E.W, y: {} }; var L = [], P = [], i, j, n;
  o.all.forEach(function (A) { if (!A.path || (A.type !== 'army' && A.type !== 'charge')) return; /* 막 나타난 부대도 처음부터 제자리에 선다. 남을 미는 힘(on)만 서서히 커진다 */ if (E.pct < A.startPct || (A.untilPct != null && E.pct > A.untilPct + 6)) return; var Q = rank(A, E); if (!Q.half || !Q.B.length || Q.kf > .5) return; L.push({ o: A, R: Q, x: Q.G[0] + besides(A, E, Q), y: Q.G[1], y0: Q.G[1], out: A.untilPct != null && E.pct > A.untilPct, kw: 1 - ss(.15, .5, Q.kf) }); });
  for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) { var a = L[i], b = L[j], T = a.o._bt, foe = T && T === b.o._bt && (T.c === a.o || T.c === b.o); if ((foe && foeAxis(a.o, b.o, E) === 'x') || relay(a.o, b.o) || relay(b.o, a.o)) continue; var w = 1 - ss(1.1, 1.4, Math.abs(a.x - b.x) / (a.R.half + b.R.half)); if (w <= 0) continue; var m = foe && T.L.length > 1 ? (a.o === T.c ? .25 : .75) : .5; P.push([a, b, north(a.o, b.o), high(a.R, b.R), w * a.kw * b.kw, m]); /* 달아나는 부대는 서서히 놓아준다 */ }
  function onAt(A, p) { return (A.startPct > 0 ? ss(A.startPct, A.startPct + 3, p) : 1) * (A.untilPct == null ? 1 : 1 - ss(A.untilPct, A.untilPct + 6, p)); }
  function solve(p) { L.forEach(function (q) { q.y = q.y0; q.w = onAt(q.o, p); }); for (n = 0; n < 8; n++) P.forEach(function (q) { var d = Math.max(0, q[3] - (q[0].y - q[1].y) * q[2]) * q[4]; q[0].y += d * q[5] * q[2] * q[1].w; q[1].y -= d * (1 - q[5]) * q[2] * q[0].w; }); }
  /* 물러나는 부대는 떠날 때 비켜서 있던 만큼 그대로 비켜선 채 옅어진다 */ L.forEach(function (q) { if (q.out) { solve(q.o.untilPct); q.yh = q.y; } }); solve(E.pct); L.forEach(function (q) { if (q.out) q.y = q.yh; });
  L.forEach(function (q) { K.y[q.o.i] = q.y - q.R.G[1]; }); return K;
}
function apart(o, E, R) { bouts(o); return [besides(o, E, R), o.all ? stack(o, E).y[o.i] || 0 : 0]; }
function army(c, o, E) {
  var R = rank(o, E), B = R.B, H = R.H, G = R.G, f = R.f, cav = R.cav, run = R.run, kf = R.kf, dir = R.dir, per = R.per, gx2 = R.gx, L = o._lk || (o._lk = looks(o)), sunk = R.sunk * turnA(o, E.pct), i; if (!B.length || sunk <= .02) return;
  if (G[0] < -160 || G[1] < -160 || G[0] > E.W + 160 || G[1] > E.H + 160) return;
  var mvx = apart(o, E, R), sx = mvx[0], clash = R.fight > .01; if (sx || mvx[1] || clash) { if (!run && o._sd && o._bt && Math.abs(sx) + Math.abs(mvx[1]) > H * .1) dir = -o._sd; B = B.map(function (b) { var q = {}; for (var k in b) q[k] = b[k]; q.x += sx; q.y += mvx[1]; return q; }); G = [G[0] + sx, G[1] + mvx[1]]; } else B = B.slice();
  sunk *= ashore(o, E, B, H); if (sunk <= .02) return;
  B.sort(function (a, b) { return a.y - b.y || a.i - b.i; });
  var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, base = c.globalAlpha * sunk * (o.a == null ? 1 : o.a) * (run ? 1 - ss(.65, 1, kf) : 1), mid = Math.floor(B.length / 2); c.globalAlpha = base;
  B.forEach(function (b) { if (b.al < .02) return; c.fillStyle = 'rgba(4,8,14,' + (.38 * b.al).toFixed(3) + ')'; c.beginPath(); c.ellipse(b.x, b.y, H * (cav ? .55 : .27), H * .1, 0, 0, 7); c.fill(); });
  if ((cav || run) && (f.mv > 0 || run)) for (i = 0; i < 14; i++) { var z = (E.T * .9 + hash(i, 9)) % 1, w = B[i % B.length]; if (!w) break; if (w.al < .5) continue; c.fillStyle = 'rgba(222,200,160,' + (.3 * (1 - z)).toFixed(3) + ')'; c.beginPath(); c.arc(w.x - dir * H * (.5 + z * .8), w.y - H * .05 - z * H * .16, H * (.08 + .2 * z), 0, 7); c.fill(); }
  B.forEach(function (b, j) {
    if (b.al < .02) return; if (root.__TROOPS) root.__TROOPS.push([o.i, b.i, b.x, b.y, H, base * b.al, dir > 0 ? 0 : Math.PI, cav ? 1 : 0, b.dead ? 1 : 0, o.color]);
    if (j === mid && !run) flag(c, b.x - dir * H * .3, b.y - 1, H, o.color, E.T, dir);
    put(c, L[b.i % L.length], o.color, b.st, b.x, b.y - b.bob, H, dir, b.dead ? -dir * 1.35 : 0, (b.dead ? .55 : 1) * b.al);
    x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y);
  });
  BOX.units = BOX.units.filter(function (b) { return b.o !== o; }); if (B.length) BOX.units.push({ o: o, p: E.pct, x: x0 - H * .45, y: y0 - H * 1.05, w: x1 - x0 + H * .9, h: y1 - y0 + H * 1.12 });
  if (clash && !run) for (i = 0; i < 6; i++) { var zz = (E.T * 1.7 + hash(i, 6)) % 1, R = H * .22 * (1 - zz), sx = G[0] + dir * per * gx2 * .5 + (hash(i, 12) - .5) * H * .7, sy = G[1] - H * .5 + (hash(i, 13) - .5) * H * 1.1; line(c, 'rgba(255,236,180,' + (1 - zz) + ')', 1.6, [sx - R, sy - R, sx + R, sy + R]); line(c, 'rgba(255,236,180,' + (1 - zz) + ')', 1.6, [sx + R, sy - R, sx - R, sy + R]); }
}

/* ═ 바다 ═  배는 육지 위에 서지 않는다.
   지도가 실제로 그리는 해안선(window.HIST_LAND)으로 해안까지의 거리 자료를 만들고, 모든 배의 자리를 여기에 비추어 바다로 밀어낸다.
   새 해전을 넣을 때도 따로 할 일은 없다. 다만 항로 자체를 트인 바다로 잡아야 편대 모양이 흐트러지지 않는다 */
var SEA = null, SB = { x: 119, y: 31.6, w: 14, h: 10.4, s: .0125, k: .8 };
function edt(f, n) { var d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), k = 0, q, s; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (q = 1; q < n; q++) { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; } return d; }
function dist2(on, W, H) { var g = new Float32Array(W * H), i, x, y; for (i = 0; i < W * H; i++) g[i] = on[i] ? 0 : 1e9; for (x = 0; x < W; x++) { var c = new Float32Array(H); for (y = 0; y < H; y++) c[y] = g[y * W + x]; c = edt(c, H); for (y = 0; y < H; y++) g[y * W + x] = c[y]; } for (y = 0; y < H; y++) g.set(edt(g.slice(y * W, y * W + W), W), y * W); return g; }
function sea() {
  if (SEA) return SEA; var L = root.HIST_LAND; if (!L) return null;
  /* 가로는 위도 36.5° 의 비율(0.8)로 줄여 가로세로 거리가 같은 격자를 쓴다 */ var W = Math.round(SB.w * SB.k / SB.s), H = Math.round(SB.h / SB.s), cv = D.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d', { willReadFrequently: true }), i; c.fillStyle = '#fff';
  L.forEach(function (P) { c.beginPath(); P.forEach(function (r) { for (i = 0; i < r.length; i += 2) { var x = (r[i] - SB.x) * SB.k / SB.s, y = (SB.y + SB.h - r[i + 1]) / SB.s; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); }); c.fill('evenodd'); });
  var I = c.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H), b = new Uint8Array(W * H); for (i = 0; i < W * H; i++) { a[i] = I[i * 4 + 3] > 90 ? 1 : 0; b[i] = 1 - a[i]; } var da = dist2(a, W, H), db = dist2(b, W, H), d = new Float32Array(W * H); for (i = 0; i < W * H; i++) d[i] = (a[i] ? -Math.sqrt(db[i]) : Math.sqrt(da[i])) * SB.s; return SEA = { d: d, W: W, H: H };
}
/* 해안까지의 거리(위도 기준 도). 바다는 +, 육지는 - */
function depth(lon, lat) { var S = sea(); if (!S) return 9; var x = (lon - SB.x) * SB.k / SB.s - .5, y = (SB.y + SB.h - lat) / SB.s - .5; if (x < 1 || y < 1 || x > S.W - 3 || y > S.H - 3) return 9; var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, o = j * S.W + i, d = S.d; return (d[o] * (1 - u) + d[o + 1] * u) * (1 - v) + (d[o + S.W] * (1 - u) + d[o + S.W + 1] * u) * v; }
/* 해안에서 r 도 넘게 떨어진 가장 가까운 바다로 */
function toSea(lon, lat, r) { for (var n = 0; n < 60; n++) { var d = depth(lon, lat); if (d >= r) break; var e = .02, gx = (depth(lon + e / SB.k, lat) - depth(lon - e / SB.k, lat)), gy = (depth(lon, lat + e) - depth(lon, lat - e)), l = Math.hypot(gx, gy); if (l < 1e-5) { gx = -.4; gy = -1; l = 1.08; } var st = Math.max(.008, Math.min(.05, (r - d) * .7)); lon += gx / l * st / SB.k; lat += gy / l * st; }
  /* 만이나 섬 사이에 갇히면 둘레를 돌며 가장 가까운 트인 바다를 찾는다 */ if (depth(lon, lat) < r * .7) for (var R = .04; R < 2.4; R += .04) for (n = 0; n < 28; n++) { var x = lon + Math.cos(n / 28 * 6.283) * R / SB.k, y = lat + Math.sin(n / 28 * 6.283) * R; if (depth(x, y) >= r) return [x, y]; }
  return [lon, lat]; }
root.HIST_SEA = { depth: depth, toSea: toSea, ready: function () { return !!sea(); } };

/* ═ 배 ═  ships.webp: 가로 7종(판옥선·거북선·안택선·관선·정크·서양 군함·구축함) × 세로 2(오른쪽·왼쪽), 한 칸 192×160, 물에 닿는 점 (96,118) */
var FL = {}, IMG = null, CELL = [192, 160], KIND = { panok: 0, turtle: 1, atake: 2, seki: 3, junk: 4, sol: 5, dd: 6 }, WIDE = { sol: 1.25, dd: 1.6, junk: 1.2 };
function img() { if (!IMG) { IMG = new Image(); IMG.src = BASE + 'ships.webp?v=1.1'; } return IMG.complete && IMG.naturalWidth ? IMG : null; }
function shipOf(o, i) { var w = who(o.color); if (o.ship === 'turtle') return 'turtle'; if (o.ship === 'destroyer' || o.ship === 'battleship') return 'dd'; if (o.ship === 'line') return 'sol'; if (w === 'joseon') return 'panok'; if (w === 'japan') return i % 3 ? 'seki' : 'atake'; return 'junk'; }
/* 편대의 자리: 겹치지 않게 간격을 벌리고, 하나씩 바다로 옮긴 뒤 화면 좌표로 돌려준다 */
function lay(o, E) {
  if (o._t === E.T && o._p === E.pct && o._w === E.W && o._Q) return o._Q; var st = E.st, N = [], i, P0 = E.at(0, 0), a = st.ll(0, 0), b = st.xz(a[0], a[1] + .1), P1 = E.at(b[0], b[1]), ppd = Math.max(1, Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) * 10);
  var tn = now(), w = clamp(5.4 * o.size * E.s, E.W < 520 ? 19 : 26, E.W < 520 ? 34 : 50) * KU(E), gs = clamp(w * .78 / Math.max(1, (o.gap || w / E.s) * .55 * E.s), 1, 2.6 * KU(E)), mx = 0, mz = 0, jump = o._p == null || Math.abs(E.pct - o._p) > 1.2; if (jump || !o._off) o._off = {};
  for (i = 0; i < o.count; i++) { var q = F.navalPos(o, i, E.pct); N.push({ i: i, q: q }); mx += q.x / o.count; mz += q.z / o.count; }
  N.forEach(function (n) { var x = mx + (n.q.x - mx) * gs, z = mz + (n.q.z - mz) * gs, l = st.ll(x, z), r = w * .72 / ppd, t = toSea(l[0], l[1], r), dx = t[0] - l[0], dy = t[1] - l[1], ky = 's' + scene() + '/' + o.i + '/' + n.i; if (jump) delete SEAT[ky];
    /* 밀려나는 양은 부드럽게 바꾸되, 그 사이에도 땅에는 오르지 않는다. 먼 자리로 바뀌면 옅어졌다 그 자리에서 떠오른다 */ var sq = glide(ky, tn, dx * SB.k, dy, 1 / ppd, 60), wq = pull(function (x, y) { return depth(l[0] + x, l[1] + y) >= r * .8; }, sq.x / SB.k, sq.y, dx, dy), gq = [(wq[0] - sq.x / SB.k) * SB.k * ppd, (wq[1] - sq.y) * ppd], vq = o._off[n.i]; if (!vq || tn < vq.t || tn - vq.t > .4) vq = { a: 1 }; else { vq.a = Math.min(1, vq.a + Math.min(.05, tn - vq.t) / .25); if (Math.hypot(gq[0] - vq.g[0], gq[1] - vq.g[1]) > 2.5) vq.a = 0; } vq.t = tn; vq.g = gq; o._off[n.i] = vq; n.al = ST ? sq.a * vq.a : 1; dx = wq[0]; dy = wq[1]; n.ll = [l[0] + dx, l[1] + dy]; var v = st.xz(n.ll[0], n.ll[1]), P = E.at(v[0], v[1]), A = E.at(v[0] + n.q.tx * 2, v[1] + n.q.tz * 2); n.x = P[0]; n.y = P[1]; var hd = A[0] - P[0], od = o._d || (o._d = {}), h0 = jump ? 0 : od[n.i]; n.d = od[n.i] = h0 && Math.abs(hd) < Math.hypot(hd, A[1] - P[1]) * .25 ? h0 : hd >= 0 ? 1 : -1; });
  if (root.__SEALOG) N.forEach(function (n) { root.__SEALOG.push({ k: 'fleet' + o.i + '/' + n.i, d: +depth(n.ll[0], n.ll[1]).toFixed(3) }); });
  N.w = w; o._Q = N; o._t = E.T; o._p = E.pct; o._w = E.W; return N;
}
function fleet(c, o, E, I) {
  var Q = lay(o, E), w = Q.w; FL[o.id || 'f' + o.i] = { p: E.pct, w: w, q: Q, o: o }; var base = c.globalAlpha * (o.a == null ? 1 : o.a);
  Q.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (b) {
    if (b.x < -80 || b.y < -80 || b.x > E.W + 80 || b.y > E.H + 80 || b.q.sink >= 1) return; var k = shipOf(o, b.i), z = WIDE[k] || 1, ww = w * 1.55 * z, h = ww * CELL[1] / CELL[0], q = b.q, bob = Math.sin(E.T * 1.8 + b.i * 1.3) * w * .02; var al = base * (b.al == null ? 1 : b.al); c.globalAlpha = al * (1 - ss(.6, 1, q.sink));
    if (q.v > .05) { c.strokeStyle = 'rgba(224,244,250,.5)'; c.lineWidth = 1.2; [0, 1].forEach(function (k) { c.beginPath(); c.moveTo(b.x + b.d * w * .3, b.y + 1 + k * 2); c.quadraticCurveTo(b.x - b.d * w * .3, b.y + 3 + k * 3, b.x - b.d * w * (1 + k * .15), b.y + 2 + k * 4); c.stroke(); }); }
    c.fillStyle = 'rgba(214,238,246,.3)'; c.beginPath(); c.ellipse(b.x, b.y + 1, w * .5, w * .09, 0, 0, 7); c.fill();
    c.save(); c.translate(b.x, b.y + bob); if (q.sink > 0) { c.beginPath(); c.rect(-ww, -h, ww * 2, h + w * .06); c.clip(); c.translate(0, q.sink * h * .5); c.rotate(b.d * q.sink * .5); }
    c.drawImage(I, KIND[k] * CELL[0], (b.d > 0 ? 0 : 1) * CELL[1], CELL[0], CELL[1], -ww * .5, -h * 118 / 160, ww, h); c.restore();
    if (q.burn > .02) for (var j = 0; j < 6; j++) { var y = (E.T * .5 + j / 6) % 1; c.globalAlpha = al * q.burn * (1 - y) * .7; c.fillStyle = j % 2 ? '#5b5552' : '#ff8a3a'; c.beginPath(); c.arc(b.x + (hash(j, 3) - .5) * w * .4 + y * w * .3, b.y - w * .2 - y * w * .7, w * (.07 + .16 * y), 0, 7); c.fill(); }
  });
}
/* 포격: 옮겨진 배의 자리에서 쏘고 옮겨진 배의 둘레에 떨어진다 */
function barrage(c, o, E) {
  var A = lay(o.A, E), B = lay(o.B, E), w = A.w, n = Math.min(26, Math.max(8, Math.round(o.count / 4))), live = B.filter(function (b) { return b.q.sink < .5; }), al = c.globalAlpha * (o.a == null ? 1 : o.a); if (!live.length) return;
  for (var i = 0; i < n; i++) { var t = E.T * .55 + hash(i, 31), m = Math.floor(t), z = t - m, a = A[Math.floor(hash(i, m % 97 + 3) * A.length)], b = live[Math.floor(hash(i, m % 89 + 7) * live.length)], x1 = b.x + (hash(i, m % 83) - .5) * w * 1.3, y1 = b.y + (hash(i, m % 79 + 1) - .5) * w * .7, x0 = a.x + a.d * w * .1, y0 = a.y - w * .2, r = z / .45; c.globalAlpha = al;
    if (z < .12) { c.fillStyle = 'rgba(255,206,110,' + (1 - z / .12) + ')'; c.beginPath(); c.arc(x0, y0, w * .24, 0, 7); c.fill(); } if (z < .6) { c.fillStyle = 'rgba(232,228,220,' + (.34 * (1 - z / .6)).toFixed(3) + ')'; c.beginPath(); c.arc(x0, y0 - z * w * .4, w * (.12 + .5 * z), 0, 7); c.fill(); }
    if (r < 1) { c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(mix(x0, x1, r), mix(y0, y1, r) - Math.sin(r * Math.PI) * w * 1.1, 1.7, 0, 7); c.fill(); } else if (z < .68) { var e = (z - .45) / .23; c.strokeStyle = 'rgba(236,250,255,' + (1 - e) + ')'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x1, y1, w * .45 * e, w * .24 * e, 0, 0, 7); c.stroke(); } }
}

/* 원래 모듈이 등록될 때 표준 그리기만 갈아 끼운다 */
var reg = F.register;
F.register = function (name, def) {
  var T = def.types;
  if (name === 'field') { var old = T.army.draw2d, fn = function (c, o, E) { if (F.fieldFrame) army(c, o, E); else old(c, o, E); }; T.army.draw2d = fn; T.charge.draw2d = fn; }
  if (name === 'naval') {
    var fl = T.fleet.draw2d, ba = T.barrage.draw2d, hid = function (o) { return o.cine && root.HIST_CINE && root.HIST_CINE.covers(o.cine); };
    T.fleet.draw2d = function (c, o, E) { if (hid(o)) return; var I = img(); if (I) fleet(c, o, E, I); };
    T.barrage.draw2d = function (c, o, E) { if (hid(o)) return; if (o.A && o.B) barrage(c, o, E); else ba(c, o, E); };
  }
  reg(name, def);
};
root.HIST_UNITS = { fleets: FL, sprite: sprite, foot: Object.keys(FOOT), horse: Object.keys(HORSE), img: img };
})(window);
