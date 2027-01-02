/* 우산노트 · commander-2d 3D 무대 v1.0.0 — 선택 단계(5)의 3D 훅. 고른 유적을 그 자리에서 3D 모형으로 세운다
   layer = C2D.layer({ on3d: C2D.stage3d(지도를 담은 상자) }); layer.select(key)
   · 모형과 그리기는 지금 있는 것을 그대로 부른다(assets/fx-modules/landmarks-3d.js, assets/monuments/, assets/alexander-fx/). 처음 고를 때만 내려받는다
   · m3 가 'mon' 인 핀 70종만 세운다. 'era:이름' 은 feat/history-10-asset-kit 이 합쳐지면 o.era 로 이어 붙인다. 나머지는 false 를 돌려주고 2D 그림이 크게 남는다
   · 1.4초에 다 짓는다(M04). 동작 줄이기에서는 지은 모습 그대로 멈춰 있다 */
(function (R) {
'use strict';
var D = document, ME = D.currentScript, BASE = new URL('.', ME.src).href, need = null, GL = null;
function js(u) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = new URL(u, BASE).href; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(u)); }; D.head.appendChild(s); }); }
function load() { return need || (need = (R.USANNOTE_LANDMARKS && USANNOTE_LANDMARKS.Kit ? Promise.resolve() : js('../fx-modules/landmarks-3d.js?v=1.1.0')).then(function () { return USANNOTE_LANDMARKS.builders['lydian-coin'] ? 0 : js('../monuments/monuments-models.js?v=1.5.4'); }).then(function () { return USANNOTE_LANDMARKS.builders['alx-library'] ? 0 : js('../alexander-fx/alexander-models.js?v=9744'); }).then(function () { return R.USANNOTE_MONUMENT_GL ? 0 : js('../monuments/monuments-gl.js?v=1.5.4'); }).then(function () { GL = USANNOTE_MONUMENT_GL.create(); if (!GL) throw new Error('webgl2'); return GL; }).catch(function (e) { console.warn('commander-2d 3D: ' + e.message); GL = null; return null; })); }
C2D.stage3d = function (box, o) {
  o = o || {}; var cv = null, g = null, cur = null, t0 = 0, bad = false, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function off() { if (cv) { cv.remove(); cv = g = null; } cur = null; }
  return function (e) {
    if (e.type === 'close') { off(); return false; }
    if (e.m3 && /^era:/.test(e.m3) && o.era) return o.era(e); if (e.m3 !== 'mon' || bad) return false;
    if (e.type === 'open' || cur !== e.id) { off(); cur = e.id; t0 = 0; load().then(function (G) { if (!G) bad = true; }); }
    if (bad) { off(); return false; } if (!GL || GL.lost) return 'wait';
    var z = GL.size(e.id, 0); if (!z) { off(); return false; } var px = Math.min(R.devicePixelRatio || 1, 1.5), H = e.h * 1.55, W = H * z.w / z.h; if (W > H * 1.7) { H *= H * 1.7 / W; W = H * z.w / z.h; }
    if (!cv) { cv = D.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'c2d-3d'; cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;filter:saturate(.58) brightness(.9)' /* 2D 와 같은 뮤트 톤 */; box.appendChild(cv); g = cv.getContext('2d'); t0 = performance.now(); }
    var w = Math.round(W * px), h = Math.round(H * px); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
    var t = (performance.now() - t0) / 1000, p = calm ? 1 : Math.min(1, .02 + t / 1.4); GL.draw(e.id, 0, p, -.55 + (calm ? 0 : t * .35), calm ? 1.2 : t % 1000, 0, g); cv.style.opacity = e.alpha; cv.style.transform = 'translate(' + (e.x - W / 2).toFixed(2) + 'px,' + (e.y - H * .92).toFixed(2) + 'px)'; return true;
  };
};
C2D.stage3d.load = load;
})(window);
