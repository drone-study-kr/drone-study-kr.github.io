/* 우산노트 3D 공용 5개국어 (2026-12-30)
   · <head> 에서 엔진보다 먼저 읽는다: <script src="assets/usannote-3d/lang.js" data-film="bible">
   · 언어: ?lang=ko|en|ja|zh-cn|zh-tw → 없으면 저장된 언어(usan_lang) → 한국어
   · 한국어는 대본을 건드리지 않는다. 다른 언어만 assets/i18n/3d/<film>.json 을 받아 대본의 한국어 글을 바꿔 준다.
   · data-live 를 켠 편(로마 제국)은 대본을 한국어 그대로 두고 글만 그때그때 찾아 준다(text). 바깥 5개국어 단추(live-lang.js)가 페이지를 다시 열지 않고 언어를 바꾼다
   · 대본의 좌표·시각·카메라 값은 바꾸지 않는다. 번역 파일을 못 받으면 원본 대본으로 재생한다. */
(function(){
'use strict';
var W=window, D=document, me=D.currentScript, FILM=me&&me.getAttribute('data-film')||'', LIVE=!!(me&&me.hasAttribute('data-live')), V='1.4';
var L=['ko','en','ja','zh-cn','zh-tw'], STORE={ko:'ko',en:'en',ja:'ja','zh-cn':'zh-CN','zh-tw':'zh-TW'}, HTML={ko:'ko',en:'en',ja:'ja','zh-cn':'zh-Hans','zh-tw':'zh-Hant'};
var MENU={ko:'한국어',en:'English',ja:'日本語','zh-cn':'简体中文','zh-tw':'繁體中文'};
/* [제목, 기간] */
var T={
 discovery:{},
 bible:{en:['The Bible in History','2000 BC — AD 100'],ja:['聖書の歴史','紀元前2000 — 西暦100'],'zh-cn':['圣经的历史','公元前2000 — 公元100'],'zh-tw':['聖經的歷史','西元前2000 — 西元100']},
 crusades:{en:['The Crusades','1095 — 1291'],ja:['十字軍','1095 — 1291'],'zh-cn':['十字军东征','1095 — 1291'],'zh-tw':['十字軍東征','1095 — 1291']},
 korea:{en:['5,000 Years of Korea','2333 BC — 1953'],ja:['韓国史5千年','紀元前2333 — 1953'],'zh-cn':['韩国史五千年','公元前2333 — 1953'],'zh-tw':['韓國史五千年','西元前2333 — 1953']},
 moneypower:{en:['Power Shifts of Money','600 BC — 2026'],ja:['お金の権力移動史','紀元前600 — 2026'],'zh-cn':['金钱权力转移史','公元前600 — 2026'],'zh-tw':['金錢權力轉移史','西元前600 — 2026']},
 worldciv:{en:['Four Great Civilizations','3500 BC — 500 BC'],ja:['世界四大文明','紀元前3500 — 紀元前500'],'zh-cn':['世界四大文明','公元前3500 — 公元前500'],'zh-tw':['世界四大文明','西元前3500 — 西元前500']},
 ww1:{en:['World War I','1914 — 1918'],ja:['第一次世界大戦','1914 — 1918'],'zh-cn':['第一次世界大战','1914 — 1918'],'zh-tw':['第一次世界大戰','1914 — 1918']},
 ww2:{en:['World War II','1939 — 1945'],ja:['第二次世界大戦','1939 — 1945'],'zh-cn':['第二次世界大战','1939 — 1945'],'zh-tw':['第二次世界大戰','1939 — 1945']},
 roman:{en:['The Roman Empire','509 BC — AD 1453'],ja:['ローマ帝国','紀元前509 — 西暦1453'],'zh-cn':['罗马帝国','公元前509 — 公元1453'],'zh-tw':['羅馬帝國','西元前509 — 西元1453']}
};
var BRAND={en:'Usan Note',ja:'ウサンノート','zh-cn':'雨伞笔记','zh-tw':'雨傘筆記'}, HOME={en:'Usan Note home',ja:'ウサンノート ホームへ','zh-cn':'雨伞笔记 首页','zh-tw':'雨傘筆記 首頁'};
var qs=new URLSearchParams(location.search), asked=(qs.get('lang')||'').toLowerCase(), cur=asked;
if(L.indexOf(cur)<0){ try{ cur=String(localStorage.getItem('usan_lang')||'ko').toLowerCase(); }catch(e){ cur='ko'; } if(L.indexOf(cur)<0) cur='ko'; }
/* 엔진은 주소의 lang 값을 읽는다 — 저장된 언어도 주소에 맞춰 둔다 */
if(asked!==cur&&!(cur==='ko'&&!asked)){ try{ var u0=new URL(location.href); if(cur==='ko') u0.searchParams.delete('lang'); else u0.searchParams.set('lang',cur); history.replaceState(history.state,'',u0.href); }catch(e){} }
D.documentElement.setAttribute('lang',HTML[cur]);
var CLEAN=/^(1|true|yes)$/i.test(qs.get('clean')||''), HAN=/[\uac00-\ud7a3]/, DICT={};
function key(s){ return s.replace(/\s+/g,' ').trim(); }
function t(s){ if(cur==='ko'||typeof s!=='string'||!HAN.test(s)) return s; var v=DICT[key(s)]; return v==null?s:v; }
function put(o){
  if(Array.isArray(o)){ for(var i=0;i<o.length;i++){ if(typeof o[i]==='string') o[i]=t(o[i]); else if(o[i]&&typeof o[i]==='object') put(o[i]); } return; }
  if(typeof o.ko==='string'&&HAN.test(o.ko)){ var c=STORE[cur], v=(cur==='en'&&typeof o.en==='string'&&o.en)?o.en:DICT[key(o.ko)]; if(v==null) v=(typeof o[c]==='string'&&o[c])||o.la||o.en||o.ko; o.ko=v; o[c]=v; o[cur]=v; }
  for(var k in o){ if(k==='i18n') continue; var x=o[k]; if(typeof x==='string') o[k]=t(x); else if(x&&typeof x==='object') put(x); }
}
/* 다섯 언어의 글을 한 번에 받아 둔다 */
var ALL=null, WAIT=null;
function need(){ return ALL?Promise.resolve(ALL):WAIT||(WAIT=fetch('assets/i18n/3d/'+FILM+'.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ return (ALL=j.langs); }).catch(function(e){ WAIT=null; throw e; })); }
function text(x,l){ /* put() 과 같은 차례로 고른다 */
  if(x==null) return ''; var M=ALL&&ALL[STORE[l]]||{}, v;
  if(typeof x==='string') return l==='ko'||!HAN.test(x)?x:(v=M[key(x)])==null?x:v;
  if(l!=='ko'&&typeof x.ko==='string'&&HAN.test(x.ko)){ v=(l==='en'&&typeof x.en==='string'&&x.en)?x.en:M[key(x.ko)]; if(v==null) v=(typeof x[STORE[l]]==='string'&&x[STORE[l]])||x.la||x.en||x.ko; return v; }
  return x[l]||x.ko||x.en||x[Object.keys(x)[0]]||'';
}
function load(tl){
  if(LIVE){ tl.lang='ko'; return cur==='ko'?Promise.resolve(tl):need().then(function(){ tl.lang=cur; return tl; },function(){ return tl; }); }
  if(cur==='ko'||FILM==='discovery'||(CLEAN&&!(W.__U3D_PAGE||{}).liveClean)) return Promise.resolve(tl);
  return fetch('assets/i18n/3d/'+FILM+'.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ DICT=j.langs[STORE[cur]]||{}; put(tl); tl.lang=cur; if(tl.source_lang) tl.source_lang=cur; return tl; }).catch(function(){ return tl; });
}
W.U3DLang={cur:cur,t:t,load:load,text:text,need:need,has:function(l){ return l==='ko'||!!ALL; }};
if(FILM==='discovery') return; /* 메뉴는 페이지에 이미 있다 */
function init(){
  var mode=D.querySelector('.u3d-mode'), h1=D.querySelector('.u3d-title'), sub=D.querySelector('.u3d-sub'), bk=D.querySelector('.u3d-back'), cv=D.getElementById('c'), m=(T[FILM]||{})[cur];
  var KO=[D.title,h1&&h1.textContent,sub&&sub.textContent,cv&&cv.getAttribute('aria-label'),bk&&bk.textContent,bk&&bk.getAttribute('aria-label')];
  function head(){ m=(T[FILM]||{})[cur];
    if(cur!=='ko'){
      if(m){ D.title=m[0]+' 3D — '+BRAND[cur]; if(h1) h1.textContent=m[0]+' 3D'; if(sub) sub.textContent=m[1]; if(cv) cv.setAttribute('aria-label',m[0]+' 3D'); }
      if(bk){ bk.textContent='← '+BRAND[cur]; bk.setAttribute('aria-label',HOME[cur]); }
    } else { D.title=KO[0]; if(h1) h1.textContent=KO[1]; if(sub) sub.textContent=KO[2]; if(cv&&KO[3]) cv.setAttribute('aria-label',KO[3]); if(bk){ bk.textContent=KO[4]; bk.setAttribute('aria-label',KO[5]); } }
  }
  if(cur!=='ko') head();
  if(!mode) return;
  var wrap=D.createElement('div'); wrap.className='u3d-langwrap'; wrap.id='u3dLangWrap';
  wrap.innerHTML='<button type="button" class="u3d-langbtn" id="u3dLangBtn" aria-haspopup="true" aria-expanded="false" aria-controls="u3dLangMenu" aria-label="언어 선택" title="언어 선택"><svg class="u3d-globe" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg></button><div class="u3d-langmenu" id="u3dLangMenu" role="menu" aria-label="언어 선택" hidden>'+
    L.map(function(l){ return '<button type="button" class="u3d-langitem" role="menuitemradio" data-lang="'+l+'" lang="'+STORE[l]+'" aria-checked="'+(l===cur)+'"><span class="u3d-dot" aria-hidden="true"></span>'+MENU[l]+'</button>'; }).join('')+'</div>';
  mode.parentNode.insertBefore(wrap,mode);
  var btn=wrap.firstChild, menu=wrap.lastChild, items=[].slice.call(menu.children), going=false;
  function open(on){ menu.hidden=!on; btn.setAttribute('aria-expanded',on?'true':'false'); }
  btn.addEventListener('click',function(e){ e.stopPropagation(); var on=menu.hidden; open(on); if(on){ var a=menu.querySelector('[aria-checked="true"]')||items[0]; try{ a.focus({preventScroll:true}); }catch(x){ a.focus(); } } });
  menu.addEventListener('click',function(e){
    var b=e.target.closest('button[data-lang]'); if(!b||going) return; var l=b.getAttribute('data-lang'); if(l===cur){ open(false); btn.focus(); return; }
    if(W.USAN_LIVE5){ open(false); btn.focus(); W.USAN_LIVE5.set(l); return; }
    going=true; try{ localStorage.setItem('usan_lang',STORE[l]); }catch(x){}
    var u=new URL(location.href); if(l==='ko') u.searchParams.delete('lang'); else u.searchParams.set('lang',l);
    var h=W.__U3D; if(h&&W.__READY){ u.searchParams.set('t',(+h.time||0).toFixed(2)); u.searchParams.delete('scene'); }
    try{ sessionStorage.setItem('u3d_resume','1'); }catch(x){}
    location.href=u.href; });
  D.addEventListener('click',function(e){ if(menu.hidden||wrap.contains(e.target)) return; e.stopPropagation(); e.preventDefault(); open(false); },true);
  wrap.addEventListener('keydown',function(e){ if(menu.hidden) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); open(false); btn.focus(); return; }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){ var i=items.indexOf(D.activeElement); if(i<0) i=e.key==='ArrowDown'?-1:0; e.preventDefault(); e.stopPropagation(); items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus(); } });
  /* 제목이 한 줄 자리를 넘으면 글자만 살짝 줄이고, 그래도 넘치면 홈 버튼을 화살표만 남긴다 */
  var full=bk?bk.textContent:'';
  function shrink(){ h1.style.fontSize=''; var fs=parseFloat(getComputedStyle(h1).fontSize)||15.5, g=0; while(h1.scrollWidth>h1.clientWidth+.5&&fs>11.5&&g++<24){ fs-=.5; h1.style.fontSize=fs+'px'; } return h1.scrollWidth<=h1.clientWidth+.5; }
  function fit(){ if(!h1) return; if(bk) bk.textContent=full; if(!shrink()&&bk){ bk.textContent='←'; shrink(); } }
  if(LIVE) (function hookup(n){ if(W.USAN_LIVE5) W.USAN_LIVE5.on(function(l){ cur=l; head(); items.forEach(function(b){ b.setAttribute('aria-checked',String(b.getAttribute('data-lang')===l)); }); full=bk?bk.textContent:''; fit(); [60,400].forEach(function(n){ setTimeout(fit,n); }); }); else if(n<100) setTimeout(function(){ hookup(n+1); },50); })(0);
  fit(); if(D.fonts&&D.fonts.ready) D.fonts.ready.then(fit); W.addEventListener('load',fit); W.addEventListener('resize',fit); setTimeout(fit,400);
}
if(D.readyState==='loading') D.addEventListener('DOMContentLoaded',init); else init();
})();
