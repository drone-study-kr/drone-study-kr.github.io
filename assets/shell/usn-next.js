/* 우산노트 · usn-next.js v1.1 (2027-01-02) — 작품이 끝나면 다음 추천작을 보여 준다: 지도는 2~3편, 그 밖은 한 편 (규격 S36)

   다크패턴 0
     · 카드는 한 번 볼 때 한 번만 뜬다. 저절로 다음 작품으로 넘어가지 않고, 남은 시간을 세지도 않는다
     · [보러 가기]와 [닫기]는 크기가 같다. 바깥을 누르거나 Esc·뒤로 가기(assets/shell/usn-back.js)로도 닫힌다
     · 맨 아래 [7일간 보지 않기]는 한 번에 끝난다. 확인을 되묻지 않는다. ⚙ 설정의 '다음 추천작' 스위치로 언제든 다시 켠다
     · 지금 작품의 재생과 소리를 건드리지 않는다(규격 S35). 본 작품을 기록하지 않는다
   색      카드의 띠·단추는 권하는 작품의 장르 색(assets/theme-map.json 의 color, 바탕은 band). 지도의 추천작은 카드마다 바탕이 그 작품의 장르 색이다(흰 글씨가 4.5:1 로 읽힐 만큼만 band 쪽으로 눌러 쓴다)
   차례     assets/shell/next-works.json: 같은 장르의 다음 편 → 그 장르가 끝나면 다음 장르(scripts/build_next.py 가 만든다). 지도는 편마다 정해 둔 관련 지도(n)
   지도     퀴즈는 처음에 꺼져 있어 추천작만 나온다. ⚙ 설정의 '퀴즈 표시'를 켠 사람에게는 퀴즈가 먼저 뜨고, 닫으면 추천작이 나온다. 퀴즈 결과 화면에서 이미 '다음 지도'를 보았으면 카드를 또 띄우지 않는다
   끝인지   재생이 스스로 끝까지 간 것만 센다. 사람이 막대를 끝으로 끌어다 놓은 것은 세지 않는다 */
(function(w,d){
'use strict';
var q=/[?&](clean|shorts|still|notext|embed|preview)\b/; if(w.USN_NEXT||q.test(location.search)) return; try{ if(w.top!==w.self) return; }catch(e){ return; }
var root=d.documentElement, HERE=(d.currentScript&&d.currentScript.src)||location.origin+'/assets/shell/usn-next.js', KEY='usannote_next_off_v1', DAYS=7, DAY=864e5;
var SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), MAP=!!d.getElementById('mapbox')&&/-map$/.test(SLUG), LG=['ko','en','ja','zh-tw','zh-cn'];
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LG.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={ head:['다음 추천작','Next pick','次のおすすめ','下一部推薦','下一部推荐'], go:['보러 가기','Open','見に行く','前往觀看','前往观看'], close:['닫기','Close','閉じる','關閉','关闭'], off:['7일간 보지 않기','Don’t show for 7 days','7日間表示しない','7天內不再顯示','7天内不再显示'] };
function T(k){ return TX[k][li()]; }
function read(){ try{ return +localStorage.getItem(KEY)||0; }catch(e){ return 0; } }
/* off() 는 지금 숨기는 중인지, off(true|false) 는 7일 숨기기와 다시 켜기 */
function off(v){ if(v===undefined){ var t=read(); return t>Date.now()&&t<=Date.now()+DAYS*DAY+6e4; } try{ if(v) localStorage.setItem(KEY,String(Date.now()+DAYS*DAY)); else localStorage.removeItem(KEY); }catch(e){} if(v) close(); return !!v; }

/* ═ 끝 알아내기 ═ */
function g(n){ return w[n]; }
function val(s){ var e=d.querySelector(s); return e?{t:+e.value,d:+e.max}:null; }
/* 편마다 {t 지금, d 끝, on 재생 중(모르면 빼 둔다 → t 가 저절로 늘고 있으면 재생 중으로 본다)} */
function st(o){ return o&&typeof o.state==='function'?o.state():o&&o.state||{}; }
var NEW=function(){ var S=g('__S'); return S&&{t:S.clock,d:S.total,on:S.play}; };
var AT={
 'human-migration-3d':NEW,'earth-at-night-3d':NEW,'first-ocean-crossings-3d':NEW,'mass-extinctions-3d':NEW,'lost-cities-10-3d':NEW,
 'cosmic-zoom':function(){ var s=st(g('COSMIC')); return g('COSMIC')&&{t:s.T,d:COSMIC.duration,on:s.play}; },
 'earth-time-machine-3d':function(){ return val('#seek'); }, 'impact-to-humans-3d':function(){ return val('#seek'); },
 '100-inventions-3d':function(){ var i=g('INVENT100')&&INVENT100.info&&INVENT100.info(); return i&&{t:i.sel,d:1,on:i.playing,last:99}; },   /* 1번부터 100번까지 차례로 켠 뒤 멈추거나 처음으로 돌아간다 */
 'naval-battles-12-3d':function(){ var L=d.querySelectorAll('#rail button:not(#four)'), n=L.length, last=n&&L[n-1].hasAttribute('aria-current'); return last?val('#seek'):{t:0,d:1}; },
 'silkroad-trade-3d':function(){ var s=g('SR')&&SR.st; return s&&{t:s.sc,d:1,on:s.play,ring:true}; },   /* 마지막 장면 다음에 첫 장면으로 돌아간다 */
 '20000-leagues-3d':function(){ var E=g('NAUTILUS'); return E&&{t:E.time,d:E.duration,on:E.playing}; }, 'divine-comedy-3d':function(){ var E=g('COMEDY'); return E&&{t:E.time,d:E.duration,on:E.playing}; },
 'journey-to-the-west-3d':function(){ var E=g('XIYOUJI'); return E&&{t:E.time,d:E.duration,on:E.playing}; }, 'chibi-battle-3d':function(){ var E=g('CHIBI'); return E&&{t:E.time,d:E.duration,on:E.playing}; },
 'stardust-3d':function(){ return val('#seek'); }, 'mountaineering-3d':function(){ var E=g('MOUNTAIN'); return E&&{t:E.time,d:E.duration}; }
};
/* 새 편은 window.USN_NEXT_AT=function(){ return {t,d,on}; } 로 알려 준다. 없으면 #seek 를 본다 */
var at=AT[SLUG]||g('USN_NEXT_AT')||(d.querySelector('#seek')?function(){ return val('#seek'); }:null);
var P=null, ran=0, hand=0, done=false, wait=0;
['pointerdown','keydown','wheel'].forEach(function(n){ w.addEventListener(n,function(){ hand=Date.now(); },{capture:true,passive:true}); });
function look(){ var n=Date.now(), o; if(root.classList.contains('gt-on')){ P=null; return; }   /* 내 연표 재생 중에는 작품의 끝이 아니다 */
  try{ o=at&&at(); }catch(e){} if(!o||!(o.d>0)) return; var dt=P?o.t-P.t:0, on=o.on===undefined?dt>0&&dt<4:!!o.on, near=o.d-o.t<.45||o.t/o.d>.9985;
  if(o.last){ if(P&&P.t===o.last&&P.on&&(!o.on||o.t!==o.last)&&n-hand>900&&!done) end(); P={t:o.t,on:o.on}; return; }
  if(o.ring){ if(P&&on&&P.t>2&&o.t===0&&n-hand>900&&!done) end(); P={t:o.t}; return; }
  if(on&&dt>0&&dt<4) ran=n;
  /* 끝에 닿아 멈췄거나, 끝까지 간 뒤 처음으로 되돌아갔을 때. 방금 사람이 만졌으면 세지 않는다 */
  if(P&&n-hand>900&&n-ran<1600&&!done&&(near&&!on||P.near&&o.t<o.d*.05)) end(); P={t:o.t,near:near}; }
/* 지도: 끝 퀴즈와 같은 잣대(마지막 장면이 스스로 끝까지, 또는 마지막 해설이 끝남) */
var M=null, view='', open0=false;
function lookMap(){ var Q=w.USANQuiz, r=w.ROME, G=w.USAN_DGATE, z=null; if(!r||!r.seq) return; var s=r.seq(), last=r.cur()===s[s.length-1]; try{ z=G&&G.state&&G.state(); }catch(e){}
  if(Q&&Q.isOpen()){ var S=Q.state(); open0=S.reason!=='manual'; view=S.view; wait=0; return; }
  if(open0){ open0=false; if(view!=='result') end(); else done=true; return; }
  if(z&&M&&last&&M.playing&&M.pct>=70&&z.pct>=99.5&&!z.playing) wait=Date.now()+(quizOn()?6000:1400);
  M=z&&{pct:z.pct,playing:z.playing};
  if(wait&&(z&&z.playing||!last)) wait=0; if(wait&&Date.now()>wait){ wait=0; end(); } }
function quizOn(){ try{ return !!w.USANQuiz&&w.USANQuiz.on()&&!w.USANQuiz.state().used; }catch(e){ return false; } }
if(MAP) d.addEventListener('ended',function(e){ var r=w.ROME; if(e.target&&e.target.id==='docentAudio'&&r&&r.seq){ var s=r.seq(); if(r.cur()===s[s.length-1]) wait=Date.now()+(quizOn()?6000:1400); } },true);
var pend=0; function end(){ if(done) return; done=true; if(off()) return; pend=Date.now(); tryShow(); }
/* 잠금 중이거나 다른 창이 떠 있으면 끝날 때까지 기다린다. 그사이 다시 재생하면 띄우지 않는다 */
function tryShow(){ if(!pend) return; if(d.hidden||root.classList.contains('usn-lock')||d.querySelector('dialog[open],usan-quiz,.usn-set,.usn-her')){ if(Date.now()-pend<12e4) setTimeout(tryShow,700); else pend=0; return; } pend=0; show(); }

/* ═ 카드 ═ */
var css=d.createElement('style'); css.id='usn-next-css'; css.textContent=
'#usnNext{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:2147482300;pointer-events:none}html.ux-land #usnNext{width:100vh;height:100vw;left:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw #usnNext{left:0;top:100vh;transform:rotate(-90deg)}'+
'#usnNext .usn-nx{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:block;box-sizing:border-box;width:min(360px,calc(100% - 32px));max-height:calc(100% - 24px);overflow:auto;border:1px solid var(--nx-e);border-radius:16px;background:var(--nx-b);box-shadow:0 20px 50px rgba(0,0,0,.6);color:#F5F0E4;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;text-align:left;word-break:keep-all;pointer-events:auto;outline:0;animation:usn-nx .22s ease}'+
'#usnNext .usn-nx:lang(ja),#usnNext .usn-nx:lang(zh){word-break:normal;line-break:strict}@keyframes usn-nx{from{opacity:.2}to{opacity:1}}'+
'#usnNext .usn-nx img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:15px 15px 0 0;background:rgba(255,255,255,.05)}'+
'#usnNext .usn-nx-t{padding:14px 16px 6px}#usnNext .usn-nx-k{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;line-height:1.4;color:#D6D2C8}#usnNext .usn-nx-k::before{content:"";flex:none;width:10px;height:10px;border-radius:3px;background:var(--nx-c)}#usnNext .usn-nx-n{margin:5px 0 0;font-size:19px;font-weight:700;line-height:1.35;color:#FFF9EC}'+
'#usnNext .usn-nx-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px 4px}#usnNext .usn-nx :is(a,button){all:unset;display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:46px;margin:0;padding:6px 10px;border:1px solid var(--nx-e);border-radius:11px;background:none;color:#F5F0E4;font-size:15px;font-weight:600;line-height:1.25;text-align:center;text-decoration:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
'#usnNext .usn-nx a{background:var(--nx-s);color:#fff}#usnNext .usn-nx .usn-nx-off{width:calc(100% - 32px);min-height:44px;margin:2px 16px 8px;border-color:transparent;color:#D6D2C8;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px}'+
'#usnNext .usn-nx :is(a,button):focus-visible{outline:2px solid #FFF1CE;outline-offset:2px}@media(hover:hover){#usnNext .usn-nx :is(a,button):hover{border-color:#F5F0E4}}'+
'@media(max-height:520px){#usnNext .usn-nx:not(.usn-nx-m){display:grid;grid-template-columns:44% 1fr;width:min(600px,calc(100% - 32px))}#usnNext .usn-nx:not(.usn-nx-m) img{grid-row:1/4;height:100%;aspect-ratio:auto;border-radius:15px 0 0 15px}}html.ux-land #usnNext .usn-nx:not(.usn-nx-m){display:grid;grid-template-columns:44% 1fr;width:min(600px,calc(100% - 32px))}html.ux-land #usnNext .usn-nx:not(.usn-nx-m) img{grid-row:1/4;height:100%;aspect-ratio:auto;border-radius:15px 0 0 15px}'+
/* 지도의 추천작 2~3편: 좁으면 가로 줄을 쌓고, 넓으면 나란히 세운다. 바탕은 작품마다 장르 색 */
'#usnNext{container-type:size}#usnNext .usn-nx.usn-nx-m{display:flex;flex-direction:column;gap:8px;width:min(400px,calc(100% - 32px));padding:12px;--nx-e:rgba(255,255,255,.24);background:#12171F}#usnNext .usn-nx-m .usn-nx-h{margin:0;padding:0 2px 2px;font-size:14px;font-weight:600;line-height:1.4;color:#D6D2C8}#usnNext .usn-nx-m .usn-nx-l{display:grid;gap:8px;margin:0;padding:0;list-style:none}#usnNext .usn-nx-m .usn-nx-l li{display:flex;min-width:0;margin:0;padding:0}'+
'#usnNext .usn-nx.usn-nx-m a.usn-nx-c{flex:1;min-width:0;justify-content:flex-start;gap:12px;min-height:72px;padding:8px;border-color:transparent;border-radius:12px;background:var(--nx-g);color:#fff;font-size:16px;font-weight:700;line-height:1.35;text-align:left}#usnNext .usn-nx.usn-nx-m a.usn-nx-c img{flex:none;width:100px;height:56px;aspect-ratio:auto;border-radius:8px}#usnNext .usn-nx-m .usn-nx-c span{min-width:0}'+
'#usnNext .usn-nx-m .usn-nx-f{display:grid;gap:2px}#usnNext .usn-nx.usn-nx-m .usn-nx-off{width:100%;margin:0}'+
'@container (min-width:600px){#usnNext .usn-nx.usn-nx-m{width:min(720px,calc(100% - 32px))}#usnNext .usn-nx-m .usn-nx-l{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}#usnNext .usn-nx.usn-nx-m a.usn-nx-c{flex-direction:column;align-items:stretch;gap:8px}#usnNext .usn-nx.usn-nx-m a.usn-nx-c img{width:100%;height:auto;aspect-ratio:16/9}#usnNext .usn-nx-m .usn-nx-c span{padding:0 2px 2px}#usnNext .usn-nx-m .usn-nx-f{grid-template-columns:1fr 1fr;gap:8px}}'+
'@media(prefers-reduced-motion:reduce){#usnNext .usn-nx{animation:none}}@media print{#usnNext{display:none}}';
d.head.appendChild(css);
var R=d.createElement('div'); R.id='usnNext'; root.appendChild(R);
var W=null, box=null, E={}, job=null;
function works(){ return job||(job=fetch(new URL('next-works.json?v=1.1',HERE).href).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ return W=j.works; }).catch(function(){ job=null; return null; })); }
function pick(){ var i=-1; W.forEach(function(x,k){ if(x.w===SLUG) i=k; }); return W[(i+1)%W.length]; }
/* 지도는 정해 둔 2~3편(n), 그 밖은 차례의 다음 한 편 */
function picks(){ var me=W.filter(function(x){ return x.w===SLUG; })[0], n=MAP&&me&&me.n; n=n?n.map(function(s){ return W.filter(function(x){ return x.w===s; })[0]; }).filter(Boolean):[]; return n.length>1?n:[pick()]; }
function rgb(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }
function mix(a,b,k){ a=rgb(a); b=rgb(b); return 'rgb('+a.map(function(v,i){ return Math.round(v*(1-k)+b[i]*k); }).join(',')+')'; }
/* 흰 글씨와의 명암비가 4.5:1 이 되는 가장 밝은 장르 색 */
function lum(a){ a=a.map(function(v){ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }); return .2126*a[0]+.7152*a[1]+.0722*a[2]; }
function ground(c,b){ for(var k=0,m;k<1;k+=.02){ m=mix(c,b,k); if(1.05/(lum(m.match(/\d+/g).map(Number))+.05)>=4.5) return m; } return b; }
function el(t,c,s){ var e=d.createElement(t); if(c) e.className=c; if(s!==undefined) e.textContent=s; return e; }
function show(){ return works().then(function(){ if(!W||box) return false; var P=picks(); if(P.length>1) return many(P); var x=E.x=P[0]; box=el('div','usn-nx'); box.setAttribute('role','dialog'); box.setAttribute('aria-labelledby','usnNxT'); box.setAttribute('data-usn-modal','next'); box.tabIndex=-1;
  box.style.setProperty('--nx-c',x.c); box.style.setProperty('--nx-b',mix(x.b,x.c,.1)); box.style.setProperty('--nx-e',mix(x.b,x.c,.72)); box.style.setProperty('--nx-s',mix(x.b,x.c,.62));
  var m=new Image(720,405); m.alt=''; m.decoding='async'; m.onerror=function(){ m.remove(); }; m.src=new URL('../../'+x.i,HERE).href; var t=el('div','usn-nx-t'); E.k=el('div','usn-nx-k'); E.h=el('div','usn-nx-n'); E.h.setAttribute('role','heading'); E.h.setAttribute('aria-level','2'); E.h.id='usnNxT'; t.appendChild(E.k); t.appendChild(E.h);
  var a=el('div','usn-nx-a'); E.no=el('button'); E.no.type='button'; E.no.setAttribute('data-usn-close',''); E.no.addEventListener('click',close); E.go=el('a'); E.go.href=new URL('../../'+x.p,HERE).href; a.appendChild(E.no); a.appendChild(E.go);
  E.off=el('button','usn-nx-off'); E.off.type='button'; E.off.addEventListener('click',function(){ off(true); }); [m,t,a,E.off].forEach(function(n){ box.appendChild(n); });
  return put(); }); }
/* 지도: 제목 한 줄, 추천작 카드 2~3장(카드 전체가 링크), 같은 너비의 [닫기]와 [7일간 보지 않기] */
function many(P){ box=el('div','usn-nx usn-nx-m'); box.setAttribute('role','dialog'); box.setAttribute('aria-labelledby','usnNxT'); box.setAttribute('data-usn-modal','next'); box.tabIndex=-1;
  E.h=el('div','usn-nx-h'); E.h.id='usnNxT'; E.h.setAttribute('role','heading'); E.h.setAttribute('aria-level','2'); var l=el('ul','usn-nx-l'), f=el('div','usn-nx-f'); l.setAttribute('role','list');
  E.L=P.map(function(x){ var q=el('li'), a=el('a','usn-nx-c'), m=new Image(320,180), s=el('span'); a.href=new URL('../../'+x.p,HERE).href; a.setAttribute('data-w',x.w); a.style.setProperty('--nx-c',x.c); a.style.setProperty('--nx-g',ground(x.c,x.b)); m.alt=''; m.decoding='async'; m.onerror=function(){ m.remove(); }; m.src=new URL('../../'+x.i,HERE).href; a.appendChild(m); a.appendChild(s); q.appendChild(a); l.appendChild(q); return {x:x,s:s}; });
  E.no=el('button'); E.no.type='button'; E.no.setAttribute('data-usn-close',''); E.no.addEventListener('click',close); E.off=el('button','usn-nx-off'); E.off.type='button'; E.off.addEventListener('click',function(){ off(true); }); f.appendChild(E.no); f.appendChild(E.off);
  [E.h,l,f].forEach(function(n){ box.appendChild(n); }); return put(); }
function put(){ ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','wheel','click','dblclick'].forEach(function(n){ box.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  words(); R.appendChild(box); try{ box.focus({preventScroll:true}); }catch(e){} if(w.USN_BACK) USN_BACK.sync(); return true; }
function words(){ if(!box) return; var i=li(); box.lang=['ko','en','ja','zh-TW','zh-CN'][i]; if(E.L){ E.h.textContent=T('head'); E.L.forEach(function(q){ q.s.textContent=q.x.t[i]; }); } else { E.k.textContent=T('head'); E.h.textContent=E.x.t[i]; E.go.textContent=T('go'); } E.no.textContent=T('close'); E.off.textContent=T('off'); }
function close(){ if(!box) return; box.remove(); box=null; E={}; if(w.USN_BACK) USN_BACK.sync(); }
w.addEventListener('pointerdown',function(e){ if(box&&!box.contains(e.target)) close(); },{capture:true,passive:true});
w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&box){ e.preventDefault(); e.stopImmediatePropagation(); close(); } },true);
new MutationObserver(words).observe(root,{attributes:true,attributeFilter:['lang']});
if(MAP) setInterval(lookMap,160); else if(at) setInterval(look,250);
w.USN_NEXT={version:'1.1',key:KEY,days:DAYS,off:off,show:show,close:close,isOpen:function(){ return !!box; }, state:function(){ var o=null; try{ o=at&&at(); }catch(e){} return {done:done,open:!!box,at:o,map:MAP,pick:W&&picks()[0].w,picks:W&&picks().map(function(x){ return x.w; })}; }};
})(window,document);
