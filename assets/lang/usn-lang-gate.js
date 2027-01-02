/* 우산노트 언어 지원 판정 v1.0 (2027-01-02) — 지도·3D 영상·One Earth·명작관·특집이 함께 쓴다
   · 이 작품에 자료가 없는 언어를 언어 목록과 설정 창에서 회색으로 바꾸고 대각선을 긋는다. 누르면 언어를 바꾸지 않고 '준비 중'만 알린다
   · 어느 언어가 되는지는 여기에 적지 않는다. scripts/build_lang.py 가 자료 파일(본문·자막·MP3)을 보고 만든 availability.json 만 읽는다
     새 작품, 새 언어, 새 음성은 그 표만 다시 만들면 나타난다(?v= 없이 불러 늘 새 표를 받는다)
   · 칸마다 따로 본다: 화면 언어 = 본문(text), 자막 언어 = 자막(subs, 따로 없으면 본문), 음성 언어 = 음성(audio)
     본문은 있고 음성만 없는 언어는 고를 수 있다. 음성 칸이 따로 없는 목록에서는 이름 옆에 사선을 그은 작은 스피커를 둔다
     음성이 한 언어도 없는 작품에는 이 표를 달지 않는다(소리 단추가 이미 '음성 준비 중'을 알린다)
   · 본문이 없는 언어의 주소(?lang=)나 저장된 언어로 들어오면 되는 언어로 바꿔 연다(English → 한국어 차례). 저장된 언어는 그대로 둔다
   · 표를 못 받거나 표에 없는 쪽이면 아무것도 막지 않는다
   · 새 모양의 목록은 단추에 data-usn-lang="ja" (음성 칸이면 data-usn-kind="audio")를 붙이면 저절로 걸린다
   공용 셸(usn-shell.js)과 언어 단추(usannote-lang.js)가 부른다. ?clean=1 에는 붙지 않는다 */
(function () {
  'use strict';
  var W = window, D = document, R = D.documentElement;
  if (W.USN_LANG || /[?&](clean|shorts|still|notext)\b/.test(location.search)) return;
  var HERE = new URL('.', (D.currentScript && D.currentScript.src) || new URL('/assets/lang/', location.href)).href, BASE = new URL('../../', HERE);
  var OPT = '.lng[data-lang],.u3d-langitem[data-lang],.uln-item[data-value],.uwb-langs>.uwb-li,.lang-opt[data-code],.aud-opt[data-aud],.oe-seg>button[lang],.lang>button[lang],.usn-menu>[role=option],[data-usn-lang]';
  var data = null, work = null, langs = [], seen = [];

  /* ───── 표 읽기 ───── */
  function norm(v) {
    v = String(v || '').replace(/_/g, '-').toLowerCase();
    if (/^zh/.test(v)) v = /tw|hk|mo|hant/.test(v) ? 'zh-tw' : 'zh-cn';
    var i, k; for (k = 0; k < 2; k++) { for (i = 0; i < langs.length; i++) if (langs[i].code.toLowerCase() === v) return langs[i].code; v = v.slice(0, 2); }
    return '';
  }
  function key() {
    var p = location.pathname, b = BASE.pathname; try { p = decodeURIComponent(p); } catch (e) {}
    return (p.indexOf(b) === 0 ? p.slice(b.length) : p.replace(/^\//, '')).replace(/\.html$/, '').replace(/(^|\/)index$/, '').replace(/\/$/, '');
  }
  function list(kind, w) { w = w || work; return w ? w[kind] || (kind === 'subs' ? w.text : null) || null : null; }
  /* 되는가. 표에 없어 모르면 true */
  function has(kind, code, w) { var a = list(kind, w === undefined ? work : data && data.works[w]); return !a || a.indexOf(norm(code)) >= 0; }
  function info(code) { return langs.filter(function (l) { return l.code === code; })[0]; }
  function ui() { return (info(norm(R.getAttribute('data-lang') || R.lang)) || info('en') || langs[0]).soon; }
  function words(kind, code) { return ui()[kind].replace('{name}', (info(norm(code)) || { name: code }).name); }

  /* ───── 안내 ───── */
  var tip = null, tipT = 0;
  function toast(s) {
    var g = D.getElementById('goldToast'), e = g;
    if (!e) {
      if (!tip) { tip = D.createElement('p'); tip.id = 'usnLxTip'; tip.setAttribute('role', 'status'); }
      var host = D.fullscreenElement && D.fullscreenElement !== R ? D.fullscreenElement : D.body;
      if (tip.parentNode !== host) host.appendChild(tip);
      e = tip;
    }
    e.textContent = s; void e.offsetWidth; e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(function () { e.classList.remove('on'); }, 2200);
  }

  /* ───── 사선 ───── */
  var SPK = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M21 3L3 21\'/%3E%3C/svg%3E")';
  var css = D.createElement('style'); css.id = 'usnLxCss'; css.textContent =
    '.usn-lx.usn-lx{position:relative;opacity:.58!important;filter:grayscale(1)!important;cursor:not-allowed!important}.usn-lx.usn-lx>*{opacity:1!important}' +
    '.usn-lx.usn-lx::before{content:"";position:absolute;inset:0;margin:0;border:0;border-radius:inherit;pointer-events:none;background:linear-gradient(to bottom right,transparent calc(50% - 1px),currentColor calc(50% - .5px),currentColor calc(50% + .5px),transparent calc(50% + 1px))}' +
    '.usn-la.usn-la{position:relative}.usn-la.usn-la::before{content:"";position:absolute;right:12px;top:50%;width:17px;height:17px;margin-top:-8.5px;pointer-events:none;opacity:.62;background:currentColor;-webkit-mask:'+SPK+' center/contain no-repeat;mask:'+SPK+' center/contain no-repeat}' +
    '.usn-la.usn-la:is([aria-checked=true],[aria-pressed=true],[aria-current=true],[aria-selected=true])::before{right:30px}' +
    '#usnLxTip{position:fixed;z-index:2147483000;left:50%;bottom:max(96px,18vh);transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100vw - 40px);margin:0;padding:10px 16px;border-radius:10px;background:rgba(9,17,32,.95);color:#f3f1ea;font:500 14px/1.5 system-ui,sans-serif;text-align:center;word-break:keep-all;pointer-events:none;opacity:0;transition:opacity .18s}#usnLxTip.on{opacity:1}' +
    '@media(prefers-reduced-motion:reduce){#usnLxTip{transition:none}}';

  function named(t) { t = t.trim(); var l = langs.filter(function (x) { return x.name === t; })[0]; return l ? l.code : ''; }
  function codeOf(b) { if (b.parentNode.matches('.usn-menu') && !b.hasAttribute('data-usn-lang')) return named(b.textContent); return norm(b.getAttribute('data-usn-lang') || b.getAttribute('data-aud') || b.getAttribute('data-code') || b.getAttribute('data-lang') || b.getAttribute('data-value') || (b.hasAttribute('data-value') ? '' : b.lang)); }
  function kindOf(b) { return b.getAttribute('data-usn-kind') || (b.hasAttribute('data-aud') ? 'audio' : b.closest('.uln-val') || (b.closest('.usn-menu') && D.querySelector('[id^=capLang][aria-expanded=true]')) ? 'subs' : 'text'); }
  function set(b, k, v) { if (v == null) { if (b.hasAttribute(k)) b.removeAttribute(k); } else if (b.getAttribute(k) !== v) b.setAttribute(k, v); }
  function off(b, kind, code) {
    if (b.hasAttribute('data-usn-extra')) return true;
    if (has(kind, code)) return false;
    /* 표를 다시 만들기 전에 올라온 지도 음성: map-lang-audio.js 가 장면 파일을 모두 확인했으면 그쪽을 믿는다 */
    var A = kind === 'audio' && code !== langs[0].code && W.USAN_LANG_AUDIO;
    return !(A && A.state().ready.indexOf(code) >= 0);
  }
  function paint(b) {
    var code = codeOf(b), kind, x, tag, L; if (!code) return;
    kind = kindOf(b); x = off(b, kind, code); L = list('audio');
    b.classList.toggle('usn-lx', x);
    if (x) { set(b, 'aria-disabled', 'true'); set(b, 'aria-label', info(code).name + ' (' + ui().label + ')'); b._lx = 1; }
    else if (b._lx) { b._lx = 0; set(b, 'aria-disabled', null); set(b, 'aria-label', null); }
    tag = !x && kind === 'text' && L && L.length && L.indexOf(code) < 0 && !D.querySelector('.aud-opt');
    b.classList.toggle('usn-la', !!tag); set(b, 'title', tag ? words('audio', code) : null);
  }
  /* 언어 목록에는 더했지만 이 쪽의 목록에는 아직 없는 언어: 사선을 그은 칸으로 보여 준다 */
  function extra(box) {
    var all = [].filter.call(box.children, function (b) { return b.matches(OPT); }), got = all.map(codeOf), one = all.filter(function (b) { return !b.matches('[aria-checked=true],[aria-pressed=true],[aria-selected=true],[aria-current=true]'); }).pop() || all[0];
    if (got.filter(Boolean).length < 2) return;
    langs.forEach(function (l) {
      if (got.indexOf(l.code) >= 0) return;
      if (one.hasAttribute('data-aud')) { if (W.USAN_LANG_AUDIO && W.USAN_LANG_AUDIO.add) W.USAN_LANG_AUDIO.add([l.code, l.name, l.short || l.code.toUpperCase()]); return; }
      var b = one.cloneNode(false), s = D.createElement('span'); s.textContent = l.name; b.appendChild(s);
      ['id', 'data-code', 'data-lang', 'data-value'].forEach(function (k) { b.removeAttribute(k); });
      ['aria-checked', 'aria-pressed', 'aria-selected', 'aria-current'].forEach(function (k) { if (b.hasAttribute(k)) b.setAttribute(k, 'false'); });
      b.classList.remove('usn-la'); b.lang = l.code; b.style.order = 3; b.setAttribute('data-usn-lang', l.code); b.setAttribute('data-usn-extra', ''); b.setAttribute('data-usn-kind', kindOf(one)); box.appendChild(b);
    });
  }
  function scan() {
    if (!data) return;
    if (W.USAN_LANG_AUDIO && W.USAN_LANG_AUDIO.trust && work && work.audio) W.USAN_LANG_AUDIO.trust(work.audio);
    var boxes = [];
    [].forEach.call(D.querySelectorAll(OPT), function (b) { if (boxes.indexOf(b.parentNode) < 0) boxes.push(b.parentNode); });
    boxes.forEach(function (x) {
      extra(x); [].forEach.call(x.children, function (b) { if (b.matches(OPT)) paint(b); });
      if (seen.indexOf(x) < 0 && !x.matches('.usn-menu')) { seen.push(x); new MutationObserver(soon).observe(x, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-disabled'] }); }
    });
  }
  var due = 0; function soon() { if (!due) due = requestAnimationFrame(function () { due = 0; scan(); }); }

  /* 사선이 그어진 칸은 쪽의 코드보다 먼저 가로챈다 */
  addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (data && e.target.closest(OPT)) scan();   /* 늦게 그려진 목록도 누르는 순간에는 판정이 끝나 있다 */
    var b = e.target.closest('.usn-lx');
    if (!b) { soon(); setTimeout(scan, 120); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var kind = kindOf(b), code = codeOf(b); toast(words(kind, code));
    /* 그 사이 음성이 올라왔는지 지도 쪽에 한 번 더 물어본다 */
    if (kind === 'audio' && W.USAN_LANG_AUDIO && !b.hasAttribute('data-usn-extra') && code !== langs[0].code) W.USAN_LANG_AUDIO.check(code).then(scan);
  }, true);
  addEventListener('keydown', function () { if (data) soon(); }, true);   /* 글쇠로 연 목록 */

  /* ───── 본문이 없는 언어로 들어왔을 때 ───── */
  var MOVED = 'usn_lang_moved', PREF = 'usan_lang';
  function guard() {
    var t = list('text'), c = norm(R.getAttribute('data-lang') || R.lang), q = new URLSearchParams(location.search), m = null, want = norm(q.get('lang'));
    try { m = JSON.parse(sessionStorage.getItem(MOVED)); } catch (e) {}
    if (m && m.at === key()) {
      try { sessionStorage.removeItem(MOVED); if (m.pref) localStorage.setItem(PREF, m.pref); } catch (e) {}
      toast(words('text', m.from)); return;
    }
    if (!t || !t.length || !c) return;
    if (!want) try { want = norm(localStorage.getItem(PREF)); } catch (e) {}
    if (t.indexOf(c) >= 0) { if (want && t.indexOf(want) < 0) toast(words('text', want)); return; }   /* 쪽이 이미 되는 언어로 열었다 */
    var to = t.indexOf('en') >= 0 ? 'en' : t[0], pref = null;
    if (norm(q.get('lang')) === to) return;
    try { pref = localStorage.getItem(PREF); sessionStorage.setItem(MOVED, JSON.stringify({ at: key(), from: c, pref: pref })); } catch (e) { return; }
    q.set('lang', to.toLowerCase()); location.replace(location.pathname + '?' + q + location.hash);
  }

  var ready = fetch(HERE + 'availability.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
    data = j; langs = j.langs; work = j.works[key()] || null; API.langs = langs; API.work = work;
    (D.head || R).appendChild(css); scan(); guard();
    var n = 0, t = setInterval(function () { scan(); if (++n > 120) clearInterval(t); }, 500);   /* 지도는 화면 틀을 스크립트가 나중에 그린다 */
    new MutationObserver(soon).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
    return API;
  }).catch(function () { return API; });
  var API = W.USN_LANG = { version: '1.0', ready: ready, langs: [], work: null, key: key, has: has, say: function (kind, code) { toast(words(kind, code)); }, scan: scan };
})();
