/* 한국사 유물 3D 연결 v1.1 (2026-12-31)
   쓰는 법: <script src="assets/relics/relic-link.js" defer></script> 한 줄.
   우산스펙 한능검(usanspec/cert/history)은 같은 주소 안이라 <script src="/assets/relics/relic-link.js" defer></script> 한 줄. 파일은 이 폴더 한 곳에만 둔다.
   · UsanRelics.show('geobukseon')            유물 띄우기 (자리·자동 닫힘은 relic-viewer.js 규칙을 따른다)
   · UsanRelics.show('jikji', { hold: true })  닫을 때까지 유지
   · UsanRelics.hide() / UsanRelics.ids
   유물 모형 파일(relic-viewer.js)은 처음 부를 때 한 번만 내려받는다. 부르지 않으면 화면도 전송량도 그대로다.
   보이는 단추는 이미 있는 설명 카드의 맨 끝 한 줄뿐이고, 설명이 한국어라 한국어 화면에서만 나온다. ?clean=1 에서는 붙지 않는다. */
(function () {
  'use strict';
  if (window.UsanRelics) return;
  var D = document, R = D.documentElement, BASE = new URL('.', D.currentScript.src).href;
  var NAME = {
    comb_pottery: '빗살무늬토기', misongri_pottery: '미송리식 토기', bipa_dagger: '비파형동검', slender_dagger: '세형동검', dolmen: '고인돌',
    gwanggaeto_stele: '광개토대왕릉비', geumgwan_crown: '금관총 금관', baekje_incense_burner: '백제 금동대향로', jinmyosu: '무령왕릉 진묘수', cheomseongdae: '첨성대',
    bulguksa_pagodas: '석가탑 · 다보탑', seongdeok_bell: '성덕대왕신종', celadon_maebyeong: '상감 청자 매병', tripitaka_block: '팔만대장경 판', jikji: '직지심체요절',
    hunminjeongeum: '훈민정음 해례본', cheugugi: '측우기', angbuilgu: '앙부일구', geobukseon: '거북선', daedongyeojido: '대동여지도'
  };
  /* 한국사 지도 25장면(0부터) → 그 무렵의 유물 */
  var SCENES = {
    0: ['bipa_dagger', 'misongri_pottery', 'dolmen', 'slender_dagger'], 4: ['gwanggaeto_stele'], 5: ['jinmyosu', 'geumgwan_crown'], 7: ['cheomseongdae'], 8: ['baekje_incense_burner'],
    11: ['bulguksa_pagodas', 'seongdeok_bell'], 15: ['celadon_maebyeong'], 16: ['tripitaka_block', 'jikji'], 17: ['hunminjeongeum', 'cheugugi', 'angbuilgu'], 18: ['geobukseon'], 20: ['daedongyeojido']
  };
  /* 우산스펙 한능검 3D 19시대(0부터, #p-line 의 data-e) → 그 시대의 유물. 20종이 모두 한 번 이상 나온다 */
  var ERAS = {
    0: ['comb_pottery', 'bipa_dagger', 'dolmen'], 1: ['bipa_dagger', 'misongri_pottery', 'dolmen', 'slender_dagger'], 4: ['gwanggaeto_stele'], 5: ['geumgwan_crown', 'jinmyosu', 'baekje_incense_burner'],
    6: ['cheomseongdae'], 7: ['bulguksa_pagodas', 'seongdeok_bell'], 10: ['celadon_maebyeong', 'tripitaka_block'], 11: ['jikji'], 12: ['hunminjeongeum', 'cheugugi', 'angbuilgu'], 13: ['geobukseon'], 14: ['daedongyeojido']
  };
  /* 3D 명작관: 지금 보고 있는 항목 이름 → 유물 */
  var MUSEUM = {
    'naval-battles-12-3d': { at: '#name', has: [['한산도', ['geobukseon']]] },
    '100-inventions-3d': { at: '#card h2', has: [['금속 활자', ['jikji']]] }
  };

  var wait = null;
  function viewer() {
    if (window.RelicViewer) return Promise.resolve(window.RelicViewer);
    if (!wait) wait = new Promise(function (ok, no) {
      var s = D.createElement('script'); s.src = BASE + 'relic-viewer.js?v=1.0.0';
      s.onload = function () { ok(window.RelicViewer); };
      s.onerror = function () { wait = null; s.remove(); no(new Error('relic-viewer.js')); };
      D.head.appendChild(s);
    });
    return wait;
  }
  window.UsanRelics = {
    ids: Object.keys(NAME),
    show: function (id, opt) { return viewer().then(function (v) { return v.show(id, opt); }); },
    hide: function () { if (window.RelicViewer) window.RelicViewer.hide(); }
  };

  if (/[?&]clean=1/.test(location.search)) return;
  var page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var isMap = page === 'history-map', isExam = /\/cert\/history\/(index\.html)?$/.test(location.pathname), M = MUSEUM[page];
  if (!isMap && !isExam && !M) return;
  var BOX = isMap ? '#card' : isExam ? '#p-line' : '#mu-more';

  function css() {
    var s = D.createElement('style');
    s.textContent = '.usan-relic{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:14px 0 4px!important;padding:12px 0 0!important;border-top:1px solid rgba(217,180,92,.28)!important;font:600 13px/1.4 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;letter-spacing:0;color:#b7c3da}' +
      '.usan-relic>span{width:100%}.usan-relic :is(button,a){all:unset;box-sizing:border-box;display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border:1px solid rgba(217,180,92,.5);border-radius:8px;color:#f0d48f;font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '.usan-relic a{border-color:transparent;color:#b7c3da;text-decoration:underline;text-underline-offset:3px;padding:0 6px}.usan-relic :is(button,a):focus-visible{outline:2px solid #f4c95d;outline-offset:2px}.usan-relic button[aria-busy=true]{opacity:.55}' +
      '.evs+.usan-relic{border-top:0!important;padding-top:0!important}' +
      '@media(hover:hover){.usan-relic button:hover{background:rgba(217,180,92,.14)}}@media print{.usan-relic{display:none!important}}';
    D.head.appendChild(s);
  }
  function now() {
    if (!/^ko/.test((R.getAttribute('data-lang') || R.lang || 'ko').toLowerCase())) return [];
    if (isMap) {
      try { return SCENES[window.HIST_STAGE.state().scene] || []; } catch (e) { return []; }
    }
    if (isExam) return ERAS[D.querySelector(BOX).dataset.e] || [];
    var e = D.querySelector(M.at), t = e ? e.textContent : '';
    for (var i = 0; i < M.has.length; i++) if (t.indexOf(M.has[i][0]) >= 0) return M.has[i][1];
    return [];
  }
  function row(ids) {
    var d = D.createElement('div'), h = D.createElement('span'), a = D.createElement('a');
    d.className = 'usan-relic'; d.dataset.k = ids.join(); h.textContent = '3D로 보는 유물'; d.appendChild(h);
    ids.forEach(function (id) {
      var b = D.createElement('button'); b.type = 'button'; b.textContent = NAME[id];
      b.onclick = function () {
        b.setAttribute('aria-busy', 'true');
        var off = function () { b.removeAttribute('aria-busy'); };
        addEventListener('relicviewer:show', off, { once: true });
        window.UsanRelics.show(id, { hold: true }).catch(off);
      };
      d.appendChild(b);
    });
    a.href = BASE + 'index.html'; a.textContent = '20종 모두 보기'; d.appendChild(a);
    ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'click', 'keydown'].forEach(function (k) { d.addEventListener(k, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }, { passive: true }); });
    return d;
  }
  function paint() {
    var box = D.querySelector(BOX); if (!box) return;
    var ids = box.childElementCount ? now() : [], old = box.querySelector('.usan-relic'), k = ids.join();
    /* 한능검은 사건 목록 바로 아래(이전·다음 단추 위), 나머지는 카드 맨 끝 */
    var evs = isExam ? box.querySelector('.evs') : null;
    if (old && old.dataset.k === k && (evs ? old.previousElementSibling === evs : old === box.lastElementChild)) return;
    if (old) old.remove();
    if (!ids.length) return;
    if (evs) evs.after(row(ids)); else box.appendChild(row(ids));
  }
  var q = 0;
  function soon() { if (!q) q = requestAnimationFrame(function () { q = 0; paint(); }); }
  (function start(n) {
    var box = D.querySelector(BOX);
    if (!box) { if (n < 600) setTimeout(function () { start(n + 1); }, 100); return; }
    css(); soon();
    new MutationObserver(soon).observe(box, { childList: true, subtree: !isMap, characterData: !isMap });
    new MutationObserver(soon).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
    if (isMap) D.addEventListener('exp:scene', function () { setTimeout(soon, 60); });
  })(0);
})();
