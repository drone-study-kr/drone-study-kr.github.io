/* ═══════════════════════════════════════════════════════════════════
   우산노트 FX ⑧ timeline-gate.js · 스포 방지 타임라인 제어기  v1.0.1
   · 단독 동작(의존 파일 없음). 다른 fx-*.js 는 이 제어기의 진행률(0~100) 하나로 움직인다
   · 항로·화살표 실시간 선 그리기 / 핀·지명 순차 팝업 / 영토 색 번짐 / 4색 컬러 바 시크 / 다음 장면 이어재생
   · 아직 오지 않은 내용은 숨기는 것이 아니라 "그리지도, 문서에 쓰지도" 않는다
   · 같은 진행률은 언제나 같은 화면(되감기·건너뛰기·캡처 안전)
   ═══════════════════════════════════════════════════════════════════ */
(function(root){
'use strict';
var doc=root.document;
function clamp(v,a,b){ a=a==null?0:a; b=b==null?1:b; return v<a?a:(v>b?b:v); }
function mix(a,b,k){ return a+(b-a)*k; }
function ss(a,b,x){ x=clamp((x-a)/((b-a)||1e-9)); return x*x*(3-2*x); }
function hash(a,b){ var x=Math.sin(a*127.1+(b||0)*311.7)*43758.5453; return x-Math.floor(x); }
function back(k){ k=clamp(k); var c=1.9; return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2); }
function rgba(col,a){ var c=rgb(col); return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'; }
function rgb(col){ if(Array.isArray(col)) return col; var s=String(col||'#e3b85c').replace('#',''); if(s.length===3) s=s.replace(/./g,'$&$&'); var n=parseInt(s.slice(0,6),16); return isNaN(n)?[227,184,92]:[n>>16&255,n>>8&255,n&255]; }
/* 캣멀롬 곡선 · 길이 비율 자르기 */
function curve(P,n){ n=n||12; var o=[],N=P.length; if(N<3) n=Math.max(n,16); for(var i=0;i<N-1;i++){ var a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(N-1,i+2)]; for(var j=0;j<n;j++){ var t=j/n,t2=t*t,t3=t2*t; o.push([.5*(2*b[0]+(c[0]-a[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(3*b[0]-a[0]-3*c[0]+d[0])*t3),.5*(2*b[1]+(c[1]-a[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(3*b[1]-a[1]-3*c[1]+d[1])*t3)]); } } o.push(P[N-1]); return o; }
function lens(P){ var L=[0]; for(var i=1;i<P.length;i++) L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); return L; }
function cut(P,k){ var L=lens(P),m=L[L.length-1]*clamp(k),o=[P[0]]; for(var i=1;i<P.length;i++){ if(L[i]<=m) o.push(P[i]); else { var q=(m-L[i-1])/((L[i]-L[i-1])||1); o.push([mix(P[i-1][0],P[i][0],q),mix(P[i-1][1],P[i][1],q)]); break; } } return o; }
function inPoly(P,x,y){ var c=false; for(var i=0,j=P.length-1;i<P.length;j=i++) if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0]) c=!c; return c; }
var FONT='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",system-ui,sans-serif';
var INK='#f3ecdd', PAL=['#2fd6b0','#e3b85c','#f08a4b','#ff6f61'];
function text(c,s,x,y,px,col,al,w){ c.font=(w||700)+' '+px+'px '+FONT; c.textAlign=al||'center'; c.textBaseline='middle'; c.lineJoin='round'; c.lineWidth=px*.30; c.strokeStyle='rgba(4,8,16,.88)'; c.strokeText(s,x,y); c.fillStyle=col||INK; c.fillText(s,x,y); }
function trace(c,P,close){ c.beginPath(); for(var i=0;i<P.length;i++) i?c.lineTo(P[i][0],P[i][1]):c.moveTo(P[i][0],P[i][1]); if(close) c.closePath(); }

/* 5개국어 조작 문구 */
var UI={
 ko:{play:'재생',pause:'일시정지',again:'처음부터 다시 보기',track:'재생 위치',std:'표준',full:'풀 연출',q:'연출 품질',next:'다음 장면',sec:'초 뒤 재생',now:'지금 보기',back:'지도 보기',stay:'여기 머물기',load:'풀 연출을 불러오는 중',fail:'이 기기에서는 풀 연출을 열 수 없어 표준으로 이어집니다'},
 en:{play:'Play',pause:'Pause',again:'Watch again from the start',track:'Playback position',std:'Standard',full:'Cinematic',q:'Quality',next:'Next scene',sec:'s until it plays',now:'Watch now',back:'View map',stay:'Stay here',load:'Loading the cinematic version',fail:'This device cannot open the cinematic version, so Standard continues'},
 ja:{play:'再生',pause:'一時停止',again:'最初からもう一度',track:'再生位置',std:'標準',full:'フル演出',q:'演出の品質',next:'次の場面',sec:'秒後に再生',now:'今すぐ見る',back:'地図を見る',stay:'ここに留まる',load:'フル演出を読み込み中',fail:'この端末ではフル演出を開けないため、標準で続けます'},
 'zh-TW':{play:'播放',pause:'暫停',again:'從頭再看一次',track:'播放位置',std:'標準',full:'完整演出',q:'演出品質',next:'下一個場景',sec:'秒後播放',now:'立即觀看',back:'查看地圖',stay:'留在這裡',load:'正在載入完整演出',fail:'此裝置無法開啟完整演出，將以標準模式繼續'},
 'zh-CN':{play:'播放',pause:'暂停',again:'从头再看一次',track:'播放位置',std:'标准',full:'完整演出',q:'演出质量',next:'下一个场景',sec:'秒后播放',now:'立即观看',back:'查看地图',stay:'留在这里',load:'正在加载完整演出',fail:'此设备无法打开完整演出，将以标准模式继续'}};

var CSS='.utg-host{position:relative}.utg-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}'+
'.utg-bar{position:absolute;z-index:8;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px 12px;max-width:860px;margin:0 auto;padding:8px 12px 8px 9px;border:1px solid rgba(224,196,132,.22);border-radius:14px;background:rgba(8,14,25,.86);color:#f1eadb;box-shadow:0 8px 24px rgba(0,0,0,.34);font-family:'+FONT.replace(/"/g,"'")+';user-select:none;-webkit-user-select:none}'+
'.utg-bar.utg-out{position:relative;left:auto;right:auto;bottom:auto;max-width:none;margin:10px 0 0}'+
'.utg-bar button,.utg-next button{font-family:inherit;cursor:pointer}.utg-play{width:42px;height:42px;padding:0;display:grid;place-items:center;border-radius:50%;border:1px solid #e3b85c;background:#e3b85c;color:#141a26}.utg-bar .utg-play svg{position:static!important;inset:auto!important;width:24px!important;height:24px!important;margin:0!important;transform:none!important;opacity:1!important;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round;display:block}'+
'.utg-top{display:flex;align-items:baseline;gap:10px;font-size:13px;line-height:1.3;white-space:nowrap}.utg-ph{font-weight:700;overflow:hidden;text-overflow:ellipsis}.utg-date{color:#bdb5a4;font-weight:500;overflow:hidden;text-overflow:ellipsis}.utg-pct{margin-left:auto;font-variant-numeric:tabular-nums;font-weight:700}'+
'.utg-track{position:relative;height:26px;cursor:pointer;touch-action:none;outline-offset:3px;border-radius:6px}.utg-s{position:absolute;top:10px;height:6px;padding-right:3px;box-sizing:border-box}.utg-s::before{content:"";position:absolute;inset:0 3px 0 0;border-radius:3px;background:rgba(255,255,255,.17)}.utg-s u{position:relative;display:block;height:100%;width:0;border-radius:3px;max-width:100%}'+
'.utg-k{position:absolute;top:5px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.55);pointer-events:none}'+
'.utg-q{display:flex;padding:3px;gap:2px;border:1px solid rgba(224,196,132,.26);border-radius:11px;background:rgba(255,255,255,.04)}.utg-q button{min-height:36px;padding:0 12px;border:0;border-radius:8px;background:none;color:#bfb7a6;font-size:13px;font-weight:600;white-space:nowrap}.utg-q button[aria-checked=true]{background:#e3b85c;color:#141a26}'+
'.utg-cap{grid-column:1/-1;margin:0;padding:1px 4px 2px;font-size:14px;line-height:1.5;min-height:1.5em;color:#efe8d9;text-wrap:balance;word-break:keep-all}'+
'.utg-bar :is(button,.utg-track):focus-visible,.utg-next button:focus-visible{outline:2px solid #ffe2a0;outline-offset:2px}'+
'.utg-nar .utg-bar{left:8px;right:8px;gap:2px 9px;padding:7px 9px}.utg-nar .utg-q button{padding:0 9px;font-size:12px}.utg-nar .utg-date{display:none}.utg-nar .utg-cap{font-size:13px;min-height:3em}'+
'.utg-msg{position:absolute;z-index:9;left:50%;top:40%;transform:translate(-50%,-50%);max-width:80%;padding:10px 16px;border-radius:12px;background:rgba(8,14,25,.9);border:1px solid rgba(224,196,132,.28);color:#f1eadb;font:500 14px/1.5 '+FONT.replace(/"/g,"'")+';text-align:center;opacity:0;pointer-events:none;transition:opacity .25s;word-break:keep-all}.utg-msg.on{opacity:1}'+
'.utg-next{position:absolute;z-index:9;right:12px;top:calc(12px + var(--utg-top,0px));width:min(300px,calc(100% - 24px));box-sizing:border-box;padding:14px 16px;border-radius:14px;background:rgba(8,14,25,.92);border:1px solid rgba(224,196,132,.34);color:#f1eadb;font-family:'+FONT.replace(/"/g,"'")+';box-shadow:0 8px 24px rgba(0,0,0,.4)}.utg-next[hidden]{display:none}.utg-next p{margin:0;font-size:13px;color:#bdb5a4}.utg-next b{display:block;margin:3px 0 11px;font-size:16px;line-height:1.4;word-break:keep-all}.utg-next div{display:flex;gap:8px}.utg-next button{flex:1;min-height:40px;border-radius:9px;border:1px solid rgba(224,196,132,.34);background:none;color:#f1eadb;font-size:13px;font-weight:600}.utg-next button:first-child{background:#e3b85c;border-color:#e3b85c;color:#141a26}'+
'@media (prefers-reduced-motion:reduce){.utg-msg{transition:none}}';
function style(){ if(doc.getElementById('utg-css')) return; var s=doc.createElement('style'); s.id='utg-css'; s.textContent=CSS; doc.head.appendChild(s); }
function mk(t,c,p){ var e=doc.createElement(t); if(c) e.className=c; if(p) p.appendChild(e); return e; }
var IC={play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',pause:'<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>',again:'<path d="M5 12a7 7 0 1 0 2.4-5.3M5 4.5V8h3.5"/>'};

/* 날짜변경선을 넘는 좌표를 이어 붙인다: 170 → -170 을 170 → 190 으로 */
function unwrap(P){ var o=[P[0].slice()]; for(var i=1;i<P.length;i++){ var x=P[i][0],q=o[i-1][0]; while(x-q>180) x-=360; while(x-q<-180) x+=360; o.push([x,P[i][1]]); } return o; }
/* ═ 공통 자료 다듬기 ═ */
function num(v,d){ return typeof v==='number'&&isFinite(v)?v:d; }
function rings(co){ if(!co||!co.length) return []; return typeof co[0][0]==='number'?[co]:co; }
function norm(cfg){ cfg=cfg||{}; var c={}; for(var k in cfg) c[k]=cfg[k];
  var ph=(cfg.phases&&cfg.phases.length?cfg.phases:[{endPct:25},{endPct:50},{endPct:75},{endPct:100}]), a=0;
  c.phases=ph.map(function(p,i){ var e=i===ph.length-1?100:num(p.endPct,(i+1)/ph.length*100); var o={a:a,b:e,name:p.name||'',color:p.color||PAL[i%4]}; a=e; return o; });
  c.steps=(cfg.steps||[]).map(function(s){ return {at:num(s.atPct,num(s.startPct,0)),date:s.date||'',text:s.text||''}; }).sort(function(a,b){ return a.at-b.at; });
  c.routes=(cfg.routes||[]).filter(function(r){ return r.coords&&r.coords.length>1; }).map(function(r){ var o={}; for(var k in r) o[k]=r[k]; o.startPct=num(r.startPct,0); o.endPct=Math.max(o.startPct+.01,num(r.endPct,100)); o.color=r.color||PAL[1]; o.pts=curve(unwrap(r.direction==='reverse'?r.coords.slice().reverse():r.coords),14); return o; });
  c.pins=(cfg.pins||[]).map(function(p){ var o={}; for(var k in p) o[k]=p[k]; o.startPct=num(p.startPct,num(p.atPct,0)); o.ll=p.coords?(typeof p.coords[0]==='number'?p.coords:p.coords[0]):p.coord; o.color=p.color||PAL[1]; return o; }).filter(function(p){ return p.ll; });
  c.territories=(cfg.territories||[]).filter(function(t){ return t.coords; }).map(function(t){ var o={}; for(var k in t) o[k]=t[k]; o.startPct=num(t.startPct,0); o.endPct=Math.max(o.startPct+.01,num(t.endPct,100)); o.rings=rings(t.coords).map(unwrap); o.color=t.color||PAL[3]; var s=[0,0],n=0; o.rings[0].forEach(function(q){ s[0]+=q[0];s[1]+=q[1];n++; }); o.origin=t.origin||[s[0]/n,s[1]/n]; return o; });
  return c; }
function prog(o,p){ return clamp((p-o.startPct)/(o.endPct-o.startPct)); }
function fade(o,p,w){ return o.untilPct==null?1:1-ss(o.untilPct,o.untilPct+(w||4),p); }

/* ═ 그리기 ═  env: {u 글자 배율, landClip(c) 해안선으로 자르기, tex 3D 바닥에 칠하는 중} */
function drawTerritories(c,pr,cfg,p,env){
  cfg.territories.forEach(function(t,ti){ var show=num(t.showPct,t.from?0:t.startPct); if(p<show) return; var R=t.rings.map(function(r){ return r.map(function(q){ var o=pr(q[0],q[1]); return [o.x,o.y,o.f]; }); }); if(R[0].some(function(q){ return q[2]===0; })&&!env.tex) return;
    var k=prog(t,p), A=(t.opacity==null?.50:t.opacity)*fade(t,p)*(env.tex?1.15:1), O=pr(t.origin[0],t.origin[1]), far=0; R.forEach(function(r){ r.forEach(function(q){ far=Math.max(far,Math.hypot(q[0]-O.x,q[1]-O.y)); }); }); if(A<=.004) return;
    c.save(); c.beginPath(); R.forEach(function(r){ r.forEach(function(q,i){ i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); }); c.closePath(); }); c.clip('evenodd'); if(env.landClip&&t.clipLand!==false) env.landClip(c);
    if(t.from){ c.fillStyle=rgba(t.from,A*.82); c.fillRect(-1e4,-1e4,3e4,3e4); }
    if(k>0){ var e=Math.pow(k,1.15), mode=t.mode||'radial'; c.beginPath();
      if(mode==='fade'){ c.globalAlpha=ss(0,1,k); c.rect(-1e4,-1e4,3e4,3e4); }
      else if(mode==='sweep'){ var d=(typeof t.direction==='number'?t.direction:90)*Math.PI/180, dx=Math.sin(d),dy=-Math.cos(d),m=-1e9,n=1e9; R.forEach(function(r){ r.forEach(function(q){ var v=q[0]*dx+q[1]*dy; m=Math.max(m,v); n=Math.min(n,v); }); }); var f=mix(n,m,e), w=(m-n)*.045, base=[]; for(var s=-24;s<=24;s++){ var l=s/24*far*2.2, j=f+(Math.sin(s*1.7+ti)+Math.sin(s*.6+ti*3))*w*(1-Math.abs(2*e-1)*.6)*.6; var cx0=(O.x*-dy+O.y*dx)+l; base.push([dx*j-dy*cx0,dy*j+dx*cx0]); } base.forEach(function(q,i){ i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); }); var z=base[base.length-1],y=base[0]; c.lineTo(z[0]-dx*far*5,z[1]-dy*far*5); c.lineTo(y[0]-dx*far*5,y[1]-dy*far*5); c.closePath(); }
      else { var r0=far*e*1.12; for(var i=0;i<=90;i++){ var a=i/90*6.28318, no=1+(Math.sin(a*3+ti*2)*.10+Math.sin(a*7+ti)*.06+Math.sin(a*13+ti*5)*.03)*(1-e*.6); var X=O.x+Math.cos(a)*r0*no,Y=O.y+Math.sin(a)*r0*no; i?c.lineTo(X,Y):c.moveTo(X,Y); } }
      if(t.from){ c.save(); c.globalCompositeOperation='destination-out'; c.fillStyle='rgba(0,0,0,'+(env.tex?1:0)+')'; c.fill(); c.restore(); }
      c.fillStyle=rgba(t.color,A); c.fill(); if(k<1&&mode!=='fade'){ var g=env.tex?1.5:1; [[13,.16],[7,.28],[2.6,.95]].forEach(function(q,i){ c.lineWidth=q[0]*g*(env.u||1); c.strokeStyle=i===2?rgba([255,232,190],q[1]*A*1.7):rgba(t.color,q[1]*A*2); c.stroke(); }); } }
    c.restore(); c.save(); if(env.landClip&&t.clipLand!==false) env.landClip(c); c.globalAlpha=fade(t,p)*(t.from?1:ss(.8,1,k)); c.lineJoin='round'; R.forEach(function(r){ trace(c,r,true); c.lineWidth=(env.tex?2.2:1.4)*(env.u||1); c.strokeStyle=rgba(k>.6||!t.from?t.color:t.from,.75); c.stroke(); }); c.restore(); }); }
function arrowHead(c,x,y,a,w,col){ c.save(); c.translate(x,y); c.rotate(a); c.beginPath(); c.moveTo(w*2.9,0); c.lineTo(-w*1.6,w*2.0); c.lineTo(-w*.6,0); c.lineTo(-w*1.6,-w*2.0); c.closePath(); c.fillStyle=col; c.strokeStyle='rgba(5,10,20,.7)'; c.lineWidth=1.6; c.stroke(); c.fill(); c.restore(); }
function drawRoutes(c,pr,cfg,p,env){ var u=env.u||1, T=env.T||0;
  cfg.routes.forEach(function(r,ri){ if(p<=r.startPct) return; var k=prog(r,p), al=fade(r,p); if(al<=.01) return; var P=[]; for(var i=0;i<r.pts.length;i++){ var o=pr(r.pts[i][0],r.pts[i][1],r.lift||0); if(o.f) P.push([o.x,o.y]); } if(P.length<2) return;
    var Q=cut(P,k), n=Q.length, e=Q[n-1], b=Q[Math.max(0,n-3)], a=n>1?Math.atan2(e[1]-b[1],e[0]-b[0]):0, w=(r.width||4)*u, sea=r.style==='sea'||r.style==='road'; c.save(); c.globalAlpha=al*(k>=1?.86:1); c.lineCap=c.lineJoin='round';
    trace(c,Q); c.strokeStyle='rgba(5,10,20,.55)'; c.lineWidth=w+3.4*u; c.stroke();
    var g=c.createLinearGradient(P[0][0],P[0][1],e[0],e[1]||e[0]+1); g.addColorStop(0,rgba(r.color,.30)); g.addColorStop(.55,rgba(r.color,.95)); g.addColorStop(1,rgba(r.color,1)); c.strokeStyle=g; c.lineWidth=w; if(r.dash||sea) c.setLineDash([w*1.9,w*1.7]); trace(c,Q); c.stroke(); c.setLineDash([]);
    if(k<1){ var tail=cut(Q.slice().reverse(),Math.min(1,46*u/(lens(Q)[n-1]||1))); trace(c,tail); c.strokeStyle='rgba(255,244,214,.8)'; c.lineWidth=w*.55; c.stroke(); var gl=c.createRadialGradient(e[0],e[1],0,e[0],e[1],w*5); gl.addColorStop(0,rgba(r.color,.75)); gl.addColorStop(1,rgba(r.color,0)); c.fillStyle=gl; c.beginPath(); c.arc(e[0],e[1],w*5,0,7); c.fill(); }
    if(r.flow||r.direction==='both'){ var L=lens(Q)[n-1], m=Math.max(1,Math.round(L/(64*u))); for(var j=0;j<m;j++){ for(var s=0;s<(r.direction==='both'?2:1);s++){ var f=((j+T*.42)/m)%1; if(s) f=1-f; var z=cut(Q,f), y=z[z.length-1]; c.beginPath(); c.arc(y[0],y[1],w*.62,0,7); c.fillStyle=s?'#bfe6ff':'#fff3cf'; c.fill(); } } }
    if(r.head!==false) arrowHead(c,e[0],e[1],a,w,r.color); if(r.direction==='both'&&k>=1&&r.head!==false){ var h=Q[Math.min(2,n-1)]; arrowHead(c,Q[0][0],Q[0][1],Math.atan2(Q[0][1]-h[1],Q[0][0]-h[0]),w,r.color); }
    var lb=env.tx(r.label); if(lb&&k>.35){ var mid=cut(Q,.5), q=mid[mid.length-1]; c.globalAlpha*=ss(.35,.55,k); env.label(c,lb,q[0],q[1]-15*u,13*u,INK); } c.restore(); }); }
var GL={city:function(c,r){ c.moveTo(-r*.45,r*.4); c.lineTo(-r*.45,-r*.1); c.lineTo(0,-r*.5); c.lineTo(r*.45,-r*.1); c.lineTo(r*.45,r*.4); c.closePath(); },
 battle:function(c,r){ c.moveTo(-r*.45,-r*.45); c.lineTo(r*.45,r*.45); c.moveTo(r*.45,-r*.45); c.lineTo(-r*.45,r*.45); },
 fort:function(c,r){ c.moveTo(-r*.5,r*.45); c.lineTo(-r*.5,-r*.4); c.lineTo(-r*.25,-r*.4); c.lineTo(-r*.25,-r*.15); c.lineTo(r*.25,-r*.15); c.lineTo(r*.25,-r*.4); c.lineTo(r*.5,-r*.4); c.lineTo(r*.5,r*.45); c.closePath(); },
 ship:function(c,r){ c.moveTo(-r*.55,r*.15); c.lineTo(r*.55,r*.15); c.lineTo(r*.32,r*.48); c.lineTo(-r*.32,r*.48); c.closePath(); c.moveTo(0,r*.1); c.lineTo(0,-r*.6); c.lineTo(r*.42,-r*.05); c.lineTo(0,-r*.05); },
 star:function(c,r){ for(var i=0;i<10;i++){ var a=i*Math.PI/5-Math.PI/2,q=i%2?r*.26:r*.62; i?c.lineTo(Math.cos(a)*q,Math.sin(a)*q):c.moveTo(Math.cos(a)*q,Math.sin(a)*q); } c.closePath(); }};
function drawPins(c,pr,cfg,p,env){ var u=env.u||1, D=env.dur||30;
  cfg.pins.forEach(function(q){ if(p<q.startPct) return; var al=fade(q,p,2.5); if(al<=.01) return; var o=pr(q.ll[0],q.ll[1],q.lift||0); if(!o.f||o.x<-30||o.y<-30||o.x>env.W+30||o.y>env.H+30) return; var t=(p-q.startPct)/100*D, k=q.startPct<=0?1:back(t/.55), r=(q.size||9.5)*u; c.save(); c.globalAlpha=al; c.translate(o.x,o.y);
    if(q.startPct>0&&t<2.2){ var z=t/2.2; c.beginPath(); c.arc(0,0,r*(1+z*3.4),0,7); c.strokeStyle=rgba(q.color,(1-z)*.9); c.lineWidth=2.2*u; c.stroke(); }
    c.save(); c.scale(k,k); if(q.icon!=='text'&&q.icon!=='label'){ c.shadowColor='rgba(0,0,0,.6)'; c.shadowBlur=r*.7; c.beginPath(); c.arc(0,0,r,0,7); c.fillStyle='#0d1626'; c.fill(); c.shadowColor='transparent'; c.lineWidth=Math.max(1.8,r*.2); c.strokeStyle=q.color; c.stroke(); c.beginPath(); if(GL[q.icon]){ GL[q.icon](c,r); c.lineWidth=1.7*u; c.stroke(); } else { c.arc(0,0,r*.38,0,7); c.fillStyle=q.color; c.fill(); } } c.restore(); c.restore();
    var s=env.tx(q.label); if(s){ c.save(); c.globalAlpha=al*(q.startPct<=0?1:ss(.12,.5,t)); env.label(c,s,o.x,o.y,(q.font||14)*u,q.icon==='text'||q.icon==='label'?q.color:INK,q.icon==='text'?0:r+6*u,q.side,env.tx(q.sub)); c.restore(); } }); }

/* ═══ 제어기 ═══ */
function create(host,cfg,opt){
  opt=opt||{}; style(); var ev={}, S={p:0,playing:false,hold:false,q:opt.quality||(cfg&&cfg.quality)||'std',step:-1,phase:-1,W:0,H:0,dpr:1,dirty:true,dead:false,done:false}, C=norm(cfg), lang=opt.lang||doc.documentElement.getAttribute('lang')||'ko', proj=opt.project||null, land=opt.landClip||null;
  var reduce=false; try{ reduce=root.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  if(getComputedStyle(host).position==='static') host.classList.add('utg-host');
  var cv=mk('canvas','utg-cv',host), cx=cv.getContext('2d'); cv.setAttribute('aria-hidden','true');
  function tx(v){ if(v==null) return ''; return typeof v==='object'?(v[lang]||v.ko||v.en||''):String(v); }
  function L(){ return UI[lang]||UI.ko; }
  /* 바 */
  var bar,B={}; if(opt.bar!==false){ bar=mk('div','utg-bar',opt.barHost||host); if(opt.barHost) bar.classList.add('utg-out'); bar.setAttribute('role','group');
    B.play=mk('button','utg-play',bar); B.play.type='button'; var mid=mk('div','',bar), top=mk('div','utg-top',mid); B.ph=mk('span','utg-ph',top); B.date=mk('span','utg-date',top); B.pct=mk('span','utg-pct',top); B.track=mk('div','utg-track',mid); B.track.tabIndex=0; B.track.setAttribute('role','slider'); B.track.setAttribute('aria-valuemin','0'); B.track.setAttribute('aria-valuemax','100');
    /* 화질 고르기는 ⚙ 설정 한 곳에만 둔다: 막대에 붙이지 않는다 */ B.q=doc.createElement('div'); B.q.className='utg-q'; B.q.setAttribute('role','radiogroup'); ['std','full'].forEach(function(q){ var b=mk('button','',B.q); b.type='button'; b.setAttribute('role','radio'); b.setAttribute('data-q',q); b.onclick=function(){ api.quality(q); }; }); 
    if(opt.caption!==false){ B.cap=mk('p','utg-cap',bar); B.cap.setAttribute('aria-live','polite'); }
    B.play.onclick=function(){ api.toggle(); };
    var was=false,drag=false, at=function(e){ var r=B.track.getBoundingClientRect(); if(r.height>r.width*1.5&&B.segs.length>1){ /* 화면을 돌려 보는 가로 모드 */ var y=clamp((e.clientY-r.top)/r.height), up=B.segs[0].parentNode.getBoundingClientRect().top>B.segs[B.segs.length-1].parentNode.getBoundingClientRect().top; return (up?1-y:y)*100; } return clamp((e.clientX-r.left)/r.width)*100; };
    B.track.addEventListener('pointerdown',function(e){ if(e.button) return; drag=true; was=S.playing; S.playing=false; try{ B.track.setPointerCapture(e.pointerId); }catch(x){} api.seek(at(e)); });
    B.track.addEventListener('pointermove',function(e){ if(drag) api.seek(at(e)); });
    ['pointerup','pointercancel'].forEach(function(n){ B.track.addEventListener(n,function(){ if(!drag) return; drag=false; if(was&&S.p<100) api.play(); }); });
    B.track.addEventListener('keydown',function(e){ var d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10}[e.key]; if(d) api.seek(S.p+d*(e.shiftKey?5:1)); else if(e.key==='Home') api.seek(0); else if(e.key==='End') api.seek(100); else if(e.key===' '||e.key==='Enter') api.toggle(); else return; e.preventDefault(); }); }
  var msg=mk('div','utg-msg',host), mt=0, card=mk('div','utg-next',host), cdt=0; card.hidden=true; msg.setAttribute('role','status');
  function segs(){ if(!bar) return; B.track.textContent=''; B.segs=C.phases.map(function(f){ var s=mk('i','utg-s',B.track),u=mk('u','',s); s.style.left=f.a+'%'; s.style.width=(f.b-f.a)+'%'; u.style.background=f.color; return u; }); B.k=mk('i','utg-k',B.track); }
  function phaseAt(p){ for(var i=0;i<C.phases.length;i++) if(p<C.phases[i].b) return i; return C.phases.length-1; }
  function stepAt(p){ var k=-1; C.steps.forEach(function(s,i){ if(p>=s.at) k=i; }); return k; }
  function set(e,s){ if(e&&e.textContent!==s) e.textContent=s; }
  function paint(){ if(!bar) return; var t=L(), i=phaseAt(S.p), f=C.phases[i], s=C.steps[stepAt(S.p)], a=S.p>=100?'again':(S.playing?'pause':'play'), pc=Math.floor(S.p+1e-6);
    if(B.play.getAttribute('data-i')!==a){ B.play.setAttribute('data-i',a); B.play.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[a]+'</svg>'; } B.play.setAttribute('aria-label',t[a]); B.play.title=t[a];
    var nm=('①②③④⑤⑥⑦⑧'.charAt(i)+' '+tx(f.name)).trim(); set(B.ph,nm); B.ph.style.color=f.color; set(B.date,s?tx(s.date):''); set(B.pct,pc+'%'); if(B.cap) set(B.cap,s?tx(s.text):'');
    B.segs.forEach(function(u,j){ var g=C.phases[j]; u.style.width=(clamp((S.p-g.a)/(g.b-g.a))*100).toFixed(2)+'%'; }); B.k.style.left=S.p.toFixed(3)+'%';
    B.track.setAttribute('aria-label',t.track); B.track.setAttribute('aria-valuenow',pc); B.track.setAttribute('aria-valuetext',pc+'% · '+nm); B.q.setAttribute('aria-label',t.q);
    Array.prototype.forEach.call(B.q.children,function(b){ var q=b.getAttribute('data-q'),on=q===S.q; set(b,t[q]); b.setAttribute('aria-checked',on?'true':'false'); b.tabIndex=on?0:-1; }); }
  /* 문서 요소 가리기: data-gate-at="40" (이상이면 보임) · data-gate-until="80" */
  function dom(){ var z=opt.scope||doc; Array.prototype.forEach.call(z.querySelectorAll('[data-gate-at],[data-gate-until]'),function(e){ var a=parseFloat(e.getAttribute('data-gate-at')),b=parseFloat(e.getAttribute('data-gate-until')); var on=(isNaN(a)||S.p>=a)&&(isNaN(b)||S.p<b); if(e.hidden===on) e.hidden=!on; }); }
  function emit(n,d){ (ev[n]||[]).slice().forEach(function(f){ try{ f(d); }catch(e){ if(root.console) console.error('[timeline-gate] '+n,e); } }); }
  function dur(){ var d=C.duration; return Math.max(1,typeof d==='object'&&d?num(d[S.q],30):num(d,30)); }
  /* 이름표: 겹치면 다른 쪽으로 비켜 놓고, 자리가 없으면 그리지 않는다 */
  var boxes=[]; function label(c,s,x,y,px,col,gap,side,sub){ c.font='700 '+px+'px '+FONT; var w=c.measureText(s).width, h=px*(sub?2.5:1.3), P; if(sub) { c.font='500 '+px*.82+'px '+FONT; w=Math.max(w,c.measureText(sub).width); }
    if(gap==null||gap===0) P=[[x-w/2,y-h/2,'center']]; else { P={right:[x+gap,y-h/2,'left'],left:[x-gap-w,y-h/2,'right'],top:[x-w/2,y-gap-h,'center'],bottom:[x-w/2,y+gap,'center']}; var K=[side||'right','right','left','bottom','top']; P=K.map(function(k){ return P[k]||P.right; }); }
    for(var i=0;i<P.length;i++){ var q=P[i], b=[q[0]-3,q[1]-1,q[0]+w+3,q[1]+h+1]; if((b[0]<2||b[2]>S.W-2||b[1]<2||b[3]>S.H-api.pad)&&gap) continue; if(boxes.some(function(z){ return b[0]<z[2]&&b[2]>z[0]&&b[1]<z[3]&&b[3]>z[1]; })) continue; boxes.push(b); var X=q[2]==='left'?q[0]:(q[2]==='right'?q[0]+w:q[0]+w/2), Y=q[1]+px*.65; text(c,s,X,Y,px,col,q[2]); if(sub) text(c,sub,X,Y+px*1.15,px*.82,'#c9c1b0',q[2],500); return true; } return false; }
  function env(){ var u=clamp(Math.min(S.W,S.H*1.5)/760,.82,1.35); return {W:S.W,H:S.H,u:u,T:S.p/100*dur(),dur:dur(),tx:tx,label:label,landClip:land,pct:S.p}; }
  function render(){ if(S.dead||!S.W) return; boxes=[]; cx.setTransform(S.dpr,0,0,S.dpr,0,0); cx.clearRect(0,0,S.W,S.H); var E=env();
    if(api.renderer) api.renderer(cx,E); else if(proj){ drawTerritories(cx,proj,C,S.p,E); drawRoutes(cx,proj,C,S.p,E); drawPins(cx,proj,C,S.p,E); } }
  function state(){ var i=stepAt(S.p); return {pct:S.p,playing:S.playing,quality:S.q,phase:phaseAt(S.p),step:i,seconds:S.p/100*dur(),duration:dur(),done:S.p>=100}; }
  function tick(){ if(S.dead) return; var i=stepAt(S.p), f=phaseAt(S.p); if(i!==S.step){ S.step=i; emit('step',{index:i,step:C.steps[i]||null,revealed:C.steps.slice(0,i+1)}); } if(f!==S.phase){ S.phase=f; emit('phase',{index:f,name:tx(C.phases[f].name)}); } if(S.p<100){ S.done=false; hideNext(); } paint(); dom(); emit('tick',state()); render(); S.dirty=false; }
  function hideNext(){ clearInterval(cdt); cdt=0; card.hidden=true; card.textContent=''; }
  /* 끝: 다음 장면 이어재생. 제목은 끝난 뒤에만 문서에 쓴다 */
  function finish(auto,again){ if(S.done) return; S.done=true; if(!again) emit('complete',state()); var n=C.next; if(!n) return; var t=L(), left=Math.max(1,Math.round(num(n.delay,5))), a=auto&&n.auto!==false&&!reduce; card.textContent=''; var p=mk('p','',card), b=mk('b','',card), d=mk('div','',card), go=mk('button','',d), st; b.textContent=tx(n.label)||t.next; go.type='button'; go.textContent=t.now; go.onclick=fire; if(a){ st=mk('button','',d); st.type='button'; st.textContent=t.stay; st.onclick=function(){ clearInterval(cdt); cdt=0; st.remove(); p.textContent=t.next; }; }
    var line=function(){ p.textContent=a&&cdt!==0?t.next+' · '+left+t.sec:t.next; }; card.hidden=false; if(a){ cdt=setInterval(function(){ if(S.dead) return clearInterval(cdt); if(--left<=0) fire(); else line(); },1000); } line(); }
  function fire(){ var n=C.next; hideNext(); emit('next',n); if(opt.onNext) opt.onNext(n); }
  var last=0; function loop(ts){ if(S.dead) return; root.requestAnimationFrame(loop); if(doc.hidden){ last=0; return; } var dt=last?Math.min(120,ts-last):0; last=ts; if(S.playing&&!S.hold){ S.p=Math.min(100,S.p+dt/10/dur()*(api.rate||1)); if(S.p>=100) S.playing=false; tick(); if(S.p>=100) finish(true); } else if(S.dirty) tick(); }
  function size(){ var w=host.clientWidth,h=host.clientHeight; if(w<8||h<8) return; S.W=w; S.H=h; S.dpr=opt.dpr||Math.min(root.devicePixelRatio||1,api.mobile?1.5:2); cv.width=Math.round(w*S.dpr); cv.height=Math.round(h*S.dpr); host.classList.toggle('utg-nar',w<600); api.pad=bar&&!opt.barHost?bar.offsetHeight+18:8; emit('resize',{W:w,H:h,dpr:S.dpr}); S.dirty=true; }
  var mobile=false; try{ mobile=root.matchMedia('(pointer:coarse)').matches||Math.min(root.screen.width,root.innerWidth)<820; }catch(e){}
  var api={ version:'1.0', el:cv, bar:bar, rate:1, pad:90, mobile:mobile, reduce:reduce, renderer:null, S:S,
    on:function(n,f){ (ev[n]=ev[n]||[]).push(f); return api; }, off:function(n,f){ ev[n]=(ev[n]||[]).filter(function(g){ return g!==f; }); return api; },
    play:function(){ if(S.p>=100){ S.p=0; } S.playing=true; hideNext(); tick(); emit('play'); return api; }, pause:function(){ S.playing=false; paint(); emit('pause'); return api; }, toggle:function(){ return S.playing?api.pause():api.play(); }, restart:function(){ S.p=0; return api.play(); },
    seek:function(p){ S.p=clamp(+p||0,0,100); tick(); if(S.p>=100){ S.playing=false; paint(); finish(false); } return api; },
    hold:function(b){ S.hold=!!b; return api; }, quality:function(q){ if(q&&q!==S.q){ S.q=q==='full'?'full':'std'; paint(); emit('quality',S.q); S.dirty=true; } return S.q; },
    next:fire, say:function(s,ms){ msg.textContent=s||''; msg.classList.toggle('on',!!s); clearTimeout(mt); if(ms) mt=setTimeout(function(){ msg.classList.remove('on'); },ms); }, ui:L,
    lang:function(l){ if(l){ lang=l; S.step=-1; paint(); S.dirty=true; if(!card.hidden&&S.p>=100){ hideNext(); S.done=false; finish(false,true); } } return lang; }, tx:tx, state:state, dur:dur, cfg:function(){ return C; },
    revealed:function(){ var p=S.p, f=function(o){ return p>=num(o.showPct,o.startPct); }; return {steps:C.steps.filter(function(s){ return p>=s.at; }),pins:C.pins.filter(f),routes:C.routes.filter(f),territories:C.territories.filter(f)}; },
    setConfig:function(c){ C=norm(c); S.p=0; S.step=S.phase=-1; S.done=false; S.playing=false; hideNext(); segs(); size(); tick(); return api; }, setProjector:function(f){ proj=f; S.dirty=true; return api; }, setLandClip:function(f){ land=f; S.dirty=true; return api; },
    env:env, redraw:function(){ S.dirty=true; tick(); return api; },
    drawTerritories:function(c,pr,E){ drawTerritories(c,pr,C,S.p,E); }, drawRoutes:function(c,pr,E){ drawRoutes(c,pr,C,S.p,E); }, drawPins:function(c,pr,E){ drawPins(c,pr,C,S.p,E); },
    destroy:function(){ S.dead=true; hideNext(); clearTimeout(mt); if(ro) ro.disconnect(); root.removeEventListener('resize',size); [cv,bar,msg,card].forEach(function(e){ e&&e.remove(); }); ev={}; } };
  segs(); size(); var ro=root.ResizeObserver?new ResizeObserver(size):null; if(ro) ro.observe(host); root.addEventListener('resize',size);
  tick(); size(); root.requestAnimationFrame(loop);
  if((cfg&&cfg.autoplay||opt.autoplay)&&!reduce&&opt.autoplay!==false) S.playing=true;
  return api; }

root.UsanTimelineGate={ version:'1.0', create:create, normalize:norm, util:{clamp:clamp,mix:mix,ss:ss,hash:hash,back:back,rgb:rgb,rgba:rgba,curve:curve,cut:cut,lens:lens,inPoly:inPoly,unwrap:unwrap,text:text,trace:trace,arrowHead:arrowHead,FONT:FONT,PAL:PAL,INK:INK} };
})(window);
