/* 우산노트 🔍 바로열기 화면 v1.0 (2027-01-01) — 전편이 함께 쓰는 통합 검색 창(규격 S23)
   · 여는 단추와 '/' 단축키는 assets/shell/usn-shell.js 의 '🔍 바로열기'가 맡고, 이 파일은 그때 처음 온다. 찾기는 USAN_SEARCH.searchQuery() 하나만 부른다(search-engine.js)
   · 결과는 작품 · 사건/장면 · 명언 · 단어로 묶는다. 누르면 그 장면으로 간다: 지금 보는 편이면 그 자리에서 옮기고(USAN_HOP), 다른 편이면 ?scene= · ?item= · ?lang= 주소를 연다(usannote-deeplink.js · usannote-wordbook.js 가 읽는다)
   · 열 때 방문 기록을 한 칸 쌓는다. 뒤로 가기는 창만 닫는다. 다른 편으로 갈 때는 그 칸을 바꿔 쓰므로, 거기서 뒤로 가면 보던 화면으로 바로 돌아온다
   · 색은 usn-shell.js 의 '장르 색'(--usn-cat · --usn-panel …)을 그대로 쓰고 머리줄은 장르 색 60%이다. 찾은 말은 저장하지도 보내지도 않는다 */
(function (w, d) {
'use strict';
if (w.USN_FIND) return;
var ROOT = new URL('../../', d.currentScript.src).href, R = d.documentElement;
var T = {
  name: ['바로열기', 'Search and open', '検索して開く', '搜尋並開啟', '搜索并打开'],
  ph: ['인물, 사건, 연도, 단어', 'People, events, years, words', '人物・出来事・年・用語', '人物、事件、年份、詞彙', '人物、事件、年份、词汇'],
  work: ['작품', 'Works', '作品', '作品', '作品'], scene: ['사건/장면', 'Events and scenes', '出来事・場面', '事件・場景', '事件·场景'], quote: ['명언', 'Quotes', '名言', '名言', '名言'], word: ['단어', 'Words', '用語', '詞彙', '词汇'],
  no: ['장면 {n}', 'Scene {n}', '場面 {n}', '場景 {n}', '场景 {n}'],
  more: ['{n}개 모두 보기', 'Show all {n}', '{n}件すべて表示', '顯示全部 {n} 項', '显示全部 {n} 项'],
  many: ['결과 {n}개', '{n} results', '検索結果 {n}件', '{n} 項結果', '{n} 项结果'],
  none: ['찾은 결과가 없습니다. 더 짧은 낱말이나 연도로 찾아보세요.', 'Nothing found. Try a shorter word or a year.', '見つかりませんでした。短い言葉や年でお試しください。', '找不到結果，請改用較短的詞或年份。', '没有找到结果，请换用较短的词或年份。'],
  fail: ['검색 자료를 받지 못했습니다. 연결을 확인하고 다시 열어 주세요.', 'Could not load the search data. Check your connection and open it again.', '検索データを読み込めませんでした。接続を確認して開き直してください。', '無法載入搜尋資料，請檢查網路後再開啟。', '无法加载搜索数据，请检查网络后重新打开。'],
  hint: ['이렇게 찾아보세요', 'Try one of these', '検索の例', '可以這樣找', '可以这样找'],
  clear: ['지우기', 'Clear', '消去', '清除', '清除'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  keys: ['↑ ↓ 고르기 · Enter 열기 · Esc 닫기', '↑ ↓ to choose · Enter to open · Esc to close', '↑ ↓ で選択 · Enter で開く · Esc で閉じる', '↑ ↓ 選擇 · Enter 開啟 · Esc 關閉', '↑ ↓ 选择 · Enter 打开 · Esc 关闭']
};
var TRY = [['희망봉', '포토시', 'BC 332', '이순신', '위안화', '명언'], ['Cape of Good Hope', 'Potosí', '332 BC', 'Yi Sun-sin', 'yuan', 'quotes'], ['喜望峰', 'ポトシ', '紀元前332年', '李舜臣', '人民元', '名言'], ['好望角', '波托西', '公元前332年', '李舜臣', '人民幣', '名言'], ['好望角', '波托西', '公元前332年', '李舜臣', '人民币', '名言']];
var FIRST = { work: 3, scene: 6, quote: 3, word: 4 }, MAX = 120, WAIT = 60;
var HL = ['ko', 'en', 'ja', 'zh-Hant', 'zh-Hans'];

var CSS = '#usnFind{--c:var(--usn-cat,#56779B);--bg:var(--usn-panel,#101E30);--bg2:var(--usn-panel-2,#1A2B41);--ln:var(--usn-edge,rgba(143,166,196,.36));--hr:var(--usn-hair,rgba(143,166,196,.2));--ac:var(--usn-accent,#F4C95D);--ink:#FBF7EE;--dim:#C3C8D1;' +
'position:fixed;inset:0;z-index:2147483000;box-sizing:border-box;width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:none;color:var(--ink);overflow:hidden;overscroll-behavior:contain;color-scheme:dark;font:500 15px/1.5 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;text-align:left;word-break:keep-all;overflow-wrap:anywhere}' +
'#usnFind:lang(ja),#usnFind:lang(zh){word-break:normal}#usnFind:not([open]){display:none}#usnFind::backdrop{background:rgba(4,9,18,.66)}' +
'#usnFind *,#usnFind *::before{box-sizing:border-box}#usnFind :is(button,input){margin:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:0;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}#usnFind button{cursor:pointer;touch-action:manipulation}#usnFind svg{display:block;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
'#usnFind .f-box{position:absolute;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));max-width:640px;height:calc(var(--vh,100dvh) - 20px - env(safe-area-inset-top,0px));margin:0 auto;display:flex;flex-direction:column;border:1px solid var(--ln);border-radius:16px;background:var(--bg);box-shadow:0 24px 64px rgba(0,0,0,.55);overflow:hidden}' +
'#usnFind .f-hd{flex:none;display:flex;align-items:center;gap:6px;padding:8px;background:color-mix(in srgb,var(--c) 60%,var(--bg))}' +
'#usnFind .f-in{flex:1;min-width:0;display:flex;align-items:center;height:44px;padding:0 2px 0 12px;border:1px solid rgba(255,255,255,.22);border-radius:10px;background:var(--bg)}#usnFind .f-in:focus-within{border-color:#fff}#usnFind .f-in>svg{flex:none;width:18px;height:18px;color:var(--dim)}' +
'#usnFind input{flex:1;min-width:0;height:100%;padding:0 8px;font-size:16px;font-weight:600;outline:0}#usnFind input::placeholder{color:var(--dim);opacity:1;font-weight:500}#usnFind input::-webkit-search-cancel-button{display:none}' +
'#usnFind .f-ic{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:10px}#usnFind .f-in .f-ic{width:38px;height:42px;color:var(--dim)}#usnFind .f-ic svg{width:19px;height:19px}#usnFind .f-ic[hidden]{display:none}' +
'#usnFind .f-ls{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 0 10px;scrollbar-width:thin;scrollbar-color:var(--ln) transparent}' +
'#usnFind h3{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;margin:0;padding:12px 14px 6px;background:var(--bg);color:var(--ink);font-size:13px;font-weight:700;line-height:1.4}#usnFind h3 span{min-width:22px;padding:1px 7px;border-radius:9px;background:color-mix(in srgb,var(--c) 60%,var(--bg));color:#fff;font-size:12px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}' +
'#usnFind .f-it{position:relative;display:block;margin:0 6px;padding:9px 10px 9px 20px;border-radius:10px;color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}#usnFind .f-it::before{content:"";position:absolute;left:8px;top:12px;bottom:12px;width:4px;border-radius:2px;background:var(--k)}' +
'#usnFind .f-it[aria-selected=true]{background:color-mix(in srgb,var(--c) 60%,var(--bg))}#usnFind .f-it[aria-selected=true] :is(.f-y,.f-s,.f-w){color:#F1EEE8}@media(hover:hover){#usnFind .f-it:hover:not([aria-selected=true]){background:var(--bg2)}}' +
'#usnFind .f-t{display:flex;align-items:baseline;gap:10px}#usnFind .f-t b{flex:1;min-width:0;font-size:15px;font-weight:700;line-height:1.4}#usnFind .f-y{flex:none;max-width:46%;color:var(--dim);font-size:12.5px;line-height:1.4;text-align:right}' +
'#usnFind .f-s{display:-webkit-box;margin:2px 0 0;overflow:hidden;color:var(--dim);font-size:13.5px;line-height:1.5;-webkit-box-orient:vertical;-webkit-line-clamp:2}#usnFind .f-w{display:block;margin-top:3px;color:var(--ac);font-size:12.5px;line-height:1.4}' +
'#usnFind mark{padding:0;background:none;color:var(--ac);font-weight:700}#usnFind .f-it[aria-selected=true] mark{color:#fff;text-decoration:underline;text-underline-offset:3px}' +
'#usnFind .f-more{display:block;width:calc(100% - 28px);min-height:44px;margin:4px 14px 2px;border:1px solid var(--ln);border-radius:10px;color:var(--ink);font-size:13.5px;font-weight:600}' +
'#usnFind .f-msg{margin:0;padding:22px 16px 10px;color:var(--dim);font-size:14px}#usnFind .f-try{display:flex;flex-wrap:wrap;gap:8px;padding:0 14px}#usnFind .f-try button{min-height:44px;padding:0 15px;border-radius:22px;background:color-mix(in srgb,var(--c) 60%,var(--bg));color:#fff;font-size:14px;font-weight:600}' +
'#usnFind .f-ft{display:none}#usnFind :is(button,.f-it):focus-visible{outline:2px solid var(--ac);outline-offset:-2px}#usnFind .f-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
'@media(min-width:700px) and (min-height:521px){#usnFind .f-box{top:10vh;height:auto;max-height:76vh}#usnFind .f-ls{min-height:190px}}@media(hover:hover) and (min-width:700px) and (min-height:521px){#usnFind .f-ft{display:block;flex:none;padding:8px 14px;border-top:1px solid var(--hr);color:var(--dim);font-size:12.5px}}' +
/* 휴대폰을 세운 채 화면만 가로로 돌린 전체화면. usn-shell.css 의 #usnRoot 와 같은 회전 */
'html.ux-land #usnFind{inset:0 auto auto 100vw;width:100vh;width:100dvh;height:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw #usnFind{left:0;top:100dvh;transform:rotate(-90deg)}html.ux-land #usnFind .f-box{top:8px;height:calc(100vw - 16px);max-height:none}' +
'@media(prefers-reduced-motion:no-preference){#usnFind[open] .f-box{animation:usnFindIn .2s cubic-bezier(.22,1,.36,1)}@keyframes usnFindIn{from{opacity:0;transform:translateY(-8px)}}}';

var IC = { lens: '<circle cx="10.6" cy="10.6" r="6.4"/><path d="M15.400 15.400 20.300 20.300"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', del: '<circle cx="12" cy="12" r="8.4"/><path d="M9.300 9.300l5.400 5.400M14.700 9.300l-5.400 5.400"/>' };
function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + IC[n] + '</svg>'; }
function el(t, c, s) { var e = d.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; if (t === 'button') e.type = 'button'; return e; }
var li = 0, lang = 'ko', dlg = null, inp, list, live, bDel, bX, foot, opener = null, pushed = false, eat = 0, after = null, seq = 0, tm = 0, sel = -1, items = [], open4 = {}, last = null;
function t(k, n) { return T[k][li].replace('{n}', n); }

function build() {
  var s = el('style'); s.id = 'usn-find-css'; s.textContent = CSS; d.head.appendChild(s);
  dlg = el('dialog'); dlg.id = 'usnFind'; var box = el('div', 'f-box'), hd = el('div', 'f-hd'), wrap = el('div', 'f-in');
  wrap.innerHTML = svg('lens'); inp = el('input'); inp.type = 'search'; inp.enterKeyHint = 'go'; ['autocomplete', 'autocorrect', 'autocapitalize'].forEach(function (k) { inp.setAttribute(k, 'off'); }); inp.spellcheck = false; inp.maxLength = 60;
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-controls', 'usnFindList'); inp.setAttribute('aria-expanded', 'true'); inp.setAttribute('aria-autocomplete', 'list');
  bDel = el('button', 'f-ic'); bDel.innerHTML = svg('del'); bDel.hidden = true; wrap.appendChild(inp); wrap.appendChild(bDel);
  bX = el('button', 'f-ic'); bX.innerHTML = svg('x'); hd.appendChild(wrap); hd.appendChild(bX);
  list = el('div', 'f-ls'); list.id = 'usnFindList'; list.setAttribute('role', 'listbox'); foot = el('div', 'f-ft'); live = el('div', 'f-sr'); live.setAttribute('role', 'status');
  [hd, list, foot, live].forEach(function (x) { box.appendChild(x); }); dlg.appendChild(box); R.appendChild(dlg);

  inp.addEventListener('input', function () { bDel.hidden = !inp.value; open4 = {}; clearTimeout(tm); tm = setTimeout(run, WAIT); });
  bDel.addEventListener('click', function () { set(''); }); bX.addEventListener('click', function () { shut(); });
  dlg.addEventListener('cancel', function (e) { if (e.target !== dlg) return; e.preventDefault(); shut(); });
  dlg.addEventListener('close', function () { if (pushed) shut(); });   /* 브라우저가 스스로 닫은 경우에도 쌓은 기록을 되감는다 */
  dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(); });
  dlg.addEventListener('keydown', keys);
  /* 뒤의 지도와 3D 화면이 누르기 · 끌기 · 단축키를 함께 받지 않게 한다 */
  ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'click', 'dblclick', 'keydown', 'keyup', 'keypress'].forEach(function (k) { dlg.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
  list.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' && d.activeElement === inp) list._kb = e.clientY; }, { passive: true });
  list.addEventListener('scroll', function () { if (list._kb != null) { list._kb = null; inp.blur(); } }, { passive: true });   /* 결과를 밀어 볼 때는 자판을 내린다 */
  if (w.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  w.addEventListener('pageshow', function (e) { if (e.persisted && dlg.open) { pushed = false; dlg.close(); } });
}
function fit() { if (dlg && dlg.open) dlg.style.setProperty('--vh', Math.round(w.visualViewport ? visualViewport.height : innerHeight) + 'px'); }
function set(v) { inp.value = v; bDel.hidden = !v; open4 = {}; inp.focus({ preventScroll: true }); run(); }

/* ── 방문 기록 ── */
w.addEventListener('popstate', function (e) {
  if (eat) { eat--; e.stopImmediatePropagation(); var f = after; after = null; if (f) f(); return; }
  if (pushed) { pushed = false; e.stopImmediatePropagation(); hide(); }
}, true);
function hide() { clearTimeout(tm); seq++; if (dlg.open) dlg.close(); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
function shut(then) { if (pushed) { pushed = false; eat++; after = then || null; hide(); history.back(); } else { hide(); if (then) then(); } }

/* ── 찾기 ── */
function run() {
  var q = inp.value.trim(), my = ++seq; if (!q) { last = null; blank(); return; }
  var big = Object.keys(open4).length, t0 = performance.now();
  w.USAN_SEARCH.searchQuery(q, { lang: lang, limit: big ? MAX : 8 }).then(function (r) { if (my !== seq || !dlg.open) return; last = r; paint(r); api.ms = performance.now() - t0; }, function () { if (my === seq) { list.textContent = ''; items = []; sel = -1; list.appendChild(el('p', 'f-msg', t('fail'))); } });
}
function tries() { var c = el('div', 'f-try'); TRY[li].forEach(function (x) { var b = el('button', '', x); b.addEventListener('click', function () { set(x); }); c.appendChild(b); }); return c; }
function blank() { list.textContent = ''; items = []; sel = -1; inp.removeAttribute('aria-activedescendant'); live.textContent = ''; list.appendChild(el('p', 'f-msg', t('hint'))); list.appendChild(tries()); }
/* 찾은 낱말을 밝힌다. 글자로만 넣어 마크업이 섞이지 않는다 */
function light(e, s, toks) {
  var low = s.toLowerCase(), at = []; toks.forEach(function (k) { k = k.toLowerCase(); if (!k) return; for (var i = low.indexOf(k); i >= 0; i = low.indexOf(k, i + k.length)) at.push([i, i + k.length]); });
  if (!at.length || low.length !== s.length) { e.appendChild(d.createTextNode(s)); return e; }
  at.sort(function (a, b) { return a[0] - b[0]; }); var p = 0; at.forEach(function (x) { if (x[0] < p) return; e.appendChild(d.createTextNode(s.slice(p, x[0]))); e.appendChild(el('mark', '', s.slice(x[0], x[1]))); p = x[1]; }); e.appendChild(d.createTextNode(s.slice(p))); return e;
}
function row(x, toks) {
  var a = el('a', 'f-it'), h = el('div', 'f-t'), say = x.kind === 'quote'; a.href = ROOT + x.url; a.id = 'usnFind' + items.length; a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false'); a.tabIndex = -1; a.style.setProperty('--k', x.color); a._x = x;
  h.appendChild(light(el('b'), say ? x.text : x.title, toks)); if (!say && x.year) h.appendChild(el('span', 'f-y', x.year)); a.appendChild(h);
  if (say) a.appendChild(light(el('p', 'f-s'), x.title + (x.year ? ' · ' + x.year : ''), toks)); else if (x.text) a.appendChild(light(el('p', 'f-s'), x.text, toks));
  if (x.work) a.appendChild(el('span', 'f-w', x.work + (x.scene && /-map\.html$/.test(x.path) ? ' · ' + t('no', x.scene) : '')));
  a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); go(x); });
  items.push(a); return a;
}
function paint(r) {
  var keep = list.scrollTop, f = d.createDocumentFragment(); items = []; sel = -1;
  r.groups.forEach(function (g) {
    var s = el('section'), h = el('h3', '', t(g.kind)), n = open4[g.kind] || g.total === FIRST[g.kind] + 1 ? MAX : FIRST[g.kind]; s.setAttribute('role', 'group'); s.setAttribute('aria-label', t(g.kind)); s.setAttribute('data-kind', g.kind); h.appendChild(el('span', '', g.total)); s.appendChild(h);
    g.items.slice(0, n).forEach(function (x) { s.appendChild(row(x, r.tokens)); });
    if (g.total > n) { var b = el('button', 'f-more', t('more', Math.min(g.total, MAX))); b.addEventListener('click', function () { open4[g.kind] = 1; run(); }); s.appendChild(b); }
    f.appendChild(s);
  });
  if (!items.length) { f.appendChild(el('p', 'f-msg', t('none'))); f.appendChild(tries()); }
  list.textContent = ''; list.appendChild(f); list.scrollTop = Object.keys(open4).length ? keep : 0; live.textContent = items.length ? t('many', r.total) : t('none'); if (items.length) choose(top(), true);
}
/* Enter 로 바로 열 것: 가장 잘 맞는 줄. 비슷하면 작품과 장면을 단어보다 앞세운다. 같으면 위쪽 */
var LEAN = { work: 35, scene: 0, quote: -5, word: -35 };
function top() { var k = 0, v = -1e9; items.forEach(function (a, i) { var n = (a._x.score || 0) + LEAN[a._x.kind]; if (n > v) { v = n; k = i; } }); return k; }
function choose(i, quiet) { if (!items.length) return; if (items[sel]) items[sel].setAttribute('aria-selected', 'false'); sel = (i + items.length) % items.length; var a = items[sel]; a.setAttribute('aria-selected', 'true'); inp.setAttribute('aria-activedescendant', a.id); if (!quiet) { a.scrollIntoView({ block: 'nearest' }); var h = a.parentNode.firstChild, o = a.getBoundingClientRect().top - h.getBoundingClientRect().bottom; if (o < 0) list.scrollTop += o; } }
function keys(e) {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); choose(sel + (e.key === 'ArrowDown' ? 1 : -1)); }
  else if (e.key === 'Escape') { e.preventDefault(); shut(); }
  else if (e.key === 'Enter' && e.target === inp) { e.preventDefault(); clearTimeout(tm); var q = inp.value.trim(); if (!q) return; if (last && last.query === q) { if (items[sel]) items[sel].click(); return; } /* 결과가 뜨기 전에 친 Enter */ var my = ++seq; w.USAN_SEARCH.searchQuery(q, { lang: lang, limit: 8 }).then(function (r) { if (my !== seq || !dlg.open) return; last = r; paint(r); if (items[sel]) items[sel].click(); }, run); }
}

/* ── 바로 열기 ── */
function here(x) { return decodeURI(location.pathname).replace(/\/$/, '/index.html').slice(-x.path.length - 1) === '/' + x.path; }
function go(x) {
  var url = ROOT + x.url;
  if (here(x)) {
    shut(function () {
      if (x.kind === 'work') return;
      if (w.USAN_HOP && w.USAN_HOP({ scene: x.scene || '', item: x.item || '' })) { try { history.replaceState(history.state, '', url); } catch (e) {} }
      else location.assign(url);
    });
    return;
  }
  if (pushed) { pushed = false; hide(); location.replace(url); } else { hide(); location.assign(url); }
}

var api = w.USN_FIND = { version: '1.0', ms: 0,
  open: function (from, q) {
    if (!dlg) build(); if (dlg.open) { inp.focus(); return; }
    lang = w.USAN_SEARCH.langOf(R.getAttribute('data-lang') || R.lang); li = w.USAN_SEARCH.langs.indexOf(lang); opener = from || null;
    dlg.lang = HL[li]; dlg.setAttribute('aria-label', t('name')); inp.placeholder = t('ph'); inp.setAttribute('aria-label', t('ph')); list.setAttribute('aria-label', t('name')); bDel.title = t('clear'); bDel.setAttribute('aria-label', t('clear')); bX.title = t('close'); bX.setAttribute('aria-label', t('close')); foot.textContent = t('keys');
    try { history.pushState(Object.assign({}, history.state || {}, { usnFind: 1 }), ''); pushed = true; } catch (e) { pushed = false; }
    dlg.showModal(); fit(); w.USAN_SEARCH.load(lang).catch(function () {});
    if (q != null) inp.value = q; bDel.hidden = !inp.value; open4 = {}; inp.focus({ preventScroll: true }); inp.select(); run();
  },
  close: function () { if (dlg && dlg.open) shut(); }, isOpen: function () { return !!dlg && dlg.open; } };
})(window, document);
