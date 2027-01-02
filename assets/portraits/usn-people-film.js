/* 우산노트 · usn-people-film.js v1.0 (2027-01-02) — 3D 영상의 인물 이름표(초상 + 이름)
   자막이나 사건 이름에 인물이 나오는 박자 동안만 뜬다. 누르면 초상 팝업(assets/heritage/usn-heritage.js)이 열린다
   누가 어느 박자에 나오는지는 people.json 의 films 에 있다(scripts/build_portraits.py 가 대본에서 찾는다). 여기에 인물을 적지 않는다
   자리    세로 화면은 그림 바로 아래, 그 밖은 그림 왼쪽(막히면 오른쪽). 그림 안의 글자리(window.__BOXES)와 단추를 비켜 선다
   테두리   assets/theme-map.json 의 그 편 장르 색
   재생    멈추지 않는다(규격 S35). 촬영 화면(?clean=1)에는 나오지 않는다 */
(function(w,d){
'use strict';
if(w.USN_PEOPLE_FILM||/[?&](clean|shorts|still|notext|embed|preview)\b/.test(location.search)) return;
var SRC=(d.currentScript&&d.currentScript.src)||location.origin+'/assets/portraits/usn-people-film.js', BASE=new URL('.',SRC).href, V='1.0', HV='1.1';
var R=d.documentElement, SLUG=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), LG=['ko','en','ja','zh-tw','zh-cn'], D=null, L=null, host=null, box=null, key='', lang='';
var IM=['상상화','Imagined','想像画','想像畫','想象画'], MORE=['인물','Person','人物','人物','人物'];
function li(){ var l=(R.lang||'ko').toLowerCase(), i=LG.indexOf(l); return i>=0?i:/^zh/.test(l)?(/tw|hk|hant/.test(l)?3:4):Math.max(0,['ko','en','ja'].indexOf(l.slice(0,2))); }
function mk(t,c,s){ var e=d.createElement(t); if(c) e.className=c; if(s) e.textContent=s; return e; }
/* 지금 박자. 영상이 내주는 __INFO 의 장면과 박자 차례는 대본과 같다 */
function now(){ var t=w.__U3D&&w.__U3D.time, S=(w.__INFO||{}).scenes||[], a, b; if(typeof t!=='number') return null;
  for(a=0;a<S.length;a++) if(t>=S[a].start&&t<S[a].end) for(b=0;b<S[a].beats.length;b++){ var q=S[a].beats[b]; if(t>=q.start&&t<q.end) return {k:a+'.'+b,a:q.start,b:q.end}; }
  return null; }
function tone(){ var mate={discovery:'exploration',korea:'history',worldciv:'world-civ',moneypower:'money-power'}, k=SLUG.replace(/-3d$/,''), want=(mate[k]||k)+'-map';
  fetch(new URL('../theme-map.json?v=9',BASE).href).then(function(r){ return r.json(); }).then(function(j){ for(var n in j.categories) if(j.categories[n].works.indexOf(want)>=0) R.style.setProperty('--usn-face',j.categories[n].color); }).catch(function(){}); }
var wait=0; function pop(id,from){ var H=w.USN_HERITAGE; if(H&&H.open('p-'+id,from)) return; if(!H&&!wait){ var s=mk('script'); s.src=new URL('../heritage/usn-heritage.js?v='+HV,BASE).href; d.head.appendChild(s); } if(wait++<40) setTimeout(function(){ pop(id,from); },120); else wait=0; }
function draw(ids){ var i=li(); box.textContent=''; box.lang=['ko','en','ja','zh-TW','zh-CN'][i];
  ids.forEach(function(id){ var p=D.people[id], b=mk('button','usn-face'), m=mk('img'), t=mk('span'); b.type='button'; m.src=BASE+'96/'+id+'.webp?v='+V; m.alt=''; m.width=m.height=96; m.decoding='async'; t.appendChild(mk('b','',p.n[i])); if(p.k==='im') t.appendChild(mk('small','',IM[i]));
    b.setAttribute('aria-label',MORE[i]+': '+p.n[i]); b.appendChild(m); b.appendChild(t); b.addEventListener('click',function(e){ e.stopPropagation(); wait=0; pop(id,b); }); box.appendChild(b); }); }
/* 자리: host 안의 좌표로 잰다(가로로 돌린 화면에서도 같다) */
function seat(at){ if(!box||!box.firstChild) return; var W=host.clientWidth, H=host.clientHeight, k=Math.min(W/1920,H/1080), x0=(W-1920*k)/2, y0=(H-1080*k)/2, bw=box.offsetWidth, bh=box.offsetHeight, O=[], n, top=54, low=H-62, land=R.classList.contains('ux-land');
  function put(x,y){ box.style.left=Math.round(x)+'px'; box.style.top=Math.round(y)+'px'; }
  if(y0>bh+24+62&&W<H){ put(Math.max(12,(W-bw)/2),y0+1080*k+12); return; }
  for(n=0;n<=30;n++) try{ (w.__BOXES?w.__BOXES(at.a+(at.b-at.a)*n/30):[]).forEach(function(q){ O.push([x0+q.b[0]*k,y0+q.b[1]*k,x0+q.b[2]*k,y0+q.b[3]*k]); }); }catch(e){ break; }
  if(!land){ var h=host.getBoundingClientRect(); [].forEach.call(d.querySelectorAll('#u3d-ui .u3d-top > *,#u3d-ui .u3d-bar,#usnAskF,.usn-films-b,.usn-gear-b,.usn-find-b,#oeGfx,.usn-scene-note'),function(e){ var r=e.getBoundingClientRect(); if(r.width&&r.width<W*.9) O.push([r.left-h.left,r.top-h.top,r.right-h.left,r.bottom-h.top]); }); }
  var best=null, Y, c; [Math.max(12,x0*.15),W-bw-12].forEach(function(x,side){ for(Y=top+12;Y+bh<low-8;Y+=10){ c=0; O.forEach(function(o){ var a=Math.min(x+bw+8,o[2])-Math.max(x-8,o[0]), b=Math.min(Y+bh+8,o[3])-Math.max(Y-8,o[1]); if(a>0&&b>0) c+=a*b; }); c+=c?0:side*.5+Math.abs(Y+bh/2-H*.45)/H*.4; if(!best||c<best[0]) best=[c,x,Y]; } });
  if(best) put(best[1],best[2]); }
function tick(){ if(!host||d.hidden) return; var q=/[?&]clean=(1|true|yes)\b/i.test(location.search)?null:now(), ids=q&&L[q.k], k=ids?q.k:'', l=R.lang; if(k===key&&(l===lang||!k)) return; var fresh=k!==key; key=k; lang=l;
  if(!k){ box.classList.remove('on'); return; } if(fresh) box.classList.remove('on'); draw(ids); seat(q); requestAnimationFrame(function(){ box.classList.add('on'); }); }
function start(){ host=d.getElementById('u3d-ui'); if(!host||!w.__READY){ setTimeout(start,300); return; }
  var s=mk('style'); s.id='usn-people-film-css'; s.textContent='#usnFaces{position:absolute;z-index:3;left:12px;top:64px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s .3s;pointer-events:none}#usnFaces.on{opacity:1;visibility:visible;transition:opacity .3s ease}#usnFaces.on .usn-face{pointer-events:auto}'+
   '#usnFaces .usn-face{all:unset;display:flex;align-items:center;gap:9px;box-sizing:border-box;min-height:48px;padding:4px 14px 4px 4px;border-radius:999px;background:rgba(8,16,30,.78);color:#F7F3EA;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:0;max-width:260px}'+
   '#usnFaces .usn-face:active{opacity:.78}#usnFaces .usn-face:focus-visible{outline:2px solid #D2AC5C;outline-offset:2px}#usnFaces img{display:block;flex:none;width:40px;height:40px;box-sizing:border-box;border-radius:50%;border:2.5px solid var(--usn-face,#A67C1A);background:#0b1626;object-fit:cover}'+
   '#usnFaces span{display:block;min-width:0}#usnFaces b{display:block;font-size:14px;font-weight:700;line-height:1.25;word-break:keep-all}#usnFaces small{display:block;font-size:11px;font-weight:500;line-height:1.3;color:#C3CBD7}'+
   '.gear-open #usnFaces,html.usn-lock #usnFaces .usn-face{pointer-events:none}@media(orientation:portrait){#usnFaces{flex-direction:row;flex-wrap:wrap;max-width:calc(100% - 24px)}}@media(min-width:1200px) and (min-height:700px){#usnFaces img{width:52px;height:52px}#usnFaces .usn-face{padding-right:18px}#usnFaces b{font-size:16px}#usnFaces small{font-size:12px}}@media(prefers-reduced-motion:reduce){#usnFaces,#usnFaces.on{transition:none}}@media print{#usnFaces{display:none}}';
  d.head.appendChild(s); box=mk('div'); box.id='usnFaces'; box.setAttribute('role','group'); host.appendChild(box); tone(); tick(); setInterval(tick,250); w.addEventListener('resize',function(){ setTimeout(function(){ var q=key&&now(); if(q) seat(q); },120); }); }
fetch(BASE+'people.json?v='+V).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var F=j.films[SLUG]; if(!F||!F.length) return; D=j; L={}; F.forEach(function(x){ L[x[0]+'.'+x[1]]=x[2]; }); start(); }).catch(function(){});
w.USN_PEOPLE_FILM={version:V,state:function(){ return {key:key,ids:key&&L?L[key]:[],on:!!box&&box.classList.contains('on')}; }};
})(window,document);
