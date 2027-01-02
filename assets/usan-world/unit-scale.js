/* 우산노트 · USAN_SCALE v1.0 (2027-01-02) — 지도 위의 병장기 · 병사 · 말 · 함선을 휴대폰에서 키우는 배율 한 곳
   · 화면의 짧은 변이 480px 이하(휴대폰 세로 · 가로)면 big 배, 900px 이상(노트북 · PC)이면 1배, 그 사이(폴드 · 태블릿)는 고르게 이어진다
   · 편마다 본디 크기가 다르다. 작게 그리던 편은 그대로 big 배를 쓰고, 이미 크게 그리던 편(몽골 · 알렉산드로스)은 k(가로, 세로, 상한)로 상한을 준다
   · 병사의 간격과 대열은 이 배율을 곱한 키로 셈하므로 끼지 않는다(규격 M07). 커진 만큼 대열이 지도를 덮지 않도록 수는 few() 만큼 줄인다
   · 배는 커진 선체로 바다의 너비를 다시 재므로 좁은 바다에서는 저절로 작아진다(M01). 유적과 건물에는 쓰지 않는다(M03)
   · 검사용: 주소에 ?unit=1 을 붙이면 예전 크기, ?unit=1.5 처럼 적으면 그 배율로 본다(1 ~ 1.8)
   지도는 core-v3.js 보다 먼저, One Earth 는 assets/commander-2d/atlas-link.js 보다 먼저 부른다 */
(function (w) {
'use strict';
var BIG = 1.65, LO = 480, HI = 900, MIN = 1.5, MAX = 1.8, q = null;
try { q = new URLSearchParams(w.location.search).get('unit'); } catch (e) {}
q = q !== null && /^\d(\.\d+)?$/.test(q) ? Math.min(MAX, Math.max(1, +q)) : null;
function k(W, H, cap) { var s = Math.min(W || 1e4, H || 1e4), b = q !== null ? q : Math.min(BIG, cap || BIG), t = s <= LO ? 1 : s >= HI ? 0 : (HI - s) / (HI - LO); return 1 + (b - 1) * t; }
/* 커진 만큼 줄이는 수: 1.65배면 약 0.74. 대열이 차지하는 땅은 약 1.4배(길이)까지만 넓어진다 */
function few(x) { return x > 1 ? Math.pow(x, -.6) : 1; }
w.USAN_SCALE = { version: '1.0', BIG: BIG, RANGE: [MIN, MAX], k: k, few: few };
})(window);
