/* 우산노트 3D 지도 공용 플레이어 (2026-12-29)
   - 엔진이 노출한 window.__U3D(시각·재생상태·배속·toggle) / window.__seek / window.__setClean 만 사용
   - 엔진의 고증·좌표·셰이더·자막 타이밍 코드는 수정하지 않음
   - 페이지별 설정: window.__U3D_PAGE = { liveClean: true|false, langs: ['ko','en'] | null }
       · liveClean true(로마 v5)만 클린을 즉시 토글(__setClean), 나머지는 ?clean=1&t=.. 로 리로드(엔진 사양)
       · langs 에 'en' 이 있으면 KO | EN | 클린 3버튼, 없으면 자막 | 클린 2버튼 (언어는 ?lang=en 리로드) */
(function () {
  'use strict';
  var W = window, D = document;
  var P = W.__U3D_PAGE || {};
  var qs = new URLSearchParams(location.search);
  var cleanState = /^(1|true|yes)$/i.test(qs.get('clean') || '');
  var liveClean = P.liveClean === true;
  var hasLang = Array.isArray(P.langs) && P.langs.indexOf('en') >= 0;
  var lang = hasLang && String(qs.get('lang') || '').toLowerCase() === 'en' ? 'en' : 'ko';

  var ui = D.getElementById('u3d-ui');
  var playBtn = D.getElementById('u3dPlay');
  var range = D.getElementById('u3dRange');
  var timeEl = D.getElementById('u3dTime');
  var rateBtn = D.getElementById('u3dRate');
  var subsBtn = D.getElementById('u3dSubsBtn');
  var koBtn = D.getElementById('u3dKoBtn');
  var enBtn = D.getElementById('u3dEnBtn');
  var cleanBtn = D.getElementById('u3dCleanBtn');
  if (!ui || !playBtn || !range || !timeEl || !rateBtn) return;

  var DUR = 0, dragging = false, wasPlaying = false, lastTimeText = '';

  if (hasLang && lang === 'en') { try { D.documentElement.lang = 'en'; } catch (e) {} }

  function hook() { return W.__U3D || null; }
  function total() {
    var h = hook();
    var d = h && isFinite(+h.duration) ? +h.duration : 0;
    if (d > 1) DUR = d;
    return DUR;
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmt(s) {
    s = Math.max(0, Math.floor((+s || 0) + 0.001));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? (h + ':' + pad(m) + ':' + pad(sec)) : (m + ':' + pad(sec));
  }
  function paintTime(t) {
    var d = total();
    var txt = fmt(t) + ' / ' + fmt(d);
    if (txt !== lastTimeText) { lastTimeText = txt; timeEl.textContent = txt; }
    var pct = d > 0 ? Math.max(0, Math.min(100, (t / d) * 100)) : 0;
    range.style.setProperty('--u3d-fill', pct.toFixed(2) + '%');
    range.setAttribute('aria-valuetext', fmt(t) + ' / ' + fmt(d));
  }
  function paintPlay(p) {
    playBtn.setAttribute('data-playing', p ? '1' : '0');
    var label = p ? '일시정지' : '재생';
    if (playBtn.getAttribute('aria-label') !== label) playBtn.setAttribute('aria-label', label);
    playBtn.title = label + ' (Space)';
  }
  function paintMode() {
    if (subsBtn) subsBtn.setAttribute('aria-pressed', cleanState ? 'false' : 'true');
    if (koBtn) koBtn.setAttribute('aria-pressed', (!cleanState && lang === 'ko') ? 'true' : 'false');
    if (enBtn) enBtn.setAttribute('aria-pressed', (!cleanState && lang === 'en') ? 'true' : 'false');
    if (cleanBtn) cleanBtn.setAttribute('aria-pressed', cleanState ? 'true' : 'false');
  }
  function setRate(r, save) {
    r = (+r === 2) ? 2 : 1;
    var h = hook();
    if (h && 'rate' in h) h.rate = r;
    rateBtn.textContent = r + '×';
    rateBtn.setAttribute('data-rate', String(r));
    rateBtn.setAttribute('aria-label', '재생 속도 ' + (r === 2 ? '2배' : '1배') + ' (누르면 ' + (r === 2 ? '1배' : '2배') + ')');
    rateBtn.setAttribute('aria-pressed', r === 2 ? 'true' : 'false');
    rateBtn.title = '재생 속도 ' + r + '×';
    if (save) { try { sessionStorage.setItem('u3d_rate', String(r)); } catch (e) {} }
  }

  /* ── 재생/일시정지 ── */
  playBtn.addEventListener('click', function () {
    var h = hook();
    if (!h) return;
    h.toggle();
    paintPlay(!!h.playing);
  });

  /* ── 배속 1× / 2× ── */
  rateBtn.addEventListener('click', function () {
    var h = hook();
    if (!h) return;
    setRate((+h.rate === 2) ? 1 : 2, true);
  });

  /* ── 자막 / 클린 ── */
  function setClean(next) {
    next = !!next;
    if (liveClean) {
      if (typeof W.__setClean === 'function') W.__setClean(next);
      cleanState = next;
      try {
        var u = new URL(location.href);
        if (next) u.searchParams.set('clean', '1'); else u.searchParams.delete('clean');
        history.replaceState(null, '', u.href);
      } catch (e) {}
      paintMode();
    } else {
      var u2 = new URL(location.href);
      if (next) u2.searchParams.set('clean', '1'); else u2.searchParams.delete('clean');
      var h = hook();
      var t = h ? +h.time || 0 : 0;
      u2.searchParams.set('t', t.toFixed(2));
      try { sessionStorage.setItem('u3d_resume', '1'); } catch (e) {}
      location.href = u2.href;
    }
  }
  if (subsBtn) subsBtn.addEventListener('click', function () { if (cleanState) setClean(false); });
  if (cleanBtn) cleanBtn.addEventListener('click', function () { setClean(!cleanState); });

  /* ── 언어 KO / EN (?lang=en 리로드, 클린은 해제하고 자막 화면으로) ── */
  function setLang(next) {
    next = next === 'en' ? 'en' : 'ko';
    if (next === lang && !cleanState) return;
    var u = new URL(location.href);
    if (next === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
    u.searchParams.delete('clean');
    var h = hook();
    var t = h ? +h.time || 0 : 0;
    u.searchParams.set('t', t.toFixed(2));
    try { sessionStorage.setItem('u3d_resume', '1'); } catch (e) {}
    location.href = u.href;
  }
  if (koBtn) koBtn.addEventListener('click', function () { setLang('ko'); });
  if (enBtn) enBtn.addEventListener('click', function () { setLang('en'); });
  paintMode();

  /* 엔진의 C 키(로마는 즉시 토글)와 UI 상태 동기화 — 로마만 */
  addEventListener('keydown', function (e) {
    if (!liveClean) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyC') {
      cleanState = !cleanState;
      try {
        var u = new URL(location.href);
        if (cleanState) u.searchParams.set('clean', '1'); else u.searchParams.delete('clean');
        history.replaceState(null, '', u.href);
      } catch (err) {}
      paintMode();
    }
  });

  /* ── 스크럽 바 ── */
  function endScrub() {
    if (!dragging && !wasPlaying) return;
    dragging = false;
    var h = hook();
    if (wasPlaying && h && !h.playing) {
      if ((+h.time || 0) < total() - 0.05) h.toggle();
    }
    wasPlaying = false;
  }
  range.addEventListener('pointerdown', function () {
    var h = hook();
    if (h) wasPlaying = !!h.playing;
  });
  range.addEventListener('input', function () {
    var h = hook();
    if (!h) return;
    dragging = true;
    var v = +range.value;
    W.__seek(v);
    paintTime(v);
  });
  range.addEventListener('change', endScrub);
  addEventListener('pointerup', endScrub);
  addEventListener('pointercancel', endScrub);
  range.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown)$/.test(e.key)) {
      if (!dragging) {
        var h = hook();
        wasPlaying = !!(h && h.playing);
      }
    } else if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      playBtn.click();
    }
  });

  /* 오버레이 안에서 누른 키는 엔진 전역 단축키로 새지 않게 */
  ui.addEventListener('keydown', function (e) { e.stopPropagation(); });

  /* ── 시간·상태 동기 루프 ── */
  function loop() {
    requestAnimationFrame(loop);
    var h = hook();
    if (!h) return;
    var d = total();
    if (d > 1 && range.max !== String(d)) range.max = String(d);
    var t = +h.time || 0;
    if (!dragging) {
      if (Math.abs(+range.value - t) > 0.05) range.value = String(t);
      paintTime(t);
    }
    paintPlay(!!h.playing);
  }
  requestAnimationFrame(loop);

  /* ── 저장된 배속 복원 · 클린/언어 전환 후 자동 이어재생 ── */
  try {
    var sr = sessionStorage.getItem('u3d_rate');
    if (sr) setRate(+sr, false);
    if (sessionStorage.getItem('u3d_resume') === '1') {
      sessionStorage.removeItem('u3d_resume');
      var wait = setInterval(function () {
        var h = hook();
        if (h && W.__READY && +h.duration > 1) {
          clearInterval(wait);
          if (!h.playing && (+h.time || 0) < +h.duration - 0.05) h.toggle();
        }
      }, 120);
    }
  } catch (e) {}

  /* 엔진 준비 전에는 재생 버튼 비활성 표시 */
  playBtn.disabled = true;
  var waitHook = setInterval(function () {
    if (hook() && W.__READY) { clearInterval(waitHook); playBtn.disabled = false; }
  }, 100);
})();
