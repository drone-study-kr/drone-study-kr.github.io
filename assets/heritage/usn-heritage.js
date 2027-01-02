/* 우산노트 · usn-heritage.js v1.1 (2027-01-02) — 유물 · 유적 · 문화재 이름을 누르면 설명과 도해를 띄운다 (규격 S34)

   누르는 것   ① 자막, 명언, 장면 설명, 명작관의 설명 창에 나온 이름(점선 밑줄) ② 지도 위에 선 유적 모형과 그 이름표
   팝업       [실물 사진 또는 도해 | 이름 · 때 · 설명 · 자세한 설명 · 제원 · 지도의 장면], 머리줄에 글씨 크기 − ↺ + 와 ×. 뒤로 가기·Esc·바깥 누르기·× 는 팝업만 닫는다
              role="dialog" 와 data-usn-close 만 붙이면 assets/shell/usn-back.js 가 뒤로 가기를 맡는다(규격 S23). 여기서 방문 기록을 만지지 않는다
   🔒 글씨 크기 조절은 사용자 커스텀 필수 기능이다. 지우거나 숨기지 않는다(CLAUDE.md 3장)
   재생       열고 닫는 동안 영상도 음성도 멈추지 않는다(규격 S35). 뒤를 가리는 어두운 판을 두지 않는다
   글과 그림   heritage.json 과 img/ 는 scripts/build_heritage.py 가 확인된 원본(지도 유적 자료 · 단어장)에서 만든다. 여기에 새 사실을 적지 않는다
              자세한 설명은 detail-<언어>.json 이다. 팝업을 처음 열 때 지금 언어의 것만 받고, 받는 동안에는 한 줄 설명을 먼저 보여 준다
              그림은 자체 모형으로 만든 도해다. photos.json 에 라이선스를 확인한 실물 사진이 있는 유물은 [실물 사진 | 도해]로 골라 보고, 사진 밑에 작가 · 라이선스 · 출처를 늘 적는다
              사진도 저장소의 파일만 쓴다(scripts/heritage_photos.py). 바깥 주소의 그림을 부르지 않는다
   원래 글은 고치지 않는다. 이름의 자리만 재어 밑줄은 CSS Highlight 로 긋고, 누른 점이 그 자리인지 본다(자막 엔진의 글 비교와 부딪히지 않는다)
   쓰는 법     USN_HERITAGE.open('hagia-sophia') · close() · isOpen() */
(function(w,d){
'use strict';
if(w.USN_HERITAGE||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var root=d.documentElement, BASE=new URL('.',(d.currentScript&&d.currentScript.src)||location.origin+'/assets/heritage/').href, V='1.1', IMGV='1.0', KEY='usannote_capbox_v1';
var SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), LG=['ko','en','ja','zh-tw','zh-cn'], DATA=null, names=[];
function has(c){ return root.classList.contains(c); }
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LG.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={ close:['닫기','Close','閉じる','關閉','关闭'], less:['글씨 작게','Smaller text','文字を小さく','縮小文字','缩小文字'], more:['글씨 크게','Larger text','文字を大きく','放大文字','放大文字'], home:['글씨 크기 처음으로','Reset text size','文字サイズを元に戻す','還原文字大小','还原文字大小'],
 size:['글씨 크기','Text size','文字サイズ','文字大小','文字大小'], note:['자체 제작 도해 · 실제 모습과 다를 수 있습니다','Our own illustration. The real object may differ.','自作の図解です。実物と異なる場合があります','自製圖解，可能與實物有所不同','自制图解，可能与实物有所不同'], about:['유물 설명','About','解説','文物說明','文物说明'],
 more2:['자세히','In detail','くわしく','詳細說明','详细说明'], facts:['제원','Facts','データ','基本資料','基本资料'], scene:['지도에서 함께 보기','On the map','地図で見る','在地圖上看','在地图上看'], go:['이 장면 열기','Open this scene','この場面を開く','開啟這個場景','打开这个场景'], nth:['장면 {n}','Scene {n}','場面 {n}','場景 {n}','场景 {n}'],
 real:['실물 사진','Photo','実物写真','實物照片','实物照片'], art:['도해','Illustration','図解','圖解','图解'], pic:['그림 고르기','Choose a picture','画像を選ぶ','選擇圖片','选择图片'], by:['사진','Photo','写真','照片','照片'], src:['출처','Source','出典','來源','来源'], fix:['크기 조정','resized','サイズ変更','調整尺寸','调整尺寸'], pd:['퍼블릭 도메인','Public domain','パブリックドメイン','公有領域','公有领域'], kogl:['공공누리 제1유형(출처표시)','KOGL Type 1 (Attribution)','KOGL 第1類型（出所表示）','公共Nuri 第1類型（標示來源）','公共Nuri 第1类型（标明来源）'] };
function T(k){ return TX[k][li()]; }

/* ═ 이름 찾기 ═ */
/* 짧거나 다른 뜻으로도 쓰이는 이름은 그 편에서만 찾는다 */
var ONLY={jiaozi:/money-power|earth-time-machine/,jikji:/100-inventions|earth-time-machine|history/,ziggurat:/world-civ|bible|alexander|earth-time-machine|lost-cities/,'oracle-bone':/world-civ|100-inventions|earth-time-machine/,cuneiform:/world-civ|100-inventions|earth-time-machine/,florin:/money-power/,'shang-ding':/world-civ/};
function index(){ var i=li(), L=[]; if(!DATA) return; Object.keys(DATA).forEach(function(id){ if(ONLY[id]&&!ONLY[id].test(SLUG)) return; var e=DATA[id]; [e.n[i]].concat(e.a?e.a[i]:[]).forEach(function(s){ if(s&&s.length>1) L.push([s,id]); }); }); L.sort(function(a,b){ return b[0].length-a[0].length; }); names=L; names.li=i; }
/* 낱말 가운데에서 잘라 찾지 않는다: 한국어는 앞 글자가 한글이면, 영어는 앞뒤가 글자면 다른 낱말이다(순'교자', 'caravel'la) */
function edge(s,a,b,i){ if(i===0) return !/[가-힣]/.test(s.charAt(a-1)); if(i===1) return !/[A-Za-zÀ-ɏ]/.test(s.charAt(a-1))&&!/[A-Za-zÀ-ɏ]/.test(s.charAt(b)); return true; }
function spots(s){ var out=[], i=names.li; for(var k=0;k<names.length;k++){ var n=names[k][0], a=-1; while((a=s.indexOf(n,a+1))>=0){ var b=a+n.length; if(!edge(s,a,b,i)) continue; if(out.some(function(o){ return a<o[1]&&b>o[0]; })) continue; out.push([a,b,names[k][1]]); } } return out; }
var ZONE='#gvCap .gv-cap-line,#speechBar.on .sbl,#speechBar.on .sbc,.side :is(.ctitle,.lede,.pts li,.exam p,.link),#uwb .uwb-chip .uwb-t,#uwb .uwb-chip .uwb-body,html[data-usn="stardust-3d"] #cap';
function zones(){ var L=[].slice.call(d.querySelectorAll(ZONE)), s=w.MuseumHud&&w.MuseumHud.strip; if(s&&s.on()) L.push(s.line); return L; }
var found=[], sig='';
function scan(){ if(!DATA||d.hidden) return; if(names.li!==li()) index(); var Z=zones(), t=names.li+'|'+Z.map(function(z){ return z.textContent; }).join('\n'); if(t===sig&&!found.some(function(f){ return f.r.collapsed||!f.r.startContainer.isConnected; })) return; sig=t; found=[];   /* 글이 같아도 마디를 새로 만들면 자리를 잃는다 */
  Z.forEach(function(z){ var W=d.createTreeWalker(z,4), n; while((n=W.nextNode())){ if(n.data.length<2||n.parentElement&&n.parentElement.closest('button,a,script,style')) continue; spots(n.data).forEach(function(o){ var r=d.createRange(); r.setStart(n,o[0]); r.setEnd(n,o[1]); found.push({r:r,id:o[2],z:z}); }); } });
  if(w.CSS&&CSS.highlights&&w.Highlight){ if(found.length) CSS.highlights.set('usn-her',new (Function.prototype.bind.apply(Highlight,[null].concat(found.map(function(f){ return f.r; }))))()); else CSS.highlights.delete('usn-her'); }
  keys(); }
function shown(e){ for(var n=e;n&&n.nodeType===1;n=n.parentElement||(n.getRootNode().host||null)){ var c=getComputedStyle(n); if(c.visibility==='hidden'||c.display==='none'||+c.opacity<.06) return false; } return !!e.getClientRects().length; }
function at(x,y){ for(var i=0;i<found.length;i++){ var f=found[i]; if(!f.z.isConnected) continue; var q=f.r.getClientRects(); for(var k=0;k<q.length;k++){ var r=q[k], py=Math.max(6,(32-r.height)/2), px=Math.max(4,(32-r.width)/2); if(r.width&&x>=r.left-px&&x<=r.right+px&&y>=r.top-py&&y<=r.bottom+py&&shown(f.z)) return f; } } return null; }

/* ═ 누르기 ═  짧게 누른 것만 받는다. 꾹 누르기(옮기기)와 끌기(지도 돌리기)는 그대로 지나간다 */
var down=null, eat=0, BUSY='button,a[href],input,textarea,select,usn-select,[role="slider"],[role="dialog"],dialog,.usn-set,.usn-menu,.usn-capt';
w.addEventListener('pointerdown',function(e){ if(!e.isTrusted&&!e.usnTest) return; down=null; if(box&&!box.contains(e.target)) shutSoon=Date.now(); if(e.button>0||!e.isPrimary||has('usn-lock')) return;
  var t=e.composedPath?e.composedPath()[0]:e.target, m=t.closest&&t.closest('.mon'); if(m&&m.dataset.mon&&(!DATA||DATA[m.dataset.mon])){ down={x:e.clientX,y:e.clientY,t:Date.now(),id:m.dataset.mon,p:e.pointerId}; return; }
  var f=at(e.clientX,e.clientY); if(!f) return; var c=t.closest&&t.closest(BUSY); if(c&&!c.contains(f.z)&&!(f.z.getRootNode()!==d&&false)) return; down={x:e.clientX,y:e.clientY,t:Date.now(),id:f.id,p:e.pointerId}; },{capture:true,passive:true});
w.addEventListener('pointerup',function(e){ var s=down, was=shutSoon; down=null; shutSoon=0; if(s&&e.pointerId===s.p&&Date.now()-s.t<400&&Math.hypot(e.clientX-s.x,e.clientY-s.y)<9&&!(w.USN_CAP&&USN_CAP.busy())){ eat=Date.now()+450; open(s.id,null,s.y); return; } if(was) close(); },{capture:true,passive:true});
w.addEventListener('click',function(e){ if(Date.now()<eat&&(e.isTrusted||e.usnTest)&&!(box&&box.contains(e.target))){ eat=0; e.stopImmediatePropagation(); e.preventDefault(); return; }
  /* 키보드로 유적 이름표를 눌렀을 때 */
  var m=e.target.closest&&e.target.closest('.mon'); if(m&&!e.detail&&m.dataset.mon&&(!DATA||DATA[m.dataset.mon])){ e.stopImmediatePropagation(); e.preventDefault(); open(m.dataset.mon); } },true);
var shutSoon=0;

/* ═ 팝업 ═ */
var css=d.createElement('style'); css.id='usn-heritage-css'; css.textContent=
'::highlight(usn-her){text-decoration:underline dotted #e6cc92 2px}#speechBar::highlight(usn-her){color:#ffe3a0}'+
'#usnPop{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:2147482400;pointer-events:none}html.ux-land #usnPop{width:100vh;height:100vw;left:100vw;transform-origin:0 0;transform:rotate(90deg)}html.ux-land.land-ccw #usnPop{left:0;top:100vh;transform:rotate(-90deg)}'+
'#usnPop .usn-her{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;flex-direction:column;box-sizing:border-box;width:min(440px,calc(100% - 20px));max-height:min(74%,620px);border:1px solid var(--usn-edge,rgba(217,177,84,.5));border-radius:16px;background:linear-gradient(var(--usn-panel-s,rgba(10,20,38,.97)),var(--usn-panel-s,rgba(10,20,38,.97))),#0b1526;box-shadow:0 18px 46px rgba(0,0,0,.55);color:#F3EDDD;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;text-align:left;word-break:keep-all;pointer-events:auto;outline:0;overflow:hidden;animation:usn-her .18s ease}'+
/* 누른 곳의 반대편에 선다: 아래쪽 자막을 눌렀으면 위에 떠서 자막과 재생 단추를 가리지 않는다 */
'#usnPop .usn-her.up{bottom:auto;top:calc(58px + env(safe-area-inset-top,0px));max-height:min(calc(62% - 10px),560px)}'+
'#usnPop .usn-her:lang(ja),#usnPop .usn-her:lang(zh){word-break:normal;line-break:strict}@keyframes usn-her{from{opacity:.2}to{opacity:1}}'+
'#usnPop .usn-her-h{display:flex;align-items:center;flex:none;padding:5px 5px 5px 8px;border-bottom:1px solid var(--usn-hair,rgba(201,164,84,.18))}'+
'#usnPop .usn-her button{all:unset;position:relative;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:10px;background:none;color:#D9D3C4;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#usnPop .usn-her button svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}'+
'#usnPop .usn-her button:disabled{opacity:.35;cursor:default}#usnPop .usn-her button:focus-visible{outline:2px solid #D2AC5C;outline-offset:-3px}@media(hover:hover){#usnPop .usn-her button:not(:disabled):hover{color:#E6CC92}}'+
'#usnPop .usn-her-b{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}'+
'#usnPop .usn-her-p{display:block;box-sizing:border-box;width:100%;height:auto;aspect-ratio:16/10;object-fit:contain;padding:8px 0 0;background:radial-gradient(ellipse at 50% 62%,rgba(120,146,190,.26),rgba(120,146,190,0) 68%)}#usnPop .usn-her-p[hidden]{display:none}'+
'#usnPop .usn-her-t{padding:12px 18px 16px;font-size:calc(16px*var(--her-k,1))}#usnPop .usn-her-n{margin:0;font-size:1.25em;font-weight:700;line-height:1.3;color:#FBF4E2}#usnPop .usn-her-y{margin-top:3px;font-size:.875em;font-weight:600;line-height:1.4;color:var(--usn-accent,#E6CC92)}#usnPop .usn-her-d{margin:9px 0 0;font-size:1em;font-weight:500;line-height:1.62}#usnPop .usn-her-s{margin-top:11px;font-size:max(12px,.75em);line-height:1.45;color:#A6ADB9}'+
'#usnPop .usn-her-s a{color:inherit;text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}#usnPop .usn-her-s a:focus-visible,#usnPop .usn-her-go:focus-visible{outline:2px solid #D2AC5C;outline-offset:2px}'+
'#usnPop .usn-her-f{min-width:0}#usnPop .usn-her-f .usn-her-s{margin:0;padding:6px 18px 0}#usnPop .usn-her-p.photo{aspect-ratio:auto;height:auto;max-height:300px;padding:0;background:#0006}'+
'#usnPop .usn-her-v{display:flex;gap:6px;padding:8px 18px 0}#usnPop .usn-her-v[hidden]{display:none}#usnPop .usn-her .usn-her-v button{width:auto;height:auto;min-height:36px;padding:0 13px;border:1px solid var(--usn-hair,rgba(201,164,84,.3));border-radius:999px;font-size:13px;font-weight:600;line-height:1}#usnPop .usn-her-v button::before{content:"";position:absolute;inset:-4px 0}#usnPop .usn-her .usn-her-v button[aria-checked="true"]{border-color:var(--usn-accent,#E6CC92);color:var(--usn-accent,#E6CC92)}'+
'#usnPop .usn-her-x:empty{display:none}#usnPop .usn-her-g{margin-top:16px;padding-top:12px;border-top:1px solid var(--usn-hair,rgba(201,164,84,.18))}#usnPop .usn-her-k{font-size:max(12px,.8125em);font-weight:700;line-height:1.4;color:var(--usn-accent,#E6CC92)}#usnPop .usn-her-g .usn-her-i{margin-top:6px;font-size:.9375em;font-weight:500;line-height:1.66;color:#E4DECF}'+
'#usnPop .usn-her-r{display:grid;grid-template-columns:minmax(4.2em,max-content) minmax(0,1fr);gap:5px 14px;margin-top:7px;font-size:.9375em;line-height:1.5}#usnPop .usn-her-r>:nth-child(odd){color:#A6ADB9;max-width:8em}'+
'#usnPop .usn-her-c+.usn-her-c{margin-top:14px}#usnPop .usn-her-c b{display:block;margin-top:7px;font-size:1em;font-weight:700;line-height:1.4;color:#FBF4E2}#usnPop .usn-her-c small{display:block;margin-top:2px;font-size:max(12px,.8125em);line-height:1.45;color:#A6ADB9}#usnPop .usn-her-go{display:inline-flex;align-items:center;min-height:36px;margin-top:4px;font-size:max(13px,.875em);font-weight:600;color:var(--usn-accent,#E6CC92);text-decoration:underline;text-underline-offset:3px}'+
'@media(max-height:520px){#usnPop .usn-her.usn-her{top:auto;width:min(620px,calc(100% - 20px));max-height:calc(100% - 20px);bottom:10px}#usnPop .usn-her-b{display:grid;grid-template-columns:42% 1fr;align-items:start}#usnPop .usn-her button{height:38px}}'+
'html.ux-land #usnPop .usn-her.usn-her{top:auto;width:min(620px,calc(100% - 20px));max-height:calc(100% - 20px);bottom:10px}html.ux-land #usnPop .usn-her-b{display:grid;grid-template-columns:42% 1fr;align-items:start}'+
'@media(min-width:1000px) and (min-height:521px){#usnPop .usn-her.usn-her{left:auto;right:28px;bottom:auto;top:50%;transform:translateY(-50%);width:420px;max-height:min(78%,620px)}}'+
'#usnPop .usn-hk{position:absolute;left:12px;bottom:12px}.usn-hk button{position:absolute;left:0;bottom:0;width:1px;height:1px;margin:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;background:#0c1b31;color:#F4C95D;font:600 14px/1 system-ui,sans-serif}.usn-hk button:focus-visible{width:auto;height:44px;padding:0 16px;border-radius:12px;clip-path:none;outline:2px solid #F4C95D;pointer-events:auto}'+
'@media(prefers-reduced-motion:reduce){#usnPop .usn-her{animation:none}}@media print{#usnPop{display:none}}';
d.head.appendChild(css);
var R=d.createElement('div'); R.id='usnPop'; root.appendChild(R); var hk=d.createElement('div'); hk.className='usn-hk'; R.appendChild(hk);
/* 키보드: 지금 보이는 이름들을 Tab 으로 고를 수 있다. 초점이 오기 전에는 보이지 않는다 */
function keys(){ var ids=found.map(function(f){ return f.id; }).filter(function(x,i,a){ return a.indexOf(x)===i; }); if(hk.contains(d.activeElement)) return; hk.textContent=''; ids.forEach(function(id){ var b=d.createElement('button'); b.type='button'; b.textContent=T('about')+': '+DATA[id].n[li()]; b.addEventListener('click',function(e){ e.stopPropagation(); open(id,b); }); hk.appendChild(b); }); }
var box=null, cur='', back=null, els={};
function kk(v){ var o={}; try{ o=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){} if(v===undefined){ var k=o.her&&+o.her.k; return k>=.8&&k<=2?k:1; } if(Math.abs(v-1)<.005) delete o.her; else o.her={k:v}; try{ if(Object.keys(o).length) localStorage.setItem(KEY,JSON.stringify(o)); else localStorage.removeItem(KEY); }catch(e){} if(w.USN_CAP&&USN_CAP.keep) USN_CAP.keep('her',v); return v; }
function size(v){ v=Math.round(Math.max(.8,Math.min(2,v))*10)/10; kk(v); paint(v); }
function paint(v){ if(!box) return; box.style.setProperty('--her-k',v); els.less.disabled=v<=.8; els.more.disabled=v>=2; els.home.disabled=v===1; }
var IC={less:'<path d="M5 12h14"/>',home:'<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4.500v4h4"/>',more:'<path d="M5 12h14M12 5v14"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>'};
function btn(k){ var b=d.createElement('button'); b.type='button'; b.setAttribute('data-k',k); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>'; els[k]=b; return b; }
function build(){ box=d.createElement('div'); box.className='usn-her'; box.setAttribute('role','dialog'); box.setAttribute('aria-labelledby','usnHerT'); box.setAttribute('data-usn-modal','heritage'); box.tabIndex=-1;
  var h=d.createElement('div'); h.className='usn-her-h'; ['less','home','more'].forEach(function(k){ h.appendChild(btn(k)); }); var gp=d.createElement('div'); gp.style.flex='1'; h.appendChild(gp); var x=btn('close'); x.setAttribute('data-usn-close',''); h.appendChild(x);
  els.less.addEventListener('click',function(){ size(kk()-.1); }); els.more.addEventListener('click',function(){ size(kk()+.1); }); els.home.addEventListener('click',function(){ size(1); }); x.addEventListener('click',function(){ close(); });
  function line(c,t){ var e=d.createElement(t||'div'); e.className=c; return e; }   /* h2 · p · section 은 편마다 전역 스타일이 있어 쓰지 않는다 */
  var b=els.body=line('usn-her-b'), f=line('usn-her-f'); els.pic=new Image(); els.pic.className='usn-her-p'; els.pic.decoding='async'; els.pic.onerror=function(){ if(els.pic.classList.contains('photo')){ broken[cur]=1; fill(); return; } els.pic.hidden=true; els.note.style.display='none'; };
  els.pick=line('usn-her-v'); els.pick.setAttribute('role','radiogroup'); ['real','art'].forEach(function(k){ var q=d.createElement('button'); q.type='button'; q.setAttribute('role','radio'); q.addEventListener('click',function(){ view=k; fill(); }); els[k]=q; els.pick.appendChild(q); });
  els.pick.addEventListener('keydown',function(e){ if(!/^Arrow/.test(e.key)) return; e.preventDefault(); view=view==='art'?'real':'art'; fill(); els[view].focus(); });
  var t=line('usn-her-t'); els.h=line('usn-her-n'); els.h.id='usnHerT'; els.h.setAttribute('role','heading'); els.h.setAttribute('aria-level','2'); els.y=line('usn-her-y'); els.p=line('usn-her-d'); els.x=line('usn-her-x'); els.note=line('usn-her-s');
  [els.h,els.y,els.p,els.x].forEach(function(e){ t.appendChild(e); }); [els.pic,els.note,els.pick].forEach(function(e){ f.appendChild(e); }); b.appendChild(f); b.appendChild(t); box.appendChild(h); box.appendChild(b);
  ['pointerdown','pointerup','pointermove','mousedown','mouseup','touchstart','touchmove','touchend','wheel','click','dblclick'].forEach(function(n){ box.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  box.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } e.stopPropagation(); });
  R.appendChild(box); }
function fill(){ if(!box||!DATA[cur]) return; var e=DATA[cur], i=li(), pg=e.p&&e.p[SLUG]; box.lang=['ko','en','ja','zh-TW','zh-CN'][i];
  els.h.textContent=e.n[i]; els.y.textContent=e.y?e.y[i]:''; els.y.style.display=e.y?'':'none'; els.p.textContent=(pg||e.t)[i]; rich(i,(pg||e.t)[i]);
  els.less.setAttribute('aria-label',T('less')); els.more.setAttribute('aria-label',T('more')); els.home.setAttribute('aria-label',T('home')); els.close.setAttribute('aria-label',T('close')); ['less','more','home','close'].forEach(function(k){ els[k].title=els[k].getAttribute('aria-label'); });
  /* 그림: 확인된 실물 사진이 있으면 사진을 먼저, 없으면 도해만 */
  var ph=PHOTO[cur], on=!!ph&&!broken[cur], real=on&&view==='real'; els.pick.hidden=!on; els.pick.setAttribute('aria-label',T('pic')); ['real','art'].forEach(function(k){ var c=(k==='real')===real; els[k].textContent=T(k); els[k].setAttribute('aria-checked',c?'true':'false'); els[k].tabIndex=c?0:-1; });
  els.note.textContent=''; els.note.style.display=''; if(real) credit(ph); else els.note.textContent=T('note');
  els.pic.classList.toggle('photo',real); els.pic.width=real?ph.w:640; els.pic.height=real?ph.h:480; els.pic.alt=real?e.n[i]:''; var src=real?BASE+ph.src+'?v='+ph.verified:BASE+'img/'+e.img+'.webp?v='+IMGV; if(els.pic.getAttribute('src')!==src){ els.pic.hidden=false; els.pic.src=src; } paint(kk()); }
/* ═ 자세한 설명 ═ */
var DET={}, PHOTO={}, broken={}, view='real';
function el(c,t,x){ var e=d.createElement(t||'div'); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function link(u,x){ var a=el('','a',x); a.href=u; a.target='_blank'; a.rel='noopener noreferrer'; return a; }
/* 사진 밑의 저작자 표시: 사진: 작가 · 라이선스(링크) · 출처(링크) · 크기 조정 */
function credit(p){ var n=els.note, L=p.license==='PD'?T('pd'):p.license==='KOGL-1'?T('kogl'):p.license, h=''; try{ h=new URL(p.source).hostname.replace(/^www\./,''); }catch(e){} n.append(T('by')+': '+p.title+' / '+p.author+' · ',link(p.licenseUrl,L),' · '+T('src')+' ',link(p.source,h==='commons.wikimedia.org'?'Wikimedia Commons':h),' · '+T('fix')); }
function need(i){ if(DET[i]) return; DET[i]={wait:1}; fetch(BASE+'detail-'+LG[i]+'.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ DET[i]=j.items; if(box&&li()===i) fill(); }).catch(function(){ delete DET[i]; }); }
function rich(i,one){
  need(i); var q=!DET[i]||DET[i].wait?null:DET[i][cur]||{}, sig=i+cur+SLUG+!!q; if(els.x.sig===sig) return; els.x.sig=sig; els.x.textContent=''; if(!q) return;
  function part(k){ var g=el('usn-her-g'); g.appendChild(el('usn-her-k','div',T(k))); els.x.appendChild(g); return g; }
  var same=function(t){ return one.replace(/\s/g,'').indexOf(t.replace(/\s/g,''))>=0; }, B=(q.b||[]).filter(function(t){ return !same(t); }), g;
  if(B.length){ g=part('more2'); B.forEach(function(t){ g.appendChild(el('usn-her-i','div',t)); }); }
  if(q.f){ g=part('facts'); var r=el('usn-her-r'); q.f.forEach(function(x){ r.appendChild(el('','span',x[0])); r.appendChild(el('','span',x[1])); }); g.appendChild(r); }
  if(q.s){ g=part('scene'); q.s.slice().sort(function(a,b){ return (b.w===SLUG)-(a.w===SLUG); }).forEach(function(x){ var c=el('usn-her-c'); c.appendChild(el('','b',x.h)); c.appendChild(el('','small',[x.k,T('nth').replace('{n}',x.n),x.y,x.o].filter(Boolean).join(' · '))); c.appendChild(el('usn-her-i','div',x.t));
    if(x.w!==SLUG){ var a=el('usn-her-go','a',T('go')); a.href=new URL('../../'+x.w+'.html',BASE).href+'?scene='+x.n+'&lang='+LG[i]; c.appendChild(a); } g.appendChild(c); }); }
}
function open(id,from,y){ if(!DATA){ go(function(){ open(id,from,y); }); return false; } if(!DATA[id]) return false; if(id!==cur) view='real'; if(!box){ back=from||null; build(); } cur=id; fill(); els.body.scrollTop=0; if(y!==undefined) box.classList.toggle('up',y>(root.classList.contains('ux-land')?innerWidth:innerHeight)*.42); try{ box.focus({preventScroll:true}); }catch(e){} if(w.USAN_MON&&USAN_MON.close) try{ USAN_MON.close(); }catch(e){} if(w.USN_BACK) USN_BACK.sync(); return true; }
function close(){ if(!box) return; var b=box; box=null; cur=''; els={}; b.remove(); if(back&&back.isConnected) try{ back.focus({preventScroll:true}); }catch(e){} back=null; if(w.USN_BACK) USN_BACK.sync(); }
w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&box&&!box.contains(d.activeElement)){ e.preventDefault(); e.stopImmediatePropagation(); close(); } },true);
new MutationObserver(function(){ sig=''; if(DATA){ index(); scan(); } fill(); }).observe(root,{attributes:true,attributeFilter:['lang']});

/* ═ 시작 ═  첫 화면이 다 뜬 뒤에 자료를 받는다 */
var asked=null;
function go(then){ asked=asked||Promise.all([fetch(BASE+'heritage.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }),fetch(BASE+'photos.json?v='+V).then(function(r){ return r.ok?r.json():{}; }).catch(function(){ return {}; })]).then(function(j){ PHOTO=j[1].items||{}; DATA=j[0].items; index(); scan(); setInterval(scan,350); });
  asked.then(typeof then==='function'?then:null).catch(function(){ asked=null; }); }
if(w.requestIdleCallback) requestIdleCallback(go,{timeout:2500}); else setTimeout(go,900);
w.USN_HERITAGE={version:V,open:open,close:close,isOpen:function(){ return !!box; },
  /* 점검용 */
  state:function(){ return {ready:!!DATA,open:cur,k:kk(),found:found.filter(function(f){ return f.z.isConnected&&!f.r.collapsed&&shown(f.z); }).map(function(f){ var r=f.r.getClientRects()[0]; return {id:f.id,text:f.r.toString(),x:r?r.left+r.width/2:0,y:r?r.top+r.height/2:0}; })}; }};
})(window,document);
