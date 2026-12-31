/* 별의 먼지 v3.1 웹 플레이어 — 타임라인 · 장면 칩 · 5개국어 자막(.srt) · 낭독 MP3
   기계음은 쓰지 않는다. 낭독은 stardust/audio/<언어>/narration.mp3 가 진짜 파일(200바이트 이상)일 때만 자동 재생하고,
   아니면 무음 + "음성 준비 중". 영상 자리는 stardust/media.json */
(function(){
'use strict';
var D=document,R=D.documentElement,$=function(i){return D.getElementById(i);},BASE='stardust/',V='?v=1';
var LANGS=['ko','en','ja','zh-TW','zh-CN'],NAME={ko:'한국어',en:'English',ja:'日本語','zh-TW':'繁體中文','zh-CN':'简体中文'},CODE={ko:'KO',en:'EN',ja:'JA','zh-TW':'繁中','zh-CN':'简中'};
var TX={
 ko:{ser:'번외 01',page:'별의 먼지 — 우산노트 번외 01',lang:'언어',home:'과학·우주 목록으로',play:'재생',pause:'일시정지',prev:'이전 장면',next:'다음 장면',seek:'재생 위치',scenes:'장면',cc:'자막',fs:'전체화면',vid:'영상 보기',soon:'음성 준비 중',tap:'화면을 누르면 소리가 나와요',on:'음성 켬',off:'음성 끔',ago:'년 전',ahead:'년 뒤',s:'초',m:'분',y:'년',bb:function(x){return'빅뱅 후 '+x;},fail:'이 기기에서는 3D 화면을 열 수 없어 그림과 자막으로 보여 드립니다.'},
 en:{ser:'Special 01',page:'Stardust — Usan Note Special 01',lang:'Language',home:'Back to Science',play:'Play',pause:'Pause',prev:'Previous scene',next:'Next scene',seek:'Position',scenes:'Scenes',cc:'Captions',fs:'Full screen',vid:'Watch video',soon:'Narration coming soon',tap:'Tap the screen for sound',on:'Narration on',off:'Narration off',ago:' years ago',ahead:' years from now',s:' second',m:' minutes',y:' years',bb:function(x){return x+' after the Big Bang';},fail:'3D is not available on this device, so a still picture and captions are shown.'},
 ja:{ser:'番外 01',page:'星の塵 — Usan Note 番外 01',lang:'言語',home:'科学・宇宙の一覧へ',play:'再生',pause:'一時停止',prev:'前の場面',next:'次の場面',seek:'再生位置',scenes:'場面',cc:'字幕',fs:'全画面',vid:'動画を見る',soon:'音声は準備中',tap:'画面を押すと音が出ます',on:'音声オン',off:'音声オフ',ago:'年前',ahead:'年後',s:'秒',m:'分',y:'年',bb:function(x){return'ビッグバンから'+x;},fail:'この端末では3D画面を開けないため、静止画と字幕で表示します。'},
 'zh-TW':{ser:'番外 01',page:'星塵 — Usan Note 番外 01',lang:'語言',home:'回到科學・宇宙',play:'播放',pause:'暫停',prev:'上一個場景',next:'下一個場景',seek:'播放位置',scenes:'場景',cc:'字幕',fs:'全螢幕',vid:'觀看影片',soon:'語音準備中',tap:'點一下畫面即可開啟聲音',on:'語音開啟',off:'語音關閉',ago:'年前',ahead:'年後',s:'秒',m:'分鐘',y:'年',bb:function(x){return'大霹靂後'+x;},fail:'此裝置無法開啟 3D 畫面，改以圖片與字幕顯示。'},
 'zh-CN':{ser:'番外 01',page:'星尘 — Usan Note 番外 01',lang:'语言',home:'回到科学·宇宙',play:'播放',pause:'暂停',prev:'上一个场景',next:'下一个场景',seek:'播放位置',scenes:'场景',cc:'字幕',fs:'全屏',vid:'观看视频',soon:'语音准备中',tap:'点一下画面即可开启声音',on:'语音开启',off:'语音关闭',ago:'年前',ahead:'年后',s:'秒',m:'分钟',y:'年',bb:function(x){return'大爆炸后'+x;},fail:'此设备无法打开 3D 画面，改以图片和字幕显示。'}
};
var QS=new URLSearchParams(location.search),CLEAN=QS.get('clean')==='1',CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function norm(x){x=String(x||'').replace(/_/g,'-').toLowerCase();if(/^zh/.test(x))return/tw|hk|mo|hant/.test(x)?'zh-TW':'zh-CN';x=x.slice(0,2);return LANGS.indexOf(x)>=0?x:'';}
var lang=norm(QS.get('lang'))||norm(store('usan_lang'))||norm(navigator.language)||'en';
R.lang=lang;if(CLEAN)R.classList.add('clean');

/* ───── 여는 화면: 우산 위로 내리는 0·1 비 ───── */
var rain=(function(){
  var cv=$('rain'),x=cv.getContext('2d'),on=!CLEAN,W,H,P=[],k=Math.min(devicePixelRatio||1,1.5),last=0;
  function size(){W=innerWidth;H=innerHeight;cv.width=W*k;cv.height=H*k;x.setTransform(k,0,0,k,0,0);x.font='700 14px ui-monospace,Menlo,Consolas,monospace';P=[];for(var i=0;i<Math.round(W/11);i++)P.push({x:Math.random()*W,y:Math.random()*H,v:90+Math.random()*150,c:Math.random()<.5?'0':'1',a:.16+Math.random()*.42,g:Math.random()<.12});}
  function draw(now){if(!on)return;var dt=Math.min(.05,(now-last)/1000||0);last=now;x.clearRect(0,0,W,H);var cx=W/2,cy=H/2,h=66;
    P.forEach(function(p){p.y+=p.v*dt;var under=Math.abs(p.x-cx)<h&&p.y>cy-h;if(p.y>H+14||under){p.y=-14-Math.random()*60;p.x=Math.random()*W;p.c=Math.random()<.5?'0':'1';return;}
      x.globalAlpha=p.a;x.fillStyle=p.g?'#F4C95D':'#8FD7FF';x.fillText(p.c,p.x,p.y);});
    if(!CALM)requestAnimationFrame(draw);}
  if(on){size();addEventListener('resize',size);requestAnimationFrame(draw);}
  return{stop:function(){$('load').classList.add('off');setTimeout(function(){on=false;removeEventListener('resize',size);$('load').hidden=true;},CALM?0:650);}};
})();

/* ───── 자료 ───── */
var CH,DUR=445,WORDS={},MEDIA={youtube:{},drive:{},audioOffset:{}},SUB=[],SUBS={},FADE=5000;
function get(f,json){return fetch(BASE+f+V).then(function(r){if(!r.ok)throw new Error(f+' '+r.status);return json?r.json():r.text();});}
function parse(s,off){return s.replace(/\r/g,'').replace(/^\ufeff/,'').split(/\n{2,}/).map(function(b){var L=b.trim().split('\n'),i=L[0].indexOf('-->')<0?1:0,m=/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/.exec(L[i]||'');
  if(!m)return null;var n=function(j){return +m[j]*3600+ +m[j+1]*60+ +m[j+2]+ +m[j+3]/1000-off;};return{a:n(1),b:n(5),t:L.slice(i+1).join('\n')};}).filter(Boolean);}
function subs(l){return SUBS[l]||(SUBS[l]=get(l+'.srt').then(function(s){return parse(s,CH.srtOffset);}).catch(function(e){SUBS[l]=null;throw e;}));}

/* ───── 재생 ───── */
var t=0,playing=false,last=0,gl=false,au=null,auLang='',need=false,gestureAt=0,muted=store('usannote_stardust_mute')==='1',seqL=0;
function off(){return +(MEDIA.audioOffset||{})[lang]||0;}
function hasAu(){return!!au&&auLang===lang;}
function loop(now){
  if(!playing)return;var real=Math.max(0,(now-last)/1000),dt=Math.min(.1,real);last=now;
  if(hasAu()&&!au.paused){if(!au.seeking&&au.readyState>2){var d=au.currentTime-off()-t;t=Math.abs(d)>.25?au.currentTime-off():t+dt+d*.08;}}else t+=dt;
  if(t>=DUR){t=DUR;pause();}
  draw(real);if(playing)requestAnimationFrame(loop);
}
function draw(dt){if(gl)window.__frame(t,dt||0);paint();}
function auPlay(){if(!hasAu())return;au.muted=muted;try{au.currentTime=Math.max(0,t+off());}catch(e){}var p=au.play(),mine=au;
  if(p&&p.then)p.then(function(){if(mine===au){need=false;voice();}},function(e){if(mine===au&&e&&e.name==='NotAllowedError'){need=true;voice();}});}
function play(){if(playing)return;if(t>=DUR-.05)t=0;playing=true;last=performance.now();auPlay();requestAnimationFrame(loop);state();}
function pause(){playing=false;if(au)au.pause();state();wake();}
function toggle(){playing?pause():play();}
function seek(x){t=Math.max(0,Math.min(DUR,x));if(hasAu()){try{au.currentTime=t+off();}catch(e){}}draw(0);}
function sceneAt(x){for(var i=CH.chapters.length-1;i>=0;i--)if(x>=CH.chapters[i].start-1e-3)return i;return -1;}
function jump(i){i=Math.max(0,Math.min(CH.chapters.length-1,i));seek(CH.chapters[i].start+.01);}
function back(){var i=sceneAt(t);if(i<0)return seek(0);t-CH.chapters[i].start>3||!i?jump(i):jump(i-1);}
function fwd(){var i=sceneAt(t);i+1<CH.chapters.length?jump(i+1):seek(DUR);}

/* ───── 낭독: 실제 MP3 가 있는 언어만 ───── */
function findVoice(){
  var l=lang,my=++seqL,u=BASE+'audio/'+l.toLowerCase()+'/narration.mp3';
  if(au){au.pause();au.removeAttribute('src');au=null;auLang='';}need=false;voice();
  fetch(u,{method:'HEAD',cache:'no-cache'}).then(function(r){var n=r.headers.get('content-length');return r.ok&&!/text\/html/.test(r.headers.get('content-type')||'')&&n!==null&&+n>=200;}).catch(function(){return false;}).then(function(ok){
    if(my!==seqL||!ok)return;var a=new Audio();a.preload='auto';a.src=u;au=a;auLang=l;
    a.addEventListener('error',function(){if(a!==au)return;au=null;auLang='';need=false;voice();});
    voice();if(playing)auPlay();});
}
function voice(){var T=TX[lang],h=hasAu(),b=$('snd');b.classList.toggle('on',h&&!muted&&!need);b.classList.toggle('off0',!h);
  var s=!h?T.soon:need&&!muted?T.tap:muted?T.off:T.on;['vs','vs2'].forEach(function(i){$(i).textContent=s;$(i).className=h?'vs ok':'vs';});b.setAttribute('aria-label',s);b.title=s;h?b.setAttribute('aria-pressed',String(!muted&&!need)):b.removeAttribute('aria-pressed');}
/* 브라우저가 소리 자동 재생을 막으면 첫 손짓에서 켠다 */
['click','keydown','touchend'].forEach(function(n){addEventListener(n,function(){if(need&&playing&&!muted&&hasAu()){gestureAt=performance.now();need=false;auPlay();}},true);});
function justWoke(){return performance.now()-gestureAt<400&&gestureAt>0;}

/* ───── 글자 ───── */
var C0={},capI=-1;
function set(id,v){if(C0[id]!==v){C0[id]=v;$(id).textContent=v;}}
function mmss(x){x=Math.floor(x+1e-6);return Math.floor(x/60)+':'+('0'+x%60).slice(-2);}
function clock(){
  if(!gl)return['',''];var s=window.__STATE(t),T=TX[lang],w=WORDS[lang].clock,n=s.clock.replace(/ yrs$/,''),r;
  if(s.ck==='gw')r=w.gw;else if(Math.abs(s.y)<.5)r=w.now;else r=n.replace('+','')+(s.y<0?T.ago:T.ahead);
  var q=/^([\d,]+) (s|min|yrs)$/.exec(s.sub||'');return[r,q?T.bb(q[1]+(q[2]==='s'?T.s:q[2]==='min'?T.m:T.y)):''];
}
var tick=0;
function paint(force){
  var i=sceneAt(t),c=CH.chapters[i],w=WORDS[lang],end=t>=CH.chapters[9].end;
  var k=-1;for(var j=0;j<SUB.length;j++)if(t>=SUB[j].a&&t<SUB[j].b){k=j;break;}
  set('cap',k<0?'':SUB[k].t);
  var now=performance.now();if(!force&&playing&&now-tick<90)return;tick=now;
  var q=clock();set('yr',q[0]);set('since',q[1]);
  set('sc',i<0||end?w.subtitle:w.scenes[i].title);
  var b='',bi=-1;if(c&&!end){for(j=0;j<c.beats.length;j++)if(t>=c.beats[j]-.01)bi=j;if(bi>=0)b=lang+i+'-'+bi;}
  if(C0.bt!==b||force){C0.bt=b;var e=$('bt');e.textContent='';if(bi>=0){var B=w.scenes[i].beats[bi],h=D.createElement('b');h.textContent=B.value;e.append(B.label,h);}}
  if(C0.chip!==i||force){C0.chip=i;[].forEach.call($('chips').children,function(x,n){n===i?x.setAttribute('aria-current','true'):x.removeAttribute('aria-current');});
    var x=$('chips').children[Math.max(0,i)],box=$('chips');if(x)box.scrollTo({left:x.offsetLeft-(box.clientWidth-x.offsetWidth)/2,behavior:force||CALM?'auto':'smooth'});}
  [].forEach.call($('seg').children,function(u){var a=+u.dataset.a,z=+u.dataset.b;u.firstChild.style.width=Math.max(0,Math.min(1,(t-a)/(z-a)))*100+'%';});
  if(!dragging)$('seek').value=t;$('seek').setAttribute('aria-valuetext',mmss(t)+' / '+mmss(DUR));set('tm',mmss(t)+' / '+mmss(DUR));
}
var dragging=false;
function state(){var p=$('play'),T=TX[lang];p.classList.toggle('on',playing);p.setAttribute('aria-label',playing?T.pause:T.play);p.title=playing?T.pause:T.play;}
function label(id,s){$(id).setAttribute('aria-label',s);$(id).title=s;}
function video(){var y=(MEDIA.youtube||{})[lang],d=(MEDIA.drive||{})[lang],u=/^[\w-]{11}$/.test(y||'')?'https://www.youtube.com/watch?v='+y:d&&d.public===true&&/^[\w-]{20,}$/.test(d.id||'')?'https://drive.google.com/file/d/'+d.id+'/view':'';$('vid').hidden=!u;if(u)$('vid').href=u;}
function words(){
  var T=TX[lang],w=WORDS[lang];R.lang=lang;D.title=T.page;$('ser').textContent=T.ser;$('h1').textContent=w.title;$('lc').textContent=CODE[lang];
  label('lb',T.lang+': '+NAME[lang]);label('home',T.home);label('prev',T.prev);label('next',T.next);label('cc',T.cc);label('fs',T.fs);label('vid',T.vid);
  $('seek').setAttribute('aria-label',T.seek);$('chips').setAttribute('aria-label',T.scenes);$('c').setAttribute('aria-label',w.title+' — '+w.subtitle);
  [].forEach.call($('chips').children,function(b,i){b.lastChild.textContent=w.scenes[i].title;});
  [].forEach.call($('lm').querySelectorAll('button'),function(b){b.setAttribute('aria-checked',String(b.dataset.l===lang));});
  state();voice();video();
}
function setLang(l,save){
  if(LANGS.indexOf(l)<0)return Promise.resolve();lang=l;if(save){store('usan_lang',l);var q=new URLSearchParams(location.search);q.set('lang',l);history.replaceState(null,'',location.pathname+'?'+q+location.hash);}
  SUB=[];C0={};words();findVoice();return subs(l).then(function(s){if(lang===l){SUB=s;paint(true);}},function(){}).then(function(){paint(true);});
}
var tipT;function tip(s){$('tip').textContent=s;$('tip').classList.add('on');clearTimeout(tipT);tipT=setTimeout(function(){$('tip').classList.remove('on');},2400);}

/* ───── 가로 화면 자동 숨김 (시간은 전편 공용 assets/hud-config.json) ───── */
var hid;function wake(){D.body.classList.remove('idle');clearTimeout(hid);if(FADE>0)hid=setTimeout(function(){if(playing&&$('lm').hidden&&!dragging)D.body.classList.add('idle');else if(playing)wake();},FADE);}

/* ───── 조작 ───── */
function menu(o){$('lm').hidden=!o;$('lb').setAttribute('aria-expanded',String(o));if(o){var c=$('lm').querySelector('[aria-checked="true"]');if(c)c.focus({preventScroll:true});}}
function build(){
  CH.chapters.forEach(function(c,i){var b=D.createElement('button');b.type='button';var n=D.createElement('i');n.textContent=c.no;b.append(n,D.createElement('span'));b.onclick=function(){jump(i);if(!playing)play();};$('chips').appendChild(b);});
  [[0,3]].concat(CH.chapters.map(function(c){return[c.start,c.end];}),[[CH.chapters[9].end,DUR]]).forEach(function(r){var u=D.createElement('u');u.style.flex=(r[1]-r[0])+' 0 0';u.dataset.a=r[0];u.dataset.b=r[1];u.appendChild(D.createElement('s'));$('seg').appendChild(u);});
  LANGS.forEach(function(l){var li=D.createElement('li'),b=D.createElement('button');li.setAttribute('role','none');b.type='button';b.setAttribute('role','menuitemradio');b.dataset.l=l;b.lang=l;b.textContent=NAME[l];b.onclick=function(){menu(false);$('lb').focus({preventScroll:true});setLang(l,true);};li.appendChild(b);$('lm').appendChild(li);});
  $('lb').onclick=function(){menu($('lm').hidden);};
  addEventListener('pointerdown',function(e){if(!$('lm').hidden&&!$('lang').contains(e.target))menu(false);},true);
  $('play').onclick=function(){if(!justWoke())toggle();};$('prev').onclick=back;$('next').onclick=fwd;
  $('c').onclick=$('poster').onclick=function(){if(justWoke())return;if(D.body.classList.contains('idle'))return wake();toggle();};
  $('snd').onclick=function(){if(!hasAu())return tip(TX[lang].soon);if(justWoke())return;muted=!muted;store('usannote_stardust_mute',muted?'1':'0');au.muted=muted;if(!muted&&playing&&au.paused)auPlay();voice();};
  var cc=store('usannote_stardust_cc')!=='0';function ccs(){D.body.classList.toggle('nocc',!cc);$('cc').setAttribute('aria-pressed',String(cc));}
  $('cc').onclick=function(){cc=!cc;store('usannote_stardust_cc',cc?'1':'0');ccs();};ccs();
  var sk=$('seek');sk.max=DUR;sk.addEventListener('input',function(){dragging=true;seek(+sk.value);});['change','pointerup','pointercancel'].forEach(function(n){sk.addEventListener(n,function(){dragging=false;});});
  var fe=function(){return D.fullscreenElement||D.webkitFullscreenElement;};
  if(D.fullscreenEnabled||D.webkitFullscreenEnabled){$('fs').hidden=false;$('fs').onclick=function(){if(fe())return(D.exitFullscreen||D.webkitExitFullscreen).call(D);var p=(R.requestFullscreen||R.webkitRequestFullscreen).call(R);if(p&&p.then)p.then(function(){if(matchMedia('(pointer:coarse)').matches&&screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape');}).catch(function(){});};}
  addEventListener('keydown',function(e){wake();if(e.altKey||e.ctrlKey||e.metaKey)return;var k=e.key,on=e.target.closest&&e.target.closest('button,a');
    if(k==='Escape'){if(!$('lm').hidden){menu(false);$('lb').focus();}return;}
    if(!$('lm').hidden){var L=[].slice.call($('lm').querySelectorAll('button')),i=L.indexOf(D.activeElement);if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();L[(i+(k==='ArrowDown'?1:L.length-1))%L.length].focus();}return;}
    if(k===' '&&!on){e.preventDefault();if(!e.repeat&&!justWoke())toggle();}
    else if((k==='ArrowRight'||k==='ArrowLeft')&&e.target!==sk){e.preventDefault();seek(t+(k==='ArrowRight'?5:-5));}
    else if(/^[0-9]$/.test(k))jump(k==='0'?9:+k-1);});
  ['pointermove','pointerdown','touchstart','focusin'].forEach(function(n){addEventListener(n,function(e){if(n==='pointerdown'&&e.target===$('c'))return;if(n==='touchstart'&&e.target===$('c'))return;if(n==='pointermove'&&e.pointerType!=='mouse')return;wake();},{passive:true});});
  var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){fit();C0.chip=null;paint();},180);});
}
/* 그림 높이: 화면에 보이는 크기 × 화소 비율(최대 1.5) */
var curH=0;
function want(){var b=$('stage').getBoundingClientRect(),h=Math.min(b.height,b.width*9/16)*Math.min(devicePixelRatio||1,1.5);return h<=560?540:h<=740?720:h<=920?900:1080;}
function fit(){var h=want();if(gl&&h!==curH){curH=h;window.__resize(h);if(!playing)draw(0);}}

/* 화면을 벗어나면 전편 공용 assets/usannote-audio-guard.js 가 이 고리로 멈춘다 (돌아와도 멈춘 채, 누르면 그 자리부터) */
window.USANNOTE_WORK={playing:function(){return playing;},pause:pause};

/* ───── 시작 ───── */
Promise.all([get('chapters.json',true),get('timeline.json',true),get('media.json',true).catch(function(){return MEDIA;}),fetch('../assets/hud-config.json').then(function(r){return r.json();}).catch(function(){return{};})].concat(LANGS.map(function(l){return get('i18n-'+l+'.json',true);}))).then(function(a){
  CH=a[0];DUR=CH.duration;MEDIA=a[2];if(typeof a[3].fadeOutMs==='number')FADE=a[3].fadeOutMs;LANGS.forEach(function(l,i){WORDS[l]=a[4+i];});
  window.__SCENE_TIMELINE=a[1];window.__I18N=WORDS;
  build();var s=+QS.get('scene'),q=QS.get('t');t=q!==null&&isFinite(+q)?Math.max(0,Math.min(DUR,+q)):s>=1&&s<=10?CH.chapters[s-1].start+.01:0;
  return setLang(lang,false);
}).then(function(){
  return new Promise(function(done){
    curH=want();
    window.STARDUST={h:curH,t:t,onready:function(){gl=true;done();},onfail:function(m){if(window.console)console.warn('3D: '+m);gl=false;$('c').hidden=true;$('poster').src='img/stardust-og.jpg';$('poster').hidden=false;tip(TX[lang].fail);done();}};
    /* 비 화면이 먼저 그려진 다음에 무거운 준비를 시작한다 */
    requestAnimationFrame(function(){setTimeout(function(){var x=D.createElement('script');x.src=BASE+'engine.js'+V;x.onerror=function(){window.STARDUST.onfail('engine.js');};D.head.appendChild(x);},60);});
  });
}).then(function(){rain.stop();paint(true);wake();if(!CLEAN&&!CALM&&QS.get('paused')!=='1')play();else state();window.__PLAYER={ready:true,get t(){return t;},get playing(){return playing;},get audio(){return au;},seek:seek,play:play,pause:pause};})
.catch(function(e){if(window.console)console.error(e);rain.stop();});
})();
