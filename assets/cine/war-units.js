/* 우산노트 · war-units.js v1.1 (2027-01-01) — 지도의 화살표(arrows)를 따라 실제로 움직이는 병기
   · 무엇이 어느 길로 가는지는 episode.json 의 scenes[].units 에만 적는다. 그림은 3D 모형을 32방향으로 구운 판(art/turn/*.webp, 굽는 곳: tools/bake-video-units.html 의 bakeTurn)
       {a:화살표 번호, k:종류, n:대수}
       set:[종류…] 섞인 편대 · from/to 화살표의 일부 구간만(0~1) · pre:{s,ll} 화살표 전에 지나온 길 · wide 옆으로 늘어선 대형(상륙 함대) · until 사라지는 진행률 · hold 출발지에 머문다(실행되지 않은 작전)
   · 화살표와 같은 일정(USAN_DGATE)으로 움직이므로 되감아도 같은 자리다. 다 펼친 화면(탐험 · 해설)에서는 같은 길을 되풀이해 달린다
   · 배는 USAN_SEA 로 바다에만, 전차는 땅에만 둔다. 이름·연도·조작 단추와 겹치면 옆으로 비켜서고, 비킬 곳이 없으면 옅어진다
   · 차선, 방향, 회전 속도는 assets/usan-world/steady.js 가 정한다. 병기는 매 장 자리를 다시 찾지 않고 미리 정한 차선을 따른다
   · '동작 줄이기'에서는 출발지(옅게)와 목적지에 세워 둔다. core-v3.js 는 고치지 않고 무대 그리기(USAN_STAGE.draw)에 이어 그린다 */
(function(){
'use strict';
var W=window, D=document, BASE=(D.currentScript&&D.currentScript.src||'').replace(/[^\/]*$/,''), RAD=Math.PI/180, TAU=Math.PI*2, N=32;
if(/[?&]preview=60(?:&|$)/.test(location.search)) return;
/* 종류 → 화면 길이(px) · 움직이는 곳 */
var KIND={'tank-a':[31,'land'],'tank-b':[31,'land'],fighter:[23,'air'],'bomber-2':[31,'air'],'bomber-4':[34,'air'],carrier:[54,'sea'],battleship:[52,'sea'],destroyer:[36,'sea'],transport:[40,'sea'],lcvp:[22,'sea']};
/* 진영 색: 회색 모형에 곱하는 낮은 채도의 색 · 가장자리 빛 */
var TONE={axis:['#d2b88e','rgba(236,190,132,.55)'],entente:['#a3bccb','rgba(168,206,230,.55)'],soviet:['#b3a6c4','rgba(198,180,230,.55)'],neutral:['#c4c2ba','rgba(226,220,204,.5)']};
function cl(v,a,b){ return v<a?a:(v>b?b:v); } function ss(v){ v=cl(v,0,1); return v*v*(3-2*v); }
function hash(a,b){ var x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x); }
function uv(o,l){ var c=Math.cos(l*RAD); return [c*Math.sin(o*RAD),Math.sin(l*RAD),c*Math.cos(o*RAD)]; }
function dirty(){ var g=W.EXPLORATION_GLOBE; if(g&&g.sg&&g.sg.dirty) g.sg.dirty(); }

/* ═ 그림판 ═ 필요한 종류만 처음 쓸 때 내려받고, 진영마다 한 번 물들여 둔다 */
var IMG={}, SHEET={};
function image(k){ var m=IMG[k]; if(m) return m.ok?m:null; m=IMG[k]=new Image(); m.onload=function(){ m.ok=1; dirty(); }; m.src=BASE+'art/turn/'+k+'.webp?v=1.0'; return null; }
function flat(im,w,h,col){ var c=D.createElement('canvas'), g=c.getContext('2d'); c.width=w; c.height=h; g.drawImage(im,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=col; g.fillRect(0,0,w,h); return c; }
function sheet(k,side){ var id=k+'/'+side; if(SHEET[id]) return SHEET[id]; var im=image(k); if(!im) return null; var w=im.width, h=im.height, T=TONE[side]||TONE.neutral, b=D.createElement('canvas'), g=b.getContext('2d'); b.width=w; b.height=h;
  g.drawImage(im,0,0); g.globalCompositeOperation='multiply'; g.fillStyle=T[0]; g.fillRect(0,0,w,h); g.globalCompositeOperation='destination-in'; g.drawImage(im,0,0);
  var o=D.createElement('canvas'), q=o.getContext('2d'), rim=flat(im,w,h,T[1]), ink=flat(im,w,h,'#070b11'), n; o.width=w; o.height=h;
  for(n=0;n<8;n++) q.drawImage(rim,Math.cos(n*TAU/8)*2.1,Math.sin(n*TAU/8)*2.1); for(n=0;n<8;n++) q.drawImage(ink,Math.cos(n*TAU/8)*1.2,Math.sin(n*TAU/8)*1.2); q.drawImage(b,0,0);
  return SHEET[id]={c:o,sh:ink,f:w/8}; }
function stamp(c,S,which,x,y,an,z){ var i=((Math.round(an/TAU*N)%N)+N)%N, r=an-i*TAU/N; r-=Math.round(r/TAU)*TAU; c.save(); c.translate(x,y); c.rotate(r); c.drawImage(S[which],(i%8)*S.f,(i>>3)*S.f,S.f,S.f,-z/2,-z/2,z,z); c.restore(); }
var PUFF={}; function puff(col){ if(PUFF[col]) return PUFF[col]; var c=D.createElement('canvas'), g=c.getContext('2d'); c.width=c.height=48; var q=g.createRadialGradient(24,24,0,24,24,24); q.addColorStop(0,'rgba('+col+',.9)'); q.addColorStop(.45,'rgba('+col+',.42)'); q.addColorStop(1,'rgba('+col+',0)'); g.fillStyle=q; g.fillRect(0,0,48,48); return PUFF[col]=c; }

/* ═ 한 대 ═ at(뒤로 물러난 거리) → 지나온 자리 {x,y}. mv 0~1 = 지금 빠르기 */
function tank(c,S,x,y,an,L,al,mv,at,d,s,q){ var TR=W.USAN_TRAIL, M=TR&&TR.map, U=q&&q.tier==='ultra';
  if(M&&q.tier!=='off'){ if(U) M.track(c,at,d,L,al); /* 먼지와 매연: assets/usan-world/trail.js */ M.trail(c,'dustWide',at,d,L*1.25,al*.72,s,TR.SOIL[q.soil],U?1.5:.9); M.contact(c,x,y+L*.03,an,L,al*.62,.54,.34); }
  c.globalAlpha=al*.30; stamp(c,S,'sh',x+L*.04,y+L*.06,an,L*1.05); c.globalAlpha=al; stamp(c,S,'c',x,y,an,L*1.04); if(M&&q.tier!=='off'&&mv>.02) M.rise(c,'exhaust',x-Math.cos(an)*L*.40,y-Math.sin(an)*L*.40,L*1.1,q.t,al*mv,s*.37,U?1.2:.6); }
function plane(c,S,x,y,an,L,al,at,t,s,still){ var k, i;
  /* 땅에 떨어진 그림자가 멀수록 높이 난다 */ c.globalAlpha=al*.30; stamp(c,S,'sh',x+L*.34,y+L*.66,an,L*.84);
  /* 양 날개 끝의 얇은 비행운 */ if(!still){ c.lineWidth=.9; c.lineCap='round'; for(k=-1;k<2;k+=2){ var px=null; for(i=0;i<9;i++){ var q=at(L*.12+i*L*.34); if(!q) break; var X=q.x-Math.sin(an)*k*L*.30, Y=q.y+Math.cos(an)*k*L*.30; if(px){ c.globalAlpha=al*.46*(1-i/9); c.strokeStyle='#e9f1f6'; c.beginPath(); c.moveTo(px[0],px[1]); c.lineTo(X,Y); c.stroke(); } px=[X,Y]; } } }
  c.globalAlpha=al; stamp(c,S,'c',x,y,an,L); }
/* 프로펠러 원판: 단발 전투기만(폭격기는 모형에 있다) */
function prop(c,x,y,an,L,al,t){ c.save(); c.translate(x+Math.cos(an)*L*.47,y+Math.sin(an)*L*.47); c.rotate(an); c.globalAlpha=al*.46; c.strokeStyle='#dfe7ec'; c.lineWidth=1; c.beginPath(); c.ellipse(0,0,L*.03,L*.15,0,0,TAU); c.stroke(); c.restore(); }
function ship(c,S,x,y,an,L,al,mv,wl,t,s){ c.save(); c.translate(x,y+(mv>.02?Math.sin(t*1.38+s*2.1)*.35:0)); c.rotate(an);
  if(mv>.02&&wl>.05){ var B=L*.105, T=L*1.55*wl, g=c.createLinearGradient(-T-L*.4,0,-L*.2,0), k, i; g.addColorStop(0,'rgba(226,238,244,0)'); g.addColorStop(1,'rgba(232,242,247,.46)'); c.globalAlpha=al*mv; c.fillStyle=g;
    /* 배 뒤로 넓어지는 거품 띠 */ c.beginPath(); c.moveTo(-L*.42,-B*.55); c.quadraticCurveTo(-L*.42-T*.5,-B*.75,-L*.42-T,-B*1.15); c.lineTo(-L*.42-T,B*1.15); c.quadraticCurveTo(-L*.42-T*.5,B*.75,-L*.42,B*.55); c.closePath(); c.fill();
    /* 뱃머리에서 갈라지는 물결 */ g=c.createLinearGradient(-L*.95,0,L*.5,0); g.addColorStop(0,'rgba(232,242,247,0)'); g.addColorStop(1,'rgba(240,247,250,.55)'); c.strokeStyle=g; c.lineWidth=Math.max(.8,L*.02); for(k=-1;k<2;k+=2){ c.beginPath(); c.moveTo(L*.50,0); c.quadraticCurveTo(L*.1,k*B*1.5,-L*.95*Math.max(.4,wl),k*B*3.1); c.stroke(); }
    c.fillStyle='#eef5f8'; for(i=0;i<7;i++){ var u=(t*.5+i/7+hash(s,i))%1; c.globalAlpha=al*mv*.5*(1-u); c.beginPath(); c.arc(-L*.45-u*T*.7,(hash(i,s+5)-.5)*B*1.8,L*.012*(1+u*1.6),0,TAU); c.fill(); } }
  c.restore(); c.globalAlpha=al*.45; stamp(c,S,'sh',x+L*.02,y+L*.05,an,L*1.04); c.globalAlpha=al; stamp(c,S,'c',x,y,an,L*1.04); }

/* ═ 길 ═ 엔진이 그리는 화살표와 같은 곡선(war-fx 의 bow). 앞에 이은 길까지 한 줄로 만든다 */
function even(L,n){ var c=[0], i, o=[], k=1; for(i=1;i<L.length;i++) c.push(c[i-1]+Math.hypot((L[i][0]-L[i-1][0])*.64,L[i][1]-L[i-1][1])); var T=c[c.length-1]||1; for(i=0;i<n;i++){ var x=T*i/(n-1); while(k<c.length-1&&c[k]<x) k++; var f=cl((x-c[k-1])/((c[k]-c[k-1])||1),0,1); o.push([L[k-1][0]+(L[k][0]-L[k-1][0])*f,L[k-1][1]+(L[k][1]-L[k-1][1])*f]); } return o; }
function bow(L){ var q=L, o=[], n; if(L.length===2){ var dx=L[1][0]-L[0][0], dy=L[1][1]-L[0][1], s=dx<0?-1:1; q=[L[0],[(L[0][0]+L[1][0])/2-dy*.14*s,(L[0][1]+L[1][1])/2+dx*.09*s],L[1]]; } if(q.length!==3) return even(q,41);
  for(n=0;n<=40;n++){ var t=n/40, a=(1-t)*(1-t), b=2*t*(1-t), c=t*t, m=[2*q[1][0]-(q[0][0]+q[2][0])/2,2*q[1][1]-(q[0][1]+q[2][1])/2]; o.push([a*q[0][0]+b*m[0]+c*q[2][0],a*q[0][1]+b*m[1]+c*q[2][1]]); } return o; }
var MEMO={};
function road(key,a,U){ if(MEMO[key]) return MEMO[key]; var A=bow(a.ll), P=A, i0=0, i1=40; if(U.pre){ var b=even(U.pre.ll.concat([A[0]]),21); P=b.slice(0,-1).concat(P); i0=20; i1=60; } if(W.USAN_STEADY&&P.length>6) P=USAN_STEADY.soft(P,3,2); return MEMO[key]={P:P,i0:i0,i1:i1,F:null}; }

/* ═ 비켜서기 ═ */
var DOMR={t:0,L:[]};
function chips(){ /* 지도 위 유물·설명 칩은 엔진 목록에 없어 화면에서 잰다 */ var now=performance.now(); if(now-DOMR.t<450) return DOMR.L; DOMR.t=now; var m=D.getElementById('mapbox'), L=[]; if(m){ var b=m.getBoundingClientRect(); if(!D.documentElement.classList.contains('ux-land')) Array.prototype.forEach.call(D.querySelectorAll(CHIPS),function(e){ var r=e.getBoundingClientRect(); if(r.width>4&&r.height>4&&r.width<b.width*.6&&getComputedStyle(e).visibility!=='hidden') L.push({x:r.left-b.left,y:r.top-b.top,w:r.width,h:r.height}); }); } return DOMR.L=L; }
var CHIPS='.mon.on,.mon-tip.on';
function over(x,y,r,B){ var a=0, i, q, w, h; for(i=0;i<B.length;i++){ q=B[i]; w=Math.min(x+r,q.x+q.w)-Math.max(x-r,q.x); h=Math.min(y+r,q.y+q.h)-Math.max(y-r,q.y); if(w>0&&h>0) a+=w*h; } return a/(4*r*r); }
var ST={}, LAST={i:-1,p:0,t:0}, LOG={}, LP={i:-1,t:0};   /* LP: 순차 공개가 끝나 되풀이로 넘어간 때 */

function draw(c,E){
  var i=W.ROME?ROME.cur():-1, Ep=W.USN&&USN.episode, Q=Ep&&Ep.scenes[i]&&Ep.scenes[i].units, G=W.USAN_DGATE; if(!Q||!G) return;
  var p=G.live(i), still=!!E.reduce, loop=p===null&&!still, win=G.lanes(i), AR=ROME.SCENES[i].arrows||[], now=performance.now(), dt=Math.min(50,now-LAST.t)/1000, SD=W.USAN_STEADY, snap=still||LAST.i!==i||(p!==null&&Math.abs(p-LAST.p)>2.5); if(p!==null||LAST.i!==i) LP.i=-1; else if(LAST.p>=0){ LP.i=i; LP.t=E.t; } LAST={i:i,p:p===null?-1:p,t:now};
  if(snap) ST={}; var u=cl(E.W/820,.86,1.22)*cl(E.H/420,.68,1)*(W.USAN_SCALE?W.USAN_SCALE.k(E.W,E.H):1), lim=1/E.dist+.01, o={x:0,y:0,z:0,w:0}, OB=(E.rects||[]).concat(E.obs||[],chips()), mine=[]; LOG={scene:i,p:p,units:[]};
  function pj(q){ E.proj(uv(q[0],q[1]),o); return o.w>.05&&o.z>lim?[o.x,o.y]:null; }
  Q.forEach(function(U,ui){ var a=AR[U.a]; if(!a||a.off||!win[U.a]) return; var set=U.set||Array.apply(null,Array(U.n||1)).map(function(){ return U.k; }), place=KIND[set[0]][1], w=[win[U.a].k3[0][0],win[U.a].end], R=road(i+'/'+ui,a,U), P=R.P, M=P.length-1;
    var G0=P[Math.round(M/2)], fxq={t:E.t,tier:still||!W.USAN_TRAIL?'off':USAN_TRAIL.tier(),soil:U.soil||(W.USAN_TRAIL?USAN_TRAIL.soil(G0[0],G0[1],U.month||0):'earth')};
    /* 1) 언제: 길 위의 자리 h(0~M), 짙기 al, 빠르기 mv */
    var h, al=1, mv=0, x, to=U.to==null?1:U.to, from=U.from||0, air=place==='air', beyond=0, t0=U.pre?U.pre.s:w[0], ph=(E.t/9.5+ui*.13)%1, lp=LP.i===i?(E.t-LP.t)/9.5+.90:-1, g; if(lp>=0){ /* 목적지에 선 채 옅어진 다음 처음으로 돌아간다 */ if(lp<1&&!(ST[ui]&&ST[ui].vis>.05)) return; ph=lp%1; }
    if(U.hold){ if(p!==null&&!still){ if(p<w[0]) return; al=ss((p-w[0])/3)*(U.until?1-ss((p-U.until)/4):1); } h=0; }
    else if(still){ h=R.i0+(R.i1-R.i0)*to; }
    else if(loop){ al=ss(ph/.06)*(1-ss((ph-.93)/.06)); x=cl(ph/(air?.95:.74),0,1); g=air?x:ss(x); mv=air?1:cl(6*x*(1-x),0,1); h=(U.pre?0:R.i0+(R.i1-R.i0)*from*(air?1:0))*(1-g)+(R.i0+(R.i1-R.i0)*to)*g; }
    else { if(p<t0) return; if(U.until) al*=1-ss((p-U.until)/4); al*=ss((p-t0)/1.4);
      if(p<w[0]){ x=(p-t0)/(w[0]-t0); h=R.i0*x; mv=1; }
      else { x=(p-w[0])/(w[1]-w[0]); if(air){ g=x<.5?ss(x):.5+1.5*(x-.5); if(g<from) return; if(from) al*=ss((g-from)/.08); beyond=Math.max(0,g-1); al*=1-ss((g-1.06)/.34); mv=1; } else { g=ss(x)*to; mv=x<1?cl(6*x*(1-x)*1.2,0,1):0; } h=R.i0+(R.i1-R.i0)*Math.min(1,g); } }
    if(al<.01) return;
    /* 2) 어디: 길을 화면에 펴고 px 로 잰다 */
    var r=[], cum=[0], j; for(j=0;j<=M;j++) r.push(pj(P[j])); for(j=1;j<=M;j++) cum.push(cum[j-1]+(r[j]&&r[j-1]?Math.hypot(r[j][0]-r[j-1][0],r[j][1]-r[j-1][1]):0)); var PL=cum[M]; if(PL<4) return;
    function at(d){ var k=1; if(d>PL){ var A=r[M-1], B=r[M]; if(!A||!B) return null; var l=Math.hypot(B[0]-A[0],B[1]-A[1])||1; return {x:B[0]+(B[0]-A[0])/l*(d-PL),y:B[1]+(B[1]-A[1])/l*(d-PL),f:M}; } if(d<0) return null; while(k<M&&cum[k]<d) k++; var a0=r[k-1], b0=r[k], f=(d-cum[k-1])/((cum[k]-cum[k-1])||1); if(!a0||!b0) return null; return {x:a0[0]+(b0[0]-a0[0])*f,y:a0[1]+(b0[1]-a0[1])*f,f:k-1+f}; }
    function ll(d){ var q=at(cl(d,0,PL)); if(!q) return null; var k=Math.min(M-1,Math.floor(q.f)), f=q.f-k; return [P[k][0]+(P[k+1][0]-P[k][0])*f,P[k][1]+(P[k+1][1]-P[k][1])*f]; }
    var L0=KIND[set[0]][0]*u, fl=Math.min(M-1,Math.floor(h)), head=cum[fl]+(cum[fl+1]-cum[fl])*(h-fl)+beyond*PL; if(!U.hold&&!air) head-=L0*.5+9*u; if(U.hold) head=L0*.6;
    var rows=set.length<2?0:Math.ceil((set.length-1)/2), gap=L0*(place==='sea'?1.02:air?.74:1.16), lat=L0*(place==='sea'?.60:air?.82:.50); if(place==='land'&&rows) gap=Math.max(L0*.92,Math.min(gap,PL*.8/rows)); if(place==='sea'&&rows) gap=Math.max(L0*.62,Math.min(gap,PL*.34/rows)); if(U.hold) gap=0;
    if(!snap&&!loop&&mv===0&&head<L0*.3) head=L0*.3; if(still||mv===0) head=Math.max(head,Math.min(PL,L0*.55));
    var F=place==='air'||!W.USAN_SEA?null:(R.F||(R.F=USAN_SEA.field(P))), c0=ll(head), z0=c0&&pj(c0), z1=c0&&pj([c0[0],c0[1]+.1]), ppd=z0&&z1?Math.max(1,Math.hypot(z1[0]-z0[0],z1[1]-z0[1])*10):20;
    function spot(n,off,dd){ var row=n?Math.ceil(n/2):0, sd=n?(n%2?-1:1):0, side=U.wide?sd*row*L0*.40:U.hold?(n-(set.length-1)/2)*L0*.62:sd*lat*(air?row*.62:1)*(set.length===2?.0:1), d=head+(dd||0)-(set.length===2?n:U.wide?row*.42:row)*gap, q=at(d); if(!q) return null; var wd=air?Math.max(12,L0):7, e0=at(Math.max(0,d-wd)), e1=at(d+wd)||q; if(!e0) e0=q; var an=Math.atan2(e1.y-e0.y,e1.x-e0.x), s=side+off, L=KIND[set[n]][0]*u; return {x:q.x-Math.sin(an)*s,y:q.y+Math.cos(an)*s,an:an,d:d,s:s,off:off,f:q.f,L:L,k:set[n]}; }
    /* 배는 바다로, 전차는 땅으로: 확대 정도와 비켜선 폭을 눈금으로 나눠 차선을 한 번씩만 셈하고, 눈금 사이는 고르게 섞는다 */
    var LV=Math.log(ppd)/Math.log(1.3), l0=Math.floor(LV), lf=LV-l0, US=L0*.3;
    function track(n,base,oi,lv,L){ var id=n+'/'+lv+'/'+oi, T=R.T||(R.T={}); if(T[id]) return T[id]; var px=Math.pow(1.3,lv); return T[id]=SD.lane(F,P,(base+oi*US)/px,(place==='sea'?L*.5:L*.36)/px,place); }
    function seat(v,n,base,off,f){ var o0=Math.floor(off/US), of=off/US-o0, x=0, y=0, z=0, d=0; [[l0,1-lf],[l0+1,lf]].forEach(function(a){ [[o0,1-of],[o0+1,of]].forEach(function(b){ var w=a[1]*b[1]; if(w<.002) return; var T=track(n,Math.round(base*4)/4,b[0],a[0],v.L), i=Math.min(M-1,Math.floor(f)), k=f-i; x+=w*(T.Q[i][0]+(T.Q[i+1][0]-T.Q[i][0])*k); y+=w*(T.Q[i][1]+(T.Q[i+1][1]-T.Q[i][1])*k); z+=w*(T.Z[i]+(T.Z[i+1]-T.Z[i])*k); d+=w; }); }); return [x/d,y/d,z/d]; }
    function settle(v,n){ if(!F||!v) return v; var base=v.s-v.off, q=seat(v,n,base,v.off,cl(v.f,0,M)), z=pj(q), w=Math.max(9,v.L*.55), a=at(Math.max(0,v.d-w)), b=at(Math.min(PL,v.d+w)); if(!z) return null; if(F.d(q[0],q[1])*(place==='sea'?1:-1)<0) return null;
      if(a&&b){ var A=pj(seat(v,n,base,v.off,cl(a.f,0,M))), B=pj(seat(v,n,base,v.off,cl(b.f,0,M))); if(A&&B&&Math.hypot(B[0]-A[0],B[1]-A[1])>2) v.an=Math.atan2(B[1]-A[1],B[0]-A[0]); } v.far=Math.hypot(z[0]-v.x,z[1]-v.y)/v.L; v.L*=place==='sea'?q[2]:1; v.ll=[q[0],q[1]]; v.x=z[0]; v.y=z[1]; return v; }
    /* 글자와 단추를 비켜서는 폭: 0.6초마다 한 번만 다시 고르고, 뚜렷이 나을 때만 옮기며, 천천히 미끄러진다 */
    var key=ui, st=ST[key], best=0, bc=1e9, cur=1e9, all=OB.concat(mine);
    if(!st||now>st.next) { [0,.3,-.3,.6,-.6,.9,-.9].forEach(function(m){ var cost=Math.abs(m)*.55, n, v; for(n=0;n<set.length;n++) for(j=0;j<2;j++){ v=spot(n,m*L0,j&&mv?L0*1.1:0); if(!v) continue; if(place!=='air') v=settle(v,n); if(!v){ cost+=.8; continue; } cost+=over(v.x,v.y,v.L*.46,all)*(j?1.2:2.6)+(place==='land'?(v.far||0)*2:0); if(!mv) break; } if(st&&Math.abs(m*L0-st.want)<.5) cur=cost; if(cost<bc){ bc=cost; best=m*L0; } });
      if(!st) st=ST[key]={off:best,want:best,an:[],al:[]}; else if(bc<cur-.45) st.want=best; st.next=now+600; }
    if(p!==null) st.vis=al; st.off=snap?st.want:SD.glide(st.off,st.want,L0*.45,dt);
    /* 3) 그린다: 뒤에서 앞으로 */
    for(var n=set.length-1;n>=0;n--){ var v=settle(spot(n,st.off),n); if(!v) continue; var S=sheet(v.k,a.color); if(!S) continue; /* 회전 속도의 마지막 안전망 */ v.an=st.an[n]=st.an[n]==null||snap||loop&&mv<.02?v.an:SD.turn(st.an[n],v.an,air?'plane':place==='sea'?'ship':'tank',dt); var fade=al*(place==='sea'?1-ss((v.far-1)/.6):1)*(st.al[n]=st.al[n]==null||snap?1-ss((over(v.x,v.y,v.L*.42,OB)-.03)/.13):SD.glide(st.al[n],1-ss((over(v.x,v.y,v.L*.42,OB)-.03)/.13),3,dt*2))*(v.d<L0*.3&&!still?ss(v.d/(L0*.3)):1); mine.push({x:v.x-v.L*.4,y:v.y-v.L*.4,w:v.L*.8,h:v.L*.8}); LOG.units.push([ui,n,v.k,Math.round(v.x),Math.round(v.y),Math.round(v.L),+fade.toFixed(2),+over(v.x,v.y,v.L*.42,OB).toFixed(2),v.ll||null]); if(fade<.02) continue; if(W.__SEALOG&&F){ /* 규격 M01 · M02 검사용: 실제로 그린 자리만 */ var sd=F.d(v.ll[0],v.ll[1]); __SEALOG.push(place==='sea'?{k:'unit'+ui+'/'+n,d:sd,ll:v.ll}:{k:'army-unit'+ui+'/'+n,n:1,sea:sd>0?1:0,ll:v.ll}); } paint(c,S,v,fade,mv,n); }
    /* 동작 줄이기: 출발지에 옅은 한 대 */
    if(still&&!U.hold&&PL>L0*3.4){ var keep=head; head=L0*.55; v=settle(spot(0,0),0); head=keep; S=v&&sheet(v.k,a.color); if(S&&over(v.x,v.y,v.L*.42,OB)<.06) paint(c,S,v,.46,0,0); }
    function paint(c,S,v,fade,mv,n){ var s=ui*7+n, back=function(b){ var q=at(v.d-b), e=q&&at(v.d-b+4)||q; if(!q) return null; var an=Math.atan2(e.y-q.y,e.x-q.x); return {x:q.x-Math.sin(v.an)*v.s+(F?v.x-(v.bx==null?(v.bx=at(v.d).x-Math.sin(v.an)*v.s):v.bx):0),y:q.y+Math.cos(v.an)*v.s+(F?v.y-(v.by==null?(v.by=at(v.d).y+Math.cos(v.an)*v.s):v.by):0)}; };
      if(place==='air'){ plane(c,S,v.x,v.y,v.an,v.L,fade,back,E.t,s,still); if(v.k==='fighter') prop(c,v.x,v.y,v.an,v.L,fade,still?0:E.t); }
      else if(place==='sea'){ var wl=0; if(mv>.02) for(wl=1;wl>.1;wl-=.18){ var ok=1; for(var m=1;m<=4;m++){ var y=v.L*(.4+1.55*wl*m/4)/ppd; if(F.d(v.ll[0]-Math.cos(v.an)*y/F.k,v.ll[1]+Math.sin(v.an)*y)<0) ok=0; } if(ok) break; } ship(c,S,v.x,v.y,v.an,v.L,fade,mv,wl,E.t,s); if(W.USAN_TRAIL&&fxq.tier!=='off'&&!still&&v.k!=='lcvp') USAN_TRAIL.map.rise(c,'funnel',v.x+Math.cos(v.an)*v.L*.04,v.y+Math.sin(v.an)*v.L*.04-v.L*.05,v.L*.8,E.t,fade*.8,s*.37,fxq.tier==='ultra'?1.2:.6); }
      else tank(c,S,v.x,v.y,v.an,v.L,fade,mv,back,v.d,s,fxq); }
  });
  c.globalAlpha=1;
}

/* ═ 붙이기 ═ 원래 있던 항공대·함대 연출(reveal.scenes[].fx)도 같은 모형으로 그린다 */
function sideOf(col){ var C=USN.episode.reveal.colors||{}, k; for(k in C) if(C[k][0]===col[0]&&C[k][2]===col[2]) return k; return 'neutral'; }
function join(){ var SG=W.USAN_STAGE, was=SG.draw, A=W.USN_WARART; SG.draw=function(c,E){ if(was) was(c,E); c.save(); try{ draw(c,E); }catch(e){ if(!draw.bad){ draw.bad=1; if(W.console) console.info('[war-units]',e&&e.stack||e); } } c.restore(); };
  if(A){ var s0=A.ship, p0=A.plane; A.ship=function(c,kind,x,y,an,L,col,al,t,wk){ var S=KIND[kind]&&sheet(kind,sideOf(col)); if(!S) return s0(c,kind,x,y,an,L,col,al,t,wk); c.save(); ship(c,S,x,y,an,L,al,1,wk==null?1:wk,t||0,Math.round(L)); c.restore(); };
    A.plane=function(c,x,y,an,L,col,al){ var S=sheet('fighter',sideOf(col)), t=performance.now()/1000; if(!S) return p0(c,x,y,an,L,col,al); c.save(); plane(c,S,x,y,an,L,al,function(b){ return {x:x-Math.cos(an)*b,y:y-Math.sin(an)*b}; },t,0,false); prop(c,x,y,an,L,al,t); c.restore(); }; }
  dirty(); }
var tries=0; (function wait(){ var U=W.USN; if(U&&U.loaded&&U.episode&&W.USAN_STAGE&&USAN_STAGE.draw&&W.USAN_DGATE){ if(U.episode.scenes.some(function(s){ return s.units; })) join(); return; } if(tries++<900) setTimeout(wait,60); })();
W.USN_WARUNITS={version:'1.1',log:function(){ return LOG; }};
})();
