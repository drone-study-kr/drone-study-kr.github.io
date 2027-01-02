/* USAN WAR GLOBE · 재활용 훅. 목록은 data/hooks.json 하나(뜻은 docs/USAN_WAR_GLOBE.md 4장)
   · links  이미 있는 작품(1·2차 세계대전 지도와 3D, 12대 해전)으로 가는 길. 글과 그림을 복사하지 않고 주소로만 잇는다
   · narr   2차 세계대전 지도의 녹음 해설. 파일이 있는 언어만 켠다
   · sfx    USAN_AUDIO 엔진(assets/usan-audio/). 아직 합쳐지지 않은 가지에서는 on 이 false 이고 요청을 보내지 않는다. 켜지면 ▶ 를 누른 뒤부터 사건의 소리를 ID 로 부른다 */
(function () {
  'use strict';
  var w = window, d = document, J = null, el = null, now = null, tell = function () { }, HERE = d.currentScript.src;
  function script(u) { return new Promise(function (ok, no) { var s = d.createElement('script'); s.src = new URL(u, HERE).href; s.onload = ok; s.onerror = no; d.head.appendChild(s); }); }
  var H = w.WG_HOOKS = {
    init: function (json, on) { J = json; tell = on || tell; if (J.audio.on && !w.USAN_AUDIO) script(J.audio.guard).then(function () { return script(J.audio.script); }).then(function () { tell(); }, function () { }); return H; },
    link: function (id, lang) { var x = J.links[id]; return x && { id: id, n: x.n, img: x.img, audio: x.audio ? x.audio[lang] || null : undefined, h: x.h ? x.h + (x.h.indexOf('?') < 0 ? '?' : '&') + 'lang=' + lang : null }; },
    layer: function (k) { return J.layer[k] || []; },
    /* 효과음. 엔진이 없으면 아무 일도 하지 않는다 */
    armed: false, sfx: function (id) { var A = w.USAN_AUDIO; if (now && now !== id && A) A.stop(now, .8); now = null; if (!H.armed || !A || !id) return false; now = id; A.play(id); setTimeout(function () { if (now === id) { A.stop(id, 1.6); now = null; } }, 5200); return true; },
    hush: function () { if (w.USAN_AUDIO && now) w.USAN_AUDIO.stop(now, .4); now = null; H.armed = false; },
    settings: function (box, lang) { if (w.USAN_AUDIO) w.USAN_AUDIO.settings(box, { lang: lang }); },
    /* 해설. 누른 그 click 안에서 바로 재생한다(A06) */
    talking: function () { return !!el && !el.paused; },
    talk: function (src) { if (!el) { el = new Audio(); el.preload = 'none'; ['play', 'pause', 'ended', 'error'].forEach(function (e) { el.addEventListener(e, function () { tell(); }); }); if (w.USAN_AUDIO) w.USAN_AUDIO.narration(el); } if (!el.paused) { el.pause(); return; } var u = new URL(src, HERE).href; if (el.src !== u) el.src = u; el.muted = false; var p = el.play(); if (p && p.catch) p.catch(function () { tell(); }); },
    quiet: function () { if (el && !el.paused) el.pause(); }
  };
})();
