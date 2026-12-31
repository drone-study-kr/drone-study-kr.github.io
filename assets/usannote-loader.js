/* 우산노트 로딩 화면 v1.0 (2026-12-31)
   각 편이 이미 갖고 있는 로딩 칸(지도 #usBoot · 명작관 #load · 스페셜 #boot)에 라이브 아이콘을 넣는다.
   언제 사라질지는 지금처럼 각 편이 정하고, 이 파일은 칸이 사라지면 그리기를 끝낸다.
   로딩 칸이 없는 편은 파일을 다 읽을 때까지만 같은 화면을 얇게 덮는다.
   로딩 칸 바로 다음(칸이 없으면 <body> 바로 다음)에서 assets/usannote-logo-live.js 뒤에 부른다.
   영상 녹화용 주소(?clean=1 · notext · embed)에서는 아무것도 하지 않는다. */
(function (W, D) {
  'use strict';
  var live = W.UsanLogoLive;
  if (!live || W.UsanLoader || /[?&](clean|notext|embed)(=1|&|$)/.test(W.location.search)) return;

  var CSS = '.usan-loader{position:relative;display:block;width:104px;height:104px;border-radius:23px;overflow:hidden;background:linear-gradient(#16305A,#0A1730);box-shadow:0 14px 40px rgba(0,0,0,.42)}' +
    '.usan-loader svg{position:absolute!important;inset:0;display:block!important;width:100%!important;height:100%!important;visibility:inherit!important}' +
    '#usBoot .ub-map .usan-loader{position:absolute;left:50%;top:50%;margin:-62px 0 0 -52px}' +
    '#load>i,#load.usan-has>svg{display:none!important}#load.usan-text{align-content:center;gap:20px}' +
    '#boot.usan-has{width:104px!important;height:104px!important;margin:-52px 0 0 -52px!important;overflow:visible!important;background:none!important}#boot.usan-has::after{display:none!important}' +
    '#usanCurtain{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#060D1A;transition:opacity .35s}#usanCurtain.off{opacity:0;pointer-events:none}' +
    '@media (max-height:520px){.usan-loader{width:84px;height:84px;border-radius:19px}#usBoot .ub-map .usan-loader{margin:-52px 0 0 -42px}#boot.usan-has{width:84px!important;height:84px!important;margin:-42px 0 0 -42px!important}}';
  var SVG = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="2.1" y="2.1" width="59.8" height="59.8" rx="14.2" fill="none" stroke="#E5B94C" stroke-width="3.4"/>' +
    '<g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 38c0-10 8-18 18-18s18 8 18 18c-3.6-2.7-7.2-2.7-9 0-2.7-2.7-6.3-2.7-9 0-2.7-2.7-6.3-2.7-9 0-1.8-2.7-5.4-2.7-9 0z" fill="#12294B"/><path d="M32 16v4M32 38v11a4.5 4.5 0 0 1-9 0"/></g>' +
    '<path d="M32 29.5v-6M32 29.5l4.8 2.6" stroke="#F4C95D" stroke-width="2.7" stroke-linecap="round"/><circle cx="32" cy="29.5" r="1.9" fill="#F4C95D"/></svg>';

  function icon() { var e = D.createElement('span'); e.className = 'usan-loader'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = SVG; return e; }
  function gone(e) { if (!e.isConnected) return true; var c = W.getComputedStyle(e); return c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .02; }

  var box = D.getElementById('usBoot') || D.getElementById('load') || D.getElementById('boot'), curtain = null;
  if (!box && D.readyState !== 'loading') return;
  var st = D.createElement('style'); st.textContent = CSS; D.head.appendChild(st);
  var e = icon();
  if (!box) { box = curtain = D.createElement('div'); box.id = 'usanCurtain'; box.setAttribute('role', 'status'); box.appendChild(e); D.body.appendChild(box); }
  else if (box.id === 'usBoot') { var m = box.querySelector('.ub-map') || box; m.insertBefore(e, m.firstChild); }
  else { box.classList.add('usan-has'); if (box.querySelector('p')) box.classList.add('usan-text'); box.insertBefore(e, box.firstChild); }

  var it = live.mount(e, { worker: true }), timer = W.setInterval(function () { if (gone(box)) end(); }, 300);
  function end() { if (!it) return; W.clearInterval(timer); it.destroy(); it = null; if (curtain && curtain.parentNode) curtain.parentNode.removeChild(curtain); }
  if (curtain) {
    var lift = function () { W.requestAnimationFrame(function () { W.requestAnimationFrame(function () { curtain.classList.add('off'); }); }); W.setTimeout(end, 900); };
    W.addEventListener('load', lift, { once: true }); W.setTimeout(lift, 15000);
  }
  W.UsanLoader = { active: function () { return !!it; }, box: box };
})(window, document);
