/* v5.3 화면 그리기. poster_gen.py 가 빈 쪽에 넣어 부른다. 겹: 배경 → 비 → 오브젝트 → 글 → 서명
   서명(우산 + usannote.com)은 저장소의 assets/usannote-watermark.js 를 그대로 쓰고 여기서 새로 그리지 않는다(규격 S25 · S28) */
(function () {
  'use strict';
  var PI2 = Math.PI * 2, S = null;
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ctx(c) { return c.getContext('2d', { willReadFrequently: true }); }
  function ss(a, b, t) { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
  function rng(s) { return function () { s = (s + 0x6D2B79F5) | 0; var a = Math.imul(s ^ s >>> 15, 1 | s); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a; return ((a ^ a >>> 14) >>> 0) / 4294967296; }; }
  function image(u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('그림을 읽지 못함')); }; i.src = u; }); }
  /* 그려진 자리: 투명도가 min 보다 큰 화소의 바깥 상자 [x0, y0, x1, y1) */
  function ink(c, min) {
    var w = c.width, h = c.height, x0 = w, y0 = h, x1 = 0, y1 = 0, d = ctx(c).getImageData(0, 0, w, h).data, x, y, i = 3;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++, i += 4) if (d[i] > min) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; }
    return x1 ? [x0, y0, x1, y1] : null;
  }
  async function fonts(list) { for (var f of list) { var a = new FontFace(f[0], 'url(' + f[1] + ')', { weight: f[2] }); await a.load(); document.fonts.add(a); } }

  /* ── 배경: 왼쪽(커버는 위)은 어둡고, 가운데로 band, 오브젝트 뒤에서 color 가 번진다. 실수로 셈해 잔 점을 섞어 띠가 생기지 않게 한다 */
  function back(W, H, axis, band, color, o) {
    var c = cv(W, H), g = ctx(c), m = g.createImageData(W, H), d = m.data, cx = (o[0] + o[2]) / 2, cy = (o[1] + o[3]) / 2, R = Math.max(o[2] - o[0], o[3] - o[1]) * .56, r = rng(S.spec.seed), x, y, i = 0, q;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var t = axis[0] * x / W + axis[1] * y / H, k = .34 + .60 * ss(.02, .58, t), dx = (x - cx) / R, dy = (y - cy) / R, e = Math.exp(-(dx * dx + dy * dy) * 1.35) * .46, u = x / W * 2 - 1, v = y / H * 2 - 1, z = 1 - .34 * ss(.75, 1.9, u * u + v * v);
      for (q = 0; q < 3; q++) d[i++] = (band[q] * k + color[q] * e) * z + r() + r() - .5;
      d[i++] = 255;
    }
    g.putImageData(m, 0, 0); return c;
  }
  /* ── 장면 한 장을 화면 가득 까는 편(ep.scene). 글이 놓이는 쪽은 밝기만 남기고 band 색으로 눌러 글을 읽히게 하고, 장면 쪽은 대비만 조금 올린다 */
  function stageBack(W, H, axis, band, im, shade) {
    var c = cv(W, H), g = ctx(c); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); var m = g.getImageData(0, 0, W, H), d = m.data, top = Math.max.apply(0, band), r = rng(S.spec.seed), x, y, q, i = 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++, i += 4) {
      var t = axis[0] * x / W + axis[1] * y / H, a = 1 - ss(shade[0], shade[1], t), l = (d[i] * .30 + d[i + 1] * .59 + d[i + 2] * .11) / 255, u = x / W * 2 - 1, v = y / H * 2 - 1, z = 1 - .22 * ss(.9, 2, u * u + v * v), e = (r() + r() - 1) * .8, dim = 1 - .62 * a, tone = (16 + 74 * l) / top;
      for (q = 0; q < 3; q++) { var n = d[i + q] / 255, f = l + (n - l) * 1.16; f = f + (f * f * (3 - 2 * f) - f) * .62; d[i + q] = (f * 255 * dim * (1 - a) + band[q] * tone * a) * z + e; }
    }
    g.putImageData(m, 0, 0); return c;
  }
  /* ── 수직 0·1 비: 숫자 하나와 바로 위로 곧게 뻗은 꼬리. 글, 서명, 오브젝트를 비켜 선다 */
  function rain(W, H, k, color, avoid, obj, lit) {
    /* lit: 장면을 까는 편의 바탕. 밝은 하늘이나 불빛 위에서는 비가 묻히므로 어두운 자리에만 내린다 */
    var s = S.spec.rain, r = rng(S.spec.seed), c = cv(W, H), g = ctx(c), n = s.count, drops = [], a = ctx(obj).getImageData(0, 0, W, H).data, tone = color.map(function (v) { return Math.round(v * .45 + 255 * .55); }), col = [], i, j;
    for (i = 0; i < n; i++) col.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); var t = col[i]; col[i] = col[j]; col[j] = t; }
    function R(p) { return p[0] + (p[1] - p[0]) * r(); }
    function free(b) {
      var m = 7 * k; if (b[0] < m || b[1] < m || b[2] > W - m || b[3] > H - m) return false;
      if (avoid.some(function (v) { return b[0] < v[2] + m * 2 && b[2] > v[0] - m * 2 && b[1] < v[3] + m * 2 && b[3] > v[1] - m * 2; })) return false;
      if (drops.some(function (o) { var v = o.box; return b[0] < v[2] + m && b[2] > v[0] - m && b[1] < v[3] + m && b[3] > v[1] - m; })) return false;
      for (var y = b[1]; y < b[3]; y += 2 * k) for (var x = b[0]; x < b[2]; x += 2 * k) { var at = (Math.round(y) * W + Math.round(x)) * 4; if (a[at + 3] > 24 || lit && lit[at] * .30 + lit[at + 1] * .59 + lit[at + 2] * .11 > 96) return false; }
      return true;
    }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (i = 0; i < n; i++) {
      for (j = 0; j < 4000; j++) {
        var fs = R(s.digit) * k, tail = R(s.tail) * k, lane = j < 400 ? (col[i] + r()) / n : r(), x = Math.round(lane * W), y = Math.round(r() * H), b = [x - fs * .36, y - fs * .74 - tail, x + fs * .36, y + fs * .04];
        if (free(b)) break;
      }
      if (j === 4000) throw new Error('비를 놓을 빈자리가 모자랍니다: ' + i + '번째');
      var al = R(s.alpha), w = i % 3 === 2 ? [255, 255, 255] : tone, top = y - fs * .74, ch = r() < .5 ? '0' : '1';
      g.font = '800 ' + fs + 'px "PG Rain"'; g.fillStyle = 'rgba(' + w + ',' + al + ')'; g.fillText(ch, x, y);
      var gr = g.createLinearGradient(0, top - tail, 0, top); gr.addColorStop(0, 'rgba(' + w + ',' + al * .07 + ')'); gr.addColorStop(1, 'rgba(' + w + ',' + al * .8 + ')');
      var tw = Math.max(2, Math.round(fs * .17)), ty = Math.round(top); g.fillStyle = gr; g.fillRect(x - (tw >> 1), ty - Math.round(tail), tw, Math.round(tail));
      drops.push({ box: b, tail: tail / k, ch: ch });
    }
    return { c: c, drops: drops };
  }
  /* ── 글 한 줄: 너비에 맞는 가장 큰 크기 */
  var probe = ctx(cv(8, 8));
  function fit(text, font, lim, width, track, k) {
    function m(fs) { probe.font = '700 ' + fs + 'px ' + font; probe.letterSpacing = track * fs + 'px'; var q = probe.measureText(text); return { l: q.actualBoundingBoxLeft, r: q.actualBoundingBoxRight - track * fs, a: q.actualBoundingBoxAscent, d: q.actualBoundingBoxDescent }; }
    var q = m(1000), fs = Math.min(lim[1] * k, Math.floor(width / (q.l + q.r) * 1000 * 10) / 10), fits = fs >= lim[0] * k; if (!fits) fs = lim[0] * k;
    q = m(fs); return { text: text, font: font, fs: fs, track: track, m: q, fits: fits, w: q.l + q.r };
  }
  function layout(F, k, ep, lang) {
    var T = F.text, t = fit(ep.impact, '"PG Title"', T.title, T.w * k, S.spec.title.tracking, k), s = fit(ep.sub[lang], '"PG Sub ' + lang + '"', T.sub, T.w * k, 0, k), g = S.spec.title.gap * k;
    /* 세로 자리는 영문 1줄만으로 정한다. 언어가 바뀌어도 영문은 1px 도 움직이지 않는다 */
    t.y = Math.round((T.cy - 28) * k + (t.m.a - t.m.d) / 2); t.x = T.x * k + t.m.l; s.x = T.x * k + s.m.l; s.y = Math.round(t.y + t.m.d + g + s.m.a);
    return { title: t, sub: s };
  }
  function line(g, o, colors, shadow, k) {
    g.save(); g.font = '700 ' + o.fs + 'px ' + o.font; g.letterSpacing = o.track * o.fs + 'px'; g.textBaseline = 'alphabetic';
    if (shadow) { g.shadowColor = 'rgba(0,0,0,.62)'; g.shadowBlur = 7 * k; g.shadowOffsetY = 3.5 * k * (g.getTransform().d); }
    var q = g.createLinearGradient(0, o.y - o.m.a, 0, o.y + o.m.d); q.addColorStop(0, colors[0]); q.addColorStop(1, colors[1]); g.fillStyle = q; g.fillText(o.text, o.x, o.y); g.restore();
  }
  function textBox(l, k) { return [Math.min(l.title.x - l.title.m.l, l.sub.x - l.sub.m.l), l.title.y - l.title.m.a, Math.max(l.title.x + l.title.m.r, l.sub.x + l.sub.m.r), l.sub.y + l.sub.m.d]; }
  /* ── 서명: 먼저 따로 찍어 실제로 그려진 상자를 재고, 오른쪽 · 아래 여백이 규격과 1px 도 다르지 않게 놓는다 */
  function mark(color, fs) {
    var w = Math.ceil(fs * 14), h = Math.ceil(fs * 5), c = cv(w, h); UsanWatermark.stamp(ctx(c), color, w - fs, h - fs, fs, '"PG Mark"'); var b = ink(c, 20), o = cv(b[2] - b[0], b[3] - b[1]); ctx(o).drawImage(c, -b[0], -b[1]); return o;
  }

  window.PG = {
    init: async function (spec, files) { S = { spec: spec }; await fonts(files); },
    /* 언어와 상관없는 겹. 비는 모든 언어의 글 자리를 한꺼번에 비켜 서므로 5개 언어에서 같은 자리에 내린다 */
    base: async function (F, ep, theme, src, langs, plate) {
      var W = F.w, H = F.h, k = Math.min(W, H) / 720, im = await image(src), raw = cv(im.naturalWidth, im.naturalHeight); ctx(raw).drawImage(im, 0, 0);
      var b = ink(raw, 40), bw = b[2] - b[0], bh = b[3] - b[1], p = Object.assign({ scale: 1, dx: 0, dy: 0 }, ep.place && ep.place[F.key]), z = Math.min(F.object[2] * k / bw, F.object[3] * k / bh) * p.scale;
      var ox = (F.object[0] + F.object[2] / 2 + p.dx) * k - bw * z / 2, oy = (F.object[1] + F.object[3] / 2 + p.dy) * k - bh * z / 2, obj = cv(W, H), g = ctx(obj); g.imageSmoothingQuality = 'high'; g.drawImage(raw, ox - b[0] * z, oy - b[1] * z, raw.width * z, raw.height * z);
      /* 장면을 까는 편: src 는 병사 · 상륙정(R)과 폭발(G)의 자리를 적은 판이라 화면에 그대로 겹치고, 그리지는 않는다 */
      if (plate) { plate = await image(plate); g.clearRect(0, 0, W, H); g.drawImage(raw, 0, 0, W, H); z = W / plate.naturalWidth; ox = b[0] * W / raw.width; oy = b[1] * H / raw.height; }
      var w = S.spec.watermark, mk = mark(theme.color, w.base * w.scale * k), full = mark(theme.color, w.base * k), wx = W - Math.round(F.wm.right * k) - mk.width, wy = H - Math.round(F.wm.bottom * k) - mk.height, wb = [wx, wy, wx + mk.width, wy + mk.height];
      var L = {}; langs.forEach(function (l) { L[l] = layout(F, k, ep, l); });
      var avoid = langs.map(function (l) { return textBox(L[l], k); }).concat([wb]), box = plate ? [ox, oy, b[2] * W / raw.width, b[3] * H / raw.height] : [ox, oy, ox + bw * z, oy + bh * z]; if (F.badge) avoid.push([W - 200 * k, H - S.spec.badge.clear * k, W, H]);
      var sb = plate && stageBack(W, H, F.axis, hex(theme.band), plate, F.shade), rn = rain(W, H, k, hex(theme.color), avoid, obj, sb && ctx(sb).getImageData(0, 0, W, H).data), c = sb || back(W, H, F.axis, hex(theme.band), hex(theme.color), box); g = ctx(c); g.drawImage(rn.c, 0, 0); if (!plate) g.drawImage(obj, 0, 0);
      /* 서명 뒤의 옅은 어둠: 밝은 돌이나 물결 위에서도 읽히게 한다. 색과 투명도는 규격 그대로 둔다 */
      g.save(); g.translate((wb[0] + wb[2]) / 2, (wb[1] + wb[3]) / 2); g.scale(mk.width * .80, mk.height * 1.7); var q = g.createRadialGradient(0, 0, 0, 0, 0, 1), bd = hex(theme.band).map(function (v) { return Math.round(v * .35); }); q.addColorStop(0, 'rgba(' + bd + ',.52)'); q.addColorStop(.5, 'rgba(' + bd + ',.30)'); q.addColorStop(1, 'rgba(' + bd + ',0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
      var wl = cv(W, H); ctx(wl).drawImage(mk, wx, wy); S.b = { F: F, k: k, c: c, obj: obj, rain: rn.c, wm: wl, L: L, color: theme.color };
      return { k: k, drops: rn.drops, objectBox: box, wmBox: wb, wmRatio: mk.width / full.width, source: plate ? [plate.naturalWidth, plate.naturalHeight] : [raw.width, raw.height], zoom: z };
    },
    lang: function (l) {
      var b = S.b, W = b.F.w, H = b.F.h, c = cv(W, H), g = ctx(c), L = b.L[l], C = S.spec.title, P = Math.round(Math.min(W, H) * .25), t = cv(W + 2 * P, H + 2 * P), q = ctx(t);
      g.drawImage(b.c, 0, 0); line(g, L.title, C.ivory, true, b.k); line(g, L.sub, C.gold, true, b.k); g.drawImage(b.wm, 0, 0); b.final = c;
      q.translate(P, P); line(q, L.title, C.ivory, false, b.k); line(q, L.sub, C.gold, false, b.k); b.text = t;      /* 검사용: 화면 밖까지 넓힌 판에 글만 */
      function r(o) { return { text: o.text, fs: o.fs / b.k, fits: o.fits, box: [o.x - o.m.l, o.y - o.m.a, o.x + o.m.r, o.y + o.m.d] }; }
      return { pad: P, title: r(L.title), sub: r(L.sub) };
    },
    png: async function (what) { var c = S.b[what], b = await new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); return await new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result.split(',')[1]); }; f.readAsDataURL(b); }); }
  };
})();
