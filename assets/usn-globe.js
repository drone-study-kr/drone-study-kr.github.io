/* 우산노트 시그니처 지구본 v1.0 (2027-01-02): 샴페인 골드 선 지구본 + 기울어진 궤도 링. One Earth 와 홈의 지구본 자리가 모두 이 파일 하나를 쓴다
   붙이는 법  <svg data-usn-globe></svg>            큰 자리(20px 이상): 경선 3줄, 위선 2줄, 링, 흐르는 빛
              <svg data-usn-globe="s"></svg>        작은 자리(20px 미만): 경선 3줄과 링만. 선이 뭉치지 않는다
              JS 로 만드는 쪽은 UsnGlobe.svg('s')
   크기는 쓰는 쪽의 CSS 가 정하고 선 굵기(px)는 크기와 상관없이 같다(vector-effect). 색은 --ug-c, 빛은 --ug-g 로만 바꾼다
   회전: 경선은 둥근 지구를 옆에서 본 반원이라 가로 눈금만 sin 으로 바뀐다. 왼쪽 가장자리에서 오른쪽 가장자리까지 간 뒤 되돌아오는 순간은 테두리와 겹쳐 보이지 않는다
   반응: 가장 가까운 단추·링크에 마우스나 초점이 오면 3배로 돌고 밝아진다. 고른 상태(aria-pressed·expanded·selected)에서는 밝은 채로 있다
   화면 밖이거나 탭이 숨으면 멈춘다. 동작 줄이기에서는 멈춘 그림이다. 로딩 화면(usannote-loader.js, #usanSplash)에는 쓰지 않는다. id 와 그라데이션을 쓰지 않아 한 쪽에 여러 개 두어도 섞이지 않는다 */
(function () {
  'use strict';
  if (window.UsnGlobe) return;
  var D = document, HOST = 'a,button,[role="button"],[role="tab"],[data-usn-globe-host]';
  /* r 지구 반지름, 링은 -24도 기울인 타원. 지구 뒤로 지나는 부분은 그리지 않는다. 작은 자리는 지구를 키워 토성처럼 보이지 않게 한다 */
  var BIG = { r: 7.6, ring: 'M7.127-2.638A11.300 3.400 0 1 1-7.127-2.638', x: [-.8, .1, .86], p: 'M-6.700-3.600H6.700M-6.700 3.600H6.700' };
  var SMALL = { r: 8.2, ring: 'M7.805-2.515A11.600 3.400 0 1 1-7.805-2.515', x: [-.74, .2, .9] };
  function inner(size) {
    var z = size === 's' ? SMALL : BIG, m = z.x.length, h = '<g transform="translate(12 12)"><g transform="rotate(14)"><circle class="ug-l" r="' + z.r + '"/>';
    for (var i = 0; i < m; i++) h += '<path class="ug-l ug-m" style="--i:' + i + ';--n:' + m + ';--x:' + z.x[i] + '" d="M0-' + z.r + 'A' + z.r + ' ' + z.r + ' 0 0 1 0 ' + z.r + '"/>';
    if (z.p) h += '<path class="ug-l ug-p" d="' + z.p + '"/>';
    return h + '</g><g class="ug-t"><path class="ug-l ug-r" d="' + z.ring + '"/><path class="ug-k" pathLength="100" d="' + z.ring + '"/></g></g>';
  }
  var CSS = '.usn-ug{--ug-c:#E6D2A4;--ug-g:#FFF4D6;--ug-w:1.15px;--ug-a:15%;overflow:visible;background:radial-gradient(closest-side,transparent 28%,color-mix(in srgb,var(--ug-c) var(--ug-a),transparent) 60%,transparent)}' +
    '.usn-ug[data-usn-globe="s"]{--ug-w:1.05px}' +
    '.usn-ug :is(circle,path){fill:none;stroke-linecap:round;stroke-linejoin:round}' +
    '.usn-ug .ug-l{stroke:var(--ug-c);stroke-width:var(--ug-w);vector-effect:non-scaling-stroke;transition:stroke .3s}' +
    '.usn-ug .ug-p{opacity:.5}' +
    '.usn-ug .ug-m{opacity:.78;transform:scaleX(var(--x));animation:ug-spin 18s cubic-bezier(.364,0,.636,1) infinite;animation-delay:calc(-18s * (var(--i) + .28) / var(--n))}' +
    '.usn-ug[data-usn-globe="s"] .ug-m{opacity:.9}' +
    '.usn-ug .ug-t{transform:rotate(-24deg);transition:transform .5s cubic-bezier(.22,1,.36,1)}' +
    '.usn-ug .ug-k{stroke:var(--ug-g);stroke-width:var(--ug-k,1.5);stroke-dasharray:7 193;stroke-dashoffset:-46;animation:ug-run 9s linear infinite}' +
    '@keyframes ug-spin{from{transform:scaleX(-1)}to{transform:scaleX(1)}}' +
    '@keyframes ug-run{from{stroke-dashoffset:8}to{stroke-dashoffset:-101}}' +
    '.usn-ug.is-off *{animation-play-state:paused}' +
    ':is([aria-pressed="true"],[aria-expanded="true"],[aria-selected="true"],[aria-current]) .usn-ug .ug-l,.usn-ug.is-on .ug-l{stroke:var(--ug-hi,var(--ug-g))}' +
    ':is([aria-pressed="true"],[aria-expanded="true"],[aria-selected="true"],[aria-current]) .usn-ug,.usn-ug.is-on{--ug-a:34%}' +
    ':is([aria-pressed="true"],[aria-expanded="true"],[aria-selected="true"],[aria-current]) .usn-ug .ug-t,.usn-ug.is-on .ug-t{transform:rotate(-34deg)}' +
    '@media(prefers-reduced-motion:reduce){.usn-ug *{animation:none!important;transition:none!important}}';
  var st = D.createElement('style'); st.id = 'usn-globe-css'; st.textContent = CSS; (D.head || D.documentElement).appendChild(st);

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
  }) : null;
  /* 흐르는 빛은 점선이라 vector-effect 를 쓸 수 없다. 그려진 크기를 재어 언제나 1.5px 로 맞춘다 */
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (es) {
    es.forEach(function (e) { var w = e.contentRect.width; if (w) e.target.style.setProperty('--ug-k', (36 / w).toFixed(3)); });
  }) : null;
  function fit(e) {
    if (e.__ug) return; e.__ug = 1;
    e.classList.add('usn-ug');
    if (!e.firstChild) { e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); e.setAttribute('focusable', 'false'); e.innerHTML = inner(e.getAttribute('data-usn-globe')); }
    if (io) io.observe(e); if (ro) ro.observe(e);
  }
  function scan(n) { if (n.nodeType !== 1) return; if (n.matches('[data-usn-globe]')) fit(n); n.querySelectorAll('[data-usn-globe]').forEach(fit); }

  /* 반응: 도는 속도는 지금 각도에서 그대로 이어서 바꾼다(playbackRate). 손가락은 누름 표시를 단추의 opacity 에 맡긴다(S32) */
  function live(host, on) {
    host.querySelectorAll('.usn-ug').forEach(function (e) {
      e.classList.toggle('is-on', on);
      e.querySelectorAll('.ug-m,.ug-k').forEach(function (p) { if (p.getAnimations) p.getAnimations().forEach(function (a) { if (a.animationName) a.updatePlaybackRate(on ? 3 : 1); }); });
    });
  }
  function host(t) { var h = t && t.closest && t.closest(HOST); return h && h.querySelector('.usn-ug') ? h : null; }
  D.addEventListener('pointerover', function (e) { var h; if (e.pointerType !== 'touch' && (h = host(e.target)) && !h.contains(e.relatedTarget)) live(h, true); }, { passive: true });
  D.addEventListener('pointerout', function (e) { var h; if (e.pointerType !== 'touch' && (h = host(e.target)) && !h.contains(e.relatedTarget)) live(h, false); }, { passive: true });
  D.addEventListener('focusin', function (e) { var h = host(e.target); if (h && h.matches(':focus-visible')) live(h, true); });
  D.addEventListener('focusout', function (e) { var h = host(e.target); if (h && !h.matches(':hover')) live(h, false); });

  window.UsnGlobe = { svg: function (size) { return '<svg class="usn-ug" viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-usn-globe="' + (size === 's' ? 's' : '') + '">' + inner(size) + '</svg>'; }, scan: scan };
  function start() {
    scan(D.documentElement);
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(scan); }); }).observe(D.body, { childList: true, subtree: true });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
