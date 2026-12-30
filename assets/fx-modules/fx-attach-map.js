/* 우산노트 FX · fx-attach-map.js  v1.0
   기존 exploration-map.html 을 고치지 않고, 정한 장면에만 연출을 덧씌우는 얇은 연결부
   UsanFX.attachMap({ scenes:{ 3: 설정객체 또는 'fx/1492.json' } })   번호는 0부터(1장면 = 0)
   · 장면이 열리면 지도 위에 연출이 덮이고, 끝나기 전까지 결과가 담긴 설명 칸을 가린다
   · 끝나면 [다음 장면] 또는 [지도 보기]로 원래 화면이 그대로 돌아온다 */
(function(root){
'use strict';
var F=root.UsanFX,doc=root.document,H=doc.documentElement;
F.attachMap=function(o){ o=o||{}; var box=doc.querySelector(o.box||'#mapbox'),lay=null,fx=null,cur=-1,seen={},token=0; if(!box) throw new Error('attachMap: 지도 상자(#mapbox)를 찾지 못했습니다');
  var hide=(o.hide||['#card','#mvInfo','#mvStops','#gvCap','#legend','#headline']).map(function(s){ return 'html.ufx-gate '+s; }).join(','), css=doc.createElement('style'); css.textContent=hide+'{visibility:hidden!important}html.ufx-gate #gvCap *{visibility:hidden!important}.ufx-lay{position:absolute;inset:0;z-index:40;background:#081a2d;overflow:hidden}.ufx-back{position:absolute;z-index:10;left:12px;top:calc(12px + var(--utg-top,0px));min-height:40px;padding:0 14px;border-radius:9px;border:1px solid rgba(224,196,132,.34);background:rgba(8,14,25,.9);color:#f1eadb;font:600 13px/1 inherit;cursor:pointer}'; doc.head.appendChild(css);
  function close(){ token++; if(fx){ fx.destroy(); fx=null; } if(lay){ lay.remove(); lay=null; } H.classList.remove('ufx-gate'); }
  function go(i){ var c=doc.querySelector('#flow .f[data-fi="'+i+'"]'); if(c) c.click(); else close(); }
  function open(i){ close(); cur=i; var cfg=o.scenes[i]; if(!cfg||(seen[i]&&!o.always)) return; var me=token; H.classList.add('ufx-gate'); lay=doc.createElement('div'); lay.className='ufx-lay'; box.appendChild(lay); var bt=box.getBoundingClientRect(),pad=0; (o.over||['.top','#mvTabs']).forEach(function(s){ var e=doc.querySelector(s),r=e&&e.getBoundingClientRect(); if(r&&r.height>3&&r.top<=bt.top+20&&r.bottom>bt.top) pad=Math.max(pad,r.bottom-bt.top); }); lay.style.setProperty('--utg-top',Math.min(pad,bt.height*.3)+'px');
    /* 지도 자체의 자동 진행이 연출보다 앞서가지 않게 멈춘다 */ var g=doc.getElementById('gvPlay'); if(g&&g.getAttribute('aria-pressed')==='true') g.click();
    F.auto(lay,cfg,{autoplay:true,quality:o.quality,lang:H.getAttribute('lang')||'ko',scope:lay,onNext:function(n){ close(); go(n&&typeof n.scene==='number'?n.scene:i+1); }}).then(function(x){ if(me!==token){ x.destroy(); return; } fx=x; function done(){ seen[i]=true; H.classList.remove('ufx-gate'); if(lay&&!lay.querySelector('.ufx-back')){ var b=doc.createElement('button'); b.type='button'; b.className='ufx-back'; b.textContent=o.backLabel||'지도 보기'; b.onclick=close; lay.appendChild(b); } } x.on('complete',done); }).catch(function(e){ if(root.console) console.error('[attachMap]',e); if(me===token) close(); }); }
  doc.addEventListener('rome:scene',function(e){ var i=e.detail&&e.detail.i; if(i==null||(i===cur&&lay)) return; if(i!==cur||!seen[i]) open(i); });
  new MutationObserver(function(){ if(fx) fx.lang(H.getAttribute('lang')||'ko'); }).observe(H,{attributes:true,attributeFilter:['lang']});
  var now=root.ROME&&root.ROME.cur?root.ROME.cur():0; open(now); return {close:close,open:function(i){ seen[i]=false; open(i); },fx:function(){ return fx; }}; };
})(window);
