/* 우산노트 3D 영상 · 바깥 5개국어 단추 [KO EN JA ZH-TW ZH-CN] (2027-01-02 사람의 요청 · 로마 제국과 대항해시대 두 편)
   · 한 번 누르면 음성, 자막, 화면 글이 그 자리에서 함께 바뀐다. 페이지를 다시 열지 않고, 재생 중이면 그대로 이어진다
   · 넓은 화면은 아래 재생 막대의 ▶ 옆, 세로 휴대폰은 재생 막대 바로 위 한 줄, 눕힌 휴대폰은 영상 왼쪽의 빈 자리다(자막을 가리지 않는다)
   · 소리: player.js 의 __U3D_SETVOICE(누른 click 안에서 부른다) / 글: 편마다 __U3D_TEXT(받기) · __U3D_RELANG(갈아 끼우기) / 제목과 메뉴: USAN_LIVE5.on(함수)
   · ⚙ · 지구본의 언어 목록도 USAN_LIVE5.set 을 부르므로 어디서 바꿔도 같다. player.js 바로 뒤에 읽는다 */
(function () {
  'use strict';
  var W = window, D = document, R = D.documentElement;
  var L = [['ko', 'KO', '한국어', 'ko'], ['en', 'EN', 'English', 'en'], ['ja', 'JA', '日本語', 'ja'], ['zh-tw', 'ZH-TW', '繁體中文', 'zh-Hant'], ['zh-cn', 'ZH-CN', '简体中文', 'zh-Hans']];
  var STORE = { ko: 'ko', en: 'en', ja: 'ja', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW' };
  var NAME = { ko: '음성과 자막 언어', en: 'Voice and caption language', ja: '音声と字幕の言語', 'zh-tw': '語音與字幕語言', 'zh-cn': '语音与字幕语言' };
  var bar = D.querySelector('#u3d-ui .u3d-bottom'), range = D.getElementById('u3dRange');
  if (!bar || !range || !W.__U3D_SETVOICE) return;
  var cur = String((W.U3DLang && W.U3DLang.cur) || W.__LANG5 || 'ko').toLowerCase(), subs = [], box = D.createElement('div'), btns = {};
  box.className = 'u3d-langs'; box.setAttribute('role', 'group'); box.setAttribute('data-no-i18n', '');
  L.forEach(function (x) {
    var b = D.createElement('button'); b.type = 'button'; b.className = 'u3d-lang5'; b.textContent = x[1]; b.setAttribute('data-voice', x[0]); b.setAttribute('aria-label', x[2]); b.title = x[2]; b.lang = x[3];
    b.addEventListener('click', function () { set(x[0]); });
    btns[x[0]] = b; box.appendChild(b);
  });
  bar.insertBefore(box, range);             /* ▶ 바로 옆. 오른쪽에 두면 가운데 자막의 둘째 줄과 가까워진다 */
  function paint() {
    L.forEach(function (x) { btns[x[0]].setAttribute('aria-pressed', x[0] === cur ? 'true' : 'false'); });
    box.setAttribute('aria-label', NAME[cur]);
  }
  function words(l, left) {
    if (!W.__U3D_TEXT) return;
    /* 이미 받아 둔 글이면 이 자리에서 바로 바꾼다 */
    if (W.__READY && W.__U3D_RELANG && W.__U3D_RELANG(l)) return;
    W.__U3D_TEXT(l).then(function () {
      if (cur !== l) return;
      if (W.__READY && W.__U3D_RELANG) { W.__U3D_RELANG(l); R.setAttribute('lang', R.getAttribute('lang')); }   /* 글이 늦게 왔으면 자막을 읽는 다른 부품(위인 이름표, AI로 더 묻기)에 다시 알린다 */
      else setTimeout(function () { if (cur === l) words(l, left); }, 120);
    }, function () { if (left > 0) setTimeout(function () { if (cur === l) words(l, left - 1); }, 1200); });
  }
  function set(l) {
    if (!btns[l] || l === cur) return;
    cur = l; if (W.U3DLang) W.U3DLang.cur = l;
    W.__U3D_SETVOICE(l);                                        /* 소리 먼저: 휴대폰은 누른 click 안의 play() 만 허락한다 */
    words(l, 3);
    try { localStorage.setItem('usan_lang', STORE[l]); } catch (e) {}
    try { var u = new URL(location.href); if (l === 'ko') u.searchParams.delete('lang'); else u.searchParams.set('lang', l); u.searchParams.delete('t'); history.replaceState(history.state, '', u.href); } catch (e) {}
    L.forEach(function (x) { if (x[0] === l) R.setAttribute('lang', x[3]); });
    paint(); subs.forEach(function (f) { try { f(l); } catch (e) {} });
  }
  paint();
  W.USAN_LIVE5 = { set: set, on: function (f) { subs.push(f); }, get cur() { return cur; } };
  /* 나머지 언어의 글을 한가할 때 미리 받고 이름표 자리도 잘게 나눠 미리 잡아 둔다. 누르면 기다림 없이 바뀐다 */
  var later = W.requestIdleCallback ? function (f) { W.requestIdleCallback(f, { timeout: 4000 }); } : function (f) { setTimeout(f, 300); };
  var wait = setInterval(function () {
    if (!W.__READY) return; clearInterval(wait);
    setTimeout(function () {
      var Q = L.map(function (x) { return x[0]; });
      (function next() { var l = Q.shift(); if (!l) return; if (l === cur || !W.__U3D_TEXT) { next(); return; } W.__U3D_TEXT(l).then(function () { return W.__U3D_PREP ? W.__U3D_PREP(l) : 0; }).then(function () { later(next); }, function () { later(next); }); })();
    }, 1200);
  }, 300);
})();
