/* 별의 먼지 v3.1 엔진 (Drive stardust-3d-v3.1-engine.zip 에서 자동 추출. 그림 코드는 원본 그대로, 재생·글자·언어는 specials/stardust-3d.html 이 맡는다) */
(function(){
'use strict';
/* ============================================================
   0 · CONTRACT + HELPERS
   in : window.__SCENE_TIMELINE, window.__I18N {lang: words}, window.__FONTS (optional; read from the folder over http when missing)
   out: __READY, __SHADER_ERROR, __seek(sec), __both(sec), __SRT(lang), __INFO, __REPORT, __CUES, __DURATION, __HANGUL, __WORDS
   url: ?clean=1 (no words, only Latin symbols and numbers)  ?lang=ko|en|ja|zh-CN|zh-TW  ?brand=0  ?t=sec  ?scene=n
        ?h=720|1080|1440|2160 (picture height)  ?cut=highlight  ?q=.5..2 (gas quality)  ?grain=0..1  ?adapt=0 (never lower quality while playing)
   Layout is always written in 1920x1080 units; ?h only changes how many pixels are drawn.
   ============================================================ */
window.__READY=false; window.__SHADER_ERROR=null;
var OPT=window.STARDUST||{},QS=new URLSearchParams('clean=1&adapt=1&grain=.7&h='+(OPT.h||720));
function clamp0(k){return Math.max(.7,Math.min(1,k||1));}
var W=1920,H=1080,PH=Math.max(240,Math.min(4320,Math.round(+QS.get('h')||1080))),WK=clamp0(16/9/(OPT.a||16/9)),PW=Math.round(PH*16/9/WK/2)*2,SC=PH/H,QL=+QS.get('q')||1,CLEAN=QS.get('clean')==='1',GRAIN=QS.get('grain')==null?1:+QS.get('grain'),BRANDON=QS.get('brand')!=='0';
var LANGS=['ko','en','ja','zh-CN','zh-TW'],LG=(function(){var q=QS.get('lang')||'ko';for(var i=0;i<5;i++)if(LANGS[i].toLowerCase()===q.toLowerCase())return LANGS[i];return'ko';})();
window.__CLEAN=CLEAN;window.__HANGUL=0;window.__WORDS=[];
var RAD=Math.PI/180;
var cv=document.getElementById('c');cv.width=PW;cv.height=PH;
var pendingSeek=null,renderFn=null,playing=false,clockT=0,lastNow=0;
var clamp=function(x,a,b){return x<a?a:x>b?b:x;};
var ss=function(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*x*(x*(x*6-15)+10);};
var win=function(t,a,b,c,d){return ss(a,b,t)*(1-ss(c,d,t));};
var dot=function(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];};
var add=function(a,b,k){return[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];};
var cross=function(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];};
var norm=function(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
var mix=function(a,b,k){return a+(b-a)*k;};
function rng(s){return function(){s=(s+0x6D2B79F5)|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
window.__seek=function(t){t=Math.max(0,+t||0);if(renderFn)t=Math.min(t,DUR);playing=false;clockT=t;if(renderFn)renderFn(t);else pendingSeek=t;};
function fit(){}


/* ============================================================
   1 · TIMELINE COMPILER   (JSON in, absolute seconds out)
   One beat = one record: clock, label, value, captions, picture. All are compiled from that record,
   and every inner time is a share of the beat, so changing a scene's `dur` rescales everything together.
   ============================================================ */
var DUR=30,TL=null,SC_=[],BEATS=[],SHOTS=[],CLOCK=[],SINCE=[],ITEMS=[],CUES=[],REPORT=[];
var warn=function(s){if(REPORT.indexOf(s)<0)REPORT.push(s);};
var L10=function(x){if(x==null)return'';if(typeof x==='string')return x;return x[TL.lang]||x.ko||x.en||x[Object.keys(x)[0]]||'';};
var ynum=function(y){return y===0?0:(y<0?-1:1)*Math.log10(1+Math.abs(y));},yinv=function(v){return v===0?0:(v<0?-1:1)*(Math.pow(10,Math.abs(v))-1);};
/* a named cut (e.g. highlight) borrows whole beats from the film, so it can never disagree with it */
function applyCut(tl,name){
  var c=tl.cuts&&tl.cuts[name];if(!c)return tl;var o=JSON.parse(JSON.stringify(tl)),B=[];
  c.beats.forEach(function(x){var id=x.b.split('-'),S=o.scenes[+id[0]-1],b=JSON.parse(JSON.stringify(S.beats[+id[1]-1]));
    b.ref=x.b;
    for(var n=+id[1]-2,cur=S.beats[+id[1]-1],pv,go=!cur.cut;n>=0&&go;n--){pv=S.beats[n];if(pv.set!==b.set)break;var in_={};Object.keys(pv.state||{}).forEach(function(k){in_[k]=Array.isArray(pv.state[k])?pv.state[k][1]:pv.state[k];});b.state=Object.assign(in_,b.state);b.cam=Object.assign({},pv.cam,b.cam);go=!pv.cut;}if(x.captions){b.capi=x.captions;b.captions=x.captions.map(function(i){return b.captions[i];});b.capw=x.captions.map(function(){return 0;});}b.w=x.w||1;b.cut=true;if(x.cam)b.cam=x.cam;if(x.state)b.state=Object.assign({},b.state,x.state);if(x.at)b.label_at=x.at;B.push(b);});
  o.scenes=[{id:name,dur:c.dur-(o.hook.dur||0)-(c.end||0),intro:c.intro||0,beats:B}];if(o.end)o.end.dur=c.end||0;return o;}
/* puts one language's words into the picture data. Structure and timing never depend on the language */
function speak(tl,w){tl=JSON.parse(JSON.stringify(tl));tl.lang=w.lang;tl.words=w;tl.hook.text=[[-.5,2.92,w.hook]];
  tl.scenes.forEach(function(S,i){var s=w.scenes[i];if(!s||s.beats.length!==S.beats.length)throw new Error('language file "'+w.lang+'" does not match scene '+(i+1));S.act=s.act;S.title=s.title;S.range=s.range;
    S.beats.forEach(function(b,j){var q=s.beats[j];b.id=(i+1)+'-'+(j+1);b.label=q.label;b.value=q.value;b.captions=q.captions.slice();if(b.call)b.callText=q.call;b.clock_k=b.clock;b.sub_k=b.sub;if(b.clock)b.clock=w.clock[b.clock];if(b.sub)b.sub=w.subs[b.sub];});});
  tl.end.title=w.title;tl.end.sub=w.subtitle;tl.end.site=w.site;return tl;}
function compileTimeline(tl){
  TL=tl;tl.lang=tl.lang||'ko';var hk=tl.hook||{dur:0},t=hk.dur||0;
  (hk.clock||[]).forEach(function(k){CLOCK.push({t:k[0],v:ynum(k[1]),y:k[1],txt:'',k:'hook'});});
  (hk.shots||[]).forEach(function(s,i){var n=hk.shots[i+1],e=n?n.t:hk.dur;SHOTS.push({set:s.set,a:s.t,b:e,xf:s.xf||.22,segs:[{t0:s.t,t1:e+(n?.15:.5),state:s.state||{},cam:s.cam||{}}],seed:s.seed||0});});
  tl.scenes.forEach(function(S,si){
    var intro=S.intro==null?2.4:S.intro,B=S.beats,w=0,o={S:S,i:si,t0:t,t1:t+S.dur,beats:[]},left=S.dur-intro;
    B.forEach(function(b){w+=b.w||1;});var x=t+intro;
    B.forEach(function(b,i){var d=left*(b.w||1)/w,q={b:b,s:o,i:i,t0:b.at!=null?t+b.at:x,t1:0};x=q.t0+d;o.beats.push(q);BEATS.push(q);});
    o.beats.forEach(function(q,i){q.t1=i<B.length-1?o.beats[i+1].t0:o.t1;q.len=q.t1-q.t0;
      if(q.len<3.2)warn('scene '+(si+1)+' beat '+(i+1)+' is only '+q.len.toFixed(2)+' s');
      var a=i?q.t0:o.t0,L=SHOTS[SHOTS.length-1];
      if(L&&L.set===q.b.set&&!q.b.cut&&L.film){L.b=q.t1;L.segs.push({t0:q.t0,t1:q.t1,state:q.b.state||{},cam:q.b.cam||{},beat:q.b});}
      else SHOTS.push({set:q.b.set,a:a,b:q.t1,xf:q.b.xf||.8,film:1,segs:[{t0:a,tb:q.t0,t1:q.t1,state:q.b.state||{},cam:q.b.cam||{},beat:q.b}],seed:(si*13+i*5)%29});});
    SC_.push(o);t+=S.dur;});
  var en=tl.end||{dur:0};DUR=t+(en.dur||0);
  if(en.dur)SHOTS.push({set:en.set||'galaxy',a:t,b:DUR,xf:1.2,film:1,segs:[{t0:t,t1:DUR,state:en.state||{},cam:en.cam||{}}],seed:3});
  /* clock: it never counts up. It changes once, in the frame where the beat begins, and then stays */
  BEATS.forEach(function(q){var r1=q.t0;
    CLOCK.push({t:r1,v:ynum(q.b.year),y:q.b.year,txt:L10(q.b.clock),sub:L10(q.b.sub),since:q.b.since,ck:q.b.clock_k});
    q.lock=[r1,q.t1-.02];});
  /* states: every numeric key carries over; a number eases in; [a,b] runs across the beat, [a,b,"lin"] at constant speed, [a,b,"snap"] suddenly at the middle */
  SHOTS.forEach(function(s){var last=Object.assign({},DEF[s.set]||{});if(!DEF[s.set])warn('unknown set "'+s.set+'"');
    s.segs.forEach(function(g,i){g.from=Object.assign({},last);g.v={};Object.keys(g.state).forEach(function(k){if(!(k in last))warn('set "'+s.set+'" has no state "'+k+'"');});
      Object.keys(last).forEach(function(k){var x=g.state[k];if(x===undefined)x=last[k];g.v[k]=Array.isArray(x)?x:[x,x];last[k]=g.v[k][1];});
      if(!i)g.from=null;});
    camKeys(s);});
  schedule(hk,en);
  BEATS.forEach(function(q){CUES.push({t:q.t0,kind:'bgm',level:q.b.bgm==null?2:q.b.bgm});});
  (hk.sfx||[]).forEach(function(x){CUES.push({t:x[0],kind:'sfx',name:x[1]});});CUES.sort(function(a,b){return a.t-b.t;});
}
function stateAt(s,t){var i=s.segs.length-1;while(i>0&&t<s.segs[i].t0)i--;var g=s.segs[i],o={},a=g.tb||g.t0,u=clamp((t-a)/(g.t1-a),0,1),e=mix(u,u*u*(3-2*u),.7),k=g.from?ss(g.t0-.1,g.t0+Math.min(1.8,(g.t1-g.t0)*.35),t):1;
  Object.keys(g.v).forEach(function(n){var v=g.v[n],x=typeof v[0]==='number'?mix(v[0],v[1],v[2]==='lin'?u:v[2]==='snap'?ss(.48,.56,u):e):v[0];o[n]=g.from&&typeof x==='number'?mix(g.from[n],x,k):x;});return o;}
/* camera: target, distance, yaw, pitch, roll, lens shift. Drift keeps every held shot alive */
var CD={at:[0,0,0],dist:5,yaw:0,pitch:8,roll:0,shift:[0,0],drift:[7,1.5,.93]};
function camKeys(s){var K=[],c=Object.assign({},CD);
  s.segs.forEach(function(g,i){c=Object.assign({},c,g.cam);var d=c.drift,f=!i,l=i===s.segs.length-1,n=g.t1-g.t0;
    var A=[c.at[0],c.at[1],c.at[2],Math.log(c.dist),c.yaw,c.pitch,c.roll,c.shift[0],c.shift[1]],to=c.to||{},at=to.at||c.at;
    var B=[at[0],at[1],at[2],Math.log(to.dist||c.dist*d[2]),to.yaw==null?c.yaw+d[0]:to.yaw,to.pitch==null?c.pitch+d[1]:to.pitch,to.roll==null?c.roll:to.roll,(to.shift||c.shift)[0],(to.shift||c.shift)[1]];
    delete c.to;if(l)B=B.map(function(x,j){return x+(x-A[j])*1/n;});if(f)A=A.map(function(x,j){return x-(B[j]-x)*.8/n;});
    K.push([g.t0+(f?-.8:Math.min(1.1,n*.22))].concat(A));K.push([g.t1+(l?1:-Math.min(.5,n*.1))].concat(B));});
  s.keys=K;}
function camAt(K,t){ /* monotone cubic: never overshoots a key */
  var n=K.length,i=1,o=[],c;t=clamp(t,K[0][0],K[n-1][0]);while(i<n-1&&t>K[i][0])i++;
  var a=K[i-1],b=K[i],h=b[0]-a[0],u=(t-a[0])/h,p=K[i-2],q=K[i+1];
  function sl(x,y,k){return(y[k]-x[k])/Math.max(1e-3,y[0]-x[0]);}
  function tan(l,m,r,k){if(!l||!r)return l?sl(l,m,k):sl(m,r,k);var s=sl(l,m,k),e=sl(m,r,k);if(s*e<=0)return 0;var hl=m[0]-l[0],hr=r[0]-m[0];return 3*(hl+hr)/((2*hr+hl)/s+(hr+2*hl)/e);}
  for(c=1;c<10;c++){var ma=tan(p,a,b,c),mb=tan(a,b,q,c),u2=u*u,u3=u2*u;o.push((2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*h*ma+(3*u2-2*u3)*b[c]+(u3-u2)*h*mb);}
  o[3]=Math.exp(o[3]);return o;}
/* What may be read at once: at most three things. Higher priority wins, the rest is trimmed or dropped. */
function schedule(hk,en){
  var L=[];function put(kind,a,b,pr,o){if(b-a<.6)return;o=o||{};o.kind=kind;o.a=a;o.b=b;o.pr=pr;L.push(o);}
  (hk.text||[]).forEach(function(x){put('big',x[0],x[1],0,{text:L10(x[2]),sub:L10(x[3])});});
  SC_.forEach(function(o){var S=o.S,f=o.beats[0];
    if(S.title)put('title',o.t0+.15,Math.max(o.t0+1.8,f.t0-.12),1,{kick:L10(S.act),text:L10(S.title),sub:L10(S.range)});
    o.beats.forEach(function(q){var b=q.b,end=q.lock[1]-.1,cp=b.captions||[],n=cp.length,a=q.t0+.15,e=Math.min(q.t1-.3,q.lock[1]-.02)+.10,w=(e-a)/n; /* words leave before the clock starts to roll */
      if(b.label)put('pin',q.t0+.05,Math.min(end,q.t1-.2),0,{q:q,text:L10(b.label),val:L10(b.value),sym:b.sym});
      /* longer sentences stay longer; the weight uses the Korean-free average of all languages, so every language shares one timing */
      var wt=cp.map(function(c,j){return 1+(q.b.capw?q.b.capw[j]:0);}),sum=wt.reduce(function(m,n){return m+n;},0),pos=a;cp.forEach(function(c,j){var d=(e-a)*wt[j]/sum;put('cap',pos,pos+d-.12,0,{text:L10(c),q:q,ci:(q.b.capi||[0,1])[j]});pos+=d;});
      if(b.call)put('call',q.t0+Math.min(.9,q.len*.2),Math.min(end,q.t1-.2),2,{q:q,text:b.callText,sym:b.call.sym});
      if(b.note)put('note',q.t0+1.1,Math.min(end,q.t1-.4)-.1,2,{q:q,text:L10(b.note.text),at:b.note.at});});});
  if(en.dur)put('end',DUR-en.dur+.7,DUR-.8,0,{text:L10(en.title),sub:L10(en.sub),site:L10(en.site)});
  L.sort(function(p,q){return p.pr-q.pr||p.a-q.a;});
  L.forEach(function(x){var cut=[x.a,x.b];ITEMS.forEach(function(y){if(y.a<x.b&&y.b>x.a)cut.push(clamp(y.a,x.a,x.b),clamp(y.b,x.a,x.b));});cut.sort(function(p,q){return p-q;});
    var best=null,run=null;for(var i=1;i<cut.length;i++){var m=(cut[i-1]+cut[i])/2,n=0;if(cut[i]-cut[i-1]<1e-4)continue;ITEMS.forEach(function(y){if(y.a<m&&y.b>m)n++;});
      if(n<3){run=run?[run[0],cut[i]]:[cut[i-1],cut[i]];if(!best||run[1]-run[0]>best[1]-best[0])best=run;}else run=null;}
    if(!best||best[1]-best[0]<1.2){warn('dropped "'+x.text+'" at '+x.a.toFixed(1)+' s: three items already on screen');return;}
    x.a=best[0];x.b=best[1];ITEMS.push(x);});
  ITEMS.sort(function(p,q){return p.a-q.a;});}
/* large numbers as each language writes them: 13800000000 -> 138억 / 13.8 billion / 138億 / 138亿 */
var NW={ko:['조','억','만','천'],ja:['兆','億','万',''],'zh-CN':['万亿','亿','万',''],'zh-TW':['兆','億','萬','']};
function comma(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
function big(y){y=Math.round(y);var L=TL.lang;if(L==='en'||!NW[L]){var f=function(d,w){return String(+(y/d).toFixed(2))+' '+w;};return y>=1e12?f(1e12,'trillion'):y>=1e9?f(1e9,'billion'):y>=1e6?f(1e6,'million'):comma(y);}
  var u=NW[L],p=[],e=Math.floor(y/1e8),m=Math.floor(y%1e8/1e4),r=y%1e4,k=function(n){return u[3]&&n>=1000&&n%1000===0?n/1000+u[3]:String(n);},sp=L==='ko'?' ':'';if(y>=1e12)return Math.floor(y/1e12)+u[0];
  if(e)p.push(e+u[1]);if(m)p.push(k(m)+u[2]);if(r)p.push(k(r));return p.join(sp)||'0';}
var AW={ko:['년 전','년 뒤','초','분',' 년',function(x){return'빅뱅 후 '+x;}],en:['years ago','years ahead',' second',' minutes',' years',function(x){return x+' after the Big Bang';}],ja:['年前','年後','秒','分','年',function(x){return'ビッグバンから'+x;}],'zh-CN':['年前','年后','秒','分钟','年',function(x){return'大爆炸后'+x;}],'zh-TW':['年前','年後','秒','分鐘','年',function(x){return'大霹靂後'+x;}]};
function since(y){var s=y*31557600,w=AW[TL.lang]||AW.en;return w[5](s<59.5?Math.max(1,Math.round(s))+w[2]:s<5400?Math.round(s/60)+w[3]:big(y)+w[4]);}
/* clean screen: a signed number on one axis, no words at all */
function plain(a){return comma(Math.round(a));}
function sci(y){return Math.abs(y)<.5?'0':(y>0?'+':'')+plain(Math.abs(y));}
function sciSince(y){var s=y*31557600;return s<59.5?Math.max(1,Math.round(s))+' s':s<5400?Math.round(s/60)+' min':plain(y)+' yrs';}
var CK={presolar:'> 4,600,000,000',gw:'2017-08-17',trillion:'> +1,000,000,000,000',far:'> +1,000,000,000,000'};
function clockAt(t,clean){var K=CLOCK,n=K.length,i=0;if(!n)return{num:'',unit:'',sub:'',y:0};while(i<n-1&&t>=K[i+1].t-1e-6)i++;var a=K[i],o={y:a.y,k:i,t:a.t,py:i?K[i-1].y:a.y,sub:'',unit:''};
  if(clean){o.num=a.ck?CK[a.ck]:sci(a.y);o.unit=a.ck==='gw'||Math.abs(a.y)<.5?'':'yrs';o.sub=a.since?sciSince(a.since):'';return o;}
  if(a.txt)o.num=a.txt;else if(Math.abs(a.y)<.5)o.num=TL.words.clock.now;else{o.num=big(Math.abs(a.y));o.unit=(AW[TL.lang]||AW.en)[a.y<0?0:1];}
  o.sub=a.since&&!a.sub?since(a.since):(a.sub||'');return o;}

/* ============================================================
   2 · SHADERS   (all pictures are procedural; there is no image file anywhere)
   ============================================================ */
var HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n';
var CAMU='uniform vec3 uE,uR,uU,uF;uniform vec2 uTan,uSh;uniform float uT,uPx;uniform sampler3D uN;\n'+
'const float ZN=.02,ZF=400.;float dep(float w){return .5*((ZF+ZN)-2.*ZF*ZN/w)/(ZF-ZN)+.5;}\n'+
'vec4 proj(vec3 P){vec3 v=P-uE;float w=dot(v,uF);return vec4(dot(v,uR)/uTan.x+uSh.x*w,dot(v,uU)/uTan.y+uSh.y*w,(w*(ZF+ZN)-2.*ZF*ZN)/(ZF-ZN),w);}\n'+
'float tn(vec3 p){return textureLod(uN,p,0.).r;}float tg(vec3 p){return textureLod(uN,p,0.).g;}\n'+
'vec3 bb(float T){float t=clamp(T,1.,45.)*10.;float a=max(t-60.,.01);vec3 c=vec3(t<=66.?1.:1.2929*pow(a,-.1332),t<=66.?.3901*log(t)-.6318:1.1299*pow(a,-.0755),t>=66.?1.:t<=19.?0.:.5432*log(t-10.)-1.1962);c=clamp(c,0.,1.);return c*c;}\n'+
'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}\n'+
'float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n'+
'vec3 sdir(vec2 r){float z=r.x*2.-1.,a=r.y*6.28318,s=sqrt(max(0.,1.-z*z));return vec3(s*cos(a),z,s*sin(a));}\n';
var VQ=HEAD+'out vec2 vN;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vN=p*2.-1.;gl_Position=vec4(vN,0,1);}';
var RAY='in vec2 vN;\nvec3 ray(){return normalize(uF+uR*(vN.x-uSh.x)*uTan.x+uU*(vN.y-uSh.y)*uTan.y);}\n'+
'vec2 isph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e5,-1e5);h=sqrt(h);return vec2(-b-h,-b+h);}\n';
/* element palette, shared by the onion shells, the ejecta and the body */
var ELC=[[.50,.66,.95],[.92,.76,.52],[.86,.55,.30],[.55,.70,.62],[.50,.72,.80],[.62,.62,.84],[.93,.89,.80],[.80,.56,.60],[.86,.36,.28],[1,.74,.30]]; /* H He C N O Si Ca P Fe Au */
var ELG='const vec3 EL[10]=vec3[10]('+ELC.map(function(c){return'vec3('+c.map(function(x){return x.toFixed(3);}).join(',')+')';}).join(',')+');\n';
/* point kit: size in world units, floor in pixels, energy kept when the floor applies */
var PT='out vec4 vC;void emit(vec3 P,float s,vec3 c,float a){gl_Position=proj(P);float w=gl_Position.w,z=s*uPx/max(w,.01),m=max(z,1.7);gl_PointSize=min(m,220.);float k=min(1.,z/1.7);k*=k;vC=vec4(c*a*k,0.);if(w<.03||a<.002){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;}}\n';
var PF=HEAD+'in vec4 vC;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);o=vC*exp(-r*3.6)*(1.-smoothstep(.6,1.,r));}';
var A3='layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;\n';
var SH={
sky:[VQ,HEAD+CAMU+RAY+'uniform float uMW,uAmb;uniform vec3 uTint;out vec4 o;\n'+
'void main(){vec3 d=ray();vec3 M=normalize(vec3(.50,.84,.06));float g=dot(d,M);float band=exp(-g*g*13.);float n=tn(d*.55+.1),n2=tn(d*1.35+.3),n3=tg(d*2.6);'+
'float dust=smoothstep(.42,.66,n2*.7+n3*.3)*exp(-g*g*60.);vec3 c=vec3(.0016,.0020,.0036)+uTint*uAmb*(.35+1.3*n*n);'+
'c+=uMW*band*(.10+1.5*n*n)*mix(vec3(.010,.013,.024),vec3(.040,.027,.017),smoothstep(.35,.7,n))*(1.-.86*dust);o=vec4(c,1);}'],
/* background stars: a = direction + brightness, b = colour, band flag */
stars:[HEAD+CAMU+A3+PT+'uniform float uStar,uMW,uWarp;void main(){vec3 d=a.xyz;float m=a.w*a.w*a.w;float k=b.w>.5?uMW*.5:uStar;'+
'float tw=.86+.14*sin(uT*(1.5+b.x*3.)+b.y*40.);emit(uE+d*150.,(b.w>.5?.10:.13)+.55*m*m,bb(3.2+b.z*b.z*14.),k*(b.w>.5?.10+.4*m:.16+2.6*m*m)*tw);}',PF],
/* ---- expanding universe: the camera is always inside; there is no centre and no edge ---- */
cosmos:[HEAD+CAMU+A3+PT+ELG+'uniform float uWeb,uScale,uBright,uHot,uIgn,uNuc;uniform vec3 uOff;\n'+
'void main(){float L=11.*uScale;vec3 C=uE+uF*.40*L;vec3 q=fract(a.xyz+c.xyz*uWeb-uOff-C/L+.5)-.5;float r=length(q);vec3 P=C+q*L;float f=(1.-smoothstep(.40,.5,r))*smoothstep(.05,.16,length(P-uE)/L);'+
'bool he=b.x<.08;vec3 k=he?EL[1]*vec3(1.,.86,.62):EL[0];float dn=clamp(c.w,0.,1.);'+
'vec3 hot=mix(vec3(1.05,.46,.15),vec3(1.15,.80,.50),b.y);vec3 wb=mix(vec3(.10,.17,.55),vec3(1.05,.62,.60),smoothstep(.30,.85,dn));'+
'vec3 col=mix(mix(wb,k*(he?2.2:.85),uNuc),hot,uHot);float al=1.5*uBright*f*mix(.22+2.2*dn*dn*uWeb+.4*(1.-uWeb),.62,max(uHot,uNuc));'+
'float s=mix(.0105,he?.034:.015,uNuc)*mix(1.,1.25,uHot);'+
'float ig=step(1.-.030*uIgn,b.z)*smoothstep(.42,.62,dn)*step(.001,uIgn);if(ig>.5){float on=smoothstep(b.y*.75,b.y*.75+.12,uIgn);col=mix(col,vec3(.62,.78,1.)*5.,on);s=mix(s,.016+.020*b.w,on);al=mix(al,f*1.4,on);}'+
'emit(P,s,col,al);}',PF],
fog:[VQ,HEAD+CAMU+RAY+'uniform float uFog,uCmb,uHeat;uniform vec3 uOff;out vec4 o;\n'+
'void main(){vec3 d=ray();vec3 c=vec3(0);float al=0.;'+
'if(uFog>.002){float s=0.;for(int i=0;i<5;i++){float z=.4+float(i)*.75;s+=tn(d*z*.23*uCmbZ()+uOff*1.3+float(i)*.17)*(1.-float(i)*.13);}s/=3.7;s=smoothstep(.22,.78,s);'+
'vec3 h=mix(vec3(1.,.30,.07),vec3(1.15,.60,.26),smoothstep(0.,1.,uHeat));h=mix(h,vec3(1.25,.92,.66),smoothstep(1.,2.,uHeat));c+=h*uFog*(.05+.95*s*s*s);al=clamp(uFog*.9,0.,1.);}'+
'if(uCmb>.002){float n=tn(d*.62+.21)*.40+tn(d*1.4+.4)*.32+tg(d*2.9)*.28;n=smoothstep(.30,.70,n);'+
'vec3 k=mix(vec3(.020,.030,.085),vec3(.30,.085,.050),smoothstep(.12,.55,n));k=mix(k,vec3(1.0,.52,.20),smoothstep(.52,.86,n));k=mix(k,vec3(1.35,1.05,.72),smoothstep(.86,1.,n))*.72;c=mix(c,k*uCmb,min(1.,uCmb*1.4));al=max(al,uCmb);}'+
'o=vec4(c,al);}'.replace('uCmbZ()','1.')],
/* ---- a star: granulation, limb, corona, and a quarter cut-away that shows the onion shells ---- */
star:[VQ,HEAD+CAMU+RAY+ELG+'uniform vec3 uC;uniform float uRad,uTemp,uGain,uCor,uAct,uCut,uLay,uLit,uCore,uShock,uOne,uSpin;uniform vec3 uTintS;out vec4 o;\n'+
'float ed(int i){return i==0?.150:i==1?.250:i==2?.370:i==3?.500:i==4?.700:1.;}\n'+
'vec3 shell(float r,vec3 p){float n=tn(p*.9+vec3(0,uT*.010,0)),n2=tg(p*2.3+vec3(uT*.006,0,0));r+=.010*(n-.5)*smoothstep(.1,.3,r);'+
'vec3 cs[6]=vec3[6](vec3(.90,.96,1.08),vec3(.52,.62,.76),vec3(.66,.60,.50),vec3(.70,.43,.16),vec3(.46,.185,.060),vec3(.135,.012,.022));vec3 c=vec3(0),pc=vec3(0);float e0=0.,W=0.;vec3 ln=vec3(0);'+
'for(int i=0;i<6;i++){float g=clamp(uLay-float(5-i),0.,1.);float e=ed(i)*(i==5?1.:smoothstep(0.,1.,g));if(i<2)e*=uCore;if(e<=e0+.0005)continue;float md=(e0+e)*.5,sp=max((e-e0)*.62,.012);'+
'float w=exp(-pow((r-md)/sp,2.))+1e-5;if(e0==0.&&r<md)w=1.;if(i==5&&r>md)w=1.;float lit=1.-min(1.,abs(uLit-float(i)));c+=cs[i]*w*(1.+.35*lit);W+=w;'+
'if(i<5){float q=r-e;ln+=vec3(1.05,.86,.58)*(.85*exp(-pow(q/.0030,2.))+.10*exp(-abs(q)/.018))*(1.+.5*lit);}e0=e;}c/=W;'+
'c*=.86+.22*n+.10*n2;c+=vec3(.90,.95,1.05)*.30*exp(-r*r*16.)*smoothstep(.6,2.,uLay);c*=1.-.35*smoothstep(.80,1.,r);c+=ln;'+
'if(uShock>.001){float s=uShock;c+=vec3(1.,.90,.74)*(1.7*exp(-pow((r-s)/.0065,2.))+.42*exp(-pow((r-s+.04)/.05,2.))*step(r,s));}return c;}\n'+
'void main(){vec3 d=ray(),oo=uE-uC;float tc=-dot(oo,d);vec3 cp=oo+d*tc;float b=length(cp),R=uRad;if(tc<0.){discard;}'+
'float px=tc*uTan.y*2./uPxH();if(b>R*7.)discard;vec3 col=vec3(0);float cov=1.-smoothstep(R-px,R+px*.5,b);float dp=1.;'+
'vec3 base=bb(uTemp)*uTintS;'+
'if(cov>0.){float h=sqrt(max(R*R-b*b,0.));vec3 p=(oo+d*(tc-h))/R;float hit=tc-h;bool open=false;'+
'if(uCut>.001){float off=(1.-uCut)*1.02;vec3 o1=oo/R;float t0=hit/R;if(p.z>off){open=true;float tb=1e5;int w=0;float tx=(off-o1.x)/d.x,tz=(off-o1.z)/d.z;vec3 q;'+
'q=o1+d*tz;if(tz>t0&&dot(q,q)<1.){tb=tz;w=1;}'+
'float cr=(uLay>4.99?ed(0)*smoothstep(0.,1.,uLay-5.)*uCore:0.)+.0;float hb=dot(o1,d),hc=dot(o1,o1)-cr*cr,hh=hb*hb-hc;if(cr>.004&&hh>0.){float tk=-hb-sqrt(hh);if(tk<tb&&tk>t0){tb=tk;w=3;}}'+
'if(w>0){vec3 z=o1+d*tb;float r=length(z);hit=tb*R;if(w<3){col=shell(r,z);col*=w==1?1.:.80;}else{vec3 n=z/r;float k=.45+.55*max(dot(n,-d),0.);float g=tn(z*2.6+uT*.03);col=mix(vec3(.80,.90,1.04),vec3(1.,.98,.94),.3+.3*g)*(1.25+.25*g)*mix(k,1.,.55);}}else{cov=0.;}}}'+
'if(!open){vec3 n=p;n.xz*=rot(uSpin);float t=uT*.018;vec3 wv=vec3(tn(n*.8+t),tn(n*.8+.37-t),tn(n*.8+.71+t))-.5;'+
'float g=tn(n*1.15+wv*.35+t*.5)*.45+tg(n*3.1+wv*.5+t)*.35+tg(n*7.3+wv*.4-t)*.20;float mu=max(dot(p,-d),0.);float sp=smoothstep(.60,.70,tn(n*.62+.5))*uAct;'+
'float l=mix(.36,1.,pow(mu,.62));col=base*mix(vec3(1.,.74,.56),vec3(1),pow(mu,.5))*l*(.30+1.55*pow(g*1.32,2.6));col*=1.-.72*sp;col+=base*1.6*pow(1.-mu,5.)*.55;col*=uGain;}'+
'dp=dep(max(dot(d,uF)*hit,.03));}'+
/* corona and prominences */
'float al=cov;if(cov<1.){float x=max(b/R-1.,0.),bk=1.-.80*smoothstep(1.,.93,b/R);vec3 q=normalize(cp);float a1=tn(q*.7+vec3(0,uT*.006,0)),a2=tg(q*2.2+vec3(0,uT*.012,0));float ray_=pow(clamp(a1*1.25,0.,1.),2.)*1.5+.25;'+
'float co=uCor*(.75*exp(-x*7.)+.22*exp(-x*2.1)*ray_*(.55+.9*a2));co*=(1.-smoothstep(3.,6.,x))*bk;'+
'float pr=smoothstep(.60,.74,tn(q*1.25+vec3(0,uT*.01,0)))*exp(-pow((x-.05)/.05,2.))*tg(cp/R*2.7+uT*.02)*uAct;'+
'vec3 cc=mix(base,vec3(1.,.95,.9)*dot(base,vec3(.33)),.25)*co*uGain+vec3(1.,.28,.16)*pr*2.2;col=col*cov+cc*(1.-cov);}'+
'o=vec4(col,al)*uOne;gl_FragDepth=cov>.5?dp:1.;}'.replace('uPxH()','uPxY').replace('uniform vec3 uC;','')].map(function(s,i){return i?s.replace('uniform vec3 uC;','uniform vec3 uC;uniform float uPxY;'):s;}),
/* ---- gas: ray-marched at half size. kind 0 = expanding shell, 1 = collapsing cloud ---- */
gas:[VQ,HEAD+CAMU+RAY+'uniform int uKind,uSteps;uniform float uRad,uDen,uBip,uSeed,uInner,uThin,uLight,uFlat;uniform vec3 uC,uA0,uA1,uA2;out vec4 o;\n'+
'float shell(vec3 p,out vec3 c){vec3 q=p/uRad;q.xz*=1.+uBip*exp(-q.y*q.y*9.)*.55;q.y*=1.-uBip*.24;float r=length(q);vec3 u=q/max(r,.001);float n=.5*tn(u*.83+uSeed)+.5*tn(u.zxy*.61+uSeed*2.3),n1=tn(q*.62+uSeed*1.7),f=tg(q*1.55+uSeed),f2=tg(q*3.4+uSeed);'+
'float R0=.76+.34*(n-.5),w=mix(.20,.10,uThin);float s=exp(-pow((r-R0)/w,2.)),rg=pow(1.-abs(2.*f-1.),5.),r2=pow(1.-abs(2.*f2-1.),4.);'+
'float v=s*(.006+2.6*rg*n1*n1*1.6+.85*r2*n1*n1*n)+uInner*exp(-r*r*5.)*(.2+n1*n1*1.6);v*=1.-smoothstep(1.05,1.24,r);'+
'c=mix(uA0,uA1,smoothstep(R0-.16,R0+.10,r+.16*(f-.5)));c=mix(c,uA2,rg*.65);return v;}\n'+
'float cloud(vec3 p,out vec3 c){vec3 q=p/uRad;q.y*=1.+uFlat*3.2;float r=length(q);q.xz*=rot(uFlat*1.6*exp(-r*1.8)+uT*.01);vec3 w=vec3(tn(q*.5+.2),tn(q*.5+.5),tn(q*.5+.8))-.5;float n=tn(q*.42+w*.22+uSeed),n1=tn(q*1.05+w*.3+uSeed*1.3),f=tg(q*2.0+w*.3+uSeed);'+
'float v=max(0.,n*.50+n1*.40+f*.26-.40-.40*smoothstep(.10,1.,r)+.20*exp(-r*r*7.));v*=.35+1.5*f*n1;v*=1.-smoothstep(.85,1.1,r);float L=uLight/(.05+r*r*7.);'+
'c=mix(uA1,uA0,smoothstep(.0,.34,v))*(.22+.55*n1)+uA2*L*(.25+n1);return v*3.4;}\n'+
'void main(){vec3 d=ray(),oo=uE-uC;vec2 h=isph(oo,d,uRad*1.25);if(h.y<0.||h.x>9e4){o=vec4(0);return;}float a=max(h.x,.02),st=(h.y-a)/float(uSteps),t=a+st*h2(gl_FragCoord.xy+fract(uSeed)*91.);vec3 C=vec3(0),c;float T=1.;'+
'for(int i=0;i<uSteps;i++){vec3 p=oo+d*t;float v=(uKind==0?shell(p,c):cloud(p,c))*uDen*st/uRad*6.;if(v>.0005){float k=1.-exp(-v);C+=T*k*c;T*=1.-k*(uKind==0?.55:.85);}t+=st;if(T<.03)break;}o=vec4(C,1.-T);}'],
gasput:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX;uniform float uA;uniform vec2 uD;out vec4 o;void main(){vec2 u=vN*.5+.5;vec4 c=texture(uX,u)*.36;c+=(texture(uX,u+vec2(uD.x,uD.y))+texture(uX,u-vec2(uD.x,uD.y))+texture(uX,u+vec2(uD.x,-uD.y))+texture(uX,u-vec2(uD.x,-uD.y)))*.16;o=c*uA;}'],
ejecta:[HEAD+CAMU+A3+PT+ELG+'uniform float uRad,uA,uJet,uSeed;uniform vec3 uTin;void main(){vec3 d=sdir(b.xy);float n=.5*tn(d*.83+uSeed)+.5*tn(d.zxy*.61+uSeed*2.3),n2=tg(d*1.7+uSeed);float r=uRad*(.30+.62*pow(a.w,.40))*(.80+.40*n+.34*(n2-.5));if(uJet>0.&&b.w<.35){d=normalize(vec3(d.x*.17,sign(d.y),d.z*.17));r=uRad*1.7*a.w;}'+
'int e=b.z<.34?4:b.z<.55?2:b.z<.70?0:b.z<.82?5:b.z<.92?8:9;vec3 k=mix(EL[e],vec3(1.,.94,.85),.25)*uTin;float hot=exp(-a.w*2.5);float sp=step(.965,a.x);emit(d*r,.0045+.016*sp*a.y,k*k*(.6+1.1*hot+3.*sp),uA*(.02+.42*n2*n2*n2+.25*sp)*mix(.10,1.,clamp(uRad*.42,0.,1.))*(.6+.4*sin(uT*3.+a.y*50.)));}',PF],
/* ---- flat rotating gas: protoplanetary disk (kind 0) and spiral galaxy (kind 1) ---- */
plane:[VQ,HEAD+CAMU+RAY+'uniform int uKind;uniform float uA,uGap,uSpin,uHeat;out vec4 o;\n'+
'void main(){vec3 d=ray();if(abs(d.y)<1e-4)discard;vec4 S=vec4(0);for(int i=0;i<5;i++){int j=uE.y>0.?i:4-i;float y=(2.-float(j))*(uKind==0?.045:.07);float t=(y-uE.y)/d.y;if(t<.02)continue;vec3 p=uE+d*t;float r=length(p.xz);float R=uKind==0?4.6:6.6;if(r>R)continue;'+
'float an=atan(p.z,p.x);vec4 c;if(uKind==0){float w=uSpin*pow(max(r,.35),-1.5);vec2 q=p.xz*rot(-w);float n=tn(vec3(r*1.15,q*.10)),m=tn(vec3(r*3.1,q*.22+.4)),f=tg(vec3(r*.55,q*.55));'+
'float v=smoothstep(.22,.55,r)*(1.-smoothstep(3.1,4.6,r))*(.25+1.1*n*n+.6*m*m)*(.55+.9*f);'+
'float g=0.;for(int k=0;k<4;k++){float c0=k==0?.95:k==1?1.55:k==2?2.35:3.3;g+=exp(-pow((r-c0)/(.055+.03*float(k)),2.));}v*=1.-.88*uGap*min(g,1.);'+
'vec3 h=mix(vec3(1.,.70,.42),vec3(.50,.155,.055),smoothstep(.35,1.7,r));h=mix(h,vec3(.105,.062,.060),smoothstep(1.6,3.8,r));c=vec4(h*(.20+uHeat*1.05/(.45+r*r*.9)),1)*clamp(v*.62,0.,1.);}'+
'else{float ph=an*2.+log(max(r,.2))*5.2-uSpin*2.;float arm=pow(.5+.5*cos(ph),2.2);float lane=pow(.5+.5*cos(ph+.95),7.);float n=tn(vec3(p.xz*.16,.3)),m=tg(vec3(p.xz*.40,.6)),f=tg(vec3(p.xz*.95,.1));'+
'float v=exp(-r*.52)*(1.-smoothstep(4.,6.5,r))*(.22+1.5*arm*(n*.6+m*.7));float du=lane*smoothstep(.35,.62,m*.55+f*.45)*smoothstep(.5,1.4,r)*exp(-r*.25);vec3 h=mix(vec3(1.05,.72,.40),vec3(.30,.42,.80),smoothstep(.4,2.4,r));h=mix(h,vec3(1.,.30,.36),arm*smoothstep(.60,.74,f)*smoothstep(1.,2.,r)*.8);'+
'c=vec4(h*v*.95,clamp(v*.10+du*.62,0.,1.));}'+
'S+=(1.-S.a)*c*uA;}o=S;}'],
diskp:[HEAD+CAMU+A3+PT+'uniform float uA,uForm,uSpin,uGap,uHeat;void main(){float r=.34+4.2*pow(a.x,.72);float g=0.;for(int k=0;k<4;k++){float c0=k==0?.95:k==1?1.55:k==2?2.35:3.3;g+=exp(-pow((r-c0)/(.06+.03*float(k)),2.));}'+
'float an=a.y*6.28318+uSpin*pow(r,-1.5);float th=(b.x+b.y+b.z-1.5)*.05*(.4+r*.5);vec3 D=vec3(cos(an)*r,th,sin(an)*r);vec3 S=sdir(b.xy)*(3.2+3.*b.z);S.xz*=rot(-uSpin*.10);float f=smoothstep(0.,1.,clamp(uForm*1.5-b.w*.5,0.,1.));vec3 P=mix(S,D,f);'+
'vec3 k=mix(vec3(1.,.78,.52),vec3(.72,.34,.20),smoothstep(.4,2.,r));k=mix(k,vec3(.55,.62,.80),smoothstep(2.2,4.,r)*b.y);emit(P,.012+.030*pow(b.z,8.),k*(.40+.85*uHeat/(.6+r*r)),uA*(1.-.97*uGap*min(g,1.))*smoothstep(.30,.75,r)*mix(.5,1.,f));}',PF],
gal:[HEAD+CAMU+A3+PT+'uniform float uA,uSpin,uForm;void main(){vec3 P;vec3 k;float s=.012;if(b.w<.20){float r=.85*pow(a.x,1.6);P=sdir(a.yz)*r*vec3(1.,.62,1.);k=vec3(1.,.70,.40)*1.1;s=.015;}'+
'else{float r=.45+6.*pow(a.x,1.25);float ar=floor(a.y*2.);float sp=(b.x+b.y+b.z-1.5);float an=ar*3.14159-log(r)*2.6+sp*(b.w<.62?.62:2.6)+uSpin;P=vec3(cos(an)*r,(a.z-.5)*.16*exp(-r*.12)*(1.+2.*a.w*a.w),sin(an)*r);'+
'k=mix(vec3(1.,.80,.58),vec3(.55,.70,1.),smoothstep(.6,2.6,r)*(b.w<.62?1.:.45));if(b.z>.965&&b.w<.62){k=vec3(1.,.32,.40)*1.7;s=.040;}else if(b.z<.03){k=vec3(.70,.82,1.)*2.6;s=.026;}}'+
'vec3 S=sdir(b.xy)*(5.+4.*a.w);P=mix(S,P,smoothstep(0.,1.,clamp(uForm*1.5-a.w*.5,0.,1.)));emit(P,s,k,uA*.62*(1.-smoothstep(3.2,6.4,length(P.xz)*step(.5,uForm)))*(b.w<.62?1.:.8));}',PF],
/* ---- merging neutron stars: space-time as a rippling sheet ---- */
sheet:[HEAD+CAMU+PT+'uniform float uA,uIn,uAmp,uK;float ph(float u){u=clamp(u,-2.,.9995);return uK*(1.-pow(1.-u,.625));}\n'+
'void main(){int id=gl_VertexID;float L=9.;int ln=64,n=460;bool v=id>=ln*n;int j=v?id-ln*n:id;float i=float(j/n)/float(ln-1)*2.-1.,k=float(j%n)/float(n-1)*2.-1.;vec2 p=(v?vec2(i,k):vec2(k,i))*L;float r=length(p),an=atan(p.y,p.x);'+
'float ub=uIn-r*.030;float w=uAmp*sin(2.*an-2.*ph(ub))*(.10+.50*uIn*uIn)/sqrt(.4+r)*smoothstep(.15,1.1,r)*step(-.2,ub+.2);float y=-1.05-.62/(.35+r)*(1.-.2*uIn)+w;'+
'float f=1.-smoothstep(L*.55,L,r);vec3 c=mix(vec3(.16,.30,.52),vec3(.62,.86,1.),clamp(abs(w)*3.2,0.,1.));emit(vec3(p.x,y,p.y),.012,c,uA*f*(.22+1.5*abs(w)*2.6));}',PF],
/* ---- people, skulls: matter given as points. c = place + element ---- */
body:[HEAD+CAMU+A3+PT+ELG+'uniform float uA,uGather,uScat,uBr[10],uMorph;uniform int uKind;void main(){vec3 B=c.xyz;int e=int(c.w+.5);float br=1.;vec3 k;float s=.0068+.007*b.z*b.z;'+
'if(uKind==1){float m=step(.5,c.w)*uMorph;B=mix(B,vec3(.10+(B.x-.10)*.86,.12+(B.y-.12)*1.16,B.z*1.05),m*step(0.,B.y+.02));k=c.w>.5?mix(vec3(1.,.74,.34),vec3(.42,.80,.95),uMorph):vec3(.93,.88,.78);br=.8;s=.0085;}'+
'else{k=EL[e];br=uBr[e];if(e==8){s*=4.;br*=3.;}if(e==9){s*=3.2;br*=3.;}if(e==6||e==7)s*=1.5;k=mix(k,vec3(1),.10);s*=mix(1.,1.45,smoothstep(1.,2.,br));}'+
'float f=smoothstep(0.,1.,clamp(uGather*1.7-b.y*.7,0.,1.));vec3 F=sdir(a.xy)*(2.2+5.*a.z);F.xz*=rot((1.-f)*2.2);vec3 P=mix(F,B,f);'+
'float g=clamp(uScat*1.9-(1.-(B.y+1.)*.5)*.55-b.y*.35,0.,1.);g=g*g*(3.-2.*g);vec3 w=vec3(tn(B*.5+uT*.012),tn(B*.5+.4+uT*.012),tn(B*.5+.7))-.5;P+=g*(vec3(.6,2.4,-.3)*(.4+1.4*b.x)+w*4.2);P+=w*.012;'+
'emit(P,s*(1.+g),k,uA*br*(.55+.45*sin(uT*1.6+a.w*44.))*mix(.35,1.,f)*(1.-.55*g));}',PF],
/* ---- blood: biconcave cells in a vessel ---- */
cell:[HEAD+CAMU+'layout(location=0)in vec3 m;layout(location=1)in vec4 i;layout(location=2)in vec4 j;out vec3 vP,vN3;out float vR;\n'+
'float zf(float r){r=min(r,1.);float q=r*r;return .5*sqrt(max(1.-q,0.))*(.207+2.003*q-1.123*q*q)*1.18;}\n'+
'mat3 ax(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(c+a.x*a.x*k,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.y*a.z*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}\n'+
'void main(){float r=m.x,an=m.y,sd=m.z;float z=zf(r)*sd,e=.012;float r2=max(r-e,0.),r3=min(r+e,1.);float dz=(zf(r3)-zf(r2))*sd/(r3-r2);vec3 p=vec3(cos(an)*r,z,sin(an)*r);vec3 n=normalize(vec3(-dz*cos(an),1.,-dz*sin(an))*sd);if(r>.985)n=vec3(cos(an),0.,sin(an));'+
'mat3 M=ax(normalize(j.xyz-.5),j.w*6.283+uT*(.22+.25*j.x));float zz=mod(i.z+uT*(1.5+.5*j.y),26.)-20.;vec3 C=vec3(i.xy+.18*sin(uT*.4+j.xy*9.),zz);vP=C+M*p*.92;vN3=M*n;vR=r;gl_Position=proj(vP);}',
HEAD+CAMU+'in vec3 vP,vN3;in float vR;uniform float uA;out vec4 o;void main(){vec3 n=normalize(vN3),v=normalize(uE-vP);if(dot(n,v)<0.)n=-n;float d=length(uE-vP);vec3 l=normalize(vec3(-.45,.75,.55));float df=max(dot(n,l),0.),nv=max(dot(n,v),0.),f=pow(1.-nv,3.);float sp=pow(max(dot(n,normalize(l+v)),0.),46.);'+
'float g=tg(vP*.8+n*.2)*.5+tn(vP*2.1)*.5;vec3 c=vec3(.60,.028,.022)*(.13+.95*df)*(.75+.5*g);c+=vec3(.95,.17,.09)*pow(max(dot(-l,v)*.5+.5,0.),2.)*(1.-smoothstep(.0,.85,vR))*.20;c+=vec3(1.,.30,.20)*f*.62+vec3(1.,.82,.72)*sp*.40;'+
'float fg=1.-exp(-max(d-2.5,0.)*.115);c=mix(c,vec3(.115,.010,.012),fg);o=vec4(c*uA,1);}'],
vessel:[VQ,HEAD+CAMU+RAY+'uniform float uA;out vec4 o;void main(){vec3 d=ray();float a=dot(d.xy,d.xy),b=dot(uE.xy,d.xy),c=dot(uE.xy,uE.xy)-29.;float t=(-b+sqrt(max(b*b-a*c,0.)))/max(a,1e-5);t=min(t,60.);vec3 p=uE+d*t;float an=atan(p.y,p.x);vec3 q=vec3(cos(an)*.55,sin(an)*.55,p.z*.055+uT*.0);float n=tn(q),m=tg(q*2.7);float ed=pow(1.-abs(2.*tn(q*1.3+.3)-1.),6.);'+
'vec3 k=vec3(.34,.035,.032)*(.25+1.1*n*n+.35*m)+vec3(.55,.09,.06)*ed*.30;float fg=1.-exp(-t*.095);k=mix(k,vec3(.105,.010,.012),fg);k+=vec3(.60,.10,.05)*exp(-dot(d.xy,d.xy)*26.)*.55;o=vec4(k*uA,1);}'],
spark:[HEAD+CAMU+'layout(location=1)in vec4 i;layout(location=2)in vec4 j;'+PT+'float hh(float n){return fract(sin(n*91.7)*4375.5);}uniform float uA;void main(){float n=float(gl_VertexID)+float(gl_InstanceID)*7.;float zz=mod(i.z+uT*(1.5+.5*j.y),26.)-20.;vec3 C=vec3(i.xy+.18*sin(uT*.4+j.xy*9.),zz);vec3 p=(vec3(hh(n),hh(n+3.1),hh(n+7.7))-.5)*1.7;'+
'float tw=pow(.5+.5*sin(uT*(2.+4.*hh(n+5.))+hh(n+2.)*6.283),6.);emit(C+p,.045+.05*hh(n+9.),vec3(1.,.72,.34)*3.4,uA*tw);}',PF],
/* ---- solid little spheres, exact silhouettes and depth: nuclei, DNA, microbes ---- */
ball:[HEAD+CAMU+'layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat3 uM;uniform vec3 uO;uniform float uS,uGrow;out vec2 vP;flat out vec3 vCn;flat out float vRd;flat out vec4 vK;\n'+
'void main(){vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 p=a.xyz;if(uGrow<1.){float g=smoothstep(0.,1.,clamp(uGrow*14.-abs(p.y)-b.w*2.,0.,1.));p.xz*=mix(2.6,1.,g);vK=vec4(b.rgb,g);}else vK=vec4(b.rgb,1.);vCn=uO+uM*p*uS;vRd=a.w*uS;gl_Position=proj(vCn+(uR*vP.x+uU*vP.y)*vRd*1.06);}',
HEAD+CAMU+'in vec2 vP;flat in vec3 vCn;flat in float vRd;flat in vec4 vK;uniform float uA,uFogD,uGel;uniform vec3 uFogC;out vec4 o;void main(){vec2 p=vP*1.06;float r2=dot(p,p);if(r2>1.)discard;float z=sqrt(1.-r2);vec3 n=uR*p.x+uU*p.y-uF*z;vec3 P=vCn+n*vRd;vec3 l=normalize(uR*-.55+uU*.75-uF*.55);float df=max(dot(n,l),0.),f=pow(1.-z,2.6);float sp=pow(max(dot(n,normalize(l-uF)),0.),60.);'+
'float d=dot(P-uE,uF);float g=tn(P*3.+vCn);vec3 c=uGel>0.?vK.rgb*(.10+.86*df)*(.72+.5*g)+mix(vK.rgb,vec3(.6,.85,1.),.55)*f*.75:vK.rgb*(.07+.26*df+.46*z*z*z)*(.8+.4*g)+mix(vK.rgb,vec3(.55,.75,1.),.5)*f*.42;float fg=1.-exp(-max(d-uFogD,0.)*.42);c=mix(c,uFogC,clamp(fg,0.,1.));'+
'float e=1.-smoothstep(1.-3.*fwidth(r2),1.,r2);if(uGel>0.){float k=(.10+.9*f)*uGel;o=vec4(c*k*vK.a,k*.35)*uA*e;}else o=vec4(c,1.)*uA*e*vK.a;gl_FragDepth=dep(max(d,.03));}'],
sea:[VQ,HEAD+CAMU+RAY+'uniform float uA,uDeep;out vec4 o;void main(){vec3 d=ray();float up=d.y*.5+.5;vec3 c=mix(vec3(.0025,.012,.026),vec3(.012,.085,.115),smoothstep(.30,.80,up));float an=atan(d.x+.35,max(d.y+1.35,.05));float s=tn(vec3(an*1.9+uT*.008,.3,uT*.010))*.6+tg(vec3(an*4.1-uT*.010,.7,uT*.008))*.4;c+=vec3(.07,.26,.27)*pow(clamp(s*1.35,0.,1.),4.)*smoothstep(.18,.95,up)*1.1;c*=mix(1.,.42,uDeep);c+=vec3(.006,.016,.024)*tn(d*.8+uT*.01);o=vec4(c*uA,1);}'],
snow:[HEAD+CAMU+A3+PT+'uniform float uA;void main(){vec3 q=fract(a.xyz+vec3(uT*.0035,-uT*.0045,uT*.002)*(.5+b.x)-uE*.09+.5)-.5;float r=length(q);emit(uE+q*11.,.014+.030*b.y*b.y*b.y,vec3(.48,.85,.90),uA*.42*(1.-smoothstep(.3,.5,r))*(.4+.6*b.z));}',PF],
/* ---- rocky worlds: kind 0 = Earth from magma to ocean, 1 = moon, 2 = molten body ---- */
planet:[VQ,HEAD+CAMU+RAY+'uniform int uKind;uniform vec3 uC,uSun;uniform float uRad,uMag,uSea,uCld,uSpin,uPxY,uHitK;uniform vec3 uHit;out vec4 o;\n'+
'float hgt(vec3 n){return tn(n*.42+.13)*.52+tn(n*1.02+.4)*.28+tg(n*2.3)*.14+tg(n*5.1)*.06;}\n'+
'void main(){vec3 d=ray(),oo=uE-uC;float tc=-dot(oo,d);if(tc<0.)discard;vec3 cp=oo+d*tc;float b=length(cp)/uRad;if(b>1.25)discard;float px=tc*uTan.y*2./uPxY/uRad;float cov=1.-smoothstep(1.-px,1.+px*.4,b);vec3 col=vec3(0);float dp=1.,al=cov;'+
'if(cov>0.){float h=sqrt(max(1.-b*b,0.));vec3 N=(oo+d*(tc-h*uRad))/uRad;N=normalize(N);dp=dep(max((tc-h*uRad)*dot(d,uF),.03));vec3 n=N;n.xz*=rot(uSpin);float e=.012;float H0=hgt(n);vec3 T=normalize(cross(n,vec3(.1,1.,.2))),B=cross(n,T);float hx=hgt(n+T*e),hy=hgt(n+B*e);vec3 g=T*(hx-H0)+B*(hy-H0);'+
'float amp=uKind==1?1.5:1.;vec3 bn=normalize(n-g/e*.075*amp);vec3 S=uSun;S.xz*=rot(uSpin);float nl=dot(bn,S),gd=dot(n,S);float day=smoothstep(-.04,.5,nl)*smoothstep(-.12,.12,gd);float mu=max(dot(N,-d),0.);'+
'if(uKind==1){vec3 k=mix(vec3(.17,.165,.16),vec3(.52,.50,.47),smoothstep(.36,.62,H0));col=k*(day*1.35+.006);float ck=pow(1.-abs(2.*tn(n*1.4+.6)-1.),9.);col+=vec3(1.7,.42,.09)*ck*uMag*1.6;}'+
'else if(uKind==2){float ck=pow(1.-abs(2.*tn(n*1.1+.3)-1.),4.);col=vec3(.13,.08,.06)*(day+.05)+vec3(2.2,.60,.13)*ck*(.5+H0);}'+
'else{float ck=pow(1.-abs(2.*tn(n*.85+vec3(uT*.0015))-1.),7.)+.75*pow(1.-abs(2.*tg(n*2.1+.2)-1.),8.);float pool=smoothstep(.44,.30,H0);vec3 rock=mix(vec3(.052,.044,.040),vec3(.165,.128,.100),smoothstep(.42,.74,H0));'+
'float sl=mix(.20,.535,uSea);float w=smoothstep(sl+.006,sl-.006,H0)*step(.001,uSea);float dpth=clamp((sl-H0)*6.,0.,1.);vec3 sea=mix(vec3(.018,.080,.105),vec3(.005,.022,.055),dpth);'+
'vec3 k=mix(rock,sea,w);col=k*(day*1.55+.004);vec3 hv=normalize(uSun-d);float sp=pow(max(dot(N,hv),0.),220.)*w;col+=vec3(1.,.88,.68)*sp*.16*smoothstep(0.,.2,gd);'+
'float lava=(ck*(.6+.9*tn(n*3.+.2))+pool*.9)*uMag*(1.-w);lava*=lava*1.15;col+=mix(vec3(1.25,.17,.02),vec3(2.1,.82,.20),clamp(lava-.55,0.,1.))*lava;'+
'float cn=tn(n*.55+vec3(uT*.0025,.2,0.))*.55+tg(n*1.5+vec3(uT*.003,.1,.3))*.30+tg(n*3.6)*.15;float cl=smoothstep(.50,.68,cn)*uCld;col=mix(col,vec3(.80,.80,.80)*(smoothstep(-.10,.55,gd)*1.05+.004),cl*.88);'+
'float hd=distance(N,uHit);col+=vec3(3.4,1.5,.5)*uHitK*exp(-hd*hd*9.)+vec3(2.4,.6,.12)*uHitK*exp(-pow((hd-1.1*(1.-uHitK)-.15)/.10,2.))*.8;'+
'col+=mix(vec3(.9,.30,.10),vec3(.20,.46,.95),clamp(1.-uMag*1.4,0.,1.))*pow(1.-mu,3.2)*(.06+.95*smoothstep(-.3,.5,gd))*.95;}}'+
'if(uKind==0&&cov<1.){float x=(b-1.)/.055;vec3 q=normalize(cp);float l=smoothstep(-.45,.6,dot(q,uSun));col=col*cov+mix(vec3(.9,.28,.09),vec3(.18,.45,1.),clamp(1.-uMag*1.4,0.,1.))*exp(-x*1.5)*(.05+.85*l)*(1.-cov);}'+
'o=vec4(col,al);gl_FragDepth=cov>.5?dp:1.;}'],
ring:[HEAD+CAMU+'uniform float uRr,uA;uniform vec3 uCo;'+PT+'void main(){float t=float(gl_VertexID)/1400.*6.28318;emit(vec3(cos(t)*uRr,0.,sin(t)*uRr),.0065*length(uE)*.12,uCo,uA);}',PF],
debris:[HEAD+CAMU+A3+PT+'uniform float uK,uA;void main(){float k=clamp(uK,0.,1.);vec3 d=normalize(vec3(.85,.28,.30)+(sdir(b.xy))*.75);vec3 S=d*(1.+3.*pow(k,.6)*(.25+a.x));float r=1.7+.9*a.x;float an=a.y*6.28318+uT*.5*pow(r,-1.5)+k;float col=smoothstep(.55,1.,k);vec3 M=vec3(cos(-.5),.0,sin(-.5))*2.75;vec3 R=vec3(cos(an)*r,(a.z-.5)*.10,sin(an)*r);vec3 P=mix(S,R,smoothstep(.12,.55,k));P=mix(P,M+sdir(a.zw)*.24,col*step(a.w,.80));'+
'emit(P,.014+.035*pow(b.z,7.),mix(vec3(2.6,.95,.28),vec3(.62,.50,.42),smoothstep(.15,.8,k)),uA*smoothstep(0.,.03,k)*(1.-.85*col)*mix(.55,.26,smoothstep(.1,.5,k)));}',PF],
/* ---- v2 · soft plasma orbs: a translucent body, a glowing heart, no facets and no hard edge ---- */
orb:[HEAD+CAMU+'layout(location=2)in vec4 i;layout(location=3)in vec4 j;layout(location=4)in vec4 k;out vec2 vP;out vec4 vJ;out vec4 vK;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=c*2.4;vJ=j;vK=k;gl_Position=proj(i.xyz+(uR*c.x+uU*c.y)*i.w*2.4);}',
HEAD+CAMU+'in vec2 vP;in vec4 vJ;in vec4 vK;out vec4 o;void main(){float r=length(vP);if(r>2.4)discard;float n=tn(vec3(vP*.42,uT*.05)+vK.xyz),n2=tg(vec3(vP*.8,uT*.07)+vK.yzx);'+
'float body=1.-smoothstep(.62,1.08,r),core=exp(-r*r*4.2),halo=exp(-r*r*1.05)*(1.-smoothstep(1.4,2.4,r)),rim=exp(-pow((r-.86)/.13,2.));'+
'vec3 c=vJ.rgb*(body*(.10+.34*n*n2*2.)+core*(.46+.4*n)+rim*.10+halo*.13)+vec3(1.,.97,.90)*core*core*(.10+vK.w);float a=clamp(body*.40+core*.30,0.,1.);o=vec4(c,a)*vJ.a;}'],
/* ---- v2 · hairline: one device pixel at any size. uMo 0 = circle (centre, axis, axis), 1 = straight piece ---- */
hair:[HEAD+CAMU+'uniform vec3 uA0,uA1,uA2;uniform vec2 uSc;uniform int uMo;uniform float uWd;out float vT,vS;vec3 at(float t){if(uMo==1)return mix(uA0,uA1,t);float a=t*6.283185;return uA0+uA1*cos(a)+uA2*sin(a);}\n'+
'void main(){float n=uMo==1?1.:180.,t=float(gl_VertexID/2)/n;vT=t;vS=float(gl_VertexID&1)*2.-1.;vec4 p=proj(at(t)),q=proj(at(t+.002)),s=proj(at(t-.002));vec2 d=(q.xy/q.w-s.xy/s.w)*uSc;d=normalize(d+vec2(1e-6));p.xy+=vec2(-d.y,d.x)*vS*(uWd*.5+.6)/uSc*2.*p.w*.5;gl_Position=p;}',
HEAD+'in float vT,vS;uniform vec3 uCo;uniform float uA,uPh,uWd;out vec4 o;void main(){float d=abs(vS)*(uWd*.5+.6),a=1.-smoothstep(uWd*.5-.1,uWd*.5+.6,d);float g=uPh<0.?1.:.42+1.1*exp(-fract(uPh-vT)*7.);o=vec4(uCo*g,min(g,1.))*a*uA;}'],
/* ---- v2 · the fingertip: fine gold ridges around one light. Drawn in the plane of the picture ---- */
ridge:[VQ,HEAD+'in vec2 vN;precision highp sampler3D;uniform sampler3D uN;uniform vec2 uCp;uniform float uSz,uGr2,uA,uTi,uPp,uWk;out vec4 o;float tn(vec3 p){return textureLod(uN,p,0.).r;}\n'+
'void main(){vec2 p=(vN-uCp)*vec2(1.77778/uWk,1.)/uSz;p=mat2(.966,.259,-.259,.966)*p;vec2 q=p;float r0=length(p);q+=vec2(.050*sin(p.y*3.1+.6)+.022*sin(p.y*6.3+p.x*2.1),.040*sin(p.x*3.4+1.1)+.020*sin(p.x*5.7-p.y*2.3))*smoothstep(.05,.55,r0);'+
'float sy=q.y>0.?.94:.94-.42*smoothstep(0.,1.15,-q.y);float d=length(vec2(q.x*1.18,q.y*sy));'+
'float N=17.,an=atan(q.y,q.x)/6.283185*(1.-smoothstep(.30,.42,d))+0.,ph=d*N+an;float w=max(fwidth(d)*N,.004);float f=abs(fract(ph)-.5),l=1.-smoothstep(w*.55,w*1.35,f);if(d<.02)l=0.;'+
'float id=floor(ph),g=sin(q.x*5.1+id*2.4)+sin(q.y*4.3-id*1.7)+sin((q.x+q.y)*3.3+id*.9);float cut=smoothstep(-1.75,-1.45,g);float env=(1.-smoothstep(.80,1.0,d))*smoothstep(.05,.12,d)*(1.-smoothstep(.50,1.20,-p.y));float shown=1.-smoothstep(uGr2-.16,uGr2,d);'+
'float wv=fract(uTi*.14)*1.6-.2;float b=.20+.85*exp(-pow((d-wv)/.15,2.))+.40*exp(-d*d*9.);o=vec4(vec3(.98,.66,.24)*l*cut*env*shown*b*uA,0.);}'],
/* dust of a small galaxy, wound in towards the light */
wind:[HEAD+CAMU+A3+PT+'uniform float uA;void main(){float f=fract(a.x+uT*(.014+.012*a.y)),q=1.-f,rr=5.6*pow(q,1.35)+.02;float arm=floor(a.z*2.)*3.14159,sp=(b.x+b.y+b.z-1.5);float an=arm-log(rr+.12)*1.9+sp*(.55+.5*q)+uT*.05;vec3 P=vec3(cos(an)*rr,(b.w-.5)*.22*rr*.5,sin(an)*rr);'+
'float s=b.y;emit(P,.0062+.007*pow(s,12.),mix(vec3(1.,.74,.38),vec3(.80,.88,1.),smoothstep(.5,4.,rr)*a.w),uA*smoothstep(0.,.25,f)*(1.-smoothstep(.93,1.,f))*(.16+.9*pow(s,6.)));}',PF],
ln2:[HEAD+'uniform vec4 uQ;uniform float uWk;uniform vec2 uWS;out float vS;void main(){vec2 d=normalize(uQ.zw-uQ.xy+vec2(1e-5)),n=vec2(-d.y,d.x);vec2 p=(gl_VertexID>>1)==0?uQ.xy:uQ.zw;vS=float(gl_VertexID&1)*2.-1.;p+=n*vS*uWS.y;gl_Position=vec4((p.x/960.-1.)*uWk,1.-p.y/540.,0,1);}',HEAD+'in float vS;uniform vec2 uWS;uniform vec4 uC;out vec4 o;void main(){float d=abs(vS)*uWS.y,a=1.-smoothstep(uWS.x*.5,uWS.y,d);o=vec4(uC.rgb,1.)*a*uC.a;}'],
/* ---- the five line kinds. uPt = control points of a smooth curve ---- */
line:[HEAD+CAMU+'uniform vec3 uPt[12];uniform int uNp,uKind,uCt;uniform float uG,uW;out float vA;\n'+
'vec3 cr(float u){float x=clamp(u,0.,.9999)*float(uNp-1);int i=int(x);float t=x-float(i);vec3 p1=uPt[i],p2=uPt[i+1],p0=i>0?uPt[i-1]:p1*2.-p2,p3=i+2<uNp?uPt[i+2]:p2*2.-p1;return .5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t);}\n'+
'void main(){int id=gl_VertexID;float n=float(uCt),u=float(id)/n,s=.020,al=1.;vec3 of=vec3(0);'+
'if(uKind==1){u=fract(float(id)/n+uT*.045);s=.030;al=smoothstep(0.,.06,u)*(1.-smoothstep(.94,1.,u)*step(.99,uG));}'+
'if(uKind==4){int h=uCt/2;u=float(id%h)/float(h);s=.013;}'+
'vec3 P=cr(u*uG),T=cr(min(u*uG+.004,1.))-cr(max(u*uG-.004,0.));vec3 pr=normalize(cross(T,uF)+vec3(1e-5));'+
'if(uKind==0){s=.034;float h=(u-.90)/.10;if(h>0.){float wd=.135*(1.-h);P+=pr*(fract(float(id)*.61803)*2.-1.)*wd*uW;s=.022;}al=smoothstep(0.,.12,u);}'+
'if(uKind==2){float p=pow(.5+.5*sin(u*20.-uT*4.2),6.);s=.013+.026*p;al=.45+.55*p;}'+
'if(uKind==3){al=step(fract(u*17.-uT*.25),.55);s=.013;}'+
'if(uKind==4)P+=pr*(id<uCt/2?-.028:.028)*uW;'+
'gl_Position=proj(P);float w=gl_Position.w;float z=s*uW*uPx/max(w,.01)*(uKind==1?2.6:1.);gl_PointSize=clamp(z,uKind==1?6.:2.2,120.);vA=al;if(w<.05||al<.01||uG<.004){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;}}',
HEAD+'in float vA;uniform vec3 uCo;uniform float uA;uniform int uKind;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a;if(uKind==1){a=1.-smoothstep(.24,.40,r);float g=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r));o=vec4(uCo*(a*1.15+g*.55),a)*vA*uA;return;}a=(1.-smoothstep(.62,1.,r))*vA*uA;o=vec4(uCo*a,a);}'],
/* ---- screen-space pieces ---- */
spr:[HEAD+'uniform vec4 uQ;uniform float uWk;out vec2 vP;void main(){vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 p=uQ.xy+vP*uQ.zw;gl_Position=vec4((p.x/960.-1.)*uWk,1.-p.y/540.,0,1);}',
HEAD+'in vec2 vP;uniform vec4 uC;uniform int uKi;uniform float uTw;out vec4 o;void main(){float r=length(vP),a;if(uKi==0)a=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r));else if(uKi==1)a=smoothstep(.62,.72,r)*(1.-smoothstep(.86,.98,r))+(1.-smoothstep(.20,.34,r));else if(uKi==2)a=1.;else if(uKi==5)a=exp(-r*r*2.4)*(1.-smoothstep(.60,1.,r));else if(uKi==4){vec2 q=max(abs(vP)-vec2(.45,.12),0.)/vec2(.55,.88);a=exp(-dot(q,q)*5.)*(1.-smoothstep(.6,1.,length(q)));}'+
'else{vec2 q=abs(vP);float g=exp(-r*r*60.)*1.6+.30*exp(-r*r*11.);g+=(exp(-q.y*70.)*exp(-q.x*5.)+exp(-q.x*70.)*exp(-q.y*5.))*uTw;a=g*(1.-smoothstep(.75,1.,r));}o=vec4(uC.rgb*a,a)*uC.a;if(uKi==0||uKi==3)o.a=0.;}'],
text:[HEAD+'uniform vec4 uQ;uniform float uWk;out vec2 vU;void main(){vU=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=uQ.xy+vU*uQ.zw;gl_Position=vec4((p.x/960.-1.)*uWk,1.-p.y/540.,0,1);}',HEAD+'in vec2 vU;uniform sampler2D uX;uniform float uA;out vec4 o;void main(){o=texture(uX,vU)*uA;}'],
bright:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX,uY;uniform vec2 uD;uniform float uTh,uMx;out vec4 o;vec3 f(sampler2D s,vec2 u){return min((texture(s,u+uD).rgb+texture(s,u-uD).rgb+texture(s,u+vec2(uD.x,-uD.y)).rgb+texture(s,u-vec2(uD.x,-uD.y)).rgb)*.25,vec3(14));}\n'+
'void main(){vec2 u=vN*.5+.5;vec3 c=f(uX,u);if(uMx>0.)c=mix(c,f(uY,u),uMx);float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(uTh,uTh+.8,l),1);}'],
blur:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX;uniform vec2 uD;out vec4 o;void main(){vec2 u=vN*.5+.5;vec3 c=texture(uX,u).rgb*.227;c+=(texture(uX,u+uD*1.385).rgb+texture(uX,u-uD*1.385).rgb)*.316;c+=(texture(uX,u+uD*3.231).rgb+texture(uX,u-uD*3.231).rgb)*.0703;o=vec4(c,1);}'],
post:[VQ,HEAD+'in vec2 vN;uniform sampler2D uX,uY,uB1,uB2,uB3;uniform float uMx,uExp,uCap,uEnd,uSeed,uFlash,uTop,uGr;uniform vec3 uFc;out vec4 o;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n'+
'vec3 aces(vec3 x){x*=.80;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}\n'+
'void main(){vec2 u=vN*.5+.5;vec3 c=texture(uX,u).rgb;if(uMx>0.)c=mix(c,texture(uY,u).rgb,uMx);c+=texture(uB1,u).rgb*.20+texture(uB2,u).rgb*.17+texture(uB3,u).rgb*.13;c+=uFc*uFlash;c*=uExp;'+
'float v=dot(vN*vec2(.80,.92),vN*vec2(.80,.92));c*=1.-.40*smoothstep(.25,1.25,v);c*=1.-uCap*.66*smoothstep(.30,.02,u.y);c*=1.-uTop*.50*smoothstep(.55,1.25,u.x*.62+u.y*.80);c*=1.-uEnd*.70*exp(-vN.y*vN.y*7.-vN.x*vN.x*1.2);'+
'c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.06);c+=(h(gl_FragCoord.xy+uSeed)-.5)*mix(.026,.012,l)*uGr+(h(gl_FragCoord.yx+7.)-.5)*.0036;o=vec4(c,1);}']
};
SH.fog[1]=SH.fog[1].replace('uCmbZ()','1.');SH.star[1]=SH.star[1].replace('uPxH()','uPxY');

/* ============================================================
   3 · SETS   (what a beat's "set" and "state" may contain; every state is a plain number)
   ============================================================ */
var DEF={
 blood:{iron:1,atom:0,ax:0,ay:0,az:-2.2,flash:0},
 cosmos:{dens:1,fog:0,heat:0,cmb:0,scale:1,web:0,nuc:0,hot:0,bright:1,ignite:0,flow:0,flash:0},
 star:{r:1,temp:6,gain:1.6,corona:1,active:.4,cut:0,layers:1,lit:-9,core:1,shock:0,sun:0,sunx:-2,orbits:0,mw:.7,cloud:0,flash:0,grow:0},
 nova:{blast:1,hot:0,r0:1.5,star:0,temp:20,jet:0,rem:0,seed:0,mw:.8,flash:0,kilo:0},
 merger:{u:0,amp:1,sheet:1,flash:0,mw:.7},
 cloud:{collapse:0,light:0,den:1,r:3.2,mw:.9,tone:0,stars:0,flash:0},
 disk:{form:1,gas:1,gap:0,sun:1,planets:0,mw:.8,flash:0},
 planet:{magma:0,sea:0,clouds:0,moon:0,imp:-1,mw:.8,sunyaw:40,sunpitch:18,flash:0},
 sea:{dna:0,grow:1,life:0,deep:0,flash:0},
 body:{gather:1,scatter:0,H:1,He:0,C:1,N:1,O:1,Si:0,Ca:1,P:1,Fe:1,Au:1,all:1,mw:1,web:0,webdens:1,home:0,sx:-1.6,sy:.3,sz:-2.5,flash:0},
 skull:{morph:0,bright:1,mw:.4,flash:0},
 rproc:{u:0,flux:1,mw:.5,flash:0},
 table:{rise:1,bb:0,cno:0,sn:0,rp:0,mw:.7,flash:0},
 spark:{glow:1,ridge:1,flow:1,mw:1,flash:0},
 galaxy:{form:1,bright:1,gas:1,mw:.25,flash:0},
 nebula:{r:1.8,den:1,wd:1,wdtemp:30,bip:.55,cool:0,mw:.9,flash:0}
};

/* ============================================================
   4 · BOOT
   ============================================================ */
function boot(tl){
tl=applyCut(tl,QS.get('cut'));compileTimeline(tl);
var gl=cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
if(!gl)throw new Error('WebGL2 is not available');
var fl=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');if(!fl)throw new Error('float colour targets are not available');
gl.getExtension('OES_texture_float_linear');
var IF=gl.RGBA16F,PIXT=gl.HALF_FLOAT,cur=null,PR={};
function comp(ty,src,n){var s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('shader '+n+': '+gl.getShaderInfoLog(s));return s;}
function prog(n){var p=gl.createProgram();gl.attachShader(p,comp(gl.VERTEX_SHADER,SH[n][0],n+'.vs'));gl.attachShader(p,comp(gl.FRAGMENT_SHADER,SH[n][1],n+'.fs'));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link '+n+': '+gl.getProgramInfoLog(p));
  var u={},c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<c;i++){var a=gl.getActiveUniform(p,i),m=a.name.replace('[0]','');u[m]=[gl.getUniformLocation(p,a.name),a.type,a.size];}return{p:p,u:u};}
function use(n){cur=PR[n]||(PR[n]=prog(n));gl.useProgram(cur.p);if(cur.u.uWk)gl.uniform1f(cur.u.uWk[0],WK);}
function set(n,v){var u=cur.u[n];if(!u)return;switch(u[1]){case gl.FLOAT:if(u[2]>1)gl.uniform1fv(u[0],v);else gl.uniform1f(u[0],v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u[0],v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u[0],v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u[0],v);break;case gl.INT:gl.uniform1i(u[0],v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(u[0],false,v);break;}}
function sets(o){Object.keys(o).forEach(function(k){set(k,o[k]);});}
function tex(n,t,i,tg){var u=cur.u[n];if(!u)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(tg||gl.TEXTURE_2D,t);gl.uniform1i(u[0],i);}
var emptyVAO=gl.createVertexArray();
function quad(){gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);}
function strip(){gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function vbo(d){var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b;}
function attr(l,n,st,of,dv){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,of);gl.vertexAttribDivisor(l,dv||0);}
function vao(f){var v=gl.createVertexArray();gl.bindVertexArray(v);f();gl.bindVertexArray(null);return v;}
function mkTex(w,h){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,IF,w,h,0,gl.RGBA,PIXT,null);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1]);});return t;}
function target(w,h){w=Math.round(w);h=Math.round(h);var t=mkTex(w,h),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t:t,f:f,w:w,h:h};}
/* each picture of a crossfade gets its own multisample buffer: sharing one loses the first picture on some drivers */
function msaa(){var sm=gl.getInternalformatParameter(gl.RENDERBUFFER,IF,gl.SAMPLES),n=Math.min(4,sm&&sm.length?sm[0]:0),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  [[gl.COLOR_ATTACHMENT0,IF],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]].forEach(function(e){var r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,e[1],PW,PH);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,e[0],gl.RENDERBUFFER,r);});
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('framebuffer incomplete');return f;}
var ms=null;
var A,B,V,bl;
function alloc(){A=target(PW,PH);B=target(PW,PH);A.ms=msaa();B.ms=msaa();V=target(PW/2,PH/2);bl=[4,8,16].map(function(d){return[target(PW/d,PH/d),target(PW/d,PH/d),d];});}
alloc();
gl.disable(gl.DITHER);gl.disable(gl.DEPTH_TEST);

/* ---- tileable noise volume: r = soft clouds, g = finer grain ---- */
var N3=(function(){var S=64,d=new Uint8Array(S*S*S*2),oc=[];[4,8,16,32].forEach(function(p,k){var r=rng(77+k),l=new Float32Array(p*p*p);for(var i=0;i<l.length;i++)l[i]=r();oc.push([p,l]);});
  function vn(o,x,y,z){var p=o[0],l=o[1],s=p/S,X=x*s,Y=y*s,Z=z*s,i=X|0,j=Y|0,k=Z|0,f=X-i,g=Y-j,h=Z-k;f=f*f*(3-2*f);g=g*g*(3-2*g);h=h*h*(3-2*h);var i1=(i+1)%p,j1=(j+1)%p,k1=(k+1)%p;
    function L(a,b,c){return l[(c*p+b)*p+a];}var a=L(i,j,k)+(L(i1,j,k)-L(i,j,k))*f,b=L(i,j1,k)+(L(i1,j1,k)-L(i,j1,k))*f,c=L(i,j,k1)+(L(i1,j,k1)-L(i,j,k1))*f,e=L(i,j1,k1)+(L(i1,j1,k1)-L(i,j1,k1))*f;a+=(b-a)*g;c+=(e-c)*g;return a+(c-a)*h;}
  var n=0,ct=function(v){return clamp((v-.5)*1.45+.5,0,1)*255;};for(var z=0;z<S;z++)for(var y=0;y<S;y++)for(var x=0;x<S;x++){var a=vn(oc[0],x,y,z),b=vn(oc[1],x,y,z),c=vn(oc[2],x,y,z),e=vn(oc[3],x,y,z);d[n++]=ct(a*.52+b*.27+c*.14+e*.07);d[n++]=ct(b*.44+c*.33+e*.23);}
  var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RG8,S,S,S,0,gl.RG,gl.UNSIGNED_BYTE,d);[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(function(p){gl.texParameteri(gl.TEXTURE_3D,p,gl.LINEAR);});[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R].forEach(function(p){gl.texParameteri(gl.TEXTURE_3D,p,gl.REPEAT);});return t;})();

/* ---- particle seeds ---- */
var NP=90000,R0=rng(1),ab=new Float32Array(NP*8);for(var i=0;i<ab.length;i++)ab[i]=R0();var abB=vbo(ab);
function cloudVAO(c){return vao(function(){gl.bindBuffer(gl.ARRAY_BUFFER,abB);attr(0,4,32,0);attr(1,4,32,16);if(c){vbo(c);attr(2,4,16,0);}});}
var rndVAO=cloudVAO(null);
/* structure formation: Zel'dovich displacement of a uniform periodic box (this is what makes real filaments) */
var webVAO=(function(){var r=rng(9),M=[],n=56,c=new Float32Array(NP*4),i,j;while(M.length<n){var k=[Math.round(r()*10-5),Math.round(r()*10-5),Math.round(r()*10-5)],l=Math.hypot(k[0],k[1],k[2]);if(l<1.4||l>5.4)continue;M.push([k[0],k[1],k[2],l,Math.pow(l,-1.15)*(.5+r()),r()*6.28318]);}
  var mx=0;for(i=0;i<NP;i++){var x=ab[i*8],y=ab[i*8+1],z=ab[i*8+2],px=0,py=0,pz=0,dv=0;for(j=0;j<n;j++){var m=M[j],ph=6.28318*(m[0]*x+m[1]*y+m[2]*z)+m[5],s=Math.sin(ph)*m[4]/m[3];px+=m[0]/m[3]*s;py+=m[1]/m[3]*s;pz+=m[2]/m[3]*s;dv+=Math.cos(ph)*m[4];}
    c[i*4]=px;c[i*4+1]=py;c[i*4+2]=pz;c[i*4+3]=-dv;mx+=px*px+py*py+pz*pz;}
  var g=.074/Math.sqrt(mx/NP),v=0;for(i=0;i<NP;i++)v+=c[i*4+3]*c[i*4+3];v=Math.sqrt(v/NP);for(i=0;i<NP;i++){c[i*4]*=g;c[i*4+1]*=g;c[i*4+2]*=g;c[i*4+3]=clamp(.42+c[i*4+3]/v*.24,0,1);}return cloudVAO(c);})();
/* sky stars */
var skyN=26000,skyVAO=(function(){var r=rng(5),a=new Float32Array(skyN*4),b=new Float32Array(skyN*4),M=norm([.50,.84,.06]);for(var i=0;i<skyN;i++){var bd=i>8000,z=r()*2-1,an=r()*6.28318,q=Math.sqrt(1-z*z),d=[q*Math.cos(an),z,q*Math.sin(an)];if(bd){var k=dot(d,M),w=(r()+r()+r()-1.5)*.36;d=norm(add(d,M,w-k));}
  a.set([d[0],d[1],d[2],r()],i*4);b.set([r(),r(),r(),bd?1:0],i*4);}return vao(function(){vbo(a);attr(0,4,0,0);vbo(b);attr(1,4,0,0);});})();
/* a nobody: a standing figure built from capsules, filled with points in the true mass shares of the elements */
var bodyN=60000,bodyVAO=(function(){var r=rng(21),P=[],c=new Float32Array(bodyN*4);
  function cap(a,b,r0,r1,f){P.push([a,b,r0,r1,f||1]);}
  cap([0,.80,.01],[0,.885,.0],.080,.092,.96);cap([0,.735,.035],[0,.79,.03],.052,.068,.9);cap([0,.60,-.01],[0,.72,-.005],.050,.047);
  cap([-.115,.555,-.01],[.115,.555,-.01],.066,.066,.95);cap([0,.33,0],[0,.52,0],.128,.142,.66);cap([-.055,.42,.01],[.055,.42,.01],.105,.105,.85);cap([0,.12,0],[0,.32,0],.128,.122,.70);cap([-.055,.045,-.005],[.055,.045,-.005],.108,.108,.86);
  [-1,1].forEach(function(s){cap([s*.185,.545,-.01],[s*.275,.27,-.015],.056,.043);cap([s*.275,.27,-.015],[s*.335,.02,.025],.042,.030);cap([s*.340,.0,.03],[s*.360,-.085,.045],.030,.022,.7);cap([s*.330,-.01,.045],[s*.318,-.05,.065],.013,.011);
    cap([s*.085,-.01,0],[s*.105,-.42,.01],.092,.058);cap([s*.105,-.42,.01],[s*.115,-.83,-.015],.056,.034);cap([s*.108,-.62,-.02],[s*.106,-.55,-.02],.050,.052);cap([s*.118,-.885,-.02],[s*.132,-.900,.115],.036,.024);});
  function sd(p,q){var a=q[0],b=q[1],ab_=add(b,a,-1),pa=add(p,a,-1),h=clamp(dot(pa,ab_)/dot(ab_,ab_),0,1),d=add(pa,ab_,-h);return[Math.hypot(d[0],d[1],d[2]/q[4])-mix(q[2],q[3],h),h];}
  function D(p){var m=1;for(var i=0;i<P.length;i++){var e=sd(p,P[i])[0];m=m<e?(e-m<.03?m-Math.pow(.03-(e-m),2)*8:m):(m-e<.03?e-Math.pow(.03-(m-e),2)*8:e);}return m;}
  var cnt=[[4,.65],[2,.185],[0,.095],[3,.032],[6,.015],[7,.010]],plan=[];cnt.forEach(function(e){for(var i=0;i<Math.round(e[1]*bodyN);i++)plan.push(e[0]);});while(plan.length<bodyN-5)plan.push(4);
  var bones=[[1,8],[12,0]],i=0;
  for(;i<bodyN-5;i++){var e=plan[i],p,d,ok=0;if(e===6||e===7){var q=P[Math.floor(r()*P.length)],h=r();p=add(q[0],add(q[1],q[0],-1),h);p=[p[0]+(r()-.5)*.022,p[1]+(r()-.5)*.022,p[2]+(r()-.5)*.022];}
    else while(!ok){p=[(r()-.5)*.86,r()*2-1.0,(r()-.5)*.36];d=D(p);ok=d<0&&(d>-.012||r()<.30);}
    c.set([p[0],p[1],p[2],e],i*4);}
  /* 0.006 % of 60,000 points is four points of iron. One more stands for iodine and gold (symbolic) */
  [[.02,.47,.09,8],[-.09,.10,.08,8],[.10,-.40,.05,8],[-.27,.26,.03,8],[.012,.625,.052,9]].forEach(function(q){c.set(q,i*4);i++;});return cloudVAO(c);})();
/* a skull drawn as points: long braincase, short modern face. uMorph rounds only the braincase */
var skullN=52000,skullVAO=(function(){var r=rng(33),c=new Float32Array(skullN*4),i=0;
  function el(p,o,s){var q=[(p[0]-o[0])/s[0],(p[1]-o[1])/s[1],(p[2]-o[2])/s[2]],k=Math.hypot(q[0],q[1],q[2]);return(k-1)*Math.min(s[0],s[1],s[2]);}
  function sm(a,b,k){var h=clamp(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h);}
  function D(p){var z=Math.abs(p[2]),q=[p[0],p[1],z];var br=sm(el(p,[-.12,.20,0],[.66,.42,.45]),el(p,[.24,.17,0],[.40,.36,.39]),.14);br=sm(br,el(p,[-.34,.02,0],[.34,.28,.37]),.12);
    var f=el(p,[.40,-.16,0],[.24,.32,.27]);f=sm(f,el(p,[.52,-.32,0],[.17,.13,.17]),.08);f=sm(f,el(q,[.44,-.13,.25],[.17,.09,.11]),.07);f=sm(f,el(q,[.16,-.15,.38],[.28,.035,.035]),.03);f=sm(f,el(p,[.54,.055,0],[.13,.06,.31]),.05);
    var j=sm(el(q,[.40,-.53,.13],[.27,.085,.10]),el(q,[.09,-.34,.33],[.085,.25,.035]),.10);j=sm(j,el(p,[.59,-.52,0],[.095,.12,.13]),.06);
    var a=sm(f,br,.09);a=Math.max(a,-el(q,[.62,-.045,.165],[.17,.095,.105]));a=Math.max(a,-el(p,[.66,-.20,0],[.13,.11,.058]));a=Math.max(a,-el(q,[.17,-.30,.24],[.15,.13,.11]));if(Math.abs(p[1]+.425)<.012&&p[0]>.42)a=Math.max(a,.01);return[Math.min(a,j),br<f&&br<j&&p[1]>-.13+.16*p[0]?1:0];}
  while(i<skullN){var p=[r()*2.0-1.0,r()*1.6-.80,r()*1.1-.55],d=D(p);if(Math.abs(d[0])>.06)continue;for(var k=0;k<3;k++){var e=.004,d0=D(p)[0],g=norm([D([p[0]+e,p[1],p[2]])[0]-d0,D([p[0],p[1]+e,p[2]])[0]-d0,D([p[0],p[1],p[2]+e])[0]-d0]);p=add(p,g,-d0);}
    d=D(p);if(Math.abs(d[0])>.006)continue;c.set([p[0],p[1],p[2],d[1]],i*4);i++;}return cloudVAO(c);})();
/* red cells */
var cellN=0,cellVAO,cellI=92,sparkVAO;(function(){var m=[],nr=15,na=44;function v(r,a,s){m.push(r,a,s);}[1,-1].forEach(function(s){for(var i=0;i<nr;i++)for(var j=0;j<na;j++){var r0=Math.sin(i/nr*1.5708),r1=Math.sin((i+1)/nr*1.5708),a0=j/na*6.28318,a1=(j+1)/na*6.28318;v(r0,a0,s);v(r1,a0,s);v(r1,a1,s);v(r0,a0,s);v(r1,a1,s);v(r0,a1,s);}});
  cellN=m.length/3;var r=rng(4),I=[],J=[];for(var k=0;k<cellI;k++){var a=r()*6.283,q=k<8?2.2+r()*1.2:1.15+Math.sqrt(r())*3.3;I.push(Math.cos(a)*q,Math.sin(a)*q,(k+r())/cellI*26,r());J.push(r(),r(),r(),r());}
  var ib=vbo(new Float32Array(I)),jb=vbo(new Float32Array(J));cellVAO=vao(function(){vbo(new Float32Array(m));attr(0,3,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,ib);attr(1,4,0,0,1);gl.bindBuffer(gl.ARRAY_BUFFER,jb);attr(2,4,0,0,1);});})();
/* spheres */
function balls(list){var a=[],b=[];list.forEach(function(e){a.push(e[0][0],e[0][1],e[0][2],e[1]);b.push(e[2][0],e[2][1],e[2][2],e[3]||0);});var v=vao(function(){vbo(new Float32Array(a));attr(0,4,0,0,1);vbo(new Float32Array(b));attr(1,4,0,0,1);});v.n=list.length;return v;}
var DNA=(function(){var L=[],n=46,tw=6.28318/10.5,rise=.332,i,s,k,r=rng(12),CO=[[.95,.66,.30],[.52,.68,.86],[.70,.30,.32],[.82,.80,.74]];
  for(i=-n;i<=n;i++){var y=i*rise,a=i*tw,g=2.35;for(k=0;k<5;k++){var u=(i+k/5),A1=u*tw;[0,g].forEach(function(o,s){L.push([[Math.cos(A1+o),u*rise,Math.sin(A1+o)],.148,s?[.50,.60,.76]:[.80,.74,.62],r()]);});}
    var p=[Math.cos(a),y,Math.sin(a)],q=[Math.cos(a+g),y,Math.sin(a+g)],pr=Math.floor(r()*4),c0=CO[pr],c1=CO[[1,0,3,2][pr]];for(k=1;k<11;k++){var t=k/11;L.push([[mix(p[0],q[0],t),y,mix(p[2],q[2],t)],.088,t<.5?c0:c1,r()]);}}
  return balls(L);})();
var GERM=(function(){var r=rng(35),L=[],i,k;for(i=0;i<34;i++){var o=[(r()-.5)*7,(r()-.5)*3.6,(r()-.5)*5],d=norm([r()-.5,(r()-.5)*.6,r()-.5]),n=3+Math.floor(r()*9),s=.07+r()*.05,w=norm([r()-.5,r()-.5,r()-.5]);for(k=0;k<n;k++)L.push([add(add(o,d,k*s*1.45),w,Math.sin(k*.7+i)*s*.7),s,[.24,.72,.58],r()]);}return balls(L);})();
function rotM(x,y,z){var a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);return[c*e,a*f+b*d*e,b*f-a*d*e,-c*f,a*e-b*d*f,b*e+a*d*f,d,-b*c,a*c];}

/* ============================================================
   5 · CAMERA AND SET DRAWING
   ============================================================ */
var TANY=Math.tan(16*RAD),TANX=TANY*W/H,NOW=0;
/* 16:9 보다 넓은 화면: 구도와 글자 자리(1920x1080 기준)는 그대로 두고 양옆을 더 그린다. WK = 1920 / 실제 그림 폭(1080 기준) */
function view(s,t){var c=camAt(s.keys,t),y=(c[4]+.35*Math.sin(t*.47))*RAD,p=(c[5]+.25*Math.sin(t*.39+1))*RAD,ro=c[6]*RAD,d=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],E=add([c[0],c[1],c[2]],d,c[3]),F=[-d[0],-d[1],-d[2]],R=norm(cross(F,[0,1,0])),U=cross(R,F);
  var R2=add([R[0]*Math.cos(ro),R[1]*Math.cos(ro),R[2]*Math.cos(ro)],U,Math.sin(ro)),U2=cross(R2,F);return{E:E,R:R2,U:U2,F:F,d:c[3],sh:[c[7],c[8]]};}
function project(v,P){var d=add(P,v.E,-1),w=dot(d,v.F);return[((dot(d,v.R)/w/TANX+v.sh[0])*.5+.5)*W,(.5-(dot(d,v.U)/w/TANY+v.sh[1])*.5)*H,w];}
function camU(v){sets({uE:v.E,uR:v.R,uU:v.U,uF:v.F,uTan:[TANX/WK,TANY],uSh:[v.sh[0]*WK,v.sh[1]],uT:NOW,uPx:PH/TANY*.5*2,uPxY:PH});tex('uN',N3,7,gl.TEXTURE_3D);}
function on(n,v,o){use(n);camU(v);if(o)sets(o);}
function add_(){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}
function over(){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}
function flat(){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);}
function pts(V,n){gl.bindVertexArray(V);gl.drawArrays(gl.POINTS,0,n);}
function sky(v,mw,star,tint,amb){flat();gl.disable(gl.BLEND);on('sky',v,{uMW:mw,uTint:tint||[0,0,0],uAmb:amb||0});quad();add_();on('stars',v,{uStar:star==null?1:star,uMW:mw});pts(skyVAO,skyN);}
var MAIN=null;
function gas(v,o,a){ /* draws at half size into V, then lays it over the main picture */
  if(a<.004)return;gl.bindFramebuffer(gl.FRAMEBUFFER,V.f);gl.viewport(0,0,V.w,V.h);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);on('gas',v,Object.assign({uKind:0,uSteps:Math.round(30*QL),uC:[0,0,0],uRad:1.5,uDen:1,uBip:0,uSeed:.3,uInner:0,uThin:0,uLight:0,uFlat:0,uA0:[.1,.5,.6],uA1:[.9,.2,.1],uA2:[1,.7,.4]},o));quad();
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.viewport(0,0,PW,PH);flat();use('gasput');tex('uX',V.t,0);sets({uA:a,uD:[.75/V.w,.75/V.h]});quad();}
function star(v,o){over();on('star',v,Object.assign({uC:[0,0,0],uRad:1,uTemp:6,uGain:1.6,uCor:1,uAct:.4,uCut:0,uLay:1,uLit:-9,uCore:1,uShock:0,uOne:1,uSpin:NOW*.03,uTintS:[1,1,1]},o));quad();}
function planet(v,o){over();on('planet',v,Object.assign({uKind:0,uC:[0,0,0],uSun:[0,0,1],uRad:1,uMag:0,uSea:0,uCld:0,uSpin:NOW*.03,uHit:[9,9,9],uHitK:0},o));quad();}
function ballset(v,B,o){on('ball',v,Object.assign({uM:[1,0,0,0,1,0,0,0,1],uO:[0,0,0],uS:1,uA:1,uGrow:1,uFogD:99,uFogC:[0,0,0],uGel:0},o));gl.bindVertexArray(B);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,B.n);}
function glint(v,P,r,c,a,tw){var s=project(v,P);if(s[2]<.05)return;flat();gl.blendFunc(gl.ONE,gl.ONE);use('spr');sets({uQ:[s[0],s[1],r,r],uC:[c[0],c[1],c[2],a],uKi:3,uTw:tw==null?1:tw});strip();}
var atom;

var DRAW={
blood:function(v,S){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);on('vessel',v,{uA:1});quad();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);on('cell',v,{uA:1});gl.bindVertexArray(cellVAO);gl.drawArraysInstanced(gl.TRIANGLES,0,cellN,cellI);
  if(S.iron>0){add_();gl.disable(gl.DEPTH_TEST);on('spark',v,{uA:S.iron*.8});gl.bindVertexArray(cellVAO);gl.disableVertexAttribArray(0);gl.drawArraysInstanced(gl.POINTS,0,7,cellI);gl.enableVertexAttribArray(0);}
  if(S.atom>0){var P=[S.ax,S.ay,S.az];gl.clear(gl.DEPTH_BUFFER_BIT);atom(v,P,.42*S.atom,Math.min(1,S.atom*3));glint(v,P,430*S.atom,[1,.74,.40],S.iron*.22,.8+.2*Math.sin(NOW*9));}},
cosmos:function(v,S){var o=[NOW*.0040+S.flow,NOW*.0016,-NOW*.0060-S.flow*.6];sky(v,0,0,[.010,.012,.030],1);flat();on('fog',v,{uFog:S.fog,uCmb:S.cmb,uHeat:S.heat,uOff:o});quad();
  add_();if(S.bright>0){on('cosmos',v,{uWeb:S.web,uScale:S.scale,uBright:S.bright,uHot:S.hot,uIgn:S.ignite,uNuc:S.nuc,uOff:o});pts(webVAO,Math.round(NP*clamp(S.dens,0,1)));}},
star:function(v,S){sky(v,S.mw,1);if(S.cloud>.003)gas(v,{uKind:1,uRad:4.6,uDen:1.1,uLight:.10,uA0:[.05,.045,.09],uA1:[.10,.09,.20],uA2:[.55,.62,1.]},S.cloud);
  if(S.orbits>0)[[.62,[.75,.68,.60]],[1.05,[.95,.80,.52]],[1.62,[.45,.70,1]]].forEach(function(e,i){var al=S.orbits*ss(e[0]*.96,e[0]*1.10,e[0]*1.06/Math.max(S.r,.01)*e[0]);al=S.r>e[0]?0:S.orbits;add_();on('ring',v,{uRr:e[0],uA:al*.55,uCo:e[1]});gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.POINTS,0,1400);
    var an=NOW*.55*Math.pow(e[0],-1.5)+[.6,2.3,5.2][i],P=[Math.cos(an)*e[0],0,Math.sin(an)*e[0]];if(al>0)planet(v,{uKind:i===2?0:1,uC:P,uRad:[.030,.045,.050][i],uSun:norm([-P[0],0,-P[2]]),uSea:i===2?1:0,uCld:i===2?.7:0});});
  star(v,{uRad:S.r,uTemp:S.temp,uGain:S.gain,uCor:S.corona,uAct:S.active,uCut:S.cut,uLay:S.layers,uLit:S.lit,uCore:S.core,uShock:S.shock,uTintS:(function(k){return[mix(1,1.05,k),mix(1,.50,k),mix(1,.22,k)];})(1-ss(2.7,5.2,S.temp))});
  if(S.sun>0)star(v,{uC:[S.sunx,-.62,.5],uRad:.075,uTemp:4.9,uGain:1.5,uCor:.7,uOne:S.sun});},
nova:function(v,S){var R=S.r0*Math.pow(Math.max(S.blast,1e-4),.55),h=Math.pow(1-S.blast,3);sky(v,S.mw,1);var k=S.kilo;
  if(S.blast>.002){gas(v,{uRad:R,uDen:mix(1.5,k?.50:.42,Math.pow(S.blast,.6)),uSeed:.31+S.seed,uInner:.05+1.2*h,uThin:S.blast,uA0:k?[.08+.8*h,.20+.8*h,.85+.3*h]:[.03+1.1*h,.42+.4*h,.62+.2*h],uA1:k?[1.25,.10,.05]:[1.05,.11+.5*h,.05+.3*h],uA2:k?[1.3,.50,.18]:[1.35,.62,.24]},1);
    add_();on('ejecta',v,{uRad:R*1.12,uA:.75*ss(0,.03,S.blast)*mix(1,.55,S.blast),uJet:S.jet,uSeed:.31+S.seed,uTin:k?[1.2,.72,.8]:[1,1,1]});pts(rndVAO,60000);}
  if(S.star>0)star(v,{uRad:.5*S.star,uTemp:S.temp,uGain:2.2,uCor:1.2});
  if(S.hot>0)glint(v,[0,0,0],900,[1,.92,.84],S.hot*S.hot*S.hot,1);if(S.rem>0)glint(v,[0,0,0],110,[.66,.82,1],S.rem*(.8+.2*Math.sin(NOW*21)),.8);},
merger:function(v,S){sky(v,S.mw,1);add_();if(S.sheet>0){on('sheet',v,{uA:S.sheet,uIn:S.u,uAmp:S.amp,uK:46});gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.POINTS,0,2*64*460);}
  var th=46*(1-Math.pow(1-Math.min(S.u,.9995),.625)),q=.92*Math.pow(1-Math.min(S.u,.9995),.25)+.02,a=1-ss(.965,1,S.u);if(a>0)[0,Math.PI].forEach(function(o){var P=[Math.cos(th+o)*q,0,Math.sin(th+o)*q];star(v,{uC:P,uRad:.165,uTemp:26,uGain:2.1,uCor:.85,uAct:0,uOne:a});});},
cloud:function(v,S){sky(v,S.mw,1);var t=S.tone,m=function(a,b){return[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];};
  gas(v,{uKind:1,uRad:S.r*mix(1,.72,S.collapse),uDen:1.5*S.den*mix(1,1.5,S.collapse),uSeed:.62,uLight:S.light*.16,uFlat:S.collapse,uA0:m([.060,.045,.075],[.16,.060,.030]),uA1:m([.13,.20,.46],[.62,.26,.13]),uA2:m([.62,.78,1.3],[1.5,.85,.42])},1);
  add_();if(S.stars>0)[[1.1,.5,.3],[-.8,-.3,.6],[.2,.9,-.4],[-1.4,.6,-.2],[.6,-.8,.1],[1.7,-.2,-.5]].forEach(function(p,i){glint(v,p,70+26*(i%3),[.80,.88,1],S.stars*ss(i/8,i/8+.3,S.stars),.8);});if(S.light>0)glint(v,[0,0,0],240*S.light,t>.5?[1,.80,.55]:[.70,.82,1],S.light*.9,.7);},
disk:function(v,S){sky(v,S.mw,1);if(S.form<.98)gas(v,{uKind:1,uRad:3.6,uDen:1.5,uSeed:.62,uLight:.16,uFlat:S.form,uA0:[.16,.06,.03],uA1:[.62,.26,.13],uA2:[1.5,.85,.42]},1-ss(.45,1,S.form));
  if(S.sun>0)star(v,{uRad:.24*S.sun,uTemp:5.2,uGain:2.2,uCor:.9});flat();if(S.gas*S.form>.01){gl.enable(gl.DEPTH_TEST);on('plane',v,{uKind:0,uA:S.gas*ss(.35,1,S.form),uGap:S.gap,uSpin:NOW*.34+20,uHeat:S.sun});quad();}
  add_();on('diskp',v,{uA:.34,uForm:S.form,uSpin:NOW*.34+20,uGap:S.gap,uHeat:S.sun});pts(rndVAO,60000);if(S.sun>0){}
  if(S.planets>0)[[.95,.070,0],[1.55,.092,0],[2.35,.185,2],[3.3,.140,1]].forEach(function(e,i){var a=NOW*.34*Math.pow(e[0],-1.5)+[0.7,2.6,5.6,4.2][i],P=[Math.cos(a)*e[0],0,Math.sin(a)*e[0]],k=ss(i*.14,i*.14+.5,S.planets);if(k>0)planet(v,{uKind:1,uC:P,uRad:e[1]*k,uSun:norm([-P[0],0,-P[2]]),uMag:.8,uSpin:NOW*.2+i});});},
planet:function(v,S){var y=S.sunyaw*RAD,p=S.sunpitch*RAD,sn=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)];sky(v,S.mw,1);var hp=norm([.85,.28,.30]),k=S.imp,post=k>=0?clamp(k,0,1):0;
  planet(v,{uSun:sn,uMag:S.magma,uSea:S.sea,uCld:S.clouds,uHit:hp,uHitK:k>=0?Math.exp(-post*4.2):0});
  if(k<0&&k>-1){var d=-k,P=add([hp[0]*1.05,hp[1]*1.05,hp[2]*1.05],norm([.80,.36,.30]),d*4.2);planet(v,{uKind:2,uC:P,uRad:.40,uSun:sn,uSpin:NOW*.1});}
  if(k>=0){add_();on('debris',v,{uK:post,uA:.8});pts(rndVAO,46000);if(k<.35)glint(v,add([0,0,0],hp,1.08),1300*(1-k/.35),[1,.66,.34],1-k/.35,.7);}
  var mo=Math.max(S.moon,ss(.72,1,post));if(mo>0){var a=-.5;planet(v,{uKind:1,uC:[Math.cos(a)*2.75,0,Math.sin(a)*2.75],uRad:.27*mo,uSun:sn,uMag:S.magma*.5,uSpin:.4});}},
sea:function(v,S){gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);on('sea',v,{uA:1,uDeep:S.deep});quad();
  if(S.life>0){add_();ballset(v,GERM,{uM:rotM(.05*Math.sin(NOW*.2),NOW*.03,0),uGel:1,uA:S.life*.95,uFogD:3,uFogC:[.004,.03,.045]});}
  if(S.dna>0){over();ballset(v,DNA,{uM:rotM(0,NOW*.16,0),uO:[0,0,0],uS:.42,uA:1,uGrow:S.grow*S.dna,uFogD:v.d*.93,uFogC:[.006,.034,.050]});}
  add_();on('snow',v,{uA:1});pts(rndVAO,9000);},
body:function(v,S){sky(v,S.mw,1);var h=S.home,P=[S.sx,S.sy,S.sz];
  if(S.web>0){add_();on('cosmos',v,{uWeb:.9,uScale:1,uBright:S.web,uHot:0,uIgn:0,uNuc:.25,uOff:[NOW*.004,0,-NOW*.006]});pts(webVAO,Math.round(NP*S.webdens));}
  if(h>0&&h<=1)star(v,{uC:P,uRad:.95,uTemp:9,uGain:1.7*h,uCor:h,uOne:h});
  if(h>1){var k=clamp(h-1,0,1),kn=h>2?1:0;if(kn)k=clamp(h-2,0,1);gas(v,{uC:P,uRad:1.75,uDen:1.1,uSeed:kn?.77:.31,uThin:.8,uInner:.3,uA0:kn?[.42,.55,1.25]:[.10,.60,.78],uA1:kn?[1.3,.20,.12]:[1.2,.24,.14],uA2:kn?[1.5,.80,.36]:[1.45,.86,.46]},.85*k);glint(v,P,110,[.8,.88,1],k,.7);}
  add_();on('body',v,{uKind:0,uA:.135*S.all,uGather:S.gather,uScat:S.scatter,uBr:[S.H,S.He,S.C,S.N,S.O,S.Si,S.Ca,S.P,S.Fe,S.Au]});pts(bodyVAO,bodyN);},
skull:function(v,S){sky(v,S.mw,.7);add_();on('body',v,{uKind:1,uA:.26*S.bright,uGather:1,uScat:0,uMorph:S.morph,uBr:[1,1,1,1,1,1,1,1,1,1]});pts(skullVAO,skullN);},
galaxy:function(v,S){sky(v,S.mw,.8);flat();on('plane',v,{uKind:1,uA:S.gas*ss(.5,1,S.form),uGap:0,uSpin:NOW*.030,uHeat:1});quad();add_();on('gal',v,{uA:S.bright*.62,uSpin:NOW*.030,uForm:S.form});pts(rndVAO,NP);glint(v,[0,0,0],300,[1,.80,.55],.35*S.bright*S.form,0);},
nebula:function(v,S){sky(v,S.mw,1);if(S.den>0)gas(v,{uRad:S.r,uDen:.55*S.den,uBip:S.bip,uSeed:.47,uInner:.10,uThin:.75,uA0:[.02,.60,.66],uA1:[1.15,.16,.09],uA2:[.55,.95,.80]},1);
  if(S.wd>0){star(v,{uRad:.030*S.wd,uTemp:mix(S.wdtemp,2.6,S.cool),uGain:mix(2.6,.5,S.cool),uCor:.4*(1-S.cool),uAct:0});glint(v,[0,0,0],170*S.wd,mix(0,1,S.cool)>.5?[1,.5,.28]:[.78,.88,1],(1-S.cool*.9)*.9,.8);}}
};
/* type faces: Korean, Latin and numbers use the channel fonts; Japanese and Chinese use the matching Noto subset first */
var LF={ja:'JP','zh-CN':'SC','zh-TW':'TC'}[TL.lang],CJ=LF&&!CLEAN,
    SERIF='"USN Super",'+(CJ?'"USN Serif '+LF+'","Noto Serif CJK '+LF+'","Noto Serif '+LF+'",':'')+'"Hahmlet","USN Symbols","Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Apple Myungjo",Georgia,serif',
    SANS='"USN Super",'+(CJ?'"USN Sans '+LF+'","Noto Sans CJK '+LF+'","Noto Sans '+LF+'",':'')+'"Pretendard","USN Symbols","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
/* ============================================================
   4c · V2 KIT: plasma orbs, hairlines, glass cards, one light. (No faceted mesh is left in this file)
   ============================================================ */
var GOLD=[.98,.62,.17],ICE=[.42,.62,.98],WARM=[1.,.60,.22];
var IBUF=gl.createBuffer(),IARR=new Float32Array(12*400);gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);gl.bufferData(gl.ARRAY_BUFFER,IARR.byteLength,gl.DYNAMIC_DRAW);
var orbVAO=vao(function(){gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);attr(2,4,48,0,1);attr(3,4,48,16,1);attr(4,4,48,32,1);});
/* L = [place, radius, colour, alpha, heat, seed]; drawn from the back to the front so the glass-like bodies overlap correctly */
function orbs(v,L){L.forEach(function(e){e.z=dot(add(e[0],v.E,-1),v.F);});L.sort(function(a,b){return b.z-a.z;});var n=Math.min(L.length,400),k=0;if(!n)return;for(var i=0;i<n;i++){var e=L[i],s=e[5]||0;IARR[k++]=e[0][0];IARR[k++]=e[0][1];IARR[k++]=e[0][2];IARR[k++]=e[1];IARR[k++]=e[2][0];IARR[k++]=e[2][1];IARR[k++]=e[2][2];IARR[k++]=e[3];IARR[k++]=s*.37%1;IARR[k++]=s*.61%1;IARR[k++]=s*.83%1;IARR[k++]=e[4]||0;}
  over();gl.depthMask(false);on('orb',v);gl.bindVertexArray(orbVAO);gl.bindBuffer(gl.ARRAY_BUFFER,IBUF);gl.bufferSubData(gl.ARRAY_BUFFER,0,IARR.subarray(0,n*12));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);}
function hair(v,c,a,b,al,ph,col){if(al<.004)return;over();gl.depthMask(false);on('hair',v,{uA0:c,uA1:a,uA2:b||[0,0,0],uMo:b?0:1,uSc:[PW,PH],uWd:Math.max(1,SC),uCo:col||GOLD,uA:al,uPh:ph==null?-1:ph});gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,b?362:4);}
/* thin orbits around a nucleus */
function orbits(v,P,R,al,n){for(var i=0;i<(n||3);i++){var a=NOW*(.10+.03*i)+i*1.05,t=.42+.62*i,x=[Math.cos(a),Math.sin(a)*Math.cos(t)*.35,Math.sin(a)],y=norm(cross(x,[Math.sin(t),Math.cos(t),.35*Math.cos(t*2.)])),r=R*(1+.17*i);x=norm(x);hair(v,P,[x[0]*r,x[1]*r,x[2]*r],[y[0]*r,y[1]*r,y[2]*r],al*(.75-.13*i),NOW*(.11-.02*i)+i*.37);}}
var CLU={};function cluster(n){if(CLU[n])return CLU[n];var r=rng(200+n),p=[],i,j,k,R=1.02*Math.cbrt(n);for(i=0;i<n;i++)p.push([(r()-.5)*R*1.6,(r()-.5)*R*1.6,(r()-.5)*R*1.6]);var it=n>60?90:160;
  for(k=0;k<it;k++)for(i=0;i<n;i++){if(n>1)p[i]=[p[i][0]*.985,p[i][1]*.985,p[i][2]*.985];else p[i]=[0,0,0];for(j=0;j<n;j++)if(i!==j){var d=add(p[i],p[j],-1),l=Math.hypot(d[0],d[1],d[2])||.01;if(l<1.66)p[i]=add(p[i],d,(1.66-l)/l*.5);}}
  p.sort(function(a,b){return dot(a,a)-dot(b,b);});return CLU[n]=p;}
function turn(p,x,y){var c=Math.cos(y),s=Math.sin(y),q=[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c];c=Math.cos(x);s=Math.sin(x);return[q[0],q[1]*c-q[2]*s,q[1]*s+q[2]*c];}
function nucleus(I,P,Z,N,s,sp,al,heat){var c=cluster(Z+N),r=rng(Z*7+N),left=Z,n=Z+N;c.forEach(function(q,i){var pr=r()<left/(n-i);if(pr)left--;I.push([add(P,turn(q,sp*.6,sp),s),s*.95,pr?WARM:ICE,al*(n>20?.46:.8),heat||0,i+Z]);});}
function anchor(v,x,y,d){var a=((x/W*2-1)-v.sh[0])*TANX*d,b=((1-y/H*2)-v.sh[1])*TANY*d;return add(add(add(v.E,v.F,d),v.R,a),v.U,b);}
function softGlow(v,P,r,c,a){var s=project(v,P);if(s[2]<.05||a<.002)return;flat();gl.blendFunc(gl.ONE,gl.ONE);use('spr');sets({uQ:[s[0],s[1],r,r],uC:[c[0],c[1],c[2],a],uKi:0,uTw:0});strip();}
/* swaps the old glossy iron nucleus in the blood vessel for the same orbs */
atom=function(v,P,s,a){if(a<.004)return;var I=[];nucleus(I,P,26,30,s*.20,NOW*.22,a,.05);gl.clear(gl.DEPTH_BUFFER_BIT);softGlow(v,P,430,[1,.55,.20],.22*a);orbs(v,I);orbits(v,P,s*1.45,a,3);};
var CRY=(function(){var A=[],n=4,i,p=function(i,r,y){var a=(i+.5)/n*6.28318;return[Math.cos(a)*r,y,Math.sin(a)*r];};for(i=0;i<n;i++){A.push([p(i,.5,-.55),p(i,.5,.55)],[p(i,.5,.55),p(i+1,.5,.55)],[p(i,.5,-.55),p(i+1,.5,-.55)],[p(i,.5,.55),[0,1.1,0]],[p(i,.5,-.55),[0,-1.1,0]]);}return A;})();
var PROP={
/* two protons and two neutrons drift together and settle as one nucleus */
fuse:function(v,p,u,e){var P=anchor(v,p.scr[0],p.scr[1],p.d),I=[],s=p.s,go=ss(.02,.52,u),k=p['in'].length,al=e*ss(0,.10,u);p['in'].forEach(function(a,i){var h=cluster(k)[i],an=i/k*6.28318+go*2.2,R=s*7.5*(1-go);var t=turn(h,NOW*.18,NOW*.3),Q=add(add(add(P,v.R,Math.cos(an)*R*1.15),v.U,Math.sin(an)*R*.8),t,s*go);I.push([Q,s*1.12,a[0]?WARM:ICE,al,.18*Math.exp(-Math.pow((u-.52)/.07,2)),i*3+1]);});
  softGlow(v,P,260,[1,.70,.36],al*(.05+.10*go));orbs(v,I);orbits(v,P,s*2.7,al*ss(.46,.70,u),3);},
crystal:function(v,p,u,e){var P=anchor(v,p.scr[0],p.scr[1],p.d),al=e*ss(0,.12,u),s=p.s,tf=function(q){return add(P,turn(q,.22,NOW*.22),s);};softGlow(v,P,210,[1,.62,.25],.13*al);CRY.forEach(function(g){var a=tf(g[0]),b=tf(g[1]);hair(v,a,b,null,al*(.45+.5*(a[2]*v.F[2]+a[0]*v.F[0]<P[2]*v.F[2]+P[0]*v.F[0]?1:0)));});},
card:null};
/* ---- glass cards: flat, drawn over the finished picture, so the type stays razor-sharp ---- */
var WT={H:'1.008',He:'4.0026',C:'12.011',N:'14.007',O:'15.999',Si:'28.085',P:'30.974',Ca:'40.078',Fe:'55.845',I:'126.90',Au:'196.97',U:'238.03'};
var SYMB='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
function c2d(w,h,f){var c=document.createElement('canvas');c.width=Math.ceil(w*SC);c.height=Math.ceil(h*SC);var x=c.getContext('2d');x.scale(c.width/w,c.height/h);f(x);var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1]);});return t;}
var UIX={};function ui_(k,w,h,f){return UIX[k]||(UIX[k]=c2d(w,h,f));}
/* 화면 위 글자(왼쪽 글 · 자막 · 단추)를 비켜 설 자리. player.js 가 window.__SAFE = {l,r,b,i} 로 준다(1920x1080 기준: 왼쪽 글의 오른쪽 끝 · 접기 단추 왼쪽 · 자막 위 · 왼쪽 글의 아래 끝). 없으면 원래 자리 */
function safeTable(w,h,x,y){var S=window.__SAFE;if(!S||(x>=S.l&&x+w<=S.r&&y+h<=S.b))return[x,y,1];var k=Math.min(1,(S.r-S.l)/w,(S.b-y)/h);return[S.l+(S.r-S.l-w*k)/2,y,k];}
function safeCards(L){var S=window.__SAFE,l=1e9,r=-1e9,b=-1e9;if(!S||!L.length)return null;L.forEach(function(p){l=Math.min(l,p.scr[0]-CW/2);r=Math.max(r,p.scr[0]+CW/2);b=Math.max(b,p.scr[1]+CH/2);});if(b<=S.b&&r<=S.r)return null;var k=Math.max(.5,Math.min(1,(S.b-470)/(b-L.reduce(function(m,p){return Math.min(m,p.scr[1]-CH/2);},1e9))));return[S.r-r*k,S.b-b*k,k];}
function img(t,x,y,w,h,a){if(a<.004)return;if(window.__INK)window.__INK.push([x,y,w,h,a]);use('text');tex('uX',t,0);set('uA',a);set('uQ',[x,y,w,h]);strip();}
var GL_=(TL.theme||{}).glass||'#0E1E36',HL_=(TL.theme||{}).hairline||'#F4C95D';
var rgba=function(h,a){return'rgba('+[1,3,5].map(function(i){return parseInt(h.substr(i,2),16);}).join(',')+','+a+')';};
var CW=180,CH=222;
function glass(x,w,h,al){var px=Math.max(1,SC)/SC,i=px/2;x.fillStyle=rgba(GL_,al);x.fillRect(0,0,w,h);var g=x.createLinearGradient(0,0,w*.7,h);g.addColorStop(0,'rgba(190,212,245,.10)');g.addColorStop(.45,'rgba(190,212,245,.015)');g.addColorStop(1,'rgba(190,212,245,0)');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle=HL_;x.lineWidth=px;x.strokeRect(i,i,w-px,h-px);}
function cardTex(el){return ui_('card'+el,CW,CH,function(x){glass(x,CW,CH,.80);x.textBaseline='alphabetic';x.fillStyle=HL_;x.font='600 24px '+SANS;x.fillText(String(SYMB.indexOf(el)+1),18,37);x.textAlign='center';x.fillStyle='#f8f1e2';x.font='500 '+(el.length>1?84:90)+'px '+SANS;x.fillText(el,CW/2,136);x.fillStyle=rgba(HL_,.55);x.fillRect(CW/2-16,163,32,Math.max(1,SC)/SC);x.fillStyle='#b9c3d4';x.font='500 21px '+SANS;x.fillText(WT[el]||'',CW/2,197);});}
function cardsOf(s,t){s.segs.forEach(function(g){var b=g.beat;if(!b||!b.props)return;var a=g.tb||g.t0,u=(t-a)/(g.t1-a);if(u<0||u>1)return;var out=1-ss(1-.45/(g.t1-a),1-.08/(g.t1-a),u);var F=safeCards(b.props.filter(function(p){return p.type==='card';}))||[0,0,1];b.props.forEach(function(p){if(p.type!=='card')return;var X=F[0]+p.scr[0]*F[2],Y=F[1]+p.scr[1]*F[2],w=CW*F[2],h=CH*F[2],k=ss(p.t[0],p.t[0]+.8/(g.t1-a),u),al=k*out;
  if(al>.004){[p.el,String(SYMB.indexOf(p.el)+1),WT[p.el]||''].forEach(LOGW);halo(X,Y,w*.95,h*.85,al*.34);img(cardTex(p.el),Math.round((X-w/2)*SC)/SC,Math.round((Y-h/2+(1-k)*16)*SC)/SC,w,h,al);}});});}
/* the periodic table as one flat sheet of glass; a lit element is a gold hairline, never a coloured block */
var PT=(function(){return SYMB.map(function(s,i){var z=i+1,r,c;if(z===1){r=0;c=0;}else if(z===2){r=0;c=17;}else if(z<11){r=1;c=z<5?z-3:z+7;}else if(z<19){r=2;c=z<13?z-11:z-1;}else if(z<37){r=3;c=z-19;}else if(z<55){r=4;c=z-37;}else if(z<57){r=5;c=z-55;}else if(z<72){r=7.25;c=z-55;}else if(z<87){r=5;c=z-69;}else if(z<89){r=6;c=z-87;}else if(z<104){r=8.25;c=z-87;}else{r=6;c=z-101;}return[c,r];});})(),TX=78,TY=66,T0=[960-18*39,256];
function cell(x,i,X,Y,on){var w=TX-6,h=TY-6,px=Math.max(1,SC)/SC;x.fillStyle=on>1?'rgba(58,50,30,.92)':rgba(GL_,on?.92:.66);x.fillRect(X,Y,w,h);x.strokeStyle=on?rgba(HL_,on>1?1:.62):'rgba(150,172,205,.16)';x.lineWidth=px;x.strokeRect(X+px/2,Y+px/2,w-px,h-px);x.textAlign='left';x.fillStyle=on?rgba(HL_,on>1?1:.8):'rgba(170,188,216,.38)';x.font='500 12px '+SANS;x.fillText(String(i+1),X+7,Y+16);x.textAlign='center';x.fillStyle=on>1?'#ffe9b0':on?'#efe6d2':'rgba(190,204,226,.50)';x.font=(on?'600 ':'500 ')+'27px '+SANS;x.fillText(SYMB[i],X+w/2+2,Y+44);}
function tableUI(S,a){if(a<.004)return;SYMB.forEach(function(s,i){LOGW(s);LOGW(String(i+1));});var w=18*TX,h=9.3*TY,F=safeTable(w,h,T0[0],T0[1]),K=F[2],gx=F[0],gy=F[1],r=ss(0,1,S.rise);halo(gx+w*K/2,gy+h*K/2,900*K,430*K,a*.40);
  img(ui_('ptab',w,h,function(x){SYMB.forEach(function(s,i){cell(x,i,PT[i][0]*TX,PT[i][1]*TY,0);});}),gx,gy+(1-r)*18,w*K,h*K,a*r);
  [['H',S.bb],['He',S.bb],['C',S.cno],['N',S.cno],['O',S.cno],['Ca',S.sn],['Fe',S.sn],['I',ss(0,1,S.rp*1.5)],['Au',ss(0,1,S.rp*1.5-.35)],['U',ss(0,1,S.rp*1.5-.7)]].forEach(function(e,k){var i=SYMB.indexOf(e[0]),q=PT[i],al=a*r*clamp(e[1],0,1),rp=k>6;if(al<.004)return;var X=gx+q[0]*TX*K,Y=gy+q[1]*TY*K+(1-r)*18;if(rp)dotAt(X+36*K,Y+30*K,120*K,[1,.72,.30],al*(.20+.05*Math.sin(NOW*1.3+k)),0);
    img(ui_('cell'+e[0],TX,TY,function(x){cell(x,i,0,0,rp?2:1);}),X,Y,TX*K,TY*K,al);});}
/* ---- lines and call-outs in the plane of the picture ---- */
function hl(x0,y0,x1,y1,a,c){if(a<.004)return;var w=Math.max(1,SC)/SC;use('ln2');sets({uQ:[x0,y0,x1,y1],uWS:[w,w*.5+.75/SC],uC:(c||[.957,.788,.365]).concat([a])});gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
/* r-process: neutrons sink into a growing nucleus along hairlines */
/* round from the first frame to the last: the grains push each other apart inside a round wall that widens by one grain at a time */
var RPN=96,RP0=72,RPS=(function(){var o=[],st={},i,j,k,n,g=Math.PI*(3-Math.sqrt(5)),D=.50;
  function relax(m,R,it){for(k=0;k<it;k++)for(i=0;i<m;i++){var p=o[i],f=[0,0,0];for(j=0;j<m;j++)if(i!==j){var d=[p[0]-o[j][0],p[1]-o[j][1],p[2]-o[j][2]],l=Math.hypot(d[0],d[1],d[2])||.01;if(l<D){var w=(D-l)/l*.18;f[0]+=d[0]*w;f[1]+=d[1]*w;f[2]+=d[2]*w;}}
    p=[p[0]+f[0],p[1]+f[1],p[2]+f[2]];var q=Math.hypot(p[0],p[1],p[2]);if(q>R)p=[p[0]/q*R,p[1]/q*R,p[2]/q*R];o[i]=p;}}
  for(i=0;i<RP0;i++){var y=1-2*((i*.61803+.31)%1),q=Math.sqrt(1-y*y),r=Math.cbrt((i+.5)/RPN);o.push([Math.cos(i*g)*q*r,y*r,Math.sin(i*g)*q*r]);}
  relax(RP0,Math.cbrt(RP0/RPN),260);st[RP0]=o.slice();
  for(n=RP0+1;n<=RPN;n++){var R=Math.cbrt(n/RPN),best=-1,bp=null;for(var a=0;a<240;a++){var yy=1-2*(a+.5)/240,qq=Math.sqrt(1-yy*yy),c=[Math.cos(a*g)*qq*R,yy*R,Math.sin(a*g)*qq*R],mn=9;for(j=0;j<o.length;j++)mn=Math.min(mn,Math.hypot(c[0]-o[j][0],c[1]-o[j][1],c[2]-o[j][2]));if(mn>best){best=mn;bp=c;}}
    o.push(bp);relax(n,R,n===RPN?70:26);st[n]=o.slice();}
  return st;})(),RPR=(function(){var r=rng(404),o=[];for(var i=0;i<150;i++)o.push([r(),r(),r(),r()]);return o;})();
var LK=['war','trade','money','culture','treaty'],LCOL={},HEX=function(h){return[1,3,5].map(function(i){return Math.pow(parseInt(h.substr(i,2),16)/255,2.2);});},UNT=function(t){t=Math.min(t,.95);var a=2.51-2.43*t,b=.03-.59*t,c=-.14*t;return(-b+Math.sqrt(b*b-4*a*c))/(2*a)/.8;};LK.forEach(function(k){LCOL[k]=HEX(((TL.theme||{}).lines||{})[k]||'#ffffff').map(function(x){return x*.52+UNT(x)*.55;});});
var LS=(TL.theme||{}).line_scale||1;
function drawLine(v,L,u,e){if(L.out)e*=1-ss(L.out,L.out+.05,u);var g=ss(L.t[0],L.t[1],u);if(g<.004||e<.01)return;var k=LK.indexOf(L.kind),n=[2600,46,1400,1500,300][k],P=new Float32Array(36);L.pts.forEach(function(p,i){P.set(p,i*3);});over();gl.depthMask(false);on('line',v,{uNp:L.pts.length,uKind:k,uCt:n,uG:g,uW:(L.w||1)*LS,uCo:LCOL[L.kind],uA:e*.9});gl.uniform3fv(cur.u.uPt[0],P);gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.POINTS,0,n);}
function extras(s,v,t){s.segs.forEach(function(g){var b=g.beat;if(!b||(!b.props&&!b.lines))return;var a=g.tb||g.t0,u=(t-a)/(g.t1-a);if(u<0||u>1)return;var out=1-ss(1-.45/(g.t1-a),1-.08/(g.t1-a),u);
  (b.lines||[]).forEach(function(L){drawLine(v,L,u,out);});
  (b.props||[]).forEach(function(p){var f=PROP[p.type],q=(u-p.t[0])/(p.t[1]-p.t[0]);if(f&&q>0)f(v,p,Math.min(q,1),out);});});}
/* 24 neutrons drift in slowly, one after another. At 60 % the ball is complete: it closes with one ring of light and then rests */
DRAW.rproc=function(v,S){var DONE=.60,I=[],i,sp=NOW*.10,s=.205,fin=ss(DONE-.02,DONE+.10,S.u),n=RP0+(RPN-RP0)*clamp((S.u-.02)/(DONE-.02),0,1),RB=1.04,edge=Math.cbrt(n/RPN)*RB+s*.62;
  sky(v,S.mw,.8,[.020,.010,.016],1);softGlow(v,[0,0,0],mix(430,560,fin),[1,.52,.24],.13+.07*fin+.02*Math.sin(NOW*1.6)*fin);
  var n0=Math.min(RPN-1,Math.floor(n)),nf=ss(0,1,n-n0),A=RPS[n0],B=RPS[n0+1];
  for(i=0;i<RPN;i++){var r=RPR[i],h0=i<n0?[0,1,2].map(function(j){return mix(A[i][j],B[i][j],nf);}):RPS[Math.max(i+1,RP0)][i],h=turn(h0,sp*.5,sp),b=i<RP0?-1:.02+(DONE-.02)*(i-RP0+1)/(RPN-RP0),L=.34,k=i<RP0?1:clamp((S.u-b+L)/L,0,1);if(k<=0)continue;h=[h[0]*RB,h[1]*RB,h[2]*RB];
    var pr=i<RP0?(i*7)%15<7:r[1]<.45?ss(b+.02,b+.12,S.u):0,c=[0,1,2].map(function(j){return mix(ICE[j],WARM[j],+pr);}),al=.44,P=h;
    if(k<1){var d=norm(add(norm(h0),[(r[1]-.5)*.7,(r[2]-.5)*.7,(r[3]-.4)*.7],1)),e=k*k*(3-2*k);d=turn(d,sp*.5,sp);P=add(h,d,4.4*(1-e));al=mix(.85,.44,ss(.8,1,k))*ss(0,.25,k);if(k>.10&&k<.97)hair(v,P,add(P,d,.7*(1-e)+.05),null,.28*(1-k)*al*1.6,null,ICE);}
    I.push([P,s*(k<1?.86+.08*k:.94),c,al,i<RP0?0:.35*Math.exp(-Math.pow((S.u-b)/.03,2)),i]);}
  orbs(v,I);
  var w=clamp((S.u-DONE)/.22,0,1);if(w>0&&w<1){var q=edge*(1+.75*(1-Math.pow(1-w,3))),rx=[v.R[0]*q,v.R[1]*q,v.R[2]*q],ry=[v.U[0]*q,v.U[1]*q,v.U[2]*q];hair(v,[0,0,0],rx,ry,.9*(1-w)*ss(0,.08,w));}
  var q1=edge*1.04;hair(v,[0,0,0],[v.R[0]*q1,v.R[1]*q1,v.R[2]*q1],[v.U[0]*q1,v.U[1]*q1,v.U[2]*q1],.16+.50*fin);
  orbits(v,[0,0,0],1.72,.35+.55*fin,3);};
DRAW.table=function(v,S){sky(v,S.mw,.6);};
DRAW.spark=function(v,S){sky(v,S.mw,.75,[.020,.016,.012],.8);var p=[0,0,0],s=project(v,p),pu=.5+.5*Math.sin(NOW*1.9),g=S.glow*(.86+.14*pu);
  if(S.flow>0){add_();on('wind',v,{uA:S.flow*1.1});pts(rndVAO,4200);}
  if(S.ridge>0){flat();gl.blendFunc(gl.ONE,gl.ONE);use('ridge');tex('uN',N3,7,gl.TEXTURE_3D);sets({uCp:[(s[0]/960-1)*WK,1-s[1]/540],uSz:.70*6/s[2],uGr2:S.ridge*1.25,uA:Math.min(1,S.ridge*2)*.80,uTi:NOW,uPp:2*Math.max(1,SC)/PH});quad();}
  softGlow(v,p,760,[1,.58,.22],.075*g);softGlow(v,p,280,[1,.66,.30],.22*g);softGlow(v,p,92,[1,.86,.60],1.1*g);softGlow(v,p,30+4*pu,[1,.98,.92],3.2*g);};
function drawShot(s,t,to){NOW=t+s.seed*3.1+4;var v=view(s,t),S=stateAt(s,t);ms=to.ms;gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.viewport(0,0,PW,PH);gl.depthMask(true);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  DRAW[s.set](v,S);extras(s,v,t);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to.f);gl.blitFramebuffer(0,0,PW,PH,0,0,PW,PH,gl.COLOR_BUFFER_BIT,gl.NEAREST);return{v:v,S:S,s:s};}

/* ============================================================
   6 · TYPE  (drawn once to textures, so it is part of every canvas grab)
   ============================================================ */
var tc2=document.createElement('canvas'),cx=tc2.getContext('2d');
var HG=/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/,CJKX=/[\u3040-\u30ff\u3400-\u9fff]/;
var LOGW=function(s){if(window.__LOG&&window.__LOG.indexOf(s)<0)window.__LOG.push(s);};
function text(str,o){var T=text_(str,o);T.str=str;return T;}
function text_(str,o){
  if(HG.test(str))window.__HANGUL++;if(window.__WORDS.indexOf(str)<0)window.__WORDS.push(str);
  var z=o.size*SC,font=(o.weight||500)+' '+z+'px '+(o.sans?SANS:SERIF),sp=(o.sp||0)*SC,pad=Math.ceil(z*.5+16*SC),ch=Array.from(str);cx.font=font;
  var wd=ch.map(function(c){return(o.tab&&/[0-9]/.test(c)?Math.max.apply(0,[0,1,2,3,4,5,6,7,8,9].map(function(d){return cx.measureText(String(d)).width;})):cx.measureText(c).width)+sp;}),simple=!sp&&!o.tab,w=simple?cx.measureText(str).width:wd.reduce(function(a,b){return a+b;},-sp);
  if(o.max&&w>o.max*SC){if(!o.quiet)warn('text shrunk to fit: "'+str+'"');return text(str,Object.assign({},o,{size:Math.floor(o.size*o.max*SC/w),max:0}));}
  tc2.width=Math.ceil(w)+pad*2;tc2.height=Math.ceil(z*1.35)+pad*2;cx.font=font;cx.textBaseline='alphabetic';cx.fillStyle=o.color;var y=pad+z;
  function put(){if(simple){cx.fillText(str,pad,y);return;}var x=pad;ch.forEach(function(c,i){cx.fillText(c,x+(o.tab&&/[0-9]/.test(c)?(wd[i]-sp-cx.measureText(c).width)/2:0),y);x+=wd[i];});}
  cx.shadowColor='rgba(3,5,12,.92)';cx.shadowBlur=(o.blur||10)*SC;put();put();cx.shadowBlur=4*SC;put();put();cx.shadowColor='transparent';put();
  var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc2);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1]);});
  return{t:t,w:tc2.width/SC,h:tc2.height/SC,pad:pad/SC,tw:w/SC,base:y/SC};}
var TXC=[];function tx(str,o){for(var i=0;i<TXC.length;i++)if(TXC[i].s===str&&TXC[i].o===o){var h=TXC.splice(i,1)[0];TXC.push(h);return h.T;}if(TXC.length>32)gl.deleteTexture(TXC.shift().T.t);var T=text(str,o);TXC.push({s:str,o:o,T:T});return T;}
/* a long sentence breaks into two balanced lines at a natural place */
var WR={};function wrap(str,o){var key=o.size+'|'+str;if(WR[key])return WR[key];cx.font=(o.weight||500)+' '+o.size*SC+'px '+(o.sans?SANS:SERIF);var mw=(o.wrap||1560)*SC,W0=cx.measureText(str).width;if(W0<=mw)return WR[key]=[str];
  var best=null,ch=Array.from(str),lat=/[A-Za-z\uac00-\ud7a3]/.test(str)&&str.indexOf(' ')>0;for(var i=4;i<ch.length-3;i++){var ok=lat?ch[i]===' ':/[，、,：:]/.test(ch[i-1]),soft=!lat&&!ok&&/[はがをにでともの的]/.test(ch[i-1]);if(!ok&&!soft)continue;var a=ch.slice(0,i).join('').trim(),b=ch.slice(i).join('').trim(),d=Math.abs(cx.measureText(a).width-cx.measureText(b).width)-(ch[i-1]==='·'||ch[i+1]==='·'?.12*W0:0)+(ch[i]===' '&&ch[i+1]==='·'?W0:0)+(soft?.18*W0:0)-(/[,:;，、]/.test(ch[i-1])?.10*W0:0);if(!best||d<best[0])best=[d,a,b];}
  return WR[key]=best?[best[1],best[2]]:[str];}
var NOWORDS=QS.get('words')==='0';window.__BOX=[];
function put(T,x,y,al,a){if(a<.004)return;if(window.__INK)window.__INK.push([x-T.tw*al,y-T.base+T.pad*2,T.tw,T.h-T.pad*2,a]);LOGW(T.str);if(NOWORDS){window.__BOX.push([x-T.tw*al,y-T.base+T.pad*2,T.tw,T.h-T.pad*2,a]);return;}use('text');tex('uX',T.t,0);set('uA',a);set('uQ',[x-T.pad-T.tw*al,y-T.base,T.w,T.h]);strip();}
var IV='#f8f1e2',GO='#efc27a',PALE='#cfc6b4';
var ST={credit:{size:34,sans:1,weight:500,color:'#f0e4cc',sp:1.6,blur:16},call:{size:35,sans:1,weight:600,color:'#f4e7c6',blur:16,max:640,quiet:1,sp:.4},cap:{size:50,weight:500,color:IV,blur:20,max:1700},sym:{size:52,sans:1,weight:600,color:'#fff6e4',blur:22,max:1000,sp:.5},lab:{size:33,sans:1,weight:600,color:GO,sp:.6,blur:16,max:880,quiet:1},val:{size:54,weight:600,color:'#fffaf0',blur:24,max:900,quiet:1},val2:{size:44,weight:600,color:'#fffaf0',blur:22,max:760,wrap:700,quiet:1},val3:{size:38,weight:600,color:'#fffaf0',blur:22,max:600,wrap:600,quiet:1},
  note:{size:29,sans:1,weight:600,color:'#e9e4da',blur:14},kick:{size:25,sans:1,weight:600,color:GO,sp:4},title:{size:66,weight:600,color:IV,blur:24,max:1180,quiet:1},range:{size:28,sans:1,weight:500,color:PALE,sp:.8,max:1180,quiet:1},site:{size:26,sans:1,weight:500,color:PALE,sp:2,blur:12},
  big:{size:78,weight:600,color:'#fff8ea',blur:36,max:1680},bigSub:{size:32,sans:1,weight:500,color:'#e8dcc4',sp:1,blur:14},end:{size:132,weight:600,color:'#fff1d6',blur:38,max:1700},endSub:{size:44,weight:500,color:'#f0e4cc',sp:.5,blur:18,max:1500},
  num:{size:62,weight:600,color:IV,blur:16,tab:1,max:640,quiet:1},numc:{size:50,sans:1,weight:600,color:IV,blur:16,tab:1,max:640},unit:{size:31,sans:1,weight:600,color:GO,blur:12},sub:{size:26,sans:1,weight:500,color:PALE,blur:12,tab:1}};
var BRAND=text(L10((TL.meta||{}).brand)||'USANNOTE',{size:20,sans:1,weight:600,color:PALE,sp:6});
function rect(x,y,w,h,c,a){if(a<.004)return;use('spr');sets({uQ:[x+w/2,y+h/2,w/2,h/2],uC:[c[0],c[1],c[2],a],uKi:2,uTw:0});strip();}
function halo(x,y,hw,hh,a){use('spr');sets({uQ:[x,y,hw,hh],uC:[0,0,0,a],uKi:4,uTw:0});strip();}
function vig(x,y,hw,hh,a){use('spr');sets({uQ:[x,y,hw,hh],uC:[0,0,0,a],uKi:5,uTw:0});strip();}
function dotAt(x,y,r,c,a,k){if(a<.004)return;use('spr');sets({uQ:[x,y,r,r],uC:[c[0],c[1],c[2],a],uKi:k||0,uTw:0});strip();}

/* ============================================================
   7 · FRAME  (a pure function of t)
   ============================================================ */
var HK=TL.hook||{dur:0},EN=TL.end||{dur:0},E0=DUR-(EN.dur||0);
function alphaOf(x,t){if(x.kind==='big')return win(t,x.a,x.a+.12,x.b-.22,x.b);return win(t,x.a,x.a+Math.min(.35,(x.b-x.a)*.3),x.b-Math.min(.35,(x.b-x.a)*.3),x.b);}
function shotsAt(t){var i=SHOTS.length-1;while(i>0&&t<SHOTS[i].a)i--;var s=SHOTS[i],n=SHOTS[i+1],m=0;
  /* the next picture arrives so that it is complete when its label and clock appear */
  if(n&&t>n.a-n.xf*.75){m=ss(n.a-n.xf*.75,n.a+n.xf*.25,t);}else if(i>0&&t<s.a+s.xf*.25){n=s;s=SHOTS[i-1];m=ss(n.a-n.xf*.75,n.a+n.xf*.25,t);}else n=null;return[s,n,m];}
function labelBox(v,q,x,clean){var b=q.b,p=Array.isArray(b.pin)?project(v,b.pin):null,at=b.label_at,T=clean?(x.sym?tx(x.sym,ST.sym):null):tx(x.text,ST.lab),VL=!clean&&x.val?[x.val]:[],VO=ST.val,U,w,X,Y,al=0;if(VL.length&&tx(x.val,ST.val).tw>(b.lw||(at&&at.length===3&&!at[2]?Math.min(700,1824-at[0]):700))-1){VO=ST.val2;VL=wrap(x.val,b.lw?ST.val3:ST.val2);if(b.lw)VO=ST.val3;}U=VL.map(function(s){return tx(s,VO);});w=U.reduce(function(m,u){return Math.max(m,u.tw);},T?T.tw:0);
  if(at&&at.length===3){X=at[0];Y=at[1];al=at[2];}else if(p){var d=at||[150,-70];X=p[0]+d[0];Y=p[1]+d[1];al=d[0]<0?1:0;}else{X=110;Y=560;}
  var x0=al?X-w:X;if(x0<96)X+=96-x0;if(x0+w>1824)X-=x0+w-1824;Y=clamp(Y,300,820);return{x:X,y:Y,al:al,p:p,T:T,U:U,VO:VO,w:w};}
function leader(x0,y0,x1,y1,a){var d=Math.hypot(x1-x0,y1-y0);if(d<30)return;var n=Math.round(d/2.4),k0=15/d;for(var i=0;i<=n;i++){var k=k0+(1-k0)*i/n;dotAt(x0+(x1-x0)*k,y0+(y1-y0)*k,2.1,[.98,.88,.66],a*.62,0);}}
var FR=null;
function render(t){scene(t);finish(t,CLEAN);}
function scene(t){
  var sh=shotsAt(t),a=drawShot(sh[0],t,A),b=sh[1]?drawShot(sh[1],t,B):null,m=b?sh[2]:0,end=EN.dur?ss(E0+.1,E0+1.1,t):0,fl=mix(a.S.flash||0,b?b.S.flash||0:0,m),top=m>.5?b:a;
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  bl.forEach(function(e,i){var x=e[0],y=e[1],src=i?bl[i-1][0]:A;gl.viewport(0,0,x.w,x.h);gl.bindFramebuffer(gl.FRAMEBUFFER,x.f);use('bright');tex('uX',src.t,0);tex('uY',B.t,1);sets({uD:[.5/src.w*(i?1:2),.5/src.h*(i?1:2)],uTh:i?-1:.55,uMx:i?0:m});quad();
    use('blur');(i===2?[1,2.4]:[1]).forEach(function(r){gl.bindFramebuffer(gl.FRAMEBUFFER,y.f);tex('uX',x.t,0);set('uD',[r/x.w,0]);quad();gl.bindFramebuffer(gl.FRAMEBUFFER,x.f);tex('uX',y.t,0);set('uD',[0,r/x.h]);quad();});});
  FR={m:m,end:end,fl:fl,top:top,a:a,b:b};}
function finish(t,clean){var m=FR.m,end=FR.end,fl=FR.fl,top=FR.top;gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,PW,PH);
  var now=ITEMS.filter(function(x){return t>x.a&&t<x.b;}),cap=0;now.forEach(function(x){if(!clean&&(x.kind==='cap'||x.kind==='big'))cap=Math.max(cap,alphaOf(x,t));});
  use('post');tex('uX',A.t,0);tex('uY',B.t,4);tex('uB1',bl[0][0].t,1);tex('uB2',bl[1][0].t,2);tex('uB3',bl[2][0].t,3);sets({uMx:m,uExp:1,uCap:cap,uEnd:clean?0:end,uTop:1-end,uGr:GRAIN,uSeed:Math.round(t*30)%997*1.37,uFlash:fl,uFc:[1,.93,.82]});quad();
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  [[FR.a,1-m],[FR.b,m]].forEach(function(e){if(e[0]&&e[1]>.004&&e[0].s.set==='table')tableUI(e[0].S,e[1]);});[FR.a,FR.b].forEach(function(e){if(e)cardsOf(e.s,t);});
  now.forEach(function(x){var a=alphaOf(x,t);if(clean&&x.kind==='end'){if(x.site&&OPT.credit!==0)put(tx(x.site,ST.credit),W/2,H-120,.5,a*ss(x.a+1.,x.a+1.9,t));return;}if(clean&&x.kind!=='pin'&&x.kind!=='call')return;
    if(x.kind==='call'){var cb=x.q.b.call,cp=project(top.v,cb.from),cX=cb.at[0],cY=window.__SAFE?Math.min(cb.at[1],window.__SAFE.b-32):cb.at[1],ck=ss(x.a,x.a+.8,t),kx=cX-74,ky=cY-12;dotAt(cp[0],cp[1],9,[1,.86,.52],a,0);dotAt(cp[0],cp[1],4,[1,.95,.8],a,0);
      hl(cp[0],cp[1],cp[0]+(kx-cp[0])*Math.min(1,ck*1.4),cp[1]+(ky-cp[1])*Math.min(1,ck*1.4),a*.9);if(ck>.7)hl(kx,ky,kx+54*(ck-.7)/.3,ky,a*.9);halo(cX+210,cY-12,380,70,a*.30);put(tx(clean?x.sym:x.text,ST.call),cX,cY,0,a*ss(.5,1,ck));}
    else if(x.kind==='pin'){if(clean&&!x.sym)return;if(x.q.b.vig){var LV_=labelBox(top.v,x.q,x,clean),vx=LV_.al?LV_.x-LV_.w/2:LV_.x+LV_.w/2;vig(vx,LV_.y+18,Math.max(LV_.w/2,170)*2.2+260,430,a*.74);vig(vx,LV_.y+18,Math.max(LV_.w/2,170)*1.5+130,200,a*.62);}
      var L=labelBox(top.v,x.q,x,clean);if(!L.T)return;var Q=window.__SAFE;if(Q){var lx=L.al?L.x-L.w:L.x,F=top.s.set==='table'?safeTable(18*TX,9.3*TY,T0[0],T0[1]):null;if(F&&F[2]<1){L.x=F[0]+(L.x-T0[0])*F[2];L.y=F[1]+(L.y-T0[1])*F[2]+14;}else if(!F&&lx<Q.l&&L.y<Q.i+44)L.y=Q.i+44;L.y=Math.min(L.y,Q.b-32);}
      var ea=(1-ss(x.a,x.a+.5,t))*14;if(L.p&&L.p[2]>0){var ex=L.x+(L.al?16:-18),ey=L.y-11,bx=ex+(L.al?54:-54);if(L.al||L.p[0]<bx-24){hl(L.p[0],L.p[1],bx,ey,a*.8);hl(bx,ey,ex,ey,a*.8);}else if(L.p[0]<ex-24)hl(L.p[0],L.p[1],ex,ey,a*.8);dotAt(L.p[0],L.p[1],9,[1,.86,.52],a,0);dotAt(L.p[0],L.p[1],4,[1,.95,.8],a,0);}
      halo(L.al?L.x-L.w/2:L.x+L.w/2,L.y+(clean?-12:L.U.length>1?44:24),L.w/2+150,clean?80:120,a*.42);put(L.T,L.x,L.y+ea,L.al,a);L.U.forEach(function(u,i){put(u,L.x,L.y+(L.U.length>1||L.VO!==ST.val?56+i*(L.VO.size+8):66)+ea,L.al,a);});}
    else if(x.kind==='cap'){var S2=wrap(x.text,ST.cap);if(x.q.b.vig)vig(W/2,H-104,1400,330,a*.84);vig(W/2,H-108,1150,150,a*.70);S2.forEach(function(s,i){put(tx(s,ST.cap),W/2,H-(S2.length>1?(i?74:138):100),.5,a);});}
    else if(x.kind==='title'){halo(470,186,620,190,a*.46);put(tx(x.kick,ST.kick),110,128,0,a);put(tx(x.text,ST.title),107,206,0,a);if(x.sub)put(tx(x.sub,ST.range),110,256,0,a);}
    else if(x.kind==='big'){vig(W/2,H-150,1800,420,a*.80);var S3=wrap(x.text,ST.big);S3.forEach(function(s,i){put(tx(s,ST.big),W/2,H-(S3.length>1?(i?92:184):130),.5,a);});}
    else if(x.kind==='end'){put(tx(x.text,ST.end),W/2,H/2+10,.5,a);if(x.sub)put(tx(x.sub,ST.endSub),W/2,H/2+92,.5,a*ss(x.a+.5,x.a+1.2,t));if(x.site)put(tx(x.site,ST.site),W/2,H-92,.5,a*ss(x.a+1.,x.a+1.7,t));}});
  /* fixed furniture: clock, age bar, brand. Not counted as reading */
  var hud=0;if(BRANDON&&!clean)put(BRAND,W-96,H-40,1,hud*.55);
  if(hud>.004){halo(W-290,140,430,170,hud*.34);var c=clockAt(t,clean),X=W-96,al=hud*(c.k?mix(.25,1,ss(c.t,c.t+.22,t)):1),u=c.unit?tx(c.unit,ST.unit):null;if(u){put(u,X,126,1,al);X-=u.tw+12;}put(tx(c.num,clean?ST.numc:ST.num),X,126,1,al);if(c.sub)put(tx(c.sub,ST.sub),W-96,204,1,al);
    var bw=380,x0=W-96-bw,kk=function(y){return clamp((y+1.38e10)/1.88e10,0,1);},k=mix(kk(c.py),kk(c.y),c.k?ss(c.t-.02,c.t+.7,t):1),nx=1.38/1.88;rect(x0,157,bw,2,[.80,.74,.62],hud*.34);rect(x0,156,bw*k,4,[.94,.76,.46],hud*.85);rect(x0+bw*nx-1,150,2,16,[.95,.92,.84],hud*.65);dotAt(x0+bw*k,158,13,[1,.86,.56],hud,0);dotAt(x0+bw*k,158,7,[1,.95,.82],hud,1);}
  if(EN.dur){var blk=ss(DUR-.8,DUR-.05,t);if(blk>0)rect(-W,0,3*W,H,[0,0,0],blk);}
  gl.disable(gl.BLEND);
}
Object.keys(SH).forEach(function(n){use(n);});
ITEMS.forEach(function(x){if(x.kind!=='pin')return;var s=shotsAt(x.a+.4),L;[.1,.5,.95].forEach(function(k){var t=mix(x.a,x.b,k),q=shotsAt(t),sh=q[2]>.5?q[1]:q[0];L=labelBox(view(sh,t),x.q,x,CLEAN);if(!L.T)return;var x0=L.al?L.x-L.w:L.x;if(x0<90||x0+L.w>1830)warn('label "'+x.text+'" leaves the safe area');});});
var er=gl.getError();if(er)throw new Error('GL error '+er+' during setup');
window.__DURATION=DUR;window.__CUES=CUES;window.__REPORT=REPORT;
/* what is on screen at t: used by the sync check */
window.__STATE=function(t){var c=clockAt(t,CLEAN),n=ITEMS.filter(function(x){return t>x.a&&t<x.b&&alphaOf(x,t)>.02&&(!CLEAN||((x.kind==='pin'||x.kind==='call')&&x.sym));});return{clock:c.num+(c.unit?' '+c.unit:''),sub:c.sub,y:c.y,items:n.map(function(x){return{kind:x.kind,text:x.text,want:x.q?{year:x.q.b.year,ck:x.q.b.clock_k||''}:null};}),ck:(CLOCK.filter(function(k){return t>=k.t-1e-6;}).pop()||{}).ck||''};};
/* the same picture finished twice: [with words, clean] as JPEG data */
window.__both=function(t,q){playing=false;t=clamp(+t||0,0,DUR);scene(t);finish(t,false);var a=cv.toDataURL('image/jpeg',q||.95);finish(t,true);return[a,cv.toDataURL('image/jpeg',q||.95)];};
window.__FACETS=0; /* no flat-shaded mesh exists in this engine */
/* every word this screen can draw, drawn once: used to count Hangul */
/* right edge of the star and left edge of the words beside it, in picture units */
window.__GAP=function(t){var s=shotsAt(t)[0],v=view(s,t),S=stateAt(s,t),c=project(v,[0,0,0]);if(s.set!=='star')return null;return ITEMS.filter(function(x){return t>x.a&&t<x.b&&(x.kind==='pin'||x.kind==='call');}).map(function(x){return[x.kind,Math.round((x.kind==='call'?x.q.b.call.at[0]:(function(L){return L.x-(L.al?L.w:0);})(labelBox(v,x.q,x,CLEAN)))-(c[0]+S.r/Math.sqrt(v.d*v.d-S.r*S.r)/TANY*540))];});};
window.__touch=function(){ITEMS.forEach(function(x){render((x.a+x.b)/2);});CLOCK.forEach(function(k){render(k.t+.3);});return{hangul:window.__HANGUL,words:window.__WORDS};};
window.__resize=function(h,a){if(a)WK=clamp0(16/9/a);PH=h;PW=Math.round(h*16/9/WK/2)*2;SC=PH/H;cv.width=PW;cv.height=PH;TXC.forEach(function(x){gl.deleteTexture(x.T.t);});TXC.length=0;WR={};Object.keys(UIX).forEach(function(k){gl.deleteTexture(UIX[k]);});UIX={};BRAND=text('USANNOTE',{size:20,sans:1,weight:600,color:PALE,sp:6});[A,B,V].concat(bl.map(function(b){return b[0];}),bl.map(function(b){return b[1];})).forEach(function(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f);if(x.ms)gl.deleteFramebuffer(x.ms);});alloc();fit();};
window.__INFO={duration:DUR,fps:(TL.meta||{}).fps||30,frames:Math.round(DUR*((TL.meta||{}).fps||30)),size:[PW,PH],hook:HK.dur||0,end:EN.dur||0,scenes:SC_.map(function(o){return{no:o.i+1,id:o.S.id,title:L10(o.S.title),dur:o.S.dur,act:L10(o.S.act),range:L10(o.S.range),start:o.t0,end:o.t1,beats:o.beats.map(function(q){var c=clockAt(q.t0+.5,CLEAN);return{id:q.b.id||q.b.ref,ref:q.b.ref,sym:q.b.sym,lines:(q.b.lines||[]).map(function(l){return l.kind;}),props:(q.b.props||[]).map(function(p){return p.type+(p.el?':'+p.el:'');}),clock:c.num+(c.unit?' '+c.unit:''),sub:c.sub,label:L10(q.b.label),value:L10(q.b.value),set:q.b.set,cam:q.b.cam,bgm:q.b.bgm,start:q.t0,end:q.t1,captions:(q.b.captions||[]).map(L10)};})};}),
  items:ITEMS.map(function(x){return{kind:x.kind,text:x.text,a:x.a,b:x.b,beat:x.q?(x.q.b.ref||x.q.b.id):null,ci:x.ci};})};
return render;
}

/* ============================================================
   8 · TRANSPORT
   ============================================================ */
/* 60 fps guard, only while playing: if frames take too long, first thin the gas, then lower the picture height. Rendering to a file never adapts */
var slow=0,frames=0,ADAPT=QS.get('adapt')!=='0',LV=[1080,900,720,540];
function guard(dt){if(!ADAPT)return;frames++;slow+=dt;if(slow<2)return;var mean=slow/frames;frames=0;slow=0;if(mean<.0215)return;if(QL>.55){QL=.55;return;}for(var i=0;i<LV.length;i++)if(LV[i]<PH){window.__resize(LV[i]);return;}}
window.__frame=function(t,dt){if(!renderFn)return;clockT=clamp(t,0,DUR);if(dt)guard(Math.min(dt,.2));renderFn(clockT);};
/* subtitles: same timing for every language, words from its own file */
var stamp=function(t){var m=Math.round(t*1000),p=function(n,l){return('00'+n).slice(-l);};return p(Math.floor(m/36e5),2)+':'+p(Math.floor(m/6e4)%60,2)+':'+p(Math.floor(m/1e3)%60,2)+','+p(m%1000,3);};
window.__SRT=function(l){var w=window.__I18N[l],n=0;return ITEMS.filter(function(x){return x.kind==='cap'||x.kind==='big'||x.kind==='end';}).map(function(x){var s=x.kind==='big'?w.hook:x.kind==='end'?w.title+'\n'+w.subtitle:(function(){var i=(x.q.b.ref||x.q.b.id).split('-');return w.scenes[i[0]-1].beats[i[1]-1].captions[x.ci];})();return(++n)+'\n'+stamp(Math.max(0,x.a))+' --> '+stamp(x.b)+'\n'+s+'\n';}).join('\n');};
function fail(e){window.__SHADER_ERROR=String(e&&e.message||e);if(OPT.onfail)OPT.onfail(window.__SHADER_ERROR);}
function start(){try{begin(JSON.parse(JSON.stringify(window.__SCENE_TIMELINE))).catch(fail);}catch(e){fail(e);}}
function begin(tl){
  /* captions keep one timing in every language: weight = mean reading length over the five languages */
  tl.scenes.forEach(function(S,i){S.beats.forEach(function(b,j){var n=[0,0];LANGS.forEach(function(l){var c=window.__I18N[l].scenes[i].beats[j].captions,s=c[0].length+c[1].length;n[0]+=c[0].length/s;n[1]+=c[1].length/s;});b.capw=b.cw||[n[0]/5*2-1,n[1]/5*2-1].map(function(x){return x*.7;});});});
  tl=speak(tl,window.__I18N[LG]);
  return Promise.all((window.__FONTS||[]).filter(function(f){return!f.lang||(f.lang===LG&&!CLEAN);}).map(function(f){var F=new FontFace(f.family,'url('+f.src+')',{weight:String(f.weight||500),style:f.style||'normal'});return F.load().then(function(x){document.fonts.add(x);});})).then(function(){
    renderFn=boot(tl);renderFn(clamp(OPT.t||0,0,DUR));window.__READY=true;if(OPT.onready)OPT.onready();
  });
}
start();
})();
