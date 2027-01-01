/* 3D 명작관 공용 UI v1 (2026-12-31)
   ① 1줄 드롭다운: 원래 필터 단추는 그대로 두고(상태의 주인) 그 위에 목록만 얹어 눌러 준다
   ② 슬림 하단 칩: 큰 설명 판을 칩 안으로 옮겨 [자세히]를 눌렀을 때만 편다
   ③ [단어장]: 지도 9편과 같은 저장소(localStorage usannote_vocab_v1)를 함께 쓴다
   ④ usannote.com 표시는 칩 바로 위 오른쪽 아래
   쓰는 법: <script src="../assets/museum-ui.js" data-page="inventions" defer></script> */
(function () {
  'use strict';
  var D = document, R = D.documentElement, me = D.currentScript;
  if (R.classList.contains('uw-off') || /[?&]clean=1/.test(location.search)) return;
  var q = function (s) { return s ? D.querySelector(s) : null; };
  var KEY = 'usannote_vocab_v1';
  var T = {
    ko: { book: '단어장', save: '단어장', det: '자세히', fold: '접기', all: '전체', mine: '내 단어장', here: '이 화면의 단어', none: '☆를 눌러 저장한 단어가 여기에 모입니다.', close: '닫기', add: '내 단어장에 추가', del: '내 단어장에서 빼기', era: '시대', build: '건축물' },
    en: { book: 'Vocabulary', save: 'Save', det: 'Details', fold: 'Fold', all: 'All', mine: 'My Vocabulary', here: 'On this screen', none: 'Words you save with ☆ are kept here.', close: 'Close', add: 'Add to My Vocabulary', del: 'Remove from My Vocabulary', era: 'Era', build: 'Building' },
    ja: { book: '単語帳', save: '単語帳', det: '詳しく', fold: 'たたむ', all: 'すべて', mine: 'マイ単語帳', here: 'この画面の単語', none: '☆で保存した単語がここに集まります。', close: '閉じる', add: 'マイ単語帳に追加', del: 'マイ単語帳から削除', era: '時代', build: '建築物' },
    'zh-tw': { book: '詞彙本', save: '詞彙本', det: '詳細', fold: '收合', all: '全部', mine: '我的詞彙本', here: '本畫面的詞語', none: '按☆儲存的詞語會集中在這裡。', close: '關閉', add: '加入我的詞彙本', del: '從我的詞彙本移除', era: '時代', build: '建築' },
    'zh-cn': { book: '词汇本', save: '词汇本', det: '详细', fold: '收起', all: '全部', mine: '我的词汇本', here: '本画面的词语', none: '点☆保存的词语会集中在这里。', close: '关闭', add: '加入我的词汇本', del: '从我的词汇本移除', era: '时代', build: '建筑' }
  };
  /* title·sum·def: 읽어 올 곳, panel: 칩 안으로 옮길 설명 판, above: 칩이 올라앉을 아래쪽 막대, filters: 드롭다운으로 바꿀 단추 묶음 */
  var PAGES = {
    inventions: { title: '#card h2', hot: ['#card .when', '#card .where'], def: '#card .desc', panel: '#card', above: ['#foot'], on: function () { return D.body.classList.contains('open'); }, x: '#card #x',
      mount: '#filters', filters: [{ src: '#eras', multi: 1 }, { src: '#cats', multi: 1 }, { src: '#nats', multi: 1 }] },
    cosmic: { title: '.cardx h1', hot: ['.cardx .size'], def: '.cardx .desc', panel: '.cardx', above: ['.ctl', '.hint'] },
    earth: { title: '#ch', hot: ['#when'], def: '#cap', panel: '#panel', above: ['#bar', '#ctl', '#basis'] },
    impact: { title: '#ch', hot: [], def: '#cap', panel: ['#ch', '#cap'], above: ['footer'] },
    naval: { title: '#pt', hot: ['#pn'], def: '#rows p', panel: '#card', above: ['footer'], ctx: ['#name', '#yr'] },
    silkroad: { title: '#st', hot: ['#year'], def: '#cap', panel: '#story', above: ['#bar'],
      mount: '#nav', at: 'before', filters: [{ src: '#nav', key: 'era', cur: 'aria-current' }] },
    architecture: { title: '#name', hot: ['#place'], def: '#desc', panel: matchMedia('(max-width:999px)').matches ? ['#info', '.xtra'] : '#info', above: ['#sheet', '#ctl', '#lineup'],
      mount: 'body', bar: 'mu-arch', filters: [{ src: '#lineup .row', key: 'build', keep: 1 }] }
  };
  var id = me && me.dataset.page, P = PAGES[id];
  if (!P) return;

  function L() {
    var l = (R.lang || R.dataset.lang || new URLSearchParams(location.search).get('lang') || 'ko').toLowerCase();
    return /^zh-(tw|hant|hk)/.test(l) ? 'zh-tw' : /^zh/.test(l) ? 'zh-cn' : T[l.slice(0, 2)] ? l.slice(0, 2) : 'ko';
  }
  function t(k) { return T[L()][k]; }
  function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (tag === 'button') e.type = 'button'; return e; }
  function set(e, v) { if (e.textContent !== v) e.textContent = v; }
  function txt(s) { var e = q(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function relayout() { dispatchEvent(new Event('resize')); }
  function guard(n) { ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'wheel', 'keydown', 'keyup'].forEach(function (k) { n.addEventListener(k, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }, { passive: true }); }); }

  /* ── 단어장 저장소 (지도 편과 같은 모양) ── */
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.t === 'string'; }) : []; } catch (e) { return mem; } }
  var mem = [];
  function store(a) { mem = a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function has(w) { return load().some(function (x) { return x.t === w; }); }
  function toggle(it) {
    var a = load(), n = a.filter(function (x) { return x.t !== it.t; });
    if (n.length === a.length) n.unshift({ t: it.t, d: it.d || '', s: 0, c: 0, ctx: it.ctx || '', w: 0, f: 1 });
    store(n); paint(); if (voc.open) list();
  }
  function now() {
    var w = txt(P.title); if (!w || (P.on && !P.on())) return null;
    var c = (P.ctx || P.hot).map(txt).filter(Boolean).join(' · ');
    return { t: w, d: txt(P.def), ctx: D.title.split(/ — | · usannote| \| /)[0] + (c ? ' · ' + c : '') };
  }

  /* ── 하단 칩 ── */
  var dock = el('div'), row = el('div', 'mu-row'), book = el('button', 'mu-book'), bookT = el('span'), bookN = el('b');
  dock.id = 'mu-dock'; book.append('📖 ', bookT, bookN); row.append(book);
  var uw = q('#uw'), wide = matchMedia('(min-width:900px) and (min-height:561px)');
  function mark() { if (!uw) return; uw.classList.toggle('mu-uw', wide.matches); (wide.matches ? D.body : row).append(uw); }
  var chip = el('div', 'mu-chip'), head = el('div', 'mu-head'), ttl = el('div', 'mu-ttl'), star = el('button', 'mu-star'), det = el('button', 'mu-det'), x = el('button', 'mu-x', '×'), sum = el('p', 'mu-sum'), sumH = el('b'), sumD = el('span'), more = el('div');
  more.id = 'mu-more'; sum.append(sumH, sumD); head.append(ttl, star, det); if (P.x) head.append(x); chip.append(head, sum, more); dock.append(row, chip); chip.hidden = true;
  guard(dock); R.dataset.mu = id;
  var seen = [];
  function adopt() {
    [].concat(P.panel).forEach(function (s, i) {
      var e = q(s); if (!e || seen[i] === e) return;
      if (seen[i]) seen[i].remove();
      seen[i] = e; more.append(e);
      new MutationObserver(soon).observe(e, { childList: true, subtree: true, characterData: true });
    });
  }
  var last = '';
  function paint() {
    var it = now(), h = P.hot.map(txt).filter(Boolean).join(' · '), n = load().length;
    set(bookT, t('book')); set(bookN, n ? String(n) : ''); book.setAttribute('aria-label', t('mine') + ' ' + n);
    if (it && it.d) { var sv = load(), hole = sv.filter(function (w) { return w.t === it.t && !w.d; })[0]; if (hole) { hole.d = it.d; hole.f = 1; store(sv); } }   /* 해설보다 제목이 먼저 뜨는 편: 해설이 나오면 채운다 */
    var was = chip.hidden; chip.hidden = !it;
    if (it) {
      var on = has(it.t);
      set(ttl, it.t); set(sumH, h); set(sumD, (h && it.d ? ' · ' : '') + it.d);
      set(star, (on ? '★ ' : '☆ ') + t('save')); star.setAttribute('aria-pressed', on); star.setAttribute('aria-label', (on ? t('del') : t('add')) + ': ' + it.t);
      if (it.t !== last) { last = it.t; more.scrollTop = 0; }
    } else dock.classList.remove('more');
    var open = dock.classList.contains('more');
    set(det, open ? t('fold') : t('det')); det.setAttribute('aria-expanded', open); x.setAttribute('aria-label', t('close'));
    if (was !== chip.hidden) { seat(); relayout(); }
  }
  var pend = 0;
  function soon() { if (!pend) pend = requestAnimationFrame(function () { pend = 0; adopt(); paint(); }); }
  star.onclick = function () { var it = now(); if (it) toggle(it); };
  det.onclick = function () { dock.classList.toggle('more'); paint(); seat(); relayout(); };
  x.onclick = function () { dock.classList.remove('more'); var b = q(P.x); if (b) b.click(); };
  /* 자막(usannote-hud.js)을 켜면 body 가 자막 띠만큼 짧아지고 고정 요소의 기준이 된다 */
  function floor() { return R.classList.contains('mhud-cc') || R.classList.contains('usn-foot') ? Math.round(D.body.getBoundingClientRect().bottom) : innerHeight; }
  /* 아래 막대 위에 올라앉는다 */
  var seatB = '';
  function seat() {
    var F = floor(), top = F, d = dock.getBoundingClientRect();
    P.above.forEach(function (s) {
      var e = q(s); if (!e || more.contains(e)) return; var r = e.getBoundingClientRect();
      if (r.height && r.top > innerHeight * .28 && r.left < d.right - 4 && r.right > d.left + 4) top = Math.min(top, r.top);
    });
    var b = Math.round(F - top + 8) + 'px'; if (b !== seatB) { seatB = b; R.style.setProperty('--mu-b', b); }
    R.style.setProperty('--mu-h', Math.round(dock.offsetHeight) + 'px'); R.classList.toggle('mu-open', dock.classList.contains('more'));
  }

  /* ── 단어장 모달 ── */
  var voc = el('dialog'), vh = el('header'), vt = el('h2'), vx = el('button', '', '×'), vl = el('div', 'mu-list');
  voc.id = 'mu-voc'; voc.setAttribute('aria-labelledby', 'mu-vt'); vt.id = 'mu-vt'; vh.append(vt, vx); voc.append(vh, vl); guard(voc);
  function word(it, on) {
    var r = el('div', 'w'), l = el('div'), b = el('button', '', on ? '★' : '☆');
    l.append(el('b', '', it.t)); if (it.d) l.append(el('p', '', it.d)); if (it.ctx) l.append(el('small', '', it.ctx));
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? t('del') : t('add')) + ': ' + it.t); b.onclick = function () { toggle(it); };
    r.append(l, b); return r;
  }
  function list() {
    var a = load(), c = now(); set(vt, '📖 ' + t('book')); vx.setAttribute('aria-label', t('close')); vl.textContent = '';
    if (c && !has(c.t)) vl.append(el('h3', '', t('here')), word(c, false));
    vl.append(el('h3', '', '★ ' + t('mine') + ' (' + a.length + ')'));
    if (!a.length) vl.append(el('div', 'none', t('none')));
    a.forEach(function (w) { vl.append(word(w, true)); });
  }
  book.onclick = function () { list(); voc.showModal ? voc.showModal() : voc.setAttribute('open', ''); vl.scrollTop = 0; };
  function shut() { voc.close ? voc.close() : voc.removeAttribute('open'); }
  vx.onclick = shut; voc.addEventListener('click', function (e) { if (e.target === voc) shut(); });

  /* ── 1줄 드롭다운 ── */
  var pop = null, popOf = null, dds = [];
  function btns(f) { var s = q(f.src); return s ? [].slice.call(s.querySelectorAll('button')) : []; }
  function picked(b, f) { return (b.getAttribute(f.cur || 'aria-pressed') || 'false') !== 'false'; }
  function label(b) { return [].filter.call(b.querySelectorAll('span'), function (s) { return s.textContent.trim(); }).map(function (s) { return s.textContent.trim(); }).join(' '); }
  function name(f) { var l = f.key ? null : q(f.src + ' legend'); return l ? l.textContent : t(f.key); }
  function face() {
    dds.forEach(function (d) {
      var on = btns(d.f).filter(function (b) { return picked(b, d.f); });
      set(d.t, d.f.multi ? name(d.f) : (on[0] ? label(on[0]) : name(d.f)));
      d.n.hidden = !(d.f.multi && on.length); d.n.style.display = d.n.hidden ? 'none' : ''; set(d.n, String(on.length)); d.b.classList.toggle('on', !!(d.f.multi && on.length));
      d.b.setAttribute('aria-label', name(d.f) + (on.length ? ': ' + on.map(label).join(', ') : ''));
    });
    if (pop) fill();
  }
  function fill() {
    var f = popOf.f, keep = pop.scrollTop, at = [].indexOf.call(pop.children, D.activeElement), bs = btns(f), on = bs.filter(function (b) { return picked(b, f); });
    pop.textContent = '';
    function item(nm, chk, n, c, fn, cls) {
      var b = el('button', cls || ''), u = el('u'); b.setAttribute('role', f.multi ? 'menuitemcheckbox' : 'menuitemradio'); b.setAttribute('aria-checked', chk);
      if (c) u.style.setProperty('--c', c); else u.className = 'no';
      b.append(el('i', '', '✓'), u, el('span', '', nm), el('em', '', n == null ? '' : String(n))); if (n === 0 && !chk) b.classList.add('zero');
      b.onclick = fn; pop.append(b);
    }
    if (f.multi) item(t('all'), !on.length, null, '', function () { on.forEach(function (b) { var k = b.dataset; var live = btns(f).find(function (o) { return JSON.stringify(o.dataset) === JSON.stringify(k); }); if (live && picked(live, f)) live.click(); }); }, 'mu-all');
    bs.forEach(function (b, i) {
      var e = b.querySelector('em');
      item(label(b), picked(b, f), e ? +e.textContent : null, b.style.getPropertyValue('--c'), function () { var o = btns(f)[i]; if (o) o.click(); if (!f.multi) closePop(); else soonFace(); });
    });
    pop.scrollTop = keep; if (at >= 0 && pop.children[at]) pop.children[at].focus({ preventScroll: true });
  }
  function place() {
    var F = floor(), r = popOf.b.getBoundingClientRect(), up = r.top > innerHeight * .55; pop.style.maxHeight = Math.max(150, Math.min((up ? r.top : F - r.bottom) - 18, innerHeight * .62)) + 'px';
    var w = pop.offsetWidth; pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    pop.style.top = up ? 'auto' : r.bottom + 6 + 'px'; pop.style.bottom = up ? F - r.top + 6 + 'px' : 'auto';
  }
  function closePop(back) { if (!pop) return; pop.remove(); pop = null; popOf.b.setAttribute('aria-expanded', 'false'); if (back) popOf.b.focus(); popOf = null; }
  function openPop(d) {
    if (popOf === d) return closePop(); closePop(); popOf = d; pop = el('div', 'mu-pop' + (d.f.multi ? '' : ' one')); pop.setAttribute('role', 'menu'); guard(pop); D.body.append(pop); fill(); place(); d.b.setAttribute('aria-expanded', 'true');
    pop.addEventListener('keydown', function (e) { var k = [].indexOf.call(pop.children, D.activeElement), s = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (s) { e.preventDefault(); pop.children[(k + s + pop.children.length) % pop.children.length].focus(); } });
  }
  addEventListener('pointerdown', function (e) { if (pop && !pop.contains(e.target) && !popOf.b.contains(e.target)) closePop(); }, true);
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) { e.stopPropagation(); closePop(true); } }, true);
  addEventListener('resize', function () { if (!R.classList.contains('uwb')) seat(); if (pop) place(); });
  var pf = 0; function soonFace() { if (!pf) pf = requestAnimationFrame(function () { pf = 0; face(); }); }
  function filters() {
    if (!P.filters) return; var m = q(P.mount); if (!m) return;
    var bar = el('div', 'mu-dd' + (P.bar ? ' ' + P.bar : '')); guard(bar);
    P.filters.forEach(function (f) {
      var s = q(f.src); if (!s) return; var b = el('button'), d = { f: f, b: b, t: el('span'), n: el('i') };
      b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b.append(d.t, d.n); b.onclick = function () { openPop(d); }; bar.append(b); dds.push(d);
      if (!f.keep) s.classList.add('mu-src'); new MutationObserver(soonFace).observe(s, { childList: true, subtree: true, attributes: true, characterData: true });
    });
    if (P.at === 'before') m.before(bar); else m.prepend(bar); face();
  }

  function start() {
    /* 단어장 v1(usannote-wordbook.js)이 있으면 칩·모달·워터마크는 그쪽이 맡고, 여기서는 드롭다운만 만든다.
       빈 #mu-dock 은 3D 구도가 칩 자리를 비켜 가도록 재는 자리표시다 */
    if (R.classList.contains('uwb')) {
      dock.textContent = ''; dock.setAttribute('aria-hidden', 'true');
      /* 유물 3D 단추(relic-link.js)는 #mu-more 의 변화를 보고 붙는다. 단어장이 항목을 바꿀 때마다 이 글자를 고친다 */
      more.textContent = ''; more.append(el('span')); dock.append(more); D.body.append(dock); filters(); relayout();
      new MutationObserver(soonFace).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
      new MutationObserver(soonFace).observe(D.body, { attributes: true, attributeFilter: ['class'] });
      return;
    }
    D.body.append(dock, voc); mark(); wide.addEventListener ? wide.addEventListener('change', mark) : wide.addListener(mark); filters(); adopt(); paint(); seat(); relayout();
    new MutationObserver(function () { soon(); soonFace(); if (voc.open) list(); }).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
    new MutationObserver(soon).observe(D.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(function () { seat(); requestAnimationFrame(seat); }).observe(R, { attributes: true, attributeFilter: ['class', 'style'] });
    if (window.ResizeObserver) { var o = new ResizeObserver(function () { seat(); }); P.above.concat().forEach(function (s) { var e = q(s); if (e) o.observe(e); }); var h = 0; new ResizeObserver(function () { var k = dock.offsetHeight; if (Math.abs(k - h) > 3) { h = k; relayout(); } }).observe(dock); }
    addEventListener('storage', function (e) { if (e.key === KEY) { paint(); if (voc.open) list(); } });
    window.MuseumUI = { paint: paint, seat: seat, version: '1231a' };
  }
  /* 화면을 스크립트가 그리는 편은 설명 판이 생길 때까지 기다린다 */
  (function wait(n) { if (q([].concat(P.panel)[0]) && P.above.some(q)) start(); else if (n < 600) setTimeout(function () { wait(n + 1); }, 50); })(0);
})();
