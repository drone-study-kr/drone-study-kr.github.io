/* 우산노트 · usn-tone.js v1.0 (2027-01-02) — 장르 색 통일: 재생 바 · 미리보기 창 · 이름표 팝업 · 연표 · 위쪽 막대 (규격 S41)

   색이 나오는 곳   assets/theme-map.json 의 6색(color · band)뿐이다. 여기에는 손잡이의 샴페인 골드(CHAMP) 하나만 적는다
   재생 바 규칙     ① 그 작품의 메인 색은 재생 바에 쓰지 않는다(저절로 뺀다) ② 손잡이와 가장 비슷한 색(보통 골드)도 뺀다
                   ③ 남은 색에서 메인 색과 먼 넷을 고르고, 이웃한 두 색의 차이가 가장 커지는 차례로 놓는다
   세 층            바탕(딥 틴트) < 지나간 구간 85% · 남은 구간 22% < 손잡이(= ▶ 단추의 샴페인 골드 + 어두운 테)
   <html> 에 넣는 값  --tn-cat 메인 색 · --tn-band 딥 틴트 · --tn-base 재생 바 바탕 · --tn-deep 흰 글자를 얹는 메인 색 · --tn-ink 글자로 쓰는 밝힌 메인 색
                   --tn-champ 손잡이 · --tn-1~4 구간 색 · --tn-1-on 지나간 구간 · --tn-1-off 남은 구간
   쓰는 법          새 작품은 usn-back.js 바로 뒤에서 이 파일을 부르면 된다. 작품은 <meta name="usan-theme"> → works 의 파일 이름 차례로 찾는다
                   USN_TONE.dress(요소, '작품 이름')   홈처럼 한 쪽에 여러 작품이 있을 때 그 요소 안에만 색을 입힌다
                   USN_TONE.seg(i)                    구간 i 의 style 글
                   USN_TONE.bar(요소, [0, .1, …])      한 줄짜리 재생 바를 장 첫머리(0~1)로 나눠 칠한다. 지나온 만큼은 그 요소의 --tn-p(%) */
(function(w,d){
'use strict';
if(w.USN_TONE) return;
var R=d.documentElement, HERE=(d.currentScript&&d.currentScript.src)||location.origin+'/assets/shell/usn-tone.js', CHAMP='#D2AB63', ON=.85, OFF=.22, MAP=null, wait=[];
var slug=(location.pathname.split('/').pop()||'index').replace(/\.html$/,''), HOME=slug==='index'||slug==='';
var MATE={discovery:'exploration',korea:'history',worldciv:'world-civ',moneypower:'money-power'};   /* 3D 영상은 짝이 되는 지도의 색 */

/* ═ 셈 ═ */
function rgb(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }
function mix(a,b,t){ return a.map(function(x,i){ return Math.round(x*t+b[i]*(1-t)); }); }
function css(c){ return 'rgb('+c.join(',')+')'; }
function lin(c){ return c.map(function(x){ x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4); }); }
function lum(c){ var v=lin(c); return .2126*v[0]+.7152*v[1]+.0722*v[2]; }
function ratio(a,b){ a=lum(a); b=lum(b); return (Math.max(a,b)+.05)/(Math.min(a,b)+.05); }
function lab(c){ var v=lin(c), f=function(t){ return t>.008856?Math.cbrt(t):7.787*t+16/116; }, x=f((.4124*v[0]+.3576*v[1]+.1805*v[2])/.95047), y=f(.2126*v[0]+.7152*v[1]+.0722*v[2]), z=f((.0193*v[0]+.1192*v[1]+.9505*v[2])/1.08883); return [116*y-16,500*(x-y),200*(y-z)]; }
function far(a,b){ a=lab(a); b=lab(b); return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]); }
function orders(a){ if(a.length<2) return [a]; var o=[]; a.forEach(function(x,i){ orders(a.slice(0,i).concat(a.slice(i+1))).forEach(function(r){ o.push([x].concat(r)); }); }); return o; }
function pick(own){
  var all=[], champ=rgb(CHAMP), k, h; for(k in MAP.categories){ h=MAP.categories[k].color.toUpperCase(); if(h!==own.toUpperCase()&&all.indexOf(h)<0) all.push(h); }
  all.sort(function(a,b){ return far(rgb(a),champ)-far(rgb(b),champ); }); if(all.length>4) all.shift();
  all.sort(function(a,b){ return far(rgb(b),rgb(own))-far(rgb(a),rgb(own)); }); all=all.slice(0,4);
  var best=all, top=-1; orders(all).forEach(function(q){ var m=Math.min.apply(0,q.map(function(c,i){ return far(rgb(c),rgb(q[(i+1)%q.length])); })); if(m>top+.01){ top=m; best=q; } }); return best;
}
function tokens(c){
  if(c.__tn) return c.__tn;
  var cat=rgb(c.color), band=rgb(c.band||MAP.fallback), base=mix(band,[5,7,12],.6), ink=cat, deep=cat, t=0, v={};
  while(ratio(ink,mix(band,cat,.76))<5.5&&t<1){ t+=.02; ink=mix([255,250,240],cat,t); }   /* 딥 틴트 위의 글자 */
  t=0; while(ratio(deep,[255,255,255])<5&&t<.6){ t+=.02; deep=mix([0,0,0],cat,t); }   /* 흰 글자를 얹는 칩과 단추 */
  v={cat:c.color,band:c.band||MAP.fallback,base:css(base),deep:css(deep),ink:css(ink),champ:CHAMP};
  pick(c.color).forEach(function(h,i){ var s=rgb(h); v[i+1]=h; v[i+1+'-on']=css(mix(s,base,ON)); v[i+1+'-off']=css(mix(s,base,OFF)); });
  return c.__tn=v;
}
function find(k){ var C=MAP.categories, n; if(!k) return null; if(C[k]) return C[k]; for(n in C) if(C[n].topic===k||C[n].works.indexOf(k)>=0) return C[n]; return null; }
function mine(){ var m=d.querySelector('meta[name="usan-theme"]'), k=slug.replace(/-3d$/,''); return find(m&&m.content)||find(slug)||find((MATE[k]||k)+'-map')||(/\/(museum|specials)\//.test(location.pathname)?MAP.categories.museum:MAP.categories.world_history); }
function put(el,c){ var v=tokens(c), k; for(k in v) el.style.setProperty('--tn-'+k,v[k]); el.setAttribute('data-tn',''); }
function ready(f){ if(MAP) f(); else wait.push(f); }
function dress(el,key){ if(!el) return; el.__tnKey=key; ready(function(){ if(el.__tnKey!==key) return; var c=find(key)||MAP.categories.world_history; put(el,c); }); }

/* ═ 구간 ═ */
function seg(i){ var n=i%4+1; return '--ec:var(--tn-'+n+',#CFC6B4);--ec-on:var(--tn-'+n+'-on,#CFC6B4);--ec-off:var(--tn-'+n+'-off,rgba(207,198,180,.22))'; }
/* 장이 여럿이면 차례대로 네 묶음으로 나눠 칠하고, 장과 장 사이에 바탕색 틈(2px)을 둔다 */
function bar(el,at){
  if(!el) return; at=(at||[]).filter(function(x){ return x>.002&&x<.998; }); var b=[0].concat(at,[1]), n=b.length-1, s=[];
  for(var i=0;i<n;i++){ var c='var(--tn-'+(Math.floor(i*4/Math.max(4,n))+1)+'-on)', a=(b[i]*100).toFixed(3)+'%', z=(b[i+1]*100).toFixed(3)+'%';
    s.push(c+' '+(i?'calc('+a+' + 1px)':'0'),c+' '+(i<n-1?'calc('+z+' - 1px)':'100%')); if(i<n-1) s.push('var(--tn-base) calc('+z+' - 1px)','var(--tn-base) calc('+z+' + 1px)'); }
  el.style.setProperty('--tn-bar','linear-gradient(90deg,'+s.join(',')+')'); el.setAttribute('data-tn-bar','');
}

/* ═ 입히기 ═  :root:root 는 편마다 적힌 옛 색보다 앞서게 하는 무게일 뿐이다. 로딩 화면은 건드리지 않는다 */
var P=':root:root[data-tn]', KNOB='background:var(--tn-champ)!important;border:2px solid var(--tn-base)!important;box-shadow:0 0 0 1px var(--tn-champ),0 2px 6px rgba(0,0,0,.55)!important';
/* 남은 구간: 85% 로 칠한 막대 위에 바탕색을 74.1% 덮으면 22% 가 된다 */
var COVER='linear-gradient(90deg,transparent var(--tn-p,0%),var(--tn-cover) var(--tn-p,0%)),var(--tn-bar,linear-gradient(var(--tn-1-on),var(--tn-1-on)))';
var CSS=[
':is([data-tn]){--tn-cover:color-mix(in srgb,var(--tn-base) 74.1%,transparent);--tn-edge:color-mix(in srgb,var(--tn-cat) 62%,transparent);--tn-hair:color-mix(in srgb,var(--tn-cat) 34%,transparent);--tn-panel:color-mix(in srgb,var(--tn-band) 90%,var(--tn-cat));--tn-head:linear-gradient(color-mix(in srgb,var(--tn-band) 96%,transparent),color-mix(in srgb,var(--tn-band) 84%,transparent))}',
/* 공용 셸이 없는 3D 영상의 팝업(추천 영화 · AI로 더 묻기)도 같은 색. 셸이 있으면 셸이 셈한 값이 앞선다 */
'html[data-tn]{--usn-cat:var(--tn-cat);--usn-panel:var(--tn-panel);--usn-panel-s:var(--tn-panel);--usn-panel-2:color-mix(in srgb,var(--tn-band) 76%,var(--tn-cat));--usn-edge:var(--tn-edge);--usn-hair:var(--tn-hair);--usn-accent:var(--tn-ink)}',

/* ① 재생 바 · 지도 */
P+' :is(.ux-pg-track,.ux-era-bar){background:var(--tn-base)!important}',
P+' :is(.ux-pg-seg,.ux-era-seg){background:var(--ec-off)!important}',
P+' :is(.ux-pg-seg,.ux-era-seg) b{background:var(--ec-on)!important;box-shadow:none!important}',
P+' :is(.ux-pg-knob,.hyb-era-knob){'+KNOB+'}',
P+' #uxPlayGauge .tl-tick{background:var(--tn-base)!important}',
P+' .ux-pg-tip{background:var(--tn-panel)!important;border-color:var(--tn-edge)!important;color:#FBF4E2!important}',
/* ① 새 지도 화면(S40)의 진행 선: 손잡이가 없는 2px 선이라 구간 색 하나만 쓴다 */
P+' #zen .z-prog{background:var(--tn-1-off)}'+P+' #zen .z-prog i{background:var(--tn-1-on)}',
/* ① 재생 바 · 3D 영상 */
P+' #u3d-ui .u3d-range::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:'+COVER+'}'+P+' #u3d-ui .u3d-range::-moz-range-track{height:6px;border-radius:3px;background:'+COVER+'}'+P+' #u3d-ui .u3d-range::-moz-range-progress{background:none}',
P+' #u3d-ui .u3d-range::-webkit-slider-thumb{margin-top:-7px;'+KNOB+'}'+P+' #u3d-ui .u3d-range::-moz-range-thumb{'+KNOB+'}'+P+' #u3d-ui .u3d-range:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 3px rgba(255,255,255,.85)!important}',
P+' #u3dPlay{background:var(--tn-champ);border-color:var(--tn-champ);color:#1B1408}',
/* ① 재생 바 · 명작관과 스페셜. 장마다 나뉜 막대(#rail · #seg · #track>#bar)는 kids() 가 구간 색을 붙인다 */
P+' #rail>.sg i{height:4px;border-radius:2px;background:var(--ec-off)}'+P+' #rail>.sg u{background:var(--ec-on)}'+P+' #rail>.sg.dn u{opacity:1}',
P+' #tr>#seg u{background:var(--ec-off)}'+P+' #tr>#seg s{background:var(--ec-on)}',
P+' #track>#bar>button::before{height:4px;border-radius:2px;background:var(--ec-off)}'+P+' #track>#bar>button>i{height:4px;border-radius:2px;background:var(--ec-on)}',
P+' #tr>#seek::-webkit-slider-thumb{'+KNOB+'}'+P+' #tr>#seek::-moz-range-thumb{'+KNOB+'}',
P+' #seek[data-tn-bar]{--tn-p:var(--p,0%)}'+P+' .rail>#ticks{display:none}',
P+' :is(#seek,#yr)[data-tn-bar]::-webkit-slider-runnable-track{height:5px;border-radius:3px;background:'+COVER+'}'+P+' :is(#seek,#yr)[data-tn-bar]::-moz-range-track{height:5px;border-radius:3px;background:'+COVER+'}'+P+' :is(#seek,#yr)[data-tn-bar]::-moz-range-progress{background:none}',
P+' :is(#seek,#yr)[data-tn-bar]::-webkit-slider-thumb{width:16px;height:16px;margin-top:-5.5px;'+KNOB+'}'+P+' :is(#seek,#yr)[data-tn-bar]::-moz-range-thumb{width:13px;height:13px;'+KNOB+'}',
/* 지질 시대 띠(지구 타임머신)와 지층 띠(충돌에서 인류까지)의 색은 자료라서 그대로 두고, 손잡이만 맞춘다 */
P+' #bar:has(>#strip)::after{background:var(--tn-champ);box-shadow:0 0 0 2px var(--tn-base),0 0 0 3px var(--tn-champ)}'+P+' #mark{background:var(--tn-champ)}',
P+'{--um:var(--tn-champ)}',   /* 원자에서 우주까지의 배율 자와 ▶ */
/* ▶ = 손잡이와 같은 샴페인 골드. 테두리만 있는 ▶ 는 테두리와 그림을 맞춘다 */
P+' :is(#ctl,#tp,#bar)>#play{background:var(--tn-champ);color:#1B1408}'+P+' #bar>#play svg{fill:#1B1408!important}',
P+' footer>#play,'+P+' #play:has(~#track){border-color:var(--tn-champ)}',

/* ③ 이름표(유물 · 인물 · 사건)를 누르면 뜨는 창 */
P+' #usnPop .usn-her{background:linear-gradient(var(--tn-panel),var(--tn-band));border:1.5px solid var(--tn-cat)}'+P+' #usnPop .usn-her-h{background:color-mix(in srgb,var(--tn-cat) 30%,transparent);border-bottom-color:var(--tn-edge)}',
P+' #usnPop .usn-her-p{background:radial-gradient(ellipse at 50% 62%,color-mix(in srgb,var(--tn-cat) 34%,transparent),transparent 68%)}',
P+' #usnPop .usn-her-y{display:table;margin-top:7px;padding:3px 10px;border-radius:999px;background:var(--tn-deep);color:#fff}',
/* 명작관 · 스페셜의 설명 창 */
':root:root[data-tn]:not(.uwb-light) #uwb .uwb-chip{--ub-glass:color-mix(in srgb,var(--tn-panel) 94%,transparent);--ub-line:var(--tn-edge);--ub-gold:var(--tn-ink);--ub-bg2:color-mix(in srgb,var(--tn-cat) 22%,transparent);border-color:var(--tn-cat)}',
P+' .mon-tip{background:var(--tn-panel);border-color:var(--tn-cat)}'+P+' .mon-tip.mini{background:var(--tn-band)}',
P+'.mv-explore:not([data-hyb-theme="ivory"]):not([data-hyb-theme="sepia"]){--hb-panel-solid:var(--tn-panel)}'+P+'.mv-explore:not([data-hyb-theme="ivory"]):not([data-hyb-theme="sepia"]) .side{background:var(--tn-panel)!important;border-top:1.5px solid var(--tn-cat)!important}',

/* ④ 자세히 보기 연표: 칩 · 구분선. 바탕색(era-panel.css)은 그대로 둔다 */
P+' #timelinePanel#timelinePanel .flow .f.f{color:#E9E4D8!important;background:var(--ec-off)!important;border-color:transparent!important}',
P+' #timelinePanel#timelinePanel .flow .f.f.past{color:#E9E4D8!important;opacity:.78}',
P+' #timelinePanel#timelinePanel .flow .f.f:is(.on,.ep-cur){color:#fff!important;background:color-mix(in srgb,var(--ec) 52%,var(--tn-base))!important;border-color:var(--tn-champ)!important;opacity:1}',
P+' :is(.ux-era-dot){background:var(--ec)!important;box-shadow:none!important}'+P+' .ux-era-tip .ux-era-mid{color:var(--tn-ink)!important;opacity:1}',
P+' #timelinePanel#timelinePanel{border-color:var(--tn-edge)!important}',
P+' #epPin[aria-checked="true"]{background:var(--tn-champ);border-color:var(--tn-champ)}',

/* ⑤ 위쪽 막대 · 지도 */
P+'.mv2:not(.ux-fs) body .top,'+P+'.usn-map:not(.ux-fs):not([data-hyb-theme="ivory"]):not([data-hyb-theme="sepia"]) body .top{background:var(--tn-head)!important;box-shadow:inset 0 -2px 0 var(--tn-cat)!important}',
P+' #mvHdrModes .mv-hm[aria-pressed="true"]{color:#fff}'+P+' #mvHdrModes .mv-hm[aria-pressed="true"]::before{background:var(--tn-deep);border-color:var(--tn-cat)}',
P+'.usn-map:not([data-hyb-theme="ivory"]):not([data-hyb-theme="sepia"]){--dk-bg:var(--tn-base);--dk-line:var(--tn-hair)}',
P+'.mv2[data-hyb-theme="navy"]:not(.ux-fs) body #gvFooter{--hb-footer:var(--tn-base);--hb-bg:var(--tn-base);--hb-line:var(--tn-hair)}',
/* ⑤ 위쪽 막대 · 머리글이 따로 있는 스페셜(별의 먼지 · 등반의 역사). 가로 화면은 머리글이 그림 위에 뜨므로 옅어지는 바탕을 쓴다 */
P+':not(.wide) #app>header:has(>#ttl){background:var(--tn-head);box-shadow:inset 0 -2px 0 var(--tn-cat)}'+P+'.wide #app>header:has(>#ttl){background:linear-gradient(color-mix(in srgb,var(--tn-band) 80%,transparent),transparent)}'+P+':not(.wide) #app:has(>#stage){background:var(--tn-base)}',
/* ⑤ 위쪽 막대 · 3D 영상 */
P+' #u3d-ui{--u3d-gold:var(--tn-champ);--u3d-navy:color-mix(in srgb,var(--tn-band) 88%,transparent);--u3d-line:var(--tn-edge)}',
P+' #u3d-ui .u3d-top{background:linear-gradient(180deg,color-mix(in srgb,var(--tn-band) 94%,transparent) 0%,color-mix(in srgb,var(--tn-band) 62%,transparent) 58%,transparent 100%)}',
P+' #u3d-ui .u3d-titlewrap{position:relative}'+P+' #u3d-ui .u3d-titlewrap::after{content:"";position:absolute;left:4px;right:4px;bottom:-6px;height:2px;border-radius:1px;background:var(--tn-cat)}'+P+' #u3d-ui .u3d-sub{color:var(--tn-ink)}',
P+' #u3d-ui .u3d-langbtn{background:var(--u3d-navy);border-color:var(--tn-edge)}'+P+' #u3d-ui .u3d-langmenu{background:var(--tn-panel);border-color:var(--tn-edge)}',
P+' #u3d-ui .u3d-seg[aria-pressed="true"]{background:var(--tn-deep);color:#fff}',
P+' #u3d-ui .u3d-bottom{background:linear-gradient(0deg,color-mix(in srgb,var(--tn-base) 94%,transparent) 0%,color-mix(in srgb,var(--tn-base) 66%,transparent) 58%,transparent 100%)}'
].join('\n');
/* 작품마다 다른 재생 바 이어 붙이기. 언어를 바꾸면 장 단추를 새로 만드는 편이 있어 그때마다 다시 붙인다 */
function kids(){
  [['#rail','.sg'],['#tr>#seg','u'],['#track>#bar','button']].forEach(function(q){ var box=d.querySelector(q[0]); if(!box||box.__tn) return;
    function go(){ var k=box.querySelectorAll(':scope>'+q[1]), n=k.length; [].forEach.call(k,function(e,i){ var g=String(Math.floor(i*4/Math.max(4,n))); if(e.getAttribute('data-tn-i')!==g){ e.setAttribute('data-tn-i',g); seg(+g).split(';').forEach(function(x){ var c=x.indexOf(':'); e.style.setProperty(x.slice(0,c),x.slice(c+1)); }); } }); return n; }
    if(!go()) return; box.__tn=1; new MutationObserver(go).observe(box,{childList:true}); });
  var t=d.querySelectorAll('.rail>#ticks>i'), sk=d.getElementById('seek'); if(t.length&&sk&&!sk.hasAttribute('data-tn-bar')) bar(sk,[].map.call(t,function(e){ return parseFloat(e.style.left)/100; }));
  var y=d.querySelector('#bar>#yr[type=range]'); if(y&&!y.hasAttribute('data-tn-bar')){ bar(y,[.25,.5,.75]); setInterval(function(){ if(!d.hidden) y.style.setProperty('--tn-p',((y.value-y.min)/(y.max-y.min)*100).toFixed(2)+'%'); },200); }   /* 해를 고르는 막대: 값만 바뀌고 신호가 오지 않는다 */
}
function style(){ if(d.getElementById('usn-tone-css')) return; var s=d.createElement('style'); s.id='usn-tone-css'; s.textContent=CSS; (d.head||R).appendChild(s); }
style();
fetch(new URL('../theme-map.json?v=9',HERE).href).then(function(r){ return r.json(); }).then(function(j){ MAP=j; if(!HOME){ put(R,mine()); var n=0, tm=setInterval(function(){ kids(); if(++n>120) clearInterval(tm); },500); kids(); } wait.splice(0).forEach(function(f){ f(); }); try{ d.dispatchEvent(new CustomEvent('usn:tone')); }catch(e){} }).catch(function(){});
w.USN_TONE={version:'1.0',dress:dress,seg:seg,bar:bar,ready:ready,
  /* 점검용: 작품 이름을 주면 그 편의 값을 준다 */
  of:function(k){ if(!MAP) return null; var c=k?find(k):mine(); return c?tokens(c):null; }};
})(window,document);
