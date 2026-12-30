/* 우산노트 FX · fx-attach-map.js  v1.0.1
   기존 *-map.html 을 고치지 않고, 정한 장면에만 연출을 덧씌우는 얇은 연결부
   UsanFX.attachMap({ scenes:{ 3: 설정객체 또는 'fx/1492.json' } })   번호는 0부터(1장면 = 0)
   · 장면이 열리면 지도 위에 연출이 덮이고, 끝나기 전까지 결과가 담긴 설명 칸을 가린다
   · 연출이 열린 동안 페이지의 음성·자동 넘김은 멈추고, 아래쪽 큰 재생 단추는 연출을 재생·정지한다
   · 지도 칸이 작거나 다른 메뉴에 가려지면 저절로 전체 화면으로 연다(full:true 면 항상)
   · 끝나면 [다음 장면] 또는 [지도 보기]로 원래 화면이 그대로 돌아온다 */
(function(root){
'use strict';
var F=root.UsanFX,doc=root.document,H=doc.documentElement;
F.attachMap=function(o){ o=o||{}; var box=doc.querySelector(o.box||'#mapbox'),lay=null,fx=null,cur=-1,seen={},token=0,pass=false,tm=0,ro=null; if(!box) throw new Error('attachMap: 지도 상자(#mapbox)를 찾지 못했습니다');
  var hide=(o.hide||['#card','#mvInfo','#mvStops','#gvCap','#legend','#headline']).map(function(s){ return 'html.ufx-gate '+s; }).join(','), css=doc.createElement('style'); css.textContent=hide+'{visibility:hidden!important}html.ufx-gate #gvCap *{visibility:hidden!important}.ufx-lay{position:absolute;inset:0;z-index:40;background:#081a2d;overflow:hidden}@media print{.ufx-lay{display:none}}.ufx-lay.ufx-full{position:fixed;z-index:2147483000}.ufx-back{min-height:40px;border-radius:9px;border:1px solid rgba(224,196,132,.34);background:rgba(8,14,25,.9);color:#f1eadb;font-size:13px;font-weight:600;cursor:pointer}.ufx-lay>.ufx-back{position:absolute;z-index:10;left:12px;top:calc(12px + var(--utg-top,0px));padding:0 14px}'; doc.head.appendChild(css);
  /* 언어: 보통은 <html lang>, 5개국어 판만 따로 바뀌는 페이지는 그 판의 lang */
  var LP=!root.ROME&&doc.querySelector('.usnpp[lang],[id^=usnpp][lang]'); function lang(){ return (LP&&LP.getAttribute('lang'))||H.getAttribute('lang')||'ko'; }
  function id(x){ return doc.getElementById(x); }
  /* 페이지 자체의 재생 상태 */
  function pagePlaying(){ var a=id('docentAllBtn'),b=id('docentBtn'),u=id('docentAudio'); return !!((a&&a.getAttribute('aria-pressed')==='true')||(b&&b.getAttribute('data-state')==='playing')||(u&&!u.paused&&!u.ended)); }
  function mirror(on){ var g=id('gvPlay'),v=on?'true':'false'; if(!g||g.getAttribute('aria-pressed')===v) return; g.setAttribute('aria-pressed',v); if(/^[▶⏸]$/.test(g.textContent)) g.textContent=on?'⏸':'▶'; }
  function watch(){ if(!lay) return; /* 같은 페이지의 순차 공개(discovery-gate)도 뒤에서 돌지 않게 */ var dg=root.USAN_DGATE; if(dg&&dg.state&&dg.state().playing) dg.pause(); if(pagePlaying()){ var g=id('gvPlay'); if(g){ pass=true; try{ g.click(); }finally{ pass=false; } } } if(fx) mirror(fx.state().playing); }
  root.addEventListener('click',function(e){ if(pass||!fx||!lay||!e.target.closest||!e.target.closest('#gvPlay')) return; e.preventDefault(); e.stopImmediatePropagation(); fx.gate.toggle(); mirror(fx.state().playing); },true);
  /* 지도 위에 걸친 머리글만큼 위쪽을 비운다 */
  function pad(){ if(!lay) return; if(lay.classList.contains('ufx-full')) return; var bt=box.getBoundingClientRect(),p=0; (o.over||['.top','#mvTabs']).forEach(function(s){ var e=doc.querySelector(s),r=e&&e.getBoundingClientRect(); if(r&&r.height>3&&r.top<=bt.top+20&&r.bottom>bt.top) p=Math.max(p,r.bottom-bt.top); }); lay.style.setProperty('--utg-top',Math.min(p,bt.height*.3)+'px'); }
  /* 지도 칸에 자리가 넉넉하고 가려지지 않았는가 */
  function roomy(){ var b=box.getBoundingClientRect(),t=parseFloat(lay.style.getPropertyValue('--utg-top'))||0,l=Math.max(0,b.left),q=Math.min(innerWidth,b.right),u=Math.max(0,b.top)+t,d=Math.min(innerHeight,b.bottom); if(q-l<340||d-u<240) return false; return [[.5,.12],[.08,.5],[.5,.5],[.92,.5],[.08,.92],[.5,.92],[.92,.92]].every(function(k){ var e=doc.elementFromPoint(mix(l,q,k[0]),mix(u,d,k[1])); return !!e&&lay.contains(e); }); }
  function mix(a,b,k){ return a+(b-a)*k; }
  function place(){ if(!lay||lay.classList.contains('ufx-full')) return; pad(); if(!o.full&&roomy()) return; lay.classList.add('ufx-full'); lay.style.setProperty('--utg-top','env(safe-area-inset-top,0px)'); doc.body.appendChild(lay); if(fx){ fx.gate.redraw(); back(fx); } }
  root.addEventListener('resize',function(){ setTimeout(place,250); });
  function close(){ token++; clearInterval(tm); if(ro){ ro.disconnect(); ro=null; } if(fx){ fx.destroy(); fx=null; } if(lay){ lay.remove(); lay=null; mirror(pagePlaying()); } H.classList.remove('ufx-gate'); }
  function go(i){ var c=doc.querySelector('#flow .f[data-fi="'+i+'"]')||doc.querySelector('.step[data-era="'+i+'"]'); if(c) c.click(); else close(); }
  /* [지도 보기]: 다음 장면 안내가 있으면 그 안에, 없으면 왼쪽 위에 */
  function back(x){ if(!lay) return; var b=lay.querySelector('.ufx-back')||doc.createElement('button'),card=lay.querySelector('.utg-next'),row=card&&!card.hidden&&card.querySelector('div'); b.type='button'; b.className='ufx-back'; b.textContent=o.backLabel||x.gate.ui().back; b.onclick=close; if(row){ var st=row.children[1]; if(st&&st!==b) st.remove(); row.appendChild(b); } else lay.appendChild(b); }
  function open(i){ close(); cur=i; var cfg=o.scenes&&o.scenes[i]; if(!cfg||(seen[i]&&!o.always)) return; var me=token; H.classList.add('ufx-gate'); lay=doc.createElement('div'); lay.className='ufx-lay'; box.appendChild(lay); place(); if(root.ResizeObserver){ ro=new ResizeObserver(pad); ro.observe(box); } watch(); tm=setInterval(watch,350);
    F.auto(lay,cfg,{autoplay:true,quality:o.quality,lang:lang(),scope:lay,onNext:function(n){ close(); go(n&&typeof n.scene==='number'?n.scene:i+1); }}).then(function(x){ if(me!==token){ x.destroy(); return; } fx=x; mirror(x.state().playing); place(); if(lay.classList.contains('ufx-full')) back(x); x.on('complete',function(){ seen[i]=true; H.classList.remove('ufx-gate'); setTimeout(function(){ if(me===token) back(x); },0); }); x.on('tick',function(s){ if(s.pct<100){ var b=lay&&lay.querySelector('.ufx-back'); if(b&&lay.classList.contains('ufx-full')){ if(b.parentNode!==lay) lay.appendChild(b); } else if(b) b.remove(); else if(lay&&lay.classList.contains('ufx-full')) back(x); H.classList.add('ufx-gate'); } }); }).catch(function(e){ if(root.console) console.error('[attachMap]',e); if(me===token) close(); }); }
  doc.addEventListener('rome:scene',function(e){ var i=e.detail&&e.detail.i; if(i==null||(i===cur&&lay)) return; if(i!==cur||!seen[i]) open(i); });
  var mo=new MutationObserver(function(){ if(!fx) return; fx.lang(lang()); if(fx.state().done) back(fx); }); [H,LP].forEach(function(e){ if(e) mo.observe(e,{attributes:true,attributeFilter:['lang']}); });
  var st0=doc.querySelector('.step[data-era][aria-current=true]'); open(root.ROME&&root.ROME.cur?root.ROME.cur():(st0?+st0.getAttribute('data-era'):0)); return {close:close,open:function(i){ seen[i]=false; open(i); },fx:function(){ return fx; }}; };
})(window);
