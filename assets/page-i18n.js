/* 우산노트 공용 화면 번역 (2026-12-30)
   각 페이지의 자체 번역이 다루지 않는 화면 문구·보조 텍스트(aria-label·title·alt 등)를 보이는 언어에 맞춘다.
   · 사전: 한국어 원문 → [en, ja, zh-CN, zh-TW]. 페이지 전용 사전은 <script data-dict="…js"> 로 알려 주면 한국어가 아닐 때만 받는다(window.USAN_PI18N).
   · 사전에 없는 글은 그대로 둔다. 한국어로 돌아오면 원문을 되살린다.
   · 언어는 <html lang> 을 따른다. 자체 언어 메뉴가 없는 페이지는 <script data-own-lang> 으로 저장된 언어(usan_lang)를 <html lang> 에 적용한다. */
(function(){
'use strict';
var doc=document, root=doc.documentElement, me=doc.currentScript;
var COMMON={"닫기":["Close","閉じる","关闭","關閉"],
"언어 선택":["Select language","言語を選択","选择语言","選擇語言"],
"장면 설명":["Scene details","場面の説明","场景说明","場景說明"],
"연표·캡션 불투명도":["Timeline and caption opacity","年表・字幕の不透明度","时间轴与字幕不透明度","時間軸與字幕不透明度"],
"오류 제보":["Report an error","誤りを報告","报告错误","報告錯誤"],
"전체":["Full","全体","全屏","全螢幕"],
"가로로":["Landscape","横向き","横屏","橫向"],
"세로로":["Portrait","縦向き","竖屏","直向"],
"연표 ON":["Timeline ON","年表 ON","时间轴 ON","時間軸 ON"],
"연표 OFF":["Timeline OFF","年表 OFF","时间轴 OFF","時間軸 OFF"],
"설명":["Details","説明","说明","說明"],
"현재 장면 요약":["Current scene summary","現在の場面の要約","当前场景摘要","當前場景摘要"],
"창 투명도 조절":["Adjust window opacity","ウィンドウの透明度を調整","调整窗口透明度","調整視窗透明度"],
"연표 창 조작":["Timeline window controls","年表ウィンドウの操作","时间轴窗口操作","時間軸視窗操作"],
"연표를 가장자리에 수납":["Tuck timeline to the edge","年表を端にしまう","将时间轴收至边缘","將時間軸收至邊緣"],
"가장자리에 수납":["Tuck to the edge","端にしまう","收至边缘","收至邊緣"],
"지도":["Map","地図","地图","地圖"],
"지도 확대·축소":["Map zoom","地図の拡大・縮小","地图缩放","地圖縮放"],
"범례 숨기기":["Hide legend","凡例を隠す","隐藏图例","隱藏圖例"],
"범례 보이기":["Show legend","凡例を表示","显示图例","顯示圖例"],
"장면 설명 투명도 조절":["Adjust details opacity","説明の透明度を調整","调整说明透明度","調整說明透明度"],
"장면 설명 투명도":["Details opacity","説明の透明度","说明透明度","說明透明度"],
"장면 설명 창 조작":["Details window controls","説明ウィンドウの操作","说明窗口操作","說明視窗操作"],
"설명을 가장자리에 수납":["Tuck details to the edge","説明を端にしまう","将说明收至边缘","將說明收至邊緣"],
"설명 접기":["Collapse details","説明を折りたたむ","收起说明","收起說明"],
"설명 펼치기":["Expand details","説明を開く","展开说明","展開說明"],
"접기":["Collapse","折りたたむ","收起","收起"],
"펼치기":["Expand","開く","展开","展開"],
"설명을 기본 위치로 되돌리기":["Reset details position","説明を元の位置に戻す","将说明移回默认位置","將說明移回預設位置"],
"가로 보기 재생·배속":["Landscape playback and speed","横向き表示の再生・速度","横屏播放与倍速","橫向播放與倍速"],
"음성 설명 재생":["Play audio guide","音声ガイドを再生","播放语音导览","播放語音導覽"],
"장면·음성 조작":["Scene and audio controls","場面・音声の操作","场景与语音操作","場景與語音操作"],
"전체 재생 진행":["Overall playback progress","全体の再生進行","整体播放进度","整體播放進度"],
"장면 연표":["Scene timeline","場面の年表","场景时间轴","場景時間軸"],
"음성 도슨트와 화면 조작":["Audio guide and screen controls","音声ガイドと画面操作","语音导览与画面操作","語音導覽與畫面操作"],
"하단 바 접기":["Collapse bottom bar","下部バーを折りたたむ","收起底部栏","收起底部列"],
"하단 바 펼치기":["Expand bottom bar","下部バーを開く","展开底部栏","展開底部列"],
"확대 원래대로 (100%)":["Reset zoom (100%)","拡大を元に戻す (100%)","重置缩放 (100%)","重置縮放 (100%)"],
"확대 원래대로 (↺)":["Reset zoom (↺)","拡大を元に戻す (↺)","重置缩放 (↺)","重置縮放 (↺)"],
"빠른 조작":["Quick controls","クイック操作","快捷操作","快捷操作"],
"지도 도구":["Map tools","地図ツール","地图工具","地圖工具"],
"연표 불투명도":["Timeline opacity","年表の不透明度","时间轴不透明度","時間軸不透明度"],
"연표·캡션 불투명도 25%에서 100%":["Timeline and caption opacity, 25% to 100%","年表・字幕の不透明度 25%〜100%","时间轴与字幕不透明度 25%至100%","時間軸與字幕不透明度 25%至100%"],
"지도 축소 (−)":["Zoom out (−)","地図を縮小 (−)","缩小地图 (−)","縮小地圖 (−)"],
"지도 확대 (＋)":["Zoom in (＋)","地図を拡大 (＋)","放大地图 (＋)","放大地圖 (＋)"],
"지도 축소":["Zoom out","地図を縮小","缩小地图","縮小地圖"],
"지도 확대":["Zoom in","地図を拡大","放大地图","放大地圖"],
"전체 화면으로 크게 보기":["View full screen","全画面で大きく見る","全屏查看","全螢幕檢視"],
"전체 화면 닫기":["Close full screen","全画面を閉じる","关闭全屏","關閉全螢幕"],
"전체 화면 조작":["Full screen controls","全画面の操作","全屏操作","全螢幕操作"],
"전체 화면 지도 도구":["Full screen map tools","全画面の地図ツール","全屏地图工具","全螢幕地圖工具"],
"전체 화면":["Full screen","全画面","全屏","全螢幕"],
"화면 방향을 가로로 전환":["Switch to landscape","画面を横向きに切替","切换为横屏","切換為橫向"],
"화면 방향을 세로로 전환":["Switch to portrait","画面を縦向きに切替","切换为竖屏","切換為直向"],
"연표·캡션 표시 켜짐 — 누르면 숨기기":["Timeline and captions on. Tap to hide","年表・字幕を表示中。押すと隠す","时间轴与字幕已显示，点按隐藏","時間軸與字幕已顯示，點按隱藏"],
"연표·캡션 표시 꺼짐 — 누르면 보이기":["Timeline and captions off. Tap to show","年表・字幕は非表示。押すと表示","时间轴与字幕已隐藏，点按显示","時間軸與字幕已隱藏，點按顯示"],
"연표·캡션 불투명도 조절":["Adjust timeline and caption opacity","年表・字幕の不透明度を調整","调整时间轴与字幕不透明度","調整時間軸與字幕不透明度"],
"단어집":["Glossary","用語集","词汇表","詞彙表"],
"단어집을 가장자리에 수납":["Tuck glossary to the edge","用語集を端にしまう","将词汇表收至边缘","將詞彙表收至邊緣"],
"단어 검색":["Search terms","用語を検索","搜索词汇","搜尋詞彙"],
"단어":["Term","用語","词汇","詞彙"],
"뜻":["Meaning","意味","释义","釋義"],
"불투명도":["Opacity","不透明度","不透明度","不透明度"],
"연표 농도 25%에서 100%":["Timeline opacity, 25% to 100%","年表の濃さ 25%〜100%","时间轴浓度 25%至100%","時間軸濃度 25%至100%"],
"단어집 농도 25%에서 100%":["Glossary opacity, 25% to 100%","用語集の濃さ 25%〜100%","词汇表浓度 25%至100%","詞彙表濃度 25%至100%"],
"언어":["Language","言語","语言","語言"],
"이전 장면":["Previous scene","前の場面","上一场景","上一場景"],
"다음 장면":["Next scene","次の場面","下一场景","下一場景"],
"지도 화면 크기와 범례":["Map size and legend","地図の表示サイズと凡例","地图尺寸与图例","地圖尺寸與圖例"],
"세로 전체화면":["Portrait full screen","縦向き全画面","竖屏全屏","直向全螢幕"],
"가로 전체화면":["Landscape full screen","横向き全画面","横屏全屏","橫向全螢幕"],
"문화재 2D 그래픽 크게 보기":["Enlarge the heritage graphic","文化財2Dグラフィックを拡大","放大查看文物图","放大檢視文物圖"],
"크게 보기 닫기":["Close enlarged view","拡大表示を閉じる","关闭放大视图","關閉放大檢視"],
"종료":["End","終了","结束","結束"],
"이전":["Previous","前へ","上一步","上一步"],
"다음":["Next","次へ","下一步","下一步"],
"전체 영토 미리보기":["Full territory preview","全領土プレビュー","全境预览","全境預覽"],
"3D 지구본을 불러오는 중…":["Loading the 3D globe…","3D地球儀を読み込み中…","正在加载3D地球仪…","正在載入3D地球儀…"],
"자동 재생":["Autoplay","自動再生","自动播放","自動播放"],
"지도 열기 →":["Open map →","地図を開く →","打开地图 →","開啟地圖 →"],
"유튜브 본편 곧 공개 · 1분 3D 미리보기":["Full episode on YouTube soon · 1-min 3D preview","YouTube本編は近日公開 · 1分3Dプレビュー","YouTube正片即将上线 · 1分钟3D预览","YouTube正片即將上線 · 1分鐘3D預覽"],
"미리보기":["Preview","プレビュー","预览","預覽"],
"5개국어":["5 languages","5言語","5种语言","5種語言"],
"테마 설정":["Theme settings","テーマ設定","主题设置","主題設定"],
"테마 선택":["Choose theme","テーマを選択","选择主题","選擇主題"],
"역사·교양 소탭 순서":["History and culture tab order","歴史・教養タブの順序","历史人文标签顺序","歷史人文標籤順序"],
"역사·지식 분류":["History and knowledge categories","歴史・知識の分類","历史与知识分类","歷史與知識分類"],
"대항해시대 3D 지구본 — 1600년, 세계를 잇는 대서양·태평양 항로":["Age of Exploration 3D globe: Atlantic and Pacific routes linking the world in 1600","大航海時代の3D地球儀 — 1600年、世界を結ぶ大西洋・太平洋航路","大航海时代3D地球仪 — 1600年连接世界的大西洋与太平洋航线","大航海時代3D地球儀 — 1600年連接世界的大西洋與太平洋航線"],
"한국사 한 장 통합 연표 A3 가로 미리보기 — 6시대 4행 동시 비교":["Korean history one-page timeline, A3 landscape preview","韓国史一枚年表 A3横プレビュー — 6時代を4行で比較","韩国史一页年表 A3横版预览 — 六个时代四行对照","韓國史一頁年表 A3橫版預覽 — 六個時代四行對照"],
"자료 출처와 검수 정보":["Sources and verification","資料の出典と検証情報","资料来源与核验信息","資料來源與查核資訊"],
"자료 출처와 검수 안내":["About sources and verification","資料の出典と検証の案内","资料来源与核验说明","資料來源與查核說明"],
"우산노트 공식 소셜 미디어":["Usan Note social media","Usan Note 公式ソーシャルメディア","Usan Note 官方社交媒体","Usan Note 官方社交媒體"],
"맨 위로":["Back to top","一番上へ","返回顶部","返回頂部"],
"재생":["Play","再生","播放","播放"],
"일시정지":["Pause","一時停止","暂停","暫停"],
"색상":["Colour","色","颜色","顏色"],
"시계 스타일":["Clock style","時計のスタイル","时钟样式","時鐘樣式"],
"표시 모드":["Display mode","表示モード","显示模式","顯示模式"],
"언어와 표시 모드":["Language and display mode","言語と表示モード","语言与显示模式","語言與顯示模式"],
"재생 컨트롤":["Playback controls","再生コントロール","播放控制","播放控制"],
"재생 위치":["Playback position","再生位置","播放位置","播放位置"],
"재생 속도":["Playback speed","再生速度","播放速度","播放速度"],
"재생/일시정지 (Space)":["Play/Pause (Space)","再生/一時停止 (Space)","播放/暂停 (Space)","播放/暫停 (Space)"],
"재생 (Space)":["Play (Space)","再生 (Space)","播放 (Space)","播放 (Space)"],
"일시정지 (Space)":["Pause (Space)","一時停止 (Space)","暂停 (Space)","暫停 (Space)"],
"재생 속도 1배":["Speed 1×","再生速度 1倍","播放速度 1倍","播放速度 1倍"],
"재생 속도 1배 (누르면 2배)":["Speed 1× (tap for 2×)","再生速度 1倍 (押すと2倍)","播放速度 1倍 (点按切换为2倍)","播放速度 1倍 (點按切換為2倍)"],
"재생 속도 2배 (누르면 4배)":["Speed 2× (tap for 4×)","再生速度 2倍 (押すと4倍)","播放速度 2倍 (点按切换为4倍)","播放速度 2倍 (點按切換為4倍)"],
"재생 속도 4배 (누르면 1배)":["Speed 4× (tap for 1×)","再生速度 4倍 (押すと1倍)","播放速度 4倍 (点按切换为1倍)","播放速度 4倍 (點按切換為1倍)"],
"재생 속도 1×":["Speed 1×","再生速度 1×","播放速度 1×","播放速度 1×"],
"재생 속도 2×":["Speed 2×","再生速度 2×","播放速度 2×","播放速度 2×"],
"재생 속도 4×":["Speed 4×","再生速度 4×","播放速度 4×","播放速度 4×"],
"자막":["Captions","字幕","字幕","字幕"],
"자막 화면 (C)":["Caption view (C)","字幕表示 (C)","字幕画面 (C)","字幕畫面 (C)"],
"클린":["Clean","クリーン","纯净","純淨"],
"클린 화면 (C)":["Clean view (C)","クリーン表示 (C)","纯净画面 (C)","純淨畫面 (C)"],
"소리 켜기":["Sound on","音をオン","开启声音","開啟聲音"],
"소리 끄기":["Sound off","音をオフ","关闭声音","關閉聲音"],
"소리 켜기 (탭하면 소리가 켜집니다)":["Sound on (tap to unmute)","音をオン (タップで再生)","开启声音 (点按即可)","開啟聲音 (點按即可)"],
"소리를 켜려면 여기를 탭하세요":["Tap here for sound","タップして音をオン","点按此处开启声音","點按此處開啟聲音"],
"우산노트 홈으로":["Usan Note home","Usan Note ホームへ","返回 Usan Note 首页","返回 Usan Note 首頁"],
"← 우산노트":["← Usan Note","← Usan Note","← Usan Note","← Usan Note"],
"☂️ 우산노트 · usannote.com":["☂️ Usan Note · usannote.com","☂️ Usan Note · usannote.com","☂️ Usan Note · usannote.com","☂️ Usan Note · usannote.com"],
"이 브라우저에서는 3D(WebGL)를 사용할 수 없어 2D 지도로 표시합니다.":["3D is not available in this browser, so the 2D map is shown.","このブラウザでは3Dを利用できないため、2D地図を表示します。","此浏览器无法使用3D，将显示2D地图。","此瀏覽器無法使用3D，將顯示2D地圖。"]};
var DICTURL=me&&me.getAttribute('data-dict'), PAGE=window.USAN_PI18N||{}, IDX={en:0,ja:1,'zh-CN':2,'zh-TW':3}, HAN=/[\uac00-\ud7a3]/;
var ATTRS=['aria-label','title','alt','placeholder','aria-valuetext'];
var ONLY_ATTR={'우산노트':['Usan Note','Usan Note','Usan Note','Usan Note']};
var SCN=[['Scene $1 / $2','場面 $1 / $2','场景 $1 / $2','場景 $1 / $2']];
function norm(l){ l=String(l||'ko'); if(/^zh[-_]?(hant|tw|hk)/i.test(l)) return 'zh-TW'; if(/^zh/i.test(l)) return 'zh-CN'; l=l.slice(0,2).toLowerCase(); return l==='en'||l==='ja'?l:'ko'; }
function saved(){ try{ return localStorage.getItem('usan_lang'); }catch(e){ return null; } }
var cur='ko';
function look(s,i,attr){ var v=PAGE[s]||COMMON[s]||(attr&&ONLY_ATTR[s]); return v?v[i]:null; }
function tr(s,attr){
  var i=IDX[cur]; if(i==null) return null; var v=look(s,i,attr), m; if(v!=null) return v;
  if((m=/^장면 (\d+) \/ (\d+)(?: · (.*))?$/.exec(s))){ var h=SCN[0][i].replace('$1',m[1]).replace('$2',m[2]); if(m[3]==null) return h; if(!HAN.test(m[3])) return h+' · '+m[3];
    var t=look(m[3],i), q; if(t==null&&(q=/^(.*?[\uac00-\ud7a3)]) ((?:BC |AD )?\d.*)$/.exec(m[3]))&&(t=look(q[1],i))!=null) t+=' '+q[2]; return t==null?null:h+' · '+t; }
  if((m=/^재생 속도 (.+?) — 누르면 다음 배속$/.exec(s))) return ['Speed $1. Tap for the next speed','再生速度 $1。押すと次の速度','播放速度 $1，点按切换倍速','播放速度 $1，點按切換倍速'][i].replace('$1',m[1]);
  if((m=/^불투명도 (\d+)%로 (낮추기|되돌리기)$/.exec(s))) return [(m[2]==='낮추기'?'Lower opacity to ':'Restore opacity to ')+m[1]+'%','不透明度を'+m[1]+'%に'+(m[2]==='낮추기'?'下げる':'戻す'),(m[2]==='낮추기'?'将不透明度降至':'将不透明度恢复至')+m[1]+'%',(m[2]==='낮추기'?'將不透明度降至':'將不透明度恢復至')+m[1]+'%'][i];
  if((m=/^영상 만드는 중(?:\.\.\.|…) (\d+)\/(\d+)초$/.exec(s))) return ['Making the video… $1/$2 s','動画を作成中… $1/$2秒','正在生成视频… $1/$2秒','正在產生影片… $1/$2秒'][i].replace('$1',m[1]).replace('$2',m[2]);
  if((m=/^영상을 시작하지 못했습니다: /.exec(s))) return ['This film needs 3D graphics (WebGL2), which this browser does not provide.','この映像には3Dグラフィックス(WebGL2)が必要ですが、このブラウザでは利用できません。','此影片需要3D图形(WebGL2)，当前浏览器无法使用。','此影片需要3D圖形(WebGL2)，目前瀏覽器無法使用。'][i];
  return null;
}
var TX=new WeakMap(), AT=new WeakMap();
function skip(p){ return !p||(p.closest&&p.closest('script,style,noscript,template,textarea,[data-no-i18n]')); }
function text(n){
  var r=TX.get(n), d=n.data;
  if(r&&d!==r.out){ r=null; TX.delete(n); }
  if(!r&&!HAN.test(d)) return;
  var src=r?r.src:d; if(!r&&skip(n.parentElement)) return;
  if(cur==='ko'){ if(r){ TX.delete(n); if(d!==src) n.data=src; } return; }
  var v=tr(src.replace(/\s+/g,' ').trim(),false);
  if(v==null){ if(r){ TX.delete(n); if(d!==src) n.data=src; } return; }
  var out=/^\s*/.exec(src)[0]+v+/\s*$/.exec(src)[0]; TX.set(n,{src:src,out:out}); if(d!==out) n.data=out;
}
function attrs(e){
  var R=AT.get(e);
  for(var i=0;i<ATTRS.length;i++){ var a=ATTRS[i]; if(!e.hasAttribute(a)) continue; var d=e.getAttribute(a), r=R&&R[a];
    if(r&&d!==r.out) r=null;
    if(!r&&!HAN.test(d)) continue;
    var src=r?r.src:d, v=cur==='ko'?null:tr(src.replace(/\s+/g,' ').trim(),true);
    if(v==null){ if(r){ R[a]=null; if(d!==src) e.setAttribute(a,src); } continue; }
    if(!R){ R={}; AT.set(e,R); } R[a]={src:src,out:v}; if(d!==v) e.setAttribute(a,v); }
}
function walk(n){
  if(n.nodeType===3){ text(n); return; }
  if(n.nodeType!==1||/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(n.tagName)) return;
  attrs(n); var w=doc.createTreeWalker(n,5,null), x; while((x=w.nextNode())){ if(x.nodeType===3) text(x); else attrs(x); }
}
function all(){ if(DICTURL&&cur!=='ko'){ var u=DICTURL; DICTURL=null; var e=doc.createElement('script'); e.src=u; e.onload=function(){ PAGE=window.USAN_PI18N||{}; all(); }; (doc.head||root).appendChild(e); } walk(root); }
function sync(){ var l=norm(root.getAttribute('lang')); if(l!==cur){ cur=l; all(); } }
var own=me&&me.hasAttribute('data-own-lang');
if(own){ var s=saved(); if(s) root.setAttribute('lang',norm(s)); }
cur=norm(root.getAttribute('lang'));
new MutationObserver(function(M){
  for(var i=0;i<M.length;i++){ var m=M[i];
    if(m.type==='attributes'){ if(m.attributeName==='lang'){ if(m.target===root) sync(); } else if(cur!=='ko') attrs(m.target); }
    else if(cur==='ko') continue;
    else if(m.type==='characterData') text(m.target);
    else for(var j=0;j<m.addedNodes.length;j++) walk(m.addedNodes[j]); }
}).observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS.concat('lang')});
if(cur!=='ko') all();
doc.addEventListener('DOMContentLoaded',function(){ if(cur!=='ko') all(); });
window.USAN_PAGE_I18N={lang:function(){ return cur; },set:function(l,save){ l=norm(l); if(save){ try{ localStorage.setItem('usan_lang',l); }catch(e){} } root.setAttribute('lang',l); }};
})();
