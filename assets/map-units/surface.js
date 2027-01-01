/* map-units · surface.js v1.0 — 유닛이 딛는 땅과 바다
   · height(x,z)  그리는 삼각형과 똑같은 평면에서 높이를 읽는다. 그래서 발이 땅에 묻히거나 뜨지 않는다
   · sd(x,z)      해안까지의 거리. 땅 +, 바다 -
   · snap(p,dom,m) dom='land' 면 해안에서 m 이상 안쪽으로, 'sea' 면 m 이상 바깥으로 옮긴다. 못 옮기면 false(그리지 않는다)
   · route(pts,dom) 지나는 점들을 잇되, 사이에 다른 영역이 끼면 격자 길찾기(A*)로 돌아간 뒤 곡선으로 편다
   다른 지도에 붙일 때는 이 다섯 함수(height·sd·normal·snap·route)만 같은 이름으로 내주면 나머지 파일은 그대로 쓴다 */
(function(W){
'use strict';
var M=W.MapUnits=W.MapUnits||{}, U=M.util={};
U.clamp=function(v,a,b){ return v<a?a:v>b?b:v; };
U.lerp=function(a,b,t){ return a+(b-a)*t; };
U.ss=function(a,b,x){ x=U.clamp((x-a)/((b-a)||1e-9),0,1); return x*x*(3-2*x); };
U.hash=function(a,b){ var x=Math.sin(a*127.1+(b||0)*311.7+.5)*43758.5453; return x-Math.floor(x); };
U.rgb=function(h){ var n=parseInt(h.slice(1),16); function f(v){ v/=255; return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4); } return [f(n>>16),f(n>>8&255),f(n&255)]; };
/* 구간 선형 + 부드러운 이음. keys=[[t,v],…] */
U.track=function(keys,t,hard){ var n=keys.length; if(t<=keys[0][0]) return keys[0][1]; for(var i=1;i<n;i++) if(t<keys[i][0]){ var a=keys[i-1], b=keys[i], k=(t-a[0])/(b[0]-a[0]); if(!hard) k=k*k*(3-2*k); return a[1]+(b[1]-a[1])*k; } return keys[n-1][1]; };
/* 단조 3차 보간: 열쇠 시각마다 멈칫하지 않고, 값이 지나치지도 않는다. keys=[[t,v,…]], c = 몇 번째 값 */
U.flow=function(K,t,c){ c=c||1; var n=K.length; if(n<2||t<=K[0][0]) return K[0][c]; if(t>=K[n-1][0]) return K[n-1][c]; var i=1; while(t>=K[i][0]) i++; function d(j){ return (K[j+1][c]-K[j][c])/(K[j+1][0]-K[j][0]); } function m(j){ if(j<=0||j>=n-1) return 0; var a=d(j-1), b=d(j); if(a*b<=0) return 0; var h0=K[j][0]-K[j-1][0], h1=K[j+1][0]-K[j][0], w1=2*h1+h0, w2=h1+2*h0; return (w1+w2)/(w1/a+w2/b); } var h=K[i][0]-K[i-1][0], u=(t-K[i-1][0])/h, u2=u*u, u3=u2*u; return (2*u3-3*u2+1)*K[i-1][c]+(u3-2*u2+u)*h*m(i-1)+(3*u2-2*u3)*K[i][c]+(u3-u2)*h*m(i); };
var clamp=U.clamp, ss=U.ss, hash=U.hash;
function vn(x,y){ var i=Math.floor(x), j=Math.floor(y), f=x-i, g=y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); var a=hash(i,j), b=hash(i+1,j), c=hash(i,j+1), d=hash(i+1,j+1); return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g; }
function fbm(x,y){ return vn(x,y)*.5+vn(x*2.1+7,y*2.1)*.27+vn(x*4.3+3,y*4.3+9)*.15+vn(x*8.7,y*8.7+2)*.08; }
function ridge(x,y){ var s=0,a=.55; for(var i=0;i<4;i++){ var v=1-Math.abs(vn(x,y)*2-1); s+=v*v*a; a*=.5; x=x*2.03+5; y=y*2.03+3; } return s; }
U.fbm=fbm;
function b64(s,T){ var b=atob(s), n=b.length, a=new Uint8Array(n); for(var i=0;i<n;i++) a[i]=b.charCodeAt(i); return new T(a.buffer); }

/* o: {hill: 기복 세기, flat:[[x,z,반지름,높이?]…] 도시 터, hills:[[x,z,r,h]…], level:[[[x,z],[x,z],반폭,높이]…] 성벽이 설 고른 띠} */
M.Surface=function(reg,o){
  o=o||{}; var GX=241, GZ=161, WX=120, WZ=80, C=.5, raw=b64(reg.sd,Int8Array), tp=b64(reg.topo,Uint8Array), N=GX*GZ;
  var S=new Float32Array(N), H=new Float32Array(N), i, j, k, self=this;
  for(k=0;k<N;k++){ var v=raw[k]/127; S[k]=(v<0?-1:1)*v*v*16; }
  function topo(x,z){ var u=clamp((x/WX+.5)*15,0,14.999), w=clamp((z/WZ+.5)*10,0,9.999), a=Math.floor(u), b=Math.floor(w); u-=a; w-=b; var q=b*16+a; return ((tp[q]*(1-u)+tp[q+1]*u)*(1-w)+(tp[q+16]*(1-u)+tp[q+17]*u)*w)/(reg.tmax||1); }
  for(j=0;j<GZ;j++) for(i=0;i<GX;i++){ k=j*GX+i; var x=i*C-WX/2, z=j*C-WZ/2, d=S[k], h;
    if(d>0){ var rise=ss(0,9,d), t=topo(x,z), r=ridge(x*.055+3,z*.055+8);
      h=Math.min(.30*d,.17+.25*ss(.5,2.6,d))+rise*(o.hill||1)*(t*3.2+(.25+t)*r*3.4+fbm(x*.16,z*.16)*.7);
      (o.hills||[]).forEach(function(q){ var e=Math.hypot(x-q[0],z-q[1])/q[2]; if(e<1){ e=1-e*e; h+=q[3]*e*e*ss(.3,2.5,d); } });
      (o.flat||[]).forEach(function(q){ var e=1-ss(q[2]*.5,q[2]*1.25,Math.hypot(x-q[0],z-q[1])); if(e>0){ var f=(q[3]==null?.5:q[3])+.12*fbm(x*.4,z*.4); h=h+(Math.min(f,.16+.3*d)-h)*e; } });
      (o.level||[]).forEach(function(q){ var ax=q[0][0], az=q[0][1], bx=q[1][0]-ax, bz=q[1][1]-az, u=clamp(((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz),0,1), e=1-ss(q[2],q[2]*1.9,Math.hypot(x-ax-bx*u,z-az-bz*u)); if(e>0) h+=(Math.min(q[3],.16+.5*d)-h)*e; });
    } else h=Math.max(.30*d,-.2)-1.5*ss(.3,5,-d)-.4*fbm(x*.2,z*.2)*ss(1,6,-d);
    H[k]=h; }
  /* 해안에서는 높이가 거리에 비례해 0을 지나므로, 수면(y=0)과 만나는 선이 실제 해안선과 같다 */
  this.GX=GX; this.GZ=GZ; this.C=C; this.W=WX; this.D=WZ; this.H=H; this.S=S; this.bbox=reg.bbox;
  this.xz=function(lo,la){ var b=reg.bbox; return [(lo-b[0])/(b[2]-b[0])*WX-WX/2,(b[3]-la)/(b[3]-b[1])*WZ-WZ/2]; };
  this.inside=function(x,z,m){ m=m||0; return Math.abs(x)<WX/2-m&&Math.abs(z)<WZ/2-m; };
  /* 한 칸은 (00,01,10) (10,01,11) 두 삼각형 — mesh() 와 같은 대각선 */
  function at(A,x,z){ var u=clamp((x+WX/2)/C,0,GX-1.0001), w=clamp((z+WZ/2)/C,0,GZ-1.0001), a=Math.floor(u), b=Math.floor(w); u-=a; w-=b; var q=b*GX+a, p=A[q], r=A[q+1], s=A[q+GX]; if(u+w<=1) return p+(r-p)*u+(s-p)*w; var e=A[q+GX+1]; return e+(s-e)*(1-u)+(r-e)*(1-w); }
  this.height=function(x,z){ return at(H,x,z); };
  this.sd=function(x,z){ return at(S,x,z); };
  this.normal=function(x,z,e,out){ var hx=at(H,x+e,z)-at(H,x-e,z), hz=at(H,x,z+e)-at(H,x,z-e), nx=-hx/(2*e), nz=-hz/(2*e), l=1/Math.sqrt(nx*nx+1+nz*nz); out[0]=nx*l; out[1]=l; out[2]=nz*l; return out; };
  function grad(x,z,o2){ var e=.75, gx=at(S,x+e,z)-at(S,x-e,z), gz=at(S,x,z+e)-at(S,x,z-e), l=Math.sqrt(gx*gx+gz*gz); if(l<1e-4){ o2[0]=o2[1]=0; return false; } o2[0]=gx/l; o2[1]=gz/l; return true; }
  var G=[0,0];
  this.snap=function(p,dom,m){ if(dom==='air') return true; if(Math.abs(p[0])>WX/2-.3||Math.abs(p[1])>WZ/2-.3) return false; var sg=dom==='land'?1:-1;
    for(var n=0;n<6;n++){ var d=at(S,p[0],p[1])*sg; if(d>=m) return true; if(!grad(p[0],p[1],G)) return false; var q=(m-d+.03)*sg; p[0]+=G[0]*q; p[1]+=G[1]*q; if(Math.abs(p[0])>WX/2-.3||Math.abs(p[1])>WZ/2-.3) return false; }
    return at(S,p[0],p[1])*sg>=m; };
  /* ── 길찾기 ── 2칸(1.0) 격자 A* */
  var NX=121, NZ=81;
  function astar(a,b,dom,m){ var sg=dom==='land'?1:-1, n=NX*NZ, g=new Float32Array(n).fill(1e9), from=new Int32Array(n).fill(-1), done=new Uint8Array(n), heap=[];
    function id(x,z){ return clamp(Math.round(z+WZ/2),0,NZ-1)*NX+clamp(Math.round(x+WX/2),0,NX-1); }
    function free(q){ return S[Math.floor(q/NX)*2*GX+(q%NX)*2]*sg; }
    function near(q){ if(free(q)>=m) return q; var best=-1,bd=1e9,x=q%NX,z=Math.floor(q/NX); for(var s=0;s<n;s++) if(free(s)>=m){ var d=Math.hypot(s%NX-x,Math.floor(s/NX)-z); if(d<bd){ bd=d; best=s; } } return best; }
    var s=near(id(a[0],a[1])), e=near(id(b[0],b[1])), ex=e%NX, ez=Math.floor(e/NX);
    function push(f,q){ var i=heap.length; heap.push([f,q]); while(i){ var p=i-1>>1; if(heap[p][0]<=f) break; heap[i]=heap[p]; i=p; } heap[i]=[f,q]; }
    function pop(){ var r=heap[0], l=heap.pop(); if(heap.length){ var i=0, c; while((c=i*2+1)<heap.length){ if(c+1<heap.length&&heap[c+1][0]<heap[c][0]) c++; if(heap[c][0]>=l[0]) break; heap[i]=heap[c]; i=c; } heap[i]=l; } return r[1]; }
    g[s]=0; push(0,s);
    while(heap.length){ var q=pop(); if(done[q]) continue; done[q]=1; if(q===e) break; var x=q%NX, z=Math.floor(q/NX);
      for(var dz=-1;dz<2;dz++) for(var dx=-1;dx<2;dx++){ if(!dx&&!dz) continue; var X=x+dx, Z=z+dz; if(X<0||Z<0||X>=NX||Z>=NZ) continue; var r=Z*NX+X, f=free(r); if(f<m) continue; var c=g[q]+Math.hypot(dx,dz)*(1+.8*Math.max(0,1-(f-m)/2)); if(c<g[r]){ g[r]=c; from[r]=q; push(c+Math.hypot(X-ex,Z-ez),r); } } }
    if(from[e]<0&&e!==s) throw Error('map-units: '+dom+' 길을 찾지 못했습니다 '+a+' → '+b);
    var path=[]; for(var t=e;t>=0;t=from[t]) path.push([t%NX-WX/2,Math.floor(t/NX)-WZ/2]); return path.reverse(); }
  function clearLine(a,b,sg,m){ var L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(L/.4); for(var i=0;i<=n;i++){ var t=i/n; if(at(S,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)*sg<m) return false; } return true; }
  this.route=function(pts,dom,m){ m=m==null?(dom==='sea'?1.1:.8):m; var P=pts.map(function(p){ return p.slice(); }), sg=dom==='land'?1:-1, q=[P[0]], i, n;
    if(dom!=='air'){ P.forEach(function(p){ if(self.inside(p[0],p[1],.5)) self.snap(p,dom,m); });
      for(i=1;i<P.length;i++){ if(clearLine(P[i-1],P[i],sg,m*.9)){ q.push(P[i]); continue; }
        var A=[P[i-1]].concat(astar(P[i-1],P[i],dom,m).slice(1,-1),[P[i]]), c=0; while(c<A.length-1){ for(n=A.length-1;n>c+1;n--) if(clearLine(A[c],A[n],sg,m*.9)) break; q.push(A[n]); c=n; } }
    } else q=P;
    /* 구심 캣멀롬 → 0.25 간격 재표본 → 영역 밖으로 나간 점만 다시 밀어 넣기 */
    var d=[], L=0; function pt(i){ return q[clamp(i,0,q.length-1)]; }
    for(i=0;i<q.length-1;i++){ var a=pt(i-1),b=pt(i),e=pt(i+1),f=pt(i+2), k2=Math.max(2,Math.ceil(Math.hypot(e[0]-b[0],e[1]-b[1])/.25)); for(n=0;n<k2;n++){ var t=n/k2,t2=t*t,t3=t2*t; var r=[0,1].map(function(y){ var m0=(e[y]-a[y])*.42, m1=(f[y]-b[y])*.42; return (2*t3-3*t2+1)*b[y]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*e[y]+(t3-t2)*m1; }); d.push(r); } }
    d.push(q[q.length-1].slice());
    if(dom!=='air') d.forEach(function(p){ if(self.inside(p[0],p[1],.5)) self.snap(p,dom,m*.9); });
    for(var z=0;z<6;z++){ var c2=d.map(function(p){ return p.slice(); }); for(i=1;i<d.length-1;i++){ d[i][0]=(c2[i-1][0]+c2[i][0]*2+c2[i+1][0])/4; d[i][1]=(c2[i-1][1]+c2[i][1]*2+c2[i+1][1])/4; } if(dom!=='air') d.forEach(function(p){ if(self.inside(p[0],p[1],.5)) self.snap(p,dom,m*.8); }); }
    var cum=new Float32Array(d.length); for(i=1;i<d.length;i++){ L+=Math.hypot(d[i][0]-d[i-1][0],d[i][1]-d[i-1][1]); cum[i]=L; }
    return new Route(d,cum,L,dom); };
};
/* 길: 호 길이 s → 자리와 방향. 끝을 넘으면 곧게 이어 간다 */
function Route(p,cum,L,dom){ this.p=p; this.cum=cum; this.L=L; this.dom=dom; }
Route.prototype.at=function(s,o){ var p=this.p, c=this.cum, n=p.length-1, a=0, b=n; if(s<=0){ a=0; b=1; } else if(s>=this.L){ a=n-1; b=n; } else while(b-a>1){ var m=a+b>>1; if(c[m]<=s) a=m; else b=m; }
  var l=c[b]-c[a]||1e-6, t=(s-c[a])/l, k=Math.max(0,a-3), e=Math.min(n,b+3), dx=p[e][0]-p[k][0], dz=p[e][1]-p[k][1], q=Math.hypot(dx,dz)||1; o[0]=p[a][0]+(p[b][0]-p[a][0])*t; o[1]=p[a][1]+(p[b][1]-p[a][1])*t; o[2]=dx/q; o[3]=dz/q; return o; };
/* 옆으로 벌어진 만큼 넓게 본 방향. 굽은 길 안쪽의 유닛이 뒤로 밀리지 않는다 */
var D0=[0,0,0,0], D1=[0,0,0,0];
Route.prototype.dir=function(s,w,o){ this.at(s-w,D0); this.at(s+w,D1); var x=D1[0]-D0[0], z=D1[1]-D0[1], l=Math.sqrt(x*x+z*z); if(l>.2){ o[2]=x/l; o[3]=z/l; } return o; };
M.Route=Route;
})(window);
