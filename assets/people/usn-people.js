/* 우산노트 · usn-people.js v1.0 (2027-01-02) — 위인 초상화 151장을 지도 · 3D 영상 · 이름 팝업 · 위인 연표에 잇는 단 하나의 파일

   이름 팝업   자막, 명언, 장면 설명에 나온 사람 이름과 '이 장면의 위인' 카드를 누르면 초상 · 이름 · 직함이 뜬다. 창은 유물 팝업(assets/heritage/usn-heritage.js)을 그대로 쓴다
   네임택     3D 영상에서 자막이 사람을 말하는 동안 왼쪽 위에 초상과 이름을 보여 준다. 자막 글에 이름이 있을 때만 나오고, 누르면 이름 팝업이 뜬다
   위인 연표   장면 차례로 놓은 초상. 지도는 ⚙(새 지도 화면은 ⋯) 안의 '위인 연표', 3D 영상은 '추천 영화' 옆 단추로 연다
   자료       people.json 은 scripts/build_people.py 가 episodes/<편>/episode.json 과 sources.json 에서 만든다. 여기에 이름이나 사실을 적지 않는다
   그림       목록과 네임택은 assets/portraits/160, 팝업은 512. 둘 다 scripts/portrait_mat.py 가 만든다
   재생       열고 닫는 동안 영상도 음성도 멈추지 않는다(규격 S35). 뒤로 가기는 assets/shell/usn-back.js 가 맡는다(S23). ?clean=1 에는 아무것도 나오지 않는다
   쓰는 법     USN_PEOPLE.open('sejong') · list() · row(['sejong', …]) → 초상 줄 요소 · dots(요소, 장면) · scene(편, 번호) · ready(함수) */
(function(w,d){
'use strict';
if(w.USN_PEOPLE||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var root=d.documentElement, me=d.currentScript, BASE=new URL('.',(me&&me.src)||location.origin+'/assets/people/').href, ROOT=new URL('../../',BASE).href, V='1.0', LG=['ko','en','ja','zh-TW','zh-CN'];
var SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), P=null, W=null, work=null, waits=[], U3D=!!w.__U3D_PAGE||!!d.getElementById('u3d-ui');
function li(){ var l=(root.lang||'ko').toLowerCase(); return /^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={ list:['위인 연표','People timeline','人物年表','人物年表','人物年表'], btn:['위인','People','人物','人物','人物'], close:['닫기','Close','閉じる','關閉','关闭'], now:['지금 장면','Now showing','いまの場面','目前場景','当前场景'],
 im:['상상화','Imagined','想像画','想像畫','想象画'],
 nim:['자체 제작 상상화입니다. 실제 얼굴 자료가 아닙니다.','Our own imagined portrait, not based on a record of the real face.','自作の想像画です。実際の顔の資料ではありません。','自製的想像畫，並非真實容貌的資料。','自制的想象画，并非真实容貌的资料。'],
 nold:['옛 초상화를 다듬은 그림입니다.','Retouched from an old portrait.','古い肖像画を整えた絵です。','依舊有肖像畫修整而成。','依旧有肖像画修整而成。'], nown:['자체 제작 도안입니다.','Our own design.','自作の図案です。','自製圖案。','自制图案。'] };
function T(k){ return TX[k][li()]; }
function el(t,c,x){ var e=d.createElement(t); if(c) e.className=c; if(x!==undefined) e.textContent=x; if(t==='button') e.type='button'; return e; }
function src(k,z){ return ROOT+'assets/portraits/'+z+'/'+k+'.webp?v='+P[k].v; }
function pic(k){ var i=new Image(); i.width=i.height=160; i.loading='lazy'; i.decoding='async'; i.alt=''; i.src=src(k,160); return i; }
var css=el('style'); css.id='usn-people-css'; css.textContent=
'.usn-pp-l{position:fixed;inset:0;z-index:2147482300;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:calc(12px + env(safe-area-inset-top,0px)) 10px calc(12px + env(safe-area-inset-bottom,0px));background:rgba(4,8,16,.5);font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;word-break:keep-all}'+
'.usn-pp-l:lang(ja),.usn-pp-l:lang(zh){word-break:normal;line-break:strict}html.ux-land .usn-pp-l{inset:auto;left:100vw;top:0;width:100vh;height:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw .usn-pp-l{left:0;top:100vh;transform:rotate(-90deg)}'+
'.usn-pp-w{display:flex;flex-direction:column;box-sizing:border-box;width:min(720px,100%);max-height:100%;border:1px solid var(--usn-edge,rgba(217,177,84,.5));border-radius:16px;background:linear-gradient(var(--usn-panel-s,rgba(10,20,38,.97)),var(--usn-panel-s,rgba(10,20,38,.97))),#0b1526;box-shadow:0 18px 46px rgba(0,0,0,.55);color:#F3EDDD;overflow:hidden;outline:0}'+
'.usn-pp-h{display:flex;align-items:center;flex:none;min-height:52px;padding:0 4px 0 18px;border-bottom:1px solid var(--usn-hair,rgba(201,164,84,.18))}.usn-pp-h>div{flex:1 1 auto;min-width:0;font-size:17px;font-weight:700;line-height:1.3;color:#FBF4E2}.usn-pp-h small{display:block;font-size:12.5px;font-weight:500;color:#A6ADB9}'+
'.usn-pp-l button,.usn-pp-r button,.usn-tag button,#u3d-ui .usn-pp-o{all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.usn-pp-l button:focus-visible,.usn-pp-r button:focus-visible,.usn-tag button:focus-visible,#u3d-ui .usn-pp-o:focus-visible{outline:2px solid #D2AC5C;outline-offset:2px;border-radius:12px}'+
'.usn-pp-l .usn-pp-x{display:grid;place-items:center;flex:none;width:48px;height:48px;color:#D9D3C4}.usn-pp-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round}'+
'.usn-pp-b{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:2px 18px 18px}.usn-pp-s{padding:14px 0 12px}.usn-pp-s+.usn-pp-s{border-top:1px solid var(--usn-hair,rgba(201,164,84,.18))}'+
'.usn-pp-y{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0 0 10px;font-size:14px;font-weight:600;line-height:1.4;color:#E9E3D3}.usn-pp-y b{font-weight:700;color:#D6B674;font-variant-numeric:tabular-nums}.usn-pp-y i{padding:1px 8px;border:1px solid rgba(214,182,116,.6);border-radius:99px;font-size:11.5px;font-style:normal;font-weight:600;color:#D6B674}'+
'.usn-pp-r{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px 8px;margin:0}.usn-pp-r button{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;padding:2px 2px 4px;color:#F3EDDD;font-size:12.5px;font-weight:600;line-height:1.3;text-align:center;overflow-wrap:anywhere}.usn-pp-r small{font-size:11px;font-weight:600;color:#C3AE7E}'+
'.usn-pp-r img{display:block;width:68px;height:68px;border-radius:50%;clip-path:circle(48.7%);background:#0b1526}@media(hover:hover){.usn-pp-r button:hover{color:#E6CC92}}.usn-pp-r button:active,.usn-tag button:active,.usn-pp-x:active,#u3d-ui .usn-pp-o:active{opacity:.78}'+
'@media(min-width:700px){.usn-pp-r{grid-template-columns:repeat(auto-fill,minmax(108px,1fr))}.usn-pp-r img{width:80px;height:80px}}'+
/* 3D 영상의 네임택과 단추 */
'.usn-tag{position:absolute;z-index:1;left:calc(12px + env(safe-area-inset-left,0px));display:flex;flex-direction:column;align-items:flex-start;gap:6px;max-width:min(300px,calc(100% - 24px));pointer-events:none}.usn-tag button{display:flex;align-items:center;gap:10px;max-width:100%;min-height:52px;padding:4px 16px 4px 4px;border:1px solid rgba(214,182,116,.42);border-radius:99px;background:rgba(7,14,27,.84);color:#F6EEDB;pointer-events:auto;animation:usn-tag .3s ease}.usn-tag button.out{opacity:0;transition:opacity .3s ease}'+
'.usn-tag img{flex:none;width:46px;height:46px;border-radius:50%;clip-path:circle(48.7%)}.usn-tag span{display:block;min-width:0;font-size:14px;font-weight:700;line-height:1.25}.usn-tag small{display:block;overflow:hidden;font-size:11.5px;font-weight:500;color:#C9BEA6;white-space:nowrap;text-overflow:ellipsis}@keyframes usn-tag{from{opacity:0}to{opacity:1}}'+
'#u3d-ui .usn-pp-o{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 14px 0 10px;border:1px solid var(--u3d-line,rgba(233,189,108,.42));border-radius:12px;background:var(--u3d-navy,rgba(7,14,27,.84));color:#F6EEDB;font-family:inherit;font-size:13px;font-weight:700;white-space:nowrap;pointer-events:auto}#u3d-ui .usn-pp-o svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}'+
'#u3d-ui .u3d-bottom>.usn-pp-o{position:absolute;bottom:calc(100% - 14px)}#u3d-ui.u3d-need-sound .u3d-bottom>.usn-pp-o{bottom:calc(100% + 42px)}'+
'#card .fig.usn-pp-f{cursor:pointer}#card .fig.usn-pp-f:focus-visible{outline:2px solid #D2AC5C;outline-offset:3px;border-radius:12px}'+
'#zen .z-list .usn-pp-d{grid-column:2;display:flex;flex-wrap:wrap;gap:5px;margin-top:-4px}#zen .z-list .usn-pp-d img{width:30px;height:30px;border-radius:50%;clip-path:circle(48.7%)}'+
'@media(prefers-reduced-motion:reduce){.usn-tag button{animation:none}.usn-tag button.out{transition:none}}@media print{.usn-pp-l,.usn-tag{display:none}}';
d.head.appendChild(css);

/* ═ 이름 팝업 ═  유물 팝업에 사람을 맡긴다 */
function url(x,n){ var l=LG[li()]; return ROOT+x.p+'.html?scene='+n+(l==='ko'?'':'&lang='+l); }
function scenes(k){ var L=[]; Object.keys(W).forEach(function(q){ W[q].s.forEach(function(s){ if(s.f.indexOf(k)>=0) L.push([W[q],s]); }); }); return L; }
function card(k){ var e=P[k], i, go=scenes(k).filter(function(x){ return x[0].p!==SLUG; }).map(function(x){ return { get h(){ return url(x[0],x[1].s); }, t:LG.map(function(l,i){ return x[0].t[i]+' · '+x[1].y[i]+' · '+x[1].t[i]+' →'; }) }; });
  var here=scenes(k).filter(function(x){ return x[0].p===SLUG; }).map(function(x){ return x[1]; });
  return { who:1, find:!!work&&(e.w.indexOf(work.id)>=0||(work.x||[]).indexOf(k)>=0), n:e.n, a:e.a, b:e.b, y:e.r, t:LG.map(function(l,i){ return here.map(function(s){ return s.y[i]+' · '+s.t[i]; }).join('\n'); }), src:src(k,512), note:TX['n'+e.k], go:go }; }
function open(k,from,y){ var id='p:'+k; if(!P||!P[k]) return false; var n=0; (function go(){ if(w.USN_HERITAGE&&USN_HERITAGE.open(id,from,y)) return; if(++n<20) setTimeout(go,250); })(); return true; }   /* 막 연 쪽에서는 팝업 자료가 늦게 올 수 있어 5초까지 기다린다 */
function hand(){ if(!w.USN_HERITAGE||!USN_HERITAGE.add){ setTimeout(hand,200); return; } var m={}; Object.keys(P).forEach(function(k){ m['p:'+k]=card(k); }); USN_HERITAGE.add(m); }
/* 지도의 '이 장면의 위인' 카드도 누르면 크게 본다. 카드는 엔진(core-v3.js)이 그린 그대로 두고 누르는 것만 맡는다 */
function key(f){ var i=f.querySelector('img'); return i?(i.getAttribute('src')||'').replace(/^.*\/|\.webp.*$/g,''):''; }
function figs(){ [].forEach.call(d.querySelectorAll('#card .fig:not(.usn-pp-f)'),function(f){ if(!P[key(f)]) return; f.classList.add('usn-pp-f'); f.tabIndex=0; f.setAttribute('role','button'); }); }
d.addEventListener('click',function(e){ var f=e.target.closest&&e.target.closest('#card .fig'), y=e.clientY; if(f&&key(f)) w.USN_PEOPLE.ready(function(){ open(key(f),f,y); }); });
d.addEventListener('keydown',function(e){ var f=e.target; if((e.key==='Enter'||e.key===' ')&&f.classList&&f.classList.contains('usn-pp-f')){ e.preventDefault(); e.stopPropagation(); open(key(f),f); } },true);

/* ═ 초상 줄 ═ */
function row(ids){ var r=el('div','usn-pp-r'); ids.forEach(function(k){ var e=P[k]; if(!e) return; var b=el('button'); b.setAttribute('data-p',k); b.appendChild(pic(k)); b.appendChild(el('span','',e.n[li()])); if(e.k==='im') b.appendChild(el('small','',T('im'))); b.addEventListener('click',function(v){ v.stopPropagation(); open(k,b,v.clientY); }); r.appendChild(b); }); return r; }
/* 새 지도 화면(usn-zen.js)의 연표 시트: 장면 줄 아래에 그 장면의 얼굴을 작게 놓는다. 누르면 줄과 같이 그 장면으로 간다 */
function dots(host,i){ if(!work) return; var s=work.s.filter(function(x){ return x.s===i+1; })[0]; if(!s) return; var r=el('div','usn-pp-d'); r.setAttribute('aria-hidden','true'); s.f.forEach(function(k){ r.appendChild(pic(k)); }); host.appendChild(r); }

/* ═ 위인 연표 ═ */
var box=null, back=null;
function list(from){ if(!work||box) return; back=from||null; box=el('div','usn-pp-l'); box.lang=LG[li()]; var b=el('div','usn-pp-w'), h=el('div','usn-pp-h'), t=el('div','',T('list')), x=el('button','usn-pp-x'), m=el('div','usn-pp-b'), on=null, c=w.ROME&&ROME.cur?ROME.cur()+1:0;
  b.setAttribute('role','dialog'); b.setAttribute('data-usn-modal','people'); b.setAttribute('aria-label',T('list')); b.tabIndex=-1; t.appendChild(el('small','',work.t[li()])); x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; x.setAttribute('aria-label',T('close')); x.setAttribute('data-usn-close',''); x.addEventListener('click',close); h.appendChild(t); h.appendChild(x);
  work.s.forEach(function(s){ var g=el('div','usn-pp-s'), y=el('div','usn-pp-y'); y.appendChild(el('b','',s.y[li()])); y.appendChild(el('span','',s.t[li()])); if(s.s===c){ y.appendChild(el('i','',T('now'))); on=g; } g.appendChild(y); g.appendChild(row(s.f)); m.appendChild(g); });
  b.appendChild(h); b.appendChild(m); box.appendChild(b); box.addEventListener('click',function(e){ e.stopPropagation(); if(e.target===box) close(); }); ['pointerdown','pointerup','pointermove','mousedown','mouseup','touchstart','touchmove','touchend','wheel','dblclick'].forEach(function(n){ box.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  box.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!(w.USN_HERITAGE&&USN_HERITAGE.isOpen())){ e.preventDefault(); close(); } if(e.key!=='Tab') e.stopPropagation(); });
  root.appendChild(box); if(on) m.scrollTop=Math.max(0,on.offsetTop-m.offsetTop-8); try{ b.focus({preventScroll:true}); }catch(e){} if(w.USN_BACK) USN_BACK.sync(); }
function close(){ if(!box) return; var b=box; box=null; b.remove(); if(back&&back.isConnected) try{ back.focus({preventScroll:true}); }catch(e){} back=null; if(w.USN_BACK) USN_BACK.sync(); }

/* ═ 3D 영상 ═  자막은 그림 안에 있어 누를 수 없다. 자막 시각표(window.__SRT)의 글에서 이름을 찾아 네임택을 띄운다 */
var tag=null, cues=[], shown='', opener=null;
function sec(x){ var a=x.split(/[:,]/).map(Number); return a[0]*3600+a[1]*60+a[2]+a[3]/1000; }
/* 2초가 안 되는 자막(여는 훑어보기)은 얼굴을 읽을 틈이 없어 건너뛴다 */
function script(){ var s=''; try{ s=w.__SRT?w.__SRT():''; }catch(e){ s=''; } if(typeof s!=='string') s=''; return s.split(/\r?\n\r?\n/).map(function(x){ var L=x.trim().split(/\r?\n/), m=/^(\S+) --> (\S+)/.exec(L[1]||''); if(!m||sec(m[2])-sec(m[1])<2) return null; var ids=USN_HERITAGE.find(L.slice(2).join(' ')).filter(function(k,i,a){ return k.slice(0,2)==='p:'&&a.indexOf(k)===i; }); return ids.length?{a:sec(m[1]),b:sec(m[2])+2.2,f:ids.slice(0,2)}:null; }).filter(Boolean); }
function head(){ var y=0; [].forEach.call(d.querySelectorAll('.u3d-back,.u3d-title,.usn-scene-note,#year'),function(e){ var r=e.getBoundingClientRect(), c=getComputedStyle(e); if(r.width&&c.visibility!=='hidden'&&+c.opacity>.05&&r.left<innerWidth*.5&&r.top<innerHeight*.35) y=Math.max(y,r.bottom); }); return Math.round(y)+10; }
function tick(){ var h=w.__U3D; if(!h||d.hidden) return; var t=+h.time||0, L=[]; if(!w.__CLEAN_ON&&w.__CLEAN!==true) for(var i=cues.length-1;i>=0;i--) if(t>=cues[i].a&&t<cues[i].b){ L=cues[i].f; break; }
  var s=L.join(); if(s!==shown){ shown=s; [].forEach.call(tag.children,function(b){ if(b.classList.contains('out')) return; b.classList.add('out'); setTimeout(function(){ b.remove(); },320); b.style.position='absolute'; }); L.forEach(function(id){ var k=id.slice(2), b=el('button'), x=el('span','',P[k].n[li()]); x.appendChild(el('small','',P[k].r[li()])); b.setAttribute('data-p',k); b.appendChild(pic(k)); b.appendChild(x); b.addEventListener('click',function(e){ e.stopPropagation(); open(k,b,e.clientY); }); tag.appendChild(b); }); }
  if(s){ var y=head(), R=innerWidth; [].forEach.call(d.querySelectorAll('[class*="usn-ask"],#oeGfx'),function(e){ var q=e.getBoundingClientRect(); if(q.width&&q.left>innerWidth*.4&&q.top<y+64&&q.bottom>y) R=Math.min(R,q.left); }); tag.style.top=y+'px'; tag.style.maxWidth=Math.min(300,Math.round(R)-20)+'px'; } }
function seat(){ var ui=d.getElementById('u3d-ui'), top=ui.querySelector('.u3d-top'), low=ui.querySelector('.u3d-bottom'), gap=top.querySelector('.u3d-gap'), q=ui.querySelector('.usn-films-b'); opener.lastChild.textContent=T('btn'); opener.setAttribute('aria-label',T('list')); opener.title=T('list');
  if(matchMedia('(min-width:700px)').matches){ opener.style.left=''; if(opener.parentNode!==top) top.insertBefore(opener,gap); } else { if(opener.parentNode!==low) low.appendChild(opener); opener.style.left=(q&&q.parentNode===low?Math.ceil(q.getBoundingClientRect().right-low.getBoundingClientRect().left)+8:10)+'px'; } }
function film(){ if(!w.__READY||!w.__U3D||!w.USN_HERITAGE||!USN_HERITAGE.state().ready){ setTimeout(film,300); return; }
  var ui=d.getElementById('u3d-ui'); if(!ui||tag) return; tag=el('div','usn-tag'); ui.appendChild(tag); opener=el('button','usn-pp-o'); opener.setAttribute('aria-haspopup','dialog'); opener.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.500" r="3.600"/><path d="M4.800 19.500c.8-3.700 3.700-5.700 7.200-5.700s6.400 2 7.200 5.700"/></svg><span></span>'; opener.addEventListener('click',function(e){ e.stopPropagation(); list(opener); });
  seat(); [400,1500,4000].forEach(function(t){ setTimeout(seat,t); }); w.addEventListener('resize',seat); cues=script(); setInterval(tick,250); }

/* ═ 시작 ═ */
function relang(){ if(!P) return; if(box){ close(); list(); } if(opener) seat(); if(tag){ cues=script(); shown='-'; } }
new MutationObserver(relang).observe(root,{attributes:true,attributeFilter:['lang']});
function go(){ fetch(BASE+'people.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ P=j.people; W=j.works; Object.keys(W).forEach(function(k){ if(W[k].p===SLUG||W[k].v===SLUG){ work=W[k]; work.id=k; } }); waits.forEach(function(f){ f(); }); waits=[]; if(!w.USN_HERITAGE){ var s=el('script'); s.src=ROOT+'assets/heritage/usn-heritage.js?v=1.1'; d.head.appendChild(s); } hand(); if(U3D) film(); else if(work) setInterval(figs,500); }).catch(function(){}); }
w.USN_PEOPLE={version:V,open:open,list:list,close:close,row:row,dots:function(e,i){ if(P) dots(e,i); },count:function(){ return work?work.s.length:0; },scene:function(q,n){ return W&&W[q]?W[q].s.filter(function(x){ return x.s===n; })[0]:null; }, ready:function(f){ if(P) f(); else waits.push(f); },data:function(){ return P; },cues:function(){ return cues; }};
if(w.requestIdleCallback) requestIdleCallback(go,{timeout:2500}); else setTimeout(go,900);
})(window,document);
