/* 우산노트 단어장 v2 — 메인(index.html)·museum 7편·specials 전편 공통
   · 메인은 헤더에 이미 있는 2×2 단추(#hdrBook)에 창만 붙인다. 지도 용어 5개국어는 assets/wordbook/maps.json
   · 오른쪽 위 통합 박스(4열×2행): 1줄 다크 모드 / 단어장 / 언어 / 설정, 2줄은 usannote-hud.js 가 전체화면 / 회전 / 소리 / 자막을 넣는다(목록 쪽은 1줄 단추만 2×2)
   · 항목을 고르면 큰 설명 카드 대신 아래쪽 요약 칩만 띄우고, 긴 설명은 단어장 창으로 보낸다
   · 단어장·화면 조절·테마는 localStorage 에 남는다. 항목 글은 assets/wordbook/*.json (5개국어)
   · 자료를 읽지 못하면 html.uwb-on 이 붙지 않아 원래 카드가 그대로 보인다. ?clean=1 에서는 아무것도 하지 않는다 */
(function(){
'use strict';
var D=document,R=D.documentElement,W=window,Q=null;
try{Q=new URLSearchParams(location.search)}catch(e){}
if(Q&&(Q.get('clean')==='1'||Q.has('card')))return;
var ME=D.currentScript,SLUG=ME.getAttribute('data-work')||'',BASE=new URL('wordbook/',ME.src).href,ROOT=new URL('../',ME.src).href,VER='?v=1';
var K={book:'usannote_wordbook_v1',maps:'usannote_vocab_v1',view:'usannote_wordbook_view_v1',theme:'usannote_wordbook_theme_v1'};
var LN=['한국어','English','日本語','繁體中文','简体中文'],LC=['ko','en','ja','zh-tw','zh-cn'],LT=['ko','en','ja','zh-Hant','zh-Hans'];
var T={
 dark:['다크 모드','Dark mode','ダークモード','深色模式','深色模式'],
 book:['단어장','Wordbook','単語帳','單字本','单词本'],
 lang:['언어','Language','言語','語言','语言'],
 set:['설정','Settings','設定','設定','设置'],
 close:['닫기','Close','閉じる','關閉','关闭'],
 more:['자세히','Details','詳しく','詳細','详情'],
 less:['접기','Hide','閉じる','收合','收起'],
 add:['단어장에 담기','Add to wordbook','単語帳に入れる','加入單字本','加入单词本'],
 del:['단어장에서 빼기','Remove from wordbook','単語帳から外す','從單字本移除','从单词本移除'],
 mine:['담은 항목 {n}개','{n} saved','保存した項目 {n}件','已收藏{n}項','已收藏{n}项'],
 empty:['아직 담은 항목이 없습니다. 요약 칩의 별을 누르면 여기에 쌓입니다.','Nothing saved yet. Tap the star on a summary chip to keep it here.','まだ保存した項目がありません。要約チップの星を押すと、ここにたまります。','尚未收藏任何項目。點一下摘要列的星號，就會存到這裡。','还没有收藏任何项目。点一下摘要栏的星号，就会存到这里。'],
 maps:['지도에서 담은 단어 {n}개','{n} words from the maps','地図で保存した単語 {n}件','在地圖收藏的詞語 {n}個','在地图收藏的词语 {n}个'],
 five:['5개국어 뜻','In five languages','5か国語の意味','五種語言對照','五种语言对照'],
 view:['화면 조절','Picture','画面調整','畫面調整','画面调整'],
 sat:['채도','Saturation','彩度','飽和度','饱和度'],
 bri:['밝기','Brightness','明るさ','亮度','亮度'],
 con:['대비','Contrast','コントラスト','對比','对比度'],
 reset:['기본값','Reset','初期値','還原預設','恢复默认'],
 out:['내려받기와 출력','Download and print','ダウンロードと印刷','下載與列印','下载与打印'],
 txt:['TXT · 이 언어','TXT · this language','TXT · この言語','TXT · 此語言','TXT · 此语言'],
 csv:['CSV · 5개국어','CSV · 5 languages','CSV · 5か国語','CSV · 五種語言','CSV · 五种语言'],
 print:['출력','Print','印刷','列印','打印'],
 src:['자료 출처','Sources and credits','出典','資料來源','资料来源'],
 home:['우산노트 홈','Usan Note home','Usan Note ホーム','Usan Note 首頁','Usan Note 首页'],
 again:['이어진 길 다시 보기','Replay the links','つながりをもう一度見る','重看連結路徑','重看连接路径'],
 fail:['글을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.','The text could not be loaded. Please open this again shortly.','文章を読み込めませんでした。しばらくしてからもう一度開いてください。','無法載入內容，請稍後再開啟。','无法加载内容，请稍后再打开。'],
 emptyHome:['아직 담은 항목이 없습니다. 지도나 3D 작품에서 별을 누르면 여기에 모입니다.','Nothing saved yet. Tap the star in any map or 3D work and it will appear here.','まだ保存した項目がありません。地図や3D作品で星を押すと、ここに集まります。','尚未收藏任何項目。在地圖或 3D 作品中點星號，就會集中到這裡。','还没有收藏任何项目。在地图或 3D 作品中点星号，就会集中到这里。'],
 scene:['장면 {n}','Scene {n}','シーン {n}','場景 {n}','场景 {n}'],
 full:['저장 공간이 없어 담지 못했습니다.','Could not save: browser storage is unavailable.','保存領域が使えないため、保存できませんでした。','瀏覽器無法儲存，未能收藏。','浏览器无法存储，未能收藏。'],
 ti:['제목','Title','題名','標題','标题'],yr:['연도','Date','年代','年代','年代'],co:['핵심','Key point','要点','重點','要点'],tx:['설명','Description','説明','說明','说明'],wk:['작품','Work','作品','作品','作品']
};
function li(){var l=(R.lang||'ko').toLowerCase();return l.indexOf('en')===0?1:l.indexOf('ja')===0?2:l.indexOf('zh')===0?(/tw|hk|hant/.test(l)?3:4):0}
function t(k,n){return T[k][li()].replace('{n}',n)}
function get(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function $(s,e){return(e||D).querySelector(s)}
function el(tag,cls,txt){var e=D.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(tag==='button')e.type='button';return e}
var IC={
 moon:'<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
 book:'<path d="M12 6.8C10.2 5.3 7.7 4.7 4 4.8v13c3.7-.1 6.2.5 8 2 1.8-1.5 4.3-2.1 8-2v-13c-3.7-.1-6.2.5-8 2zM12 6.8v13"/>',
 lang:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.3-3.8-8.5s1.2-6.1 3.8-8.5z"/>',
 gear:'<circle cx="12" cy="12" r="3.1"/><path d="M10.3 3.6h3.4l.5 2.4 1.7 1 2.3-.8 1.7 2.9-1.8 1.7v2.4l1.8 1.7-1.7 2.9-2.3-.8-1.7 1-.5 2.4h-3.4l-.5-2.4-1.7-1-2.3.8-1.7-2.9 1.8-1.7v-2.4L4.1 9.1l1.7-2.9 2.3.8 1.7-1z"/>',
 star:'<path d="M12 4l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>'
};
function svg(n){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'}
function ibtn(n,k,cls){var b=el('button',cls);b.innerHTML=svg(n);b._k=k;return b}

/* ── 문장 나누기: 요약 칩에는 한 문장씩만 보인다 ── */
function sents(s,i){
 var m=i>1?s.match(/[^。！？]+[。！？]?[」』”]?/g):s.match(/.+?(?:(?:[.!?][”"’]?)(?=\s|$)|$)/g);
 return(m||[s]).map(function(x){return x.trim()}).filter(Boolean)}
function pickSent(list,f){
 var n=0,a=0,k;for(k=0;k<list.length;k++)n+=list[k].length;
 for(k=0;k<list.length;k++){a+=list[k].length;if(f*n<a)return list[k]}return list[list.length-1]||''}
function paras(l){return l.d.filter(function(x){return typeof x==='string'})}
function along(cues,now,end,ps,i){
 var k=0;while(k+1<cues.length&&now>=cues[k+1])k++;k=Math.min(k,ps.length-1);
 var a=cues[k]||0,b=cues[k+1]||end;return pickSent(sents(ps[k]||'',i),Math.max(0,Math.min(.999,(now-a)/Math.max(1,b-a))))}

/* ── 작품별 연결 ── */
function footTop(){var a=$('#play').getBoundingClientRect().top,b=$('#bar');return b?Math.min(a,b.getBoundingClientRect().top):a}
function film(api,cv){return{canvas:cv||'#gl',foot:footTop,film:1,
 cur:function(){var A=W[api],c=$('#card'),i,ch;if(!A||!A.chapters||c.style.visibility!=='visible')return null;
  ch=A.chapters;for(i=ch.length-1;i>0&&ch[i].start>A.time;i--);
  return{id:ch[i].id,core:function(l,n){return along(ch[i].cues,A.time,ch[i].leave||ch[i].end,paras(l),n)}}},
 playing:function(){return W[api].playing},pause:function(){W[api].pause()},play:function(){W[api].play()}}}
var AD={
'100-inventions-3d':{canvas:'#c',foot:'#foot',
 cur:function(){var A=W.INVENT100,s;if(!A)return null;s=A.info().sel;return s<0?null:{id:A.data[s].k}},
 go:function(id){W.INVENT100.select(id)},
 playing:function(){return W.INVENT100.info().playing},pause:function(){W.INVENT100.stop()},play:function(){W.INVENT100.play()},
 off:function(){return $('#x')},
 again:function(){var b=$('#again');if(b)b.click()}},
'cosmic-zoom':{canvas:'#c',foot:'.ctl',film:1,
 cur:function(){var A=W.COSMIC;return A&&A.state&&A.stages?{id:A.state().stage}:null},
 playing:function(){return W.COSMIC.state().play},pause:function(){W.COSMIC.pause()},play:function(){W.COSMIC.play()}},
'earth-time-machine-3d':{canvas:'#gl',foot:function(){var a=$('#bar').getBoundingClientRect(),b=$('#ctl').getBoundingClientRect();return Math.min(a.top,b.top)},film:1,
 cur:function(){var A=W.GTM,p=$('#pop'),n,i=li(),d;if(!A||!A.ready)return null;
  if(p&&!p.hidden){n=$('#pt').textContent;d=$('#pd').textContent;loadFile('earth-time-machine-3d-events');var F=DB['earth-time-machine-3d-events'];if(!F||!F.items)return null;
   for(var k=0;k<F.items.length;k++){var L=F.items[k].l[i];if(L.t===n&&L.d[L.d.length-1]===d)return{id:F.items[k].id}}return null}
  if(!$('#ch').textContent)return null;
  var T0=A.state().T,s=A.stops(),j=s.length-1;while(j>0&&s[j].t-.6>T0)j--;
  n=$('#ch').textContent;for(;j>=0;j--){var it=item(SLUG,s[j].id);if(it&&it.l[i].t===n)return{id:s[j].id}}return null},
 playing:function(){return W.GTM.state().playing},pause:function(){W.GTM.pause()},play:function(){W.GTM.play()},
 off:function(){return $('#pop').hidden?null:$('#pc')},
 /* 따로 있던 '보기 설정' 메뉴의 체크 항목은 설정 창으로 옮긴다 */
 panel:function(box){D.querySelectorAll('#menu label').forEach(function(l){box.appendChild(l)})}},
'impact-to-humans-3d':{canvas:'#gl',foot:'footer',film:1,
 cur:function(){var A=W.IMPACT,s,i,ch;if(!A||!A.state)return null;s=A.state().story;if(s<9.2)return null;ch=A.chapters;for(i=ch.length-1;i>1&&ch[i].start>s;i--);
  return{id:ch[i].id,y:($('#num').textContent+(li()===1?' ':'')+$('#ago').textContent).trim(),core:function(l,n){return ch[i].lines.length?along(ch[i].lines,s,(ch[i+1]||{start:A.duration}).start,paras(l),n):l.s}}},
 playing:function(){return W.IMPACT.state().playing},pause:function(){W.IMPACT.pause()},play:function(){W.IMPACT.play()}},
'naval-battles-12-3d':{canvas:'#gl',foot:'footer',
 cur:function(){var A=W.NAVAL;if(!A||!A.DATA||!$('#pn').textContent)return null;var b=A.DATA[A.cur],k=(parseInt($('#pn').textContent,10)||1);
  return{id:b.id,core:function(l,n){var h=k+'. ',p=l.d.filter(function(x){return x.length===2&&x[0].indexOf(h)===0})[0];return p?p[0].slice(h.length)+(n===1?': ':n===0?': ':'：')+sents(p[1].split('\n')[0],n)[0]:l.s}}},
 playing:function(){return W.NAVAL.playing},pause:function(){W.NAVAL.pause()},play:function(){W.NAVAL.play()}},
'silkroad-trade-3d':{canvas:'#c',foot:'#bar',
 cur:function(){var A=W.SR;if(!A||!A.ready)return null;return{id:A.st.sel?A.st.sel.id:'s'+A.st.sc}},
 off:function(){return $('#card').hidden?null:$('#card .x')},
 playing:function(){return W.SR.st.play},pause:function(){var b=$('#play');if(W.SR.st.play)b.click()},play:function(){var b=$('#play');if(!W.SR.st.play)b.click()}},
'world-architecture-3d':{canvas:'#c',
 foot:function(h){var s=$('#sheet').getBoundingClientRect();return innerWidth<1000&&s.left<innerWidth*.3?s.top+h+16:$('#lineup').getBoundingClientRect().top},
 cur:function(){var A=W.MUSEUM;return A&&A.state?{id:A.state.id}:null},
 panel:function(box){var x=$('.xtra');if(x&&(innerWidth<1000))box.appendChild(x);else if(x&&x.parentNode!==$('#ctl'))$('#ctl').appendChild(x)}},
'20000-leagues-3d':film('NAUTILUS'),'divine-comedy-3d':film('COMEDY'),'journey-to-the-west-3d':film('XIYOUJI'),
'chibi-battle-3d':{canvas:'#gl',foot:footTop,film:1,
 cur:function(){var A=W.CHIBI,p,i;if(!A||!A.phases)return null;p=A.phases;for(i=p.length-1;i>0&&p[i].start>A.time;i--);
  return{id:p[i].id,core:function(l,n){var s=[];l.d.forEach(function(x,k){if((A.mode==='h'&&k)||(A.mode==='n'&&!k))return;sents(x[1].split('\n')[0],n).forEach(function(y){s.push(x[0]+' · '+y)})});return pickSent(s,(A.time-p[i].start)/(p[i].end-p[i].start))}}},
 playing:function(){return W.CHIBI.playing},pause:function(){W.CHIBI.pause()},play:function(){W.CHIBI.play()}},
'specials':{list:1},
'home':{list:1,home:1}
};
/* 새 작품은 페이지가 스스로 연결 정보를 준다: window.USANNOTE_WORK = { canvas, foot, cur, playing, pause, play } */
var A=AD[SLUG]||W.USANNOTE_WORK;if(!A)return;
R.setAttribute('data-uwb',SLUG);R.classList.add('uwb');

/* ── 자료 ── */
var DB={},WAIT={};
function loadFile(f){
 if(WAIT[f])return WAIT[f];
 return WAIT[f]=fetch(BASE+f+'.json'+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){j.map={};j.items.forEach(function(x){j.map[x.id]=x});DB[f]=j;return j}).catch(function(){WAIT[f]=null;return null})}
function fileOf(p,id){return p==='earth-time-machine-3d'&&/^v\d+$/.test(id)?p+'-events':p}
function item(p,id){var f=DB[fileOf(p,id)];return f&&f.map[id]||null}

/* ── 단어장 저장 ── */
var book=norm(get(K.book,[]));
/* 지도 9편의 단어장(usannote_vocab_v1)과 이어 쓴다: 여기서 담으면 지도에도 보이고, 지도에서 담은 단어는 아래 묶음에 함께 보인다 */
function words(){var a=get(K.maps,[]);return Array.isArray(a)?a.filter(function(x){return x&&typeof x.t==='string'}):[]}
function names(l){return l.map(function(x){return x.t})}
/* 지도 단어는 담은 언어의 글만 남는다. 지도에 실린 용어면 maps.json 에서 다섯 언어를 찾아 잇고, 직접 고치거나 위키에서 온 뜻은 담은 그대로 둔다 */
var GL=null,glW=null;
function loadGloss(){
 if(GL||!words().length)return Promise.resolve(GL);
 return glW=glW||fetch(BASE+'maps.json'+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){j.ix=Object.create(null);j.items.forEach(function(g){g.t.forEach(function(n){var a=j.ix[n]||(j.ix[n]=[]);if(a.indexOf(g)<0)a.push(g)})});return GL=j}).catch(function(){glW=null;return null})}
function gloss(w){var a=GL&&!w.c&&!w.w&&GL.ix[w.t];return a?a.filter(function(g){return g.d.indexOf(w.d)>=0})[0]||a[0]:null}
function extra(){
 var n={},r=[];book.forEach(function(b){names(b.l).forEach(function(t){n[t]=1})});
 words().forEach(function(w){if(n[w.t])return;var g=gloss(w),o=g&&r.filter(function(x){return x.g===g})[0];if(o)o.ts.push(w.t);else r.push({ts:[w.t],w:w,g:g})});return r}
function word(x,L){var g=x.g;return g?{t:g.t[L],d:g.d[L],ctx:GL.maps[g.m][L]+' · '+T.scene[L].replace('{n}',g.n)}:x.w}
function dropWord(ts){put(K.maps,words().filter(function(w){return ts.indexOf(w.t)<0}))}
function norm(a){return Array.isArray(a)?a.filter(function(x){return x&&x.p&&x.id&&Array.isArray(x.l)&&x.l.length===5&&Array.isArray(x.w)}):[]}
function at(p,id){for(var i=0;i<book.length;i++)if(book[i].p===p&&book[i].id===id)return i;return-1}
function toggle(p,id){
 var k=at(p,id),f,x,old=book.slice();
 if(k>=0)book.splice(k,1);
 else{x=item(p,id);if(!x)return;f=DB[fileOf(p,id)];book.push({p:p,id:id,d:f.dir,w:f.title,at:Date.now(),l:x.l.map(function(l){return{t:l.t,y:l.y,s:l.s}})})}
 if(!put(K.book,book)){book=old;say(t('full'));return}
 var i=li();if(k>=0)dropWord(names(old[k].l));else{var l=x.l[i];dropWord(names(x.l));var a=words();a.unshift({t:l.t,d:paras(l).join(' ')||l.s,s:0,c:0,ctx:f.title[i]+' · '+l.y,w:0,f:1});put(K.maps,a)}
 sync()}
/* 다른 화면에서 담고 뒤로 돌아오면(bfcache) storage 신호가 오지 않으므로 다시 읽는다 */
addEventListener('pageshow',function(e){if(e.persisted){book=norm(get(K.book,[]));view=vnorm(get(K.view,{}));paint();sync()}});
addEventListener('storage',function(e){if(e.key===K.book){book=norm(get(K.book,[]));sync()}else if(e.key===K.maps)sync();else if(e.key===K.view){view=vnorm(get(K.view,{}));paint()}else if(e.key===K.theme)theme()});

/* ── 화면 조절 ── */
var VR={sat:[0,200],bri:[50,150],con:[50,150]};
function vnorm(v){var o={};Object.keys(VR).forEach(function(k){var n=v&&+v[k];o[k]=n>=VR[k][0]&&n<=VR[k][1]?n:100});return o}
var view=vnorm(get(K.view,{})),sliders=[];
function paint(){
 R.classList.toggle('uwb-tone',view.sat!==100||view.bri!==100||view.con!==100);
 R.style.setProperty('--uwb-tone','saturate('+view.sat+'%) brightness('+view.bri+'%) contrast('+view.con+'%)');
 sliders.forEach(function(s){s.i.value=view[s.k];s.o.textContent=view[s.k]+'%';s.i.style.setProperty('--v',(view[s.k]-VR[s.k][0])/(VR[s.k][1]-VR[s.k][0])*100+'%')})}
function tonePanel(){
 var b=el('div','uwb-tones');
 ['sat','bri','con'].forEach(function(k){var l=el('label'),n=el('span'),i=el('input'),o=el('output');n._k=k;i.type='range';i.min=VR[k][0];i.max=VR[k][1];i.step=5;
  i.addEventListener('input',function(){view[k]=+i.value;paint()});i.addEventListener('change',function(){put(K.view,view)});l.appendChild(n);l.appendChild(i);l.appendChild(o);b.appendChild(l);sliders.push({k:k,i:i,o:o})});
 var r=el('button','uwb-b');r._k='reset';r.addEventListener('click',function(){view=vnorm({});put(K.view,view);paint()});b.appendChild(r);return b}

/* ── 뼈대 ── */
var ui=el('div');ui.id='uwb';
var box=el('div','uwb-box'),bDark=ibtn('moon','dark'),bBook=A.home?$('#hdrBook'):ibtn('book','book'),bLang=ibtn('lang','lang'),bSet=ibtn('gear','set'),badge=el('i','uwb-n');
if(!bBook)return;
box.setAttribute('role','toolbar');bBook.appendChild(badge);if(!A.home)[bDark,bBook,bLang,bSet].forEach(function(b){box.appendChild(b)});
bBook.setAttribute('aria-haspopup','dialog');bLang.setAttribute('aria-expanded','false');bSet.setAttribute('aria-expanded','false');
var pLang=el('div','uwb-pop'),pSet=el('div','uwb-pop uwb-set');pLang.hidden=pSet.hidden=true;
LN.forEach(function(n,i){var b=el('button','uwb-li',n);b.lang=LT[i];b.addEventListener('click',function(){var s=$('#lang')||$('.langsel');if(s){s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))}pop(null);setTimeout(relang,30)});pLang.appendChild(b)});
var h3=el('h3');h3._k='view';pSet.appendChild(h3);pSet.appendChild(tonePanel());
var slot=el('div','uwb-slot');pSet.appendChild(slot);
var links=el('div','uwb-links'),bSrc=el('button','uwb-b'),aHome=el('a','uwb-b');bSrc._k='src';aHome._k='home';
if($('#uwd')){bSrc.addEventListener('click',function(){pop(null);$('#uw').click()});links.appendChild(bSrc)}links.appendChild(aHome);pSet.appendChild(links);
/* 요약 칩 */
var chip=el('section','uwb-chip'),cT=el('b','uwb-t'),cS=el('p','uwb-s'),cY=el('span','uwb-y'),cC=el('span','uwb-c'),cA=el('div','uwb-a'),cStar=el('button','uwb-star'),cMore=el('button','uwb-more'),cX=ibtn('x','close','uwb-x');
chip.hidden=true;if(A.film)chip.classList.add('uwb-film');
/* 실크로드의 지명은 .pan 이 붙은 상자를 피해 자리를 잡는다 */
if(SLUG==='silkroad-trade-3d'){chip.classList.add('pan');box.classList.add('pan')}cStar.innerHTML=svg('star')+'<span></span>';cS.appendChild(cY);cS.appendChild(cC);cA.appendChild(cStar);cA.appendChild(cMore);cA.appendChild(cX);chip.appendChild(cT);chip.appendChild(cS);chip.appendChild(cA);cMore.setAttribute('aria-haspopup','dialog');
if(!A.film)cT.setAttribute('aria-live','polite');
/* 단어장 창 */
var dlg=el('dialog','uwb-dlg'),head=el('header'),hT=el('h2'),hX=ibtn('x','close','uwb-x'),tabs=el('div','uwb-tabs'),main=el('div','uwb-main'),now=el('article','uwb-now'),mine=el('section','uwb-mine'),foot=el('footer'),tone=el('details','uwb-tone-d'),sum=el('summary');
hT.id='uwbH';dlg.setAttribute('aria-labelledby','uwbH');head.appendChild(hT);head.appendChild(hX);tabs.setAttribute('role','tablist');main.id='uwbMain';main.setAttribute('role','tabpanel');main.tabIndex=-1;
LN.forEach(function(n,i){var b=el('button',null,n);b.setAttribute('role','tab');b.setAttribute('aria-controls','uwbMain');b.lang=LT[i];b.addEventListener('click',function(){tab=i;draw()});tabs.appendChild(b)});
tabs.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?4:0;if(!d)return;e.preventDefault();tab=(tab+d)%5;draw();tabs.children[tab].focus()});
sum._k='view';tone.appendChild(sum);tone.appendChild(tonePanel());
var acts=el('div','uwb-acts'),bT=el('button','uwb-b'),bC=el('button','uwb-b'),bP=el('button','uwb-b uwb-p');bT._k='txt';bC._k='csv';bP._k='print';[bT,bC,bP].forEach(function(b){acts.appendChild(b)});
main.appendChild(now);main.appendChild(mine);foot.appendChild(tone);foot.appendChild(acts);[head,tabs,main,foot].forEach(function(x){dlg.appendChild(x)});
var toast=el('p','uwb-toast');toast.setAttribute('role','status');
(A.home?[dlg,toast]:[box,pLang,pSet,chip,dlg,toast]).forEach(function(x){ui.appendChild(x)});D.body.appendChild(ui);
/* 뒤에 있는 3D 화면의 단축키·끌기와 섞이지 않게 막는다 */
['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','wheel','keydown','keyup','click','dblclick'].forEach(function(k){ui.addEventListener(k,function(e){if(k==='keydown'&&e.key==='Escape')pop(null);e.stopPropagation()},{passive:true})});
D.addEventListener('pointerdown',function(e){if(!(e.target.closest&&e.target.closest('.uwb-pop,.uwb-box')))pop(null)},{capture:true,passive:true});

var tS=0;function say(m){toast.textContent=m;toast.classList.add('on');(dlg.open?dlg:ui).appendChild(toast);clearTimeout(tS);tS=setTimeout(function(){toast.classList.remove('on')},2600)}
function pop(p){[[pLang,bLang],[pSet,bSet]].forEach(function(x){var on=x[0]===p&&x[0].hidden;x[0].hidden=!on;x[1].setAttribute('aria-expanded',on?'true':'false')});if(p===pSet&&A.panel)A.panel(slot)}
bLang.addEventListener('click',function(){pop(pLang)});bSet.addEventListener('click',function(){pop(pSet)});

box.addEventListener('click',function(e){if(e.target.closest('.uwb-h'))pop(null)});

/* ── 테마 ── */
function theme(){var l=A.home?R.getAttribute('data-theme')!=='dark':get(K.theme,'dark')==='light';R.classList.toggle('uwb-light',l);bDark.setAttribute('aria-pressed',l?'false':'true');bDark.innerHTML=svg(l?'sun':'moon')}
bDark.addEventListener('click',function(){var l=!R.classList.contains('uwb-light');if(!put(K.theme,l?'light':'dark')){R.classList.toggle('uwb-light',l);bDark.setAttribute('aria-pressed',l?'false':'true');bDark.innerHTML=svg(l?'sun':'moon')}else theme()});

/* ── 요약 칩 ── */
var cur=null,sig='',lastH=0;
function tick(force){
 if(A.list||D.hidden&&!force||!DB[SLUG])return;
 var c=null;try{c=A.cur()}catch(e){}
 var x=c&&item(SLUG,c.id);cur=x?{p:SLUG,id:c.id}:null;chip.hidden=!x;
 if(x){var i=li(),l=x.l[i],y=c.y||l.y,s=c.core?c.core(l,i):l.s,k=[i,c.id,y,s,at(SLUG,c.id)].join('|');
  if(k!==sig){sig=k;if(cT.textContent!==l.t)cT.textContent=l.t;cY.textContent=y;cC.textContent=s;var mm=$('#mu-more>span');if(mm)mm.textContent=i+c.id;cX.hidden=!(A.off&&A.off());star(cStar,SLUG,c.id)}}
 place()}
function star(b,p,id){var on=at(p,id)>=0;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',t(on?'del':'add'));b.title=t(on?'del':'add')}
function place(){
 var h=chip.hidden?lastH:chip.offsetHeight,f=A.foot,y;
 if(h&&h!==lastH){lastH=h;R.style.setProperty('--uwb-h',h+'px');later()}
 R.style.setProperty('--uwb-u',(chip.hidden?0:h)+'px');
 y=typeof f==='function'?f(h):($(f)||D.body).getBoundingClientRect().top;
 /* 자막을 켜면 body 가 자막 띠만큼 짧아진다(usannote-hud.js) */
 var bh=R.classList.contains('mhud-cc')?D.body.getBoundingClientRect().bottom:innerHeight,b=Math.max(8,Math.round(bh-y+(SLUG==='world-architecture-3d'&&innerWidth<1000?0:8)))+'px';
 if(b!==place.b){place.b=b;R.style.setProperty('--uwb-b',b)}}
var lt=0;function later(){clearTimeout(lt);lt=setTimeout(function(){W.dispatchEvent(new Event('resize'))},60)}
cStar.addEventListener('click',function(){if(cur)toggle(cur.p,cur.id)});
cMore.addEventListener('click',function(){if(cur)open(cur)});
cX.addEventListener('click',function(){var b=A.off&&A.off();if(b){b.click();sig='';tick()}});
bBook.addEventListener('click',function(){pop(null);open(cur)});

/* ── 단어장 창 ── */
var tab=0,shown=null,held=false,opened={};
function open(c){
 shown=c?{p:c.p,id:c.id}:null;tab=li();held=false;opened={};
 try{if(A.playing&&A.playing()){A.pause();held=true}}catch(e){}
 book=norm(get(K.book,[]));sync();draw();main.scrollTop=0;R.classList.add('uwb-open');if(!dlg.open){dlg.showModal?dlg.showModal():dlg.setAttribute('open','')}
 var f={};book.forEach(function(b){f[fileOf(b.p,b.id)]=1});Promise.all(Object.keys(f).map(loadFile).concat(loadGloss())).then(function(){if(dlg.open)sync()})}
function shut(){dlg.close?dlg.close():dlg.removeAttribute('open')}
dlg.addEventListener('close',function(){R.classList.remove('uwb-open');if(held){held=false;try{A.play()}catch(e){}}tick()});
dlg.addEventListener('click',function(e){if(e.target===dlg)shut()});hX.addEventListener('click',shut);
function blocks(to,l){
 var m=null;l.d.forEach(function(x){
  if(typeof x!=='string'&&x.length===1){if(!m){m=el('p','uwb-meta');to.appendChild(m)}m.appendChild(el('span',null,x[0]));return}
  m=null;var p=el('p',typeof x==='string'?null:'uwb-lb');
  if(typeof x!=='string'){p.appendChild(el('b',null,x[0]));x=x[1]}
  x.split('\n').forEach(function(s,k){if(k)p.appendChild(el('br'));p.appendChild(D.createTextNode(s))});to.appendChild(p)})}
function draw(){
 var L=tab,i=li();hT.textContent=t('book');
 [].forEach.call(tabs.children,function(b,k){var on=k===L;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1});
 now.textContent='';now.lang=mine.lang=LT[L];now.hidden=!shown;
 if(shown){var x=item(shown.p,shown.id),f=DB[fileOf(shown.p,shown.id)];if(x){
  var l=x.l[L],hd=el('div','uwb-hd'),tt=el('div'),s=el('button','uwb-star');tt.appendChild(el('h3',null,l.t));tt.appendChild(el('p','uwb-yr',l.y));s.innerHTML=svg('star')+'<span></span>';s.lastChild.textContent=t('book');star(s,shown.p,shown.id);s.addEventListener('click',function(){toggle(shown.p,shown.id)});
  hd.appendChild(tt);hd.appendChild(s);now.appendChild(hd);blocks(now,l);
  if(x.rel&&f.h)x.rel.forEach(function(r,k){if(!r.length)return;var g=el('div','uwb-rel');g.appendChild(el('h4',null,f.h[L][k]));r.forEach(function(id){var b=el('button','uwb-b',f.map[id].l[L].t);b.addEventListener('click',function(){A.go(id);shown={p:SLUG,id:id};draw();main.scrollTop=0;tick()});g.appendChild(b)});now.appendChild(g)});
  if(A.again&&x.rel&&x.rel[0].concat(x.rel[1]).length){var ag=el('button','uwb-b uwb-ag',t('again'));ag.lang=LT[i];ag.addEventListener('click',function(){shut();A.again()});now.appendChild(ag)}
  /* 유물 3D 단추(relic-link.js)는 숨은 원래 카드 안에 붙으므로 여기로 불러낸다 */
  var rl=$('.usan-relic');if(rl&&cur&&cur.id===shown.id&&shown.p===SLUG){var rg=el('div','uwb-rel');rg.lang=LT[i];rg.appendChild(el('h4',null,(rl.querySelector('span')||rl).textContent));[].forEach.call(rl.querySelectorAll('button'),function(o){var b=el('button','uwb-b',o.textContent);b.addEventListener('click',function(){shut();o.click()});rg.appendChild(b)});now.appendChild(rg)}
  var v=el('div','uwb-five');var vh=el('h4',null,t('five'));vh.lang=LT[i];v.appendChild(vh);var dl=el('dl');x.l.forEach(function(m,k){var a=el('dt',null,LN[k]),b=el('dd');a.lang=b.lang=LT[k];b.appendChild(el('b',null,m.t));b.appendChild(el('span',null,m.y));dl.appendChild(a);dl.appendChild(b)});v.appendChild(dl);now.appendChild(v);
  /* 작품별 덧붙임(assets/inventions/figure.js 등)이 받는 신호. 듣는 곳이 없으면 아무 일도 없다 */
  W.dispatchEvent(new CustomEvent('uwb:draw',{detail:{p:shown.p,id:shown.id,l:l,lang:L,ui:i,now:now}}))}}
 mine.textContent='';var mh=el('h3',null,t('mine',book.length));mh.lang=LT[i];if(!A.home||book.length||!words().length)mine.appendChild(mh);
 if(!book.length&&!(A.home&&words().length)){var e=el('p','uwb-empty',t(A.home?'emptyHome':'empty'));e.lang=LT[i];mine.appendChild(e)}
 groups().forEach(function(g){var a=el('a','uwb-w',g[0].w[L]);a.href=ROOT+g[0].d+'/'+g[0].p+'.html?lang='+LC[i];mine.appendChild(a);var ul=el('ul');
  g.forEach(function(b){var li2=el('li'),q=el('div'),z=el('div','uwb-ra'),m=el('button','uwb-more'),d=el('button','uwb-star'),key=b.p+'/'+b.id,l=b.l[L],on=!!opened[key];
   q.appendChild(el('b',null,l.t));q.appendChild(el('span','uwb-yr',l.y));q.appendChild(el('p',null,l.s));
   m.textContent=t(on?'less':'more');m.lang=LT[i];m.setAttribute('aria-expanded',on?'true':'false');m.setAttribute('aria-label',l.t+', '+t(on?'less':'more'));m.addEventListener('click',function(){opened[key]=!on;loadFile(fileOf(b.p,b.id)).then(function(j){if(!j){opened[key]=false;say(t('fail'))}draw()})});
   d.innerHTML=svg('star');star(d,b.p,b.id);d.setAttribute('aria-label',l.t+', '+t('del'));d.addEventListener('click',function(){toggle(b.p,b.id)});
   z.appendChild(d);z.appendChild(m);li2.appendChild(q);li2.appendChild(z);
   if(on){var X=item(b.p,b.id);if(X){var w=el('div','uwb-full');blocks(w,X.l[L]);li2.appendChild(w)}}ul.appendChild(li2)});mine.appendChild(ul)});
 var ex=extra();if(ex.length){var eh=el('h3','uwb-exh',t('maps',ex.length));eh.lang=LT[i];mine.appendChild(eh);var eu=el('ul');ex.forEach(function(x){var w=word(x,L),e=el('li'),q=el('div'),z=el('div','uwb-ra'),d=el('button','uwb-star');q.appendChild(el('b',null,w.t));if(w.ctx)q.appendChild(el('span','uwb-yr',w.ctx));if(w.d)q.appendChild(el('p',null,w.d));d.innerHTML=svg('star');d.setAttribute('aria-pressed','true');d.setAttribute('aria-label',w.t+', '+t('del'));d.addEventListener('click',function(){dropWord(x.ts);sync()});z.appendChild(d);e.appendChild(q);e.appendChild(z);eu.appendChild(e)});mine.appendChild(eu)}
 [bT,bC,bP].forEach(function(b){b.disabled=!book.length&&!ex.length})}
function groups(){var o={},r=[];book.forEach(function(b){if(!o[b.p]){o[b.p]=[];r.push(o[b.p])}o[b.p].push(b)});return r}
function sync(){sig='';tick(true);var n=book.length+extra().length;badge.textContent=n||'';badge.hidden=!n;bBook.setAttribute('aria-label',t('book')+', '+t('mine',n));if(dlg.open)draw()}

/* ── 내려받기·출력 ── */
function ready(){var f={};book.forEach(function(b){f[fileOf(b.p,b.id)]=1});var k=Object.keys(f);return Promise.all(k.map(loadFile)).then(function(r){if(r.some(function(x){return!x})){say(t('fail'));throw 0}return loadGloss()})}
function lines(l){return l.d.map(function(x){return typeof x==='string'?x:x.length===1?x[0]:x[0]+': '+x[1]})}
function full(b){return item(b.p,b.id)||{l:b.l.map(function(l){return{t:l.t,y:l.y,s:l.s,d:[l.s]}})}}
function save(name,type,s){var u=URL.createObjectURL(new Blob(['\ufeff'+s],{type:type+';charset=utf-8'})),a=el('a');a.href=u;a.download=name;ui.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
bT.addEventListener('click',function(){ready().then(function(){var L=tab,o=[T.book[L]+' · '+LN[L],''];groups().forEach(function(g){o.push('['+g[0].w[L]+']','');g.forEach(function(b){var l=full(b).l[L];o.push(l.t,l.y);lines(l).forEach(function(x){o.push(x)});o.push('')})});var ex=extra();if(ex.length){o.push('['+T.maps[L].replace('{n}',ex.length)+']','');ex.forEach(function(x){var w=word(x,L);o.push(w.t);if(w.ctx)o.push(w.ctx);if(w.d)o.push(w.d);o.push('')})}save('usannote-wordbook-'+LC[L]+'.txt','text/plain',o.join('\n').replace(/\n/g,'\r\n'))}).catch(function(){})});
bC.addEventListener('click',function(){ready().then(function(){var i=li(),q=function(s){s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'},h=[];
 LN.forEach(function(n){['wk','ti','yr','co','tx'].forEach(function(k){h.push(T[k][i]+' ('+n+')')})});
 var o=[h.map(q).join(',')];book.forEach(function(b){var x=full(b),r=[];x.l.forEach(function(l,k){r.push(b.w[k],l.t,l.y,l.s,lines(l).join('\n'))});o.push(r.map(q).join(','))});extra().forEach(function(x){var r=[];LN.forEach(function(n,k){var w=word(x,k);r=r.concat(x.g||k===i?[w.ctx||'',w.t,'','',w.d||'']:['','','','',''])});o.push(r.map(q).join(','))});save('usannote-wordbook.csv','text/csv',o.join('\r\n'))}).catch(function(){})});
var pr=null;function unprint(){R.classList.remove('uwb-printing');if(pr){pr.remove();pr=null}}
addEventListener('afterprint',unprint);
bP.addEventListener('click',function(){ready().then(function(){unprint();var L=tab;pr=el('div');pr.id='uwbPrint';pr.lang=LT[L];pr.appendChild(el('h1',null,T.book[L]+' · '+LN[L]));var c=el('div','uwb-cols');
 groups().forEach(function(g){c.appendChild(el('h2',null,g[0].w[L]));g.forEach(function(b){var l=full(b).l[L],a=el('article');a.appendChild(el('h3',null,l.t));a.appendChild(el('p','uwb-yr',l.y));blocks(a,l);c.appendChild(a)})});
 var ex=extra();if(ex.length){c.appendChild(el('h2',null,T.maps[L].replace('{n}',ex.length)));ex.forEach(function(x){var w=word(x,L),a=el('article');a.appendChild(el('h3',null,w.t));if(w.ctx)a.appendChild(el('p','uwb-yr',w.ctx));if(w.d)a.appendChild(el('p',null,w.d));c.appendChild(a)})}
 pr.appendChild(el('style',null,'@page{size:A4;margin:14mm}'));pr.appendChild(c);pr.appendChild(el('p','uwb-site','usannote.com'));D.body.appendChild(pr);R.classList.add('uwb-printing');setTimeout(function(){W.print()},60)}).catch(function(){})});

/* ── 글자 바꾸기 ── */
function relang(){
 var i=li();ui.lang=LT[i];box.setAttribute('aria-label',t('set'));
 [].forEach.call(ui.querySelectorAll('*'),function(e){if(e._k){if(e.closest('.uwb-box')||e.classList.contains('uwb-x')){e.setAttribute('aria-label',t(e._k));e.title=t(e._k)}else e.textContent=t(e._k)}});
 [].forEach.call(pLang.children,function(b,k){b.setAttribute('aria-current',k===i?'true':'false')});
 cStar.lastChild.textContent=t('book');cMore.textContent=t('more');aHome.href=ROOT+'?lang='+LC[i].replace('-tw','-TW').replace('-cn','-CN');
 if(A.home){var hd=$('#hdrDark');if(hd){hd.setAttribute('aria-label',t('dark'));hd.title=t('dark')}bBook.title=t('book')}
 paint();sync()}
new MutationObserver(relang).observe(R,{attributes:true,attributeFilter:['lang']});
if(A.home){new MutationObserver(theme).observe(R,{attributes:true,attributeFilter:['data-theme']})}
theme();relang();
if(A.list)return;
loadFile(SLUG).then(function(j){if(!j)return;R.classList.add('uwb-on');tick(true);later();setInterval(tick,200);addEventListener('resize',function(){place()})});
W.USANNOTE_WORDBOOK={open:function(){open(cur)},current:function(){return cur},size:function(){return book.length}};
})();
