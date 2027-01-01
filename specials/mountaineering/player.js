/* 등반의 역사 3D · 플레이어 (2027-01-01) — 시간표 · 장면 칩 · 5개국어 자막 · FPV 켜기 · 둘러보기
   별의 먼지 플레이어(specials/stardust/player.js)의 조작과 배치를 그대로 따르고, 그림은 assets/alpine-engine 과 film.js 가 맡는다.
   언어·전체화면·소리·자막·설정 단추와 5초 자동 숨김은 전편 공용 것을 쓴다. 배치는 html 의 wide(가로) · low(낮은 가로) 이름표를 따른다
   기계음은 쓰지 않는다. 낭독은 mountaineering/audio/<언어>/narration.mp3 가 진짜 파일(200바이트 이상)일 때만 켠다(지금은 0바이트 자리표시)
   주소: ?scene=1~4 · ?t=초 · ?fpv=1 · ?renderer=webgl|webgpu · ?clean=1 · ?autoplay=0 */
(function(){
'use strict';
var D=document,R=D.documentElement,$=function(i){return D.getElementById(i);},BASE='mountaineering/',V='?v=1';
var LANGS=['ko','en','ja','zh-TW','zh-CN'],VOICE={ko:'ko',en:'en',ja:'ja','zh-TW':'zh-tw','zh-CN':'zh-cn'};
var TX={
 ko:{ser:'자연·생명·지구',site:'우산노트',home:'3D 명작관 목록으로',play:'재생',pause:'일시정지',prev:'이전 장면',next:'다음 장면',seek:'재생 위치',scenes:'장면',vid:'영상 보기',soon:'음성 준비 중',tap:'화면을 누르면 소리가 나와요',on:'음성 켬',off:'음성 끔',bad:'음성을 불러오지 못했습니다. 자막으로 이어집니다',again:'음성을 다시 불러옵니다',fpv:'FPV 드론 비행',calm:'움직임을 줄인 기기라 멈춘 화면으로 보여 드립니다',fail:'이 기기에서는 3D 화면을 열 수 없어 그림과 자막으로 보여 드립니다.'},
 en:{ser:'Nature & Earth',site:'Usan Note',home:'Back to the 3D Museum',play:'Play',pause:'Pause',prev:'Previous scene',next:'Next scene',seek:'Position',scenes:'Scenes',vid:'Watch video',soon:'Narration coming soon',tap:'Tap the screen for sound',on:'Narration on',off:'Narration off',bad:'Narration could not be loaded. Captions continue',again:'Loading the narration again',fpv:'FPV drone flight',calm:'Reduced motion is on, so the flight is shown as still views',fail:'3D is not available on this device, so a still picture and captions are shown.'},
 ja:{ser:'自然・生命・地球',site:'Usan Note',home:'3Dミュージアムの一覧へ',play:'再生',pause:'一時停止',prev:'前の場面',next:'次の場面',seek:'再生位置',scenes:'場面',vid:'動画を見る',soon:'音声は準備中',tap:'画面を押すと音が出ます',on:'音声オン',off:'音声オフ',bad:'音声を読み込めませんでした。字幕で続きます',again:'音声を再読み込みしています',fpv:'FPVドローン飛行',calm:'動きを減らす設定のため、静止した画面で表示します',fail:'この端末では3D画面を開けないため、静止画と字幕で表示します。'},
 'zh-TW':{ser:'自然・生命・地球',site:'Usan Note',home:'回到 3D 博物館',play:'播放',pause:'暫停',prev:'上一個場景',next:'下一個場景',seek:'播放位置',scenes:'場景',vid:'觀看影片',soon:'語音準備中',tap:'點一下畫面即可開啟聲音',on:'語音開啟',off:'語音關閉',bad:'無法載入語音，將以字幕繼續',again:'正在重新載入語音',fpv:'FPV 空拍飛行',calm:'裝置已設定減少動態效果，改以靜止畫面顯示',fail:'此裝置無法開啟 3D 畫面，改以圖片與字幕顯示。'},
 'zh-CN':{ser:'自然·生命·地球',site:'Usan Note',home:'回到 3D 博物馆',play:'播放',pause:'暂停',prev:'上一个场景',next:'下一个场景',seek:'播放位置',scenes:'场景',vid:'观看视频',soon:'语音准备中',tap:'点一下画面即可开启声音',on:'语音开启',off:'语音关闭',bad:'无法加载语音，将以字幕继续',again:'正在重新加载语音',fpv:'FPV 航拍飞行',calm:'设备已设置减少动态效果，改以静止画面显示',fail:'此设备无法打开 3D 画面，改以图片和字幕显示。'}
};
var QS=new URLSearchParams(location.search),CLEAN=QS.get('clean')==='1',CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function norm(x){x=String(x||'').replace(/_/g,'-').toLowerCase();if(/^zh/.test(x))return/tw|hk|mo|hant/.test(x)?'zh-TW':'zh-CN';x=x.slice(0,2);return LANGS.indexOf(x)>=0?x:'';}
var lang=norm(QS.get('lang'))||norm(store('usan_lang'))||norm(navigator.language)||'en';
R.lang=lang;if(CLEAN)R.classList.add('clean');
function shape(){var w=innerWidth,h=innerHeight,x=w>=h;R.classList.toggle('wide',x);R.classList.toggle('low',x&&h<=520);}
shape();addEventListener('resize',shape);

/* ───── 자료 ───── */
var CH,DUR=124,WORDS={},MEDIA={youtube:{},drive:{},audioOffset:{}},SUB=[],SUBS={},BOOK=null,fly=false;
function get(f,json){return fetch(BASE+f+V).then(function(r){if(!r.ok)throw new Error(f+' '+r.status);return json?r.json():r.text();});}
function parse(s){return s.replace(/\r/g,'').replace(/^\ufeff/,'').split(/\n{2,}/).map(function(b){var L=b.trim().split('\n'),i=L[0].indexOf('-->')<0?1:0,m=/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/.exec(L[i]||'');
  if(!m)return null;var n=function(j){return +m[j]*3600+ +m[j+1]*60+ +m[j+2]+ +m[j+3]/1000;};return{a:n(1),b:n(5),t:L.slice(i+1).join('\n')};}).filter(Boolean);}
function subs(l){return SUBS[l]||(SUBS[l]=get(l+'.srt').then(parse).catch(function(e){SUBS[l]=null;throw e;}));}
function W(){return fly?WORDS[lang].flight:WORDS[lang];}

/* ───── 재생 ───── */
var t=0,playing=false,last=0,stage=null,film=null,wait=false,keep=[0,0],au=null,auLang='',need=false,bad=false,stall=0,gestureAt=0,muted=store('usannote_mountain_mute')==='1',seqL=0;
function off(){return +(MEDIA.audioOffset||{})[lang]||0;}
function hasAu(){return!!au&&auLang===lang&&!fly;}
function loop(now){
  if(!playing)return;var real=Math.max(0,(now-last)/1000),dt=Math.min(.1,real);last=now;
  if(film&&!film.ready(t,fly)){dt=0;hold();}                  /* 다음 산을 받는 동안에는 시간을 멈춘다 */
  else if(hasAu()&&!au.paused){if(!au.seeking&&au.readyState>2){if(stall>4){try{au.currentTime=t+off();}catch(e){}}else{var d=au.currentTime-off()-t;t=Math.abs(d)>.25?au.currentTime-off():t+dt+d*.08;}stall=0;}
    else if((stall+=dt)>4)t+=dt;}else t+=dt;
  if(t>=DUR){t=DUR;pause();}
  draw(real);if(playing)requestAnimationFrame(loop);
}
function hold(){if(wait||!film)return;wait=true;$('busy').hidden=false;if(au&&!au.paused)au.pause();
  film.need(t,fly).then(function(){wait=false;$('busy').hidden=true;if(playing){last=performance.now();auPlay();}draw(0);},function(e){wait=false;$('busy').hidden=true;if(window.console)console.warn('3D: '+e.message);broken();});}
function draw(dt){
  if(film&&!film.ready(t,fly))hold();
  else if(stage&&film){film.ahead(t,fly);var f=film.frame(Math.min(t,DUR-.001),fly);if(f){look(f.cam,dt);stage.render(f);meter(dt);}}
  paint();
}
function auPlay(){if(!hasAu())return;au.muted=muted;try{au.currentTime=Math.max(0,t+off());}catch(e){}var p=au.play(),mine=au;
  if(p&&p.then)p.then(function(){if(mine===au){need=false;voice();}},function(e){if(mine===au&&e&&e.name==='NotAllowedError'){need=true;voice();}});}
function play(){if(playing)return;if(t>=DUR-.05)t=0;playing=true;last=performance.now();auPlay();requestAnimationFrame(loop);state();}
function pause(){playing=false;if(au)au.pause();state();if(t>=DUR)R.classList.remove('unh-idle');}
function toggle(){playing?pause():play();}
function seek(x){t=Math.max(0,Math.min(DUR,x));if(hasAu()){try{au.currentTime=t+off();}catch(e){}}draw(0);}
function sceneAt(x){for(var i=CH.length-1;i>=0;i--)if(x>=CH[i].start-1e-3)return i;return 0;}
function jump(i){i=Math.max(0,Math.min(CH.length-1,i));seek(CH[i].start+(i||CALM?1.2:.01));}
function back(){var i=sceneAt(t);t-CH[i].start>3.5||!i?jump(i):jump(i-1);}
function fwd(){var i=sceneAt(t);i+1<CH.length?jump(i+1):seek(DUR);}

/* ───── 둘러보기: 끌면 고개를 돌리고, 놓으면 2초 뒤 천천히 제자리로 ───── */
var eye={x:0,y:0,at:0,id:null,px:0,py:0,mv:0};
function look(c,dt){
  if(eye.id===null&&performance.now()-eye.at>2000){var k=Math.exp(-dt*1.6);eye.x*=k;eye.y*=k;}
  if(Math.abs(eye.x)+Math.abs(eye.y)<1e-4)return;
  var M=USAN_ALPINE.math,up=[0,1,0];c.fwd=M.turn(c.fwd,up,-eye.x);c.up=M.turn(c.up,up,-eye.x);var r=M.norm(M.cross(c.fwd,c.up)),p=Math.asin(Math.max(-1,Math.min(1,c.fwd[1]))),q=Math.max(-1.35,Math.min(1.35,p+eye.y))-p;c.fwd=M.turn(c.fwd,r,q);c.up=M.turn(c.up,r,q);
}
function hook(cv){
  cv.addEventListener('pointerdown',function(e){if(e.button)return;eye.id=e.pointerId;eye.px=e.clientX;eye.py=e.clientY;eye.mv=0;try{cv.setPointerCapture(e.pointerId);}catch(x){}});
  cv.addEventListener('pointermove',function(e){if(e.pointerId!==eye.id||fly)return;var dx=e.clientX-eye.px,dy=e.clientY-eye.py;eye.mv+=Math.abs(dx)+Math.abs(dy);if(eye.mv<7)return;eye.px=e.clientX;eye.py=e.clientY;eye.x=Math.max(-3.1,Math.min(3.1,eye.x-dx*.0042));eye.y=Math.max(-.9,Math.min(.9,eye.y+dy*.0032));eye.at=performance.now();if(!playing)draw(0);});
  ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(e){if(e.pointerId===eye.id){eye.id=null;eye.at=performance.now();}});});
  cv.onclick=function(){if(justWoke()||asleep||eye.mv>=7)return;toggle();};
}

/* ───── 화질: 공용 설정(⚙)의 울트라·표준·절약. 자동이면 34fps 아래가 이어질 때 한 단계씩 내린다 ───── */
var ft=[],slow=0,auto=0,shownAt=0,heldQ=false,base=null;
function tier(){var u=window.USHELL||{},g=u.gfx||'auto';return g==='ultra'?0:g==='std'?1:g==='eco'?3:Math.max(auto,u.eco?2:0);}
function meter(dt){
  if(!playing||dt<=0||dt>1)return;ft.push(dt);if(ft.length>50)ft.shift();var now=performance.now();if(now-shownAt<600||ft.length<12)return;shownAt=now;
  var s=0;ft.forEach(function(x){s+=x;});var fps=ft.length/s;api.fps=Math.round(fps);if(stage.tier!==tier()){stage.quality(tier());fit();ft=[];return;}
  if(heldQ||(window.USHELL||{}).gfx&&USHELL.gfx!=='auto')return;slow=fps<34?slow+1:Math.max(0,slow-1);if(slow<5)return;slow=0;
  if(!base)base={l:auto,f:fps};else if(auto-base.l>=2&&fps<base.f*1.12&&fps>=24){auto=base.l;heldQ=true;stage.quality(tier());fit();return;}       /* 기기가 초당 장면 수를 묶어 둔 것이면 화질을 되돌린다 */
  if(auto<3){auto++;stage.quality(tier());fit();ft=[];}else if(stage.renderer==='WebGPU'&&!QS.get('renderer')){auto=1;base=null;reopen('webgl');}
}

/* ───── 낭독: 실제 MP3 가 있는 언어만 ───── */
function findVoice(n){
  var l=lang,my=++seqL,again=function(){if(my!==seqL)return;n=n||0;if(n<2)setTimeout(function(){if(my===seqL)findVoice(n+1);},n?4000:1500);else{bad=true;voice();if(playing)tip(TX[lang].bad);}},u=BASE+'audio/'+VOICE[l]+'/narration.mp3';
  if(au){au.pause();au.removeAttribute('src');au=null;auLang='';}need=false;bad=false;stall=0;voice();
  fetch(u,{method:'HEAD',cache:'no-cache'}).then(function(r){var n=r.headers.get('content-length');return r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')&&n!==null&&+n>=200;}).catch(function(){return null;}).then(function(ok){
    if(my!==seqL)return;if(ok===null)return again();if(!ok)return;var a=new Audio();a.preload='auto';a.src=u;au=a;auLang=l;
    a.addEventListener('error',function(){if(a!==au)return;au=null;auLang='';need=false;voice();again();});
    voice();if(playing)auPlay();});
}
function voice(){var T=TX[lang],h=hasAu(),b=$('snd');b.classList.toggle('on',h&&!muted&&!need);b.classList.toggle('off0',!h);
  var s=!h?(bad?T.bad:T.soon):need&&!muted?T.tap:muted?T.off:T.on;['vs','vs2'].forEach(function(i){$(i).textContent=s;$(i).className=h?'vs ok':'vs';});b.setAttribute('aria-label',s);b.title=s;h?b.setAttribute('aria-pressed',String(!muted&&!need)):b.removeAttribute('aria-pressed');}
['click','keydown','touchend'].forEach(function(n){addEventListener(n,function(){if(need&&playing&&!muted&&hasAu()){gestureAt=performance.now();need=false;auPlay();}},true);});
addEventListener('online',function(){if(bad)findVoice();});
function justWoke(){return performance.now()-gestureAt<400&&gestureAt>0;}

/* ───── 글자 ───── */
var C0={};
function set(id,v){if(C0[id]!==v){C0[id]=v;$(id).textContent=v;}}
function mmss(x){x=Math.floor(x+1e-6);return Math.floor(x/60)+':'+('0'+x%60).slice(-2);}
var tick=0,dragging=false;
function paint(force){
  if(!CH)return;var i=sceneAt(t),c=CH[i],w=W(),L=fly?w.subs:SUB,k=-1,j;for(j=0;j<L.length;j++)if(t>=L[j].a&&t<L[j].b){k=j;break;}
  set('cap',k<0?'':L[k].t);
  var now=performance.now();if(!force&&playing&&now-tick<90)return;tick=now;
  var bi=0;for(j=0;j<c.beats.length;j++)if(t>=c.beats[j]-.01)bi=j;var s=w.scenes[i],B=s.beats[bi];
  set('yr',B.date);set('sc',fly?w.title:s.title);set('since',B.src);
  var b=lang+fly+i+'-'+bi;if(C0.bt!==b||force){C0.bt=b;var e=$('bt'),h=D.createElement('b');e.textContent='';h.textContent=B.value;if(!fly)e.append(B.label);e.append(h);}
  if(C0.chip!==i||force){C0.chip=i;[].forEach.call($('chips').children,function(x,n){n===i?x.setAttribute('aria-current','true'):x.removeAttribute('aria-current');});
    var x=$('chips').children[i],box=$('chips');if(x)box.scrollTo({left:x.offsetLeft-(box.clientWidth-x.offsetWidth)/2,behavior:force||CALM?'auto':'smooth'});}
  [].forEach.call($('seg').children,function(u){var a=+u.dataset.a,z=+u.dataset.b;u.firstChild.style.width=Math.max(0,Math.min(1,(t-a)/(z-a)))*100+'%';});
  if(!dragging)$('seek').value=t;$('seek').setAttribute('aria-valuetext',mmss(t)+' / '+mmss(DUR));set('tm',mmss(t)+' / '+mmss(DUR));
}
function state(){var p=$('play'),T=TX[lang];p.classList.toggle('on',playing);p.setAttribute('aria-label',playing?T.pause:T.play);p.title=playing?T.pause:T.play;}
function label(id,s){$(id).setAttribute('aria-label',s);$(id).title=s;}
function video(){var y=(MEDIA.youtube||{})[lang],u=/^[\w-]{11}$/.test(y||'')?'https://www.youtube.com/watch?v='+y:'';$('vid').hidden=!u;if(u)$('vid').href=u;}
function words(){
  var T=TX[lang],w=WORDS[lang];R.lang=lang;D.title=w.title+' — '+T.site;$('ser').textContent=T.ser;$('h1').textContent=w.title;if($('lang').value!==lang)$('lang').value=lang;
  label('home',T.home);label('prev',T.prev);label('next',T.next);label('vid',T.vid);
  $('seek').setAttribute('aria-label',T.seek);$('chips').setAttribute('aria-label',T.scenes);$('c').setAttribute('aria-label',w.title+' — '+w.subtitle);$('poster').alt=w.title;$('menu').querySelector('span').textContent=T.fpv;
  [].forEach.call($('chips').children,function(b,i){b.lastChild.textContent=W().scenes[i].title;});
  state();voice();video();
}
function setLang(l,save){
  if(LANGS.indexOf(l)<0)return Promise.resolve();lang=l;if(save){store('usan_lang',l);var q=new URLSearchParams(location.search);q.set('lang',l);history.replaceState(null,'',location.pathname+'?'+q+location.hash);}
  SUB=[];C0={};words();findVoice();return subs(l).then(function(s){if(lang===l){SUB=s;paint(true);}},function(){}).then(function(){paint(true);});
}
var tipT;function tip(s){$('tip').textContent=s;$('tip').classList.add('on');clearTimeout(tipT);tipT=setTimeout(function(){$('tip').classList.remove('on');},2800);}

/* ───── 본편 ↔ FPV ───── 서로의 자리를 기억해 돌아왔을 때 이어 본다 */
function reel(on){
  fly=!!on;CH=fly?BOOK.flight.chapters:BOOK.chapters;DUR=fly?BOOK.flight.duration:BOOK.duration;R.classList.toggle('fpv',fly);$('fpv').checked=fly;
  var ch=$('chips'),sg=$('seg');ch.textContent='';sg.textContent='';$('seek').max=DUR;
  CH.forEach(function(c,i){var b=D.createElement('button');b.type='button';var n=D.createElement('i');n.textContent=c.no;b.append(n,D.createElement('span'));b.onclick=function(){jump(i);if(!playing&&!CALM)play();};ch.appendChild(b);
    var u=D.createElement('u');u.style.flex=(c.end-c.start)+' 0 0';u.dataset.a=c.start;u.dataset.b=c.end;u.appendChild(D.createElement('s'));sg.appendChild(u);});
}
function setFly(on,quiet){if(on===fly)return;keep[fly?1:0]=t;if(au)au.pause();reel(on);t=on?0:keep[0];eye.x=eye.y=0;C0={};words();draw(0);paint(true);if(!quiet){if(on&&CALM)tip(TX[lang].calm);if(!playing)play();else{last=performance.now();auPlay();}}}

/* ───── 조작 ───── */
var asleep=false;
function build(){
  reel(QS.get('fpv')==='1');
  $('lang').addEventListener('change',function(){setLang($('lang').value,true);});
  $('fpv').addEventListener('change',function(){setFly($('fpv').checked);});
  $('play').onclick=function(){if(!justWoke())toggle();};$('prev').onclick=back;$('next').onclick=fwd;
  addEventListener('pointerdown',function(e){asleep=e.pointerType!=='mouse'&&R.classList.contains('unh-idle');},true);
  $('poster').onclick=function(){if(!justWoke()&&!asleep)toggle();};hook($('c'));
  $('snd').onclick=function(){if(!hasAu()){if(!bad)return tip(TX[lang].soon);muted=false;store('usannote_mountain_mute','0');findVoice();return tip(TX[lang].again);}if(justWoke())return;muted=!muted;store('usannote_mountain_mute',muted?'1':'0');au.muted=muted;if(!muted&&playing&&au.paused)auPlay();voice();};
  if(!CLEAN){R.classList.toggle('unh-nocap',store('usannote_mountain_cc')==='0');var ccw=R.classList.contains('unh-nocap');new MutationObserver(function(){var n=R.classList.contains('unh-nocap');if(n!==ccw){ccw=n;store('usannote_mountain_cc',n?'0':'1');}}).observe(R,{attributes:true,attributeFilter:['class']});}
  var sk=$('seek');sk.addEventListener('input',function(){dragging=true;seek(+sk.value);});['change','pointerup','pointercancel'].forEach(function(n){sk.addEventListener(n,function(){dragging=false;});});
  addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;var k=e.key,on=e.target.closest&&e.target.closest('button,a,input');
    if(k===' '&&!on){e.preventDefault();if(!e.repeat&&!justWoke())toggle();}
    else if((k==='ArrowRight'||k==='ArrowLeft')&&!on){e.preventDefault();seek(t+(k==='ArrowRight'?5:-5));}
    else if(/^[1-9]$/.test(k)&&!on&&+k<=CH.length)jump(+k-1);
    else if((k==='f'||k==='F')&&!on)setFly(!fly);});
  var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){fit();C0.chip=null;if(!playing)draw(0);else paint();},120);});
  sign();
}
/* 서명의 우산 안쪽 면. 선은 공용 셸이 그린 그대로 두고 그 앞에 면 하나만 깐다 */
function sign(){var n=0,T=setInterval(function(){var s=D.querySelector('.usn-wm .usn-umb');if(s&&!s.querySelector('.fl')){var p=D.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('class','fl');p.setAttribute('d','M32 19.15c10.47 0 18.85 8.38 18.85 18.85c-3.77-2.83-7.54-2.83-9.425 0-2.83-2.83-6.6-2.83-9.425 0-2.83-2.83-6.6-2.83-9.425 0-1.885-2.83-5.655-2.83-9.425 0c0-10.47 8.38-18.85 18.85-18.85z');s.insertBefore(p,s.firstChild);}if(s||++n>100)clearInterval(T);},100);}
function fit(){if(!stage)return;var b=$('stage');stage.size(b.clientWidth||16,b.clientHeight||9,devicePixelRatio||1);}

/* 화면을 벗어나면 전편 공용 assets/usannote-audio-guard.js 가 이 고리로 멈춘다 (돌아와도 멈춘 채, 누르면 그 자리부터) */
var WK=window.USANNOTE_WORK||(window.USANNOTE_WORK={});WK.playing=function(){return playing;};WK.pause=pause;WK.play=play;
WK.scene=function(){return CH&&!fly?sceneAt(t):0;};WK.go=function(id){if(fly)setFly(false,true);for(var i=0;CH&&i<CH.length;i++)if(CH[i].id===id)jump(i);};WK.cur=function(){return CH?{id:fly?'terrain':CH[sceneAt(t)].id}:null;};
D.addEventListener('visibilitychange',function(){if(D.hidden&&playing)pause();});

/* ───── 시작 ───── */
var api=window.MOUNTAIN={duration:124,flight:46,fps:0,get time(){return t;},get renderer(){return stage?stage.renderer:'';},get fly(){return fly;},get tier(){return stage?stage.tier:-1;},seek:seek,play:play,pause:pause,setFly:setFly};
function broken(){if(stage){stage.dispose();stage=null;}film=null;$('c').hidden=true;$('poster').src='img/mountaineering-hero.jpg?v=1';$('poster').hidden=false;$('busy').hidden=true;wait=false;tip(TX[lang].fail);}
function start(kind){
  return USAN_ALPINE.open({canvas:$('c'),renderer:kind||'',oncanvas:hook}).then(function(s){
    stage=s;stage.onlost=function(){reopen('webgl');};film=MOUNT_FILM.open(stage,CALM);stage.quality(tier());fit();
    return film.need(t,fly);
  }).then(function(){var f=film.frame(Math.min(t,DUR-.001),fly);f.fade=0;f.probe=true;return stage.render(f);}).then(function(v){if(!(v>4))throw new Error('black');});      /* 첫 장면이 정말 보이는지 읽어 보고 합격시킨다 */
}
var tries=0;
function fresh(){var o=$('c'),n=o.cloneNode(false);o.parentNode.replaceChild(n,o);hook(n);}
function reopen(kind){if(stage){var s=stage;stage=null;film=null;s.dispose();}if(++tries>3)return broken();fresh();start(kind).then(function(){draw(0);},function(e){if(window.console)console.warn('3D: '+e.message);broken();});}
Promise.all([get('chapters.json',true),get('media.json',true).catch(function(){return MEDIA;})].concat(LANGS.map(function(l){return get('i18n-'+l+'.json',true);}))).then(function(a){
  BOOK=a[0];MEDIA=a[1];LANGS.forEach(function(l,i){WORDS[l]=a[2+i];});
  build();var s=+QS.get('scene'),q=QS.get('t');t=q!==null&&isFinite(+q)?Math.max(0,Math.min(DUR,+q)):s>=1&&s<=CH.length?CH[s-1].start+1.2:0;
  return setLang(lang,false);
}).then(function(){
  var k=QS.get('renderer');return start(k==='webgl'||k==='webgpu'?k:'').catch(function(e){if(window.console)console.info('3D: '+e.message);if(stage){stage.dispose();stage=null;film=null;}fresh();return start('webgl');}).catch(function(e){if(window.console)console.info('3D: '+e.message);broken();});
}).then(function(){draw(0);paint(true);D.body.classList.add('ready');api.ready=true;if(!CLEAN&&!CALM&&QS.get('paused')!=='1'&&QS.get('autoplay')!=='0')play();else state();})
.catch(function(e){if(window.console)console.error(e);D.body.classList.add('ready');});
})();
