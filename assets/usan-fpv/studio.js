/* 우산노트 · USAN FPV ENGINE v1.0 · 제작 (2027-01-02) — 화면 비율 · [FPV ON/OFF] 안내 · 한 장씩 뽑기
   · [FPV ON/OFF] 안내는 규격 S39 그대로: ▶ 를 누른 직후 나타나 머문 뒤 사라진다. 머무는 시간은 assets/hud-config.json 의 fpvHintMs(3000~5000) 한 곳에서 읽고, 없으면 4초
   · 한 장씩 뽑기: 흐른 시간을 재지 않고 1/fps 초씩 나아가므로 기기가 느려도 같은 그림이다. 촬영하는 동안 이벤트는 울리지 않고 목록(cues)으로 돌려준다
   · MP4 는 공용 assets/ambient/mp4-save.js(USN_MP4) 를 부른다. 서명은 공용 assets/usannote-watermark.js(UsanWatermark) 를 부른다. 여기서 따로 만들지 않는다 */
(function (root) {
'use strict';
var SIZES = { '16:9': { w: 1920, h: 1080 }, '9:16': { w: 1080, h: 1920 } }, FPS = [24, 30, 60];
function size(ratio, short) { var s = SIZES[ratio]; if (!s) throw new Error('USAN_FPV: 비율은 16:9 또는 9:16 입니다'); var k = (short || 1080) / 1080; return { w: Math.round(s.w * k / 2) * 2, h: Math.round(s.h * k / 2) * 2 }; }
/* 화면 안에 비율을 지켜 앉히기 → { x, y, w, h }. ratio 가 없으면 화면 전체 */
function frame(ratio, W, H) { if (!ratio) return { x: 0, y: 0, w: W, h: H }; var s = SIZES[ratio], a = s.w / s.h, w = Math.min(W, H * a), h = w / a; return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) }; }

/* [FPV ON/OFF] 단추. button: data-usn-fpv 를 붙인 단추. show() 는 ▶ 를 누른 그 자리에서 부른다 */
function hint(button, engine, o) {
  o = o || {}; var ms = 4000, h = null, clean = !!o.clean; button.setAttribute('data-usn-fpv', ''); button.style.transition = 'none'; button.classList.add('ufpv-hint'); void button.offsetWidth; button.style.transition = ''; button.type = 'button'; if (clean) { button.hidden = true; return { show: function () {}, paint: function () {}, get ms() { return ms; } }; }
  function paint() { var v = engine.active(); button.textContent = 'FPV ' + (v ? 'ON' : 'OFF'); button.setAttribute('aria-pressed', v); } function hide() { button.classList.remove('see'); button.tabIndex = -1; } function show() { paint(); clearTimeout(h); button.classList.add('see'); button.tabIndex = 0; h = setTimeout(hide, ms); }
  if (o.config) fetch(o.config).then(function (r) { return r.ok ? r.json() : {}; }).then(function (c) { if (c.fpvHintMs) ms = Math.max(3000, Math.min(5000, c.fpvHintMs)); }).catch(function () {});
  button.addEventListener('click', function () { if (o.toggle) o.toggle(); else engine.toggle(); show(); }); engine.on('onFpvToggle', paint); hide(); paint(); return { show: show, hide: hide, paint: paint, get ms() { return ms; } };
}

/* 한 장씩 뽑기. o: { engine, draw(구도, 시각들, 크기) 그리기, canvas, mode, more, fps, seconds, ratio, short, script(초, 모드) 조종 입력, path 기록한 길 파일, sign 서명 색(없으면 서명 없음), each(장, 그림판) 한 장이 끝날 때마다(Promise 가능) }
   → { frames, start:{ mode, environment }, cues:[이벤트], size, fps } . 끝나면 엔진의 시계와 자리는 시작할 때로 돌아간다 */
function capture(o) {
  var E = o.engine, fps = o.fps || 30, s = size(o.ratio || '16:9', o.short), sec = o.seconds || 15, n = Math.round(sec * fps), i = 0, cv, g, mark = null, stopped = false, was = { mode: E.mode(), on: E.active(), lod: E.lod.bias }; if (FPS.indexOf(fps) < 0) throw new Error('USAN_FPV: 초당 24 · 30 · 60장입니다');
  cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; g = cv.getContext('2d', { alpha: false }); E.hush(true); if (o.script) E.script(o.script); else E.script(function () { return {}; });
  var more = Object.assign({}, o.more, (o.mode || was.mode) === 'CINEMATIC' ? { seconds: o.loop || sec } : null); E.reset(o.mode || was.mode, more); E.hush(true); /* 앞 모드를 닫으며 난 이벤트는 목록에 넣지 않는다 */ var start = { mode: E.mode(), environment: E.state().environment }; if (o.path) E.replay(o.path);
  function done() { var cues = E.hush(false) || []; E.script(null); E.lod.bias = was.lod; if (o.after) o.after(was); return { frames: i, cues: cues, start: start, size: s, fps: fps }; }
  function next() {
    if (i >= n || stopped) return Promise.resolve(done()); var P = i ? E.update(1 / fps) : E.pose, t = i / fps; P.veil = 0; if (!i) o.draw(P, { t: 0, world: E.now().world, still: true }, s); /* 첫 장은 두 번 그린다: 그림자와 셰이더가 자리를 잡은 뒤부터 뽑는다 */ o.draw(P, { t: t, world: E.now().world, still: true }, s); g.drawImage(o.canvas, 0, 0, s.w, s.h); if (o.sign) { mark = mark || root.UsanWatermark(o.sign); mark(g, t, s.w - Math.min(s.w, s.h) * .031, s.h - Math.min(s.w, s.h) * .024, Math.min(s.w, s.h) * .023); }
    return Promise.resolve(o.each ? o.each(i++, cv, n) : i++).then(next);
  }
  var job = Promise.resolve().then(next).catch(function (e) { done(); throw e; }); job.stop = function () { stopped = true; }; return job;
}
/* MP4 로 저장 → Blob. 쓸 수 없는 브라우저에서는 오류(부르는 쪽이 한 장씩 저장으로 바꾼다) */
function mp4(o) {
  var s = size(o.ratio || '16:9', o.short), fps = o.fps || 30, M = root.USN_MP4; if (!M) return Promise.reject(new Error('mp4-save.js'));
  return M.codec(s.w, s.h, fps, o.rate || 16e6, { latencyMode: 'quality' }).then(function (c) {
    if (!c) throw new Error('H.264'); var L = [], head = null, bad = null, V = new VideoEncoder({ output: function (k, m) { var d = new Uint8Array(k.byteLength); k.copyTo(d); L.push({ data: d, key: k.type === 'key', f: Math.round(k.timestamp * fps / 1e6) }); if (m && m.decoderConfig && m.decoderConfig.description) head = new Uint8Array(m.decoderConfig.description.buffer || m.decoderConfig.description); }, error: function (e) { bad = e; } }); V.configure(c);
    var job = capture(Object.assign({}, o, { each: function (i, cv, n) { if (bad) throw bad; var f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); V.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); if (o.progress) o.progress((i + 1) / n); return V.encodeQueueSize > 6 ? new Promise(function (r) { (function w() { V.encodeQueueSize > 2 ? setTimeout(w, 4) : r(); })(); }) : i % 4 ? null : new Promise(function (r) { setTimeout(r, 0); }); } }));
    if (o.onjob) o.onjob(job); return job.then(function (r) { return V.flush().then(function () { V.close(); if (bad) throw bad; r.blob = M.mux(s.w, s.h, fps, Array.from(head), L); return r; }); });
  });
}
var api = { sizes: SIZES, size: size, frame: frame, hint: hint, capture: capture, mp4: mp4 };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.USAN_FPV_PARTS = root.USAN_FPV_PARTS || {}).studio = api;
})(typeof window !== 'undefined' ? window : globalThis);
