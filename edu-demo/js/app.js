/* 납품 데모의 틀. 주소의 값
     ?kiosk=1       전시. 60초 무조작이면 처음으로, 첫 화면의 언어가 차례로 바뀐다
     ?classroom=1   수업. 배지 가리고 맞히기, 교사용 가이드. 저절로 돌아가지 않는다
     (없음)         제안 화면: 체험, 임베드 코드, 납품 사양, 출처
     exp=extinction|cheomseongdae|migration   step=1..   lang=ko|en|ja|zh-TW|zh-CN   idle=15..600(초)   guide=1
   전시와 수업 화면에는 <a> 를 하나도 만들지 않는다. 방문 기록은 vendor/usn-back.js 만 다룬다 */
(function (W, D) {
'use strict';
var E = W.EDU, U = W.EDU_UI, C = W.EDU_CONFIG, Q = new URLSearchParams(location.search), root = D.documentElement, app = D.getElementById('app');
var on = function (k) { return Q.get(k) === '1'; }, mode = on('kiosk') ? 'kiosk' : on('classroom') ? 'class' : 'pitch';
var only = E.exps[Q.get('exp')] ? Q.get('exp') : null, askLang = U.langs.indexOf(Q.get('lang')), reduced = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var IDLE = Math.min(600, Math.max(15, +Q.get('idle') || C.idleSeconds)), WARN = Math.min(C.warnSeconds, IDLE - 5);
var L = askLang >= 0 ? askLang : mode === 'kiosk' ? 0 : browserLang(), ex = null, id = null, step = 0, sure = false, big = false, low = false, quiz = false, answers = {}, rot = 0, touched = Date.now(), warned = false, opener = null;
Object.keys(W.EDU_SITE).forEach(function (k) { W.EDU_SITE[k].forEach(function (t, i) { E.exps[k].steps[i].h = t.h; E.exps[k].steps[i].b = t.b; }); });

function browserLang() { var l = (navigator.languages || [navigator.language || 'ko']); for (var i = 0; i < l.length; i++) { var s = l[i].toLowerCase(); if (/^ko/.test(s)) return 0; if (/^ja/.test(s)) return 2; if (/^zh.*(tw|hk|mo|hant)/.test(s)) return 3; if (/^zh/.test(s)) return 4; if (/^en/.test(s)) return 1; } return 1; }
function t(a) { return typeof a === 'string' || typeof a === 'number' ? String(a) : a[L]; }
function ui(k, v) { var s = t(U.t[k]); return v ? s.replace(/\{(\w+)\}/g, function (m, n) { return v[n]; }) : s; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function $(s, r) { return (r || D).querySelector(s); } function all(s, r) { return [].slice.call((r || D).querySelectorAll(s)); }
var ICON = {
  home: '<path d="M4 11l8-7 8 7M6.500 9.500V20h11V9.500"/>', phone: '<rect x="7" y="2.500" width="10" height="19" rx="2"/><path d="M11 18.500h2"/>', big: '<path d="M3 19L8 6l5 13M4.800 14.500h6.400M16 10v9M12.800 13h6.800"/>', low: '<path d="M12 4v13M6.500 11.500L12 17l5.500-5.500M5 21h14"/>',
  quiz: '<path d="M9 9a3 3 0 1 1 4.200 2.750c-.9.4-1.200 1-1.200 2M12 17.500v.01"/><circle cx="12" cy="12" r="9.500"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', print: '<path d="M7 9V3.500h10V9M7 17H4V9h16v8h-3M7 14h10v6.500H7z"/>', guide: '<path d="M6 3.500h9l3.500 3.500v13.500H6zM9 11h6M9 14.500h6M9 7.500h3"/>'
};
function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; }

/* ── 주소와 QR ── */
function here() { if (C.publicUrl) return C.publicUrl.replace(/[?#].*$/, ''); if (!/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return ''; return location.origin + location.pathname.replace(/index\.html$/, ''); }
function link(o) { var b = here(), q = Object.keys(o).filter(function (k) { return o[k] != null && o[k] !== ''; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); return b + '?' + q; }
function phoneUrl(x, s) { return link({ classroom: 1, exp: x, step: x ? s + 1 : null, lang: U.langs[L] }); }
function qr(text) {
  var q = W.qrcode(0, 'M'); q.addData(text); q.make(); var n = q.getModuleCount(), d = ''; for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) { var r = x; while (r < n && q.isDark(y, r)) r++; d += 'M' + x + ' ' + y + 'h' + (r - x) + 'v1h-' + (r - x) + 'z'; x = r; }
  return '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="QR" data-url="' + esc(text) + '"><path fill="#fff" d="M-2-2h' + (n + 4) + 'v' + (n + 4) + 'H-2z"/><path fill="#000" d="' + d + '"/></svg>';
}

/* ── 조각 ── */
function langs() { return '<div class="langs" role="group" aria-label="Language">' + U.langs.map(function (l, i) { return '<button type="button" class="btn" lang="' + l + '" data-lang="' + i + '" aria-label="' + U.names[i] + '" aria-pressed="' + (i === L) + '"><span class="full">' + U.names[i] + '</span><span class="short">' + U.shorts[i] + '</span></button>'; }).join('') + '</div>'; }
function badge(c) { return '<span class="badge' + (c ? '' : ' est') + '">' + ui(c ? 'sure' : 'est') + '</span>'; }
function srcs(f) { return f.s.map(function (k) { var s = E.src[k]; return '<span><b>' + esc(t(s.n)) + '</b> <em>' + esc(t(s.y)) + '</em></span>'; }).join(''); }
function fact(f, key) {
  var hid = quiz && key && answers[key] == null, v = key && answers[key];
  return '<li class="fact ' + (f.c ? 'sure' : 'est') + (hid ? ' hid' : '') + '"><p>' + esc(t(f.t)) + '</p><div class="meta">' +
    (hid ? '<span class="judge" role="group" aria-label="' + ui('ask') + '"><button type="button" class="btn" data-judge="' + key + ',1">' + ui('sure') + '?</button><button type="button" class="btn" data-judge="' + key + ',0">' + ui('est') + '?</button></span>'
      : (quiz && v ? '<span class="verdict" aria-live="polite">' + ui(v) + '</span>' : '') + badge(f.c)) +
    '<span class="src" aria-label="' + ui('source') + '">' + srcs(f) + '</span></div></li>';
}
function rooms(tag) { return '<div class="rooms' + (only && tag !== 'pitch' ? ' one' : '') + '">' + (only && tag !== 'pitch' ? [only] : E.order).map(function (k) { var x = E.exps[k];
  var acts = tag === 'pitch' ? '<div class="acts"><a class="btn main" href="?kiosk=1&amp;exp=' + k + '">' + ui('asKiosk') + '</a><a class="btn" href="?classroom=1&amp;exp=' + k + '">' + ui('asClass') + '</a><button type="button" class="btn" data-guide="' + k + '">' + svg('guide') + ui('guide') + '</button></div>'
    : tag === 'class' ? '<div class="acts"><button type="button" class="btn main" data-open="' + k + '">' + ui('start') + '</button><button type="button" class="btn" data-guide="' + k + '">' + svg('guide') + ui('guide') + '</button></div>' : '';
  var inner = (tag === 'pitch' ? '<p class="for">' + t(x.place) + '</p>' : '') + '<h2>' + t(x.title) + '</h2><p>' + t(x.lead) + '</p>' + (acts || '<span class="btn main go">' + ui('start') + '</span>');
  return tag === 'kiosk' ? '<button type="button" class="room" data-exp="' + k + '" data-open="' + k + '" style="--still:url(../img/' + k + '.webp)">' + inner + '</button>' : '<section class="room" data-exp="' + k + '" style="--still:url(../img/' + k + '.webp)">' + inner + '</section>'; }).join('') + '</div>'; }

/* ── 화면: 고르기 ── */
function home() {
  leave(); root.removeAttribute('data-exp');
  app.innerHTML = '<div class="home">' + rooms(mode) + '<div class="foot">' + langs() + '<span class="hint">' + (only ? '' : ui('pick')) + '</span></div></div>'; fixStill(); address();
}
/* style 속성의 url() 은 문서를 기준으로 푼다. CSS 파일 안의 변수로 쓰면 브라우저마다 기준이 달라 절대 주소로 바꿔 준다 */
function fixStill() { all('[style*="--still"]').forEach(function (e) { var k = e.getAttribute('data-exp'); e.style.setProperty('--still', 'url("' + new URL('img/' + k + '.webp', D.baseURI).href + '")'); }); }

/* ── 화면: 체험 ── */
var host = null, ro = null;
function leave() { if (ro) { ro.disconnect(); ro = null; } if (ex) { ex.destroy(); ex = null; } host = null; id = null; }
function open(k, s) {
  leave(); id = k; step = Math.min(E.exps[k].steps.length - 1, Math.max(0, s || 0)); answers = {}; root.setAttribute('data-exp', k);
  app.innerHTML = '<div class="view"><header class="top"></header><section class="stage"><p class="note"></p><div class="when"></div><p class="sureline" hidden></p></section><section class="panel" tabindex="0"></section><nav class="steps"></nav><div class="foot"></div></div>';
  host = $('.stage'); var api = { data: E.exps[k], t: t, ui: ui, num: num, reduced: reduced, changed: side, tick: function () { var w = $('.when'); if (w && ex) w.textContent = ex.when(); }, go: go };
  ex = W.EDU_X[k](host, api); if (step) ex.step(step); ex.sure(sure); chrome(); side(); address();
  /* 단추와 글이 들어차며 그림 자리의 크기가 바뀌면 다시 맞춘다 */
  if (ro) ro.disconnect(); if (W.ResizeObserver) { ro = new ResizeObserver(function () { if (ex && host) { snug(); ex.resize(); } }); ro.observe(host); } else ex.resize();
}
/* 좁은 화면에서는 그림만 남고 이름은 aria-label 로 읽힌다 */
function tool(attr, icon, name) { return '<button type="button" class="btn ti" ' + attr + ' aria-label="' + name + '">' + svg(icon) + '<span>' + name + '</span></button>'; }
function chrome() {
  var x = E.exps[id]; if (!x) return;
  $('.top').innerHTML = '<button type="button" class="btn ic" data-home aria-label="' + ui('home') + '">' + svg('home') + '<span>' + ui('home') + '</span></button><h1>' + t(x.title) + '</h1><div class="tools">' +
    '<div class="seg" role="group"><button type="button" class="btn" data-sure="0" aria-pressed="' + !sure + '"><i></i>' + ui('both') + '</button><button type="button" class="btn" data-sure="1" aria-pressed="' + sure + '"><i></i>' + ui('sureOnly') + '</button></div>' +
    (mode === 'class' ? tool('data-quiz aria-pressed="' + quiz + '"', 'quiz', ui(quiz ? 'quizOff' : 'quizOn')) + tool('data-guide="' + id + '"', 'guide', ui('guide')) : '') +
    tool('data-big aria-pressed="' + big + '"', 'big', ui('big')) + (mode === 'kiosk' ? tool('data-low aria-pressed="' + low + '"', 'low', ui('low')) : '') + tool('data-qr', 'phone', ui('phone')) + '</div>';
  /* 실선 = 확실한 것만, 점선 = 추정까지 */
  var s = all('.seg i'); s[0].style.borderTopStyle = 'dashed'; s[1].style.borderTopStyle = 'solid';
  snug(); $('.foot').innerHTML = langs(); $('.note').textContent = ui('schematic');
}
/* 제목과 단추가 한 줄에 다 들어가지 않는 언어와 화면에서는 단추를 그림만 남긴다 */
function snug() { var p = $('.top'); if (!p) return; p.classList.remove('tight'); var h = $('h1', p); if (h.scrollWidth > h.clientWidth + 1 || $('.tools', p).getBoundingClientRect().right > root.clientWidth) p.classList.add('tight'); }
function side() {
  var x = E.exps[id], s = x.steps[step], n = x.steps.length, hide = function (v) { return ex && ex.spoils(v); };
  var body = t(s.b); if (hide('%')) body = (body.match(/[^.。]+(?:\.(?=\d)[^.。]+)*[.。]?\s*/g) || [body]).filter(function (v) { return !hide(v); }).join('');
  var p = $('.panel'), top = p.scrollTop, same = p.dataset.at === id + step;
  p.innerHTML = '<h2>' + esc(t(s.h)) + '</h2><p>' + esc(body) + '</p><h3>' + ui('facts') + '</h3><ul>' + s.f.map(function (f, i) { return hide(t(f.t)) || (sure && !f.c) ? '' : fact(f, mode === 'class' ? step + '-' + i : null); }).join('') + '</ul><p class="foot-note">' + esc(t(x.note)) + '</p>';
  p.dataset.at = id + step; p.scrollTop = same ? top : 0;
  $('.when').textContent = ex.when(); var l = $('.sureline'); l.hidden = !sure; l.textContent = t(x.sure);
  $('.steps').style.setProperty('--n', n);
  $('.steps').innerHTML = '<button type="button" class="btn" data-go="' + (step - 1) + '"' + (step ? '' : ' disabled') + '>' + svg('prev') + ui('prev') + '</button><div class="dots">' + x.steps.map(function (q, i) { return '<button type="button" class="dot' + (i < step ? ' done' : '') + '" data-go="' + i + '"' + (i === step ? ' aria-current="step"' : '') + ' aria-label="' + (i + 1) + '. ' + esc(t(q.h)) + '"><i></i><span>' + esc(t(q.p || q.h)) + '</span></button>'; }).join('') + '</div>' +
    (step < n - 1 ? '<button type="button" class="btn main" data-go="' + (step + 1) + '">' + ui('next') + svg('next') + '</button>' : '<button type="button" class="btn main" data-home>' + (only ? ui('home') : ui('done')) + '</button>');
}
function go(i) { if (!ex || i < 0 || i >= E.exps[id].steps.length || i === step) return; step = i; ex.step(i); side(); address(); var b = $('.steps .main'); if (D.activeElement === D.body && b) b.focus({ preventScroll: true }); }
function address() { /* 수업에서는 새로 고쳐도 같은 장면. 기록은 늘리지 않는다 */
  if (mode !== 'class' || !/^https?:$/.test(location.protocol)) return; var q = new URLSearchParams(location.search); if (id) { q.set('exp', id); q.set('step', step + 1); } else { q.delete('step'); if (!only) q.delete('exp'); } q.set('lang', U.langs[L]); try { history.replaceState(history.state, '', '?' + q); } catch (e) {}
}

/* ── 창: QR, 교사용 가이드 ── */
function dialog(html, cls) { close(); opener = D.activeElement; var v = D.createElement('div'); v.className = cls; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.innerHTML = html; D.body.appendChild(v); var b = $('[data-usn-close]', v); if (b) b.focus({ preventScroll: true }); return v; }
function close() { var v = $('.veil,.guide'); if (!v) return; v.remove(); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; }
function showQr() {
  var has = here(), x = dialog(has ? '<div class="qr"><div class="code">' + qr(phoneUrl(id, step)) + '</div><div><h2 id="dlgT">' + ui('qrTitle') + '</h2><p>' + ui('qrBody') + '</p><button type="button" class="btn" data-usn-close>' + ui('close') + '</button></div></div>'
    : '<div class="qr none"><div><p id="dlgT">' + ui('qrNone') + '</p><button type="button" class="btn" data-usn-close>' + ui('close') + '</button></div></div>', 'veil'); x.setAttribute('aria-labelledby', 'dlgT');
}
var MIN = [5, 20, 10, 5];
function showGuide(k) {
  var x = E.exps[k], g = x.guide, has = here(), f = []; x.steps.forEach(function (s) { s.f.forEach(function (q) { if (q.g) f.push(q); }); });
  var v = dialog('<div class="gbar"><button type="button" class="btn main" data-print>' + svg('print') + ui('print') + '</button><button type="button" class="btn" data-usn-close>' + ui('close') + '</button></div><article class="sheet"><div class="gh"><div><h1 id="dlgT">' + t(x.title) + '</h1><dl>' +
    [['gWho', ui('gWhoV')], ['gTime', ui('gTimeV')], ['gNeed', ui('gNeedV')], ['gStd', '<span class="blank">' + ui('gStdV') + '</span>']].map(function (r) { return '<dt>' + ui(r[0]) + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl></div>' + (has ? '<div class="gq">' + qr(phoneUrl(k, 0)) + ui('gQr') + '</div>' : '') + '</div>' +
    '<h2>' + ui('gAims') + '</h2><ul class="aims">' + g.aims.map(function (a) { return '<li>' + esc(t(a)) + '</li>'; }).join('') + '</ul>' +
    '<h2>' + ui('gFlow') + '</h2><table><tbody>' + g.flow.map(function (a, i) { return '<tr><th scope="row">' + t(U.t.gParts[i]) + '<small>' + ui('gMin', { n: MIN[i] }) + '</small></th><td>' + esc(t(a)) + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<h2>' + ui('gQa') + '</h2><dl class="qa">' + g.qa.map(function (q) { return '<dt>' + esc(t(q[0])) + '</dt><dd>' + esc(t(q[1])) + '</dd>'; }).join('') + '</dl>' +
    '<h2>' + ui('gFacts') + '</h2><table><tbody>' + f.map(function (q) { return '<tr><td>' + esc(t(q.t)) + '</td><td class="gs">' + q.s.map(function (s) { s = E.src[s]; return esc(t(s.n)) + ' <em>' + esc(t(s.y)) + '</em>'; }).join('<br>') + '</td><td>' + badge(q.c) + '</td></tr>'; }).join('') + '</tbody></table><p class="key">' + ui('gKey') + '</p><div class="memo"><h2>' + ui('gMemo') + '</h2></div>' +
    '<div class="gsig"><svg viewBox="0 2 64 56" aria-hidden="true"><path d="M32 20c10 0 18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0c0-10 8-18 18-18zM32 20v-2.8"/><path d="M32 38v11a4.5 4.5 0 0 1-9 0"/></svg>usannote.com</div></article>', 'guide');
  v.setAttribute('aria-labelledby', 'dlgT'); v.dataset.k = k;
}

/* ── 화면: 제안 ── */
var emb = { exp: '', mode: 'kiosk', lang: '', size: 'wide' };
function embCode() {
  var b = here() || 'https://example.org/edu-demo/', q = (emb.mode === 'kiosk' ? 'kiosk=1' : 'classroom=1') + (emb.exp ? '&exp=' + emb.exp : '') + (emb.lang ? '&lang=' + emb.lang : ''), st = emb.size === 'wide' ? 'width:100%;aspect-ratio:16/9;border:0' : emb.size === 'tall' ? 'width:100%;max-width:540px;aspect-ratio:9/16;border:0' : 'width:100%;height:720px;border:0';
  return { q: '?' + q, html: '<iframe src="' + b + '?' + q.replace(/&/g, '&amp;') + '"\n  title="' + (emb.exp ? t(E.exps[emb.exp].title) : ui('pTitle')) + '"\n  style="' + st + '"\n  sandbox="allow-scripts allow-same-origin" allow="fullscreen"\n  loading="lazy" referrerpolicy="no-referrer"></iframe>' };
}
function opt(name, key, list) { return '<fieldset class="opt"><legend>' + ui(name) + '</legend><div>' + list.map(function (o) { return '<button type="button" class="btn" data-emb="' + key + ',' + o[0] + '" aria-pressed="' + (emb[key] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></fieldset>'; }
function embOpts() { return opt('eExp', 'exp', [['', ui('eAll')]].concat(E.order.map(function (k) { return [k, t(E.exps[k].title)]; }))) + opt('eMode', 'mode', [['kiosk', ui('eKiosk')], ['class', ui('eClass')]]) + opt('eLang', 'lang', [['', ui('eAuto')]].concat(U.langs.map(function (l, i) { return [l, U.names[i]]; }))) + opt('eSize', 'size', [['wide', ui('eWide')], ['tall', ui('eTall')], ['fix', ui('eFix')]]); }
function embShow() {
  var c = embCode(), f = $('.frame iframe'); $('#embOpts').innerHTML = embOpts(); $('#embCode').textContent = c.html; $('.frame').className = 'frame ' + emb.size; $('#embSay').textContent = here() ? '' : ui('eNoUrl');
  /* src 로 바꾸면 방문 기록이 늘어 뒤로 가기를 한 번 먹는다 */
  if (f.dataset.q !== c.q && f.dataset.live) { f.dataset.q = c.q; try { f.contentWindow.location.replace(new URL(c.q, location.href.replace(/[?#].*$/, '')).href); } catch (e) { f.src = c.q; } }
}
function pitch() {
  var ex1 = E.exps.extinction.steps[2].f, k;
  app.innerHTML = '<div class="pitch"><div class="wrap"><div class="bar">' + langs() + '</div><header class="hero"><h1>' + ui('pTitle') + '</h1><p>' + ui('pLead') + '</p></header></div>' + rooms('pitch') + '<div class="wrap">' +
    '<section class="sec"><h2>' + ui('pLineT') + '</h2><p>' + ui('pLineB') + '</p><ul class="demo-line" data-exp="extinction">' + fact(ex1[0]) + fact(ex1[1]) + '</ul></section>' +
    '<section class="sec"><h2>' + ui('pEmbT') + '</h2><p>' + ui('pEmbB') + '</p><div class="emb"><div><div id="embOpts"></div><pre id="embCode" tabindex="0"></pre><button type="button" class="btn main" data-copy>' + ui('copy') + '</button><span class="say" id="embSay" aria-live="polite"></span></div><div class="frame"><iframe title="' + ui('preview') + '" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer"></iframe></div></div></section>' +
    '<section class="sec"><h2>' + ui('pSpecT') + '</h2><table class="spec"><tbody>' + U.t.spec.map(function (r) { return '<tr><th scope="row">' + t(r[0]) + '</th><td>' + t(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' + (C.contactUrl ? '<div class="acts"><a class="btn main" href="' + esc(C.contactUrl) + '">' + ui('contact') + '</a></div>' : '') + '</section>' +
    '<section class="sec"><h2>' + ui('pSrcT') + '</h2><ul class="srcs">' + Object.keys(E.src).map(function (k) { var s = E.src[k]; return '<li>' + esc(s.r) + ', ' + esc(t(s.y)) + '. <a href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' + esc(s.u.replace(/^https:\/\//, '')) + '</a></li>'; }).join('') + '</ul></section></div></div>';
  fixStill(); embShow(); var f = $('.frame iframe');
  /* 미리 보기는 그 자리에 다가갔을 때 켠다 */
  var start = function () { if (f.dataset.live) return; f.dataset.live = 1; embShow(); }; if (W.IntersectionObserver) { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '300px' }); io.observe(f); } else start();
}

/* ── 언어 ── */
function setLang(i, keep) {
  L = i; root.lang = U.langs[i]; D.title = ui('pTitle') + ' | usannote.com';
  var g = $('.guide'), k = g && g.dataset.k, q = $('.veil'); if (keep !== true) close();
  if (mode === 'pitch') { var y = W.scrollY; pitch(); W.scrollTo(0, y); } else if (id) { chrome(); ex.lang(); side(); address(); } else home();
  if (keep === true && k) showGuide(k); else if (keep === true && q) showQr();
  fonts();
}
/* 글꼴이 늦게 오면 지도 위의 이름을 다시 그린다 */
function fonts() { if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { snug(); if (ex && id === 'migration') ex.lang(); }); }

/* ── 전시: 무조작 초기화와 언어 돌리기 ── */
function reset() { warn(0); close(); big = low = sure = quiz = false; root.classList.remove('big', 'low'); answers = {}; rot = Date.now(); leave(); setLang(askLang >= 0 ? askLang : 0); }
function warn(n) { var b = $('.idle'); if (!n) { if (b) b.remove(); warned = false; return; } if (!b) { b = D.createElement('div'); b.className = 'idle'; b.setAttribute('role', 'status'); b.innerHTML = '<span></span><button type="button" class="btn">' + ui('stay') + '</button>'; D.body.appendChild(b); warned = true; } $('span', b).textContent = ui('idle', { n: n }); }
/* 알림은 손가락을 뗀 뒤에 걷는다. 바로 걷으면 그 손가락이 아래 단추에 닿는다 */
function active() { touched = Date.now(); if (warned) { warned = false; setTimeout(function () { warn(0); }, 450); } }
function watch() {
  var s = (Date.now() - touched) / 1000, dirty = id || $('.veil') || big || low;
  if (!dirty) { touched = Math.max(touched, Date.now() - 1000 * (IDLE - WARN - 1)); warn(0); if (askLang < 0 && Date.now() - rot > C.rotateSeconds * 1000) { rot = Date.now(); setLang((L + 1) % 5); } return; }
  if (s >= IDLE) { touched = Date.now(); reset(); } else if (s >= IDLE - WARN) warn(Math.ceil(IDLE - s));
}

/* ── 누르기 ── */
D.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('button,[data-open]'), d = b && b.dataset; if (e.target.classList && e.target.classList.contains('veil')) return close(); if (!b) return;
  if (d.lang != null) { rot = Date.now() + 2e4; setLang(+d.lang); var n = $('.langs [data-lang="' + d.lang + '"]'); if (n) n.focus({ preventScroll: true }); }
  else if (d.open) open(d.open, 0);
  else if ('home' in d) home();
  else if (d.go != null) { var was = b.className; go(+d.go); var f = /dot/.test(was) ? $('.dot[aria-current]') : $('.steps .main'); if (f) f.focus({ preventScroll: true }); }
  else if (d.sure != null) { sure = d.sure === '1'; chrome(); ex.sure(sure); side(); $('[data-sure="' + d.sure + '"]').focus({ preventScroll: true }); }
  else if ('big' in d) { big = !big; root.classList.toggle('big', big); chrome(); $('[data-big]').focus({ preventScroll: true }); }
  else if ('low' in d) { low = !low; root.classList.toggle('low', low); chrome(); $('[data-low]').focus({ preventScroll: true }); }
  else if ('quiz' in d) { quiz = !quiz; answers = {}; chrome(); side(); $('[data-quiz]').focus({ preventScroll: true }); }
  else if (d.judge) { var a = d.judge.split(','), q = a[0].split('-'), ok = E.exps[id].steps[+q[0]].f[+q[1]].c === +a[1]; answers[a[0]] = ok ? 'right' : 'wrong'; side(); }
  else if ('qr' in d) showQr();
  else if (d.guide) showGuide(d.guide);
  else if ('print' in d) W.print();
  else if ('usnClose' in d) close();
  else if (d.emb) { var m = d.emb.split(','); emb[m[0]] = m[1]; embShow(); var z = $('[data-emb="' + d.emb + '"]'); if (z) z.focus({ preventScroll: true }); }
  else if ('copy' in d) copy();
});
function copy() {
  var s = $('#embCode').textContent, say = $('#embSay'), ok = function (v) { say.textContent = ui(v ? 'copied' : 'copyBy'); };
  var old = function () { var r = D.createRange(), g = W.getSelection(); r.selectNodeContents($('#embCode')); g.removeAllRanges(); g.addRange(r); try { ok(D.execCommand('copy')); } catch (e) { ok(false); } };
  if (navigator.clipboard && W.isSecureContext) navigator.clipboard.writeText(s).then(function () { ok(true); }, old); else old();
}
D.addEventListener('keydown', function (e) { if (e.key === 'Escape') return close(); if ($('.veil,.guide') || !id || /INPUT/.test(D.activeElement.tagName)) return; if (e.key === 'ArrowRight') go(step + 1); if (e.key === 'ArrowLeft') go(step - 1); });
/* 창이 떠 있는 동안 초점이 창 밖으로 나가지 않게 */
D.addEventListener('focusin', function (e) { var v = $('.veil,.guide'); if (v && !v.contains(e.target)) { var b = $('button', v); if (b) b.focus({ preventScroll: true }); } });


/* ── 시작 ── */
root.setAttribute('data-mode', mode);
var sign = $('.usn-umb'); if (W.UsanLogoLive && sign) W.UsanLogoLive.mount(sign, { bare: true });
if (mode !== 'pitch') ['contextmenu', 'dragstart'].forEach(function (k) { D.addEventListener(k, function (e) { e.preventDefault(); }); });
if (mode === 'kiosk') {
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(function (k) { D.addEventListener(k, active, { passive: true, capture: true }); });
  rot = Date.now(); setInterval(watch, 250);
  var awake = function () { if (navigator.wakeLock && !D.hidden && W.top === W.self) navigator.wakeLock.request('screen').catch(function () {}); }; D.addEventListener('pointerdown', awake, { once: true }); D.addEventListener('visibilitychange', awake);
}
setLang(L); if (mode === 'class' && only && Q.get('step')) open(only, +Q.get('step') - 1); if (on('guide')) showGuide(only || E.order[0]);
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator && W.top === W.self) W.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {}); });
W.EDU_APP = { state: function () { return { mode: mode, id: id, step: step, lang: U.langs[L], sure: sure, big: big, low: low, quiz: quiz, idle: IDLE }; }, ex: function () { return ex; }, open: open, go: go };
})(window, document);
