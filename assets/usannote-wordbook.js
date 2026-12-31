/* 우산노트 상단 캡슐·설명 창·단어장 v3 — 메인(index.html)·museum 10편·specials 전편 공통
   · 오른쪽 위 1줄 캡슐: [지구본▾ | 단어장 | 소리 | 자막 | 전체화면 | 설정]. 다크 모드와 화면 회전은 설정 안에 있다
     소리·자막·전체화면·회전의 목록과 동작은 assets/usannote-hud.js 의 UsannoteHUD.tools 가 내준다(hud-config.json 의 buttons 로 켜고 끔)
   · 공용 셸(assets/shell)이 붙은 편에서는 셸의 캡슐이 이 캡슐을 대신한다. 상태와 동작은 여기 것을 그대로 쓴다
   · 설명 창: 작품의 원래 설명 전문을 그대로 보여 준다. 머리줄을 끌어 상하좌우로 옮기고, 접거나, 화면 옆 탭(포켓)에 넣을 수 있다
     5초 동안 조작이 없으면 캡슐과 함께 옅어지고(시간·곡선은 hud-config.json), 장면이 바뀌면 다시 나온다. 창을 만지며 읽는 동안에는 사라지지 않는다
   · 단어장 담기(별)는 캡슐의 단어장 창 한 곳에만 있다
   · 단어장 창: 넓은 화면에서는 머리줄을 끌어 띄우고, 모서리로 크기를 바꾸고, 왼쪽·오른쪽 끝에 붙인다(도킹). 폰 세로는 위쪽 손잡이로 높이를, 가로는 안쪽 선으로 폭을 바꾼다
     내려받기 6종: TXT · CSV · PDF(출력 창) · Word · Excel · Anki. Word·Excel·Anki 는 누를 때만 usannote-wordbook-export.js 를 부른다
   · 바로 가기: 담은 항목에서 그 장면으로 간다. 작품은 ?at=항목, 지도는 ?scene=장면 번호
   · 메인은 헤더에 이미 있는 2×2 단추(#hdrBook)에 창만 붙인다. 지도 용어 5개국어는 assets/wordbook/maps.json
   · 단어장·화면 조절·테마·설명 창 자리는 localStorage 에 남는다. 항목 글은 assets/wordbook/*.json (5개국어)
   · 자료를 읽지 못하면 html.uwb-on 이 붙지 않아 원래 카드가 그대로 보인다. ?clean=1 에서는 아무것도 하지 않는다 */
(function(){
'use strict';
var D=document,R=D.documentElement,W=window,Q=null;
try{Q=new URLSearchParams(location.search)}catch(e){}
if(Q&&(Q.get('clean')==='1'||Q.has('card')))return;
var ME=D.currentScript,SLUG=ME.getAttribute('data-work')||'',BASE=new URL('wordbook/',ME.src).href,ROOT=new URL('../',ME.src).href,VER='?v=2';
var K={book:'usannote_wordbook_v1',maps:'usannote_vocab_v1',view:'usannote_wordbook_view_v1',theme:'usannote_wordbook_theme_v1',desc:'usannote_desc_v1',win:'usannote_wordbook_win_v1'};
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
 empty:['아직 담은 항목이 없습니다. 위에 열린 설명의 별을 누르면 여기에 쌓입니다.','Nothing saved yet. Tap the star on the entry above to keep it here.','まだ保存した項目がありません。上の説明の星を押すと、ここにたまります。','尚未收藏任何項目。點一下上方說明的星號，就會存到這裡。','还没有收藏任何项目。点一下上方说明的星号，就会存到这里。'],
 maps:['지도에서 담은 단어 {n}개','{n} words from the maps','地図で保存した単語 {n}件','在地圖收藏的詞語 {n}個','在地图收藏的词语 {n}个'],
 five:['5개국어 뜻','In five languages','5か国語の意味','五種語言對照','五种语言对照'],
 view:['화면 조절','Picture','画面調整','畫面調整','画面调整'],
 sat:['채도','Saturation','彩度','飽和度','饱和度'],
 bri:['밝기','Brightness','明るさ','亮度','亮度'],
 con:['대비','Contrast','コントラスト','對比','对比度'],
 reset:['기본값','Reset','初期値','還原預設','恢复默认'],
 out:['내려받기와 출력','Download and print','ダウンロードと印刷','下載與列印','下载与打印'],
 txt:['텍스트 파일(이 언어)','Text file (this language)','テキストファイル(この言語)','文字檔(此語言)','文本文件(此语言)'],
 csv:['CSV 표(5개국어)','CSV table (5 languages)','CSV表(5か国語)','CSV 表格(五種語言)','CSV 表格(五种语言)'],
 print:['출력 또는 PDF로 저장(이 언어)','Print or save as PDF (this language)','印刷またはPDF保存(この言語)','列印或存成 PDF(此語言)','打印或存为 PDF(此语言)'],
 docx:['워드 문서(이 언어)','Word document (this language)','Word文書(この言語)','Word 文件(此語言)','Word 文档(此语言)'],
 xlsx:['엑셀 표(5개국어)','Excel sheet (5 languages)','Excel表(5か国語)','Excel 試算表(五種語言)','Excel 表格(五种语言)'],
 anki:['Anki 암기 카드(이 언어)','Anki flashcards (this language)','Anki暗記カード(この言語)','Anki 記憶卡(此語言)','Anki 记忆卡(此语言)'],
 go:['바로 가기','Go to scene','この場面へ','前往場景','前往场景'],
 wl:['왼쪽에 붙이기','Dock left','左に固定','停靠左側','停靠左侧'],
 wf:['창 띄우기','Float','ウィンドウ表示','浮動視窗','浮动窗口'],
 wr:['오른쪽에 붙이기','Dock right','右に固定','停靠右側','停靠右侧'],
 wm:['단어장 창 옮기기. 끌거나 방향키를 누르세요','Move the wordbook: drag it or use the arrow keys','単語帳の移動。ドラッグまたは矢印キー','移動單字本：拖曳或按方向鍵','移动单词本：拖动或按方向键'],
 wz:['단어장 창 크기 바꾸기. 끌거나 방향키를 누르세요','Resize the wordbook: drag or use the arrow keys','単語帳の大きさ変更。ドラッグまたは矢印キー','調整單字本大小：拖曳或按方向鍵','调整单词本大小：拖动或按方向键'],
 src:['자료 출처','Sources and credits','出典','資料來源','资料来源'],
 desc:['설명','Description','説明','說明','说明'],
 fold:['설명 접기','Fold description','説明をたたむ','收合說明','收起说明'],
 unfold:['설명 펴기','Unfold description','説明を開く','展開說明','展开说明'],
 dock:['화면 옆에 넣기','Tuck to the side','画面の端にしまう','收到畫面側邊','收到画面侧边'],
 undock:['설명 꺼내기','Bring back the description','説明を取り出す','取出說明','取出说明'],
 move:['설명 창 옮기기. 끌거나 방향키를 누르세요','Move the description: drag it or use the arrow keys','説明の移動。ドラッグまたは矢印キー','移動說明：拖曳或按方向鍵','移动说明：拖动或按方向键'],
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
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 fold:'<path d="M6 9.5l6 6 6-6"/>',
 dock:'<path d="M20 5v14M4 12h11M11 8l4 4-4 4"/>',
 wl:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M10 5v14"/><path d="M5.6 8.500h2M5.600 11.500h2"/>',
 wf:'<rect x="3.5" y="8" width="12" height="11" rx="2"/><path d="M8.500 5h10a2 2 0 0 1 2 2v9"/>',
 wr:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M14 5v14"/><path d="M16.400 8.500h2M16.400 11.500h2"/>',
 go:'<path d="M8 16L17 7M9.500 7H17v7.500"/>',
 text:'<path d="M5 6.5h14M5 12h14M5 17.5h9"/>',
 rotate:'<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 7a6 6 0 0 1 10-2.5M17.5 1.500v3.4h-3.4"/>',
 audio:'<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z"/><path class="uwb-off" d="M16 9.5l5 5M21 9.5l-5 5"/><path class="uwb-yes" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
 cc:'<rect x="2.5" y="5" width="19" height="14" rx="2.6"/><path d="M10.3 10.4a2.3 2.3 0 1 0 0 3.2M17.3 10.4a2.3 2.3 0 1 0 0 3.2"/>',
 fullscreen:'<path class="uwb-off" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="uwb-yes" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
};
function svg(n){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'}
function ibtn(n,k,cls){var b=el('button',cls);b.innerHTML=svg(n);b._k=k;return b}

/* ── 설명 문단: 영화처럼 흐르는 편은 지금 읽는 문단을 따라간다 ── */
function paras(l){return l.d.filter(function(x){return typeof x==='string'})}
function cueAt(cues,now){var k=0;while(k+1<cues.length&&now>=cues[k+1])k++;return k}

/* ── 작품별 연결 ── */
function footTop(){var a=$('#play').getBoundingClientRect().top,b=$('#bar');return b?Math.min(a,b.getBoundingClientRect().top):a}
function film(api,cv){return{canvas:cv||'#gl',foot:footTop,film:1,
 cur:function(){var A=W[api],c=$('#card'),i,ch;if(!A||!A.chapters||c.style.visibility!=='visible')return null;
  ch=A.chapters;for(i=ch.length-1;i>0&&ch[i].start>A.time;i--);
  return{id:ch[i].id,k:cueAt(ch[i].cues,A.time)}},
 playing:function(){return W[api].playing},pause:function(){W[api].pause()},play:function(){W[api].play()}}}
var AD={
'100-inventions-3d':{canvas:'#c',foot:'#foot',
 cur:function(){var A=W.INVENT100,s;if(!A)return null;s=A.info().sel;return s<0?null:{id:A.data[s].k}},
 go:function(id){W.INVENT100.select(id)},
 playing:function(){return W.INVENT100.info().playing},pause:function(){W.INVENT100.stop()},play:function(){W.INVENT100.play()},
 off:function(){return $('#x')},
 more:'#card .reach',tall:1,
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
 off:function(){return $('#pop').hidden?null:$('#pc')}},
'impact-to-humans-3d':{canvas:'#gl',foot:'footer',film:1,
 cur:function(){var A=W.IMPACT,s,i,ch;if(!A||!A.state)return null;s=A.state().story;if(s<9.2)return null;ch=A.chapters;for(i=ch.length-1;i>1&&ch[i].start>s;i--);
  return{id:ch[i].id,y:($('#num').textContent+(li()===1?' ':'')+$('#ago').textContent).trim(),k:ch[i].lines.length?cueAt(ch[i].lines,s):null}},
 playing:function(){return W.IMPACT.state().playing},pause:function(){W.IMPACT.pause()},play:function(){W.IMPACT.play()}},
'naval-battles-12-3d':{canvas:'#gl',foot:'footer',
 panel:function(box){if(R.hasAttribute('data-usn'))return;var n=innerWidth<900,m=$('#mode'),b=$('#tbtn'),h=$('header');if(!m||!b)return;if(n){box.appendChild(m);box.appendChild(b)}else if(m.parentNode!==h){h.appendChild(m);h.appendChild(b)}},
 cur:function(){var A=W.NAVAL;if(!A||!A.DATA||!$('#pn').textContent)return null;var b=A.DATA[A.cur],k=(parseInt($('#pn').textContent,10)||1);
  return{id:b.id,lb:k+'. '}},
 playing:function(){return W.NAVAL.playing},pause:function(){W.NAVAL.pause()},play:function(){W.NAVAL.play()}},
'silkroad-trade-3d':{canvas:'#c',foot:'#bar',
 cur:function(){var A=W.SR;if(!A||!A.ready)return null;return{id:A.st.sel?A.st.sel.id:'s'+A.st.sc}},
 off:function(){return $('#card').hidden?null:$('#card .x')},
 playing:function(){return W.SR.st.play},pause:function(){var b=$('#play');if(W.SR.st.play)b.click()},play:function(){var b=$('#play');if(!W.SR.st.play)b.click()}},
'world-architecture-3d':{canvas:'#c',
 noroom:1,foot:function(){var s=$('#sheet').getBoundingClientRect();return innerWidth<1000&&s.left<innerWidth*.3?s.top:$('#lineup').getBoundingClientRect().top},
 cur:function(){var A=W.MUSEUM;return A&&A.state?{id:A.state.id}:null},
 panel:function(box){var x=$('.xtra');if(x&&(innerWidth<1000))box.appendChild(x);else if(x&&x.parentNode!==$('#ctl'))$('#ctl').appendChild(x)}},
'20000-leagues-3d':film('NAUTILUS'),'divine-comedy-3d':film('COMEDY'),'journey-to-the-west-3d':film('XIYOUJI'),
'chibi-battle-3d':{canvas:'#gl',foot:footTop,film:1,
 cur:function(){var A=W.CHIBI,p,i;if(!A||!A.phases)return null;p=A.phases;for(i=p.length-1;i>0&&p[i].start>A.time;i--);
  return{id:p[i].id,only:A.mode==='h'?0:A.mode==='n'?1:null}},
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
 return WAIT[f]=fetch(BASE+f+'.json'+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){j.map={};j.items.forEach(function(x){j.map[x.id]=x;/* 명언(항목 q, 5개국어): 설명 창·단어장·내려받기가 같은 것을 쓴다. scripts/quotes_manager.py 로만 넣는다 */if(x.q)x.l.forEach(function(l,k){l.q=x.q[k]})});DB[f]=j;return j}).catch(function(){WAIT[f]=null;return null})}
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
var box=el('div','uwb-box'),bDark,bBook=A.home?$('#hdrBook'):ibtn('book','book'),bLang=ibtn('lang','lang'),bSet=ibtn('gear','set'),badge=el('i','uwb-n');
if(!bBook)return;
/* 작품(명작관·스페셜)은 4×2 박스: 다크 · 단어장 · 언어 · 설정 / 전체화면 · 회전 · 소리 · 자막. 목록 쪽은 캡슐: 언어 · 단어장 · 설정(다크 모드는 설정 안) */
var four=!A.home&&!A.list;if(four)R.classList.add('uwb-4x2');
var tools=el('span','uwb-tools'),bRot=null;tools.hidden=true;
box.setAttribute('role','toolbar');bBook.appendChild(badge);if(!A.home)(four?[bBook,bLang,bSet,tools]:[bLang,bBook,tools,bSet]).forEach(function(b){box.appendChild(b)});
bLang.className='uwb-lang';
/* 공용 셸(assets/shell/usn-shell.js)이 이 이름표로 단추를 찾는다 */
if(!A.home){bLang.setAttribute('data-u','lang');bBook.setAttribute('data-u','book');bSet.setAttribute('data-u','set')}
bBook.setAttribute('aria-haspopup','dialog');bLang.setAttribute('aria-haspopup','menu');bLang.setAttribute('aria-expanded','false');bSet.setAttribute('aria-expanded','false');
var pLang=el('div','uwb-pop uwb-langs'),pSet=el('div','uwb-pop uwb-set');pLang.hidden=pSet.hidden=true;
pLang.setAttribute('role','menu');
LN.forEach(function(n,i){var b=el('button','uwb-li',n);b.lang=LT[i];b.setAttribute('role','menuitemradio');b.addEventListener('click',function(){var s=$('#lang')||$('.langsel');if(s){s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))}pop(null);setTimeout(relang,30)});pLang.appendChild(b)});
/* 설정 맨 위: 다크 모드 · 화면 회전 */
function rowBtn(n,k){var b=el('button','uwb-row'),i=el('i'),x=el('span');i.innerHTML=svg(n);x._k=k;b.appendChild(i);b.appendChild(x);return b}
bDark=rowBtn('moon','dark');bDark.setAttribute('data-u','dark');bRot=el('button','uwb-row');bRot.innerHTML='<i>'+svg('rotate')+'</i><span></span>';bRot.hidden=true;bRot.setAttribute('data-u','rotate');
if(four){bDark=ibtn('moon','dark');bDark.setAttribute('data-u','dark');box.insertBefore(bDark,bBook)}
else{var rows=el('div','uwb-rows');rows.appendChild(bDark);rows.appendChild(bRot);pSet.appendChild(rows)}
bRot.addEventListener('click',function(){pop(null);var T0=hudTools();if(T0)T0.act('rotate')});
var h3=el('h3');h3._k='view';pSet.appendChild(h3);pSet.appendChild(tonePanel());
var slot=el('div','uwb-slot');pSet.appendChild(slot);
var links=el('div','uwb-links'),bSrc=el('button','uwb-b'),aHome=el('a','uwb-b');bSrc._k='src';aHome._k='home';
if($('#uwd')){bSrc.addEventListener('click',function(){pop(null);$('#uw').click()});links.appendChild(bSrc)}links.appendChild(aHome);pSet.appendChild(links);
/* 설명 창: 원래 설명 전문. 자리·접힘·포켓은 작품이 바뀌어도 이어진다 */
var chip=el('section','uwb-chip'),cH=el('div','uwb-h'),cT=el('b','uwb-t'),cY=el('span','uwb-y'),cF=ibtn('fold','fold'),cD=ibtn('dock','dock'),cX=ibtn('x','close','uwb-cx'),cB=el('div','uwb-body'),tabB=el('button','uwb-pocket');
chip.hidden=tabB.hidden=true;if(A.film)chip.classList.add('uwb-film');
cH.tabIndex=0;cH.setAttribute('role','group');var cHH=el('div','uwb-hh');cHH.appendChild(cT);cHH.appendChild(cY);cH.appendChild(cHH);cH.appendChild(cX);cH.appendChild(cF);cH.appendChild(cD);chip.appendChild(cH);chip.appendChild(cB);cB.tabIndex=0;
tabB.innerHTML=svg('text')+'<span></span>';
/* 실크로드의 지명은 .pan 이 붙은 상자를 피해 자리를 잡는다 */
if(SLUG==='silkroad-trade-3d'){chip.classList.add('pan');box.classList.add('pan')}
if(!A.film)cT.setAttribute('aria-live','polite');
/* 단어장 창. header·footer 태그는 작품 쪽 규칙(조작 막대 숨김 등)에 걸리므로 쓰지 않는다 */
var dlg=el('dialog','uwb-dlg'),head=el('div','uwb-head'),hT=el('h2'),hX=ibtn('x','close','uwb-x'),tabs=el('div','uwb-tabs'),main=el('div','uwb-main'),now=el('article','uwb-now'),mine=el('section','uwb-mine'),foot=el('div','uwb-foot'),tone=el('details','uwb-tone-d'),sum=el('summary');
hT.id='uwbH';dlg.setAttribute('aria-labelledby','uwbH');head.appendChild(hT);var wb=el('div','uwb-wb'),grip=el('div','uwb-rz');['l','f','r'].forEach(function(m){var b=ibtn('w'+m,'w'+m,'uwb-x');b.setAttribute('data-m',m);wb.appendChild(b)});head.tabIndex=0;head.setAttribute('role','group');grip.tabIndex=0;grip.setAttribute('role','separator');head.appendChild(wb);head.appendChild(hX);hX.setAttribute('autofocus','');tabs.setAttribute('role','tablist');main.id='uwbMain';main.setAttribute('role','tabpanel');main.tabIndex=-1;
LN.forEach(function(n,i){var b=el('button',null,n);b.setAttribute('role','tab');b.setAttribute('aria-controls','uwbMain');b.lang=LT[i];b.addEventListener('click',function(){tab=i;draw()});tabs.appendChild(b)});
tabs.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?4:0;if(!d)return;e.preventDefault();tab=(tab+d)%5;draw();tabs.children[tab].focus()});
sum._k='view';tone.appendChild(sum);tone.appendChild(tonePanel());
var acts=el('div','uwb-acts'),bT=el('button','uwb-b','TXT'),bC=el('button','uwb-b','CSV'),bP=el('button','uwb-b','PDF'),bW=el('button','uwb-b','Word'),bE=el('button','uwb-b','Excel'),bA=el('button','uwb-b','Anki'),ALL=[bT,bC,bP,bW,bE,bA];
acts.setAttribute('role','group');['txt','csv','print','docx','xlsx','anki'].forEach(function(k,i){ALL[i]._h=k;ALL[i].setAttribute('data-f',k);acts.appendChild(ALL[i])});
main.appendChild(now);main.appendChild(mine);foot.appendChild(tone);foot.appendChild(acts);[head,tabs,main,foot,grip].forEach(function(x){dlg.appendChild(x)});
var toast=el('p','uwb-toast');toast.setAttribute('role','status');
(A.home?[dlg,toast]:[box,pLang,pSet,chip,tabB,dlg,toast]).forEach(function(x){ui.appendChild(x)});D.body.appendChild(ui);
/* 뒤에 있는 3D 화면의 단축키·끌기와 섞이지 않게 막는다 */
['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','wheel','keydown','keyup','click','dblclick'].forEach(function(k){ui.addEventListener(k,function(e){if(k==='keydown'&&e.key==='Escape')pop(null);e.stopPropagation()},{passive:true})});
D.addEventListener('pointerdown',function(e){if(!(e.target.closest&&e.target.closest('.uwb-pop,.uwb-box')))pop(null)},{capture:true,passive:true});

var tS=0;function say(m){toast.textContent=m;toast.classList.add('on');(dlg.open?dlg:ui).appendChild(toast);clearTimeout(tS);tS=setTimeout(function(){toast.classList.remove('on')},2600)}
function pop(p){[[pLang,bLang],[pSet,bSet]].forEach(function(x){var on=x[0]===p&&x[0].hidden;x[0].hidden=!on;x[1].setAttribute('aria-expanded',on?'true':'false')});if(p===pSet&&A.panel)A.panel(slot)}
bLang.addEventListener('click',function(){pop(pLang)});/* ⚙ 는 연표·범례·화질이 든 공용 셸의 설정 창을 열고, 화면 색 조절·자료 출처 창은 그 안에서 연다 */
var SH=four&&W.USHELL;if(SH)SH.picture=function(){pop(pSet)};
bSet.addEventListener('click',function(){if(SH&&SH.settings&&pSet.hidden){pop(null);SH.settings(bSet)}else pop(pSet)});
tools.addEventListener('click',function(){pop(null)});

/* ── 테마 ── */
function theme(){var l=A.home?R.getAttribute('data-theme')!=='dark':get(K.theme,'dark')==='light';R.classList.toggle('uwb-light',l);if(A.home)return;bDark.setAttribute('aria-pressed',l?'false':'true');(four?bDark:bDark.firstChild).innerHTML=svg(l?'sun':'moon')}
if(!A.home)bDark.addEventListener('click',function(){var l=!R.classList.contains('uwb-light');if(!put(K.theme,l?'light':'dark')){R.classList.toggle('uwb-light',l);bDark.setAttribute('aria-pressed',l?'false':'true');(four?bDark:bDark.firstChild).innerHTML=svg(l?'sun':'moon')}else theme()});

/* ── 캡슐의 소리 · 자막 · 전체화면 (usannote-hud.js) ── */
function hudTools(){var H=W.UsannoteHUD;return H&&H.tools?H.tools():null}
var tSig='';
function paintTools(){
 var X=hudTools();if(!X||A.home)return;
 var L=X.list.filter(function(x){return four||x.k!=='rotate'}),r=X.list.filter(function(x){return x.k==='rotate'})[0],order=four?['fullscreen','rotate','audio','cc']:['audio','cc','fullscreen'],k;
 L.sort(function(a,b){return order.indexOf(a.k)-order.indexOf(b.k)});
 bRot.hidden=!r;if(r)bRot.lastChild.textContent=r.label;
 k=L.map(function(x){return x.k}).join();
 if(k!==tSig){tSig=k;tools.textContent='';L.forEach(function(x){var b=el('button','uwb-tool');b.setAttribute('data-k',x.k);b.innerHTML=svg(x.k);b.addEventListener('click',function(){var Y=hudTools();if(Y)Y.act(x.k)});tools.appendChild(b)});tools.hidden=!L.length;measure()}
 L.forEach(function(x,i){var b=tools.children[i];if(b.title!==x.label){b.title=x.label;b.setAttribute('aria-label',x.label)}if(x.on!==null)b.setAttribute('aria-pressed',x.on?'true':'false')})}
addEventListener('usannote:hud-tools',paintTools);
/* 캡슐 폭을 재서 제목이 겹치지 않게 비워 둔다 */
function measure(){if(four)return;if(R.hasAttribute('data-usn')){if(measure.w){measure.w='';R.style.removeProperty('--ub-w')}return}var w=box.offsetWidth+'px';if(w!==measure.w&&box.offsetWidth){measure.w=w;R.style.setProperty('--ub-w',w)}}
if(!A.home)addEventListener('resize',measure);

/* ── 설명 창 ── */
var cur=null,sig='',lastH=-1,kSig='',peekT=0,hold=false;
/* 자리: 화면 종류(세로 s · 가로 l · 넓은 화면 d)마다 따로 기억한다. x·y 는 움직일 수 있는 폭에 대한 비율이라 화면 크기가 바뀌어도 밖으로 나가지 않는다 */
var P=get(K.desc,{});if(!P||typeof P!=='object'||Array.isArray(P))P={};
if(['open','fold','pocket'].indexOf(P.m)<0)P.m='open';if(P.side!=='l')P.side='r';if(!P.at||typeof P.at!=='object')P.at={};
function kind(){return innerWidth>=1000&&innerHeight>520?'d':innerWidth>innerHeight?'l':'s'}
function spotOf(){var a=P.at[kind()];return Array.isArray(a)&&a[0]>=0&&a[0]<=1&&a[1]>=0&&a[1]<=1?a:null}
function floorY(){return R.classList.contains('mhud-cc')?D.body.getBoundingClientRect().bottom:innerHeight}
function setMode(m,side){P.m=m;if(side)P.side=side;put(K.desc,P);mode();place();if(m==='pocket')tabB.focus({preventScroll:true})}
function mode(){
 var x=!!cur,k=P.m==='pocket';chip.hidden=!x||k;tabB.hidden=!x||!k;
 chip.classList.toggle('uwb-fold',P.m==='fold');cF.setAttribute('aria-expanded',P.m==='fold'?'false':'true');
 cF._k=P.m==='fold'?'unfold':'fold';cF.title=t(cF._k);cF.setAttribute('aria-label',t(cF._k));
 tabB.classList.toggle('uwb-l',P.side==='l')}
function tick(force){
 if(A.list||D.hidden&&!force||!DB[SLUG])return;
 var c=null;try{c=A.cur()}catch(e){}
 var x=c&&item(SLUG,c.id),had=!!cur;cur=x?{p:SLUG,id:c.id}:null;if(had!==!!x)mode();
 if(x){var i=li(),l=x.l[i],y=c.y||l.y,rl=$('.usan-relic'),tail=A.more&&$(A.more),k=[i,c.id,c.only,rl?rl.textContent:'',tail?tail.textContent:''].join('|');
  if(cY.textContent!==y)cY.textContent=y;
  if(k!==sig){var fresh=sig.split('|')[1]!==String(c.id);sig=k;kSig='';if(cT.textContent!==l.t)cT.textContent=l.t;tabB.lastChild.textContent=l.t;tabB.setAttribute('aria-label',t('undock')+': '+l.t);tabB.title=t('undock');
   cB.textContent='';cB.lang=LT[i];blocks(cB,c.only==null?l:{q:l.q,d:l.d.filter(function(z,n){return n===c.only})});if(tail&&tail.textContent.trim())cB.appendChild(el('p',null,tail.textContent.trim()));extras(cB,x,c.id,i);
   /* 작품별 그림(assets/inventions/figure.js)이 받는 신호. 단어장 창과 같은 모양의 자리를 내준다 */
   if(A.tall){cB.classList.add('uwb-now');cB.insertBefore(el('div','uwb-hd'),cB.firstChild);W.dispatchEvent(new CustomEvent('uwb:draw',{detail:{p:SLUG,id:c.id,l:l,lang:i,ui:i,now:cB}}))}
   cB.scrollTop=0;cX.hidden=!(A.off&&A.off());
   var mm=$('#mu-more>span');if(mm)mm.textContent=i+c.id;if(fresh)peek()}
  follow(c)}
 else sig='';
 place()}
/* 지금 읽는 문단을 창 안에서 따라간다. 방문자가 창을 만지는 동안에는 움직이지 않는다 */
function follow(c){
 var k=c.lb||(c.k==null?'':'p'+c.k);if(k===kSig)return;kSig=k;
 var a=[].slice.call(cB.querySelectorAll('p:not(.uwb-meta):not(.uwb-lb)')),b=[].slice.call(cB.querySelectorAll('.uwb-lb')),e=c.lb?b.filter(function(p){return p.firstChild.textContent.indexOf(c.lb)===0})[0]:c.k==null?null:a[Math.min(c.k,a.length-1)];
 a.concat(b).forEach(function(p){p.classList.toggle('uwb-nowp',p===e)});cB.classList.toggle('uwb-along',!!e);
 if(e&&!hold)cB.scrollTop=e===a[0]?0:Math.max(0,e.offsetTop-6)}
/* 조작 막대가 숨어 있는 동안 장면이 바뀌면 설명만 잠깐 나왔다가 다시 옅어진다 */
function peek(){var U=W.UsannoteHUD;if(U&&U.afterLoad&&R.classList.contains('usl'))U.afterLoad(peek);var ms=W.UsannoteHUD&&W.UsannoteHUD.fadeMs?W.UsannoteHUD.fadeMs():5000;clearTimeout(peekT);if(!isFinite(ms))return;chip.classList.add('uwb-peek');peekT=setTimeout(function(){chip.classList.remove('uwb-peek')},ms)}
function limits(){var w=chip.offsetWidth,h=chip.offsetHeight,F=floorY(),top=box.getBoundingClientRect().bottom+6;if(box.offsetParent===null&&!box.offsetHeight)top=8;return{x0:8,x1:Math.max(8,innerWidth-w-8),y0:Math.min(top,F-h-8),y1:Math.max(8,F-h-8)}}
function place(){
 if(measure.w&&R.hasAttribute('data-usn'))measure();
 var f=A.foot,y=typeof f==='function'?f():($(f)||D.body).getBoundingClientRect().top,F=floorY(),s=spotOf(),portrait=kind()==='s',maxH;
 /* 자막을 켜면 body 가 자막 띠만큼 짧아진다(usannote-hud.js) */
 var b=Math.max(8,Math.round(F-y+8));
 if(!A.list&&!A.home){
  maxH=portrait?Math.max(140,Math.min(A.tall?300:230,Math.round(F*(A.tall?.34:.25)))):kind()==='d'?Math.min(A.tall?430:300,Math.round(F*(A.tall?.48:.34))):Math.max(96,Math.min(172,Math.round(F-b-62)));
  if(place.m!==maxH){place.m=maxH;R.style.setProperty('--uwb-m',maxH+'px')}
  /* 기본 자리에 펴 둔 동안에만 3D 구도가 창 높이를 비켜 간다. 높이는 글 길이와 상관없이 일정해 장면이 바뀌어도 화면이 흔들리지 않는다 */
  var h=!cur||s||P.m==='pocket'||A.noroom||!portrait?0:P.m==='fold'?46:maxH;
  if(h!==lastH){lastH=h;R.style.setProperty('--uwb-h',h+'px');later()}
  if(s&&!chip.hidden&&!drag){var L=limits();chip.style.left=Math.round(L.x0+s[0]*(L.x1-L.x0))+'px';chip.style.top=Math.round(L.y0+s[1]*(L.y1-L.y0))+'px'}
  chip.classList.toggle('uwb-free',!!s||!!drag);if(!s&&!drag)chip.style.left=chip.style.top='';
  var u=chip.hidden||s||drag||!portrait?0:chip.offsetHeight;if(place.u!==u){place.u=u;R.style.setProperty('--uwb-u',u+'px')}
  /* 넓은 화면·가로 화면의 기본 자리(왼쪽 아래)에 있을 때의 높이: 같은 자리의 큰 연도가 비켜 선다 */
  var lh=chip.hidden||s||drag||portrait?0:chip.offsetHeight;if(place.l!==lh){place.l=lh;R.style.setProperty('--uwb-l',lh+'px')}}
 b+='px';if(b!==place.b){place.b=b;R.style.setProperty('--uwb-b',b)}}
/* 끌어 옮기기: 화면 밖으로 창의 1/3 넘게 밀면 그쪽 옆 탭으로 들어간다 */
var drag=null;
cH.addEventListener('pointerdown',function(e){if(e.button||e.target.closest('button'))return;var r=chip.getBoundingClientRect();drag={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top,x:e.clientX,y:e.clientY,go:false};try{cH.setPointerCapture(e.pointerId)}catch(x){}});
cH.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id)return;
 if(!drag.go){if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)<7)return;drag.go=true;chip.style.width=chip.offsetWidth+'px';chip.classList.add('uwb-free','uwb-drag')}
 var L=limits(),x=e.clientX-drag.dx,y=Math.max(L.y0,Math.min(L.y1,e.clientY-drag.dy)),w=chip.offsetWidth;chip.style.left=x+'px';chip.style.top=y+'px';
 var out=x<0?-x:x+w-innerWidth;drag.out=out>w/3?(x<0?'l':'r'):'';chip.classList.toggle('uwb-tuck',!!drag.out)});
function drop(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;chip.style.width='';chip.classList.remove('uwb-drag','uwb-tuck');if(!d.go)return;
 if(d.out&&e.type==='pointerup'){setMode('pocket',d.out);return}
 var r=chip.getBoundingClientRect(),L=limits();park(r.left,r.top,L)}
function park(x,y,L){P.at[kind()]=[L.x1>L.x0?Math.max(0,Math.min(1,(x-L.x0)/(L.x1-L.x0))):0,L.y1>L.y0?Math.max(0,Math.min(1,(y-L.y0)/(L.y1-L.y0))):0];put(K.desc,P);place()}
['pointerup','pointercancel','lostpointercapture'].forEach(function(k){cH.addEventListener(k,drop)});
function homeSpot(){delete P.at[kind()];put(K.desc,P);place()}
cH.addEventListener('dblclick',function(e){if(!e.target.closest('button'))homeSpot()});
cH.addEventListener('keydown',function(e){if(e.target!==cH)return;var d={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key],r;if(e.key==='Home'){e.preventDefault();homeSpot()}if(!d)return;e.preventDefault();r=chip.getBoundingClientRect();park(r.left+d[0],r.top+d[1],limits())});
cF.addEventListener('click',function(){setMode(P.m==='fold'?'open':'fold')});
cD.addEventListener('click',function(){var r=chip.getBoundingClientRect();setMode('pocket',r.left+r.width/2<innerWidth/2-1?'l':'r')});
tabB.addEventListener('click',function(){setMode('open');cH.focus({preventScroll:true})});
/* 창 안을 만지며 읽는 동안에는 사라지지 않는다. 창 밖을 누르면 다시 5초를 센다 */
cB.addEventListener('pointerdown',function(){hold=true;chip.classList.add('uwb-hold')});cB.addEventListener('wheel',function(){hold=true;chip.classList.add('uwb-hold')},{passive:true});
D.addEventListener('pointerdown',function(e){if(hold&&!(e.target.closest&&e.target.closest('.uwb-chip'))){hold=false;chip.classList.remove('uwb-hold')}},{capture:true,passive:true});
function star(b,p,id){var on=at(p,id)>=0;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',t(on?'del':'add'));b.title=t(on?'del':'add')}
var lt=0;function later(){clearTimeout(lt);lt=setTimeout(function(){W.dispatchEvent(new Event('resize'))},60)}
cX.addEventListener('click',function(){var b=A.off&&A.off();if(b){b.click();sig='';tick()}});
bBook.addEventListener('click',function(){pop(null);if(dlg.open)shut();else open(cur)});

/* ── 단어장 창 ── */
var tab=0,shown=null,held=false,opened={};
function open(c){
 shown=c?{p:c.p,id:c.id}:null;tab=li();held=false;opened={};
 try{if(A.playing&&A.playing()){A.pause();held=true}}catch(e){}
 book=norm(get(K.book,[]));sync();draw();main.scrollTop=0;R.classList.add('uwb-open');wplace();
 /* 넓은 화면의 작품에서는 뒤의 3D 를 만질 수 있게 가리지 않고 연다. 폰과 메인은 원래대로 뒤를 멈춘다 */
 if(!dlg.open){var free=A.home||wkind()!=='d'||!dlg.show;if(free&&dlg.showModal)dlg.showModal();else if(dlg.show)dlg.show();else dlg.setAttribute('open','')}
 var f={};book.forEach(function(b){f[fileOf(b.p,b.id)]=1});Promise.all(Object.keys(f).map(loadFile).concat(loadGloss())).then(function(){if(dlg.open)sync()})}
function shut(){dlg.close?dlg.close():dlg.removeAttribute('open')}
dlg.addEventListener('close',function(){R.classList.remove('uwb-open');if(held){held=false;try{A.play()}catch(e){}}tick()});
dlg.addEventListener('click',function(e){if(e.target!==dlg)return;var r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut()});hX.addEventListener('click',shut);
/* 별을 누르면 목록이 새로 그려져 초점이 창 밖으로 나간다. 그때도 Esc 로 닫힌다 */
D.addEventListener('keydown',function(e){if(e.key==='Escape'&&dlg.open&&(dlg.contains(D.activeElement)||D.activeElement===D.body)){e.preventDefault();shut();bBook.focus({preventScroll:true})}});

/* ── 단어장 창의 자리와 크기 ── d 넓은 화면(띄우기·도킹·크기) · l 낮은 가로(도킹·폭) · s 폰 세로(아래에서 올라오는 창·높이)
   m: l 왼쪽 도킹 · r 오른쪽 도킹 · f 띄움. x·y 는 움직일 수 있는 폭에 대한 비율이라 화면 크기가 바뀌어도 밖으로 나가지 않는다 */
var G=get(K.win,{});if(!G||typeof G!=='object'||Array.isArray(G))G={};
if(['l','r','f'].indexOf(G.m)<0)G.m='r';
function num(v,a,b,d){return typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):d}
function wkind(){return innerWidth<=700&&innerHeight>=innerWidth?'s':innerHeight<=520?'l':'d'}
function wplace(){
 var k=wkind(),W0=innerWidth,H0=innerHeight,m=k==='s'?'s':k==='l'&&G.m==='f'?'r':G.m,c=dlg.style;
 dlg.setAttribute('data-win',m);wb.hidden=k==='s';wb.children[1].hidden=k!=='d';
 [].forEach.call(wb.children,function(b){b.setAttribute('aria-pressed',b.getAttribute('data-m')===m?'true':'false')});
 c.left=c.top=c.right=c.bottom=c.width=c.height='';
 if(m==='s')c.height=Math.round(num(G.s,.4,.94,.74)*H0)+'px';
 else if(m==='f'){var w=Math.round(num(G.w,340,W0-24,Math.min(460,W0-24))),h=Math.round(num(G.h,320,H0-24,Math.min(620,H0-24)));
  c.width=w+'px';c.height=h+'px';c.left=Math.round(8+num(G.x,0,1,.94)*(W0-w-16))+'px';c.top=Math.round(8+num(G.y,0,1,.4)*(H0-h-16))+'px';c.right=c.bottom='auto'}
 else c.width=Math.round(num(G.d,320,Math.max(320,W0*.7),Math.min(480,W0)))+'px';
 grip.setAttribute('aria-orientation',m==='s'?'horizontal':'vertical')}
function wsave(){put(K.win,G);wplace()}
function wspot(x,y){var r=dlg.getBoundingClientRect(),a=innerWidth-r.width-16,b=innerHeight-r.height-16;G.x=a>0?num((x-8)/a,0,1,0):0;G.y=b>0?num((y-8)/b,0,1,0):0}
[].forEach.call(wb.children,function(b){b.addEventListener('click',function(){G.m=b.getAttribute('data-m');wsave()})});
/* 끌기: 머리줄은 옮기기, 손잡이는 크기. 화면 왼쪽·오른쪽 끝까지 끌면 그쪽에 붙는다 */
function dragOn(h,start,move,end){var p=null;
 h.addEventListener('pointerdown',function(e){if(p||e.button||e.target.closest('button'))return;var r=dlg.getBoundingClientRect();p={id:e.pointerId,x:e.clientX,y:e.clientY,r:r,go:false};if(!start(p)){p=null;return}try{h.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
 h.addEventListener('pointermove',function(e){if(!p||e.pointerId!==p.id)return;if(!p.go&&Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)<6)return;p.go=true;dlg.classList.add('uwb-wdrag');move(e,p)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){h.addEventListener(n,function(e){if(!p||e.pointerId!==p.id)return;var q=p;p=null;dlg.classList.remove('uwb-wdrag');dlg.removeAttribute('data-snap');if(q.go){end(e,q);put(K.win,G)}wplace()})})}
dragOn(head,function(){return wkind()==='d'},function(e,p){
 if(G.m!=='f'){G.m='f';wplace();var r=dlg.getBoundingClientRect();p.dx=Math.min(r.width-60,Math.max(40,(p.x-p.r.left)/p.r.width*r.width));p.dy=p.y-p.r.top}
 if(p.dx==null){p.dx=p.x-p.r.left;p.dy=p.y-p.r.top}
 wspot(e.clientX-p.dx,e.clientY-p.dy);wplace();p.snap=e.clientX<18?'l':e.clientX>innerWidth-18?'r':'';if(p.snap)dlg.setAttribute('data-snap',p.snap);else dlg.removeAttribute('data-snap')},
 function(e,p){if(p.snap&&e.type==='pointerup')G.m=p.snap});
function sizeBy(m,r,dx,dy){
 if(m==='s')G.s=num((r.height-dy)/innerHeight,.4,.94,.74);
 else if(m==='f'){G.w=num(r.width+dx,340,innerWidth-r.left-8,460);G.h=num(r.height+dy,320,innerHeight-r.top-8,620);wplace();wspot(r.left,r.top)}
 else G.d=num(r.width+(m==='r'?-dx:dx),320,Math.max(320,innerWidth*.7),480);
 wplace()}
dragOn(grip,function(){return true},function(e,p){sizeBy(dlg.getAttribute('data-win'),p.r,e.clientX-p.x,e.clientY-p.y)},function(){});
function arrows(e){return{ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key]}
head.addEventListener('keydown',function(e){var d=e.target===head&&wkind()==='d'&&arrows(e),r;if(!d)return;e.preventDefault();r=dlg.getBoundingClientRect();G.m='f';wplace();wspot(r.left+d[0],r.top+d[1]);wsave()});
grip.addEventListener('keydown',function(e){var d=arrows(e);if(!d)return;e.preventDefault();sizeBy(dlg.getAttribute('data-win'),dlg.getBoundingClientRect(),d[0],d[1]);put(K.win,G)});
addEventListener('resize',function(){if(dlg.open)wplace()});

/* ── 바로 가기 ── */
function jump(id){
 try{var n=/^s(\d+)$/.exec(id),find=function(a,k){return a.filter(function(c){return c.id===id})[k||0]},c;
  if(A.go){A.go(id);return true}
  switch(SLUG){
   case'cosmic-zoom':W.COSMIC.pause();W.COSMIC.setScale(find(W.COSMIC.stages).S);return true;
   case'impact-to-humans-3d':c=find(W.IMPACT.chapters);W.IMPACT.seek(c.start+(c.lines[0]>c.start?c.lines[0]-c.start:0)+.6);return true;
   case'earth-time-machine-3d':c=find(W.GTM.stops());if(!c)return false;W.GTM.seek(c.T+1);return true;
   case'naval-battles-12-3d':W.NAVAL.go(W.NAVAL.DATA.map(function(x){return x.id}).indexOf(id),0,false);return true;
   case'silkroad-trade-3d':if(n)W.SR.go(+n[1],true);else W.SR.pick(id);return true;
   case'world-architecture-3d':W.MUSEUM.go(id);return true;
   case'chibi-battle-3d':W.CHIBI.seek(find(W.CHIBI.phases).start+.6);return true;
   case'20000-leagues-3d':case'divine-comedy-3d':case'journey-to-the-west-3d':var F=W.NAUTILUS||W.COMEDY||W.XIYOUJI;c=find(F.chapters);F.seek((c.cues&&c.cues.length?Math.max(c.cues[0],c.start):c.start)+1.2);return true}
  if(n&&W.__S){W.__S.go(+n[1]);return true}}catch(e){}
 return false}
/* ?at=항목: 작품이 준비될 때까지 기다렸다가 그 장면으로 간다. 방문자가 먼저 화면을 만지면 그만둔다 */
function arrive(id){
 if(!item(SLUG,id)||fileOf(SLUG,id)!==SLUG)return;var n=0,stop=function(){n=1e9},iv;
 addEventListener('pointerdown',stop,{once:true,capture:true});
 iv=setInterval(function(){var c=null;try{c=A.cur()}catch(e){}if(c&&c.id===id||n++>120){clearInterval(iv);removeEventListener('pointerdown',stop,{capture:true});return}if(n%3===1&&!R.classList.contains('usl'))jump(id)},400)}
function goBtn(href,id,name){var a=el('a','uwb-b uwb-go');a.innerHTML=svg('go')+'<span></span>';a.lastChild.textContent=t('go');a.lang=LT[li()];a.href=href;a.setAttribute('aria-label',name+', '+t('go'));
 if(id)a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||!jump(id))return;e.preventDefault();if(dlg.matches(':modal'))shut();tick()});return a}
function langQ(){return'lang='+LC[li()]}

function blocks(to,l){
 var m=null;l.d.forEach(function(x){
  if(typeof x!=='string'&&x.length===1){if(!m){m=el('p','uwb-meta');to.appendChild(m)}m.appendChild(el('span',null,x[0]));return}
  m=null;var p=el('p',typeof x==='string'?null:'uwb-lb');
  if(typeof x!=='string'){p.appendChild(el('b',null,x[0]));x=x[1]}
  x.split('\n').forEach(function(s,k){if(k)p.appendChild(el('br'));p.appendChild(D.createTextNode(s))});to.appendChild(p)});
 if(l.q){var qf=el('figure','uwb-q'),qc=el('figcaption');qf.appendChild(el('blockquote',null,l.q.text));qc.appendChild(el('b',null,l.q.who));qc.appendChild(el('span',null,l.q.cap));qf.appendChild(qc);to.appendChild(qf)}}
/* 이어진 항목 단추와 유물 3D 단추: 설명 창과 단어장 창이 함께 쓴다 */
function extras(to,x,id,L,inDlg){
 var i=li(),f=DB[SLUG];
 if(x.rel&&f.h)x.rel.forEach(function(r,k){if(!r.length)return;var g=el('div','uwb-rel');g.appendChild(el('h4',null,f.h[L][k]));r.forEach(function(id2){var b=el('button','uwb-b',f.map[id2].l[L].t);b.addEventListener('click',function(){A.go(id2);if(inDlg){shown={p:SLUG,id:id2};draw();main.scrollTop=0}tick()});g.appendChild(b)});to.appendChild(g)});
 if(A.again&&x.rel&&x.rel[0].concat(x.rel[1]).length){var ag=el('button','uwb-b uwb-ag',t('again'));ag.lang=LT[i];ag.addEventListener('click',function(){if(inDlg)shut();A.again()});to.appendChild(ag)}
 /* 유물 3D 단추(relic-link.js)는 숨은 원래 카드 안에 붙으므로 여기로 불러낸다 */
 var rl=$('.usan-relic');if(rl&&cur&&cur.id===id){var rg=el('div','uwb-rel');rg.lang=LT[i];rg.appendChild(el('h4',null,(rl.querySelector('span')||rl).textContent));[].forEach.call(rl.querySelectorAll('button'),function(o){var b=el('button','uwb-b',o.textContent);b.addEventListener('click',function(){if(inDlg)shut();o.click()});rg.appendChild(b)});to.appendChild(rg)}}
function draw(){
 var L=tab,i=li();hT.textContent=t('book');
 [].forEach.call(tabs.children,function(b,k){var on=k===L;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1});
 now.textContent='';now.lang=mine.lang=LT[L];now.hidden=!shown;
 if(shown){var x=item(shown.p,shown.id),f=DB[fileOf(shown.p,shown.id)];if(x){
  var l=x.l[L],hd=el('div','uwb-hd'),tt=el('div'),s=el('button','uwb-star');tt.appendChild(el('h3',null,l.t));tt.appendChild(el('p','uwb-yr',l.y));s.innerHTML=svg('star')+'<span></span>';s.lastChild.textContent=t('book');star(s,shown.p,shown.id);s.addEventListener('click',function(){toggle(shown.p,shown.id)});
  hd.appendChild(tt);hd.appendChild(s);now.appendChild(hd);blocks(now,l);
  if(shown.p===SLUG)extras(now,x,shown.id,L,true);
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
   var ev=fileOf(b.p,b.id)!==b.p;z.appendChild(d);z.appendChild(goBtn(ROOT+b.d+'/'+b.p+'.html?'+langQ()+(ev?'':'&at='+encodeURIComponent(b.id)),b.p===SLUG&&!ev?b.id:null,l.t));z.appendChild(m);li2.appendChild(q);li2.appendChild(z);
   if(on){var X=item(b.p,b.id);if(X){var w=el('div','uwb-full');blocks(w,X.l[L]);li2.appendChild(w)}}ul.appendChild(li2)});mine.appendChild(ul)});
 var ex=extra();if(ex.length){var eh=el('h3','uwb-exh',t('maps',ex.length));eh.lang=LT[i];mine.appendChild(eh);var eu=el('ul');ex.forEach(function(x){var w=word(x,L),e=el('li'),q=el('div'),z=el('div','uwb-ra'),d=el('button','uwb-star');q.appendChild(el('b',null,w.t));if(w.ctx)q.appendChild(el('span','uwb-yr',w.ctx));if(w.d)q.appendChild(el('p',null,w.d));d.innerHTML=svg('star');d.setAttribute('aria-pressed','true');d.setAttribute('aria-label',w.t+', '+t('del'));d.addEventListener('click',function(){dropWord(x.ts);sync()});z.appendChild(d);if(x.g)z.appendChild(goBtn(ROOT+x.g.m+'-map.html?scene='+x.g.n+'&'+langQ(),null,w.t));e.appendChild(q);e.appendChild(z);eu.appendChild(e)});mine.appendChild(eu)}
 ALL.forEach(function(b){b.disabled=!book.length&&!ex.length})}
function groups(){var o={},r=[];book.forEach(function(b){if(!o[b.p]){o[b.p]=[];r.push(o[b.p])}o[b.p].push(b)});return r}
function sync(){tick(true);var n=book.length+extra().length;badge.textContent=n||'';badge.hidden=!n;bBook.setAttribute('aria-label',t('book')+', '+t('mine',n));if(dlg.open)draw()}

/* ── 내려받기·출력 ── */
function ready(){var f={};book.forEach(function(b){f[fileOf(b.p,b.id)]=1});var k=Object.keys(f);return Promise.all(k.map(loadFile)).then(function(r){if(r.some(function(x){return!x})){say(t('fail'));throw 0}return loadGloss()})}
function lines(l){return l.d.map(function(x){return typeof x==='string'?x:x.length===1?x[0]:x[0]+': '+x[1]}).concat(l.q?['“'+l.q.text+'” — '+l.q.who+'. '+l.q.cap]:[])}
function full(b){return item(b.p,b.id)||{l:b.l.map(function(l){return{t:l.t,y:l.y,s:l.s,d:[l.s]}})}}
function save(name,type,s){var u=URL.createObjectURL(new Blob(['\ufeff'+s],{type:type+';charset=utf-8'})),a=el('a');a.href=u;a.download=name;ui.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
bT.addEventListener('click',function(){ready().then(function(){var L=tab,o=[T.book[L]+' · '+LN[L],''];groups().forEach(function(g){o.push('['+g[0].w[L]+']','');g.forEach(function(b){var l=full(b).l[L];o.push(l.t,l.y);lines(l).forEach(function(x){o.push(x)});o.push('')})});var ex=extra();if(ex.length){o.push('['+T.maps[L].replace('{n}',ex.length)+']','');ex.forEach(function(x){var w=word(x,L);o.push(w.t);if(w.ctx)o.push(w.ctx);if(w.d)o.push(w.d);o.push('')})}save('usannote-wordbook-'+LC[L]+'.txt','text/plain',o.join('\n').replace(/\n/g,'\r\n'))}).catch(function(){})});
/* 다섯 언어를 옆으로 놓은 표. CSV 와 Excel 이 함께 쓴다 */
function table5(){var i=li(),h=[],o;LN.forEach(function(n){['wk','ti','yr','co','tx'].forEach(function(k){h.push(T[k][i]+' ('+n+')')})});
 o=[h];book.forEach(function(b){var x=full(b),r=[];x.l.forEach(function(l,k){r.push(b.w[k],l.t,l.y,l.s,lines(l).join('\n'))});o.push(r)});
 extra().forEach(function(x){var r=[];LN.forEach(function(n,k){var w=word(x,k);r=r.concat(x.g||k===i?[w.ctx||'',w.t,'','',w.d||'']:['','','','',''])});o.push(r)});return o}
bC.addEventListener('click',function(){ready().then(function(){var q=function(s){s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};save('usannote-wordbook.csv','text/csv',table5().map(function(r){return r.map(q).join(',')}).join('\r\n'))}).catch(function(){})});
/* Word · Excel · Anki: 파일을 만드는 코드는 누를 때만 읽는다 */
var xl=null;function lib(){return xl=xl||new Promise(function(ok,no){var c=el('script');c.src=new URL('../usannote-wordbook-export.js?v=1',BASE).href;c.onload=function(){W.USAN_WBX?ok(W.USAN_WBX):no()};c.onerror=function(){xl=null;c.remove();no()};D.head.appendChild(c)})}
function blob(name,b){var u=URL.createObjectURL(b),a=el('a');a.href=u;a.download=name;ui.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
/* 이 언어로 묶은 항목: [{h:작품 이름, a:[{t,y,d:[문단]}]}] */
function sheet(L){var o=groups().map(function(g){return{h:g[0].w[L],a:g.map(function(b){var l=full(b).l[L];return{t:l.t,y:l.y,s:l.s,d:lines(l)}})}}),ex=extra();
 if(ex.length)o.push({h:T.maps[L].replace('{n}',ex.length),a:ex.map(function(x){var w=word(x,L);return{t:w.t,y:w.ctx||'',s:w.d||'',d:w.d?[w.d]:[]}})});return o}
function make(b,f){b.addEventListener('click',function(){ready().then(lib).then(f).catch(function(e){if(e!==0)say(t('fail'))})})}
make(bW,function(X){var L=tab;blob('usannote-wordbook-'+LC[L]+'.docx',X.docx(T.book[L]+' · '+LN[L],sheet(L),['ko-KR','en-US','ja-JP','zh-TW','zh-CN'][L]))});
make(bE,function(X){blob('usannote-wordbook.xlsx',X.xlsx(T.book[li()],table5()))});
make(bA,function(X){var L=tab;blob('usannote-wordbook-anki-'+LC[L]+'.txt',X.anki(sheet(L),T.book[L]))});
var pr=null;function unprint(){R.classList.remove('uwb-printing');if(pr){pr.remove();pr=null}}
addEventListener('afterprint',unprint);
bP.addEventListener('click',function(){ready().then(function(){unprint();var L=tab;pr=el('div');pr.id='uwbPrint';pr.lang=LT[L];pr.appendChild(el('h1',null,T.book[L]+' · '+LN[L]));var c=el('div','uwb-cols');
 groups().forEach(function(g){c.appendChild(el('h2',null,g[0].w[L]));g.forEach(function(b){var l=full(b).l[L],a=el('article');a.appendChild(el('h3',null,l.t));a.appendChild(el('p','uwb-yr',l.y));blocks(a,l);c.appendChild(a)})});
 var ex=extra();if(ex.length){c.appendChild(el('h2',null,T.maps[L].replace('{n}',ex.length)));ex.forEach(function(x){var w=word(x,L),a=el('article');a.appendChild(el('h3',null,w.t));if(w.ctx)a.appendChild(el('p','uwb-yr',w.ctx));if(w.d)a.appendChild(el('p',null,w.d));c.appendChild(a)})}
 pr.appendChild(el('style',null,'@page{size:A4;margin:14mm}'));pr.appendChild(c);pr.appendChild(el('p','uwb-site','usannote.com'));D.body.appendChild(pr);R.classList.add('uwb-printing');setTimeout(function(){W.print()},60)}).catch(function(){})});

/* ── 글자 바꾸기 ── */
function relang(){
 var i=li();ui.lang=LT[i];box.setAttribute('aria-label',t('set'));
 [].forEach.call(ui.querySelectorAll('*'),function(e){if(e._k){if(e.firstElementChild&&e.firstElementChild.tagName==='svg'){e.setAttribute('aria-label',t(e._k));e.title=t(e._k)}else e.textContent=t(e._k)}});
 [].forEach.call(pLang.children,function(b,k){b.setAttribute('aria-current',k===i?'true':'false');b.setAttribute('aria-checked',k===i?'true':'false')});
 ALL.forEach(function(b){b.title=t(b._h);b.setAttribute('aria-label',b.textContent+': '+t(b._h))});acts.setAttribute('aria-label',t('out'));head.setAttribute('aria-label',t('wm'));grip.setAttribute('aria-label',t('wz'));grip.title=t('wz');
 cH.setAttribute('aria-label',t('move'));cB.setAttribute('aria-label',t('desc'));chip.setAttribute('aria-label',t('desc'));mode();paintTools();aHome.href=ROOT+'?lang='+LC[i].replace('-tw','-TW').replace('-cn','-CN');
 if(A.home){var hd=$('#hdrDark');if(hd){hd.setAttribute('aria-label',t('dark'));hd.title=t('dark')}bBook.title=t('book')}
 paint();sync()}
new MutationObserver(relang).observe(R,{attributes:true,attributeFilter:['lang']});
if(A.home){new MutationObserver(theme).observe(R,{attributes:true,attributeFilter:['data-theme']})}
theme();relang();if(!A.home)measure();
if(A.list)return;
loadFile(SLUG).then(function(j){if(!j)return;R.classList.add('uwb-on');tick(true);later();if(Q&&Q.get('at'))arrive(Q.get('at'));setInterval(tick,200);addEventListener('resize',function(){place()})});
W.USANNOTE_WORDBOOK={open:function(){open(cur)},current:function(){return cur},size:function(){return book.length}};
})();
