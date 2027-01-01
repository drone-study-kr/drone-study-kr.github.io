/* 우산노트 공용 뒤로 가기 v1.1 (2027-01-01) — 떠 있는 창이 있으면 뒤로 가기는 맨 위 창 하나만 닫는다 (규격 S23)

   동작
     창이 열리면   방문 기록에 { usnModal: id, usnDepth: n } 을 한 칸 쌓는다. 주소는 바뀌지 않는다
     뒤로 가기     맨 위 창 하나만 닫는다. 겹쳐 있으면 위에서부터 하나씩이고, 남은 창이 없을 때만 앞 페이지로 간다
     × · 바깥 · Esc · 저절로 닫힘   쌓아 둔 칸을 스스로 되감는다. 뒤로 가기를 두 번 눌러야 하는 일이 없다

   어떻게 아는가
     여는 코드가 아니라 화면을 본다. 떠 있는 창의 수와 쌓인 칸의 수를 늘 같게 맞추므로 어떤 길로 닫혀도 어긋나지 않는다.
     history.pushState · back · popstate 는 이 파일만 쓴다. 편마다 따로 만들면 서로의 popstate 를 자기 것으로 알고 둘 다 닫힌다.

   새 창을 만들 때
     role="dialog" 나 <dialog> 로 만들고 닫기 단추에 data-usn-close 를 붙이면 끝이다. 따로 부를 것이 없다.
     role="dialog" 가 아닌 창(목록 · 서랍)은 요소에 data-usn-modal="이름" 을 붙이거나 아래 LAYERS 에 한 줄 더한다.
     data-usn-modal="off" 는 창이 아니라는 표시다(늘 떠 있는 판).
     스크립트에서는 USN_BACK.add({ id, sel, on(요소), close(요소) }) 도 된다. on 이 없으면 화면에 보이는지로, close 가 없으면 닫기 단추 → dialog.close() → Esc 차례로 닫는다.
   창이 아닌 것: × 가 없는 펼친 ⚙ 상자(지도·명작관·스페셜. 3.5초 뒤 스스로 접힌다), 재생 막대, 늘 떠 있는 연표·범례·해설 카드, 말풍선

   붙이는 법  <script src="…/assets/shell/usn-back.js"></script> 를 다른 스크립트보다 앞에 둔다 */
(function(w,d){
'use strict';
if(w.USN_BACK) return;
var H=w.history, root=d.documentElement, framed=false; try{ framed=w.top!==w.self; }catch(e){ framed=true; }
function $(s){ return d.querySelector(s); }
function tap(s){ var e=typeof s==='string'?$(s):s; if(e) e.click(); return !!e; }
function esc(e){ (e||d.body).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',keyCode:27,bubbles:true,cancelable:true})); }

/* ═ 창 목록 ═  아래에 깔리는 것부터 적는다(같은 순간에 둘이 뜨면 이 차례로 쌓는다). 여기 없는 창은 role="dialog" 로 알아본다 */
var LAYERS=[
 /* 지도 가로·세로 전체화면 */
 {id:'map-fs',sel:'html.ux-fs',on:yes,close:function(){ tap('#uxClose'); try{ if(w.__romeFsUnlock) w.__romeFsUnlock(); }catch(e){} }},
 /* 홈 */
 {id:'gear-menu',sel:'.usn-morph.has-x.is-open',on:yes,close:function(e){ if(e.usnGear) e.usnGear.fold(); }},   /* × 가 붙는 홈 ⚙ 메뉴(S26) */
 {id:'ambient',sel:'#ambientOverlay',close:function(){ if(w.UsanAmbient) w.UsanAmbient.close(); }},
 {id:'ambient-panel',sel:'#ambientOverlay:not([hidden]) :is(.amb-ctl,.amb-dlmenu,#ambTour):not([hidden])',close:function(){ if(w.UsanAmbient) w.UsanAmbient.panel(null); }},
 {id:'about',sel:'#aboutModal',on:function(e){ return !e.hidden||e.hasAttribute('data-under'); },close:function(){ tap('#aboutClose'); }},   /* data-under: 소개에서 연 제작 여정이 위에 있다 */
 {id:'growth',sel:'#growthModal',close:function(){ tap('#growthClose'); }},
 {id:'video',sel:'#videoModal',close:function(){ tap('#vmCloseX'); }},
 {id:'video-fs',sel:'#videoModal.vm-fs:not([hidden])',on:yes,close:function(){ esc(d); }},
 {id:'theme',sel:'#themePop',close:pops}, {id:'lang',sel:'#langPop',close:pops},
 {id:'filter',sel:'.filter-pop:not([hidden])',close:function(){ esc(d); }},
 {id:'preview-lang',sel:'#pv3Menu',close:esc},
 /* 단어장 · 명언, 명작관과 스페셜의 언어 · 화면 색 창 */
 {id:'wordbook',sel:'#uwb dialog',on:function(e){ return e.open; },close:function(e){ tap(e.querySelector('[data-usn-close]'))||e.close(); }},
 {id:'work-pop',sel:'.uwb-pop:not([hidden])',close:esc},
 /* ⚙ 설정, 공용 목록 */
 {id:'settings',sel:'.usn-set',close:function(){ var U=w.USHELL; if(U&&U.closeSettings) U.closeSettings(); }},
 {id:'menu',sel:'.usn-menu',close:function(){ if(w.USHELL) w.USHELL.closeMenu(); }},
 {id:'menu',sel:'.mu-pop,.uln-menu:not([hidden]),#u3dLangMenu:not([hidden]),.oe-sheet:not([hidden])',close:esc},
 /* 지도. 단어집은 켜진 채로 기억되기도 한다. user: 들어올 때부터 켜져 있던 것은 세지 않고, 이번에 연 것만 센다 */
 {id:'glossary',user:true,sel:'#tgVoc[aria-checked="true"]',on:yes,close:function(e){ e.click(); }},
 {id:'quiz',sel:'usan-quiz',on:yes,close:function(){ if(w.USANQuiz) w.USANQuiz.close(); }},
 {id:'era',sel:'#eraSheet',close:esc},
 /* 추천 영화 목록과 그 위의 예고편(섀도 DOM 안이라 겉 요소로 본다) */
 {id:'films',sel:'#usnFilms:not([hidden])',on:yes,close:function(){ if(w.USN_FILMS) w.USN_FILMS.close(); }},
 {id:'film',sel:'#usnFilms[data-film]:not([hidden])',on:yes,close:function(){ if(w.USN_FILMS) w.USN_FILMS.closeFilm(); }}
];
function yes(){ return true; }
function pops(){ if(w.__usanClosePops) w.__usanClosePops(); else esc(d); }
var MORE='dialog[open],[role="dialog"],[data-usn-modal]:not([data-usn-modal="off"])';

/* 나타나는 움직임의 첫 순간은 투명도가 0 이다. 눌리는 창이면 이미 뜬 것으로 본다 */
function seen(e){
  if(e.hidden||!e.isConnected||!e.getClientRects().length) return false;
  for(var n=e;n&&n!==root;n=n.parentElement){ var c=getComputedStyle(n); if(c.visibility==='hidden'||+c.opacity<.05&&c.pointerEvents==='none') return false; }
  return true;
}
/* 지금 떠 있는 창. 창 안의 창 틀(바깥 어두운 판 + 안쪽 카드)은 바깥 것 하나로 센다 */
function find(){
  var out=[], has=[];
  LAYERS.forEach(function(L){ var m=d.querySelectorAll(L.sel); if(L.user){ if(!touched||!m.length) L.was=m.length; if(L.was) return; }
    [].forEach.call(m,function(e){ if(L.on?L.on(e):seen(e)){ has.push(e); out.push({id:L.id,el:e,L:L}); } }); });
  [].forEach.call(d.querySelectorAll(MORE),function(e){
    if(has.indexOf(e)>=0||e.closest('[data-usn-modal="off"]')||!seen(e)) return;
    for(var i=0;i<has.length;i++) if(has[i]!==root&&has[i].contains(e)&&!e.matches('dialog')) return;
    has.push(e); out.push({id:e.getAttribute('data-usn-modal')||e.id||e.getAttribute('aria-labelledby')||'dialog',el:e,L:{}});
  });
  return out;
}
function shut(o){
  try{ if(o.L.close){ o.L.close(o.el); return; } }catch(x){}
  var e=o.el, b=e.querySelector('[data-usn-close]');
  if(b) b.click(); else if(e.close&&e.open) e.close(); else esc(e);
}

/* ═ 방문 기록 ═ */
var stack=[], gone=[], lvl=0, jump=0, going=0, leaving=0, touched=false, url='', late=0;
function depth(s){ return s&&typeof s==='object'&&+s.usnDepth||0; }
function state(){ try{ return H.state; }catch(e){ return null; } }
function mark(s,o,n){ var r={}; if(s&&typeof s==='object') for(var k in s) r[k]=s[k]; r.usnModal=o.id; r.usnDepth=n; return r; }
/* 아이폰은 30초에 100번을 넘기면 오류를 던진다. 그때는 쌓지 못한 채로 두고 다음에 다시 맞춘다 */
function push0(o,n){ try{ H.pushState(mark(state(),o,n),'',location.href); return true; }catch(e){ return false; } }
var rep1=H.replaceState&&H.replaceState.bind(H); function rep0(s,u){ try{ rep1(s,'',u||location.href); }catch(e){} }
function alive(o){ return o.dying&&Date.now()<o.dying; }   /* 닫히는 움직임이 끝나기 전. 아직 보여도 닫힌 것으로 본다 */

/* 지금 떠 있는 창으로 stack 을 새로 맞춘다. 먼저 뜬 것이 아래 */
function scan(){
  var now=find(), keep=[], i;
  gone=gone.filter(alive);
  stack.forEach(function(o){ for(i=0;i<now.length;i++) if(now[i].el===o.el&&now[i].id===o.id){ keep.push(o); now.splice(i,1); return; } });
  now=now.filter(function(n){ return !gone.some(function(g){ return g.el===n.el&&g.id===n.id; }); });
  /* 손대기 전에 저절로 뜬 창은 아직 쌓지 않는다. 크롬은 누른 적 없는 쪽이 쌓은 칸을 건너뛴다 */
  stack=touched?keep.concat(now):keep;
}
function sync(){
  if(framed||!rep1||going||Date.now()<leaving) return;
  scan(); var have=depth(state()), want=stack.length, i;
  if(want>=have){ clearTimeout(late); late=0; }
  lvl=Math.max(want,have);
  if(want>have){ for(i=have;i<want;i++) if(!push0(stack[i],i+1)){ lvl=i; break; } }
  else if(want<have){ if(!late) late=setTimeout(back,50); }   /* 창을 바꿔 띄우거나 다른 쪽으로 넘어가는 중이면 되감지 않는다 */
  else if(want&&state().usnModal!==stack[want-1].id) rep0(mark(state(),stack[want-1],want));
}
function back(){
  late=0; if(going||Date.now()<leaving) return;
  scan(); var n=depth(state())-stack.length; if(n<=0){ sync(); return; }
  if(!url) url=location.href;
  /* 느린 기기에서는 되감기가 1초 넘게 걸리기도 한다. 끝나기 전에 또 되감으면 쪽을 떠나 버리므로 넉넉히 기다린다 */
  going=setTimeout(function(){ going=0; sync(); },6000); H.go(-n);
}
/* 창 안에서 바뀐 주소(언어 · 탭)는 되감은 칸으로 옮긴다 */
function carry(){ if(url&&url!==location.href) rep0(state(),url); if(!depth(state())) url=''; }

function onpop(){
  var have=depth(state()), n=lvl-have; lvl=have;
  if(going){ clearTimeout(going); going=0; carry(); soon(); return; }
  if(Date.now()<jump){ jump=0; url=''; at=location.href; soon(); return; }   /* 창 안의 # 링크: 뒤로 가기가 아니라 앞으로 한 칸이다 */
  if(n>0){   /* 지난 칸 수만큼 위에서부터 닫는다. 그새 바뀐 창이 있을 수 있으므로 먼저 다시 살핀다 */
    if(!url) url=at; carry(); scan();
    while(n-->0&&stack.length){ var o=stack.pop(); o.dying=Date.now()+700; gone.push(o); shut(o); }
    setTimeout(sync,760);
  } else soon();   /* 앞으로 가기로 지난 칸에 들어왔다: 창은 이미 없으므로 되감는다 */
  at=location.href;
}
var at=location.href;

/* 쪽이 쓰는 replaceState 는 우리 표시를 지우지 못하게 한다(언어 · 탭 주소 바꾸기가 대부분 null 을 넘긴다) */
if(!framed&&rep1) H.replaceState=function(s,t,u){
  var c=state(), n=depth(c); if(n&&(s==null||typeof s==='object')) s=mark(s,{id:c.usnModal},n);
  rep1(s,t,u); at=location.href; if(n) url=at;
};

/* ═ 언제 살피는가 ═ */
function soon(){ setTimeout(sync,0); setTimeout(sync,140); }
function hand(){ touched=true; soon(); }
if(!framed){
  ['click','pointerup','touchend','keyup','change'].forEach(function(n){ w.addEventListener(n,hand,{capture:true,passive:true}); });
  ['close','cancel','fullscreenchange'].forEach(function(n){ d.addEventListener(n,soon,true); });
  w.addEventListener('popstate',onpop);
  w.addEventListener('click',function(e){ var a=e.target&&e.target.closest&&e.target.closest('a[href]'); if(a&&a.hash&&a.href.split('#')[0]===location.href.split('#')[0]) jump=Date.now()+300; },{capture:true,passive:true});
  w.addEventListener('pageshow',function(){ leaving=0; at=location.href; soon(); });
  /* 다른 쪽으로 떠나는 중에 되감으면 이동이 취소된다 */
  function leave(){ leaving=Date.now()+4000; }
  if(w.navigation&&w.navigation.addEventListener) w.navigation.addEventListener('navigate',function(e){ if(!e.destination.sameDocument&&e.downloadRequest==null) leave(); });
  else w.addEventListener('beforeunload',leave);
  new MutationObserver(soon1).observe(root,{subtree:true,attributes:true,attributeFilter:['hidden','open']});
  new MutationObserver(soon1).observe(root,{attributes:true,attributeFilter:['class']});
  setInterval(function(){ if(!d.hidden) sync(); },500);   /* 시간이 지나 저절로 닫히거나 class 로만 여닫는 창 */
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded',soon); else soon();
}
/* 열리자마자 쌓는다. 잦으면 30ms 에 한 번 */
var q=0, last=0; function soon1(){ if(Date.now()-last>30){ last=Date.now(); sync(); } else if(!q) q=setTimeout(function(){ q=0; last=Date.now(); sync(); },30); }

w.USN_BACK={version:'1.1',
  add:function(L){ LAYERS.push(L); soon(); },
  sync:sync,
  list:function(){ return stack.map(function(o){ return o.id; }); },   /* 아래에서 위로 */
  open:function(){ return find().map(function(o){ return o.id; }); },
  close:function(){ var f=find(); if(f.length){ shut(f[f.length-1]); soon(); } return f.length; }};
})(window,document);
