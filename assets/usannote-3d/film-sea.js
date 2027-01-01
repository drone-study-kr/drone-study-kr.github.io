/* 우산노트 · 3D 영상 지도: 배는 바다 위에만, 병사는 땅 위에만 (v1.3)
   영상이 실제로 그리는 해안선(landPolys)으로 해안까지의 거리를 재고, 배 한 척마다 지나갈 길을 다시 만들어 육지를 비켜 가게 한다.
   쓰는 법  엔진의 put_() 이 받은 목록에서 배만 골라  USN_FILMSEA.fix(목록, {polys, rows, pn})  — 새 길을 rows 에 더하고 o.row·o.lat·o.size 를 고친다.
   바다가 배보다 좁으면 배를 줄인다(가장 작게 0.55배). 육지를 지나는 것이 사실인 장면은 배우 줄에 "overland":1 을 적는다.
   미리 계산  해안까지의 거리를 재는 일이 무거워(휴대폰에서 수십 초) 답을 assets/usannote-3d/sea/<편>.js 에 구워 둔다. 좌표가 아니라 '몇 번째 방향으로 몇 칸 비켰는지'만 적으므로 그 자리에서 셈한 것과 똑같은 길이 나온다.
     해안선이나 길이 달라져 답이 없으면 예전처럼 그 자리에서 셈한다(늦을 뿐 틀리지 않는다). 연출·해안선을 고쳤으면 python3 scripts/build_filmsea.py 를 돌린다
   병사  march(행군)는 길을, battle(전투)은 무대를 미리 뭍으로 옮기고(pre), 그 밖의 포위·전선·깃발은 줄을 통째로 뭍에 올린다(land) */
window.USN_FILMSEA=(function(){
'use strict';
var RAD=Math.PI/180, MEMO={}, N=512;
function cl(x,a,b){ return x<a?a:x>b?b:x; }
/* 해안 거리 지도(v1.2): 예전에는 부를 때마다 512칸 그림 전체의 거리를 두 번 셈해, 시작할 때 화면이 오래 멎었다.
   ① 세로 거리는 두 번 훑어 구하고 ② 가로 거리는 실제로 물은 줄만 셈한다. 나오는 값은 예전과 비트까지 같다(perf/tools/sea_same.py) */
var CV=null, EV=new Int32Array(8192), EZ=new Float32Array(8193), EF=new Float32Array(8192), FAR=32000;
function edt(n){ var f=EF, d=new Float32Array(n), v=EV, z=EZ, k=0, q, s; v[0]=0; z[0]=-1e20; z[1]=1e20; for(q=1;q<n;q++){ s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]); while(s<=z[k]){ k--; s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]); } k++; v[k]=q; z[k]=s; z[k+1]=1e20; } k=0; for(q=0;q<n;q++){ while(z[k+1]<q) k++; d[q]=(q-v[k])*(q-v[k])+f[v[k]]; } return d; }
/* 칸마다 같은 세로줄에서 가장 가까운 반대편(땅이면 바다, 바다면 땅)까지의 칸 수. 땅은 +, 바다는 −. 반대편이 없으면 FAR */
function cols(a,W,H){ var g=new Int16Array(W*H), L=[new Int32Array(W),new Int32Array(W)], x, y, o, t; L[0].fill(-1e6); L[1].fill(-1e6); for(y=0,o=0;y<H;y++) for(x=0;x<W;x++,o++){ L[a[o]][x]=y; t=y-L[1-a[o]][x]; g[o]=t<FAR?t:FAR; } L[0].fill(1e6); L[1].fill(1e6); for(y=H-1;y>=0;y--){ o=y*W; for(x=0;x<W;x++,o++){ L[a[o]][x]=y; t=L[1-a[o]][x]-y; if(t<g[o]) g[o]=t; if(!a[o]) g[o]=-g[o]; } } return g; }
/* ── 미리 계산한 답 ── 열쇠는 넣은 값(소수 여섯째 자리까지)의 지문. 해안선의 지문이 다르면 통째로 쓰지 않는다. window.__SEABAKE 가 있으면 답을 거기에 적는다(굽는 때) */
function hash(f){ var a=0x811c9dc5, b=0x1b873593; f(function(x){ var v=Math.round(x*1e6)|0; a=Math.imul(a^v,0x01000193); a^=a>>>15; b=Math.imul(b^v,0x5bd1e995); b^=b>>>13; }); return (a>>>0).toString(36)+(b>>>0&0xfffff).toString(36); }
function feed(P,w){ P.forEach(function(p){ w(p[0]); w(p[1]); if(p.length>2) w(p[2]); }); }
var SIG=null, SRC=null; function sig(polys){ if(SRC!==polys){ SRC=polys; SIG=hash(function(w){ polys.forEach(function(P){ [P.r].concat(P.h||[]).forEach(function(r){ w(r.length); for(var i=0;i<r.length;i++) w(r[i]); }); }); }); } return SIG; }
function ask(polys,kind,put,live){ var B=window.USN_FILMSEA_BAKE, R=window.__SEABAKE; if(!B&&!R) return live(); var g=sig(polys), k=kind+hash(put), v; if(!R&&B.sig===g&&(v=B.a[k])!==undefined) return v; if(!R) MISS.n++; v=live(); if(R){ R.sig=g; R.a=R.a||{}; R.a[k]=v; } return v; }
var MISS={n:0};
/* 비킨 자리의 번호 목록 ↔ 글: 같은 번호가 이어지면 '번호*개수' */
function pack(C){ var o=[], i=0, j; while(i<C.length){ for(j=i;j<C.length&&C[j]===C[i];) j++; o.push(C[i].toString(36)+(j-i>1?'*'+(j-i).toString(36):'')); i=j; } return o.join(' '); }
function unpack(s){ var o=[]; s.split(' ').forEach(function(t){ var q=t.split('*'), v=parseInt(q[0],36), n=q[1]?parseInt(q[1],36):1; while(n--) o.push(v); }); return o; }
/* 번호 → 비키는 양: 1 + 바퀴*32 + 방향. 바퀴마다 반지름이 m 배가 된다 */
function step(c,r0,m,k){ if(!c) return [0,0]; c--; var n=c%32, t=(c-n)/32, R=r0, a=n*Math.PI/16; while(t--) R*=m; return [Math.cos(a)*R/k,Math.sin(a)*R]; }
/* 해안까지의 거리(도). 바다 +, 육지 − */
function field(polys,x0,y0,x1,y1){
  var q=Math.pow(2,Math.ceil(Math.log2(Math.max(x1-x0,y1-y0,.02)/4))); x0=Math.floor(x0/q)*q; y0=Math.max(-88,Math.floor(y0/q)*q); x1=Math.ceil(x1/q)*q; y1=Math.min(88,Math.ceil(y1/q)*q);
  var key=[x0,y0,x1,y1].join(); if(MEMO[key]) return MEMO[key];
  var k=Math.max(.2,Math.cos((y0+y1)/2*RAD)), s=Math.max((x1-x0)*k,y1-y0)/N, W=Math.max(8,Math.ceil((x1-x0)*k/s)), H=Math.max(8,Math.ceil((y1-y0)/s)), a=null, n=0, G=null, R=[];
  /* 해안선 그림은 거리를 처음 물을 때 그린다. 미리 계산한 답이 있으면 그리지 않는다(v1.3) */
  function make(){ var cv=CV||(CV=document.createElement('canvas')), c, i; cv.width=W; cv.height=H; c=cv.getContext('2d',{willReadFrequently:true}); c.fillStyle='#fff';
  function ring(r,o){ for(var j=0;j<r.length;j+=2){ var X=(r[j]+o-x0)*k/s, Y=(y1-r[j+1])/s; j?c.lineTo(X,Y):c.moveTo(X,Y); } c.closePath(); }
  polys.forEach(function(P){ [-360,0,360].forEach(function(o){ var b=P.b; if(b[2]+o<x0||b[0]+o>x1||b[3]<y0||b[1]>y1) return; c.beginPath(); [P.r].concat(P.h||[]).forEach(function(r){ ring(r,o); }); c.fill('evenodd'); }); });
  var I=c.getImageData(0,0,W,H).data; a=new Uint8Array(W*H); for(i=0;i<W*H;i++){ a[i]=I[i*4+3]>110?1:0; n+=a[i]; }
  if(n&&n<W*H) G=cols(a,W,H); }
  function part(o,sg){ for(var x=0;x<W;x++){ var t=G[o+x]*sg; EF[x]=t>0?t===FAR?1e9:t*t:0; } return edt(W); }
  /* 거리 지도의 한 줄. 처음 물을 때 한 번만 셈한다 */
  function line(j){ var D=R[j], o=j*W, x, p, u; if(D) return D; if(!a) make(); D=R[j]=new Float32Array(W); if(!G){ D.fill(n?-99:99); return D; } p=part(o,-1); u=part(o,1); for(x=0;x<W;x++) D[x]=G[o+x]>0?-Math.sqrt(u[x])*s:Math.sqrt(p[x])*s; return D; }
  return MEMO[key]={k:k,s:s,d:function(lon,lat){ var x=cl((lon-x0)*k/s-.5,0,W-1.001), y=cl((y1-lat)/s-.5,0,H-1.001), i=Math.floor(x), j=Math.floor(y), u=x-i, v=y-j, P=line(j), Q=line(Math.min(j+1,H-1)); return (P[i]*(1-u)+P[i+1]*u)*(1-v)+(Q[i]*(1-u)+Q[i+1]*u)*v; }};
}
/* 가장 가까운, 해안에서 r 만큼 떨어진 자리. 없으면 둘레에서 가장 트인 자리 */
function to(F,lon,lat,r){ var d0=F.d(lon,lat); if(d0>=r) return 0; var best=0, bd=d0, R, n, t=0; for(R=r*.2;R<r*6;R*=1.18,t++){ var hit=null; for(n=0;n<32;n++){ var a=n*Math.PI/16, x=Math.cos(a)*R/F.k, y=Math.sin(a)*R, d=F.d(lon+x,lat+y); if(d>bd){ bd=d; best=1+t*32+n; } if(d>=r&&(!hit||d>hit[1])) hit=[1+t*32+n,d]; } if(hit) return hit[0]; if(R>r*2.6&&bd>r*.55) break; } return best; }
function un(p,ref){ var lo=Math.atan2(p[0],p[2])/RAD; if(ref!=null){ while(lo-ref>180) lo-=360; while(lo-ref<-180) lo+=360; } return [lo,Math.asin(cl(p[1],-1,1))/RAD]; }
function nm(v){ var l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; }
function cr(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function blend(P,off,h,M){ return P.map(function(p,i){ var x=0,y=0,w=0,j; for(j=-h;j<=h;j++){ var t=off[cl(i+j,0,M)], g=h+1-Math.abs(j); x+=t[0]*g; y+=t[1]*g; w+=g; } return [p[0]+x/w,p[1]+y/w]; }); }
function fix(list,E){
  list.forEach(function(o){
    var R=E.rows[o.row], P=[], i, ref=null, x0=1e9,x1=-1e9,y0=1e9,y1=-1e9, r=o.size/RAD*(o.icon===E.small?.10:.40), a=cl(Math.min(o.s0,o.s1),0,1), b=cl(Math.max(o.s0,o.s1),0,1), M=E.pn-1;
    for(i=0;i<=M;i++){ var p=R[i], q=R[Math.min(M,i+3)], w=R[Math.max(0,i-3)], n=o.lat?cr(p,nm([q[0]-w[0],q[1]-w[1],q[2]-w[2]])):[0,0,0], g=un(nm([p[0]+n[0]*o.lat,p[1]+n[1]*o.lat,p[2]+n[2]*o.lat]),ref); ref=g[0]; P.push(g); if(i/M>=a-.02&&i/M<=b+.02){ x0=Math.min(x0,g[0]); x1=Math.max(x1,g[0]); y0=Math.min(y0,g[1]); y1=Math.max(y1,g[1]); } }
    var pad=r*7, ky=Math.max(.2,Math.cos((y0+y1)/2*RAD)), F=field(E.polys,x0-pad/ky,y0-pad,x1+pad/ky,y1+pad);
    /* 답: 수 = 길은 그대로(해안까지의 거리) · null = 강배 · [비킨 번호, 섞은 폭, 남은 거리, 처음 거리, 바다 구간] */
    var V=ask(E.polys,'f',function(w){ feed(P,w); [r,a,b,o.size*1e3,o.s0,o.s1].forEach(w); },function(){ var lo=9, need=0;
    for(i=0;i<=M;i++) if(i/M>=a-.005&&i/M<=b+.005){ var d=F.d(P[i][0],P[i][1]); lo=Math.min(lo,d); }
    var inl=0, cnt=0; for(i=0;i<=M;i++) if(i/M>=a-.005&&i/M<=b+.005){ cnt++; if(F.d(P[i][0],P[i][1])<-r*1.5) inl++; }
    if(o.size<.0006||inl>cnt*.7) return null;   /* 강을 오르내리는 배(나일강)와 보이지 않는 표시는 그대로 */
    if(!(lo<r&&!E.dry&&!window.__SEADRY)) return lo;
      var C=P.map(function(p,i){ return i/M>=a-.06&&i/M<=b+.06?to(F,p[0],p[1],r):0; }), off=C.map(function(c){ return step(c,r*.2,1.18,F.k); }), hh=0, Q=null, sea=null;
      /* 비키는 양을 앞뒤로 고르게 섞어 미끄러지듯 지나가게 한다. 섞은 뒤 육지에 닿으면 덜 섞는다 */
      [9,4,1,0].some(function(h){ var m=9; Q=blend(P,off,h,M); Q.forEach(function(q,i){ if(i/M>=a-.005&&i/M<=b+.005) m=Math.min(m,F.d(q[0],q[1])); }); if(!h||m>=r*.55){ need=m; hh=h; return true; } });
      /* 내륙 도시까지 이어진 길이면 바다인 구간만 다닌다 */
      if(need<r*.3){ var bs=0,be=-1,cs=-1; for(i=0;i<=M+1;i++){ var ok=i<=M&&i/M>=a-.005&&i/M<=b+.005&&F.d(Q[i][0],Q[i][1])>=r*.3; if(ok&&cs<0) cs=i; if(!ok&&cs>=0){ if(i-1-cs>be-bs){ bs=cs; be=i-1; } cs=-1; } } if(be>bs){ sea=[bs,be]; need=9; for(i=bs;i<=be;i++) need=Math.min(need,F.d(Q[i][0],Q[i][1])); } }
      return [pack(C),hh,need,lo].concat(sea||[]);
    }); if(V===null) return; var before=V, lo=V, z=1, mv=0;
    if(typeof V!=='number'){ before=V[3]; var off=blend(P,unpack(V[0]).map(function(c){ return step(c,r*.2,1.18,F.k); }),V[1],M); lo=V[2];
      off.forEach(function(q,i){ mv=Math.max(mv,Math.hypot((q[0]-P[i][0])*F.k,q[1]-P[i][1])); });
      if(V.length>4){ var A0=V[4]/M, B0=V[5]/M; o.s0=cl(o.s0,A0,B0); o.s1=cl(o.s1,A0,B0); }
      var N2=off.map(function(q){ var u=q[0]*RAD, v=q[1]*RAD, c=Math.cos(v); return [c*Math.sin(u),Math.sin(v),c*Math.cos(u)]; }); N2.len=R.len; E.rows.push(N2); o.row=E.rows.length-1; o.lat=0; z=cl(lo/r,.55,1); o.size*=z;
    }
    if(window.__SEALOG) window.__SEALOG.push({t:+Math.max(o.w[0],o.t0).toFixed(1),u:+o.w[3].toFixed(1),icon:o.icon,r:+r.toFixed(3),b:+before.toFixed(3),d:+lo.toFixed(3),z:+z.toFixed(2),mv:+(mv/r).toFixed(2),act:o.act,at:P[Math.round((a+b)/2*M)].map(function(v){ return +v.toFixed(2); })});
  });
}
/* 해전 무대: 두 함대가 서는 자리를 통째로 가장 가까운 트인 바다로 옮긴다. 돌려주는 값은 새 중심 [경도, 위도] */
function at(a,px,E){
  var pts=[], sz=(a.size||62)*.4, i, j, W, Y0, Y1; if(!a.at) return a.at;
  var g=1; if(a.type==='battle'){ g=-1; sz=(a.size||30)*.35; W=((a.cols||8)-1)/2*(a.gap||(a.size||30)*.86); Y1=(a.size||30)*(.62+.8*Math.max((a.a||{}).ranks||2,(a.b||{}).ranks||2)); Y0=-Y1; }
  else if(a.type==='naval'){ W=(Math.max(a.a.n||5,a.b.n||5)-1)/2*(a.gap||42); Y1=a.phase?(a.far||210)+20:190; Y0=-Y1; }
  else if(a.type==='fireraid'){ W=(Math.max(a.a.n,a.b.n)-1)/2*(a.gap||62); Y0=-(a.far||250)-40; Y1=230; }
  else return a.at;
  for(i=-2;i<=2;i++) for(j=0;j<=4;j++) pts.push([W*i/2,Y0+(Y1-Y0)*j/4]);
  var dg=(a.face==null?(a.type==='naval'?90:0):a.face)*RAD, c=Math.cos(dg), s=Math.sin(dg), k=px/RAD, ky=Math.max(.2,Math.cos(a.at[1]*RAD)), Q=pts.map(function(p){ return [(p[0]*c+p[1]*s)*k,(-p[0]*s+p[1]*c)*k]; }), H=Math.max(W,Y1,-Y0)*k*3.2, F=field(E.polys,a.at[0]-H/ky,a.at[1]-H,a.at[0]+H/ky,a.at[1]+H), r=sz*k;
  function sc(x,y){ var bad=0; Q.forEach(function(q){ var d=g*F.d(a.at[0]+(x+q[0])/ky,a.at[1]+y+q[1]); if(d<r) bad+=Math.min(2,(r-d)/r); }); return bad; }
  var V=ask(E.polys,'a',function(w){ feed(Q,w); w(a.at[0]); w(a.at[1]); w(r); w(k*1e3); w(g); },function(){ var best=0, b=sc(0,0); if(b<.01||window.__SEADRY) return 0; var cost=b, lim=g<0?9:22, wt=g<0?.3:.10; for(i=1;i<=lim;i++) for(j=0;j<32;j++){ var R=i*12*k, x=Math.cos(j*Math.PI/16)*R, y=Math.sin(j*Math.PI/16)*R, v=sc(x,y)+i*wt; if(v<cost){ cost=v; best=i*32+j; } } return best; }), best; if(!V) return a.at; var vj=V%32, vR=(V-vj)/32*12*k; best=[Math.cos(vj*Math.PI/16)*vR,Math.sin(vj*Math.PI/16)*vR];
  if(window.__SEALOG) (window.__SEAAT=window.__SEAAT||[]).push({t:a.type,at:a.at,to:[+(a.at[0]+best[0]/ky).toFixed(2),+(a.at[1]+best[1]).toFixed(2)],px:Math.round(Math.hypot(best[0],best[1])/k),b:+sc(0,0).toFixed(1),a:+sc(best[0],best[1]).toFixed(1)});
  return [a.at[0]+best[0]/ky,a.at[1]+best[1]];
}
/* 병사: 가장 가까운 땅으로. 해안에서 넉넉히 떨어진 먼 땅(바다 건너)보다 바로 곁의 좁은 땅이 먼저다 */
function ground(F,lon,lat,r){ var d0=-F.d(lon,lat); if(d0>=r) return 0; var best=0, bc=d0>r*.15?(r-d0)*1.4:1e9, R, n, t=0; for(R=r*.15;R<r*22&&R<bc;R*=1.14,t++) for(n=0;n<32;n++){ var a=n*Math.PI/16, x=Math.cos(a)*R/F.k, y=Math.sin(a)*R, d=-F.d(lon+x,lat+y); if(d<r*.15) continue; var c=R+Math.max(0,r-d)*1.4; if(c<bc){ bc=c; best=1+t*32+n; } } return best; }
/* 길을 뭍으로: P 는 [경도, 위도] 목록, r 은 해안에서 떨어질 거리(도). 고친 길과 가장 얕은 곳의 깊이를 돌려준다 */
function inland(E,P,r,a,b){
  var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9, M=P.length-1, i, lo=9; P.forEach(function(g){ x0=Math.min(x0,g[0]); x1=Math.max(x1,g[0]); y0=Math.min(y0,g[1]); y1=Math.max(y1,g[1]); });
  var pad=Math.max(r*23,.05), ky=Math.max(.2,Math.cos((y0+y1)/2*RAD)), F=field(E.polys,x0-pad/ky,y0-pad,x1+pad/ky,y1+pad); function on(i){ return i/M>=a-.005&&i/M<=b+.005; }
  /* 답: 수 = 그대로(가장 얕은 곳의 깊이) · [옮긴 번호, 섞은 폭, 옮긴 뒤 깊이, 처음 깊이] */
  var V=ask(E.polys,'l',function(w){ feed(P,w); w(r); w(a); w(b); },function(){
    for(i=0;i<=M;i++) if(on(i)) lo=Math.min(lo,-F.d(P[i][0],P[i][1])); if(lo>=r*.55||window.__SEADRY) return lo;
    var C=P.map(function(p){ return ground(F,p[0],p[1],r); }), off=C.map(function(c){ return step(c,r*.15,1.14,F.k); }), hh=0, md=0; [6,2,0].some(function(h){ var m=9; blend(P,off,h,M).forEach(function(q,i){ if(on(i)) m=Math.min(m,-F.d(q[0],q[1])); }); if(!h||m>=r*.3){ hh=h; md=m; return true; } });
    return [pack(C),hh,md,lo]; });
  return typeof V==='number'?{P:null,d:V,b:V}:{P:blend(P,unpack(V[0]).map(function(c){ return step(c,r*.15,1.14,F.k); }),V[1],M),d:V[2],b:V[3]};
}
function log(act,b,d,r,n,t){ if(window.__SEALOG) (window.__LANDLOG=window.__LANDLOG||[]).push({act:act,b:+b.toFixed(3),d:+d.toFixed(3),r:+r.toFixed(3),n:n,t:t}); }
/* 배우를 부르기 전에: 행군 길과 전투 무대 */
function pre(a,c,E){
  if(a.type==='battle'&&a.at) a.at=at(a,c.px,E);
  if(a.type!=='march'||!a.path||a.path.length<2) return; var w=0, u=a.units||[]; u.forEach(function(q){ var z=q.size||26; w=Math.max(w,((q.files||1)-1)/2*(q.side||z*.62)+z*.3); }); var r=w*c.px/RAD, p=a.path, n=p.length, P=[], i, j;
  for(i=0;i<n-1;i++){ var A=p[Math.max(0,i-1)], B=p[i], C=p[i+1], D=p[Math.min(n-1,i+2)], k=Math.max(4,Math.round(60/(n-1))); for(j=0;j<k;j++){ var t=j/k; P.push([0,1].map(function(x){ return .5*(2*B[x]+(C[x]-A[x])*t+(2*A[x]-5*B[x]+4*C[x]-D[x])*t*t+(3*B[x]-A[x]-3*C[x]+D[x])*t*t*t); })); } } P.push(p[n-1].slice(0,2));
  var z=inland(E,P,r,0,1); if(z.P) a.path=z.P; log('march',z.b,z.d,r,u.length,+c.a.toFixed(1));
}
/* 배우를 부른 뒤: 병사가 선 줄을 뭍으로 올린다. 같은 줄에 선 병사는 함께 옮긴다 */
function land(list,E,tag){
  var G={}; list.forEach(function(o){ (G[o.row]=G[o.row]||[]).push(o); });
  Object.keys(G).forEach(function(k){ var L=G[k], R=E.rows[k], w=0, a=1, b=0, ref=null; L.forEach(function(o){ w=Math.max(w,Math.abs(o.lat||0)+o.size*.22); a=Math.min(a,o.s0,o.s1); b=Math.max(b,o.s0,o.s1); }); a=cl(a,0,1); b=cl(b,0,1); if(b-a<.02) a=Math.max(0,b-.02);
    var P=R.map(function(p){ var g=un(p,ref); ref=g[0]; return g; }), r=w/RAD, z=inland(E,P,r,a,b), d=z.d; if(z.P){ var N2=z.P.map(function(q){ var u=q[0]*RAD, v=q[1]*RAD, c=Math.cos(v); return [c*Math.sin(u),Math.sin(v),c*Math.cos(u)]; }); N2.len=R.len; E.rows.push(N2); L.forEach(function(o){ o.row=E.rows.length-1; }); }
    if(d<r) L.forEach(function(o){ if(o.lat) o.lat*=cl(d/r,.2,1); }); log(tag,z.b,d,r,L.length,+L[0].w[0].toFixed(1)); });
}
/* 안정화(steady.js)가 묻는 해안까지의 여유(몸집의 몫). 배는 바다 쪽, 나머지는 땅 쪽이 +. min 이면 가장 작은 값 하나만.
   steady.js 는 .12 를 넘는 여유를 가리지 않으므로 .2 에서 자른다. 자리마다의 값은 앞 자리와의 차(10만분의 1)를 이어 적는다 */
function gap(polys,R,sz,a,b,sea,min){
  var P=[], x0=1e9,x1=-1e9,y0=1e9,y1=-1e9, ref=null, i; for(i=a;i<=b;i++){ var q=un(R[i],ref); ref=q[0]; P.push(q); x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); }
  var V=ask(polys,min?'m':'g',function(w){ feed(P,w); w(sz*1e3); w(sea?1:0); },function(){ var pad=Math.max(sz/RAD*4,.05), F=field(polys,x0-pad,y0-pad,x1+pad,y1+pad), r=sz/RAD*.4, G=P.map(function(q){ return Math.min(.2,F.d(q[0],q[1])*(sea?1:-1)/r); }), u=0;
    return min?+Math.min.apply(0,G).toFixed(6):pack(G.map(function(v){ var n=Math.round(v*1e5), d=n-u; u=n; return d; })); });
  if(min) return V; var n=0; return unpack(V).map(function(d){ n+=d; return n/1e5; });
}
return {fix:fix,at:at,pre:pre,land:land,field:field,gap:gap,miss:MISS};
})();
