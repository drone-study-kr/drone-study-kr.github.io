/* 우산노트 사진 저장 · 화면 녹화 v1.0 (2027-01-01) — 지도 전편 공용 (규격 S26)
   ⚙ 설정의 [녹화] · [사진 저장]을 처음 누를 때 usn-shell.js 가 부른다. 그 전에는 내려받지 않는다.

   · 화면을 찍지 않고 지도를 한 장씩 다시 그린다: 지도 상자(#mapbox) 안의 캔버스 · 핀 · 지명 · 유적 · 자막, 지도 위의 범례, 명언 배너, 장면 안내 글. 단추와 조작 막대는 그리지 않으므로 저장본에 들어갈 수 없다
   · 서명(작품 색 60% 한 줄 우산 + usannote.com)은 모든 장에 함께 그린다. 끄는 설정은 없고, 우산 코드를 불러오지 못하면 저장하지 않는다
       녹화: 처음 한 번 펴지고 0·1 비가 끝까지 내린다. 시각은 장면이 아니라 녹화 시작부터 센다      사진: 펴진 우산, 비 없음
       자리는 화면의 서명과 같다(자막 · 지명 · 핀 이름표가 이미 비켜 있는 곳). 경계 자료 출처(Cliopatria · CC BY 4.0)가 있는 편은 그 줄도 늘 함께 그린다
   · 저장 형식: WebCodecs H.264 → mp4(assets/ambient/mp4-save.js) → 안 되면 MediaRecorder(mp4, 그다음 webm). 소리는 담지 않는다
   · 파일은 이 기기에서 만들어 바로 내려받는다. 어디에도 보내지 않는다

     USN_CAPTURE.photo(o)  USN_CAPTURE.start(o)  USN_CAPTURE.stop()  USN_CAPTURE.state()
     o = { map, wm, src, box(요소) → 지도 좌표(90도 돌린 화면에서도 바로 선 좌표), land(), ccw(), size(), shot(배율, fn), name, eco, onstate(이름, 초) } */
(function (w, d) {
'use strict';
if (w.USN_CAPTURE) return;
var URL0 = (d.currentScript && d.currentScript.src) || location.origin + '/assets/shell/usn-capture.js';
var FPS = 30, RATE = 8e6, LIMIT = 300;                       /* 초당 장수 · 비트레이트 · 가장 긴 녹화(초). 메모리에 모았다가 한 번에 저장하므로 길이를 정해 둔다 */
var FONT = '"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif', INK = '211,215,222';
/* 지도 상자 안에 있어도 내용이 아닌 것 */
var SKIP = '#map,#gestureHint,#globeStatus,#stagePick,#mapCtrl,#mapRs,.wm,.wm-src,.credit,.hyb-rs,.utg-bar,.utg-next,.usan-bar,.ux-sp-card,input,select,usn-select,video,iframe,[role="slider"],[role="dialog"],[role="alertdialog"],button:not(.gpin):not(.gpin-lbl):not(.mon)';
function need(src, ok) { return ok() ? Promise.resolve() : new Promise(function (go, no) { var s = d.createElement('script'); s.src = new URL(src, URL0).href; s.onload = function () { ok() ? go() : no(new Error(src)); }; s.onerror = function () { no(new Error(src)); }; d.head.appendChild(s); }); }
function canvas(W, H) { var c = d.createElement('canvas'); c.width = Math.max(1, W); c.height = Math.max(1, H); return c; }
function num(v) { return parseFloat(v) || 0; }
function clear(c) { return !c || c === 'transparent' || /^rgba\([^)]*,\s*0\)$/.test(c); }

/* ═ 서명 ═  확정 코드. 같은 시각이면 언제나 같은 그림이다 */
function Mark(color, still, face) {
  var L = w.UsanLogoLive, rgb = [1, 3, 5].map(function (i) { return parseInt(color.substr(i, 2), 16); }), rain = rgb.map(function (v) { return Math.round(v * .45 + 255 * .55); });
  var off = canvas(1, 1), o = off.getContext('2d'), world = still ? null : new L.World(7), n = 0;
  return function (g, t, right, bottom, fs) {      /* right · bottom: 오른쪽 아래 기준점, fs: 글자 크기 */
    if (world) for (var k = Math.round(t * 60); n < k; n++) world.run(1 / 60);
    var B = Math.round(fs * 2.654), p = world ? world.pose() : null, s = L.shape(p ? p.k : 1, p ? p.dy : 0);
    g.save(); g.globalAlpha = 1; g.font = '700 ' + fs + 'px ' + (face || FONT); g.textBaseline = 'middle'; g.textAlign = 'left';
    var tw = g.measureText('usannote.com').width, x = right - tw - fs * 2.63, y = bottom - fs * 2.302;
    if (world) { if (off.width !== B) off.width = off.height = B; o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, B, B); world.draw(o, B, { rain: rain, k: 1 }); g.drawImage(off, x, y); }
    g.fillStyle = 'rgba(' + INK + ',.5)'; g.fillText('usannote.com', x + fs * 2.63, y + fs * 1.451);
    g.translate(x, y); g.scale(B / 64, B / 64);
    if (p && p.rot) { g.translate(32, 44); g.rotate(p.rot * Math.PI / 180); g.translate(-32, -44); }
    g.fillStyle = color; g.globalAlpha = .6; g.fill(new Path2D(s[0]));
    g.strokeStyle = '#D3D7DE'; g.globalAlpha = .55; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(s[0] + s[1]));
    g.restore();
    return { l: x, t: y, r: right, b: y + B };
  };
}
function color() { var c = getComputedStyle(d.documentElement).getPropertyValue('--usn-cat').trim(); return /^#[0-9a-f]{6}$/i.test(c) ? c : ''; }

/* ═ 지도 그리기 ═ */
var bag = new Map(), lines = new WeakMap(), O = null, M = null, K = 1;
function round(g, x, y, W, H, r) { r = Math.min(r, W / 2, H / 2); g.beginPath(); if (r < .3) g.rect(x, y, W, H); else if (g.roundRect) g.roundRect(x, y, W, H, r); else { g.moveTo(x + r, y); g.arcTo(x + W, y, x + W, y + H, r); g.arcTo(x + W, y + H, x, y + H, r); g.arcTo(x, y + H, x, y, r); g.arcTo(x, y, x + W, y, r); g.closePath(); } }
function radius(v, W) { return /%/.test(v) ? num(v) / 100 * W : num(v); }
function list(v) { return v === 'none' ? [] : v.split(/,(?![^(]*\))/).map(function (s) { var c = /rgba?\([^)]*\)|#\w+/.exec(s), n = s.replace(c ? c[0] : '', '').match(/-?[\d.]+(?=px)/g) || []; return { c: c ? c[0] : '#000', x: +n[0] || 0, y: +n[1] || 0, b: +n[2] || 0, s: +n[3] || 0, inset: /inset/.test(s) }; }); }
/* 자막 뒤를 어둡게 하는 것 같은 곧은 그러데이션 */
function grad(g, v, x, y, W, H) {
  if (/^repeating-linear/.test(v)) return (/rgba?\([^)]*\)/.exec(v) || [null])[0];      /* 범례의 빗금 칸은 바탕색으로 */
  var m = /^linear-gradient\((.*)\)$/.exec(v); if (!m) return null; var a = m[1].split(/,(?![^(]*\))/).map(function (q) { return q.trim(); }), t = 180, f = a[0];
  if (/deg$/.test(f)) { t = num(f); a.shift(); } else if (/^to /.test(f)) { t = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[f]; a.shift(); if (t === undefined) return null; }
  t *= Math.PI / 180; var L = Math.abs(W * Math.sin(t)) + Math.abs(H * Math.cos(t)), dx = Math.sin(t) * L / 2, dy = -Math.cos(t) * L / 2, q = g.createLinearGradient(x + W / 2 - dx, y + H / 2 - dy, x + W / 2 + dx, y + H / 2 + dy);
  try { a.forEach(function (c, i) { var p = /\s(-?[\d.]+)%$/.exec(c); q.addColorStop(Math.max(0, Math.min(1, p ? p[1] / 100 : i / Math.max(1, a.length - 1))), c.replace(/\s-?[\d.]+(%|px).*$/, '')); }); } catch (e) { return null; } return q;
}
/* 상자 하나: 둘레 링 · 바탕 · 테두리 */
function plate(g, cs, x, y, W, H, z) {
  if (W < .5 || H < .5) return; var r = radius(cs.borderTopLeftRadius, W / z) * z, bw = num(cs.borderTopWidth) * z;
  list(cs.boxShadow).forEach(function (s) { if (s.inset || clear(s.c)) return; if (s.b > 0) { if (clear(cs.backgroundColor)) return; g.save(); g.shadowColor = s.c; g.shadowBlur = s.b * z * K; g.shadowOffsetX = s.x * z * K; g.shadowOffsetY = s.y * z * K; round(g, x, y, W, H, r); g.fillStyle = cs.backgroundColor; g.fill(); g.restore(); } else if (s.s > 0) { var q = s.s * z; round(g, x - q / 2, y - q / 2, W + q, H + q, r + q / 2); g.lineWidth = q; g.strokeStyle = s.c; g.stroke(); } });
  if (!clear(cs.backgroundColor)) { round(g, x, y, W, H, r); g.fillStyle = cs.backgroundColor; g.fill(); }
  if (cs.backgroundImage !== 'none') { var lg = grad(g, cs.backgroundImage, x, y, W, H); if (lg) { round(g, x, y, W, H, r); g.fillStyle = lg; g.fill(); } }
  if (bw > 0 && cs.borderTopStyle !== 'none') {
    g.strokeStyle = cs.borderTopColor; g.lineWidth = bw; g.setLineDash(cs.borderTopStyle === 'dashed' ? [bw * 3, bw * 2] : cs.borderTopStyle === 'dotted' ? [bw, bw] : []);
    if (num(cs.borderLeftWidth) > 0 && num(cs.borderBottomWidth) > 0) { if (!clear(cs.borderTopColor)) { round(g, x + bw / 2, y + bw / 2, W - bw, H - bw, r - bw / 2); g.stroke(); } } else if (!clear(cs.borderTopColor)) { g.beginPath(); g.moveTo(x, y + bw / 2); g.lineTo(x + W, y + bw / 2); g.stroke(); } g.setLineDash([]); }
}
/* ::before · ::after 로 그린 점과 고리(핀). 절대 배치된 것만 */
function pseudo(g, e, which, r, z, al) {
  var cs = getComputedStyle(e, which); if (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none' || cs.position !== 'absolute' || cs.visibility === 'hidden') return; var a = al * num(cs.opacity); if (a < .02) return;
  var box = cs.boxSizing === 'border-box', pw = num(cs.width) + (box ? 0 : num(cs.borderLeftWidth) + num(cs.borderRightWidth) + num(cs.paddingLeft) + num(cs.paddingRight)), ph = num(cs.height) + (box ? 0 : num(cs.borderTopWidth) + num(cs.borderBottomWidth) + num(cs.paddingTop) + num(cs.paddingBottom));
  var host = getComputedStyle(e), x = r.l + (num(host.borderLeftWidth) + num(cs.left) + num(cs.marginLeft)) * z, y = r.t + (num(host.borderTopWidth) + num(cs.top) + num(cs.marginTop)) * z, m = /matrix\(([^)]+)\)/.exec(cs.transform), s = 1;
  if (m) { m = m[1].split(',').map(Number); s = Math.hypot(m[0], m[1]); var cx = x + pw * z / 2 + m[4] * z, cy = y + ph * z / 2 + m[5] * z; x = cx - pw * z * s / 2; y = cy - ph * z * s / 2; }
  g.globalAlpha = a; plate(g, cs, x, y, pw * z * s, ph * z * s, z * s);
  var t = /^"(.+)"$/.exec(cs.content); if (t && !/^\s*$/.test(t[1])) { var f = num(cs.fontSize) * z * s; word(g, t[1], cs, f, x + pw * z * s / 2, y + ph * z * s / 2, true, a); }
}
/* 글 한 줄. 그림자까지 한 번만 그려 두고 다시 쓴다 */
function word(g, str, cs, px, x, y, mid, al) {
  var sw = num(cs.webkitTextStrokeWidth), key = [str, cs.fontWeight, cs.fontStyle, px.toFixed(2), cs.fontFamily, cs.color, cs.textShadow, sw, cs.webkitTextStrokeColor, cs.letterSpacing, K].join('|'), s = bag.get(key);
  if (!s) {
    var z = px / (num(cs.fontSize) || px), sh = list(cs.textShadow).reverse(), pad = Math.ceil(sh.reduce(function (m, q) { return Math.max(m, (Math.abs(q.x) + Math.abs(q.y) + q.b * 1.5) * z); }, sw) * K) + 3, c = canvas(1, 1), o = c.getContext('2d');
    var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + (px * K).toFixed(3) + 'px ' + cs.fontFamily, ls = (num(cs.letterSpacing) * z * K).toFixed(3) + 'px';
    o.font = font; if ('letterSpacing' in o) o.letterSpacing = ls; var q = o.measureText(str), up = q.fontBoundingBoxAscent || px * K * .9, dn = q.fontBoundingBoxDescent || px * K * .25;
    c.width = Math.min(8000, Math.ceil(q.width) + pad * 2); c.height = Math.ceil(up + dn) + pad * 2; o.font = font; if ('letterSpacing' in o) o.letterSpacing = ls; o.textBaseline = 'alphabetic'; o.fillStyle = cs.color; o.lineJoin = 'round';
    /* 그림자만 남기려고 글은 화면 밖에 그린다 */
    sh.forEach(function (q) { if (clear(q.c)) return; o.save(); o.shadowColor = q.c; o.shadowBlur = q.b * z * K; o.shadowOffsetX = q.x * z * K + 9000; o.shadowOffsetY = q.y * z * K; o.fillStyle = '#000'; o.fillText(str, pad - 9000, pad + up); o.restore(); });
    if (sw) { o.strokeStyle = cs.webkitTextStrokeColor; o.lineWidth = sw * z * K; if (/^stroke/.test(cs.paintOrder || '')) { o.strokeText(str, pad, pad + up); o.fillText(str, pad, pad + up); } else { o.fillText(str, pad, pad + up); o.strokeText(str, pad, pad + up); } } else o.fillText(str, pad, pad + up);
    s = { c: c, pad: pad, w: q.width, h: up + dn }; if (bag.size > 600) bag.clear(); bag.set(key, s);
  }
  g.globalAlpha = al; var X = mid ? x - s.w / K / 2 : x, Y = y - s.h / K / 2; g.drawImage(s.c, X - s.pad / K, Y - s.pad / K, s.c.width / K, s.c.height / K);
}
/* 글이 어디서 줄이 바뀌는지는 브라우저가 놓은 자리에서 읽는다. 글이나 칸이 바뀔 때만 다시 잰다 */
function texts(g, e, cs, r, z, al) {
  for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.data.trim()) {
    var key = [n.data, e.offsetWidth, e.offsetHeight, cs.fontSize, cs.fontFamily, d.documentElement.className.indexOf('ux-land')].join('|'), L = lines.get(n);
    if (!L || L.key !== key) { L = { key: key, a: [] }; var q = d.createRange(), cur = null, i = 0, ch;
      for (ch of n.data) { q.setStart(n, i); q.setEnd(n, i += ch.length); var b = q.getClientRects()[0]; if (!b) continue; var o = O.box({ getBoundingClientRect: function () { return b; } }); if (!(o.r > o.l) && ch.trim()) continue; if (!cur || Math.abs(o.t - cur.t) > (o.b - o.t) * .5) { if (!ch.trim()) continue; cur = { s: '', l: o.l, t: o.t, b: o.b, r: o.r }; L.a.push(cur); } cur.s += ch; if (ch.trim()) cur.r = o.r; }
      L.a.forEach(function (c) { c.s = c.s.replace(/\s+$/, '').replace(/\s/g, ' '); c.x = (c.l - r.l) / z; c.y = ((c.t + c.b) / 2 - r.t) / z; c.w = (c.r - c.l) / z; }); lines.set(n, L); }
    var px = num(cs.fontSize) * z, up = cs.textTransform === 'uppercase';
    L.a.forEach(function (c) { word(g, up ? c.s.toUpperCase() : c.s, cs, px, r.l + (c.x + c.w / 2) * z, r.t + c.y * z, true, al); });
  }
}
/* SVG 선과 도형(핀과 이름을 잇는 선, 작은 그림) */
function shapes(g, v, al) {
  var W = innerWidth, H = innerHeight, turn = O.land() ? (O.ccw() ? new DOMMatrix([0, 1, -1, 0, H, 0]) : new DOMMatrix([0, -1, 1, 0, 0, W])) : new DOMMatrix();
  [].forEach.call(v.querySelectorAll('path,line,circle,ellipse,rect,polyline,polygon'), function (e) {
    if (e.closest('defs,clipPath,mask,symbol,marker') || !e.getClientRects().length) return; var cs = getComputedStyle(e), m = e.getScreenCTM(); if (!m || cs.visibility === 'hidden') return; var a = al; for (var n = e; n && n !== v; n = n.parentNode) a *= num(getComputedStyle(n).opacity); if (a < .02) return;
    var f = function (k) { return e[k] && e[k].baseVal ? e[k].baseVal.value : 0; }, p = new Path2D(), t = e.tagName;
    if (t === 'path') p = new Path2D(e.getAttribute('d') || ''); else if (t === 'line') { p.moveTo(f('x1'), f('y1')); p.lineTo(f('x2'), f('y2')); } else if (t === 'circle') p.arc(f('cx'), f('cy'), f('r'), 0, 7); else if (t === 'ellipse') p.ellipse(f('cx'), f('cy'), f('rx'), f('ry'), 0, 0, 7); else if (t === 'rect') p.rect(f('x'), f('y'), f('width'), f('height')); else { [].forEach.call(e.points || [], function (q, i) { if (i) p.lineTo(q.x, q.y); else p.moveTo(q.x, q.y); }); if (t === 'polygon') p.closePath(); }
    var c = turn.multiply(new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f])); g.save(); g.transform(c.a, c.b, c.c, c.d, c.e, c.f); g.globalAlpha = a;
    if (cs.fill !== 'none' && !/^url/.test(cs.fill)) { g.globalAlpha = a * num(cs.fillOpacity); g.fillStyle = cs.fill; g.fill(p, cs.fillRule); }
    if (cs.stroke !== 'none' && !/^url/.test(cs.stroke) && num(cs.strokeWidth) > 0) { g.globalAlpha = a * num(cs.strokeOpacity); g.strokeStyle = cs.stroke; g.lineWidth = num(cs.strokeWidth); g.lineCap = cs.strokeLinecap; g.lineJoin = cs.strokeLinejoin; g.setLineDash(cs.strokeDasharray === 'none' ? [] : cs.strokeDasharray.split(/[ ,]+/).map(num)); g.lineDashOffset = num(cs.strokeDashoffset); g.stroke(p); }
    g.restore(); });
}
function fit(g, e, r, cs) {      /* 사진: object-fit */
  var iw = e.naturalWidth, ih = e.naturalHeight, W = r.r - r.l, H = r.b - r.t; if (!iw || !ih) return; var cov = cs.objectFit === 'cover', s = cov ? Math.max(W / iw, H / ih) : cs.objectFit === 'contain' ? Math.min(W / iw, H / ih) : 0, rad = radius(cs.borderTopLeftRadius, W);
  g.save(); if (rad > .5 || cov) { round(g, r.l, r.t, W, H, rad); g.clip(); } if (s) g.drawImage(e, r.l + (W - iw * s) / 2, r.t + (H - ih * s) / 2, iw * s, ih * s); else g.drawImage(e, r.l, r.t, W, H); g.restore();
}
function node(g, e, al) {
  if (e.nodeType !== 1 || e.matches(SKIP)) return; var cs = getComputedStyle(e); if (cs.display === 'none') return; var a = al * num(cs.opacity); if (a < .02) return;
  var r = O.box(e), W = r.r - r.l, H = r.b - r.t, z = e.offsetWidth ? W / e.offsetWidth : 1, vis = cs.visibility !== 'hidden', tag = e.tagName.toLowerCase(); if (!(z > 0)) z = 1;
  if (W > 1 && H > 1 && (r.r < M.l - 40 || r.l > M.r + 40 || r.b < M.t - 40 || r.t > M.b + 40)) return;
  if (tag === 'canvas') { if (vis && e.width && e.height && W > .5 && H > .5) { g.save(); g.globalAlpha = a; if (cs.mixBlendMode !== 'normal') g.globalCompositeOperation = cs.mixBlendMode; if (cs.filter !== 'none' && 'filter' in g) g.filter = cs.filter; try { g.drawImage(e, r.l, r.t, W, H); } catch (x) { } g.restore(); } return; }
  if (tag === 'svg') { if (vis) shapes(g, e, a); return; }
  if (tag === 'img') { if (vis) { g.globalAlpha = a; try { fit(g, e, r, cs); } catch (x) { } } return; }
  var cut = cs.overflowX !== 'visible' && W > 1; if (cut) { g.save(); round(g, r.l, r.t, W, H, radius(cs.borderTopLeftRadius, W)); g.clip(); }
  if (vis) { g.globalAlpha = a; plate(g, cs, r.l, r.t, W, H, z); pseudo(g, e, '::before', r, z, a); texts(g, e, cs, r, z, a); }
  var c = [].slice.call(e.children); if (c.length > 1) { var o = c.map(function (x, i) { var s = getComputedStyle(x); return [s.position === 'static' ? 0 : parseInt(s.zIndex, 10) || 0, i, x]; }).sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }); c = o.map(function (x) { return x[2]; }); }
  c.forEach(function (x) { node(g, x, a); });
  if (vis) pseudo(g, e, '::after', r, z, a); if (cut) g.restore();
}
/* 한 장. out = {W,H} 화소, t = 녹화가 시작된 뒤의 초 */
function paint(g, out, mark, t) {
  M = O.box(O.map); var W = M.r - M.l, H = M.b - M.t; if (W < 8 || H < 8) return false; K = Math.min(out.W / W, out.H / H);
  var x0 = (out.W - W * K) / 2, y0 = (out.H - H * K) / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'high'; g.fillStyle = '#0B1526'; g.fillRect(0, 0, out.W, out.H);
  g.save(); g.setTransform(K, 0, 0, K, x0 - M.l * K, y0 - M.t * K); g.beginPath(); g.rect(M.l, M.t, W, H); g.clip();
  ['::before'].concat([].slice.call(O.map.children), '::after').map(function (e, i) { var s = typeof e === 'string' ? getComputedStyle(O.map, e) : getComputedStyle(e); return [s.position === 'static' ? 0 : parseInt(s.zIndex, 10) || 0, i, e]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (q) { if (typeof q[2] === 'string') pseudo(g, O.map, q[2], M, 1, 1); else node(g, q[2], 1); });
  [].forEach.call(d.querySelectorAll('#legend,#speechBar.on,.usn-scene-note'), function (e) { if (!O.map.contains(e)) node(g, e, 1); });
  /* 서명과 경계 자료 출처: 화면의 자리 그대로, 지도 상자 밖으로 나가면 안쪽으로 당긴다 */
  var q = O.box(O.wm), fs = num(getComputedStyle(O.wm).fontSize) || 12, on = q.r - q.l > 20 && q.r <= M.r + 1 && q.b <= M.b + 1 && q.t >= M.t + H * .3, R = on ? q.r : M.r - 12, B = on ? q.b : M.b - 10, s = O.src && O.src.textContent;
  if (s) { var c = getComputedStyle(O.src), p = O.box(O.src), px = num(c.fontSize) || 10, yb = on && p.r - p.l > 20 ? p.b : B; if (!on) B -= px * 1.2 + 5; g.globalAlpha = .7; g.font = '500 ' + px + 'px ' + c.fontFamily; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = '#D9D3C4'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 2 * K; g.shadowOffsetY = K; g.fillText(s, R, yb - px * .28); g.shadowColor = 'transparent'; }
  last.mark = mark(g, t, R, B, fs); last.color = mark.color; last.k = K; g.restore(); return true;
}

/* ═ 저장 ═ */
var last = {}, job = null, busy = false;
function stamp() { var t = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return t.getFullYear() + p(t.getMonth() + 1) + p(t.getDate()) + '-' + p(t.getHours()) + p(t.getMinutes()) + p(t.getSeconds()); }
function ready(o) { O = o; return Promise.all([need('../usannote-logo-live.js?v=2.8.1', function () { return !!w.UsanLogoLive; }), need('../ambient/mp4-save.js?v=1.0', function () { return !!w.USN_MP4; }), d.fonts && d.fonts.load ? d.fonts.load('700 24px ' + getComputedStyle(o.wm).fontFamily, 'usannote.com').catch(function () { }) : 0]).then(function () { if (!color()) throw new Error('color'); }); }
function signer(still) { var c = color(), m = Mark(c, still, getComputedStyle(O.wm).fontFamily); m.color = c; return m; }
function photo(o) {
  if (busy || job) return Promise.resolve(null); busy = true;
  return ready(o).then(function () {
    var m = o.box(o.map), W = m.r - m.l, H = m.b - m.t, k = Math.min(o.eco ? 3 : 4, Math.sqrt(5.5e6 / (W * H))), out = { W: Math.round(W * k), H: Math.round(H * k) }, cv = canvas(out.W, out.H), g = cv.getContext('2d', { alpha: false });
    if (!o.shot(k, function () { return paint(g, out, signer(true), 0); })) throw new Error('size'); bag.clear();
    return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('blob')); }, 'image/png'); }).then(function (b) { USN_MP4.give(b, 'usannote-' + o.name + '-' + stamp() + '.png'); return last.file = { kind: 'png', W: out.W, H: out.H, blob: b }; });
  }).then(function (r) { busy = false; return r; }, function (e) { busy = false; throw e; });
}
function start(o) {
  if (busy || job) return Promise.resolve(false); busy = true;
  return ready(o).then(function () {
    var m = o.box(o.map), W = m.r - m.l, H = m.b - m.t, k = Math.min(1080 / Math.min(W, H), 1920 / Math.max(W, H)), even = function (v) { return Math.round(v / 2) * 2; }, out = { W: even(W * k), H: even(H * k) };
    return USN_MP4.codec(out.W, out.H, FPS, RATE, { latencyMode: 'realtime' }).then(function (c) { begin(o, out, c); busy = false; return true; });
  }).catch(function (e) { busy = false; job = null; throw e; });
}
function begin(o, out, conf) {
  var cv = canvas(out.W, out.H), J = job = { o: o, out: out, cv: cv, g: cv.getContext('2d', { alpha: false }), mark: signer(false), n: -1, key: -99, got: [], raf: 0, t0: performance.now(), fail: null, sec: -1, drawn: 0, cost: 0 };
  paint(J.g, out, J.mark, 0);
  if (conf) { J.enc = new VideoEncoder({ output: function (ch, meta) { var q = meta && meta.decoderConfig && meta.decoderConfig.description; if (q) J.desc = new Uint8Array(q.buffer ? q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) : q.slice(0)); var u = new Uint8Array(ch.byteLength); ch.copyTo(u); J.got.push({ data: u, key: ch.type === 'key', f: Math.round(ch.timestamp * FPS / 1e6) }); }, error: function (e) { J.fail = e; } }); J.enc.configure(conf); J.kind = 'mp4'; }
  else {
    var types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'], t = w.MediaRecorder && cv.captureStream ? types.filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0] : null; if (!t) throw new Error('unsupported');
    J.kind = /mp4/.test(t) ? 'mp4' : 'webm'; J.stream = cv.captureStream(FPS); J.rec = new MediaRecorder(J.stream, { mimeType: t, videoBitsPerSecond: RATE }); J.rec.ondataavailable = function (e) { if (e.data.size) J.got.push(e.data); }; J.rec.onerror = function (e) { J.fail = e.error || e; }; J.rec.start(1000);
  }
  d.addEventListener('visibilitychange', gone); J.raf = requestAnimationFrame(step); tell('on', 0);
}
function gone() { if (d.hidden) stop(); }      /* 다른 앱으로 넘어가면 그때까지를 저장한다 */
function tell(n, s, x) { if (job && job.o.onstate) try { job.o.onstate(n, s, x); } catch (e) { } }
function step() {
  var J = job; if (!J || J.end) return; J.raf = requestAnimationFrame(step); var t = (performance.now() - J.t0) / 1000, n = Math.floor(t * FPS);
  if (Math.floor(t) !== J.sec) { J.sec = Math.floor(t); tell('on', J.sec); } if (J.fail || t >= LIMIT) { stop(); return; }
  if (n <= J.n || (J.enc && J.enc.encodeQueueSize > 4)) return; var a = performance.now();
  try { if (!paint(J.g, J.out, J.mark, t)) return; } catch (e) { J.fail = e; return; }
  J.cost += performance.now() - a; J.drawn++; J.n = n;
  if (J.enc) try { var f = new VideoFrame(J.cv, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }), key = n - J.key >= FPS * 2; J.enc.encode(f, { keyFrame: key }); f.close(); if (key) J.key = n; } catch (e) { J.fail = e; }
}
function stop() {
  var J = job; if (!J || J.end) return J ? J.end : Promise.resolve(null); cancelAnimationFrame(J.raf); d.removeEventListener('visibilitychange', gone); tell('saving', J.sec);
  var len = (performance.now() - J.t0) / 1000;
  return J.end = (J.enc ? (J.fail ? Promise.reject(J.fail) : J.enc.flush()).then(function () { J.enc.close(); if (J.fail || !J.desc || !J.got.length) throw J.fail || new Error('empty'); return USN_MP4.mux(J.out.W, J.out.H, FPS, J.desc, J.got); })
    : new Promise(function (ok) { J.rec.onstop = ok; if (J.rec.state === 'inactive') ok(); else J.rec.stop(); }).then(function () { J.stream.getTracks().forEach(function (t) { t.stop(); }); if (!J.got.length) throw J.fail || new Error('empty'); return new Blob(J.got, { type: J.got[0].type || 'video/' + J.kind }); }))
  .then(function (b) { USN_MP4.give(b, 'usannote-' + J.o.name + '-' + stamp() + '.' + J.kind); last.file = { kind: J.kind, W: J.out.W, H: J.out.H, sec: len, frames: J.drawn, ms: J.cost / Math.max(1, J.drawn), blob: b }; tell('saved', J.sec); job = null; bag.clear(); return last.file; },
    function (e) { last.err = String(e); tell('failed', J.sec, e); job = null; bag.clear(); return null; });
}
w.USN_CAPTURE = { v: '1.0', photo: photo, start: start, stop: stop, state: function () { return { on: !!job && !job.end, sec: job ? job.sec : 0, frames: job ? job.drawn : 0, ms: job && job.drawn ? job.cost / job.drawn : 0, last: last }; }, LIMIT: LIMIT };
})(window, document);
