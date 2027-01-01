/* ═══════════════════════════════════════════════════════════════════
   우산노트 대항해시대 v2 — 디지털 박물관 화면 (exploration-map.html 전용)
   · 감상 / 탐험 / 학습 3모드, 스토리순·연대순, 그래픽 품질 4단계, 시점 3종
   · 기존 기능은 지우지 않는다: 버튼은 원래 버튼을 대신 눌러 주는 방식이고,
     ⚙ > '클래식 화면' 을 켜면(또는 주소 끝에 ?classic=1) html.mv2 가 빠져 예전 화면이 그대로 돌아온다.
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var doc=document, root=doc.documentElement;
var K={mode:'usannote_mv2_mode_v1', q:'usannote_mv2_quality_v1', view:'usannote_mv2_view_v1', order:'usannote_mv2_order_v1', classic:'usannote_mv2_classic_v1'};
function get(k,d){ try{ var v=localStorage.getItem(k); return v===null?d:v; }catch(e){ return d; } }
function put(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
var qs=/[?&]classic=([01])/.exec(location.search); if(qs) put(K.classic,qs[1]);
/* 2026-12-30: index.html 60초 미리보기 모달의 iframe 전용 모드 (?preview=60&lang=..) — 박물관 UI·투어를 만들지 않고
   지구본 엔진만 돌린다. html.pv60 은 일반 방문에는 붙지 않으므로 평소 화면은 100% 그대로. */
var PV60=/[?&]preview=60(?:&|$)/.test(location.search);
if(PV60) root.classList.add('pv60');
var ON=get(K.classic,'0')!=='1';
var MODES=['watch','explore','study'], VIEWS=['auto','seq','all'], QS=['eco','std','high','ultra'];
var wide0=window.innerWidth>=960&&window.innerHeight>520;
var mode=get(K.mode,wide0?'explore':'watch'); if(MODES.indexOf(mode)<0) mode='watch';
var fine=false; try{ fine=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches; }catch(e){}
var quality=get(K.q,fine?'high':'std'); if(QS.indexOf(quality)<0) quality='std';
var views={watch:'auto',explore:'all',study:'all'};
try{ var vs=JSON.parse(get(K.view,'{}')); for(var m0 in views) if(VIEWS.indexOf(vs[m0])>=0) views[m0]=vs[m0]; }catch(e){}
var order=get(K.order,'story')==='chron'?'chron':'story';
/* [2026-12-29 steer] 학습 모드는 클래식 자유 레이아웃(리사이즈·이동·연표 패널·연표 칩 바·토글 4개)으로 복원 —
   감상·탐험 모드만 Museum v2 고정 화면을 쓴다. 학습 모드에서는 html.mv2 를 붙이지 않고(mv-sc) 클래식 화면 그대로 + 상단 모드 탭만 올린다. */
var SC=ON&&mode==='study';
if(ON&&!SC&&!PV60){ root.classList.add('mv2','mv-'+mode); }
if(SC&&!PV60){ root.classList.add('mv-sc','mv-'+mode); }
/* 하단 바 '접기' 기억값은 모든 지도가 함께 쓴다 — 박물관 화면에는 접기가 없으므로 시작할 때만 잠시 0 으로 읽히게 하고 바로 되돌린다 */
var LF='usannote_dock_fold_v1', fold=(ON&&!SC&&!PV60)?get(LF,null):null; if(fold&&fold!=='0') put(LF,'0');

/* ───────── 문구 (5개국어) ───────── */
var LI=['ko','en','ja','zh-TW','zh-CN'];
var TX={
  modes:['화면 모드','View mode','表示モード','檢視模式','视图模式'],
  watch:['감상','Watch','鑑賞','觀賞','观赏'], explore:['탐험','Explore','探検','探索','探索'], study:['학습','Study','学習','學習','学习'],
  modeSfx:[' 모드','','モード','模式','模式'],
  auto:['자동 시점','Follow','自動視点','自動視角','自动视角'], seq:['순차 공개','Step by step','順番に表示','依序顯示','依次显示'], all:['전체 보기','Show all','全体表示','全部顯示','全部显示'],
  view:['시점','View','視点','視角','视角'], quality:['그래픽 품질','Graphics quality','画質','畫質','画质'],
  eco:['절전','Saver','省電力','省電','省电'], std:['일반','Standard','標準','標準','标准'], high:['고화질','High','高画質','高畫質','高画质'], ultra:['울트라','Ultra','ウルトラ','極致','极致'],
  order:['장면 순서','Scene order','場面の順序','場景順序','场景顺序'], story:['스토리순','Story','ストーリー順','故事順序','故事顺序'], chron:['연대순','By date','年代順','年代順序','年代顺序'],
  scenes:['전체 {n}장면','{n} scenes','全{n}場面','共{n}個場景','共{n}个场景'],
  quick:['빠른 설정','Quick settings','クイック設定','快速設定','快速设置'], full:['전체 설정','All settings','すべての設定','全部設定','全部设置'],
  camOn:['자동 카메라 ON','Auto camera ON','自動カメラ ON','自動鏡頭 ON','自动镜头 ON'], camOff:['자동 카메라 OFF','Auto camera OFF','自動カメラ OFF','自動鏡頭 OFF','自动镜头 OFF'],
  stops:['항해 지점','Stops','航海の地点','航程地點','航程地点'], stops2:['장면의 지점','Places in this scene','この場面の地点','本場景地點','本场景地点'],
  museum:['박물관 화면','Museum view','博物館モード','博物館畫面','博物馆画面'], classic:['클래식 화면(예전 배치)','Classic layout','クラシック画面','經典版面','经典版面'],
  cap:['자막','Captions','字幕','字幕','字幕'], voc:['단어집','Glossary','用語集','詞彙表','词汇表'], close:['닫기','Close','閉じる','關閉','关闭'],
  b_im:['상상화','Imagined likeness','想像画','想像畫','想象画'], b_un:['출처 확인 중','Source being checked','出典確認中','出處查證中','出处查证中'], b_ok:['당대 초상','Contemporary portrait','同時代の肖像','當代肖像','当代肖像'],
  qNote:['절전은 배터리를 아끼고, 울트라는 최신 기기에 맞습니다.','Saver spares the battery; Ultra suits recent devices.','省電力は電池を節約し、ウルトラは新しい端末向けです。','省電可節省電量，極致適合較新的裝置。','省电可节省电量，极致适合较新的设备。']
};
function li(){ return Math.max(0,LI.indexOf(root.getAttribute('lang')||'ko')); }
function T(k){ var a=TX[k]; return a?a[li()]:k; }

/* ───────── 초상 출처 배지 ─────────
   b: im = 상상화(사후 제작·본인 여부 불확실) / ok = 당대 초상 / 없으면 배지를 달지 않는다
   s: 화가·연도·소장처 [ko,en,ja,zh-TW,zh-CN] — PORTRAIT_SOURCES.md 확인 뒤 한 줄씩 채우면 배지가 바뀐다 */
var PORTRAITS={
  columbus:{b:'im', s:['세바스티아노 델 피옴보, 1519년. 사후에 그려짐','Sebastiano del Piombo, 1519. Painted after his death','セバスティアーノ・デル・ピオンボ、1519年。没後の作','塞巴斯蒂亞諾·德爾·皮翁博，1519年。身後所繪','塞巴斯蒂亚诺·德尔·皮翁博，1519年。身后所绘']}
};
window.MV2_FIG=function(id,lang,part){
  if(!root.classList.contains('mv2')) return '';
  var p=PORTRAITS[id]||{}, l=Math.max(0,LI.indexOf(lang));
  if(part==='badge'){ var b=p.b; if(!b||b==='un') return ''; /* 출처를 확인한 초상만 배지를 단다 */ return '<em class="mv-bd mv-'+b+'">'+TX['b_'+b][l]+'</em>'; }
  return p.s?'<span class="mv-src">'+p.s[l]+'</span>':'';
};

/* ───────── 첫 방문 안내 (박물관 화면용 문구·대상) ───────── */
var TUT=[
 ['지도를 끌면 지구본이 돌아가고, 두 손가락으로 벌리면 커집니다.','감상은 자동으로 항해를 따라가고, 탐험은 지점을 직접 고르고, 학습은 해설과 초상을 함께 봅니다.','오른쪽 위 ⚙︎의 3D 지구본 회전 스위치로 지구본을 돌리거나 화면을 고정하고, 범례, 자막, 그래픽도 바꿉니다. 전체화면과 화면 회전은 오른쪽 아래 서명 옆 단추로 해요.','소리는 처음에 꺼져 있습니다. 스피커를 누르면 부드럽게 켜집니다.'],
 ['Drag to turn the globe and pinch to zoom.','Watch follows the voyage for you, Explore lets you pick places, and Study adds text and portraits.','At the top right ⚙︎, the 3D Globe switch turns the globe or fixes the view, along with legend, captions and graphics. Full screen and Rotate are next to the signature at the bottom right.','Sound starts off. Tap the speaker to turn it on.'],
 ['ドラッグで地球儀が回り、2本指で拡大できます。','鑑賞は航海を自動で追い、探検は地点を選び、学習は解説と肖像を一緒に見ます。','右上の⚙︎の「3D地球儀」スイッチで地球儀を回すか画面を固定し、凡例、字幕、画質も切り替えます。全画面と画面回転は右下の署名の隣のボタンです。','音声は最初オフです。スピーカーを押すとオンになります。'],
 ['拖曳可轉動地球儀，雙指可縮放。','觀賞會自動跟隨航程，探索可自選地點，學習則搭配解說與肖像。','右上角⚙︎的「3D 地球儀」開關可轉動地球儀或固定畫面，也能切換圖例、字幕和畫質。全螢幕與旋轉畫面在右下角署名旁的按鈕。','聲音預設關閉，點一下喇叭即可開啟。'],
 ['拖动可转动地球仪，双指可缩放。','观赏会自动跟随航程，探索可自选地点，学习则搭配解说与肖像。','右上角⚙︎的“3D 地球仪”开关可转动地球仪或固定画面，也能切换图例、字幕和画质。全屏与旋转画面在右下角署名旁的按钮。','声音默认关闭，点一下喇叭即可开启。']];
window.MV2={
  on:function(){ return root.classList.contains('mv2'); },
  /* [2026-12-30] 헤더 모드 스위처가 부르는 공개 전환 함수 (학습=클래식 재적재) */
  mode:function(k){ if(MODES.indexOf(k)<0||k===mode) return mode; if(SC){ put(K.mode,k); (window.USAN_RELOAD||function(){ location.reload(); })(k); return k; } if(k==='study'){ put(K.mode,'study'); (window.USAN_RELOAD||function(){ location.reload(); })('study'); return 'study'; } setMode(k); return mode; },
  current:function(){ return mode; },
  tut:{targets:[['#mapbox'],['#mvTabs'],['.usn-cap','#mapCtrl'],['#uxAudioBtn']], steps:function(){ return TUT[li()]; }}
};
if(!ON||PV60){ if(!PV60) whenReady(addClassicSwitch); return; }
if(SC){ whenReady(initStudyClassic); return; }

/* ───────── 도우미 ───────── */
function $(s,e){ return (e||doc).querySelector(s); }
function $$(s,e){ return Array.prototype.slice.call((e||doc).querySelectorAll(s)); }
function el(tag,id,cls){ var e=doc.createElement(tag); if(id) e.id=id; if(cls) e.className=cls; if(tag==='button') e.type='button'; return e; }
function tap(s){ var e=typeof s==='string'?$(s):s; if(e) e.click(); }
function G(){ return window.EXPLORATION_GLOBE&&window.EXPLORATION_GLOBE.v2; }
function is3d(){ return root.classList.contains('globe-on'); }
function isFs(){ return root.classList.contains('ux-fs'); }
function wide(){ return window.innerWidth>=960&&window.innerHeight>520; }
function land(){ return !wide()&&window.innerWidth>window.innerHeight&&window.innerHeight<=520; }
function reduce(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
var IC={cap:'<rect x="3.5" y="5" width="17" height="14" rx="2.2"/><path d="M7 14.8h5M15 14.8h2M7 11.3h2M12 11.3h5"/>',
  voc:'<path d="M12 6.8C10.2 5.3 7.7 4.7 4 4.8v13c3.7-.1 6.2.5 8 2 1.8-1.5 4.3-2.1 8-2v-13c-3.7-.1-6.2.5-8 2zM12 6.8v13"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>', r:'<path d="M9.5 5.5 16 12l-6.5 6.5"/>'};
function svg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'; }
var ui={}, segs=[];
/* 하나만 고르는 버튼 줄 */
function seg(id,keys,cur,pick,label,sfx){
  var d=el('div',id,'mv-seg'); d.setAttribute('role','radiogroup');
  keys.forEach(function(k){ var b=el('button'); b.setAttribute('role','radio'); b.setAttribute('data-k',k); b.addEventListener('click',function(e){ e.stopPropagation(); pick(k); syncSegs(); }); d.appendChild(b); });
  d.addEventListener('keydown',function(e){ var i=keys.indexOf(cur()), n=e.key==='ArrowRight'?1:(e.key==='ArrowLeft'?-1:0); if(!n) return; e.preventDefault(); e.stopPropagation(); var k=keys[(i+n+keys.length)%keys.length]; pick(k); syncSegs(); $('[data-k="'+k+'"]',d).focus(); });
  segs.push({d:d,cur:cur,label:label,sfx:sfx}); return d;
}
function syncSegs(){
  segs.forEach(function(s){ s.d.setAttribute('aria-label',T(s.label)); $$('button',s.d).forEach(function(b){ var k=b.getAttribute('data-k'), on=k===s.cur(); b.textContent=T(k)+(s.sfx?T('modeSfx'):''); b.setAttribute('aria-checked',on?'true':'false'); b.tabIndex=on?0:-1; }); });
}
var qSeg=function(id){ return seg(id,QS,function(){ return quality; },function(k){ quality=k; put(K.q,k); if(G()) G().quality(k); },'quality'); };
var vSeg=function(id){ return seg(id,VIEWS,function(){ return views[mode]; },function(k){ views[mode]=k; put(K.view,JSON.stringify(views)); applyView(); },'view'); };
var oSeg=function(id){ return seg(id,['story','chron'],function(){ return order; },function(k){ order=k; put(K.order,k); applyOrder(); },'order'); };

/* ───────── 화면 조립 ───────── */
function build(){
  var app=$('.app'), top=$('.top'), board=$('#board'), side=$('.side'), mapbox=$('#mapbox'), dock=$('#dock'), bar=$('#bar'), stage=$('.stage-col');
  ui.tabs=seg('mvTabs',MODES,function(){ return mode; },setMode,'modes',true); app.insertBefore(ui.tabs,top.nextSibling);
  /* [2026-12-29 자동 카메라 버그] 예전에는 누를 때마다 G().follow() 만 불러 켜기만 됐고 끄기가 없었다 → 진짜 토글 */
  ui.auto=el('button','mvAuto'); ui.auto.setAttribute('aria-pressed','true');
  ui.auto.addEventListener('click',function(e){ e.stopPropagation(); var g=G(); if(!g) return; if(g.free()) g.follow(); else g.stop(); syncAuto(); });
  mapbox.appendChild(ui.auto);
  ui.rail=el('div','mvRail'); ui.railHead=el('div','mvRailHead'); ui.order=oSeg('mvOrder'); ui.count=el('span','mvCount');
  ui.railHead.appendChild(ui.order); ui.railHead.appendChild(ui.count); ui.rail.appendChild(ui.railHead); board.insertBefore(ui.rail,side);
  ui.info=el('div','mvInfo'); ui.info.innerHTML='<p class="mv-k"></p><h2></h2><div class="mv-prog" aria-hidden="true"></div>'; dock.insertBefore(ui.info,dock.firstChild);
  ui.cap=el('button','mvCap','db db-ic'); ui.cap.innerHTML=svg('cap'); ui.cap.addEventListener('click',function(){ tap('#tgCap'); });
  ui.voc=el('button','mvVoc','db db-ic'); ui.voc.innerHTML=svg('voc'); ui.voc.addEventListener('click',function(){ tap('#tgVoc'); });
  bar.appendChild(ui.cap); bar.appendChild(ui.voc);
  /* 탐험: 지점 목록 */
  ui.stops=el('section','mvStops'); ui.stops.innerHTML='<p class="mv-k"></p><h2></h2><ol></ol>'; side.insertBefore(ui.stops,side.firstChild);
  ui.stops.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('button[data-id]'); if(!b) return; var id=b.getAttribute('data-id'); tap('#card .pchip[data-id="'+(b.getAttribute('aria-current')==='true'?'':id)+'"]'); });
  /* 태블릿: 빠른 설정 */
  ui.quick=el('section','mvQuick'); ui.quick.hidden=true;
  ui.quick.innerHTML='<header><h3></h3><button type="button" class="mv-more"></button><button type="button" class="mv-x">'+svg('x')+'</button></header>';
  ui.qL1=el('p'); ui.qL2=el('p'); ui.quick.appendChild(ui.qL1); ui.quick.appendChild(qSeg('mvQ1')); ui.quick.appendChild(ui.qL2); ui.quick.appendChild(vSeg('mvV1'));
  side.insertBefore(ui.quick,side.firstChild);
  $('.mv-x',ui.quick).addEventListener('click',function(){ quick(false); });
  $('.mv-more',ui.quick).addEventListener('click',function(){ quick(false); pass=true; tap('#hybSetBtn'); pass=false; });
  /* ⚙ 전체 설정 맨 위 묶음 */
  var sb=$('.hyb-set-b');
  if(sb){ ui.set=el('div','mvSet'); ui.set.innerHTML='<h3></h3>'; ui.sL=[el('p'),el('p'),el('p')]; ui.note=el('p',null,'mv-note');
    ui.set.appendChild(ui.sL[0]); ui.set.appendChild(qSeg('mvQ2')); ui.set.appendChild(ui.note); ui.set.appendChild(ui.sL[1]); ui.set.appendChild(vSeg('mvV2')); ui.set.appendChild(ui.sL[2]); ui.set.appendChild(oSeg('mvO2'));
    ui.set.appendChild(classicRow()); sb.insertBefore(ui.set,sb.firstChild); }
  $$('#steps .step').forEach(function(b){ var t=(b.querySelector('b')||{}).textContent||''; b.setAttribute('data-y',(/\d{4}/.exec(t)||[t])[0]+(/C\s*$/i.test(t)?'~':'')); });
}
var pass=false;
function quick(on){ if(!ui||!ui.quick) return; var b=$('#hybSetBtn'); if(b) b.setAttribute('aria-expanded',on?'true':'false'); root.classList.toggle('mv-quick',on); if(on) syncSegs(); }
/* ⚙ — 넓은 화면은 오른쪽 열의 빠른 설정을 먼저 연다 / 전체화면의 이전·다음은 장면 순서를 따른다 */
doc.addEventListener('click',function(e){
  if(!root.classList.contains('mv2')||!e.target.closest) return;
  if(!pass && wide() && !isFs() && mode!=='watch' && e.target.closest('#hybSetBtn')){ e.preventDefault(); e.stopImmediatePropagation(); quick(ui.quick.hidden); return; }
  var pn=e.target.closest('#uxPrev,#uxNext'); if(pn && window.ROME && ROME.step){ e.preventDefault(); e.stopImmediatePropagation(); ROME.step(pn.id==='uxPrev'?-1:1); return; }
  if(compact() && !isFs() && e.target.closest('#mapLgBtn')){ e.preventDefault(); e.stopImmediatePropagation(); root.classList.toggle('mv-lg'); if(root.classList.contains('mv-lg')&&root.classList.contains('legend-off')) tap('#tgLg'); syncLg(); later(); }
},true);
/* 지도가 작은 화면(감상·세로 학습·가로 휴대폰)에서는 범례를 접어 두고 ▼ 를 누를 때만 편다 */
function compact(){ return mode==='watch'||land()||(mode==='study'&&!wide()); }
function syncLg(){ var b=$('#mapLgBtn'); if(b&&compact()&&!isFs()) b.setAttribute('aria-pressed',root.classList.contains('mv-lg')?'true':'false'); }

/* ───────── 모드 ───────── */
function capReset(){ if(window.__expCapRefresh) window.__expCapRefresh(); }
function setMode(m){
  if(m===mode) return;
  /* [2026-12-29 steer] 학습 모드는 클래식 자유 레이아웃 — 화면 구조가 다르므로 새로고침해 전환한다 */
  if(m==='study'){ put(K.mode,'study'); (window.USAN_RELOAD||function(){ location.reload(); })('study'); return; }
  mode=m; put(K.mode,m);
  MODES.forEach(function(x){ root.classList.toggle('mv-'+x,x===m); });
  root.classList.remove('mv-lg'); if(m==='watch') quick(false);
  if($('#card .pchip.on[data-id]:not([data-id=""])')) tap('#card .pchip[data-id=""]');
  window.scrollTo(0,0);
  capReset(); layout(); syncSegs(); syncAuto(); syncLg();
  /* [2026-12-30] 모드가 바뀌면 진행 중인 카메라 비행·투어 타이머를 즉시 끊는다 (고정·깜빡임 방지) */
  clearTimeout(tT); var g0=G(); if(g0){ try{ if(m==='explore') g0.stop(); else if(m==='watch') g0.follow(); }catch(e){} }
  applyView(true);
  if(m==='explore'){ setTimeout(function(){ var g1=G(); if(g1&&!g1.free()) g1.stop(); },0); }
  setTimeout(function(){ window.dispatchEvent(new Event('resize')); layout(); },60);
}
function applyView(force){
  if(!G()) return; var v=views[mode];
  if(force||G().view()!==v){ G().view(v); }
  tour(); syncAuto(); later();
}
function applyOrder(){
  if(!window.ROME||!ROME.order) return; ROME.order(order);
  var s=ROME.seq(), c=ROME.cur(), at=s.indexOf(c), steps=$$('#steps .step');
  steps.forEach(function(b){ var i=+b.getAttribute('data-era'), p=s.indexOf(i); b.style.order=p; b.classList.toggle('mv-past',p<at); });
  info();
}

/* ───────── 항해 단계: 소리가 나오면 해설에 맞추고, 아니면 스스로 한 단계씩 ───────── */
var tT=0, partStage=null, partScene=-1, STEP=3800;
function parts(t){ var s=String(t||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim(), m=s?s.replace(/(\d)\.(?=\d)/g,'$1\u0002').match(/[^.!?。！？]+[.!?。！？]?/g)||[s]:[]; return m.map(function(x){ return x.replace(/\u0002/g,'.').trim(); }).filter(Boolean); }
function buildParts(i){
  var S=ROME.SCENES[i], P=parts(S.lede); (S.points||[]).forEach(function(p){ P=P.concat(parts(p)); }); P=P.concat(parts(S.exam));
  var first=S.pins.map(function(p){ return p.short.split(/\s/)[0]; }), tail=S.pins.map(function(p){ var m=/(\d+\.\d+)$/.exec(p.short); return m?m[1]:''; });
  var keys=S.pins.map(function(p){ return p.short.replace(/[\d.~\-–]+/g,' ').split(/[\s·]+/).filter(function(w){ return w.length>=2; }); }), cur=0;
  partStage=P.map(function(t,n){
    var best=cur; keys.forEach(function(w,k){ if(k>cur && w.length && t.indexOf(w[0])>=0 && (first.indexOf(first[k])===k || (tail[k]&&t.indexOf(tail[k])>=0))) best=Math.max(best,k); });
    if(n===P.length-1) best=keys.length-1; return (cur=best);
  });
  partScene=i;
}
function audio(){ return $('#docentAudio'); }
function speaking(){ var a=audio(), b=$('#docentBtn'); return !!(a&&!a.paused&&!a.ended&&b&&b.getAttribute('data-state')==='playing'); }
function setStage(k){ var g=G(); if(!g) return; g.stage(k); info(); if(mode==='watch'&&views.watch!=='all'&&!speaking()) capStage(k); }
function capStage(k){
  if(!is3d()) return; var L=($('#gvCap')||{getAttribute:function(){}}).getAttribute('lang')||root.getAttribute('lang')||'ko', S=ROME.scene(ROME.cur(),L), p=S&&S.pins[k], c=$('#gvCapMain'), c2=$('#gvCapSub');
  if(p&&c){ c.textContent=p.name; if(c2) c2.hidden=true; later(); }
}
function tour(){
  clearTimeout(tT); var g=G(); if(!g||!window.ROME) return;
  var n=g.count();
  /* [2026-12-30] 탐험 모드 = 100% 자유 탐험 — 영상식 단계 자동 진행·자동 카메라 없음 */
  if(mode==='explore'){ clearTimeout(tT); syncAuto(); return; }
  if(views[mode]==='all'||reduce()){ g.stage(n-1); info(); return; }
  if(speaking()){ audioStage(); return; }
  setStage(0);
  (function next(){ tT=setTimeout(function(){ if(doc.hidden){ next(); return; } if(speaking()) return; var k=g.stage()+1; if(k<g.count()){ setStage(k); next(); } },STEP); })();
}
function audioStage(){
  var a=audio(), g=G(); if(!g||views[mode]==='all'||!speaking()||!a.duration||!isFinite(a.duration)) return;
  clearTimeout(tT); if(partScene!==ROME.cur()) buildParts(ROME.cur());
  var f=Math.min(.9999,a.currentTime/a.duration), k=partStage[Math.min(partStage.length-1,Math.floor(f*partStage.length))];
  if(k!==undefined&&k!==g.stage()) setStage(k);
}

/* ───────── 글자·상태 맞추기 ───────── */
function split(t){ var m=/^(.*\S)\s+(\d[\d.~\-–—\/]*)$/.exec(t); return m?[m[1],m[2]]:[t,'']; }
function info(){
  if(!window.ROME||ROME.cur()<0) return;
  var i=ROME.cur(), S=ROME.scene(i), L=root.getAttribute('lang')||'ko', k=ROME.ui('scene')+' '+(ROME.seq().indexOf(i)+1)+' / '+ROME.N+' · '+S.tagYear, tt=String(S.title).split(' — ');
  $('.mv-k',ui.info).textContent=k; $('h2',ui.info).textContent=tt[0];
  var pr=$('.mv-prog',ui.info), n=S.pins.length, st=G()&&is3d()?G().stage():n-1, h=''; for(var j=0;j<n;j++) h+='<i class="'+(j<st?'p':(j===st?'c':''))+'"></i>'; pr.innerHTML=h;
  $('.mv-k',ui.stops).textContent=k; $('h2',ui.stops).textContent=tt[0];
  var sel=($('#card .pchip.on')||{getAttribute:function(){return '';}}).getAttribute('data-id')||'', ol=$('ol',ui.stops), sig=i+'|'+L+'|'+sel+'|'+S.pins.map(function(p){ return p.short; }).join('|');
  if(ol.getAttribute('data-sig')!==sig){ ol.setAttribute('data-sig',sig); ol.setAttribute('aria-label',T(i===2||i===4||i===5?'stops':'stops2')); ol.textContent='';
    S.pins.forEach(function(p){ var a=split(p.short), b=el('button'), u=el('u'), s=el('span'), d=el('em'); b.setAttribute('data-id',p.id); if(p.id===sel) b.setAttribute('aria-current','true'); var tg=p.tag?(p.tag[L]||''):''; u.textContent=p.n; s.textContent=a[0]+(tg?' '+tg:''); d.textContent=a[1]; b.appendChild(u); b.appendChild(s); b.appendChild(d); var q=el('li'); q.appendChild(b); ol.appendChild(q); }); }
  root.classList.toggle('mv-pin',!!sel);
}
function syncAuto(){ if(!ui.auto) return; var fr=G()?G().free()&&!(window.USAN_KEEP&&USAN_KEEP.held()):false, t=T(fr?'camOff':'camOn'); if(ui.auto.textContent!==t) ui.auto.textContent=t; ui.auto.setAttribute('aria-pressed',fr?'false':'true'); ui.auto.setAttribute('title',t); later(); }
function syncTg(){ [['cap','#tgCap'],['voc','#tgVoc']].forEach(function(p){ var t=$(p[1]), on=!!t&&t.getAttribute('aria-checked')==='true', b=ui[p[0]]; b.setAttribute('aria-pressed',on?'true':'false'); b.setAttribute('aria-label',T(p[0])); b.title=T(p[0]); }); }
function texts(){
  syncSegs(); ui.count.textContent=T('scenes').replace('{n}',ROME.N); $('h3',ui.quick).textContent=T('quick'); $('.mv-more',ui.quick).innerHTML=T('full')+svg('r'); $('.mv-x',ui.quick).setAttribute('aria-label',T('close'));
  ui.qL1.textContent=T('quality'); ui.qL2.textContent=T('view');
  if(ui.set){ $('h3',ui.set).textContent=T('museum'); ui.sL[0].textContent=T('quality'); ui.sL[1].textContent=T('view'); ui.sL[2].textContent=T('order'); ui.note.textContent=T('qNote'); }
  $$('.mv-classic span').forEach(function(s){ s.textContent=T('classic'); });
  syncAuto(); syncTg(); info();
}

/* ───────── 배치 ───────── */
var lT=0; function later(){ clearTimeout(lT); lT=setTimeout(pads,70); }
function layout(){
  if(!ui||!ui.rail) return;   /* [2026-12-30] build 전 호출 방지 */
  var w=wide(), l=land(), port=!w&&!l; root.classList.toggle('mv-wide',w); root.classList.toggle('mv-land',l); root.classList.toggle('mv-port',port); root.classList.toggle('mv-compact',compact());
  if(!w) quick(false);
  /* 장면 띠: 세로 탐험·학습은 지도 아래, 그 밖에는 하단 바 안 */
  var steps=$('#steps'), dockIn=$('#dockIn'), bar=$('#bar'), inBoard=port&&mode!=='watch'&&!isFs();
  if(inBoard){ if(steps&&steps.parentNode!==ui.rail) ui.rail.appendChild(steps); if(ui.order&&ui.order.parentNode!==ui.railHead) ui.railHead.insertBefore(ui.order,ui.count); }
  else { if(steps&&dockIn&&steps.parentNode!==dockIn) dockIn.insertBefore(steps,dockIn.firstChild); if(ui.order&&bar&&ui.order.parentNode!==bar) bar.appendChild(ui.order); }
  if(!isFs()&&doc.body.classList.contains('collapsed')) doc.body.classList.remove('collapsed');
  var f=$('#gvFooter'); if(f&&f.offsetHeight>4) root.style.setProperty('--mvf',f.offsetHeight+'px');
  later();
}
function pads(){
  var g=G(), mb=$('#mapbox'); if(!g||!mb) return;
  if(root.classList.contains('ux-land')){ g.pad({t:0,r:0,b:64,l:0}); g.relayout(); return; }   /* CSS 로 90° 돌린 전체화면 — 화면 좌표를 못 쓰므로 고정 여백 */
  var m=mb.getBoundingClientRect(), sy=isFs()?0:(window.pageYOffset||0), t=0, b=0;
  function rc(s,fix){ var e=$(s); if(!e) return null; var c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden') return null; var r=e.getBoundingClientRect(); if(r.height<3||r.right<m.left||r.left>m.right) return null; var y=fix?sy:0; return {t:r.top-m.top-y,b:r.bottom-m.top-y}; }
  [['.top',1],['#mvTabs',0],['#goldChip',0]].forEach(function(s){ var r=rc(s[0],s[1]); if(r&&r.t<m.height*.3) t=Math.max(t,r.b); });
  var bots=mode==='study'?['#mapCtrl']:['#mapCtrl','#gvCap','#mvAuto']; if(isFs()) bots=mode==='study'?[]:['#gvCap'];   /* 전체화면: 자막만 아래에 고정되고 조작 막대는 잠깐 떴다 사라지므로 구도에 넣지 않는다 */
  if(isFs()) t=0;
  bots.forEach(function(s){ var r=rc(s); if(r&&r.t>m.height*.45&&r.t<m.height) b=Math.max(b,m.height-r.t); });
  g.pad({t:Math.round(Math.max(0,t)),r:0,b:Math.round(b),l:0}); g.relayout();
}

/* ───────── 학습 모드(클래식 자유 레이아웃) — 상단 [감상|탐험|학습] 탭만 얹는다 ───────── */
function initStudyClassic(){
  if($('#mvTabs')) return;
  var t=el('div','mvTabs','mv-seg'); t.setAttribute('role','radiogroup');
  MODES.forEach(function(k){
    var b=el('button'); b.type='button'; b.setAttribute('role','radio'); b.setAttribute('data-k',k);
    b.addEventListener('click',function(e){ e.stopPropagation(); if(k===mode) return; put(K.mode,k); (window.USAN_RELOAD||function(){ location.reload(); })(k); });
    t.appendChild(b);
  });
  doc.body.appendChild(t);
  function tr(){
    t.setAttribute('aria-label',T('modes'));
    $$('button',t).forEach(function(b){ var k=b.getAttribute('data-k'), on=k===mode; b.textContent=T(k)+T('modeSfx'); b.setAttribute('aria-checked',on?'true':'false'); b.tabIndex=on?0:-1; });
  }
  tr();
  try{ new MutationObserver(tr).observe(root,{attributes:true,attributeFilter:['lang']}); }catch(e){}
  try{ addClassicSwitch(); }catch(e){}
  root.classList.add('mv-sc-ready');
}

/* ───────── 클래식 전환 ───────── */
function classicRow(){
  var r=doc.createElement('div'); r.className='hyb-row mv-classic'; var s=doc.createElement('span'), b=doc.createElement('button'); b.type='button'; b.className='hyb-sw'; b.setAttribute('role','switch'); b.setAttribute('aria-checked',ON?'false':'true');
  s.textContent=T('classic'); b.setAttribute('aria-label',T('classic')); r.appendChild(s); r.appendChild(b);
  b.addEventListener('click',function(){ put(K.classic,ON?'1':'0'); var u=location.pathname+location.search.replace(/([?&])classic=[01]&?/,'$1').replace(/[?&]$/,''); try{ history.replaceState(null,'',u+location.hash); }catch(e){} location.reload(); }); return r;
}
function addClassicSwitch(){ var sb=doc.querySelector('.hyb-set-b'); if(sb) sb.insertBefore(classicRow(),sb.firstChild); }
function whenReady(fn){
  var n=0; (function w(){ var c1=!!doc.getElementById('gvPlay'), c2=!!doc.querySelector('.hyb-set-b'), c3=!!doc.getElementById('mvHdrModes'), c4=!!window.ROME, c5=!!window.EXPLORATION_GLOBE;
    /* [2026-12-30] 헤더 모드 스위처는 늦게 붙을 수 있다 — 핵심 조건이면 5초 뒤부터는 기다리지 않고 진행(스위처는 스스로 다시 시도) */
    if(c1&&c2&&c4&&c5&&(c3||n>200)){ try{ fn(); }catch(e){ try{ console.warn('[mv2] init fail', e); }catch(e2){} } return; }
    if(n++<400) setTimeout(w,25); })();
}

/* ───────── 시작 ───────── */
whenReady(function(){
  $('#map').setAttribute('preserveAspectRatio','xMidYMid meet');
  if(fold&&fold!=='0') put(LF,fold);
  build(); if(G()) G().quality(quality);
  layout(); applyOrder(); texts(); applyView(true);
  /* [2026-12-30] 탐험 모드로 열면 자동 카메라·자동 줌 없이 사용자 시점 그대로 시작 */
  if(mode==='explore'){ try{ if(G()&&!G().free()) G().stop(); }catch(e){} }
  doc.addEventListener('exp:scene',function(){ applyOrder(); info(); syncAuto(); partScene=-1; setTimeout(tour,30); });
  doc.addEventListener('mv2:user',syncAuto); doc.addEventListener('mv2:cam',syncAuto);
  var a=audio(); if(a){ a.addEventListener('timeupdate',audioStage); a.addEventListener('play',function(){ clearTimeout(tT); setTimeout(capReset,60); root.classList.add('mv-playing'); setTimeout(layout,50); }); ['pause','ended'].forEach(function(t){ a.addEventListener(t,function(){ root.classList.remove('mv-playing'); setTimeout(layout,50); }); }); a.addEventListener('ended',function(){ if(G()&&views[mode]!=='all') setStage(G().count()-1); }); }
  new MutationObserver(function(){ info(); }).observe($('#card'),{childList:true});
  ['#tgCap','#tgVoc'].forEach(function(s){ var t=$(s); if(t) new MutationObserver(function(){ syncTg(); later(); }).observe(t,{attributes:true,attributeFilter:['aria-checked']}); });
  new MutationObserver(function(){ texts(); setTimeout(texts,400); }).observe(root,{attributes:true,attributeFilter:['lang']});
  var pf=isFs(), p3=is3d(); new MutationObserver(function(){ var f=isFs(), d=is3d(); if(f!==pf){ pf=f; setTimeout(layout,30); setTimeout(layout,320); } if(d!==p3){ p3=d; if(d) applyView(true); info(); later(); } }).observe(root,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',function(){ layout(); setTimeout(layout,180); });
  if(window.ResizeObserver){ var ro=new ResizeObserver(later); ['#gvCap','#mapbox'].forEach(function(s){ var e=$(s); if(e) ro.observe(e); }); new ResizeObserver(function(){ var f=$('#gvFooter'); if(f&&f.offsetHeight>4) root.style.setProperty('--mvf',f.offsetHeight+'px'); }).observe($('#gvFooter')); }
  setTimeout(function(){ window.dispatchEvent(new Event('resize')); },120);
  doc.addEventListener('pointerdown',function f(){ root.classList.add('mv-touched'); doc.removeEventListener('pointerdown',f,true); },true);
  /* [2026-12-30] 탐험 모드: 지구본을 만지는 순간부터 자동 카메라·자동 줌은 완전히 꺼진 채로 유지 */
  var mbx=$('#mapbox');
  if(mbx) mbx.addEventListener('pointerdown', function(){ if(mode!=='explore') return; clearTimeout(tT); try{ var gg=G(); if(gg&&!gg.free()) gg.stop(); }catch(e){} }, true);
  root.classList.add('mv-ready'); if(window.__expTutRefresh) window.__expTutRefresh();
});
})();
