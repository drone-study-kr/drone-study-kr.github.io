/* 우산노트 · usn-heritage.js v1.1 (2027-01-02) — 유물 · 유적 · 문화재 이름을 누르면 설명과 도해를 띄운다 (규격 S34)

   누르는 것   ① 자막, 명언, 장면 설명, 명작관의 설명 창에 나온 이름(점선 밑줄) ② 지도 위에 선 유적 모형과 그 이름표
   팝업       [도해 | 이름 · 때 · 설명], 머리줄에 글씨 크기 − ↺ + 와 ×. 뒤로 가기·Esc·바깥 누르기·× 는 팝업만 닫는다
              role="dialog" 와 data-usn-close 만 붙이면 assets/shell/usn-back.js 가 뒤로 가기를 맡는다(규격 S23). 여기서 방문 기록을 만지지 않는다
   🔒 글씨 크기 조절은 사용자 커스텀 필수 기능이다. 지우거나 숨기지 않는다(CLAUDE.md 3장)
   재생       열고 닫는 동안 영상도 음성도 멈추지 않는다(규격 S35). 뒤를 가리는 어두운 판을 두지 않는다
   글과 그림   heritage.json 과 img/ 는 scripts/build_heritage.py 가 확인된 원본(지도 유적 자료 · 단어장)에서 만든다. 여기에 새 사실을 적지 않는다
              그림은 자체 모형으로 만든 도해다. 바깥 사진을 부르지 않는다
   원래 글은 고치지 않는다. 이름의 자리만 재어 밑줄은 CSS Highlight 로 긋고, 누른 점이 그 자리인지 본다(자막 엔진의 글 비교와 부딪히지 않는다)
   사람       assets/people/usn-people.js 가 add() 로 위인 초상을 맡긴다. 같은 팝업, 같은 글씨 크기를 쓴다(who 1 사람 · find 이 편의 글에서 이름을 찾을지 · src 그림 · note 그림의 종류 · go 다른 쪽의 장면)
   쓰는 법     USN_HERITAGE.open('hagia-sophia') · close() · isOpen() · add({이름: 자료}) · find('글') → 글에 나온 이름들 */
(function(w,d){
'use strict';
if(w.USN_HERITAGE||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var root=d.documentElement, BASE=new URL('.',(d.currentScript&&d.currentScript.src)||location.origin+'/assets/heritage/').href, V='1.1', KEY='usannote_capbox_v1';
var SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), LG=['ko','en','ja','zh-tw','zh-cn'], DATA=null, names=[], people={}, FILM=!!w.__U3D_PAGE;
function has(c){ return root.classList.contains(c); }
function li(){ var l=(root.lang||'ko').toLowerCase(), i=LG.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
var TX={ close:['닫기','Close','閉じる','關閉','关闭'], less:['글씨 작게','Smaller text','文字を小さく','縮小文字','缩小文字'], more:['글씨 크게','Larger text','文字を大きく','放大文字','放大文字'], home:['글씨 크기 처음으로','Reset text size','文字サイズを元に戻す','還原文字大小','还原文字大小'],
 size:['글씨 크기','Text size','文字サイズ','文字大小','文字大小'], note:['자체 제작 도해 · 실제 모습과 다를 수 있습니다','Our own illustration. The real object may differ.','自作の図解です。実物と異なる場合があります','自製圖解，可能與實物有所不同','自制图解，可能与实物有所不同'], about:['유물 설명','About','解説','文物說明','文物说明'] };
function T(k){ return TX[k][li()]; }

/* ═ 이름 찾기 ═ */
/* 짧거나 다른 뜻으로도 쓰이는 이름은 그 편에서만 찾는다 */
var ONLY={jiaozi:/money-power|earth-time-machine/,jikji:/100-inventions|earth-time-machine|history/,ziggurat:/world-civ|bible|alexander|earth-time-machine|lost-cities/,'oracle-bone':/world-civ|100-inventions|earth-time-machine/,cuneiform:/world-civ|100-inventions|earth-time-machine/,florin:/money-power/,'shang-ding':/world-civ/};
function index(){ var i=li(), L=[]; if(!DATA) return; Object.keys(DATA).forEach(function(id){ if(ONLY[id]&&!ONLY[id].test(SLUG)) return; var e=DATA[id]; if(e.who&&!e.find) return; [e.n[i]].concat(e.a?e.a[i]:[]).forEach(function(s){ if(s&&s.length>1) L.push([s,id]); }); if(e.b) e.b[i].forEach(function(s){ L.push([s,'']); }); }); L.sort(function(a,b){ return b[0].length-a[0].length; }); names=L; names.li=i; }
/* 낱말 가운데에서 잘라 찾지 않는다: 한국어는 앞 글자가 한글이면, 영어는 앞뒤가 글자면 다른 낱말이다(순'교자', 'caravel'la) */
function edge(s,a,b,i){ if(i===0) return !/[가-힣]/.test(s.charAt(a-1)); if(i===1) return !/[A-Za-zÀ-ɏ]/.test(s.charAt(a-1))&&!/[A-Za-zÀ-ɏ]/.test(s.charAt(b)); return true; }
/* 사람 이름은 더 좁게 본다: 다른 낱말의 일부('위만'조선, '스미스'소니언)와 같은 이름의 다른 사람(알렉시오스 '4세')은 그 사람이 아니다. scripts/build_people.py 의 hits() 와 같은 규칙 */
var NUM=/^\s?(\d+세|\d+世|[IVX]+(?![A-Za-z])|[一二三四五六七八九十]+世)/, NUMIN=/(\d+세|\d+世|[IVX]+(?![A-Za-z])|[一二三四五六七八九十]+世)/;
function whose(s,b,i,e){ if(!e.who) return true; if(i===0&&/[가-힣]/.test(s.charAt(b))&&'은는이가을를의에와과도로만께여였라처부까'.indexOf(s.charAt(b))<0) return false; var m=NUM.exec(s.slice(b,b+8)); return !m||m[1]===(NUMIN.exec(e.n[i])||[])[1]; }
function spots(s){ var out=[], i=names.li; for(var k=0;k<names.length;k++){ var n=names[k][0], a=-1; while((a=s.indexOf(n,a+1))>=0){ var b=a+n.length; if(names[k][1]&&(!edge(s,a,b,i)||!whose(s,b,i,DATA[names[k][1]]))) continue; if(out.some(function(o){ return a<o[1]&&b>o[0]; })) continue; out.push([a,b,names[k][1]]); } } return out.filter(function(o){ return o[2]; }); }   /* 번호가 빈 것은 그 사람이 아닌 말(마젤란 해협)이 차지한 자리 */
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
w.addEventListener('pointerdown',function(e){ if(!e.isTrusted&&!e.usnTest) return; down=null; if(box&&!box.contains(e.target)&&!box.hasAttribute('data-usw-min')) shutSoon=Date.now();   /* 접어 둔 창(usan-window.js)은 바깥을 눌러도 남는다 */
  if(e.button>0||!e.isPrimary||has('usn-lock')) return;
  var t=e.composedPath?e.composedPath()[0]:e.target, m=t.closest&&t.closest('.mon'); if(m&&m.dataset.mon&&DATA&&DATA[m.dataset.mon]){ down={x:e.clientX,y:e.clientY,t:Date.now(),id:m.dataset.mon,p:e.pointerId}; return; }
  var f=at(e.clientX,e.clientY); if(!f) return; var c=t.closest&&t.closest(BUSY); if(c&&!c.contains(f.z)&&!(f.z.getRootNode()!==d&&false)) return; down={x:e.clientX,y:e.clientY,t:Date.now(),id:f.id,p:e.pointerId}; },{capture:true,passive:true});
w.addEventListener('pointerup',function(e){ var s=down, was=shutSoon; down=null; shutSoon=0; if(s&&e.pointerId===s.p&&Date.now()-s.t<400&&Math.hypot(e.clientX-s.x,e.clientY-s.y)<9&&!(w.USN_CAP&&USN_CAP.busy())){ eat=Date.now()+450; open(s.id,null,s.y); return; } if(was){ if(FILM) eat=Date.now()+450; close(); } },{capture:true,passive:true});   /* 3D 영상은 화면을 누르면 멈춘다. 팝업을 닫는 손가락은 닫기만 한다(S35) */
w.addEventListener('click',function(e){ if(Date.now()<eat&&(e.isTrusted||e.usnTest)&&!(box&&box.contains(e.target))){ eat=0; e.stopImmediatePropagation(); e.preventDefault(); return; }
  /* 키보드로 유적 이름표를 눌렀을 때 */
  var m=e.target.closest&&e.target.closest('.mon'); if(m&&!e.detail&&m.dataset.mon&&DATA&&DATA[m.dataset.mon]){ e.stopImmediatePropagation(); e.preventDefault(); open(m.dataset.mon); } },true);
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
'#usnPop .usn-her-p.who{width:min(52%,212px);aspect-ratio:1;object-fit:cover;margin:16px auto 2px;padding:0;border-radius:50%;clip-path:circle(48.7%);background:none}#usnPop .usn-her-l{display:flex;flex-direction:column;margin-top:10px}#usnPop .usn-her-l:empty{display:none}#usnPop .usn-her-l a{display:flex;align-items:center;min-height:44px;padding:4px 0;border-top:1px solid var(--usn-hair,rgba(201,164,84,.18));color:var(--usn-accent,#E6CC92);font-size:.875em;font-weight:600;line-height:1.4;text-decoration:none}'+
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
  var b=els.body=d.createElement('div'); b.className='usn-her-b'; els.pic=new Image(); els.pic.className='usn-her-p'; els.pic.width=1280; els.pic.height=800; els.pic.decoding='async'; els.pic.onerror=function(){ els.pic.hidden=true; els.note.style.display='none'; };
  var t=d.createElement('div'); t.className='usn-her-t'; function line(c){ var e=d.createElement('div'); e.className=c; return e; }   /* h2 · p · section 은 편마다 전역 스타일이 있어 쓰지 않는다 */ els.h=line('usn-her-n'); els.h.id='usnHerT'; els.h.setAttribute('role','heading'); els.h.setAttribute('aria-level','2'); els.y=line('usn-her-y'); els.p=line('usn-her-d'); els.l=line('usn-her-l'); els.note=line('usn-her-s'); [els.h,els.y,els.p,els.l,els.note].forEach(function(e){ t.appendChild(e); }); b.appendChild(els.pic); b.appendChild(t); box.appendChild(h); box.appendChild(b);
  ['pointerdown','pointerup','pointermove','mousedown','mouseup','touchstart','touchmove','touchend','wheel','click','dblclick'].forEach(function(n){ box.addEventListener(n,function(e){ e.stopPropagation(); },{passive:true}); });
  box.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.preventDefault(); close(); } e.stopPropagation(); });
  R.appendChild(box); }
function fill(){ if(!box||!DATA[cur]) return; var e=DATA[cur], i=li(), pg=e.p&&e.p[SLUG]; box.lang=['ko','en','ja','zh-TW','zh-CN'][i];
  els.h.textContent=e.n[i]; els.y.textContent=e.y?e.y[i]:''; els.y.style.display=e.y?'':'none'; els.p.textContent=(pg||e.t)[i]; els.p.style.display=els.p.textContent?'':'none'; els.p.style.whiteSpace=e.who?'pre-line':''; els.l.textContent=''; (e.go||[]).forEach(function(g){ var a=d.createElement('a'); a.href=g.h; a.textContent=g.t[i]; els.l.appendChild(a); }); els.note.textContent=e.note?e.note[i]:T('note'); els.note.style.display='';
  els.less.setAttribute('aria-label',T('less')); els.more.setAttribute('aria-label',T('more')); els.home.setAttribute('aria-label',T('home')); els.close.setAttribute('aria-label',T('close')); ['less','more','home','close'].forEach(function(k){ els[k].title=els[k].getAttribute('aria-label'); });
  els.pic.alt=''; els.pic.classList.toggle('who',!!e.who); if(e.who) els.pic.alt=e.n[i]; var src=e.src||BASE+'img/'+e.img+'.webp?v='+V; if(els.pic.getAttribute('src')!==src){ els.pic.hidden=false; els.pic.src=src; } paint(kk()); }
function open(id,from,y){ if(!DATA||!DATA[id]) return false; if(!box){ back=from||null; build(); } cur=id; fill(); els.body.scrollTop=0; if(y!==undefined) box.classList.toggle('up',y>(root.classList.contains('ux-land')?innerWidth:innerHeight)*.42); try{ box.focus({preventScroll:true}); }catch(e){} if(w.USAN_MON&&USAN_MON.close) try{ USAN_MON.close(); }catch(e){} if(w.USN_BACK) USN_BACK.sync(); return true; }
function close(){ if(!box) return; var b=box; box=null; cur=''; els={}; b.remove(); if(back&&back.isConnected) try{ back.focus({preventScroll:true}); }catch(e){} back=null; if(w.USN_BACK) USN_BACK.sync(); }
w.addEventListener('keydown',function(e){ if(e.key==='Escape'&&box&&!box.contains(d.activeElement)){ e.preventDefault(); e.stopImmediatePropagation(); close(); } },true);
new MutationObserver(function(){ sig=''; if(DATA){ index(); scan(); } fill(); }).observe(root,{attributes:true,attributeFilter:['lang']});

/* ═ 시작 ═  첫 화면이 다 뜬 뒤에 자료를 받는다 */
function begin(items){ DATA=items; Object.keys(people).forEach(function(k){ DATA[k]=people[k]; }); index(); scan(); setInterval(scan,350); }
function go(){ if(FILM){ begin({}); return; }   /* 3D 영상의 자막은 그림 안에 있어 유물 이름을 누를 수 없다. 사람 팝업만 쓴다 */
  fetch(BASE+'heritage.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ begin(j.items); }).catch(function(){}); }
if(w.requestIdleCallback) requestIdleCallback(go,{timeout:2500}); else setTimeout(go,900);
w.USN_HERITAGE={version:V,open:open,close:close,isOpen:function(){ return !!box; },
  add:function(m){ Object.keys(m).forEach(function(k){ people[k]=m[k]; if(DATA) DATA[k]=m[k]; }); if(DATA){ index(); sig=''; scan(); } },
  find:function(s){ if(!DATA) return []; if(names.li!==li()) index(); return spots(s).sort(function(a,b){ return a[0]-b[0]; }).map(function(o){ return o[2]; }); },
  /* 점검용 */
  state:function(){ return {ready:!!DATA,open:cur,k:kk(),found:found.filter(function(f){ return f.z.isConnected&&!f.r.collapsed&&shown(f.z); }).map(function(f){ var r=f.r.getClientRects()[0]; return {id:f.id,text:f.r.toString(),x:r?r.left+r.width/2:0,y:r?r.top+r.height/2:0}; })}; }};
})(window,document);
