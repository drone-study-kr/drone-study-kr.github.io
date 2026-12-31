/* 우산노트 지도 9편 공용 — '시대의 흐름' 패널 + 터치 재생 유지 v1 (2026-12-31). 짝: era-panel.css
   ① 고정 ON/OFF   ② 손잡이로 끌기(Pointer Events)   ③ 8px 미만은 탭   ④ 겹침 0   ⑤ 위 칩 = 아래 장면 칩 = 재생 바, 번호 하나(USAN_ERA.active)
   ⑥ 지구본을 만져도 자동 재생·자동 카메라가 풀리지 않는다
   장면을 실제로 바꾸는 일은 원래 코드(칩의 click → setScene)가 그대로 맡는다. 여기서는 화면 표시를 먼저 맞추고 그 click 을 부른다 */
(function(){
'use strict';
var doc=document, root=doc.documentElement, KEY='usannote_era_panel_v1', TAP=8, MINW=300, CHIPS='#flow .f,#steps .step,#scenePick button';
var LI=['ko','en','ja','zh-TW','zh-CN'];
var TX={ pin:['고정','Pin','固定','固定','固定'],
  on:['고정 켜짐. 패널이 자동으로 숨지 않습니다','Pinned. The panel does not hide by itself','固定オン。パネルは自動で隠れません','已固定，面板不會自動隱藏','已固定，面板不会自动隐藏'],
  off:['고정 꺼짐. 패널도 다른 버튼과 함께 숨습니다','Not pinned. The panel hides with the other controls','固定オフ。パネルもほかのボタンと一緒に隠れます','未固定，面板會與其他按鈕一起隱藏','未固定，面板会与其他按钮一起隐藏'] };
function T(k){ return TX[k][Math.max(0,LI.indexOf(root.getAttribute('lang')||'ko'))]; }
function id(s){ return doc.getElementById(s); }
function has(c){ return root.classList.contains(c); }
function cls(c,on){ if(has(c)!==!!on) root.classList.toggle(c,!!on); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function all(s,e){ return Array.prototype.slice.call((e||doc).querySelectorAll(s)); }
function cur(){ return window.ROME&&ROME.cur?Math.max(0,ROME.cur()):0; }
var P,TOP,FLOW,SLOT,cfg={pin:false,box:{}};
try{ var sv=JSON.parse(localStorage.getItem(KEY)||'null'); if(sv&&typeof sv==='object'){ cfg.pin=!!sv.pin; cfg.box=sv.box&&typeof sv.box==='object'?sv.box:{}; } }catch(e){}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(cfg)); }catch(e){} }

/* ═ 좌표 ═  [가로폰] 전체화면은 화면을 90° 돌려 그린다. 그 안의 좌표로 바꿔 쓴다 */
function land(){ return has('ux-fs')&&has('ux-land'); }
function ccw(){ return has('land-ccw'); }
function W(){ return land()?innerHeight:innerWidth; }
function H(){ return land()?innerWidth:innerHeight; }
function pt(e){ return !land()?{x:e.clientX,y:e.clientY}:ccw()?{x:innerHeight-e.clientY,y:e.clientX}:{x:e.clientY,y:innerWidth-e.clientX}; }
function box(el){ var r=el.getBoundingClientRect(); if(!land()) return {x:r.left,y:r.top,w:r.width,h:r.height}; return ccw()?{x:innerHeight-r.bottom,y:r.left,w:r.height,h:r.width}:{x:r.top,y:innerWidth-r.right,w:r.height,h:r.width}; }
function lim(){ var l=4,t=4,r=W()-4,b=H()-4,h=doc.querySelector('.top'),f=id('gvFooter'),q;
  if(!has('ux-fs')&&h&&h.getClientRects().length){ q=box(h); if(q.h>4&&q.y+q.h<H()*.4) t=Math.max(t,Math.round(q.y+q.h+4)); }
  var c=doc.querySelector('.usn-cap'); if(c&&!c.classList.contains('gone')&&!c.classList.contains('in-top')&&c.getClientRects().length){ q=box(c); if(q.h>4&&q.y+q.h<H()*.4) t=Math.max(t,Math.round(q.y+q.h+4)); }   /* 공용 셸의 캡슐 아래로 */
  if(f&&f.getClientRects().length){ q=box(f); if(q.h>4&&q.y>H()*.4&&q.y<H()) b=Math.min(b,Math.round(q.y-4)); }
  return {l:l,t:t,r:r,b:b}; }
/* 화면 모양마다 자리를 따로 기억한다 */
function sig(){ return (W()>=960&&H()>520?'w':W()>H()?'l':'p')+(has('ux-fs')?'f':''); }
function rowMode(){ return W()>H()&&H()<=520; }
function shown(){ return !!P&&P.getClientRects().length>0; }
function active(){ return !has('mv2'); }   /* 패널이 있는 화면(학습 · 학습의 전체화면). 감상·탐험은 장면 띠만 쓴다 */

/* ═ ② 자리 ═ */
/* b 는 사용자가 놓은 자리(그대로 보관), 돌려주는 값은 지금 화면 안으로 맞춘 자리. 화면이 잠깐 좁아져도 놓은 자리를 잃지 않는다 */
function put(b){ var L=lim(), mh=Math.max(60,L.b-L.t), o={}; root.style.setProperty('--ep-mh',mh+'px');
  o.w=clamp(b.w||374,Math.min(MINW,L.r-L.l),L.r-L.l); root.style.setProperty('--ep-w',Math.round(o.w)+'px');
  root.style.setProperty('--ep-h',b.h&&!has('ep-row')?Math.round(Math.min(b.h,mh))+'px':'0px'); cls('ep-tall',!!b.h&&!has('ep-row'));
  var h=P.offsetHeight||40; o.x=Math.round(clamp(b.x,L.l,Math.max(L.l,L.r-o.w))); o.y=Math.round(clamp(b.y,L.t,Math.max(L.t,L.b-h)));
  root.style.setProperty('--ep-x',o.x+'px'); root.style.setProperty('--ep-y',o.y+'px'); return o; }
function fix(b){ var o=put(b); b.x=o.x; b.y=o.y; b.w=o.w; }
function apply(){ if(!P||drag) return; var on=active(), b=on?cfg.box[sig()]:null; cls('ep-on',on); cls('ep-row',on&&rowMode()); cls('ep-float',!!b); cls('ep-slot',on&&!b&&!has('ep-row')&&P.classList.contains('tl-open')&&!has('ux-fs')&&W()<960); if(b){ unfit(); if(shown()) put(b); } else fit(); }
function home(){ delete cfg.box[sig()]; save(); apply(); }
/* ═ ④ 기본 자리 ═  맨 위로 올린 화면에서 아래 버튼 줄([연표] 등)에 걸리면: 1 요약 줄을 접고 → 2 범례 줄을 접고 → 3 그래도 모자라면 지도를 모자란 만큼만 낮춘다 */
function unfit(){ ['ep-fit1','ep-fit2','ep-fit3'].forEach(function(c){ cls(c,false); }); }
function fit(){ var f=id('gvFooter'), m=id('mapbox'); unfit(); if(!active()||!shown()||!f||has('ux-fs')||has('ep-row')||W()>=960) return;
  function over(){ var a=doc.querySelector('.app'), y=window.scrollY+(a?a.scrollTop:0); return P.getBoundingClientRect().bottom+y+2-f.getBoundingClientRect().top; }
  if(over()<=0) return; cls('ep-fit1',true); if(over()<=0) return; cls('ep-fit2',true); var o=over(); if(o<=0||!m||m.getBoundingClientRect().top>P.getBoundingClientRect().top) return;
  root.style.setProperty('--ep-map',Math.max(200,Math.floor(m.offsetHeight-o))+'px'); cls('ep-fit3',true); }

/* ═ ⑤ 번호 하나 ═ */
var now=-1, hold=0;   /* hold: 끄는 동안에는 뒤늦게 오는 장면 신호가 손가락보다 앞서지 못한다 */
function mark(){ [['#flow .f','data-fi'],['#steps .step','data-era'],['#scenePick button','data-i']].forEach(function(q){ all(q[0]).forEach(function(b){ var on=+b.getAttribute(q[1])===now; if(b.classList.contains('ep-cur')!==on) b.classList.toggle('ep-cur',on); }); }); }
function center(el,box,smooth){ if(!el||!box||box.scrollWidth<=box.clientWidth+1) return; var a=el.getBoundingClientRect(), b=box.getBoundingClientRect(), d=land()?(a.top+a.height/2)-(b.top+b.height/2):(a.left+a.width/2)-(b.left+b.width/2); if(land()&&ccw()) d=-d;
  if(Math.abs(d)>3) scrollRaw.call(box,{left:box.scrollLeft+d,behavior:smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'auto'}); }
var scrollRaw=Element.prototype.scrollTo;
function set(i,from){ i=+i; if(!(i>=0)||i===now) return; now=i; mark(); eraKnob(i); if(from!=='bar'&&from!=='scene'&&window.USAN_TL) USAN_TL.jump(i); var s=from==='chip'&&!busy();
  if(from!=='scene'||!s){ center(doc.querySelector('#flow .f[data-fi="'+i+'"]'),FLOW,s); center(doc.querySelector('#steps .step[data-era="'+i+'"]'),id('steps'),s); } }
function busy(){ return has('ep-busy')||has('tl-drag'); }
function eraKnob(i){ var k=doc.querySelector('.hyb-era-knob'), b=id('uxEraBar'); if(!k||!b||!era) return; var n=all('#flow .f').length||1; k.style.left=((era.r!=null?era.r:i/n)*b.offsetWidth+b.offsetLeft).toFixed(1)+'px'; }
function sceneClick(i){ if(i===cur()) return; var c=doc.querySelector('#flow .f[data-fi="'+i+'"]')||doc.querySelector('#steps .step[data-era="'+i+'"]'); if(c) c.click(); }
function onScene(){ if(hold||era||has('tl-drag')) return; set(cur(),'scene'); mark(); }
window.USAN_ERA={ set:set, get active(){ return now; }, get pinned(){ return cfg.pin; }, state:function(){ return {active:now,pin:cfg.pin,float:has('ep-float'),box:cfg.box[sig()]||null,lim:lim(),sig:sig(),row:has('ep-row')}; } };
/* 원래 코드가 부르는 부드러운 스크롤도 끄는 동안에는 바로 옮긴다 */
function calm(el){ if(!el) return; el.scrollTo=function(o){ if(o&&typeof o==='object'&&busy()) o={left:o.left,top:o.top,behavior:'auto'}; return scrollRaw.apply(this,o&&typeof o==='object'?[o]:arguments); };
  var iv=Element.prototype.scrollIntoView; all('.f,.step',el).forEach(function(c){ c.scrollIntoView=function(o){ if(o&&typeof o==='object'&&busy()) o={inline:o.inline,block:o.block,behavior:'auto'}; return iv.call(this,o); }; }); }

/* ═ 끌기 · 크기 · 탭 · 시대 막대 ═  window 캡처에서 먼저 받아, 같은 자리에 걸린 옛 끌기 코드와 겹쳐 움직이지 않게 한다 */
var drag=null, chip=null, era=null, lastTap=0, quiet=0;
function stop(e){ e.preventDefault(); e.stopImmediatePropagation(); }
function down(e){ if(e.pointerType==='mouse'&&e.button!==0) return; var t=e.target; if(!t||!t.closest||!P) return;
  if(drag||era){ if(P.contains(t)) stop(e); return; }
  var c=t.closest(CHIPS); if(c){ var q=pt(e); chip={id:e.pointerId,x:q.x,y:q.y,el:c,far:false}; return; }
  if(!active()||has('hyb-lock')) { if(!t.closest('#hybEraWrap')) return; }
  if(t.closest('#hybEraWrap')){ stop(e); var w=id('hybEraWrap'); era={id:e.pointerId,el:w,i:cur(),r:null,t:0}; cls('ep-busy',true); try{ w.setPointerCapture(e.pointerId); }catch(x){} eraMove(e); return; }
  var rs=t.closest('#timelinePanel > .hyb-rs'), hd=t.closest('#timelinePanel .tl-top'); if(!rs&&(!hd||t.closest('button,input,a,select,label'))) return;
  stop(e); var o=pt(e), b=box(P), el=rs||TOP; drag={id:e.pointerId,el:el,rs:!!rs,sx:o.x,sy:o.y,x:b.x,y:b.y,w:b.w,h:b.h,dx:0,dy:0,go:false,L:lim(),raf:0}; try{ el.setPointerCapture(e.pointerId); }catch(x){} }
/* 다른 버튼이 숨은 동안 끌기 시작해도 패널이 함께 숨지 않게 5초를 다시 잰다 */
function wake(){ try{ if(window.USAN_OV) USAN_OV.show(); }catch(e){} }
function begin(){ var d=drag, k=sig(), b=cfg.box[k]; d.go=true; wake(); cls('ep-busy',true); cls('ep-drag',true); cls('ep-slot',false);
  if(!b){ var w=has('ep-row')?Math.min(d.w,470):Math.min(d.w,430); b=cfg.box[k]={x:d.x,y:d.y,w:w}; if(!d.rs) d.x=clamp(d.x,d.sx-w+40,d.sx); cls('ep-float',true); }
  b.x=d.x; b.y=d.y; fix(b); d.x=b.x; d.y=b.y; d.w=b.w; d.h=P.offsetHeight; d.b=b;
  if(d.rs){ var h0=b.h; b.h=0; put(b); d.min=P.offsetHeight; b.h=h0; } }
function frame(){ var d=drag; if(!d) return; d.raf=0; var L=d.L, b=d.b;
  if(d.rs){ b.w=clamp(d.w+d.dx,MINW,L.r-b.x); var h=clamp(d.h+d.dy,d.min,Math.max(d.min,L.b-b.y)); b.h=h>d.min+6?h:0; put(b); return; }
  /* 끄는 동안에는 합성만 하는 transform 으로 옮기고, 놓을 때 한 번 좌표로 바꾼다 */
  b.x=clamp(d.x+d.dx,L.l,Math.max(L.l,L.r-d.w)); b.y=clamp(d.y+d.dy,L.t,Math.max(L.t,L.b-d.h)); P.style.setProperty('transform','translate3d('+(b.x-d.x).toFixed(1)+'px,'+(b.y-d.y).toFixed(1)+'px,0)','important'); }
function move(e){ var o;
  if(chip&&e.pointerId===chip.id){ o=pt(e); if(Math.hypot(o.x-chip.x,o.y-chip.y)>=TAP) chip.far=true; return; }
  if(era&&e.pointerId===era.id){ stop(e); eraMove(e); return; }
  var d=drag; if(!d||e.pointerId!==d.id) return; stop(e); o=pt(e); d.dx=o.x-d.sx; d.dy=o.y-d.sy; if(!d.go){ if(Math.hypot(d.dx,d.dy)<TAP) return; begin(); } if(!d.raf) d.raf=requestAnimationFrame(frame); }
function up(e){ var c=chip;
  if(c&&e.pointerId===c.id){ chip=null; if(e.type==='pointerup'&&!c.far) tap(c.el); return; }
  if(era&&e.pointerId===era.id){ stop(e); if(e.type==='pointerup') eraMove(e); var w=era, i=w.i; clearTimeout(w.t); era=null; cls('ep-busy',false); try{ w.el.releasePointerCapture(e.pointerId); }catch(x){} sceneClick(i); after(); return; }
  var d=drag; if(!d||e.pointerId!==d.id) return; stop(e); if(d.raf) cancelAnimationFrame(d.raf);
  if(d.go){ frame(); P.style.removeProperty('transform'); quiet=Date.now()+350; }
  drag=null; try{ d.el.releasePointerCapture(e.pointerId); }catch(x){}
  if(d.go){ wake(); unfit(); cls('ep-drag',false); fix(d.b); cfg.box[sig()]=d.b; save(); cls('ep-busy',false); try{ window.dispatchEvent(new Event('resize')); }catch(x){} }
  else if(!d.rs&&e.type==='pointerup'){ var t=Date.now(); if(t-lastTap<330){ lastTap=0; var r=id('tlReset'); if(r) r.click(); else home(); } else lastTap=t; } }
/* ═ ③ 탭 ═  테두리를 먼저 그리고(같은 프레임), 무거운 장면 전환은 그다음에 한다. 뒤따라오는 브라우저 click 은 한 번만 막는다 */
function tap(el){ var i=+(el.getAttribute('data-fi')||el.getAttribute('data-era')||el.getAttribute('data-i')); hold++; quiet=Date.now()+500; set(i,'chip');
  requestAnimationFrame(function(){ setTimeout(function(){ try{ el.click(); }finally{ hold--; } after(); },0); }); }
function after(){ setTimeout(onScene,60); setTimeout(onScene,420); }
function click(e){ if(!e.isTrusted||Date.now()>quiet||!e.target.closest) return; if(e.detail!==0&&e.target.closest(CHIPS+',#timelinePanel .tl-top')&&!e.target.closest('.tl-top button')){ e.preventDefault(); e.stopImmediatePropagation(); } }
/* 패널 안 4색 막대: 번호는 바로, 장면은 잠깐 머물 때 옮긴다(아래 재생 바와 같은 규칙) */
function eraMove(e){ var b=id('uxEraBar'), r=b.getBoundingClientRect(), k=land()?(e.clientY-r.top)/Math.max(1,r.height):(e.clientX-r.left)/Math.max(1,r.width), n=all('#flow .f').length||1; if(land()&&ccw()) k=1-k; k=clamp(k,0,.9999); era.r=k; var i=Math.floor(k*n); if(i!==era.i||now!==i){ era.i=i; set(i,'era'); clearTimeout(era.t); era.t=setTimeout(function(){ if(era) sceneClick(era.i); },130); } eraKnob(i); }

/* ═ ① 고정 ═ */
var pin; function pinSync(){ cls('ep-pin',cfg.pin); if(!pin) return; var s=T('pin')+' '+(cfg.pin?'ON':'OFF'), a=T(cfg.pin?'on':'off'); if(pin.textContent!==s) pin.textContent=s; pin.setAttribute('aria-checked',cfg.pin?'true':'false'); pin.setAttribute('aria-label',a); pin.title=a; }
function pinBuild(){ pin=doc.createElement('button'); pin.type='button'; pin.id='epPin'; pin.setAttribute('role','switch'); pin.addEventListener('click',function(e){ e.stopPropagation(); cfg.pin=!cfg.pin; save(); pinSync(); }); var l=id('tlLbl'); TOP.insertBefore(pin,l?l.nextSibling:TOP.firstChild); pinSync(); }

/* ═ ⑥ 지구본을 만져도 자동 재생 유지 ═
   재생은 손대지 않는다. 손으로 돌리는 동안만 카메라가 비켜 있다가, 손을 떼고 3초가 지나면 다시 따라간다.
   [자동 카메라] 버튼으로 직접 끈 것은 그대로 둔다. 탐험 모드는 원래대로 손이 우선이다 */
var BACK=3000, keep={free:false,down:{},t:0};
function v2(){ var g=window.EXPLORATION_GLOBE; return g&&g.v2&&g.v2.follow?g.v2:null; }
function siege(){ var s=window.SIEGE1453; return s&&s.state&&s.scene===cur()?s:null; }
function playing(){ var a=id('docentAudio'), s=siege(), d=window.USAN_DGATE&&USAN_DGATE.state?USAN_DGATE.state():null, c=window.USAN_CHAIN; return !!((a&&!a.paused&&!a.ended)||(s&&s.state().playing)||(d&&d.playing)||(c&&c.active&&c.active())); }
function camSync(){ try{ doc.dispatchEvent(new CustomEvent('mv2:cam')); }catch(e){} }
function back(){ clearTimeout(keep.t); if(!keep.free) return; keep.t=setTimeout(function(){ if(!keep.free) return; if(has('mv-explore')){ keep.free=false; return; } if(Object.keys(keep.down).length||!playing()){ back(); return; } var v=v2(); keep.free=false; if(v) v.follow(); },BACK); }
function touched(){ if(has('mv-explore')||keep.free) return; keep.free=true; back(); camSync(); }
window.USAN_KEEP={ held:function(){ return keep.free; }, drop:function(){ keep.free=false; clearTimeout(keep.t); }, playing:playing };
function globe(t){ return !!(t&&t.closest&&t.closest('#globeLayer,#map')&&!t.closest('button,a,input')); }
function keepInit(){ doc.addEventListener('mv2:user',function(){ if(!keep.free) setTimeout(touched,0); });
  addEventListener('pointerdown',function(e){ if(e.isTrusted&&globe(e.target)) keep.down[e.pointerId]=[e.clientX,e.clientY]; },true);
  addEventListener('pointermove',function(e){ var d=keep.down[e.pointerId]; if(d&&siege()&&!keep.free&&Math.hypot(e.clientX-d[0],e.clientY-d[1])>7) touched(); },{capture:true,passive:true});
  ['pointerup','pointercancel'].forEach(function(t){ addEventListener(t,function(e){ if(keep.down[e.pointerId]){ delete keep.down[e.pointerId]; back(); } },true); });
  addEventListener('blur',function(){ keep.down={}; }); addEventListener('wheel',function(e){ if(globe(e.target)) back(); },{capture:true,passive:true});
  /* 만진 직후 [자동 카메라 ON]을 누르면 '끄기'로 받는다 */
  doc.addEventListener('click',function(e){ if(!keep.free||!e.target.closest||!e.target.closest('#mvAuto')) return; keep.free=false; clearTimeout(keep.t); var v=v2(); if(v&&v.free()){ e.preventDefault(); e.stopImmediatePropagation(); camSync(); } },true); }

/* ═ 시작 ═ */
var q=0; function soon(){ if(!q) q=requestAnimationFrame(function(){ q=0; apply(); }); }
function start(){ P=id('timelinePanel'); SLOT=id('tlSpacer'); FLOW=id('flow'); TOP=P.querySelector('.tl-top');
  pinBuild(); keepInit(); calm(FLOW); calm(id('steps'));
  /* 예전에 떼어 놓은 자리는 한 번 물려받는다 */
  if(has('tl-float')&&!cfg.box.p&&W()<H()){ try{ var o=JSON.parse(localStorage.getItem('usannote_pos_timeline_v1')||'null'); if(o&&isFinite(o.left)&&isFinite(o.top)) cfg.box.p={x:o.left,y:o.top,w:Math.min(430,W()-16)}; }catch(e){} }
  addEventListener('pointerdown',down,{capture:true,passive:false}); addEventListener('pointermove',move,{capture:true,passive:false}); ['pointerup','pointercancel'].forEach(function(t){ addEventListener(t,up,true); }); addEventListener('click',click,true);
  var r=id('tlReset'); if(r) r.addEventListener('click',home);
  var rp=window.__romeResetPanels; if(rp) window.__romeResetPanels=function(){ cfg.box={}; save(); var x=rp.apply(this,arguments); apply(); return x; };
  ['exp:scene','rome:scene'].forEach(function(t){ doc.addEventListener(t,function(){ onScene(); soon(); }); });
  addEventListener('resize',function(){ soon(); setTimeout(soon,320); }); addEventListener('orientationchange',function(){ setTimeout(soon,250); });
  var sg=''; new MutationObserver(function(){ var s=[has('ux-fs'),has('ux-land'),has('mv2'),has('ux-tl-on'),has('tl-float'),has('gv-tl-chip'),has('gv-tl-edge'),root.getAttribute('lang')].join(); if(s===sg) return; sg=s; pinSync(); soon(); setTimeout(soon,350); }).observe(root,{attributes:true,attributeFilter:['class','lang']});
  var op=P.classList.contains('tl-open'); new MutationObserver(function(){ var o=P.classList.contains('tl-open'); if(o!==op){ op=o; soon(); } }).observe(P,{attributes:true,attributeFilter:['class']});
  if(window.ResizeObserver){ var ro=new ResizeObserver(soon), f=id('gvFooter'); if(f) ro.observe(f); ['mapbox','legend','steps'].forEach(function(k){ var e=id(k); if(e) ro.observe(e); }); }
  if(doc.fonts&&doc.fonts.ready) doc.fonts.ready.then(soon);
  var n=0; (function icon(){ var h=P.querySelector(':scope > .hyb-rs'); if(h){ h.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 9v9H9"/></svg>'; apply(); } else if(n++<60) setTimeout(icon,150); })();
  set(cur(),'scene'); mark(); apply(); [300,900,2000].forEach(function(t){ setTimeout(soon,t); }); }
var tries=0; (function wait(){ var p=id('timelinePanel'); if(p&&id('tlSpacer')&&id('flow')&&p.querySelector('.tl-top')&&window.ROME&&ROME.cur&&id('tlReset')&&doc.querySelector('#flow .f')&&(has('mv2')||has('mv-sc'))){ try{ start(); }catch(e){ if(window.console) console.warn('[era-panel]',e); } } else if(tries++<400) setTimeout(wait,50); })();
})();
