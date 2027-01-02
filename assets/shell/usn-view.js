/* 우산노트 · usn-view.js v1.0 (2027-01-02) — 서명의 우산을 길게 누르면 열리는 화면 조절 메뉴

   여는 법     오른쪽 아래 서명의 우산을 0.55초 누른다. 누르는 동안 우산이 접히고, 다 접히면 '팡!' 펴지며 0·1 비가 쏟아지고 메뉴가 열린다. 중간에 떼면 도로 펴지고 아무 일도 없다
               키보드는 우산에 초점을 두고 Enter · Space(명작관의 서명은 Shift+Enter), ⚙ 패널의 [화면 조절]로도 열린다
   짧게 누르기 예전 그대로다. 명작관·스페셜은 자료 출처 창, 지도는 여는 법을 알려 주는 한 줄
   메뉴        전체화면 · 화면 회전 · 화면 잠금 / UI(전체 · 간단히 · 최소) / 배율 / 자막과 크기 / 카메라 / 처음대로 · 전체 설정. 그 편에 없는 것은 만들지 않는다
               값과 동작은 모두 usn-shell.js 의 U.view 가 준다. 여기서 새로 정하지 않는다. 재생을 멈추지 않는다
   누르는 자리 우산 둘레 8px 까지. 서명의 CSS 는 건드리지 않고(H04) 눌린 좌표로만 안다
   닫기        × · 바깥 · Esc · 뒤로 가기(S23, usn-back.js 가 맡는다)
   우산        도형은 usannote-logo-live.js 의 shape 를 쓴다. 저절로 접히는 일은 없고, 사람이 길게 눌렀을 때만 움직인다(H04 의 예외, 2027-01-02 사람이 정함). 다른 파일에서는 접지 않는다
               prefers-reduced-motion 이면 접지도 비를 뿌리지도 않고 메뉴만 연다 */
(function(w,d){
'use strict';
var U=w.USHELL, V=U&&U.view; if(!V||V.open||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var HOLD=550, LAG=110, SLIP=12, root=d.documentElement, sign=V.sign, umb=sign.querySelector('.usn-umb'), btn=sign.tagName==='BUTTON';
var TX={
 name:['화면 조절','Adjust view','画面の調整','調整畫面','调整画面'], hint:['길게 누르면 화면 조절','Press and hold to adjust the view','長押しで画面の調整','長按可調整畫面','长按可调整画面'], close:['닫기','Close','閉じる','關閉','关闭'],
 full:['전체화면','Full screen','全画面','全螢幕','全屏'], rotate:['화면 회전','Rotate','画面回転','旋轉畫面','旋转画面'], lock:['화면 잠금','Lock','画面ロック','鎖定畫面','锁定屏幕'],
 ui:['UI 표시','Controls shown','操作の表示','介面顯示','界面显示'], ui0:['전체','All','すべて','全部','全部'], ui1:['간단히','Simple','簡易','簡化','简化'], ui2:['최소','Minimal','最小','最小','最小'],
 zoom:['화면 배율','Zoom','表示倍率','畫面倍率','画面倍率'], cap:['자막','Captions','字幕','字幕','字幕'], csz:['자막 크기','Caption size','字幕サイズ','字幕大小','字幕大小'],
 less:['작게','Smaller','小さく','縮小','缩小'], more:['크게','Larger','大きく','放大','放大'], zero:['처음으로','Reset','元に戻す','還原','还原'],
 home:['처음 화면으로','Reset view','最初の表示に戻す','還原畫面','还原画面'], all:['전체 설정','All settings','すべての設定','全部設定','全部设置']
};
function T(k){ return TX[k][V.li()]; }
function el(t,c,h){ var e=d.createElement(t); if(c) e.className=c; if(h!=null) e.innerHTML=h; if(t==='button') e.type='button'; return e; }
function calm(){ return matchMedia('(prefers-reduced-motion:reduce)').matches; }
var IC={ full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', rotate:'<path d="M20 12a8 8 0 1 1-2.350-5.650"/><path d="M20 4v4h-4"/>', lock:'<rect x="5" y="10.500" width="14" height="10" rx="2.200"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2.200"/>', close:'<path d="M6 6l12 12M18 6 6 18"/>' };
function svg(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[k]+'</svg>'; }

/* ═ 모양 ═  색은 ⚙ 패널과 같은 장르 색(S14) */
var css=el('style'); css.id='usn-view-css'; css.textContent=
'#usnView{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:2147482300;pointer-events:none;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}html.ux-land #usnView{width:100vh;height:100vw;left:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw #usnView{left:0;top:100vh;transform:rotate(-90deg)}#usnView button{font-family:inherit;margin:0;letter-spacing:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'+   /* 자막의 [− ↺ + ⤡] 보다 위에 선다 */
'.usn-view{position:absolute;inset:0;pointer-events:auto;touch-action:none}'+
'.usn-view-p{position:absolute;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(var(--usn-ws,40px) + 8px);box-sizing:border-box;display:flex;flex-direction:column;width:min(324px,calc(100% - 24px));max-height:calc(100% - var(--usn-ws,40px) - 24px);border:1px solid var(--usn-edge,rgba(201,164,84,.42));border-radius:16px;overflow:hidden;background:linear-gradient(var(--usn-panel-s,#0E1B2B),var(--usn-panel-s,#0E1B2B)),#0b1526;box-shadow:0 18px 46px rgba(0,0,0,.5);color:#F0EADB;font-size:14px;line-height:1.35;text-align:left;word-break:keep-all;outline:0;transform-origin:92% 100%;animation:usn-view .34s cubic-bezier(.22,1,.36,1)}'+
'@keyframes usn-view{from{opacity:0;transform:translateY(14px) scale(.9)}to{opacity:1;transform:none}}'+
'.usn-view-h{position:relative;flex:none;display:flex;align-items:center;gap:10px;height:76px;padding:0 4px 0 16px;overflow:hidden;border-bottom:1px solid var(--usn-hair,rgba(201,164,84,.2))}.usn-view-h canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}'+
'.usn-view-u{flex:none;width:58px;--usan-fill:var(--usn-cat,transparent);--usan-line:#E9ECF1;--usan-w:2.8;--usan-hands:none}.usn-view-t{position:relative;flex:1;min-width:0;font-size:16px;font-weight:700;color:#FBF7EE}'+
'#usnView .usn-view button{position:relative;box-sizing:border-box;min-width:0;padding:0;border:0;background:none;color:inherit;font-size:14px;line-height:1.25}.usn-view svg{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.usn-view .usn-view-u>svg{width:100%;height:100%;stroke-width:2.8}'+
'#usnView .usn-view .usn-view-x{display:grid;place-items:center;flex:none;width:44px;height:44px}'+
'.usn-view-b{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:12px 14px 14px}'+
'.usn-view-g{display:flex;gap:8px;margin-bottom:12px}#usnView .usn-view-g button,#usnView .usn-view-s button{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:60px;padding:6px 4px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(255,255,255,.04);font-size:13px;font-weight:600}#usnView .usn-view-s button{min-height:44px}'+
'#usnView .usn-view :is([aria-pressed="true"],[role="radio"][aria-checked="true"]){border-color:var(--usn-accent,#F1D9A0);background:var(--usn-soft,rgba(201,164,84,.2));color:var(--usn-accent,#F1D9A0)}'+
'.usn-view-r{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:50px;border-top:1px solid rgba(255,255,255,.08)}.usn-view-r.col{display:block;padding:10px 0}.usn-view-r.col .usn-view-s{display:flex;gap:6px;margin-top:8px}.usn-view-r>span{font-weight:600}.usn-view [hidden]{display:none!important}'+
'.usn-view-n{display:flex;border:1px solid rgba(255,255,255,.16);border-radius:10px;overflow:hidden}#usnView .usn-view-n button{display:grid;place-items:center;width:44px;height:40px;background:rgba(255,255,255,.04);font-size:19px;font-weight:500}#usnView .usn-view-n button:nth-child(2){width:54px;background:none;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}#usnView .usn-view button:disabled{opacity:.35;cursor:default}'+
'#usnView .usn-view .usn-view-w{flex:none;width:46px;height:28px;border-radius:14px;background:rgba(255,255,255,.2);transition:background .2s ease}.usn-view-w::before{content:"";position:absolute;inset:-8px}.usn-view-w i{position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#F4EFE3;transition:transform .2s ease}#usnView .usn-view .usn-view-w[aria-checked="true"]{background:var(--usn-cat,#B08D42)}.usn-view-w[aria-checked="true"] i{transform:translateX(18px)}'+
'.usn-view-e{display:flex;gap:8px;margin-top:8px}#usnView .usn-view-e button{flex:1 1 0;min-height:44px;padding:4px 6px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(255,255,255,.04);font-size:13px;font-weight:600}'+
'#usnView .usn-view button:active{opacity:.78}#usnView .usn-view button:focus-visible{outline:2px solid var(--usn-accent,#F1D9A0);outline-offset:-2px}'+
'.usn-view.low .usn-view-p{width:min(600px,calc(100% - 24px))}.usn-view.low .usn-view-h{height:60px}.usn-view.low .usn-view-u{width:46px}.usn-view.low .usn-view-b{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 20px;align-content:start}.usn-view.low :is(.usn-view-g,.usn-view-e){grid-column:1/-1}.usn-view.low .usn-view-r.col{grid-column:1/-1;display:flex;padding:6px 0}.usn-view.low .usn-view-r.col .usn-view-s{flex:0 1 60%;margin:0}#usnView .usn-view.low .usn-view-g button{flex-direction:row;min-height:44px;gap:8px}'+   /* 가로로 눕힌 폰 */
'.usn-view-rain{position:absolute;z-index:39;pointer-events:none}'+
'@media(prefers-reduced-motion:reduce){.usn-view-p{animation:none}.usn-view-w,.usn-view-w i{transition:none}}@media print{.usn-view,.usn-view-rain{display:none}}';
d.head.appendChild(css); var layer=el('div'); layer.id='usnView'; root.appendChild(layer);

/* ═ 서명의 우산 접기와 펴기 ═  도형의 점만 옮긴다. 자리와 크기는 0px 도 바뀌지 않는다 */
var was=null, raf=0, fold=0;
function parts(){ var p=umb.querySelectorAll('svg > path'); return p.length>1&&w.UsanLogoLive&&UsanLogoLive.shape?p:null; }
function draw(k,rot){ var p=parts(); if(!p) return; if(!was) was=[p[0].getAttribute('d'),p[1].getAttribute('d')]; var s=UsanLogoLive.shape(k,-3*(1-k)); [0,1].forEach(function(i){ p[i].setAttribute('d',s[i]); if(rot) p[i].setAttribute('transform','rotate('+rot.toFixed(2)+' 32 44)'); else p[i].removeAttribute('transform'); }); }
function settle(){ cancelAnimationFrame(raf); raf=0; fold=0; var p=parts(); if(p&&was) [0,1].forEach(function(i){ p[i].setAttribute('d',was[i]); p[i].removeAttribute('transform'); }); was=null; }
function back(z){ z=Math.min(1,Math.max(0,z))-1; return 1+2.70158*z*z*z+1.70158*z*z; }
function run(ms,f,end){ cancelAnimationFrame(raf); var t0=performance.now(); (function step(t){ var z=Math.min(1,Math.max(0,(t-t0)/ms)); f(z); if(z<1) raf=requestAnimationFrame(step); else if(end) end(); })(t0); }
function folding(){ run(HOLD-LAG,function(z){ fold=z*z*(3-2*z); draw(1-fold,0); }); }
function relax(){ if(!fold){ settle(); return; } var f0=fold; run(180,function(z){ draw(1-f0*(1-z),0); },settle); }
function pop(){ run(900,function(z){ var t=z*.9, s=Math.min(1,Math.max(0,(t-.16)/.7)); draw(back(t/.45),s>0?7*Math.sin(2*Math.PI*(t-.16)/.3)*Math.pow(1-s,1.6):0); },settle); }

/* ═ 0·1 비 ═  하늘에서 떨어져 지붕에 맞으면 금빛으로 튀고, 바닥에 닿으면 사라진다. dome = 우산 지붕 [가운데 x, 가운데 y, 반지름] */
function rain(cv,W,H,dome,o){
  var k=Math.min(w.devicePixelRatio||1,1.5), g=cv.getContext('2d'), L=[], t0=performance.now(), last=t0, next=0, stop=false; cv.width=Math.round(W*k); cv.height=Math.round(H*k);
  function add(t){ var z=Math.random(); L.push({x:o.x0+Math.random()*(W-o.x0),y:-8,vx:0,vy:(120+110*z)*(o.v||1),f:(9+4*z)*(o.f||1),c:Math.random()<.5?'0':'1',b:Math.random()<.45,a:.55+.45*z,hit:0,r:0}); next=t+o.gap*(.5+Math.random()); }
  (function step(t){
    if(stop||!cv.isConnected) return; var h=Math.min(.05,(t-last)/1000), u=(t-t0)/1000; last=t; while(u<o.sec&&u>=next) add(u);
    g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,W,H); g.textAlign='center'; g.textBaseline='middle';
    for(var i=L.length-1;i>=0;i--){ var p=L[i], D=dome(); if(p.hit) p.vy+=520*h; p.x+=p.vx*h; p.y+=p.vy*h; p.r+=p.vx*h*.05;
      if(D&&!p.hit){ var x=p.x-D[0], y=p.y-D[1], q=Math.hypot(x,y); if(q<D[2]+p.f*.4&&y<D[2]*.2){ p.hit=1; var s=x<0?-1:1; p.vx=s*(26+70*Math.abs(x)/D[2]+Math.random()*26); p.vy=-(50+Math.random()*60); } }
      if(p.hit) p.a-=h*.75; if(p.y>H+10||p.a<=0){ L.splice(i,1); continue; }
      var c=p.hit?'244,201,93':p.b?'143,215,255':'255,255,255'; if(!p.hit){ var G=g.createLinearGradient(0,p.y-p.f*2.4,0,p.y); G.addColorStop(0,'rgba('+c+',0)'); G.addColorStop(1,'rgba('+c+','+(p.a*.4).toFixed(2)+')'); g.fillStyle=G; g.fillRect(p.x-.7,p.y-p.f*2.4,1.4,p.f*2); }
      g.save(); g.translate(p.x,p.y); g.rotate(p.r); g.font='800 '+p.f.toFixed(1)+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'; g.fillStyle='rgba('+c+','+p.a.toFixed(2)+')'; g.fillText(p.c,0,0); g.restore(); }
    if(u<o.sec||L.length) requestAnimationFrame(step); else if(o.end) o.end(); })(t0);
  return function(){ stop=true; };
}
/* 서명 위로 쏟아지는 비: 우산 둘레 180×150 */
var cloud=null;
function shower(){ if(cloud) cloud.remove(); var b=V.box(umb), S=V.size(), W=180, H=150, cv=cloud=el('canvas','usn-view-rain'), cx=(b.l+b.r)/2, bw=b.r-b.l, l=Math.min(S[0]-W,Math.max(0,cx-W/2)), t=Math.max(0,S[1]-H); cv.setAttribute('aria-hidden','true'); cv.style.cssText='left:'+l+'px;top:'+t+'px;width:'+W+'px;height:'+H+'px'; V.root.appendChild(cv);
  var y=b.t+(b.b-b.t)*(36/56)-t; rain(cv,W,H,function(){ return [cx-l,y,bw*.31]; },{x0:0,gap:.035,sec:1.3,f:.85,end:function(){ cv.remove(); if(cloud===cv) cloud=null; }}); }

/* ═ 메뉴 ═ */
var box=null, from=null, E={}, halt=null;
function row(k,c){ var r=el('div','usn-view-r'+(c?' '+c:''),'<span></span>'); E.body.appendChild(r); return {r:r,t:r.firstChild,k:k}; }
function tick(f){ return function(e){ e.stopPropagation(); f(); V.wake(); paint(); [60,320].forEach(function(t){ setTimeout(paint,t); }); }; }
function step(k,get){ var r=row(k), n=el('div','usn-view-n','<button type="button">−</button><button type="button"></button><button type="button">+</button>'), b=n.children; r.r.appendChild(n); [-1,0,1].forEach(function(q,i){ b[i].addEventListener('click',tick(function(){ get(q); })); });
  return function(){ var v=get(); r.r.hidden=!v; if(!v) return; r.t.textContent=T(k); b[1].textContent=v.text; b[0].disabled=!!v.min; b[2].disabled=!!v.max; b[0].setAttribute('aria-label',T(k)+' '+T('less')); b[2].setAttribute('aria-label',T(k)+' '+T('more')); b[1].setAttribute('aria-label',T(k)+' '+v.text+' · '+T('zero')); }; }
function sw(k,get){ var r=row(k), s=el('button','usn-view-w','<i></i>'); s.setAttribute('role','switch'); r.r.appendChild(s); s.addEventListener('click',tick(function(){ var v=get(); if(v) v.act(); })); return function(){ var v=get(); r.r.hidden=!v; if(!v) return; r.t.textContent=v.t||T(k); s.setAttribute('aria-checked',v.on?'true':'false'); s.setAttribute('aria-label',r.t.textContent); }; }
var P=[];
function build(){
  P=[]; box=el('div','usn-view'); var p=E.p=el('div','usn-view-p'), h=el('div','usn-view-h'), t=el('div','usn-view-t'), x=el('button','usn-view-x',svg('close')), cv=el('canvas'); E.u=el('span','usn-view-u'); E.cv=cv; E.body=el('div','usn-view-b');
  p.setAttribute('role','dialog'); p.setAttribute('data-usn-modal','view'); p.tabIndex=-1; t.id='usnViewT'; t.setAttribute('role','heading'); t.setAttribute('aria-level','2'); p.setAttribute('aria-labelledby','usnViewT'); x.setAttribute('data-usn-close',''); x.addEventListener('click',function(e){ e.stopPropagation(); close(); });
  [cv,E.u,t,x].forEach(function(e){ h.appendChild(e); }); p.appendChild(h); p.appendChild(E.body); box.appendChild(p);
  P.push(function(){ t.textContent=T('name'); x.setAttribute('aria-label',T('close')); x.title=T('close'); });
  /* 회전 · 전체화면 · 잠금: 화면 모양이 바뀌므로 메뉴를 닫고 한다 */
  var g=el('div','usn-view-g'); E.body.appendChild(g); ['full','rotate','lock'].forEach(function(k){ var b=el('button','',svg(k)+'<span></span>'); g.appendChild(b); b.addEventListener('click',function(e){ e.stopPropagation(); var v=V[k](); close(); if(v) v.act(); }); P.push(function(){ var v=V[k](); b.hidden=!v; b.lastChild.textContent=T(k); if(v&&k==='full') b.setAttribute('aria-pressed',v.on?'true':'false'); }); });
  var r=row('ui','col'), s=el('div','usn-view-s'); s.setAttribute('role','radiogroup'); r.r.appendChild(s); [0,1,2].forEach(function(i){ var b=el('button'); b.setAttribute('role','radio'); b.addEventListener('click',tick(function(){ var v=V.ui(); if(v) v.set(i); })); s.appendChild(b); });
  s.addEventListener('keydown',function(e){ if(!/^Arrow/.test(e.key)) return; var v=V.ui(); if(!v) return; e.preventDefault(); var i=(v.v+(/Right|Down/.test(e.key)?1:v.n-1))%v.n; v.set(i); paint(); s.children[i].focus(); });
  P.push(function(){ var v=V.ui(); r.r.hidden=!v; if(!v) return; r.t.textContent=T('ui'); s.setAttribute('aria-label',T('ui')); [].forEach.call(s.children,function(b,i){ b.hidden=i>=v.n; b.textContent=T('ui'+i); b.setAttribute('aria-checked',i===v.v?'true':'false'); b.tabIndex=i===v.v?0:-1; }); });
  P.push(step('zoom',V.zoom)); P.push(sw('cap',function(){ return V.cap(); })); P.push(step('csz',V.cap)); P.push(sw('cam',V.cam));
  var e=el('div','usn-view-e'), b1=el('button'), b2=el('button'); e.appendChild(b1); e.appendChild(b2); E.body.appendChild(e); b1.addEventListener('click',tick(V.home)); b2.addEventListener('click',function(v){ v.stopPropagation(); close(); V.more(); }); P.push(function(){ b1.textContent=T('home'); b2.textContent=T('all'); });
  /* 바깥을 누른 손가락은 닫기만 하고 아래의 지도나 단추를 누르지 않는다 */
  var out=false; box.addEventListener('pointerdown',function(v){ out=v.target===box; }); box.addEventListener('click',function(v){ v.stopPropagation(); if(out&&v.target===box) close(); });
  ['pointerdown','pointerup','pointermove','mousedown','mouseup','touchstart','touchmove','touchend','wheel','dblclick','contextmenu'].forEach(function(n){ box.addEventListener(n,function(v){ v.stopPropagation(); },{passive:true}); });
  box.addEventListener('keydown',function(v){ v.stopPropagation(); if(v.key==='Escape'){ v.preventDefault(); close(); } });
  layer.appendChild(box);
}
function paint(){ if(box) box.classList.toggle('low',V.size()[1]<=520&&V.size()[0]>=560); if(box) P.forEach(function(f){ f(); }); }
function open(by){
  if(box||V.busy()) return; from=by||null; V.sync(); build(); paint(); try{ E.p.focus({preventScroll:true}); }catch(e){} if(w.USN_BACK) USN_BACK.sync();
  if(w.UsanLogoLive) UsanLogoLive.mount(E.u,{bare:true});
  if(!calm()) requestAnimationFrame(function(){ if(!box) return; var W=E.cv.offsetWidth, H=E.cv.offsetHeight; halt=rain(E.cv,W,H,function(){ return null; },{x0:84,gap:.05,sec:2.4}); });
}
function close(){ if(!box) return; var b=box; box=null; P=[]; if(halt) halt(); halt=null; if(E.u.__usanLive) E.u.__usanLive.destroy(); E={}; b.remove(); var f=from; from=null; if(f&&f.isConnected&&f.focus) try{ f.focus({preventScroll:true}); }catch(e){} if(w.USN_BACK) USN_BACK.sync(); }
w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&box&&!box.contains(d.activeElement)){ e.preventDefault(); e.stopImmediatePropagation(); close(); } },true);
V.open=open; V.close=close; V.isOpen=function(){ return !!box; }; V.relang=function(){ name(); paint(); };

/* ═ 길게 누르기 ═ */
var at=null, timer=0, lag=0, held=0, tap=0;
function name(){ var t=T('name')+' · '+T('hint'); if(btn){ sign.title=(sign.title||'').split(' · ')[0]+' · '+T('hint'); sign.setAttribute('aria-keyshortcuts','Shift+Enter'); } else { umb.setAttribute('aria-label',t); umb.title=T('hint'); } }
if(!btn){ sign.removeAttribute('aria-hidden'); sign.querySelector('b').setAttribute('aria-hidden','true'); umb.setAttribute('role','button'); umb.setAttribute('aria-haspopup','dialog'); umb.tabIndex=0; }
name();
var hot=btn?sign:umb;
function drop(){ clearTimeout(timer); clearTimeout(lag); at=null; }
function cancel(){ if(!at) return; drop(); relax(); }
/* 조작 막대가 숨은 동안에는 첫 손가락이 막대를 깨우느라 서명에 닿지 않는다(unh-idle). 그래서 눌린 요소가 아니라 눌린 자리로 안다. 그 위에 다른 창이나 단추가 있으면 그쪽의 것이다 */
function onUmb(e){ var t=e.target, r=umb.getBoundingClientRect(), m=8; if(!r.width||e.clientX<r.left-m||e.clientX>r.right+m||e.clientY<r.top-m||e.clientY>r.bottom+m) return false; return hot.contains(t)||!(t.closest&&t.closest('button,a[href],input,[role="dialog"],dialog,.usn-menu,.usn-opts,.usn-her')); }
w.addEventListener('pointerdown',function(e){ held=tap=0; if(e.button||!e.isPrimary||box||!e.isTrusted&&!e.usnTest||!onUmb(e)||V.busy()) return; if(!btn) e.stopImmediatePropagation(); drop(); settle();   /* 지도는 그 손가락으로 지도를 끌거나 핀을 누르지 않는다 */
  at={x:e.clientX,y:e.clientY,id:e.pointerId}; if(!calm()) lag=setTimeout(folding,LAG);
  timer=setTimeout(function(){ drop(); held=Date.now(); cancelAnimationFrame(raf); if(!calm()){ pop(); shower(); } if(navigator.vibrate) try{ navigator.vibrate(12); }catch(x){} open(); },HOLD); },{capture:true,passive:true});
w.addEventListener('pointermove',function(e){ if(at&&e.pointerId===at.id&&Math.hypot(e.clientX-at.x,e.clientY-at.y)>SLIP) cancel(); },{capture:true,passive:true});
['pointerup','pointercancel'].forEach(function(n){ w.addEventListener(n,function(e){ if(at&&e.pointerId===at.id){ if(!btn&&n==='pointerup') tap=Date.now(); cancel(); } },{capture:true,passive:true}); });
w.addEventListener('contextmenu',function(e){ if(at||Date.now()-held<1500){ e.preventDefault(); e.stopPropagation(); } },true);
/* 길게 누른 뒤의 click 은 버린다. 짧게 누른 것은 명작관이면 자료 출처(셸이 맡는다), 지도면 여는 법 한 줄 */
w.addEventListener('click',function(e){ if(!held&&!tap||box&&box.contains(e.target)&&!held) return; var h=held, t=tap; held=tap=0; if(Date.now()-(h||t)>4000) return; e.stopImmediatePropagation(); e.preventDefault(); if(!h&&!V.busy()) V.toast(T('hint')); },true);
hot.addEventListener('keydown',function(e){ if(e.key!=='Enter'&&(btn||e.key!==' ')||btn&&!e.shiftKey||e.repeat) return; e.preventDefault(); e.stopPropagation(); if(V.busy()) return; if(!calm()){ pop(); shower(); } open(hot); });
w.addEventListener('resize',function(){ if(box) paint(); });
V.sync();
})(window,document);
