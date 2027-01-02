/* 우산노트 · alexander-fx.js v1.1 — 알렉산드로스 지도 위의 진군·전투·공성·함대
   그림은 3D 모형에서 구운 2048×2048 한 장(units.webp · tools/bake-units.html)이다. 여덟 방향으로 구워 두어 가는 방향에 맞는 칸을 고른다.
   단일 엔진(core-v3)은 고치지 않는다. 순차 공개 무대(USAN_STAGE.draw)가 그리는 바로 그 화면 위에, episode.json reveal.scenes[].units 의 일정대로 얹는다.
     ["march", 시작%, 끝%, 진군로 번호, "부대", 덩이 수]      ["battle", 시작%, 끝%, [경도,위도], ["부대",덩이 수], ["부대",덩이 수], 이긴 쪽 "a"|"b", 방향(도)]
     ["siege", 시작%, 끝%, [경도,위도], "부대", 덩이 수]        ["camp", 시작%, 끝%, [경도,위도]]
     ["fleet", 시작%, 끝%, [[경도,위도],…], 척 수]             배는 USAN_SEA 로 해안까지의 거리를 재어 바다 위에만 놓는다. 좁으면 줄이고, 더 좁으면 그리지 않는다
   수효와 배치는 모식 표현이다. */
(function(){
'use strict';
var ME=document.currentScript.src, BASE=ME.replace(/[^\/]*$/,''), V=(ME.match(/\?v=[^&]+/)||[''])[0], R=Math.PI/180, TAU=Math.PI*2, C=256, im=new Image(), ok=false;
var ROW={pike:0,column:1,comp:2,pers:3,pcav:4,elep:5,trireme:6}, MISC={fort:0,tower:1,camp:2,hall:3}, SIDE={pike:'120,184,255',column:'120,184,255',comp:'120,184,255',pers:'255,150,96',pcav:'255,150,96',elep:'104,222,176',trireme:'160,206,255'};
/* 칸 안에서 발이 닿는 높이(위에서부터 비율) */ var FOOT={pike:.62,column:.66,comp:.56,pers:.58,pcav:.56,elep:.66,trireme:.58};
function dirty(){ var g=window.EXPLORATION_GLOBE; if(g&&g.sg&&g.sg.dirty) g.sg.dirty(); }
im.onload=function(){ ok=true; dirty(); }; im.src=BASE+'units.webp'+V;
function clamp(v,a,b){ return v<a?a:v>b?b:v; } function ss(a,b,x){ x=clamp((x-a)/((b-a)||1e-9),0,1); return x*x*(3-2*x); }
function hash(a,b){ var x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x); }
function U(o,l){ var c=Math.cos(l*R); return [c*Math.sin(o*R),Math.sin(l*R),c*Math.cos(o*R)]; }
function dir(an){ return ((Math.round(an/(TAU/8))%8)+8)%8; }
/* 여덟 방향 그림: 경계에서 왔다 갔다 하지 않게, 지금 그림에서 31° 넘게 벗어날 때만 바꾼다 */
var SB={}, DM={}; function dirOf(id,an){ var q=DM[id], d; if(q!=null){ d=an-q*TAU/8; d-=Math.round(d/TAU)*TAU; if(Math.abs(d)<.54) return q; } return DM[id]=dir(an); }
function draw(c,E){
  var g=window.USAN_DGATE, st=g&&g.state&&g.state(), D=window.USN&&USN.episode&&USN.episode.reveal, d=st&&D&&D.scenes[st.scene]; if(!ok||!d||!d.units||!window.USAN_STAGE||!USAN_STAGE.on(st.scene)||document.documentElement.classList.contains('mv-explore')) return;
  var p=st.pct, t=E.reduce?0:E.t, still=E.reduce, W=E.W, H=E.H, full=window.USAN_FX?st.q==='full':false, o={x:0,y:0,z:0,w:0}, Z=clamp(Math.min(W,H*1.25)/560,.98,1.4)*clamp(Math.pow(.34/Math.max(.05,E.dist-1),.35),.62,1.12), S=80*Z, list=[];
  function pt(q){ E.proj(q.length===2?U(q[0],q[1]):q,o); return {x:o.x,y:o.y,v:o.w>.02?clamp((o.z-E.limb)/.05,0,1):0}; }
  /* 병사는 땅에만: 한 덩이의 발자국(가운데·양 끝)이 모두 뭍인 가장 가까운 자리로 옮기고, 가까이에 뭍이 없으면 그리지 않는다.
     화면에서 옮긴 만큼을 경도·위도로 바꿔 엔진의 해안선 자료(USAN_SEA)와 대조한다. 한 번 찾은 자리는 그 부대가 기억해 떨리지 않는다 */
  function ground(f,z,sz){ var q=f[3], F=window.USAN_SEA&&(f._f||(f._f=USAN_SEA.field([q]))); if(!F) return null; var X=pt([q[0]+.25,q[1]]), Y=pt([q[0],q[1]+.25]), ax=(X.x-z.x)*4, ay=(X.y-z.y)*4, bx=(Y.x-z.x)*4, by=(Y.y-z.y)*4, D=ax*by-ay*bx, mem=f._m||(f._m={}), got=[]; if(Math.abs(D)<1e-6) return null;
    function w1(x,y){ x-=z.x; y-=z.y; return F.d(q[0]+(x*by-y*bx)/D,q[1]+(y*ax-x*ay)/D)>-.004; }
    function wet(x,y){ return w1(x,y)||w1(x-sz*.26,y)||w1(x+sz*.26,y)||w1(x,y-sz*.10)||w1(x,y+sz*.10); }
    function clear(x,y){ for(var i=0;i<got.length;i++) if(Math.abs(got[i][0]-x)<sz*.40&&Math.abs(got[i][1]-y)<sz*.26) return false; return true; }
    return {wet:wet, sea:function(x,y){ x-=z.x; y-=z.y; return F.d(q[0]+(x*by-y*bx)/D,q[1]+(y*ax-x*ay)/D)>0?1:0; }, at:function(id,x,y,max){ var m=mem[id], hit=null, R_, n, u, v; if(!wet(x,y)){ mem[id]=null; hit=[x,y]; } else if(m&&!wet(x+m[0]*Z,y+m[1]*Z)) hit=[x+m[0]*Z,y+m[1]*Z]; else for(var pass=0;pass<2&&!hit;pass++) for(R_=6;R_<=max&&!hit;R_+=6) for(n=0;n<16;n++){ u=x+Math.cos(n*.3927)*R_*Z; v=y+Math.sin(n*.3927)*R_*Z; if(!wet(u,v)&&(pass||clear(u,v))){ hit=[u,v]; mem[id]=[(u-x)/Z,(v-y)/Z]; break; } } if(hit) got.push(hit); return hit; }}; }
  function LL(u){ return [Math.atan2(u[0],u[2])/R,Math.asin(clamp(u[1],-1,1))/R]; }
  function log(k,n,sea){ if(window.__SEALOG&&n) __SEALOG.push({k:k,n:n,sea:sea,d:sea?-1:1}); }
  function env(a,b,m){ m=m||2.2; return Math.min(ss(a,a+m,p),b>=100?1:1-ss(b-m,b,p)); }
  function glow(x,y,r,k,a){ if(a<.01) return; var q=c.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba('+k+','+a.toFixed(3)+')'); q.addColorStop(1,'rgba('+k+',0)'); c.fillStyle=q; c.fillRect(x-r,y-r,r*2,r*2); }
  /* 부대 한 덩이: 진영은 발밑의 옅은 빛으로 가린다 */
  function put(k,an,x,y,z,a,id){ if(a<.02||x<-z||y<-z||x>W+z||y>H+z) return; c.save(); c.globalAlpha=1; c.translate(x,y); c.scale(1,.5); glow(0,0,z*.46,SIDE[k],.50*a); c.restore(); c.globalAlpha=a; c.drawImage(im,(id?dirOf(id,an):dir(an))*C,ROW[k]*C,C,C,x-z/2,y-z*FOOT[k],z,z); c.globalAlpha=1; }
  function misc(k,x,y,z,a,f){ if(a<.02) return; c.globalAlpha=a; c.drawImage(im,MISC[k]*C,7*C,C,C,x-z/2,y-z*(f||.62),z,z); c.globalAlpha=1; }
  function dust(x,y,r,a,s){ for(var i=0;i<(full?6:3);i++){ var u=still?.5:(t*.22+hash(i,s))%1; glow(x+(hash(i,s+3)-.5)*r*1.6+u*r*.5,y-u*r*.35+(hash(i,s+5)-.4)*r*.5,r*(.32+u*.5),'176,146,104',a*.26*(1-u)); } }
  d.units.forEach(function(f,fi){ var k=f[0], a=f[1], b=f[2]; if(p<a||p>b) return; var e=env(a,b), r=clamp((p-a)/(b-a),0,1), i, z, n;
    if(k==='march'){ var L=E.lane(f[3]), ln=USAN_STAGE.lane(f[3]); if(!L||!ln||ln.h<=.01) return; var T=L.pts, M=T.length, h=ln.h, gap=S*.60, acc=0, need=0, q0=null, m=0, end=ln.h>=1?1-ss(b-(b-a)*.25,b,p):1; n=full?f[5]:Math.max(2,Math.ceil(f[5]*.7)); var FL=f._l; if(FL===undefined&&window.USAN_SEA){ var way=[]; for(var g=0;g<M;g+=Math.max(1,Math.floor(M/24))) way.push(T[g].length===2?T[g]:LL(T[g])); FL=f._l=USAN_SEA.field(way)||null; } var dry=0, seaN=0;
      /* 길 위를 화면 거리로 재며 사이를 이어 읽는다(표본 칸에 걸려 덜컥거리지 않게) */ var st3=Math.max(1,Math.round(M/420)), J=h*(M-1), pf=function(x){ x=clamp(x,0,M-1); var i0=Math.min(M-2,Math.floor(x)), u=x-i0, A=pt(T[i0]), B=pt(T[i0+1]); return {x:A.x+(B.x-A.x)*u,y:A.y+(B.y-A.y)*u,v:A.v+(B.v-A.v)*u}; }; q0=pf(J);
      for(var j=J;j>-st3&&m<n;j-=st3){ z=pf(j); var sg=Math.hypot(z.x-q0.x,z.y-q0.y); while(m<n&&acc+sg>=need){ var fr=sg>1e-6?(need-acc)/sg:0, X=clamp(j+st3*(1-fr),0,J), zx=q0.x+(z.x-q0.x)*fr, zy=q0.y+(z.y-q0.y)*fr, wa=pf(X+M/80), wb=pf(X-M/40), dx=wa.x-wb.x, dy=wa.y-wb.y, bob=still?0:Math.sin(t*3+m*1.9)*.35*Z, tj=T[clamp(Math.round(X),0,M-1)], g0=tj.length===2?tj:LL(tj), g1=FL?FL.d(g0[0],g0[1]):-1, zg=pt(g0), zn=pt([g0[0],g0[1]+.25]), ppd=Math.max(4,Math.hypot(zn.x-zg.x,zn.y-zg.y)*4), ok2=g1<=-Math.min(.10,S*.12/ppd), vs=1; /* 바닷길 구간에서는 병사를 그리지 않는다. 뭍과 바다의 경계에서는 서서히 */ if(window.USAN_STEADY&&!still){ var ky='al'+st.scene+'/'+fi+'/'+m, vq=SB[ky]; if(!vq||t<vq.t||t-vq.t>.4) vq=SB[ky]={a:ok2?1:0,t:t}; else { var dv=Math.min(.05,t-vq.t)/.22; vq.a=clamp(vq.a+(ok2?dv:-dv),0,1); vq.t=t; } vs=vq.a; } else vs=ok2?1:0; if(ok2){ dry++; if(g1>0) seaN++; } if(vs>.03){ list.push([m===0&&f[4]==='column'?'comp':f[4],Math.atan2(dy,dx),zx,zy+bob,S*(m?.94:1),e*end*z.v*vs*(1-m/n*.28)]); list[list.length-1].id='m'+st.scene+'/'+fi+'/'+m; if(m===n-1||m===0) list[list.length-1].d=1; } m++; need+=gap; } acc+=sg; q0=z; } log('army'+fi,dry,seaN); }
    else if(k==='battle'){ z=pt(f[3]); if(!z.v) return; var GR=ground(f,z,S), cnt=0, bsea=0, A=(f[7]||0)*R, ca=Math.cos(A), sa=Math.sin(A), close=ss(a,a+(b-a)*.40,p), mel=ss(a+(b-a)*.34,a+(b-a)*.46,p)*(1-ss(b-(b-a)*.2,b,p)), lose=ss(a+(b-a)*.52,b-(b-a)*.08,p);
      [[f[4],-1,'a'],[f[5],1,'b']].forEach(function(s){ var N=full?s[0][1]:Math.max(2,Math.ceil(s[0][1]*.75)), per=Math.min(3,N), win=f[6]===s[2]; for(i=0;i<N;i++){ var rk=Math.floor(i/per), inr=Math.min(per,N-rk*per), fl=(i%per)-(inr-1)/2, kk=Array.isArray(s[0][0])?s[0][0][i%s[0][0].length]:s[0][0], dd=(112-close*72+rk*46+(win?-mel*8:lose*56))*Z*s[1], sp=fl*48*Z, x=z.x+dd*ca-sp*sa*.9, y=z.y+42*Z+dd*sa*.72+sp*ca*.66+(still?0:Math.sin(t*3.2+i*2.1)*mel*.9*Z), al=win?1:1-ss(.35+hash(i,fi)*.4,1,lose); if(GR){ var hh=GR.at(s[2]+i,x,y,110); if(!hh) continue; if(window.USAN_STEADY&&!still){ var hq=USAN_STEADY.seat(SB,'b'+st.scene+'/'+fi+s[2]+i,t,hh[0]-x,hh[1]-y,1,60); x+=hq.x; y+=hq.y; al*=hq.a; /* 미끄러지는 길이 물 위면 해안선까지만 목표 쪽으로 당긴다(M02) */ if(GR.sea(x,y)){ var k0=0,k1=1,xs=x,ys=y; for(var bi=0;bi<6;bi++){ var km=(k0+k1)/2; if(GR.sea(xs+(hh[0]-xs)*km,ys+(hh[1]-ys)*km)) k0=km; else k1=km; } x=xs+(hh[0]-xs)*k1; y=ys+(hh[1]-ys)*k1; } } else { x=hh[0]; y=hh[1]; } bsea+=GR.sea(x,y); } cnt++; var face=Math.atan2(-s[1]*sa*.72,-s[1]*ca)+(!win&&lose>.55?Math.PI:0); list.push([kk,face,x,y,S,al*e*z.v]); } }); log('battle'+fi,cnt,bsea);
      if(mel>.02){ dust(z.x,z.y+42*Z,56*Z,mel*e*z.v,fi); list.sp=list.sp||[]; list.sp.push([z,mel*e*z.v]); } }
    else if(k==='siege'){ z=pt(f[3]); if(!z.v) return; if(!f[7]) misc('fort',z.x,z.y+S*.16,S*1.10,e*z.v,.60); /* 같은 자리에 유적이 서는 도시(티레)는 성채를 겹쳐 그리지 않는다 */ n=full?f[5]:Math.ceil(f[5]*.75); var GS=ground(f,z,S*.86), cs=0, csea=0; for(i=0;i<n;i++){ var an=(i+.5)/n*TAU+.35, Q=(94-ss(a,b,p)*18)*Z; if(Math.sin(an)<-.75) an+=.55; var sx=z.x+Math.cos(an)*Q, sy=z.y+Math.sin(an)*Q*.62; if(GS){ var gs=GS.at(i,sx,sy,72); if(!gs) continue; sx=gs[0]; sy=gs[1]; csea+=GS.sea(sx,sy); } cs++; list.push([i%3===2?'comp':f[4],Math.atan2((z.y-sy)/.62,z.x-sx),sx,sy,S*.86,e*z.v]); } log('siege'+fi,cs,csea); if(f[6]) list.push(['*tower',0,z.x+52*Z-ss(a,b,p)*20*Z,z.y+26*Z,S*.98,e*z.v]); }
    else if(k==='camp'){ z=pt(f[3]); if(z.v){ var gc=ground(f,z,S*.8), hc=gc&&gc.at(0,z.x,z.y,60); if(hc){ z.x=hc[0]; z.y=hc[1]; } if(!gc||hc) misc('camp',z.x,z.y,S*.90,e*z.v,.60); glow(z.x,z.y,34*Z,'255,176,88',.26*e*z.v*(still?1:.85+.15*Math.sin(t*7))); } }
    else if(k==='fleet'&&window.USAN_SEA){ var F=f._f||(f._f=USAN_SEA.field(f[3])), Y=f[3], cum=f._c; if(!F) return; if(!cum){ cum=[0]; for(i=1;i<Y.length;i++) cum.push(cum[i-1]+Math.hypot((Y[i][0]-Y[i-1][0])*Math.cos(Y[i][1]*R),Y[i][1]-Y[i-1][1])); f._c=cum; } var len=cum[cum.length-1], at=function(u){ u=clamp(u,0,1)*len; for(var q=1;q<Y.length-1&&u>cum[q];) q++; var s=(u-cum[q-1])/((cum[q]-cum[q-1])||1); return [Y[q-1][0]+(Y[q][0]-Y[q-1][0])*s,Y[q-1][1]+(Y[q][1]-Y[q-1][1])*s]; };
      n=full?f[4]:Math.max(1,Math.ceil(f[4]*.7)); for(i=0;i<n;i++){ var lead=f[5]?1:clamp(r*1.18,0,1), u=lead-i*(f[5]?1/n:.62*S/Math.max(60,f._p||200))*(f[5]?1:.62); if(u<0) continue; if(f[5]) u=(i+.5)/n; var c0=at(u), z0=pt(c0), z1=pt([c0[0],c0[1]+.5]), ppd=Math.max(4,Math.hypot(z1.x-z0.x,z1.y-z0.y)*2); if(!i) f._p=ppd*len; var sz=S*1.16, rd=sz*.40/ppd, q2=USAN_SEA.ship(F,at,u,.03,rd,'alx'+fi+'/'+i); if(q2.d<rd*.5) continue; sz*=clamp(q2.d/rd,.5,1); z=pt(q2.ll); var w2=pt(USAN_SEA.ship(F,at,clamp(u+.02,0,1),.03,rd,'').ll), w3=pt(USAN_SEA.ship(F,at,clamp(u-.02,0,1),.03,rd,'').ll), aa=Math.atan2(w2.y-w3.y,w2.x-w3.x), al2=e*z.v*(f[5]?1:Math.min(1,(1-r)*14+.0+(b>=100?1:.25)));
        /* 항적은 뒤가 바다일 때만 */ var bx=z.x-Math.cos(aa)*sz*.62, by=z.y-Math.sin(aa)*sz*.62; var tail=at(clamp(u-.03,0,1)); if(!f[5]&&F.d(tail[0],tail[1])>rd*.35){ var gw=c.createLinearGradient(z.x,z.y,bx,by); gw.addColorStop(0,'rgba(208,232,246,'+(.30*al2).toFixed(3)+')'); gw.addColorStop(1,'rgba(208,232,246,0)'); c.strokeStyle=gw; c.lineWidth=sz*.10; c.lineCap='round'; c.beginPath(); c.moveTo(z.x,z.y); c.lineTo(bx,by); c.stroke(); }
        if(window.__ALXSEA) __ALXSEA.push([+q2.ll[0].toFixed(3),+q2.ll[1].toFixed(3),+q2.d.toFixed(3)]); list.push(['trireme',aa,z.x,z.y+(still?0:Math.sin(t*1.5+i*2)*1.1*Z),sz,al2]); } }
  });
  list.sort(function(x,y){ return x[3]-y[3]; }).forEach(function(q){ if(q[0]==='*tower') misc('tower',q[2],q[3],q[4],q[5],.80); else { if(q.d) dust(q[2],q[3],20*Z,q[5]*.8,q[4]|0); put(q[0],q[1],q[2],q[3],q[4],q[5],q.id); } });
  (list.sp||[]).forEach(function(s){ for(var i=0;i<(full?11:5);i++){ var u=still?.5:(t*1.5+hash(i,1)*9)%1, x=s[0].x+(hash(i,2)-.5)*34*Z, y=s[0].y+32*Z+(hash(i,4)-.5)*56*Z, w=(2.6+u*4)*Z; c.globalAlpha=s[1]*(1-u)*.8; c.strokeStyle='#ffe9bd'; c.lineWidth=1.1; c.beginPath(); c.moveTo(x-w,y); c.lineTo(x+w,y); c.moveTo(x,y-w); c.lineTo(x,y+w); c.stroke(); } c.globalAlpha=1; }); }
/* 엔진이 다 뜬 뒤에 무대 그리기 뒤에 잇는다 */
(function hook(){ var s=window.USAN_STAGE; if(!s||!s.draw||!window.USAN_DGATE){ setTimeout(hook,80); return; } if(s.draw.alx) return; var d=s.draw, bad=0; s.draw=function(c,E){ d.call(s,c,E); if(bad>2) return; c.save(); try{ draw(c,E); }catch(e){ if(!bad++&&window.console) console.warn('[alexander-fx]',e); } c.restore(); c.globalAlpha=1; }; s.draw.alx=1; dirty(); })();
})();

/* ── 녹음 파일이 아직 없을 때: 언어 창의 한국어 음성도 다른 언어와 같이 '준비 중'으로 보인다.
      녹음이 완성되면 episode.json 의 audio.narration 에 파일 주소(../../audio/alexander/ko/scene-{nn}.mp3)를 적는다. 그러면 이 표시는 스스로 사라진다.
      그전까지 주소 칸을 비워 둔다. 없는 파일을 묻지 않으므로 콘솔에 오류가 찍히지 않는다 ── */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, SOON = { ko: '준비 중', en: 'Soon', ja: '準備中', 'zh-TW': '準備中', 'zh-CN': '准备中' },
    SAY = { ko: '음성은 준비 중이에요', en: 'Audio is coming soon', ja: '音声は準備中です', 'zh-TW': '語音準備中', 'zh-CN': '语音准备中' };
  function t(o) { return o[root.getAttribute('lang') || 'ko'] || o.ko; }
  function start(list) {
    if (!(window.USN && USN.slot)) return; var EP = USN.slot(0, 'ko');
    Promise.resolve(!EP).then(function (empty) {
      if (!empty) return;
      function mark() {
        var b = list.querySelector('[data-aud="ko"]'); if (!b) return;
        var s = b.lastChild, w = t(SOON), set = function (k, v) { if (b.getAttribute(k) !== v) b.setAttribute(k, v); };
        set('aria-checked', 'false'); set('aria-disabled', 'true'); set('aria-label', '한국어 (' + w + ')');
        if (s.textContent !== w) s.textContent = w;
      }
      /* 녹음이 들어갈 자리(지금은 0바이트 자리표시). 검사기가 '준비 중'으로 센다 */ var H = window.USANNOTE_HYBRID_CONFIG; if (H) H.audio = { base: 'audio/alexander/ko/', prefix: 'scene-', pad: 2, ext: '.mp3' };
      mark(); new MutationObserver(mark).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked', 'aria-disabled', 'aria-label'] });
      list.addEventListener('click', function (e) {
        if (!e.target.closest('[data-aud="ko"]')) return;
        e.preventDefault(); e.stopPropagation();
        var g = doc.getElementById('goldToast'); if (!g) return;
        g.textContent = t(SAY); g.classList.add('on'); clearTimeout(g._alx); g._alx = setTimeout(function () { g.classList.remove('on'); }, 1800);
      }, true);
    });
  }
  (function wait(n) { var l = doc.getElementById('audList'); if (l && l.firstChild) start(l); else if (n < 200) setTimeout(wait, 100, n + 1); })(0);
})();

/* ── 아직 오지 않은 때의 나라 이름과 범례는 보이지 않는다: 원고의 reveal.scenes[].before = {until, labels, legend}.
      until 은 그 장면의 단계가 바뀌는 자리(%)와 같다. 탐험 화면은 끝난 모습을 보여 주므로 그대로 둔다 ── */
(function () {
  'use strict';
  function name(R, k, l) { for (var i = 0; i < R.N; i++) { var g = (orig.call(R, i, l).legend || []).filter(function (x) { return x[0] === k; })[0]; if (g) return g; } return null; }
  var orig;
  (function hook(n) {
    var R = window.ROME, G = window.USAN_DGATE;
    if (!R || !R.scene || !G || !G.state || !window.USN || !USN.episode) { if (n < 400) setTimeout(function () { hook(n + 1); }, 50); return; }
    orig = R.scene;
    R.scene = function (i, l, raw) {
      var o = orig.apply(R, arguments), d = USN.episode.reveal.scenes[i], b = d && d.before, st, ex = document.documentElement.classList.contains('mv-explore');
      /* 탐험 화면의 자막은 두 줄에 다 들어오는 짧은 글로 쓴다. 긴 본문은 학습 화면에 있다 */
      if (ex && o && !raw && d && d.brief) { var x = {}, z; for (z in o) x[z] = o[z]; x.lede = d.brief[Math.max(0, ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'].indexOf(l || document.documentElement.getAttribute('lang') || 'ko'))]; x.points = []; x.exam = ''; return x; }
      if (!b || !o || raw || ex) return o;
      st = G.state(); if (st.scene !== i || st.pct >= b.until) return o;
      var c = {}, k; for (k in o) c[k] = o[k];
      c.labels = b.labels; c.legend = b.legend.map(function (x) { return name(R, x, l); }).filter(Boolean); return c;
    };
    try { R.setI18n({}); } catch (e) {}
  })(0);
})();

/* ── 범례 닫기 단추가 마지막 항목 위에 얹히지 않게 오른쪽 자리를 비워 둔다(학습 화면 · 낮은 가로 화면) ── */
(function () { var s = document.createElement('style'); s.textContent = '@media(max-height:480px){html.mv-study.mv-study.mv-study #mapbox #legend.legend,html.mv-study.mv-study.mv-study #legend.legend.legend{padding-right:30px!important}}' +
  /* 세로 폰의 연표: 해를 한 줄로 */ '@media(max-width:480px){#steps .step::after{font-size:12px!important;white-space:nowrap}}'; document.head.appendChild(s); })();
