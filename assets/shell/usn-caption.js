/* 우산노트 · usn-caption.js v1.1 (2027-01-02) — 자막 · 명언 · 설명 창을 사용자가 마음대로 옮기고 크기를 바꾸는 단 하나의 파일 (규격 S33)

   🔒 사용자 커스텀 필수 기능이다. 어떤 개편에서도 지우거나 숨기거나 줄이지 않는다(CLAUDE.md 3장 '사용자 커스텀 보호'). scripts/usan_qa.py 의 S33 가 지킨다

   옮기기   상자를 꾹 누르면(0.4초) 들리고, 그대로 끌어 화면(지도는 지도 안) 어디든 놓는다. 짧게 누르거나 바로 밀면 지도·3D 가 그대로 받는다
   크기     [− ↺ + ⤡]  −·+ 는 10%씩(70~200%), ⤡ 는 끌어서 늘리고 줄이기. 키보드는 ⤡ 에서 방향키 = 옮기기, +·- = 크기, Home = 처음으로
   ↺        한 번 누르면 그 상자의 자리와 크기가 모두 처음으로
   단추는 재생 표시(조작 막대)가 떠 있을 때만 보인다. 잠금·촬영 화면에는 나오지 않는다
   저장     localStorage usannote_capbox_v1 = { 상자: { k 크기, s 세로 · l 가로 · d 넓은 화면의 [가로 비율, 세로 비율] } }. 전편이 함께 쓴다
            설명 창의 자리는 원래 쓰던 usannote_desc_v1 에 그대로 남는다
   재생     이 파일은 재생·음성을 멈추거나 다시 시작하지 않는다(규격 S35). 엔진에 resize 도 보내지 않는다

   상자(대상)
     지도          #gvCap 자막 = cap, #speechBar 명언 = quote
     명작관·스페셜  설명 창(.uwb-chip) = desc, 자막 띠(MuseumHud.strip) = cap, 별의 먼지의 #cap = cap
   기본 자리는 여기서 정하지 않는다: 지도 자막 usn-shell.css 의 '자막 안전 영역', 명언 usn-shell.js 의 seatQuote, 자막 띠 usannote-hud.js, 설명 창 usannote-wordbook.js */
(function(w,d){
'use strict';
if(w.USN_CAP||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var root=d.documentElement, KEY='usannote_capbox_v1', HOLD=400, SLIP=10, KMIN=.7, KMAX=2, STEP=.1, GAP=8, CALM=460;
function has(c){ return root.classList.contains(c); }
function $(s){ return d.querySelector(s); }
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
var LG=['ko','en','ja','zh-tw','zh-cn'];
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LG.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={
 cap:['자막','Captions','字幕','字幕','字幕'], quote:['명언','Quote','名言','名言','名言'], desc:['설명 창','Description','説明','說明','说明'],
 less:['작게','Smaller','小さく','縮小','缩小'], more:['크게','Larger','大きく','放大','放大'],
 home:['자리와 크기 처음으로','Reset position and size','位置とサイズを元に戻す','還原位置與大小','还原位置与大小'],
 size:['끌어서 크기 조절, 방향키로 옮기기','Drag to resize, arrow keys to move','ドラッグでサイズ変更、矢印キーで移動','拖曳調整大小，方向鍵移動','拖动调整大小，方向键移动'],
 tip:['꾹 누르면 옮길 수 있어요','Press and hold to move','長押しで移動できます','長按即可移動','长按即可移动']
};
function T(k){ return TX[k][li()]; }

/* ═ 화면 좌표 ═  지도 가로 전체화면(90도로 돌린 화면)에서도 사람이 보는 방향으로 잰다. usn-shell.js 의 box() 와 같다 */
function land(){ return has('ux-land'); }
function size(){ return land()?[innerHeight,innerWidth]:[innerWidth,innerHeight]; }
function turn(r){ if(!land()) return {l:r.left,t:r.top,r:r.right,b:r.bottom}; if(has('land-ccw')) return {l:innerHeight-r.bottom,t:r.left,r:innerHeight-r.top,b:r.right}; return {l:r.top,t:innerWidth-r.right,r:r.bottom,b:innerWidth-r.left}; }
function box(e){ return turn(e.getBoundingClientRect()); }
function spot(e){ return !land()?{x:e.clientX,y:e.clientY}:has('land-ccw')?{x:innerHeight-e.clientY,y:e.clientX}:{x:e.clientY,y:innerWidth-e.clientX}; }
function kind(){ var S=size(); return S[0]>=1000&&S[1]>520?'d':S[0]>S[1]?'l':'s'; }
/* 글이 실제로 놓인 자리. 자막 상자는 화면 너비만큼 넓지만 글은 가운데에만 있다 */
function ink(e){ var g=d.createRange(), o=null; g.selectNodeContents(e); [].forEach.call(g.getClientRects(),function(r){ if(r.width<2||r.height<2) return; var q=turn(r); o=o?{l:Math.min(o.l,q.l),t:Math.min(o.t,q.t),r:Math.max(o.r,q.r),b:Math.max(o.b,q.b)}:q; }); return o; }
function shown(e){ if(!e||!e.isConnected||!e.getClientRects().length) return false; for(var n=e;n&&n.nodeType===1;n=n.parentElement||(n.getRootNode().host||null)){ var c=getComputedStyle(n); if(c.visibility==='hidden'||+c.opacity<.06) return false; } return true; }

/* ═ 저장 ═ */
var DB={}; try{ DB=JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){} if(!DB||typeof DB!=='object'||Array.isArray(DB)) DB={};
/* ⚙ 패널에 따로 남아 있던 자막 크기(usannote_capsize_v1)를 이어받는다 */
try{ var old0=+localStorage.getItem('usannote_capsize_v1'); if(old0>=.7&&old0<=2&&old0!==1) ['cap','desc'].forEach(function(k){ if(!DB[k]) DB[k]={}; if(!DB[k].k) DB[k].k=old0; }); if(old0){ localStorage.removeItem('usannote_capsize_v1'); setTimeout(save,0); } }catch(e){}
function rec(id){ var o=DB[id]; return o&&typeof o==='object'?o:(DB[id]={}); }
function save(){ Object.keys(DB).forEach(function(k){ if(!DB[k]||!Object.keys(DB[k]).length) delete DB[k]; }); try{ if(Object.keys(DB).length) localStorage.setItem(KEY,JSON.stringify(DB)); else localStorage.removeItem(KEY); }catch(e){} }
function kOf(id){ var k=+rec(id).k; return k>=KMIN&&k<=KMAX?k:1; }
function pOf(id){ var p=rec(id)[kind()]; return Array.isArray(p)&&p.length===2&&p.every(function(v){ return v>=0&&v<=1; })?p:null; }

/* ═ 상자 ═ */
var MAP=!!$('#mapbox')&&/-map(\.html)?$/.test(location.pathname), SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
function strip(){ return w.MuseumHud&&w.MuseumHud.strip; }
var BOX=MAP?[
 {id:'cap',el:function(){ return $('#gvCap'); },on:function(e){ return !e.hidden&&!has('cap-off')&&!!e.textContent.trim()&&shown(e); },rect:function(e){ return ink(e)||box(e); }},
 {id:'quote',el:function(){ return $('#speechBar'); },on:function(e){ return e.classList.contains('on')&&shown(e); },rect:box}
]:[
 {id:'desc',el:function(){ return $('#uwb .uwb-chip'); },on:function(e){ return !e.hidden&&!e.classList.contains('uwb-fold')&&shown(e); },rect:box,own:function(){ return w.USN_DESC; }},
 SLUG==='stardust-3d'?{id:'cap',el:function(){ return $('#cap'); },on:function(e){ return !!e.textContent.trim()&&shown(e); },rect:function(e){ return ink(e)||box(e); }}
  :{id:'cap',el:function(){ var s=strip(); return s&&s.el; },on:function(){ var s=strip(); return !!s&&s.on()&&!!s.el.textContent.trim(); },rect:box,strip:true}
];
/* 놓을 수 있는 자리: 지도는 지도 안(전체화면이면 화면 전체), 명작관·스페셜은 화면 전체 */
/* 오른쪽 아래 서명(H04)은 움직이지 않으므로 상자가 그 위에서 멈춘다(--usn-ws) */
function foot(){ return Math.max(GAP,parseFloat(root.style.getPropertyValue('--usn-ws'))||0); }
function area(){ var S=size(), a={l:GAP,t:GAP,r:S[0]-GAP,b:S[1]-foot()}; if(MAP&&!has('ux-fs')){ var m=box($('#mapbox')), h=$('.top'), f=$('#gvFooter'), q; a={l:Math.max(a.l,m.l+GAP),t:Math.max(a.t,m.t+GAP),r:Math.min(a.r,m.r-GAP),b:Math.min(a.b,m.b-GAP)};
  if(h&&!has('usn-tf')&&shown(h)){ q=box(h); if(q.t<a.t&&q.b>a.t) a.t=q.b+GAP; } if(f&&getComputedStyle(f).position==='fixed'&&shown(f)){ q=box(f); if(q.t<a.b) a.b=q.t-GAP; } } return a; }

/* ═ 자리 잡기 ═  원래 자리에서 얼마나 옮길지만 translate 로 준다. 원래 자리를 정하는 코드는 건드리지 않는다 */
function put(B,x,y){ B.x=x; B.y=y; B.el().style.setProperty('translate',Math.round(x)+'px '+Math.round(y)+'px','important'); }
function free(B,on){ root.classList.toggle('usn-cm-'+B.id,on); if(B.strip&&strip()) strip().free(on); }
function seat(B){ var e=B.el(); if(!e||B===hand.B) return; if(B.own) return;
  var p=pOf(B.id); if(!p){ if(B.moved){ B.moved=false; free(B,false); e.style.removeProperty('translate'); } return; }
  if(!B.moved){ B.moved=true; free(B,true); } if(!B.on(e)) return;
  e.style.setProperty('translate','0px 0px','important'); var r=B.rect(e), a=area(), W=Math.max(0,a.r-a.l-(r.r-r.l)), H=Math.max(0,a.b-a.t-(r.b-r.t));
  put(B,a.l+p[0]*W-r.l,a.t+p[1]*H-r.t); }
function scale(B){ var k=kOf(B.id), s=String(k); if(B.k===s) return; B.k=s; root.style.setProperty('--usn-k-'+B.id,s); root.classList.toggle('usn-kb-'+B.id,k>1); if(B.strip&&strip()) strip().size(k); else if(B.strip) B.k=''; }
function setK(B,k){ k=Math.round(clamp(k,KMIN,KMAX)*100)/100; if(Math.abs(k-1)<.005) delete rec(B.id).k; else rec(B.id).k=k; scale(B); seat(B); save(); told(); }
function home(B){ B.used=0; delete DB[B.id]; save(); scale(B); if(B.own){ if(B.own()) B.own().home(); } else seat(B); told(); tool(B,true); }
function moved(B){ return B.own?!!(B.own()&&B.own().moved()):!!pOf(B.id); }
/* 셸이 서명·칩·명언 자리를 다시 재게 한다. 화면 크기가 바뀐 것이 아니므로 엔진의 resize 는 부르지 않는다 */
function told(){ try{ d.dispatchEvent(new CustomEvent('usn:cap')); }catch(e){} }

/* ═ 꾹 눌러 옮기기 ═ */
var hand={B:null}, press=null, eat=0;
var CTRL='button,a[href],input,textarea,select,usn-select,summary,[role="slider"],[role="button"],[role="dialog"],dialog,.usn-set,.usn-menu,.usn-capt';
function hit(p){ for(var i=BOX.length;i--;){ var B=BOX[i], e=B.el(); if(!e||!B.on(e)) continue; var r=B.rect(e); if(p.x>=r.l-6&&p.x<=r.r+6&&p.y>=r.t-6&&p.y<=r.b+6) return B; } return null; }
function drop0(){ if(press){ clearTimeout(press.t); press=null; } }
function grab(){ var P=press; if(!P||P.go) return; clearTimeout(P.t); var B=P.B, e=B.el(); if(!B.on(e)){ drop0(); return; } P.go=true;
  /* 지도·3D 가 받고 있던 끌기를 놓게 한다(화면이 함께 돌지 않게) */
  try{ P.to.dispatchEvent(new PointerEvent('pointercancel',{pointerId:P.id,pointerType:P.type,bubbles:true})); if(P.type==='mouse') P.to.dispatchEvent(new MouseEvent('mouseup',{bubbles:true})); }catch(x){}
  try{ if(navigator.vibrate) navigator.vibrate(12); }catch(x){}
  hand.B=B; root.classList.add('usn-caplift'); ring(B);
  var r=B.rect(e);
  if(B.own){ B.own().hold(true); r=B.rect(e); } else if(!B.moved){ var x=r.l, y=r.t; B.moved=true; free(B,true); e.style.setProperty('translate','0px 0px','important'); r=B.rect(e); put(B,x+(P.w0-(r.r-r.l))/2-r.l,y-r.t); r=B.rect(e); }
  P.dx=P.x-r.l; P.dy=P.y-r.t; P.w=r.r-r.l; P.h=r.b-r.t; P.ox=(B.x||0)-r.l; P.oy=(B.y||0)-r.t; ring(B); }
function drag(p){ var P=press, B=P.B, a=area(), x=clamp(p.x-P.dx,a.l,Math.max(a.l,a.r-P.w)), y=clamp(p.y-P.dy,a.t,Math.max(a.t,a.b-P.h)); P.at=[x,y,a];
  if(B.own) B.own().to(x,y); else put(B,x+P.ox,y+P.oy); ring(B); }
function letGo(){ var P=press; drop0(); if(!P||!P.go) return; var B=P.B, q=P.at; eat=Date.now()+450; hand.B=null; root.classList.remove('usn-caplift');
  if(B.own) B.own().park(q); else if(q){ var W=q[2].r-q[2].l-P.w, H=q[2].b-q[2].t-P.h; rec(B.id)[kind()]=[W>1?+((q[0]-q[2].l)/W).toFixed(4):.5,H>1?+((q[1]-q[2].t)/H).toFixed(4):.5]; save(); }
  else if(!pOf(B.id)) { free(B,false); B.moved=false; B.el().style.removeProperty('translate'); }
  ring(null); seat(B); told(); tool(B,true); }
function stop(e){ e.stopImmediatePropagation(); if(e.cancelable) e.preventDefault(); }
w.addEventListener('pointerdown',function(e){
  if(!e.isTrusted&&!e.usnTest) return; if(press){ if(press.go) stop(e); else drop0(); return; }
  if(e.button>0||has('usn-lock')) return; var t=e.composedPath?e.composedPath()[0]:e.target, c=t&&t.closest&&t.closest(CTRL), p=spot(e), B=hit(p); if(!B) return;
  var el=B.el(); if(c&&!(c===el||c.contains(el))) return;   /* 상자가 단추 위에 놓여 있으면 단추가 먼저다 */
  if(B.own&&t.closest&&t.closest('.uwb-h')) return;          /* 설명 창의 머리줄은 누르자마자 끌린다(usannote-wordbook.js) */
  var r=B.rect(el); press={B:B,id:e.pointerId,type:e.pointerType,to:e.target,x:p.x,y:p.y,w0:r.r-r.l,ts:e.timeStamp,go:false}; press.t=setTimeout(function(){ if(press) press.t=setTimeout(grab,0); },HOLD);   /* 밀린 터치가 먼저 처리되게 한 박자 쉰다 */
},{capture:true,passive:false});
w.addEventListener('pointermove',function(e){ var P=press; if(!P||e.pointerId!==P.id) return; var p=spot(e); if(!P.go){ if(Math.hypot(p.x-P.x,p.y-P.y)<=SLIP) return;
  /* 화면이 바빠 타이머가 늦었어도 손가락이 실제로 0.4초 머물렀으면 든다 */
  if(e.timeStamp-P.ts>=HOLD) grab(); else drop0(); if(!press||!press.go) return; }
  /* 거꾸로, 화면이 바빠 늦게 도착했을 뿐 0.4초가 되기 전에 이미 밀고 있었으면 옮기려던 것이 아니다. 들었던 것을 그대로 내려놓는다 */
  if(!P.at&&e.timeStamp-P.ts<HOLD){ if(Math.hypot(p.x-P.x,p.y-P.y)>SLIP) letGo(); return; } stop(e); drag(p); },{capture:true,passive:false});
['pointerup','pointercancel'].forEach(function(n){ w.addEventListener(n,function(e){ var P=press; if(!P||e.pointerId!==P.id||(!e.isTrusted&&!e.usnTest)) return; if(P.go) stop(e); letGo(); },{capture:true,passive:false}); });
['touchmove','mousemove'].forEach(function(n){ w.addEventListener(n,function(e){ if(press&&press.go) stop(e); },{capture:true,passive:false}); });
['touchend','mouseup'].forEach(function(n){ w.addEventListener(n,function(e){ if(Date.now()<eat||press&&press.go) e.stopImmediatePropagation(); },{capture:true,passive:true}); });
w.addEventListener('click',function(e){ if(Date.now()<eat&&e.isTrusted){ eat=0; stop(e); } },true);
w.addEventListener('contextmenu',function(e){ if(press) e.preventDefault(); },true);
w.addEventListener('blur',function(){ if(press) letGo(); });

/* ═ 단추 ═  [− ↺ + ⤡]. 상자 바로 위(자리가 없으면 아래·옆)에서 다른 것과 겹치지 않는 곳에 선다 */
var css=d.createElement('style'); css.id='usn-caption-css'; css.textContent=
'#usnCap{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:9510;pointer-events:none;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}'+
'html.ux-land #usnCap{width:100vh;height:100vw;left:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw #usnCap{left:0;top:100vh;transform:rotate(-90deg)}'+
'.usn-capt{position:absolute;left:0;top:0;display:flex;box-sizing:border-box;height:32px;border:1px solid var(--usn-line,rgba(201,164,84,.3));border-radius:10px;background:var(--usn-navy,rgba(11,21,38,.86));color:var(--usn-ink,#D9D3C4);pointer-events:auto;opacity:1;transition:opacity .18s ease}'+
'.usn-capt[hidden]{display:none}.usn-capt.off{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .3s ease,visibility 0s .3s}'+
/* 명작관·스페셜: 막대가 숨으면 설명 창이 그 자리로 내려온다. 단추가 천천히 흐려지면 그동안 글을 덮으므로 바로 물러난다 */
(MAP?'':'.usn-capt.off{transition:none}')+
'.usn-capt button{position:relative;display:grid;place-items:center;box-sizing:border-box;width:36px;height:30px;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:9px;background:none;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
'.usn-capt button+button{border-left:1px solid var(--usn-hair,rgba(201,164,84,.16));border-radius:0 9px 9px 0}.usn-capt button+button:not(:last-child){border-radius:0}.usn-capt button:first-child{border-radius:9px 0 0 9px}'+
'.usn-capt button::before{content:"";position:absolute;inset:-7px 0}.usn-capt svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}'+
'.usn-capt button:disabled{opacity:.35;cursor:default}.usn-capt [data-k=grip]{touch-action:none;cursor:nwse-resize}.usn-capt button:focus-visible{outline:2px solid var(--usn-gold,#D2AC5C);outline-offset:-3px}@media(hover:hover){.usn-capt button:not(:disabled):hover{color:var(--usn-gold2,#E6CC92)}}'+
'.usn-ring{position:absolute;left:0;top:0;box-sizing:border-box;border:1.5px dashed var(--usn-gold2,#E6CC92);border-radius:12px;background:rgba(11,21,38,.22);opacity:0}.usn-ring.on{opacity:1}'+
'html.usn-caplift,html.usn-caplift *{cursor:grabbing!important;-webkit-user-select:none!important;user-select:none!important}'+
/* 글 크기: 상자가 아니라 글에만 준다. 상자의 여백과 자리를 재는 코드가 그대로 맞는다 */
'html.usn-map body #gvCap .gv-cap-line{zoom:var(--usn-k-cap,1)}html.usn-map body #speechBar :is(.pt,.sbt){zoom:var(--usn-k-quote,1)}#uwb .uwb-chip .uwb-body>*{zoom:var(--usn-k-desc,1)}html[data-usn="stardust-3d"] #cap>*{zoom:var(--usn-k-cap,1)}'+
/* 키운 글은 줄 수 제한으로 잘리지 않는다 */
'html.usn-map.usn-kb-cap body #gvCap#gvCap .gv-cap-line{display:block;-webkit-line-clamp:unset!important;max-height:none!important;overflow:visible!important}html.usn-map.usn-kb-quote body #speechBar#speechBar .sbl{display:block;-webkit-line-clamp:unset!important;overflow:visible}'+
/* 옮긴 자막: 글 너비만큼만 차지해 좌우로도 옮겨진다. 막대를 따라 오르내리지 않고 놓은 자리에 머문다 */
'html.usn-map.usn-cm-cap:not(#_#_#_#_) body #gvCap.gv-cap{left:8px!important;right:auto!important;bottom:8px!important;width:max-content!important;max-width:min(82%,640px)!important;margin:0!important;transition:none!important}'+
'html.usn-map.usn-cm-quote:not(#_#_) body #speechBar.speechbar{width:min(var(--usn-qw,320px),84%)!important}'+
'html.usn-hide.usn-cm-cap[data-usn="stardust-3d"] #cap,html.usn-cm-cap[data-usn="stardust-3d"] #cap{transition:none}'+
'#gvCap,#speechBar{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}'+
'@media(prefers-reduced-motion:reduce){.usn-capt{transition:none!important}}@media print{#usnCap{display:none}}';
d.head.appendChild(css);
var R=d.createElement('div'); R.id='usnCap'; root.appendChild(R);
var rg=d.createElement('div'); rg.className='usn-ring'; rg.setAttribute('aria-hidden','true'); R.appendChild(rg);
function ring(B){ rg.classList.toggle('on',!!B); if(!B) return; var r=B.rect(B.el()); rg.style.transform='translate('+(r.l-7)+'px,'+(r.t-5)+'px)'; rg.style.width=(r.r-r.l+14)+'px'; rg.style.height=(r.b-r.t+10)+'px'; }
var IC={less:'<path d="M5 12h14"/>',home:'<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500v4h4"/>',more:'<path d="M5 12h14M12 5v14"/>',grip:'<path d="M5 11V5h6M19 13v6h-6M5.500 5.500l13 13"/>'};
function build(B){ var t=B.bar=d.createElement('div'); t.className='usn-capt off'; t.setAttribute('role','group'); t.setAttribute('data-box',B.id);
  ['less','home','more','grip'].forEach(function(k){ var b=d.createElement('button'); b.type='button'; b.setAttribute('data-k',k); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>'; t.appendChild(b); B[k]=b; });
  B.less.addEventListener('click',function(){ used(B); setK(B,kOf(B.id)-STEP); tool(B); }); B.more.addEventListener('click',function(){ used(B); setK(B,kOf(B.id)+STEP); tool(B); }); B.home.addEventListener('click',function(){ used(B); home(B); });
  var g=null; B.grip.addEventListener('pointerdown',function(e){ if(e.button>0) return; var p=spot(e); g={id:e.pointerId,x:p.x,y:p.y,k:kOf(B.id)}; try{ B.grip.setPointerCapture(e.pointerId); }catch(x){} });
  B.grip.addEventListener('pointermove',function(e){ if(!g||e.pointerId!==g.id) return; var p=spot(e); used(B); setK(B,g.k+((p.x-g.x)+(p.y-g.y))/160); });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){ B.grip.addEventListener(n,function(e){ if(g&&e.pointerId===g.id){ g=null; tool(B); } }); });
  B.grip.addEventListener('keydown',function(e){ var m={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key]; if(e.key==='Home'){ home(B); } else if(e.key==='+'||e.key==='='){ setK(B,kOf(B.id)+STEP); } else if(e.key==='-'){ setK(B,kOf(B.id)-STEP); } else if(m){ nudge(B,m[0],m[1]); } else return; used(B); e.preventDefault(); e.stopPropagation(); tool(B,true); });
  /* 단추를 만지는 손가락이 뒤의 지도·3D 로 새지 않게 한다 */
  ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','wheel','click','dblclick'].forEach(function(n){ t.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  R.appendChild(t); words(B); }
function nudge(B,x,y){ var e=B.el(); if(!B.on(e)) return; var r=B.rect(e); press={B:B,id:-9,x:r.l,y:r.t,w0:r.r-r.l,to:e,type:'key',go:false}; var v=navigator.vibrate; grab(); if(!press) return; drag({x:press.x+x,y:press.y+y}); letGo(); eat=0; }
function words(B){ var n=T(B.id); B.bar.setAttribute('aria-label',n); ['less','more','home'].forEach(function(k){ B[k].setAttribute('aria-label',n+' '+T(k)); B[k].title=T(k); }); B.grip.setAttribute('aria-label',n+' '+T('size')); B.grip.title=T('size'); }
function used(B){ B.used=Date.now(); }
/* 재생 표시가 떠 있는지. 지도 usn-quiet · 전체화면 ux-idle*, 명작관과 스페셜 unh-idle */
function awake(){ return !$('.usn-morph.is-open')&&!has('usn-lock')&&!has('usl')&&!has('us-boot')&&!has('usn-quiet')&&!has('usn-hide')&&!has('unh-idle')&&!has('ux-idle')&&!has('ux-idle3')&&!has('ux-idle-hold')&&!d.getElementById('usLoader'); }
var BLK='button,a[href],input,[role="slider"],usn-select,#legend,#stagePick,#timelinePanel,#dock,#gvFooter,.top,.usn-cap,.usn-chips,.usn-quad,.usn-wm,.usn-src,.usn-joy,.usn-scene-note,.uwb-chip,.uwb-box,#museum-hud,header h1,#inst,#year,#basis,#hint,.hint,.num,#side,#leg,#comp,#card,#sgStage.on-map,#goldChip,.credit,#yr,#st,#t1,#t2,#ttl,#sub,#ch,#cv0,#cv1,#cv2,#cover h1,#cover p,.brand,#name,#pt,#seal,#gauge,#note,#count';
function walls(B){ var S=size(), o=[]; [].forEach.call(d.querySelectorAll(BLK),function(e){ if(R.contains(e)||e.closest('.mon-l,.globe-overlay,#globeOverlay,#labels')||!shown(e)) return; var r=box(e); if(r.r-r.l<3||r.b-r.t<3||r.l>=S[0]||r.t>=S[1]||r.r<=0||r.b<=0||(r.r-r.l)*(r.b-r.t)>S[0]*S[1]*.5) return; if(e.matches('.top,#gvFooter,#dock,header')||!e.querySelector||true) o.push(r); });
  var H=w.MuseumHud&&w.MuseumHud.box&&w.MuseumHud.box(); if(H) o.push(turn(H));
  BOX.forEach(function(X){ var e=X.el(); if(e&&X.on(e)) o.push(X.rect(e)); if(X!==B&&X.bar&&!X.bar.classList.contains('off')) o.push(box(X.bar)); }); return o; }
function cost(x,y,W,H,o,g){ var s=0; o.forEach(function(r){ var a=Math.min(x+W+g,r.r)-Math.max(x-g,r.l), b=Math.min(y+H+g,r.b)-Math.max(y-g,r.t); if(a>0&&b>0) s+=a*b; }); return s; }
/* 막대가 다시 나오면 설명 창이 막대 위로 올라간다(0.2초마다 자리를 다시 잡는다). 창이 CALM 동안 멈춘 것을 본 뒤에 단추를 세워야 글을 덮지 않는다 */
function calm(B,e){ if(MAP||!B.slept) return true; var r=B.rect(e), g=[r.l,r.t,r.r,r.b].map(Math.round).join(), t=Date.now(); if(g!==B.sig){ B.sig=g; B.since=t; } if(t-B.since>=CALM){ B.slept=false; return true; }
  if(!B.wait) B.wait=setTimeout(function(){ B.wait=0; tool(B); },60); return false; }
function tool(B,now){ var e=B.el(), up_=awake(), on=!!e&&up_&&hand.B!==B&&B.on(e); if(!up_||B.slept===undefined){ B.slept=true; B.sig=''; } if(!on){ if(B.bar) B.bar.classList.add('off'); return; } if(!calm(B,e)) return; if(!B.bar) build(B);
  var k=kOf(B.id); B.less.disabled=k<=KMIN; B.more.disabled=k>=KMAX; B.home.disabled=k===1&&!moved(B);
  var r=B.rect(e), S=size(), W=B.bar.offsetWidth||146, H=32, key=[r.l,r.t,r.r,r.b,S].map(String).join(), o, c, best=null, low=1/0, i, x, y, v;
  /* 누르고 있는 단추가 손가락 밑에서 달아나지 않게, 쓰는 동안은 글을 덮지 않는 한 제자리에 둔다 */
  if(B.at&&B.used&&Date.now()-B.used<2500&&B.at[2]===S[0]&&!cost(B.at[0],B.at[1],W,H,[r],1)) { B.bar.classList.remove('off'); return; }
  if(key===B.key&&B.at&&!now&&Date.now()-B.look<1200){ B.bar.classList.remove('off'); return; } B.key=key; B.look=Date.now();
  o=walls(B); var mx=clamp((r.l+r.r-W)/2,GAP,S[0]-W-GAP), L=clamp(r.l,GAP,S[0]-W-GAP), Q=clamp(r.r-W,GAP,S[0]-W-GAP), up=r.t-H-6, dn=r.b+6, md=clamp((r.t+r.b-H)/2,GAP,S[1]-H-GAP);
  c=[[L,up],[mx,up],[Q,up],[L,dn],[mx,dn],[Q,dn],[r.l-W-6,md],[r.r+6,md]]; for(i=1;i<14;i++) c.push([L,up-i*8],[mx,up-i*8],[Q,up-i*8],[L,dn+i*8],[mx,dn+i*8],[Q,dn+i*8],[GAP,up-i*8]);
  if(B.at&&B.at[2]===S[0]&&!cost(B.at[0],B.at[1],W,H,o,0)&&Math.abs(B.at[1]-up)<30&&!now){ B.bar.classList.remove('off'); return; }
  for(i=0;i<c.length&&low>0;i++){ x=c[i][0]; y=c[i][1]; if(x<4||y<4||x+W>S[0]-4||y+H>S[1]-4) continue; v=cost(x,y,W,H,o,2); if(v<low){ low=v; best=[x,y]; } }
  if(low>0) for(y=GAP;y<=S[1]-H-GAP;y+=10) for(x=GAP;x<=S[0]-W-GAP;x+=12){ if(!cost(x,y,W,H,o,2)){ v=Math.hypot(x+W/2-(r.l+r.r)/2,y+H/2-(r.t+r.b)/2); if(low>0||v<B.far){ low=0; B.far=v; best=[x,y]; } } }
  if(!best){ B.bar.classList.add('off'); return; }
  B.at=[Math.round(best[0]),Math.round(best[1]),S[0]]; B.bar.style.transform='translate('+B.at[0]+'px,'+B.at[1]+'px)'; B.bar.classList.remove('off'); }

/* ═ 따라가기 ═ */
function all(now){ BOX.forEach(function(B){ scale(B); seat(B); tool(B,now); }); }
function soon(){ requestAnimationFrame(function(){ if(!hand.B) all(true); }); }
BOX.forEach(scale);
(function wire(n){ var left=0; BOX.forEach(function(B){ if(B.wired) return; var e=B.el(); if(!e){ left++; return; } B.wired=true; new MutationObserver(function(){ seat(B); }).observe(e,{childList:true,characterData:true,subtree:true}); }); if(left&&n<200) setTimeout(function(){ wire(n+1); },400); })(0);
new MutationObserver(function(){ if(hand.B) return; BOX.forEach(function(B){ seat(B); tool(B); }); }).observe(root,{attributes:true,attributeFilter:['class']});
new MutationObserver(function(){ BOX.forEach(function(B){ if(B.bar) words(B); }); soon(); }).observe(root,{attributes:true,attributeFilter:['lang']});
var dim=innerWidth+'x'+innerHeight;   /* 엔진이 스스로 부르는 resize 는 화면 크기가 그대로다. 끌던 것을 놓지 않는다 */
w.addEventListener('resize',function(){ var n=innerWidth+'x'+innerHeight; if(n!==dim){ dim=n; if(press) letGo(); } soon(); setTimeout(soon,320); });
w.addEventListener('storage',function(e){ if(e.key===KEY){ try{ DB=JSON.parse(e.newValue||'{}')||{}; }catch(x){ DB={}; } all(true); } });
setInterval(function(){ if(!d.hidden&&!press) all(); },300);

w.USN_CAP={version:'1.0',key:KEY,hold:HOLD,min:KMIN,max:KMAX,
  busy:function(){ return !!(press&&press.go)||Date.now()<eat; },
  size:function(id){ return kOf(id); },
  /* ⚙ 패널의 '자막 크기'. 명언을 뺀 자막과 설명 창을 함께 바꾼다 */
  all:function(k){ var L=BOX.filter(function(B){ return B.id!=='quote'; }); if(k===undefined){ var v=L.filter(function(B){ var e=B.el(); return e&&B.on(e); })[0]||L[L.length-1]; return kOf(v.id); } L.forEach(function(B){ setK(B,k); tool(B); }); return k; }, moved:function(id){ var B=BOX.filter(function(x){ return x.id===id; })[0]; return !!B&&moved(B); },
  custom:function(){ return BOX.some(function(B){ return kOf(B.id)!==1||moved(B); }); },
  reset:function(){ BOX.forEach(home); },
  keep:function(id,k){ if(Math.abs(k-1)<.005) delete DB[id]; else DB[id]={k:k}; },   /* 유물 팝업의 글씨 크기도 같은 칸에 남는다 */
  rect:function(id){ var B=BOX.filter(function(x){ return x.id===id; })[0], e=B&&B.el(); return e&&B.on(e)?B.rect(e):null; },
  /* 점검용 */
  state:function(){ return BOX.map(function(B){ var e=B.el(), on=!!e&&B.on(e); return {id:B.id,on:on,k:kOf(B.id),moved:moved(B),rect:on?B.rect(e):null,bar:B.bar&&!B.bar.classList.contains('off')&&on?box(B.bar):null}; }); }};
})(window,document);
