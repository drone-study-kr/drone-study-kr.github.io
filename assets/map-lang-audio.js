/* 우산노트 지도 9편 공용 · 언어 창 2열(왼쪽 화면 언어 | 오른쪽 음성 언어) v1.1 (2027-01-02)

   음성 파일을 넣는 곳
     한국어      지금 파일 그대로 (예: audio/ww2/scene-01.mp3, audio/docent/bible-01.mp3)
     다른 언어   audio/<편>/<언어>/scene-01.mp3, scene-02.mp3 … 장면 수만큼
                 편   = history · world-civ · roman · ww1 · ww2 · exploration · bible · crusades · money-power
                 언어 = en · ja · zh-tw · zh-cn
     scene-01.mp3 자리에는 0바이트 자리표시가 있다(없는 주소를 물어 콘솔에 404 가 찍히지 않게).
     완성 MP3 로 덮어쓰고 나머지 장면까지 모두 올리면 코드 수정 없이 켜진다. 한 장면이라도 비면 '준비 중' 그대로다.

   규칙
     · 음성을 따로 고르지 않았으면 화면 언어를 따라간다. 화면 언어와 같은 음성을 고르면 다시 '따라가기'가 된다.
     · 따라갈 언어의 파일이 아직 없으면 한국어 녹음이 나온다. 금색 테두리는 언제나 실제로 나오는 음성에만 붙는다.
     · 녹음 파일만 재생한다. 브라우저 기계음은 쓰지 않는다. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var name = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  if (window.USAN_LANG_AUDIO || !/-map$/.test(name)) return;

  var SLUG = name === 'roman-empire-map' ? 'roman' : name.replace(/-map$/, '');
  var KEY = 'usannote_audio_lang_v1';
  var LANGS = [['ko', '한국어', 'KO'], ['en', 'English', 'EN'], ['ja', '日本語', 'JA'], ['zh-TW', '繁體中文', '繁'], ['zh-CN', '简体中文', '简']];
  var CODES = LANGS.map(function (L) { return L[0]; });
  var TX = {
    ko: { title: '음성 언어', mute: '음소거', soon: '준비 중', say: '음성은 준비 중이에요', now: '음성' },
    en: { title: 'Audio', mute: 'Mute', soon: 'Soon', say: 'audio is coming soon', now: 'Audio' },
    ja: { title: '音声', mute: 'ミュート', soon: '準備中', say: 'の音声は準備中です', now: '音声' },
    'zh-TW': { title: '語音', mute: '靜音', soon: '準備中', say: '語音準備中', now: '語音' },
    'zh-CN': { title: '语音', mute: '静音', soon: '准备中', say: '语音准备中', now: '语音' }
  };
  function $(s) { return doc.querySelector(s); }
  function ui() { var l = root.getAttribute('lang') || 'ko'; return CODES.indexOf(l) < 0 ? 'ko' : l; }
  function tx() { return TX[ui()] || TX.en; }
  function nameOf(c) { return LANGS[CODES.indexOf(c)][1]; }

  /* ───── 어떤 음성을 쓸지 ───── */
  var pin = null, ready = { ko: true }, asked = {}, last = 'ko';
  try { pin = localStorage.getItem(KEY); } catch (e) {}
  if (CODES.indexOf(pin) < 0) pin = null;
  function want() { return pin || ui(); }
  function lang() { var w = want(); return ready[w] ? w : 'ko'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function file(c, i) {
    /* 코어 엔진 지도에서 episode.json 의 audio.narration 에 언어 칸을 따로 적었으면 그 주소를 쓴다 */
    var U = window.USN, own = U && U.slot && U.slot(i, c);
    if (own && own !== U.slot(i, '*')) return own;
    return 'audio/' + SLUG + '/' + c.toLowerCase() + '/scene-' + pad(i + 1) + '.mp3';
  }
  /* 언어 목록(assets/lang/languages.json)에 새로 더한 언어. assets/lang/usn-lang-gate.js 가 부른다 */
  var added = {};
  function add(L) {
    if (CODES.indexOf(L[0]) >= 0) return;
    added[L[0]] = true; LANGS.push(L); CODES.push(L[0]);
    try { if (localStorage.getItem(KEY) === L[0]) pin = L[0]; } catch (e) {}
    var list = $('#audList'); if (list) list.textContent = '';
    render(); check(L[0]);
  }
  /* 지원표가 장면마다 파일이 있다고 확인한 언어: 다시 묻지 않고 바로 고를 수 있게 한다 */
  function trust(list) {
    var n = 0; list.forEach(function (c) { if (!ready[c] && CODES.indexOf(c) >= 0) { ready[c] = true; n++; } });
    if (n) settle();
  }

  /* i = 장면 번호(0부터), ko = 그 장면의 한국어 파일 주소 */
  function url(i, ko) { var c = lang(); if (c === 'ko') { koUrl[i] = ko; return ko; } koUrl[i] = ko; return file(c, i); }
  var koUrl = {};

  function real(u) {
    return fetch(u, { method: 'HEAD', cache: 'no-cache' }).then(function (r) {
      var n = r.headers.get('content-length');
      return r.ok && !/text\/html/.test(r.headers.get('content-type') || '') && (n === null || +n >= 1000);
    }).catch(function () { return false; });
  }
  /* 1장면이 진짜 파일일 때만 나머지 장면을 확인한다. 준비되지 않은 언어는 30초 뒤부터 다시 물어본다 */
  function check(c) {
    if (ready[c]) return Promise.resolve(true);
    /* 자리표시가 없는 새 언어는 지원표(assets/lang)에 있을 때만 물어본다. 없는 주소를 물어 콘솔에 404 가 찍히지 않게 */
    if (added[c] && !(window.USN_LANG && window.USN_LANG.has('audio', c))) return Promise.resolve(false);
    var a = asked[c];
    if (a && Date.now() - a.t < 30000) return a.p;
    var p = real(file(c, 0)).then(function (ok) {
      if (!ok) return false;
      var n = (window.ROME && window.ROME.N) || doc.querySelectorAll('#steps .step').length, list = [];
      for (var i = 1; i < n; i++) list.push(real(file(c, i)));
      return Promise.all(list).then(function (r) { return n > 0 && r.every(Boolean); });
    }).then(function (ok) { if (ok) ready[c] = true; settle(); return ok; });
    asked[c] = { t: Date.now(), p: p };
    return p;
  }

  /* ───── 재생 중이거나 멈춰 둔 해설을 새 언어로 바꾼다 ───── */
  function swap() {
    var a = $('#docentAudio'), m = a && /(\d+)\.mp3/.exec(a.src || '');
    if (!m) return;
    var i = +m[1] - 1, playing = !a.paused && !a.ended;
    if (koUrl[i] == null) return;
    a.src = url(i, koUrl[i]);
    if (playing) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function settle() {
    var c = lang();
    if (c !== last) { last = c; swap(); }
    render();
  }

  /* ───── 소리 켬·끔 (재생 바의 스피커와 같은 상태) ───── */
  function soundOn() { try { return !!window.USAN_AUDIO_ON(); } catch (e) { return false; } }
  function toggleSound() {
    var b = $('#uxAudioBtn') || $('#uxAudioFs');
    if (!b) return;
    b.click();
    if (soundOn() && window.UsannoteHUD && window.UsannoteHUD.startVoice) window.UsannoteHUD.startVoice();
    render();
  }

  /* ───── 화면 ───── */
  var toastT = 0;
  function toast(s) {
    var t = $('#goldToast'); if (!t) return;
    t.textContent = s; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }
  function render() {
    var list = $('#audList'), mute = $('#audMute'), h = $('#audTitle'), t = tx(), now = lang();
    if (!list || !mute) return;
    if (!list.firstChild) list.innerHTML = LANGS.map(function (L) {
      return '<button type="button" class="aud-opt" role="radio" data-aud="' + L[0] + '"><span lang="' + L[0] + '">' + L[1] + '</span><small></small></button>';
    }).join('');
    h.textContent = t.title;
    list.setAttribute('aria-label', t.title);
    [].forEach.call(list.children, function (b, i) {
      var c = LANGS[i][0], ok = !!ready[c];
      b.setAttribute('aria-checked', String(c === now));
      b.setAttribute('aria-disabled', String(!ok));
      b.setAttribute('aria-label', LANGS[i][1] + (ok ? '' : ' (' + t.soon + ')'));
      b.lastChild.textContent = ok ? LANGS[i][2] : t.soon;
    });
    mute.setAttribute('aria-pressed', String(!soundOn()));
    mute.lastChild.textContent = t.mute;
  }
  function choose(c) {
    if (!ready[c]) { toast(nameOf(c) + (ui() === 'ja' ? '' : ' ') + tx().say); check(c); return; }
    pin = c === ui() ? null : c;
    try { if (pin) localStorage.setItem(KEY, pin); else localStorage.removeItem(KEY); } catch (e) {}
    settle();
    if (!soundOn()) toggleSound();
    toast(tx().now + ': ' + nameOf(c));
  }

  var css = doc.createElement('style');
  css.textContent =
    '#langPop{box-sizing:border-box;width:312px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}' +
    'html.ux-fs.ux-land #langPop{max-width:calc(100vh - 16px);max-height:calc(100vw - 16px)}' +
    /* 화면 테마(아이보리·세피아 포함)와 상관없이 늘 딥 네이비 바탕에 골드 */
    'html[data-hyb-theme] #langPop,#langPop{background:rgba(14,22,36,.97)!important;color:#f2efe6!important;border-color:rgba(148,188,228,.32)!important}' +
    '#langPop .lang-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 17px;position:relative}' +
    '#langPop .lang-cols::before{content:"";position:absolute;left:50%;top:2px;bottom:0;width:1px;background:rgba(148,188,228,.22)}' +
    '#langPop h4{margin:0 0 7px;white-space:nowrap}' +
    '#langPop .lang-list{gap:5px}' +
    '#langPop :is(.lang-opt,.aud-opt,.aud-mute){box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;min-width:0;height:40px;min-height:0;margin:0;padding:0 9px;border-radius:10px;' +
      'border:1px solid rgba(148,188,228,.24);background:rgba(255,255,255,.04);color:#f2efe6;font-family:inherit;font-size:13px;font-weight:800;line-height:1.25;text-align:left;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '#langPop :is(.lang-opt,.aud-opt) small{flex:0 0 auto;font-size:10px;font-weight:800;color:#a9b8c9}' +
    '#langPop :is(.lang-opt,.aud-opt)[aria-checked="true"],#langPop .aud-mute[aria-pressed="true"]{border-color:var(--gold,#FDE047);color:var(--gold,#FDE047);background:rgba(253,224,71,.1)}' +
    '#langPop :is(.lang-opt,.aud-opt)[aria-checked="true"] small{color:inherit}' +
    '#langPop .aud-opt[aria-disabled="true"]{border-style:dashed;background:none;cursor:default}' +
    '#langPop .aud-opt[aria-disabled="true"]>*{opacity:.62}' +
    '#langPop .aud-opt[aria-disabled="true"] small::before{content:"";display:inline-block;width:5px;height:5px;margin-right:4px;border-radius:50%;background:currentColor;vertical-align:1px}' +
    '#langPop .aud-mute{justify-content:flex-start;margin-top:5px}' +
    '#langPop .aud-mute svg{flex:0 0 auto;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '#langPop :is(.lang-opt,.aud-opt,.aud-mute):focus-visible{outline:2px solid var(--gold,#FDE047);outline-offset:1px}' +
    '#langPop .cap-duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 17px}' +
    '#langPop .cap-row b{white-space:nowrap}' +
    '#langPop .cap-row select{height:34px}' +
    '#langPop .fs-set .cap-row{flex-direction:row;align-items:center;gap:12px}' +
    '#langPop .fs-set .fs-step{flex:0 0 calc(50% + 34px);width:auto}' +
    /* 가로 폰(실제 회전 · 버튼으로 돌린 화면): 자막 2칸과 글씨 크기를 한 줄로 묶어 스크롤 없이 */
    low('@media(max-height:480px){', '', '}') + low('', 'html.ux-fs.ux-land ', '');
  function low(a, h, z) {
    var P = h + '#langPop', G = P + ':not([hidden])';
    return a + G + '{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:0 17px;width:452px;padding:9px 12px 10px}' +
      P + ' .lang-cols{grid-column:1/-1}' + P + ' h4{margin-bottom:5px}' + P + ' .lang-list{gap:4px}' +
      P + ' :is(.lang-opt,.aud-opt,.aud-mute){height:36px}' + P + ' .aud-mute{margin-top:4px}' +
      P + ' .cap-set{margin-top:8px;padding-top:7px}' + P + ' .cap-duo{gap:0 10px}' + P + ' .cap-row select{height:32px}' +
      P + ' .fs-set .cap-row{flex-direction:column;align-items:stretch;gap:4px}' + P + ' .fs-set .fs-step{flex:none;width:100%}' + z;
  }
  doc.head.appendChild(css);

  function boot() {
    var pop = $('#langPop');
    if (!pop || !$('#audList')) return;
    render();
    pop.addEventListener('click', function (e) {
      var b = e.target.closest('.aud-opt');
      if (b) choose(b.getAttribute('data-aud'));
      else if (e.target.closest('#audMute')) toggleSound();
    });
    /* 창을 여는 순간: 소리 상태를 맞추고, 준비되지 않은 언어의 파일이 올라왔는지 본다 */
    new MutationObserver(function () { if (!pop.hidden) { render(); CODES.forEach(check); } }).observe(pop, { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(function () { check(want()); settle(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
    doc.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ux-au,#uxFoldAudio')) setTimeout(render, 0); }, true);
    /* 지도 위 탭은 지도 코드가 click 을 먼저 가로채 창이 닫히지 않았다. 끌지 않은 바깥 탭이면 여기서 닫는다.
       (탭 처리가 끝난 뒤에 닫아야 지도 쪽이 '창이 열려 있음'을 알고 재생을 건드리지 않는다) */
    var from = null, OPENER = '#gLang,#sLang,#hLang,#mLang';
    addEventListener('pointerdown', function (e) {
      from = !pop.hidden && e.target.closest && !e.target.closest('.gold-pop,' + OPENER) ? [e.clientX, e.clientY] : null;
    }, true);
    addEventListener('pointerup', function (e) {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) return;
      from = null;
      setTimeout(function () {
        pop.hidden = true;
        [].forEach.call(doc.querySelectorAll(OPENER), function (b) { b.setAttribute('aria-expanded', 'false'); });
      }, 120);
    }, true);
    check(want()); settle();
  }
  window.USAN_LANG_AUDIO = { version: '1.1', url: url, lang: lang, check: check, add: add, trust: trust,
    state: function () { return { slug: SLUG, screen: ui(), pinned: pin, playing: lang(), ready: CODES.filter(function (c) { return ready[c]; }), sound: soundOn() }; } };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
