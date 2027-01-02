/* 우산노트 · usn-window.js v1.0 (2027-01-02 시범) — 모든 창과 3D 영상 · 플레이어가 함께 쓰는 조절 단추 (규격 S42)

   창(해설 · 유물 · 인물 · 지도 팝업 · 카드 · 목록)
     왼쪽 아래  [− ↺ +] 크기  ·  [☀] 명도(누르면 옆에 막대, 숫자를 누르면 100%)
     오른쪽 위  [_] 최소화  ·  [×] 닫기(원래 것)
     최소화     창은 [↺ 제목] 탭 하나로 수납된다. 탭을 누르면 있던 자리와 크기, 읽던 곳 그대로 돌아온다
                수납한 창은 뒤로 가기(S23)에서 세지 않는다. 같은 창이 다시 열리면 탭은 저절로 사라진다
   무대(지도 · 3D · 영상)
     왼쪽 아래  [− ↺ +] 보이는 크기  ·  [☀] 명도  ·  [_] 이 묶음을 [↺] 한 칸으로 수납
                크기는 그 편이 이미 가진 확대 기능을 대신 부른다. 무대의 상자 크기는 바꾸지 않는다
   지키는 것
     S28  왼쪽 아래에는 조작 단추만 둔다. 우산 · usannote.com · 워터마크는 여기에 그리지 않는다. 서명은 오른쪽 아래 그 자리에 두고, 창이 서명을 덮지 않는다
     S35  재생을 멈추거나 되감지 않는다. 엔진에 크기를 다시 재라고 시키지 않는다
     S17 · S34  원래 있던 [− ↺ +]는 새로 만들지 않고 그 단추를 왼쪽 아래로 옮겨 담는다. 범위와 저장값은 원래 것 그대로다
     S23  방문 기록은 만지지 않는다
     화면에 늘 보이는 것을 늘리지 않는 편(S40)에서는 그 편의 CSS 가 무대 묶음을 탐색일 때만 보인다
   저장   localStorage usannote_win_v1 = { b:{ win, stage } 명도 %, k:{ 창: 배율 }, f: 무대 묶음을 수납했으면 1 }

   붙이는 법(한 편씩 사람의 승인을 받아 붙이고, scripts/window_qa.py 의 PAGES 에 더한다)
     <script src="…/assets/shell/usn-window.js?v=1.0" defer></script>
     USN_WIN.add({ id, el, name:함수, before:닫기 단추, group:원래 [− ↺ +] 요소(없으면 새로 만든다), scale:함수, hide:함수, show:함수, changed:함수 })
     USN_WIN.stage({ sel:'명도를 줄 그림판의 CSS 선택자', less, home, more, state:함수 → { min, max, base } })
     유물 · 인물 팝업(assets/heritage/usn-heritage.js)과 위인 연표(assets/people/usn-people.js)는 여기서 저절로 붙인다
   자리   --usn-stg-l · --usn-stg-b(무대 묶음의 왼쪽 · 아래), --usn-tab-l · --usn-tab-b(탭). 그 편의 CSS 에서 정한다 */
(function(w,d){
'use strict';
if(w.USN_WIN||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var root=d.documentElement, KEY='usannote_win_v1', BMIN=75, BMAX=130, BSTEP=5, KMIN=.8, KMAX=1.6, KSTEP=.1;
var LG=['ko','en','ja','zh-tw','zh-cn'];
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LG.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={
 bar:['창 조절','Window controls','ウィンドウの調整','視窗調整','窗口调整'], stage:['화면 조절','View controls','画面の調整','畫面調整','画面调整'],
 less:['작게','Smaller','小さく','縮小','缩小'], more:['크게','Larger','大きく','放大','放大'], home:['크기 처음으로','Reset size','サイズを元に戻す','還原大小','还原大小'],
 lum:['명도','Brightness','明るさ','亮度','亮度'], lum0:['명도 처음으로','Reset brightness','明るさを元に戻す','還原亮度','还原亮度'],
 min:['최소화','Minimize','最小化','最小化','最小化'], back:['원래 자리로','Restore','元に戻す','還原視窗','还原窗口'], open:['화면 조절 펼치기','Show view controls','画面の調整を開く','展開畫面調整','展开画面调整'], fold:['화면 조절 접기','Hide view controls','画面の調整を閉じる','收合畫面調整','收起画面调整']
};
function T(k){ return TX[k][li()]; }
function $(s,e){ return (e||d).querySelector(s); }
function el(t,c){ var e=d.createElement(t); if(c) e.className=c; if(t==='button') e.type='button'; return e; }
var IC={ less:'<path d="M5 12h14"/>', home:'<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500v4h4"/>', more:'<path d="M5 12h14M12 5v14"/>', min:'<path d="M6 18h12"/>',
 lum:'<circle cx="12" cy="12" r="3.800"/><path d="M12 3v2.200M12 18.800V21M3 12h2.200M18.800 12H21M5.600 5.600l1.600 1.600M16.800 16.800l1.600 1.600M18.400 5.600l-1.600 1.600M7.200 16.800l-1.600 1.600"/>' };
function btn(k,fn){ var b=el('button','usn-win-b'); b.setAttribute('data-w',k); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[k]+'</svg>'; b.addEventListener('click',function(e){ e.stopPropagation(); fn(e); }); return b; }
function say(b,t){ if(b.getAttribute('aria-label')!==t){ b.setAttribute('aria-label',t); b.title=t; } }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }

/* ═ 저장 ═ */
var DB={}; try{ DB=JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){} if(!DB||typeof DB!=='object'||Array.isArray(DB)) DB={};
['b','k'].forEach(function(n){ if(!DB[n]||typeof DB[n]!=='object') DB[n]={}; });
function save(){ var o={}; ['b','k'].forEach(function(n){ if(Object.keys(DB[n]).length) o[n]=DB[n]; }); if(DB.f) o.f=1; try{ if(Object.keys(o).length) localStorage.setItem(KEY,JSON.stringify(o)); else localStorage.removeItem(KEY); }catch(e){} }
function lum(n,v){ if(v===undefined){ v=+DB.b[n]; return v>=BMIN&&v<=BMAX?v:100; } v=clamp(Math.round(v),BMIN,BMAX); if(v===100) delete DB.b[n]; else DB.b[n]=v; save(); light(); return v; }
/* 100% 일 때는 filter 를 아예 두지 않는다: 그리는 값이 늘지 않는다 */
function light(){ ['win','stage'].forEach(function(n){ var v=lum(n); root.classList.toggle('usn-lit-'+n,v!==100); if(v!==100) root.style.setProperty('--usn-lum-'+n,(v/100).toFixed(2)); else root.style.removeProperty('--usn-lum-'+n); }); paint(); }
function kOf(id){ var k=+DB.k[id]; return k>=KMIN&&k<=KMAX?k:1; }

/* ═ 모양 ═  :not(#_#_#_) 는 편마다 있는 button{…} · all:unset 보다 앞서게 하는 무게다 */
var css=el('style'); css.id='usn-window-css'; css.textContent=
'.usn-win-b:not(#_#_#_){all:unset;position:relative;display:grid;place-items:center;flex:none;box-sizing:border-box;width:44px;height:44px;margin:0;padding:0;border-radius:10px;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
'.usn-win-b:not(#_#_#_)[hidden]{display:none}.usn-win-b:not(#_#_#_) svg{display:block;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}'+
'.usn-win-b:not(#_#_#_):disabled{opacity:.35;cursor:default}.usn-win-b:not(#_#_#_):active{opacity:.78}.usn-win-b:not(#_#_#_):focus-visible{outline:2px solid var(--usn-accent,#E6CC92);outline-offset:-3px}.usn-win-b:not(#_#_#_)[aria-pressed="true"]{color:var(--usn-win-on,var(--usn-accent,#F1D9A0))}'+
'@media(hover:hover){.usn-win-b:not(#_#_#_):not(:disabled):hover{color:var(--usn-win-on,var(--usn-accent,#F1D9A0))}}'+
/* 창의 왼쪽 아래 줄 */
'.usn-win-f:not(#_#_){display:flex;align-items:center;flex:none;box-sizing:border-box;width:100%;height:45px;margin:0;padding:0 6px;border:0;border-top:1px solid var(--usn-win-ln,rgba(173,183,197,.2));background:none;letter-spacing:0;color:inherit}'+
'.usn-win-g{display:flex;align-items:center;flex:none}'+
'.usn-win-l:not(#_#_){display:flex;align-items:center;flex:1 1 0;min-width:0;max-width:230px;margin:0 0 0 2px}.usn-win-l[hidden]:not(#_#_){display:none}'+
'.usn-win-l input:not(#_#_#_){-webkit-appearance:none;appearance:none;flex:1 1 0;min-width:0;width:0;height:44px;margin:0;padding:0;border:0;background:none;color:inherit;cursor:pointer;touch-action:none}'+
'.usn-win-l input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:currentColor;opacity:.55}.usn-win-l input::-moz-range-track{height:4px;border-radius:2px;background:currentColor;opacity:.55}'+
'.usn-win-l input::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:-7px;border:0;border-radius:50%;background:#F4EFE3;box-shadow:0 0 0 1px rgba(11,21,38,.5),0 1px 3px rgba(0,0,0,.4)}.usn-win-l input::-moz-range-thumb{width:18px;height:18px;border:0;border-radius:50%;background:#F4EFE3;box-shadow:0 0 0 1px rgba(11,21,38,.5)}'+
'.usn-win-l input:focus-visible{outline:2px solid var(--usn-accent,#E6CC92);outline-offset:-8px;border-radius:12px}'+
'.usn-win-l .usn-win-v:not(#_#_#_#_){width:46px;font:600 13px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;text-align:center}'+
'html.usn-lit-win .usn-win{filter:brightness(var(--usn-lum-win))}'+
/* 무대 묶음과 수납 탭 */
'#usnWin{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:9505;pointer-events:none;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;color:#EDE8DC;transition:opacity .35s ease}'+
'html.ux-land #usnWin{width:100vh;height:100vw;left:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw #usnWin{left:0;top:100vh;transform:rotate(-90deg)}'+
'#usnWin .usn-stg{position:absolute;left:var(--usn-stg-l,12px);bottom:var(--usn-stg-b,12px);display:flex;border-radius:12px;background:var(--usn-win-bg,rgba(11,21,38,.86));pointer-events:auto}'+
'#usnWin .usn-stg .usn-win-b:not(#_#_#_#_){width:clamp(34px,calc((100vw - 152px)/5),44px)}#usnWin .usn-stg .usn-win-l:not(#_#_#_){flex:none;width:calc(3*clamp(34px,calc((100vw - 152px)/5),44px));margin:0;padding-left:10px;box-sizing:border-box}#usnWin .usn-stg .usn-win-v:not(#_#_#_#_#_){width:42px}'+
'#usnWin .usn-tabs{position:absolute;left:var(--usn-tab-l,12px);right:var(--usn-tab-r,auto);top:var(--usn-tab-t,auto);bottom:var(--usn-tab-b,64px);display:flex;flex-direction:column;align-items:var(--usn-tab-a,flex-start);gap:6px}'+
'#usnWin .usn-tab:not(#_#_#_){display:flex;align-items:center;gap:7px;width:auto;max-width:200px;padding:0 14px 0 11px;border-radius:12px;background:var(--usn-win-bg,rgba(11,21,38,.92));font:600 14px/1.3 inherit;font-family:inherit;font-size:14px;font-weight:600;color:inherit;pointer-events:auto;animation:usn-tab .22s ease}'+
'#usnWin .usn-tab span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#usnWin .usn-tab svg{flex:none;width:17px;height:17px}@keyframes usn-tab{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'+
'html:is(.zen-hide,.usn-hide,.unh-idle,.ux-idle:not(.usn-zen)) #usnWin{opacity:0;visibility:hidden;transition:opacity .5s ease,visibility 0s .5s}html:is(.zen-open,.usn-lock,.usn-rec,.usn-hide-all,.us-boot,.usl) #usnWin{visibility:hidden}html:is(.zen-hide,.usn-hide,.unh-idle,.ux-idle:not(.usn-zen),.zen-open,.usn-lock,.usn-rec,.usn-hide-all,.us-boot,.usl) #usnWin *{visibility:hidden!important;pointer-events:none!important}'+
/* 유물 팝업: 폰과 낮은 화면에서 서명(S28 · H04)을 덮지 않게 그 위에 선다. 크게 하면 넓은 화면에서는 창도 함께 넓어진다 */
'html.usn-win-on #usnPop .usn-her.usn-her:not(.up){bottom:calc(var(--usn-ws,40px) + 8px)}html.usn-win-on #usnPop .usn-her.usn-her{width:min(calc(440px*max(1,var(--her-k,1))),calc(100% - 20px))}'+
'@media(max-height:520px){html.usn-win-on #usnPop .usn-her.usn-her.usn-her{bottom:calc(var(--usn-ws,40px) + 8px);width:min(calc(620px*max(1,var(--her-k,1))),calc(100% - 20px));max-height:calc(100% - var(--usn-ws,40px) - 16px)}#usnPop .usn-win-f .usn-win-g>button:not(#_#_#_){height:44px}}'+
'html.usn-win-on.ux-land #usnPop .usn-her.usn-her.usn-her{bottom:calc(var(--usn-ws,40px) + 8px);max-height:calc(100% - var(--usn-ws,40px) - 16px)}'+
/* 낮은 화면: 비어 있는 머리줄은 접고 [_][×]만 오른쪽 위에 남긴다 */
'@media(max-height:520px){#usnPop .usn-her.usn-win .usn-her-h{position:absolute;right:0;top:0;z-index:1;padding:4px;border:0}#usnPop .usn-her.usn-win .usn-her-n{padding-right:78px}}html.ux-land #usnPop .usn-her.usn-win .usn-her-h{position:absolute;right:0;top:0;z-index:1;padding:4px;border:0}html.ux-land #usnPop .usn-her.usn-win .usn-her-n{padding-right:78px}'+
'@media(min-width:1000px) and (min-height:521px){html.usn-win-on #usnPop .usn-her.usn-her.usn-her{bottom:auto;width:min(calc(420px*max(1,var(--her-k,1))),calc(100% - 56px));max-height:min(78%,calc(620px*max(1,var(--her-k,1))))}}'+
'html.usn-win-on .usn-pp-l{padding-bottom:calc(var(--usn-ws,40px) + 8px + env(safe-area-inset-bottom,0px))}html.usn-win-on .usn-pp-w{width:min(calc(720px*max(1,var(--usn-w-k,1))),100%)}.usn-pp-w .usn-pp-b>*{zoom:var(--usn-w-k,1)}'+
'@media(prefers-reduced-motion:reduce){#usnWin,#usnWin *{transition:none!important;animation:none!important}}@media print{#usnWin,.usn-win-f{display:none!important}}';
d.head.appendChild(css); root.classList.add('usn-win-on');
var R=el('div'); R.id='usnWin'; var tabs=el('div','usn-tabs'); R.appendChild(tabs); root.appendChild(R);
/* 단추를 만지는 손가락이 뒤의 지도 · 3D 로 새지 않게 한다 */
function shield(e){ ['pointerdown','pointerup','pointermove','mousedown','mouseup','touchstart','touchmove','touchend','wheel','click','dblclick'].forEach(function(n){ e.addEventListener(n,function(v){ v.stopPropagation(); },{passive:true}); }); }

/* ═ 명도 ═  [☀] 를 누르면 막대가 나온다 */
function bright(n,stage){
  var o={ b:btn('lum',function(){ open(o.box.hidden); }), box:el('span','usn-win-l') }, r=o.r=el('input'), v=o.v=el('button','usn-win-b usn-win-v'); r.type='range'; r.min=BMIN; r.max=BMAX; r.step=BSTEP; o.box.hidden=true; o.box.appendChild(r); o.box.appendChild(v);
  function open(on){ o.box.hidden=!on; o.b.setAttribute('aria-pressed',on?'true':'false'); if(stage) stage(on); if(on) try{ r.focus({preventScroll:true}); }catch(e){} }
  o.b.setAttribute('aria-pressed','false'); r.addEventListener('input',function(){ lum(n,+r.value); }); v.addEventListener('click',function(e){ e.stopPropagation(); lum(n,100); }); r.addEventListener('keydown',function(e){ if(e.key!=='Escape'&&e.key!=='Tab') e.stopPropagation(); });
  o.close=function(){ open(false); };
  o.paint=function(){ var x=lum(n); if(+r.value!==x) r.value=x; v.textContent=x+'%'; say(o.b,T('lum')); say(r,T('lum')); r.setAttribute('aria-valuetext',x+'%'); say(v,T('lum')+' '+x+'% · '+T('lum0')); };
  return o; }

/* ═ 창 ═ */
var W={}, order=[];
function add(o){
  if(!o||!o.id||!o.el) return null; var q=W[o.id];
  if(q&&q.el===o.el) return q; if(!q){ q=W[o.id]={id:o.id}; order.push(q); }
  for(var k in o) q[k]=o[k]; q.k=0;
  q.el.classList.add('usn-win'); q.el.setAttribute('data-usn-win',q.id);
  q.f=el('div','usn-win-f'); q.f.setAttribute('role','group');
  if(!q.group){ q.g=el('span','usn-win-g'); q.b=['less','home','more'].map(function(x,i){ var b=btn(x,function(){ size(q,i-1); }); q.g.appendChild(b); return b; }); } else { q.g=q.group; q.b=null; }
  q.g.classList.add('usn-win-g'); q.f.appendChild(q.g); q.g.addEventListener('click',function(){ setTimeout(function(){ rescale(q); told(q); },0); },true);   /* 단추가 클릭을 위로 올리지 않으므로 내려가는 길에 듣는다 */
  q.l=bright('win'); q.f.appendChild(q.l.b); q.f.appendChild(q.l.box); (q.foot||q.el).appendChild(q.f);
  q.m=btn('min',function(){ tuck(q); }); q.before.parentNode.insertBefore(q.m,q.before); if(q.inline) q.m.classList.add(q.inline);
  rescale(q); paint(); return q; }
function told(q){ if(q&&q.changed) q.changed(); try{ d.dispatchEvent(new CustomEvent('usn:win',{detail:{id:q&&q.id}})); }catch(e){} }
function size(q,n){ var k=n?clamp(Math.round((kOf(q.id)+n*KSTEP)*10)/10,KMIN,KMAX):1; if(k===1) delete DB.k[q.id]; else DB.k[q.id]=k; save(); rescale(q); }
function rescale(q){ var k=q.scale?q.scale():kOf(q.id); if(k>0&&q.k!==k){ q.k=k; q.el.style.setProperty('--usn-w-k',k); } paint(); }
function seen(q){ if(q.seen) return q.seen(); var e=q.el; return e.isConnected&&!e.hidden&&!!e.getClientRects().length; }
/* 최소화: 창이 가진 닫기 · 숨기기로 물러나고, 읽던 곳은 기억해 둔다 */
function tuck(q){ if(q.tab) return; var s=q.scroll&&q.scroll(), t=q.name(); q.l.close(); q.top=s?s.scrollTop:0; q.kept=q.hide(); var b=q.tab=el('button','usn-win-b usn-tab'); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC.home+'</svg><span></span>'; b.lastChild.textContent=t; q.title=t; b.addEventListener('click',function(e){ e.stopPropagation(); untuck(q); }); tabs.appendChild(b); paint(); q.at=Date.now(); try{ b.focus({preventScroll:true}); }catch(e){} told(q); }
function drop(q){ if(q.tab){ q.tab.remove(); q.tab=null; } }
function untuck(q){ if(!q.tab) return; drop(q); q.show(q.kept); var s=q.scroll&&q.scroll(); if(s) s.scrollTop=q.top; try{ q.m.focus({preventScroll:true}); }catch(e){} rescale(q); told(q); }

/* ═ 무대 ═ */
var S=null;
function stage(o){
  if(S) return; S=o; var e=S.e=el('div','usn-stg'), g=S.g=el('span','usn-win-g'); e.setAttribute('role','group');
  S.b=['less','home','more'].map(function(k){ var b=btn(k,function(){ S[k](); paint(); setTimeout(paint,320); }); g.appendChild(b); return b; });
  S.l=bright('stage',function(on){ g.hidden=on; g.style.display=on?'none':''; }); S.f=btn('min',function(){ fold(!DB.f); });
  [g,S.l.box,S.l.b,S.f].forEach(function(x){ e.appendChild(x); }); R.insertBefore(e,tabs); shield(e);
  var c=el('style'); c.textContent='html.usn-lit-stage :is('+S.sel+'){filter:brightness(var(--usn-lum-stage))}'; d.head.appendChild(c); fold(!!DB.f,true); light(); }
function fold(on,first){ if(on) S.l.close(); [S.g,S.l.b].forEach(function(x){ x.hidden=on; x.style.display=on?'none':''; }); S.e.classList.toggle('in',on); S.f.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[on?'home':'min']+'</svg>'; S.f.setAttribute('aria-expanded',on?'false':'true'); if(!first){ if(on) DB.f=1; else delete DB.f; save(); told(null); } paint(); }

/* ═ 글과 상태 ═ */
function paint(){
  order.forEach(function(q){ if(!q.f) return; var n=q.name(); q.f.setAttribute('aria-label',(n?n+' · ':'')+T('bar')); if(q.b){ var k=kOf(q.id); ['less','home','more'].forEach(function(x,i){ say(q.b[i],T(x)); }); q.b[0].disabled=k<=KMIN; q.b[1].disabled=k===1; q.b[2].disabled=k>=KMAX; } q.l.paint(); say(q.m,T('min'));
    if(q.tab){ if(q.retitle){ q.title=q.retitle(q.kept)||q.title; if(q.tab.lastChild.textContent!==q.title) q.tab.lastChild.textContent=q.title; } say(q.tab,q.title+' · '+T('back')); } });
  if(S){ var s=S.state?S.state():{}; S.e.setAttribute('aria-label',T('stage')); ['less','home','more'].forEach(function(x,i){ say(S.b[i],T('stage')+' · '+T(x)); }); S.b[0].disabled=!!s.min; S.b[1].disabled=!!s.base; S.b[2].disabled=!!s.max; S.l.paint(); say(S.f,T(DB.f?'open':'fold')); }
}
shield(tabs);
setInterval(function(){ if(d.hidden) return; order.forEach(function(q){ if(q.tab&&Date.now()-q.at>250&&seen(q)) drop(q); else if(q.scale) rescale(q); }); paint(); },300);
new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['lang']});
w.addEventListener('storage',function(e){ if(e.key!==KEY) return; try{ DB=JSON.parse(e.newValue||'{}')||{}; }catch(x){ DB={}; } ['b','k'].forEach(function(n){ if(!DB[n]) DB[n]={}; }); order.forEach(rescale); light(); });

/* ═ 유물 팝업 ═  열 때마다 새로 만들어지는 창이다. 글씨 크기 단추는 원래 것을 옮겨 담고, 최소화는 원래 닫기와 열기를 쓴다 */
(function her(n){
  var P=$('#usnPop'); if(!P||!w.USN_HERITAGE){ if(n<240) setTimeout(her,250,n+1); return; }
  function look(){ var e=$('.usn-her',P); if(!e||e.classList.contains('usn-win')) return; var g=el('span'); ['less','home','more'].forEach(function(k){ g.appendChild($('[data-k="'+k+'"]',e)); });
    add({ id:'her', el:e, group:g, before:$('[data-k="close"]',e), name:function(){ var t=$('.usn-her-n',e); return t?t.textContent:''; }, scale:function(){ return USN_HERITAGE.state().k; }, scroll:function(){ return $('#usnPop .usn-her-b'); }, seen:function(){ return USN_HERITAGE.isOpen(); },
      hide:function(){ var s={id:USN_HERITAGE.state().open,up:e.classList.contains('up')}; USN_HERITAGE.close(); return s; }, show:function(s){ USN_HERITAGE.open(s.id); var b=$('#usnPop .usn-her'); if(b) b.classList.toggle('up',s.up); look(); } }); }
  new MutationObserver(look).observe(P,{childList:true}); look();
})(0);
/* ═ 위인 연표(assets/people/usn-people.js) ═  역시 열 때마다 새로 만들어진다. 초상을 누르면 뜨는 사람 팝업은 위의 유물 팝업과 같은 창이다 */
function ppl(){ var e=$('.usn-pp-l .usn-pp-w:not(.usn-win)'); if(!e||!w.USN_PEOPLE) return;
  add({ id:'people', el:e, before:$('.usn-pp-x',e), name:function(){ return e.getAttribute('aria-label')||''; }, seen:function(){ var x=$('.usn-pp-w'); return !!x&&!!x.getClientRects().length; }, scroll:function(){ return $('.usn-pp-w .usn-pp-b'); }, hide:function(){ USN_PEOPLE.close(); }, show:function(){ USN_PEOPLE.list(); ppl(); } }); }
new MutationObserver(ppl).observe(root,{childList:true});

light();
w.USN_WIN={ version:'1.0', key:KEY, add:add, stage:stage, light:lum,
  min:function(id){ if(W[id]&&seen(W[id])) tuck(W[id]); }, show:function(id){ if(W[id]) untuck(W[id]); }, drop:function(id){ if(W[id]) drop(W[id]); },
  /* 점검용 */
  state:function(){ return { b:{win:lum('win'),stage:lum('stage')}, folded:!!DB.f, stage:!!S, wins:order.map(function(q){ return {id:q.id,on:!q.tab&&seen(q),tab:!!q.tab,k:q.k||1}; }) }; } };
})(window,document);
