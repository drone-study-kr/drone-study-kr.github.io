/* 우산노트 · pin-clear.js v1.0 (2027-01-02) — 지구본의 번호 핀이 자막·범례의 글자를 가리면 핀이 잠깐 비켜 준다(글자가 먼저).
   이름표와 진군로는 그대로 남으므로 어디인지는 계속 보인다. 자막을 옮기거나 키워도(규격 S33) 실제 글자 자리를 재므로 그대로 맞는다.
   자리를 재기만 하고 엔진·셸의 값은 바꾸지 않는다. 쓰는 곳: 성경 지도 · 세계 4대 문명 · 알렉산드로스 지도 */
(function(){
'use strict';
var d=document, root=d.documentElement, GAP=3, OUT=7, css=d.createElement('style');
css.textContent='#globeOverlay .gpin{transition:opacity .18s ease}html body #mapbox #globeOverlay#globeOverlay .gpin[data-clear]{opacity:0!important;pointer-events:none}@media (prefers-reduced-motion:reduce){#globeOverlay .gpin{transition:none}}'; d.head.appendChild(css);
function seen(e){ for(;e&&e!==d.body;e=e.parentElement){ var c=getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.1) return false; } return true; }
/* 글자가 실제로 놓인 줄마다의 네모 */
function lines(){ var L=[]; [].forEach.call(d.querySelectorAll('#gvCapMain,#gvCapSub,#legend .li,#sgStage'),function(e){ if(!e.textContent||!e.getClientRects().length||!seen(e)) return; var r=d.createRange(); r.selectNodeContents(e); [].forEach.call(r.getClientRects(),function(q){ if(q.width>2&&q.height>2) L.push(q); }); }); return L; }
function look(){ if(d.hidden||!root.classList.contains('globe-on')) return; var P=d.querySelectorAll('#globeOverlay .gpin'); if(!P.length) return; var L=lines();
  /* 엔진이 핀의 class 를 자주 새로 쓰므로 표시는 data-clear 에 둔다 */
  var C=[].map.call(P,function(e){ var r=(e.querySelector('b')||e).getBoundingClientRect(), on=e.hasAttribute('data-clear'), g=on?OUT:GAP; return {e:e,r:r,on:on,hit:r.width>0&&L.some(function(q){ return r.left<q.right+g&&r.right>q.left-g&&r.top<q.bottom+g-3&&r.bottom>q.top-g+3; })}; });
  /* 거의 포개진 핀 둘은 나중에 열린 핀만 보인다 */
  C.forEach(function(a,i){ if(!a.hit&&a.r.width) a.hit=C.some(function(c,j){ return j>i&&!c.hit&&c.r.width&&seen(c.e)&&Math.hypot(a.r.left+a.r.width/2-c.r.left-c.r.width/2,a.r.top+a.r.height/2-c.r.top-c.r.height/2)<(a.on?15:13); }); });
  C.forEach(function(a){ if(a.hit!==a.on){ if(a.hit) a.e.setAttribute('data-clear',''); else a.e.removeAttribute('data-clear'); } }); }
setInterval(look,140);
})();
