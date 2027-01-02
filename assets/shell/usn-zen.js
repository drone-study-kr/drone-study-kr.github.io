/* 우산노트 · usn-zen.js v1.1 (2027-01-02 시범) — 박물관 · 교양 매거진 톤의 지도 화면
   대항해시대 지도 · 로마 제국 지도 두 편에만 붙는다. 승인 전이므로 CLAUDE.md 의 규격 표에는 아직 적지 않는다

   화면에 늘 있는 것   위: ← · 작품명 · ⋯      지도 위: 현재 연도(골드) · 사건 제목      아래: [연표][이전][▶][다음][학습]
   세 모드             감상  재생 중에 손을 떼고 zenHideMs(assets/hud-config.json, 3초)가 지나면 연도 · 사건명 · 자막 · 서명만 남는다
                       탐색  지도를 끌거나 확대하면 나침반(누르면 카메라 복귀)이 나온다. 멈춘 채로 만지면 엔진도 탐험 모드가 되어 핀을 고를 수 있다
                       학습  [학습]을 누르면 아래 막대에 붙은 바텀시트로 해설 · 지점 · 단어집 · 범례를 본다
   지키는 것           기능은 새로 만들지 않는다. 원래 단추를 대신 누르거나(tap) 원래 요소를 시트로 옮겨 담는다. 지도 엔진(core-v3.js)과 공용 셸은 고치지 않는다
                       서명(H04)은 오른쪽 아래 그 자리에 둔다. 뒤로 가기(S23)는 시트 하나만 닫는다: 시트는 role="dialog" 이고 닫기 단추에 data-usn-close 가 있다
   끄는 법             주소 끝 ?zen=0 → 예전 화면. ?clean=1 같은 촬영 화면과 미리보기에는 붙지 않는다
   <head> 에서 usn-head.js 바로 뒤에 동기로 부른다 */
(function(w,d){
'use strict';
var root=d.documentElement, qs=location.search;
function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} }
if(/[?&]zen=0(&|$)/.test(qs)||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(qs)||/[?&]classic=1(&|$)/.test(qs)||get('usannote_mv2_classic_v1')==='1'&&!/[?&]classic=0/.test(qs)) return;
root.classList.add('usn-zen','zen-watch');

/* 다른 지도와 함께 쓰는 저장값(보던 모드 · 첫 방문 안내)은 이 화면이 뜨는 동안만 빌려 쓰고 그대로 돌려놓는다 */
var KM='usannote_mv2_mode_v1', KT='usannote_map_tut_v1', mode0=get(KM), tut0=get(KT); put(KM,'watch'); put(KT,'1');
function giveBack(){ put(KM,mode0); if(tut0===null) put(KT,null); }
w.addEventListener('pagehide',giveBack);

var LI=['ko','en','ja','zh-tw','zh-cn'];
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LI.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={
 back:['뒤로','Back','戻る','返回','返回'], more:['더보기','More','その他','更多','更多'], tl:['연표','Timeline','年表','年表','年表'], study:['학습','Study','学習','學習','学习'],
 home:['나침반 · 처음 구도로 돌아가기','Compass · Return to the original view','コンパス・最初の構図に戻る','指南針・回到原本構圖','指南针·回到原本构图'], close:['닫기','Close','閉じる','關閉','关闭'],
 desc:['해설','Story','解説','解說','解说'], stops:['지점','Places','地点','地點','地点'], voc:['단어집','Glossary','用語集','詞彙表','词汇表'], lg:['범례','Legend','凡例','圖例','图例'],
 snd:['소리','Sound','音','聲音','声音'], rate:['배속','Speed','速度','速度','速度'], cap:['자막','Captions','字幕','字幕','字幕'], lang:['언어','Language','言語','語言','语言'], fs:['전체화면','Full screen','全画面','全螢幕','全屏'], rot:['화면 회전','Rotate','画面回転','旋轉畫面','旋转画面'], share:['공유','Share','共有','分享','分享'], find:['찾기','Search','検索','搜尋','搜索'],
 theme:['테마','Theme','テーマ','主題','主题'], capmv:['자막 옮기기 · 크기','Move and resize captions','字幕の移動・サイズ','移動字幕・大小','移动字幕·大小'], capgo:['시작','Start','開始','開始','开始'],
 off:['끄기','Off','オフ','關閉','关闭']
};
function T(k){ return TX[k][li()]; }
var IC={ back:'<path d="M14.500 5.500 8 12l6.500 6.500"/>', more:'<circle class="f" cx="5.500" cy="12" r="1.600"/><circle class="f" cx="12" cy="12" r="1.600"/><circle class="f" cx="18.500" cy="12" r="1.600"/>', x:'<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
 tl:'<path d="M4 12h16"/><circle cx="7.500" cy="12" r="2"/><circle cx="16" cy="12" r="2"/>', study:'<path d="M12 6.800C10.200 5.300 7.700 4.700 4 4.800v13c3.700-.1 6.200.5 8 2 1.800-1.500 4.300-2.100 8-2v-13c-3.700-.1-6.200.5-8 2zM12 6.800v13"/>',
 home:'<circle cx="12" cy="12" r="9"/><path class="f" d="M12 5l2.300 7H9.700z"/><path d="M9.700 12 12 19l2.300-7"/>',
 snd:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.700 7.700 0 0 1 0 11"/>', mute:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
 cap:'<rect x="3.500" y="5" width="17" height="14" rx="2.200"/><path d="M7 14.800h5M15 14.800h2M7 11.300h2M12 11.300h5"/>', lang:'<circle cx="12" cy="12" r="8.200"/><path d="M3.800 12h16.400M12 3.800c2.600 2.400 3.600 5 3.600 8.200s-1 5.800-3.600 8.200c-2.600-2.400-3.600-5-3.600-8.200s1-5.800 3.600-8.200z"/>',
 fs:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', rot:'<path d="M20 12a8 8 0 1 1-2.350-5.650"/><path d="M20 4v4h-4"/>', share:'<circle cx="17" cy="5.800" r="2.400"/><circle cx="6.500" cy="12" r="2.400"/><circle cx="17" cy="18.200" r="2.400"/><path d="M8.600 10.800l6.300-3.750M8.600 13.200l6.300 3.750"/>', find:'<circle cx="10.800" cy="10.800" r="6.300"/><path d="M15.500 15.500 20 20"/>' };
function svg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'; }
function $(s,e){ return (e||d).querySelector(s); }
function $$(s,e){ return [].slice.call((e||d).querySelectorAll(s)); }
function has(c){ return root.classList.contains(c); }
function tap(s){ var e=typeof s==='string'?$(s):s; if(e) e.click(); return !!e; }
function el(t,c,h){ var e=d.createElement(t); if(c) e.className=c; if(h!=null) e.innerHTML=h; if(t==='button') e.type='button'; return e; }
function btn(c,ic,fn,lab){ var b=el('button',c,(ic?svg(ic):'')+(lab?'<span></span>':'')); b.addEventListener('click',function(e){ e.stopPropagation(); fn(b,e); wake(); }); return b; }
function say(e,t){ if(e.getAttribute('aria-label')!==t){ e.setAttribute('aria-label',t); e.title=t; } }
function text(e,t){ if(e&&e.textContent!==t) e.textContent=t; }
function v2(){ return w.EXPLORATION_GLOBE&&EXPLORATION_GLOBE.v2; }
function playing(){ var b=$('#gvPlay'); return has('mv-playing')||!!b&&b.getAttribute('aria-pressed')==='true'; }

var hideMs=3000, Z=null, ui={}, open='', hideT=0, tab='desc';
(function(){ var s=d.currentScript; try{ fetch(new URL('../hud-config.json',s.src).href,{cache:'no-cache'}).then(function(r){ return r.json(); }).then(function(c){ if(c.zenHideMs>=1000) hideMs=c.zenHideMs; }).catch(function(){}); }catch(e){} })();

/* ═ 모드 ═ */
function mode(m){ ['watch','explore','study'].forEach(function(x){ root.classList.toggle('zen-'+x,x===m); }); ui.mode=m; }
/* 손을 뗀 뒤 3초: 재생 중일 때만 물러난다. 멈춘 화면에서는 ▶ 가 늘 보여야 다시 시작할 수 있다. 끄던 중인 시트 · 창이 있으면 기다린다 */
function wake(){ root.classList.remove('zen-hide'); clearTimeout(hideT); hideT=setTimeout(rest,hideMs); seat(); }
function rest(){
  clearTimeout(hideT);
  if(open||down||!touched||!playing()||has('usn-caplift')||has('zen-cap')||d.querySelector('dialog[open],.usn-menu')||(Z&&d.activeElement&&Z.contains(d.activeElement)&&d.activeElement.matches(':focus-visible'))){ hideT=setTimeout(rest,500); return; }
  if(ui.mode==='explore') mode('watch');
  root.classList.add('zen-hide'); seat();
}
/* 탐색: 지도를 8px 넘게 끌거나, 두 손가락 · 휠로 확대하면 */
var down=null, fingers={};
function onMap(t){ return !!(t&&t.closest&&t.closest('#mapbox')&&(t.closest('.globe-overlay')||!t.closest('button,a,input,.gv-cap'))); }
function explore(){ if(open||ui.mode==='explore') return; mode('explore'); }
function listen(){
  var o={capture:true,passive:true};
  w.addEventListener('pointerdown',function(e){ touched=true; if(onMap(e.target)){ fingers[e.pointerId]=1; down={id:e.pointerId,x:e.clientX,y:e.clientY,mv:false}; if(Object.keys(fingers).length>1){ down.mv=true; explore(); } } wake(); },o);
  w.addEventListener('pointermove',function(e){ if(down&&down.id===e.pointerId){ if(!down.mv&&!has('usn-caplift')&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8){ down.mv=true; explore(); } return; } if(e.pointerType==='mouse'&&Math.abs(e.movementX)+Math.abs(e.movementY)>2) wake(); },o);
  ['pointerup','pointercancel'].forEach(function(n){ w.addEventListener(n,function(e){ delete fingers[e.pointerId]; var q=down; if(q&&(q.id===e.pointerId||!Object.keys(fingers).length)){ down=null; if(!q.mv&&n==='pointerup'&&!has('usn-caplift')&&Math.hypot(e.clientX-q.x,e.clientY-q.y)>8){ q.mv=true; explore(); } if(q.mv&&ui.mode==='explore'&&!playing()) engine('explore'); } wake(); },o); });
  w.addEventListener('wheel',function(e){ if(onMap(e.target)){ explore(); wake(); } },o);
  w.addEventListener('keydown',function(e){ touched=true; wake(); if(e.key==='Escape'&&open&&mine()) sheet(''); },true);
}
function mine(){ var L=w.USN_BACK&&USN_BACK.open?USN_BACK.open():[]; return !L.some(function(x){ return x!=='map-fs'&&!/^zen-/.test(x); }); }   /* 시트 위에 다른 창(설정 · 영화 · 단어장)이 떠 있으면 Esc 와 뒤로 가기는 그 창의 것이다(S23) */
/* 엔진의 감상 · 탐험은 새로 읽지 않고 바뀐다. 보던 구도는 그대로 둔다 */
function engine(m){ if(!w.MV2||!MV2.mode||MV2.current()===m) return; var g=v2(), p=null; try{ p=m==='explore'&&g?g.pose():null; }catch(e){} MV2.mode(m); put(KM,'watch'); if(p) [0,90].forEach(function(t){ setTimeout(function(){ try{ if(MV2.current()==='explore'&&!down){ g.stop(); g.pose(p); } }catch(e){} },t); }); }
/* ▶ 는 원래 단추(#gvPlay)를 막대로 옮겨 쓴다. 소리를 켜는 코드(A06)가 사람이 누른 바로 그 click 만 받기 때문이다. 그보다 먼저 감상으로 돌려놓는다 */
var touched=false;
w.addEventListener('click',function(e){ if(!Z||!e.target.closest||!e.target.closest('#gvPlay')) return; if(!narrating()&&!open){ mode('watch'); engine('watch'); } setTimeout(paint,60); },true);
function narrating(){ var a=$('#docentAudio'); return !!(a&&!a.paused&&!a.ended); }
function cold(){ var s=w.USAN_SOUND&&USAN_SOUND.state(); return !!(s&&s.held&&s.pref!=='0'&&!s.novoice&&!narrating()); }   /* 아직 한 번도 누르지 않았다: 그림만 소리 없이 도는 중이므로 ▶ 로 보인다 */
function camera(){ tap('#zen .usn-zoom button:nth-child(2)'); engine('watch'); var g=v2(); try{ if(w.USAN_KEEP) USAN_KEEP.drop(); if(g) g.follow(); }catch(e){} mode('watch'); }

/* ═ 화면 만들기 ═ */
function build(R){
  Z=el('div'); Z.id='zen';
  var top=el('header','z-top'); ui.back=btn('','back',function(){ tap('#backLink'); }); ui.name=el('b','z-name'); ui.more=btn('','more',function(){ sheet(open==='more'?'':'more'); }); ui.more.setAttribute('aria-haspopup','dialog'); top.appendChild(ui.back); top.appendChild(ui.name); top.appendChild(ui.more);
  var now=el('div','z-now usn-chips','<b class="z-year"></b><strong class="z-event"></strong>'); now.setAttribute('aria-live','polite'); ui.now=now; ui.year=$('.z-year',now); ui.event=$('.z-event',now);
  ui.dock=el('div','z-dock');
  var bar=el('nav','z-bar usn-quad'); ui.bar=bar; ui.prog=el('div','z-prog','<i></i>'); bar.appendChild(ui.prog);
  ui.tl=btn('','tl',function(){ sheet(open==='tl'?'':'tl'); },1); ui.prev=$('#gvPrev'); ui.play=$('#gvPlay'); ui.next=$('#gvNext'); [ui.prev,ui.play,ui.next].forEach(function(b){ b.addEventListener('click',wake); }); ui.study=btn('','study',function(){ sheet(open==='study'?'':'study'); },1);
  [ui.tl,ui.prev,ui.play,ui.next,ui.study].forEach(function(b){ bar.appendChild(b); }); [ui.tl,ui.study,ui.more].forEach(function(b){ b.setAttribute('aria-expanded','false'); });
  ui.home=btn('z-compass usn-home','home',camera);
  Z.appendChild(top); Z.appendChild(now); Z.appendChild(ui.home); Z.appendChild(ui.dock); Z.appendChild(bar);
  ui.s={tl:sTl(),study:sStudy(),more:sMore()}; Object.keys(ui.s).forEach(function(k){ Z.appendChild(ui.s[k]); });
  ['pointerdown','pointerup','wheel','touchstart'].forEach(function(n){ Z.addEventListener(n,function(e){ if(e.target!==Z) e.stopPropagation(); },{passive:true}); });
  R.appendChild(Z); wins();
}
/* 창 공통 조절(S42, usn-window.js 를 부르는 편만): 학습 · 연표 시트와 지도 무대. 크기는 원래 단추(장면 설명 − ↺ +, 화면 배율)를 그대로 쓴다 */
function wins(){
  if(!w.USN_WIN){ if($('script[src*="shell/usn-window.js"]')) setTimeout(wins,120); return; }
  ['tl','study'].forEach(function(k){ var s=ui.s[k], o={ id:'zen-'+k, el:s, before:s.x, name:function(){ return T(k); }, retitle:function(){ return T(k); }, scroll:function(){ return s.b; }, hide:function(){ sheet(''); }, show:function(){ sheet(k); }, changed:seat };
    if(k==='study'&&$('#descSize')){ o.group=$('#descSize'); o.scale=function(){ return parseFloat(getComputedStyle($('.side')).getPropertyValue('--text-scale'))||1; }; } USN_WIN.add(o); });
  function zoom(n){ return $('#zen .usn-zoom button:nth-child('+n+')'); }
  /* 감상(자동 카메라)은 화면 배율이, 멈춘 탐색(손으로 잡은 카메라)은 지금 거리가 답한다. ↺ 는 이 단추로 바꾼 만큼만 되돌린다. 구도 전체는 나침반이 되돌린다 */
  var zk=1, run=0; function freed(){ return !!(w.MV2&&MV2.current()==='explore'&&v2()); }
  function near(k){ k=Math.max(.45,Math.min(2.2,k)); if(Math.abs(k-1)<.02) k=1; var g=v2(), p=g.pose(), a=p[2]-1, b=Math.max(.03,a*zk/k), n=matchMedia('(prefers-reduced-motion:reduce)').matches?1:10, i=0, id=++run; zk=k; g.stop();
    (function step(){ if(id!==run||down||!freed()) return; i++; var q=g.pose(), t=i/n; g.pose([q[0],q[1],1+a*Math.pow(b/a,t*(2-t))]); if(i<n) requestAnimationFrame(step); })(); }
  function by(n,k){ return function(){ if(freed()) near(k?zk*k:1); else tap(zoom(n)); }; }
  USN_WIN.stage({ sel:'#globeLayer>canvas,#sgCanvas', less:by(1,1/1.18), home:by(2,0), more:by(3,1.18), state:function(){ if(freed()) return {min:zk<=.46,max:zk>=2.19,base:zk===1}; zk=1; var b=zoom(2); return b?{min:zoom(1).disabled,max:zoom(3).disabled,base:/^1\.0/.test(b.textContent)}:{min:1,max:1,base:1}; } });
}
function frame(k,head){ var s=el('section','z-sheet'), h=el('div','z-head'), x=btn('z-x','x',function(){ sheet(''); }), b=el('div','z-body'); s.hidden=true; s.id='zen-'+k; s.setAttribute('role','dialog'); x.setAttribute('data-usn-close',''); s.x=x; h.appendChild(head); h.appendChild(x); s.appendChild(h); s.appendChild(b); s.b=b; return s; }
function sheet(k){
  var was=open; open=k||''; if(was===open) return; Object.keys(ui.s).forEach(function(n){ ui.s[n].hidden=n!==open; });
  ui.tl.setAttribute('aria-expanded',open==='tl'); ui.study.setAttribute('aria-expanded',open==='study'); ui.more.setAttribute('aria-expanded',open==='more'); root.classList.toggle('zen-open',!!open);
  if(open==='study') mode('study'); else if(was==='study'||ui.mode==='study') mode(w.MV2&&MV2.current()==='explore'?'explore':'watch');
  if(open) fill(open); paint(); seat(); if(w.USN_BACK&&USN_BACK.sync) USN_BACK.sync(); frameCam();
}
/* 연표 */
function sTl(){ var h=el('h2'), s=frame('tl',h); s.h=h; s.ord=el('div','z-seg z-ord'); s.ord.setAttribute('role','radiogroup'); s.sub=el('p','z-sub'); s.l=el('ol','z-list'); s.b.appendChild(s.sub); s.b.appendChild(s.l); s.b.appendChild(s.ord); return s; }
/* 처음 열거나 장면이 바뀌면 지금 장면으로 가고, 같은 장면에서 다시 그릴 때는 읽던 곳을 지킨다 */
function fillTl(fresh){
  var s=ui.s.tl, was=s.b.scrollTop, c=w.ROME?ROME.cur():-1, q=w.ROME&&ROME.seq?ROME.seq():[]; s.l.textContent='';
  q.forEach(function(i){ var S=ROME.scene(i,undefined,true)||ROME.scene(i), st=$('#steps .step[data-era="'+i+'"]'), y=st&&st.getAttribute('data-y')||S.stepYear||S.tagYear, b=btn('','',function(){ tap('#steps .step[data-era="'+i+'"]'); sheet(''); },0); b.innerHTML='<i></i><span></span>'; $('i',b).textContent=y; $('span',b).textContent=bare(String(S.title).split(' — ')[0],y+' '+S.tagYear); if(w.USN_PEOPLE) USN_PEOPLE.dots(b,i); if(i===c) b.setAttribute('aria-current','true'); var l=el('li'); l.appendChild(b); s.l.appendChild(l); });
  /* 장면 순서(스토리순 · 연대순): 원래 단추를 대신 누른다 */
  s.ord.textContent=''; var o=$$('#mvOrder button'); s.ord.hidden=!o.length; o.forEach(function(x){ var b=btn('','',function(){ x.click(); fillTl(); }); b.setAttribute('role','radio'); b.setAttribute('aria-checked',x.getAttribute('aria-checked')); b.textContent=x.textContent; s.ord.appendChild(b); });
  text(s.sub,$('.usn-now .usn-k')?$('.usn-now .usn-k').textContent:'');
  var cu=$('[aria-current]',s.l); if(cu&&(fresh||s.cur!==c)) s.b.scrollTop=Math.max(0,cu.offsetTop-s.b.offsetTop-96); else s.b.scrollTop=was; s.cur=c;
}
/* 학습 */
var TABS=['desc','stops','voc','lg'];
function sStudy(){
  var t=el('div','z-tabs'), s=frame('study',t); t.setAttribute('role','tablist'); s.t={}; TABS.forEach(function(k){ var b=btn('','',function(){ pick(k); }); b.setAttribute('role','tab'); t.appendChild(b); s.t[k]=b; });
  s.side=el('div','z-side'); s.voc=el('div'); s.lg=el('div','z-leg'); [s.side,s.voc,s.lg].forEach(function(e){ e.setAttribute('data-p',''); s.b.appendChild(e); });
  s.side.appendChild($('.side')); var vt=$('#vocPanel .voc-tools'), vb=$('#vocBody'); if(vt) s.voc.appendChild(vt); if(vb) s.voc.appendChild(vb); return s;
}
function pick(k){ tab=k; var s=ui.s.study; TABS.forEach(function(x){ s.t[x].setAttribute('aria-selected',x===k); }); s.side.hidden=k!=='desc'&&k!=='stops'; s.side.setAttribute('data-v',k); s.voc.hidden=k!=='voc'; s.lg.hidden=k!=='lg'; if(k==='lg') legend(); s.b.scrollTop=0; }
function legend(){ var h=$$('#legend .li').map(function(x){ var i=$('.sw',x), y=x.cloneNode(true), j=$('.sw',y), q=i&&getComputedStyle(i); if(j&&q) j.style.cssText='background:'+(q.backgroundImage!=='none'?q.backgroundImage+' '+q.backgroundPosition+' / '+q.backgroundSize+', ':'')+q.backgroundColor+';border-radius:'+q.borderRadius; y.removeAttribute('class'); return y.outerHTML; }).join(''); if(ui.s.study.lg.was!==h){ ui.s.study.lg.was=h; ui.s.study.lg.innerHTML=h; } }
/* 더보기 */
function sMore(){
  var h=el('h2'), s=frame('more',h), g=el('div','z-grid'); s.h=h; s.g={}; s.main=el('div'); s.lp=el('div'); s.main.setAttribute('data-p',''); s.lp.setAttribute('data-p',''); s.lp.hidden=true;
  function cell(k,fn,ic){ var b=btn('',ic===undefined?k:ic,fn,1); if(ic==='') b.insertBefore(el('b'),b.firstChild); g.appendChild(b); s.g[k]=b; }
  var ub=$('#uxAudioBtn'); ub.classList.add('z-cell'); ub.appendChild(el('span')); ub.addEventListener('click',function(){ setTimeout(paint,60); }); g.appendChild(ub); s.g.snd=ub; cell('rate',function(){ tap('#docentRateBtn'); setTimeout(paint,30); },''); cell('cap',function(){ tap('#tgCap'); setTimeout(paint,30); }); cell('lang',function(){ s.lp.hidden=!s.lp.hidden; paint(); });
  cell('fs',function(){ sheet(''); tap('.usn-wctl [data-k="full"]'); }); cell('rot',function(){ sheet(''); tap('.usn-wctl [data-k="rot"]'); }); cell('share',function(){ tap('.usn-cells [data-k="share"]'); }); cell('find',function(){ sheet(''); tap('.usn-cap .usn-find-b'); });
  s.main.appendChild(g); var pop=$('#langPop'); if(pop) s.lp.appendChild(pop); s.main.appendChild(s.lp);
  s.thm=el('div','z-row','<span></span><div class="z-seg" role="radiogroup"></div>'); $$('#hybThemeSeg button').forEach(function(x){ var b=btn('','',function(){ x.click(); setTimeout(paint,30); }); b.setAttribute('role','radio'); b.x=x; $('.z-seg',s.thm).appendChild(b); }); s.main.appendChild(s.thm);
  s.cm=el('div','z-row','<span></span>'); s.cb=btn('','',function(){ sheet(''); capEdit(12000); }); s.cm.appendChild(s.cb); s.main.appendChild(s.cm);
  var op=$('.usn-opts'); if(op) s.main.appendChild(op);
  s.src=el('p','z-src'); s.main.appendChild(s.src); s.b.appendChild(s.main); return s;
}
function fill(k){ if(k==='tl') fillTl(true); else if(k==='study'){ pick(tab); } else { ui.s.more.lp.hidden=true; ui.s.more.b.scrollTop=0; } }
/* 자막 옮기기 · 크기(S33): 꾹 눌러 옮기는 것은 언제나 된다. 단추는 여기서 부르거나 자막을 들었을 때 잠깐 나온다 */
var capT=0; function capEdit(ms){ root.classList.add('zen-cap'); clearTimeout(capT); capT=setTimeout(function f(){ if(has('usn-caplift')){ capT=setTimeout(f,1000); return; } root.classList.remove('zen-cap'); wake(); },ms); }
d.addEventListener('usn:cap',function(){ if(has('zen-cap')||Z&&!open) capEdit(5000); });

/* ═ 글자 · 상태 ═ */
function bare(t,y){ var a=/^(\d{3,4})(?:\s*[~–-]\s*\d{3,4})?(?:년|年)?[,、，]?\s*(\S.+)$/.exec(t); if(!a) return t; var R=w.USN_LINK&&USN_LINK.years?USN_LINK.years(String(y||'')):[]; return R.length&&+a[1]>=R[0][0]&&+a[1]<=R[R.length-1][1]||String(y).indexOf(a[1])>=0?a[2]:t; }   /* '1453 콘스탄티노폴리스 함락': 바로 곁에 연도가 있으므로 되풀이하지 않는다 */
/* 현재 연도: 장면의 기간(연표 시트에 적는다)이 아니라 지금 가리키는 지점의 해 하나. 그 해가 장면의 기간을 벗어나면(예: 1453 장면 끝의 1415 세우타) 앞의 해를 그대로 둔다 */
var yr={k:'',v:null};
function era(y){ var n=li(), a=Math.abs(y); return y<0?['기원전 '+a,'BC '+a,'紀元前'+a,'西元前'+a,'公元前'+a][n]:y<1000?['서기 '+a,'AD '+a,'西暦'+a,'西元'+a,'公元'+a][n]:String(a); }
function nowYear(tag){
  var Y=w.USN_LINK&&USN_LINK.years, g=v2(), c=w.ROME?ROME.cur():-1; if(!Y||c<0) return tag;
  var R=Y(tag); if(!R.length) return tag; var lo=R[0][0], hi=R[R.length-1][1], y=null, S;
  if(yr.k!==c+'|'+tag){ yr.k=c+'|'+tag; yr.v=lo; }   /* 탐험은 지점을 한꺼번에 보여 주므로 감상에서 보던 해를 그대로 둔다 */
  if(!(w.MV2&&MV2.current()==='explore')) try{ S=ROME.scene(c); var P=S.pins[Math.min(g.stage(),S.pins.length-1)], q=P?Y(String(P.year||P.short)):[]; if(q.length) y=q[q.length-1][0]; }catch(e){}
  if(y!==null&&y>=lo&&y<=hi) yr.v=y; return era(yr.v); }
/* 세로 화면에서 두 줄이 될 긴 제목은 작품이 이미 갖고 있는 짧은 이름(chip)으로 */
function brief(t){ if(innerWidth>=600||t.length<=(li()===1?30:16)) return t; try{ var c=ROME.scene(ROME.cur()).chip; if(c&&c.length<t.length) return c; }catch(e){} return t; }
function paint(){
  if(!Z) return; var k=$('.usn-now .usn-k'), t=$('.usn-now b span'), y=k?k.textContent.split(' · ').slice(1).join(' · '):'', p=playing(), s=ui.s;
  text(ui.name,($('#pageTitle')||{}).textContent||''); text(ui.year,y?nowYear(y):''); text(ui.event,t?brief(bare(t.textContent,y)):'');
  ui.play.classList.toggle('z-cold',cold()); ui.now.classList.toggle('z-empty',!y);
  say(ui.back,T('back')); say(ui.more,T('more')); say(ui.home,T('home')); text($('span',ui.tl),T('tl')); text($('span',ui.study),T('study')); say(ui.tl,T('tl')); say(ui.study,T('study'));
  var qo=$('#speechBar .ux-q-off span'); if(qo) text(qo,T('off'));
  if(!open) return;
  ['tl','study','more'].forEach(function(n){ s[n].setAttribute('aria-label',T(n)); say(s[n].x,T('close')); }); text(s.tl.h,T('tl')); text(s.more.h,T('more')); TABS.forEach(function(n){ text(s.study.t[n],T(n)); });
  if(open==='study'&&tab==='lg') legend();
  if(open!=='more') return; var g=s.more.g;
  Object.keys(g).forEach(function(n){ text($('span',g[n]),T(n)); }); text($('b',g.rate),($('#docentRateBtn')||{}).textContent||'1.0×'); g.cap.setAttribute('aria-pressed',(($('#tgCap')||{getAttribute:function(){}}).getAttribute('aria-checked'))==='true'); g.fs.setAttribute('aria-pressed',has('ux-fs')); g.lang.setAttribute('aria-expanded',!s.more.lp.hidden); g.lang.setAttribute('aria-pressed',!s.more.lp.hidden);
  text($('span',s.more.thm),T('theme')); s.more.thm.hidden=!$('#hybThemeSeg'); $$('.z-seg button',s.more.thm).forEach(function(b){ text(b,b.x.textContent); b.setAttribute('aria-checked',b.x.getAttribute('aria-checked')); });
  text($('span',s.more.cm),T('capmv')); text(s.more.cb,T('capgo')); var sr=$('.usn-src'); text(s.more.src,(sr?sr.textContent+' · ':'')+'usannote.com');
}
/* 막대가 숨으면 자막이 서명 바로 위까지 내려온다. 시트가 열리면 시트 위로 올라간다 */
var css={}; function v(k,x){ x=Math.round(x)+'px'; if(css[k]!==x){ css[k]=x; root.style.setProperty(k,x); } }
function vh(){ return has('ux-land')?innerWidth:innerHeight; }
function seat(){
  if(!Z) return; var bar=parseFloat(getComputedStyle(root).getPropertyValue('--zbar'))||46, sh=open?ui.s[open].offsetHeight:0;
  v('--zcb',open?bar+56+sh+14:has('zen-hide')?48:bar+56+14); var b=ui.now.offsetTop+ui.now.offsetHeight; v('--zn',b+6); var n=$('.usn-scene-note'); v('--zq',b+12); ui.sh=sh;
  var c=!has('usn-cm-cap')&&w.USN_CAP&&USN_CAP.rect('cap'); v('--zch',c?(has('ux-land')?Math.min(c.r-c.l,c.b-c.t):c.b-c.t):46);   /* 나침반과 조이스틱은 자막 줄 수만큼 위로 비킨다 */
}
/* 카메라 여백: 시트가 덮은 만큼 지도의 지점을 위로 올린다 */
function frameCam(){ var g=v2(); if(!g) return; if(!g.zen){ var p0=g.pad; g.zen=1; g.pad=function(p){ var h=open&&ui.sh?Math.round(ui.sh+102):0; return p0.call(g,h?{t:Math.min(p.t,132),r:p.r,b:Math.max(p.b,Math.min(h,vh()*.62)),l:p.l}:p); }; } setTimeout(function(){ w.dispatchEvent(new Event('resize')); },40); }
function prog(){ var a=$('#docentAudio'), f=a&&a.duration>0&&isFinite(a.duration)?a.currentTime/a.duration:0; $('i',ui.prog).style.transform='scaleX('+f.toFixed(4)+')'; }

/* ═ 시작 ═  공용 셸이 줄과 단추를 다 만든 뒤에 옮겨 담는다 */
(function wait(n){
  var R=d.getElementById('usnRoot'); if(!(R&&$('.usn-opts .usn-ends')&&$('.usn-now')&&$('#gvPlay')&&has('mv-ready')&&$('.side')&&$('#langPop'))){ if(n<600) setTimeout(wait,50,n+1); else { root.classList.remove('usn-zen','zen-watch'); giveBack(); } return; }
  build(R); mode('watch'); listen(); paint(); wake(); frameCam();
  ['exp:scene','rome:scene','siege:state','mv2:cam'].forEach(function(t){ d.addEventListener(t,function(){ setTimeout(paint,0); setTimeout(function(){ paint(); seat(); if(open==='tl') fillTl(); },120); }); });
  new MutationObserver(function(){ paint(); seat(); }).observe($('.usn-now'),{childList:true,characterData:true,subtree:true});
  new MutationObserver(function(){ paint(); wake(); }).observe($('#gvPlay'),{attributes:true,attributeFilter:['aria-pressed']});
  new MutationObserver(function(){ setTimeout(function(){ paint(); seat(); if(open==='tl') fillTl(); },80); }).observe(root,{attributes:true,attributeFilter:['lang','data-hyb-theme']});
  w.addEventListener('resize',function(){ seat(); }); setInterval(function(){ if(!d.hidden){ paint(); prog(); if(ui.mode==='explore'||has('usn-pin')) seat(); } },300);
})(0);
w.USN_ZEN={version:'1.0',mode:function(){ return ui.mode; },sheet:function(k){ if(k!==undefined) sheet(k); return open; },wake:wake,rest:rest};
})(window,document);
