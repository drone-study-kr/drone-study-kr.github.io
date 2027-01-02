/* 우산노트 · usn-inline.js v1.1 (2027-01-02 시범) — 범례가 필요 없는 지도. 뜻을 지도 위에 바로 적는다
   로마 제국 · 대항해시대 · 1차 세계대전 지도에만 붙는다

   공통 시각 규칙 (이 파일 한 곳에서만 바꾼다)
     army    육군        병사와 깃발 + 실선            fleet   함대·항해   배 + 물결선(육지를 지나는 토막은 실선)
     battle  전투·함락   교차한 검 + 연도(핀 바로 곁)  trade   무역·교환   앤틱 골드 실선 + 동전
     est     추정 경로   점선 + [추정]                 line    그 밖의 흐름 실선 + 이름(선전포고, 천도, 병의 확산처럼 군대도 무역도 아닌 것)
     점선인 길은 추정뿐이다(분계선은 길이 아니며, 선 옆에 이름을 늘 적는다). 귀환 · 철수 · 잠수함처럼 예전에 점선이던 길은 실선이나 물결선으로 그리고 이름으로 구분한다
     영토의 색은 그 땅 위에 세력 이름을 한 번 적어 알린다
   편마다 다른 것   episode.json 의 inline 에만 적는다:  {"ship":"galley|sail|steel", "scenes":[{"k":["army",…], "est":[길 번호], "battle":["핀 id",…], "fa":["세력",…]}, …]}
                    k 는 길(arrows, 그다음 연출에서만 쓰는 길 reveal.scenes[].extra)의 차례. 비우면 바다 길은 fleet, 나머지는 army
                    fa 는 그 장면의 범례 글이 땅이 아니라 길을 설명해서, 영토에는 세력의 본디 이름을 적을 것
                    est(추정)는 사실 표기이므로 공개한 글에 근거가 있거나 사람이 승인한 길에만 적는다
   그리는 곳        엔진의 무대 그리기(USAN_STAGE.draw)에 이어, 같은 카메라로 #globeShips 에 그린다. 사진 저장과 녹화(S31)에도 그대로 들어간다
                    엔진의 길은 dbg.noArcs 로 쉬게 하고(alexander-fx.js 와 같은 방법), 그리기가 실패하면 엔진의 선과 이름이 곧바로 돌아온다. core-v3.js 는 고치지 않는다
   범례             화면에 늘 떠 있던 범례 상자는 그리지 않는다. ⚙ 패널의 [범례](새 지도 화면은 ⋯ 더보기 시트)를 누르면 '지도 읽는 법' 창이 열린다
   촬영 화면(?clean=1)에는 선과 그림만 그리고 글자는 적지 않는다. ?inline=0 이면 예전 화면이다 */
(function(w,d){
'use strict';
var root=d.documentElement, qs=location.search, CLEAN=/[?&]clean=1(&|$)/.test(qs);
if(w.USN_INLINE||/[?&]inline=0(&|$)/.test(qs)||/[?&]preview=60(&|$)/.test(qs)) return;
var RAD=Math.PI/180, GOLD='#BF9A4E', GOLD_HI='#EBD9AE', INK='rgba(6,11,19,.78)';
var LI=['ko','en','ja','zh-TW','zh-CN'];
function li(){ var i=LI.indexOf(root.getAttribute('lang')||'ko'); return i<0?0:i; }
var TX={
 title:['지도 읽는 법','How to read this map','地図の見方','如何閱讀地圖','如何阅读地图'], close:['닫기','Close','閉じる','關閉','关闭'], lg:['범례','Legend','凡例','圖例','图例'],
 est:['[추정]','[est.]','[推定]','[推定]','[推定]'],
 army:['육군','Army','陸軍','陸軍','陆军'], armyD:['병사와 깃발, 실선','Soldier with a flag, solid line','兵士と旗、実線','士兵與旗幟，實線','士兵与旗帜，实线'],
 fleet:['함대 · 항해','Fleets and voyages','艦隊・航海','艦隊與航行','舰队与航行'], fleetD:['배, 물결선','Ship, wavy line','船、波線','船，波浪線','船，波浪线'],
 battle:['전투 · 함락','Battles and captures','戦い・陥落','戰鬥與攻陷','战斗与攻陷'], battleD:['교차한 검과 연도','Crossed swords with the year','交差した剣と年','交叉的劍與年分','交叉的剑与年份'],
 trade:['무역 · 교환','Trade and exchange','交易・交換','貿易與交換','贸易与交换'], tradeD:['앤틱 골드 실선','Antique gold line','アンティークゴールドの実線','古金色實線','古金色实线'],
 guess:['추정 경로','Estimated route','推定経路','推定路線','推定路线'], guessD:['점선과 [추정]','Dashed line with [est.]','破線と[推定]','虛線與[推定]','虚线与[推定]'],
 line:['그 밖의 흐름','Other movements','その他の動き','其他動向','其他动向'], lineD:['실선과 이름','Solid line with its name','実線と名前','實線與名稱','实线与名称'],
 colors:['이 장면의 색','Colors in this scene','この場面の色','本場景的顏色','本场景的颜色']
};
function T(k){ return TX[k][li()]; }
function $(s,e){ return (e||d).querySelector(s); }
function $$(s,e){ return [].slice.call((e||d).querySelectorAll(s)); }
function cl(v,a,b){ return v<a?a:v>b?b:v; }
function ss(v){ v=cl(v,0,1); return v*v*(3-2*v); }

/* ═ 그림 ═  24×24 칸. 지도(캔버스)와 창(SVG)이 같은 길을 쓴다. f 채움 · s 선 */
var ART={
 army:{f:'M7.800 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2.800 21.500v-5c0-2.700 2-4.500 5-4.500s5 1.800 5 4.500v5zM16.200 2.500h6.600l-1.900 3.200 1.900 3.300h-6.600z', s:'M15.700 2.500v19M11.500 15.300l4.200-.9'},
 galley:{f:'M1.800 14.800h17.400l3-2.300c.1 4-2 6.500-5.400 6.500H7c-2.800 0-4.700-1.500-5.200-4.200zM6.300 5.200h9c-.8 2.300-.8 4.500 0 6.800h-9c.8-2.300.8-4.500 0-6.800z', s:'M10.800 3v11.500M7 18.500l-1.800 3M11 18.800l-1.400 2.900M15 18.500l-1.200 3'},
 sail:{f:'M2 15.200h20c-.7 3.200-2.700 5-5.600 5H7.400c-2.900 0-4.700-1.800-5.400-5zM11 3.600c-3 1.700-5.300 5.200-6.300 9.600H11zM13 5.200c2.900 1.200 5 4 5.900 8H13z', s:'M12 2.800v12'},
 steel:{f:'M1.500 14.600h3.700l1-2.700h3.200V7.300h2.900v4.600h1.400V8.800h2.600v3.100h1.900l1 2.700h3.500c-.8 3.100-2 4.700-3.600 4.700H4.500c-1.400 0-2.400-1.600-3-4.700z', s:'M7.800 12V4.800M19.200 12.600h3.300'},
 battle:{f:'', s:'M4.500 3.500 17 16M19.500 3.500 7 16M14.200 18.800l5.600-5.600M9.800 18.800l-5.600-5.600M17.300 16.300l3.500 3.500M6.700 16.300l-3.500 3.500'},
 trade:{f:'M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zm0 2.300a6.200 6.200 0 1 0 0 12.400 6.200 6.200 0 0 0 0-12.400zM12 8.300l3.600 3.700-3.600 3.700L8.400 12z', s:''}
};
var PX={}; function P2(k,t){ var id=k+t; return PX[id]||(PX[id]=new Path2D(ART[k][t])); }
function svg(k,col){ var a=ART[k]; return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(a.f?'<path d="'+a.f+'" style="fill:'+col+';fill-rule:evenodd;stroke:none"/>':'')+(a.s?'<path d="'+a.s+'" style="fill:none;stroke:'+col+';stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"/>':'')+'</svg>'; }

/* ═ 편의 자료 ═ */
var EP=null, CF=null, WAR=false, SHIP='sail', FA={}, FONT='sans-serif';
function plan(i){ return CF.scenes[i]||{}; }
function arrow(i,j){ var A=(ROME.SCENES[i].arrows||[]), n=A.length; if(j<n) return {a:A[j],x:false}; var R=EP.reveal.scenes, s=R&&R[i], e=s&&s.extra&&s.extra[j-n]; return e?{a:e,x:true}:null; }
function kind(i,j,a){ var k=(plan(i).k||[])[j]; return k||(a.sea?'fleet':'army'); }
function est(i,j){ return (plan(i).est||[]).indexOf(j)>=0; }
function color(k,a){ if(k==='trade') return GOLD; var c=a.color; return /^#/.test(c)?c:FA[c]&&FA[c].color||'#F1E6CE'; }
function ink(k,a){ if(k==='trade') return GOLD_HI; var c=a.color; return FA[c]&&FA[c].text||'#F1E6CE'; }

/* ═ 길 ═  단위 벡터의 줄. 1차 세계대전의 두 점 길은 엔진(war-fx)과 같은 만큼 휜다 */
function uv(o,l){ var c=Math.cos(l*RAD); return [c*Math.sin(o*RAD),Math.sin(l*RAD),c*Math.cos(o*RAD)]; }
function even(L,n){ var c=[0], i, o=[], k=1; for(i=1;i<L.length;i++) c.push(c[i-1]+Math.hypot((L[i][0]-L[i-1][0])*.64,L[i][1]-L[i-1][1])); var t=c[c.length-1]||1; for(i=0;i<n;i++){ var x=t*i/(n-1); while(k<c.length-1&&c[k]<x) k++; var f=cl((x-c[k-1])/((c[k]-c[k-1])||1),0,1); o.push([L[k-1][0]+(L[k][0]-L[k-1][0])*f,L[k-1][1]+(L[k][1]-L[k-1][1])*f]); } return o; }
function bow(L){ var q=L, o=[], n; if(L.length===2){ var dx=L[1][0]-L[0][0], dy=L[1][1]-L[0][1], s=dx<0?-1:1; q=[L[0],[(L[0][0]+L[1][0])/2-dy*.14*s,(L[0][1]+L[1][1])/2+dx*.09*s],L[1]]; } if(q.length!==3) return even(q,40);
  for(n=0;n<=40;n++){ var t=n/40, a=(1-t)*(1-t), b=2*t*(1-t), c=t*t, m=[2*q[1][0]-(q[0][0]+q[2][0])/2,2*q[1][1]-(q[0][1]+q[2][1])/2]; o.push([a*q[0][0]+b*m[0]+c*q[2][0],a*q[0][1]+b*m[1]+c*q[2][1]]); } return o; }
var WAY={};
function way(i,j,a,E){ var id=i+'/'+j; if(WAY[id]) return WAY[id]; var U, R=null, k;
  if(WAR) U=bow(a.ll).map(function(q){ return uv(q[0],q[1]); });
  else { var L=E.lane(j); L=L&&L.pts; if(!L||L.length<2) return null; var n=L.length, step=Math.max(1,Math.floor(n/260)); U=[]; R=[]; for(k=0;k<n-1;k+=step){ U.push([L[k][0],L[k][1],L[k][2]]); R.push(L.road?L.road[k]===1:false); } U.push([L[n-1][0],L[n-1][1],L[n-1][2]]); R.push(L.road?L.road[n-1]===1:false); }
  var C=[0]; for(k=1;k<U.length;k++) C.push(C[k-1]+Math.acos(cl(U[k][0]*U[k-1][0]+U[k][1]*U[k-1][1]+U[k][2]*U[k-1][2],-1,1)));
  return WAY[id]={U:U,R:R,C:C,len:C[C.length-1]||1e-6}; }
/* 화면에 편 길: 진행률 h 까지의 점 {x,y,s(화면 길이),road}. 지구 뒤로 넘어간 곳에서는 토막이 나뉜다 */
function lay(W,h,E){ var o={x:0,y:0,z:0,w:0}, lim=1/E.dist+.01, out=[], run=null, end=W.len*h, k, s=0; function put(u,rd){ E.proj(u,o); if(!(o.w>.05&&o.z>lim)){ run=null; return; } if(!run){ run=[]; out.push(run); s=0; } var p=run[run.length-1]; if(p) s+=Math.hypot(o.x-p.x,o.y-p.y); run.push({x:o.x,y:o.y,s:s,road:rd}); }
  for(k=0;k<W.U.length;k++){ if(W.C[k]<=end){ put(W.U[k],W.R&&W.R[k]); continue; } var f=(end-W.C[k-1])/((W.C[k]-W.C[k-1])||1), a=W.U[k-1], b=W.U[k]; put([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f],W.R&&W.R[k]); break; } return out.filter(function(r){ return r.length>1&&r[r.length-1].s>2; }); }
function at(r,s){ var a=0, b=r.length-1; if(s<=0) return dirAt(r,1,r[0].x,r[0].y); if(s>=r[b].s) return dirAt(r,b,r[b].x,r[b].y); while(b-a>1){ var m=(a+b)>>1; if(r[m].s<s) a=m; else b=m; } var f=(s-r[a].s)/((r[b].s-r[a].s)||1); return dirAt(r,b,r[a].x+(r[b].x-r[a].x)*f,r[a].y+(r[b].y-r[a].y)*f); }
function dirAt(r,b,x,y){ var p=r[b-1], q=r[b], l=Math.hypot(q.x-p.x,q.y-p.y)||1; return {x:x,y:y,dx:(q.x-p.x)/l,dy:(q.y-p.y)/l,road:q.road}; }

/* ═ 선 ═  이미 그려진 부대와 불빛 밑에 깔린다(destination-over). 그래서 밝은 심지부터 그리고 어두운 테를 나중에 넣는다. 배의 선체가 있는 자리는 비운다 */
function trace(c,r,wave,u,tail,hulls){
  var L=r[r.length-1].s-tail, pen=false, s, step=wave?2:3; c.beginPath(); if(L<1) return; for(s=0;;s+=step){ if(s>L) s=L; var q=at(r,s), y=0; if(wave&&!q.road) y=Math.sin(s/(15*u)*Math.PI*2)*2.9*u*Math.min(1,s/12,(L-s)/14);
    var x=q.x-q.dy*y, z=q.y+q.dx*y, hide=false; for(var n=0;n<hulls.length;n++) if(Math.abs(hulls[n].x-x)<hulls[n].r&&Math.abs(hulls[n].y-z)<hulls[n].r*.8){ hide=true; break; }
    if(hide) pen=false; else if(pen) c.lineTo(x,z); else { c.moveTo(x,z); pen=true; } if(s>=L) break; } }
function stroke(c,r,k,es,col,al,u,hulls){ var wd=(k==='trade'?3.3:k==='line'?2.2:3)*u, wave=k==='fleet'&&!es;   /* 추정은 물결 없이 곧은 점선: 배 그림이 함대임을 알린다 */
  c.save(); c.globalCompositeOperation='destination-over'; c.lineCap=es?'butt':'round'; c.lineJoin='round'; trace(c,r,wave,u,7*u,hulls); if(es) c.setLineDash([7*u,5.5*u]);
  if(k==='trade'){ c.globalAlpha=al*.85; c.strokeStyle=GOLD_HI; c.lineWidth=.9*u; c.stroke(); }
  c.globalAlpha=al; c.strokeStyle=col; c.lineWidth=wd; c.stroke(); c.globalAlpha=al*.62; c.strokeStyle='#050910'; c.lineWidth=wd+2.7*u; c.stroke(); c.restore(); }
function tip(c,r,col,al,u,big){ var e=r[r.length-1], q=at(r,e.s-9*u), an=Math.atan2(e.y-q.y,e.x-q.x), h=5.6*u*Math.min(1,e.s/(18*u))*(big?1:.9); c.save(); c.globalAlpha=al; c.translate(e.x,e.y); c.rotate(an); c.beginPath(); c.moveTo(h*.9,0); c.lineTo(-h*1.3,h*.98); c.lineTo(-h*.75,0); c.lineTo(-h*1.3,-h*.98); c.closePath(); c.lineJoin='round'; c.strokeStyle='rgba(5,9,16,.82)'; c.lineWidth=2.6; c.stroke(); c.fillStyle=col; c.fill(); c.restore(); }

/* ═ 글과 그림 ═ */
function font(z,b){ return (b||600)+' '+z.toFixed(1)+'px '+FONT; }
var MW={}; function width(c,t,f){ var k=f+'|'+t; if(MW[k]==null){ c.font=f; MW[k]=c.measureText(t).width; } return MW[k]; }
function word(c,t,x,y,f,col,al){ c.save(); c.globalAlpha=al; c.font=f; c.textAlign='left'; c.textBaseline='middle'; c.lineJoin='round'; c.strokeStyle='rgba(5,10,18,.9)'; c.lineWidth=3.6; c.strokeText(t,x,y); c.fillStyle=col; c.fillText(t,x,y); c.restore(); }
function glyph(c,k,x,y,z,col){ c.save(); c.translate(x-z/2,y-z/2); c.scale(z/24,z/24); if(ART[k].f){ c.fillStyle=col; c.fill(P2(k,'f'),'evenodd'); } if(ART[k].s){ c.strokeStyle=col; c.lineWidth=2; c.lineCap=c.lineJoin='round'; c.stroke(P2(k,'s')); } c.restore(); }
function disc(c,k,x,y,R,ring,al){ c.save(); c.globalAlpha=al; c.beginPath(); c.arc(x,y,R,0,6.2832); c.fillStyle=INK; c.fill(); c.strokeStyle=ring; c.lineWidth=1.3; c.stroke(); glyph(c,k,x,y,R*1.5,'#F4EFE4'); c.restore(); }

/* ═ 자리 ═  지명 · 핀 이름 · 단추 · 자막(E.rects · E.obs)과 이미 놓은 것을 비킨다. 한번 앉은 자리는 가려질 때만 바꾸고, 옮길 때는 옅어졌다가 나타난다 */
function over(r,B){ var a=0, i, q, x, y; for(i=0;i<B.length;i++){ q=B[i]; x=Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x); y=Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y); if(x>0&&y>0) a+=x*y; } return a/(r.w*r.h||1); }
function out(r,E){ var m=6; return r.x<m||r.y<m||r.x+r.w>E.W-m||r.y+r.h>E.H-m; }
var SEAT={}, LAST=0, PTS=[];
/* 이름표가 길을 가로지르는 만큼(길 위의 점을 센다) */ function cross(r){ if(r.sw===0) return 0; var n=0, i; for(i=0;i<PTS.length;i++) if(PTS[i].x>r.x-2&&PTS[i].x<r.x+r.w+2&&PTS[i].y>r.y-2&&PTS[i].y<r.y+r.h+2) n++; return n*.01; }
function seat(key,list,B,E,now,dt){ var s=SEAT[key], q=s&&list[s.i], bad=!q||out(q,E)||over(q,B)>.02, best=-1, m=1e9, k;
  if(bad&&(!s||now>s.next)){ for(k=0;k<list.length;k++){ if(out(list[k],E)) continue; var v=over(list[k],B); if(v>.02) continue; v+=cross(list[k]); if(v<m){ best=k; m=v; if(v===0) break; } } s=SEAT[key]={i:best>=0?best:s?s.i:0,al:s&&best===s.i?s.al:0,next:now+450,ok:best>=0}; q=list[s.i]; }
  else if(!bad) s.ok=true; else s.ok=false;
  s.al=E.reduce?(s.ok?1:0):cl(s.al+(s.ok?dt/220:-dt/160),0,1); s.seen=now; return q?{r:q,al:s.al}:null; }

/* 엔진의 자리 표에 없는 것: 새 지도 화면의 단추와 연도 · 제목, 서명, 출처, 유적 이름표, 안내 글, 명언 */
var DOMR={t:0,L:[]}, WALL='#zen .z-top button,#zen .z-name,#zen .z-now,#zen .z-bar,#zen .z-dock,#zen .z-compass,#zen .z-sheet,.usn-wz,.usn-src,.usn-cap,.usn-find-b,.usn-joy.on,.usn-scene-note,#stagePick,#speechBar.on,#gvCap,.mon.on b,.mon.on i';
function walls(now){ if(now-DOMR.t<240) return DOMR.L; DOMR.t=now; var m=d.getElementById('mapbox'), L=[]; if(m){ var b=m.getBoundingClientRect(), ld=root.classList.contains('ux-land'), cc=root.classList.contains('land-ccw'); $$(WALL).forEach(function(e){ var r=e.getBoundingClientRect(); if(r.width<3||r.height<3) return; var s=getComputedStyle(e); if(s.visibility==='hidden'||+s.opacity<.05) return; L.push(!ld?{x:r.left-b.left-3,y:r.top-b.top-3,w:r.width+6,h:r.height+6}:cc?{x:b.bottom-r.bottom-3,y:r.left-b.left-3,w:r.height+6,h:r.width+6}:{x:r.top-b.top-3,y:b.right-r.right-3,w:r.height+6,h:r.width+6}); }); } return DOMR.L=L; }

/* ═ 세력 이름 ═  영토 조각마다 가장 넓은 안쪽 점을 한 번만 셈한다 */
var IN={};
function inside(nm){ if(nm in IN) return IN[nm]; var g=(EP.geo.regions||{})[nm]; if(!g) return IN[nm]=null; var P=USN.decode(g), big=null, A=0; (P||[]).forEach(function(q){ var r=q[0], n=r.length/2, a=0, i, j; for(i=0,j=n-1;i<n;j=i++) a+=(r[j*2]-r[i*2])*(r[j*2+1]+r[i*2+1]); a=Math.abs(a/2)*Math.cos(r[1]*RAD); if(a>A){ A=a; big=r; } }); if(!big) return IN[nm]=null;
  var n=big.length/2, st=Math.max(1,Math.floor(n/220)), V=[], i, x0=1e9, x1=-1e9, y0=1e9, y1=-1e9; for(i=0;i<n;i+=st){ var x=big[i*2], y=big[i*2+1]; V.push([x,y]); x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); } var kx=Math.cos((y0+y1)/2*RAD)||.2, B=null, bd=0;
  for(var gx=1;gx<16;gx++) for(var gy=1;gy<16;gy++){ var X=x0+(x1-x0)*gx/16, Y=y0+(y1-y0)*gy/16, c=false, m=1e9; for(i=0;i<V.length;i++){ var a=V[i], b=V[(i+1)%V.length]; if((a[1]>Y)!==(b[1]>Y)&&X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+a[0]) c=!c; var ux=(b[0]-a[0])*kx, uy=b[1]-a[1], t=cl(((X-a[0])*kx*ux+(Y-a[1])*uy)/((ux*ux+uy*uy)||1e-9),0,1); m=Math.min(m,Math.hypot((X-a[0])*kx-ux*t,Y-a[1]-uy*t)); } if(c&&m>bd){ bd=m; B=[X,Y]; } }
  return IN[nm]=B?{ll:B,u:uv(B[0],B[1]),d:bd}:null; }
function keyOf(i,nm,p){ if(p!==null){ try{ var q=USAN_DGATE.region(i,nm,p); if(!q) return ''; return q.k<.9?'':q.key||q.to||''; }catch(e){} } return (ROME.SCENES[i].regions||{})[nm]||''; }
function facName(k,t){ var n=ROME.faName(k)||'', s=String(t).replace(/\s*[(（].*$/,'').trim(); return n&&t.indexOf(n)===0?n:s; }
var NM={t:0,i:-1,L:[]};
function names(i,p,E,now){ if(NM.i===i&&now-NM.t<500) return NM.L; var S=ROME.scene(i), o={x:0,y:0,z:0,w:0}, o2={x:0,y:0,z:0,w:0}, lim=1/E.dist+.05, G={}, R=Object.keys(EP.geo.regions||{}); NM={t:now,i:i,L:[]};
  (S.legend||[]).forEach(function(l){ if(l[0]==='neutral') return; G[l[0]]={k:l[0],text:(plan(i).fa||[]).indexOf(l[0])>=0?ROME.faName(l[0]):facName(l[0],l[1]),c:[]}; }); if(!Object.keys(G).length) return NM.L;
  R.forEach(function(nm){ var k=keyOf(i,nm,p), g=G[k]; if(!g) return; var q=inside(nm); if(!q) return; E.proj(q.u,o); if(!(o.w>.05&&o.z>lim)||o.x<20||o.x>E.W-20||o.y<20||o.y>E.H-20) return; E.proj(uv(q.ll[0],q.ll[1]+.5),o2); var px=Math.hypot(o2.x-o.x,o2.y-o.y)*2*q.d; if(px<13) return; g.c.push({u:q.u,px:px,nm:nm}); });
  Object.keys(G).forEach(function(k){ var g=G[k]; if(!g.c.length||(E.names||[]).indexOf(g.text)>=0) return; g.c.sort(function(a,b){ return b.px-a.px; }); g.c=g.c.slice(0,5); NM.L.push(g); }); return NM.L; }

/* ═ 한 장 ═ */
var own=false, bad=0, LOG={}, RV={t:0,v:[]}, PIN={t:0,i:-1,L:[]}, HU={t:0,L:[]};
function take(v){ var g=w.EXPLORATION_GLOBE; if(WAR||own===v||!g||!g.dbg) return; own=v; g.dbg({noArcs:v}); root.classList.toggle('usn-inl',v); }
function lane(i,j,now){ var SG=w.USAN_STAGE, v2=w.EXPLORATION_GLOBE.v2; if(SG.on(i)) return SG.lane(j); if(WAR) return {a:1,h:1}; if(now-RV.t>60){ RV.t=now; try{ RV.v=v2.probe().rv||[]; }catch(e){ RV.v=[]; } } var q=RV.v[j]; return q?{a:q[0],h:q[1]}:{a:1,h:1}; }
function hulls(now){ if(now-HU.t>30){ HU.t=now; HU.L=[]; try{ var G=w.EXPLORATION_GLOBE, q=G.ships&&G.ships(); (q&&q.items||[]).forEach(function(s){ if(s.a>.25&&s.v>.1) HU.L.push({x:s.x,y:s.y,r:13}); }); }catch(e){} } return HU.L; }
/* 싸움이 난 핀: 지금 보이는 점과, 그 이름표가 해를 이미 적고 있는지 */
function battles(i,now){ if(PIN.i===i&&now-PIN.t<160) return PIN.L; var L=[], b=plan(i).battle||[], S=ROME.scene(i); (S.pins||[]).forEach(function(p){ if(b.indexOf(p.id)<0) return; var e=$('#globeOverlay .gpin[data-id="'+p.id+'"]'); if(!e||e.style.display==='none'||!e.getClientRects().length) return; var l=e.nextElementSibling, on=!!l&&l.classList.contains('gpin-lbl')&&l.style.display!=='none'&&l.getClientRects().length>0, y=on&&$('small',l); L.push({id:p.id,u:uv(p.ll[0],p.ll[1]),dot:e,year:p.year||'',told:!!(y&&y.textContent),prev:e.classList.contains('mv-prev')}); }); PIN={t:now,i:i,L:L}; return L; }

var FB={};
function bounds(i){ var S=ROME.SCENES[i], SG=w.USAN_STAGE, on=SG.on(i), el=$$('#globeOverlay .gflbl'), n=-1, out=[]; (S.fronts||[]).forEach(function(f,k){ if(!f.label||on&&SG.flabel&&!SG.flabel(k)) return; n++; var e=el[n]; if(!e||e.style.display!=='none'||on&&SG.front&&SG.front(k)<1) return; var id=i+'/'+k, L=FB[id]||(FB[id]=even(f.ll,25).map(function(q){ return uv(q[0],q[1]); })); out.push({f:k,text:e.textContent,P:L,col:FA.demarc&&FA.demarc.text||'#F1E6CE'}); }); return out; }

function draw(c,E,top){
  var i=ROME.cur(); if(i<0) return; var now=performance.now(), u=cl(Math.sqrt(E.W/640),.86,1.22), G=w.USAN_DGATE, st=G.state?G.state():{}, staged=w.USAN_STAGE.on(i), p=staged?st.pct:null, H=hulls(now), j, q, R=[];
  for(j=0;j<14;j++){ q=arrow(i,j); if(!q) break; if(q.x&&!staged) break; var v=lane(i,j,now); if(!v||v.a<.02||v.h<.01) continue; var W=way(i,j,q.a,E); if(!W) continue; var k=kind(i,j,q.a), runs=lay(W,cl(v.h,0,1),E); if(!runs.length) continue; R.push({j:j,k:k,es:est(i,j),a:q.a,v:v,runs:runs,col:color(k,q.a)}); }
  var o={x:0,y:0,z:0,w:0}, lim=1/E.dist+.01;
  if(!top){ R.forEach(function(r){ r.runs.forEach(function(z){ stroke(c,z,r.k,r.es,r.col,r.v.a,u,H); }); }); return; }
  PTS=[]; R.forEach(function(r){ r.runs.forEach(function(z){ var e=z[z.length-1].s, s; for(s=0;s<=e;s+=9) PTS.push(at(z,s)); }); }); if(WAR) (EP.reveal.scenes[i].fx||[]).forEach(function(f){ if(f.t!=='line'||p!==null&&p<f.s) return; if(!f.inU) f.inU=even(f.ll,40).map(function(q){ return uv(q[0],q[1]); }); f.inU.forEach(function(q){ E.proj(q,o); if(o.w>.05) PTS.push({x:o.x,y:o.y}); }); });
  var dt=Math.min(80,now-LAST), W0=(E.rects||[]).concat(E.obs||[],walls(now),w.USAN_ATLAS?w.USAN_ATLAS.boxes():[]), B=W0.slice(), fs=Math.max(11.5,12.4*u), F=font(fs,700), D=11.6*u*(w.USAN_SCALE?w.USAN_SCALE.k(E.W,E.H):1), M=[]; LAST=now;   /* 표식은 휴대폰에서 병사 · 함선과 같은 배율로 키운다(assets/usan-world/unit-scale.js). 글자는 그대로 */
  R.forEach(function(r){ tip(c,r.runs[r.runs.length-1],r.col,r.v.a,u,r.k!=='line'); });
  /* 전투: 핀 바로 곁의 교차한 검. 이름표가 해를 적고 있으면 검만, 아니면 검 옆에 해를 적는다 */
  battles(i,now).forEach(function(b){ E.proj(b.u,o); if(!(o.w>.05&&o.z>lim)) return; var x=o.x, y=o.y, t=b.told||CLEAN?'':b.year, tw=t?width(c,t,F)+5:0, make=function(S){ var g=12.5+S+1; return [[-g,0],[-g*.74,-g*.74],[0,-g],[g*.74,-g*.74],[-g*.74,g*.74],[0,g],[g,0],[g*.74,g*.74]].map(function(m){ var lf=m[0]<0&&t; return {S:S,x:x+m[0]-S-(lf?tw:0),y:y+m[1]-S,w:S*2+tw,h:S*2,cx:x+m[0],cy:y+m[1],tx:lf?x+m[0]-S-tw:x+m[0]+S+5}; }); }, S=D*.9, KU=w.USAN_SCALE?w.USAN_SCALE.k(E.W,E.H):1, L=make(S); if(KU>1) L=L.concat(make(S/KU));   /* 키운 검이 들어갈 자리가 없으면 본디 크기로 */
    if(CLEAN) L.unshift({x:x-S,y:y-S,w:S*2,h:S*2,cx:x,cy:y});   /* 촬영 화면에는 핀의 번호가 없으므로 그 자리에 검을 세운다 */
    var s=seat(i+'b'+b.id,L,CLEAN?[]:B,E,now,dt); if(!s||s.al<.02) return; var al=s.al*(b.prev?.66:1); disc(c,'battle',s.r.cx,s.r.cy,s.r.S||S,'#F1E6CE',al); if(t) word(c,t,s.r.tx,s.r.cy+.5,F,'#F1E6CE',al); B.push(s.r); M.push({t:'battle',id:b.id,text:t||b.year,r:s.r,al:al}); });
  /* 길의 이름표: 길의 가운데부터 앞뒤로, 길 바로 옆의 빈자리에 */
  R.forEach(function(r){ var z=r.runs.reduce(function(a,b){ return b[b.length-1].s>a[a.length-1].s?b:a; }), Ls=z[z.length-1].s; if(r.v.h<.3||Ls<26*u) return; var t=r.a.label&&!CLEAN?ROME.arrowLabel(r.a.label):''; if(r.es&&!CLEAN) t=(t?t+' ':'')+T('est'); var ic=r.k==='fleet'?SHIP:r.k==='line'?'':r.k; if(!t&&!ic) return;
    var tw=t?width(c,t,F):0, dw=ic?D*2:0, wd=dw+(ic&&t?4:0)+tw, h=Math.max(ic?D*2:0,fs*1.25), L=[]; [.5,.4,.6,.3,.7,.2,.8].forEach(function(f){ var a=at(z,Ls*f), e=h/2+5*u, nx=-a.dy, ny=a.dx; if(ic&&!t&&f>.35&&f<.65) L.push({x:a.x-D,y:a.y-D,w:D*2,h:D*2,sw:0}); [1,-1].forEach(function(g){ var cx=a.x+nx*g*(e+Math.abs(nx)*wd/2), cy=a.y+ny*g*(e+Math.abs(ny)*2); L.push({x:cx-wd/2,y:cy-h/2,w:wd,h:h}); }); });
    var s=seat(i+'r'+r.j+(t?'t':''),L,B,E,now,dt); if(!s||s.al<.02){ if(t&&ic){ s=seat(i+'i'+r.j,[.5,.35,.65,.2,.8].map(function(f){ var a=at(z,Ls*f); return {x:a.x-D,y:a.y-D,w:D*2,h:D*2}; }),B,E,now,dt); t=''; } if(!s||s.al<.02) return; }
    var al=s.al*Math.max(r.v.a,.72)*ss((r.v.h-.3)/.15), b=s.r; if(ic) disc(c,ic,b.x+D,b.y+b.h/2,D,r.col,al); if(t) word(c,t,b.x+dw+(ic?4:0),b.y+b.h/2+.5,F,ink(r.k,r.a),al); B.push(b); M.push({t:r.k,es:r.es,j:r.j,text:t,r:b,al:al}); });
  /* 분계선의 이름: 엔진이 자리가 없어 숨긴 것만 선 옆에 적는다 */
  if(!CLEAN) bounds(i).forEach(function(g){ var tw=width(c,g.text,F), h=fs*1.3, L=[]; g.P.forEach(function(q){ E.proj(q,o); if(!(o.w>.05&&o.z>lim+.06)) return; L.push({x:o.x+8,y:o.y-h/2,w:tw,h:h},{x:o.x-8-tw,y:o.y-h/2,w:tw,h:h}); }); L.sort(function(a,b){ return Math.abs(a.y-E.H*.42)-Math.abs(b.y-E.H*.42); }); if(!L.length) return; var s=seat(i+'f'+g.f,L,B,E,now,dt); if(!s||s.al<.02) return; word(c,g.text,s.r.x,s.r.y+h/2+.5,F,g.col,s.al); B.push(s.r); M.push({t:'bound',text:g.text,r:s.r,al:s.al}); });
  /* 세력 이름 */
  if(!CLEAN) names(i,p,E,now).forEach(function(g){ var f=font(fs*1.04,600), tw=width(c,g.text,f), L=[]; g.c.forEach(function(q){ E.proj(q.u,o); [0,-18,18,-34,34].forEach(function(y){ if(Math.abs(y)<Math.max(6,q.px)) L.push({x:o.x-tw/2,y:o.y+y-9,w:tw,h:18}); }); }); if(!L.length) return; var s=seat(i+'n'+g.k,L,B,E,now,dt); if(!s||s.al<.02) return; word(c,g.text,s.r.x,s.r.y+9,f,FA[g.k]&&FA[g.k].text||'#F1E6CE',s.al*.9); B.push(s.r); M.push({t:'name',k:g.k,text:g.text,r:s.r,al:s.al}); });
  LOG={scene:i+1,pct:p,W:E.W,H:E.H,routes:R.map(function(r){ return {j:r.j,k:r.k,est:r.es,a:+r.v.a.toFixed(2),h:+r.v.h.toFixed(2),label:r.a.label||''}; }),marks:M.map(function(m){ return {t:m.t,id:m.id||m.j,est:!!m.es,text:m.text,al:+m.al.toFixed(2),x:Math.round(m.r.x),y:Math.round(m.r.y),w:Math.round(m.r.w),h:Math.round(m.r.h)}; }),
    hit:M.filter(function(m){ return m.al>.5&&over(m.r,W0)>.03; }).map(function(m){ return m.t+' '+(m.text||m.id||m.j); })};
}
function join(){ var SG=w.USAN_STAGE, was=SG.draw;
  SG.draw=function(c,E){ var me=this, i=ROME.cur(), S=ROME.SCENES[i], keep=null; function run(top){ if(bad>2) return; c.save(); try{ draw(c,E,top); }catch(e){ if(!bad&&w.console) console.warn('[usn-inline]',e&&e.stack||e); if(++bad>2){ take(false); root.classList.remove('usn-inl'); } } c.restore(); c.globalAlpha=1; }
    if(bad<=2) take(true); run(false);
    /* 1차 세계대전: 화살표를 여기서 그리므로 엔진의 전선 그리기에는 이번 한 번만 빈 목록을 준다 */
    if(WAR&&bad<=2&&S&&S.arrows){ keep=S.arrows; S.arrows=[]; } if(WAR) c.setLineDash=function(){};   /* 점선은 추정에만: 해상 봉쇄선도 실선으로 */
    try{ if(was) was.call(me,c,E); } finally { if(keep) S.arrows=keep; if(WAR) delete c.setLineDash; } run(true); };
  if(WAR) root.classList.add('usn-inl'); var g=w.EXPLORATION_GLOBE; if(g&&g.sg) g.sg.dirty(); }

/* ═ 지도 읽는 법 ═  범례는 여기에만 있다 */
var box=null;
function sample(k){ var col=k==='trade'?GOLD:k==='line'||k==='guess'?'#C9D0DA':'#E58A76'; if(k==='battle') return '<span class="ui-i">'+svg('battle','#F1E6CE')+'<em>1916</em></span>';
  var p=k==='fleet'?'M30 12q3.500-6 7 0t7 0 7 0 7 0 7 0':'M30 12H65', ic=k==='fleet'?SHIP:k==='guess'||k==='line'?'':k; return '<span class="ui-i">'+(ic?svg(ic,'#F4EFE4'):'<svg viewBox="0 0 24 24" aria-hidden="true"></svg>')+'<svg class="ui-l" viewBox="28 0 46 24" aria-hidden="true"><path d="'+p+'" style="fill:none;stroke:'+(k==='fleet'?'#8FC7EE':col)+';stroke-width:2.6'+(k==='guess'?';stroke-dasharray:5 4':'')+'"/><path d="M72 12l-8-4.500 2 4.500-2 4.500z" style="stroke:none;fill:'+(k==='fleet'?'#8FC7EE':col)+'"/></svg></span>'; }
function fill(){ var h=['army','fleet','battle','trade','guess','line'].map(function(k){ return '<li>'+sample(k)+'<span class="ui-t"><b>'+T(k)+'</b><small>'+T(k+'D')+'</small></span></li>'; }).join('');
  var L=$$('#legend .li').map(function(x){ var i=$('.sw',x), y=x.cloneNode(true), s=$('.sw',y), q=i&&getComputedStyle(i), b=$('.lg-x',y); if(b) b.remove(); if(s&&q) s.style.cssText='background:'+(q.backgroundImage!=='none'?q.backgroundImage+' '+q.backgroundPosition+' / '+q.backgroundSize+', ':'')+q.backgroundColor+';border:'+q.border+';border-radius:3px'; y.className=''; return y.textContent.trim()?'<li class="ui-c">'+y.innerHTML+'</li>':''; }).join('');
  $('h2',box).textContent=T('title'); box.setAttribute('aria-label',T('title')); $('.ui-x',box).setAttribute('aria-label',T('close')); $('.ui-signs',box).innerHTML=h; $('.ui-cols',box).innerHTML=L; $('h3',box).textContent=T('colors'); $('h3',box).hidden=!L; }
function show(on){ if(!box) return; if(on===!box.hidden) return; if(on) fill(); box.hidden=!on; root.classList.toggle('usn-reading',on); if(on){ show.back=d.activeElement; $('.ui-x',box).focus({preventScroll:true}); } else if(show.back&&show.back.focus) show.back.focus({preventScroll:true}); if(w.USN_BACK&&USN_BACK.sync) USN_BACK.sync(); }
var CSS=
'html.usn-inl body #globeOverlay .galbl,html.usn-inline:not(#_#_#_#_#_#_) body #legend{display:none !important}'+
/* 새 지도 화면의 [학습] 시트에 있던 범례 탭: 같은 내용이 ⋯ 시트의 [범례] 에 있다 */
'html.usn-inline #zen .z-tabs button:nth-child(4){display:none !important}'+
'html.usn-reading #usnRoot{z-index:2147483000 !important}'+
'#usnRead .ui-x:focus-visible{outline:2px solid currentColor;outline-offset:-7px;border-radius:12px}'+
'#usnRead{position:absolute;inset:0;z-index:2147482000;display:grid;place-items:center;padding:16px;background:rgba(4,8,15,.5);pointer-events:auto}#usnRead[hidden]{display:none}'+
'#usnRead .ui-b{box-sizing:border-box;width:min(440px,100%);max-height:min(100%,620px);overflow:auto;overscroll-behavior:contain;padding:6px 18px 18px;border:1px solid var(--usn-edge,rgba(173,183,197,.28));border-radius:14px;background:linear-gradient(var(--usn-panel-s,#0F1A2A),var(--usn-panel-s,#0F1A2A)) #0B1424;color:#F1F0EB;letter-spacing:-.01em}'+
'#usnRead .ui-h{display:flex;align-items:center;justify-content:space-between;margin:0 -8px 2px 0;padding-top:6px}#usnRead h2{margin:0;font-size:17px;font-weight:600}#usnRead h3{margin:14px 0 6px;font-size:13px;font-weight:600;color:#ADB7C5}'+
'#usnRead .ui-x{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;background:none;color:inherit}#usnRead .ui-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}'+
'#usnRead ul{list-style:none;margin:0;padding:0}#usnRead .ui-signs li{display:flex;align-items:center;gap:14px;min-height:46px;border-top:1px solid rgba(173,183,197,.14)}#usnRead .ui-signs li:first-child{border-top:0}'+
'#usnRead .ui-i{display:flex;align-items:center;gap:6px;flex:0 0 82px}#usnRead .ui-i svg{width:24px;height:24px;flex:none}#usnRead .ui-i .ui-l{width:50px;height:26px}#usnRead .ui-i em{font:600 14px/1 var(--num,inherit);font-style:normal;color:#F1E6CE}'+
'#usnRead .ui-t{display:flex;flex-direction:column;gap:1px;min-width:0;padding:5px 0}#usnRead .ui-t b{font-size:14.5px;font-weight:600;line-height:1.35}#usnRead .ui-t small{font-size:12.5px;line-height:1.4;color:#ADB7C5}'+
'#usnRead .ui-cols{display:flex;flex-wrap:wrap;gap:6px 16px}#usnRead .ui-c{display:inline-flex;align-items:center;gap:7px;font-size:13px;line-height:1.5}#usnRead .ui-c .sw{flex:none;width:12px;height:12px;box-sizing:border-box}'+
'@media (max-height:520px){#usnRead{padding:8px}#usnRead .ui-b{width:min(640px,100%)}#usnRead .ui-signs{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}#usnRead .ui-signs li:nth-child(2){border-top:0}}';
function shell(R){
  if(CLEAN) return; box=d.createElement('section'); box.id='usnRead'; box.hidden=true; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true');
  box.innerHTML='<div class="ui-b"><div class="ui-h"><h2></h2><button type="button" class="ui-x" data-usn-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg></button></div><ul class="ui-signs"></ul><h3></h3><ul class="ui-cols"></ul></div>';
  R.appendChild(box); $('.ui-x',box).addEventListener('click',function(e){ e.stopPropagation(); show(false); }); box.addEventListener('click',function(e){ e.stopPropagation(); if(e.target===box) show(false); });
  ['pointerdown','pointerup','wheel','touchstart'].forEach(function(n){ box.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!box.hidden){ e.stopPropagation(); e.preventDefault(); show(false); } },true);
  new MutationObserver(function(){ if(!box.hidden) fill(); names_(); }).observe(root,{attributes:true,attributeFilter:['lang']}); d.addEventListener('rome:scene',function(){ if(!box.hidden) fill(); });
  /* ⚙ 패널의 [범례] 칸: 띠를 켜고 끄는 대신 창을 연다 */
  w.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('.usn-cells [data-k="lg"]'); if(!b) return; e.preventDefault(); e.stopImmediatePropagation(); var g=$('.usn-cap'); if(g&&g.usnGear) g.usnGear.fold(); show(true); },true);
  var cell=$('.usn-cells [data-k="lg"]'); function plain(){ if(cell.hasAttribute('aria-pressed')) cell.removeAttribute('aria-pressed'); } if(cell){ cell.setAttribute('aria-haspopup','dialog'); plain(); new MutationObserver(plain).observe(cell,{attributes:true,attributeFilter:['aria-pressed']}); }
  /* 새 지도 화면(S40)에는 그 칸이 없으므로 ⋯ 시트의 맨 아래 단추 줄에 더한다 */
  var ends=root.classList.contains('usn-zen')&&$('.usn-opts .usn-ends'), eb=null; if(ends){ eb=d.createElement('button'); eb.type='button'; eb.className='usn-all usn-read-b'; eb.setAttribute('aria-haspopup','dialog'); eb.addEventListener('click',function(e){ e.stopPropagation(); show(true); }); ends.insertBefore(eb,ends.firstChild); }
  function names_(){ if(eb) eb.textContent=T('lg'); FONT=getComputedStyle(d.body).fontFamily||FONT; MW={}; NM.t=0; } names_();
}

/* ═ 시작 ═ */
var css=d.createElement('style'); css.id='usn-inline-css'; css.textContent=CSS; (d.head||root).appendChild(css); root.classList.add('usn-inline');
(function wait(n){ var U=w.USN; if(U&&U.loaded&&U.episode&&w.ROME&&w.USAN_STAGE&&w.USAN_DGATE&&w.EXPLORATION_GLOBE&&EXPLORATION_GLOBE.v2){
    EP=U.episode; CF=EP.inline; if(!CF||!CF.scenes){ root.classList.remove('usn-inline'); return; } WAR=!!EP.reveal.war; SHIP=CF.ship||'sail'; FA=EP.factions||{}; FONT=getComputedStyle(d.body).fontFamily||FONT; join(); return; }
  if(n<900) setTimeout(wait,60,n+1); else root.classList.remove('usn-inline'); })(0);
(function wait(n){ var R=d.getElementById('usnRoot'); if(R&&$('.usn-opts .usn-ends')){ if(root.classList.contains('usn-inline')) shell(R); return; } if(n<900) setTimeout(wait,60,n+1); })(0);
w.USN_INLINE={version:'1.1',log:function(){ return LOG; },open:function(){ show(true); },close:function(){ show(false); },errors:function(){ return bad; }};
})(window,document);
