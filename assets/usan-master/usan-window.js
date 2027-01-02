/* 우산노트 · usan-window.js v1.0 (2027-01-02) — 창 공통 3종: 명도 · 왼쪽 아래 크기 손잡이 · 최소화

   명도     ◐ 를 누를 때마다 100 → 120 → 140 → 80%. 창 하나의 밝기만 바꾼다
   크기     왼쪽 아래 손잡이를 끌면 오른쪽 위를 못 박은 채 커지고 작아진다. 한 번 누르면 기본 → 크게 → 작게, 두 번 누르면 처음으로. 방향키도 된다
   최소화   − 를 누르면 제목 한 줄만 남는다. 창은 닫힌 것이 아니므로 뒤로 가기(S23)와 × 는 그대로 창을 닫는다
   어느 창   hub.json 의 window.list. 편마다 따로 만들지 않는다. 자막·명언·설명 창의 옮기기(S33)와 글씨 크기(S34)는 원래 것을 그대로 두고 건드리지 않는다
   재생     pause() 를 부르지 않는다(S35). 기억은 이 기기의 usannote_win_v1 에만 한다 */
(function (w, d) {
'use strict';
if (w.USAN_WINDOW) return;
var M = w.USAN_MASTER, KEY = 'usannote_win_v1', root = d.documentElement, C = null, seen = new WeakMap(), live = [], store = {};
try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
function keep() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
function li() { var l = (root.lang || 'ko').toLowerCase(); return /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 3 : 4) : Math.max(0, ['ko', 'en', 'ja'].indexOf(l.slice(0, 2))); }
var TX = { light: ['창 밝기 {n}%', 'Window brightness {n}%', 'ウィンドウの明るさ {n}%', '視窗亮度 {n}%', '窗口亮度 {n}%'], size: ['창 크기 조절', 'Resize window', 'ウィンドウのサイズ', '調整視窗大小', '调整窗口大小'], min: ['창 접기', 'Minimize window', 'ウィンドウを最小化', '最小化視窗', '最小化窗口'], back: ['창 펼치기', 'Restore window', 'ウィンドウを元に戻す', '還原視窗', '还原窗口'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'] };
function T(k, n) { return TX[k][li()].replace('{n}', n); }
function el(t, c, h) { var e = d.createElement(t); e.className = c; if (h) e.innerHTML = h; if (t === 'button') e.type = 'button'; return e; }
function ic(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
function say(e, t) { if (e.title !== t) { e.title = t; e.setAttribute('aria-label', t); } }
var I = { light: ic('<circle cx="12" cy="12" r="7.5"/><path d="M12 4.500v15a7.500 7.500 0 0 0 0-15z" fill="currentColor" stroke="none"/>'), min: ic('<path d="M6 16.500h12"/>'), back: ic('<path d="M7 14l5-5 5 5"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), size: ic('<path d="M5 9v10h10M5 19L13 11"/>') };
var css = el('style', ''); css.textContent =
'.usw-b,.usw-f button,.usw-s button{all:unset;box-sizing:border-box;display:inline-grid!important;place-items:center;flex:none;width:44px;height:44px;border-radius:8px;color:#D9D3C4;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.usw-b:active,.usw-f button:active,.usw-s button:active{opacity:.78}.usw-b:focus-visible,.usw-f button:focus-visible,.usw-s button:focus-visible{outline:2px solid #D2AC5C;outline-offset:-3px}' +
'.usw-b svg,.usw-f svg,.usw-s svg{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
'.usw-g{display:inline-flex;flex:none}.usw-g.fl{position:absolute;z-index:3;border-radius:0 0 0 8px;background:rgba(10,18,32,.72)}' +
'.usw-f{position:relative;flex:none;height:24px;margin:0;padding:0;clear:both}.usw-f.usw-f.usw-f button{position:absolute!important;inset:auto auto 0 0!important;height:36px!important;width:44px!important;place-items:end start;padding:0 0 5px 6px!important;touch-action:none;cursor:nesw-resize;opacity:.8}.usw-f.usw-f.usw-f svg{width:16px!important;height:16px!important}' +
'.usw-s{display:none}[data-usw-min]>.usw-s{display:flex!important;align-items:center;min-height:44px;padding-left:14px}.usw-s span{flex:1 1 auto;min-width:0;overflow:hidden;font-size:14px;font-weight:700;line-height:1.35;color:#FBF4E2;white-space:nowrap;text-overflow:ellipsis}' +
'[data-usw-min]>:not(.usw-s){display:none!important}[data-usw-min][data-usw-min]{width:min(300px,calc(100vw - 24px))!important;height:fit-content!important;min-height:0!important;max-height:none!important;padding:0!important;overflow:hidden!important;translate:0 var(--usw-up,0px)!important}' +
'.usn-pp-l:has([data-usw-min]){background:none!important;pointer-events:none!important}.usn-pp-l [data-usw-min]{pointer-events:auto}';
d.head.appendChild(css);

function box() { return { w: w.innerWidth, h: w.innerHeight }; }
function shape() { var b = box(); return b.w > b.h ? (b.h < 520 ? 'l' : 'w') : 'p'; }          /* 눕힌 휴대폰 · 넓은 화면 · 세로: 크기를 따로 기억한다 */
function turned() { return root.classList.contains('ux-land'); }                            /* 화면을 돌려 그린 동안은 좌표가 달라 크기를 바꾸지 않는다 */
function shut(W) { var b = W.e.querySelector(W.c.close); if (b) b.click(); }
function light(W, k) { W.k = k; W.e.style.filter = k === 1 ? '' : 'brightness(' + k + ')'; }
function label(W) { say(W.bl, T('light', Math.round(W.k * 100))); if (W.bm) say(W.bm, T('min')); say(W.bs, T('size')); say(W.sb, T('back')); say(W.sx, T('close')); }
function free(W) { ['width', 'height', 'max-width', 'max-height', 'min-height', 'translate'].forEach(function (k) { W.e.style.removeProperty(k); }); W.sized = false; }
/* 오른쪽 위를 못 박는다. 바닥에 붙은 창(휴대폰의 아래 시트)은 오른쪽 아래를 못 박는다 */
function fit(W, a, W1, H1) {
  var b = box(), low = a.bottom > b.h - 70 && a.top > b.h * .2, e = W.e, r; W1 = Math.round(Math.min(Math.max(W1, Math.min(C.minW, a.width)), a.right - 6)); H1 = Math.round(Math.min(Math.max(H1, Math.min(C.minH, a.height)), low ? a.bottom - 6 : b.h - 6 - a.top));
  function set(k, v) { e.style.setProperty(k, v, 'important'); } set('translate', '0px 0px'); set('max-width', 'none'); set('max-height', 'none'); set('min-height', '0'); set('width', W1 + 'px'); set('height', H1 + 'px');
  r = e.getBoundingClientRect(); set('translate', Math.round(a.right - r.right) + 'px ' + Math.round(low ? a.bottom - r.bottom : a.top - r.top) + 'px'); W.sized = true; return [W1, H1];
}
function base(W) { var s = ['width', 'height', 'max-width', 'max-height', 'min-height', 'translate'].map(function (k) { return [k, W.e.style.getPropertyValue(k), W.e.style.getPropertyPriority(k)]; }), r; free(W); r = W.e.getBoundingClientRect(); s.forEach(function (x) { if (x[1]) W.e.style.setProperty(x[0], x[1], x[2]); }); return r; }
function save(W, v) { var o = store[W.c.id] = store[W.c.id] || {}; if (v) { var b = box(); o[shape()] = [+(v[0] / b.w).toFixed(4), +(v[1] / b.h).toFixed(4)]; } else delete o[shape()]; keep(); }
function recall(W) { var o = store[W.c.id], v = o && o[shape()], b = box(); if (!v || turned() || W.e.hasAttribute('data-usw-min')) return; var a = base(W); if (a.width) fit(W, a, v[0] * b.w, v[1] * b.h); }
/* 접은 창은 서명 · 재생 막대 · 자막을 덮지 않는다(H04 · S40). 겹치면 그 위로 비켜 선다. 막대가 숨었다 나와도 look 이 다시 잰다 */
function lift(W) {
  if (!W.e.hasAttribute('data-usw-min')) { W.e.style.removeProperty('--usw-up'); W.up = 0; return; }
  var r = W.e.getBoundingClientRect(), b0 = r.bottom + (W.up || 0), h = r.height, y = b0, L = []; (C.under || []).forEach(function (q) { [].forEach.call(d.querySelectorAll(q), function (e) { if (W.e.contains(e) || e.contains(W.e)) return; var a = e.getBoundingClientRect(); if (a.width && a.height && a.height < w.innerHeight * .4 && a.right > r.left && a.left < r.right) L.push(a); }); });
  L.sort(function (a, b) { return b.bottom - a.bottom; }).forEach(function (a) { if (a.top < y && a.bottom > y - h) y = a.top - 8; }); var up = y < 60 ? 0 : Math.round(b0 - y); if (up !== (W.up || 0)) { W.up = up; W.e.style.setProperty('--usw-up', -up + 'px'); }
}
function place(W) { if (W.pad) W.pad.style.bottom = getComputedStyle(W.e).paddingBottom; if (!W.fl) return; var x = W.e.querySelector(W.c.close); if (!x) return; W.fl.style.right = (W.e.clientWidth - x.offsetLeft) + 'px'; W.fl.style.top = x.offsetTop + 'px'; }

function dress(e, c) {
  var x = e.querySelector(c.close); if (!x || seen.has(e)) return; var W = { e: e, c: c, k: 1, step: 0 }, g = el('span', 'usw-g'), f = el('div', 'usw-f'), s = el('div', 'usw-s'); seen.set(e, W); live.push(W);
  W.bl = el('button', 'usw-b', I.light); g.appendChild(W.bl); if (c.min) { W.bm = el('button', 'usw-b', I.min); g.appendChild(W.bm); }
  if (c.at === 'float') { g.classList.add('fl'); W.fl = g; e.appendChild(g); } else x.parentNode.insertBefore(g, x);
  W.bs = el('button', '', I.size); f.appendChild(W.bs); e.appendChild(f); if (c.foot === 'pad') { f.style.cssText = 'position:absolute;left:0;width:44px;bottom:' + getComputedStyle(e).paddingBottom; W.pad = f; }   /* 아래 막대가 덮는 시트는 그 위에 놓는다 */
  W.st = el('span', ''); W.sb = el('button', '', I.back); W.sx = el('button', '', I.x); s.appendChild(W.st); s.appendChild(W.sb); s.appendChild(W.sx); e.appendChild(s);
  W.bl.addEventListener('click', function (v) { v.stopPropagation(); var L = C.light, k = L[(L.indexOf(W.k) + 1) % L.length]; light(W, k); (store[c.id] = store[c.id] || {}).b = k; keep(); label(W); });
  if (W.bm) W.bm.addEventListener('click', function (v) { v.stopPropagation(); var t = c.title && e.querySelector(c.title); W.st.textContent = t ? t.firstChild && t.firstChild.nodeType === 3 ? t.firstChild.nodeValue : t.textContent : ''; free(W); e.setAttribute('data-usw-min', ''); label(W); lift(W);   /* 정해 둔 크기를 풀어야 한 줄로 접힌다. 펼칠 때 recall 이 되돌린다 */
    if (!v.detail) W.sb.focus({ preventScroll: true }); });
  W.sb.addEventListener('click', function (v) { v.stopPropagation(); e.removeAttribute('data-usw-min'); lift(W); recall(W); place(W); if (W.bm && !v.detail) W.bm.focus({ preventScroll: true }); });
  W.sx.addEventListener('click', function (v) { v.stopPropagation(); e.removeAttribute('data-usw-min'); shut(W); });
  grip(W); light(W, (store[c.id] || {}).b || 1); if (C.light.indexOf(W.k) < 0) light(W, 1); recall(W); place(W); label(W);
  if (c.clear && W.fl) { var z = e.querySelector(c.clear); if (z) z.style.paddingRight = '92px'; }
}
function grip(W) {
  var b = W.bs, p = null, last = 0;
  b.addEventListener('pointerdown', function (v) { if (turned()) return; v.preventDefault(); v.stopPropagation(); p = { x: v.clientX, y: v.clientY, a: W.e.getBoundingClientRect(), m: 0 }; try { b.setPointerCapture(v.pointerId); } catch (e) {} });
  b.addEventListener('pointermove', function (v) { if (!p) return; v.stopPropagation(); var x = v.clientX - p.x, y = v.clientY - p.y; if (!p.m && Math.hypot(x, y) < 6) return; p.m = 1; p.v = fit(W, p.a, p.a.width - x, p.a.height + y); place(W); });
  function up(v) { if (!p) return; v.stopPropagation(); var q = p; p = null; if (q.m) { save(W, q.v); return; } if (v.type === 'pointercancel') return; var n = Date.now(), twice = n - last < 350; last = n; cycle(W, twice); }
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', function (v) { v.stopPropagation(); if (!v.detail) cycle(W); });
  b.addEventListener('keydown', function (v) { var D = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowDown: [0, 24], ArrowUp: [0, -24] }[v.key]; if (!D || turned()) return; v.preventDefault(); v.stopPropagation(); var a = W.e.getBoundingClientRect(); save(W, fit(W, a, a.width + D[0], a.height + D[1])); place(W); });
}
function cycle(W, home) { if (turned()) return; W.step = home ? 0 : (W.step + 1) % C.sizes.length; var k = C.sizes[W.step]; if (k === 1) { free(W); save(W, null); } else { var a = base(W); save(W, fit(W, a, a.width * k, a.height * k)); } place(W); }

/* 창이 뜨는 것은 누른 뒤이거나 작품이 스스로 여는 때다. 누름 뒤에 바로, 그 밖에는 0.4초마다 본다(화면이 바뀔 때마다 전체를 훑지 않는다) */
function look() { if (!C || d.hidden) return; C.list.forEach(function (c) { var a = d.querySelectorAll(c.sel); for (var i = 0; i < a.length; i++) if (a[i].getClientRects().length) { var W = seen.get(a[i]); if (!W) dress(a[i], c); else if (!W.on) { W.e.removeAttribute('data-usw-min'); recall(W); place(W); label(W); } else if (W.e.hasAttribute('data-usw-min')) lift(W); } });
  live = live.filter(function (W) { var on = W.e.isConnected && W.e.getClientRects().length > 0; W.on = on; return W.e.isConnected; }); }
function soon() { setTimeout(look, 0); setTimeout(look, 90); }
var rz = 0; w.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { live.forEach(function (W) { free(W); recall(W); place(W); }); }, 160); });
d.addEventListener('click', soon, true); d.addEventListener('keyup', soon, true); d.addEventListener('pointerup', soon, true);
M.hub.then(function (h) { C = h.window; look(); setInterval(look, 400); });
w.USAN_WINDOW = { version: '1.0.0', look: look, list: function () { return live.map(function (W) { return { id: W.c.id, on: !!W.on, light: W.k, min: W.e.hasAttribute('data-usw-min'), sized: !!W.sized }; }); } };
})(window, document);
