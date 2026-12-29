/* ═══════════════════════════════════════════════════════════════════
   대항해시대 2D ↔ 3D 지구본 — [2026-12-29] discovery-3d 박물관 다크 릴리프 엔진 합체판 (v2.0 · exploration-map.html 전용)
   · 겉 UI(장면 설명·시대의 흐름·범례·단어집·연표·5개국어·자유배치·리사이즈)는 기존 그대로 — 2D 지도(#map) 무수정
   · 3D 모드(#vs3d)만 discovery-3d.html 의 WebGL 3D 지구본 엔진으로 교체:
       - 셰이더 묶음 = assets/discovery-3d-embed/discovery-shaders.js (discovery-3d.html 셰이더 원문 그대로)
       - 레이마치 구체 + 해안 거리장(2048×1024 굽기) + 실측 기복 이미지(assets/discovery-3d-embed/relief.webp) + 기복 셰이딩 대륙면
       - 장면별 영토(어두운 바탕 → 밝은 색 · 노이즈 도포 · 헤어라인 국경) + 분계선 + 황금 항로(코어·헤일로·흐르는 혜성 빛살)
       - 황금 틀 출력: discovery-3d 와 같은 ACES×1.55 + sRGB(tone) 를 각 셰이더에서 직접 (별도 포스트 패스 없음)
   · 완전 인터랙티브: 드래그 회전 · 휠/핀치 확대 · 장면 전환 시 카메라 비행 · 언어 전환 시 라벨·핀·aria 즉시 갱신(5개국어)
   · 리사이즈: 같은 태스크에서 즉시 재렌더(paintNow) — 빈 프레임 0
   · WebGL2 미지원 / webglcontextlost → 오류 없이 2D 자동 fallback (기존 규약 유지)
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var root=document.documentElement, body=document.body;
var mapbox=document.getElementById('mapbox');
var svgMap=document.getElementById('map');
var layer=document.getElementById('globeLayer');
var canvas=document.getElementById('globeCanvas');
var linksSvg=document.getElementById('globeLinks');
var overlay=document.getElementById('globeOverlay');
var statusEl=document.getElementById('globeStatus');
var swEl=document.getElementById('viewSwitch');
var btn2d=document.getElementById('vs2d');
var btn3d=document.getElementById('vs3d');
if(!mapbox||!svgMap||!layer||!canvas||!overlay||!swEl||!btn2d||!btn3d) return;
var ROME=window.ROME, GEO=window.__EXP_GEO__, earcut=window.earcut;
if(!ROME||!GEO||typeof earcut!=='function') return;
var SCENES=ROME.SCENES||[], N=ROME.N||SCENES.length;

var RAD=Math.PI/180;
var FOV=30*RAD, FT=1/Math.tan(FOV/2);
var LS_MODE='usannote_exploration_view_mode_v1';
var NS='http://www.w3.org/2000/svg';

/* ── 5개국어 문구 ── */
var TXT={
  ko:{swAria:'지도 보기 전환 — 2D 평면 또는 3D WebGL 지구본', noGL:'이 브라우저에서는 3D(WebGL)를 사용할 수 없어 2D 지도로 표시합니다.', lost:'3D 그래픽이 일시 중단되어 2D 지도로 자동 전환했습니다. 3D를 다시 누르면 재시도합니다.', retryFail:'3D 지구본을 다시 시작하지 못해 2D 지도로 표시합니다.', canvasAria:'대항해시대 3D 지구본 — 끌어서 회전, 휠·핀치로 확대·축소', pin:'핀'},
  en:{swAria:'Map view switch — 2D flat map or 3D WebGL globe', noGL:'3D (WebGL) is not available in this browser, so the 2D map is shown.', lost:'3D graphics were interrupted, so the view switched to the 2D map automatically. Tap 3D again to retry.', retryFail:'Could not restart the 3D globe — showing the 2D map.', canvasAria:'Age of Discovery 3D globe — drag to rotate, wheel or pinch to zoom', pin:'pin'},
  ja:{swAria:'地図表示の切替 — 2D平面または3D WebGL地球儀', noGL:'このブラウザでは3D(WebGL)を使えないため、2D地図で表示します。', lost:'3Dグラフィックが中断されたため、2D地図に自動で切り替えました。3Dをもう一度押すと再試行します。', retryFail:'3D地球儀を再開できなかったため、2D地図で表示します。', canvasAria:'大航海時代 3D地球儀 — ドラッグで回転、ホイール・ピンチで拡大縮小', pin:'ピン'},
  'zh-TW':{swAria:'地圖檢視切換 — 2D平面或3D WebGL地球儀', noGL:'此瀏覽器無法使用3D(WebGL)，因此以2D地圖顯示。', lost:'3D圖形已中斷，已自動切換為2D地圖。再按3D即可重試。', retryFail:'無法重新啟動3D地球儀，改以2D地圖顯示。', canvasAria:'大航海時代 3D地球儀 — 拖曳旋轉，滾輪・雙指縮放', pin:'圖釘'},
  'zh-CN':{swAria:'地图视图切换 — 2D平面或3D WebGL地球仪', noGL:'此浏览器无法使用3D(WebGL)，因此以2D地图显示。', lost:'3D图形已中断，已自动切换为2D地图。再按3D即可重试。', retryFail:'无法重新启动3D地球仪，改以2D地图显示。', canvasAria:'大航海时代 3D地球仪 — 拖动旋转，滚轮・双指缩放', pin:'图钉'}
};
function T(k){ var l=document.documentElement.getAttribute('lang')||'ko'; var d=TXT[l]||TXT.ko; return d[k]||TXT.ko[k]; }

/* ── 상태 ── */
var state={
  mode:'2d', can3d:true, glDead:false, hasStencil:false, fallbackCount:0, fallbackReason:'', renderer:'',
  lon:0, lat:0, dist:4.4, tlon:0, tlat:0, tdist:4.4,
  cur:-1, W:0, H:0, dpr:1, dirty:true, overlayDirty:true,
  raf:0, running:false, lastT:0,
  pins:[], labels:[], obstacles:[], selId:null, dotD:24, dotR:12, pinFont:17, offScale:1,
  pal:null, buf:null, sceneRegions:[],
  time:0, animUntil:0, lastAnim:0, reduce:false, hasReliefImg:null, engine:'discovery-dark-relief', dbg:{},
  shipScene:-1, shipRoutes:null, shipShips:null, shipBeacons:null, shipInfo:[], shipT:0, shipT0:0, shipBase:0, shipDirty:true, shipKey:'', shipDrawCount:0,
  /* [2026-12-29b] 드래그 감도 2.2배 + 관성 */
  vlon:0, vlat:0, inertia:false, lastInT:0, dragGain:2.2, refDist:2.83, lastDegPerPx:0,
  /* [v2] 품질 프리셋 · 시점(auto/seq/all) · 항해 단계 · 안전 여백 · 카메라 감속 */
  q:'std', view:'all', stage:0, rv:[], pad:{t:0,r:0,b:0,l:0}, camTau:120, camFree:false, labelRects:[]
};
var gl=null, canvasL=canvas;
/* [v2] 품질 프리셋 — cap: 해상도 배율 상한 · busy/idle: 바다·항로 애니메이션 간격(ms, 0=끔) · ship: 선박 갱신 간격(ms) */
var QUAL={
  eco:  {cap:1,   busy:100, idle:0,    ship:100},
  std:  {cap:1.5, busy:48,  idle:1500, ship:31},
  high: {cap:2,   busy:33,  idle:1500, ship:31},
  ultra:{cap:2.5, busy:16,  idle:1000, ship:16}
};
function mv(){ return root.classList.contains('mv2'); }
function qual(){ return mv()?(QUAL[state.q]||QUAL.std):{cap:2,busy:48,idle:1500,ship:31}; }
function nowMs(){ return (window.performance&&performance.now)?performance.now():Date.now(); }

function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function norm3(v){ var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; }
function uvec(lon,lat){ var p=lat*RAD,l=lon*RAD,cp=Math.cos(p); return [cp*Math.sin(l), Math.sin(p), cp*Math.cos(l)]; }
function slerpU(a,b,t){
  var d=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1), ang=Math.acos(d);
  if(ang<1e-6) return [a[0],a[1],a[2]];
  var s=Math.sin(ang), wa=Math.sin((1-t)*ang)/s, wb=Math.sin(t*ang)/s;
  return [a[0]*wa+b[0]*wb, a[1]*wa+b[1]*wb, a[2]*wa+b[2]*wb];
}
function arcSamples(ll, stepDeg){
  var out=[], i, k;
  for(i=0;i<ll.length-1;i++){
    var a=uvec(ll[i][0],ll[i][1]), b=uvec(ll[i+1][0],ll[i+1][1]);
    var d=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1), ang=Math.acos(d);
    var n=Math.max(1, Math.ceil(ang/(stepDeg*RAD)));
    var k0=(i===0)?0:1;
    for(k=k0;k<=n;k++) out.push(norm3(slerpU(a,b,k/n)));
  }
  return out;
}

/* ═══ 1. 내장 지형 데이터 디코더 (zig-zag varint base64) ═══ */
var A64='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
var D64={}; (function(){ for(var i=0;i<64;i++) D64[A64.charAt(i)]=i; })();
function decodeGeom(str){
  var polys=[], rings=[], ring=[];
  var val=0, shift=0, idx=0, lon=0, lat=0, n=str.length;
  function endRing(){
    if(ring.length>=6) rings.push(new Float64Array(ring));
    ring=[]; idx=0; shift=0; val=0;
  }
  function endPoly(){
    endRing();
    if(rings.length){ polys.push(rings); rings=[]; }
  }
  for(var i=0;i<n;i++){
    var ch=str.charAt(i);
    if(ch===';'){ endRing(); continue; }
    if(ch==='|'){ endPoly(); continue; }
    var d=D64[ch]; if(d===undefined) continue;
    val |= (d&31)<<shift; shift+=5;
    if(!(d&32)){
      var z=val; var v=(z>>>1) ^ -(z&1); val=0; shift=0;
      if(idx===0){ lon=v; }
      else if(idx===1){ lat=v; ring.push(lon*0.01, lat*0.01); }
      else if((idx&1)===0){ lon+=v; }
      else { lat+=v; ring.push(lon*0.01, lat*0.01); }
      idx++;
    }
  }
  endPoly();
  return polys;
}

/* ═══ 2. CPU 지오메트리 (GL 없이 1회 생성 → 컨텍스트 재생성 때 재사용) ═══
   [2026-12-29] 박물관 다크 릴리프 엔진(discovery-3d) 합체 — 모든 지오메트리는 discovery-3d 처럼 경위도(lon,lat) 2D 정점으로 만든다.
   리본류(해안선·국경·분계선·항로)는 정점 8개 float: 중심(3) · 측면벡터*부호(3) · 부호(1) · 경로 진행률 s(1). */
function F32W(){ this.buf=new Float32Array(8192); this.n=0; }
F32W.prototype.need=function(k){ if(this.n+k>this.buf.length){ var nb=new Float32Array(Math.max(this.buf.length*2, this.n+k+64)); nb.set(this.buf.subarray(0,this.n)); this.buf=nb; } };
F32W.prototype.vert=function(c,s,sg,sv){ this.need(8); var b=this.buf,n=this.n; b[n]=c[0]; b[n+1]=c[1]; b[n+2]=c[2]; b[n+3]=s[0]*sg; b[n+4]=s[1]*sg; b[n+5]=s[2]*sg; b[n+6]=sg; b[n+7]=sv||0; this.n=n+8; };
F32W.prototype.out=function(){ return this.buf.subarray(0,this.n); };

function RibAcc(){ this.w=new F32W(); }
RibAcc.prototype.seg=function(C,S,P,i,j){
  var w=this.w, ci=C[i], cj=C[j], si=S[i], sj=S[j], pi=P[i], pj=P[j];
  w.vert(ci,si,1,pi); w.vert(ci,si,-1,pi); w.vert(cj,sj,1,pj);
  w.vert(ci,si,-1,pi); w.vert(cj,sj,-1,pj); w.vert(cj,sj,1,pj);
};
RibAcc.prototype.strip=function(C,S,P,idx){ for(var k=0;k<idx.length-1;k++) this.seg(C,S,P,idx[k],idx[k+1]); };
RibAcc.prototype.add=function(us, r, closed, dash){
  /* 링·호의 인접 점 사이 각도가 2.5°를 넘으면 그 구간(대권)을 잘게 나눠
     구면 위에서 현(chord)이 지구 표면 안으로 꺼지지 않게 한다 */
  var ex=[], i0, n0=us.length, stepMax=2.5*RAD;
  for(i0=0;i0<n0-(closed?0:1);i0++){
    var a0=us[i0], b0=us[(i0+1)%n0];
    ex.push(a0);
    var d00=clamp(a0[0]*b0[0]+a0[1]*b0[1]+a0[2]*b0[2],-1,1), ang0=Math.acos(d00);
    if(ang0>stepMax){
      var sub=Math.ceil(ang0/stepMax);
      for(var q0=1;q0<sub;q0++) ex.push(norm3(slerpU(a0,b0,q0/sub)));
    }
  }
  if(!closed) ex.push(us[n0-1]);
  us=ex;
  var n=us.length; if(n<2) return;
  var C=new Array(n), S=new Array(n), P=new Array(n), i, accL=0;
  P[0]=0;
  for(i=1;i<n;i++){
    var dl=clamp(us[i-1][0]*us[i][0]+us[i-1][1]*us[i][1]+us[i-1][2]*us[i][2],-1,1);
    accL+=Math.acos(dl); P[i]=accL;
  }
  var totL=accL||1;
  for(i=0;i<n;i++) P[i]=P[i]/totL;
  for(i=0;i<n;i++){
    var u=us[i];
    var up=closed?us[(i-1+n)%n]:us[i>0?i-1:i];
    var un=closed?us[(i+1)%n]:us[i<n-1?i+1:i];
    var tx=un[0]-up[0], ty=un[1]-up[1], tz=un[2]-up[2];
    var sx=u[1]*tz-u[2]*ty, sy=u[2]*tx-u[0]*tz, sz=u[0]*ty-u[1]*tx;
    var sl=Math.sqrt(sx*sx+sy*sy+sz*sz)||1;
    C[i]=[u[0]*r,u[1]*r,u[2]*r]; S[i]=[sx/sl,sy/sl,sz/sl];
  }
  var segs=n-1+(closed?1:0);
  if(!dash){ for(i=0;i<segs;i++) this.seg(C,S,P,i,(i+1)%n); return; }
  var onLen=dash[0], offLen=dash[1], period=onLen+offLen, ac=0, strip=null;
  for(i=0;i<segs;i++){
    var A=us[i], B=us[(i+1)%n];
    var d=clamp(A[0]*B[0]+A[1]*B[1]+A[2]*B[2],-1,1), L=Math.acos(d);
    var mid=ac+L/2, on=(mid%period)<onLen;
    if(on){ if(!strip) strip=[i,(i+1)%n]; else strip.push((i+1)%n); }
    else if(strip){ this.strip(C,S,P,strip); strip=null; }
    ac+=L;
  }
  if(strip) this.strip(C,S,P,strip);
};
RibAcc.prototype.flush=function(){ return [this.w.out(), this.w.n/8]; };

var CPU=null;
function ringToU(ring){
  var n=ring.length/2, us=new Array(n);
  for(var i=0;i<n;i++) us[i]=uvec(ring[i*2], ring[i*2+1]);
  return us;
}
/* 경위도 평면에서 earcut → 긴 변을 maxEdge 이하로 쪼개 구면(정점 셰이더 sph()) 위에서 매끈하게 —
   discovery-3d.html 의 mesh() 와 같은 방식. 반환: [lon,lat, lon,lat, lon,lat, …] Float32Array */
function triangulate2(rings, maxEdge){
  var flat=[], holeIdx=[], ri, i, rg;
  for(ri=0;ri<rings.length;ri++){
    if(ri>0) holeIdx.push(flat.length/2);
    rg=rings[ri];
    for(i=0;i<rg.length;i+=2){ flat.push(rg[i], rg[i+1]); }
  }
  var tris=earcut(flat, holeIdx.length?holeIdx:null, 2);
  var me=(maxEdge||3.0), stack=[], out=[], on=0;
  for(i=0;i<tris.length;i+=3){
    stack.push([flat[tris[i]*2], flat[tris[i]*2+1], flat[tris[i+1]*2], flat[tris[i+1]*2+1], flat[tris[i+2]*2], flat[tris[i+2]*2+1]]);
    while(stack.length){
      var t=stack.pop();
      var d01=(t[0]-t[2])*(t[0]-t[2])+(t[1]-t[3])*(t[1]-t[3]);
      var d12=(t[2]-t[4])*(t[2]-t[4])+(t[3]-t[5])*(t[3]-t[5]);
      var d20=(t[4]-t[0])*(t[4]-t[0])+(t[5]-t[1])*(t[5]-t[1]);
      var mx=Math.max(d01,d12,d20);
      if(mx<=me*me){
        out.push(t[0],t[1],t[2],t[3],t[4],t[5]); on+=6; continue;
      }
      var mxx, myy;
      if(d01>=d12 && d01>=d20){ mxx=(t[0]+t[2])/2; myy=(t[1]+t[3])/2; stack.push([t[0],t[1],mxx,myy,t[4],t[5]]); stack.push([mxx,myy,t[2],t[3],t[4],t[5]]); }
      else if(d12>=d20){ mxx=(t[2]+t[4])/2; myy=(t[3]+t[5])/2; stack.push([mxx,myy,t[4],t[5],t[0],t[1]]); stack.push([t[2],t[3],mxx,myy,t[0],t[1]]); }
      else { mxx=(t[4]+t[0])/2; myy=(t[5]+t[1])/2; stack.push([mxx,myy,t[0],t[1],t[2],t[3]]); stack.push([t[4],t[5],mxx,myy,t[2],t[3]]); }
    }
  }
  return new Float32Array(out);
}
function buildCPU(){
  if(CPU) return CPU;
  CPU={};
  var land=decodeGeom(GEO.land), i, j, k, nm;
  /* ── 육지 2D 메시 ── */
  var chunks=[], total=0;
  for(i=0;i<land.length;i++){
    var tri=triangulate2(land[i], 3.0);
    if(tri.length){ chunks.push(tri); total+=tri.length; }
  }
  var land2=new Float32Array(total), off=0;
  for(i=0;i<chunks.length;i++){ land2.set(chunks[i], off); off+=chunks[i].length; }
  CPU.land2=land2; CPU.landN=total/2;
  /* ── 해안선 리본 ── */
  var coast=new RibAcc();
  for(i=0;i<land.length;i++){
    var poly=land[i];
    for(j=0;j<poly.length;j++) coast.add(ringToU(poly[j]), 1.0016, true, null);
  }
  CPU.coast=coast.flush();
  /* ── 국가(지역) 메시 + 국경 리본 ── */
  CPU.regions={};
  for(nm in GEO.regions){
    if(!Object.prototype.hasOwnProperty.call(GEO.regions,nm)) continue;
    var rp=decodeGeom(GEO.regions[nm]);
    var cks=[], tot=0;
    for(i=0;i<rp.length;i++){
      var t2=triangulate2(rp[i], 2.4);
      if(t2.length){ cks.push(t2); tot+=t2.length; }
    }
    var f2=new Float32Array(tot); off=0;
    for(i=0;i<cks.length;i++){ f2.set(cks[i], off); off+=cks[i].length; }
    var bord=new RibAcc();
    for(i=0;i<rp.length;i++) for(j=0;j<rp[i].length;j++) bord.add(ringToU(rp[i][j]), 1.0012, true, null);
    var b1=bord.flush(), b2=null;
    if(OTT2_NAMES[nm]){
      var rb2=new RibAcc();
      for(i=0;i<rp.length;i++) for(j=0;j<rp[i].length;j++) rb2.add(ringToU(rp[i][j]), 1.0012, true, [0.0075,0.0068]);
      b2=rb2.flush();
    }
    CPU.regions[nm]={fill2:[f2, tot/2], border:b1, border2:b2};
  }
  /* ── 장면별 지역 목록 · 항로 · 분계선 ── */
  CPU.sceneRegions=[]; CPU.arcs=[]; CPU.fronts=[];
  var WPP_NOM=2*Math.tan(FOV/2)*3.5/500;
  for(i=0;i<SCENES.length;i++){
    var S=SCENES[i]||{};
    var regs=S.regions||{}; var rl=[];
    for(var rn in regs){ if(Object.prototype.hasOwnProperty.call(regs,rn)) rl.push({name:rn, key:regs[rn]}); }
    CPU.sceneRegions.push(rl);

    var arrows=S.arrows||[], al=[];
    for(j=0;j<arrows.length;j++){
      var a=arrows[j];
      var us3=arcSamples(a.ll, 0.65);
      var totL=0;
      for(k=0;k<us3.length-1;k++){
        var dd=clamp(us3[k][0]*us3[k+1][0]+us3[k][1]*us3[k+1][1]+us3[k][2]*us3[k+1][2],-1,1);
        totL+=Math.acos(dd);
      }
      var dash=a.dash?[Math.max(0.012,totL*0.030), Math.max(0.008,totL*0.022)]:null;
      var ra=new RibAcc(); ra.add(us3, 1.0032, false, dash);
      /* 화살촉 */
      var nU=us3.length, end=us3[nU-1], prev=us3[Math.max(0,nU-2)];
      var tx=end[0]-prev[0], ty=end[1]-prev[1], tz=end[2]-prev[2];
      var tl=Math.sqrt(tx*tx+ty*ty+tz*tz)||1; tx/=tl; ty/=tl; tz/=tl;
      var sx=end[1]*tz-end[2]*ty, sy=end[2]*tx-end[0]*tz, sz=end[0]*ty-end[1]*tx;
      var sl=Math.sqrt(sx*sx+sy*sy+sz*sz)||1; sx/=sl; sy/=sl; sz/=sl;
      var aw=new F32W(), cen=[end[0]*1.0032,end[1]*1.0032,end[2]*1.0032];
      var UVC=[[-3.6,-1.6],[3.6,-1.6],[0,8.6]], q, v;
      for(q=0;q<3;q++){
        v=UVC[q]; aw.need(11); var ab=aw.buf, an2=aw.n;
        ab[an2]=cen[0];ab[an2+1]=cen[1];ab[an2+2]=cen[2];
        ab[an2+3]=sx;ab[an2+4]=sy;ab[an2+5]=sz;
        ab[an2+6]=tx;ab[an2+7]=ty;ab[an2+8]=tz;
        ab[an2+9]=v[0];ab[an2+10]=v[1];
        aw.n=an2+11;
      }
      al.push({ribbon:ra.flush(), heads:[aw.out(), 3], color:a.color||'por', dash:!!a.dash, flow:Math.max(1, Math.round(totL/1.1))});
    }
    CPU.arcs.push(al);

    var fronts=S.fronts||[], fl=[];
    for(j=0;j<fronts.length;j++){
      var f=fronts[j];
      var us4=arcSamples(f.ll, 0.6);
      var style=FRONT_STYLE[f.kind]||FRONT_STYLE.tor;
      var fa=new RibAcc();
      fa.add(us4, 1.0014, false, style.dash?[style.dash[0]*WPP_NOM, style.dash[1]*WPP_NOM]:null);
      fl.push({ribbon:fa.flush(), kind:f.kind||'tor'});
    }
    CPU.fronts.push(fl);
  }
  return CPU;
}
var OTT2_NAMES={Syria:1,Lebanon:1,Israel:1,Palestine:1,Jordan:1,Iraq:1,Egypt:1,Libya:1,Tunisia:1,Algeria:1};
var FRONT_STYLE={
  tor:{color:'demarc', alpha:0.95, w:2.1, dash:[9,6]},
  sar:{color:'demarc', alpha:0.85, w:2.0, dash:[4,6]},
  papal:{color:'white', alpha:0.5, w:1.4, dash:[2,6]}
};
/* 장면 국가 색 — 2D 범례(--por·--spa·--ott…) 색 계열을 discovery-3d 의 STATE(어두운 c0 → 밝은 c1, 헤어라인 line) 형식으로.
   값은 discovery-3d 와 같은 선형 HDR 대역(출력 셰이더에서 tone() = ACES×1.55 + sRGB). */
var REG_STATE={
  por:   {c0:[.010,.085,.070], c1:[.075,.400,.320], mix:.42, alpha:.86, mottle:.34, line:[.52,.96,.82,.92], bw:1.5},
  spa:   {c0:[.090,.058,.008], c1:[.360,.235,.032], mix:.44, alpha:.86, mottle:.34, line:[1.00,.80,.36,.92], bw:1.5},
  ott:   {c0:[.110,.020,.014], c1:[.400,.115,.070], mix:.42, alpha:.88, mottle:.34, line:[1.00,.52,.42,.92], bw:1.5},
  ott2:  {c0:[.060,.016,.012], c1:[.220,.070,.050], mix:.40, alpha:.58, mottle:.36, line:[1.00,.66,.58,.78], bw:1.2},
  asia:  {c0:[.045,.028,.090], c1:[.185,.110,.340], mix:.42, alpha:.76, mottle:.34, line:[.80,.64,1.0,.86], bw:1.4},
  silver:{c0:[.050,.060,.075], c1:[.240,.270,.320], mix:.45, alpha:.78, mottle:.30, line:[.88,.93,1.0,.82], bw:1.4},
  demarc:{c0:[.080,.020,.045], c1:[.250,.070,.140], mix:.42, alpha:.68, mottle:.34, line:[1.00,.62,.86,.86], bw:1.3},
  crop:  {c0:[.020,.075,.030], c1:[.100,.290,.120], mix:.42, alpha:.80, mottle:.34, line:[.52,.94,.64,.85], bw:1.3},
  germ:  {c0:[.090,.020,.020], c1:[.320,.095,.085], mix:.42, alpha:.82, mottle:.34, line:[.96,.48,.44,.86], bw:1.4},
  native:{c0:[.075,.055,.030], c1:[.250,.180,.095], mix:.42, alpha:.78, mottle:.34, line:[.88,.74,.54,.82], bw:1.3}
};

/* ═══ 3. WebGL — 박물관 다크 릴리프 엔진 (discovery-3d.html 셰이더 묶음 = assets/discovery-3d-embed/discovery-shaders.js) ═══ */
var DSH=null;
function detectWebGL(){
  try{
    var c=document.createElement('canvas'); c.width=c.height=1;
    var g=c.getContext('webgl2');
    return !!g;
  }catch(e){ return false; }
}
/* 공용 GLSL 조각 */
var GL_TONE=[
'vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}',
'vec3 tone(vec3 c){c=aces(c*1.55);return mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}'].join('\n')+'\n';
var GL_PROJ='vec4 proj(vec3 P){vec3 v=P-uE;return vec4(dot(v,uR)/uTan.x,dot(v,uU)/uTan.y,0.,dot(v,uF));}\n';
var GL_RIB_VS='#version 300 es\nprecision highp float;precision highp int;\n'+
'layout(location=0) in vec3 aC;layout(location=1) in vec3 aSide;layout(location=2) in float aSg;layout(location=3) in float aS;\n'+
'uniform vec3 uE,uR,uU,uF;uniform vec2 uTan;uniform float uWidth;\n'+
'out float vX;out float vS;out float vF;\n'+
GL_PROJ+
'void main(){vec3 g=aC+aSide*uWidth;vX=aSg;vS=aS;vF=dot(aC,uE)-1.;gl_Position=proj(g);}';
/* 가는 헤어라인 (해안선·국경·분계선) — 색은 표시용 sRGB 그대로, 알파 블렌딩 */
var GL_RLINE_FS='#version 300 es\nprecision highp float;precision highp int;\n'+
'in float vX;in float vS;in float vF;\n'+
'uniform vec3 uE;uniform vec4 uC;uniform float uPx;uniform float uDash;\n'+
'out vec4 o;\n'+
'void main(){if(vF<0.)discard;float f=smoothstep(0.,min(.30,(length(uE)-1.)*.9),vF);'+
'float a=clamp(uPx*.5+.5-abs(vX),0.,1.)*f;'+
'if(uDash>0.){float s=fract(vS*uDash);a*=smoothstep(0.,.08,s)*smoothstep(.62,.54,s);}'+
'a*=uC.a;if(a<.004)discard;o=vec4(uC.rgb,a);}';
/* 황금 항로 (discovery-3d lane: 코어 + 헤일로 + 따라 흐르는 혜성 빛살) — 가산 혼합 */
var GL_LANE_FS='#version 300 es\nprecision highp float;precision highp int;\n'+GL_TONE+
'in float vX;in float vS;in float vF;\n'+
'uniform vec3 uE;uniform vec4 uC;uniform float uT,uFlow,uSp,uDash,uHd;\n'+
'out vec4 o;\n'+
'void main(){if(vF<0.||vS>uHd)discard;float f=smoothstep(0.,min(.30,(length(uE)-1.)*.9),vF);'+
'float x=abs(vX);float core=exp(-x*x*4.6),halo=.085*exp(-x*1.25);'+
'if(uDash>0.){float s=fract(vS*uDash);core*=smoothstep(.0,.08,s)*smoothstep(.62,.54,s);halo*=smoothstep(.0,.08,s)*smoothstep(.62,.54,s);}'+
'float ph=fract(vS*uFlow-uT*uSp);float cm=pow(ph,7.)*smoothstep(1.,.90,ph)*1.15;'+
'vec3 k=uC.rgb*uC.rgb*(core*(.62+1.25*cm)+halo*(1.+1.9*cm));'+
'k+=mix(uC.rgb,vec3(1.,.95,.82),.35)*exp(-x*x*(3.+6.*(1.-ph)))*cm*.85;'+
'k*=uC.a*f;o=vec4(tone(k),1.0);}';
/* 화살촉 — 가산 */
var GL_ARROW_VS='#version 300 es\nprecision highp float;precision highp int;\n'+
'layout(location=0) in vec3 aCenter;layout(location=1) in vec3 aSide;layout(location=2) in vec3 aFwd;layout(location=3) in vec2 aUV;\n'+
'uniform vec3 uE,uR,uU,uF;uniform vec2 uTan;uniform float uWidth;\n'+
'out vec2 vUV;out float vF;\n'+
GL_PROJ+
'void main(){vec3 g=aCenter+(aSide*aUV.x+aFwd*aUV.y)*uWidth;vUV=aUV;vF=dot(aCenter,uE)-1.;gl_Position=proj(g);}';
var GL_ARROW_FS='#version 300 es\nprecision highp float;precision highp int;\n'+GL_TONE+
'in vec2 vUV;in float vF;uniform vec3 uE;uniform vec4 uC;out vec4 o;\n'+
'void main(){if(vF<0.)discard;float f=smoothstep(0.,min(.30,(length(uE)-1.)*.9),vF);'+
'float hw=3.6*(8.6-vUV.y)/10.2;float a=smoothstep(1.,.62,abs(vUV.x)/max(hw,.02))*smoothstep(8.6,7.3,vUV.y);'+
'vec3 k=uC.rgb*uC.rgb*a*1.05*uC.a*f;o=vec4(tone(k),1.0);}';
/* 영토 채움 — discovery-3d terr 의 정적 버전(점화 파동·점령 전환 없음) */
function D_TERR_VS(){ return DSH.HEAD+DSH.CAMU+'layout(location=0)in vec2 a;out vec2 vL;void main(){vL=a;gl_Position=proj(sph(a));}'; }
function makeTerrFS(){
  return DSH.HEAD+GL_TONE+DSH.CAMU+DSH.NOISE+DSH.REL+
  'in vec2 vL;uniform vec4 uC0,uC1,uC2;uniform float uLit;out vec4 o;\n'+
  'void main(){vec3 P=sph(vL);if(dot(P,uE)<1.)discard;'+
  'float n=fbm(P*34.);float m=clamp(uC1.w+(n-.48)*uC2.x,0.,1.);vec3 k=mix(uC0.rgb,uC1.rgb,m);'+
  'if(uC2.y>.5){float s=fract((vL.x*.78+vL.y)*2.2);k*=mix(.42,1.,smoothstep(.10,.16,abs(s-.5)));}'+
  'vec2 rl=relief(vL,.80);float nv=max(dot(P,normalize(uE-P)),0.);'+
  'k*=clamp(rl.x,.42,1.8)*mix(.35,1.,day(P))*mix(.55,1.08,smoothstep(0.,.75,nv));'+
  'o=vec4(tone(k*uLit),uC0.a);}';
}

var PR=null, curP=null, emptyVAO=null, dynVAO=null, coastTex=null, relTex=null, RELK=0, RELB=[-180,-60,360,144], relImgLoading=false;
var GLSL_COMPILE_LOG='';
function compile(type, src, name){
  var s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
  if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)){ var lg=gl.getShaderInfoLog(s); GLSL_COMPILE_LOG=(name||'')+': '+lg; throw new Error((name||'shader')+': '+lg); }
  return s;
}
function program(vs, fs, name){
  var p=gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs, name+'.vs'));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs, name+'.fs'));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name+' link: '+gl.getProgramInfoLog(p));
  var u={}, n=gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for(var i=0;i<n;i++){ var f=gl.getActiveUniform(p,i); u[f.name.replace('[0]','')]=[gl.getUniformLocation(p,f.name), f.type]; }
  return {p:p, u:u};
}
function use(k){ curP=PR[k]; gl.useProgram(curP.p); }
function set(n, v){
  var u=curP.u[n]; if(!u) return;
  if(u[1]===gl.FLOAT) gl.uniform1f(u[0], v);
  else if(u[1]===gl.FLOAT_VEC2) gl.uniform2fv(u[0], v);
  else if(u[1]===gl.FLOAT_VEC3) gl.uniform3fv(u[0], v);
  else if(u[1]===gl.FLOAT_VEC4) gl.uniform4fv(u[0], v);
}
function tex(n, t, unit){ var u=curP.u[n]; if(!u) return; gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[0], unit); }
function mkTex(w,h,ifmt,ty){
  var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,gl.RGBA,ty,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); return t;
}
function mkTarget(w,h,ifmt,ty){ var t=mkTex(w,h,ifmt,ty), f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); return {t:t,f:f,w:w,h:h}; }

function patchSky(fs){
  /* discovery-3d 셰이더 상수는 그대로 두고, 픽셀 각도(px)와 출력 인코딩(tone)만 우리 캔버스 크기·직행 캔버스 출력에 맞춘다 */
  return DSH.HEAD+GL_TONE+fs.replace(DSH.HEAD,'')
    .replace('float px=uTan.y*2./1080.;','float px=uTan.y*2./uPixH;')
    .replace('uniform sampler2D uCoast;','uniform sampler2D uCoast;uniform float uPixH;')
    .replace('o=vec4(col,1);}','o=vec4(tone(col),1);}');
}
function patchLand(fs){
  return DSH.HEAD+GL_TONE+fs.replace(DSH.HEAD,'')
    .replace('o=vec4(gy(k*rl.x*day(N)*mix(.45,1.1,smoothstep(0.,.8,nv))*uLit,0.),1);}','o=vec4(tone(gy(k*rl.x*day(N)*mix(.45,1.1,smoothstep(0.,.8,nv))*uLit,0.)),1);}');
}

function initGL(){
  var opts={alpha:false, antialias:true, depth:false, stencil:false, premultipliedAlpha:false, preserveDrawingBuffer:false, powerPreference:'high-performance'};
  var g=null;
  try{ g=canvasL.getContext('webgl2', opts); }catch(e){ g=null; }
  if(!g) return false;
  gl=g; DSH=window.__USAN_DSH; if(!DSH||!DSH.SH) return false;
  try{
    var dbg=gl.getExtension('WEBGL_debug_renderer_info');
    state.renderer=dbg?String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):String(gl.getParameter(gl.RENDERER));
  }catch(e){ state.renderer=''; }

  var C=buildCPU();
  PR={};
  PR.sky=program(DSH.VQ, patchSky(DSH.SH.sky[1]), 'sky');
  PR.land=program(DSH.SH.land[0], patchLand(DSH.SH.land[1]), 'land');
  PR.terr=program(D_TERR_VS(), makeTerrFS(), 'terr');
  PR.rline=program(GL_RIB_VS, GL_RLINE_FS, 'rline');
  PR.lane=program(GL_RIB_VS, GL_LANE_FS, 'lane');
  PR.arrow=program(GL_ARROW_VS, GL_ARROW_FS, 'arrow');
  PR.flat2=program(DSH.SH.flat2[0], DSH.SH.flat2[1], 'flat2');
  PR.blur=program(DSH.SH.blur[0], DSH.SH.blur[1], 'blur');
  emptyVAO=gl.createVertexArray(); dynVAO=gl.createVertexArray();

  /* ── 버퍼 ── */
  var B={};
  B.land2=makeBuf(C.land2, true);
  B.coast=makeBuf(C.coast[0], true); B.coastN=C.coast[1];
  B.regions={};
  for(var nm in C.regions){
    var rg=C.regions[nm];
    B.regions[nm]={fill2:makeBuf(rg.fill2[0], true), fillN:rg.fill2[1],
      border:makeBuf(rg.border[0], true), borderN:rg.border[1],
      border2:rg.border2?makeBuf(rg.border2[0], true):null, border2N:rg.border2?rg.border2[1]:0};
  }
  B.arcs=[]; B.fronts=[];
  var i, j, arr, o;
  for(i=0;i<C.arcs.length;i++){
    arr=C.arcs[i]; o=[];
    for(j=0;j<arr.length;j++) o.push({ribbon:makeBuf(arr[j].ribbon[0], true), ribbonN:arr[j].ribbon[1], heads:makeBuf(arr[j].heads[0], true), color:arr[j].color, dash:arr[j].dash, flow:arr[j].flow});
    B.arcs.push(o);
  }
  for(i=0;i<C.fronts.length;i++){
    arr=C.fronts[i]; o=[];
    for(j=0;j<arr.length;j++) o.push({ribbon:makeBuf(arr[j].ribbon[0], true), ribbonN:arr[j].ribbon[1], kind:arr[j].kind});
    B.fronts.push(o);
  }
  state.buf=B;
  state.sceneRegions=C.sceneRegions;

  /* ── 해안 거리장 굽기: 육지를 2048×1024 로 래스터화 → 2단 가우시안 블러 (discovery-3d 와 동일한 방식) ── */
  var hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
  var IF=hdr?gl.RGBA16F:gl.RGBA8, TY=hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
  var CW=2048, CH=1024;
  var ca=[mkTarget(CW,CH,IF,TY), mkTarget(CW,CH,IF,TY), mkTarget(CW,CH,IF,TY), mkTarget(CW,CH,IF,TY)];
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.bindVertexArray(dynVAO);
  gl.bindFramebuffer(gl.FRAMEBUFFER, ca[0].f); gl.viewport(0,0,CW,CH);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
  use('flat2');
  gl.bindBuffer(gl.ARRAY_BUFFER, B.land2);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, C.landN);
  function blurInto(from, A, Bt, steps){
    use('blur'); var s=from;
    for(var k2=0;k2<steps.length;k2++){
      var r=steps[k2];
      gl.bindFramebuffer(gl.FRAMEBUFFER, Bt.f); tex('uX', s.t, 0); set('uD', [r/CW, 0]); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); tex('uX', Bt.t, 0); set('uD', [0, r/CH]); gl.drawArrays(gl.TRIANGLES, 0, 3); s=A;
    }
  }
  blurInto(ca[0], ca[1], ca[3], [1, 1.4, 2]);
  blurInto(ca[1], ca[2], ca[3], [2, 3, 4.5, 6]);
  /* 합치기: R = 좁은 필드(ca[1]), G = 넓은 필드(ca[2]) — discovery-3d 와 같은 순서 */
  gl.bindVertexArray(emptyVAO);
  gl.bindFramebuffer(gl.FRAMEBUFFER, ca[0].f);
  use('blur'); gl.colorMask(true,false,false,true); tex('uX', ca[1].t, 0); set('uD', [0,0]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.colorMask(false,true,false,false); tex('uX', ca[2].t, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.colorMask(true,true,true,true);
  coastTex=ca[0].t;
  for(i=1;i<4;i++){ try{ gl.deleteFramebuffer(ca[i].f); gl.deleteTexture(ca[i].t); }catch(e){} }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindVertexArray(null);
  gl.clearColor(0,0,0,1);

  /* ── 기복(relief) 텍스처 — discovery-geo 의 실측 지형 이미지를 꺼내 둔 assets/discovery-3d-embed/relief.webp ── */
  relTex=mkTex(1,1,gl.RGBA8,gl.UNSIGNED_BYTE);
  gl.bindTexture(gl.TEXTURE_2D, relTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,46,0]));
  RELK=0; RELB=[-180,-60,360,144];
  loadRelief();
  return true;
}
function loadRelief(){
  if(relImgLoading) return;
  relImgLoading=true;
  var img=new Image();
  img.onload=function(){
    try{
      if(!gl || !img||!img.width) return;
      var t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      var af=gl.getExtension('EXT_texture_filter_anisotropic');
      if(af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      relTex=t; RELK=1; RELB=[-180,-60,360,144];
      state.dirty=true;
    }catch(e){}
  };
  img.onerror=function(){ relImgLoading=false; };
  img.src='assets/discovery-3d-embed/relief.webp';
  state.hasReliefImg=img;
}

function makeBuf(arrOrView, isFloat){
  var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, isFloat?arrOrView:new Float32Array(arrOrView), gl.STATIC_DRAW);
  return b;
}
function ensureGL(){
  if(gl && !gl.isContextLost() && state.buf) return true;
  if(!state.can3d) return false;
  gl=null; state.buf=null; PR=null; coastTex=null; relTex=null; relImgLoading=false;
  try{
    if(!initGL()) return false;
    state.glDead=false;
    return true;
  }catch(e){
    try{ console.warn('[globe] init failed', e, GLSL_COMPILE_LOG); }catch(e2){}
    gl=null; state.buf=null; PR=null;
    return false;
  }
}

/* 팔레트 */
function parseColor(s){
  if(!s) return null; s=String(s).trim();
  if(s.charAt(0)==='#'){
    if(s.length===4) s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];
    var n=parseInt(s.slice(1),16); return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];
  }
  var m=s.match(/rgba?\(([^)]+)\)/);
  if(m){ var p=m[1].split(','); return [parseFloat(p[0])/255, parseFloat(p[1])/255, parseFloat(p[2])/255]; }
  return null;
}
function readPalette(){
  var cs=getComputedStyle(document.documentElement);
  var keys=['por','spa','ott','ott2','asia','silver','demarc','crop','germ','native','neutral','gold'];
  var pal={}; keys.forEach(function(k){ pal[k]=parseColor(cs.getPropertyValue('--'+k))||[1,1,1]; });
  state.pal=pal;
}

/* ═══ 4. 렌더 ═══ */
function bindLand2(buf){
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
function bindRib(buf){
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 28);
}
function bindArrow(buf){
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 44, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 44, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 44, 36);
}
var _E=null,_R=null,_U=null,_F=null,_S=null,_TAN=null,_TIME=0;
function camU(){
  set('uE',_E); set('uR',_R); set('uU',_U); set('uF',_F); set('uS',_S); set('uTan',_TAN); set('uT',_TIME); set('uGy',[0,1,0,0]);
}
function render(){
  if(!gl || !state.buf || !PR) return;
  var W=state.W, H=state.H; if(W<8||H<8) return;
  var dpr=state.dpr;
  var cw=Math.max(2,Math.round(W*dpr)), ch=Math.max(2,Math.round(H*dpr));
  if(canvasL.width!==cw||canvasL.height!==ch){ canvasL.width=cw; canvasL.height=ch; }
  mvFrame(); H=state.VH;
  gl.viewport(0,Math.round((state.H-state.oy-state.VH)*dpr),cw,Math.round(state.VH*dpr));
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
  var B=state.buf, PAL=state.pal||{};
  var aspect=W/H, dist=state.dist;
  var Tv=uvec(state.lon,state.lat);
  var E=[Tv[0]*dist, Tv[1]*dist, Tv[2]*dist];
  var F=[-Tv[0],-Tv[1],-Tv[2]];
  var R=[Math.cos(state.lon*RAD), 0, -Math.sin(state.lon*RAD)];
  var U=[R[1]*F[2]-R[2]*F[1], R[2]*F[0]-R[0]*F[2], R[0]*F[1]-R[1]*F[0]];
  var S=norm3([Tv[0]*.62 - R[0]*.80 + U[0]*.66, Tv[1]*.62 - R[1]*.80 + U[1]*.66, Tv[2]*.62 - R[2]*.80 + U[2]*.66]);
  _E=E; _R=R; _U=U; _F=F; _S=S; _TAN=[aspect/FT, 1/FT]; _TIME=state.time||0;
  var tsec=_TIME;
  var wpp=2*Math.max(0.05,dist-1)/(FT*Math.max(1,H));   /* 화면 1px 에 해당하는 구면 위 세계 길이 */
  state.wpp=wpp;
  var i=state.cur, rl=(CPU && CPU.sceneRegions[i])||[];

  gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);

  var DBG=state.dbg||{};
  /* 1) 하늘 + 바다 (레이마치 구체 · 해안 거리장 · 별) */
  if(!DBG.noSky){
  gl.bindVertexArray(emptyVAO);
  use('sky'); camU(); tex('uCoast', coastTex, 0); set('uLit',1); set('uGa',1); set('uSeaK',1.0); set('uPixH', Math.round(state.VH*dpr));
  var G=null; try{ var pn0=(SCENES[i]&&SCENES[i].pins&&SCENES[i].pins[0]); if(pn0&&pn0.ll) G=uvec(pn0.ll[0],pn0.ll[1]); }catch(e){}
  set('uG', G||Tv);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  gl.bindVertexArray(dynVAO); if(DBG.noAll){ gl.bindVertexArray(null); return; }
  /* 2) 대륙면 — discovery-3d land 셰이더 그대로 (기복 셰이딩 + 해안 어둡기 + 사막 톤) */
  if(!DBG.noLand){
  use('land'); camU(); tex('uRel', relTex, 0); tex('uCoast', coastTex, 1); set('uRB', RELB); set('uRK', RELK); set('uLit', 1);
  bindLand2(B.land2); gl.drawArrays(gl.TRIANGLES, 0, CPU.landN);
  }

  /* 3) 장면 영토 — 어두운 바탕색 → 밝은 색, 노이즈 무늬, 기복 셰이딩 */
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  use('terr'); camU(); tex('uRel', relTex, 0); set('uRB', RELB); set('uRK', RELK); set('uLit', 1);
  var ri, rr, rb, st;
  if(!DBG.noTerr) for(ri=0;ri<rl.length;ri++){
    rr=rl[ri]; st=REG_STATE[rr.key]; rb=B.regions[rr.name];
    if(!st || !rb || !rb.fillN) continue;
    set('uC0',[st.c0[0],st.c0[1],st.c0[2],st.alpha]);
    set('uC1',[st.c1[0],st.c1[1],st.c1[2],st.mix]);
    set('uC2',[st.mottle, st.hatch?1:0, 0, 0]);
    bindLand2(rb.fill2); gl.drawArrays(gl.TRIANGLES, 0, rb.fillN);
  }
  /* 3b) 국경 헤어라인 */
  use('rline'); camU();
  if(!DBG.noBorder) for(ri=0;ri<rl.length;ri++){
    rr=rl[ri]; st=REG_STATE[rr.key]; rb=B.regions[rr.name];
    if(!st || !rb) continue;
    var useDash=(rr.key==='ott2' && rb.border2N);
    var bn=useDash?rb.border2N:rb.borderN; if(!bn) continue;
    set('uWidth', st.bw*wpp); set('uPx', st.bw); set('uDash', 0);
    set('uC', st.line);
    bindRib(useDash?rb.border2:rb.border); gl.drawArrays(gl.TRIANGLES, 0, bn);
  }
  /* 4) 해안선 — discovery-3d 의 따뜻한 흙빛 헤어라인 */
  if(!DBG.noCoast){ set('uWidth', 1.15*wpp); set('uPx', 1.15); set('uDash', 0); set('uC', [.72,.64,.48,.62]);
  bindRib(B.coast); gl.drawArrays(gl.TRIANGLES, 0, B.coastN); }

  /* 5) 분계선(토르데시야스·사라고사·교황령) */
  var fArr=(B.fronts&&B.fronts[i])||[];
  for(var fi=0;fi<fArr.length;fi++){
    if(mv() && !frontOn(i,fi)) continue;
    var f=fArr[fi], fs=FRONT_STYLE[f.kind]||FRONT_STYLE.tor;
    var fc2=(fs.color==='white')?[.96,.96,.96]:((PAL[fs.color]||[1,.56,.78]).map(function(v){return Math.min(1, v*1.06+.03);}));
    set('uWidth', fs.w*wpp); set('uPx', fs.w); set('uDash', 0);
    set('uC', [fc2[0],fc2[1],fc2[2], fs.alpha]);
    bindRib(f.ribbon); gl.drawArrays(gl.TRIANGLES, 0, f.ribbonN);
  }

  /* 6) 항로 — discovery-3d lane(황금 코어+헤일로+흐르는 빛살) 가산 혼합 */
  var aArr=(B.arcs&&B.arcs[i])||[];
  if(aArr.length && !DBG.noArcs){
    gl.blendFunc(gl.ONE, gl.ONE);
    for(var ai=0;ai<aArr.length;ai++){
      var rvA=mv()?(state.rv[ai]||RV1):RV1; if(rvA.a<.01||rvA.h<.004) continue;
      var ar=aArr[ai], ac=(PAL[ar.color]||[.95,.77,.42]).slice();
      ac=[Math.min(1,ac[0]*1.05+.02), Math.min(1,ac[1]*1.05+.02), Math.min(1,ac[2]*1.05+.02)];
      use('lane'); camU();
      set('uC', [ac[0],ac[1],ac[2], rvA.a]); set('uHd', rvA.h>=1?2:rvA.h);
      set('uFlow', ar.flow||1); set('uSp', 0.16); set('uDash', 0);
      set('uWidth', (DBG.laneW||2.6)*wpp); set('uPx', 2.6);
      if(!DBG.noLane){ bindRib(ar.ribbon); gl.drawArrays(gl.TRIANGLES, 0, ar.ribbonN); }
      if(!DBG.noArrow && rvA.h>.985){ use('arrow'); camU();
      set('uC', [ac[0],ac[1],ac[2], rvA.a]); set('uWidth', (DBG.arrowW||1.55)*wpp);
      bindArrow(ar.heads); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    }
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  gl.bindVertexArray(null);
}

/* ═══ 5. DOM 오버레이 (핀·라벨·충돌 회피) ═══ */
function currentSelId(){
  var s=document.querySelector('#pins .pin.sel'); return s?s.getAttribute('data-id'):null;
}
function pinWord(){ try{ return (ROME.ui && ROME.ui('pinWord')) || T('pin'); }catch(e){ return T('pin'); } }
function pickPin(id){
  state.selId=id; syncSelClasses();
  var el=document.querySelector('#pins .pin[data-id="'+id+'"]');
  if(el){
    try{ el.dispatchEvent(new MouseEvent('click',{bubbles:true, cancelable:true, view:window})); }catch(e){}
  }
  state.dirty=true;
}
function syncSelClasses(){
  state.pins.forEach(function(it){
    var on=(it.id===state.selId);
    it.dot.classList.toggle('sel', on);
    it.el.classList.toggle('sel', on);
  });
}
function computeObstacles(){
  var mb=mapbox.getBoundingClientRect(), arr=[];
  function add(el, pad){
    if(!el) return;
    var cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') return;
    var r=el.getBoundingClientRect(); if(r.width<2||r.height<2) return;
    var x=r.left-mb.left-1, y=r.top-mb.top-1;
    if(x+r.width<0||y+r.height<0||x>state.W||y>state.H) return;
    arr.push({x:x-pad, y:y-pad, w:r.width+pad*2, h:r.height+pad*2});
  }
  add(swEl, 5);
  add(document.getElementById('legend'), 4);
  add(mapbox.querySelector('.wm'), 3);
  add(mapbox.querySelector('.eraTag'), 4);
  /* 최신 정본 통합: 지도 위에 떠 있는 공통 UX(#gvCap 자막 바·하단 토글 알약·연표 패널·단어집 패널)도 라벨이 피하도록 장애물에 넣는다 */
  add(document.getElementById('gvCap'), 3);
  add(document.getElementById('tgPill'), 3);
  add(document.getElementById('timelinePanel'), 3);
  add(document.getElementById('vocPanel'), 4);
  add(document.getElementById('zoomGauge'), 3);
  state.obstacles=arr;
}
function buildOverlay(i){
  if(!overlay) return;
  overlay.innerHTML='';
  while(linksSvg.firstChild) linksSvg.removeChild(linksSvg.firstChild);
  state.pins=[]; state.labels=[];
  var S0=SCENES[i]||{};
  var M=(ROME.scene?ROME.scene(i):S0)||S0;
  var pw=pinWord();
  (M.pins||[]).forEach(function(pn){
    var dot=document.createElement('button');
    dot.type='button'; dot.className='gpin'; dot.setAttribute('data-id',pn.id);
    dot.style.setProperty('--fc','var(--'+pn.color+')');
    dot.style.setProperty('--fct','var(--'+pn.color+'-t)');
    var b=document.createElement('b'); b.textContent=String(pn.n); dot.appendChild(b);
    dot.setAttribute('aria-label', pn.n+' '+pw+' — '+pn.short);
    dot.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); pickPin(pn.id); });
    overlay.appendChild(dot);
    var el=document.createElement('button');
    el.type='button'; el.className='gpin-lbl'; el.tabIndex=-1; el.setAttribute('aria-hidden','true'); el.textContent=pn.short;
    el.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); pickPin(pn.id); });
    overlay.appendChild(el);
    var line=document.createElementNS(NS,'line'); line.setAttribute('class','glead'); line.style.display='none'; linksSvg.appendChild(line);
    state.pins.push({id:pn.id, n:pn.n, ll:pn.ll, ldx:pn.ldx||0, ldy:pn.ldy||0, la:pn.la||'middle', dot:dot, el:el, line:line, w:0, h:0, vis:false, sx:0, sy:0});
  });
  /* 항로 라벨 */
  var ag=document.querySelector('#arrows .arrows[data-scene="'+i+'"]');
  (S0.arrows||[]).forEach(function(a, ai){
    if(!a.label) return;
    var txt=a.label;
    if(ag){ var grp=ag.querySelectorAll('.arwgrp')[ai]; if(grp){ var t=grp.querySelector('.albl'); if(t) txt=t.textContent; } }
    var el=document.createElement('div'); el.className='galbl'; el.textContent=txt;
    el.style.color='var(--'+a.color+'-t)';
    overlay.appendChild(el);
    state.labels.push({kind:'albl', el:el, ll:[a.lx,a.ly], anchor:a.la||'middle', text:txt, base:15, w:0, h:0});
  });
  /* 분계선 라벨 */
  var fg=document.querySelector('#fronts .fronts[data-scene="'+i+'"]');
  var flbls=fg?Array.prototype.slice.call(fg.querySelectorAll('.flbl')):[];
  var fi=0;
  (S0.fronts||[]).forEach(function(f){
    if(!f.label) return;
    var txt=flbls[fi]?flbls[fi].textContent:f.label; fi++;
    var el=document.createElement('div'); el.className='gflbl'; el.textContent=txt; overlay.appendChild(el);
    state.labels.push({kind:'flbl', el:el, ll:[f.lx,f.ly], anchor:f.la||'middle', text:txt, base:15, w:0, h:0});
  });
  /* 국가·지역 라벨 — 2D SVG 라벨 레이어의 배치를 그대로 읽어 좌표(lon/lat)로 환산 */
  var k=parseFloat(svgMap.style.getPropertyValue('--k'))||1;
  (M.labels||[]).forEach(function(key){
    var tl=document.querySelector('#labs .tlab[data-key="'+key+'"]');
    if(!tl) return;
    var sp=tl.children; if(!sp||!sp.length) return;
    var x=parseFloat(sp[0].getAttribute('x')), y=parseFloat(sp[0].getAttribute('y'));
    if(isNaN(x)||isNaN(y)) return;
    var size=parseFloat(tl.getAttribute('data-fs'))||14;
    var n=sp.length, lh=size*1.35*k*1.12, off=size*1.35*k*0.35;
    var py=y-off+((n-1)/2)*lh;
    var txt='';
    for(var q=0;q<n;q++){ if(q) txt+='\n'; txt+=sp[q].textContent; }
    if(!txt.trim()) return;
    var el=document.createElement('div'); el.className='glab'; el.textContent=txt;
    overlay.appendChild(el);
    state.labels.push({kind:'lab', el:el, ll:[x/3-150, 62-py/3], anchor:'middle', text:txt, base:size, w:0, h:0});
  });
  /* 바다 이름 */
  var seals=document.querySelectorAll('#map .sealabs .sealab');
  Array.prototype.forEach.call(seals, function(t){
    var x=parseFloat(t.getAttribute('x')), y=parseFloat(t.getAttribute('y'));
    var size=parseFloat(t.getAttribute('data-size'))||11;
    var txt=(t.textContent||'').trim(); if(!txt||isNaN(x)||isNaN(y)) return;
    var el=document.createElement('div'); el.className='gsealab'; el.textContent=txt;
    overlay.appendChild(el);
    state.labels.push({kind:'seal', el:el, ll:[x/3-150, 62-y/3], anchor:'middle', text:txt, base:size, w:0, h:0});
  });
  state.labels.sort(function(a,b){
    var pa=a.kind==='seal'?3:(a.kind==='lab'?2:1), pb=b.kind==='seal'?3:(b.kind==='lab'?2:1);
    if(pa!==pb) return pa-pb;
    return b.base-a.base;
  });
  if(mv()) mvPinSetup(M);
  state.selId=currentSelId();
  layoutOverlay();
  syncSelClasses();
}
function layoutOverlay(){
  var W=state.W, H=state.H; if(W<8||H<8) return;
  var sc=W/818;
  var S0=SCENES[state.cur]||{}; var vbw=(S0.vb&&S0.vb[2])||960;
  var zb=clamp(1+0.12*(960/vbw-1),1,1.3);
  var dotD=Math.round(clamp(18, 23*Math.sqrt(sc)+2.5, 26));
  var pinFont=Math.max(10.5, Math.min(18.5, 17*Math.pow(sc,0.62)*zb));
  var alblFont=Math.max(10, Math.min(16.5, 15*Math.pow(sc,0.62)));
  var offScale=Math.max(0.45, W/960*1.25)*zb;
  if(mv()){ mvLayoutOverlay(); return; }
  state.dotD=dotD; state.dotR=dotD/2; state.pinFont=pinFont; state.offScale=offScale;
  state.pins.forEach(function(it){
    it.dot.style.setProperty('--d', dotD+'px');
    it.dot.style.setProperty('--dn', Math.round(dotD*0.56)+'px');
    it.el.style.fontSize=pinFont.toFixed(1)+'px';
    it.el.style.display='block';
    it.w=it.el.offsetWidth+4; it.h=it.el.offsetHeight+2;
  });
  state.labels.forEach(function(it){
    var fs;
    if(it.kind==='lab') fs=Math.max(10, Math.min(30, it.base*1.35*(W/960)*1.05));
    else if(it.kind==='seal') fs=Math.max(8, Math.min(16, it.base*1.2*(W/960)));
    else fs=alblFont;
    it.el.style.fontSize=fs.toFixed(1)+'px';
    it.el.style.display='block';
    it.w=it.el.offsetWidth+4; it.h=it.el.offsetHeight+2;
  });
  computeObstacles();
  state.overlayDirty=true;
}
var _placed=[];
function updateOverlay(){
  if(state.mode!=='3d') return;
  if(mv()){ mvUpdateOverlay(); return; }
  var W=state.W, H=state.H; if(W<8||H<8) return;
  var dist=state.dist;
  var a=-(state.lon*RAD), b=state.lat*RAD, ca=Math.cos(a), sa=Math.sin(a), cb=Math.cos(b), sb=Math.sin(b);
  var aspect=W/H, limb=1/dist;
  function pr(lon,lat){
    var u=uvec(lon,lat); var x=u[0],y=u[1],z=u[2];
    var x1=ca*x+sa*z, z1=-sa*x+ca*z;
    var y2=cb*y-sb*z1, z2=sb*y+cb*z1;
    var w=dist-z2;
    return {nx:(FT/aspect)*x1/w, ny:FT*y2/w, z2:z2, front:z2>limb+0.03 && w>0.05};
  }
  var placed=_placed; placed.length=0;
  var obs=state.obstacles||[];
  function inter(r,q){ return !(r.x+r.w<=q.x||q.x+q.w<=r.x||r.y+r.h<=q.y||q.y+q.h<=r.y); }
  function blocked(r){ for(var q=0;q<obs.length;q++){ if(inter(r,obs[q])) return true; } for(var p=0;p<placed.length;p++){ if(inter(r,placed[p])) return true; } return false; }
  function inside(r){ return r.x>=1 && r.y>=1 && r.x+r.w<=W-1 && r.y+r.h<=H-1; }
  function show(el,on){ var d=on?'block':'none'; if(el.style.display!==d) el.style.display=d; }
  var dotR=state.dotR||12;
  /* 1) 핀 도트 */
  state.pins.forEach(function(it){
    var p=pr(it.ll[0], it.ll[1]);
    var sx=(p.nx*0.5+0.5)*W, sy=(0.5-p.ny*0.5)*H;
    var vis=p.front && sx>-dotR && sx<W+dotR && sy>-dotR && sy<H+dotR;
    it.vis=vis; it.sx=sx; it.sy=sy;
    if(vis){
      show(it.dot,true);
      it.dot.style.transform='translate3d('+Math.round(sx-dotR)+'px,'+Math.round(sy-dotR)+'px,0)';
      placed.push({x:sx-dotR-1,y:sy-dotR-1,w:2*dotR+2,h:2*dotR+2});
    } else {
      show(it.dot,false); show(it.el,false);
      if(it.line) it.line.style.display='none';
    }
  });
  /* 2) 핀 라벨 (충돌 시 4방향 재배치 → 그래도 안 되면 라벨만 숨김) */
  state.pins.forEach(function(it){
    if(!it.vis || !it.w){ if(it.line) it.line.style.display='none'; if(it.vis) show(it.el,false); return; }
    var off=state.offScale, ox=it.ldx*off, oy=it.ldy*off;
    var la=it.la, flip=(la==='start')?'end':((la==='end')?'start':'middle');
    var cand=[[ox,oy,la],[-ox,oy,flip],[ox,-oy,la],[-ox,-oy,flip],[0,-(it.h/2+dotR+7),'middle'],[0,(it.h/2+dotR+7),'middle']];
    var ok=false, bx=0, by=0, ax=0, ay=0;
    for(var c=0;c<cand.length;c++){
      var dx=cand[c][0], dy=cand[c][1], an=cand[c][2];
      ax=it.sx+dx; ay=it.sy+dy;
      bx=(an==='start')?ax:((an==='end')?ax-it.w:ax-it.w/2);
      by=ay-it.h/2;
      var r={x:bx+1.5,y:by+1.5,w:it.w-3,h:it.h-3};
      if(!inside(r)||blocked(r)) continue;
      placed.push({x:bx+0.5,y:by+0.5,w:it.w-1,h:it.h-1});
      ok=true; break;
    }
    if(ok){
      show(it.el,true);
      it.el.style.transform='translate3d('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px,0)';
      if(it.line){
        it.line.style.display=''; it.line.setAttribute('x1',it.sx.toFixed(1)); it.line.setAttribute('y1',it.sy.toFixed(1));
        it.line.setAttribute('x2',ax.toFixed(1)); it.line.setAttribute('y2',ay.toFixed(1));
      }
    } else {
      show(it.el,false);
      if(it.line) it.line.style.display='none';
    }
  });
  /* 3) 나머지 라벨 */
  state.labels.forEach(function(it){
    var p=pr(it.ll[0], it.ll[1]);
    if(!p.front || !it.w){ show(it.el,false); return; }
    var sx=(p.nx*0.5+0.5)*W, sy=(0.5-p.ny*0.5)*H;
    var an=it.anchor;
    var bx=(an==='start')?sx:((an==='end')?sx-it.w:sx-it.w/2);
    var by=sy-it.h/2;
    var r={x:bx+1.5,y:by+1.5,w:it.w-3,h:it.h-3};
    if(!inside(r)||blocked(r)){ show(it.el,false); return; }
    placed.push(r);
    show(it.el,true);
    it.el.style.transform='translate3d('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px,0)';
  });
}

/* ═══ 6. 카메라·장면 포커스 ═══ */
function sceneTarget(i){
  var S=SCENES[i]||{}; var vb=S.vb||[0,0,960,360];
  var lon=(vb[0]+vb[2]/2)/3-150, lat=62-(vb[1]+vb[3]/2)/3;
  lat=clamp(lat,-72,72);
  /* 전 세계 뷰(장면 4·6·7·8)는 한 화면에 반구만 보이므로, 핀을 가장 많이 담는 경도를 중심으로 잡는다 */
  if(vb[2]>=900 && S.pins && S.pins.length){
    var best=lon, bestCnt=-1, bestTie=1e9, cth=Math.cos(68*RAD);
    for(var cc=-180; cc<180; cc+=2){
      var cnt2=0;
      for(var k=0;k<S.pins.length;k++){
        var ua=uvec(cc,lat), ub=uvec(S.pins[k].ll[0], S.pins[k].ll[1]);
        if(ua[0]*ub[0]+ua[1]*ub[1]+ua[2]*ub[2] > cth) cnt2++;
      }
      var tie=Math.abs(cc-lon);
      if(cnt2>bestCnt || (cnt2===bestCnt && tie<bestTie)){ bestCnt=cnt2; best=cc; bestTie=tie; }
    }
    lon=best;
  }
  var aspect=(state.W&&state.H)?(state.W/state.H):1.636;
  var hv=Math.min(89, vb[3]/6);
  var hh=Math.min(89, (vb[2]/6)*Math.max(0.05, Math.cos(lat*RAD)));
  var dv=Math.cos(hv*RAD)+FT*Math.sin(hv*RAD);
  var dh=Math.cos(hh*RAD)+(FT/aspect)*Math.sin(hh*RAD);
  var dist;
  if(hv>=70) dist=4.4;
  else dist=clamp(Math.max(dv,dh)*1.05, 1.55, 4.4);
  return {lon:lon, lat:lat, dist:dist};
}
function focusScene(i, instant){
  if(mv()){ mvFocus(i, instant); return; }
  /* [2026-12-29b] 장면 비행 시작 시 관성 즉시 취소 */
  state.inertia=false; state.vlon=0; state.vlat=0; state.lastInT=0;
  var t=sceneTarget(i), tl=t.lon;
  while(tl-state.lon>180) tl-=360;
  while(tl-state.lon<-180) tl+=360;
  state.tlon=tl; state.tlat=t.lat; state.tdist=t.dist;
  if(instant){ state.lon=tl; state.lat=t.lat; state.dist=t.dist; }
  state.dirty=true;
}

/* ═══ 7. 입력 (마우스 드래그·휠 / 터치 1손가락 회전·2손가락 핀치) ═══ */
function attachCanvas(){
  /* 리스너는 레이어(#globeLayer)에 부착 — 핀 버튼 위에서도 드래그가 되고, 움직임 없는 탭은 핀 클릭으로 전달된다 */
  var st={drag:false, id:null, x:0, y:0, dx0:0, dy0:0, moved:false, onBtn:false, pts:{}, pinch:null, lastT:0};
  function cnt(){ var n=0; for(var k in st.pts) n++; return n; }
  function pinchInfo(){ var xs=[],ys=[]; for(var k in st.pts){ xs.push(st.pts[k].x); ys.push(st.pts[k].y); } return {d:Math.hypot(xs[0]-xs[1], ys[0]-ys[1])}; }
  layer.addEventListener('pointerdown', function(e){
    if(state.mode!=='3d') return;
    if(mv()) mvUser();
    if(e.pointerType==='mouse' && e.button!==0) return;
    /* [2026-12-29b] 새 터치/마우스가 닿으면 진행 중인 관성을 즉시 멈춘다 */
    state.inertia=false; state.vlon=0; state.vlat=0; state.lastInT=0;
    st.lastT=0;
    st.pts[e.pointerId]={x:e.clientX,y:e.clientY};
    var n=cnt();
    if(n===1){
      st.drag=true; st.id=e.pointerId; st.x=e.clientX; st.y=e.clientY; st.dx0=e.clientX; st.dy0=e.clientY;
      st.moved=false; st.onBtn=!!(e.target && e.target.closest && e.target.closest('.gpin'));
      st.pinch=null; canvasL.classList.add('dragging');
      if(!st.onBtn){ try{ layer.setPointerCapture(e.pointerId); }catch(err){} if(e.cancelable) e.preventDefault(); }
    } else {
      st.drag=false; st.onBtn=false; st.moved=false; st.pinch=pinchInfo(); st.pinch.d0=state.tdist;
      try{ layer.setPointerCapture(e.pointerId); }catch(err){}
      if(e.cancelable) e.preventDefault();
    }
  });
  layer.addEventListener('pointermove', function(e){
    if(state.mode!=='3d') return;
    if(!st.pts[e.pointerId]) return;
    st.pts[e.pointerId]={x:e.clientX,y:e.clientY};
    var n=cnt();
    if(n>=2){
      var pi=pinchInfo();
      if(st.pinch && pi.d>1){ state.tdist=clamp(st.pinch.d0*st.pinch.d/pi.d, 1.35, 9); state.dirty=true; state.animUntil=((window.performance&&performance.now)?performance.now():Date.now())+4000; }
      if(e.cancelable) e.preventDefault();
      return;
    }
    if(st.drag && st.id===e.pointerId){
      if(!st.moved){
        if(Math.hypot(e.clientX-st.dx0, e.clientY-st.dy0) < 6) return;
        st.moved=true;
        try{ layer.setPointerCapture(e.pointerId); }catch(err){}
      }
      var sdx=e.clientX-st.x, sdy=e.clientY-st.y; st.x=e.clientX; st.y=e.clientY;
      if(sdx||sdy){
        /* [2026-12-29b] 가로 전체화면 CSS 90° 회전(#landWrap) 안에서는 화면 델타 → 논리 델타로 변환 */
        var landRot=root.classList.contains('ux-land');
        var dx=landRot?sdy:sdx, dy=landRot?-sdx:sdy;
        /* [2026-12-29b] 감도 상향(기존 30/H × 2.2) + 확대(dist 감소) 시 과회전 방지 비례 보정 */
        var degPerPx=(FOV/RAD)/Math.max(1,state.H)*state.dragGain*(state.dist/state.refDist);
        state.lastDegPerPx=degPerPx;
        state.lon-=dx*degPerPx; state.tlon=state.lon;
        state.lat=clamp(state.lat+dy*degPerPx,-85,85); state.tlat=state.lat;
        /* 관성용 속도(deg/s) — 최근 몇 프레임 이동 평균 */
        var nowT=((window.performance&&performance.now)?performance.now():Date.now());
        var dtm=st.lastT?Math.max(8,nowT-st.lastT):16; st.lastT=nowT;
        state.vlon=state.vlon*0.55+((-dx*degPerPx)/(dtm/1000))*0.45;
        state.vlat=state.vlat*0.55+((dy*degPerPx)/(dtm/1000))*0.45;
        state.dirty=true; state.animUntil=nowT+4000;
      }
      if(e.cancelable) e.preventDefault();
    }
  });
  function up(e){
    if(!st.pts[e.pointerId]) return;
    delete st.pts[e.pointerId];
    try{ layer.releasePointerCapture(e.pointerId); }catch(err){}
    var n=cnt();
    if(n===1){ for(var k in st.pts){ st.id=+k; st.x=st.pts[k].x; st.y=st.pts[k].y; st.dx0=st.x; st.dy0=st.y; } st.drag=true; st.pinch=null; st.lastT=0; state.inertia=false; state.vlon=0; state.vlat=0; }
    else if(n===0){
      var wasDrag=st.drag, wasMoved=st.moved;
      st.drag=false; st.id=null; st.pinch=null; st.onBtn=false; st.moved=false; st.lastT=0; canvasL.classList.remove('dragging');
      /* [2026-12-29b] 손을 뗀 순간의 속도로 관성 시작 (reduced-motion 이면 즉시 정지) */
      if(wasDrag && wasMoved && !state.reduce && Math.hypot(state.vlon,state.vlat)>12){
        state.inertia=true; state.lastInT=0;
        state.animUntil=((window.performance&&performance.now)?performance.now():Date.now())+3000;
      } else { state.inertia=false; state.vlon=0; state.vlat=0; }
    }
    else { st.pinch=pinchInfo(); st.pinch.d0=state.tdist; state.inertia=false; state.vlon=0; state.vlat=0; }
  }
  layer.addEventListener('pointerup', up);
  layer.addEventListener('pointercancel', up);
  layer.addEventListener('wheel', function(e){
    if(state.mode!=='3d') return;
    e.preventDefault(); if(mv()) mvUser();
    var dy=(e.deltaMode===1)?e.deltaY*16:e.deltaY;
    /* [2026-12-29b] 휠 줌을 조금 더 시원하게 (0.0011 → 0.0018) — min/max dist 는 그대로 */
    state.tdist=clamp(state.tdist*Math.exp(dy*0.0018), 1.35, 9);
    state.dirty=true; state.animUntil=((window.performance&&performance.now)?performance.now():Date.now())+4000;
  }, {passive:false});
  attachLost(canvasL);
}
function attachLost(c){
  if(!c) return;
  c.addEventListener('webglcontextlost', function(ev){
    ev.preventDefault();
    if(state.mode==='3d') failSafe('lost');
    else { state.glDead=true; gl=null; state.buf=null; renewCanvas(); }
  }, false);
}
function renewCanvas(){
  var nc=document.createElement('canvas');
  nc.id='globeCanvas'; nc.setAttribute('role','img'); nc.setAttribute('aria-label',T('canvasAria'));
  nc.style.cssText='';
  if(canvasL && canvasL.parentNode){ canvasL.parentNode.replaceChild(nc, canvasL); }
  canvasL=nc; canvas=nc; state.glDead=false;
  attachLost(nc);
}


/* ═══ 8. 루프 ═══ */
function frame(ts){
  if(state.mode!=='3d'){ state.running=false; return; }
  state.raf=requestAnimationFrame(frame);
  var dt=state.lastT?Math.min(60, ts-state.lastT):16; state.lastT=ts;
  var k=1-Math.exp(-dt/(mv()?state.camTau:120));
  if(mv()) stepRoutes(dt);
  var dlon=state.tlon-state.lon, dlat=state.tlat-state.lat, dd=state.tdist-state.dist;
  if(Math.abs(dlon)>0.015||Math.abs(dlat)>0.015||Math.abs(dd)>0.0004){
    state.lon+=dlon*k; state.lat+=dlat*k; state.dist+=dd*k; state.dirty=true;
  }
  /* 박물관 지구본의 숨결 — 항로 혜성·바다 윤슬·별 반짝임. 진입/조작 직후 6초는 20fps, 그 뒤엔 1.5초에 한 장(배터리·발열 배려).
     prefers-reduced-motion 이면 정지 화면(uT 고정). */
  if(!state.reduce){
    var nowMs=(window.performance&&performance.now)?performance.now():ts;
    var busy=nowMs < (state.animUntil||0);
    var Q=qual(), gap=busy?Q.busy:Q.idle;
    if(gap && ts - (state.lastAnim||0) >= gap){
      state.lastAnim=ts; state.time=ts/1000; state.dirty=true;
    }
  }
  /* [2026-12-29b] 관성 — 지수 감쇠 exp(-dt*4.5) 로 부드럽게 감속, 극점 lat 클램프 유지 */
  if(state.inertia && !state.reduce){
    var nowIn=(window.performance&&performance.now)?performance.now():ts;
    var dti=state.lastInT?Math.min(64, Math.max(4, ts-state.lastInT)):16; state.lastInT=ts;
    state.lon+=state.vlon*dti/1000;
    state.lat=clamp(state.lat+state.vlat*dti/1000,-85,85);
    state.tlon=state.lon; state.tlat=state.lat;
    var dec=Math.exp(-dti/1000*4.5);
    state.vlon*=dec; state.vlat*=dec;
    state.dirty=true;
    if(Math.hypot(state.vlon,state.vlat)<2.5){ state.inertia=false; state.vlon=0; state.vlat=0; state.lastInT=0; }
  }
  if(state.overlayDirty){ state.overlayDirty=false; state.dirty=true; }
  if(state.dirty){
    state.dirty=false;
    try{
      var t0=(window.performance&&performance.now)?performance.now():0;
      render(); updateOverlay();
      if(t0){ var ms=performance.now()-t0; state.lastRenderMs=ms; state.maxRenderMs=Math.max(state.maxRenderMs||0, ms); state.renderCount=(state.renderCount||0)+1; }
    }catch(e){ failSafe('error', e); }
  }
  shipFrame(ts);   /* [2026-12-29] 황금 범선·항적·비컨 (2D 오버레이, 30fps 스로틀) */
}
function startLoop(){
  if(state.running) return;
  state.running=true; state.lastT=0; state.dirty=true;
  state.raf=requestAnimationFrame(frame);
}
function stopLoop(){ state.running=false; if(state.raf) cancelAnimationFrame(state.raf); state.raf=0; }

/* ═══ 9. 상태·표시·모드 전환 ═══ */
var statusTimer=0;
function showStatus(msg, ms){
  if(!statusEl) return;
  statusEl.textContent=msg; statusEl.classList.add('on');
  clearTimeout(statusTimer);
  if(ms) statusTimer=setTimeout(function(){ statusEl.classList.remove('on'); }, ms);
}
function syncButtons(){
  var m3=(state.mode==='3d');
  btn2d.classList.toggle('on', !m3); btn3d.classList.toggle('on', m3);
  btn2d.setAttribute('aria-pressed', m3?'false':'true');
  btn3d.setAttribute('aria-pressed', m3?'true':'false');
  if(!state.can3d){ btn3d.classList.add('dis'); btn3d.setAttribute('aria-disabled','true'); }
  else { btn3d.classList.remove('dis'); btn3d.removeAttribute('aria-disabled'); }
}
function resizeCanvas(){
  var W=mapbox.clientWidth||0, H=mapbox.clientHeight||0;
  /* [2026-12-29b] landWrap→stage-col 이동·전체화면 전환 중 순간적으로 0 크기가 측정되면 무시 (상태가 0으로 바뀌는 것 방지) */
  if((W<8 || H<8) && state.W>=8 && state.H>=8) return false;
  var dpr=Math.min(window.devicePixelRatio||1, qual().cap);
  if(W===state.W && H===state.H && dpr===state.dpr) return false;
  state.W=W; state.H=H; state.dpr=dpr;
  /* [2026-12-29] 캔버스 버퍼(width/height) 초기화는 render() 안에서 곧바로 이어 그린다 —
     여기서 먼저 지워 버리면 다음 rAF 까지 빈(어두운) 캔버스 프레임이 보여 지도가 깜빡인다 (실기기 영상 36415) */
  state.overlayDirty=true;
  state.shipDirty=true; state.shipKey=''; state.shipT0=0;
  return true;
}
/* [2026-12-29] 리사이즈 직후 같은 태스크에서 즉시 다시 그린다 — 빈 캔버스 프레임 0 (깜빡임 차단) */
function paintNow(){
  if(state.mode!=='3d' || !gl || !state.buf) return false;
  try{
    state.dirty=false; state.overlayDirty=false;
    render(); updateOverlay();
    shipPaintNow();
    return true;
  }catch(e){ failSafe('error', e); return false; }
}
function failSafe(kind, err){
  state.fallbackCount++;
  state.fallbackReason=kind;
  state.glDead=true;
  if(kind==='error'){ try{ console.warn('[globe] render error', err); }catch(e){} }
  gl=null; state.buf=null;
  stopLoop();
  if(state.mode==='3d'){
    state.mode='2d';
    root.classList.remove('globe-on');
    syncButtons();
    showStatus(T('lost'), 9000);
    renewCanvas();
  }
}
function setMode(m, user){
  if(m!=='3d') m='2d';
  if(m==='3d'){
    if(!state.can3d){ showStatus(T('noGL'), 5000); return; }
    if(!ensureGL()){
      state.can3d=false;
      m='2d';
      showStatus(state.fallbackReason==='lost'?T('retryFail'):T('noGL'), 7000);
    }
  }
  state.mode=m;
  state.inertia=false; state.vlon=0; state.vlat=0; state.lastInT=0;
  root.classList.toggle('globe-on', m==='3d');
  syncButtons();
  if(m==='3d'){
    resizeCanvas();
    state.cur=ROME.cur();
    state.sceneRegions=(CPU&&CPU.sceneRegions)||[];
    focusScene(state.cur, true);
    buildOverlay(state.cur);
    shipBuild(state.cur);
    state.animUntil=((window.performance&&performance.now)?performance.now():Date.now())+6000;
    state.lastAnim=0;
    startLoop();
    paintNow(); /* [2026-12-29] 3D 진입 직후 첫 프레임 즉시 렌더 — 빈 프레임 방지 */
    if(user && statusEl){ clearTimeout(statusTimer); statusEl.classList.remove('on'); }
    if(user && state.fallbackCount>0 && state.fallbackReason==='lost'){ state.fallbackReason=''; }
  } else {
    stopLoop();
    state.lastT=0;
    state.shipKey=''; state.shipT0=0;
  }
  if(user){ try{ localStorage.setItem(LS_MODE, m); }catch(e){} }
  updateAria();
}
function updateAria(){
  swEl.setAttribute('aria-label', T('swAria'));
  btn2d.setAttribute('aria-label', '2D — '+T('swAria'));
  btn3d.setAttribute('aria-label', '3D WebGL — '+T('swAria'));
  if(canvasL) canvasL.setAttribute('aria-label', T('canvasAria'));
}

/* ═══ 10. 환경 감지·기본값·초기화 ═══ */
function envInfo(){
  var ua=navigator.userAgent||'';
  var inApp=/KAKAOTALK|KAKAO|NAVER\(inapp|NAVER\s*inapp|DaumApps|Instagram|FBAN|FBAV|Line\/|MicroMessenger|WebView|; wv\)|Whale\/|inapp/i.test(ua);
  var mobile=/Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile|Mobi/i.test(ua) || !!(navigator.userAgentData && navigator.userAgentData.mobile);
  if(/Macintosh/.test(ua) && navigator.maxTouchPoints>1) mobile=true;
  try{ if(window.matchMedia && matchMedia('(pointer:coarse)').matches && !window.matchMedia('(pointer:fine)').matches) mobile=true; }catch(e){}
  return {mobile:mobile, inApp:inApp};
}
function boot(){
  readPalette();
  try{ state.reduce=!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ state.reduce=false; }
  state.can3d=detectWebGL();
  var saved=null; try{ saved=localStorage.getItem(LS_MODE); }catch(e){}
  var env=envInfo();
  var pref=(saved==='3d'||saved==='2d')?saved:((env.inApp||(env.mobile&&!mv()))?'2d':'3d');
  state.savedMode=saved; state.env=env;
  if(!state.can3d && pref==='3d'){ state.fallbackReason='nogl'; }
  setMode((pref==='3d'&&state.can3d)?'3d':'2d', false);
  if(!state.can3d) showStatus(T('noGL'), 9000);

  btn2d.addEventListener('click', function(){ if(state.mode!=='2d') setMode('2d', true); else { try{ localStorage.setItem(LS_MODE,'2d'); }catch(e){} } });
  btn3d.addEventListener('click', function(){ if(state.mode!=='3d') setMode('3d', true); else { try{ localStorage.setItem(LS_MODE,'3d'); }catch(e){} } });

  attachCanvas();

  document.addEventListener('exp:scene', function(ev){
    var i=(ev.detail&&typeof ev.detail.i==='number')?ev.detail.i:ROME.cur();
    state.cur=i;
    if(state.mode==='3d'){ focusScene(i, false); buildOverlay(i); shipBuild(i); state.dirty=true; state.animUntil=((window.performance&&performance.now)?performance.now():Date.now())+6000; }
  });
  /* SVG 라벨·핀 텍스트(언어 전환 등)가 바뀌면 오버레이 재구성 */
  var tObs=0;
  function onSvgChange(){
    if(state.mode!=='3d') return;
    clearTimeout(tObs);
    tObs=setTimeout(function(){ if(state.mode!=='3d') return; buildOverlay(ROME.cur()); state.dirty=true; }, 30);
  }
  if(window.MutationObserver){
    try{
      var mo=new MutationObserver(onSvgChange);
      ['labs','pins','arrows','fronts'].forEach(function(id){ var g=document.getElementById(id); if(g) mo.observe(g,{attributes:true, childList:true, characterData:true, subtree:true}); });
      var sl=document.querySelector('#map .sealabs'); if(sl) mo.observe(sl,{attributes:true, childList:true, characterData:true, subtree:true});
      var selMo=new MutationObserver(function(){ if(state.mode!=='3d') return; var s=currentSelId(); if(s!==state.selId){ state.selId=s; syncSelClasses(); state.dirty=true; } });
      var pinsG=document.getElementById('pins'); if(pinsG) selMo.observe(pinsG,{attributes:true, attributeFilter:['class'], subtree:true});
      new MutationObserver(function(){ updateAria(); if(state.mode==='3d'){ buildOverlay(ROME.cur()); state.dirty=true; } }).observe(root,{attributes:true, attributeFilter:['lang']});
    }catch(e){}
  }
  function onResize(){
    var changed=resizeCanvas();
    if(state.mode!=='3d') return;
    if(!changed) return;                       /* 같은 크기 — 중복 렌더 없음 */
    layoutOverlay();
    state.dirty=true;
    paintNow();                                /* [2026-12-29] 같은 태스크에서 즉시 재렌더 — 지도 깜빡임 0 */
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function(){ setTimeout(onResize,150); });
  if(window.ResizeObserver){ try{ new ResizeObserver(onResize).observe(mapbox); }catch(e){} }
  /* [2026-12-29b] 전체화면·가로 회전(ux-fs/ux-land/ux-lland) 전환 직후 캔버스·범선 오버레이·핀/라벨을 즉시 재투영 */
  function refresh3d(){
    if(state.mode!=='3d') return;
    try{ resizeCanvas(); }catch(e){}
    try{ layoutOverlay(); }catch(e){}
    state.dirty=true; state.overlayDirty=true;
    try{ paintNow(); }catch(e){}
    try{ state.shipKey=''; shipPaintNow(); }catch(e){}
  }
  var prevCls=(root.classList.contains('ux-fs')?'f':'')+(root.classList.contains('ux-land')?'l':'')+(root.classList.contains('ux-lland')?'s':'');
  window.addEventListener('fullscreenchange', function(){ setTimeout(refresh3d,60); setTimeout(refresh3d,240); });
  window.addEventListener('webkitfullscreenchange', function(){ setTimeout(refresh3d,60); setTimeout(refresh3d,240); });
  try{ if(window.visualViewport && window.visualViewport.addEventListener){ window.visualViewport.addEventListener('resize', function(){ setTimeout(refresh3d,40); }); } }catch(e){}
  try{ new MutationObserver(function(){ var k=(root.classList.contains('ux-fs')?'f':'')+(root.classList.contains('ux-land')?'l':'')+(root.classList.contains('ux-lland')?'s':''); if(k===prevCls) return; prevCls=k; setTimeout(refresh3d,30); setTimeout(refresh3d,220); setTimeout(refresh3d,650); }).observe(root,{attributes:true,attributeFilter:['class']}); }catch(e){}
  try{ if(window.EXPLORATION_GLOBE) window.EXPLORATION_GLOBE.refresh=refresh3d; }catch(e){}
  /* 탭이 다시 보이면 범선 캔버스를 바로 이어 그린다(숨김 중 rAF 정지 → 복귀 시 첫 프레임 지연 0) */
  try{ document.addEventListener('visibilitychange', function(){ if(!document.hidden){ state.shipT0=0; state.shipKey=''; state.dirty=true; } }); }catch(e){}
  updateAria();
}

/* ═══ 11. 황금 범선 · 항적 · 항구 비컨 — 2D 오버레이 캔버스(#globeShips) ═══
   discovery-3d 마스터의 카라벨·갈레온 실루엣(같은 Path)을 박물관 팔레트(금·아이보리)로 다시 그린
   스프라이트를, 지구본과 같은 카메라 행렬(updateOverlay 의 pr 과 동일)로 투영한다.
   · 항로: 현재 장면의 arrows 를 arcSamples(great-circle)로 따라 연속 항해(시작·끝 페이드, 길이 비례 주기)
   · 방향: 화면 접선으로 헤딩 정렬(±20°) · 왼쪽으로 가면 좌우 반전(돛·돛대는 항상 위)
   · 지평선: dot(P,E) <= 1 (limb) 부근에서 부드럽게 페이드 · 드래그·핀치 확대와 같은 카메라를 그대로 씀
   · 항적: 배 뒤로 사그라드는 금빛 리본 · 항로 위 은은한 금빛 글린트 · 항구 금빛 링 비컨
   · prefers-reduced-motion: 정지 배치(펄스·글린트 없음) · 탭 숨김/2D 모드: 그리지 않음 */
var shipCv=document.getElementById('globeShips');
var shipCx=(shipCv && shipCv.getContext) ? shipCv.getContext('2d') : null;
var SHIP_SPR={
  caravel:{
    hull:'M9 63C11 74 18 81 30 82H72C84 81 91 72 96 60L86 65H32L25 56H10Z',
    hullLine:'M20 70H84',
    masts:[['M40 64V10',3],['M69 64V20',2.8],['M22 58L52 8',2.4],['M53 60L80 18',2.2]],
    sails:['M24 58L50 11C56 27 56 44 51 59C42 62 32 62 24 58Z','M56 60L78 22C84 35 84 48 79 60C71 63 63 63 56 60Z'],
    seams:['M43 28C46 38 46 48 43 59','M65 39C68 46 68 52 65 59'],
    flags:[[40,10,1.0],[69,20,0.72]], ports:[]
  },
  galleon:{
    hull:'M6 47L10 64C12 76 20 84 32 85H72C83 84 89 76 92 66L99 60L88 60L85 65H42L38 58H24L22 47Z',
    bowsprit:'M84 62L99 48',
    hullLine:'M16 70H88',
    masts:[['M52 64V5',3.2],['M75 64V13',2.8],['M27 56V20',2.6]],
    sails:['M39 34H66C70 43 70 52 66 60H40C44 51 44 43 39 34Z','M42 13H63C66 19 66 25 63 31H42C45 25 45 19 42 13Z','M68 39H86C89 46 89 53 86 59H69C71 52 71 46 68 39Z','M69 20H83C85 26 85 31 83 36H69C71 31 71 26 69 20Z','M15 50L34 22C38 32 38 42 36 52C28 54 21 53 15 50Z'],
    seams:['M42 46H67','M43 24H63','M70 51H87','M70 30H84','M22 46C26 48 30 48 34 45'],
    flags:[[52,5,1.0],[75,13,0.72]], ports:[30,42,54,66,78]
  }
};
var shipSprCache={};
function shipPalColor(key){
  var p=state.pal && state.pal[key];
  if(p) return 'rgb('+Math.round(p[0]*255)+','+Math.round(p[1]*255)+','+Math.round(p[2]*255)+')';
  return '#f6b93b';
}
function makeShipSprite(kind, pen){
  var sc=2, LOG=128, cv=document.createElement('canvas');
  cv.width=Math.round(LOG*sc); cv.height=Math.round(LOG*sc);
  var c=cv.getContext('2d'); c.scale(sc,sc);
  c.translate(12,18);                       /* ship 100-frame -> sprite (anchor 52,74 at 64,92) */
  c.lineJoin='round'; c.lineCap='round';
  var P=SHIP_SPR[kind]||SHIP_SPR.caravel;
  /* water shadow */
  c.save(); c.globalAlpha=.55; c.fillStyle='#030a14';
  c.beginPath(); c.ellipse(52,79,42,5.5,0,0,Math.PI*2); c.fill(); c.restore();
  /* masts & spars (under sails) */
  c.strokeStyle='#6b4f24'; c.globalAlpha=.96;
  P.masts.forEach(function(m){ c.lineWidth=m[1]; c.beginPath(); c.stroke(new Path2D(m[0])); });
  if(P.bowsprit){ c.lineWidth=2.6; c.beginPath(); c.stroke(new Path2D(P.bowsprit)); }
  c.globalAlpha=1;
  /* sails — ivory with subtle shading */
  var sg=c.createLinearGradient(0,8,0,64);
  sg.addColorStop(0,'#fffaf0'); sg.addColorStop(.45,'#f6e8c4'); sg.addColorStop(1,'#d9bd85');
  c.fillStyle=sg; c.strokeStyle='rgba(86,62,22,.72)'; c.lineWidth=1.05;
  c.shadowColor='rgba(255,205,120,.55)'; c.shadowBlur=5;
  P.sails.forEach(function(d){ var p=new Path2D(d); c.fill(p); c.shadowBlur=0; c.stroke(p); c.shadowBlur=5; });
  c.shadowBlur=0;
  /* sail seams */
  c.strokeStyle='rgba(120,88,36,.42)'; c.lineWidth=.8;
  P.seams.forEach(function(d){ c.beginPath(); c.stroke(new Path2D(d)); });
  /* hull — gold gradient */
  var hg=c.createLinearGradient(0,46,0,86);
  hg.addColorStop(0,'#f0cf7a'); hg.addColorStop(.45,'#cf9f45'); hg.addColorStop(1,'#7e5a20');
  c.fillStyle=hg; c.strokeStyle='rgba(48,32,8,.85)'; c.lineWidth=1.15;
  c.shadowColor='rgba(255,196,96,.7)'; c.shadowBlur=6;
  var hp=new Path2D(P.hull); c.fill(hp); c.shadowBlur=0; c.stroke(hp);
  c.strokeStyle='rgba(255,240,200,.55)'; c.lineWidth=1.1; c.beginPath(); c.stroke(new Path2D(P.hullLine));
  if(P.ports && P.ports.length){ c.fillStyle='rgba(40,26,8,.75)'; P.ports.forEach(function(x){ c.beginPath(); c.arc(x,75,1.3,0,6.3); c.fill(); }); }
  /* pennants — route colour */
  P.flags.forEach(function(f){
    c.save(); c.translate(f[0],f[1]); c.scale(f[2],f[2]);
    c.fillStyle=pen; c.strokeStyle='rgba(40,28,10,.65)'; c.lineWidth=.8;
    var fp=new Path2D('M0 0 C5 -2.2 9 -1.6 13.5 -3.2 C11.5 -0.6 11.5 1.2 13.5 3 C9 2.6 4.5 3.4 0 4.2 Z');
    c.fill(fp); c.stroke(fp); c.restore();
  });
  return cv;
}
function shipSprite(kind, color){
  var k=kind+'|'+color, s=shipSprCache[k];
  if(s) return s;
  try{ s=makeShipSprite(kind, shipPalColor(color)); shipSprCache[k]=s; }catch(e){ return null; }
  return s;
}

/* ── 항로 표: great-circle(arcSamples, 셰이더 리본과 같은 0.65° 스텝) → 등호장 테이블 192점 ── */
function shipTabAt(r, s, out){
  if(s<0) s=0; else if(s>1) s=1;
  var x=s*(r.M-1), i=Math.floor(x), f=x-i;
  if(i>=r.M-1){ i=r.M-2; f=1; }
  var a=r.tab, j=i*3, k=j+3;
  var px=a[j]+(a[k]-a[j])*f, py=a[j+1]+(a[k+1]-a[j+1])*f, pz=a[j+2]+(a[k+2]-a[j+2])*f;
  var l=Math.sqrt(px*px+py*py+pz*pz)||1;
  out[0]=px/l; out[1]=py/l; out[2]=pz/l;
  return out;
}
function shipBuild(i){
  state.shipScene=i;
  var S=SCENES[i]||{}, arrows=S.arrows||[], routes=[], list=[], totalLen=0, k;
  for(var ai=0; ai<arrows.length; ai++){
    var a=arrows[ai], ll=a.ll||[]; if(ll.length<2) continue;
    var us=arcSamples(ll, 0.65), n=us.length; if(n<2) continue;
    var cum=new Float64Array(n), tot=0;
    for(k=1;k<n;k++){
      var d=clamp(us[k-1][0]*us[k][0]+us[k-1][1]*us[k][1]+us[k-1][2]*us[k][2],-1,1);
      tot+=Math.acos(d); cum[k]=tot;
    }
    if(tot<0.002) continue;
    var M=192, tab=new Float32Array(M*3), j=0;
    for(k=0;k<M;k++){
      var xx=tot*k/(M-1);
      while(j<n-2 && cum[j+1]<xx) j++;
      var span=(cum[j+1]-cum[j])||1, f=clamp((xx-cum[j])/span,0,1);
      var A0=us[j], B0=us[j+1];
      var px=A0[0]+(B0[0]-A0[0])*f, py=A0[1]+(B0[1]-A0[1])*f, pz=A0[2]+(B0[2]-A0[2])*f;
      var pl=Math.sqrt(px*px+py*py+pz*pz)||1;
      tab[k*3]=px/pl; tab[k*3+1]=py/pl; tab[k*3+2]=pz/pl;
    }
    var lenDeg=tot/RAD;
    routes.push({idx:routes.length, ai:ai, tab:tab, M:M, lenDeg:lenDeg, color:a.color||'spa', dash:!!a.dash, label:a.label||''});
    totalLen+=lenDeg;
  }
  /* 배 편성 — 총 항로 길이에 비례한 예산(4~9척), 긴 항로부터 추가 배를 배분(항로당 최대 3척) */
  function capOf(r){ return mv()?(r.lenDeg>120?2:1):(r.lenDeg>120?3:(r.lenDeg>50?2:1)); }
  var cnt=[], cur=0;
  for(k=0;k<routes.length;k++){ cnt.push(1); cur++; }
  var budget=clamp(Math.ceil(totalLen/45), 4, 9);
  while(cur<budget){
    var best=-1, bestScore=0;
    for(k=0;k<routes.length;k++){
      if(cnt[k]>=capOf(routes[k])) continue;
      var score=routes[k].lenDeg/cnt[k];
      if(score>bestScore){ bestScore=score; best=k; }
    }
    if(best<0) break;
    cnt[best]++; cur++;
  }
  for(k=0;k<routes.length;k++){
    var r=routes[k], ns=cnt[k];
    for(var q=0;q<ns;q++){
      var phase=(q+0.5)/ns + ((r.idx*7+q*5)%5-2)*0.012;
      var T=Math.max(7, r.lenDeg/4.6);            /* 4.6°/s 등속 */
      var kind;
      if(i===6) kind='galleon';                   /* 은의 흐름 — 마닐라 갈레온 */
      else if(i===5) kind=(q===0 && r.lenDeg>120)?'galleon':'caravel';   /* 마젤란 — 기함 갈레온 + 카라벨 */
      else if(i===7) kind=(q%2===0)?'galleon':'caravel';                 /* 콜럼버스 교환 */
      else kind='caravel';                        /* 1~5장면 카라벨 */
      list.push({ri:r.idx, kind:kind, color:r.color, phase:phase, T:T, seed:((r.idx*31+q*17)%97)/97, big:(q===0?1.12:1)});
    }
  }
  /* 항구 비컨 — 항로 위(≤3°)에 놓인 장면 핀. 2개 미만이면 가까운 핀으로 보충 */
  var pins=S.pins||[], beac=[], rest=[];
  for(var pi=0;pi<pins.length;pi++){
    var pn=pins[pi]; if(!pn.ll) continue;
    var pu=uvec(pn.ll[0], pn.ll[1]), md=9;
    for(k=0;k<routes.length;k++){
      var tb=routes[k].tab;
      for(var t=0;t<routes[k].M;t+=3){
        var du=clamp(tb[t*3]*pu[0]+tb[t*3+1]*pu[1]+tb[t*3+2]*pu[2],-1,1);
        var ang=Math.acos(du)/RAD; if(ang<md) md=ang;
      }
    }
    var item={ll:pn.ll, color:pn.color||'gold', d:md, i:pi};
    if(md<=3) beac.push(item); else rest.push(item);
  }
  rest.sort(function(a,b){ return a.d-b.d; });
  while(beac.length<Math.min(2,pins.length) && rest.length) beac.push(rest.shift());
  beac.sort(function(a,b){ return a.i-b.i; });
  var maxLen=0; for(k=0;k<routes.length;k++){ if(routes[k].lenDeg>maxLen) maxLen=routes[k].lenDeg; }
  state.shipMaxLen=maxLen;
  state.shipRoutes=routes;
  state.shipShips=list;
  state.shipBeacons=beac;
  state.shipBase=(((window.performance&&performance.now)?performance.now():0)/1000);
  state.shipInfo=[]; state.shipDirty=true; state.shipKey=''; state.shipT0=0;
}

/* ── 카메라(updateOverlay 의 pr 과 동일 수식) ── */
function shipProjSetup(){
  var W=state.W, H=state.H, dist=state.dist;
  var a=-(state.lon*RAD), b=state.lat*RAD, ca=Math.cos(a), sa=Math.sin(a), cb=Math.cos(b), sb=Math.sin(b);
  mvFrame(); H=state.VH; var oy=state.oy;
  var kx=FT/(W/H), ky=FT;
  return function(u,o){
    var x1=ca*u[0]+sa*u[2], z1=-sa*u[0]+ca*u[2];
    var y2=cb*u[1]-sb*z1, z2=sb*u[1]+cb*z1;
    var w=dist-z2;
    o.x=(kx*x1/w*0.5+0.5)*W;
    o.y=oy+(0.5-ky*y2/w*0.5)*H;
    o.z=z2; o.w=w;
    return o;
  };
}
/* 가변 폭 리본(화면 좌표 pts[{x,y,v,u}]) — 글린트·항적 공용 */
function shipRibbon(c, pts, wfn, afn, cr, cg, cb){
  var n=pts.length; if(n<2) return;
  var nxs=new Array(n), nys=new Array(n), i;
  for(i=0;i<n;i++){
    var p0=pts[i>0?i-1:i], p1=pts[i<n-1?i+1:i];
    var tx=p1.x-p0.x, ty=p1.y-p0.y, tl=Math.sqrt(tx*tx+ty*ty)||1;
    nxs[i]=-ty/tl; nys[i]=tx/tl;
  }
  for(i=0;i<n-1;i++){
    var A=pts[i], B=pts[i+1]; if(A.v<0.02 && B.v<0.02) continue;
    var wA=wfn(A.u), wB=wfn(B.u);
    var al=afn((A.u+B.u)*0.5)*Math.min(A.v,B.v);
    if(al<0.004) continue;
    var ax=nxs[i], ay=nys[i], bx=nxs[i+1], by=nys[i+1];
    c.fillStyle='rgba('+cr+','+cg+','+cb+','+al.toFixed(3)+')';
    c.beginPath();
    c.moveTo(A.x+ax*wA, A.y+ay*wA);
    c.lineTo(B.x+bx*wB, B.y+by*wB);
    c.lineTo(B.x-bx*wB, B.y-by*wB);
    c.lineTo(A.x-ax*wA, A.y-ay*wA);
    c.closePath(); c.fill();
  }
}
function shipBeacon(c, x, y, dotR, v, t, idx, reduce){
  var base=dotR+3.5;
  c.save();
  c.shadowColor='rgba(255,190,90,.75)'; c.shadowBlur=5;
  if(reduce){
    c.strokeStyle='rgba(255,214,132,'+(0.34*v).toFixed(3)+')'; c.lineWidth=1.4;
    c.beginPath(); c.arc(x,y,base+5,0,6.2832); c.stroke();
  } else {
    c.strokeStyle='rgba(255,208,120,'+(0.18*v).toFixed(3)+')'; c.lineWidth=1;
    c.beginPath(); c.arc(x,y,base,0,6.2832); c.stroke();
    for(var k=0;k<2;k++){
      var ph=((t/2.7)+idx*0.37+k*0.5)%1; if(ph<0) ph+=1;
      var r=base+ph*Math.max(10, dotR*1.25);
      var a=Math.pow(1-ph,1.9)*0.6*v;
      if(a<0.01) continue;
      c.strokeStyle='rgba(255,216,138,'+a.toFixed(3)+')'; c.lineWidth=1.5*(1-ph*0.4);
      c.beginPath(); c.arc(x,y,r,0,6.2832); c.stroke();
    }
  }
  c.restore();
}

function drawShips(t){
  if(!shipCx) return;
  var cv=shipCv, c=shipCx, W=state.W, H=state.H; if(W<8||H<8) return;
  var dpr=Math.min(state.dpr||1, 2.5);
  var cw=Math.max(2,Math.round(W*dpr)), ch=Math.max(2,Math.round(H*dpr));
  if(cv.width!==cw||cv.height!==ch){ cv.width=cw; cv.height=ch; }
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cw,ch); c.setTransform(dpr,0,0,dpr,0,0);
  c.lineJoin='round'; c.lineCap='round';
  var routes=state.shipRoutes; if(!routes||!routes.length){ state.shipInfo=[]; return; }
  var proj=shipProjSetup(), limb=1/state.dist, reduce=!!state.reduce;
  var st = reduce ? 0 : (t-(state.shipBase||0));
  if(st<0) st=0;
  var tmp=[0,0,0], o={x:0,y:0,z:0,w:0}, oA={x:0,y:0,z:0,w:0}, oB={x:0,y:0,z:0,w:0}, oW={x:0,y:0,z:0,w:0};
  function visOf(z){ var v=(z-limb)/0.05; return v<=0?0:(v>=1?1:v); }
  var SLEN=clamp(W*0.085, 22, 36)*Math.pow(clamp(4.4/state.dist, 1, 2.4), 0.25)*Math.min(1, 0.72+0.28*Math.min(1, (state.shipMaxLen||60)/60))*(mv()?0.72:1);   /* [v2] 선박 28% 축소 */
  var ri, si, k2;

  /* 1) 항로 위 흐르는 은은한 금빛 글린트 (가산) */
  if(!reduce){
    c.globalCompositeOperation='lighter';
    for(ri=0; ri<routes.length; ri++){
      var r=routes[ri];
      if(mv() && !(state.rv[r.ai] && state.rv[r.ai].a>.9 && state.rv[r.ai].h>=1)) continue;
      var per=Math.max(6, r.lenDeg/6.5);
      var span=Math.min(0.22, 30/Math.max(r.lenDeg,20));
      var q0=((st/per + ri*0.37)%1)*(1+span)-span;
      var sA=Math.max(0,q0), sB=Math.min(1,q0+span); if(sB-sA<1e-4) continue;
      var NG=8, pts=[];
      for(var g=0; g<=NG; g++){
        shipTabAt(r, sA+(sB-sA)*g/NG, tmp); proj(tmp,o);
        var vg=(o.w>0.05)?visOf(o.z):0;
        pts.push({x:o.x,y:o.y,v:vg,u:g/NG});
      }
      shipRibbon(c, pts, function(u){ return 1.9*Math.pow(Math.sin(Math.PI*u),0.7)+0.3; },
        function(u){ return 0.40*Math.pow(Math.sin(Math.PI*u),1.3); }, 255, 228, 168);
    }
    c.globalCompositeOperation='source-over';
  }

  /* 2) 항적 + 배 (지평선 vis·페이드) */
  var ships=state.shipShips||[], info=[], drawList=[], NW=14, wakeArc=0.30;
  var gRad=FT/state.dist*H*0.5;            /* 지구본 반지름(CSS px) — 화면 px ↔ 구면 각도 환산 */
  for(si=0; si<ships.length; si++){
    var sh=ships[si], rr=routes[sh.ri]; if(!rr) continue;
    var rvS=mv()?(state.rv[rr.ai]||RV1):RV1; if(rvS.a<.85 || (mv() && !mvSail(rr))) continue;
    var q=reduce ? (0.14+0.72*sh.phase) : ((st/sh.T + sh.phase)%1); if(q<0) q+=1;
    if(rvS.h<1) q=rvS.h*.999;
    var s=q<0?0:(q>1?1:q);
    var aShip=reduce ? 1 : Math.min(1, s/0.045)*Math.min(1, (1-s)/0.045);
    if(aShip<0.01){ info.push({ri:sh.ri,kind:sh.kind,s:+s.toFixed(4),x:0,y:0,v:0,a:0,face:0,ang:0}); continue; }
    shipTabAt(rr, s, tmp); proj(tmp,o);
    var sxp=o.x, syp=o.y, vShip=(o.w>0.05)?visOf(o.z):0;
    /* 헤딩 — 항로 접선(±2.2°)을 화면으로 투영 */
    var ds=Math.min(0.12, 2.2/Math.max(rr.lenDeg,1));
    shipTabAt(rr, s-ds, tmp); proj(tmp,oA);
    shipTabAt(rr, s+ds, tmp); proj(tmp,oB);
    var hdx=oB.x-oA.x, hdy=oB.y-oA.y;
    if(Math.abs(hdx)+Math.abs(hdy)<1e-3){ hdx=1; hdy=0; }
    var face=hdx<0?-1:1;
    var ang=Math.atan2(hdy, Math.abs(hdx)+1e-4);
    if(ang>0.36) ang=0.36; else if(ang<-0.36) ang=-0.36;
    /* 항적 — 배 뒤 각도 0.105rad(≈6°) 리본 */
    var wakeLenS=wakeArc/(rr.lenDeg*RAD); if(wakeLenS>0.42) wakeLenS=0.42;
    var offS=Math.min(0.3, (SLEN*0.42/Math.max(1,gRad))/(rr.lenDeg*RAD));   /* 선미 뒤에서 시작(배 몸통 아래 숨지 않게) */
    var offE=Math.min(offS, s*0.35), wLen=Math.min(wakeLenS, s-offE), hasWake=wLen>0.015;
    var wpts=[];
    for(k2=0;k2<=NW;k2++){
      var uu=k2/NW, sw=s-offE-uu*wLen; if(sw<0) sw=0;
      shipTabAt(rr, sw, tmp); proj(tmp,oW);
      wpts.push({x:oW.x,y:oW.y,v:(oW.w>0.05)?visOf(oW.z):0,u:uu});
    }
    var wakeW=SLEN*0.10, wA=aShip;
    if(vShip>0.005){
      /* 항적은 가산 혼합 — 어두운 바다 위에서도 금빛으로 빛난다 */
      c.globalCompositeOperation='lighter';
      if(hasWake){
        shipRibbon(c, wpts, function(u){ return wakeW*(2.5*Math.pow(1-u,0.85)+0.4); }, function(u){ return 0.26*wA*Math.pow(1-u,1.15); }, 255, 160, 40);
        shipRibbon(c, wpts, function(u){ return wakeW*(1.2*Math.pow(1-u,0.9)+0.15); }, function(u){ return 0.95*wA*Math.pow(1-u,0.95); }, 255, 215, 130);
      }
      /* 배가 싣고 가는 등불 글로우 (가산) */
      var gr=SLEN*0.82, ga=vShip*aShip;
      if(ga>0.01 && sxp>-gr && sxp<W+gr && syp>-gr && syp<H+gr){
        var grd=c.createRadialGradient(sxp,syp,0,sxp,syp,gr);
        grd.addColorStop(0,'rgba(255,214,130,'+(0.26*ga).toFixed(3)+')');
        grd.addColorStop(0.5,'rgba(255,186,86,'+(0.09*ga).toFixed(3)+')');
        grd.addColorStop(1,'rgba(255,186,86,0)');
        c.fillStyle=grd; c.beginPath(); c.arc(sxp,syp,gr,0,6.2832); c.fill();
      }
      c.globalCompositeOperation='source-over';
      var al=aShip*vShip; if(mv()) al*=mvShipFade(sxp,syp,SLEN);
      if(al>0.012 && sxp>-60 && sxp<W+60 && syp>-60 && syp<H+60){
        drawList.push({x:sxp,y:syp,z:o.z,a:al,kind:sh.kind,color:sh.color,face:face,ang:ang,seed:sh.seed,big:sh.big});
      }
      info.push({ri:sh.ri,kind:sh.kind,s:+s.toFixed(4),x:+sxp.toFixed(1),y:+syp.toFixed(1),v:+vShip.toFixed(2),a:+(aShip*vShip).toFixed(2),face:face,ang:+ang.toFixed(3)});
    } else {
      info.push({ri:sh.ri,kind:sh.kind,s:+s.toFixed(4),x:0,y:0,v:0,a:0,face:0,ang:0});
    }
  }
  drawList.sort(function(a,b){ return a.z-b.z; });
  for(si=0; si<drawList.length; si++){
    var it=drawList[si], spr=shipSprite(it.kind, it.color); if(!spr) continue;
    var sc=(SLEN*it.big)/90;
    var bob=reduce?0:Math.sin(st*2.1+it.seed*6.283)*Math.max(0.6, SLEN*0.03);
    c.save();
    c.globalAlpha=it.a;
    c.translate(it.x, it.y+bob);
    if(it.face<0) c.scale(-1,1);
    c.rotate(it.ang + (reduce?0:Math.sin(st*1.6+it.seed*5.7)*0.03));
    c.shadowColor='rgba(255,196,96,.55)'; c.shadowBlur=Math.max(4, SLEN*0.28);
    c.drawImage(spr, -64*sc, -92*sc, 128*sc, 128*sc);
    c.restore();
  }

  /* 3) 항구 금빛 링 비컨 */
  var beac=state.shipBeacons||[], dotR=state.dotR||9;
  for(var bi=0; bi<beac.length; bi++){
    if(mv() && !mvBeacon(beac[bi].i)) continue;
    var b=beac[bi], pu=uvec(b.ll[0], b.ll[1]); proj(pu,o);
    var vb=(o.w>0.05)?visOf(o.z):0; if(vb<=0.01) continue;
    if(o.x<-40||o.x>W+40||o.y<-40||o.y>H+40) continue;
    shipBeacon(c, o.x, o.y, dotR, vb, st, bi, reduce);
  }

  state.shipInfo=info;
  state.shipT=t;
  state.shipDrawCount=(state.shipDrawCount||0)+1;
}

/* 매 rAF 호출 — 30fps 스로틀 · reduce 면 카메라/장면이 바뀔 때만 정지 화 · 숨김 탭에선 그리지 않음 */
function shipFrame(ts){
  if(state.mode!=='3d' || !shipCx) return;
  if(typeof document!=='undefined' && document.hidden) return;
  if(!state.shipRoutes) return;
  if(state.reduce){
    var key=state.shipScene+'|'+state.lon.toFixed(2)+'|'+state.lat.toFixed(2)+'|'+state.dist.toFixed(3)+'|'+state.W+'x'+state.H+'@'+state.dpr;
    if(key===state.shipKey) return;
    state.shipKey=key;
    try{ drawShips(0); }catch(e){}
    return;
  }
  if(ts-(state.shipT0||0) < qual().ship) return;
  state.shipT0=ts;
  try{
    var t0=(window.performance&&performance.now)?performance.now():0;
    drawShips(ts/1000);
    if(t0){ var sms=performance.now()-t0; state.shipMs=sms; if(sms>(state.shipMaxMs||0)) state.shipMaxMs=sms; }
  }catch(e){ state.shipErr=String((e&&e.stack)||e); }
}
function shipPaintNow(){
  if(state.mode!=='3d' || !shipCx || !state.shipRoutes) return;
  try{ drawShips(state.reduce?0:(((window.performance&&performance.now)?performance.now():0)/1000)); }catch(e){}
}

/* ═══ 12. [v2] 디지털 박물관 레이어 ═══
   · 시점 3종: auto(카메라가 항해 단계를 따라감) / seq(카메라 고정·순차 공개) / all(전체 보기)
   · 단계 투명도: 현재 100% · 이전 50%(auto) · 다음 숨김 — 장면 데이터의 arrows[].st / fronts[].st (도착 단계, 0부터)
   · 지명 배치: 핀마다 후보 자리를 점수로 고르고, 겹치면 숨긴다(지명·핀·버튼·자막). 범선은 지명에 가까워지면 흐려진다.
   html.mv2 가 없으면(클래식 화면) 이 레이어는 전혀 동작하지 않는다. */
var RV1={a:1,h:1};
var mvSig='', mvReplace=true, mvMoving=false;
function mvPt(u, cam){
  var a=-(cam.lon*RAD), b=cam.lat*RAD, ca=Math.cos(a), sa=Math.sin(a), cb=Math.cos(b), sb=Math.sin(b);
  var x1=ca*u[0]+sa*u[2], z1=-sa*u[0]+ca*u[2], y2=cb*u[1]-sb*z1, z2=sb*u[1]+cb*z1, w=cam.dist-z2, k=FT*state.VH/2;
  return {x:state.W/2+k*x1/w, y:state.oy+state.VH/2-k*y2/w, z:z2, w:w};
}
/* 머리글·하단 버튼을 뺀 '안전 영역' 한가운데에 지구본 중심이 오도록 가상 높이를 잡는다 */
function mvFrame(){
  var H=state.H, p=state.pad;
  if(!mv()){ state.VH=H; state.oy=0; return; }
  var yc=clamp((p.t+H-p.b)/2, H*.25, H*.75);
  state.VH=2*Math.max(yc,H-yc); state.oy=yc-state.VH/2;
}
/* ── 단계 ── */
function mvN(){ return ((SCENES[state.cur]||{}).pins||[]).length; }
function mvStaged(){ return state.view!=='all'; }
function mvArrowFr(a){
  if(a._fr) return a._fr;
  var us=arcSamples(a.ll,0.65), n=us.length, cum=[0], t=0, k, j;
  for(k=1;k<n;k++){ t+=Math.acos(clamp(us[k-1][0]*us[k][0]+us[k-1][1]*us[k][1]+us[k-1][2]*us[k][2],-1,1)); cum.push(t); }
  var pins=(SCENES[state.cur]||{}).pins||[], fr=[];
  for(j=0;j<pins.length;j++){
    var u=uvec(pins[j].ll[0],pins[j].ll[1]), bd=-2, bi=0;
    for(k=0;k<n;k++){ var d=us[k][0]*u[0]+us[k][1]*u[1]+us[k][2]*u[2]; if(d>bd){ bd=d; bi=k; } }
    fr.push(Math.acos(clamp(bd,-1,1))/RAD<=9 ? cum[bi]/(t||1) : null);
  }
  return (a._fr=fr);
}
function mvTarget(a){
  if(!mvStaged()) return RV1;
  var K=state.stage, past=state.view==='auto'?.36:1;   /* 가산 혼합이라 .36 이 눈에는 절반 밝기로 보인다 */
  if(a.prog){
    var fr=mvArrowFr(a), h=0, last=-1, j;
    for(j=0;j<fr.length;j++) if(fr[j]!==null){ last=j; if(j<=K && fr[j]>h) h=fr[j]; }
    if(K>=last) h=1;
    return h<.03 ? {a:0,h:0} : {a:K>last?past:1, h:h};
  }
  var st=(a.st===undefined)?0:a.st;
  return K<st ? {a:0,h:0} : {a:K===st?1:past, h:1};
}
function mvResetRoutes(){
  var ar=(SCENES[state.cur]||{}).arrows||[];
  state.rv=ar.map(function(){ return mvStaged()&&!state.reduce ? {a:0,h:0} : {a:1,h:1}; });
}
function stepRoutes(dt){
  var ar=(SCENES[state.cur]||{}).arrows||[], ch=false;
  if(state.rv.length!==ar.length) mvResetRoutes();
  for(var i=0;i<ar.length;i++){
    var t=mvTarget(ar[i]), v=state.rv[i];
    if(state.reduce){ if(v.a!==t.a||v.h!==t.h){ v.a=t.a; v.h=t.h; ch=true; } continue; }
    if(Math.abs(v.a-t.a)>.004){ v.a+=(t.a-v.a)*Math.min(1,dt/320); ch=true; } else v.a=t.a;
    if(v.h<t.h){ v.h=Math.min(t.h, v.h+dt/1900); ch=true; } else if(v.h>t.h){ v.h=t.h; ch=true; }
  }
  if(ch) state.dirty=true;
  var mvg=Math.abs(state.tlon-state.lon)>.05||Math.abs(state.tlat-state.lat)>.05||Math.abs(state.tdist-state.dist)>.003;
  if(mvMoving && !mvg){ mvReplace=true; state.dirty=true; }
  mvMoving=mvg;
}
function frontOn(i,fi){
  if(!mvStaged()) return true;
  var f=((SCENES[i]||{}).fronts||[])[fi]; return !f || f.st===undefined || state.stage>=f.st;
}
/* ── 핀·라벨 ── */
function mvPinSetup(M){
  var lang=root.getAttribute('lang')||'ko', src=(M&&M.pins)||[];
  function tg(p){ return p && p.tag ? (p.tag[lang]||p.tag.en||'')+' ' : ''; }
  state.pins.forEach(function(it,k){
    var m=/^(.*\S)\s+(\d[\d.~\-–—\/]*)$/.exec(it.el.textContent.trim());
    it.k=k; it.name=m?m[1]:it.el.textContent.trim(); it.date=m?m[2]:''; it.tag=tg(src[k]); it.dup=-1; it.twin=-1; it.off=null;
  });
  state.pins.forEach(function(it,k){
    for(var j=0;j<k;j++){ var o=state.pins[j]; if(o.dup<0 && Math.abs(o.ll[0]-it.ll[0])<.4 && Math.abs(o.ll[1]-it.ll[1])<.4){ it.dup=j; o.twin=k; break; } }
  });
  var fr=(SCENES[state.cur]||{}).fronts||[];
  state.labels.forEach(function(l){ if(l.kind==='flbl') fr.forEach(function(f,fi){ if(f.lx===l.ll[0]&&f.ly===l.ll[1]) l.fi=fi; }); });
  mvReplace=true;
}
function mvText(it){
  var both=it.twin>=0 && !mvStaged(), tw=both?state.pins[it.twin]:null, small=root.classList.contains('mv-port')&&root.classList.contains('mv-study'), key=(both?1:0)+(small?'s':'')+'|'+it.name;
  if(it.txt===key) return; it.txt=key;
  var u=document.createElement('u'), s=document.createElement('span'), d;
  u.textContent=both?(it.n+'·'+tw.n):String(it.n);
  s.appendChild(document.createTextNode(it.name));
  function sm(t){ if(!t) return; d=document.createElement('small'); d.textContent=t; s.appendChild(d); }
  if(both){ if(!small) sm(it.tag+it.date); sm(tw.tag+tw.date); } else sm(it.date);
  it.el.textContent=''; it.el.appendChild(u); it.el.appendChild(s);
}
function mvClasses(){
  var K=state.stage, st=mvStaged(), auto=state.view==='auto';
  state.pins.forEach(function(it){
    var hide = st ? (it.k>K || (it.twin>=0 && K>=it.twin)) : it.dup>=0;
    var cur = st && it.k===K, prev = auto && it.k<K;
    it.hide=hide; it.cur=cur; it.prev=prev;
    [it.dot,it.el].forEach(function(e){ e.classList.toggle('mv-cur',cur); e.classList.toggle('mv-prev',prev); });
    mvText(it);
  });
}
function mvMeasure(){
  state.pins.forEach(function(it){ it.el.style.fontSize=''; it.el.style.display='flex'; it.w=it.el.offsetWidth; it.h=it.el.offsetHeight; });
}
function mvObstacles(){
  var mb=mapbox.getBoundingClientRect(), arr=[], sy=window.pageYOffset||0, fs=root.classList.contains('ux-fs');
  function add(sel,pad,fixed){
    var el=document.querySelector(sel); if(!el) return;
    var cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') return;
    var r=el.getBoundingClientRect(); if(r.width<2||r.height<2) return;
    var x=r.left-mb.left, y=r.top-mb.top-(fixed&&!fs?sy:0);
    if(x+r.width<0||y+r.height<0||x>state.W||y>state.H) return;
    arr.push({x:x-pad,y:y-pad,w:r.width+pad*2,h:r.height+pad*2});
  }
  if(root.classList.contains('ux-land')){ state.obstacles=[{x:0,y:state.H-64,w:state.W,h:64},{x:0,y:0,w:210,h:70}]; return; }
  add('.top',2,true); add('#mvTabs',5); add('#mapCtrl',5); add('#mvAuto',5); add('#gvCap',4); add('#legend',4); add('.stage-col .wm',2); add('#globeStatus.on',2);
  add('#timelinePanel',3); add('#vocPanel',3); add('#goldChip',3);
  if(fs) add('#gvFooter',4);
  state.obstacles=arr;
}
function mvLayoutOverlay(){
  mvFrame();
  state.dotD=13; state.dotR=6.5;
  mvClasses(); mvMeasure();
  var W=state.W, big=root.classList.contains('mv-explore');
  state.labels.forEach(function(it){
    var fs=it.kind==='lab'?clamp(it.base*W/760,11,17):(it.kind==='seal'?clamp(it.base*W/760,10,15):clamp(W/40,11,13));
    it.el.style.fontSize=fs.toFixed(1)+'px'; it.el.style.display='block'; it.w=it.el.offsetWidth+4; it.h=it.el.offsetHeight+2;
    it.use = it.kind==='flbl' || (big && !(it.kind==='albl' && mvStaged()));
  });
  mvObstacles(); mvReplace=true; state.overlayDirty=true;
  var sig=state.cur+'|'+state.W+'x'+state.H+'|'+[state.pad.t,state.pad.r,state.pad.b,state.pad.l].join();
  if(sig!==mvSig){ var first=mvSig.split('|')[0]!==String(state.cur); mvSig=sig; if(!state.camFree && !first) mvAim(true); }
  mvUpdateOverlay(); mvReplace=true;   /* 크기를 재려고 켠 라벨을 같은 순간에 제자리로 */
}
/* 후보 자리: 핀에서 가까운 순서로 여섯 겹 × 열두 방향 */
var MV_CAND=(function(){ var o=[], R=[11,20,32,46,64,88], i, j; for(i=0;i<R.length;i++) for(j=0;j<12;j++){ var t=j*Math.PI/6; o.push([Math.cos(t),Math.sin(t),R[i]]); } return o; })();
function mvUpdateOverlay(){
  var W=state.W, H=state.H; if(W<8||H<8) return;
  var limb=1/state.dist, obs=state.obstacles||[], placed=[], rects=[], pts=[], leads=[], i, k;
  /* 선분(x1,y1→x2,y2)이 사각형을 지나는가 */
  function cross(l,r){ var t0=0,t1=1,dx=l[2]-l[0],dy=l[3]-l[1],p=[-dx,dx,-dy,dy],q=[l[0]-r.x,r.x+r.w-l[0],l[1]-r.y,r.y+r.h-l[1]]; for(var n=0;n<4;n++){ if(p[n]===0){ if(q[n]<0) return false; } else { var t=q[n]/p[n]; if(p[n]<0){ if(t>t1) return false; if(t>t0) t0=t; } else { if(t<t0) return false; if(t<t1) t1=t; } } } return true; }
  function hit(r,q){ return !(r.x+r.w<=q.x||q.x+q.w<=r.x||r.y+r.h<=q.y||q.y+q.h<=r.y); }
  function bad(r,self){
    if(r.x<3||r.y<3||r.x+r.w>W-3||r.y+r.h>H-3) return true;
    for(var a=0;a<obs.length;a++) if(hit(r,obs[a])) return true;
    for(var b=0;b<placed.length;b++) if(placed[b].o!==self && hit(r,placed[b])) return true;
    return false;
  }
  function show(e,on,d){ d=on?d:'none'; if(e.style.display!==d) e.style.display=d; }
  function pr(ll){ var o=mvPt(uvec(ll[0],ll[1]),state); o.front=o.z>limb+.03&&o.w>.05; return o; }
  /* 1) 핀 점 */
  state.pins.forEach(function(it){
    var p=pr(it.ll), on=!it.hide && p.front && p.x>4&&p.x<W-4&&p.y>4&&p.y<H-4;
    it.vis=on; it.sx=p.x; it.sy=p.y; show(it.dot,on,'block');
    if(on){ it.dot.style.transform='translate3d('+(p.x-6.5).toFixed(1)+'px,'+(p.y-6.5).toFixed(1)+'px,0)'; placed.push({x:p.x-9,y:p.y-9,w:18,h:18,o:it}); }
    else { show(it.el,false); it.line.style.display='none'; }
  });
  /* 항로 표본점 — 지명이 선을 덜 가리는 자리를 고르기 위한 점수용 */
  if(mvReplace||state.pins.some(function(it){ return it.vis&&!it.off; })) (state.shipRoutes||[]).forEach(function(r){
    var v=state.rv[r.ai]; if(v&&v.a<.3) return;
    for(k=0;k<r.M;k+=3){ var q=mvPt([r.tab[k*3],r.tab[k*3+1],r.tab[k*3+2]],state); if(q.z>limb&&q.x>0&&q.x<W&&q.y>0&&q.y<H) pts.push(q); }
  });
  function rectAt(it,c){
    var ax=it.sx+c[0]*c[2], ay=it.sy+c[1]*c[2];
    var x=c[0]>.3?ax:(c[0]<-.3?ax-it.w:ax-it.w/2), y=c[1]>.8?ay:(c[1]<-.8?ay-it.h:ay-it.h/2+c[1]*it.h*.35);
    return {x:x,y:y,w:it.w,h:it.h,o:it};
  }
  /* 2) 핀 지명 — 현재 목적지 먼저 */
  state.pins.slice().sort(function(a,b){ return (b.cur-a.cur)||((b.id===state.selId)-(a.id===state.selId))||(a.k-b.k); }).forEach(function(it){
    if(!it.vis) return;
    var best=null, r;
    if(it.off && !mvReplace){ r=rectAt(it,it.off); if(!bad(r,it)) best=r; }
    if(!best){
      var bc=1e9, L=Math.hypot(it.ldx,it.ldy)||1;
      for(i=0;i<MV_CAND.length;i++){
        var c=MV_CAND[i]; r=rectAt(it,c); if(bad(r,it)) continue;
        var cost=c[2]*.55-(c[0]*it.ldx+c[1]*it.ldy)/L*7;
        for(k=0;k<pts.length;k++) if(pts[k].x>r.x-2&&pts[k].x<r.x+r.w+2&&pts[k].y>r.y-2&&pts[k].y<r.y+r.h+2) cost+=6;
        var lead=[it.sx,it.sy,clamp(it.sx,r.x,r.x+r.w),clamp(it.sy,r.y,r.y+r.h)];
        for(k=0;k<rects.length;k++) if(cross(lead,rects[k])) cost+=60;
        for(k=0;k<leads.length;k++) if(cross(leads[k],r)) cost+=60;
        if(it.off&&it.off[0]===c[0]&&it.off[1]===c[1]&&it.off[2]===c[2]) cost-=5;
        if(cost<bc){ bc=cost; best=r; best.c=c; }
      }
      if(best) it.off=best.c; else it.off=null;
    }
    it.dot.classList.toggle('mv-num',!best);
    show(it.el,!!best,'flex');
    if(!best){ it.line.style.display='none'; return; }
    placed.push({x:best.x-3,y:best.y-2,w:best.w+6,h:best.h+4,o:it}); rects.push(best);
    it.el.style.transform='translate3d('+best.x.toFixed(1)+'px,'+best.y.toFixed(1)+'px,0)';
    var lx=clamp(it.sx,best.x,best.x+best.w), ly=clamp(it.sy,best.y,best.y+best.h), dd=Math.hypot(lx-it.sx,ly-it.sy);
    leads.push([it.sx,it.sy,lx,ly]);
    if(dd>14){ it.line.style.display=''; it.line.setAttribute('x1',it.sx.toFixed(1)); it.line.setAttribute('y1',it.sy.toFixed(1)); it.line.setAttribute('x2',lx.toFixed(1)); it.line.setAttribute('y2',ly.toFixed(1)); it.line.style.opacity=it.prev?.3:.6; }
    else it.line.style.display='none';
  });
  /* 3) 나라·바다·분계선 이름 — 남는 자리에만 */
  state.labels.forEach(function(it){
    var p=pr(it.ll), off=!it.use || (it.kind==='flbl' && it.fi!==undefined && !frontOn(state.cur,it.fi));
    if(off||!p.front){ show(it.el,false); return; }
    var x=it.anchor==='start'?p.x:(it.anchor==='end'?p.x-it.w:p.x-it.w/2), r={x:x,y:p.y-it.h/2,w:it.w,h:it.h};
    if(bad(r,null)){ show(it.el,false); return; }
    placed.push(r); rects.push(r); show(it.el,true,'block');
    it.el.style.transform='translate3d('+r.x.toFixed(1)+'px,'+r.y.toFixed(1)+'px,0)';
  });
  state.labelRects=rects; mvReplace=false;
}
/* 범선이 지명 12px 안으로 들어오면 흐려지고, 겹치면 사라진다 */
function mvShipFade(x,y,L){
  var a={x:x-L*.62,y:y-L*.92,w:L*1.24,h:L*1.1}, m=1, R=state.labelRects||[];
  for(var i=0;i<R.length;i++){
    var r=R[i], dx=Math.max(r.x-(a.x+a.w),a.x-(r.x+r.w),0), dy=Math.max(r.y-(a.y+a.h),a.y-(r.y+r.h),0);
    m=Math.min(m,Math.hypot(dx,dy)/12); if(m<=0) return 0;
  }
  return m;
}
/* 범선은 지금 항로 한 척, 전체 보기에서는 긴 항로 네 곳까지만 */
function mvSail(r){
  if(mvStaged()){ var a=((SCENES[state.cur]||{}).arrows||[])[r.ai]||{}; return state.view==='seq' || !!a.prog || a.st===state.stage; }
  var R=state.shipRoutes||[], n=0; for(var i=0;i<R.length;i++) if(R[i].lenDeg>r.lenDeg) n++;
  return n<4 && r.lenDeg>=(state.shipMaxLen||0)*.35;
}
function mvBeacon(k){ var it=state.pins[k]; return !!it && it.vis && (it.cur || it.id===state.selId); }
/* ── 카메라 ── */
function mvPoints(){
  var S=SCENES[state.cur]||{}, pins=S.pins||[], ar=S.arrows||[], out=[], K=state.stage;
  function ap(us,s0,s1){ var n=us.length, st=Math.max(1,Math.round(n/14)); for(var k=Math.floor(s0*(n-1)); k<=s1*(n-1); k+=st) out.push(us[k]); }
  if(state.view!=='auto'){
    pins.forEach(function(p){ out.push(uvec(p.ll[0],p.ll[1])); });
    ar.forEach(function(a){ ap(arcSamples(a.ll,1),0,1); });
    return out;
  }
  if(pins[K]) out.push(uvec(pins[K].ll[0],pins[K].ll[1]));
  if(K>0 && pins[K-1]) out.push(uvec(pins[K-1].ll[0],pins[K-1].ll[1]));
  if(K>1 && pins[K-2]){ var u2=uvec(pins[K-2].ll[0],pins[K-2].ll[1]); if(Math.acos(clamp(u2[0]*out[0][0]+u2[1]*out[0][1]+u2[2]*out[0][2],-1,1))/RAD<28) out.push(u2); }
  ar.forEach(function(a){
    if(a.prog){ var f=mvArrowFr(a); if(K>0&&f[K]!==null&&f[K]!==undefined&&f[K-1]!==null&&f[K-1]!==undefined) ap(arcSamples(a.ll,1),Math.min(f[K-1],f[K]),Math.max(f[K-1],f[K])); }
    else if(a.st===K) ap(arcSamples(a.ll,1),0,1);
  });
  return out;
}
function mvLL(u){ return [Math.atan2(u[0],u[2])/RAD, Math.asin(clamp(u[1],-1,1))/RAD]; }
function mvSolve(P){
  var c=[0,0,0], i, k, W=state.W, H=state.H, p=state.pad;
  P.forEach(function(u){ c[0]+=u[0]; c[1]+=u[1]; c[2]+=u[2]; }); c=norm3(c);
  var far=0;
  for(i=0;i<40;i++){ var mn=2,mj=0; for(k=0;k<P.length;k++){ var d=P[k][0]*c[0]+P[k][1]*c[1]+P[k][2]*c[2]; if(d<mn){ mn=d; mj=k; } } far=Math.acos(clamp(mn,-1,1))/RAD; c=norm3(slerpU(c,P[mj],.5/(i+2))); }
  var hx=Math.max(60,W/2-Math.max(p.l,p.r)-(state.view==='auto'?64:44)), hy=Math.max(44,(H-p.t-p.b)/2-26);
  if(far>66){   /* 지구 절반을 넘는 장면 — 지구본 전체를 보여 준다 */
    var t=sceneTarget(state.cur), r=Math.min(W*.54,hy+26+(H>420?20:34));
    if(state.view==='auto'){ var l0=mvLL(P[0]); t.lon=l0[0]; t.lat=clamp(l0[1]*.6,-50,50); }
    return {lon:t.lon, lat:t.lat, dist:clamp(1/Math.sin(Math.atan(r/(state.VH/2*FT))),1.6,8.5)};
  }
  var ll=mvLL(c), cam={lon:ll[0],lat:clamp(ll[1],-75,75),dist:3};
  function fit(){ var lo=1.35, hi=8.5; for(var n=0;n<22;n++){ cam.dist=(lo+hi)/2; var ok=true;
      for(var q=0;q<P.length;q++){ var o=mvPt(P[q],cam); if(o.z<1/cam.dist+.06||Math.abs(o.x-W/2)>hx||Math.abs(o.y-(state.oy+state.VH/2))>hy){ ok=false; break; } }
      if(ok) hi=cam.dist; else lo=cam.dist; } cam.dist=hi; }
  for(i=0;i<4;i++){
    fit(); var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    P.forEach(function(u){ var o=mvPt(u,cam); x0=Math.min(x0,o.x); x1=Math.max(x1,o.x); y0=Math.min(y0,o.y); y1=Math.max(y1,o.y); });
    var ppd=FT*state.VH/2/(cam.dist-1)*RAD;
    cam.lon+=((x0+x1)/2-W/2)/ppd/Math.max(.35,Math.cos(cam.lat*RAD))*.8; cam.lat=clamp(cam.lat-((y0+y1)/2-(state.oy+state.VH/2))/ppd*.8,-75,75);
  }
  fit();
  cam.dist=Math.max(cam.dist, state.view==='auto'?(state.stage?1.9:2.5):2.0);
  return cam;
}
function mvAim(instant){
  if(state.mode!=='3d'||state.W<8) return;
  mvFrame();
  var P=mvPoints(); if(!P.length) return;
  var t=mvSolve(P), tl=t.lon; while(tl-state.lon>180) tl-=360; while(tl-state.lon<-180) tl+=360;
  state.inertia=false; state.vlon=0; state.vlat=0;
  state.tlon=tl; state.tlat=t.lat; state.tdist=t.dist; state.camTau=state.view==='auto'?620:300;
  if(instant||state.reduce){ state.lon=tl; state.lat=t.lat; state.dist=t.dist; }
  state.dirty=true; state.animUntil=nowMs()+6000;
}
/* [2026-12-29 자동 카메라 버그]
   · camFree(사용자가 자동 카메라를 끈 상태)는 이제 장면을 바꿔도 풀리지 않는다 —
     예전에는 mvFocus 가 camFree=false 로 되돌려 장면 전환(또는 재생) 순간 카메라가 다시 자동으로 움직이는데,
     버튼 글자는 그대로 OFF 로 남아 상태가 어긋났다. OFF 는 장면 전환·재생 중에도 유지된다.
   · force=true 는 '시점(view)' 같은 명시적 설정 변경에서만 한 번 카메라를 다시 맞출 때 쓴다. */
function mvFocus(i, instant, force){
  state.stage=mvStaged()?0:Math.max(0,mvN()-1);
  mvResetRoutes();
  if(force||!state.camFree) mvAim(instant);
}
/* 지금 보이는 시점에 카메라를 그대로 멈춘다 — 진행 중인 비행(mvAim)·관성·드래그 속도까지 즉시 0 */
function mvHold(){
  state.camTau=120; state.tlon=state.lon; state.tlat=state.lat; state.tdist=state.dist;
  state.inertia=false; state.vlon=0; state.vlat=0; state.lastInT=0;
  state.dirty=true;
}
function mvEmit(){
  try{ document.dispatchEvent(new CustomEvent('mv2:cam')); }catch(e){}
}
function mvUser(){
  mvHold();
  if(!state.camFree){ state.camFree=true; try{ document.dispatchEvent(new CustomEvent('mv2:user')); }catch(e){} mvEmit(); }
}
var MV2API={
  quality:function(q){ if(q&&QUAL[q]){ state.q=q; if(resizeCanvas()&&state.mode==='3d') paintNow(); state.animUntil=nowMs()+4000; } return state.q; },
  view:function(v){ if(v&&v!==state.view){ state.view=v; mvFocus(state.cur,false,true); if(state.mode==='3d') mvLayoutOverlay(); } return state.view; },
  stage:function(k){ if(typeof k==='number'){ k=clamp(k,0,Math.max(0,mvN()-1)); if(k!==state.stage){ state.stage=k; if(state.mode==='3d'){ mvClasses(); mvMeasure(); mvReplace=true; mvUpdateOverlay(); mvReplace=true; state.dirty=true; if(state.view==='auto'&&!state.camFree) mvAim(false); state.animUntil=nowMs()+6000; } } } return state.stage; },
  count:function(){ return mvN(); },
  pad:function(p){ var o=state.pad; if(o.t!==p.t||o.r!==p.r||o.b!==p.b||o.l!==p.l){ state.pad=p; if(state.mode==='3d') mvLayoutOverlay(); } },
  follow:function(){ state.camFree=false; mvAim(false); mvEmit(); return state.camFree; },
  /* 자동 카메라 끄기 — 즉시 현재 시점에 멈추고, 장면이 바뀌어도 사용자의 시점을 지킨다 */
  stop:function(){ if(!state.camFree){ state.camFree=true; mvHold(); mvEmit(); } return state.camFree; },
  free:function(){ return state.camFree; },
  relayout:function(){ if(state.mode==='3d'){ mvLayoutOverlay(); state.dirty=true; } },
  reset:function(){ mvSig=''; if(state.mode==='3d'){ buildOverlay(state.cur); focusScene(state.cur,true); shipBuild(state.cur); state.dirty=true; } },
  probe:function(){ return {q:state.q,view:state.view,stage:state.stage,rv:state.rv.map(function(v){return [+v.a.toFixed(2),+v.h.toFixed(2)];}),W:state.W,H:state.H,VH:state.VH,oy:state.oy,dpr:state.dpr,cam:[state.lon,state.lat,state.dist],
    pins:state.pins.map(function(p){return [p.n,p.vis,!!(p.vis&&p.el.style.display!=='none')];}),rects:state.labelRects,obs:state.obstacles,free:state.camFree}; }
};

window.EXPLORATION_GLOBE={
  v2:MV2API,
  version:'2.0',
  mode:function(){ return state.mode; },
  setMode:function(m){ setMode(m, true); },
  state:function(){
    var saved=null; try{ saved=localStorage.getItem(LS_MODE); }catch(e){}
    var st=state;
    return {mode:st.mode, can3d:st.can3d, glDead:st.glDead, hasStencil:st.hasStencil, fallbackCount:st.fallbackCount, fallbackReason:st.fallbackReason,
      renderer:st.renderer, saved:saved, env:st.env||null, W:st.W, H:st.H, dpr:st.dpr, engine:st.engine, relief:RELK, time:+(st.time||0).toFixed(2), wpp:+(st.wpp||0).toFixed(6),
      view:{lon:+st.lon.toFixed(2), lat:+st.lat.toFixed(2), dist:+st.dist.toFixed(3)},
      target:{lon:+st.tlon.toFixed(2), lat:+st.tlat.toFixed(2), dist:+st.tdist.toFixed(3)},
      pins:st.pins.length, labels:st.labels.length, visiblePins:(function(){var n=0; st.pins.forEach(function(p){ if(p.vis) n++; }); return n;})(),
      scene:st.cur, gl:!!(gl && !gl.isContextLost()), lastRenderMs:+(st.lastRenderMs||0).toFixed(1), maxRenderMs:+(st.maxRenderMs||0).toFixed(1), renderCount:st.renderCount||0,
      ships:(st.shipShips||[]).length, shipDraws:st.shipDrawCount||0,
      inertia:!!st.inertia, vel:[+(st.vlon||0).toFixed(1), +(st.vlat||0).toFixed(1)], degPerPx:+(st.lastDegPerPx||0).toFixed(4), dragGain:st.dragGain};
  },
  ships:function(){
    var st=state;
    return {scene:st.shipScene, routes:(st.shipRoutes||[]).length, count:(st.shipShips||[]).length, beacons:(st.shipBeacons||[]).length,
      draws:st.shipDrawCount||0, t:+(st.shipT||0).toFixed(2), reduce:!!st.reduce, canvas:!!shipCx, ms:+(st.shipMs||0).toFixed(2), maxMs:+(st.shipMaxMs||0).toFixed(2), hidden:(typeof document!=='undefined')?!!document.hidden:false,
      err:st.shipErr||'', items:(st.shipInfo||[]).map(function(x){ return {ri:x.ri, kind:x.kind, s:x.s, x:x.x, y:x.y, v:x.v, a:x.a, face:x.face, ang:x.ang}; })};
  },
  refresh:function(){ if(state.mode!=='3d') return false; try{ resizeCanvas(); layoutOverlay(); }catch(e){} state.dirty=true; state.overlayDirty=true; paintNow(); state.shipKey=''; shipPaintNow(); return true; },
  dbg:function(o){ if(!state.dbg) state.dbg={}; for(var k in o) state.dbg[k]=o[k]; state.dirty=true; return state.dbg; },
  loseContext:function(){ if(gl){ var e=gl.getExtension('WEBGL_lose_context'); if(e){ e.loseContext(); return true; } } return false; },
  _dbg:function(){ if(!CPU||!state.buf) return null; var regs={}, k; for(k in CPU.regions) regs[k]=[CPU.regions[k].fill2[1], CPU.regions[k].border[1]]; return {landN:CPU.landN, coastN:CPU.coast[1], nRegions:Object.keys(regs).length, sceneRegions:CPU.sceneRegions.map(function(r){return r.length;}), arcs:CPU.arcs.map(function(a){return a.length;}), fronts:CPU.fronts.map(function(a){return a.length;}), relief:RELK, coastTex:!!coastTex}}
};

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();