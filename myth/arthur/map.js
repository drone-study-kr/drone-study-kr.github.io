/* 신화 지도의 그림판 v0.1 — 2D 캔버스. 글과 장면은 모르고 점·카메라만 안다. 바뀐 때에만 그린다(가만히 있으면 0장)
   var M=MYTH_MAP(canvas,{still:true면 바로 이동,onmove:f()}); M.load(geo,relief) · M.size(w,h,dpr) · M.points([{id,ll,tie,here}],tone) · M.fit([ll…],여백,바로) · M.xy(ll) */
(function(w){
'use strict';
var SEA=['#16292C','#0E1A1C'],LAND='#B8AA88',INK='#2B2A20',TONE={legend:'#B23A22',history:'#1F5C78',both:'#2B2A20'};
function merc(la){ return Math.log(Math.tan(Math.PI/4+la*Math.PI/360))*180/Math.PI; }
function dec(a,k,p,close){ var x=0,y=0; for(var i=0;i<a.length;i+=2){ x+=a[i]; y+=a[i+1]; if(i) p.lineTo(x/k,-y/k); else p.moveTo(x/k,-y/k); } if(close) p.closePath(); }
w.MYTH_MAP=function(cv,o){
  var c=cv.getContext('2d'),W=1,H=1,D=1,G=null,cam={x:-3,y:-60,s:40},from=null,to=null,t0=0,raf=0,pts=[],tone='both',links=[],names=[],BOX=null,open=null,still=!!o.still,MAX=420;
  function load(g,img){ var k=g.k; G={land:new Path2D(),waves:[],riv:new Path2D(),img:img}; BOX=g.box;
    g.coast.forEach(function(p){ p.forEach(function(r){ dec(r,k,G.land,true); }); });
    g.waves.forEach(function(l){ var p=new Path2D(); l.forEach(function(r){ dec(r,k,p,true); }); G.waves.push(p); });
    g.rivers.forEach(function(r){ dec(r,k,G.riv,false); }); ask(); }
  /* 자료의 바깥은 보이지 않게: 가장 작은 배율과 가운데가 갈 수 있는 곳을 화면 크기로 정한다 */
  function low(){ var v=open||{w:W,h:H}; return BOX?Math.max(v.w/(BOX[2]-BOX[0]),v.h/(BOX[3]-BOX[1]))*1.002:18; }
  function clamp(q){ var b=BOX; if(!b) return q; q.s=Math.max(low(),Math.min(MAX,q.s)); var v=open||{x:0,y:0,w:W,h:H}; q.x=Math.max(b[0]+(W/2-v.x)/q.s,Math.min(b[2]-(v.x+v.w-W/2)/q.s,q.x)); q.y=Math.max(-b[3]+(H/2-v.y)/q.s,Math.min(-b[1]-(v.y+v.h-H/2)/q.s,q.y)); return q; }
  function xy(ll){ return [W/2+(ll[0]-cam.x)*cam.s,H/2+(-merc(ll[1])-cam.y)*cam.s]; }
  function ask(){ if(!raf&&!document.hidden) raf=requestAnimationFrame(frame); }
  function ease(t){ return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
  function frame(now){ raf=0;
    if(to){ var t=Math.min(1,(now-t0)/950),e=ease(t); if(!t0){ t0=now; t=0; e=0; }
      /* 배율은 로그로 옮겨야 멀리 갈 때 출렁이지 않는다 */ cam.s=Math.exp(Math.log(from.s)+(Math.log(to.s)-Math.log(from.s))*e); cam.x=from.x+(to.x-from.x)*e; cam.y=from.y+(to.y-from.y)*e; if(t>=1){ cam={x:to.x,y:to.y,s:to.s}; to=null; if(o.onrest) o.onrest(); } else ask(); }
    if(o.onmove) o.onmove(); draw(); }
  function draw(){ if(!G) return; var s=cam.s,g=c.createLinearGradient(0,0,0,H*D); g.addColorStop(0,SEA[0]); g.addColorStop(1,SEA[1]);
    c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.fillStyle=g; c.fillRect(0,0,W*D,H*D);
    c.setTransform(D*s,0,0,D*s,D*(W/2-cam.x*s),D*(H/2-cam.y*s)); c.lineJoin='round';
    c.strokeStyle='#7FA39B'; [.5,.3,.16].forEach(function(a,i){ c.globalAlpha=a; c.lineWidth=(i?.8:1)/s; c.stroke(G.waves[i]); }); c.globalAlpha=1;
    c.save(); c.clip(G.land); c.fillStyle=LAND; c.fillRect(BOX[0]-3,-BOX[3]-3,BOX[2]-BOX[0]+6,BOX[3]-BOX[1]+6);
    if(G.img){ c.globalCompositeOperation='hard-light'; c.globalAlpha=.9; c.imageSmoothingQuality='high'; c.drawImage(G.img,BOX[0],-BOX[3],BOX[2]-BOX[0],BOX[3]-BOX[1]); c.globalCompositeOperation='source-over'; }
    c.globalAlpha=.6; c.strokeStyle='#5E7F80'; c.lineWidth=Math.min(1.5,.5+s/120)/s; c.stroke(G.riv); c.restore();
    c.globalAlpha=1; c.strokeStyle='#EBDDB8'; c.lineWidth=1.1/s; c.stroke(G.land);
    c.setTransform(D,0,0,D,0,0);
    names.forEach(function(n){ var p=xy(n.ll); c.font=(n.sea?'italic ':'')+'500 '+(n.sea?13:14)+'px '+n.font; c.textAlign='center'; c.textBaseline='middle'; if('letterSpacing' in c) c.letterSpacing=n.sp+'px'; var q=c.measureText(n.text).width/2+6; n.box=[p[0]-q,p[1]-10,p[0]+q,p[1]+10]; if(n.hide&&n.hide(n.box)) return; c.globalAlpha=n.sea?.7:.8; c.fillStyle=n.sea?'#A9C4BC':INK; c.fillText(n.text,p[0],p[1]); }); if('letterSpacing' in c) c.letterSpacing='0px'; c.globalAlpha=1;
    var col=TONE[tone];
    links.forEach(function(l){ var p=xy(l.ll); c.strokeStyle='#14201F'; c.lineWidth=1.4; c.beginPath(); c.moveTo(p[0],p[1]); c.lineTo(p[0]+l.dx,p[1]+l.dy); c.stroke(); });
    pts.forEach(function(q){ var p=xy(q.ll),near=99; if(q.here) pts.forEach(function(z){ if(z!==q&&z.here){ var v=xy(z.ll); near=Math.min(near,Math.hypot(v[0]-p[0],v[1]-p[1])); } }); var r=q.here?Math.max(3.4,Math.min(6.5,near/2-.5)):3; c.beginPath(); c.arc(p[0],p[1],r,0,7); if(!q.here){ c.fillStyle=INK; c.globalAlpha=.55; c.fill(); c.globalAlpha=1; return; }
      if(q.tie==='named'){ c.fillStyle=col; c.fill(); c.strokeStyle='#F6EFDC'; c.lineWidth=2; c.stroke(); }
      else { c.fillStyle='#F6EFDC'; c.fill(); c.strokeStyle=col; c.lineWidth=r<5?1.6:2.2; c.setLineDash(r<5?[2.2,1.6]:[3.4,2.5]); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(p[0],p[1],1.6,0,7); c.fillStyle=col; c.fill(); } }); }
  function go(q,now){ clamp(q); if(now||still){ cam=q; to=null; if(o.onmove) o.onmove(); if(o.onrest) o.onrest(); draw(); } else { from={x:cam.x,y:cam.y,s:cam.s}; to=q; t0=0; ask(); } }
  /* free = 가리지 않은 자리 {x,y,w,h}, pad = 이름표 몫 */
  function fit(lls,free,pad,max,now){ var x=lls.map(function(p){ return p[0]; }),y=lls.map(function(p){ return -merc(p[1]); }),a=Math.min.apply(0,x),b=Math.max.apply(0,x),e=Math.min.apply(0,y),f=Math.max.apply(0,y),
      s=Math.max(low(),Math.min(max,Math.max(40,free.w-pad[0]*2)/Math.max(b-a,.001),Math.max(40,free.h-pad[1]*2)/Math.max(f-e,.001)));
    go({s:s,x:(a+b)/2-(free.x+free.w/2-W/2)/s,y:(e+f)/2-(free.y+free.h/2-H/2)/s},now); }
  function zoomAt(k,px,py){ to=null; var s=Math.max(low(),Math.min(MAX,cam.s*k)),x=cam.x+(px-W/2)/cam.s,y=cam.y+(py-H/2)/cam.s; cam=clamp({s:s,x:x-(px-W/2)/s,y:y-(py-H/2)/s}); ask(); }
  function pan(dx,dy){ to=null; cam=clamp({s:cam.s,x:cam.x-dx/cam.s,y:cam.y-dy/cam.s}); ask(); }
  /* 손: 한 손가락 끌기, 두 손가락 확대, 바퀴 */
  var P={},last=null,moved=false; function two(){ var k=Object.keys(P); return k.length>1?[P[k[0]],P[k[1]]]:null; }
  cv.addEventListener('pointerdown',function(e){ P[e.pointerId]=[e.clientX,e.clientY]; cv.setPointerCapture(e.pointerId); last=null; moved=false; cv.style.cursor='grabbing'; });
  cv.addEventListener('pointermove',function(e){ var q=P[e.pointerId]; if(!q) return; var n=[e.clientX,e.clientY],r=cv.getBoundingClientRect(),t; P[e.pointerId]=n; t=two();
    if(t){ var d=Math.hypot(t[0][0]-t[1][0],t[0][1]-t[1][1]),m=[(t[0][0]+t[1][0])/2-r.left,(t[0][1]+t[1][1])/2-r.top]; if(last){ zoomAt(d/last.d,m[0],m[1]); pan(m[0]-last.m[0],m[1]-last.m[1]); } last={d:d,m:m}; }
    else pan(n[0]-q[0],n[1]-q[1]); moved=true; if(o.ontouch) o.ontouch(); });
  function up(e){ delete P[e.pointerId]; last=null; cv.style.cursor=''; if(moved&&!Object.keys(P).length&&o.onrest) o.onrest(); }
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  var wt=0; cv.addEventListener('wheel',function(e){ e.preventDefault(); var r=cv.getBoundingClientRect(); zoomAt(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.004),e.clientX-r.left,e.clientY-r.top); if(o.ontouch) o.ontouch(); clearTimeout(wt); wt=setTimeout(function(){ if(o.onrest) o.onrest(); },160); },{passive:false});
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) ask(); });
  return {load:load,xy:xy,fit:fit,pan:function(a,b){ pan(a,b); if(o.onrest) o.onrest(); },zoom:function(k){ zoomAt(k,W/2,H/2); if(o.onrest) o.onrest(); },
    size:function(a,b,d){ if(a===W&&b===H&&d===D) return; W=a; H=b; D=d; cv.width=Math.round(W*D); cv.height=Math.round(H*D); draw(); },
    open:function(v){ open=v; },   /* 판에 가리지 않아 지도가 보이는 자리 */
    points:function(p,t){ pts=p; tone=t; ask(); },links:function(l){ links=l; },   /* 그리지는 않는다. 움직일 때마다 불리므로 여기서 다시 그리면 끝없이 돈다 */
    redraw:ask,names:function(n){ names=n; ask(); },still:function(v){ still=v; },get cam(){ return cam; },get moving(){ return !!to; }};
};
})(window);
