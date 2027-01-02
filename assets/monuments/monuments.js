/* USANNOTE · monuments v1.6.0 (2027-01-02)
   지도 11편과 실크로드 3D 에 세우는 유적·유물. 쓰는 법: <script src="assets/monuments/monuments.js?v=1.6.0" defer></script> 한 줄.
   · 그 자리가 화면에 들어오면 1.4초 만에 다 짓는다(BUILD): 25% 기초 · 65% 골조와 비계 · 95% 지붕·돔 · 100% 완공 광택. 같은 곳의 핀이 있으면 그 핀이 공개된 뒤에 짓는다
   · 재생 막대를 그 전으로 되감으면 같은 빠르기로 역순 분해된다. 일시정지 중에도 짓던 것은 마저 짓는다
   · 유적은 언제나 실제 위치에 선다. 빈자리를 찾아 다른 곳(바다·이웃 나라)에 짓지 않는다. 화면 밖에 있으면 그 자리가 보일 때까지 그리지 않는다
   · 자리(앵커)와 이름표를 나눈다(규격 L01~L05, assets/usan-world/anchor.js). 모형은 앵커에서 0px 이고, 겹침을 피해 움직이는 것은 이름표뿐이다
   · 배의 앵커는 그 항구에서 가장 가까운 앞바다의 한 점이다. 선체가 바다 안에 드는 만큼만 크기를 이어서 줄이고, 배율이 바뀌어도 계단으로 커지거나 작아지지 않는다
   · 지도와 병사를 가리지 않게 작게(휴대폰 약 50px), 지명과 핀보다 아래 층에 그린다. 지도를 돌리면 그 자리에 붙어 움직인다
   · 유적의 실제 위치가 하단 자막·단추에 걸리는 장면은 자동 카메라의 하단 여백만 키워 화면 안쪽으로 올린다. 경도·위도는 옮기지 않고, 손으로 움직인 화면은 건드리지 않는다
   · 지명이 빽빽하면 해설 대신 한 줄 이름 칩을 먼저 띄우고, [자세히]를 눌러야 전체 해설이 열린다
   · 누르면 한 줄 해설(5개국어). 장소·연도·해설은 data/<페이지>.json, 모형은 monuments-models.js, 그리기는 monuments-gl.js
   · 지구본이 준비되고 그 장면에 세울 것이 있을 때만 나머지 파일을 내려받는다. ?clean=1(촬영)과 ?preview=60 에서는 붙지 않는다 */
(function () {
'use strict';
if (window.USAN_MON || /[?&](clean=1|preview=60)(&|$)/.test(location.search)) return;
var D = document, R = D.documentElement, ME = D.currentScript, BASE = new URL('.', ME.src).href, V = '1.6.0';
var page = (ME.getAttribute('data-page') || location.pathname.split('/').pop() || '').replace(/\.html$/, ''), SILK = page === 'silkroad-trade-3d';
var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'], GAP = 8, BUILD = 1.4, reduce = false;
try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
var UI = { close: ['닫기', 'Close', '閉じる', '關閉', '关闭'], more: ['해설 보기', 'show note', '解説を見る', '顯示解說', '显示解说'], full: ['자세히', 'More', '詳しく', '詳細', '详细'] };
function li() { var l = (R.getAttribute('data-lang') || R.lang || 'ko').toLowerCase(); return /^en/.test(l) ? 1 : /^ja/.test(l) ? 2 : /^zh-(cn|hans)/.test(l) ? 4 : /^zh/.test(l) ? 3 : 0; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ── 페이지마다 다른 부분: 붙일 곳, 진행률, 좌표 투영 ── */
var map = SILK ? {
  host: function () { return window.SR && SR.ready ? D.body : null; }, area: function () { return { left: 0, top: 0, width: innerWidth, height: innerHeight }; }, on: function () { return true; }, overlay: function () { return D.getElementById('labels'); },
  prog: function (it) { var y = SR.st.year, a = it.at; return y >= a[2] ? -1 : clamp((y - a[0]) / (a[1] - a[0]), 0, 1); }, key: function () { return 'y'; }, here: function () { return true; },
  proj: function (ll) { var a = ll[1] * Math.PI / 180, o = ll[0] * Math.PI / 180, r = silkR(), c = SR.cam, p = silkP(a, o, r), v = mul(c.matrixWorldInverse.elements, p, 1), q = mul(c.projectionMatrix.elements, v, 1), e = c.matrixWorld.elements, f = (e[12] - p[0]) * p[0] + (e[13] - p[1]) * p[1] + (e[14] - p[2]) * p[2]; return { x: (q[0] / q[3] + 1) / 2 * innerWidth, y: (1 - q[1] / q[3]) / 2 * innerHeight, f: q[3] > 0 && f > 0 ? 1 : 0 }; }, pins: function () { return []; }
} : {
  host: function () { var g = window.EXPLORATION_GLOBE; return g && g.sg && g.sg.proj && window.USAN_DGATE && window.ROME ? D.getElementById('globeLayer') : null; }, area: function () { return D.getElementById('mapbox').getBoundingClientRect(); }, overlay: function () { return D.getElementById('globeOverlay'); },
  on: function () { return R.classList.contains('globe-on'); }, key: function () { return USAN_DGATE.state().scene; }, prog: function (it) { var p = clamp(USAN_DGATE.state().pct / 100, 0, 1), t = it && it.turn; return !t ? p : p <= t[0] || p > t[1] ? -1 : Math.max(.005, p); }, here: function (it, k) { return it.s === k; },
  proj: function (ll) { return EXPLORATION_GLOBE.sg.proj(ll[0], ll[1]); }, pins: function (k) { var s = ROME.SCENES[k]; return s && s.pins ? s.pins.map(function (p) { return p.ll; }).filter(Boolean) : []; }
};
function mul(e, p, w) { w = p.length > 3 ? p[3] : w; return [0, 1, 2, 3].map(function (i) { return e[i] * p[0] + e[4 + i] * p[1] + e[8 + i] * p[2] + e[12 + i] * w; }); }
/* 실크로드 지구본의 축과 반지름은 그 페이지의 도시 좌표에서 그대로 읽는다 */
var SK = null;
function silkInit() { var h = SR.hubs[0], v = h.p, d = 1e9; SK = { r: Math.hypot(v.x, v.y, v.z), f: 0, err: 0 }; for (var f = 0, best = 0; f < 8; f++) { SK.f = f; var q = silkP(h.la * Math.PI / 180, h.lo * Math.PI / 180, SK.r), e = Math.hypot(q[0] - v.x, q[1] - v.y, q[2] - v.z); if (e < d) { d = e; best = f; } } SK.f = best; SK.err = d; }
function silkR() { if (!SK) silkInit(); return SK.r; }
function silkP(a, o, r) { var c = Math.cos(a), x = c * Math.sin(o), z = c * Math.cos(o), f = SK.f; if (f & 4) { var t = x; x = z; z = t; } return [(f & 1 ? -x : x) * r, Math.sin(a) * r, (f & 2 ? -z : z) * r]; }

/* ── 꾸밈 ── */
var CSS = '.mon-l{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:6;contain:layout style}.mon-l.mon-fix{position:fixed;z-index:3}' +
'.mon{all:unset;position:absolute;left:0;top:0;box-sizing:border-box;display:block;text-align:center;pointer-events:auto;cursor:pointer;opacity:0;visibility:hidden;transition:opacity .22s ease-out,visibility 0s .22s;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}' +
'.mon.on{opacity:1;visibility:visible;transition:opacity .3s ease-out}.mon.cut{transition:none}.mon canvas{display:block;margin:0 auto;pointer-events:none}' +
'.mon b,.mon i{display:block;font-style:normal;white-space:nowrap;text-shadow:0 1px 2px #04080f,0 0 6px rgba(4,8,15,.9);font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",system-ui,sans-serif;letter-spacing:0}' +
'.mon b{font-size:12px;line-height:16px;font-weight:700;color:#f6eeda}.mon i{font-size:11px;line-height:14px;font-weight:600;color:#e7c777}.mon:focus-visible{outline:2px solid #ffe2a0;outline-offset:2px;border-radius:8px}' +
'.mon-ul{position:absolute;inset:0;overflow:hidden;pointer-events:none}.mon-ul.mon-fix{position:fixed}.mon-u{position:absolute;left:0;top:0;opacity:0;visibility:hidden;transition:opacity .22s ease-out,visibility 0s .22s}.mon-u.on{opacity:1;visibility:visible;transition:opacity .3s ease-out}.mon-u.cut{transition:none}.mon-u canvas{display:block;filter:brightness(.94)}.mon-u.hi canvas{filter:none}.mon.back{pointer-events:none}.mon.nolab b,.mon.nolab i{visibility:hidden}' +
'.mon-lead{position:absolute;left:0;top:0;height:0;border-top:1.5px dashed rgba(240,212,143,.75);transform-origin:0 0;opacity:0;transition:opacity .2s}.mon-lead.on{opacity:1}.mon-dot{position:absolute;left:-4px;top:-4px;width:8px;height:8px;box-sizing:border-box;border:1.5px solid #f0d48f;border-radius:50%;background:rgba(8,14,25,.6);opacity:0;transition:opacity .2s}.mon-dot.on{opacity:1}' +
'.mon-tip{position:absolute;left:0;top:0;box-sizing:border-box;max-width:calc(100% - 16px);padding:7px 12px;border:1px solid rgba(240,212,143,.55);border-radius:9px;background:rgba(8,14,25,.93);color:#f7f0df;font:500 13px/19px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",system-ui,sans-serif;letter-spacing:0;white-space:nowrap;word-break:keep-all;opacity:0;visibility:hidden;transition:opacity .18s;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.mon-tip.on{opacity:1;visibility:visible}.mon-tip.cover{background:#080e19}' +
'.mon-tip.mini{padding:0 5px 0 12px;height:32px;line-height:30px;border-radius:16px;display:flex;align-items:center;gap:9px;background:#0a1120}.mon-tip.mini::after{content:"";position:absolute;inset:-7px -3px}.mon-tip.mini strong{font-weight:700;color:#f6eeda}.mon-tip.mini em{font-style:normal;font-weight:600;color:#e7c777;margin-left:6px}.mon-tip u{text-decoration:none;box-sizing:border-box;height:22px;line-height:22px;padding:0 10px;border-radius:11px;background:#e7c777;color:#141a27;font-size:12px;font-weight:700;cursor:pointer}.mon-tip:focus-visible{outline:2px solid #ffe2a0;outline-offset:2px}' +
'html[lang^=zh] .mon-tip,html[lang^=ja] .mon-tip{word-break:normal}@media(prefers-reduced-motion:reduce){.mon,.mon-u,.mon-tip,.mon-lead,.mon-dot{transition:none!important}}@media print{.mon-l,.mon-ul{display:none}}';

/* ── 피해야 할 것들 ── */
var vis = Element.prototype.checkVisibility ? function (e, o) { return e.checkVisibility(o ? { opacityProperty: true, visibilityProperty: true } : { visibilityProperty: true }); } : function (e, o) { var s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && (!o || +s.opacity > .02); };
var A = { left: 0, top: 0, width: 1, height: 1 }, hud = [], hudEl = [], hudAt = 0, layer = null, under = null;
var PANELS = 'header,#legend,#stagePick,.ux-sp-card,.utg-bar,.utg-next,.usan-bar,[role=dialog],[role=alertdialog],.pan,.usn-cap,.usn-chips,.usn-quad,.usn-src,.usn-wm,#flow,#eraFlow,.era-panel,.flow-panel', KEEP = '#mvAuto,#mapCtrl,.usn-cap,.usn-chips,.usn-quad,.usn-src,.usn-wm';
function rel(r) { return [r.left - A.left, r.top - A.top, r.right - A.left, r.bottom - A.top]; }
function inside(r) { return r[2] > 0 && r[3] > 0 && r[0] < A.width && r[1] < A.height && r[2] - r[0] > 1 && r[3] - r[1] > 1; }
function big(r) { return (Math.min(r[2], A.width) - Math.max(r[0], 0)) * (Math.min(r[3], A.height) - Math.max(r[1], 0)) > A.width * A.height * .55; }
/* 화면 위의 단추·글자: 어떤 것이 있는지는 0.7초마다 훑고, 그 위치와 크기는 매 프레임 다시 읽는다. 5초 뒤 스르르 숨는 단추도 돌아올 자리로 비워 둔다 */
function scanHud() {
  var out = [], ov = map.overlay(), skip = SILK ? null : D.getElementById('globeLayer'), w = D.createTreeWalker(R /* 공용 셸은 body 바깥에 붙는다 */, 1, { acceptNode: function (e) {
    if (e === layer || e === under || e === ov || e === skip || /^(HEAD|SCRIPT|STYLE|SVG|svg|NOSCRIPT|TEMPLATE|CANVAS|OPTION)$/.test(e.tagName)) return 2;
    if (e.matches(PANELS)) return 1; if (e.checkVisibility ? !e.checkVisibility() : !e.offsetParent && getComputedStyle(e).display === 'none') return 2; return 1; } }), e;
  while ((e = w.nextNode())) {
    var btn = /^(BUTTON|INPUT|SELECT|IMG|VIDEO)$/.test(e.tagName), own = btn || e.matches(PANELS); if (!own) for (var c = e.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && /\S/.test(c.data)) { own = true; break; } if (!own) continue;
    out.push([e, btn, !!e.closest(KEEP), !!e.closest('#mvAuto,#mapCtrl,.usn-chips,.usn-quad')]);
  }
  hudEl = out; hudAt = performance.now();
}
/* 한국사 지도가 스스로 세우는 유적과 부대 */
function own() { var K = window.HIST_BOX; return K ? K.mons.filter(function (b) { return b.w > 0; }).map(function (b) { var r = [b.x, b.y, b.x + b.w, b.y + b.h]; r.own = true; return r; }) : []; }
function readHud() { hud = own(); for (var i = 0; i < hudEl.length; i++) { var e = hudEl[i][0], r = rel(e.getBoundingClientRect()); if (hudEl[i][3]) { /* 자막이 한 줄↔두 줄로 바뀌면 이 단추들이 위아래로 밀린다 */ r[1] -= 30; r[3] += 30; } if (e.id === 'gvCapMain' && r[3] - r[1] < 34) r[1] -= 24; if (e.id === 'stagePick') r[2] = Math.min(A.width, Math.max(r[2], r[0] + 260)); if (inside(r) && !big(r) && (hudEl[i][2] || vis(e, !hudEl[i][1]))) hud.push(r); } }
/* ── 하단 안전 여백 ── 유적의 실제 위치가 하단 자막·단추에 걸리는 장면만, 자동 카메라의 목표를 올린다. 위쪽 핀이 밀려나면 그만큼 물러난다. 좌표는 그대로다.
   감상 모드는 이야기를 따라가는 카메라가 따로 있어 손대지 않는다 */
var touched = null, tries2 = 0, kAt = 0, kept = {};
function watching() { return R.classList.contains('mv2') && !R.classList.contains('mv-explore'); }
function floor(x) { var y = A.height - 6; hud.forEach(function (r) { if (!r.own && r[1] > A.height * .34 && r[3] > A.height * .6 && r[0] < x + 30 && r[2] > x - 30) y = Math.min(y, r[1]); }); return Math.max(y, A.height * .46) - 12; }
function under_(q) { return q.f && q.x > 6 && q.x < A.width - 6 && q.y < A.height + 12 && q.y > floor(q.x) + 1; }
/* 오른쪽 아래 2×2 단추처럼 옆에 있는 단추 밑에 깔린 유적은 지구본을 옆으로 조금(최대 96px) 돌려 드러낸다. 돌릴 px 를 준다 */
function side(q) { if (!q.f || q.x < 6 || q.x > A.width - 6 || q.y < 6 || q.y > A.height - 6) return 0; var v = 0; hud.forEach(function (r) { if (r.own || r[2] - r[0] > A.width * .5 || r[0] > q.x + 32 || r[2] < q.x - 32 || r[1] > q.y + 10 || r[3] < q.y - 48) return; var d = r[0] > A.width * .5 ? r[0] - 38 - q.x : r[2] < A.width * .5 ? r[2] + 38 - q.x : 0; if (Math.abs(d) > Math.abs(v)) v = d; }); return Math.abs(v) > 96 ? 0 : v; }
function keep(i, t, proj) {
  if (!items || watching() || R.classList.contains('ux-land')) return; var S = items.filter(function (it) { return map.here(it, i); }); if (!S.length) return;
  var a = map.area(); if (a.width < 60 || a.height < 120) return; var A0 = A; A = { left: a.left, top: a.top, width: a.width, height: a.height }; scanHud(); readHud();
  var S0 = S; S = S.filter(function (it) { return under_(proj(it.ll)); }); var d0 = t.dist, l0 = t.lat, o0 = t.lon;
  if (S.length) { var roof = 8; hud.forEach(function (r) { if (!r.own && r[1] < A.height * .2 && r[3] < A.height * .4 && r[2] - r[0] > A.width * .4) roof = Math.max(roof, r[3]); }); roof += 10;
    var P = map.pins(i).filter(function (ll) { var q = proj(ll); return q.f && q.y > roof - 18 /* 캡슐에 반 넘게 가린 핀은 원래도 못 보던 것 */ && q.y < A.height && q.x > 0 && q.x < A.width; });
    for (var n = 0; n < 7; n++) { var d = -1e9, ys = 0, fl = 0; S.forEach(function (it) { var q = proj(it.ll), f = floor(q.x); if (q.y - f > d) { d = q.y - f; ys = q.y; fl = f; } }); if (d < 1) break;
      var top = 1e9; P.forEach(function (ll) { top = Math.min(top, proj(ll).y); }); if (top < 1e9 && top - d < roof - 1 && t.dist < 1 + (d0 - 1) * 1.9) t.dist = Math.min(1 + (d0 - 1) * 1.9, 1 + (t.dist - 1) * clamp((ys - top) / Math.max(40, fl - roof), 1.02, 1.9));
      S.forEach(function (it) { var q = proj(it.ll), f = floor(q.x); d = Math.max(q.y - f, it === S[0] ? -1e9 : d); }); if (d < 1) continue; var y1 = proj(S[0].ll).y; t.lat -= .4; var k = (y1 - proj(S[0].ll).y) / .4; t.lat += .4; if (!(k > .5)) break; t.lat = clamp(t.lat - d / k, -78, 78); } }
  var B = S0.filter(function (it) { return side(proj(it.ll)); })[0]; if (B) { var dx = side(proj(B.ll)), Q = map.pins(i).map(proj).filter(function (q) { return q.f && q.x > 14 && q.x < A.width - 14 && q.y > 0 && q.y < A.height; }); /* 보이던 핀이 화면 밖으로 나가지 않는 만큼만 */ Q.forEach(function (q) { dx = dx < 0 ? Math.min(0, Math.max(dx, 14 - q.x)) : Math.max(0, Math.min(dx, A.width - 14 - q.x)); });
    for (var z = 0, x9 = proj(B.ll).x + dx; z < 4 && Math.abs(dx) > 1; z++) { var xa = proj(B.ll).x; t.lon += .4; var kx = (proj(B.ll).x - xa) / .4; t.lon -= .4; if (!(kx < -.5)) break; t.lon += clamp((x9 - xa) / kx, -25, 25); } }
  kept[i] = S.length || B ? { side: +(t.lon - o0).toFixed(2), up: +(l0 - t.lat).toFixed(2), out: +((t.dist - 1) / (d0 - 1)).toFixed(2) } : 0; A = A0; hudAt = 0;
}
/* 자막 줄 수가 바뀌거나 이 파일이 늦게 도착해 처음 구도에 못 끼었을 때 한 번만 다시 맞춘다 */
function again(now, k) { if (SILK || now < kAt) return; kAt = now + 700; if (tries2 > 1 || touched === k || tipFor || watching() || R.classList.contains('ux-land')) return; var v = EXPLORATION_GLOBE.v2; if (!v.reframe || v.free() && !R.classList.contains('mv-explore')) return; if (live.some(function (m) { var q = map.proj(m.it.ll); return under_(q) || !m.box && side(q); })) { tries2++; v.reframe(); } }

/* 지명·핀: 지구본이 돌면 매 프레임 움직이므로 매번 읽는다 */
function labels() { var o = [], ov = map.overlay(); if (!ov) return o; for (var e = ov.firstElementChild; e; e = e.nextElementSibling) { if (/^(svg|CANVAS)$/i.test(e.tagName)) continue; var r = rel(e.getBoundingClientRect()); if (!inside(r)) continue; if ((r[2] - r[0]) * (r[3] - r[1]) > A.width * A.height * .3) continue; if (!vis(e, true)) continue; r.pin = /\bgpin\b/.test(e.className); o.push(r); if (r.pin && !SILK) { /* 핀 위에 지도가 직접 그리는 작은 그림(신전·깃발·군대) 자리 */ var u = (A.width > 700 ? 1.2 : 1) * (/mv-prev/.test(e.className) ? .62 : 1), x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2, z = [x - 44 * u, y - 84 * u, x + 44 * u, y + 14 * u]; z.fx = true; o.push(z); } } return o; }
function hit(a, b, m) { return a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m; }
/* 지구본이 도는 방향으로 라벨 칸을 미리 늘려 둔다(0.8초 앞) */
function ahead(obs, v) { if (Math.abs(v[0]) + Math.abs(v[1]) < 6) return obs; var x = clamp(v[0] * .8, -130, 130), y = clamp(v[1] * .8, -130, 130); return obs.map(function (r) { return [r[0] + Math.min(x, 0), r[1] + Math.min(y, 0), r[2] + Math.max(x, 0), r[3] + Math.max(y, 0)]; }); }
function free(a, obs, m) { for (var i = 0; i < obs.length; i++) if (hit(a, obs[i], m)) return false; return true; }
function cross(x0, y0, x1, y1, r, m) { var a = 0, b = 1, d = [[x1 - x0, r[0] - m - x0, r[2] + m - x0], [y1 - y0, r[1] - m - y0, r[3] + m - y0]]; for (var i = 0; i < 2; i++) { var q = d[i]; if (Math.abs(q[0]) < 1e-6) { if (q[1] > 0 || q[2] < 0) return false; } else { var u = q[1] / q[0], v = q[2] / q[0]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) return false; } } return true; }
/* ── 배는 육지 위에 두지 않는다 ── 지도의 육지 자료로 0.25도 간격의 육지표를 한 번 만들고, 배 모형 받침이 놓일 자리를 대조한다 */
var SHIP = /^(caravel|nao-santa-maria|nao-victoria|east-indiaman|u-boat|carrier|quanzhou-ship)$/, LAND = null;
function landMap() {
  if (LAND) return LAND; LAND = { d: null }; try { var P = USN.decode(window.__EP_GEO__.land), c = D.createElement('canvas'), W = 1440, H = 720; c.width = W; c.height = H; var x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff';
    P.forEach(function (rings) { x.beginPath(); rings.forEach(function (q) { for (var i = 0; i < q.length; i += 2) x[i ? 'lineTo' : 'moveTo']((q[i] + 180) * 4, (90 - q[i + 1]) * 4); x.closePath(); }); x.fill('evenodd'); });
    var d = x.getImageData(0, 0, W, H).data; LAND.d = new Uint8Array(W * H); for (var i = 0; i < W * H; i++) LAND.d[i] = d[i * 4 + 3] > 110 ? 1 : 0; } catch (e) {} return LAND;
}
function landAt(lo, la) { var d = landMap().d; if (!d) return false; lo = ((lo + 180) % 360 + 360) % 360; return !!d[clamp(Math.floor((90 - la) * 4), 0, 719) * 1440 + Math.floor(lo * 4) % 1440]; }
/* 해설 창의 빈자리 찾기. at(유적 자리)이 보이면 그 곁, 아니면 가장자리. 점수가 낮을수록 좋다 */
function score(x, y, w, h, x1, at, soft) {
  var c = 0; if (at) { if (at[0] > x - 9 && at[0] < x + w + 9 && at[1] > y - 9 && at[1] < y + h + 9) return 1e9; var dx = Math.max(x - at[0], 0, at[0] - x - w), dy = Math.max(y - at[1], 0, at[1] - y - h); c = Math.abs(Math.hypot(dx, dy) - 20) + (y + h / 2 > at[1] ? 14 : 0); } else c = 60 + Math.min(x, x1 - x) * .55 + y * .28;
  for (var i = 0; i < soft.length; i++) { var s = soft[i]; if (s[0] > x - 46 && s[0] < x + w + 46 && s[1] > y - 26 && s[1] < y + h + 26) c += 45; } return c;
}
function blocked(x, y, at, obs) { for (var i = 0; i < obs.length; i++) { var r = obs[i]; if (r.fx || at[0] > r[0] - 6 && at[0] < r[2] + 6 && at[1] > r[1] - 6 && at[1] < r[3] + 6) continue; if (cross(x, y, at[0], at[1], r, 1)) return true; } return false; }
function place(w, h, obs, at, soft, prev, gap) {
  gap = gap || GAP; var best = null, bc = 1e9, st = gap < GAP ? 5 : A.width > 700 ? 14 : 10, x1 = A.width - GAP - w, y1 = A.height - GAP - h; if (x1 < GAP || y1 < GAP) return null;
  for (var y = GAP; ; y = Math.min(y + st, y1)) { for (var x = GAP; ; x = Math.min(x + st, x1)) {
    var c = score(x, y, w, h, x1, at, soft) + (prev ? Math.hypot(x - prev[0], y - prev[1]) * .12 : 0), b = [x, y, x + w, y + h];
    if (c < bc && free(b, obs, gap)) { if (at && blocked(x + w / 2, y + h / 2, at, obs)) c += 40; if (c < bc) { bc = c; best = b; } }
    if (x >= x1) break; } if (y >= y1) break; }
  if (best) best.cost = bc; return best;
}
/* 제자리: 받침을 앵커에 그대로 세운다. 단추·자막·다른 유적(hard)과 겹치면 옆으로 비키지 않고 작게 세우며, 그래도 안 되면 자리가 빌 때까지 기다린다 */
function behind(m, hard, names, at, moving) {
  if (!at) return null; m.fit(1); /* 카메라가 도는 중에 화면 끝에 걸리면 기다린다 */ if (moving && (at[0] < m.cw / 2 + 4 || at[0] > A.width - m.cw / 2 - 4 || at[1] < m.ch * .84 + 4 || at[1] > A.height - m.ch * .16 - 4)) return null;
  var best = null, bc = 1e9;
  [[1, 0], [.82, 10], [.66, 22], [.52, 34]].forEach(function (q) { m.fit(q[0]); var w = m.cw, h = m.ch, x = at[0] - w / 2, y = at[1] - h * .84, c = q[1]; if (c >= bc || x < 2 || y < 2 || x + w > A.width - 2 || y + h > A.height - 2) return; var b = [x, y, x + w, y + h]; if (!free(b, hard, 2)) return;
    var cov = 0; for (var i = 0; i < names.length; i++) { var n = names[i]; cov += Math.max(0, Math.min(b[2], n[2]) - Math.max(x, n[0])) * Math.max(0, Math.min(b[3], n[3]) - Math.max(y, n[1])); } c += cov / (w * h) * 12; if (c < bc) { bc = c; best = b; best.k = q[0]; } });
  if (best) m.fit(best.k); return best;
}
/* ── 배 ── 항구에서 가장 가까운 앞바다의 한 점(경도·위도)을 앵커로 잡아 거기에 떠 있게 한다.
   선체 반폭이 지금 배율에서 몇 도인지(r) 재어, 그만큼 뭍에서 떨어진 바다를 찾고, 좁은 바다에서는 선체를 이어서 줄인다. 자리는 카메라가 도착할 배율에 맞춰 미리 잡는다. 배율이 크게 달라지면 카메라가 움직이는 동안에만 미끄러져 가고, 지도가 멎으면 배도 멎는다 */
function aim() { try { var g = EXPLORATION_GLOBE.state(); return clamp((g.target.dist - .97) / Math.max(.02, g.view.dist - .97), .15, 6) || 1; } catch (e) { return 1; } }   /* 도착할 배율 / 지금 배율(1도가 몇 배로 작아지는지) */
function seaDeg(ll) { var p = map.proj(ll), q = map.proj([ll[0], ll[1] + .05]), r = map.proj([ll[0] + .05, ll[1]]), c = Math.max(.2, Math.cos(ll[1] * Math.PI / 180)); return Math.max(Math.hypot(q.x - p.x, q.y - p.y), Math.hypot(r.x - p.x, r.y - p.y) / c) / .05; }   /* 위도 1도의 px */
function seaField(ll, r) { var c = Math.max(.2, Math.cos(ll[1] * Math.PI / 180)), e = Math.pow(2, Math.ceil(Math.log(Math.max(r, .05) * 3) / Math.LN2)); return window.USAN_SEA && USAN_SEA.field([[ll[0] - e / c, Math.max(-84, ll[1] - e)], [ll[0] + e / c, Math.min(84, ll[1] + e)]]); }
function moor(m, dt, moving, now) {
  var ll = m.it.ll, px = seaDeg(ll), half = m.cw * .46, r = half / px, g = aim(), rt = r * g, far = A.width > 700 ? 84 : 78, n, F, p, q = map.proj(ll); if (!q.f) return null;
  if (!m.sea || moving && Math.abs(Math.log(rt / m.sea.r)) > .22 && now > (m.seaAt || 0)) { m.seaAt = now + 250; var best = null;
    [1.04, .86, .72, .6, .5].some(function (k) { var R0 = rt * k; F = seaField(ll, R0); if (!F) return false; p = F.to(ll[0], ll[1], R0); var z = map.proj(p), d = F.d(p[0], p[1]); if (!z.f || d <= 0) return false; var o = { ll: p, r: rt, d: d }; if (Math.hypot(z.x - q.x, z.y - q.y) <= far * Math.min(1, g)) { best = o; return true; } return false; });
    if (best) { m.seaTo = best; if (!m.sea) { m.sea = { ll: best.ll.slice(), r: rt }; GS.drop(m.it.m); } m.sea.r = rt; } else if (!m.sea) return null; }
  if (!moving) m.seaTo = { ll: m.sea.ll.slice() };
  /* 새 자리로는 화면에서 초당 240px 이하로 미끄러진다. 지나는 곳도 바다여야 하므로 뭍에 닿으면 그 앞에 멈춘다 */
  var to = m.seaTo.ll, dx = to[0] - m.sea.ll[0], dy = to[1] - m.sea.ll[1], c = Math.max(.2, Math.cos(ll[1] * Math.PI / 180)), L = Math.hypot(dx * c, dy) * px; if (L > .05) { var v = Math.min(L * (1 - Math.exp(-dt / .25)), 240 * dt) / L, nx = [m.sea.ll[0] + dx * v, m.sea.ll[1] + dy * v]; if (!landAt(nx[0], nx[1])) m.sea.ll = nx; else m.seaTo = { ll: m.sea.ll, r: m.sea.r, d: m.seaTo.d }; } else m.sea.ll = to.slice();
  F = seaField(m.sea.ll, Math.max(r, .3)); var dd = F ? F.d(m.sea.ll[0], m.sea.ll[1]) : 0, z = clamp(dd / r * .96, .3, 1); m.tight = dd / r;
  m.z = GS.get(m.it.m, z, 1.2, dt, m.p < .02, 3.3); var at = map.proj(m.sea.ll); return at.f ? [at.x, at.y] : null;
}

/* ── 파일 내려받기 ── */
var need = null, GL = null, items = null, L = null;
function js(u) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(u)); }; D.head.appendChild(s); }); }
function assets() { return need || (need = Promise.resolve(window.USANNOTE_LANDMARKS && USANNOTE_LANDMARKS.Kit ? 0 : js(new URL('../fx-modules/landmarks-3d.js?v=1.1.0', BASE).href)).then(function () { return js(BASE + 'monuments-models.js?v=' + V); }).then(function () { return js(BASE + 'monuments-gl.js?v=' + V); }).then(function () { L = USANNOTE_LANDMARKS; GL = USANNOTE_MONUMENT_GL.create(); if (!GL) dead = true; }).catch(function (e) { need = null; if (++tries > 2) dead = true; throw e; })); }
var dead = false, tries = 0, live = [], cur = null, tip = null, tipFor = null, tipT = 0, last = 0, drawn = 0, hold = null, cam = null, vel = [0, 0], still = 0, cap = null;
function low() { var q = ''; try { q = EXPLORATION_GLOBE.v2.quality(); } catch (e) {} return q === 'eco' || (window.USHELL && USHELL.eco) || (navigator.connection && navigator.connection.saveData) || Math.min(innerWidth, innerHeight) < 600 ? 1 : 0; }
function when(it) { return it.d ? it.d[li()] : L.formatYear(it.y, ['ko', 'en', 'ja', 'zh-tw', 'zh-cn'][li()], !!it.c); }

/* ── 유적 하나 ── */
var UA = null, LA = null, GS = null;   /* 공용 엔진(USAN_ANCHOR): 이름표 자리와 이어지는 값 */
function Mon(it) {
  var b = D.createElement('button'), c = D.createElement('canvas'), n = D.createElement('b'), y = D.createElement('i'), l = D.createElement('div'), d = D.createElement('div'), me = this; b.type = 'button'; b.className = 'mon'; b.dataset.mon = it.m; l.className = 'mon-lead'; d.className = 'mon-dot'; var u = D.createElement('div'); u.className = 'mon-u'; u.dataset.mon = it.m; under.append(u); b.append(c, n, y); layer.append(l, d, b);
  this.ub = u; this.bk = false; this.it = it; this.ship = SHIP.test(it.m); this.el = b; this.cv = c; this.cx = c.getContext('2d'); this.nm = n; this.yr = y; this.ld = l; this.dt = d; this.p = 0; this.box = null; this.back = 0; this.kk = 1; this.chk = 0; this.yaw = -.55; this.spin = 0; this.key = ''; this.words(); this.fit(1);
  b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); toggle(me); }); ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
}
Mon.prototype.words = function () { var i = li(); this.nm.textContent = this.it.n[i]; this.yr.textContent = when(this.it); this.el.setAttribute('aria-label', this.it.n[i] + ', ' + when(this.it) + '. ' + UI.more[i]); this.tw = 0; };
Mon.prototype.fit = function (k) { var lod = this.lod = low(), z = GL.size(this.it.m, lod), S = clamp(Math.min(A.width * .15, A.height * .14), 44, 84) * k, u = S / 1.18, w = Math.round(z.w * u), h = Math.round(z.h * u), dpr = Math.min(devicePixelRatio || 1, window.USHELL && USHELL.eco ? 1 : 1.5); this.k = k; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; if (this.cv.width !== Math.round(w * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.key = ''; } if (!this.tw) this.tw = Math.ceil(Math.max(wide(this.nm), wide(this.yr))) + 2; this.w = Math.max(w, this.tw); this.h = h + 31; this.cw = w; this.ch = h; if (!this.bk) { this.el.style.width = this.w + 'px'; this.el.style.height = this.h + 'px'; } };
function wide(e) { var r = D.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }
Mon.prototype.show = function (on) { if (this.seen === on) return; this.seen = on; this.el.classList.toggle('cut', !on); this.el.classList.toggle('on', on); this.ub.classList.toggle('cut', !on); this.ub.classList.toggle('on', on && this.bk); this.el.tabIndex = on ? 0 : -1; if (!on) { this.ld.classList.remove('on'); this.dt.classList.remove('on'); } };
/* 그림은 지명 아래 층에 두고, 이름표는 빈자리가 있을 때만 위층에 남긴다 */
Mon.prototype.mode = function (bk) { if (this.bk === bk) return; this.bk = bk; this.el.classList.toggle('back', bk); if (bk) this.ub.append(this.cv); else { this.el.prepend(this.cv); this.el.classList.remove('nolab'); this.el.style.width = this.w + 'px'; this.el.style.height = this.h + 'px'; } this.lb = null; };
Mon.prototype.put = function () { var b = this.box; (this.bk ? this.ub : this.el).style.transform = UA.css(b[0], b[1]) + (this.z && this.z !== 1 ? ' scale(' + this.z.toFixed(4) + ')' : ''); };
/* 이름표: 모형이 선 자리(at)에서 잰 아래 · 위 · 오른쪽 · 왼쪽. 모형은 그대로 두고 글자만 비킨다 */
Mon.prototype.label = function (obs, at, ll) { var b = this.box, w = this.tw, x = b[0] - at[0], y = b[1] - at[1], bw = b[2] - b[0], bh = b[3] - b[1], c = x + bw / 2;
  var q = LA.put(this.it.m, { x: at[0], y: at[1] }, w, 30, [[c, y + bh + 11, 0, 1], [c, y - 15, 0, 1], [x + bw + 2, y + bh / 2, 1], [x - 2, y + bh / 2, -1]], function (r, p) { return r.x - p < 2 || r.y - p < 2 || r.x + r.w + p > A.width - 2 || r.y + r.h + p > A.height - 2 || !free([r.x, r.y, r.x + r.w, r.y + r.h], obs, 1 + p); }), L = q && [q.tx, q.ty, q.tx + w, q.ty + 30];
  this.lb = L; this.el.classList.toggle('nolab', !L); var e = q ? [q.x, q.y, q.x + w, q.y + 30] : b; this.el.style.width = (e[2] - e[0]).toFixed(2) + 'px'; this.el.style.height = (e[3] - e[1]).toFixed(2) + 'px'; this.el.style.transform = UA.css(e[0], e[1]);
  if (q && window.__ANCHORLOG) UA.note('label', this.it.m, { ll: ll, ax: at[0], ay: at[1], x: q.x, y: q.y, w: w, h: 30, side: q.side }); };
Mon.prototype.gone = function () { this.ub.remove(); this.el.remove(); this.ld.remove(); this.dt.remove(); if (tipFor === this) shut(); };
Mon.prototype.line = function (at, obs) {
  var on = false, b = this.box; if (at && b && this.seen) { var x = (b[0] + b[2]) / 2, y = b[1] + this.h - 31 - 6, tx = at[0], ty = at[1]; if (ty < b[1]) y = b[1] + 4; else if (ty > b[3]) y = b[3] + 1; else x = tx < x ? b[0] - 1 : b[2] + 1; var d = Math.hypot(tx - x, ty - y), k = d > 0 ? Math.max(0, (d - 5) / d) : 0, ex = x + (tx - x) * k, ey = y + (ty - y) * k; on = d > 12 && d < Math.max(A.width * .75, 260);
    for (var i = 0; on && i < obs.length; i++) { var r = obs[i]; if (r.fx || r.pin && at[0] > r[0] - 6 && at[0] < r[2] + 6 && at[1] > r[1] - 6 && at[1] < r[3] + 6) continue; if (cross(x, y, ex, ey, r, 1)) on = false; }
    if (on) { this.ld.style.width = Math.hypot(ex - x, ey - y) + 'px'; this.ld.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + Math.atan2(ey - y, ex - x) + 'rad)'; this.dt.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)'; } }
  var dot = [at ? at[0] - 4 : 0, at ? at[1] - 4 : 0, at ? at[0] + 4 : 0, at ? at[1] + 4 : 0]; this.ld.classList.toggle('on', on); this.dt.classList.toggle('on', on && free(dot, obs, 0));
};

/* ── 한 줄 해설 ── */
function toggle(m) { if (tipFor === m) return shut(); mini = full = false; if (!tip) { tip = D.createElement('div'); tip.className = 'mon-tip'; tip.setAttribute('role', 'button') /* 지도의 빈 곳 누르기 막이(map-tap-guard)가 단추로 알아보고 통과시킨다 */; tip.setAttribute('aria-live', 'polite'); tip.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tip.click(); } }); tip.addEventListener('click', function (e) { e.stopPropagation(); if (!mini) return shut(); mini = false; full = true; tipT = performance.now() + 15000; tip.classList.remove('on'); words(); tip.box = null; }); ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick'].forEach(function (k) { tip.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); }); layer.appendChild(tip); } tipFor = m; tipT = performance.now() + 9000; m.spin = reduce ? 0 : 1; m.hi = 1; words(); tip.box = null; }
var mini = false, full = false;
/* 이름 칩: 이름 · 연도 [자세히]. 칩 어디를 눌러도 전체 해설이 열린다 */
function chip(slim) { var i = li(), n = D.createElement('strong'), y = D.createElement('em'), s = D.createElement('span'), b = D.createElement('u'); tip.textContent = ''; tip.removeAttribute('style'); tip.classList.add('mini'); tip.lang = LANGS[i]; n.textContent = tipFor.it.n[i]; y.textContent = when(tipFor.it); b.textContent = UI.full[i]; s.append(n); if (!slim) s.append(y); tip.append(s, b); tip.style.width = 'max-content'; if (slim) tip.style.fontSize = '12px'; }
function words() { if (!tip || !tipFor) return; if (mini) return chip(); tip.classList.remove('mini'); tip.textContent = ''; if (tipFor.bk && !tipFor.lb) { var nb = D.createElement('strong'); nb.textContent = tipFor.it.n[li()] + ' · '; nb.style.color = '#f0d48f'; tip.append(nb); } tip.append(tipFor.it.t[li()]); tip.lang = LANGS[li()]; tip.style.whiteSpace = 'nowrap'; tip.style.fontSize = ''; tip.style.lineHeight = ''; tip.style.width = 'max-content'; if (tip.scrollWidth > tip.clientWidth + 1) tip.style.fontSize = '12px'; if (tip.scrollWidth > tip.clientWidth + 1) tip.style.fontSize = '11px'; if (tip.scrollWidth > tip.clientWidth + 1) { tip.style.fontSize = '12px'; tip.style.whiteSpace = 'normal'; } }
function shut() { tipFor = null; mini = full = false; if (tip) { tip.classList.remove('on'); tip.box = null; tip.tabIndex = -1; } }

/* 지명이 바뀐 바로 그 순간, 화면에 그려지기 전에 한 번 더 확인한다 */
function guard() { if (!live.length) return; var ow = own(), o = labels().filter(function (r) { return !r.fx; }).concat(ow), now = performance.now(); live.forEach(function (m) { if (!m.box || !m.seen) return; if (m.bk) { if (!m.ship && ow.length && !free(m.box, ow, 0)) { m.box = null; m.show(false); m.back = now + 90; return; } if (m.lb && !free(m.lb, o, 0)) { m.lb = null; m.el.classList.add('nolab'); LA.drop(m.it.m); } return; } if (!free(m.box, o, 0)) { m.prev = m.box; m.box = null; m.show(false); m.back = now + 90; } }); if (tipFor && tip.box && !tip.cover && !free(tip.box, o, 0)) { tip.box = null; tip.classList.remove('on'); } }

/* 자막이 한 줄에서 두 줄로 늘거나 비었다가 돌아온 그 순간에도 겹친 채로 그려지지 않게, 화면에 나가기 전에 비켜 준다 */
function capGuard() { if (!live.length) return; var e = D.getElementById('gvCapMain'); if (!e || !vis(e)) return; var r = rel(e.getBoundingClientRect()); if (!inside(r) || big(r)) return; var now = performance.now(); live.forEach(function (m) { if (m.ship) { if (m.lb && hit(m.lb, r, 0)) { m.lb = null; m.el.classList.add('nolab'); LA.drop(m.it.m); } return; } if (m.box && m.seen && (hit(m.box, r, 0) || m.bk && m.lb && hit(m.lb, r, 0))) { m.prev = m.bk ? null : m.box; m.box = null; m.show(false); m.back = now + 60; } }); if (tipFor && tip.box && hit(tip.box, r, 0)) { tip.box = null; tip.classList.remove('on'); } }

/* ── 매 프레임 ── */
function grow(m, dr, dt) { if (hold != null) m.p = hold; else m.p = reduce ? m.to : m.to > m.p ? Math.min(m.to, m.p + dr / BUILD) : Math.max(m.to, m.p - dr / BUILD); if (m.spin > 0) m.spin = Math.max(0, m.spin - dt / 1.5); if (m.hi && tipFor !== m) m.hi = 0; }
/* 떠 있는 배의 한 프레임. 화면 밖으로 나가거나 단추에 0.25초 넘게 걸릴 때만 물러나고, 한 번 물러나면 2초 동안은 돌아오지 않아 깜빡이지 않는다 */
function afloat(m, now, dt, dr, moving, hard, obs, used) {
  if (!m.fitted || m.fitted !== A.width + 'x' + A.height) { m.fitted = A.width + 'x' + A.height; m.fit(1); m.sea = null; m.mode(true); }
  var at = now > still ? moor(m, dt, moving, now) : null, z = m.z || 1, w = m.cw * z, h = m.ch * z, b = at && [at[0] - w / 2, at[1] - h * .84, at[0] + w / 2, at[1] + h * .16], out = !b || b[2] < 0 || b[3] < 0 || b[0] > A.width || b[1] > A.height, hitUi = !out && !free(b, hard, 0);
  m.jam = hitUi ? (m.jam || 0) + dt : 0;
  if (m.box && (out || m.jam > .25)) { m.box = null; m.show(false); m.back = now + (out ? 300 : 2100); LA.drop(m.it.m); }
  else if (!out && (m.box || !hitUi && now > m.back)) { m.box = b; m.at = true; m.off = [b[0] - at[0], b[1] - at[1]]; var p = map.proj(m.it.ll); m.far = Math.round(Math.hypot(p.x - at[0], p.y - at[1])); m.put(); m.label(obs.filter(function (o) { return !o.fx; }).concat(used, [b]), at, m.sea.ll); if (window.__ANCHORLOG) UA.note('model', m.it.m, { ll: m.sea.ll, ax: at[0], ay: at[1], x: b[0] + w / 2, y: b[1] + h * .84 }); }
  m.show(!!m.box && m.p > .004); if (m.box) { used.push(m.box); if (m.lb) used.push(m.lb); } m.ub.classList.toggle('hi', tipFor === m); m.ld.classList.remove('on'); m.dt.classList.remove('on'); grow(m, dr, dt); if (hold == null && m.st != null && m.p < 1) m.p = Math.min(1, Math.max(m.p, (m.sec || 0) / BUILD));
}
/* 지구본이 새로 그린 프레임에서만 움직인다. 지구본이 쉬는 장(30fps)에 먼저 움직이면 손으로 끌 때 모형이 지도보다 한 걸음 앞서 떤다 */
var fid = -1, alive = false, turning = false;
function step(now) {
  if (SILK) UA.frame(); else if (UA.id === fid && now - last < 240) return alive; fid = UA.id;
  var dt = Math.min(.1, (now - last) / 1000), dr = Math.min(.6, (now - last) / 1000); last = now; /* dr: 느린 기기에서도 짓는 시간이 늘어나지 않게 실제 흐른 시간 */ var a = map.area(); if (Math.abs(a.width - A.width) > .5 || Math.abs(a.height - A.height) > .5) { A = { left: a.left, top: a.top, width: a.width, height: a.height }; live.forEach(function (m) { m.box = null; m.show(false); m.fit(1); }); hudAt = 0; } else { A.left = a.left; A.top = a.top; }
  var k = map.key(); if (k !== cur) { cur = k; live.forEach(function (m) { m.gone(); }); live = []; hudAt = 0; still = now + 260; cam = null; vel = [0, 0]; tries2 = 0; kAt = now + 1300; if (touched !== k) touched = null; }
  items.forEach(function (it) { var p = map.here(it, k) ? map.prog(it) : -1, m = null; live.forEach(function (q) { if (q.it === it) m = q; }); if (p > .004 && !m) { m = new Mon(it); live.push(m); } if (m) { if (p <= .004) m.st = null; else if (m.st != null && p < m.st - .004) m.st = null; else if (m.st == null && m.box && opened(m, k)) { m.st = p; m.t0 = now; m.sec = 0; } if (m.st != null && m.p < 1) m.sec = (now - m.t0) / 1000; m.on_ = p > .004; m.to = m.st == null ? 0 : 1; } });
  live = live.filter(function (m) { if (!m.on_ && m.p <= .006) { m.gone(); return false; } return true; }); if (!live.length) return false;
  var cp = D.querySelector('.usn-cap'); if (cp !== cap) { cap = cp; hudAt = 0; } if (now - hudAt > 700) scanHud(); readHud();
  var ov = labels(), obs = hud.concat(ov), soft = map.pins(k).map(map.proj).filter(function (q) { return q.f; }).map(function (q) { return [q.x, q.y]; }), at0 = live[0] && map.proj(live[0].it.ll), moving = false; if (at0 && cam && dt > 0) { var vx = clamp((at0.x - cam[0]) / dt, -900, 900), vy = clamp((at0.y - cam[1]) / dt, -900, 900), g = 1 - Math.exp(-dt * 9); vel[0] += (vx - vel[0]) * g; vel[1] += (vy - vel[1]) * g; moving = Math.abs(vel[0]) + Math.abs(vel[1]) > 5; } cam = at0 ? [at0.x, at0.y] : null; if (!moving) again(now, k); var fut = hud.concat(ahead(ov, vel));
  var used = []; if (tipFor && tip.box && !tip.cover) used.push(tip.box);
  LA.begin(k + '|' + li() + '|' + Math.round(A.width) + 'x' + Math.round(A.height), A.width, A.height, moving);
  live.forEach(function (m) {
    var q = map.proj(m.it.ll), at = q.f && q.x > 6 && q.y > 6 && q.x < A.width - 6 && q.y < A.height - 6 ? [q.x, q.y] : null, all = obs.concat(used), plan = fut.concat(used);
    if (m.ship && !SILK) { afloat(m, now, dt, dr, moving, hud.concat(used), obs, used); return; }
    var hard = hud.concat(used), drop = function (t) { m.prev = m.bk ? null : m.box; m.box = null; m.show(false); m.back = now + t; };
    if (m.box && m.bk) { /* 지도에 붙어 함께 움직인다 */
      if (!at) drop(60); else { { var w = m.cw, h = m.ch, x = at[0] + m.off[0], y = at[1] + m.off[1]; m.box = [x, y, x + w, y + h]; } if (m.box[0] < 0 || m.box[1] < 0 || m.box[2] > A.width || m.box[3] > A.height || !free(m.box, hard, 0)) drop(60); } }
    else if (m.box && !free(m.box, all, 1)) { m.fb = now + 4000; drop(90); }
    if (m.box && !m.bk && at && at[0] > m.box[0] - 2 && at[0] < m.box[2] + 2 && at[1] > m.box[1] - 2 && at[1] < m.box[3] + 2) drop(90);
    if (!m.box && now > m.back && now > still) {
      var nb = null, bb = behind(m, hard, ov.filter(function (o) { return !o.fx && !o.pin; }), at, moving);
      if (nb || bb) { m.mode(!nb); m.box = nb || bb; m.kk = nb ? nb.k : m.k; m.chk = now + 1600; m.at = !!at; if (bb && at) m.off = [bb[0] - at[0], bb[1] - at[1]]; m.put(); if (window.HIST_BOX) m.tell = now + 60; } else m.back = now + 240; }
    if (m.tell && now > m.tell) { m.tell = 0; try { EXPLORATION_GLOBE.sg.dirty(); } catch (e) {} }
    if (m.box && m.bk) { m.put(); m.label(obs.filter(function (o) { return !o.fx; }).concat(used), at, m.it.ll); if (window.__ANCHORLOG) UA.note('model', m.it.m, { ll: m.it.ll, ax: at[0], ay: at[1], x: m.box[0] + m.cw / 2, y: m.box[1] + m.ch * .84 }); } else LA.drop(m.it.m);
    m.show(!!m.box && m.p > .004); if (m.box) { used.push(m.box); if (m.bk && m.lb) used.push(m.lb); } if (m.bk) { m.ub.classList.toggle('hi', tipFor === m); m.ld.classList.remove('on'); m.dt.classList.remove('on'); } else m.line(at, obs.concat(used.filter(function (u) { return u !== m.box; })));
    grow(m, dr, dt);
  });
  if (tipFor) { if (now > tipT) shut(); else { var bx = []; live.forEach(function (m) { if (m.box) { bx.push(m.box); if (m.bk && m.lb) bx.push(m.lb); } }); var o2 = obs.concat(bx); if (tip.box && !free(tip.box, tip.cover ? hud : o2.filter(function (o) { return !o.fx; }), 1)) { tip.box = null; tip.classList.remove('on'); }
    if (!tip.box && tipFor.box && now > still) { var b = tipFor.box, c = [(b[0] + b[2]) / 2, b[3] - 8], txt = obs.filter(function (o) { return !o.fx; }), f = ['', '12px', '11px']; for (var i = 0; i < 6 && !tip.box && !mini; i++) { if (f[i % 3]) tip.style.fontSize = f[i % 3]; var w = Math.ceil(tip.offsetWidth), h = tip.offsetHeight, g = i < 3 ? GAP : 3; tip.box = place(w, h, o2, c, soft, null, g); } tip.cover = false;
      if (!tip.box && !full) { /* 빽빽한 화면: 이름 칩만. 빈자리 → 연도를 뺀 짧은 칩 → 단추만 피한 자리 */ mini = true; var ct = o2.filter(function (o) { return !o.fx; }); for (var j = 0; j < 2 && !tip.box; j++) { chip(j); var cw = Math.ceil(tip.offsetWidth); tip.box = place(cw, 32, ct, c, soft, null, 6) || place(cw, 32, ct, c, soft, null, 2); } if (!tip.box) { tip.box = place(cw, 32, hud.concat(bx), c, [], null, 3) || place(cw, 32, hud, c, [], null, 3); tip.cover = !!tip.box; } }
      if (!tip.box && full) tip.box = narrow(txt.concat(bx), b, soft); if (!tip.box && full) { /* 지명이 꽉 찬 화면: 누른 사람에게만 잠깐, 불투명한 창으로 단추를 피해 띄운다 */ words(); var tb = hud.concat(bx); var one = tip.scrollWidth; var noOwn = hud.filter(function (r) { return !r.own; }); [[1, tb], [1, hud], [.6, hud], [.42, hud], [1, noOwn], [.6, noOwn]].forEach(function (q) { if (tip.box) return; words(); if (q[0] < 1) { tip.style.fontSize = '12px'; tip.style.whiteSpace = 'normal'; tip.style.width = Math.max(170, Math.round(one * q[0])) + 'px'; } tip.box = place(Math.ceil(tip.offsetWidth), tip.offsetHeight, q[1], c, [], null, 3); }); tip.cover = !!tip.box; if (!tip.box) tip.box = narrow(txt, b, soft, true); } if (!tip.box) { /* 자리가 전혀 없으면 다른 유적을 잠시 비킨다 */ live.forEach(function (m) { if (m !== tipFor && m.box) { m.box = null; m.show(false); m.back = tipT; } }); } if (tip.box) { tip.style.transform = 'translate(' + tip.box[0].toFixed(1) + 'px,' + tip.box[1].toFixed(1) + 'px)'; tip.classList.add('on'); tip.classList.toggle('cover', tip.cover); tip.tabIndex = 0; live.forEach(function (m) { if (m.box && !m.bk && hit(m.box, tip.box, 1)) { m.prev = m.box; m.box = null; m.show(false); m.back = now + 40; } }); } } } }
  if (now - drawn > 31) { drawn = now; live.forEach(function (m) { if (!m.seen) return; var t = reduce ? 1.2 : now / 1000, e = m.spin * m.spin * (3 - 2 * m.spin), yaw = m.yaw + (reduce ? 0 : Math.sin(now / 2600 + m.it.y) * .16) + (1 - e) * 0 + (m.spin > 0 ? (1 - e) * Math.PI * 2 : 0), key = reduce ? m.p.toFixed(4) + m.hi : ''; if (key && key === m.key) return; m.key = key; try { GL.draw(m.it.m, m.lod, m.p, yaw, t % 1000, m.hi || 0, m.cx); } catch (x) { dead = true; } }); }
  return true;
}
/* 한 줄이 들어갈 폭이 없을 때만 폭을 줄여 여러 줄로. 마지막에는 모형이 비켜 준 그 자리를 쓴다 */
function narrow(o, b, soft, last) { words(); tip.style.fontSize = '12px'; var one = tip.scrollWidth, ws = [one * .66, one * .57, Math.max(170, one * .42), b[2] - b[0]], r = null; for (var i = last ? 2 : 0; i < (last ? 4 : 2) && !r; i++) { tip.style.whiteSpace = 'normal'; tip.style.fontSize = i < 3 ? '12px' : '11px'; tip.style.lineHeight = i < 3 ? '' : '15px'; tip.style.width = Math.round(ws[i]) + 'px'; r = place(Math.ceil(tip.offsetWidth), tip.offsetHeight, o, [(b[0] + b[2]) / 2, b[3] - 8], soft, null, i < 3 ? 4 : 1); if (!r && i === 3) { var q = [b[0], b[1], b[0] + tip.offsetWidth, b[1] + tip.offsetHeight]; if (free(q, o, 0)) r = q; } } if (!r) words(); return r; }

/* 뒷자리 유적 누르기: 끌기는 지도에 그대로 넘기고, 8px 안쪽의 짧은 탭만 받는다. 지명과 핀이 먼저다 */
function taps(box) {
  var d = null, eat = 0; box.addEventListener('pointerdown', function (e) { d = e.isPrimary && !(e.button > 0) ? [e.clientX, e.clientY, performance.now()] : null; }, true);
  box.addEventListener('pointerup', function (e) { if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 8 || performance.now() - d[2] > 600) return; d = null; /* 휴대폰은 손가락 둘레의 단추로 터치를 돌린다. 실제로 누른 점에 무엇이 있는지로 정한다 */ var hitEl = D.elementFromPoint(e.clientX, e.clientY) || e.target; if (hitEl.closest && hitEl.closest('button,a,input,[role=button],.mon-tip')) return; var x = e.clientX - A.left, y = e.clientY - A.top; for (var i = live.length; i--;) { var m = live[i], b = m.box; if (b && m.bk && m.seen && x > b[0] + 6 && x < b[2] - 6 && y > b[1] + 4 && y < b[3] - 2 || m.bk && m.lb && m.seen && x > m.lb[0] && x < m.lb[2] && y > m.lb[1] && y < m.lb[3]) { eat = performance.now() + 450; toggle(m); return; } } }, true);
  box.addEventListener('click', function (e) { if (performance.now() < eat && e.isTrusted) { eat = 0; e.stopPropagation(); e.preventDefault(); } }, true);
}

/* 같은 곳(1도 안)의 핀이 이 장면에 있으면 그 핀이 공개되었는지 본다. 아직이면 짓지 않는다 */
function opened(m, k) {
  if (SILK) return true; if (!m.pn || m.pk !== k) { var S = ROME.SCENES[k], c = Math.max(.2, Math.cos(m.it.ll[1] * Math.PI / 180)); m.pk = k; m.pn = ((S && S.pins) || []).filter(function (p) { return p.ll && Math.hypot((p.ll[0] - m.it.ll[0]) * c, p.ll[1] - m.it.ll[1]) < 1; }).map(function (p) { return p.id; }); }
  if (!m.pn.length) return true; var ov = map.overlay(); return m.pn.some(function (id) { var e = ov.querySelector('.gpin[data-id="' + id + '"]'); return !!e && vis(e, true); });
}

function boot() {
  var h = map.host(); if (!h) return setTimeout(boot, 500); layer = D.createElement('div'); layer.className = 'mon-l' + (SILK ? ' mon-fix' : ''); var s = D.createElement('style'); s.textContent = CSS; D.head.appendChild(s); h.appendChild(layer); under = D.createElement('div'); under.className = 'mon-ul' + (SILK ? ' mon-fix' : ''); under.setAttribute('aria-hidden', 'true'); var ov0 = map.overlay(); ov0.parentNode.insertBefore(under, ov0); taps(SILK ? D.body : D.getElementById('mapbox'));
  if (!SILK) { var mb = D.getElementById('mapbox'); ['pointerdown', 'wheel'].forEach(function (e) { mb.addEventListener(e, function (v) { if (!(v.target.closest && v.target.closest('button,a,input,.mon-tip'))) touched = cur; }, { capture: true, passive: true }); }); if (EXPLORATION_GLOBE.v2.keep) EXPLORATION_GLOBE.v2.keep(keep); }
  fetch(BASE + 'data/' + page + '.json?v=' + V).then(function (r) { if (!r.ok) throw new Error('monuments: HTTP ' + r.status); return r.json(); }).then(function (d) { items = d.items; turns(); first(); idle(); }).catch(function (e) { console.warn(e.message); });
  new MutationObserver(function () { live.forEach(function (m) { m.words(); m.fit(m.k); m.box = null; m.show(false); }); words(); if (tip) { tip.box = null; tip.classList.remove('on'); } hudAt = 0; }).observe(R, { attributes: true, attributeFilter: ['lang', 'data-lang'] });
  var ov = map.overlay(); if (ov) new MutationObserver(guard).observe(ov, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'], characterData: true });
  var cg = D.getElementById('gvCap'); if (cg) new MutationObserver(capGuard).observe(cg, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'], characterData: true });
  var K = window.HIST_CINE, kt = K && K.tick; if (kt) K.tick = function () { var r = kt.apply(this, arguments); guard(); return r; };
  ['click', 'keyup'].forEach(function (k) { addEventListener(k, function () { hudAt = 0; setTimeout(function () { hudAt = 0; }, 160); }, true); });
}
/* 첫 장면은 이 파일보다 먼저 구도가 잡힌다. 걸리는 유적이 있을 때만 다시 맞춘다 */
function first() { if (SILK || !EXPLORATION_GLOBE.v2.reframe || watching() || touched != null) return; var k = map.key(); if (!items.some(function (it) { return map.here(it, k); })) return; A = (function (a) { return { left: a.left, top: a.top, width: a.width, height: a.height }; })(map.area()); scanHud(); readHud(); if (items.some(function (it) { return map.here(it, k) && (under_(map.proj(it.ll)) || side(map.proj(it.ll))); }) && !(EXPLORATION_GLOBE.v2.free() && !R.classList.contains('mv-explore'))) EXPLORATION_GLOBE.v2.reframe(); }
/* 한 도시의 유적 여럿은 옆으로 밀지 않고 세운 해 순서로 번갈아 같은 자리에 선다. 되감으면 거꾸로 돌아간다.
   한국사 지도의 유적(korea-places.js)이 먼저 서는 곳은 그 유적이 물러나는 %(at 의 두 번째 값) 다음부터다 */
function turns() {
  if (SILK) return; var near = function (a, b) { return Math.hypot((a[0] - b[0]) * Math.cos(a[1] * Math.PI / 180), a[1] - b[1]) < .5; }, K = window.HIST_PLACES;
  items.forEach(function (it) { if (SHIP.test(it.m)) return; var g = items.filter(function (o) { return o.s === it.s && !SHIP.test(o.m) && near(o.ll, it.ll); }).sort(function (a, b) { return a.y - b.y; }), t0 = 0; if (K && !reduce) K.mons(it.s).forEach(function (m) { var a = m.at[it.s]; if (a[4] && near(m.ll, it.ll)) t0 = Math.max(t0, a[1] / 100); }); if (g.length < 2 && !t0) return; var n = g.length, i = g.indexOf(it), w = (1 - t0) / n; it.turn = [t0 + w * i, i === n - 1 ? 1 : t0 + w * (i + 1)]; });
}
/* 세울 것이 있을 때만 돈다. 없으면 0.3초에 한 번 들여다보기만 한다 */
function idle() { if (dead) return; var go = false; try { if (!D.hidden && map.on() && !(GL && GL.lost)) { var k = map.key(); go = live.length || items.some(function (it) { return map.here(it, k) && map.prog(it) > (GL ? .004 : 0); }); if (!go && !GL && !need && !SILK && items.some(function (it) { return map.here(it, k); })) assets().catch(function () {}); } } catch (e) {} if (!go) return setTimeout(idle, 300); if (!GL) return assets().then(idle, function () { setTimeout(idle, 3000); }); requestAnimationFrame(loop); }
function loop(now) { if (dead || D.hidden || !map.on() || GL.lost) { live.forEach(function (m) { m.gone(); }); live = []; cur = null; return setTimeout(idle, 300); } var go = false; turning = true; try { go = alive = step(now); } catch (e) { console.warn('monuments', e); dead = true; layer.remove(); under.remove(); return; } if (go) after(); else { turning = false; idle(); } }
/* 지구본이 핀과 이름표를 다 놓은 바로 뒤, 같은 프레임 안에서 모형과 이름표를 옮긴다(USAN_ANCHOR.after). 위의 loop 는 지구본이 쉬는 동안만 움직임을 잇는다 */
function inFrame() { if (!turning || dead || D.hidden || !map.on() || !GL || GL.lost) return; try { alive = step(performance.now()); } catch (e) { console.warn('monuments', e); dead = true; layer.remove(); under.remove(); } }
/* 다음 프레임의 맨 끝 차례를 잡는다: 지구본이 지명을 옮긴 다음에 재야 한 프레임도 겹치지 않는다 */
var ch = window.MessageChannel ? new MessageChannel() : null; if (ch) ch.port1.onmessage = function () { requestAnimationFrame(loop); };
function after() { if (ch) ch.port2.postMessage(0); else setTimeout(function () { requestAnimationFrame(loop); }, 0); }

window.USAN_MON = { version: V, build: BUILD, get items() { return items; },
  /* 지도가 원래 그리던 건물과 같은 자리에 유적이 서 있으면 true. 지도는 자기 건물을 쉬게 해 두 채가 포개지지 않는다 */
  covers: function (ll) { return live.some(function (m) { return m.box && m.seen && m.to > 0 && Math.abs(m.it.ll[0] - ll[0]) + Math.abs(m.it.ll[1] - ll[1]) < .8; }); },
  /* 점검용: 지금 놓인 칸·진행률·겹친 픽셀 */
  state: function () { var obs = hud.concat(labels()).filter(function (o) { return !o.fx; }), px = 0; function ar(a, b) { return Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); } live.forEach(function (m) { if (m.box && m.seen && m.bk) hud.forEach(function (o) { px += ar(m.box, o); }); }); var bx = []; live.forEach(function (m) { if (m.box && m.seen) { if (!m.bk) bx.push(m.box); else if (m.lb) bx.push(m.lb); } }); if (tipFor && tip.box && !tip.cover) bx.push(tip.box); bx.forEach(function (b, i) { obs.forEach(function (o) { px += ar(b, o); }); bx.forEach(function (c, j) { if (j > i) px += ar(b, c); }); }); return { scene: cur, overlap: px, tip: tipFor && tip.box ? { box: tip.box, mini: mini, cover: !!tip.cover, lines: Math.round((tip.offsetHeight - 16) / 19), text: tip.textContent } : null, list: live.map(function (m) { return { id: m.it.m, p: +m.p.toFixed(3), sec: +(m.sec || 0).toFixed(2), /* 짓기 시작한 뒤 흐른 시간. 다 지으면 멈춘다 */ to: +m.to.toFixed(3), on: !!(m.box && m.seen), box: m.box && m.box.slice(0, 4).map(Math.round), far: m.box && m.off ? m.ship && !SILK ? m.far : Math.round(Math.hypot(m.off[0] + m.cw / 2, m.off[1] + m.ch * .84)) : null, ship: m.ship, w: m.cw, h: m.ch, z: m.ship ? +(m.z || 1).toFixed(3) : 1, k: m.k, lod: m.lod, anchor: m.at, back: m.bk, label: !m.bk || !!m.lb, lead: m.ld.classList.contains('on') }; }) }; },
  /* 촬영·점검용: 진행률 고정(null 이면 해제) · 해설 열기 */
  hold: function (p) { hold = p; }, open: function (id) { live.forEach(function (m) { if (m.it.m === id && tipFor !== m) toggle(m); }); }, close: shut, kept: kept,
  /* 한국사 지도의 지명 배치가 비켜 갈 칸 */
  boxes: function () { return live.filter(function (m) { return m.box && m.seen && m.bk; }).map(function (m) { return { x: m.box[0], y: m.box[1], w: m.box[2] - m.box[0], h: m.box[3] - m.box[1] }; }); }, get err() { return SK && SK.err; } };
function go() { UA = window.USAN_ANCHOR; LA = UA.layer(); GS = UA.glide(); if (!SILK) UA.after(inFrame); boot(); }
if (window.USAN_ANCHOR) go(); else js(new URL('../usan-world/anchor.js?v=1.0', BASE).href).then(go, function () { console.warn('monuments: anchor.js'); });
})();
