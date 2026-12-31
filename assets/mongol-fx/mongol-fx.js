/* 우산노트 · mongol-fx.js v1.0 (2026-12-31) — 몽골 제국 편 전용 지도 위 그림. 엔진(assets/core-v3.js)은 고치지 않는다
   쓰는 법   <script defer src="assets/mongol-fx/mongol-fx.js?v=1.0"></script> 를 core-v3.js 다음 줄에 둔다
   하는 일   엔진의 무대 그리기(USAN_STAGE.draw) 바로 앞에 한 겹을 더 그린다. 같은 카메라·같은 진행률(USAN_DGATE)이라 되감아도 같은 그림이다
   일정      episode.json 의 reveal.scenes[].fx 에 엔진이 모르는 이름으로 적는다
     ['horde', 시작%, 끝%, 진군로 번호, 색, 수, 종류]        기마군(종류를 적으면 창기병·보병)이 진군로를 따라 간다
     ['clash', 시작%, 끝%, [경도,위도], [종류,색,수], [종류,색,수], 'a'|'b'] 종류 = archer(궁기병) · lancer(창기병) · foot(보병)
     ['ring',  시작%, 끝%, [경도,위도], 색, 수, 성 모양]          기마군이 성을 돌며 에워싼다. 성 모양 = cn · isl · rus · fort
     ['yam',   시작%, 끝%, [진군로 번호…], 역 사이 각도]          역참길: 등불이 하나씩 켜지고 전령의 불빛이 역에서 역으로 달린다
   규칙      캔버스 해상도는 엔진을 따른다(DPR 1.5 이하). 그림은 코드로만 그린다(그림 파일 0). 기병·성의 수와 크기는 모식 표현이다. 배는 그리지 않는다 */
(function(){
'use strict';
var doc=document, S=5, SPR={}, TAU=Math.PI*2, RAD=Math.PI/180;   /* S: 그림 한 장을 화면 크기의 약 5배로 미리 그려 흐려지지 않게 한다 */
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function ss(a,b,x){ x=clamp((x-a)/((b-a)||1e-9),0,1); return x*x*(3-2*x); }
function hash(a,b){ var x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x); }
function U(o,l){ var c=Math.cos(l*RAD); return [c*Math.sin(o*RAD),Math.sin(l*RAD),c*Math.cos(o*RAD)]; }
function hex(h){ var n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function mix(a,b,t){ var x=hex(a),y=hex(b); return 'rgb('+[0,1,2].map(function(i){ return Math.round(x[i]+(y[i]-x[i])*t); }).join(',')+')'; }

/* ═ 기병 ═ 44×38 칸, 오른쪽을 본다. 6장의 달리는 자세 */
var COAT=[['#6b4426','#3b2414'],['#8a5a30','#4a2d17'],['#4a3526','#261a12'],['#9c7a52','#5b442b']];
function horse(c,f,coat){
  var A=coat[0], B=coat[1], ph=f/6*TAU, bob=Math.sin(ph)*.7;
  function leg(x,y,sw,len,back,far){ var a=Math.sin(ph+sw)*.95+(back?-.12:.12), b=Math.max(0,Math.cos(ph+sw))*1.15*(back?-1:1), kx=x+Math.sin(a)*len*.52, ky=y+Math.cos(a)*len*.52, hx=kx+Math.sin(a-b)*len*.52, hy=ky+Math.cos(a-b)*len*.52;
    c.strokeStyle=far?B:A; c.lineWidth=2.1; c.beginPath(); c.moveTo(x,y); c.lineTo(kx,ky); c.stroke(); c.lineWidth=1.25; c.beginPath(); c.moveTo(kx,ky); c.lineTo(hx,hy); c.stroke(); c.fillStyle='#17100a'; c.beginPath(); c.arc(hx,hy,.95,0,TAU); c.fill(); }
  c.lineCap='round'; c.lineJoin='round'; c.save(); c.translate(0,bob);
  leg(14.6,23.6,2.5,11.4,true,true); leg(28.2,23.4,.5,11.4,false,true);
  /* 꼬리 */ c.fillStyle=B; c.beginPath(); c.moveTo(11.4,18.6); c.bezierCurveTo(6.5,17,3.6,19.4+bob,.8,23.6-bob*1.4); c.bezierCurveTo(4.6,22.6,7.4,23,11.6,21.4); c.fill();
  /* 몸통과 목 */ var g=c.createLinearGradient(0,12,0,27); g.addColorStop(0,mix('#f3d9a8',A,.62)); g.addColorStop(.35,A); g.addColorStop(1,B); c.fillStyle=g; c.beginPath(); c.moveTo(11,20.4); c.bezierCurveTo(11,16.6,14.6,15.6,18,16.4); c.bezierCurveTo(22,17.2,25,16.6,27.4,14.8); c.lineTo(33.2,6.6); c.bezierCurveTo(34,5.4,35.2,5,36,5.6); c.lineTo(41.2,10.2); c.bezierCurveTo(41.9,11,41.4,12.4,40.2,12.4); c.lineTo(36.2,11.6); c.bezierCurveTo(34.4,14.8,33,18.4,31.8,21.6); c.bezierCurveTo(30.4,25.4,26.6,25.6,22.6,24.6); c.bezierCurveTo(18.6,24.2,17,26.2,14,25.4); c.bezierCurveTo(11.8,24.8,11,23,11,20.4); c.fill();
  c.fillStyle=B; c.beginPath(); c.moveTo(34.4,5.6); c.lineTo(34.9,3.2); c.lineTo(36,5.4); c.fill();
  /* 갈기 */ c.beginPath(); c.moveTo(34.2,5.2); c.bezierCurveTo(30.6,6.6,28,10,26,15.4); c.bezierCurveTo(24.6,13.8+bob,25.4,10,28.4,7.4); c.bezierCurveTo(30.4,5.6,32.4,4.8,34.2,5.2); c.fill();
  c.fillStyle='#0d0906'; c.beginPath(); c.arc(37.2,8.4,.5,0,TAU); c.fill(); c.strokeStyle='#d9b26a'; c.lineWidth=.55; c.beginPath(); c.moveTo(38.6,11.6); c.lineTo(37.6,7.2); c.moveTo(38.4,11.2); c.lineTo(28.4,16.2); c.stroke();
  leg(16.2,24,3.6,11.8,true,false); leg(29.6,23.6,1.6,11.8,false,false); c.restore(); return bob;
}
function rider(c,bob,kind,col,f){
  var D=mix(col,'#120d0a',.45), H=mix(col,'#fff3d6',.42), g; c.save(); c.translate(0,bob);
  /* 안장 깔개와 다리 */ c.fillStyle=mix(col,'#1a120c',.6); c.beginPath(); c.moveTo(16.6,16.4); c.lineTo(26,16.2); c.lineTo(25.2,22.4); c.lineTo(17.6,22.4); c.closePath(); c.fill(); c.strokeStyle='#d9b26a'; c.lineWidth=.5; c.stroke();
  c.fillStyle=D; c.beginPath(); c.moveTo(19.4,14.4); c.lineTo(24.4,14.4); c.lineTo(26.4,21); c.lineTo(23.2,21.8); c.lineTo(20.4,18.4); c.fill(); c.fillStyle='#2a1a10'; c.beginPath(); c.moveTo(23.2,21.2); c.lineTo(26.4,20.6); c.lineTo(28.4,24.8); c.lineTo(24.4,24.8); c.fill();
  /* 화살통 */ if(kind==='archer'){ c.fillStyle='#4a2c18'; c.save(); c.translate(17.6,13); c.rotate(-.5); c.fillRect(-1.5,-1,3,7); c.strokeStyle='#efe2c0'; c.lineWidth=.5; for(var i=-1;i<2;i++){ c.beginPath(); c.moveTo(i,-1); c.lineTo(i*1.2,-3.6); c.stroke(); } c.restore(); }
  /* 윗옷 */ g=c.createLinearGradient(17,4,27,16); g.addColorStop(0,H); g.addColorStop(.45,col); g.addColorStop(1,D); c.fillStyle=g; c.beginPath(); c.moveTo(18.4,16); c.bezierCurveTo(17.6,11.6,18.6,8.2,20.8,7); c.lineTo(24.6,7); c.bezierCurveTo(26.4,8.6,26.6,12.4,25.6,16); c.closePath(); c.fill(); c.fillStyle='#e9c878'; c.fillRect(18.3,12.7,7.8,1.15);
  /* 머리와 모자 */ c.fillStyle='#d9a77a'; c.beginPath(); c.ellipse(23,4.6,1.95,2.2,0,0,TAU); c.fill();
  if(kind==='archer'){ c.fillStyle='#2b1a10'; c.beginPath(); c.ellipse(22.7,3.2,3.1,1.15,-.08,0,TAU); c.fill(); g=c.createLinearGradient(20,-2,25,3); g.addColorStop(0,H); g.addColorStop(1,D); c.fillStyle=g; c.beginPath(); c.moveTo(20.2,2.7); c.quadraticCurveTo(21.4,-.6,22.5,-2.4); c.quadraticCurveTo(23.8,-.6,25.2,2.5); c.fill(); }
  else { g=c.createLinearGradient(20,-1,25,4); g.addColorStop(0,'#eef3f8'); g.addColorStop(1,'#71808f'); c.fillStyle=g; c.beginPath(); c.moveTo(20.4,4); c.quadraticCurveTo(20.6,.4,22.8,-1.8); c.quadraticCurveTo(25,.4,25.3,4); c.fill(); }
  c.strokeStyle=col; c.lineWidth=2; c.lineCap='round';
  if(kind==='archer'){ /* 뒤로 휜 활을 당긴다 */ c.beginPath(); c.moveTo(24,8.6); c.lineTo(30.6,7.8); c.stroke(); c.beginPath(); c.moveTo(21.4,8.8); c.lineTo(23.8,7.2); c.stroke(); c.strokeStyle='#8a4f22'; c.lineWidth=1.05; c.beginPath(); c.moveTo(30.2,.6); c.quadraticCurveTo(33.8,3.2,30.9,7.8); c.quadraticCurveTo(33.6,12.4,29.8,14.8); c.stroke(); c.strokeStyle='#f3ead2'; c.lineWidth=.38; c.beginPath(); c.moveTo(30.2,.6); c.lineTo(24,7.6); c.lineTo(29.8,14.8); c.stroke(); c.lineWidth=.6; c.beginPath(); c.moveTo(24,7.6); c.lineTo(35,7.6); c.stroke(); c.fillStyle='#eef3f8'; c.beginPath(); c.moveTo(36.6,7.6); c.lineTo(34.4,6.7); c.lineTo(34.4,8.5); c.fill(); }
  else { c.beginPath(); c.moveTo(22.6,9); c.lineTo(26.4,11.2); c.stroke(); c.strokeStyle='#c9a26a'; c.lineWidth=.9; c.beginPath(); c.moveTo(13,17.4); c.lineTo(41,2); c.stroke(); c.fillStyle='#eef3f8'; c.beginPath(); c.moveTo(43.4,.6); c.lineTo(39.8,1.6); c.lineTo(41,3.4); c.fill(); c.fillStyle=col; c.beginPath(); c.moveTo(38.8,3.2); c.lineTo(33.8,3.2+Math.sin(f)*.5); c.lineTo(36.2,6.2); c.fill(); c.fillStyle=mix(col,'#ffffff',.2); c.beginPath(); c.ellipse(21,12,2.6,3.4,.1,0,TAU); c.fill(); c.strokeStyle='#e9d9b0'; c.lineWidth=.5; c.stroke(); }
  c.restore();
}
function foot(c,col,f){ var D=mix(col,'#120d0a',.5), s=Math.sin(f/6*TAU)*2, g; c.lineCap='round'; c.strokeStyle='#241a14'; c.lineWidth=2; c.beginPath(); c.moveTo(21,25); c.lineTo(19.4+s,34.6); c.moveTo(23.4,25); c.lineTo(25-s,34.6); c.stroke();
  g=c.createLinearGradient(17,11,27,27); g.addColorStop(0,mix(col,'#fff3d6',.4)); g.addColorStop(.5,col); g.addColorStop(1,D); c.fillStyle=g; c.beginPath(); c.moveTo(18.6,13); c.lineTo(26,13); c.lineTo(27.4,27); c.lineTo(17.2,27); c.closePath(); c.fill(); c.fillStyle='#d9a77a'; c.beginPath(); c.ellipse(22.6,9.6,2.3,2.6,0,0,TAU); c.fill(); g=c.createLinearGradient(20,3,25,9); g.addColorStop(0,'#eef3f8'); g.addColorStop(1,'#6d7b89'); c.fillStyle=g; c.beginPath(); c.moveTo(19.6,9); c.quadraticCurveTo(20,4.8,22.6,3); c.quadraticCurveTo(25.2,4.8,25.6,9); c.fill();
  c.strokeStyle='#c9a26a'; c.lineWidth=1; c.beginPath(); c.moveTo(30,34); c.lineTo(30,4); c.stroke(); c.fillStyle='#eef3f8'; c.beginPath(); c.moveTo(30,.6); c.lineTo(28.6,5); c.lineTo(31.4,5); c.fill(); g=c.createLinearGradient(24,15,31,27); g.addColorStop(0,mix(col,'#ffffff',.35)); g.addColorStop(1,D); c.fillStyle=g; c.beginPath(); c.ellipse(27,20.4,3.7,5.6,0,0,TAU); c.fill(); c.strokeStyle='#e9d9b0'; c.lineWidth=.7; c.stroke(); }
function sprite(kind,col,f,v){ var id=kind+col+f+'/'+v; if(SPR[id]) return SPR[id]; var cv=doc.createElement('canvas'); cv.width=46*S; cv.height=40*S; var c=cv.getContext('2d'); c.scale(S,S); c.translate(1,2.6);
  if(kind==='foot') foot(c,col,f); else { var b=horse(c,f,COAT[v%COAT.length]); rider(c,b,kind,col,f); }
  /* 위에서 드는 금빛 */ c.globalCompositeOperation='source-atop'; var g=c.createLinearGradient(0,-2,0,30); g.addColorStop(0,'rgba(255,226,160,.42)'); g.addColorStop(.4,'rgba(255,214,140,.08)'); g.addColorStop(1,'rgba(8,10,20,.30)'); c.fillStyle=g; c.fillRect(-4,-4,60,60); return SPR[id]=cv; }

/* ═ 성 ═ 64×44 칸. 지역마다 다른 성벽의 모양만 보인다(특정 건물이 아니다) */
function city(kind){ var id='city'+kind; if(SPR[id]) return SPR[id]; var cv=doc.createElement('canvas'); cv.width=66*S; cv.height=46*S; var c=cv.getContext('2d'); c.scale(S,S); c.translate(1,1);
  function box(x,y,w,h,a,b){ var g=c.createLinearGradient(x,y,x+w*.6,y+h); g.addColorStop(0,a); g.addColorStop(1,b); c.fillStyle=g; c.fillRect(x,y,w,h); } function crn(x,y,w,n,a){ c.fillStyle=a; for(var i=0;i<n;i++) c.fillRect(x+i*w/n,y-1.7,w/n*.56,1.8); } function gate(x,y,w,h){ c.fillStyle='#1d130c'; c.beginPath(); c.moveTo(x-w/2,y); c.lineTo(x-w/2,y-h*.55); c.arc(x,y-h*.55,w/2,Math.PI,0); c.lineTo(x+w/2,y); c.fill(); }
  function roof(x,y,w,h){ var g=c.createLinearGradient(0,y-h,0,y); g.addColorStop(0,'#6f8791'); g.addColorStop(1,'#2c3a44'); c.fillStyle=g; c.beginPath(); c.moveTo(x-w/2,y); c.quadraticCurveTo(x-w*.3,y-h*.35,x-w*.2,y-h); c.lineTo(x+w*.2,y-h); c.quadraticCurveTo(x+w*.3,y-h*.35,x+w/2,y); c.quadraticCurveTo(x,y-h*.18,x-w/2,y); c.fill(); c.strokeStyle='#e0b45c'; c.lineWidth=.5; c.beginPath(); c.moveTo(x-w*.2,y-h); c.lineTo(x+w*.2,y-h); c.stroke(); }
  if(kind==='cn'){ box(4,25,56,15,'#a79a86','#5f5444'); crn(4,25,56,18,'#a79a86'); [9,55].forEach(function(x){ box(x-5,19,10,21,'#b8aa94','#5f5444'); box(x-3.6,13.6,7.2,5.4,'#a5432f','#5c2216'); roof(x,14,11.6,4.6); }); box(23,21,18,19,'#b8aa94','#64584a'); box(25,13,14,8,'#b04a34','#5c2216'); roof(32,14,20,5.2); box(27,6.4,10,3.4,'#b04a34','#5c2216'); roof(32,7,15,5); gate(32,40,5.6,9); }
  else if(kind==='isl'){ box(4,24,56,16,'#d9b583','#8a6338'); crn(4,24,56,20,'#d9b583'); [6,20,44,58].forEach(function(x){ var g=c.createLinearGradient(x-4,0,x+4,0); g.addColorStop(0,'#e6c695'); g.addColorStop(1,'#80592f'); c.fillStyle=g; c.fillRect(x-3.8,18,7.6,22); crn(x-3.8,18,7.6,4,'#e6c695'); }); box(25,18,14,22,'#e2c08c','#8f6839'); var g=c.createRadialGradient(29.5,9.5,1,32,14,9); g.addColorStop(0,'#f1d9ae'); g.addColorStop(1,'#93683a'); c.fillStyle=g; c.beginPath(); c.moveTo(25.6,18); c.bezierCurveTo(24.6,11,29.4,8,32,5); c.bezierCurveTo(34.6,8,39.4,11,38.4,18); c.fill(); gate(32,40,6,12); box(50,7,3.2,17,'#e6c695','#8f6839'); }
  else if(kind==='rus'){ c.fillStyle='#4a3320'; c.beginPath(); c.moveTo(2,40); c.lineTo(8,31); c.lineTo(56,31); c.lineTo(62,40); c.fill(); for(var i=0;i<24;i++){ box(7+i*2.1,22+(i%2)*.7,1.9,10.4,'#9a744a','#4d351f'); c.fillStyle='#9a744a'; c.beginPath(); c.moveTo(7+i*2.1,22.2); c.lineTo(8+i*2.1,20.4); c.lineTo(8.9+i*2.1,22.2); c.fill(); } [8,56].forEach(function(x){ box(x-4,16,8,17,'#a57f54','#4d351f'); c.fillStyle='#5b3d24'; c.beginPath(); c.moveTo(x-5.4,16); c.lineTo(x,8.6); c.lineTo(x+5.4,16); c.fill(); }); box(26,13,12,18,'#eee6d6','#a39a88'); [[29,12.6,2.4],[35,12.6,2.4],[32,9,3.2]].forEach(function(q){ box(q[0]-q[2]*.6,q[1]-1,q[2]*1.2,4,'#eee6d6','#b0a794'); var g=c.createRadialGradient(q[0]-1,q[1]-3,.4,q[0],q[1]-2,q[2]*1.3); g.addColorStop(0,'#ffe9a8'); g.addColorStop(1,'#a8761f'); c.fillStyle=g; c.beginPath(); c.moveTo(q[0]-q[2],q[1]-1); c.quadraticCurveTo(q[0]-q[2],q[1]-q[2]*1.4,q[0],q[1]-q[2]*2.1); c.quadraticCurveTo(q[0]+q[2],q[1]-q[2]*1.4,q[0]+q[2],q[1]-1); c.fill(); }); }
  else { var m=c.createLinearGradient(0,14,0,42); m.addColorStop(0,'#7e746a'); m.addColorStop(1,'#2f2a28'); c.fillStyle=m; c.beginPath(); c.moveTo(0,42); c.lineTo(11,30); c.lineTo(17,32); c.lineTo(24,18); c.lineTo(40,17); c.lineTo(46,29); c.lineTo(53,27); c.lineTo(64,42); c.fill(); box(23,9,18,10,'#cbb491','#7d6340'); crn(23,9,18,8,'#cbb491'); box(21,6,5,13,'#d8c4a2','#7d6340'); crn(21,6,5,3,'#d8c4a2'); box(38,4,5,15,'#d8c4a2','#7d6340'); crn(38,4,5,3,'#d8c4a2'); gate(32,19,3.6,6); }
  c.globalCompositeOperation='source-atop'; var q=c.createLinearGradient(0,0,0,44); q.addColorStop(0,'rgba(255,230,170,.22)'); q.addColorStop(1,'rgba(6,10,20,.30)'); c.fillStyle=q; c.fillRect(0,0,66,46); return SPR[id]=cv; }

/* ═ 한 겹 그리기 ═ */
var EP=null, puff=null;
function dust(){ if(puff) return puff; puff=doc.createElement('canvas'); puff.width=puff.height=64; var c=puff.getContext('2d'), g=c.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(222,190,140,.55)'); g.addColorStop(.5,'rgba(205,170,120,.20)'); g.addColorStop(1,'rgba(190,150,100,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); return puff; }
var lamp=null; function light(){ if(lamp) return lamp; lamp=doc.createElement('canvas'); lamp.width=lamp.height=96; var c=lamp.getContext('2d'), g=c.createRadialGradient(48,48,0,48,48,48); g.addColorStop(0,'rgba(255,244,205,1)'); g.addColorStop(.12,'rgba(255,220,130,.75)'); g.addColorStop(.4,'rgba(255,180,70,.20)'); g.addColorStop(1,'rgba(255,160,40,0)'); c.fillStyle=g; c.fillRect(0,0,96,96); return lamp; }
function lonlat(q){ return q.length===2?q:[Math.atan2(q[0],q[2])/RAD,Math.asin(clamp(q[1],-1,1))/RAD]; }
function draw(c,E){
  var st=window.USAN_DGATE&&USAN_DGATE.state(), D=st&&EP.reveal.scenes[st.scene]; if(!D||!USAN_STAGE.on(st.scene)) return;
  var p=st.pct, W=E.W, H=E.H, t=E.reduce?0:E.t, full=st.q==='full', eco=window.USHELL&&USHELL.eco, COL=EP.reveal.colors, o={x:0,y:0,z:0,w:0};
  var K=clamp(Math.min(W,H*1.25)/560,.80,1.35)*clamp(Math.pow(.34/Math.max(.05,E.dist-1),.30),.62,1.10), big=36*K;
  function pt(q){ E.proj(q.length===2?U(q[0],q[1]):q,o); return {x:o.x,y:o.y,v:o.w>.02?clamp((o.z-E.limb)/.05,0,1):0}; }
  function env(a,b,m){ m=m||2.4; return Math.min(ss(a,a+m,p),b>=100?1:1-ss(b-m,b,p)); }
  function lane(ai){ var a=D.arr[ai]; if(!a) return 1; return clamp((p-a[0])/((a[1]-a[0])||1),0,1); }
  function img(cv,x,y,w,h,a){ if(a<.02) return; c.globalAlpha=a; c.drawImage(cv,x,y,w,h); }
  /* 병사는 땅 위에만: 기준점(ll) 둘레의 화면 좌표를 경위도로 되돌려 물 위인지 본다. 물이면 그 한 명은 그리지 않는다 */
  function ground(ll,F){ F=F||(window.USAN_SEA&&USAN_SEA.field([ll])); if(!F) return null; var Z=pt(ll), A=pt([ll[0]+.25,ll[1]]), B=pt([ll[0],ll[1]+.25]), ax=(A.x-Z.x)*4, ay=(A.y-Z.y)*4, bx=(B.x-Z.x)*4, by=(B.y-Z.y)*4, q=ax*by-ay*bx; if(Math.abs(q)<1e-6) return null; return function(x,y){ var dx=x-Z.x, dy=y-Z.y; return F.d(ll[0]+(dx*by-dy*bx)/q,ll[1]+(ax*dy-ay*dx)/q)>-.01; }; }
  var wet=null;
  function man(kind,col,x,y,flip,a,s,id){ if(a<.02||wet&&wet(x,y)||x<-50||x>W+50||y<-50||y>H+50) return; var w=big*(kind==='foot'?.80:1)*(s||1), h=w*40/46, f=Math.floor(t*(kind==='foot'?5:9)+hash(id,2)*6)%6;
    c.globalAlpha=a*.42; c.fillStyle='#03070f'; c.beginPath(); c.ellipse(x,y+h*.03,w*.36,h*.085,0,0,TAU); c.fill(); c.globalAlpha=a; c.save(); c.translate(x,y); if(flip) c.scale(-1,1); c.drawImage(sprite(kind,COL[col]||col,f,Math.floor(hash(id,8)*4)),-w*.5,-h*.93,w,h); c.restore(); }
  D.fx.forEach(function(f,fi){
    var k=f[0], a=f[1], b=f[2]; if(p<a||p>b) return; var e=env(a,b), r=clamp((p-a)/(b-a),0,1), z, i;
    if(k==='horde'){
      var L=E.lane(f[3]); if(!L) return; if(f._F===undefined){ var LP=[]; for(var jj=0;jj<L.pts.length;jj+=Math.max(1,Math.floor(L.pts.length/24))) LP.push(lonlat(L.pts[jj])); f._F=window.USAN_SEA&&USAN_SEA.field(LP)||null; } var T=L.pts, M=T.length, h=lane(f[3]), n=eco?Math.ceil(f[5]*.45):full?f[5]:Math.ceil(f[5]*.62), list=[], q0=null, acc=0, need=0, m=0; if(h<=0) return; var hold=D.arr[f[3]][1], fade=e*(1-ss(hold+(b-hold)*.45,b,p));
      for(var j=Math.round(h*(M-1));j>=0&&m<n;j-=Math.max(1,Math.round(M/420))){ z=pt(T[j]); if(q0) acc+=Math.hypot(z.x-q0.x,z.y-q0.y); if(acc>=need){ var pr=q0||pt(T[Math.min(M-1,j+3)]), dx=pr.x-z.x, dy=pr.y-z.y, l=Math.hypot(dx,dy)||1; if(!q0&&l<.5){ var bk=pt(T[Math.max(0,j-6)]); dx=z.x-bk.x; dy=z.y-bk.y; l=Math.hypot(dx,dy)||1; } var file=m%3-1, off=file*7.4*K+(hash(m,4)-.5)*3*K; list.push([z.x-dy/l*off+(hash(m,5)-.5)*4*K,z.y+dx/l*off*.75+(hash(m,6)-.5)*2*K,dx<-.05,z.v*(1-Math.pow(m/n,2)*.55),m,T[j]]); m++; need+=(m%3===0?17:4.6)*K; } q0=z; }
      list.forEach(function(q){ if(q[4]%2) return; for(i=0;i<2;i++){ var u=E.reduce?.5:(t*.9+hash(q[4],i+20))%1, s=(16+u*26)*K; img(dust(),q[0]-(q[2]?-1:1)*(8+u*16)*K-s/2,q[1]-u*6*K-s*.55,s,s*.8,(1-u)*.55*q[3]*fade); } });
      list.sort(function(x,y){ return x[1]-y[1]; }).forEach(function(q){ wet=f._F?ground(lonlat(q[5]),f._F):null; man(f[6]||'archer',f[4],q[0],q[1],q[2],q[3]*fade,1,q[4]+fi*31); }); }
    else if(k==='clash'){
      z=pt(f[3]); if(!z.v) return; wet=ground(f[3]); var near=ss(a,a+(b-a)*.40,p), mel=ss(a+(b-a)*.34,a+(b-a)*.5,p)*(1-ss(b-(b-a)*.2,b,p)), lose=ss(a+(b-a)*.5,b-(b-a)*.1,p), all=[];
      [[f[4],-1,'a'],[f[5],1,'b']].forEach(function(s){ var A=s[0], nn=eco?Math.ceil(A[2]*.4):full?A[2]:Math.ceil(A[2]*.6), rows=Math.max(3,Math.round(Math.sqrt(nn*1.1))), win=f[6]===s[2]; for(var m=0;m<nn;m++){ var rk=Math.floor(m/rows), fl=m%rows-(rows-1)/2, d0=(92-near*70)+rk*20, x=z.x+s[1]*(d0+mel*7*(win?-1:1)+(win?0:lose*46))*K+(hash(m,7)-.5)*8*K, y=z.y+16*K+(fl*13+(hash(m,9)-.5)*7)*K, dead=hash(m,11)*.8, al=win?1:(hash(m,11)<lose*.85?1-ss(dead,dead+.22,lose):1), flee=!win&&lose>.55; all.push([A[0],A[1],x,y,(s[1]>0)!==flee,al*e*z.v,m+(s[1]>0?60:0)]); } });
      for(i=0;i<(eco?3:8);i++){ var s0=(46+hash(i,3)*40)*K; img(dust(),z.x+(hash(i,5)-.5)*110*K-s0/2,z.y+16*K+(hash(i,6)-.5)*60*K-s0/2,s0,s0*.7,e*z.v*(.3+.5*mel)); }
      all.sort(function(x,y){ return x[3]-y[3]; }).forEach(function(q){ man(q[0],q[1],q[2],q[3],q[4],q[5],.88,q[6]); });
      if(mel>.03){ c.lineCap='round'; for(i=0;i<(eco?8:22);i++){ var u2=E.reduce?hash(i,1):(t*1.05+hash(i,1))%1, w1=f[6]==='a'?-1:1, x1=z.x+w1*(56+hash(i,2)*30)*K, y1=z.y+16*K+(hash(i,3)-.5)*70*K, x2=z.x-w1*(20+hash(i,4)*34)*K, y2=y1+(hash(i,5)-.5)*18*K, hh=30*K, P=function(u){ return [x1+(x2-x1)*u,y1+(y2-y1)*u-hh*4*u*(1-u)-14*K]; }, A1=P(u2), B1=P(Math.max(0,u2-.07)); c.globalAlpha=mel*e*z.v*.9; c.strokeStyle='#f6e7c2'; c.lineWidth=1.1*K; c.beginPath(); c.moveTo(B1[0],B1[1]); c.lineTo(A1[0],A1[1]); c.stroke(); } } }
    else if(k==='ring'){
      z=pt(f[3]); if(!z.v) return; wet=ground(f[3]); var n2=eco?Math.ceil(f[5]*.45):full?f[5]:Math.ceil(f[5]*.62), pr2=ss(a+(b-a)*.5,b,p), come=ss(a,a+(b-a)*.3,p), cy=z.y+22*K, ring=[], cw=68*K, ch=cw*46/66;
      for(i=0;i<n2;i++){ var an=i/n2*TAU+(E.reduce?0:t*.16)+hash(i,5)*.2, R=(62+hash(i,3)*20-pr2*8)*K*(1+.6*(1-come)); ring.push([z.x+Math.cos(an)*R,cy+Math.sin(an)*R*.52+4*K,Math.sin(an)>0,i]); }
      ring.sort(function(x,y){ return x[1]-y[1]; }); function half(back){ ring.forEach(function(q){ if((q[1]<cy+4*K)!==back) return; if(q[3]%3===0) img(dust(),q[0]-13*K,q[1]-15*K,26*K,20*K,.45*e*z.v*come); man('archer',f[4],q[0],q[1],q[2],e*z.v*(back?.82:1),back?.76:.88,q[3]+fi*17); }); }
      half(true); /* 'none': 그 자리에 입체 유적이 서므로 도시 그림을 겹쳐 그리지 않는다 */ if(f[6]!=='none'){ c.globalAlpha=e*z.v*.5; c.fillStyle='#03070f'; c.beginPath(); c.ellipse(z.x,cy+ch*.30,cw*.52,ch*.15,0,0,TAU); c.fill(); img(city(f[6]||'isl'),z.x-cw/2,cy-ch*.60,cw,ch,e*z.v); }
      if(pr2>.02) for(i=0;i<(eco?3:7);i++){ var u3=E.reduce?.5:(t*.14+hash(i,31))%1, sx=z.x+(hash(i,32)-.5)*cw*.8, s3=(14+u3*40)*K; c.globalAlpha=pr2*(1-u3)*.5*e*z.v; c.fillStyle='rgba(28,24,26,.55)'; c.beginPath(); c.arc(sx+u3*16*K,cy-ch*.1-u3*46*K,s3*.42,0,TAU); c.fill(); if(i<5){ var fl2=.7+.3*Math.sin(t*9+i*2.1); c.globalCompositeOperation='lighter'; img(light(),sx-10*K,cy-ch*.16-9*K,20*K*fl2,20*K*fl2,pr2*.8*e*z.v); c.globalCompositeOperation='source-over'; } }
      half(false); }
    else if(k==='yam'){
      c.save(); c.globalCompositeOperation='lighter'; c.lineCap='round'; c.lineJoin='round';
      f[3].forEach(function(ai,li){ var L=E.lane(ai); if(!L) return; var T=L.pts, M=T.length, h=lane(ai); if(h<=0) return; var step=Math.max(1,Math.round(M/220)), P=[], n=Math.round(h*(M-1)), j; for(j=0;j<=n;j+=step) P.push(pt(T[j])); if(P.length<2) return;
        [[15,.07,'255,160,50'],[7,.17,'255,190,86'],[2.3,.95,'255,226,150']].forEach(function(s){ c.globalAlpha=e; c.strokeStyle='rgba('+s[2]+','+s[1]+')'; c.lineWidth=s[0]*K; c.beginPath(); var on=false; P.forEach(function(q){ if(q.v<.3){ on=false; return; } on?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y); on=true; }); c.stroke(); });
        /* 역: 길이를 고르게 나눈 자리. 빛이 닿은 순간 켜진다 */
        var A=0; for(j=8;j<M;j+=8) A+=Math.acos(clamp(T[j][0]*T[j-8][0]+T[j][1]*T[j-8][1]+T[j][2]*T[j-8][2],-1,1)); var N=Math.max(3,Math.round(A/RAD/(f[4]||2.4))); for(i=0;i<=N;i++){ var u=i/N; if(u>h) break; z=pt(T[Math.round(u*(M-1))]); if(!z.v) continue; var born=ss(0,.05,h-u+(h>=1?.05:0)), tw=E.reduce?.9:.78+.22*Math.sin(t*2.3+i*1.7+li), s4=(i%4===0?46:31)*K*(1+(1-born)*1.4); img(light(),z.x-s4/2,z.y-s4/2,s4,s4,e*z.v*tw*born); }
        /* 전령의 불빛: 양쪽으로 오간다 */
        if(!E.reduce) for(i=0;i<(eco?1:full?4:3);i++){ var u5=(t*(.052+.012*hash(li,i))+hash(li,i+9))%1, dir=i%2?-1:1; for(j=0;j<7;j++){ var v=dir>0?u5-j*.007:1-u5+j*.007; if(v<0||v>h) continue; z=pt(T[Math.round(v*(M-1))]); var s5=(26-j*2.8)*K; img(light(),z.x-s5/2,z.y-s5/2,s5,s5,e*z.v*(1-j/7)*Math.min(1,u5*14,(1-u5)*14)); } } });
      c.restore(); }
  }); c.globalAlpha=1; }
/* 엔진의 무대가 준비되면 그 앞에 한 겹을 끼운다. 실패해도 지도와 엔진의 연출은 그대로 남는다 */
var n=0; (function wait(){ var s=window.USAN_STAGE; if(!s||!s.draw||!window.USAN_DGATE||!(window.USN&&USN.episode)){ if(n++<1200) setTimeout(wait,50); return; } EP=USN.episode; if(EP.reveal.type!=='stage') return; var base=s.draw, dead=false;
  s.draw=function(c,E){ if(!dead) try{ c.save(); draw(c,E); c.restore(); }catch(x){ c.restore(); dead=true; if(window.console) console.warn('[mongol-fx]',x); } base(c,E); }; window.USN_MONGOL_FX={version:'1.0',sprite:sprite,city:city,ok:function(){ return !dead; }}; })();

/* ── 지명과 핀이 조작 단추·자막·범례·서명 밑으로 들어가면 그동안만 감춘다(겹침 0px) ── */
(function(){ var H=[], hAt=0, css=document.createElement('style'); css.textContent='.mfx-under{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:none!important;animation:none!important}'; document.head.appendChild(css);
  function shown(e){ var o=1, x=e; if(e.checkVisibility&&!e.checkVisibility({visibilityProperty:true})) return false; for(;x&&x!==document.body&&x.nodeType===1;x=x.parentElement) o*=+getComputedStyle(x).opacity; return o>.12; }
  function text(e){ var g=document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }
  function hud(){ var L=[]; ['.usn-cap','.usn-chips>*','.usn-quad','.usn-wm','header.top','#mapbox .wm','#legend>*'].forEach(function(q){ Array.prototype.forEach.call(document.querySelectorAll(q),function(e){ if(shown(e)) L.push(e.getBoundingClientRect()); }); }); ['#gvCapMain','.wm-src'].forEach(function(q){ Array.prototype.forEach.call(document.querySelectorAll(q),function(e){ if(shown(e)) L.push(text(e)); }); }); H=L.filter(function(r){ return r.width>2&&r.height>2; }); }
  function under(r){ return H.some(function(h){ return r.right>h.left-2&&r.left<h.right+2&&r.bottom>h.top-2&&r.top<h.bottom+2; }); }
  function check(){ var jobs=[], A=document.querySelectorAll('.gpin'), B=document.querySelectorAll('.gpin-lbl'), pin=[]; Array.prototype.forEach.call(A,function(e){ var r=e.getBoundingClientRect(); pin.push(r.width>0&&under(r)); });
    /* 핀이 가려지면 그 이름표도 함께 감춘다 */
    Array.prototype.forEach.call(document.querySelectorAll('.gpin,.gpin-lbl,#globeOverlay .glab'),function(e){ var r=e.getBoundingClientRect(); if(!r.width) return; var i=Array.prototype.indexOf.call(A,e), k=A.length===B.length?Array.prototype.indexOf.call(B,e):-1, u=i>=0?pin[i]:(k>=0&&pin[k])||under(text(e)); if(u!==e.classList.contains('mfx-under')) jobs.push([e,u]); }); jobs.forEach(function(j){ j[0].classList.toggle('mfx-under',j[1]); }); }
  /* 엔진이 자리를 옮긴 바로 그 순간, 화면에 그려지기 전에 확인한다. 단추가 나타나고 숨는 것은 0.2초마다 다시 읽는다 */
  var seen=[], mo=new MutationObserver(check);
  function run(now){ requestAnimationFrame(run); if(document.hidden||now-hAt<200) return; hAt=now; Array.prototype.forEach.call(document.querySelectorAll('.gpin,.gpin-lbl,#globeOverlay'),function(e){ if(seen.indexOf(e)<0){ seen.push(e); mo.observe(e,{attributes:true,attributeFilter:['style'],childList:true,subtree:e.id==='globeOverlay'}); } }); if(seen.length>400) seen=seen.filter(function(e){ return e.isConnected; }); hud(); check(); }
  requestAnimationFrame(run); })();

/* ── 낭독 파일이 아직 없을 때 ──  소리를 켜도 장면 재생이 그대로 이어지고 '음성 준비 중'이라고 알린다.
   episode.json 의 audio.narration 자리에 완성 MP3 를 올리면 저절로 켜진다(코드 수정 없음) */
(function(){ var ok=false, SAY={ko:'음성 준비 중',en:'Narration coming soon',ja:'音声準備中','zh-TW':'語音準備中','zh-CN':'语音准备中'}, tt=0;
  function toast(){ var t=document.getElementById('goldToast'); if(!t) return; t.textContent=SAY[document.documentElement.lang]||SAY.ko; t.classList.add('on'); clearTimeout(tt); tt=setTimeout(function(){ t.classList.remove('on'); },1800); }
  function hold(){ var L=window.USAN_VOICE_GATES; if(!L) return; L.forEach(function(g){ if(g._mfx) return; var on=g.on; g._mfx=1; g.on=function(){ return ok&&on(); }; }); }
  /* 언어 창의 음성 칸: 한국어도 파일이 올라오기 전에는 다른 언어와 같은 '준비 중' */
  function list(){ var b=document.querySelector('#audList [data-aud="ko"]'), o=document.querySelector('#audList [data-aud]:not([data-aud="ko"])[aria-disabled="true"]'); if(ok||!b||!o||!b.lastChild||!o.lastChild) return; if(b.lastChild.textContent!==o.lastChild.textContent) b.lastChild.textContent=o.lastChild.textContent; if(b.getAttribute('aria-disabled')!=='true') b.setAttribute('aria-disabled','true'); if(b.getAttribute('aria-checked')!=='false') b.setAttribute('aria-checked','false'); }
  function soundOn(){ try{ return !!window.USAN_AUDIO_ON(); }catch(e){ return false; } }
  document.addEventListener('click',function(e){ if(ok||!e.isTrusted||!e.target.closest) return; var k=e.target.closest('#audList [data-aud="ko"]'); if(k){ e.preventDefault(); e.stopImmediatePropagation(); toast(); return; } if(e.target.closest('.ux-au,#uxFoldAudio,#audMute')){ hold(); setTimeout(function(){ if(soundOn()) toast(); },60); } },true);
  var n=0; (function wait(){ if(!(window.USN&&USN.slot&&USN.episode)){ if(n++<1200) setTimeout(wait,50); return; } var u=USN.slot(0,'ko'); hold(); setInterval(function(){ hold(); list(); },300);
    if(u) fetch(u,{method:'HEAD',cache:'no-cache'}).then(function(r){ var c=r.headers.get('content-length'); ok=r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')&&(c===null||+c>=1000); }).catch(function(){}); })(); })();

/* ── 옛 우산 도형 치우기 ──  엔진에 숨은 채 남아 있는 옛 서명 그림을 지운다. 서명은 공용 셸의 새 우산 하나만 쓴다 */
(function(){ var n=0; (function wait(){ Array.prototype.forEach.call(document.querySelectorAll('#mapbox .wm svg,#fsWm svg'),function(e){ if(!e.closest('.usn-wm')) e.remove(); }); if(n++<40) setTimeout(wait,250); })(); })();

/* ── 낮은 화면에서 2×2 단추가 위쪽 막대에 닿지 않게 ──  공용 셸은 자막이 가장 길었던 때의 높이를 기억한다. 첫 화면의 긴 소개글 때문에 막대까지 올라갔으면 막대 아래로 내린다 */
setInterval(function(){ var q=document.querySelector('.usn-quad'), h=document.querySelector('header.top'), r=document.documentElement, b, t, v; if(!q||!h||innerHeight>520||r.classList.contains('ux-fs')) return; t=q.getBoundingClientRect(); b=h.getBoundingClientRect(); if(!t.height||!b.height||b.bottom<=0||t.top>=b.bottom+3) return; v=parseFloat(r.style.getPropertyValue('--usn-qb')); if(isFinite(v)) r.style.setProperty('--usn-qb',Math.round(v-(b.bottom+6-t.top))+'px'); },400);
})();
