/* One Earth 박물관 · 내 즐겨찾기 지구본 배경화면 (⚙ 의 '배경화면 만들기' 를 처음 누를 때 app.js 가 부른다)
   지구본은 새로 만들지 않고 globe.js 의 것 하나를 빌려 그린다. 창이 떠 있는 동안 본 화면은 멈춰 있고, 닫으면 본 화면의 크기 · 색 · 핀으로 돌려놓는다
   · 가상 화면  휴대폰 432×768, PC 1280×720 을 기준으로 자리를 정하고 배율만 바꾼다. 그래서 미리보기와 저장한 PNG 의 구도가 같다
   · 그리는 차례  지구와 모형(WebGL) → 경로 → 핀 → 이름표 → 연표 → 서명. 단추와 잠금화면 시계는 HTML 이라 PNG 에 들어갈 수 없다
   · 재생  항목과 경로가 연도 차례로 나타나고 지구가 한 바퀴 돈다. 아직 다다르지 않은 해의 것은 그리지 않는다. PNG 는 누른 순간의 장면이다
   · 경로는 data/routes.json(공개된 작품의 좌표 그대로, tools/build_routes.py). 연도 글은 항목의 원본 글을 쓴다
   · 서명은 assets/usannote-watermark.js 를 부른다. 색과 투명도를 여기 적지 않는다
   · 저장하는 값은 없다. 파일은 이 기기에서 만들어 바로 내려받고 어디에도 보내지 않는다 */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement, RAD = Math.PI / 180, TURN = 24;   /* TURN: 1배속으로 한 번 재생하는 초 */
  var TX = {
    title: ['배경화면 만들기', 'Make a wallpaper', '壁紙をつくる', '製作桌布', '制作壁纸'], close: ['닫기', 'Close', '閉じる', '關閉', '关闭'],
    ratio: ['화면 비율', 'Screen shape', '画面の比率', '畫面比例', '画面比例'], phone: ['휴대폰 잠금화면 9:16', 'Phone lock screen 9:16', 'スマホのロック画面 9:16', '手機鎖定畫面 9:16', '手机锁屏 9:16'], pc: ['PC 배경화면 16:9', 'PC wallpaper 16:9', 'PCの壁紙 16:9', '電腦桌布 16:9', '电脑壁纸 16:9'],
    show: ['표시할 항목', 'Show', '表示する項目', '顯示的項目', '显示的项目'], fav: ['즐겨찾기만', 'Bookmarks only', 'お気に入りのみ', '只看收藏', '仅看收藏'], all: ['전체', 'All', 'すべて', '全部', '全部'],
    count: ['즐겨찾기한 작품 {w}편 · 지구본 {n}점 · 경로 {r}개', '{w} bookmarked works · {n} entries · {r} routes', 'お気に入り{w}作品・{n}件・経路{r}本', '收藏的作品 {w} 部 · {n} 件 · 路線 {r} 條', '收藏的作品 {w} 部 · {n} 件 · 路线 {r} 条'], countAll: ['전체 {n}점 · 경로 {r}개', 'All {n} entries · {r} routes', '全{n}件・経路{r}本', '全部 {n} 件 · 路線 {r} 條', '全部 {n} 件 · 路线 {r} 条'],
    none: ['지구본에 표시할 즐겨찾기가 없습니다. 홈에서 작품 카드의 별을 눌러 담거나, 전체를 골라 주세요.', 'No bookmarks to show on the globe yet. Tap the star on a card on the home page, or choose All.', '地球儀に表示するお気に入りがまだありません。ホームでカードの星を押すか、「すべて」を選んでください。', '地球儀上還沒有可顯示的收藏。請在首頁點卡片上的星形，或選擇「全部」。', '地球仪上还没有可显示的收藏。请在首页点卡片上的星形，或选择“全部”。'],
    layers: ['표시', 'Layers', '表示', '圖層', '图层'], arrows: ['경로 화살표', 'Route arrows', '経路の矢印', '路線箭頭', '路线箭头'], labels: ['이름표', 'Labels', '名前', '名稱', '名称'], pins: ['핀 · 모형', 'Pins and models', 'ピン・模型', '圖釘・模型', '图钉·模型'], time: ['연표', 'Timeline', '年表', '年表', '年表'], text: ['글씨', 'Text', '文字', '文字', '文字'], words: ['글씨 전체', 'All text', 'すべての文字', '全部文字', '全部文字'], years: ['연표 글씨', 'Timeline text', '年表の文字', '年表文字', '年表文字'], sig: ['usannote.com', 'usannote.com', 'usannote.com', 'usannote.com', 'usannote.com'],
    mark: ['우산 마크', 'Umbrella mark', '傘のマーク', '雨傘標誌', '雨伞标志'], clock: ['시계 자리 미리보기', 'Clock preview', '時計の位置を確認', '預覽時鐘位置', '预览时钟位置'],
    clockNote: ['시계와 둥근 단추는 미리보기에만 보이고 저장되지 않습니다.', 'The clock and round buttons appear only in the preview and are not saved.', '時計と丸いボタンはプレビューだけに表示され、保存されません。', '時鐘與圓形按鈕只出現在預覽中，不會存進圖片。', '时钟和圆形按钮只出现在预览中，不会存进图片。'],
    skin: ['지구본 색', 'Globe color', '地球儀の色', '地球儀顏色', '地球仪颜色'], dark: ['우주 다크', 'Space dark', '宇宙ダーク', '宇宙深色', '宇宙深色'], atlas: ['세계사', 'History map', '世界史', '世界史', '世界史'], color: ['컬러', 'Color', 'カラー', '彩色', '彩色'],
    zoom: ['지구본 크기', 'Globe size', '地球儀の大きさ', '地球儀大小', '地球仪大小'], reset: ['처음 구도', 'Reset view', '最初の構図', '恢復構圖', '恢复构图'], size: ['저장 크기', 'Image size', '保存サイズ', '圖片尺寸', '图片尺寸'],
    play: ['재생', 'Play', '再生', '播放', '播放'], pause: ['일시정지', 'Pause', '一時停止', '暫停', '暂停'], seek: ['재생 위치', 'Position', '再生位置', '播放位置', '播放位置'], speed: ['배속', 'Speed', '再生速度', '播放速度', '播放速度'],
    save: ['PNG 내려받기', 'Download PNG', 'PNGを保存', '下載 PNG', '下载 PNG'], saving: ['그리는 중', 'Drawing', '描画中', '繪製中', '绘制中'], saved: ['내려받기를 시작했습니다: {s}', 'Download started: {s}', 'ダウンロードを始めました: {s}', '已開始下載：{s}', '已开始下载：{s}'],
    small: ['이 기기에서는 {a}을 그릴 수 없어 {b}으로 내려받습니다.', 'This device cannot draw {a}, so {b} is being downloaded.', 'この端末では{a}を描けないため、{b}で保存します。', '此裝置無法繪製 {a}，改以 {b} 下載。', '此设备无法绘制 {a}，改以 {b} 下载。'], bad: ['이 기기에서 그림을 만들지 못했습니다. 다른 앱을 닫고 다시 눌러 주세요.', 'The image could not be made on this device. Close other apps and try again.', 'この端末では画像を作れませんでした。ほかのアプリを閉じて、もう一度お試しください。', '無法在此裝置產生圖片。請關閉其他應用程式後再試一次。', '无法在此设备生成图片。请关闭其他应用后再试一次。'],
    canvas: ['배경화면 미리보기. 끌어서 지구본을 돌립니다', 'Wallpaper preview. Drag to turn the globe', '壁紙のプレビュー。ドラッグで地球儀を回します', '桌布預覽。拖曳可旋轉地球儀', '壁纸预览。拖动可旋转地球仪']
  };
  /* 휴대폰: 시계는 위 26%, 손전등과 카메라 단추는 아래 모서리. 화면이 더 긴 기기는 좌우를 잘라 쓰므로 내용은 좌우 11% 안쪽에 둔다 */
  var VIEW = {
    phone: { w: 432, h: 768, cx: .5, cy: .53, r: .385, side: 48, top: 200, axis: [60, 372, 642], mark: [384, 752, 12.5], labels: 12, years: 3, yw: 96, font: 12, sizes: [[1080, 1920], [1440, 2560]] },
    pc: { w: 1280, h: 720, cx: .5, cy: .455, r: .385, side: 20, top: 16, axis: [230, 1050, 654], mark: [1246, 676, 15], labels: 24, years: 5, yw: 150, font: 13, sizes: [[2560, 1440], [3840, 2160]] }
  }, SPEEDS = [.5, 1, 2, 4], LAYERS = ['arrows', 'pins', 'time', 'mark'], WORDS = ['labels', 'years', 'sig'], NEED = { years: 'time', sig: 'mark' };   /* WORDS: 그림에 들어가는 글은 이 셋뿐이다. NEED: 그 표시를 끄면 글도 함께 나오지 않는다 */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; } function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  /* ───── 경로 ───── 지도와 같은 곡선(assets/core-v3.js 의 curve · lane): 기록된 점을 모두 지나는 구면 위의 부드러운 길, 같은 간격의 점 */
  function curve(P) {
    var n = P.length, o = [], i, j; function mx(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } function un(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } function gap(a, b) { return Math.max(1e-5, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))); }
    for (i = 0; i < n - 1; i++) { var b = P[i], c = P[i + 1], a = i ? P[i - 1] : un(mx(b, c, -1)), e = i < n - 2 ? P[i + 2] : un(mx(b, c, 2)), t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, e); for (j = 0; j < 16; j++) { var t = t1 + (t2 - t1) * j / 16, A1 = mx(a, b, t / t1), A2 = mx(b, c, (t - t1) / (t2 - t1)), A3 = mx(c, e, (t - t2) / (t3 - t2)), B1 = mx(A1, A2, t / t2), B2 = mx(A2, A3, (t - t1) / (t3 - t1)); o.push(un(mx(B1, B2, (t - t1) / (t2 - t1)))); } } o.push(P[n - 1]); return o;
  }
  function lane(r, xyz) {
    var P = r.p.map(function (q) { var v = xyz(q[0], q[1]); return [v.x, v.y, v.z]; }), cut = [0], D = [], L = [0], o = [], i, k = 1; (r.road || []).forEach(function (q) { q.forEach(function (x) { if (x > cut[cut.length - 1]) cut.push(x); }); }); if (cut[cut.length - 1] < P.length - 1) cut.push(P.length - 1);
    for (i = 1; i < cut.length; i++) { var c = curve(P.slice(cut[i - 1], cut[i] + 1)); if (i > 1) c.shift(); D = D.concat(c); } for (i = 1; i < D.length; i++) L.push(L[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1], D[i][2] - D[i - 1][2])); var T = L[L.length - 1] || 1e-6, M = Math.round(clamp(T / .012, 14, 220));
    for (i = 0; i < M; i++) { var x = T * i / (M - 1); while (k < L.length - 1 && L[k] < x) k++; var h = clamp((x - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1), a = D[k - 1], b = D[k], q = [a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h, a[2] + (b[2] - a[2]) * h], l = Math.hypot(q[0], q[1], q[2]); o.push([q[0] / l, q[1] / l, q[2] / l]); } return { s: o, len: T };
  }

  w.OE_WALL = function (o) {
    /* o: { G, M, items, routes, cat, calm, mobile, coarse, lang(), text(x), short(x), tier3(x), work(x), favs(), show(모형 id) → 항목, closed() } */
    var G = o.G, M = o.M, X = { on: false }, li = 0, V = VIEW.phone, mode = o.coarse ? 'phone' : 'pc', src = 'fav', on = { arrows: true, labels: true, pins: true, time: true, mark: true, clock: true, years: true, sig: true }, skin = 'dark', size = { phone: 0, pc: 0 }, cam = { lon: 0, lat: 0, z: 1 }, base = null, P = 1, playing = false, speed = 1, dirty = true, E = {}, els = null, last = 0, clockT = 0, token = 0;
    var list = [], ways = [], slots = [0, 0], lab = {}, font = '', busy = false, markT = 0, mark = null, still = { k: '' }, pop = [];
    function t(k, q) { var s = TX[k][li]; if (q) for (var n in q) s = s.replace('{' + n + '}', q[n]); return s; }
    function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; if (tag === 'button') e.type = 'button'; return e; }
    function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + '</svg>'; }

    /* ───── 무엇을 세우는가 ───── */
    function gather() {
      var f = o.favs(), all = src === 'all', has = function (k) { return all || Object.prototype.hasOwnProperty.call(f, k); }, ys = {};
      list = o.items.filter(function (x) { return has(o.work(x)) || all; }).slice().sort(function (a, b) { return a.year - b.year || a.i - b.i; }).map(function (x) { return { x: x, v: x.v, y: x.year, c: o.cat[x.category].color, k: o.tier3(x), col: 0 }; });
      ways = o.routes.filter(function (r) { return has(r.w); }).map(function (r) { if (!r.lane) r.lane = lane(r, G.xyz); return { r: r, y: r.y, s: r.lane.s, len: r.lane.len }; });
      list.concat(ways).forEach(function (e) { ys[e.y] = 1; }); var Y = Object.keys(ys).map(Number).sort(function (a, b) { return a - b; }), at = {}, n = {}; Y.forEach(function (y, i) { at[y] = Y.length < 2 ? .06 : .03 + .87 * i / (Y.length - 1); }); list.concat(ways).forEach(function (e) { e.at = at[e.y]; }); list.forEach(function (e) { e.col = n[e.y] = (n[e.y] || 0) + 1; });
      lab = {}; pop = []; var W = {}; list.concat(ways).forEach(function (e) { W[e.x ? o.work(e.x) : e.r.w] = 1; }); X.works = Object.keys(W).filter(Boolean).length;
      /* 처음 구도: 표시할 것들의 한가운데 */
      var s = [0, 0, 0]; list.forEach(function (e) { s[0] += e.v.x; s[1] += e.v.y; s[2] += e.v.z; }); if (!list.length) ways.forEach(function (e) { var q = e.s[e.s.length >> 1]; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; }); var l = Math.hypot(s[0], s[1], s[2]); base = l > .05 * Math.max(1, list.length) ? { lon: Math.atan2(-s[2], s[0]) / RAD, lat: clamp(Math.asin(s[1] / l) / RAD, -35, 38), z: 1 } : { lon: li === 1 ? 24 : 104, lat: 24, z: 1 };
    }

    /* ───── 한 장 그리기 ───── */
    function reached(e) { return P >= e.at; }
    function pose(R) {
      var C = G.pose, tan = Math.tan(G.FOV * RAD / 2), a = Math.atan(V.h * V.r * (V.w < V.h ? V.w / V.h : 1) * cam.z * 2 * tan / V.h); C.lon = cam.lon - (o.calm ? 0 : 360 * (1 - P)); C.lat = cam.lat; C.d = 1 / Math.sin(a) - 1; C.pitch = C.head = 0;
      if (G.size()[0] !== V.w || G.size()[1] !== V.h || Math.abs(G.renderer.getPixelRatio() - R) > 1e-6) G.resize(V.w, V.h, R); G.shift(V.w * (.5 - V.cx), V.h * (.5 - V.cy), true);
    }
    function paint(g, R, out) {
      /* out: 저장할 그림. 이름표의 자리와 옅기는 미리보기에 그린 그대로 쓴다 */
      pose(R); G.frame(1, function (C) { M.place(C); }, true); var W = V.w, H = V.h, m = G.cam, pv = m.projectionMatrix.clone().multiply(m.matrixWorldInverse).elements, c = m.position;
      function pj(x, y, z) { var q = pv[3] * x + pv[7] * y + pv[11] * z + pv[15]; return [((pv[0] * x + pv[4] * y + pv[8] * z + pv[12]) / q + 1) / 2 * W, (1 - (pv[1] * x + pv[5] * y + pv[9] * z + pv[13]) / q) / 2 * H]; }
      function hz(x, y, z) { var a = c.x - x, b = c.y - y, e = c.z - z; return (a * x + b * y + e * z) / Math.sqrt(a * a + b * b + e * e); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(G.renderer.domElement, 0, 0, g.canvas.width, g.canvas.height); g.setTransform(g.canvas.width / W, 0, 0, g.canvas.height / H, 0, 0); g.lineCap = g.lineJoin = 'round';
      if (on.arrows) arrows(g, pj, hz);
      var want = {}; M.items.forEach(function (e) { want[e.id] = e.want; });
      var vis = list.filter(reached).map(function (e) { var h = hz(e.v.x, e.v.y, e.v.z); return h < .04 ? null : { e: e, h: h, p: pj(e.v.x, e.v.y, e.v.z), m: on.pins && e.x.m && want[e.x.m] }; }).filter(Boolean);
      if (on.pins) pins(g, vis); if (on.labels) labels(g, vis, out); if (on.time) time(g); if (on.mark) sign(g, out);
    }
    function arrows(g, pj, hz) {
      var px = V.h / (2 * Math.tan(G.FOV * RAD / 2) * G.pose.d), A = []; ways.forEach(function (e) { if (!reached(e) || e.len * px < 20) return; var q = clamp((P - e.at) / .07, 0, 1), n = e.s.length, end = q * (n - 1), k = Math.floor(end), run = [], i, s; for (i = 0; i <= k; i++) { s = e.s[i]; var h = hz(s[0], s[1], s[2]); run.push(h < .09 ? null : pj(s[0], s[1], s[2])); } if (k < n - 1 && end > k) { var a = e.s[k], b = e.s[k + 1], f = end - k; s = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; run.push(hz(s[0], s[1], s[2]) < .09 ? null : pj(s[0], s[1], s[2])); } A.push({ run: run, len: e.len, h: head(run, on.pins && q === 1 ? 5 : 0) }); });
      /* 촉이 한곳에 몰리면 긴 길의 것만 남긴다. 몸통은 그대로 다 그린다 */
      var H = []; A.slice().sort(function (a, b) { return b.len - a.len; }).forEach(function (a) { if (!a.h) return; if (H.some(function (q) { return Math.hypot(q[0] - a.h.p[0], q[1] - a.h.p[1]) < 11; })) a.h = null; else H.push(a.h.p); });
      function trace(r) { g.beginPath(); var up = true; for (var i = 0; i < r.length; i++) { if (!r[i]) { up = true; continue; } if (up) g.moveTo(r[i][0], r[i][1]); else g.lineTo(r[i][0], r[i][1]); up = false; } }
      [['rgba(5,8,18,.62)', 3.6, 1.1], ['#ffd88f', 1.55, 0]].forEach(function (L) { g.strokeStyle = g.fillStyle = L[0]; A.forEach(function (a) { g.lineWidth = L[1]; trace(a.h ? a.h.body : a.run); g.stroke(); if (a.h) { var h = a.h; g.beginPath(); g.moveTo(h.p[0], h.p[1]); g.lineTo(h.p[0] - h.u[0] * 8.5 - h.u[1] * 4, h.p[1] - h.u[1] * 8.5 + h.u[0] * 4); g.lineTo(h.p[0] - h.u[0] * 8.5 + h.u[1] * 4, h.p[1] - h.u[1] * 8.5 - h.u[0] * 4); g.closePath(); g.fill(); if (L[2]) { g.lineWidth = L[2] * 2; g.stroke(); } } }); });
    }
    /* 화살촉: 핀 바로 앞에서 멎고, 촉이 덮는 길이만큼의 방향을 따른다 */
    function head(r, gap) {
      var i = r.length - 1; if (i < 1 || !r[i]) return null; function back(from, j, len) { var p = from; while (j >= 0 && r[j]) { var q = r[j], s = Math.hypot(q[0] - p[0], q[1] - p[1]); if (s >= len) { var k = len / s; return { p: [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], j: j }; } len -= s; p = q; j--; } return null; }
      var tip = gap ? back(r[i], i - 1, gap) : { p: r[i], j: i - 1 }; if (!tip) return null; var b = back(tip.p, tip.j, 8.5); if (!b) return null; var u = [tip.p[0] - b.p[0], tip.p[1] - b.p[1]], l = Math.hypot(u[0], u[1]); if (l < 3) return null; return { p: tip.p, u: [u[0] / l, u[1] / l], body: r.slice(0, b.j + 1).concat([b.p]) };
    }
    function pins(g, vis) {
      var n = vis.length, r0 = (V.w < V.h ? 4.6 : 4.9) * (n > 160 ? .78 : n > 70 ? .9 : 1); vis.forEach(function (q) { if (q.m) return; var e = q.e, age = (P - e.at) * TURN / .5, z = o.calm || age >= 1 ? 1 : 1 + .9 * Math.sin(Math.PI * clamp(age, 0, 1)) * (1 - age), r = r0 * z, x = q.p[0], y = q.p[1]; g.globalAlpha = smooth(.04, .18, q.h);
        function shape(s) { g.beginPath(); if (e.k === 'Story') { s *= 1.28; g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); } else g.arc(x, y, s, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(5,8,18,.9)'; shape(r + 1); g.fillStyle = '#fff6e2'; shape(r); g.fillStyle = e.c; shape(r * .74); if (e.k !== 'Real') { g.fillStyle = '#060a14'; shape(r * .36); } }); g.globalAlpha = 1;
    }
    function box(g, x, y, W, H, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + W, y, x + W, y + H, r); g.arcTo(x + W, y + H, x, y + H, r); g.arcTo(x, y + H, x, y, r); g.arcTo(x, y, x + W, y, r); g.closePath(); }
    function fit(g, s, W) { if (g.measureText(s).width <= W) return s; while (s.length > 1 && g.measureText(s + '…').width > W) s = s.slice(0, -1); return s.trim() + '…'; }
    function walls() { var L = [], a = V.axis, k = V.mark; if (on.time) L.push([a[0] - 14, a[2] - 46, a[1] + 14, a[2] + 26]); if (on.mark) L.push([k[0] - k[2] * 10.2, k[1] - k[2] * 2.7, k[0] + 4, k[1] + 4]); return L; }
    function labels(g, vis, out) {
      g.font = '600 ' + V.font + 'px ' + font; g.textBaseline = 'middle'; g.textAlign = 'left'; var H = V.font + 11, B = walls(), side = V.side, top = V.top, low = on.time ? V.axis[2] - 46 : V.h - (V.w < V.h ? 100 : 20), want = {}, boxes = {}; M.boxes.forEach(function (b) { if (on.pins) { boxes[b.id] = b; B.push([b.x - b.s * .4, b.y - b.s * .5, b.x + b.s * .4, b.y + b.s * .25]); } });
      if (!out) {
        var now = list.filter(reached).pop(), C = vis.filter(function (q) { return q.h > (lab[q.e.x.id] ? .2 : .27); }).sort(function (a, b) { function s(q) { var z = lab[q.e.x.id]; return (playing && now && q.e === now ? 8 : 0) + (z && z.a > .05 ? 4 : 0) + (q.m ? 2 : 0); } return s(b) - s(a) || a.e.x.i - b.e.x.i; }), n = 0;
        C.forEach(function (q) {
          if (n >= V.labels) return; var x = q.e.x, s = fit(g, o.short(x), V.w < V.h ? 150 : 210), W = g.measureText(s).width + 14, bx = q.m && boxes[x.m], ax = bx ? bx.x : q.p[0], ay = bx ? bx.y : q.p[1], S = bx ? [[-W / 2, bx.s * .3], [-W / 2, -bx.s * .58 - H], [bx.s * .45, -H / 2], [-bx.s * .45 - W, -H / 2]] : [[9, -H / 2], [-W - 9, -H / 2], [-W / 2, 9], [-W / 2, -H - 9]], old = lab[x.id], best = -1, cost = 1e9;
          S.forEach(function (z, i) { var r = [ax + z[0] - 2, ay + z[1] - 2, ax + z[0] + W + 2, ay + z[1] + H + 2]; if (r[0] < side || r[2] > V.w - side || r[1] < top || r[3] > low || B.some(function (b) { return r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]; })) return; var k = (old && old.i === i ? -3 : 0) + i * .2; vis.forEach(function (v) { if (!v.m && v !== q && v.p[0] > r[0] - 4 && v.p[0] < r[2] + 4 && v.p[1] > r[1] - 4 && v.p[1] < r[3] + 4) k += 1; }); if (k < cost) { cost = k; best = i; } });
          if (best < 0) return; n++; var z = S[best]; B.push([ax + z[0] - 3, ay + z[1] - 3, ax + z[0] + W + 3, ay + z[1] + H + 3]); want[x.id] = { s: s, W: W, i: best, m: !!bx, dx: z[0], dy: z[1] };
        });
      }
      var P2 = {}; vis.forEach(function (q) { P2[q.e.x.id] = q; }); Object.keys(out ? lab : Object.assign({}, lab, want)).forEach(function (id) {
        var z = lab[id] || (lab[id] = { a: 0 }), q = P2[id]; if (!out) { var k = want[id]; if (k) Object.assign(z, k); z.a = o.calm ? (k ? 1 : 0) : clamp(z.a + (k ? 1 : -1) * X.dt * 5, 0, 1); X.fade = X.fade || z.a !== (k ? 1 : 0); if (!q || !k && z.a <= 0) { delete lab[id]; return; } } if (!q || !z.W || z.a <= 0) return;
        var b = z.m && boxes[q.e.x.m], x = (b ? b.x : q.p[0]) + z.dx, y = (b ? b.y : q.p[1]) + z.dy, a = skin === 'color' ? .88 : .74; g.globalAlpha = z.a; box(g, x, y, z.W, H, 6); g.fillStyle = z.m ? 'rgba(33,24,7,' + (a + .06) + ')' : 'rgba(5,10,21,' + a + ')'; g.fill(); if (z.m) { g.lineWidth = .8; g.strokeStyle = 'rgba(240,198,103,.62)'; g.stroke(); } g.fillStyle = z.m ? '#ffe7b0' : '#f4efe2'; g.fillText(z.s, x + 7, y + H / 2 + .5);
      }); g.globalAlpha = 1;
    }
    /* 때를 적은 글의 첫 토막: '1519년 8월 10일 세비야 · …' → '1519년 8월 10일 세비야' */
    function when(e) { return o.text(e.x)[1].split(/\s*[(（→]|\s+[·~]\s+|・/)[0].trim(); }
    /* 연표: 칸은 연도의 차례이고 글은 항목의 원본에 적힌 때다. 재생할 때는 막 나타난 항목의 이름을 위에 적는다 */
    function time(g) {
      var a = V.axis, x0 = a[0], x1 = a[1], y = a[2], X0 = function (k) { return x0 + (x1 - x0) * (k - .03) / .87; }, L = list.filter(reached); if (!list.length) return; var r = (x1 - x0) / 2 + 70, gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(4,7,15,.74)'); gr.addColorStop(.3, 'rgba(4,7,15,.58)'); gr.addColorStop(.65, 'rgba(4,7,15,.2)'); gr.addColorStop(1, 'rgba(4,7,15,0)'); g.save(); g.translate((x0 + x1) / 2, y - 6); g.scale(r, 112); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
      g.lineWidth = 1; g.strokeStyle = 'rgba(240,215,160,.34)'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); var head = X0(clamp(P, .03, .9)); g.strokeStyle = '#f0c667'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y); g.lineTo(head, y); g.stroke();
      var s = clamp((x1 - x0) / Math.max(20, list.length) * .42, 1.5, 3.2); L.forEach(function (e) { if (e.col > 6) return; g.fillStyle = e.c; g.beginPath(); g.arc(X0(e.at), y - (e.col - 1) * s * 2.15, s, 0, 7); g.fill(); });
      if (!on.years) return; g.textBaseline = 'middle'; g.font = '500 ' + (V.font - .5) + 'px ' + font; g.fillStyle = '#d9d2c0'; var used = [], n = Math.min(V.years, L.length), T = []; function year(e, al) { if (!e) return; var str = fit(g, when(e), V.yw); var W = g.measureText(str).width, x = clamp(X0(e.at) - (al === 'l' ? 0 : al === 'r' ? W : W / 2), x0 - 8, x1 + 8 - W); if (used.some(function (u) { return x < u[1] + 10 && x + W > u[0] - 10; })) return; used.push([x, x + W]); g.textAlign = 'left'; g.fillText(str, x, y + 15); }
      if (L.length) { T = L.filter(function (e) { return /\d/.test(when(e)); }); if (!T.length) T = L.filter(when); year(T[0], 'l'); if (T.length > 1) year(T[T.length - 1], P < 1 ? 'c' : 'r'); for (var i = 1; i < n - 1; i++) { var at = .03 + .87 * i / (n - 1), c = T.length && T.reduce(function (b, e) { return Math.abs(e.at - at) < Math.abs(b.at - at) ? e : b; }, T[0]); if (c) year(c, 'c'); } }
      if (P < 1 && L.length) { var e = L[L.length - 1]; g.font = '600 ' + (V.font + 2) + 'px ' + font; g.textAlign = 'center'; g.fillStyle = '#f6f1e6'; g.fillText(fit(g, o.text(e.x)[0], x1 - x0), (x0 + x1) / 2, y - 32); } g.textAlign = 'left';
    }
    /* 서명: 재생하는 동안은 움직이는 우산, 멈춘 화면과 PNG 는 펴진 우산의 정지 그림(규격 S31 의 사진과 같다) */
    function sign(g, out) {
      var U = w.UsanWatermark, c = U.color(), k = V.mark, R = g.canvas.width / V.w; if (playing && !out) { mark = mark || U(c); stampAt(g, k[0], k[1], k[2], function (x) { g.setTransform(1, 0, 0, 1, 0, 0); mark(g, markT, x * R, k[1] * R, k[2] * R); }); return; }
      if (out) { stampAt(g, k[0], k[1], k[2], function (x) { U.stamp(g, c, x, k[1], k[2]); }); return; } var key = [mode, R, c, on.sig].join(); if (still.k !== key) { var q = d.createElement('canvas'), W = Math.ceil(k[2] * 11 * R), H = Math.ceil(k[2] * 3.2 * R), z = q.getContext('2d'); q.width = W; q.height = H; z.scale(R, R); stampAt(z, W / R - 2, H / R - 2, k[2], function (x) { U.stamp(z, c, x, H / R - 2, k[2]); }); still = { k: key, q: q, W: W / R, H: H / R }; } g.drawImage(still.q, k[0] + 2 - still.W, k[1] + 2 - still.H, still.W, still.H);
    }
    /* 글씨를 끄면 같은 우산을 글의 폭만큼 오른쪽으로 옮기고 우산 칸만 남긴다 */
    function stampAt(g, x, y, fs, draw) { g.save(); if (on.sig) draw(x); else { var tw = w.UsanWatermark(w.UsanWatermark.color()).width(g, fs) - fs * 2.63; g.beginPath(); g.rect(x - fs * 2.63, y - fs * 2.7, fs * 2.6, fs * 3.2); g.clip(); draw(x + tw); } g.restore(); }

    /* ───── 창 ───── */
    function build() {
      var b = X.el = el('section'); b.id = 'wall'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-labelledby', 'wT'); b.hidden = true;
      b.innerHTML = '<header><h2 id="wT"></h2><button id="wX" type="button" data-usn-close>' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + '</button></header><div id="wS"><div id="wF"><canvas id="wC" tabindex="0" role="img"></canvas><div id="wK" aria-hidden="true"><b></b><span></span><i></i><i></i></div><p id="wN"></p></div></div><div id="wP"><button id="wG" type="button"></button><input id="wR" type="range" min="0" max="1000" step="1"><div id="wV" role="group"></div></div><div id="wO"></div><footer><p id="wM" role="status"></p><button id="wD" type="button"></button></footer>';
      d.body.appendChild(b); ['wT', 'wX', 'wS', 'wF', 'wC', 'wK', 'wN', 'wG', 'wR', 'wV', 'wO', 'wM', 'wD'].forEach(function (i) { E[i] = d.getElementById(i); }); E.g = E.wC.getContext('2d', { alpha: false });
      E.wX.onclick = X.close; E.wG.onclick = function () { play(!playing); }; E.wR.oninput = function () { play(false); P = E.wR.value / 1000; dirty = true; }; E.wD.onclick = save; b.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); X.close(); } }); pointer(); new ResizeObserver(seat).observe(E.wS);
    }
    function seg(r, L, cls) { var s = el('div', 'wseg' + (cls ? ' ' + cls : '')); s.setAttribute('role', 'group'); L.forEach(function (q) { var b = el('button', q[3] || '', q[0]); b.setAttribute('aria-pressed', String(q[1])); b.onclick = function () { q[2](); var i = [].indexOf.call(s.children, b), k = s.dataset.k; panel(); var n = E.wO.querySelector('[data-k="' + k + '"]'); if (n && n.children[i]) n.children[i].focus({ preventScroll: true }); }; s.appendChild(b); }); s.dataset.k = r.dataset.k; r.appendChild(s); return s; }
    function row(k, note) { var r = el('div', 'wrow'); r.dataset.k = k; r.appendChild(el('h3', '', t(k))); if (note) r.appendChild(el('p', '', note)); E.wO.appendChild(r); return r; }
    function dims(s) { return s[0] + '×' + s[1]; }
    function panel() {
      var at = E.wO.scrollTop; E.wO.textContent = ''; E.wT.textContent = t('title'); E.wX.title = t('close'); E.wX.setAttribute('aria-label', t('close')); E.wC.setAttribute('aria-label', t('canvas')); E.wR.setAttribute('aria-label', t('seek'));
      seg(row('ratio'), ['phone', 'pc'].map(function (m) { return [t(m), mode === m, function () { mode = m; V = VIEW[m]; lab = {}; seat(); }]; }));
      var n = { w: X.works, n: list.length, r: ways.length }, none = src === 'fav' && !list.length && !ways.length; seg(row('show', none ? '' : t(src === 'fav' ? 'count' : 'countAll', n)), [['fav', 'fav'], ['all', 'all']].map(function (q) { return [t(q[1]), src === q[0], function () { src = q[0]; gather(); view(); }]; })); E.wN.hidden = !none; E.wN.textContent = none ? t('none') : '';
      /* 스위치: 글씨 전체는 아래 셋을 한 번에 켜고 끈다 */
      var all = function () { return WORDS.some(function (k) { return on[k]; }); }, sw = function () { [].forEach.call(E.wO.querySelectorAll('[data-l]'), function (b) { var k = b.dataset.l; b.setAttribute('aria-checked', String(k === 'words' ? all() : on[k])); b.disabled = !!NEED[k] && !on[NEED[k]]; }); E.wK.hidden = mode !== 'phone' || !on.clock; lab = {}; dirty = true; };
      function toggles(name, L, note) { var r = row(name, note), s = el('div', 'wtog'); L.forEach(function (k) { var b = el('button', '', t(k)); b.setAttribute('role', 'switch'); b.dataset.l = k; b.appendChild(el('i')); b.onclick = function () { if (k === 'words') { var v = !all(); WORDS.forEach(function (q) { on[q] = v; }); } else on[k] = !on[k]; sw(); }; s.appendChild(b); }); r.insertBefore(s, r.children[1] || null); }
      toggles('layers', LAYERS.concat(mode === 'phone' ? ['clock'] : []), mode === 'phone' ? t('clockNote') : ''); toggles('text', ['words'].concat(WORDS)); sw();
      seg(row('skin'), ['dark', 'atlas', 'color'].map(function (k) { return [t(k), skin === k, function () { skin = k; G.skin(k, true); dirty = true; }, 'sk sk-' + k]; }));
      var r = row('zoom'), z = el('div', 'wz'), q = el('input'); q.type = 'range'; q.min = 60; q.max = 220; q.step = 1; q.value = Math.round(cam.z * 100); q.setAttribute('aria-label', t('zoom')); q.oninput = function () { cam.z = q.value / 100; dirty = true; }; E.zoom = q; z.appendChild(q); var rs = el('button', '', t('reset')); rs.onclick = view; z.appendChild(rs); r.appendChild(z);
      seg(row('size'), V.sizes.map(function (s, i) { return [dims(s), size[mode] === i, function () { size[mode] = i; }]; }));
      E.wV.textContent = ''; E.wV.setAttribute('aria-label', t('speed')); SPEEDS.forEach(function (k) { var b = el('button', '', k + '×'); b.setAttribute('aria-pressed', String(speed === k)); b.onclick = function () { speed = k; [].forEach.call(E.wV.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; E.wV.appendChild(b); }); icon(); button(); E.wO.scrollTop = at; dirty = true;
    }
    function button() { E.wD.disabled = busy; E.wD.textContent = busy ? t('saving') : t('save') + ' · ' + dims(V.sizes[size[mode]]); }
    function icon() { E.wG.innerHTML = playing ? svg('<path d="M8 5v14M16 5v14"/>') : svg('<path class="f" d="M8 5l11 7-11 7z"/>'); E.wG.title = t(playing ? 'pause' : 'play'); E.wG.setAttribute('aria-label', E.wG.title); }
    function play(v) { if (v === playing) return; if (v && P >= 1) { P = 0; lab = {}; } if (v) { markT = 0; mark = null; E.wM.textContent = ''; } playing = v; icon(); dirty = true; }
    function view() { cam = { lon: base.lon, lat: base.lat, z: 1 }; if (E.zoom) E.zoom.value = 100; lab = {}; dirty = true; }
    /* 미리보기는 남는 자리에 비율 그대로 들어간다. 화면 배율은 1.5 까지(제작 규칙 4장) */
    function seat() { if (!X.on) return; var W = E.wS.clientWidth, H = E.wS.clientHeight, k = Math.min(W / V.w, H / V.h); if (!(k > 0)) return; var a = Math.floor(V.w * k), b = Math.round(a * V.h / V.w), R = Math.min(w.devicePixelRatio || 1, 1.5); E.wF.style.width = a + 'px'; E.wF.style.height = b + 'px'; E.wF.style.setProperty('--u', a / V.w + 'px'); E.wF.className = mode; a = Math.max(2, Math.round(a * R)); b = Math.max(2, Math.round(a * V.h / V.w)); if (E.wC.width !== a || E.wC.height !== b) { E.wC.width = a; E.wC.height = b; } dirty = true; }
    function clock() { var n = new Date(), l = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'][li]; E.wK.children[0].textContent = n.getHours() + ':' + ('0' + n.getMinutes()).slice(-2); E.wK.children[1].textContent = n.toLocaleDateString(l, { month: 'long', day: 'numeric', weekday: 'long' }); }

    /* ───── 손과 마우스 ───── */
    function pointer() {
      var Q = {}, c = E.wC, gap = 0; function ids() { return Object.keys(Q); } function two() { var k = ids(); return Math.hypot(Q[k[0]].x - Q[k[1]].x, Q[k[0]].y - Q[k[1]].y); } function zoom(f) { cam.z = clamp(cam.z * f, .6, 2.2); E.zoom.value = Math.round(cam.z * 100); dirty = true; } function turn(dx, dy) { var k = 57.3 / (V.h * V.r * (V.w < V.h ? V.w / V.h : 1) * cam.z) * V.w / c.clientWidth; cam.lon = G.ease.wrap(cam.lon - dx * k / Math.max(.35, Math.cos(cam.lat * RAD))); cam.lat = clamp(cam.lat + dy * k, -80, 80); dirty = true; }
      c.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button) return; Q[e.pointerId] = { x: e.clientX, y: e.clientY }; try { c.setPointerCapture(e.pointerId); } catch (x) { } if (ids().length === 2) gap = two(); });
      c.addEventListener('pointermove', function (e) { var p = Q[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y, n = ids().length; p.x = e.clientX; p.y = e.clientY; if (n === 2) { var g = two(); zoom(g / Math.max(20, gap)); gap = g; dx /= 2; dy /= 2; } turn(dx, dy); });
      ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function (e) { delete Q[e.pointerId]; }); }); c.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaMode ? e.deltaY * 30 : e.deltaY, -60, 60) * .0022)); }, { passive: false });
      c.addEventListener('keydown', function (e) { var k = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key]; if (k) { e.preventDefault(); turn(k[0], k[1]); } else if (e.key === '+' || e.key === '=') zoom(1.1); else if (e.key === '-') zoom(1 / 1.1); });
    }

    /* ───── 내려받기 ───── 그릴 수 있는 크기인지는 실제로 잡힌 그림판의 화소로 확인한다 */
    function draw(s) { var c = d.createElement('canvas'), R = s[0] / V.w + 1e-7, gl = G.renderer.getContext(); c.width = s[0]; c.height = s[1]; var g = c.getContext('2d', { alpha: false }); if (!g) return null; pose(R); if (gl.isContextLost() || gl.drawingBufferWidth !== s[0] || gl.drawingBufferHeight !== s[1]) return null; paint(g, R, true); if (gl.isContextLost()) return null; return c; }
    function save() {
      if (busy) return; busy = true; button(); E.wM.textContent = ''; var my = token, m = mode, want = V.sizes[size[m]], tries = V.sizes.slice(0, size[m] + 1).reverse();
      /* 단추의 글이 바뀐 것을 먼저 보여 준 뒤 그린다 */
      setTimeout(function () {
        if (my !== token || m !== mode) { busy = false; if (X.on) button(); return; } var c = null, got = null; try { for (var i = 0; i < tries.length && !c; i++) { c = draw(tries[i]); got = tries[i]; } } catch (e) { console.warn('one-earth wallpaper: ' + e.message); c = null; } dirty = true; function end(s) { busy = false; if (my === token) { button(); E.wM.textContent = s; } } if (!c) { end(t('bad')); return; }
        c.toBlob(function (b) { c.width = c.height = 1; if (!b) { end(t('bad')); return; } var a = d.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'usannote-one-earth-' + m + '-' + got[0] + 'x' + got[1] + '.png'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); end(got === want ? t('saved', { s: dims(got) }) : t('small', { a: dims(want), b: dims(got) })); }, 'image/png');
      }, 40);
    }

    /* ───── 도는 시계 ───── 바뀐 것이 있을 때만 그린다 */
    function loop(now) {
      if (!X.on) return; requestAnimationFrame(loop); if (d.hidden) { last = now; if (playing) play(false); return; } var dt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now; X.dt = dt; if (now - clockT > 5000) { clockT = now; clock(); }
      if (playing) { markT += dt; P = Math.min(1, P + dt * speed / TURN); if (P >= 1) play(false); dirty = true; } if (+E.wR.value !== Math.round(P * 1000)) E.wR.value = Math.round(P * 1000);
      if (!dirty && !X.fade && !G.stale()) return; dirty = X.fade = false; paint(E.g, E.wC.width / V.w, false); X.frames = (X.frames || 0) + 1;
    }
    function others(v) { if (v) { els = [].filter.call(d.body.children, function (e) { return e !== X.el && e.tagName !== 'SCRIPT' && !e.inert; }); els.forEach(function (e) { e.inert = true; }); } else { (els || []).forEach(function (e) { e.inert = false; }); els = null; } }
    X.open = function (sk) {
      if (X.on) return; if (!X.el) build(); li = o.lang(); font = getComputedStyle(d.body).fontFamily; skin = sk; V = VIEW[mode]; X.on = true; X.dt = .016; last = 0; clockT = 0; token++; P = 1; playing = false; still.k = ''; mark = null; M.sel = null; G.foot(0, 0, 0); G.select(null); G.tint(null); G.dim(false); G.skin(skin, true); G.showPins(function () { return false; }); G.pinSel(-1); M.show = function (m) { if (!on.pins) return false; var x = o.show(m); return list.some(function (e) { return e.x === x && reached(e); }); };
      gather(); view(); X.el.hidden = false; root.classList.add('walling'); others(true); E.wM.textContent = ''; panel(); E.wO.scrollTop = 0; seat(); E.wX.focus({ preventScroll: true }); requestAnimationFrame(loop); if (d.fonts) Promise.all(['500', '600', '700'].map(function (k) { return d.fonts.load(k + ' 14px ' + font, '우산 One Earth'); })).then(function () { still.k = ''; lab = {}; dirty = true; }, function () { });
    };
    X.close = function () { if (!X.on) return; X.on = false; playing = false; busy = false; token++; X.el.hidden = true; root.classList.remove('walling'); others(false); o.closed(); };
    X.state = function () { return { mode: mode, src: src, on: on, skin: skin, P: P, playing: playing, speed: speed, items: list.length, ways: ways.length, seen: list.filter(reached).length, labels: Object.keys(lab).length, cam: cam, busy: busy }; }; X.seek = function (p) { play(false); P = clamp(p, 0, 1); dirty = true; }; X.draw = draw; return X;
  };
})();
