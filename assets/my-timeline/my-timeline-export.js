/* 나만의 커스텀 연표 v2.0 — 저장 · 인쇄 미리보기 팝업. my-timeline.js 가 필요할 때 불러온다
   모양    리스트형(A4, 여러 쪽) · A3 포스터형(한 장: 연대 축 × 장르 레인). 각각 세로 · 가로
   배경    아이보리(기본) · 우산노트 6색의 라이트/다크. 색은 assets/theme-map.json 의 color(라이트는 옅게) · band(다크)에서 셈한다. 이 파일에는 아이보리만 적는다
   그리기  쪽마다 '그릴 것 목록'을 한 번 만들고, 미리보기와 인쇄는 SVG 로, PNG 는 캔버스로 같은 목록을 그린다. 그래서 셋이 늘 같다. 길이 단위는 1/4 mm
   서명    오른쪽 아래 한 줄 우산(고른 배경 색, 아이보리는 가장 많은 장르 색)과 연회색 usannote.com. 안쪽은 색 60%, 다크 배경에서는 선 #D3D7DE 55% · 글씨 50%(공용 서명과 같은 값), 밝은 종이에서는 그 회색이 보이지 않아 한 단계 짙은 회색을 쓴다. 우산 도형은 assets/shell/usn-shell.js 의 MARK 와 같다 */
(function () {
  'use strict';
  var D = document, W = window, NS = 'http://www.w3.org/2000/svg';
  if (W.UsanTimelineExport) return;
  var IVORY = '#F7F4EE', INK = '#16212F', GRAY = '#D3D7DE', URL0 = D.currentScript && D.currentScript.src || location.href;
  var MARK = ['M32 20c10 0 18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0c0-10 8-18 18-18zM32 20v-2.8', 'M32 38v11a4.5 4.5 0 0 1-9 0'];
  var ORDER = ['world_history', 'war', 'religion_civ', 'science_space', 'nature_earth', 'economy'];
  var T = {
    ko: { title: '미리보기', list: '리스트형', post: 'A3 포스터형', shape: '모양', dir: '방향', ver: '세로', hor: '가로', bg: '배경색', tone: '톤', light: '라이트', dark: '다크', png: 'PNG 이미지 저장', pdf: 'PDF / 인쇄', prev: '이전 쪽', next: '다음 쪽', zoom: '눌러서 확대', work: '만드는 중입니다.', saved: '이미지를 저장했습니다.', hold: '그림을 길게 눌러 저장해 주세요.', fail: '이미지를 만들지 못했습니다. PDF / 인쇄를 이용해 주세요.', page: function (a, b) { return 'PNG 저장 (' + a + '/' + b + '쪽)'; }, more: function (n) { return '외 ' + n + '개'; }, left: function (n) { return '한 장에 다 들어가지 않아 사건 ' + n + '개는 개수로만 적었습니다.'; }, n: ['아이보리', '세계사 네이비', '전쟁사 버건디', '종교·문명 퍼플', '과학·우주 틸', '자연·지구 그린', '경제·명작관 골드'], yr: function (y) { return (y < 0 ? '기원전 ' : '') + Math.abs(y) + '년'; } },
    en: { title: 'Preview', list: 'List', post: 'A3 poster', shape: 'Layout', dir: 'Orientation', ver: 'Portrait', hor: 'Landscape', bg: 'Background', tone: 'Tone', light: 'Light', dark: 'Dark', png: 'Save PNG image', pdf: 'PDF / Print', prev: 'Previous page', next: 'Next page', zoom: 'Tap to zoom', work: 'Preparing your image.', saved: 'Image saved.', hold: 'Press and hold the picture to save it.', fail: 'The image could not be made. Please use PDF / Print.', page: function (a, b) { return 'Save PNG (page ' + a + '/' + b + ')'; }, more: function (n) { return '+' + n + ' more'; }, left: function (n) { return n === 1 ? '1 event did not fit on one sheet and is shown only as a count.' : n + ' events did not fit on one sheet and are shown only as counts.'; }, n: ['Ivory', 'World history navy', 'War burgundy', 'Religion & civilization purple', 'Science & space teal', 'Nature & Earth green', 'Economy & masterworks gold'], yr: function (y) { return Math.abs(y) + (y < 0 ? ' BC' : ''); } },
    ja: { title: 'プレビュー', list: 'リスト型', post: 'A3ポスター型', shape: '形', dir: '向き', ver: '縦', hor: '横', bg: '背景色', tone: 'トーン', light: 'ライト', dark: 'ダーク', png: 'PNG画像を保存', pdf: 'PDF / 印刷', prev: '前のページ', next: '次のページ', zoom: 'タップで拡大', work: '作成しています。', saved: '画像を保存しました。', hold: '画像を長押しして保存してください。', fail: '画像を作成できませんでした。PDF / 印刷をご利用ください。', page: function (a, b) { return 'PNGを保存（' + a + '/' + b + 'ページ）'; }, more: function (n) { return 'ほか' + n + '件'; }, left: function (n) { return '1枚に収まらない' + n + '件は件数だけを示しています。'; }, n: ['アイボリー', '世界史ネイビー', '戦争史バーガンディ', '宗教・文明パープル', '科学・宇宙ティール', '自然・地球グリーン', '経済・名作館ゴールド'], yr: function (y) { return (y < 0 ? '紀元前' : '') + Math.abs(y) + '年'; } },
    'zh-TW': { title: '預覽', list: '清單版', post: 'A3海報版', shape: '版型', dir: '方向', ver: '直向', hor: '橫向', bg: '背景色', tone: '色調', light: '淺色', dark: '深色', png: '儲存PNG圖片', pdf: 'PDF / 列印', prev: '上一頁', next: '下一頁', zoom: '點按放大', work: '製作中。', saved: '已儲存圖片。', hold: '請長按圖片儲存。', fail: '無法製作圖片，請改用PDF / 列印。', page: function (a, b) { return '儲存PNG（第' + a + '/' + b + '頁）'; }, more: function (n) { return '另有 ' + n + ' 個'; }, left: function (n) { return '一張放不下的 ' + n + ' 個事件僅標示數量。'; }, n: ['象牙白', '世界史海軍藍', '戰爭史酒紅', '宗教・文明紫', '科學・宇宙藍綠', '自然・地球綠', '經濟・名作館金'], yr: function (y) { return (y < 0 ? '西元前' : '') + Math.abs(y) + '年'; } },
    'zh-CN': { title: '预览', list: '列表版', post: 'A3海报版', shape: '版式', dir: '方向', ver: '纵向', hor: '横向', bg: '背景色', tone: '色调', light: '浅色', dark: '深色', png: '保存PNG图片', pdf: 'PDF / 打印', prev: '上一页', next: '下一页', zoom: '点按放大', work: '正在生成。', saved: '已保存图片。', hold: '请长按图片保存。', fail: '无法生成图片，请改用PDF / 打印。', page: function (a, b) { return '保存PNG（第' + a + '/' + b + '页）'; }, more: function (n) { return '另有 ' + n + ' 个'; }, left: function (n) { return '一张放不下的 ' + n + ' 个事件仅标示数量。'; }, n: ['象牙白', '世界史海军蓝', '战争史酒红', '宗教、文明紫', '科学、宇宙蓝绿', '自然、地球绿', '经济、名作馆金'], yr: function (y) { return (y < 0 ? '公元前' : '') + Math.abs(y) + '年'; } }
  };

  /* ── 색 ── */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(c) { return '#' + c.map(function (x) { x = Math.max(0, Math.min(255, Math.round(x))); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function mix(a, b, k) { a = rgb(a); b = rgb(b); return hex(a.map(function (x, i) { return x * k + b[i] * (1 - k); })); }
  function lum(h) { var v = rgb(h).map(function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function ratio(a, b) { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
  function clear(c, bg, min) { var to = lum(bg) > .3 ? '#000000' : '#FFFFFF', k = 1, r = c; while (ratio(r, bg) < min && k > 0) { k -= .04; r = mix(c, to, k); } return r; }   /* 바탕에서 읽히도록 밝기만 옮긴다 */
  var map = null;
  function needMap() { return map ? Promise.resolve() : fetch(new URL('../theme-map.json?v=8', URL0).href).then(function (r) { return r.json(); }).then(function (j) { map = j; }); }
  function skin() {
    var m = /^(.*)-([ld])$/.exec(set.b), c = m && map && map.categories[m[1]], dk = !!c && m[2] === 'd', bg = !c ? IVORY : dk ? c.band : mix(c.color, '#FFFFFF', .16), top = '', best = 0;
    C.genres.forEach(function (g) { var n = C.ev.filter(function (e) { return e.g === g.k; }).length; if (n > best) { best = n; top = g.color; } });
    var mark = c ? c.color : top, ink = dk ? '#F5F1E8' : INK;
    return { bg: bg, dark: dk, ink: ink, sub: mix(ink, bg, dk ? .74 : .72), line: mix(ink, bg, .16), mark: mark, bar: dk ? mix(c.color, bg, .7) : c ? mix(c.color, '#0B1522', .62) : '#14304F', card: dk ? mix('#FFFFFF', bg, .05) : mix('#FFFFFF', bg, .72), sign: dk ? mix(GRAY, bg, .5) : mix('#7A818C', bg, .62), edge: dk ? mix(GRAY, bg, .55) : mark };
  }

  /* ── 글자 재기와 줄 나누기 ── */
  var pen = D.createElement('canvas').getContext('2d'), fam = 'sans-serif', memo = {};
  function wide(s, size, w) { var k = w + s, v = memo[k]; if (v == null) { pen.font = w + ' 100px ' + fam; v = memo[k] = pen.measureText(s).width / 100; } return v * size; }
  var CJ = '\\u3040-\\u30ff\\u3400-\\u9fff', OPEN = '「『（《(\\[“', SHUT = '、。，．・：；！？」』）》)\\]”ー—–';
  var RX = new RegExp('\\s+|[' + OPEN + ']*(?:[' + CJ + ']|[^\\s' + CJ + OPEN + SHUT + ']+|[' + SHUT + '])[' + SHUT + ']*|.', 'gu');
  function cut(s) { return s.match(C.lang === 'ja' || C.lang.charAt(0) === 'z' ? RX : /\s+|\S+/gu) || []; }
  /* in0 = 첫 줄 앞에 비워 둘 너비(연도 자리), max = 줄 수 한도 */
  function wrap(s, size, w, room, in0, max) {
    var out = [], line = '', free = room - (in0 || 0), a = cut(s), i, j, p, chars;
    function push() { out.push(line.replace(/\s+$/, '')); line = ''; free = room; }
    for (i = 0; i < a.length; i++) {
      p = a[i]; if (!line && /^\s/.test(p)) continue;
      if (wide(line + p.replace(/\s+$/, ''), size, w) <= free) { line += p; continue; }
      if (line || (in0 && !out.length)) { push(); if (/^\s/.test(p)) continue; }
      if (wide(p, size, w) <= room) { line = p; continue; }
      for (chars = Array.from(p), j = 0; j < chars.length; j++) { if (line && wide(line + chars[j], size, w) > room) push(); line += chars[j]; }
    }
    if (line) push();
    if (max && out.length > max) { out = out.slice(0, max); var l = out[max - 1]; while (l && wide(l + '…', size, w) > room - (max === 1 ? in0 || 0 : 0)) l = Array.from(l).slice(0, -1).join(''); out[max - 1] = l.replace(/\s+$/, '') + '…'; }
    return out;
  }
  function fit(s, size, w, room, min) { while (size > min && wide(s, size, w) > room) size -= .5; return size; }

  /* ── 쪽 = 그릴 것 목록 ── */
  function Page(w, h, mm) { this.w = w; this.h = h; this.mm = mm; this.o = []; }
  Page.prototype = {
    box: function (x, y, w, h, c, r) { this.o.push({ k: 'r', x: x, y: y, w: w, h: h, c: c, r: r || 0 }); },
    dot: function (x, y, r, c, ring) { this.o.push({ k: 'c', x: x, y: y, r: r, c: c, ring: ring }); },
    say: function (x, y, s, size, w, c, at) { if (s !== '') this.o.push({ k: 't', x: x, y: y, s: String(s), z: size, w: w, c: c, at: at || 'start' }); },
    umb: function (x, y, k, s) { this.o.push({ k: 'u', x: x, y: y, s: k, c: s.mark, e: s.edge }); }
  };
  function ex(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function f(n) { return +n.toFixed(2); }
  function toSvg(p, name) {
    return '<svg xmlns="' + NS + '" viewBox="0 0 ' + p.w + ' ' + p.h + '" role="img" aria-label="' + ex(name) + '" lang="' + C.htmlLang + '" style="font-family:' + ex(fam) + '">' + p.o.map(function (o) {
      if (o.k === 'r') return '<rect x="' + f(o.x) + '" y="' + f(o.y) + '" width="' + f(o.w) + '" height="' + f(o.h) + '" fill="' + o.c + '"' + (o.r ? ' rx="' + o.r + '"' : '') + '/>';
      if (o.k === 'c') return '<circle cx="' + f(o.x) + '" cy="' + f(o.y) + '" r="' + f(o.r) + '" fill="' + o.c + '"' + (o.ring ? ' stroke="' + o.ring + '" stroke-width="2"' : '') + '/>';
      if (o.k === 't') return '<text x="' + f(o.x) + '" y="' + f(o.y) + '" font-size="' + f(o.z) + '" font-weight="' + o.w + '" fill="' + o.c + '"' + (o.at === 'start' ? '' : ' text-anchor="' + o.at + '"') + '>' + ex(o.s) + '</text>';
      return '<g class="mtx-umb" transform="translate(' + f(o.x) + ' ' + f(o.y) + ') scale(' + o.s + ')" stroke="' + o.e + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="' + MARK[0] + '" fill="' + o.c + '" fill-opacity=".6"/><path d="' + MARK[1] + '"/></g>';
    }).join('') + '</svg>';
  }
  function toCanvas(p, k) {
    var c = D.createElement('canvas'), g; c.width = Math.round(p.w * k); c.height = Math.round(p.h * k); g = c.getContext('2d'); if (!g) throw Error('canvas');
    g.scale(c.width / p.w, c.height / p.h);
    p.o.forEach(function (o) {
      g.fillStyle = o.c;
      if (o.k === 'r') { if (o.r && g.roundRect) { g.beginPath(); g.roundRect(o.x, o.y, o.w, o.h, o.r); g.fill(); } else g.fillRect(o.x, o.y, o.w, o.h); }
      else if (o.k === 'c') { g.beginPath(); g.arc(o.x, o.y, o.r, 0, 7); g.fill(); if (o.ring) { g.strokeStyle = o.ring; g.lineWidth = 2; g.stroke(); } }
      else if (o.k === 't') { g.font = o.w + ' ' + o.z + 'px ' + fam; g.textAlign = o.at === 'middle' ? 'center' : o.at === 'end' ? 'right' : 'left'; g.textBaseline = 'alphabetic'; g.fillText(o.s, o.x, o.y); }
      else { g.save(); g.translate(o.x, o.y); g.scale(o.s, o.s); g.fillStyle = o.c; g.strokeStyle = o.e; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; var a = new Path2D(MARK[0]); g.globalAlpha = .6; g.fill(a); g.globalAlpha = 1; g.stroke(a); g.stroke(new Path2D(MARK[1])); g.restore(); }
    });
    return c;
  }
  function sign(p, s, x, y, k) { var z = 15 * k, w = wide('usannote.com', z, 700); p.say(x, y, 'usannote.com', z, 700, s.sign, 'end'); p.umb(x - w - 50 * k * .74 - 5 * k, y - 49 * k * .62 - 2, .74 * k, s); }
  function span(a, b) { a = C.cen(a); b = C.cen(b); return a === b ? a : a + ' – ' + b; }
  function sum() { var e = C.ev; return span(e[0].c, e[e.length - 1].c) + ' · ' + C.sub; }
  function used() { return C.genres.filter(function (g) { return C.ev.some(function (e) { return e.g === g.k; }); }); }
  function legend(p, s, list, x, y, z) { var i, g, w; for (i = list.length - 1; i >= 0; i--) { g = list[i]; w = wide(g.name, z, 600); p.say(x, y, g.name, z, 600, s.sub, 'end'); p.dot(x - w - z * .65, y - z * .35, z * .34, shade(s, g.color)); x -= w + z * 2.1; } return x; }
  function shade(s, c) { return s.dark ? clear(c, s.bg, 3.2) : c; }

  /* 리스트형: A4. 가는 세로 선에 장르 색 점, 연도 · 제목 · 설명. 한 쪽에 들어가면 글자를 조금 줄여서라도 한 쪽으로 */
  function listPages(hor) {
    var s = skin(), PW = hor ? 1188 : 840, PH = hor ? 840 : 1188, M = 60, n = C.ev.length, cols = hor ? (n > 60 ? 3 : n > 3 ? 2 : 1) : n > 40 ? 2 : 1, GAP = 40, CW = (PW - M * 2 - GAP * (cols - 1)) / cols, foot = PH - 78;
    var ks = n > 40 ? [.84, .76] : [1, .93, .86, .8], k, lay, r;
    var ink = {}; C.genres.forEach(function (g) { ink[g.k] = { dot: shade(s, g.color), txt: clear(g.color, s.bg, 4.5) }; });
    function head(p) {
      p.box(0, 0, PW, PH, s.bg); var y = M + 24, z = 34;
      wrap(C.title, z, 800, PW - M * 2, 0, 2).forEach(function (l) { p.say(M, y, l, z, 800, s.ink); y += z * 1.28; });
      y -= 12; p.say(M, y, sum(), fit(sum(), 15, 500, PW - M * 2, 10), 500, s.sub);
      var g = used(), lw = g.reduce(function (a, b) { return a + wide(b.name, 14, 600) + 30; }, 0);
      if (lw + wide(sum(), 15, 500) + 24 < PW - M * 2) legend(p, s, g, PW - M, y, 14); else { y += 25; legend(p, s, g, M + lw - 20, y, 14); }
      y += 18; p.box(M, y, PW - M * 2, 1.4, s.line); y += 26;
      if (C.cmp) y = table(p, y) + 26;
      return y;
    }
    function table(p, y) {
      var m = C.cmp.m, RH = Math.min(24, (foot - y - 60) / (m.er.length + 2)), z = Math.min(13, RH * .58), x0 = M, w0 = (PW - M * 2) * .27, cw = (PW - M * 2 - w0) / C.genres.length;
      function line(name, vals, b, tint) { p.say(x0, y + RH * .66, name, fit(name, z, b, w0 - 8, 7), b, s.ink); vals.forEach(function (v, i) { var x = x0 + w0 + cw * i; if (tint && v) p.box(x + 1, y + 1, cw - 2, RH - 2, mix(C.genres[i].color, s.bg, .3), 3); p.say(x + cw / 2, y + RH * .66, v || '', fit(String(v || ''), z, b, cw - 6, 7), b, s.ink, 'middle'); }); y += RH; p.box(x0, y - .5, PW - M * 2, .8, s.line); }
      line(C.cmp.head, C.genres.map(function (g) { return g.name; }), 700);
      m.er.forEach(function (e) { line(e, C.genres.map(function (g) { return m.n[e + g.k] || 0; }), 600, true); });
      line(C.cmp.sum, C.genres.map(function (g) { return m.er.reduce(function (a, e) { return a + (m.n[e + g.k] || 0); }, 0); }), 800);
      return y;
    }
    function measure() {
      lay = C.ev.map(function (e) {
        var a = { e: e, w: wrap(e.w, 14 * k, 600, CW - 30), t: wrap(e.t, 20 * k, 700, CW - 30), n: e.n ? wrap(e.n, 14.5 * k, 400, CW - 30) : [] };
        a.h = a.w.length * 19 * k + a.t.length * 27 * k + (a.n.length ? 3 * k + a.n.length * 21.5 * k : 0) + 17 * k; return a;
      });
    }
    function put(p, a, x, y, tail) {
      var c = ink[a.e.g]; if (tail) p.box(x + 6, y + 19 * k, 1.6, a.h - 20 * k, s.line);
      p.dot(x + 6.8, y + 9 * k, 6.8, c.dot); y += 14 * k;
      a.w.forEach(function (l) { p.say(x + 30, y, l, 14 * k, 600, c.txt); y += 19 * k; }); y += 6 * k;
      a.t.forEach(function (l) { p.say(x + 30, y, l, 20 * k, 700, s.ink); y += 27 * k; }); y -= 1 * k;
      a.n.forEach(function (l) { p.say(x + 30, y, l, 14.5 * k, 400, s.sub); y += 21.5 * k; });
    }
    /* 단 높이 h 로 from 부터 한 쪽을 채우면 어디까지 들어가는지 */
    function fill(from, h) { var c, u, i = from, at = []; for (c = 0; c < cols; c++) { u = 0; while (i < n && (u === 0 || u + lay[i].h - 14 * k <= h)) { at.push([i, c, u]); u += lay[i].h; i++; } } return { to: i, at: at }; }
    function run() {
      var ps = [], from = 0, p, top, h, a, b, lo, hi, mid; measure();
      while (from < n || !ps.length) {
        p = new Page(PW, PH, hor ? [297, 210] : [210, 297]); if (ps.length) { p.box(0, 0, PW, PH, s.bg); top = M; } else top = head(p);
        h = foot - top; a = fill(from, h);
        if (a.to === n && cols > 1) { for (lo = 0, hi = h; hi - lo > 4;) { mid = (lo + hi) / 2; b = fill(from, mid); if (b.to === n) hi = mid; else lo = mid; } a = fill(from, hi); }   /* 마지막 쪽은 단 높이를 고르게 */
        a.at.forEach(function (q, j) { var nx = a.at[j + 1]; put(p, lay[q[0]], M + (CW + GAP) * q[1], top + q[2], nx && nx[1] === q[1]); });
        from = a.to; ps.push(p);
      }
      ps.forEach(function (q, i) { if (ps.length > 1) q.say(M, PH - 40, (i + 1) + ' / ' + ps.length, 13, 500, s.sub); sign(q, s, PW - M, PH - 40, 1); });
      return ps;
    }
    for (var i = 0; i < ks.length; i++) { k = ks[i]; r = run(); if (r.length === 1) return { pages: r, left: 0, bg: s.bg }; }
    k = n > 40 ? .84 : 1; return { pages: run(), left: 0, bg: s.bg };
  }

  /* A3 포스터형: 가로는 연대가 왼쪽에서 오른쪽(열), 장르가 줄. 세로는 연대가 위에서 아래(줄), 장르가 열 */
  function buckets(k) {
    /* 사건 수가 고르게, 되도록 세기 · 10년 경계에서 나뉘도록 */
    var e = C.ev, n = e.length, want = n / k, INF = 1e9, best = [], from = [], j, i, a, v;
    function y(i) { var q = e[i].y; return q < 0 ? Math.round(q) : Math.floor(q); }
    function pen0(i) { if (!i) return 0; if (y(i) === y(i - 1)) return INF; return e[i].c !== e[i - 1].c ? 0 : Math.floor(y(i) / 10) !== Math.floor(y(i - 1) / 10) ? .9 : 1.2; }
    for (j = 0; j <= k; j++) { best[j] = []; from[j] = []; for (i = 0; i <= n; i++) best[j][i] = j || i ? INF : 0; }
    for (j = 1; j <= k; j++) for (i = 1; i <= n; i++) for (a = 0; a < i; a++) { if (best[j - 1][a] >= INF || pen0(a) >= INF) continue; v = best[j - 1][a] + Math.pow((i - a - want) / want, 2) + pen0(a); if (v < best[j][i]) { best[j][i] = v; from[j][i] = a; } }
    if (best[k][n] >= INF) return null;
    var cutAt = [], list = [], same = []; for (j = k, i = n; j > 0; j--) { cutAt.unshift([from[j][i], i]); i = from[j][i]; }
    for (j = 1; j < k; j++) if (e[cutAt[j][0]].c === e[cutAt[j][0] - 1].c) same[j] = same[j - 1] = true;   /* 한 세기를 둘로 나눈 칸만 연도로 적는다 */
    cutAt.forEach(function (c, j) { var p = e.slice(c[0], c[1]), a = y(c[0]), b = y(c[1] - 1); list.push({ ev: p, name: same[j] && a > -3600 ? a === b ? X().yr(a) : X().yr(a) + ' – ' + X().yr(b) : span(p[0].c, p[p.length - 1].c) }); });
    return list;
  }
  function X() { return T[C.lang]; }
  function poster(hor) {
    var s = skin(), PW = hor ? 1680 : 1188, PH = hor ? 1188 : 1680, M = 46, gs = used(), n = C.ev.length, p = new Page(PW, PH, hor ? [420, 297] : [297, 420]), x = X();
    p.box(0, 0, PW, PH, s.bg);
    var y = M + 34, z = fit(C.title, 44, 800, PW - M * 2 - 70, 24), lw = gs.reduce(function (a, b) { return a + wide(b.name, 16, 600) + 34; }, 0);
    p.umb(M - 14, M - 20, 1.25, s); p.say(M + 62, y, C.title, z, 800, s.ink); y += 30;
    p.say(M + 62, y, sum(), fit(sum(), 17, 500, PW - M * 2 - 80 - lw, 11), 500, s.sub); legend(p, s, gs, PW - M, y, 16);
    y += 18; p.box(M, y, PW - M * 2, 3, s.bar); y += 14;
    var top = y, end = PH - M - 30, LAB = hor ? 84 : 118, G = 6, HEAD = hor ? 66 : 40, tint = {}, txt = {};
    gs.forEach(function (g) { tint[g.k] = mix(g.color, s.bg, s.dark ? .16 : .09); txt[g.k] = clear(g.color, tint[g.k], 4.6); });
    var bw = PW - M * 2 - LAB + G, room = end - top - HEAD, years = C.ev.reduce(function (a, e, i) { return a + (i && Math.floor(e.y) === Math.floor(C.ev[i - 1].y) ? 0 : 1); }, 0);
    /* 사건 한 줄 묶음: 연도(장르 색) + 제목, 자리가 있으면 설명 */
    function entry(e, size, w, note) {
      var yw = wide(e.w, size * .92, 800), own = yw > w * .5, in0 = own ? 0 : yw + size * .45;
      var a = { e: e, own: own, in0: in0, w: own ? wrap(e.w, size * .92, 800, w) : [e.w], t: wrap(e.t, size, 600, w, in0), n: note && e.n ? wrap(e.n, size * .84, 400, w) : [] };
      a.h = ((own ? a.w.length * 1.25 : 0) + a.t.length * 1.32 + (a.n.length ? a.n.length * 1.22 + .08 : 0) + (note ? .6 : .36)) * size; return a;
    }
    function plan(k, size, note) {
      var bs = B[k] || (B[k] = buckets(k)); if (!bs) return null;
      var cols = hor ? bs.length : gs.length, lines = hor ? gs.length : bs.length, ws = [], i, tot = 0;
      for (i = 0; i < cols; i++) { ws[i] = hor ? 1 : Math.max(.62, Math.min(1.9, Math.sqrt(C.ev.filter(function (e) { return e.g === gs[i].k; }).length / (n / cols)))); tot += ws[i]; }
      ws = ws.map(function (w) { return w / tot * bw; });
      var cell = [], need = [], all = 0, r, c, h;
      for (r = 0; r < lines; r++) { cell[r] = []; need[r] = hor ? 64 : 58; for (c = 0; c < cols; c++) { var b = bs[hor ? c : r], g = gs[hor ? r : c].k, list = b.ev.filter(function (e) { return e.g === g; }).map(function (e) { return entry(e, size, ws[c] - G - 20, note); }); h = list.reduce(function (a, q) { return a + q.h; }, 20); cell[r][c] = { g: g, l: list, h: h }; need[r] = Math.max(need[r], h + G); } all += need[r]; }
      return { bs: bs, ws: ws, cell: cell, need: need, all: all, size: size, note: note };
    }
    var B = {}, lim = Math.min(years, hor ? 7 : 8), low = Math.min(lim, n < 7 ? Math.min(n, 4) : hor ? 4 : 4), opt = [], best = null, i, k, q;
    for (k = low; k <= lim; k++) if (!(n < 24 && k > Math.max(low, 5))) opt.push(k);
    [[24, 1], [21, 1], [19, 1], [17, 1], [15.5, 1], [14, 1], [12.5, 1], [15, 0], [13.5, 0], [12, 0], [10.8, 0], [9.8, 0], [9, 0]].some(function (v) {
      if (n > 90 && v[1] || n > 260 && v[0] > 10) return false;
      opt.forEach(function (k) { q = plan(k, v[0], v[1]); if (q && q.all <= room && (!best || q.all > best.all)) best = q; }); return !!best;
    });
    var left = 0;
    if (!best) {
      opt.forEach(function (k) { q = plan(k, 9, 0); if (q && (!best || q.all < best.all)) best = q; });
      /* 그래도 넘치면 긴 줄부터 깎고, 들어가지 않는 사건은 '외 N개'로 적는다 */
      var lo = 0, hi = room; for (i = 0; i < 30; i++) { var mid = (lo + hi) / 2, t = best.need.reduce(function (a, v) { return a + Math.min(v, mid); }, 0); if (t > room) hi = mid; else lo = mid; }
      best.need = best.need.map(function (v) { return Math.min(v, lo); });
      best.cell.forEach(function (row, r) { row.forEach(function (c) {
        var cap = best.need[r] - G - 20, m = c.l.length, take, h, pick, j; if (c.h - 20 <= cap) return;
        for (take = m - 1; take > 0; take--) { for (pick = [], h = best.size * 1.5, j = 0; j < take; j++) { var w = c.l[Math.floor((j + .5) * m / take)]; pick.push(w); h += w.h; } if (h <= cap) break; }
        c.l = take > 0 ? pick : []; c.more = m - c.l.length; left += c.more;
      }); });
    }
    var extra = Math.max(0, room - best.need.reduce(function (a, v) { return a + v; }, 0)), sumN = best.need.reduce(function (a, v) { return a + v; }, 0), rh = best.need.map(function (v) { return v + extra * v / sumN; });
    var nameZ = hor ? best.bs.reduce(function (z, b, i) { return Math.min(z, fit(b.name, 16, 700, best.ws[i] - G - 46, 9)); }, 16) : 14;
    function band(bx, by, w, h, b, no, down) {   /* 연대 칸: 번호와 시기, 그 안의 축 위에 사건을 실제 연도 비례로 찍는다 */
      var a = b.ev[0].y, e = b.ev[b.ev.length - 1].y, on = clear('#FFFFFF', s.bar, 4.5), num = (no < 9 ? '0' : '') + (no + 1);
      p.box(bx, by, w, h, s.bar, 4);
      if (!down) { p.say(bx + 10, by + 24, num, 14, 800, mix('#F2C95E', on, .9)); p.say(bx + 36, by + 24, b.name, nameZ, 700, on); p.box(bx + 12, by + 46, w - 24, 1.5, mix(on, s.bar, .45)); }
      else { p.say(bx + 10, by + 24, num, 14, 800, mix('#F2C95E', on, .9)); wrap(b.name, 14, 700, w - 34, 0, 5).forEach(function (l, i) { p.say(bx + 10, by + 46 + i * 18, l, 14, 700, on); }); p.box(bx + w - 14, by + 12, 1.5, h - 24, mix(on, s.bar, .45)); }
      b.ev.forEach(function (v) { var r = e > a ? (v.y - a) / (e - a) : .5, c = clear(C.genres.filter(function (g) { return g.k === v.g; })[0].color, s.bar, 2.6); if (down) p.dot(bx + w - 13.25, by + 16 + (h - 32) * r, 4.2, c, s.bar); else p.dot(bx + 16 + (w - 32) * r, by + 46.75, 4.2, c, s.bar); });
    }
    function lane(bx, by, w, h, g) { p.box(bx, by, w, h, s.dark ? mix(g.color, s.bg, .8) : g.color, 4); var c = s.dark ? mix(g.color, s.bg, .8) : g.color, on = clear('#FFFFFF', c, 3), nz = fit(g.name, 20, 800, w - 12, 9), m = C.ev.filter(function (e) { return e.g === g.k; }).length; if (hor) { p.say(bx + w / 2, by + h / 2, g.name, nz, 800, on, 'middle'); p.say(bx + w / 2, by + h / 2 + 22, m, 14, 600, on, 'middle'); } else { p.say(bx + w / 2, by + 26, g.name + '  ' + m, fit(g.name + '  ' + m, 17, 800, w - 10, 9), 800, on, 'middle'); } }
    function put(c, bx, by, w, h) {
      var g = C.genres.filter(function (v) { return v.k === c.g; })[0], z = best.size, yy = by + 11; p.box(bx, by, w, h, tint[c.g], 3); p.box(bx, by, w, 2.4, shade(s, g.color));
      c.l.forEach(function (a) {
        var t0 = yy, i; yy += z;
        if (a.own) a.w.forEach(function (l) { p.say(bx + 10, yy, l, z * .92, 800, txt[c.g]); yy += z * 1.25; }); else p.say(bx + 10, yy, a.w[0], z * .92, 800, txt[c.g]);
        a.t.forEach(function (l, i) { p.say(bx + 10 + (i ? 0 : a.in0), yy, l, z, 600, s.ink); yy += z * 1.32; }); yy -= z * .1;
        a.n.forEach(function (l) { p.say(bx + 10, yy, l, z * .84, 400, s.sub); yy += z * 1.22; }); yy = t0 + a.h;
      });
      if (c.more) p.say(bx + 10, by + h - 8, x.more(c.more), z, 700, s.sub);
    }
    var cx, cy, r, c;
    for (cx = M + LAB, c = 0; c < best.ws.length; c++) { if (hor) band(cx, top, best.ws[c] - G, HEAD - G, best.bs[c], c); else lane(cx, top, best.ws[c] - G, HEAD - G, gs[c]); cx += best.ws[c]; }
    for (cy = top + HEAD, r = 0; r < rh.length; r++) {
      if (hor) lane(M, cy, LAB - G, rh[r] - G, gs[r]); else band(M, cy, LAB - G, rh[r] - G, best.bs[r], r, true);
      for (cx = M + LAB, c = 0; c < best.ws.length; c++) { put(best.cell[r][c], cx, cy, best.ws[c] - G, rh[r] - G); cx += best.ws[c]; }
      cy += rh[r];
    }
    sign(p, s, PW - M, PH - M + 12, 1.3);
    return { pages: [p], left: left, bg: s.bg };
  }

  /* ── 팝업 ── */
  var box = null, C = null, set = null, out = null, at = 0, seq = 0, css = null, urls = [], busy = false;
  function $(q) { return box.querySelector(q); }
  function hor() { return typeof set.h === 'boolean' ? set.h : set.p === 'a' ? true : C.hor; }
  function seg(name, label, list, cur) { return '<div class="mtl-seg" role="group" aria-label="' + ex(label) + '">' + list.map(function (a) { return '<button type="button" data-' + name + '="' + a[0] + '" aria-pressed="' + (a[0] === cur) + '"' + (a[2] ? ' aria-label="' + ex(a[1]) + '" title="' + ex(a[1]) + '"' : '') + '>' + (a[2] || ex(a[1])) + '</button>'; }).join('') + '</div>'; }
  function paper(h) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (h ? '<rect x="3.5" y="6.5" width="17" height="11" rx="1.8"/>' : '<rect x="6.5" y="3.5" width="11" height="17" rx="1.8"/>') + '</svg>'; }
  function frame() {
    var x = X();
    if (!box) { box = D.createElement('dialog'); box.id = 'mtx'; wire(); }
    if (!box.isConnected) D.body.appendChild(box);
    box.lang = C.htmlLang; box.classList.toggle('is-dark', C.dark); box.setAttribute('aria-label', x.title);
    box.innerHTML = '<div class="mtx-top"><h2>' + ex(x.title) + '</h2><button type="button" class="mtl-i" data-do="close" data-usn-close aria-label="' + ex(C.closeName) + '" title="' + ex(C.closeName) + '">' + C.icon.x + '</button></div>'
      + '<div class="mtx-main"><div class="mtx-see"><div class="mtx-page" role="button" tabindex="0" title="' + ex(x.zoom) + '"></div></div><div class="mtx-side"><div class="mtx-nav"></div><p class="mtx-msg" aria-live="polite"></p><div class="mtx-row mtx-form"></div><div class="mtx-row mtx-bg"></div><div class="mtx-go"></div></div></div>';
    form();
  }
  function form() {
    var x = X(), m = /^(.*)-([ld])$/.exec(set.b), key = m ? m[1] : 'ivory', tone = m ? m[2] : 'l';
    $('.mtx-form').innerHTML = seg('p', x.shape, [['l', x.list], ['a', x.post]], set.p) + (C.globe ? '<button type="button" class="mtl-b mtl-globe" data-do="globe" title="' + ex(C.globe.note) + '"' + (C.globe.n ? '' : ' aria-disabled="true"') + '>' + C.icon.globe + '<span>' + ex(C.globe.name) + '</span></button>' : '') + seg('h', x.dir, [['0', x.ver, paper(false)], ['1', x.hor, paper(true)]], hor() ? '1' : '0');
    $('.mtx-bg').innerHTML = '<div class="mtx-chips" role="group" aria-label="' + ex(x.bg) + '">' + ['ivory'].concat(ORDER).map(function (k, i) {
      var c = map && map.categories[k], v = i ? c ? tone === 'd' ? c.band : mix(c.color, '#FFFFFF', .34) : '' : IVORY; if (i && !c) return '';
      return '<button type="button" data-b="' + k + '" aria-pressed="' + (k === key) + '" aria-label="' + ex(x.n[i]) + '" title="' + ex(x.n[i]) + '" style="--b:' + v + ';--c:' + (i ? c.color : '#B9B09B') + '"><i></i></button>';
    }).join('') + '</div>' + '<div class="mtx-tone' + (key === 'ivory' ? ' is-off' : '') + '"' + (key === 'ivory' ? ' inert' : '') + '>' + seg('tone', x.tone, [['l', x.light], ['d', x.dark]], tone) + '</div>';
  }
  function foot() {
    var x = X(), n = out ? out.pages.length : 1;
    $('.mtx-nav').innerHTML = n > 1 ? '<button type="button" class="mtl-i" data-go="-1" aria-label="' + ex(x.prev) + '" title="' + ex(x.prev) + '"' + (at ? '' : ' disabled') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button><span>' + (at + 1) + ' / ' + n + '</span><button type="button" class="mtl-i" data-go="1" aria-label="' + ex(x.next) + '" title="' + ex(x.next) + '"' + (at < n - 1 ? '' : ' disabled') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button>' : '';
    $('.mtx-go').innerHTML = '<button type="button" class="mtl-b is-main" data-do="png">' + C.icon.dl + ex(n > 1 ? x.page(at + 1, n) : x.png) + '</button><button type="button" class="mtl-b" data-do="pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v6H7z"/></svg>' + ex(x.pdf) + '</button>';
  }
  function say(s) { $('.mtx-msg').textContent = s; }
  function fonts() {
    fam = getComputedStyle(box).fontFamily || 'sans-serif';
    var all = C.title + C.sub + C.ev.map(function (e) { return e.t + e.w + e.n; }).join('') + C.genres.map(function (g) { return g.name; }).join('') + 'usannote.com0123456789';
    if (!D.fonts || !D.fonts.load) return Promise.resolve();
    return Promise.race([Promise.all([400, 500, 600, 700, 800].map(function (w) { return D.fonts.load(w + ' 16px ' + fam, all); })), new Promise(function (r) { setTimeout(r, 3000); })]).catch(function () {}).then(function () { memo = {}; });
  }
  function build() { out = set.p === 'a' ? poster(hor()) : listPages(hor()); at = Math.min(at, out.pages.length - 1); }
  function paint() {
    if (!out) return; var p = out.pages[at], e = $('.mtx-page'); e.innerHTML = toSvg(p, C.title); e.style.setProperty('--w', p.w); e.style.setProperty('--h', p.h);
    foot(); say(out.left ? X().left(out.left) : ''); sheetCss();
  }
  function redo() { build(); paint(); }
  function open(c) {
    var my = ++seq, was = box && box.open; C = c; set = c.set; out = null; if (!was) at = 0; fam = 'sans-serif';
    frame(); foot(); if (!was) box.showModal(); $('.mtx-top .mtl-i').focus({ preventScroll: true });
    Promise.all([fonts(), needMap().catch(function () {})]).then(function () { if (my === seq && box.open) { form(); redo(); } });
  }
  function hide() { seq++; if (box && box.open) box.close(); unsheet(); if (css) { css.remove(); css = null; } urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }
  function pick(k, v) {
    var m = /^(.*)-([ld])$/.exec(set.b);
    if (k === 'p') { set.p = v; at = 0; } else if (k === 'h') { set.h = v === '1'; at = 0; } else if (k === 'b') set.b = v === 'ivory' ? v : v + '-' + (m ? m[2] : 'l'); else if (m) set.b = m[1] + '-' + v;
    C.save(); form(); $('.mtx-page').classList.remove('is-zoom'); redo(); var b = $('[data-' + k + '="' + v + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function turn(d) { var n = at + d; if (!out || n < 0 || n >= out.pages.length) return; at = n; paint(); var b = $('[data-go="' + d + '"]'); if (b && !b.disabled) b.focus({ preventScroll: true }); }
  function wire() {
    box.addEventListener('cancel', function (e) { e.preventDefault(); C.close(); });
    box.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); C.close(); }
      else if (e.target.classList.contains('mtx-page')) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.classList.toggle('is-zoom'); } else if (!e.target.classList.contains('is-zoom') && /^Arrow(Left|Right)$/.test(e.key)) turn(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    box.addEventListener('click', function (e) {
      if (e.target === box) { var r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) C.close(); return; }
      var pg = e.target.closest('.mtx-page'), b = e.target.closest('button'), d;
      if (pg && !pg.querySelector('img')) { zoom(pg, e); return; }
      if (!b) return; d = b.getAttribute('data-do');
      if (d === 'close') C.close(); else if (d === 'globe') C.globe.go(); else if (d === 'png') png(); else if (d === 'pdf') pdf(); else if (b.hasAttribute('data-go')) turn(+b.getAttribute('data-go'));
      else ['p', 'h', 'b', 'tone'].some(function (k) { if (!b.hasAttribute('data-' + k)) return false; pick(k, b.getAttribute('data-' + k)); return true; });
    });
  }
  function zoom(pg, e) {   /* 누른 곳이 가운데로 오게 키우고, 다시 누르면 처음 크기 */
    var r = pg.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, v = pg.parentNode;
    if (pg.classList.toggle('is-zoom')) { v.scrollLeft = pg.offsetWidth * fx - v.clientWidth / 2; v.scrollTop = pg.offsetHeight * fy - v.clientHeight / 2; }
  }

  /* ── PNG ── */
  function fileName() { var n = C.title.replace(/[\\/:*?"<>|#%&{}$!'@+`=\s]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 40); return 'usannote-' + (n || 'timeline') + (set.p === 'a' ? '-A3' : '') + (out.pages.length > 1 ? '-' + (at + 1) : '') + '.png'; }
  function png() {
    if (busy || !out) return; busy = true; var x = X(), p = out.pages[at], ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || /Mac/.test(ua) && navigator.maxTouchPoints > 1, inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua); say(x.work);
    function end(s) { busy = false; if (box.open) say(s); }
    setTimeout(function () {
      try {
        toCanvas(p, 2.5).toBlob(function (b) {
          if (!b) { end(x.fail); return; }
          if (inapp) { var r = new FileReader(); r.onload = function () { if (!box.open) { busy = false; return; } $('.mtx-page').innerHTML = '<img alt="' + ex(C.title) + '" src="' + r.result + '">'; end(x.hold); }; r.readAsDataURL(b); return; }   /* 앱 안 브라우저는 내려받기를 막아 둔 곳이 많다 */
          function down() { var u = URL.createObjectURL(b), a = D.createElement('a'); urls.push(u); a.href = u; a.download = fileName(); box.appendChild(a); a.click(); a.remove(); end(x.saved); }
          var f0; try { f0 = new File([b], fileName(), { type: 'image/png' }); } catch (e) {}
          if (ios && f0 && navigator.canShare && navigator.canShare({ files: [f0] })) navigator.share({ files: [f0] }).then(function () { end(''); }, function (e) { if (e && e.name === 'AbortError') end(''); else down(); }); else down();
        }, 'image/png');
      } catch (e) { end(x.fail); }
    }, 30);
  }

  /* ── 인쇄 · PDF ── */
  function sheetCss() {
    if (!css) { css = D.createElement('style'); D.head.appendChild(css); } var p = out.pages[0];
    css.textContent = '@page{size:' + p.mm[0] + 'mm ' + p.mm[1] + 'mm;margin:0}@media print{html.mtl-open,html.mtl-open body{background:' + out.bg + '!important}#mtlPrint .mtx-sheet{height:' + (p.mm[1] - .4) + 'mm;background:' + out.bg + '}}';
  }
  function unsheet() { var e = D.getElementById('mtlPrint'); if (e) e.remove(); }
  function sheet(c) {
    unsheet(); var solo = !!c;
    if (c) { C = c; set = c.set; fam = getComputedStyle(D.getElementById('mtl')).fontFamily; out = null; at = 0; build(); }
    if (!out) return; sheetCss();
    var e = D.createElement('section'); e.id = 'mtlPrint'; e.lang = C.htmlLang; e.innerHTML = out.pages.map(function (p) { return '<div class="mtx-sheet">' + toSvg(p, C.title) + '</div>'; }).join(''); D.body.appendChild(e);
    if (solo) W.addEventListener('afterprint', function () { if (!box || !box.open) { if (css) { css.remove(); css = null; } out = null; } }, { once: true });
  }
  function pdf() {
    if (!out || !W.print) return; sheet(); var was = D.title; D.title = C.title + ' — usannote.com';   /* PDF 파일 이름이 된다 */
    W.addEventListener('afterprint', function () { D.title = was; }, { once: true }); W.print();
  }
  W.UsanTimelineExport = { open: open, hide: hide, isOpen: function () { return !!(box && box.open); }, sheet: sheet, unsheet: unsheet };
})();
