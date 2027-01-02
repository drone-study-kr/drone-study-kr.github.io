/* 우산노트 장면 공유 v1.0 (2027-01-02) — 지도 11편 공용. 지금 보는 장면의 주소(?scene=N&lang=언어)와 QR 을 한 창에서 준다

   단추 자리   화면 위에 따로 띄우지 않는다(S08). ⚙ 패널(대항해시대·로마는 ⋯ 시트)의 [공유] 칸과, 장면 설명(#card) 안의 [이 장면 공유]
   창          여는 순간의 장면에 묶인다. 재생은 멈추지 않는다. 뒤로 가기는 창만 닫는다(S23, assets/shell/usn-back.js)
   주소        언제나 공개 주소(canonical) + scene · lang 둘뿐이다. 다른 옵션(zen · q3d · ref …)은 싣지 않는다. 읽는 쪽은 assets/usannote-deeplink.js
   QR          이 파일이 직접 만든다(ISO/IEC 18004, 바이트 방식, 오류 정정 M, 버전 1~10). 바깥 서비스에 주소를 보내지 않는다
   저장 그림   1080×1350 PNG. 오른쪽 아래 서명은 assets/usannote-watermark.js 의 stamp(S28)
   나오지 않는 곳  ?clean=1 촬영 화면 · 60초 미리보기 · 다른 쪽에 끼워 넣은 화면

   붙이는 법   지도 html 의 usn-shell.js 바로 앞  <script src="assets/shell/usn-scene-share.js?v=1.0"></script>
   API         USN_SCENE_SHARE.open(누른 단추) · close() · scene() → {no,total,title,work,year,url} · qr(글) → [[0|1…]…] */
(function (root, make) {
  var qr = make();
  if (typeof module === 'object' && module.exports) { module.exports = { qr: qr }; return; }
  if (!root.USN_SCENE_SHARE) root.USN_SCENE_SHARE = { version: '1.0', qr: qr };
})(typeof window === 'object' ? window : this, function () {
'use strict';
/* ═ QR ═  오류 정정 M 의 표: [블록마다 정정 바이트, 블록 수] · 버전 1~10 */
var EC = [0, [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5]];
var ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
function raw(v) { var r = (16 * v + 128) * v + 64, n; if (v >= 2) { n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }   /* 자료가 들어갈 칸 수 */
function room(v) { return Math.floor(raw(v) / 8) - EC[v][0] * EC[v][1]; }
function mul(x, y) { for (var z = 0, i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; }
function gen(n) { var r = [], i, j, k = 1; for (i = 0; i < n; i++) r.push(i === n - 1 ? 1 : 0); for (i = 0; i < n; i++) { for (j = 0; j < n; j++) { r[j] = mul(r[j], k); if (j + 1 < n) r[j] ^= r[j + 1]; } k = mul(k, 2); } return r; }
function rest(data, g) { var r = g.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); g.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }

return function (text) {
  var bytes = [].map.call(unescape(encodeURIComponent(text)), function (c) { return c.charCodeAt(0); }), v = 1, lb;
  for (; v <= 10; v++) { lb = v < 10 ? 8 : 16; if (4 + lb + bytes.length * 8 <= room(v) * 8) break; }
  if (v > 10) throw new Error('QR: too long');
  /* 비트 → 바이트 */
  var bits = [], cap = room(v) * 8, i, j, k;
  function put(x, n) { for (var q = n - 1; q >= 0; q--) bits.push(x >>> q & 1); }
  put(4, 4); put(bytes.length, lb); bytes.forEach(function (b) { put(b, 8); }); put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (i = 0xEC; bits.length < cap; i ^= 0xEC ^ 0x11) put(i, 8);
  var data = []; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  /* 블록으로 나누고 정정 바이트를 붙여 번갈아 담는다 */
  var ec = EC[v][0], nb = EC[v][1], total = Math.floor(raw(v) / 8), short = nb - total % nb, len = Math.floor(total / nb), g = gen(ec), blocks = [], at = 0, out = [];
  for (i = 0; i < nb; i++) { var d = data.slice(at, at + len - ec + (i < short ? 0 : 1)); at += d.length; var e = rest(d, g); if (i < short) d.push(-1); blocks.push(d.concat(e)); }
  for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (b) { if (b[i] >= 0) out.push(b[i]); });
  /* 바탕 무늬 */
  var n = v * 4 + 17, M = [], F = [];
  for (i = 0; i < n; i++) { M.push([]); F.push([]); for (j = 0; j < n; j++) { M[i].push(0); F[i].push(false); } }
  function set(x, y, on) { M[y][x] = on ? 1 : 0; F[y][x] = true; }
  for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var r = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, r !== 2 && r !== 4); } });
  var A = ALIGN[v], last = A.length - 1;
  A.forEach(function (ax, p) { A.forEach(function (ay, q) { if (p === 0 && q === 0 || p === 0 && q === last || p === last && q === 0) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
  function format(mask) {   /* M 의 표시값은 0 */
    var r = mask, q, b; for (q = 0; q < 10; q++) r = r << 1 ^ (r >>> 9) * 0x537; b = (mask << 10 | r) ^ 0x5412;
    function bit(t) { return b >>> t & 1; }
    for (q = 0; q <= 5; q++) set(8, q, bit(q)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (q = 9; q < 15; q++) set(14 - q, 8, bit(q));
    for (q = 0; q < 8; q++) set(n - 1 - q, 8, bit(q)); for (q = 8; q < 15; q++) set(8, n - 15 + q, bit(q)); set(8, n - 8, 1);
  }
  format(0);
  if (v >= 7) { var rr = v; for (i = 0; i < 12; i++) rr = rr << 1 ^ (rr >>> 11) * 0x1F25; var vb = v << 12 | rr; for (i = 0; i < 18; i++) { var a = n - 11 + i % 3, b2 = Math.floor(i / 3); set(a, b2, vb >>> i & 1); set(b2, a, vb >>> i & 1); } }
  /* 자료 칸: 오른쪽 아래에서 두 줄씩 오르내린다 */
  for (i = 0, k = n - 1; k >= 1; k -= 2) { if (k === 6) k = 5; for (var t = 0; t < n; t++) for (j = 0; j < 2; j++) { var x = k - j, y = (k + 1 & 2) === 0 ? n - 1 - t : t; if (!F[y][x] && i < out.length * 8) { M[y][x] = out[i >>> 3] >>> 7 - (i & 7) & 1; i++; } } }
  var MASK = [function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; }, function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
  function flip(m) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!F[y][x] && MASK[m](x, y) === 0) M[y][x] ^= 1; }
  function score() {
    var s = 0, dark = 0, y, x, q, L;
    function line(get) {
      for (var run = 1, str = '' + get(0), c = 1; c < n; c++) { str += get(c); if (get(c) === get(c - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
      for (q = 0; q + 11 <= n; q++) { L = str.substr(q, 11); if (L === '10111010000' || L === '00001011101') s += 40; }
    }
    for (y = 0; y < n; y++) { line(function (c) { return M[y][c]; }); line(function (c) { return M[c][y]; }); }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { dark += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) s += 3; }
    return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  var best = 0, low = Infinity; for (i = 0; i < 8; i++) { format(i); flip(i); var sc = score(); if (sc < low) { low = sc; best = i; } flip(i); }
  format(best); flip(best); return M;
};
});

/* ═ 화면 ═ */
if (typeof window === 'object') (function (w, d) {
'use strict';
var api = w.USN_SCENE_SHARE; if (!api || api.open) return;
var R = d.documentElement, HERE = d.currentScript && d.currentScript.src || location.origin + '/assets/shell/usn-scene-share.js';
var off = /[?&](clean=(1|true|yes)|preview=60|wm=1)(&|$)/i.test(location.search); try { off = off || w.self !== w.top; } catch (e) { off = true; }
if (off) { delete w.USN_SCENE_SHARE; return; }

var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
var TX = {
  head:  ['이 장면 공유', 'Share this scene', 'この場面を共有', '分享這個場景', '分享这个场景'],
  scene: ['장면 {n}', 'Scene {n}', '場面 {n}', '場景 {n}', '场景 {n}'],
  scan:  ['휴대폰 카메라로 비추면 이 장면이 바로 열립니다', 'Scan with a phone camera to open this scene', 'スマホのカメラで読み取ると、この場面が開きます', '用手機相機掃描，即可開啟這個場景', '用手机相机扫描，即可打开这个场景'],
  send:  ['공유하기', 'Share', '共有する', '分享', '分享'],
  copy:  ['링크 복사', 'Copy link', 'リンクをコピー', '複製連結', '复制链接'],
  save:  ['QR 이미지 저장', 'Save QR image', 'QR画像を保存', '儲存 QR 圖片', '保存 QR 图片'],
  close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  done:  ['링크가 복사되었습니다', 'Link copied', 'リンクをコピーしました', '已複製連結', '已复制链接'],
  no:    ['복사하지 못했습니다. 주소를 길게 눌러 복사해 주세요', 'Could not copy. Press and hold the address to copy it', 'コピーできませんでした。アドレスを長押ししてください', '無法複製，請長按網址複製', '无法复制，请长按网址复制'],
  saved: ['QR 이미지를 저장했습니다', 'QR image saved', 'QR画像を保存しました', '已儲存 QR 圖片', '已保存 QR 图片'],
  fail:  ['이미지를 만들지 못했습니다', 'Could not create the image', '画像を作成できませんでした', '無法產生圖片', '无法生成图片'],
  qr:    ['이 장면으로 가는 QR 코드', 'QR code for this scene', 'この場面のQRコード', '此場景的 QR 碼', '此场景的 QR 码']
};
function li() { var v = (R.getAttribute('lang') || 'ko').toLowerCase(), i; if (/^zh/.test(v)) return /tw|hk|hant/.test(v) ? 3 : 4; i = LANGS.indexOf(v.split('-')[0]); return i < 0 ? 0 : i; }
function T(k, n) { return TX[k][li()].replace('{n}', n); }
function plain(h) { var e = d.createElement('div'); e.innerHTML = String(h == null ? '' : h); return e.textContent.replace(/\s+/g, ' ').trim(); }

/* 지금 장면 */
function scene() {
  var i = -1, s = {}, c = d.querySelector('link[rel="canonical"]'), L = LANGS[li()], t = d.getElementById('pageTitle');
  try { i = w.ROME.cur(); s = w.ROME.scene(i, L, true) || {}; } catch (e) {}
  return { no: i + 1, total: w.ROME && w.ROME.SCENES ? w.ROME.SCENES.length : 0, title: plain(s.title), year: plain(s.tagYear || s.year), work: t && plain(t.textContent) || plain(d.title.split(/\s+[—|]\s+/)[0]),
    url: (c ? c.href : 'https://usannote.com' + location.pathname) + '?' + (i >= 0 ? 'scene=' + (i + 1) + '&' : '') + 'lang=' + L };
}

/* ── 모양 ──  페이지의 CSS 와 섞이지 않게 섀도 DOM 안에 그린다. 색은 공용 셸이 <html> 에 넣는 장르 색(--usn-…) */
var SV = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">';
var IC = { share: SV + '<circle cx="17" cy="5.800" r="2.400"/><circle cx="6.500" cy="12" r="2.400"/><circle cx="17" cy="18.200" r="2.400"/><path d="M8.600 10.800l6.300-3.750M8.600 13.200l6.300 3.750"/></svg>', x: SV + '<path d="M6 6l12 12M18 6L6 18"/></svg>', copy: SV + '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-4h-11v11h4"/></svg>', save: SV + '<path d="M12 4v11M7.500 10.800L12 15.300l4.500-4.500M5 19.500h14"/></svg>' };
var FONT = 'font-family:"Pretendard Variable",Pretendard,system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans JP","Noto Sans TC","Noto Sans SC",sans-serif;', EDGE = 'var(--usn-cat,#7c97b6)', FILL = 'background:var(--usn-panel,#1b2c42);background:color-mix(in srgb,var(--usn-cat,#56779B) 60%,#0E1B2B);';
var ICO = 'svg{display:block;flex:none;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}';
var CSS = '<style>*{box-sizing:border-box;margin:0}[hidden]{display:none!important}' + ICO +
  'dialog{position:fixed;inset:auto;left:var(--x,50%);top:var(--y,50%);width:min(340px,calc(var(--W) - 24px));max-width:none;max-height:calc(var(--H) - 24px);overflow:auto;overscroll-behavior:contain;padding:14px;border:1px solid var(--usn-edge,rgba(124,151,182,.5));border-radius:16px;background:var(--usn-panel-s,#14253a);color:#FBF7EE;color-scheme:dark;box-shadow:0 18px 48px rgba(0,0,0,.55);' + FONT + 'font-size:14px;line-height:1.5;text-align:left;word-break:keep-all;overflow-wrap:anywhere;-webkit-text-size-adjust:100%}' +
  'dialog::backdrop{background:rgba(3,7,14,.5)}dialog:lang(ja),dialog:lang(zh){word-break:normal}' +
  '.turn{left:50%;top:50%;transform:translate(-50%,-50%) rotate(90deg)}.turn.ccw{transform:translate(-50%,-50%) rotate(-90deg)}' +
  'button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:active{opacity:.78}' +
  '.h{display:flex;align-items:center;gap:8px;min-height:32px}.h>svg{color:var(--usn-accent,#F4C95D)}h2{flex:1;font-size:16px;font-weight:700;line-height:1.3;outline:0}.x{display:grid;place-items:center;width:44px;height:44px;margin:-8px -10px -8px 0;padding:0;border:0;border-radius:12px;background:none;color:#C9CCD3}' +
  '.s{margin-top:8px;padding:8px 10px;border-left:3px solid ' + EDGE + ';border-radius:4px 8px 8px 4px;background:var(--usn-panel-2,rgba(255,255,255,.06));font-size:13px;line-height:1.45}.s b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-weight:600}.s span{display:block;color:#C9CCD3}' +
  '.q{width:184px;height:184px;margin:12px auto 0;border-radius:12px;background:#fff;overflow:hidden}.q svg{width:100%;height:100%;fill:#0E1B2B;stroke:none;shape-rendering:crispEdges}.c{margin-top:8px;text-align:center;font-size:12.5px;line-height:1.45;color:#C9CCD3}' +
  '.u{margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(0,0,0,.25);font-size:12.5px;line-height:1.4;word-break:break-all;-webkit-user-select:all;user-select:all}' +
  '.g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.g button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:5px 8px;border:1px solid var(--usn-edge,rgba(124,151,182,.5));border-radius:12px;background:none;font-size:13.5px;font-weight:600;line-height:1.25}.g .pri{grid-column:1/-1;border-color:' + EDGE + ';' + FILL + 'color:#fff;font-weight:700}' +
  '.n{min-height:20px;margin-top:6px;text-align:center;font-size:13px;line-height:1.5;color:var(--usn-accent,#F4C95D)}' +
  ':focus-visible{outline:2px solid var(--usn-accent,#F4C95D);outline-offset:2px}h2:focus-visible{outline:0}@media(hover:hover){.g button:hover,.x:hover{filter:brightness(1.16)}}' +
  /* 낮은 화면(가로로 누운 폰): 왼쪽 QR, 오른쪽 주소와 단추 */
  '.low{width:min(620px,calc(var(--W) - 24px));padding:10px 14px}.low .w{display:grid;grid-template-columns:200px 1fr;gap:0 16px;align-items:center}.low .q{width:168px;height:168px;margin-top:6px}' +
  '@media(prefers-reduced-motion:no-preference){dialog[open]{animation:i .2s ease}@keyframes i{from{opacity:0}}}@media print{dialog{display:none}}</style>';
var HTML = '<dialog aria-labelledby="t"><div class="h">' + IC.share + '<h2 id="t" tabindex="-1" autofocus></h2><button type="button" class="x" data-usn-close>' + IC.x + '</button></div><div class="w"><div><div class="q" role="img"></div><p class="c"></p></div><div><p class="s"><b></b><span></span></p><p class="u"></p><div class="g"><button type="button" class="pri" data-k="send">' + IC.share + '<span></span></button><button type="button" data-k="copy">' + IC.copy + '<span></span></button><button type="button" data-k="save">' + IC.save + '<span></span></button></div><p class="n" role="status"></p></div></div></dialog>';
var STOP = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup', 'keypress', 'click', 'dblclick', 'contextmenu'];
function quiet(e) { STOP.forEach(function (k) { e.addEventListener(k, function (v) { v.stopPropagation(); }, { passive: true }); }); }   /* 뒤의 지도가 끌리거나 단축키가 눌리지 않게 */

var host = null, S = null, dlg = null, C = null, from = null;
function f(q) { return S.querySelector(q); }
function build() {
  host = d.createElement('div'); host.id = 'usnSceneShare'; host.style.cssText = 'position:static;display:contents'; S = host.attachShadow({ mode: 'open' }); S.innerHTML = CSS + HTML; R.appendChild(host); quiet(host); dlg = f('dialog');
  f('.x').addEventListener('click', close); dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  dlg.addEventListener('click', function (e) { if (e.target !== dlg) return; var r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); });
  f('[data-k="send"]').addEventListener('click', function () { tap('sheet'); try { navigator.share({ title: C.title ? C.title + ' — ' + C.work : C.work, url: C.url }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); } catch (e) { copy(); } });
  f('[data-k="copy"]').addEventListener('click', function () { tap('link'); copy(); });
  f('[data-k="save"]').addEventListener('click', function () { tap('qr'); save(); });
  w.addEventListener('resize', seat);
}
/* 이미 있는 이용 기록(assets/usannote-analytics.js)의 '공유 버튼을 눌렀다' 로만 센다 */
function tap(ch) { try { if (w.USANAnalytics && w.USANAnalytics.track) w.USANAnalytics.track('share_click', { channel: 'scene-' + ch }); } catch (e) {} }
function say(k) { f('.n').textContent = k ? T(k) : ''; }
function copy() {
  function old() { var a = d.createElement('textarea'), ok = false; a.value = C.url; a.readOnly = true; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; dlg.appendChild(a); a.select(); try { ok = d.execCommand('copy'); } catch (e) {} a.remove(); say(ok ? 'done' : 'no'); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(C.url).then(function () { say('done'); }, old); else old();
}
function path(m, q) { var s = ''; m.forEach(function (r, y) { for (var x = 0, a; x < r.length; x++) if (r[x]) { a = x; while (r[x + 1]) x++; s += 'M' + (a + q) + ' ' + (y + q) + 'h' + (x - a + 1) + 'v1h-' + (x - a + 1) + 'z'; } }); return s; }

/* 자리: 좁은 화면은 아래쪽 가운데, 넓은 화면은 한가운데. 지도를 옆으로 돌려 보는 동안에는 창도 같이 돈다 */
function seat() {
  if (!dlg || !dlg.open) return;
  var t = R.classList.contains('ux-land'), W = t ? innerHeight : innerWidth, H = t ? innerWidth : innerHeight, s = dlg.style;
  dlg.className = (t ? 'turn' + (R.classList.contains('land-ccw') ? ' ccw' : '') : '') + (H < 600 && W >= 560 ? ' low' : ''); s.setProperty('--W', W + 'px'); s.setProperty('--H', H + 'px'); if (t) return;
  s.setProperty('--x', Math.round((W - dlg.offsetWidth) / 2) + 'px'); s.setProperty('--y', Math.round(Math.max(8, W < 760 && H >= 600 ? H - dlg.offsetHeight - 12 : (H - dlg.offsetHeight) / 2)) + 'px');
}
function open(by) {
  if (!dlg) build(); if (dlg.open) return;
  C = scene(); from = by && by.focus ? by : null; var m = api.qr(C.url), n = m.length + 8;
  dlg.lang = LANGS[li()]; f('h2').textContent = T('head'); f('.x').setAttribute('aria-label', T('close')); f('.c').textContent = T('scan'); f('.u').textContent = C.url.replace(/^https:\/\//, ''); f('.q').setAttribute('aria-label', T('qr'));
  f('.s b').textContent = C.title || C.work; f('.s span').textContent = [C.title ? C.work : '', C.no ? T('scene', C.no + '/' + C.total) : '', C.year].filter(Boolean).join(' · ');
  f('.q').innerHTML = '<svg viewBox="0 0 ' + n + ' ' + n + '" aria-hidden="true"><path d="' + path(m, 4) + '"/></svg>';
  ['send', 'copy', 'save'].forEach(function (k) { f('[data-k="' + k + '"] span').textContent = T(k); }); f('[data-k="send"]').hidden = !navigator.share; say('');
  dlg.showModal(); host.setAttribute('open', ''); seat(); dlg.scrollTop = 0;
}
function close() { if (!dlg || !dlg.open) return; dlg.close(); host.removeAttribute('open'); if (from && from.isConnected) from.focus({ preventScroll: true }); }
if (w.USN_BACK) w.USN_BACK.add({ id: 'scene-share', sel: '#usnSceneShare[open]', on: function () { return true; }, close: close });

/* ── QR 그림 저장 ── */
function need(u, ok) { return ok() ? Promise.resolve() : new Promise(function (y, n) { var s = d.createElement('script'); s.src = new URL(u, HERE).href; s.onload = y; s.onerror = function () { s.remove(); n(new Error(u)); }; d.head.appendChild(s); }); }
function wrap(g, t, max, lines) {
  var cjk = li() !== 1 && li() !== 0, parts = cjk ? t.split('') : t.split(/(?<= )/), out = [], cur = '';
  parts.forEach(function (p) { if (cur && g.measureText((cur + p).trim()).width > max) { out.push(cur.trim()); cur = p; } else cur += p; }); if (cur.trim()) out.push(cur.trim());
  if (out.length > lines) { out.length = lines; var l = out[lines - 1]; while (l && g.measureText(l + '…').width > max) l = l.slice(0, -1); out[lines - 1] = l.trim() + '…'; }
  return out;
}
function save() {
  var c = C, face = '"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans JP","Noto Sans TC","Noto Sans SC",sans-serif', b = f('[data-k="save"]'); b.disabled = true;
  need('../usannote-watermark.js?v=1.2', function () { return !!w.UsanWatermark; }).then(function () { return w.UsanWatermark.ready(); }).then(function () {
    var W = 1080, H = 1350, cv = d.createElement('canvas'), g, m = api.qr(c.url), k = Math.floor(700 / (m.length + 8)), z = k * (m.length + 8), x = Math.round((W - z) / 2), y = 372, tone = w.UsanWatermark.color(); cv.width = W; cv.height = H; g = cv.getContext('2d', { alpha: false });
    g.fillStyle = '#0E1B2B'; g.fillRect(0, 0, W, H); g.fillStyle = tone; g.fillRect(0, 0, W, 14); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#D3D7DE'; g.font = '600 34px ' + face; g.fillText(wrap(g, [c.title ? c.work : '', c.no ? T('scene', c.no + '/' + c.total) : ''].filter(Boolean).join(' · '), 960, 1)[0] || '', W / 2, 108);
    g.fillStyle = '#FBF7EE'; g.font = '800 52px ' + face; var t = wrap(g, c.title || c.work, 940, 2), ty = t.length > 1 ? 186 : 218; t.forEach(function (s, i) { g.fillText(s, W / 2, ty + i * 68); });
    g.fillStyle = '#F4C95D'; g.font = '700 34px ' + face; if (c.year) g.fillText(wrap(g, c.year, 960, 1)[0], W / 2, 328);
    g.fillStyle = '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, z, z, 28); else g.rect(x, y, z, z); g.fill();
    g.fillStyle = '#0E1B2B'; m.forEach(function (r, j) { r.forEach(function (v, i) { if (v) g.fillRect(x + (i + 4) * k, y + (j + 4) * k, k, k); }); });
    g.fillStyle = '#D3D7DE'; g.font = '500 30px ' + face; g.fillText(wrap(g, T('scan'), 960, 1)[0], W / 2, y + z + 66);
    w.UsanWatermark.stamp(g, tone, W - 48, H - 28, 32);
    return new Promise(function (y, n) { cv.toBlob(function (o) { o ? y(o) : n(new Error('blob')); }, 'image/png'); });
  }).then(function (o) {
    var a = d.createElement('a'), u = URL.createObjectURL(o); a.href = u; a.download = 'usannote-' + (location.pathname.split('/').pop() || 'map').replace(/\.html$/, '') + '-scene-' + c.no + '-qr.png'; S.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); say('saved');
  }).catch(function () { say('fail'); }).then(function () { b.disabled = false; });
}

/* ── 장면 설명 안의 단추 ──  엔진이 장면마다 글을 새로 쓰므로(core-v3.js 의 renderCard) 요약 아래, [AI로 더 묻기] 옆에 다시 넣는다 */
var pill = null;
function label() { if (!pill) return; var b = pill.shadowRoot.querySelector('button'), t = T('head'); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; pill.lang = LANGS[li()]; }
function make() {
  pill = d.createElement('span'); pill.className = 'usn-scsh'; var s = pill.attachShadow({ mode: 'open' });
  s.innerHTML = '<style>*{box-sizing:border-box}' + ICO + 'svg{width:16px;height:16px}button{position:relative;display:flex;align-items:center;gap:5px;height:30px;margin:0;padding:0 10px 0 8px;border:1px solid ' + EDGE + ';border-radius:10px;' + FILL + FONT + 'color:#fff;font-size:12px;font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}button::before{content:"";position:absolute;inset:-8px 0 -7px}button:active{opacity:.78}button:focus-visible{outline:2px solid var(--usn-accent,#F4C95D);outline-offset:2px}@media(hover:hover){button:hover{filter:brightness(1.16)}}@media print{:host{display:none}}</style><button type="button" aria-haspopup="dialog">' + IC.share + '<span></span></button>';
  quiet(pill); pill.focus = function (o) { s.querySelector('button').focus(o); }; s.querySelector('button').addEventListener('click', function () { open(pill); }); label();
}
function hang(n) {
  var c = d.getElementById('card'); if (!c) { if (n < 240) setTimeout(hang, 250, n + 1); return; }
  var st = d.createElement('style'); st.textContent = '#card .usn-scrow{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}#card .usn-scrow>*{display:block!important;width:max-content;max-width:100%;margin:0!important}'; d.head.appendChild(st); make();
  var bar = d.createElement('div'); bar.className = 'usn-scrow'; bar.appendChild(pill);
  function add() { var l = c.querySelector('.lede'), a = c.querySelector('.usn-askp'); if (!l) return; if (!c.contains(bar)) l.after(bar); if (a && a.parentNode !== bar) bar.insertBefore(a, pill); }
  add(); new MutationObserver(add).observe(c, { childList: true, subtree: true });
}
new MutationObserver(label).observe(R, { attributes: true, attributeFilter: ['lang'] });
hang(0);
api.open = open; api.close = close; api.scene = scene; api.isOpen = function () { return !!(dlg && dlg.open); };
})(window, document);
