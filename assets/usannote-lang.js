/* 우산노트 언어 단추 v1.2 (2027-01-02) — 메인·지도 9편·3D 영상 지도·문의/약관이 함께 쓴다
   모양은 어디서나 같다: 지구본 선 그림 + 작은 ▾, 누르면 딥 네이비·골드 5개국어 목록. 명작관·스페셜은 같은 모양을 usannote-wordbook.css 가 그린다
   1) 이미 있는 언어 단추(#langPill · #hLang · .u3d-langbtn)와 목록은 동작을 그대로 두고 모양만 맞춘다
   · 메인 헤더 2×2 칸의 #langPill 은 ▾ 없이 지구본만 칸 한가운데에 둔다(v1.1)
   0) 지도·명작관·스페셜의 캡슐은 공용 셸(assets/shell)이 같은 모양으로 그린다
   2) 브라우저 기본 <select> 는 화면에서 숨기고 값만 맡긴다. 보이는 단추와 목록은 여기서 만든다
      #lang → 지구본 단추, #capLangSel · #capLang2Sel(지도 자막 언어) → 지금 값이 보이는 단추 */
(function () {
  'use strict';
  if (window.UsannoteLang) return;
  var D = document, R = D.documentElement;
  /* 언어 지원 판정(assets/lang): 자료가 없는 언어에 사선을 긋고 '준비 중'을 알린다. 공용 셸이 없는 3D 영상에서는 이 파일이 부른다 */
  if (!window.USN_LANG && !D.querySelector('script[src*="usn-lang-gate.js"]')) { var lg = D.createElement('script'); lg.src = new URL('lang/usn-lang-gate.js?v=1.0', D.currentScript && D.currentScript.src || location.origin + '/assets/usannote-lang.js').href; lg.async = true; (D.head || R).appendChild(lg); }
  var GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.3-3.8-8.5s1.2-6.1 3.8-8.5z"/></svg>';
  var NAME = { ko: '언어 선택', en: 'Language', ja: '言語', 'zh-tw': '語言', 'zh-cn': '语言' };
  function lang() { var l = (R.getAttribute('data-lang') || R.lang || 'ko').toLowerCase(); return /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 'zh-tw' : 'zh-cn') : NAME[l.slice(0, 2)] ? l.slice(0, 2) : 'en'; }

  var MENU = ':is(#langPop.lang-pop#langPop,.u3d-langmenu.u3d-langmenu.u3d-langmenu,#pv3Menu#pv3Menu,.uln-menu.uln-menu)';
  var ITEM = ':is(.lng.lng,.u3d-langitem.u3d-langitem,.uln-item.uln-item,#pv3Menu>button)';
  var ON = ':is([aria-pressed=true],[aria-checked=true],[aria-current=true])';
  var css =
    /* 작은 ▾ */
    ':is(#hLang,.u3d-langbtn,.uln-btn)::after{content:"";flex:none;width:0;height:0;margin-left:3px;border:3.5px solid transparent;border-top:4.5px solid currentColor;border-bottom:0;opacity:.85;transition:transform .16s}' +
    ':is(#hLang,.u3d-langbtn,.uln-btn)[aria-expanded=true]::after{transform:rotate(180deg)}' +
    '#hLang .lp-caret{display:none}' +
    /* 목록 */
    'html body ' + MENU + '{box-sizing:border-box;padding:6px!important;border:1px solid rgba(244,201,93,.55)!important;border-radius:14px!important;background:#0c1b31!important;color:#fbf7ee!important;box-shadow:0 14px 40px rgba(0,4,14,.5)!important}' +
    'html body ' + MENU + ' ' + ITEM + '{display:flex!important;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;width:100%!important;height:auto!important;min-height:42px!important;margin:0!important;padding:0 14px!important;border:0!important;border-radius:9px!important;background:none!important;color:#fbf7ee!important;font-size:14.5px!important;font-weight:500!important;letter-spacing:0!important;line-height:1.2;text-align:left;cursor:pointer}' +
    'html body ' + MENU + ' ' + ITEM + ON + '{background:rgba(244,201,93,.12)!important;color:#f4c95d!important;font-weight:700!important}' +
    '@media(hover:hover){html body ' + MENU + ' ' + ITEM + ':hover{background:#132745!important}}' +
    'html body ' + MENU + ' ' + ITEM + ':focus-visible{outline:2px solid #f4c95d!important;outline-offset:-2px!important}' +
    'html body ' + MENU + ' ' + ITEM + ON + '::after{content:"";flex:none;width:6px;height:11px;margin:-4px 3px 0 0;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}' +
    'html body ' + MENU + ' :is(.tp-check,.u3d-dot,.tp-title-lang){display:none!important}' +
    /* 메인 */
    'html body #langPop.lang-pop{width:172px;min-width:0}html body #langPop .lang-grid{display:grid;gap:0;margin:0;padding:0;border:0}' +
    /* 어느 화면이든 차례는 한국어 · English · 日本語 · 繁體中文 · 简体中文 */
    '.u3d-langmenu [data-code="zh-TW"],.u3d-langmenu [data-lang="zh-TW"],.u3d-langmenu [data-code="zh-tw"],.u3d-langmenu [data-lang="zh-tw"]{order:1}.u3d-langmenu [data-code="zh-CN"],.u3d-langmenu [data-lang="zh-CN"],.u3d-langmenu [data-code="zh-cn"],.u3d-langmenu [data-lang="zh-cn"]{order:2}' +
    /* 지도 9편: 2열 창 [화면 언어 | 음성 언어](map-lang-audio.js)의 배치는 그대로 두고 색과 단추 모양만 맞춘다 */
    'html body #langPop#langPop.gold-pop{border:1px solid rgba(244,201,93,.55)!important;border-radius:14px!important;background:#0c1b31!important;color:#fbf7ee!important;box-shadow:0 14px 40px rgba(0,4,14,.5)!important}' +
    'html body #langPop.gold-pop h4{color:#f4c95d!important;font-size:12.5px!important;font-weight:700!important}' +
    'html body #langPop.gold-pop :is(.lang-opt,.aud-opt,.aud-mute){border:0!important;border-radius:9px!important;background:none!important;color:#fbf7ee!important;font-size:14px!important;font-weight:500!important}' +
    'html body #langPop.gold-pop :is(.lang-opt[aria-checked=true],.aud-opt[aria-checked=true],.aud-mute[aria-pressed=true]){background:rgba(244,201,93,.12)!important;color:#f4c95d!important;font-weight:700!important}' +
    'html body #langPop.gold-pop .lang-opt>small{display:none!important}' +
    'html body #langPop.gold-pop .lang-opt[aria-checked=true]::after{content:"";flex:none;width:5px;height:10px;margin:-4px 3px 0 0;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}' +
    '@media(hover:hover){html body #langPop.gold-pop :is(.lang-opt,.aud-opt:not([aria-disabled=true]),.aud-mute):hover{background:#132745!important}}' +
    'html body #langPop.gold-pop :is(.cap-row,.cap-row>b,.fs-val){color:#fbf7ee!important}' +
    /* 새로 만든 단추 */
    ':is(select,usn-select).uln-src{display:none!important}' +
    '.uln{position:relative;display:inline-block}' +
    '.uln-btn{display:inline-flex;align-items:center;justify-content:center;gap:0;box-sizing:border-box;min-width:56px;height:44px;margin:0;padding:0 12px;border:1px solid rgba(244,201,93,.55);border-radius:22px;background:rgba(8,19,37,.9);color:#fbf7ee;font:600 14px/1 system-ui,-apple-system,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.uln-btn svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    '.uln-btn[aria-expanded=true]{color:#f4c95d}.uln-btn:focus-visible{outline:2px solid #f4c95d;outline-offset:2px}@media(hover:hover){.uln-btn:hover{color:#f4c95d}}' +
    '.uln-menu{position:absolute;z-index:9999;right:0;top:calc(100% + 6px);width:176px}.uln-menu[hidden]{display:none!important}' +
    /* 값이 보이는 단추(자막 언어): 목록이 그 자리에서 펼쳐진다 */
    '.uln-val{display:block;width:100%}.uln-val .uln-btn{width:100%;height:36px;justify-content:space-between;border-color:rgba(251,247,238,.22);border-radius:9px;background:none}' +
    'html body .uln-val .uln-menu.uln-menu{position:static;width:100%;margin-top:4px;padding:3px!important;border-color:rgba(251,247,238,.22)!important;border-radius:11px!important;background:rgba(251,247,238,.04)!important;box-shadow:none!important}' +
    'html body .uln-val .uln-menu .uln-item.uln-item{min-height:38px!important;font-size:13.5px!important}' +
    '@media(prefers-reduced-motion:reduce){:is(#hLang,.u3d-langbtn,.uln-btn)::after{transition:none}}';
  var st = D.createElement('style'); st.id = 'usnLangCss'; st.textContent = css; (D.head || R).appendChild(st);

  function enhance(sel) {
    if (!sel || sel._uln) return; sel._uln = true;
    var val = sel.id !== 'lang', box = D.createElement('div'), btn = D.createElement('button'), menu = D.createElement('div'), txt = D.createElement('span');
    box.className = 'uln' + (val ? ' uln-val' : ''); btn.type = 'button'; btn.className = 'uln-btn'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    if (val) btn.appendChild(txt); else btn.innerHTML = GLOBE;
    menu.className = 'uln-menu'; menu.hidden = true; menu.setAttribute('role', 'listbox');
    sel.classList.add('uln-src'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    sel.parentNode.insertBefore(box, sel.nextSibling); box.appendChild(btn); box.appendChild(menu);
    function cur() { return sel.options[sel.selectedIndex]; }
    function name() { var o = cur(), n = val ? sel.getAttribute('aria-label') || '' : NAME[lang()]; if (val) txt.textContent = o ? o.textContent.replace(/\s*\([\w-]+\)$/, '') : ''; btn.setAttribute('aria-label', n + (o ? ': ' + o.textContent : '')); btn.title = n; }
    function fill() {
      menu.textContent = '';
      [].forEach.call(sel.options, function (o, i) {
        var b = D.createElement('button'); b.type = 'button'; b.className = 'uln-item'; b.setAttribute('role', 'option'); b.setAttribute('data-value', o.value);
        var on = i === sel.selectedIndex; b.setAttribute('aria-selected', on); b.setAttribute('aria-current', on); if (o.lang || (!val && o.value)) b.lang = o.lang || o.value; b.textContent = o.textContent.replace(/\s*\([\w-]+\)$/, '');
        b.addEventListener('click', function () { sel.selectedIndex = i; open(false); btn.focus({ preventScroll: true }); sel.dispatchEvent(new Event('change', { bubbles: true })); name(); });
        menu.appendChild(b);
      });
    }
    function open(v) { if (v) { fill(); all.forEach(function (f) { if (f !== open) f(false); }); } menu.hidden = !v; btn.setAttribute('aria-expanded', v ? 'true' : 'false'); }
    all.push(open);
    btn.addEventListener('click', function (e) { e.preventDefault(); open(menu.hidden); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); open(false); btn.focus(); return; }
      var d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault();
      if (menu.hidden) open(true); var k = [].indexOf.call(menu.children, D.activeElement), n = menu.children.length;
      menu.children[k < 0 ? Math.max(0, sel.selectedIndex) : (k + d + n) % n].focus();
    });
    D.addEventListener('pointerdown', function (e) { if (!menu.hidden && !box.contains(e.target)) open(false); }, true);
    new MutationObserver(function () { setTimeout(name, 0); }).observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] });
    new MutationObserver(function () { setTimeout(name, 0); }).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
    sel.addEventListener('change', function () { setTimeout(name, 0); });
    name();
  }
  var all = [];
  function scan() {
    if (R.classList.contains('uwb') || D.querySelector('script[data-work]:not([data-work="home"])')) return true;
    [].forEach.call(D.querySelectorAll('select#lang,usn-select#lang,select#capLangSel,select#capLang2Sel'), enhance);
    return !!D.querySelector('.uln');
  }
  window.UsannoteLang = { version: '1.2', enhance: enhance, scan: scan };
  /* 지도는 화면 틀을 스크립트가 나중에 그린다 */
  var n = 0; (function wait() { if (!scan() && n++ < 200) setTimeout(wait, 100); })();
})();
