/* 우산노트 지도 공통 보강 v1 (2026-12-30)
   ① 상단 품질 스위치 USAN_FX   ② 하단 4색 바 = 전체 장면 시크바   ③ 단계 배지
   ④ 머리글 정리(0·1 비, ↕)     ⑤ 학습 모드 [세로폰|가로폰|▾] 자리   ⑥ 모드 버튼 안전망·한 줄 설명   ⑦ 첫 화면 가림 해제   ⑧ 학습 모드 자막   ⑨ 지도 위 덮개 5초 자동 숨김
   기존 요소의 id 만 쓰므로 HTML 배치가 조금 달라도 동작한다 */
(function(){
'use strict';
var doc=document, root=doc.documentElement, LI=['ko','en','ja','zh-TW','zh-CN'];
var TX={ veil:['화면을 바꾸고 있습니다','Switching view','表示を切り替えています','正在切換檢視','正在切换视图'], hint:['고성능 권장','Fast device','高性能推奨','建議高效能','建议高性能'], scene:['장면','Scene','場面','場景','场景'], q:['연출 품질','Quality','演出の品質','演出品質','演出质量'], watch:['감상 · 자동 재생','Watch · Auto-play','鑑賞 · 自動再生','觀賞 · 自動播放','观赏 · 自动播放'],
  explore:['탐험 · 자유 이동','Explore · Move freely','探検 · 自由に移動','探索 · 自由移動','探索 · 自由移动'],
  later:['감상·학습 재생에 적용됩니다','Applies to playback in Watch and Study','鑑賞・学習の再生に適用されます','套用於觀賞與學習的播放','应用于观赏与学习的播放'],
  study:['학습 · 카드+해설','Study · Cards + notes','学習 · カード+解説','學習 · 卡片+解說','学习 · 卡片+解说'],
  order:['순서 화살표 버튼','Order arrow buttons','順序矢印ボタン','順序箭頭按鈕','顺序箭头按钮'] };
function T(k){ return TX[k][Math.max(0,LI.indexOf(root.getAttribute('lang')||'ko'))]; }
function $(s,e){ return (e||doc).querySelector(s); }
function $$(s,e){ return Array.prototype.slice.call((e||doc).querySelectorAll(s)); }
function has(c){ return root.classList.contains(c); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function shown(e){ if(!e||!e.getClientRects().length) return false; var c=getComputedStyle(e); return c.visibility!=='hidden'&&c.display!=='none'; }
function cur(){ return window.ROME&&ROME.cur?ROME.cur():0; }
function land(){ return has('ux-land'); }
function safe(f){ try{ f(); }catch(e){ if(window.console) console.warn('[map-fix]',e); } }

/* ═ ① 품질 스위치 ═  다른 장면·다른 지도도 USAN_FX.add({scene, get, set, words}) 한 번이면 같은 자리에 나온다 */
var fx={list:[],el:null};
window.USAN_FX={ add:function(o){ fx.list=fx.list.filter(function(x){ return x.scene!==o.scene; }); fx.list.push(o); fxSync(); }, sync:function(){ fxSync(); } };
function fxNow(){ /* 스위치는 모든 모드·모든 장면에서 같은 자리에 남는다. 재생이 없는 탐험에서는 고른 값만 기억하고 그렇게 알린다 */ if(has('pv60')) return null; var c=cur(); return fx.list.filter(function(o){ return o.scene===c; })[0]||null; }
function fxBuild(){ var d=doc.createElement('div'); d.id='fxSwitch'; d.innerHTML='<div class="fx-seg" role="radiogroup"><button type="button" role="radio" data-q="std"></button><button type="button" role="radio" data-q="full"></button></div><small class="fx-hint"></small>';
  function pick(q){ var o=fxNow(); if(o) o.set(q); if(has('mv-explore')){ fx.say=Date.now()+2600; setTimeout(fxSync,2650); } fxSync(); }
  d.addEventListener('click',function(e){ e.stopPropagation(); var b=e.target.closest('[data-q]'); if(b) pick(b.getAttribute('data-q')); });
  d.addEventListener('keydown',function(e){ if(!/^Arrow/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); var o=fxNow(); if(!o) return; pick(o.get()==='full'?'std':'full'); var f=$('[aria-checked="true"]',d); if(f) f.focus(); });
  ['pointerdown','touchstart','wheel','dblclick'].forEach(function(t){ d.addEventListener(t,function(e){ e.stopPropagation(); },{passive:true}); }); return fx.el=d; }
function fxPlace(){ var d=fx.el, box=$('#mapbox'), top=$('.top'); if(!d||!box) return;
  var wide=!!top&&innerWidth>=760&&!has('ux-fs')&&shown(top), where=wide?'top':'map';
  if(d.getAttribute('data-at')!==where||!d.isConnected){ d.setAttribute('data-at',where);
    if(where==='top') top.insertBefore(d,[$('#mvHdrModes',top),$('#hybHdr3d',top),$('#hLang',top)].filter(function(e){ return e&&e.parentNode===top; })[0]||null);
    else box.appendChild(d);
    window.dispatchEvent(new Event('resize')); }
  if(where==='map'&&has('ux-fs')){ if(d.style.top) d.style.top=''; }   /* 전체화면: 오른쪽 위 고정 자리(map-fix.css) */
  else if(where==='map'){ var m=box.getBoundingClientRect(), y=8; if(!land()) ['.top','#mvTabs','#goldChip'].forEach(function(s){ var e=$(s); if(!shown(e)) return; var r=e.getBoundingClientRect(); if(r.height>3&&r.top-m.top<m.height*.34&&r.bottom>m.top&&r.bottom-m.top<m.height*.5) y=Math.max(y,r.bottom-m.top+8); }); if(d.style.top!==y+'px') d.style.top=y+'px'; } else d.style.top=''; }
function fxSync(){ var o=fxNow(); if(!fx.el){ if(!o||!$('#mapbox')) return; fxBuild(); } root.classList.toggle('fx-on',!!o); if(!o) return; fxPlace();
  var w=o.words(), q=o.get(), seg=$('.fx-seg',fx.el); seg.setAttribute('aria-label',w.q||T('q')); $$('button',seg).forEach(function(b){ var k=b.getAttribute('data-q'), on=k===q; if(b.textContent!==w[k]) b.textContent=w[k]; b.setAttribute('aria-checked',on?'true':'false'); b.tabIndex=on?0:-1; }); var h=$('.fx-hint',fx.el); if(h.textContent!==T('hint')) h.textContent=T('hint'); if((fx.say||0)>Date.now()) fx.el.setAttribute('data-say',T('later')); else fx.el.removeAttribute('data-say'); }

/* ═ ② 하단 4색 바 ═  장면마다 같은 너비의 한 칸(1/8). 칸 안은 그 장면의 재생 위치다.
   1453 은 SIEGE1453, 2~8장면은 USAN_DGATE(discovery-gate.js)가 재생을 맡고, 여기서는 하나의 시간축으로 이어 준다 */
var tl={g:null}, hold=null, drag=null, aScene=-1;
function siege(){ var s=window.SIEGE1453; return s&&s.scrub?s:null; }
/* 2~8장면 순차 공개. 지금 그 장면이 진행 중일 때만 상태를 준다 */
function dg(){ var d=window.USAN_DGATE; if(!d||!d.state) return null; var s=d.state(); return s.scene===cur()&&!(siege()&&siege().scene===s.scene)?s:null; }
function gated(i){ var s=siege(); return !!(s&&s.scene===i)||(!!window.USAN_DGATE&&!has('mv-explore')); }
function audio(){ return doc.getElementById('docentAudio'); }
function order(){ var n=window.ROME?ROME.N:0, s=window.ROME&&ROME.seq?ROME.seq():null; if(s&&s.length===n) return s; s=[]; for(var i=0;i<n;i++) s.push(i); return s; }
function cells(){ var o=order(), n=o.length||1; return o.map(function(i,k){ return {i:i,k:k,a:k/n,b:(k+1)/n}; }); }
function stepOf(i){ return $('#steps .step[data-era="'+i+'"]')||$$('#steps .step')[i]; }
function nameOf(i){ var b=stepOf(i), t=b?[$('b',b),$('span',b)].map(function(e){ return e?e.textContent:''; }).join(' '):''; return t.replace(/\s+/g,' ').trim(); }
function playing(){ var a=audio(); return !!(a&&!a.paused&&!a.ended); }
function audioF(){ var a=audio(); return a&&aScene===cur()&&isFinite(a.duration)&&a.duration>0&&(a.currentTime>0||!a.paused)?clamp(a.currentTime/a.duration,0,1):null; }
function frac(){ var c=cur(), s=siege(), f; if(s&&s.scene===c){ var st=s.state(); if(st.gate) return st.p; f=audioF(); return f==null?1:f; } var g=dg(); if(g&&g.on) return clamp(g.pct/100,0,1); f=audioF(); if(g&&g.pct>=100) return f==null?1:f; return f!=null?f:(hold&&hold.i===c?hold.f:0); }
function tlInit(){ var g=doc.getElementById('uxPlayGauge'), h=doc.getElementById('uxPgHit'); if(!g||!h) return false; tl={g:g,hit:h,track:doc.getElementById('uxPgTrack'),tip:doc.getElementById('uxPgTip'),b:$$('.ux-pg-seg b',g),w:$$('.ux-pg-seg',g).map(function(e){ return parseFloat(e.style.flexGrow)||25; })};
  tl.w0=tl.w.reduce(function(a,b){ return a+b; },0); g.classList.add('tl');
  /* 원래의 눌림 처리(구간 첫머리로만 건너뜀)보다 먼저 받는다 */
  ['pointerdown','pointermove','pointerup','pointercancel','keydown'].forEach(function(t){ doc.addEventListener(t,ev,{capture:true,passive:false}); });
  var a=audio(); if(a){ a.addEventListener('play',function(){ aScene=cur(); seekHold(); raf(); }); ['loadedmetadata','durationchange','playing'].forEach(function(t){ a.addEventListener(t,seekHold); }); ['pause','ended','seeked','timeupdate'].forEach(function(t){ a.addEventListener(t,draw); }); }
  ticks(); draw(); return true; }
var rO=false; function raf(){ rO=false; draw(); var g=dg(); if(playing()||(g&&g.playing)) rO=requestAnimationFrame(raf)&&true; }
function run(){ var g=dg(); if(!rO&&g&&g.playing){ rO=true; requestAnimationFrame(raf); } }
function seekHold(){ var a=audio(); if(!hold||!a||hold.i!==cur()||aScene!==hold.i||!isFinite(a.duration)||a.duration<=0) return; var f=hold.f; hold=null; try{ a.currentTime=f*a.duration; }catch(e){} }
var tkSig=''; function ticks(){ if(!tl.g) return; var c=cells(), s=c.map(function(x){ return x.i+':'+x.a.toFixed(4); }).join(); if(s===tkSig) return; tkSig=s; $$('.tl-tick',tl.track).forEach(function(e){ e.remove(); }); c.slice(1).forEach(function(x){ var i=doc.createElement('i'); i.className='tl-tick'; i.style.left=(x.a*100).toFixed(3)+'%'; tl.track.appendChild(i); }); }
function paint(r){ var x=0; tl.b.forEach(function(b,k){ var w=tl.w[k]/tl.w0; b.style.setProperty('--f',(clamp((r-x)/w,0,1)*100).toFixed(2)+'%'); x+=w; }); tl.g.style.setProperty('--k',(r*100).toFixed(3)+'%'); }
function at(r){ var c=cells(), k=0; while(k<c.length-1&&r>=c[k].b-1e-9) k++; var x=c[k]; return {i:x.i,k:k,n:c.length,f:clamp((r-x.a)/(x.b-x.a),0,1)}; }
function draw(){ if(!tl.g||drag) return; ticks(); var c=cells(), i=cur(), x=c.filter(function(q){ return q.i===i; })[0]; if(!x) return; var f=frac(), r=x.a+(x.b-x.a)*f; paint(r); aria(r,{i:i,k:x.k,n:c.length,f:f}); }
function say(p){ var s=siege(), t=(p.k+1)+'/'+p.n+' · '+nameOf(p.i); if(gated(p.i)) t+=' · '+Math.round(p.f*100)+'%'; return t; }
function aria(r,p){ var v=String(Math.round(r*100)); if(tl.hit.getAttribute('aria-valuenow')!==v) tl.hit.setAttribute('aria-valuenow',v); var s=say(p); if(tl.hit.getAttribute('aria-valuetext')!==s) tl.hit.setAttribute('aria-valuetext',s); }
function tip(r,p){ var e=tl.tip; if(!e) return; e.hidden=false; e.textContent=say(p); var W=tl.hit.offsetWidth||1, w=e.offsetWidth/2+2, x=clamp(r*W,Math.min(w,W/2),Math.max(W-w,W/2)); e.style.left=x.toFixed(1)+'px'; }
function ratio(e){ var r=tl.track.getBoundingClientRect(); return land()?clamp((e.clientY-r.top)/Math.max(1,r.height),0,1):clamp((e.clientX-r.left)/Math.max(1,r.width),0,1); }
function goScene(i){ if(cur()===i) return; var b=stepOf(i); if(b) b.click(); else if(window.ROME&&ROME.go) ROME.go(i); }
/* 끄는 동안: 같은 장면 안은 바로, 다른 장면은 잠깐 머물 때만 옮겨 카메라가 어지럽지 않게 한다 */
function live(p,now){ var s=siege(); clearTimeout(tl.t); function go(){ goScene(p.i); if(s&&s.scene===p.i){ s.scrub(p.f); if(cur()!==p.i) setTimeout(function(){ s.scrub(p.f); },40); } else if(dg()) USAN_DGATE.seek(p.f*100); }
  if(now||p.i===cur()) go(); else tl.t=setTimeout(go,130); }
function finish(r,was){ var p=at(r), s=siege(), same=p.i===cur(); live(p,true); if(!gated(p.i)){ hold={i:p.i,f:p.f}; if(same) seekHold(); if(was&&!same) setTimeout(function(){ if(!playing()&&cur()===p.i){ var b=doc.getElementById('docentBtn'); if(b) b.click(); } },350); } }
function ev(e){ var t=e.target, on=t&&t.closest&&t.closest('#uxPgHit');
  if(e.type==='keydown'){ if(!on) return; var c=cells(), i=c.filter(function(q){ return q.i===cur(); })[0], r0=i?i.a+(i.b-i.a)*frac():0, r=null, d={ArrowRight:.01,ArrowUp:.01,ArrowLeft:-.01,ArrowDown:-.01}[e.key]; if(d) r=r0+d; else if(e.key==='Home') r=0; else if(e.key==='End') r=1; else if(e.key==='PageDown'||e.key==='PageUp'){ var k=clamp((i?i.k:0)+(e.key==='PageDown'?1:-1),0,c.length-1); r=c[k].a; } if(r==null) return; e.preventDefault(); e.stopImmediatePropagation(); finish(clamp(r,0,1),playing()); draw(); return; }
  if(e.type==='pointerdown'){ if(!on||drag||(e.pointerType==='mouse'&&e.button!==0)) return; e.preventDefault(); e.stopImmediatePropagation(); try{ tl.hit.setPointerCapture(e.pointerId); }catch(x){} var g0=dg(); drag={id:e.pointerId,was:playing(),run:!!(g0&&g0.playing)||!!(siege()&&siege().on()&&siege().state().playing)}; if(siege()) siege().grab(); tl.g.classList.add('dragging'); root.classList.add('tl-drag'); move(e); return; }
  if(!drag||e.pointerId!==drag.id) return; e.preventDefault(); e.stopImmediatePropagation();
  if(e.type==='pointermove') move(e); else { var q=e.type==='pointerup'?ratio(e):drag.r, was=drag.was, run=drag.run; drag=null; clearTimeout(tl.t); tl.g.classList.remove('dragging'); root.classList.remove('tl-drag'); if(tl.tip) tl.tip.hidden=true; finish(q,was); if(siege()) siege().drop(); /* 재생 중에 옮겼으면 옮긴 장면에서도 잇는다 */ if(run) setTimeout(function(){ var g=dg(), s=siege(); if(drag) return; if(g){ if(g.on&&!g.playing) USAN_DGATE.play(); } else if(s&&s.on()) s.play(); },60); draw(); } }
function move(e){ var r=drag.r=ratio(e), p=at(r); paint(r); aria(r,p); tip(r,p); live(p,false); }

/* ═ 이어재생 ═  1453 이 끝까지 재생되면(끌어서 100% 로 간 것은 제외) 결과를 잠깐 보여 준 뒤 다음 장면으로. 탐험 모드는 넘기지 않는다 */
var nT=0, NEXT=1800; function stay(){ clearTimeout(nT); nT=0; }
doc.addEventListener('siege:end',function(){ stay(); if(has('mv-explore')||!siege()) return; nT=setTimeout(function(){ nT=0; var o=order(), i=siege().scene, n=o[o.indexOf(i)+1]; if(has('mv-explore')||drag||playing()||cur()!==i||n==null) return; goScene(n);
  /* 다음 장면부터는 원래의 '전체 재생'이 끝까지 잇는다. 한 번도 화면을 누르지 않은 방문에는 브라우저가 소리를 막으므로 장면만 넘긴다 */
  /* 2~8장면은 순차 공개가 스스로 시작한다. 재생 버튼을 또 누르면 도리어 멈춘다 */ if(window.USAN_DGATE) return;
  setTimeout(function(){ var ua=navigator.userActivation; if(cur()!==n||playing()||has('mv-explore')||(ua&&!ua.hasBeenActive)) return; var b=doc.getElementById('docentAllBtn')||doc.getElementById('gvPlay'); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); },700); },NEXT); });
doc.addEventListener('pointerdown',stay,true); doc.addEventListener('keydown',stay,true); doc.addEventListener('exp:scene',function(){ if(siege()&&cur()!==siege().scene) stay(); });

/* ═ ③ 단계 배지 ═  장면 제목 곁의 한 줄 */
var bd=null; function badge(){ var s=siege(), g=dg(), ph=g&&g.on?$('#dgBar .utg-ph'):null, on=!has('mv-explore')&&((!!s&&s.on())||!!(ph&&ph.textContent)); if(!on){ if(bd) bd.hidden=true; return; } if(!bd){ bd=doc.createElement('span'); bd.id='sgStage'; }
  var a=$('#mvInfo .mv-k'), b=$('#mvStops .mv-k'), n=$('#hybDockName'), ref=[a,b,n].filter(shown)[0];
  if(ref){ if(ref.nextSibling!==bd) ref.parentNode.insertBefore(bd,ref.nextSibling); } else { /* 제목이 없는 배치(가로·전체화면): 지도 자막 바로 위 */ var m=$('#mapbox'), g=$('#gvCap'); if(!m) return; if(bd.parentNode!==m) m.appendChild(bd); var y=(shown(g)?m.clientHeight-g.offsetTop:64)+7; if(bd.style.bottom!==y+'px') bd.style.bottom=y+'px'; }
  bd.classList.toggle('on-map',!ref); if(ref&&bd.style.bottom) bd.style.bottom='';
  bd.hidden=false; var t=s&&s.on()?s.label():ph.textContent; if(bd.textContent!==t) bd.textContent=t; }

/* ═ ④ 머리글 ═ */
function header(){ var cv=doc.getElementById('hybRainCv'); if(cv) cv.remove(); $$('#hybRain').forEach(function(e){ var r=e.closest('.hyb-row'); if(r) r.hidden=true; });
  var b=doc.getElementById('hybHdrOrder'), set=$('.hyb-set-b'); if(b&&set&&!set.contains(b)){ var r=doc.createElement('div'); r.className='hyb-row'; r.id='orderRow'; var s=doc.createElement('span'); s.textContent=T('order'); b.className='hyb-sw'; b.textContent=''; b.setAttribute('role','switch'); r.appendChild(s); r.appendChild(b); set.appendChild(r);
    function sy(){ b.setAttribute('aria-checked',b.getAttribute('aria-pressed')==='true'?'true':'false'); s.textContent=T('order'); } sy(); new MutationObserver(sy).observe(b,{attributes:true,attributeFilter:['aria-pressed','aria-label']}); } }

/* ═ ⑤ 학습 모드 캡슐 ═  범례·자막·크기 손잡이·연표 창과 겹치지 않는 첫 자리 */
function capsule(){ var c=doc.getElementById('mapCtrl'), m=$('#mapbox'); if(!c||!m) return; var on=!has('mv2')&&!has('ux-fs')&&!has('pv60'); if(!on){ if(c.getAttribute('data-fix')){ c.removeAttribute('data-fix'); ['left','right','top','bottom'].forEach(function(k){ c.style.removeProperty(k); }); } return; }
  var M=m.getBoundingClientRect(), w=c.offsetWidth, h=c.offsetHeight; if(!w||!M.width) return;
  var O=['#timelinePanel','#goldChip','#viewSwitch','#zoomGauge','#tgPill','#mvTabs','.top','#gvCap','#legend','#mapRs','#mapbox > .hyb-rs','#descPanel','#card','#fxSwitch','#mvAuto'].reduce(function(a,s){ return a.concat($$(s)); },[]).filter(function(e){ return shown(e)&&!e.contains(c)&&(e.id==='fxSwitch'||+getComputedStyle(e).opacity>.05); }).map(function(e){ return e.getBoundingClientRect(); }).filter(function(r){ return r.width>2&&r.height>2; });
  function hit(x,y){ return O.filter(function(r){ return x<r.right+4&&x+w>r.left-4&&y<r.bottom+4&&y+h>r.top-4; })[0]; }
  var spot=null; [M.left+10,M.right-w-10].some(function(x){ var y=M.top+10, k=0, o; while((o=hit(x,y))&&k++<8) y=o.bottom+8; if(!o&&y+h<M.top+M.height*.6){ spot=[x-M.left,y-M.top]; return true; } return false; }); if(!spot) spot=[10,10];
  c.setAttribute('data-fix','1'); c.style.setProperty('left',spot[0].toFixed(0)+'px','important'); c.style.setProperty('top',spot[1].toFixed(0)+'px','important'); c.style.setProperty('right','auto','important'); c.style.setProperty('bottom','auto','important'); }

/* ═ ⑧ 학습 모드 자막 ═  자르지 않는다. 3줄을 넘으면 글자를 한 단계씩 줄인다 */
function caption(){ var c=doc.getElementById('gvCap'), m=doc.getElementById('gvCapMain'); if(!c||!m) return; var on=!has('mv2')&&!has('ux-fs')&&!has('pv60'); root.classList.toggle('cap-wide',on); if(!on||!shown(c)){ c.style.removeProperty('--cf'); return; }
  var sig=c.textContent+'|'+c.offsetWidth; if(c.getAttribute('data-fit')===sig) return; [13.5,13,12.5,12,11.5,11].some(function(s){ c.style.setProperty('--cf',s+'px'); return m.offsetHeight<=s*1.4*3+2; }); c.setAttribute('data-fit',c.textContent+'|'+c.offsetWidth); }

/* ═ ⑨ 지도 위 덮개 5초 자동 숨김 ═  들어온 뒤 또는 마지막 조작 뒤 5초. 한 번 탭(마우스는 움직이기만 해도)하면 0.18초에 돌아오고 다시 5초를 잰다
   스크립트가 만든 클릭·키(자동 장면 넘김)는 조작으로 치지 않는다. 지도를 끄는 동작은 시간만 다시 재고, 이미 숨은 것을 깨우지는 않는다 */
/* 시간은 assets/hud-config.json(공용 HUD)에서 받는다 */
function ovMs(){ return window.UsannoteHUD?window.UsannoteHUD.fadeMs():5000; } function ovWake(){ return (window.UsannoteHUD?window.UsannoteHUD.config.wakeTransitionMs:180)+80; }
var ov={last:Date.now(),t:0,wt:0,hid:false,down:null,mx:-1,my:-1};
var OV_T='#fxSwitch,.gv-edge,.gv-chip,#tgPill', OV_POP='#vocPanel,.gold-pop,.sel-pop,#uxPop,.ux-pop,[role="dialog"]', OV_PANEL='#timelinePanel,.side,#card';   /* 단어집은 사용자가 열 때만 있으므로 자리와 상관없이 '열림'이다 */
function seen(e){ return shown(e)&&+getComputedStyle(e).opacity>.05; }
/* 지도와 24px 넘게 겹쳐야 '지도 위에 열린 패널'로 본다. 학습 모드처럼 지도 밖에 늘 놓여 있는 연표·설명은 해당하지 않는다 */
function overMap(e){ var m=$('#mapbox'); if(!m||!seen(e)) return false; var a=m.getBoundingClientRect(), r=e.getBoundingClientRect(); return Math.min(a.right,r.right)-Math.max(a.left,r.left)>24&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>24; }
/* 일시정지 = 재생하던 장면이 중간에 멈춰 있는 상태. 아직 시작하지 않았거나 끝난 것은 아니다 */
function paused(){ if(has('mv-explore')) return false; var s=siege(), st=s&&s.scene===cur()?s.state():null, g=dg(), a=audio();
  if(playing()||(st&&st.playing)||(g&&g.playing)) return false;
  return !!((st&&st.gate&&st.p>0&&st.p<1)||(g&&g.on&&g.pct>0&&g.pct<100)||(a&&aScene===cur()&&a.currentTime>0&&!a.ended)); }
function ovWhy(){ if(has('us-boot')) return 'boot'; if(has('ux-spot-on')) return 'guide'; if(ov.down||drag) return 'press'; if(paused()) return 'paused';
  if($$(OV_POP).some(seen)||$$(OV_PANEL).some(overMap)) return 'panel';
  var f=doc.activeElement, T=$$(OV_T); try{ if(f&&T.some(function(e){ return e.contains(f); })&&f.matches(':focus-visible')) return 'focus'; if(matchMedia('(hover:hover)').matches&&T.some(function(e){ return e.matches(':hover'); })) return 'hover'; }catch(e){} return ''; }
function ovShow(){ ov.last=Date.now(); if(ov.hid){ ov.hid=false; root.classList.add('ov-wake'); root.classList.remove('ov-idle'); clearTimeout(ov.wt); ov.wt=setTimeout(function(){ root.classList.remove('ov-wake'); },ovWake()); } ovArm(ovMs()); }
function ovArm(ms){ clearTimeout(ov.t); if(isFinite(ms)) ov.t=setTimeout(ovCheck,Math.max(30,ms)); }
function ovCheck(){ if(ovWhy()){ ov.last=Date.now(); ovArm(400); return; } var left=ov.last+ovMs()-Date.now(); if(left>15){ ovArm(left); return; } ov.hid=true; clearTimeout(ov.wt); root.classList.toggle('ov-pill',!has('ux-fs')&&overMap($('#tgPill'))&&!$('#tgPill').classList.contains('tg-bottom')); root.classList.remove('ov-wake'); root.classList.add('ov-idle'); }
function ovSync(){ if(ov.hid&&/^(paused|panel|focus|guide)$/.test(ovWhy())) ovShow(); }   /* 숨은 사이에 멈추거나 패널이 열리면 바로 보인다 */
function ovInit(){ root.classList.add('ov-on'); var o={capture:true,passive:true};
  addEventListener('pointerdown',function(e){ if(!e.isTrusted) return; ov.down={id:e.pointerId,x:e.clientX,y:e.clientY,mv:false}; },o);
  addEventListener('pointermove',function(e){ if(!e.isTrusted) return; var d=ov.down; if(d&&d.id===e.pointerId&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>8) d.mv=true;
    /* 화면이 바뀔 때 브라우저가 같은 자리로 보내는 가짜 이동은 무시한다 */
    if(e.pointerType!=='mouse'||d) return; var far=Math.abs(e.clientX-ov.mx)+Math.abs(e.clientY-ov.my), first=ov.mx<0; if(!first&&far<3) return; ov.mx=e.clientX; ov.my=e.clientY; if(!first) ovShow(); },o);
  function up(e){ var d=ov.down; if(!e.isTrusted||!d||d.id!==e.pointerId) return; ov.down=null; if(ov.hid&&(d.mv||e.type==='pointercancel')) return; ovShow(); }
  addEventListener('pointerup',up,o); addEventListener('pointercancel',up,o);
  addEventListener('wheel',function(e){ if(e.isTrusted&&!ov.hid) ovShow(); },o);
  addEventListener('keydown',function(e){ if(e.isTrusted) ovShow(); },o);
  addEventListener('blur',function(){ ov.down=null; }); addEventListener('usannote:hud-config',ovShow); ovShow(); }
window.USAN_OV={why:ovWhy,show:ovShow,hidden:function(){ return ov.hid; }};

/* ═ ⑥ 모드 버튼 ═  눌렀는데 0.15초 안에 바뀌지 않으면 직접 바꾼다(학습 모드는 새로 읽어야 바뀐다) */
var MODES=['watch','explore','study'], TK='usannote_mode_tip', mt=null, mT=0, mN=0, want=0;
/* 누른 아이콘 바로 아래 '모드 이름 · 한 줄 설명'. 화면에 그려진 때부터 1.8초 뒤 사라진다. 새로 읽는 전환(학습)은 새 화면에서 이어 보여 준다 */
function modeTip(k){ var L=[$('#mvHdrModes'),$('#mvTabs')].filter(shown)[0], b=L&&($('[data-m="'+k+'"],[data-k="'+k+'"]',L)||$$('button',L)[MODES.indexOf(k)]); if(!b||!TX[k]) return false;
  if(!mt){ mt=doc.createElement('div'); mt.id='modeTip'; mt.setAttribute('aria-hidden','true'); mt.innerHTML='<i></i><b></b><span></span>'; doc.body.appendChild(mt); }
  var s=T(k), d=s.indexOf(' · '), my=++mN; $('b',mt).textContent=s.slice(0,d); $('span',mt).textContent=s.slice(d); mt.classList.add('on');
  function put(){ mt.style.left='0px'; var r=b.getBoundingClientRect(), w=mt.offsetWidth, c=r.left+r.width/2, x=clamp(c-w/2,8,Math.max(8,innerWidth-w-8)); mt.style.left=x.toFixed(1)+'px'; mt.style.top=(r.bottom+8).toFixed(1)+'px'; $('i',mt).style.left=clamp(c-x,12,w-12).toFixed(1)+'px'; }
  function off(ms){ clearTimeout(mT); mT=setTimeout(function(){ mt.classList.remove('on'); },ms); }
  /* 모드 전환이 무거운 기기에서도 설명이 짧아지지 않게 첫 그리기 뒤부터 잰다. 화면이 가려져 그리지 못하면 예비 타이머가 닫는다 */
  put(); off(4000); requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(my===mN){ put(); off(1800); } }); }); return true; }
function tipAgain(){ var k=null, n=0; try{ k=sessionStorage.getItem(TK); sessionStorage.removeItem(TK); }catch(e){} if(k) (function w(){ if(!modeTip(k)&&n++<40) setTimeout(w,80); })(); }
doc.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('#mvHdrModes button,#mvTabs button'); if(!b) return; var k=b.getAttribute('data-m')||b.getAttribute('data-k'); if(MODES.indexOf(k)<0) k=MODES[$$('button',b.parentNode).indexOf(b)]; if(!k) return; modeTip(k); try{ if((k==='study')!==has('mv-sc')) sessionStorage.setItem(TK,k); }catch(x){}
  var my=++want; setTimeout(function(){ if(my!==want) return; var st=has('mv-sc'), ok=st?k==='study':has('mv2')&&has('mv-'+k); if(ok) return; if(!st&&k!=='study'&&window.MV2&&MV2.mode&&has('mv2')){ try{ MV2.mode(k); if(has('mv-'+k)) return; }catch(x){} } try{ localStorage.setItem('usannote_mv2_mode_v1',k); }catch(x){} USAN_RELOAD(k); },150); },true);

/* ═ ⑦ 첫 화면 ═ */
/* 학습 모드는 화면 구조가 달라 새로 읽어야 한다. 빈 화면이 보이지 않게 첫 화면(제목·재생 바)을 먼저 덮고, 보던 지도 그림을 다음 화면에 넘긴다 */
var going=0;
window.USAN_RELOAD=function(k){ if(going) return; going=1; var b=$('#usBoot'), u='';
  try{ var c=$('#globeCanvas'); if(c&&c.width>8&&has('globe-on')){ var w=Math.min(720,c.width), d=doc.createElement('canvas'); d.width=w; d.height=Math.max(1,Math.round(c.height*w/c.width)); d.getContext('2d').drawImage(c,0,0,d.width,d.height); u=d.toDataURL('image/jpeg',.6); } }catch(e){}
  try{ sessionStorage.setItem('usannote_veil',JSON.stringify({t:Date.now(),img:u})); }catch(e){}
  if(b){ try{ b.setAttribute('data-mode',k||'watch'); $('p',b).textContent=T('veil'); $('b',b).textContent=($('#pageTitle')||{}).textContent||''; if(u) $('.ub-map',b).style.backgroundImage='url('+u+')'; }catch(e){} root.classList.add('us-boot'); }
  var n=0; function go(){ if(n++) return; try{ location.reload(); }catch(e){} } requestAnimationFrame(function(){ requestAnimationFrame(go); }); setTimeout(go,300); };
function reveal(){ if(!has('us-boot')) return; var t0=performance.now(); (function w(){ var ui=has('mv-ready')||has('mv-sc-ready')||!(has('mv2')||has('mv-sc')), t=performance.now()-t0, G=window.EXPLORATION_GLOBE, map=has('globe-on')?!!(G&&G.state&&G.state().renderCount>1):t>900||!!(G&&G.mode&&G.mode()==='2d'&&t>250); if((ui&&(map||t>3500))||t>9000){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ root.classList.remove('us-boot'); safe(tipAgain); }); }); return; } setTimeout(w,40); })(); }

function all(){ safe(run); safe(header); safe(fxSync); safe(badge); safe(caption); safe(capsule); safe(draw); safe(ovSync); }
var q=0; function soon(){ if(!q) q=requestAnimationFrame(function(){ q=0; all(); }); }
function start(){ safe(reveal); safe(ovInit); var n=0; (function w(){ if(window.ROME&&!tl.g) safe(tlInit); var s=siege(); if(s&&!fx.list.some(function(o){ return o.scene===s.scene; })) USAN_FX.add({scene:s.scene,get:function(){ return s.state().q; },set:function(v){ s.quality(v); },words:s.words}); if((!tl.g||!s)&&n++<400) setTimeout(w,25); else soon(); })();
  doc.addEventListener('siege:state',function(){ safe(draw); safe(badge); safe(caption); var o=fxNow(); if(o&&fx.el&&(fx.el.getAttribute('data-q')!==o.get())){ fx.el.setAttribute('data-q',o.get()); fxSync(); } });
  ['exp:scene','rome:scene','mv2:cam'].forEach(function(t){ doc.addEventListener(t,function(){ if(t!=='mv2:cam'&&aScene!==cur()&&!playing()) aScene=-1; if(hold&&hold.i!==cur()) hold=null; soon(); }); });
  new MutationObserver(soon).observe(root,{attributes:true,attributeFilter:['class','lang']}); addEventListener('resize',function(){ soon(); setTimeout(soon,250); }); setInterval(function(){ if(!doc.hidden) all(); },500); }
if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',start); else start();
})();
