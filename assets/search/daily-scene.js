/* 우산노트 홈 '오늘의 한 장면' v1.0 (2027-01-02) — 지도 11편의 장면을 날마다 하나씩 차례로 보여 준다
   · 글은 assets/search/daily-<언어>.json 에서 읽는다. scripts/build_search.py 가 episodes/ 의 제목 · 해 · 설명을 그대로 뽑은 것이라 여기나 그 파일에 손으로 적지 않는다
   · 날짜는 방문자 기기의 달력이다. 자정이 지나면(다른 탭에 다녀와도) 다음 장면으로 바뀐다. 같은 날에는 누구에게나, 어느 언어에서나 같은 장면이다
   · 차례를 다 돌면 처음으로 돌아간다. 저장하는 것도 보내는 것도 없다
   · 누르면 ?scene=번호&lang=언어 로 그 장면을 바로 연다(assets/usannote-deeplink.js). 자료를 못 받으면 카드를 감춘다
   · 그림은 목록 카드의 썸네일을 그대로 쓴다. 공유 단추는 두지 않는다(H06) */
(function (w, d) {
'use strict';
var box = d.getElementById('dailyScene'); if (!box) return;
var R = d.documentElement, HERE = d.currentScript && d.currentScript.src || location.href, LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], got = {}, seen = '';
var TX = {
  head:  ['오늘의 한 장면', 'Scene of the day', '今日の一場面', '今日一景', '今日一景'],
  scene: ['장면 {n}', 'Scene {n}', '場面 {n}', '場景 {n}', '场景 {n}']
};
function li() { var i = LANGS.indexOf(R.getAttribute('data-lang')); return i < 0 ? 0 : i; }
function day() { var t = new Date(); return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5); }
function $(s) { return box.querySelector(s); }
function load(l) {
  return got[l] = got[l] || fetch(new URL('daily-' + LANGS[l].toLowerCase() + '.json', HERE).href).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { return j.rows; }).catch(function (e) { delete got[l]; throw e; });
}
function draw() {
  var l = li(), n = day(), key = l + ':' + n; if (key === seen) return; $('.d1-k').textContent = TX.head[l];
  load(l).then(function (rows) {
    if (l !== li()) return;
    var s = rows[n % rows.length], card = d.querySelector('.card.acc.c34[data-bm="' + s[0] + '"]'), name = card && card.querySelector('h3'), im = card && card.querySelector('.c34-thumb img'), src = im ? im.getAttribute('src') : './assets/thumbs/' + s[0] + '.webp', p = $('.d1-img img');
    seen = key; box.hidden = false; box.href = './' + s[0] + '.html?scene=' + s[1] + '&lang=' + LANGS[l];
    $('.d1-k').textContent = TX.head[l] + ' · ' + s[2]; $('.d1-h').textContent = s[3]; $('.d1-p').textContent = s[4];
    $('.d1-w').textContent = [name ? name.textContent.trim() : '', TX.scene[l].replace('{n}', s[1])].filter(Boolean).join(' · ');
    if (!p) { p = new Image(); p.alt = ''; p.decoding = 'async'; p.draggable = false; $('.d1-img').appendChild(p); }
    if (p.getAttribute('src') !== src) p.src = src;
  }).catch(function () { if (!seen) box.hidden = true; });
}
/* 언어를 바꾸면 목록 카드의 제목이 먼저 바뀐 뒤에 읽는다 */
new MutationObserver(function () { setTimeout(draw, 0); }).observe(R, { attributes: true, attributeFilter: ['data-lang'] });
d.addEventListener('visibilitychange', function () { if (!d.hidden) draw(); }); w.addEventListener('pageshow', draw); w.addEventListener('online', draw);
draw();
})(window, document);
