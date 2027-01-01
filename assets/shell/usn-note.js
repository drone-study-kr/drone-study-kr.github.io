/* 우산노트 · usn-note.js v1.2 — 장면 안내 글("장면을 이해하기 위한 모식 재현")의 문구·모양·자리를 정하는 단 하나의 파일(규격 S22)
   · 자리: 3D 화면 왼쪽 위. 왼쪽 12px, 위 12px(오른쪽 위 ⚙ 의 12px · 12px 와 대칭). 머리글(전체화면에서는 제목 칩과 장면 이름표)이 떠 있으면 그 바로 아래 12px. 5개국어 · 세로 · 가로 · 전체화면이 모두 같다
   · 폭: calc(100% - 109px). 오른쪽 위 🔍 와 ⚙ 자리를 늘 비운다. 세로 화면에서 ⚙ 를 눌러 캡슐이 글 위로 펼쳐지는 동안에는 물러난다
   · 왼쪽 위에 이미 있는 지점 단추(#stagePick)와 범례(#legend)는 글이 보이는 동안 글 아래로 비킨다(겹침 0px). 학습 모드의 범례 띠는 움직이지 않으므로(규격 S15) 글이 그 아래에 선다
   · 쓰는 곳: 지도 컷신(assets/cine/epic-map.js · war-cine-map.js, assets/usan-world/stages/map.js)과 영상 지도(ww2-3d · crusades-3d). 새 편도 문구를 따로 적지 말고 이것을 부른다
       var n=USN_NOTE(컷신을 담은 요소); n.place(보이는지); n.remove();      영상 지도: USN_NOTE.film(투명도) */
(function(w,d){
'use strict';
if(w.USN_NOTE) return;
var root=d.documentElement;
var TEXT={
 map:{ko:'장면을 이해하기 위한 모식 재현',en:'Schematic reconstruction',ja:'場面を理解するための模式再現','zh-TW':'為理解場面所做的示意重現','zh-CN':'为理解场面所做的示意重现'},
 film:{ko:'모식 재현',en:'Schematic reconstruction',ja:'模式再現','zh-TW':'示意重現','zh-CN':'示意重现'}
};
var GAP=12, live=[];
var css=d.createElement('style'); css.id='usn-note-css'; css.textContent=
'.usn-scene-note{position:absolute;z-index:1;top:calc(var(--sn-top,0px) + 12px);left:calc(12px + env(safe-area-inset-left,0px));box-sizing:border-box;max-width:calc(100% - 109px - env(safe-area-inset-left,0px));margin:0;font-size:11px;font-weight:400;line-height:1.5;letter-spacing:.02em;text-align:left;color:rgba(236,226,204,.66);text-shadow:0 1px 2px rgba(4,8,16,.9),0 0 6px rgba(4,8,16,.6);pointer-events:none;transition:opacity .2s ease,top .25s ease}'+
/* 머리글이 없는 전체화면에서는 노치만큼 더 내린다 */
'.usn-scene-note.at-top{top:calc(12px + env(safe-area-inset-top,0px))}'+
/* 영상 지도: 큰 화면에서는 그동안의 글자 크기(1920 기준 26px)를 그대로, 휴대폰에서는 읽히는 11px */
'.usn-scene-note.film{font-size:max(11px,min(1.354vw,2.407vh));font-weight:500}'+
'html:has(#usnRoot > .usn-cap.is-open) .usn-scene-note{opacity:0}.usn-scene-note.wait{opacity:0}'+
'html.usn-map body :is(#stagePick,#legend){transition:margin-top .25s ease}html.usn-noted body #stagePick#stagePick,html.usn-noted:not(.mv-sc) body #legend#legend{margin-top:var(--sn-push,0px) !important}'+
'@media (prefers-reduced-motion:reduce){.usn-scene-note,html.usn-map body :is(#stagePick,#legend){transition:none}}';
d.head.appendChild(css);
function text(k){ var l=root.getAttribute('lang'); l={'zh-Hant':'zh-TW','zh-Hans':'zh-CN'}[l]||l; return TEXT[k][l]||TEXT[k].ko; }   /* 3D 영상 쪽은 번체·간체를 zh-Hant · zh-Hans 로 적는다 */
function push(px){ var on=px>0; if(on) root.style.setProperty('--sn-push',px+'px'); if(root.classList.contains('usn-noted')!==on) root.classList.toggle('usn-noted',on); }
function shown(e){ if(!e||!e.getClientRects().length) return false; for(var n=e;n&&n!==d.body;n=n.parentElement){ var c=getComputedStyle(n); if(c.visibility==='hidden'||+c.opacity<.06) return false; } return true; }
/* 화면을 눕혀 그린 전체화면(ux-land)에서도 사람이 보는 방향의 좌표로 잰다. usn-shell.js 의 box() 와 같다 */
function box(e){ var r=e.getBoundingClientRect(), c=root.classList; if(!c.contains('ux-land')) return {l:r.left,t:r.top,r:r.right,b:r.bottom}; if(c.contains('land-ccw')) return {l:innerHeight-r.bottom,t:r.left,r:innerHeight-r.top,b:r.right}; return {l:r.top,t:innerWidth-r.right,r:r.bottom,b:innerWidth-r.left}; }
/* 글보다 위에 있어야 하는 것의 아래 끝(host 의 위 끝에서 잰 px). 머리글, 전체화면에서는 제목 칩과 장면 이름표. 없으면 0 */
function head(host,sel,me){ var m=box(host), w=me.offsetWidth, y=0;
  [].forEach.call(d.querySelectorAll(sel),function(e){ if(!shown(e)) return; var r=box(e); if(r.b-r.t>4&&r.t-m.t<90&&r.l<m.l+12+w+6&&r.r>m.l+8) y=Math.max(y,Math.round(r.b-m.t)); });
  return y; }
/* 글 자리에 이미 있는 지점 단추와 범례를 얼마나 내릴지 */
function under(host,me){ var m=box(host), n=me.offsetTop+me.offsetHeight+8, R=12+me.offsetWidth+8, k=0;
  [].forEach.call(d.querySelectorAll('#stagePick,html:not(.mv-sc) #legend'),function(e){ if(!shown(e)) return; var r=box(e), t=r.t-m.t-(parseFloat(getComputedStyle(e).marginTop)||0); if(r.l-m.l<R&&t<n) k=Math.max(k,n-t); });
  return Math.round(k); }
function make(host,k,sel){
  var e=d.createElement('span'), last=-1, seen=null, at=0; e.className='usn-scene-note'+(k==='film'?' film':''); e.setAttribute('aria-hidden','true'); e.textContent=text(k); host.appendChild(e);
  var o={ el:e, kind:k,
    /* 그림을 그릴 때마다 불러도 된다. 자리는 0.12초에 한 번만 잰다 */
    place:function(on){ on=on!==false; var t=performance.now(); if(on===seen&&t-at<120) return; at=t; seen=on; if(!on){ push(0); return; }
      var y=head(host,sel,e), q=k==='map'?head(host,'#speechBar.on',e):0;
      /* 명언 배너가 글 자리에 떠 있으면 그 아래로, 그러면 화면 세로 25% 를 넘는 낮은 화면에서는 배너가 사라질 때까지 물러난다 */
      var low=box(host).t+q+GAP+e.offsetHeight>(root.classList.contains('ux-land')?innerWidth:innerHeight)*.25; e.classList.toggle('wait',q>y&&low); if(q>y&&!low) y=q;
      if(y!==last){ last=y; e.style.setProperty('--sn-top',y+'px'); e.classList.toggle('at-top',!y&&box(host).t<2); }
      if(k==='map') push(under(host,e)); },
    leave:function(){ push(0); live=live.filter(function(x){ return x!==o; }); },   /* 장면 전환: 글은 걷히는 컷신과 함께 옅어진다 */
    remove:function(){ push(0); e.remove(); live=live.filter(function(x){ return x!==o; }); } };
  live.push(o); o.place(false); return o;
}
w.USN_NOTE=function(host){ return make(host,'map','html:not(.ux-fs):not(.usn-tf) .top,html.mv-sc:not(.ux-fs) #legend,html.ux-fs :is(#goldChip,#sgStage)'); };
/* 영상 지도: 재생 화면(#u3d-ui) 위에 글로 띄운다. 재생 화면이 없으면 false 를 돌려주고, 엔진이 그림 안에 직접 적는다 */
var F=null; w.USN_NOTE.film=function(a){ if(!F){ var ui=d.getElementById('u3d-ui'); if(!ui) return false; F=make(ui,'film','.u3d-back'); } var on=a>.004; F.el.style.opacity=on?a.toFixed(3):0; if(on) F.place(true); return true; };
w.USN_NOTE.text=text;
new MutationObserver(function(){ live.forEach(function(o){ var t=text(o.kind); if(o.el.textContent!==t) o.el.textContent=t; }); }).observe(root,{attributes:true,attributeFilter:['lang']});
})(window,document);
