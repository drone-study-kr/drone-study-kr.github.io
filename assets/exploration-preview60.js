/* ═══════════════════════════════════════════════════════════════════
   우산노트 대항해시대 — 60초 미리보기 실시간 3D 디렉터 (2026-12-30)
   · index.html 의 '60초 미리보기' 모달이 iframe 으로 부를 때만 실행된다:
         exploration-map.html?preview=60&lang=<ko|en|ja|zh-TW|zh-CN>
     일반 방문에는 로더가 이 파일을 요청조차 하지 않는다(0 요청).
   · 기존 V2.1 엔진(globe.js)·ROME 는 손대지 않고 공개 훅만 사용한다:
         EXPLORATION_GLOBE.setMode('3d') / EXPLORATION_GLOBE.still({cam}) · ROME.scene() · .step 클릭(장면 전환)
         #langList .lang-opt 클릭(5개국어 전환) · #globeOverlay .gpin 좌표(장소 콜아웃 앵커)
   · 60.000초 타임라인: 12개 비트(장면 · 카메라 비행 · 지명 콜아웃 · 연도 · 5개국어 자막) → 끝나면 처음부터 반복.
     장소 이름은 지금 언어의 지도 라벨/핀 이름 그대로(희망봉 ↔ Cape of Good Hope ↔ 喜望峰 ↔ 好望角).
   · 부모 모달(index.html)과 postMessage:
         → usan:pvReady {t}          첫 3D 프레임 + 오버레이 준비 완료 (부모: 로딩 → 라이브 페이드인)
         → usan:pvTime  {t,dur,beat} 0.2초 간격 재생 시각 (부모: 4색 연표 게이지·캡션 동기화)
         → usan:pvFail  {reason}     WebGL 불가·초기화 실패 (부모: 기존 MP4 로 폴백)
         ← usan:setLang {lang}       언어 즉시 전환 (지도 지명 + 자막)
         ← usan:seek    {t}          연표 줄 클릭 → 해당 시각으로 점프
         ← usan:pause / usan:resume  일시정지·재개
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var Q; try{ Q = new URLSearchParams(location.search); }catch(e){ Q = { get:function(){ return null; } }; }
if (Q.get('preview') !== '60') return;

var LANGS = ['ko','en','ja','zh-TW','zh-CN'];
var DUR = 60.0;
var root = document.documentElement;

/* ── 60초 타임라인 ───────────────────────────────────────────────
   sub = 공식 5개국어 자막(기존 60초 미리보기 SRT 큐 문장 그대로, 1588 무적함대 컷은 이 지도에 장면이 없어 마젤란 일주(1522)로 대체)
   pin = 지명 콜아웃을 붙일 핀 id (없으면 콜아웃 숨김) · labKey = 지역 라벨 텍스트를 그대로 쓸 때(예: cape → 희망봉/Cape of Good Hope/喜望峰/好望角)
   cam0→cam1 = 비트 동안의 [경도, 위도, 거리] 카메라 이동 (거리 1=지표, 4.4=전지구)
   wide = 지구본 전체 컷(2026-12-31): 거리 4.58~4.85 → 지구본이 카드 높이의 약 79~84%, 위·아래 잘림 0px.
          엔진의 하단 안전 여백(지도 자막 바 자리만큼 지구본을 위로 민다)은 이 컷에서 쓰지 않고 WIDE_UP 만큼만 올린다 */
var WIDE_UP = 0.05;
var BEATS = [
  { t0:0.0,  t1:4.5,  scene:6, pin:null,  year:'1600',
    cam0:[-46,15,4.85], cam1:[-14,12,4.58], wide:1,
    sub:{ ko:'누가 바닷길을 차지했을까?', en:'Who would claim the sea routes?', ja:'だれが海路を手にするのか？', 'zh-TW':'誰將掌控海路？', 'zh-CN':'谁将掌控海路？' } },
  { t0:4.5,  t1:10.5, scene:1, pin:'s2a', year:'1415',
    cam0:[-11.5,36.4,2.05], cam1:[-6.4,35.8,1.72],
    sub:{ ko:'1415년 8월 21일, 포르투갈이 세우타를 점령했다', en:'On August 21, 1415, Portugal seized Ceuta.', ja:'1415年8月21日、ポルトガルがセウタを占領した', 'zh-TW':'1415年8月21日，葡萄牙佔領休達。', 'zh-CN':'1415年8月21日，葡萄牙占领休达。' } },
  { t0:10.5, t1:17.0, scene:1, pin:'s2e', labKey:'cape', year:'1488',
    cam0:[8,-29,2.25], cam1:[16.5,-32.6,1.9],
    sub:{ ko:'1488년, 폭풍에 밀린 배가 남쪽 끝을 돌았다', en:'In 1488, driven by storms, his ship rounded the southern tip.', ja:'1488年、嵐に押された船が南端を回った', 'zh-TW':'1488年，被風暴吹送的船隻繞過了南端。', 'zh-CN':'1488年，被风暴吹送的船只绕过了南端。' } },
  { t0:17.0, t1:21.5, scene:1, pin:'s2e', labKey:'cape', year:'1488',
    cam0:[16.5,-32.6,1.9], cam1:[19.5,-31.2,1.78],
    sub:{ ko:'돌아오는 길에 희망봉을 보았다', en:'On the way home, he sighted the Cape of Good Hope.', ja:'帰路の途中で喜望峰を見た', 'zh-TW':'返航途中，他們看到了好望角。', 'zh-CN':'返航途中，他们看到了好望角。' } },
  { t0:21.5, t1:25.0, scene:2, pin:'s3b', year:'1492',
    cam0:[-13,30.6,2.25], cam1:[-17.6,28.4,1.85],
    sub:{ ko:'9월 6일, 라고메라를 떠났다', en:'On September 6, they left La Gomera.', ja:'9月6日、ラ・ゴメラ島を出た', 'zh-TW':'9月6日，船隊離開拉戈梅拉島。', 'zh-CN':'9月6日，船队离开拉戈梅拉岛。' } },
  { t0:25.0, t1:30.0, scene:2, pin:'s3c', year:'1492',
    cam0:[-17.6,28.4,1.85], cam1:[-72.2,24.9,1.95],
    sub:{ ko:'36일 뒤인 10월 12일, 육지가 보였다', en:'Thirty-six days later, on October 12, land was sighted.', ja:'36日後の10月12日、陸が見えた', 'zh-TW':'36天後的10月12日，陸地出現在眼前。', 'zh-CN':'36天后的10月12日，陆地出现在眼前。' } },
  { t0:30.0, t1:36.5, scene:4, pin:'s5d', year:'1498', ease:'out',
    cam0:[32,-27,2.6], cam1:[71.6,13.0,1.95],
    sub:{ ko:'1498년 5월 20일, 함대가 칼리컷 앞바다에 닿았다', en:'On May 20, 1498, the fleet reached the waters off Calicut.', ja:'1498年5月20日、艦隊はカリカット沖に達した', 'zh-TW':'1498年5月20日，船隊抵達卡利卡特近海。', 'zh-CN':'1498年5月20日，船队抵达卡利卡特近海。' } },
  { t0:36.5, t1:41.0, scene:4, pin:'s5d', year:'1498',
    cam0:[71.6,13.0,1.95], cam1:[73.4,11.6,1.78],
    sub:{ ko:'“우리는 기독교인과 향신료를 찾으러 왔다”', en:'“We have come in search of Christians and spices.”', ja:'「われわれはキリスト教徒と香辛料を求めて来た」', 'zh-TW':'「我們是為尋找基督徒和香料而來。」', 'zh-CN':'“我们是为寻找基督徒和香料而来。”' },
          s:{ ko:'원정대 사절의 대답 · 「호토이루」', en:'reply of the expedition’s envoys · the Roteiro', ja:'遠征隊使節の返答 · 『ロテイロ』', 'zh-TW':'遠征隊使節的回答 · 《羅特伊羅》', 'zh-CN':'远征队使节的回答 · 《罗特伊罗》' } },
  { t0:41.0, t1:48.0, scene:5, pin:null, year:'1522',
    cam0:[72,6,4.85], cam1:[-10,22,4.58], wide:1,
    sub:{ ko:'1522년, 한 척의 배가 처음으로 지구를 한 바퀴 돌았다', en:'In 1522, a single ship completed the first voyage around the world.', ja:'1522年、一隻の船が初めて地球を一周した', 'zh-TW':'1522年，一艘船首次繞行了地球一周。', 'zh-CN':'1522年，一艘船首次环绕地球一周。' } },
  { t0:48.0, t1:51.5, scene:6, pin:'s7d', year:'1573', ease:'out',
    cam0:[-104,16,2.05], cam1:[-235,15,1.95],
    sub:{ ko:'1573년, 마닐라 갤리온 무역이 자리를 잡았다', en:'In 1573, the Manila galleon trade took hold.', ja:'1573年、マニラ・ガレオン貿易が定着した', 'zh-TW':'1573年，馬尼拉大帆船貿易站穩了腳跟。', 'zh-CN':'1573年，马尼拉大帆船贸易站稳了脚跟。' } },
  { t0:51.5, t1:55.5, scene:6, pin:'s7d', year:'1573',
    cam0:[-235,15,1.95], cam1:[-244,20,2.3],
    sub:{ ko:'아메리카의 은이 중국의 비단과 맞바꿔졌다', en:'American silver was exchanged for Chinese silk.', ja:'アメリカの銀が中国の絹と交換された', 'zh-TW':'美洲的白銀換來了中國的絲綢。', 'zh-CN':'美洲的白银换来了中国的丝绸。' } },
  { t0:55.5, t1:60.0, scene:7, pin:null, year:null,
    cam0:[-30,14,4.58], cam1:[12,12,4.85], wide:1,
    sub:{ ko:'바다는 하나였다', en:'The seas became one.', ja:'海はひとつだった', 'zh-TW':'大海本為一體', 'zh-CN':'大海本为一体' } }
];

/* 부모 모달의 4색 연표(MP_DATA exploration-map) 시대 구간과 맞춘 재생 시각 경계(초) — 부모가 usan:pvTime 으로 게이지를 채운다 */
var ERA_SEGS = [[0,30.0],[30.0,48.0],[48.0,55.5],[55.5,60.0]];

var ST = { tidy:0, up:null, engUp:null, beat:-1, scene:-1, lang:'', baseT:0, t:0, paused:false, ready:false, failed:false, sent:0, lastT:0 };

function post(msg){ try{ (window.parent || window).postMessage(msg, '*'); }catch(e){} }
function nowMs(){ return (window.performance && performance.now) ? performance.now() : Date.now(); }
function curLang(){ var l = root.getAttribute('lang') || 'ko'; return LANGS.indexOf(l) >= 0 ? l : 'ko'; }
function fail(reason){
  if (ST.failed) return;
  ST.failed = true;
  post({ type:'usan:pvFail', reason:String(reason || 'unknown') });
  try{ window.__pv60 = { failed:true, reason:String(reason || '') }; }catch(e){}
}

/* ── 미리보기 오버레이 (지명 콜아웃 · 연도 · 자막) ── */
var co, coName, yrEl, subEl, subM, subS;
function buildOverlay(){
  var host = document.getElementById('globeLayer') || document.body;
  co = document.createElement('div'); co.className = 'pv-co';
  var dot = document.createElement('span'); dot.className = 'pv-co-dot';
  var ln = document.createElement('span'); ln.className = 'pv-co-line';
  coName = document.createElement('span'); coName.className = 'pv-co-name';
  co.appendChild(dot); co.appendChild(ln); co.appendChild(coName);
  yrEl = document.createElement('div'); yrEl.className = 'pv-year';
  subEl = document.createElement('div'); subEl.className = 'pv-sub off';
  subM = document.createElement('span'); subM.className = 'pv-sub-m';
  subS = document.createElement('span'); subS.className = 'pv-sub-s'; subS.hidden = true;
  subEl.appendChild(subM); subEl.appendChild(subS);
  host.appendChild(co); host.appendChild(yrEl); host.appendChild(subEl);
}

function beatAt(t){
  for (var i = 0; i < BEATS.length; i++){ if (t >= BEATS[i].t0 && t < BEATS[i].t1) return i; }
  return BEATS.length - 1;
}
function pinShort(sceneIdx, pinId, lang){
  try{
    var S = window.ROME && ROME.scene ? ROME.scene(sceneIdx, lang) : null;
    if (!S || !S.pins) return '';
    for (var i = 0; i < S.pins.length; i++){
      if (S.pins[i].id === pinId){
        var s = String(S.pins[i].short || '');
        s = s.replace(/\s*[\d][\d.\-–—~]*$/, '').trim();   /* 'セウタ 1415' → 'セウタ' · 'グアナハニ 1492.10.12' → 'グアナハニ' */
        return s;
      }
    }
  }catch(e){}
  return '';
}
function labelText(key){
  try{
    var tl = document.querySelector('#labs .tlab[data-key="' + key + '"]');
    if (tl){
      var out = '';
      for (var i = 0; i < tl.children.length; i++){ out += (i ? ' ' : '') + tl.children[i].textContent; }
      return (out || tl.textContent || '').replace(/\s+/g, ' ').trim();
    }
  }catch(e){}
  return '';
}
function calloutText(b, lang){
  if (!b) return '';
  if (b.labKey){ var t = labelText(b.labKey); if (t) return t; }
  if (b.pin){ return pinShort(b.scene, b.pin, lang); }
  return '';
}

function applySub(){
  var b = BEATS[ST.beat]; if (!b || !subEl) return;
  var lang = curLang();
  var m = (b.sub && (b.sub[lang] || b.sub.ko)) || '';
  var s = (b.s && (b.s[lang] || b.s.ko)) || '';
  if (subM.textContent !== m) subM.textContent = m;
  if (subS.textContent !== s) subS.textContent = s;
  subS.hidden = !s;
  subEl.classList.toggle('has-s', !!s);
  subEl.classList.toggle('off', !m);
}
function applyYear(){
  var b = BEATS[ST.beat]; if (!yrEl) return;
  var y = (b && b.year) || '';
  if (yrEl.textContent !== y) yrEl.textContent = y;
  yrEl.classList.toggle('on', !!y);
}
function applyCalloutText(){
  var b = BEATS[ST.beat]; if (!co) return;
  if (!b || !b.pin){ co.classList.remove('on'); return; }
  var t = calloutText(b, curLang());
  if (coName.textContent !== t) coName.textContent = t;
}
/* 핀 도트는 엔진이 매 프레임 translate3d 로 움직인다(앞면일 때 display:block). 그 자리를 그대로 읽어 콜아웃을 붙인다 */
function placeCallout(){
  var b = BEATS[ST.beat]; if (!co) return;
  if (!b || !b.pin){ co.classList.remove('on'); return; }
  var dot = document.querySelector('#globeOverlay .gpin[data-id="' + b.pin + '"]');
  if (!dot){ co.classList.remove('on'); return; }
  var r = dot.getBoundingClientRect();
  if (r.width < 2 || r.height < 2 || dot.style.display === 'none'){ co.classList.remove('on'); return; }
  var W = window.innerWidth || 360, H = window.innerHeight || 200;
  var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (cx < -4 || cy < -4 || cx > W + 4 || cy > H + 4){ co.classList.remove('on'); return; }
  co.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
  /* 이름이 오른쪽 프레임을 넘치면 왼쪽으로 뒤집어 붙인다 (영어 'Cape of Good Hope' 등) */
  var nw = coName.offsetWidth || 0;
  co.classList.toggle('flip', (cx + 26 + nw) > (W - 6) && (cx - 26 - nw) > 4);
  co.classList.add('on');
}

/* 전체 컷: 자막·오른쪽 위(연도 + 부모의 🌐 버튼) 자리에 걸려 글자가 반쯤 가려지는 지명은 숨긴다 — 0.1초마다 */
var LAB = '#globeOverlay .glab, #globeOverlay .galbl, #globeOverlay .gflbl, #globeOverlay .gsealab';
function tidyLabels(on){
  var L = document.querySelectorAll(LAB), i, r, hide = [];
  if (on){
    var W = window.innerWidth || 360, s = subEl && !subEl.classList.contains('off') ? subEl.getBoundingClientRect() : null;
    for (i = 0; i < L.length; i++){
      r = L[i].getBoundingClientRect();
      hide[i] = r.width > 1 && ((r.right > W - 92 && r.top < 36) || (!!s && r.right > s.left && r.left < s.right && r.bottom > s.top + 1));
    }
  }
  for (i = 0; i < L.length; i++) L[i].classList.toggle('pv-hid', !!hide[i]);
}

function enterBeat(i){
  ST.beat = i;
  var b = BEATS[i], fresh = b.scene !== ST.scene;
  if (fresh){
    ST.scene = b.scene;
    var step = document.querySelector('#steps .step[data-era="' + b.scene + '"]');
    if (step){ try{ step.click(); }catch(e){} }
    else { try{ if (window.ROME && ROME.cur && ROME.cur() !== b.scene){ /* no step button — best effort */ } }catch(e){} }
  }
  /* 전체 컷은 거의 가운데, 확대 컷은 엔진이 정한 높이 그대로 (같은 장면 안에서 건너뛰어도 되돌아온다) */
  try{ if (fresh || ST.engUp === null) ST.engUp = window.EXPLORATION_GLOBE.safe().up; }catch(e){}
  ST.up = b.wide ? WIDE_UP : null;
  if (!b.wide && ST.engUp !== null){ try{ window.EXPLORATION_GLOBE.still({ safe:ST.engUp }); }catch(e){} }
  applyYear(); applySub(); applyCalloutText();
  post({ type:'usan:pvTime', t:+ST.t.toFixed(2), dur:DUR, beat:i, segs:ERA_SEGS });
}

function camAt(b, u){
  var uu = Math.max(0, Math.min(1, u)), e;
  if (b.ease === 'out') e = 1 - Math.pow(1 - uu, 3);            /* 먼 거리 이동은 초반에 도착해 대상에 머문다 */
  else e = 0.5 - 0.5 * Math.cos(Math.PI * uu);                   /* easeInOutSine — 천천히 출발·도착 */
  var A = b.cam0, B = b.cam1;
  return [ A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e ];
}

function seek(t){
  t = Math.max(0, Math.min(DUR - 0.001, +t || 0));
  ST.baseT = nowMs() - t * 1000;
  ST.t = t; ST.beat = -1; ST.sent = 0;
}

function tick(){
  if (ST.failed) return;
  window.requestAnimationFrame(tick);
  var glb = window.EXPLORATION_GLOBE;
  if (!glb) return;
  try{
    if (!ST.paused){
      var raw = (nowMs() - ST.baseT) / 1000;
      if (raw >= DUR) { ST.baseT += Math.floor(raw / DUR) * DUR * 1000; raw = (nowMs() - ST.baseT) / 1000; }
      ST.t = Math.max(0, raw);
    }
    /* 3D 가 살아 있는지 — 실패(컨텍스트 손실 등)면 부모에 알리고 MP4 폴백 */
    var st = glb.state();
    if (st.mode !== '3d' || !st.gl){ fail('no3d'); return; }

    var i = beatAt(ST.t), b = BEATS[i];
    if (i !== ST.beat) enterBeat(i);
    /* 언어가 바뀌면(부모 메뉴·langList 어느 쪽이든) 자막·콜아웃 글자를 새 언어로 */
    var L = curLang();
    if (L !== ST.lang){ ST.lang = L; applySub(); applyCalloutText(); }

    var u = (ST.t - b.t0) / (b.t1 - b.t0);
    glb.still(ST.up === null ? { cam: camAt(b, u) } : { cam: camAt(b, u), safe: ST.up });
    placeCallout();
    if (b.wide ? nowMs() - ST.tidy > 100 : ST.tidy){ ST.tidy = b.wide ? nowMs() : 0; tidyLabels(!!b.wide); }

    if (ST.t - ST.sent >= 0.2 || ST.t < ST.sent){
      ST.sent = ST.t;
      post({ type:'usan:pvTime', t:+ST.t.toFixed(2), dur:DUR, beat:i, segs:ERA_SEGS });
    }
    if (!ST.ready){ ST.ready = true; post({ type:'usan:pvReady', t:+ST.t.toFixed(2), dur:DUR, segs:ERA_SEGS }); }
  }catch(err){ fail('error:' + (err && err.message || err)); }
}

function switchLang(code){
  if (LANGS.indexOf(code) < 0) return;
  try{
    var btn = document.querySelector('#langList .lang-opt[data-code="' + code + '"]');
    if (btn) btn.click();
  }catch(e){}
  ST.lang = '';   /* 다음 프레임에 새 언어로 자막·콜아웃 갱신 */
}

function onMessage(e){
  var d = e && e.data; if (!d || typeof d !== 'object') return;
  if (d.type === 'usan:setLang') switchLang(String(d.lang || ''));
  else if (d.type === 'usan:seek') seek(d.t);
  else if (d.type === 'usan:pause') ST.paused = true;
  else if (d.type === 'usan:resume') ST.paused = false;
  else if (d.type === 'usan:ping') post({ type: ST.ready ? 'usan:pvReady' : 'usan:pvTime', t:+ST.t.toFixed(2), dur:DUR, beat:ST.beat, segs:ERA_SEGS });
}

function boot(){
  try{ root.classList.add('pv60'); }catch(e){}
  var glb = window.EXPLORATION_GLOBE;
  if (!glb || typeof glb.setMode !== 'function' || typeof glb.still !== 'function'){ fail('no-engine'); return; }
  buildOverlay();
  /* 요청 언어로 즉시 전환 (?lang=) — 지도 라벨·핀·콜아웃·자막이 모두 이 언어로 */
  var want = String(Q.get('lang') || ''); if (want === 'zh-cn') want = 'zh-CN'; if (want === 'zh-tw') want = 'zh-TW';
  if (LANGS.indexOf(want) >= 0 && curLang() !== want) switchLang(want);
  /* 3D 강제 (모바일·저장값 2D 여도) — 저장된 사용자 설정은 건드리지 않고 원래 값으로 되돌린다 */
  var LS = 'usannote_exploration_view_mode_v1', prev = null, had = false;
  try{ prev = localStorage.getItem(LS); had = (prev !== null); }catch(e){}
  try{ if (glb.state().mode !== '3d') glb.setMode('3d'); }catch(e){}
  try{ if (had) localStorage.setItem(LS, prev); else localStorage.removeItem(LS); }catch(e){}
  var st = glb.state();
  if (st.mode !== '3d' || !st.gl){ fail('no-webgl'); return; }
  ST.baseT = nowMs(); ST.t = 0; ST.beat = -1; ST.scene = -1; ST.lang = '';
  window.addEventListener('message', onMessage);
  try{ window.__pv60 = { state:function(){ return { t:+ST.t.toFixed(2), beat:ST.beat, scene:ST.scene, lang:curLang(), paused:ST.paused, failed:ST.failed, ready:ST.ready, segs:ERA_SEGS }; }, seek:seek, switchLang:switchLang, beats:BEATS }; }catch(e){}
  post({ type:'usan:pvTime', t:0, dur:DUR, beat:0, segs:ERA_SEGS, boot:true });
  window.requestAnimationFrame(tick);
}

/* 엔진·ROME 준비 대기 (DOMContentLoaded 이후 + 공개 객체 폴링) */
(function wait(){
  var n = 0;
  (function w(){
    var ok = window.ROME && window.EXPLORATION_GLOBE && document.querySelector('#steps .step') && document.querySelector('#langList .lang-opt') && document.getElementById('globeLayer');
    if (ok){ boot(); return; }
    if (++n > 260){ fail('timeout'); return; }
    setTimeout(w, 60);
  })();
})();
})();
