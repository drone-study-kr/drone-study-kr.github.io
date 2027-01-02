/* 우산노트 상단 캡슐·설명 창·단어장 v5 — 메인(index.html)·지도 9편·museum 전편·specials 전편 공통
   · 오른쪽 위 1줄 캡슐: [지구본▾ | 단어장 | 소리 | 자막 | 전체화면 | 설정]. 다크 모드와 화면 회전은 설정 안에 있다
     소리·자막·전체화면·회전의 목록과 동작은 assets/usannote-hud.js 의 UsannoteHUD.tools 가 내준다(hud-config.json 의 buttons 로 켜고 끔)
   · 공용 셸(assets/shell)이 붙은 편에서는 셸의 캡슐이 이 캡슐을 대신한다. 상태와 동작은 여기 것을 그대로 쓴다
   · 설명 창: 작품의 원래 설명 전문을 그대로 보여 준다. 머리줄을 끌어 상하좌우로 옮기고, 접거나, 화면 옆 탭(포켓)에 넣을 수 있다
     5초 동안 조작이 없으면 캡슐과 함께 옅어지고(시간·곡선은 hud-config.json), 장면이 바뀌면 다시 나온다. 창을 만지며 읽는 동안에는 사라지지 않는다
   · 단어장 담기(별)는 캡슐의 단어장 창 한 곳에만 있다
   · 단어장 창은 떠 있는 창이다: 머리줄로 옮기고, 왼쪽 아래 손잡이로 크기를 바꾸고, 화면 옆으로 밀면 얇은 탭으로 들어간다. 자리·크기는 화면 종류마다 따로 남는다
   · 담을 때 그 자리의 주소(sourceUrl · year · scene · itemId · lang)를 함께 남기고 [바로 가기]로 그 장면을 연다. 명작관·스페셜의 ?scene= ?item= ?year= 도 이 파일이 읽고, 앞서 나간 ?at=항목 주소도 그대로 열린다(지도는 usannote-deeplink.js)
   · 두 개 이상 담으면 찾기·작품별 보기·정렬 줄이 나온다. 찾기는 보이는 언어와 상관없이 다섯 언어의 제목·연도·설명을 함께 본다. 내려받기와 출력은 늘 담은 것 전부다
   · 창 위쪽의 [단어 | 명언]: 명언은 원본 assets/quotes.json 을 그대로 읽는다(여기나 다른 파일에 옮겨 적지 않는다). 지금 보는 장면 → 이 작품 → 나머지 차례로 모두 한 번씩 보여 주고, 찾기 칸은 두 탭이 함께 쓴다
     고른 탭의 색은 assets/theme-map.json 의 지금 장르 색: 테두리 = 그 색, 바탕 = 우산 안쪽과 같은 60%. 홈의 '전체' 탭은 기본 금색
   · 내려받기 파일은 assets/usannote-wordbook-export.js 가 브라우저 안에서 만든다
   · 지도 9편은 assets/core-v3.js 가 이 파일을 부르고, 단어집 창(#vocPanel) 안의 단추로 연다. 캡슐과 설명 창은 붙이지 않는다
   · 메인은 헤더에 이미 있는 2×2 단추(#hdrBook)에 창만 붙인다. 지도 용어 5개국어는 assets/wordbook/maps.json
   · 단어장·화면 조절·테마·설명 창 자리는 localStorage 에 남는다. 항목 글은 assets/wordbook/*.json (5개국어)
   · 자료를 읽지 못하면 html.uwb-on 이 붙지 않아 원래 카드가 그대로 보인다. ?clean=1 에서는 아무것도 하지 않는다 */
(function(){
'use strict';
var D=document,R=D.documentElement,W=window,Q=null;
try{Q=new URLSearchParams(location.search)}catch(e){}
if(Q&&(Q.get('clean')==='1'||Q.has('card')||Q.get('preview')==='60'))return;
var ME=D.currentScript,SLUG=ME.getAttribute('data-work')||'',BASE=new URL('wordbook/',ME.src).href,ROOT=new URL('../',ME.src).href,VER='?v=7',SITE='https://usannote.com/',XSRC=new URL('usannote-wordbook-export.js?v=4',ME.src).href;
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
 shade:['명암','Contrast','明暗','明暗','明暗'],
 op:['투명도','Transparency','透明度','透明度','透明度'],
 jump:['바로 가기','Jump there','その場面へ','直接前往','直接前往'],
 save:['내려받기','Download','ダウンロード','下載','下载'],
 span:['담을 언어','Languages','入れる言語','包含語言','包含语言'],
 cur1:['이 언어','This language','この言語','此語言','此语言'],
 all5:['5개국어','All five','5か国語','五種語言','五种语言'],
 url:['바로 가기 주소 넣기','Include links','リンクを入れる','附上連結','附上链接'],
 none:['담은 항목이 없어 내려받을 수 없습니다.','Nothing saved yet, so there is nothing to download.','保存した項目がないため、ダウンロードできません。','尚未收藏任何項目，無法下載。','还没有收藏任何项目，无法下载。'],
 busy:['파일을 만드는 중입니다.','Preparing the file.','ファイルを作成しています。','正在製作檔案。','正在生成文件。'],
 wmove:['단어장 옮기기. 끌거나 방향키를 누르세요','Move the wordbook: drag it or use the arrow keys','単語帳の移動。ドラッグまたは矢印キー','移動單字本：拖曳或按方向鍵','移动单词本：拖动或按方向键'],
 size:['단어장 크기 바꾸기. 끌거나 방향키를 누르세요','Resize the wordbook: drag it or use the arrow keys','単語帳のサイズ変更。ドラッグまたは矢印キー','調整單字本大小：拖曳或按方向鍵','调整单词本大小：拖动或按方向键'],
 tuck:['화면 옆에 넣기','Tuck to the side','画面の端にしまう','收到畫面側邊','收到画面侧边'],
 untuck:['단어장 꺼내기','Bring back the wordbook','単語帳を取り出す','取出單字本','取出单词本'],
 print:['출력','Print','印刷','列印','打印'],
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
 find:['단어장에서 찾기','Search the wordbook','単語帳を検索','搜尋單字本','搜索单词本'],
 allw:['전체','All','すべて','全部','全部'],
 mapw:['지도 단어','Map words','地図の単語','地圖詞語','地图词语'],
 s0:['담은 순','Saved order','保存順','收藏順序','收藏顺序'],s1:['이름순','By name','名前順','依名稱','按名称'],s2:['연도순','By date','年代順','依年代','按年代'],
 hits:['{n}개 찾음','{n} found','{n}件','找到{n}項','找到{n}项'],
 nohit:['맞는 항목이 없습니다. 다른 낱말이나 다른 언어로 찾아 보세요.','No matches. Try another word or another language.','一致する項目がありません。別の言葉や別の言語でお試しください。','沒有符合的項目，請換個詞或換種語言再試。','没有符合的项目，请换个词或换种语言再试。'],
 ln:['언어','Language','言語','語言','语言'],
 words:['단어','Words','単語','單字','单词'],quotes:['명언','Quotes','名言','名言','名言'],
 qfind:['명언·인물·출처·작품 찾기','Search quotes, people, works','名言・人物・出典・作品を検索','搜尋名言、人物、出處、作品','搜索名言、人物、出处、作品'],
 qn:['명언 {n}개','{n} quotes','名言 {n}件','名言 {n}則','名言 {n}条'],
 qnow:['지금 보는 장면','In this scene','いま見ているシーン','目前的場景','当前场景'],
 qwork:['이 작품의 명언','From this work','この作品の名言','這部作品的名言','这部作品的名言'],
 qrest:['다른 작품의 명언','From other works','ほかの作品の名言','其他作品的名言','其他作品的名言'],
 im:['상상화','Imagined','想像画','想像畫','想象画'],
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
 go:'<path d="M7.500 16.500l9-9M9.500 7.500h7v7"/>',
 grip:'<path d="M5 7v12h12M5 13l6 6"/>',
 tri:'<path d="M9 6l7 6-7 6z"/>',
 fold:'<path d="M6 9.5l6 6 6-6"/>',
 dock:'<path d="M20 5v14M4 12h11M11 8l4 4-4 4"/>',
 text:'<path d="M5 6.5h14M5 12h14M5 17.5h9"/>',
 rotate:'<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 7a6 6 0 0 1 10-2.5M17.5 1.500v3.4h-3.4"/>',
 audio:'<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z"/><path class="uwb-off" d="M16 9.5l5 5M21 9.5l-5 5"/><path class="uwb-yes" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
 cc:'<rect x="2.5" y="5" width="19" height="14" rx="2.6"/><path d="M10.3 10.4a2.3 2.3 0 1 0 0 3.2M17.3 10.4a2.3 2.3 0 1 0 0 3.2"/>',
 lock:'<rect x="5" y="10.500" width="14" height="10" rx="2.200"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2.200"/>',
 fullscreen:'<path class="uwb-off" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="uwb-yes" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
};
function svg(n){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+IC[n]+'</svg>'}
function ibtn(n,k,cls){var b=el('button',cls);b.innerHTML=svg(n);b._k=k;return b}

/* ── 설명 문단: 영화처럼 흐르는 편은 지금 읽는 문단을 따라간다 ── */
function paras(l){return l.d.filter(function(x){return typeof x==='string'})}
function cueAt(cues,now){var k=0;while(k+1<cues.length&&now>=cues[k+1])k++;return k}

/* ── 작품별 연결 ── */
function footTop(){var a=$('#play').getBoundingClientRect().top,b=$('#bar');return b?Math.min(a,b.getBoundingClientRect().top):a}
function seekTo(E,list,id){var c=list.filter(function(x){return x.id===id})[0];if(c)E.seek(c.start+.05)}
function film(api,cv){return{canvas:cv||'#gl',foot:footTop,film:1,
 cur:function(){var A=W[api],c=$('#card'),i,ch;if(!A||!A.chapters||c.style.visibility!=='visible')return null;
  ch=A.chapters;for(i=ch.length-1;i>0&&ch[i].start>A.time;i--);
  return{id:ch[i].id,k:cueAt(ch[i].cues,A.time)}},
 api:api,go:function(id){seekTo(W[api],W[api].chapters,id)},
 playing:function(){return W[api].playing},pause:function(){W[api].pause()},play:function(){W[api].play()}}}
var AD={
'100-inventions-3d':{canvas:'#c',foot:'#foot',
 cur:function(){var A=W.INVENT100,s;if(!A)return null;s=A.info().sel;return s<0?null:{id:A.data[s].k}},
 api:'INVENT100',go:function(id){W.INVENT100.skipIntro();W.INVENT100.select(id)},
 playing:function(){return W.INVENT100.info().playing},pause:function(){W.INVENT100.stop()},play:function(){W.INVENT100.play()},
 off:function(){return $('#x')},
 more:'#card .reach',tall:1,
 again:function(){var b=$('#again');if(b)b.click()}},
'cosmic-zoom':{canvas:'#c',foot:'.ctl',film:1,
 cur:function(){var A=W.COSMIC;return A&&A.state&&A.stages?{id:A.state().stage}:null},
 api:'COSMIC',go:function(id){var s=W.COSMIC.stages.filter(function(x){return x.id===id})[0];if(s)W.COSMIC.seek(s.t)},
 playing:function(){return W.COSMIC.state().play},pause:function(){W.COSMIC.pause()},play:function(){W.COSMIC.play()}},
'earth-time-machine-3d':{canvas:'#gl',foot:function(){var a=$('#bar').getBoundingClientRect(),b=$('#ctl').getBoundingClientRect();return Math.min(a.top,b.top)},film:1,
 cur:function(){var A=W.GTM,p=$('#pop'),n,i=li(),d;if(!A||!A.ready)return null;
  /* 내 연표 재생(assets/my-timeline/globe-tour.js) 중에는 담은 사건을 보여 준다 */
  if(W.USN_TOUR&&(n=W.USN_TOUR.cur()))return n;
  if(p&&!p.hidden){n=$('#pt').textContent;d=$('#pd').textContent;loadFile('earth-time-machine-3d-events');var F=DB['earth-time-machine-3d-events'];if(!F||!F.items)return null;
   for(var k=0;k<F.items.length;k++){var L=F.items[k].l[i];if(L.t===n&&L.d[L.d.length-1]===d)return{id:F.items[k].id}}return null}
  if(!$('#ch').textContent)return null;
  var T0=A.state().T,s=A.stops(),j=s.length-1;while(j>0&&s[j].t-.6>T0)j--;
  n=$('#ch').textContent;for(;j>=0;j--){var it=item(SLUG,s[j].id);if(it&&it.l[i].t===n)return{id:s[j].id}}return null},
 /* 사건은 그때로 옮긴 뒤 그 사건의 설명을 편다(페이지가 이름표를 눌렀을 때와 같은 칸) */
 api:'GTM',go:function(id){var G0=W.GTM,s=G0.stops().filter(function(x){return x.id===id})[0],x,l;
  if(s){$('#pop').hidden=true;G0.seek(s.T+.05);return}
  x=item(SLUG,id);if(!x)return;l=x.l[li()];s=G0.events()[+id.slice(1)];if(s)G0.seek(s.T+.3);G0.pause();$('#pt').textContent=l.t;$('#py').textContent=l.y;$('#pd').textContent=l.d[l.d.length-1];$('#pop').hidden=false},
 scene:function(){var T0=W.GTM.state().T,s=W.GTM.stops(),j=s.length-1;while(j>0&&s[j].T>T0)j--;return j+1},
 playing:function(){return W.GTM.state().playing},pause:function(){W.GTM.pause()},play:function(){W.GTM.play()},
 off:function(){return $('#pop').hidden?null:$('#pc')}},
'impact-to-humans-3d':{canvas:'#gl',foot:'footer',film:1,
 cur:function(){var A=W.IMPACT,s,i,ch;if(!A||!A.state)return null;s=A.state().story;if(s<9.2)return null;ch=A.chapters;for(i=ch.length-1;i>1&&ch[i].start>s;i--);
  return{id:ch[i].id,y:($('#num').textContent+(li()===1?' ':'')+$('#ago').textContent).trim(),k:ch[i].lines.length?cueAt(ch[i].lines,s):null}},
 api:'IMPACT',go:function(id){var c=W.IMPACT.chapters.filter(function(x){return x.id===id})[0];if(c)W.IMPACT.seek(Math.max(9.3,c.start+.05))},
 playing:function(){return W.IMPACT.state().playing},pause:function(){W.IMPACT.pause()},play:function(){W.IMPACT.play()}},
'naval-battles-12-3d':{canvas:'#gl',foot:'footer',
 panel:function(box){if(R.hasAttribute('data-usn'))return;var n=innerWidth<900,m=$('#mode'),b=$('#tbtn'),h=$('header');if(!m||!b)return;if(n){box.appendChild(m);box.appendChild(b)}else if(m.parentNode!==h){h.appendChild(m);h.appendChild(b)}},
 cur:function(){var A=W.NAVAL;if(!A||!A.DATA||!$('#pn').textContent)return null;var b=A.DATA[A.cur],k=(parseInt($('#pn').textContent,10)||1);
  return{id:b.id,lb:k+'. '}},
 api:'NAVAL',go:function(id){var i=W.NAVAL.DATA.map(function(b){return b.id}).indexOf(id);if(i>=0&&W.NAVAL.cur!==i)W.NAVAL.go(i)},
 playing:function(){return W.NAVAL.playing},pause:function(){W.NAVAL.pause()},play:function(){W.NAVAL.play()}},
'silkroad-trade-3d':{canvas:'#c',foot:'#bar',
 cur:function(){var A=W.SR;if(!A||!A.ready)return null;return{id:A.st.sel?A.st.sel.id:'s'+A.st.sc}},
 off:function(){return $('#card').hidden?null:$('#card .x')},
 api:'SR',go:function(id){var A=W.SR,m=/^s(\d+)$/.exec(id),h;if(m){h=!$('#card').hidden&&$('#card .x');if(h)h.click();A.go(+m[1],true)}else if(!A.st.sel||A.st.sel.id!==id)A.pick(id)},
 playing:function(){return W.SR.st.play},pause:function(){var b=$('#play');if(W.SR.st.play)b.click()},play:function(){var b=$('#play');if(!W.SR.st.play)b.click()}},
'world-architecture-3d':{canvas:'#c',
 noroom:1,foot:function(){var s=$('#sheet').getBoundingClientRect();return innerWidth<1000&&s.left<innerWidth*.3?s.top:$('#lineup').getBoundingClientRect().top},
 cur:function(){var A=W.MUSEUM;return A&&A.state?{id:A.state.id}:null},
 api:'MUSEUM',go:function(id){if(W.MUSEUM.state.id!==id)W.MUSEUM.go(id)},
 panel:function(box){var x=$('.xtra');if(x&&(innerWidth<1000))box.appendChild(x);else if(x&&x.parentNode!==$('#ctl'))$('#ctl').appendChild(x)}},
'20000-leagues-3d':film('NAUTILUS'),'divine-comedy-3d':film('COMEDY'),'journey-to-the-west-3d':film('XIYOUJI'),
'chibi-battle-3d':{canvas:'#gl',foot:footTop,film:1,
 cur:function(){var A=W.CHIBI,p,i;if(!A||!A.phases)return null;p=A.phases;for(i=p.length-1;i>0&&p[i].start>A.time;i--);
  return{id:p[i].id,only:A.mode==='h'?0:A.mode==='n'?1:null}},
 api:'CHIBI',go:function(id){seekTo(W.CHIBI,W.CHIBI.phases,id)},
 playing:function(){return W.CHIBI.playing},pause:function(){W.CHIBI.pause()},play:function(){W.CHIBI.play()}},
'specials':{list:1},
'home':{list:1,home:1}
};
/* 새 작품은 페이지가 스스로 연결 정보를 준다: window.USANNOTE_WORK = { canvas, foot, cur, playing, pause, play } */
var MAP=/-map$/.test(SLUG),A=MAP?{list:1,map:1}:AD[SLUG]||W.USANNOTE_WORK;if(!A)return;
/* 장면 번호로 움직이는 공용 엔진(window.__S)의 새 작품: 항목 이름이 s0, s1, … 이다 */
if(!A.list&&!A.go){A.api='__S';A.go=function(id){var m=/^s(\d+)$/.exec(id);if(m&&W.__S)W.__S.go(+m[1])}}
R.setAttribute('data-uwb',MAP?'map':SLUG);R.classList.add(MAP?'uwb-m':'uwb');

/* ── 자료 ── */
var DB={},WAIT={};
function loadFile(f){
 if(WAIT[f])return WAIT[f];
 return WAIT[f]=fetch(BASE+f+'.json'+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){j.map={};j.items.forEach(function(x){j.map[x.id]=x;/* 명언(항목 q, 5개국어): 설명 창·단어장·내려받기가 같은 것을 쓴다. scripts/quotes_manager.py 로만 넣는다 */if(x.q)x.l.forEach(function(l,k){l.q=x.q[k]})});DB[f]=j;return j}).catch(function(){WAIT[f]=null;return null})}
function fileOf(p,id){return p==='earth-time-machine-3d'&&/^v\d+$/.test(id)?p+'-events':p}
function item(p,id){if(W.USN_TOUR&&/^mytl-/.test(id))return W.USN_TOUR.item(id);var f=DB[fileOf(p,id)];return f&&f.map[id]||null}

/* ── 단어장 저장 ── */
var book=norm(get(K.book,[]));
/* 지도 9편의 단어장(usannote_vocab_v1)과 이어 쓴다: 여기서 담으면 지도에도 보이고, 지도에서 담은 단어는 아래 묶음에 함께 보인다 */
function words(){var a=get(K.maps,[]);return Array.isArray(a)?a.filter(function(x){return x&&typeof x.t==='string'&&x.t&&(x.d==null||typeof x.d==='string')}):[]}
function names(l){return l.map(function(x){return x.t})}
/* 지도 단어는 담은 언어의 글만 남는다. 지도에 실린 용어면 maps.json 에서 다섯 언어를 찾아 잇고, 직접 고치거나 위키에서 온 뜻은 담은 그대로 둔다 */
var GL=null,glW=null;
function loadGloss(all){
 if(GL||!all&&!words().length)return Promise.resolve(GL);
 return glW=glW||fetch(BASE+'maps.json'+VER).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){j.ix=Object.create(null);j.items.forEach(function(g){g.t.forEach(function(n){var a=j.ix[n]||(j.ix[n]=[]);if(a.indexOf(g)<0)a.push(g)})});return GL=j}).catch(function(){glW=null;return null})}
function gloss(w){var a=GL&&!w.c&&!w.w&&GL.ix[w.t];return a?a.filter(function(g){return g.d.indexOf(w.d)>=0})[0]||a[0]:null}
function extra(){
 var n={},r=[];book.forEach(function(b){names(b.l).forEach(function(t){n[t]=1})});
 words().forEach(function(w){if(n[w.t])return;var g=gloss(w),o=g&&r.filter(function(x){return x.g===g})[0];if(o)o.ts.push(w.t);else r.push({ts:[w.t],w:w,g:g})});return r}
function word(x,L){var g=x.g;return g?{t:g.t[L],d:g.d[L],ctx:GL.maps[g.m][L]+' · '+T.scene[L].replace('{n}',g.n)}:x.w}
function putWords(a){put(K.maps,a);W.dispatchEvent(new CustomEvent('usannote:vocab',{detail:'book'}))}
function dropWord(ts){putWords(words().filter(function(w){return ts.indexOf(w.t)<0}))}
/* 저장된 값이 깨졌거나(가져오기·다른 도구) 같은 항목이 두 번 있어도 창이 열리게, 모양이 맞는 것만 받는다 */
function norm(a){var seen={};return Array.isArray(a)?a.filter(function(x){var s=function(v){return typeof v==='string'},k=x&&x.p+'/'+x.id;if(!(x&&s(x.p)&&s(x.id)&&Array.isArray(x.l)&&x.l.length===5&&x.l.every(function(l){return l&&s(l.t)&&l.t})&&Array.isArray(x.w)&&x.w.length===5&&x.w.every(s)&&/^(museum|specials)$/.test(x.d)&&/^[\w-]+$/.test(x.p))||seen[k])return false;seen[k]=1;x.l.forEach(function(l){if(!s(l.y))l.y='';if(!s(l.s))l.s=''});return true}):[]}
function at(p,id){for(var i=0;i<book.length;i++)if(book[i].p===p&&book[i].id===id)return i;return-1}
/* ── 바로 가기 주소 ──  ?year=그해&scene=장면 번호(1부터)&lang=언어. 번호로 못 찾는 항목(사건)만 item 을 붙인다
   해는 달력의 해만 적고 기원전은 음수, "몇 년 전"은 숫자 뒤에 BP 를 붙인다: year=-480 · year=1969 · year=66000000BP */
function yearKey(y){
 var m;y=String(y||'');
 if(m=/([\d,]+)년?(?:\s*[–~-]\s*[\d,]+)?년\s*전/.exec(y))return m[1].replace(/,/g,'')+'BP';
 if(m=/기원전\s*(\d{1,5})(?!\d)(?!\s*세기)(?!\s*[–~-]\s*\d+\s*세기)/.exec(y))return'-'+m[1];
 return(m=/서기\s*(\d{1,4})년/.exec(y)||/(\d{3,4})(?:년|\s*[–~-]\s*\d{3,4}년)/.exec(y))?m[1]:''}
function lc(v){v=String(v||'').toLowerCase();return LC.indexOf(v)>=0?v:''}
function rel(o,L){var q=[],y=String(o.year==null?'':o.year),n=String(o.scene||'');if(/^-?\d{1,5}$|^\d{1,11}BP$/.test(y))q.push('year='+y);if(/^\d{1,4}$/.test(n))q.push('scene='+n);if(o.item)q.push('item='+encodeURIComponent(o.item));q.push('lang='+(L==null?lc(o.lang)||LC[li()]:LC[L]));return o.path+'?'+q.join('&')}
function sceneNo(p,id){var f=DB[p],x=f&&f.map[id];return x?f.items.indexOf(x)+1:0}
function linkOf(b){var n=sceneNo(b.p,b.id);return{path:b.d+'/'+b.p+'.html',year:b.year!=null?b.year:yearKey(b.l[0].y),scene:n||b.scene||'',item:n||fileOf(b.p,b.id)===b.p&&b.scene?'':b.id,lang:b.lang}}
/* 지도에서 담은 단어: 담을 때 남긴 주소, 없으면 용어집이 아는 장면 */
function wordLink(x){
 var w=x.w,u,q,m;if(typeof w.sourceUrl==='string'){try{u=new URL(w.sourceUrl);m=/^\/((?:museum\/|specials\/)?[\w-]+\.html)$/.exec(u.pathname);q=u.searchParams;if(u.origin+'/'===SITE&&m)return{path:m[1],year:q.get('year')||'',scene:q.get('scene')||'',item:q.get('item')||'',lang:w.lang||q.get('lang')}}catch(e){}}
 return x.g?{path:x.g.m+'-map.html',year:'',scene:x.g.n,lang:w.lang}:null}
function toggle(p,id){
 var k=at(p,id),f,x,src,old=book.slice();
 if(k>=0)book.splice(k,1);
 else{x=item(p,id);if(!x)return;f=DB[fileOf(p,id)];
  src={p:p,id:id,d:f.dir,w:f.title,at:Date.now(),l:x.l.map(function(l){return{t:l.t,y:l.y,s:l.s}}),year:yearKey(x.l[0].y),scene:sceneNo(p,id)||(p===SLUG&&A.scene?A.scene():''),itemId:id,lang:LC[li()]};src.sourceUrl=SITE+rel(linkOf(src));book.push(src)}
 if(!put(K.book,book)){book=old;say(t('full'));return}
 var i=li();if(k>=0)dropWord(names(old[k].l));else{var l=x.l[i];dropWord(names(x.l));var a=words();a.unshift({t:l.t,d:paras(l).join(' ')||l.s,s:0,c:0,ctx:f.title[i]+' · '+l.y,w:0,f:1,sourceUrl:src.sourceUrl,year:src.year,scene:src.scene,itemId:id,lang:src.lang});putWords(a)}
 sync()}
/* 다른 화면에서 담고 뒤로 돌아오면(bfcache) storage 신호가 오지 않으므로 다시 읽는다 */
addEventListener('pageshow',function(e){if(e.persisted){book=norm(get(K.book,[]));view=vnorm(get(K.view,{}));paint();sync()}});
addEventListener('usannote:vocab',function(e){if(e.detail!=='book'){sync();if(dlg.open)loadGloss().then(function(){sync()})}});
addEventListener('storage',function(e){if(e.key===K.book){book=norm(get(K.book,[]));sync()}else if(e.key===K.maps)sync();else if(e.key===K.view){view=vnorm(get(K.view,{}));paint()}else if(e.key===K.theme)theme()});

/* ── 화면 조절 ──  채도·밝기·명암은 뒤의 그림에, 투명도는 단어장 창의 바탕에 건다(글자는 그대로 진하다) */
var VR={sat:[0,200],bri:[50,150],con:[50,150],op:[0,70]},VD={sat:100,bri:100,con:100,op:0};
function vnorm(v){var o={};Object.keys(VR).forEach(function(k){var n=v&&v[k]!=null?+v[k]:NaN;o[k]=n>=VR[k][0]&&n<=VR[k][1]?n:VD[k]});return o}
var view=vnorm(get(K.view,{})),sliders=[];
function paint(){
 R.classList.toggle('uwb-tone',view.sat!==100||view.bri!==100||view.con!==100);
 R.classList.toggle('uwb-see',view.op>0);R.style.setProperty('--uwb-a',100-view.op+'%');
 R.style.setProperty('--uwb-tone','saturate('+view.sat+'%) brightness('+view.bri+'%) contrast('+view.con+'%)');
 sliders.forEach(function(s){s.i.value=view[s.k];s.o.textContent=view[s.k]+'%';s.i.style.setProperty('--v',(view[s.k]-VR[s.k][0])/(VR[s.k][1]-VR[s.k][0])*100+'%')})}
function tonePanel(ks,names){
 var b=el('div','uwb-tones');
 ks.forEach(function(k){var l=el('label'),n=el('span'),i=el('input'),o=el('output');n._k=names&&names[k]||k;i.type='range';i.min=VR[k][0];i.max=VR[k][1];i.step=5;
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
var h3=el('h3');h3._k='view';pSet.appendChild(h3);pSet.appendChild(tonePanel(['sat','bri','con']));
var slot=el('div','uwb-slot');pSet.appendChild(slot);
var links=el('div','uwb-links'),bSrc=el('button','uwb-b'),aHome=el('a','uwb-b');bSrc._k='src';aHome._k='home';
if($('#uwd')){bSrc.addEventListener('click',function(){pop(null);$('#uw').click()});links.appendChild(bSrc)}links.appendChild(aHome);pSet.appendChild(links);
/* 설명 창: 원래 설명 전문. 자리·접힘·포켓은 작품이 바뀌어도 이어진다 */
var chip=el('section','uwb-chip'),cH=el('div','uwb-h'),cT=el('b','uwb-t'),cY=el('span','uwb-y'),cF=ibtn('fold','fold'),cD=ibtn('dock','dock'),cX=ibtn('x','close','uwb-cx'),cB=el('div','uwb-body'),tabB=el('button','uwb-pocket');
chip.hidden=tabB.hidden=true;if(A.film)chip.classList.add('uwb-film');
cH.tabIndex=0;cH.setAttribute('role','group');var cHH=el('div','uwb-hh');cHH.appendChild(cT);cHH.appendChild(cY);cH.appendChild(cHH);cH.appendChild(cX);cH.appendChild(cF);cH.appendChild(cD);chip.appendChild(cH);chip.appendChild(cB);cB.tabIndex=0;
tabB.innerHTML=svg('text')+'<span></span>';
/* 손잡이에는 짧은 이름만 세로로 적는다. 사건 제목을 적으면 긴 제목이 중간에서 잘린다(전체 제목은 읽어 주는 이름에 있다) */
var PKT=['설명','Details','説明','說明','说明'];
/* 실크로드의 지명은 .pan 이 붙은 상자를 피해 자리를 잡는다 */
if(SLUG==='silkroad-trade-3d'){chip.classList.add('pan');box.classList.add('pan')}
if(!A.film)cT.setAttribute('aria-live','polite');
/* 단어장 창 */
var face='w',modes=el('div','uwb-modes'),qbox=el('section','uwb-quotes');qbox.hidden=true;modes.setAttribute('role','tablist');
['words','quotes'].forEach(function(k,n){var b=el('button');b._k=k;b.setAttribute('role','tab');b.setAttribute('aria-controls','uwbMain');b.addEventListener('click',function(){setTab(n?'q':'w')});modes.appendChild(b)});
modes.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();setTab(face==='q'?'w':'q');modes.children[face==='q'?1:0].focus()});
var dlg=el('dialog','uwb-dlg'),head=el('div','uwb-top'),hT=el('h2'),hX=ibtn('x','close','uwb-x'),tabs=el('div','uwb-tabs'),main=el('div','uwb-main'),now=el('article','uwb-now'),mine=el('section','uwb-mine'),foot=el('div','uwb-ft');
var lay=el('div','uwb-lay'),bTuck=ibtn('dock','tuck','uwb-x'),grip=ibtn('grip','size','uwb-grip'),pk=el('button','uwb-pk'),picked=false;pk.innerHTML=svg('book')+'<span></span>';pk.hidden=true;
hT.id='uwbH';dlg.setAttribute('aria-labelledby','uwbH');head.appendChild(hT);head.appendChild(modes);head.appendChild(bTuck);head.appendChild(hX);hX.setAttribute('autofocus','');hX.setAttribute('data-usn-close','');head.tabIndex=0;head.setAttribute('role','group');tabs.setAttribute('role','tablist');main.id='uwbMain';main.setAttribute('role','tabpanel');main.tabIndex=-1;
LN.forEach(function(n,i){var b=el('button',null,n);b.setAttribute('role','tab');b.setAttribute('aria-controls','uwbMain');b.lang=LT[i];b.addEventListener('click',function(){tab=i;picked=true;draw()});tabs.appendChild(b)});
tabs.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?4:0;if(!d)return;e.preventDefault();tab=(tab+d)%5;picked=true;draw();tabs.children[tab].focus()});
/* 아래 줄: 크기 손잡이 · [화면 조절] · [내려받기와 출력]. 펼친 칸은 줄 위로 열린다 */
var bar=el('div','uwb-bar'),pTone=el('div','uwb-pn'),pOut=el('div','uwb-pn'),FMT=[['txt','TXT','txt'],['csv','CSV','csv'],['docx','Word .docx','docx'],['doc','Word .doc','doc'],['xlsx','Excel','xlsx'],['pdf','PDF','pdf'],['anki','Anki','tsv'],['md','Markdown','md']],five=false,addr=true,outB=[];
function fold(k,p){var b=el('button','uwb-fd uwb-fd-'+k),n=el('span');n._k=k;b.innerHTML=svg('tri');b.appendChild(n);p.hidden=true;b.setAttribute('aria-expanded','false');b.addEventListener('click',function(){var on=p.hidden;[].forEach.call(bar.querySelectorAll('.uwb-fd'),function(x){x.setAttribute('aria-expanded',x===b&&on?'true':'false')});pTone.hidden=pOut.hidden=true;p.hidden=!on});bar.appendChild(b)}
bar.appendChild(grip);fold('view',pTone);fold('save',pOut);
pTone.appendChild(tonePanel(['sat','con','op'],{con:'shade'}));
var seg=el('div','uwb-seg'),segT=el('span'),note0=el('p','uwb-none'),grid=el('div','uwb-acts'),ck=el('label','uwb-ck'),ckI=el('input'),ckT=el('span');
segT._k='span';seg.appendChild(segT);[['cur1',false],['all5',true]].forEach(function(x){var b=el('button');b._k=x[0];b.setAttribute('aria-pressed',x[1]===five?'true':'false');b.addEventListener('click',function(){five=x[1];[].forEach.call(seg.querySelectorAll('button'),function(c){c.setAttribute('aria-pressed',c===b?'true':'false')})});seg.appendChild(b)});
ckI.type='checkbox';ckI.checked=true;ckI.addEventListener('change',function(){addr=ckI.checked});ckT._k='url';ck.appendChild(ckI);ck.appendChild(ckT);
FMT.forEach(function(x){var b=el('button','uwb-b',x[1]);b.setAttribute('data-x',x[0]);b.addEventListener('click',function(){take(x,b)});grid.appendChild(b);outB.push(b)});
var bP=el('button','uwb-b uwb-p');bP._k='print';grid.appendChild(bP);outB.push(bP);note0._k='none';[seg,ck,note0,grid].forEach(function(x){pOut.appendChild(x)});
/* 찾기 · 작품별 보기 · 정렬: 목록을 새로 그려도 그대로 남아 있어 글자를 치는 동안 초점과 한글 조합이 끊기지 않는다 */
var fnd=el('div','uwb-find'),fI=el('input'),fC=el('div','uwb-chips'),fS=el('div','uwb-chips'),fN=el('p','uwb-hits'),qs='',only='',sort=0;fnd.hidden=true;
fI.type='search';fI.setAttribute('enterkeyhint','search');fI.autocomplete='off';fI.addEventListener('input',function(){qs=fI.value;draw()});fN.setAttribute('role','status');fN.setAttribute('aria-live','polite');
[0,1,2].forEach(function(k){var b=el('button','uwb-cp');b._k='s'+k;b.setAttribute('aria-pressed',k?'false':'true');b.addEventListener('click',function(){sort=k;[].forEach.call(fS.children,function(c,n){c.setAttribute('aria-pressed',n===k?'true':'false')});draw()});fS.appendChild(b)});
[fI,fC,fS,fN].forEach(function(x){fnd.appendChild(x)});
main.appendChild(now);main.appendChild(fnd);main.appendChild(mine);main.appendChild(qbox);foot.appendChild(pTone);foot.appendChild(pOut);foot.appendChild(bar);[head,tabs,main,foot].forEach(function(x){dlg.appendChild(x)});
var toast=el('p','uwb-toast');toast.setAttribute('role','status');
lay.appendChild(dlg);lay.appendChild(pk);
(A.home||MAP?[lay,toast]:[box,pLang,pSet,chip,tabB,lay,toast]).forEach(function(x){ui.appendChild(x)});(MAP?R:D.body).appendChild(ui);
/* 뒤에 있는 3D 화면의 단축키·끌기와 섞이지 않게 막는다 */
['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','wheel','keydown','keyup','click','dblclick'].forEach(function(k){ui.addEventListener(k,function(e){if(k==='keydown'&&e.key==='Escape'){pop(null);if(dlg.contains(e.target)){shut();if(bBook.isConnected)bBook.focus({preventScroll:true})}}e.stopPropagation()},{passive:true})});
D.addEventListener('pointerdown',function(e){if(!(e.target.closest&&e.target.closest('.uwb-pop,.uwb-box')))pop(null)},{capture:true,passive:true});

var tS=0;function say(m){toast.textContent=m;toast.classList.add('on');lay.appendChild(toast);clearTimeout(tS);tS=setTimeout(function(){toast.classList.remove('on')},2600)}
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
 var L=X.list.filter(function(x){return four?x.k!=='cc'||!W.USHELL:x.k!=='rotate'&&x.k!=='lock'}),r=X.list.filter(function(x){return x.k==='rotate'})[0],order=four?['fullscreen','rotate','audio','lock','cc']:['audio','cc','fullscreen'],k;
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
function floorY(){return R.classList.contains('mhud-cc')||R.classList.contains('usn-foot')&&!R.classList.contains('ux-land')?D.body.getBoundingClientRect().bottom:innerHeight}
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
  if(k!==sig){var fresh=sig.split('|')[1]!==String(c.id);sig=k;kSig='';if(cT.textContent!==l.t)cT.textContent=l.t;tabB.lastChild.textContent=PKT[i];tabB.setAttribute('aria-label',t('undock')+': '+l.t);tabB.title=t('undock');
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
function limits(){var w=chip.offsetWidth,h=chip.offsetHeight,F=floorY(),top=(box.usnGear?box.usnGear.btn:box).getBoundingClientRect().bottom+6;if(box.offsetParent===null&&!box.offsetHeight)top=8;return{x0:8,x1:Math.max(8,innerWidth-w-8),y0:Math.min(top,F-h-8),y1:Math.max(8,F-h-8)}}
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
/* 본문을 꾹 눌러 옮기기와 글 크기(assets/shell/usn-caption.js, 규격 S33). 자리는 머리줄로 옮길 때와 같은 곳에 남는다 */
W.USN_DESC={el:chip,body:cB,moved:function(){return !!spotOf()},home:function(){P.at={};put(K.desc,P);place()},
 hold:function(){var r=chip.getBoundingClientRect();drag={id:-1};chip.style.width=chip.offsetWidth+'px';chip.classList.add('uwb-free','uwb-drag');chip.style.left=r.left+'px';chip.style.top=r.top+'px'},
 to:function(x,y){var L=limits();chip.style.left=x+'px';chip.style.top=Math.max(L.y0,Math.min(L.y1,y))+'px'},
 park:function(go){drag=null;chip.style.width='';chip.classList.remove('uwb-drag');if(go){var r=chip.getBoundingClientRect();park(r.left,r.top,limits())}else place()}};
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
 shown=c?{p:c.p,id:c.id}:null;tab=li();picked=false;held=false;opened={};
 try{if(A.playing&&A.playing()){A.pause();held=true}}catch(e){}
 book=norm(get(K.book,[]));sync();draw();main.scrollTop=0;pk.hidden=true;if(G.m){G.m='';put(K.win,G)}if(!dlg.open){dlg.show?dlg.show():dlg.setAttribute('open','')}seat();
 var f={};book.forEach(function(b){f[fileOf(b.p,b.id)]=1});Promise.all(Object.keys(f).map(loadFile).concat(loadGloss(),loadOut())).then(function(){if(dlg.open)sync()})}
function shut(){if(!dlg.open)return;dlg.close?dlg.close():dlg.removeAttribute('open')}
/* 창이 닫히거나 옆으로 들어가면 멈춰 둔 장면을 이어 간다 */
function rest(){if(held){held=false;try{A.play()}catch(e){}}}
dlg.addEventListener('close',function(){rest();tick()});
/* 별을 누르면 목록이 새로 그려져 초점이 창 밖으로 나간다. 그때도 Esc 로 닫힌다 */
D.addEventListener('keydown',function(e){if(e.key==='Escape'&&dlg.open&&D.activeElement===D.body){e.preventDefault();shut();if(bBook.isConnected)bBook.focus({preventScroll:true})}});
hX.addEventListener('click',function(){shut();if(bBook.isConnected)bBook.focus({preventScroll:true})});

/* ── 떠 있는 단어장 창 ──  자리와 크기는 화면 종류(세로 s · 가로 l · 넓은 화면 d)마다 [가로 비율, 세로 비율, 너비, 높이]로 남긴다 */
var G=get(K.win,{});if(!G||typeof G!=='object'||Array.isArray(G))G={};if(!G.at||typeof G.at!=='object')G.at={};if(G.side!=='l')G.side='r';if(G.m!=='side')G.m='';if(!(G.py>=0&&G.py<=1))G.py=.42;
var MINW=272,MINH=232,mv=null;
function turned(){return R.classList.contains('ux-land')}
/* 지도의 가로 전체화면은 화면을 90도 돌려 그린다. 창의 판(.uwb-lay)도 함께 돌고, 손가락 자리는 여기서 판의 좌표로 바꾼다 */
function room(){var t=turned(),c=getComputedStyle(lay),n=function(k){return t?0:parseFloat(c['padding'+k])||0};return{W:t?innerHeight:innerWidth,H:t?innerWidth:innerHeight,l:8+n('Left'),r:8+n('Right'),t:8+n('Top'),b:8+n('Bottom')}}
function spot(e){return!turned()?{x:e.clientX,y:e.clientY}:R.classList.contains('land-ccw')?{x:innerHeight-e.clientY,y:e.clientX}:{x:e.clientY,y:innerWidth-e.clientX}}
function mid(a,v,b){return Math.max(a,Math.min(b,v))}
function wkind(M){return M.W>=1000&&M.H>520?'d':M.W>M.H?'l':'s'}
function fit(q,M){var w=M.W-M.l-M.r,h=M.H-M.t-M.b;q.w=mid(Math.min(MINW,w),q.w,Math.min(w,960));q.h=mid(Math.min(MINH,h),q.h,h);q.x=mid(M.l,q.x,M.W-M.r-q.w);q.y=mid(M.t,q.y,M.H-M.b-q.h);return q}
function frame(M){
 var k=wkind(M),a=G.at[k],w=M.W-M.l-M.r,h=M.H-M.t-M.b,q;
 if(Array.isArray(a)&&a.length===4&&a.every(isFinite)){q=fit({x:0,y:0,w:a[2],h:a[3]},M);q.x=M.l+mid(0,a[0],1)*(w-q.w);q.y=M.t+mid(0,a[1],1)*(h-q.h);return q}
 q=k==='d'?{w:420,h:Math.min(660,h-64)}:k==='l'?{w:Math.min(400,w*.56),h:h-44}:{w:Math.min(420,w),h:Math.round(M.H*.66)};q.x=M.W;q.y=k==='d'?72:M.H;return fit(q,M)}
function lay1(q){var c=dlg.style;c.left=Math.round(q.x)+'px';c.top=Math.round(q.y)+'px';c.width=Math.round(q.w)+'px';c.height=Math.round(q.h)+'px'}
function seat(){if(dlg.open&&!mv)lay1(frame(room()));if(!pk.hidden)seatPk()}
function box4(){return{x:dlg.offsetLeft,y:dlg.offsetTop,w:dlg.offsetWidth,h:dlg.offsetHeight}}
function keep(q){var M=room(),w=M.W-M.l-M.r-q.w,h=M.H-M.t-M.b-q.h;fit(q,M);G.at[wkind(M)]=[w>1?+((q.x-M.l)/w).toFixed(4):1,h>1?+((q.y-M.t)/h).toFixed(4):1,Math.round(q.w),Math.round(q.h)];put(K.win,G);lay1(q)}
/* 옆 탭. save 가 아니면(장면으로 옮긴 뒤 잠깐 비켜 줄 때) 다음 쪽까지 이어지지 않는다 */
function stow(side,save,focus){if(side)G.side=side;G.m=save?'side':'';put(K.win,G);shut();pk.hidden=false;seatPk();if(focus)pk.focus({preventScroll:true})}
function seatPk(y){
 var M=room(),h=pk.offsetHeight,a=M.t+44,b=M.H-M.b-h,v=y==null?a+G.py*Math.max(0,b-a):y,L=G.side==='l',hit=[],n=0,m=true;v=mid(a,v,b);
 /* 같은 쪽 가장자리에 이미 있는 단추와 겹치지 않는 가까운 자리 */
 if(!A.home&&SLUG!=='specials'&&!turned()&&!mv){[].forEach.call(D.querySelectorAll('button,a[href],input,[role="slider"],.usn-wm,#uw'),function(e){if(lay.contains(e)||e.closest('.uwb-pop,.uwb-chip'))return;var r=e.getBoundingClientRect(),c;if(!r.width||!r.height||(L?r.left>38:r.right<innerWidth-38)||r.bottom<0||r.top>innerHeight)return;c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none')return;hit.push([r.top-6,r.bottom+6])});
  var free=function(t){return!hit.some(function(r){return r[0]<t+h&&r[1]>t})};if(!free(v))for(n=8;n<b-a+8;n+=8){if(v-n>=a&&free(v-n)){v-=n;break}if(v+n<=b&&free(v+n)){v+=n;break}}}
 pk.classList.toggle('uwb-l',L);pk.style.top=Math.round(v)+'px'}
function track(e,go){mv={id:e.pointerId,s:spot(e),q:box4(),go:false,f:go};try{e.currentTarget.setPointerCapture(e.pointerId)}catch(x){}}
function moved(e){if(!mv||e.pointerId!==mv.id)return null;var p=spot(e),d={x:p.x-mv.s.x,y:p.y-mv.s.y,p:p};if(!mv.go&&Math.abs(d.x)+Math.abs(d.y)<6)return null;mv.go=true;return d}
/* 머리줄: 상하좌우로 옮긴다. 창이 옆으로 많이 나가거나 손가락이 가장자리에 닿으면 옆 탭으로 */
head.addEventListener('pointerdown',function(e){if(e.button||mv||e.target.closest('button'))return;track(e,'move')});
head.addEventListener('pointermove',function(e){var d=moved(e),M,q,x,o;if(!d||mv.f!=='move')return;M=room();q=mv.q;x=q.x+d.x;o=x<0?-x:x+q.w-M.W;
 mv.side=o>Math.max(56,q.w*.26)||o>0&&(d.p.x<14||d.p.x>M.W-14)?(x<0?'l':'r'):'';dlg.classList.add('uwb-mv');dlg.classList.toggle('uwb-tuck',!!mv.side);
 lay1({x:mid(-q.w*.7,x,M.W-q.w*.3),y:mid(M.t,q.y+d.y,Math.max(M.t,M.H-M.b-q.h)),w:q.w,h:q.h})});
/* 왼쪽 아래 손잡이: 오른쪽 위 모서리는 그대로 두고 크기를 바꾼다 */
grip.addEventListener('pointerdown',function(e){if(e.button||mv)return;track(e,'size')});
grip.addEventListener('pointermove',function(e){var d=moved(e);if(!d)return;dlg.classList.add('uwb-mv');lay1(grow(mv.q,d.x,d.y))});
function grow(q,dx,dy){var M=room(),r=q.x+q.w,w=mid(Math.min(MINW,r-M.l),q.w-dx,Math.min(960,r-M.l)),h=mid(Math.min(MINH,M.H-M.b-q.y),q.h+dy,M.H-M.b-q.y);return{x:r-w,y:q.y,w:w,h:h}}
function done(e){if(!mv||e.pointerId!==mv.id)return;var m=mv;mv=null;dlg.classList.remove('uwb-mv','uwb-tuck');if(!m.go)return;/* 가장자리에서는 기기의 뒤로 가기 동작이 끌기를 끊기도 한다(pointercancel). 그때도 옆으로 넣은 것으로 본다 */
 if(m.side){lay1(m.q);stow(m.side,true);return}keep(box4())}
[head,grip].forEach(function(x){['pointerup','pointercancel','lostpointercapture'].forEach(function(k){x.addEventListener(k,done)})});
function first(){delete G.at[wkind(room())];put(K.win,G);seat()}
head.addEventListener('dblclick',function(e){if(!e.target.closest('button'))first()});
var KEY={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]};
head.addEventListener('keydown',function(e){if(e.target!==head)return;if(e.key==='Home'){e.preventDefault();first()}var d=KEY[e.key],q;if(!d)return;e.preventDefault();q=box4();q.x+=d[0];q.y+=d[1];keep(q)});
grip.addEventListener('keydown',function(e){var d=KEY[e.key];if(!d)return;e.preventDefault();keep(grow(box4(),d[0],d[1]))});
bTuck.addEventListener('click',function(){var q=box4();stow(q.x+q.w/2<room().W/2-1?'l':'r',true,true)});
/* 옆 탭: 누르면 펼치고, 위아래로 끌면 자리를 옮긴다 */
pk.addEventListener('pointerdown',function(e){if(e.button||mv)return;track(e,'pk');mv.y=pk.offsetTop});
pk.addEventListener('pointermove',function(e){var d=moved(e);if(d)seatPk(mv.y+d.y)});
function pkEnd(e){if(!mv||mv.f!=='pk'||e.pointerId!==mv.id)return;var m=mv,M;mv=null;if(!m.go)return;pk._d=e.timeStamp;M=room();G.py=mid(0,(pk.offsetTop-M.t-44)/Math.max(1,M.H-M.b-pk.offsetHeight-M.t-44),1);put(K.win,G);seatPk()}
['pointerup','pointercancel','lostpointercapture'].forEach(function(k){pk.addEventListener(k,pkEnd)});
pk.addEventListener('click',function(e){if(pk._d&&e.timeStamp-pk._d<400){pk._d=0;return}open(cur);head.focus({preventScroll:true})});
addEventListener('resize',function(){mv=null;seat()});
/* 서명·거리 칩은 자막과 막대를 따라 오르내린다. 옆 탭이 나와 있는 동안 자리를 다시 잰다. 막대가 숨은 동안에는 그대로 둔다(다시 나올 때 겹치지 않게) */
setInterval(function(){if(!pk.hidden&&!mv&&!D.hidden&&!/(^| )(unh-idle|usn-quiet|usn-hide|ux-idle\S*|ov-idle)( |$)/.test(R.className))seatPk()},400);
{var tw=turned();new MutationObserver(function(){var t=turned();if(t!==tw){tw=t;seat()}}).observe(R,{attributes:true,attributeFilter:['class']})}

/* ── 바로 가기 ──  지금 보는 편이면 그 자리에서 옮기고, 다른 편이나 다른 언어면 그 주소를 연다 */
function here(o){return location.pathname.slice(-o.path.length-1)==='/'+o.path&&(o.L==null?lc(o.lang)||LC[li()]:LC[o.L])===LC[li()]}
function jumpBtn(o,name){
 if(!o)return null;o.L=picked?tab:null;var a=el('a','uwb-go');a.innerHTML=svg('go')+'<span></span>';a.lastChild.textContent=t('jump');a.lang=LT[li()];a.href=ROOT+rel(o,o.L);a.setAttribute('aria-label',name+', '+t('jump'));
 a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!here(o)||!hop(o))return;e.preventDefault();try{history.replaceState(history.state,'',a.href)}catch(x){}
  if(room().W<1000)stow(G.side,false);else rest()});return a}
function hop(o){
 if(MAP){var i=+o.scene-1,s=W.ROME;if(!s||!(i>=0))return false;if(s.cur()===i)return true;var b=D.querySelectorAll('#steps .step')[i];if(b)b.click();return s.cur()===i}
 if(!A.go)return false;var id=o.item||DB[SLUG]&&DB[SLUG].items[o.scene-1]&&DB[SLUG].items[o.scene-1].id;if(!id||!item(SLUG,id))return false;try{A.go(id)}catch(e){return false}sig='';setTimeout(function(){tick(true)},60);return true}
/* 통합 검색(assets/search/usn-search.js)도 같은 길로 옮긴다: USAN_HOP({scene:번호, item:항목 이름}) → 옮겼으면 true */
W.USAN_HOP=function(o){try{return hop(o)}catch(e){return false}};
/* 주소의 장면으로 열기. 엔진이 준비되면 옮기고, 그 항목이 실제로 나온 것을 두 번 확인할 때까지 다시 맞춘다. 방문자가 먼저 만지면 멈춘다 */
function arrive(){
 if(!Q||!A.go)return;var f=DB[SLUG],id=Q.get('item')||Q.get('at'),n=Q.get('scene'),y=Q.get('year'),up=false,ok=0,n0=0,stop=false;
 if(id&&!/^[\w-]{1,40}$/.test(id))id=null;
 if(id&&!f.map[id]&&fileOf(SLUG,id)===SLUG)id=null;
 if(!id&&/^\d{1,4}$/.test(n||'')&&f.items[n-1])id=f.items[n-1].id;
 if(!id&&y)id=nearest(f,y);
 if(!id)return;
 var touch=function(e){if(e.isTrusted&&up)stop=true};addEventListener('pointerdown',touch,{capture:true,once:true});addEventListener('keydown',touch,{capture:true,once:true});
 loadFile(fileOf(SLUG,id)).then(function(j){if(!j||!j.map[id])return;
  (function look(){if(stop||n0++>400)return;var E=W[A.api],r=E&&E.ready;
   if(!up){if(E&&(r===true||r===undefined&&A.cur())){up=true}else if(r&&r.then&&!look.w){look.w=1;r.then(function(v){if(v!==false)up=true},function(){})}if(!up){setTimeout(look,150);return}}
   var c=null;try{c=A.cur()}catch(e){}if(c&&String(c.id)===id){if(++ok>2)return}else{ok=0;if(!look.t||Date.now()-look.t>1500){look.t=Date.now();try{A.go(id)}catch(e){}}}
   setTimeout(look,250)})()})}
function num(v){var m=/^(-?\d{1,11})(BP)?$/i.exec(v||'');return m?m[2]?1950-m[1]:+m[1]:null}
function nearest(f,v){var y=num(v),b=null,g=Infinity;if(y==null)return null;f.items.forEach(function(x){var k=num(yearKey(x.l[0].y));if(k!=null&&Math.abs(k-y)<g){g=Math.abs(k-y);b=x.id}});return b}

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
/* ── 찾기 · 정렬 ── */
function flat(s){s=String(s||'');try{s=s.normalize('NFKC')}catch(e){}return s.toLowerCase().replace(/[\s,.·・'’"“”()\[\]「」『』、。:：;!?~–—-]+/g,'')}
function hay(b){var x=item(b.p,b.id),a=[b.w.join(' ')];b.l.forEach(function(l,k){a.push(l.t,l.y,l.s,x?paras(x.l[k]).join(' '):'')});return flat(a.join('|'))}
function hayW(x){var g=x.g;return flat(g?g.t.concat(g.d).join('|'):x.w.t+'|'+(x.w.d||'')+'|'+(x.w.ctx||''))}
function when(b){var y=b.l[0].y,m,n=num(b.year!=null&&b.year!==''?b.year:yearKey(y));if(n==null&&(m=/(기원전\s*)?(\d{1,2})\s*세기/.exec(y)))n=m[1]?-(m[2]*100-50):m[2]*100-50;return n==null?Infinity:n}
function byName(a,b,L){try{return a.localeCompare(b,LT[L],{numeric:true})}catch(e){return a<b?-1:a>b?1:0}}
function pick(L){
 var q=flat(qs),ex=extra(),gs=groups(),all=book.length+ex.length,on=all>1;
 if(!on){q='';only='';sort=0}fS.hidden=false;
 if(only&&only!=='*'&&!at0(only)||only==='*'&&!ex.length)only='';
 fnd.hidden=!on;if(on){fI.placeholder=t('find');fI.setAttribute('aria-label',t('find'));fC.textContent='';fC.lang=LT[L];
  var c=[['',t('allw')]].concat(gs.map(function(g){return[g[0].p,g[0].w[L]]}),ex.length&&gs.length?[['*',t('mapw')]]:[]);fC.hidden=c.length<3;
  c.forEach(function(x){var b=el('button','uwb-cp',x[1]);if(x[0]===''||x[0]==='*')b.lang=LT[li()];b.setAttribute('aria-pressed',only===x[0]?'true':'false');b.addEventListener('click',function(){only=x[0];draw();var f=fC.querySelector('[aria-pressed=true]');if(f)f.focus({preventScroll:true})});fC.appendChild(b)})}
 gs=gs.map(function(g){if(only&&g[0].p!==only)return[];g=q?g.filter(function(b){return hay(b).indexOf(q)>=0}):g.slice();
  if(sort===1)g.sort(function(a,b){return byName(a.l[L].t,b.l[L].t,L)});if(sort===2)g.sort(function(a,b){var x=when(a),y=when(b);return x===y?0:x<y?-1:1});return g}).filter(function(g){return g.length});
 if(sort===1)gs.sort(function(a,b){return byName(a[0].w[L],b[0].w[L],L)});if(sort===2)gs.sort(function(a,b){var x=when(a[0]),y=when(b[0]);return x===y?0:x<y?-1:1});
 ex=only&&only!=='*'?[]:q?ex.filter(function(x){return hayW(x).indexOf(q)>=0}):ex;if(sort===1)ex=ex.slice().sort(function(a,b){return byName(word(a,L).t,word(b,L).t,L)});
 var n=gs.reduce(function(s,g){return s+g.length},0)+ex.length;fN.textContent=on&&(q||only)?n?t('hits',n):t('nohit'):'';fN.lang=LT[li()];
 return{gs:gs,ex:ex}}
function at0(p){return book.some(function(b){return b.p===p})}
function draw(){
 var L=tab,i=li(),V=null,Qm=face==='q';hT.textContent=t('book');genre();
 [].forEach.call(modes.children,function(b,k){var on=Qm===!!k;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1});
 dlg.classList.toggle('uwb-qm',Qm);qbox.hidden=!Qm;mine.hidden=Qm;
 [].forEach.call(tabs.children,function(b,k){var on=k===L;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1});
 if(Qm){now.hidden=true;drawQ(L);return}
 V=pick(L);now.textContent='';now.lang=mine.lang=LT[L];now.hidden=!shown;
 if(shown){var x=item(shown.p,shown.id),f=DB[fileOf(shown.p,shown.id)];if(x){
  var l=x.l[L],hd=el('div','uwb-hd'),tt=el('div'),s=el('button','uwb-star');tt.appendChild(el('h3',null,l.t));tt.appendChild(el('p','uwb-yr',l.y));s.innerHTML=svg('star')+'<span></span>';s.lastChild.textContent=t('book');star(s,shown.p,shown.id);s.addEventListener('click',function(){toggle(shown.p,shown.id)});
  hd.appendChild(tt);hd.appendChild(s);now.appendChild(hd);blocks(now,l);
  if(shown.p===SLUG)extras(now,x,shown.id,L,true);
  var v=el('div','uwb-five');var vh=el('h4',null,t('five'));vh.lang=LT[i];v.appendChild(vh);var dl=el('dl');x.l.forEach(function(m,k){var a=el('dt',null,LN[k]),b=el('dd');a.lang=b.lang=LT[k];b.appendChild(el('b',null,m.t));b.appendChild(el('span',null,m.y));dl.appendChild(a);dl.appendChild(b)});v.appendChild(dl);now.appendChild(v);
  /* 작품별 덧붙임(assets/inventions/figure.js 등)이 받는 신호. 듣는 곳이 없으면 아무 일도 없다 */
  W.dispatchEvent(new CustomEvent('uwb:draw',{detail:{p:shown.p,id:shown.id,l:l,lang:L,ui:i,now:now}}))}}
 mine.textContent='';var mh=el('h3',null,t('mine',book.length));mh.lang=LT[i];if(!A.home&&!MAP||book.length||!words().length)mine.appendChild(mh);
 if(!book.length&&!((A.home||MAP)&&words().length)){var e=el('p','uwb-empty',t(A.home||MAP?'emptyHome':'empty'));e.lang=LT[i];mine.appendChild(e)}
 V.gs.forEach(function(g){var a=el('a','uwb-w',g[0].w[L]);a.href=ROOT+g[0].d+'/'+g[0].p+'.html?lang='+LC[picked?L:i];mine.appendChild(a);var ul=el('ul');
  g.forEach(function(b){var li2=el('li'),q=el('div'),z=el('div','uwb-ra'),m=el('button','uwb-more'),d=el('button','uwb-star'),key=b.p+'/'+b.id,l=b.l[L],on=!!opened[key];
   q.appendChild(el('b',null,l.t));q.appendChild(el('span','uwb-yr',l.y));q.appendChild(el('p',null,l.s));q.appendChild(jumpBtn(linkOf(b),l.t));
   m.textContent=t(on?'less':'more');m.lang=LT[i];m.setAttribute('aria-expanded',on?'true':'false');m.setAttribute('aria-label',l.t+', '+t(on?'less':'more'));m.addEventListener('click',function(){opened[key]=!on;loadFile(fileOf(b.p,b.id)).then(function(j){if(!j){opened[key]=false;say(t('fail'))}draw()})});
   d.innerHTML=svg('star');star(d,b.p,b.id);d.setAttribute('aria-label',l.t+', '+t('del'));d.addEventListener('click',function(){toggle(b.p,b.id)});
   z.appendChild(d);z.appendChild(m);li2.appendChild(q);li2.appendChild(z);
   if(on){var X=item(b.p,b.id);if(X){var w=el('div','uwb-full');blocks(w,X.l[L]);li2.appendChild(w)}}ul.appendChild(li2)});mine.appendChild(ul)});
 var ex=V.ex;if(ex.length){var eh=el('h3','uwb-exh',t('maps',ex.length));eh.lang=LT[i];mine.appendChild(eh);var eu=el('ul');ex.forEach(function(x){var w=word(x,L),e=el('li'),q=el('div'),z=el('div','uwb-ra'),d=el('button','uwb-star');q.appendChild(el('b',null,w.t));if(w.ctx)q.appendChild(el('span','uwb-yr',w.ctx));if(w.d)q.appendChild(el('p',null,w.d));var jb=jumpBtn(wordLink(x),w.t);if(jb)q.appendChild(jb);d.innerHTML=svg('star');d.setAttribute('aria-pressed','true');d.setAttribute('aria-label',w.t+', '+t('del'));d.addEventListener('click',function(){dropWord(x.ts);sync()});z.appendChild(d);e.appendChild(q);e.appendChild(z);eu.appendChild(e)});mine.appendChild(eu)}
 var no=!book.length&&!extra().length;outB.forEach(function(b){b.disabled=no||making});note0.hidden=!no}
/* ── 명언 탭 ──  원본 assets/quotes.json 하나만 읽는다. 초상화가 상상화인지는 sources.json, 작품 이름은 maps.json 과 작품별 단어장 자료의 것을 쓴다 */
var QD=null,qW=null,QP={},QL=['ko','en','ja','zh-TW','zh-CN'],qKey='';
function loadQ(){
 if(QD)return Promise.resolve(QD);
 return qW=qW||fetch(ROOT+'assets/quotes.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(j){
  QD=j.quotes;var f={};QD.forEach(function(q){if(q.item)f[q.work]=1});
  fetch(ROOT+'assets/portraits/512/sources.json').then(function(r){return r.ok?r.json():null}).then(function(p){if(p){QP=p.portraits;redrawQ()}}).catch(function(){});
  Promise.all(Object.keys(f).map(loadFile).concat(loadGloss(true))).then(redrawQ);
  return QD}).catch(function(){qW=null;return null})}
function redrawQ(){if(dlg.open&&face==='q'){QD.forEach(function(q){q.h=null});var y=main.scrollTop;draw();main.scrollTop=y}}
function setTab(m){if(m===face)return;face=m;pTone.hidden=pOut.hidden=true;[].forEach.call(bar.querySelectorAll('.uwb-fd'),function(x){x.setAttribute('aria-expanded','false')});draw();main.scrollTop=0}
/* 작품 이름 5개국어. 자료가 아직 없으면 null */
function qWork(q){return q.item?DB[q.work]&&DB[q.work].title:GL&&GL.maps[q.work]||null}
function qYear(q,L){return(q.year_5lang&&q.year_5lang[QL[L]])||q.year||''}
/* 원본의 줄은 지도 카드의 줄바꿈이다. 문장이 끝난 자리에서만 줄을 바꾸고 나머지는 이어 쓴다 */
function qText(a,L){return a.reduce(function(s,x){return s+(!s?'':/[.!?。！？][”"’」』]*$/.test(s)?'\n':L>1?'':' ')+x},'')}
function qHay(q){if(!q.h){var a=[q.year,q.orig];QL.forEach(function(k,n){a.push(q.person[k],(q.quote_5lang[k]||[]).join(n>1?'':' '),q.source[k],qYear(q,n))});q.h=a.concat(qWork(q)||[]).map(flat).join('|')}return q.h}
function qScene(){var c=-1;if(MAP){try{c=W.ROME.cur()+1}catch(e){}return c}return cur?cur.id:null}
/* 0 = 지금 보는 장면, 1 = 이 작품, 2 = 다른 작품 */
function qRank(q,c){return q.work!==(MAP?SLUG.slice(0,-4):SLUG)?2:(q.item||q.scene)===c?0:1}
function qCard(q,L,k){
 var i=li(),K0=QL[L],c=el('figure','uwb-qc'),h=el('div','uwb-qh'),n=el('div','uwb-qn'),b=el('blockquote'),f=el('figcaption'),w=qWork(q),p=q.portrait_path,s=p&&QP[p.replace(/^.*\/|\.webp$/g,'')],im,e,o,y=qYear(q,L),wt=w?w[L]:'';
 if(p){im=el('img');im.loading='lazy';im.decoding='async';im.width=im.height=52;im.alt='';im.addEventListener('error',function(){im.remove()});im.src=ROOT+p;h.appendChild(im)}
 e=el('b',null,q.person[K0]);n.appendChild(e);if(s&&s.kind==='im'){e=el('i',null,t('im'));e.lang=LT[i];n.appendChild(e)}h.appendChild(n);
 qText(q.quote_5lang[K0],L).split('\n').forEach(function(x,z){if(z)b.appendChild(el('br'));b.appendChild(D.createTextNode(x))});
 f.appendChild(el('span','uwb-qs',q.source[K0]));e=el('div','uwb-qf');if(y)e.appendChild(el('span','uwb-yr',y));
 if(wt&&q.scene)wt+=' · '+T.scene[L].replace('{n}',q.scene);
 if(wt&&k){o=q.item?{path:DB[q.work].dir+'/'+q.work+'.html',scene:sceneNo(q.work,q.item),item:sceneNo(q.work,q.item)?'':q.item}:{path:q.work+'-map.html',scene:q.scene};o=jumpBtn(o,wt);o.lastChild.textContent=wt;o.lang=LT[L];e.appendChild(o)}else if(wt)e.appendChild(el('span','uwb-qw',wt));
 f.appendChild(e);
 /* 이 명언을 담아 묻기(assets/usannote-ask.js) */
 if(W.USANNOTE_ASK&&W.USANNOTE_ASK.pill){o=W.USANNOTE_ASK.pill(function(){return{work:wt||q.person[K0],title:q.person[K0],year:y,lines:[qText(q.quote_5lang[K0],L).replace(/\n/g,' '),q.source[K0]],quote:true,url:qUrl(q)}});o.style.marginTop='10px';o.style.display='table';f.appendChild(o)}
 c.appendChild(h);c.appendChild(b);c.appendChild(f);return c}
/* 명언이 나오는 자리의 주소 */
function qUrl(q){var d=q.item&&DB[q.work],n=d&&sceneNo(q.work,q.item);return q.item&&!d?SITE:SITE+rel(q.item?{path:d.dir+'/'+q.work+'.html',scene:n,item:n?'':q.item}:{path:q.work+'-map.html',scene:q.scene})}
function drawQ(L){
 var i=li(),q=qs.split(/\s+/).map(flat).filter(Boolean),c=qScene(),g=[[],[],[]],n=0;qKey=String(c);
 fnd.hidden=false;fC.hidden=fS.hidden=true;fI.placeholder=t('qfind');fI.setAttribute('aria-label',t('qfind'));fN.lang=LT[i];qbox.lang=LT[L];qbox.textContent='';
 if(!QD){fN.textContent='';loadQ().then(function(r){if(!r){if(face==='q'){qbox.textContent='';var e=el('p','uwb-empty',t('fail'));e.lang=LT[li()];qbox.appendChild(e)}}else if(dlg.open)draw()});return}
 QD.forEach(function(x){var h=q.length&&qHay(x);if(q.every(function(w){return h.indexOf(w)>=0})){g[qRank(x,c)].push(x);n++}});
 fN.textContent=q.length?n?t('hits',n):t('nohit'):t('qn',n);
 g.forEach(function(a,k){if(!a.length)return;if(k<2||g[0].length+g[1].length){var h=el('h3',null,t(['qnow','qwork','qrest'][k]));h.lang=LT[i];qbox.appendChild(h)}a.forEach(function(x){qbox.appendChild(qCard(x,L,k))})})}
/* 장면이 바뀌면 맨 위 명언도 바꾼다. 아래쪽을 읽거나 찾는 동안에는 움직이지 않는다 */
setInterval(function(){if(dlg.open&&face==='q'&&QD&&!qs&&!D.hidden&&main.scrollTop<8&&!qbox.contains(D.activeElement)&&String(qScene())!==qKey)draw()},500);
/* 지금 장르 색: 홈은 고른 탭(usannote-logo-live.js 가 알려 준다), 작품은 로딩 화면이 정한 카테고리, 없으면 theme-map.json 의 작품 목록 */
var TM=null,tmW=null;
function genre(){
 if(!TM){tmW=tmW||fetch(ROOT+'assets/theme-map.json?v=9').then(function(r){return r.json()}).then(function(j){TM=j;genre()}).catch(function(){tmW=null});return}
 var C=TM.categories,k=A.home?R.getAttribute('data-usn-cat'):W.UsannoteLoader&&W.UsannoteLoader.theme||Object.keys(C).filter(function(n){return C[n].works.indexOf(SLUG)>=0||SLUG==='specials'&&C[n].topic==='masterworks'})[0],c=C[k]&&C[k].color,s=ui.style;
 if(!c){['--ub-cat','--ub-cat-in','--ub-cat-ink'].forEach(function(x){s.removeProperty(x)});return}
 s.setProperty('--ub-cat',c);s.setProperty('--ub-cat-ink','#fff');
 s.setProperty('--ub-cat-in','#'+[1,3,5].map(function(n){return('0'+Math.round(parseInt(c.substr(n,2),16)*.6+parseInt(TM.fallback.substr(n,2),16)*.4).toString(16)).slice(-2)}).join(''))}
if(A.home)D.addEventListener('usannote:theme',genre);
function groups(){var o={},r=[];book.forEach(function(b){if(!o[b.p]){o[b.p]=[];r.push(o[b.p])}o[b.p].push(b)});return r}
function sync(){tick(true);var n=book.length+extra().length;badge.textContent=n||'';badge.hidden=!n;pk.lastChild.textContent=t('book');pk.title=t('untuck');pk.setAttribute('aria-label',t('untuck')+', '+t('mine',n));bBook.setAttribute('aria-label',t('book')+', '+t('mine',n));if(dlg.open)draw()}

/* ── 내려받기·출력 ── */
function ready(){var f={};book.forEach(function(b){f[fileOf(b.p,b.id)]=1});var k=Object.keys(f);return Promise.all(k.map(loadFile)).then(function(r){if(r.some(function(x){return!x})){say(t('fail'));throw 0}return loadGloss()})}
function lines(l){return l.d.map(function(x){return typeof x==='string'?x:x.length===1?x[0]:x[0]+': '+x[1]}).concat(l.q?['“'+l.q.text+'” — '+l.q.who+'. '+l.q.cap]:[])}
function full(b){return item(b.p,b.id)||{l:b.l.map(function(l){return{t:l.t,y:l.y,s:l.s,d:[l.s]}})}}
function save(name,b){var u=URL.createObjectURL(b),a=el('a');a.href=u;a.download=name;ui.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)}
var outW=null,making=false;
function loadOut(){return outW=outW||(W.USAN_WB_EXPORT?Promise.resolve(1):new Promise(function(ok){var s=el('script');s.src=XSRC;s.onload=function(){ok(1)};s.onerror=function(){outW=null;s.remove();ok(0)};D.head.appendChild(s)}))}
/* 내려받기·출력이 함께 쓰는 자료 */
function pack(){
 var L=tab,I=[0,1,2,3,4],g=groups().map(function(a){return{slug:a[0].p,t:a[0].w,items:a.map(function(b){var x=full(b),o=linkOf(b);return{t:x.l.map(function(l){return l.t}),y:x.l.map(function(l){return l.y}),s:x.l.map(function(l){return l.s}),d:x.l.map(lines),u:addr?I.map(function(k){return SITE+rel(o,k)}):null}})}}),ex=extra();
 if(ex.length)g.push({slug:'maps',t:T.maps.map(function(m){return m.replace('{n}',ex.length)}),items:ex.map(function(x){var o=wordLink(x),k0=Math.max(0,LC.indexOf(lc(x.w.lang))),w=I.map(function(k){return x.g||(five?k===(x.w.lang?k0:li()):k===L)?word(x,k):null}),p=function(k){return w.map(function(v){return v?v[k]||'':null})};return{t:p('t'),y:p('ctx'),s:p('none'),d:w.map(function(v){return v&&v.d?[v.d]:[]}),u:addr&&o?I.map(function(k){return SITE+rel(o,k)}):null}})});
 return{head:T.book[L]+' · '+(five?T.all5[L]:LN[L]),langs:five?I:[L],main:L,html:LT,names:LN,tx:{wk:T.wk,ti:T.ti,yr:T.yr,co:T.co,tx:T.tx,ln:T.ln,go:T.jump},groups:g}}
function take(x,b){
 if(making)return;making=true;outB.forEach(function(c){c.disabled=true});b.setAttribute('aria-busy','true');if(x[0]==='pdf')say(t('busy'));
 ready().then(function(){return x[0]==='pdf'?seal():0}).then(loadOut).then(function(ok){if(!ok){say(t('fail'));throw 0}return W.USAN_WB_EXPORT(x[0],pack())}).then(function(f){save('usannote-wordbook-'+(five?'5-languages':LC[tab])+(x[0]==='anki'?'-anki':'')+'.'+x[2],f)}).catch(function(e){if(e)say(t('fail'))}).then(function(){making=false;b.removeAttribute('aria-busy');draw()})}
/* 오른쪽 아래 서명 코드(PDF · 인쇄에서 처음 한 번만 받는다). 못 받으면 서명 없이 이어 간다 */
function seal(){return new Promise(function(ok){function go(){W.UsanWatermark?W.UsanWatermark.ready().then(ok,ok):ok()}if(W.UsanWatermark)return go();var s=D.createElement('script');s.src=ROOT+'assets/usannote-watermark.js?v=1.2';s.onload=go;s.onerror=ok;D.head.appendChild(s);setTimeout(ok,4000)})}
var pr=null;function unprint(){R.classList.remove('uwb-printing');if(pr){pr.remove();pr=null}}
addEventListener('afterprint',unprint);
bP.addEventListener('click',function(){ready().then(seal).then(function(){unprint();var X=pack(),L=tab;pr=el('div');pr.id='uwbPrint';pr.lang=LT[L];pr.appendChild(el('h1',null,X.head));var c=el('div','uwb-cols'),gs=groups();
 X.groups.forEach(function(g,n){c.appendChild(el('h2',null,g.t[L]));g.items.forEach(function(it,m){X.langs.forEach(function(k){if(!it.t[k])return;var a=el('article'),u;a.lang=LT[k];a.appendChild(el('h3',null,it.t[k]));if(it.y[k])a.appendChild(el('p','uwb-yr',it.y[k]));
  if(gs[n])blocks(a,full(gs[n][m]).l[k]);else it.d[k].forEach(function(s){a.appendChild(el('p',null,s))});
  if(it.u){u=el('p','uwb-u');var h=el('a',null,it.u[k].replace('https://',''));h.href=it.u[k];u.appendChild(h);a.appendChild(u)}c.appendChild(a)})})});
 pr.appendChild(el('style',null,'@page{size:A4;margin:14mm}'));pr.appendChild(c);if(W.UsanWatermark&&W.UsanLogoLive){var sg=el('p','uwb-site');sg.innerHTML=W.UsanWatermark.html(W.UsanWatermark.color());pr.appendChild(sg)}D.body.appendChild(pr);R.classList.add('uwb-printing');setTimeout(function(){W.print()},60)}).catch(function(){})});

/* ── 글자 바꾸기 ── */
function relang(){
 var i=li();ui.lang=LT[i];box.setAttribute('aria-label',t('set'));
 [].forEach.call(ui.querySelectorAll('*'),function(e){if(e._k){if(e.firstElementChild&&e.firstElementChild.tagName==='svg'){e.setAttribute('aria-label',t(e._k));e.title=t(e._k)}else e.textContent=t(e._k)}});
 [].forEach.call(pLang.children,function(b,k){b.setAttribute('aria-current',k===i?'true':'false');b.setAttribute('aria-checked',k===i?'true':'false')});
 cH.setAttribute('aria-label',t('move'));head.setAttribute('aria-label',t('wmove'));cB.setAttribute('aria-label',t('desc'));chip.setAttribute('aria-label',t('desc'));mode();paintTools();aHome.href=ROOT+'?lang='+LC[i].replace('-tw','-TW').replace('-cn','-CN');
 if(A.home){var hd=$('#hdrDark');if(hd){hd.setAttribute('aria-label',t('dark'));hd.title=t('dark')}bBook.title=t('book')}
 paint();sync()}
new MutationObserver(relang).observe(R,{attributes:true,attributeFilter:['lang']});
if(A.home){new MutationObserver(theme).observe(R,{attributes:true,attributeFilter:['data-theme']})}
theme();relang();if(!A.list)measure();
if(G.m==='side'){pk.hidden=false;seatPk();setTimeout(seat,1500)}
/* 지금 보는 항목을 [AI로 더 묻기]에 내준다. lines 는 한 줄 요약과, 그 요약에 없는 첫 문장 */
function sceneNow(){
 var f=DB[SLUG],i=li(),x=cur&&item(cur.p,cur.id),l,n,r,a;if(A.list||!f)return null;if(!x)return{work:f.title[i],url:SITE+rel({path:f.dir+'/'+SLUG+'.html'}),lines:[]};
 l=x.l[i];n=sceneNo(SLUG,cur.id);a=[];l.d.forEach(function(z){if(typeof z!=='string'){if(z.length<2)return;z=z[0]+': '+z[1].replace(/\n/g,' ')}a=a.concat(W.USANNOTE_ASK?W.USANNOTE_ASK.sentences(z):[z])});
 r=a.filter(function(z){return z.indexOf(l.s)<0&&z.length>8})[0];
 return{work:f.title[i],no:n,total:f.items.length,title:l.t,year:cY.textContent||l.y,lines:[l.s,r],url:SITE+rel({path:f.dir+'/'+SLUG+'.html',scene:n,item:n?'':cur.id})}}
/* 설명 카드 머리줄의 [AI로 더 묻기]. 작품은 이 파일이 먼저 실행되므로 단추 스크립트가 온 뒤에 넣는다 */
if(!A.list)addEventListener('load',function(){var K=W.USANNOTE_ASK;if(!K||!K.pill||K.off)return;var b=K.pill(null,'mini');b.style.flex='none';b.style.margin='0 6px';cH.insertBefore(b,cX)});
W.USANNOTE_WORDBOOK={scene:sceneNow,open:function(){open(cur)},current:function(){return cur},size:function(){return book.length+extra().length}};
W.dispatchEvent(new CustomEvent('usannote:wordbook-ready'));
if(A.list)return;
loadFile(SLUG).then(function(j){if(!j)return;R.classList.add('uwb-on');tick(true);arrive();later();setInterval(tick,200);addEventListener('resize',function(){place()})});
})();
