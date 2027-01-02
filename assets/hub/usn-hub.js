/* 우산노트 · usn-hub.js v1.0 (2027-01-02 시범) — 단일 허브(assets/hub/hub.json)의 유적 · 항구 · 위인 · 박물관을 지도에 레이어로 보인다

   켜고 끄기   ⚙ 패널(새 지도 화면은 ⋯ 더보기)의 '지도 레이어' 한 줄. 처음에는 모두 꺼져 있고 편마다 기억한다(usannote_hub_v1:<쪽>). '유적 모형'은 원래 서 있던 3D 모형(assets/monuments)을 감추고 보이는 것이고 처음에는 켜져 있다
   보이는 것   slice/<쪽>.json 에 든 것만. 그 지역 안에 있고 그 장면의 때에 맞는 것을 scripts/hub.py 가 미리 골라 둔다. 재생이 아직 다다르지 않은 해의 것은 나오지 않고, 위인은 그 사람의 핀이 나온 뒤에 선다
   자리        언제나 실제 좌표. 이름표만 둘레의 빈자리로 비키고(글 · 단추 · 핀 · 모형과 겹침 0), 빈자리가 없으면 그리지 않는다. 한 번에 휴대폰 7개, 넓은 화면 12개까지
   팝업        유물 팝업(assets/heritage/usn-heritage.js)과 위인 창(assets/people/usn-people.js)이 아는 것은 그대로 맡기고, 나머지는 같은 모양의 창을 연다. 글씨 크기(− ↺ +)도 같은 값을 쓴다. 재생을 멈추지 않는다(S35). 뒤로 가기는 assets/shell/usn-back.js 가 맡는다(S23)
   붙이는 법   <script src="assets/hub/usn-hub.js?v=1.0" data-slice="" defer></script> 한 줄. data-slice 의 값은 scripts/hub.py sync 가 채운다. ?clean=1 과 미리보기에는 붙지 않는다
   여기에 이름이나 사실을 적지 않는다 */
(function(w,d){
'use strict';
if(w.USN_HUB||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var root=d.documentElement, me=d.currentScript, BASE=new URL('.',me.src).href, SITE=new URL('../../',BASE).href, VER=me.getAttribute('data-slice')||'1', SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), KEY='usannote_hub_v1:'+SLUG, CAPK='usannote_capbox_v1';
var LG=['ko','en','ja','zh-TW','zh-CN'], DATA=null, by={}, NS='http://www.w3.org/2000/svg';
function li(){ var l=(root.lang||'ko').toLowerCase(); return /^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
function has(c){ return root.classList.contains(c); }
var TX={ t:['지도 레이어','Map layers','地図レイヤー','地圖圖層','地图图层'], note:['이 장면의 시대와 지역에 맞는 것만 보입니다','Shows only what fits this scene’s period and region','この場面の時代と地域に合うものだけを表示します','只顯示符合此場景時代與地區的項目','只显示符合此场景时代与地区的项目'],
 site:['유적','Sites','遺跡','遺跡','遗迹'], port:['항구','Ports','港','港口','港口'], person:['위인','People','人物','人物','人物'], museum:['박물관','Museums','博物館','博物館','博物馆'], model:['유적 모형','3D models','遺跡の模型','遺跡模型','遗迹模型'],
 hl:['이 시대의 소장품','From this period','この時代の所蔵品','這個時代的藏品','这个时代的藏品'], now:['오늘날의 박물관','Museum today','現在の博物館','現今的博物館','现今的博物馆'],
 im:['자체 제작 상상화입니다. 실제 얼굴 자료가 아닙니다.','Our own imagined portrait, not based on a record of the real face.','自作の想像画です。実際の顔の資料ではありません。','自製的想像畫，並非真實容貌的資料。','自制的想象画，并非真实容貌的资料。'],
 old:['옛 초상화를 다듬은 그림입니다.','Retouched from an old portrait.','古い肖像画を整えた絵です。','依舊有肖像畫修整而成。','依旧有肖像画修整而成。'],
 close:['닫기','Close','閉じる','關閉','关闭'], less:['글씨 작게','Smaller text','文字を小さく','縮小文字','缩小文字'], more:['글씨 크게','Larger text','文字を大きく','放大文字','放大文字'], home:['글씨 크기 처음으로','Reset text size','文字サイズを元に戻す','還原文字大小','还原文字大小'] };
function T(k){ return TX[k][li()]; }
function el(t,c,x){ var e=d.createElement(t); if(c) e.className=c; if(x!==undefined) e.textContent=x; if(t==='button') e.type='button'; return e; }
var IC={ site:'<path d="M3 9.500 12 4l9 5.500M5 20h14M6.500 10v7.500M12 10v7.500M17.500 10v7.500"/>', port:'<circle cx="12" cy="5.500" r="2.200"/><path d="M12 7.700V20M8 11h8M4.500 13.500c.6 4 3.600 6.500 7.500 6.500s6.900-2.500 7.500-6.500"/>', museum:'<path d="M4 20h16M5 9.500h14L12 4zM7 10v7M12 10v7M17 10v7M5 17h14"/>',
 less:'<path d="M5 12h14"/>', home:'<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500v4h4"/>', more:'<path d="M5 12h14M12 5v14"/>', close:'<path d="M6 6l12 12M18 6L6 18"/>' };
function svg(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>'; }

/* ═ 켠 레이어 ═ */
var on={model:true};
(function(){ try{ var s=localStorage.getItem(KEY); if(s!==null){ on={model:false}; s.split(',').forEach(function(k){ if(k) on[k]=true; }); } }catch(e){} })();
function keep(){ var L=Object.keys(on).filter(function(k){ return on[k]; }); try{ if(L.length===1&&on.model) localStorage.removeItem(KEY); else localStorage.setItem(KEY,L.join(',')); }catch(e){} }
function set(k,v){ on[k]=v===undefined?!on[k]:!!v; keep(); apply(); paint(); }
function apply(){ root.classList.toggle('hub-nomodel',!on.model); if(any()) go(); else stop(); }
function any(){ return !!DATA&&DATA.layers.some(function(k){ return on[k]; }); }

var css=el('style'); css.id='usn-hub-css'; css.textContent=
'.hub-nomodel :is(.mon-l,.mon-ul){display:none}'+
'.hub-l{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:7;contain:layout style}'+
'.hub-p{--c:#E9DFC8;all:unset;position:absolute;left:0;top:0;box-sizing:border-box;display:flex;align-items:center;gap:5px;height:26px;padding:0 9px 0 5px;border:1px solid color-mix(in srgb,var(--c) 62%,transparent);border-radius:999px;background:rgba(8,14,25,.86);color:#F4EFE2;font:600 12px/1 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif;letter-spacing:0;white-space:nowrap;cursor:pointer;pointer-events:auto;opacity:0;visibility:hidden;transition:opacity .2s ease-out,visibility 0s .2s;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}'+
'.hub-p::after{content:"";position:absolute;inset:-7px 0}.hub-p.on{opacity:1;visibility:visible;transition:opacity .25s ease-out}.hub-p:active{opacity:.78}.hub-p:focus-visible{outline:2px solid #ffe2a0;outline-offset:2px}'+
'.hub-l .hub-p.hub-p svg{position:static!important;inset:auto;transform:none;width:16px!important;height:16px!important;flex:none;fill:none;stroke:var(--c);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.hub-p.port{--c:#C9DB74}.hub-p.museum{--c:#F29BC1}.hub-p.person{--c:#E9C98A;height:36px;padding:0 11px 0 2px;gap:6px}.hub-p img{display:block;width:32px;height:32px;flex:none;border-radius:50%;clip-path:circle(48.7%)}'+
'.hub-d{position:absolute;left:-4px;top:-4px;width:8px;height:8px;box-sizing:border-box;border:1.5px solid #F4EFE2;border-radius:50%;background:rgba(8,14,25,.7);opacity:0;transition:opacity .2s}.hub-d.on{opacity:1}.hub-s{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}.hub-s line{stroke:#F4EFE2;stroke-width:1.2;opacity:.7}'+
'#usnPop .hub-x .usn-her-p.hub-f{width:auto;height:min(210px,30vh);margin:12px auto 0;aspect-ratio:1;padding:0;background:none;border-radius:50%;clip-path:circle(49%)}#usnPop .hub-x .hub-h{margin:13px 0 0;font-size:.875em;font-weight:700;color:var(--usn-accent,#E6CC92)}#usnPop .hub-x .hub-i{display:flex;flex-wrap:wrap;gap:0 10px;margin:5px 0 0;font-size:.95em;line-height:1.5}#usnPop .hub-x .hub-i span{color:#A6ADB9}#usnPop .hub-x.noimg .usn-her-b{display:block}'+
'.usn-opts:not(#_#_) .hub-g.hub-g{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.usn-opts:not(#_#_) .hub-g button span{font-weight:500;opacity:.8}'+
'@media(prefers-reduced-motion:reduce){.hub-p,.hub-d{transition:none!important}}@media print{.hub-l{display:none}}';
d.head.appendChild(css);

/* ═ ⚙ · ⋯ 의 한 줄 ═  공용 셸(usn-shell.js)이 줄을 다 만든 뒤에 같은 모양(usn-row · usn-seg)으로 하나 끼운다 */
var row=null;
function build(){
  var o=d.querySelector('.usn-opts'); if(!o||row) return !!row; var end=o.querySelector('.usn-ends'); if(!end) return false;
  row=el('div','usn-row'); row.setAttribute('data-o','hub'); row.appendChild(el('b')); var g=el('div','usn-seg hub-g'); g.setAttribute('role','group');
  DATA.layers.concat('model').forEach(function(k){ var b=el('button'); b.setAttribute('role','checkbox'); b.setAttribute('data-k',k); b.appendChild(d.createTextNode('')); if(k!=='model') b.appendChild(el('span')); b.addEventListener('click',function(e){ e.stopPropagation(); set(k); }); g.appendChild(b); });
  row.appendChild(g); row.appendChild(el('small')); o.insertBefore(row,end); paint(); return true; }
function paint(){ if(!row) return; var s=now(); row.firstChild.textContent=T('t'); row.lastChild.textContent=T('note'); var g=row.childNodes[1]; g.setAttribute('aria-label',T('t'));
  [].forEach.call(g.children,function(b){ var k=b.getAttribute('data-k'), n=k==='model'?'':String(DATA.items.filter(function(x){ return x.k===k&&x.sc.indexOf(s)>=0; }).length); if(b.firstChild.data!==T(k)) b.firstChild.data=T(k); if(b.lastChild!==b.firstChild&&b.lastChild.textContent!==n) b.lastChild.textContent=n; b.setAttribute('aria-checked',on[k]?'true':'false'); b.setAttribute('aria-label',T(k)+(n?' '+n:'')); }); }

/* ═ 지도 위 ═ */
var L=null, S=null, M={}, raf=0, tick=0, A={w:1,h:1,l:0,t:0,r:0,b:0}, cur=-1;
function now(){ var c=w.ROME&&ROME.cur?ROME.cur():-1; return c+1; }
function globe(){ var g=w.EXPLORATION_GLOBE; return g&&g.sg&&g.sg.proj&&w.USAN_DGATE?g:null; }
function area(){ var r=d.getElementById('mapbox').getBoundingClientRect(), q=has('ux-land'); A={l:r.left,t:r.top,r:r.right,b:r.bottom,w:q?r.height:r.width,h:q?r.width:r.height}; }
/* 90도 돌린 화면(ux-land)에서는 화면의 네모를 지도 안의 좌표로 되돌려 읽는다 */
function rel(r){ if(!has('ux-land')) return [r.left-A.l,r.top-A.t,r.right-A.l,r.bottom-A.t]; return has('land-ccw')?[A.b-r.bottom,r.left-A.l,A.b-r.top,r.right-A.l]:[r.top-A.t,A.r-r.right,r.bottom-A.t,A.r-r.left]; }
function seen(e){ return e.checkVisibility?e.checkVisibility({opacityProperty:true,visibilityProperty:true}):!!e.getClientRects().length; }
var HUD='header,#legend,#stagePick,#gvCapMain,.gv-cap-line,#speechBar.on,#timelinePanel,#card.hyb-float,.usn-chips,.usn-quad,.usn-cap .usn-gear-b,.usn-find-b,.usn-wz,.usn-wm,.usn-src,.usn-scene-note,.usn-joy button,.usn-stick,.usn-capt,.usn-films-b,#zen .z-top button,#zen .z-name,#zen .z-now,#zen .z-bar,#zen .z-sheet,#zen .z-compass,[data-usn-fpv],.mon-tip.on,.mon.on,.mon-u.on canvas,#mvAuto,#mapCtrl button';
function walls(){ var o=[], ov=d.getElementById('globeOverlay'); function add(e,pin){ if(!seen(e)) return; var r=rel(e.getBoundingClientRect()); if(r[2]-r[0]<1||r[3]-r[1]<1||r[2]<0||r[3]<0||r[0]>A.w||r[1]>A.h||(r[2]-r[0])*(r[3]-r[1])>A.w*A.h*.45) return; r.pin=pin; o.push(r); }
  [].forEach.call(d.querySelectorAll(HUD),function(e){ add(e); }); if(ov) for(var e=ov.firstElementChild;e;e=e.nextElementSibling) if(!/^(svg|canvas)$/i.test(e.tagName)) add(e,/\bgpin\b/.test(e.className)); return o; }
function free(b,W){ if(b[0]<4||b[1]<4||b[2]>A.w-4||b[3]>A.h-4) return false; for(var i=0;i<W.length;i++){ var r=W[i]; if(b[0]<r[2]+3&&b[2]>r[0]-3&&b[1]<r[3]+3&&b[3]>r[1]-3) return false; } return true; }
function ready(x,s,pr){ if(x.k==='person'){ var e=d.querySelector('#globeOverlay .gpin[data-id="'+x.at[s][0]+'"]'); return !!e&&seen(e); }   /* 그 사람의 핀이 나온 뒤에 */
  var q=DATA.span[s]; return !q||x.y===undefined||x.k==='museum'||x.y<=q[0]||q[1]===q[0]||pr>=(x.y-q[0])/(q[1]-q[0]); }
function spots(h,wd,k){ var g=k==='person'?15:8, o=[], i, r; for(i=0;i<(k==='person'?4:3);i++){ r=g+i*15; o.push([r,-h/2],[-wd-r,-h/2],[-wd/2,-h-r],[-wd/2,r],[r*.7,-h-r*.7],[-wd-r*.7,-h-r*.7],[r*.7,r*.7],[-wd-r*.7,r*.7]); } return o; }
var RANK={person:0,museum:1,port:2,site:3};
function make(x){ var b=el('button','hub-p '+x.k), m={x:x,b:b,dot:el('i','hub-d'),ln:d.createElementNS(NS,'line'),at:null,off:null,w:0}; if(x.k==='person'){ var i=new Image(); i.width=i.height=32; i.alt=''; i.decoding='async'; i.src=SITE+'assets/portraits/160/'+x.img; b.appendChild(i); } else b.innerHTML=svg(x.k); b.appendChild(el('span')); b.setAttribute('data-hub',x.id); b.tabIndex=-1;
  b.addEventListener('click',function(e){ e.stopPropagation(); e.preventDefault(); open(x.id,b); }); ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','dblclick'].forEach(function(n){ b.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  L.appendChild(m.dot); L.appendChild(b); S.appendChild(m.ln); word(m); return m; }
function word(m){ var n=m.x.n[li()]; m.b.lastChild.textContent=n; m.b.setAttribute('aria-label',T(m.x.k)+': '+n); m.w=0; }
function hide(m,t){ m.off=null; m.b.classList.remove('on'); m.b.tabIndex=-1; m.dot.classList.remove('on'); m.ln.style.display='none'; if(t) m.wait=t; }
function put(m,p){ var o=m.off; m.b.style.transform='translate('+(p.x+o[0]).toFixed(1)+'px,'+(p.y+o[1]).toFixed(1)+'px)'; m.dot.style.transform='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px)';
  var cx=Math.max(p.x+o[0],Math.min(p.x,p.x+o[0]+m.w)), cy=Math.max(p.y+o[1],Math.min(p.y,p.y+o[1]+m.h)), far=Math.hypot(cx-p.x,cy-p.y)>11; m.ln.style.display=far?'':'none'; if(far){ m.ln.setAttribute('x1',p.x); m.ln.setAttribute('y1',p.y); m.ln.setAttribute('x2',cx); m.ln.setAttribute('y2',cy); } }
function frame(t){
  raf=requestAnimationFrame(frame); var g=globe(); if(!g||d.hidden) return;
  if(!L||!L.isConnected){ var host=d.getElementById('globeLayer'); if(!host) return; L=el('div','hub-l'); S=d.createElementNS(NS,'svg'); S.setAttribute('class','hub-s'); S.setAttribute('aria-hidden','true'); L.appendChild(S); host.appendChild(L); M={}; }
  var s=now(), full=t-tick>110; if(s!==cur){ cur=s; Object.keys(M).forEach(function(k){ hide(M[k]); M[k].b.remove(); M[k].dot.remove(); M[k].ln.remove(); }); M={}; full=true; paint(); }
  if(!full){ Object.keys(M).forEach(function(k){ var m=M[k]; if(!m.off) return; var p=g.sg.proj(m.ll[0],m.ll[1]); if(!p.f) hide(m); else put(m,p); }); return; }
  tick=t; area(); L.style.display=has('globe-on')?'':'none'; var W=walls(), pr=Math.max(0,Math.min(1,(USAN_DGATE.state().pct||0)/100)), cap=Math.min(A.w,A.h)<600?7:12, n=0, C=[], mid=DATA.span[s]?(DATA.span[s][0]+DATA.span[s][1])/2:0;
  DATA.items.forEach(function(x){ var ok=on[x.k]&&x.sc.indexOf(s)>=0, m=M[x.id]; if(!ok){ if(m) hide(m); return; } var ll=x.at?x.at[s][1]:x.ll, p=g.sg.proj(ll[0],ll[1]); if(!p.f||p.x<6||p.y<6||p.x>A.w-6||p.y>A.h-6||!ready(x,s,pr)){ if(m) hide(m); return; } C.push({x:x,p:p,ll:ll,was:m&&m.off?0:1,far:Math.abs((x.y||0)-mid)}); });
  C.sort(function(a,b){ return a.was-b.was||RANK[a.x.k]-RANK[b.x.k]||a.far-b.far; });
  C.forEach(function(c){ var m=M[c.x.id]=M[c.x.id]||make(c.x); m.ll=c.ll; if(!m.w){ m.w=m.b.offsetWidth; m.h=m.b.offsetHeight; }
    function box(o){ return [c.p.x+o[0],c.p.y+o[1],c.p.x+o[0]+m.w,c.p.y+o[1]+m.h]; }
    if(n>=cap){ hide(m); return; } var o=m.off&&free(box(m.off),W)?m.off:null; if(!o&&m.off) hide(m,t+260); if(!o&&t<(m.wait||0)) return; if(!o) o=spots(m.h,m.w,c.x.k).filter(function(q){ return free(box(q),W); })[0]; if(!o){ hide(m,t+400); return; }
    m.off=o; n++; W.push(box(o)); put(m,c.p); m.b.classList.add('on'); m.b.tabIndex=0; m.dot.classList.toggle('on',c.x.k!=='person'&&free([c.p.x-4,c.p.y-4,c.p.x+4,c.p.y+4],W.filter(function(r){ return !r.pin; }))); });
}
function go(){ if(!raf) raf=requestAnimationFrame(frame); }
function stop(){ cancelAnimationFrame(raf); raf=0; cur=-1; if(L){ L.remove(); L=S=null; M={}; } }

/* ═ 팝업 ═  유물 팝업과 같은 상자(#usnPop .usn-her)라 모양 · 자리 · 가로 돌리기가 같다 */
var box=null, cid='', back=null, E={};
function kk(v){ var o={}; try{ o=JSON.parse(localStorage.getItem(CAPK)||'{}')||{}; }catch(e){} if(v===undefined){ var k=o.her&&+o.her.k; return k>=.8&&k<=2?k:1; } if(Math.abs(v-1)<.005) delete o.her; else o.her={k:v}; try{ if(Object.keys(o).length) localStorage.setItem(CAPK,JSON.stringify(o)); else localStorage.removeItem(CAPK); }catch(e){} if(w.USN_CAP&&USN_CAP.keep) USN_CAP.keep('her',v); return v; }
function size(v){ v=Math.round(Math.max(.8,Math.min(2,v))*10)/10; kk(v); scale(v); }
function scale(v){ box.style.setProperty('--her-k',v); E.less.disabled=v<=.8; E.more.disabled=v>=2; E.home.disabled=v===1; }
function open(id,from){ var x=by[id]; if(!x) return false; if(x.k==='person'&&w.USN_PEOPLE&&USN_PEOPLE.open(id.slice(7),from)){ close(); return true; }   /* 위인은 자막 · 위인 연표와 같은 창(assets/people/usn-people.js)으로 */
  if(x.her&&w.USN_HERITAGE&&USN_HERITAGE.open(x.her,from)){ close(); return true; } if(w.USN_HERITAGE) USN_HERITAGE.close();
  if(!box){ back=from||null; box=el('div','usn-her hub-x'); box.setAttribute('role','dialog'); box.setAttribute('data-usn-modal','hub'); box.setAttribute('aria-labelledby','usnHubT'); box.tabIndex=-1; var h=el('div','usn-her-h'); ['less','home','more','','close'].forEach(function(k){ if(!k){ var z=el('div'); z.style.flex='1'; h.appendChild(z); return; } var b=E[k]=el('button'); b.innerHTML=svg(k); b.setAttribute('data-k',k); h.appendChild(b); }); E.close.setAttribute('data-usn-close','');
    E.less.addEventListener('click',function(){ size(kk()-.1); }); E.more.addEventListener('click',function(){ size(kk()+.1); }); E.home.addEventListener('click',function(){ size(1); }); E.close.addEventListener('click',function(){ close(); }); E.b=el('div','usn-her-b'); box.appendChild(h); box.appendChild(E.b);
    ['pointerdown','pointerup','pointermove','mousedown','mouseup','touchstart','touchmove','touchend','wheel','click','dblclick'].forEach(function(n){ box.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); }); box.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } e.stopPropagation(); }); (d.getElementById('usnPop')||root).appendChild(box); }
  cid=id; fill(); E.b.scrollTop=0; try{ box.focus({preventScroll:true}); }catch(e){} if(w.USN_BACK) USN_BACK.sync(); return true; }
function fill(){ if(!box) return; var x=by[cid], i=li(), t=el('div','usn-her-t'), s=now(), q; box.lang=LG[i]; E.b.textContent=''; box.classList.toggle('noimg',!x.img); ['less','more','home','close'].forEach(function(k){ E[k].title=T(k); E[k].setAttribute('aria-label',T(k)); });
  function ln(c,v){ if(v){ var e=el('div',c,v); t.appendChild(e); return e; } }
  if(x.img){ var m=new Image(); m.className='usn-her-p hub-f'; m.width=m.height=512; m.alt=''; m.src=SITE+'assets/portraits/512/'+x.img; m.onerror=function(){ m.hidden=true; }; E.b.appendChild(m); }
  q=ln('usn-her-n',x.n[i]); q.id='usnHubT'; q.setAttribute('role','heading'); q.setAttribute('aria-level','2'); ln('usn-her-y',(x.k==='museum'?[T('now'),x.p&&x.p[i],x.w[i]]:[x.w[i],x.p&&x.p[i]]).filter(Boolean).join(' · ')); if(x.d) ln('usn-her-d',x.d[i]);
  if(x.hl){ var H=x.hl.filter(function(h){ return h.sc.indexOf(s)>=0; }); if(!H.length) H=x.hl; ln('hub-h',T('hl')); H.forEach(function(h){ var e=ln('hub-i',h.n[i]); e.appendChild(el('span','',h.w[i])); }); }
  if(x.look==='im'||x.look==='old') ln('usn-her-s',T(x.look)); E.b.appendChild(t); scale(kk()); }
function close(){ if(!box) return; var b=box; box=null; cid=''; E={}; b.remove(); if(back&&back.isConnected) try{ back.focus({preventScroll:true}); }catch(e){} back=null; if(w.USN_BACK) USN_BACK.sync(); }
w.addEventListener('pointerdown',function(e){ if(box&&!box.contains(e.target)&&!(e.target.closest&&e.target.closest('.hub-p'))) close(); },{capture:true,passive:true});
w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&box&&!box.contains(d.activeElement)){ e.preventDefault(); e.stopImmediatePropagation(); close(); } },true);

/* ═ 시작 ═ */
new MutationObserver(function(){ Object.keys(M).forEach(function(k){ word(M[k]); }); paint(); fill(); }).observe(root,{attributes:true,attributeFilter:['lang']});
['exp:scene','rome:scene'].forEach(function(t){ d.addEventListener(t,function(){ setTimeout(paint,60); }); });
function start(){ fetch(BASE+'slice/'+SLUG+'.json?v='+VER).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ DATA=j; j.items.forEach(function(x){ by[x.id]=x; }); DATA.layers=j.layers.filter(function(k){ return j.items.some(function(x){ return x.k===k; }); }); (function wait(n){ if(!build()&&n<600) setTimeout(wait,100,n+1); })(0); apply(); }).catch(function(e){ console.warn('usn-hub: '+e.message); }); }
if(w.requestIdleCallback) requestIdleCallback(start,{timeout:3000}); else setTimeout(start,1000);
w.USN_HUB={version:'1.0',set:set,open:open,close:close,layers:function(){ return DATA?DATA.layers.slice():[]; },on:function(k){ return !!on[k]; },
  state:function(){ return {ready:!!DATA&&!!row,scene:now(),open:cid,pins:Object.keys(M).filter(function(k){ return M[k].off; })}; }};
})(window,document);
