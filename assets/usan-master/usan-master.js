/* 우산노트 · USAN MASTER v1.0.0 (2027-01-02) — 공용 엔진과 One Earth 자료를 작품에 잇는 단 하나의 입구
   설명과 점검표는 docs/USAN_MASTER_SYNC.md. 무엇을 어느 판으로 쓸지는 manifest.json 한 곳에만 있고, 그 파일은 scripts/build_master.py 가 만든다

   쓰는 법   <script defer src="assets/usan-master/usan-master.js?v=1.0.0" data-work="roman-empire-map"></script>   (그 편의 엔진보다 먼저 한 줄)
   하는 일   ① 자료: One Earth 에서 고친 좌표·이름·때·설명을 그 편이 읽는 원본에 얹는다. 고친 것이 없으면 원본을 한 글자도 건드리지 않는다
             ② 판: 목록에 있는 자료의 ?v= 를 지문으로 바꾸고, 공용 모듈은 지문(integrity)이 맞을 때만 실행한다
             ③ 폴백: 목록이 없거나 늦거나 깨지면 작품은 원래 파일로 그대로 열린다. 이 파일이 아예 없어도 같다
   주소      ?master=off 모두 끔 · ?master=trial 아직 승인 전인 모듈까지 켬(검사용)
   살피기    USAN_MASTER.state() — 화면에는 아무 글도 띄우지 않는다(S07). 저장하지도 보내지도 않는다
   고칠 때   작품 이름, 좌표, 사실을 여기에 적지 않는다. 로딩 화면(usannote-loader.js)은 잠금이라 목록에도 넣지 않는다 */
(function (w) {
'use strict';
var VERSION = '1.0.0', SCHEMA = 'usannote.master/1', WAIT = 2000, LG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];

/* ═ 1. 얹기 ═ 화면과 상관없는 셈이라 node 에서도 부른다(test/check.mjs).
   고치기 전 값(was)이 지금 원본과 같을 때만 바꾼다. 원본이 그사이 달라졌으면 손대지 않고 conflicts 에 적는다 */
function eq(a, b) { return Math.abs(a[0] - b[0]) < 1e-4 && Math.abs(a[1] - b[1]) < 1e-4; }
function pair(a) { return Array.isArray(a) && a.length === 2 && typeof a[0] === 'number' && typeof a[1] === 'number'; }
/* 같은 점을 쓰는 길의 끝도 함께 옮긴다(M05) */
function move(o, was, now) { var n = 0; (function go(x) { if (!x || typeof x !== 'object') return; if (pair(x)) { if (eq(x, was)) { x[0] = now[0]; x[1] = now[1]; n++; } return; } Object.keys(x).forEach(function (k) { go(x[k]); }); })(o); return n; }
/* 글: 제목이나 설명이 고치기 전과 같은 칸 하나를 찾아, 그 칸 안에서만 바꾼다. '1492년' 같은 흔한 글이 다른 항목에서 바뀌지 않게 한다 */
function retext(roots, text, li) {
  var was = text.map(function (f) { return f ? f[0][li] : null; }), now = text.map(function (f) { return f ? f[1][li] : null; }), key = text.key.map(function (k) { return k[li]; }), hit = 0;
  (function go(x) { if (!x || typeof x !== 'object') return; var K = Object.keys(x), me = K.some(function (k) { return typeof x[k] === 'string' && x[k].length > 1 && key.indexOf(x[k]) >= 0; });
    if (me) K.forEach(function (k) { var i = typeof x[k] === 'string' ? was.indexOf(x[k]) : -1; if (i >= 0 && was[i] !== null && was[i] !== '') { x[k] = now[i]; hit |= 1 << i; } }); K.forEach(function (k) { go(x[k]); }); })(roots); return hit;
}
function texts(roots, it, log) {
  if (!it.text) return; var T = ['t', 'y', 'd'].map(function (k) { return it.text[k] || null; }), need = 0; T.key = [it.key.t, it.key.d]; T.forEach(function (f, i) { if (f) need |= 1 << i; });
  LG.forEach(function (l, li) { var q = roots(li); if (!q) return; var hit = retext(q, T, li); T.forEach(function (f, i) { if (!f || f[0][li] === f[1][li]) return; (hit >> i & 1 ? log.applied : log.conflicts).push(it.id + ':' + 'tyd'.charAt(i) + ':' + l); }); });
}
function patchMap(ep, d, log) {
  d.items.forEach(function (it) {
    var si = -1, pin = null; ep.scenes.forEach(function (S, i) { (S.pins || []).forEach(function (p) { if (p.id === it.pin) { si = i; pin = p; } }); });
    if (!pin) { log.conflicts.push(it.id + ':pin'); return; }
    texts(function (li) { if (!li) return pin; return [(pin.i18n || {})[LG[li]], (((ep.i18n || {})[LG[li]] || {}).scenes || [])[si]]; }, it, log);
    if (it.ll) { if (!eq(pin.ll, it.ll[0])) log.conflicts.push(it.id + ':ll'); else { move(ep.scenes[si], it.ll[0], it.ll[1]); if (ep.reveal && ep.reveal.scenes && ep.reveal.scenes[si]) move(ep.reveal.scenes[si], it.ll[0], it.ll[1]); log.applied.push(it.id + ':ll'); } }
  }); return ep;
}
/* 3D 영상: 핀만 옮긴다. 자막과 연도는 녹음된 해설에 맞춰 있어 바꾸지 않는다(A03·A05) */
function patchFilm(tl, d, log) {
  d.items.forEach(function (it) { if (!it.ll) return; var S = tl.scenes[it.at[0]], b = S && S.beats[it.at[1]]; if (!b || !pair(b.pin) || !eq(b.pin, it.ll[0])) { log.conflicts.push(it.id + ':ll'); return; } move(b, it.ll[0], it.ll[1]); log.applied.push(it.id + ':ll'); }); return tl;
}
/* 명작관·스페셜(신화와 문학 포함): 설명 창과 단어장이 읽는 assets/wordbook/<편>.json */
function patchBook(wb, d, log) {
  d.items.forEach(function (it) { var x = wb.items.filter(function (q) { return q.id === it.book; })[0]; if (!x) { log.conflicts.push(it.id + ':item'); return; } texts(function (li) { return x.l[li]; }, it, log); }); return wb;
}
/* 지도 위의 유적 모형(assets/monuments/data/)과 유물 팝업(heritage.json): 글이 [ko, en, ja, zh-TW, zh-CN] 묶음으로 들어 있다 */
function patchRows(j, d, log) {
  d.items.forEach(function (it) {
    var x = Array.isArray(j.items) ? j.items.filter(function (q) { return q.m === it.row; })[0] : j.items[it.row]; if (!x) { log.conflicts.push(it.id + ':row'); return; }
    [['t', 'n'], ['y', 'y'], ['d', 't']].forEach(function (k) { var f = it.text && it.text[k[0]]; if (!f || !Array.isArray(x[k[1]])) return; if (JSON.stringify(x[k[1]]) !== JSON.stringify(f[0])) log.conflicts.push(it.id + ':' + k[0]); else { x[k[1]] = f[1].slice(); log.applied.push(it.id + ':' + k[0]); } });
    if (it.ll && x.ll) { if (!eq(x.ll, it.ll[0])) log.conflicts.push(it.id + ':ll'); else { x.ll = it.ll[1].slice(); log.applied.push(it.id + ':ll'); } }
  }); return j;
}
var PATCH = { map: patchMap, film: patchFilm, book: patchBook, rows: patchRows };
if (typeof module === 'object' && module.exports) { module.exports = { VERSION: VERSION, SCHEMA: SCHEMA, PATCH: PATCH }; return; }
if (w.USAN_MASTER) return;

/* ═ 2. 목록 ═ */
var D = w.document, me = D.currentScript, WORK = me && me.getAttribute('data-work') || '', HERE = new URL('.', me && me.src || w.location.href).href, ROOT = new URL('../../', HERE).href;
var Q = (/[?&]master=(off|trial)\b/.exec(w.location.search) || [])[1] || '', CLEAN = /[?&](clean|shorts|still|notext|embed|preview)\b/.test(w.location.search), raw = w.fetch;
var M = null, W = null, DELTA = null, mode = Q === 'off' ? 'off' : 'wait', why = '', log = { applied: [], conflicts: [] }, mods = {};
function late(p, ms) { return new Promise(function (ok, no) { var h = setTimeout(function () { no(new Error('late')); }, ms); p.then(function (v) { clearTimeout(h); ok(v); }, function (e) { clearTimeout(h); no(e); }); }); }
function hex(b) { return [].map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
/* 올리는 도중에 새 목록과 옛 자료가 섞여 오면 지문이 달라 쓰지 않는다 */
function sealed(f) { return raw.call(w, ROOT + f.p + '?v=' + f.v).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).then(function (b) { if (!w.crypto || !w.crypto.subtle) return b; return w.crypto.subtle.digest('SHA-256', b).then(function (h) { if (hex(h) !== f.sha) throw new Error('sha'); return b; }); }).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }
var ready = Q === 'off' ? Promise.resolve(null) : late(raw.call(w, HERE + 'manifest.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(function (m) {
  if (m.schema !== SCHEMA) throw new Error('schema'); var x = m.works[WORK]; if (!x || x.state !== 'on') { M = m; mode = 'original'; why = x ? 'held' : 'unlisted'; return null; }
  return (x.delta ? sealed(x.delta) : Promise.resolve(null)).then(function (d) { return [m, x, d]; });
}), WAIT).then(function (a) { if (!a) return M; M = a[0]; W = a[1]; DELTA = a[2]; mode = 'synced'; return M; }).catch(function (e) { M = W = DELTA = null; mode = 'original'; why = String(e && e.message || e); return null; });

/* ═ 3. 자료 ═ 작품은 하던 대로 fetch 를 부른다. 이 편의 원본일 때만 끼어들고, 다른 요청은 그대로 지나간다 */
function rel(u) { try { u = new URL(typeof u === 'string' ? u : u.url || String(u), w.location.href); return u.href.indexOf(ROOT) === 0 ? decodeURIComponent(u.pathname.slice(new URL(ROOT).pathname.length)) : ''; } catch (e) { return ''; } }
var MINE = /^(episodes\/[\w-]+\/episode\.json|[\w-]+-timeline-v\d+(\.[\w-]+)?\.json|assets\/wordbook\/[\w-]+\.json|assets\/heritage\/heritage\.json|assets\/monuments\/data\/[\w-]+\.json|assets\/people\/people\.json|one-earth\/data\/[\w-]+\.json)$/;
function part(p) { return mode === 'synced' && DELTA && DELTA.parts.filter(function (x) { return x.f === p; })[0] || null; }
function patch(d, j) { try { return PATCH[d.kind](j, d, log); } catch (e) { log.conflicts.push('patch:' + e.message); throw e; } }
if (raw && Q !== 'off') w.fetch = function (u, o) {
  var p = rel(u); if (!MINE.test(p)) return raw.apply(w, arguments);
  return ready.then(function () {
    var f = mode === 'synced' && M.data[p], d = part(p), go = f ? raw.call(w, ROOT + p + '?v=' + f, o) : raw.call(w, u, o); if (!d) return go;
    return go.then(function (r) { if (!r.ok) return r; var keep = r.clone(); return r.json().then(function (j) { return new Response(JSON.stringify(patch(d, j)), { status: 200, headers: { 'Content-Type': 'application/json' } }); }).catch(function () { mode = 'original'; why = 'patch'; return keep; }); });
  });
};
/* 대본이 쪽 안에 든 3D 영상: 번역을 얹는 자리(usannote-3d/lang.js 의 load)에서 함께 얹는다 */
if (Q !== 'off' && w.U3DLang && w.U3DLang.load) { var load0 = w.U3DLang.load; w.U3DLang.load = function (tl) { return ready.then(function () { var d = part('@inline'); if (d) { var c = JSON.parse(JSON.stringify(tl)); try { tl = patch(d, c); } catch (e) { mode = 'original'; why = 'patch'; } } return load0(tl); }); }; }

/* ═ 4. 공용 모듈 ═ 지문이 다르거나 판이 다르면 실행하지 않는다. 실패는 그 모듈만 빠지고 작품은 이어진다 */
function tag(f) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = ROOT + f.p + '?v=' + f.v; s.integrity = f.sri; s.async = false; s.onload = ok; s.onerror = function () { s.remove(); no(new Error('load ' + f.p)); }; D.head.appendChild(s); }); }
function probe(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, w); }
var loading = {};
function use(id) {
  return loading[id] || (loading[id] = ready.then(function () {
    var m = mode === 'synced' && M.modules[id]; if (!m) throw new Error('module ' + id); if (m.hold) throw new Error('hold');
    return (m.needs || []).reduce(function (p, n) { return p.then(function () { return use(n); }); }, Promise.resolve()).then(function () {
      /* ES 모듈은 태그처럼 지문을 걸 수 없어 먼저 받아 재고 부른다 */
      if (m.type === 'module') return raw.call(w, ROOT + m.files[0].p + '?v=' + m.files[0].v, { integrity: m.files[0].sri }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return import(ROOT + m.files[0].p + '?v=' + m.files[0].v); });
      return m.files.reduce(function (p, f) { return p.then(function () { return tag(f); }); }, Promise.resolve()); });
  }).then(function (x) { var m = M.modules[id], v = m.type === 'module' ? x.VERSION : m.probe ? probe(m.probe) : m.version; if (v !== m.version) throw new Error('version ' + v + ' ≠ ' + m.version); mods[id] = 'ready ' + v; return x || true; }).catch(function (e) { mods[id] = 'fallback ' + e.message; throw e; }));
}
function until(f, ms) { return new Promise(function (ok, no) { var t = Date.now(); (function go() { var v; try { v = f(); } catch (e) { v = 0; } if (v) ok(v); else if (Date.now() - t > ms) no(new Error('late')); else setTimeout(go, 250); })(); }); }
/* 길의 일정: 엔진이 화살표를 그리는 시각(reveal 의 lanes)을 그대로 읽는다. 장수는 늘 화살촉과 함께 간다. 시각을 목록에 따로 적지 않는다 */
function span(P) { for (var n = 0, i = 1; i < P.length; i++) n += Math.hypot((P[i][0] - P[i - 1][0]) * Math.cos(P[i][1] * .01745), P[i][1] - P[i - 1][1]); return n; }
/* 엔진은 길이를 구면으로, 장수 연결부는 평면으로 잰다. 엔진의 몫 u 가 가리키는 점을 찾아 평면의 몫으로 바꾼다 */
function arc(a, b) { var k = Math.PI / 180, x = Math.sin((b[1] - a[1]) * k / 2), y = Math.sin((b[0] - a[0]) * k / 2); return 2 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a[1] * k) * Math.cos(b[1] * k) * y * y))); }
function flat(q, u) { var i = 1, left = u * q.sphere; for (; i < q.ll.length; i++) { var d = arc(q.ll[i - 1], q.ll[i]); if (left <= d || i === q.ll.length - 1) return span(q.ll.slice(0, i)) + span([q.ll[i - 1], q.ll[i]]) * (d ? Math.min(1, left / d) : 1); left -= d; } return q.n; }
function legs(x) { var E = w.USN.episode, R = (E.reveal && E.reveal.scenes || {})[x.scene] || {}, G = w.USAN_DGATE.lanes ? w.USAN_DGATE.lanes(x.scene) : [], all = 0, L = x.arrows.map(function (n) { var k = G[n] && G[n].k3 && G[n].k3.length ? G[n].k3 : R.lanes && R.lanes[n] ? [[R.lanes[n].s, 0], [R.lanes[n].e, 1]] : null, ll = E.scenes[x.scene].arrows[n].ll; if (!k) throw new Error('schedule'); return { ll: ll, k: k, n: span(ll), sphere: ll.reduce(function (m, p, i) { return i ? m + arc(ll[i - 1], p) : 0; }, 0) }; });
  L.forEach(function (q, i) { q.gap = i ? span([L[i - 1].ll[L[i - 1].ll.length - 1], q.ll[0]]) : 0; q.at = all + q.gap; all = q.at + q.n; }); L.all = all; return L; }
/* 지금까지 간 몫 g(0~1)를 연결부가 읽는 [시작, 끝] 진행률로 바꾼다 */
function gone(L, p) { if (p < L[0].k[0][0]) return -1; var g = 0; L.forEach(function (q) { var k = q.k, u = 0, i; if (p < k[0][0]) return; if (p >= k[k.length - 1][0]) u = k[k.length - 1][1]; else for (i = 1; i < k.length; i++) if (p < k[i][0]) { u = k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (p - k[i - 1][0]) / ((k[i][0] - k[i - 1][0]) || 1); break; } g = (q.at + flat(q, u)) / L.all; }); g = Math.min(1, g); return { t: [p - g * 10, p - g * 10 + 10] }; }
/* 잇는 법. 어느 편에 무엇을 쓰는지는 목록의 works[편].attach 에 있다 */
var ATTACH = {
  people: function () { return use('people'); }, heritage: function () { return use('heritage'); },
  /* 장수의 길은 지도가 그린 화살표를 그대로 따른다. 좌표를 따로 적지 않는다 */
  'commander-2d': function (list) { return use('commander-2d').then(function () { return until(function () { return w.USAN_DGATE && w.EXPLORATION_GLOBE && w.EXPLORATION_GLOBE.sg && w.EXPLORATION_GLOBE.sg.proj && D.getElementById('globeLayer') && w.USN && w.USN.episode; }, 60000); }).then(function () {
    var items = list.map(function (x) { var L = legs(x); return { id: x.id, scene: x.scene, sea: !!x.sea, path: [].concat.apply([], L.map(function (q) { return q.ll; })), get t() { var g = gone(L, w.USAN_DGATE.state().pct); return g < 0 ? [101, 102] : g.t; } }; }); api.sprites = w.C2D.attach({ items: items, avoid: '.usn-zt,.usn-cap,.usn-wz,#gvCap' }); if (!api.sprites) throw new Error('attach'); mods['commander-2d'] += ' · attached'; }); },
  /* 현장음: 재생을 누른 뒤에만, 장면마다 하나. 해설이 나오면 모듈이 스스로 낮춘다 */
  audio: function (map) { return use('audio').then(function () { return until(function () { return w.USAN_DGATE && w.USAN_AUDIO && D.getElementById('docentAudio'); }, 60000); }).then(function () {
    var on = null, id = '', A = w.USAN_AUDIO; A.narration(D.getElementById('docentAudio')); setInterval(function () { var s = w.USAN_DGATE.state(), want = s.playing && !D.hidden && map[s.scene] || ''; if (want === id) return; if (on && on.stop) on.stop(.6); id = want; on = want ? A.play(want) : null; }, 400); mods.audio += ' · attached'; }); }
};
function attach() { if (mode !== 'synced' || CLEAN) return; var A = W.attach || {}; Object.keys(A).forEach(function (id) { var s = A[id].state; if (s === 'on' || s === 'trial' && Q === 'trial') ATTACH[id](A[id].with).catch(function (e) { if (!/^fallback/.test(mods[id] || '')) mods[id] = 'fallback ' + e.message; }); else mods[id] = s; }); }
var api = w.USAN_MASTER = { version: VERSION, ready: ready, use: use, sprites: null, state: function () { return { version: VERSION, rev: M && M.rev || null, work: WORK, mode: mode, why: why, applied: log.applied.slice(), conflicts: log.conflicts.slice(), modules: JSON.parse(JSON.stringify(mods)) }; } };
ready.then(function () { if (D.readyState === 'complete') attach(); else w.addEventListener('load', attach); });
})(typeof window === 'undefined' ? globalThis : window);
