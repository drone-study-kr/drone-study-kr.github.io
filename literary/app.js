/* 문학 지도 화면 v0.1 — 책·장면·언어·밤의 서재. 3D 는 engine.js, 글은 data/*.json 에만 있다
   스포일러: 아직 열지 않은 장면의 제목·장소·인물은 화면(숨은 요소와 읽어 주기 글 포함)에 넣지 않는다. 눈금은 점으로만 둔다 */
(function(w,d){
'use strict';
var $=function(s){ return d.querySelector(s); }, root=d.documentElement, Q=new URLSearchParams(location.search), CLEAN=Q.get('clean')==='1', V='?v=3';
var LANGS=[['ko','한국어'],['en','English'],['ja','日本語'],['zh-TW','繁體'],['zh-CN','简体']], KEY='literary_atlas_v1';
var UI={},IDS=[],BOOKS={},bk=null,E=null,at=0,max=0,view=null,ask=0,playing=false,playT=0,night=false,sleepAt=0,asleep=false,idleT=0,gear=null,note=null;
var S={book:'odyssey',read:{},bright:30,timer:30,onward:false,auto:true,size:100,mute:false}; try{ Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
S.bright=Math.min(40,Math.max(25,+S.bright||30)); function save(){ if(CLEAN) return; try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
var calm=w.matchMedia('(prefers-reduced-motion:reduce)');
function L(o){ return o?o[root.lang]||o.ko:''; }
function T(k,v){ var s=L(UI[k]); for(var q in v||{}) s=s.replace('{'+q+'}',v[q]); return s; }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

/* 라벨 3종의 그림: 꽂힌 핀 · 끊긴 고리 · 떠 있는 섬. 색을 못 가려도 모양과 글로 구별된다 */
var G={real:'<circle cx="8" cy="5" r="3.4" fill="currentColor" stroke="none"/><path d="M8 8v6.4"/>',inferred:'<circle cx="8" cy="8" r="5.6" stroke-dasharray="3.6 2.3"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/>',imagined:'<path d="M2.4 6.2h11.2c-.8 3-3 5-5.6 5s-4.8-2-5.6-5Z" fill="currentColor" stroke="none"/><path d="M4 14.4h.01M8 14.4h.01M12 14.4h.01" stroke-width="2"/><path d="M8 2v2.4"/>'};
function glyph(t){ return '<svg class="g t-'+t+'" viewBox="0 0 16 16" aria-hidden="true">'+G[t]+'</svg>'; }
var IC={prev:'<path d="M18 6 9 12l9 6V6ZM6 6v12"/>',next:'<path d="m6 6 9 6-9 6V6ZM18 6v12"/>',play:'<path d="m8 5 11 7-11 7V5Z"/>',pause:'<path d="M8 5h2.6v14H8zM13.600 5h2.600v14h-2.600z"/>',on:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',off:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4ZM16 9.500l5 5M21 9.500l-5 5"/>',moon:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>'};
function ic(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>'; }
var TONE=['#E8B45A','#8FC1B5','#D98E73','#A9B4E8','#C7C98A','#D59BB8','#9CC4DC','#CDB49A'];
function tone(id){ return TONE[Object.keys(bk.cast).indexOf(id)%TONE.length]; }
function face(id){ return '<i style="--c:'+tone(id)+'">'+esc(L(bk.cast[id].mark))+'</i>'; }

/* ── 배경 소리: 녹음 파일 하나를 되풀이한다. 크기는 언제나 천천히 오르내린다 ── */
var A={ctx:null,g:null,src:null,id:'',buf:{},on:false};
function level(){ return !A.on?0:asleep?0:night?.5:.8; }
function ramp(sec){ if(A.ctx) { var t=A.ctx.currentTime; A.g.gain.cancelScheduledValues(t); A.g.gain.setValueAtTime(A.g.gain.value,t); A.g.gain.linearRampToValueAtTime(level(),t+sec); } }
function sound(on,sec){ A.on=on; if(on){ if(!A.ctx){ A.ctx=new (w.AudioContext||w.webkitAudioContext)(); A.g=A.ctx.createGain(); A.g.gain.value=0; A.g.connect(A.ctx.destination); A.ctx.onstatechange=bar; } A.ctx.resume(); tune(); } ramp(sec||(on?5:1.2)); if(!on&&A.ctx) setTimeout(function(){ if(!A.on) A.ctx.suspend(); },1400); bar(); }
function tune(){ var id=bk.ambience; if(!A.ctx||A.id===id) return; A.id=id; (A.buf[id]?Promise.resolve(A.buf[id]):fetch('audio/'+id+'.mp3'+V).then(function(r){ return r.arrayBuffer(); }).then(function(b){ return A.ctx.decodeAudioData(b); })).then(function(b){ A.buf[id]=b; if(A.id!==id) return;
  var t=A.ctx.currentTime,o=A.src,s=A.ctx.createBufferSource(),g=A.ctx.createGain(); s.buffer=b; s.loop=true; s.loopStart=.5; s.loopEnd=40.5; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(1,t+4); s.connect(g); g.connect(A.g); s.start(0,.5); A.src={s:s,g:g}; if(o){ o.g.gain.setValueAtTime(o.g.gain.value,t); o.g.gain.linearRampToValueAtTime(0,t+4); o.s.stop(t+4.2); } bar(); }).catch(function(){ A.id=''; A.on=false; bar(); }); }
function heard(){ return A.on&&!!A.ctx&&A.ctx.state==='running'; }

/* ── 그리기 ── */
function sc(i){ return bk.scenes[i==null?at:i]; }
function labels(){ E.stamp++; var where={}; for(var i=0;i<=at;i++) sc(i).cast.forEach(function(c){ where[c]=sc(i).place; });
  d.querySelectorAll('.la-l').forEach(function(e){ var id=e.dataset.place,p=bk.places[id]; if(!p) return; var who=Object.keys(where).filter(function(c){ return where[c]===id; }); e.innerHTML=glyph(p.tier)+'<span>'+esc(L(p.name))+'</span>'+(who.length?'<span class="who">'+who.slice(0,5).map(face).join('')+'</span>':''); e.setAttribute('aria-label',L(p.name)+', '+T(p.tier)+(who.length?', '+who.map(function(c){ return L(bk.cast[c].name); }).join(', '):'')); }); }
function opened(){ var o={}; for(var i=0;i<=at;i++) [sc(i).place].concat(sc(i).also).forEach(function(p){ o[p]=1; }); return Object.keys(o); }
function legend(){ var n={real:0,inferred:0,imagined:0}; opened().forEach(function(p){ n[bk.places[p].tier]++; }); for(var i=0;i<=at;i++) sc(i).path.forEach(function(g){ n[g.tier]++; });   /* 연 장소와 길을 함께 센다 */ $('#tiers').innerHTML=Object.keys(n).map(function(t){ return '<button type="button" data-tier="'+t+'" aria-pressed="'+(view==='tier:'+t)+'">'+glyph(t)+'<span>'+esc(T(t))+'</span><b>'+n[t]+'</b></button>'; }).join(''); }
function card(){
  var s=sc(),seen={},i; for(i=0;i<at;i++) sc(i).cast.forEach(function(c){ seen[c]=1; }); var ids=[s.place].concat(s.also);
  $('#chips').innerHTML=ids.map(function(p){ return '<button type="button" data-place="'+p+'" aria-pressed="'+(view==='place:'+p)+'">'+glyph(bk.places[p].tier)+esc(L(bk.places[p].name))+'</button>'; }).join('')+s.cast.map(function(c){ return '<span class="tok'+(seen[c]?'':' new')+'">'+face(c)+esc(L(bk.cast[c].name))+'</span>'; }).join('');
  $('#ttl').textContent=L(s.title); var x=$('#txt'),h;
  if(ask) h='<p>'+esc(T('jump',{n:ask}))+'</p><div class="ask"><button type="button" data-do="all">'+esc(T('jumpY',{n:ask}))+'</button><button type="button" data-do="one">'+esc(T('jumpN'))+'</button></div>';
  else if(view){ var v=view.split(':'),t=v[0]==='tier'?v[1]:bk.places[v[1]].tier; h='<p class="lab">'+glyph(t)+esc(v[0]==='tier'?T(t):L(bk.places[v[1]].name)+' · '+T(t))+'<button type="button" class="back" data-do="back" aria-label="'+esc(T('story'))+'" title="'+esc(T('story'))+'">×</button></p><p>'+esc(v[0]==='tier'?T(t+'_d'):L(bk.places[v[1]].basis))+'</p>'; }
  else h='<p>'+esc(L(s.text))+'</p>';
  x.innerHTML=h; x.scrollTop=0;
}
function rail(){ var n=bk.scenes.length,s=sc(),e=$('#sl'); e.max=n; e.value=ask||at+1; e.setAttribute('aria-label',T('slider')); e.setAttribute('aria-valuetext',T('count',{n:at+1,t:n})); $('#num').textContent=(at+1)+' / '+n; $('#ref').textContent=L(s.ref)+' · '+L(s.clock);
  var h=''; for(var i=0;i<n;i++) h+='<u class="'+(i<=at?'on':i<=max?'seen':'')+'" style="left:'+(i/(n-1)*100)+'%"></u>'; $('#ticks').innerHTML=h; $('#ticks').style.setProperty('--v',at/(n-1)*100+'%'); }
function btn(id,k,name,dis){ var b=$(id); if(b.dataset.k!==k){ b.innerHTML=ic(k)+(id==='#bNight'?'<span></span>':''); b.dataset.k=k; } if(id==='#bNight') b.lastChild.textContent=name; else b.title=name; b.setAttribute('aria-label',name); b.disabled=!!dis; }
function bar(){ if(!bk) return; var n=bk.scenes.length; btn('#bSnd',heard()?'on':'off',T(heard()?'mute':'snd')); btn('#bPrev','prev',T('prev'),at===0); btn('#bPlay',playing?'pause':'play',T(playing?'pause':'play'),at===n-1&&!playing); btn('#bNext','next',T('next'),at===n-1); btn('#bNight',night?'sun':'moon',T(night?'day':'night')); $('#bNight').setAttribute('aria-pressed',night); }
function head(){ $('#bkT').textContent=L(bk.title); $('#bkA').textContent=L(bk.author); $('#book').setAttribute('aria-label',L(bk.title)+', '+T('books')); d.title=L(bk.title)+' · '+T('atlas'); $('meta[name=description]').content=T('desc'); $('#gl').setAttribute('aria-label',T('desc')); }
function all(){ head(); legend(); card(); rail(); bar(); labels(); panel(); if(night) caption(true); layout(); if(note) setTimeout(function(){ note.place(!night); },150); }
function url(){ if(CLEAN) return; var u=new URL(location.href); u.searchParams.set('book',bk.id); u.searchParams.set('scene',at+1); u.searchParams.set('lang',root.lang); try{ history.replaceState(history.state,'',u); }catch(e){} }

/* ── 장면 열기. 한 번에 하나씩. 더 멀리 건너뛰면 먼저 묻는다 ── */
function open(i,o){ i=Math.max(0,Math.min(bk.scenes.length-1,i)); ask=0; view=null; at=i; if(i>max) max=i; S.read[bk.id]={at:at,max:max}; S.book=bk.id; save(); if(E) E.scene(i,o); legend(); card(); rail(); bar(); labels(); url(); dwell(); }
function want(i){ if(i>max+1){ ask=i+1; view=null; stop(); card(); rail(); } else if(i!==at||ask) open(i); }
function dwell(){ clearTimeout(playT); if(!playing||night) return; if(at>=bk.scenes.length-1){ playT=setTimeout(stop,9000); return; } var k={ko:.13,en:.062,ja:.12,'zh-TW':.19,'zh-CN':.19}[root.lang]; playT=setTimeout(function(){ open(at+1); },4500+L(sc().text).length*k*1000); }
function play(){ playing=true; if(!S.mute&&!heard()) sound(true); dwell(); bar(); } function stop(){ playing=false; clearTimeout(playT); bar(); }

/* ── 밤의 서재 ── */
var capI=0,capT=0,capK=-1,capEnd=false,capWait=90;   /* capWait: 글이 흐르지 않을 때(잠듦, 글 없음) 그래도 떠나는 시간(초) */
/* 밤에 읽는 글: 제목 → 내레이션 → 감상 포인트. 내레이션이 없는 책은 줄거리를 읽는다 */
function cut(o){ return L(o).match(/[^.。!?！？]+[.。!?！？]+[”"」]?\s*/g)||[L(o)]; }
function lines(k){ var s=sc(k); return [L(s.title)].concat(cut(s.narr||s.text),s.point?cut(s.point).map(function(x,i){ return i?x:T('point')+' · '+x; }):[]); }
function caption(now){ clearTimeout(capT); if(!night||asleep) return; var e=$('#cap'),k=E?E.nightAt().k:at; if(k!==capK){ capK=k; capI=0; capEnd=false; } var a=lines(k); if(now) e.textContent=a[capI%a.length]; else{ e.classList.remove('on'); }
  capT=setTimeout(function(){ if(!now){ var b=lines(E?E.nightAt().k:at); e.textContent=b[capI%b.length]; } e.classList.add('on'); capT=setTimeout(function(){ capI=(capI+1)%(a.length+1); if(capI===a.length){ capEnd=true; e.classList.remove('on'); capT=setTimeout(function(){ capI=0; caption(); },14000); } else caption(); },15000); },now?60:4300); }
function dark(){ $('#dim').style.opacity=night?(asleep?.97:1-S.bright/100):0; }
function setNight(on){
  if(night===on) return; night=on; asleep=false; root.classList.toggle('night',on); root.classList.remove('asleep','idle'); $('#dim').style.transitionDuration=on?'6s':'2.5s'; stop(); ask=0; view=null;
  if(E) E.night(on); dark(); sleepAt=on&&S.timer?performance.now()+S.timer*6e4:0; if(on){ capK=-1; if(!S.mute&&!heard()) sound(true,10); else ramp(8); caption(); } else { clearTimeout(capT); $('#cap').classList.remove('on'); ramp(4); card(); rail(); }
  bar(); panel(); layout(); wake();
}
function wake(){ root.classList.remove('idle'); clearTimeout(idleT); if(night) idleT=setTimeout(function(){ root.classList.add('idle'); },5000); }
setInterval(function(){ if(night&&sleepAt&&!asleep&&performance.now()>sleepAt){ asleep=true; root.classList.add('asleep'); $('#dim').style.transitionDuration='60s'; dark(); ramp(60); setTimeout(function(){ if(asleep&&E){ E.paused=true; if(A.ctx) A.ctx.suspend(); } },62000); } },1000);
function rouse(){ if(!asleep) return; asleep=false; root.classList.remove('asleep'); if(E) E.paused=false; if(A.on) A.ctx.resume(); sleepAt=S.timer?performance.now()+S.timer*6e4:0; $('#dim').style.transitionDuration='6s'; dark(); ramp(10); caption(); }

/* ── ⚙ ── */
var box=d.createElement('div'); box.className='la-set';
function sw(k,on){ return '<button type="button" class="sw" role="switch" aria-checked="'+on+'" aria-pressed="'+on+'" data-sw="'+k+'" aria-label="'+esc(T(k))+'">'+(on?'●':'○')+'</button>'; }
function panel(){ if(!bk) return; var y=box.scrollTop; box.innerHTML='<div class="row"><span>'+T('lang')+'</span><div class="seg">'+LANGS.map(function(l){ return '<button type="button" lang="'+l[0]+'" data-lang="'+l[0]+'" aria-pressed="'+(root.lang===l[0])+'">'+l[1]+'</button>'; }).join('')+'</div></div>'+
  '<div class="row"><span>'+T('bright')+' <b id="brV">'+S.bright+'%</b></span><input type="range" min="25" max="40" step="1" value="'+S.bright+'" data-r="bright" aria-label="'+T('bright')+'"></div>'+
  '<div class="row"><span>'+T('timer')+'</span><div class="seg">'+[0,15,30,60].map(function(m){ return '<button type="button" data-timer="'+m+'" aria-pressed="'+(S.timer===m)+'">'+(m?T('min',{n:m}):T('tOff'))+'</button>'; }).join('')+'</div></div>'+
  '<div class="row"><span>'+T('onward')+'</span>'+sw('onward',S.onward)+'<small>'+T('onwardN')+'</small></div>'+
  '<div class="row"><span>'+T('auto')+'</span>'+sw('auto',S.auto)+'</div>'+
  '<div class="row"><span>'+T('size')+'</span><div class="seg"><button type="button" data-size="-1" aria-label="−">−</button><button type="button" data-size="0">'+S.size+'%</button><button type="button" data-size="1" aria-label="+">+</button></div></div>'+
  '<div class="row"><span>'+T('voice')+'</span><span>'+T('soon')+'</span></div>'+
  '<button type="button" class="wide" data-do="home">'+T('home')+'</button><button type="button" class="wide" data-do="again">'+T('again')+'</button><small>'+T('credit')+'</small>'; box.scrollTop=y; root.style.setProperty('--tz',S.size/100); }
box.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; var x=b.dataset;
  if(x.lang){ root.lang=x.lang; try{ localStorage.setItem('usan_lang',x.lang); }catch(z){} all(); url(); }
  else if(x.timer){ S.timer=+x.timer; sleepAt=night&&S.timer?performance.now()+S.timer*6e4:0; panel(); }
  else if(x.sw){ S[x.sw]=!S[x.sw]; if(x.sw==='auto'&&E) E.lock(!S.auto); panel(); }
  else if(x.size){ S.size=x.size==='0'?100:Math.max(90,Math.min(150,S.size+10*x.size)); panel(); }
  else if(x.do==='home'&&E){ E.home(); } else if(x.do==='again'){ stop(); max=0; open(0,{instant:true}); } save(); });
box.addEventListener('input',function(e){ if(e.target.dataset.r==='bright'){ S.bright=+e.target.value; $('#brV').textContent=S.bright+'%'; $('#dim').style.transitionDuration='.6s'; dark(); save(); } });

/* ── 책 ── */
function shelf(on){ var s=$('#shelf'); if(on){ $('#shelfT').textContent=T('books'); $('#shelfX').setAttribute('aria-label',T('close')); s.setAttribute('aria-label',T('books')); $('#shelfL').innerHTML=IDS.map(function(id){ var b=BOOKS[id],k=w.LA.LOOK[id],r=S.read[id]; return '<button type="button" data-book="'+id+'" aria-current="'+(id===bk.id)+'"><i class="sp" style="--a:'+k.deep+';--b:'+k.high+';--m:'+k.shoal+'"></i><span><strong>'+esc(L(b.title))+'</strong><span>'+esc(L(b.author)+' · '+L(b.about))+'</span></span><em>'+(r?r.max+1:0)+' / '+b.scenes.length+'</em><span class="nt">'+esc(L(b.note))+'</span></button>'; }).join(''); } s.hidden=!on; if(on) $('#shelfX').focus({preventScroll:true}); else $('#book').focus({preventScroll:true}); }
function msg(k){ var m=$('#msg'); if(!k){ if(m) m.remove(); return; } if(!m){ m=d.createElement('p'); m.id='msg'; $('#stage').appendChild(m); } m.textContent=T(k); }
function read(id,o){ o=o||{}; stop(); bk=BOOKS[id]; var r=S.read[id]||{at:0,max:0}; max=Math.min(r.max,bk.scenes.length-1); var go=Math.min(r.at,max),far=0; if(o.scene!=null){ var q=Math.max(0,Math.min(bk.scenes.length-1,o.scene)); if(CLEAN||q<=max+1) go=q; else far=q; }
  var k=w.LA.LOOK[id]; root.style.setProperty('--sky',k.sky); root.style.setProperty('--sky2',k.mist2); $('meta[name=theme-color]').content=k.sky; at=go; head(); if(A.on) tune();
  var p=E?E.load(bk,'data/').then(function(){ E.lock(!S.auto); layout(); }):Promise.resolve(); return p.then(function(){ msg(E?null:'nogl'); open(go,{instant:!!o.instant}); if(far) want(far); panel(); if(night&&E){ capK=-1; caption(); } }).catch(function(e){ msg('fail'); throw e; }); }

/* ── 자리: 머리글과 아래 판(넓은 화면은 왼쪽 판)을 뺀 빈 곳에 지도를 맞춘다 ── */
var slowed=0;
function layout(){ if(!bk) return; var W=innerWidth,H=innerHeight,p=$('#panel').getBoundingClientRect(),t=$('header.top').getBoundingClientRect(),side=(W>=900||H<=520&&W>H),f;
  if(CLEAN) f={x:0,y:0,w:W,h:H-44}; else if(night) f={x:0,y:t.bottom,w:W,h:Math.max(120,H-t.bottom-210)}; else if(side) f={x:p.right-6,y:48,w:W-p.right-8,h:H-48-46}; else f={x:0,y:t.bottom+30,w:W,h:Math.max(120,p.top+14-t.bottom-30)};
  if(note) setTimeout(function(){ note.place(!night); },150);
  if(E){ E.size(W,H,Math.min(w.devicePixelRatio||1,slowed?1:1.5)); E.free(f); } if(note) note.place(!night); }
var rT=0; w.addEventListener('resize',function(){ clearTimeout(rT); rT=setTimeout(layout,80); });

/* ── 손과 자판 ── */
$('#book').onclick=function(){ shelf(true); }; $('#shelfX').onclick=function(){ shelf(false); };
$('#shelf').addEventListener('click',function(e){ if(e.target===this){ shelf(false); return; } var b=e.target.closest('[data-book]'); if(b){ shelf(false); if(b.dataset.book!==bk.id) read(b.dataset.book); } });
function pick(v){ ask=0; view=view===v?null:v; legend(); card(); rail(); }
$('#tiers').addEventListener('click',function(e){ var b=e.target.closest('button'); if(b) pick('tier:'+b.dataset.tier); });
$('#chips').addEventListener('click',function(e){ var b=e.target.closest('button'); if(b) pick('place:'+b.dataset.place); });
$('#labels').addEventListener('click',function(e){ var b=e.target.closest('.la-l'); if(b&&!night) pick('place:'+b.dataset.place); });
$('#txt').addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; var k=b.dataset.do; if(k==='back') pick(view); else if(k==='all') open(ask-1); else if(k==='one') open(max+1); });
$('#sl').addEventListener('input',function(){ stop(); want(+this.value-1); });
$('#bPrev').onclick=function(){ open(at-1); }; $('#bNext').onclick=function(){ open(at+1); }; $('#bPlay').onclick=function(){ playing?stop():play(); };
$('#bSnd').onclick=function(){ var on=!heard(); S.mute=!on; save(); sound(on); }; $('#bNight').onclick=function(){ setNight(!night); };
d.addEventListener('pointerdown',function(){ rouse(); wake(); },{passive:true,capture:true});
d.addEventListener('keydown',function(e){ rouse(); wake(); if(!$('#shelf').hidden){ if(e.key==='Escape') shelf(false); return; } if(e.target.closest&&e.target.closest('input,.usn-gear,[role=dialog]')||e.ctrlKey||e.metaKey||e.altKey) return;
  if(e.key==='ArrowRight'&&!night&&at<bk.scenes.length-1) open(at+1); else if(e.key==='ArrowLeft'&&!night&&at>0) open(at-1); else if(e.key===' '&&!night&&e.target.tagName!=='BUTTON'){ e.preventDefault(); playing?stop():play(); } else if(e.key==='Escape'&&night) setNight(false); });
d.addEventListener('visibilitychange',function(){ if(d.hidden){ stop(); if(A.on){ A.on=false; if(A.ctx){ A.g.gain.value=0; A.ctx.suspend(); } bar(); } if(E) E.stop(); } else if(E) E.start(); });
calm.addEventListener&&calm.addEventListener('change',function(){ if(E) E.still(calm.matches); });

/* ── 시작 ── */
function json(f){ return fetch('data/'+f+V).then(function(r){ if(!r.ok) throw new Error(f); return r.json(); }); }
Promise.all([json('ui.json'),json('index.json')]).then(function(a){ UI=a[0]; IDS=a[1].books; return Promise.all(IDS.map(function(id){ return json(id+'.json'); })); }).then(function(b){
  b.forEach(function(x){ BOOKS[x.id]=x; });
  try{ E=w.LA.create($('#gl'),$('#labels'),{dpr:Math.min(w.devicePixelRatio||1,1.5),still:calm.matches}); }catch(e){ E=null; }
  if(E){ E.onslow=function(){ if(!slowed){ slowed=1; layout(); } };
    E.onopen=function(){ labels(); };
    /* 밤의 여행: 읽은 장면을 차례로 돌고, 끝나면 처음으로. '새 장면도 열기'를 켠 때만 더 나아간다 */
    E.onnight=function(N){ if(N.hold<(capEnd?6:capWait)) return;   /* 글을 다 읽은 뒤에 떠난다 */ if(N.k<at) E.nightGo(N.k+1); else if(S.onward&&at<bk.scenes.length-1) open(at+1); else if(at>0) E.nightGo(0); else N.hold=0; capK=-1; caption(); }; }
  if(!CLEAN){ gear=w.USN_GEAR({host:$('#stage'),panel:box,find:true,outside:true}); gear.show(); if(w.USN_NOTE){ note=w.USN_NOTE($('#stage')); note.el.style.transition='none'; } }
  if(w.UsanLogoLive) w.UsanLogoLive.mount($('.usn-umb'),{bare:true,once:'literary-atlas'}); $('.usn-wm').style.fontSize='12px';
  var id=Q.get('book'); id=BOOKS[id]?id:BOOKS[S.book]?S.book:IDS[0]; var n=parseInt(Q.get('scene'),10);
  return read(id,{scene:n>0?n-1:null,instant:CLEAN}).then(function(){ layout(); if(E) E.start(); if(d.fonts&&d.fonts.ready) d.fonts.ready.then(function(){ if(E) E.stamp++; layout(); if(note) setTimeout(function(){ note.el.style.transition=''; },400); }); root.classList.add('ready'); });
}).catch(function(e){ if(UI.fail) msg('fail'); console.error(e); });
w.LITERARY={get engine(){ return E; },get state(){ return {book:bk&&bk.id,at:at,max:max,ask:ask,night:night,playing:playing,heard:heard()}; },gain:function(){ return A.g?A.g.gain.value:0; },open:function(i,o){ open(i,o); },read:read,night:setNight,lang:function(l){ root.lang=l; all(); },lines:lines,wait:function(x){ capWait=x; },S:S};
})(window,document);
