/* 우산노트 · geo-forge.js v1.0
   시네마틱 모형 공용 대장간: 바위(평면 깎기) · 고딕 아치 · 기와 지붕 · 나무 · 배/비행기 부품을 삼각형 배열로 만든다.
   three.js 에 기대지 않는다. out() 이 {p,n,uv,c} 배열을 돌려주면 각 편의 엔진이 자기 BufferGeometry 로 옮긴다. */
(function(root){
'use strict';
var PI=Math.PI, TAU=PI*2;
function rng(i){ return function(){ i|=0; i=i+1831565813|0; var e=Math.imul(i^i>>>15,1|i); e=e+Math.imul(e^e>>>7,61|e)^e; return ((e^e>>>14)>>>0)/4294967296; }; }
function h3(x,y,z){ var n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return n-Math.floor(n); }
function vn(x,y,z){ var i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=x-i,g=y-j,h=z-k; f=f*f*(3-2*f); g=g*g*(3-2*g); h=h*h*(3-2*h);
  function l(a,b,t){ return a+(b-a)*t; } return l(l(l(h3(i,j,k),h3(i+1,j,k),f),l(h3(i,j+1,k),h3(i+1,j+1,k),f),g),l(l(h3(i,j,k+1),h3(i+1,j,k+1),f),l(h3(i,j+1,k+1),h3(i+1,j+1,k+1),f),g),h); }
function fbm(x,y,z,o){ var s=0,a=.5,t=0; for(var n=0;n<(o||4);n++){ s+=vn(x,y,z)*a; t+=a; a*=.5; x=x*2.03+17.1; y=y*2.01+3.7; z=z*2.05+9.2; } return s/t; }
function ridge(x,y,z,o){ var s=0,a=.5,t=0; for(var n=0;n<(o||4);n++){ s+=(1-Math.abs(vn(x,y,z)*2-1))*a; t+=a; a*=.5; x=x*2.07+11.3; y=y*2.03+5.9; z=z*2.01+1.7; } return s/t; }
function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; } function add(a,b){ return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]; } function mul(a,k){ return [a[0]*k,a[1]*k,a[2]*k]; }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; } function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function norm(a){ var l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; } function mix(a,b,t){ return a+(b-a)*t; }

function Forge(){ this.p=[]; this.n=[]; this.u=[]; this.c=[]; this.M=[1,0,0,0, 0,1,0,0, 0,0,1,0]; this.S=[]; this.k=[1,1,1]; }
var F=Forge.prototype;
/* 변환 쌓기: at(x,y,z,ry,s,rx,rz) … end() */
F.at=function(x,y,z,ry,s,rx,rz){ this.S.push(this.M); var c=Math.cos(ry||0),n=Math.sin(ry||0),a=Math.cos(rx||0),b=Math.sin(rx||0),d=Math.cos(rz||0),e=Math.sin(rz||0), S=s==null?[1,1,1]:(typeof s==='number'?[s,s,s]:s);
  /* R = Ry·Rx·Rz */ var R=[c*d+n*b*e,-c*e+n*b*d,n*a, a*e,a*d,-b, -n*d+c*b*e,n*e+c*b*d,c*a], L=[R[0]*S[0],R[1]*S[1],R[2]*S[2],x, R[3]*S[0],R[4]*S[1],R[5]*S[2],y, R[6]*S[0],R[7]*S[1],R[8]*S[2],z], M=this.M, o=[];
  for(var i=0;i<3;i++) for(var j=0;j<4;j++) o.push(M[i*4]*L[j]+M[i*4+1]*L[4+j]+M[i*4+2]*L[8+j]+(j===3?M[i*4+3]:0)); this.M=o; return this; };
F.end=function(){ this.M=this.S.pop(); return this; };
F.color=function(r,g,b){ this.k=[r,g==null?r:g,b==null?r:b]; return this; };
F.v=function(q){ var M=this.M; return [M[0]*q[0]+M[1]*q[1]+M[2]*q[2]+M[3],M[4]*q[0]+M[5]*q[1]+M[6]*q[2]+M[7],M[8]*q[0]+M[9]*q[1]+M[10]*q[2]+M[11]]; };
F.d=function(q){ var M=this.M; return norm([M[0]*q[0]+M[1]*q[1]+M[2]*q[2],M[4]*q[0]+M[5]*q[1]+M[6]*q[2],M[8]*q[0]+M[9]*q[1]+M[10]*q[2]]); };
F.tri=function(a,b,c,na,nb,nc,ua,ub,uc){ var A=this.v(a),B=this.v(b),C=this.v(c),N=na?null:norm(cross(sub(B,A),sub(C,A)));
  this.p.push(A[0],A[1],A[2],B[0],B[1],B[2],C[0],C[1],C[2]); var x=N||this.d(na),y=N||this.d(nb),z=N||this.d(nc); this.n.push(x[0],x[1],x[2],y[0],y[1],y[2],z[0],z[1],z[2]);
  ua=ua||[0,0]; ub=ub||[1,0]; uc=uc||[1,1]; this.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]); for(var i=0;i<3;i++) this.c.push(this.k[0],this.k[1],this.k[2]); return this; };
F.quad=function(a,b,c,d,n){ var U=[[0,0],[1,0],[1,1],[0,1]]; if(n){ this.tri(a,b,c,n[0],n[1],n[2],U[0],U[1],U[2]); return this.tri(a,c,d,n[0],n[2],n[3],U[0],U[2],U[3]); } this.tri(a,b,c,0,0,0,U[0],U[1],U[2]); return this.tri(a,c,d,0,0,0,U[0],U[2],U[3]); };
/* 상자: 가운데 (x,y,z) 크기 (w,h,d), tx/tz 는 윗면을 줄이는 비율 */
F.box=function(x,y,z,w,h,d,tx,tz){ w/=2;h/=2;d/=2; var a=tx==null?1:tx,b=tz==null?a:tz, q=[[x-w,y-h,z-d],[x+w,y-h,z-d],[x+w,y-h,z+d],[x-w,y-h,z+d],[x-w*a,y+h,z-d*b],[x+w*a,y+h,z-d*b],[x+w*a,y+h,z+d*b],[x-w*a,y+h,z+d*b]];
  this.quad(q[3],q[2],q[6],q[7]); this.quad(q[1],q[0],q[4],q[5]); this.quad(q[2],q[1],q[5],q[6]); this.quad(q[0],q[3],q[7],q[4]); this.quad(q[7],q[6],q[5],q[4]); return this.quad(q[0],q[1],q[2],q[3]); };
/* 회전체: 마디마다 각이 살아 있다 */
F.lathe=function(x,y,z,prof,seg,a0,a1){ a0=a0||0; a1=a1==null?TAU:a1; for(var i=0;i<prof.length-1;i++){ var p=prof[i],q=prof[i+1],dr=q[0]-p[0],dy=q[1]-p[1]; if(Math.abs(dr)+Math.abs(dy)<1e-6) continue; var l=Math.hypot(dr,dy),ny=-dr/l,nr=dy/l;
  for(var j=0;j<seg;j++){ var s=a0+(a1-a0)*j/seg,t=a0+(a1-a0)*(j+1)/seg,cs=Math.cos(s),sn=Math.sin(s),ct=Math.cos(t),st=Math.sin(t),ns=[sn*nr,ny,cs*nr],nt=[st*nr,ny,ct*nr], A=[x+sn*p[0],y+p[1],z+cs*p[0]],B=[x+st*p[0],y+p[1],z+ct*p[0]],C=[x+st*q[0],y+q[1],z+ct*q[0]],D=[x+sn*q[0],y+q[1],z+cs*q[0]];
    if(p[0]>1e-5) this.tri(A,B,C,ns,nt,nt,[j/seg,i],[(j+1)/seg,i],[(j+1)/seg,i+1]); if(q[0]>1e-5) this.tri(A,C,D,ns,nt,ns,[j/seg,i],[(j+1)/seg,i+1],[j/seg,i+1]); } } return this; };
F.cyl=function(x,y,z,r0,r1,h,seg){ return this.lathe(x,y,z,[[0,0],[r0,0],[r1,h],[0,h]],seg||12); };
/* 관: 점 줄을 따라 반지름이 변하는 관(가지, 밧줄, 몰딩) */
F.tube=function(pts,rad,seg,bump){ var n=pts.length,R=typeof rad==='function'?rad:(rad.length?function(i){ return rad[i]; }:function(){ return rad; }), up=[0,1,0], rings=[], T,X; for(var i=0;i<n;i++){ T=norm(sub(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)])); if(!X){ X=Math.abs(T[1])>.95?[1,0,0]:up; X=norm(cross(X,T)); } else { X=norm(sub(X,mul(T,dot(X,T)))); } var Y=cross(T,X), r=R(i,i/(n-1)), ring=[]; for(var j=0;j<=seg;j++){ var a=j/seg*TAU,k=r*(bump?bump(j%seg/seg*TAU,i/(n-1)):1),d=add(mul(X,Math.cos(a)),mul(Y,Math.sin(a))); ring.push([add(pts[i],mul(d,k)),d]); } rings.push(ring); }
  for(i=0;i<n-1;i++) for(j=0;j<seg;j++){ var A=rings[i][j],B=rings[i][j+1],C=rings[i+1][j+1],D=rings[i+1][j]; this.tri(A[0],B[0],C[0],A[1],B[1],C[1],[j/seg,i],[(j+1)/seg,i],[(j+1)/seg,i+1]); this.tri(A[0],C[0],D[0],A[1],C[1],D[1],[j/seg,i],[(j+1)/seg,i+1],[j/seg,i+1]); } return this; };
/* 다각형 밀어내기(볼록 또는 별 모양: 무게중심에서 부채꼴) */
F.slab=function(poly,z0,z1,c){ var i,n=poly.length; if(!c){ c=[0,0]; poly.forEach(function(q){ c[0]+=q[0]/n; c[1]+=q[1]/n; }); } for(i=0;i<n;i++){ var a=poly[i],b=poly[(i+1)%n]; this.tri([c[0],c[1],z1],[a[0],a[1],z1],[b[0],b[1],z1]); this.tri([c[0],c[1],z0],[b[0],b[1],z0],[a[0],a[1],z0]); this.quad([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1]); } return this; };
/* 두 선 사이를 채운 두께 있는 띠(아치 고리) */
F.band=function(inn,out,z0,z1){ for(var i=0;i<inn.length-1;i++){ var a=inn[i],b=inn[i+1],c=out[i+1],d=out[i]; this.quad([a[0],a[1],z1],[d[0],d[1],z1],[c[0],c[1],z1],[b[0],b[1],z1]); this.quad([a[0],a[1],z0],[b[0],b[1],z0],[c[0],c[1],z0],[d[0],d[1],z0]); this.quad([d[0],d[1],z1],[d[0],d[1],z0],[c[0],c[1],z0],[c[0],c[1],z1]); this.quad([a[0],a[1],z0],[a[0],a[1],z1],[b[0],b[1],z1],[b[0],b[1],z0]); } return this; };

/* ── 뾰족 아치: 폭 w, 기둥 높이 h, 뾰족함 k ── */
function arch(w,h,k,n,g){ var o=[],r=w*(k||1),cx=w/2-r,a=Math.acos((r-w/2)/r),i; g=g||0; n=n||10; o.push([w/2+g,0]); for(i=0;i<=n;i++){ var t=a*i/n; o.push([cx+(r+g)*Math.cos(t),h+(r+g)*Math.sin(t)]); } for(i=n;i>=0;i--){ t=a*i/n; o.push([-cx-(r+g)*Math.cos(t),h+(r+g)*Math.sin(t)]); } o.push([-w/2-g,0]); return o; }
function line3(L,z){ return L.map(function(q){ return [q[0],q[1],z]; }); }
F.gothicArch=function(w,h,d,o){ o=o||{}; var k=o.k||1.05,n=o.n||10,s=this,i; s.band(arch(w,h,k,n,0),arch(w,h,k,n,w*.09),-d/2,d/2); s.band(arch(w,h,k,n,w*.09),arch(w,h,k,n,w*.17),-d*.36,d*.36); s.band(arch(w,h,k,n,w*.17),arch(w,h,k,n,w*.2),-d*.56,d*.56);
  [.035,.125].forEach(function(g,j){ s.tube(line3(arch(w,h,k,n,w*g),d*(j?.38:.52)),w*.022,6); s.tube(line3(arch(w,h,k,n,w*g),-d*(j?.38:.52)),w*.022,6); });
  [-1,1].forEach(function(x){ for(i=0;i<3;i++) s.lathe(x*(w/2+w*(.02+i*.065)),0,d*(.52-i*.1),[[w*.05,0],[w*.05,w*.05],[w*.036,w*.09],[w*.034,h-w*.1],[w*.055,h-w*.03],[w*.055,h+w*.02],[0,h+w*.02]],8); });
  if(o.tracery){ var y=o.sill||0,sw=w*.46; [-1,1].forEach(function(x){ s.at(x*w*.235,y,0); s.band(arch(sw*.8,h*.86-y,1.02,7,0),arch(sw*.8,h*.86-y,1.02,7,w*.03),-d*.1,d*.1); s.end(); }); s.box(0,(h*.9+y)/2,0,w*.05,h*.9-y,d*.24); s.ring(0,h+w*.42,0,w*.17,w*.026,4); for(i=1;i<4;i++) s.box(0,y+(h-y)*i/4,0,w,w*.018,d*.08); } return s; };
F.ring=function(x,y,z,r,t,lobes){ var L=[],i,n=lobes?48:28; for(i=0;i<=n;i++){ var a=i/n*TAU; L.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z]); } this.tube(L,t,6); if(lobes){ L=[]; for(i=0;i<=n;i++){ a=i/n*TAU; var q=r*(.62+.2*Math.abs(Math.cos(a*lobes/2))); L.push([x+Math.cos(a)*q,y+Math.sin(a)*q,z]); } this.tube(L,t*.7,5); } return this; };
/* 작은 첨탑: 기둥 + 가시 돋은 뿔 */
F.pinnacle=function(x,y,z,w,h){ var s=this,i,j; s.box(x,y+h*.2,z,w,h*.4,w); s.box(x,y+h*.41,z,w*1.24,h*.04,w*1.24); for(i=0;i<4;i++){ s.at(x,y+h*.4,z,i*PI/2); s.tri([-w*.5,0,w*.56],[w*.5,0,w*.56],[0,w*1.0,w*.5]); s.end(); } s.box(x,y+h*.71,z,w*.86,h*.56,w*.86,.06); for(j=1;j<5;j++) for(i=0;i<4;i++){ var a=i*PI/2+PI/4,r=w*.6*(1-j/5.4); s.box(x+Math.sin(a)*r,y+h*(.43+j*.11),z+Math.cos(a)*r,w*.13,w*.16,w*.13,.4); } s.box(x,y+h*1.0,z,w*.22,w*.24,w*.22,.3); return s; };

/* ── 바위: 공을 평면 여러 장으로 깎아 모서리를 세운다 ── */
var ICO={}; function ico(d){ if(ICO[d]) return ICO[d]; var t=(1+Math.sqrt(5))/2,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),I=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  while(d-->0){ var m={},N=[]; var mid=function(a,b){ var k=a<b?a+'_'+b:b+'_'+a; if(m[k]!=null) return m[k]; V.push(norm(add(V[a],V[b]))); return m[k]=V.length-1; }; I.forEach(function(q){ var a=mid(q[0],q[1]),b=mid(q[1],q[2]),c=mid(q[2],q[0]); N.push([q[0],a,c],[q[1],b,a],[q[2],c,b],[a,b,c]); }); I=N; } return {V:V,I:I}; }
F.rock=function(x,y,z,sx,sy,sz,seed,o){ o=o||{}; var r=rng(seed),B=ico(o.d==null?3:o.d),P=[],i,cuts=o.cuts||18,rough=o.rough==null?.05:o.rough,fr=o.f||2.2; for(i=0;i<cuts;i++){ var a=norm([r()*2-1,(r()*2-1)*(o.flat||.75),r()*2-1]); P.push([a,mix(.52,.9,r())]); }
  var V=B.V.map(function(q){ var K=.035, z=Math.exp(-1/K); P.forEach(function(c){ var e=dot(q,c[0]); if(e>.05) z+=Math.exp(-c[1]/e/K); }); var l=-Math.log(z)*K; var n=(ridge(q[0]*fr+seed,q[1]*fr*(o.st||1.6),q[2]*fr,4)-.55)*rough*2.2+(vn(q[0]*9+seed,q[1]*9,q[2]*9)-.5)*rough*.6; l+=n; return [q[0]*l*sx,q[1]*l*sy,q[2]*l*sz]; });
  var N=V.map(function(){ return [0,0,0]; }); B.I.forEach(function(q){ var a=V[q[0]],b=V[q[1]],c=V[q[2]],n=cross(sub(b,a),sub(c,a)); q.forEach(function(k){ N[k][0]+=n[0];N[k][1]+=n[1];N[k][2]+=n[2]; }); }); N=N.map(norm); this.at(x,y,z,(o.ry==null?r()*6:o.ry),1,o.rx||0,o.rz||0); var s=this, base=s.k; B.I.forEach(function(q){ var a=V[q[0]],b=V[q[1]],c=V[q[2]]; if(o.floor!=null&&a[1]<o.floor&&b[1]<o.floor&&c[1]<o.floor) return; s.tri(a,b,c,N[q[0]],N[q[1]],N[q[2]]); }); this.end(); return this; };
/* 절벽: 깎은 바위를 세로로 무리 지어 쌓는다. fn(t) 가 바닥선 [x,z] 를 준다 */
F.cliff=function(L,seed,o){ o=o||{}; var r=rng(seed),s=this; L.forEach(function(q,i){ var h=q[3],w=q[2]; s.rock(q[0],q[1]+h*.18,q[4],w,h*(.75+.25*r()),w*mix(.7,1.1,r()),seed*31+i*7,{d:o.d==null?4:o.d,cuts:22,rough:.075,f:2.6,st:.55,flat:.38,floor:-h*.55}); for(var k=0;k<(o.scree==null?3:o.scree);k++){ var a=r()*TAU,e=w*mix(.7,1.25,r()),z=w*mix(.12,.34,r()); s.rock(q[0]+Math.cos(a)*e,q[1]+z*.1,q[4]+Math.sin(a)*e,z,z*.8,z*1.1,seed*17+i*11+k,{d:2,cuts:12,rough:.05}); } }); return s; };

/* ── 고목: 굽은 가지와 뿌리. 끝에는 잎 뭉치 자리(tips)를 남긴다 ── */
F.tree=function(seed,o){ o=o||{}; var r=rng(seed),s=this,tips=[],lv=o.levels||4; function limb(a,dir,len,rad,l){ var n=l===lv?9:l<=1?2:Math.max(3,4+Math.floor(l*.8)),pts=[a],d=dir.slice(),tw=(o.twist==null?.34:o.twist)*(l===lv?.55:1); for(var i=0;i<n;i++){ d=norm([d[0]+(r()-.5)*tw*2,d[1]+(r()-.42)*tw*(l===lv?.3:1.1)+(o.droop||0)*(lv-l),d[2]+(r()-.5)*tw*2]); pts.push(add(pts[i],mul(d,len/n))); }
    var end=l<=1?.16:.56, seg=l===lv?14:l===lv-1?7:l>1?4:3, ph=r()*9; s.tube(pts,function(i,t){ var k=rad*mix(1,end,t); return l===lv?k*(1+1.5*Math.pow(1-t,9)):k; },seg,l>=lv-1?function(a2,t){ return 1+.13*Math.sin(a2*3+ph+t*4)+.09*Math.sin(a2*7-t*9+ph)+(l===lv?.55*Math.pow(1-t,8)*Math.max(0,Math.sin(a2*5+ph)):0); }:null);
    if(l<=(o.tip==null?1:o.tip)) for(i=Math.ceil(n/2);i<=n;i++) tips.push([pts[i],d,l]); if(l<=1) return; var c=l===lv?(o.boughs||6):(o.split||4); for(i=0;i<c;i++){ var t=l===lv?mix(o.crown||.5,1,(i+.6*r())/c):mix(.35,1,(i+r())/c), q=Math.min(n-1,Math.floor(t*n)), b=add(pts[q],mul(sub(pts[q+1],pts[q]),t*n-q)), ang=(i*2.4+r()*1.2), sp=mix(.55,1.05,r())*(o.spread||1), ax=norm([Math.cos(ang),0,Math.sin(ang)]), e=norm(add(mul(d,.55),add(mul(ax,sp),[0,(o.lift==null?.18:o.lift)*(l===lv?1:.6),0]))); limb(b,e,len*mix(.5,.74,r()),rad*mix(1,l===lv?.5:.56,t)*(l===lv?.62:.7),l-1); } }
  limb([0,0,0],norm([(r()-.5)*(o.lean||.3),1,(r()-.5)*(o.lean||.3)]),o.h||2,o.w||.12,lv);
  for(var k=0;k<(o.roots==null?6:o.roots);k++){ var a=k/6*TAU+r()*.7,w=(o.w||.12),pt=[[0,w*1.9,0]]; for(var j=1;j<6;j++) pt.push([Math.cos(a+.25*Math.sin(j+k))*w*(1+j*1.05),w*1.9*Math.pow(1-j/5,1.7)-w*.28*(j/5),Math.sin(a+.25*Math.sin(j+k))*w*(1+j*1.05)]); s.tube(pt,function(i,t){ return w*mix(.72,.1,t); },6); } return tips; };
/* 잎 뭉치 판: 가지 끝마다 카드 몇 장을 엇갈려 세운다. 법선은 나무 중심에서 바깥으로 */
F.foliage=function(tips,seed,o){ o=o||{}; var r=rng(seed),s=this,C=[0,0,0]; tips.forEach(function(t){ C=add(C,mul(t[0],1/tips.length)); }); C[1]-=(o.sink||.3); tips.forEach(function(t){ for(var i=0;i<(o.n||2);i++){ var z=(o.size||.4)*mix(.7,1.25,r()),a=r()*TAU,ti=(r()-.5)*(o.tilt==null?1.5:o.tilt),X=[Math.cos(a),0,Math.sin(a)],Y=norm([-Math.sin(a)*Math.sin(ti),Math.cos(ti),Math.cos(a)*Math.sin(ti)]),c=add(t[0],[(r()-.5)*z*.7,(r()-.4)*z*.5,(r()-.5)*z*.7]),A=add(c,add(mul(X,-z/2),mul(Y,-z/2))),B=add(A,mul(X,z)),D=add(A,mul(Y,z)),E=add(B,mul(Y,z)); var N=function(q){ return norm(add(norm(sub(q,C)),[(r()-.5)*.3,.25,(r()-.5)*.3])); }; var b=mix(.72,1.12,r()); s.k=[b,b,b]; s.quad(A,B,E,D,[N(A),N(B),N(E),N(D)]); } }); s.k=[1,1,1]; return s; };

/* ── 동양 목조: 휜 처마와 기와골 ── w,d 는 처마 크기, h 지붕 높이 */
F.tileRoof=function(x,y,z,w,d,h,o){ o=o||{}; var s=this,nx=o.nx||Math.max(10,Math.round(w/(o.tile||.05))),ny=o.ny||7,rs=o.rs||5,lift=o.lift==null?.16:o.lift,rg=o.ridge==null?.34:o.ridge; function pt(side,u,v){ /* u:-1..1 처마 방향, v:0 처마 → 1 마루 */ var W=side%2?d:w,D=side%2?w:d,L=mix(W/2,side%2?0:W/2*rg,v),k=Math.pow(Math.abs(u),3.2),yy=h*(Math.pow(v,1.55)*.82+v*.18)+lift*h*k*Math.pow(1-v,2.2), px=u*L, pz=mix(D/2,side%2?W*0+D/2*rg:0,v); var a=side*PI/2,c=Math.cos(a),n=Math.sin(a); return [x+px*c+pz*n,y+yy,z-px*n+pz*c]; }
  for(var sd=0;sd<4;sd++){ var n=sd%2?Math.max(8,Math.round(nx*d/w)):nx; for(var i=0;i<n;i++){ var u0=i/n*2-1,u1=(i+1)/n*2-1; for(var j=0;j<ny;j++){ var A=pt(sd,u0,j/ny),B=pt(sd,u1,j/ny),C=pt(sd,u1,(j+1)/ny),D=pt(sd,u0,(j+1)/ny); s.color(.62+.1*((i*7+j*3)%4)/4); s.quad(A,B,C,D); } }
    /* 기와골 */ for(i=0;i<=n;i++){ var u=i/n*2-1,P=[]; for(j=0;j<=ny;j++){ var q=pt(sd,u,j/ny); P.push([q[0],q[1]+h*.012,q[2]]); } s.color(1.0); s.tube(P,(o.rib||.011)*w/1.6,rs); var e=pt(sd,u,0); if(!o.lite) s.lathe(e[0],e[1]-.004,e[2],[[0,-.012*w],[.012*w,-.006*w],[.012*w,.01*w],[0,.014*w]],6); }
    /* 추녀마루 */ var R=[]; for(j=0;j<=ny;j++){ q=pt(sd,1,j/ny); R.push([q[0],q[1]+h*.05,q[2]]); } var e0=R[0],e1=R[1]; R.unshift([e0[0]+(e0[0]-e1[0])*.5,e0[1]+h*.09,e0[2]+(e0[2]-e1[2])*.5]); s.color(.8); s.tube(R,.022*w/1.6,6); }
  var g=w/2*rg; s.color(.86); s.box(x,y+h*1.05,z,g*2+w*.03,h*.14,w*.045); [-1,1].forEach(function(k){ s.tube([[x+k*g,y+h*1.06,z],[x+k*(g+w*.03),y+h*1.2,z],[x+k*(g+w*.012),y+h*1.36,z]],[.028*w,.02*w,.006*w],6); }); s.color(1); return s; };
F.out=function(){ return {p:new Float32Array(this.p),n:new Float32Array(this.n),u:new Float32Array(this.u),c:new Float32Array(this.c)}; };

/* ── 잎·가지 그림(투명 판) ── kind: oak | pine | twig | blossom */
function leafCanvas(kind,seed){ var S=256,cv=document.createElement('canvas'); cv.width=cv.height=S; var c=cv.getContext('2d'),r=rng(seed||5); c.lineCap='round'; var k,i,b; function leaf(x,y,a,l,w,g){ c.save(); c.translate(x,y); c.rotate(a); c.fillStyle='rgb('+g+','+g+','+g+')'; c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(l*.45,-w,l,0); c.quadraticCurveTo(l*.45,w,0,0); c.fill(); c.strokeStyle='rgba(20,20,20,.35)'; c.lineWidth=1; c.beginPath(); c.moveTo(0,0); c.lineTo(l*.9,0); c.stroke(); c.restore(); }
  function twig(x,y,a,l,w,d){ var x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l; c.strokeStyle='rgb(70,70,70)'; c.lineWidth=w; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo((x+x1)/2+(r()-.5)*l*.3,(y+y1)/2+(r()-.5)*l*.3,x1,y1); c.stroke(); if(kind==='oak'){ for(var i=0;i<5;i++) leaf(x+(x1-x)*(.3+i*.16),y+(y1-y)*(.3+i*.16),a+(i%2?1:-1)*(.5+r()*.6),22+r()*14,7+r()*4,130+r()*125|0); } if(d>0) for(var k=0;k<(kind==='twig'?3:4);k++) twig(x+(x1-x)*(.35+k*.2),y+(y1-y)*(.35+k*.2),a+(k%2?1:-1)*(.4+r()*.6),l*.66,w*.62,d-1); }
  if(kind==='pine'){ for(var b=0;b<9;b++){ var bx=128+(r()-.5)*90,by=128+(r()-.5)*70; for(var i=0;i<74;i++){ var a=r()*TAU,l=34+r()*34,g=110+r()*140|0; c.strokeStyle='rgb('+g+','+g+','+g+')'; c.lineWidth=1.5+r(); c.beginPath(); c.moveTo(bx,by); c.lineTo(bx+Math.cos(a)*l,by+Math.sin(a)*l*.62); c.stroke(); } } }
  else if(kind==='blossom'){ for(b=0;b<5;b++) twig(128,150,-PI/2+(b-2)*.75,60,3,1); for(i=0;i<62;i++){ var q=r()*TAU,e=Math.sqrt(r())*106,fx=128+Math.cos(q)*e,fy=128+Math.sin(q)*e*.9,z=7+r()*7,t=175+r()*80|0; for(k=0;k<5;k++){ var w=q+k*TAU/5; c.fillStyle='rgb('+t+','+t+','+t+')'; c.beginPath(); c.ellipse(fx+Math.cos(w)*z*.62,fy+Math.sin(w)*z*.62,z*.62,z*.46,w,0,TAU); c.fill(); } c.fillStyle='rgb(120,120,120)'; c.beginPath(); c.arc(fx,fy,z*.24,0,TAU); c.fill(); } }
  else for(b=0;b<(kind==='twig'?5:7);b++) twig(128+(r()-.5)*20,128+(r()-.5)*20,b/7*TAU*(kind==='twig'?1.4:1)+r()*.5,kind==='twig'?64:52,kind==='twig'?4:3,kind==='twig'?2:1);
  /* 가장자리 색이 검게 번지지 않게 바탕 색을 채운다 */ var im=c.getImageData(0,0,S,S),D=im.data; for(i=0;i<D.length;i+=4) if(D[i+3]<8){ D[i]=D[i+1]=D[i+2]=120; } c.putImageData(im,0,0); return cv; }

root.USN_FORGE={Forge:Forge,rng:rng,vn:vn,fbm:fbm,ridge:ridge,arch:arch,norm:norm,add:add,sub:sub,mul:mul,cross:cross,dot:dot,mix:mix,leaf:leafCanvas,version:'1.0'};
})(window);
