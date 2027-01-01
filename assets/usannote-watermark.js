/* 우산노트 그림용 서명 v1.1 (2027-01-01) — 3D 영상 지도 9편 · 쇼츠 · 새 영상 · PNG 와 PDF 출력물이 함께 쓴다 (규격 S25 · S27)

   왼쪽에 슬림한 한 줄 우산(안쪽 = 작품 색 60%, 선 = 연회색 55%), 오른쪽에 usannote.com(연회색 50%).
   우산은 처음 한 번만 펴지고 그 뒤로 0·1 비가 끝없이 내린다. 우산 도형과 비는 홈·공용 셸과 같은 코드(usannote-logo-live.js)를 쓰므로 그 파일을 먼저 부른다.
   색(연회색·투명도)은 여기 INK · TEXT · LINE 과 assets/shell/usn-shell.css 의 '1. 서명', assets/core-v3.js 의 clean(지도 촬영 화면) 세 곳을 함께 고친다.

   쓰는 법
     var mark = UsanWatermark('#A3625A');                       mark(ctx, t, 1920 - 34, 1080 - 26, 25)   → 2D 캔버스. t 는 영상 전체의 시작부터 센 초, 좌표는 오른쪽 아래, 마지막은 글자 크기
     var BRAND = UsanWatermark.film(gl, '#A3625A', { size: 28, font: SANS });   매 프레임 BRAND.at(t) 를 put() 에 넘긴다 → WebGL 영상
     UsanWatermark.ready().then(function () { UsanWatermark.stamp(ctx, UsanWatermark.color(), 오른쪽, 아래, 글자 크기); });       퀴즈 공유 그림 · 단어장 PDF 에 찍는 펴진 우산(정지 그림)
     UsanWatermark.html(색)   인쇄하는 쪽에 넣는 서명(ready 뒤에 부른다)

   촬영 화면(?clean=1 · ?wm=1)에서는 같은 시각이면 언제나 같은 그림이라 구간을 나눠 뽑아도 이어진다.
   보통 화면에서 재생 막대를 멀리 옮기면 처음부터 다시 셈하지 않고, 이미 비가 내리던 모습에서 이어 간다. 동작 줄이기에서는 멈춘 그림이다. */
(function (W) {
  'use strict';
  if (W.UsanWatermark) return;
  var INK = '#D3D7DE', TEXT = .5, LINE = .55, FILL = .6, FPS = 60, INTRO = 3, WIDE = 2.654, GAP = 2.63, MID = 1.451, LOW = 2.302;
  var EXACT = /[?&](clean|wm)=(1|true|yes)\b/i.test(W.location ? W.location.search : ''), CALM = false;
  try { CALM = !EXACT && W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }

  /* 시각 t 의 비와 우산 */
  function clock(seed) {
    var L = W.UsanLogoLive, w = null, n = 0;
    return function (t) {
      var k = Math.max(0, Math.round(t * FPS));
      if (CALM) return w || (w = new L.World(1, true).run(L.STILL));
      if (w && !EXACT && k > INTRO * FPS && (k < n || k - n > 2 * FPS)) { w = new L.World(seed + k, true).run(3); n = k; }      /* 멀리 건너뜀 */
      if (!w || k < n) { w = new L.World(seed); n = 0; if (!EXACT && k > 10 * FPS) { w = new L.World(seed, true).run(3); n = k; } }
      for (; n < k; n++) w.run(1 / FPS);
      return w;
    };
  }
  function painter(color, o) {
    o = o || {}; var L = W.UsanLogoLive, at = o.world ? function () { return o.world; } : clock(o.seed || 7), rain = rgb(color).map(function (v) { return Math.round(v * .45 + 255 * .55); });
    var off = document.createElement('canvas'), q = off.getContext('2d'), font = o.font || '"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    function face(g, fs) { g.font = '700 ' + fs + 'px ' + font; }
    function draw(g, t, right, bottom, fs) {
      var w = at(t), p = w.pose(), s = L.shape(p ? p.k : 1, p ? p.dy : 0), B = Math.round(fs * WIDE);
      if (off.width !== B) off.width = off.height = B;
      q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, B, B); w.draw(q, B, { rain: rain, k: 1 });
      g.save(); face(g, fs); g.textBaseline = 'middle'; g.textAlign = 'left';
      var x = right - g.measureText('usannote.com').width - fs * GAP, y = bottom - fs * LOW;
      g.drawImage(off, x, y);
      g.globalAlpha = TEXT; g.fillStyle = INK; g.fillText('usannote.com', x + fs * GAP, y + fs * MID);
      g.translate(x, y); g.scale(B / 64, B / 64); if (p && p.rot) { g.translate(32, 44); g.rotate(p.rot * Math.PI / 180); g.translate(-32, -44); }
      g.globalAlpha = FILL; g.fillStyle = color; g.fill(new Path2D(s[0]));
      g.globalAlpha = LINE; g.strokeStyle = INK; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(s[0] + s[1]));
      g.restore();
    }
    draw.width = function (g, fs) { g.save(); face(g, fs); var v = g.measureText('usannote.com').width + fs * GAP; g.restore(); return v; };
    return draw;
  }
  /* 영상 엔진의 put(그림, x, y, 정렬, 투명도) 이 읽는 모양 { t, w, h, pad, tw, base }. base 는 글자 밑줄이다 */
  function film(gl, color, o) {
    o = o || {}; var fs = o.size || 28, pad = Math.ceil(fs * .3), c = document.createElement('canvas'), g = c.getContext('2d'), draw = painter(color, o), last = -1, tw = draw.width(g, fs);
    c.width = Math.ceil(tw) + pad * 2; c.height = Math.ceil(fs * WIDE) + pad * 2;
    var T = { t: gl.createTexture(), w: c.width, h: c.height, pad: pad, tw: tw, base: pad + fs * 1.8, size: fs };
    gl.bindTexture(gl.TEXTURE_2D, T.t);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
    T.at = function (t) {
      var k = Math.max(0, Math.round(t * FPS)); if (k === last) return T; last = k;
      g.clearRect(0, 0, c.width, c.height); draw(g, t, pad + tw, pad + fs * LOW, fs);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      return T;
    };
    return T;
  }
  /* ───── 정지 그림 · 인쇄 ───── */
  /* 지금 쪽의 작품 색. 홈의 전체 탭처럼 색이 없으면 메인 네이비 */
  function color() { var c = W.getComputedStyle(document.documentElement).getPropertyValue('--usn-cat').trim(); return /^#[0-9a-f]{6}$/i.test(c) ? c : '#56779B'; }
  var HERE = document.currentScript && document.currentScript.src, wait = null;
  /* 우산 도형과 비(usannote-logo-live.js)가 없으면 불러온다 */
  function ready() {
    if (W.UsanLogoLive) return Promise.resolve();
    return wait || (wait = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = new URL('usannote-logo-live.js?v=2.9.1', HERE || W.location.origin + '/assets/').href; s.onload = ok; s.onerror = function () { wait = null; no(new Error('logo')); }; document.head.appendChild(s); }));
  }
  /* 캔버스에 배율이 걸려 있으면 실제 화소 크기로 그려 우산과 비가 흐려지지 않는다 */
  function stamp(g, c, right, bottom, fs, font) {
    var L = W.UsanLogoLive, m = g.getTransform(), z = Math.hypot(m.a, m.b) || 1, w = new L.World(7, true).run(L.STILL);
    g.save(); g.setTransform(1, 0, 0, 1, m.e, m.f); g.shadowColor = 'transparent'; painter(c, { font: font, world: w })(g, 0, right * z, bottom * z, fs * z); g.restore();
  }
  function html(c) {
    var p = W.UsanLogoLive.shape(1, 0);
    return '<span style="display:inline-flex;align-items:center;gap:.3em;font-weight:700;line-height:1;color:' + INK + '"><svg aria-hidden="true" viewBox="0 0 64 64" style="display:block;width:2.654em;height:2.654em;margin:-.6em -.3em;fill:none;stroke:' + INK + ';stroke-opacity:' + LINE + ';stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"><path style="fill:' + c + ';fill-opacity:' + FILL + '" d="' + p[0] + '"/><path d="' + p[1] + '"/></svg><span style="opacity:' + TEXT + '">usannote.com</span></span>';
  }
  painter.ready = ready; painter.stamp = stamp; painter.html = html; painter.color = color;
  painter.film = film; painter.INK = INK; painter.TEXT = TEXT; painter.version = '1.1';
  W.UsanWatermark = painter;
})(window);
