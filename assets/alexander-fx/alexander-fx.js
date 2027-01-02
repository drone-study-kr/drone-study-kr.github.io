/* 우산노트 · alexander-fx.js v1.5 — 알렉산드로스 지도 위의 진군로·진군·전투·공성·함대
   그림은 3D 모형에서 구운 2048×2048 한 장(units.webp · tools/bake-units.html)이다. 여덟 방향으로 구워 두어 가는 방향에 맞는 칸을 고른다.
   단일 엔진(core-v3)은 고치지 않는다. 순차 공개 무대(USAN_STAGE.draw)가 그리는 바로 그 화면 위에, episode.json reveal.scenes[].units 의 일정대로 얹는다.
     ["march", 시작%, 끝%, 진군로 번호, "부대", 덩이 수]      ["battle", 시작%, 끝%, [경도,위도], ["부대",덩이 수], ["부대",덩이 수], 이긴 쪽 "a"|"b", 방향(도)]
     ["siege", 시작%, 끝%, [경도,위도], "부대", 덩이 수]        ["camp", 시작%, 끝%, [경도,위도]]
     ["fleet", 시작%, 끝%, [[경도,위도],…], 척 수]             배는 USAN_SEA 로 해안까지의 거리를 재어 바다 위에만 놓는다. 좁으면 줄이고, 더 좁으면 그리지 않는다
   진군로: 엔진이 땅에 깔던 얇은 선 대신 여기서 부대와 같은 순간, 같은 카메라로 그린다. 몸통은 부대 아래, 촉은 언제나 맨 위다.
     길의 두 끝은 그 장면의 핀에 정확히 닿고(핀이 없으면 앞 길의 끝에 잇고, 그것도 없으면 서서히 나타난다), 부대는 길을 덮지 않게 옆에서 나란히 걷는다
   수효와 배치는 모식 표현이다. */
(function(){
'use strict';
var ME=document.currentScript.src, BASE=ME.replace(/[^\/]*$/,''), V=(ME.match(/\?v=[^&]+/)||[''])[0], R=Math.PI/180, TAU=Math.PI*2, C=256, im=new Image(), ok=false;
var ROW={pike:0,column:1,comp:2,pers:3,pcav:4,elep:5,trireme:6}, MISC={fort:0,tower:1,camp:2,hall:3}, SIDE={pike:'120,184,255',column:'120,184,255',comp:'120,184,255',pers:'255,150,96',pcav:'255,150,96',elep:'104,222,176',trireme:'160,206,255'};
/* 칸 안에서 발이 닿는 높이(위에서부터 비율) */ var FOOT={pike:.62,column:.66,comp:.56,pers:.58,pcav:.56,elep:.66,trireme:.58};
function dirty(){ var g=window.EXPLORATION_GLOBE; if(g&&g.sg&&g.sg.dirty) g.sg.dirty(); }
im.onload=function(){ ok=true; dirty(); }; im.src=BASE+'units.webp'+V;
function clamp(v,a,b){ return v<a?a:v>b?b:v; } function ss(a,b,x){ x=clamp((x-a)/((b-a)||1e-9),0,1); return x*x*(3-2*x); }
function hash(a,b){ var x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x); }
function U(o,l){ var c=Math.cos(l*R); return [c*Math.sin(o*R),Math.sin(l*R),c*Math.cos(o*R)]; }
function dir(an){ return ((Math.round(an/(TAU/8))%8)+8)%8; }
/* 여덟 방향 그림: 경계에서 왔다 갔다 하지 않게, 지금 그림에서 31° 넘게 벗어날 때만 바꾼다 */
var SB={}, DM={}; function dirOf(id,an){ var q=DM[id], d; if(q!=null){ d=an-q*TAU/8; d-=Math.round(d/TAU)*TAU; if(Math.abs(d)<.54) return q; } return DM[id]=dir(an); }
/* ── 진군로의 점 ── 엔진의 길(단위 벡터 표)을 받아 두 끝을 핀에 맞추고, 길이표를 붙인다. 장면마다 한 번만 셈한다 */
var WAY={};
function ang(a,b){ return Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1))/R; }
function way(si,ai,E){
  var id=si+'/'+ai; if(WAY[id]) return WAY[id]; var L=E.lane(ai); if(!L||!L.pts||L.pts.length<3) return null;
  var S=USN.episode.scenes[si], T=L.pts.map(function(q){ return q.length===2?U(q[0],q[1]):[q[0],q[1],q[2]]; }), n=T.length, k=Math.max(1,Math.floor(n/240)), Q=[], j; for(j=0;j<n-1;j+=k) Q.push(T[j]); Q.push(T[n-1]); n=Q.length;
  function cum(){ var c=[0]; for(var i=1;i<n;i++) c.push(c[i-1]+ang(Q[i],Q[i-1])); return c; }
  var C=cum(), len=C[n-1], pins=(S.pins||[]).map(function(q){ return U(q.ll[0],q.ll[1]); });
  function near(u,list,max){ var b=null,m=max; list.forEach(function(q){ var d=ang(u,q); if(d<m){ m=d; b=q; } }); return b; }
  /* 끝점을 목표로 옮기고, 그 차이를 길을 따라 부드럽게 나눠 꺾이지 않게 한다 */
  function pull(to,tail){ var u=Q[tail?n-1:0].slice(), d=[to[0]-u[0],to[1]-u[1],to[2]-u[2]], reach=Math.min(len*.45,Math.max(.25,ang(u,to)*4)); for(var i=0;i<n;i++){ var s=(tail?len-C[i]:C[i])/reach; if(s>=1) continue; var w=1-s; w=w*w*(3-2*w); var v=[Q[i][0]+d[0]*w,Q[i][1]+d[1]*w,Q[i][2]+d[2]*w], l=Math.hypot(v[0],v[1],v[2]); Q[i]=[v[0]/l,v[1]/l,v[2]/l]; } }
  var max=Math.min(1.1,len*.35), e=near(Q[n-1],pins,max), b=near(Q[0],pins,max); if(e) pull(e,true);
  if(!b&&ai>0){ /* 핀이 없는 이음매: 앞 길의 끝에서 이어 떠난다 */ var ends=[]; for(j=0;j<ai;j++){ var W0=way(si,j,E); if(W0&&W0.col===S.arrows[ai].color) ends.push(W0.Q[W0.Q.length-1]); } b=near(Q[0],ends,max); } if(b) pull(b,false);
  C=cum(); return WAY[id]={Q:Q,C:C,len:C[n-1],head:!!b,pin:!!e,col:S.arrows[ai].color};
}
/* 길 위 s(0~1) 지점의 단위 벡터 */
/* 호수: 땅 자료(episode.json geo.land)의 구멍. 바다만 재는 USAN_SEA 는 호수를 땅으로 보므로 여기서 따로 잰다. 안쪽이면 +, 밖이면 물가까지의 거리(도)에 - */
var LAKES=null;
function lakes(){ if(LAKES) return LAKES; LAKES=[]; var g=USN.episode.geo||{}, A='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'; if(typeof g.land!=='string') return LAKES;
  g.land.split('|').forEach(function(P){ P.split(';').slice(1).forEach(function(s){ var v=0,sh=0,n=0,o=[0,0],r=[],i,d; for(i=0;i<s.length;i++){ d=A.indexOf(s[i]); v|=(d&31)<<sh; sh+=5; if(d&32) continue; o[n&1]+=(v>>>1)^-(v&1); if(n&1) r.push([o[0]*(g.scale||.01),o[1]*(g.scale||.01)]); n++; v=sh=0; } if(r.length>2) LAKES.push({r:r,b:r.reduce(function(b,q){ return [Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])]; },[999,999,-999,-999])}); }); }); return LAKES; }
function wet(lo,la){ var m=-1; lakes().forEach(function(L){ var b=L.b, r=L.r, i, j, c=0, q=9; if(lo<b[0]-1||lo>b[2]+1||la<b[1]-1||la>b[3]+1) return; for(i=0,j=r.length-1;i<r.length;j=i++){ if((r[i][1]>la)!==(r[j][1]>la)&&lo<(r[j][0]-r[i][0])*(la-r[i][1])/(r[j][1]-r[i][1])+r[i][0]) c=!c; q=Math.min(q,Math.hypot((r[i][0]-lo)*.8,r[i][1]-la)); } m=Math.max(m,c?q:-q); }); return m; }
/* 행군이 걸을 쪽: 길의 오른쪽(1)과 왼쪽(-1) 가운데 물에 덜 닿는 쪽을 처음에 고른다 */
function dryOf(f,G,F){ if(!F) return null; var D={d:function(lo,la){ return Math.max(F.d(lo,la),wet(lo,la)); }}, n=[0,0]; if(!f._s){ for(var i=1;i<G.length;i++){ var x=(G[i][0]-G[i-1][0])*.8, y=G[i][1]-G[i-1][1], l=Math.hypot(x,y)||1; [1,-1].forEach(function(s,k){ [.3,.6].forEach(function(o){ if(D.d(G[i][0]+y/l*o*s/.8,G[i][1]-x/l*o*s)>-.06) n[k]++; }); }); } f._s=n[1]<n[0]?-1:1; } return D; }
function onWay(W,s){ var t=clamp(s,0,1)*W.len,a=0,b=W.C.length-1,m; while(b-a>1){ m=(a+b)>>1; if(W.C[m]<=t) a=m; else b=m; } var k=(t-W.C[a])/((W.C[b]-W.C[a])||1e-9), p=W.Q[a], q=W.Q[b], v=[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k], l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; }
function rgb(h){ h=h.replace('#',''); return [0,2,4].map(function(i){ return parseInt(h.substr(i,2),16); }); }
var HEADS=[];
var MAXU=1.5;   /* 휴대폰에서 키우는 상한: 한 덩이가 이미 큰 편이다(assets/usan-world/unit-scale.js) */
/* pass 1 길의 몸통(지명·핀 이름 아래) · pass 2 부대와 촉 */
function draw(c,E,pass){
  var g=window.USAN_DGATE, st=g&&g.state&&g.state(), D=window.USN&&USN.episode&&USN.episode.reveal, d=st&&D&&D.scenes[st.scene]; if(!d||!LANE) return;
  var p=st.pct, t=E.reduce?0:E.t, still=E.reduce, W=E.W, H=E.H, full=window.USAN_FX?st.q==='full':false, o={x:0,y:0,z:0,w:0}, Z=clamp(Math.min(W,H*1.25)/560,.98,1.4)*clamp(Math.pow(.34/Math.max(.05,E.dist-1),.35),.62,1.12)*(window.USAN_SCALE?USAN_SCALE.k(W,H,MAXU):1), S=80*Z, list=[];
  function pt(q){ E.proj(q.length===2?U(q[0],q[1]):q,o); return {x:o.x,y:o.y,v:o.w>.02?clamp((o.z-E.limb)/.05,0,1):0}; }
  /* 병사는 땅에만: 한 덩이의 발자국(가운데·양 끝)이 모두 뭍인 가장 가까운 자리로 옮기고, 가까이에 뭍이 없으면 그리지 않는다.
     화면에서 옮긴 만큼을 경도·위도로 바꿔 엔진의 해안선 자료(USAN_SEA)와 대조한다. 한 번 찾은 자리는 그 부대가 기억해 떨리지 않는다 */
  function ground(f,z,sz){ var q=f[3], F; if(!window.USAN_SEA) return null; if(!f._f){ var y9=pt([q[0],q[1]+.25]), w9=Math.min(14,200*Z/Math.max(4,Math.hypot(y9.x-z.x,y9.y-z.y)*4)); f._f=USAN_SEA.field([[q[0]-w9,q[1]-w9*.7],[q[0]+w9,q[1]+w9*.7]]); } F=f._f; if(!F) return null; var X=pt([q[0]+.25,q[1]]), Y=pt([q[0],q[1]+.25]), ax=(X.x-z.x)*4, ay=(X.y-z.y)*4, bx=(Y.x-z.x)*4, by=(Y.y-z.y)*4, D=ax*by-ay*bx, mem=f._m||(f._m={}), got=[]; if(Math.abs(D)<1e-6) return null;
    function w1(x,y){ x-=z.x; y-=z.y; return F.d(q[0]+(x*by-y*bx)/D,q[1]+(y*ax-x*ay)/D)>-.004; }
    function wet(x,y){ return w1(x,y)||w1(x-sz*.26,y)||w1(x+sz*.26,y)||w1(x,y-sz*.10)||w1(x,y+sz*.10); }
    function clear(x,y){ for(var i=0;i<got.length;i++) if(Math.abs(got[i][0]-x)<sz*.40&&Math.abs(got[i][1]-y)<sz*.26) return false; return true; }
    /* 부대 전체가 설 가운데를 한 번만 정한다: P 는 덩이들의 자리(가운데 기준, Z 단위). 물에 걸리는 덩이가 가장 적고 덜 옮기는 곳. 그래도 걸리면 그 덩이는 옅어진다(M07) */
    var g1=Math.max(1,Math.hypot(bx,by)); return {sea:function(x,y){ return w1(x,y)?1:0; }, dry:function(x,y){ x-=z.x; y-=z.y; return USAN_TROOPS.shore((F.d(q[0]+(x*by-y*bx)/D,q[1]+(y*ax-x*ay)/D)+.004)*g1+sz*.06,sz*.22); },
      /* 배율이 크게 달라지면(18%) 다시 정한다 */ seats:function(P){ var g=g1/Z; if(f._st&&f._st.length===P.length&&Math.abs(f._sg/g-1)<.18) return f._st; f._sg=g; return f._st=USAN_TROOPS.settle(P,function(x,y){ return wet(z.x+x*Z,z.y+y*Z); },34,15,170); }}; }
  function LL(u){ return [Math.atan2(u[0],u[2])/R,Math.asin(clamp(u[1],-1,1))/R]; }
  function log(k,n,sea){ if(window.__SEALOG&&n) __SEALOG.push({k:k,n:n,sea:sea,d:sea?-1:1}); }
  function env(a,b,m){ m=m||2.2; return Math.min(ss(a,a+m,p),b>=100?1:1-ss(b-m,b,p)); }
  function glow(x,y,r,k,a){ if(a<.01) return; var q=c.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba('+k+','+a.toFixed(3)+')'); q.addColorStop(1,'rgba('+k+',0)'); c.fillStyle=q; c.fillRect(x-r,y-r,r*2,r*2); }
  /* 부대 한 덩이: 진영은 발밑의 옅은 빛으로 가린다 */
  function put(k,an,x,y,z,a,id){ if(a<.02||x<-z||y<-z||x>W+z||y>H+z) return; c.save(); c.globalAlpha=1; c.translate(x,y); c.scale(1,.5); glow(0,0,z*.46,SIDE[k],.50*a); c.restore(); c.globalAlpha=a; c.drawImage(im,(id?dirOf(id,an):dir(an))*C,ROW[k]*C,C,C,x-z/2,y-z*FOOT[k],z,z); c.globalAlpha=1; }
  function misc(k,x,y,z,a,f){ if(a<.02) return; c.globalAlpha=a; c.drawImage(im,MISC[k]*C,7*C,C,C,x-z/2,y-z*(f||.62),z,z); c.globalAlpha=1; }
  function dust(x,y,r,a,s){ for(var i=0;i<(full?6:3);i++){ var u=still?.5:(t*.22+hash(i,s))%1; glow(x+(hash(i,s+3)-.5)*r*1.6+u*r*.5,y-u*r*.35+(hash(i,s+5)-.4)*r*.5,r*(.32+u*.5),'176,146,104',a*.26*(1-u)); } }
  /* ── 진군로 ── 그림자 띠 → 옅은 빛 → 몸통 → 밝은 심 → 흐르는 빛. 촉은 heads 에 모아 두었다가 부대 다음에 그린다 */
  /* 탐험 화면에는 부대가 없으므로 엔진의 길(규격 M05)을 그대로 쓴다 */ if(!staged(st)){ take(false); return; }
  if(pass===1){ var heads=HEADS=[], SC_=USN.episode.scenes[st.scene], FA=USN.episode.factions||{};
  (SC_.arrows||[]).forEach(function(ar,ai){ var ln=lane0(ai), W_=ln&&ln.h>.004?way(st.scene,ai,E):null; if(!W_||ln.a<.02) return; var h=Math.min(1,ln.h), NP=Math.max(24,Math.ceil(140*h)), P=[], run=[], i, z, tot=0; for(i=0;i<=NP;i++){ z=pt(onWay(W_,h*i/NP)); if(z.v<.02){ if(P.length){ run.push(P); P=[]; } continue; } P.push([z.x,z.y]); } if(P.length) run.push(P); if(!run.length) return;
    var col=(FA[ar.color]||{}).color||'#fde047', K=rgb(col), wd=(ar.color==='gold'?4.2:3.7)*clamp(Z,.95,1.3), last=run[run.length-1], tip=null, live=h<1, al=ln.a*(live?1:.90);
    /* 촉: 길의 끝에서 거꾸로 재어 밑동을 찾는다. 핀에 닿은 뒤에는 핀 테두리 바로 앞에서 멈춘다 */ var HL=17*clamp(Z,.95,1.35), cut=0, need=(h>=1&&W_.pin?11*Z:0), path=last.slice(); tot=0; for(i=1;i<path.length;i++) tot+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
    function trim(Pn,d){ while(Pn.length>1&&d>0){ var A=Pn[Pn.length-1], B=Pn[Pn.length-2], q=Math.hypot(A[0]-B[0],A[1]-B[1]); if(q<=d){ Pn.pop(); d-=q; } else { Pn[Pn.length-1]=[A[0]+(B[0]-A[0])*d/q,A[1]+(B[1]-A[1])*d/q]; d=0; } } return Pn; }
    if(z&&pt(onWay(W_,h)).v>.3&&tot>need+6){ HL=Math.min(HL,(tot-need)*.72); trim(path,need); tip=path[path.length-1].slice(); if(need) run[run.length-1]=last; trim(path,HL*.72); var bs=path[path.length-1]; heads.push([tip,Math.atan2(tip[1]-bs[1],tip[0]-bs[0]),HL,K,al,live]); if(!need) run[run.length-1]=path; /* 핀에 닿은 길의 몸통은 핀까지 잇고 촉만 핀 둘레 앞에 선다(규격 M05) */ }
    function trace(){ c.beginPath(); run.forEach(function(Pn){ Pn.forEach(function(q,i){ i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); }); }); }
    /* 이어질 핀이 없는 시작은 끊긴 것처럼 보이지 않게 서서히 나타난다 */ var s0=run[0][0], fd=null, q1=run[0], ds=0; if(!W_.head&&q1.length>2){ for(i=1;i<q1.length&&ds<64*Z;i++) ds+=Math.hypot(q1[i][0]-q1[i-1][0],q1[i][1]-q1[i-1][1]); fd=q1[Math.min(i,q1.length-1)]; if(Math.hypot(fd[0]-s0[0],fd[1]-s0[1])<8) fd=null; }
    function ink(k,o){ if(!fd) return 'rgba('+k+','+o+')'; var g=c.createLinearGradient(s0[0],s0[1],fd[0],fd[1]); g.addColorStop(0,'rgba('+k+',0)'); g.addColorStop(1,'rgba('+k+','+o+')'); return g; }
    c.save(); c.lineCap=fd?'butt':'round'; c.lineJoin='round'; c.globalAlpha=al; trace(); c.strokeStyle=ink('4,8,16',.74); c.lineWidth=wd+4.2; c.stroke(); if(full){ c.strokeStyle=ink(K.join(','),.16); c.lineWidth=wd*3.6; c.stroke(); } c.strokeStyle=ink(K.join(','),1); c.lineWidth=wd; c.stroke(); c.strokeStyle=ink('255,252,232',.62); c.lineWidth=wd*.30; c.stroke();
    if(!still&&(live||full)){ c.setLineDash([7*Z,31*Z]); c.lineDashOffset=-((t*24*Z)%(38*Z)); c.strokeStyle=ink('255,255,246',live?.95:.45); c.lineWidth=wd*.52; c.stroke(); } c.restore(); }); take(true); return; }
  if(ok) (d.units||[]).forEach(function(f,fi){ var k=f[0], a=f[1], b=f[2]; if(p<a||p>b) return; var e=env(a,b), r=clamp((p-a)/(b-a),0,1), i, z, n;
    if(k==='march'){ var W_=way(st.scene,f[3],E), ln=lane0(f[3]); if(!W_||!ln||ln.h<=.01) return; var h=ln.h, end=h>=1?1-ss(b-(b-a)*.25,b,p):1, dry=0, seaN=0, m, FL=f._l; n=full?f[5]:Math.max(2,Math.ceil(f[5]*.7)); if(FL===undefined&&window.USAN_SEA) FL=f._l=dryOf(f,W_.Q.map(LL),USAN_SEA.field(W_.Q.filter(function(_,i){ return i%8===0; }).map(LL)));
      /* 길 위에서 촉 뒤로 한 칸씩. 화면에서 잰 길이로 간격을 둔다 */ var back=S*.78, gap=S*.60, trail=[], acc=0, q0=null, M=150; for(var j=0;j<=M;j++){ var s0=h*(1-j/M), u0=onWay(W_,s0); z=pt(u0); if(q0) acc+=Math.hypot(z.x-q0.x,z.y-q0.y); trail.push([acc,z,u0]); q0=z; }
      /* 표본 사이를 이어 읽는다: 칸에 걸려 덜컥거리지 않게. 방향도 같은 곳의 앞뒤로 잰다 */ var at=function(x){ x=clamp(x,0,M); var i0=Math.min(M-1,Math.floor(x)), u=x-i0, A=trail[i0], B=trail[i0+1], L3=function(k){ return A[1][k]+(B[1][k]-A[1][k])*u; }; return {x:L3('x'),y:L3('y'),v:L3('v'),u:[0,1,2].map(function(k){ return A[2][k]+(B[2][k]-A[2][k])*u; })}; }, i0=1, live_=window.USAN_STEADY&&!still;
      for(m=0;m<n;m++){ var want=back+m*gap; if(want>acc) break; while(i0<M&&trail[i0][0]<want) i0++; var sg=trail[i0][0]-trail[i0-1][0], X0=i0-1+(sg>1e-6?clamp((want-trail[i0-1][0])/sg,0,1):1); z=at(X0); var w=at(X0-5), w2=at(X0+5), dx=w.x-w2.x, dy=w.y-w2.y, l=Math.hypot(dx,dy)||1, ul=Math.hypot(z.u[0],z.u[1],z.u[2])||1, g0=LL([z.u[0]/ul,z.u[1]/ul,z.u[2]/ul]), zg=pt(g0), zn=pt([g0[0],g0[1]+.25]), ze=pt([g0[0]+.25,g0[1]]), ax=(ze.x-zg.x)*4, ay=(ze.y-zg.y)*4, bx=(zn.x-zg.x)*4, by=(zn.y-zg.y)*4, det=ax*by-ay*bx, ppd=Math.max(4,Math.hypot(bx,by)), safe=-Math.min(.10,S*.12/ppd);
        /* 길 옆 자리: 길에서 물러나 나란히 걷는다. 한쪽이 물이면 반대쪽, 둘 다 물이면 길 위, 거기도 물이면 그리지 않는다 */ var off=S*.36, pick=null, nx=-dy/l, ny=dx/l, pref=(f._s||1), spot=function(sd){ var X=nx*off*sd, Y=ny*off*sd*.80, lo=g0[0]+(Math.abs(det)>1e-6?(X*by-Y*bx)/det:0), la=g0[1]+(Math.abs(det)>1e-6?(Y*ax-X*ay)/det:0); return [z.x+X,z.y+Y,FL?FL.d(lo,la):-1,sd]; };
        [pref,-pref,0].some(function(sd){ var q=spot(sd); if(q[2]>safe) return false; pick=q; if(sd&&!m) f._s=sd; return true; });
        /* 자리를 바꿀 때는 미끄러지고(지나는 곳이 물이면 바로 옮긴다), 나타나고 사라질 때는 서서히 */ var ky='al'+st.scene+'/'+fi+'/'+m, vs=pick?1:0;
        if(live_){ var vq=SB[ky]; if(!vq||t<vq.t||t-vq.t>.4) vq=SB[ky]={a:vs,s:pick?pick[3]:pref,t:t}; else { var dt_=Math.min(.05,t-vq.t); vq.a=clamp(vq.a+(pick?dt_:-dt_)/.22,0,1); if(pick) vq.s+=clamp(pick[3]-vq.s,-dt_*2.4,dt_*2.4); vq.t=t; } vs=vq.a; var q1=spot(vq.s); if(pick){ if(q1[2]<=safe) pick=q1; else vq.s=pick[3]; } else if(q1[2]<=0) pick=q1; }
        if(!pick||vs<=.03) continue; dry++; if(pick[2]>0) seaN++;
        var bob=0; /* 덩이마다 다른 박자로 흔들지 않는다(M07) */ list.push([m===0&&f[4]==='column'?'comp':f[4],Math.atan2(dy,dx),pick[0],pick[1]+S*.10+bob,S*(m?.94:1),e*end*z.v*vs*(1-m/n*.22),['m'+fi,m]]); list[list.length-1].id='m'+st.scene+'/'+fi+'/'+m; if(m===n-1||m===0) list[list.length-1].d=1; } log('army'+fi,dry,seaN); }
    else if(k==='battle'){ z=pt(f[3]); if(!z.v) return; var GR=ground(f,z,S), cnt=0, bsea=0, A=(f[7]||0)*R, ca=Math.cos(A), sa=Math.sin(A), close=ss(a,a+(b-a)*.40,p), mel=ss(a+(b-a)*.34,a+(b-a)*.46,p)*(1-ss(b-(b-a)*.2,b,p)), lose=ss(a+(b-a)*.52,b-(b-a)*.08,p), seat=function(s,i,N,cl9,ml9,ls9){ var per=Math.min(3,N), win=f[6]===s[2], rk=Math.floor(i/per), inr=Math.min(per,N-rk*per), fl=(i%per)-(inr-1)/2, dd=(112-cl9*70+rk*48+(win?-ml9*8:ls9*56+ml9*8))*s[1], sp=fl*50; return [dd*ca-sp*sa*.9,42+dd*sa*.72+sp*ca*.66,fl]; }, NN=function(s){ return full?s[0][1]:Math.max(2,Math.ceil(s[0][1]*.75)); }, TWO=[[f[4],-1,'a'],[f[5],1,'b']], off=[0,0], ST=null, at0={};
      if(GR){ var PP=[]; TWO.forEach(function(s){ at0[s[2]]=PP.length; for(i=0;i<NN(s);i++) PP.push(seat(s,i,NN(s),1,0,0)); }); ST=GR.seats(PP); }
      [[f[4],-1,'a'],[f[5],1,'b']].forEach(function(s){ var N=NN(s), win=f[6]===s[2]; for(i=0;i<N;i++){ var kk=Array.isArray(s[0][0])?s[0][0][i%s[0][0].length]:s[0][0], w0=seat(s,i,N,close,mel,lose), mv0=ST?ST[at0[s[2]]+i]:off, x, y, al=win?1:1-ss(.35+hash(i,fi)*.4,1,lose); if(!mv0) continue; x=z.x+(w0[0]+mv0[0])*Z; y=z.y+(w0[1]+mv0[1])*Z; if(!still&&window.USAN_TROOPS) x+=USAN_TROOPS.push(t,w0[2]*1.6)*mel*S*.5; if(GR){ al*=GR.dry(x,y); if(al<.02) continue; } cnt++; var face=Math.atan2(-s[1]*sa*.72,-s[1]*ca)+(!win&&lose>.55?Math.PI:0); list.push([kk,face,x,y,S,al*e*z.v,['b'+fi+s[2],i]]); } }); log('battle'+fi,cnt,bsea);
      if(mel>.02){ dust(z.x+off[0]*Z,z.y+(42+off[1])*Z,56*Z,mel*e*z.v,fi); list.sp=list.sp||[]; list.sp.push([{x:z.x+off[0]*Z,y:z.y+off[1]*Z},mel*e*z.v]); } }
    else if(k==='siege'){ z=pt(f[3]); if(!z.v) return; if(!f[7]) misc('fort',z.x,z.y+S*.16,S*1.10,e*z.v,.60); /* 같은 자리에 유적이 서는 도시(티레)는 성채를 겹쳐 그리지 않는다 */ n=full?f[5]:Math.ceil(f[5]*.75); var GS=ground(f,z,S*.86), cs=0, csea=0; /* 둘러선 자리는 처음에 한 번만 정한다: 물에 걸리는 덩이는 가까운 빈 땅으로 */ var QQ=[]; for(i=0;i<n;i++){ var a0=(i+.5)/n*TAU+.35; if(Math.sin(a0)<-.75) a0+=.55; QQ.push([Math.cos(a0)*92,Math.sin(a0)*57]); } var SS=GS?GS.seats(QQ):null;
      for(i=0;i<n;i++){ var m0=SS?SS[i]:[0,0]; if(!m0) continue; var qx=QQ[i][0]+m0[0], qy=QQ[i][1]+m0[1], cm=1+.10*(1-ss(a,b,p)), sx=z.x+qx*cm*Z, sy=z.y+qy*cm*Z, sa1=GS?GS.dry(sx,sy):1; if(sa1<.02) continue; cs++; list.push([i%3===2?'comp':f[4],Math.atan2((z.y-sy)/.62,z.x-sx),sx,sy,S*.86,e*z.v*sa1,['s'+fi,i]]); } log('siege'+fi,cs,csea); if(f[6]) list.push(['*tower',0,z.x+52*Z-ss(a,b,p)*20*Z,z.y+26*Z,S*.98,e*z.v]); }
    else if(k==='camp'){ z=pt(f[3]); if(z.v){ var gc=ground(f,z,S*.8), hc=gc&&gc.seats([[0,0]])[0]; if(hc){ z.x+=hc[0]*Z; z.y+=hc[1]*Z; } misc('camp',z.x,z.y,S*.90,e*z.v,.60); glow(z.x,z.y,34*Z,'255,176,88',.26*e*z.v*(still?1:.85+.15*Math.sin(t*7))); } }
    else if(k==='fleet'&&window.USAN_SEA){ var F=f._f||(f._f=USAN_SEA.field(f[3])), Y=f[3], cum=f._c; if(!F) return; if(!cum){ cum=[0]; for(i=1;i<Y.length;i++) cum.push(cum[i-1]+Math.hypot((Y[i][0]-Y[i-1][0])*Math.cos(Y[i][1]*R),Y[i][1]-Y[i-1][1])); f._c=cum; } var len=cum[cum.length-1], at=function(u){ u=clamp(u,0,1)*len; for(var q=1;q<Y.length-1&&u>cum[q];) q++; var s=(u-cum[q-1])/((cum[q]-cum[q-1])||1); return [Y[q-1][0]+(Y[q][0]-Y[q-1][0])*s,Y[q-1][1]+(Y[q][1]-Y[q-1][1])*s]; };
      n=full?f[4]:Math.max(1,Math.ceil(f[4]*.7)); for(i=0;i<n;i++){ var lead=f[5]?1:clamp(r*1.18,0,1), u=lead-i*(f[5]?1/n:.62*S/Math.max(60,f._p||200))*(f[5]?1:.62); if(u<0) continue; if(f[5]) u=(i+.5)/n; var c0=at(u), z0=pt(c0), z1=pt([c0[0],c0[1]+.5]), ppd=Math.max(4,Math.hypot(z1.x-z0.x,z1.y-z0.y)*2); if(!i) f._p=ppd*len; var sz=S*1.16, rd=sz*.40/ppd, q2=USAN_SEA.ship(F,at,u,.03,rd,'alx'+fi+'/'+i); if(q2.d<rd*.5) continue; sz*=clamp(q2.d/rd,.5,1); z=pt(q2.ll); var w2=pt(USAN_SEA.ship(F,at,clamp(u+.02,0,1),.03,rd,'').ll), w3=pt(USAN_SEA.ship(F,at,clamp(u-.02,0,1),.03,rd,'').ll), aa=Math.atan2(w2.y-w3.y,w2.x-w3.x), al2=e*z.v*(f[5]?1:Math.min(1,(1-r)*14+.0+(b>=100?1:.25)));
        /* 항적은 뒤가 바다일 때만 */ var bx=z.x-Math.cos(aa)*sz*.62, by=z.y-Math.sin(aa)*sz*.62; var tail=at(clamp(u-.03,0,1)); if(!f[5]&&F.d(tail[0],tail[1])>rd*.35){ var gw=c.createLinearGradient(z.x,z.y,bx,by); gw.addColorStop(0,'rgba(208,232,246,'+(.30*al2).toFixed(3)+')'); gw.addColorStop(1,'rgba(208,232,246,0)'); c.strokeStyle=gw; c.lineWidth=sz*.10; c.lineCap='round'; c.beginPath(); c.moveTo(z.x,z.y); c.lineTo(bx,by); c.stroke(); }
        if(window.__ALXSEA) __ALXSEA.push([+q2.ll[0].toFixed(3),+q2.ll[1].toFixed(3),+q2.d.toFixed(3)]); list.push(['trireme',aa,z.x,z.y+(still?0:Math.sin(t*1.5+i*2)*1.1*Z),sz,al2]); } }
  });
  /* 한 자리에는 한 덩이만(M07) */ if(window.USAN_TROOPS){ var ONE=USAN_TROOPS.crowd(); list.forEach(function(q){ if(q[6]) q[5]*=ONE(q[2],q[3],q[4]*.62,q[5]); }); }
  list.sort(function(x,y){ return x[3]-y[3]; }).forEach(function(q){ if(q[0]==='*tower') misc('tower',q[2],q[3],q[4],q[5],.80); else { if(window.USAN_TROOPS&&q[6]) USAN_TROOPS.log([q[6][0],q[6][1],q[2],q[3],q[4]*.62,q[5],q[1],0,0,SIDE[q[0]]]); if(q.d) dust(q[2],q[3],20*Z,q[5]*.8,q[4]|0); put(q[0],q[1],q[2],q[3],q[4],q[5],q.id||(q[6]&&st.scene+'/'+q[6].join('/'))); } });
  (list.sp||[]).forEach(function(s){ for(var i=0;i<(full?11:5);i++){ var u=still?.5:(t*1.5+hash(i,1)*9)%1, x=s[0].x+(hash(i,2)-.5)*34*Z, y=s[0].y+32*Z+(hash(i,4)-.5)*56*Z, w=(2.6+u*4)*Z; c.globalAlpha=s[1]*(1-u)*.8; c.strokeStyle='#ffe9bd'; c.lineWidth=1.1; c.beginPath(); c.moveTo(x-w,y); c.lineTo(x+w,y); c.moveTo(x,y-w); c.lineTo(x,y+w); c.stroke(); } c.globalAlpha=1; });
  var boxes=(E.rects||[]).concat((E.obs||[])); HEADS.forEach(function(q){ var H=q[2], hx=q[0][0]-Math.cos(q[1])*H*.5, hy=q[0][1]-Math.sin(q[1])*H*.5; /* 다 온 길의 촉이 핀 이름과 겹치면 이름을 먼저 보인다(길은 핀까지 이어져 있다) */ if(!q[5]&&boxes.some(function(r){ return hx>r.x-H*.45&&hx<r.x+r.w+H*.45&&hy>r.y-H*.45&&hy<r.y+r.h+H*.45; })) return; var  w=H*.62, K=q[3]; c.save(); c.globalAlpha=q[4]; c.translate(q[0][0],q[0][1]); c.rotate(q[1]); c.beginPath(); c.moveTo(0,0); c.lineTo(-H,w); c.lineTo(-H*.70,0); c.lineTo(-H,-w); c.closePath(); c.lineJoin='round'; c.strokeStyle='rgba(4,8,16,.82)'; c.lineWidth=3.8; c.stroke(); c.fillStyle='rgb('+K.join(',')+')'; c.fill(); /* 왼쪽 위에서 오는 빛: 한쪽 날만 밝다 */ c.beginPath(); c.moveTo(0,0); c.lineTo(-H*.70,0); c.lineTo(-H,Math.sin(q[1]+2.3)>0?w:-w); c.closePath(); c.fillStyle='rgba(255,255,240,.42)'; c.fill(); c.restore(); });
  if(window.__ALXWAY) __ALXWAY.push({s:st.scene,p:p,heads:HEADS.map(function(q){ return q[0].concat(q[1]); })}); }
/* 진군로를 여기서 그리는 동안에는 엔진이 같은 길을 한 번 더 그리지 않게 한다(지구본의 dbg.noArcs). 그리기가 실패하면 엔진의 선이 곧바로 돌아온다 */
var LANE=null, bad=0, own=false;
function explore(){ return document.documentElement.classList.contains('mv-explore'); }
function staged(st){ return USAN_STAGE.on(st.scene)&&!explore(); }
function lane0(i){ return LANE.call(window.USAN_STAGE,i); }
function take(v){ var g=window.EXPLORATION_GLOBE; if(own===v||!g||!g.dbg) return; own=v; g.dbg({noArcs:v}); }
/* 엔진이 다 뜬 뒤에 무대 그리기 뒤에 잇는다 */
(function hook(){ var s=window.USAN_STAGE; if(!s||!s.draw||!window.USAN_DGATE){ setTimeout(hook,80); return; } if(s.draw.alx) return; var d=s.draw; LANE=s.lane; s.draw=function(c,E){ function run(k){ if(bad>2) return; c.save(); try{ draw(c,E,k);  }catch(e){ if(bad>1) take(false); if(!bad++&&window.console) console.warn('[alexander-fx]',e); } c.restore(); c.globalAlpha=1; } run(1); d.call(s,c,E); run(2); }; s.draw.alx=1; dirty(); })();
})();

/* ── 녹음 파일이 아직 없을 때: 언어 창의 한국어 음성도 다른 언어와 같이 '준비 중'으로 보인다.
      녹음이 완성되면 episode.json 의 audio.narration 에 파일 주소(../../audio/alexander/ko/scene-{nn}.mp3)를 적는다. 그러면 이 표시는 스스로 사라진다.
      그전까지 주소 칸을 비워 둔다. 없는 파일을 묻지 않으므로 콘솔에 오류가 찍히지 않는다 ── */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, SOON = { ko: '준비 중', en: 'Soon', ja: '準備中', 'zh-TW': '準備中', 'zh-CN': '准备中' },
    SAY = { ko: '음성은 준비 중이에요', en: 'Audio is coming soon', ja: '音声は準備中です', 'zh-TW': '語音準備中', 'zh-CN': '语音准备中' };
  function t(o) { return o[root.getAttribute('lang') || 'ko'] || o.ko; }
  function start(list) {
    if (!(window.USN && USN.slot)) return; var EP = USN.slot(0, 'ko');
    Promise.resolve(!EP).then(function (empty) {
      if (!empty) return;
      function mark() {
        var b = list.querySelector('[data-aud="ko"]'); if (!b) return;
        var s = b.lastChild, w = t(SOON), set = function (k, v) { if (b.getAttribute(k) !== v) b.setAttribute(k, v); };
        set('aria-checked', 'false'); set('aria-disabled', 'true'); set('aria-label', '한국어 (' + w + ')');
        if (s.textContent !== w) s.textContent = w;
      }
      /* 녹음이 들어갈 자리(지금은 0바이트 자리표시). 검사기가 '준비 중'으로 센다 */ var H = window.USANNOTE_HYBRID_CONFIG; if (H) H.audio = { base: 'audio/alexander/ko/', prefix: 'scene-', pad: 2, ext: '.mp3' };
      mark(); new MutationObserver(mark).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked', 'aria-disabled', 'aria-label'] });
      list.addEventListener('click', function (e) {
        if (!e.target.closest('[data-aud="ko"]')) return;
        e.preventDefault(); e.stopPropagation();
        var g = doc.getElementById('goldToast'); if (!g) return;
        g.textContent = t(SAY); g.classList.add('on'); clearTimeout(g._alx); g._alx = setTimeout(function () { g.classList.remove('on'); }, 1800);
      }, true);
    });
  }
  (function wait(n) { var l = doc.getElementById('audList'); if (l && l.firstChild) start(l); else if (n < 200) setTimeout(wait, 100, n + 1); })(0);
})();

/* ── 아직 오지 않은 때의 나라 이름과 범례는 보이지 않는다: 원고의 reveal.scenes[].before = {until, labels, legend}.
      until 은 그 장면의 단계가 바뀌는 자리(%)와 같다. 탐험 화면은 끝난 모습을 보여 주므로 그대로 둔다 ── */
(function () {
  'use strict';
  function name(R, k, l) { for (var i = 0; i < R.N; i++) { var g = (orig.call(R, i, l).legend || []).filter(function (x) { return x[0] === k; })[0]; if (g) return g; } return null; }
  var orig;
  (function hook(n) {
    var R = window.ROME, G = window.USAN_DGATE;
    if (!R || !R.scene || !G || !G.state || !window.USN || !USN.episode) { if (n < 400) setTimeout(function () { hook(n + 1); }, 50); return; }
    orig = R.scene;
    R.scene = function (i, l, raw) {
      var o = orig.apply(R, arguments), d = USN.episode.reveal.scenes[i], b = d && d.before, st, ex = document.documentElement.classList.contains('mv-explore');
      /* 탐험 화면의 자막은 두 줄에 다 들어오는 짧은 글로 쓴다. 긴 본문은 학습 화면에 있다 */
      if (ex && o && !raw && d && d.brief) { var x = {}, z; for (z in o) x[z] = o[z]; x.lede = d.brief[Math.max(0, ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'].indexOf(l || document.documentElement.getAttribute('lang') || 'ko'))]; x.points = []; x.exam = ''; return x; }
      if (!b || !o || raw || ex) return o;
      st = G.state(); if (st.scene !== i || st.pct >= b.until) return o;
      var c = {}, k; for (k in o) c[k] = o[k];
      c.labels = b.labels; c.legend = b.legend.map(function (x) { return name(R, x, l); }).filter(Boolean); return c;
    };
    try { R.setI18n({}); } catch (e) {}
  })(0);
})();

/* ── 범례 닫기 단추가 마지막 항목 위에 얹히지 않게 오른쪽 자리를 비워 둔다(학습 화면 · 낮은 가로 화면) ── */
(function () { var s = document.createElement('style'); s.textContent = '@media(max-height:480px){html.mv-study.mv-study.mv-study #mapbox #legend.legend,html.mv-study.mv-study.mv-study #legend.legend.legend{padding-right:30px!important}}' +
  /* 세로 폰의 연표: 해를 한 줄로 */ '@media(max-width:480px){#steps .step::after{font-size:12px!important;white-space:nowrap}}'; document.head.appendChild(s); })();

/* ── ▶ 는 이어서 본다 ──
      장면이 100% 에 닿으면 엔진이 1초 남짓 쉬었다가 다음 장면으로 넘어간다. 그 사이 ▶ 를 누르면 공용 코드는 '다 본 장면'으로 여겨 0% 로 되감았다.
      이제 그 장면에 머무는 동안 끝에 닿았으면(스스로 끝났든, 막대를 끝까지 끌었든) 다음 장면으로 이어 재생한다.
      이미 끝까지 본 장면을 다시 골라 들어온 때와 마지막 장면에서는 전처럼 처음부터 다시 본다 ── */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, at = { i: -1, run: false };
  function look() { var g = window.USAN_DGATE; return g && g.state ? g.state() : null; }
  (function watch() {
    requestAnimationFrame(watch); var s = look(); if (!s) return;
    if (s.scene !== at.i) at = { i: s.scene, run: false };
    if (s.pct < 100) at.run = true;
  })();
  window.addEventListener('click', function (e) {
    var t = e.target; if (window.USAN_VOICE_PASS || !t || !t.closest || !t.closest('#gvPlay,#widePlayBtn,#docentBtn')) return;
    var s = look(), A = doc.getElementById('docentAudio'); if (!s || s.playing || s.pct < 100 || !at.run || s.scene !== at.i || root.classList.contains('mv-explore') || (A && !A.paused && !A.ended)) return;
    var q = window.ROME && ROME.seq ? ROME.seq() : [], n = q[q.indexOf(s.scene) + 1]; if (n == null) return;
    var b = doc.querySelector('#steps .step[data-era="' + n + '"]'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); b.click();
    (function go(k) { var z = look(); if (z && z.scene === n) { if (z.pct >= 100) USAN_DGATE.seek(0); USAN_DGATE.play(); } else if (k < 40) setTimeout(function () { go(k + 1); }, 25); })(0);
  }, true);
})();
