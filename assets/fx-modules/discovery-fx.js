/* ═══════════════════════════════════════════════════════════════════
   우산노트 · 대항해시대 2~8장면 하이라이트 연출 연결부  v1.0 (2026-12-30)
   · 순차 공개(discovery-gate.js)의 진행률을 그대로 따라가며, 정한 구간에서만 fx-modules(해전·항해, 전파·교류) 연출을 지도 위에 덮는다
   · 배가 가는 길은 새로 그리지 않고 지금 지도의 항로(EXPLORATION_GLOBE.lanes)를 잘라 쓴다. 그래서 육지를 지나지 않는다
   · 품질은 1장면(1453)과 하나로 묶는다. 표준 = 2D, 풀 연출 = fx-three.js 를 처음 고를 때만 내려받는다
   · 탐험 모드, 음성 해설 중, 60초 미리보기, '동작 줄이기'에서는 끼어들지 않는다
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var doc=document, root=doc.documentElement, BASE=(doc.currentScript&&doc.currentScript.src||'').replace(/[^\/]*$/,''), RAD=Math.PI/180;
if(/[?&]preview=60(?:&|$)/.test(location.search)) return; try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
var DUR=[0,30,36,34,36,40,38,36], LSQ='usannote_siege_quality_v1';
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function sail(n,o){ return function(L){ var a=[{module:'naval',type:'fleet',id:'f',startPct:0,endPct:100,coords:L.sea,count:n,ship:'carrack',color:o&&o.color||'#e3b85c',formation:'column',size:n>10?.5:(n>5?.6:.85)}]; if(o&&o.storm) a.push({module:'naval',type:'storm',startPct:o.storm,endPct:100,coords:[],intensity:.9}); if(o&&o.goods) a.push({module:'naval',type:'cargo',startPct:4,endPct:100,coords:L.all,count:26,goods:o.goods,color:'#e6edf5'}); return a; }; }
function carry(kind,color,color2){ return function(L){ var a=L.all[0], b=L.all[L.all.length-1]; return [{module:'diffusion',type:'ripple',startPct:0,endPct:55,coords:[a],radius:13,color:color},{module:'naval',type:'fleet',id:'f',startPct:4,endPct:92,coords:L.sea,count:3,ship:'carrack',color:color2,size:.8},{module:'diffusion',type:'spread',startPct:6,endPct:96,coords:[a,b],arrive:[90],from:[0],kind:kind,radius:8},{module:'diffusion',type:'ripple',startPct:88,endPct:100,coords:[b],radius:12,color:color,hold:true}]; }; }
/* 장면 번호(0부터) → [시작 %, 끝 %, 하늘, 연출]. 배의 수: 디아스 3, 콜럼버스 3, 카브랄 13, 다 가마 4, 태평양에 들어선 마젤란 함대 3. 은 수송 선단의 수는 모식 */
var PLAN={
  1:[[62,86,['day','day','storm'],sail(3,{color:'#2fd6b0',storm:46})]],
  2:[[22,41,['dusk','night','dawn'],sail(3)]],
  3:[[39.5,53,['dawn','day','day'],sail(13,{color:'#2fd6b0'})]],
  4:[[16,34.6,['day','overcast','dusk'],sail(4,{color:'#2fd6b0'})]],
  5:[[43.5,65,['day','night','dawn'],sail(3)]],
  6:[[34,49,['dusk','night','dawn'],sail(2,{goods:['silver']})],[66.5,79,['day','day','dusk'],sail(8,{goods:['silver','gold']})]],
  7:[[6,16.4,['dusk','night','night'],carry('disease','#c2405a','#8f99a8')],[29,41,['dawn','day','day'],carry('crop','#7bd68a','#e3b85c')]]
};
/* 전투·문명·교류 추가 구간(discovery-fx-extra.js) */
(function(X){ Object.keys(X||{}).forEach(function(i){ X[i].forEach(function(o){ (PLAN[i]=PLAN[i]||[]).push([o.a,o.b,null,null,o]); }); PLAN[i].sort(function(a,b){ return a[0]-b[0]; }); }); })(window.USAN_DFX_EXTRA);
function extra(i,o){ var c=JSON.parse(JSON.stringify(o.cfg)); c.duration={std:o.sec[0],full:o.sec[1]}; (c.pins||[]).forEach(function(q){ if(q.ref!=null){ q.label={}; ['ko','en','ja','zh-TW','zh-CN'].forEach(function(l){ q.label[l]=ROME.scene(i,l,true).pins[q.ref].short.replace(/\s+\d[\d.~\-–—\/]*~?$/,''); }); } q.icon=q.icon||'dot'; q.color=q.color||'#e3b85c'; }); return c; }
/* 짧은 구간에서는 공개 일정의 시계를 늦춘다. 진행률 하나로 움직이는 규칙은 그대로다 */
function slow(i,p,dur){ var w=(PLAN[i]||[]).filter(function(w){ return w[4]&&p>=w[0]&&p<w[1]&&!S.dead[i+'/'+PLAN[i].indexOf(w)]; })[0]; return w?clamp((w[1]-w[0])/100*dur/w[4].sec[quality()==='full'?1:0],.05,1):1; }
var S={i:-1,w:-1,q:null,on:false,tok:0,dead:{}}, lay=null, fx=null, G3=function(){ return window.EXPLORATION_GLOBE; };
function quality(){ var s=window.SIEGE1453; if(s&&s.state) return s.state().q; try{ return localStorage.getItem(LSQ)==='full'?'full':'std'; }catch(e){ return 'std'; } }
function setQuality(q){ var s=window.SIEGE1453; if(s&&s.quality) s.quality(q); else try{ localStorage.setItem(LSQ,q); }catch(e){} if(fx&&fx.quality()!==q) fx.quality(q); if(window.USAN_FX) USAN_FX.sync(); }

/* ═ 지도 항로에서 구간 길 잘라 오기 ═ */
function along(K,p){ if(!K.length||p<=K[0][0]) return 0; for(var i=1;i<K.length;i++) if(p<K[i][0]) return K[i-1][1]+(K[i][1]-K[i-1][1])*(p-K[i-1][0])/((K[i][0]-K[i-1][0])||1); return 1; }
var LANES=null; function path(i,w){ var g=G3(); if(!g||!g.lanes) return null; LANES=LANES||g.lanes(); var K=USAN_DGATE.lanes(i), best=null; K.forEach(function(q,a){ if(!LANES[i][a]) return; var h0=along(q.k3,w[0]),h1=along(q.k3,w[1]); if(!best||h1-h0>best.b-best.a) best={i:a,a:h0,b:h1}; }); if(!best||best.b-best.a<.02) return null;
  var l=LANES[i][best.i], n=l.line.length, cum=[0], k; for(k=1;k<n;k++) cum.push(cum[k-1]+Math.hypot(l.line[k][0]-l.line[k-1][0],l.line[k][1]-l.line[k-1][1],l.line[k][2]-l.line[k-1][2])); var T=cum[n-1]||1, P=[], last=null, run=[], long=[];
  for(k=0;k<n;k++){ var f=cum[k]/T; if(f<best.a||f>best.b) continue; var u=l.line[k], o=Math.atan2(u[0],u[2])/RAD, t=Math.asin(clamp(u[1],-1,1))/RAD; if(last!=null){ while(o-last>180) o-=360; while(o-last<-180) o+=360; } last=o; P.push([o,t]); if(l.road&&l.road[k]===1){ run=[]; } else { run.push([o,t]); if(run.length>long.length) long=run.slice(); } }
  function thin(A,m){ if(A.length<=m) return A; var r=[]; for(var j=0;j<m;j++) r.push(A[Math.round(j*(A.length-1)/(m-1))]); return r; } if(P.length<3||long.length<3) return null; return {all:thin(P,26),sea:thin(long,26)}; }
function config(i,w){ if(w[4]) return extra(i,w[4]); var L=path(i,w); if(!L) return null; var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; L.all.forEach(function(c){ x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1]); }); var m=Math.max(6,(x1-x0)*.14,(y1-y0)*.14), A=L.sea, at=function(k){ return A[Math.round(k*(A.length-1))]; }, sec=(w[1]-w[0])/100*DUR[i], mb=doc.getElementById('mapbox'), z=mb&&mb.clientWidth<mb.clientHeight?.58:1;   /* 세로 화면은 폭이 좁으므로 더 멀리서 본다 */
  return {duration:{std:sec,full:sec},stage:{bounds:[x0-m,Math.max(-66,y0-m),x1+m,Math.min(72,y1+m)],ground:'earth',relief:.55,sea:.3,sky:[{atPct:0,preset:w[2][0]},{atPct:50,preset:w[2][1]},{atPct:88,preset:w[2][2]}],
    camera:[{atPct:0,center:at(.02),zoom:1.5*z,yaw:-16,pitch:34},{atPct:46,center:at(.38),zoom:2.4*z,yaw:8,pitch:24},{atPct:100,center:at(.86),zoom:1.7*z,yaw:16,pitch:32}]}, effects:w[3](L)}; }

/* ═ 세우기·치우기 ═ */
function core(){ return core.p||(core.p=new Promise(function(ok,no){ if(window.UsanFX) return ok(); var s=doc.createElement('script'); s.src=BASE+'fx-core.js?v=1.4'; s.onload=ok; s.onerror=function(){ core.p=null; no(new Error('fx-core.js')); }; doc.head.appendChild(s); })); }
function cover(b){ var g=G3(); if(S.cov===b) return; S.cov=b; if(window.USAN_STAGE) USAN_STAGE.cover=b; if(g&&g.sg) g.sg.loop(!b); }
function clear(){ S.tok++; S.busy=false; S.w=-1; if(S.cov) cover(false); if(fx){ try{ fx.destroy(); }catch(e){} fx=null; } if(lay){ lay.remove(); lay=null; } S.on=false; root.classList.remove('dfx-on'); }
function prepare(i,k){ if(S.busy||(S.w===k&&fx)||S.dead[i+'/'+k]) return; clear(); var me=S.tok, box=doc.getElementById('mapbox'); if(!box) return; S.busy=true; S.w=k;
  core().then(function(){ if(me!==S.tok) return; var c=config(i,PLAN[i][k]); if(!c) throw new Error('항로를 찾지 못했습니다'); lay=doc.createElement('div'); lay.className='dfx-lay'; lay.setAttribute('aria-hidden','true'); box.appendChild(lay);
    return UsanFX.auto(lay,c,{base:BASE,bar:false,caption:false,autoplay:false,quality:quality(),lang:root.getAttribute('lang')||'ko',scope:lay,dpr:Math.min(window.devicePixelRatio||1,1.5),preserveDrawingBuffer:true}).then(function(x){ if(me!==S.tok){ x.destroy(); return; } fx=x; S.busy=false; /* 크기가 바뀌면 캔버스가 비므로 같은 프레임에 다시 그린다(검은 1프레임 방지) */ x.gate.on('resize',function(){ if(fx===x) x.gate.redraw(); }); x.on('quality',function(q){ if(q==='std'&&quality()==='full') setQuality('std'); }); follow(); }); })
  .catch(function(e){ if(window.console) console.warn('[discovery-fx]',e); if(me!==S.tok) return; S.dead[i+'/'+k]=1; clear(); }); }
/* 지금 진행률에 맞춰 덮개의 투명도와 연출의 위치를 맞춘다 */
function follow(){ var d=window.USAN_DGATE&&USAN_DGATE.state(), W=d&&PLAN[d.scene]; if(!W||!d.on){ if(fx||S.busy) clear(); S.i=d?d.scene:-1; return; } if(S.i!==d.scene){ clear(); S.i=d.scene; }
  var p=d.pct, k=-1; for(var j=0;j<W.length;j++) if(p<W[j][1]){ k=j; break; } if(k<0){ if(fx) clear(); return; } if(S.w!==k||(!fx&&!S.busy)){ if(p>W[k][0]-24||k===0) prepare(d.scene,k); } if(!fx||!lay||S.w!==k) return;
  var a=W[k][0], b=W[k][1], on=p>=a&&p<b, e=(b-a)*.09, o=on?clamp(Math.min((p-a)/e,(b-p)/e),0,1):0; o=o*o*(3-2*o); if(on||S.on){ fx.gate.seek(clamp((p-a)/(b-a),0,1)*100); lay.style.opacity=o.toFixed(3); lay.style.visibility=on?'visible':'hidden'; cover(o>=.999); if(on!==S.on){ S.on=on; root.classList.toggle('dfx-on',on); } } }
function loop(){ requestAnimationFrame(loop); if(doc.hidden||!window.USAN_DGATE) return; try{ follow(); }catch(e){ if(window.console) console.warn('[discovery-fx]',e); clear(); S.dead[S.i+'/'+S.w]=1; } }
function start(){ var n=0; (function w(){ if(window.USAN_DGATE&&window.USAN_FX&&window.SIEGE1453&&window.ROME){ Object.keys(PLAN).forEach(function(i){ USAN_FX.add({scene:+i,get:quality,set:setQuality,words:SIEGE1453.words}); }); new MutationObserver(function(){ if(fx) fx.lang(root.getAttribute('lang')||'ko'); }).observe(root,{attributes:true,attributeFilter:['lang']}); requestAnimationFrame(loop); return; } if(n++<600) setTimeout(w,50); })(); }
window.USAN_DFX={version:'1.1',plan:PLAN,slow:slow,now:function(){ var w=S.on&&PLAN[S.i]&&PLAN[S.i][S.w]; return w&&w[4]||null; },config:config,state:function(){ return {scene:S.i,win:S.w,on:S.on,q:quality(),busy:!!S.busy,fx:fx?{q:fx.quality(),full:fx.state().full,errors:fx.state().errors,busy:fx.state().busy}:null,dead:Object.keys(S.dead)}; }};
if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',start); else start();
})();
