/* ═══════════════════════════════════════════════════════════════════
   우산노트 · 전투 현장음 연결부  v1.0 (2026-12-30)
   · battle-ambience.js(공성전·행군·해전·현대전 4종)를 지도 5편에 잇는다
   · 언제나 꺼진 채로 시작한다. 켠 상태를 저장하지 않으므로 다음 방문에도 꺼져 있다
   · 음성 해설(#docentAudio)이 소리를 내는 동안 저절로 −10 dB 낮아졌다가 끝나면 돌아온다
   · 스위치는 설정 창의 소리 묶음에 있다: [현장음] 켜기 + 크기
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var doc=document, root=doc.documentElement, slug=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
/* 장면 번호(0부터) → 소리. null 은 전투가 없는 장면. '1453'은 재생 위치에 따라 행군 → 공성전 */
var MAP={
  'exploration-map':{s:['1453','naval','naval','naval','naval','naval','naval','naval'],mute:{naval:['broadside','shell','ram']}},   /* 항해 장면이라 포성은 뺀다 */
  'crusades-map':{s:[null,'siege','march','march','siege','naval','siege',null],mute:{siege:['cannon'],naval:['broadside','shell']}},
  'roman-empire-map':{s:['march','march','march',null,'march','march',null,null,'siege','siege'],mute:{siege:['cannon']}},   /* 대포가 없던 시대: 북과 바람만 */
  'ww1-map':{s:[null,'modern','modern','modern','naval','modern','modern',null],mute:{naval:['creak','ram']}},   /* 철선이라 나무 삐걱임은 뺀다 */
  'ww2-map':{s:['modern','modern','modern','modern','modern','naval','modern','modern','modern',null],mute:{naval:['creak','ram']}}
}[slug];
if(!MAP||!window.BattleAmbience) return;
var L={ ko:{t:'현장음',v:'현장음 크기',n:'이 장면에는 현장음이 없어요'}, en:{t:'Battle ambience',v:'Ambience volume',n:'No ambience in this scene'}, ja:{t:'現場音',v:'現場音の大きさ',n:'この場面に現場音はありません'}, 'zh-TW':{t:'現場音效',v:'現場音量',n:'此場景沒有現場音效'}, 'zh-CN':{t:'现场音效',v:'现场音量',n:'此场景没有现场音效'} };
function T(){ return L[root.getAttribute('lang')||'ko']||L.ko; }
var amb=BattleAmbience.create({volume:60,duckDb:-10}), on=false, now=null, off=null, el={};
Object.keys(MAP.mute||{}).forEach(function(s){ MAP.mute[s].forEach(function(k){ amb.setLayer(s,k,0); }); });
function want(){ var i=window.ROME&&ROME.cur?ROME.cur():0, k=MAP.s[i]||null; if(k==='1453'){ var s=window.SIEGE1453&&SIEGE1453.state(); k=s&&s.p<.335?'march':'siege'; } var h=hl(); if(k&&h&&h.amb) k=h.amb; return k; }
/* 대항해시대 2~8장면: 해전 연출(말라카)이 나오는 동안에는 함포 일제사격과 포탄 바람을 켜고, 끝나면 다시 뺀다 */
function hl(){ return slug==='exploration-map'&&window.USAN_DFX&&USAN_DFX.now?USAN_DFX.now():null; }
var guns=null; function gun(){ if(slug!=='exploration-map') return; var h=hl(), b=!!(h&&h.kind==='battle'); if(b===guns) return; guns=b; ['broadside','shell','ram'].forEach(function(k){ amb.setLayer('naval',k,b?85:0); }); }
setInterval(function(){ if(!on||doc.hidden) return; gun(); if(want()!==now) sync(); },300);
function sync(){ var k=on?want():null; if(k!==now){ now=k; if(!k) amb.disable(); else if(amb.state().on) amb.setScene(k); else amb.enable(k).catch(function(e){ if(window.console) console.warn('[현장음]',e); set(false); }); } paint(); }
function set(v){ on=!!v; if(on&&!off){ var a=doc.getElementById('docentAudio'); if(a) off=amb.attachNarration(a); } sync(); }
function paint(){ if(!el.sw) return; var t=T(); el.sw.setAttribute('aria-checked',on?'true':'false'); el.l1.textContent=on&&!now?t.t+' · '+t.n:t.t; el.l2.textContent=t.v; el.r2.hidden=!on; el.out.textContent=el.vol.value+'%'; }
function row(){ var r=doc.createElement('div'), s=doc.createElement('span'); r.className='hyb-row'; r.appendChild(s); return [r,s]; }
function build(){ var ref=doc.getElementById('hybVol')||doc.getElementById('hybSound'), at=ref&&ref.closest('.hyb-row'); if(!at) return false;
  var a=row(), b=row(); a[0].id='ambRow'; b[0].id='ambVolRow'; a[1].id='ambL1'; b[1].id='ambL2';
  el.sw=doc.createElement('button'); el.sw.type='button'; el.sw.className='hyb-sw'; el.sw.id='ambSw'; el.sw.setAttribute('role','switch'); el.sw.setAttribute('aria-labelledby','ambL1'); el.sw.addEventListener('click',function(){ set(!on); }); a[0].appendChild(el.sw);
  el.vol=doc.createElement('input'); el.vol.type='range'; el.vol.id='ambVol'; el.vol.min=0; el.vol.max=100; el.vol.step=5; el.vol.value=60; el.vol.setAttribute('aria-labelledby','ambL2'); el.vol.addEventListener('input',function(){ amb.setVolume(+el.vol.value); paint(); }); b[0].appendChild(el.vol); el.out=doc.createElement('output'); b[0].appendChild(el.out);
  el.l1=a[1]; el.l2=b[1]; el.r2=b[0]; at.parentNode.insertBefore(b[0],at.nextSibling); at.parentNode.insertBefore(a[0],b[0]); paint(); return true; }
var n=0; (function wait(){ if(build()||n++>300) return; setTimeout(wait,100); })();
['exp:scene','rome:scene'].forEach(function(e){ doc.addEventListener(e,function(){ if(on) sync(); }); }); doc.addEventListener('siege:state',function(){ if(on&&want()!==now) sync(); });
new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['lang']});
/* 화면을 벗어나면 쉰다 */ doc.addEventListener('visibilitychange',function(){ if(!on) return; if(doc.hidden){ now=null; amb.disable(); } else sync(); });
window.USAN_AMBIENCE={version:'1.0',set:set,state:function(){ var s=amb.state(); return {want:on,scene:now,on:s.on,ducked:s.ducked,duckNowDb:s.duckNowDb,volume:s.volume,context:s.context,layers:s.layers}; },engine:amb};
})();
