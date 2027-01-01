/* ═══════════════════════════════════════════════════════════════════
   우산노트 · 대항해시대 2~8장면 순차 공개 연결부  v1.0 (2026-12-30)
   · timeline-gate.js 의 진행률(0~100) 하나로 지금 지도의 핀·항로·분계선·영토·글을 차례로 연다. 지도를 새로 그리지 않고 3D 지구본과 2D 지도를 그대로 쓴다
   · 공개 일정은 discovery-gate-data.js (tools/build-discovery-gate.py 로 변환)
   · 1장면(1453)은 siege-1453 이 맡는다. 탐험 모드, 60초 미리보기, 이어 듣기(음성 해설) 중에는 끼어들지 않는다
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var D=window.USAN_DGATE_DATA, TG=window.UsanTimelineGate, doc=document, root=doc.documentElement;
if(!D||!TG||!window.ROME||!ROME.setGate) return;
var RAD=Math.PI/180, SC=ROME.SCENES, P={}, S={i:-1,sig:'',started:false,self:false,ready:false,tut:0,tutSeen:false}, gate=null, bar=null, box=null, svg=null, stage0=null;
var PREVIEW=/[?&]preview=60(?:&|$)/.test(location.search), REDUCE=false; try{ REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
var DUR=[0,30,36,34,36,40,38,36];
var UI={
  ko:{wait:'재생하면 항로와 핀이 차례로 열립니다.',exam:'재생이 끝나면 핵심 정리가 열립니다.',link:'재생이 끝나면 다음 장면을 안내합니다.',skip:'건너뛰고 결과 보기',buf:'오스만 조공·미병합 지역'},
  en:{wait:'Press play to reveal the routes and pins one by one.',exam:'The key takeaway opens when playback ends.',link:'The next scene is introduced when playback ends.',skip:'Skip to the outcome',buf:'Tributary or not yet annexed'},
  ja:{wait:'再生すると航路とピンが順に現れます。',exam:'再生が終わると要点が開きます。',link:'再生が終わると次の場面を案内します。',skip:'結果まで飛ばす',buf:'貢納国・未併合の地域'},
  'zh-TW':{wait:'播放後，航線與標記會依序出現。',exam:'播放結束後會顯示重點整理。',link:'播放結束後會介紹下一個場景。',skip:'跳到結果',buf:'納貢國與尚未併入地區'},
  'zh-CN':{wait:'播放后，航线与标记会依次出现。',exam:'播放结束后会显示要点整理。',link:'播放结束后会介绍下一个场景。',skip:'跳到结果',buf:'纳贡国与尚未并入地区'}};
function T(l){ return UI[l||root.getAttribute('lang')||'ko']||UI.ko; }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function $(s){ return doc.querySelector(s); }
function is3d(){ return root.classList.contains('globe-on'); }
function G3(){ return window.EXPLORATION_GLOBE; }
function narrating(){ var a=$('#docentAudio'), b=$('#docentAllBtn'); return !!(a&&!a.paused&&!a.ended)||!!(b&&b.getAttribute('data-on')==='true'); }
function pct(i){ return P[i]||0; }
function on(i){ return !!D[i]&&!PREVIEW&&!root.classList.contains('mv-explore')&&pct(i)<D[i].open; }

/* ═ 일정 → 지금 지도의 항로 ═  일정은 구간별(출발·도착 좌표), 지도는 항로별이므로 가까운 항로의 길이 비율로 옮긴다 */
function uv(o,l){ var c=Math.cos(l*RAD); return [c*Math.sin(o*RAD),Math.sin(l*RAD),c*Math.cos(o*RAD)]; }
function laneTab(a){ var L,i,cum=[0]; if(a.sea) L=USAN_GFX.lane(a.ll,a.road,uv,2048); else { L=[]; for(i=1;i<a.ll.length;i++) for(var j=0;j<=64;j++) L.push(uv(a.ll[i-1][0]+(a.ll[i][0]-a.ll[i-1][0])*j/64,a.ll[i-1][1]+(a.ll[i][1]-a.ll[i-1][1])*j/64)); }
  for(i=1;i<L.length;i++) cum.push(cum[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1],L[i][2]-L[i-1][2])); return {L:L,cum:cum,len:cum[cum.length-1]||1}; }
function near(t,q){ var u=uv(q[0],q[1]),b=-2,k=0; for(var i=0;i<t.L.length;i++){ var d=t.L[i][0]*u[0]+t.L[i][1]*u[1]+t.L[i][2]*u[2]; if(d>b){ b=d;k=i; } } return {f:t.cum[k]/t.len,d:Math.acos(clamp(b,-1,1))/RAD}; }
var LN={};
function lanes(i){ if(LN[i]) return LN[i]; var ar=SC[i].arrows||[], tab=ar.map(laneTab), o=ar.map(function(){ return {k3:[],k2:[],err:0}; });
  D[i].routes.forEach(function(r){ var best=null; tab.forEach(function(t,j){ var a=near(t,r.from),b=near(t,r.to); if(b.f<=a.f) return; var c=a.d+b.d; if(!best||c<best.c-.01) best={c:c,j:j,a:a.f,b:b.f}; }); if(!best) return;
    var q=o[best.j]; q.err=Math.max(q.err,best.c); if(r.kf){ q.k3=q.k3.concat(r.kf); q.k2=q.k2.concat(r.kf2||r.kf); } else { var f=[[r.s,best.a<.03?0:best.a],[r.e,best.b]]; q.k3=q.k3.concat(f); q.k2=q.k2.concat(f); } });
  o.forEach(function(q){ [q.k3,q.k2].forEach(function(k){ k.sort(function(a,b){ return a[0]-b[0]; }); if(k.length) k[k.length-1]=[k[k.length-1][0],1]; }); q.end=q.k3.length?q.k3[q.k3.length-1][0]:D[i].open; }); return LN[i]=o; }
function along(K,p){ if(!K.length||p<=K[0][0]) return 0; for(var i=1;i<K.length;i++) if(p<K[i][0]) return K[i-1][1]+(K[i][1]-K[i-1][1])*(p-K[i-1][0])/((K[i][0]-K[i-1][0])||1); return 1; }

/* ═ 지금까지 공개된 것 ═ */
function shown(i,p){ var n=0; D[i].pins.forEach(function(q){ if(p>=q[1]) n++; }); return n; }
function told(i,p){ var n=-1; D[i].pins.forEach(function(q,k){ if(p>=q[3]) n=k; }); return n; }
function target(i,p){ var n=shown(i,p), N=D[i].pins.length; return n&&n<N&&p>=D[i].pins[n-1][2]+1.5?n:Math.max(0,n-1); }
function region(i,nm,p){ var k=D[i].base[nm]||null, from=null, f=1; D[i].terr.forEach(function(t){ if(t[0]===nm&&p>=t[3]){ from=t[1]; k=t[2]; f=clamp((p-t[3])/((t[4]-t[3])||1),0,1); } }); return k?{key:k,from:f<1?from:null,k:f}:null; }
function front(i,fi,p){ var l=D[i].lines[fi]; return l?clamp((p-l[0])/((l[1]-l[0])||1),0,1):1; }

/* 장면 글: 공개된 핀의 설명까지만 */
function text(i,lang,M){ if(!on(i)||narrating()&&!P['g'+i]) return M; var p=pct(i), t=T(lang), d=D[i], k=told(i,p), o={}, f; for(f in M) o[f]=M[f];
  /* 핀 설명에는 뒤에 일어날 일이 섞여 있어, 설명과 이어지는 이야기는 정한 때가 되어야 연다 */
  o.pins=M.pins.slice(0,shown(i,p)).map(function(q,j){ var z=d.pins[j], a=p<z[3], b=p<z[4]; if(!a&&!b) return q; var n={}, g; for(g in q) n[g]=q[g]; if(a) n.exam=t.exam; if(b) n.link=t.link; return n; }); o.headline=k<0?M.title:M.pins[k].name; o.lede=k<0?t.wait:M.pins[k].exam;
  o.points=M.points.filter(function(x,j){ return p>=(d.points[j]==null?d.open:d.points[j]); }); if(!o.points.length) o.points=[t.wait];
  o.facts=M.facts.filter(function(x,j){ return p>=(d.facts[j]==null?d.open:d.facts[j]); });
  o.exam=t.exam; o.link=t.link; o.quote=null;
  o.legend=M.legend.filter(function(l){ var q=d.legend.filter(function(z){ return z[0]===l[0]; })[0]; return !q||p>=q[1]; });
  var buf=Object.keys(d.base).some(function(n){ var r=region(i,n,p); return r&&r.key==='buf'; }); o.legend=o.legend.filter(function(l){ return l[0]!=='buf'; }); if(buf) o.legend.push(['buf',t.buf]);
  return o; }

/* ═ 3D 지구본에 넘기는 무대 정보 ═ 1장면 통로(USAN_STAGE)를 그대로 넓힌다 */
var ST={por:{c0:[.010,.085,.070],c1:[.075,.400,.320],alpha:.86,line:[.52,.96,.82,.92]},spa:{c0:[.090,.058,.008],c1:[.360,.235,.032],alpha:.86,line:[1,.80,.36,.92]},ott:{c0:[.110,.020,.014],c1:[.400,.115,.070],alpha:.88,line:[1,.52,.42,.92]},ott2:{c0:[.060,.016,.012],c1:[.220,.070,.050],alpha:.58,line:[1,.66,.58,.78]},buf:{c0:[.070,.034,.012],c1:[.330,.160,.066],alpha:.66,line:[1,.70,.44,.80],hatch:1},asia:{c0:[.045,.028,.090],c1:[.185,.110,.340],alpha:.76,line:[.80,.64,1,.86]},
  silver:{c0:[.050,.060,.075],c1:[.240,.270,.320],alpha:.78,line:[.88,.93,1,.82]},demarc:{c0:[.080,.020,.045],c1:[.250,.070,.140],alpha:.68,line:[1,.62,.86,.86]},crop:{c0:[.020,.075,.030],c1:[.100,.290,.120],alpha:.80,line:[.52,.94,.64,.85]},germ:{c0:[.090,.020,.020],c1:[.320,.095,.085],alpha:.82,line:[.96,.48,.44,.86]},native:{c0:[.075,.055,.030],c1:[.250,.180,.095],alpha:.78,line:[.88,.74,.54,.82]}};   /* globe.js REG_STATE 와 같은 색 */
function mixA(a,b,k){ return a.map(function(v,j){ return v+(b[j]-v)*k; }); }
function style(r){ var b=ST[r.key]; if(!b) return null; if(r.k>=1) return b; var a=r.from&&ST[r.from], z=r.k; if(a) return {c0:mixA(a.c0,b.c0,z),c1:mixA(a.c1,b.c1,z),alpha:a.alpha+(b.alpha-a.alpha)*z,line:mixA(a.line,b.line,z)}; return {c0:b.c0,c1:b.c1,alpha:b.alpha*z,line:[b.line[0],b.line[1],b.line[2],b.line[3]*z]}; }
var base=window.USAN_STAGE, last=-1, still={o:[0,0,1],r:0,k:0};
window.USAN_STAGE={ on:function(i){ last=i; return on(i)&&!narr(i)||!!(base&&base.on(i)); },
  wave:function(){ return D[last]?still:base.wave(); }, region:function(n,k){ if(!D[last]) return base.region(n,k); var r=region(last,n,pct(last)); return r?style(r):null; }, passed:function(n){ return D[last]?0:base.passed(n); },
  lane:function(ai){ if(!D[last]) return base.lane(ai); var q=lanes(last)[ai], p=pct(last); if(!q) return {a:0,h:0}; var h=along(q.k3,p); return h<=0?{a:0,h:0}:{a:p>q.end+8?.5:1,h:h}; },
  front:function(fi){ return D[last]?front(last,fi,pct(last)):1; }, alabel:function(ai){ if(!D[last]) return true; var q=lanes(last)[ai]; return !q||pct(last)>=q.end; }, flabel:function(fi){ var l=D[last]&&D[last].lines[fi]; return !l||pct(last)>=l[1]; } };
function narr(i){ return narrating()&&!P['g'+i]; }

/* ═ 2D 지도 ═ 선은 지나온 만큼만 다시 그리고, 끝나면 원래 그림으로 돌린다 */
function part(e,k){ if(!e._d){ e._d=e.getAttribute('d'); e._pl=e.getAttribute('pathLength'); e._L=0; } if(k===null){ if(e._cut){ e.setAttribute('d',e._d); if(e._pl) e.setAttribute('pathLength',e._pl); e.style.cssText=e._css; e._cut=0; } return; }
  if(!e._cut){ e._css=e.style.cssText; e._cut=1; } if(!e._P){ var q=doc.createElementNS('http://www.w3.org/2000/svg','path'); q.setAttribute('d',e._d); e._L=q.getTotalLength(); var n=Math.max(2,Math.min(220,Math.ceil(e._L/2))); e._P=[]; for(var j=0;j<=n;j++){ var o=q.getPointAtLength(e._L*j/n); e._P.push([o.x,o.y]); } }
  e.style.animation='none'; if(k<=0){ e.style.visibility='hidden'; return; } e.style.visibility=''; e.style.opacity=e.classList.contains('papal')?'.7':'1'; if(!e.classList.contains('dash')&&!e.classList.contains('road')&&!e.classList.contains('front')) e.style.strokeDasharray='none'; e.style.strokeDashoffset='0';
  if(k>=1){ e.setAttribute('d',e._d); if(e._pl) e.setAttribute('pathLength',e._pl); return; } var m=(e._P.length-1)*k, f=Math.floor(m), z=e._P.slice(0,f+1), a=e._P[f], b=e._P[Math.min(f+1,e._P.length-1)]; z.push([a[0]+(b[0]-a[0])*(m-f),a[1]+(b[1]-a[1])*(m-f)]);
  e.setAttribute('d','M'+z.map(function(c){ return c[0].toFixed(2)+' '+c[1].toFixed(2); }).join('L')); if(e._pl) e.setAttribute('pathLength',k.toFixed(4)); }
function vis(e,s){ var v=s?'':'hidden'; if(e.style.visibility!==v) e.style.visibility=v; }
function flat(i,p){ var free=p===null, L=free?null:lanes(i);
  Array.prototype.forEach.call(svg.querySelectorAll('.pin[data-scene="'+i+'"]'),function(e){ vis(e,free||p>=D[i].pins[+e.getAttribute('data-pi')][1]); });
  Array.prototype.forEach.call(svg.querySelectorAll('.arrows[data-scene="'+i+'"] .arwgrp'),function(g,ai){ var Q=g.querySelectorAll('.arw'), lb=g.querySelector('.albl'); if(free){ Array.prototype.forEach.call(Q,function(e){ part(e,null); }); if(lb) vis(lb,1); return; }
    var h=along(L[ai].k2,p), T0=0, s=0; Array.prototype.forEach.call(Q,function(e){ part(e,e._cut?(e._k||0):0); T0+=e._L; }); Array.prototype.forEach.call(Q,function(e){ var k=clamp((h*T0-s)/(e._L||1),0,1); s+=e._L; if(e._k!==k||k===0){ e._k=k; part(e,k); } }); if(lb) vis(lb,p>=L[ai].end); });
  var F=svg.querySelector('.fronts[data-scene="'+i+'"]'); if(F){ Array.prototype.forEach.call(F.querySelectorAll('.front'),function(e,fi){ part(e,free?null:front(i,fi,p)); }); var n=-1, lab=F.querySelectorAll('.flbl'); (SC[i].fronts||[]).forEach(function(f,fi){ if(!f.label) return; n++; if(lab[n]) vis(lab[n],free||p>=D[i].lines[fi][1]); }); }
  if(i!==ROME.cur()) return;   /* 영토는 장면끼리 같은 도형을 나눠 쓴다. 떠난 장면이 새 장면의 색을 덮지 않게 한다 */
  Array.prototype.forEach.call(svg.querySelectorAll('[data-region]'),function(e){ var nm=e.getAttribute('data-region'), r=free?null:region(i,nm,p), c='terr '+(free?((SC[i].regions||{})[nm]||'hidden'):(r?r.key:'hidden')); if(e.getAttribute('class')!==c) e.setAttribute('class',c); var o=r&&r.k<1&&!r.from?r.k.toFixed(2):''; if(e.style.opacity!==o) e.style.opacity=o; }); }

/* ═ 바꿀 것이 생겼을 때만 글·핀을 새로 그린다 ═ */
function sig(i,p){ if(!on(i)||narr(i)) return i+'|open'; var d=D[i]; return [i,shown(i,p),told(i,p),d.pins.filter(function(x){ return p>=x[3]; }).length,d.pins.filter(function(x){ return p>=x[4]; }).length,d.points.filter(function(x){ return p>=x; }).length,d.facts.filter(function(x){ return p>=x; }).length,d.legend.filter(function(x){ return p>=x[1]; }).length,d.lines.filter(function(x){ return p>=x[1]; }).length,lanes(i).filter(function(q){ return p>=q.end; }).length,Object.keys(d.base).filter(function(n){ var r=region(i,n,p); return r&&r.key==='buf'; }).length].join('|'); }
function legend(i){ var lg=doc.getElementById('legend'); if(!lg) return; Array.prototype.forEach.call(lg.querySelectorAll('.li'),function(e){ e.remove(); }); ROME.scene(i).legend.forEach(function(l){ var s=doc.createElement('span'); s.className='li '+l[0]; s.style.setProperty('--fc','var(--'+l[0]+')'); s.innerHTML='<i class="sw"></i>'; s.appendChild(doc.createTextNode(l[1])); lg.insertBefore(s,lg.lastElementChild); }); }
function capFix(){ if(!D[S.i]||!on(S.i)||narrating()||(window.USN&&USN.hold)) return; var c=doc.getElementById('gvCap'), m=doc.getElementById('gvCapMain'); if(!c||!m||c.hidden) return; var s=String(ROME.scene(S.i,c.getAttribute('lang')||undefined).lede).replace(/<[^>]+>/g,''); if($('#card .pchip.on[data-id]:not([data-id=""])')) return; if(m.textContent!==s) m.textContent=s; var z=doc.getElementById('gvCapSub'); if(z&&!z.hidden&&z.textContent===s) z.hidden=true; }
function apply(force){ var i=S.i; if(!D[i]||!S.ready) return; var p=pct(i), s=sig(i,p)+'|'+(root.getAttribute('lang')||'ko'), g=on(i)&&!narr(i); root.classList.toggle('dg-pre',g);
  if(!is3d()) flat(i,g?p:null); else { if(S.flat!==i+'/'+g){ if(!g) flat(i,null); } var z=G3(); if(z&&z.sg&&z.sg.dirty) z.sg.dirty(); } S.flat=i+'/'+g;
  if(g&&stage0&&is3d()){ var k=target(i,p); if(stage0()!==k) stage0(k); }
  if(force||s!==S.sig){ var was=S.sig; S.sig=s; S.self=true; try{ ROME.setI18n({}); legend(i); var h=ROME.scene(i).headline, e=doc.getElementById('headline'); if(e) e.textContent=h; if(is3d()&&G3()&&G3().sg) G3().sg.rebuild(); doc.dispatchEvent(new CustomEvent('rome:scene',{detail:{i:i}})); }catch(x){ if(window.console) console.warn('[discovery-gate]',x); } S.self=false; setTimeout(capFix,45);
    if(!g&&was&&was.indexOf('open')<0&&stage0) stage0(D[i].pins.length-1); } }

/* ═ 재생 바 ═ */
function cfg(i){ var pins=D[i].pins, C=['#2fd6b0','#e3b85c','#f08a4b','#ff6f61']; return {duration:DUR[i], phases:pins.map(function(q,k){ return {endPct:k<pins.length-1?pins[k+1][1]:100,name:name(i,k),color:C[Math.min(3,Math.floor(k*4/pins.length))]}; }), steps:[{atPct:0,date:'',text:each(function(l){ return T(l).wait; })}].concat(pins.map(function(q,k){ return {atPct:q[3],date:each(function(l){ return full(i,l).pins[k].year; }),text:each(function(l){ return String(full(i,l).pins[k].exam).replace(/<[^>]+>/g,''); })}; }))}; }
var LG=['ko','en','ja','zh-TW','zh-CN']; function each(f){ var o={}; LG.forEach(function(l){ o[l]=f(l); }); return o; }
function full(i,l){ return ROME.scene(i,l,true); }
function name(i,k){ return each(function(l){ return full(i,l).pins[k].short.replace(/\s+\d[\d.~\-–—\/]*~?$/,''); }); }
function rc(s){ var e=$(s); if(!e) return null; var c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.05) return null; var m=box.getBoundingClientRect(), r=e.getBoundingClientRect(); if(r.height<3||r.right<m.left+20||r.left>m.right-20) return null; return {t:r.top-m.top,b:r.bottom-m.top}; }
function pos(){ if(!bar) return; var out=!root.classList.contains('mv2')&&!root.classList.contains('ux-fs'), lg=doc.getElementById('legend'); if(out!==!!S.out){ S.out=out; if(out&&lg&&lg.parentNode) lg.parentNode.insertBefore(bar,lg.nextSibling); else box.appendChild(bar); bar.classList.toggle('dg-out',out); }
  var t=8, H=box.clientHeight; if(!root.classList.contains('ux-land')) ['.top','#mvTabs','#timelinePanel','#goldChip'].forEach(function(s){ var r=rc(s); if(r&&r.t<H*.34&&r.b>0&&r.b<H*.5) t=Math.max(t,r.b+8); }); bar.style.top=t+'px';
  /* 지도 위 토글 묶음과 나란히 놓일 때는 그 왼쪽까지만 쓴다 */
  var pl=doc.getElementById('tgPill'), R=''; if(pl&&!out&&!root.classList.contains('ux-land')&&getComputedStyle(pl).display!=='none'&&getComputedStyle(pl).visibility!=='hidden'){ var m=box.getBoundingClientRect(), q=pl.getBoundingClientRect(), y=q.top-m.top; if(q.width>20&&q.height>8&&y<t+bar.offsetHeight&&q.bottom-m.top>t&&q.left-m.left>m.width*.55&&q.right<=m.right+4) R=Math.round(m.right-q.left+10)+'px'; } if(bar.style.right!==R) bar.style.right=R;
  var c=doc.getElementById('gvCap'); bar.classList.toggle('dg-cap',!(c&&!c.hidden&&getComputedStyle(c).display!=='none')); root.classList.toggle('dg-nar',(bar.parentNode?bar.parentNode.clientWidth:600)<560); }
function skipText(){ var b=bar&&bar.querySelector('.dg-skip'); if(b){ b.setAttribute('aria-label',T().skip); b.title=T().skip; b.style.display=pct(S.i)>=100?'none':''; } }
function press(){ var g=doc.getElementById('gvPlay'); if(g&&D[S.i]&&on(S.i)&&!narrating()){ var w=gate.S.playing?'true':'false'; if(g.getAttribute('aria-pressed')!==w) g.setAttribute('aria-pressed',w); } }
function toggle(){ S.started=true; if(pct(S.i)>=100) P[S.i]=0; P['g'+S.i]=1; gate.toggle(); press(); }
function make(){ gate=TG.create(box,cfg(1),{quality:false,scope:box,lang:root.getAttribute('lang')||'ko'}); gate.renderer=function(){}; bar=gate.bar; bar.id='dgBar'; gate.el.style.display='none';
  var b=doc.createElement('button'); b.type='button'; b.className='dg-skip'; b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l8 6-8 6zM17.4 6v12"/></svg>'; b.addEventListener('click',function(){ S.started=true; gate.pause(); gate.seek(100); }); bar.insertBefore(b,bar.querySelector('.utg-cap'));
  ['pointerdown','click','wheel','dblclick','touchstart'].forEach(function(e){ bar.addEventListener(e,function(v){ v.stopPropagation(); },{passive:true}); });
  /* 90° 돌린 전체 화면에서는 가로 막대가 세로로 놓인다 */
  var tr=bar.querySelector('.utg-track'), dn=false; function land(e){ var r=tr.getBoundingClientRect(); gate.seek(clamp((e.clientY-r.top)/r.height,0,1)*100); }
  bar.addEventListener('pointerdown',function(e){ if(tr.contains(e.target)){ S.started=true; P['g'+S.i]=1; if(root.classList.contains('ux-land')){ dn=true; gate.pause(); land(e); e.stopImmediatePropagation(); e.preventDefault(); } } },true); addEventListener('pointermove',function(e){ if(dn) land(e); },true); ['pointerup','pointercancel'].forEach(function(n){ addEventListener(n,function(){ dn=false; },true); });
  bar.querySelector('.utg-play').addEventListener('click',function(e){ e.stopImmediatePropagation(); toggle(); },true);
  gate.on('tick',function(s){ if(!D[S.i]||S.load) return; P[S.i]=s.pct; gate.rate=rate()*slow(); apply(); skipText(); press(); }); }
function slow(){ var H=window.USAN_DFX; return H&&H.slow&&on(S.i)&&!narr(S.i)?H.slow(S.i,pct(S.i),DUR[S.i]):1; }   /* 하이라이트 연출이 보일 시간을 준다 */
function rate(){ var r=1; try{ r=parseFloat(localStorage.getItem('docent_rate'))||1; }catch(e){} return clamp(r,.5,2); }
/* 장면이 바뀔 때: 끝까지 본 장면은 열린 채로, 보다 만 장면은 처음부터 */
function enter(i){ var old=S.i; if(D[old]&&old!==i){ if(pct(old)<100){ P[old]=0; } P['g'+old]=0; flat(old,null); } S.i=i; S.sig=''; S.started=false; root.classList.toggle('dg-on',!!D[i]&&!root.classList.contains('mv-explore')&&!PREVIEW); if(!D[i]){ if(gate) gate.pause(); root.classList.remove('dg-pre'); return; }
  if(narrating()) P[i]=100; S.load=true; gate.setConfig(cfg(i)); gate.seek(pct(i)); S.load=false; svg.classList.add('dg-cut'); apply(true); setTimeout(function(){ svg.classList.remove('dg-cut'); },60); skipText(); pos(); }
/* 첫 방문 안내가 열려 있으면 닫힐 때까지(최대 8초) 기다린다. siege-1453 과 같은 규칙 */
function tut(){ var o=root.classList.contains('ux-spot-on'), done=true; if(o) S.tutSeen=true; try{ done=localStorage.getItem('usannote_map_tut_v1')==='1'; }catch(e){} if(o) return true; if(done||S.tutSeen) return false; if(!S.tut) S.tut=Date.now(); return Date.now()-S.tut<8000; }
function build(){ box=doc.getElementById('mapbox'); svg=doc.getElementById('map'); var v=G3()&&G3().v2;
  /* 화면 모드의 자동 단계 넘김이 일정보다 앞서가지 않게 붙든다 */
  if(v&&v.stage){ stage0=v.stage; v.stage=function(k){ return typeof k==='number'&&D[S.i]&&on(S.i)&&!narr(S.i)?stage0():stage0(k); }; }
  make(); S.ready=true;
  doc.addEventListener('exp:scene',function(e){ if(S.self) return; enter(e.detail&&typeof e.detail.i==='number'?e.detail.i:ROME.cur()); });
  doc.addEventListener('click',function(e){ if(window.USAN_VOICE_PASS) return; if(!D[S.i]||!on(S.i)||narrating()||!e.target.closest) return; if(e.target.closest('#gvPlay,#widePlayBtn,#docentBtn,#docentAllBtn')){ e.preventDefault(); e.stopImmediatePropagation(); toggle(); } },true);
  (window.USAN_VOICE_GATES=window.USAN_VOICE_GATES||[]).push({ on:function(){ return on(S.i); }, playing:function(){ return !!gate.S.playing; }, full:function(){ gate.pause(); enter(S.i); } });
  new MutationObserver(function(){ if(!D[S.i]) return; relabel(); apply(true); skipText(); }).observe(root,{attributes:true,attributeFilter:['lang']});
  var ex=root.classList.contains('mv-explore'), d3=is3d(); new MutationObserver(function(){ var x=root.classList.contains('mv-explore'), d=is3d(); if(x!==ex){ ex=x; if(x) gate.pause(); S.started=x; enter(S.i); } else if(d!==d3){ d3=d; if(D[S.i]) apply(true); } }).observe(root,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',pos); enter(ROME.cur());
  setInterval(function(){ if(doc.hidden||!D[S.i]) return; pos(); capFix(); if(on(S.i)&&!S.started&&!REDUCE&&!narrating()&&!(window.USN&&USN.hold)&&!tut()){ S.started=true; P['g'+S.i]=1; gate.play(); } },400); }
/* 번역 묶음이 늦게 오면 재생 위치는 두고 글만 바꾼다 */
function relabel(){ var c=cfg(S.i), N=TG.normalize(c), C=gate.cfg(); N.phases.forEach(function(f,k){ C.phases[k].name=f.name; }); N.steps.forEach(function(s,k){ C.steps[k].date=s.date; C.steps[k].text=s.text; }); gate.lang(root.getAttribute('lang')||'ko'); }
ROME.setGate(text,function(){ if(S.ready&&D[S.i]&&!S.self){ relabel(); setTimeout(function(){ apply(true); },0); } });
window.USAN_DGATE={ version:'1.0', on:on, state:function(){ return {scene:S.i,pct:pct(S.i),on:D[S.i]?on(S.i):false,playing:!!(gate&&gate.S.playing),pins:D[S.i]?shown(S.i,pct(S.i)):null}; }, seek:function(p){ if(window.USN) USN.hold=false; S.started=true; P['g'+S.i]=1; gate.pause(); gate.seek(p); }, play:function(){ if(window.USN) USN.hold=false; S.started=true; gate.play(); }, pause:function(){ gate.pause(); }, lanes:lanes, region:region };
var n=0; (function wait(){ if(G3()&&doc.getElementById('gvCap')){ build(); return; } if(n++<600) setTimeout(wait,25); else if(doc.getElementById('mapbox')) build(); })();
})();
