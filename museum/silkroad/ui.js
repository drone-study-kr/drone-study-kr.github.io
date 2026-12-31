/* 실크로드 3D · 명작관 테마 (2026-12-31)
   assets/theme-map.json 에서 이 편의 바탕(band)과 포인트(color)를 읽어 --cat · --band 로 넘긴다. 바뀔 때 0.4초 ease(페이지의 #sg-css). 값은 그 파일에서만 바꾼다
   오른쪽 위 ⚙ 는 공용 USN_GEAR.dress(assets/shell/usn-shell.js)가 4×2 박스에 입힌 것을 그대로 쓴다 */
(function (d) {
'use strict';
var R = d.documentElement, S = 'silkroad-trade-3d';
fetch('../assets/theme-map.json?v=6').then(function (r) { return r.json(); }).then(function (m) { var c = m.categories, k = Object.keys(c).filter(function (x) { return (c[x].works || []).indexOf(S) >= 0; })[0] || 'museum'; R.style.setProperty('--cat', c[k].color); R.style.setProperty('--band', c[k].band); }).catch(function () {});
})(document);
