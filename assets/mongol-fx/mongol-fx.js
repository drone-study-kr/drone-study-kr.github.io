/* 우산노트 · mongol-fx.js v2.1 (2027-01-01) — 몽골 제국 편 전용 지도 위 연출. 엔진(assets/core-v3.js)은 고치지 않는다
   쓰는 법   tone.js → core-v3.js → mongol-gl.js → mongol-fx.js 차례로 둔다
   하는 일   엔진의 무대 그리기(USAN_STAGE.draw) 바로 앞에 한 겹을 더 그린다. 같은 카메라·같은 진행률(USAN_DGATE)이라 되감아도 같은 그림이다
             기병·보병·성은 mongol-gl.js 가 3D 메시로 그린다. 발자국은 길 위의 정해진 자리에 찍히고, 흙먼지는 말 뒤로 흩어진다
   일정      episode.json 의 reveal.scenes[].fx 에 엔진이 모르는 이름으로 적는다
     ['horde', 시작%, 끝%, 진군로 번호, 색, 수, 종류]        기마군(종류를 적으면 창기병·보병)이 진군로를 따라 간다
     ['clash', 시작%, 끝%, [경도,위도], [종류,색,수], [종류,색,수], 'a'|'b'] 종류 = archer(궁기병) · lancer(창기병) · foot(보병)
     ['ring',  시작%, 끝%, [경도,위도], 색, 수, 성 모양]          기마군이 성을 돌며 에워싼다. 성 모양 = cn · isl · rus · fort · none
     ['yam',   시작%, 끝%, [진군로 번호…], 역 사이 각도]          역참길: 밤이 내린 지도 위로 등불이 이어지고, 물결과 전령의 불빛이 역에서 역으로 간다. 등불은 핀과 지명을 비켜 선다
   규칙      캔버스 해상도는 엔진을 따른다(DPR 1.5 이하). 기병·성의 수와 크기는 모식 표현이다. 배는 그리지 않고, 물 위에 놓이는 병사는 그리지 않는다 */
(function(){
'use strict';
var doc=document, TAU=Math.PI*2, RAD=Math.PI/180;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function ss(a,b,x){ x=clamp((x-a)/((b-a)||1e-9),0,1); return x*x*(3-2*x); }
function hash(a,b){ var x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x); }
function U(o,l){ var c=Math.cos(l*RAD); return [c*Math.sin(o*RAD),Math.sin(l*RAD),c*Math.cos(o*RAD)]; }
function hex(h){ var n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function mix(a,b,t){ var x=hex(a),y=hex(b); return 'rgb('+[0,1,2].map(function(i){ return Math.round(x[i]+(y[i]-x[i])*t); }).join(',')+')'; }

/* ═ 한 겹 그리기 ═ */
var EP=null, G3=window.USN_MGL, GL=null, asked=false, ST=Math.sin(G3?G3.TILT:.62);
function warm(){ if(GL||asked||!G3) return; asked=true; G3.common().then(function(g){ GL=g; if(g&&!(window.USHELL&&USHELL.eco)) setTimeout(function(){ if(innerWidth>700) G3.close().then(g.more).catch(function(){}); },4000); }).catch(function(x){ if(window.console) console.warn('[mongol-fx]',x); }); }
function dust(){ return G3.dust(); }
var lamp=null; function light(){ if(lamp) return lamp; lamp=doc.createElement('canvas'); lamp.width=lamp.height=128; var c=lamp.getContext('2d'), g=c.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,250,228,1)'); g.addColorStop(.055,'rgba(255,240,196,1)'); g.addColorStop(.11,'rgba(255,214,132,.62)'); g.addColorStop(.26,'rgba(255,186,90,.27)'); g.addColorStop(.55,'rgba(255,164,62,.085)'); g.addColorStop(1,'rgba(255,150,40,0)'); c.fillStyle=g; c.fillRect(0,0,128,128); return lamp; }
/* 말발굽 자국: 앞이 둥근 초승달. 파인 그늘과 튀어나온 흙 가장자리 */
var hoof=null; function print(){ if(hoof) return hoof; hoof=doc.createElement('canvas'); hoof.width=hoof.height=32; var c=hoof.getContext('2d'); c.translate(16,16); c.lineCap='round'; c.strokeStyle='rgba(255,214,160,.34)'; c.lineWidth=7; c.beginPath(); c.arc(-1,1.4,8,-2.1,2.1); c.stroke(); c.strokeStyle='rgba(12,6,3,.86)'; c.lineWidth=5; c.beginPath(); c.arc(0,0,8,-2.1,2.1); c.stroke(); return hoof; }
var CC={}; function cloth(h){ if(CC[h]) return CC[h]; var v=hex(h).map(function(x){ return Math.pow(x/255,2.2); }), m=Math.max(v[0],v[1],v[2]); return CC[h]=v.map(function(x){ return Math.pow(x/m,1.25)*.34+.012; }); }
function lonlat(q){ return q.length===2?q:[Math.atan2(q[0],q[2])/RAD,Math.asin(clamp(q[1],-1,1))/RAD]; }
/* 핀과 지명의 자리(무대 좌표). 0.2초마다 다시 읽는다 */
var TAG=[], tagAt=0; function tags(c){ var n=performance.now(); if(n-tagAt<200) return TAG; tagAt=n; var b=c.canvas.getBoundingClientRect(), o=[]; Array.prototype.forEach.call(doc.querySelectorAll('.gpin,.gpin-lbl,#globeOverlay .glab'),function(e){ var r=e.getBoundingClientRect(); if(r.width>1&&!e.classList.contains('mfx-under')&&+getComputedStyle(e).opacity>.1) o.push([r.left-b.left,r.top-b.top,r.right-b.left,r.bottom-b.top]); }); return TAG=o; }
function clear(x,y,m){ for(var i=0;i<TAG.length;i++){ var r=TAG[i]; if(x>r[0]-m&&x<r[2]+m&&y>r[1]-m&&y<r[3]+m) return false; } return true; }
var MAXU=1.5;   /* 휴대폰에서 이미 말 한 마리가 약 58px 이던 편이라 키우는 상한을 낮게 둔다(assets/usan-world/unit-scale.js) */
function draw(c,E){
  var st=window.USAN_DGATE&&USAN_DGATE.state(), D=st&&EP.reveal.scenes[st.scene]; if(!D||!USAN_STAGE.on(st.scene)) return;
  warm();
  var p=st.pct, W=E.W, H=E.H, t=E.reduce?0:E.t, full=st.q==='full', eco=window.USHELL&&USHELL.eco, COL=EP.reveal.colors, o={x:0,y:0,z:0,w:0}, DPR=c.canvas.width/W||1;
  var K=clamp(Math.min(W,H*1.25)/560,.80,1.35)*clamp(Math.pow(.34/Math.max(.05,E.dist-1),.30),.62,1.10), S=28*K*(window.USAN_SCALE?USAN_SCALE.k(W,H,MAXU):1);   /* S: 1m 가 화면에서 몇 px 인가. 말 한 마리가 휴대폰에서 약 58px, 컴퓨터에서 약 98px */
  var men=[], town=[], over=[], TR=window.USAN_TROOPS, FI=0, ONE=TR?TR.crowd():function(){ return 1; };
  function pt(q){ E.proj(q.length===2?U(q[0],q[1]):q,o); return {x:o.x,y:o.y,v:o.w>.02?clamp((o.z-E.limb)/.05,0,1):0}; }
  function env(a,b,m){ m=m||2.4; return Math.min(ss(a,a+m,p),b>=100?1:1-ss(b-m,b,p)); }
  function lane(ai){ var a=D.arr[ai]; if(!a) return 1; return clamp((p-a[0])/((a[1]-a[0])||1),0,1); }
  function img(cv,x,y,w,h,a){ if(a<.02) return; c.globalAlpha=Math.min(1,a); c.drawImage(cv,x,y,w,h); }
  /* 병사는 땅 위에만: 기준점(ll) 둘레의 화면 좌표를 경위도로 되돌려 물 위인지 본다. 물이면 그 한 명은 그리지 않는다 */
  function ground(ll,F){ F=F||(window.USAN_SEA&&USAN_SEA.field([ll])); if(!F) return null; var Z=pt(ll), A=pt([ll[0]+.25,ll[1]]), B=pt([ll[0],ll[1]+.25]), ax=(A.x-Z.x)*4, ay=(A.y-Z.y)*4, bx=(B.x-Z.x)*4, by=(B.y-Z.y)*4, q=ax*by-ay*bx; if(Math.abs(q)<1e-6) return null; var wet9=function(x,y){ var dx=x-Z.x, dy=y-Z.y; return F.d(ll[0]+(dx*by-dy*bx)/q,ll[1]+(ax*dy-ay*dx)/q)>-.01; }, g=Math.max(1,Math.hypot(bx,by)); wet9.al=function(x,y,w){ var dx=x-Z.x, dy=y-Z.y, d=(F.d(ll[0]+(dx*by-dy*bx)/q,ll[1]+(ax*dy-ay*dx)/q)+.01)*g; return window.USAN_TROOPS?USAN_TROOPS.shore(d,w):d<0?1:0; }; return wet9; }
  /* yaw 0 = 오른쪽, 양수 = 화면 아래(보는 이) 쪽 */
  function man(kind,col,x,y,yaw,a,s,id,clip,wet){ if(a<.02||x<-90||x>W+90||y<-60||y>H+120) return false; var L=1.35*S*s, cx=Math.cos(yaw)*L, cy=Math.sin(yaw)*L*ST; if(wet){ a*=Math.min(wet.al(x,y,S*.5),wet.al(x+cx,y+cy,S*.5),wet.al(x-cx,y-cy,S*.5)); if(a<.02) return false; } var zz=S*s*(kind==='foot'?1.6:2.1); a*=ONE(x,y,zz,a); if(a<.02) return false; if(TR) TR.log([kind+col+FI,id,x,y,zz,a,yaw,kind==='foot'?0:1,0,col]); var rate=clip===0?(kind==='foot'?0:1.75):clip===1?.95:.22; men.push({kind:kind,x:x,y:y,s:S*s,yaw:yaw,u:((t*rate*(.94+.12*hash(id,3))+hash(id,2))%1+1)%1,clip:clip,coat:Math.floor(hash(id,8)*6),col:cloth(COL[col]||col),a:a}); return true; }
  function puff(x,y,s,a,k){ img(dust(k),x-s/2,y-s*.62,s,s*.80,a); }
  D.fx.forEach(function(f,fi){ FI=fi;
    var k=f[0], a=f[1], b=f[2]; if(p<a||p>b) return; var e=env(a,b), r=clamp((p-a)/(b-a),0,1), z, i;
    if(k==='horde'){
      var L=E.lane(f[3]); if(!L) return; if(f._F===undefined){ var LP=[]; for(var jj=0;jj<L.pts.length;jj+=Math.max(1,Math.floor(L.pts.length/24))) LP.push(lonlat(L.pts[jj])); f._F=window.USAN_SEA&&USAN_SEA.field(LP)||null; }
      var T=L.pts, M=T.length, h=lane(f[3]), kind=f[6]||'archer', foot=kind==='foot', n=Math.max(3,Math.round((eco?.36:full?.58:.46)*f[5])), hold=D.arr[f[3]][1], done=h>=1, fade=e*(1-ss(hold+(b-hold)*.45,b,p)); if(h<=0||fade<.01) return;
      /* 지나온 길을 화면 거리로 잰다 */
      var hd=Math.floor(h*(M-1)), st2=Math.max(1,Math.round(M/260)), P=[], q0=null, acc=0, far=S*(foot?16:30); /* 머리는 표본 칸 사이를 이어 읽는다: 칸을 넘을 때마다 대열이 덜컥거리지 않게 */ var hf=h*(M-1)-hd; if(hf>1e-4&&hd<M-1){ var h0=pt(T[hd]), h1_=pt(T[hd+1]); q0={x:h0.x+(h1_.x-h0.x)*hf,y:h0.y+(h1_.y-h0.y)*hf,v:h0.v}; P.push([q0.x,q0.y,q0.v,0,hd+1]); } for(var j=hd;j>=0&&acc<far;j-=st2){ z=pt(T[j]); if(q0) acc+=Math.hypot(z.x-q0.x,z.y-q0.y); P.push([z.x,z.y,z.v,acc,j]); q0=z; } if(P.length<2) return;
      function at(d){ var i=1; while(i<P.length-1&&P[i][3]<d) i++; var A=P[i-1], B=P[i], u=clamp((d-A[3])/((B[3]-A[3])||1),0,1), A2=P[Math.max(0,i-3)], B2=P[Math.min(P.length-1,i+2)], dx=A2[0]-B2[0], dz=(A2[1]-B2[1])/ST, l=Math.hypot(dx,dz)||1; return {x:A[0]+(B[0]-A[0])*u,y:A[1]+(B[1]-A[1])*u,v:Math.min(A[2],B[2]),dx:dx/l,dz:dz/l,j:A[4],end:d>P[P.length-1][3]+1}; }
      /* 발자국: 길 위의 정해진 자리에 찍혀 움직이지 않는다. 멀어질수록 옅다 */
      var gap=Math.max(1,Math.pow(2,Math.round(Math.log2(Math.max(1,S*.42/Math.max(.02,acc/Math.max(1,hd-P[P.length-1][4]))))))), pr=print(); for(i=1;i<P.length;i++) for(j=P[i-1][4];j>P[i][4];j--){ if(j%gap) continue; var u=(P[i-1][4]-j)/((P[i-1][4]-P[i][4])||1), d=P[i-1][3]+(P[i][3]-P[i-1][3])*u, q=at(d); if(d<S*1.2) continue; for(var w=0;w<(foot?2:3);w++){ var kk=j*3+w, off=(hash(kk,1)-.5)*(foot?2.6:3.8)*S, x=q.x-q.dz*off+(hash(kk,2)-.5)*S*.5, y=q.y+q.dx*off*ST, s3=S*(foot?.12:.17), al=.72*fade*q.v*ss(far,far*.25,d); if(al<.03) continue; c.save(); c.globalAlpha=al; c.translate(x,y); c.scale(1,ST); c.rotate(Math.atan2(q.dz,q.dx)); c.drawImage(pr,-s3,-s3,s3*2,s3*2); c.restore(); } }
      /* 병사는 표본이 아니라 길 위의 정확한 거리에 선다(USAN_TROOPS.trail, 규격 M07) */ var on=TR?TR.trail(function(x){ return TR.between(T,x,function(q){ var g=pt(q); return [g.x,g.y,g.v]; }); },h*(M-1),S*(foot?24:44),Math.max(1,M/260),S*1.6):null, spot=function(d){ var q=on(d), A=on(Math.max(0,d-S*1.5))||q, B=on(Math.min(on.len,d+S*1.5))||q; if(!q) return null; var dx=A[0]-B[0], dz=(A[1]-B[1])/ST, l=Math.hypot(dx,dz)||1; return {x:q[0],y:q[1],v:q[2],dx:dx/l,dz:dz/l}; }; if(!on) return;
      var list=[], m=0, row=foot?3:3; for(var rk=0;m<n&&rk<12;rk++) for(var fl=0;fl<row&&m<n;fl++){ var fx=fl===0?0:fl===1?1:-1, d2=(rk*(foot?1.5:3.15)+Math.abs(fx)*(foot?.1:1.45)+(hash(m,5)-.5)*.5)*S, g=spot(Math.max(0,d2)), lat=(fx*(foot?1.05:1.45)+(hash(m,4)-.5)*.35)*S; if(!g){ m++; continue; } list.push([g.x-g.dz*lat,g.y+g.dx*lat*ST,Math.atan2(g.dz,g.dx),g.v*(1-Math.pow(m/n,3)*.35),m,g]); m++; }
      /* 흙먼지: 뒤로 갈수록 크고 옅게 흩어진다 */
      if(!foot) list.forEach(function(q){ for(i=0;i<(eco?2:4);i++){ var u=E.reduce?(i+.5)/4:(t*.62+hash(q[4],i+20)+i/4)%1, g=q[5], s=(.9+u*2.5)*S, bx=-(1.0+u*3.4)*S; over.push([q[0]+g.dx*bx+(hash(q[4],i)-.5)*S*.8,q[1]+g.dz*bx*ST-u*S*.55+S*.18,s,Math.sin(Math.min(1,u*1.15)*Math.PI)*(done?.20:.50)*q[3]*fade]); } });
      list.forEach(function(q){ if(!f._g||f._gt!==t){ f._gt=t; var mid=Math.round(h*(M-1)*.97); f._g=f._F?ground(lonlat(T[mid]),f._F):null; } var wet=f._g; man(kind,f[4],q[0],q[1],q[2],q[3]*fade,foot?1.05:1,q[4]+fi*31,done?2:0,wet); }); }
    else if(k==='clash'){
      z=pt(f[3]); if(!z.v) return; var wet=ground(f[3]), near=ss(a,a+(b-a)*.40,p), mel=ss(a+(b-a)*.34,a+(b-a)*.5,p)*(1-ss(b-(b-a)*.2,b,p)), lose=ss(a+(b-a)*.5,b-(b-a)*.1,p), y0=z.y+S*.9, Q=.86, AX=0; if(wet){ var TRY=f._ax==null?[0,.7,-.7,1.2,-1.2,1.57]:[]; if(f._ax!=null) AX=f._ax; for(i=0;i<TRY.length;i++){ var c9=Math.cos(TRY[i])*S*Q, s9=Math.sin(TRY[i])*S*Q*ST, bad=0; [2.5,4.5,6.5].forEach(function(d){ [1,-1].forEach(function(g){ if(wet(z.x+c9*d*g,y0+s9*d*g)) bad++; }); }); if(!bad||i===TRY.length-1){ AX=f._ax=TRY[i]; break; } } } /* 방향은 한 번만 정한다 */ var CA=Math.cos(AX), SA=Math.sin(AX);   /* 바닷가의 전투: 두 편이 모두 땅에 서도록 맞붙는 방향을 돌린다 */
      [[f[4],-1,'a'],[f[5],1,'b']].forEach(function(s){ var A=s[0], ft=A[0]==='foot', nn=Math.max(3,Math.round(A[2]*(eco?.34:full?.55:.42)*(ft?1.25:1))), rows=ft?4:3, win=f[6]===s[2]; for(var m=0;m<nn;m++){ var rk=Math.floor(m/rows), fl=m%rows-(rows-1)/2, d0=8.6-near*6.1+rk*(ft?1.35:2.7), X=s[1]*(d0+mel*.6*(win?-1:1)+(win?0:lose*4.2))+(hash(m,7)-.5)*.5, Z=fl*(ft?1.5:2.2)+(hash(m,9)-.5)*.4, dead=hash(m,11)*.8, al=win?1:(hash(m,11)<lose*.85?1-ss(dead,dead+.22,lose):1), flee=!win&&lose>.55, face=(s[1]>0)!==flee?Math.PI:0; man(A[0],A[1],z.x+(X*CA-Z*SA)*S*Q,y0+(X*SA+Z*CA)*S*Q*ST,face+AX+(hash(m,13)-.5)*.35,al*e*z.v,Q,m+(s[1]>0?60:0)+fi*13,near<.98||flee||mel>.2&&!ft?0:2,wet); } });
      for(i=0;i<(eco?4:12);i++){ var u6=E.reduce?.5:(t*.30+hash(i,3))%1; var dX=(hash(i,5)-.5)*11*S*Q, dZ=(hash(i,6)-.5)*5*S, ux=z.x+dX*CA-dZ*SA, uy=y0+(dX*SA+dZ*CA)*ST; if(wet&&wet(ux,uy)) continue; over.push([ux,uy-u6*S*.7,(1.8+u6*3)*S,Math.sin(u6*Math.PI)*e*z.v*(.24+.34*mel)]); }
      if(mel>.03) f._a=[z.x,y0,mel*e*z.v,f[6]==='a'?-1:1,CA,SA]; else f._a=null; }
    else if(k==='ring'){
      z=pt(f[3]); if(!z.v) return; var wet2=ground(f[3]), n2=Math.max(4,Math.round(f[5]*(eco?.38:full?.60:.48))), pr2=ss(a+(b-a)*.5,b,p), come=ss(a,a+(b-a)*.3,p), sc=.62, none=f[6]==='none', cw=74*K, cy=z.y+(none?10:14)*K, rx=(none?62:60)*K+S*sc*.4;
      for(i=0;i<n2;i++){ var an=i/n2*TAU+(E.reduce?0:t*.24)+hash(i,5)*.22, RR=(rx+hash(i,3)*13*K)*(1+.55*(1-come)), px=z.x+Math.cos(an)*RR, py=cy+Math.sin(an)*RR*ST*.98; var ok2=man('archer',f[4],px,py,an+Math.PI/2,e*z.v,sc,i+fi*17,0,wet2); if(ok2&&i%2===0) over.push([px+Math.sin(an)*S*1.1,py-Math.cos(an)*S*.6,S*2.3,.34*e*z.v*come]); }
      /* 'none': 그 자리에 입체 유적이 서므로 도시를 겹쳐 그리지 않는다 */
      if(!none) town.push({id:f[6]||'isl',x:z.x,y:cy,s:cw/(f[6]==='cn'?84:f[6]==='rus'?80:f[6]==='fort'?84:76),yaw:.42,p:1,a:e*z.v,tilt:G3.TILT,tex:.6}); f._f=pr2>.02?[z.x,cy,cw,pr2*e*z.v]:null; }
  });
  /* 땅 → 그림자 → 성과 병사 → 먼지 → 불과 화살 */
  if(GL&&!GL.lost&&(men.length||town.length)){ c.globalAlpha=1; var X0=1e9,Y0=1e9,X1=-1e9,Y1=-1e9; men.forEach(function(q){ var m=q.s; X0=Math.min(X0,q.x-3.2*m); X1=Math.max(X1,q.x+5.2*m); Y0=Math.min(Y0,q.y-4.6*m); Y1=Math.max(Y1,q.y+2.6*m); }); town.forEach(function(q){ var m=q.s*62; X0=Math.min(X0,q.x-m); X1=Math.max(X1,q.x+m*1.3); Y0=Math.min(Y0,q.y-m); Y1=Math.max(Y1,q.y+m); }); GL.begin(W,H,DPR,[X0,Y0,X1,Y1]); town.forEach(function(q){ GL.mon(q.id,q,0); }); GL.riders(men,t,0); town.forEach(function(q){ GL.mon(q.id,q,1); }); GL.riders(men,t,1); GL.end(c); }
  over.forEach(function(q){ puff(q[0],q[1],q[2],q[3]); });
  D.fx.forEach(function(f,fi){ var a=f[1], b=f[2], i; if(p<a||p>b) return;
    if(f[0]==='clash'&&f._a){ var q=f._a, w1=q[3], NA=eco?8:22; c.lineCap='round'; for(i=0;i<NA;i++){ var u2=E.reduce?hash(i,1):(t*1.0+hash(i,1))%1, a1=w1*(3.2+hash(i,2)*2.6)*S, b1=(hash(i,3)-.5)*4*S, a2=-w1*(1.6+hash(i,4)*3)*S, b2=(hash(i,5)-.5)*4*S, x1=q[0]+a1*q[4]-b1*q[5], y1=q[1]+(a1*q[5]+b1*q[4])*ST-S*1.7, x2=q[0]+a2*q[4]-b2*q[5], y2=q[1]+(a2*q[5]+b2*q[4])*ST-S*.6, hh=S*(1.6+hash(i,6)*1.3), P=function(u){ return [x1+(x2-x1)*u,y1+(y2-y1)*u-hh*4*u*(1-u)]; }, A1=P(u2), B1=P(Math.max(0,u2-.055)), C1=P(Math.max(0,u2-.043)); c.globalAlpha=q[2]*Math.min(1,u2*9,(1-u2)*9); c.strokeStyle='#8a6a46'; c.lineWidth=Math.max(.8,.055*S); c.beginPath(); c.moveTo(B1[0],B1[1]); c.lineTo(A1[0],A1[1]); c.stroke(); c.strokeStyle='#efe6d2'; c.lineWidth=Math.max(1.2,.10*S); c.beginPath(); c.moveTo(B1[0],B1[1]); c.lineTo(C1[0],C1[1]); c.stroke(); } }
    else if(f[0]==='ring'&&f._f){ var g=f._f; for(i=0;i<(eco?4:9);i++){ var u3=E.reduce?.5:(t*.13+hash(i,31))%1, sx=g[0]+(hash(i,32)-.5)*g[2]*.62, s3=(.22+u3*.62)*g[2]; c.save(); c.filter='none'; c.globalCompositeOperation='multiply'; img(dust(),sx+u3*16*K-s3/2,g[1]-g[2]*.10-u3*g[2]*.62-s3/2,s3,s3*.9,g[3]*(1-u3)*.85); c.restore(); if(i<5){ var fl2=.7+.3*Math.sin(t*9+i*2.1); c.globalCompositeOperation='lighter'; img(light(),sx-15*K,g[1]-g[2]*.12-15*K,30*K*fl2,30*K*fl2,g[3]*.9); c.globalCompositeOperation='source-over'; } } }
    else if(f[0]==='yam') yam(f,env(a,b)); });
  c.globalAlpha=1;
  /* ═ 역참 ═ 밤이 내린 지도 위로 등불이 이어진다 */
  function yam(f,e){ tags(c); var n=ss(f[1],f[1]+7,p)*(f[2]>=100?1:e);
    c.save(); var v=c.createRadialGradient(W/2,H*.46,Math.min(W,H)*.18,W/2,H*.46,Math.max(W,H)*.72); v.addColorStop(0,'rgba(5,9,26,'+(.46*n).toFixed(3)+')'); v.addColorStop(1,'rgba(3,5,16,'+(.78*n).toFixed(3)+')'); c.globalAlpha=1; c.fillStyle=v; c.fillRect(0,0,W,H); c.globalCompositeOperation='lighter'; c.lineCap='round'; c.lineJoin='round';
    f[3].forEach(function(ai,li){ var L=E.lane(ai), i, j, z; if(!L) return; var T=L.pts, M=T.length, h=lane(ai); if(h<=0) return; var step=Math.max(1,Math.round(M/170)), P=[], N=Math.round(h*(M-1)); for(j=0;j<=N;j+=step) P.push(pt(T[j])); if(P.length<2) return; if(f._l===undefined) f._l={}; var A=f._l[ai]; if(!A){ A=0; for(j=8;j<M;j+=8) A+=Math.acos(clamp(T[j][0]*T[j-8][0]+T[j][1]*T[j-8][1]+T[j][2]*T[j-8][2],-1,1)); A=f._l[ai]=A/RAD; }
      /* 길: 옅은 빛 띠 위로 밝은 물결이 지나간다. 밝기 다섯 단계로 묶어 그린다 */
      function stroke(w,al,col,test){ c.strokeStyle='rgba('+col+','+al+')'; c.lineWidth=w*K; c.beginPath(); var on=false; P.forEach(function(q,m){ if(q.v<.3||test&&!test(m)){ on=false; return; } if(on) c.lineTo(q.x,q.y); else { if(m&&P[m-1].v>=.3&&test) { c.moveTo(P[m-1].x,P[m-1].y); c.lineTo(q.x,q.y); } else c.moveTo(q.x,q.y); } on=true; }); c.stroke(); }
      c.globalAlpha=e; stroke(13,.040,'255,160,60'); stroke(5,.09,'255,190,96'); stroke(1.1,.46,'255,220,156'); var wl=Math.max(2,A/13), B=P.map(function(q,m){ var x=(m*step/(M-1)*wl-(E.reduce?0:t*.20)+li*.37)%1; x=(x+1)%1; return x>.62?Math.floor(clamp((x-.62)/.38,0,.999)*4):-1; }); for(i=0;i<4;i++) (function(i){ var is=function(m){ return B[m]===i; }; stroke(7,.035+.055*i,'255,186,86',is); stroke(1.5,.10+.20*i,'255,238,198',is); })(i);
      /* 역: 길이를 고르게 나눈 자리에 등불. 핀이나 지명과 겹치면 길을 따라 옆으로 비켜 세우고, 비킬 곳이 없으면 그 등불은 켜지 않는다 */
      var NS=Math.max(3,Math.round(A/(f[4]||2.4))), R=9*K; for(i=0;i<=NS;i++){ var u=i/NS, w=-1, D9=[0,.22,-.22,.42,-.42]; for(var q=0;q<D9.length;q++){ var x=clamp((i+D9[q])/NS,0,1); if(x>h) continue; z=pt(T[Math.round(x*(M-1))]); if(z.v>0&&clear(z.x,z.y,R)){ w=x; break; } } if(w<0) continue; var born=ss(0,.05,h-u+(h>=1?.05:0)), tw=E.reduce?.9:.80+.20*Math.sin(t*1.7+i*1.7+li), big=i%4===0; z=pt(T[Math.round(w*(M-1))]); var s4=(big?74:52)*K*(1+(1-born)*1.2); img(light(),z.x-s4/2,z.y-s4/2,s4,s4,e*z.v*tw*born*(big?1:.82)); if(born<1&&h<1){ c.globalAlpha=e*z.v*(1-born)*.7; c.strokeStyle='rgba(255,214,140,.8)'; c.lineWidth=1; c.beginPath(); c.arc(z.x,z.y,(4+born*20)*K,0,TAU); c.stroke(); } }
      /* 전령: 말이 역에서 역으로 달린다. 이름표 밑에서는 옅어진다 */
      if(!E.reduce) for(i=0;i<(full?3:2);i++){ var u5=(t*(.040+.010*hash(li,i))+hash(li,i+9))%1, dir=i%2?-1:1; for(j=0;j<9;j++){ var vv=dir>0?u5-j*.006:1-u5+j*.006; if(vv<0||vv>h) continue; z=pt(T[Math.round(vv*(M-1))]); var s5=(34-j*3)*K, dim=clear(z.x,z.y,3)?1:.22; img(light(),z.x-s5/2,z.y-s5/2,s5,s5,e*z.v*(1-j/9)*dim*Math.min(1,u5*14,(1-u5)*14)); } } });
    c.restore(); }
}
/* 엔진의 무대가 준비되면 그 앞에 한 겹을 끼운다. 실패해도 지도와 엔진의 연출은 그대로 남는다 */
var n=0; (function wait(){ var s=window.USAN_STAGE; if(!s||!s.draw||!window.USAN_DGATE||!(window.USN&&USN.episode)){ if(n++<1200) setTimeout(wait,50); return; } EP=USN.episode; if(EP.reveal.type!=='stage') return; setTimeout(warm,900); var base=s.draw, dead=false;
  s.draw=function(c,E){ if(!dead) try{ c.save(); draw(c,E); c.restore(); }catch(x){ c.restore(); dead=true; if(window.console) console.warn('[mongol-fx]',x); } base(c,E); }; window.USN_MONGOL_FX={version:'2.0',ok:function(){ return !dead; },ready:function(){ return !!GL; }}; })();

/* ── 지명과 핀이 조작 단추·자막·범례·서명 밑으로 들어가면 그동안만 감춘다(겹침 0px) ── */
(function(){ var H=[], hAt=0, css=document.createElement('style'); css.textContent='.mfx-under{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:none!important;animation:none!important}'; document.head.appendChild(css);
  function shown(e){ var o=1, x=e; if(e.checkVisibility&&!e.checkVisibility({visibilityProperty:true})) return false; for(;x&&x!==document.body&&x.nodeType===1;x=x.parentElement) o*=+getComputedStyle(x).opacity; return o>.12; }
  function text(e){ var g=document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }
  function hud(){ var L=[]; ['.usn-cap','.usn-chips>*','.usn-gear','.usn-find-b','.usn-wm','header.top','#mapbox .wm','#legend>*'].forEach(function(q){ Array.prototype.forEach.call(document.querySelectorAll(q),function(e){ if(shown(e)) L.push(e.getBoundingClientRect()); }); }); ['#gvCapMain','.wm-src'].forEach(function(q){ Array.prototype.forEach.call(document.querySelectorAll(q),function(e){ if(shown(e)) L.push(text(e)); }); }); H=L.filter(function(r){ return r.width>2&&r.height>2; }); }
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
    if(u) fetch(u,{method:'HEAD',cache:'no-cache'}).then(function(r){ var c=r.headers.get('content-length'); ok=r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')&&(c===null||+c>=1000); if(window.USN_MONGOL_VOICE) USN_MONGOL_VOICE.ok=ok; }).catch(function(){}); })(); })();

/* ── 옛 우산 도형 치우기 ──  엔진에 숨은 채 남아 있는 옛 서명 그림을 지운다. 서명은 공용 셸의 새 우산 하나만 쓴다 */
(function(){ var n=0; (function wait(){ Array.prototype.forEach.call(document.querySelectorAll('#mapbox .wm svg,#fsWm svg'),function(e){ if(!e.closest('.usn-wm')) e.remove(); }); if(n++<40) setTimeout(wait,250); })(); })();

})();
