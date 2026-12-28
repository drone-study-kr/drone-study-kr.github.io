/* ☂️ 우산노트 — 공통 지도 UX (assets/map-ux.css 와 한 쌍 · 2026-12-27)
   모든 공개 인터랙티브 지도 HTML 이 이 파일 하나만 불러오면 아래 5종이 같은 규격으로 동작한다.
     ① 전체화면(지금 들고 있는 방향 그대로) + 가로/세로 전환 토글
     ② 연표·캡션 ON/OFF + 불투명도 슬라이더 (localStorage: usannote_map_timeline_on / usannote_map_timeline_opacity)
     ③ 3초 무조작 시 지도 위 플로팅 컨트롤 자동 숨김 · 탭/클릭/이동/키 입력 시 즉시 복귀
     ④ 축소/펼치기 부드러운 전환 (CSS 0.28s cubic-bezier · reduced-motion 존중)
     ⑤ 조용한 1:1 '오류 제보' — 전용 창구 준비 중. 나중에 아래 USANNOTE_REPORT_URL 한 줄만 채우면 즉시 연결된다.
     ⑥ 엣지 탭(연표·단어집)·미니 칩 손짓 (2026-12-27 4차) — 1탭 열기 · 안쪽 스와이프(≥28px)로 꺼내기 · 꾹 누르기(300ms) 활성 뒤 자유 이동/지도 위 고정 · 좌우 끝(≤16px)에서만 엣지 도킹 · 모바일 독 그립 겹침 제거
   기존 지도의 고유 기능(음성·wasPlaying 연속 재생·영토/핀/경로 애니메이션·Natural Earth·4개 언어)은 건드리지 않는다. */
(function(){
'use strict';

/* ★ 나중에 전용 제보 이메일/구글 폼 URL 한 줄만 넣으면 모든 지도·메인의 오류 제보가 그곳으로 연결된다. 예: 'mailto:report@usannote.com' or 'https://forms.gle/...' */
window.USANNOTE_REPORT_URL = (typeof window.USANNOTE_REPORT_URL === 'string') ? window.USANNOTE_REPORT_URL : '';

var doc = document, root = doc.documentElement;
var mapbox = doc.getElementById('mapbox');
if (!mapbox) return;
var svg = mapbox.querySelector('svg');
if (!svg) return;

var IDLE_MS = 3000;
/* 2026-12-28 ⑥ 마이너스 축척 — 최소 50%까지 줌아웃(광역 지도를 한눈에) */
var MIN_ZOOM = 0.5, MAX_ZOOM = 4;
var LS_ON = 'usannote_map_timeline_on';
var LS_OP = 'usannote_map_timeline_opacity';
var REPORT_TXT = '전용 제보 창구 준비 중입니다';
var REPORT_URL = function(){ return (typeof window.USANNOTE_REPORT_URL === 'string' && window.USANNOTE_REPORT_URL) ? window.USANNOTE_REPORT_URL : ''; };

var st = {
  fs: false, land: false, autoUnrotate: false,
  zoom: 1, cx: 0, cy: 0,
  base: null, baseStr: '', applied: '',
  tlOn: true, tlOp: 100
};

function $(sel, el){ return (el || doc).querySelector(sel); }
function $$(sel, el){ return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); }
function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }

/* ───────────────────────────── ① 공통 UI 생성 ───────────────────────────── */
var bar = doc.createElement('div');
bar.className = 'ux-bar';
bar.id = 'uxBar';
bar.setAttribute('role', 'group');
bar.setAttribute('aria-label', '지도 도구');
bar.innerHTML =
  '<div class="ux-pop" id="uxPop" role="dialog" aria-label="연표 불투명도" hidden>' +
    '<label class="ux-pop-lbl" for="uxOp"><span>연표·캡션 불투명도</span><output id="uxOpVal">100%</output></label>' +
    '<input type="range" id="uxOp" min="25" max="100" step="5" value="100" aria-label="연표·캡션 불투명도 25%에서 100%">' +
    '<div class="ux-pop-mini"><button type="button" class="ux-mini-btn" id="uxOpMin" aria-label="불투명도 25%로 낮추기">25%</button><button type="button" class="ux-mini-btn" id="uxOpMax" aria-label="불투명도 100%로 되돌리기">100%</button></div>' +
    '<button type="button" class="ux-report" id="uxReportPop"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 14.6a2.1 2.1 0 0 1-2.1 2.1H7.4L3.5 20.6V5.2a2.1 2.1 0 0 1 2.1-2.1h12.8a2.1 2.1 0 0 1 2.1 2.1z"/><path d="M12 7v4.6"/><circle class="ux-rep-dot" cx="12" cy="15.05" r="1.05"/></svg> 오류 제보</button>' +
  '</div>' +
  '<div class="ux-zoom" id="uxZoom" role="group" aria-label="지도 확대·축소">' +
    '<button type="button" class="ux-btn ux-zbtn" id="uxZoomOutN" aria-label="지도 축소 (−)"><span aria-hidden="true">−</span></button>' +
    '<span class="ux-zval" id="uxZoomVal">100%</span>' +
    '<button type="button" class="ux-btn ux-zbtn" id="uxZoomInN" aria-label="지도 확대 (＋)"><span aria-hidden="true">＋</span></button>' +
    '<button type="button" class="ux-btn ux-zbtn" id="uxZoomResetN" aria-label="확대 원래대로 (↺)"><span aria-hidden="true">↺</span></button>' +
  '</div>' +
  '<div class="ux-btns">' +
    '<button type="button" class="ux-btn" id="uxFs" aria-label="전체 화면으로 크게 보기"><span class="ux-ic" aria-hidden="true">⛶</span><b>전체</b></button>' +
    '<button type="button" class="ux-btn" id="uxRot" aria-pressed="false" aria-label="지도를 90도 돌려 가로로 크게 보기"><span class="ux-ic" aria-hidden="true">↻</span><b>가로로</b></button>' +
    '<button type="button" class="ux-btn" id="uxTl" aria-pressed="true" aria-label="연표·캡션 표시 켜짐 — 누르면 숨기기"><span class="ux-ic" aria-hidden="true">🕰️</span><b>연표 ON</b></button>' +
    '<button type="button" class="ux-btn" id="uxOpBtn" aria-haspopup="true" aria-expanded="false" aria-controls="uxPop" aria-label="연표·캡션 불투명도 조절"><span class="ux-ic" aria-hidden="true">◐</span><b>100%</b></button>' +
  '</div>';
var dockEl = doc.getElementById('dock');
function attachBarToDock(animate){
  if (!dockEl) { if (bar.parentNode !== doc.body) doc.body.appendChild(bar); return; }
  var rst = dockEl.querySelector('#dockRestoreBtn');
  if (rst && rst.parentNode === dockEl) dockEl.insertBefore(bar, rst);
  else dockEl.appendChild(bar);
}
attachBarToDock();
/* dock 높이가 바뀌었으니 지도 스크립트가 크기를 다시 맞추게 함 */
setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 60);

var fsCtl = doc.createElement('div');
fsCtl.className = 'ux-fsctl';
fsCtl.id = 'uxFsCtl';
fsCtl.setAttribute('role', 'group');
fsCtl.setAttribute('aria-label', '전체 화면 조작');
fsCtl.hidden = true;
fsCtl.innerHTML =
  '<button type="button" class="ux-btn" id="uxPrev" aria-label="이전 장면"><span aria-hidden="true">‹</span></button>' +
  '<button type="button" class="ux-btn" id="uxZoomOut" aria-label="지도 축소"><span aria-hidden="true">−</span></button>' +
  '<button type="button" class="ux-btn" id="uxZoomIn" aria-label="지도 확대"><span aria-hidden="true">＋</span></button>' +
  '<button type="button" class="ux-btn" id="uxZoomReset" aria-label="확대 원래대로 (↺)"><span aria-hidden="true">↺</span></button>' +
  '<button type="button" class="ux-btn" id="uxNext" aria-label="다음 장면"><span aria-hidden="true">›</span></button>' +
  '<button type="button" class="ux-btn" id="uxClose" aria-label="전체 화면 닫기"><span aria-hidden="true">✕</span><b>닫기</b></button>';
doc.body.appendChild(fsCtl);

var chip = doc.createElement('div');
chip.className = 'ux-chip';
chip.id = 'uxChip';
chip.hidden = true;
chip.innerHTML = '<b id="uxChipT"></b><span id="uxChipS"></span>';
doc.body.appendChild(chip);

var toast = doc.createElement('div');
toast.className = 'ux-toast';
toast.id = 'uxToast';
toast.setAttribute('role', 'status');
toast.setAttribute('aria-live', 'polite');
doc.body.appendChild(toast);

var elFs = doc.getElementById('uxFs'), elRot = doc.getElementById('uxRot'),
    elTl = doc.getElementById('uxTl'), elOpBtn = doc.getElementById('uxOpBtn'),
    elPop = doc.getElementById('uxPop'), elOp = doc.getElementById('uxOp'),
    elOpVal = doc.getElementById('uxOpVal'), elChipT = doc.getElementById('uxChipT'), elChipS = doc.getElementById('uxChipS');

/* ───────────────────────────── 상태 저장값 읽기 ───────────────────────────── */
try {
  var sOn = localStorage.getItem(LS_ON);
  if (sOn === '0' || sOn === 'off' || sOn === 'false') st.tlOn = false;
  var sOp = parseInt(localStorage.getItem(LS_OP), 10);
  if (!isNaN(sOp) && sOp >= 25 && sOp <= 100) st.tlOp = sOp;
} catch (e) {}

/* 연표·캡션 대상: 장면 연표 칩 바 + 현재 장면 요약(캡션) + 챕터 탭 */
var TL_SEL = '#steps, .steps, .steps-wrap, .chips, .summary, #chapters';
(function initTimelineTargets(){
  var seen = [];
  TL_SEL.split(',').forEach(function(sel){
    $$(sel.trim()).forEach(function(el){
      if (seen.indexOf(el) >= 0) return; seen.push(el);
      el.classList.add('ux-tl');
    });
  });
})();

function applyTimeline(){
  root.classList.toggle('ux-tl-on', !!st.tlOn);
  root.classList.toggle('ux-tl-off', !st.tlOn);
  root.style.setProperty('--ux-tl-op', (st.tlOp / 100).toFixed(2));
  elOp.value = String(st.tlOp);
  elOpVal.textContent = st.tlOp + '%';
  var opb = elOpBtn.querySelector('b'); if (opb) opb.textContent = st.tlOp + '%';
  elTl.setAttribute('aria-pressed', st.tlOn ? 'true' : 'false');
  elTl.innerHTML = '<span class="ux-ic" aria-hidden="true">🕰️</span><b>연표 ' + (st.tlOn ? 'ON' : 'OFF') + '</b>';
  elTl.setAttribute('aria-label', st.tlOn ? '연표·캡션 표시 켜짐 — 누르면 숨기기' : '연표·캡션 표시 꺼짐 — 누르면 보이기');
}
elTl.addEventListener('click', function(){
  st.tlOn = !st.tlOn;
  try { localStorage.setItem(LS_ON, st.tlOn ? '1' : '0'); } catch (e) {}
  applyTimeline();
  poke();
  setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 300);
  showToast(st.tlOn ? '연표·캡션 표시 ON' : '연표·캡션 표시 OFF');
});

function setPopOpen(open){
  elPop.hidden = !open;
  elOpBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) poke();
}
elOpBtn.addEventListener('click', function(ev){ ev.stopPropagation(); setPopOpen(elPop.hidden); });
elOp.addEventListener('input', function(){
  st.tlOp = clamp(parseInt(elOp.value, 10) || 100, 25, 100);
  applyTimeline();
  try { localStorage.setItem(LS_OP, String(st.tlOp)); } catch (e) {}
  poke();
});
document.getElementById('uxOpMin').addEventListener('click', function(){
  st.tlOp = 25; applyTimeline(); try { localStorage.setItem(LS_OP, '25'); } catch (e) {}
});
document.getElementById('uxOpMax').addEventListener('click', function(){
  st.tlOp = 100; applyTimeline(); try { localStorage.setItem(LS_OP, '100'); } catch (e) {}
});
doc.addEventListener('click', function(ev){
  if (elPop.hidden) return;
  if (ev.target && ev.target.closest && (ev.target.closest('#uxPop') || ev.target.closest('#uxOpBtn'))) return;
  setPopOpen(false);
});

/* ── 오류 제보: 전용 창구 준비 중 (URL 넣으면 즉시 연결) ── */
function showToast(msg){
  toast.textContent = msg;
  toast.classList.add('on');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(function(){ toast.classList.remove('on'); }, 2400);
}
function reportClick(ev){
  var url = REPORT_URL();
  if (url){
    if (ev) ev.preventDefault();
    try { window.open(url, '_blank', 'noopener'); } catch (e) { location.href = url; }
    return;
  }
  if (ev) ev.preventDefault();
  showToast(REPORT_TXT);
  poke();
}
doc.getElementById('uxReportPop').addEventListener('click', reportClick);

function mountFooterReport(){
  var link = doc.createElement('div');
  link.className = 'ux-footline';
  var b = doc.createElement('button');
  b.type = 'button';
  b.className = 'ux-report-inline';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 14.6a2.1 2.1 0 0 1-2.1 2.1H7.4L3.5 20.6V5.2a2.1 2.1 0 0 1 2.1-2.1h12.8a2.1 2.1 0 0 1 2.1 2.1z"/><path d="M12 7v4.6"/><circle class="ux-rep-dot" cx="12" cy="15.05" r="1.05"/></svg> 오류 제보';
  b.setAttribute('aria-label', '지도 오류 제보');
  b.addEventListener('click', reportClick);
  link.appendChild(b);
  var foot = doc.querySelector('.app footer.foot, footer.foot, aside.side .brandfoot, .brandfoot');
  if (foot && foot.parentNode){
    if (foot.tagName === 'P' && foot.classList.contains('brandfoot')) foot.parentNode.insertBefore(link, foot);
    else foot.appendChild(link);
    return;
  }
  var side = doc.querySelector('aside.side') || doc.querySelector('.app') || doc.body;
  side.appendChild(link);
}
mountFooterReport();

/* ───────────────────────────── ③ 자동 숨김 (3초) ───────────────────────────── */
var idleT = 0, downCount = 0, lastMovePoke = 0;
function popOpen(){ return elPop && !elPop.hidden; }
function poke(){
  clearTimeout(idleT);
  if (root.classList.contains('ux-idle')) root.classList.remove('ux-idle');
  if (downCount > 0) return;
  idleT = setTimeout(function(){
    if (downCount > 0 || popOpen()) return;
    root.classList.add('ux-idle');
  }, IDLE_MS);
}
function onAct(){ poke(); }
['pointerdown','pointerup','mousedown','touchstart','touchend','click','keydown','wheel','scroll'].forEach(function(t){
  doc.addEventListener(t, onAct, { capture: true, passive: true });
});
doc.addEventListener('pointermove', function(ev){
  if (ev.pointerType === 'mouse'){
    var now = Date.now();
    if (now - lastMovePoke < 250) return;
    lastMovePoke = now;
  }
  poke();
}, { capture: true, passive: true });
doc.addEventListener('pointerdown', function(ev){
  downCount++;
  clearTimeout(idleT);
  root.classList.remove('ux-idle');
}, true);
['pointerup','pointercancel'].forEach(function(t){
  doc.addEventListener(t, function(){
    if (downCount > 0) downCount--;
    poke();
  }, true);
});
poke();

/* ───────────────────────────── ① 전체화면 + 가로/세로 토글 ───────────────────────────── */
function parseVB(str){
  if (!str) return null;
  var a = str.trim().split(/[\s,]+/).map(Number);
  if (a.length < 4 || a.some(function(v){ return !isFinite(v); }) || !a[2] || !a[3]) return null;
  return { x: a[0], y: a[1], w: a[2], h: a[3] };
}
function readVB(){
  try {
    var vb = svg.viewBox && svg.viewBox.baseVal;
    if (vb && vb.width && vb.height) return { x: vb.x, y: vb.y, w: vb.width, h: vb.height };
  } catch (e) {}
  return parseVB(svg.getAttribute('viewBox')) || { x: 0, y: 0, w: 1000, h: 600 };
}
function applyVB(str){
  st.applied = str;
  if (svg.getAttribute('viewBox') === str) return;
  svg.setAttribute('viewBox', str);
}
function fit(){
  if (!st.base) return;
  var active = st.fs || Math.abs(st.zoom - 1) > 0.0001;
  if (!active){
    /* 일반(인라인) 보기 + 1x: 지도 스크립트가 정한 원래 시야 유지 */
    if (st.baseStr && svg.getAttribute('viewBox') !== st.baseStr){ st.applied = st.baseStr; svg.setAttribute('viewBox', st.baseStr); }
    return;
  }
  var cw = mapbox.clientWidth, ch = mapbox.clientHeight;
  if (!cw || !ch) return;
  var b = st.base, ar = cw / ch, br = b.w / b.h, vw, vh;
  if (ar >= br){ vh = b.h; vw = vh * ar; } else { vw = b.w; vh = vw / ar; }
  vw /= st.zoom; vh /= st.zoom;
  var minCx = b.x + vw / 2, maxCx = b.x + b.w - vw / 2;
  var minCy = b.y + vh / 2, maxCy = b.y + b.h - vh / 2;
  st.cx = (minCx > maxCx) ? b.x + b.w / 2 : clamp(st.cx, minCx, maxCx);
  st.cy = (minCy > maxCy) ? b.y + b.h / 2 : clamp(st.cy, minCy, maxCy);
  applyVB((st.cx - vw / 2).toFixed(1) + ' ' + (st.cy - vh / 2).toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1));
}
function initCam(){
  st.base = readVB();
  st.baseStr = svg.getAttribute('viewBox') || '';
  st.zoom = 1;
  st.cx = st.base.x + st.base.w / 2;
  st.cy = st.base.y + st.base.h / 2;
  fit(); updateZoomUI();
}
/* 지도 스크립트가 장면마다 viewBox 를 바꾸면(카메라 애니메이션 포함) 기준 시야로 받아 다시 꽉 차게 맞춤 */
var mo = new MutationObserver(function(){
  var cur = svg.getAttribute('viewBox');
  if (!cur || cur === st.applied) return;
  var nb = parseVB(cur);
  if (!nb) return;
  st.baseStr = cur; st.base = nb;
  if (st.fs){ st.zoom = 1; st.cx = nb.x + nb.w / 2; st.cy = nb.y + nb.h / 2; fit(); updateChip(); updateZoomUI(); }
  else if (Math.abs(st.zoom - 1) > 0.0001){ st.cx = nb.x + nb.w / 2; st.cy = nb.y + nb.h / 2; fit(); }
});
mo.observe(svg, { attributes: true, attributeFilter: ['viewBox'] });


function physLand(){
  try { if (window.matchMedia) return !window.matchMedia('(orientation: portrait)').matches; } catch (e) {}
  return window.innerWidth > window.innerHeight;
}
function effLand(){ return st.land ? !physLand() : physLand(); }
function syncLabels(){
  elFs.hidden = !!st.fs;
  elFs.innerHTML = '<span class="ux-ic" aria-hidden="true">⛶</span><b>전체</b>';
  elFs.setAttribute('aria-label', '전체 화면으로 크게 보기');
  elRot.setAttribute('aria-pressed', st.land ? 'true' : 'false');
  elRot.innerHTML = '<span class="ux-ic" aria-hidden="true">↻</span><b>' + (effLand() ? '세로로' : '가로로') + '</b>';
  elRot.setAttribute('aria-label', effLand() ? '화면 방향을 세로로 전환' : '화면 방향을 가로로 전환');
}

function requestNative(){
  try {
    var r = root;
    var fn = r.requestFullscreen || r.webkitRequestFullscreen;
    if (!fn || doc.fullscreenElement) return;
    var p = fn.call(r);
    if (p && p.catch) p.catch(function(){});
  } catch (e) {}
}
function exitNative(){
  try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (e) {}
  try {
    if (doc.fullscreenElement){
      var fn = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (fn){ var p = fn.call(doc); if (p && p.catch) p.catch(function(){}); }
    }
  } catch (e) {}
}
function lockLandscape(){
  try {
    if (!doc.fullscreenElement) return;
    var o = screen.orientation || screen.mozOrientation || screen.msOrientation;
    if (o && typeof o.lock === 'function'){ var p = o.lock('landscape'); if (p && p.catch) p.catch(function(){}); }
  } catch (e) {}
}
function unlockOrientation(){
  try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (e) {}
}

function layoutFs(){
  if (!st.fs) return;
  var w = window.innerWidth, h = window.innerHeight;
  if (st.land && st.autoUnrotate && w > h){ st.autoUnrotate = false; setLand(false, true); return; }
  /* 크기·회전은 CSS(map-ux.css)가 !important 로 고정 — 지도 스크립트의 inline width/height 를 무시한다 */
  root.style.setProperty('--ux-vw', w + 'px');
  root.style.setProperty('--ux-vh', h + 'px');
  /* 지도 스크립트가 inline 으로 남긴 크기·변형은 정리 */
  var s = mapbox.style;
  ['width','height','transform','transform-origin'].forEach(function(k){ s.removeProperty(k); });
  fit();
}

var landLockPending = false;
function setLand(on, keepLock){
  if (st.land === on) return;
  st.land = on;
  root.classList.toggle('ux-land', on);
  /* 세로 화면에서 '가로로' 누른 경우: 기기를 실제로 가로로 돌리면(resize w>h) 자동으로 회전 해제 */
  st.autoUnrotate = !!on && !physLand();
  /* #5 Android Chrome: 전체화면 안에서 screen.orientation.lock('landscape') 우선 시도
     → OS 가 실제로 가로 회전하면 상태 바가 위쪽으로 온다. 미지원(데스크톱·구형)이면 CSS #landWrap 회전 fallback. */
  if (!keepLock){
    if (on){
      if (doc.fullscreenElement) lockLandscape(); else landLockPending = true;
    } else {
      landLockPending = false;
      unlockOrientation();
    }
  }
  syncLabels();
  layoutFs();
  poke();
}

function enterFs(){
  if (st.fs) return;
  st.fs = true; st.land = false; st.autoUnrotate = false; landLockPending = false;
  if (bar.parentNode !== doc.body) doc.body.appendChild(bar);
  root.classList.add('ux-fs'); root.classList.remove('ux-land');
  fsCtl.hidden = false; chip.hidden = false;
  setPopOpen(false);
  syncLabels(); updateChip();
  layoutFs(); initCam();
  requestNative();
  poke();
}
function exitFs(){
  if (!st.fs) return;
  st.fs = false; st.land = false; st.autoUnrotate = false; landLockPending = false;
  st.zoom = 1;
  root.classList.remove('ux-fs', 'ux-land');
  attachBarToDock();
  root.style.removeProperty('--ux-vw'); root.style.removeProperty('--ux-vh');
  fsCtl.hidden = true; chip.hidden = true;
  var s = mapbox.style;
  ['width','height','transform','transform-origin'].forEach(function(k){ s.removeProperty(k); });
  mapbox.classList.remove('dragging');
  /* 지도 원래 시야로 복원 */
  if (st.baseStr){ st.applied = st.baseStr; svg.setAttribute('viewBox', st.baseStr); }
  exitNative();
  /* B계열 지도(ww2·crusades·roman·exploration)는 fullscreenchange 에서 body.big 를 켜므로 함께 정리 */
  doc.body.classList.remove('big');
  var bb = doc.getElementById('bigBtn'); if (bb){ bb.setAttribute('aria-pressed', 'false'); bb.textContent = '⛶ 크게'; }
  syncLabels(); updateZoomUI();
  poke();
  setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 30);
}

elFs.addEventListener('click', function(){ if (st.fs) exitFs(); else enterFs(); });
doc.getElementById('uxClose').addEventListener('click', exitFs);
elRot.addEventListener('click', function(){
  if (!st.fs){ enterFs(); setLand(true); return; }
  setLand(!st.land);
});
function updateZoomUI(){
  var v = doc.getElementById('uxZoomVal'); if (v) v.textContent = Math.round(st.zoom * 100) + '%';
  mapbox.classList.toggle('ux-zoomed', st.zoom > 1.0001);
}
function screenToVb(clientX, clientY){
  var r = mapbox.getBoundingClientRect();
  var vb = svg.viewBox && svg.viewBox.baseVal;
  if (!vb || !vb.width || !r.width || !r.height) return null;
  var fx, fy;
  var ccwL = root.classList.contains('land-ccw');
  if (st.land && ccwL){ fx = (r.bottom - clientY) / r.height; fy = (clientX - r.left) / r.width; }
  else if (st.land){ fx = (clientY - r.top) / r.height; fy = 1 - (clientX - r.left) / r.width; }
  else { fx = (clientX - r.left) / r.width; fy = (clientY - r.top) / r.height; }
  fx = clamp(fx, 0, 1); fy = clamp(fy, 0, 1);
  return { x: vb.x + fx * vb.width, y: vb.y + fy * vb.height };
}
function zoomAt(nz, clientX, clientY){
  nz = clamp(nz, MIN_ZOOM, MAX_ZOOM); /* 50% ~ 400% (2026-12-28 마이너스 축척 확장) */
  if (!st.base) return;
  if (Math.abs(nz - st.zoom) < 0.001) return;
  var old = st.zoom;
  var p = (typeof clientX === 'number') ? screenToVb(clientX, clientY) : null;
  var ocx = st.cx, ocy = st.cy;
  st.zoom = nz;
  if (nz <= 1.0001){
    /* 100% 이하: 기준 시야 가운데 고정 — 광역을 한눈에 보는 마이너스 축척 */
    st.cx = st.base.x + st.base.w / 2; st.cy = st.base.y + st.base.h / 2;
  } else if (p){
    st.cx = p.x + (ocx - p.x) * (old / nz);
    st.cy = p.y + (ocy - p.y) * (old / nz);
  }
  fit(); updateZoomUI(); poke();
}
function zoomStep(dir){ zoomAt(st.zoom * (dir > 0 ? 1.5 : 1 / 1.5)); }
function zoomReset(){ if (!st.base) return; st.zoom = 1; st.cx = st.base.x + st.base.w / 2; st.cy = st.base.y + st.base.h / 2; fit(); updateZoomUI(); poke(); }
['uxZoomIn', 'uxZoomInN'].forEach(function(id){ var b = doc.getElementById(id); if (b) b.addEventListener('click', function(){ zoomStep(1); }); });
['uxZoomOut', 'uxZoomOutN'].forEach(function(id){ var b = doc.getElementById(id); if (b) b.addEventListener('click', function(){ zoomStep(-1); }); });
['uxZoomReset', 'uxZoomResetN'].forEach(function(id){ var b = doc.getElementById(id); if (b) b.addEventListener('click', function(){ zoomReset(); }); });
doc.getElementById('uxPrev').addEventListener('click', function(){ goStep(-1); });
doc.getElementById('uxNext').addEventListener('click', function(){ goStep(1); });

window.addEventListener('resize', function(){ if (st.fs) layoutFs(); else if (Math.abs(st.zoom - 1) > 0.0001) fit(); syncLabels(); updateDockh(); });
try {
  var mqOrient = window.matchMedia ? window.matchMedia('(orientation: portrait)') : null;
  if (mqOrient && mqOrient.addEventListener) mqOrient.addEventListener('change', function(){ syncLabels(); if (st.fs) layoutFs(); });
} catch (e) {}
window.addEventListener('orientationchange', function(){ setTimeout(function(){ if (st.fs) layoutFs(); syncLabels(); updateDockh(); }, 140); });
doc.addEventListener('fullscreenchange', function(){
  if (doc.fullscreenElement && st.fs && st.land && landLockPending){ landLockPending = false; lockLandscape(); }
  if (!doc.fullscreenElement && st.fs) exitFs();
});
doc.addEventListener('keydown', function(ev){
  if (!st.fs) return;
  if (ev.key === 'Escape'){ exitFs(); return; }
  if (ev.key === '+' || ev.key === '='){ ev.preventDefault(); zoomStep(1); return; }
  if (ev.key === '-' || ev.key === '_'){ ev.preventDefault(); zoomStep(-1); return; }
});

/* ── 전체화면 드래그 이동 · 핀치 확대 · 휠 확대 ── */
var ptrs = {}, pinch0 = null, pan0 = null, moved = false, lastTapT = 0, lastTapX = 0, lastTapY = 0;
function vpw(){ var vb = svg.viewBox && svg.viewBox.baseVal; return (vb && vb.width) || (st.base ? st.base.w : 1000); }
function camActive(){ return st.fs || st.zoom > 1.0001; }
function onDown(ev){
  if (!camActive()) return;
  var t = ev.target;
  if (t && t.closest && t.closest('.pin, .hit, .relic, button, a, input, .legend, .ux-bar, .ux-fsctl')) return;
  ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  var ids = Object.keys(ptrs);
  moved = false;
  try { mapbox.setPointerCapture(ev.pointerId); } catch (e) {}
  if (ids.length === 1){
    pan0 = { id: ids[0], x: ev.clientX, y: ev.clientY, cx: st.cx, cy: st.cy };
    pinch0 = null;
    mapbox.classList.add('dragging');
  } else if (ids.length === 2){
    var a = ptrs[ids[0]], b = ptrs[ids[1]];
    pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: st.zoom, cx: st.cx, cy: st.cy, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    pan0 = null;
  }
}
function onMove(ev){
  if (!camActive() || !ptrs[ev.pointerId]) return;
  ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  var ids = Object.keys(ptrs);
  if (ids.length === 1 && pan0){
    var dx = ev.clientX - pan0.x, dy = ev.clientY - pan0.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    var upp = vpw() / Math.max(1, mapbox.clientWidth);
    if (st.land && root.classList.contains('land-ccw')){ st.cx = pan0.cx + dy * (vpw() / Math.max(1, mapbox.clientWidth)); st.cy = pan0.cy - dx * (vpw() / Math.max(1, mapbox.clientWidth)); }
    else if (st.land){ st.cx = pan0.cx - dy * (vpw() / Math.max(1, mapbox.clientWidth)); st.cy = pan0.cy + dx * (vpw() / Math.max(1, mapbox.clientWidth)); }
    else { st.cx = pan0.cx - dx * upp; st.cy = pan0.cy - dy * upp; }
    fit();
  } else if (ids.length === 2 && pinch0){
    var a = ptrs[ids[0]], b = ptrs[ids[1]];
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0.d > 0){
      var nz = clamp(pinch0.zoom * (d / pinch0.d), MIN_ZOOM, MAX_ZOOM);
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var pp = screenToVb(mx, my);
      if (pp){
        st.zoom = nz;
        st.cx = pp.x + (pinch0.cx - pp.x) * (pinch0.zoom / nz);
        st.cy = pp.y + (pinch0.cy - pp.y) * (pinch0.zoom / nz);
        moved = true;
        fit(); updateZoomUI();
      }
    }
  }
}
function onUp(ev){
  if (!ptrs[ev.pointerId]) return;
  delete ptrs[ev.pointerId];
  try { mapbox.releasePointerCapture(ev.pointerId); } catch (e) {}
  var ids = Object.keys(ptrs);
  if (ids.length === 0){
    pan0 = null; pinch0 = null; mapbox.classList.remove('dragging');
    /* 더블탭: 탭한 지점 중심으로 1.8배 확대 (이미 3.5배 이상이면 원래대로) */
    if (!moved && st.fs){
      var now = Date.now();
      var tx = ev.clientX, ty = ev.clientY;
      if (now - lastTapT < 330 && Math.hypot(tx - lastTapX, ty - lastTapY) < 34){
        lastTapT = 0;
        if (st.zoom >= 3.4) zoomReset();
        else zoomAt(clamp(st.zoom * 1.8, MIN_ZOOM, MAX_ZOOM), tx, ty);
      } else { lastTapT = now; lastTapX = tx; lastTapY = ty; }
    }
  }
  else if (ids.length === 1){ var p = ptrs[ids[0]]; pan0 = { id: ids[0], x: p.x, y: p.y, cx: st.cx, cy: st.cy }; pinch0 = null; }
  poke();
}
mapbox.addEventListener('pointerdown', onDown);
mapbox.addEventListener('pointermove', onMove);
mapbox.addEventListener('pointerup', onUp);
mapbox.addEventListener('pointercancel', onUp);
mapbox.addEventListener('wheel', function(ev){
  if (!st.fs) return; /* 일반 보기에서는 페이지 스크롤을 막지 않는다 */
  ev.preventDefault();
  zoomAt(st.zoom * (ev.deltaY < 0 ? 1.2 : 1 / 1.2), ev.clientX, ev.clientY);
}, { passive: false });

/* 지도 빈 곳 탭 = 공통 전체화면 (기존 지도 자체 전체화면 트리거는 숨겨 두었고, 클릭을 여기서 가로챈다) */
doc.addEventListener('click', function(ev){
  var t = ev.target;
  if (!t || !t.closest) return;
  if (t.closest('.ux-bar, .ux-fsctl, .ux-pop, .ux-toast, .ux-chip, .ux-footline')) return;
  if (!t.closest('#mapbox')) return;
  if (t.closest('.pin, .hit, .relic, .vz-card, button, a, input, [role="button"]')) return;
  if (moved){ moved = false; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); return; }
  if (st.fs || Math.abs(st.zoom - 1) > 0.0001){
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    poke();
    return;
  }
  ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
  enterFs();
}, true);

/* ───────────────────────────── 장면 이동 · 상단 표찰 ───────────────────────────── */
function stepList(){ return $$('.step'); }
function activeIdx(list){
  for (var i = 0; i < list.length; i++){
    if (list[i].getAttribute('aria-current') === 'true' || list[i].classList.contains('on') || list[i].classList.contains('active')) return i;
  }
  return 0;
}
function goStep(d){
  var list = stepList(); if (!list.length) return;
  var i = activeIdx(list) + d;
  if (i < 0 || i >= list.length) return;
  try { list[i].click(); } catch (e) {}
  poke();
}
function mapTitle(){
  var h = doc.querySelector('.top h1, header h1');
  return h ? h.textContent.replace(/\s+/g, ' ').trim() : (doc.title || '').split('—')[0].trim();
}
function updateChip(){
  var list = stepList();
  var i = activeIdx(list);
  elChipT.textContent = mapTitle();
  if (list.length){
    var t = '';
    if (list[i].children && list[i].children.length){
      t = Array.prototype.map.call(list[i].children, function(c){ return c.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join(' ');
    } else { t = list[i].textContent.replace(/\s+/g, ' ').trim(); }
    elChipS.textContent = '장면 ' + (i + 1) + ' / ' + list.length + ' · ' + t;
  } else {
    var et = doc.getElementById('tagNo'), em = doc.getElementById('tagNm');
    elChipS.textContent = ((et ? et.textContent : '') + ' ' + (em ? em.textContent : '')).trim();
  }
}
(function observeSteps(){
  var box = doc.querySelector('#steps, .steps, .steps-wrap') || doc.body;
  new MutationObserver(function(){ updateChip(); }).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'class'] });
})();

/* ───────────────────────────── dock 높이 추적 ───────────────────────────── */
function updateDockh(){
  var d = doc.getElementById('dock');
  var h = d ? (d.offsetHeight || 0) : 0;
  root.style.setProperty('--ux-dockh', Math.max(0, Math.round(h)) + 'px');
}
if (window.ResizeObserver){
  var dockEl = doc.getElementById('dock');
  if (dockEl){ try { new ResizeObserver(updateDockh).observe(dockEl); } catch (e) {} }
  try { new ResizeObserver(updateDockh).observe(doc.body); } catch (e) {}
}
new MutationObserver(updateDockh).observe(doc.body, { attributes: true, attributeFilter: ['class'] });

/* ───────────────────────────── 시작 ───────────────────────────── */
if (!st.base){ st.base = readVB(); st.baseStr = svg.getAttribute('viewBox') || ''; st.cx = st.base.x + st.base.w / 2; st.cy = st.base.y + st.base.h / 2; }
applyTimeline();
syncLabels(); updateZoomUI();
updateChip();
updateDockh();
window.addEventListener('load', function(){ updateDockh(); updateChip(); syncLabels(); try { window.dispatchEvent(new Event('resize')); } catch (e) {} });
setTimeout(function(){ updateDockh(); updateChip(); syncLabels(); }, 250);
setTimeout(function(){ updateDockh(); updateChip(); syncLabels(); }, 900);

/* ───────────────────────────── ⑦ 창 투명도 슬라이더 드래그 최우선 보호 (2026-12-28) ─────────────────────────────
   · #gvFooter 안의 투명도 슬라이더(input[type=range])를 끄는 동안 window.isSliderDragging = true (html.ux-slider-drag)
   · 드래그 중에는 엣지 탭·미니 칩·플로팅 패널(단어집·연표·범례)의 드래그/도킹/스와이프 핸들러가 모두 이벤트를 무시한다
   · 슬라이더 위에서 시작한 포인터·터치 이벤트는 위쪽(문서 밖)으로 전파하지 않는다 */
(function sliderPriorityUX(){
  window.isSliderDragging = false;
  var clearT = 0;
  function sliderOf(t){ return (t && t.closest) ? t.closest('#gvFooter input[type="range"], #gvAlphaRow input[type="range"], .voc-alpha') : null; }
  function start(ev){
    if (!sliderOf(ev.target)) return;
    window.isSliderDragging = true;
    root.classList.add('ux-slider-drag');
    clearTimeout(clearT);
  }
  function end(){
    if (!window.isSliderDragging) return;
    clearTimeout(clearT);
    clearT = setTimeout(function(){ window.isSliderDragging = false; root.classList.remove('ux-slider-drag'); }, 150);
  }
  ['pointerdown','touchstart','mousedown'].forEach(function(t){ doc.addEventListener(t, start, { capture: true, passive: true }); });
  ['pointerup','pointercancel','touchend','touchcancel','mouseup'].forEach(function(t){ doc.addEventListener(t, end, { capture: true, passive: true }); });
  ['pointerdown','touchstart','mousedown','pointermove','pointerup','touchend','click'].forEach(function(t){
    doc.addEventListener(t, function(ev){
      if (sliderOf(ev.target) || window.isSliderDragging) ev.stopPropagation();
    }, false);
  });
  window.USAN_SLIDER_ACTIVE = function(){ return !!window.isSliderDragging; };
})();

/* ───────────────────────────── ⑥ 엣지 탭 · 미니 칩 손짓 (2026-12-27 4차 · 연표·단어집 공통) ─────────────────────────────
   · 1탭(이동 < 10px) → 해당 패널 즉시 열기/복원
   · 엣지 탭을 안쪽으로 스와이프(왼쪽 탭 → 오른쪽 ≥ 28px · 오른쪽 탭 → 왼쪽 ≥ 28px) → 살짝 따라 나오는 피드백 뒤 패널 꺼내기
   · 꾹 누르기(300ms, 이동 < 10px) → 활성(.gv-edge-active · 골드 글로우 · scale 1.08 · 진동 15ms) → 자유 이동 모드
       · 위아래(엣지 따라)는 물론 지도 위 아무 좌표로든 끌어 놓기 → 그 자리 미니 칩으로 고정·저장
       · 화면 좌/우 끝(≤ 16px)에 놓으면 슬림 엣지 탭으로 도킹
   · 미니 칩은 바로 끌어 옮길 수 있고, 좌/우 끝(≤ 16px)까지 밀면 엣지 탭으로 도킹 · 그 외엔 그 자리 고정(저장)
   · touch-action:none + user-select:none + preventDefault/stopPropagation 으로 아래 지도 팬·글씨 선택·뒤로가기 제스처 차단
   · 상태 저장은 지도 인라인 스크립트와 같은 localStorage(usannote_gv2_win_v1) — 인라인 스크립트가 자기 옛 기억으로 다시 칠해도 이 층이 즉시 되돌린다
   · #2 하단 독 그립(.dock-grip)이 모바일 고정 푸터 위로 삐져나와 설명 본문(호민관…)과 겹치던 문제 → 그 푸터 안에서는 숨김(겹침 0px) */
(function edgePanelUX(){
  var LS_WIN = 'usannote_gv2_win_v1';
  var META = {
    voc: { edgeId: 'gvVocEdge', chipId: 'gvVocChip' },
    tl:  { edgeId: 'gvTlEdge',  chipId: 'gvTlChip' }
  };
  function byId(id){ return doc.getElementById(id); }
  /* 지도 인라인 스크립트는 DOMContentLoaded 에서 칩·엣지 탭을 만든다 — 이 파일(defer)이 먼저 돌 수 있으므로 날이 반짓하면 잠시 뒤 다시 시도 */
  if (!byId('gvVocEdge') && !byId('gvTlEdge')){
    if (!edgePanelUX._booted && !edgePanelUX._ran){
      edgePanelUX._booted = true;
      var bt = 0, tryBoot = function(){
        if (edgePanelUX._ran) return;
        if (doc.getElementById('gvVocEdge') || doc.getElementById('gvTlEdge')) edgePanelUX();
        else if (++bt <= 40) setTimeout(tryBoot, 50);
      };
      if (doc.readyState === 'complete') tryBoot();
      else { doc.addEventListener('DOMContentLoaded', function(){ setTimeout(tryBoot, 0); }); setTimeout(tryBoot, 60); }
    }
    return;
  }
  if (edgePanelUX._ran) return;
  edgePanelUX._ran = true;
  function validMode(m){ return m === 'panel' || m === 'chip' || m === 'edgeL' || m === 'edgeR'; }
  function numOrNull(v){ return (typeof v === 'number' && isFinite(v)) ? Math.round(v) : null; }
  function normState(o){
    o = o || {};
    return { mode: validMode(o.mode) ? o.mode : 'panel', x: numOrNull(o.x), y: numOrNull(o.y), edgeY: numOrNull(o.edgeY) };
  }
  function loadLS(){
    try {
      var o = JSON.parse(localStorage.getItem(LS_WIN) || 'null');
      if (o && typeof o === 'object') return { voc: normState(o.voc), tl: normState(o.tl) };
    } catch (e) {}
    return { voc: normState(null), tl: normState(null) };
  }
  var S = loadLS();
  /* 인라인 스크립트의 기억(mem) — 그것이 저장할 때 '어느 쪽이 바뀐 건지' 가려내는 데만 쓴다 */
  var mem = { voc: normState(S.voc), tl: normState(S.tl) };
  function merged(){ return { voc: normState(S.voc), tl: normState(S.tl) };
  }
  var proto = (window.Storage && Storage.prototype) || null;
  var origSet = proto ? proto.setItem : null;
  function writeLS(){ if (!origSet) return; try { origSet.call(window.localStorage, LS_WIN, JSON.stringify(merged())); } catch (e) {} }
  if (origSet){
    try {
      proto.setItem = function(k, v){
        if (k === LS_WIN && typeof v === 'string'){
          try {
            var nv = JSON.parse(v), did = false;
            if (nv && nv.voc && nv.tl){
              ['voc', 'tl'].forEach(function(w){
                var a = mem[w], b = normState(nv[w]);
                if (a.mode !== b.mode || a.x !== b.x || a.y !== b.y || a.edgeY !== b.edgeY){
                  S[w] = normState(b); mem[w] = normState(b); did = true;
                }
              });
              v = JSON.stringify(merged());
              if (did) setTimeout(enforceAll, 0);
            }
          } catch (e) {}
        }
        return origSet.call(this, k, v);
      };
    } catch (e) {}
  }

  /* ── 스테이지 좌표(가로 90° 회전 #landWrap 포함) ── */
  function isLandC(){ return root.classList.contains('ux-fs') && root.classList.contains('ux-land'); }
  function VWc(){ return isLandC() ? window.innerHeight : window.innerWidth; }
  function VHc(){ return isLandC() ? window.innerWidth : window.innerHeight; }
  function toStageRect(r){
    if (!isLandC()) return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    if (root.classList.contains('land-ccw')){
      var vh0 = window.innerHeight;
      return { left: vh0 - r.bottom, top: r.left, right: vh0 - r.top, bottom: r.left + r.width, width: r.height, height: r.width };
    }
    var vw0 = window.innerWidth;
    return { left: r.top, top: vw0 - r.left - r.width, right: r.top + r.height, bottom: vw0 - r.left, width: r.height, height: r.width };
  }
  function stageRectOf(el){ return el ? toStageRect(el.getBoundingClientRect()) : null; }
  function stagePointOf(e){
    if (!isLandC()) return { x: e.clientX, y: e.clientY };
    if (root.classList.contains('land-ccw')) return { x: window.innerHeight - e.clientY, y: e.clientX };
    return { x: e.clientY, y: window.innerWidth - e.clientX };
  }
  function clampC(v, a, b){ return v < a ? a : (v > b ? b : v); }
  function bounds(){
    var W = VWc(), H = VHc(), t = 0, b = H;
    var ft = byId('gvFooter');
    if (ft){
      var fr = stageRectOf(ft);
      if (fr && fr.height > 4 && fr.width > 4){
        if (fr.top + fr.height / 2 < H / 2) t = Math.max(t, fr.bottom + 8);   /* 상단 고정 푸터: 아래부터 사용 */
        else b = Math.min(b, fr.top - 8);                                     /* 하단 고정 푸터: 그 위(바깥 여백)까지만 사용 — 슬라이더 줄을 덮지 않게 */
      }
    }
    if (dockElRef && dockGBCR){
      var dr = toStageRect(dockGBCR());
      if (dr && dr.height > 4 && dr.width > 4){
        if (dr.top + dr.height / 2 < H / 2) t = Math.max(t, dr.bottom + 4);
        else b = Math.min(b, dr.top - 4);
      }
    }
    t = Math.max(0, Math.min(t, H - 48));
    return { l: 0, t: t, r: W, b: Math.max(t + 48, Math.min(H, b)) };
  }
  function clampBox(left, top, w, h){
    var lim = bounds();
    return { left: clampC(left, lim.l, Math.max(lim.l, lim.r - w)), top: clampC(top, lim.t, Math.max(lim.t, lim.b - h)) };
  }
  /* 독 실측은 가상화 전 원본으로 — 위쪽 도킹에서는 인라인 스크립트가 독을 '화면 아래 고정'으로 오해해
     패널 클램핑을 망가뜨리므로, 위쪽 도킹 중에만 stageLimits 에 '아래 여백 없음'(height 4)을 돌려준다 */
  var dockElRef = byId('dock');
  var dockGBCR = (dockElRef && dockElRef.getBoundingClientRect) ? dockElRef.getBoundingClientRect.bind(dockElRef) : null;
  function dockTopDocked(){ return !root.classList.contains('ux-fs') && root.classList.contains('gv2') && doc.body.classList.contains('dock-top'); }
  if (dockElRef && dockGBCR){
    try {
      dockElRef.getBoundingClientRect = function(){
        if (dockTopDocked()){
          var W = window.innerWidth, H = window.innerHeight;
          return { x: 0, y: H - 4, left: 0, top: H - 4, right: W, bottom: H, width: W, height: 4 };
        }
        return dockGBCR();
      };
    } catch (e) {}
  }

  /* ── 주입 CSS: 선택·스크롤·콜아웃 차단 + 활성 글로우 + 위치 변수 + 독 그립 겹침 제거 ── */
  var CSS = [
    '.gv-edge,.gv-chip{ touch-action:none !important; -webkit-user-select:none !important; user-select:none !important; -webkit-touch-callout:none !important; }',
    /* 위쪽 도킹 CSS 가 늦게 적용될 때 스크롤 앵커링이 페이지를 몰래 스크롤하지 않게 */
    'html.gv2{ overflow-anchor:none; }',
    '.gv-edge{ cursor:grab; }',
    '.gv-edge.gv-edge-sliding{ transition:transform .12s cubic-bezier(.22,1,.36,1) !important; }',
    '.gv-edge.gv-edge-active, .gv-chip.gv-edge-active{ z-index:9600 !important; transform:scale(1.08); background:rgba(34,58,92,.98) !important; border-color:#fde047 !important; color:#fff3bf !important; box-shadow:0 0 0 2px rgba(253,224,71,.85), 0 0 22px rgba(253,224,71,.72), 0 12px 26px rgba(0,0,0,.6) !important; transition:transform .12s ease, box-shadow .12s ease, background .12s ease; }',
    '.gv-edge.gv-edge-active .gv-edge-tx, .gv-chip.gv-edge-active b{ color:#fff3bf !important; }',
    '.gv-edge.ux-dragging, .gv-chip.ux-dragging{ transition:none !important; }',
    '.gv-edge.ux-dock-ready, .gv-chip.ux-dock-ready{ box-shadow:0 0 0 2px rgba(253,224,71,.95), 0 0 20px rgba(253,224,71,.6), 0 10px 24px rgba(0,0,0,.5) !important; }',
    '#gvVocChip{ left:var(--ux-voc-x, 12px) !important; top:var(--ux-voc-y, 70px) !important; }',
    '#gvTlChip{ left:var(--ux-tl-x, 12px) !important; top:var(--ux-tl-y, 70px) !important; }',
    'html.gv-voc-edgeL #gvVocEdge{ left:0 !important; right:auto !important; top:var(--ux-voc-ey, 25vh) !important; }',
    'html.gv-voc-edgeR #gvVocEdge{ left:auto !important; right:0 !important; top:var(--ux-voc-ey, 25vh) !important; }',
    'html.gv-tl-edgeL #gvTlEdge{ left:0 !important; right:auto !important; top:var(--ux-tl-ey, 25vh) !important; }',
    'html.gv-tl-edgeR #gvTlEdge{ left:auto !important; right:0 !important; top:var(--ux-tl-ey, 25vh) !important; }',
    'html.gv2 #gvVocEdge.ux-moving, html.gv2 #gvTlEdge.ux-moving{ left:var(--ux-mx, 0px) !important; top:var(--ux-my, 0px) !important; right:auto !important; }',
    /* #2 모바일 고정 푸터: 독 그립이 푸터 위 20px(설명 본문 '호민관'·단어집 '내 단어장' 위)로 삐져나오던 문제 → 그립을 푸터 안쪽 손잡이 바로 다시 배치(돌출 0px)
       + 열린 패널(연표·단어집)은 푸터·그립보다 항상 위(z 180) */
    'html.gv2:not(.ux-fs) .voc-panel, html.gv2:not(.ux-fs) .summary#timelinePanel{ z-index:180 !important; }',
    '@media (max-width:959px){',
    '  html.gv2:not(.ux-fs) .gold-footer{ padding-top:calc(16px + env(safe-area-inset-top, 0px)); }',
    '  html.gv2:not(.ux-fs) .gold-footer .dock-grip{ top:0 !important; bottom:auto !important; height:16px; width:96px; align-items:center; }',
    '  html.gv2:not(.ux-fs) .gold-footer .dock-grip::before{ left:50%; right:auto; top:6px; bottom:auto; width:46px; height:5px; margin-left:-23px; border-radius:999px; background:rgba(148,188,228,.62); }',
    '  html.gv2:not(.ux-fs) .gold-footer .dock-grip i{ display:none; }',
    '  html.gv2:not(.ux-fs) .gold-footer .dock-grip.dragging::before, html.gv2:not(.ux-fs) .gold-footer .dock-grip:active::before{ background:rgba(253,224,71,.95); }',
    '  /* 상단 도킹(#45156): #gvFooter 전체를 화면 위로 — 본문은 푸터 높이만큼 내려 시작, 그립은 푸터 안쪽 아래 모서리로 */',
    '  html.gv2:not(.ux-fs) body.dock-top .gold-footer{ top:0; bottom:auto; padding-top:calc(5px + env(safe-area-inset-top, 0px)); padding-bottom:calc(16px + env(safe-area-inset-bottom, 0px)); border-top:0; border-bottom:1px solid rgba(148,188,228,.22); box-shadow:0 8px 24px rgba(0,0,0,.42); }',
    '  html.gv2:not(.ux-fs) body.dock-top .gold-footer .dock-grip{ top:auto !important; bottom:0 !important; }',
    '  html.gv2:not(.ux-fs) body.dock-top .gold-footer .dock-grip::before{ top:5px; }',
    '  html.gv2:not(.ux-fs) body.dock-top .app{ padding-top:calc(var(--ux-footer-h, 150px) + 12px + env(safe-area-inset-top, 0px)) !important; padding-bottom:calc(16px + env(safe-area-inset-bottom, 0px)) !important; }',
    '  html.gv2:not(.ux-fs) body.dock-top #board{ padding-top:6px !important; }',
    '}'
  ].join('\n');
  var stl = doc.createElement('style'); stl.id = 'uxEdgeStyle'; stl.textContent = CSS;
  (doc.head || root).appendChild(stl);

  /* ── 상태 반영: 루트 클래스(gv-voc-chip/edge/edgeL/edgeR…)와 위치 변수 ── */
  var enforcing = false;
  function enforceOne(which){
    var m = META[which], ws = S[which];
    var eEdge = byId(m.edgeId), eChip = byId(m.chipId);
    if (!eEdge && !eChip) return;
    var pre = 'gv-' + which + '-';
    var want = [];
    if (ws.mode === 'chip') want.push('chip');
    else if (ws.mode === 'edgeL') want.push('edge', 'edgeL');
    else if (ws.mode === 'edgeR') want.push('edge', 'edgeR');
    enforcing = true;
    ['chip', 'edge', 'edgeL', 'edgeR'].forEach(function(k){
      var has = root.classList.contains(pre + k), need = want.indexOf(k) >= 0;
      if (has !== need){ if (need) root.classList.add(pre + k); else root.classList.remove(pre + k); }
    });
    enforcing = false;
    var lim = bounds();
    if (ws.mode === 'chip'){
      var w = eChip ? (eChip.offsetWidth || 96) : 96, h = eChip ? (eChip.offsetHeight || 36) : 36;
      var x = (ws.x == null) ? 12 : ws.x, y = (ws.y == null) ? 70 : ws.y;
      x = clampC(x, lim.l, Math.max(lim.l, lim.r - w));
      y = clampC(y, lim.t, Math.max(lim.t, lim.b - h));
      root.style.setProperty('--ux-' + which + '-x', Math.round(x) + 'px');
      root.style.setProperty('--ux-' + which + '-y', Math.round(y) + 'px');
    } else if (ws.mode === 'edgeL' || ws.mode === 'edgeR'){
      var eh = eEdge ? (eEdge.offsetHeight || 78) : 78;
      var ey = (ws.edgeY == null) ? Math.round(VHc() * 0.32) : ws.edgeY;
      ey = clampC(ey, lim.t + 4, Math.max(lim.t + 4, lim.b - eh - 4));
      /* 가로 회전에서 오른쪽(스테이지) 노란 도구 레일(goldSide)이 엣지 탭 자리를 덮는다 → 탭이 가리지 않는 높이로 비켜 앉힘 */
      var gsEl = byId('goldSide');
      if (gsEl){
        var gsD = ''; try { gsD = getComputedStyle(gsEl).display; } catch (e) {}
        if (gsD && gsD !== 'none'){
          var gr = stageRectOf(gsEl);
          if (gr && gr.height > 4 && gr.width > 4){
            var ew = eEdge ? (eEdge.offsetWidth || 25) : 25;
            var ex1 = (ws.mode === 'edgeL') ? lim.l : (lim.r - ew), ex2 = ex1 + ew;
            if (ex1 < gr.right && ex2 > gr.left && !(ey + eh <= gr.top - 2 || ey >= gr.bottom + 2)){
              var above = gr.top - 4 - eh, below = gr.bottom + 4;
              var okA = above >= lim.t + 4, okB = below <= lim.b - eh - 4;
              if (okA && okB) ey = (Math.abs(ey - above) <= Math.abs(ey - below)) ? above : below;
              else if (okA) ey = above;
              else if (okB) ey = below;
            }
          }
        }
      }
      root.style.setProperty('--ux-' + which + '-ey', Math.round(ey) + 'px');
    }
  }
  function enforceAll(){ enforceOne('voc'); enforceOne('tl'); }
  function classMode(which){
    var p = 'gv-' + which + '-';
    if (root.classList.contains(p + 'chip')) return 'chip';
    if (root.classList.contains(p + 'edgeL')) return 'edgeL';
    if (root.classList.contains(p + 'edgeR')) return 'edgeR';
    return 'panel';
  }
  function reconcile(){
    if (enforcing) return;
    /* 모드가 어긋났든(인라인 스크립트가 옛 기억으로 다시 칠함) 아니든, 클래스가 바뀔 때마다 좌표·가림 회피까지 다시 맞춘다 */
    enforceAll();
    var sig = stageSig();
    if (sig !== lastStageSig){
      lastStageSig = sig;
      /* 전체화면·가로 회전 직후에는 레일(goldSide) 배치가 끝난 뒤라야 가림 회피가 정확하다 */
      setTimeout(enforceAll, 60); setTimeout(enforceAll, 260); setTimeout(enforceAll, 600);
    }
  }
  function stageSig(){ return (root.classList.contains('ux-fs') ? 'f' : '') + (root.classList.contains('ux-land') ? 'l' : '') + (root.classList.contains('land-ccw') ? 'c' : ''); }
  var lastStageSig = stageSig();
  try { new MutationObserver(reconcile).observe(root, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}

  /* ── 열린 패널(연표·단어집·범례) 클램핑: 푸터 상·하 이동 뒤에도 화면 밖으로 잘리거나 터치 불가가 되지 않게 ── */
  function clampPanelEl(el){
    if (!el) return;
    var cs; try { cs = getComputedStyle(el); } catch (e) { return; }
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (cs.position !== 'fixed') return;
    var r = stageRectOf(el);
    if (!r || r.width < 2 || r.height < 2) return;
    var lim = bounds();
    var nl = clampC(r.left, lim.l, Math.max(lim.l, lim.r - r.width));
    var nt = clampC(r.top, lim.t, Math.max(lim.t, lim.b - r.height));
    if (Math.abs(nl - r.left) > 0.5) el.style.left = Math.round(nl) + 'px';
    if (Math.abs(nt - r.top) > 0.5){ el.style.top = Math.round(nt) + 'px'; el.style.bottom = 'auto'; }
  }
  function clampPanels(){
    if (root.classList.contains('ux-fs')) return;
    try { clampPanelEl(byId('vocPanel')); clampPanelEl(byId('timelinePanel')); clampPanelEl(byId('legend')); } catch (e) {}
  }
  function watchPanel(el){
    if (!el) return;
    try {
      new MutationObserver(function(){ if (!root.classList.contains('ux-fs')) clampPanelEl(el); }).observe(el, { attributes: true, attributeFilter: ['style'] });
    } catch (e) {}
  }
  watchPanel(byId('vocPanel')); watchPanel(byId('timelinePanel')); watchPanel(byId('legend'));
  /* 푸터 위/아래 도킹(body.dock-top) 등 body 클래스 변화 → 칩·엣지 좌표와 패널을 다시 맞춤 */
  try { new MutationObserver(function(){ syncFooterVar(); enforceAll(); clampPanels(); }).observe(doc.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
  /* 도킹 드롭 가이드(인라인 생성)를 실제 #gvFooter 크기·위치에 맞춰 준다 */
  function adjustDockGuide(){
    if (root.classList.contains('ux-fs')) return;
    var gd = doc.querySelector('.dock-drop-guide.on');
    if (!gd) return;
    var ft = byId('gvFooter');
    if (!ft) return;
    var fr = ft.getBoundingClientRect();
    if (!(fr.height > 4)) return;
    var curTop = parseFloat(gd.style.top) || 0;
    var toTop = curTop < window.innerHeight / 2;
    gd.style.height = Math.round(fr.height) + 'px';
    gd.style.top = Math.round(toTop ? 4 : (window.innerHeight - fr.height - 4)) + 'px';
  }
  doc.addEventListener('pointermove', function(){
    if (doc.querySelector('.dock-drop-guide.on')){ adjustDockGuide(); try { requestAnimationFrame(adjustDockGuide); } catch (e) {} }
  }, true);
  doc.addEventListener('rome:scene', function(){ setTimeout(syncFooterVar, 60); setTimeout(clampPanels, 80); setTimeout(clampPanels, 320); });
  try { if (window.ResizeObserver && byId('gvFooter')) new ResizeObserver(function(){ syncFooterVar(); clampPanels(); }).observe(byId('gvFooter')); } catch (e) {}

  function syncFooterVar(){
    var ft = byId('gvFooter');
    if (!ft) return;
    var h = Math.round(ft.offsetHeight || 0);
    if (h > 0) root.style.setProperty('--ux-footer-h', h + 'px');
  }
  function refreshAll(){ syncFooterVar(); enforceAll(); clampPanels(); }
  window.addEventListener('resize', function(){ refreshAll(); setTimeout(refreshAll, 80); setTimeout(refreshAll, 200); setTimeout(refreshAll, 420); });
  window.addEventListener('orientationchange', function(){ setTimeout(refreshAll, 160); setTimeout(refreshAll, 420); });

  /* ── 피드백 문구(5개 언어) ── */
  function toastFor(k){
    var L = root.getAttribute('lang') || 'ko';
    var T = {
      ko: { pin: '지도 위에 고정했어요 — 끌어서 옮기거나 탭하면 열려요', dock: '화면 끝에 도킹했어요 — 탭하면 열려요' },
      en: { pin: 'Pinned on the map — drag to move, tap to open', dock: 'Docked to the edge — tap to open' },
      ja: { pin: '地図の上に固定しました — ドラッグで移動、タップで開きます', dock: '画面端にドッキングしました — タップで開きます' },
      'zh-TW': { pin: '已固定在畫面上 — 拖曳移動、點一下開啟', dock: '已貼合到畫面邊緣 — 點一下即可展開' },
      'zh-CN': { pin: '已固定在画面上 — 拖动移动、点一下打开', dock: '已贴到屏幕边缘 — 点一下即可展开' }
    };
    var T2 = T[L] || T.ko;
    try { showToast(T2[k] || T.ko[k]); } catch (e) {}
  }
  function vibrate(ms){ try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ── 제스처 ── */
  var G = null, allowClick = false, suppressClickUntil = 0;
  function whichOf(el){
    if (!el) return null;
    if (el.id === 'gvVocEdge' || el.id === 'gvVocChip') return 'voc';
    if (el.id === 'gvTlEdge' || el.id === 'gvTlChip') return 'tl';
    return null;
  }
  function setVar(which, k, v){ root.style.setProperty('--ux-' + which + '-' + k, Math.round(v) + 'px'); }

  function clearGestureClasses(el){
    el.classList.remove('ux-dragging', 'ux-moving', 'gv-edge-sliding', 'gv-edge-active', 'ux-dock-ready');
    try { el.style.removeProperty('--ux-mx'); el.style.removeProperty('--ux-my'); } catch (e) {}
    if (el.style && el.style.transform) el.style.transform = '';
  }
  function endGesture(noSuppress){
    if (!G) return;
    var g = G; G = null;
    clearTimeout(g.timer);
    try { g.el.releasePointerCapture(g.pid); } catch (e) {}
    clearGestureClasses(g.el);
    /* 끌고 놓은 직후 브라우저가 만드는 딸림 click(주로 마우스)만 잠깐 막는다 — 1탭 열기 경로는 막지 않는다 */
    if (!noSuppress && g.moved) suppressClickUntil = Date.now() + 260;
  }
  function openPanel(which){
    var e = byId(META[which].edgeId);
    if (!e) return;
    S[which] = { mode: 'panel', x: S[which].x, y: S[which].y, edgeY: S[which].edgeY };
    mem[which] = normState(S[which]);
    allowClick = true;
    try { e.click(); } catch (err) {}
    allowClick = false;
    enforceAll(); writeLS();
    try { poke(); } catch (er) {}
  }
  function armActive(){
    if (!G || G.moved || G.opened) return;
    G.active = true;
    G.dragMode = 'free';
    G.el.classList.add('gv-edge-active');
    vibrate(15);
  }
  function swipeOpen(g){
    /* 안쪽 28px 돌파: 탭이 손끝을 따라 48px 미끄러져 나오는 피드백 → 손을 떼는 순간 패널을 꺼낸다.
       손가락을 뗄 때까지 포인터 캡처를 유지해 아래 새로 열린 패널 헤더 등에 이벤트가 새지 않게 한다 */
    g.opened = true;
    clearTimeout(g.timer);
    g.el.classList.add('gv-edge-sliding');
    g.el.style.transform = 'translateX(' + (g.side === 'L' ? 48 : -48) + 'px)';
    suppressClickUntil = Date.now() + 420;
  }
  function dropAt(g, left, top){
    var W = VWc(), lim = bounds();
    var w = g.sw, h = g.sh, which = g.which;
    endGesture();
    if (left <= 16){
      S[which] = { mode: 'edgeL', x: S[which].x, y: S[which].y, edgeY: Math.round(clampC(top, lim.t + 4, Math.max(lim.t + 4, lim.b - h - 4))) };
      enforceAll(); writeLS(); toastFor('dock');
    } else if (left + w >= W - 16){
      S[which] = { mode: 'edgeR', x: S[which].x, y: S[which].y, edgeY: Math.round(clampC(top, lim.t + 4, Math.max(lim.t + 4, lim.b - h - 4))) };
      enforceAll(); writeLS(); toastFor('dock');
    } else {
      var wasEdge = (g.kind === 'edge');
      S[which] = { mode: 'chip', x: Math.round(left), y: Math.round(top), edgeY: S[which].edgeY };
      enforceAll(); writeLS();
      if (wasEdge) toastFor('pin');
    }
    try { poke(); } catch (e) {}
  }

  function onDown(ev){
    if (window.isSliderDragging) return; /* 2026-12-28: 창 투명도 슬라이더를 끄는 중에는 엣지 탭·미니 칩 제스처 전면 무시 */
    if (G) return;
    var t = ev.target && ev.target.closest ? ev.target.closest('.gv-edge, .gv-chip') : null;
    if (!t) return;
    var which = whichOf(t); if (!which) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    var r = stageRectOf(t), pt = stagePointOf(ev);
    if (!r || !pt) return;
    var kind = t.classList.contains('gv-edge') ? 'edge' : 'chip';
    G = {
      el: t, which: which, kind: kind, pid: ev.pointerId, ptype: ev.pointerType || 'mouse',
      sx: pt.x, sy: pt.y, sl: r.left, st: r.top, sw: r.width, sh: r.height,
      moved: false, active: false, opened: false, dragMode: '',
      side: (S[which].mode === 'edgeR' || (kind === 'edge' && r.left > VWc() / 2)) ? 'R' : 'L',
      curL: r.left, curT: r.top, edgeTop: r.top, timer: 0
    };
    if (which === 'voc' && S.voc.mode !== 'edgeL' && S.voc.mode !== 'edgeR') G.side = 'L';
    try { t.setPointerCapture(ev.pointerId); } catch (e) {}
    var pid0 = ev.pointerId;
    if (G.ptype !== 'mouse'){
      G.timer = setTimeout(function(){ if (G && G.pid === pid0) armActive(); }, 300);
    }
    if (ev.cancelable) ev.preventDefault();
    ev.stopPropagation();
    try { poke(); } catch (e) {}
  }

  function onMove(ev){
    if (!G || ev.pointerId !== G.pid) return;
    var pt = stagePointOf(ev);
    var dx = pt.x - G.sx, dy = pt.y - G.sy;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (ev.cancelable) ev.preventDefault();
    ev.stopPropagation();
    if (G.opened) return;   /* 스와이프로 꺼내는 중 — 손 뗄 때까지 다른 곳으로 새지 않게 여기서 멈춤 */
    if (!G.active && !G.moved && G.ptype === 'mouse' && dist >= 10){
      G.moved = true; clearTimeout(G.timer); G.dragMode = 'free';
      G.el.classList.add('ux-dragging');
    }
    if (!G.active && !G.moved && dist >= 10){
      G.moved = true; clearTimeout(G.timer);
      if (G.kind === 'chip'){ G.dragMode = 'free'; G.el.classList.add('ux-dragging'); }
      else {
        var inward0 = G.side === 'L' ? dx : -dx;
        if (inward0 >= 28){ swipeOpen(G); return; }
        G.dragMode = (Math.abs(dy) > Math.abs(inward0)) ? 'edge-slide' : 'edge-pull';
      }
    }
    if (G.active){
      if (dist >= 1) G.moved = true;
      G.dragMode = 'free';
      if (!G.el.classList.contains('ux-dragging')) G.el.classList.add('ux-dragging');
    }
    if (G.dragMode === 'free'){
      var c = clampBox(G.sl + dx, G.st + dy, G.sw, G.sh);
      G.curL = c.left; G.curT = c.top;
      var near = (c.left <= 16 || c.left + G.sw >= VWc() - 16);
      G.el.classList.toggle('ux-dock-ready', near);
      if (G.kind === 'edge'){
        G.el.classList.add('ux-moving');
        G.el.style.setProperty('--ux-mx', Math.round(c.left) + 'px');
        G.el.style.setProperty('--ux-my', Math.round(c.top) + 'px');
      } else {
        S[G.which].x = Math.round(c.left); S[G.which].y = Math.round(c.top);
        setVar(G.which, 'x', c.left); setVar(G.which, 'y', c.top);
      }
      return;
    }
    if (G.kind === 'edge'){
      if (G.dragMode === 'edge-slide'){
        var lim = bounds(), eh = G.sh;
        var ny = clampC(G.edgeTop + dy, lim.t + 4, Math.max(lim.t + 4, lim.b - eh - 4));
        G.curT = ny; S[G.which].edgeY = Math.round(ny);
        setVar(G.which, 'ey', ny);
      } else if (G.dragMode === 'edge-pull'){
        var inward = G.side === 'L' ? dx : -dx;
        if (inward >= 28){ swipeOpen(G); return; }
        var pull = inward >= 0 ? Math.min(22, inward * 0.6) : Math.max(-8, inward * 0.25);
        G.el.style.transform = 'translateX(' + (G.side === 'L' ? pull : -pull) + 'px)';
      }
    }
  }

  function onUp(ev){
    if (!G || ev.pointerId !== G.pid) return;
    var g = G;
    if (ev.cancelable) ev.preventDefault();
    ev.stopPropagation();
    clearTimeout(g.timer);
    if (g.opened){ var ow = g.which; endGesture(true); openPanel(ow); return; }
    if (!g.moved){
      var wasActive = g.active;
      endGesture(true);
      if (!wasActive) openPanel(g.which);
      return;
    }
    if (g.kind === 'edge' && !g.active && g.dragMode === 'edge-slide'){
      endGesture(); writeLS(); try { poke(); } catch (e) {}
      return;
    }
    if (g.kind === 'edge' && !g.active && g.dragMode === 'edge-pull'){
      endGesture(); return;
    }
    dropAt(g, g.curL, g.curT);
  }

  doc.addEventListener('pointerdown', onDown, true);
  doc.addEventListener('pointermove', onMove, true);
  doc.addEventListener('pointerup', onUp, true);
  doc.addEventListener('pointercancel', onUp, true);
  doc.addEventListener('touchstart', function(ev){
    if (window.isSliderDragging) return; /* 2026-12-28: 슬라이더 드래그 보호 */
    var t = ev.target && ev.target.closest ? ev.target.closest('.gv-edge, .gv-chip') : null;
    if (!t) return;
    if (ev.cancelable) ev.preventDefault();
    ev.stopPropagation();
  }, { capture: true, passive: false });
  doc.addEventListener('contextmenu', function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest('.gv-edge, .gv-chip') : null;
    if (t) ev.preventDefault();
  }, true);
  doc.addEventListener('click', function(ev){
    if (window.isSliderDragging) return; /* 2026-12-28: 슬라이더 드래그 직후 딸림 클릭 보호 */
    var t = ev.target && ev.target.closest ? ev.target.closest('.gv-edge, .gv-chip') : null;
    if (!t) return;
    if (allowClick) return;
    if (Date.now() < suppressClickUntil){ ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); return; }
    if (t.classList.contains('gv-chip')){
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      var w = whichOf(t); if (w) openPanel(w);
    }
  }, true);

  /* 시작 */
  refreshAll();
  setTimeout(refreshAll, 120); setTimeout(refreshAll, 350); setTimeout(refreshAll, 900);
  window.addEventListener('load', function(){ setTimeout(refreshAll, 60); });
})();

/* ───────────────────────────── ⑧ 2026-12-28 8편 지도 마감 묶음 (?v=1228b) ───────────────────────────── */

/* ⑧-1 하단 푸터: ☂️ → bv6 미니 우산(골드 림), ⚠️ → 단색 라인 경고 아이콘 */
function uxFooterBrand(){
  var REP_SVG = '<svg class="ux-ico-rep" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 14.6a2.1 2.1 0 0 1-2.1 2.1H7.4L3.5 20.6V5.2a2.1 2.1 0 0 1 2.1-2.1h12.8a2.1 2.1 0 0 1 2.1 2.1z"/><path d="M12 7v4.6"/><circle class="ux-rep-dot" cx="12" cy="15.05" r="1.05"/></svg>';
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function footMark(){
    var m = doc.createElement('span'); m.className = 'ux-foot-mark'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<img src="icons/icon-bv6.svg" alt="" width="17" height="17">';
    return m;
  }
  function fixFoot(){
    $$('footer.foot').forEach(function(foot){
      if (foot.querySelector('.ux-foot-mark')) return;
      var kids = Array.prototype.slice.call(foot.childNodes);
      for (var i = 0; i < kids.length; i++){
        var n = kids[i];
        if (n.nodeType === 1 && n.tagName === 'SPAN' && !n.id && /☂/.test(n.textContent || '')){
          foot.replaceChild(footMark(), n); return;
        }
      }
    });
  }
  function fixReport(){
    var el = doc.querySelector('.ux-footline .ux-report-inline');
    if (!el || el.querySelector('svg.ux-ico-rep')) return;
    var tx = String(el.textContent || '').replace(/[⚠\uFE0F\s]+/g, ' ').trim();
    el.innerHTML = REP_SVG + (tx ? ' <span class="ux-rep-tx">' + esc(tx) + '</span>' : '');
  }
  fixFoot(); fixReport();
  var rbtn = doc.querySelector('.ux-footline .ux-report-inline');
  if (rbtn && window.MutationObserver){
    try { new MutationObserver(function(){ if (!rbtn.querySelector('svg.ux-ico-rep')) fixReport(); }).observe(rbtn, { childList: true }); } catch (e) {}
  }
  setTimeout(function(){ fixFoot(); fixReport(); }, 500);
}

/* ⑧-2 시대의 흐름 — 4색 시대 구분 + 오디오 currentTime/duration 실시간 게이지 */
window.USAN_ERA_COLORS = ['#E06D53', '#D9A043', '#4E90C8', '#5BAE7F'];
window.USAN_ERA_DATA = {"roman-empire-map":{"start":"BC 509","end":"AD 476","segs":[{"w":26,"r":"BC 509–27","t":{"ko":"공화정 출발 · 포에니 전쟁 · 카이사르","en":"Republic begins · Punic Wars · Caesar","ja":"共和政の始まり・ポエニ戦争・カエサル","zh-TW":"共和國起步・布匿戰爭・凱撒","zh-CN":"共和国起步・布匿战争・凯撒"}},{"w":24,"r":"BC 27–AD 116","t":{"ko":"아우구스투스 · 트라야누스 최대 판도","en":"Augustus · Trajan’s peak","ja":"アウグストゥス・トラヤヌス最盛期","zh-TW":"奧古斯都・圖拉真最大版圖","zh-CN":"奥古斯都・图拉真最大版图"}},{"w":22,"r":"AD 235–330","t":{"ko":"3세기 위기 · 콘스탄티누스","en":"3rd-century crisis · Constantine","ja":"3世紀の危機・コンスタンティヌス","zh-TW":"三世紀危機・君士坦丁","zh-CN":"三世纪危机・君士坦丁"}},{"w":28,"r":"AD 395–476","t":{"ko":"동서 분열 · 서로마 멸망(476)","en":"East–West split · Fall of the West (476)","ja":"東西分裂・西ローマ滅亡(476)","zh-TW":"東西分裂・西羅馬滅亡(476)","zh-CN":"东西分裂・西罗马灭亡(476)"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},"world-civ-map":{"start":"BC 3500","end":"BC 1200","segs":[{"w":26,"r":"BC 3500–3000","t":{"ko":"메소포타미아 — 수메르 · 쐐기문자","en":"Mesopotamia — Sumer · cuneiform","ja":"メソポタミア — シュメール・楔形文字","zh-TW":"美索不達米亞 — 蘇美・楔形文字","zh-CN":"美索不达米亚 — 苏美尔・楔形文字"}},{"w":24,"r":"BC 2600–2000","t":{"ko":"이집트 피라미드 · 인더스 계획도시","en":"Egypt’s pyramids · Indus planned cities","ja":"エジプトのピラミッド・インダス計画都市","zh-TW":"埃及金字塔・印度河計畫城市","zh-CN":"埃及金字塔・印度河规划城市"}},{"w":24,"r":"BC 1900–1500","t":{"ko":"함무라비 법전 · 은(상) 청동기","en":"Hammurabi’s code · Shang bronzes","ja":"ハンムラビ法典・殷（商）の青銅器","zh-TW":"漢摩拉比法典・商代青銅器","zh-CN":"汉谟拉比法典・商代青铜器"}},{"w":26,"r":"BC 1400–1200","t":{"ko":"갑골문 · 철기 전파","en":"Oracle bones · iron spreads","ja":"甲骨文字・鉄器の伝播","zh-TW":"甲骨文・鐵器傳播","zh-CN":"甲骨文・铁器传播"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},"history-map":{"start":{"ko":"전승 BC 2333","en":"trad. 2333 BC","ja":"伝承 BC 2333","zh-TW":"傳說 西元前2333","zh-CN":"传说 公元前2333"},"end":"1953","segs":[{"w":30,"r":"BC 2333–676","t":{"ko":"고조선 · 삼국시대 · 신라 통일(676)","en":"Gojoseon · Three Kingdoms · Silla unifies (676)","ja":"古朝鮮・三国時代・新羅統一(676)","zh-TW":"古朝鮮・三國時代・新羅統一(676)","zh-CN":"古朝鲜・三国时代・新罗统一(676)"}},{"w":24,"r":"676–1392","t":{"ko":"남북국 · 고려 — 귀주대첩(1019)","en":"North–South States · Goryeo — Gwiju (1019)","ja":"南北国・高麗 — 亀州大捷(1019)","zh-TW":"南北國・高麗 — 龜州大捷(1019)","zh-CN":"南北国・高丽 — 龟州大捷(1019)"}},{"w":24,"r":"1392–1910","t":{"ko":"조선 — 임진왜란(1592~98) · 한글","en":"Joseon — Imjin War (1592–98) · Hangul","ja":"朝鮮 — 壬辰倭乱(1592〜98)・ハングル","zh-TW":"朝鮮 — 壬辰倭亂(1592～98)・訓民正音","zh-CN":"朝鲜 — 壬辰倭乱(1592～98)・训民正音"}},{"w":22,"r":"1910–1953","t":{"ko":"봉오동·청산리(1920) · 광복 · 정전(1953)","en":"Bongo-dong & Cheongsan-ri (1920) · Liberation · Armistice (1953)","ja":"鳳梧洞・青山里(1920)・光復・休戦(1953)","zh-TW":"鳳梧洞・青山里(1920)・光復・停戰(1953)","zh-CN":"凤梧洞・青山里(1920)・光复・停战(1953)"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},"bible-map":{"start":"BC 2000","end":"AD 60","segs":[{"w":26,"r":"BC 2000–930","t":{"ko":"아브라함 · 출애굽 · 다윗 통일 왕국","en":"Abraham · Exodus · David’s united kingdom","ja":"アブラハム・出エジプト・ダビデ統一王国","zh-TW":"亞伯拉罕・出埃及・大衛統一王國","zh-CN":"亚伯拉罕・出埃及・大卫统一王国"}},{"w":22,"r":"BC 930–586","t":{"ko":"남북 분열 · 바빌론 유수(586)","en":"Kingdom divides · Babylonian exile (586 BC)","ja":"南北分裂・バビロン捕囚(BC 586)","zh-TW":"南北分裂・巴比倫被擄(BC 586)","zh-CN":"南北分裂・巴比伦被掳(BC 586)"}},{"w":26,"r":"BC 586–AD 30","t":{"ko":"예루살렘 귀환 · 예수님 생애","en":"Return to Jerusalem · life of Jesus","ja":"エルサレム帰還・イエスの生涯","zh-TW":"歸回耶路撒冷・耶穌生平","zh-CN":"归回耶路撒冷・耶稣生平"}},{"w":26,"r":"AD 30–60","t":{"ko":"바울 선교 · 로마 압송(60)","en":"Paul’s journeys · voyage to Rome (AD 60)","ja":"パウロの伝道・ローマ護送(AD 60)","zh-TW":"保羅宣教・押送羅馬(AD 60)","zh-CN":"保罗宣教・押送罗马(AD 60)"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},"crusades-map":{"start":"1095","end":"1291","segs":[{"w":20,"r":"1095–1099","t":{"ko":"클레르몽 · 1차 예루살렘 입성(1099)","en":"Clermont · First Crusade takes Jerusalem (1099)","ja":"クレルモン・第1回十字軍エルサレム入城(1099)","zh-TW":"克萊蒙・第一次十字軍入耶路撒冷(1099)","zh-CN":"克莱蒙・第一次十字军入耶路撒冷(1099)"}},{"w":26,"r":"1147–1187","t":{"ko":"2차 십자군 · 하틴 전투(1187) 살라딘 승리","en":"Second Crusade · Hattin (1187), Saladin wins","ja":"第2回十字軍・ハッティン(1187)サラディン勝利","zh-TW":"第二次十字軍・哈丁戰役(1187)薩拉丁勝","zh-CN":"第二次十字军・哈丁战役(1187)萨拉丁胜"}},{"w":22,"r":"1189–1204","t":{"ko":"3차 십자군 · 1192 휴전 · 콘스탄티노폴리스(1204)","en":"Third Crusade · truce 1192 · Constantinople (1204)","ja":"第3回十字軍・1192休戦・コンスタンティノープル(1204)","zh-TW":"第三次十字軍・1192休戰・君士坦丁堡(1204)","zh-CN":"第三次十字军・1192休战・君士坦丁堡(1204)"}},{"w":32,"r":"1217–1291","t":{"ko":"5~8차 · 아크레 함락(1291)","en":"5th–8th · Fall of Acre (1291)","ja":"第5〜8回・アッコー陥落(1291)","zh-TW":"第五～八次・阿卡陷落(1291)","zh-CN":"第五～八次・阿卡陷落(1291)"}}],"mid":{"ko":"한눈에 보는 전쟁 흐름","en":"The war at a glance","ja":"ひと目でわかる戦争の流れ","zh-TW":"一眼看懂戰爭脈絡","zh-CN":"一眼看懂战争脉络"}},"exploration-map":{"start":"1453","end":{"ko":"17세기","en":"17th c.","ja":"17世紀","zh-TW":"17世紀","zh-CN":"17世纪"},"segs":[{"w":20,"r":"1453–1492","t":{"ko":"콘스탄티노폴리스 함락 · 콜럼버스(1492)","en":"Fall of Constantinople · Columbus (1492)","ja":"コンスタンティノープル陥落・コロンブス(1492)","zh-TW":"君士坦丁堡陷落・哥倫布(1492)","zh-CN":"君士坦丁堡陷落・哥伦布(1492)"}},{"w":24,"r":"1494–1522","t":{"ko":"토르데시야스 · 다 가마(1498) · 세계 일주(1522)","en":"Tordesillas · Da Gama (1498) · circumnavigation (1522)","ja":"トルデシリャス・ダ・ガマ(1498)・世界一周(1522)","zh-TW":"托德西利亞斯・達伽馬(1498)・環球航行(1522)","zh-CN":"托德西利亚斯・达伽马(1498)・环球航行(1522)"}},{"w":28,"r":"1521–1545","t":{"ko":"아즈텍·잉카 정복 · 포토시 은광(1545)","en":"Aztec & Inca conquests · Potosí silver (1545)","ja":"アステカ・インカ征服・ポトシ銀山(1545)","zh-TW":"阿茲特克・印加征服・波托西銀礦(1545)","zh-CN":"阿兹特克・印加征服・波托西银矿(1545)"}},{"w":28,"r":{"ko":"1545–17C","en":"1545–17C","ja":"1545–17世紀","zh-TW":"1545–17世紀","zh-CN":"1545–17世纪"},"t":{"ko":"은의 흐름 · 콜럼버스 교환","en":"Silver flow · Columbian Exchange","ja":"銀の流れ・コロンブス交換","zh-TW":"白銀流向・哥倫布大交換","zh-CN":"白银流向・哥伦布大交换"}}],"mid":{"ko":"한눈에 보는 흐름","en":"At a glance","ja":"ひと目でわかる流れ","zh-TW":"一眼看懂脈絡","zh-CN":"一眼看懂脉络"}},"ww1-map":{"start":"1914.06","end":"1918.11","segs":[{"w":18,"r":"14.06–14.09","t":{"ko":"사라예보 · 슐리펜 · 마른강","en":"Sarajevo · Schlieffen · the Marne","ja":"サラエボ・シュリーフェン・マルヌ","zh-TW":"塞拉耶佛・施里芬・馬恩河","zh-CN":"塞拉耶佛・施里芬・马恩河"}},{"w":30,"r":"14.10–16.12","t":{"ko":"갈리폴리 · 베르됭 · 솜","en":"Gallipoli · Verdun · the Somme","ja":"ガリポリ・ヴェルダン・ソンム","zh-TW":"加里波利・凡爾登・索姆","zh-CN":"加里波利・凡尔登・索姆"}},{"w":24,"r":"17.01–17.12","t":{"ko":"유틀란트 · 러시아 혁명 · 미국 참전","en":"Jutland · Russian Revolution · US entry","ja":"ユトランド・ロシア革命・アメリカ参戦","zh-TW":"日德蘭・俄國革命・美國參戰","zh-CN":"日德兰・俄国革命・美国参战"}},{"w":28,"r":"18.01–18.11","t":{"ko":"100일 공세 · 콩피에뉴(11)","en":"Hundred Days · Compiègne (Nov)","ja":"100日攻勢・コンピエーニュ(11)","zh-TW":"百日攻勢・貢比涅(11)","zh-CN":"百日攻势・贡比涅(11)"}}],"mid":{"ko":"한눈에 보는 전쟁 흐름","en":"The war at a glance","ja":"ひと目でわかる戦争の流れ","zh-TW":"一眼看懂戰爭脈絡","zh-CN":"一眼看懂战争脉络"}},"ww2-map":{"start":"1939.09","end":"1945.08","segs":[{"w":20,"r":"39.09–40.07","t":{"ko":"폴란드 침공 · 됭케르크 · 영국 항공전","en":"Invasion of Poland · Dunkirk · Battle of Britain","ja":"ポーランド侵攻・ダンケルク・バトル・オブ・ブリテン","zh-TW":"波蘭入侵・敦克爾克・不列顛空戰","zh-CN":"波兰入侵・敦克尔克・不列颠空战"}},{"w":22,"r":"41.06–42.06","t":{"ko":"바르바로사 · 진주만 · 미드웨이","en":"Barbarossa · Pearl Harbor · Midway","ja":"バルバロッサ・真珠湾・ミッドウェー","zh-TW":"巴巴羅薩・珍珠港・中途島","zh-CN":"巴巴罗萨・珍珠港・中途岛"}},{"w":28,"r":"42.07–44.06","t":{"ko":"스탈린그라드 · 노르망디 상륙","en":"Stalingrad · Normandy landings","ja":"スターリングラード・ノルマンディー上陸","zh-TW":"史達林格勒・諾曼第登陸","zh-CN":"史达林格勒・诺曼第登陆"}},{"w":30,"r":"45.02–45.08","t":{"ko":"얄타 · 독일 항복(05) · 원폭·광복(08)","en":"Yalta · German surrender (05) · atomic bombs & liberation (08)","ja":"ヤルタ・ドイツ降伏(05)・原爆・光復(08)","zh-TW":"雅爾達・德國投降(05)・原爆・光復(08)","zh-CN":"雅尔达・德国投降(05)・原爆・光复(08)"}}],"mid":{"ko":"한눈에 보는 전쟁 흐름","en":"The war at a glance","ja":"ひと目でわかる戦争の流れ","zh-TW":"一眼看懂戰爭脈絡","zh-CN":"一眼看懂战争脉络"}}};
function uxEraGauge(){
  if (!root.classList.contains('gv2')) return;
  var slug = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  var E = window.USAN_ERA_DATA && window.USAN_ERA_DATA[slug];
  if (!E || !E.segs || !E.segs.length) return;
  var panel = doc.getElementById('timelinePanel'), flow = doc.getElementById('flow');
  if (!panel) return;
  var lang = function(){ return root.getAttribute('lang') || 'ko'; };
  function pick(v, L){ if (v && typeof v === 'object' && !Array.isArray(v)) return v[L] || v.ko || ''; return v == null ? '' : String(v); }
  var MID_TXT = { ko: '한눈에 보는 흐름', en: 'At a glance', ja: 'ひと目でわかる流れ', 'zh-TW': '一眼看懂脈絡', 'zh-CN': '一眼看懂脉络' };
  var sum = 0; E.segs.forEach(function(s){ sum += (s.w || 25); }); sum = sum || 100;
  var bar = doc.createElement('div'); bar.className = 'ux-era'; bar.id = 'uxEra'; bar.setAttribute('aria-hidden', 'true');
  var h = '<div class="ux-era-bar" id="uxEraBar">';
  E.segs.forEach(function(s, i){
    var col = window.USAN_ERA_COLORS[i % window.USAN_ERA_COLORS.length];
    h += '<span class="ux-era-seg" data-i="' + i + '" style="flex:' + (s.w || 25) + ' 0 0;--ec:' + col + '"><b></b></span>';
  });
  h += '</div><div class="ux-era-tip"><span id="uxEraStart"></span><span class="ux-era-mid" id="uxEraMid"></span><span id="uxEraEnd"></span></div>';
  h += '<div class="ux-era-legend" id="uxEraLegend">';
  E.segs.forEach(function(s, i){
    var col = window.USAN_ERA_COLORS[i % window.USAN_ERA_COLORS.length];
    h += '<div class="ux-era-li" style="--ec:' + col + '"><i class="ux-era-dot"></i><span class="ux-era-t"><b class="ux-era-r"></b><span class="ux-era-x"></span></span></div>';
  });
  h += '</div>';
  bar.innerHTML = h;
  if (flow && flow.parentNode === panel) panel.insertBefore(bar, flow.nextSibling);
  else panel.appendChild(bar);
  var segs = $$('.ux-era-seg', bar), fills = segs.map(function(s){ return s.querySelector('b'); });
  var stepsEl = doc.getElementById('steps'), audio = doc.getElementById('docentAudio');
  function stepArr(){ return $$('.step', stepsEl || panel); }
  function curIdx(){ var a = stepArr(); for (var i = 0; i < a.length; i++){ if (a[i].getAttribute('aria-current') === 'true') return i; } return 0; }
  var eraScene = -1;
  function paint(){
    var N = stepArr().length || 1, i = clamp(curIdx(), 0, N - 1), f = 0;
    if (audio && eraScene === i && audio.duration && isFinite(audio.duration)) f = clamp(audio.currentTime / audio.duration, 0, 1);
    var total = (i + f) / N, acc = 0;
    for (var k = 0; k < segs.length; k++){
      var w = (E.segs[k].w || 25) / sum;
      var local = clamp((total - acc) / w, 0, 1);
      fills[k].style.width = (local * 100).toFixed(1) + '%';
      segs[k].setAttribute('data-full', local >= 0.999 ? '1' : '0');
      acc += w;
    }
  }
  var raf = 0;
  function tick(){ paint(); raf = (audio && !audio.paused && !audio.ended) ? requestAnimationFrame(tick) : 0; }
  function kick(){ paint(); if (audio && !audio.paused && !audio.ended && !raf) raf = requestAnimationFrame(tick); }
  if (audio){
    audio.addEventListener('play', function(){ eraScene = curIdx(); kick(); });
    audio.addEventListener('pause', function(){ eraScene = curIdx(); paint(); });
    audio.addEventListener('ended', function(){ eraScene = curIdx(); paint(); });
    audio.addEventListener('timeupdate', function(){ if (!raf) paint(); });
    audio.addEventListener('seeked', function(){ if (!raf) paint(); });
  }
  doc.addEventListener('rome:scene', function(){ setTimeout(kick, 30); setTimeout(kick, 260); });
  if (stepsEl && window.MutationObserver){
    try { new MutationObserver(function(){ if (!raf) paint(); }).observe(stepsEl, { subtree: true, attributes: true, attributeFilter: ['aria-current'] }); } catch (e) {}
  }
  function applyLang(){
    var L = lang();
    var se = doc.getElementById('uxEraStart'), me = doc.getElementById('uxEraMid'), ee = doc.getElementById('uxEraEnd');
    if (se) se.textContent = pick(E.start, L);
    if (me) me.textContent = pick(E.mid, L) || (MID_TXT[L] || MID_TXT.ko);
    if (ee) ee.textContent = pick(E.end, L);
    var lis = $$('.ux-era-li', bar);
    E.segs.forEach(function(s, i){
      var li = lis[i]; if (!li) return;
      li.querySelector('.ux-era-r').textContent = pick(s.r, L);
      li.querySelector('.ux-era-x').textContent = pick(s.t, L);
    });
  }
  applyLang();
  try { new MutationObserver(applyLang).observe(root, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {}
  paint();
  setTimeout(function(){ try { window.dispatchEvent(new Event('resize')); } catch (e) {} kick(); }, 80);
  setTimeout(kick, 400);
}

/* ⑧-3 전역 오디오 매너 모드 — 첫 방문 기본 음소거 · 스피커 펄스 · 영구 기억 · 1.0초 볼륨 페이드인 */
function uxAudioManner(){
  if (!root.classList.contains('gv2')) return;
  var LS_ON = 'usannote_audio_on_v1';         /* '1' = 소리 켬 · 그 외 = 음소거(첫 방문 기본) */
  var FADE_MS = 1000;
  var on = false;
  try { on = localStorage.getItem(LS_ON) === '1'; } catch (e) {}
  var TXT = {
    ko: { on: '소리 켜짐 — 누르면 음소거', off: '소리 음소거 중 — 누르면 켜기 (첫 방문 기본 음소거)', tip: '음소거 중이에요 — 스피커를 눌러 소리를 켜세요' },
    en: { on: 'Sound on — tap to mute', off: 'Muted — tap to turn sound on (muted by default)', tip: 'Muted — tap the speaker to turn sound on' },
    ja: { on: '音声オン — タップでミュート', off: 'ミュート中 — タップで音声をオン（初回は既定でミュート）', tip: 'ミュート中 — スピーカーを押して音を出します' },
    'zh-TW': { on: '聲音開啟 — 點一下靜音', off: '已靜音 — 點一下開啟聲音（首次預設靜音）', tip: '目前靜音 — 點喇叭即可開啟聲音' },
    'zh-CN': { on: '声音开启 — 点一下静音', off: '已静音 — 点一下开启声音（首次默认静音）', tip: '已静音 — 点喇叭即可开启声音' }
  };
  function T(){ var L = root.getAttribute('lang') || 'ko'; return TXT[L] || TXT.ko; }
  var SVG_OFF = '<svg class="ux-au-off" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.6 9.2h3.1L11.4 5.4v13.2l-4.7-3.8H3.6z"/><path d="M15.4 9.4l4.8 5.2M20.2 9.4l-4.8 5.2"/></svg>';
  var SVG_ON = '<svg class="ux-au-on" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.6 9.2h3.1L11.4 5.4v13.2l-4.7-3.8H3.6z"/><path d="M14.8 8.9a4.6 4.6 0 0 1 0 6.2M17.6 6.2a8.4 8.4 0 0 1 0 11.6"/></svg>';
  function audios(){ return $$('audio'); }
  function stopFade(a){ if (a && a.__uxFade){ cancelAnimationFrame(a.__uxFade); a.__uxFade = 0; } }
  function fadeIn(a){
    stopFade(a);
    if (!on){ try { a.muted = true; } catch (e) {} return; }
    try { a.muted = false; a.volume = 0; } catch (e) {}
    var t0 = 0;
    function step(ts){
      if (!a.__uxFade) return;
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / FADE_MS);
      try { a.volume = Math.max(0, Math.min(1, k)); } catch (e) {}
      if (k < 1) a.__uxFade = requestAnimationFrame(step);
      else { a.__uxFade = 0; try { a.volume = 1; } catch (e) {} }
    }
    a.__uxFade = requestAnimationFrame(step);
  }
  /* 모든 audio 재생 시작/정지 가로채기 (play 는 버블하지 않지만 capture 로는 잡힌다) */
  doc.addEventListener('play', function(ev){
    var a = ev.target; if (!a || String(a.tagName).toUpperCase() !== 'AUDIO') return;
    if (on) fadeIn(a);
    else {
      try { a.muted = true; } catch (e) {}
      showTip();
      nudge();
    }
  }, true);
  ['pause', 'ended'].forEach(function(t){ doc.addEventListener(t, function(ev){ if (ev.target && ev.target.tagName === 'AUDIO') stopFade(ev.target); }, true); });
  var btns = [];
  function updateBtns(){
    var t = T();
    btns.forEach(function(b){
      b.setAttribute('data-on', on ? '1' : '0');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? t.on : t.off);
      b.title = on ? t.on : t.off;
    });
  }
  function setOn(v){
    on = !!v;
    try { localStorage.setItem(LS_ON, on ? '1' : '0'); } catch (e) {}
    audios().forEach(function(a){
      stopFade(a);
      if (on){
        try { a.muted = false; } catch (e) {}
        if (a.src && !a.paused && !a.ended) fadeIn(a);
        else { try { a.volume = 1; } catch (e) {} }
      } else { try { a.muted = true; } catch (e) {} }
    });
    updateBtns();
  }
  var tip = doc.createElement('div'); tip.id = 'uxAuTip'; tip.className = 'ux-au-tip'; tip.setAttribute('role', 'status'); tip.setAttribute('aria-live', 'polite');
  doc.body.appendChild(tip);
  var tipT = 0;
  function showTip(){
    tip.textContent = T().tip;
    tip.classList.add('on');
    clearTimeout(tipT); tipT = setTimeout(function(){ tip.classList.remove('on'); }, 2600);
  }
  function nudge(){
    btns.forEach(function(b){ b.classList.add('ux-au-nudge'); });
    setTimeout(function(){ btns.forEach(function(b){ b.classList.remove('ux-au-nudge'); }); }, 1100);
  }
  function makeBtn(id, cls){
    var b = doc.createElement('button');
    b.type = 'button'; b.id = id; b.className = cls;
    b.innerHTML = SVG_OFF + SVG_ON;
    b.addEventListener('click', function(ev){ ev.stopPropagation(); setOn(!on); try { poke(); } catch (e) {} });
    btns.push(b);
    return b;
  }
  /* 재생바(#bar) 안 — 재생 버튼 바로 옆 */
  var barEl = doc.getElementById('bar');
  if (barEl){
    var btn = makeBtn('uxAudioBtn', 'db db-ic ux-au');
    var col = doc.getElementById('dockCollapseBtn');
    if (col && col.parentNode === barEl) barEl.insertBefore(btn, col); else barEl.appendChild(btn);
  }
  /* 전체화면 축소형(gold-side) 안 */
  var gs = doc.getElementById('goldSide');
  if (gs){
    var fb = makeBtn('uxAudioFs', 'gb ux-au ux-au-fs');
    gs.appendChild(fb);
  }
  /* 첫 방문 기본 음소거 — 모든 audio 를 즉시 음소거 */
  audios().forEach(function(a){ stopFade(a); try { a.muted = !on; if (on) a.volume = 1; } catch (e) {} });
  updateBtns();
  try { new MutationObserver(updateBtns).observe(root, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {}
  window.USAN_AUDIO_ON = function(){ return !!on; };
}

/* 8편 지도 마감 묶음 부팅 — 황금 틀 인라인 스크립트(DOMContentLoaded) 뒤에 실행 */
function uxBoot1228b(){ uxFooterBrand(); uxEraGauge(); uxAudioManner(); }
if (doc.readyState === 'complete') uxBoot1228b(); else doc.addEventListener('DOMContentLoaded', uxBoot1228b);

})();
