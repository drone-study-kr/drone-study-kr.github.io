/* 아서왕 지도 화면 v0.1 — 장면·언어·두 목소리(전설/역사)·출처. 글은 data/*.json 에만 있다. 그림판은 map.js, 아이콘은 assets/myth-icons
   주소: ?scene=1~8 · ?lang= · ?view=history · ?clean=1(촬영 화면) */
(function(w,d){
'use strict';
var $=function(s){ return d.querySelector(s); },all=function(s){ return [].slice.call(d.querySelectorAll(s)); },root=d.documentElement,Q=new URLSearchParams(location.search),CLEAN=Q.get('clean')==='1',V='?v=1';
var LANGS=[['ko','한국어'],['en','English'],['ja','日本語'],['zh-TW','繁體'],['zh-CN','简体']],KEY='usannote_myth_arthur_v1';
var A=null,U=null,M=null,at=0,view=Q.get('view')==='history'?'history':'legend',pick=null,playing=false,timer=0,gear=null,S={size:100},free={x:0,y:0,w:1,h:1},two=false,seats=[];
try{ Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){} S.size=Math.max(90,Math.min(150,+S.size||100));
function save(){ if(CLEAN) return; try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
var calm=w.matchMedia('(prefers-reduced-motion:reduce)');
function L(o){ return o?o[root.lang]||o.ko:''; } function T(k){ return L(U[k]); }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
/* 글 속의 [추정] 을 금색 표로 */
function rich(s){ return esc(s).replace(/\[(추정|est\.|推定)\]/g,'<span class="tg">[$1]</span>').replace(/[『』《》]/g,'<span class="bq">$&</span>'); }
function sc(i){ return A.scenes[i==null?at:i]; } function place(id){ return A.places[id]; }
function link(id){ return sc().places.filter(function(p){ return p.id===id; })[0]; }
var I={prev:'<path d="M18 6 9 12l9 6V6ZM6 6v12"/>',next:'<path d="m6 6 9 6-9 6V6ZM18 6v12"/>',play:'<path d="m8 5 11 7-11 7V5Z"/>',pause:'<path d="M8 5h2.600v14H8zM13.600 5h2.600v14h-2.600z"/>',home:'<circle cx="12" cy="12" r="7.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'};
function btn(id,k,name,off){ var b=$(id); if(b.dataset.k!==k){ b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+I[k]+'</svg>'; b.dataset.k=k; } b.title=name; b.setAttribute('aria-label',name); b.disabled=!!off; }

/* ── 글 ── */
function card(){ var s=sc(); $('#ico').innerHTML=w.USAN_MYTH_ICON(s.icon,{size:two?72:40}); $('#ttl').textContent=L(s.title); $('#num').textContent=s.no+' / '+A.scenes.length; $('#num').setAttribute('aria-label',T('count').replace('{t}',A.scenes.length).replace('{n}',s.no));
  all('#tabs button').forEach(function(b){ b.textContent=T(b.dataset.v); b.setAttribute('aria-pressed',!pick&&b.dataset.v===view); });
  all('.voice').forEach(function(v){ v.children[0].textContent=T(v.dataset.v); v.children[1].innerHTML=rich(L(s[v.dataset.v])); });
  $('#basis').innerHTML=pick?basis(pick):''; $('#basis').hidden=!pick;
  var x=$('#text'); x.className=(two?'two':'one-'+view)+(pick?' pick':''); x.scrollTop=0; }
function basis(id){ var k=link(id); return '<h3><span>'+esc(L(place(id).name))+'</span><small>'+esc(T(k.tie))+'</small><button type="button" class="bk" aria-label="'+esc(T('back'))+'" title="'+esc(T('back'))+'">×</button></h3><p>'+rich(L(k.basis))+'</p>'; }
function when(){ var s=sc().when,a=A.axis,o='',c='',K=[['story','s','wStory'],['text','t','wText'],['site','p','wSite']];
  K.forEach(function(k){ var q=s[k[0]]; q.y.forEach(function(y){ o+='<u class="'+k[1]+'" style="left:'+(4+(y-a[0])/(a[1]-a[0])*92)+'%"></u>'; }); c+='<div class="'+k[1]+'"><dt>'+esc(T(k[2]))+'</dt><dd>'+esc(L(q.label))+(q.est?' <span class="tg">'+esc(T('est'))+'</span>':'')+'</dd></div>'; });
  $('#axis').innerHTML=o; $('#cells').innerHTML=c; }
function bar(){ btn('#bPrev','prev',T('prev'),at===0); btn('#bPlay',playing?'pause':'play',T(playing?'pause':'play')); btn('#bNext','next',T('next'),at===A.scenes.length-1); btn('#bHome','home',T('home')); $('#bSrc').textContent=T('sources'); }
function head(){ $('#name').textContent=d.title=L(A.title); $('meta[name=description]').content=T('desc'); $('#map').setAttribute('aria-label',T('desc')); }

/* 글 칸의 높이: 여덟 장면 × 두 목소리 × 지명 설명 가운데 가장 긴 것. 장면이 바뀌어도 판이 움직이지 않는다 */
function room(){ var x=$('#text'),low=innerHeight<=520&&innerWidth>innerHeight; if(low){ root.style.removeProperty('--th'); return; }
  var t=d.createElement('div'),h=0; t.id='text'; t.style.cssText='position:absolute;visibility:hidden;height:auto;left:0;top:0;margin:0;width:'+x.clientWidth+'px'; x.parentNode.appendChild(t);
  var keep=at,kp=pick; A.scenes.forEach(function(s,i){ at=i; var v=function(k){ return '<div class="voice" data-v="'+k+'" style="display:block"><h3>'+esc(T(k))+'</h3><p>'+rich(L(s[k]))+'</p></div>'; };
    var a=two?[v('legend')+v('history')]:[v('legend'),v('history')]; s.places.forEach(function(p){ a.push('<div id="basis">'+basis(p.id)+'</div>'); });
    a.forEach(function(m){ t.className=two?'two':''; t.innerHTML=m; h=Math.max(h,t.scrollHeight); }); }); at=keep; pick=kp; t.remove();
  var cap=two?innerHeight-408:Math.round(innerHeight*.33); root.style.setProperty('--th',Math.min(h+2,Math.max(90,cap))+'px'); }

/* ── 지도 ── */
function marks(){ var here={},p=[]; sc().places.forEach(function(k){ here[k.id]=1; }); for(var i=0;i<=at;i++) sc(i).places.forEach(function(k){ if(!here[k.id]&&!p.some(function(q){ return q.id===k.id; })) p.push({id:k.id,ll:place(k.id).ll,tie:k.tie,here:false}); });
  sc().places.forEach(function(k){ p.push({id:k.id,ll:place(k.id).ll,tie:k.tie,here:true}); }); M.points(p,two?'both':view); }
function pills(){ var s=sc(); $('#pills').innerHTML=s.places.map(function(k){ return '<button type="button" class="pill'+(k.tie==='estimated'?' est':'')+'" data-p="'+k.id+'" aria-pressed="'+(pick===k.id)+'">'+w.USAN_MYTH_ICON(s.icon,{size:20})+'<span>'+esc(L(place(k.id).name))+'</span>'+(k.tie==='estimated'?'<i>'+esc(T('est'))+'</i>':'')+'</button>'; }).join(''); seat(); }
/* 지명표 자리: 점 둘레의 후보 자리 가운데 서로, 다른 점, 화면 끝과 겹치지 않고 가장 가까운 곳 */
function seat(){ var b=all('.pill'); seats=[]; if(!b.length) return; var P=b.map(function(e){ return {e:e,w:e.offsetWidth,h:e.offsetHeight,p:M.xy(place(e.dataset.p).ll)}; }),R=[];
  function hit(a,c){ return Math.max(0,Math.min(a[2],c[2])-Math.max(a[0],c[0]))*Math.max(0,Math.min(a[3],c[3])-Math.max(a[1],c[1])); }
  P.slice().sort(function(a,c){ return a.p[1]-c.p[1]; }).forEach(function(q){ var best=null;
    [14,30,50,74,100,130,164].forEach(function(r,ri){ for(var k=0;k<16;k++){ var an=k/16*2*Math.PI,ux=Math.sin(an),uy=-Math.cos(an),cx=q.p[0]+ux*(r+q.w/2*Math.abs(ux)),cy=q.p[1]+uy*(r+q.h/2),x=Math.max(free.x+6,Math.min(free.x+free.w-q.w-6,cx-q.w/2)),y=Math.max(free.y+4,Math.min(free.y+free.h-q.h-6,cy-q.h/2)),bx=[x-5,y-5,x+q.w+5,y+q.h+5],cost=r+(k===0?0:k===4||k===12?3:k===8?5:8);
        R.forEach(function(o){ cost+=hit(bx,o)*3; }); P.forEach(function(o){ cost+=hit(bx,[o.p[0]-9,o.p[1]-9,o.p[0]+9,o.p[1]+9])*(o===q?2:4); }); cost+=Math.hypot(x+q.w/2-cx,y+q.h/2-cy)*1.5; if(!best||cost<best.c) best={c:cost,x:x,y:y,b:bx}; } });
    R.push(best.b); q.dx=best.x-q.p[0]; q.dy=best.y-q.p[1]; seats.push(q); });
  put(); M.redraw(); }
function off(p){ return p[0]<free.x-4||p[0]>free.x+free.w+4||p[1]<free.y-4||p[1]>free.y+free.h+4; }
function put(){ if(!M) return; var l=[]; seats.forEach(function(q){ var p=M.xy(place(q.e.dataset.p).ll),x=p[0]+q.dx,y=p[1]+q.dy,o=off(p); q.e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'; q.e.style.visibility=o?'hidden':'';
    if(!o){ var nx=Math.max(x+8,Math.min(x+q.w-8,p[0])),ny=Math.max(y+q.h/2-8,Math.min(y+q.h/2+8,p[1])); l.push({ll:place(q.e.dataset.p).ll,dx:nx-p[0],dy:ny-p[1]}); } }); M.links(l); }
function names(){ var f=getComputedStyle(root),n=[],fs={sea:f.getPropertyValue('--book'),land:f.getPropertyValue('--ui')}; ['land','sea'].forEach(function(k){ Object.keys(U[k]).forEach(function(id){ n.push({ll:U[k][id].ll,text:L(U[k][id].name),sea:k==='sea',font:fs[k],sp:/^(ko|en)$/.test(root.lang)?1.5:2.5,
    hide:function(b){ if(b[0]<free.x+2||b[2]>free.x+free.w-2||b[1]<free.y+2||b[3]>free.y+free.h-2) return true; if(M.moving) return false; return all('.pill').some(function(e){ if(e.style.visibility) return false; var r=e.getBoundingClientRect(); return r.left<b[2]&&r.right>b[0]&&r.top<b[3]&&r.bottom>b[1]; })||sc().places.some(function(q){ var p=M.xy(place(q.id).ll); return p[0]>b[0]-10&&p[0]<b[2]+10&&p[1]>b[1]-10&&p[1]<b[3]+10; }); }}); }); }); M.names(n); }
function aim(now){ var s=sc(),p=pick?[place(pick).ll]:s.places.map(function(k){ return place(k.id).ll; }); var one=p.length===1; M.fit(p,free,[Math.min(110,free.w*.24),Math.min(74,free.h*.22)],pick?190:one?120:170,now); }

/* ── 장면 ── */
function open(i,o){ o=o||{}; at=Math.max(0,Math.min(A.scenes.length-1,i)); pick=null; if(!o.keep) view='legend'; if(o.view) view=o.view; seats=[]; M.links([]); card(); when(); bar(); marks(); pills(); aim(o.now); if(!M.moving) seat(); url(); dwell(); }
function look(v){ view=v; pick=null; card(); marks(); mark(); bar(); url(); dwell(); }
function choose(id){ var was=pick; pick=pick===id?null:id; stop(); card(); mark(); bar(); if(pick||was) aim(); }
function mark(){ all('.pill').forEach(function(e){ e.setAttribute('aria-pressed',pick===e.dataset.p); }); }
function url(){ if(CLEAN) return; var u=new URL(location.href); u.searchParams.set('scene',at+1); u.searchParams.set('lang',root.lang); if(view==='history'&&!two) u.searchParams.set('view','history'); else u.searchParams.delete('view'); try{ history.replaceState(history.state,'',u); }catch(e){} }
/* 재생: 전설 → 역사 → 다음 장면. 글을 읽을 시간만큼 머문다 */
function dwell(){ clearTimeout(timer); if(!playing) return; var s=sc(),k={ko:.14,en:.062,ja:.13,'zh-TW':.19,'zh-CN':.19}[root.lang],n=two?L(s.legend).length+L(s.history).length:L(s[view]).length;
  timer=setTimeout(function(){ if(!two&&view==='legend') look('history'); else if(at<A.scenes.length-1) open(at+1); else stop(); },3000+n*k*1000); }
function play(){ playing=true; if(at===A.scenes.length-1&&(two||view==='history')){ open(0); bar(); return; }   /* 끝에서 누르면 처음부터 */ if(pick){ pick=null; card(); mark(); aim(); } dwell(); bar(); } function stop(){ playing=false; clearTimeout(timer); bar(); }

/* ── 출처 ── */
function sources(on){ var x=$('#src'); if(on){ var s=sc(),ids=[].concat(s.src.legend,s.src.history); s.places.forEach(function(p){ ids=ids.concat(p.src); }); ids=ids.filter(function(k,i){ return ids.indexOf(k)===i; });
    $('#srcT').textContent=T('sources')+' · '+L(s.title); $('#srcX').setAttribute('aria-label',T('close'));
    $('#srcL').innerHTML=[['text','sText'],['site','sSite'],['study','sStudy']].map(function(g){ var a=ids.filter(function(k){ return A.sources[k].kind===g[0]; }); return a.length?'<h3>'+esc(T(g[1]))+'</h3><ul>'+a.map(function(k){ var q=A.sources[k],t=esc(q.title)+(q.date?' <small>'+esc(q.date)+'</small>':''); return '<li lang="en">'+(q.url?'<a href="'+esc(q.url)+'" target="_blank" rel="noopener noreferrer">'+t+'</a>':t)+'</li>'; }).join('')+'</ul>':''; }).join('')+'<p>'+esc(T('sMap'))+'</p>'; $('#srcIn').scrollTop=0; }
  x.hidden=!on; (on?$('#srcX'):$('#bSrc')).focus({preventScroll:true}); }

/* ── ⚙ ── */
var box=d.createElement('div'); box.className='ma-set';
function panel(){ box.innerHTML='<div class="row"><span>'+esc(T('lang'))+'</span><div class="seg">'+LANGS.map(function(l){ return '<button type="button" lang="'+l[0]+'" data-lang="'+l[0]+'" aria-pressed="'+(root.lang===l[0])+'">'+l[1]+'</button>'; }).join('')+'</div></div><div class="row"><span>'+esc(T('size'))+'</span><div class="seg"><button type="button" data-size="-1" aria-label="−">−</button><button type="button" data-size="0">'+S.size+'%</button><button type="button" data-size="1" aria-label="+">+</button></div></div><div class="row"><div><b>'+esc(T('how'))+'</b><p>'+esc(T('howT'))+'</p></div></div>'; root.style.setProperty('--tz',S.size/100); }
box.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; if(b.dataset.lang) lang(b.dataset.lang); else { S.size=b.dataset.size==='0'?100:Math.max(90,Math.min(150,S.size+10*b.dataset.size)); save(); panel(); layout(true); } });
function lang(l){ root.lang=l; if(!CLEAN) try{ localStorage.setItem('usan_lang',l); }catch(e){} head(); panel(); when(); bar(); url(); layout(true); }

/* ── 자리 ── */
var was='';
function layout(force){ if(!A) return; var W=innerWidth,H=innerHeight,k=W+'x'+H,low=H<=520&&W>H,side=W>=900||low; if(!force&&k===was) return; was=k; two=W>=900&&H>=640; if(!CLEAN) room(); card();
  var p=$('#panel').getBoundingClientRect(),t=$('#top').getBoundingClientRect(); free=CLEAN?{x:0,y:0,w:W,h:H-46}:side?{x:p.right,y:low?8:52,w:W-p.right,h:H-(low?8:52)-44}:{x:0,y:54,w:W,h:p.top-54};
  M.open(CLEAN?null:side?{x:p.right-1,y:0,w:W-p.right+1,h:H}:{x:0,y:0,w:W,h:p.top+1}); M.size(W,H,Math.min(w.devicePixelRatio||1,1.5)); marks(); pills(); names(); aim(true); seat(); M.redraw(); }
var rt=0; w.addEventListener('resize',function(){ clearTimeout(rt); rt=setTimeout(layout,90); });

$('#tabs').onclick=function(e){ var b=e.target.closest('button'); if(b){ stop(); look(b.dataset.v); } };
$('#pills').onclick=function(e){ var b=e.target.closest('.pill'); if(b) choose(b.dataset.p); };
$('#basis').onclick=function(e){ if(e.target.closest('.bk')) choose(pick); };
$('#bPrev').onclick=function(){ open(at-1); }; $('#bNext').onclick=function(){ open(at+1); }; $('#bPlay').onclick=function(){ playing?stop():play(); }; $('#bHome').onclick=function(){ if(pick){ pick=null; card(); mark(); } aim(); }; $('#bSrc').onclick=function(){ stop(); sources(true); };
$('#srcX').onclick=function(){ sources(false); }; $('#src').addEventListener('click',function(e){ if(e.target===this) sources(false); });
d.addEventListener('keydown',function(e){ if(!$('#src').hidden){ if(e.key==='Escape') sources(false); return; } if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('.usn-gear,[role=dialog],input')) return; var onMap=e.target===$('#map');
  if(onMap&&/^Arrow/.test(e.key)){ e.preventDefault(); M.pan(e.key==='ArrowLeft'?60:e.key==='ArrowRight'?-60:0,e.key==='ArrowUp'?60:e.key==='ArrowDown'?-60:0); } else if(onMap&&(e.key==='+'||e.key==='=')) M.zoom(1.3); else if(onMap&&e.key==='-') M.zoom(1/1.3);
  else if(e.key==='ArrowRight'&&at<A.scenes.length-1) open(at+1); else if(e.key==='ArrowLeft'&&at>0) open(at-1); else if(e.key===' '&&e.target.tagName!=='BUTTON'){ e.preventDefault(); playing?stop():play(); } else if(e.key==='Escape'&&pick) choose(pick); });
d.addEventListener('visibilitychange',function(){ if(d.hidden&&A) stop(); });
calm.addEventListener&&calm.addEventListener('change',function(){ M.still(calm.matches); });

/* ── 시작 ── */
function json(f){ return fetch('data/'+f+V).then(function(r){ if(!r.ok) throw new Error(f); return r.json(); }); }
function pic(u){ return new Promise(function(ok){ var i=new Image(); i.onload=function(){ ok(i); }; i.onerror=function(){ ok(null); }; i.src=u; }); }
Promise.all([json('arthur.json'),json('ui.json'),json('geo.json'),pic('data/relief.webp'+V)]).then(function(r){ A=r[0]; U=r[1];
  M=w.MYTH_MAP($('#map'),{still:calm.matches,onmove:put,onrest:seat,ontouch:function(){ if(playing) stop(); }}); M.load(r[2],r[3]);
  if(!CLEAN){ gear=w.USN_GEAR({host:$('#stage'),panel:box,find:true,outside:true}); gear.show(); }
  if(w.UsanLogoLive) w.UsanLogoLive.mount($('.usn-umb'),{bare:true,once:'myth-arthur'}); $('.usn-wm').style.fontSize='12px';
  var n=parseInt(Q.get('scene'),10); at=n>=1&&n<=A.scenes.length?n-1:0; head(); panel(); when(); bar(); layout(true); open(at,{now:true,view:view});
  (d.fonts&&d.fonts.ready?d.fonts.ready:Promise.resolve()).then(function(){ layout(true); root.classList.add('ready'); });
}).catch(function(e){ var m=d.createElement('p'); m.id='msg'; m.textContent=U?T('fail'):{ko:'자료를 불러오지 못했습니다. 새로 고쳐 주세요.',en:'The data could not be loaded. Please reload the page.',ja:'データを読み込めませんでした。ページを再読み込みしてください。','zh-TW':'無法載入資料，請重新整理頁面。','zh-CN':'无法加载资料，请刷新页面。'}[root.lang]; $('#stage').appendChild(m); console.error(e); });
w.ARTHUR={get state(){ return {at:at,view:view,pick:pick,playing:playing,two:two,free:free}; },get map(){ return M; },open:open,look:look,choose:choose,lang:lang,data:function(){ return A; }};
})(window,document);
